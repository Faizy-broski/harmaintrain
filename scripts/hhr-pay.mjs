// Payment, bank-OTP and alert helpers for the HHR booking robot (scripts/hhr-book.mjs).
//
// SECURITY RULES this file follows — keep them when editing:
//  - Card data is read from a root-only file (HHR_CARD_FILE) at the moment of use, held in memory only,
//    and never written to the database, logs, Telegram, screenshots or the admin.
//  - OTPs are used once and erased. They arrive from the admin's phone (Telegram reply, or the box on the
//    booking page); the Telegram message with the code is deleted as soon as it has been read.
//  - Only messages from TELEGRAM_CHAT_ID are ever read. Anything else is ignored.
//  - pay_stage is written BEFORE Pay is pressed, so a crash can never lead to a second payment.
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------------------- Telegram
const tgBase = () => `${process.env.TELEGRAM_API_BASE ?? "https://api.telegram.org"}/bot${process.env.TELEGRAM_BOT_TOKEN}`;
export const telegramConfigured = () => Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);
const scrub = (m) => String(m).split(process.env.TELEGRAM_BOT_TOKEN || "\u0000").join("<token>");

async function tg(method, body = {}) {
  const res = await fetch(`${tgBase()}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  const json = await res.json().catch(() => ({}));
  if (!json.ok) throw new Error(`telegram ${method}: ${json.description ?? res.status}`);
  return json.result;
}

/** Sends an alert to the admin's phone. Never throws: an alert failing must not stop a booking. */
export async function notify(text) {
  console.log(`[notify] ${text}`);
  if (!telegramConfigured()) return null;
  try {
    return (await tg("sendMessage", { chat_id: process.env.TELEGRAM_CHAT_ID, text: text.slice(0, 3500), disable_web_page_preview: true })).message_id;
  } catch (e) {
    console.log(`(telegram alert failed: ${scrub(e.message)})`);
    return null;
  }
}

export const adminLink = (requestId) =>
  process.env.ADMIN_BASE_URL ? `${process.env.ADMIN_BASE_URL.replace(/\/$/, "")}/admin/requests/${requestId}` : "";

// ------------------------------------------------------------------------------------------- OTP
/** Pulls the code out of what the admin sent: just digits, or a whole pasted bank SMS. null if ambiguous. */
export function extractOtp(text) {
  const t = String(text ?? "").trim();
  const compact = t.replace(/[\s-]/g, "");
  if (/^\d{4,8}$/.test(compact)) return compact;
  const keyed = t.match(/(?:otp|code|password|passcode|pin|verification|رمز|كلمة)\D{0,25}?(\d{4,8})(?!\d)/i);
  if (keyed) return keyed[1];
  const numbers = [...t.matchAll(/(?<![\d.,/])(\d{4,8})(?![\d]|[.,/]\d)/g)].map((m) => m[1]);
  return numbers.length === 1 ? numbers[0] : null;
}

function withDb(dbPath, fn) {
  const d = new DatabaseSync(dbPath);
  try {
    d.exec("PRAGMA busy_timeout = 5000");
    return fn(d);
  } finally {
    d.close();
  }
}

/**
 * Asks the admin for a bank OTP and waits for it. Alerts Telegram (reply with the code or paste the whole
 * SMS) and also listens for the box on the booking's admin page. Resolves to one of:
 *   { code } | { resend: true } | { cancelled: true } | { timeout: true }
 */
export async function waitForOtp({ dbPath, requestId, reference, purpose, timeoutMs = 4 * 60_000, log = console.log }) {
  const now = new Date();
  const otpId = withDb(dbPath, (d) =>
    Number(
      d
        .prepare("INSERT INTO otp_requests (request_id, purpose, state, created_at, expires_at) VALUES (?, ?, 'waiting', ?, ?)")
        .run(requestId, purpose, now.toISOString(), new Date(now.getTime() + timeoutMs).toISOString()).lastInsertRowid,
    ),
  );
  const finish = (state) => withDb(dbPath, (d) => d.prepare("UPDATE otp_requests SET state = ?, code = NULL WHERE id = ?").run(state, otpId));

  const chat = process.env.TELEGRAM_CHAT_ID;
  let offset = 0;
  if (telegramConfigured()) {
    try {
      const old = await tg("getUpdates", { offset: -1, timeout: 0 });
      if (old.length) offset = old[old.length - 1].update_id + 1; // ignore anything sent before this prompt
    } catch (e) {
      log(`(could not read Telegram: ${scrub(e.message)})`);
    }
  }
  const where = purpose === "login" ? "HHR login" : "card payment";
  const link = adminLink(requestId);
  await notify(
    `🔐 Bank OTP needed — ${reference} (${where})\n` +
      `Reply here with the code (you can paste the whole SMS).\n` +
      `Send "resend" for a new code or "cancel" to stop.` +
      (link ? `\nOr enter it on the page: ${link}` : "") +
      `\nWaiting ${Math.max(1, Math.round(timeoutMs / 60_000))} min.`,
  );
  log(`Waiting for a bank OTP (${where}).`);

  const end = Date.now() + timeoutMs;
  let told = false;
  while (Date.now() < end) {
    const row = withDb(dbPath, (d) => d.prepare("SELECT state, code FROM otp_requests WHERE id = ?").get(otpId));
    if (row?.state === "submitted" && row.code) {
      finish("used");
      return { code: row.code };
    }
    if (telegramConfigured()) {
      let updates = [];
      try {
        updates = await tg("getUpdates", { offset, timeout: 0, allowed_updates: ["message"] });
      } catch (e) {
        log(`(could not read Telegram: ${scrub(e.message)})`);
      }
      for (const u of updates) {
        offset = u.update_id + 1;
        const m = u.message;
        if (!m || String(m.chat?.id) !== String(chat)) continue; // never act on anyone else
        const text = m.text ?? "";
        const word = text.trim().toLowerCase();
        if (word === "cancel") {
          finish("cancelled");
          await notify(`🛑 ${reference}: cancelled by you — the booking was stopped.`);
          return { cancelled: true };
        }
        if (word === "resend") {
          finish("cancelled");
          return { resend: true };
        }
        const code = extractOtp(text);
        if (code) {
          await tg("deleteMessage", { chat_id: chat, message_id: m.message_id }).catch(() => {}); // keep the code out of the chat history
          finish("used");
          await notify(`✅ Code received for ${reference}, entering it now.`);
          return { code };
        }
        if (/\d/.test(text) && !told) {
          told = true;
          await notify("I couldn't find one 4-8 digit code in that message. Send just the digits.");
        }
      }
    }
    await sleep(1500);
  }
  finish("expired");
  await notify(`⌛ ${reference}: no OTP received in time.`);
  return { timeout: true };
}

// --------------------------------------------------------------------------------------- the card
const luhn = (num) => {
  let sum = 0;
  let dbl = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let n = Number(num[i]);
    if (dbl) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    dbl = !dbl;
  }
  return sum % 10 === 0;
};

/** Reads the card from HHR_CARD_FILE ({number, expMonth, expYear, cvv, name}). Refuses unsafe or bad files. */
export function loadCard() {
  const file = process.env.HHR_CARD_FILE;
  if (!file) throw new Error("HHR_CARD_FILE is not set");
  if (process.platform !== "win32" && (fs.statSync(file).mode & 0o077) !== 0) {
    throw new Error("the card file must only be readable by its owner (chmod 600)");
  }
  const c = JSON.parse(fs.readFileSync(file, "utf8"));
  const number = String(c.number ?? "").replace(/\D/g, "");
  const month = String(c.expMonth ?? "").padStart(2, "0");
  let year = String(c.expYear ?? "");
  if (year.length === 2) year = `20${year}`;
  const cvv = String(c.cvv ?? "");
  if (!/^\d{13,19}$/.test(number) || !luhn(number)) throw new Error("the card number in the card file is not valid");
  if (!/^(0[1-9]|1[0-2])$/.test(month) || !/^\d{4}$/.test(year)) throw new Error("the card expiry in the card file is not valid");
  if (new Date(Number(year), Number(month), 1) <= new Date()) throw new Error("the card in the card file has expired");
  if (!/^\d{3,4}$/.test(cvv)) throw new Error("the card CVV in the card file is not valid");
  return { number, month, year, cvv, name: String(c.name ?? "").trim() };
}

// ------------------------------------------------------------------ finding things on HHR's pages
// HHR's card form has never been captured, so fields are found by what they say about themselves
// (autocomplete, name, id, placeholder, label) in every frame — which also covers a gateway iframe.
const FIELD_RULES = {
  number: { match: /cc-number|card ?-?number|cardnumber|\bpan\b|رقم البطاقة/, not: /cvv|cvc|csc|security/ },
  cvv: { match: /cc-csc|cvv|cvc|csc|security ?code|رمز الأمان|الرمز السري/, not: /^$/ },
  name: { match: /cc-name|card ?-?holder|name on card|holder name|اسم حامل/, not: /^$/ },
  expiry: { match: /cc-exp(?!-(?:month|year))|expir|exp\.? ?date|mm ?\/ ?yy|valid ?thru|تاريخ الانتهاء/, not: /month|year/ },
  month: { match: /cc-exp-month|exp.*month|month|شهر/, not: /^$/ },
  year: { match: /cc-exp-year|exp.*year|year|سنة/, not: /^$/ },
};

/** Runs in the page: returns the visible, enabled control for one kind of card field, or null. */
function locateInPage(kind, rules) {
  const re = (r) => new RegExp(r.source, r.flags);
  const rule = rules[kind];
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
  };
  const labelOf = (el) => {
    const byFor = el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`)?.innerText : "";
    const wrap = el.closest("label")?.innerText ?? "";
    const near = el.parentElement?.previousElementSibling?.innerText ?? "";
    return `${byFor} ${wrap} ${near}`;
  };
  const candidates = [...document.querySelectorAll("input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=submit]):not([type=button]), select")];
  for (const el of candidates) {
    if (!visible(el) || el.disabled || el.readOnly) continue;
    const text = [el.getAttribute("autocomplete"), el.name, el.id, el.placeholder, el.getAttribute("aria-label"), labelOf(el)].join(" ").toLowerCase();
    if (re(rule.match).test(text) && !re(rule.not).test(text)) {
      // a select is only right for month/year; text inputs are right for everything else
      if (el.tagName === "SELECT" && kind !== "month" && kind !== "year") continue;
      return el;
    }
  }
  return null;
}

