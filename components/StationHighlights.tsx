"use client";

import React from "react";
import { Building2, MapPin, CheckCircle, Navigation } from "lucide-react";

interface StationHighlightsProps {
  lang: "en" | "ar";
}

export default function StationHighlights({ lang }: StationHighlightsProps) {
  const stations = [
    {
      name: lang === "en" ? "Makkah Al-Mukarramah Station" : "محطة مكة المكرمة",
      arabicName: "محطة مكة المكرمة",
      location: lang === "en" ? "Al-Rusaifah District, Makkah" : "حي الرصيفة، مكة المكرمة",
      desc:
        lang === "en"
          ? "Modern terminal located just 4 km from the Holy Mosque, offering frequent shuttle buses, taxis, VIP lounges, and full pilgrim luggage handling."
          : "محطة عصرية تبعد 4 كم فقط عن المسجد الحرام، مع حافلات ترددية وصالات لكبار الشخصيات.",
      amenities: ["VIP Lounge", "Mosque", "Luggage Services", "Taxis & Buses", "Dining"],
    },
    {
      name: lang === "en" ? "Madinah Al-Munawwarah Station" : "محطة المدينة المنورة",
      arabicName: "محطة المدينة المنورة",
      location: lang === "en" ? "Knowledge Economic City, Madinah" : "مدينة المعرفة الاقتصادية، المدينة",
      desc:
        lang === "en"
          ? "Stunning palm-inspired architecture offering effortless transit to the Prophet's Mosque, complete with car rentals and hospitality facilities."
          : "تصميم معماري مستوحى من أشجار النخيل يتيح وصولاً سهلاً إلى المسجد النبوي الشريف.",
      amenities: ["Prayer Rooms", "Car Rental", "Business Lounge", "Shuttle Service"],
    },
    {
      name: lang === "en" ? "Jeddah Al-Sulaimaniyah Station" : "محطة جدة - السليمانية",
      arabicName: "محطة جدة - السليمانية",
      location: lang === "en" ? "Al-Sulaimaniyah, Central Jeddah" : "حي السليمانية، وسط جدة",
      desc:
        lang === "en"
          ? "The central transit nexus of the Western Province connecting urban commuters, business travelers, and coastal visitors."
          : "مركز الربط الرئيسي في المنطقة الغربية الذي يخدم المسافرين ورجال الأعمال.",
      amenities: ["Underground Parking", "Food Court", "Luggage Lockers", "ATMs"],
    },
    {
      name: lang === "en" ? "King Abdulaziz Airport Station (KAIA)" : "محطة مطار الملك عبدالعزيز",
      arabicName: "محطة مطار الملك عبدالعزيز الدولي",
      location: lang === "en" ? "Terminal 1, Jeddah Airport" : "الصالة رقم 1، مطار جدة الدولي",
      desc:
        lang === "en"
          ? "Directly integrated into Terminal 1, enabling arriving international travelers and Umrah pilgrims to board the train in minutes."
          : "متصلة مباشرة بصالة المطار رقم 1 لخدمة ضيوف الرحمن والمسافرين القادمين جواً.",
      amenities: ["Direct Terminal Link", "Baggage Drop", "Currency Exchange", "Wi-Fi"],
    },
    {
      name: lang === "en" ? "King Abdullah Economic City (KAEC)" : "محطة مدينة الملك عبدالله",
      arabicName: "محطة مدينة الملك عبدالله الاقتصادية",
      location: lang === "en" ? "Hejaz Gate District, KAEC" : "بوابة الحجاز، مدينة الملك عبدالله",
      desc:
        lang === "en"
          ? "Serving the emerging business hub, King Abdullah Port, industrial valley, and luxury Red Sea resort destinations."
          : "تخدم المنطقة الاقتصادية وميناء الملك عبدالله والمنتجعات الساحلية الفاخرة.",
      amenities: ["Business Hub", "EV Charging", "Executive Lounge", "Express Transit"],
    },
  ];

  return (
    <section id="stations" className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="text-xs font-bold text-[#006c35] uppercase tracking-widest mb-1">
            {lang === "en" ? "5 WORLD-CLASS TERMINALS" : "5 محطات عالمية"}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#04160d]">
            {lang === "en" ? "Iconic Station Hubs" : "محطات قطار الحرمين السريع"}
          </h2>
          <p className="text-sm text-gray-500 mt-2">
            {lang === "en"
              ? "Engineered with modern Islamic architecture, state-of-the-art lounges, and direct intermodal connections."
              : "مصممة بهندسة إسلامية حديثة وصالات ضيافة متطورة وربط مباشر مع وسائل النقل."}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stations.map((st, idx) => (
            <div
              key={idx}
              className="border border-gray-100 rounded-2xl p-6 bg-gray-50/50 hover:bg-white hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#006c35] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Building2 className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 group-hover:text-[#006c35] transition-colors">
                  {st.name}
                </h3>
                <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-1 mb-3">
                  <MapPin className="w-3.5 h-3.5 text-gray-400" />
                  <span>{st.location}</span>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">{st.desc}</p>
              </div>

              <div className="pt-5 mt-5 border-t border-gray-100">
                <div className="flex flex-wrap gap-1.5">
                  {st.amenities.map((item, i) => (
                    <span
                      key={i}
                      className="text-[10px] bg-white border border-gray-200 px-2 py-0.5 rounded-md text-gray-600 font-medium"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
