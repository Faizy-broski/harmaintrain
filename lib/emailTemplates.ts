import { STATIONS } from "@/lib/hhr/stationNames";
import { legTotal, type FareTraveler } from "@/lib/hhr/pricing";
import { HOLD_MINUTES } from "@/lib/hold";
import type { EmailKind, RequestRow, TravelerRow } from "@/lib/db";

export type Lang = "en" | "ar";

export interface TripEmailData {
  /** Both legs of a round trip, outbound first. */
  rows: RequestRow[];
  travelers: Map<number, TravelerRow[]>;
  /** The reference the customer was given (trip group, or the single request's reference). */
  reference: string;
  siteName: string;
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

function legAmount(r: RequestRow, travelers: Map<number, TravelerRow[]>): number {
  if (r.tariff_price === null) return 0;
  const list: FareTraveler[] = (travelers.get(r.id) ?? []).map((t) => ({ kind: t.kind, prm: Boolean(t.prm) }));
  return legTotal({ tariffPrice: r.tariff_price, travelClass: r.travel_class }, list);
}

const legTitle = (r: RequestRow, lang: Lang) =>
  r.leg === "outbound" ? (lang === "ar" ? "الذهاب" : "Outbound") : r.leg === "return" ? (lang === "ar" ? "العودة" : "Return") : lang === "ar" ? "الرحلة" : "Journey";

const classLabel = (r: RequestRow, lang: Lang) =>
  r.travel_class === "business" ? (lang === "ar" ? "رجال الأعمال" : "Business") : lang === "ar" ? "الاقتصادية" : "Economy";

const kindLabel = (k: string, lang: Lang) =>
  k === "adult" ? (lang === "ar" ? "بالغ" : "Adult") : k === "child" ? (lang === "ar" ? "طفل" : "Child") : lang === "ar" ? "رضيع" : "Infant";

/** Total the customer is charged for the trip, from the same fare function the site and Stripe use. */
export function tripTotal(rows: RequestRow[], travelers: Map<number, TravelerRow[]>): number {
  return rows.reduce((sum, r) => sum + legAmount(r, travelers), 0);
}

function legBlock(r: RequestRow, d: TripEmailData): { html: string; text: string } {
  const { lang } = d;
  const from = stationName(r.from_station, lang);
  const to = stationName(r.to_station, lang);
  const people = (d.travelers.get(r.id) ?? []).map((t) => `${[t.first_name, t.middle_name, t.family_name].filter(Boolean).join(" ")} (${kindLabel(t.kind, lang)})`);
  const when = `${dmy(r.travel_date)}  ${r.depart_time} → ${r.arrive_time}`;
  const trainLabel = lang === "ar" ? "القطار" : "Train";
  const html = `<tr><td style="padding:12px 14px;border:1px solid #e5e0d2;border-radius:8px;background:#faf8f2">
    <div style="font-weight:700;color:#8c6d2f">${esc(legTitle(r, lang))} · ${esc(r.reference)}</div>
    <div style="font-size:16px;font-weight:700;margin:4px 0">${esc(from)} → ${esc(to)}</div>
    <div>${esc(when)} · ${esc(trainLabel)} ${esc(r.train_number)} · ${esc(classLabel(r, lang))}</div>
    <div style="margin-top:6px;color:#444">${people.map(esc).join("<br>")}</div>
  </td></tr>`;
  const text = [`${legTitle(r, lang)} (${r.reference})`, `${from} -> ${to}`, `${when}, ${trainLabel} ${r.train_number}, ${classLabel(r, lang)}`, ...people].join("\n");
  return { html, text };
}

function wrap(d: TripEmailData, heading: string, intro: string, body: string, textBody: string, footer: string): string {
  const dir = d.lang === "ar" ? "rtl" : "ltr";
  return `<!doctype html><html lang="${d.lang}" dir="${dir}"><body style="margin:0;background:#f3f1ea;font-family:Arial,Helvetica,sans-serif;color:#222">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fff;border-radius:12px;overflow:hidden">
<tr><td style="background:#1c1710;color:#d9b45a;padding:18px 24px;font-size:18px;font-weight:700">${esc(d.siteName)}</td></tr>
<tr><td style="padding:24px">
<h1 style="font-size:20px;margin:0 0 10px">${esc(heading)}</h1>
<p style="margin:0 0 16px;line-height:1.55">${intro}</p>
<div style="margin:0 0 16px;padding:10px 14px;background:#eef6f0;border-radius:8px"><span style="color:#555;font-size:12px">${d.lang === "ar" ? "رقم مرجعك" : "Your reference"}</span><br><span style="font-family:monospace;font-size:22px;font-weight:700;color:#006c35" dir="ltr">${esc(d.reference)}</span></div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="8">${body}</table>
${textBody}
</td></tr>
<tr><td style="padding:14px 24px;background:#faf8f2;color:#777;font-size:12px;line-height:1.5">${footer}</td></tr>
</table></td></tr></table></body></html>`;
}

export function renderEmail(kind: EmailKind, d: TripEmailData, mailAddress: string): Rendered {
  const ar = d.lang === "ar";
  const blocks = d.rows.map((r) => legBlock(r, d));
  const legsHtml = blocks.map((b) => b.html).join("");
  const legsText = blocks.map((b) => b.text).join("\n\n");
  const footer = ar
    ? `للاستفسار، رد على هذا البريد أو راسلنا على ${esc(mailAddress)} مع ذكر رقم مرجعك.`
    : `Questions? Reply to this email or write to ${esc(mailAddress)} and quote your reference.`;
  const footerText = ar ? `للاستفسار راسلنا على ${mailAddress} مع ذكر رقم المرجع.` : `Questions? Write to ${mailAddress} and quote your reference.`;
  const total = tripTotal(d.rows, d.travelers);
  const paid = d.rows[0].amount_charged_sar ?? total;
  const payLink = `${d.origin}/payment/retry?ref=${encodeURIComponent(d.reference)}&lang=${d.lang}`;

  let subject: string;
  let heading: string;
  let intro: string;
  let extraHtml = "";
  let extraText = "";

  if (kind === "received") {
    subject = ar ? `استلمنا طلب حجزك ${d.reference}` : `We received your booking request ${d.reference}`;
    heading = ar ? "تم استلام طلب الحجز" : "Booking request received";
    intro = ar
      ? `شكراً لك. مقعدك محجوز لمدة ${HOLD_MINUTES} دقيقة — يرجى إكمال الدفع خلال هذه المدة وإلا سيتم إلغاء الحجز تلقائياً.`
      : `Thank you. Your seat is held for ${HOLD_MINUTES} minutes — please complete payment within that time or the booking is released automatically.`;
    extraHtml = `<p style="margin:16px 0 4px"><strong>${ar ? "الإجمالي المستحق" : "Total to pay"}: ${esc(sar(total))}</strong></p>
<p style="margin:12px 0"><a href="${esc(payLink)}" style="display:inline-block;background:#8c6d2f;color:#fff;text-decoration:none;padding:10px 22px;border-radius:8px;font-weight:700">${ar ? "إكمال الدفع" : "Complete payment"}</a></p>`;
    extraText = `\n${ar ? "الإجمالي المستحق" : "Total to pay"}: ${sar(total)}\n${ar ? "إكمال الدفع" : "Complete payment"}: ${payLink}`;
  } else if (kind === "paid") {
    subject = ar ? `تم استلام دفعتك ${d.reference}` : `Payment received for ${d.reference}`;
    heading = ar ? "تم استلام الدفع" : "Payment received";
    intro = ar
      ? "شكراً لك، وصلتنا دفعتك. نقوم الآن بإصدار تذكرتك على قطار الحرمين السريع، وسنرسل لك رسالة أخرى عند اكتمال الحجز."
      : "Thank you — your payment has been received. We are now booking your ticket on the Haramain High Speed Railway and will email you again once it is confirmed.";
    extraHtml = `<p style="margin:16px 0 4px"><strong>${ar ? "المبلغ المدفوع" : "Amount paid"}: ${esc(sar(paid))}</strong></p>`;
    extraText = `\n${ar ? "المبلغ المدفوع" : "Amount paid"}: ${sar(paid)}`;
  } else {
    const hhrRef = d.rows.map((r) => r.hhr_booking_ref).filter(Boolean);
    const refs = [...new Set(hhrRef)].join(", ");
    subject = ar ? `تذكرتك جاهزة — ${d.reference}` : `Your ticket is confirmed — ${d.reference}`;
    heading = ar ? "تم تأكيد تذكرتك" : "Your ticket is confirmed";
    intro = ar
      ? "تم إصدار تذكرتك على قطار الحرمين السريع. تجد تفاصيل الرحلة أدناه، كما ستصلك تذكرة القطار من الحرمين على بريدك أيضاً. يرجى حمل هوية السفر المسجلة عند الصعود."
      : "Your Haramain High Speed Railway ticket has been issued. Your journey details are below; the official ticket also reaches you by email from Haramain. Please carry the travel document you registered when boarding.";
    const attached = d.rows.some((r) => r.ticket_file);
    extraHtml = `<p style="margin:16px 0 4px"><strong>${ar ? "رقم الحجز لدى الحرمين" : "Haramain booking reference"}: <span dir="ltr" style="font-family:monospace">${esc(refs)}</span></strong></p>${
      attached ? `<p style="margin:4px 0;color:#444">${ar ? "نسخة التذكرة مرفقة بهذه الرسالة (PDF)." : "A copy of your ticket is attached (PDF)."}</p>` : ""
    }`;
    extraText = `\n${ar ? "رقم الحجز لدى الحرمين" : "Haramain booking reference"}: ${refs}${attached ? `\n${ar ? "نسخة التذكرة مرفقة (PDF)." : "Ticket copy attached (PDF)."}` : ""}`;
  }

  const html = wrap(d, heading, esc(intro), legsHtml, extraHtml, footer);
  const text = `${heading}\n\n${intro}\n\n${ar ? "رقم مرجعك" : "Your reference"}: ${d.reference}\n\n${legsText}\n${extraText}\n\n${footerText}\n`;
  return { subject, html, text };
}
