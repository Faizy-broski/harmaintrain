import * as cheerio from "cheerio";
import { HhrSession } from "./http";
import { recordHhrFailure, recordHhrSuccess } from "./health";
import { toHhrDate } from "./client";
import { toHhrStationId, type StationCode } from "./stations";
import { HhrError, type Tariff, type TrainFares } from "./types";

const BASE = "https://sar.hhr.sa";
const PORTLET = "_ossportlet_WAR_ossliferay_";
const AJAX_HEADERS = { "Faces-Request": "partial/ajax", "X-Requested-With": "XMLHttpRequest" };

interface JsfShell {
  source: string;
  form: string;
  viewState: string;
  ajaxUrl: string;
}

/** Reads the PrimeFaces remote command, view state and AJAX endpoint out of a booking page. */
function parseShell(html: string): JsfShell {
  const $ = cheerio.load(html);
  const script = $("script")
    .toArray()
    .map((el) => $(el).text())
    .find((t) => t.includes("RemoteCommand=function"));
  const command = script?.match(/RemoteCommand=function\([^)]*\)\{PrimeFaces\.ab\(\{s:"([^"]+)",f:"([^"]+)"/);
  const viewState = $('input[name="javax.faces.ViewState"]').first().val();
  const ajaxUrl = $('input[name="javax.faces.encodedURL"]').first().val();
  if (!command || typeof viewState !== "string" || typeof ajaxUrl !== "string") {
    throw new HhrError("Unrecognised HHR booking page", "parse");
  }
  return { source: command[1], form: command[2], viewState, ajaxUrl };
}

function ajaxForm(shell: JsfShell, sessionStorage: string): Record<string, string> {
  return {
    "javax.faces.partial.ajax": "true",
    "javax.faces.source": shell.source,
    "javax.faces.partial.execute": shell.source,
    [shell.source]: shell.source,
    sessionStorage,
    [shell.form]: shell.form,
    "javax.faces.encodedURL": shell.ajaxUrl,
    "javax.faces.ViewState": shell.viewState,
  };
}

function classOf(label: string): "business" | "economy" | null {
  if (/business/i.test(label)) return "business";
  if (/economy/i.test(label)) return "economy";
  return null;
}

/** Parses the tariff panels of the train row HHR expanded for us. */
export function parseTariffs(html: string, trainNumber: string): Pick<TrainFares, "business" | "economy"> {
  const $ = cheerio.load(html);

  const expanded = $("tr.ui-expanded-row-content").first();
  if (expanded.length === 0) {
    // Not expanded: either the train does not run on this date, or the page changed.
    const listed = $("tr[data-ri]").filter((_, el) => $(el).text().includes(trainNumber)).length > 0;
    if (!listed && $("tr[data-ri]").length > 0) {
      throw new HhrError(`Train ${trainNumber} is not listed for this date`, "notFound");
    }
    throw new HhrError("HHR did not expand a train row", "parse");
  }
  // The row above the expanded content is the train itself; make sure it is the one we asked for.
  if (!expanded.prev("tr").text().includes(trainNumber)) {
    throw new HhrError("HHR expanded a different train than requested", "parse");
  }

  const tabs = expanded.find(".ui-tabs-nav li a");
  const panels = expanded.find(".ui-tabs-panel");
  if (tabs.length === 0 || tabs.length !== panels.length) {
    throw new HhrError("Unrecognised HHR tariff layout", "parse");
  }

  const result: Pick<TrainFares, "business" | "economy"> = { business: [], economy: [] };
  let rowsSeen = 0;
  tabs.each((i, tab) => {
    const cls = classOf($(tab).text());
    if (!cls) return;
    const tariffs: Tariff[] = [];
    $(panels[i])
      .find("tr.tariff-row")
      .each((_, row) => {
        rowsSeen++;
        const name = $(row).find("td.tariff-name").text().trim();
        const price = parseFloat($(row).find("td.tariff-price").text().replace(/[^\d.]/g, ""));
        // A class with no bookable fare (e.g. sold out) can show a row without a name or price;
        // it simply has no fare to offer.
        if (!name || !Number.isFinite(price)) return;
        // HHR can list the very same fare more than once (e.g. one row per coach or segment); the customer
        // only needs to see it once, and a repeated name + price must not appear as separate choices.
        if (tariffs.some((t) => t.name === name && t.price === price)) return;
        tariffs.push({ name, price });
      });
    result[cls] = tariffs.sort((a, b) => a.price - b.price);
  });
  // Rows exist but none was readable in either class: that is a layout change, not a sold-out train.
  if (rowsSeen > 0 && result.business.length + result.economy.length === 0) {
    throw new HhrError("Could not read a tariff row", "parse");
  }
  return result;
}

/** Train numbers HHR's booking page lists for this journey and date. */
export function parseListedTrains(html: string): Set<string> {
  const $ = cheerio.load(html);
  const listed = new Set<string>();
  $("tr[data-ri]").each((_, row) => {
    const match = $(row).children("td").text().match(/\b\d{5}\b/);
    if (match) listed.add(match[0]);
  });
  return listed;
}

/**
 * Original HHR fares (per adult) for one train, as the booking site shows them.
 *
 * This walks the same requests a browser makes after pressing "Booking" on the timetable, up to
 * the fare list. It never selects a tariff and never reaches the seat-selection step, so nothing
 * is reserved. Each call is a fresh session, so pass it through a cache.
 */
const DEBUG = process.env.HHR_DEBUG === "1";

async function fetchTrainFaresOnce(
  from: StationCode,
  to: StationCode,
  isoDate: string,
  trainNumber: string
): Promise<TrainFares> {
  const fragment = await fetchResultsFragment(from, to, isoDate, trainNumber);
  return { ...parseTariffs(fragment, trainNumber), fetchedAt: new Date().toISOString() };
}

/** Runs HHR's own booking start-up and returns the results fragment (the train list, one train expanded). */
async function fetchResultsFragment(
  from: StationCode,
  to: StationCode,
  isoDate: string,
  trainNumber: string
): Promise<string> {
  const session = new HhrSession();
  const t0 = Date.now();
  const lap = (label: string) => {
    if (DEBUG) console.log(`[fares] ${label} +${Date.now() - t0}ms`);
  };

  // 1. Session cookie + Liferay's p_auth token
  const menu = await session.get(`${BASE}/timetable-menu`);
  const auth = menu.body.match(/p_auth=([A-Za-z0-9]+)/)?.[1];
  if (menu.status !== 200 || !auth) throw new HhrError("Could not start an HHR session", "session");
  lap("session");

  // 2. The timetable's own "Booking" link (redirects into the booking app)
  const goBooking = new URLSearchParams({
    p_p_id: "HhrFlatTimetables",
    p_p_lifecycle: "1",
    p_p_state: "normal",
    p_p_mode: "view",
    "_HhrFlatTimetables_javax.portlet.action": "goBooking",
    _HhrFlatTimetables_idToStation: String(toHhrStationId(to)),
    _HhrFlatTimetables_departureDate: toHhrDate(isoDate),
    _HhrFlatTimetables_trainNumber: trainNumber,
    _HhrFlatTimetables_idFromStation: String(toHhrStationId(from)),
    p_auth: auth,
  });
  const shell1Res = await session.get(`${BASE}/timetable?${goBooking}`);
  if (shell1Res.status !== 200) throw new HhrError(`HHR booking responded ${shell1Res.status}`, "session");
  const shell1 = parseShell(shell1Res.body);
  lap("goBooking");

  // 3. The page's own start-up call, which answers with a redirect to the search page
  const started = await session.post(shell1.ajaxUrl, ajaxForm(shell1, ""), AJAX_HEADERS);
  const redirectRaw = started.body.match(/<redirect url="([^"]+)"/)?.[1];
  if (started.status !== 200 || !redirectRaw) throw new HhrError("HHR booking did not continue", "session");
  // The URL is XML-escaped (&amp;); decode it.
  const redirect = cheerio.load(`<a href="${redirectRaw}"></a>`)("a").attr("href") ?? redirectRaw;
  const shell2Res = await session.get(redirect);
  if (shell2Res.status !== 200) throw new HhrError(`HHR booking responded ${shell2Res.status}`, "session");
  const shell2 = parseShell(shell2Res.body);
  lap("search page");

  // 4. The search page's start-up call renders the results, with the chosen train's fares expanded
  const results = await session.post(shell2.ajaxUrl, ajaxForm(shell2, "1"), AJAX_HEADERS);
  const fragment = results.body.match(
    new RegExp(`<update id="${PORTLET}"><!\\[CDATA\\[([\\s\\S]*?)\\]\\]></update>`)
  )?.[1];
  if (results.status !== 200 || !fragment) throw new HhrError("HHR returned no fare results", "parse");

  lap("results");
  return fragment;
}

/**
 * Which of these trains does HHR's booking page actually list? The timetable can show trains the
 * booking page does not offer, so the site only shows a train once both agree. Uses the same start-up
 * flow as fares (seeded with any train from the timetable); one call covers the whole journey/date.
 */
export function fetchBookableTrains(
  from: StationCode,
  to: StationCode,
  isoDate: string,
  seedTrain: string
): Promise<Set<string>> {
  return withSlot(async () => {
    const fragment = await fetchResultsFragment(from, to, isoDate, seedTrain);
    // An empty set is a real answer: booking is not open for that date yet (the timetable runs about
    // a month further ahead than the booking page). fetchResultsFragment already fails loudly if the
    // page itself is not the results page we expect.
    return parseListedTrains(fragment);
  });
}

// ---- Politeness towards HHR: dedupe identical in-flight lookups and cap concurrency ----

const MAX_CONCURRENT = 3;
let running = 0;
const waiting: (() => void)[] = [];
const inFlight = new Map<string, Promise<TrainFares>>();

async function withSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (running >= MAX_CONCURRENT) await new Promise<void>((resolve) => waiting.push(resolve));
  running++;
  try {
    return await fn();
  } finally {
    running--;
    waiting.shift()?.();
  }
}

export function fetchTrainFares(
  from: StationCode,
  to: StationCode,
  isoDate: string,
  trainNumber: string
): Promise<TrainFares> {
  const key = `${from}|${to}|${isoDate}|${trainNumber}`;
  const existing = inFlight.get(key);
  if (existing) return existing;

  const promise = withSlot(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const fares = await fetchTrainFaresOnce(from, to, isoDate, trainNumber);
        recordHhrSuccess("fares");
        return fares;
      } catch (err) {
        lastError = err;
        if (err instanceof HhrError && err.kind === "notFound") {
          // HHR answered normally; that train just isn't listed for this date.
          recordHhrSuccess("fares");
          throw err;
        }
        if (err instanceof HhrError && err.kind === "parse") {
          recordHhrFailure("fares", err.kind);
          throw err;
        }
      }
    }
    recordHhrFailure("fares", lastError instanceof HhrError ? lastError.kind : "unreachable");
    if (lastError instanceof HhrError) throw lastError;
    throw new HhrError(
      `Could not reach HHR: ${lastError instanceof Error ? lastError.message : String(lastError)}`,
      "unreachable"
    );
  }).finally(() => inFlight.delete(key));

  inFlight.set(key, promise);
  return promise;
}
