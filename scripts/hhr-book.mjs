// HHR booking robot: takes one stored request and drives sar.hhr.sa up to the PAYMENT page.
//
// What it does at the payment page depends on AUTOPAY (default "off"):
//   off    - nothing is typed. It waits for a person to enter the card / OTP and press Pay in the browser
//            window (Telegram alert sent), then reads the confirmation. This is the original behaviour.
//   shadow - looks at the card form and reports which fields and Pay button it can find. Types nothing,
//            pays nothing. Use it for the first run against the real site.
//   on     - enters the card from HHR_CARD_FILE, presses Pay, and sees the bank OTP step through by asking
//            the admin on Telegram (reply with the code) or on the booking's admin page. See scripts/hhr-pay.mjs.
// If anything is unexpected (login expired, CAPTCHA, price changed, missing element) it STOPS and
// tells you — it never tries to solve a CAPTCHA or work around a check.
//
// Usage (PowerShell):
//   node scripts/hhr-book.mjs <requestId>            # fills everything, stops at payment
//   node scripts/hhr-book.mjs <requestId> --dry      # stops BEFORE the seat step (no seat is held)
//   node scripts/hhr-book.mjs <requestId> --skip-price-check
//       Continues past a price mismatch instead of stopping (still never touches card fields/Pay).
//       For diagnosing HHR's real per-traveler pricing when it doesn't match our estimate — not for
//       normal use, since the whole point of the check is to not book at an unexpected price.
//
// Env: HHR_EMAIL / HHR_PASSWORD are only used to pre-fill the login form if the saved session expired.
//      AUTOPAY, HHR_CARD_FILE, AUTOPAY_MAX_SAR, AUTOPAY_DAILY_MAX_SAR, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID,
//      ADMIN_BASE_URL (see .env.example). HEADLESS=1 on a server with no screen.
// Output: scripts/book-out/<ref>/ (screenshots + steps.log, gitignored).
import puppeteer from "puppeteer-core";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { adminLink, describePaymentPage, inspectPaymentForm, loadCard, notify, payWithCard, readPaymentTotal, waitForOtp } from "./hhr-pay.mjs";

const [, , idArg, ...flags] = process.argv;
const DRY = flags.includes("--dry");
const SKIP_PRICE_CHECK = flags.includes("--skip-price-check");
// --auto: started by scripts/hhr-worker.mjs; reports progress to the database and exits instead of waiting.
const AUTO = flags.includes("--auto");
const HEADLESS = AUTO && process.env.HEADLESS === "1"; // a server with no screen (only AUTOPAY=on can pay without a visible window)
const AUTOPAY = (process.env.AUTOPAY ?? "off").toLowerCase();
if (!["off", "shadow", "on"].includes(AUTOPAY)) throw new Error(`AUTOPAY must be off, shadow or on (got "${AUTOPAY}")`);
if (!idArg) throw new Error("Usage: node scripts/hhr-book.mjs <requestId> [--dry]");

const ROOT = path.resolve(import.meta.dirname, "..");
const DB_PATH = process.env.DATABASE_PATH ?? path.join(ROOT, "data", "requests.db");
const BASE = "https://sar.hhr.sa";
const HHR_IDS = { MAK: 1, JED: 2, KAIA: 3, KAEC: 4, MAD: 5 };
const BROWSER = [
  process.env.BROWSER_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].find((p) => p && fs.existsSync(p));
if (!BROWSER) throw new Error("No Edge/Chrome found; set BROWSER_PATH.");

// ---- load the request (read-only) -------------------------------------------------------------
const db = new DatabaseSync(DB_PATH, { readOnly: true });
const req = db.prepare("SELECT * FROM booking_requests WHERE id = ?").get(Number(idArg));
if (!req) throw new Error(`Request ${idArg} not found in ${DB_PATH}`);
const travelers = db.prepare("SELECT * FROM travelers WHERE request_id = ? ORDER BY id").all(req.id);
db.close();
if (!["new", "paid"].includes(req.status)) throw new Error(`Request is '${req.status}', refusing to book.`);
if (travelers.length === 0) throw new Error("Request has no travelers.");

const OUT = path.join(import.meta.dirname, "book-out", req.reference);
fs.mkdirSync(OUT, { recursive: true });
const log = (m) => {
  const line = `${new Date().toISOString()} ${m}`;
  console.log(line);
  fs.appendFileSync(path.join(OUT, "steps.log"), line + "\n");
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ddmmyyyy = (iso) => iso.split("-").reverse().join("/");

// Progress for the admin page. Short, separate write connection; never throws (a DB hiccup must not kill a booking).
function setRobot(status, note = null) {
  try {
    const w = new DatabaseSync(DB_PATH);
    w.exec("PRAGMA busy_timeout = 5000");
    w.prepare("UPDATE booking_requests SET robot_status = ?, robot_note = ?, robot_updated_at = ? WHERE id = ?").run(
      status,
      note,
      new Date().toISOString(),
      req.id,
    );
    w.close();
  } catch (e) {
    console.log("(could not update robot status:", e.message + ")");
  }
}
setRobot("running", "Started.");

// How far the payment on HHR got (see PayStage in lib/db.ts). Written before Pay is pressed so a crash can never lead to a second payment.
let payStarted = false;
function markStage(stage, extra = {}) {
  if (stage === "pay_started") payStarted = true;
  try {
    const w = new DatabaseSync(DB_PATH);
    w.exec("PRAGMA busy_timeout = 5000");
    w.prepare("UPDATE booking_requests SET pay_stage = ?, pay_started_at = coalesce(?, pay_started_at), hhr_paid_sar = coalesce(?, hhr_paid_sar), updated_at = ? WHERE id = ?").run(
      stage,
      stage === "pay_started" ? new Date().toISOString() : null,
      extra.paidSar ?? null,
      new Date().toISOString(),
      req.id,
    );
    w.close();
  } catch (e) {
    console.log("(could not record the payment stage:", e.message + ")");
  }
}
// Once card digits or an OTP are on screen, no screenshots (they would capture them).
let noShots = false;
let expectMaxTotal = null; // what HHR may charge for this request (set at the seat step)

const asRoot = process.platform === "linux" && process.getuid?.() === 0;
const browser = await puppeteer.launch({
  executablePath: BROWSER,
  headless: HEADLESS,
  defaultViewport: HEADLESS ? { width: 1366, height: 900 } : null,
  args: ["--start-maximized", ...(asRoot ? ["--no-sandbox"] : [])],
  userDataDir: path.join(ROOT, "scripts", "book-profile"), // keeps the HHR login between runs
});
const page = (await browser.pages())[0] ?? (await browser.newPage());
let shotN = 0;
const shot = async (label) => {
  if (noShots) return;
  shotN += 1;
  await page.screenshot({ path: path.join(OUT, `${String(shotN).padStart(2, "0")}-${label}.png`), fullPage: true });
};

async function stop(reason) {
  log(`STOPPED: ${reason}`);
  // Stopping after Pay was pressed (and not on a certain decline) means money may have moved.
  if (payStarted) markStage("unknown");
  setRobot("failed", reason);
  const link = adminLink(req.id);
  await notify(
    `⚠️ ${req.reference}: booking stopped.\n${reason.slice(0, 600)}` +
      (payStarted ? "\n\n❗ Pay had been pressed — money may have been taken. Check HHR 'Manage my bookings' BEFORE retrying." : "") +
      (link ? `\n${link}` : ""),
  );
  await shot("stopped").catch(() => {});
  if (AUTO) {
    await browser.close().catch(() => {});
    process.exit(1);
  }
  console.log("\nThe browser is left open so you can look. Press Ctrl+C when done.");
  await new Promise(() => {});
}

const bodyText = () => page.evaluate(() => document.body.innerText.replace(/\s+/g, " "));
const hasCaptcha = () => page.evaluate(() => !!document.querySelector("iframe[src*=recaptcha],.g-recaptcha,iframe[src*=hcaptcha]:not([style*='display: none'])"));

async function waitForText(re, ms = 30000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (re.test(await bodyText().catch(() => ""))) return true;
    await sleep(400);
  }
  return false;
}

