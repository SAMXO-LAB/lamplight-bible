"use client";

import { getStroke } from "perfect-freehand";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Brush, Check, Droplet, Eraser, Hand, Highlighter, PenLine, Pencil, Redo2, Trash2, Type, Undo2 } from "lucide-react";
import { ART_KITS } from "./palettes";
import { readArt, readNoArt, subscribeArt, writeArt, type ArtItem, type InkTool, type StrokeItem, type TextItem } from "./store";
import type { ThemeId } from "@/lib/themes";

export type ArtTool = InkTool | "text" | "eraser" | "hand";

type Spec = { label: string; base: number; opacity: number; filter?: string; wash?: boolean; opts: Parameters<typeof getStroke>[1] };
const SPEC: Record<InkTool, Spec> = {
  pencil: { label: "Pencil", base: 3, opacity: 0.9, filter: "art-pencil", opts: { thinning: 0.55, smoothing: 0.5, streamline: 0.35 } },
  pen: { label: "Ink pen", base: 4, opacity: 1, opts: { thinning: 0.65, smoothing: 0.6, streamline: 0.5, end: { taper: 10 } } },
  brush: { label: "Paint brush", base: 15, opacity: 0.92, filter: "art-paint", opts: { thinning: 0.7, smoothing: 0.7, streamline: 0.45, start: { taper: 18 }, end: { taper: 28 } } },
  wash: { label: "Watercolour", base: 30, opacity: 0.34, filter: "art-wash", wash: true, opts: { thinning: 0.25, smoothing: 0.85, streamline: 0.5 } },
  marker: { label: "Highlighter", base: 20, opacity: 0.4, wash: true, opts: { thinning: 0, smoothing: 0.6, streamline: 0.6, simulatePressure: false } },
};
const SIZES = [0.55, 1, 1.8];
const TEXT_SIZES = [22, 30, 42];
const PAD_TOP = 36;
const PAD_BOTTOM = 140;

const TOOLS: { id: ArtTool; label: string; Icon: typeof Pencil }[] = [
  { id: "pencil", label: "Pencil", Icon: Pencil },
  { id: "pen", label: "Ink pen", Icon: PenLine },
  { id: "brush", label: "Paint brush", Icon: Brush },
  { id: "wash", label: "Watercolour", Icon: Droplet },
  { id: "marker", label: "Highlighter", Icon: Highlighter },
  { id: "text", label: "Handwriting text", Icon: Type },
  { id: "eraser", label: "Eraser", Icon: Eraser },
  { id: "hand", label: "Scroll (hand)", Icon: Hand },
];

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const r1 = (n: number) => Math.round(n * 10) / 10;

function outlinePath(pts: number[][]) {
  if (!pts.length) return "";
  const d: (string | number)[] = ["M", r1(pts[0][0]), r1(pts[0][1]), "Q"];
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    d.push(r1(x0), r1(y0), r1((x0 + x1) / 2), r1((y0 + y1) / 2));
  }
  d.push("Z");
  return d.join(" ");
}

const pathCache = new WeakMap<StrokeItem, string>();
function strokePath(s: StrokeItem, last = true) {
  const hit = last ? pathCache.get(s) : undefined;
  if (hit) return hit;
  const spec = SPEC[s.t];
  const pts: number[][] = [];
  for (let i = 0; i < s.p.length; i += 3) pts.push([s.p[i], s.p[i + 1], s.p[i + 2]]);
  const d = outlinePath(getStroke(pts, { size: s.s, simulatePressure: !s.pr, ...spec.opts, last }));
  if (last) pathCache.set(s, d);
  return d;
}

const boxCache = new WeakMap<ArtItem, [number, number, number, number]>();
function boundsOf(it: ArtItem): [number, number, number, number] {
  const hit = boxCache.get(it);
  if (hit) return hit;
  let b: [number, number, number, number];
  if (it.t === "text") {
    const lines = it.v.split("\n");
    const w = Math.max(...lines.map((l) => l.length)) * it.s * 0.42;
    b = [it.x, it.y - it.s * 0.85, it.x + w, it.y + (lines.length - 1) * it.s * 1.1 + it.s * 0.3];
  } else {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < it.p.length; i += 3) {
      x0 = Math.min(x0, it.p[i]); x1 = Math.max(x1, it.p[i]);
      y0 = Math.min(y0, it.p[i + 1]); y1 = Math.max(y1, it.p[i + 1]);
    }
    const pad = it.s / 2;
    b = [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
  }
  boxCache.set(it, b);
  return b;
}

