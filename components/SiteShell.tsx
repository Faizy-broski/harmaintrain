"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollHUD from "@/components/ScrollHUD";

interface SiteShellProps {
  children: React.ReactNode;
  lang?: "en" | "ar";
  onToggleLang?: () => void;
  onSelectTab?: (tab: "book" | "timetable" | "manage") => void;
  showScrollHUD?: boolean;
}

export default function SiteShell({
  children,
  lang: controlledLang = "en",
  onToggleLang,
  onSelectTab,
  showScrollHUD = false,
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
      className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900 selection:bg-[#006c35]/20 selection:text-[#006c35]"
    >
      {showScrollHUD && <ScrollHUD lang={lang} />}

      {/* Official Top Utility Bar */}
      <TopBar
        lang={lang}
        onToggleLang={handleToggleLang}
        onSelectTab={onSelectTab}
      />

      {/* Main Navigation Header */}
      <Navbar
        lang={lang}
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
