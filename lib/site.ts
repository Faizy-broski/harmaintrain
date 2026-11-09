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

/** Which site a request came in on; anything unrecognised (localhost, the bare IP) counts as harmaintrains. */
export function siteFromHeaders(headers: Headers): Site {
  const host = (headers.get("x-forwarded-host") ?? headers.get("host") ?? "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
  return SITES.find((s) => SITE_HOSTS[s].includes(host)) ?? "harmaintrains";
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
  /** Header background, accent (headings, buttons) and soft tint, as hex colours. */
  theme: { header: string; accent: string; gold: string; tint: string };
}

export const SITE_MAIL: Record<Site, SiteMail> = {
  harmaintrains: {
    address: "bookings@harmaintrains.com",
    name: "Haramain Trains",
    theme: { header: "#0b3d2a", accent: "#0b6b43", gold: "#d9b45a", tint: "#eef6f1" },
  },
  sarhhr: {
    address: "bookings@sarhhr.com",
    name: "Haramain Trains",
    theme: { header: "#1c1710", accent: "#8c6d2f", gold: "#d9b45a", tint: "#faf6ea" },
  },
};
