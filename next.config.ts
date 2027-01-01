import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The stylesheet ships inside the HTML, so the first paint waits for one request instead of two.
  experimental: { inlineCss: true },
  // AVIF first (smaller than WebP), and optimized screenshots stay cached for a month.
  images: { formats: ["image/avif", "image/webp"], minimumCacheTTL: 2678400 },
  // Videos and posters are served from public/, which browsers re-check on every visit by default. Keep them for a week;
  // rename a file when its content changes.
  async headers() {
    return ["/hero/:file*", "/work/:file*"].map((source) => ({
      source, headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }],
    }));
  },
  // Targets in package.json "browserslist" are all current (Safari 16.4+, Chromium/Firefox 111+), and they ship
  // everything Next's polyfill module adds (Array.prototype.at, Object.hasOwn, ...), so it is swapped for nothing.
  webpack(config, { isServer }) {
    if (!isServer) {
      config.resolve.alias = { ...config.resolve.alias, [require.resolve("next/dist/build/polyfills/polyfill-module")]: false };
    }
    return config;
  },
};

export default nextConfig;
