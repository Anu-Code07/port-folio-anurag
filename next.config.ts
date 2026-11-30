import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
