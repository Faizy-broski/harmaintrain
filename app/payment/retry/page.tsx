import { notFound } from "next/navigation";
import { getTripRequests } from "@/lib/db";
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
              : t(
                  "Your card wasn't charged and your seat is still held. You can try paying again with the same or a different card.",
                  "لم يتم تحصيل أي مبلغ من بطاقتك ولا يزال مقعدك محجوزاً. يمكنك إعادة المحاولة بنفس البطاقة أو ببطاقة أخرى."
                )}
          </p>

          <div className="pt-2">
            <div className="text-xs text-gray-500">{t("Your reference", "رقم طلبك")}</div>
            <div className="font-mono text-2xl font-bold text-[#006c35]" dir="ltr">
              {primaryReference}
            </div>
          </div>

          {!alreadyPaid && <RetryPaymentButton reference={primaryReference} lang={lang} />}
        </div>
      </div>
    </SiteShell>
  );
}
