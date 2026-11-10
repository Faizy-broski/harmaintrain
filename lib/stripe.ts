import Stripe from "stripe";
import {
  cancelExpiredHold,
  getRequest,
  getState,
  getTripRequests,
  isHoldExpired,
  isPaymentIntentRecorded,
  listExpiredHoldTrips,
  listTravelers,
  listTripSessions,
  markPaymentPaid,
  markRefunded,
  markRefundedByPaymentIntent,
  recordStripeSession,
  recordUnmatchedPayment,
  setState,
  setStripeSession,
} from "@/lib/db";
import { legTotal, type FareTraveler } from "@/lib/hhr/pricing";
import type { Site } from "@/lib/site";
import { sendTeamAlertSoon, sendTripEmailSoon } from "@/lib/mail";

/**
 * Each domain can take payments into its own Stripe account. "default" uses STRIPE_SECRET_KEY /
 * STRIPE_WEBHOOK_SECRET; every other account uses the same names suffixed with its id in upper case
 * (e.g. STRIPE_SECRET_KEY_SARHHR) and serves the hosts listed for it here. A booking records the
 * account its session was created on (stripe_account), so refunds and checks go back to the same one.
 */
export const DEFAULT_STRIPE_ACCOUNT = "default";
const ACCOUNT_HOSTS: Record<string, string[]> = {
  sarhhr: ["sarhhr.com", "www.sarhhr.com"],
};
const ALL_ACCOUNTS = [DEFAULT_STRIPE_ACCOUNT, ...Object.keys(ACCOUNT_HOSTS)];

/** The Stripe account a website's payments go to when it has its own keys (harmaintrains = default). */
export function stripeAccountForSite(site: Site): string {
  return site === "harmaintrains" ? DEFAULT_STRIPE_ACCOUNT : site;
}

/** The domain an account takes payments for, for admin display. */
export function stripeAccountLabel(account: string | null): string {
  if (!account || account === DEFAULT_STRIPE_ACCOUNT) return "harmaintrains.com";
  return ACCOUNT_HOSTS[account]?.[0] ?? account;
}

function envFor(name: "STRIPE_SECRET_KEY" | "STRIPE_WEBHOOK_SECRET", account: string): string | undefined {
  return process.env[account === DEFAULT_STRIPE_ACCOUNT ? name : `${name}_${account.toUpperCase()}`];
}

/** Thrown when a website's own Stripe keys are missing. Charging that website's customers on another
 * account would put their money in the wrong place, so checkout refuses instead of falling back. */
export class StripeNotConfiguredError extends Error {}

/** The Stripe account that takes a booking's payment, decided by the website the booking was made on. */
export function stripeAccountForBooking(site: Site): string {
  const account = stripeAccountForSite(site);
  if (!envFor("STRIPE_SECRET_KEY", account)) {
    throw new StripeNotConfiguredError(`STRIPE_SECRET_KEY_${account.toUpperCase()} is not configured, so ${site} payments cannot be taken`);
  }
  return account;
}

// Lazily constructed (not at module load) so the app still boots without Stripe configured —
// only payment routes need the key, and failing there with a clear message beats a crash on
// every request that happens to import this file.
const clients = new Map<string, Stripe>();
function stripeClient(account: string | null = DEFAULT_STRIPE_ACCOUNT): Stripe {
  const id = account ?? DEFAULT_STRIPE_ACCOUNT;
  const cached = clients.get(id);
  if (cached) return cached;
  const key = envFor("STRIPE_SECRET_KEY", id);
  if (!key) throw new Error(`Stripe secret key for account "${id}" is not configured`);
  const client = new Stripe(key);
  clients.set(id, client);
  return client;
}

/** Stripe's own expiry for a Checkout Session. 30 minutes is the shortest Stripe allows, so
 * releaseExpiredHolds() closes the session earlier, when the HOLD_MINUTES seat hold runs out. */
const CHECKOUT_EXPIRY_MINUTES = 30;

export type CheckoutError = "notfound" | "alreadyPaid" | "notEligible" | "expired";

