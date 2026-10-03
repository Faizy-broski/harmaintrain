"use client";

import React, { useState } from "react";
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
import SearchResultsModal from "@/components/SearchResultsModal";
import {
  BookingSearchData,
  TimetableSearchData,
} from "@/components/BookingWidget";
import { saudiDateISO } from "@/lib/date";

export default function Home() {
  const [activeTab, setActiveTab] = useState<"book" | "timetable" | "manage">("book");
  const [lang, setLang] = useState<"en" | "ar">("en");

  // Modals state
  const [searchModalData, setSearchModalData] = useState<BookingSearchData | null>(null);

  const handleToggleLang = () => {
    setLang((prev) => (prev === "en" ? "ar" : "en"));
  };

  const handleSearchBooking = (data: BookingSearchData) => {
    setSearchModalData(data);
  };

  const handleSearchTimetable = (data: TimetableSearchData) => {
    setSearchModalData({
      tripType: "one-way",
      fromStation: data.fromStation,
      toStation: data.toStation,
      departDate: data.date,
      guests: { adults: 1, children: 0, infants: 0 },
    });
  };

  const handleSelectRoute = (from: string, to: string) => {
    setActiveTab("book");
    setSearchModalData({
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

      {/* Interactive Search Results Modal */}
      {searchModalData && (
        <SearchResultsModal
          key={`${searchModalData.fromStation}-${searchModalData.toStation}-${searchModalData.departDate}`}
          searchData={searchModalData}
          onClose={() => setSearchModalData(null)}
          lang={lang}
        />
      )}

    </div>
  );
}
