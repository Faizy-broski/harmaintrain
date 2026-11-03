/** How long an unpaid booking holds its seats; payment must be completed within this window. Shared
 * by the server (seat counts, checkout, the expiry job) and the customer-facing copy. */
export const HOLD_MINUTES = 15;
