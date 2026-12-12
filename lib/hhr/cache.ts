import { fetchTimetable } from "./client";
import { fetchBookableTrains, fetchTrainFares } from "./fares-live";
import { isStationCode, type StationCode } from "./stations";
import type { HhrTrain, TimetableResult, TrainFares } from "./types";
import { heldSeatsForTimetable } from "@/lib/db";

/**
 * Strict TTL cache: an entry older than its TTL is never served (unlike stale-while-revalidate
 * caches, which hand out the old value once more), it lives in memory only (so a restart or deploy
 * starts clean), and concurrent requests for the same key share one lookup.
 */
class TtlCache<T> {
  private entries = new Map<string, { value: T; expires: number }>();
  private pending = new Map<string, Promise<T>>();

  constructor(
    private readonly ttlMs: (value: T) => number,
    private readonly maxEntries = 500
  ) {}

  async get(key: string, load: () => Promise<T>): Promise<T> {
    const hit = this.entries.get(key);
    if (hit && hit.expires > Date.now()) return hit.value;

    const inFlight = this.pending.get(key);
    if (inFlight) return inFlight;

    const promise = load()
      .then((value) => {
        this.entries.set(key, { value, expires: Date.now() + this.ttlMs(value) });
        if (this.entries.size > this.maxEntries) this.prune();
        return value;
      })
      .finally(() => this.pending.delete(key));
    this.pending.set(key, promise);
    return promise;
  }

  /**
   * Like get, but an expired entry younger than maxStaleMs is still answered at once while a fresh
   * copy loads in the background (failures there are ignored; the stale value stays until it ages
   * out). Only for data where a slightly old answer is harmless.
   */
  async getStaleWhileRevalidate(key: string, load: () => Promise<T>, maxStaleMs: number, keepStale: (value: T) => boolean): Promise<T> {
    const hit = this.entries.get(key);
    const now = Date.now();
    if (hit && hit.expires <= now && hit.expires + maxStaleMs > now && keepStale(hit.value)) {
      if (!this.pending.has(key)) this.get(key, load).catch(() => {});
      return hit.value;
    }
    return this.get(key, load);
  }

  private prune() {
    const now = Date.now();
    for (const [key, entry] of this.entries) if (entry.expires <= now) this.entries.delete(key);
    // Still too big: drop the oldest inserted entries.
    for (const key of this.entries.keys()) {
      if (this.entries.size <= this.maxEntries) break;
      this.entries.delete(key);
    }
  }
}

// Seat counts move as people book, so keep them fresh. An empty result is cached only briefly: it
// is either a real no-service day or a hiccup, and a hiccup must not stick.
const TIMETABLE_TTL_MS = 60_000;
const EMPTY_TTL_MS = 15_000;
// Fares change slowly (they follow occupancy) and cost several requests to HHR. The price is
// re-checked against HHR at submit time regardless.
const FARES_TTL_MS = 300_000;

const globalForCache = globalThis as unknown as {
  __hhrTimetableCache?: TtlCache<TimetableResult>;
  __hhrFaresCache?: TtlCache<TrainFares>;
  __hhrBookableCache?: TtlCache<Set<string>>;
};

const timetableCache = (globalForCache.__hhrTimetableCache ??= new TtlCache<TimetableResult>((r) =>
  r.trains.length > 0 ? TIMETABLE_TTL_MS : EMPTY_TTL_MS
));
const faresCache = (globalForCache.__hhrFaresCache ??= new TtlCache<TrainFares>((f) =>
  f.business.length + f.economy.length > 0 ? FARES_TTL_MS : EMPTY_TTL_MS
));

