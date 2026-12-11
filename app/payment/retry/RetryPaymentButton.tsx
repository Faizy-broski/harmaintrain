"use client";

import { useState } from "react";

export default function RetryPaymentButton({ reference, lang }: { reference: string; lang: "en" | "ar" }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);

  const retry = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.url) {
        window.location.href = body.url;
        return;
      }
      if (body.error === "expired") {
        setError(t("Your seat hold has ended, so this booking can no longer be paid. Please make a new booking.", "انتهت مدة حجز المقعد ولم يعد بالإمكان دفع هذا الحجز. يرجى إجراء حجز جديد."));
        return;
      }
      setError(t("Could not start payment. Please try again in a moment.", "تعذّر بدء عملية الدفع. يرجى المحاولة مرة أخرى بعد قليل."));
    } catch {
      setError(t("Could not start payment. Please try again in a moment.", "تعذّر بدء عملية الدفع. يرجى المحاولة مرة أخرى بعد قليل."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={retry}
        disabled={loading}
        className="px-6 py-2.5 bg-[var(--ht-primary)] text-white text-sm font-bold rounded-lg hover:bg-[var(--ht-primary-hover)] disabled:opacity-50"
      >
        {loading ? t("Starting…", "جارٍ البدء…") : t("Try paying again", "إعادة المحاولة للدفع")}
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
