import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // KJV fallback text is read from disk at request time; make sure it ships with serverless functions.
  outputFileTracingIncludes: {
    "/**": ["./data/kjv/**/*"],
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
