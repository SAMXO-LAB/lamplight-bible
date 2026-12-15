"use client";

import { useEffect, useState } from "react";

export interface ClientPassage { ref: string; reference: string; text: string; translation: { abbreviation: string } }
const cache = new Map<string, ClientPassage>();

export function usePassages(refs: string[]) {
  const key = refs.join(",");
  const [data, setData] = useState<Record<string, ClientPassage>>({});
  useEffect(() => {
    const missing = refs.filter((r) => !cache.has(r));
    const fill = () => setData(Object.fromEntries(refs.filter((r) => cache.has(r)).map((r) => [r, cache.get(r)!])));
    if (!missing.length) return fill();
    let alive = true;
    (async () => {
      for (let i = 0; i < missing.length; i += 80) {
        const res = await fetch(`/api/passages?refs=${encodeURIComponent(missing.slice(i, i + 80).join(","))}`);
        if (!res.ok) break;
        const { passages } = (await res.json()) as { passages: ClientPassage[] };
        passages.forEach((p) => cache.set(p.ref, p));
      }
      if (alive) fill();
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return data;
}
