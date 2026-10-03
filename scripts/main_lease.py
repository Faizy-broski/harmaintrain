import re
import json
import math
import time
import random
import datetime
import asyncio
import threading
from bs4 import BeautifulSoup
from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel
from typing import Optional
from concurrent.futures import ThreadPoolExecutor, as_completed
from curl_cffi import requests as cf_requests

app = FastAPI(title="Redfin Scraper API", version="5.1.0")

USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:124.0) Gecko/20100101 Firefox/124.0",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.3 Safari/605.1.15",
]

MAX_WORKERS = 10
IMPERSONATE = "chrome120"
PER_PAGE = 41


class ScrapeRequest(BaseModel):
    url: str
    max_pages: Optional[int] = 1
    stream: Optional[bool] = False


class PagesRequest(BaseModel):
    url: str


def listing_headers():
    return {
        "User-Agent": random.choice(USER_AGENTS),
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Accept-Encoding": "gzip, deflate, br",
        "DNT": "1",
        "Connection": "keep-alive",
        "Upgrade-Insecure-Requests": "1",
        "Sec-Fetch-Dest": "document",
        "Sec-Fetch-Mode": "navigate",
        "Sec-Fetch-Site": "none",
        "Sec-Fetch-User": "?1",
        "Cache-Control": "max-age=0",
    }


def detail_headers(referer: str = "https://www.redfin.com/"):
    return {
        "User-Agent": random.choice(USER_AGENTS),
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Accept-Encoding": "gzip, deflate, br",
        "Referer": referer,
        "DNT": "1",
        "Connection": "keep-alive",
        "Upgrade-Insecure-Requests": "1",
        "Sec-Fetch-Dest": "document",
        "Sec-Fetch-Mode": "navigate",
        "Sec-Fetch-Site": "same-origin",
        "Sec-Fetch-User": "?1",
        "Cache-Control": "max-age=0",
    }


def fetch_html(url: str, headers: dict, session=None) -> str:
    time.sleep(random.uniform(0.2, 0.6))
    if session:
        r = session.get(url, headers=headers, timeout=30)
    else:
        r = cf_requests.get(url, headers=headers, impersonate=IMPERSONATE, timeout=30)

    if r.status_code == 202:
        raise Exception("HTTP 202 - Bot detection triggered")
    if r.status_code == 403:
        raise Exception("HTTP 403 - Access forbidden")
    if r.status_code == 429:
        raise Exception("HTTP 429 - Rate limited, slow down")
    if r.status_code != 200:
        raise Exception(f"HTTP {r.status_code}")

    html = r.text
    if "Access to this page has been denied" in html or "px-captcha" in html:
        raise Exception("PerimeterX CAPTCHA detected")
    return html


def get_page_url(base_url: str, page_num: int) -> str:
    base_url = base_url.rstrip("/")
    return base_url if page_num == 1 else f"{base_url}/page-{page_num}"


def has_next_page(soup: BeautifulSoup) -> bool:
    for btn in soup.select("button"):
        if "Next" in btn.get_text(strip=True) and not btn.get("disabled"):
            return True
    return len(soup.select("a[href*='/page-']")) > 0


def extract_total_and_pages(html: str) -> dict:
    soup = BeautifulSoup(html, "html.parser")
    total_homes = 0
    summary_el = soup.select_one(".summary")
    if summary_el:
        txt = summary_el.get_text(strip=True)
        m = re.search(r"([\d,]+)\s*(homes?|rentals?)", txt, re.IGNORECASE)
        if m:
            total_homes = int(m.group(1).replace(",", ""))
    if not total_homes:
        desc_el = soup.select_one('[data-rf-test-id="homes-description"]')
        if desc_el:
            txt = desc_el.get_text(strip=True)
            m = re.search(r"([\d,]+)\s*(homes?|rentals?)", txt, re.IGNORECASE)
            if m:
                total_homes = int(m.group(1).replace(",", ""))
    if not total_homes:
        for pattern in [
            r'"totalCount"\s*:\s*(\d+)',
            r'"numHomes"\s*:\s*(\d+)',
            r'"total"\s*:\s*(\d+)',
        ]:
            m = re.search(pattern, html)
            if m:
                total_homes = int(m.group(1))
                break

    cards_on_page = len(soup.select('[data-rf-test-name="mapHomeCard"]'))
    per_page = cards_on_page if cards_on_page > 0 else PER_PAGE
    total_pages = math.ceil(total_homes / per_page) if total_homes else 0

    page_links = soup.select("a[href*='page-']")
    max_page_from_nav = 0
    for a in page_links:
        m = re.search(r"page-(\d+)", a.get("href", ""))
        if m:
            max_page_from_nav = max(max_page_from_nav, int(m.group(1)))

    return {
        "total_homes": total_homes,
        "total_pages": total_pages,
        "per_page": per_page,
        "max_page_in_nav": max_page_from_nav,
    }


