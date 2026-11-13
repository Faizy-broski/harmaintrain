import Link from "next/link";
import { headers } from "next/headers";
import { Eye, LogOut, Train } from "lucide-react";
import {
  countAbandoned,
  listAbandonedDrafts,
  countByRobotStatus,
  countByStatus,
  countReceivedSince,
  listUnmatchedPayments,
  searchRequests,
  type DraftDetails,
  type RequestSort,
  type RequestStatus,
  type RobotStatus,
} from "@/lib/db";
import { getHhrHealth } from "@/lib/hhr/health";
import { STATION_CODES, isStationCode } from "@/lib/hhr/stations";
import { saudiDateISO } from "@/lib/date";
import { paymentHealth, reconcilePaymentsIfStale, stripeAccountForSite, stripeAccountLabel } from "@/lib/stripe";
import { SITE_LABEL, siteFromHeaders, type Site } from "@/lib/site";
import { logout, resolveUnmatchedPaymentAction, sendDraftReminderAction, sendReminderAction } from "./actions";
import { requireAdmin } from "./guard";
import AutoRefresh from "./AutoRefresh";
import { PAYMENT_LABEL, STATION_NAMES, abandonStage, STATUSES, STATUS_LABEL, departureMs, dmy, nowMs, timeAgo, urgencyOf } from "./format";