// Call after a waitForText(...) for the next step fails. A timeout there can mean two very
// different things: HHR rejected a field (stay on the same step), or the session/ViewState expired
// and the browser bounced back to HHR's public home page (seen live, "accidentally" mid-run) — those
// need a different response from whoever reads robot_note, so tell them apart instead of guessing.
async function stopIfBouncedHome(whatWeWereWaitingFor) {
  const url = page.url();
  const text = await bodyText().catch(() => "");
  const bouncedHome =
    !url.includes("ossportlet_WAR_ossliferay") ||
    (/BOOK A SEAT|MANAGE MY BOOKINGS/i.test(text) && !/PERSONAL INFO|PAYMENT INFORMATION|CHOOSE YOUR SEAT/i.test(text));
  if (bouncedHome) {
    await stop(
      `bounced back to HHR's home page while waiting for "${whatWeWereWaitingFor}" — likely a session/ViewState timeout, not a field HHR rejected. Check HHR "Manage my bookings" before retrying (a seat may already be held or booked).`,
    );
  } else {
    await stop(`"${whatWeWereWaitingFor}" did not appear — check the screenshot for validation errors (a field HHR rejected).`);
  }
}

// Set a field by the tail of its JSF id (ids look like "_ossportlet_WAR_ossliferay_:personalInfoForm:firstNameTraveler_1").
async function setField(idTail, value) {
  const ok = await page.evaluate(
    (tail, v) => {
      const el = [...document.querySelectorAll("input,select")].find((e) => e.id.endsWith(":" + tail) || e.name.endsWith(":" + tail));
      if (!el) return false;
      el.focus();
      const proto = el.tagName === "SELECT" ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value").set.call(el, v);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      el.dispatchEvent(new Event("blur", { bubbles: true }));
      return true;
    },
    idTail,
    value,
  );
  if (!ok) await dumpFieldDiagnostics(idTail, () => stop(`field not found: ${idTail}`));
}

// Pick a <select> option whose text matches `test` (a function serialised as a source string).
async function pickOption(idTail, matcherSrc) {
  const result = await page.evaluate(
    (tail, src) => {
      const match = new Function("text", `return (${src})(text)`);
      const el = [...document.querySelectorAll("select")].find((e) => e.id.endsWith(":" + tail) || e.name.endsWith(":" + tail));
      if (!el) return { ok: false, reason: "no <select> with that id/name on the page" };
      const options = [...el.options].map((o) => o.text.trim());
      const opt = [...el.options].find((o) => match(o.text.trim()));
      if (!opt) return { ok: false, reason: "select exists but no option matched", options };
      el.value = opt.value;
      el.dispatchEvent(new Event("change", { bubbles: true }));
      return { ok: true };
    },
    idTail,
    matcherSrc,
  );
  if (!result.ok) {
    await dumpFieldDiagnostics(idTail, () =>
      stop(`option not found for ${idTail}: ${result.reason}${result.options ? ` — options seen: ${JSON.stringify(result.options)}` : ""}`),
    );
  }
}

// On any field failure, save every input/select whose id/name contains the same field name (across
// all traveler indices) so a second failure is diagnosed from real evidence, not another guess.
async function dumpFieldDiagnostics(idTail, thenStop) {
  const fieldName = idTail.replace(/_\d+$/, "");
  const info = await page.evaluate((fieldName) => {
    const els = [...document.querySelectorAll("input,select")].filter(
      (e) => e.id.includes(fieldName) || e.name.includes(fieldName),
    );
    return els.map((e) => ({
      tag: e.tagName,
      id: e.id,
      name: e.name,
      type: e.type,
      visible: e.getBoundingClientRect().width > 0,
      optionsIfSelect: e.tagName === "SELECT" ? [...e.options].map((o) => o.text.trim()).slice(0, 15) : undefined,
    }));
  }, fieldName);
  fs.writeFileSync(path.join(OUT, `field-diagnostic-${idTail}.json`), JSON.stringify(info, null, 2));
  log(`Saved field-diagnostic-${idTail}.json (${info.length} matching element(s) found for "${fieldName}").`);
  await thenStop();
}

