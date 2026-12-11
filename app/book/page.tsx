import Link from "next/link";
import { isStationCode } from "@/lib/hhr/stations";
import type { TravelClass } from "@/lib/hhr/types";
import type { RequestLeg } from "@/components/BookingRequestForm";
import BookingFlow from "./BookingFlow";
import SiteShell from "@/components/SiteShell";

export const metadata = { title: "Booking details" };

/** Reconstructs one leg from its flat query-string fields (see ResultsFlow's addLeg). */
function parseLeg(sp: { [k: string]: string | string[] | undefined }, prefix: string): RequestLeg | null {
  const one = (k: string) => {
    const v = sp[`${prefix}${k}`];
    return typeof v === "string" ? v : "";
  };
  const from = one("From");
  const to = one("To");
  const travelClass = one("Class");
  const tariffPrice = Number(one("TariffPrice"));
  if (
    !isStationCode(from) ||
    !isStationCode(to) ||
    !one("Date") ||
    !one("Train") ||
    (travelClass !== "economy" && travelClass !== "business") ||
    !one("TariffName") ||
    !Number.isFinite(tariffPrice) ||
    tariffPrice <= 0
  ) {
    return null;
  }
  return {
    from,
    to,
    date: one("Date"),
    trainNumber: one("Train"),
    departTime: one("Depart"),
    arriveTime: one("Arrive"),
    travelClass: travelClass as TravelClass,
    tariffName: one("TariffName"),
    tariffPrice,
  };
}

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const lang = sp.lang === "ar" ? "ar" : "en";
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);

  const outbound = parseLeg(sp, "out");
  const returnLeg = parseLeg(sp, "ret");
  const adults = Math.max(1, parseInt(typeof sp.adults === "string" ? sp.adults : "", 10) || 1);
  const children = Math.max(0, parseInt(typeof sp.children === "string" ? sp.children : "", 10) || 0);
  const infants = Math.max(0, parseInt(typeof sp.infants === "string" ? sp.infants : "", 10) || 0);

  if (!outbound) {
    return (
      <SiteShell lang={lang}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 text-center space-y-4">
            <p className="text-base text-gray-700">
              {t("We couldn't read that booking link. Please search again.", "تعذرت قراءة رابط الحجز. يرجى البحث مرة أخرى.")}
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--ht-primary)] text-white text-sm font-bold hover:bg-[var(--ht-gold)] transition-colors shadow-sm"
            >
              <span>{lang === "ar" ? "→" : "←"}</span>
              <span>{t("Back to search", "العودة للبحث")}</span>
            </Link>
          </div>
        </div>
      </SiteShell>
    );
  }

  const legs: RequestLeg[] = [outbound, ...(returnLeg ? [returnLeg] : [])];

  return (
    <SiteShell lang={lang}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <BookingFlow legs={legs} adults={adults} childCount={children} infants={infants} lang={lang} />
      </div>
    </SiteShell>
  );
}
