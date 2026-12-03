import fs from "node:fs";
import path from "node:path";
import { randomInt } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { stationIndex, type StationCode } from "@/lib/hhr/stations";
import type { TravelClass } from "@/lib/hhr/types";
import { primarySite, robotSites, type Site } from "@/lib/site";
import { HOLD_MINUTES } from "@/lib/hold";

// SQLite file. Keep it outside any web-served folder; /data is git-ignored.
const DB_PATH = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "requests.db");

// A pending request holds its seats for HOLD_MINUTES while unpaid; once paid, until it is ordered or cancelled.

export type RequestStatus = "new" | "ordered" | "cancelled";

/** idle → queued → running → awaiting_payment → done, or failed (with a note saying why).
 * NOTE: this "awaiting_payment" is the OPERATOR waiting to pay HHR on the real booking site — a
 * different concern from PaymentStatus below, which is the CUSTOMER paying us via Stripe. */
export type RobotStatus = "idle" | "queued" | "running" | "awaiting_payment" | "awaiting_otp" | "done" | "failed";

/** How far a payment on HHR got, so a crash or retry can never pay twice: pay_started/unknown block automatic
 * retries until the operator has checked HHR; declined/confirmed are certain outcomes. */
export type PayStage = "pay_started" | "unknown" | "declined" | "confirmed";

/** The customer's own Stripe payment to us — separate from both status (ordered/cancelled on HHR's
 * side) and robot_status (the operator's HHR session) above. unpaid → paid (webhook confirms), or
 * failed (declined/cancelled, can retry), or refunded (operator issues a refund after the fact). */
export type PaymentStatus = "unpaid" | "paid" | "failed" | "refunded";

export interface TravelerRow {
  id: number;
  request_id: number;
  kind: "adult" | "child" | "infant";
  first_name: string;
  middle_name: string | null;
  family_name: string;
  dob: string;
  gender: string;
  doc_type: string;
  doc_id: string;
  doc_expiry: string;
  nationality: string;
  prm: number;
}

export type Leg = "outbound" | "return";

