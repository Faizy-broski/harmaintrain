import fs from "node:fs";
import path from "node:path";
import nodemailer, { type Transporter } from "nodemailer";
import {
  claimEmail,
  claimDraftReminder,
  claimState,
  getDraft,
  getTripRequests,
  listTicketsToEmail,
  listTravelers,
  releaseDraftReminder,
  releaseEmail,
  setState,
  type EmailKind,
  type RequestRow,
  type TravelerRow,
} from "@/lib/db";
import { renderEmail, tripTotal, type Lang, type TripEmailData } from "@/lib/emailTemplates";
import { STATIONS } from "@/lib/hhr/stationNames";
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
    // Customer emails are always in English, whatever language the site was viewed in.
    lang: "en" as Lang,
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

/** Emails someone who started the booking form but never submitted it, with a link to pick the trip up again. Once per draft. */
export async function sendDraftReminder(id: string): Promise<boolean> {
  const d = getDraft(id);
  if (!d || !d.email) return false;
  const settings = mailSettings(d.site);
  if (!settings) return false;
  if (!claimDraftReminder(id)) return false;
  try {
    const ar = false; // emails are always English
    const label = SITE_LABEL[d.site];
    const origin =
      (process.env.SITE_URL ?? "").split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean).find((o) => o.includes(label)) ?? `https://${label}`;
    const qs = new URLSearchParams({
      from: d.from_station, to: d.to_station, date: d.travel_date,
      adults: String(d.adults), children: String(d.children), infants: String(d.infants), lang: "en",
    });
    if (d.return_date) {
      qs.set("tripType", "round-trip");
      qs.set("returnDate", d.return_date);
    }
    const link = `${origin}/results?${qs.toString()}`;
    const name = SITE_MAIL[d.site].name;
    const accent = SITE_MAIL[d.site].theme.accent;
    const subject = ar ? "لم تكمل حجزك بعد" : "You didn't finish your booking";
    const hello = d.name ? (ar ? `مرحباً ${d.name}،` : `Hi ${d.name},`) : ar ? "مرحباً،" : "Hello,";
    const body = ar
      ? "بدأتَ حجز رحلة قطار ولم تكمله. إن كنت ما زلت ترغب بالسفر فيمكنك المتابعة بنقرة واحدة، علماً أن الأسعار والمقاعد المتاحة قد تتغيّر."
      : "You started booking a train trip but didn't finish. If you still want to travel you can pick it up again in one click — fares and seat availability may have changed since.";
    const button = ar ? "إكمال الحجز" : "Continue booking";
    const dir = ar ? "rtl" : "ltr";
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
    await transport(d.site, settings).sendMail({
      from: { name: process.env.MAIL_FROM_NAME || name, address: settings.user },
      to: d.email,
      bcc: settings.bcc,
      replyTo: settings.user,
      subject,
      text: `${hello}\n\n${body}\n\n${button}: ${link}\n\n${name}`,
      html: `<div dir="${dir}" style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#222;line-height:1.55"><p>${esc(hello)}</p><p>${esc(body)}</p><p style="margin:28px 0"><a href="${esc(link)}" style="background:${accent};color:#fff;text-decoration:none;padding:13px 32px;border-radius:10px;font-weight:700">${button}</a></p><p style="color:#777;font-size:13px">${esc(name)}</p></div>`,
    });
    return true;
  } catch (err) {
    console.error("[mail] draft reminder failed:", err instanceof Error ? err.message : err);
    releaseDraftReminder(id);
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

// ---------------------------------------------------------------------------------------------
// Internal "a booking landed" alert for the team (not the customer).

/** Who is told when a booking lands on a site: the site's own list (lib/site.ts), unless NOTIFY_EMAIL_<SITE>
 * in .env.local says otherwise (comma-separated; empty turns the alert off). */
export function notifyRecipients(site: Site): string {
  const fromEnv = process.env[`NOTIFY_EMAIL_${site.toUpperCase()}`];
  const list = fromEnv !== undefined ? fromEnv.split(",") : SITE_MAIL[site].notify;
  return list.map((a) => a.trim()).filter(Boolean).join(", ");
}

/** Which moments trigger the alert: both by default, "received" (the booking was made) and "paid" (the
 * payment was confirmed). NOTIFY_ON can narrow it, e.g. NOTIFY_ON=paid. */
const notifyEvents = (): string[] => (process.env.NOTIFY_ON ?? "received,paid").split(",").map((e) => e.trim());

const placeName = (code: string) => (STATIONS.find((x) => x.code === code)?.nameEn ?? code).replace(/\s*\(.*\)\s*$/, "");
const dmy = (iso: string) => iso.split("-").reverse().join("/");

/**
 * Tells the people in NOTIFY_EMAIL_<SITE> that a booking arrived, once per booking and moment (an atomic
 * claim, independent of whether the customer's own email could be delivered). "received" = the booking
 * request was made; "paid" = the customer's payment was confirmed. Sent from the site's mailbox.
 */
export async function sendTeamAlert(tripRef: string, kind: "received" | "paid"): Promise<boolean> {
  const rows = getTripRequests(tripRef);
  if (rows.length === 0 || !notifyEvents().includes(kind)) return false;
  const site = rows[0].site;
  const to = notifyRecipients(site);
  const settings = mailSettings(site);
  if (!to || !settings) return false;

  const key = `alert:${kind}:${rows[0].trip_group ?? rows[0].reference}`;
  if (!claimState(key)) return false;
  try {
    const reference = rows[0].trip_group ?? rows[0].reference;
    const travelers = listTravelers(rows.map((r) => r.id));
    const lead = travelers.get(rows[0].id)?.[0];
    const customer = lead ? [lead.first_name, lead.family_name].filter(Boolean).join(" ") : "(no name)";
    const first = rows[0];
    const money = kind === "paid" ? first.amount_charged_sar ?? tripTotal(rows, travelers) : tripTotal(rows, travelers);
    const label = (r: RequestRow) => (!r.trip_group ? "Journey" : r.leg === "outbound" ? "Departure" : "Return");
    const lines = rows.map(
      (r) => `${label(r)}: ${placeName(r.from_station)} -> ${placeName(r.to_station)}, ${dmy(r.travel_date)} ${r.depart_time}, train ${r.train_number}, ${r.travel_class}`
    );
    const party = `${first.adults} adult${first.adults === 1 ? "" : "s"}${first.children ? `, ${first.children} child` : ""}${first.infants ? `, ${first.infants} infant` : ""}`;
    const link = `${originFor(first)}/admin/requests/${first.id}`;
    const what = kind === "paid" ? "New PAID booking" : "New booking request (not paid yet)";
    // Every traveler's details. A round trip lists them once when both tickets carry the same people.
    const personLines = (list: TravelerRow[]) =>
      list.flatMap((t, i) => [
        `  Traveler ${i + 1} (${t.kind}): ${[t.first_name, t.middle_name, t.family_name].filter(Boolean).join(" ")}`,
        `    Date of birth: ${dmy(t.dob)} | Gender: ${t.gender} | Nationality: ${t.nationality}`,
        `    ${t.doc_type}: ${t.doc_id} (expires ${dmy(t.doc_expiry)})${t.prm ? " | Reduced mobility" : ""}`,
      ]);
    const people = rows.map((r) => travelers.get(r.id) ?? []);
    const same = people.length < 2 || JSON.stringify(people[0].map((t) => t.doc_id)) === JSON.stringify(people[1].map((t) => t.doc_id));
    const travelerBlock = same
      ? ["TRAVELERS", ...personLines(people[0])]
      : rows.flatMap((r, i) => [`TRAVELERS (${label(r)})`, ...personLines(people[i])]);
    const body = [
      `Booking: ${reference}${first.trip_group ? " (round trip)" : ""}`,
      "",
      "CUSTOMER",
      `  Name: ${customer}`,
      `  Phone: ${first.contact_phone}`,
      `  Email: ${first.contact_email}`,
      "",
      "JOURNEY",
      ...lines.map((l) => `  ${l}`),
      `  Passengers per ticket: ${party}`,
      "",
      ...travelerBlock,
      "",
      kind === "paid" ? `Customer paid: SAR ${money.toFixed(2)}` : `Total to pay: SAR ${money.toFixed(2)}`,
    ];
    const text = [`${what} on ${SITE_LABEL[site]}`, "", ...body, "", `Open in the admin: ${link}`].join("\n");
    const escape = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const html = `<div style="font-family:Segoe UI,Arial,sans-serif;font-size:15px;color:#222;line-height:1.5"><h2 style="margin:0 0 8px">${escape(what)} on ${escape(SITE_LABEL[site])}</h2>${body
      .map((l) => (l === "" ? "<br>" : `<div style="white-space:pre${/^[A-Z ()a-z]+$/.test(l.trim()) && l === l.toUpperCase() ? ";font-weight:700;margin-top:6px" : ""}">${escape(l)}</div>`))
      .join("")}<p><a href="${link}" style="background:#8c6d2f;color:#fff;padding:8px 14px;border-radius:6px;text-decoration:none;display:inline-block">Open in the admin</a></p></div>`;
    await transport(site, settings).sendMail({
      from: { name: process.env.MAIL_FROM_NAME || SITE_MAIL[site].name, address: settings.user },
      to,
      subject: `${kind === "paid" ? "New paid booking" : "New booking"} (${customer})`,
      text,
      html,
    });
    return true;
  } catch (err) {
    console.error(`[mail] team alert (${kind}) for ${tripRef} failed:`, err instanceof Error ? err.message : err);
    setState(key, null); // let the next attempt try again
    return false;
  }
}

/** Fire-and-forget wrapper for hooks: never throws, never delays the booking or payment. */
export function sendTeamAlertSoon(tripRef: string, kind: "received" | "paid"): void {
  sendTeamAlert(tripRef, kind).catch((err) => console.error("[mail] team alert failed:", err instanceof Error ? err.message : err));
}