// HHR's card form is Mastercard's hosted fields: the number, CVV, expiry month and expiry year are each
// their own iframe (".../role/number/inputField.do"), and every one of those pages carries stray copies
// of the other inputs. So where a frame names its role in its URL, that role — not the field names —
// decides what the frame is for.
const GATEWAY_ROLES = { number: "number", cvv: "securityCode", month: "expiryMonth", year: "expiryYear" };
const gatewayRoleOf = (frame) => /\/role\/(number|securityCode|expiryMonth|expiryYear)\/inputField/.exec(frame.url())?.[1] ?? null;

async function findGatewayControl(page, kind) {
  const role = GATEWAY_ROLES[kind];
  if (!role) return null;
  for (const frame of page.frames()) {
    if (gatewayRoleOf(frame) !== role) continue;
    const el = await frame.$(`input#${role}`).catch(() => null);
    if (!el) continue;
    const ok = await el.evaluate((e) => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && !e.disabled && !e.readOnly;
    });
    if (ok) return { frame, el, kind };
    await el.dispose().catch(() => {});
  }
  return null;
}

async function findControl(page, kind) {
  const viaGateway = await findGatewayControl(page, kind);
  if (viaGateway) return viaGateway;
  const rules = Object.fromEntries(Object.entries(FIELD_RULES).map(([k, v]) => [k, { match: { source: v.match.source, flags: v.match.flags }, not: { source: v.not.source, flags: v.not.flags } }]));
  for (const frame of page.frames()) {
    // A gateway frame is only ever used for its own role (handled above), never for a stray copy.
    if (GATEWAY_ROLES[kind] && gatewayRoleOf(frame)) continue;
    if (!GATEWAY_ROLES[kind] && gatewayRoleOf(frame)) continue;
    const handle = await frame.evaluateHandle(locateInPage, kind, rules).catch(() => null);
    const el = handle?.asElement();
    if (el) return { frame, el, kind };
    await handle?.dispose().catch(() => {});
  }
  return null;
}

