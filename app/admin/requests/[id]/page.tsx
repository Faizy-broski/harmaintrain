import { cache } from "react";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { siteFromHeaders } from "@/lib/site";
import { getRequest, getTripRequests, getWaitingOtp, listTravelers, type RequestRow, type TravelerRow } from "@/lib/db";
import { fareFraction, legTotal } from "@/lib/hhr/pricing";
import { saudiDateISO } from "@/lib/date";
import { stripeAccountLabel } from "@/lib/stripe";
import { SITE_LABEL, SITE_MAIL, robotEnabled } from "@/lib/site";
import { mailConfigured } from "@/lib/mail";
import { checkPaymentAction, clearPayStageAction, markTicketBookedAction, refundRequestAction, submitOtpAction, resendTicketEmailAction, startBookingAction, updateRequestAction } from "../../actions";
import AutoRefresh from "../../AutoRefresh";
import { requireAdmin } from "../../guard";
import CopyButton from "../../CopyButton";
import LiveSeats from "./LiveSeats";
import TicketUpload from "./TicketUpload";
import SendTicketButton from "./SendTicketButton";
import AdminHeader from "../../AdminHeader";
import DeleteBookingButton from "../../DeleteBookingButton";
import {
  DOC_TYPES,
  PAYMENT_LABEL,
  STATION_NAMES,
  STATUSES,
  STATUS_LABEL,
  dateLong,
  dmy,
  nextStep,
  nowMs,
  partyText,
  sameTravelers,
  timeAgo,
  urgencyOf,
  type NextStep,
} from "../../format";

export const metadata = { title: "Booking" };

const labelOf = (kind: string) => (kind === "adult" ? "Adult" : kind === "child" ? "Child" : "Infant");
const genderOf = (g: string) => (g === "male" ? "Male" : g === "female" ? "Female" : g);
const fullName = (t: TravelerRow) => [t.first_name, t.middle_name, t.family_name].filter(Boolean).join(" ");

// Plain text for pasting into HHR's booking form (one ticket at a time).
const travelerText = (r: RequestRow, travelers: TravelerRow[]) =>
  [
    `Reference: ${r.reference}`,
    `${STATION_NAMES[r.from_station]} to ${STATION_NAMES[r.to_station]}, ${dmy(r.travel_date)} ${r.depart_time}, train ${r.train_number}, ${r.travel_class}`,
    r.tariff_name && r.tariff_price !== null ? `Fare: ${r.tariff_name} SAR ${r.tariff_price.toFixed(2)} per adult` : "",
    "",
    ...travelers.map((t, i) =>
      [
        `${i + 1}. ${labelOf(t.kind)}: ${t.first_name} ${t.middle_name ?? ""} ${t.family_name}`.replace(/\s+/g, " "),
        `DOB ${dmy(t.dob)}`,
        genderOf(t.gender),
        `${DOC_TYPES[t.doc_type] ?? t.doc_type} ${t.doc_id}`,
        `expires ${dmy(t.doc_expiry)}`,
        t.nationality,
        t.prm ? "PRM" : "",
      ]
        .filter(Boolean)
        .join(" | ")
    ),
    "",
    `Contact: ${r.contact_phone} | ${r.contact_email}`,
  ]
    .filter((line, i, all) => line !== "" || (all[i - 1] !== "" && i !== all.length - 1))
    .join("\n");

const getOne = cache((id: number) => getRequest(id));

/** What this ticket is called on screen. */
const ticketName = (r: RequestRow) => (!r.trip_group ? "ticket" : r.leg === "outbound" ? "departure ticket" : "return ticket");
const journeyLabel = (r: RequestRow) => (!r.trip_group ? "One way" : r.leg === "outbound" ? "Departure" : "Return");
const isActive = (r: RequestRow) => ["queued", "running", "awaiting_payment", "awaiting_otp"].includes(r.robot_status);

