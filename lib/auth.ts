import { createHash, createHmac, timingSafeEqual } from "node:crypto";

// Single-admin auth: one password from the environment, and a signed, expiring cookie.
export const SESSION_COOKIE = "admin_session";
export const SESSION_SECONDS = 8 * 3600;

export function adminConfigured(): boolean {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_SESSION_SECRET } = process.env;
  return Boolean(
    ADMIN_EMAIL &&
      ADMIN_PASSWORD &&
      ADMIN_PASSWORD.length >= 8 &&
      ADMIN_SESSION_SECRET &&
      ADMIN_SESSION_SECRET.length >= 16
  );
}

const sha256 = (v: string) => createHash("sha256").update(v).digest();

/**
 * Checks the email and the password in constant time (hashing first makes the buffers the same
 * length). Both are always compared, so timing doesn't reveal which one was wrong.
 */
export function checkCredentials(email: string, password: string): boolean {
  if (!adminConfigured()) return false;
  const normalise = (v: string) => v.trim().toLowerCase();
  const emailOk = timingSafeEqual(sha256(normalise(email)), sha256(normalise(process.env.ADMIN_EMAIL as string)));
  const passwordOk = timingSafeEqual(sha256(password), sha256(process.env.ADMIN_PASSWORD as string));
  return emailOk && passwordOk;
}

function sign(payload: string): string {
  return createHmac("sha256", process.env.ADMIN_SESSION_SECRET as string).update(payload).digest("base64url");
}

export function createSessionToken(): string {
  const expires = String(Date.now() + SESSION_SECONDS * 1000);
  return `${expires}.${sign(expires)}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token || !adminConfigured()) return false;
  const [expires, signature] = token.split(".");
  if (!expires || !signature) return false;
  const expected = Buffer.from(sign(expires));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false;
  return Number(expires) > Date.now();
}