async function allText(page) {
  const parts = await Promise.all(page.frames().map((f) => f.evaluate(() => document.body?.innerText ?? "").catch(() => "")));
  return parts.join(" ").replace(/\s+/g, " ");
}

const PAY_BUTTON = /^(pay(?: now)?(?:\s*\S{0,3}\s*[\d,]+(?:\.\d{2})?)?|confirm( and pay| payment)?|submit payment|complete (payment|purchase)|ادفع|دفع|تأكيد الدفع)$/i;
const NOT_PAY = /cancel|back|resend|إلغاء|رجوع/i;

async function findButton(page, textRe, notRe = NOT_PAY) {
  const found = [];
  for (const frame of page.frames()) {
    const handles = await frame
      .evaluateHandle(
        (src, flags, notSrc) => {
          const re = new RegExp(src, flags);
          const not = new RegExp(notSrc, "i");
          const vis = (el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
          };
          return [...document.querySelectorAll("button, input[type=submit], input[type=button], a[role=button], a.btn, a")].filter((el) => {
            const label = (el.innerText || el.value || el.getAttribute("aria-label") || "").trim();
            return vis(el) && !el.disabled && re.test(label) && !not.test(label);
          });
        },
        textRe.source,
        textRe.flags,
        notRe.source,
      )
      .catch(() => null);
    if (!handles) continue;
    const props = await handles.getProperties();
    for (const p of props.values()) {
      const el = p.asElement();
      if (el) found.push({ frame, el });
    }
  }
  return found;
}

