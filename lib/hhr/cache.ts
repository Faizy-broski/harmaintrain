import { fetchTimetable } from "./client";
import { fetchBookableTrains, fetchTrainFares } from "./fares-live";
import { isStationCode } from "./stations";
import type { TimetableResult, TrainFares } from "./types";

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

const bookableCache = (globalForCache.__hhrBookableCache ??= new TtlCache<Set<string>>(() => TIMETABLE_TTL_MS));

/** Trains HHR's booking page lists for this journey and date (cached with the timetable's lifetime). */
export function getCachedBookableTrains(
  from: string,
  to: string,
  date: string,
  seedTrain: string
): Promise<Set<string>> {
  if (!isStationCode(from) || !isStationCode(to)) throw new Error("invalid station");
  return bookableCache.get(`${from}|${to}|${date}`, () => fetchBookableTrains(from, to, date, seedTrain));
}

export function getCachedTimetable(from: string, to: string, date: string): Promise<TimetableResult> {
  if (!isStationCode(from) || !isStationCode(to)) throw new Error("invalid station");
  return timetableCache.get(`${from}|${to}|${date}`, () => fetchTimetable(from, to, date));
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
