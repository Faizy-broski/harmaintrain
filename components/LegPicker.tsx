"use client";

import React, { useEffect, useRef, useState } from "react";
import { Train, RefreshCw, AlertTriangle, Loader2, Info } from "lucide-react";
import { STATIONS } from "./BookingWidget";
import { customerPrice } from "@/lib/hhr/pricing";
import type { StationCode } from "@/lib/hhr/stations";
import type { HhrTrain, Tariff, TrainFares, TravelClass } from "@/lib/hhr/types";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; trains: HhrTrain[]; fetchedAt: string; bookingNotOpen: boolean };

type FaresLoad =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; fares: TrainFares };

export interface LegSelection {
  train: HhrTrain;
  travelClass: TravelClass;
  tariff: Tariff;
  /** HHR's seat count for the chosen class, as of the last time the timetable was loaded. */
  seatsLeft: number;
}

const LOW_SEATS = 10;
// Fares older than this are re-fetched when a train is selected again.
const FARES_STALE_MS = 4 * 60_000;

function shortName(code: string, lang: "en" | "ar") {
  const station = STATIONS.find((s) => s.id === code);
  if (!station) return code;
  return lang === "en" ? station.nameEn.split(" (")[0] : station.nameAr;
}

function isStale(fetchedAt: string) {
  return Date.now() - new Date(fetchedAt).getTime() > FARES_STALE_MS;
}

function formatDuration(min: number) {
  return `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, "0")}m`;
}

/**
 * Picks one journey (timetable, seats and HHR's own fares for a single from/to/date). Used once
 * for a one-way search, and twice (outbound + return) for a round trip — HHR's own fare lookup
 * only ever covers a single direction on a single date, so a round trip is always two independent
 * legs on our side too.
 */
