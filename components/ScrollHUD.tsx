"use client";

import React, { useState } from "react";
import { motion, useScroll, useSpring, useMotionValueEvent } from "framer-motion";
import { Train, Zap } from "lucide-react";

interface ScrollHUDProps {
  lang: "en" | "ar";
}

export default function ScrollHUD({ lang }: ScrollHUDProps) {
  const { scrollYProgress } = useScroll();

  // Smooth scroll spring for liquid progress bar
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  const [speed, setSpeed] = useState(0);
  const [km, setKm] = useState(0);
  const [stationName, setStationName] = useState(
    lang === "en" ? "Makkah Al-Mukarramah" : "مكة المكرمة"
  );
  const [isVisible, setIsVisible] = useState(false);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    // Speed calculation
    const calculatedSpeed = Math.round(v < 0.2 ? v * 5 * 300 : 300);
    setSpeed(calculatedSpeed);

    // Km calculation
    const calculatedKm = Math.round(v * 450);
    setKm(calculatedKm);

    // Station name calculation
    if (v < 0.2) {
      setStationName(lang === "en" ? "Makkah Al-Mukarramah" : "مكة المكرمة");
    } else if (v < 0.4) {
      setStationName(lang === "en" ? "Jeddah (Al-Sulaimaniyah)" : "جدة (السليمانية)");
    } else if (v < 0.6) {
      setStationName(lang === "en" ? "King Abdulaziz Airport" : "مطار جدة الدولي");
    } else if (v < 0.8) {
      setStationName(lang === "en" ? "King Abdullah Economic City" : "مدينة الملك عبدالله");
    } else {
      setStationName(lang === "en" ? "Madinah Al-Munawwarah" : "المدينة المنورة");
    }

    // Visibility toggle when scrolled past header
    setIsVisible(v > 0.05);
  });

  return (
    <div className="fixed top-0 left-0 right-0 z-50 pointer-events-none">
      {/* Scroll Progress Bar Track */}
      <div className="w-full h-1 bg-[#04160d]/40 backdrop-blur-sm relative">
        <motion.div
          style={{ scaleX }}
          className="h-full bg-gradient-to-r from-[#006c35] via-[#059669] to-[#34d399] origin-left shadow-[0_0_12px_rgba(0,108,53,0.8)]"
        />
      </div>

      {/* Floating HUD Pill Indicator */}
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="pointer-events-auto absolute top-3 right-4 sm:right-8 bg-[#04160d]/90 text-white backdrop-blur-md px-3.5 py-1.5 rounded-full border border-emerald-500/20 shadow-2xl flex items-center gap-3 text-xs font-semibold animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <div className="flex items-center gap-1.5 text-[#34d399]">
            <Zap className="w-3.5 h-3.5 fill-[#34d399] animate-bounce" />
            <span className="font-mono font-bold text-xs">{speed} km/h</span>
          </div>

          <span className="w-px h-3.5 bg-white/20" />

          <div className="flex items-center gap-1.5 text-gray-300 text-[11px] truncate max-w-[140px] sm:max-w-none">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            <span>{stationName}</span>
            <span className="font-mono text-gray-400">({km} km)</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}
