import type { NextConfig } from "next";

/**
 * One codebase, two builds. The website is the normal build. `npm run app:web` sets NEXT_PUBLIC_APP=1 and
 * writes every page to /out as plain files, which the phone app carries inside it (see mobile/README.md).
 * A page or route ending in .web.ts(x) belongs to the website only, and .app.ts(x) to the phone app only.
 */
const APP = process.env.NEXT_PUBLIC_APP === "1";

const nextConfig: NextConfig = {
  pageExtensions: [APP ? "app.tsx" : "web.tsx", APP ? "app.ts" : "web.ts", "tsx", "ts"],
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
  async redirects() {
    // The phone app sends people here for a newer version (mobile/README.md, "A new version").
    return [{ source: "/app/android", destination: "/app/bible-comet.apk", permanent: false }];
  },
  async headers() {
    return [
      {
        source: "/app/bible-comet.apk",
        headers: [
          { key: "Content-Type", value: "application/vnd.android.package-archive" },
          { key: "Content-Disposition", value: 'attachment; filename="bible-comet.apk"' },
          { key: "Cache-Control", value: "no-cache" }, // the name stays the same from version to version
        ],
      },
      {
        source: "/app/version.json",
        headers: [
          { key: "Cache-Control", value: "no-cache" },
          { key: "Access-Control-Allow-Origin", value: "*" }, // the phone app asks for it from here
        ],
      },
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
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
          { key: "Access-Control-Allow-Origin", value: "*" }, // the phone app fetches them from here
        ],
      },
      {
        // The shapes of the 3D films, numbered in their names.
        source: "/film3d/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // The world-language Bibles are stored already compressed; the browser unpacks them.
        source: "/texts/world/:path*",
        headers: [
          { key: "Content-Type", value: "application/json; charset=utf-8" },
          { key: "Content-Encoding", value: "br" },
          { key: "Access-Control-Allow-Origin", value: "*" }, // the phone app fetches them from here
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" },
        ],
      },
    ];
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },
};

const appConfig: NextConfig = {
  pageExtensions: nextConfig.pageExtensions,
  turbopack: nextConfig.turbopack,
  output: "export",
  images: { unoptimized: true },
};

export default APP ? appConfig : nextConfig;