/** Looks at the payment page WITHOUT typing anything: which card fields and Pay button can the robot find? */
export async function inspectPaymentForm(page) {
  const found = [];
  const missing = [];
  const kinds = ["number", "cvv", "name"];
  for (const k of kinds) ((await findControl(page, k)) ? found : missing).push(k);
  const hasExpiry = Boolean(await findControl(page, "expiry"));
  const hasSplit = Boolean(await findControl(page, "month")) && Boolean(await findControl(page, "year"));
  if (hasExpiry) found.push("expiry");
  else if (hasSplit) found.push("expiry(month+year)");
  else missing.push("expiry");
  const pay = await findButton(page, PAY_BUTTON);
  if (pay.length === 1) found.push("pay button");
  else missing.push(pay.length === 0 ? "pay button" : `pay button (${pay.length} candidates)`);
  // "name on card" is optional on many gateways
  const required = missing.filter((m) => m !== "name");
  return { ok: required.length === 0, found, missing, summary: `found: ${found.join(", ") || "nothing"}; missing: ${missing.join(", ") || "nothing"}` };
}

/**
 * What the payment page is made of — frames, input fields (type/name/id/placeholder only, never what
 * is typed in them) and button labels — so a card form that isn't recognised can be diagnosed.
 * Contains no personal data and no card data.
 */
