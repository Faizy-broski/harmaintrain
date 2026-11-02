/** How often the server re-checks Stripe for payments/refunds that no webhook told us about. */
const SWEEP_INTERVAL_MS = 10 * 60_000;
const FIRST_SWEEP_DELAY_MS = 30_000;

const timerState = globalThis as unknown as { __stripeSweepTimer?: ReturnType<typeof setInterval> };

/** Runs once per server start (see Next's instrumentation docs). Node runtime only — the sweep uses
 * node:sqlite and the Stripe SDK. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || timerState.__stripeSweepTimer) return;
  const { reconcilePayments } = await import("@/lib/stripe");
  const sweep = () => {
    reconcilePayments().catch((err) => console.error("[stripe] sweep failed:", err instanceof Error ? err.message : err));
  };
  setTimeout(sweep, FIRST_SWEEP_DELAY_MS).unref();
  timerState.__stripeSweepTimer = setInterval(sweep, SWEEP_INTERVAL_MS);
  timerState.__stripeSweepTimer.unref();
  console.log(`[stripe] payment sweep scheduled every ${SWEEP_INTERVAL_MS / 60_000} min`);
}
