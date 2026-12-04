"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Scroll-reveal + count-up. Elements with .reveal get .is-visible when they
// enter the viewport; [data-count] numbers count up once. A MutationObserver
// also picks up content that streams in or mounts after navigation.
export default function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    const supported = "IntersectionObserver" in window;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const io = supported
      ? new IntersectionObserver(
          (entries, obs) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                obs.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
        )
      : undefined;

    const runCount = (el: HTMLElement) => {
      const target = parseFloat(el.getAttribute("data-count") || "0");
      const suffix = el.getAttribute("data-suffix") || "";
      const decimals = (el.getAttribute("data-count") || "").split(".")[1]?.length || 0;
      const fmt = (v: number) => (decimals ? v.toFixed(decimals) : String(Math.round(v))) + suffix;
      if (reduce) {
        el.textContent = fmt(target);
        return;
      }
      const dur = 1600;
      let start: number | null = null;
      const step = (ts: number) => {
        if (start === null) start = ts;
        const p = Math.min((ts - start) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = fmt(target * eased);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const cio = supported
      ? new IntersectionObserver(
          (entries, obs) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              runCount(entry.target as HTMLElement);
              obs.unobserve(entry.target);
            });
          },
          { threshold: 0.5 }
        )
      : undefined;

    const seen = new WeakSet<Element>();
    const scan = (root: ParentNode) => {
      root.querySelectorAll<HTMLElement>(".reveal:not(.is-visible)").forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        if (io) io.observe(el);
        else el.classList.add("is-visible");
      });
      root.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        cio?.observe(el);
      });
    };

    scan(document);

    const mo = new MutationObserver((records) => {
      for (const r of records) {
        r.addedNodes.forEach((n) => {
          if (n.nodeType !== 1) return;
          const el = n as HTMLElement;
          if (el.matches?.(".reveal, [data-count]") && el.parentNode) scan(el.parentNode);
          else scan(el);
        });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      io?.disconnect();
      cio?.disconnect();
    };
  }, [pathname]);

  return null;
}
