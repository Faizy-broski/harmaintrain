import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle } from "lucide-react";
import { getTripRequests, markPaymentPaid, type RequestRow } from "@/lib/db";
import { DEFAULT_STRIPE_ACCOUNT, retrieveCheckoutSession } from "@/lib/stripe";
import { STATION_NAMES, dmy } from "@/app/admin/format";
import SiteShell from "@/components/SiteShell";

export const metadata = { title: "Payment received" };

/** Closes the redirect-vs-webhook race: if the webhook hasn't landed yet, ask Stripe directly. */
async function reconcile(rows: RequestRow[]): Promise<RequestRow[]> {
  const unpaid = rows.find((r) => r.payment_status !== "paid");
  if (!unpaid?.stripe_checkout_session_id) return rows;
  try {
    const account = unpaid.stripe_account ?? DEFAULT_STRIPE_ACCOUNT;
    const session = await retrieveCheckoutSession(unpaid.stripe_checkout_session_id, account);
    if (session.payment_status === "paid") {
      const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
      if (paymentIntentId) {
        markPaymentPaid(session.id, session.metadata?.tripRef ?? null, paymentIntentId, (session.amount_total ?? 0) / 100, account);
        return getTripRequests(rows[0].trip_group ?? rows[0].reference);
      }
    }
  } catch (err) {
    console.error("[payment/success] reconcile failed:", err instanceof Error ? err.message : err);
  }
  return rows;
}

export default async function PaymentSuccess({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const ref = typeof sp.ref === "string" ? sp.ref : "";
  const lang = sp.lang === "ar" ? "ar" : "en";
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);

  let rows = ref ? getTripRequests(ref) : [];
  if (rows.length === 0) notFound();
  rows = await reconcile(rows);

  const paid = rows.every((r) => r.payment_status === "paid");
  const totalCharged = rows.reduce((sum, r) => sum + (r.amount_charged_sar ?? 0), 0);
  const primaryReference = rows[0].trip_group ?? rows[0].reference;

  return (
    <SiteShell lang={lang}>
      <div className="max-w-xl mx-auto px-4 sm:px-6 min-h-[60vh] flex flex-col justify-center py-12">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8 text-center space-y-4">
          {paid ? (
            <>
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle className="w-10 h-10" />
              </div>
              <h1 className="text-xl font-bold text-gray-800">{t("Payment received", "تم استلام الدفعة")}</h1>
              <p className="text-sm text-gray-600">
                {t(
                  "Thank you. Your booking request will now be processed. We will contact you once it's confirmed.",
                  "شكراً لك. سيتم الآن معالجة طلب حجزك. سنتواصل معك عند تأكيده."
                )}
              </p>
            </>
          ) : (
            <>
              <h1 className="text-xl font-bold text-gray-800">{t("Confirming your payment…", "جارٍ تأكيد دفعتك…")}</h1>
              <p className="text-sm text-gray-600">
                {t(
                  "Stripe is still confirming this payment. This page will catch up automatically — please check back in a minute, or use your reference below on the booking lookup page.",
                  "لا يزال Stripe يؤكد هذه الدفعة. ستتحدث هذه الصفحة تلقائياً — يرجى التحقق بعد دقيقة، أو استخدام رقم طلبك أدناه في صفحة البحث عن الحجز."
                )}
              </p>
            </>
          )}

          <div className="pt-2">
            <div className="text-xs text-gray-500">{t("Your reference", "رقم طلبك")}</div>
            <div className="font-mono text-2xl font-bold text-[#006c35]" dir="ltr">
              {primaryReference}
            </div>
          </div>

          {paid && (
            <div className="text-sm text-gray-700 space-y-1">
              {rows.map((r) => (
                <div key={r.id}>
                  {STATION_NAMES[r.from_station]} → {STATION_NAMES[r.to_station]} · {dmy(r.travel_date)} · {r.depart_time}
                </div>
              ))}
              <div className="font-bold">
                {t("Total charged", "إجمالي المدفوع")}: SAR {totalCharged.toFixed(2)}
              </div>
            </div>
          )}

          <Link
            href={`/my-booking/${rows[0].reference}?email=${encodeURIComponent(rows[0].contact_email)}&lang=${lang}`}
            className="inline-block mt-2 px-6 py-2.5 bg-[#006c35] text-white text-sm font-bold rounded-lg hover:bg-[#059669] transition-colors shadow-sm"
          >
            {t("View my booking →", "عرض حجزي ←")}
          </Link>
        </div>
      </div>
    </SiteShell>
  );
}
