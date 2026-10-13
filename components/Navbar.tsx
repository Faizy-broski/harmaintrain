"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  Train,
  Home as HomeIcon,
  Info,
  CalendarCheck,
  Compass,
  PhoneCall,
  Search,
  Menu,
  X,
  ChevronDown,
  Clock,
  BookOpen,
  Sparkles,
} from "lucide-react";

interface NavbarProps {
  lang: "en" | "ar";
  onOpenSearch?: () => void;
  onNavigateSection?: (sectionId: string) => void;
  onSelectTab?: (tab: "book" | "timetable" | "manage") => void;
}

export default function Navbar({
  lang,
  onOpenSearch,
  onNavigateSection,
  onSelectTab,
}: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [travelDropdownOpen, setTravelDropdownOpen] = useState(false);
  const [mobileTravelOpen, setMobileTravelOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const handleNavClick = (sectionId: string, e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    setMobileMenuOpen(false);
    setTravelDropdownOpen(false);

    const isHome = pathname === "/";

    if (sectionId === "home") {
      if (isHome) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        router.push("/");
      }
    } else if (sectionId === "booking") {
      if (isHome) {
        if (onSelectTab) onSelectTab("book");
        window.scrollTo({ top: 120, behavior: "smooth" });
      } else {
        router.push("/#booking");
      }
    } else if (sectionId === "timetable") {
      if (isHome) {
        if (onSelectTab) onSelectTab("timetable");
        window.scrollTo({ top: 120, behavior: "smooth" });
      } else {
        router.push("/#timetable");
      }
    } else {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      } else if (onNavigateSection) {
        onNavigateSection(sectionId);
      } else {
        router.push(`/#${sectionId}`);
      }
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.04)] select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Brand Logo: Harmain Train */}
          <div className="flex items-center space-x-3">
            <Link
              href="/"
              onClick={(e) => {
                if (pathname === "/") {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              className="flex items-center gap-3 group"
            >
              {/* Emblem */}
              <div className="relative flex items-center justify-center">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#006c35] via-[#059669] to-[#34d399] flex items-center justify-center shadow-md shadow-[#006c35]/20 group-hover:scale-105 transition-transform duration-200">
                  <Train className="w-7 h-7 text-white" strokeWidth={1.75} />
                </div>
              </div>

              {/* Brand Typography */}
              <div className="flex flex-col">
                {lang === "en" ? (
                  <>
                    <span className="text-base sm:text-lg font-black tracking-tight text-[#091325] uppercase leading-none">
                      HARAMAIN HIGH SPEED
                    </span>
                    <span className="text-[11px] sm:text-[12px] font-extrabold text-[#006c35] tracking-[0.2em] uppercase mt-0.5">
                      RAILWAY
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-xl sm:text-2xl font-bold tracking-tight text-[#091325] font-serif leading-tight">
                      قطار الحرمين السريع
                    </span>
                    <span className="text-[11px] sm:text-[12px] font-extrabold text-[#006c35] tracking-widest uppercase">
                      HARMAIN TRAIN
                    </span>
                  </>
                )}
              </div>
            </Link>
          </div>

          {/* Desktop Nav Items */}
          <nav className="hidden lg:flex items-center space-x-8">
            {/* 1. HOME */}
            <a
              href="#"
              onClick={(e) => handleNavClick("home", e)}
              className="group flex flex-col items-center justify-center py-2 text-gray-700 hover:text-[#006c35] transition-colors relative font-bold text-xs uppercase tracking-wider"
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 group-hover:text-[#006c35] group-hover:bg-emerald-50 transition-all duration-200">
                <HomeIcon className="w-4 h-4" strokeWidth={2} />
              </div>
              <span>{lang === "en" ? "HOME" : "الرئيسية"}</span>
              <span className="absolute bottom-0 w-0 h-0.5 bg-gradient-to-r from-[#006c35] via-[#059669] to-[#34d399] group-hover:w-full transition-all duration-200" />
            </a>

            {/* 2. ABOUT US */}
            <a
              href="/about"
              className="group flex flex-col items-center justify-center py-2 text-gray-700 hover:text-[#006c35] transition-colors relative font-bold text-xs uppercase tracking-wider"
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 group-hover:text-[#006c35] group-hover:bg-emerald-50 transition-all duration-200">
                <Info className="w-4 h-4" strokeWidth={2} />
              </div>
              <span>{lang === "en" ? "ABOUT US" : "عن القطار"}</span>
              <span className="absolute bottom-0 w-0 h-0.5 bg-gradient-to-r from-[#006c35] via-[#059669] to-[#34d399] group-hover:w-full transition-all duration-200" />
            </a>

            {/* 3. BOOKING */}
            <a
              href="/#booking"
              onClick={(e) => handleNavClick("booking", e)}
              className="group flex flex-col items-center justify-center py-2 text-gray-700 hover:text-[#006c35] transition-colors relative font-bold text-xs uppercase tracking-wider"
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 group-hover:text-[#006c35] group-hover:bg-emerald-50 transition-all duration-200">
                <CalendarCheck className="w-4 h-4" strokeWidth={2} />
              </div>
              <span>{lang === "en" ? "BOOKING" : "الحجز"}</span>
              <span className="absolute bottom-0 w-0 h-0.5 bg-gradient-to-r from-[#006c35] via-[#059669] to-[#34d399] group-hover:w-full transition-all duration-200" />
            </a>

            {/* 4. TRAVEL (WITH SUBMENU) */}
            <div
              className="relative"
              onMouseEnter={() => setTravelDropdownOpen(true)}
              onMouseLeave={() => setTravelDropdownOpen(false)}
            >
              <button
                type="button"
                onClick={() => setTravelDropdownOpen(!travelDropdownOpen)}
                className="group flex flex-col items-center justify-center py-2 text-gray-700 hover:text-[#006c35] transition-colors relative font-bold text-xs uppercase tracking-wider"
              >
                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 group-hover:text-[#006c35] group-hover:bg-emerald-50 transition-all duration-200">
                  <Compass className="w-4 h-4" strokeWidth={2} />
                </div>
                <div className="flex items-center gap-1">
                  <span>{lang === "en" ? "TRAVEL" : "السفر"}</span>
                  <ChevronDown className="w-3 h-3 text-gray-400 group-hover:text-[#006c35] transition-transform" />
                </div>
                <span className="absolute bottom-0 w-0 h-0.5 bg-gradient-to-r from-[#006c35] via-[#059669] to-[#34d399] group-hover:w-full transition-all duration-200" />
              </button>

              {/* Submenu Dropdown */}
              {travelDropdownOpen && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 w-48 bg-white rounded-2xl shadow-2xl border border-gray-100 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <button
                    type="button"
                    onClick={(e) => handleNavClick("timetable", e)}
                    className="w-full text-left px-4 py-2.5 text-xs font-bold text-gray-700 hover:bg-emerald-50 hover:text-[#006c35] transition-colors flex items-center gap-2.5"
                  >
                    <Clock className="w-4 h-4 text-[#006c35]" />
                    <span>{lang === "en" ? "Timetable" : "جدول الرحلات"}</span>
                  </button>

                  <a
                    href="/guidelines"
                    className="w-full text-left px-4 py-2.5 text-xs font-bold text-gray-700 hover:bg-emerald-50 hover:text-[#006c35] transition-colors flex items-center gap-2.5 border-t border-gray-50"
                  >
                    <BookOpen className="w-4 h-4 text-[#006c35]" />
                    <span>{lang === "en" ? "Guidelines" : "إرشادات السفر"}</span>
                  </a>

                  <a
                    href="/travel-tips"
                    className="w-full text-left px-4 py-2.5 text-xs font-bold text-gray-700 hover:bg-emerald-50 hover:text-[#006c35] transition-colors flex items-center gap-2.5 border-t border-gray-50"
                  >
                    <Sparkles className="w-4 h-4 text-[#006c35]" />
                    <span>{lang === "en" ? "Travel Tips" : "نصائح السفر"}</span>
                  </a>
                </div>
              )}
            </div>

            {/* 5. CONTACT US */}
            <a
              href="/contact"
              className="group flex flex-col items-center justify-center py-2 text-gray-700 hover:text-[#006c35] transition-colors relative font-bold text-xs uppercase tracking-wider"
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 group-hover:text-[#006c35] group-hover:bg-emerald-50 transition-all duration-200">
                <PhoneCall className="w-4 h-4" strokeWidth={2} />
              </div>
              <span>{lang === "en" ? "CONTACT US" : "اتصل بنا"}</span>
              <span className="absolute bottom-0 w-0 h-0.5 bg-gradient-to-r from-[#006c35] via-[#059669] to-[#34d399] group-hover:w-full transition-all duration-200" />
            </a>
          </nav>

          {/* Right Section: Search */}
          <div className="hidden sm:flex items-center space-x-6">
            {/* Search Input */}
            <div className="relative">
              <div className="flex items-center border border-gray-200 rounded-full px-3 py-1.5 focus-within:border-[#006c35] focus-within:ring-1 focus-within:ring-[#006c35] transition-all bg-gray-50/80">
                <input
                  type="text"
                  placeholder={lang === "en" ? "Search..." : "بحث..."}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && searchQuery.trim()) {
                      handleNavClick("booking");
                    }
                  }}
                  className="bg-transparent text-xs text-gray-700 outline-none w-24 sm:w-32 focus:w-44 transition-all"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (searchQuery.trim()) {
                      handleNavClick("booking");
                    }
                  }}
                  aria-label="Search"
                  className="text-gray-400 hover:text-[#006c35] transition-colors ml-1"
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Menu Button */}
          <div className="lg:hidden flex items-center space-x-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-gray-100 bg-white px-4 pt-3 pb-6 shadow-xl animate-in slide-in-from-top-4 duration-200 space-y-2">
          <button
            type="button"
            onClick={(e) => handleNavClick("home", e)}
            className="w-full text-left p-3 rounded-xl bg-gray-50 hover:bg-emerald-50 text-gray-800 font-bold text-xs uppercase flex items-center gap-3"
          >
            <HomeIcon className="w-4 h-4 text-[#006c35]" />
            <span>{lang === "en" ? "Home" : "الرئيسية"}</span>
          </button>

          <a
            href="/about"
            className="w-full text-left p-3 rounded-xl bg-gray-50 hover:bg-emerald-50 text-gray-800 font-bold text-xs uppercase flex items-center gap-3"
          >
            <Info className="w-4 h-4 text-[#006c35]" />
            <span>{lang === "en" ? "About Us" : "عن القطار"}</span>
          </a>

          <a
            href="/#booking"
            className="w-full text-left p-3 rounded-xl bg-gray-50 hover:bg-emerald-50 text-gray-800 font-bold text-xs uppercase flex items-center gap-3"
          >
            <CalendarCheck className="w-4 h-4 text-[#006c35]" />
            <span>{lang === "en" ? "Booking" : "الحجز"}</span>
          </a>

          {/* Travel submenu mobile accordion */}
          <div>
            <button
              type="button"
              onClick={() => setMobileTravelOpen(!mobileTravelOpen)}
              className="w-full text-left p-3 rounded-xl bg-gray-50 hover:bg-emerald-50 text-gray-800 font-bold text-xs uppercase flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <Compass className="w-4 h-4 text-[#006c35]" />
                <span>{lang === "en" ? "Travel" : "السفر"}</span>
              </div>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${mobileTravelOpen ? "rotate-180" : ""}`}
              />
            </button>

            {mobileTravelOpen && (
              <div className="pl-6 pt-2 space-y-1.5 border-l-2 border-[#006c35] ml-4">
                <a
                  href="/#timetable"
                  className="block w-full text-left py-2 px-3 text-xs font-semibold text-gray-700 hover:text-[#006c35]"
                >
                  {lang === "en" ? "• Timetable" : "• جدول الرحلات"}
                </a>
                <a
                  href="/guidelines"
                  className="block w-full text-left py-2 px-3 text-xs font-semibold text-gray-700 hover:text-[#006c35]"
                >
                  {lang === "en" ? "• Guidelines" : "• إرشادات السفر"}
                </a>
                <a
                  href="/travel-tips"
                  className="block w-full text-left py-2 px-3 text-xs font-semibold text-gray-700 hover:text-[#006c35]"
                >
                  {lang === "en" ? "• Travel Tips" : "• نصائح السفر"}
                </a>
              </div>
            )}
          </div>

          <a
            href="/contact"
            className="w-full text-left p-3 rounded-xl bg-gray-50 hover:bg-emerald-50 text-gray-800 font-bold text-xs uppercase flex items-center gap-3"
          >
            <PhoneCall className="w-4 h-4 text-[#006c35]" />
            <span>{lang === "en" ? "Contact Us" : "اتصل بنا"}</span>
          </a>
        </div>
      )}
    </header>
  );
}
