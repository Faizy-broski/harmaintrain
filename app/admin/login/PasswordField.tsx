"use client";

import { useState } from "react";
import { Eye, EyeOff, KeyRound } from "lucide-react";

/** Password input with a show/hide toggle. Lives in the surrounding server-rendered <form>; the
 * input's name/value submit normally regardless of this component being client-side. */
export default function PasswordField() {
  const [visible, setVisible] = useState(false);

  return (
    <label className="block">
      <span className="mb-2 block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ht-primary)]">Password</span>
      <span className="flex h-14 items-center gap-3 rounded-full border border-slate-200 bg-white pl-5 pr-2 transition focus-within:border-[var(--ht-primary)] focus-within:ring-4 focus-within:ring-[var(--ht-primary)]/10">
        <KeyRound className="h-4 w-4 shrink-0 text-slate-400" />
        <input
          type={visible ? "text" : "password"}
          name="password"
          required
          autoComplete="current-password"
          placeholder="Your password"
          className="w-full bg-transparent text-[15px] outline-none placeholder:text-slate-400"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </span>
    </label>
  );
}
