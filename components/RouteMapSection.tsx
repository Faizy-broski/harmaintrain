"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Train, MapPin, Clock, Navigation, Play, Pause } from "lucide-react";

interface RouteMapSectionProps {
  onSelectStationPair: (from: string, to: string) => void;
  lang: "en" | "ar";
}

export default function RouteMapSection({ onSelectStationPair, lang }: RouteMapSectionProps) {
  const [selectedStation, setSelectedStation] = useState<string>("KAIA");
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(true);

  const stationsData = [
    {
      id: "MAK",
      nameEn: "Makkah Al-Mukarramah",
      nameAr: "مكة المكرمة",
      km: "0 km",
      highlight: "Holy Mosque 4km",
      badge: "Southern Terminus",
      desc: "World-class terminal providing fast frequent shuttles directly to the Haram, luggage check-in, and prayer halls.",
      connections: [
        { to: "JED", time: "21 min" },
        { to: "KAIA", time: "54 min" },
        { to: "KAEC", time: "1h 05m" },
        { to: "MAD", time: "2h 20m" },
      ],
    },
    {
      id: "JED",
      nameEn: "Jeddah (Al-Sulaimaniyah)",
      nameAr: "جدة (السليمانية)",
      km: "78 km",
      highlight: "Central Transit Hub",
      badge: "City Center",
      desc: "Prime metropolitan station linking residential districts, business districts, and the coastal Corniche.",
      connections: [
        { to: "MAK", time: "21 min" },
        { to: "KAIA", time: "14 min" },
        { to: "KAEC", time: "32 min" },
        { to: "MAD", time: "1h 48m" },
      ],
    },
    {
      id: "KAIA",
      nameEn: "King Abdulaziz Airport",
      nameAr: "مطار الملك عبد العزيز الدولي",
      km: "98 km",
      highlight: "Direct Terminal 1 Link",
      badge: "Airport Express",
      desc: "Seamlessly located within Terminal 1. Arriving international air travelers step directly onto the bullet train.",
      connections: [
        { to: "MAK", time: "54 min" },
        { to: "JED", time: "14 min" },
        { to: "KAEC", time: "36 min" },
        { to: "MAD", time: "1h 55m" },
      ],
    },
    {
      id: "KAEC",
      nameEn: "King Abdullah Economic City",
      nameAr: "مدينة الملك عبد الله الاقتصادية",
      km: "194 km",
      highlight: "Port & Business District",
      badge: "Commercial Hub",
      desc: "Gateway to King Abdullah Port, Industrial Valley, coastal luxury resorts, and high-tech corporate offices.",
      connections: [
        { to: "MAK", time: "1h 05m" },
        { to: "JED", time: "32 min" },
        { to: "KAIA", time: "36 min" },
        { to: "MAD", time: "1h 05m" },
      ],
    },
    {
      id: "MAD",
      nameEn: "Madinah Al-Munawwarah",
      nameAr: "المدينة المنورة",
      km: "450 km",
      highlight: "Prophet's Mosque 9km",
      badge: "Northern Terminus",
      desc: "Architectural masterpiece with palm tree canopies offering effortless connection to Al-Masjid an-Nabawi.",
      connections: [
        { to: "MAK", time: "2h 20m" },
        { to: "KAEC", time: "1h 05m" },
        { to: "KAIA", time: "1h 55m" },
        { to: "JED", time: "1h 48m" },
      ],
    },
  ];

  const selectedIndex = stationsData.findIndex((s) => s.id === selectedStation);
  const current = stationsData[selectedIndex >= 0 ? selectedIndex : 0];

  // Auto-play interval to animate train movement across stations
  useEffect(() => {
    if (!isAutoPlaying) return;
    const interval = setInterval(() => {
      setSelectedStation((prev) => {
        const idx = stationsData.findIndex((s) => s.id === prev);
        const nextIdx = (idx + 1) % stationsData.length;
        return stationsData[nextIdx].id;
      });
    }, 4000);
    return () => clearInterval(interval);
  }, [isAutoPlaying]);

  const handleStationClick = (id: string) => {
    setSelectedStation(id);
    setIsAutoPlaying(false);
  };

  return (
    <section className="py-24 bg-[#04160d] text-white overflow-hidden relative">
      {/* Background ambient glow */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#006c35]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-[#059669]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-14"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/20 text-[#34d399] text-xs font-semibold uppercase tracking-widest mb-3">
            <Navigation className="w-3.5 h-3.5 text-[#059669]" />
            <span>{lang === "en" ? "450 KM Western Corridor" : "المسار الغربي 450 كم"}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            {lang === "en" ? "Interactive High-Speed Network Map" : "خريطة شبكة قطار الحرمين السريع"}
          </h2>
          <p className="text-sm text-gray-300 mt-2">
            {lang === "en"
              ? "Click on any station to view travel times, distances, and direct train frequencies."
              : "انقر على أي محطة للاطلاع على أوقات الرحلات، المسافات، ومواعيد القطارات المباشرة."}
          </p>
        </motion.div>

        {/* Outer Container Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          onMouseEnter={() => setIsAutoPlaying(false)}
          onMouseLeave={() => setIsAutoPlaying(true)}
          className="bg-[#061f13] border border-emerald-900/40 rounded-3xl p-6 sm:p-10 backdrop-blur-md shadow-2xl space-y-8"
        >
          {/* ========================================================================= */}
          {/* DEDICATED HIGH SPEED RAIL TRACK (WITH CONTINUOUS ANIMATED BULLET TRAIN) */}
          {/* ========================================================================= */}
          <div className="hidden lg:block relative py-12 px-16 bg-[#04160d] rounded-2xl border border-emerald-900/40 shadow-inner min-h-[170px]">
            {/* Play/Pause Auto Animation Control */}
            <button
              type="button"
              onClick={() => setIsAutoPlaying(!isAutoPlaying)}
              className="absolute top-3 right-4 flex items-center gap-1.5 text-[11px] font-medium text-emerald-400 hover:text-white bg-emerald-950/80 border border-emerald-800/60 px-3 py-1 rounded-full transition-all z-30 shadow-md"
              title={isAutoPlaying ? "Pause auto tour" : "Play auto tour"}
            >
              {isAutoPlaying ? (
                <>
                  <Pause className="w-3 h-3 text-[#34d399]" />
                  <span>{lang === "en" ? "Pause Tour" : "إيقاف مؤقت"}</span>
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 text-[#34d399]" />
                  <span>{lang === "en" ? "Auto Tour" : "جولة تلقائية"}</span>
                </>
              )}
            </button>

            {/* Dedicated Rail Track Inset Area */}
            <div className="relative w-full h-24 my-auto">
              {/* Base Rail Track Line */}
              <div className="absolute top-1/2 left-0 right-0 -translate-y-1/2 h-3 bg-emerald-950 rounded-full border border-emerald-900/60 overflow-hidden shadow-inner">
                {/* Active Glowing Progress Bar */}
                <motion.div
                  initial={{ width: "0%" }}
                  animate={{ width: `${(selectedIndex / (stationsData.length - 1)) * 100}%` }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full bg-gradient-to-r from-[#006c35] via-[#059669] to-[#34d399] shadow-[0_0_20px_rgba(52,211,153,1)]"
                />
              </div>

              {/* Station Nodes positioned at exact percentages: 0%, 25%, 50%, 75%, 100% */}
              {stationsData.map((st, idx) => {
                const isActive = selectedStation === st.id;
                const isPassed = idx <= selectedIndex;
                const pct = (idx / (stationsData.length - 1)) * 100;

                return (
                  <div
                    key={st.id}
                    className="absolute top-1/2 -translate-y-1/2 z-10 -translate-x-1/2"
                    style={{ left: `${pct}%` }}
                  >
                    <button
                      type="button"
                      onClick={() => handleStationClick(st.id)}
                      className="flex flex-col items-center group cursor-pointer focus:outline-none relative"
                    >
                      {/* Kilometer Tag above node */}
                      <span
                        className={`absolute -top-10 text-[10px] font-semibold px-2.5 py-0.5 rounded-full transition-all whitespace-nowrap ${
                          isActive
                            ? "bg-[#006c35] text-white shadow-lg scale-105 border border-emerald-400/50"
                            : isPassed
                            ? "bg-emerald-950 text-[#34d399] border border-emerald-700/50"
                            : "bg-gray-900 text-gray-400 border border-gray-800"
                        }`}
                      >
                        {st.km}
                      </span>

                      {/* Circular Station Node */}
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300 relative ${
                          isActive
                            ? "bg-[#006c35] border-white text-white ring-4 ring-[#006c35]/50 scale-110 shadow-[0_0_15px_rgba(52,211,153,0.8)]"
                            : isPassed
                            ? "bg-[#059669] border-emerald-300 text-white"
                            : "bg-gray-900 border-gray-700 text-gray-500 group-hover:border-emerald-500 group-hover:text-emerald-400"
                        }`}
                      >
                        {isActive ? (
                          <motion.div
                            animate={{ scale: [1, 1.2, 1] }}
                            transition={{ repeat: Infinity, duration: 1.8 }}
                          >
                            <Train className="w-4 h-4 text-white" />
                          </motion.div>
                        ) : (
                          <div className="w-2.5 h-2.5 rounded-full bg-current" />
                        )}
                      </div>

                      {/* Short Station Name under node */}
                      <span
                        className={`absolute -bottom-8 text-[11px] font-bold tracking-wide transition-colors whitespace-nowrap ${
                          isActive ? "text-[#34d399] scale-105" : "text-gray-400 group-hover:text-gray-200"
                        }`}
                      >
                        {lang === "en" ? st.id : st.nameAr.split(" ")[0]}
                      </span>
                    </button>
                  </div>
                );
              })}

              {/* SLIDING BULLET TRAIN CAPSULE (Glides smoothly from point to point) */}
              <motion.div
                className="absolute top-1/2 -translate-y-1/2 z-20 pointer-events-none -translate-x-1/2 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#006c35] via-[#059669] to-[#34d399] text-white shadow-[0_0_24px_rgba(52,211,153,0.95)] border-2 border-white/80"
                animate={{
                  left: `${(selectedIndex / (stationsData.length - 1)) * 100}%`,
                }}
                transition={{
                  type: "spring",
                  stiffness: 70,
                  damping: 14,
                  mass: 0.7,
                }}
              >
                <motion.div
                  animate={{ x: [0, 2, 0] }}
                  transition={{ repeat: Infinity, duration: 0.6, ease: "easeInOut" }}
                >
                  <Train className="w-4 h-4 text-white" />
                </motion.div>
                <span className="text-[11px] font-extrabold font-mono text-white tracking-wider whitespace-nowrap">
                  {stationsData[selectedIndex].id} • 300 KM/H
                </span>
              </motion.div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* STATION CARDS GRID (CLEAN OPAQUE BACKGROUNDS WITH REFINED TYPOGRAPHY) */}
          {/* ========================================================================= */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {stationsData.map((station, index) => {
              const isSelected = selectedStation === station.id;

              return (
                <motion.button
                  key={station.id}
                  type="button"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.08 }}
                  whileHover={{ y: -4 }}
                  onClick={() => handleStationClick(station.id)}
                  className={`text-left p-4 rounded-2xl transition-all duration-200 border flex flex-col justify-between ${
                    isSelected
                      ? "bg-gradient-to-br from-[#006c35] to-[#059669] border-emerald-300 text-white shadow-xl ring-2 ring-emerald-400/30"
                      : "bg-[#08291a] hover:bg-[#0c3924] border-emerald-900/30 text-white"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-emerald-950/70 text-[#34d399]"
                        }`}
                      >
                        {station.km}
                      </span>
                      <div
                        className={`w-3.5 h-3.5 rounded-full border-2 ${
                          isSelected
                            ? "bg-white border-emerald-900"
                            : "bg-gray-700 border-gray-500"
                        }`}
                      />
                    </div>

                    <div className="text-sm font-semibold leading-snug mt-1 text-white tracking-wide">
                      {lang === "en" ? station.nameEn : station.nameAr}
                    </div>

                    <div
                      className={`text-[11px] mt-1 ${
                        isSelected ? "text-emerald-100 font-normal" : "text-gray-400"
                      }`}
                    >
                      {station.highlight}
                    </div>
                  </div>

                  <div className="mt-4 pt-2 border-t border-white/10 flex items-center justify-between text-[10px]">
                    <span className={isSelected ? "font-semibold text-white" : "text-gray-400"}>
                      {station.badge}
                    </span>
                    <Train className={`w-3.5 h-3.5 ${isSelected ? "text-white" : "text-[#34d399]"}`} />
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* ========================================================================= */}
          {/* SELECTED STATION DETAILS BOX */}
          {/* ========================================================================= */}
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="pt-6 border-t border-emerald-900/40 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
          >
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#34d399]" />
                <h3 className="text-lg sm:text-xl font-semibold text-white">
                  {lang === "en" ? current.nameEn : current.nameAr}
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
                {current.desc}
              </p>
            </div>

            {/* Travel Times */}
            <div className="lg:col-span-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#34d399] mb-3">
                {lang === "en" ? "Travel Times From This Station:" : "مدة السفر من هذه المحطة:"}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {current.connections.map((c, i) => {
                  const targetObj = stationsData.find((s) => s.id === c.to);
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        onSelectStationPair(current.id, c.to);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="p-2.5 rounded-xl bg-[#04160d] hover:bg-[#006c35] hover:text-white border border-emerald-900/40 transition-all text-left group"
                    >
                      <div className="text-[10px] text-gray-400 group-hover:text-emerald-100 font-medium truncate">
                        {lang === "en" ? targetObj?.nameEn : targetObj?.nameAr}
                      </div>
                      <div className="text-xs font-semibold text-[#34d399] group-hover:text-white flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        <span>{c.time}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
