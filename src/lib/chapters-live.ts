import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigured } from "@/lib/supabase/config";
import { getChapterExperience, type ChapterExperience } from "./chapters";
import type { ArtStatus, ContentStatus } from "@/content/chapters";

/**
 * Overlays edits made in the CMS (Supabase `chapter_content` and
 * `chapter_illustrations`) on top of the editorial files in the repo.
 */

type ContentRow = {
  chapter_id: string; title: string | null; overview: string | null; events: string[]; characters: string[]; themes: string[];
  key_verses: number[]; reflection: string | null; related: string[]; content_status: ContentStatus;
};
type ArtRow = { chapter_id: string; storage_path: string | null; alt: string | null; artist: string | null; license: string | null; art_brief: string | null; status: ArtStatus };

// The phone app is built from the files in the repo, so building it never waits for the database.
const client = supabaseConfigured && process.env.NEXT_PUBLIC_APP !== "1"
  ? createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false },
      // A slow database must never hold up a chapter page: give up after 2.5 s and use the repo's text.
      global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(2500), next: { revalidate: 300, tags: ["chapters-cms"] } }) },
    })
  : null;

export async function getChapterExperienceLive(bookId: string, chapter: number): Promise<ChapterExperience | null> {
  const base = getChapterExperience(bookId, chapter);
  if (!base || !client) return base;
  const id = `${bookId}.${chapter}`;
  const [c, a] = await Promise.all([
    client.from("chapter_content").select("*").eq("chapter_id", id).maybeSingle<ContentRow>(),
    client.from("chapter_illustrations").select("*").eq("chapter_id", id).eq("is_primary", true).maybeSingle<ArtRow>(),
  ]);
  return applyOverrides(base, c.data, a.data);
}

export async function getAllOverrides() {
  if (!client) return { content: new Map<string, ContentRow>(), art: new Map<string, ArtRow>() };
  const [c, a] = await Promise.all([
    client.from("chapter_content").select("*").returns<ContentRow[]>(),
    client.from("chapter_illustrations").select("*").eq("is_primary", true).returns<ArtRow[]>(),
  ]);
  return { content: new Map((c.data ?? []).map((r) => [r.chapter_id, r])), art: new Map((a.data ?? []).map((r) => [r.chapter_id, r])) };
}

export function publicArtUrl(path: string) {
  return `${SUPABASE_URL}/storage/v1/object/public/illustrations/${path}`;
}

export function applyOverrides(base: ChapterExperience, c?: ContentRow | null, a?: ArtRow | null): ChapterExperience {
  let x = base;
  if (c && c.content_status !== "missing" && c.title) {
    x = {
      ...x,
      contentStatus: c.content_status,
      entry: {
        ...(x.entry ?? { scene: x.scene, brief: x.brief }),
        title: c.title,
        overview: c.overview ?? "",
        events: c.events,
        characters: c.characters,
        themes: c.themes,
        keyVerses: c.key_verses,
        reflection: c.reflection ?? "",
        related: c.related,
        scene: x.scene,
        brief: x.brief,
      },
    };
  }
  if (a) {
    x = {
      ...x,
      brief: a.art_brief || x.brief,
      art: { status: a.status, src: a.storage_path ? publicArtUrl(a.storage_path) : undefined, alt: a.alt ?? undefined, artist: a.artist ?? undefined, license: a.license ?? undefined },
    };
  }
  return x;
}