def extract_listing_cards(html: str):
    soup = BeautifulSoup(html, "html.parser")
    cards = soup.select('[data-rf-test-name="mapHomeCard"]')
    results = []
    seen = set()

    for card in cards:
        addr_el = card.select_one(".bp-Homecard__Address")
        if not addr_el:
            continue
        href = addr_el.get("href", "")
        if not href:
            continue
        if not href.startswith("http"):
            href = "https://www.redfin.com" + href
        if href in seen:
            continue
        seen.add(href)

        prop_id_m = re.search(r"/home/(\d+)", href)
        prop_id = prop_id_m.group(1) if prop_id_m else ""

        price_el = card.select_one(".bp-Homecard__Price--value")
        beds_el = card.select_one(".bp-Homecard__Stats--beds")
        baths_el = card.select_one(".bp-Homecard__Stats--baths")
        sqft_el = card.select_one(".bp-Homecard__Stats--sqft")
        sash_el = card.select_one('[data-rf-test-id="home-sash"]')

        raw_price = price_el.get_text(strip=True).replace("$", "").replace(",", "") if price_el else ""
        raw_sqft = sqft_el.get_text(strip=True).replace(",", "").replace("sq ft", "").strip() if sqft_el else ""
        raw_beds = beds_el.get_text(strip=True).replace("beds", "").replace("bed", "").strip() if beds_el else ""
        raw_baths = baths_el.get_text(strip=True).replace("baths", "").replace("bath", "").strip() if baths_el else ""

        results.append({
            "detail_url": href,
            "property_id": prop_id,
            "address_full": addr_el.get_text(strip=True),
            "price_card": int(raw_price) if raw_price.isdigit() else raw_price,
            "beds_card": raw_beds,
            "baths_card": raw_baths,
            "sqft_card": raw_sqft,
            "sash": sash_el.get_text(strip=True) if sash_el else "",
        })

    return results, soup


def ts_to_date(ts) -> str:
    if not ts:
        return ""
    try:
        return datetime.datetime.fromtimestamp(int(ts) / 1000).strftime("%Y-%m-%d")
    except Exception:
        return ""


def parse_stingray_entry(entry: dict) -> dict:
    text = entry.get("res", {}).get("text", "")
    if text.startswith("{}&&"):
        text = text[4:]
    try:
        return json.loads(text).get("payload", {})
    except Exception:
        return {}


def flatten_amenities(amenities_info: dict) -> dict:
    result = {}
    for sg in amenities_info.get("superGroups", []):
        for ag in sg.get("amenityGroups", []):
            for entry in ag.get("amenityEntries", []):
                name = entry.get("amenityName") or entry.get("referenceName", "")
                vals = entry.get("amenityValues", [])
                if name and vals:
                    result[name] = ", ".join(str(v) for v in vals)
    return result


def parse_initial_context(html: str) -> dict:
    m = re.search(r"root\.__reactServerState\.InitialContext\s*=\s*(\{.*)", html, re.DOTALL)
    if not m:
        return {}
    raw = m.group(1)
    depth = 0
    end = 0
    for i, ch in enumerate(raw):
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                end = i + 1
                break
    if not end:
        return {}
    try:
        data = json.loads(raw[:end])
        return data.get("ReactServerAgent.cache", {}).get("dataCache", {})
    except Exception:
        return {}


