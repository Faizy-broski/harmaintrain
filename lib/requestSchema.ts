import { z } from "zod";
import { STATION_CODES } from "@/lib/hhr/stations";
import { saudiDateISO } from "@/lib/date";

// Validation shared by the request form (client) and POST /api/requests (server).
// Error messages are short codes; the form maps them to English/Arabic text.

export const MAX_SEATS_PER_REQUEST = 10;
export const MAX_LEGS = 2;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const NAME = /^[\p{L}][\p{L}\p{M}\s'.-]*$/u;
const DOC_ID = /^[A-Za-z0-9-]+$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const isoDate = z.string().regex(ISO_DATE, "invalidDate");

const traveler = z.object({
  kind: z.enum(["adult", "child", "infant"]),
  firstName: z.string().trim().min(1, "required").max(50, "tooLong").regex(NAME, "invalidName"),
  middleName: z
    .string()
    .trim()
    .max(50, "tooLong")
    .refine((v) => v === "" || NAME.test(v), "invalidName")
    .optional(),
  familyName: z.string().trim().min(1, "required").max(50, "tooLong").regex(NAME, "invalidName"),
  dob: isoDate,
  gender: z.enum(["male", "female"], "required"),
  docType: z.enum(["passport", "national_id", "iqama"], "required"),
  docId: z.string().trim().min(4, "invalidDoc").max(30, "invalidDoc").regex(DOC_ID, "invalidDoc"),
  docExpiry: isoDate,
  nationality: z.string().trim().min(2, "required").max(60, "tooLong"),
  prm: z.boolean(),
});

// One journey: HHR's own fare lookup only ever covers a single direction on a single date, so a
// round trip is two of these — one outbound, one return — each verified against HHR separately.
const leg = z.object({
  from: z.enum(STATION_CODES),
  to: z.enum(STATION_CODES),
  date: isoDate,
  trainNumber: z.string().regex(/^\w{3,10}$/, "invalidTrain"),
  travelClass: z.enum(["economy", "business"]),
  // The HHR fare the customer chose (per adult). The server re-checks it against HHR before saving.
  tariffName: z.string().trim().min(1, "required").max(80),
  tariffPrice: z.number().positive().max(100000),
});

export const bookingRequestSchema = z
  .object({
    legs: z.array(leg).min(1).max(MAX_LEGS),
    adults: z.number().int().min(1).max(MAX_SEATS_PER_REQUEST),
    children: z.number().int().min(0).max(MAX_SEATS_PER_REQUEST),
    infants: z.number().int().min(0).max(MAX_SEATS_PER_REQUEST),
    travelers: z.array(traveler).min(1).max(20),
    phonePrefix: z.string().regex(/^\+\d{1,4}$/, "invalidPhone"),
    phone: z.string().transform((v) => v.replace(/[\s()-]/g, "")).pipe(z.string().regex(/^\d{6,14}$/, "invalidPhone")),
    phoneConfirm: z.string().transform((v) => v.replace(/[\s()-]/g, "")),
    email: z.string().trim().max(120).regex(EMAIL, "invalidEmail"),
    emailConfirm: z.string().trim(),
    acceptedTerms: z.boolean(),
    lang: z.enum(["en", "ar"]).default("en"),
    // Honeypot: real users never see or fill this.
    website: z.string().max(200).optional(),
  })
  .superRefine((v, ctx) => {
    const add = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: "custom", path, message });

    if (!v.acceptedTerms) add(["acceptedTerms"], "terms");
    if (v.adults + v.children > MAX_SEATS_PER_REQUEST) add(["adults"], "tooManyGuests");
    if (v.infants > v.adults) add(["infants"], "infantsPerAdult");

    v.legs.forEach((l, i) => {
      if (l.from === l.to) add(["legs", i, "to"], "sameStation");
    });
    if (v.legs.length === 2) {
      const [out, ret] = v.legs;
      if (ret.from !== out.to || ret.to !== out.from) add(["legs", 1], "notRoundTrip");
      if (ISO_DATE.test(out.date) && ISO_DATE.test(ret.date) && ret.date < out.date) {
        add(["legs", 1, "date"], "returnBeforeOutbound");
      }
    }

    if (v.phone !== v.phoneConfirm) add(["phoneConfirm"], "phoneMismatch");
    if (v.email.toLowerCase() !== v.emailConfirm.toLowerCase()) add(["emailConfirm"], "emailMismatch");

    const count = (k: "adult" | "child" | "infant") => v.travelers.filter((t) => t.kind === k).length;
    if (
      v.travelers.length !== v.adults + v.children + v.infants ||
      count("adult") !== v.adults ||
      count("child") !== v.children ||
      count("infant") !== v.infants
    ) {
      add(["travelers"], "travelerCount");
      return;
    }

    // A traveler's age category applies to the whole trip; check it against the first (earliest)
    // leg. Documents must stay valid through the last leg (the return, if there is one).
    const firstDate = v.legs[0]?.date;
    const lastDate = v.legs[v.legs.length - 1]?.date;
    const today = saudiDateISO();
    v.travelers.forEach((t, i) => {
      if (ISO_DATE.test(t.dob) && t.dob > today) {
        add(["travelers", i, "dob"], "dobFuture");
      } else if (ISO_DATE.test(t.dob) && firstDate && ISO_DATE.test(firstDate)) {
        const age = yearsBetween(t.dob, firstDate);
        if (age < 0) add(["travelers", i, "dob"], "invalidDate");
        else if (t.kind === "adult" && age < 12) add(["travelers", i, "dob"], "ageAdult");
        else if (t.kind === "child" && age >= 12) add(["travelers", i, "dob"], "ageChild");
        else if (t.kind === "infant" && age >= 2) add(["travelers", i, "dob"], "ageInfant");
      }
      if (ISO_DATE.test(t.docExpiry) && lastDate && ISO_DATE.test(lastDate) && t.docExpiry < lastDate) {
        add(["travelers", i, "docExpiry"], "expired");
      }
    });
  });

export type BookingRequestInput = z.infer<typeof bookingRequestSchema>;
export type LegInput = z.infer<typeof leg>;

/** Whole years between two YYYY-MM-DD dates (negative if `to` is before `from`). */
export function yearsBetween(from: string, to: string): number {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  let years = ty - fy;
  if (tm < fm || (tm === fm && td < fd)) years -= 1;
  return years;
}