export default async function RequestPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requireAdmin();
  const { id: idParam } = await params;
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const r = getOne(id);
  // A booking belongs to the website it was made on; the other website's admin can't open it.
  if (!r || r.site !== siteFromHeaders(await headers())) notFound();

  const { saved, refundError, paymentCheck, ticket, mail, deleteError, otp, ref } = await searchParams;
  const noticeText = EMAIL_NOTICE[typeof ticket === "string" ? `ticket-${ticket}` : typeof mail === "string" ? `mail-${mail}` : typeof otp === "string" ? `otp-${otp}` : typeof ref === "string" ? `ref-${ref}` : ""];
  const paymentCheckMessage = typeof paymentCheck === "string" ? PAYMENT_CHECK_MESSAGE[paymentCheck] : undefined;
  const now = nowMs();

  // A round trip is one booking made of two tickets (one HHR purchase each). Whichever ticket is
  // opened, the whole booking is shown: customer, passengers and payment once, then each ticket.
  const isTrip = Boolean(r.trip_group);
  const legs = r.trip_group ? getTripRequests(r.trip_group) : [r];
  const travelersByLeg = listTravelers(legs.map((l) => l.id));
  const first = legs[0];
  const firstTravelers = travelersByLeg.get(first.id) ?? [];
  // Passengers are shown once when both tickets carry the same people, otherwise under each ticket.
  const sharedPassengers = legs.every((l) => sameTravelers(firstTravelers, travelersByLeg.get(l.id) ?? []));
  const banner = nextStep(
    legs.map((l) => ({
      label: ticketName(l),
      status: l.status,
      payment_status: l.payment_status,
      // With the robot panel hidden, its old state must not drive the banner.
      robot_status: SHOW_BOOKING_ROBOT ? l.robot_status : "idle",
      pay_stage: SHOW_BOOKING_ROBOT ? l.pay_stage : null,
      email_ticket_at: l.email_ticket_at,
    }))
  );

  return (
    <>
      <AdminHeader
        title={isTrip ? `Round trip ${r.trip_group}` : `Booking ${r.reference}`}
        subtitle={`${SITE_LABEL[r.site]} · received ${timeAgo(first.created_at, now)}`}
        backHref={`/admin?status=${r.status}`}
        backLabel="Back to bookings"
      />
      <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
        {saved && <Notice tone="border-emerald-200 bg-emerald-50 text-emerald-800">Saved.</Notice>}
        {paymentCheckMessage && <Notice tone={paymentCheckMessage.tone}>{paymentCheckMessage.text}</Notice>}
        {noticeText && <Notice tone={noticeText.tone}>{noticeText.text}</Notice>}
        {deleteError === "paid" && (
          <Notice tone="border-red-200 bg-red-50 text-red-800" alert>
            This booking is paid, so it can&apos;t be deleted. Refund it first (Payment section), then delete it.
          </Notice>
        )}
        {refundError && (
          <Notice tone="border-red-200 bg-red-50 text-red-800" alert>
            Refund failed ({refundError}). {refundError === "stripe" ? "See the server logs for Stripe's error." : ""}
          </Notice>
        )}

        <NextStepBanner step={banner} />

        <BookingSummary legs={legs} travelersByLeg={travelersByLeg} first={first} isTrip={isTrip} sharedPassengers={sharedPassengers} now={now} />

        <TicketEmailCard legs={legs} isTrip={isTrip} />

        {legs.map((leg) => (
          <TicketPanel
            key={leg.id}
            r={leg}
            travelers={travelersByLeg.get(leg.id) ?? []}
            isTrip={isTrip}
            showPassengers={!sharedPassengers}
          />
        ))}

        <MoreOptions legs={legs} isTrip={isTrip} />

        <section className="rounded-xl border border-red-200 bg-red-50/40 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm">
            <h2 className="font-bold text-red-800">Delete booking</h2>
            <p className="text-xs text-gray-600 mt-0.5 max-w-xl">
              Permanently removes {isTrip ? "this round trip (both tickets)" : "this booking"}, its passengers and any open payment page.
              For clearing out test bookings; a paid booking must be refunded first.
            </p>
          </div>
          <DeleteBookingButton
            id={r.id}
            label={isTrip ? "Delete round trip" : "Delete booking"}
            warning={`Permanently delete ${isTrip ? `round trip ${r.trip_group} (both tickets)` : r.reference}? This cannot be undone.`}
          />
        </section>
      </main>
    </>
  );
}

const CARD = "bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6";
/** A section inside a ticket panel: a rule above it instead of a nested card. */
const SUB = "border-t border-gray-100 pt-4 space-y-3";

function Notice({ tone, alert, children }: { tone: string; alert?: boolean; children: React.ReactNode }) {
  return (
    <div role={alert ? "alert" : "status"} className={`rounded-lg border px-4 py-2 text-sm ${tone}`}>
      {children}
    </div>
  );
}

