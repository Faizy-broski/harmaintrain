"use client";

import React, { useState } from "react";
import { X, Train, ArrowRight, Minus, Plus } from "lucide-react";
import { BookingSearchData, STATIONS } from "./BookingWidget";
import BookingRequestForm, { type RequestLeg } from "./BookingRequestForm";
import LegPicker, { type LegSelection } from "./LegPicker";
import { legTotal, type FareTraveler } from "@/lib/hhr/pricing";
import { MAX_SEATS_PER_REQUEST } from "@/lib/requestSchema";
import { isStationCode, type StationCode } from "@/lib/hhr/stations";

interface SearchResultsModalProps {
  searchData: BookingSearchData | null;
  onClose: () => void;
  lang: "en" | "ar";
}

function shortName(code: string, lang: "en" | "ar") {
  const station = STATIONS.find((s) => s.id === code);
  if (!station) return code;
  return lang === "en" ? station.nameEn.split(" (")[0] : station.nameAr;
}

export default function SearchResultsModal({ searchData, onClose, lang }: SearchResultsModalProps) {
  const [adults, setAdults] = useState(searchData?.guests.adults ?? 1);
  const [children, setChildren] = useState(searchData?.guests.children ?? 0);
  const [infants, setInfants] = useState(searchData?.guests.infants ?? 0);
  const [outbound, setOutbound] = useState<LegSelection | null>(null);
  const [returnLeg, setReturnLeg] = useState<LegSelection | null>(null);
  const [step, setStep] = useState<"pick" | "form">("pick");
  // Bumped to force both LegPickers to remount and refetch (used when the request form reports
  // that availability changed and the customer needs to pick again).
  const [refreshCounter, setRefreshCounter] = useState(0);

  if (!searchData) return null;

  const from = searchData.fromStation;
  const to = searchData.toStation;
  const date = searchData.departDate;
  const validRoute = isStationCode(from) && isStationCode(to);
  const isRoundTrip = searchData.tripType === "round-trip" && Boolean(searchData.returnDate) && validRoute;
  const returnDate = searchData.returnDate ?? "";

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

  const t = (en: string, ar: string) => (lang === "en" ? en : ar);

  const requestLegs: RequestLeg[] | null =
    step === "form" && validRoute && outbound && (!isRoundTrip || returnLeg)
      ? [
          { from: from as StationCode, to: to as StationCode, date, ...toRequestPart(outbound) },
          ...(isRoundTrip && returnLeg
            ? [{ from: to as StationCode, to: from as StationCode, date: returnDate, ...toRequestPart(returnLeg) }]
            : []),
        ]
      : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#04160d] via-[#006c35] to-[#04160d] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-black/10">
              <Train className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                {shortName(from, lang)} ➔ {shortName(to, lang)}
                {isRoundTrip && (
                  <span className="font-normal text-white/80 text-sm">
                    {" "}
                    · {t("Round trip", "ذهاب وعودة")}
                  </span>
                )}
              </h2>
              <div className="text-xs text-white/80" dir="ltr">
                {date}
                {isRoundTrip && ` — ${returnDate}`}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={t("Close", "إغلاق")}
            className="p-1.5 rounded-full hover:bg-white/20 transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Passengers */}
        {step === "pick" && (
          <div className="px-6 py-3 bg-gray-50 border-b border-gray-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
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
        )}

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {step === "form" && requestLegs && (
            <BookingRequestForm
              legs={requestLegs}
              adults={adults}
              childCount={children}
              infants={infants}
              lang={lang}
              onClose={onClose}
              onBack={(refresh) => {
                setStep("pick");
                if (refresh) {
                  setOutbound(null);
                  setReturnLeg(null);
                  setRefreshCounter((k) => k + 1);
                }
              }}
            />
          )}

          {step === "pick" && validRoute && (
            <>
              <LegPicker
                key={`outbound-${refreshCounter}`}
                heading={
                  isRoundTrip
                    ? `${t("Outbound", "الذهاب")}: ${shortName(from, lang)} ➔ ${shortName(to, lang)} · ${date}`
                    : `${shortName(from, lang)} ➔ ${shortName(to, lang)}`
                }
                from={from as StationCode}
                to={to as StationCode}
                date={date}
                seatsNeeded={seatsNeeded}
                lang={lang}
                onChange={setOutbound}
              />

              {isRoundTrip && (
                <>
                  <div className="border-t border-gray-100" />
                  <LegPicker
                    key={`return-${refreshCounter}`}
                    heading={`${t("Return", "العودة")}: ${shortName(to, lang)} ➔ ${shortName(from, lang)} · ${returnDate}`}
                    from={to as StationCode}
                    to={from as StationCode}
                    date={returnDate}
                    seatsNeeded={seatsNeeded}
                    lang={lang}
                    onChange={setReturnLeg}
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
                  onClick={() => setStep("form")}
                  className="px-8 py-2.5 bg-gradient-to-r from-[#006c35] via-[#059669] to-[#006c35] hover:opacity-95 disabled:opacity-40 text-white font-bold rounded-lg shadow-md transition-all text-sm flex items-center gap-2 shrink-0"
                >
                  <span>{t("Request this booking", "اطلب هذا الحجز")}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function toRequestPart(sel: LegSelection) {
  return {
    trainNumber: sel.train.trainNumber,
    departTime: sel.train.departTime,
    arriveTime: sel.train.arriveTime,
    travelClass: sel.travelClass,
    tariffName: sel.tariff.name,
    tariffPrice: sel.tariff.price,
  };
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
      {sel.travelClass.toUpperCase()} · {sel.tariff.name} <bdi>SAR {sel.tariff.price.toFixed(2)}</bdi>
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