export async function describePaymentPage(page) {
  const out = [];
  for (const frame of page.frames()) {
    let url = frame.url();
    try {
      const u = new URL(url);
      url = u.origin + u.pathname;
    } catch {}
    const info = await frame
      .evaluate(() => {
        const visible = (el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        };
        const attr = (el, ...names) => Object.fromEntries(names.map((n) => [n, el.getAttribute(n)]).filter(([, v]) => v));
        return {
          inputs: [...document.querySelectorAll("input,select,textarea")]
            .filter((e) => e.type !== "hidden")
            .map((e) => ({ tag: e.tagName.toLowerCase(), visible: visible(e), ...attr(e, "type", "name", "id", "placeholder", "autocomplete", "maxlength", "aria-label") }))
            .slice(0, 40),
          buttons: [...document.querySelectorAll("button,a.btn,input[type=submit],input[type=button],[role=button]")]
            .filter(visible)
            .map((e) => (e.innerText || e.value || e.getAttribute("aria-label") || "").trim().slice(0, 40))
            .filter(Boolean)
            .slice(0, 30),
          iframes: [...document.querySelectorAll("iframe")].map((e) => e.getAttribute("src") ?? "").slice(0, 10),
        };
      })
      .catch((e) => ({ error: String(e?.message ?? e).slice(0, 120) }));
    out.push({ frame: url, ...info });
  }
  return out;
}

/**
 * What the page looks like while the robot waits for the bank: for each frame its address, its
 * visible text with EVERY digit masked as "#" (so no card, code or amount survives), and its input
 * fields (type/name/id/placeholder only). For working out why an OTP or confirmation wasn't recognised.
 */
export async function describeWaitingPage(page) {
  const out = [];
  for (const frame of page.frames()) {
    let url = frame.url();
    try {
      const u = new URL(url);
      url = u.origin + u.pathname;
    } catch {}
    const info = await frame
      .evaluate(() => {
        const visible = (el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        };
        return {
          messages: [...document.querySelectorAll('.ui-messages, .ui-growl, .ui-message, [role=alert], [class*="error"], [class*="alert"], [class*="message"]')]
            .filter(visible)
            .map((e) => (e.innerText || "").replace(/\d/g, "#").replace(/\s+/g, " ").trim().slice(0, 200))
            .filter(Boolean)
            .slice(0, 8),
          text: (document.body?.innerText ?? "").replace(/\d/g, "#").replace(/\s+/g, " ").trim().slice(0, 700),
          inputs: [...document.querySelectorAll("input,select,textarea")]
            .filter((e) => e.type !== "hidden" && visible(e))
            .map((e) => ({ type: e.type, name: e.name || undefined, id: e.id || undefined, placeholder: e.placeholder || undefined, autocomplete: e.getAttribute("autocomplete") || undefined }))
            .slice(0, 20),
          buttons: [...document.querySelectorAll("button,input[type=submit],input[type=button],a[role=button]")]
            .filter(visible)
            .map((e) => (e.innerText || e.value || "").replace(/\d/g, "#").trim().slice(0, 40))
            .filter(Boolean)
            .slice(0, 20),
        };
      })
      .catch((e) => ({ error: String(e?.message ?? e).slice(0, 120) }));
    if (info.text || info.messages?.length || info.inputs?.length || info.buttons?.length || info.error) out.push({ frame: url, ...info });
  }
  return out;
}

/** The total HHR shows on the payment page, if it can be read. */
export async function readPaymentTotal(page) {
  const text = await allText(page);
  const m = text.match(/(?:total|amount|grand total|المجموع|الإجمالي)[^\d]{0,25}([\d,]+\.\d{2})/i) ?? text.match(/(?:SAR|SR|ر\.س)\s*([\d,]+\.\d{2})/i);
  return m ? Number(m[1].replace(/,/g, "")) : null;
}

const digitsOf = (s) => String(s ?? "").replace(/\D/g, "");