const STEP_STYLE: Record<NextStep["tone"], { box: string; label: string }> = {
  action: { box: "border-[#8c6d2f] bg-amber-50 text-amber-950", label: "Do next" },
  info: { box: "border-blue-200 bg-blue-50 text-blue-900", label: "Status" },
  warn: { box: "border-amber-300 bg-amber-50 text-amber-950", label: "Attention" },
  danger: { box: "border-red-300 bg-red-50 text-red-900", label: "Stop and check" },
  ok: { box: "border-emerald-200 bg-emerald-50 text-emerald-900", label: "Done" },
};

function NextStepBanner({ step }: { step: NextStep }) {
  const s = STEP_STYLE[step.tone];
  return (
    <div role="status" className={`rounded-xl border-l-4 border px-4 py-3 text-sm flex flex-wrap items-baseline gap-x-3 gap-y-1 ${s.box}`}>
      <span className="text-[11px] font-bold uppercase tracking-wide opacity-80">{s.label}</span>
      <span className="font-semibold">{step.text}</span>
    </div>
  );
}

function StatusChip({ r }: { r: RequestRow }) {
  const working = SHOW_BOOKING_ROBOT && r.status === "new" && isActive(r);
  const text = working ? "Robot working" : STATUS_LABEL[r.status];
  const tone = working
    ? "bg-blue-100 text-blue-800"
    : r.status === "ordered"
      ? "bg-emerald-100 text-emerald-800"
      : r.status === "cancelled"
        ? "bg-gray-200 text-gray-600"
        : "bg-amber-100 text-amber-800";
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${tone}`}>{text}</span>;
}

function JourneyRow({ r }: { r: RequestRow }) {
  const urgency = urgencyOf(r, nowMs());
  return (
    <div className="grid grid-cols-[84px_1fr] sm:grid-cols-[96px_1fr_auto] gap-x-3 gap-y-1 items-start py-3 first:pt-0 last:pb-0">
      <span className="text-[11px] font-bold uppercase tracking-wide text-[#006c35] pt-0.5">{journeyLabel(r)}</span>
      <div className="min-w-0">
        <div className="font-bold text-base text-gray-900">
          {STATION_NAMES[r.from_station]} → {STATION_NAMES[r.to_station]}
        </div>
        <div className="text-sm text-gray-700">
          {dateLong(r.travel_date)} · <span className="font-semibold">{r.depart_time}</span> → {r.arrive_time} · Train {r.train_number} ·{" "}
          <span className="capitalize">{r.travel_class}</span>
        </div>
      </div>
      <div className="col-start-2 sm:col-start-3 flex items-center gap-2">
        {urgency && (
          <span
            className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${urgency.tone === "red" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}
          >
            Departs {urgency.label}
          </span>
        )}
        <StatusChip r={r} />
      </div>
    </div>
  );
}

function PassengerTable({ travelers }: { travelers: TravelerRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs text-left">
        <thead className="text-gray-500 border-b">
          <tr>
            {["Passenger", "Type", "Date of birth", "Gender", "Document", "Number", "Expires", "Nationality", "PRM"].map((h) => (
              <th key={h} className="py-1 pr-3 font-medium whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {travelers.map((t) => (
            <tr key={t.id} className="border-b last:border-0 align-top">
              <td className="py-1.5 pr-3 font-semibold text-gray-900 whitespace-nowrap">{fullName(t)}</td>
              <td className="py-1.5 pr-3">{labelOf(t.kind)}</td>
              <td className="py-1.5 pr-3 whitespace-nowrap">{dmy(t.dob)}</td>
              <td className="py-1.5 pr-3">{genderOf(t.gender)}</td>
              <td className="py-1.5 pr-3">{DOC_TYPES[t.doc_type] ?? t.doc_type}</td>
              <td className="py-1.5 pr-3 font-mono">{t.doc_id}</td>
              <td className="py-1.5 pr-3 whitespace-nowrap">{dmy(t.doc_expiry)}</td>
              <td className="py-1.5 pr-3">{t.nationality}</td>
              <td className="py-1.5 pr-3">{t.prm ? "Yes" : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const sentAt = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-GB") : null);

/** Everything about the customer and what they paid, in one place at the top. */
function BookingSummary({
  legs,
  travelersByLeg,
  first,
  isTrip,
  sharedPassengers,
  now,
}: {
  legs: RequestRow[];
  travelersByLeg: Map<number, TravelerRow[]>;
  first: RequestRow;
  isTrip: boolean;
  sharedPassengers: boolean;
  now: number;
}) {
  const lead = (travelersByLeg.get(first.id) ?? [])[0];
  const phoneDigits = first.contact_phone.replace(/\D/g, "");
  return (
    <section className={`${CARD} space-y-5`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-3">
          <h1 className="font-mono font-bold text-xl">{isTrip ? first.trip_group : first.reference}</h1>
          <span className="text-xs text-gray-500">{isTrip ? "Round trip · 2 tickets to buy on HHR" : "One-way booking"}</span>
        </div>
        <span className="text-xs text-gray-500" title={new Date(first.created_at).toLocaleString("en-GB")}>
          Received {timeAgo(first.created_at, now)}
        </span>
      </div>

      <div className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-gray-50/60 px-4 py-3">
        {legs.map((l) => (
          <JourneyRow key={l.id} r={l} />
        ))}
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-sm">
        <div className="space-y-2">
          <h2 className="text-[11px] uppercase tracking-wide text-gray-500 font-bold">Customer</h2>
          <div className="font-semibold text-base text-gray-900">{lead ? fullName(lead) : "—"}</div>
          <div>
            <a className="text-emerald-700 hover:text-[#006c35] underline" href={`https://wa.me/${phoneDigits}`}>
              {first.contact_phone}
            </a>
            <span className="text-xs text-gray-500"> · WhatsApp</span>
          </div>
          <div>
            <a className="text-emerald-700 hover:text-[#006c35] underline break-all" href={`mailto:${first.contact_email}`}>
              {first.contact_email}
            </a>
          </div>
          <div className="text-xs text-gray-600">{partyText(first)} {isTrip ? "on each ticket" : ""}</div>
        </div>
        <PaymentBlock r={first} isTrip={isTrip} ticketSent={legs.some((l) => Boolean(l.email_ticket_at))} />
      </dl>

      {sharedPassengers && (
        <div className="space-y-2">
          <h2 className="text-[11px] uppercase tracking-wide text-gray-500 font-bold">
            Passengers{isTrip ? " (same on both tickets)" : ""}
          </h2>
          <PassengerTable travelers={travelersByLeg.get(first.id) ?? []} />
        </div>
      )}

      <p className="text-xs text-gray-500">
        Emails to the customer: request received {sentAt(first.email_received_at) ? `✓ ${sentAt(first.email_received_at)}` : "— not sent"} · payment
        received {sentAt(first.email_paid_at) ? `✓ ${sentAt(first.email_paid_at)}` : "— not sent"} · from {SITE_MAIL[first.site].address}
        {!mailConfigured(first.site) && (
          <span className="text-amber-800"> (email is not set up for this site on the server, so nothing is being sent)</span>
        )}
      </p>
    </section>
  );
}

