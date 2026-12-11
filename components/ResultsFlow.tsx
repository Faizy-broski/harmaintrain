"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowRight, CheckCircle2, Minus, Plus, Users } from "lucide-react";
import { STATIONS } from "@/lib/hhr/stationNames";
import LegPicker, { type LegSelection } from "./LegPicker";
import { customerPrice, legTotal, type FareTraveler } from "@/lib/hhr/pricing";
import { MAX_SEATS_PER_REQUEST } from "@/lib/requestSchema";
import type { StationCode } from "@/lib/hhr/stations";
import type { HhrTrain } from "@/lib/hhr/types";

function shortName(code: string, lang: "en" | "ar") {
  const station = STATIONS.find((s) => s.id === code);
  if (!station) return code;
  return lang === "en" ? station.nameEn.split(" (")[0] : station.nameAr;
}

export interface LegInitialData {
  from: StationCode;
  to: StationCode;
  date: string;
  trains: HhrTrain[];
  fetchedAt: string;
  bookingNotOpen: boolean;
}

const GOLD_BUTTON =
  "bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-primary)] hover:opacity-95 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-md shadow-[var(--ht-primary)]/25 transition-all flex items-center justify-center gap-2";

/**
 * The train/class picker(s) + passenger steppers. "Request this booking" is reachable three ways so
 * it's never a scroll away: inline, directly under the fare just picked; in the sticky "Your
 * journey" sidebar on desktop; and in a bottom bar on mobile whenever the inline one is off-screen.
 * The server already supplied each LegPicker's first page of results (see app/results/page.tsx).
 */
