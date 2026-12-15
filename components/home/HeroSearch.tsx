"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  ArrowRight,
  Briefcase,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Loader2,
  Minus,
  Plus,
  ShieldCheck,
  Ticket,
  TrainFront,
  User,
  Users,
} from "lucide-react";
import { saudiDateISO } from "@/lib/date";
import { lookupBookingAction } from "@/app/my-booking/actions";
import { MAX_SEATS_PER_REQUEST } from "@/lib/requestSchema";
import { STATIONS } from "@/lib/hhr/stationNames";
import type { BookingSearchData, TimetableSearchData } from "@/components/BookingWidget";

type Tab = "book" | "timetable" | "manage";

interface HeroSearchProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  onSearchBooking: (data: BookingSearchData) => void;
  onSearchTimetable: (data: TimetableSearchData) => void;
  lang: "en" | "ar";
  searching?: boolean;
}

const stationName = (s: (typeof STATIONS)[number], lang: "en" | "ar") =>
  lang === "ar" ? s.nameAr : s.nameEn.split(" (")[0];

const fieldLabel = "mb-2 block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ht-primary)]";
const pill =
  "flex h-14 w-full items-center gap-3 rounded-full border border-slate-200 bg-[#fafbfc] px-5 text-[15px] text-slate-700 outline-none transition focus-within:border-[var(--ht-primary)] focus-within:bg-white hover:border-slate-300";

