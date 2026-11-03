/** How often the server re-checks Stripe for payments/refunds that no webhook told us about. */
const SWEEP_INTERVAL_MS = 10 * 60_000;
const FIRST_SWEEP_DELAY_MS = 30_000;
/** How often unpaid seat holds past HOLD_MINUTES are closed, so a hold ends within a minute of its time. */
const HOLD_CHECK_INTERVAL_MS = 60_000;

const timerState = globalThis as unknown as {
  __stripeSweepTimer?: ReturnType<typeof setInterval>;
  __holdTimer?: ReturnType<typeof setInterval>;
  __mailTimer?: ReturnType<typeof setInterval>;
};

/** Runs once per server start (see Next's instrumentation docs). Node runtime only — the sweep uses
 * node:sqlite and the Stripe SDK. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || timerState.__stripeSweepTimer) return;
  const { reconcilePayments, releaseExpiredHolds } = await import("@/lib/stripe");
  const { sendDueTicketEmails } = await import("@/lib/mail");
  const sweep = () => {
    reconcilePayments().catch((err) => console.error("[stripe] sweep failed:", err instanceof Error ? err.message : err));
  };
  setTimeout(sweep, FIRST_SWEEP_DELAY_MS).unref();
  timerState.__stripeSweepTimer = setInterval(sweep, SWEEP_INTERVAL_MS);
  timerState.__stripeSweepTimer.unref();
  console.log(`[stripe] payment sweep scheduled every ${SWEEP_INTERVAL_MS / 60_000} min`);

  const releaseHolds = () => {
    releaseExpiredHolds().catch((err) => console.error("[stripe] hold release failed:", err instanceof Error ? err.message : err));
  };
  timerState.__holdTimer = setInterval(releaseHolds, HOLD_CHECK_INTERVAL_MS);
  timerState.__holdTimer.unref();

  const mailTickets = () => {
    sendDueTicketEmails().catch((err) => console.error("[mail] ticket emails failed:", err instanceof Error ? err.message : err));
  };
  timerState.__mailTimer = setInterval(mailTickets, HOLD_CHECK_INTERVAL_MS);
  timerState.__mailTimer.unref();
}
