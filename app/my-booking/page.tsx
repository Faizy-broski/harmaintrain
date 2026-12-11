import { lookupBookingAction } from "./actions";
import SiteShell from "@/components/SiteShell";

export const metadata = { title: "Manage my booking" };

const ERRORS: Record<string, { en: string; ar: string }> = {
  missing: { en: "Please enter both your reference and email.", ar: "يرجى إدخال رقم الطلب والبريد الإلكتروني." },
  notfound: {
    en: "We couldn't find a request with that reference and email. Check both and try again.",
    ar: "لم نتمكن من العثور على طلب بهذا الرقم والبريد الإلكتروني. تحقق من كليهما وحاول مرة أخرى.",
  },
  rate: { en: "Too many attempts. Please try again in a few minutes.", ar: "محاولات كثيرة جداً. يرجى المحاولة بعد بضع دقائق." },
};

export default async function MyBookingLookup({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const lang = sp.lang === "ar" ? "ar" : "en";
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);
  const errorKey = typeof sp.error === "string" ? sp.error : null;
  const error = errorKey ? ERRORS[errorKey] : null;

  return (
    <SiteShell lang={lang}>
      <div className="max-w-md mx-auto px-4 sm:px-6 min-h-[60vh] flex flex-col justify-center py-12">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-1.5">
            <h1 className="text-xl font-bold text-gray-900">{t("Manage my booking", "إدارة حجزي")}</h1>
            <p className="text-xs sm:text-sm text-gray-500">
              {t(
                "Enter the reference from your confirmation email and the email you booked with.",
                "أدخل رقم الطلب من رسالة التأكيد والبريد الإلكتروني الذي استخدمته للحجز."
              )}
            </p>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-800">
              {t(error.en, error.ar)}
            </div>
          )}

          <form action={lookupBookingAction} className="space-y-4">
            <input type="hidden" name="lang" value={lang} />
            <label className="block text-sm">
              <span className="block mb-1 font-semibold text-gray-700">{t("Booking reference", "رقم الطلب")}</span>
              <input
                name="reference"
                required
                placeholder="REQ-XXXXXX"
                maxLength={20}
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm font-mono uppercase tracking-wide focus:outline-none focus:ring-2 focus:ring-[var(--ht-primary)] focus:border-[var(--ht-primary)]"
                style={{ direction: "ltr" }}
                autoCapitalize="characters"
              />
            </label>
            <label className="block text-sm">
              <span className="block mb-1 font-semibold text-gray-700">{t("Email", "البريد الإلكتروني")}</span>
              <input
                name="email"
                type="email"
                required
                maxLength={120}
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ht-primary)] focus:border-[var(--ht-primary)]"
                style={{ direction: "ltr" }}
              />
            </label>
            <button className="w-full py-3 bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-primary)] hover:opacity-95 text-white font-bold rounded-xl text-sm shadow-sm transition-opacity">
              {t("Find my booking", "ابحث عن حجزي")}
            </button>
          </form>
        </div>
      </div>
    </SiteShell>
  );
}
