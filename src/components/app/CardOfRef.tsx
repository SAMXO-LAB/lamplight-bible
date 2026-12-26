"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CardPage } from "@/app/verse-card/CardPage";
import { DAILY_VERSES } from "@/content/curated";
import { parseRef, pickDaily } from "@/lib/bible/refs";
import { fetchPassages } from "@/lib/data";

type Passage = Awaited<ReturnType<typeof fetchPassages>>[number];

/** Phone app only: the verse card studio for the verse in the address, whose words are read on the phone. */
export function CardOfRef() {
  const q = useSearchParams().get("ref");
  const [shown, setShown] = useState<{ ref: string; passage: Passage | null } | null>(null);
  useEffect(() => {
    let live = true;
    const ref = q && parseRef(q) ? q : pickDaily(DAILY_VERSES);
    fetchPassages([ref]).then(([p]) => p ?? null, () => null).then((passage) => { if (live) setShown({ ref, passage }); });
    return () => { live = false; };
  }, [q]);
  return shown ? <CardPage refId={shown.ref} passage={shown.passage} /> : <div className="min-h-screen" />;
}
