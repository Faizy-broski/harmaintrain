import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import { isComingSoonHost, isHarmaintrainsHost } from "@/lib/site";

// On a site that is "coming soon" (see comingSoonSites in lib/site.ts) every public page shows the
// coming-soon page and the booking APIs refuse. These stay reachable: the admin (it has its own login),
// Stripe's webhook and the payment return pages, "my booking" look-ups for existing customers, and the
// health check.
const STAYS_OPEN = [/^\/admin(\/|$)/, /^\/api\/stripe(\/|$)/, /^\/api\/health$/, /^\/api\/payments(\/|$)/, /^\/payment(\/|$)/, /^\/my-booking(\/|$)/, /^\/coming-soon$/];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // There is one admin panel, on sarhhr.com. harmaintrains.com's bookings are filed there too.
  if (pathname.startsWith("/admin") && isHarmaintrainsHost(request.headers.get("x-forwarded-host") ?? request.headers.get("host"))) {
    return NextResponse.redirect(new URL(pathname + request.nextUrl.search, "https://sarhhr.com"));
  }

  if (isComingSoonHost(request.headers.get("x-forwarded-host") ?? request.headers.get("host")) && !STAYS_OPEN.some((re) => re.test(pathname))) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "This website is coming soon." }, { status: 503, headers: { "Retry-After": "86400" } });
    }
    return NextResponse.rewrite(new URL("/coming-soon", request.url));
  }

  // Optimistic guard for /admin. Every admin page and Server Action also verifies the session itself
  // (see app/admin/guard.ts), because Proxy must not be the only line of defence.
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    if (!verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value)) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }
  return NextResponse.next();
}

export const config = {
  // Everything except Next's own files and static assets.
  matcher: ["/((?!_next/|images/|favicon\.ico|icon\.svg|apple-icon\.png|.*\.(?:png|jpg|jpeg|svg|webp|gif|ico|css|js|txt|xml|woff2?)$).*)"],
};
