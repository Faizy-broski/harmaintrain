import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Coming soon | Haramain Trains",
  description: "We are getting ready to open. Please check back soon.",
  robots: { index: false, follow: false },
};

/** Shown instead of the booking pages on a site that is not open yet (see proxy.ts). */
export default function ComingSoonPage() {
  return (
    <main className="flex-1 min-h-screen flex items-center justify-center bg-gradient-to-b from-[#faf7f0] to-[#efe8d6] px-6 py-16">
      <div className="max-w-xl w-full text-center space-y-8">
        <div className="space-y-1">
          <div className="text-3xl sm:text-4xl font-bold text-[var(--ht-primary)] font-serif leading-tight">قطار الحرمين السريع</div>
          <div className="text-[11px] sm:text-xs font-extrabold text-[var(--ht-primary)] tracking-[0.2em] uppercase">Haramain High Speed Railway</div>
        </div>

        <div className="mx-auto h-px w-24 bg-gradient-to-r from-transparent via-[var(--ht-primary-hover)] to-transparent" />

        <div className="space-y-3">
          <h1 className="text-5xl sm:text-6xl font-bold tracking-tight text-gray-900">Coming soon</h1>
          <p className="text-3xl sm:text-4xl font-bold text-[var(--ht-primary)] font-serif" lang="ar" dir="rtl">قريباً</p>
        </div>

        <div className="space-y-2 text-gray-700">
          <p className="text-base sm:text-lg">We are getting ready to open. Please check back soon.</p>
          <p className="text-base sm:text-lg" lang="ar" dir="rtl">نحن نستعد للافتتاح. يرجى العودة قريباً.</p>
        </div>
      </div>
    </main>
  );
}
