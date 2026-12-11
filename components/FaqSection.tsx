"use client";

import React, { useState } from "react";
import { CONTACT } from "@/lib/brand";
import { ChevronDown, HelpCircle, PhoneCall } from "lucide-react";

interface FaqSectionProps {
  lang: "en" | "ar";
}

export default function FaqSection({ lang }: FaqSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      q:
        lang === "en"
          ? "How early should I arrive at the train station before departure?"
          : "كم من الوقت يجب أن أحضر إلى المحطة قبل موعد مغادرة القطار؟",
      a:
        lang === "en"
          ? "We recommend arriving at the station at least 45 to 60 minutes prior to departure. Boarding gates close promptly 15 minutes before scheduled train departure to ensure on-time performance."
          : "نوصي بالوصول إلى المحطة قبل موعد الرحلة بـ 45 إلى 60 دقيقة. تُغلق بوابات الصعود قبل 15 دقيقة من موعد المغادرة لضمان انطلاق القطار في وقته المحدد.",
    },
    {
      q:
        lang === "en"
          ? "What are the rules for carrying Zamzam water on the train?"
          : "ما هي شروط وتعليمات نقل ماء زمزم المبارك على متن القطار؟",
      a:
        lang === "en"
          ? "Each passenger is permitted to carry one 5-liter sealed Zamzam water container free of charge, provided it is produced by the official King Abdullah Zamzam Water Project and securely packaged."
          : "يُسمح لكل مسافر بحمل عبوة واحدة سعة 5 لترات من ماء زمزم مجاناً، بشرط أن تكون مغلفة ومصدرها مشروع الملك عبدالله لسقيا زمزم المعتمد.",
    },
    {
      q:
        lang === "en"
          ? "Can I modify or refund my ticket after booking?"
          : "هل يمكنني تعديل موعد الرحلة أو استرجاع قيمة التذكرة بعد الحجز؟",
      a:
        lang === "en"
          ? "Yes! You can easily modify your travel date, train time, or cancel your booking through the 'MANAGE MY BOOKINGS' tab on our website or the HHR mobile app. Refund conditions apply based on how many hours before departure you submit your request."
          : "نعم! يمكنك تعديل موعد رحلتك أو إلغاء الحجز عبر تبويب 'إدارة حجوزاتي' في الموقع أو من خلال التطبيق. وتخضع الاسترجاعات لسياسة الإلغاء حسب التوقيت المتبقي قبل انطلاق الرحلة.",
    },
    {
      q:
        lang === "en"
          ? "What identification documents are required to board the train?"
          : "ما هي الوثائق الرسمية المطلوبة لإثبات الهوية عند صعود القطار؟",
      a:
        lang === "en"
          ? "Saudi citizens must present their National ID or Family Card; GCC citizens their National ID; Saudi residents their valid Iqama; and international visitors their valid Passport with entry visa/Umrah permit."
          : "يلزم المواطنون إبراز الهوية الوطنية أو سجل الأسرة؛ ومواطنو دول الخليج الهوية الوطنية؛ والمقيمون الإقامة السارية؛ والزوار الدوليون جواز السفر ساري المفعول مع تأشيرة الدخول أو تصريح العمرة.",
    },
    {
      q:
        lang === "en"
          ? "Do infants and children receive discounted tickets?"
          : "هل يحصل الأطفال والرضع على خصومات على أسعار التذاكر؟",
      a:
        lang === "en"
          ? "Yes. Infants under 2 years old travel completely free of charge (without a reserved seat, seated with a guardian). Children aged 2 to 11 receive a 50% discount on standard ticket fares with an individual seat."
          : "نعم. يسافر الرضع دون عمر سنتين مجاناً (برفقة ولي الأمر وبدون مقعد مستقل). بينما يحصل الأطفال من عمر سنتين حتى 11 سنة على خصم 50% من سعر التذكرة مع مقعد مخصص.",
    },
  ];

  return (
    <section className="py-20 bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--ht-gold)]/10 text-[var(--ht-primary)] text-xs font-bold uppercase tracking-wider mb-2 border border-[var(--ht-gold)]/30">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>{lang === "en" ? "Passenger Guidance" : "دليل المسافر"}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--ht-dark)]">
            {lang === "en" ? "Frequently Asked Questions" : "الأسئلة الشائعة"}
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-2">
            {lang === "en"
              ? "Everything you need to know for a smooth and comfortable high-speed journey."
              : "كل ما تحتاج لمعرفته لضمان رحلة سريعة ومريحة وخالية من المتاعب."}
          </p>
        </div>

        {/* FAQ list */}
        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;

            return (
              <div
                key={idx}
                className="border border-gray-200 rounded-2xl overflow-hidden transition-all duration-200 bg-white"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full text-left p-5 flex items-center justify-between gap-4 hover:bg-gray-50/80 transition-colors"
                >
                  <span className="text-sm sm:text-base font-bold text-gray-900">
                    {faq.q}
                  </span>
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-transform duration-200 ${
                      isOpen
                        ? "bg-[var(--ht-primary)] text-white rotate-180"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-gray-600 leading-relaxed border-t border-gray-100 bg-gray-50/40 animate-in fade-in duration-150">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Support callout */}
        <div className="mt-10 p-5 rounded-2xl bg-[var(--ht-gold)]/10 border border-[var(--ht-gold)]/30 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--ht-primary)] text-white flex items-center justify-center flex-shrink-0">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-gray-900">
                {lang === "en" ? "Need further assistance?" : "هل لديك استفسار آخر؟"}
              </div>
              <div className="text-[11px] text-gray-600">
                {lang === "en"
                  ? "Send us your booking reference and we will help."
                  : "أرسل لنا رقم حجزك وسنساعدك."}
              </div>
            </div>
          </div>
          <a
            href={`mailto:${CONTACT.email}`}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-[var(--ht-primary)] to-[var(--ht-gold)] hover:from-[var(--ht-dark)] hover:to-[var(--ht-dark)] text-white font-bold text-xs shadow-sm transition-colors whitespace-nowrap"
          >
            {lang === "en" ? "Email us" : "راسلنا"}
          </a>
        </div>
      </div>
    </section>
  );
}
