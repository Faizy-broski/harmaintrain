"use client";

import React, { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  Luggage,
  ShieldAlert,
  Ticket,
  CheckCircle2,
  Clock,
  Ban,
  UserCheck,
  AlertTriangle,
  Sparkles,
  CreditCard,
  RefreshCw,
  XCircle,
  HelpCircle,
} from "lucide-react";

interface GuidelinesSectionProps {
  lang: "en" | "ar";
}

export default function GuidelinesSection({ lang }: GuidelinesSectionProps) {
  const [activeCategory, setActiveCategory] = useState<"terms" | "baggage" | "restrictions" | "tickets">("terms");

  const categories = [
    {
      id: "terms",
      label: lang === "en" ? "General Terms" : "الشروط العامة",
      icon: FileText,
      badge: lang === "en" ? "Travel Rules" : "قواعد السفر",
    },
    {
      id: "baggage",
      label: lang === "en" ? "Baggage Policy" : "سياسة الأمتعة",
      icon: Luggage,
      badge: lang === "en" ? "25 kg Limit" : "حد 25 كجم",
    },
    {
      id: "restrictions",
      label: lang === "en" ? "Restrictions & Prohibited" : "المحظورات والإرشادات",
      icon: ShieldAlert,
      badge: lang === "en" ? "Safety Code" : "تعليمات الأمان",
    },
    {
      id: "tickets",
      label: lang === "en" ? "Tickets & Refund Matrix" : "التذاكر وسياسة الإلغاء",
      icon: Ticket,
      badge: lang === "en" ? "Fee Schedule" : "جدول الرسوم",
    },
  ];

  return (
    <section id="guidelines" className="py-20 bg-gray-50/70 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-12"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-[var(--ht-primary)] text-xs font-bold uppercase tracking-widest mb-3 border border-emerald-200">
            <Sparkles className="w-3.5 h-3.5 text-[var(--ht-primary)]" />
            <span>{lang === "en" ? "Passenger Guidelines" : "دليل وإرشادات المسافر"}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[var(--ht-dark)] tracking-tight">
            {lang === "en" ? "Everything You Need to Know Before Traveling" : "كل ما تحتاج معرفته قبل انطلاق رحلتك"}
          </h2>
          <p className="text-sm text-gray-500 mt-2">
            {lang === "en"
              ? "Review travel terms, baggage dimensions, onboard safety rules, and ticket modification/refund fee matrices."
              : "اطّلع على الشروط العامة، أبعاد الأمتعة المسموحة، قواعد السلامة، وجدول رسوم تعديل وإلغاء التذاكر."}
          </p>

          {/* Category Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-8">
            {categories.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id as any)}
                  className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all duration-200 border ${
                    isActive
                      ? "bg-[var(--ht-primary)] border-[var(--ht-primary)] text-white shadow-lg scale-105"
                      : "bg-white border-gray-200 text-gray-700 hover:bg-emerald-50/50 hover:text-[var(--ht-primary)]"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-[var(--ht-primary)]"}`} />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Dynamic Category Card Content */}
        <div className="bg-white rounded-3xl border border-gray-200 shadow-xl overflow-hidden p-6 sm:p-10">
          <AnimatePresence mode="wait">
            {/* ========================================================================= */}
            {/* CATEGORY 1: GENERAL TERMS */}
            {/* ========================================================================= */}
            {activeCategory === "terms" && (
              <motion.div
                key="terms"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4 }}
                className="space-y-8"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-100">
                  <div>
                    <span className="text-xs uppercase font-extrabold text-[var(--ht-primary)] tracking-widest">
                      Category 01
                    </span>
                    <h3 className="text-2xl font-extrabold text-gray-900 mt-0.5">
                      {lang === "en" ? "Terms & Conditions" : "الشروط والأحكام العامة"}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-emerald-900 bg-emerald-50 px-3.5 py-1.5 rounded-full font-semibold border border-emerald-200">
                    <Clock className="w-4 h-4 text-[var(--ht-primary)]" />
                    <span>{lang === "en" ? "Gates Close 10 Mins Before Departure" : "تغلق البوابات قبل 10 دقائق من المغادرة"}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Item 1 */}
                  <div className="p-5 rounded-2xl bg-gray-50/70 border border-gray-100 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
                      <Ticket className="w-4 h-4 text-[var(--ht-primary)]" />
                      <span>{lang === "en" ? "Ticket & ID Requirement" : "التذكرة وإثبات الهوية"}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Passengers are responsible for holding a valid ticket applicable for their specific date, train, and seat. Official personal identification must be presented upon staff request."
                        : "يتوجب على المسافرين حيازة تذكرة سارية لرحلتهم ومطابقة للقطار والمقعد، مع تقديم إثبات الهوية عند طلب موظفي القطار."}
                    </p>
                  </div>

                  {/* Item 2 */}
                  <div className="p-5 rounded-2xl bg-gray-50/70 border border-gray-100 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
                      <UserCheck className="w-4 h-4 text-[var(--ht-primary)]" />
                      <span>{lang === "en" ? "Children & Infant Rules" : "سفر الأطفال والرضع"}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Children under 12 must be accompanied by an adult. Infants under 2 years travel free of charge without a designated seat, remaining on an adult's lap with an infant ticket."
                        : "الأطفال دون 12 سنة يلزم سفرهم برفقة بالغ. والرضع دون سنتين يسافرون مجاناً بدون مقعد مخصص برفقة بالغ."}
                    </p>
                  </div>

                  {/* Item 3 */}
                  <div className="p-5 rounded-2xl bg-gray-50/70 border border-gray-100 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
                      <Clock className="w-4 h-4 text-[var(--ht-primary)]" />
                      <span>{lang === "en" ? "Station Timings" : "مواعيد إغلاق البوابات"}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Ticket sales offices close 20 minutes before departure. Station boarding gates close promptly 10 minutes before the scheduled train departure time."
                        : "تُغلق مكاتب بيع التذاكر قبل 20 دقيقة، وتُغلق بوابات الصعود قبل 10 دقائق من موعد انطلاق القطار."}
                    </p>
                  </div>

                  {/* Item 4 */}
                  <div className="p-5 rounded-2xl bg-gray-50/70 border border-gray-100 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
                      <Ban className="w-4 h-4 text-red-600" />
                      <span>{lang === "en" ? "No Smoking & Animal Policy" : "منع التدخين والحيوانات"}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Smoking is strictly prohibited across all station facilities and onboard coaches. Transporting animals or pets is not permitted."
                        : "يُمنع التدخين تماماً داخل جميع مرافق المحطات وعربات القطار. كما لا يُسمح بنقل الحيوانات الأليفة."}
                    </p>
                  </div>

                  {/* Item 5 */}
                  <div className="p-5 rounded-2xl bg-gray-50/70 border border-gray-100 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
                      <Sparkles className="w-4 h-4 text-[var(--ht-primary)]" />
                      <span>{lang === "en" ? "Dress Code & Traditions" : "الزي والآداب العامة"}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Passengers must observe dress code traditions in accordance with the cultural values of the Kingdom of Saudi Arabia."
                        : "يجب أن يتوافق زي وتصرفات المسافرين مع التقاليد والآداب العامة المعمول بها في المملكة العربية السعودية."}
                    </p>
                  </div>

                  {/* Item 6 */}
                  <div className="p-5 rounded-2xl bg-gray-50/70 border border-gray-100 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
                      <CheckCircle2 className="w-4 h-4 text-[var(--ht-primary)]" />
                      <span>{lang === "en" ? "Lost Property Policy" : "المفقودات والأغراض المتروكة"}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {lang === "en"
                        ? "Unattended items or lost property found onboard or inside station facilities are securely retained by station management for up to 2 months."
                        : "تُحفظ الأغراض والمفقودات التي يُعثر عليها داخل القطارات أو المحطات في قسم المفقودات لمدة أقصاها شهران."}
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ========================================================================= */}
            {/* CATEGORY 2: BAGGAGE POLICY */}
            {/* ========================================================================= */}
            {activeCategory === "baggage" && (
              <motion.div
                key="baggage"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4 }}
                className="space-y-8"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-100">
                  <div>
                    <span className="text-xs uppercase font-extrabold text-[var(--ht-primary)] tracking-widest">
                      Category 02
                    </span>
                    <h3 className="text-2xl font-extrabold text-gray-900 mt-0.5">
                      {lang === "en" ? "Baggage Policy & Security Check" : "سياسة الأمتعة والتفتيش الأمني"}
                    </h3>
                  </div>
                  <div className="text-xs text-[var(--ht-primary)] bg-emerald-50 px-3.5 py-1.5 rounded-full font-bold border border-emerald-200">
                    {lang === "en" ? "Max Dimensions: 65 × 55 × 35 cm" : "أقصى أبعاد: 65 × 55 × 35 سم"}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-7 space-y-5">
                    {/* Large Luggage Box */}
                    <div className="p-5 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[var(--ht-primary)] text-white flex items-center justify-center flex-shrink-0">
                        <Luggage className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="text-base font-extrabold text-gray-900">
                          {lang === "en" ? "1 Large Suitcase (Up to 25 kg)" : "حقيبة سفر كبيرة (حتى 25 كجم)"}
                        </div>
                        <div className="text-xs text-gray-600 mt-1">
                          {lang === "en"
                            ? "Maximum dimensions: 65 cm (length) × 55 cm (height) × 35 cm (width). Stored in dedicated end-of-carriage heavy luggage racks."
                            : "أقصى أبعاد: 65 سم (طول) × 55 سم (ارتفاع) × 35 سم (عرض). توضع في الأرفف المخصصة داخل العربة."}
                        </div>
                      </div>
                    </div>

                    {/* Hand Luggage Box */}
                    <div className="p-5 rounded-2xl bg-gray-50 border border-gray-200 flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-gray-900 text-white flex items-center justify-center flex-shrink-0">
                        <Sparkles className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="text-base font-extrabold text-gray-900">
                          {lang === "en" ? "1 Personal Hand Carry Item" : "حقيبة يد شخصية إضافية"}
                        </div>
                        <div className="text-xs text-gray-600 mt-1">
                          {lang === "en"
                            ? "Backpacks, laptop cases, purses, camera bags, or baby nursery bags. Stored in overhead shelves directly above your seat."
                            : "حقيبة ظهر، لابتوب، كاميرا، أو حقيبة أطفال. توضع في الأرفف العلوية فوق المقعد."}
                        </div>
                      </div>
                    </div>

                    {/* Security Notice */}
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                      <span>
                        {lang === "en"
                          ? "All luggage and laptops must pass through X-ray scanning before entering the boarding area."
                          : "تخضع جميع الحقائب والأجهزة المحمولة للتفتيش عبر أجهزة الأشعة قبل دخول صالة المغادرة."}
                      </span>
                    </div>
                  </div>

                  <div className="lg:col-span-5 relative h-64 sm:h-80 rounded-3xl overflow-hidden shadow-lg border border-gray-200">
                    <Image
                      src="/images/hhr-station-concourse.jpg"
                      alt="Station Baggage Concourse"
                      fill
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-6">
                      <div className="text-white">
                        <div className="text-xs font-bold text-amber-300">Station Baggage Hub</div>
                        <div className="text-sm font-extrabold">Seamless & Safe Check-In</div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ========================================================================= */}
            {/* CATEGORY 3: RESTRICTIONS & PROHIBITED */}
            {/* ========================================================================= */}
            {activeCategory === "restrictions" && (
              <motion.div
                key="restrictions"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4 }}
                className="space-y-8"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-100">
                  <div>
                    <span className="text-xs uppercase font-extrabold text-red-600 tracking-widest">
                      Category 03
                    </span>
                    <h3 className="text-2xl font-extrabold text-gray-900 mt-0.5">
                      {lang === "en" ? "Restrictions & Prohibited Items" : "قواعد السلامة والمواد المحظورة"}
                    </h3>
                  </div>
                  <div className="text-xs text-red-700 bg-red-50 px-3.5 py-1.5 rounded-full font-bold border border-red-200">
                    {lang === "en" ? "Strict Onboard Safety Code" : "تعليمات الأمان المشددة"}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Prohibited Items Box */}
                  <div className="p-6 rounded-2xl bg-red-50/60 border border-red-200 space-y-4">
                    <div className="flex items-center gap-2 text-base font-extrabold text-red-900">
                      <Ban className="w-5 h-5 text-red-600" />
                      <span>{lang === "en" ? "Strictly Prohibited Items" : "المواد المحظورة تماماً"}</span>
                    </div>

                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-red-900/90 font-medium">
                      <li>• Radioactive & Explosive materials</li>
                      <li>• Corrosives & Toxic poisons</li>
                      <li>• Firearms, ammo & toy weapons</li>
                      <li>• Compressed gas cylinders & lighters</li>
                      <li>• Sharp tools, knives & large scissors</li>
                      <li>• Cash, gold & jewelry &gt; SR 60,000</li>
                    </ul>
                  </div>

                  {/* Conduct & Food Rules Box */}
                  <div className="p-6 rounded-2xl bg-gray-50 border border-gray-200 space-y-4">
                    <div className="flex items-center gap-2 text-base font-extrabold text-gray-900">
                      <AlertTriangle className="w-5 h-5 text-[var(--ht-primary)]" />
                      <span>{lang === "en" ? "Onboard Conduct & Food Rules" : "السلوك والأطعمة المسموحة"}</span>
                    </div>

                    <div className="space-y-3 text-xs text-gray-600">
                      <div>
                        <strong className="text-gray-900 block mb-0.5">Food & Beverages:</strong>
                        <span>Only small packaged drinks in original containers; food must be tightly sealed inside luggage.</span>
                      </div>
                      <div>
                        <strong className="text-gray-900 block mb-0.5">Passenger Conduct:</strong>
                        <span>Zero tolerance for abusive language or aggressive behavior toward railway personnel. Formal legal actions will be taken.</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ========================================================================= */}
            {/* CATEGORY 4: TICKETS & REFUND MATRIX */}
            {/* ========================================================================= */}
            {activeCategory === "tickets" && (
              <motion.div
                key="tickets"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4 }}
                className="space-y-8"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-100">
                  <div>
                    <span className="text-xs uppercase font-extrabold text-[var(--ht-primary)] tracking-widest">
                      Category 04
                    </span>
                    <h3 className="text-2xl font-extrabold text-gray-900 mt-0.5">
                      {lang === "en" ? "Ticket Modification & Cancellation Fee Matrix" : "جدول رسوم تعديل وإلغاء التذاكر"}
                    </h3>
                  </div>
                  <div className="text-xs text-gray-600 bg-gray-100 px-3.5 py-1.5 rounded-full font-bold">
                    {lang === "en" ? "Official Gregorian Dates Apply" : "التاريخ الميلادي المعتمد"}
                  </div>
                </div>

                {/* MATRIX TABLE 1: TICKET MODIFICATION / UPDATE */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
                    <RefreshCw className="w-4 h-4 text-[var(--ht-primary)]" />
                    <span>{lang === "en" ? "1. Ticket Modification Fees (تعديل التذكرة)" : "1. رسوم تعديل موعد الرحلة"}</span>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-gray-200">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-[var(--ht-dark)] text-white uppercase font-bold text-[11px]">
                        <tr>
                          <th className="py-3.5 px-5">Time Before Departure</th>
                          <th className="py-3.5 px-5 text-center">Economy Class</th>
                          <th className="py-3.5 px-5 text-center">Business Class</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 bg-white font-semibold text-gray-800">
                        <tr className="hover:bg-emerald-50/40">
                          <td className="py-3.5 px-5 font-bold">More than 24 hours</td>
                          <td className="py-3.5 px-5 text-center text-emerald-900 font-bold">10% Fee</td>
                          <td className="py-3.5 px-5 text-center text-emerald-600 font-extrabold">FREE (0% Fee) ★</td>
                        </tr>
                        <tr className="hover:bg-emerald-50/40">
                          <td className="py-3.5 px-5 font-bold">Between 24 hours and 20 mins</td>
                          <td className="py-3.5 px-5 text-center text-emerald-900 font-bold">20% Fee</td>
                          <td className="py-3.5 px-5 text-center text-emerald-900 font-bold">10% Fee</td>
                        </tr>
                        <tr className="bg-red-50/50">
                          <td className="py-3.5 px-5 font-bold text-red-900">Less than 20 minutes</td>
                          <td className="py-3.5 px-5 text-center text-red-600 font-bold" colSpan={2}>
                            No modifications allowed
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* MATRIX TABLE 2: TICKET CANCELLATION / REFUND */}
                <div className="space-y-3 pt-4 border-t border-gray-100">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
                    <XCircle className="w-4 h-4 text-red-600" />
                    <span>{lang === "en" ? "2. Ticket Cancellation & Refund Fees (إلغاء واسترجاع)" : "2. رسوم الإلغاء واسترجاع التذكرة"}</span>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-gray-200">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-[var(--ht-dark)] text-white uppercase font-bold text-[11px]">
                        <tr>
                          <th className="py-3.5 px-5">Time Before Departure</th>
                          <th className="py-3.5 px-5 text-center">Economy Class</th>
                          <th className="py-3.5 px-5 text-center">Business Class</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 bg-white font-semibold text-gray-800">
                        <tr className="hover:bg-red-50/30">
                          <td className="py-3.5 px-5 font-bold">More than 24 hours</td>
                          <td className="py-3.5 px-5 text-center text-gray-700 font-bold">20% Fee</td>
                          <td className="py-3.5 px-5 text-center text-emerald-600 font-extrabold">FREE (0% Fee) ★</td>
                        </tr>
                        <tr className="hover:bg-red-50/30">
                          <td className="py-3.5 px-5 font-bold">Between 24 hours and 20 mins</td>
                          <td className="py-3.5 px-5 text-center text-emerald-900 font-bold">50% Fee</td>
                          <td className="py-3.5 px-5 text-center text-emerald-900 font-bold">35% Fee</td>
                        </tr>
                        <tr className="bg-red-50/60">
                          <td className="py-3.5 px-5 font-bold text-red-900">Less than 20 minutes</td>
                          <td className="py-3.5 px-5 text-center text-red-600 font-bold" colSpan={2}>
                            Non-refundable (No-Show)
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-4 border border-emerald-200">
                  <span>
                    {lang === "en"
                      ? "100% full refund is issued if a service is cancelled by Haramain High Speed Railway."
                      : "يتم استرجاع 100% من قيمة التذكرة مجاناً في حال إلغاء الرحلة من قبل قطار الحرمين السريع."}
                  </span>
                  <a
                    href="#booking"
                    className="px-4 py-1.5 bg-gradient-to-r from-[var(--ht-primary)] to-[var(--ht-gold)] text-white font-bold rounded-lg text-xs hover:from-[var(--ht-dark)] hover:to-[var(--ht-dark)]"
                  >
                    Manage Booking
                  </a>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