async function setControl(page, kind, value, { digits = false } = {}) {
  const c = await findControl(page, kind);
  if (!c) return `${kind} field not found`;
  const isSelect = await c.el.evaluate((e) => e.tagName === "SELECT");
  if (isSelect) {
    const ok = await c.el.evaluate((sel, want) => {
      const opt = [...sel.options].find((o) => [o.value, o.text].some((t) => t.trim() === want || t.trim() === want.replace(/^0/, "") || t.trim().endsWith(want)));
      if (!opt) return false;
      sel.value = opt.value;
      sel.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    }, value);
    return ok ? null : `${kind} option not found`;
  }
  if (kind === "year") {
    // The gateway's year box is "yy" (2 characters); other forms take all four digits.
    const max = await c.el.evaluate((e) => e.maxLength);
    if (max > 0 && max <= 2) value = String(value).slice(-2);
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    await c.el.click({ clickCount: 3 }).catch(() => {});
    await c.frame.page().keyboard.press("Backspace").catch(() => {});
    await c.el.type(value, { delay: 70 });
    await sleep(150);
    const got = await c.el.evaluate((e) => e.value);
    if (digits ? digitsOf(got) === digitsOf(value) : got.trim() === value) return null;
  }
  return `${kind} field would not accept the value`;
}

/** Types the card into the form and checks every field read back right. Returns null, or a problem. */
async function fillCard(page, card) {
  let p = await setControl(page, "number", card.number, { digits: true });
  if (p) return p;
  if (await findControl(page, "expiry")) {
    // "MM/YY" vs "MM/YYYY": try the short one, then the long one if the field rejects it.
    p = await setControl(page, "expiry", `${card.month}${card.year.slice(2)}`, { digits: true });
    if (p) p = await setControl(page, "expiry", `${card.month}${card.year}`, { digits: true });
  } else {
    p = (await setControl(page, "month", card.month)) ?? (await setControl(page, "year", card.year));
  }
  if (p) return p;
  p = await setControl(page, "cvv", card.cvv, { digits: true });
  if (p) return p;
  if (card.name && (await findControl(page, "name"))) {
    p = await setControl(page, "name", card.name);
    if (p) return p;
  }
  return null;
}

// ------------------------------------------------------------------------ paying and the OTP step
const CONFIRM_RE = /booking (has been )?(confirmed|completed)|thank you|ticket number|booking number|reservation number/i;
const FAIL_RE =
  /declined|insufficient funds|do not honou?r|not approved|transaction (?:has )?(?:failed|been (?:declined|rejected))|payment (?:has )?(?:failed|been (?:declined|rejected)|unsuccessful)|authentication (?:has )?failed|card (?:is )?(?:expired|blocked|restricted)|فشلت|مرفوض/i;
const WRONG_OTP_RE = /(?:incorrect|invalid|wrong|expired|failed).{0,30}(?:otp|code|password)|(?:otp|code|password).{0,30}(?:incorrect|invalid|wrong|expired)/i;
const OTP_PAGE_RE = /\b(otp|one[- ]time|verification code|security code|authenticat\w*|3-?d ?secure|passcode)\b|رمز التحقق|كلمة المرور لمرة|رمز/i;
const OTP_SUBMIT = /^(submit|confirm|verify|continue|ok|send|validate|pay|تأكيد|إرسال|متابعة|تحقق)$/i;
const OTP_RESEND = /resend|send (it )?again|إعادة إرسال/i;

