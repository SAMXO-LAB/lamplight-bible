"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { JOURNEYS, PLACES, type Place } from "@/content/explore";
import { BOOK_BY_ID, chapterLabel } from "@/lib/bible/books";

type View = { id: "world" | "holy"; label: string; lon0: number; lon1: number; lat0: number; lat1: number };
const VIEWS: View[] = [
  { id: "world", label: "Ancient Near East", lon0: 10, lon1: 50, lat0: 43, lat1: 26 },
  { id: "holy", label: "The Holy Land", lon0: 33.2, lon1: 37.4, lat0: 33.6, lat1: 29.6 },
];
const W = 1000;
function projector(v: View) {
  const kx = W / (v.lon1 - v.lon0);
  const ky = kx * 1.2;
  const h = (v.lat0 - v.lat1) * ky;
  const px = (lon: number, lat: number) => [(lon - v.lon0) * kx, (v.lat0 - lat) * ky] as const;
  const path = (pts: [number, number][], close = true) => pts.map(([lo, la], i) => `${i ? "L" : "M"}${px(lo, la).map((n) => n.toFixed(1)).join(" ")}`).join(" ") + (close ? " Z" : "");
  return { h, px, path, kx };
}

// Simplified geography (lon, lat). Land is drawn over a sea background; inland seas on top of land.
const LAND_AFRO_ASIA: [number, number][] = [
  [0, 0], [10, 0], [10, 37.3], [11.1, 37.1], [10.5, 36.5], [11.1, 35.2], [10.4, 34], [11.5, 33.2], [13.2, 32.9], [15.2, 32.3], [16.6, 31.2], [18.2, 31], [19.5, 30.6], [20, 32.1],
  [20.6, 32.6], [22.5, 32.8], [23.9, 32.1], [25.1, 31.6], [27.2, 31.4], [29.9, 31.2], [31.2, 31.6], [32.3, 31.26], [33.5, 31.1], [34.45, 31.5], [34.75, 32.05], [34.99, 32.82],
  [35.2, 33.27], [35.5, 33.9], [35.84, 34.43], [35.78, 35.52], [36.17, 36.6], [35.3, 36.8], [34.6, 36.8], [32.8, 36.05], [31.8, 36.5], [30.7, 36.88], [30.5, 36.4], [29.1, 36.6],
  [28.3, 36.8], [27.4, 37.0], [26.4, 38.3], [27.1, 38.4], [26.9, 38.9], [26.2, 39.4], [26.4, 40.1], [26.6, 40.4], [29, 40.9], [29.1, 41.2], [29.2, 60], [60, 60], [60, 0],
];
const LAND_EUROPE: [number, number][] = [
  [19.4, 60], [19.4, 41.9], [19.5, 40.5], [20.2, 39.6], [21, 38.6], [21.7, 38.2], [22, 37], [22.5, 36.4], [23.1, 36.7], [23.2, 37.9], [23.7, 37.9], [24.1, 38.2], [23, 38.9],
  [22.9, 39.3], [22.6, 40.3], [22.9, 40.6], [24, 40.8], [26, 40.8], [26.3, 40.6], [28.9, 41.0], [28.2, 41.6], [27.5, 42.6], [27.9, 60],
];
const ITALY: [number, number][] = [
  [11, 60], [11, 43], [11.9, 42.3], [12.3, 41.7], [13.5, 41.2], [14.2, 40.8], [15, 40.2], [15.7, 39.5], [15.6, 38.0], [16.6, 38.4], [17.1, 39.0], [16.6, 39.6], [17.2, 40.4], [18.5, 40.1], [16.9, 41.1], [16, 41.9], [14, 42.6], [13.6, 43.5], [13.6, 60],
];
const ISLANDS: [number, number][][] = [
  [[32.3, 35.1], [33.3, 35.4], [34.6, 35.7], [33.9, 35.1], [34.1, 34.7], [33, 34.6], [32.4, 34.8]],
  [[23.5, 35.3], [24.8, 35.45], [26.3, 35.3], [25.7, 35.0], [24.2, 35.1]],
  [[12.4, 37.9], [13.4, 38.2], [15.6, 38.3], [15.1, 37.1], [14.3, 36.7], [12.6, 37.6]],
  [[14.3, 35.95], [14.6, 35.85], [14.5, 35.8]],
];
const SEAS_ON_LAND: [number, number][][] = [
  [[32.55, 29.95], [32.4, 29.6], [32.7, 28.6], [33.5, 27.6], [33.9, 27.0], [34.4, 26], [34.6, 20], [40, 20], [36.6, 26], [35.6, 27.4], [34.8, 28.0], [35.0, 29.5], [34.9, 29.5], [34.4, 28.3], [34.25, 27.75], [33.6, 28.3], [32.7, 29.9]],
  [[47.9, 30.0], [48.9, 30.4], [50.2, 30.1], [60, 20], [50, 20], [50, 26.3], [49.6, 26.8], [48.9, 27.6], [48.5, 28.4], [48.2, 29.4]],
  [[27.5, 42.6], [27.9, 60], [41.2, 60], [41.6, 42.6], [41.5, 41.5], [38.4, 40.9], [36.9, 41.3], [35.2, 42.0], [33.3, 42.0], [31.4, 41.3], [29.1, 41.2], [28.2, 41.6]],
  [[49, 60], [47.5, 41.9], [48.6, 41.0], [49.3, 40.2], [49.0, 39.0], [48.9, 38.4], [49.9, 37.5], [60, 37.4], [60, 60]],
];
const RIVERS: [number, number][][] = [
  [[31.2, 30.1], [31.1, 29], [30.8, 28.2], [31, 27.3], [32.0, 26.1], [32.6, 25]],
  [[38.3, 37.9], [38.2, 36.9], [39.0, 36.2], [40.1, 35.4], [41.0, 34.4], [42.5, 33.7], [43.8, 32.6], [44.4, 32.5], [45.9, 31.3], [47.4, 30.9], [48.0, 30.2]],
  [[40.2, 37.9], [42.1, 37.3], [43.1, 36.4], [43.4, 35.1], [44.4, 33.3], [45.8, 32.2], [47.4, 31.1]],
  [[35.62, 33.25], [35.62, 33.0], [35.6, 32.9], [35.57, 32.7], [35.56, 32.3], [35.55, 31.8]],
];
const LAKES: { lon: number; lat: number; rx: number; ry: number }[] = [
  { lon: 35.58, lat: 32.82, rx: 0.07, ry: 0.11 },
  { lon: 35.5, lat: 31.5, rx: 0.07, ry: 0.32 },
];
const REGION_LABELS: Record<View["id"], [string, number, number][]> = {
  world: [["Mediterranean Sea", 20, 34.5], ["Red Sea", 36.6, 23.5], ["Persian Gulf", 49.2, 28.8], ["Black Sea", 34, 42.6], ["EGYPT", 28.5, 27.5], ["MESOPOTAMIA", 42.5, 34.8], ["ASIA MINOR", 32.5, 39.2], ["GREECE", 21.6, 39.9], ["ARABIA", 41, 28]],
  holy: [["Mediterranean Sea", 33.9, 32.3], ["GALILEE", 35.35, 33.0], ["SAMARIA", 35.05, 32.25], ["JUDEA", 34.95, 31.4], ["NEGEV", 34.8, 30.6], ["SINAI", 33.8, 30.0], ["MOAB", 35.9, 31.3], ["Dead Sea", 35.75, 31.55], ["Sea of Galilee", 35.85, 32.85], ["Jordan R.", 35.75, 32.2]],
};