async function clickByText(re, { within = "body", tag = "button,a,input[type=submit],input[type=button]" } = {}) {
  return page.evaluate(
    (src, flagsStr, within, tag) => {
      const rx = new RegExp(src, flagsStr);
      const root = document.querySelector(within) ?? document.body;
      const el = [...root.querySelectorAll(tag)].find((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && !e.disabled && rx.test((e.innerText || e.value || "").trim());
      });
      if (!el) return false;
      el.scrollIntoView({ block: "center" });
      el.click();
      return true;
    },
    re.source,
    re.flags,
    within,
    tag,
  );
}

// ---- 1. session / login ----------------------------------------------------------------------
log(`Request ${req.reference}: ${req.from_station}->${req.to_station} ${req.travel_date} train ${req.train_number} ${req.travel_class}, ${travelers.length} traveler(s)`);
await page.goto(`${BASE}/web/portal/home`, { waitUntil: "networkidle2", timeout: 60000 });
const loggedIn = async () => /MANAGE MY BOOKINGS/i.test(await bodyText()) && !/\bLOG ?IN\b|SIGN ?IN/i.test(await page.evaluate(() => document.querySelector("header,nav")?.innerText ?? ""));
if (!(await loggedIn())) {
  log("Not logged in. Log in yourself in the open window (solve any CAPTCHA); waiting up to 5 minutes…");
  await page.goto(`${BASE}/c/portal/login`, { waitUntil: "networkidle2" });
  if (process.env.HHR_EMAIL && process.env.HHR_PASSWORD) {
    await page.type('input[type="email"], input[name*="login" i]', process.env.HHR_EMAIL, { delay: 30 }).catch(() => {});
    await page.type('input[type="password"]', process.env.HHR_PASSWORD, { delay: 30 }).catch(() => {});
  }
  if (AUTO && process.env.HHR_EMAIL && process.env.HHR_PASSWORD) {
    // Unattended login: submit the form, and pass HHR's email "Security Verification" code on through Telegram.
    await clickByText(/^(log ?in|sign ?in|login)$/i).catch(() => {});
    await sleep(2500);
    if (await hasCaptcha()) await stop("a CAPTCHA appeared at login — not attempting to bypass it; log in once by hand (see the setup notes)");
    if (/Security Verification|verification code|6-digit/i.test(await bodyText())) {
      const r = await waitForOtp({ dbPath: DB_PATH, requestId: req.id, reference: req.reference, purpose: "login", log });
      if (!r.code) await stop(`HHR login verification code ${r.timeout ? "timed out" : "was cancelled"}`);
      await page.type('input[type="text"], input[type="tel"], input[type="number"]', r.code, { delay: 80 }).catch(() => {});
      await clickByText(/^(verify|submit|confirm|continue|ok)$/i).catch(() => {});
      await sleep(3000);
    }
  }
  const end = Date.now() + 300000;
  while (Date.now() < end && !/web\/portal\/home/.test(page.url())) await sleep(1000);
  if (!/web\/portal\/home/.test(page.url())) await stop("login was not completed in time");
}
log("Logged in.");

// ---- 2. open the booking app directly, with the REAL passenger counts -------------------------
// Earlier version used the timetable's own "Booking" link (_HhrFlatTimetables_...goBooking), which
// auto-expands one train but never carries passenger counts — HHR silently defaulted to 1 adult and
// reserved only one seat regardless of the real party size (caught live on REQ-Q64ZCK: a 2-seat
// request only got "Guests: 1" / one seat reserved). This URL is the booking app's own entry point
// (confirmed from a real manual booking's address bar) and does carry passenger counts, at the cost
// of landing on the full train list instead of one pre-expanded train — so we select the train below.
const seatedAdults = travelers.filter((t) => t.kind === "adult").length;
const seatedChildren = travelers.filter((t) => t.kind === "child").length;
const seatedInfants = travelers.filter((t) => t.kind === "infant").length;
const prmAdults = travelers.filter((t) => t.kind === "adult" && t.prm).length;
const prmChildren = travelers.filter((t) => t.kind === "child" && t.prm).length;
// IMPORTANT: numPassengerAdultPmr / numPassengerChildrenPmr are NOT "how many of the adults/children
// above are PRM" — tested live on REQ-FDQML4 (2 adults, 2 children, 2 infants, numPassengerAdultPmr=2,
// numPassengerChildrenPmr=2) and HHR created 8 traveler slots (3 adults, 3 children, 2 infants), i.e.
// it ADDS extra passengers on top of the base counts rather than marking existing ones. They (and
// the pmr flag) are left out entirely, since an earlier single-traveler PRM test (REQ-Q64ZCK) already
// worked correctly with neither — PRM is set per-traveler later via the "Disabilities & Reduced
// Mobility" checkbox, filled from req.prm in the traveler-fill loop, and that alone is sufficient.
const bookingHome = new URLSearchParams({
  p_p_id: "ossportlet_WAR_ossliferay",
  p_p_lifecycle: "0",
  _ossportlet_WAR_ossliferay_idFromStation: String(HHR_IDS[req.from_station]),
  _ossportlet_WAR_ossliferay_idToStation: String(HHR_IDS[req.to_station]),
  _ossportlet_WAR_ossliferay_departureDate: ddmmyyyy(req.travel_date),
  _ossportlet_WAR_ossliferay_numPassengerAdult: String(seatedAdults),
  _ossportlet_WAR_ossliferay_numPassengerChildren: String(seatedChildren),
  _ossportlet_WAR_ossliferay_numPassengerInfant: String(seatedInfants),
  _ossportlet_WAR_ossliferay_datePattern: "dd/MM/yyyy",
  _ossportlet_WAR_ossliferay_language: "en_US",
});
log(
  `Opening booking for ${seatedAdults} adult(s), ${seatedChildren} child(ren), ${seatedInfants} infant(s)` +
    (prmAdults + prmChildren > 0 ? ` (${prmAdults + prmChildren} will be flagged PRM on the traveler form)` : ""),
);
await page.goto(`${BASE}/web/booking/home?${bookingHome}`, { waitUntil: "networkidle2", timeout: 60000 });
await sleep(2500);
await shot("fares-page");
if (await hasCaptcha()) await stop("a CAPTCHA appeared — not attempting to bypass it");
if (!(await waitForText(new RegExp(req.train_number)))) await stop(`train ${req.train_number} not shown for this date (sold out or removed?)`);
log("Train list is open.");
await dismissPopups();

