/** The public sites this app serves. Each booking records the one it was made on, for the admin. */
export const SITES = ["harmaintrains", "sarhhr"] as const;
export type Site = (typeof SITES)[number];

const SITE_HOSTS: Record<Site, string[]> = {
  harmaintrains: ["harmaintrains.com", "www.harmaintrains.com"],
  sarhhr: ["sarhhr.com", "www.sarhhr.com"],
};

export const SITE_LABEL: Record<Site, string> = {
  harmaintrains: "harmaintrains.com",
  sarhhr: "sarhhr.com",
};

export function isSite(value: unknown): value is Site {
  return SITES.includes(value as Site);
}

/** Which site a booking belongs to. harmaintrains.com is a second front door for the same business, so
 * EVERY host (harmaintrains.com, sarhhr.com, localhost, the bare IP) records its bookings, emails, Stripe
 * payments and admin view under "sarhhr". Nothing is ever filed under "harmaintrains" any more. */
export function siteFromHeaders(headers: Headers): Site {
  void headers; // the host no longer matters: everything is sarhhr
  return "sarhhr";
}

/** True for harmaintrains.com: its /admin is not a separate panel, it hands over to sarhhr.com/admin. */
export function isHarmaintrainsHost(hostHeader: string | null | undefined): boolean {
  const host = (hostHeader ?? "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
  return SITE_HOSTS.harmaintrains.includes(host);
}

/** The sites whose bookings the HHR booking robot may handle (env ROBOT_SITES, comma-separated; default sarhhr).
 * Every other site's bookings are never queued and its admin shows no robot controls. */
export function robotSites(): Site[] {
  return (process.env.ROBOT_SITES ?? "sarhhr").split(",").map((s) => s.trim()).filter(isSite);
}
export const robotEnabled = (site: Site): boolean => robotSites().includes(site);

/** How each site's customer emails look and who they come from. Mailbox login details are in the
 * environment, per site (see lib/mail.ts); a site whose mailbox isn't configured sends nothing. */
export interface SiteMail {
  address: string;
  name: string;
  /** Who is told by email when a booking lands on this site (NOTIFY_EMAIL_<SITE> in .env.local overrides it; set it empty to turn the alert off). */
  notify: string[];
  /** Header background, accent (headings, buttons) and soft tint, as hex colours. */
  theme: { header: string; accent: string; gold: string; tint: string };
}

export const SITE_MAIL: Record<Site, SiteMail> = {
  harmaintrains: {
    address: "bookings@harmaintrains.com",
    name: "Haramain Trains",
    notify: [],
    theme: { header: "#0b3d2a", accent: "#0b6b43", gold: "#d9b45a", tint: "#eef6f1" },
  },
  sarhhr: {
    address: "bookings@sarhhr.com",
    name: "Haramain Trains",
    notify: ["osamahashmi616@gmail.com"],
    theme: { header: "#1c1710", accent: "#8c6d2f", gold: "#d9b45a", tint: "#faf6ea" },
  },
};

/** Sites showing a "Coming soon" page instead of the booking pages (env COMING_SOON_SITES, comma-separated;
 * default none, so every site is open). Only an exact match on the site's own
 * domain counts, so localhost and the bare IP keep working for development. */
export function comingSoonSites(): Site[] {
  return (process.env.COMING_SOON_SITES ?? "").split(",").map((s) => s.trim()).filter(isSite);
}

export function isComingSoonHost(hostHeader: string | null | undefined): boolean {
  const host = (hostHeader ?? "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
  return comingSoonSites().some((site) => SITE_HOSTS[site].includes(host));
}
