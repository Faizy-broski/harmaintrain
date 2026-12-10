"use client";

import { useEffect } from "react";

/**
 * Scroll motion for the home page, driven off markup attributes:
 *  - [data-reveal]        fades/rises in once when it enters the viewport ("clip" wipes it open instead)
 *  - [data-scrub]         gets --p (0..1, its progress through the viewport) on every frame it is visible
 *  - [data-scrub="top"]   gets --p from 0 at the top of the page to 1 once it has scrolled out
 *
 * Nothing is hidden until this runs, and nothing moves when the visitor asks for reduced motion.
 */
export function useScrollMotion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;

    // Reveal: anything already on screen is marked visible before the hiding class goes on, so the
    // first paint never flickers.
    const reveals = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    const vh = window.innerHeight;
    for (const el of reveals) if (el.getBoundingClientRect().top < vh * 0.92) el.classList.add("is-in");
    root.classList.add("motion");

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    for (const el of reveals) if (!el.classList.contains("is-in")) io.observe(el);

    // Scrub: progress through the viewport, written as a CSS variable once per frame.
    const scrubs = Array.from(document.querySelectorAll<HTMLElement>("[data-scrub]"));
    let raf = 0;
    const update = () => {
      raf = 0;
      const h = window.innerHeight;
      for (const el of scrubs) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -100 || r.top > h + 100) continue;
        const p = el.dataset.scrub === "top" ? -r.top / r.height : (h - r.top) / (h + r.height);
        el.style.setProperty("--p", Math.min(1, Math.max(0, p)).toFixed(4));
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
      root.classList.remove("motion");
    };
  }, []);
}
