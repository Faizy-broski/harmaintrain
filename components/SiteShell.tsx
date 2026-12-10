"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

interface SiteShellProps {
  children: React.ReactNode;
  lang?: "en" | "ar";
  onToggleLang?: () => void;
  onSelectTab?: (tab: "book" | "timetable" | "manage") => void;
}

export default function SiteShell({
  children,
  lang: controlledLang = "en",
  onToggleLang,
  onSelectTab,
}: SiteShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [lang, setLang] = useState<"en" | "ar">(controlledLang);

  useEffect(() => {
    setLang(controlledLang);
  }, [controlledLang]);

  const handleToggleLang = () => {
    if (onToggleLang) {
      onToggleLang();
      return;
    }
    const nextLang = lang === "en" ? "ar" : "en";
    setLang(nextLang);

    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      sp.set("lang", nextLang);
      const query = sp.toString();
      router.push(`${pathname}${query ? `?${query}` : ""}`);
    }
  };

  return (
    <div
      dir={lang === "ar" ? "rtl" : "ltr"}
      className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900 selection:bg-[#b58e4e]/25 selection:text-[#062338]"
    >
      {/* Main Navigation Header */}
      <Navbar
        lang={lang}
        onToggleLang={handleToggleLang}
        onSelectTab={onSelectTab}
      />

      {/* Main content area */}
      <main className="flex-1 w-full">
        {children}
      </main>

      {/* Official Footer */}
      <Footer lang={lang} />
    </div>
  );
}
