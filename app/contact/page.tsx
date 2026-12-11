"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, Phone, MessageSquare, Building2, Search } from "lucide-react";
import SiteShell from "@/components/SiteShell";
import { BRAND, CONTACT, DISCLAIMER, TAGLINE } from "@/lib/brand";

export default function ContactPage() {
  const [lang, setLang] = useState<"en" | "ar">("en");
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);

  return (
    <SiteShell lang={lang} onToggleLang={() => setLang((l) => (l === "en" ? "ar" : "en"))}>
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-8">
        <header className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900">{t("Contact us", "اتصل بنا")}</h1>
          <p className="text-sm text-slate-600">
            {BRAND} · {TAGLINE[lang]}
          </p>
        </header>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <p className="text-sm text-slate-700">
            {t(
              "Questions about a booking we made for you? Write to us and quote your reference (it looks like REQ-ABC123 or RT-ABC123).",
              "لديك سؤال عن حجز أجريناه لك؟ راسلنا مع ذكر رقم المرجع (مثل REQ-ABC123 أو RT-ABC123).",
            )}
          </p>
          <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 hover:border-[var(--ht-primary)]">
            <Mail className="w-5 h-5 text-[var(--ht-primary)]" />
            <span className="font-semibold text-slate-900">{CONTACT.email}</span>
          </a>
          {CONTACT.phone && (
            <a href={`tel:${CONTACT.phone.replace(/\s/g, "")}`} className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 hover:border-[var(--ht-primary)]">
              <Phone className="w-5 h-5 text-[var(--ht-primary)]" />
              <span className="font-semibold text-slate-900">{CONTACT.phone}</span>
            </a>
          )}
          {CONTACT.whatsapp && (
            <a href={`https://wa.me/${CONTACT.whatsapp}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 hover:border-[var(--ht-primary)]">
              <MessageSquare className="w-5 h-5 text-[var(--ht-primary)]" />
              <span className="font-semibold text-slate-900">WhatsApp +{CONTACT.whatsapp}</span>
            </a>
          )}
          {CONTACT.business && (
            <div className="flex items-start gap-3 px-1 text-sm text-slate-600">
              <Building2 className="w-5 h-5 text-slate-400 shrink-0" />
              <span>{CONTACT.business}</span>
            </div>
          )}
        </div>

        <Link href="/my-booking" className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 hover:border-[var(--ht-primary)]">
          <Search className="w-5 h-5 text-[var(--ht-primary)]" />
          <span className="text-sm font-semibold text-slate-900">{t("Look up your booking with your reference", "ابحث عن حجزك برقم المرجع")}</span>
        </Link>

        <p className="text-xs text-slate-500 leading-relaxed border-t border-slate-200 pt-5">{DISCLAIMER[lang]}</p>
      </section>
    </SiteShell>
  );
}
