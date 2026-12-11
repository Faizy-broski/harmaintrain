"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCircle, Copy, Loader2, AlertTriangle, Info } from "lucide-react";
import BookingProgress from "./BookingProgress";
import { bookingRequestSchema } from "@/lib/requestSchema";
import { STATIONS } from "./BookingWidget";
import type { StationCode } from "@/lib/hhr/stations";
import type { TravelClass } from "@/lib/hhr/types";
import { customerPrice, legTotal } from "@/lib/hhr/pricing";
import { saudiDateISO } from "@/lib/date";
import { HOLD_MINUTES } from "@/lib/hold";

type Lang = "en" | "ar";
type Kind = "adult" | "child" | "infant";

/** One journey (outbound, or return for a round trip), already chosen by the customer. */
export interface RequestLeg {
  from: StationCode;
  to: StationCode;
  date: string;
  trainNumber: string;
  departTime: string;
  arriveTime: string;
  travelClass: TravelClass;
  /** The HHR fare the customer chose, per adult */
  tariffName: string;
  tariffPrice: number;
}

interface Props {
  /** One leg for a one-way request, two (outbound, return) for a round trip. */
  legs: RequestLeg[];
  adults: number;
  childCount: number;
  infants: number;
  lang: Lang;
  /** `refresh` is true when availability changed and the customer needs to pick again. */
  onBack: (refresh: boolean) => void;
  onClose: () => void;
}

interface TravelerForm {
  kind: Kind;
  firstName: string;
  middleName: string;
  familyName: string;
  dob: string;
  gender: "" | "male" | "female";
  docType: "" | "passport" | "national_id" | "iqama";
  docId: string;
  docExpiry: string;
  nationality: string;
  prm: boolean;
}

function shortName(code: string, lang: Lang) {
  const station = STATIONS.find((s) => s.id === code);
  if (!station) return code;
  return lang === "en" ? station.nameEn.split(" (")[0] : station.nameAr;
}

const MESSAGES: Record<string, [string, string]> = {
  required: ["This field is required", "هذا الحقل مطلوب"],
  tooLong: ["Too long", "النص طويل جداً"],
  invalidName: ["Use letters only, as written in the travel document", "استخدم الأحرف فقط كما في وثيقة السفر"],
  invalidDate: ["Enter a valid date", "أدخل تاريخاً صحيحاً"],
  dobFuture: ["Date of birth can't be in the future", "لا يمكن أن يكون تاريخ الميلاد في المستقبل"],
  invalidDoc: ["Enter the document number (letters and digits only)", "أدخل رقم الوثيقة (أحرف وأرقام فقط)"],
  invalidPhone: ["Enter a valid phone number", "أدخل رقم هاتف صحيحاً"],
  invalidEmail: ["Enter a valid email address", "أدخل بريداً إلكترونياً صحيحاً"],
  terms: ["Please confirm to continue", "يرجى التأكيد للمتابعة"],
  phoneMismatch: ["Phone numbers do not match", "رقما الهاتف غير متطابقين"],
  emailMismatch: ["Email addresses do not match", "البريدان الإلكترونيان غير متطابقين"],
  ageAdult: ["An adult must be 12 or older on the outbound date", "يجب أن يكون البالغ 12 سنة أو أكثر في تاريخ الذهاب"],
  ageChild: ["A child must be under 12 on the outbound date", "يجب أن يكون الطفل دون 12 سنة في تاريخ الذهاب"],
  ageInfant: ["An infant must be under 2 on the outbound date", "يجب أن يكون الرضيع دون سنتين في تاريخ الذهاب"],
  expired: ["The document expires before the last leg of this trip", "تنتهي صلاحية الوثيقة قبل آخر رحلة في هذه الحجز"],
  infantsPerAdult: ["Only one infant per adult", "رضيع واحد فقط لكل بالغ"],
  tooManyGuests: ["Too many passengers for one request", "عدد المسافرين كبير لطلب واحد"],
  notRoundTrip: ["The return leg must go back to the outbound's starting station", "يجب أن تعود رحلة العودة إلى محطة انطلاق الذهاب"],
  returnBeforeOutbound: ["The return date must be on or after the outbound date", "يجب أن يكون تاريخ العودة في نفس تاريخ الذهاب أو بعده"],
};

const SERVER_ERRORS: Record<string, [string, string]> = {
  trainGone: [
    "This train is no longer listed by HHR. Please go back and choose another.",
    "لم تعد هذه الرحلة متاحة. يرجى الرجوع واختيار رحلة أخرى.",
  ],
  priceChanged: [
    "HHR's price for this fare has just changed. Please go back and choose a fare again.",
    "تغيّر سعر هذه الفئة للتو. يرجى الرجوع واختيار السعر من جديد.",
  ],
  hhrUnavailable: [
    "We couldn't check live seats with HHR just now. Please try again in a moment.",
    "تعذر التحقق من المقاعد المتاحة الآن. يرجى المحاولة بعد قليل.",
  ],
  pastDate: ["This date has passed.", "انتهى هذا التاريخ."],
  rateLimited: ["Too many attempts. Please wait a minute and try again.", "محاولات كثيرة. يرجى الانتظار دقيقة ثم إعادة المحاولة."],
  tooLarge: ["The request is too large.", "الطلب كبير جداً."],
  server: ["Something went wrong on our side. Please try again.", "حدث خطأ من جانبنا. يرجى المحاولة مرة أخرى."],
};

