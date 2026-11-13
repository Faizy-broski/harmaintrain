"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  SESSION_COOKIE,
  SESSION_SECONDS,
  adminConfigured,
  checkCredentials,
  createSessionToken,
} from "@/lib/auth";
import {
  clearPayStage,
  deleteDraft,
  deleteTrip,
  getDraft,
  getRequest,
  getTripRequests,
  listTripSessions,
  queueRobot,
  resolveUnmatchedPayment,
  submitOtp,
  updateRequest,
  type RequestStatus,
} from "@/lib/db";
import { expireOpenSessions, refundRequest, syncPaymentFromStripe } from "@/lib/stripe";
import { RESEND_COOLDOWN_MS, deleteTicketPdf, resendTicketEmail, sendDraftReminder, sendTripEmail } from "@/lib/mail";
import { siteFromHeaders } from "@/lib/site";
import { createFailureLimiter, ipFromHeaders } from "@/lib/rateLimit";
import { requireAdmin } from "./guard";

// Only failed sign-ins count: 5 failures block that address for 15 minutes; a success clears them.
const loginFailures = createFailureLimiter(5, 15 * 60_000);

export async function login(formData: FormData) {
  const ip = ipFromHeaders(await headers());
  if (loginFailures.isBlocked(ip)) redirect("/admin/login?error=rate");
  if (!adminConfigured()) redirect("/admin/login?error=config");
  if (!checkCredentials(String(formData.get("email") ?? ""), String(formData.get("password") ?? ""))) {
    loginFailures.recordFailure(ip);
    redirect("/admin/login?error=1");
  }
  loginFailures.reset(ip);

  (await cookies()).set(SESSION_COOKIE, createSessionToken(), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production", // needs HTTPS in production
    path: "/admin",
    maxAge: SESSION_SECONDS,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete({ name: SESSION_COOKIE, path: "/admin" });
  redirect("/admin/login");
}

/** Queues the booking robot for this request; scripts/hhr-worker.mjs picks it up and runs one at a time. */
export async function startBookingAction(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  queueRobot(id);
  revalidatePath("/admin", "layout");
  redirect(`/admin/requests/${id}`);
}

const STATUSES: RequestStatus[] = ["new", "ordered", "cancelled"];

export async function updateRequestAction(formData: FormData) {
  await requireAdmin();

  const id = Number(formData.get("id"));
  const status = String(formData.get("status")) as RequestStatus;
  if (!Number.isInteger(id) || id <= 0 || !STATUSES.includes(status)) return;

  const priceText = String(formData.get("finalPrice") ?? "").trim();
  const finalPrice = priceText === "" ? null : Number(priceText);
  if (finalPrice !== null && (!Number.isFinite(finalPrice) || finalPrice < 0)) return;

  const saved = updateRequest(id, {
    status,
    finalPrice,
    hhrBookingRef: String(formData.get("hhrBookingRef") ?? "").trim().slice(0, 60) || null,
    notes: String(formData.get("notes") ?? "").trim().slice(0, 2000) || null,
  });
  if (!saved) return;
  revalidatePath("/admin", "layout");

  // Once a request is handled, go back to the queue for the next one; otherwise stay to keep editing.
  if (status !== "new") {
    const reference = getRequest(id)?.reference ?? "Request";
    redirect(`/admin?updated=${encodeURIComponent(`${reference} marked ${status}.`)}`);
  }
  redirect(`/admin/requests/${id}?saved=1`);
}

/** One-step "I booked this ticket on HHR": records its reference and marks it ordered, then stays on the
 * page (the full status form sends you back to the list, which is awkward for a round trip's second ticket). */
export async function markTicketBookedAction(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  const row = getRequest(id);
  if (!row || row.site !== siteFromHeaders(await headers())) redirect("/admin");
  const ref = String(formData.get("hhrBookingRef") ?? "").trim().slice(0, 60);
  if (!ref) redirect(`/admin/requests/${id}?ref=missing`);
  updateRequest(id, { status: "ordered", finalPrice: row.final_price, hhrBookingRef: ref, notes: row.notes });
  revalidatePath("/admin", "layout");
  redirect(`/admin/requests/${id}?saved=1`);
}

/** Refunds a paid request via Stripe (and its round-trip sibling, since they were charged together). */
export async function refundRequestAction(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;

  const result = await refundRequest(id);
  revalidatePath("/admin", "layout");
  if (!result.ok) {
    redirect(`/admin/requests/${id}?refundError=${result.error}`);
  }
  redirect(`/admin/requests/${id}?saved=1`);
}

/** Asks Stripe whether this request's checkout was paid, and records it if so (missed webhook). */
export async function checkPaymentAction(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;

  const result = await syncPaymentFromStripe(id);
  revalidatePath("/admin", "layout");
  redirect(`/admin/requests/${id}?paymentCheck=${result}`);
}

/** Dismisses an unmatched-payment alert once the operator has dealt with it (refunded or matched by hand). */
export async function resolveUnmatchedPaymentAction(formData: FormData) {
  await requireAdmin();
  const sessionId = String(formData.get("sessionId") ?? "");
  if (sessionId) resolveUnmatchedPayment(sessionId);
  revalidatePath("/admin", "layout");
  redirect("/admin");
}

/** Sends the "ticket confirmed" email to the customer again (e.g. after uploading the ticket PDF). */
export async function resendTicketEmailAction(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  const row = getRequest(id);
  if (!row || row.status !== "ordered" || !row.hhr_booking_ref) redirect(`/admin/requests/${id}?mail=notready`);
  // One ticket email covers a whole round trip, so every ticket still going ahead must be booked first.
  const live = getTripRequests(row.trip_group ?? row.reference).filter((r) => r.status !== "cancelled");
  if (live.some((r) => r.status !== "ordered" || !r.hhr_booking_ref)) redirect(`/admin/requests/${id}?mail=notready`);
  const lastSent = row.email_ticket_at ? Date.parse(row.email_ticket_at) : null;
  if (lastSent !== null && Date.now() - lastSent < RESEND_COOLDOWN_MS) redirect(`/admin/requests/${id}?mail=recent`);
  const sent = await resendTicketEmail(row.trip_group ?? row.reference);
  revalidatePath("/admin", "layout");
  // A second click that lost the race to the first finds the email already claimed: that is still "sent".
  const delivered = sent || Boolean(getRequest(id)?.email_ticket_at);
  redirect(`/admin/requests/${id}?mail=${delivered ? "sent" : "failed"}`);
}

/** Emails an abandoned customer a link to start the same trip again. Once per booking, never for a paid one. */
export async function deleteDraftAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const d = getDraft(id);
  if (d && d.site === siteFromHeaders(await headers())) deleteDraft(id);
  revalidatePath("/admin", "layout");
  redirect(`/admin?view=abandoned&updated=${encodeURIComponent("Deleted.")}`);
}

