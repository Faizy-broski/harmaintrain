#!/usr/bin/env node
// Active probe of the whole HHR pipeline, through the running app (so it exercises the real code,
// from the machine it runs on). Use it:
//   - once on your VPS before going live:   npm run check:hhr
//   - on a schedule (cron) as an alert:     exits 1 on any failure, so `|| your-alert-command` works
//
//   node scripts/check-hhr.mjs [baseUrl]      (default http://localhost:3000, or $APP_URL)
//
// It picks a random near-future date and one of the first trains, so results are rarely served
// from cache and the probe really reaches HHR.

const BASE = (process.argv[2] || process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
const ROUTES = [
  ["MAK", "MAD"],
  ["MAK", "JED"],
  ["JED", "MAD"],
];

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const saudiDate = (offsetDays) =>
  new Date(Date.now() + offsetDays * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });

const failures = [];
const ok = (msg) => console.log(`  PASS  ${msg}`);
const fail = (msg) => {
  failures.push(msg);
  console.log(`  FAIL  ${msg}`);
};

async function call(path) {
  const started = Date.now();
  try {
    const res = await fetch(`${BASE}${path}`, { signal: AbortSignal.timeout(60_000) });
    const body = await res.json().catch(() => null);
    return { status: res.status, body, ms: Date.now() - started };
  } catch (err) {
    return { status: 0, body: null, ms: Date.now() - started, error: err instanceof Error ? err.message : String(err) };
  }
}

const [from, to] = pick(ROUTES);
const date = saudiDate(2 + Math.floor(Math.random() * 5));
console.log(`HHR pipeline check against ${BASE}: ${from} -> ${to} on ${date}`);

// 1. Timetable + seats
const tt = await call(`/api/timetable?from=${from}&to=${to}&date=${date}`);
let trains = [];
if (tt.status !== 200 || !Array.isArray(tt.body?.trains)) {
  fail(`timetable: HTTP ${tt.status} ${tt.error ?? tt.body?.error ?? ""} (${tt.ms} ms)`);
} else {
  trains = tt.body.trains;
  if (trains.length === 0) fail(`timetable: no trains returned for ${date} (${tt.ms} ms)`);
  else if (trains.some((t) => typeof t.seats?.economy !== "number" || typeof t.seats?.business !== "number"))
    fail("timetable: some trains have no seat count");
  else if (trains.some((t) => !/^\d{2}:\d{2}$/.test(t.departTime) || !/^\d{2}:\d{2}$/.test(t.arriveTime)))
    fail("timetable: unreadable times");
  else ok(`timetable: ${trains.length} trains with seat counts (${tt.ms} ms)`);
}

// 2. Fares for one train
if (trains.length > 0) {
  const train = pick(trains.slice(0, 6));
  const fares = await call(`/api/fares?from=${from}&to=${to}&date=${date}&train=${train.trainNumber}`);
  const tariffs = [...(fares.body?.business ?? []), ...(fares.body?.economy ?? [])];
  if (fares.status !== 200) {
    fail(`fares (train ${train.trainNumber}): HTTP ${fares.status} ${fares.error ?? fares.body?.error ?? ""} (${fares.ms} ms)`);
  } else if (tariffs.length === 0) {
    fail(`fares (train ${train.trainNumber}): HHR returned no tariffs at all`);
  } else if (tariffs.some((t) => !t.name || !(t.price > 0))) {
    fail(`fares (train ${train.trainNumber}): unreadable tariff`);
  } else {
    ok(`fares (train ${train.trainNumber}): ${tariffs.map((t) => `${t.name} ${t.price}`).join(", ")} (${fares.ms} ms)`);
  }
}

// 3. What the app itself thinks
const health = await call("/api/health");
if (health.status === 0) fail(`health: app unreachable (${health.error})`);
else if (health.body?.status === "down") fail(`health: app reports the HHR connection is DOWN`);
else ok(`health: ${health.body?.status}`);

console.log(failures.length === 0 ? "\nALL CHECKS PASSED" : `\n${failures.length} CHECK(S) FAILED`);
// Set the code and let Node exit on its own: process.exit() while fetch sockets close can crash on Windows.
process.exitCode = failures.length === 0 ? 0 : 1;