/**
 * Creates (or recreates, after a decline) a single Stripe Checkout Session covering every leg of
 * this request/trip, at the marked-up price the customer was already shown (via legTotal — the same
 * function every display on the site uses, so the charge can never drift from what they saw).
 * `origin` is the site's own public base URL, used to build the success/cancel redirect targets;
 * its host also picks the Stripe account that takes the payment.
 */
export async function createCheckoutForTrip(
  referenceOrTripGroup: string,
  origin: string
): Promise<{ ok: true; url: string } | { ok: false; error: CheckoutError }> {
  const rows = getTripRequests(referenceOrTripGroup);
  if (rows.length === 0) return { ok: false, error: "notfound" };
  if (rows.some((r) => r.payment_status === "paid" || r.payment_status === "refunded")) {
    return { ok: false, error: "alreadyPaid" };
  }
  if (rows.some((r) => r.status === "cancelled" || isHoldExpired(r))) return { ok: false, error: "expired" };
  if (rows.some((r) => r.status !== "new")) return { ok: false, error: "notEligible" };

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

  const account = stripeAccountForBooking(rows[0].site);
  const stripe = stripeClient(account);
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
  recordStripeSession(session.id, account, label);
  setStripeSession(rows.map((r) => r.id), session.id, account);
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
    await stripeClient(row.stripe_account).refunds.create({ payment_intent: row.stripe_payment_intent_id });
  } catch (err) {
    console.error("[stripe] refund failed:", err instanceof Error ? err.message : err);
    return { ok: false, error: "stripe" };
  }

  const rows = row.trip_group ? getTripRequests(row.trip_group) : [row];
  for (const r of rows) markRefunded(r.id);
  return { ok: true };
}

/** Verifies a webhook against each account's signing secret in turn; the one that matches says
 * which account sent it. Throws if none does. */
