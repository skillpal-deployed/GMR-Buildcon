"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import type { Short } from "@/lib/youtube";

// Reverse-gliding strip of YouTube Shorts; a click plays the short in a
// lightbox (privacy-enhanced youtube-nocookie embed) instead of leaving the site.
export default function ShortsReel({ shorts }: { shorts: Short[] }) {
  const [active, setActive] = useState<Short | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastTrigger = useRef<HTMLElement | null>(null);
  const loop = [...shorts, ...shorts];

  useEffect(() => {
    if (!active) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      lastTrigger.current?.focus();
    };
  }, [active]);

  return (
    <>
      {/* .reveal lives on a wrapper whose className React never changes —
          the scroll-reveal script adds .is-visible to it directly. */}
      <div className="reveal">
        <div
          className={"yt-marquee" + (active ? " is-paused" : "")}
          style={{ "--yt-dur": `${Math.max(shorts.length, 4) * 6}s` } as React.CSSProperties}
        >
          <ul className="yt-track">
            {loop.map((s, i) => {
              const hidden = i >= shorts.length;
              return (
                <li className="yt-card" key={`${s.id}-${i}`} aria-hidden={hidden || undefined}>
                  <a
                    href={`https://www.youtube.com/shorts/${s.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={hidden ? -1 : undefined}
                    aria-label={`Play video: ${s.title || "GMR Buildcon short"}`}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey) return; // let new-tab clicks through
                      e.preventDefault();
                      lastTrigger.current = e.currentTarget;
                      setActive(s);
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`https://i.ytimg.com/vi/${s.id}/oar2.jpg`}
                      alt=""
                      width={1080}
                      height={1920}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="yt-card__play" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="22" height="22">
                        <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
                      </svg>
                    </span>
                    <span className="yt-card__meta">
                      {s.title ? <span className="yt-card__title">{s.title}</span> : null}
                      {s.views ? <span className="yt-card__views">{s.views}</span> : null}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {active ? (
        <div
          className="yt-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={active.title || "Video"}
          onClick={() => setActive(null)}
        >
          <div className="yt-lightbox__frame" onClick={(e) => e.stopPropagation()}>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${active.id}?autoplay=1&rel=0&playsinline=1&modestbranding=1`}
              title={active.title || "GMR Buildcon short"}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
          <button ref={closeRef} type="button" className="yt-lightbox__close" onClick={() => setActive(null)} aria-label="Close video">
            <Icon name="close" size={22} />
          </button>
        </div>
      ) : null}
    </>
  );
}