// Which trains HHR's booking page lists changes rarely (seats change, the train list does not), but
// finding out takes ~5 sequential HHR requests, the bulk of a cold search. So it is kept for 30
// minutes and then served stale for up to 6 hours while it refreshes in the background. An empty set
// (booking not open yet for that date) is re-checked after 5 minutes and never served stale, so trains
// appear promptly when HHR opens a new day. Seat counts still come from the 60-second timetable, and
// availability is re-checked against HHR when a booking is submitted.
const BOOKABLE_TTL_MS = 30 * 60_000;
const BOOKABLE_EMPTY_TTL_MS = 5 * 60_000;
const BOOKABLE_MAX_STALE_MS = 6 * 60 * 60_000;
const bookableCache = (globalForCache.__hhrBookableCache ??= new TtlCache<Set<string>>((s) =>
  s.size > 0 ? BOOKABLE_TTL_MS : BOOKABLE_EMPTY_TTL_MS
));

/** Trains HHR's booking page lists for this journey and date. */
export function getCachedBookableTrains(
  from: string,
  to: string,
  date: string,
  seedTrain: string
): Promise<Set<string>> {
  if (!isStationCode(from) || !isStationCode(to)) throw new Error("invalid station");
  return bookableCache.getStaleWhileRevalidate(
    `${from}|${to}|${date}`,
    () => fetchBookableTrains(from, to, date, seedTrain),
    BOOKABLE_MAX_STALE_MS,
    (s) => s.size > 0
  );
}

export function getCachedTimetable(from: string, to: string, date: string): Promise<TimetableResult> {
  if (!isStationCode(from) || !isStationCode(to)) throw new Error("invalid station");
  return timetableCache.get(`${from}|${to}|${date}`, () => fetchTimetable(from, to, date));
}

/**
 * One leg's trains, filtered to what HHR's booking page can actually book, with our own pending
 * requests' seats already subtracted — the exact computation `app/api/timetable/route.ts` exposes
 * over HTTP, factored out so a Server Component (app/results/page.tsx) can call it directly at
 * render time instead of making a client round trip to that same route for its first paint.
 */
export async function getTimetableForLeg(
  from: StationCode,
  to: StationCode,
  date: string
): Promise<{ trains: HhrTrain[]; fetchedAt: string; bookingNotOpen: boolean }> {
  const timetable = await getCachedTimetable(from, to, date);
  const { fetchedAt } = timetable;
  let trains = timetable.trains;
  let bookingNotOpen = false;

  // Only show trains HHR's booking page also lists; the timetable alone can show trains that
  // cannot be booked (it runs about a month further ahead than booking does). If the booking page
  // cannot be read, keep the timetable rather than show nothing.
  if (trains.length > 0) {
    try {
      const bookable = await getCachedBookableTrains(from, to, date, trains[0].trainNumber);
      trains = trains.filter((t) => bookable.has(t.trainNumber));
      bookingNotOpen = bookable.size === 0;
    } catch (err) {
      console.error("[timetable] could not verify bookable trains:", err instanceof Error ? err.message : err);
    }
  }

  // Seats promised to our own pending requests are not yet reflected in HHR's counts.
  let held = new Map<string, { business: number; economy: number }>();
  try {
    held = heldSeatsForTimetable(date, from, to);
  } catch (err) {
    // The final check at submit time is authoritative, so keep showing the timetable.
    console.error("[timetable] could not read held seats:", err instanceof Error ? err.message : err);
  }

  const withAvailability = trains.map((train) => {
    const h = held.get(train.trainNumber) ?? { business: 0, economy: 0 };
    return {
      ...train,
      seats: {
        business: train.seats.business === null ? null : Math.max(0, train.seats.business - h.business),
        economy: train.seats.economy === null ? null : Math.max(0, train.seats.economy - h.economy),
      },
      held: h,
    };
  });

  return { trains: withAvailability, fetchedAt, bookingNotOpen };
}

export function getCachedTrainFares(
  from: string,
  to: string,
  date: string,
  trainNumber: string
): Promise<TrainFares> {
  if (!isStationCode(from) || !isStationCode(to)) throw new Error("invalid station");
  return faresCache.get(`${from}|${to}|${date}|${trainNumber}`, () =>
    fetchTrainFares(from, to, date, trainNumber)
  );
}
