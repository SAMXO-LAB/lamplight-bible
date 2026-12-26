"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

const noop = () => () => {};

/**
 * Bottom sheet on mobile, centred dialog on larger screens. Rendered into <body> so that no
 * ancestor (such as the blurred sticky header) can trap or clip it.
 */
export function Sheet({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    // keep the page behind from scrolling while the sheet is up
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", k);
      html.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
          <motion.button type="button" aria-label="Close" className="absolute inset-0 bg-black/45 backdrop-blur-[3px] app:bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }} transition={{ duration: 0.3 }} onClick={onClose} />
          <motion.div
            initial={{ y: "100%", opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0.6, transition: { duration: 0.2, ease: "easeIn" } }}
            transition={{ type: "spring", stiffness: 380, damping: 38, mass: 0.9 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => { if (info.offset.y > 120 || info.velocity.y > 600) onClose(); }}
            className={`app-sheet relative flex max-h-[88dvh] w-full flex-col rounded-t-[28px] border border-b-0 border-line bg-raised shadow-[0_-20px_60px_-20px_rgba(0,0,0,.45)] sm:max-h-[85vh] sm:rounded-3xl sm:border-b ${wide ? "sm:max-w-3xl" : "sm:max-w-lg"}`}
          >
            <span aria-hidden className="mx-auto mt-2.5 block h-1.5 w-10 shrink-0 rounded-full bg-ink/15 sm:hidden" />
            <div className="app-sheet-head flex shrink-0 items-start justify-between gap-6 px-6 pb-4 pt-4 sm:px-8 sm:pt-7 app:px-5 app:pb-3 app:pt-3">
              <h2 className="display text-[1.9rem] text-ink sm:text-3xl app:self-center app:font-sans! app:text-[1.15rem]! app:font-semibold! app:tracking-normal!">{title}</h2>
              <button type="button" onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink/5 transition hover:bg-ink/10" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-y-auto overscroll-contain px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-8 sm:pb-8 app:px-5" onPointerDownCapture={(e) => e.stopPropagation()}>
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
