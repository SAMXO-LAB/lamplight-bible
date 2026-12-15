"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Download, ExternalLink, Upload } from "lucide-react";
import type { ArtStatus, ContentStatus, SceneSpec } from "@/content/chapters";
import { SceneArt } from "@/components/art/SceneArt";
import { useAuth } from "@/components/providers/AppProviders";
import { useToast } from "@/components/ui/Toast";
import { getSupabase } from "@/lib/supabase/client";
import { BOOKS } from "@/lib/bible/books";

export interface AdminRow {
  id: string; bookId: string; bookName: string; slug: string; testament: "OT" | "NT"; chapter: number; label: string;
  title: string | null; overview: string; events: string[]; characters: string[]; themes: string[]; keyVerses: number[];
  reflection: string; related: string[]; content: ContentStatus; art: ArtStatus; artSrc: string | null; artist: string;
  brief: string; seed: number; scene: SceneSpec;
}

const ART_COLORS: Record<ArtStatus, string> = { needed: "bg-ink/10", commissioned: "bg-amber-300/70", in_review: "bg-sky-300/80", approved: "bg-emerald-500" };
const CONTENT_RING: Record<ContentStatus, string> = { missing: "", draft: "ring-1 ring-accent/70", reviewed: "ring-2 ring-accent", published: "ring-2 ring-emerald-600" };

type Filter = "all" | "needs-art" | "needs-guide" | "draft" | "complete";

