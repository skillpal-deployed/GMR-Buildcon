import { unstable_cache } from "next/cache";
import { site } from "./config";
import { BROWSER_HEADERS, getHtml } from "./fetch-html";

// Latest YouTube Shorts from the channel's public /shorts tab (no API key).
// Cached for six hours, with a bundled list as fallback.

export type Short = {
  id: string; // → https://www.youtube.com/shorts/{id}
  title: string;
  views: string;
};

const FALLBACK: Short[] = [
  { id: "NhQdztwJUzs", title: "Redwood Minerva — premium 3 BHK flats, Jagatpura", views: "" },
  { id: "-XecyFiz5pk", title: "Redwood Minerva — premium 3 BHK flats, Jagatpura", views: "" },
  { id: "bwW7z90lB7o", title: "Redwood Minerva — premium 3 BHK flats, Jagatpura", views: "" },
  { id: "pa0z9CuU-Lw", title: "Redwood Minerva — premium 3 BHK flats, Jagatpura", views: "" },
  { id: "te-4oj_MiMg", title: "Redwood Minerva — premium 3 BHK flats, Jagatpura", views: "" },
  { id: "_z2ehmaK128", title: "Premium 3 BHK flats — Jagatpura, Jaipur", views: "" },
];

/** "Redwood Minerva | Premium #3BHKLuxuryFlats | …" → "Redwood Minerva" */
export function cleanTitle(raw: string): string {
  const first = (raw || "").split("|")[0] || raw || "";
  return first.replace(/#/g, "").replace(/\s+/g, " ").trim();
}

export function parseShortsPage(html: string): Short[] {
  const m = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (!m) return [];
  let data: unknown;
  try {
    data = JSON.parse(m[1]);
  } catch {
    return [];
  }
  const out: Short[] = [];
  const seen = new Set<string>();
  (function walk(v: unknown) {
    if (!v || typeof v !== "object") return;
    const node = v as Record<string, any>;
    const s = node.shortsLockupViewModel;
    if (s) {
      const id: string =
        s.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId ||
        String(s.entityId || "").replace("shorts-shelf-item-", "");
      if (/^[A-Za-z0-9_-]{11}$/.test(id) && !seen.has(id)) {
        seen.add(id);
        out.push({
          id,
          title: cleanTitle(s.overlayMetadata?.primaryText?.content || ""),
          views: String(s.overlayMetadata?.secondaryText?.content || ""),
        });
      }
      return;
    }
    for (const k of Object.keys(node)) walk(node[k]);
  })(data);
  return out.slice(0, 12);
}

async function fetchShorts(): Promise<Short[]> {
  try {
    const html = await getHtml(`https://www.youtube.com/@${site.youtubeHandle}/shorts`, {
      ...BROWSER_HEADERS,
      Cookie: "CONSENT=YES+1; SOCS=CAI",
    });
    return parseShortsPage(html);
  } catch {
    return [];
  }
}

const cachedShorts = unstable_cache(fetchShorts, ["youtube-shorts-v1", site.youtubeHandle], {
  revalidate: 6 * 3600,
});

export async function getShorts(): Promise<Short[]> {
  try {
    const live = await cachedShorts();
    if (live.length >= 3) return live;
  } catch {
    /* fall through */
  }
  return FALLBACK;
}
