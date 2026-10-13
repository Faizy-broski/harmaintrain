"use client";

import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import SiteShell from "@/components/SiteShell";

export default function BookLoading() {
  const params = useSearchParams();
  const lang = params.get("lang") === "ar" ? "ar" : "en";
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);

  return (
    <SiteShell lang={lang}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-8 h-8 text-[#006c35] animate-spin" />
          <p className="text-sm font-semibold text-gray-700">{t("Loading your booking details…", "جارٍ تحميل تفاصيل الحجز…")}</p>
        </div>
      </div>
    </SiteShell>
  );
}
