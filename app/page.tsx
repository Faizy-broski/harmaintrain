"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import HeroSearch from "@/components/home/HeroSearch";
import { useScrollMotion } from "@/components/home/useScrollMotion";
import {
  AlreadyBookedSection,
  ArriveSection,
  ClassesSection,
  ComfortSection,
  ConfidenceSection,
  CtaBand,
  DeparturesSection,
  ExperiencePill,
  FaqDesignSection,
  JourneysSection,
} from "@/components/home/Sections";
import { BookingSearchData, TimetableSearchData } from "@/components/BookingWidget";

export default function Home() {
  useScrollMotion();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"book" | "timetable" | "manage">("book");
  const [lang, setLang] = useState<"en" | "ar">("en");
  // Stays true from the click until /results has actually rendered — drives the Search button spinner,
  // since that page waits on HHR's live timetable and otherwise the click looks like it did nothing.
  const [searching, startSearch] = useTransition();

  const handleToggleLang = () => setLang((prev) => (prev === "en" ? "ar" : "en"));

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

  const handleSearchTimetable = (data: TimetableSearchData) => {
    goToResults({
      tripType: "one-way",
      fromStation: data.fromStation,
      toStation: data.toStation,
      departDate: data.date,
      guests: { adults: 1, children: 0, infants: 0 },
    });
  };

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="flex min-h-screen flex-col bg-white selection:bg-[var(--ht-gold)]/25 selection:text-[var(--ht-primary)]">
      <Navbar lang={lang} onToggleLang={handleToggleLang} onSelectTab={setActiveTab} />

      <main className="flex-1">
        <HeroSearch
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onSearchBooking={goToResults}
          onSearchTimetable={handleSearchTimetable}
          lang={lang}
          searching={searching}
        />
        <JourneysSection />
        <ExperiencePill />
        <ComfortSection />
        <ClassesSection />
        <ConfidenceSection />
        <DeparturesSection />
        <AlreadyBookedSection />
        <ArriveSection />
        <FaqDesignSection />
        <CtaBand />
      </main>

      <Footer lang={lang} />
    </div>
  );
}