// This entry point lists every train for the day; open the specific one we want.
const trainOpened = await page.evaluate((train) => {
  const row = [...document.querySelectorAll("tr")].find((r) => /\b\d{5}\b/.test(r.textContent ?? "") && r.textContent.includes(train));
  if (!row) return false;
  const clickable = row.querySelector("a,button,[role=button]") ?? row;
  clickable.scrollIntoView({ block: "center" });
  clickable.click();
  return true;
}, req.train_number);
if (!trainOpened) await stop(`could not find a row to open for train ${req.train_number}`);
await sleep(1200);
log(`Opened train ${req.train_number}.`);

// Expected price check (only on the fares page; abort if HHR now charges more than we quoted).
const quoted = Number(req.tariff_price ?? req.final_price ?? req.est_fare ?? 0);
const tariffName = String(req.tariff_name ?? "");

// ---- 3. choose the class/tariff -------------------------------------------------------------
// The expanded fare rows for the chosen train list tariffs; click the one for our class with our price.
const classRe = req.travel_class === "business" ? /business/i : /economy/i;
// HHR shows informational pop-ups that block every click behind them until dismissed. We've met
// three kinds so far: a baggage notice ("I understand"), a Makkah/Madinah entry-permit notice
// ("Cancel" / "Continue booking."), and a PRM-seating notice ("Cancel" / "Continue") — different
// markup each time (real <button>s or <input type=button>s, different containers). Rather than
// special-case every wording, the rule is general: whenever a visible "Cancel" appears alongside a
// visible button/input starting with "Continue", click the Continue one — we are never the one
// cancelling a step we chose to take. As a last resort, a small popup with exactly one enabled
// button/input is also clicked (never guesses between two unrelated options).
async function dismissPopups() {
  const CLICKABLE = "button,input[type=button],input[type=submit]";
  for (let i = 0; i < 5; i++) {
    const closedLabel = await page.evaluate((sel) => {
      const visible = (e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && !e.disabled;
      };
      const all = [...document.querySelectorAll(sel)].filter(visible);
      const textOf = (e) => (e.innerText || e.value || "").trim();

      const understand = all.find((e) => /^I understand$/i.test(textOf(e)));
      if (understand) {
        understand.click();
        return "baggage";
      }

      const hasCancel = all.some((e) => /^Cancel$/i.test(textOf(e)));
      const cont = all.find((e) => /^Continue\b/i.test(textOf(e)));
      if (hasCancel && cont) {
        cont.click();
        return `"${textOf(cont)}"`;
      }

      // Fallback: a lone clickable inside a small, clearly-a-popup container.
      const containers = [...document.querySelectorAll(".ui-dialog,[role=dialog],.jconfirm,#popup_container")].filter(visible);
      for (const c of containers) {
        const buttons = [...c.querySelectorAll(sel)].filter(visible);
        if (buttons.length === 1) {
          buttons[0].click();
          return `unrecognised popup ("${textOf(buttons[0])}")`;
        }
      }
      return null;
    }, CLICKABLE);
    if (!closedLabel) break;
    log(`Closed a pop-up (${closedLabel}).`);
    await sleep(700);
  }
}
await sleep(1200);
await dismissPopups();

// The train's panel has two tabs ("Business class" / "Economy class"); only the open tab's fares are
// clickable, and HHR opens Business first. Click our class tab.
const tabLabel = req.travel_class === "business" ? /^business class$/i : /^economy class$/i;
if (await clickByText(tabLabel, { tag: "a,button,div,span,li,h3,h4" })) {
  log(`Opened the ${req.travel_class} class tab.`);
  await sleep(1200);
} else {
  log(`Could not find the ${req.travel_class} class tab (it may already be open).`);
}

// Each fare is a table-like row: tariff name, price and a round radio button. The train's class panel
// ("Business class" / "Economy class") sits above its fare rows, so find radios whose row/panel mentions our class.
const picked = await page.evaluate(
  (clsSrc, price, tariffName) => {
    // The real <input> is often visually hidden; its visible stand-in is the wrapper/next element.
    const visible = (el) => {
      const b = el.getBoundingClientRect();
      return b.width > 0 && b.height > 0;
    };
    const stand = (r) => {
      const cands = [r, r.closest(".ui-radiobutton"), r.parentElement, r.parentElement?.parentElement].filter(Boolean);
      return cands.find(visible);
    };
    const radios = [...document.querySelectorAll("input[type=radio]")].filter((r) => stand(r));
    const info = radios.map((r) => {
      // Climb until the ancestor's text contains a price (e.g. 186.30): that is this fare's row.
      let row = r.parentElement;
      for (let i = 0; i < 8 && row && !/\d+\.\d{2}/.test(row.innerText ?? ""); i++) row = row.parentElement;
      return { r, text: (row?.innerText ?? "").replace(/\s+/g, " ").trim() };
    });
    // Only the open class tab's radios are visible, so match on the exact tariff name AND price.
    let pool = info;
    if (price) pool = pool.filter((c) => c.text.includes(price.toFixed(2)));
    if (tariffName) pool = pool.filter((c) => c.text.toLowerCase().includes(tariffName.toLowerCase()));
    const chosen = pool[0];
    if (!chosen) return { ok: false, seen: info.slice(0, 20).map((c) => c.text.slice(0, 80)) };
    const target = chosen.r.closest(".ui-radiobutton")?.querySelector(".ui-radiobutton-box") ?? stand(chosen.r);
    target.scrollIntoView({ block: "center" });
    target.click();
    return { ok: true, text: chosen.text.slice(0, 100) };
  },
  classRe.source,
  quoted,
  tariffName,
);
if (!picked.ok) {
  log(`Could not find the fare radio automatically. Visible fare rows: ${JSON.stringify(picked.seen)}`);
  // Save the fares area's HTML so the selectors can be fixed without copy-pasting anything by hand.
  const html = await page.evaluate(() => {
    const row = [...document.querySelectorAll("tr,div")].find((e) => /TARIFF/.test(e.innerText ?? "") && e.querySelector("input[type=radio]") && (e.innerText ?? "").length < 3000);
    return row ? row.outerHTML : document.body.innerHTML.slice(0, 200000);
  });
  fs.writeFileSync(path.join(OUT, "tariff.html"), html);
  log("Saved the page's fare HTML to tariff.html");
  await stop("fare selection needs a human — send me steps.log and the screenshot");
}
log(`Selected fare: ${picked.text}`);
await sleep(1500);
await dismissPopups(); // e.g. the PRM-seating notice can appear right after a PRM fare is chosen
await shot("fare-selected");
if (DRY) await stop("--dry: fare selected; stopping before continuing to the seat step (no seat held)");
// After choosing the fare HHR shows a continue button (name not yet confirmed); click the first visible one.
if (!(await clickByText(/^Next$/i))) await stop("Next button not found under the fares table");
log("Clicked Next under the fares table.");