export default function HeroSearch({
  activeTab,
  onTabChange,
  onSearchBooking,
  onSearchTimetable,
  lang,
  searching = false,
}: HeroSearchProps) {
  const en = lang === "en";
  const [tripType, setTripType] = useState<"one-way" | "round-trip">("round-trip");
  const [fromStation, setFromStation] = useState("MAK");
  const [toStation, setToStation] = useState("MAD");
  const [departDate, setDepartDate] = useState(() => saudiDateISO());
  const [returnDate, setReturnDate] = useState(() => saudiDateISO(3));
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  const [guestsOpen, setGuestsOpen] = useState(false);
  const guestsRef = useRef<HTMLDivElement>(null);
  const [submittedTab, setSubmittedTab] = useState<Tab | null>(null);
  const isSearching = searching || submittedTab === activeTab;
  const today = saudiDateISO();

  useEffect(() => {
    if (!guestsOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!guestsRef.current?.contains(e.target as Node)) setGuestsOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [guestsOpen]);

  // The return date can never be before the departure date.
  const effectiveReturn = returnDate < departDate ? departDate : returnDate;

  // Warm the live timetable while the visitor is still on the form: once the stations and dates have
  // settled, ask the server for the same legs the results page will need. The answer is discarded;
  // it only fills the server's cache, so pressing Search finds the trains ready instead of waiting
  // on HHR. Each leg is asked for at most once per page view.
  const warmed = useRef(new Set<string>());
  useEffect(() => {
    if (!fromStation || !toStation || fromStation === toStation) return;
    const legs = [[fromStation, toStation, departDate]];
    if (tripType === "round-trip") legs.push([toStation, fromStation, effectiveReturn]);
    const timer = setTimeout(() => {
      for (const [from, to, date] of legs) {
        const key = `${from}|${to}|${date}`;
        if (warmed.current.has(key)) continue;
        warmed.current.add(key);
        fetch(`/api/timetable?from=${from}&to=${to}&date=${date}`, { priority: "low" } as RequestInit).catch(() => {});
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [fromStation, toStation, departDate, effectiveReturn, tripType]);

  const passengers = adults + children + infants;
  const passengerLabel = en
    ? `${passengers} ${passengers === 1 ? "Passenger" : "Passengers"}`
    : `${passengers} ${passengers === 1 ? "مسافر" : "مسافرين"}`;

  const swap = () => {
    setFromStation(toStation);
    setToStation(fromStation);
  };

  const sameStation = () => {
    if (fromStation !== toStation) return false;
    alert(en ? "Departure and destination stations cannot be the same." : "لا يمكن أن تكون محطة المغادرة والوصول متطابقتين.");
    return true;
  };

  const submitBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSearching || sameStation()) return;
    setSubmittedTab(activeTab);
    onSearchBooking({
      tripType,
      fromStation,
      toStation,
      departDate,
      returnDate: tripType === "round-trip" ? effectiveReturn : undefined,
      guests: { adults, children, infants },
    });
  };

  const submitTimetable = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSearching || sameStation()) return;
    setSubmittedTab(activeTab);
    onSearchTimetable({ fromStation, toStation, date: departDate });
  };

  const stationSelect = (value: string, onChange: (v: string) => void, label: string, icon: React.ReactNode) => (
    <label className="block">
      <span className={fieldLabel}>{label}</span>
      <span className={`${pill} relative`}>
        {icon}
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full cursor-pointer appearance-none bg-transparent pr-6 outline-none"
        >
          {STATIONS.map((s) => (
            <option key={s.id} value={s.id}>
              {stationName(s, lang)}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-5 h-4 w-4 text-slate-400" />
      </span>
    </label>
  );

  const dateField = (value: string, onChange: (v: string) => void, label: string, min: string) => (
    <label className="block">
      <span className={fieldLabel}>{label}</span>
      <span className={pill}>
        <input
          type="date"
          value={value}
          min={min}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className="ht-date relative w-full cursor-pointer bg-transparent outline-none"
          required
        />
        <Calendar className="ht-date-icon pointer-events-none h-4 w-4 shrink-0 text-slate-500" />
      </span>
    </label>
  );

  const searchButton = (text: string) => (
    <button
      type="submit"
      disabled={isSearching}
      aria-busy={isSearching}
      className="flex h-14 w-full items-center justify-center gap-3 rounded-full bg-[var(--ht-primary)] text-[15px] font-semibold text-white transition hover:bg-[var(--ht-primary-hover)] disabled:cursor-wait disabled:opacity-75"
    >
      {isSearching ? (en ? "Searching…" : "جارٍ البحث…") : text}
      {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
    </button>
  );

  const stepper = (label: string, hint: string, value: number, dec: () => void, inc: () => void, decOff: boolean, incOff: boolean) => (
    <div className="flex items-center justify-between border-b border-slate-100 py-3 last:border-b-0">
      <div>
        <div className="text-[14px] font-semibold text-[var(--ht-primary)]">{label}</div>
        <div className="text-[11px] text-slate-400">{hint}</div>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={dec}
          disabled={decOff}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:border-[var(--ht-primary)] disabled:opacity-30"
          aria-label={`${label} −`}
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-4 text-center text-[14px] font-semibold">{value}</span>
        <button
          type="button"
          onClick={inc}
          disabled={incOff}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:border-[var(--ht-primary)] disabled:opacity-30"
          aria-label={`${label} +`}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );

  // On phones the three tabs share the card's width equally with short labels; from sm up they use the full design.
  const tabBtn = (tab: Tab, icon: React.ReactNode, text: string, short: string) => {
    const label = (
      <>
        <span className="sm:hidden">{short}</span>
        <span className="hidden sm:inline">{text}</span>
      </>
    );
    return activeTab === tab ? (
      <button
        type="button"
        onClick={() => onTabChange(tab)}
        className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-t-[20px] bg-[var(--ht-primary)] px-3 py-3.5 text-[14px] font-semibold text-white sm:flex-none sm:gap-3 sm:rounded-t-[28px] sm:px-8 sm:py-5 sm:text-[17px]"
        aria-pressed
      >
        {icon}
        {label}
      </button>
    ) : (
      <button
        type="button"
        onClick={() => onTabChange(tab)}
        className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-2 py-3.5 text-[13px] text-slate-600 transition hover:text-[var(--ht-primary)] sm:flex-none sm:gap-2 sm:px-5 sm:py-4 sm:text-[14px]"
        aria-pressed={false}
      >
        {icon}
        {label}
      </button>
    );
  };

  return (
    <section id="booking" className="relative bg-white">
      {/* Photograph: the whole train, minarets and dome. 690px tall like the design, with the card overlapping its lower part. */}
      <div data-scrub="top" className="relative min-h-[620px] overflow-hidden lg:h-[690px]">
        <Image
          src="/site/hero.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="ht-hero-img select-none object-cover object-[72%_top] lg:object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/90 via-white/75 to-white/5 lg:hidden" />
        <div className="ht-hero-copy relative mx-auto max-w-[1304px] px-5 pb-48 pt-14 sm:px-8 md:pt-20 lg:pb-0 lg:pt-[112px]">
          <div className="ht-rise flex items-center gap-4">
            <span className="h-px w-8 shrink-0 bg-[var(--ht-primary)] sm:w-10" />
            <span className="ht-eyebrow text-[var(--ht-primary)]">
              {en ? "Makkah · Jeddah · KAEC · Madinah" : "مكة · جدة · كاك · المدينة"}
            </span>
          </div>
          <h1 className="ht-rise ht-display mt-5 text-[clamp(2.4rem,6.1vw,5.5rem)] sm:mt-6 text-[var(--ht-primary)]">
            {en ? (
              <>
                Travel between
                <br />
                <em>the holy cities</em>
              </>
            ) : (
              <>
                سافر بين
                <br />
                <em>المدينتين المقدستين</em>
              </>
            )}
          </h1>
          <p className="ht-rise mt-5 max-w-[540px] text-[15px] leading-7 text-slate-800 sm:mt-7 sm:text-[17px] sm:leading-8 sm:text-slate-700">
            {en
              ? "Fast, comfortable and convenient journeys between Makkah, Madinah, Jeddah and King Abdullah Economic City."
              : "رحلات سريعة ومريحة بين مكة المكرمة والمدينة المنورة وجدة ومدينة الملك عبدالله الاقتصادية."}
          </p>
        </div>
      </div>

      {/* Booking card, overlapping the hero */}
      <div className="ht-rise ht-rise-card relative z-20 mx-auto -mt-[150px] max-w-[1304px] px-5 sm:px-8 lg:-mt-[205px]">
        <div className="flex items-end rounded-t-[20px] bg-white sm:rounded-none sm:bg-transparent">
          {tabBtn("book", <Ticket className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />, en ? "Book a Ticket" : "احجز تذكرة", en ? "Book" : "احجز")}
          <div
            className={`flex flex-[2] items-center divide-x divide-slate-200 rounded-t-[20px] bg-white sm:flex-none sm:rounded-t-[24px] ${
              activeTab === "book" ? "sm:-ml-4 sm:pl-4" : ""
            }`}
          >
            {tabBtn("manage", <Briefcase className="h-4 w-4 shrink-0" />, en ? "Manage Booking" : "إدارة الحجز", en ? "Manage" : "إدارة")}
            {tabBtn("timetable", <Clock className="h-4 w-4 shrink-0" />, en ? "Timetable" : "الجدول", en ? "Timetable" : "الجدول")}
          </div>
        </div>

        <div
          id="manage"
          className="rounded-b-[28px] bg-white p-5 shadow-[0_30px_80px_-20px_rgba(6,35,56,0.25)] sm:rounded-b-[40px] sm:rounded-tr-[40px] sm:p-8 lg:rounded-tl-none"
        >
          {activeTab === "book" && (
            <form onSubmit={submitBooking} className="space-y-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="inline-flex rounded-full border border-slate-200 bg-[#fafbfc] p-1" role="radiogroup">
                  {(["one-way", "round-trip"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      role="radio"
                      aria-checked={tripType === t}
                      onClick={() => setTripType(t)}
                      className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-[14px] transition ${
                        tripType === t ? "bg-white font-semibold text-[var(--ht-primary)] shadow-sm" : "text-slate-500"
                      }`}
                    >
                      {tripType === t && <Check className="h-4 w-4" />}
                      {t === "one-way" ? (en ? "One Way" : "ذهاب فقط") : en ? "Round Trip" : "ذهاب وعودة"}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 text-[14px] text-slate-500">
                  <ShieldCheck className="h-4 w-4" />
                  {en ? "Secure booking · Instant confirmation" : "حجز آمن · تأكيد فوري"}
                </div>
              </div>

              <div
                className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
                  tripType === "round-trip" ? "lg:grid-cols-5" : "lg:grid-cols-4"
                }`}
              >
                {stationSelect(fromStation, setFromStation, en ? "From" : "من", <TrainFront className="h-5 w-5 shrink-0 text-[var(--ht-primary)]" />)}
                <div className="relative">
                  {stationSelect(toStation, setToStation, en ? "To" : "إلى", <TrainFront className="h-5 w-5 shrink-0 text-[var(--ht-primary)]" />)}
                  <button
                    type="button"
                    onClick={swap}
                    className="absolute -left-[22px] top-[38px] z-10 hidden h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-[var(--ht-primary)] shadow-sm transition hover:bg-slate-50 lg:flex"
                    aria-label={en ? "Swap stations" : "تبديل المحطات"}
                  >
                    ⇄
                  </button>
                </div>
                {dateField(departDate, setDepartDate, en ? "Departure" : "المغادرة", today)}
                {tripType === "round-trip" && dateField(effectiveReturn, setReturnDate, en ? "Return" : "العودة", departDate)}

                <div ref={guestsRef} className="relative">
                  <span className={fieldLabel}>{en ? "Passengers" : "المسافرون"}</span>
                  <button
                    type="button"
                    onClick={() => setGuestsOpen((v) => !v)}
                    aria-expanded={guestsOpen}
                    className={`${pill} justify-between text-left`}
                  >
                    <span className="flex items-center gap-3">
                      <Users className="h-5 w-5 text-[var(--ht-primary)]" />
                      {passengerLabel}
                    </span>
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  </button>
                  {guestsOpen && (
                    <div className="absolute right-0 top-full z-40 mt-2 w-72 rounded-3xl border border-slate-100 bg-white p-5 shadow-2xl">
                      {stepper(
                        en ? "Adults" : "بالغون",
                        en ? "12+ years" : "12 سنة فأكثر",
                        adults,
                        () => {
                          const next = Math.max(1, adults - 1);
                          setAdults(next);
                          if (infants > next) setInfants(next);
                        },
                        () => setAdults(adults + 1),
                        adults <= 1,
                        adults + children >= MAX_SEATS_PER_REQUEST
                      )}
                      {stepper(
                        en ? "Children" : "أطفال",
                        en ? "2 – 11 years" : "2 – 11 سنة",
                        children,
                        () => setChildren(Math.max(0, children - 1)),
                        () => setChildren(children + 1),
                        children <= 0,
                        adults + children >= MAX_SEATS_PER_REQUEST
                      )}
                      {stepper(
                        en ? "Infants" : "رضع",
                        en ? "Under 2 · max 1 per adult" : "أقل من سنتين · رضيع لكل بالغ",
                        infants,
                        () => setInfants(Math.max(0, infants - 1)),
                        () => setInfants(infants + 1),
                        infants <= 0,
                        infants >= adults
                      )}
                      <button
                        type="button"
                        onClick={() => setGuestsOpen(false)}
                        className="mt-4 h-11 w-full rounded-full bg-[var(--ht-primary)] text-[14px] font-semibold text-white"
                      >
                        {en ? "Apply" : "تأكيد"}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {searchButton(en ? "Search Trains" : "ابحث عن القطارات")}
            </form>
          )}

          {activeTab === "timetable" && (
            <form onSubmit={submitTimetable} className="space-y-7">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {stationSelect(fromStation, setFromStation, en ? "From" : "من", <TrainFront className="h-5 w-5 shrink-0 text-[var(--ht-primary)]" />)}
                {stationSelect(toStation, setToStation, en ? "To" : "إلى", <TrainFront className="h-5 w-5 shrink-0 text-[var(--ht-primary)]" />)}
                {dateField(departDate, setDepartDate, en ? "Date" : "التاريخ", today)}
              </div>
              {searchButton(en ? "View Timetable" : "عرض الجدول")}
            </form>
          )}

          {activeTab === "manage" && (
            <form action={lookupBookingAction} className="space-y-7">
              <input type="hidden" name="lang" value={lang} />
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="block">
                  <span className={fieldLabel}>{en ? "Booking reference" : "رقم الحجز"}</span>
                  <span className={pill}>
                    <Ticket className="h-5 w-5 shrink-0 text-[var(--ht-primary)]" />
                    <input
                      name="reference"
                      required
                      dir="ltr"
                      placeholder="REQ-XXXXXX"
                      className="w-full bg-transparent uppercase outline-none placeholder:text-slate-400"
                    />
                  </span>
                </label>
                <label className="block">
                  <span className={fieldLabel}>{en ? "Email you booked with" : "البريد المستخدم في الحجز"}</span>
                  <span className={pill}>
                    <User className="h-5 w-5 shrink-0 text-[var(--ht-primary)]" />
                    <input
                      name="email"
                      type="email"
                      required
                      dir="ltr"
                      placeholder="name@example.com"
                      className="w-full bg-transparent outline-none placeholder:text-slate-400"
                    />
                  </span>
                </label>
              </div>
              <button
                type="submit"
                className="flex h-14 w-full items-center justify-center gap-3 rounded-full bg-[var(--ht-gold)] text-[15px] font-semibold text-white transition hover:bg-[var(--ht-gold-hover)]"
              >
                {en ? "Manage Booking" : "إدارة الحجز"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