def parse_detail_html(html: str, card_data: dict) -> dict:
    cache = parse_initial_context(html)
    if not cache:
        card_data["parse_error"] = "InitialContext not found in page"
        return card_data

    above = parse_stingray_entry(cache.get("/stingray/api/home/details/aboveTheFold", {}))
    below = parse_stingray_entry(cache.get("/stingray/api/home/details/belowTheFold", {}))
    init = parse_stingray_entry(cache.get("/stingray/api/home/details/initialInfo", {}))

    addr = above.get("addressSectionInfo", {})
    street_obj = addr.get("streetAddress", {})
    full_street = " ".join(filter(None, [
        street_obj.get("streetNumber", ""),
        street_obj.get("directionalPrefix", ""),
        street_obj.get("streetName", ""),
        street_obj.get("streetType", ""),
        street_obj.get("directionalSuffix", ""),
        street_obj.get("unitType", ""),
        street_obj.get("unitValue", ""),
    ])).strip()

    sqft_raw = addr.get("sqFt")
    sqft_val = sqft_raw.get("value") if isinstance(sqft_raw, dict) else sqft_raw

    pub = below.get("publicRecordsInfo", {})
    basic = pub.get("basicInfo", {})
    lli = pub.get("latestListingInfo", {})
    tax = pub.get("taxInfo", {})

    events = below.get("propertyHistoryInfo", {}).get("events", [])
    contingent_date = pending_date = listed_date = listed_price = ""
    last_sold_date = last_sold_price = mls_id = ""

    for ev in events:
        desc = ev.get("eventDescription", "").lower()
        edate = ts_to_date(ev.get("eventDate", 0))
        eprice = str(ev.get("price", "")) if ev.get("price") else ""
        src = ev.get("sourceId", "")
        if "contingent" in desc and not contingent_date:
            contingent_date = edate
        if "pending" in desc and not pending_date:
            pending_date = edate
        if desc == "listed" and not listed_date:
            listed_date = edate
            listed_price = eprice
            mls_id = mls_id or src
        if "sold" in desc and "public" not in desc and not last_sold_date:
            last_sold_date = edate
            last_sold_price = eprice

    amenities = flatten_amenities(below.get("amenitiesInfo", {}))

    schools_info = below.get("schoolsAndDistrictsInfo", {})
    elementary = middle = high = ""
    for s in schools_info.get("servingThisHomeSchools", []):
        level = s.get("levelCodes", [])
        name = s.get("name", "")
        if "e" in level and not elementary:
            elementary = name
        elif "m" in level and not middle:
            middle = name
        elif "h" in level and not high:
            high = name

    photos = above.get("mediaBrowserInfo", {}).get("photos", [])
    image_url = ""
    if photos:
        image_url = photos[0].get("photoUrls", {}).get("nonFullScreenPhotoUrlCompressed", "")

    return {
        "detail_url": card_data.get("detail_url", ""),
        "property_id": init.get("propertyId") or card_data.get("property_id", ""),
        "listing_id": init.get("listingId", ""),
        "datasource_id": init.get("dataSourceId", ""),
        "mls_id": mls_id or init.get("mlsId", ""),
        "address": full_street or card_data.get("address_full", "").split(",")[0],
        "city": addr.get("city", ""),
        "state": addr.get("state", ""),
        "zipcode": addr.get("zip", ""),
        "latitude": addr.get("latLong", {}).get("latitude", ""),
        "longitude": addr.get("latLong", {}).get("longitude", ""),
        "status": addr.get("status", {}).get("displayValue", ""),
        "sash": card_data.get("sash", ""),
        "price": addr.get("priceInfo", {}).get("amount") or card_data.get("price_card", ""),
        "price_per_sqft": addr.get("pricePerSqFt", ""),
        "beds": lli.get("beds") or basic.get("beds") or card_data.get("beds_card", ""),
        "baths": lli.get("baths") or basic.get("baths") or card_data.get("baths_card", ""),
        "sqft": sqft_val or lli.get("totalSqFt") or basic.get("totalSqFt") or card_data.get("sqft_card", ""),
        "lot_sqft": lli.get("lotSqFt") or basic.get("lotSqFt", ""),
        "year_built": lli.get("yearBuilt") or basic.get("yearBuilt", ""),
        "home_type": basic.get("propertyTypeName") or lli.get("propertyTypeName", ""),
        "stories": lli.get("numStories", ""),
        "apn": basic.get("apn", ""),
        "listed_date": listed_date,
        "listed_price": listed_price,
        "contingent_date": contingent_date,
        "pending_date": pending_date,
        "last_sold_date": last_sold_date,
        "last_sold_price": last_sold_price,
        "tax_year": tax.get("rollYear", ""),
        "property_tax": tax.get("taxesDue", ""),
        "tax_land_value": tax.get("taxableLandValue", ""),
        "tax_improvement_value": tax.get("taxableImprovementValue", ""),
        "garage_spaces": amenities.get("# of Garage Spaces", ""),
        "parking_spaces": amenities.get("# of Parking Spaces", ""),
        "cooling": amenities.get("COOLING", "") or amenities.get("Cooling Type", ""),
        "heating": amenities.get("HEATING", "") or amenities.get("Heating Type", ""),
        "pool": amenities.get("Pool Features", ""),
        "hoa_fee": amenities.get("Association Fee", ""),
        "hoa_frequency": amenities.get("Association Fee Frequency", ""),
        "elementary_school": elementary,
        "middle_school": middle,
        "high_school": high,
        "image_url": image_url,
    }


