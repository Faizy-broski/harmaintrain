"use client";

import React, { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  FileText,
  Luggage,
  Clock,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Scale,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function GuidelinesPage() {
  const [lang, setLang] = useState<"en" | "ar">("en");
  const [activeCategory, setActiveCategory] = useState<"docs" | "baggage" | "timing" | "conduct">("docs");

  const handleToggleLang = () => {
    setLang((prev) => (prev === "en" ? "ar" : "en"));
  };

  const categories = [
    { id: "docs", icon: FileText, labelEn: "Required Documents", labelAr: "الوثائق المطلوبة" },
    { id: "baggage", icon: Luggage, labelEn: "Baggage Policy", labelAr: "سياسة الأمتعة" },
    { id: "timing", icon: Clock, labelEn: "Station Timings", labelAr: "مواعيد المحطة" },
    { id: "conduct", icon: ShieldCheck, labelEn: "Travel Conduct", labelAr: "تعليمات السفر" },
  ];

  const docRules = [
    {
      titleEn: "Saudi National ID or Iqama",
      titleAr: "الهوية الوطنية أو الإقامة",
      descEn: "Saudi Citizens and GCC Nationals must present original National ID. Residents must present valid original Iqama.",
      descAr: "يجب على المواطنين والخليجيين إبراز الهوية الوطنية الأصلية، وللمقيمين الإقامة السارية الأصلية.",
    },
    {
      titleEn: "Passport & Umrah / Tourist Visa",
      titleAr: "جواز السفر وتأشيرة العمرة / السياحة",
      descEn: "International visitors and Umrah pilgrims must present original passport valid for at least 6 months and valid visa QR code.",
      descAr: "يلزم زوار المملكة وحجاج العمرة تقديم جواز سفر أصلي سارٍ لمدة 6 أشهر على الأقل مع رمز التأشيرة.",
    },
    {
      titleEn: "Child & Infant Documentation",
      titleAr: "إثباتات الأطفال والرضع",
      descEn: "Children under 12 and infants must be linked to a lead adult passenger booking with Family Card or Passport.",
      descAr: "يجب ربط الأطفال دون سن 12 عاماً والرضع بحجز المالي الرئيسي بإبراز كرت العائلة أو جواز السفر.",
    },
  ];

  const forbiddenItems = [
    { nameEn: "Unsealed Liquids", nameAr: "السوائل غير المغلقة", icon: XCircle },
    { nameEn: "Sharp Metal Tools", nameAr: "الأدوات الحادة والمعادن", icon: XCircle },
    { nameEn: "Oversized Crates (>32kg)", nameAr: "الصناديق الكبيرة جداً", icon: XCircle },
    { nameEn: "Hazardous Materials", nameAr: "المواد الخطرة أو القابلة للاشتعال", icon: XCircle },
  ];

  const timelineSteps = [
    {
      timeEn: "60 Minutes Before",
      timeAr: "قبل 60 دقيقة",
      titleEn: "Station Arrival & Security Screening",
      titleAr: "الوصول للمحطة والفحص الأمني",
      descEn: "Arrive at station entrance, pass through x-ray luggage screening and electronic ticket scanning.",
      descAr: "الوصول لمدخل المحطة ومرور الأمتعة عبر أجهزة الفحص والأبواب الإلكترونية.",
    },
    {
      timeEn: "45 Minutes Before",
      timeAr: "قبل 45 دقيقة",
      titleEn: "Concourse & Boarding Gate Opening",
      titleAr: "فتح بوابات الصعود للأرصفة",
      descEn: "Gates open for platform access. Business class passengers access the VIP Executive Lounge.",
      descAr: "فتح بوابات الصعود للأرصفة. ويتوجه مسافرو درجة الأعمال لصالة VIP.",
    },
    {
      timeEn: "10 Minutes Before",
      timeAr: "قبل 10 دقائق",
      titleEn: "Strict Boarding Gate Closure",
      titleAr: "الإغلاق التام لبوابات القطار",
      descEn: "Automatic boarding doors lock strictly 10 minutes prior to departure to ensure punctual operation.",
      descAr: "تُغلق بوابات الصعود التلقائية تماماً قبل 10 دقائق من موعد المغادرة لضمان الدقة.",
    },
  ];

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="ht-tint min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-[var(--ht-primary)]/20 selection:text-[var(--ht-primary)]">
      <Navbar lang={lang} onToggleLang={handleToggleLang} />

      <main className="flex-1">
        {/* HERO BANNER LIGHT MODE */}
        <section className="relative py-24 sm:py-28 overflow-hidden bg-[var(--ht-dark)]">
          <Image src="/images/hhr-station-concourse.jpg" alt="" fill priority className="object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/55 to-[var(--ht-dark)]/90" />
          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-hhr-gold-gradient" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="max-w-3xl mx-auto space-y-4"
            >
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/25 text-[#f3e2b3] text-xs font-bold uppercase tracking-widest cut-badge shadow-sm">
                <ShieldCheck className="w-3.5 h-3.5 text-[#f3e2b3]" />
                <span>{lang === "en" ? "Travel Guidelines" : "تعليمات وإرشادات السفر"}</span>
              </div>

              <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white drop-shadow-lg">
                {lang === "en" ? (
                  <>
                    Passenger Guidelines & <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--ht-gold-soft)] via-[#f3e2b3] to-[var(--ht-gold-soft)]">Policies</span>
                  </>
                ) : (
                  <>
                    دليل وأنظمة ركاب <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--ht-gold-soft)] via-[#f3e2b3] to-[var(--ht-gold-soft)]">قطار الحرمين</span>
                  </>
                )}
              </h1>

              <p className="text-sm sm:text-base text-white/85 leading-relaxed font-medium max-w-xl mx-auto">
                {lang === "en"
                  ? "Essential rules for documents, luggage allowances, security gate timings, and passenger conduct for a smooth 300 km/h journey."
                  : "الشروط الأساسية للوثائق، الأمتعة المسموحة، مواعيد إغلاق البوابات، وقواعد السفر لرحلة مريحة وسريعة."}
              </p>
            </motion.div>

            {/* INTERACTIVE CUT-BTN TAB BAR */}
            <div className="flex flex-wrap items-center justify-center gap-3 mt-12">
              {categories.map((cat) => {
                const Icon = cat.icon;
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id as any)}
                    className={`cut-btn px-5 py-3 font-bold text-xs sm:text-sm transition-all duration-200 border flex items-center gap-2 ${
                      isActive
                        ? "bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-primary)] border-[var(--ht-gold)] text-white shadow-lg scale-105"
                        : "bg-white border-[#f3e9d2] text-slate-700 hover:border-[var(--ht-gold-soft)] hover:bg-[var(--ht-cream)]/50 shadow-sm"
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-[var(--ht-primary)]"}`} />
                    <span>{lang === "en" ? cat.labelEn : cat.labelAr}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* DYNAMIC CONTENT CUT-BOX PANELS */}
        <section className="py-20 bg-slate-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* PANEL 1: DOCUMENTS */}
            {activeCategory === "docs" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="space-y-8"
              >
                <div className="text-center max-w-xl mx-auto mb-10 space-y-1">
                  <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
                    {lang === "en" ? "Identification & Ticket Requirements" : "متطلبات الهوية وحجز التذاكر"}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 font-medium">
                    {lang === "en" ? "Must be presented at security gates before platform entry" : "يجب إبرازها عند بوابات التفتيش قبل دخول الأرصفة"}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {docRules.map((doc, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.1 }}
                      whileHover={{ y: -6 }}
                      className="cut-box-lg bg-white p-6 border border-[#f3e9d2] shadow-xl hover:shadow-2xl hover:border-[var(--ht-gold-soft)] transition-all flex flex-col justify-between relative overflow-hidden group"
                    >
                      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-gold-soft)]" />
                      <div>
                        <div className="w-10 h-10 cut-box bg-[var(--ht-cream)] text-[var(--ht-primary)] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform border border-[#e6d3a8]">
                          <FileText className="w-5 h-5" />
                        </div>
                        <h3 className="text-base font-bold text-slate-900">{lang === "en" ? doc.titleEn : doc.titleAr}</h3>
                        <p className="text-xs text-slate-600 mt-2 leading-relaxed font-medium">
                          {lang === "en" ? doc.descEn : doc.descAr}
                        </p>
                      </div>
                      <div className="mt-6 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-xs text-[var(--ht-primary)] font-bold">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{lang === "en" ? "Mandatory Document" : "إلزامي للركوب"}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* PANEL 2: BAGGAGE POLICY */}
            {activeCategory === "baggage" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="space-y-10"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-6 p-8 cut-box-lg bg-white border border-[#f3e9d2] shadow-xl space-y-6 relative overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-gold-soft)]" />
                    <div className="inline-flex items-center gap-2 px-3 py-1 cut-badge bg-[var(--ht-cream)] text-[var(--ht-primary)] text-xs font-bold border border-[#e6d3a8]">
                      <Scale className="w-4 h-4" />
                      <span>{lang === "en" ? "Dimensions & Weight Specs" : "أبعاد وأوزان الأمتعة"}</span>
                    </div>

                    <h3 className="text-2xl font-black text-slate-900">
                      {lang === "en" ? "Luggage Specs (Per Passenger)" : "مواصفات الحقائب المسموحة لكل مسافر"}
                    </h3>

                    <div className="space-y-4 text-xs sm:text-sm">
                      <div className="p-4 cut-box bg-slate-50 border border-[#f3e9d2] flex items-center justify-between">
                        <div>
                          <div className="font-bold text-slate-900">{lang === "en" ? "Business Class Checked Bag" : "درجة الأعمال — حقيبة رئيسية"}</div>
                          <div className="text-xs text-slate-500 font-medium">{lang === "en" ? "Max dimensions 65 x 55 x 35 cm" : "الأبعاد القصوى 65 × 55 × 35 سم"}</div>
                        </div>
                        <div className="text-xl font-black text-[var(--ht-primary)]">32 KG</div>
                      </div>

                      <div className="p-4 cut-box bg-slate-50 border border-[#f3e9d2] flex items-center justify-between">
                        <div>
                          <div className="font-bold text-slate-900">{lang === "en" ? "Economy Class Checked Bag" : "الدرجة الاقتصادية — حقيبة رئيسية"}</div>
                          <div className="text-xs text-slate-500 font-medium">{lang === "en" ? "Max dimensions 65 x 55 x 35 cm" : "الأبعاد القصوى 65 × 55 × 35 سم"}</div>
                        </div>
                        <div className="text-xl font-black text-[var(--ht-primary)]">25 KG</div>
                      </div>

                      <div className="p-4 cut-box bg-slate-50 border border-[#f3e9d2] flex items-center justify-between">
                        <div>
                          <div className="font-bold text-slate-900">{lang === "en" ? "Hand Cabin Bag / Backpack" : "حقيبة اليد الصغيرة / كابينة"}</div>
                          <div className="text-xs text-slate-500 font-medium">{lang === "en" ? "Must fit under seat or overhead rack" : "توضع أسفل المقعد أو في الرف العلوي"}</div>
                        </div>
                        <div className="text-xl font-black text-[var(--ht-primary)]">7 KG</div>
                      </div>
                    </div>
                  </div>

                  {/* FORBIDDEN ITEMS CUT-BOX GRID */}
                  <div className="lg:col-span-6 space-y-4">
                    <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-amber-500" />
                      <span>{lang === "en" ? "Prohibited Items" : "المواد المحظور حملها"}</span>
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {forbiddenItems.map((item, idx) => (
                        <div key={idx} className="p-4 cut-box bg-red-50/70 border border-red-200 flex items-center gap-3">
                          <XCircle className="w-5 h-5 text-red-600 shrink-0" />
                          <span className="text-xs font-bold text-red-900">{lang === "en" ? item.nameEn : item.nameAr}</span>
                        </div>
                      ))}
                    </div>

                    <div className="p-4 cut-box bg-[var(--ht-cream)] border border-[#e6d3a8] text-xs text-[var(--ht-dark)] leading-relaxed font-semibold">
                      <strong>{lang === "en" ? "Zamzam Water Policy:" : "تعليمات ماء زمزم:"}</strong>{" "}
                      {lang === "en"
                        ? "1 official sealed 5-liter Zamzam bottle permitted per pilgrim passenger with valid Umrah visa."
                        : "يُسمح بحمل عبوة واحدة رسمية مغلقة سعة 5 لتر من ماء زمزم لكل معتمر."}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* PANEL 3: TIMELINE TIMINGS */}
            {activeCategory === "timing" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="max-w-4xl mx-auto space-y-8"
              >
                <div className="text-center max-w-xl mx-auto mb-10">
                  <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
                    {lang === "en" ? "Pre-Departure Station Timeline" : "جدول المواعيد قبل مغادرة القطار"}
                  </h2>
                </div>

                <div className="space-y-6">
                  {timelineSteps.map((step, idx) => (
                    <div key={idx} className="p-6 cut-box-lg bg-white border border-[#f3e9d2] shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative overflow-hidden">
                      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-gold-soft)]" />
                      <div className="space-y-1">
                        <span className="px-3 py-1 cut-badge bg-gradient-to-r from-[var(--ht-primary)] to-[var(--ht-gold)] text-white text-xs font-extrabold shadow">
                          {lang === "en" ? step.timeEn : step.timeAr}
                        </span>
                        <h3 className="text-lg font-bold text-slate-900 mt-2">{lang === "en" ? step.titleEn : step.titleAr}</h3>
                        <p className="text-xs text-slate-600 leading-relaxed font-medium">{lang === "en" ? step.descEn : step.descAr}</p>
                      </div>
                      <Clock className="w-8 h-8 text-[var(--ht-primary)] shrink-0 opacity-80" />
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* PANEL 4: TRAVEL CONDUCT */}
            {activeCategory === "conduct" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-6"
              >
                {[
                  {
                    titleEn: "Seat Reservation Compliance",
                    titleAr: "الالتزام بالمقعد المحدد",
                    descEn: "Passengers must occupy the exact Coach & Seat number printed on their electronic ticket.",
                    descAr: "يلزم الركوب في العربية والمقعد المحدد برقم التذكرة الإلكترونية دون تغيير.",
                  },
                  {
                    titleEn: "Quiet & Respectful Atmosphere",
                    titleAr: "الهدوء واحترام الخصوصية",
                    descEn: "Please use earphones for mobile audio and maintain respectful phone etiquette throughout the train trip.",
                    descAr: "يُرجى استخدام سماعات الأذن عند استخدام الهاتف والحفاظ على الهدوء داخل القطار.",
                  },
                  {
                    titleEn: "Strict Non-Smoking Policy",
                    titleAr: "حظر التدخين التام",
                    descEn: "Smoking and e-cigarettes are strictly forbidden onboard coaches, restrooms, and station platforms.",
                    descAr: "يُحظر التدخين بكافة أنواعه بما في ذلك السجائر الإلكترونية في كافة العربات والأرصفة.",
                  },
                  {
                    titleEn: "Luggage Storage Etiquette",
                    titleAr: "ترتيب الأمتعة داخل العربة",
                    descEn: "Store heavy bags in dedicated luggage racks located at coach entrance doors; small bags under seats.",
                    descAr: "توضع الحقائب الكبيرة في الأرفف المخصصة عند أبواب العربات، والحقائب الصغير تحت المقعد.",
                  },
                ].map((c, i) => (
                  <div key={i} className="p-6 cut-box-lg bg-white border border-[#f3e9d2] shadow-lg space-y-2 relative overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-gold-soft)]" />
                    <div className="flex items-center gap-2 text-[var(--ht-primary)]">
                      <ShieldCheck className="w-5 h-5" />
                      <h3 className="text-base font-bold text-slate-900">{lang === "en" ? c.titleEn : c.titleAr}</h3>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">{lang === "en" ? c.descEn : c.descAr}</p>
                  </div>
                ))}
              </motion.div>
            )}
          </div>
        </section>
      </main>

      <Footer lang={lang} />
    </div>
  );
}