export interface RequestRow {
  id: number;
  reference: string;
  status: RequestStatus;
  from_station: StationCode;
  to_station: StationCode;
  seg_lo: number;
  seg_hi: number;
  travel_date: string;
  train_number: string;
  depart_time: string;
  arrive_time: string;
  travel_class: TravelClass;
  adults: number;
  children: number;
  infants: number;
  seats: number;
  est_fare: number | null;
  tariff_name: string | null;
  tariff_price: number | null;
  contact_phone: string;
  contact_email: string;
  lang: string;
  final_price: number | null;
  hhr_booking_ref: string | null;
  notes: string | null;
  /** Booking robot progress for this request (see scripts/hhr-worker.mjs). */
  robot_status: RobotStatus;
  robot_note: string | null;
  robot_updated_at: string | null;
  /** The customer's Stripe payment — see PaymentStatus above. */
  payment_status: PaymentStatus;
  stripe_checkout_session_id: string | null;
  stripe_payment_intent_id: string | null;
  /** Which of our Stripe accounts the session/payment lives on (see lib/stripe.ts); null = the default one. */
  stripe_account: string | null;
  /** The website the booking was made on (see lib/site.ts). */
  site: Site;
  /** What was actually charged via Stripe (HHR fare × our markup), once paid. */
  amount_charged_sar: number | null;
  paid_at: string | null;
  /** The robot's payment on HHR (see PayStage), when it started, and what HHR charged us. */
  pay_stage: PayStage | null;
  pay_started_at: string | null;
  hhr_paid_sar: number | null;
  /** When each customer email went out (null = not yet); see lib/mail.ts. */
  email_received_at: string | null;
  email_paid_at: string | null;
  email_ticket_at: string | null;
  /** When the "finish your booking" reminder was sent to an abandoned booking (null = never). */
  email_reminder_at: string | null;
  /** Ticket PDF uploaded by the operator, stored outside the web root (file name only). */
  ticket_file: string | null;
  /** Shared by both legs of a round trip; null for a one-way request. */
  trip_group: string | null;
  /** Which leg this row is, when trip_group is set. */
  leg: Leg | null;
  created_at: string;
  updated_at: string;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS booking_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','ordered','cancelled')),
  from_station TEXT NOT NULL,
  to_station TEXT NOT NULL,
  seg_lo INTEGER NOT NULL,
  seg_hi INTEGER NOT NULL,
  travel_date TEXT NOT NULL,
  train_number TEXT NOT NULL,
  depart_time TEXT NOT NULL,
  arrive_time TEXT NOT NULL,
  travel_class TEXT NOT NULL CHECK (travel_class IN ('economy','business')),
  adults INTEGER NOT NULL,
  children INTEGER NOT NULL,
  infants INTEGER NOT NULL,
  seats INTEGER NOT NULL,
  est_fare REAL,
  contact_phone TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  lang TEXT NOT NULL DEFAULT 'en',
  final_price REAL,
  hhr_booking_ref TEXT,
  notes TEXT,
  trip_group TEXT,
  leg TEXT CHECK (leg IN ('outbound','return')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_requests_hold ON booking_requests (train_number, travel_date, status);
CREATE INDEX IF NOT EXISTS idx_requests_created ON booking_requests (created_at);
CREATE INDEX IF NOT EXISTS idx_requests_status_created ON booking_requests (status, created_at);
CREATE INDEX IF NOT EXISTS idx_requests_travel ON booking_requests (travel_date, depart_time);
CREATE INDEX IF NOT EXISTS idx_requests_trip_group ON booking_requests (trip_group);

CREATE TABLE IF NOT EXISTS travelers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id INTEGER NOT NULL REFERENCES booking_requests(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('adult','child','infant')),
  first_name TEXT NOT NULL,
  middle_name TEXT,
  family_name TEXT NOT NULL,
  dob TEXT NOT NULL,
  gender TEXT NOT NULL,
  doc_type TEXT NOT NULL,
  doc_id TEXT NOT NULL,
  doc_expiry TEXT NOT NULL,
  nationality TEXT NOT NULL,
  prm INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_travelers_request ON travelers (request_id);
`;

/** Adds columns introduced after the first release to databases created earlier. */
function migrate(db: DatabaseSync) {
  const columns = (db.prepare("PRAGMA table_info(booking_requests)").all() as { name: string }[]).map((c) => c.name);
  if (!columns.includes("tariff_name")) db.exec("ALTER TABLE booking_requests ADD COLUMN tariff_name TEXT");
  if (!columns.includes("tariff_price")) db.exec("ALTER TABLE booking_requests ADD COLUMN tariff_price REAL");
  if (!columns.includes("trip_group")) db.exec("ALTER TABLE booking_requests ADD COLUMN trip_group TEXT");
  if (!columns.includes("leg")) db.exec("ALTER TABLE booking_requests ADD COLUMN leg TEXT");
  if (!columns.includes("robot_status")) db.exec("ALTER TABLE booking_requests ADD COLUMN robot_status TEXT NOT NULL DEFAULT 'idle'");
  if (!columns.includes("robot_note")) db.exec("ALTER TABLE booking_requests ADD COLUMN robot_note TEXT");
  if (!columns.includes("robot_updated_at")) db.exec("ALTER TABLE booking_requests ADD COLUMN robot_updated_at TEXT");
  if (!columns.includes("payment_status")) db.exec("ALTER TABLE booking_requests ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'unpaid'");
  if (!columns.includes("stripe_checkout_session_id")) db.exec("ALTER TABLE booking_requests ADD COLUMN stripe_checkout_session_id TEXT");
  if (!columns.includes("stripe_payment_intent_id")) db.exec("ALTER TABLE booking_requests ADD COLUMN stripe_payment_intent_id TEXT");
  if (!columns.includes("amount_charged_sar")) db.exec("ALTER TABLE booking_requests ADD COLUMN amount_charged_sar REAL");
  if (!columns.includes("paid_at")) db.exec("ALTER TABLE booking_requests ADD COLUMN paid_at TEXT");
  for (const col of ["email_received_at", "email_paid_at", "email_ticket_at", "email_reminder_at", "ticket_file", "pay_stage", "pay_started_at"]) {
    if (!columns.includes(col)) db.exec(`ALTER TABLE booking_requests ADD COLUMN ${col} TEXT`);
  }
  if (!columns.includes("hhr_paid_sar")) db.exec("ALTER TABLE booking_requests ADD COLUMN hhr_paid_sar REAL");
  if (!columns.includes("email_ticket_at")) {
    // Bookings ticketed before customer emails existed must not get a surprise "ticket confirmed" email.
    db.exec("UPDATE booking_requests SET email_ticket_at = updated_at WHERE status = 'ordered'");
  }
  if (!columns.includes("stripe_account")) db.exec("ALTER TABLE booking_requests ADD COLUMN stripe_account TEXT");
  if (!columns.includes("site")) {
    // Before this column existed, the only clue to a booking's site is which Stripe account took it.
    db.exec(`ALTER TABLE booking_requests ADD COLUMN site TEXT NOT NULL DEFAULT 'harmaintrains';
             UPDATE booking_requests SET site = 'sarhhr' WHERE stripe_account = 'sarhhr';`);
  }
  // Every booking belongs to the primary site (see primarySite in lib/site.ts), so a switch of PRIMARY_SITE
  // moves the existing ones over on the next start.
  db.prepare("UPDATE booking_requests SET site = ? WHERE site <> ?").run(primarySite(), primarySite());
  db.exec("CREATE INDEX IF NOT EXISTS idx_requests_trip_group ON booking_requests (trip_group)");
  db.exec("CREATE INDEX IF NOT EXISTS idx_requests_stripe_session ON booking_requests (stripe_checkout_session_id)");
  db.exec("CREATE INDEX IF NOT EXISTS idx_requests_payment_intent ON booking_requests (stripe_payment_intent_id)");

  const tables = (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).map((t) => t.name);
  if (!tables.includes("stripe_sessions")) {
    // Every Checkout Session ever created, on whichever Stripe account — a booking only keeps its
    // latest one, but a customer can pay on any of them (older tab, other domain).
    db.exec(`CREATE TABLE stripe_sessions (
      session_id TEXT PRIMARY KEY,
      account TEXT NOT NULL,
      trip_ref TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX idx_stripe_sessions_trip ON stripe_sessions (trip_ref);
    INSERT OR IGNORE INTO stripe_sessions (session_id, account, trip_ref, created_at)
      SELECT stripe_checkout_session_id, coalesce(stripe_account, 'default'), coalesce(trip_group, reference), updated_at
      FROM booking_requests WHERE stripe_checkout_session_id IS NOT NULL;`);
  }
  if (!tables.includes("unmatched_payments")) {
    // Paid in Stripe but claimed by no booking (unknown reference, or a second payment for an
    // already-paid booking) — shown as an alert on the admin dashboard until resolved.
    db.exec(`CREATE TABLE unmatched_payments (
      session_id TEXT PRIMARY KEY,
      account TEXT NOT NULL,
      trip_ref TEXT,
      amount_sar REAL NOT NULL,
      email TEXT,
      payment_intent TEXT,
      created_at TEXT NOT NULL,
      resolved_at TEXT
    );`);
  }
  if (!tables.includes("otp_requests")) {
    // A bank OTP the robot is waiting for at HHR's payment (or login) page. The code arrives from the
    // admin's phone (Telegram reply, or the box on the booking page), is used once, then wiped.
    db.exec(`CREATE TABLE otp_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id INTEGER NOT NULL,
      purpose TEXT NOT NULL,
      state TEXT NOT NULL,
      code TEXT,
      created_at TEXT NOT NULL,
      submitted_at TEXT,
      expires_at TEXT NOT NULL
    );
    CREATE INDEX idx_otp_request ON otp_requests (request_id, state);`);
  }
  if (!tables.includes("app_state")) {
    db.exec("CREATE TABLE app_state (key TEXT PRIMARY KEY, value TEXT NOT NULL);");
  }
  if (!tables.includes("checkout_drafts")) {
    // A booking form someone has started filling in but not submitted (saved once an email or phone is
    // typed), so staff can follow up like a Shopify "abandoned checkout". Contact + trip only: no
    // passport/ID details are ever stored here.
    db.exec(`CREATE TABLE checkout_drafts (
      id TEXT PRIMARY KEY,
      site TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      name TEXT NOT NULL DEFAULT '',
      from_station TEXT NOT NULL,
      to_station TEXT NOT NULL,
      travel_date TEXT NOT NULL,
      return_date TEXT,
      travel_class TEXT NOT NULL,
      adults INTEGER NOT NULL,
      children INTEGER NOT NULL,
      infants INTEGER NOT NULL,
      total REAL NOT NULL DEFAULT 0,
      lang TEXT NOT NULL DEFAULT 'en',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      reminder_at TEXT
    );
    CREATE INDEX idx_drafts_site ON checkout_drafts (site, updated_at);`);
  }
  const draftCols = (db.prepare("PRAGMA table_info(checkout_drafts)").all() as { name: string }[]).map((c) => c.name);
  if (!draftCols.includes("details")) {
    // Everything typed into the form so far (travelers, chosen trains), as JSON, for the admin to see.
    db.exec("ALTER TABLE checkout_drafts ADD COLUMN details TEXT NOT NULL DEFAULT '{}'");
  }
  db.prepare("UPDATE checkout_drafts SET site = ? WHERE site <> ?").run(primarySite(), primarySite());
}

export interface DraftDetails {
  legs?: { from: string; to: string; date: string; trainNumber: string; travelClass: string; tariffName: string; tariffPrice: number }[];
  travelers?: Record<string, string | boolean>[];
}

export interface CheckoutDraft {
  id: string;
  site: Site;
  email: string;
  phone: string;
  name: string;
  from_station: string;
  to_station: string;
  travel_date: string;
  return_date: string | null;
  travel_class: string;
  adults: number;
  children: number;
  infants: number;
  total: number;
  lang: string;
  created_at: string;
  updated_at: string;
  reminder_at: string | null;
  /** JSON of DraftDetails */
  details: string;
}

/** Creates or refreshes a draft (keyed by the id the customer's browser made up). */
export function saveDraft(d: Omit<CheckoutDraft, "created_at" | "updated_at" | "reminder_at">): void {
  // (details is the JSON string of DraftDetails)
  const now = new Date().toISOString();
  getDb()
    .prepare(
      `INSERT INTO checkout_drafts (id, site, email, phone, name, from_station, to_station, travel_date, return_date,
         travel_class, adults, children, infants, total, lang, details, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET email = excluded.email, phone = excluded.phone, name = excluded.name, details = excluded.details,
         travel_class = excluded.travel_class, adults = excluded.adults, children = excluded.children,
         infants = excluded.infants, total = excluded.total, updated_at = excluded.updated_at
       WHERE checkout_drafts.site = excluded.site`
    )
    .run(
      d.id, d.site, d.email, d.phone, d.name, d.from_station, d.to_station, d.travel_date, d.return_date,
      d.travel_class, d.adults, d.children, d.infants, d.total, d.lang, d.details, now, now
    );
  pruneDrafts();
}

// A draft is abandoned once it has been idle for the seat-hold time, unless that customer went on to submit
// a booking afterwards (same site and email, or same phone digits) — that booking shows in the list instead.
const DRAFT_ABANDONED_SQL = `d.site = ? AND d.updated_at <= ? AND NOT EXISTS (
  SELECT 1 FROM booking_requests b WHERE b.site = d.site AND b.created_at >= d.created_at
    AND ((d.email <> '' AND LOWER(b.contact_email) = d.email)
      OR (d.phone <> '' AND REPLACE(REPLACE(b.contact_phone, '+', ''), ' ', '') = d.phone)))`;

export function listAbandonedDrafts(site: Site): CheckoutDraft[] {
  const all = getDb()
    .prepare(`SELECT d.* FROM checkout_drafts d WHERE ${DRAFT_ABANDONED_SQL} ORDER BY d.updated_at DESC LIMIT 300`)
    .all(site, holdCutoff()) as unknown as CheckoutDraft[];
  // The same person coming back to the form makes a second draft: show only their latest one per trip date.
  const seen = new Set<string>();
  return all.filter((d) => {
    const key = `${d.email || d.phone}|${d.travel_date}|${d.from_station}${d.to_station}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function countAbandonedDrafts(site: Site): number {
  return listAbandonedDrafts(site).length;
}

export function getDraft(id: string): CheckoutDraft | undefined {
  return getDb().prepare("SELECT * FROM checkout_drafts WHERE id = ?").get(id) as unknown as CheckoutDraft | undefined;
}

/** Marks the reminder as sent; false if one had already gone out (so it is never sent twice). */
export function claimDraftReminder(id: string): boolean {
  return Number(getDb().prepare("UPDATE checkout_drafts SET reminder_at = ? WHERE id = ? AND reminder_at IS NULL").run(new Date().toISOString(), id).changes) > 0;
}

export function releaseDraftReminder(id: string): void {
  getDb().prepare("UPDATE checkout_drafts SET reminder_at = NULL WHERE id = ?").run(id);
}

export function deleteDraft(id: string): void {
  getDb().prepare("DELETE FROM checkout_drafts WHERE id = ?").run(id);
}

/** Drops drafts older than 30 days (they can hold passport details). */
export function pruneDrafts(): void {
  getDb().prepare("DELETE FROM checkout_drafts WHERE updated_at < ?").run(new Date(Date.now() - 30 * 86_400_000).toISOString());
}

/** Puts a request in the robot's queue. Requires payment to have cleared — this is the one place
 * that enforces "never spend real money on HHR for an unpaid request," no matter what triggers it. */
export function queueRobot(id: number): boolean {
  const sites = robotSites();
  if (sites.length === 0) return false;
  const result = getDb()
    .prepare(
      `UPDATE booking_requests SET robot_status = 'queued', robot_note = NULL, robot_updated_at = ?
       WHERE id = ? AND site IN (${sites.map(() => "?").join(",")}) AND status = 'new' AND robot_status IN ('idle','failed') AND payment_status = 'paid'
         AND coalesce(pay_stage, '') NOT IN ('pay_started', 'unknown', 'confirmed')`
    )
    .run(new Date().toISOString(), id, ...sites);
  return Number(result.changes) > 0;
}

// Kept on globalThis so the connection survives Next.js dev's hot reloading of this module.
// migrate() is idempotent and cheap (one PRAGMA query plus a few no-op checks), so it's simplest —
// and safest — to just run it on every call rather than track a schema version: closing and
// reopening the shared connection on a version bump is exactly the kind of thing that can race
// against another in-flight request still using the old handle ("database is not open").
const globalForDb = globalThis as unknown as { __requestsDb?: DatabaseSync };

export function getDb(): DatabaseSync {
  if (globalForDb.__requestsDb) {
    migrate(globalForDb.__requestsDb);
    return globalForDb.__requestsDb;
  }

  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA);
  migrate(db);
  globalForDb.__requestsDb = db;
  return db;
}

function holdCutoff(): string {
  return new Date(Date.now() - HOLD_MINUTES * 60_000).toISOString();
}

/** An unpaid request whose seat hold has run out: it can no longer be paid for. */
export function isHoldExpired(row: Pick<RequestRow, "payment_status" | "created_at">): boolean {
  return row.payment_status !== "paid" && row.payment_status !== "refunded" && row.created_at <= holdCutoff();
}

/** Trips (trip group or reference) still open and unpaid after their hold ran out, made in the last
 * day — older ones predate the short hold and are left for the operator. */
export function listExpiredHoldTrips(): string[] {
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const rows = getDb()
    .prepare(
      `SELECT DISTINCT coalesce(trip_group, reference) AS trip_ref FROM booking_requests
       WHERE status = 'new' AND payment_status NOT IN ('paid', 'refunded') AND created_at <= ? AND created_at > ?`
    )
    .all(holdCutoff(), since) as { trip_ref: string }[];
  return rows.map((r) => r.trip_ref);
}

/** Cancels a trip whose unpaid hold ran out. If a payment still lands, markPaymentPaid reinstates it. */
export function cancelExpiredHold(tripRef: string): number {
  const result = getDb()
    .prepare(
      `UPDATE booking_requests
       SET status = 'cancelled', updated_at = ?,
           payment_status = CASE WHEN stripe_checkout_session_id IS NOT NULL THEN 'failed' ELSE payment_status END
       WHERE (reference = ? OR trip_group = ?) AND status = 'new' AND payment_status NOT IN ('paid', 'refunded')`
    )
    .run(new Date().toISOString(), tripRef, tripRef);
  return Number(result.changes);
}

/** Seats already promised to pending requests on this train that share part of the journey. */
function heldSeats(
  db: DatabaseSync,
  trainNumber: string,
  date: string,
  travelClass: TravelClass,
  lo: number,
  hi: number
): number {
  const row = db
    .prepare(
      `SELECT COALESCE(SUM(seats), 0) AS held FROM booking_requests
       WHERE status = 'new' AND train_number = ? AND travel_date = ? AND travel_class = ?
         AND seg_lo < ? AND ? < seg_hi AND (payment_status = 'paid' OR created_at > ?)`
    )
    .get(trainNumber, date, travelClass, hi, lo, holdCutoff()) as { held: number };
  return row.held;
}

/** Held seats per train and class for one date and journey, for the timetable view. */
export function heldSeatsForTimetable(
  date: string,
  from: StationCode,
  to: StationCode
): Map<string, { business: number; economy: number }> {
  const [lo, hi] = [stationIndex(from), stationIndex(to)].sort((a, b) => a - b);
  const rows = getDb()
    .prepare(
      `SELECT train_number, travel_class, SUM(seats) AS held FROM booking_requests
       WHERE status = 'new' AND travel_date = ? AND seg_lo < ? AND ? < seg_hi AND (payment_status = 'paid' OR created_at > ?)
       GROUP BY train_number, travel_class`
    )
    .all(date, hi, lo, holdCutoff()) as { train_number: string; travel_class: TravelClass; held: number }[];
  const result = new Map<string, { business: number; economy: number }>();
  for (const r of rows) {
    const entry = result.get(r.train_number) ?? { business: 0, economy: 0 };
    entry[r.travel_class] = r.held;
    result.set(r.train_number, entry);
  }
  return result;
}

export interface NewRequest {
  from: StationCode;
  to: StationCode;
  date: string;
  trainNumber: string;
  departTime: string;
  arriveTime: string;
  travelClass: TravelClass;
  adults: number;
  children: number;
  infants: number;
  /** The HHR fare the customer chose, per adult, exactly as HHR showed it */
  tariffName: string;
  tariffPrice: number;
  phone: string;
  email: string;
  lang: string;
  /** The website the booking came in on. */
  site: Site;
  /** Set automatically by insertTripIfSeatsAvailable for a 2-leg trip; leave undefined otherwise. */
  tripGroup?: string;
  leg?: Leg;
  travelers: {
    kind: "adult" | "child" | "infant";
    firstName: string;
    middleName?: string;
    familyName: string;
    dob: string;
    gender: string;
    docType: string;
    docId: string;
    docExpiry: string;
    nationality: string;
    prm: boolean;
  }[];
}

const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function randomCode(len: number): string {
  let out = "";
  for (let i = 0; i < len; i++) out += REF_ALPHABET[randomInt(REF_ALPHABET.length)];
  return out;
}

function uniqueReference(db: DatabaseSync): string {
  let reference = `REQ-${randomCode(6)}`;
  while (db.prepare("SELECT 1 FROM booking_requests WHERE reference = ?").get(reference)) {
    reference = `REQ-${randomCode(6)}`;
  }
  return reference;
}

function insertOneRow(
  db: DatabaseSync,
  req: NewRequest,
  reference: string,
  lo: number,
  hi: number,
  seats: number,
  now: string
): number {
  const inserted = db
    .prepare(
      `INSERT INTO booking_requests
       (reference, status, from_station, to_station, seg_lo, seg_hi, travel_date, train_number,
        depart_time, arrive_time, travel_class, adults, children, infants, seats, tariff_name, tariff_price,
        contact_phone, contact_email, lang, trip_group, leg, site, created_at, updated_at)
       VALUES (?, 'new', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      reference, req.from, req.to, lo, hi, req.date, req.trainNumber,
      req.departTime, req.arriveTime, req.travelClass, req.adults, req.children, req.infants,
      seats, req.tariffName, req.tariffPrice, req.phone, req.email, req.lang,
      req.tripGroup ?? null, req.leg ?? null, req.site, now, now
    );
  const requestId = Number(inserted.lastInsertRowid);

  const insertTraveler = db.prepare(
    `INSERT INTO travelers
     (request_id, kind, first_name, middle_name, family_name, dob, gender, doc_type, doc_id, doc_expiry, nationality, prm)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const t of req.travelers) {
    insertTraveler.run(
      requestId, t.kind, t.firstName, t.middleName || null, t.familyName, t.dob, t.gender,
      t.docType, t.docId, t.docExpiry, t.nationality, t.prm ? 1 : 0
    );
  }
  return requestId;
}

export type InsertTripResult =
  | { ok: true; tripGroup: string | null; references: string[] }
  | { ok: false; legIndex: number; reason: "seats"; available: number };

/**
 * Checks seat availability for every leg (1 for one-way, 2 for round trip) and inserts them all
 * under one write lock (BEGIN IMMEDIATE), so two simultaneous requests can't both take the last
 * seats, and a round trip is never left half-booked (both legs succeed, or neither is saved).
 * `hhrSeatsLeft` for each leg is HHR's own count for that class, read moments before this call.
 */
export function insertTripIfSeatsAvailable(
  legs: { req: NewRequest; hhrSeatsLeft: number }[]
): InsertTripResult {
  if (legs.length === 0 || legs.length > 2) throw new Error("A trip must have 1 or 2 legs");
  const db = getDb();
  const now = new Date().toISOString();
  const tripGroup = legs.length === 2 ? `RT-${randomCode(6)}` : null;

  db.exec("BEGIN IMMEDIATE");
  try {
    // Check every leg before inserting anything, so a round trip is never left half-booked.
    for (let i = 0; i < legs.length; i++) {
      const { req, hhrSeatsLeft } = legs[i];
      const seats = req.adults + req.children;
      const [lo, hi] = [stationIndex(req.from), stationIndex(req.to)].sort((a, b) => a - b);
      const held = heldSeats(db, req.trainNumber, req.date, req.travelClass, lo, hi);
      const available = Math.max(0, hhrSeatsLeft - held);
      if (seats > available) {
        db.exec("ROLLBACK");
        return { ok: false, legIndex: i, reason: "seats", available };
      }
    }

    const references: string[] = [];
    for (let i = 0; i < legs.length; i++) {
      const { req } = legs[i];
      const seats = req.adults + req.children;
      const [lo, hi] = [stationIndex(req.from), stationIndex(req.to)].sort((a, b) => a - b);
      const reference = uniqueReference(db);
      insertOneRow(
        db,
        { ...req, tripGroup: tripGroup ?? undefined, leg: legs.length === 2 ? (i === 0 ? "outbound" : "return") : req.leg },
        reference,
        lo,
        hi,
        seats,
        now
      );
      references.push(reference);
    }

    db.exec("COMMIT");
    return { ok: true, tripGroup, references };
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // already rolled back
    }
    throw err;
  }
}

// ---- Admin queries ----

export type RequestSort = "departs" | "newest" | "oldest";

export interface RequestFilters {
  status?: RequestStatus;
  /** Only bookings made on this website */
  site?: Site;
  /** Booking-robot progress, for the admin "needs attention" badges */
  robotStatus?: RobotStatus;
  /** Only abandoned bookings: never paid and past the seat hold (or cancelled for non-payment). */
  abandoned?: boolean;
  /** Free text: reference, traveler name, document number, phone, email or HHR reference */
  q?: string;
  from?: StationCode;
  to?: StationCode;
  /** Travel date range, YYYY-MM-DD, inclusive */
  dateFrom?: string;
  dateTo?: string;
  sort: RequestSort;
  /** Saudi local time "YYYY-MM-DDTHH:mm"; the "departs" sort lists trains that have left last. */
  nowLocal: string;
  page: number;
  pageSize: number;
}

export interface RequestListRow extends RequestRow {
  /** First traveler's name, for the list */
  lead_name: string | null;
  /** Abandoned view: 1 when the same email later paid for a booking on the same travel date (no need to chase). */
  recovered: number;
}

const escapeLike = (text: string) => text.replace(/[\\%_]/g, (c) => `\\${c}`);

const ORDER_BY: Record<RequestSort, string> = {
  // Upcoming departures first (soonest at the top); trains that already left go to the end.
  departs:
    "CASE WHEN (r.travel_date || 'T' || r.depart_time) < ? THEN 1 ELSE 0 END, r.travel_date ASC, r.depart_time ASC, r.created_at ASC, r.id ASC",
  newest: "r.created_at DESC, r.id DESC",
  oldest: "r.created_at ASC, r.id ASC",
};

/** One page of requests matching the filters, plus the total number of matches. */
export function searchRequests(f: RequestFilters): { rows: RequestListRow[]; total: number } {
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (f.status) {
    where.push("r.status = ?");
    params.push(f.status);
  }
  if (f.site) {
    where.push("r.site = ?");
    params.push(f.site);
  }
  if (f.robotStatus) {
    where.push("r.robot_status = ?");
    params.push(f.robotStatus);
  }
  if (f.abandoned) {
    where.push("r.payment_status NOT IN ('paid', 'refunded') AND r.created_at <= ?");
    params.push(holdCutoff());
  }
  if (f.from) {
    where.push("r.from_station = ?");
    params.push(f.from);
  }
  if (f.to) {
    where.push("r.to_station = ?");
    params.push(f.to);
  }
  if (f.dateFrom) {
    where.push("r.travel_date >= ?");
    params.push(f.dateFrom);
  }
  if (f.dateTo) {
    where.push("r.travel_date <= ?");
    params.push(f.dateTo);
  }
  const q = f.q?.trim();
  if (q) {
    const like = `%${escapeLike(q)}%`;
    where.push(`(
      r.reference LIKE ? ESCAPE '\\' OR r.contact_email LIKE ? ESCAPE '\\' OR r.contact_phone LIKE ? ESCAPE '\\'
      OR r.hhr_booking_ref LIKE ? ESCAPE '\\' OR r.trip_group LIKE ? ESCAPE '\\'
      OR EXISTS (
        SELECT 1 FROM travelers t WHERE t.request_id = r.id AND (
          (t.first_name || ' ' || COALESCE(t.middle_name, '') || ' ' || t.family_name) LIKE ? ESCAPE '\\'
          OR (t.first_name || ' ' || t.family_name) LIKE ? ESCAPE '\\'
          OR t.doc_id LIKE ? ESCAPE '\\'
        )
      )
    )`);
    params.push(like, like, like, like, like, like, like, like);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const db = getDb();

  const total = (db.prepare(`SELECT COUNT(*) AS n FROM booking_requests r ${whereSql}`).get(...params) as { n: number }).n;
  const rows = db
    .prepare(
      `SELECT r.*, (SELECT t.first_name || ' ' || t.family_name FROM travelers t
                    WHERE t.request_id = r.id ORDER BY t.id LIMIT 1) AS lead_name,
              EXISTS (SELECT 1 FROM booking_requests p WHERE p.payment_status = 'paid' AND p.site = r.site
                      AND p.travel_date = r.travel_date AND LOWER(p.contact_email) = LOWER(r.contact_email)) AS recovered
       FROM booking_requests r ${whereSql}
       ORDER BY ${ORDER_BY[f.sort]}
       LIMIT ? OFFSET ?`
    )
    .all(
      ...params,
      ...(f.sort === "departs" ? [f.nowLocal] : []),
      f.pageSize,
      (f.page - 1) * f.pageSize
    ) as unknown as RequestListRow[];

  return { rows, total };
}

export function getRequest(id: number): RequestRow | null {
  return (getDb().prepare("SELECT * FROM booking_requests WHERE id = ?").get(id) as unknown as RequestRow) ?? null;
}

/**
 * Customer-facing lookup: a reference alone must never return a booking, so this always requires an
 * exact (case-insensitive) email match too. SQLite's default collation is byte-wise, so both sides
 * are lower-cased in SQL rather than relying on a COLLATE NOCASE that would miss non-ASCII letters.
 */
export function findRequestForCustomer(reference: string, email: string): RequestRow | null {
  const ref = reference.trim().toUpperCase();
  const mail = email.trim().toLowerCase();
  if (!ref || !mail) return null;
  return (
    (getDb()
      .prepare("SELECT * FROM booking_requests WHERE reference = ? AND LOWER(contact_email) = ?")
      .get(ref, mail) as unknown as RequestRow) ?? null
  );
}

/** The other leg of this request's round trip, if it has one. */
export function getTripSibling(tripGroup: string, excludeId: number): RequestRow | null {
  return (
    (getDb()
      .prepare("SELECT * FROM booking_requests WHERE trip_group = ? AND id != ? LIMIT 1")
      .get(tripGroup, excludeId) as unknown as RequestRow) ?? null
  );
}

/** How many abandoned bookings (never paid, past the seat hold) a site has, one per round trip. */
export function countAbandoned(site: Site): number {
  return (
    getDb()
      .prepare(
        `SELECT COUNT(DISTINCT coalesce(trip_group, reference)) AS n FROM booking_requests
         WHERE site = ? AND payment_status NOT IN ('paid', 'refunded') AND created_at <= ?`
      )
      .get(site, holdCutoff()) as { n: number }
  ).n;
}

/** Requests received at or after the given ISO timestamp. */
export function countReceivedSince(isoTimestamp: string, site: Site): number {
  return (
    getDb().prepare("SELECT COUNT(*) AS n FROM booking_requests WHERE created_at >= ? AND site = ?").get(isoTimestamp, site) as {
      n: number;
    }
  ).n;
}

export function countByStatus(site?: Site): Record<RequestStatus, number> {
  const rows = (
    site
      ? getDb().prepare("SELECT status, COUNT(*) AS n FROM booking_requests WHERE site = ? GROUP BY status").all(site)
      : getDb().prepare("SELECT status, COUNT(*) AS n FROM booking_requests GROUP BY status").all()
  ) as { status: RequestStatus; n: number }[];
  const counts: Record<RequestStatus, number> = { new: 0, ordered: 0, cancelled: 0 };
  for (const r of rows) counts[r.status] = r.n;
  return counts;
}

/** Robot progress across all open requests, for the admin dashboard's "needs attention" badges. */
export function countByRobotStatus(site: Site): Record<RobotStatus, number> {
  const rows = getDb()
    .prepare("SELECT robot_status, COUNT(*) AS n FROM booking_requests WHERE status = 'new' AND site = ? GROUP BY robot_status")
    .all(site) as { robot_status: RobotStatus; n: number }[];
  const counts: Record<RobotStatus, number> = { idle: 0, queued: 0, running: 0, awaiting_payment: 0, awaiting_otp: 0, done: 0, failed: 0 };
  for (const r of rows) counts[r.robot_status] = r.n;
  return counts;
}

export function listTravelers(requestIds: number[]): Map<number, TravelerRow[]> {
  const map = new Map<number, TravelerRow[]>();
  if (requestIds.length === 0) return map;
  const placeholders = requestIds.map(() => "?").join(",");
  const rows = getDb()
    .prepare(`SELECT * FROM travelers WHERE request_id IN (${placeholders}) ORDER BY id`)
    .all(...requestIds) as unknown as TravelerRow[];
  for (const t of rows) {
    const list = map.get(t.request_id) ?? [];
    list.push(t);
    map.set(t.request_id, list);
  }
  return map;
}

export function updateRequest(
  id: number,
  fields: { status: RequestStatus; finalPrice: number | null; hhrBookingRef: string | null; notes: string | null }
): boolean {
  const result = getDb()
    .prepare(
      `UPDATE booking_requests
       SET status = ?, final_price = ?, hhr_booking_ref = ?, notes = ?, updated_at = ? WHERE id = ?`
    )
    .run(fields.status, fields.finalPrice, fields.hhrBookingRef, fields.notes, new Date().toISOString(), id);
  return Number(result.changes) > 0;
}

/**
 * The row(s) a Stripe charge covers: just this request, or both legs of its round trip (sorted
 * outbound-first so callers building a single line-item list get a stable order). Accepts either a
 * leg's own reference (one-way, or looking up one leg of a trip) or the trip_group itself — the
 * success screen shows the trip_group as "your round-trip reference" for a two-leg booking, so that's
 * what payment pages actually receive back from the customer, not either leg's individual reference.
 */
export function getTripRequests(referenceOrTripGroup: string): RequestRow[] {
  const key = referenceOrTripGroup.trim().toUpperCase();
  const db = getDb();
  const byReference = (db.prepare("SELECT * FROM booking_requests WHERE reference = ?").get(key) as unknown as RequestRow) ?? null;
  if (byReference) {
    if (!byReference.trip_group) return [byReference];
    return db.prepare("SELECT * FROM booking_requests WHERE trip_group = ? ORDER BY leg").all(byReference.trip_group) as unknown as RequestRow[];
  }
  return db.prepare("SELECT * FROM booking_requests WHERE trip_group = ? ORDER BY leg").all(key) as unknown as RequestRow[];
}

/** Records the Checkout Session these request(s) are being charged through, before redirecting. */
export function setStripeSession(ids: number[], sessionId: string, account: string): void {
  if (ids.length === 0) return;
  const db = getDb();
  const stmt = db.prepare(
    "UPDATE booking_requests SET stripe_checkout_session_id = ?, stripe_account = ?, updated_at = ? WHERE id = ?"
  );
  const now = new Date().toISOString();
  for (const id of ids) stmt.run(sessionId, account, now, id);
}

export type TripSession = { session_id: string; account: string };

export function recordStripeSession(sessionId: string, account: string, tripRef: string): void {
  getDb()
    .prepare("INSERT OR IGNORE INTO stripe_sessions (session_id, account, trip_ref, created_at) VALUES (?, ?, ?, ?)")
    .run(sessionId, account, tripRef.trim().toUpperCase(), new Date().toISOString());
}

/** Every Checkout Session created for this booking/trip, newest first. */
export function listTripSessions(tripRef: string): TripSession[] {
  return getDb()
    .prepare("SELECT session_id, account FROM stripe_sessions WHERE trip_ref = ? ORDER BY created_at DESC")
    .all(tripRef.trim().toUpperCase()) as unknown as TripSession[];
}

export function isPaymentIntentRecorded(paymentIntentId: string): boolean {
  return Boolean(getDb().prepare("SELECT 1 FROM booking_requests WHERE stripe_payment_intent_id = ? LIMIT 1").get(paymentIntentId));
}

export type UnmatchedPayment = {
  session_id: string;
  account: string;
  trip_ref: string | null;
  amount_sar: number;
  email: string | null;
  payment_intent: string | null;
  created_at: string;
};

/** True only the first time a session is recorded (a resolved one stays resolved). */
export function recordUnmatchedPayment(p: Omit<UnmatchedPayment, "created_at">): boolean {
  const result = getDb()
    .prepare(
      `INSERT OR IGNORE INTO unmatched_payments (session_id, account, trip_ref, amount_sar, email, payment_intent, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(p.session_id, p.account, p.trip_ref, p.amount_sar, p.email, p.payment_intent, new Date().toISOString());
  return Number(result.changes) > 0;
}

export function listUnmatchedPayments(): UnmatchedPayment[] {
  return getDb()
    .prepare("SELECT * FROM unmatched_payments WHERE resolved_at IS NULL ORDER BY created_at DESC")
    .all() as unknown as UnmatchedPayment[];
}

export function resolveUnmatchedPayment(sessionId: string): void {
  getDb().prepare("UPDATE unmatched_payments SET resolved_at = ? WHERE session_id = ?").run(new Date().toISOString(), sessionId);
}

export function getState(key: string): string | null {
  const row = getDb().prepare("SELECT value FROM app_state WHERE key = ?").get(key) as { value: string } | undefined;
  return row?.value ?? null;
}

/** Takes a one-time claim on `key`: true for the first caller only (atomic), so an alert goes out once. */
export function claimState(key: string): boolean {
  const result = getDb().prepare("INSERT OR IGNORE INTO app_state (key, value) VALUES (?, ?)").run(key, new Date().toISOString());
  return Number(result.changes) > 0;
}

export function setState(key: string, value: string | null): void {
  if (value === null) getDb().prepare("DELETE FROM app_state WHERE key = ?").run(key);
  else getDb().prepare("INSERT INTO app_state (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, value);
}

/**
 * Marks the request(s) a completed Checkout Session paid for. Matched by the session id OR by the
 * booking reference / trip group in the session's metadata: a customer who reached checkout twice
 * has two open sessions, the newer id overwrites the stored one, and paying on the older tab must
 * still count. A request already cancelled (e.g. by the newer, unused session expiring) is put back
 * to 'new' with a note, since money was taken. Guarded by `payment_status NOT IN ('paid','refunded')`
 * so webhook retries/replays and the periodic Stripe sweep are no-ops at the SQL level — a refunded
 * session still reports payment_status "paid" in Stripe and must not flip the booking back.
 */
export function markPaymentPaid(
  sessionId: string,
  tripRef: string | null,
  paymentIntentId: string,
  amountChargedSar: number,
  account: string
): number {
  const now = new Date().toISOString();
  const ref = (tripRef ?? "").trim().toUpperCase();
  const result = getDb()
    .prepare(
      `UPDATE booking_requests
       SET payment_status = 'paid', stripe_checkout_session_id = ?, stripe_payment_intent_id = ?,
           stripe_account = ?, amount_charged_sar = ?, paid_at = ?, updated_at = ?,
           notes = CASE WHEN status = 'cancelled'
             THEN ltrim(coalesce(notes, '') || char(10) || 'Reinstated automatically: payment received after this request had been cancelled. Check seats are still available.', char(10))
             ELSE notes END,
           status = CASE WHEN status = 'cancelled' THEN 'new' ELSE status END
       WHERE (stripe_checkout_session_id = ? OR (? <> '' AND (reference = ? OR trip_group = ?)))
         AND payment_status NOT IN ('paid', 'refunded')`
    )
    .run(sessionId, paymentIntentId, account, amountChargedSar, now, now, sessionId, ref, ref, ref);
  return Number(result.changes);
}

/**
 * A Checkout Session expired with nobody paying. Cancels the request outright (not just a payment
 * flag) so the seat hold releases immediately instead of sitting until HOLD_MINUTES runs out. Guarded by
 * `status = 'new'` so this can never undo an already-ordered/cancelled row, and by
 * `payment_status != 'paid'` as a second safety net against a late/out-of-order expiry event racing a
 * completed payment.
 */
export function markPaymentExpired(sessionId: string): number {
  const result = getDb()
    .prepare(
      `UPDATE booking_requests
       SET payment_status = 'failed', status = 'cancelled', updated_at = ?
       WHERE stripe_checkout_session_id = ? AND status = 'new' AND payment_status != 'paid'`
    )
    .run(new Date().toISOString(), sessionId);
  return Number(result.changes);
}

/** Operator-initiated refund (after a paid request turns out not to be fulfillable). */
export function markRefunded(id: number): boolean {
  const result = getDb()
    .prepare(
      `UPDATE booking_requests SET payment_status = 'refunded', updated_at = ?
       WHERE id = ? AND payment_status = 'paid'`
    )
    .run(new Date().toISOString(), id);
  return Number(result.changes) > 0;
}

/** A full refund made anywhere (admin button or the Stripe dashboard), matched by its payment. */
export function markRefundedByPaymentIntent(paymentIntentId: string): number {
  const result = getDb()
    .prepare(
      `UPDATE booking_requests SET payment_status = 'refunded', updated_at = ?
       WHERE stripe_payment_intent_id = ? AND payment_status = 'paid'`
    )
    .run(new Date().toISOString(), paymentIntentId);
  return Number(result.changes);
}

export type EmailKind = "received" | "paid" | "ticket" | "reminder";
const EMAIL_COLUMN: Record<EmailKind, string> = {
  received: "email_received_at",
  paid: "email_paid_at",
  ticket: "email_ticket_at",
  reminder: "email_reminder_at",
};

/** Atomically claims the right to send one kind of email for a whole trip (both legs). True for exactly
 * one caller, so a webhook/sweep race can't send it twice; releaseEmail() undoes it if sending fails. */
export function claimEmail(tripRef: string, kind: EmailKind): boolean {
  const col = EMAIL_COLUMN[kind];
  const result = getDb()
    .prepare(`UPDATE booking_requests SET ${col} = ? WHERE (reference = ? OR trip_group = ?) AND ${col} IS NULL`)
    .run(new Date().toISOString(), tripRef, tripRef);
  return Number(result.changes) > 0;
}

export function releaseEmail(tripRef: string, kind: EmailKind): void {
  const col = EMAIL_COLUMN[kind];
  getDb().prepare(`UPDATE booking_requests SET ${col} = NULL WHERE reference = ? OR trip_group = ?`).run(tripRef, tripRef);
}

/** Trips whose ticket is issued (ordered with an HHR reference) but whose ticket email hasn't gone out yet. */
export function listTicketsToEmail(sites: Site[]): string[] {
  if (sites.length === 0) return [];
  const rows = getDb()
    .prepare(
      `SELECT DISTINCT coalesce(trip_group, reference) AS trip_ref FROM booking_requests
       WHERE status = 'ordered' AND hhr_booking_ref IS NOT NULL AND email_ticket_at IS NULL
         AND site IN (${sites.map(() => "?").join(",")})`
    )
    .all(...sites) as { trip_ref: string }[];
  return rows.map((r) => r.trip_ref);
}

export function setTicketFile(id: number, fileName: string | null): void {
  getDb().prepare("UPDATE booking_requests SET ticket_file = ?, updated_at = ? WHERE id = ?").run(fileName, new Date().toISOString(), id);
}

/** Permanently removes a request (both legs of a round trip) with its travelers and Stripe session
 * records. Returns what was removed so the caller can clean up outside the database. */
export function deleteTrip(tripRef: string): { references: string[]; ticketFiles: string[]; sessions: TripSession[] } {
  const db = getDb();
  const rows = getTripRequests(tripRef);
  if (rows.length === 0) return { references: [], ticketFiles: [], sessions: [] };
  const key = rows[0].trip_group ?? rows[0].reference;
  const sessions = listTripSessions(key);
  db.exec("BEGIN");
  try {
    for (const r of rows) db.prepare("DELETE FROM booking_requests WHERE id = ?").run(r.id);
    db.prepare("DELETE FROM stripe_sessions WHERE trip_ref = ?").run(key);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  return {
    references: rows.map((r) => r.reference),
    ticketFiles: rows.map((r) => r.ticket_file).filter((f): f is string => Boolean(f)),
    sessions,
  };
}

/** The operator has checked HHR ("Manage my bookings") and confirmed nothing was bought: allow a retry. */
export function clearPayStage(id: number): boolean {
  const result = getDb()
    .prepare("UPDATE booking_requests SET pay_stage = NULL, robot_status = 'idle', updated_at = ? WHERE id = ? AND pay_stage IN ('pay_started','unknown','declined')")
    .run(new Date().toISOString(), id);
  return Number(result.changes) > 0;
}

export interface OtpRequest {
  id: number;
  purpose: string;
  created_at: string;
  expires_at: string;
}

/** The OTP the robot is currently waiting for on this request, if any. */
export function getWaitingOtp(requestId: number): OtpRequest | null {
  return (
    (getDb()
      .prepare("SELECT id, purpose, created_at, expires_at FROM otp_requests WHERE request_id = ? AND state = 'waiting' AND expires_at > ? ORDER BY id DESC LIMIT 1")
      .get(requestId, new Date().toISOString()) as unknown as OtpRequest | undefined) ?? null
  );
}

/** Hands an OTP typed into the admin to the waiting robot. False when nothing is waiting. */
export function submitOtp(requestId: number, code: string): boolean {
  const result = getDb()
    .prepare("UPDATE otp_requests SET code = ?, state = 'submitted', submitted_at = ? WHERE request_id = ? AND state = 'waiting' AND expires_at > ?")
    .run(code, new Date().toISOString(), requestId, new Date().toISOString());
  return Number(result.changes) > 0;
}
