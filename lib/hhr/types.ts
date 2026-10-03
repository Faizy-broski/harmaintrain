import type { StationCode } from "./stations";

export type TravelClass = "economy" | "business";

/** One fare HHR offers for a train and class, per adult, e.g. "Economy promo" at 181.99 SAR. */
export interface Tariff {
  name: string;
  price: number;
}

export interface TrainFares {
  business: Tariff[];
  economy: Tariff[];
  /** ISO timestamp of when HHR was actually queried */
  fetchedAt: string;
}

export interface HhrTrain {
  trainNumber: string;
  /** ISO date of departure, YYYY-MM-DD */
  date: string;
  /** 24h HH:mm */
  departTime: string;
  arriveTime: string;
  durationMin: number;
  stops: number;
  /** Intermediate stations the train calls at, in order */
  via: StationCode[];
  /** Seats HHR reports as remaining. null when HHR does not report a figure. */
  seats: { business: number | null; economy: number | null };
}

export interface TimetableResult {
  trains: HhrTrain[];
  /** ISO timestamp of when HHR was actually queried (not when the response was served) */
  fetchedAt: string;
}

export class HhrError extends Error {
  constructor(
    message: string,
    readonly kind: "unreachable" | "parse" | "session" | "notFound"
  ) {
    super(message);
    this.name = "HhrError";
  }
}
