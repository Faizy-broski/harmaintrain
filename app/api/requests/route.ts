import { NextRequest, NextResponse } from "next/server";
import { bookingRequestSchema, type LegInput } from "@/lib/requestSchema";
import { fetchTimetable } from "@/lib/hhr/client";
import { fetchTrainFares } from "@/lib/hhr/fares-live";
import { HhrError } from "@/lib/hhr/types";
import { insertTripIfSeatsAvailable, type NewRequest } from "@/lib/db";
import { clientIp, createLimiter } from "@/lib/rateLimit";
import { saudiDateISO } from "@/lib/date";
import { siteFromHeaders } from "@/lib/site";
import { sendTeamAlertSoon, sendTripEmailSoon } from "@/lib/mail";
import type { HhrTrain } from "@/lib/hhr/types";

const isLimited = createLimiter(5, 60_000);
const MAX_BODY_BYTES = 50_000;

type LegError = "pastDate" | "trainGone" | "priceChanged" | "hhrUnavailable";

interface LegCheck {
  ok: true;
  train: HhrTrain;
  hhrSeatsLeft: number;
}
interface LegCheckFailure {
  ok: false;
  error: LegError;
  /** For priceChanged: the fares HHR offers now for this leg's class, so the page can update the price itself. */
  fares?: { name: string; price: number }[];
}

/** Fresh, uncached reads of HHR for one leg: seats and the fare must not rely on numbers minutes old. */
async function checkLeg(leg: LegInput): Promise<LegCheck | LegCheckFailure> {
  if (leg.date < saudiDateISO()) return { ok: false, error: "pastDate" };

  let train: HhrTrain | undefined;
  let fares;
  try {
    const [timetable, trainFares] = await Promise.all([
      fetchTimetable(leg.from, leg.to, leg.date),
      fetchTrainFares(leg.from, leg.to, leg.date, leg.trainNumber),
    ]);
    train = timetable.trains.find((t) => t.trainNumber === leg.trainNumber);
    fares = trainFares;
  } catch (err) {
    if (err instanceof HhrError && err.kind === "notFound") return { ok: false, error: "trainGone" };
    console.error("[requests] HHR check failed:", err instanceof Error ? err.message : err);
    return { ok: false, error: "hhrUnavailable" };
  }
  if (!train) return { ok: false, error: "trainGone" };

  // The customer chose a specific HHR fare; it must still exist at exactly that price.
  const stillOffered = fares[leg.travelClass].some(
    (t) => t.name === leg.tariffName && Math.abs(t.price - leg.tariffPrice) < 0.005
  );
  if (!stillOffered) {
    // Fares and train details only (no personal data), so a refusal can be explained afterwards.
    console.error(
      `[requests] priceChanged ${leg.from}->${leg.to} ${leg.date} train ${leg.trainNumber} ${leg.travelClass}: asked "${leg.tariffName}" ${leg.tariffPrice}, HHR offers ${JSON.stringify(fares[leg.travelClass])}`
    );
    return { ok: false, error: "priceChanged", fares: fares[leg.travelClass] };
  }

  const hhrSeatsLeft = train.seats[leg.travelClass];
  if (hhrSeatsLeft === null) return { ok: false, error: "hhrUnavailable" };

  return { ok: true, train, hhrSeatsLeft };
}

// Request bodies hold passport/ID details: never log them, only error codes.
export async function POST(request: NextRequest) {
  if (isLimited(clientIp(request))) {
    return NextResponse.json({ error: "rateLimited" }, { status: 429 });
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "tooLarge" }, { status: 413 });
  }

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const parsed = bookingRequestSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid", issues: parsed.error.issues.map((i) => ({ path: i.path, code: i.message })) },
      { status: 400 }
    );
  }
  const input = parsed.data;

  // Bots fill the hidden field. Pretend it worked so they don't adapt.
  if (input.website) {
    return NextResponse.json({ references: ["REQ-000000"] });
  }

  // Verify every leg against HHR before touching the database — a round trip is all-or-nothing.
  const checks = await Promise.all(input.legs.map(checkLeg));
  const failedIndex = checks.findIndex((c): c is LegCheckFailure => !c.ok);
  if (failedIndex !== -1) {
    const failure = checks[failedIndex] as LegCheckFailure;
    const status = failure.error === "hhrUnavailable" ? 502 : failure.error === "pastDate" ? 400 : 409;
    return NextResponse.json({ error: failure.error, legIndex: failedIndex, ...(failure.fares ? { fares: failure.fares } : {}) }, { status });
  }
  const okChecks = checks as LegCheck[];

  const travelers = input.travelers.map((t) => ({ ...t, middleName: t.middleName || undefined }));
  const legs = input.legs.map((leg, i): { req: NewRequest; hhrSeatsLeft: number } => ({
    req: {
      from: leg.from,
      to: leg.to,
      date: leg.date,
      trainNumber: okChecks[i].train.trainNumber,
      departTime: okChecks[i].train.departTime,
      arriveTime: okChecks[i].train.arriveTime,
      travelClass: leg.travelClass,
      adults: input.adults,
      children: input.children,
      infants: input.infants,
      tariffName: leg.tariffName,
      tariffPrice: leg.tariffPrice,
      phone: `${input.phonePrefix}${input.phone}`,
      email: input.email,
      lang: input.lang,
      site: siteFromHeaders(request.headers),
      travelers,
    },
    hhrSeatsLeft: okChecks[i].hhrSeatsLeft,
  }));

  try {
    const result = insertTripIfSeatsAvailable(legs);
    if (!result.ok) {
      return NextResponse.json(
        { error: "seats", legIndex: result.legIndex, available: result.available },
        { status: 409 }
      );
    }
    sendTripEmailSoon(result.tripGroup ?? result.references[0], "received");
    sendTeamAlertSoon(result.tripGroup ?? result.references[0], "received");
    return NextResponse.json({ references: result.references, tripGroup: result.tripGroup });
  } catch (err) {
    console.error("[requests] insert failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
