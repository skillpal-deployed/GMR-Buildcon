"use client";

import { useState } from "react";
import {
  DESC_MAX,
  DESC_MIN,
  TITLE_MAX,
  TITLE_MIN,
  effectiveDescription,
  effectiveTitle,
  type SeoResult,
} from "@/lib/seo";

export type SeoValues = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  seoTitle: string;
  metaDescription: string;
  focusKeyword: string;
  canonicalUrl: string;
  noindex: boolean;
};

type Editable = "seoTitle" | "metaDescription" | "focusKeyword" | "canonicalUrl" | "noindex";

const STATUS_LABEL = { good: "Good", ok: "Needs improvement", bad: "Poor" } as const;

function Meter({ length, min, max }: { length: number; min: number; max: number }) {
  const status = length === 0 ? "bad" : length > max ? "bad" : length < min ? "ok" : "good";
  return (
    <div className="seo-meter" aria-hidden="true">
      <span className={`seo-meter__bar seo-meter__bar--${status}`} style={{ width: `${Math.min(100, (length / max) * 100)}%` }} />
    </div>
  );
}

function clip(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1).trimEnd() + " …" : s;
}

export default function SeoPanel({
  values,
  analysis,
  siteHost,
  onChange,
}: {
  values: SeoValues;
  analysis: SeoResult;
  siteHost: string;
  onChange: <K extends Editable>(key: K, value: SeoValues[K]) => void;
}) {
  const [tab, setTab] = useState<"seo" | "advanced">("seo");
  const title = effectiveTitle(values);
  const desc = effectiveDescription(values);
  const slug = values.slug || "your-post-url";
  const seoTitleLen = (values.seoTitle.trim() || title).length;
  const descLen = values.metaDescription.trim().length;

  return (
    <section className="wp-box seo-box">
      <header className="wp-box__head">
        <span>SEO</span>
        <span className={`seo-score seo-score--${analysis.status}`}>
          <span className={`seo-dot seo-dot--${analysis.status}`} /> {analysis.score}/100 · {STATUS_LABEL[analysis.status]}
        </span>
      </header>

      <div className="seo-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "seo"} className={tab === "seo" ? "is-active" : ""} onClick={() => setTab("seo")}>
          SEO
        </button>
        <button type="button" role="tab" aria-selected={tab === "advanced"} className={tab === "advanced" ? "is-active" : ""} onClick={() => setTab("advanced")}>
          Advanced
        </button>
      </div>

      {tab === "seo" ? (
        <div className="wp-box__body seo-body">
          <div className="a-field">
            <label htmlFor="focusKeyword">
              Focus keyphrase
              <span className="hint"> — the main phrase people would Google, e.g. “flats in Jagatpura”</span>
            </label>
            <input
              id="focusKeyword"
              type="text"
              value={values.focusKeyword}
              onChange={(e) => onChange("focusKeyword", e.target.value)}
              placeholder="e.g. 3 BHK flats in Jagatpura"
            />
          </div>

          <div className="a-field">
            <label>Google preview</label>
            <div className="seo-snippet">
              <div className="seo-snippet__site">
                <span className="seo-snippet__fav">G</span>
                <span>
                  <strong>GMR Buildcon</strong>
                  <br />
                  <span className="seo-snippet__url">
                    {siteHost} › blog › {clip(slug, 40)}
                  </span>
                </span>
              </div>
              <div className="seo-snippet__title">{clip(title || "Your post title", TITLE_MAX + 2)}</div>
              <div className="seo-snippet__desc">
                {desc ? clip(desc, DESC_MAX + 2) : "Write a meta description to control the text Google shows here."}
              </div>
            </div>
          </div>

          <div className="a-field">
            <label htmlFor="seoTitle">
              SEO title
              <span className="hint">
                {" "}— {seoTitleLen}/{TITLE_MAX} characters. Leave blank to use “Post title — GMR Buildcon”.
              </span>
            </label>
            <input
              id="seoTitle"
              type="text"
              value={values.seoTitle}
              onChange={(e) => onChange("seoTitle", e.target.value)}
              placeholder={title || "Post title — GMR Buildcon"}
            />
            <Meter length={seoTitleLen} min={TITLE_MIN} max={TITLE_MAX} />
          </div>

          <div className="a-field">
            <label htmlFor="metaDescription">
              Meta description
              <span className="hint">
                {" "}— {descLen}/{DESC_MAX} characters (aim for {DESC_MIN}–{DESC_MAX}, include the keyphrase)
              </span>
            </label>
            <textarea
              id="metaDescription"
              value={values.metaDescription}
              onChange={(e) => onChange("metaDescription", e.target.value)}
              placeholder="A one–two sentence summary that makes people want to click."
              style={{ minHeight: "80px" }}
            />
            <Meter length={descLen} min={DESC_MIN} max={DESC_MAX} />
          </div>

          <div className="a-field">
            <label>SEO analysis</label>
            <ul className="seo-checks">
              {analysis.checks.map((c) => (
                <li key={c.id}>
                  <span className={`seo-dot seo-dot--${c.status}`} aria-label={STATUS_LABEL[c.status]} />
                  <span>{c.message}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="wp-box__body seo-body">
          <label className="a-field a-check">
            <input type="checkbox" checked={values.noindex} onChange={(e) => onChange("noindex", e.target.checked)} />
            <span>
              <strong>Hide this post from Google</strong> (noindex). It is also left out of the sitemap.
            </span>
          </label>
          <div className="a-field">
            <label htmlFor="canonicalUrl">
              Canonical URL
              <span className="hint"> — only if this article was first published on another site. Leave blank normally.</span>
            </label>
            <input
              id="canonicalUrl"
              type="text"
              value={values.canonicalUrl}
              onChange={(e) => onChange("canonicalUrl", e.target.value)}
              placeholder={`https://${siteHost}/blog/${slug}`}
            />
          </div>
        </div>
      )}
    </section>
  );
}
