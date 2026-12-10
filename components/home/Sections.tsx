"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Check,
  ChevronDown,
  Clock,
  Map as MapIcon,
  Accessibility,
  CalendarDays,
  Ticket,
  TrainFront,
  User,
  Users,
  Zap,
} from "lucide-react";
import { saudiDateISO } from "@/lib/date";
import { customerPrice } from "@/lib/hhr/pricing";
import { lookupBookingAction } from "@/app/my-booking/actions";
import type { HhrTrain } from "@/lib/hhr/types";

const NAVY = "var(--ht-primary)";

/** Search results for one leg, today, for one adult. */
function resultsHref(from: string, to: string) {
  const qs = new URLSearchParams({
    from,
    to,
    date: saudiDateISO(),
    tripType: "one-way",
    adults: "1",
    children: "0",
    infants: "0",
    lang: "en",
  });
  return `/results?${qs.toString()}`;
}

/** Heading block: small caps label, then a big uppercase title with one italic gold part. */
function Heading({
  eyebrow,
  children,
  light = false,
  center = false,
}: {
  eyebrow: string;
  children: React.ReactNode;
  light?: boolean;
  center?: boolean;
}) {
  return (
    <div className={center ? "text-center" : ""}>
      <div className={`ht-eyebrow ${light ? "text-white" : "text-[var(--ht-primary)]"}`}>{eyebrow}</div>
      <h2
        className={`ht-display mt-5 text-[clamp(2.2rem,5vw,4.4rem)] ${light ? "ht-em-white text-white" : "text-[var(--ht-primary)]"}`}
      >
        {children}
      </h2>
    </div>
  );
}

const wrap = "mx-auto max-w-[1304px] px-5 sm:px-8";

/* ------------------------------------------------------------------------------------------------ */

const JOURNEYS = [
  { from: "MAK", to: "MAD", a: "Makkah", b: "Madinah", time: "2h 20m", base: 150, text: "High-speed journey between the two Holy Cities." },
  { from: "MAK", to: "JED", a: "Makkah", b: "Jeddah", time: "35m", base: 40, text: "A convenient connection to the Red Sea gateway." },
  { from: "JED", to: "MAD", a: "Jeddah", b: "Madinah", time: "1h 55m", base: 125, text: "A fast direct connection north to Madinah." },
  { from: "MAK", to: "KAEC", a: "Makkah", b: "KAEC", time: "1h 05m", base: 85, text: "Travel directly to the modern coastal city." },
];

