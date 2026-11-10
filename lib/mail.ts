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
import { SITES, SITE_MAIL, SITE_LABEL, type Site } from "@/lib/site";

/**
 * Customer emails, sent from the mailbox of the site the booking was made on, with a BCC copy to that
 * mailbox. Each site has its own login: MAIL_USER_<SITE> / MAIL_PASSWORD_<SITE> (e.g.
 * MAIL_USER_HARMAINTRAINS), plus MAIL_HOST_<SITE> / MAIL_PORT_<SITE> / MAIL_BCC_<SITE> when they differ.
 * The host and port fall back to the shared MAIL_HOST / MAIL_PORT; sarhhr also accepts the original
 * unsuffixed MAIL_USER / MAIL_PASSWORD. A site without a login sends nothing, so local runs and sites
 * not set up yet are unaffected. A failed send is logged and released for retry — it never breaks the
 * booking or payment flow that triggered it.
 */

export interface MailSettings {
  host: string;
  port: number;
  user: string;
  password: string;
  bcc: string;
}

/** The mailbox settings for a site, or null when its login isn't configured. */
export function mailSettings(site: Site): MailSettings | null {
  const suffix = `_${site.toUpperCase()}`;
  const get = (name: string, legacy = false) => process.env[`${name}${suffix}`] || (legacy ? process.env[name] : undefined) || "";
  const legacy = site === "sarhhr";
  const user = get("MAIL_USER", legacy);
  const password = get("MAIL_PASSWORD", legacy);
  const host = get("MAIL_HOST", true);
  if (!user || !password || !host) return null;
  return { host, port: Number(get("MAIL_PORT", true) || 465), user, password, bcc: get("MAIL_BCC", legacy) || SITE_MAIL[site].address };
}

export const mailConfigured = (site: Site): boolean => mailSettings(site) !== null;

/** A ticket email waits this long for the operator to upload the PDF before going out without it. */
const TICKET_PDF_GRACE_MS = 5 * 60_000;
const MAX_TICKET_BYTES = 8 * 1024 * 1024;

const transportState = globalThis as unknown as { __mailTransports?: Partial<Record<Site, Transporter>> };

function transport(site: Site, m: MailSettings): Transporter {
  const all = (transportState.__mailTransports ??= {});
  return (all[site] ??= nodemailer.createTransport({
    host: m.host,
    port: m.port,
    secure: m.port === 465,
    auth: { user: m.user, pass: m.password },
  }));
}

/** Test seam: swap one site's SMTP transport (or all of them, when called without a site). */
export function __setMailTransport(t: Transporter | undefined, site?: Site): void {
  if (!site) transportState.__mailTransports = t ? { harmaintrains: t, sarhhr: t } : {};
  else (transportState.__mailTransports ??= {})[site] = t;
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

export function deleteTicketPdf(fileName: string): void {
  if (fileName !== path.basename(fileName)) return;
  try {
    fs.rmSync(path.join(ticketsDir(), fileName), { force: true });
  } catch {
    // an orphaned file on disk is harmless
  }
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
    site: first.site,
    siteLabel: SITE_LABEL[first.site],
    siteName: process.env.MAIL_FROM_NAME || SITE_MAIL[first.site].name,
    theme: SITE_MAIL[first.site].theme,
    origin: originFor(first),
    lang: first.lang === "ar" ? "ar" : ("en" as Lang),
  };
}

/**
 * Sends one kind of email for a trip, at most once (claimEmail). `force` skips the claim (admin
 * "Resend"). Returns true if an email went out.
 */
export async function sendTripEmail(tripRef: string, kind: EmailKind, opts: { force?: boolean } = {}): Promise<boolean> {
  const rows = getTripRequests(tripRef);
  if (rows.length === 0) return false;
  const settings = mailSettings(rows[0].site);
  const sender = SITE_MAIL[rows[0].site];
  const to = rows[0].contact_email;
  if (!settings || !to) return false;

  const claimed = opts.force ? false : claimEmail(tripRef, kind);
  if (!opts.force && !claimed) return false;
  try {
    const reference = rows[0].trip_group ?? rows[0].reference;
    const mail = renderEmail(kind, tripData(rows, reference), settings.user);
    const attachments =
      kind === "ticket"
        ? rows.flatMap((r) => {
            const pdf = r.ticket_file ? readTicketPdf(r.ticket_file) : null;
            return pdf ? [{ filename: `ticket-${r.reference}.pdf`, content: pdf, contentType: "application/pdf" }] : [];
          })
        : [];
    await transport(rows[0].site, settings).sendMail({
      from: { name: process.env.MAIL_FROM_NAME || sender.name, address: settings.user },
      to,
      bcc: settings.bcc,
      replyTo: settings.user,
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
  const sites = SITES.filter(mailConfigured);
  if (sites.length === 0) return Promise.resolve();
  if (ticketJob.__ticketMailRun) return ticketJob.__ticketMailRun;
  const run = (async () => {
    for (const tripRef of listTicketsToEmail(sites)) {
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

/**
 * Admin "Send / Resend ticket email". The first send goes through the same one-time claim as the
 * automatic job, so a double click (or the timer firing at the same moment) can never email the customer
 * twice. A deliberate resend is allowed, but not within two minutes of the last one.
 */
export async function resendTicketEmail(tripRef: string): Promise<boolean> {
  const rows = getTripRequests(tripRef);
  const lastSent = rows.map((r) => r.email_ticket_at).filter((t): t is string => Boolean(t)).sort().pop();
  if (!lastSent) return sendTripEmail(tripRef, "ticket");
  if (Date.now() - Date.parse(lastSent) < RESEND_COOLDOWN_MS) return false;
  const ok = await sendTripEmail(tripRef, "ticket", { force: true });
  if (ok) claimEmail(tripRef, "ticket");
  return ok;
}

/** How soon after a ticket email another deliberate resend is allowed. */
export const RESEND_COOLDOWN_MS = 2 * 60_000;
