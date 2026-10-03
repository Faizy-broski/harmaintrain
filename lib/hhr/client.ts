import { HhrSession } from "./http";
import { recordHhrFailure, recordHhrSuccess } from "./health";
import { parseTimetable } from "./parse";
import { toHhrStationId, type StationCode } from "./stations";
import { HhrError, type TimetableResult } from "./types";

const TIMETABLE_URL = "https://sar.hhr.sa/timetable";

/** YYYY-MM-DD -> dd/MM/yyyy (HHR's date format) */
export function toHhrDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  return `${d}/${m}/${y}`;
}

/**
 * Fetches the timetable for one route and date straight from sar.hhr.sa.
 * The results page is a plain GET (the search form just POSTs and gets redirected to it),
 * so no session cookie or CSRF token is needed.
 */
export async function fetchTimetable(
  from: StationCode,
  to: StationCode,
  isoDate: string
): Promise<TimetableResult> {
  const query = new URLSearchParams({
    p_p_id: "HhrFlatTimetables",
    p_p_lifecycle: "0",
    "_HhrFlatTimetables_javax.portlet.action": "sendTicketData",
    _HhrFlatTimetables_idFromStation: String(toHhrStationId(from)),
    _HhrFlatTimetables_idToStation: String(toHhrStationId(to)),
    _HhrFlatTimetables_departureDate: toHhrDate(isoDate),
    _HhrFlatTimetables_datePattern: "dd/MM/yyyy",
    _HhrFlatTimetables_language: "en_US",
    _HhrFlatTimetables_formDate: String(Date.now()),
  }).toString();

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { status, body } = await new HhrSession().get(`${TIMETABLE_URL}?${query}`);
      if (status !== 200) throw new HhrError(`HHR responded ${status}`, "unreachable");
      const result = { trains: parseTimetable(body), fetchedAt: new Date().toISOString() };
      recordHhrSuccess("timetable");
      return result;
    } catch (err) {
      lastError = err;
      // A markup change won't fix itself on retry.
      if (err instanceof HhrError && err.kind === "parse") {
        recordHhrFailure("timetable", err.kind);
        throw err;
      }
    }
  }

  recordHhrFailure("timetable", lastError instanceof HhrError ? lastError.kind : "unreachable");
  if (lastError instanceof HhrError) throw lastError;
  const reason = lastError instanceof Error ? lastError.message : String(lastError);
  throw new HhrError(`Could not reach HHR: ${reason}`, "unreachable");
}
