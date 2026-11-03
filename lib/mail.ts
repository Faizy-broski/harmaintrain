import fs from "node:fs";
import path from "node:path";
import nodemailer, { type Transporter } from "nodemailer";
import {
  claimEmail,
  getTripRequests,
  listTicketsToEmail,
  listTravelers,
  releaseEmail,
  type EmailKind,
  type RequestRow,
} from "@/lib/db";
import { renderEmail, type Lang, type TripEmailData } from "@/lib/emailTemplates";
import { SITE_MAIL, SITE_LABEL, type Site } from "@/lib/site";

/**
 * Customer emails, sent from the mailbox of the site the booking was made on (SITE_MAIL; a site with
 * no mailbox sends nothing) with a BCC copy to that mailbox. Configured by MAIL_HOST / MAIL_PORT /
 * MAIL_USER / MAIL_PASSWORD; without them every send is a quiet no-op, so local runs and sites that
 * aren't set up yet are unaffected. A failed send is logged and released for retry — it never breaks
 * the booking or payment flow that triggered it.
 */

const SETTINGS_KEYS = ["MAIL_HOST", "MAIL_USER", "MAIL_PASSWORD"] as const;
export const mailConfigured = (): boolean => SETTINGS_KEYS.every((k) => Boolean(process.env[k]));

/** A ticket email waits this long for the operator to upload the PDF before going out without it. */
const TICKET_PDF_GRACE_MS = 5 * 60_000;
const MAX_TICKET_BYTES = 8 * 1024 * 1024;

const transportState = globalThis as unknown as { __mailTransport?: Transporter };

function transport(): Transporter {
  if (!transportState.__mailTransport) {
    const port = Number(process.env.MAIL_PORT ?? 465);
    transportState.__mailTransport = nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASSWORD },
    });
  }
  return transportState.__mailTransport;
}

/** Test seam: swap the SMTP transport. */
export function __setMailTransport(t: Transporter | undefined): void {
  transportState.__mailTransport = t;
}

export function ticketsDir(): string {
  const dbPath = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "requests.db");
  return process.env.TICKETS_DIR ?? path.join(path.dirname(dbPath), "tickets");
}

/** Stored file name for a request's ticket: its reference plus a fixed extension, never user input. */
export const ticketFileName = (reference: string): string => `${reference.replace(/[^A-Z0-9-]/gi, "")}.pdf`;

export function saveTicketPdf(reference: string, data: Buffer): string | null {
  if (data.length === 0 || data.length > MAX_TICKET_BYTES || data.subarray(0, 5).toString("latin1") !== "%PDF-") return null;
  fs.mkdirSync(ticketsDir(), { recursive: true });
  const name = ticketFileName(reference);
  fs.writeFileSync(path.join(ticketsDir(), name), data);
  return name;
}

export function readTicketPdf(fileName: string): Buffer | null {
  if (fileName !== path.basename(fileName)) return null;
  try {
    return fs.readFileSync(path.join(ticketsDir(), fileName));
  } catch {
    return null;
  }
}

/** The public origin of a site, from SITE_URL (comma-separated list of origins). */
function originFor(row: RequestRow): string {
  const label = SITE_LABEL[row.site];
  const configured = (process.env.SITE_URL ?? "").split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean);
  return configured.find((o) => o.includes(label)) ?? `https://${label}`;
}

function tripData(rows: RequestRow[], reference: string): TripEmailData {
  const first = rows[0];
  return {
    rows,
    travelers: listTravelers(rows.map((r) => r.id)),
    reference,
    siteName: process.env.MAIL_FROM_NAME || SITE_MAIL[first.site]?.name || SITE_LABEL[first.site],
    origin: originFor(first),
    lang: first.lang === "ar" ? "ar" : ("en" as Lang),
  };
}

/**
 * Sends one kind of email for a trip, at most once (claimEmail). `force` skips the claim (admin
 * "Resend"). Returns true if an email went out.
 */
export async function sendTripEmail(tripRef: string, kind: EmailKind, opts: { force?: boolean } = {}): Promise<boolean> {
  if (!mailConfigured()) return false;
  const rows = getTripRequests(tripRef);
  if (rows.length === 0) return false;
  const sender = SITE_MAIL[rows[0].site];
  const to = rows[0].contact_email;
  if (!sender || !to) return false;

  const claimed = opts.force ? false : claimEmail(tripRef, kind);
  if (!opts.force && !claimed) return false;
  try {
    const reference = rows[0].trip_group ?? rows[0].reference;
    const mail = renderEmail(kind, tripData(rows, reference), sender.address);
    const attachments =
      kind === "ticket"
        ? rows.flatMap((r) => {
            const pdf = r.ticket_file ? readTicketPdf(r.ticket_file) : null;
            return pdf ? [{ filename: `ticket-${r.reference}.pdf`, content: pdf, contentType: "application/pdf" }] : [];
          })
        : [];
    await transport().sendMail({
      from: { name: process.env.MAIL_FROM_NAME || sender.name, address: sender.address },
      to,
      bcc: process.env.MAIL_BCC || sender.address,
      replyTo: sender.address,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      attachments,
    });
    return true;
  } catch (err) {
    console.error(`[mail] ${kind} email for ${tripRef} failed:`, err instanceof Error ? err.message : err);
    if (claimed) releaseEmail(tripRef, kind);
    return false;
  }
}

/** Fire-and-forget wrapper for hooks: never throws, never delays the caller. */
export function sendTripEmailSoon(tripRef: string, kind: EmailKind): void {
  sendTripEmail(tripRef, kind).catch((err) => console.error("[mail] send failed:", err instanceof Error ? err.message : err));
}

const ticketJob = globalThis as unknown as { __ticketMailRun?: Promise<void> };

/**
 * Sends the "ticket issued" email for every booking that is ordered with an HHR reference. Run on a
 * timer, so it works however the booking got ordered (the robot, wherever it runs, or the admin form):
 * the database state is all it looks at. Waits briefly for the operator's PDF, then sends without it.
 */
export function sendDueTicketEmails(): Promise<void> {
  if (!mailConfigured()) return Promise.resolve();
  if (ticketJob.__ticketMailRun) return ticketJob.__ticketMailRun;
  const run = (async () => {
    for (const tripRef of listTicketsToEmail(Object.keys(SITE_MAIL) as Site[])) {
      const rows = getTripRequests(tripRef);
      // A round trip is one email: wait until every leg that is still going ahead has its HHR reference.
      const live = rows.filter((r) => r.status !== "cancelled");
      if (live.length === 0 || live.some((r) => r.status !== "ordered" || !r.hhr_booking_ref)) continue;
      const hasPdf = rows.some((r) => r.ticket_file);
      const waited = rows.every((r) => Date.now() - Date.parse(r.updated_at) >= TICKET_PDF_GRACE_MS);
      if (!hasPdf && !waited) continue;
      await sendTripEmail(tripRef, "ticket");
    }
  })().finally(() => {
    ticketJob.__ticketMailRun = undefined;
  });
  ticketJob.__ticketMailRun = run;
  return run;
}

/** Admin "Resend ticket email": sends again regardless of the sent flag and records it. */
export async function resendTicketEmail(tripRef: string): Promise<boolean> {
  const ok = await sendTripEmail(tripRef, "ticket", { force: true });
  if (ok) claimEmail(tripRef, "ticket");
  return ok;
}
