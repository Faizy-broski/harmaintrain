"use client";

import { useRouter } from "next/navigation";
import BookingRequestForm, { type RequestLeg } from "@/components/BookingRequestForm";

/** Thin client wrapper: BookingRequestForm itself is unchanged, this just gives it router-based
 * navigation instead of the modal's onClose/onBack callbacks. */
export default function BookingFlow({
  legs,
  adults,
  childCount,
  infants,
  lang,
}: {
  legs: RequestLeg[];
  adults: number;
  childCount: number;
  infants: number;
  lang: "en" | "ar";
}) {
  const router = useRouter();
  const outbound = legs[0];
  const returnLeg = legs[1];

  return (
    <BookingRequestForm
      legs={legs}
      adults={adults}
      childCount={childCount}
      infants={infants}
      lang={lang}
      onClose={() => router.push("/")}
      onBack={(refresh) => {
        if (!refresh) {
          router.back();
          return;
        }
        // Availability changed — go back to a FRESH /results fetch (not router.back(), which could
        // show a cached page), same search, so the customer picks again against current seats.
        const qs = new URLSearchParams({
          from: outbound.from,
          to: outbound.to,
          date: outbound.date,
          tripType: returnLeg ? "round-trip" : "one-way",
          adults: String(adults),
          children: String(childCount),
          infants: String(infants),
          lang,
        });
        if (returnLeg) qs.set("returnDate", returnLeg.date);
        router.push(`/results?${qs.toString()}`);
      }}
    />
  );
}
