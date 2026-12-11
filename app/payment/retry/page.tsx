import { notFound } from "next/navigation";
import { getTripRequests, isHoldExpired } from "@/lib/db";
import { HOLD_MINUTES } from "@/lib/hold";
import RetryPaymentButton from "./RetryPaymentButton";
import SiteShell from "@/components/SiteShell";

export const metadata = { title: "Payment not completed" };

export default async function PaymentRetry({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const ref = typeof sp.ref === "string" ? sp.ref : "";
  const lang = sp.lang === "ar" ? "ar" : "en";
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);

  const rows = ref ? getTripRequests(ref) : [];
  if (rows.length === 0) notFound();
  const primaryReference = rows[0].trip_group ?? rows[0].reference;
  const alreadyPaid = rows.every((r) => r.payment_status === "paid");
  const expired = !alreadyPaid && rows.some((r) => r.status === "cancelled" || isHoldExpired(r));

  return (
    <SiteShell lang={lang}>
      <div className="max-w-xl mx-auto px-4 sm:px-6 min-h-[60vh] flex flex-col justify-center py-12">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-gray-800">
            {alreadyPaid ? t("Already paid", "تم الدفع بالفعل") : t("Payment not completed", "لم تكتمل عملية الدفع")}
          </h1>
          <p className="text-sm text-gray-600">
            {alreadyPaid
              ? t("Good news — this request was already paid.", "خبر جيد — تم دفع هذا الطلب بالفعل.")
              : expired
                ? t(
                    `Your card wasn't charged. The ${HOLD_MINUTES}-minute seat hold has ended, so the seat was released — please make a new booking.`,
                    `لم يتم تحصيل أي مبلغ من بطاقتك. انتهت مدة حجز المقعد (${HOLD_MINUTES} دقيقة) وتم إلغاؤه — يرجى إجراء حجز جديد.`
                  )
                : t(
                  `Your card wasn't charged and your seat is still held for up to ${HOLD_MINUTES} minutes from booking. You can try paying again with the same or a different card.`,
                  `لم يتم تحصيل أي مبلغ من بطاقتك ولا يزال مقعدك محجوزاً لمدة تصل إلى ${HOLD_MINUTES} دقيقة من وقت الحجز. يمكنك إعادة المحاولة بنفس البطاقة أو ببطاقة أخرى.`
                )}
          </p>

          <div className="pt-2">
            <div className="text-xs text-gray-500">{t("Your reference", "رقم طلبك")}</div>
            <div className="font-mono text-2xl font-bold text-[var(--ht-primary)]" dir="ltr">
              {primaryReference}
            </div>
          </div>

          {!alreadyPaid && !expired && <RetryPaymentButton reference={primaryReference} lang={lang} />}
        </div>
      </div>
    </SiteShell>
  );
}
