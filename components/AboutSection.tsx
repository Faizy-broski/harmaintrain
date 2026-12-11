"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Train,
  Zap,
  Crown,
  Users,
  Coffee,
  ShieldCheck,
  Compass,
  Building2,
  Award,
  Sparkles,
} from "lucide-react";

interface AboutSectionProps {
  lang: "en" | "ar";
}

export default function AboutSection({ lang }: AboutSectionProps) {
  const trainStats = [
    {
      icon: Zap,
      number: "300 km/h",
      label: lang === "en" ? "Operational Speed" : "السرعة التشغيلية",
      desc: lang === "en" ? "Electric High-Speed Rail" : "قطار كهربائي فائق السرعة",
    },
    {
      icon: Compass,
      number: "450 km",
      label: lang === "en" ? "Total Route Length" : "طول المسار الإجمالي",
      desc: lang === "en" ? "Linking Two Holy Mosques" : "يربط بين الحرمين الشريفين",
    },
    {
      icon: Users,
      number: "417 Seats",
      label: lang === "en" ? "Capacity Per Train" : "السعة لكل قطار",
      desc: lang === "en" ? "113 Business • 304 Economy" : "113 أعمال • 304 اقتصادية",
    },
    {
      icon: Coffee,
      number: "Coach 5",
      label: lang === "en" ? "Dining Car & Cafeteria" : "عربة الطعام والمقهى",
      desc: lang === "en" ? "Fresh Meals & Refreshments" : "وجبات ومشروبات طوال الرحلة",
    },
  ];

  const distances = [
    { station: lang === "en" ? "Makkah Al-Mukarramah" : "مكة المكرمة", km: "0 km", badge: "Origin" },
    { station: lang === "en" ? "Jeddah (Sulaimaniyah)" : "جدة (السليمانية)", km: "77 km", badge: "+77 km" },
    { station: lang === "en" ? "King Abdulaziz Airport (KAIA)" : "مطار الملك عبدالعزيز", km: "94 km", badge: "+17 km" },
    { station: lang === "en" ? "King Abdullah City (KAEC)" : "مدينة الملك عبدالله", km: "194 km", badge: "+100 km" },
    { station: lang === "en" ? "Madinah Al-Munawwarah" : "المدينة المنورة", km: "450 km", badge: "+256 km" },
  ];

  return (
    <section id="about" className="py-24 bg-white relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Badge */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50 text-[var(--ht-primary)] text-xs font-bold uppercase tracking-widest mb-3 border border-emerald-200">
            <Award className="w-3.5 h-3.5 text-[var(--ht-primary)]" />
            <span>{lang === "en" ? "About the Haramain High Speed Railway" : "عن قطار الحرمين السريع"}</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-[var(--ht-dark)] tracking-tight leading-tight">
            {lang === "en"
              ? "A Landmark Leap in Saudi Arabia's High-Speed Transit"
              : "نقلة نوعية حضارية في خدمات النقل بالمملكة العربية السعودية"}
          </h2>
          <p className="text-sm sm:text-base text-gray-600 mt-4 leading-relaxed">
            {lang === "en"
              ? "Harmain High Speed Railway represents a major milestone in Saudi Arabia's infrastructure under Vision 2030, connecting Makkah and Madinah via Jeddah and KAEC with zero-emission electric bullet trains."
              : "يمثل قطار الحرمين السريع خطوة استراتيجية في تطوير خدمات النقل بالمملكة، حيث يربط بين الحرمين الشريفين عبر جدة ومدينة الملك عبدالله الاقتصادية بسرعة 300 كم/س."}
          </p>
        </motion.div>

        {/* Feature Overview Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center mb-16">
          {/* Image visual */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 relative h-80 sm:h-[420px] rounded-3xl overflow-hidden shadow-2xl border border-gray-200"
          >
            <Image
              src="/images/saudi_bullet_train.jpg"
              alt="Harmain High Speed Train"
              fill
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-8 text-white">
              <span className="text-xs font-bold text-[var(--ht-gold-soft)] uppercase tracking-widest">
                Electric Bullet Fleet • 300 km/h
              </span>
              <h3 className="text-xl sm:text-2xl font-black mt-1">
                {lang === "en" ? "Spanish Talgo 350 High-Speed Technology" : "أسطول قطارات تالغو 350 الفاخرة"}
              </h3>
            </div>
          </motion.div>

          {/* Text Description & Key Train Capacity */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="space-y-4 text-xs sm:text-sm text-gray-600 leading-relaxed">
              <p>
                {lang === "en"
                  ? "Haramain High-Speed Railway (HHR) provides a safe, convenient, and fast travel experience along a 450 km electrified railway line. Linking the Two Holy Mosques through Jeddah Central, King Abdulaziz International Airport (Terminal 1), and King Abdullah Economic City."
                  : "يوفر قطار الحرمين السريع وسيلة نقل آمنة ومريحة وفائقة السرعة يمتد مسارها الكهربائي لـ 450 كم، ليربط بين مكة المكرمة والمدينة المنورة عبر جدة ومطار الملك عبدالعزيز الدولي ومدينة الملك عبدالله الاقتصادية."}
              </p>
              <p>
                {lang === "en"
                  ? "Operating at 300 km/h, each high-speed train features 417 ergonomic seats — including 113 Business Class seats and 304 Economy Class seats — along with a dedicated dining cafeteria on Coach 5."
                  : "يعمل القطار بسرعة تشغيلية تصل إلى 300 كم/س، ويتسع لـ 417 مسافراً (113 مقعداً لدرجة الأعمال و304 مقاعد للدرجة الاقتصادية)، إضافة إلى مقهى وعربة طعام مجهزة في العربة رقم 5."}
              </p>
            </div>

            {/* Capacity breakdown pills */}
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--ht-primary)]">
                  <Crown className="w-4 h-4 text-[var(--ht-primary)]" />
                  <span>{lang === "en" ? "Business Class" : "درجة الأعمال"}</span>
                </div>
                <div className="text-xl font-black text-gray-900 mt-1">113 Seats</div>
                <div className="text-[11px] text-gray-500">2+1 VIP Layout</div>
              </div>

              <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200">
                <div className="flex items-center gap-2 text-xs font-extrabold text-gray-900">
                  <Users className="w-4 h-4 text-gray-700" />
                  <span>{lang === "en" ? "Economy Class" : "الدرجة الاقتصادية"}</span>
                </div>
                <div className="text-xl font-black text-gray-900 mt-1">304 Seats</div>
                <div className="text-[11px] text-gray-500">2+2 Ergonomic Seating</div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* 4 Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-16">
          {trainStats.map((st, i) => {
            const Icon = st.icon;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="p-6 rounded-2xl bg-gray-50/80 border border-gray-200/80 hover:bg-white hover:shadow-xl transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[var(--ht-primary)] flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="text-2xl font-black text-gray-900">{st.number}</div>
                <div className="text-xs font-bold text-gray-800 mt-0.5">{st.label}</div>
                <div className="text-[11px] text-gray-500 mt-1">{st.desc}</div>
              </motion.div>
            );
          })}
        </div>

        {/* Inter-Station Distance Breakdown Box */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="bg-[var(--ht-dark)] bg-gradient-to-br from-[var(--ht-dark)] via-[var(--ht-dark)] to-[var(--ht-dark)] rounded-3xl p-8 sm:p-12 text-white shadow-2xl border border-emerald-500/30"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-emerald-900/40">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[var(--ht-gold-soft)]">
                Route Metrics
              </span>
              <h3 className="text-2xl font-extrabold text-white mt-1">
                {lang === "en" ? "Distance Between Stations (Km)" : "المسافات الفاصلة بين المحطات (كم)"}
              </h3>
            </div>
            <div className="text-xs text-[var(--ht-gold-soft)] font-bold bg-emerald-950/80 px-4 py-1.5 rounded-full border border-emerald-500/30 shadow-inner">
              450 km Total Corridor
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-8">
            {distances.map((d, index) => (
              <div
                key={index}
                className="p-4.5 rounded-2xl bg-[var(--ht-dark)] border border-emerald-500/30 hover:border-emerald-400/60 transition-colors flex flex-col justify-between shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-semibold text-emerald-300">Stop 0{index + 1}</span>
                    <span className="text-[var(--ht-gold-soft)] font-bold bg-emerald-900/70 border border-emerald-500/30 px-2 py-0.5 rounded-full text-[10px]">{d.badge}</span>
                  </div>
                  <div className="text-sm font-extrabold text-white leading-snug">{d.station}</div>
                </div>

                <div className="mt-4 pt-3 border-t border-emerald-800/50 flex items-baseline justify-between">
                  <span className="text-xs text-emerald-200 font-medium">Cum. Distance</span>
                  <span className="text-lg font-black text-white">{d.km}</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