export function ChapterAdmin({ rows }: { rows: AdminRow[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [book, setBook] = useState<string>("all");
  const [selId, setSelId] = useState<string>("GEN.1");
  const sel = rows.find((r) => r.id === selId)!;

  const stats = useMemo(() => ({
    total: rows.length,
    guides: rows.filter((r) => r.content !== "missing").length,
    reviewed: rows.filter((r) => r.content === "reviewed" || r.content === "published").length,
    art: rows.filter((r) => r.art === "approved").length,
    artProgress: rows.filter((r) => r.art === "commissioned" || r.art === "in_review").length,
  }), [rows]);

  const match = (r: AdminRow) =>
    (book === "all" || r.bookId === book) &&
    (filter === "all" ||
      (filter === "needs-art" && r.art !== "approved") ||
      (filter === "needs-guide" && r.content === "missing") ||
      (filter === "draft" && r.content === "draft") ||
      (filter === "complete" && r.art === "approved" && (r.content === "reviewed" || r.content === "published")));

  const exportCsv = () => {
    const list = rows.filter(match);
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const csv = ["chapter,title,guide_status,art_status,art_brief", ...list.map((r) => [r.label, r.title ?? "", r.content, r.art, r.brief].map(esc).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `bible-gallery-chapters-${filter}.csv`;
    a.click();
  };

  return (
    <div className="mt-10">
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          ["Chapters", stats.total],
          ["Guides written", stats.guides],
          ["Guides reviewed", stats.reviewed],
          ["Art approved", stats.art],
          ["Art in progress", stats.artProgress],
        ].map(([k, v]) => (
          <div key={k as string} className="rounded-2xl border border-line p-5">
            <dt className="eyebrow">{k}</dt>
            <dd className="mt-1 font-display text-4xl text-ink">{(v as number).toLocaleString()}</dd>
            {k !== "Chapters" && <dd className="text-xs text-muted">{(((v as number) / stats.total) * 100).toFixed(1)}%</dd>}
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm text-muted">
        Honest status: {stats.total - stats.art} of {stats.total} chapters still need a finished illustration and {stats.total - stats.guides} still need a written guide. Until then each chapter shows a generated atmospheric scene that is unique to it, labelled as such.
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        {(["all", "needs-art", "needs-guide", "draft", "complete"] as Filter[]).map((f) => (
          <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f} className={`rounded-full px-4 py-2 text-sm ${filter === f ? "bg-ink text-bg" : "border border-line text-ink hover:bg-ink/5"}`}>
            {{ all: "All", "needs-art": "Needs artwork", "needs-guide": "Needs guide", draft: "Draft guides", complete: "Complete" }[f]}
          </button>
        ))}
        <select value={book} onChange={(e) => setBook(e.target.value)} className="rounded-full border border-line bg-transparent px-4 py-2 text-sm text-ink" aria-label="Filter by book">
          <option value="all">All books</option>
          {BOOKS.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <button type="button" onClick={exportCsv} className="ml-auto inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-ink hover:bg-ink/5"><Download className="h-4 w-4" /> Export CSV</button>
      </div>

      <div className="mt-6 flex flex-wrap gap-4 text-xs text-muted">
        {(Object.keys(ART_COLORS) as ArtStatus[]).map((s) => <span key={s} className="flex items-center gap-1.5"><span className={`h-3 w-3 rounded-sm ${ART_COLORS[s]}`} /> Art {s.replace("_", " ")}</span>)}
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm ring-1 ring-accent" /> Guide draft</span>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_420px]">
        <div className="space-y-5">
          {BOOKS.filter((b) => book === "all" || b.id === book).map((b) => {
            const list = rows.filter((r) => r.bookId === b.id);
            return (
              <div key={b.id}>
                <p className="mb-2 flex items-baseline justify-between text-sm"><span className="font-display text-lg text-ink">{b.name}</span><span className="text-xs text-faint">{list.filter((r) => r.content !== "missing").length} guides · {list.filter((r) => r.art === "approved").length} art</span></p>
                <div className="flex flex-wrap gap-1">
                  {list.map((r) => (
                    <button key={r.id} type="button" title={`${r.label}${r.title ? `: ${r.title}` : ""}`} onClick={() => setSelId(r.id)}
                      className={`h-6 min-w-6 rounded-[4px] px-1 text-[0.6rem] tabular-nums text-ink/70 transition ${ART_COLORS[r.art]} ${CONTENT_RING[r.content]} ${match(r) ? "" : "opacity-15"} ${selId === r.id ? "outline outline-2 outline-ink" : ""}`}>
                      {r.chapter}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">{sel && <ChapterEditor key={sel.id} row={sel} />}</aside>
      </div>
    </div>
  );
}

function ChapterEditor({ row }: { row: AdminRow }) {
  const { user } = useAuth();
  const toast = useToast();
  const sb = getSupabase();
  const [isEditor, setIsEditor] = useState(false);
  const [f, setF] = useState({
    title: row.title ?? "", overview: row.overview, events: row.events.join("\n"), characters: row.characters.join(", "), themes: row.themes.join(", "),
    keyVerses: row.keyVerses.join(", "), reflection: row.reflection, related: row.related.join(", "), content: row.content, art: row.art, artist: row.artist, brief: row.brief,
  });
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!sb || !user) return;
    sb.from("profiles").select("role").eq("id", user.id).maybeSingle().then(({ data }) => setIsEditor(data?.role === "editor" || data?.role === "admin"));
  }, [sb, user]);

  const save = async () => {
    if (!sb || !isEditor) return;
    setBusy(true);
    const list = (s: string, sep = ",") => s.split(sep).map((x) => x.trim()).filter(Boolean);
    const c = await sb.from("chapter_content").upsert({
      chapter_id: row.id, title: f.title || null, overview: f.overview || null, events: list(f.events, "\n"), characters: list(f.characters), themes: list(f.themes),
      key_verses: list(f.keyVerses).map(Number).filter(Boolean), reflection: f.reflection || null, related: list(f.related), content_status: f.content, updated_by: user!.id, updated_at: new Date().toISOString(),
    });
    let storage_path: string | undefined;
    if (file) {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
      storage_path = `${row.bookId}/${row.chapter}-${Date.now()}.${ext}`;
      const up = await sb.storage.from("illustrations").upload(storage_path, file, { upsert: false, contentType: file.type });
      if (up.error) { toast(`Upload failed: ${up.error.message}`); setBusy(false); return; }
    }
    const existing = await sb.from("chapter_illustrations").select("id").eq("chapter_id", row.id).eq("is_primary", true).maybeSingle();
    const artRow = { chapter_id: row.id, status: f.art, artist: f.artist || null, art_brief: f.brief, is_primary: true, updated_at: new Date().toISOString(), ...(storage_path ? { storage_path } : {}) };
    const a = existing.data ? await sb.from("chapter_illustrations").update(artRow).eq("id", existing.data.id) : await sb.from("chapter_illustrations").insert(artRow);
    setBusy(false);
    toast(c.error || a.error ? `Save failed: ${(c.error ?? a.error)!.message}` : "Saved. Public pages refresh within five minutes.");
  };

  const inp = "w-full rounded-xl border border-line bg-transparent px-3 py-2 text-sm text-ink focus:border-ink/40 focus:outline-none disabled:opacity-60";
  const disabled = !isEditor;
  return (
    <div className="rounded-3xl border border-line bg-surface/70 p-5">
      <div className="relative aspect-video overflow-hidden rounded-2xl">
        {row.artSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={row.artSrc} alt="" className="h-full w-full object-cover" />
        ) : (
          <SceneArt scene={row.scene} seed={row.seed} className="h-full w-full" />
        )}
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <p className="font-display text-3xl text-ink">{row.label}</p>
          <p className="text-sm text-muted">{row.title ?? "No guide yet"}</p>
        </div>
        <Link href={`/bible/${row.slug}/${row.chapter}`} className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink">Open <ExternalLink className="h-3 w-3" /></Link>
      </div>
      {!user ? (
        <p className="mt-4 rounded-xl bg-ink/5 p-3 text-xs text-muted">Sign in with an editor account to edit. Guides can also be edited in <code>src/content/chapters</code> in the repository.</p>
      ) : !isEditor ? (
        <p className="mt-4 rounded-xl bg-ink/5 p-3 text-xs text-muted">Your account does not have the editor role. An admin can grant it by setting <code>profiles.role</code> to <code>editor</code>.</p>
      ) : null}
      <fieldset disabled={disabled} className="mt-4 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-muted">Guide status
            <select className={inp} value={f.content} onChange={(e) => setF({ ...f, content: e.target.value as ContentStatus })}>{["missing", "draft", "reviewed", "published"].map((s) => <option key={s}>{s}</option>)}</select>
          </label>
          <label className="text-xs text-muted">Art status
            <select className={inp} value={f.art} onChange={(e) => setF({ ...f, art: e.target.value as ArtStatus })}>{["needed", "commissioned", "in_review", "approved"].map((s) => <option key={s}>{s}</option>)}</select>
          </label>
        </div>
        <input className={inp} placeholder="Chapter title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <textarea className={inp} rows={3} placeholder="Overview" value={f.overview} onChange={(e) => setF({ ...f, overview: e.target.value })} />
        <textarea className={inp} rows={3} placeholder="Main events (one per line)" value={f.events} onChange={(e) => setF({ ...f, events: e.target.value })} />
        <input className={inp} placeholder="Characters (comma separated)" value={f.characters} onChange={(e) => setF({ ...f, characters: e.target.value })} />
        <input className={inp} placeholder="Themes (comma separated)" value={f.themes} onChange={(e) => setF({ ...f, themes: e.target.value })} />
        <input className={inp} placeholder="Key verse numbers, e.g. 1, 16" value={f.keyVerses} onChange={(e) => setF({ ...f, keyVerses: e.target.value })} />
        <textarea className={inp} rows={2} placeholder="Reflection" value={f.reflection} onChange={(e) => setF({ ...f, reflection: e.target.value })} />
        <input className={inp} placeholder="Related chapters, e.g. JHN.1, PSA.23" value={f.related} onChange={(e) => setF({ ...f, related: e.target.value })} />
        <textarea className={inp} rows={3} placeholder="Illustration brief" value={f.brief} onChange={(e) => setF({ ...f, brief: e.target.value })} />
        <input className={inp} placeholder="Artist credit" value={f.artist} onChange={(e) => setF({ ...f, artist: e.target.value })} />
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-line px-3 py-3 text-sm text-muted">
          <Upload className="h-4 w-4" /> {file ? file.name : "Upload illustration (JPG, PNG or WebP)"}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        <button type="button" onClick={save} disabled={disabled || busy} className="w-full rounded-full bg-ink py-3 text-sm text-bg disabled:opacity-40">{busy ? "Saving…" : "Save chapter"}</button>
      </fieldset>
    </div>
  );
}
