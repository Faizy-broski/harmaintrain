"use client";

import React, { useState } from "react";
import { Phone, User, Globe, ChevronDown, Check } from "lucide-react";

import Link from "next/link";
import { useRouter } from "next/navigation";

interface TopBarProps {
  onSelectTab?: (tab: "book" | "timetable" | "manage") => void;
  lang: "en" | "ar";
  onToggleLang: () => void;
}

export default function TopBar({ onSelectTab, lang, onToggleLang }: TopBarProps) {
  const router = useRouter();
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <div className="w-full bg-gradient-to-r from-[#8c6d2f] via-[#b8923e] to-[#8c6d2f] text-white text-xs font-medium tracking-wide border-b border-[#d4b571]/30 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between">
        {/* Left side: Hotline & Live announcement */}
        <div className="flex items-center space-x-6">
          <a
            href="tel:920004433"
            className="flex items-center gap-1.5 hover:text-[#fbf7ee] transition-colors py-1"
          >
            <Phone className="w-3.5 h-3.5 text-[#fbf7ee]" />
            <span className="font-semibold tracking-wider">920 004 433</span>
          </a>
          <span className="hidden sm:inline-block text-white/40">|</span>
          <span className="hidden md:inline-block text-white/90 text-[11px]">
            {lang === "en"
              ? "Official High Speed Rail Portal • Kingdom of Saudi Arabia"
              : "البوابة الرسمية لقطار الحرمين السريع • المملكة العربية السعودية"}
          </span>
        </div>

        {/* Right side navigation links */}
        <div className="flex items-center space-x-3 sm:space-x-5">
          <Link
            href="/my-booking"
            onClick={(e) => {
              if (onSelectTab) {
                e.preventDefault();
                onSelectTab("manage");
              }
            }}
            className="hidden sm:inline-block hover:text-[#fbf7ee] uppercase text-[11px] tracking-wider transition-colors"
          >
            {lang === "en" ? "MANAGE MY BOOKINGS" : "إدارة حجوزاتي"}
          </Link>
          <span className="hidden sm:inline-block text-white/40">•</span>
          <Link
            href="/#timetable"
            onClick={(e) => {
              if (onSelectTab) {
                e.preventDefault();
                onSelectTab("timetable");
              }
            }}
            className="hidden sm:inline-block hover:text-[#fbf7ee] uppercase text-[11px] tracking-wider transition-colors"
          >
            {lang === "en" ? "TIMETABLE" : "جدول الرحلات"}
          </Link>
          <span className="hidden sm:inline-block text-white/40">•</span>
          <Link
            href="/contact"
            className="hover:text-[#fbf7ee] uppercase text-[11px] tracking-wider transition-colors"
          >
            {lang === "en" ? "CONTACT US" : "اتصل بنا"}
          </Link>
          <span className="text-white/40">•</span>

          {/* Language Switcher */}
          <button
            onClick={onToggleLang}
            className="flex items-center gap-1 font-semibold hover:text-[#fbf7ee] transition-colors px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 border border-white/10"
            title="Toggle Language"
          >
            <Globe className="w-3 h-3 text-[#fbf7ee]" />
            <span className="text-[11px]">{lang === "en" ? "العربية" : "English"}</span>
          </button>

          {/* User profile dropdown */}
          <div className="relative">
            <button
              onClick={() => setProfileOpen(!profileOpen)}
              className="flex items-center gap-1 hover:text-[#fbf7ee] transition-colors p-1"
              aria-label="User Account"
            >
              <div className="w-5 h-5 rounded-full border border-white/60 flex items-center justify-center bg-white/10">
                <User className="w-3 h-3 text-white" />
              </div>
              <ChevronDown className="w-3 h-3 text-white/70" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white text-gray-800 rounded-md shadow-xl border border-gray-100 py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                {/* <div className="px-3 py-2 border-b border-gray-100 text-[11px] text-gray-500 font-semibold">
                  {lang === "en" ? "HHR Traveler Account" : "حساب المسافر"}
                </div> */}
                <button
                  onClick={() => {
                    if (onSelectTab) {
                      onSelectTab("manage");
                    } else {
                      router.push("/my-booking");
                    }
                    setProfileOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-emerald-50 hover:text-[#006c35] transition-colors font-medium"
                >
                  {lang === "en" ? "My Bookings & Tickets" : "حجوزاتي وتذاكري"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
