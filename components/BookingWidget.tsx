"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Train,
  Clock,
  Laptop,
  ArrowRight,
  ArrowLeftRight,
  MapPin,
  Calendar,
  Users,
  Search,
  Check,
  ChevronDown,
  Plus,
  Minus,
  Sparkles,
  Loader2,
} from "lucide-react";
import { saudiDateISO } from "@/lib/date";
import { lookupBookingAction } from "@/app/my-booking/actions";
import { MAX_SEATS_PER_REQUEST } from "@/lib/requestSchema";

export interface BookingSearchData {
  tripType: "one-way" | "round-trip";
  fromStation: string;
  toStation: string;
  departDate: string;
  returnDate?: string;
  guests: {
    adults: number;
    children: number;
    infants: number;
  };
}

export interface TimetableSearchData {
  fromStation: string;
  toStation: string;
  date: string;
}

interface BookingWidgetProps {
  activeTab: "book" | "timetable" | "manage";
  onTabChange: (tab: "book" | "timetable" | "manage") => void;
  onSearchBooking: (data: BookingSearchData) => void;
  onSearchTimetable: (data: TimetableSearchData) => void;
  lang: "en" | "ar";
  /** True from the moment Search is clicked until the results page has rendered. */
  searching?: boolean;
}

import { STATIONS } from "@/lib/hhr/stationNames";
export { STATIONS };

