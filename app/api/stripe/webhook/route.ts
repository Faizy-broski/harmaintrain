import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { applyPaidSession, applyRefundedCharge, noteWebhookReceived, verifyWebhookSignature } from "@/lib/stripe";
import { markPaymentExpired } from "@/lib/db";

/**
 * Signature-verified (never trust the body otherwise — anyone could POST a fake "paid" event
 * without this), against each Stripe account's signing secret. Handles every outcome a Checkout
 * Session can reach:
 *  - completed with payment_status "paid" (the normal card/mada case), or a later
 *    async_payment_succeeded for a delayed payment method: mark paid via applyPaidSession, which is
 *    idempotent and stores a payment no booking claims as "unmatched" for the admin dashboard.
 *  - completed with payment_status still "unpaid" (an async method's funds haven't cleared yet):
 *    nothing to do yet — wait for async_payment_succeeded/failed below.
 *  - async_payment_failed or expired (abandoned/left open past its 45-minute window): cancel the
 *    request outright so its seat hold releases immediately instead of sitting for the full
 *    HOLD_HOURS window.
 *  - charge.refunded: a full refund (also one made from the Stripe dashboard) marks the booking refunded.
 * Webhooks are the fast path only; reconcilePayments() in lib/stripe.ts re-checks Stripe on a timer
 * and catches anything that never arrived here.
 */
export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "missingSignature" }, { status: 400 });
  }

  const rawBody = await request.text();
  let event: Stripe.Event;
  let account: string;
  try {
    ({ event, account } = verifyWebhookSignature(rawBody, signature));
  } catch (err) {
    console.error("[stripe/webhook] signature verification failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "invalidSignature" }, { status: 400 });
  }

  try {
    noteWebhookReceived(account);
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        applyPaidSession(event.data.object as Stripe.Checkout.Session, account);
        break;
      }
      case "checkout.session.async_payment_failed":
      case "checkout.session.expired": {
        const session = event.data.object as Stripe.Checkout.Session;
        markPaymentExpired(session.id);
        break;
      }
      case "charge.refunded": {
        applyRefundedCharge(event.data.object as Stripe.Charge);
        break;
      }
      default:
        break;
    }
  } catch (err) {
    console.error("[stripe/webhook] handling failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
