"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  Crown,
  UserCheck,
  Luggage,
  Coffee,
  Wifi,
  Sparkles,
  Tv,
  Check,
  Shield,
  Zap,
} from "lucide-react";

interface TravelClassesProps {
  lang: "en" | "ar";
  onSelectClass?: (className: "business" | "economy") => void;
}

export default function TravelClasses({ lang, onSelectClass }: TravelClassesProps) {
  const [activeTab, setActiveTab] = useState<"business" | "economy">("business");

  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#006c35] text-xs font-bold uppercase tracking-widest mb-3">
            <Sparkles className="w-3.5 h-3.5 text-[#006c35]" />
            <span>{lang === "en" ? "Onboard Hospitality" : "ضيافة على متن القطار"}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#04160d] tracking-tight">
            {lang === "en" ? "Choose Your Travel Experience" : "اختر درجة سفرك الفاخرة"}
          </h2>
          <p className="text-sm sm:text-base text-gray-600 mt-3">
            {lang === "en"
              ? "Travel in supreme elegance aboard Spain's world-renowned Talgo 350 high-speed trains, tailored for ultimate relaxation and productivity."
              : "استمتع برحلة فائقة الفخامة على متن قطارات تالغو 350 الإسبانية الحديثة المصممة لأقصى درجات الراحة."}
          </p>

          {/* Toggle buttons */}
          <div className="flex items-center justify-center mt-8">
            <div className="bg-gray-100 p-1.5 rounded-2xl flex items-center shadow-inner">
              <button
                type="button"
                onClick={() => setActiveTab("business")}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeTab === "business"
                    ? "bg-[#006c35] text-white shadow-md"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <Crown className="w-4 h-4" />
                <span>{lang === "en" ? "Business Class (درجة الأعمال)" : "درجة الأعمال"}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("economy")}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeTab === "economy"
                    ? "bg-[#04160d] text-white shadow-md"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <UserCheck className="w-4 h-4" />
                <span>{lang === "en" ? "Economy Class (الدرجة الاقتصادية)" : "الدرجة الاقتصادية"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic Class Showcase Box */}
        <div className="bg-gradient-to-br from-gray-50 via-emerald-50/20 to-gray-50 rounded-3xl border border-gray-200/80 overflow-hidden shadow-xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left Column: Photorealistic Cabin Image */}
            <div className="lg:col-span-7 relative min-h-[360px] sm:min-h-[440px] lg:min-h-[500px]">
              <Image
                src="/images/hhr-business-cabin.jpg"
                alt="Haramain High Speed Train Cabin Interior"
                fill
                className="object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-white/10" />

              {/* Floating feature badge on the image */}
              <div className="absolute bottom-6 left-6 right-6 sm:right-auto bg-white/95 backdrop-blur-md p-4 rounded-2xl shadow-xl border border-white/40 max-w-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#006c35] to-[#059669] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                    {activeTab === "business" ? (
                      <Crown className="w-5 h-5" />
                    ) : (
                      <Zap className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-gray-900">
                      {activeTab === "business"
                        ? lang === "en"
                          ? "Business Class Cabin"
                          : "مقصورة درجة الأعمال"
                        : lang === "en"
                        ? "Economy Class Cabin"
                        : "مقصورة الدرجة الاقتصادية"}
                    </div>
                    <div className="text-[11px] text-[#006c35] font-semibold">
                      {activeTab === "business"
                        ? "2+1 Extra-Wide Reclining Leather Seats"
                        : "Spacious Ergonomic 2+2 Seating"}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Features & Amenities List */}
            <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-between space-y-6">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                  <div>
                    <span className="text-xs uppercase font-extrabold text-[#006c35] tracking-widest">
                      {activeTab === "business" ? "VIP Privilege" : "Value & Comfort"}
                    </span>
                    <h3 className="text-2xl font-extrabold text-gray-900 mt-0.5">
                      {activeTab === "business"
                        ? lang === "en"
                          ? "Business Class"
                          : "درجة الأعمال الفاخرة"
                        : lang === "en"
                        ? "Economy Class"
                        : "الدرجة الاقتصادية المريحة"}
                    </h3>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-gray-400 block">Starting from</span>
                    <span className="text-2xl font-black text-[#006c35]">
                      {activeTab === "business" ? "SAR 315" : "SAR 150"}
                    </span>
                  </div>
                </div>

                {/* Offer notice */}
                {activeTab === "business" && (
                  <div className="mt-4 p-3 rounded-xl bg-[#006c35]/10 border border-[#006c35]/30 flex items-center gap-2.5 text-xs text-[#006c35] font-bold">
                    <Sparkles className="w-4 h-4 text-[#006c35] flex-shrink-0" />
                    <span>
                      {lang === "en"
                        ? "Business Class Privilege: VIP Lounge access & complimentary Arabic coffee"
                        : "مزايا درجة الأعمال: دخول صالات VIP واستضافة القهوة السعودية"}
                    </span>
                  </div>
                )}

                {/* Checklist of features */}
                <div className="mt-6 space-y-3.5">
                  {(activeTab === "business"
                    ? [
                        {
                          icon: Crown,
                          text: lang === "en" ? "Access to Executive VIP Lounges at all 5 stations" : "دخول مجاني لصالات كبار الشخصيات في كافة المحطات",
                        },
                        {
                          icon: Luggage,
                          text: lang === "en" ? "Generous Luggage Allowance (Up to 32 kg main checked bag)" : "سعة أمتعة ميسرة (حتى 32 كجم للحقيبة الرئيسية)",
                        },
                        {
                          icon: Coffee,
                          text: lang === "en" ? "Complimentary dates, Arabic coffee & premium refreshments" : "ضيافة مجانية بالقهوة السعودية الأصيلة والتمور الفاخرة",
                        },
                        {
                          icon: Wifi,
                          text: lang === "en" ? "Ultra-fast dedicated Wi-Fi & on-seat power outlets" : "إنترنت فائق السرعة ومقابس كهربائية مخصصة لكل مقعد",
                        },
                        {
                          icon: Tv,
                          text: lang === "en" ? "Individual personal audio-video entertainment system" : "شاشات ترفيه فردية مع باقة أفلام وبرامج متنوعة",
                        },
                        {
                          icon: Shield,
                          text: lang === "en" ? "Priority boarding & flexible ticket modification" : "أولوية الصعود إلى القطار ومرونة عالية في تعديل التذاكر",
                        },
                      ]
                    : [
                        {
                          icon: UserCheck,
                          text: lang === "en" ? "Ergonomic contoured reclining seating with generous legroom" : "مقاعد جلدية مريحة مع مساحة واسعة للأرجل",
                        },
                        {
                          icon: Luggage,
                          text: lang === "en" ? "Standard baggage allowance up to 25kg + personal hand bag" : "سعة أمتعة تصل إلى 25 كجم بالإضافة إلى حقيبة يد",
                        },
                        {
                          icon: Coffee,
                          text: lang === "en" ? "Access to onboard bistro & dining car with hot meals" : "إمكانية الشراء من عربة الطعام والمقهى طوال الرحلة",
                        },
                        {
                          icon: Wifi,
                          text: lang === "en" ? "Complimentary high-speed Wi-Fi throughout the train" : "إنترنت واي فاي مجاني لجميع المسافرين",
                        },
                        {
                          icon: Shield,
                          text: lang === "en" ? "Dedicated prayer spaces & fully accessible facilities" : "مصلى مجهز ومرافق ميسرة لذوي الاحتياجات الخاصة",
                        },
                      ]
                  ).map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <div key={idx} className="flex items-start gap-3 text-xs sm:text-sm text-gray-700">
                        <div className="w-5 h-5 rounded-full bg-emerald-100 text-[#006c35] flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                        <span className="font-medium">{item.text}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#006c35] via-[#059669] to-[#006c35] hover:from-[#005429] hover:to-[#005429] text-white font-bold text-sm shadow-md shadow-[#006c35]/20 hover:shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {lang === "en"
                      ? `Book ${activeTab === "business" ? "Business" : "Economy"} Class Now`
                      : `احجز ${activeTab === "business" ? "درجة الأعمال" : "الدرجة الاقتصادية"} الآن`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