// ---- 4. seat step (HHR reserves a seat automatically; we accept it) -----------------------------
await sleep(1000);
await dismissPopups(); // e.g. the PRM-seating notice can also appear once seats are being assigned
if (!(await waitForText(/SEAT RESERVED|CHOOSE YOUR SEAT/i, 45000))) await stopIfBouncedHome("the seat step");
await sleep(1500);
await dismissPopups();
await shot("seat-step");
const seatPageText = await bodyText();
const seatText = seatPageText.match(/Coach:\s*\d+\s*\d+/)?.[0];
log(`Seat step open. ${seatText ?? ""}`);

// HHR auto-assigns seats; we never pick one. Confirm what it actually did rather than assume: the
// whole party reserved together in ONE coach (proceed, as always), or something less — short on
// seats, or split across coaches (stop and let a human decide; never proceed on a guess). The
// reserved-seat section reads as one "Coach: NNN" label followed by that coach's seat numbers,
// repeated per coach if more than one is involved — seen live for a single coach (e.g. "Coach:009
// 254 255 249 250 258 259" for 6 seats); a split would show a second such group.
const seatSection = seatPageText.match(/SEAT RESERVED([\s\S]{0,500}?)(?:Selected|Direction of travel|$)/)?.[1] ?? "";
const coachGroups = [...seatSection.matchAll(/Coach:\s*(\d+)\s*((?:\d{2,4}\s*)+)/g)].map(([, coach, nums]) => ({
  coach,
  seats: nums.trim().split(/\s+/).filter(Boolean),
}));
const reservedCount = coachGroups.reduce((sum, g) => sum + g.seats.length, 0);
const distinctCoaches = [...new Set(coachGroups.map((g) => g.coach))];
if (coachGroups.length === 0) {
  await stop("could not read the reserved-seat list on the seat step — not safe to assume everyone got seated");
} else if (distinctCoaches.length > 1) {
  await stop(
    `HHR could not seat the whole party together: ${reservedCount} seat(s) reserved split across coaches ${distinctCoaches.join(", ")} — needs a human decision (different train/date, or accept a split), not proceeding automatically.`,
  );
} else if (reservedCount !== req.seats) {
  await stop(
    `HHR reserved ${reservedCount} seat(s) in coach ${distinctCoaches[0]}, but this booking needs ${req.seats} — not proceeding automatically.`,
  );
} else {
  log(`All ${reservedCount} seat(s) reserved together in coach ${distinctCoaches[0]}.`);
}
const totalMatch = (await bodyText()).match(/PRICE:\s*\S*\s*([\d,]+\.\d{2})/);
if (totalMatch && quoted) {
  const hhrTotal = Number(totalMatch[1].replace(",", ""));
  // Compare against OUR total for every traveler (not just the per-adult fare the old check used,
  // which only ever happened to be right for a single adult and flagged every real multi-traveler
  // booking as "price changed"). Mirrors lib/hhr/pricing.ts — keep the two in sync; see that file's
  // comment for the evidence behind each number (infant = free, confirmed from a real booking's own
  // breakdown; PRM = 50%, not yet independently confirmed). A mismatch here is real information, not
  // necessarily our estimate being wrong, so it's worth reading rather than only loosening tolerance.
  const CHILD_DISCOUNT = { economy: 0.5, business: 0.4 };
  const INFANT_DISCOUNT = 1;
  const PRM_DISCOUNT = 0.5;
  const fareFraction = (tr) => {
    if (tr.kind === "infant") return 1 - INFANT_DISCOUNT;
    const base = tr.kind === "child" ? 1 - CHILD_DISCOUNT[req.travel_class] : 1;
    return tr.prm ? Math.min(base, 1 - PRM_DISCOUNT) : base;
  };
  const expectedTotal = travelers.reduce((sum, t) => sum + quoted * fareFraction({ kind: t.kind, prm: Boolean(t.prm) }), 0);
  const expectMax = expectedTotal * 1.005;
  expectMaxTotal = expectMax;
  log(`Price check: HHR total SAR ${hhrTotal.toFixed(2)}, our estimate SAR ${expectedTotal.toFixed(2)} (per-adult fare SAR ${quoted.toFixed(2)}).`);
  if (hhrTotal > expectMax) {
    const msg = `price changed: HHR shows ${hhrTotal.toFixed(2)}, we estimated ${expectedTotal.toFixed(2)} (per-adult ${quoted.toFixed(2)})`;
    if (SKIP_PRICE_CHECK) log(`--skip-price-check: continuing despite ${msg}`);
    else await stop(msg);
  }
}
await dismissPopups();
if (!(await clickByText(/^Next$/i))) await stop("Next button not found on the seat step");

// ---- 5. traveler + contact details ----------------------------------------------------------
if (!(await waitForText(/TRAVELER INFORMATION/i, 30000))) await stopIfBouncedHome("the traveler form");
await sleep(1200);
await dismissPopups();