export function verifyWebhookSignature(rawBody: string, signature: string): { event: Stripe.Event; account: string } {
  let lastError: unknown = new Error("No STRIPE_WEBHOOK_SECRET is configured");
  for (const account of ALL_ACCOUNTS) {
    const secret = envFor("STRIPE_WEBHOOK_SECRET", account);
    if (!secret) continue;
    try {
      return { event: Stripe.webhooks.constructEvent(rawBody, signature, secret), account };
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

/**
 * Used by /payment/success to reconcile immediately: Stripe's redirect to success_url and its
 * checkout.session.completed webhook are not ordered relative to each other, so the browser can
 * arrive before the webhook does. Re-checking the session directly here closes that gap without
 * weakening the webhook as the actual source of truth (markPaymentPaid stays idempotent either way).
 */
export async function retrieveCheckoutSession(sessionId: string, account: string | null): Promise<Stripe.Checkout.Session> {
  return stripeClient(account).checkout.sessions.retrieve(sessionId);
}

export type ApplyResult = "recorded" | "already" | "unmatched" | "notPaid";

/**
 * The one place a paid Checkout Session is turned into a paid booking — shared by the webhook, the
 * success page, the admin check and the periodic sweep, so they can never disagree. A paid session
 * that no booking claims (unknown reference, or a second payment for an already-paid booking) is
 * stored as an unmatched payment for the admin dashboard instead of being dropped.
 */
export function applyPaidSession(session: Stripe.Checkout.Session, account: string, fallbackTripRef?: string): ApplyResult {
  if (session.payment_status !== "paid") return "notPaid";
  const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  const tripRef = session.metadata?.tripRef ?? fallbackTripRef ?? null;
  const amount = (session.amount_total ?? 0) / 100;
  if (paymentIntentId) {
    if (markPaymentPaid(session.id, tripRef, paymentIntentId, amount, account) > 0) {
      if (tripRef) {
        sendTripEmailSoon(tripRef, "paid");
        sendTeamAlertSoon(tripRef, "paid");
      }
      return "recorded";
    }
    if (isPaymentIntentRecorded(paymentIntentId)) return "already";
  }
  const isNew = recordUnmatchedPayment({
    session_id: session.id,
    account,
    trip_ref: tripRef,
    amount_sar: amount,
    email: session.customer_details?.email ?? session.customer_email ?? null,
    payment_intent: paymentIntentId ?? null,
  });
  if (!isNew) return "already";
  console.warn("[stripe] paid session matched no unpaid booking:", session.id, tripRef ?? "(no tripRef)");
  return "unmatched";
}

/** Checks every Checkout Session ever created for this trip (on its own account) and records the
 * first paid one. True once the trip is paid. Used by the success page and the admin check. */
export async function reconcileTrip(tripRef: string): Promise<boolean> {
  for (const s of listTripSessions(tripRef)) {
    const session = await retrieveCheckoutSession(s.session_id, s.account);
    const result = applyPaidSession(session, s.account, tripRef);
    if (result === "recorded" || result === "already") return true;
  }
  return false;
}

export type PaymentCheck = "paid" | "unpaid" | "no-session" | "notfound" | "stripe";

/** Admin "Check payment with Stripe": asks Stripe directly about this request's checkouts and records
 * the payment if it went through — for when the webhook never arrived (e.g. the domain was down). */
export async function syncPaymentFromStripe(id: number): Promise<PaymentCheck> {
  const row = getRequest(id);
  if (!row) return "notfound";
  if (row.payment_status === "paid") return "paid";
  const tripRef = row.trip_group ?? row.reference;
  if (listTripSessions(tripRef).length === 0) return "no-session";
  try {
    return (await reconcileTrip(tripRef)) ? "paid" : "unpaid";
  } catch (err) {
    console.error("[stripe] payment check failed:", err instanceof Error ? err.message : err);
    return "stripe";
  }
}

/** How far back the sweep looks. Long enough to outlast any outage we'd plausibly miss. */
const SWEEP_DAYS = 14;
/** The sweep is skipped on admin page loads when one ran this recently. */
const SWEEP_FRESH_MS = 2 * 60_000;

export type AccountHealth = {
  account: string;
  label: string;
  configured: boolean;
  lastSyncAt: string | null;
  lastSyncError: string | null;
  lastWebhookAt: string | null;
};

export function paymentHealth(): AccountHealth[] {
  return ALL_ACCOUNTS.map((account) => ({
    account,
    label: stripeAccountLabel(account),
    configured: Boolean(envFor("STRIPE_SECRET_KEY", account)),
    lastSyncAt: getState(`stripe_sync_at:${account}`),
    lastSyncError: getState(`stripe_sync_error:${account}`),
    lastWebhookAt: getState(`stripe_webhook_at:${account}`),
  }));
}

export function noteWebhookReceived(account: string): void {
  setState(`stripe_webhook_at:${account}`, new Date().toISOString());
}

/** Applies a full refund (from the admin button or the Stripe dashboard) to the booking it paid for. */
export function applyRefundedCharge(charge: Stripe.Charge): number {
  if (!charge.refunded) return 0; // partial refund: the booking stays paid
  const paymentIntentId = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
  return paymentIntentId ? markRefundedByPaymentIntent(paymentIntentId) : 0;
}

async function sweepAccount(account: string): Promise<{ recorded: number; unmatched: number; refunded: number }> {
  const stripe = stripeClient(account);
  const since = Math.floor(Date.now() / 1000) - SWEEP_DAYS * 86_400;
  let recorded = 0;
  let unmatched = 0;
  let refunded = 0;
  for await (const session of stripe.checkout.sessions.list({ created: { gte: since }, status: "complete", limit: 100 })) {
    const result = applyPaidSession(session, account);
    if (result === "recorded") recorded++;
    if (result === "unmatched") unmatched++;
  }
  for await (const refund of stripe.refunds.list({ created: { gte: since }, limit: 100, expand: ["data.charge"] })) {
    if (refund.charge && typeof refund.charge !== "string") refunded += applyRefundedCharge(refund.charge);
  }
  return { recorded, unmatched, refunded };
}

const sweepState = globalThis as unknown as { __stripeSweep?: Promise<void> };

/**
 * The safety net behind webhooks: asks every configured Stripe account for its recent paid sessions
 * and full refunds and applies them (idempotently). Catches anything a webhook missed — a wrong URL or
 * secret, the server down past Stripe's retry window, a customer who closed the tab. Each account is
 * swept independently, so one bad key doesn't stop the other; its error is kept for the dashboard.
 * Overlapping calls share one run.
 */
export function reconcilePayments(): Promise<void> {
  if (sweepState.__stripeSweep) return sweepState.__stripeSweep;
  const run = (async () => {
    for (const account of ALL_ACCOUNTS) {
      if (!envFor("STRIPE_SECRET_KEY", account)) continue;
      try {
        const r = await sweepAccount(account);
        setState(`stripe_sync_at:${account}`, new Date().toISOString());
        setState(`stripe_sync_error:${account}`, null);
        if (r.recorded || r.unmatched || r.refunded) {
          console.log(`[stripe] sweep ${account}: ${r.recorded} payment(s) recorded, ${r.unmatched} unmatched, ${r.refunded} refund(s)`);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(`[stripe] sweep ${account} failed:`, message);
        setState(`stripe_sync_error:${account}`, message.slice(0, 300));
      }
    }
  })().finally(() => {
    sweepState.__stripeSweep = undefined;
  });
  sweepState.__stripeSweep = run;
  return run;
}

/** For admin page loads: sweep unless one ran in the last couple of minutes, waiting at most
 * `timeoutMs` so a slow Stripe never blocks the dashboard (the sweep still finishes in the background). */
export async function reconcilePaymentsIfStale(timeoutMs = 5000): Promise<void> {
  const fresh = ALL_ACCOUNTS.filter((a) => envFor("STRIPE_SECRET_KEY", a)).every((a) => {
    const at = getState(`stripe_sync_at:${a}`);
    return at !== null && Date.now() - Date.parse(at) < SWEEP_FRESH_MS;
  });
  if (fresh) return;
  await Promise.race([reconcilePayments(), new Promise((resolve) => setTimeout(resolve, timeoutMs))]);
}

const holdState = globalThis as unknown as { __holdRelease?: Promise<void> };

/**
 * Ends unpaid seat holds once HOLD_MINUTES pass: closes every still-open Checkout Session for the
 * trip (on its own account) so it can't be paid after the seats were released, then cancels the
 * booking — unless one of those sessions turns out to be paid, which is recorded instead. A trip
 * whose Stripe call fails is left for the next run rather than cancelled with a payable page open.
 */
export function releaseExpiredHolds(): Promise<void> {
  if (holdState.__holdRelease) return holdState.__holdRelease;
  const run = (async () => {
    for (const tripRef of listExpiredHoldTrips()) {
      try {
        for (const s of listTripSessions(tripRef)) {
          const stripe = stripeClient(s.account);
          const session = await stripe.checkout.sessions.retrieve(s.session_id);
          if (session.status === "open") await stripe.checkout.sessions.expire(s.session_id);
        }
        if (await reconcileTrip(tripRef)) continue;
        if (cancelExpiredHold(tripRef) > 0) console.log(`[stripe] seat hold expired unpaid: ${tripRef}`);
      } catch (err) {
        console.error(`[stripe] could not release hold ${tripRef}:`, err instanceof Error ? err.message : err);
      }
    }
  })().finally(() => {
    holdState.__holdRelease = undefined;
  });
  holdState.__holdRelease = run;
  return run;
}

/** Best effort: closes any still-open Checkout Session so a deleted booking can't be paid afterwards. */
export async function expireOpenSessions(sessions: { session_id: string; account: string }[]): Promise<void> {
  for (const s of sessions) {
    try {
      const stripe = stripeClient(s.account);
      const session = await stripe.checkout.sessions.retrieve(s.session_id);
      if (session.status === "open") await stripe.checkout.sessions.expire(s.session_id);
    } catch (err) {
      console.error(`[stripe] could not close session ${s.session_id}:`, err instanceof Error ? err.message : err);
    }
  }
}
