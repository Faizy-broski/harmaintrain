import { SITE_LABEL, type Site } from "@/lib/site";

const TONE: Record<Site, string> = {
  harmaintrains: "bg-[#fbf7ee] text-[#8c6d2f] border-[#e6d6ae]",
  sarhhr: "bg-sky-50 text-sky-800 border-sky-200",
};

/** Which website a booking came in on. */
export default function SiteBadge({ site }: { site: Site }) {
  return (
    <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${TONE[site] ?? TONE.harmaintrains}`}>
      {SITE_LABEL[site] ?? site}
    </span>
  );
}
