"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Minus, Plus } from "lucide-react";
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

/**
 * The train/class picker(s) + passenger steppers, as their own page content (no modal chrome) — the
 * "pick" half of what SearchResultsModal used to do in one place. "Request this booking" navigates
 * to /book with the chosen leg(s) in the URL; the server already supplied each LegPicker's first
 * page of results (see app/results/page.tsx), so there's no loading spinner on arrival here.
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

  const t = (en: string, ar: string) => (lang === "en" ? en : ar);
  const seatsNeeded = adults + children; // infants travel without a seat
  const legsChosen = [outbound, ...(isRoundTrip ? [returnLeg] : [])];
  const allLegsChosen = legsChosen.every((l): l is LegSelection => l !== null);
  const maxPassengers = Math.min(
    ...legsChosen.filter((l): l is LegSelection => l !== null).map((l) => l.seatsLeft),
    MAX_SEATS_PER_REQUEST
  );
  const allLegsFit = allLegsChosen && legsChosen.every((l) => (l as LegSelection).seatsLeft >= seatsNeeded);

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

  return (
    <div className="space-y-6">
      {/* Passengers */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 px-5 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <Stepper
          label={t("Adults", "بالغون")}
          value={adults}
          onMinus={() => changeAdults(-1)}
          onPlus={() => changeAdults(1)}
          minusDisabled={adults <= 1}
          plusDisabled={adults + children >= maxPassengers}
        />
        <Stepper
          label={t("Children (with seat)", "أطفال (بمقعد)")}
          value={children}
          onMinus={() => changeChildren(-1)}
          onPlus={() => changeChildren(1)}
          minusDisabled={children <= 0}
          plusDisabled={adults + children >= maxPassengers}
        />
        <Stepper
          label={t("Infants (no seat)", "رضع (بدون مقعد)")}
          value={infants}
          onMinus={() => changeInfants(-1)}
          onPlus={() => changeInfants(1)}
          minusDisabled={infants <= 0}
          plusDisabled={infants >= adults}
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 sm:p-6 space-y-6">
        <LegPicker
          heading={
            isRoundTrip
              ? `${t("Outbound", "الذهاب")}: ${shortName(outboundData.from, lang)} ➔ ${shortName(outboundData.to, lang)} · ${outboundData.date}`
              : `${shortName(outboundData.from, lang)} ➔ ${shortName(outboundData.to, lang)}`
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
        />

        {isRoundTrip && returnData && (
          <>
            <div className="border-t border-gray-100" />
            <LegPicker
              heading={`${t("Return", "العودة")}: ${shortName(returnData.from, lang)} ➔ ${shortName(returnData.to, lang)} · ${returnData.date}`}
              from={returnData.from}
              to={returnData.to}
              date={returnData.date}
              seatsNeeded={seatsNeeded}
              lang={lang}
              onChange={setReturnLeg}
              initialTrains={returnData.trains}
              initialFetchedAt={returnData.fetchedAt}
              initialBookingNotOpen={returnData.bookingNotOpen}
            />
          </>
        )}

        {/* Action footer */}
        <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-gray-100">
          <div className="text-xs text-gray-500">
            <TripSummary
              outbound={outbound}
              returnLeg={isRoundTrip ? returnLeg : null}
              seatsNeeded={seatsNeeded}
              adults={adults}
              childCount={children}
              infantCount={infants}
              lang={lang}
            />
          </div>
          <button
            type="button"
            disabled={!allLegsChosen || !allLegsFit}
            onClick={goToBooking}
            className="px-8 py-2.5 bg-gradient-to-r from-[#006c35] via-[#059669] to-[#006c35] hover:opacity-95 disabled:opacity-40 text-white font-bold rounded-lg shadow-md transition-all text-sm flex items-center gap-2 shrink-0"
          >
            <span>{t("Request this booking", "اطلب هذا الحجز")}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        </div>
      </div>
    </div>
  );
}

function TripSummary({
  outbound,
  returnLeg,
  seatsNeeded,
  adults,
  childCount,
  infantCount,
  lang,
}: {
  outbound: LegSelection | null;
  returnLeg: LegSelection | null;
  seatsNeeded: number;
  adults: number;
  childCount: number;
  infantCount: number;
  lang: "en" | "ar";
}) {
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);

  if (!outbound) {
    return <span>{t("Select a train and class above", "اختر رحلة ودرجة أعلاه")}</span>;
  }

  const legLine = (label: string, sel: LegSelection) => (
    <span>
      <strong>{label}</strong>: {sel.train.trainNumber} · {sel.train.departTime} ·{" "}
      {sel.travelClass.toUpperCase()} · {sel.tariff.name} <bdi>SAR {customerPrice(sel.tariff.price).toFixed(2)}</bdi>
      {sel.seatsLeft < seatsNeeded && (
        <span className="text-red-600 font-semibold"> — {t("not enough seats", "لا تتوفر مقاعد كافية")}</span>
      )}
    </span>
  );

  // No PRM status yet at this step (collected with traveler details next), so this is the full
  // adult/child/infant estimate before any PRM discount.
  const travelers: FareTraveler[] = [
    ...Array.from({ length: adults }, () => ({ kind: "adult" as const, prm: false })),
    ...Array.from({ length: childCount }, () => ({ kind: "child" as const, prm: false })),
    ...Array.from({ length: infantCount }, () => ({ kind: "infant" as const, prm: false })),
  ];
  const total =
    legTotal({ tariffPrice: outbound.tariff.price, travelClass: outbound.travelClass }, travelers) +
    (returnLeg
      ? legTotal({ tariffPrice: returnLeg.tariff.price, travelClass: returnLeg.travelClass }, travelers)
      : 0);

  return (
    <div className="space-y-0.5">
      <div>{legLine(t("Outbound", "الذهاب"), outbound)}</div>
      {returnLeg && <div>{legLine(t("Return", "العودة"), returnLeg)}</div>}
      <div className="text-gray-700">
        {seatsNeeded} {t("seat(s)", "مقعد")} · {t("Estimated total", "الإجمالي التقديري")}:{" "}
        <bdi className="font-bold">SAR {total.toFixed(2)}</bdi>
        {(childCount > 0 || infantCount > 0) &&
          ` ${t("(child/infant discounts included)", "(شاملاً خصومات الأطفال/الرضع)")}`}
      </div>
      <div className="text-[11px] text-gray-400">
        {t(
          "Estimate from HHR's published fares; final price is confirmed when your request is submitted.",
          "تقدير وفق الأسعار المعلنة من الخطوط الحديدية؛ يُؤكَّد السعر النهائي عند إرسال الطلب."
        )}
      </div>
    </div>
  );
}

function Stepper({
  label,
  value,
  onMinus,
  onPlus,
  minusDisabled,
  plusDisabled,
}: {
  label: string;
  value: number;
  onMinus: () => void;
  onPlus: () => void;
  minusDisabled: boolean;
  plusDisabled: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-gray-700 font-medium">{label}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onMinus}
          disabled={minusDisabled}
          className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center disabled:opacity-40"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <span className="w-4 text-center font-bold">{value}</span>
        <button
          type="button"
          onClick={onPlus}
          disabled={plusDisabled}
          className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center disabled:opacity-40"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
