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
