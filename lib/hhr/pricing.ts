import type { TravelClass } from "./types";

/**
 * Discount rules applied to the per-adult tariff price. These are estimates shown to the customer
 * before booking — HHR's own booking page computes and charges the authoritative total when the
 * order is actually placed, and the booking robot (scripts/hhr-book.mjs) cross-checks against it.
 *
 *  - Child (seated): 50% off in Economy, 40% off in Business. From HHR's published fares page
 *    (sar.hhr.sa/travel/fares, checked 2026-10-03); not yet independently confirmed against a real
 *    booking the way infant and PRM below were.
 *  - Infant sharing a seat with an adult (max one per adult): FREE (100% off). HHR's published fares
 *    page says 90% off, but a real booking's own per-traveler price breakdown (2026-10-03, request
 *    REQ-FDQML4) showed SAR 0.00 for each of 2 infants — trust the real system over the page.
 *  - An infant given their own seat is priced as a child instead (HHR: "other infants occupying a
 *    seat are entitled to the same discounts as children"). Our booking flow never gives an infant
 *    their own seat (they travel on the adult's lap, uncounted in seatsNeeded), so this case does
 *    not arise here; it's noted for completeness if that ever changes.
 *  - PRM (reduced mobility): 50% off per the fares page, applied to adults and children alike (HHR's
 *    own search form offers PRM spaces for both), taking whichever of PRM/child discount is larger
 *    when both apply. NOT YET CONFIRMED against a real booking: the one live test that included PRM
 *    travelers also hit a separate bug (see hhr-book.mjs) that added extra, wrongly-priced phantom
 *    travelers, so that run's numbers can't be used to verify the PRM discount itself. Re-verify
 *    against a clean run before trusting this for real customer pricing.
 */
const CHILD_DISCOUNT: Record<TravelClass, number> = { economy: 0.5, business: 0.4 };
const INFANT_DISCOUNT = 1;
const PRM_DISCOUNT = 0.5;

export type TravelerKind = "adult" | "child" | "infant";

export interface FareTraveler {
  kind: TravelerKind;
  prm: boolean;
}

/** This traveler's fare as a fraction of the per-adult tariff price (1 = full fare). */
export function fareFraction(traveler: FareTraveler, travelClass: TravelClass): number {
  if (traveler.kind === "infant") return 1 - INFANT_DISCOUNT;
  const base = traveler.kind === "child" ? 1 - CHILD_DISCOUNT[travelClass] : 1;
  return traveler.prm ? Math.min(base, 1 - PRM_DISCOUNT) : base;
}

export interface LegFare {
  tariffPrice: number;
  travelClass: TravelClass;
}

/**
 * Estimated total for one leg across all travelers (per-traveler fares summed), rounded to the
 * nearest halala. Pass the same traveler list for every leg of a round trip and call once per leg.
 */
export function legTotal(leg: LegFare, travelers: FareTraveler[]): number {
  const sum = travelers.reduce((acc, tr) => acc + leg.tariffPrice * fareFraction(tr, leg.travelClass), 0);
  return Math.round(sum * 100) / 100;
}

/** Per-traveler fare breakdown for one leg, for an itemised display. */
export function legBreakdown(
  leg: LegFare,
  travelers: FareTraveler[]
): { kind: TravelerKind; prm: boolean; price: number }[] {
  return travelers.map((tr) => ({
    kind: tr.kind,
    prm: tr.prm,
    price: Math.round(leg.tariffPrice * fareFraction(tr, leg.travelClass) * 100) / 100,
  }));
}
