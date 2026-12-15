"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { BOOKS, type Testament } from "@/lib/bible/books";
import { useLibrary } from "@/lib/library/store";
import { BookCover } from "./BookCover";

export function BookShelf({ initial = "OT", limit }: { initial?: Testament; limit?: number }) {
  const [t, setT] = useState<Testament>(initial);
  const completed = useLibrary((s) => s.completed);
  const books = BOOKS.filter((b) => b.testament === t).slice(0, limit);
  const progress = (id: string, n: number) => Object.keys(completed).filter((k) => k.startsWith(`${id}.`)).length / n;
  return (
    <div>
      <div role="tablist" aria-label="Testament" className="mb-8 inline-flex rounded-full border border-line p-1">
        {(["OT", "NT"] as const).map((x) => (
          <button key={x} role="tab" aria-selected={t === x} onClick={() => setT(x)} className="relative rounded-full px-5 py-2 text-sm">
            {t === x && <motion.span layoutId="testament-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
            <span className={`relative ${t === x ? "text-bg" : "text-muted"}`}>{x === "OT" ? "Old Testament · 39" : "New Testament · 27"}</span>
          </button>
        ))}
      </div>
      <motion.div key={t} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-5 md:grid-cols-6 lg:grid-cols-8">
        {books.map((b) => (
          <BookCover key={b.id} book={b} size="sm" progress={progress(b.id, b.chapters)} />
        ))}
      </motion.div>
    </div>
  );
}
