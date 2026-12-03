"use client";

import React from "react";
import { BRAND, DISCLAIMER, DISCLAIMER_SHORT, TAGLINE } from "@/lib/brand";

interface FooterProps {
  lang: "en" | "ar";
}

export default function Footer({ lang }: FooterProps) {
  return (
    <footer id="about" className="bg-[#1a140a] text-white pt-16 pb-12 border-t-4 border-[#b8923e]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-[#8c6d2f]/40">
          {/* Col 1: Brand & Overview */}
          <div className="lg:col-span-2 space-y-4">
            <div>
              <span className="text-lg font-black tracking-tight text-[#d4b571] block leading-tight">{BRAND}</span>
              <span className="text-[10px] font-extrabold text-[#d4b571] tracking-[0.15em] uppercase">{TAGLINE[lang]}</span>
            </div>

            <p className="text-xs text-gray-300 leading-relaxed max-w-md">{DISCLAIMER[lang]}</p>
          </div>

          {/* Col 2: Quick Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#d4b571]">
              {lang === "en" ? "Travel & Info" : "معلومات السفر"}
            </h4>
            <ul className="space-y-2 text-xs text-gray-400">
              <li>
                <a href="/about" className="hover:text-white transition-colors">
                  {lang === "en" ? "About Us" : "عن القطار"}
                </a>
              </li>
              <li>
                <a href="/guidelines" className="hover:text-white transition-colors">
                  {lang === "en" ? "Passenger Guidelines" : "إرشادات السفر"}
                </a>
              </li>
              <li>
                <a href="/travel-tips" className="hover:text-white transition-colors">
                  {lang === "en" ? "Pro Travel Tips" : "نصائح السفر"}
                </a>
              </li>
              <li>
                <a href="/contact" className="hover:text-white transition-colors">
                  {lang === "en" ? "Contact Us" : "اتصل بنا"}
                </a>
              </li>
            </ul>
          </div>

          {/* Col 3: Stations */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#d4b571]">
              {lang === "en" ? "Stations" : "المحطات"}
            </h4>
            <ul className="space-y-2 text-xs text-gray-400">
              <li>
                <a href="/#stations" className="hover:text-white transition-colors">
                  {lang === "en" ? "Makkah Station" : "محطة مكة المكرمة"}
                </a>
              </li>
              <li>
                <a href="/#stations" className="hover:text-white transition-colors">
                  {lang === "en" ? "Madinah Station" : "محطة المدينة المنورة"}
                </a>
              </li>
              <li>
                <a href="/#stations" className="hover:text-white transition-colors">
                  {lang === "en" ? "Jeddah Al-Sulaimaniyah" : "جدة السليمانية"}
                </a>
              </li>
              <li>
                <a href="/#stations" className="hover:text-white transition-colors">
                  {lang === "en" ? "King Abdulaziz Airport (KAIA)" : "مطار الملك عبدالعزيز"}
                </a>
              </li>
              <li>
                <a href="/#stations" className="hover:text-white transition-colors">
                  {lang === "en" ? "King Abdullah City (KAEC)" : "مدينة الملك عبدالله"}
                </a>
              </li>
            </ul>
          </div>

       
        </div>

        {/* Bottom bar */}
        <div className="pt-8 text-[11px] text-gray-500 space-y-1">
          <div>© {new Date().getFullYear()} {BRAND}. All rights reserved.</div>
          <div>{DISCLAIMER_SHORT[lang]}</div>
        </div>
      </div>
    </footer>
  );
}
