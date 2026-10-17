"use client";

import React from "react";
import { Phone, Mail, MapPin, Globe, Shield } from "lucide-react";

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
              {/* No icon — text-only, matching the Navbar logo. Arabic is the actual wordmark, not
                  swapped by lang; both lines gold, the same as HHR's own branding. */}
              <span className="text-lg font-black tracking-tight text-[#d4b571] block leading-tight">
                قطار الحرمين السريع
              </span>
              <span className="text-[10px] font-extrabold text-[#d4b571] tracking-[0.15em] uppercase">
                Haramain High Speed Railway
              </span>
            </div>

            <p className="text-xs text-gray-400 leading-relaxed max-w-sm">
              {lang === "en"
                ? "The official high-speed rail transportation service connecting the holy cities of Makkah and Madinah via Jeddah and King Abdullah Economic City with cutting-edge 300 km/h train technology."
                : "مشروع النقل السككي السريع الرائد الذي يربط بين مكة المكرمة والمدينة المنورة عبر جدة ومدينة الملك عبدالله الاقتصادية بأحدث قطارات السرعة العالية 300 كم/س."}
            </p>

            {/* Hotline banner */}
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1a1408]/60 border border-[#8c6d2f]/40 text-xs">
              <Phone className="w-4 h-4 text-[#d4b571]" />
              <span className="text-gray-300 font-medium">
                {lang === "en" ? "24/7 Customer Care:" : "خدمة العملاء على مدار الساعة:"}
              </span>
              <a href="tel:920004433" className="font-bold text-[#d4b571] hover:underline">
                920 004 433
              </a>
            </div>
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
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-[11px] text-gray-500 gap-4">
          <div>
            © {new Date().getFullYear()} Harmain Train. All rights reserved.
          </div>
          <div className="flex items-center gap-6">
            <a href="#" className="hover:text-gray-300">Privacy Policy</a>
            <a href="#" className="hover:text-gray-300">Terms of Carriage</a>
            <a href="#" className="hover:text-gray-300">Passenger Rights</a>
            <a href="#" className="hover:text-gray-300">Accessibility</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