/** Runs in the page: the OTP input, if this frame shows an OTP prompt. */
function locateOtpInPage(otpPageSrc) {
  const text = document.body?.innerText ?? "";
  if (!new RegExp(otpPageSrc, "i").test(text)) return null;
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
  };
  const inputs = [...document.querySelectorAll("input")].filter((i) => vis(i) && !i.disabled && !i.readOnly && ["text", "tel", "number", "password", ""].includes(i.type));
  const cardish = /cc-number|card ?-?number|cvv|cvc|cc-exp|holder|expir/i;
  const score = (i) => {
    const t = [i.autocomplete, i.name, i.id, i.placeholder, i.getAttribute("aria-label")].join(" ");
    if (cardish.test(t)) return -1;
    let s = 0;
    if (i.autocomplete === "one-time-code") s += 5;
    if (/otp|code|pin|pass|رمز/i.test(t)) s += 3;
    if (i.maxLength >= 4 && i.maxLength <= 8) s += 2;
    if (i.maxLength > 10) s -= 2;
    return s;
  };
  const best = inputs.map((i) => [score(i), i]).filter(([s]) => s >= 2).sort((a, b) => b[0] - a[0])[0];
  return best ? best[1] : null;
}

async function findOtpField(page) {
  for (const frame of page.frames()) {
    const handle = await frame.evaluateHandle(locateOtpInPage, OTP_PAGE_RE.source).catch(() => null);
    const el = handle?.asElement();
    if (el) return { frame, el };
    await handle?.dispose().catch(() => {});
  }
  return null;
}

/**
 * Enters the card, presses Pay, and sees the payment through the bank's OTP step.
 * `ctx`: { page, dbPath, requestId, reference, log, setRobot(status, note), markStage(stage), sensitive() }.
 * Returns { state, text?, note } where state is one of:
 *   confirmed | form (nothing typed or paid) | declined | cancelled | otp_failed | otp_timeout | unknown.
 * `form` means nothing was paid; every state after Pay is pressed has already been recorded via markStage.
 */
