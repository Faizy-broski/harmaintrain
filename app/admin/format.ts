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

// ---------------------------------------------------------------------------------------------
// Plain-language display helpers for the admin pages (display only — stored values never change).

/** What each stored status is called on screen. */
export const STATUS_LABEL: Record<RequestStatus, string> = { new: "To book", ordered: "Booked", cancelled: "Cancelled" };

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** YYYY-MM-DD -> "Sat 14 Nov 2026". */
export function dateLong(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${MONTHS[m - 1]} ${y}`;
}

/** "1 passenger (1 adult)" / "3 passengers (2 adults, 1 infant)" — zero counts are left out. */
export function partyText(p: { adults: number; children: number; infants: number }): string {
  const total = p.adults + p.children + p.infants;
  const part = (n: number, one: string, many: string) => (n > 0 ? `${n} ${n === 1 ? one : many}` : "");
  const detail = [part(p.adults, "adult", "adults"), part(p.children, "child", "children"), part(p.infants, "infant", "infants")].filter(Boolean).join(", ");
  return `${total} passenger${total === 1 ? "" : "s"}${detail ? ` (${detail})` : ""}`;
}

/** The same people on both tickets of a round trip (compared by name and document number). */
export function sameTravelers(a: { first_name: string; family_name: string; doc_id: string }[], b: typeof a): boolean {
  if (a.length !== b.length) return false;
  const key = (t: (typeof a)[number]) => `${t.first_name}|${t.family_name}|${t.doc_id}`.toLowerCase();
  const left = a.map(key).sort();
  const right = b.map(key).sort();
  return left.every((k, i) => k === right[i]);
}

export interface TicketState {
  label: string; // "departure ticket", "return ticket" or "ticket"
  status: RequestStatus;
  payment_status: string;
  robot_status: string;
  pay_stage: string | null;
  email_ticket_at: string | null;
}

export type NextStep = { tone: "info" | "action" | "warn" | "danger" | "ok"; text: string };

/** One sentence telling the operator what to do now, from the state of the booking's tickets. */
export function nextStep(tickets: TicketState[]): NextStep {
  const payment = tickets[0]?.payment_status;
  if (payment === "refunded") return { tone: "warn", text: "This booking was refunded. Nothing more to do." };
  if (payment === "failed") return { tone: "warn", text: "The customer's payment failed. Nothing to book." };
  if (payment !== "paid") return { tone: "info", text: "Waiting for the customer's payment. Nothing to book yet." };

  const active = (t: TicketState) => ["queued", "running", "awaiting_payment", "awaiting_otp"].includes(t.robot_status);
  const payUnclear = (t: TicketState) => t.pay_stage === "pay_started" || t.pay_stage === "unknown";

  const stuck = tickets.find((t) => payUnclear(t) && !active(t) && t.status === "new");
  if (stuck) {
    return { tone: "danger", text: `Check HHR "Manage my bookings" before doing anything: the robot pressed Pay on the ${stuck.label} and the result is unknown. Money may have been taken.` };
  }
  const otp = tickets.find((t) => t.robot_status === "awaiting_otp");
  if (otp) return { tone: "warn", text: `The bank needs a code for the ${otp.label}. Enter it in the box below.` };
  const paying = tickets.find((t) => payUnclear(t) && active(t));
  if (paying) return { tone: "warn", text: `The robot is paying for the ${paying.label}. Don't retry or refund until it finishes.` };
  const working = tickets.find(active);
  if (working) return { tone: "info", text: `The robot is working on the ${working.label}. This page updates by itself.` };
  const failed = tickets.find((t) => t.robot_status === "failed" && t.status === "new");
  if (failed) return { tone: "danger", text: `The robot stopped on the ${failed.label}. Read its note below, then retry or book it by hand.` };

  const toBook = tickets.filter((t) => t.status === "new");
  if (toBook.length > 0) {
    const what = toBook.length === 1 ? `the ${toBook[0].label}` : `${toBook.length} tickets (${toBook.map((t) => t.label.replace(" ticket", "")).join(" and ")})`;
    return { tone: "action", text: `The customer has paid. Book ${what} on HHR: buy it on sar.hhr.sa, then record its HHR reference below.` };
  }
  const notEmailed = tickets.filter((t) => t.status === "ordered" && !t.email_ticket_at);
  if (notEmailed.length > 0) {
    return { tone: "info", text: "Booked. The customer's ticket email goes out about 5 minutes after the reference is recorded (right away if you upload the ticket PDF)." };
  }
  if (tickets.every((t) => t.status === "cancelled")) return { tone: "warn", text: "This booking is cancelled." };
  return { tone: "ok", text: "All done: every ticket is booked and the customer has been emailed." };
}

/** Where an abandoned customer dropped out. */
export function abandonStage(r: { stripe_checkout_session_id: string | null }): { label: string; tone: string } {
  return r.stripe_checkout_session_id
    ? { label: "Opened payment, didn't pay", tone: "bg-amber-100 text-amber-800" }
    : { label: "Filled the form, never opened payment", tone: "bg-gray-200 text-gray-700" };
}
