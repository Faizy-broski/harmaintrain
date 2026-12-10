"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { BRAND, DISCLAIMER_SHORT } from "@/lib/brand";

interface FooterProps {
  lang: "en" | "ar";
}

const COLUMNS = [
  {
    en: "Plan Your Journey",
    ar: "خطط لرحلتك",
    links: [
      { href: "/#booking", en: "Book Tickets", ar: "حجز التذاكر" },
      { href: "/#departures", en: "Timetable", ar: "جدول الرحلات" },
      { href: "/#journeys", en: "Routes", ar: "المسارات" },
      { href: "/#classes", en: "Train Classes", ar: "درجات القطار" },
    ],
  },
  {
    en: "Travel Information",
    ar: "معلومات السفر",
    links: [
      { href: "/#stations", en: "Stations", ar: "المحطات" },
      { href: "/guidelines", en: "Baggage", ar: "الأمتعة" },
      { href: "/guidelines", en: "Accessibility", ar: "إمكانية الوصول" },
      { href: "/#faq", en: "FAQs", ar: "الأسئلة الشائعة" },
    ],
  },
  {
    en: "Support",
    ar: "الدعم",
    links: [
      { href: "/contact", en: "Contact Us", ar: "اتصل بنا" },
      { href: "/#manage", en: "Manage Booking", ar: "إدارة الحجز" },
      { href: "/#faq", en: "Help Center", ar: "مركز المساعدة" },
    ],
  },
];

export default function Footer({ lang }: FooterProps) {
  return (
    <footer id="about" className="relative overflow-hidden bg-[var(--ht-primary)] text-white">
      <div className="relative mx-auto max-w-[1304px] px-5 pb-8 pt-14 sm:px-8">
        <div className="grid grid-cols-1 gap-12 border-b border-white/10 pb-12 md:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div>
            <Image src="/design/logo-footer.png" alt={BRAND} width={134} height={89} className="ht-logo-navy h-[88px] w-auto" />
            <Image src="/design/logo-footer-green.png" alt={BRAND} width={140} height={96} className="ht-logo-green h-[88px] w-auto" />
            <p className="mt-6 max-w-[360px] text-[14px] leading-7 text-white/60">
              {lang === "en"
                ? "Modern high-speed journeys connecting the Holy Cities and the western region of Saudi Arabia."
                : "رحلات حديثة وسريعة تربط المدينتين المقدستين والمنطقة الغربية من المملكة."}
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.en}>
              <h4 className="text-[15px] font-semibold text-white">{lang === "en" ? col.en : col.ar}</h4>
              <ul className="mt-6 space-y-4">
                {col.links.map((l) => (
                  <li key={l.en}>
                    <Link href={l.href} className="text-[14px] text-white/60 transition-colors hover:text-white">
                      {lang === "en" ? l.en : l.ar}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-4 pt-7 text-[13px] text-white/55 md:flex-row md:items-center md:justify-between">
          <div>© {new Date().getFullYear()} {BRAND}</div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/about" className="hover:text-white">{lang === "en" ? "About" : "من نحن"}</Link>
            <Link href="/guidelines" className="hover:text-white">{lang === "en" ? "Guidelines" : "الإرشادات"}</Link>
            <Link href="/travel-tips" className="hover:text-white">{lang === "en" ? "Travel Tips" : "نصائح السفر"}</Link>
          </div>
        </div>
        {/* Required notice: we are a booking service, not HHR or SAR. */}
        <p className="mt-5 text-[12px] leading-6 text-white/45">{DISCLAIMER_SHORT[lang]}</p>
      </div>
    </footer>
  );
}
