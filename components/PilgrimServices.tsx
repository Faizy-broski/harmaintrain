"use client";

import React from "react";
import { Compass, HeartHandshake, Shield, Sparkles, Droplets, Globe2, Plane, CheckCircle2 } from "lucide-react";

interface PilgrimServicesProps {
  lang: "en" | "ar";
}

export default function PilgrimServices({ lang }: PilgrimServicesProps) {
  const pilgrimFeatures = [
    {
      icon: Plane,
      title: lang === "en" ? "Airport to Holy Mosque in 54m" : "من المطار إلى الحرم في 54 دقيقة",
      desc:
        lang === "en"
          ? "Arrive at Jeddah Airport Terminal 1, board the high-speed train directly inside the airport, and arrive in Makkah without road traffic."
          : "الوصول إلى صالة المطار رقم 1 وركوب القطار السريع مباشرة إلى مكة دون أي ازدحام مروري.",
    },
    {
      icon: Droplets,
      title: lang === "en" ? "Zamzam Water Policy" : "خدمة شحن ماء زمزم المبارك",
      desc:
        lang === "en"
          ? "Complimentary care and designated safe handling for official 5-liter sealed Zamzam water containers on your return trip."
          : "عناية مخصصة ومكان آمن لعبوات ماء زمزم الرسمية سعة 5 لترات في رحلة العودة.",
    },
    {
      icon: Globe2,
      title: lang === "en" ? "Multilingual Pilgrim Care" : "فريق إرشاد متعدد اللغات",
      desc:
        lang === "en"
          ? "Warm hospitality and guidance in Arabic, English, Urdu, French, Indonesian, and Turkish to serve the Guests of Allah."
          : "ضيافة سعودية أصيلة وإرشاد بلغات متعددة لخدمة ضيوف الرحمن بكل يسر وطمأنينة.",
    },
    {
      icon: Compass,
      title: lang === "en" ? "Dedicated Prayer Carriages" : "مصليات مجهزة ومواقيت الصلاة",
      desc:
        lang === "en"
          ? "Spacious onboard prayer areas equipped with prayer mats, ablution facilities, and digital screens displaying Qibla direction."
          : "مساحات مخصصة للصلاة داخل القطار مجهزة بسجاد ومغاسل وشاشات تحدد اتجاه القبلة.",
    },
  ];

  return (
    <section className="py-20 bg-gradient-to-b from-emerald-50/40 via-white to-gray-50 border-t border-emerald-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Heading & Pilgrim Pledge */}
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#006c35]/10 text-[#006c35] text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{lang === "en" ? "Guests of Rahman • ضيوف الرحمن" : "خدمة ضيوف الرحمن"}</span>
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#04160d] leading-tight">
              {lang === "en"
                ? "Serving Umrah & Hajj Pilgrims with Supreme Care"
                : "خدمة المعتمرين والحجاج بأعلى معايير الرعاية والسكينة"}
            </h2>

            <p className="text-sm text-gray-600 leading-relaxed">
              {lang === "en"
                ? "The Haramain High Speed Railway is the proud gateway between the Two Holy Mosques. From international arrival at Jeddah Airport to the heart of Makkah and Madinah, we turn hours of travel into a peaceful spiritual journey."
                : "يعد قطار الحرمين السريع شريان الوصل المباشر بين الحرمين الشريفين. نحوّل ساعات السفر الطويلة إلى رحلة روحانية مريحة وآمنة ملؤها الطمأنينة والوقار."}
            </p>

            <div className="p-4 rounded-2xl bg-white border border-emerald-200/80 shadow-sm space-y-2">
              <div className="flex items-center gap-2 text-[#006c35] font-bold text-xs">
                <CheckCircle2 className="w-4 h-4 text-[#006c35]" />
                <span>
                  {lang === "en"
                    ? "Seamless Shuttle Buses to the Holy Haram from Makkah Station"
                    : "حافلات ترددية مجانية مباشرة من محطة مكة إلى ساحات الحرم"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[#006c35] font-bold text-xs">
                <CheckCircle2 className="w-4 h-4 text-[#006c35]" />
                <span>
                  {lang === "en"
                    ? "2 Hours 20 Mins between Makkah & Madinah at 300 km/h"
                    : "ساعتان و20 دقيقة فقط بين مكة والمدينة بسرعة 300 كم/س"}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Cards Grid */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {pilgrimFeatures.map((feat, index) => {
              const Icon = feat.icon;
              return (
                <div
                  key={index}
                  className="bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  <div>
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#006c35] flex items-center justify-center mb-4">
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-bold text-gray-900 mb-2">{feat.title}</h3>
                    <p className="text-xs text-gray-500 leading-relaxed">{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
