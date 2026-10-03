"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Sparkles, Zap } from "lucide-react";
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
}

export default function HeroBanner({
  activeTab,
  onTabChange,
  onSearchBooking,
  onSearchTimetable,
  lang,
}: HeroBannerProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Scroll Parallax hooks
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "25%"]);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.15]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.2]);

  const slides = [
    {
      id: "luxury-travel",
      type: "promo",
      bgImage: "/images/saudi_bullet_train.jpg",
      title: lang === "en" ? "Travel in Premium Luxury & Comfort" : "سافر بأسلوب فاخر ومستوى عالٍ من الراحة",
      subtitle: lang === "en" ? "Business & Economy Class Excellence" : "تميز في درجة الأعمال والدرجة الاقتصادية",
      badge: lang === "en" ? "Official Haramain High Speed Rail" : "قطار الحرمين السريع الرسمي",
      tag: lang === "en" ? "Premium Service" : "خدمة فاخرة",
      discount: "VIP",
      bullets: [
        lang === "en" ? "Spacious reclining leather seating" : "مقاعد جلدية فاخرة مريحة وقابلة للإمالة",
        lang === "en" ? "Generous baggage allowances included" : "سعة أمتعة ميسرة مشمولة مع التذكرة",
        lang === "en" ? "Onboard cafeteria & refreshment services" : "كافيتريا ومأكولات خفيفة على متن القطار",
      ],
    },
    {
      id: "speed-300",
      type: "experience",
      bgImage: "/images/saudi_bullet_train.jpg",
      title: lang === "en" ? "Experience 300 km/h High-Speed Travel" : "عِش تجربة السفر بسرعة 300 كم/ساعة",
      subtitle: lang === "en" ? "Connecting Makkah, Madinah, Jeddah & KAEC" : "نربط مكة والمدينة وجدة ومدينة الملك عبدالله",
      badge: lang === "en" ? "Safe, Eco-friendly & Comfortable" : "آمن، صديق للبيئة وفائق الراحة",
      tag: lang === "en" ? "300 KM/H" : "300 كم/س",
      discount: "FAST",
      bullets: [
        lang === "en" ? "Makkah to Madinah in just 2h 20m" : "من مكة إلى المدينة في ساعتين و20 دقيقة فقط",
        lang === "en" ? "Free Onboard Wi-Fi & Infotainment" : "واي فاي وترفيه مجاني على متن القطار",
        lang === "en" ? "World-Class Spanish Talgo 350 Fleet" : "أسطول قطارات تالغو 350 الإسبانية الفاخرة",
      ],
    },
  ];

  // Auto rotate slides
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 9000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const slide = slides[currentSlide];

  return (
    <div ref={containerRef} className="relative w-full overflow-hidden bg-[#1e2329]">
      {/* Visual Hero Area with Parallax Scroll */}
      <div className="relative w-full min-h-[480px] sm:min-h-[520px] lg:min-h-[560px] flex items-center">
        {/* Background Image with Parallax Movement */}
        <motion.div style={{ y: bgY, scale: bgScale }} className="absolute inset-0 z-0 origin-center">
          <Image
            src={slide.bgImage}
            alt="Haramain High Speed Train"
            fill
            priority
            className="object-cover object-center transition-all duration-1000"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-black/70 sm:from-transparent sm:via-black/30 sm:to-black/60" />
          <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#14171a] via-[#14171a]/60 to-transparent" />
        </motion.div>

        {/* Hero Promotional Content Overlay */}
        <motion.div
          style={{ y: textY, opacity }}
          className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-8 pb-32"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              {/* Left Column: Big 3D HHR & Premium Service Badge */}
              <div className="lg:col-span-6 flex items-center justify-start gap-4 sm:gap-6">
                {slide.id === "luxury-travel" ? (
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    transition={{ type: "spring", stiffness: 200 }}
                    className="relative flex flex-col items-start select-none cursor-pointer"
                  >
                    <div className="relative">
                      <span
                        className="text-7xl sm:text-9xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-[#ffffff] via-[#6ee7b7] to-[#059669] drop-shadow-[0_10px_25px_rgba(0,0,0,0.8)]"
                        style={{
                          WebkitTextStroke: "2.5px rgba(255, 255, 255, 0.85)",
                        }}
                      >
                        HHR
                      </span>

                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.2, type: "spring" }}
                        className="absolute -bottom-3 left-4 sm:left-10 bg-gradient-to-r from-[#006c35] to-[#059669] text-white px-4 py-1.5 rounded-md font-bold text-xs sm:text-sm tracking-wide shadow-lg border border-white/30 flex items-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#34d399]" />
                        <span>{slide.tag}</span>
                      </motion.div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    transition={{ type: "spring", stiffness: 200 }}
                    className="relative flex flex-col items-start select-none"
                  >
                    <div className="relative">
                      <span
                        className="text-6xl sm:text-8xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-white via-[#6ee7b7] to-[#059669] drop-shadow-[0_10px_25px_rgba(0,0,0,0.8)]"
                        style={{
                          WebkitTextStroke: "2px rgba(255, 255, 255, 0.85)",
                        }}
                      >
                        300 <span className="text-3xl sm:text-5xl font-bold">KM/H</span>
                      </span>

                      <div className="absolute -bottom-3 left-4 bg-gradient-to-r from-[#006c35] to-[#059669] text-white px-4 py-1.5 rounded-md font-bold text-xs sm:text-sm tracking-wide shadow-lg border border-white/30 flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-[#34d399]" />
                        <span>{lang === "en" ? "Fastest in Middle East" : "الأسرع في الشرق الأوسط"}</span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Right Column: Promotional Text & Offer Details */}
              <div className="lg:col-span-6 text-white space-y-3 lg:text-left drop-shadow-md">
                <motion.h1
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 }}
                  className="text-2xl sm:text-4xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight"
                >
                  {slide.title}
                </motion.h1>

                <p className="text-base sm:text-xl font-medium text-[#34d399]">
                  {slide.subtitle}
                </p>

                <div className="pt-1">
                  <span className="inline-block bg-gradient-to-r from-[#006c35] via-[#059669] to-[#006c35] text-white px-4 py-1.5 rounded-md font-bold text-xs sm:text-sm shadow-md border border-white/20">
                    {slide.badge}
                  </span>
                </div>

                <ul className="pt-2 space-y-1.5 text-xs sm:text-sm text-white/90">
                  {slide.bullets.map((bullet, idx) => (
                    <motion.li
                      key={idx}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.2 + idx * 0.1 }}
                      className="flex items-center gap-2"
                    >
                      <span className="w-2 h-2 rounded-full bg-[#34d399] flex-shrink-0" />
                      <span>{bullet}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* Slide Indicators */}
        <div className="absolute right-6 top-6 z-20 hidden sm:flex items-center gap-2">
          {slides.map((s, index) => (
            <button
              key={s.id}
              onClick={() => setCurrentSlide(index)}
              className={`h-2 rounded-full transition-all duration-300 ${
                currentSlide === index ? "w-8 bg-gradient-to-r from-[#006c35] to-[#059669]" : "w-2 bg-white/50 hover:bg-white"
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
          <div className="ml-3 flex items-center gap-1">
            <button
              onClick={() =>
                setCurrentSlide((prev) => (prev === 0 ? slides.length - 1 : prev - 1))
              }
              className="p-1 rounded-full bg-black/40 hover:bg-black/60 text-white transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentSlide((prev) => (prev + 1) % slides.length)}
              className="p-1 rounded-full bg-black/40 hover:bg-black/60 text-white transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Floating Booking Widget with Entrance Spring Animation */}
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
        />
      </motion.div>
    </div>
  );
}
