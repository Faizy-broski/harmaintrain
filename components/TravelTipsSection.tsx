"use client";

import React, { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Calendar,
  Building2,
  Train,
  CheckCircle2,
  Clock,
  Luggage,
  Smile,
  ShieldCheck,
  Tag,
  Coffee,
  Accessibility,
  Tv,
  Users,
  Compass,
} from "lucide-react";

interface TravelTipsSectionProps {
  lang: "en" | "ar";
}

export default function TravelTipsSection({ lang }: TravelTipsSectionProps) {
  const [activeStage, setActiveStage] = useState<"before" | "station" | "onboard">("before");

  const stages = [
    {
      id: "before",
      label: lang === "en" ? "1. Before Your Trip" : "1. قبل انطلاق الرحلة",
      subtitle: lang === "en" ? "Planning & Preparation" : "التخطيط والتحضير",
      icon: Calendar,
    },
    {
      id: "station",
      label: lang === "en" ? "2. At the Station" : "2. في المحطة",
      subtitle: lang === "en" ? "Concourse & Boarding" : "الوصول والصالة",
      icon: Building2,
    },
    {
      id: "onboard",
      label: lang === "en" ? "3. Onboard the Train" : "3. على متن القطار",
      subtitle: lang === "en" ? "Comfort & High-Speed Travel" : "الراحة على 300 كم/س",
      icon: Train,
    },
  ];

  return (
    <section id="travel-tips" className="py-20 bg-white relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-14"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50 text-[var(--ht-primary)] text-xs font-bold uppercase tracking-widest mb-3 border border-emerald-200">
            <Compass className="w-3.5 h-3.5 text-[var(--ht-primary)]" />
            <span>{lang === "en" ? "Passenger Advice & Tips" : "نصائح وإرشادات المسافر"}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[var(--ht-dark)] tracking-tight">
            {lang === "en" ? "Pro Travel Tips for a Seamless High-Speed Journey" : "نصائح ذكية لرحلة سريعة ومريحة للغاية"}
          </h2>
          <p className="text-sm text-gray-500 mt-3 leading-relaxed">
            {lang === "en"
              ? "Maximize your comfort from ticket booking to arrival. Essential recommendations for before departure, at station concourses, and onboard the train."
              : "استمتع بأقصى درجات الراحة من لحظة الحجز وحتى الوصول إلى وجهتك مع إرشاداتنا لجميع مراحل السفر."}
          </p>

          {/* Timeline Stage Switcher Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
            {stages.map((st) => {
              const Icon = st.icon;
              const isActive = activeStage === st.id;

              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setActiveStage(st.id as any)}
                  className={`flex items-center gap-3 px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-bold transition-all duration-200 border ${
                    isActive
                      ? "bg-[var(--ht-primary)] border-[var(--ht-primary)] text-white shadow-xl scale-105"
                      : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-emerald-50/60 hover:text-[var(--ht-primary)]"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-[var(--ht-primary)]"}`} />
                  <div className="text-left">
                    <div className="leading-tight">{st.label}</div>
                    <div className={`text-[10px] font-normal ${isActive ? "text-white/80" : "text-gray-400"}`}>
                      {st.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Dynamic Timeline Content Card */}
        <div className="bg-gradient-to-br from-gray-50 via-white to-emerald-50/20 rounded-3xl border border-gray-200 shadow-xl overflow-hidden p-6 sm:p-10">
          <AnimatePresence mode="wait">
            {/* ========================================================================= */}
            {/* STAGE 1: BEFORE YOUR TRIP */}
            {/* ========================================================================= */}
            {activeStage === "before" && (
              <motion.div
                key="before"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4 }}
                className="space-y-8"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-200">
                  <div>
                    <span className="text-xs uppercase font-extrabold text-[var(--ht-primary)] tracking-widest">
                      Stage 01
                    </span>
                    <h3 className="text-2xl font-extrabold text-gray-900 mt-0.5">
                      {lang === "en" ? "Before Your Trip — Smart Planning" : "قبل انطلاق الرحلة — التخطيط والتحضير الذكي"}
                    </h3>
                  </div>
                  <div className="text-xs text-[var(--ht-primary)] bg-emerald-50 px-3.5 py-1.5 rounded-full font-bold border border-emerald-200">
                    {lang === "en" ? "Pack Early & Print Tickets" : "جهّز أمتعتك وتأكد من تذكرتك"}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Tip 1 */}
                  <div className="p-5 rounded-2xl bg-white border border-gray-200/80 shadow-sm space-y-2 hover:border-[var(--ht-primary)] transition-colors">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
                      <Sparkles className="w-4 h-4 text-[var(--ht-primary)]" />
                      <span>{lang === "en" ? "Choose Business or Economy" : "اختر درجة السفر المناسبة"}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Compare seating preferences early. Business Class is ideal for long journeys if you plan to relax in quiet luxury, enjoy complimentary coffee, or finish work."
                        : "قارن مزايا الدرجات مبكراً. تعد درجة الأعمال الخيار الأمثل للرحلات الطويلة للسترخاء وإنجاز الأعمال بأريحية."}
                    </p>
                  </div>

                  {/* Tip 2 */}
                  <div className="p-5 rounded-2xl bg-white border border-gray-200/80 shadow-sm space-y-2 hover:border-[var(--ht-primary)] transition-colors">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
                      <ShieldCheck className="w-4 h-4 text-[var(--ht-primary)]" />
                      <span>{lang === "en" ? "Verify Tickets & Identification" : "تأكيد التذاكر والوثائق"}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Save your digital QR ticket or print it in advance. Ensure all details are correct and pack your National ID, Iqama, or Passport before leaving home."
                        : "احتفظ بالتذكرة الإلكترونية أو اطباعها مسبقاً، وتأكد من صحة البيانات وصلاحية الهوية الوطنية أو الإقامة أو الجواز."}
                    </p>
                  </div>

                  {/* Tip 3 */}
                  <div className="p-5 rounded-2xl bg-white border border-gray-200/80 shadow-sm space-y-2 hover:border-[var(--ht-primary)] transition-colors">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
                      <Luggage className="w-4 h-4 text-[var(--ht-primary)]" />
                      <span>{lang === "en" ? "Pack Smart & Tag Luggage" : "الحزم الذكي وبطاقات التعريف"}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Avoid carrying unnecessary luggage weight. Tag every bag with your name and mobile number to prevent loss and ensure easy identification."
                        : "تجنّب الأوزان الزائدة غير الضرورية. ولا تنس وضع بطاقة تعريفية تحتوي اسمك ورقم هاتفك على كل حقيبة لتسهيل التعرف عليها."}
                    </p>
                  </div>

                  {/* Tip 4 */}
                  <div className="p-5 rounded-2xl bg-white border border-gray-200/80 shadow-sm space-y-2 hover:border-[var(--ht-primary)] transition-colors">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
                      <Clock className="w-4 h-4 text-[var(--ht-primary)]" />
                      <span>{lang === "en" ? "Arrive at Station Early" : "الوصول المبكر للمحطة"}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Plan to arrive 45–60 minutes before departure. Early arrival grants peace of mind and lets you enjoy station cafes and business lounges."
                        : "احرص على الوصول قبل 45–60 دقيقة من الانطلاق لتستمتع بـخدمات الصالات والمقاهي دون أي استعجال."}
                    </p>
                  </div>

                  {/* Tip 5 */}
                  <div className="p-5 rounded-2xl bg-white border border-gray-200/80 shadow-sm space-y-2 hover:border-[var(--ht-primary)] transition-colors">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
                      <Smile className="w-4 h-4 text-[var(--ht-primary)]" />
                      <span>{lang === "en" ? "Traveling with Children" : "السفر برفقة الأطفال"}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Bring quiet games, coloring books, or tablets with headphones to keep young travelers happily entertained throughout the journey."
                        : "أحضر ألعاباً هادئة أو كتب تلوين أو أجهزة ترفيهية مع سماعات لإبقاء الأطفال مستمتعين طوال الرحلة."}
                    </p>
                  </div>

                  {/* Tip 6 */}
                  <div className="p-5 rounded-2xl bg-white border border-gray-200/80 shadow-sm space-y-2 hover:border-[var(--ht-primary)] transition-colors">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
                      <Tag className="w-4 h-4 text-[var(--ht-primary)]" />
                      <span>{lang === "en" ? "Check Suitcase Dimensions" : "التحقق من أبعاد الحقائب"}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Ensure suitcases meet the max 65×55×35 cm limit. Place heavy luggage in the dedicated end-of-carriage stacks upon boarding."
                        : "تأكد من مطابقة الحقيبة للحد المسموح (65×55×35 سم)، وضع الحقائب الكبيرة في المكان المخصص بنهاية العربة."}
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ========================================================================= */}
            {/* STAGE 2: AT THE STATION */}
            {/* ========================================================================= */}
            {activeStage === "station" && (
              <motion.div
                key="station"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4 }}
                className="space-y-8"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-200">
                  <div>
                    <span className="text-xs uppercase font-extrabold text-[var(--ht-primary)] tracking-widest">
                      Stage 02
                    </span>
                    <h3 className="text-2xl font-extrabold text-gray-900 mt-0.5">
                      {lang === "en" ? "At the Station — Concourse & Gate Entry" : "في المحطة — إجراءات الصالة والصعود"}
                    </h3>
                  </div>
                  <div className="text-xs text-[var(--ht-primary)] bg-emerald-50 px-3.5 py-1.5 rounded-full font-bold border border-emerald-200">
                    {lang === "en" ? "Boarding Gates Close 10 Mins Before Departure" : "إغلاق البوابات قبل 10 دقائق من الانطلاق"}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Station Tip 1 */}
                  <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[var(--ht-primary)] flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <h4 className="text-base font-extrabold text-gray-900">
                      {lang === "en" ? "Verify Gate & Train Number" : "تأكد من رقم القطار والبوابة"}
                    </h4>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Check digital departure screens inside the concourse to verify your train number, platform, and boarding gate."
                        : "شاهد شاشات العرض داخل الصالة للتأكد من رقم القطار، الرصيف، وبوابة الصعود المحددة."}
                    </p>
                  </div>

                  {/* Station Tip 2 */}
                  <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[var(--ht-primary)] flex items-center justify-center">
                      <Coffee className="w-5 h-5" />
                    </div>
                    <h4 className="text-base font-extrabold text-gray-900">
                      {lang === "en" ? "Station Cafeterias & Dining" : "المقاهي وعربة الضيافة"}
                    </h4>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Enjoy station cafeterias or carry light snacks. Remember that fresh food and beverages are also served onboard throughout the journey."
                        : "استمتع بمقاهي المحطة أو احمل وجبات خفيفة، علماً بأن عربة الطعام تقدم وجبات ومشروبات طوال الرحلة."}
                    </p>
                  </div>

                  {/* Station Tip 3 */}
                  <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                      <Accessibility className="w-5 h-5" />
                    </div>
                    <h4 className="text-base font-extrabold text-gray-900">
                      {lang === "en" ? "Wheelchair & Special Assistance" : "خدمات ومساعدة الكراسي المتحركة"}
                    </h4>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Bring your Disability ID for priority access. Wheelchair assistance and dedicated station attendants are ready at every terminal."
                        : "أحضر بطاقة الإعاقة للاستفادة من الأولوية. وتتوفر خدمة الكراسي المتحركة والمساعدة في جميع المحطات."}
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ========================================================================= */}
            {/* STAGE 3: ONBOARD THE TRAIN */}
            {/* ========================================================================= */}
            {activeStage === "onboard" && (
              <motion.div
                key="onboard"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4 }}
                className="space-y-8"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-200">
                  <div>
                    <span className="text-xs uppercase font-extrabold text-[var(--ht-primary)] tracking-widest">
                      Stage 03
                    </span>
                    <h3 className="text-2xl font-extrabold text-gray-900 mt-0.5">
                      {lang === "en" ? "Onboard the High-Speed Train" : "على متن القطار السريع"}
                    </h3>
                  </div>
                  <div className="text-xs text-emerald-800 bg-emerald-50 px-3.5 py-1.5 rounded-full font-bold border border-emerald-200">
                    {lang === "en" ? "300 km/h Premium Comfort" : "راحة وأمان على سرعة 300 كم/س"}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* Onboard Tip 1 */}
                  <div className="p-5 rounded-2xl bg-white border border-gray-200 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
                      <Clock className="w-4 h-4 text-[var(--ht-primary)]" />
                      <span>{lang === "en" ? "Prompt Boarding" : "الصعود السريع للمنصة"}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Proceed to the platform as soon as boarding is announced. Boarding windows are short and precisely timed for on-time train departure."
                        : "توجّه للرصيف فور الإعلان عن الصعود، ففترات التوقف محددة بدقة لضمان دقة مواعيد القطار."}
                    </p>
                  </div>

                  {/* Onboard Tip 2 */}
                  <div className="p-5 rounded-2xl bg-white border border-gray-200 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
                      <Train className="w-4 h-4 text-[var(--ht-primary)]" />
                      <span>{lang === "en" ? "Locate Coach & Seat" : "الجلوس في المقعد المخصص"}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Check coach and seat numbers printed on your ticket. Train stewards are available throughout the train to guide you to your exact seat."
                        : "تأكد من رقم العربة والمقعد الموضحيْن على التذكرة، ولا تتردد في الاستعانة بمضيفي القطار لإرشادك."}
                    </p>
                  </div>

                  {/* Onboard Tip 3 */}
                  <div className="p-5 rounded-2xl bg-white border border-gray-200 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
                      <Users className="w-4 h-4 text-[var(--ht-primary)]" />
                      <span>{lang === "en" ? "Supervise Children" : "مراقبة وإرشاد الأطفال"}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Supervise young children at all times. Avoid letting them run in corridors or make loud noises to maintain a quiet, comfortable journey for all."
                        : "احرص على مراقبة الأطفال طوال الرحلة وتجنب ركضهم في الممرات لضمان الهدوء والراحة لجميع المسافرين."}
                    </p>
                  </div>

                  {/* Onboard Tip 4 */}
                  <div className="p-5 rounded-2xl bg-white border border-gray-200 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
                      <Tv className="w-4 h-4 text-[var(--ht-primary)]" />
                      <span>{lang === "en" ? "Monitor Route Screens" : "متابعة شاشات الرحلة"}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Keep an eye on overhead digital screens displaying real-time speed, upcoming station, and arrival times so you can prepare before your stop."
                        : "تابع الشاشات المعلقة لمراقبة السرعة المحطة القادمة وموعد الوصول لتكون مستعداً للنزل في وجهتك."}
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
