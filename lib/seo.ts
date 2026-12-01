// Yoast-style SEO analysis for blog posts. Pure functions (no DOM), so the
// admin editor can run it live in the browser.

export const SITE_TITLE_SUFFIX = " — GMR Buildcon";
export const TITLE_MIN = 30;
export const TITLE_MAX = 60;
export const DESC_MIN = 120;
export const DESC_MAX = 160;

export type SeoInput = {
  title: string;
  seoTitle: string;
  metaDescription: string;
  slug: string;
  focusKeyword: string;
  content: string; // HTML
  excerpt: string;
  featuredImage: string;
  featuredImageAlt: string;
};

export type SeoStatus = "good" | "ok" | "bad";
export type SeoCheck = { id: string; status: SeoStatus; message: string };
export type SeoResult = { score: number; status: SeoStatus; checks: SeoCheck[]; words: number };

/* ---------- text helpers ---------- */

function decode(s: string): string {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

export function htmlToText(html: string): string {
  return decode((html || "").replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

export function wordCount(text: string): number {
  return text ? text.split(/\s+/).filter(Boolean).length : 0;
}

function slugifyLoose(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Counts whole-phrase, case-insensitive matches of the keyword in the text.
export function countKeyword(text: string, keyword: string): number {
  const k = keyword.trim().toLowerCase();
  if (!k) return 0;
  const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  const re = new RegExp(`(^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`, "g");
  return (text.toLowerCase().match(re) || []).length;
}

const has = (text: string, keyword: string) => countKeyword(text, keyword) > 0;

/* ---------- derived values shown in the editor ---------- */

export function effectiveTitle(input: Pick<SeoInput, "title" | "seoTitle">): string {
  const custom = input.seoTitle.trim();
  if (custom) return custom;
  const t = input.title.trim();
  return t ? t + SITE_TITLE_SUFFIX : "";
}

export function effectiveDescription(
  input: Pick<SeoInput, "metaDescription" | "excerpt" | "content">
): string {
  const custom = input.metaDescription.trim();
  if (custom) return custom;
  const fallback = input.excerpt.trim() || htmlToText(input.content);
  return fallback.length > DESC_MAX ? fallback.slice(0, DESC_MAX - 1).trimEnd() + "…" : fallback;
}

/* ---------- analysis ---------- */

export function analyzeSeo(input: SeoInput): SeoResult {
  const checks: SeoCheck[] = [];
  const add = (id: string, status: SeoStatus, message: string) =>
    checks.push({ id, status, message });

  const html = input.content || "";
  const text = htmlToText(html);
  const words = wordCount(text);
  const kw = input.focusKeyword.trim();
  const title = effectiveTitle(input);
  const desc = input.metaDescription.trim();

  const firstPara = htmlToText((html.match(/<p[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || "") || text.split(/\s+/).slice(0, 60).join(" ");
  const headings = [...html.matchAll(/<h[2-4][^>]*>([\s\S]*?)<\/h[2-4]>/gi)].map((m) => htmlToText(m[1]));
  const images = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const imagesNoAlt = images.filter((tag) => !/\balt\s*=\s*"[^"]*\S[^"]*"/i.test(tag)).length;
  const hrefs = [...html.matchAll(/<a\b[^>]*href\s*=\s*"([^"]*)"/gi)].map((m) => m[1]);
  const internal = hrefs.filter((h) => h.startsWith("/") || /gmrbuildcon\.com/i.test(h)).length;
  const outbound = hrefs.filter((h) => /^https?:\/\//i.test(h) && !/gmrbuildcon\.com/i.test(h)).length;
  const paragraphs = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => wordCount(htmlToText(m[1])));

  // Focus keyword
  if (!kw) {
    add("keyword", "bad", "Set a focus keyword — the main phrase people would search to find this post.");
  } else {
    add("kw-title", has(title, kw) ? "good" : "bad",
      has(title, kw) ? "Focus keyword appears in the SEO title." : "Add the focus keyword to the SEO title.");
    add("kw-desc", !desc ? "bad" : has(desc, kw) ? "good" : "ok",
      !desc ? "Write a meta description that includes the focus keyword."
        : has(desc, kw) ? "Focus keyword appears in the meta description."
        : "Add the focus keyword to the meta description.");
    const inSlug = input.slug.includes(slugifyLoose(kw));
    add("kw-slug", inSlug ? "good" : "ok",
      inSlug ? "Focus keyword appears in the URL." : "Include the focus keyword in the URL (slug).");
    add("kw-intro", has(firstPara, kw) ? "good" : "bad",
      has(firstPara, kw) ? "Focus keyword appears in the first paragraph." : "Use the focus keyword in the first paragraph.");
    const inHeading = headings.some((h) => has(h, kw));
    add("kw-heading", inHeading ? "good" : "ok",
      inHeading ? "Focus keyword appears in a subheading." : "Use the focus keyword in at least one subheading (H2/H3).");
    const n = countKeyword(text, kw);
    const density = words ? ((n * kw.split(/\s+/).length) / words) * 100 : 0;
    const d = density.toFixed(1);
    if (words < 50) add("kw-density", "ok", `Focus keyword used ${n}×. Write more content to judge keyword density.`);
    else if (density < 0.5) add("kw-density", "ok", `Focus keyword used ${n}× (${d}%). Use it a bit more often (aim for 0.5–2.5%).`);
    else if (density <= 2.5) add("kw-density", "good", `Keyword density is ${d}% — great.`);
    else add("kw-density", "bad", `Keyword density is ${d}% — that's keyword stuffing. Use it less often.`);
  }

  // Length & structure
  if (words >= 600) add("length", "good", `${words} words — good length for ranking.`);
  else if (words >= 300) add("length", "ok", `${words} words. Posts of 600+ words usually rank better.`);
  else add("length", "bad", `Only ${words} words. Write at least 300 words.`);

  if (words > 300 && headings.length === 0)
    add("headings", "bad", "Break the text up with subheadings (H2/H3).");
  else if (headings.length) add("headings", "good", `Uses ${headings.length} subheading${headings.length > 1 ? "s" : ""}.`);

  const longParas = paragraphs.filter((w) => w > 150).length;
  if (longParas) add("paragraphs", "ok", `${longParas} paragraph${longParas > 1 ? "s are" : " is"} over 150 words — split for readability.`);

  // Title & description length
  if (!title) add("title-len", "bad", "Add a title.");
  else if (title.length > TITLE_MAX) add("title-len", "ok", `SEO title is ${title.length} characters — Google will cut it off after ~${TITLE_MAX}.`);
  else if (title.length < TITLE_MIN) add("title-len", "ok", `SEO title is short (${title.length} characters). Aim for ${TITLE_MIN}–${TITLE_MAX}.`);
  else add("title-len", "good", `SEO title length is good (${title.length} characters).`);

  if (!desc) add("desc-len", "bad", "No meta description — Google will pick random text from the page.");
  else if (desc.length > DESC_MAX) add("desc-len", "ok", `Meta description is ${desc.length} characters — it'll be cut off after ~${DESC_MAX}.`);
  else if (desc.length < DESC_MIN) add("desc-len", "ok", `Meta description is short (${desc.length}). Aim for ${DESC_MIN}–${DESC_MAX} characters.`);
  else add("desc-len", "good", `Meta description length is good (${desc.length} characters).`);

  // Images
  if (!input.featuredImage.trim()) add("featured", "bad", "Add a featured image — it's shown when the post is shared.");
  else if (!input.featuredImageAlt.trim()) add("featured-alt", "bad", "Add alt text to the featured image.");
  else add("featured", "good", "Featured image has alt text.");
  if (images.length === 0) add("images", "ok", "Add at least one image inside the post.");
  else if (imagesNoAlt) add("images", "bad", `${imagesNoAlt} image${imagesNoAlt > 1 ? "s are" : " is"} missing alt text.`);
  else add("images", "good", "All images in the post have alt text.");

  // Links
  add("internal", internal ? "good" : "ok",
    internal ? `${internal} internal link${internal > 1 ? "s" : ""} (e.g. to a project or another post).`
      : "Link to another page on your site (a project, contact page or another post).");
  add("outbound", outbound ? "good" : "ok",
    outbound ? `${outbound} outbound link${outbound > 1 ? "s" : ""}.` : "Consider linking to a trustworthy external source.");

  const points = checks.reduce((s, c) => s + (c.status === "good" ? 1 : c.status === "ok" ? 0.5 : 0), 0);
  const score = checks.length ? Math.round((points / checks.length) * 100) : 0;
  const status: SeoStatus = score >= 80 ? "good" : score >= 50 ? "ok" : "bad";
  const order: Record<SeoStatus, number> = { bad: 0, ok: 1, good: 2 };
  checks.sort((a, b) => order[a.status] - order[b.status]);
  return { score, status, checks, words };
}
