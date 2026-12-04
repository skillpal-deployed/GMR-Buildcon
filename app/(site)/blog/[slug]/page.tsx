import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Icon from "@/components/Icon";
import PostCard from "@/components/PostCard";
import { getPostBySlug, getAdjacentPosts, getRecentPosts, type Post } from "@/lib/data";
import { formatDate, trimWords, renderContentHtml, stripHtml } from "@/lib/format";
import { hasImage } from "@/lib/images";
import { getSession } from "@/lib/session";
import { SITE_URL } from "@/lib/config";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

// Published posts are public; drafts are visible only to a signed-in admin (preview).
async function loadPost(slug: string): Promise<Post | null> {
  const post = await getPostBySlug(slug);
  if (!post) return null;
  if (post.status === "published") return post;
  return (await getSession()) ? post : null;
}

function describe(post: Post): string {
  return (
    post.metaDescription?.trim() ||
    post.excerpt?.trim() ||
    trimWords(stripHtml(post.content), 30)
  );
}

const absolute = (url: string) => (/^https?:\/\//i.test(url) ? url : `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`);

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const post = await loadPost(slug);
  if (!post) return { title: "Article" };

  const url = `${SITE_URL}/blog/${post.slug}`;
  const seoTitle = post.seoTitle?.trim();
  const description = describe(post);
  const images = hasImage(post.featuredImage)
    ? [{ url: absolute(post.featuredImage as string), alt: post.featuredImageAlt || post.title }]
    : undefined;

  return {
    // A custom SEO title is used exactly as written; otherwise "Title — GMR Buildcon".
    title: seoTitle ? { absolute: seoTitle } : post.title,
    description,
    keywords: post.focusKeyword ? [post.focusKeyword] : undefined,
    alternates: { canonical: post.canonicalUrl?.trim() || url },
    robots: post.noindex || post.status !== "published" ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "article",
      url,
      siteName: "GMR Buildcon",
      title: seoTitle || post.title,
      description,
      publishedTime: post.publishedAt.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      authors: post.author ? [post.author] : undefined,
      images,
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title: seoTitle || post.title,
      description,
      images: images?.map((i) => i.url),
    },
  };
}

function jsonLd(post: Post) {
  const url = `${SITE_URL}/blog/${post.slug}`;
  const data = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: describe(post),
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    image: hasImage(post.featuredImage) ? [absolute(post.featuredImage as string)] : undefined,
    datePublished: post.publishedAt.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    author: { "@type": post.author === "GMR Buildcon" ? "Organization" : "Person", name: post.author || "GMR Buildcon" },
    publisher: {
      "@type": "Organization",
      name: "GMR Buildcon",
      logo: { "@type": "ImageObject", url: `${SITE_URL}/assets/images/logo.png` },
    },
    keywords: post.focusKeyword || undefined,
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export default async function PostPage({ params }: Params) {
  const { slug } = await params;
  const post = await loadPost(slug);
  if (!post) notFound();

  const { prev, next } = await getAdjacentPosts(post);
  const related = await getRecentPosts(3, post.id);

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(post) }} />
      {post.status !== "published" && (
        <div style={{ position: "fixed", left: 0, right: 0, bottom: "var(--callbar-h, 0px)", zIndex: 1000, background: "#f6e9cf", color: "#8a5a12", textAlign: "center", padding: ".6rem", fontWeight: 600, boxShadow: "0 -2px 10px rgba(0,0,0,.1)" }}>
          Draft preview — only admins can see this page.
        </div>
      )}
      <section className="page-hero">
        <div className="container container--wide">
          <div className="page-hero__inner" style={{ maxWidth: "820px" }}>
            <nav className="breadcrumb">
              <Link href="/">Home</Link> / <Link href="/blog">Blog</Link> /{" "}
              <span>{trimWords(post.title, 6)}</span>
            </nav>
            <h1>{post.title}</h1>
            <div className="single-post__meta" style={{ color: "rgba(255,255,255,.75)" }}>
              <span>
                <Icon name="clock" size={16} /> {formatDate(post.publishedAt)}
              </span>
              {post.author ? (
                <>
                  <span>•</span>
                  <span>{post.author}</span>
                </>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {hasImage(post.featuredImage) ? (
            <div
              className="reveal"
              style={{
                maxWidth: "980px",
                margin: "0 auto clamp(2rem,5vw,3.5rem)",
                borderRadius: "var(--radius-lg)",
                overflow: "hidden",
                boxShadow: "var(--shadow)",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.featuredImage as string}
                alt={post.featuredImageAlt || post.title}
                style={{ width: "100%", height: "auto", display: "block" }}
              />
            </div>
          ) : null}

          <div
            className="single-post entry-content reveal"
            dangerouslySetInnerHTML={{ __html: renderContentHtml(post.content) }}
          />

          <div className="single-post post-pagination">
            {prev ? (
              <Link className="btn btn--outline" href={`/blog/${prev.slug}`}>
                &larr; Previous
              </Link>
            ) : (
              <span></span>
            )}
            {next ? (
              <Link className="btn btn--outline" href={`/blog/${next.slug}`}>
                Next &rarr;
              </Link>
            ) : (
              <span></span>
            )}
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section section--cream">
          <div className="container container--wide">
            <div className="section-head center reveal">
              <span className="eyebrow">Keep Reading</span>
              <h2 className="h-lg">Related articles</h2>
            </div>
            <div className="grid post-grid">
              {related.map((p, i) => (
                <PostCard key={p.id} post={p} delay={i + 1} />
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
