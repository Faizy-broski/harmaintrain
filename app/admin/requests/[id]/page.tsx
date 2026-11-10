import { Suspense, cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { siteFromHeaders } from "@/lib/site";
import { getRequest, getTripRequests, getWaitingOtp, listTravelers, type RequestRow, type TravelerRow } from "@/lib/db";
import { legTotal } from "@/lib/hhr/pricing";
import { fetchTimetable } from "@/lib/hhr/client";
import { saudiDateISO } from "@/lib/date";
import { stripeAccountLabel } from "@/lib/stripe";
import { SITE_LABEL, SITE_MAIL, robotEnabled } from "@/lib/site";
import { mailConfigured } from "@/lib/mail";
import { checkPaymentAction, clearPayStageAction, refundRequestAction, submitOtpAction, resendTicketEmailAction, startBookingAction, updateRequestAction } from "../../actions";
import AutoRefresh from "../../AutoRefresh";
import { requireAdmin } from "../../guard";
import CopyButton from "../../CopyButton";
import AdminHeader from "../../AdminHeader";
import DeleteBookingButton from "../../DeleteBookingButton";
import { DOC_TYPES, PAYMENT_LABEL, STATION_NAMES, STATUSES, dmy, nowMs, timeAgo, urgencyOf } from "../../format";

export const metadata = { title: "Request" };

const labelOf = (kind: string) => (kind === "adult" ? "Adult" : kind === "child" ? "Child" : "Infant");

const genderOf = (g: string) => (g === "male" ? "Male" : g === "female" ? "Female" : g);

/** Live (uncached) HHR seat count for this request's train and class. */
async function LiveSeats({ r }: { r: RequestRow }) {
  let seats: number | null | undefined;
  try {
    const { trains } = await fetchTimetable(r.from_station, r.to_station, r.travel_date);
    seats = trains.find((t) => t.trainNumber === r.train_number)?.seats[r.travel_class];
  } catch {
    return <span className="text-amber-700">Could not check (HHR unreachable)</span>;
  }
  if (seats === undefined) {
    return <span className="text-red-700 font-semibold">Train {r.train_number} is not listed by HHR for this date</span>;
  }
  if (seats === null) return <span className="text-amber-700">HHR shows no seat count</span>;
  const short = seats < r.seats;
  return (
    <span
      className={short ? "text-red-700 font-semibold" : "text-emerald-700 font-semibold"}
      title="Total across all coaches of this class, not one coach"
    >
      {seats} left (all coaches) {short ? `— this request needs ${r.seats}` : `— enough for ${r.seats}`}
    </span>
  );
}

// Plain text for pasting into HHR's booking form.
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

  const { saved, refundError, paymentCheck, ticket, mail, deleteError, otp } = await searchParams;
  const noticeText = EMAIL_NOTICE[typeof ticket === "string" ? `ticket-${ticket}` : typeof mail === "string" ? `mail-${mail}` : typeof otp === "string" ? `otp-${otp}` : ""];
  const paymentCheckMessage = typeof paymentCheck === "string" ? PAYMENT_CHECK_MESSAGE[paymentCheck] : undefined;
  const now = nowMs();

  // A round trip is one booking made of two legs (one HHR ticket each): open either leg and you get
  // the whole trip — shared customer and payment once, then each leg's own details and robot.
  const isTrip = Boolean(r.trip_group);
  const legs = r.trip_group ? getTripRequests(r.trip_group) : [r];
  const travelersByLeg = listTravelers(legs.map((l) => l.id));
  const first = legs[0];
  const lead = travelersByLeg.get(first.id)?.[0];
  const phoneDigits = first.contact_phone.replace(/\D/g, "");

  return (
    <>
      <AdminHeader
        title={isTrip ? `Round trip ${r.trip_group}` : `Request ${r.reference}`}
        subtitle={`${SITE_LABEL[r.site]} · received ${timeAgo(first.created_at, now)}`}
        backHref={`/admin?status=${r.status}`}
        backLabel="Back to requests"
      />
      <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
      {saved && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-800">
          Saved.
        </div>
      )}

      {paymentCheckMessage && (
        <div role="status" className={`rounded-lg border px-4 py-2 text-sm ${paymentCheckMessage.tone}`}>
          {paymentCheckMessage.text}
        </div>
      )}

      {noticeText && (
        <div role="status" className={`rounded-lg border px-4 py-2 text-sm ${noticeText.tone}`}>
          {noticeText.text}
        </div>
      )}

      {deleteError === "paid" && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800">
          This booking is paid, so it can&apos;t be deleted. Refund it first (Payment section), then delete it.
        </div>
      )}

      {refundError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800">
          Refund failed ({refundError}). {refundError === "stripe" ? "See server logs for Stripe&apos;s error." : ""}
        </div>
      )}

      <div className="space-y-5">
      {isTrip && (
        <>
          <section className={CARD}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-3">
                <h1 className="font-mono font-bold text-xl">{r.trip_group}</h1>
                <span className="text-xs text-gray-500">round trip · {legs.length} legs</span>
              </div>
              <span className="text-xs text-gray-500" title={new Date(first.created_at).toLocaleString("en-GB")}>
                received {timeAgo(first.created_at, now)}
              </span>
            </div>
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-4 text-sm">
              <Item label="Customer" value={lead ? `${lead.first_name} ${lead.family_name}` : "—"} />
              <Item
                label="Phone"
                value={<a className="text-emerald-700 hover:text-[#006c35] underline" href={`https://wa.me/${phoneDigits}`}>{first.contact_phone}</a>}
              />
              <Item
                label="Email"
                value={<a className="text-emerald-700 hover:text-[#006c35] underline break-all" href={`mailto:${first.contact_email}`}>{first.contact_email}</a>}
              />
              <Item
                label="Payment"
                value={
                  <span className={`inline-block rounded px-2 py-0.5 text-xs font-bold ${PAYMENT_LABEL[first.payment_status].tone}`}>
                    {PAYMENT_LABEL[first.payment_status].text}
                  </span>
                }
              />
              {first.amount_charged_sar !== null && (
                <Item label="Amount charged (Stripe, both legs)" value={`SAR ${first.amount_charged_sar.toFixed(2)} — one payment`} />
              )}
              {legs.map((l) => (
                <Item
                  key={l.id}
                  label={`${l.leg === "outbound" ? "Outbound" : "Return"} leg`}
                  value={`${STATION_NAMES[l.from_station]} → ${STATION_NAMES[l.to_station]} · ${dmy(l.travel_date)} ${l.depart_time} · ${l.status}`}
                />
              ))}
            </dl>
          </section>
          <PaymentPanel r={first} />
        </>
      )}

      {legs.map((leg) => (
        <LegBlock key={leg.id} r={leg} travelers={travelersByLeg.get(leg.id) ?? []} now={now} isTrip={isTrip} />
      ))}

      <section className="rounded-xl border border-red-200 bg-red-50/40 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm">
          <h2 className="font-bold text-red-800">Delete booking</h2>
          <p className="text-xs text-gray-600 mt-0.5 max-w-xl">
            Permanently removes {r.trip_group ? "this round trip (both legs)" : "this request"}, its travelers and any open
            payment page. For clearing out test bookings; a paid booking must be refunded first.
          </p>
        </div>
        <DeleteBookingButton
          id={r.id}
          label={r.trip_group ? "Delete round trip" : "Delete booking"}
          warning={`Permanently delete ${r.trip_group ? `round trip ${r.trip_group} (both legs)` : r.reference}? This cannot be undone.`}
        />
      </section>
      </div>
      </main>
    </>
  );
}

