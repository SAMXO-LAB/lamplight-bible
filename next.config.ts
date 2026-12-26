import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Bundled public-domain texts (KJV, BSB, WEB) are read from disk at request time; make sure it ships with serverless functions.
  outputFileTracingIncludes: {
    "/**": ["./data/kjv/**/*", "./data/bsb/**/*", "./data/web/**/*", "./src/lib/brand/**/*"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        // The service worker must always be re-checked so app updates reach people quickly.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        // Narrator voices are versioned by folder (v1, v2…), so a file never changes once published.
        source: "/voices/v1/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // The world-language Bibles are stored already compressed; the browser unpacks them.
        source: "/texts/world/:path*",
        headers: [
          { key: "Content-Type", value: "application/json; charset=utf-8" },
          { key: "Content-Encoding", value: "br" },
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" },
        ],
      },
    ];
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },
};

export default nextConfig;
