import { STATIONS } from "@/lib/hhr/stationNames";
import { BRAND, TAGLINE, DISCLAIMER_SHORT } from "@/lib/brand";
import { legTotal, type FareTraveler } from "@/lib/hhr/pricing";
import { HOLD_MINUTES } from "@/lib/hold";
import type { EmailKind, RequestRow, TravelerRow } from "@/lib/db";
import type { Site, SiteMail } from "@/lib/site";

export type Lang = "en" | "ar";

export interface TripEmailData {
  /** Both legs of a round trip, outbound first. */
  rows: RequestRow[];
  travelers: Map<number, TravelerRow[]>;
  /** The reference the customer was given (trip group, or the single request's reference). */
  reference: string;
  site: Site;
  /** The site's domain, e.g. sarhhr.com. */
  siteLabel: string;
  siteName: string;
  theme: SiteMail["theme"];
  /** Base URL of the site the booking came from, e.g. https://sarhhr.com (no trailing slash). */
  origin: string;
  lang: Lang;
}

export interface Rendered {
  subject: string;
  html: string;
  text: string;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const stationName = (code: string, lang: Lang) => {
  const s = STATIONS.find((x) => x.code === code);
  if (!s) return code;
  return lang === "ar" ? s.nameAr : s.nameEn.replace(/\s*\(.*\)\s*$/, "");
};

const dmy = (iso: string) => iso.split("-").reverse().join("/");
const sar = (n: number) => `SAR ${n.toFixed(2)}`;
const FONT = "'Segoe UI',Tahoma,Arial,Helvetica,sans-serif";

function legAmount(r: RequestRow, travelers: Map<number, TravelerRow[]>): number {
  if (r.tariff_price === null) return 0;
  const list: FareTraveler[] = (travelers.get(r.id) ?? []).map((t) => ({ kind: t.kind, prm: Boolean(t.prm) }));
  return legTotal({ tariffPrice: r.tariff_price, travelClass: r.travel_class }, list);
}

const legTitle = (r: RequestRow, lang: Lang) =>
  r.leg === "outbound" ? (lang === "ar" ? "رحلة الذهاب" : "Outbound journey") : r.leg === "return" ? (lang === "ar" ? "رحلة العودة" : "Return journey") : lang === "ar" ? "تفاصيل الرحلة" : "Your journey";

const classLabel = (r: RequestRow, lang: Lang) =>
  r.travel_class === "business" ? (lang === "ar" ? "درجة رجال الأعمال" : "Business class") : lang === "ar" ? "الدرجة الاقتصادية" : "Economy class";

const kindLabel = (k: string, lang: Lang) =>
  k === "adult" ? (lang === "ar" ? "بالغ" : "Adult") : k === "child" ? (lang === "ar" ? "طفل" : "Child") : lang === "ar" ? "رضيع" : "Infant";

/** Total the customer is charged for the trip, from the same fare function the site and Stripe use. */
export function tripTotal(rows: RequestRow[], travelers: Map<number, TravelerRow[]>): number {
  return rows.reduce((sum, r) => sum + legAmount(r, travelers), 0);
}

function legBlock(r: RequestRow, d: TripEmailData): { html: string; text: string } {
  const { lang, theme } = d;
  const from = stationName(r.from_station, lang);
  const to = stationName(r.to_station, lang);
  const people = (d.travelers.get(r.id) ?? []).map((t) => `${[t.first_name, t.middle_name, t.family_name].filter(Boolean).join(" ")} · ${kindLabel(t.kind, lang)}`);
  const trainLabel = lang === "ar" ? "قطار" : "Train";
  const travellersLabel = lang === "ar" ? "المسافرون" : "Travellers";
  const html = `<tr><td style="padding:0 0 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e8e2d2;border-radius:12px;background:#ffffff">
<tr><td style="padding:12px 18px;background:${theme.tint};border-radius:12px 12px 0 0;font-size:12px;font-weight:700;letter-spacing:.4px;color:${theme.accent}">${esc(legTitle(r, lang).toUpperCase())} &nbsp;·&nbsp; <span dir="ltr">${esc(r.reference)}</span></td></tr>
<tr><td style="padding:16px 18px 6px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td width="38%" style="vertical-align:top"><div style="font-size:26px;font-weight:700;color:#1b1b1b;line-height:1" dir="ltr">${esc(r.depart_time)}</div><div style="margin-top:6px;font-size:14px;color:#444">${esc(from)}</div></td>
<td width="24%" align="center" style="vertical-align:middle;color:${theme.accent};font-size:20px">${lang === "ar" ? "&#8592;" : "&#8594;"}<div style="font-size:11px;color:#888;margin-top:2px">${esc(trainLabel)} ${esc(r.train_number)}</div></td>
<td width="38%" style="vertical-align:top;text-align:${lang === "ar" ? "left" : "right"}"><div style="font-size:26px;font-weight:700;color:#1b1b1b;line-height:1" dir="ltr">${esc(r.arrive_time)}</div><div style="margin-top:6px;font-size:14px;color:#444">${esc(to)}</div></td>
</tr></table></td></tr>
<tr><td style="padding:8px 18px 14px;font-size:13px;color:#555">${esc(dmy(r.travel_date))} &nbsp;·&nbsp; ${esc(classLabel(r, lang))}</td></tr>
${
  people.length
    ? `<tr><td style="padding:0 18px 16px"><div style="border-top:1px dashed #e0d9c5;padding-top:10px;font-size:12px;color:#888;letter-spacing:.3px">${esc(travellersLabel.toUpperCase())}</div><div style="margin-top:4px;font-size:14px;color:#222;line-height:1.7">${people.map(esc).join("<br>")}</div></td></tr>`
    : ""
}
</table></td></tr>`;
  const text = [
    `${legTitle(r, lang)} (${r.reference})`,
    `${from} -> ${to}`,
    `${dmy(r.travel_date)}  ${r.depart_time} -> ${r.arrive_time}, ${trainLabel} ${r.train_number}, ${classLabel(r, lang)}`,
    ...people,
  ].join("\n");
  return { html, text };
}

export function renderEmail(kind: EmailKind, d: TripEmailData, mailAddress: string): Rendered {
  const ar = d.lang === "ar";
  const { theme } = d;
  const dir = ar ? "rtl" : "ltr";
  const align = ar ? "right" : "left";
  const blocks = d.rows.map((r) => legBlock(r, d));
  const total = tripTotal(d.rows, d.travelers);
  const paid = d.rows[0].amount_charged_sar ?? total;
  const payLink = `${d.origin}/payment/retry?ref=${encodeURIComponent(d.reference)}&lang=${d.lang}`;

  let subject: string;
  let badge: string;
  let badgeColor: string;
  let heading: string;
  let intro: string;
  let summaryHtml = "";
  let summaryText = "";
  let ctaHtml = "";

  if (kind === "received") {
    subject = ar ? `استلمنا طلب حجزك ${d.reference}` : `We received your booking request ${d.reference}`;
    badge = ar ? `المقعد محجوز لمدة ${HOLD_MINUTES} دقيقة` : `Seat held for ${HOLD_MINUTES} minutes`;
    badgeColor = "#b45309";
    heading = ar ? "تم استلام طلب حجزك" : "We've received your booking request";
    intro = ar
      ? `شكراً لاختيارك ${d.siteName}. لقد حجزنا مقعدك مؤقتاً — يرجى إكمال الدفع خلال ${HOLD_MINUTES} دقيقة، وإلا سيُلغى الحجز تلقائياً ليتاح المقعد لغيرك.`
      : `Thank you for choosing ${d.siteName}. We're holding your seat — please complete payment within ${HOLD_MINUTES} minutes, otherwise the booking is released automatically.`;
    summaryHtml = row(ar ? "الإجمالي المستحق" : "Total to pay", sar(total), theme, true);
    summaryText = `${ar ? "الإجمالي المستحق" : "Total to pay"}: ${sar(total)}\n${ar ? "إكمال الدفع" : "Complete payment"}: ${payLink}`;
    ctaHtml = `<tr><td align="center" style="padding:6px 0 22px"><a href="${esc(payLink)}" style="display:inline-block;background:${theme.accent};color:#ffffff;text-decoration:none;padding:14px 38px;border-radius:10px;font-weight:700;font-size:15px">${ar ? "إكمال الدفع الآن" : "Complete payment"}</a></td></tr>`;
  } else if (kind === "reminder") {
    const first = d.rows[0];
    const last = d.rows[d.rows.length - 1];
    const qs = new URLSearchParams({
      from: first.from_station, to: first.to_station, date: first.travel_date,
      adults: String(first.adults), children: String(first.children), infants: String(first.infants), lang: d.lang,
    });
    if (d.rows.length === 2) {
      qs.set("tripType", "round-trip");
      qs.set("returnDate", last.travel_date);
    }
    const resumeLink = `${d.origin}/results?${qs.toString()}`;
    subject = ar ? `لم يكتمل حجزك ${d.reference}` : `Your booking ${d.reference} isn't finished yet`;
    badge = ar ? "الحجز غير مكتمل" : "Booking not completed";
    badgeColor = "#b45309";
    heading = ar ? "لم يكتمل حجزك بعد" : "You didn't finish your booking";
    intro = ar
      ? "لاحظنا أنك لم تكمل الدفع، لذلك أُفرج عن المقاعد المحجوزة. إن كنت ما زلت ترغب بالسفر فيمكنك البدء من جديد بنقرة واحدة، علماً أن الأسعار والمقاعد المتاحة قد تكون تغيّرت."
      : "We noticed you didn't complete your payment, so the seats we held for you were released. If you still want to travel you can start again in one click — fares and seat availability may have changed since.";
    summaryHtml = row(ar ? "الإجمالي عند الحجز" : "Total when you booked", sar(total), theme, true);
    summaryText = `${ar ? "الإجمالي عند الحجز" : "Total when you booked"}: ${sar(total)}\n${ar ? "ابدأ الحجز من جديد" : "Book again"}: ${resumeLink}`;
    ctaHtml = `<tr><td align="center" style="padding:6px 0 22px"><a href="${esc(resumeLink)}" style="display:inline-block;background:${theme.accent};color:#ffffff;text-decoration:none;padding:14px 38px;border-radius:10px;font-weight:700;font-size:15px">${ar ? "إكمال الحجز" : "Book again"}</a></td></tr>`;
  } else if (kind === "paid") {
    subject = ar ? `تم استلام دفعتك ${d.reference}` : `Payment received for ${d.reference}`;
    badge = ar ? "تم الدفع" : "Payment received";
    badgeColor = "#047857";
    heading = ar ? "شكراً لك، وصلتنا دفعتك" : "Thank you — your payment is confirmed";
    intro = ar
      ? "نقوم الآن بإصدار تذكرتك على قطار الحرمين السريع. سنرسل لك رسالة أخرى فور اكتمال الحجز، كما ستصلك التذكرة الرسمية من الحرمين على بريدك."
      : "We are now buying your ticket from Haramain High Speed Railway (HHR). We'll email you again the moment it's confirmed.";
    summaryHtml = row(ar ? "المبلغ المدفوع" : "Amount paid", sar(paid), theme, true);
    summaryText = `${ar ? "المبلغ المدفوع" : "Amount paid"}: ${sar(paid)}`;
  } else {
    const refs = [...new Set(d.rows.map((r) => r.hhr_booking_ref).filter(Boolean))].join(", ");
    const attached = d.rows.some((r) => r.ticket_file);
    subject = ar ? `تذكرتك مؤكدة — ${d.reference}` : `Your ticket is confirmed — ${d.reference}`;
    badge = ar ? "تم تأكيد التذكرة" : "Ticket confirmed";
    badgeColor = "#047857";
    heading = ar ? "تذكرتك جاهزة، رحلة سعيدة!" : "Your ticket is confirmed — enjoy your journey";
    intro = ar
      ? "تم إصدار تذكرتك على قطار الحرمين السريع. ستجد تفاصيل رحلتك أدناه، كما أرسلت لك الحرمين التذكرة الرسمية على بريدك. يرجى حمل وثيقة السفر المسجلة والوصول إلى المحطة قبل الموعد بوقت كافٍ."
      : "Your ticket has been bought from Haramain High Speed Railway (HHR). Your journey details are below. Please carry the travel document you registered and arrive at the station in good time.";
    summaryHtml =
      row(ar ? "رقم الحجز لدى الحرمين" : "Haramain booking reference", `<span dir="ltr" style="font-family:Consolas,monospace">${esc(refs)}</span>`, theme, true, true) +
      (attached ? row(ar ? "التذكرة" : "Ticket", ar ? "نسخة PDF مرفقة بهذه الرسالة" : "PDF copy attached to this email", theme, false) : "");
    summaryText = `${ar ? "رقم الحجز لدى الحرمين" : "Haramain booking reference"}: ${refs}${attached ? `\n${ar ? "نسخة PDF مرفقة" : "PDF copy attached"}` : ""}`;
  }

  const footerLine = ar
    ? `للمساعدة، رد على هذه الرسالة أو راسلنا على <a href="mailto:${esc(mailAddress)}" style="color:${theme.accent}">${esc(mailAddress)}</a> مع ذكر رقم مرجعك.`
    : `Need help? Reply to this email or write to <a href="mailto:${esc(mailAddress)}" style="color:${theme.accent}">${esc(mailAddress)}</a> and quote your reference.`;

  const html = `<!doctype html><html lang="${d.lang}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:#f1efe8;font-family:${FONT};color:#222">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(badge)} — ${esc(d.reference)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1efe8"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="620" cellpadding="0" cellspacing="0" style="width:100%;max-width:620px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 2px 14px rgba(0,0,0,.06)">
<tr><td align="center" style="background:${theme.header};padding:26px 24px 22px">
<div style="font-size:22px;font-weight:700;color:${theme.gold};letter-spacing:.5px">${esc(BRAND)}</div>
<div style="margin-top:4px;font-size:11px;letter-spacing:2.4px;color:#e9e2cf;font-weight:600">${esc(TAGLINE.en).toUpperCase()}</div>
<div style="margin:12px auto 0;width:44px;height:2px;background:${theme.gold}"></div>
<div style="margin-top:10px;font-size:12px;color:#cfc8b4;letter-spacing:.6px">${esc(d.siteLabel)}</div>
</td></tr>
<tr><td style="padding:30px 28px 8px;text-align:${align}">
<span style="display:inline-block;background:${badgeColor};color:#fff;font-size:12px;font-weight:700;padding:5px 12px;border-radius:999px;letter-spacing:.3px">${esc(badge)}</span>
<h1 style="margin:14px 0 10px;font-size:23px;line-height:1.3;color:#1b1b1b">${esc(heading)}</h1>
<p style="margin:0;font-size:15px;line-height:1.65;color:#444">${esc(intro)}</p>
</td></tr>
<tr><td style="padding:20px 28px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:${theme.tint};border-radius:12px;padding:14px 18px;text-align:${align}">
<div style="font-size:12px;color:#777;letter-spacing:.4px">${ar ? "رقم مرجعك" : "YOUR REFERENCE"}</div>
<div style="margin-top:4px;font-family:Consolas,'Courier New',monospace;font-size:24px;font-weight:700;color:${theme.accent};letter-spacing:1px" dir="ltr">${esc(d.reference)}</div>
</td></tr></table></td></tr>
<tr><td style="padding:22px 28px 0;text-align:${align}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${blocks.map((b) => b.html).join("")}</table></td></tr>
<tr><td style="padding:0 28px;text-align:${align}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #ece6d6">${summaryHtml}</table></td></tr>
<tr><td style="padding:18px 28px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${ctaHtml}</table></td></tr>
<tr><td style="padding:8px 28px 26px;font-size:13px;line-height:1.6;color:#666;text-align:${align}">${footerLine}<div style="margin-top:10px;font-size:11px;color:#999">${esc(DISCLAIMER_SHORT[ar ? "ar" : "en"])}</div></td></tr>
<tr><td align="center" style="background:${theme.header};padding:16px 24px;font-size:11px;line-height:1.6;color:#cfc8b4">
${esc(d.siteName)} · ${esc(d.siteLabel)}<br>${ar ? "هذه رسالة آلية تتعلق بحجزك. لا تشاركها مع أي شخص." : "This is an automated message about your booking."}
</td></tr>
</table></td></tr></table></body></html>`;

  const heading2 = `${d.siteName} — ${heading}`;
  const text = [heading2, "", intro, "", `${ar ? "رقم مرجعك" : "Your reference"}: ${d.reference}`, "", blocks.map((b) => b.text).join("\n\n"), "", summaryText, "", ar ? `للمساعدة راسلنا على ${mailAddress} مع ذكر رقم المرجع.` : `Need help? Write to ${mailAddress} and quote your reference.`, "", DISCLAIMER_SHORT[ar ? "ar" : "en"], ""].join("\n");
  return { subject, html, text };
}

/** One labelled line under the itinerary (total, amount paid, HHR reference…). `raw` = value is already HTML. */
function row(label: string, value: string, theme: SiteMail["theme"], strong: boolean, raw = false): string {
  return `<tr><td style="padding:14px 0;font-size:14px;color:#666">${esc(label)}</td><td style="text-align:end;padding:14px 0;font-size:${strong ? 18 : 14}px;font-weight:${strong ? 700 : 500};color:${strong ? theme.accent : "#222"}">${raw ? value : esc(value)}</td></tr>`;
}
