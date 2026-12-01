/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // /api/* is served by the Next.js route handler (app/api/[...path]) by default.
  // Only for a split deploy — Express hosted separately (Render/Railway/etc.) —
  // set API_ORIGIN and /api/* is proxied there instead.
  async rewrites() {
    const origin = process.env.API_ORIGIN;
    if (!origin) return [];
    return {
      beforeFiles: [{ source: "/api/:path*", destination: `${origin}/api/:path*` }],
    };
  },

  images: {
    // Allow featured images / gallery URLs from any https host (client pastes CDN URLs).
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
};

export default nextConfig;