const PHONE_PREFIXES = [
  ["+966", "Saudi Arabia"], ["+971", "UAE"], ["+965", "Kuwait"], ["+974", "Qatar"], ["+973", "Bahrain"],
  ["+968", "Oman"], ["+962", "Jordan"], ["+20", "Egypt"], ["+90", "Türkiye"], ["+92", "Pakistan"],
  ["+91", "India"], ["+880", "Bangladesh"], ["+62", "Indonesia"], ["+60", "Malaysia"], ["+234", "Nigeria"],
  ["+44", "United Kingdom"], ["+1", "USA / Canada"], ["+61", "Australia"], ["+212", "Morocco"],
  ["+213", "Algeria"], ["+216", "Tunisia"], ["+249", "Sudan"], ["+967", "Yemen"], ["+963", "Syria"],
  ["+964", "Iraq"], ["+93", "Afghanistan"], ["+98", "Iran"], ["+63", "Philippines"], ["+94", "Sri Lanka"],
];

const NATIONALITIES = [
  "Afghan", "Albanian", "Algerian", "American", "Andorran", "Angolan", "Anguillan",
  "Citizen of Antigua and Barbuda", "Argentine", "Armenian", "Australian", "Austrian", "Azerbaijani",
  "Bahamian", "Bahraini", "Bangladeshi", "Barbadian", "Belarusian", "Belgian", "Belizean", "Beninese",
  "Bermudian", "Bhutanese", "Bolivian", "Citizen of Bosnia and Herzegovina", "Botswanan", "Brazilian",
  "British", "British Virgin Islander", "Bruneian", "Bulgarian", "Burkinan", "Burmese", "Burundian",
  "Cambodian", "Cameroonian", "Canadian", "Cape Verdean", "Cayman Islander", "Central African", "Chadian",
  "Chilean", "Chinese", "Colombian", "Comoran", "Congolese (Congo)", "Congolese (DRC)", "Cook Islander",
  "Costa Rican", "Croatian", "Cuban", "Cymraes", "Cymro", "Cypriot", "Czech",
  "Danish", "Djiboutian", "Dominican", "Citizen of the Dominican Republic", "Dutch",
  "East Timorese", "Ecuadorean", "Egyptian", "Emirati", "English", "Equatorial Guinean", "Eritrean",
  "Estonian", "Ethiopian",
  "Faroese", "Fijian", "Filipino", "Finnish", "French",
  "Gabonese", "Gambian", "Georgian", "German", "Ghanaian", "Gibraltarian", "Greek", "Greenlandic",
  "Grenadian", "Guamanian", "Guatemalan", "Citizen of Guinea-Bissau", "Guinean", "Guyanese",
  "Haitian", "Honduran", "Hong Konger", "Hungarian",
  "Icelandic", "Indian", "Indonesian", "Iranian", "Iraqi", "Irish", "Israeli", "Italian", "Ivorian",
  "Jamaican", "Japanese", "Jordanian",
  "Kazakh", "Kenyan", "Kittitian", "Citizen of Kiribati", "Kosovan", "Kuwaiti", "Kyrgyz",
  "Lao", "Latvian", "Lebanese", "Liberian", "Libyan", "Liechtenstein citizen", "Lithuanian",
  "Luxembourger",
  "Macanese", "Macedonian", "Malagasy", "Malawian", "Malaysian", "Maldivian", "Malian", "Maltese",
  "Marshallese", "Martiniquais", "Mauritanian", "Mauritian", "Mexican", "Micronesian", "Moldovan",
  "Monegasque", "Mongolian", "Montenegrin", "Montserratian", "Moroccan", "Mosotho", "Mozambican",
  "Namibian", "Nauruan", "Nepalese", "New Zealander", "Nicaraguan", "Nigerian", "Nigerien", "Niuean",
  "North Korean", "Northern Irish", "Norwegian",
  "Omani",
  "Pakistani", "Palauan", "Palestinian", "Panamanian", "Papua New Guinean", "Paraguayan", "Peruvian",
  "Pitcairn Islander", "Polish", "Portuguese", "Prydeinig", "Puerto Rican",
  "Qatari",
  "Romanian", "Russian", "Rwandan",
  "Salvadorean", "Sammarinese", "Samoan", "Sao Tomean", "Saudi Arabian", "Scottish", "Senegalese",
  "Serbian", "Citizen of Seychelles", "Sierra Leonean", "Singaporean", "Slovak", "Slovenian",
  "Solomon Islander", "Somali", "South African", "South Korean", "South Sudanese", "Spanish",
  "Sri Lankan", "St Helenian", "St Lucian", "Stateless", "Sudanese", "Surinamese", "Swazi", "Swedish",
  "Swiss", "Syrian",
  "Taiwanese", "Tajik", "Tanzanian", "Thai", "Togolese", "Tongan", "Trinidadian", "Tristanian",
  "Tunisian", "Turkish", "Turkmen", "Turks and Caicos Islander", "Tuvaluan",
  "Ugandan", "Ukrainian", "Uruguayan", "Uzbek",
  "Vatican citizen", "Citizen of Vanuatu", "Venezuelan", "Vietnamese", "Vincentian",
  "Wallisian", "Welsh",
  "Yemeni",
  "Zambian", "Zimbabwean",
];