function hits(it: ArtItem, x: number, y: number, r: number) {
  const [x0, y0, x1, y1] = boundsOf(it);
  if (x < x0 - r || x > x1 + r || y < y0 - r || y > y1 + r) return false;
  if (it.t === "text") return true;
  const rr = r + it.s / 2;
  for (let i = 0; i < it.p.length; i += 3) {
    const dx = it.p[i] - x, dy = it.p[i + 1] - y;
    if (dx * dx + dy * dy <= rr * rr) return true;
  }
  return false;
}

type Box = { left: number; top: number; width: number; height: number; cx: number };

/**
 * A drawing layer laid over the chapter text and the margins either side of it.
 * Drawings are stored relative to the text column (its centre line and top edge),
 * so they stay with the words when the window is resized.
 */
export function ArtLayer({ storageKey, articleRef, active, onClose, theme, dark, onSaveFailed }: {
  storageKey: string;
  articleRef: RefObject<HTMLElement | null>;
  active: boolean;
  onClose: () => void;
  theme: ThemeId;
  dark: boolean;
  onSaveFailed: () => void;
}) {
  const items = useSyncExternalStore(subscribeArt, () => readArt(storageKey), readNoArt);
  const kit = ART_KITS[theme] ?? ART_KITS.heavenly;

  const [tool, setTool] = useState<ArtTool>("pen");
  const [color, setColor] = useState<string | null>(null);
  const [sizeIx, setSizeIx] = useState(1);
  const [past, setPast] = useState<ArtItem[][]>([]);
  const [future, setFuture] = useState<ArtItem[][]>([]);
  const [live, setLive] = useState<StrokeItem | null>(null);
  const [editor, setEditor] = useState<{ x: number; y: number; value: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [box, setBox] = useState<Box | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ id: number; before: ArtItem[]; erased: boolean } | null>(null);
  const liveRef = useRef<StrokeItem | null>(null);

  const ink = color && kit.colors.includes(color) ? color : kit.colors[0];

  // Measure the text column; the layer spans the full page width around it.
  useEffect(() => {
    const art = articleRef.current;
    const stage = stageRef.current?.parentElement;
    if (!art || !stage) return;
    const measure = () => {
      const sr = stage.getBoundingClientRect();
      const ar = art.getBoundingClientRect();
      setBox({ left: -sr.left, top: ar.top - sr.top - PAD_TOP, width: document.documentElement.clientWidth, height: ar.height + PAD_TOP + PAD_BOTTOM, cx: ar.left + ar.width / 2 });
    };
    const ro = new ResizeObserver(() => measure());
    ro.observe(art);
    window.addEventListener("resize", measure);
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); };
  }, [articleRef]);

  const commit = useCallback((next: ArtItem[], before: ArtItem[] = items) => {
    setPast((p) => [...p.slice(-79), before]);
    setFuture([]);
    if (!writeArt(storageKey, next)) onSaveFailed();
  }, [items, storageKey, onSaveFailed]);

  const undo = useCallback(() => {
    if (!past.length) return;
    setFuture((f) => [items, ...f]);
    setPast((p) => p.slice(0, -1));
    writeArt(storageKey, past[past.length - 1]);
  }, [past, items, storageKey]);
  const redo = useCallback(() => {
    if (!future.length) return;
    setPast((p) => [...p, items]);
    setFuture((f) => f.slice(1));
    writeArt(storageKey, future[0]);
  }, [future, items, storageKey]);

  useEffect(() => {
    if (!active) return;
    // While drawing, the phone's bottom tab bar steps aside for the tool dock.
    document.documentElement.dataset.drawing = "";
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "TEXTAREA") return;
      if (e.key === "Escape") onClose();
      else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); delete document.documentElement.dataset.drawing; };
  }, [active, onClose, undo, redo]);

  const toArt = (e: { clientX: number; clientY: number }) => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: r1(e.clientX - r.left - (box?.cx ?? 0)), y: r1(e.clientY - r.top - PAD_TOP) };
  };

  const eraseAt = (x: number, y: number) => {
    const r = 10 * SIZES[sizeIx];
    const keep = items.filter((it) => !hits(it, x, y, r));
    if (keep.length !== items.length) {
      gesture.current!.erased = true;
      writeArt(storageKey, keep);
    }
  };

  // The text box can be closed by blur and by a tap in the same moment; the ref makes sure it is saved once.
  const editorRef = useRef(editor);
  const putEditor = (v: typeof editor) => { editorRef.current = v; setEditor(v); };
  const commitText = () => {
    const ed = editorRef.current;
    if (!ed) return;
    editorRef.current = null;
    const v = ed.value.replace(/\s+$/, "");
    setEditor(null);
    if (!v) return;
    const t: TextItem = { id: uid(), t: "text", c: ink, s: TEXT_SIZES[sizeIx], x: ed.x, y: ed.y, v };
    commit([...items, t]);
  };

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!active || tool === "hand") return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (gesture.current) { // a second finger: drop the stroke in progress
      liveRef.current = null; setLive(null); gesture.current = null; return;
    }
    const { x, y } = toArt(e);
    if (tool === "text") {
      e.preventDefault();
      if (editorRef.current) commitText();
      else putEditor({ x, y, value: "" });
      return;
    }
    e.preventDefault();
    svgRef.current?.setPointerCapture(e.pointerId);
    gesture.current = { id: e.pointerId, before: items, erased: false };
    if (tool === "eraser") { eraseAt(x, y); return; }
    const s: StrokeItem = { id: uid(), t: tool, c: ink, s: r1(SPEC[tool].base * SIZES[sizeIx]), p: [x, y, e.pointerType === "pen" ? Math.round(e.pressure * 100) / 100 : 0.5] };
    if (e.pointerType === "pen") s.pr = 1;
    liveRef.current = s;
    setLive(s);
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    const evs = e.nativeEvent.getCoalescedEvents?.() ?? [];
    const list = evs.length ? evs : [e.nativeEvent];
    if (tool === "eraser") { const { x, y } = toArt(e); eraseAt(x, y); return; }
    const cur = liveRef.current;
    if (!cur) return;
    const p = cur.p.slice();
    for (const ev of list) {
      const { x, y } = toArt(ev);
      const lx = p[p.length - 3], ly = p[p.length - 2];
      if (Math.abs(x - lx) + Math.abs(y - ly) < 0.6) continue;
      p.push(x, y, cur.pr ? Math.round(ev.pressure * 100) / 100 : 0.5);
    }
    const next = { ...cur, p };
    liveRef.current = next;
    setLive(next);
  };

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    if (tool === "eraser") {
      if (g.erased) { setPast((p) => [...p.slice(-79), g.before]); setFuture([]); }
      return;
    }
    const s = liveRef.current;
    liveRef.current = null;
    setLive(null);
    if (s && s.p.length >= 3) commit([...items, s]);
  };

  const clearAll = () => {
    if (!confirmClear) { setConfirmClear(true); window.setTimeout(() => setConfirmClear(false), 3000); return; }
    setConfirmClear(false);
    if (items.length) commit([]);
  };

  const washItems = useMemo(() => items.filter((it): it is StrokeItem => it.t !== "text" && Boolean(SPEC[it.t].wash)), [items]);
  const inkItems = useMemo(() => items.filter((it) => it.t === "text" || !SPEC[it.t].wash), [items]);

  if (!box && !active) return <div ref={stageRef} hidden />;
  const show = items.length > 0 || active || live;
  const cx = box ? box.cx : 0;

  const renderStroke = (s: StrokeItem, last = true) => {
    const spec = SPEC[s.t];
    return <path key={s.id} d={strokePath(s, last)} fill={s.c} opacity={spec.opacity} filter={spec.filter ? `url(#${spec.filter})` : undefined} />;
  };
  const renderText = (t: TextItem) => (
    <text key={t.id} x={t.x} y={t.y} fill={t.c} fontSize={t.s} fontFamily='"Caveat", "Segoe Print", cursive' fontWeight={500}>
      {t.v.split("\n").map((line, i) => <tspan key={i} x={t.x} dy={i ? "1.1em" : 0}>{line || " "}</tspan>)}
    </text>
  );

  const layerStyle = (blend?: string): React.CSSProperties => ({
    position: "absolute", left: box?.left ?? 0, top: box?.top ?? 0, width: box?.width ?? 0, height: box?.height ?? 0,
    overflow: "visible", pointerEvents: "none", mixBlendMode: blend as React.CSSProperties["mixBlendMode"],
  });

  return (
    <div ref={stageRef} aria-hidden={!active} className="contents">
      {box && show && (
        <>
          {/* Watercolour and highlighter sit under the ink and let the words show through. */}
          <svg style={layerStyle(dark ? "screen" : "multiply")} width={box.width} height={box.height} aria-hidden>
            <g transform={`translate(${cx} ${PAD_TOP})`}>
              {washItems.map((s) => renderStroke(s))}
              {live && SPEC[live.t].wash && renderStroke(live, false)}
            </g>
          </svg>
          <svg
            ref={svgRef}
            role={active ? "application" : undefined}
            aria-label={active ? "Drawing area" : undefined}
            aria-hidden={active ? undefined : true}
            width={box.width}
            height={box.height}
            style={{ ...layerStyle(), pointerEvents: active && tool !== "hand" ? "auto" : "none", touchAction: active && tool !== "hand" ? "none" : "auto", cursor: tool === "text" ? "text" : tool === "eraser" ? "cell" : "crosshair" }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <defs>
              <filter id="art-pencil" x="-10%" y="-10%" width="120%" height="120%">
                <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4" result="n" />
                <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 1.35" result="grain" />
                <feComposite in="SourceGraphic" in2="grain" operator="in" />
              </filter>
              <filter id="art-paint" x="-10%" y="-10%" width="120%" height="120%">
                <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="8" result="n" />
                <feDisplacementMap in="SourceGraphic" in2="n" scale="4" />
              </filter>
              <filter id="art-wash" x="-15%" y="-15%" width="130%" height="130%">
                <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="3" seed="2" result="n" />
                <feDisplacementMap in="SourceGraphic" in2="n" scale="14" result="d" />
                <feGaussianBlur in="d" stdDeviation="1.4" />
              </filter>
            </defs>
            <g transform={`translate(${cx} ${PAD_TOP})`}>
              {inkItems.map((it) => (it.t === "text" ? renderText(it) : renderStroke(it)))}
              {live && !SPEC[live.t].wash && renderStroke(live, false)}
            </g>
          </svg>
          {editor && (
            <textarea
              autoFocus
              value={editor.value}
              onChange={(e) => putEditor({ ...editor, value: e.target.value })}
              onBlur={commitText}
              onKeyDown={(e) => {
                if (e.key === "Escape") { e.preventDefault(); putEditor(null); }
                else if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); commitText(); }
              }}
              placeholder="Write here…"
              rows={Math.max(1, editor.value.split("\n").length)}
              className="art-editor"
              style={{
                left: box.left + cx + editor.x - 6, top: box.top + PAD_TOP + editor.y - TEXT_SIZES[sizeIx] * 0.95,
                color: ink, fontSize: TEXT_SIZES[sizeIx], maxWidth: Math.max(160, box.width - (cx + editor.x) - 12),
              }}
            />
          )}
        </>
      )}

      {active && createPortal(
        <div className="art-dock" role="toolbar" aria-label="Drawing tools">
          <div className="art-dock-row">
            <span className="art-kit" title="Paints for this theme">{kit.name}</span>
            {TOOLS.map(({ id, label, Icon }) => (
              <button key={id} type="button" onClick={() => { if (editor) commitText(); setTool(id); }} aria-pressed={tool === id} aria-label={label} title={label} className="art-btn">
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.7} />
              </button>
            ))}
          </div>
          <div className="art-dock-row">
            <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Colour">
              {kit.colors.map((c) => (
                <button key={c} type="button" role="radio" aria-checked={ink === c} aria-label={`Colour ${c}`} onClick={() => setColor(c)} className="art-swatch" style={{ background: c }} />
              ))}
            </div>
            <span className="art-sep" aria-hidden />
            <div className="flex items-center gap-1" role="radiogroup" aria-label="Size">
              {SIZES.map((_, i) => (
                <button key={i} type="button" role="radio" aria-checked={sizeIx === i} aria-label={["Fine", "Medium", "Bold"][i]} onClick={() => setSizeIx(i)} className="art-btn">
                  <span className="rounded-full bg-current" style={{ width: 4 + i * 4, height: 4 + i * 4 }} />
                </button>
              ))}
            </div>
            <span className="art-sep" aria-hidden />
            <button type="button" onClick={undo} disabled={!past.length} aria-label="Undo" title="Undo" className="art-btn"><Undo2 className="h-[18px] w-[18px]" strokeWidth={1.7} /></button>
            <button type="button" onClick={redo} disabled={!future.length} aria-label="Redo" title="Redo" className="art-btn"><Redo2 className="h-[18px] w-[18px]" strokeWidth={1.7} /></button>
            <button type="button" onClick={clearAll} disabled={!items.length} aria-label={confirmClear ? "Tap again to clear this chapter's drawings" : "Clear drawings"} title="Clear" className={`art-btn ${confirmClear ? "art-btn-warn" : ""}`}>
              <Trash2 className="h-[18px] w-[18px]" strokeWidth={1.7} />
              {confirmClear && <span className="ml-1 text-xs font-medium">Clear all?</span>}
            </button>
            <button type="button" onClick={() => { if (editor) commitText(); onClose(); }} className="art-done"><Check className="h-4 w-4" /> Done</button>
          </div>
          <p className="art-hint">{tool === "hand" ? "Scroll freely. Pick a tool to draw again." : tool === "text" ? "Tap anywhere to write. Enter to finish." : tool === "eraser" ? "Rub over a mark to remove it." : `${SPEC[tool as InkTool].label}: draw on the text or the margins. Use the hand to scroll.`}</p>
        </div>,
        document.body,
      )}
    </div>
  );
}
