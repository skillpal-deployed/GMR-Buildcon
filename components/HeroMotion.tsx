"use client";

import { useEffect } from "react";

// Drives the hero image as the page scrolls: --p (0→1) widens the framed
// render to full-bleed, --q (0→1) parallax-shifts the photo inside it.
export default function HeroMotion() {
  useEffect(() => {
    const el = document.querySelector<HTMLElement>("[data-hero-showcase]");
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const rect = el.getBoundingClientRect();
      const start = rect.top + window.scrollY;
      const range = Math.max(260, start - vh * 0.2);
      const p = Math.min(1, Math.max(0, window.scrollY / range));
      const q = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
      el.style.setProperty("--p", p.toFixed(4));
      el.style.setProperty("--q", q.toFixed(4));
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return null;
}
