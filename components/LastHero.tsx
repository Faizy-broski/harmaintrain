"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Train, Sparkles, Clock } from "lucide-react";

interface LastHeroProps {
  onBookNow: () => void;
  onViewTimetable: () => void;
  lang: "en" | "ar";
}

export default function LastHero({ onBookNow, onViewTimetable, lang }: LastHeroProps) {
  return (
    <section className="relative w-full overflow-hidden bg-[#141619] py-24 sm:py-32">
      {/* High-Resolution Evening Terminal Background Image */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/images/hhr-terminal-evening.jpg"
          alt="Haramain High Speed Train at Illuminated Station"
          fill
          priority
          className="object-cover object-center"
        />
        {/* Balanced cinematic gradient overlays */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/55 to-black/75" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#141619] to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#212529] to-transparent" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-white space-y-8"
      >
        {/* Top gold badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#006c35] via-[#059669] to-[#006c35] text-white text-xs font-extrabold uppercase tracking-widest shadow-md">
          <Sparkles className="w-3.5 h-3.5 text-[#34d399]" />
          <span>
            {lang === "en" ? "Fastest Journey in the Kingdom" : "الرحلة الأسرع في المملكة"}
          </span>
        </div>

        {/* Main Headline (Pure solid white for 100% crisp visibility) */}
        <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight max-w-4xl mx-auto text-white drop-shadow-md">
          {lang === "en"
            ? "Ready to Experience the Speed and Luxury of Saudi Arabia?"
            : "جاهز لخوض تجربة السفر الأسرع والأفخم في المملكة؟"}
        </h2>

        {/* Subtitle */}
        <p className="text-base sm:text-xl text-gray-100 max-w-2xl mx-auto leading-relaxed font-medium">
          {lang === "en"
            ? "Connect between Makkah, Madinah, Jeddah and KAEC at 300 km/h. Enjoy premium comfort, spacious seating, and world-class rail service."
            : "تنقّل بين مكة والمدينة وجدة ومدينة الملك عبدالله بسرعة 300 كم/ساعة. واستمتع بأقصى درجات الراحة والمقاعد الفسيحة والخدمات الراقية."}
        </p>

        {/* Dual Call to Action Buttons */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto">
          {/* Primary CTA */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.98 }}
            onClick={onBookNow}
            className="w-full sm:w-auto px-8 py-4 rounded-xl bg-gradient-to-r from-[#006c35] via-[#059669] to-[#006c35] hover:from-[#005429] hover:to-[#005429] text-white font-extrabold text-sm sm:text-base tracking-wide shadow-[0_10px_30px_rgba(0,108,53,0.5)] transition-all flex items-center justify-center gap-2"
          >
            <Train className="w-5 h-5 text-white" />
            <span className="text-white font-extrabold">{lang === "en" ? "Book Your Seat Now" : "احجز تذكرتك الآن"}</span>
          </motion.button>

          {/* Secondary CTA */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.98 }}
            onClick={onViewTimetable}
            className="w-full sm:w-auto px-8 py-4 rounded-xl bg-white/20 hover:bg-white/30 border-2 border-white/50 text-white font-extrabold text-sm sm:text-base tracking-wide backdrop-blur-md transition-all flex items-center justify-center gap-2 shadow-md"
          >
            <Clock className="w-5 h-5 text-white" />
            <span className="text-white font-extrabold">{lang === "en" ? "Check Timetable" : "عرض جدول الرحلات"}</span>
          </motion.button>
        </div>

        {/* Stats Row */}
        <div className="pt-12 grid grid-cols-2 md:grid-cols-4 gap-6 border-t border-white/20 max-w-4xl mx-auto">
          <div className="space-y-1">
            <div className="text-2xl sm:text-3xl font-black text-[#34d399]">300 km/h</div>
            <div className="text-xs text-gray-200 font-semibold">
              {lang === "en" ? "Operating Speed" : "السرعة التشغيلية"}
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-2xl sm:text-3xl font-black text-[#34d399]">450 km</div>
            <div className="text-xs text-gray-200 font-semibold">
              {lang === "en" ? "Electrified Rail Network" : "طول شبكة السكك الحديدية"}
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-2xl sm:text-3xl font-black text-[#34d399]">5 Stations</div>
            <div className="text-xs text-gray-200 font-semibold">
              {lang === "en" ? "Modern Terminals" : "محطات عالمية أيقونية"}
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-2xl sm:text-3xl font-black text-[#34d399]">2h 20m</div>
            <div className="text-xs text-gray-200 font-semibold">
              {lang === "en" ? "Makkah ⇄ Madinah" : "بين مكة والمدينة"}
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
