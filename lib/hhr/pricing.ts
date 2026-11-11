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

/**
 * Our margin on top of HHR's own fare — applied in legTotal()/legBreakdown() below, NOT inside
 * fareFraction() (that stays pure HHR discount math: a 0–1 fraction of the base fare, with no
 * concept of our markup). Every customer/admin-facing price goes through legTotal() (ResultsFlow,
 * BookingRequestForm, the admin request page, the customer /my-booking page — no other call sites),
 * so adding it here is the one place it needs to live.
 *
 * IMPORTANT: scripts/hhr-book.mjs (the booking robot) does NOT call this function — it has its own
 * separate, inline copy of fareFraction's discount math, deliberately kept apart so its own price
 * sanity-check keeps comparing against HHR's raw, unmarked fare (the price we actually pay HHR),
 * never against what we charge the customer. Do not "simplify" by making the robot share this
 * function — that would make its safety check compare the wrong two numbers.
 */
/** Our markup per travel class: Economy 21%, Business 22%. */
export const MARKUP_BY_CLASS: Record<TravelClass, number> = { economy: 0.21, business: 0.22 };
const markupFor = (travelClass: TravelClass): number => MARKUP_BY_CLASS[travelClass];

/** A single HHR price (e.g. one "per adult" fare line) with our markup applied — for display spots
 * that show one plain price rather than a full traveler-list total (that's legTotal() instead).
 * NOT for admin-facing "what do I actually pay HHR" displays — those must stay the raw HHR price. */
export function customerPrice(hhrPrice: number, travelClass: TravelClass): number {
  return Math.round(hhrPrice * (1 + markupFor(travelClass)) * 100) / 100;
}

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
 * Estimated total for one leg across all travelers (per-traveler fares summed), WITH our markup
 * included — this is the price the customer sees and the price actually charged, never HHR's raw
 * fare. Rounded to the nearest halala. Pass the same traveler list for every leg of a round trip and
 * call once per leg.
 */
export function legTotal(leg: LegFare, travelers: FareTraveler[]): number {
  const sum = travelers.reduce((acc, tr) => acc + leg.tariffPrice * fareFraction(tr, leg.travelClass), 0);
  return Math.round(sum * (1 + markupFor(leg.travelClass)) * 100) / 100;
}

/** Per-traveler fare breakdown for one leg (markup included, same as legTotal), for an itemised display. */
export function legBreakdown(
  leg: LegFare,
  travelers: FareTraveler[]
): { kind: TravelerKind; prm: boolean; price: number }[] {
  return travelers.map((tr) => ({
    kind: tr.kind,
    prm: tr.prm,
    price: Math.round(leg.tariffPrice * fareFraction(tr, leg.travelClass) * (1 + markupFor(leg.travelClass)) * 100) / 100,
  }));
}
