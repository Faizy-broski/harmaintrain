"use client";

import React from "react";
import { motion } from "framer-motion";
import { Train, Clock, ChevronRight } from "lucide-react";

interface PopularRoutesProps {
  onSelectRoute: (from: string, to: string) => void;
  lang: "en" | "ar";
}

export default function PopularRoutes({ onSelectRoute, lang }: PopularRoutesProps) {
  const routes = [
    {
      from: "MAK",
      to: "MAD",
      fromName: lang === "en" ? "Makkah" : "مكة المكرمة",
      toName: lang === "en" ? "Madinah" : "المدينة المنورة",
      duration: "2h 20m",
      speed: "300 km/h",
      price: "150 SAR",
      businessPrice: "315 SAR",
      badge: lang === "en" ? "Most Popular" : "الأكثر طلباً",
      gradient: "from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-gold-soft)]",
    },
    {
      from: "KAIA",
      to: "MAK",
      fromName: lang === "en" ? "Jeddah Airport" : "مطار جدة",
      toName: lang === "en" ? "Makkah" : "مكة المكرمة",
      duration: "54m",
      speed: "Direct Express",
      price: "60 SAR",
      businessPrice: "125 SAR",
      badge: lang === "en" ? "Pilgrim Express" : "قطار المعتمرين",
      gradient: "from-[var(--ht-primary)] to-[var(--ht-primary-hover)]",
    },
    {
      from: "JED",
      to: "MAD",
      fromName: lang === "en" ? "Jeddah (Sulaimaniyah)" : "جدة (السليمانية)",
      toName: lang === "en" ? "Madinah" : "المدينة المنورة",
      duration: "1h 48m",
      speed: "High Speed",
      price: "125 SAR",
      businessPrice: "260 SAR",
      badge: lang === "en" ? "Daily Commuter" : "رحلات يومية",
      gradient: "from-[var(--ht-primary-hover)] to-[var(--ht-primary)]",
    },
    {
      from: "MAK",
      to: "KAEC",
      fromName: lang === "en" ? "Makkah" : "مكة المكرمة",
      toName: lang === "en" ? "King Abdullah City (KAEC)" : "مدينة الملك عبدالله",
      duration: "1h 05m",
      speed: "Direct",
      price: "85 SAR",
      businessPrice: "175 SAR",
      badge: lang === "en" ? "Business & Leisure" : "أعمال وسياحة",
      gradient: "from-[var(--ht-primary-hover)] via-[var(--ht-primary)] to-[var(--ht-primary-hover)]",
    },
  ];

  return (
    <section id="travel" className="py-20 bg-gray-50/80 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="flex flex-col md:flex-row md:items-end justify-between mb-12"
        >
          <div>
            <div className="text-xs font-bold text-[var(--ht-primary)] uppercase tracking-widest mb-1">
              {lang === "en" ? "HIGH SPEED NETWORK" : "شبكة القطارات السريعة"}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--ht-dark)]">
              {lang === "en" ? "Popular Train Routes" : "أبرز مسارات القطار"}
            </h2>
          </div>
          <p className="text-sm text-gray-500 max-w-md mt-2 md:mt-0">
            {lang === "en"
              ? "Travel in supreme comfort with modern high-speed trains running up to 300 km/h."
              : "سافر بأعلى مستويات الراحة عبر قطاراتنا الحديثة بسرعة تصل إلى 300 كم/س."}
          </p>
        </motion.div>

        {/* Grid of routes with staggered scroll entrance */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {routes.map((route, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              whileHover={{ y: -8, scale: 1.02 }}
              className="bg-white rounded-2xl shadow-sm hover:shadow-2xl transition-all duration-300 border border-gray-100 overflow-hidden flex flex-col group cursor-pointer"
            >
              {/* Card top banner */}
              <div className={`p-4 bg-gradient-to-r ${route.gradient} text-white relative`}>
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-white/20 backdrop-blur-md px-2.5 py-0.5 rounded-full mb-2">
                  {route.badge}
                </span>
                <div className="flex items-center justify-between">
                  <div className="text-base font-extrabold">{route.fromName}</div>
                  <Train className="w-5 h-5 text-white/80 group-hover:translate-x-1.5 transition-transform duration-300" />
                  <div className="text-base font-extrabold">{route.toName}</div>
                </div>
              </div>

              {/* Card content */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2.5 text-xs text-gray-600">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-gray-500">
                      <Clock className="w-3.5 h-3.5 text-[var(--ht-primary)]" /> Duration
                    </span>
                    <strong className="text-gray-900">{route.duration}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Economy from</span>
                    <strong className="text-gray-900 font-extrabold">{route.price}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Business from</span>
                    <strong className="text-[var(--ht-primary)] font-extrabold">{route.businessPrice}</strong>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onSelectRoute(route.from, route.to);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="w-full py-2.5 rounded-xl border border-[var(--ht-primary)] text-[var(--ht-primary)] font-bold text-xs hover:bg-gradient-to-r hover:from-[var(--ht-primary)] hover:to-[var(--ht-primary-hover)] hover:text-white transition-all flex items-center justify-center gap-1 group-hover:shadow-md"
                >
                  <span>{lang === "en" ? "Book This Route" : "احجز هذا المسار"}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
