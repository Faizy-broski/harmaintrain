"use client";

import React from "react";
import { CheckCircle2, Zap, Clock, Shield, Sparkles } from "lucide-react";

interface LiveStatusStripProps {
  lang: "en" | "ar";
}

export default function LiveStatusStrip({ lang }: LiveStatusStripProps) {
  return (
    <div className="w-full bg-white border-y border-gray-200 py-3 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 divide-y md:divide-y-0 md:divide-x divide-gray-100 text-xs">
          {/* Network Status */}
          <div className="flex items-center gap-3 py-1">
            <div className="w-8 h-8 rounded-full bg-[var(--ht-gold)]/10 flex items-center justify-center text-[var(--ht-primary)] flex-shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-gray-800">
                {lang === "en" ? "Network Operational" : "الشبكة تعمل بشكل طبيعي"}
              </div>
              <div className="text-[11px] text-gray-500">
                {lang === "en" ? "100% On-Time Performance" : "التزام بالمواعيد بنسبة 100%"}
              </div>
            </div>
          </div>

          {/* Speed */}
          <div className="flex items-center gap-3 py-1 md:pl-4">
            <div className="w-8 h-8 rounded-full bg-[var(--ht-gold)]/10 flex items-center justify-center text-[var(--ht-primary)] flex-shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-gray-800">
                {lang === "en" ? "300 km/h High Speed" : "سرعة فائقة 300 كم/س"}
              </div>
              <div className="text-[11px] text-gray-500">
                {lang === "en" ? "Makkah ⇄ Madinah in 2h 20m" : "مكة ⇄ المدينة في ساعتين و20 دقيقة"}
              </div>
            </div>
          </div>

          {/* Luggage Offer */}
          <div className="flex items-center gap-3 py-1 md:pl-4">
            <div className="w-8 h-8 rounded-full bg-[var(--ht-gold)]/10 flex items-center justify-center text-[var(--ht-primary)] flex-shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-gray-800">
                {lang === "en" ? "Premium Rail Service" : "خدمات قطار رفيعة المستوى"}
              </div>
              <div className="text-[11px] text-gray-500">
                {lang === "en" ? "Business & Economy Class Available" : "درجة الأعمال والدرجة الاقتصادية متوفرة"}
              </div>
            </div>
          </div>

          {/* Airport Link */}
          <div className="flex items-center gap-3 py-1 md:pl-4">
            <div className="w-8 h-8 rounded-full bg-[var(--ht-gold)]/10 flex items-center justify-center text-[var(--ht-primary)] flex-shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-gray-800">
                {lang === "en" ? "Airport Direct Terminal" : "محطة المطار المباشرة"}
              </div>
              <div className="text-[11px] text-gray-500">
                {lang === "en" ? "54 mins to Holy Makkah" : "54 دقيقة إلى مكة المكرمة"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
