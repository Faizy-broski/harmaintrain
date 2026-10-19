"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import HeroBanner from "@/components/HeroBanner";
import LiveStatusStrip from "@/components/LiveStatusStrip";
import AboutSection from "@/components/AboutSection";
import StationHighlights from "@/components/StationHighlights";
import GuidelinesSection from "@/components/GuidelinesSection";
import TravelTipsSection from "@/components/TravelTipsSection";
import FaqSection from "@/components/FaqSection";
import LastHero from "@/components/LastHero";
import Footer from "@/components/Footer";
import {
  BookingSearchData,
  TimetableSearchData,
} from "@/components/BookingWidget";

export default function Home() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"book" | "timetable" | "manage">("book");
  const [lang, setLang] = useState<"en" | "ar">("en");
  // Stays true from the click until /results has actually rendered — drives the Search button spinner,
  // since that page waits on HHR's live timetable and otherwise the click looks like it did nothing.
  const [searching, startSearch] = useTransition();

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
    startSearch(() => router.push(`/results?${qs.toString()}`));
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

  const scrollToHeroBooking = (tab: "book" | "timetable" | "manage" = "book") => {
    setActiveTab(tab);
    window.scrollTo({ top: 120, behavior: "smooth" });
  };

  return (
    <div
      dir={lang === "ar" ? "rtl" : "ltr"}
      className="min-h-screen flex flex-col bg-white selection:bg-[#006c35]/20 selection:text-[#006c35]"
    >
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
          searching={searching}
        />

        {/* 4. Live Speed & Operating Network Strip */}
        <LiveStatusStrip lang={lang} />

        {/* 5. Iconic Architectural Station Hubs */}
        <StationHighlights lang={lang} />

        {/* 6. Passenger Frequently Asked Questions */}
        <FaqSection lang={lang} />

        {/* 7. LAST HERO (Pre-Footer Closing Hero with Illuminated Station & CTA) */}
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
