import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static"; // The phone app's build has no server.

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/auth", "/library", "/profile", "/api"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
