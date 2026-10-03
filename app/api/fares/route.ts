import { NextRequest, NextResponse } from "next/server";
import { getCachedTrainFares } from "@/lib/hhr/cache";
import { isStationCode } from "@/lib/hhr/stations";
import { HhrError } from "@/lib/hhr/types";
import { clientIp, createLimiter } from "@/lib/rateLimit";
import { saudiDateISO } from "@/lib/date";

// Each uncached lookup is several requests to HHR, so keep this tighter than the timetable.
const isLimited = createLimiter(15, 60_000);

export async function GET(request: NextRequest) {
  if (isLimited(clientIp(request))) {
    return NextResponse.json({ error: "Too many requests, please try again shortly." }, { status: 429 });
  }

  const { searchParams } = request.nextUrl;
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const date = searchParams.get("date") ?? "";
  const train = searchParams.get("train") ?? "";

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
  if (!/^\d{3,10}$/.test(train)) {
    return NextResponse.json({ error: "Invalid train." }, { status: 400 });
  }

  try {
    return NextResponse.json(await getCachedTrainFares(from, to, date, train));
  } catch (err) {
    if (err instanceof HhrError && err.kind === "notFound") {
      return NextResponse.json({ error: "This train is not listed for that date." }, { status: 404 });
    }
    const kind = err instanceof HhrError ? err.kind : "unreachable";
    console.error(`[fares] ${from}->${to} ${date} ${train} failed (${kind}):`, err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "HHR fares are temporarily unavailable. Please try again in a moment." },
      { status: 502 }
    );
  }
}
