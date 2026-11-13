import { NextRequest, NextResponse } from "next/server";
import { saveDraft } from "@/lib/db";
import { isStationCode } from "@/lib/hhr/stations";
import { clientIp, createLimiter } from "@/lib/rateLimit";
import { siteFromHeaders } from "@/lib/site";

// The booking form calls this while someone fills it in, once an email or phone number has been typed, so a
// customer who walks away can be followed up. Contact + trip only; nothing about passports or IDs.
const isLimited = createLimiter(60, 10 * 60_000);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const int = (v: unknown, min: number, max: number) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
};

export async function POST(request: NextRequest) {
  if (isLimited(clientIp(request))) return NextResponse.json({ error: "rateLimited" }, { status: 429 });
  const raw = await request.text();
  if (raw.length > 20000) return NextResponse.json({ error: "tooLarge" }, { status: 413 });
  let b: Record<string, unknown>;
  try {
    b = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  if (!b || typeof b !== "object" || b.website) return NextResponse.json({ ok: true }); // bots: pretend it worked

  const id = str(b.id, 64);
  const email = str(b.email, 200).toLowerCase();
  const phone = (str(b.phonePrefix, 6) + str(b.phone, 20)).replace(/\D/g, "");
  const from = str(b.from, 10);
  const to = str(b.to, 10);
  const date = str(b.date, 10);
  const returnDate = str(b.returnDate, 10);
  const adults = int(b.adults, 0, 9);
  const children = int(b.children, 0, 9);
  const infants = int(b.infants, 0, 9);
  const total = Number(b.total);
  const travelClass = b.travelClass === "business" ? "business" : "economy";

  const validEmail = EMAIL.test(email);
  const validPhone = phone.length >= 9 && phone.length <= 15;
  if (
    !/^[A-Za-z0-9-]{8,64}$/.test(id) ||
    (!validEmail && !validPhone) ||
    !isStationCode(from) || !isStationCode(to) || !DATE.test(date) || (returnDate && !DATE.test(returnDate)) ||
    adults === null || children === null || infants === null || !Number.isFinite(total)
  ) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  // Everything typed so far, cleaned: only known fields, bounded lengths, at most 9 travelers / 2 legs.
  const TRAVELER_FIELDS = ["kind", "firstName", "middleName", "familyName", "dob", "gender", "docType", "docId", "docExpiry", "nationality"];
  const travelers = (Array.isArray(b.travelers) ? b.travelers : []).slice(0, 9).map((t) => {
    const o: Record<string, string | boolean> = {};
    for (const k of TRAVELER_FIELDS) o[k] = str((t as Record<string, unknown>)?.[k], 80);
    o.prm = Boolean((t as Record<string, unknown>)?.prm);
    return o;
  });
  const legs = (Array.isArray(b.legs) ? b.legs : []).slice(0, 2).map((l) => {
    const o = (l ?? {}) as Record<string, unknown>;
    return {
      from: str(o.from, 10), to: str(o.to, 10), date: str(o.date, 10), trainNumber: str(o.trainNumber, 10),
      travelClass: str(o.travelClass, 10), tariffName: str(o.tariffName, 60), tariffPrice: Number(o.tariffPrice) || 0,
    };
  });

  saveDraft({
    id,
    details: JSON.stringify({ legs, travelers }),
    site: siteFromHeaders(request.headers),
    email: validEmail ? email : "",
    phone: validPhone ? phone : "",
    name: str(b.name, 80),
    from_station: from,
    to_station: to,
    travel_date: date,
    return_date: returnDate || null,
    travel_class: travelClass,
    adults, children, infants,
    total: Math.round(total * 100) / 100,
    lang: b.lang === "ar" ? "ar" : "en",
  });
  return NextResponse.json({ ok: true });
}
