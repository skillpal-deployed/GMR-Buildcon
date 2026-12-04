import { unstable_cache } from "next/cache";
import { site } from "./config";
import { BROWSER_HEADERS, getHtml } from "./fetch-html";

// Latest posts from the public Instagram profile, read from Instagram's own
// profile-embed page (no API token needed). Cached for an hour; if Instagram
// is unreachable or changes its markup we fall back to a bundled snapshot so
// the homepage section is never empty.

export type IgPost = {
  code: string; // shortcode → https://www.instagram.com/p/{code}/
  image: string;
  width: number;
  height: number;
  caption: string;
  takenAt: number; // unix seconds
  kind: "image" | "video" | "carousel";
};

const FALLBACK: IgPost[] = [
  {
    code: "DgfL8TqCZQc",
    image: "/assets/instagram/DgfL8TqCZQc.jpg",
    width: 640,
    height: 800,
    caption:
      "Bachpan deserves more than screens! 🌿 Outdoor games and lush green gardens at Redwood Utopia, Jagatpura, Jaipur, for happier childhood memories.",
    takenAt: 1796302808,
    kind: "image",
  },
  {
    code: "DgcnJ8kiQud",
    image: "/assets/instagram/DgcnJ8kiQud.jpg",
    width: 640,
    height: 800,
    caption: "A beautiful home is one thing. Choosing the right one is another.",
    takenAt: 1796216412,
    kind: "image",
  },
  {
    code: "DgNKYpnipFr",
    image: "/assets/instagram/DgNKYpnipFr.jpg",
    width: 640,
    height: 800,
    caption:
      "Sapno Se Seedha, Apne Address Tak! 🏡 Explore 2 & 3 BHK flats in Jagatpura, Jaipur at Redwood Utopia by GMR Buildcon.",
    takenAt: 1795698013,
    kind: "image",
  },
  {
    code: "DgHP94_jmZX",
    image: "/assets/instagram/DgHP94_jmZX.jpg",
    width: 640,
    height: 800,
    caption: "Find your dream home with thoughtfully designed apartments in Jaipur. 🏡",
    takenAt: 1795499612,
    kind: "image",
  },
  {
    code: "DgG3JXrGo30",
    image: "/assets/instagram/DgG3JXrGo30.jpg",
    width: 640,
    height: 800,
    caption: "Find your perfect space with thoughtfully designed apartments in Jaipur.",
    takenAt: 1795486598,
    kind: "image",
  },
  {
    code: "DgFckSMiMLz",
    image: "/assets/instagram/DgFckSMiMLz.jpg",
    width: 640,
    height: 800,
    caption:
      "A home isn’t just about finding the right space. It’s about finding the right fit for your life.",
    takenAt: 1795439110,
    kind: "image",
  },
];

const HEADERS: Record<string, string> = {
  ...BROWSER_HEADERS,
  "Sec-Fetch-Dest": "iframe",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "cross-site",
};

/** First paragraph of a caption, without hashtags. */
export function cleanCaption(text: string): string {
  const first = (text || "").split(/\n\s*\n/)[0] || "";
  return first.replace(/#\S+/g, "").replace(/\s+/g, " ").trim();
}

type Json = unknown;

function findString(v: Json, needle: string): string | null {
  if (typeof v === "string") return v.includes(needle) ? v : null;
  if (v && typeof v === "object") {
    for (const k of Object.keys(v as Record<string, Json>)) {
      const hit = findString((v as Record<string, Json>)[k], needle);
      if (hit) return hit;
    }
  }
  return null;
}

/** Pull the post list out of the profile-embed HTML. Returns [] when the format is not recognised. */
export function parseEmbedHtml(html: string): IgPost[] {
  const scripts = Array.from(html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g), (m) => m[1]);
  const script = scripts.find((t) => t.includes("graphql_media"));
  if (!script) return [];

  // The data sits in a JSON string inside `s.handle({...});`
  const start = script.indexOf("s.handle(");
  if (start < 0) return [];
  const from = start + "s.handle(".length;
  let payload: Json = null;
  for (let end = script.lastIndexOf(");"); end > from; end = script.lastIndexOf(");", end - 1)) {
    try {
      payload = JSON.parse(script.slice(from, end));
      break;
    } catch {
      /* keep trying shorter slices */
    }
  }
  const inner = findString(payload, "graphql_media");
  if (!inner) return [];

  let ctx: { graphql_media?: { shortcode_media?: Record<string, any> }[] } | undefined;
  try {
    ctx = (JSON.parse(inner) as { context?: typeof ctx }).context;
  } catch {
    return [];
  }

  const out: IgPost[] = [];
  for (const item of ctx?.graphql_media || []) {
    const m = item?.shortcode_media;
    if (!m?.shortcode) continue;
    const resources: { config_width: number; config_height: number; src: string }[] =
      Array.isArray(m.display_resources) ? m.display_resources : [];
    const pick = resources.find((r) => r.config_width >= 640) || resources[resources.length - 1];
    const image = pick?.src || m.display_url;
    if (typeof image !== "string" || !/^https:\/\//.test(image)) continue;
    out.push({
      code: String(m.shortcode),
      image,
      width: pick?.config_width || m.dimensions?.width || 640,
      height: pick?.config_height || m.dimensions?.height || 800,
      caption: cleanCaption(m.edge_media_to_caption?.edges?.[0]?.node?.text || ""),
      takenAt: Number(m.taken_at_timestamp) || 0,
      kind: m.is_video ? "video" : m.__typename === "GraphSidecar" ? "carousel" : "image",
    });
  }
  return out;
}

async function fetchLatest(): Promise<IgPost[]> {
  try {
    return parseEmbedHtml(await getHtml(`https://www.instagram.com/${site.instagramHandle}/embed/`, HEADERS));
  } catch {
    return [];
  }
}

const cachedLatest = unstable_cache(fetchLatest, ["instagram-feed-v2", site.instagramHandle], {
  revalidate: 3600,
});

export async function getInstagramPosts(): Promise<IgPost[]> {
  try {
    const live = await cachedLatest();
    if (live.length >= 3) return live;
  } catch {
    /* fall through */
  }
  return FALLBACK;
}
