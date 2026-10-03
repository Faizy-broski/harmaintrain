// HHR booking-flow recorder (RECON ONLY — never pays).
//
// Opens a visible Edge/Chrome window, logs into your HHR account, then RECORDS every page you
// navigate to (URL, form fields, buttons, seat/price text, screenshot). You drive the booking by hand
// up to — but NOT including — the final Pay click. Press Ctrl+C in the terminal when done.
//
// Usage (PowerShell):
//   npm i -D puppeteer-core            # once
//   $env:HHR_EMAIL="you@example.com"; $env:HHR_PASSWORD="..."
//   node scripts/hhr-recon.mjs
//
// Output: scripts/recon-out/  (gitignored) — send me steps.json + the screenshots.
// Typed values are NEVER recorded (only field names/types); password is read from env only.
import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";

const EMAIL = process.env.HHR_EMAIL;
const PASSWORD = process.env.HHR_PASSWORD;
const BROWSER =
  process.env.BROWSER_PATH ||
  [
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  ].find((p) => fs.existsSync(p));
if (!EMAIL || !PASSWORD) throw new Error("Set HHR_EMAIL and HHR_PASSWORD env vars first.");
if (!BROWSER) throw new Error("No Edge/Chrome found; set BROWSER_PATH.");

const OUT = path.join(import.meta.dirname, "recon-out");
fs.mkdirSync(OUT, { recursive: true });
const steps = [];
let n = 0;

const browser = await puppeteer.launch({
  executablePath: BROWSER,
  headless: false,
  defaultViewport: null,
  args: ["--start-maximized"],
  userDataDir: path.join(OUT, "profile"), // keeps you logged in between runs
});
const page = (await browser.pages())[0] ?? (await browser.newPage());

async function snapshot(label) {
  try {
    await new Promise((r) => setTimeout(r, 1500));
    const info = await page.evaluate(() => ({
      url: location.href,
      title: document.title,
      fields: [...document.querySelectorAll("input,select,textarea")].map((e) => ({
        tag: e.tagName, type: e.type, name: e.name, id: e.id,
        label: (e.labels?.[0]?.innerText || e.getAttribute("aria-label") || e.placeholder || "").trim().slice(0, 60),
        required: e.required, options: e.tagName === "SELECT" ? [...e.options].slice(0, 8).map((o) => o.text) : undefined,
      })),
      buttons: [...document.querySelectorAll("button,a.btn,input[type=submit],[role=button]")]
        .map((e) => ({ text: (e.innerText || e.value || "").trim().slice(0, 50), id: e.id, cls: String(e.className).slice(0, 60) }))
        .filter((b) => b.text),
      captcha: !!document.querySelector("iframe[src*=recaptcha],.g-recaptcha,iframe[src*=hcaptcha]"),
      textSample: document.body.innerText.replace(/\s+/g, " ").slice(0, 1500),
    }));
    n += 1;
    const shot = `${String(n).padStart(2, "0")}-${label}.png`;
    await page.screenshot({ path: path.join(OUT, shot), fullPage: true });
    steps.push({ n, shot, ...info });
    fs.writeFileSync(path.join(OUT, "steps.json"), JSON.stringify(steps, null, 2));
    console.log(`[${n}] ${info.url}  fields=${info.fields.length} captcha=${info.captcha}`);
  } catch (e) {
    console.log("snapshot skipped:", e.message);
  }
}

// Record every main-frame navigation the user makes.
let last = "";
page.on("framenavigated", async (f) => {
  if (f !== page.mainFrame() || f.url() === last) return;
  last = f.url();
  await snapshot("nav");
});

await page.goto("https://sar.hhr.sa/c/portal/login", { waitUntil: "networkidle2", timeout: 60000 });
await snapshot("login-page");

// Fill the login form; you press the login button and solve any CAPTCHA yourself.
try {
  await page.type('input[type="email"], input[name*="login" i], input[id*="login" i]', EMAIL, { delay: 30 });
  await page.type('input[type="password"]', PASSWORD, { delay: 30 });
  console.log("Credentials typed. Solve any CAPTCHA and click Log in yourself.");
} catch {
  console.log("Could not auto-fill the login form — log in manually.");
}

console.log(
  "\nNow browse: timetable -> pick a train -> Booking -> traveler details -> seat step -> payment page.\n" +
    "STOP before the final Pay button. Each page is recorded automatically.\n" +
    "Press Ctrl+C here when finished.\n",
);
process.on("SIGINT", async () => {
  await snapshot("final");
  await browser.close();
  process.exit(0);
});
await new Promise(() => {});
