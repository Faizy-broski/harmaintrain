"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import SiteShell from "@/components/SiteShell";

function LoadingView({ lang }: { lang: "en" | "ar" }) {
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);
  return (
    <SiteShell lang={lang}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-8 h-8 text-[var(--ht-primary)] animate-spin" />
          <p className="text-sm font-semibold text-gray-700">{t("Loading your booking details…", "جارٍ تحميل تفاصيل الحجز…")}</p>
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
export default function BookLoading() {
  return (
    <Suspense fallback={<LoadingView lang="en" />}>
      <WithLang />
    </Suspense>
  );
}
