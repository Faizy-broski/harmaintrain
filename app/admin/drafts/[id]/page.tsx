import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getDraft, type DraftDetails } from "@/lib/db";
import { SITE_LABEL, siteFromHeaders } from "@/lib/site";
import { deleteDraftAction, sendDraftReminderAction } from "../../actions";
import { requireAdmin } from "../../guard";
import AdminHeader from "../../AdminHeader";
import { STATION_NAMES, dateLong, nowMs, partyText, timeAgo } from "../../format";

export const dynamic = "force-dynamic";

const Field = ({ label, value }: { label: string; value?: string | boolean | null }) => (
  <div className="flex gap-3 py-1.5 border-b border-gray-100 last:border-0 text-sm">
    <dt className="w-40 shrink-0 text-gray-500">{label}</dt>
    <dd className={value ? "font-medium break-words" : "text-gray-300"}>{value ? String(value) : "not filled"}</dd>
  </div>
);
const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="bg-white border border-gray-200 rounded-xl overflow-hidden">
    <h2 className="px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-gray-600 bg-gray-50 border-b border-gray-100">{title}</h2>
    <div className="px-4 py-2">{children}</div>
  </section>
);

/** One customer who started the booking form and left: everything they filled in, in one place. */
export default async function DraftPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const d = getDraft(id);
  if (!d || d.site !== siteFromHeaders(await headers())) notFound();

  let det: DraftDetails = {};
  try {
    det = JSON.parse(d.details || "{}");
  } catch {
    /* ignore */
  }
  const now = nowMs();
  const legs = det.legs ?? [];
  const travelers = det.travelers ?? [];
  const station = (c: string) => STATION_NAMES[c] ?? c;

  return (
    <>
      <AdminHeader
        title={d.name || "Unfinished booking"}
        subtitle={`${SITE_LABEL[d.site]} · last active ${timeAgo(d.updated_at, now)}`}
        backHref="/admin?view=abandoned"
        backLabel="Back to abandoned"
      />
      <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          This customer filled in the booking form but never pressed Submit, so no booking or payment exists.
        </div>

        <Card title="Contact">
          <dl>
            <Field label="Name" value={d.name} />
            <Field label="Email" value={d.email} />
            <div className="flex gap-3 py-1.5 text-sm">
              <dt className="w-40 shrink-0 text-gray-500">Phone</dt>
              <dd className="font-medium">
                {d.phone ? (
                  <a className="text-blue-700 hover:underline" href={`https://wa.me/${d.phone}`}>
                    +{d.phone} (open WhatsApp)
                  </a>
                ) : (
                  <span className="text-gray-300 font-normal">not filled</span>
                )}
              </dd>
            </div>
          </dl>
        </Card>

        <Card title="Journey">
          {legs.length === 0 ? (
            <p className="py-2 text-sm text-gray-600">
              {station(d.from_station)} → {station(d.to_station)} · {dateLong(d.travel_date)}
              {d.return_date ? ` · return ${dateLong(d.return_date)}` : ""}
            </p>
          ) : (
            legs.map((l, i) => (
              <div key={i} className="py-2.5 border-b border-gray-100 last:border-0 text-sm">
                <span className="inline-block rounded bg-[#8c6d2f] text-white text-[11px] font-bold px-2 py-0.5 mr-2">
                  {legs.length === 2 ? (i === 0 ? "DEPARTURE" : "RETURN") : "ONE WAY"}
                </span>
                <b>{station(l.from)} → {station(l.to)}</b> · {dateLong(l.date)} · Train {l.trainNumber} · {l.travelClass} ({l.tariffName}) · HHR fare SAR{" "}
                {l.tariffPrice} per adult
              </div>
            ))
          )}
          <p className="py-2 text-sm text-gray-600">
            {partyText({ adults: d.adults, children: d.children, infants: d.infants })} · estimated total{" "}
            <b className="text-gray-900">SAR {d.total.toFixed(2)}</b>
          </p>
        </Card>

        <div className="grid gap-5 sm:grid-cols-2">
          {travelers.length === 0 ? (
            <Card title="Travelers">
              <p className="py-2 text-sm text-amber-700">
                Not recorded. This draft was saved before traveler details were stored; they appear once the customer edits the form again.
              </p>
            </Card>
          ) : (
            travelers.map((t, i) => (
              <Card key={i} title={`Traveler ${i + 1} · ${String(t.kind)}`}>
                <dl>
                  <Field label="First name" value={t.firstName} />
                  <Field label="Middle name" value={t.middleName} />
                  <Field label="Family name" value={t.familyName} />
                  <Field label="Date of birth" value={t.dob} />
                  <Field label="Gender" value={t.gender} />
                  <Field label="Nationality" value={t.nationality} />
                  <Field label="Document type" value={t.docType} />
                  <Field label="Document number" value={t.docId} />
                  <Field label="Document expiry" value={t.docExpiry} />
                  <Field label="Reduced mobility" value={t.prm ? "Yes" : ""} />
                </dl>
              </Card>
            ))
          )}
        </div>

        <Card title="Follow up">
          <div className="py-2 flex flex-wrap items-center gap-3 text-sm">
            {d.reminder_at ? (
              <span className="text-gray-600">Reminder email sent {timeAgo(d.reminder_at, now)}.</span>
            ) : d.email ? (
              <form action={sendDraftReminderAction}>
                <input type="hidden" name="id" value={d.id} />
                <button className="px-4 py-2 rounded-lg bg-[#8c6d2f] hover:bg-[#b8923e] text-white font-bold text-sm">
                  Email a &ldquo;continue booking&rdquo; reminder
                </button>
              </form>
            ) : (
              <span className="text-gray-500">No email address, contact them on WhatsApp.</span>
            )}
            <form action={deleteDraftAction} className="ml-auto">
              <input type="hidden" name="id" value={d.id} />
              <button className="px-4 py-2 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 font-semibold text-sm">Delete this entry</button>
            </form>
          </div>
        </Card>
      </main>
    </>
  );
}
