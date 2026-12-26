"use client";

import { useMemo, useState } from "react";
import { Check, Plus } from "lucide-react";
import { actions, live, useLibrary } from "@/lib/library/store";
import { useToast } from "@/components/ui/Toast";

export function CollectionPicker({ refs, onDone }: { refs: string[]; onDone: () => void }) {
  const collections = useLibrary((s) => s.collections);
  const list = useMemo(() => live(collections).sort((a, b) => b.updatedAt - a.updatedAt), [collections]);
  const [name, setName] = useState("");
  const toast = useToast();
  return (
    <div className="space-y-4">
      <ul className="space-y-1.5">
        {list.map((c) => {
          const has = refs.every((r) => c.keys.includes(r));
          return (
            <li key={c.id}>
              <button type="button" onClick={() => { actions.addToCollection(c.id, refs); toast(`Added to “${c.name}”`); onDone(); }}
                className="flex w-full items-center justify-between rounded-xl border border-line px-4 py-3 text-left hover:bg-ink/5">
                <span>
                  <span className="block font-display text-xl text-ink">{c.name}</span>
                  <span className="text-xs text-muted">{c.keys.length} passage{c.keys.length === 1 ? "" : "s"}</span>
                </span>
                {has && <Check className="h-4 w-4 text-accent" />}
              </button>
            </li>
          );
        })}
        {!list.length && <li className="text-sm text-muted">You have no collections yet. Create your first one below.</li>}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          actions.createCollection(name.trim(), "", refs);
          toast(`Created “${name.trim()}”`);
          setName("");
          onDone();
        }}
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New collection name" className="min-w-0 flex-1 rounded-full border border-line bg-transparent px-4 py-2.5 text-sm text-ink app:text-base placeholder:text-faint focus:border-ink/40 focus:outline-none" />
        <button type="submit" className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-sm text-bg"><Plus className="h-4 w-4" /> Create</button>
      </form>
    </div>
  );
}
