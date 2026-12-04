// Company details — single source of truth (ported from gmr_info() in functions.php).

export const site = {
  name: "GMR Buildcon",
  tagline: "Real Estate",
  phone: "+91 9660637969",
  phoneLink: "+919660637969",
  email: "info@gmrbuildcon.com",
  address: "Jagatpura, Jaipur",
  instagram: "https://www.instagram.com/gmr_buildcon_1/",
  instagramHandle: "gmr_buildcon_1",
  youtube: "https://www.youtube.com/@gmrbuildcon",
  youtubeHandle: "gmrbuildcon",
  brochure:
    "https://drive.google.com/uc?export=download&id=1mvYolF4qDwva3NdZXIPZkH1SuMPEc9Bx",
  about:
    "A symbol of trust, quality, and innovation in real estate — crafting thoughtfully designed homes and lifestyle experiences in Jaipur.",
} as const;

// Stable slug of the flagship project — used for DB-free deep links (footer, etc.).
export const PRIMARY_PROJECT_SLUG = "redwood-utopia";

// Public site address, used for the sitemap, robots.txt and metadata.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://gmrbuildcon.com").replace(
  /\/$/,
  ""
);

// Google Tag Manager container (loaded on public pages only, not /admin).
export const GTM_ID = "GTM-K6PX7VGP";

export const primaryNav = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Projects", href: "/projects" },
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "/contact" },
];
