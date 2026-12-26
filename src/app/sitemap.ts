import type { MetadataRoute } from "next";
import { allChapters, BOOKS } from "@/lib/bible/books";
import { STORIES } from "@/content/stories";
import { CHARACTERS } from "@/content/explore";
import { CURATED_COLLECTIONS, TOPICS } from "@/content/curated";
import { PLANS } from "@/content/plans";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static"; // The phone app's build has no server.

export default function sitemap(): MetadataRoute.Sitemap {
  const u = (path: string, priority = 0.5): MetadataRoute.Sitemap[number] => ({ url: `${SITE_URL}${path}`, priority });
  return [
    u("/", 1),
    ...["/bible", "/stories", "/explore", "/search", "/daily", "/plans", "/illustrations", "/languages", "/help", "/about"].map((p) => u(p, 0.8)),
    ...["/explore/themes", "/explore/timeline", "/explore/characters", "/explore/maps", "/explore/dictionary"].map((p) => u(p, 0.6)),
    ...BOOKS.map((b) => u(`/bible/${b.slug}`, 0.7)),
    ...allChapters().map(({ book, chapter }) => u(`/bible/${book.slug}/${chapter}`, 0.6)),
    ...STORIES.map((s) => u(`/stories/${s.slug}`, 0.6)),
    ...CHARACTERS.map((c) => u(`/explore/characters/${c.slug}`, 0.5)),
    ...TOPICS.map((t) => u(`/explore/themes/${t.slug}`, 0.5)),
    ...CURATED_COLLECTIONS.map((c) => u(`/explore/collections/${c.slug}`, 0.5)),
    ...PLANS.map((p) => u(`/plans/${p.id}`, 0.4)),
    u("/privacy", 0.3),
    u("/terms", 0.3),
  ];
}
