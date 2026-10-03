/** Fixed-window per-key limiter, per server instance. Fine for a single VPS process. */
export function createLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return function isLimited(key: string): boolean {
    const now = Date.now();
    const entry = hits.get(key);
    if (!entry || entry.resetAt < now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      if (hits.size > 5000) {
        for (const [k, v] of hits) if (v.resetAt < now) hits.delete(k);
      }
      return false;
    }
    entry.count += 1;
    return entry.count > limit;
  };
}

/**
 * Limits failed attempts only (for sign-in): after `limit` failures within the window the key is
 * blocked until the window ends, and a success clears the counter, so a legitimate user who signs
 * in successfully is never locked out by their own successful logins.
 */
export function createFailureLimiter(limit: number, windowMs: number) {
  const failures = new Map<string, { count: number; resetAt: number }>();

  return {
    isBlocked(key: string): boolean {
      const entry = failures.get(key);
      if (!entry) return false;
      if (entry.resetAt < Date.now()) {
        failures.delete(key);
        return false;
      }
      return entry.count >= limit;
    },
    recordFailure(key: string): void {
      const now = Date.now();
      const entry = failures.get(key);
      if (!entry || entry.resetAt < now) {
        failures.set(key, { count: 1, resetAt: now + windowMs });
        if (failures.size > 5000) {
          for (const [k, v] of failures) if (v.resetAt < now) failures.delete(k);
        }
      } else {
        entry.count += 1;
      }
    },
    reset(key: string): void {
      failures.delete(key);
    },
  };
}

/**
 * Client address as seen by the reverse proxy. nginx appends the connecting address to
 * X-Forwarded-For, so the LAST entry can't be spoofed by the client (the first can).
 */
export function ipFromHeaders(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (!forwarded) return "unknown";
  return forwarded.split(",").pop()?.trim() || "unknown";
}

export function clientIp(request: Request): string {
  return ipFromHeaders(request.headers);
}