// HHR's own slot order (e.g. adult, its infant, next adult, its infant, then children) does NOT
// match our travelers array order (adult, adult, child, child, infant, infant, from the database),
// and field names differ by role too (nationality_N for adult/infant, nationalityChildren_N for
// child; a PRM checkbox has only ever been seen on child slots, never adult, in testing). So: read
// the real slot/role/field-id structure first (always saved, for a paper trail), match our
// travelers to slots by ROLE, not array position, and use each slot's own discovered field ids
// rather than a guessed naming pattern. Any mismatch (wrong count per role, a PRM traveler whose
// slot has no PRM checkbox) stops rather than silently filling the wrong person into a slot.
const slotMap = await page.evaluate(() => {
  const form = document.querySelector('[id*="personalInfoForm"]')?.closest("form") ?? document.body;
  const nodes = [...form.querySelectorAll("*")];
  const groups = [];
  let current = null;
  for (const el of nodes) {
    const text = (el.textContent ?? "").trim();
    const m = /^Traveler (\d+)\s*-\s*(\w+)/.exec(text);
    if (m && text.length < 80 && el.children.length === 0) {
      current = { slot: Number(m[1]), role: m[2].toLowerCase(), fields: [] };
      groups.push(current);
      continue;
    }
    if ((el.tagName === "INPUT" || el.tagName === "SELECT") && current) {
      const idTail = (el.id || el.name || "").split(":").pop();
      if (idTail) current.fields.push({ idTail, type: el.type || el.tagName });
    }
  }
  return groups;
});
fs.writeFileSync(path.join(OUT, "traveler-field-map.json"), JSON.stringify(slotMap, null, 2));
log(`Saved traveler-field-map.json (${slotMap.length} traveler slot(s)).`);

const queues = {
  adult: travelers.filter((t) => t.kind === "adult").slice(),
  child: travelers.filter((t) => t.kind === "child").slice(),
  infant: travelers.filter((t) => t.kind === "infant").slice(),
};
for (const role of ["adult", "child", "infant"]) {
  const slots = slotMap.filter((s) => s.role === role).length;
  if (slots !== queues[role].length) {
    await stop(`traveler form has ${slots} "${role}" slot(s) but the request has ${queues[role].length} — mapping would be unsafe`);
  }
}

const findField = (slot, startsWith) => slot.fields.find((f) => f.idTail.startsWith(startsWith))?.idTail;
const nationalityMatcher = (nat) => `(t) => t.toLowerCase().startsWith(${JSON.stringify(nat.toLowerCase())})`;
const DOC = { passport: "Passport", national_id: "National Id", iqama: "Iqama" };

// One traveler's fields. Called once per traveler, then called again for everyone near the end (see
// below) to win back any field a later ajax refresh reset — this fixes the drift rather than merely
// detecting it, without needing to know exactly what triggers it.
async function fillTraveler(slot, t) {
  const n = slot.slot;
  await setField(`firstNameTraveler_${n}`, t.first_name);
  if (n === 1 && t.middle_name) await setField("middleNameTraveler", t.middle_name);
  await setField(`familyNameTraveler_${n}`, t.family_name);
  await setField(`birthDate_${n}`, ddmmyyyy(t.dob));
  await pickOption(`sex_${n}`, `(t) => t.toLowerCase() === ${JSON.stringify(t.gender.toLowerCase())}`);
  await pickOption(`documentType_${n}`, `(t) => t === ${JSON.stringify(DOC[t.doc_type] ?? t.doc_type)}`);
  await setField(`document_${n}`, t.doc_id);
  if (t.doc_expiry) await setField(`expireDate_${n}`, ddmmyyyy(t.doc_expiry));
  const natTail = findField(slot, "nationality");
  if (!natTail) await stop(`no nationality field found for slot ${n} (${slot.role})`);
  await pickOption(natTail, nationalityMatcher(t.nationality));
  if (t.prm) {
    const prmTail = findField(slot, "specialNeed");
    if (!prmTail) {
      await stop(
        `traveler "${t.first_name}" (${t.kind}) needs PRM but slot ${n} (${slot.role}) has no PRM checkbox on this form — cannot safely mark PRM for this role here`,
      );
    }
    // Idempotent: only click if not already checked, so re-running this doesn't toggle it back off.
    await page.evaluate((tail) => {
      const el = [...document.querySelectorAll("input[type=checkbox]")].find((e) => e.id.endsWith(":" + tail));
      if (el && !el.checked) el.click();
    }, prmTail);
  }
  return natTail;
}

const assignments = [];
for (const slot of [...slotMap].sort((a, b) => a.slot - b.slot)) {
  if (!queues[slot.role] || queues[slot.role].length === 0) await stop(`unexpected traveler role "${slot.role}" in slot ${slot.slot}`);
  const t = queues[slot.role].shift();
  const n = slot.slot;
  const natTail = await fillTraveler(slot, t);
  log(`Filled slot ${n} (${slot.role}) with ${t.first_name} (our record: ${t.kind}${t.prm ? ", PRM" : ""}).`);
  assignments.push({ n, natTail, t, slot });
}

// Contact = the CUSTOMER's phone/email so HHR sends the ticket to them.
const phone = req.contact_phone; // stored as "<prefix><number>", e.g. +966500123456
const prefixes = await page.evaluate(() => {
  const el = [...document.querySelectorAll("select")].find((e) => e.id.endsWith(":phonePrefix"));
  return el ? [...el.options].map((o) => o.text.trim()) : [];
});
const prefixOpt = prefixes
  .map((t) => ({ t, code: t.match(/\+\d+/)?.[0] }))
  .filter((p) => p.code && phone.startsWith(p.code))
  .sort((a, b) => b.code.length - a.code.length)[0];
if (!prefixOpt) await stop(`no phone-prefix option matches ${phone}`);
const localNumber = phone.slice(prefixOpt.code.length);
await pickOption("phonePrefix", `(t) => t === ${JSON.stringify(prefixOpt.t)}`);
await setField("phone", localNumber);
await setField("phoneConfirm", localNumber);
await setField("mail", req.contact_email);
await setField("confirmMail", req.contact_email);
await page.evaluate(() => {
  const c = [...document.querySelectorAll("input[type=checkbox]")].find((e) => e.id.endsWith(":tripCondition"));
  if (c && !c.checked) c.click();
});
await shot("personal-info-filled");
log("Contact + terms filled.");

