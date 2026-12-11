"use client";

import React, { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Zap,
  ShieldCheck,
  Compass,
  Users,
  Award,
  Building2,
  Globe,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function AboutPage() {
  const [lang, setLang] = useState<"en" | "ar">("en");

  const handleToggleLang = () => {
    setLang((prev) => (prev === "en" ? "ar" : "en"));
  };

  const stats = [
    {
      icon: Zap,
      value: "300 km/h",
      label: lang === "en" ? "Top Operational Speed" : "السرعة التشغيلية القصوى",
      desc: lang === "en" ? "100% Electrified High-Speed Line" : "خط كهرومائي فائق السرعة 100%",
    },
    {
      icon: Compass,
      value: "450 km",
      label: lang === "en" ? "Western Corridor Length" : "طول المسار الغربي",
      desc: lang === "en" ? "Linking Makkah & Madinah" : "يربط بين العاصمتين المقدستين",
    },
    {
      icon: Users,
      value: "60 Million",
      label: lang === "en" ? "Annual Rider Capacity" : "السعة السنوية للركاب",
      desc: lang === "en" ? "35 Bullet Trains in Active Fleet" : "35 قطاراً في الأسطول النشط",
    },
    {
      icon: Award,
      value: "100% Green",
      label: lang === "en" ? "Zero Direct Emissions" : "صفر انبعاثات مباشرة",
      desc: lang === "en" ? "Sustainable Transit for Vision 2030" : "نقل مستدام ضمن رؤية 2030",
    },
  ];

  const milestones = [
    {
      year: "2018",
      titleEn: "Official Inauguration",
      titleAr: "الافتتاح الرسمي",
      descEn: "Inaugurated under the patronage of the Custodian of the Two Holy Mosques, launching a new era of high-speed transit in the Middle East.",
      descAr: "تم الافتتاح تحت رعاية خادم الحرمين الشريفين، إعلاناً لبدء عصر جديد من النقل السريع في الشرق الأوسط.",
    },
    {
      year: "2019",
      titleEn: "Airport Terminal 1 Integration",
      titleAr: "الربط بمطار الملك عبدالعزيز",
      descEn: "Direct integration with King Abdulaziz International Airport Terminal 1, allowing international pilgrims to step seamlessly onto bullet trains.",
      descAr: "الربط المباشر مع الصالة رقم 1 بمطار الملك عبدالعزيز الدولي لتسهيل انتقال الحجاج والمعتمرين فور وصولهم.",
    },
    {
      year: "2021",
      titleEn: "Fleet Expansion & Speed Upgrade",
      titleAr: "توسعة الأسطول ورفع السرعة",
      descEn: "Full 300 km/h commercial deployment with custom desert sand filtration and dual-cabin climate control systems.",
      descAr: "التشغيل التجاري الكامل بسرعة 300 كم/ساعة مع أنظمة ترشيح الرمال وتكييف الهواء المخصص للمناخ الصحراوي.",
    },
    {
      year: "2024",
      titleEn: "Record Milestone Passenger Numbers",
      titleAr: "إنجاز قياسي في أعداد المسافرين",
      descEn: "Transporting over 10 million pilgrims, citizens, and international tourists during peak Ramadan and Hajj seasons.",
      descAr: "نقل أكثر من 10 ملايين مسافر من الحجاج والمعتمرين والمواطنين خلال مواسم الذروة في رمضان والحج.",
    },
  ];

  const stations = [
    {
      nameEn: "Makkah Al-Mukarramah",
      nameAr: "مكة المكرمة",
      km: "0 km",
      descEn: "Southern terminus with direct shuttles to the Grand Mosque (Al-Masjid al-Haram).",
      descAr: "المحطة الجنوبية الرئيسية مع حافلات تردادية مباشرة إلى المسجد الحرام.",
    },
    {
      nameEn: "Jeddah (Al-Sulaimaniyah)",
      nameAr: "جدة (السليمانية)",
      km: "78 km",
      descEn: "Central urban hub serving residential, financial, and commercial districts.",
      descAr: "المركز الحضري الرئيسي الذي يخدم الأحياء السكنية والمالية والتجارية بجدة.",
    },
    {
      nameEn: "King Abdulaziz Airport (KAIA)",
      nameAr: "مطار الملك عبدالعزيز الدولي",
      km: "98 km",
      descEn: "Direct railway terminal integrated inside Terminal 1 for air travelers.",
      descAr: "محطة قطار مباشرة داخل الصالة 1 بمطار الملك عبدالعزيز الدولي.",
    },
    {
      nameEn: "King Abdullah Economic City (KAEC)",
      nameAr: "مدينة الملك عبدالله الاقتصادية",
      km: "194 km",
      descEn: "Gateway to the Industrial Valley, Port, and coastal luxury resorts.",
      descAr: "بوابة الوادي الصناعي وميناء الملك عبدالله والمنتجعات الساحلية.",
    },
    {
      nameEn: "Madinah Al-Munawwarah",
      nameAr: "المدينة المنورة",
      km: "450 km",
      descEn: "Northern terminus featuring palm canopy architecture 9km from the Prophet's Mosque.",
      descAr: "المحطة الشمالية بتصميم مظلات النخيل على بعد 9 كم من المسجد النبوي.",
    },
  ];

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="ht-tint min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-[var(--ht-primary)]/20 selection:text-[var(--ht-primary)]">
      <Navbar lang={lang} onToggleLang={handleToggleLang} />

      <main className="flex-1">
        {/* HERO SECTION WITH LIGHT EMERALD GRADIENT */}
        <section className="relative py-24 bg-gradient-to-b from-emerald-50/80 via-white to-slate-50 overflow-hidden border-b border-emerald-100">
          <div className="absolute top-0 right-1/3 w-[500px] h-[500px] bg-[var(--ht-primary)]/10 rounded-full blur-[140px] pointer-events-none" />
          <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] bg-[var(--ht-primary-hover)]/10 rounded-full blur-[120px] pointer-events-none" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="max-w-3xl mx-auto space-y-5"
            >
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-100/80 border border-emerald-200 text-[var(--ht-primary)] text-xs font-bold uppercase tracking-widest cut-badge shadow-sm">
                <Globe className="w-3.5 h-3.5 text-[var(--ht-primary)]" />
                <span>{lang === "en" ? "Saudi Vision 2030 Flagship Rail Project" : "مشروع النقل الرائد ضمن رؤية 2030"}</span>
              </div>

              <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-slate-900 leading-tight">
                {lang === "en" ? (
                  <>
                    Engineering the <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-primary)]">300 km/h Oasis Line</span>
                  </>
                ) : (
                  <>
                    هندسة مسار الحرمين السريع <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-primary)]">بسرعة 300 كم/س</span>
                  </>
                )}
              </h1>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto font-medium">
                {lang === "en"
                  ? "Haramain High Speed Railway represents a major milestone in Saudi Arabia's infrastructure under Vision 2030, connecting Makkah and Madinah via Jeddah and KAEC with zero-emission electric bullet trains."
                  : "يُمثّل قطار الحرمين السريع خطوة استراتيجية في تطوير خدمات النقل بالمملكة، حيث يربط بين الحرمين الشريفين عبر جدة ومدينة الملك عبدالله الاقتصادية بسرعة 300 كم/س."}
              </p>
            </motion.div>

            {/* KEY STATS CUT-BOX CARDS GRID */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-16">
              {stats.map((st, i) => {
                const Icon = st.icon;
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1, duration: 0.5 }}
                    whileHover={{ y: -6 }}
                    className="cut-box-lg bg-white p-6 shadow-xl border border-emerald-100 text-left relative overflow-hidden group hover:border-emerald-400 hover:shadow-2xl transition-all"
                  >
                    {/* Top Accent Gradient Bar */}
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-gold-soft)]" />
                    
                    <div className="w-12 h-12 cut-box bg-gradient-to-br from-emerald-50 to-emerald-100 text-[var(--ht-primary)] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-inner">
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="text-3xl font-black text-slate-900 tracking-tight">{st.value}</div>
                    <div className="text-sm font-bold text-[var(--ht-primary)] mt-1">{st.label}</div>
                    <div className="text-xs text-slate-500 mt-1 font-medium">{st.desc}</div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* IMAGE & VISION HIGHLIGHT */}
        <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <motion.div
                initial={{ opacity: 0, x: -40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7 }}
                className="lg:col-span-6 relative h-80 sm:h-[450px] cut-box-lg overflow-hidden border-2 border-emerald-200 shadow-2xl"
              >
                <Image
                  src="/images/saudi_bullet_train.jpg"
                  alt="Haramain Bullet Train"
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent" />
                <div className="absolute bottom-6 left-6 right-6 p-4 cut-box bg-white/95 border border-emerald-200 shadow-xl backdrop-blur-md">
                  <div className="text-xs text-[var(--ht-primary)] font-bold uppercase tracking-wider">
                    {lang === "en" ? "Talgo 350 Bullet Fleet" : "أسطول قطارات تالغو 350"}
                  </div>
                  <div className="text-sm text-slate-800 font-bold mt-0.5">
                    {lang === "en" ? "Equipped with dual desert sand filtration & aerodynamic nose cone." : "مزود بفلاتر رمال صحراوية مزدوجة ومقدمة ديناميكية هوائية."}
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7 }}
                className="lg:col-span-6 space-y-6"
              >
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50 text-[var(--ht-primary)] text-xs font-bold uppercase tracking-wider border border-emerald-200 cut-badge">
                  <ShieldCheck className="w-3.5 h-3.5 text-[var(--ht-primary)]" />
                  <span>{lang === "en" ? "World-Class Safety Standards" : "معايير سلامة عالمية"}</span>
                </div>

                <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                  {lang === "en"
                    ? "Revolutionizing Pilgrim & Passenger Mobility"
                    : "إعادة تعريف مفهوم التنقل للحجاج والمسافرين"}
                </h2>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-medium">
                  {lang === "en"
                    ? "The 450 km dual-track line operates on a 25 kV 60 Hz electrification system, capable of carrying over 160,000 passengers daily during peak Umrah and Hajj seasons. Our stations serve as architectural icons designed to handle high passenger flows with supreme efficiency."
                    : "يعمل الخط المزدوج بطول 450 كم بنظام كهربائي بقدرة 25 كيلو فولت 60 هرتز، مع قدرة استيعابية تتجاوز 160 ألف مسافر يومياً خلال مواسم الحج والعمرة. وتعد محطاتنا تحفاً معمارية صممت لاستيعاب التدفقات العالية بأعلى كفاءة."}
                </p>

                <div className="space-y-3 pt-2">
                  {[
                    lang === "en" ? "Seamless luggage transfers & dedicated Haram shuttles" : "نقل أمتعة سلس وحافلات مباشرة إلى الحرم",
                    lang === "en" ? "Fully climate-controlled glass platforms & VIP lounges" : "أرصفة مغطاة ومكيفة بالكامل وصالات كبار الشخصيات",
                    lang === "en" ? "Advanced ERTMS Level 2 signaling & automatic train protection" : "نظام إشارات متطور من المستوى الثاني للحماية التلقائية",
                  ].map((feat, idx) => (
                    <div key={idx} className="flex items-center gap-3 text-sm text-slate-700 font-semibold">
                      <CheckCircle2 className="w-5 h-5 text-[var(--ht-primary)] shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* MILESTONES SCROLL TIMELINE */}
        <section className="py-24 bg-gradient-to-b from-slate-50 to-emerald-50/40 relative border-t border-emerald-100">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-2">
              <div className="text-xs font-bold uppercase tracking-widest text-[var(--ht-primary)]">
                {lang === "en" ? "Journey of Excellence" : "مسيرة التميز والنجاح"}
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900">
                {lang === "en" ? "Milestones & Key Achievements" : "محطات تاريخية وإنجازات رئيسية"}
              </h2>
            </div>

            <div className="relative border-l-2 border-emerald-300 ml-4 sm:ml-32 space-y-10">
              {milestones.map((ms, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  className="relative pl-8 sm:pl-10 group"
                >
                  {/* Timeline Dot */}
                  <div className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-[var(--ht-primary)] border-2 border-white ring-4 ring-[var(--ht-primary)]/20 group-hover:scale-125 transition-transform" />

                  {/* Year Tag */}
                  <span className="hidden sm:block absolute -left-28 top-0 font-mono font-black text-xl text-[var(--ht-primary)]">
                    {ms.year}
                  </span>

                  <div className="cut-box bg-white p-6 border border-emerald-100 shadow-lg hover:shadow-xl hover:border-emerald-300 transition-all relative overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-gold-soft)]" />
                    <span className="sm:hidden inline-block font-mono font-bold text-sm text-[var(--ht-primary)] mb-1">
                      {ms.year}
                    </span>
                    <h3 className="text-lg font-bold text-slate-900">
                      {lang === "en" ? ms.titleEn : ms.titleAr}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed font-medium">
                      {lang === "en" ? ms.descEn : ms.descAr}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* STATIONS BREAKDOWN CUT-BOX GRID */}
        <section className="py-24 bg-white border-t border-emerald-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-2">
              <div className="text-xs font-bold uppercase tracking-widest text-[var(--ht-primary)]">
                {lang === "en" ? "5 Landmark Terminals" : "5 محطات عالمية"}
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900">
                {lang === "en" ? "Architectural Station Network" : "شبكة المحطات المركزية"}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {stations.map((st, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  whileHover={{ y: -6 }}
                  className="cut-box-lg bg-slate-50 p-6 border border-emerald-100 hover:border-emerald-400 hover:bg-white shadow-md hover:shadow-2xl transition-all flex flex-col justify-between relative overflow-hidden group"
                >
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-gold-soft)]" />
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="cut-badge text-xs font-extrabold px-3 py-1 bg-gradient-to-r from-[var(--ht-primary)] to-[var(--ht-primary-hover)] text-white shadow">
                        {st.km}
                      </span>
                      <Building2 className="w-5 h-5 text-[var(--ht-primary)]" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">{lang === "en" ? st.nameEn : st.nameAr}</h3>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed font-medium">
                      {lang === "en" ? st.descEn : st.descAr}
                    </p>
                  </div>
                  <div className="mt-6 pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-[var(--ht-primary)] font-bold">
                    <span>{lang === "en" ? "High-Speed Connected" : "متصل بالقطار السريع"}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer lang={lang} />
    </div>
  );
}
