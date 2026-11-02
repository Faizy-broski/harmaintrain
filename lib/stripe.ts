import Stripe from "stripe";
import { getRequest, getTripRequests, listTravelers, markPaymentPaid, markRefunded, setStripeSession } from "@/lib/db";
import { legTotal, type FareTraveler } from "@/lib/hhr/pricing";

// Lazily constructed (not at module load) so the app still boots without Stripe configured —
// only payment routes need the key, and failing there with a clear message beats a crash on
// every request that happens to import this file.
let client: Stripe | null = null;
function stripeClient(): Stripe {
  if (client) return client;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not configured");
  client = new Stripe(key);
  return client;
}

/** How long an unpaid Checkout Session stays open before Stripe fires checkout.session.expired. */
const CHECKOUT_EXPIRY_MINUTES = 45;

export type CheckoutError = "notfound" | "alreadyPaid" | "notEligible";

/**
 * Creates (or recreates, after a decline) a single Stripe Checkout Session covering every leg of
 * this request/trip, at the marked-up price the customer was already shown (via legTotal — the same
 * function every display on the site uses, so the charge can never drift from what they saw).
 * `origin` is the site's own public base URL, used to build the success/cancel redirect targets.
 */
export async function createCheckoutForTrip(
  referenceOrTripGroup: string,
  origin: string
): Promise<{ ok: true; url: string } | { ok: false; error: CheckoutError }> {
  const rows = getTripRequests(referenceOrTripGroup);
  if (rows.length === 0) return { ok: false, error: "notfound" };
  if (rows.some((r) => r.status !== "new")) return { ok: false, error: "notEligible" };
  if (rows.some((r) => r.payment_status === "paid" || r.payment_status === "refunded")) {
    return { ok: false, error: "alreadyPaid" };
  }

  const travelersByRequest = listTravelers(rows.map((r) => r.id));
  const label = rows[0].trip_group ?? rows[0].reference;

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = rows.map((r) => {
    const travelers: FareTraveler[] = (travelersByRequest.get(r.id) ?? []).map((tv) => ({
      kind: tv.kind,
      prm: Boolean(tv.prm),
    }));
    const amount = r.tariff_price !== null ? legTotal({ tariffPrice: r.tariff_price, travelClass: r.travel_class }, travelers) : 0;
    const legLabel = r.leg === "outbound" ? "Outbound" : r.leg === "return" ? "Return" : "Journey";
    return {
      price_data: {
        currency: "sar",
        unit_amount: Math.round(amount * 100),
        product_data: {
          name: `${legLabel}: ${r.from_station} → ${r.to_station}, ${r.travel_date} (${r.reference})`,
        },
      },
      quantity: 1,
    };
  });

  const stripe = stripeClient();
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: lineItems,
    customer_email: rows[0].contact_email,
    success_url: `${origin}/payment/success?ref=${encodeURIComponent(label)}`,
    cancel_url: `${origin}/payment/retry?ref=${encodeURIComponent(label)}`,
    expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_EXPIRY_MINUTES * 60,
    metadata: { tripRef: label },
  });

  if (!session.url) throw new Error("Stripe did not return a Checkout URL");
  setStripeSession(rows.map((r) => r.id), session.id);
  return { ok: true, url: session.url };
}

export type RefundError = "notfound" | "notPaid" | "stripe";

/** Operator-initiated refund of an already-paid request (and its sibling leg, if any — they were
 * charged together as one Stripe payment, so a refund has to cover the whole thing at once). */
export async function refundRequest(id: number): Promise<{ ok: true } | { ok: false; error: RefundError }> {
  const row = getRequest(id);
  if (!row) return { ok: false, error: "notfound" };
  if (row.payment_status !== "paid" || !row.stripe_payment_intent_id) {
    return { ok: false, error: "notPaid" };
  }

  try {
    await stripeClient().refunds.create({ payment_intent: row.stripe_payment_intent_id });
  } catch (err) {
    console.error("[stripe] refund failed:", err instanceof Error ? err.message : err);
    return { ok: false, error: "stripe" };
  }

  const rows = row.trip_group ? getTripRequests(row.trip_group) : [row];
  for (const r of rows) markRefunded(r.id);
  return { ok: true };
}

export function verifyWebhookSignature(rawBody: string, signature: string): Stripe.Event {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new Error("STRIPE_WEBHOOK_SECRET is not configured");
  return stripeClient().webhooks.constructEvent(rawBody, signature, secret);
}

/**
 * Used by /payment/success to reconcile immediately: Stripe's redirect to success_url and its
 * checkout.session.completed webhook are not ordered relative to each other, so the browser can
 * arrive before the webhook does. Re-checking the session directly here closes that gap without
 * weakening the webhook as the actual source of truth (markPaymentPaid stays idempotent either way).
 */
export async function retrieveCheckoutSession(sessionId: string): Promise<Stripe.Checkout.Session> {
  return stripeClient().checkout.sessions.retrieve(sessionId);
}

export type PaymentCheck = "paid" | "unpaid" | "no-session" | "notfound" | "stripe";

/** Admin "Check payment with Stripe": asks Stripe directly about this request's checkout and records
 * the payment if it went through — for when the webhook never arrived (e.g. the domain was down). */
export async function syncPaymentFromStripe(id: number): Promise<PaymentCheck> {
  const row = getRequest(id);
  if (!row) return "notfound";
  if (row.payment_status === "paid") return "paid";
  if (!row.stripe_checkout_session_id) return "no-session";
  try {
    const session = await retrieveCheckoutSession(row.stripe_checkout_session_id);
    if (session.payment_status !== "paid") return "unpaid";
    const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
    if (!paymentIntentId) return "stripe";
    markPaymentPaid(session.id, session.metadata?.tripRef ?? row.trip_group ?? row.reference, paymentIntentId, (session.amount_total ?? 0) / 100);
    return "paid";
  } catch (err) {
    console.error("[stripe] payment check failed:", err instanceof Error ? err.message : err);
    return "stripe";
  }
}
