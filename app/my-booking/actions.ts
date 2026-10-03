"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { findRequestForCustomer } from "@/lib/db";
import { clientIp, createFailureLimiter } from "@/lib/rateLimit";

// A wrong guess counts as a failure (this endpoint is a guessing target: reference + email).
// A real customer typing their own details right won't be blocked by their own past mistakes for long.
const lookupFailures = createFailureLimiter(10, 15 * 60_000);

export async function lookupBookingAction(formData: FormData) {
  const ip = clientIp({ headers: await headers() } as unknown as Request);
  const reference = String(formData.get("reference") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const lang = formData.get("lang") === "ar" ? "ar" : "en";

  if (lookupFailures.isBlocked(ip)) {
    redirect(`/my-booking?lang=${lang}&error=rate`);
  }
  if (!reference || !email) {
    redirect(`/my-booking?lang=${lang}&error=missing`);
  }

  const found = findRequestForCustomer(reference, email);
  if (!found) {
    lookupFailures.recordFailure(ip);
    redirect(`/my-booking?lang=${lang}&error=notfound`);
  }

  redirect(`/my-booking/${found.reference}?email=${encodeURIComponent(email)}&lang=${lang}`);
}
