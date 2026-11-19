"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** One labelled detail; click it to copy `copy` (defaults to the shown value). */
export default function CopyField({
  label,
  value,
  copy,
  mono,
}: {
  label: string;
  value: string;
  copy?: string;
  mono?: boolean;
}) {
  const [done, setDone] = useState(false);

  const run = async () => {
    try {
      await navigator.clipboard.writeText(copy ?? value);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {
      // Clipboard needs HTTPS or localhost; the value is still visible.
    }
  };

  return (
    <button
      type="button"
      onClick={run}
      title={`Copy ${label.toLowerCase()}`}
      className="group text-left rounded-lg border border-gray-200 bg-white px-3 py-2 hover:border-[#8c6d2f] hover:bg-[#8c6d2f]/5 transition-colors"
    >
      <span className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wide text-gray-500">
        {label}
        {done ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 text-gray-300 group-hover:text-[#8c6d2f]" />}
      </span>
      <span className={`block text-sm font-semibold text-gray-900 break-words ${mono ? "font-mono" : ""}`}>
        {done ? "Copied ✓" : value || "—"}
      </span>
    </button>
  );
}
