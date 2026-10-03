import { NextRequest, NextResponse } from "next/server";
import { getCachedBookableTrains, getCachedTimetable } from "@/lib/hhr/cache";
import { isStationCode } from "@/lib/hhr/stations";
import { HhrError } from "@/lib/hhr/types";
import { heldSeatsForTimetable } from "@/lib/db";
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
    const timetable = await getCachedTimetable(from, to, date);
    const { fetchedAt } = timetable;
    let trains = timetable.trains;
    let bookingNotOpen = false;

    // Only show trains HHR's booking page also lists; the timetable alone can show trains that cannot be booked
    // (it runs about a month further ahead than booking does).
    // If the booking page cannot be read, keep the timetable rather than show nothing.
    if (trains.length > 0) {
      try {
        const bookable = await getCachedBookableTrains(from, to, date, trains[0].trainNumber);
        trains = trains.filter((t) => bookable.has(t.trainNumber));
        bookingNotOpen = bookable.size === 0;
      } catch (err) {
        console.error("[timetable] could not verify bookable trains:", err instanceof Error ? err.message : err);
      }
    }

    // Seats promised to our own pending requests are not yet reflected in HHR's counts.
    let held = new Map<string, { business: number; economy: number }>();
    try {
      held = heldSeatsForTimetable(date, from, to);
    } catch (err) {
      // The final check at submit time is authoritative, so keep showing the timetable.
      console.error("[timetable] could not read held seats:", err instanceof Error ? err.message : err);
    }

    const withAvailability = trains.map((train) => {
      const h = held.get(train.trainNumber) ?? { business: 0, economy: 0 };
      return {
        ...train,
        seats: {
          business: train.seats.business === null ? null : Math.max(0, train.seats.business - h.business),
          economy: train.seats.economy === null ? null : Math.max(0, train.seats.economy - h.economy),
        },
        held: h,
      };
    });

    return NextResponse.json({ trains: withAvailability, fetchedAt, bookingNotOpen });
  } catch (err) {
    const kind = err instanceof HhrError ? err.kind : "unreachable";
    console.error(`[timetable] ${from}->${to} ${date} failed (${kind}):`, err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "The HHR timetable is temporarily unavailable. Please try again in a moment." },
      { status: 502 }
    );
  }
}
