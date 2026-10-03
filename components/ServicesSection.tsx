"use client";

import React from "react";
import {
  Luggage,
  Wifi,
  Coffee,
  Accessibility,
  HeartHandshake,
  ShieldCheck,
  CreditCard,
  Sparkles,
} from "lucide-react";

interface ServicesSectionProps {
  lang: "en" | "ar";
}

export default function ServicesSection({ lang }: ServicesSectionProps) {
  const services = [
    {
      icon: Luggage,
      title: lang === "en" ? "Generous Baggage Allowance" : "سياسة أمتعة ميسرة",
      desc:
        lang === "en"
          ? "Generous baggage allowances designed for smooth, effortless travel between holy cities and airports."
          : "أوزان أمتعة ميسرة مصممة لتسهيل التنقل بين المدن المقدسة والمطارات.",
      badge: lang === "en" ? "Included" : "مشمول",
    },
    {
      icon: Wifi,
      title: lang === "en" ? "High-Speed Wi-Fi & Media" : "إنترنت عالي السرعة وترفيه",
      desc:
        lang === "en"
          ? "Enjoy uninterrupted Wi-Fi connectivity and streaming entertainment throughout your 300 km/h journey."
          : "اتصال إنترنت سريع وبث محتوى ترفيهي طوال رحلتك.",
    },
    {
      icon: Coffee,
      title: lang === "en" ? "Cafeteria & Dining Car" : "عربة الطعام والمقهى",
      desc:
        lang === "en"
          ? "Fresh Saudi dates, traditional Arabic coffee, gourmet sandwiches, hot meals, and refreshing beverages."
          : "قهوة سعودية أصيلة، تمور فاخرة، وجبات خفيفة وساخنة ومشروبات منعشة.",
    },
    {
      icon: Accessibility,
      title: lang === "en" ? "Special Assistance" : "خدمات ذوي الاحتياجات الخاصة",
      desc:
        lang === "en"
          ? "Full wheelchair accessibility, tactile floor guidance, dedicated attendants, and priority boarding."
          : "مقاعد مجهزة للكراسي المتحركة، مسارات إرشادية، ومساعدة مخصصة عند الصعود.",
    },
    {
      icon: HeartHandshake,
      title: lang === "en" ? "Business Lounges" : "صالات درجة الأعمال",
      desc:
        lang === "en"
          ? "Dedicated lounges at all 5 stations offering refreshments, quiet work areas, and VIP concierge."
          : "صالات خاصة في جميع المحطات مع ضيافة مجانية وأماكن عمل هادئة.",
    },
    {
      icon: ShieldCheck,
      title: lang === "en" ? "Highest Safety Standards" : "أعلى معايير السلامة والأمان",
      desc:
        lang === "en"
          ? "Advanced European signaling (ERTMS Level 2) and automated speed controls for ultimate peace of mind."
          : "أنظمة إشارات أوروبية متطورة وتحكم آلي بالسرعة لأقصى درجات الأمان.",
    },
  ];

  return (
    <section id="services" className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="text-xs font-bold text-[#006c35] uppercase tracking-widest mb-1">
            {lang === "en" ? "ONBOARD & STATION EXPERIENCE" : "تجربة السفر والخدمات"}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#04160d]">
            {lang === "en" ? "Premium Travel Services" : "خدمات ومزايا استثنائية"}
          </h2>
          <p className="text-sm text-gray-500 mt-2">
            {lang === "en"
              ? "Designed for the ultimate comfort of pilgrims, tourists, commuters, and executives alike."
              : "صُممت لراحة ضيوف الرحمن والزوار ورجال الأعمال بأعلى المعايير العالمية."}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((srv, idx) => {
            const Icon = srv.icon;
            return (
              <div
                key={idx}
                className="bg-white p-6 rounded-2xl border border-gray-100 shadow-xs hover:shadow-md transition-shadow relative"
              >
                {srv.badge && (
                  <span className="absolute top-4 right-4 bg-emerald-50 text-[#006c35] text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                    {srv.badge}
                  </span>
                )}
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#006c35] flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-gray-900 mb-2">{srv.title}</h3>
                <p className="text-xs text-gray-500 leading-relaxed">{srv.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