export default function BookingWidget({
  activeTab,
  onTabChange,
  onSearchBooking,
  onSearchTimetable,
  lang,
  searching = false,
}: BookingWidgetProps) {
  // Booking tab state
  const [tripType, setTripType] = useState<"one-way" | "round-trip">("one-way");
  const [fromStation, setFromStation] = useState("MAK");
  const [toStation, setToStation] = useState("MAD");
  
  // Date state formatted as YYYY-MM-DD for native input, default to upcoming date
  const [departDate, setDepartDate] = useState(() => saudiDateISO());
  const [returnDate, setReturnDate] = useState(() => saudiDateISO(3));

  // Guests state
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  const [guestPickerOpen, setGuestPickerOpen] = useState(false);
  const guestButtonRef = useRef<HTMLButtonElement>(null);
  const guestPopoverRef = useRef<HTMLDivElement>(null);
  const [guestPopoverPos, setGuestPopoverPos] = useState<{ top: number; left: number } | null>(null);

  // The card around this form clips overflow for its decorative corner watermark, which would cut
  // off a same-size dropdown. Position the popover against the real button instead, in a portal
  // outside that clipping box, and keep it there while the page scrolls or resizes.
  useEffect(() => {
    if (!guestPickerOpen) return;
    const place = () => {
      const r = guestButtonRef.current?.getBoundingClientRect();
      if (!r) return;
      const width = 256; // w-64
      const estHeight = 320; // header + 3 rows + Apply button, roughly
      const margin = 8;
      const fitsBelow = r.bottom + margin + estHeight <= window.innerHeight;
      const top = fitsBelow
        ? r.bottom + margin
        : Math.max(margin, Math.min(r.top - margin - estHeight, window.innerHeight - estHeight - margin));
      setGuestPopoverPos({ top, left: Math.min(r.right - width, window.innerWidth - width - margin) });
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (guestButtonRef.current?.contains(target) || guestPopoverRef.current?.contains(target)) return;
      setGuestPickerOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
      document.removeEventListener("mousedown", onOutside);
    };
  }, [guestPickerOpen]);

  // Which tab's Search was clicked: switching tabs naturally clears the busy state, with no effect needed.
  const [submittedTab, setSubmittedTab] = useState<typeof activeTab | null>(null);
  const isSearching = searching || submittedTab === activeTab;

  // Manage booking tab state

  // Station Swap function
  const handleSwapStations = () => {
    const temp = fromStation;
    setFromStation(toStation);
    setToStation(temp);
  };

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSearching) return;
    if (fromStation === toStation) {
      alert(lang === "en" ? "Departure and destination stations cannot be the same." : "لا يمكن أن تكون محطة المغادرة والوصول متطابقتين.");
      return;
    }
    setSubmittedTab(activeTab);
    onSearchBooking({
      tripType,
      fromStation,
      toStation,
      departDate,
      returnDate: tripType === "round-trip" ? returnDate : undefined,
      guests: { adults, children, infants },
    });
  };

  const handleTimetableSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSearching) return;
    if (fromStation === toStation) {
      alert(lang === "en" ? "Departure and destination stations cannot be the same." : "لا يمكن أن تكون محطة المغادرة والوصول متطابقتين.");
      return;
    }
    setSubmittedTab(activeTab);
    onSearchTimetable({
      fromStation,
      toStation,
      date: departDate,
    });
  };


  const totalGuests = adults + children + infants;
  const guestSummary = `${adults} ${lang === "en" ? (adults > 1 ? "Adults" : "Adult") : "بالغ"}${
    children > 0 ? `, ${children} ${lang === "en" ? "Child" : "طفل"}` : ""
  }${infants > 0 ? `, ${infants} ${lang === "en" ? "Infant" : "رضيع"}` : ""}`;

  return (
    <div className="w-full max-w-6xl mx-auto px-2 sm:px-4">
      {/* Tab Navigation with angled trapezoid cuts — horizontally scrollable so the three labels
          never wrap to a second line inside the angled clip-path shapes on narrow phones. */}
      <div className="flex items-end select-none overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {/* TAB 1: BOOK A SEAT */}
        <button
          type="button"
          onClick={() => onTabChange("book")}
          className={`relative flex items-center gap-1.5 sm:gap-2 px-4 sm:px-8 py-3.5 text-[11px] sm:text-sm font-bold tracking-wider whitespace-nowrap transition-all duration-200 z-20 ${
            activeTab === "book"
              ? "bg-white text-gray-900 shadow-md"
              : "bg-[var(--ht-dark)] hover:bg-[var(--ht-dark)] text-white/90"
          }`}
          style={{
            clipPath:
              activeTab === "book"
                ? "polygon(0 0, calc(100% - 16px) 0, 100% 100%, 0 100%)"
                : "polygon(0 0, calc(100% - 14px) 0, 100% 100%, 0 100%)",
            borderRadius: "6px 0 0 0",
          }}
        >
          <Train className={`w-4 h-4 shrink-0 ${activeTab === "book" ? "text-[var(--ht-primary)]" : "text-white"}`} />
          <span>{lang === "en" ? "BOOK A SEAT" : "حجز مقعد"}</span>
        </button>

        {/* TAB 2: TIMETABLE */}
        <button
          type="button"
          onClick={() => onTabChange("timetable")}
          className={`relative flex items-center gap-1.5 sm:gap-2 px-4 sm:px-8 py-3.5 text-[11px] sm:text-sm font-bold tracking-wider whitespace-nowrap transition-all duration-200 -ml-2 z-15 ${
            activeTab === "timetable"
              ? "bg-white text-gray-900 shadow-md"
              : "bg-[var(--ht-dark)] hover:bg-[var(--ht-dark)] text-white/90"
          }`}
          style={{
            clipPath: "polygon(14px 0, calc(100% - 14px) 0, 100% 100%, 0% 100%)",
          }}
        >
          <Clock className={`w-4 h-4 shrink-0 ${activeTab === "timetable" ? "text-[var(--ht-primary)]" : "text-white"}`} />
          <span>{lang === "en" ? "TIMETABLE" : "جدول الرحلات"}</span>
        </button>

        {/* TAB 3: MANAGE MY BOOKINGS */}
        <button
          type="button"
          onClick={() => onTabChange("manage")}
          className={`relative flex items-center gap-1.5 sm:gap-2 px-4 sm:px-8 py-3.5 text-[11px] sm:text-sm font-bold tracking-wider whitespace-nowrap transition-all duration-200 -ml-2 z-10 ${
            activeTab === "manage"
              ? "bg-white text-gray-900 shadow-md"
              : "bg-[var(--ht-dark)] hover:bg-[var(--ht-dark)] text-white/90"
          }`}
          style={{
            clipPath: "polygon(14px 0, 100% 0, 100% 100%, 0% 100%)",
            borderRadius: "0 6px 0 0",
          }}
        >
          <Laptop className={`w-4 h-4 shrink-0 ${activeTab === "manage" ? "text-[var(--ht-primary)]" : "text-white"}`} />
          <span>{lang === "en" ? "MANAGE MY BOOKINGS" : "إدارة حجوزاتي"}</span>
        </button>
      </div>

      {/* Main Card Body */}
      <div className="bg-white rounded-b-xl rounded-tr-xl shadow-2xl border-t border-gray-100 p-5 sm:p-7 relative overflow-hidden">
        {/* Subtle decorative curved background watermark */}
        <div className="absolute right-0 bottom-0 pointer-events-none opacity-40 select-none">
          <svg width="420" height="240" viewBox="0 0 420 240" fill="none">
            <path
              d="M0 240 C 150 200, 260 120, 420 40 L 420 240 Z"
              fill="#f0f5ff"
            />
            <path
              d="M100 240 C 220 220, 320 160, 420 90 L 420 240 Z"
              fill="#e6eeff"
            />
          </svg>
        </div>

        {/* ========================================================= */}
        {/* TAB 1 CONTENT: BOOK A SEAT */}
        {/* ========================================================= */}
        {activeTab === "book" && (
          <form onSubmit={handleBookingSubmit} className="relative z-10 space-y-5">
            {/* Trip Type Radios */}
            <div className="flex items-center gap-8 text-sm font-semibold text-gray-700">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="radio"
                  name="tripType"
                  value="one-way"
                  checked={tripType === "one-way"}
                  onChange={() => setTripType("one-way")}
                  className="hidden"
                />
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center border-2 transition-all ${
                    tripType === "one-way"
                      ? "border-[var(--ht-primary)] bg-[var(--ht-primary)] text-white"
                      : "border-gray-400 group-hover:border-gray-600 bg-white"
                  }`}
                >
                  {tripType === "one-way" && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </span>
                <span className={tripType === "one-way" ? "text-gray-900 font-bold" : "text-gray-600"}>
                  {lang === "en" ? "One way" : "ذهاب فقط"}
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="radio"
                  name="tripType"
                  value="round-trip"
                  checked={tripType === "round-trip"}
                  onChange={() => setTripType("round-trip")}
                  className="hidden"
                />
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center border-2 transition-all ${
                    tripType === "round-trip"
                      ? "border-[var(--ht-primary)] bg-[var(--ht-primary)] text-white"
                      : "border-gray-400 group-hover:border-gray-600 bg-white"
                  }`}
                >
                  {tripType === "round-trip" && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </span>
                <span className={tripType === "round-trip" ? "text-gray-900 font-bold" : "text-gray-600"}>
                  {lang === "en" ? "Round trip" : "ذهاب وعودة"}
                </span>
              </label>
            </div>

            {/* Form Fields Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5 items-end">
              {/* FROM STATION */}
              <div className={tripType === "round-trip" ? "lg:col-span-2 relative" : "lg:col-span-3 relative"}>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {lang === "en" ? "From" : "من"}{" "}
                  <span className="text-[var(--ht-primary)]">*</span>
                </label>
                <div className="relative border-b-2 border-gray-300 hover:border-[var(--ht-primary)] focus-within:border-[var(--ht-primary)] transition-colors pb-1 flex items-center">
                  <ArrowRight className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                  <select
                    value={fromStation}
                    onChange={(e) => setFromStation(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold text-gray-800 outline-none cursor-pointer appearance-none pr-6"
                  >
                    {STATIONS.map((station) => (
                      <option key={station.id} value={station.id}>
                        {lang === "en" ? station.nameEn : station.nameAr}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-0 pointer-events-none" />
                </div>

                {/* STATION SWAP BUTTON (DESKTOP) */}
                <button
                  type="button"
                  onClick={handleSwapStations}
                  className="hidden lg:flex absolute -right-3.5 rtl:-left-3.5 bottom-1.5 z-20 w-7 h-7 rounded-full bg-white border border-gray-300 shadow-sm hover:border-[var(--ht-primary)] hover:text-[var(--ht-primary)] text-gray-500 items-center justify-center transition-all hover:scale-105 active:scale-95"
                  title={lang === "en" ? "Swap stations" : "تبديل المحطات"}
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* TO STATION */}
              <div className={tripType === "round-trip" ? "lg:col-span-2" : "lg:col-span-3"}>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {lang === "en" ? "To" : "إلى"}{" "}
                  <span className="text-[var(--ht-primary)]">*</span>
                </label>
                <div className="relative border-b-2 border-gray-300 hover:border-[var(--ht-primary)] focus-within:border-[var(--ht-primary)] transition-colors pb-1 flex items-center">
                  <MapPin className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                  <select
                    value={toStation}
                    onChange={(e) => setToStation(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold text-gray-800 outline-none cursor-pointer appearance-none pr-6"
                  >
                    {STATIONS.map((station) => (
                      <option key={station.id} value={station.id}>
                        {lang === "en" ? station.nameEn : station.nameAr}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-0 pointer-events-none" />
                </div>
              </div>

              {/* WHEN ARE YOU GOING? */}
              <div className="lg:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {lang === "en" ? "When are you going?" : "تاريخ الذهاب"}{" "}
                  <span className="text-[var(--ht-primary)]">*</span>
                </label>
                <div className="relative border-b-2 border-gray-300 hover:border-[var(--ht-primary)] focus-within:border-[var(--ht-primary)] transition-colors pb-1 flex items-center">
                  <Calendar className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                  <input
                    type="date"
                    value={departDate}
                    onChange={(e) => setDepartDate(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold text-gray-800 outline-none cursor-pointer"
                  />
                </div>
              </div>

              {/* RETURN DATE (IF ROUND TRIP) */}
              {tripType === "round-trip" && (
                <div className="lg:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    {lang === "en" ? "Return date" : "تاريخ العودة"}{" "}
                    <span className="text-[var(--ht-primary)]">*</span>
                  </label>
                  <div className="relative border-b-2 border-gray-300 hover:border-[var(--ht-primary)] focus-within:border-[var(--ht-primary)] transition-colors pb-1 flex items-center">
                    <Calendar className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                    <input
                      type="date"
                      value={returnDate}
                      onChange={(e) => setReturnDate(e.target.value)}
                      className="w-full bg-transparent text-sm font-semibold text-gray-800 outline-none cursor-pointer"
                    />
                  </div>
                </div>
              )}

              {/* GUESTS / PASSENGERS */}
              <div className="lg:col-span-2 relative">
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {lang === "en" ? "Guests" : "المسافرون"}{" "}
                  <span className="text-[var(--ht-primary)]">*</span>
                </label>
                <button
                  ref={guestButtonRef}
                  type="button"
                  onClick={() => setGuestPickerOpen(!guestPickerOpen)}
                  className="w-full text-left relative border-b-2 border-gray-300 hover:border-[var(--ht-primary)] focus:border-[var(--ht-primary)] transition-colors pb-1 flex items-center justify-between"
                >
                  <div className="flex items-center truncate">
                    <Users className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                    <span className="text-sm font-semibold text-gray-800 truncate">
                      {guestSummary}
                    </span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
                </button>

                {/* Guest counter popover: rendered in a portal, positioned against the real button,
                    so it isn't clipped by the card's overflow-hidden (needed for its corner watermark). */}
                {guestPickerOpen && guestPopoverPos && createPortal(
                  <div
                    ref={guestPopoverRef}
                    style={{ top: guestPopoverPos.top, left: guestPopoverPos.left }}
                    className="fixed w-64 bg-white rounded-xl shadow-2xl border border-gray-200 p-4 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
                      {lang === "en" ? "Select Travelers" : "حدد المسافرين"}
                    </div>
                    {/* Adults */}
                    <div className="flex items-center justify-between py-2 border-b border-gray-100">
                      <div>
                        <div className="text-xs font-bold text-gray-800">
                          {lang === "en" ? "Adults" : "بالغين"}
                        </div>
                        <div className="text-[10px] text-gray-400">12+ years</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={adults <= 1}
                          onClick={() => {
                            const next = Math.max(1, adults - 1);
                            setAdults(next);
                            if (infants > next) setInfants(next); // at most one infant per adult
                          }}
                          className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 disabled:opacity-30 hover:border-[var(--ht-primary)]"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center text-xs font-bold">{adults}</span>
                        <button
                          type="button"
                          disabled={adults + children >= MAX_SEATS_PER_REQUEST}
                          onClick={() => setAdults(adults + 1)}
                          className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 disabled:opacity-30 hover:border-[var(--ht-primary)]"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Children */}
                    <div className="flex items-center justify-between py-2 border-b border-gray-100">
                      <div>
                        <div className="text-xs font-bold text-gray-800">
                          {lang === "en" ? "Children" : "أطفال"}
                        </div>
                        <div className="text-[10px] text-gray-400">2 - 11 years</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={children <= 0}
                          onClick={() => setChildren(Math.max(0, children - 1))}
                          className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 disabled:opacity-30 hover:border-[var(--ht-primary)]"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center text-xs font-bold">{children}</span>
                        <button
                          type="button"
                          disabled={adults + children >= MAX_SEATS_PER_REQUEST}
                          onClick={() => setChildren(children + 1)}
                          className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 disabled:opacity-30 hover:border-[var(--ht-primary)]"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Infants */}
                    <div className="flex items-center justify-between py-2 mb-3">
                      <div>
                        <div className="text-xs font-bold text-gray-800">
                          {lang === "en" ? "Infants" : "رضع"}
                        </div>
                        <div className="text-[10px] text-gray-400">
                          {lang === "en" ? "Under 2 years · max 1 per adult" : "أقل من سنتين · رضيع واحد لكل بالغ"}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={infants <= 0}
                          onClick={() => setInfants(Math.max(0, infants - 1))}
                          className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 disabled:opacity-30 hover:border-[var(--ht-primary)]"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center text-xs font-bold">{infants}</span>
                        <button
                          type="button"
                          disabled={infants >= adults}
                          onClick={() => setInfants(infants + 1)}
                          className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 disabled:opacity-30 hover:border-[var(--ht-primary)]"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setGuestPickerOpen(false)}
                      className="w-full py-1.5 bg-gradient-to-r from-[var(--ht-primary)] to-[var(--ht-gold)] text-white text-xs font-bold rounded-lg hover:from-[var(--ht-dark)] hover:to-[var(--ht-dark)] transition-colors"
                    >
                      {lang === "en" ? "Apply" : "تأكيد"}
                    </button>
                  </div>,
                  document.body
                )}
              </div>

              {/* SEARCH BUTTON */}
              <div className="w-full sm:col-span-2 lg:col-span-2">
                <button
                  type="submit"
                  disabled={isSearching}
                  aria-busy={isSearching}
                  className="w-full h-11 px-6 bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-primary)] hover:from-[var(--ht-dark)] hover:to-[var(--ht-dark)] disabled:cursor-wait disabled:opacity-75 text-white font-bold text-sm tracking-wide rounded-md shadow-md shadow-[var(--ht-primary)]/25 hover:shadow-lg transition-all flex items-center justify-center gap-2 active:scale-95 whitespace-nowrap"
                >
                  {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>{isSearching ? (lang === "en" ? "Searching..." : "جارٍ البحث...") : (lang === "en" ? "Search" : "بحث")}</span>
                </button>
              </div>
            </div>

            {/* Footer note */}
            <div className="flex justify-end text-[11px] text-gray-400">
              <span>
                <strong className="text-[var(--ht-primary)]">*</strong> {lang === "en" ? "Required" : "مطلوب"}
              </span>
            </div>
          </form>
        )}

        {/* ========================================================= */}
        {/* TAB 2 CONTENT: TIMETABLE */}
        {/* ========================================================= */}
        {activeTab === "timetable" && (
          <form onSubmit={handleTimetableSubmit} className="relative z-10 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-10 gap-4 sm:gap-5 items-end">
              {/* FROM STATION */}
              <div className="lg:col-span-3">
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {lang === "en" ? "From" : "من"}{" "}
                  <span className="text-[var(--ht-primary)]">*</span>
                </label>
                <div className="relative border-b-2 border-gray-300 hover:border-[var(--ht-primary)] focus-within:border-[var(--ht-primary)] transition-colors pb-1 flex items-center">
                  <ArrowRight className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                  <select
                    value={fromStation}
                    onChange={(e) => setFromStation(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold text-gray-800 outline-none cursor-pointer appearance-none pr-6"
                  >
                    {STATIONS.map((station) => (
                      <option key={station.id} value={station.id}>
                        {lang === "en" ? station.nameEn : station.nameAr}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-0 pointer-events-none" />
                </div>
              </div>

              {/* TO STATION */}
              <div className="lg:col-span-3">
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {lang === "en" ? "To" : "إلى"}{" "}
                  <span className="text-[var(--ht-primary)]">*</span>
                </label>
                <div className="relative border-b-2 border-gray-300 hover:border-[var(--ht-primary)] focus-within:border-[var(--ht-primary)] transition-colors pb-1 flex items-center">
                  <MapPin className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                  <select
                    value={toStation}
                    onChange={(e) => setToStation(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold text-gray-800 outline-none cursor-pointer appearance-none pr-6"
                  >
                    {STATIONS.map((station) => (
                      <option key={station.id} value={station.id}>
                        {lang === "en" ? station.nameEn : station.nameAr}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-0 pointer-events-none" />
                </div>
              </div>

              {/* WHEN ARE YOU GOING */}
              <div className="lg:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {lang === "en" ? "When are you going?" : "تاريخ السفر"}{" "}
                  <span className="text-[var(--ht-primary)]">*</span>
                </label>
                <div className="relative border-b-2 border-gray-300 hover:border-[var(--ht-primary)] focus-within:border-[var(--ht-primary)] transition-colors pb-1 flex items-center">
                  <Calendar className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                  <input
                    type="date"
                    value={departDate}
                    onChange={(e) => setDepartDate(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold text-gray-800 outline-none cursor-pointer"
                  />
                </div>
              </div>

              {/* SEARCH BUTTON */}
              <div className="lg:col-span-2 w-full">
                <button
                  type="submit"
                  disabled={isSearching}
                  aria-busy={isSearching}
                  className="w-full h-11 px-6 bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-primary)] hover:from-[var(--ht-dark)] hover:to-[var(--ht-dark)] disabled:cursor-wait disabled:opacity-75 text-white font-bold text-sm tracking-wide rounded-md shadow-md shadow-[var(--ht-primary)]/25 hover:shadow-lg transition-all flex items-center justify-center gap-2 active:scale-95 whitespace-nowrap"
                >
                  {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>{isSearching ? (lang === "en" ? "Searching..." : "جارٍ البحث...") : (lang === "en" ? "Search" : "بحث")}</span>
                </button>
              </div>
            </div>

            <div className="flex justify-end text-[11px] text-gray-400 pt-2">
              <span>
                <strong className="text-[var(--ht-primary)]">*</strong> {lang === "en" ? "Required" : "مطلوب"}
              </span>
            </div>
          </form>
        )}

        {/* ========================================================= */}
        {/* TAB 3 CONTENT: MANAGE MY BOOKINGS */}
        {/* ========================================================= */}
        {activeTab === "manage" && (
          <form action={lookupBookingAction} className="relative z-10 space-y-6">
            {/* Header banner inside tab */}
            <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100 text-gray-800">
              <Laptop className="w-5 h-5 text-[var(--ht-primary)]" />
              <h3 className="text-sm font-bold text-[var(--ht-primary)] uppercase tracking-wider">
                {lang === "en" ? "Manage my booking" : "إدارة حجوزاتي"}
              </h3>
            </div>

            <div className="max-w-xl mx-auto space-y-5">
              <input type="hidden" name="lang" value={lang} />

              {/* BOOKING REFERENCE */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {lang === "en" ? "Booking reference" : "رقم الطلب"} <span className="text-[var(--ht-primary)]">*</span>
                </label>
                <div className="relative border-b-2 border-gray-300 hover:border-[var(--ht-primary)] focus-within:border-[var(--ht-primary)] transition-colors pb-1">
                  <input
                    name="reference"
                    type="text"
                    required
                    placeholder="REQ-XXXXXX"
                    dir="ltr"
                    className="w-full bg-transparent text-sm font-semibold text-gray-800 outline-none uppercase placeholder:text-gray-300"
                  />
                </div>
              </div>

              {/* EMAIL */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {lang === "en" ? "Email you booked with" : "البريد الإلكتروني المستخدم في الحجز"}{" "}
                  <span className="text-[var(--ht-primary)]">*</span>
                </label>
                <div className="relative border-b-2 border-gray-300 hover:border-[var(--ht-primary)] focus-within:border-[var(--ht-primary)] transition-colors pb-1 flex items-center">
                  <input
                    name="email"
                    type="email"
                    required
                    dir="ltr"
                    className="w-full bg-transparent text-sm font-semibold text-gray-800 outline-none placeholder:text-gray-300"
                  />
                </div>
              </div>

              {/* ACTION BUTTON */}
              <div className="pt-2 flex justify-center">
                <button
                  type="submit"
                  className="px-10 h-11 bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-primary)] hover:from-[var(--ht-dark)] hover:to-[var(--ht-dark)] text-white font-bold text-sm tracking-wide rounded-md shadow-md shadow-[var(--ht-primary)]/25 hover:shadow-lg transition-all active:scale-95"
                >
                  {lang === "en" ? "Search now" : "بحث الآن"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
