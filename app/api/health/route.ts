import { NextResponse } from "next/server";
import { getHhrHealth } from "@/lib/hhr/health";

export const dynamic = "force-dynamic";

/**
 * Passive health of the HHR connection, based on real traffic (it never calls HHR itself, so it
 * can't be used to hammer them). Point an uptime monitor at it: 200 unless HHR is "down" (503).
 * Use `npm run check:hhr` for an active probe.
 */
export function GET() {
  const health = getHhrHealth();
  return NextResponse.json(
    { ...health, checkedAt: new Date().toISOString() },
    { status: health.status === "down" ? 503 : 200, headers: { "Cache-Control": "no-store" } }
  );
}
