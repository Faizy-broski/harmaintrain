"use client";

import React, { useEffect, useRef, useState } from "react";
import { Train, RefreshCw, AlertTriangle, Loader2, Info, CheckCircle2 } from "lucide-react";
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
  pickedAction,
}: {
  heading: React.ReactNode;
  /** Rendered directly under the fare list once a fare is picked, so the next step (e.g. "Request
   * this booking") sits right where the customer just clicked instead of at the end of the page. */
  pickedAction?: React.ReactNode;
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
      <div className="flex flex-wrap items-end justify-between gap-2 pb-4">
        <div>
          <h3 className="text-lg font-extrabold text-gray-900">{heading}</h3>
          {load.status === "ready" && trains.length > 0 && (
            <p className="text-xs text-gray-500 mt-0.5">
              {t(`${trains.length} trains available · choose a class to see fares`, `${trains.length} رحلة متاحة · اختر الدرجة لعرض الأسعار`)}
            </p>
          )}
        </div>
        {load.status === "ready" && (
          <span className="text-[11px] text-gray-500 bg-gray-50 border border-gray-200 rounded-full px-2.5 py-1">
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
          <Loader2 className="w-6 h-6 animate-spin text-[var(--ht-primary)]" />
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
            className="px-5 py-2 border border-[var(--ht-primary)] text-[var(--ht-primary)] hover:bg-[var(--ht-primary)]/10 rounded-lg text-sm font-bold flex items-center gap-2"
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
          <div className="space-y-4">
            {trains.map((train) => {
              const isTrainSelected = selected?.trainNumber === train.trainNumber;
              return (
                <div
                  key={train.trainNumber}
                  className={`rounded-2xl border bg-white transition-all duration-200 ${
                    isTrainSelected
                      ? "border-[var(--ht-primary)] ring-2 ring-[var(--ht-primary)]/15 shadow-lg"
                      : "border-gray-200 hover:border-[var(--ht-gold)]/60 hover:shadow-md"
                  }`}
                >
                  <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-5">
                    {/* Journey timeline */}
                    <div className="flex-1 min-w-0" dir="ltr">
                      <div className="flex items-center gap-3 sm:gap-5">
                        <div>
                          <div className="text-2xl sm:text-3xl font-extrabold text-gray-900 tabular-nums">{train.departTime}</div>
                          <div className="text-xs text-gray-500 mt-0.5">{shortName(from, lang)}</div>
                        </div>
                        <div className="flex-1 flex flex-col items-center min-w-[90px]">
                          <span className="text-[11px] font-semibold text-gray-500">{formatDuration(train.durationMin)}</span>
                          <div className="w-full flex items-center my-1.5">
                            <span className="w-2.5 h-2.5 rounded-full border-2 border-[var(--ht-gold)] bg-white shrink-0" />
                            <span className="flex-1 border-t-2 border-dashed border-[var(--ht-gold)]/40" />
                            <Train className="w-4 h-4 text-[var(--ht-primary)] mx-1.5 shrink-0" />
                            <span className="flex-1 border-t-2 border-dashed border-[var(--ht-gold)]/40" />
                            <span className="w-2.5 h-2.5 rounded-full bg-[var(--ht-gold)] shrink-0" />
                          </div>
                          <span className={`text-[11px] font-semibold ${train.stops === 0 ? "text-[var(--ht-primary)]" : "text-gray-500"}`}>
                            {train.stops === 0
                              ? t("Non-stop", "مباشر")
                              : t(`${train.stops} ${train.stops === 1 ? "stop" : "stops"}`, `${train.stops} توقف`)}
                          </span>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl sm:text-3xl font-extrabold text-gray-900 tabular-nums">{train.arriveTime}</div>
                          <div className="text-xs text-gray-500 mt-0.5">{shortName(to, lang)}</div>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ht-cream)] border border-[var(--ht-gold)]/25 px-2.5 py-1 font-bold text-[var(--ht-primary)]">
                          <Train className="w-3 h-3" />
                          {t("Train", "قطار")} {train.trainNumber}
                        </span>
                        {train.via.length > 0 && (
                          <span className="text-gray-500">
                            {t("Via", "عبر")} {train.via.map((c) => shortName(c, lang)).join(" · ")}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Class choice */}
                    <div className="grid grid-cols-2 gap-3 lg:w-[300px] shrink-0" dir={lang === "ar" ? "rtl" : "ltr"}>
                      {(["economy", "business"] as const).map((cls) => {
                        const left = seatsFor(train, cls);
                        const fits = left >= seatsNeeded;
                        const isSelected = isTrainSelected && selected?.travelClass === cls;
                        return (
                          <button
                            key={cls}
                            type="button"
                            disabled={!fits}
                            onClick={() => selectClass(train, cls)}
                            title={t(
                              "Total remaining across all coaches of this class on this train",
                              "إجمالي المقاعد المتبقية في جميع عربات هذه الدرجة بهذه الرحلة"
                            )}
                            className={`p-3 rounded-xl border-2 text-start transition-all ${
                              isSelected
                                ? "border-[var(--ht-primary)] bg-[var(--ht-primary)]/5"
                                : "border-gray-200 hover:border-[var(--ht-gold)] hover:bg-[var(--ht-cream)]"
                            } disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-gray-200 disabled:hover:bg-transparent`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-[11px] uppercase font-bold tracking-wide ${
                                  cls === "business" ? "text-[var(--ht-primary)]" : "text-gray-600"
                                }`}
                              >
                                {cls === "business" ? t("Business", "الأعمال") : t("Economy", "الاقتصادية")}
                              </span>
                              {isSelected && <CheckCircle2 className="w-4 h-4 text-[var(--ht-primary)] shrink-0" />}
                            </div>
                            <div
                              className={`text-xs mt-1 ${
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
                            {fits && !isSelected && (
                              <div className="text-[11px] mt-1.5 text-[var(--ht-primary)] font-bold">
                                {t("View fares →", "عرض الأسعار ←")}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {isTrainSelected && selected && (
                    <div className="px-4 sm:px-5 pb-5">
                      <FarePanel
                        state={fares[train.trainNumber]}
                        travelClass={selected.travelClass}
                        picked={tariff}
                        onPick={setTariff}
                        onRetry={() => loadFares(train.trainNumber)}
                        lang={lang}
                      />
                      {tariff && pickedAction && <div className="mt-4">{pickedAction}</div>}
                    </div>
                  )}
                </div>
              );
            })}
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
          <Loader2 className="w-4 h-4 animate-spin text-[var(--ht-primary)]" />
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
          <div className="flex items-center justify-between text-xs text-[var(--ht-dark)]">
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
            // Same name + price is one choice (guards against a repeated fare in old/cached answers); the key
            // includes the price so two different fares with one name never share a React key.
            state.fares[travelClass]
              .filter((o, i, all) => all.findIndex((x) => x.name === o.name && x.price === o.price) === i)
              .map((option) => {
              const isPicked = picked?.name === option.name && picked.price === option.price;
              return (
                <button
                  key={`${travelClass}|${option.name}|${option.price}`}
                  type="button"
                  onClick={() => onPick(option)}
                  aria-pressed={isPicked}
                  className={`w-full flex items-center justify-between gap-4 rounded-xl border-2 px-4 py-3.5 text-sm text-start transition-colors ${
                    isPicked ? "border-[var(--ht-primary)] bg-[var(--ht-primary)]/5" : "border-gray-200 hover:border-[var(--ht-gold)] hover:bg-[var(--ht-cream)]"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                        isPicked ? "border-[var(--ht-primary)] bg-[var(--ht-primary)]" : "border-gray-300"
                      }`}
                    />
                    <span className="font-semibold text-gray-800">{option.name}</span>
                  </span>
                  <span className="font-extrabold text-gray-900">
                    {/* Display only — selection/comparison above and everything submitted to the
                        server still uses option.price (HHR's real fare), never this marked-up one. */}
                    <bdi>SAR {customerPrice(option.price, travelClass).toFixed(2)}</bdi>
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
