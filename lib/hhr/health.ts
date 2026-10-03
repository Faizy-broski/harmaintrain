// Tracks whether our connection to HHR is working, based on real traffic. In memory, per process
// (fine for a single VPS). No imports on purpose, so it stays trivially testable.

export type HhrChannel = "timetable" | "fares";
export type HealthStatus = "unknown" | "ok" | "degraded" | "down";

interface ChannelState {
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  consecutiveFailures: number;
  lastErrorKind: string | null;
}

export interface ChannelHealth extends ChannelState {
  status: HealthStatus;
}

export interface HhrHealth {
  status: HealthStatus;
  timetable: ChannelHealth;
  fares: ChannelHealth;
}

/** This many failures in a row, with no success in between, counts as "down". */
export const DOWN_AFTER_FAILURES = 3;

const blank = (): ChannelState => ({
  lastSuccessAt: null,
  lastFailureAt: null,
  consecutiveFailures: 0,
  lastErrorKind: null,
});

const globalForHealth = globalThis as unknown as { __hhrHealth?: Record<HhrChannel, ChannelState> };

function state(): Record<HhrChannel, ChannelState> {
  return (globalForHealth.__hhrHealth ??= { timetable: blank(), fares: blank() });
}

/** HHR answered and we understood it (including "this train isn't listed"). */
export function recordHhrSuccess(channel: HhrChannel): void {
  const s = state()[channel];
  s.lastSuccessAt = new Date().toISOString();
  s.consecutiveFailures = 0;
}

/** HHR was unreachable, blocked us, or answered with a page we could not read. */
export function recordHhrFailure(channel: HhrChannel, errorKind: string): void {
  const s = state()[channel];
  s.lastFailureAt = new Date().toISOString();
  s.consecutiveFailures += 1;
  s.lastErrorKind = errorKind;
}

function statusOf(s: ChannelState): HealthStatus {
  if (s.consecutiveFailures >= DOWN_AFTER_FAILURES) return "down";
  if (s.consecutiveFailures >= 1) return "degraded";
  return s.lastSuccessAt ? "ok" : "unknown";
}

export function getHhrHealth(): HhrHealth {
  const { timetable, fares } = state();
  const t = { ...timetable, status: statusOf(timetable) };
  const f = { ...fares, status: statusOf(fares) };

  const all = [t.status, f.status];
  const overall: HealthStatus = all.includes("down")
    ? "down"
    : all.includes("degraded")
      ? "degraded"
      : all.includes("ok")
        ? "ok"
        : "unknown";
  return { status: overall, timetable: t, fares: f };
}