export function BibleMap() {
  const [viewId, setViewId] = useState<View["id"]>("world");
  const view = VIEWS.find((v) => v.id === viewId)!;
  const { h: H, px, path } = useMemo(() => projector(view), [view]);
  const [active, setActive] = useState<string[]>(["exodus", "jesus"]);
  const [sel, setSel] = useState<Place | null>(PLACES.find((p) => p.id === "jerusalem")!);
  const byId = useMemo(() => new Map(PLACES.map((p) => [p.id, p])), []);

  return (
    <div className="mt-10 app:mt-0 grid items-start gap-6 lg:grid-cols-[1fr_320px]">
      <div className="overflow-x-auto rounded-3xl border border-line bg-[#efe3c8]">
        <div className="flex gap-1 border-b border-line p-2">
          {VIEWS.map((v) => <button key={v.id} type="button" onClick={() => setViewId(v.id)} aria-pressed={viewId === v.id} className={`rounded-full px-4 py-1.5 text-sm ${viewId === v.id ? "bg-[#3b2614] text-[#efe3c8]" : "text-[#6b5637] hover:bg-black/5"}`}>{v.label}</button>)}
        </div>
        <svg viewBox={`0 0 ${W} ${H.toFixed(0)}`} className="min-w-[760px]" role="img" aria-label={`Stylised map: ${view.label}`}>
          <defs>
            <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><line x1="0" y1="0" x2="0" y2="6" stroke="#6a8aa3" strokeOpacity=".2" /></pattern>
            <filter id="paper"><feTurbulence baseFrequency=".9" numOctaves="2" /><feColorMatrix values="0 0 0 0 .4  0 0 0 0 .3  0 0 0 0 .15  0 0 0 .08 0" /><feComposite in2="SourceGraphic" operator="in" /></filter>
            <clipPath id="frame"><rect width={W} height={H} /></clipPath>
          </defs>
          <g clipPath="url(#frame)">
            <rect width={W} height={H} fill="#b9cdd6" />
            <rect width={W} height={H} fill="url(#hatch)" />
            {[LAND_AFRO_ASIA, LAND_EUROPE, ITALY, ...ISLANDS].map((p, i) => <path key={i} d={path(p)} fill="#efe3c8" stroke="#6a8aa3" strokeOpacity=".55" strokeWidth="1.1" strokeLinejoin="round" />)}
            {SEAS_ON_LAND.map((p, i) => <g key={i}><path d={path(p)} fill="#b9cdd6" /><path d={path(p)} fill="url(#hatch)" stroke="#6a8aa3" strokeOpacity=".55" strokeWidth="1.1" /></g>)}
            {RIVERS.map((p, i) => <path key={i} d={path(p, false)} fill="none" stroke="#6a8aa3" strokeWidth={viewId === "holy" ? 2.6 : 1.6} strokeOpacity=".75" strokeLinecap="round" />)}
            {LAKES.map((l, i) => {
              const [cx, cy] = px(l.lon, l.lat);
              const [ex] = px(l.lon + l.rx, l.lat);
              const [, ey] = px(l.lon, l.lat - l.ry);
              return <ellipse key={i} cx={cx} cy={cy} rx={Math.max(2.5, ex - cx)} ry={Math.max(3.5, ey - cy)} fill="#9dbccc" stroke="#6a8aa3" strokeOpacity=".6" />;
            })}
            {REGION_LABELS[viewId].map(([t, lo, la]) => {
              const [x, y] = px(lo, la);
              const caps = t.toUpperCase() === t;
              return <text key={t} x={x} y={y} textAnchor="middle" fontFamily="Cormorant Garamond Variable" fontStyle="italic" fontSize={caps ? 15 : 17} letterSpacing={caps ? 4 : 0} fill={caps ? "#6b5637" : "#3f5b70"} opacity=".8">{t}</text>;
            })}
            {JOURNEYS.filter((j) => active.includes(j.id)).map((j) => {
              const pts = j.stops.map((s) => byId.get(s)!).map((p) => px(p.lon, p.lat));
              const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
              return <motion.path key={`${j.id}-${viewId}`} d={d} fill="none" stroke={j.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 7" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2, ease: "easeInOut" }} />;
            })}
            {PLACES.map((p) => {
              const [x, y] = px(p.lon, p.lat);
              if (x < -20 || y < -20 || x > W + 20 || y > H + 20) return null;
              const on = sel?.id === p.id;
              const crowded = viewId === "world" && p.lon > 34 && p.lon < 36 && p.lat > 30.5 && p.lat < 33.4;
              return (
                <g key={p.id} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} className="cursor-pointer" onClick={() => setSel(p)} role="button" tabIndex={0} aria-label={p.name} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSel(p)}>
                  <circle r={on ? 10 : 7} fill={on ? "#8c4a1c" : "#3b2614"} fillOpacity={on ? 0.25 : 0.1} />
                  <circle r="3.4" fill={on ? "#8c4a1c" : "#3b2614"} />
                  {(!crowded || on) && <text x="8" y="-7" fontSize="12" fontFamily="Instrument Sans Variable" fill="#3b2614" opacity={on ? 1 : 0.85} paintOrder="stroke" stroke="#efe3c8" strokeWidth="3">{p.name}</text>}
                </g>
              );
            })}
            {viewId === "world" && (
              <g className="cursor-pointer" onClick={() => setViewId("holy")}>
                <rect x={px(33.9, 33.6)[0]} y={px(33.9, 33.6)[1]} width={px(36.6, 30.4)[0] - px(33.9, 33.6)[0]} height={px(36.6, 30.4)[1] - px(33.9, 33.6)[1]} fill="none" stroke="#8c4a1c" strokeDasharray="4 4" rx="6" />
                <text x={px(36.7, 30.5)[0]} y={px(36.7, 30.5)[1]} fontSize="11" fill="#8c4a1c" fontFamily="Instrument Sans Variable">Zoom to the Holy Land →</text>
              </g>
            )}
          </g>
          <rect width={W} height={H} filter="url(#paper)" pointerEvents="none" />
        </svg>
      </div>
      <aside className="space-y-6">
        {sel && (
          <div className="rounded-3xl border border-line bg-surface p-6">
            <p className="eyebrow">Place</p>
            <p className="mt-2 font-display text-3xl text-ink">{sel.name}</p>
            <p className="mt-2 font-serif text-lg text-ink/85">{sel.note}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {sel.chapters.map((id) => {
                const [b, c] = id.split(".");
                const book = BOOK_BY_ID.get(b);
                return book ? <Link key={id} href={`/bible/${book.slug}/${c}`} className="rounded-full border border-line px-3 py-1.5 text-sm text-ink hover:bg-ink/5">{chapterLabel(book, Number(c))}</Link> : null;
              })}
            </div>
          </div>
        )}
        <div>
          <p className="eyebrow mb-3">Journeys</p>
          <ul className="space-y-2">
            {JOURNEYS.map((j) => {
              const on = active.includes(j.id);
              return (
                <li key={j.id}>
                  <button type="button" aria-pressed={on} onClick={() => setActive((a) => (on ? a.filter((x) => x !== j.id) : [...a, j.id]))} className={`w-full rounded-2xl border p-4 text-left transition ${on ? "border-ink/30 bg-surface" : "border-line hover:bg-surface/60"}`}>
                    <span className="flex items-center gap-2 font-display text-xl text-ink"><span className="h-2.5 w-2.5 rounded-full" style={{ background: j.color, opacity: on ? 1 : 0.35 }} />{j.name}</span>
                    <span className="mt-1 block text-sm text-muted">{j.summary}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </aside>
    </div>
  );
}
