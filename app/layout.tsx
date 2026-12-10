import type { Metadata } from "next";
import { headers } from "next/headers";
import { Geist, Geist_Mono, DM_Sans, Inter } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const dmSans = DM_Sans({
  variable: "--font-dm",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Haramain Trains | Independent train ticket booking, Makkah, Madinah, Jeddah",
  description:
    "Haramain Trains is an independent ticket booking service for the Makkah, Madinah, Jeddah and KAEC high-speed train. Not affiliated with Haramain High Speed Railway (HHR) or SAR.",
};

/** Colour theme by domain: sarhhr.com is forest green, every other domain navy (SITE_THEME overrides,
 * e.g. SITE_THEME=sarhhr to preview the green one anywhere). */
async function themeForRequest(): Promise<"sarhhr" | "haramain"> {
  const forced = process.env.SITE_THEME?.trim().toLowerCase();
  if (forced === "sarhhr" || forced === "haramain") return forced;
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].toLowerCase();
  return host.includes("sarhhr") ? "sarhhr" : "haramain";
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const theme = await themeForRequest();
  return (
    <html
      lang="en"
      data-theme={theme}
      className={`${geistSans.variable} ${geistMono.variable} ${dmSans.variable} ${inter.variable} h-full antialiased scroll-smooth`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
