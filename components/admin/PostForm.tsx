"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ImageInput from "./ImageInput";
import RichEditor from "./RichEditor";
import SeoPanel from "./SeoPanel";
import DeleteButton from "./DeleteButton";
import { analyzeSeo } from "@/lib/seo";
import { SITE_URL } from "@/lib/config";

export type PostFormValues = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  featuredImageAlt: string;
  author: string;
  status: "published" | "draft";
  publishedAt: string; // YYYY-MM-DD
  seoTitle: string;
  metaDescription: string;
  focusKeyword: string;
  canonicalUrl: string;
  noindex: boolean;
};

const EMPTY: PostFormValues = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  featuredImage: "",
  featuredImageAlt: "",
  author: "GMR Buildcon",
  status: "draft",
  publishedAt: "",
  seoTitle: "",
  metaDescription: "",
  focusKeyword: "",
  canonicalUrl: "",
  noindex: false,
};

const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export default function PostForm({
  initial,
  postId,
  notice: initialNotice,
}: {
  initial?: Partial<PostFormValues>;
  postId?: number;
  notice?: string;
}) {
  const router = useRouter();
  const [v, setV] = useState<PostFormValues>({ ...EMPTY, ...initial });
  const [savedStatus, setSavedStatus] = useState<"published" | "draft" | null>(
    postId ? (initial?.status ?? "published") : null
  );
  const [savedSlug, setSavedSlug] = useState(initial?.slug || "");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(initialNotice || "");
  const [saving, setSaving] = useState<"" | "draft" | "publish">("");
  const [editingSlug, setEditingSlug] = useState(false);
  const slugTouched = useRef(!!postId);
  const dirty = useRef(false);

  // Warn before leaving with unsaved changes (like WordPress).
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  function set<K extends keyof PostFormValues>(k: K, val: PostFormValues[K]) {
    dirty.current = true;
    setNotice("");
    setV((s) => {
      const next = { ...s, [k]: val };
      if (k === "title" && !slugTouched.current) next.slug = slugify(String(val));
      return next;
    });
  }

  const analysis = useMemo(
    () =>
      analyzeSeo({
        title: v.title,
        seoTitle: v.seoTitle,
        metaDescription: v.metaDescription,
        slug: v.slug || slugify(v.title),
        focusKeyword: v.focusKeyword,
        content: v.content,
        excerpt: v.excerpt,
        featuredImage: v.featuredImage,
        featuredImageAlt: v.featuredImageAlt,
      }),
    [v]
  );

  async function save(status: "published" | "draft") {
    if (!v.title.trim()) return setError("Add a title first.");
    if (!v.content.trim()) return setError("The post is empty — write something in the editor.");
    setSaving(status === "draft" ? "draft" : "publish");
    setError("");
    setNotice("");
    try {
      const endpoint = postId ? `/api/admin/posts/${postId}` : "/api/admin/posts";
      const payload = { ...v, status, publishedAt: v.publishedAt || undefined };
      const res = await fetch(endpoint, {
        method: postId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        post?: { id: number; slug: string; publishedAt: string };
      };
      if (!res.ok || !json.ok || !json.post) {
        setError(json.error || "Could not save. Check the fields and try again.");
        return;
      }
      dirty.current = false;
      if (!postId) {
        router.replace(`/admin/posts/${json.post.id}?saved=${status}`);
        router.refresh();
        return;
      }
      const msg = status === "draft" ? "Draft saved." : savedStatus === "published" ? "Post updated." : "Post published.";
      setV((s) => ({ ...s, status, slug: json.post!.slug, publishedAt: json.post!.publishedAt.slice(0, 10) }));
      setSavedStatus(status);
      setSavedSlug(json.post.slug);
      setNotice(msg);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving("");
    }
  }

  const isPublished = savedStatus === "published";
  const permalink = `${SITE_URL}/blog/${v.slug || "…"}`;

  return (
    <form
      className="wp-layout"
      onSubmit={(e) => {
        e.preventDefault();
        save("published");
      }}
    >
      <div className="wp-main">
        {error && <div className="a-alert a-alert--error">{error}</div>}
        {notice && (
          <div className="a-alert a-alert--success">
            {notice}{" "}
            {isPublished && savedSlug ? (
              <a href={`/blog/${savedSlug}`} target="_blank" rel="noopener noreferrer">
                View post →
              </a>
            ) : null}
          </div>
        )}

        <input
          className="wp-title"
          type="text"
          value={v.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder="Add title"
          aria-label="Post title"
        />

        <div className="wp-permalink">
          <strong>Permalink:</strong>{" "}
          {editingSlug ? (
            <>
              <span className="a-muted">{SITE_URL}/blog/</span>
              <input
                type="text"
                value={v.slug}
                autoFocus
                aria-label="Post URL slug"
                onChange={(e) => {
                  slugTouched.current = true;
                  set("slug", e.target.value);
                }}
                onBlur={() => {
                  set("slug", slugify(v.slug) || slugify(v.title));
                  setEditingSlug(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    (e.target as HTMLInputElement).blur();
                  }
                }}
              />
            </>
          ) : (
            <>
              {isPublished && savedSlug === v.slug ? (
                <a href={`/blog/${v.slug}`} target="_blank" rel="noopener noreferrer">
                  {permalink}
                </a>
              ) : (
                <span>{permalink}</span>
              )}
              <button type="button" className="a-btn a-btn--ghost a-btn--sm" onClick={() => setEditingSlug(true)}>
                Edit
              </button>
            </>
          )}
        </div>

        <RichEditor value={v.content} onChange={(html) => set("content", html)} />

        <SeoPanel
          values={{
            title: v.title,
            slug: v.slug,
            excerpt: v.excerpt,
            content: v.content,
            seoTitle: v.seoTitle,
            metaDescription: v.metaDescription,
            focusKeyword: v.focusKeyword,
            canonicalUrl: v.canonicalUrl,
            noindex: v.noindex,
          }}
          analysis={analysis}
          siteHost={SITE_HOST}
          onChange={(k, val) => set(k, val as never)}
        />
      </div>

      <aside className="wp-side">
        <section className="wp-box">
          <header className="wp-box__head">Publish</header>
          <div className="wp-box__body">
            <div className="wp-publish-row">
              <span>Status:</span>
              <strong>{savedStatus === null ? "Not saved yet" : isPublished ? "Published" : "Draft"}</strong>
            </div>
            <div className="wp-publish-row">
              <span>SEO:</span>
              <span className={`seo-score seo-score--${analysis.status}`}>
                <span className={`seo-dot seo-dot--${analysis.status}`} /> {analysis.score}/100
              </span>
            </div>
            <div className="a-field">
              <label htmlFor="publishedAt">Publish date</label>
              <input
                id="publishedAt"
                type="date"
                value={v.publishedAt}
                onChange={(e) => set("publishedAt", e.target.value)}
              />
            </div>
            <div className="a-field">
              <label htmlFor="author">Author</label>
              <input id="author" type="text" value={v.author} onChange={(e) => set("author", e.target.value)} />
            </div>
          </div>
          <footer className="wp-box__foot">
            <div className="wp-box__foot-row">
              {postId ? (
                <DeleteButton
                  endpoint={`/api/admin/posts/${postId}`}
                  confirmText={`Delete "${v.title || "this post"}" permanently? This cannot be undone.`}
                  label="Delete"
                  redirectTo="/admin/posts"
                />
              ) : (
                <span />
              )}
              {savedSlug && savedStatus ? (
                <a className="a-btn a-btn--ghost a-btn--sm" href={`/blog/${savedSlug}`} target="_blank" rel="noopener noreferrer">
                  {isPublished ? "View post" : "Preview"}
                </a>
              ) : null}
            </div>
            <div className="wp-box__foot-row">
              <button type="button" className="a-btn a-btn--ghost" disabled={!!saving} onClick={() => save("draft")}>
                {saving === "draft" ? "Saving…" : isPublished ? "Switch to draft" : "Save draft"}
              </button>
              <button type="submit" className="a-btn a-btn--gold" disabled={!!saving}>
                {saving === "publish" ? "Saving…" : isPublished ? "Update" : "Publish"}
              </button>
            </div>
          </footer>
        </section>

        <section className="wp-box">
          <header className="wp-box__head">Featured image</header>
          <div className="wp-box__body">
            <ImageInput value={v.featuredImage} onChange={(val) => set("featuredImage", val)} />
            <div className="a-field">
              <label htmlFor="featuredImageAlt">
                Alt text<span className="hint"> — describe the image (SEO)</span>
              </label>
              <input
                id="featuredImageAlt"
                type="text"
                value={v.featuredImageAlt}
                onChange={(e) => set("featuredImageAlt", e.target.value)}
                placeholder="e.g. Redwood Utopia towers in Jagatpura"
              />
            </div>
          </div>
        </section>

        <section className="wp-box">
          <header className="wp-box__head">Excerpt</header>
          <div className="wp-box__body">
            <div className="a-field">
              <textarea
                id="excerpt"
                value={v.excerpt}
                onChange={(e) => set("excerpt", e.target.value)}
                placeholder="Short summary shown on blog cards."
                style={{ minHeight: "90px" }}
                aria-label="Excerpt"
              />
            </div>
          </div>
        </section>
      </aside>
    </form>
  );
}
