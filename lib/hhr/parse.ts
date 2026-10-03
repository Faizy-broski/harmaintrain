import * as cheerio from "cheerio";
import { fromHhrStationId, type StationCode } from "./stations";
import { HhrError, type HhrTrain } from "./types";

const EMPTY_RESULTS_SELECTOR = "#_HhrTimetables_trainOptionsSearchContainerEmptyResultsMessage";

function toInt(text: string): number | null {
  const match = text.replace(/ /g, " ").match(/\d+/);
  return match ? parseInt(match[0], 10) : null;
}

/**
 * Parses the HTML of HHR's timetable results page.
 * Returns [] only when HHR explicitly says "No results found". If the page has neither
 * train rows nor that message the markup has changed (or we were blocked), so we throw
 * instead of silently showing an empty timetable.
 */
export function parseTimetable(html: string): HhrTrain[] {
  const $ = cheerio.load(html);
  const rows = $("tr.train-short-retail");

  if (rows.length === 0) {
    if ($(EMPTY_RESULTS_SELECTOR).length > 0) return [];
    throw new HhrError("Unrecognised HHR timetable page (no rows, no empty message)", "parse");
  }

  const trains: HhrTrain[] = [];

  rows.each((_, el) => {
    const row = $(el);
    const detail = row.next("tr.tr-detail");
    const cells = row.children("td");

    // "25/09/2026    08:00" (separated by nbsp)
    const depart = cells.eq(0).text().replace(/ /g, " ");
    const departMatch = depart.match(/(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})/);
    const arriveMatch = cells
      .eq(1)
      .text()
      .replace(/ /g, " ")
      .match(/(\d{2}):(\d{2})\s*$/);
    if (!departMatch || !arriveMatch) {
      throw new HhrError(`Could not read times from timetable row: "${depart.trim()}"`, "parse");
    }

    // "2 h 25 m", or just "28 m" when there is no hours part (short journeys).
    const durationText = cells.eq(2).text().replace(/ /g, " ");
    const hours = parseInt(durationText.match(/(\d+)\s*h/i)?.[1] ?? "0", 10);
    const minutes = parseInt(durationText.match(/(\d+)\s*m/i)?.[1] ?? "0", 10);
    const durationMin = hours * 60 + minutes;

    const steps = detail.find(".steps .step");
    const via: StationCode[] = [];
    steps.each((i, step) => {
      if (i === 0 || i === steps.length - 1) return;
      const id = toInt($(step).find(".station").attr("data-station") ?? "");
      const code = id === null ? null : fromHhrStationId(id);
      if (code) via.push(code);
    });

    const seatCount = (cls: "business" | "economy") =>
      toInt(detail.find(`.seats .${cls} .num-value`).first().text());

    const departTime = `${departMatch[4]}:${departMatch[5]}`;
    const bookingHref = detail.find(".book-now a").attr("href") ?? "";

    trains.push({
      trainNumber: bookingHref.match(/trainNumber=(\w+)/)?.[1] ?? `T${departTime}`,
      date: `${departMatch[3]}-${departMatch[2]}-${departMatch[1]}`,
      departTime,
      arriveTime: `${arriveMatch[1]}:${arriveMatch[2]}`,
      durationMin,
      stops: toInt(cells.eq(3).text()) ?? via.length,
      via,
      seats: { business: seatCount("business"), economy: seatCount("economy") },
    });
  });

  return trains;
}
