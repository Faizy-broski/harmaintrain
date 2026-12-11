"use client";

import React from "react";
import Image from "next/image";
import { Building2, MapPin, Check } from "lucide-react";

interface StationHighlightsProps {
  lang: "en" | "ar";
}

export default function StationHighlights({ lang }: StationHighlightsProps) {
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);

  const stations = [
    {
      code: "MAK",
      image: "/images/Makkah with green light.jpg",
      role: t("Southern terminus", "المحطة الجنوبية"),
      name: t("Makkah Al-Mukarramah Station", "محطة مكة المكرمة"),
      location: t("Al-Rusaifah District, Makkah", "حي الرصيفة، مكة المكرمة"),
      desc: t(
        "Modern terminal located just 4 km from the Holy Mosque, offering frequent shuttle buses, taxis, VIP lounges, and full pilgrim luggage handling.",
        "محطة عصرية تبعد 4 كم فقط عن المسجد الحرام، مع حافلات ترددية وصالات لكبار الشخصيات."
      ),
      amenities: ["VIP Lounge", "Mosque", "Luggage Services", "Taxis & Buses", "Dining"],
    },
    {
      code: "MAD",
      image: "/images/hhr-station-concourse.jpg",
      role: t("Northern terminus", "المحطة الشمالية"),
      name: t("Madinah Al-Munawwarah Station", "محطة المدينة المنورة"),
      location: t("Knowledge Economic City, Madinah", "مدينة المعرفة الاقتصادية، المدينة"),
      desc: t(
        "Stunning palm-inspired architecture offering effortless transit to the Prophet's Mosque, complete with car rentals and hospitality facilities.",
        "تصميم معماري مستوحى من أشجار النخيل يتيح وصولاً سهلاً إلى المسجد النبوي الشريف."
      ),
      amenities: ["Prayer Rooms", "Car Rental", "Business Lounge", "Shuttle Service"],
    },
    {
      code: "JED",
      image: "/images/hhr-terminal-evening.jpg",
      role: t("City center hub", "مركز المدينة"),
      name: t("Jeddah Al-Sulaimaniyah Station", "محطة جدة - السليمانية"),
      location: t("Al-Sulaimaniyah, Central Jeddah", "حي السليمانية، وسط جدة"),
      desc: t(
        "The central transit nexus of the Western Province connecting urban commuters, business travelers, and coastal visitors.",
        "مركز الربط الرئيسي في المنطقة الغربية الذي يخدم المسافرين ورجال الأعمال."
      ),
      amenities: ["Underground Parking", "Food Court", "Luggage Lockers", "ATMs"],
    },
    {
      code: "KAIA",
      image: "/images/saudi_bullet_train.jpg",
      role: t("Airport link", "رابط المطار"),
      name: t("King Abdulaziz Airport Station", "محطة مطار الملك عبدالعزيز"),
      location: t("Terminal 1, Jeddah Airport", "الصالة رقم 1، مطار جدة الدولي"),
      desc: t(
        "Directly integrated into Terminal 1, enabling arriving international travelers and Umrah pilgrims to board the train in minutes.",
        "متصلة مباشرة بصالة المطار رقم 1 لخدمة ضيوف الرحمن والمسافرين القادمين جواً."
      ),
      amenities: ["Direct Terminal Link", "Baggage Drop", "Currency Exchange", "Wi-Fi"],
    },
    {
      code: "KAEC",
      image: "/images/hhr-business-cabin.jpg",
      role: t("Economic city", "المدينة الاقتصادية"),
      name: t("King Abdullah Economic City", "محطة مدينة الملك عبدالله"),
      location: t("Hejaz Gate District, KAEC", "بوابة الحجاز، مدينة الملك عبدالله"),
      desc: t(
        "Serving the emerging business hub, King Abdullah Port, industrial valley, and luxury Red Sea resort destinations.",
        "تخدم المنطقة الاقتصادية وميناء الملك عبدالله والمنتجعات الساحلية الفاخرة."
      ),
      amenities: ["Business Hub", "EV Charging", "Executive Lounge", "Express Transit"],
    },
  ];

  return (
    <section id="stations" className="py-20 bg-gradient-to-b from-white via-[var(--ht-cream)]/60 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--ht-gold)]/10 border border-[var(--ht-gold)]/25 text-[var(--ht-primary)] text-xs font-bold uppercase tracking-widest mb-3">
            <Building2 className="w-3.5 h-3.5" />
            {t("5 world-class terminals", "5 محطات عالمية")}
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900">
            {t("Iconic Station Hubs", "محطات قطار الحرمين السريع")}
          </h2>
          <div className="mx-auto mt-4 h-1 w-16 rounded-full bg-hhr-gold-gradient" />
          <p className="text-sm sm:text-base text-gray-500 mt-4">
            {t(
              "Engineered with modern Islamic architecture, state-of-the-art lounges, and direct intermodal connections.",
              "مصممة بهندسة إسلامية حديثة وصالات ضيافة متطورة وربط مباشر مع وسائل النقل."
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stations.map((st, idx) => {
            const featured = idx === 0;
            return (
              <article
                key={st.code}
                className={`group relative flex flex-col bg-white rounded-3xl border border-gray-200/80 shadow-sm overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-[var(--ht-primary)]/15 hover:border-[var(--ht-gold)]/50 ${
                  featured ? "md:col-span-2" : ""
                }`}
              >
                {/* Photo header */}
                <div className={`relative overflow-hidden ${featured ? "h-56 sm:h-64" : "h-48"}`}>
                  <Image
                    src={st.image}
                    alt={st.name}
                    fill
                    sizes={featured ? "(min-width: 1024px) 66vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"}
                    className="object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

                  <div className="absolute top-4 inset-x-4 flex items-center justify-between">
                    <span className="rounded-lg bg-gradient-to-r from-[var(--ht-primary)] to-[var(--ht-gold)] px-2.5 py-1 text-xs font-extrabold tracking-wider text-white shadow-md">
                      {st.code}
                    </span>
                    <span className="rounded-full bg-white/15 backdrop-blur-md border border-white/25 px-3 py-1 text-[11px] font-semibold text-white">
                      {st.role}
                    </span>
                  </div>

                  <div className="absolute bottom-4 inset-x-5">
                    <h3 className={`font-extrabold text-white leading-tight drop-shadow ${featured ? "text-2xl sm:text-3xl" : "text-xl"}`}>
                      {st.name}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-white/85 mt-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#e6d3a8]" />
                      <span>{st.location}</span>
                    </div>
                  </div>
                </div>

                {/* Body */}
                <div className="flex flex-col flex-1 p-5 sm:p-6">
                  <p className={`text-gray-600 leading-relaxed ${featured ? "text-sm sm:text-base" : "text-sm"}`}>{st.desc}</p>

                  <div className="mt-auto pt-5">
                    <div className="h-px w-full bg-gradient-to-r from-[var(--ht-gold)]/40 via-[var(--ht-primary-hover)]/15 to-transparent mb-4" />
                    <div className="flex flex-wrap gap-2">
                      {st.amenities.map((item) => (
                        <span
                          key={item}
                          className="inline-flex items-center gap-1 rounded-full bg-[var(--ht-cream)] border border-[var(--ht-gold)]/25 px-2.5 py-1 text-[11px] font-semibold text-[var(--ht-primary-hover)]"
                        >
                          <Check className="w-3 h-3 text-[var(--ht-gold)]" />
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
