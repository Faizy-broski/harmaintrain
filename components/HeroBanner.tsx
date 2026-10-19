"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import BookingWidget, {
  BookingSearchData,
  TimetableSearchData,
} from "./BookingWidget";

interface HeroBannerProps {
  activeTab: "book" | "timetable" | "manage";
  onTabChange: (tab: "book" | "timetable" | "manage") => void;
  onSearchBooking: (data: BookingSearchData) => void;
  onSearchTimetable: (data: TimetableSearchData) => void;
  lang: "en" | "ar";
  searching?: boolean;
}

/**
 * Two full-bleed slides, no text laid over either — matching the reference site's own hero. Both
 * use object-cover so the photo always fills the full viewport width edge-to-edge; the welcome
 * banner's own "Welcome" headline and multilingual greetings sit centered in the artwork with
 * enough margin that a centered crop keeps them intact at ordinary viewport widths. The booking
 * widget is the only thing overlapping either one, floating at the bottom edge.
 */
const SLIDES = [
  { id: "welcome", src: "/images/HHR_Welcome_Banner_Eng_June2026.jpeg" },
  { id: "station", src: "/images/Makkah with green light.jpg" },
];

export default function HeroBanner({
  activeTab,
  onTabChange,
  onSearchBooking,
  onSearchTimetable,
  lang,
  searching = false,
}: HeroBannerProps) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setCurrent((prev) => (prev + 1) % SLIDES.length), 7000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative w-full overflow-hidden bg-[#fbf7ee]">
      <div className="relative w-full min-h-[320px] sm:min-h-[440px] lg:min-h-[560px]">
        <AnimatePresence mode="sync">
          {SLIDES.map(
            (slide, i) =>
              i === current && (
                <motion.div
                  key={slide.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.8 }}
                  className="absolute inset-0"
                >
                  <Image src={slide.src} alt="" fill priority={i === 0} className="object-cover object-center" />
                  <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/40 to-transparent" />
                </motion.div>
              )
          )}
        </AnimatePresence>

        {/* Slide indicators — kept clear of the floating booking widget's row (it overlaps this
            container's full width near the bottom, even where its card isn't visually drawn). */}
        <div className="absolute right-4 top-4 z-10 flex items-center gap-2">
          {SLIDES.map((slide, i) => (
            <button
              key={slide.id}
              onClick={() => setCurrent(i)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                current === i ? "w-6 bg-[#b8923e]" : "w-1.5 bg-white/70 hover:bg-white"
              }`}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
          <button
            onClick={() => setCurrent((prev) => (prev === 0 ? SLIDES.length - 1 : prev - 1))}
            className="p-1 rounded-full bg-black/30 hover:bg-black/50 text-white transition-colors"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setCurrent((prev) => (prev + 1) % SLIDES.length)}
            className="p-1 rounded-full bg-black/30 hover:bg-black/50 text-white transition-colors"
            aria-label="Next slide"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Gold divider, echoing the top bar's gold chrome carrying through the page */}
      <div className="relative h-1.5 w-full bg-hhr-gold-gradient" />

      {/* Floating Booking Widget */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, type: "spring", stiffness: 120 }}
        className="relative z-30 -mt-24 sm:-mt-28 pb-10"
      >
        <BookingWidget
          activeTab={activeTab}
          onTabChange={onTabChange}
          onSearchBooking={onSearchBooking}
          onSearchTimetable={onSearchTimetable}
          lang={lang}
          searching={searching}
        />
      </motion.div>
    </div>
  );
}