// Filling one traveler's fields can reset a DIFFERENT, already-filled traveler's nationality back to
// the account's own default — caught live, and not tied to a fixed slot: it moved from slot 1 to
// slot 2 between two runs once a blind reverse-order re-apply was tried. So instead of guessing an
// order that outruns it, converge on it: read every field back, re-apply only the ones that actually
// drifted, and repeat until a full pass finds nothing wrong (or give up and stop after a few rounds
// rather than loop forever against something that never settles).
async function readField(idTail) {
  return page.evaluate((tail) => {
    const el = [...document.querySelectorAll("input,select")].find((e) => (e.id || e.name).split(":").pop() === tail);
    if (!el) return undefined;
    return el.tagName === "SELECT" ? (el.options[el.selectedIndex]?.text ?? "").trim() : el.value;
  }, idTail);
}
const allChecks = assignments.flatMap(({ n, natTail, t }) => [
  { idTail: `firstNameTraveler_${n}`, expected: t.first_name, matches: (a, e) => a === e, reapply: () => setField(`firstNameTraveler_${n}`, t.first_name) },
  { idTail: `familyNameTraveler_${n}`, expected: t.family_name, matches: (a, e) => a === e, reapply: () => setField(`familyNameTraveler_${n}`, t.family_name) },
  { idTail: `birthDate_${n}`, expected: ddmmyyyy(t.dob), matches: (a, e) => a === e, reapply: () => setField(`birthDate_${n}`, ddmmyyyy(t.dob)) },
  {
    idTail: `sex_${n}`,
    expected: t.gender,
    matches: (a, e) => a.toLowerCase() === e.toLowerCase(),
    reapply: () => pickOption(`sex_${n}`, `(t) => t.toLowerCase() === ${JSON.stringify(t.gender.toLowerCase())}`),
  },
  {
    idTail: `documentType_${n}`,
    expected: DOC[t.doc_type] ?? t.doc_type,
    matches: (a, e) => a === e,
    reapply: () => pickOption(`documentType_${n}`, `(t) => t === ${JSON.stringify(DOC[t.doc_type] ?? t.doc_type)}`),
  },
  { idTail: `document_${n}`, expected: t.doc_id, matches: (a, e) => a === e, reapply: () => setField(`document_${n}`, t.doc_id) },
  {
    idTail: natTail,
    expected: t.nationality,
    matches: (a, e) => a.toLowerCase().startsWith(e.toLowerCase()),
    reapply: () => pickOption(natTail, nationalityMatcher(t.nationality)),
    label: `slot ${n} (${t.first_name}) nationality`,
  },
]);

let mismatches = [];
const MAX_ROUNDS = 4;
for (let round = 1; round <= MAX_ROUNDS; round++) {
  mismatches = [];
  for (const c of allChecks) {
    const actual = await readField(c.idTail);
    if (actual === undefined || !c.matches(actual, c.expected)) mismatches.push({ ...c, actual });
  }
  if (mismatches.length === 0) break;
  log(
    `Verification round ${round}: ${mismatches.length} field(s) drifted (${mismatches.map((m) => m.label ?? m.idTail).join(", ")}) — re-applying just those.`,
  );
  for (const m of mismatches) await m.reapply();
  await sleep(400);
}
if (mismatches.length > 0) {
  const details = mismatches.map((m) => `${m.label ?? `field "${m.idTail}"`}: expected "${m.expected}", found "${m.actual}"`);
  fs.writeFileSync(path.join(OUT, "verification-mismatches.json"), JSON.stringify(details, null, 2));
  await stop(`traveler data would not stay put after ${MAX_ROUNDS} attempts — not safe to submit:\n  ${details.join("\n  ")}`);
}
log(`Verified all ${assignments.length} traveler(s): every field matches what we set.`);

// Press the form's Next button to move to the payment page (it does not charge anything; the card form
// and the real Pay button come next, and the robot never presses those).
// Only the button that belongs to the traveler form (id contains "personalInfoForm"); the seat step's own
// hidden "Next" is still in the page and clicking it would resubmit the seat step (blank page).
await sleep(1000);
await dismissPopups();
if (!(await clickByText(/^(Next|Pay)$/i, { tag: 'button[id*="personalInfoForm"],a[id*="personalInfoForm"],input[id*="personalInfoForm"][type=submit]' }))) {
  await stop("continue button not found in the traveler form");
}
log("Clicked the traveler form's continue button.");
if (!(await waitForText(/PAYMENT INFORMATION|Card number/i, 30000))) await stopIfBouncedHome("the payment page");
await shot("payment-page");
log("PAYMENT PAGE REACHED.");

// Select the card network (Mastercard/Visa/mada) only — this does not touch the card number, CVV,
// expiry or OTP, and does not click Pay. Those stay entirely yours, same as always.
// HHR's payment page keeps redirecting/re-rendering for a moment after it first shows; a page.evaluate
// that lands in the middle of that fails with "Execution context was destroyed". Let the page settle
// and try again instead of crashing the whole booking.
async function retryAfterNavigation(fn, tries = 6) {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i >= tries || !/context was destroyed|navigation|detached|Target closed/i.test(String(e?.message ?? e))) throw e;
      await sleep(1500);
      await page.waitForNetworkIdle({ idleTime: 800, timeout: 10000 }).catch(() => {});
    }
  }
}

await sleep(2500);
await page.waitForNetworkIdle({ idleTime: 800, timeout: 10000 }).catch(() => {});
const methodPicked = await retryAfterNavigation(() => page.evaluate(() => {
  // At this point in the flow HHR shows exactly one radio: the card-network choice above the (still
  // empty) card number/CVV/expiry fields — no other radio exists on the payment page before it.
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const radios = [...document.querySelectorAll("input[type=radio]")].filter(visible);
  if (radios.length !== 1) return false; // ambiguous or none — leave it to the human rather than guess
  const r = radios[0];
  const target = r.closest(".ui-radiobutton")?.querySelector(".ui-radiobutton-box") ?? r;
  target.click();
  return true;
}));
if (methodPicked) {
  await sleep(500);
  await shot("payment-method-selected");
  log("Selected the card payment method.");
} else {
  log("Could not find a payment-method option to select.");
}

const CONFIRM_RE = /booking (has been )?(confirmed|completed)|thank you|ticket number|booking number|reservation number/i;
let confirmation = null;
let paidSar = null;

