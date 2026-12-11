"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, Train } from "lucide-react";
import SiteShell from "@/components/SiteShell";

/** Next.js shows this instantly on navigation while /results's server component awaits HHR's live
 * timetable — without it, clicking "Search" looked frozen for however long that fetch takes. */
function LoadingView({ lang }: { lang: "en" | "ar" }) {
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);
  return (
    <SiteShell lang={lang}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <div className="h-5 w-24 rounded bg-gray-200 animate-pulse" />

        <div className="bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-primary)] text-white rounded-2xl px-6 py-4 flex items-center gap-4 shadow-md border border-[var(--ht-gold-soft)]/40">
          <div className="w-11 h-11 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center border border-white/10 shrink-0">
            <Train className="w-6 h-6 text-white" />
          </div>
          <div className="space-y-1.5">
            <div className="h-5 w-48 rounded bg-white/20 animate-pulse" />
            <div className="h-3 w-28 rounded bg-white/10 animate-pulse" />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-8 h-8 text-[var(--ht-primary)] animate-spin" />
          <p className="text-sm font-semibold text-gray-700">
            {t("Searching available trains…", "جارٍ البحث عن الرحلات المتاحة…")}
          </p>
          <p className="text-xs text-gray-500">
            {t("Checking live seats and fares with Haramain.", "جارٍ التحقق من المقاعد والأسعار المباشرة مع الحرمين.")}
          </p>
        </div>
      </div>
    </SiteShell>
  );
}

function WithLang() {
  const lang = useSearchParams().get("lang") === "ar" ? "ar" : "en";
  return <LoadingView lang={lang} />;
}

// useSearchParams needs its own Suspense boundary, or `next build` refuses to prerender the route.
export default function ResultsLoading() {
  return (
    <Suspense fallback={<LoadingView lang="en" />}>
      <WithLang />
    </Suspense>
  );
}
