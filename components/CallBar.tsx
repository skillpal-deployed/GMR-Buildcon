"use client";

import { useEffect, useState } from "react";
import Icon from "./Icon";
import { site } from "@/lib/config";

const KEY = "gmr-call-popup-closed";

// Floating "call for enquiry" popup, bottom-right on every public page.
// Slides in shortly after load; × shrinks it to a round call button
// (remembered for the browser session).
export default function CallBar() {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let closed = false;
    try {
      closed = sessionStorage.getItem(KEY) === "1";
    } catch {
      /* storage blocked — just show it */
    }
    setReady(true);
    if (closed) return;
    const t = setTimeout(() => setOpen(true), 1500);
    return () => clearTimeout(t);
  }, []);

  function close() {
    setOpen(false);
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {
      /* ignore */
    }
  }

  const tel = `tel:${site.phoneLink}`;

  return (
    <div className={"call-pop" + (ready ? " is-ready" : "") + (open ? " is-open" : "")}>
      <aside className="call-pop__card" aria-label="Call for enquiry" aria-hidden={!open}>
        <button type="button" className="call-pop__close" onClick={close} aria-label="Close" tabIndex={open ? 0 : -1}>
          ×
        </button>
        <div className="call-pop__head">
          <span className="call-pop__avatar" aria-hidden="true">
            <Icon name="phone" size={20} />
          </span>
          <div>
            <strong>Enquire now</strong>
            <span className="call-pop__status">
              <span className="call-pop__dot" aria-hidden="true" /> GMR Buildcon sales team
            </span>
          </div>
        </div>
        <p>Prices, floor plans or a site visit at Redwood Utopia — talk to us directly.</p>
        <a className="call-pop__btn" href={tel} tabIndex={open ? 0 : -1}>
          <Icon name="phone" size={18} /> Call {site.phone}
        </a>
      </aside>

      <a
        className="call-pop__fab"
        href={tel}
        aria-label={`Call ${site.phone} for enquiry`}
        title={`Call ${site.phone}`}
        tabIndex={open ? -1 : 0}
      >
        <Icon name="phone" size={26} />
      </a>
    </div>
  );
}