export default function ResultsFlow({
  outbound: outboundData,
  returnLeg: returnData,
  initialAdults,
  initialChildren,
  initialInfants,
  lang,
}: {
  outbound: LegInitialData;
  returnLeg: LegInitialData | null;
  initialAdults: number;
  initialChildren: number;
  initialInfants: number;
  lang: "en" | "ar";
}) {
  const router = useRouter();
  const isRoundTrip = Boolean(returnData);
  const [adults, setAdults] = useState(initialAdults);
  const [children, setChildren] = useState(initialChildren);
  const [infants, setInfants] = useState(initialInfants);
  const [outbound, setOutbound] = useState<LegSelection | null>(null);
  const [returnLeg, setReturnLeg] = useState<LegSelection | null>(null);
  const [inlineVisible, setInlineVisible] = useState(false);
  const outboundRef = useRef<HTMLDivElement>(null);
  const returnRef = useRef<HTMLDivElement>(null);

  const t = (en: string, ar: string) => (lang === "en" ? en : ar);
  const seatsNeeded = adults + children; // infants travel without a seat
  const legsChosen = [outbound, ...(isRoundTrip ? [returnLeg] : [])];
  const allLegsChosen = legsChosen.every((l): l is LegSelection => l !== null);
  const maxPassengers = Math.min(
    ...legsChosen.filter((l): l is LegSelection => l !== null).map((l) => l.seatsLeft),
    MAX_SEATS_PER_REQUEST
  );
  const allLegsFit = allLegsChosen && legsChosen.every((l) => (l as LegSelection).seatsLeft >= seatsNeeded);
  const canRequest = allLegsChosen && allLegsFit;

  const travelers: FareTraveler[] = [
    ...Array.from({ length: adults }, () => ({ kind: "adult" as const, prm: false })),
    ...Array.from({ length: children }, () => ({ kind: "child" as const, prm: false })),
    ...Array.from({ length: infants }, () => ({ kind: "infant" as const, prm: false })),
  ];
  const legPrice = (sel: LegSelection | null) =>
    sel ? legTotal({ tariffPrice: sel.tariff.price, travelClass: sel.travelClass }, travelers) : 0;
  const total = legPrice(outbound) + legPrice(isRoundTrip ? returnLeg : null);

  const passengerLine = [
    `${adults} ${t(adults === 1 ? "adult" : "adults", "بالغ")}`,
    children > 0 ? `${children} ${t(children === 1 ? "child" : "children", "طفل")}` : null,
    infants > 0 ? `${infants} ${t(infants === 1 ? "infant" : "infants", "رضيع")}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  // Track whether any inline "Request this booking" panel is on screen, so the mobile bottom bar
  // only shows up when it would otherwise take a scroll to reach the button.
  useEffect(() => {
    const els = Array.from(document.querySelectorAll("[data-inline-cta]"));
    if (els.length === 0) return;
    const visible = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      }
      setInlineVisible(visible.size > 0);
    });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [outbound, returnLeg]);

  const changeAdults = (delta: number) => {
    const next = Math.max(1, adults + delta);
    if (delta > 0 && next + children > maxPassengers) return;
    setAdults(next);
    if (infants > next) setInfants(next); // one infant per adult
  };
  const changeInfants = (delta: number) => setInfants(Math.min(adults, Math.max(0, infants + delta)));
  const changeChildren = (delta: number) => {
    const next = Math.max(0, children + delta);
    if (delta > 0 && adults + next > maxPassengers) return;
    setChildren(next);
  };

  const goToBooking = () => {
    if (!outbound || (isRoundTrip && !returnLeg)) return;
    const qs = new URLSearchParams({ lang, adults: String(adults), children: String(children), infants: String(infants) });
    const addLeg = (prefix: string, from: StationCode, to: StationCode, date: string, sel: LegSelection) => {
      qs.set(`${prefix}From`, from);
      qs.set(`${prefix}To`, to);
      qs.set(`${prefix}Date`, date);
      qs.set(`${prefix}Train`, sel.train.trainNumber);
      qs.set(`${prefix}Depart`, sel.train.departTime);
      qs.set(`${prefix}Arrive`, sel.train.arriveTime);
      qs.set(`${prefix}Class`, sel.travelClass);
      qs.set(`${prefix}TariffName`, sel.tariff.name);
      qs.set(`${prefix}TariffPrice`, String(sel.tariff.price));
    };
    addLeg("out", outboundData.from, outboundData.to, outboundData.date, outbound);
    if (isRoundTrip && returnData && returnLeg) {
      addLeg("ret", returnData.from, returnData.to, returnData.date, returnLeg);
    }
    router.push(`/book?${qs.toString()}`);
  };

  const requestButton = (extra = "") => (
    <button type="button" disabled={!canRequest} onClick={goToBooking} className={`${GOLD_BUTTON} px-7 py-3 text-sm ${extra}`}>
      <span>{t("Request this booking", "اطلب هذا الحجز")}</span>
      <ArrowRight className="w-4 h-4 rtl:rotate-180" />
    </button>
  );

  /** Shown right under the fare the customer just picked in one leg. */
  const inlineCta = (leg: "outbound" | "return") => {
    const otherMissing = isRoundTrip && (leg === "outbound" ? !returnLeg : !outbound);
    if (otherMissing) {
      const target = leg === "outbound" ? returnRef : outboundRef;
      return (
        <div className="rounded-xl border border-[var(--ht-gold)]/30 bg-[var(--ht-cream)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm font-semibold text-gray-800 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[var(--ht-primary)] shrink-0" />
            {leg === "outbound"
              ? t("Outbound selected. Now choose your return train.", "تم اختيار الذهاب. اختر الآن رحلة العودة.")
              : t("Return selected. Now choose your outbound train.", "تم اختيار العودة. اختر الآن رحلة الذهاب.")}
          </p>
          <button
            type="button"
            onClick={() => target.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            className={`${GOLD_BUTTON} px-5 py-2.5 text-sm shrink-0`}
          >
            {leg === "outbound" ? t("Choose return", "اختر العودة") : t("Choose outbound", "اختر الذهاب")}
            <ArrowDown className="w-4 h-4" />
          </button>
        </div>
      );
    }
    return (
      <div
        data-inline-cta
        className="rounded-xl border border-[var(--ht-gold)]/30 bg-gradient-to-r from-[var(--ht-cream)] to-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <div className="text-[11px] uppercase tracking-wider font-bold text-[var(--ht-primary)]">
            {t("Estimated total", "الإجمالي التقديري")}
          </div>
          <div className="text-2xl font-extrabold text-gray-900">
            <bdi>SAR {total.toFixed(2)}</bdi>
          </div>
          <div className="text-xs text-gray-500">
            {passengerLine}
            {isRoundTrip && ` · ${t("round trip", "ذهاب وعودة")}`}
          </div>
          {!allLegsFit && (
            <div className="text-xs font-semibold text-red-600 mt-1">
              {t("Not enough seats for your party on this train.", "لا تتوفر مقاعد كافية لعدد المسافرين في هذه الرحلة.")}
            </div>
          )}
        </div>
        {requestButton("w-full sm:w-auto")}
      </div>
    );
  };

  return (
    <div className={`grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start ${outbound ? "pb-28 lg:pb-0" : ""}`}>
      {/* Sidebar: passengers + journey summary. First in the DOM so passengers sit above the list on
          mobile; moved to the right-hand column (and made sticky) on desktop. */}
      <aside className="lg:order-2 lg:sticky lg:top-28 space-y-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
          <h3 className="text-sm font-extrabold text-gray-900 flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-[var(--ht-primary)]" />
            {t("Passengers", "المسافرون")}
          </h3>
          <div className="divide-y divide-gray-100">
            <Stepper
              label={t("Adults", "بالغون")}
              hint={t("12+ years", "12 سنة فأكثر")}
              value={adults}
              onMinus={() => changeAdults(-1)}
              onPlus={() => changeAdults(1)}
              minusDisabled={adults <= 1}
              plusDisabled={adults + children >= maxPassengers}
            />
            <Stepper
              label={t("Children", "أطفال")}
              hint={t("Under 12, own seat", "أقل من 12، بمقعد")}
              value={children}
              onMinus={() => changeChildren(-1)}
              onPlus={() => changeChildren(1)}
              minusDisabled={children <= 0}
              plusDisabled={adults + children >= maxPassengers}
            />
            <Stepper
              label={t("Infants", "رضع")}
              hint={t("On an adult's lap", "في حضن البالغ")}
              value={infants}
              onMinus={() => changeInfants(-1)}
              onPlus={() => changeInfants(1)}
              minusDisabled={infants <= 0}
              plusDisabled={infants >= adults}
            />
          </div>
        </div>

        <div className="hidden lg:block bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-primary)] px-5 py-3 text-white text-sm font-extrabold">
            {t("Your journey", "رحلتك")}
          </div>
          <div className="p-5 space-y-4">
            <SummaryLeg
              label={isRoundTrip ? t("Outbound", "الذهاب") : t("Train", "الرحلة")}
              route={`${shortName(outboundData.from, lang)} → ${shortName(outboundData.to, lang)}`}
              date={outboundData.date}
              sel={outbound}
              lang={lang}
            />
            {isRoundTrip && returnData && (
              <SummaryLeg
                label={t("Return", "العودة")}
                route={`${shortName(returnData.from, lang)} → ${shortName(returnData.to, lang)}`}
                date={returnData.date}
                sel={returnLeg}
                lang={lang}
              />
            )}
            <div className="pt-4 border-t border-dashed border-gray-200">
              <div className="flex items-end justify-between">
                <span className="text-xs text-gray-500">{passengerLine}</span>
                <span className="text-right">
                  <span className="block text-[11px] uppercase tracking-wider font-bold text-[var(--ht-primary)]">
                    {t("Total", "الإجمالي")}
                  </span>
                  <bdi className="text-xl font-extrabold text-gray-900">{outbound ? `SAR ${total.toFixed(2)}` : "—"}</bdi>
                </span>
              </div>
            </div>
            {requestButton("w-full")}
            <p className="text-[11px] text-gray-400 leading-relaxed">
              {t(
                "Estimate from HHR's published fares; the final price is confirmed when your request is submitted.",
                "تقدير وفق الأسعار المعلنة؛ يُؤكَّد السعر النهائي عند إرسال الطلب."
              )}
            </p>
          </div>
        </div>
      </aside>

      {/* Train lists */}
      <div className="lg:order-1 space-y-6 min-w-0">
        <section ref={outboundRef} className="scroll-mt-28 bg-white rounded-2xl shadow-sm border border-gray-200 p-4 sm:p-6">
          <LegPicker
            heading={
              isRoundTrip
                ? `${t("Outbound", "الذهاب")}: ${shortName(outboundData.from, lang)} ➔ ${shortName(outboundData.to, lang)}`
                : t("Choose your train", "اختر رحلتك")
            }
            from={outboundData.from}
            to={outboundData.to}
            date={outboundData.date}
            seatsNeeded={seatsNeeded}
            lang={lang}
            onChange={setOutbound}
            initialTrains={outboundData.trains}
            initialFetchedAt={outboundData.fetchedAt}
            initialBookingNotOpen={outboundData.bookingNotOpen}
            pickedAction={inlineCta("outbound")}
          />
        </section>

        {isRoundTrip && returnData && (
          <section ref={returnRef} className="scroll-mt-28 bg-white rounded-2xl shadow-sm border border-gray-200 p-4 sm:p-6">
            <LegPicker
              heading={`${t("Return", "العودة")}: ${shortName(returnData.from, lang)} ➔ ${shortName(returnData.to, lang)}`}
              from={returnData.from}
              to={returnData.to}
              date={returnData.date}
              seatsNeeded={seatsNeeded}
              lang={lang}
              onChange={setReturnLeg}
              initialTrains={returnData.trains}
              initialFetchedAt={returnData.fetchedAt}
              initialBookingNotOpen={returnData.bookingNotOpen}
              pickedAction={inlineCta("return")}
            />
          </section>
        )}
      </div>

      {/* Mobile bottom bar — only when every leg is chosen and the inline button is off-screen. */}
      <AnimatePresence>
        {allLegsChosen && !inlineVisible && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
            className="lg:hidden fixed inset-x-0 bottom-0 z-40 bg-white border-t border-gray-200 shadow-[0_-8px_24px_rgba(0,0,0,0.08)]"
          >
            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] uppercase tracking-wider font-bold text-[var(--ht-primary)]">{t("Total", "الإجمالي")}</div>
                <bdi className="text-lg font-extrabold text-gray-900">SAR {total.toFixed(2)}</bdi>
              </div>
              {requestButton()}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SummaryLeg({
  label,
  route,
  date,
  sel,
  lang,
}: {
  label: string;
  route: string;
  date: string;
  sel: LegSelection | null;
  lang: "en" | "ar";
}) {
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-wider font-bold text-gray-500">{label}</span>
        <span className="text-[11px] text-gray-400" dir="ltr">{date}</span>
      </div>
      <div className="text-sm font-bold text-gray-900 mt-0.5">{route}</div>
      {sel ? (
        <div className="mt-2 rounded-xl bg-[var(--ht-cream)] border border-[var(--ht-gold)]/25 px-3 py-2 text-xs text-gray-700 space-y-0.5">
          <div className="flex justify-between gap-2" dir="ltr">
            <span className="font-bold">{sel.train.departTime} → {sel.train.arriveTime}</span>
            <span>{t("Train", "قطار")} {sel.train.trainNumber}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="capitalize">{sel.travelClass === "business" ? t("Business", "الأعمال") : t("Economy", "الاقتصادية")} · {sel.tariff.name}</span>
            <bdi className="font-bold">SAR {customerPrice(sel.tariff.price, sel.travelClass).toFixed(2)}</bdi>
          </div>
        </div>
      ) : (
        <div className="mt-2 rounded-xl border border-dashed border-gray-300 px-3 py-2 text-xs text-gray-400">
          {t("Choose a train, class and fare", "اختر الرحلة والدرجة والسعر")}
        </div>
      )}
    </div>
  );
}

function Stepper({
  label,
  hint,
  value,
  onMinus,
  onPlus,
  minusDisabled,
  plusDisabled,
}: {
  label: string;
  hint: string;
  value: number;
  onMinus: () => void;
  onPlus: () => void;
  minusDisabled: boolean;
  plusDisabled: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div>
        <div className="text-sm font-semibold text-gray-800">{label}</div>
        <div className="text-[11px] text-gray-400">{hint}</div>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMinus}
          disabled={minusDisabled}
          className="w-8 h-8 rounded-full border border-gray-300 text-gray-600 hover:border-[var(--ht-gold)] hover:text-[var(--ht-primary)] flex items-center justify-center disabled:opacity-30 disabled:hover:border-gray-300"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <span className="w-4 text-center font-bold">{value}</span>
        <button
          type="button"
          onClick={onPlus}
          disabled={plusDisabled}
          className="w-8 h-8 rounded-full border border-gray-300 text-gray-600 hover:border-[var(--ht-gold)] hover:text-[var(--ht-primary)] flex items-center justify-center disabled:opacity-30 disabled:hover:border-gray-300"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
