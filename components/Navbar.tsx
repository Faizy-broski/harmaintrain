"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { BRAND } from "@/lib/brand";

interface NavbarProps {
  lang: "en" | "ar";
  onToggleLang?: () => void;
  onSelectTab?: (tab: "book" | "timetable" | "manage") => void;
}

const LINKS = [
  { id: "home", href: "/", en: "Home", ar: "الرئيسية" },
  { id: "book", href: "/#booking", en: "Book Tickets", ar: "حجز التذاكر" },
  { id: "timetable", href: "/#departures", en: "Timetable", ar: "جدول الرحلات" },
  { id: "routes", href: "/#journeys", en: "Routes", ar: "المسارات" },
  { id: "experience", href: "/#experience", en: "Train Experience", ar: "تجربة القطار" },
  { id: "guide", href: "/guidelines", en: "Travel Guide", ar: "دليل السفر" },
];

export default function Navbar({ lang, onToggleLang, onSelectTab }: NavbarProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const handle = (id: string) => {
    setOpen(false);
    if (pathname !== "/") return; // plain links take over on other pages
    if (id === "book") onSelectTab?.("book");
    if (id === "timetable") onSelectTab?.("timetable");
    if (id === "manage") onSelectTab?.("manage");
  };

  const linkClass = (id: string) =>
    `text-[14px] transition-colors hover:text-[var(--ht-primary)] ${
      id === "home" && pathname === "/" ? "font-semibold text-[var(--ht-primary)]" : "text-slate-600"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-[1304px] items-center justify-between gap-6 px-5 sm:px-8">
        <Link href="/" aria-label={BRAND} className="shrink-0">
          <Image src="/site/logo-haramain.png" alt={BRAND} width={111} height={76} className="ht-logo-navy h-[52px] w-auto" priority />
          <Image src="/site/logo-sarhhr.png" alt={BRAND} width={111} height={77} className="ht-logo-green h-[52px] w-auto" priority />
        </Link>

        <nav className="hidden items-center gap-8 lg:flex" aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.id} href={l.href} onClick={() => handle(l.id)} className={linkClass(l.id)}>
              {lang === "en" ? l.en : l.ar}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-5 lg:flex">
          <button
            type="button"
            onClick={onToggleLang}
            className="text-[14px] text-slate-600 transition-colors hover:text-[var(--ht-primary)]"
            aria-label="Switch language"
          >
            <span className={lang === "en" ? "font-semibold text-[var(--ht-primary)]" : ""}>EN</span>
            {" / "}
            <span className={lang === "ar" ? "font-semibold text-[var(--ht-primary)]" : ""}>العربية</span>
          </button>
          <Link
            href="/#manage"
            onClick={() => handle("manage")}
            className="text-[14px] font-semibold text-[var(--ht-primary)] transition-colors hover:text-[var(--ht-gold)]"
          >
            {lang === "en" ? "Manage Booking" : "إدارة الحجز"}
          </Link>
          <Link
            href="/#booking"
            onClick={() => handle("book")}
            className="rounded-full bg-[var(--ht-primary)] px-6 py-3 text-[14px] font-semibold text-white transition-colors hover:bg-[var(--ht-primary-hover)]"
          >
            {lang === "en" ? "Book Now" : "احجز الآن"}
          </Link>
        </div>

        <button
          type="button"
          className="rounded-full p-2 text-[var(--ht-primary)] lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-100 bg-white px-5 pb-5 pt-3 lg:hidden">
          <nav className="flex flex-col" aria-label="Mobile">
            {LINKS.map((l) => (
              <Link
                key={l.id}
                href={l.href}
                onClick={() => handle(l.id)}
                className="border-b border-slate-100 py-3 text-[15px] text-slate-700"
              >
                {lang === "en" ? l.en : l.ar}
              </Link>
            ))}
            <Link href="/#manage" onClick={() => handle("manage")} className="border-b border-slate-100 py-3 text-[15px] font-semibold text-[var(--ht-primary)]">
              {lang === "en" ? "Manage Booking" : "إدارة الحجز"}
            </Link>
          </nav>
          <div className="mt-4 flex items-center justify-between gap-4">
            <button type="button" onClick={onToggleLang} className="text-[14px] text-slate-600">
              EN / العربية
            </button>
            <Link
              href="/#booking"
              onClick={() => handle("book")}
              className="rounded-full bg-[var(--ht-primary)] px-6 py-3 text-[14px] font-semibold text-white"
            >
              {lang === "en" ? "Book Now" : "احجز الآن"}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
