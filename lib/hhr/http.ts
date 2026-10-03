import https from "node:https";
import type { IncomingHttpHeaders } from "node:http";
import { HhrError } from "./types";

const HOST = "sar.hhr.sa";
const TIMEOUT_MS = 20_000;
const MAX_BODY_BYTES = 5_000_000;
const MAX_REDIRECTS = 6;
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

export interface HhrResponse {
  status: number;
  headers: IncomingHttpHeaders;
  body: string;
  /** Final URL after any redirects */
  url: string;
}

/**
 * A tiny browser-like session for sar.hhr.sa: keeps cookies and follows redirects.
 *
 * Uses node:https rather than fetch because sar.hhr.sa offers a weak (small) Diffie-Hellman key
 * exchange that Node's OpenSSL refuses (ERR_SSL_DH_KEY_TOO_SMALL). Excluding DHE suites lets the
 * handshake use RSA key exchange instead, without lowering the TLS security level.
 *
 * Only ever talks to sar.hhr.sa, including across redirects.
 */
export class HhrSession {
  private cookies = new Map<string, string>();

  get(url: string) {
    return this.request("GET", url);
  }

  post(url: string, form: Record<string, string>, headers: Record<string, string> = {}) {
    return this.request("POST", url, new URLSearchParams(form).toString(), headers);
  }

  private async request(
    method: "GET" | "POST",
    url: string,
    body?: string,
    headers: Record<string, string> = {}
  ): Promise<HhrResponse> {
    let current = url;
    let currentMethod = method;
    let currentBody = body;

    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const res = await this.once(currentMethod, current, currentBody, headers);
      const location = res.headers.location;
      if ([301, 302, 303, 307, 308].includes(res.status) && location) {
        current = new URL(location, current).toString();
        currentMethod = "GET";
        currentBody = undefined;
        continue;
      }
      return { ...res, url: current };
    }
    throw new HhrError("Too many redirects from HHR", "session");
  }

  private once(
    method: string,
    url: string,
    body: string | undefined,
    extraHeaders: Record<string, string>
  ): Promise<Omit<HhrResponse, "url">> {
    const target = new URL(url);
    if (target.protocol !== "https:" || target.hostname !== HOST) {
      return Promise.reject(new HhrError(`Refusing to contact ${target.hostname}`, "session"));
    }

    const headers: Record<string, string> = {
      "User-Agent": USER_AGENT,
      "Accept-Language": "en-US,en;q=0.9",
      ...extraHeaders,
    };
    if (this.cookies.size > 0) {
      headers.Cookie = [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
    }
    if (body !== undefined) {
      headers["Content-Type"] = "application/x-www-form-urlencoded; charset=UTF-8";
      headers["Content-Length"] = String(Buffer.byteLength(body));
    }

    return new Promise((resolve, reject) => {
      const req = https.request(
        target,
        { method, ciphers: "HIGH:!DHE:!kDHE:!aNULL", timeout: TIMEOUT_MS, headers },
        (res) => {
          for (const line of res.headers["set-cookie"] ?? []) {
            const [pair] = line.split(";");
            const eq = pair.indexOf("=");
            if (eq > 0) this.cookies.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
          }
          const chunks: Buffer[] = [];
          let size = 0;
          res.on("data", (chunk: Buffer) => {
            size += chunk.length;
            if (size > MAX_BODY_BYTES) {
              req.destroy(new Error("HHR response too large"));
              return;
            }
            chunks.push(chunk);
          });
          res.on("end", () =>
            resolve({
              status: res.statusCode ?? 0,
              headers: res.headers,
              body: Buffer.concat(chunks).toString("utf8"),
            })
          );
          res.on("error", reject);
        }
      );
      req.on("timeout", () => req.destroy(new Error("HHR request timed out")));
      req.on("error", reject);
      if (body !== undefined) req.write(body);
      req.end();
    });
  }
}
