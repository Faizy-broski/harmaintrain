// Booking queue worker. Run this on the always-on machine (pm2 / a Windows service):
//   node scripts/hhr-worker.mjs
// It takes requests the admin queued ("Start booking"), one at a time, and runs scripts/hhr-book.mjs on each.
// One at a time on purpose: there is one HHR account, HHR holds seats while a booking is in progress, and the
// card page needs a person, so parallel runs would collide.
// Start the website once first (it adds the robot_* columns to the database).
import { DatabaseSync } from "node:sqlite";
import { spawn } from "node:child_process";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DB_PATH = process.env.DATABASE_PATH ?? path.join(ROOT, "data", "requests.db");
// Only these websites' bookings are ever booked by the robot (same setting the website reads).
const ROBOT_SITES = (process.env.ROBOT_SITES ?? "sarhhr").split(",").map((s) => s.trim()).filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const say = (m) => console.log(`${new Date().toISOString()} ${m}`);

function db() {
  const d = new DatabaseSync(DB_PATH);
  d.exec("PRAGMA busy_timeout = 5000");
  return d;
}

// A request left 'running' by a crashed run must not silently hold the queue or be retried by itself.
{
  const d = db();
  // A crash while a payment was in flight means money may have moved: block automatic retries until checked.
  d.prepare(
    `UPDATE booking_requests SET pay_stage = 'unknown'
     WHERE pay_stage = 'pay_started' AND robot_status IN ('running','awaiting_payment','awaiting_otp')`,
  ).run();
  const n = d
    .prepare(
      `UPDATE booking_requests SET robot_status = 'failed', robot_updated_at = ?,
         robot_note = 'The robot stopped unexpectedly. Check HHR "Manage my bookings" before retrying so you do not book twice.'
       WHERE robot_status IN ('running','awaiting_payment','awaiting_otp')`,
    )
    .run(new Date().toISOString());
  if (Number(n.changes)) say(`Marked ${n.changes} interrupted request(s) as failed.`);
  d.close();
}

say(`Worker started. Watching ${DB_PATH}`);
for (;;) {
  let job = null;
  try {
    const d = db();
    // Claim the oldest queued request atomically.
    job = d
      .prepare(
        `UPDATE booking_requests SET robot_status = 'running', robot_note = 'Picked up by the robot.', robot_updated_at = ?
         WHERE id = (SELECT id FROM booking_requests WHERE robot_status = 'queued' AND status = 'new'
                       AND site IN (${ROBOT_SITES.map(() => "?").join(",")})
                     ORDER BY robot_updated_at LIMIT 1)
         RETURNING id, reference`,
      )
      .get(new Date().toISOString(), ...ROBOT_SITES);
    d.close();
  } catch (e) {
    say(`Queue check failed: ${e.message}`);
  }

  if (!job) {
    await sleep(3000);
    continue;
  }

  say(`Booking ${job.reference} (#${job.id})…`);
  const code = await new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(import.meta.dirname, "hhr-book.mjs"), String(job.id), "--auto"], {
      stdio: "inherit",
      env: process.env,
    });
    child.on("exit", (c) => resolve(c ?? 1));
    child.on("error", () => resolve(1));
  });
  say(`${job.reference} finished with exit code ${code}.`);
  // If the run died without reporting, don't leave it 'running'.
  try {
    const d = db();
    d.prepare(
      `UPDATE booking_requests SET pay_stage = 'unknown' WHERE id = ? AND pay_stage = 'pay_started' AND robot_status IN ('running','awaiting_payment','awaiting_otp')`,
    ).run(job.id);
    d.prepare(
      `UPDATE booking_requests SET robot_status = 'failed', robot_updated_at = ?, robot_note = 'The robot stopped unexpectedly. Check HHR "Manage my bookings" before retrying.'
       WHERE id = ? AND robot_status IN ('running','awaiting_payment','awaiting_otp')`,
    ).run(new Date().toISOString(), job.id);
    d.close();
  } catch {}
}
