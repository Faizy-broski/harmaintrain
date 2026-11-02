import { NextRequest, NextResponse } from "next/server";
import { createCheckoutForTrip } from "@/lib/stripe";
import { clientIp, createLimiter } from "@/lib/rateLimit";

const isLimited = createLimiter(10, 60_000);

/** The site's own public base URL, for Stripe's redirect targets — not request.nextUrl.origin,
 * which behind nginx reflects the internal localhost:3000 address rather than the real domain.
 * SITE_URL may list several domains (comma-separated); the customer is sent back to whichever one
 * they booked on, falling back to the first. Only listed domains are ever used, so a spoofed Host
 * header can't redirect a payer elsewhere. */
function siteOrigin(request: NextRequest): string {
  const configured = (process.env.SITE_URL ?? "")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
  if (configured.length === 0) return request.nextUrl.origin;
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(",")[0].trim().toLowerCase();
  const match = configured.find((origin) => {
    try {
      return new URL(origin).host.toLowerCase() === host;
    } catch {
      return false;
    }
  });
  return match ?? configured[0];
}

export async function POST(request: NextRequest) {
  if (isLimited(clientIp(request))) {
    return NextResponse.json({ error: "rateLimited" }, { status: 429 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const reference = typeof (json as { reference?: unknown })?.reference === "string" ? (json as { reference: string }).reference.trim() : "";
  if (!reference) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  try {
    const result = await createCheckoutForTrip(reference, siteOrigin(request));
    if (!result.ok) {
      const status = result.error === "notfound" ? 404 : 409;
      return NextResponse.json({ error: result.error }, { status });
    }
    return NextResponse.json({ url: result.url });
  } catch (err) {
    console.error("[payments/checkout] failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
