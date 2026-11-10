import { NextRequest, NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import { getRequest } from "@/lib/db";
import { fetchTimetable } from "@/lib/hhr/client";
import { siteFromHeaders } from "@/lib/site";

/** Live HHR seat count for one request's train and class. Fetched by the page after it has loaded,
 * so a slow answer from sar.hhr.sa never holds up opening a booking. */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value)) {
    return new NextResponse("Unauthorized", { status: 401 });
  }
  const r = getRequest(Number((await ctx.params).id));
  if (!r || r.site !== siteFromHeaders(await headers())) return new NextResponse("Not found", { status: 404 });

  const noStore = { headers: { "Cache-Control": "private, no-store" } };
  try {
    const { trains } = await fetchTimetable(r.from_station, r.to_station, r.travel_date);
    const seats = trains.find((t) => t.trainNumber === r.train_number)?.seats[r.travel_class];
    if (seats === undefined) return NextResponse.json({ state: "unlisted", train: r.train_number }, noStore);
    return NextResponse.json({ state: "ok", seats, need: r.seats }, noStore);
  } catch {
    return NextResponse.json({ state: "error" }, noStore);
  }
}
