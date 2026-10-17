"use client";

import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";

/**
 * Top of the results and booking-details pages: a proper back button plus a 3-step progress
 * indicator, so the customer always sees where they are (choose train → traveler details → payment).
 * Pass `backHref` from a Server Component, or `onBack` from a Client Component.
 */
export default function BookingProgress({
  step,
  lang,
  backLabel,
  backHref,
  onBack,
}: {
  step: 1 | 2 | 3;
  lang: "en" | "ar";
  backLabel: string;
  backHref?: string;
  onBack?: () => void;
}) {
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);
  const steps = [t("Choose train", "اختيار الرحلة"), t("Traveler details", "بيانات المسافرين"), t("Payment", "الدفع")];

  const backClass =
    "group inline-flex items-center gap-2.5 rounded-full bg-white border border-gray-200 shadow-sm ps-1.5 pe-4 py-1.5 text-sm font-semibold text-gray-700 hover:border-[#b8923e] hover:text-[#8c6d2f] transition-colors";
  const backInner = (
    <>
      <span className="w-7 h-7 rounded-full bg-[#fbf7ee] text-[#8c6d2f] flex items-center justify-center group-hover:bg-[#b8923e] group-hover:text-white transition-colors">
        <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
      </span>
      {backLabel}
    </>
  );

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      {backHref ? (
        <Link href={backHref} className={backClass}>
          {backInner}
        </Link>
      ) : (
        <button type="button" onClick={onBack} className={backClass}>
          {backInner}
        </button>
      )}

      <ol className="flex items-center gap-2 sm:gap-3 text-xs font-semibold">
        {steps.map((label, i) => {
          const n = i + 1;
          const done = n < step;
          const active = n === step;
          return (
            <li key={label} className="flex items-center gap-2 sm:gap-3">
              <span className="flex items-center gap-2">
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                    done
                      ? "bg-[#fbf7ee] text-[#8c6d2f] border border-[#b8923e]/40"
                      : active
                        ? "bg-gradient-to-br from-[#8c6d2f] to-[#b8923e] text-white shadow-md shadow-[#8c6d2f]/30"
                        : "bg-white text-gray-400 border border-gray-200"
                  }`}
                >
                  {done ? <Check className="w-3.5 h-3.5" /> : n}
                </span>
                <span className={`hidden md:inline ${active ? "text-gray-900" : done ? "text-[#8c6d2f]" : "text-gray-400"}`}>
                  {label}
                </span>
              </span>
              {n < steps.length && (
                <span className={`w-6 sm:w-10 h-0.5 rounded-full ${done ? "bg-[#b8923e]" : "bg-gray-200"}`} />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
