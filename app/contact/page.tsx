"use client";

import React, { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Phone,
  Mail,
  Clock,
  MessageSquare,
  Send,
  CheckCircle2,
  Building2,
  ArrowRight,
} from "lucide-react";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function ContactPage() {
  const [lang, setLang] = useState<"en" | "ar">("en");
  const [submitted, setSubmitted] = useState<boolean>(false);

  // Simple Form inputs
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const handleToggleLang = () => {
    setLang((prev) => (prev === "en" ? "ar" : "en"));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const stationsSupport = [
    {
      id: "MAK",
      nameEn: "Makkah Main Terminal",
      nameAr: "محطة مكة المكرمة الرئيسية",
      code: "MAK",
      hoursEn: "24/7 Active Operations",
      hoursAr: "عمليات على مدار 24 ساعة",
    },
    {
      id: "JED",
      nameEn: "Jeddah Al-Sulaimaniyah Hub",
      nameAr: "محطة جدة السليمانية المركزية",
      code: "JED",
      hoursEn: "24/7 Active Operations",
      hoursAr: "عمليات على مدار 24 ساعة",
    },
    {
      id: "KAIA",
      nameEn: "King Abdulaziz Airport (KAIA Terminal 1)",
      nameAr: "محطة مطار الملك عبدالعزيز (الصالة 1)",
      code: "KAIA",
      hoursEn: "24/7 Active Operations",
      hoursAr: "عمليات على مدار 24 ساعة",
    },
    {
      id: "KAEC",
      nameEn: "King Abdullah Economic City",
      nameAr: "محطة مدينة الملك عبدالله الاقتصادية",
      code: "KAEC",
      hoursEn: "06:00 AM - 11:00 PM Daily",
      hoursAr: "من 06:00 صباحاً حتى 11:00 مساءً يومياً",
    },
    {
      id: "MAD",
      nameEn: "Madinah Al-Munawwarah Terminal",
      nameAr: "محطة المدينة المنورة الرئيسية",
      code: "MAD",
      hoursEn: "24/7 Active Operations",
      hoursAr: "عمليات على مدار 24 ساعة",
    },
  ];

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-[#8c6d2f]/20 selection:text-[#8c6d2f]">
      <TopBar lang={lang} onToggleLang={handleToggleLang} />
      <Navbar lang={lang} />

      <main className="flex-1">
        {/* HERO BANNER WITH LIGHT EMERALD GRADIENT */}
        <section className="relative py-24 sm:py-28 overflow-hidden bg-[#1a140a]">
          <Image src="/images/hhr-terminal-evening.jpg" alt="" fill priority className="object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/55 to-[#1a140a]/90" />
          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-hhr-gold-gradient" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="max-w-3xl mx-auto space-y-4"
            >
              {/* LIVE SUPPORT BADGE */}
              <div className="inline-flex items-center gap-2 px-4 py-1.5 cut-badge bg-white/10 backdrop-blur-md border border-white/25 text-[#f3e2b3] text-xs font-bold uppercase tracking-widest shadow-sm">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#d4b571] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#d4b571]"></span>
                </span>
                <span>{lang === "en" ? "Contact Haramain High Speed Rail" : "التواصل مع قطار الحرمين السريع"}</span>
              </div>

              <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white drop-shadow-lg leading-tight">
                {lang === "en" ? (
                  <>
                    Contact <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#d4b571] via-[#f3e2b3] to-[#d4b571]">Us</span>
                  </>
                ) : (
                  <>
                    اتصل <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#d4b571] via-[#f3e2b3] to-[#d4b571]">بنا</span>
                  </>
                )}
              </h1>

              <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-xl mx-auto font-medium">
                {lang === "en"
                  ? "We are available 24/7 to assist you. Get in touch via phone, WhatsApp, email, or send us a message directly."
                  : "نحن هنا لخدمتكم على مدار 24 ساعة. تواصل معنا عبر الهاتف أو الواتساب أو البريد الإلكتروني أو أرسل رسالتك مباشرة."}
              </p>
            </motion.div>

            {/* QUICK CONTACT CARDS CUT-BOX GRID */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-12">
              <motion.a
                href="tel:920004433"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.5 }}
                whileHover={{ y: -6 }}
                className="cut-box-lg bg-white p-6 shadow-xl border border-[#f3e9d2] hover:border-[#c9a55a] transition-all text-left group flex items-start justify-between relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#8c6d2f] via-[#b8923e] to-[#d4b571]" />
                <div>
                  <div className="w-10 h-10 cut-box bg-[#fbf7ee] text-[#8c6d2f] flex items-center justify-center mb-3 group-hover:scale-110 transition-transform border border-[#e6d3a8]">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div className="text-xs font-bold text-[#8c6d2f] uppercase tracking-wider">
                    {lang === "en" ? "Phone Call" : "الهاتف المجاني"}
                  </div>
                  <div className="text-xl font-black text-slate-900 mt-1">920 004 433</div>
                  <div className="text-[11px] text-slate-500 font-medium mt-1">{lang === "en" ? "Toll-free 24/7" : "مجاني طوال اليوم"}</div>
                </div>
                <ArrowRight className="w-5 h-5 text-[#8c6d2f] opacity-70 group-hover:translate-x-1 transition-transform" />
              </motion.a>

              <motion.a
                href="https://wa.me/966920004433"
                target="_blank"
                rel="noreferrer"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.5 }}
                whileHover={{ y: -6 }}
                className="cut-box-lg bg-white p-6 shadow-xl border border-[#f3e9d2] hover:border-[#c9a55a] transition-all text-left group flex items-start justify-between relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#8c6d2f] via-[#b8923e] to-[#d4b571]" />
                <div>
                  <div className="w-10 h-10 cut-box bg-[#fbf7ee] text-[#8c6d2f] flex items-center justify-center mb-3 group-hover:scale-110 transition-transform border border-[#e6d3a8]">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div className="text-xs font-bold text-[#8c6d2f] uppercase tracking-wider">
                    {lang === "en" ? "WhatsApp" : "الواتساب"}
                  </div>
                  <div className="text-xl font-black text-slate-900 mt-1">+966 920 004 433</div>
                  <div className="text-[11px] text-slate-500 font-medium mt-1">{lang === "en" ? "Instant WhatsApp Chat" : "محادثة واتساب فورية"}</div>
                </div>
                <ArrowRight className="w-5 h-5 text-[#8c6d2f] opacity-70 group-hover:translate-x-1 transition-transform" />
              </motion.a>

              <motion.a
                href="mailto:info@hhr.sa"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.5 }}
                whileHover={{ y: -6 }}
                className="cut-box-lg bg-white p-6 shadow-xl border border-[#f3e9d2] hover:border-[#c9a55a] transition-all text-left group flex items-start justify-between relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#8c6d2f] via-[#b8923e] to-[#d4b571]" />
                <div>
                  <div className="w-10 h-10 cut-box bg-[#fbf7ee] text-[#8c6d2f] flex items-center justify-center mb-3 group-hover:scale-110 transition-transform border border-[#e6d3a8]">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="text-xs font-bold text-[#8c6d2f] uppercase tracking-wider">
                    {lang === "en" ? "Email Us" : "البريد الإلكتروني"}
                  </div>
                  <div className="text-xl font-black text-slate-900 mt-1">info@hhr.sa</div>
                  <div className="text-[11px] text-slate-500 font-medium mt-1">{lang === "en" ? "Direct inbox" : "البريد المباشر"}</div>
                </div>
                <ArrowRight className="w-5 h-5 text-[#8c6d2f] opacity-70 group-hover:translate-x-1 transition-transform" />
              </motion.a>
            </div>
          </div>
        </section>

        {/* SIMPLE & CLEAN CUT-BOX CONTACT FORM */}
        <section className="py-16 bg-slate-50">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="cut-box-lg bg-white p-8 sm:p-10 border border-[#f3e9d2] shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#8c6d2f] via-[#b8923e] to-[#d4b571]" />

              <div className="text-center mb-8 space-y-2">
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
                  {lang === "en" ? "Send Us a Message" : "أرسل لنا رسالة"}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 font-medium">
                  {lang === "en"
                    ? "Fill out the form below and we will get back to you shortly."
                    : "يرجى تعبئة النموذج أدناه وسنقوم بالرد عليكم في أقرب وقت."}
                </p>
              </div>

              {submitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-10 space-y-4"
                >
                  <div className="w-14 h-14 cut-box bg-[#fbf7ee] text-[#8c6d2f] flex items-center justify-center mx-auto border border-[#e6d3a8] shadow">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">
                    {lang === "en" ? "Message Sent!" : "تم إرسال الرسالة!"}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-sm mx-auto font-medium">
                    {lang === "en"
                      ? "Thank you for reaching out. We will respond to your message as soon as possible."
                      : "شكراً لتواصلكم معنا. سيقوم فريقنا بالرد عليكم في أقرب وقت ممكن."}
                  </p>
                  <button
                    onClick={() => setSubmitted(false)}
                    className="cut-btn px-6 py-2.5 bg-gradient-to-r from-[#8c6d2f] to-[#b8923e] text-white text-xs font-bold hover:scale-105 transition-all shadow"
                  >
                    {lang === "en" ? "Send Another Message" : "إرسال رسالة أخرى"}
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        {lang === "en" ? "Your Name *" : "الاسم *"}
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        placeholder={lang === "en" ? "Full Name" : "الاسم الكامل"}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#8c6d2f] focus:bg-white transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        {lang === "en" ? "Email Address *" : "البريد الإلكتروني *"}
                      </label>
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder={lang === "en" ? "name@example.com" : "name@example.com"}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#8c6d2f] focus:bg-white transition-colors"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        {lang === "en" ? "Phone Number" : "رقم الهاتف"}
                      </label>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder={lang === "en" ? "+966 5X XXX XXXX" : "+966 5X XXX XXXX"}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#8c6d2f] focus:bg-white transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        {lang === "en" ? "Subject" : "الموضوع"}
                      </label>
                      <input
                        type="text"
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        placeholder={lang === "en" ? "Message subject" : "موضوع الرسالة"}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#8c6d2f] focus:bg-white transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      {lang === "en" ? "Your Message *" : "الرسالة *"}
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder={lang === "en" ? "Type your message here..." : "اكتب رسالتك هنا..."}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#8c6d2f] focus:bg-white transition-colors"
                    />
                  </div>

                  <button
                    type="submit"
                    className="cut-btn w-full py-3.5 bg-gradient-to-r from-[#8c6d2f] via-[#b8923e] to-[#8c6d2f] hover:from-[#b8923e] hover:to-[#b8923e] text-white font-bold text-sm tracking-wide shadow-lg border border-[#d4b571]/30 hover:scale-[1.01] transition-all flex items-center justify-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>{lang === "en" ? "Send Message" : "إرسال الرسالة"}</span>
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        </section>

        {/* STATION DIRECTORY CUT-BOX STRIP */}
        <section className="py-16 bg-white border-t border-[#f3e9d2]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
              <div className="text-xs font-bold uppercase tracking-widest text-[#8c6d2f]">
                {lang === "en" ? "Terminal Locations" : "موقع المحطات"}
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
                {lang === "en" ? "Station Support Desks" : "مكاتب الدعم الفني بالمحطات"}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {stationsSupport.map((st) => (
                <div key={st.id} className="cut-box p-4 bg-slate-50 border border-[#f3e9d2] hover:border-[#d4b571] transition-all space-y-2 relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#8c6d2f] to-[#b8923e]" />
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold px-2 py-0.5 cut-badge bg-[#8c6d2f] text-white">{st.code}</span>
                    <Building2 className="w-4 h-4 text-[#8c6d2f]" />
                  </div>
                  <div className="text-xs font-bold text-slate-900">{lang === "en" ? st.nameEn : st.nameAr}</div>
                  <div className="text-[11px] text-slate-500 flex items-center gap-1 font-medium">
                    <Clock className="w-3 h-3 text-[#8c6d2f]" />
                    <span>{lang === "en" ? st.hoursEn : st.hoursAr}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer lang={lang} />
    </div>
  );
}