const INPUT =
  "w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm bg-white hover:border-gray-400 transition-colors focus:outline-none focus:border-[var(--ht-primary)] focus:ring-1 focus:ring-[var(--ht-primary)] aria-[invalid=true]:border-red-500";

function blankTraveler(kind: Kind): TravelerForm {
  return {
    kind, firstName: "", middleName: "", familyName: "", dob: "", gender: "", docType: "",
    docId: "", docExpiry: "", nationality: "", prm: false,
  };
}

export default function BookingRequestForm({ legs: legsProp, adults, childCount, infants, lang, onBack, onClose }: Props) {
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);
  const msg = (code: string) => {
    const pair = MESSAGES[code];
    return pair ? pair[lang === "en" ? 0 : 1] : t("Please check this field", "يرجى التحقق من هذا الحقل");
  };
  // The legs as currently priced: HHR's price can move while the customer fills the form, and when it does
  // the price here is updated in place (see the priceChanged handling in submit) instead of sending them back.
  const [legs, setLegs] = useState(legsProp);
  const isRoundTrip = legs.length === 2;
  const [priceNotice, setPriceNotice] = useState<string | null>(null);

  const [travelers, setTravelers] = useState<TravelerForm[]>(() => [
    ...Array.from({ length: adults }, () => blankTraveler("adult")),
    ...Array.from({ length: childCount }, () => blankTraveler("child")),
    ...Array.from({ length: infants }, () => blankTraveler("infant")),
  ]);
  const [phonePrefix, setPhonePrefix] = useState("+966");
  const [phone, setPhone] = useState("");
  const [phoneConfirm, setPhoneConfirm] = useState("");
  const [email, setEmail] = useState("");
  const [emailConfirm, setEmailConfirm] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<{ message: string; refresh: boolean } | null>(null);
  const [result, setResult] = useState<{ references: string[]; tripGroup: string | null } | null>(null);
  const [copied, setCopied] = useState(false);
  const [checkoutError, setCheckoutError] = useState(false);
  const [holdExpired, setHoldExpired] = useState(false);
  const [checkoutStarting, setCheckoutStarting] = useState(false);

  // A field's error goes away as soon as the customer edits it.
  const clearErrors = (...keys: string[]) =>
    setErrors((prev) => {
      if (!keys.some((k) => k in prev)) return prev;
      const next = { ...prev };
      for (const k of keys) delete next[k];
      return next;
    });

  const setTraveler = (i: number, patch: Partial<TravelerForm>) => {
    setTravelers((list) => list.map((tr, idx) => (idx === i ? { ...tr, ...patch } : tr)));
    clearErrors(...Object.keys(patch).map((k) => `travelers.${i}.${k}`));
  };

  const seatCount = adults + childCount;
  // Reflects the real per-traveler PRM flags as the customer ticks them, so the price updates live.
  const total = legs.reduce(
    (sum, l) => sum + legTotal({ tariffPrice: l.tariffPrice, travelClass: l.travelClass }, travelers),
    0
  );
  const hasDiscount = travelers.some((tr) => tr.kind !== "adult" || tr.prm);

  // Saves who they are and what trip they wanted as soon as an email or phone is typed (and again when it or
  // the name changes), so staff can follow up if they leave without submitting. Failures are ignored.
  const draftId = useRef<string>("");
  const draftSubmitted = useRef(false);
  useEffect(() => {
    if (result) draftSubmitted.current = true;
  }, [result]);
  const lead = travelers[0];
  useEffect(() => {
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
    const phoneOk = (phonePrefix + phone).replace(/\D/g, "").length >= 9;
    if (!emailOk && !phoneOk) return;
    const timer = setTimeout(() => {
      if (draftSubmitted.current) return;
      if (!draftId.current) draftId.current = (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9-]/g, "");
      const first = legs[0];
      fetch("/api/drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          id: draftId.current,
          email: emailOk ? email.trim() : "",
          phonePrefix, phone: phoneOk ? phone : "",
          name: `${lead?.firstName ?? ""} ${lead?.familyName ?? ""}`.trim(),
          from: first.from, to: first.to, date: first.date,
          returnDate: legs.length === 2 ? legs[1].date : "",
          travelClass: first.travelClass, adults, children: childCount, infants, total, lang, website,
          legs: legs.map((l) => ({
            from: l.from, to: l.to, date: l.date, trainNumber: l.trainNumber,
            travelClass: l.travelClass, tariffName: l.tariffName, tariffPrice: l.tariffPrice,
          })),
          travelers,
        }),
      }).catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [email, phone, phonePrefix, travelers]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setPriceNotice(null);
    return send(legs, 0);
  };

  /** Validates and sends the booking. `legsNow` are the legs as priced right now; when HHR has moved a price
   * the legs are updated and this runs again straight away (at most twice), so the customer carries on to
   * payment without clicking again. Stripe's page then shows the exact total they pay. */
  const send = async (legsNow: typeof legs, attempt: number): Promise<void> => {
    const payload = {
      legs: legsNow.map((l) => ({
        from: l.from, to: l.to, date: l.date, trainNumber: l.trainNumber,
        travelClass: l.travelClass, tariffName: l.tariffName, tariffPrice: l.tariffPrice,
      })),
      adults, children: childCount, infants,
      travelers, phonePrefix, phone, phoneConfirm, email, emailConfirm,
      acceptedTerms: accepted, lang, website,
    };

    const parsed = bookingRequestSchema.safeParse(payload);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      requestAnimationFrame(() =>
        document.querySelector('[aria-invalid="true"]')?.scrollIntoView({ block: "center", behavior: "smooth" })
      );
      return;
    }
    setErrors({});

    setSubmitting(true);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));

      if (res.ok) {
        setResult({ references: body.references ?? [], tripGroup: body.tripGroup ?? null });
        return;
      }

      const legLabel =
        isRoundTrip && typeof body.legIndex === "number"
          ? ` (${body.legIndex === 0 ? t("outbound", "الذهاب") : t("return", "العودة")})`
          : "";

      if (res.status === 409 && body.error === "seats") {
        const left = Number(body.available ?? 0);
        const cls = legsNow[body.legIndex ?? 0]?.travelClass === "business" ? t("Business", "الأعمال") : t("Economy", "الاقتصادية");
        setServerError({
          refresh: true,
          message:
            left > 0
              ? t(
                  `Only ${left} ${cls} seat(s) are left on this train now${legLabel}. Please go back and adjust.`,
                  `المتبقي الآن ${left} مقعد فقط في هذه الدرجة${legLabel}. يرجى الرجوع والتعديل.`
                )
              : t(
                  `This class just sold out${legLabel}. Please go back and choose another train or class.`,
                  `نفدت مقاعد هذه الدرجة للتو${legLabel}. يرجى الرجوع واختيار رحلة أو درجة أخرى.`
                ),
        });
        return;
      }
      if (res.status === 400 && Array.isArray(body.issues)) {
        const next: Record<string, string> = {};
        for (const issue of body.issues as { path: (string | number)[]; code: string }[]) {
          const key = issue.path.join(".");
          if (!next[key]) next[key] = issue.code;
        }
        setErrors(next);
        return;
      }
      if (body.error === "priceChanged" && Array.isArray(body.fares)) {
        const i = typeof body.legIndex === "number" ? body.legIndex : 0;
        const leg = legsNow[i];
        const offered = body.fares as { name: string; price: number }[];
        // The same fare under its new price; or, when HHR now offers just one fare in this class, that one.
        const next = offered.find((f) => f.name === leg?.tariffName) ?? (offered.length === 1 ? offered[0] : null);
        if (leg && next) {
          const oldPrice = customerPrice(leg.tariffPrice, leg.travelClass);
          const newPrice = customerPrice(next.price, leg.travelClass);
          const updated = legsNow.map((l, idx) => (idx === i ? { ...l, tariffName: next.name, tariffPrice: next.price } : l));
          setLegs(updated);
          setPriceNotice(
            t(
              `HHR updated its price${legLabel}: SAR ${oldPrice.toFixed(2)} is now SAR ${newPrice.toFixed(2)}. Your booking has been updated with the new price.`,
              `حدّث القطار السعر${legLabel}: من ${oldPrice.toFixed(2)} إلى ${newPrice.toFixed(2)} ريال. تم تحديث حجزك بالسعر الجديد.`
            )
          );
          if (attempt < 2) return send(updated, attempt + 1);
          setServerError({ refresh: false, message: t("HHR's price keeps changing. Please press Submit again.", "سعر القطار يتغير باستمرار. يرجى الضغط على إرسال مرة أخرى.") });
          return;
        }
      }
      const pair = SERVER_ERRORS[body.error] ?? SERVER_ERRORS.server;
      setServerError({
        refresh: ["trainGone", "priceChanged", "pastDate"].includes(body.error),
        message: pair[lang === "en" ? 0 : 1] + legLabel,
      });
    } catch {
      setServerError({ refresh: false, message: SERVER_ERRORS.server[lang === "en" ? 0 : 1] });
    } finally {
      setSubmitting(false);
    }
  };

  const primaryReference = result?.tripGroup ?? result?.references[0] ?? "";
  const copyReference = async () => {
    if (!primaryReference) return;
    try {
      await navigator.clipboard.writeText(primaryReference);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable; the reference is shown on screen anyway
    }
  };

  const startCheckout = async (reference: string) => {
    setCheckoutStarting(true);
    setCheckoutError(false);
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.url) {
        window.location.href = body.url;
        return;
      }
      setHoldExpired(body.error === "expired");
      setCheckoutError(true);
    } catch {
      setCheckoutError(true);
    } finally {
      setCheckoutStarting(false);
    }
  };

  // The reference is shown first (so it survives even if payment is abandoned), then we move the
  // customer on to Stripe automatically — no separate "continue to payment" click needed. Guarded by
  // reference (not a one-shot flag) so React Strict Mode's dev-only double-mount can't fire this
  // twice and create two Checkout Sessions for the same request.
  const checkoutStartedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!primaryReference || checkoutStartedFor.current === primaryReference) return;
    checkoutStartedFor.current = primaryReference;
    startCheckout(primaryReference);
  }, [primaryReference]);

  // ---- Success ----
  if (result) {
    return (
      <div className="text-center py-10 space-y-4">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle className="w-10 h-10" />
        </div>
        <h3 className="text-xl font-bold text-gray-800">{t("Request received", "تم استلام طلبك")}</h3>
        <div>
          <div className="text-xs text-gray-500">
            {result.tripGroup ? t("Your round-trip reference", "رقم مرجع رحلتك") : t("Your reference", "رقم مرجعك")}
          </div>
          <div className="inline-flex items-center gap-2 mt-1">
            <span className="font-mono text-2xl font-bold text-[var(--ht-primary)]" dir="ltr">{primaryReference}</span>
            <button
              type="button"
              onClick={copyReference}
              aria-label={t("Copy reference", "نسخ الرقم")}
              className="p-1.5 rounded hover:bg-gray-100 text-gray-500"
            >
              <Copy className="w-4 h-4" />
            </button>
            {copied && <span className="text-xs text-emerald-600">{t("Copied", "تم النسخ")}</span>}
          </div>
          {result.tripGroup && result.references.length === 2 && (
            <div className="text-xs text-gray-500 mt-2" dir="ltr">
              {t("Outbound", "الذهاب")}: <span className="font-mono">{result.references[0]}</span>
              {"  ·  "}
              {t("Return", "العودة")}: <span className="font-mono">{result.references[1]}</span>
            </div>
          )}
        </div>
        <p className="text-sm text-gray-600 max-w-md mx-auto leading-relaxed">
          {t(
            `Your seat is held for ${HOLD_MINUTES} minutes — please complete payment within that time. Keep this reference to look up your booking.`,
            `مقعدك محجوز لمدة ${HOLD_MINUTES} دقيقة — يرجى إكمال الدفع خلال هذه المدة. احتفظ بهذا الرقم للبحث عن حجزك.`
          )}
        </p>

        {!checkoutError ? (
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="w-6 h-6 text-[var(--ht-primary)] animate-spin" />
            <p className="text-sm text-gray-600">{t("Taking you to secure payment…", "جارٍ تحويلك إلى صفحة الدفع الآمنة…")}</p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-red-600 max-w-md mx-auto">
              {holdExpired
                ? t(
                    `Your ${HOLD_MINUTES}-minute seat hold has ended without payment, so the seat was released. Please make a new booking.`,
                    `انتهت مدة حجز المقعد (${HOLD_MINUTES} دقيقة) دون إتمام الدفع، وتم إلغاء الحجز. يرجى إجراء حجز جديد.`
                  )
                : t(
                    "We couldn't start the payment step just now. Your request and seat hold are safe — try again below.",
                    "تعذّر بدء خطوة الدفع الآن. طلبك وحجز مقعدك بأمان — حاول مرة أخرى أدناه."
                  )}
            </p>
            {!holdExpired && (
              <button
                type="button"
                onClick={() => startCheckout(primaryReference)}
                disabled={checkoutStarting}
                className="px-8 py-2.5 bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-primary)] hover:opacity-95 disabled:opacity-50 text-white font-bold rounded-lg shadow-sm transition-all text-sm"
              >
                {checkoutStarting ? t("Starting…", "جارٍ البدء…") : t("Try payment again", "إعادة محاولة الدفع")}
              </button>
            )}
            <button type="button" onClick={onClose} className="block mx-auto text-xs text-gray-500 hover:text-gray-800 underline">
              {holdExpired ? t("Close", "إغلاق") : t("Pay later using my reference", "الدفع لاحقاً باستخدام رقم طلبي")}
            </button>
          </div>
        )}
      </div>
    );
  }

  // ---- Form ----
  const field = (path: string) => ({
    "aria-invalid": errors[path] ? (true as const) : undefined,
  });
  const errorText = (path: string) =>
    errors[path] ? <p className="text-[11px] text-red-600 mt-1">{msg(errors[path])}</p> : null;
  const label = (text: string, required = false) => (
    <span className="block text-xs font-semibold text-gray-600 mb-1">
      {text}
      {required && <span className="text-[var(--ht-primary)]"> *</span>}
    </span>
  );

  const kindLabel = (k: Kind) =>
    k === "adult" ? t("Adult", "بالغ") : k === "child" ? t("Child", "طفل") : t("Infant (no seat)", "رضيع (بدون مقعد)");
  const clsLabel = (c: TravelClass) => (c === "business" ? t("Business", "الأعمال") : t("Economy", "الاقتصادية"));

  const sectionHeader = (n: number, title: string, extra?: React.ReactNode) => (
    <div className="flex items-center gap-3 px-5 sm:px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-[var(--ht-cream)] to-white">
      <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[var(--ht-primary)] to-[var(--ht-gold)] text-white text-sm font-extrabold flex items-center justify-center shrink-0 shadow-sm">
        {n}
      </span>
      <h3 className="text-base font-extrabold text-gray-900">{title}</h3>
      {extra}
    </div>
  );
  const SECTION = "min-w-0 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden";
  const submitButton = (extra: string) => (
    <button
      type="submit"
      disabled={submitting}
      className={`px-8 py-3 bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-primary)] hover:opacity-95 disabled:opacity-60 text-white font-bold rounded-xl shadow-md shadow-[var(--ht-primary)]/25 text-sm items-center justify-center gap-2 transition-all ${extra}`}
    >
      {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
      {t("Submit request", "إرسال الطلب")}
      {!submitting && <ArrowRight className="w-4 h-4 rtl:rotate-180" />}
    </button>
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <BookingProgress step={2} lang={lang} onBack={() => onBack(false)} backLabel={t("Back to trains", "العودة إلى الرحلات")} />

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        {/* Trip summary — first on mobile, sticky right-hand column on desktop */}
        <aside className="lg:order-2 lg:sticky lg:top-28">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-primary)] px-5 py-3 text-white text-sm font-extrabold">
              {t("Trip summary", "ملخص الرحلة")}
            </div>
            <div className="p-5 space-y-4">
              {legs.map((leg, i) => (
                <div key={i}>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-wider font-bold text-gray-500">
                      {isRoundTrip ? (i === 0 ? t("Outbound", "الذهاب") : t("Return", "العودة")) : t("Your train", "رحلتك")}
                    </span>
                    <span className="text-[11px] text-gray-400" dir="ltr">{leg.date}</span>
                  </div>
                  <div className="text-sm font-bold text-gray-900 mt-0.5">
                    {shortName(leg.from, lang)} ➔ {shortName(leg.to, lang)}
                  </div>
                  <div className="mt-2 rounded-xl bg-[var(--ht-cream)] border border-[var(--ht-gold)]/25 px-3 py-2 text-xs text-gray-700 space-y-0.5">
                    <div className="flex justify-between gap-2" dir="ltr">
                      <span className="font-bold">{leg.departTime} → {leg.arriveTime}</span>
                      <span>{t("Train", "قطار")} {leg.trainNumber}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span>{clsLabel(leg.travelClass)} · {leg.tariffName}</span>
                      <bdi className="font-bold">SAR {customerPrice(leg.tariffPrice, leg.travelClass).toFixed(2)}</bdi>
                    </div>
                  </div>
                </div>
              ))}

              <div className="pt-4 border-t border-dashed border-gray-200 flex items-end justify-between">
                <span className="text-xs text-gray-500">
                  {seatCount} {t("seat(s)", "مقعد")}
                </span>
                <span className="text-right">
                  <span className="block text-[11px] uppercase tracking-wider font-bold text-[var(--ht-primary)]">
                    {t("Estimated total", "الإجمالي التقديري")}
                  </span>
                  <bdi className="text-xl font-extrabold text-gray-900">SAR {total.toFixed(2)}</bdi>
                </span>
              </div>
              {hasDiscount && (
                <p className="text-[11px] text-[var(--ht-primary)]">
                  {t("Child/infant/PRM discounts included.", "شاملاً خصومات الأطفال/الرضع/ذوي الإعاقة.")}
                </p>
              )}
              {submitButton("hidden lg:flex w-full")}
              <p className="text-[11px] text-gray-400 leading-relaxed">
                {t(
                  "Estimate from HHR's published fares; the final price is confirmed when we place your order.",
                  "تقدير وفق الأسعار المعلنة من الخطوط الحديدية؛ يُؤكَّد السعر النهائي عند تنفيذ طلبك."
                )}
              </p>
            </div>
          </div>
        </aside>

        <div className="lg:order-1 space-y-6 min-w-0">
          {/* Travelers */}
          {travelers.map((tr, i) => {
            const p = (f: string) => `travelers.${i}.${f}`;
            return (
              <fieldset key={i} className={SECTION}>
                <legend className="sr-only">
                  {t("Traveler", "المسافر")} {i + 1} — {kindLabel(tr.kind)}
                </legend>
                {sectionHeader(
                  i + 1,
                  `${t("Traveler", "المسافر")} ${i + 1}`,
                  <span className="ms-auto rounded-full bg-[var(--ht-cream)] border border-[var(--ht-gold)]/30 px-3 py-1 text-[11px] font-bold text-[var(--ht-primary)]">
                    {kindLabel(tr.kind)}
                  </span>
                )}

                <div className="p-5 sm:p-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <label>
                      {label(t("First name", "الاسم الأول"), true)}
                      <input className={INPUT} value={tr.firstName} autoComplete="off" {...field(p("firstName"))}
                        onChange={(e) => setTraveler(i, { firstName: e.target.value })} />
                      {errorText(p("firstName"))}
                    </label>
                    <label>
                      {label(t("Middle name", "الاسم الأوسط"))}
                      <input className={INPUT} value={tr.middleName} autoComplete="off" {...field(p("middleName"))}
                        onChange={(e) => setTraveler(i, { middleName: e.target.value })} />
                      {errorText(p("middleName"))}
                    </label>
                    <label>
                      {label(t("Family name", "اسم العائلة"), true)}
                      <input className={INPUT} value={tr.familyName} autoComplete="off" {...field(p("familyName"))}
                        onChange={(e) => setTraveler(i, { familyName: e.target.value })} />
                      {errorText(p("familyName"))}
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <label>
                      {label(t("Date of birth", "تاريخ الميلاد"), true)}
                      <input type="date" dir="ltr" className={INPUT} value={tr.dob} max={saudiDateISO()} {...field(p("dob"))}
                        onChange={(e) => {
                          const dob = e.target.value;
                          setTraveler(i, { dob });
                          // `max` only stops the picker; a hand-typed future date is flagged straight away.
                          if (dob && dob > saudiDateISO()) setErrors((prev) => ({ ...prev, [p("dob")]: "dobFuture" }));
                        }} />
                      {errorText(p("dob"))}
                    </label>
                    <label>
                      {label(t("Gender", "الجنس"), true)}
                      <select className={INPUT} value={tr.gender} {...field(p("gender"))}
                        onChange={(e) => setTraveler(i, { gender: e.target.value as TravelerForm["gender"] })}>
                        <option value="">{t("Select", "اختر")}</option>
                        <option value="male">{t("Male", "ذكر")}</option>
                        <option value="female">{t("Female", "أنثى")}</option>
                      </select>
                      {errorText(p("gender"))}
                    </label>
                    <label>
                      {label(t("Nationality", "الجنسية"), true)}
                      <select className={INPUT} value={tr.nationality} {...field(p("nationality"))}
                        onChange={(e) => setTraveler(i, { nationality: e.target.value })}>
                        <option value="">{t("Select", "اختر")}</option>
                        {NATIONALITIES.map((n) => <option key={n} value={n}>{n}</option>)}
                      </select>
                      {errorText(p("nationality"))}
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <label>
                      {label(t("Document type", "نوع الوثيقة"), true)}
                      <select className={INPUT} value={tr.docType} {...field(p("docType"))}
                        onChange={(e) => setTraveler(i, { docType: e.target.value as TravelerForm["docType"] })}>
                        <option value="">{t("Select", "اختر")}</option>
                        <option value="passport">{t("Passport", "جواز سفر")}</option>
                        <option value="national_id">{t("National ID", "هوية وطنية")}</option>
                        <option value="iqama">{t("Iqama (resident ID)", "إقامة")}</option>
                      </select>
                      {errorText(p("docType"))}
                    </label>
                    <label>
                      {label(t("Document number", "رقم الوثيقة"), true)}
                      <input dir="ltr" className={INPUT} value={tr.docId} autoComplete="off" {...field(p("docId"))}
                        onChange={(e) => setTraveler(i, { docId: e.target.value })} />
                      {errorText(p("docId"))}
                    </label>
                    <label>
                      {label(t("Date of expiry", "تاريخ الانتهاء"), true)}
                      <input type="date" dir="ltr" className={INPUT} value={tr.docExpiry} min={legs[legs.length - 1].date} {...field(p("docExpiry"))}
                        onChange={(e) => setTraveler(i, { docExpiry: e.target.value })} />
                      {errorText(p("docExpiry"))}
                    </label>
                  </div>

                  {/* Confirmed only functional for children: HHR's booking form has no PRM checkbox for
                      adult slots on this entry point (scripts/hhr-book.mjs stops rather than silently drop
                      an adult's PRM need), so it isn't offered here for adults either — nothing we can't
                      actually deliver on HHR's side. */}
                  {tr.kind === "child" && (
                    <label className="flex items-start gap-2 text-sm text-gray-700 bg-[var(--ht-cream)] border border-[var(--ht-gold)]/25 rounded-xl px-3 py-2.5">
                      <input type="checkbox" checked={tr.prm} className="w-4 h-4 mt-0.5 accent-[var(--ht-primary)]"
                        onChange={(e) => setTraveler(i, { prm: e.target.checked })} />
                      <span>
                        {t("Needs a PRM (wheelchair / reduced mobility) space", "يحتاج مقعد ذوي الإعاقة وقليلي الحركة (PRM)")}
                        <span className="block text-[11px] text-gray-500">
                          {t(
                            "50% fare discount; an eligible ID is checked when the order is placed on HHR.",
                            "خصم 50% على السعر؛ يُتحقق من صلاحية الهوية عند تنفيذ الحجز لدى الخطوط الحديدية."
                          )}
                        </span>
                      </span>
                    </label>
                  )}
                </div>
              </fieldset>
            );
          })}

          {/* Contact */}
          <fieldset className={SECTION}>
            <legend className="sr-only">{t("Contact information", "معلومات التواصل")}</legend>
            {sectionHeader(
              travelers.length + 1,
              t("Contact information", "معلومات التواصل"),
              <span className="ms-auto hidden sm:inline text-[11px] text-gray-500">
                {t("We'll send your booking updates here", "سنرسل تحديثات الحجز إليك هنا")}
              </span>
            )}
            <div className="p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label>
                  {label(t("Phone prefix", "مفتاح الدولة"), true)}
                  <select dir="ltr" className={INPUT} value={phonePrefix} {...field("phonePrefix")}
                    onChange={(e) => { setPhonePrefix(e.target.value); clearErrors("phonePrefix", "phone"); }}>
                    {PHONE_PREFIXES.map(([code, name]) => (
                      <option key={code} value={code}>{code} ({name})</option>
                    ))}
                  </select>
                </label>
                <label>
                  {label(t("Phone number", "رقم الهاتف"), true)}
                  <input type="tel" dir="ltr" autoComplete="tel-national" className={INPUT} value={phone}
                    {...field("phone")} onChange={(e) => { setPhone(e.target.value); clearErrors("phone", "phoneConfirm"); }} />
                  {errorText("phone")}
                </label>
                <label>
                  {label(t("Confirm phone number", "تأكيد رقم الهاتف"), true)}
                  <input type="tel" dir="ltr" autoComplete="off" className={INPUT} value={phoneConfirm}
                    {...field("phoneConfirm")} onChange={(e) => { setPhoneConfirm(e.target.value); clearErrors("phoneConfirm"); }} />
                  {errorText("phoneConfirm")}
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label>
                  {label(t("Email", "البريد الإلكتروني"), true)}
                  <input type="email" dir="ltr" autoComplete="email" className={INPUT} value={email}
                    {...field("email")} onChange={(e) => { setEmail(e.target.value); clearErrors("email", "emailConfirm"); }} />
                  {errorText("email")}
                </label>
                <label>
                  {label(t("Confirm email", "تأكيد البريد الإلكتروني"), true)}
                  <input type="email" dir="ltr" autoComplete="off" className={INPUT} value={emailConfirm}
                    {...field("emailConfirm")} onChange={(e) => { setEmailConfirm(e.target.value); clearErrors("emailConfirm"); }} />
                  {errorText("emailConfirm")}
                </label>
              </div>
            </div>
          </fieldset>

          {/* Honeypot: hidden from people and assistive tech, filled only by bots */}
          <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
            <label>
              Website
              <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </label>
          </div>

          {/* Confirm */}
          <section className={SECTION}>
            {sectionHeader(travelers.length + 2, t("Review & confirm", "المراجعة والتأكيد"))}
            <div className="p-5 sm:p-6 space-y-4">
              <div>
                <label className="flex items-start gap-3 text-sm text-gray-700">
                  <input type="checkbox" checked={accepted} className="w-4 h-4 mt-0.5 accent-[var(--ht-primary)]" {...field("acceptedTerms")}
                    onChange={(e) => { setAccepted(e.target.checked); clearErrors("acceptedTerms"); }} />
                  <span>
                    {t(
                      "I confirm these details match each traveler's travel document, and I understand this is a booking request, not a confirmed ticket.",
                      "أؤكد أن هذه البيانات تطابق وثيقة سفر كل مسافر، وأدرك أن هذا طلب حجز وليس تذكرة مؤكدة."
                    )}
                  </span>
                </label>
                {errorText("acceptedTerms")}
              </div>

              {Object.keys(errors).length > 0 && (
                <p className="text-sm text-red-600">
                  {errors.travelers ? t("The number of travelers does not match. Please go back and try again.", "عدد المسافرين غير متطابق. يرجى الرجوع والمحاولة مرة أخرى.") : t("Please fix the highlighted fields.", "يرجى تصحيح الحقول المظللة.")}
                </p>
              )}

              {priceNotice && (
                <div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900 flex items-start gap-2">
                  <Info className="w-4 h-4 mt-0.5 shrink-0" />
                  <p className="font-semibold">{priceNotice}</p>
                </div>
              )}

              {serverError && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <div className="space-y-2">
                    <p>{serverError.message}</p>
                    {serverError.refresh && (
                      <button type="button" onClick={() => onBack(true)} className="underline font-semibold">
                        {t("Back to trains", "العودة إلى الرحلات")}
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <button type="button" onClick={() => onBack(false)}
                  className="px-6 py-3 border border-gray-300 rounded-xl text-sm font-semibold text-gray-700 hover:border-[var(--ht-gold)] hover:text-[var(--ht-primary)]">
                  {t("Back", "رجوع")}
                </button>
                {submitButton("flex w-full sm:w-auto")}
              </div>
            </div>
          </section>
        </div>
      </div>
    </form>
  );
}
