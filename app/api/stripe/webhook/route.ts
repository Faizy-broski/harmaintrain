import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { verifyWebhookSignature } from "@/lib/stripe";
import { markPaymentExpired, markPaymentPaid } from "@/lib/db";

function recordPaid(session: Stripe.Checkout.Session, account: string) {
  const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  if (!paymentIntentId) {
    console.error("[stripe/webhook] paid session has no payment_intent:", session.id);
    return;
  }
  const amount = (session.amount_total ?? 0) / 100;
  const changed = markPaymentPaid(session.id, session.metadata?.tripRef ?? null, paymentIntentId, amount, account);
  if (changed === 0) {
    // Already recorded (a webhook retry), or no booking matches — the latter needs a human look.
    console.warn("[stripe/webhook] paid session matched no unpaid booking:", session.id, session.metadata?.tripRef ?? "(no tripRef)");
  }
}

/**
 * Signature-verified (never trust the body otherwise — anyone could POST a fake "paid" event
 * without this). Handles every outcome a Checkout Session can reach:
 *  - completed with payment_status "paid" (the normal card/mada case), or a later
 *    async_payment_succeeded for a delayed payment method: mark paid, idempotently (markPaymentPaid's
 *    own WHERE clause makes a replay of the same event a no-op).
 *  - completed with payment_status still "unpaid" (an async method's funds haven't cleared yet):
 *    nothing to do yet — wait for async_payment_succeeded/failed below.
 *  - async_payment_failed or expired (abandoned/left open past its 45-minute window): cancel the
 *    request outright so its seat hold releases immediately instead of sitting for the full
 *    HOLD_HOURS window.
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
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.payment_status === "paid") recordPaid(session, account);
        break;
      }
      case "checkout.session.async_payment_succeeded": {
        recordPaid(event.data.object as Stripe.Checkout.Session, account);
        break;
      }
      case "checkout.session.async_payment_failed":
      case "checkout.session.expired": {
        const session = event.data.object as Stripe.Checkout.Session;
        markPaymentExpired(session.id);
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