if (AUTOPAY === "off") {
  // ---- a person pays in the open window --------------------------------------------------------
  setRobot("awaiting_payment", "Everything is filled in. Enter the card details (and OTP if asked) in the HHR window and press Pay.");
  console.log("\n>>> Your turn: complete the payment in the open window. The robot does not touch card fields. <<<\n");
  await notify(`💳 ${req.reference}: ready at HHR's card page — enter the card + OTP in the HHR window and press Pay.`);
  const end = Date.now() + 15 * 60 * 1000;
  while (Date.now() < end) {
    const txt = await bodyText().catch(() => "");
    if (CONFIRM_RE.test(txt) && !/Card number/i.test(txt)) {
      confirmation = txt;
      break;
    }
    await sleep(2000);
  }
  if (!confirmation) await stop("no confirmation seen within 15 minutes (payment not completed?) — the seat hold will expire on HHR's side");
} else {
  // ---- the robot reads (shadow) or fills and pays (on) the card form ----------------------------
  // The card fields can appear a moment after the method is chosen (or after the page re-renders), so
  // look for up to ~25 s before deciding they are not there.
  let form = await retryAfterNavigation(() => inspectPaymentForm(page));
  for (let i = 0; !form.ok && i < 10; i++) {
    await sleep(2500);
    form = await retryAfterNavigation(() => inspectPaymentForm(page));
  }
  if (!form.ok) {
    // Leave a description of the page (field names/types and button labels only — no personal or card data).
    const description = await describePaymentPage(page).catch((e) => [{ error: String(e?.message ?? e) }]);
    fs.writeFileSync(path.join(OUT, "payment-form-diagnostic.json"), JSON.stringify(description, null, 2));
    log(`Payment page layout saved to ${path.join(OUT, "payment-form-diagnostic.json")}`);
    await shot("payment-form-not-found");
  }
  log(`Card form check — ${form.summary}`);
  if (AUTOPAY === "shadow") {
    const note = form.ok
      ? `Shadow run OK: the card form was recognised (${form.found.join(", ")}). Nothing was typed or paid.`
      : `Shadow run: the card form was NOT fully recognised (${form.summary}). Nothing was typed or paid.`;
    setRobot("idle", note);
    await notify(`🔎 ${req.reference}: ${note}`);
    await browser.close();
    process.exit(0);
  }

  // AUTOPAY=on — every check below happens before any card digit is typed.
  if (!form.ok) await stop(`not paying: the card form was not recognised (${form.summary})`);
  let card;
  try {
    card = loadCard();
  } catch (e) {
    await stop(`not paying: ${e.message}`);
  }
  paidSar = await readPaymentTotal(page);
  const perBookingMax = Number(process.env.AUTOPAY_MAX_SAR ?? 1500);
  const dailyMax = Number(process.env.AUTOPAY_DAILY_MAX_SAR ?? 5000);
  if (expectMaxTotal === null) await stop("not paying: the fare was never price-checked at the seat step");
  if (paidSar !== null && paidSar > expectMaxTotal) await stop(`not paying: HHR's payment page shows SAR ${paidSar.toFixed(2)}, more than the expected SAR ${expectMaxTotal.toFixed(2)}`);
  const limit = paidSar ?? expectMaxTotal;
  if (limit > perBookingMax) await stop(`not paying: SAR ${limit.toFixed(2)} is above the per-booking limit (AUTOPAY_MAX_SAR=${perBookingMax})`);
  const spent = (() => {
    const d = new DatabaseSync(DB_PATH, { readOnly: true });
    try {
      return Number(d.prepare("SELECT COALESCE(SUM(hhr_paid_sar), 0) AS s FROM booking_requests WHERE pay_started_at > ?").get(new Date(Date.now() - 86_400_000).toISOString()).s);
    } finally {
      d.close();
    }
  })();
  if (spent + limit > dailyMax) await stop(`not paying: SAR ${spent.toFixed(2)} already spent today plus SAR ${limit.toFixed(2)} would pass the daily limit (AUTOPAY_DAILY_MAX_SAR=${dailyMax})`);

  setRobot("running", "Paying on HHR.");
  log(`Paying SAR ${limit.toFixed(2)}${paidSar === null ? " (total not shown on the page; using the checked estimate)" : ""}.`);
  const result = await payWithCard(
    {
      page,
      dbPath: DB_PATH,
      requestId: req.id,
      reference: req.reference,
      log,
      setRobot,
      markStage,
      sensitive: () => {
        noShots = true;
      },
      saveDiagnostic: (data, n) => {
        const file = path.join(OUT, `payment-wait-${n}.json`);
        fs.writeFileSync(file, JSON.stringify(data, null, 2));
        log(`Waiting on HHR/bank with no result yet — page description (digits masked) saved to ${file}`);
      },
    },
    card,
  );
  card = null;
  log(`Payment outcome: ${result.state}${result.note ? ` (${result.note})` : ""}`);
  if (result.state === "confirmed") {
    confirmation = result.text;
  } else if (result.state === "form") {
    await stop(`not paid — ${result.note}. Nothing was charged; retrying is safe.`);
  } else if (result.state === "declined") {
    markStage("declined");
    payStarted = false;
    await stop(`the card was declined ("${result.note}"). Nothing was booked. Sort out the card or its limit, then retry.`);
  } else {
    await stop(`after pressing Pay: ${result.note}.`);
  }
}

noShots = false;
await shot("confirmation");
const ref = confirmation.match(/(?:booking|reservation|ticket)\s*(?:number|no\.?|id)?\s*[:#]?\s*([A-Z0-9-]{6,})/i)?.[1] ?? "";
log(`CONFIRMED. HHR reference: ${ref || "(not parsed — see screenshot)"}`);

// Write back (this script is the only writer besides the admin app; short single statement).
markStage("confirmed", { paidSar });
payStarted = false;
if (ref) {
  const w = new DatabaseSync(DB_PATH);
  w.exec("PRAGMA busy_timeout = 5000");
  w.prepare("UPDATE booking_requests SET hhr_booking_ref = ?, status = 'ordered', updated_at = ? WHERE id = ?").run(ref, new Date().toISOString(), req.id);
  w.close();
  log("Database updated: status=ordered.");
  setRobot("done", `Booked on HHR. Reference ${ref}.`);
  await notify(`✅ ${req.reference}: booked on HHR. Reference ${ref}. The customer's ticket email goes out shortly.`);
} else {
  setRobot("done", "Payment went through but the HHR reference could not be read — check the confirmation screenshot and enter it by hand.");
  await notify(`❗ ${req.reference}: PAID on HHR but the booking reference could not be read. Open HHR 'Manage my bookings', copy the reference into the admin and mark the request ordered.${adminLink(req.id) ? `\n${adminLink(req.id)}` : ""}`);
}
await browser.close();
process.exit(0);
