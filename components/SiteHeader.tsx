"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./Icon";
import { site, primaryNav, PRIMARY_PROJECT_SLUG } from "@/lib/config";

const PROJECT_URL = `/projects/${PRIMARY_PROJECT_SLUG}`;

// Text that rolls up to a copy of itself on hover.
function Roll({ text }: { text: string }) {
  return (
    <span className="roll" data-text={text}>
      <span>{text}</span>
    </span>
  );
}

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const pathname = usePathname();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  // Frosted bar once scrolled; slides away on scroll down, back on scroll up.
  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      setScrolled(y > 24);
      if (Math.abs(y - lastY) > 6) {
        setHidden(y > lastY && y > 220);
        lastY = y;
      }
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the menu on navigation.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // While open: lock page scroll, move focus into the menu, close on Escape.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => firstLinkRef.current?.focus({ preventScroll: true }), 450);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const cls =
    "site-header" +
    (scrolled ? " is-scrolled" : "") +
    (hidden && !open ? " is-hidden" : "") +
    (open ? " menu-open" : "");

  return (
    <>
      <header className={cls} id="site-header">
        <div className="container container--wide">
          <div className="site-header__bar">
            <div className="hdr-group hdr-group--left">
              <button
                ref={toggleRef}
                type="button"
                className="hpill hpill--solid hdr-menu"
                aria-expanded={open}
                aria-controls="site-menu"
                onClick={() => setOpen((v) => !v)}
              >
                <span className="hdr-burger" aria-hidden="true">
                  <i />
                  <i />
                </span>
                <Roll text={open ? "Close" : "Menu"} />
              </button>
              <Link className="hpill hdr-wide" href={PROJECT_URL}>
                <Roll text="Redwood Utopia" />
              </Link>
              <Link className="hpill hdr-wide" href="/contact">
                <Roll text="Site visit" />
              </Link>
            </div>

            <Link className="brand" href="/" aria-label={`${site.name} — Home`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="brand__logo"
                src="/assets/images/logo.png"
                alt="GMR Buildcon — Where Everything Begins"
                width={258}
                height={145}
                fetchPriority="high"
              />
            </Link>

            <div className="hdr-group hdr-group--right">
              <a
                className="hcircle hdr-wide"
                href={site.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GMR Buildcon on Instagram"
                title="Instagram"
              >
                <Icon name="instagram" size={18} />
              </a>
              <a
                className="hcircle hdr-mid"
                href={site.brochure}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Download brochure"
                title="Download brochure"
              >
                <Icon name="download" size={18} />
              </a>
              <a
                className="hpill hpill--gold hdr-call"
                href={`tel:${site.phoneLink}`}
                aria-label={`Request a call: ${site.phone}`}
              >
                <Icon name="phone" size={16} />
                <Roll text="Request a call" />
              </a>
            </div>
          </div>
        </div>
      </header>

      <div
        className={"menu-overlay" + (open ? " is-open" : "")}
        id="site-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        aria-hidden={!open}
        inert={!open}
      >
        <div className="menu-overlay__bg" aria-hidden="true" />
        <div className="container container--wide menu-overlay__inner">
          <nav className="menu-overlay__nav" aria-label="Primary">
            <ol>
              {primaryNav.map((item, i) => {
                const active = isActive(item.href);
                return (
                  <li key={item.href} style={{ "--i": i } as React.CSSProperties}>
                    <Link
                      ref={i === 0 ? firstLinkRef : undefined}
                      href={item.href}
                      className={active ? "is-active" : undefined}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setOpen(false)}
                    >
                      <span className="menu-overlay__num">{String(i + 1).padStart(2, "0")}</span>
                      <span className="menu-overlay__label">{item.label}</span>
                      <Icon name="arrow" size={28} className="menu-overlay__arrow" />
                    </Link>
                  </li>
                );
              })}
            </ol>
          </nav>

          <aside className="menu-overlay__aside">
            <Link className="menu-overlay__media" href={PROJECT_URL} onClick={() => setOpen(false)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/images/hero-render-960.webp" alt="" loading="lazy" />
              <span className="menu-overlay__caption">
                <span>Now selling</span>
                <strong>Redwood Utopia · Jagatpura</strong>
              </span>
            </Link>
            <div className="menu-overlay__contact">
              <div>
                <span className="menu-overlay__k">Sales</span>
                <a href={`tel:${site.phoneLink}`}>{site.phone}</a>
              </div>
              <div>
                <span className="menu-overlay__k">Email</span>
                <a href={`mailto:${site.email}`}>{site.email}</a>
              </div>
              <div>
                <span className="menu-overlay__k">Visit</span>
                <span>{site.address}</span>
              </div>
            </div>
            <div className="menu-overlay__links">
              <a className="hpill" href={site.instagram} target="_blank" rel="noopener noreferrer">
                <Icon name="instagram" size={16} /> <Roll text="Instagram" />
              </a>
              <a className="hpill" href={site.brochure} target="_blank" rel="noopener noreferrer">
                <Icon name="download" size={16} /> <Roll text="Brochure" />
              </a>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
