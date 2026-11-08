import { NextRequest, NextResponse } from "next/server";
import { createCheckoutForTrip, StripeNotConfiguredError } from "@/lib/stripe";
import { getTripRequests } from "@/lib/db";
import { SITE_LABEL, type Site } from "@/lib/site";
import { clientIp, createLimiter } from "@/lib/rateLimit";

const isLimited = createLimiter(10, 60_000);

/** The public base URL of the website the booking was made on, for Stripe's redirect targets — not
 * request.nextUrl.origin, which behind nginx is the internal localhost:3000 address. Taken from SITE_URL
 * (comma-separated) when it lists that website, otherwise built from the website's own domain, so a
 * customer is always sent back to the site they booked on. Never derived from the Host header. */
function siteOrigin(site: Site): string {
  const label = SITE_LABEL[site];
  const configured = (process.env.SITE_URL ?? "")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
  return configured.find((origin) => origin.toLowerCase().includes(label)) ?? `https://${label}`;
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
    const first = getTripRequests(reference)[0];
    if (!first) return NextResponse.json({ error: "notfound" }, { status: 404 });
    const result = await createCheckoutForTrip(reference, siteOrigin(first.site));
    if (!result.ok) {
      const status = result.error === "notfound" ? 404 : 409;
      return NextResponse.json({ error: result.error }, { status });
    }
    return NextResponse.json({ url: result.url });
  } catch (err) {
    if (err instanceof StripeNotConfiguredError) console.error("[payments/checkout] BLOCKED:", err.message);
    else console.error("[payments/checkout] failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