/** Everything about one ticket to buy on HHR: its journey, travelers, emails, robot and status form. */
function LegBlock({ r, travelers, now, isTrip }: { r: RequestRow; travelers: TravelerRow[]; now: number; isTrip: boolean }) {
  const urgency = urgencyOf(r, now);
  const phoneDigits = r.contact_phone.replace(/\D/g, "");
  const canCheckSeats = r.status === "new" && r.travel_date >= saudiDateISO();
  const Heading = isTrip ? "h2" : "h1";

  return (
    <div className={isTrip ? "space-y-5 border-l-4 border-[#006c35] pl-3 sm:pl-4" : "space-y-5"}>
      {isTrip && (
        <h2 className="text-base font-bold text-[#006c35] uppercase tracking-wide">
          ↔ {r.leg === "outbound" ? "Outbound leg" : "Return leg"}
        </h2>
      )}
      <section className={CARD}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-3">
            <Heading className="font-mono font-bold text-xl">{r.reference}</Heading>
            <span className="text-xs text-gray-500" title={new Date(r.created_at).toLocaleString("en-GB")}>
              received {timeAgo(r.created_at, now)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {urgency && (
              <span
                className={`rounded px-2 py-0.5 text-[11px] font-bold uppercase ${
                  urgency.tone === "red" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"
                }`}
              >
                Departs {urgency.label}
              </span>
            )}
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-600">{r.status}</span>
          </div>
        </div>

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-4 text-sm">
          <Item label="Journey" value={`${STATION_NAMES[r.from_station]} → ${STATION_NAMES[r.to_station]}`} />
          <Item label="Date / departs" value={`${dmy(r.travel_date)} · ${r.depart_time} (arr. ${r.arrive_time})`} />
          <Item label="Train / class" value={`${r.train_number} · ${r.travel_class}`} />
          <Item label="Party" value={`${r.adults} adult, ${r.children} child, ${r.infants} infant (${r.seats} seats)`} />
          <Item
            label="Fare chosen (HHR, per adult)"
            value={r.tariff_name && r.tariff_price !== null ? `${r.tariff_name} · SAR ${r.tariff_price.toFixed(2)}` : "—"}
          />
          {r.tariff_price !== null && (
            <Item
              label="Estimated total (this leg, with discounts)"
              value={`SAR ${legTotal(
                { tariffPrice: r.tariff_price, travelClass: r.travel_class },
                travelers.map((tv) => ({ kind: tv.kind, prm: Boolean(tv.prm) }))
              ).toFixed(2)}`}
            />
          )}
          {!isTrip && (
            <>
              <Item
                label="Payment"
                value={
                  <span className={`inline-block rounded px-2 py-0.5 text-xs font-bold ${PAYMENT_LABEL[r.payment_status].tone}`}>
                    {PAYMENT_LABEL[r.payment_status].text}
                  </span>
                }
              />
              {r.amount_charged_sar !== null && <Item label="Amount charged (Stripe)" value={`SAR ${r.amount_charged_sar.toFixed(2)}`} />}
              <Item
                label="Phone"
                value={<a className="text-emerald-700 hover:text-[#006c35] underline" href={`https://wa.me/${phoneDigits}`}>{r.contact_phone}</a>}
              />
              <Item
                label="Email"
                value={<a className="text-emerald-700 hover:text-[#006c35] underline break-all" href={`mailto:${r.contact_email}`}>{r.contact_email}</a>}
              />
            </>
          )}
          {canCheckSeats && (
            <Item
              label="HHR seats right now (this class)"
              value={
                <Suspense fallback={<span className="text-gray-400">Checking HHR…</span>}>
                  <LiveSeats r={r} />
                </Suspense>
              }
            />
          )}
        </dl>
      </section>

      <section className={CARD}>
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-bold">Travelers</h2>
            <CopyButton text={travelerText(r, travelers)} label="Copy details for HHR" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-gray-500 border-b">
                <tr>
                  {["Type", "First", "Middle", "Family", "DOB", "Gender", "Document", "Number", "Expiry", "Nationality", "PRM"].map((h) => (
                    <th key={h} className="py-1 pr-3 font-medium whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {travelers.map((t) => (
                  <tr key={t.id} className="border-b last:border-0 align-top">
                    <td className="py-1.5 pr-3">{labelOf(t.kind)}</td>
                    <td className="py-1.5 pr-3">{t.first_name}</td>
                    <td className="py-1.5 pr-3">{t.middle_name ?? ""}</td>
                    <td className="py-1.5 pr-3">{t.family_name}</td>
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
        </div>
      </section>

      {!isTrip && <PaymentPanel r={r} />}
      <EmailPanel r={r} />
      {SHOW_BOOKING_ROBOT && robotEnabled(r.site) && <RobotPanel r={r} />}

      <section className={CARD}>
        <h2 className="text-sm font-bold">Handle this {isTrip ? (r.leg === "outbound" ? "outbound leg" : "return leg") : "request"}</h2>
        <form action={updateRequestAction} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <input type="hidden" name="id" value={r.id} />
          <label className="text-xs">
            <span className="block mb-1 font-medium text-gray-600">Status</span>
            <select name="status" defaultValue={r.status} className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm bg-white">
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="text-xs">
            <span className="block mb-1 font-medium text-gray-600">Final price charged (SAR)</span>
            <input name="finalPrice" type="number" step="0.01" min="0" defaultValue={r.final_price ?? ""} className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm" />
          </label>
          <label className="text-xs">
            <span className="block mb-1 font-medium text-gray-600">HHR booking reference</span>
            <input name="hhrBookingRef" maxLength={60} defaultValue={r.hhr_booking_ref ?? ""} className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm" />
          </label>
          <button className="py-2 bg-[#8c6d2f] hover:bg-[#b8923e] text-white font-bold rounded-lg text-sm">Save</button>
          <label className="text-xs sm:col-span-4">
            <span className="block mb-1 font-medium text-gray-600">Notes</span>
            <textarea name="notes" rows={3} maxLength={2000} defaultValue={r.notes ?? ""} className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm" />
          </label>
        </form>
      </section>
    </div>
  );
}

const CARD = "bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6 space-y-5";

const EMAIL_NOTICE: Record<string, { text: string; tone: string }> = {
  "ticket-saved": { text: "Ticket PDF saved. It is attached to the customer's ticket email.", tone: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  "ticket-invalid": { text: "That file wasn't accepted — upload a PDF under 8 MB.", tone: "border-red-200 bg-red-50 text-red-800" },
  "mail-sent": { text: "Ticket email sent to the customer (copy to the bookings mailbox).", tone: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  "mail-failed": { text: "Couldn't send the email — check the MAIL_* settings and the server logs.", tone: "border-red-200 bg-red-50 text-red-800" },
  "otp-sent": { text: "OTP passed to the robot — it is entering it at HHR now.", tone: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  "otp-none": { text: "The robot isn't waiting for an OTP any more (it may have timed out). Nothing was sent.", tone: "border-amber-200 bg-amber-50 text-amber-900" },
  "otp-invalid": { text: "An OTP is 4 to 8 digits.", tone: "border-red-200 bg-red-50 text-red-800" },
  "mail-notready": { text: "Mark the request 'ordered' and enter the HHR booking reference first.", tone: "border-amber-200 bg-amber-50 text-amber-900" },
};

const sentAt = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-GB") : "not sent");

function EmailPanel({ r }: { r: RequestRow }) {
  const ready = r.status === "ordered" && Boolean(r.hhr_booking_ref);
  return (
    <section className={CARD}>
      <h2 className="text-sm font-bold">Customer emails ({SITE_MAIL[r.site].address})</h2>
      {!mailConfigured(r.site) && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-2">
          Email is not set up for this site on the server (MAIL_USER_{r.site.toUpperCase()} / MAIL_PASSWORD_{r.site.toUpperCase()}), so nothing is being sent.
        </p>
      )}
      <ul className="text-xs text-gray-700 space-y-0.5">
        <li>Request received: {sentAt(r.email_received_at)}</li>
        <li>Payment received: {sentAt(r.email_paid_at)}</li>
        <li>Ticket confirmed: {sentAt(r.email_ticket_at)}</li>
      </ul>
      <div className="flex flex-wrap items-end gap-3">
        <form action={`/admin/requests/${r.id}/ticket`} method="post" encType="multipart/form-data" className="flex flex-wrap items-center gap-2 text-xs">
          <label>
            <span className="block mb-1 font-medium text-gray-600">Ticket PDF (attached to the ticket email)</span>
            <input type="file" name="ticket" accept="application/pdf" required className="text-xs" />
          </label>
          <button className="px-3 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 font-bold">Upload</button>
          {r.ticket_file && (
            <a href={`/admin/requests/${r.id}/ticket`} target="_blank" rel="noreferrer" className="underline text-[#006c35]">View uploaded ticket</a>
          )}
        </form>
        <form action={resendTicketEmailAction}>
          <input type="hidden" name="id" value={r.id} />
          <button disabled={!ready} className="px-3 py-2 rounded-lg bg-[#8c6d2f] hover:bg-[#b8923e] disabled:opacity-40 text-white font-bold text-xs">
            {r.email_ticket_at ? "Resend ticket email" : "Send ticket email now"}
          </button>
        </form>
      </div>
      <p className="text-[11px] text-gray-500">
        The ticket email goes out automatically about 5 minutes after you mark the request ordered with its HHR reference
        (immediately if the PDF is uploaded first).
      </p>
    </section>
  );
}

/** The sar.hhr.sa booking robot panel (flip to false to hide it). */
const SHOW_BOOKING_ROBOT = true;

const PAYMENT_CHECK_MESSAGE: Record<string, { text: string; tone: string }> = {
  paid: { text: "Stripe confirms this payment — it's now recorded as paid.", tone: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  unpaid: { text: "Stripe says this checkout was not paid.", tone: "border-amber-200 bg-amber-50 text-amber-900" },
  "no-session": { text: "This request never reached Stripe checkout, so there's nothing to check.", tone: "border-amber-200 bg-amber-50 text-amber-900" },
  stripe: { text: "Couldn't reach Stripe — check STRIPE_SECRET_KEY on the server and the server logs.", tone: "border-red-200 bg-red-50 text-red-800" },
  notfound: { text: "Request not found.", tone: "border-red-200 bg-red-50 text-red-800" },
};

function PaymentPanel({ r }: { r: RequestRow }) {
  const label = PAYMENT_LABEL[r.payment_status];
  return (
    <section className={CARD}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-sm font-bold">Payment (Stripe)</h2>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={`inline-block rounded px-2 py-0.5 font-bold ${label.tone}`}>{label.text}</span>
            {r.amount_charged_sar !== null && <span className="font-semibold">SAR {r.amount_charged_sar.toFixed(2)}</span>}
            {r.paid_at && <span className="text-gray-500">paid {new Date(r.paid_at).toLocaleString("en-GB")}</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {r.payment_status !== "paid" && r.payment_status !== "refunded" && r.stripe_checkout_session_id && (
            <form action={checkPaymentAction}>
              <input type="hidden" name="id" value={r.id} />
              <button className="px-4 py-2 rounded-lg bg-[#8c6d2f] hover:bg-[#b8923e] text-white text-sm font-bold">
                Check payment with Stripe
              </button>
            </form>
          )}
          {r.payment_status === "paid" && (
            <form action={refundRequestAction}>
              <input type="hidden" name="id" value={r.id} />
              <button className="px-4 py-2 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 text-sm font-bold">
                Refund
              </button>
            </form>
          )}
        </div>
      </div>
      {r.stripe_payment_intent_id && (
        <p className="text-[11px] text-gray-500">
          Stripe payment: <span className="font-mono">{r.stripe_payment_intent_id}</span>
          {" · "}account: <span className="font-medium">{stripeAccountLabel(r.stripe_account)}</span>
        </p>
      )}
    </section>
  );
}

const ROBOT_LABEL: Record<string, { text: string; tone: string }> = {
  idle: { text: "Not started", tone: "bg-gray-100 text-gray-700" },
  queued: { text: "Waiting in the queue", tone: "bg-amber-100 text-amber-800" },
  running: { text: "Robot is booking on HHR", tone: "bg-blue-100 text-blue-800" },
  awaiting_payment: { text: "At HHR's card page — waiting for payment", tone: "bg-purple-100 text-purple-800" },
  awaiting_otp: { text: "Bank OTP needed — enter it below or reply in Telegram", tone: "bg-amber-100 text-amber-900" },
  done: { text: "Booked on HHR", tone: "bg-emerald-100 text-emerald-800" },
  failed: { text: "Stopped — needs attention", tone: "bg-red-100 text-red-700" },
};

function RobotPanel({ r }: { r: RequestRow }) {
  const label = ROBOT_LABEL[r.robot_status] ?? ROBOT_LABEL.idle;
  const active = r.robot_status === "queued" || r.robot_status === "running" || r.robot_status === "awaiting_payment" || r.robot_status === "awaiting_otp";
  const otp = r.robot_status === "awaiting_otp" ? getWaitingOtp(r.id) : null;
  const payBlocked = r.pay_stage === "pay_started" || r.pay_stage === "unknown";
  // queueRobot() itself enforces payment_status = 'paid' — this is just so it's obvious *why* the
  // button won't do anything yet, rather than a silent no-op.
  const canStart = r.status === "new" && r.payment_status === "paid" && (r.robot_status === "idle" || r.robot_status === "failed") && !payBlocked && r.pay_stage !== "confirmed";
  const blockedByPayment = r.status === "new" && r.payment_status !== "paid" && (r.robot_status === "idle" || r.robot_status === "failed");
  return (
    <div className={`${CARD} space-y-2`}>
      {active && <AutoRefresh seconds={5} />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-sm font-bold">Booking robot (sar.hhr.sa)</h2>
          <span className={`inline-block rounded px-2 py-0.5 text-xs font-bold ${label.tone}`}>{label.text}</span>
          {r.robot_updated_at && <span className="ml-2 text-[11px] text-gray-500">{timeAgo(r.robot_updated_at, nowMs())}</span>}
        </div>
        {canStart && (
          <form action={startBookingAction}>
            <input type="hidden" name="id" value={r.id} />
            <button className="px-4 py-2 rounded-lg bg-[#8c6d2f] hover:bg-[#b8923e] text-white text-sm font-bold">
              {r.robot_status === "failed" ? "Retry booking" : "Start booking"}
            </button>
          </form>
        )}
        {r.payment_status === "paid" && (
          <form action={refundRequestAction}>
            <input type="hidden" name="id" value={r.id} />
            <button className="px-4 py-2 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 text-sm font-bold">
              Refund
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
          <p className="text-sm font-bold text-amber-900">Bank OTP needed ({otp.purpose === "login" ? "HHR login" : "card payment"})</p>
          <p className="text-xs text-amber-900">
            Type the code from the bank SMS. Waiting since {timeAgo(otp.created_at, nowMs())}; the code is used once and then erased.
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
      {payBlocked && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 space-y-2 text-xs text-red-900">
          <p>
            <strong>Do not retry yet.</strong> The robot stopped after pressing Pay on HHR, so money may have been taken. Open
            HHR &quot;Manage my bookings&quot;: if a ticket for this customer exists, enter its reference below and mark the
            request ordered; if nothing was bought, allow a retry.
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
      {r.hhr_booking_ref && (
        <p className="text-xs">
          HHR reference: <span className="font-mono font-semibold">{r.hhr_booking_ref}</span>
        </p>
      )}
      {r.trip_group && <p className="text-[11px] text-gray-500">Round trip: start each leg separately (one booking per leg).</p>}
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