export function JourneysSection() {
  return (
    <section id="journeys" className="bg-white py-20 lg:py-28">
      <div className={wrap}>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Heading eyebrow="Preferred connections">
            Popular <em>journeys</em>
          </Heading>
          <Link href="/#departures" className="flex items-center gap-2 text-[14px] font-semibold text-[var(--ht-primary)] hover:text-[var(--ht-gold)]">
            View the network <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {JOURNEYS.map((j) => (
            <Link
              key={`${j.from}-${j.to}`}
              href={resultsHref(j.from, j.to)}
              className="group flex flex-col rounded-[28px] bg-white p-6 shadow-[0_10px_40px_-12px_rgba(6,35,56,0.18)] transition hover:-translate-y-1 hover:shadow-[0_18px_50px_-12px_rgba(6,35,56,0.28)]"
            >
              <div className="flex items-center gap-3 text-[var(--ht-gold)]">
                <span className="h-px flex-1 bg-slate-200" />
                <TrainFront className="h-5 w-5" />
                <span className="h-px flex-1 bg-slate-200" />
              </div>
              <div className="mt-6 flex items-start justify-between gap-3">
                <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-500">{j.time}</span>
                <span className="rounded-full bg-[var(--ht-gold)] px-3.5 py-1.5 text-[12px] font-semibold text-white">
                  from SAR {Math.round(customerPrice(j.base, "economy"))}
                </span>
              </div>
              <div className="mt-2 text-[22px] font-semibold leading-tight text-[var(--ht-primary)]">
                {j.a} <ArrowRight className="mx-1 inline h-4 w-4 text-[var(--ht-gold)]" />
                <br />
                {j.b}
              </div>
              <p className="mt-3 flex-1 text-[14px] leading-6 text-slate-500">{j.text}</p>
              <div className="mt-5 flex items-center justify-between border-t border-[var(--ht-gold)]/25 pt-4 text-[14px] font-semibold text-[var(--ht-primary)]">
                View Journey
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------ */

export function ExperiencePill() {
  return (
    <section className="bg-white pb-20 lg:pb-28">
      <div className={wrap}>
        <div className="relative isolate flex min-h-[420px] items-end overflow-hidden rounded-[48px] bg-[#2f2118] lg:min-h-[460px] lg:rounded-[200px]">
          <Image
            src="/design/journey.jpg"
            alt=""
            fill
            sizes="(min-width: 1024px) 1240px, 100vw"
            className="-z-10 object-cover object-right opacity-90 lg:left-[38%] lg:w-[62%]"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#2a1d14]/90 via-[#2a1d14]/45 to-transparent" />

          <div className="max-w-[860px] px-8 pb-12 pt-24 lg:px-20 lg:pb-16">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-white/80">
              <span className="ht-eyebrow">On board</span>
              <span className="ht-eyebrow font-normal text-white/55">The experience</span>
            </div>
            <h2 className="ht-display ht-em-white mt-5 text-[clamp(2.2rem,4.6vw,4.2rem)] text-white">
              More than a
              <br />
              <em className="text-white">destination</em>
            </h2>
            <p className="mt-6 max-w-[520px] text-[16px] leading-7 text-white/75">
              Settle in, look out, and let the landscape unfold. Every detail of the journey is considered for a calmer way to travel.
            </p>
          </div>

          <Link
            href="/#classes"
            className="absolute bottom-10 right-10 hidden h-[110px] w-[110px] flex-col items-center justify-center rounded-full border border-white/70 text-[10px] uppercase tracking-[0.2em] text-white transition hover:bg-white/10 lg:flex"
          >
            Explore
            <span>on board</span>
            <ArrowUpRight className="mt-2 h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------ */

export function ComfortSection() {
  return (
    <section id="experience" className="relative overflow-hidden bg-[var(--ht-primary)] py-20 lg:py-24">
      <div className={`${wrap} grid items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16`}>
        <div className="relative aspect-[4/3.1] overflow-hidden rounded-[36px]">
          <Image src="/design/comfort.jpg" alt="A high-speed train arriving beside the Grand Mosque" fill sizes="(min-width:1024px) 640px, 100vw" className="object-cover" />
        </div>
        <div>
          <div className="ht-eyebrow text-[var(--ht-gold)]">The Haramain experience</div>
          <h2 className="ht-display ht-em-white mt-5 text-[clamp(2rem,3.9vw,3.5rem)] text-[#fbf7f1]">
            Move in modern
            <br />
            <em>comfort</em>
          </h2>
          <p className="mt-6 max-w-[540px] text-[16px] leading-8 text-white/60">
            From wide, comfortable seating to calm, light-filled interiors, every detail is shaped around an effortless journey across western Saudi Arabia.
          </p>
          <div className="mt-9 grid grid-cols-3 gap-4 border-y border-white/10 py-7">
            {[
              ["300+ km/h", "High-speed journey"],
              ["Modern Comfort", "Premium onboard experience"],
              ["Two Classes", "Travel your way"],
            ].map(([t, s]) => (
              <div key={t}>
                <div className="text-[16px] font-semibold text-white sm:text-[18px]">{t}</div>
                <div className="mt-1 text-[12px] text-white/50 sm:text-[13px]">{s}</div>
              </div>
            ))}
          </div>
          <Link
            href="/#classes"
            className="mt-9 inline-flex items-center gap-3 rounded-full bg-[var(--ht-gold)] px-7 py-3.5 text-[15px] font-semibold text-white transition hover:bg-[var(--ht-gold-hover)]"
          >
            Explore the Train <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------ */

export function ClassesSection() {
  const economy = ["Comfortable seating", "Spacious cabin", "Convenient travel", "Family-friendly option"];
  const business = ["Premium seating", "Extra comfort", "More spacious environment", "Premium travel experience"];
  return (
    <section id="classes" className="bg-white py-20 lg:py-28">
      <div className={wrap}>
        <Heading eyebrow="Travel your way">
          Choose your way
          <br />
          <em>to arrive</em>
        </Heading>

        <div className="mt-12 grid overflow-hidden rounded-[40px] border border-slate-200 lg:grid-cols-4">
          <div className="p-8 lg:p-12">
            <div className="ht-eyebrow text-[var(--ht-gold)]">Smart &amp; comfortable</div>
            <h3 className="mt-4 text-[34px] font-semibold text-[var(--ht-primary)]">Economy</h3>
            <ul className="mt-8 space-y-4">
              {economy.map((t) => (
                <li key={t} className="flex items-center gap-3 text-[15px] text-[var(--ht-primary)]">
                  <Check className="h-4 w-4 shrink-0" /> {t}
                </li>
              ))}
            </ul>
            <Link
              href="/#booking"
              className="mt-9 inline-flex items-center gap-3 rounded-full bg-[var(--ht-primary)] px-6 py-3 text-[14px] font-semibold text-white hover:bg-[var(--ht-primary-hover)]"
            >
              Explore Economy <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="relative min-h-[320px]">
            <Image src="/design/economy.jpg" alt="Economy class cabin" fill sizes="(min-width:1024px) 310px, 100vw" className="object-cover" />
          </div>
          <div className="bg-[var(--ht-primary)] p-8 lg:p-12">
            <div className="ht-eyebrow text-[var(--ht-gold)]">Elevated travel</div>
            <h3 className="mt-4 text-[34px] font-semibold text-white">Business</h3>
            <ul className="mt-8 space-y-4">
              {business.map((t) => (
                <li key={t} className="flex items-center gap-3 text-[15px] text-white">
                  <Check className="h-4 w-4 shrink-0" /> {t}
                </li>
              ))}
            </ul>
            <Link
              href="/#booking"
              className="mt-9 inline-flex items-center gap-3 rounded-full bg-[var(--ht-gold)] px-6 py-3 text-[14px] font-semibold text-white hover:bg-[var(--ht-gold-hover)]"
            >
              Explore Business <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="relative min-h-[320px]">
            <Image src="/design/business.jpg" alt="Business class cabin" fill sizes="(min-width:1024px) 310px, 100vw" className="object-cover" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------ */

export function ConfidenceSection() {
  const items = [
    { icon: CalendarDays, title: "Before You Travel", text: "What to prepare before arriving at the station.", href: "/guidelines" },
    { icon: MapIcon, title: "At the Station", text: "Find your platform and board with confidence.", href: "/guidelines" },
    { icon: Users, title: "Traveling With Family", text: "Helpful information for families and groups.", href: "/travel-tips" },
    { icon: Accessibility, title: "Accessibility", text: "Facilities and assistance when you need support.", href: "/guidelines" },
  ];
  return (
    <section className="bg-white pb-20 lg:pb-28">
      <div className={wrap}>
        <Heading eyebrow="Guidance for every traveller">
          Travel with <em>confidence</em>
        </Heading>
        <div className="mt-12 grid overflow-hidden rounded-[32px] border border-slate-200 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(({ icon: Icon, title, text, href }) => (
            <div key={title} className="border-b border-slate-200 p-8 last:border-b-0 sm:odd:border-r lg:border-b-0 lg:border-r lg:last:border-r-0">
              <Icon className="h-7 w-7 text-[var(--ht-gold)]" strokeWidth={1.6} />
              <h3 className="mt-8 text-[19px] font-semibold text-[var(--ht-primary)]">{title}</h3>
              <p className="mt-3 min-h-[56px] text-[14px] leading-6 text-slate-600">{text}</p>
              <Link href={href} className="mt-6 inline-flex items-center gap-2 text-[14px] font-semibold text-[var(--ht-gold)] hover:text-[var(--ht-gold-hover)]">
                Learn more <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------ */

interface Departure {
  key: string;
  time: string;
  from: string;
  to: string;
  fromCode: string;
  toCode: string;
  duration: string;
  seats: number | null;
  base: number;
}

const DEPARTURE_ROUTES = [
  { from: "MAK", to: "MAD", a: "Makkah", b: "Madinah", base: 150, tab: "mm" },
  { from: "MAD", to: "MAK", a: "Madinah", b: "Makkah", base: 150, tab: "dm" },
  { from: "JED", to: "MAD", a: "Jeddah", b: "Madinah", base: 125, tab: "mm" },
] as const;

const fmtDuration = (min: number) => `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, "0")}m`;

export function DeparturesSection() {
  const [filter, setFilter] = useState<"all" | "MAK-MAD" | "MAD-MAK">("all");
  const [rows, setRows] = useState<Departure[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const date = saudiDateISO();
    const now = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit", hour12: false });
    Promise.all(
      DEPARTURE_ROUTES.map(async (r) => {
        const res = await fetch(`/api/timetable?from=${r.from}&to=${r.to}&date=${date}`);
        if (!res.ok) throw new Error("timetable");
        const data = (await res.json()) as { trains: HhrTrain[] };
        return data.trains
          .filter((t) => t.departTime >= now)
          .map<Departure>((t) => ({
            key: `${r.from}-${r.to}-${t.trainNumber}`,
            time: t.departTime,
            from: r.a,
            to: r.b,
            fromCode: r.from,
            toCode: r.to,
            duration: fmtDuration(t.durationMin),
            seats: t.seats.economy,
            base: r.base,
          }));
      })
    )
      .then((all) => !cancelled && setRows(all.flat().sort((x, y) => x.time.localeCompare(y.time))))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  const shown = useMemo(() => {
    if (!rows) return [];
    const f = rows.filter((r) => filter === "all" || `${r.fromCode}-${r.toCode}` === filter);
    return f.slice(0, 3);
  }, [rows, filter]);

  const chip = (id: typeof filter, text: string) => (
    <button
      key={id}
      type="button"
      onClick={() => setFilter(id)}
      className={`rounded-full border px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition ${
        filter === id ? "border-[var(--ht-gold)] bg-[var(--ht-gold)] text-white" : "border-white/30 text-white/70 hover:border-white/60"
      }`}
    >
      {text}
    </button>
  );

  return (
    <section id="departures" className="relative isolate overflow-hidden bg-[var(--ht-dark)] py-20 lg:py-28">
      <Image src="/design/comfort.jpg" alt="" fill sizes="100vw" className="-z-20 object-cover" />
      <div className="absolute inset-0 -z-10 ht-dark-overlay" />
      <div className={wrap}>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="ht-eyebrow text-white">Plan the day</div>
            <h2 className="ht-display ht-em-white mt-6 text-[clamp(2.2rem,5vw,4.4rem)] text-white">
              Next <em className="text-white">departures</em>
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            {chip("all", "All departures")}
            {chip("MAK-MAD", "Makkah → Madinah")}
            {chip("MAD-MAK", "Madinah → Makkah")}
          </div>
        </div>

        <div className="mt-12 border-t border-white/15">
          {rows === null && !failed &&
            [0, 1, 2].map((i) => <div key={i} className="h-[100px] animate-pulse border-b border-white/10 bg-white/[0.03]" />)}

          {(failed || (rows && shown.length === 0)) && (
            <div className="border-b border-white/10 py-10 text-[15px] text-white/70">
              {failed
                ? "Live departures are temporarily unavailable."
                : "No more departures today on these routes."}{" "}
              <Link href="/#booking" className="font-semibold text-[var(--ht-gold)] underline underline-offset-4">
                Search another date
              </Link>
            </div>
          )}

          {shown.map((r) => (
            <Link
              key={r.key}
              href={resultsHref(r.fromCode, r.toCode)}
              className="group grid grid-cols-[auto_1fr_auto] items-center gap-6 border-b border-white/10 py-6 transition hover:bg-white/[0.03] md:grid-cols-[1.2fr_1.6fr_1fr_auto]"
            >
              <div>
                <div className="text-[34px] font-light leading-none text-white md:text-[40px]">{r.time}</div>
                <div className="mt-2 text-[12px] text-white/45">Today</div>
              </div>
              <div>
                <div className="flex items-center gap-4 text-[15px] text-white">
                  {r.from} <ArrowRight className="h-4 w-4" /> {r.to}
                </div>
                <div className="mt-2 flex items-center gap-2 text-[12px] text-white/50">
                  <Clock className="h-3.5 w-3.5" /> {r.duration}
                </div>
              </div>
              <div className="hidden md:block">
                <div className="flex items-center gap-2 text-[12px] text-white/50">
                  <Zap className="h-3.5 w-3.5" />
                  {r.seats !== null && r.seats <= 10 ? "Few seats" : "Available"}
                </div>
                <div className="mt-2 text-[16px] text-[var(--ht-gold-soft)]">From SAR {Math.round(customerPrice(r.base, "economy"))}</div>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/50 text-white transition group-hover:bg-white group-hover:text-[var(--ht-primary)]">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>

        <Link
          href="/#booking"
          className="mt-10 inline-flex items-center gap-3 border-b border-white/70 pb-1.5 text-[13px] font-medium uppercase tracking-[0.18em] text-white"
        >
          View full timetable <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------ */

export function AlreadyBookedSection() {
  const field =
    "flex h-14 w-full items-center gap-3 rounded-full border border-slate-200 bg-[#fdfbf8] px-5 text-[15px] outline-none transition focus-within:border-[var(--ht-primary)]";
  return (
    <section id="reservation" className="border-y border-slate-200 bg-[#fbf7f1] py-16 lg:py-20">
      <div className={wrap}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Heading eyebrow="Your reservation">
            Already <em>booked?</em>
          </Heading>
          <p className="text-[15px] text-slate-500">Access your journey details quickly.</p>
        </div>
        <form action={lookupBookingAction} className="mt-10 grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <input type="hidden" name="lang" value="en" />
          <label className="block">
            <span className="mb-2 block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ht-primary)]">Booking reference</span>
            <span className={field}>
              <Ticket className="h-5 w-5 shrink-0 text-[var(--ht-primary)]" />
              <input name="reference" required dir="ltr" placeholder="e.g. REQ-ABC123" className="w-full bg-transparent uppercase outline-none placeholder:normal-case placeholder:text-slate-400" />
            </span>
          </label>
          <label className="block">
            <span className="mb-2 block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ht-primary)]">Email you booked with</span>
            <span className={field}>
              <User className="h-5 w-5 shrink-0 text-[var(--ht-primary)]" />
              <input name="email" type="email" required dir="ltr" placeholder="name@example.com" className="w-full bg-transparent outline-none placeholder:text-slate-400" />
            </span>
          </label>
          <button
            type="submit"
            className="flex h-14 items-center justify-center gap-2 rounded-full bg-[var(--ht-gold)] px-10 text-[15px] font-semibold text-white transition hover:bg-[var(--ht-gold-hover)]"
          >
            <Briefcase className="h-4 w-4" /> Manage Booking
          </button>
        </form>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------ */

export function ArriveSection() {
  const lines = ["Arrive", "somewhere", "meaningful."];
  const text = lines.map((l, i) => (
    <span key={l} className="block">
      {l}
      {i === 2 ? "" : ""}
    </span>
  ));
  return (
    <section id="stations" className="bg-white py-20 lg:py-28">
      <div className={wrap}>
        <div className="font-mono text-[12px] uppercase tracking-[0.2em] text-slate-500">05 / The stations</div>

        {/* Desktop: oversized headline running over the photograph, grey outside it and white on it. */}
        <div className="relative mt-4 hidden min-h-[640px] lg:block">
          <div className="absolute right-0 top-0 h-[560px] w-[82%] overflow-hidden rounded-r-[56px] rounded-tl-[56px]">
            <Image src="/design/arcade.jpg" alt="Station colonnade with a high-speed train" fill sizes="1020px" className="object-cover object-center" />
          </div>
          <h2 className="relative z-10 pt-8 font-[family-name:var(--font-inter)] text-[clamp(4rem,8.6vw,8rem)] font-bold uppercase leading-[0.98] tracking-[-0.04em] text-[#e4e4e4]">
            {text}
          </h2>
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 z-20 pt-8 font-[family-name:var(--font-inter)] text-[clamp(4rem,8.6vw,8rem)] font-bold uppercase leading-[0.98] tracking-[-0.04em] text-white [clip-path:inset(0_0_0_17.6%)]"
          >
            {text}
          </div>
          <div className="absolute bottom-0 left-0 z-30">
            <div className="w-[min(520px,42vw)] rounded-[36px] bg-white pb-2 pr-3 pt-3">
              <div className="relative aspect-[2.5/1] overflow-hidden rounded-[28px]">
                <Image src="/design/sunset.jpg" alt="A high-speed train at sunset" fill sizes="520px" className="object-cover" />
              </div>
            </div>
            <div className="mt-3 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-600">
              Makkah — Jeddah — KAEC — Madinah
            </div>
          </div>
        </div>

        {/* Mobile / tablet */}
        <div className="mt-6 lg:hidden">
          <h2 className="font-[family-name:var(--font-inter)] text-[clamp(2.6rem,12vw,4.6rem)] font-bold uppercase leading-[0.98] tracking-[-0.04em] text-[var(--ht-primary)]">
            {text}
          </h2>
          <div className="relative mt-8 aspect-[4/3] overflow-hidden rounded-[32px]">
            <Image src="/design/arcade.jpg" alt="Station colonnade with a high-speed train" fill sizes="100vw" className="object-cover" />
          </div>
          <div className="relative mt-5 aspect-[2.5/1] overflow-hidden rounded-[24px]">
            <Image src="/design/sunset.jpg" alt="A high-speed train at sunset" fill sizes="100vw" className="object-cover" />
          </div>
          <div className="mt-3 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-600">
            Makkah — Jeddah — KAEC — Madinah
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------ */

const FAQS = [
  {
    q: "How do I book a Haramain train ticket?",
    a: "Choose your stations, travel dates and passengers, then pick a train and enter each passenger's details. Pay securely by card. Once your payment is confirmed we purchase your tickets and email them to you.",
  },
  {
    q: "Which stations does Haramain Trains serve?",
    a: "Makkah, Madinah, Jeddah (Al-Sulaimaniyah), King Abdulaziz International Airport in Jeddah, and King Abdullah Economic City (KAEC).",
  },
  {
    q: "Can I change my booking?",
    a: "Open Manage Booking with your booking reference and email to see your booking. If you need a change or a cancellation, contact us as soon as you can. What is possible depends on the train operator's rules and how close departure is.",
  },
  {
    q: "What baggage can I bring?",
    a: "Baggage allowances follow the train operator's rules. Please read our Passenger Guidelines for the current allowance before you travel.",
  },
  {
    q: "What is the difference between Economy and Business?",
    a: "Economy offers comfortable seating in a spacious cabin and is ideal for families. Business adds premium seating, extra comfort and more space. Prices for both classes are shown when you search.",
  },
  {
    q: "How early should I arrive at the station?",
    a: "We recommend arriving 45 to 60 minutes before departure. Boarding gates close 15 minutes before the train leaves.",
  },
];

export function FaqDesignSection() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="relative isolate overflow-hidden bg-white py-20 lg:py-28">
      <Image src="/design/comfort.jpg" alt="" fill sizes="100vw" className="-z-20 object-cover opacity-[0.08] blur-sm" />
      <div className="mx-auto max-w-[1000px] px-5 sm:px-8">
        <Heading eyebrow="Help center" center>
          Frequently asked
          <br />
          <em>questions</em>
        </Heading>
        <div className="mt-12 rounded-[40px] bg-white/80 px-6 py-4 shadow-[0_20px_60px_-24px_rgba(6,35,56,0.25)] backdrop-blur sm:px-12">
          {FAQS.map((f, i) => (
            <div key={f.q} className="border-b border-slate-200 last:border-b-0">
              <button
                type="button"
                onClick={() => setOpen(open === i ? null : i)}
                aria-expanded={open === i}
                className="flex w-full items-center justify-between gap-6 py-6 text-left text-[16px] font-medium text-[#0d1f1a]"
              >
                {f.q}
                <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${open === i ? "rotate-180" : ""}`} />
              </button>
              {open === i && <p className="pb-6 pr-10 text-[15px] leading-7 text-slate-600">{f.a}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------ */

export function CtaBand() {
  return (
    <section className="relative isolate overflow-hidden py-28 text-center lg:py-40">
      <Image src="/design/sunset.jpg" alt="" fill sizes="100vw" className="-z-20 object-cover" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#5a3410]/80 via-[#6b3f12]/75 to-[#4a2a0c]/85" />
      <div className={wrap}>
        <div className="ht-eyebrow text-[#f0dcc0]/80">Makkah to Madinah</div>
        <h2 className="ht-display ht-em-white mt-6 text-[clamp(2.4rem,6.4vw,5.6rem)] font-medium text-[#fbf7f1]">
          Your journey
          <br />
          <em className="text-[#fbf7f1]">starts here</em>
        </h2>
        <p className="mt-6 text-[17px] text-white/75">Book your next journey between the Holy Cities.</p>
        <Link
          href="/#booking"
          className="mt-8 inline-flex items-center gap-3 rounded-full bg-white px-14 py-4 text-[15px] font-semibold text-[var(--ht-primary)] transition hover:bg-[#fbf7f1]"
          style={{ color: NAVY }}
        >
          Search Trains <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
