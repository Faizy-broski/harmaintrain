import { NextRequest, NextResponse } from "next/server";
import { getTimetableForLeg } from "@/lib/hhr/cache";
import { isStationCode } from "@/lib/hhr/stations";
import { HhrError } from "@/lib/hhr/types";
import { clientIp, createLimiter } from "@/lib/rateLimit";
import { saudiDateISO } from "@/lib/date";

const isLimited = createLimiter(30, 60_000);

export async function GET(request: NextRequest) {
  if (isLimited(clientIp(request))) {
    return NextResponse.json({ error: "Too many requests, please try again shortly." }, { status: 429 });
  }

  const { searchParams } = request.nextUrl;
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const date = searchParams.get("date") ?? "";

  if (!isStationCode(from) || !isStationCode(to) || from === to) {
    return NextResponse.json({ error: "Invalid stations." }, { status: 400 });
  }
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`) : null;
  if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    return NextResponse.json({ error: "Invalid date, expected YYYY-MM-DD." }, { status: 400 });
  }
  if (date < saudiDateISO()) {
    return NextResponse.json({ error: "Date is in the past." }, { status: 400 });
  }

  try {
    const { trains, fetchedAt, bookingNotOpen } = await getTimetableForLeg(from, to, date);
    return NextResponse.json({ trains, fetchedAt, bookingNotOpen });
  } catch (err) {
    const kind = err instanceof HhrError ? err.kind : "unreachable";
    console.error(`[timetable] ${from}->${to} ${date} failed (${kind}):`, err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "The HHR timetable is temporarily unavailable. Please try again in a moment." },
      { status: 502 }
    );
  }
}
