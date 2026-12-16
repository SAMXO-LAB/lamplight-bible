"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

export function Popover({ trigger, children, align = "right", label }: { trigger: (open: boolean) => ReactNode; children: (close: () => void) => ReactNode; align?: "left" | "right"; label: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  // Keep the panel on screen: on a phone the trigger is rarely at the very edge, so a panel
  // anchored to it would spill off the other side. Nudge it back inside an 8px margin.
  useLayoutEffect(() => {
    if (!open || !panel.current) return setShift(0);
    const r = panel.current.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const left = r.left - shift;
    const right = r.right - shift;
    let dx = 0;
    if (left < 8) dx = 8 - left;
    else if (right > vw - 8) dx = vw - 8 - right;
    setShift(dx);
    // measure once per opening
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen((o) => !o)} className="block">
        {trigger(open)}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label={label}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className={`absolute top-full z-50 mt-3 max-w-[calc(100vw-1rem)] ${align === "right" ? "right-0" : "left-0"}`}
            style={{ marginLeft: shift, marginRight: -shift }}
          >
            <div ref={panel}>
            {children(() => setOpen(false))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
