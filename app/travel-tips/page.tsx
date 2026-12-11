"use client";

import React, { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Sun,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function TravelTipsPage() {
  const [lang, setLang] = useState<"en" | "ar">("en");
  const [activeStage, setActiveStage] = useState<number>(0);

  const handleToggleLang = () => {
    setLang((prev) => (prev === "en" ? "ar" : "en"));
  };

  const stages = [
    {
      num: "01",
      titleEn: "Before You Travel (Booking)",
      titleAr: "قبل السفر (مرحلة الحجز)",
      tips: [
        {
          titleEn: "Book Early During Peak Seasons",
          titleAr: "الحجز المبكر في مواسم الذروة",
          descEn: "Train tickets during Ramadan and Hajj sell out quickly. Reserve 2-3 weeks in advance for optimal departure times.",
          descAr: "تمتلئ المقاعد سريعاً في مواسم رمضان والحج. يُفضل الحجز قبل 2-3 أسابيع للحصول على المواعيد المناسبة.",
        },
        {
          titleEn: "Choose Business Class for VIP Lounges",
          titleAr: "اختيار درجة الأعمال للصالات الخاصة",
          descEn: "Business class passengers enjoy complimentary lounge access with refreshments and priority boarding at all 5 stations.",
          descAr: "يتمتع ركاب درجة الأعمال بدخول مجاني لصالات كبار الشخصيات مع الضيافة والأولوية في الركوب.",
        },
        {
          titleEn: "Select Window Seats for Scenic Desert Views",
          titleAr: "اختيار مقاعد النافذة للمناظر الطبيعية",
          descEn: "Enjoy panoramic views of Saudi Arabia's western landscape during the smooth 300 km/h journey.",
          descAr: "استمتع بمشاهدة المناظر الطبيعية للصحراء السعودية عبر النوافذ البانورامية الكبيرة.",
        },
      ],
    },
    {
      num: "02",
      titleEn: "At the Station (Arrival)",
      titleAr: "في المحطة (مرحلة الوصول)",
      tips: [
        {
          titleEn: "Arrive 45–60 Minutes Prior to Departure",
          titleAr: "الوصول قبل 45-60 دقيقة من الرحلة",
          descEn: "Security screening and baggage checks require time. Gates lock strictly 10 minutes before the train leaves.",
          descAr: "يتطلب الفحص الأمني والأمتعة بعض الوقت. وتُغلق البوابات تماماً قبل 10 دقائق من المغادرة.",
        },
        {
          titleEn: "Use Terminal 1 Direct Link at Airport",
          titleAr: "استخدام الربط المباشر بالصالة 1 بالمطار",
          descEn: "Arriving at King Abdulaziz Airport? Walk directly inside Terminal 1 to board bullet trains to Makkah in 54 mins.",
          descAr: "عند وصولك لمطار الملك عبدالعزيز، انتقل مباشرة داخل الصالة 1 لركوب القطار إلى مكة خلال 54 دقيقة.",
        },
        {
          titleEn: "Tag All Bags with Reference Details",
          titleAr: "وضع بطاقات البيانات على الحقائب",
          descEn: "Attach a luggage tag with your name, reference code, and phone number to prevent mix-ups at coach racks.",
          descAr: "ضع بطاقة اسم ورقم الهاتف وكود الحجز على كل حقيبة لتسهيل التمييز في أرفف العربة.",
        },
      ],
    },
    {
      num: "03",
      titleEn: "Onboard Experience (In-Transit)",
      titleAr: "على متن القطار (أثناء الرحلة)",
      tips: [
        {
          titleEn: "Connect to Free Onboard Wi-Fi",
          titleAr: "الاتصال بالواي فاي المجاني",
          descEn: "Log onto the high-speed onboard network to stream media, check train progress, or catch up on work.",
          descAr: "تواصل بشبكة الواي فاي عالية السرعة لمتابعة الترفيه، أو الاطلاع على موقع القطار المباشر.",
        },
        {
          titleEn: "Visit Cafeteria Car 05 for Refreshments",
          titleAr: "زيارة كافيتريا العربة رقم 5",
          descEn: "Fresh espresso, traditional Arabic coffee, dates, hot meals, and snacks available throughout the trip.",
          descAr: "تتوفر الوجبات الساخنة والقهوة السعودية التمور والوجبات الخفيفة طوال الرحلة في العربة 5.",
        },
        {
          titleEn: "Charge Devices with On-Seat Outlets",
          titleAr: "شحن الأجهزة من المقابسه المخصصة",
          descEn: "Every seat in both Business and Economy features individual power sockets and USB charging ports.",
          descAr: "يحتوي كل مقعد في الدرجتين على مقبس كهربائي ومنافذ USB لشحن الأجهزة.",
        },
      ],
    },
    {
      num: "04",
      titleEn: "Final Destination (Arrival)",
      titleAr: "المحطة النهائية (الوصول)",
      tips: [
        {
          titleEn: "Makkah Station Shuttles to Haram",
          titleAr: "حافلات محطة مكة إلى الحرم المكي",
          descEn: "Frequent electric shuttle buses depart continuously from Makkah station directly to Al-Masjid al-Haram.",
          descAr: "تنطلق حافلات ترددية مستمرة من محطة مكة مباشرة إلى ساحات المسجد الحرام.",
        },
        {
          titleEn: "Madinah Station Taxi & Careem Hubs",
          titleAr: "مواقف التاكسي وكريم بمحطة المدينة",
          descEn: "Dedicated taxi bays and ride-share pickup zones are located right outside Madinah station arrival gates.",
          descAr: "تتوفر مواقف مخصصة لسيارات الأجرة وتطبيقات التوصيل أمام بوابات الوصول بمحطة المدينة.",
        },
      ],
    },
  ];

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="ht-tint min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-[var(--ht-primary)]/20 selection:text-[var(--ht-primary)]">
      <Navbar lang={lang} onToggleLang={handleToggleLang} />

      <main className="flex-1">
        {/* HERO SECTION LIGHT MODE */}
        <section className="relative py-24 sm:py-28 overflow-hidden bg-[var(--ht-dark)]">
          <Image src="/images/hhr-business-cabin.jpg" alt="" fill priority className="object-cover object-center" />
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
                <Sparkles className="w-3.5 h-3.5 text-[#f3e2b3]" />
                <span>{lang === "en" ? "Traveler Advice & Secrets" : "نصائح وإرشادات السفر الذكية"}</span>
              </div>

              <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white drop-shadow-lg">
                {lang === "en" ? (
                  <>
                    Pro Travel Tips for <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--ht-gold-soft)] via-[#f3e2b3] to-[var(--ht-gold-soft)]">Haramain Rail</span>
                  </>
                ) : (
                  <>
                    أهم نصائح السفر عبر <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--ht-gold-soft)] via-[#f3e2b3] to-[var(--ht-gold-soft)]">قطار الحرمين</span>
                  </>
                )}
              </h1>

              <p className="text-sm sm:text-base text-white/85 leading-relaxed font-medium max-w-xl mx-auto">
                {lang === "en"
                  ? "Maximize comfort, save time, and navigate stations smoothly with expert recommendations for pilgrims, business travelers, and families."
                  : "احصل على أفضل تجربة سفر وفر الوقت واستمتع بالراحة مع نصائح الخبراء للحجاج والمعتمرين ومسافري الأعمال."}
              </p>
            </motion.div>

            {/* STAGE SELECTOR CUT-BOX BUTTONS */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-12 max-w-4xl mx-auto">
              {stages.map((st, idx) => {
                const isActive = activeStage === idx;
                return (
                  <button
                    key={idx}
                    onClick={() => setActiveStage(idx)}
                    className={`cut-box p-4 text-left transition-all border ${
                      isActive
                        ? "bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-primary)] border-[var(--ht-gold)] text-white shadow-xl scale-105"
                        : "bg-white border-[#f3e9d2] text-slate-700 hover:border-[var(--ht-gold-soft)] hover:bg-[var(--ht-cream)]/50 shadow-sm"
                    }`}
                  >
                    <div className="text-xs font-mono font-black opacity-80">{st.num}</div>
                    <div className="text-xs sm:text-sm font-bold mt-1">
                      {lang === "en" ? st.titleEn : st.titleAr}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ACTIVE STAGE CONTENT CUT-BOX CARDS */}
        <section className="py-20 bg-slate-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              key={activeStage}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="space-y-8"
            >
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 cut-box bg-[var(--ht-primary)] text-white flex items-center justify-center font-mono font-black text-sm shadow">
                  {stages[activeStage].num}
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
                  {lang === "en" ? stages[activeStage].titleEn : stages[activeStage].titleAr}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {stages[activeStage].tips.map((t, i) => (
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
                      <div className="w-10 h-10 cut-box bg-[var(--ht-cream)] text-[var(--ht-primary)] flex items-center justify-center mb-4 border border-[#e6d3a8] group-hover:scale-110 transition-transform">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{lang === "en" ? t.titleEn : t.titleAr}</h3>
                      <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed font-medium">
                        {lang === "en" ? t.descEn : t.descAr}
                      </p>
                    </div>

                    <div className="mt-6 pt-3 border-t border-slate-100 flex items-center gap-1 text-xs text-[var(--ht-primary)] font-bold">
                      <span>{lang === "en" ? "Pro Recommendation" : "توصية الخبراء"}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* PILGRIM SPECIAL ADVICE CUT-BOX */}
            <div className="mt-16 p-8 cut-box-lg bg-gradient-to-r from-[var(--ht-cream)] via-white to-[var(--ht-cream)] border border-[#e6d3a8] shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-center relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-gold-soft)]" />
              <div className="lg:col-span-8 space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-[var(--ht-primary)] uppercase tracking-wider">
                  <Sun className="w-4 h-4" />
                  <span>{lang === "en" ? "Special Advice for Umrah & Hajj Pilgrims" : "نصيحة خاصة لمعتمري وحجاج بيت الله الحرام"}</span>
                </div>
                <h3 className="text-xl font-black text-slate-900">
                  {lang === "en" ? "Ihram Preparation & Direct Haram Connections" : "الاستعداد للإحرام والنقل المباشر للحرم"}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                  {lang === "en"
                    ? "If traveling directly from Airport to Makkah, you may put on your Ihram garments before boarding the train. Restrooms at Terminal 1 Airport Station feature dedicated ablution and changing areas."
                    : "عند الانتقال المباشر من المطار إلى مكة، يمكن ارتداء ملابس الإحرام قبل ركوب القطار. حيث تتوفر أماكن مخصصة للميقات والوضوء داخل محطة المطار."}
                </p>
              </div>

              <div className="lg:col-span-4 flex justify-end">
                <a
                  href="/#booking"
                  className="cut-btn px-6 py-3.5 bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-primary)] text-white font-bold text-xs sm:text-sm shadow-lg border border-[var(--ht-gold-soft)]/30 hover:scale-105 transition-all flex items-center gap-2"
                >
                  <span>{lang === "en" ? "Book Umrah Train Seat" : "حجز قطار العمرة"}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer lang={lang} />
    </div>
  );
}
