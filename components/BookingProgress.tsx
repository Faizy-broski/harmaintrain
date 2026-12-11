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
    "group inline-flex items-center gap-2.5 rounded-full bg-white border border-gray-200 shadow-sm ps-1.5 pe-4 py-1.5 text-sm font-semibold text-gray-700 hover:border-[var(--ht-gold)] hover:text-[var(--ht-primary)] transition-colors";
  const backInner = (
    <>
      <span className="w-7 h-7 rounded-full bg-[var(--ht-cream)] text-[var(--ht-primary)] flex items-center justify-center group-hover:bg-[var(--ht-gold)] group-hover:text-white transition-colors">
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
                      ? "bg-[var(--ht-cream)] text-[var(--ht-primary)] border border-[var(--ht-gold)]/40"
                      : active
                        ? "bg-gradient-to-br from-[var(--ht-primary)] to-[var(--ht-gold)] text-white shadow-md shadow-[var(--ht-primary)]/30"
                        : "bg-white text-gray-400 border border-gray-200"
                  }`}
                >
                  {done ? <Check className="w-3.5 h-3.5" /> : n}
                </span>
                <span className={`hidden md:inline ${active ? "text-gray-900" : done ? "text-[var(--ht-primary)]" : "text-gray-400"}`}>
                  {label}
                </span>
              </span>
              {n < steps.length && (
                <span className={`w-6 sm:w-10 h-0.5 rounded-full ${done ? "bg-[var(--ht-gold)]" : "bg-gray-200"}`} />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