const PAYMENT_CHECK_MESSAGE: Record<string, { text: string; tone: string }> = {
  paid: { text: "Stripe confirms this payment — it's now recorded as paid.", tone: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  unpaid: { text: "Stripe says this checkout was not paid.", tone: "border-amber-200 bg-amber-50 text-amber-900" },
  "no-session": { text: "This booking never reached Stripe checkout, so there's nothing to check.", tone: "border-amber-200 bg-amber-50 text-amber-900" },
  stripe: { text: "Couldn't reach Stripe — check STRIPE_SECRET_KEY on the server and the server logs.", tone: "border-red-200 bg-red-50 text-red-800" },
  notfound: { text: "Booking not found.", tone: "border-red-200 bg-red-50 text-red-800" },
};

function PaymentBlock({ r, isTrip, ticketSent }: { r: RequestRow; isTrip: boolean; ticketSent: boolean }) {
  const label = PAYMENT_LABEL[r.payment_status];
  return (
    <div className="space-y-2">
      <h2 className="text-[11px] uppercase tracking-wide text-gray-500 font-bold">Customer payment (Stripe)</h2>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`inline-block rounded px-2 py-0.5 text-xs font-bold ${label.tone}`}>{label.text}</span>
        {r.amount_charged_sar !== null && <span className="font-semibold text-base text-gray-900">SAR {r.amount_charged_sar.toFixed(2)}</span>}
      </div>
      <p className="text-xs text-gray-600">
        {r.paid_at ? `Paid ${new Date(r.paid_at).toLocaleString("en-GB")}` : "Not paid yet"}
        {isTrip && r.amount_charged_sar !== null ? " — one payment covers both tickets" : ""}
      </p>
      {r.stripe_payment_intent_id && (
        <p className="text-[11px] text-gray-500">
          Stripe payment <span className="font-mono">{r.stripe_payment_intent_id}</span> · account{" "}
          <span className="font-medium">{stripeAccountLabel(r.stripe_account)}</span>
        </p>
      )}
      <div className="flex flex-wrap gap-2 pt-1">
        {r.payment_status !== "paid" && r.payment_status !== "refunded" && r.stripe_checkout_session_id && (
          <form action={checkPaymentAction}>
            <input type="hidden" name="id" value={r.id} />
            <button className="px-3 py-1.5 rounded-lg bg-[#8c6d2f] hover:bg-[#b8923e] text-white text-xs font-bold">Check payment with Stripe</button>
          </form>
        )}
        {r.payment_status === "paid" && !ticketSent && (
          <form action={refundRequestAction}>
            <input type="hidden" name="id" value={r.id} />
            <button className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 text-xs font-bold">
              Refund the customer{isTrip ? " (whole round trip)" : ""}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

/** One ticket to buy on HHR: its cost, the robot, the HHR reference, the ticket and the customer's ticket email. */
function TicketPanel({
  r,
  travelers,
  isTrip,
  showPassengers,
}: {
  r: RequestRow;
  travelers: TravelerRow[];
  isTrip: boolean;
  showPassengers: boolean;
}) {
  const canCheckSeats = r.status === "new" && r.travel_date >= saudiDateISO();
  const title = isTrip ? (r.leg === "outbound" ? "Departure ticket" : "Return ticket") : "Ticket to buy on HHR";
  return (
    <section className={`${CARD} space-y-4 ${isTrip ? "border-l-4 border-l-[#006c35]" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-gray-900">{title}</h2>
          <p className="text-sm text-gray-700">
            {STATION_NAMES[r.from_station]} → {STATION_NAMES[r.to_station]} · {dateLong(r.travel_date)} · {r.depart_time}
          </p>
          <p className="text-[11px] text-gray-500 font-mono">{r.reference}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusChip r={r} />
          <CopyButton text={travelerText(r, travelers)} label="Copy details for HHR" />
        </div>
      </div>

      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3 text-sm">
        <Item label="Train" value={`${r.train_number} · ${r.travel_class}`} />
        <Item label="Seats" value={`${r.seats} seat${r.seats === 1 ? "" : "s"}`} />
        <Item
          label="You pay HHR (expected)"
          value={
            r.tariff_price !== null
              ? `SAR ${(travelers.reduce((acc, tv) => acc + (r.tariff_price ?? 0) * fareFraction({ kind: tv.kind, prm: Boolean(tv.prm) }, r.travel_class), 0)).toFixed(2)}`
              : "—"
          }
        />
        <Item
          label="Customer price (with our markup)"
          value={
            r.tariff_price !== null
              ? `SAR ${legTotal({ tariffPrice: r.tariff_price, travelClass: r.travel_class }, travelers.map((tv) => ({ kind: tv.kind, prm: Boolean(tv.prm) }))).toFixed(2)}`
              : "—"
          }
        />
        <Item label="HHR fare per adult" value={r.tariff_name && r.tariff_price !== null ? `${r.tariff_name} · SAR ${r.tariff_price.toFixed(2)}` : "—"} />
        {canCheckSeats && <Item label="Seats left on HHR now" value={<LiveSeats id={r.id} />} />}
      </dl>

      {showPassengers && (
        <div className={SUB}>
          <h3 className="text-[11px] uppercase tracking-wide text-gray-500 font-bold">Passengers on this ticket</h3>
          <PassengerTable travelers={travelers} />
        </div>
      )}

      <RobotBlock r={r} />
      <TicketDetailsBlock r={r} />

    </section>
  );
}

/** Rarely needed: notes, the price paid on HHR, or changing a ticket's status by hand. */
function MoreOptions({ legs, isTrip }: { legs: RequestRow[]; isTrip: boolean }) {
  return (
    <details className={`${CARD} group`}>
      <summary className="cursor-pointer text-sm font-semibold text-gray-700 hover:text-gray-900">
        More options: notes, price paid on HHR, cancel or reopen a ticket
      </summary>
      <div className="space-y-6 pt-4">
        {legs.map((r) => (
          <form key={r.id} action={updateRequestAction} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <input type="hidden" name="id" value={r.id} />
            <input type="hidden" name="hhrBookingRef" value={r.hhr_booking_ref ?? ""} />
            <div className="sm:col-span-4 text-sm font-bold text-gray-900">
              {isTrip ? (r.leg === "outbound" ? "Departure ticket" : "Return ticket") : "Ticket"} <span className="font-mono text-xs text-gray-500">{r.reference}</span>
            </div>
            <label className="text-xs">
              <span className="block mb-1 font-medium text-gray-600">Status</span>
              <select name="status" defaultValue={r.status} className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm bg-white">
                {STATUSES.map((st) => (
                  <option key={st} value={st}>{STATUS_LABEL[st]}</option>
                ))}
              </select>
            </label>
            <label className="text-xs">
              <span className="block mb-1 font-medium text-gray-600">Price paid on HHR (SAR)</span>
              <input name="finalPrice" type="number" step="0.01" min="0" defaultValue={r.final_price ?? ""} className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm" />
            </label>
            <span className="hidden sm:block" />
            <button className="py-2 bg-[#8c6d2f] hover:bg-[#b8923e] text-white font-bold rounded-lg text-sm">Save</button>
            <label className="text-xs sm:col-span-4">
              <span className="block mb-1 font-medium text-gray-600">Notes</span>
              <textarea name="notes" rows={2} maxLength={2000} defaultValue={r.notes ?? ""} className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm" />
            </label>
          </form>
        ))}
      </div>
    </details>
  );
}

/** What the operator does per ticket: type the HHR reference, drop in the ticket PDF. Nothing else. */
function TicketDetailsBlock({ r }: { r: RequestRow }) {
  const booked = r.status === "ordered" && Boolean(r.hhr_booking_ref);
  const hasPdf = Boolean(r.ticket_file);
  return (
    <div className={SUB}>
      <h3 className="text-[11px] uppercase tracking-wide text-gray-500 font-bold">After you book it on HHR</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
        <div className="space-y-2">
          <div className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            HHR booking reference
            {booked && <span className="text-emerald-700 text-xs font-bold">✓ saved</span>}
          </div>
          <form action={markTicketBookedAction} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="id" value={r.id} />
            <input
              name="hhrBookingRef"
              defaultValue={r.hhr_booking_ref ?? ""}
              maxLength={60}
              required
              placeholder="e.g. HHR12345"
              aria-label="HHR booking reference"
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono w-48"
            />
            <button className="px-4 py-2 rounded-lg bg-[#8c6d2f] hover:bg-[#b8923e] text-white text-sm font-bold">{booked ? "Update" : "Save"}</button>
          </form>
          {!booked && <p className="text-xs text-gray-500">Saving it marks this ticket as Booked.</p>}
        </div>
        <div className="space-y-2">
          <div className="text-sm font-semibold text-gray-900">
            Ticket PDF <span className="text-xs font-normal text-gray-500">(optional, attached to the customer&apos;s email)</span>
          </div>
          <TicketUpload id={r.id} hasFile={hasPdf} />
        </div>
      </div>
    </div>
  );
}

/** One place, one button, for emailing the customer their ticket(s). */
function TicketEmailCard({ legs, isTrip }: { legs: RequestRow[]; isTrip: boolean }) {
  const live = legs.filter((l) => l.status !== "cancelled");
  const allReady = live.length > 0 && live.every((l) => l.status === "ordered" && Boolean(l.hhr_booking_ref));
  const first = legs[0];
  const sent = first.email_ticket_at;
  const missing = live.filter((l) => !(l.status === "ordered" && l.hhr_booking_ref));
  const what = isTrip ? "tickets" : "ticket";
  const legName = (l: RequestRow) => (isTrip ? (l.leg === "outbound" ? "Departure" : "Return") : "Ticket");
  return (
    <section className={`${CARD} space-y-3`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Email the {what} to the customer</h2>
          <p className="text-xs text-gray-500">
            {isTrip ? "One email with both tickets (and their PDFs, if uploaded)" : "One email with the ticket (and its PDF, if uploaded)"} to {first.contact_email}, with a copy to{" "}
            {SITE_MAIL[first.site].address}.
          </p>
        </div>
        <form action={resendTicketEmailAction}>
          <input type="hidden" name="id" value={first.id} />
          <SendTicketButton
            disabled={!allReady}
            label={sent ? `Resend the ${what}` : `Send the ${what} now`}
            confirmText={sent ? `The customer already received this email (${sentAt(sent)}). Send it again?` : undefined}
          />
        </form>
      </div>
      <ul className="text-sm space-y-1">
        {live.map((l) => {
          const ok = l.status === "ordered" && Boolean(l.hhr_booking_ref);
          return (
            <li key={l.id} className="flex flex-wrap items-center gap-x-2">
              <span className={ok ? "text-emerald-600 font-bold" : "text-gray-400 font-bold"}>{ok ? "✓" : "○"}</span>
              <span className="font-semibold">{legName(l)}:</span>
              {ok ? (
                <span className="text-gray-700">
                  booked, reference <span className="font-mono">{l.hhr_booking_ref}</span> · PDF {l.ticket_file ? "uploaded" : "not uploaded"}
                </span>
              ) : (
                <span className="text-amber-800">not booked yet. Enter its HHR reference in the {legName(l).toLowerCase()} ticket below.</span>
              )}
            </li>
          );
        })}
      </ul>
      {sent ? (
        <p className="text-sm text-emerald-700 font-semibold">✓ Sent to the customer {sentAt(sent)}</p>
      ) : (
        <p className="text-xs text-gray-500">
          {allReady
            ? "Ready. It also goes out by itself about 5 minutes after the last ticket was booked (right away if a PDF is uploaded)."
            : `The button turns on once ${missing.length > 1 ? "both tickets are" : "the ticket is"} booked.`}
        </p>
      )}
    </section>
  );
}

const EMAIL_NOTICE: Record<string, { text: string; tone: string }> = {
  "ticket-saved": { text: "Ticket PDF saved. It is attached to the customer's ticket email.", tone: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  "ticket-invalid": { text: "That file wasn't accepted — upload a PDF under 8 MB.", tone: "border-red-200 bg-red-50 text-red-800" },
  "mail-sent": { text: "Ticket email sent to the customer (copy to the bookings mailbox).", tone: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  "mail-failed": { text: "Couldn't send the email — check the MAIL_* settings and the server logs.", tone: "border-red-200 bg-red-50 text-red-800" },
  "otp-sent": { text: "Code passed to the robot — it is entering it at HHR now.", tone: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  "otp-none": { text: "The robot isn't waiting for a code any more (it may have timed out). Nothing was sent.", tone: "border-amber-200 bg-amber-50 text-amber-900" },
  "otp-invalid": { text: "A code is 4 to 8 digits.", tone: "border-red-200 bg-red-50 text-red-800" },
  "mail-notready": { text: "Not yet: every ticket must be marked Booked with its HHR reference before the customer's ticket email can be sent.", tone: "border-amber-200 bg-amber-50 text-amber-900" },
  "mail-recent": { text: "That email was only just sent. Wait a couple of minutes before sending it again.", tone: "border-amber-200 bg-amber-50 text-amber-900" },
  "ref-missing": { text: "Enter the HHR booking reference first.", tone: "border-amber-200 bg-amber-50 text-amber-900" },
};

/** The sar.hhr.sa booking robot panel (flip to false to hide it). */
const SHOW_BOOKING_ROBOT = false;

const ROBOT_LABEL: Record<string, { text: string; tone: string }> = {
  idle: { text: "Not started", tone: "bg-gray-100 text-gray-700" },
  queued: { text: "Waiting in the queue", tone: "bg-amber-100 text-amber-800" },
  running: { text: "Robot is booking on HHR", tone: "bg-blue-100 text-blue-800" },
  awaiting_payment: { text: "At HHR's card page — waiting for payment", tone: "bg-purple-100 text-purple-800" },
  awaiting_otp: { text: "Bank code needed — enter it below", tone: "bg-amber-100 text-amber-900" },
  done: { text: "Booked on HHR", tone: "bg-emerald-100 text-emerald-800" },
  failed: { text: "Stopped — needs attention", tone: "bg-red-100 text-red-700" },
};

function RobotBlock({ r }: { r: RequestRow }) {
  if (!SHOW_BOOKING_ROBOT || !robotEnabled(r.site)) return null;
  const label = ROBOT_LABEL[r.robot_status] ?? ROBOT_LABEL.idle;
  const active = isActive(r);
  const otp = r.robot_status === "awaiting_otp" ? getWaitingOtp(r.id) : null;
  const payBlocked = r.pay_stage === "pay_started" || r.pay_stage === "unknown";
  // queueRobot() itself enforces payment_status = 'paid' — this is just so it's obvious *why* the
  // button won't do anything yet, rather than a silent no-op.
  const canStart = r.status === "new" && r.payment_status === "paid" && (r.robot_status === "idle" || r.robot_status === "failed") && !payBlocked && r.pay_stage !== "confirmed";
  const blockedByPayment = r.status === "new" && r.payment_status !== "paid" && (r.robot_status === "idle" || r.robot_status === "failed");
  return (
    <div className={SUB}>
      {active && <AutoRefresh seconds={5} />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-[11px] uppercase tracking-wide text-gray-500 font-bold">Booking robot (sar.hhr.sa)</h3>
          <span className={`inline-block rounded px-2 py-0.5 text-xs font-bold ${label.tone}`}>{label.text}</span>
          {r.robot_updated_at && <span className="ml-2 text-[11px] text-gray-500">{timeAgo(r.robot_updated_at, nowMs())}</span>}
        </div>
        {canStart && (
          <form action={startBookingAction}>
            <input type="hidden" name="id" value={r.id} />
            <button className="px-5 py-2.5 rounded-lg bg-[#8c6d2f] hover:bg-[#b8923e] text-white text-sm font-bold shadow-sm">
              {r.robot_status === "failed" ? "Retry booking" : "Start booking"}
            </button>
          </form>
        )}
      </div>
      {blockedByPayment && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-2">
          Unpaid — booking is blocked until the customer&apos;s Stripe payment clears.
        </p>
      )}
      {otp && (
        <form action={submitOtpAction} className="rounded-lg border-2 border-amber-300 bg-amber-50 p-4 space-y-2">
          <input type="hidden" name="id" value={r.id} />
          <p className="text-sm font-bold text-amber-900">Bank code needed ({otp.purpose === "login" ? "HHR login" : "card payment"})</p>
          <p className="text-xs text-amber-900">
            Type the code from the SMS or email. Waiting since {timeAgo(otp.created_at, nowMs())}; the code is used once and then erased.
            You can also paste the SMS into the Telegram chat.
          </p>
          <div className="flex gap-2">
            <input
              name="otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9 ]{4,9}"
              maxLength={9}
              required
              autoFocus
              placeholder="123456"
              className="flex-1 min-w-0 border border-amber-400 rounded-lg px-3 py-3 text-2xl tracking-[0.3em] font-mono text-center bg-white"
            />
            <button className="px-6 py-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold">Send</button>
          </div>
        </form>
      )}
      {payBlocked && active && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
          <strong>Payment in progress.</strong> The robot has pressed Pay at HHR and is waiting for the result (it may ask for the bank code here).
          Don&apos;t retry or refund while this is running; this page updates by itself.
        </div>
      )}
      {payBlocked && !active && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 space-y-2 text-xs text-red-900">
          <p>
            <strong>Do not retry yet.</strong> The robot stopped after pressing Pay on HHR, so money may have been taken. Open HHR
            &quot;Manage my bookings&quot;: if a ticket for this customer exists, record its reference below and mark the ticket Booked; if
            nothing was bought, allow a retry.
          </p>
          <form action={clearPayStageAction}>
            <input type="hidden" name="id" value={r.id} />
            <button className="px-3 py-1.5 rounded-lg border border-red-400 bg-white font-bold hover:bg-red-100">
              I checked HHR — nothing was bought, allow retry
            </button>
          </form>
        </div>
      )}
      {r.pay_stage === "declined" && !payBlocked && (
        <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-2">
          The last card attempt was declined — nothing was bought. You can retry once the card or limit is sorted.
        </p>
      )}
      {r.robot_note && <p className="text-xs text-gray-700 bg-gray-50 border rounded px-3 py-2">{r.robot_note}</p>}
    </div>
  );
}

function Item({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
