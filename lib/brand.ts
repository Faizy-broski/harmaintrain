/**
 * Who we are, in one place. This site is an INDEPENDENT ticket booking service: it is not Haramain High
 * Speed Railway (HHR) or Saudi Arabia Railways (SAR), and it must never present itself as either, use
 * their contact details, or claim to be an official channel. Everything that names us or explains our
 * relationship to HHR reads from here so the wording is the same on every page and in every email.
 *
 * Contact details come from the environment (NEXT_PUBLIC_* values are fixed at build time). Nothing is
 * shown that isn't configured, and never HHR's own phone number or email.
 */
export const BRAND = "Haramain Trains";

export const TAGLINE = {
  en: "Independent train ticket booking service",
  ar: "خدمة مستقلة لحجز تذاكر القطار",
};

export const DISCLAIMER = {
  en: "Haramain Trains is an independent ticket booking service. We are not Haramain High Speed Railway (HHR) or Saudi Arabia Railways (SAR), and we are not affiliated with, endorsed by, or an official channel of either. We buy tickets from HHR on your behalf, and our price includes a service fee on top of HHR's own fare. You can buy tickets directly from HHR at sar.hhr.sa.",
  ar: "هرمين ترينز خدمة مستقلة لحجز التذاكر. نحن لسنا قطار الحرمين السريع ولا الشركة السعودية للخطوط الحديدية (سار)، ولا ترتبط بهما ولا نمثّلهما ولسنا قناة رسمية لأي منهما. نشتري التذاكر من قطار الحرمين نيابةً عنك، ويشمل سعرنا رسم خدمة إضافياً فوق سعر التذكرة الأصلي. يمكنك شراء التذاكر مباشرة من قطار الحرمين عبر sar.hhr.sa.",
};

/** Short form for tight spots (top bar, email footer). */
export const DISCLAIMER_SHORT = {
  en: "Independent booking service. Not affiliated with Haramain High Speed Railway (HHR) or SAR.",
  ar: "خدمة حجز مستقلة. غير تابعة لقطار الحرمين السريع أو لسار.",
};

export const CONTACT = {
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "bookings@harmaintrains.com",
  phone: process.env.NEXT_PUBLIC_CONTACT_PHONE || "",
  whatsapp: (process.env.NEXT_PUBLIC_CONTACT_WHATSAPP || "").replace(/\D/g, ""),
  /** Company name, registration number and address, shown as written. */
  business: process.env.NEXT_PUBLIC_BUSINESS_DETAILS || "",
};
