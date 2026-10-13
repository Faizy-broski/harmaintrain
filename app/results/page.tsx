import Link from "next/link";
import { Train, ArrowLeft, ArrowRight } from "lucide-react";
import { isStationCode, type StationCode } from "@/lib/hhr/stations";
import { getTimetableForLeg } from "@/lib/hhr/cache";
import { saudiDateISO } from "@/lib/date";
import ResultsFlow, { type LegInitialData } from "@/components/ResultsFlow";
import { STATIONS } from "@/lib/hhr/stationNames";
import SiteShell from "@/components/SiteShell";

function shortName(code: string, lang: "en" | "ar") {
  const station = STATIONS.find((s) => s.id === code);
  if (!station) return code;
  return lang === "en" ? station.nameEn.split(" (")[0] : station.nameAr;
}

export const metadata = { title: "Search results" };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Fetches one leg's trains server-side — the same computation /api/timetable exposes over HTTP,
 * called directly here so the first paint needs no client round trip (see the plan's performance
 * analysis: this removes a network hop rather than adding one). A fetch failure degrades to an
 * empty, errored leg rather than failing the whole page — LegPicker's own "Try again" button covers it. */
async function fetchLeg(from: StationCode, to: StationCode, date: string): Promise<LegInitialData> {
  try {
    const { trains, fetchedAt, bookingNotOpen } = await getTimetableForLeg(from, to, date);
    return { from, to, date, trains, fetchedAt, bookingNotOpen };
  } catch {
    return { from, to, date, trains: [], fetchedAt: new Date().toISOString(), bookingNotOpen: false };
  }
}

export default async function ResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const lang = sp.lang === "ar" ? "ar" : "en";
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);

  const from = one("from");
  const to = one("to");
  const date = one("date");
  const tripType = one("tripType") === "round-trip" ? "round-trip" : "one-way";
  const returnDate = one("returnDate");
  const adults = Math.max(1, parseInt(one("adults"), 10) || 1);
  const children = Math.max(0, parseInt(one("children"), 10) || 0);
  const infants = Math.max(0, parseInt(one("infants"), 10) || 0);

  const validRoute = isStationCode(from) && isStationCode(to) && from !== to;
  const validDate = ISO_DATE.test(date) && date >= saudiDateISO();
  const isRoundTrip = tripType === "round-trip" && ISO_DATE.test(returnDate) && returnDate >= date;

  if (!validRoute || !validDate) {
    return (
      <SiteShell lang={lang}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 text-center space-y-4">
            <p className="text-base text-gray-700">
              {t("That search isn't valid. Please search again.", "هذا البحث غير صالح. يرجى البحث مرة أخرى.")}
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#006c35] text-white text-sm font-bold hover:bg-[#059669] transition-colors shadow-sm"
            >
              <span>{lang === "ar" ? "→" : "←"}</span>
              <span>{t("Back to search", "العودة للبحث")}</span>
            </Link>
          </div>
        </div>
      </SiteShell>
    );
  }

  const [outboundData, returnData] = await Promise.all([
    fetchLeg(from, to, date),
    isRoundTrip ? fetchLeg(to as StationCode, from as StationCode, returnDate) : Promise.resolve(null),
  ]);

  return (
    <SiteShell lang={lang}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-[#006c35] transition-colors"
          >
            <span>{lang === "ar" ? "→" : "←"}</span>
            <span>{t("New search", "بحث جديد")}</span>
          </Link>
        </div>

        <div className="bg-gradient-to-r from-[#04160d] via-[#006c35] to-[#04160d] text-white rounded-2xl px-6 py-4 flex items-center gap-4 shadow-md border border-emerald-900/40">
          <div className="w-11 h-11 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center border border-white/10 shrink-0">
            <Train className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-base sm:text-xl font-bold flex items-center gap-2">
              <span>{shortName(from, lang)}</span>
              <span className="text-[#34d399] font-normal">➔</span>
              <span>{shortName(to, lang)}</span>
              {isRoundTrip && (
                <span className="font-normal text-white/80 text-xs sm:text-sm bg-white/10 px-2.5 py-0.5 rounded-full">
                  {t("Round trip", "ذهاب وعودة")}
                </span>
              )}
            </h1>
            <div className="text-xs text-white/80 mt-0.5" dir="ltr">
              {date}
              {isRoundTrip && ` — ${returnDate}`}
            </div>
          </div>
        </div>

        <ResultsFlow
          outbound={outboundData}
          returnLeg={isRoundTrip ? returnData : null}
          initialAdults={adults}
          initialChildren={children}
          initialInfants={infants}
          lang={lang}
        />
      </div>
    </SiteShell>
  );
}