export default function LegPicker({
  heading,
  from,
  to,
  date,
  seatsNeeded,
  lang,
  onChange,
  initialTrains,
  initialFetchedAt,
  initialBookingNotOpen,
}: {
  heading: React.ReactNode;
  from: StationCode;
  to: StationCode;
  date: string;
  seatsNeeded: number;
  lang: "en" | "ar";
  onChange: (selection: LegSelection | null) => void;
  /** Server-fetched first paint (see app/results/page.tsx): when given, skips the mount-time client
   * fetch entirely — the list is already in the HTML, so there's no loading spinner on first view.
   * The "Try again" button still fetches /api/timetable as normal for any later retry. */
  initialTrains?: HhrTrain[];
  initialFetchedAt?: string;
  initialBookingNotOpen?: boolean;
}) {
  const [load, setLoad] = useState<LoadState>(() =>
    initialTrains
      ? { status: "ready", trains: initialTrains, fetchedAt: initialFetchedAt ?? new Date().toISOString(), bookingNotOpen: Boolean(initialBookingNotOpen) }
      : { status: "loading" }
  );
  const [reloadKey, setReloadKey] = useState(0);
  // The from/to/date this instance's server-supplied initial data is for, so the fetch effect can
  // skip re-requesting the exact same leg it was already handed. A ref rather than a one-shot
  // boolean: React Strict Mode runs effects twice on mount in dev (mount → cleanup → mount again),
  // so a flag that flips permanently false on the first run gets "used up" before the second,
  // real-world run sees it — this stays correct across that, since it's a stable comparison, not
  // something consumed by reading it once.
  const initialDataKey = useRef(initialTrains ? `${from}|${to}|${date}` : null);
  const [selected, setSelected] = useState<{ trainNumber: string; travelClass: TravelClass } | null>(null);
  const [tariff, setTariff] = useState<Tariff | null>(null);
  const [fares, setFares] = useState<Record<string, FaresLoad>>({});

  // Load the real timetable + seats from our API (which reads HHR). Skipped when the server already
  // supplied this exact leg's first page (reloadKey === 0 and nothing about the leg has changed);
  // the "Try again" button bumping reloadKey always fetches for real.
  useEffect(() => {
    if (reloadKey === 0 && initialDataKey.current === `${from}|${to}|${date}`) return;
    const controller = new AbortController();
    fetch(`/api/timetable?from=${from}&to=${to}&date=${date}`, { signal: controller.signal })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body?.error ?? "Request failed");
        setLoad({ status: "ready", trains: body.trains, fetchedAt: body.fetchedAt, bookingNotOpen: Boolean(body.bookingNotOpen) });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setLoad({ status: "error", message: err instanceof Error ? err.message : "" });
      });
    return () => controller.abort();
  }, [from, to, date, reloadKey]);

  const trains = load.status === "ready" ? load.trains : [];
  const seatsFor = (t: HhrTrain, c: TravelClass) => t.seats[c] ?? 0;
  const selectedTrain = trains.find((t) => t.trainNumber === selected?.trainNumber) ?? null;
  const selectedSeats = selectedTrain && selected ? seatsFor(selectedTrain, selected.travelClass) : null;

  // Report the finished selection (train + class + tariff) up to the parent whenever it changes.
  useEffect(() => {
    if (selectedTrain && selected && tariff && selectedSeats !== null) {
      onChange({ train: selectedTrain, travelClass: selected.travelClass, tariff, seatsLeft: selectedSeats });
    } else {
      onChange(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTrain, selected, tariff, selectedSeats]);

  const loadFares = (trainNumber: string) => {
    setFares((prev) => ({ ...prev, [trainNumber]: { status: "loading" } }));
    fetch(`/api/fares?from=${from}&to=${to}&date=${date}&train=${trainNumber}`)
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body?.error ?? "Request failed");
        setFares((prev) => ({ ...prev, [trainNumber]: { status: "ready", fares: body } }));
      })
      .catch((err) => {
        setFares((prev) => ({
          ...prev,
          [trainNumber]: { status: "error", message: err instanceof Error ? err.message : "" },
        }));
      });
  };

  const selectClass = (train: HhrTrain, travelClass: TravelClass) => {
    setSelected({ trainNumber: train.trainNumber, travelClass });
    setTariff(null);
    const existing = fares[train.trainNumber];
    const stale = existing?.status === "ready" && isStale(existing.fares.fetchedAt);
    if (!existing || existing.status === "error" || stale) loadFares(train.trainNumber);
  };

  const t = (en: string, ar: string) => (lang === "en" ? en : ar);

  return (
    <div>
      <div className="flex items-center justify-between gap-3 pb-2">
        <h3 className="text-sm font-bold text-gray-800">{heading}</h3>
        {load.status === "ready" && (
          <span className="text-[11px] text-gray-500">
            {t("Seats as of", "المقاعد حتى")}{" "}
            {new Date(load.fetchedAt).toLocaleTimeString(lang === "en" ? "en-GB" : "ar-SA", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        )}
      </div>

      {load.status === "loading" && (
        <div className="py-12 flex flex-col items-center gap-3 text-gray-500 text-sm">
          <Loader2 className="w-6 h-6 animate-spin text-[#006c35]" />
          {t("Loading live timetable…", "جارٍ تحميل جدول الرحلات…")}
        </div>
      )}

      {load.status === "error" && (
        <div className="py-10 flex flex-col items-center gap-3 text-center">
          <AlertTriangle className="w-8 h-8 text-amber-500" />
          <p className="text-sm text-gray-700 max-w-sm">
            {load.message || t("Could not load the timetable.", "تعذر تحميل جدول الرحلات.")}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoad({ status: "loading" });
              setReloadKey((k) => k + 1);
            }}
            className="px-5 py-2 border border-[#006c35] text-[#006c35] hover:bg-[#006c35]/10 rounded-lg text-sm font-bold flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            {t("Try again", "حاول مرة أخرى")}
          </button>
        </div>
      )}

      {load.status === "ready" && trains.length === 0 && (
        <div className="py-10 text-center text-sm text-gray-600">
          {load.bookingNotOpen
            ? t(
                "Booking is not open yet for this date. Please choose an earlier date.",
                "الحجز غير متاح بعد لهذا التاريخ. يرجى اختيار تاريخ أقرب."
              )
            : t(
                "No trains found for this route and date. Try another date.",
                "لا توجد رحلات لهذا المسار والتاريخ. جرّب تاريخاً آخر."
              )}
        </div>
      )}

      {load.status === "ready" && trains.length > 0 && (
        <>
          <div
            className="hidden sm:grid sm:grid-cols-[90px_90px_80px_110px_90px] gap-3 px-4 pb-1 text-[10px] font-bold uppercase tracking-wide text-gray-500"
            dir="ltr"
          >
            <span>{t("Departure time", "وقت المغادرة")}</span>
            <span>{t("Arrival time", "وقت الوصول")}</span>
            <span>{t("Duration", "المدة")}</span>
            <span>{t("Train number", "رقم القطار")}</span>
            <span>{t("Stops", "التوقفات")}</span>
          </div>

          <div className="space-y-3">
            {trains.map((train) => (
              <div
                key={train.trainNumber}
                className={`border rounded-xl p-4 transition-all duration-200 ${
                  selected?.trainNumber === train.trainNumber
                    ? "border-[#006c35] ring-2 ring-[#006c35]/20 bg-emerald-50/20"
                    : "border-gray-200 bg-white"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4" dir="ltr">
                  <div className="grid grid-cols-4 sm:grid-cols-[90px_90px_80px_110px_90px] gap-3" dir="ltr">
                    <div>
                      <span className="sm:hidden block text-[10px] font-bold uppercase text-gray-400">
                        {t("Departure", "المغادرة")}
                      </span>
                      <span className="text-base sm:text-lg font-extrabold text-gray-900">{train.departTime}</span>
                    </div>
                    <div>
                      <span className="sm:hidden block text-[10px] font-bold uppercase text-gray-400">
                        {t("Arrival", "الوصول")}
                      </span>
                      <span className="text-base sm:text-lg font-extrabold text-gray-900">{train.arriveTime}</span>
                    </div>
                    <div>
                      <span className="sm:hidden block text-[10px] font-bold uppercase text-gray-400">
                        {t("Duration", "المدة")}
                      </span>
                      <span className="text-sm font-semibold text-gray-600">
                        {formatDuration(train.durationMin)}
                      </span>
                    </div>
                    <div>
                      <span className="sm:hidden block text-[10px] font-bold uppercase text-gray-400">
                        {t("Train number", "رقم القطار")}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-gray-800">
                        <Train className="w-3.5 h-3.5 text-[#006c35] shrink-0" />
                        {train.trainNumber}
                      </span>
                    </div>
                    <div className="hidden sm:block">
                      <span
                        className={`text-sm font-semibold ${
                          train.stops === 0 ? "text-emerald-700" : "text-gray-600"
                        }`}
                      >
                        {train.stops === 0
                          ? t("Non-stop", "مباشر")
                          : t(`${train.stops} ${train.stops === 1 ? "Stop" : "Stops"}`, `${train.stops} توقف`)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-stretch gap-3 shrink-0" dir={lang === "ar" ? "rtl" : "ltr"}>
                    {(["economy", "business"] as const).map((cls) => {
                      const left = seatsFor(train, cls);
                      const fits = left >= seatsNeeded;
                      const isSelected =
                        selected?.trainNumber === train.trainNumber && selected.travelClass === cls;
                      return (
                        <button
                          key={cls}
                          type="button"
                          disabled={!fits}
                          onClick={() => selectClass(train, cls)}
                          className={`p-3 rounded-lg border text-start transition-all min-w-[112px] ${
                            isSelected ? "border-[#006c35] bg-[#006c35]/10" : "border-gray-200 hover:bg-gray-50"
                          } disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent`}
                        >
                          <div
                            className={`text-[10px] uppercase font-bold ${
                              cls === "business" ? "text-[#006c35]" : "text-gray-500"
                            }`}
                          >
                            {cls === "business" ? t("Business", "الأعمال") : t("Economy", "الاقتصادية")}
                          </div>
                          <div
                            title={t(
                              "Total remaining across all coaches of this class on this train",
                              "إجمالي المقاعد المتبقية في جميع عربات هذه الدرجة بهذه الرحلة"
                            )}
                            className={`text-[11px] mt-0.5 ${
                              left === 0
                                ? "text-red-600 font-semibold"
                                : left < LOW_SEATS
                                  ? "text-amber-600 font-semibold"
                                  : "text-gray-500"
                            }`}
                          >
                            {left === 0
                              ? t("Sold out", "نفدت المقاعد")
                              : !fits
                                ? t(`Only ${left} left`, `متبقي ${left} فقط`)
                                : t(`${left} seats left`, `${left} مقعد متبقٍ`)}
                          </div>
                          <div className="text-[9px] text-gray-400 leading-tight">
                            {t("(all coaches, this class)", "(كل العربات، هذه الدرجة)")}
                          </div>
                          {fits && !isSelected && (
                            <div className="text-[10px] mt-1 text-[#006c35] font-semibold">
                              {t("View fares", "عرض الأسعار")}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="sm:hidden mt-2">
                  <span className="block text-[10px] font-bold uppercase text-gray-400">
                    {t("Stops", "التوقفات")}
                  </span>
                  <span
                    className={`text-sm font-semibold ${train.stops === 0 ? "text-emerald-700" : "text-gray-700"}`}
                  >
                    {train.stops === 0
                      ? t("Non-stop", "مباشر")
                      : t(`${train.stops} ${train.stops === 1 ? "Stop" : "Stops"}`, `${train.stops} توقف`)}
                  </span>
                </div>

                <div className="text-xs text-gray-500 mt-2">
                  {train.via.length === 0
                    ? t("Direct", "مباشر")
                    : `${t("Stops", "التوقفات")}: ${train.via.map((c) => shortName(c, lang)).join("، ")}`}
                </div>

                {selected?.trainNumber === train.trainNumber && (
                  <FarePanel
                    state={fares[train.trainNumber]}
                    travelClass={selected.travelClass}
                    picked={tariff}
                    onPick={setTariff}
                    onRetry={() => loadFares(train.trainNumber)}
                    lang={lang}
                  />
                )}
              </div>
            ))}
          </div>

          <p className="flex items-start gap-2 text-[11px] text-gray-500 leading-relaxed mt-3">
            <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            {t(
              "Fares are HHR's own prices per adult for this train, as of the time shown. Child, infant and special-needs discounts are applied by HHR. Seat counts are the total left across all coaches of that class on the train, not one coach. Seats are allocated by HHR; seat selection is not available.",
              "الأسعار هي أسعار القطار الأصلية للبالغ الواحد لهذه الرحلة وقت العرض. تُطبَّق خصومات الأطفال والرضع وذوي الاحتياجات من قبل القطار. عدد المقاعد هو الإجمالي المتبقي في جميع عربات هذه الدرجة، وليس عربة واحدة فقط. يتم توزيع المقاعد من قبل القطار ولا يمكن اختيار المقعد."
            )}
          </p>
        </>
      )}
    </div>
  );
}

function FarePanel({
  state,
  travelClass,
  picked,
  onPick,
  onRetry,
  lang,
}: {
  state: FaresLoad | undefined;
  travelClass: TravelClass;
  picked: Tariff | null;
  onPick: (tariff: Tariff) => void;
  onRetry: () => void;
  lang: "en" | "ar";
}) {
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);
  const className = travelClass === "business" ? t("Business", "الأعمال") : t("Economy", "الاقتصادية");

  return (
    <div className="mt-4 pt-4 border-t border-gray-100" aria-live="polite">
      {(!state || state.status === "loading") && (
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <Loader2 className="w-4 h-4 animate-spin text-[#006c35]" />
          {t(
            "Getting HHR's fares for this train… ",
            "جارٍ جلب أسعار القطار لهذه الرحلة… قد يستغرق ذلك حتى 20 ثانية."
          )}
        </div>
      )}

      {state?.status === "error" && ( 
        <div className="flex flex-wrap items-center gap-3 text-sm text-amber-800">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{state.message || t("Could not load the fares for this train.", "تعذر تحميل أسعار هذه الرحلة.")}</span>
          <button type="button" onClick={onRetry} className="underline font-semibold">
            {t("Try again", "حاول مرة أخرى")}
          </button>
        </div>
      )}

      {state?.status === "ready" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[#04160d]">
            <span className="font-bold text-gray-700">
              {className} {t("fares (per adult)", "الأسعار (للبالغ الواحد)")}
            </span>
            <span>
              {t("as of", "حتى")}{" "}
              {new Date(state.fares.fetchedAt).toLocaleTimeString(lang === "en" ? "en-GB" : "ar-SA", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>

          {state.fares[travelClass].length === 0 ? (
            <p className="text-sm text-gray-600">
              {t(
                "HHR is not offering any fare for this class on this train right now.",
                "لا يعرض القطار أي سعر لهذه الدرجة في هذه الرحلة حالياً."
              )}
            </p>
          ) : (
            state.fares[travelClass].map((option) => {
              const isPicked = picked?.name === option.name && picked.price === option.price;
              return (
                <button
                  key={option.name}
                  type="button"
                  onClick={() => onPick(option)}
                  aria-pressed={isPicked}
                  className={`w-full flex items-center justify-between gap-4 rounded-lg border px-4 py-3 text-sm text-start transition-colors ${
                    isPicked ? "border-[#006c35] bg-[#006c35]/10" : "border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                        isPicked ? "border-[#006c35] bg-[#006c35]" : "border-gray-300"
                      }`}
                    />
                    <span className="font-semibold text-gray-800">{option.name}</span>
                  </span>
                  <span className="font-extrabold text-gray-900">
                    {/* Display only — selection/comparison above and everything submitted to the
                        server still uses option.price (HHR's real fare), never this marked-up one. */}
                    <bdi>SAR {customerPrice(option.price).toFixed(2)}</bdi>
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
