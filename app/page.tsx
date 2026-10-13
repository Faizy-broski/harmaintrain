"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import ScrollHUD from "@/components/ScrollHUD";
import HeroBanner from "@/components/HeroBanner";
import LiveStatusStrip from "@/components/LiveStatusStrip";
import AboutSection from "@/components/AboutSection";
import TravelClasses from "@/components/TravelClasses";
import RouteMapSection from "@/components/RouteMapSection";
import PilgrimServices from "@/components/PilgrimServices";
import StationHighlights from "@/components/StationHighlights";
import ServicesSection from "@/components/ServicesSection";
import GuidelinesSection from "@/components/GuidelinesSection";
import TravelTipsSection from "@/components/TravelTipsSection";
import FaqSection from "@/components/FaqSection";
import LastHero from "@/components/LastHero";
import Footer from "@/components/Footer";
import {
  BookingSearchData,
  TimetableSearchData,
} from "@/components/BookingWidget";
import { saudiDateISO } from "@/lib/date";

export default function Home() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"book" | "timetable" | "manage">("book");
  const [lang, setLang] = useState<"en" | "ar">("en");

  const handleToggleLang = () => {
    setLang((prev) => (prev === "en" ? "ar" : "en"));
  };

  // A real page navigation (see app/results/page.tsx), not a modal — it server-renders the first
  // page of results, so there's no client fetch/loading spinner on arrival.
  const goToResults = (data: BookingSearchData) => {
    const qs = new URLSearchParams({
      from: data.fromStation,
      to: data.toStation,
      date: data.departDate,
      tripType: data.tripType,
      adults: String(data.guests.adults),
      children: String(data.guests.children),
      infants: String(data.guests.infants),
      lang,
    });
    if (data.tripType === "round-trip" && data.returnDate) qs.set("returnDate", data.returnDate);
    router.push(`/results?${qs.toString()}`);
  };

  const handleSearchBooking = (data: BookingSearchData) => {
    goToResults(data);
  };

  const handleSearchTimetable = (data: TimetableSearchData) => {
    goToResults({
      tripType: "one-way",
      fromStation: data.fromStation,
      toStation: data.toStation,
      departDate: data.date,
      guests: { adults: 1, children: 0, infants: 0 },
    });
  };

  const handleSelectRoute = (from: string, to: string) => {
    setActiveTab("book");
    goToResults({
      tripType: "one-way",
      fromStation: from,
      toStation: to,
      departDate: saudiDateISO(),
      guests: { adults: 1, children: 0, infants: 0 },
    });
  };

  const scrollToHeroBooking = (tab: "book" | "timetable" | "manage" = "book") => {
    setActiveTab(tab);
    window.scrollTo({ top: 120, behavior: "smooth" });
  };

  return (
    <div
      dir={lang === "ar" ? "rtl" : "ltr"}
      className="min-h-screen flex flex-col bg-white selection:bg-[#006c35]/20 selection:text-[#006c35]"
    >
      {/* Scroll HUD Speedometer & Route Progress bar */}
      <ScrollHUD lang={lang} />

      {/* 1. Official Top Utility Bar */}
      <TopBar
        onSelectTab={scrollToHeroBooking}
        lang={lang}
        onToggleLang={handleToggleLang}
      />

      {/* 2. Main Navigation Header */}
      <Navbar lang={lang} onSelectTab={scrollToHeroBooking} />

      {/* 3. Main Hero Banner & Floating Angled Booking Engine */}
      <main className="flex-1">
        <HeroBanner
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onSearchBooking={handleSearchBooking}
          onSearchTimetable={handleSearchTimetable}
          lang={lang}
        />

        {/* 4. Live Speed & Operating Network Strip */}
        <LiveStatusStrip lang={lang} />

        {/* 5. Travel Experience & Cabin Classes (Business vs Economy) */}
        <TravelClasses lang={lang} />

        {/* 6. Interactive 450 KM High-Speed Rail Network Map */}
        <RouteMapSection onSelectStationPair={handleSelectRoute} lang={lang} />

        {/* 7. Dedicated Pilgrim & Umrah / Hajj Services */}
        <PilgrimServices lang={lang} />

        {/* 8. Iconic Architectural Station Hubs */}
        <StationHighlights lang={lang} />

        {/* 9. On-Board Hospitality & Amenities */}
        <ServicesSection lang={lang} />

        {/* 10. Passenger Frequently Asked Questions */}
        <FaqSection lang={lang} />

        {/* 11. LAST HERO (Pre-Footer Closing Hero with Illuminated Station & CTA) */}
        <LastHero
          onBookNow={() => scrollToHeroBooking("book")}
          onViewTimetable={() => scrollToHeroBooking("timetable")}
          lang={lang}
        />
      </main>

      {/* 15. Official Footer */}
      <Footer lang={lang} />
    </div>
  );
}
