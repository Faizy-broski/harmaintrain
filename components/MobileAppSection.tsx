"use client";

import React from "react";
import { Smartphone, Bell, QrCode, CreditCard, ShieldCheck, Download, Star } from "lucide-react";

interface MobileAppSectionProps {
  lang: "en" | "ar";
}

export default function MobileAppSection({ lang }: MobileAppSectionProps) {
  return (
    <section className="py-20 bg-[#f8fafc] overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#04160d] bg-gradient-to-br from-[#04160d] via-[#061f13] to-[#04160d] rounded-3xl p-8 sm:p-14 text-white relative shadow-2xl overflow-hidden border border-emerald-500/30">
          {/* Decorative glowing circles */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#006c35]/20 rounded-full blur-3xl pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#34d399] text-xs font-bold uppercase tracking-wider">
                <Smartphone className="w-3.5 h-3.5" />
                <span>{lang === "en" ? "HHR Official App" : "تطبيق قطار الحرمين الرسمي"}</span>
              </div>

              <h2 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
                {lang === "en"
                  ? "Book, Track & Board in the Palm of Your Hand"
                  : "احجز، تتبّع واصعد للقطار بكل سهولة من هاتفك"}
              </h2>

              <p className="text-sm text-gray-300 leading-relaxed max-w-xl">
                {lang === "en"
                  ? "Download the official Haramain High Speed Railway app for iOS and Android. Store your tickets in Apple Wallet, receive live gate and platform notifications, and choose your favorite seats."
                  : "حمّل تطبيق قطار الحرمين السريع الرسمي لأجهزة آيفون وأندرويد. احفظ تذاكرك في المحفظة الإلكترونية، واستقبل تنبيهات فورية برقم الرصيف وبوابة الصعود."}
              </p>

              {/* App features grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-[#34d399]">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-medium text-gray-200">
                    {lang === "en" ? "Digital QR Boarding Pass" : "بطاقة صعود إلكترونية برمز QR"}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-[#34d399]">
                    <Bell className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-medium text-gray-200">
                    {lang === "en" ? "Live Platform & Delay Alerts" : "تنبيهات مباشرة بمواعيد الأرصفة"}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-[#34d399]">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-medium text-gray-200">
                    {lang === "en" ? "Apple Pay & Mada Checkout" : "دفع سريع عبر Apple Pay ومدى"}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-[#34d399]">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-medium text-gray-200">
                    {lang === "en" ? "Instant Booking Management" : "تعديل وإلغاء فوري للحجوزات"}
                  </span>
                </div>
              </div>

              {/* App Store Buttons */}
              <div className="pt-4 flex flex-wrap items-center gap-4">
                <a
                  href="https://apps.apple.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 bg-white text-gray-900 px-5 py-2.5 rounded-xl font-bold text-xs hover:bg-gray-100 transition-colors shadow-lg"
                >
                  <Download className="w-4 h-4 text-gray-900" />
                  <div className="text-left">
                    <div className="text-[9px] text-gray-500 uppercase font-semibold leading-none">
                      Download on the
                    </div>
                    <div className="text-xs font-bold leading-tight">Apple App Store</div>
                  </div>
                </a>

                <a
                  href="https://play.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 bg-white/10 hover:bg-white/20 border border-white/20 text-white px-5 py-2.5 rounded-xl font-bold text-xs transition-colors"
                >
                  <Download className="w-4 h-4 text-[#34d399]" />
                  <div className="text-left">
                    <div className="text-[9px] text-gray-300 uppercase font-semibold leading-none">
                      Get it on
                    </div>
                    <div className="text-xs font-bold leading-tight">Google Play</div>
                  </div>
                </a>
              </div>
            </div>

            {/* Right: Phone mockup visual */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-64 sm:w-72 bg-gray-900 rounded-[40px] p-3 shadow-2xl border-4 border-gray-700">
                {/* Screen content */}
                <div className="bg-white rounded-[32px] overflow-hidden text-gray-900 p-5 space-y-4">
                  {/* App Header */}
                  <div className="flex items-center justify-between border-b pb-3">
                    <div className="text-[11px] font-extrabold text-[#006c35]">
                      {lang === "en" ? "Haramain High Speed" : "قطار الحرمين السريع"}
                    </div>
                    <div className="text-[10px] text-gray-400">09:41 AM</div>
                  </div>

                  {/* App Ticket Card Mockup */}
                  <div className="p-4 bg-gradient-to-br from-[#006c35] via-[#059669] to-[#006c35] text-white rounded-2xl shadow">
                    <div className="text-[10px] uppercase font-bold tracking-wider opacity-80">
                      Active Ticket
                    </div>
                    <div className="flex items-center justify-between my-2">
                      <span className="text-base font-black">MAK</span>
                      <span className="text-xs opacity-70">➔ 2h 20m ➔</span>
                      <span className="text-base font-black">MAD</span>
                    </div>
                    <div className="text-xs font-bold">Talgo 350 • Train 01080</div>
                    <div className="text-[11px] opacity-90 mt-1">Platform 3 • Gate B</div>
                  </div>

                  {/* QR Card in phone */}
                  <div className="border border-dashed border-gray-300 rounded-xl p-3 text-center space-y-2">
                    <div className="w-24 h-24 bg-gray-100 rounded-lg mx-auto flex items-center justify-center">
                      <QrCode className="w-20 h-20 text-gray-800" />
                    </div>
                    <div className="text-[10px] text-gray-500 font-mono">PNR: HHR-984210</div>
                  </div>

                  <div className="text-center text-[10px] text-emerald-600 font-bold bg-emerald-50 py-1.5 rounded-lg">
                    ✓ Gate Open • Boarding Now
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
