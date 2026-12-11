import Image from "next/image";
import { Lock, Mail, ShieldCheck } from "lucide-react";
import { adminConfigured } from "@/lib/auth";
import { login } from "../actions";
import PasswordField from "./PasswordField";

const ERRORS: Record<string, string> = {
  "1": "Incorrect email or password.",
  rate: "Too many attempts. Try again in 15 minutes.",
  config: "Admin is not configured. Set ADMIN_EMAIL, ADMIN_PASSWORD (8+ chars) and ADMIN_SESSION_SECRET (16+ chars).",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : null;
  const notConfigured = !adminConfigured();

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[1.1fr_1fr]">
      {/* Brand panel: the site's hero photograph under the theme colour (navy or green by domain). */}
      <section className="relative hidden overflow-hidden lg:block">
        <Image src="/site/hero.webp" alt="" fill priority sizes="55vw" className="object-cover object-[70%_center]" />
        <div className="absolute inset-0 bg-[var(--ht-primary)]/80" />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--ht-dark)] via-transparent to-transparent" />
        <div className="relative flex h-full flex-col justify-between p-12 xl:p-16">
          <div className="self-start">
            <Image src="/design/logo-footer.png" alt="Haramain Trains" width={134} height={89} className="ht-logo-navy h-[72px] w-auto" />
            <Image src="/design/logo-footer-green.png" alt="Haramain Trains" width={140} height={96} className="ht-logo-green h-[72px] w-auto" />
          </div>
          <div className="max-w-[460px]">
            <div className="ht-eyebrow text-[var(--ht-gold-soft)]">Operations</div>
            <h2 className="ht-display ht-em-white mt-4 text-[clamp(2.4rem,3.6vw,3.6rem)] text-white">
              Booking
              <br />
              <em>control room</em>
            </h2>
            <p className="mt-5 text-[15px] leading-7 text-white/70">
              Review requests, confirm payments and send tickets for every journey between the Holy Cities.
            </p>
          </div>
        </div>
      </section>

      {/* Form */}
      <section className="flex items-center justify-center bg-[#fbf9f5] px-6 py-12">
        <div className="w-full max-w-[420px]">
          <div className="mb-10 lg:hidden">
            <Image src="/site/logo-haramain.png" alt="Haramain Trains" width={111} height={76} className="ht-logo-navy h-[60px] w-auto" />
            <Image src="/site/logo-sarhhr.png" alt="Haramain Trains" width={111} height={77} className="ht-logo-green h-[60px] w-auto" />
          </div>

          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--ht-primary)] text-white">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-6 text-[30px] font-semibold tracking-tight text-[var(--ht-primary)]">Admin sign in</h1>
          <p className="mt-2 text-[15px] text-slate-500">Sign in to manage booking requests.</p>

          <form action={login} className="mt-8 space-y-5">
            <label className="block">
              <span className="mb-2 block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ht-primary)]">Email</span>
              <span className="flex h-14 items-center gap-3 rounded-full border border-slate-200 bg-white px-5 transition focus-within:border-[var(--ht-primary)] focus-within:ring-4 focus-within:ring-[var(--ht-primary)]/10">
                <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="email"
                  name="email"
                  required
                  autoFocus
                  autoComplete="username"
                  placeholder="you@example.com"
                  className="w-full bg-transparent text-[15px] outline-none placeholder:text-slate-400"
                />
              </span>
            </label>

            <PasswordField />

            {(message || notConfigured) && (
              <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {message ?? ERRORS.config}
              </p>
            )}

            <button
              type="submit"
              className="flex h-14 w-full items-center justify-center rounded-full bg-[var(--ht-primary)] text-[15px] font-semibold text-white shadow-[0_14px_30px_-12px_var(--ht-primary)] transition hover:bg-[var(--ht-primary-hover)]"
            >
              Sign in
            </button>
          </form>

          <p className="mt-8 flex items-center gap-2 text-[13px] text-slate-400">
            <ShieldCheck className="h-4 w-4 text-[var(--ht-gold)]" /> Authorised staff only. Sign-in attempts are rate limited.
          </p>
        </div>
      </section>
    </main>
  );
}
