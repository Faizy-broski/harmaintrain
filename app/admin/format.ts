import type { RequestStatus } from "@/lib/db";

export const STATION_NAMES: Record<string, string> = {
  MAK: "Makkah",
  JED: "Jeddah Sulimaniyah",
  KAIA: "Jeddah Airport",
  KAEC: "KAEC",
  MAD: "Madinah",
};

export const DOC_TYPES: Record<string, string> = {
  passport: "Passport",
  national_id: "National ID",
  iqama: "Iqama",
};

export const STATUSES: RequestStatus[] = ["new", "ordered", "cancelled"];

export const PAYMENT_LABEL: Record<string, { text: string; tone: string }> = {
  unpaid: { text: "Unpaid", tone: "bg-gray-100 text-gray-700" },
  paid: { text: "Paid", tone: "bg-emerald-100 text-emerald-800" },
  failed: { text: "Payment failed", tone: "bg-red-100 text-red-700" },
  refunded: { text: "Refunded", tone: "bg-purple-100 text-purple-800" },
};

/** YYYY-MM-DD -> dd/MM/yyyy, the format HHR's forms use */
export const dmy = (iso: string) => iso.split("-").reverse().join("/");

// Saudi Arabia is UTC+3 all year, so departures can be placed on the timeline with a fixed offset.
export const departureMs = (travelDate: string, departTime: string) =>
  Date.parse(`${travelDate}T${departTime}:00+03:00`);

/** Wrapped so components don't call Date.now() directly during render. */
export const nowMs = () => Date.now();

export function timeAgo(iso: string, now: number): string {
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.floor(hours / 24)} d ago`;
}

export interface Urgency {
  label: string;
  tone: "red" | "amber";
}

/** Pending requests whose train is close (or already gone) need attention first. */
export function urgencyOf(
  r: { status: RequestStatus; travel_date: string; depart_time: string },
  now: number
): Urgency | null {
  if (r.status !== "new") return null;
  const hours = (departureMs(r.travel_date, r.depart_time) - now) / 3_600_000;
  if (hours < 0) return { label: "Departed", tone: "red" };
  if (hours < 3) return { label: `in ${Math.max(1, Math.round(hours * 60))} min`, tone: "red" };
  if (hours < 12) return { label: `in ${Math.round(hours)} h`, tone: "amber" };
  return null;
}