export async function sendDraftReminderAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const back = (msg: string) => redirect(`/admin?view=abandoned&updated=${encodeURIComponent(msg)}`);
  const d = getDraft(id);
  if (!d || d.site !== siteFromHeaders(await headers())) redirect("/admin?view=abandoned");
  if (d.reminder_at) back("A reminder was already sent to that customer.");
  const sent = await sendDraftReminder(id);
  revalidatePath("/admin", "layout");
  back(sent ? `Reminder sent to ${d.email}.` : "Couldn't send the reminder. Check the email settings and server logs.");
}

export async function sendReminderAction(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  const row = getRequest(id);
  const back = (msg: string) => redirect(`/admin?view=abandoned&updated=${encodeURIComponent(msg)}`);
  if (!row || row.site !== siteFromHeaders(await headers())) redirect("/admin?view=abandoned");
  const tripRef = row.trip_group ?? row.reference;
  const rows = getTripRequests(tripRef);
  if (rows.some((r) => r.payment_status === "paid" || r.payment_status === "refunded")) back("That booking was paid, so no reminder was sent.");
  if (rows.some((r) => r.email_reminder_at)) back("A reminder was already sent for that booking.");
  const sent = await sendTripEmail(tripRef, "reminder");
  revalidatePath("/admin", "layout");
  back(sent ? `Reminder sent to ${row.contact_email}.` : "Couldn't send the reminder. Check the email settings and server logs.");
}

/** Permanently deletes a request (both legs of a round trip) — for clearing out test bookings. A paid
 * booking must be refunded first so money is never left in Stripe with no booking behind it. */
export async function deleteBookingAction(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  const row = getRequest(id);
  if (!row || row.site !== siteFromHeaders(await headers())) redirect("/admin");
  const tripRef = row.trip_group ?? row.reference;
  if (getTripRequests(tripRef).some((r) => r.payment_status === "paid")) redirect(`/admin/requests/${id}?deleteError=paid`);

  await expireOpenSessions(listTripSessions(tripRef));
  const removed = deleteTrip(tripRef);
  for (const f of removed.ticketFiles) deleteTicketPdf(f);
  revalidatePath("/admin", "layout");
  redirect(`/admin?updated=${encodeURIComponent(`Deleted ${removed.references.join(" + ")}.`)}`);
}

/** Passes a bank OTP (typed here instead of in Telegram) to the robot waiting for it at HHR. */
export async function submitOtpAction(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const code = String(formData.get("otp") ?? "").replace(/\s+/g, "");
  if (!Number.isInteger(id) || id <= 0) return;
  const row = getRequest(id);
  if (!row || row.site !== siteFromHeaders(await headers())) redirect("/admin");
  if (!/^\d{4,8}$/.test(code)) redirect(`/admin/requests/${id}?otp=invalid`);
  const sent = submitOtp(id, code);
  revalidatePath("/admin", "layout");
  redirect(`/admin/requests/${id}?otp=${sent ? "sent" : "none"}`);
}

/** The operator has looked at HHR's "Manage my bookings" and nothing was bought: let the robot retry. */
export async function clearPayStageAction(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  const row = getRequest(id);
  if (!row || row.site !== siteFromHeaders(await headers())) redirect("/admin");
  clearPayStage(id);
  revalidatePath("/admin", "layout");
  redirect(`/admin/requests/${id}?saved=1`);
}