const PAGE_SIZE = 25;
const SORTS: { value: RequestSort; label: string }[] = [
  { value: "departs", label: "Departing soonest" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

type Params = { [key: string]: string | string[] | undefined };
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function AdminPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  // Re-check Stripe first (unless done in the last couple of minutes) so a payment whose webhook
  // never arrived still shows as paid here.
  await reconcilePaymentsIfStale();
  const sp = await searchParams;

  // ---- Read and validate the filters from the URL ----
  const statusParam = first(sp.status);
  // Default view is every request, newest first: a just-paid booking must never be hidden behind a
  // status tab or pushed to the last page because its train has already left.
  const status: RequestStatus | "all" = STATUSES.includes(statusParam as RequestStatus)
    ? (statusParam as RequestStatus)
    : "all";
  // "Abandoned" view: customers who made a booking but never paid, to follow up with.
  const abandoned = first(sp.view) === "abandoned";
  const sortParam = first(sp.sort);
  const defaultSort: RequestSort = "newest";
  const sort = SORTS.some((s) => s.value === sortParam) ? (sortParam as RequestSort) : defaultSort;
  // Each website's admin sees only the bookings made on that website.
  const site = siteFromHeaders(await headers());
  const q = (first(sp.q) ?? "").trim().slice(0, 100);
  const fromParam = first(sp.from) ?? "";
  const toParam = first(sp.to) ?? "";
  const from = isStationCode(fromParam) ? fromParam : undefined;
  const to = isStationCode(toParam) ? toParam : undefined;
  const dateFromRaw = first(sp.dateFrom) ?? "";
  const dateToRaw = first(sp.dateTo) ?? "";
  const dateFrom = ISO_DATE.test(dateFromRaw) ? dateFromRaw : undefined;
  const dateTo = ISO_DATE.test(dateToRaw) ? dateToRaw : undefined;
  const requestedPage = Math.max(1, parseInt(first(sp.page) ?? "1", 10) || 1);
  const robotStatusParam = first(sp.robotStatus);
  const ROBOT_STATUSES: RobotStatus[] = ["idle", "queued", "running", "awaiting_payment", "awaiting_otp", "done", "failed"];
  const robotStatus = ROBOT_STATUSES.includes(robotStatusParam as RobotStatus) ? (robotStatusParam as RobotStatus) : undefined;

  // Saudi local "YYYY-MM-DDTHH:mm" (UTC+3), to tell which trains have already left.
  const nowLocal = new Date(nowMs() + 3 * 3_600_000).toISOString().slice(0, 16);

  const filters = {
    nowLocal,
    status: abandoned || status === "all" ? undefined : status,
    abandoned,
    site,
    robotStatus,
    q: q || undefined,
    from,
    to,
    dateFrom,
    dateTo,
    sort,
  };

  const firstTry = searchRequests({ ...filters, page: requestedPage, pageSize: PAGE_SIZE });
  const pageCount = Math.max(1, Math.ceil(firstTry.total / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);
  // Only query again if the requested page was past the end.
  const { rows, total } =
    page === requestedPage ? firstTry : searchRequests({ ...filters, page, pageSize: PAGE_SIZE });

  const counts = countByStatus(site);
  const drafts = abandoned ? listAbandonedDrafts(site) : [];
  const abandonedCount = countAbandoned(site) + (abandoned ? drafts.length : listAbandonedDrafts(site).length);
  const robotCounts = countByRobotStatus(site);
  const today = saudiDateISO();
  const tomorrow = saudiDateISO(1);
  const receivedToday = countReceivedSince(new Date(`${today}T00:00:00+03:00`).toISOString(), site);
  const health = getHhrHealth();
  const now = nowMs();
  const updated = first(sp.updated);

  // A link to this page with some parameters changed; empty values and defaults are dropped.
  const href = (changes: Record<string, string | undefined>) => {
    const next: Record<string, string | undefined> = {
      status: abandoned || status === "all" ? undefined : status,
      view: abandoned ? "abandoned" : undefined,
      robotStatus,
      q: q || undefined,
      from,
      to,
      dateFrom,
      dateTo,
      sort: sort === defaultSort ? undefined : sort,
      ...changes,
    };
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v) qs.set(k, v);
    const text = qs.toString();
    return text ? `/admin?${text}` : "/admin";
  };

  const hasFilters = Boolean(q || from || to || dateFrom || dateTo);

  // A round trip is two rows in the database (one HHR ticket per leg) but one booking and one
  // payment: the list shows it as a single entry holding both legs, outbound first.
  type Row = (typeof rows)[number];
  const ordered: { r: Row; legs: Row[] }[] = [];
  const placed = new Set<string>();
  for (const r of rows) {
    if (!r.trip_group) {
      ordered.push({ r, legs: [r] });
      continue;
    }
    if (placed.has(r.trip_group)) continue;
    placed.add(r.trip_group);
    const legs = rows.filter((x) => x.trip_group === r.trip_group).sort((a, b) => (a.leg === "outbound" ? -1 : b.leg === "outbound" ? 1 : 0));
    ordered.push({ r: legs[0], legs });
  }

  return (
    <main className="max-w-[1400px] mx-auto p-4 sm:p-6 space-y-5">
      <AutoRefresh />

      <header className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl shadow-sm border border-gray-200 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#006c35] via-[#059669] to-[#006c35] flex items-center justify-center shadow-sm shrink-0">
            <Train className="w-5 h-5 text-white" strokeWidth={1.75} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              Booking requests <span className="text-sm font-medium text-gray-500">· {SITE_LABEL[site]}</span>
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {receivedToday} received today · {counts.new} waiting to be booked
            </p>
          </div>
        </div>
        <form action={logout}>
          <button className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-gray-600 rounded-lg border border-gray-300 hover:bg-gray-50 hover:text-gray-800 hover:border-gray-400 transition-colors">
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </form>
      </header>

      <PaymentsHealth now={now} site={site} />

      {(health.status === "degraded" || health.status === "down") && (
        <div
          role="alert"
          className={`rounded-lg border px-4 py-3 text-sm ${
            health.status === "down"
              ? "bg-red-50 border-red-200 text-red-800"
              : "bg-amber-50 border-amber-200 text-amber-900"
          }`}
        >
          <strong>
            {health.status === "down" ? "The connection to HHR is failing." : "Some recent HHR lookups failed."}
          </strong>{" "}
          Customers may see errors, and live seat checks may show &quot;Could not check&quot;.
          {[health.timetable, health.fares]
            .filter((c) => c.consecutiveFailures > 0)
            .map((c, i) => (
              <span key={i} className="block text-xs mt-1">
                {c === health.timetable ? "Timetable" : "Fares"}: {c.consecutiveFailures} failed in a row (last
                error: {c.lastErrorKind}, at {c.lastFailureAt && new Date(c.lastFailureAt).toLocaleString("en-GB")})
              </span>
            ))}
        </div>
      )}

      {/* Booking-robot queue: surfaced here so a failed/stuck booking is visible without opening it
          one by one. The robot also sends Telegram alerts (scripts/hhr-pay.mjs). */}
      {(robotCounts.failed > 0 || robotCounts.awaiting_otp > 0 || robotCounts.awaiting_payment > 0 || robotCounts.queued > 0 || robotCounts.running > 0) && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {robotCounts.failed > 0 && (
            <Link
              href={href({ robotStatus: "failed" })}
              className={`rounded-full px-3 py-1 font-semibold border ${
                robotStatus === "failed"
                  ? "bg-red-600 text-white border-red-600"
                  : "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
              }`}
            >
              {robotCounts.failed} need attention
            </Link>
          )}
          {robotCounts.awaiting_otp > 0 && (
            <Link
              href={href({ robotStatus: "awaiting_otp" })}
              className={`rounded-full px-3 py-1 font-semibold border animate-pulse ${
                robotStatus === "awaiting_otp"
                  ? "bg-amber-600 text-white border-amber-600"
                  : "bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100"
              }`}
            >
              {robotCounts.awaiting_otp} bank OTP needed
            </Link>
          )}
          {robotCounts.awaiting_payment > 0 && (
            <Link
              href={href({ robotStatus: "awaiting_payment" })}
              className={`rounded-full px-3 py-1 font-semibold border ${
                robotStatus === "awaiting_payment"
                  ? "bg-purple-600 text-white border-purple-600"
                  : "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100"
              }`}
            >
              {robotCounts.awaiting_payment} awaiting payment
            </Link>
          )}
          {(robotCounts.queued > 0 || robotCounts.running > 0) && (
            <Link
              href={href({ robotStatus: robotCounts.running > 0 ? "running" : "queued" })}
              className="rounded-full px-3 py-1 font-semibold border bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
            >
              {robotCounts.queued + robotCounts.running} booking in progress
            </Link>
          )}
          {robotStatus && (
            <Link href={href({ robotStatus: undefined })} className="text-xs text-gray-500 underline">
              Clear
            </Link>
          )}
        </div>
      )}

      {updated && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-800">
          {updated.slice(0, 60)}
        </div>
      )}

      {/* Status tabs */}
      <nav className="flex flex-wrap gap-2">
        {(["all", ...STATUSES] as const).map((s) => (
          <Link
            key={s}
            href={href({ status: s === "all" ? undefined : s, view: undefined, sort: undefined, page: undefined })}
            className={`px-4 py-1.5 rounded-full text-sm font-medium capitalize border ${
              !abandoned && s === status
                ? "bg-[#8c6d2f] border-[#8c6d2f] text-white"
                : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
            }`}
          >
            {s === "all" ? "all" : STATUS_LABEL[s]}
            <span className="opacity-80"> ({s === "all" ? counts.new + counts.ordered + counts.cancelled : counts[s]})</span>
          </Link>
        ))}
        <Link
          href={href({ status: undefined, view: "abandoned", sort: undefined, page: undefined })}
          className={`px-4 py-1.5 rounded-full text-sm font-medium border ${
            abandoned ? "bg-red-700 border-red-700 text-white" : "bg-white border-red-200 text-red-700 hover:bg-red-50"
          }`}
        >
          Abandoned
          <span className="opacity-80"> ({abandonedCount})</span>
        </Link>
      </nav>
      {abandoned && (
        <p className="text-sm text-gray-600 -mt-2">
          Customers who made a booking but didn&apos;t pay within the seat hold. Contact them on WhatsApp, or email a link to book the same
          trip again (one reminder per booking). &ldquo;Booked since&rdquo; means the same email paid for a booking on the same date.
        </p>
      )}

      {/* Search and filters */}
      <form method="get" action="/admin" className="bg-white border border-gray-200 rounded-xl p-3 sm:p-4 space-y-3">
        {status !== "all" && <input type="hidden" name="status" value={status} />}
        {abandoned && <input type="hidden" name="view" value="abandoned" />}
        <div className="flex flex-wrap gap-3 items-end">
          <label className="text-xs flex-1 min-w-[220px]">
            <span className="block mb-1 font-medium text-gray-600">Search</span>
            <input
              name="q"
              defaultValue={q}
              placeholder="Reference, name, passport no., phone, email, HHR ref"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
          </label>
          <label className="text-xs">
            <span className="block mb-1 font-medium text-gray-600">From</span>
            <select name="from" defaultValue={from ?? ""} className="border border-gray-300 rounded-lg px-2 py-2 text-sm bg-white">
              <option value="">Any</option>
              {STATION_CODES.map((c) => (
                <option key={c} value={c}>{STATION_NAMES[c]}</option>
              ))}
            </select>
          </label>
          <label className="text-xs">
            <span className="block mb-1 font-medium text-gray-600">To</span>
            <select name="to" defaultValue={to ?? ""} className="border border-gray-300 rounded-lg px-2 py-2 text-sm bg-white">
              <option value="">Any</option>
              {STATION_CODES.map((c) => (
                <option key={c} value={c}>{STATION_NAMES[c]}</option>
              ))}
            </select>
          </label>
          <label className="text-xs">
            <span className="block mb-1 font-medium text-gray-600">Departs from</span>
            <input type="date" name="dateFrom" defaultValue={dateFrom ?? ""} className="border border-gray-300 rounded-lg px-2 py-2 text-sm" />
          </label>
          <label className="text-xs">
            <span className="block mb-1 font-medium text-gray-600">Departs to</span>
            <input type="date" name="dateTo" defaultValue={dateTo ?? ""} className="border border-gray-300 rounded-lg px-2 py-2 text-sm" />
          </label>
          <label className="text-xs">
            <span className="block mb-1 font-medium text-gray-600">Sort</span>
            <select name="sort" defaultValue={sort} className="border border-gray-300 rounded-lg px-2 py-2 text-sm bg-white">
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </label>
          <button className="px-5 py-2 bg-[#8c6d2f] hover:bg-[#b8923e] text-white font-bold rounded-lg text-sm">Apply</button>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
          <span>Departing:</span>
          <Link href={href({ dateFrom: today, dateTo: today, page: undefined })} className="underline">Today</Link>
          <Link href={href({ dateFrom: tomorrow, dateTo: tomorrow, page: undefined })} className="underline">Tomorrow</Link>
          {hasFilters && (
            <Link
              href={href({ q: undefined, from: undefined, to: undefined, dateFrom: undefined, dateTo: undefined, page: undefined })}
              className="ml-auto underline text-gray-700"
            >
              Clear filters
            </Link>
          )}
        </div>
      </form>

      {abandoned && (
        <section className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
            <h2 className="text-sm font-bold text-gray-800">Left before submitting ({drafts.length})</h2>
            <p className="text-xs text-gray-500">
              Started the booking form and typed an email or phone, then left without pressing Submit. Idle for at least 15 minutes.
            </p>
          </div>
          {drafts.length === 0 ? (
            <p className="p-6 text-center text-sm text-gray-500">Nobody has left the form half-filled.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-[11px] uppercase tracking-wide text-gray-500">
                  <tr>
                    {["Customer", "Contact", "Trip", "Party", "Estimate", "Last active", ""].map((h) => (
                      <th key={h} className="px-3 py-2 font-semibold whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {drafts.flatMap((d) => {
                    let det: DraftDetails = {};
                    try { det = JSON.parse(d.details || "{}"); } catch { /* ignore */ }
                    const filled = (det.travelers ?? []).filter((t) => Object.entries(t).some(([k, v]) => k !== "kind" && k !== "prm" && v));
                    return [
                    <tr key={d.id} className="align-top">
                      <td className="px-3 py-2.5 font-medium">{d.name || <span className="text-gray-400">No name yet</span>}</td>
                      <td className="px-3 py-2.5 text-xs space-y-0.5">
                        {d.email && <div>{d.email}</div>}
                        {d.phone && (
                          <a className="text-blue-700 hover:underline" href={`https://wa.me/${d.phone}`}>
                            +{d.phone} (WhatsApp)
                          </a>
                        )}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <div className="font-medium">{STATION_NAMES[d.from_station] ?? d.from_station} → {STATION_NAMES[d.to_station] ?? d.to_station}</div>
                        <div className="text-xs text-gray-500">
                          {d.return_date ? `Round trip · ${dmy(d.travel_date)} / ${dmy(d.return_date)}` : `One way · ${dmy(d.travel_date)}`}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-xs">
                        {d.adults + d.children + d.infants} passenger{d.adults + d.children + d.infants === 1 ? "" : "s"}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-semibold">SAR {d.total.toFixed(2)}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-600">{timeAgo(d.updated_at, now)}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {d.reminder_at ? (
                          <span className="text-[11px] text-gray-500">Reminder sent</span>
                        ) : d.email ? (
                          <form action={sendDraftReminderAction}>
                            <input type="hidden" name="id" value={d.id} />
                            <button className="text-[11px] font-semibold px-2.5 py-1 rounded-md border border-[#8c6d2f] text-[#8c6d2f] hover:bg-[#8c6d2f]/10">
                              Email a reminder
                            </button>
                          </form>
                        ) : (
                          <span className="text-[11px] text-gray-400">No email</span>
                        )}
                      </td>
                    </tr>,
                    <tr key={`${d.id}-details`} className="bg-gray-50/60">
                      <td colSpan={7} className="px-3 pb-3 pt-0">
                        <details>
                          <summary className="cursor-pointer text-xs font-semibold text-[#8c6d2f] py-1.5">
                            Show everything they filled in ({filled.length} of {det.travelers?.length ?? 0} traveler{(det.travelers?.length ?? 0) === 1 ? "" : "s"} started)
                          </summary>
                          <div className="space-y-3 text-xs">
                            {(det.legs ?? []).map((l, i) => (
                              <div key={i} className="rounded-lg border border-gray-200 bg-white px-3 py-2">
                                <span className="font-bold">{(det.legs?.length ?? 0) === 2 ? (i === 0 ? "DEPARTURE" : "RETURN") : "ONE WAY"}</span>{" "}
                                {STATION_NAMES[l.from] ?? l.from} → {STATION_NAMES[l.to] ?? l.to} · {dmy(l.date)} · Train {l.trainNumber} ·{" "}
                                {l.travelClass} · {l.tariffName} · SAR {l.tariffPrice} (HHR fare per adult)
                              </div>
                            ))}
                            <div className="grid gap-2 sm:grid-cols-2">
                              {(det.travelers ?? []).map((t, i) => {
                                const rows: [string, string | boolean | undefined][] = [
                                  ["First name", t.firstName], ["Middle name", t.middleName], ["Family name", t.familyName],
                                  ["Date of birth", t.dob], ["Gender", t.gender], ["Nationality", t.nationality],
                                  ["Document", t.docType], ["Document number", t.docId], ["Document expiry", t.docExpiry],
                                  ["Reduced mobility", t.prm ? "Yes" : ""],
                                ];
                                return (
                                  <div key={i} className="rounded-lg border border-gray-200 bg-white px-3 py-2">
                                    <div className="font-bold mb-1">Traveler {i + 1} <span className="font-normal text-gray-500">({String(t.kind)})</span></div>
                                    <dl className="grid grid-cols-[110px_1fr] gap-x-2 gap-y-0.5">
                                      {rows.map(([label, v]) => (
                                        <div key={label} className="contents">
                                          <dt className="text-gray-500">{label}</dt>
                                          <dd className={v ? "font-medium" : "text-gray-300"}>{v ? String(v) : "not filled"}</dd>
                                        </div>
                                      ))}
                                    </dl>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </details>
                      </td>
                    </tr>,
                    ];
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      {abandoned && <h2 className="text-sm font-bold text-gray-800">Submitted but didn&apos;t pay</h2>}

      {/* Results */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {rows.length === 0 ? (
          <p className="p-8 text-center text-sm text-gray-500">
            No {status === "all" ? "" : STATUS_LABEL[status].toLowerCase()} bookings{hasFilters ? " match these filters" : " yet"}.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-[11px] uppercase tracking-wide text-gray-500">
                <tr>
                  {["Reference", "Received", "Journey", "Departs", "Train", "Party", "Fare", "Payment", "Traveler", "Phone", abandoned ? "Dropped out" : "Status"].map((h) => (
                    <th key={h} className="px-3 py-2 font-semibold whitespace-nowrap">{h}</th>
                  ))}
                  {/* Sticky to the right edge so View stays on screen even when the table scrolls sideways. */}
                  <th className="sticky right-0 z-10 bg-gray-50 px-3 py-2 shadow-[-8px_0_12px_-8px_rgba(0,0,0,0.12)]">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {ordered.map(({ r, legs }) => {
                  const isTrip = Boolean(r.trip_group);
                  const urgencies = legs.map((l) => urgencyOf(l, now));
                  const rowTone = urgencies.some((u) => u?.tone === "red")
                    ? "bg-red-50/60"
                    : urgencies.some((u) => u?.tone === "amber")
                      ? "bg-amber-50/60"
                      : "";
                  const extra = r.adults + r.children + r.infants - 1;
                  const legTag = (l: Row) => (isTrip ? (l.leg === "outbound" ? "Out" : "Ret") : null);
                  return (
                    <tr key={r.id} className={`${rowTone} ${isTrip ? "border-l-4 border-[#006c35]" : ""} hover:bg-gray-50 align-top`}>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <Link href={`/admin/requests/${r.id}`} className="font-mono font-bold text-[#8c6d2f] hover:underline">
                          {r.trip_group ?? r.reference}
                        </Link>
                        {isTrip && (
                          <div className="text-[10px] text-[#006c35] font-semibold mt-0.5">↔ Round trip · {legs.length} legs</div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-gray-600" title={new Date(r.created_at).toLocaleString("en-GB")}>
                        {timeAgo(r.created_at, now)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {legs.map((l) => (
                          <div key={l.id}>
                            {legTag(l) && <span className="text-[10px] font-bold text-gray-400 uppercase mr-1.5">{legTag(l)}</span>}
                            {STATION_NAMES[l.from_station]} → {STATION_NAMES[l.to_station]}
                          </div>
                        ))}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {legs.map((l, i) => {
                          const departed = l.status === "new" && departureMs(l.travel_date, l.depart_time) < now;
                          const u = urgencies[i];
                          return (
                            <div key={l.id}>
                              <span className={departed ? "text-red-700" : ""}>
                                {dmy(l.travel_date)} <span className="font-semibold">{l.depart_time}</span>
                              </span>
                              {u && (
                                <span
                                  className={`ml-1.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                    u.tone === "red" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"
                                  }`}
                                >
                                  {u.label}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {legs.map((l) => (
                          <div key={l.id}>
                            <span className="font-mono">{l.train_number}</span>
                            <span
                              className={`ml-1.5 text-xs capitalize ${
                                l.travel_class === "business" ? "text-[#006c35] font-semibold" : "text-gray-500"
                              }`}
                            >
                              {l.travel_class}
                            </span>
                          </div>
                        ))}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-gray-700">
                        {r.seats} seat{r.seats === 1 ? "" : "s"}
                        {isTrip && <span className="text-xs text-gray-500"> per leg</span>}
                        {r.infants > 0 && <span className="text-xs text-gray-500"> +{r.infants} inf</span>}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {legs.map((l) => (
                          <div key={l.id}>
                            {l.final_price !== null ? (
                              <span className="font-semibold">SAR {l.final_price.toFixed(2)}</span>
                            ) : l.tariff_price !== null ? (
                              <span>
                                <span className="text-gray-500 text-xs">{l.tariff_name}</span>{" "}
                                <span className="font-semibold">SAR {l.tariff_price.toFixed(2)}</span>
                              </span>
                            ) : (
                              "—"
                            )}
                          </div>
                        ))}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${PAYMENT_LABEL[r.payment_status].tone}`}>
                          {PAYMENT_LABEL[r.payment_status].text}
                        </span>
                        {r.amount_charged_sar !== null && (
                          <div className="text-[10px] text-gray-500 mt-0.5">
                            SAR {r.amount_charged_sar.toFixed(2)}
                            {isTrip && " total"}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {r.lead_name ?? "—"}
                        {extra > 0 && <span className="text-xs text-gray-500"> +{extra}</span>}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <a className="text-blue-700 hover:underline" href={`https://wa.me/${r.contact_phone.replace(/\D/g, "")}`}>
                          {r.contact_phone}
                        </a>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {abandoned ? (
                          <div className="space-y-1">
                            <span className={`inline-block rounded px-2 py-0.5 text-[11px] font-bold ${abandonStage(r).tone}`}>{abandonStage(r).label}</span>
                            <div className="text-[10px] text-gray-500">Booked {timeAgo(r.created_at, now)}</div>
                            {r.recovered ? <span className="inline-block rounded px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800">Booked since</span> : null}
                            {legs.some((l) => l.email_reminder_at) ? (
                              <div className="text-[10px] text-gray-500">Reminder sent</div>
                            ) : (
                              !r.recovered && (
                                <form action={sendReminderAction}>
                                  <input type="hidden" name="id" value={r.id} />
                                  <button className="text-[11px] font-semibold px-2.5 py-1 rounded-md border border-[#8c6d2f] text-[#8c6d2f] hover:bg-[#8c6d2f]/10">
                                    Email a reminder
                                  </button>
                                </form>
                              )
                            )}
                          </div>
                        ) : legs.map((l) => (
                          <div key={l.id} className="mb-0.5 last:mb-0">
                            <StatusPill status={l.status} />
                            {l.hhr_booking_ref && (
                              <span className="ml-1 text-[10px] text-gray-500 font-mono">{l.hhr_booking_ref}</span>
                            )}
                          </div>
                        ))}
                      </td>
                      <td className="sticky right-0 z-10 bg-white px-3 py-2.5 whitespace-nowrap shadow-[-8px_0_12px_-8px_rgba(0,0,0,0.12)]">
                        <Link
                          href={`/admin/requests/${r.id}`}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#8c6d2f] hover:bg-[#b8923e] px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-gray-100 text-xs text-gray-600 bg-gray-50">
            <span>
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
            </span>
            <div className="flex items-center gap-2">
              {page > 1 ? (
                <Link href={href({ page: String(page - 1) })} className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white font-semibold">
                  ← Previous
                </Link>
              ) : (
                <span className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-300">← Previous</span>
              )}
              <span>
                Page {page} of {pageCount}
              </span>
              {page < pageCount ? (
                <Link href={href({ page: String(page + 1) })} className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white font-semibold">
                  Next →
                </Link>
              ) : (
                <span className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-300">Next →</span>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function StatusPill({ status }: { status: RequestStatus }) {
  const style =
    status === "new"
      ? "bg-amber-100 text-amber-800"
      : status === "ordered"
        ? "bg-emerald-100 text-emerald-800"
        : "bg-gray-200 text-gray-600";
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${style}`}>{STATUS_LABEL[status]}</span>
  );
}

/** Stripe is the source of truth for payments; this shows whether we're actually in touch with it
 * (per account), and any money Stripe took that no booking claims. */
function PaymentsHealth({ now, site }: { now: number; site: Site }) {
  const account = stripeAccountForSite(site);
  const accounts = paymentHealth().filter((a) => a.account === account);
  const unmatched = listUnmatchedPayments().filter((p) => p.account === account);
  const STALE_MS = 30 * 60_000;

  return (
    <section className="space-y-2">
      {unmatched.length > 0 && (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 space-y-2">
          <strong>
            {unmatched.length} payment{unmatched.length === 1 ? "" : "s"} received in Stripe that no booking claims.
          </strong>{" "}
          Usually a second payment for a booking that was already paid, or an unknown reference. Find it in Stripe, then refund
          it or match it to the customer by hand.
          <ul className="space-y-1.5">
            {unmatched.map((p) => (
              <li key={p.session_id} className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-white/70 rounded-md px-3 py-2">
                <span className="font-semibold">SAR {p.amount_sar.toFixed(2)}</span>
                <span>{p.email ?? "no email"}</span>
                <span className="font-mono text-xs">{p.trip_ref ?? "no reference"}</span>
                <span className="text-xs text-red-700">
                  {stripeAccountLabel(p.account)} Stripe ·{" "}
                  {timeAgo(p.created_at, now)}
                </span>
                <span className="font-mono text-[11px] text-red-700/80">{p.payment_intent ?? p.session_id}</span>
                <form action={resolveUnmatchedPaymentAction} className="ml-auto">
                  <input type="hidden" name="sessionId" value={p.session_id} />
                  <button className="text-xs font-semibold px-2.5 py-1 rounded-md border border-red-300 hover:bg-red-100">
                    Mark resolved
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Silent while everything works; only speaks up when we've lost touch with a Stripe account. */}
      {accounts
        .filter((a) => !a.configured || Boolean(a.lastSyncError) || !a.lastSyncAt || now - Date.parse(a.lastSyncAt) > STALE_MS)
        .map((a) => (
          <div key={a.account} role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800">
            <strong>Can&apos;t check payments with Stripe for {a.label}.</strong>{" "}
            {!a.configured
              ? "No Stripe key is set on the server."
              : a.lastSyncError
                ? `Stripe said: ${a.lastSyncError.slice(0, 120)}`
                : "No successful check in the last 30 minutes."}{" "}
            Paid bookings may show as unpaid until this is fixed.
          </div>
        ))}
    </section>
  );
}
