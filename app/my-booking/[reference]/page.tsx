import Link from "next/link";
import { notFound } from "next/navigation";
import { findRequestForCustomer, getTripSibling, listTravelers, type RequestRow } from "@/lib/db";
import { STATION_NAMES, dmy } from "@/app/admin/format";
import { customerPrice, legTotal } from "@/lib/hhr/pricing";
import SiteShell from "@/components/SiteShell";

export const metadata = { title: "Your booking" };

function statusOf(r: RequestRow, lang: "en" | "ar") {
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);
  if (r.status === "cancelled") {
    return { text: t("Cancelled", "ملغي"), tone: "bg-gray-100 text-gray-600" };
  }
  if (r.status === "ordered") {
    return { text: t("Booked — ticket sent by HHR", "تم الحجز — أُرسلت التذكرة من الخطوط الحديدية"), tone: "bg-emerald-100 text-emerald-800" };
  }
  // status === "new": still with us, possibly mid-booking. Keep the wording customer-facing, not internal.
  if (r.robot_status === "awaiting_payment" || r.robot_status === "awaiting_otp" || r.robot_status === "running") {
    return { text: t("Being booked right now", "قيد الحجز الآن"), tone: "bg-blue-100 text-blue-800" };
  }
  return { text: t("Received — not yet booked", "تم الاستلام — لم يُحجز بعد"), tone: "bg-amber-100 text-amber-800" };
}

export default async function MyBookingDetail({
  params,
  searchParams,
}: {
  params: Promise<{ reference: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { reference } = await params;
  const sp = await searchParams;
  const email = typeof sp.email === "string" ? sp.email : "";
  const lang = sp.lang === "ar" ? "ar" : "en";
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);

  // Re-check both reference AND email server-side on every view — the URL alone (without a matching
  // email) must never reveal a booking, so this is not a lookup by id/reference only.
  const r = findRequestForCustomer(reference, email);
  if (!r) notFound();

  const travelers = listTravelers([r.id]).get(r.id) ?? [];
  const sibling = r.trip_group ? getTripSibling(r.trip_group, r.id) : null;
  const status = statusOf(r, lang);
  const emailQuery = `email=${encodeURIComponent(email)}&lang=${lang}`;

  return (
    <SiteShell lang={lang}>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-4">
        <Link
          href={`/my-booking?lang=${lang}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 hover:text-[#006c35] transition-colors"
        >
          <span>{lang === "ar" ? "→" : "←"}</span>
          <span>{t("Look up another booking", "البحث عن حجز آخر")}</span>
        </Link>

        <article className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="font-mono font-bold text-lg">{r.reference}</h1>
            <span className={`rounded-lg px-2.5 py-1 text-xs font-bold ${status.tone}`}>{status.text}</span>
          </div>

          {sibling && (
            <div className="rounded-xl border border-[#006c35]/30 bg-emerald-50/60 px-4 py-3 text-sm text-gray-800 flex flex-wrap items-center justify-between gap-2">
              <span>
                {t("This is part of a round trip.", "هذا جزء من رحلة ذهاب وعودة.")}{" "}
                {t("The other leg is", "المرحلة الأخرى")} <span className="font-mono font-bold">{sibling.reference}</span>.
              </span>
              <Link
                href={`/my-booking/${sibling.reference}?${emailQuery}`}
                className="px-3 py-1.5 rounded-lg bg-[#006c35] text-white text-xs font-bold hover:bg-[#059669] transition-colors shrink-0"
              >
                {t("View it →", "عرضها ←")}
              </Link>
            </div>
          )}

          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-4 text-sm">
            <Item label={t("Journey", "الرحلة")} value={`${STATION_NAMES[r.from_station]} → ${STATION_NAMES[r.to_station]}`} />
            <Item label={t("Date / departs", "التاريخ / المغادرة")} value={`${dmy(r.travel_date)} · ${r.depart_time}`} />
            <Item label={t("Train / class", "القطار / الدرجة")} value={`${r.train_number} · ${t(r.travel_class === "business" ? "Business" : "Economy", r.travel_class === "business" ? "الأعمال" : "الاقتصادية")}`} />
            <Item label={t("Passengers", "المسافرون")} value={String(r.seats)} />
            {r.tariff_name && r.tariff_price !== null && (
              <Item label={t("Fare (per adult)", "السعر (للبالغ)")} value={`${r.tariff_name} · SAR ${customerPrice(r.tariff_price, r.travel_class).toFixed(2)}`} />
            )}
            {r.final_price !== null ? (
              <Item label={t("Amount", "المبلغ")} value={`SAR ${r.final_price.toFixed(2)}`} />
            ) : (
              r.tariff_price !== null && (
                <Item
                  label={t("Estimated total", "الإجمالي التقديري")}
                  value={`SAR ${legTotal(
                    { tariffPrice: r.tariff_price, travelClass: r.travel_class },
                    travelers.map((tv) => ({ kind: tv.kind, prm: Boolean(tv.prm) }))
                  ).toFixed(2)}`}
                />
              )
            )}
            {r.hhr_booking_ref && <Item label={t("HHR reference", "رقم الحجز في الخطوط الحديدية")} value={r.hhr_booking_ref} />}
          </dl>

          <div>
            <h2 className="text-sm font-bold mb-2">{t("Travelers", "المسافرون")}</h2>
            <ul className="text-sm divide-y divide-gray-100 border rounded-xl overflow-hidden">
              {travelers.map((tv) => (
                <li key={tv.id} className="px-3.5 py-2.5 flex justify-between bg-white">
                  <span className="font-medium">
                    {tv.first_name} {tv.family_name}
                  </span>
                  <span className="text-gray-500">
                    {t(tv.kind === "adult" ? "Adult" : tv.kind === "child" ? "Child" : "Infant", tv.kind === "adult" ? "بالغ" : tv.kind === "child" ? "طفل" : "رضيع")}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {r.status === "ordered" && (
            <p className="text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5">
              {t(
                "Your e-ticket was emailed to you directly by Haramain High Speed Railway. Please also check your spam folder.",
                "تم إرسال تذكرتك الإلكترونية إليك مباشرة من قطار الحرمين السريع. يرجى أيضاً التحقق من مجلد البريد العشوائي."
              )}
            </p>
          )}
          {r.status === "new" && (
            <p className="text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5">
              {t(
                "This page updates once your booking is placed. You can check back any time with the same reference and email.",
                "تُحدَّث هذه الصفحة بمجرد إتمام حجزك. يمكنك العودة في أي وقت باستخدام نفس رقم الطلب والبريد الإلكتروني."
              )}
            </p>
          )}
        </article>
      </div>
    </SiteShell>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