def scrape_detail(card_data: dict, session) -> dict:
    url = card_data["detail_url"]
    try:
        html = fetch_html(url, detail_headers(referer="https://www.redfin.com/"), session)
        return parse_detail_html(html, card_data)
    except Exception as e:
        card_data["error"] = str(e)[:200]
        return card_data


def scrape_all(base_url: str, max_pages: int):
    all_cards = []

    with cf_requests.Session(impersonate=IMPERSONATE) as session:
        for page_num in range(1, max_pages + 1):
            page_url = get_page_url(base_url, page_num)
            try:
                html = fetch_html(page_url, listing_headers(), session)
            except Exception:
                break
            cards, soup = extract_listing_cards(html)
            all_cards.extend(cards)
            if not cards or not has_next_page(soup):
                break

        results = []
        with ThreadPoolExecutor(max_workers=MAX_WORKERS) as ex:
            futures = {ex.submit(scrape_detail, card, session): card for card in all_cards}
            for f in as_completed(futures):
                try:
                    results.append(f.result())
                except Exception as e:
                    c = futures[f]
                    c["error"] = str(e)[:200]
                    results.append(c)

    return results


def scrape_all_stream(base_url: str, max_pages: int):
    all_cards = []

    with cf_requests.Session(impersonate=IMPERSONATE) as session:
        for page_num in range(1, max_pages + 1):
            page_url = get_page_url(base_url, page_num)
            try:
                html = fetch_html(page_url, listing_headers(), session)
            except Exception:
                break
            cards, soup = extract_listing_cards(html)
            all_cards.extend(cards)
            if not cards or not has_next_page(soup):
                break

        with ThreadPoolExecutor(max_workers=MAX_WORKERS) as ex:
            futures = {ex.submit(scrape_detail, card, session): card for card in all_cards}
            for f in as_completed(futures):
                try:
                    yield f.result()
                except Exception as e:
                    c = futures[f]
                    c["error"] = str(e)[:200]
                    yield c


@app.post("/pages")
def pages_endpoint(body: PagesRequest):
    if not body.url or "redfin.com" not in body.url:
        raise HTTPException(status_code=400, detail="A valid Redfin URL is required.")
    try:
        with cf_requests.Session(impersonate=IMPERSONATE) as session:
            html = fetch_html(body.url.rstrip("/"), listing_headers(), session)
        info = extract_total_and_pages(html)
        return JSONResponse(content={
            "status": "success",
            "url": body.url,
            "total_homes": info["total_homes"],
            "total_pages": info["total_pages"],
            "per_page": info["per_page"],
            "max_page_in_nav": info["max_page_in_nav"],
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail={"status": "error", "error": str(e)})


@app.post("/scrape")
async def scrape_endpoint(body: ScrapeRequest):
    if not body.url or "redfin.com" not in body.url:
        raise HTTPException(status_code=400, detail="A valid Redfin URL is required.")

    if body.stream:
        result_queue = __import__("queue").Queue()

        def run():
            for item in scrape_all_stream(body.url, body.max_pages or 1):
                result_queue.put(item)
            result_queue.put(None)

        threading.Thread(target=run, daemon=True).start()

        async def generator():
            yield '{"status":"started","properties":[\n'
            first = True
            loop = asyncio.get_event_loop()
            while True:
                try:
                    item = await loop.run_in_executor(None, result_queue.get, True, 120)
                except Exception:
                    break
                if item is None:
                    break
                if not first:
                    yield ",\n"
                yield json.dumps(item, ensure_ascii=False)
                first = False
            yield "\n]}\n"

        return StreamingResponse(generator(), media_type="application/json")

    loop = asyncio.get_event_loop()
    results = await loop.run_in_executor(None, scrape_all, body.url, body.max_pages or 1)
    return JSONResponse(content={"status": "success", "count": len(results), "properties": results})


@app.get("/health")
def health():
    return {"status": "ok", "version": "5.1.0"}
