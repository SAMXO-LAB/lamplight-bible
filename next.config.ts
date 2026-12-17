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
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },
};

export default nextConfig;