export async function payWithCard(ctx, card) {
  const { page, log } = ctx;
  const baseline = await allText(page);
  ctx.sensitive(); // from here on no screenshots: the page will hold card digits

  const problem = await fillCard(page, card);
  if (problem) return { state: "form", note: `card form not filled: ${problem}` };
  log("Card details entered and read back OK.");

  // The gateway's fields validate in the background after the last keystroke, and a click that lands
  // before that finishes is ignored (a live run showed Pay doing nothing when pressed 0.05 s after the
  // last digit). Leave the last field the way a person would, then give the form time to settle.
  await page.keyboard.press("Tab").catch(() => {});
  await sleep(2500);

  const pay = await findButton(page, PAY_BUTTON);
  if (pay.length !== 1) return { state: "form", note: `expected exactly one Pay button, found ${pay.length}` };

  // What happens after the click, recorded without any page content: request addresses and status codes,
  // any new window the page opens, and page errors with all digits masked.
  const trace = { network: [], newWindows: [], pageErrors: [], snapshots: [] };
  const short = (u) => {
    try {
      const x = new URL(u);
      return x.origin + x.pathname;
    } catch {
      return String(u).slice(0, 80);
    }
  };
  page.on("response", (res) => {
    const kind = res.request().resourceType();
    if (["xhr", "fetch", "document"].includes(kind) && trace.network.length < 60) trace.network.push(`${res.request().method()} ${short(res.url())} -> ${res.status()}`);
  });
  page.browser().on("targetcreated", (t) => {
    if (trace.newWindows.length < 10) trace.newWindows.push(`${t.type()} ${short(t.url())}`);
  });
  page.on("console", (m) => {
    if (m.type() === "error" && trace.pageErrors.length < 15) trace.pageErrors.push(m.text().replace(/\d/g, "#").slice(0, 160));
  });

  ctx.markStage("pay_started"); // BEFORE the click: from now on a crash must not lead to a second payment
  await pay[0].el.hover().catch(() => {});
  await sleep(400);
  await pay[0].el.click();
  log("Pay pressed.");

  // How long to wait with nothing recognisable on screen (no OTP prompt, no result). Any time spent
  // waiting for YOU to supply an OTP does not count: the clock restarts once the bank has been answered.
  const QUIET_MS = ctx.payTimeoutMs ?? 3 * 60_000;
  let deadline = Date.now() + QUIET_MS;
  let otps = 0;
  let resends = 0;
  let quietUntil = 0;
  let dumps = 0;
  let nextDump = Date.now() + 45_000;
  // Quick looks right after the click: an error message ("declined", "try again") can vanish in seconds.
  const clickedAt = Date.now();
  const snapAt = [3000, 10000];
  while (Date.now() < deadline) {
    if (snapAt.length && Date.now() - clickedAt >= snapAt[0]) {
      const afterMs = snapAt.shift();
      trace.snapshots.push({ afterMs, frames: await describeWaitingPage(page).catch((e) => [{ error: String(e?.message ?? e) }]) });
    }
    const otp = await findOtpField(page);
    if (otp && Date.now() >= quietUntil) {
      if (otps >= 3) return { state: "otp_failed", note: "the bank rejected the OTP three times" };
      ctx.setRobot("awaiting_otp", "Bank OTP needed — reply in Telegram or enter it on this page.");
      const r = await waitForOtp({ dbPath: ctx.dbPath, requestId: ctx.requestId, reference: ctx.reference, purpose: "payment", timeoutMs: ctx.otpTimeoutMs, log });
      if (r.cancelled) return { state: "cancelled", note: "you cancelled at the OTP step" };
      if (r.timeout) return { state: "otp_timeout", note: "no OTP arrived in time" };
      if (r.resend) {
        if (++resends > 3) return { state: "otp_timeout", note: "too many OTP resends" };
        const link = await findButton(page, OTP_RESEND, /cancel|back|إلغاء|رجوع/i);
        if (link[0]) await link[0].el.click();
        await notify(`📨 ${ctx.reference}: asked the bank for a new code (${resends}/3).`);
        deadline = Date.now() + QUIET_MS;
        continue;
      }
      ctx.setRobot("running", "Entering the bank OTP.");
      deadline = Date.now() + QUIET_MS;
      otps += 1;
      await otp.el.click({ clickCount: 3 }).catch(() => {});
      await otp.el.type(r.code, { delay: 90 });
      const submit = (await findButton(page, OTP_SUBMIT))[0];
      if (submit) await submit.el.click();
      else await page.keyboard.press("Enter");
      // give the bank a moment to answer; a rejected code leaves the prompt up with an error
      const settle = Date.now() + 25_000;
      while (Date.now() < settle) {
        await sleep(1000);
        const t = await allText(page);
        if (CONFIRM_RE.test(t) || (FAIL_RE.test(t) && !FAIL_RE.test(baseline)) || !(await findOtpField(page))) break;
        if (WRONG_OTP_RE.test(t)) {
          await notify(`⚠️ ${ctx.reference}: that code didn't work (attempt ${otps} of 3). Send the next code when it arrives.`);
          break;
        }
      }
      quietUntil = Date.now() + 3000;
      deadline = Date.now() + QUIET_MS;
      continue;
    }
    const text = await allText(page);
    if (CONFIRM_RE.test(text) && !/Card number/i.test(text)) return { state: "confirmed", text };
    if (FAIL_RE.test(text) && !FAIL_RE.test(baseline)) {
      const snippet = text.match(FAIL_RE)?.[0] ?? "payment failed";
      return { state: "declined", note: snippet };
    }
    // Nothing recognisable for a while: leave a (digit-masked, screenshot-free) description of the page
    // so we can see what the bank / HHR actually showed.
    if (ctx.saveDiagnostic && dumps < 2 && Date.now() >= nextDump) {
      dumps += 1;
      nextDump = Date.now() + 120_000;
      ctx.saveDiagnostic({ ...trace, frames: await describeWaitingPage(page).catch((e) => [{ error: String(e?.message ?? e) }]) }, dumps);
    }
    await sleep(1000);
  }
  return { state: "unknown", note: "no result from HHR before the timeout" };
}
