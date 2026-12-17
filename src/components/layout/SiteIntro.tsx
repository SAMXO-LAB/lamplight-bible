"use client";

import { useEffect, useRef } from "react";
import { BrandMark } from "@/components/ui/Logo";

/** sessionStorage key: set once the intro has played in this tab. */
export const INTRO_KEY = "bg:intro";

/**
 * The opening scene: a leather Bible rises, its cover swings open, a few leaves turn,
 * light spills from the title page, and the book gives way to the site.
 *
 * The scene is server-rendered and driven by CSS alone, so it starts with the first paint
 * rather than after hydration. The head script in layout.tsx marks <html data-intro="done">
 * when the intro already played in this tab or the visitor prefers reduced motion, which hides it.
 * A tap or a key skips it.
 */
export function SiteIntro() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const el = ref.current;
    if (!el || root.dataset.intro === "done") return;
    try {
      sessionStorage.setItem(INTRO_KEY, "1");
    } catch {}
    const finish = () => {
      root.dataset.intro = "done";
    };
    const total = window.setTimeout(finish, 3600);
    let skipTimer = 0;
    const skip = () => {
      if (el.classList.contains("si-skip")) return;
      el.classList.add("si-skip");
      window.clearTimeout(total);
      skipTimer = window.setTimeout(finish, 380);
    };
    el.addEventListener("pointerdown", skip);
    window.addEventListener("keydown", skip);
    window.addEventListener("wheel", skip, { passive: true });
    return () => {
      window.clearTimeout(total);
      window.clearTimeout(skipTimer);
      el.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
      window.removeEventListener("wheel", skip);
    };
  }, []);

  return (
    <div ref={ref} className="site-intro" aria-hidden>
      <div className="si-halo" />
      <div className="si-stage">
        <div className="si-lift">
          <div className="si-book">
            <div className="si-shadow" />

            {/* the title page, waiting under the cover */}
            <div className="si-half si-title">
              <span className="si-paper" />
              <span className="si-gutter" />
              <span className="si-title-inner">
                <BrandMark large className="si-title-mark" />
                <span className="si-title-name">
                  Bible <i>Gallery</i>
                </span>
                <span className="si-rule" />
                <span className="si-title-tag">Not just reading the Bible.<br />Experiencing every chapter.</span>
              </span>
              <span className="si-bloom" />
            </div>

            {/* leaves that turn after the cover */}
            {[0, 1, 2].map((i) => (
              <div key={i} className={`si-half si-leaf si-leaf-${i}`}>
                <span className="si-face si-leaf-front"><Lines seed={i} /></span>
                <span className="si-face si-back si-leaf-back"><Lines seed={i + 3} /></span>
              </div>
            ))}

            {/* the cover swings open on its spine */}
            <div className="si-half si-cover">
              <span className="si-face si-cover-front">
                <span className="si-tooling" />
                <span className="si-cover-inner">
                  <BrandMark large priority className="si-cover-mark" />
                  <span className="si-cover-title">Holy Bible</span>
                </span>
                <span className="si-spine-edge" />
              </span>
              <span className="si-face si-back si-cover-back">
                <span className="si-endpaper" />
              </span>
            </div>
          </div>
        </div>
      </div>
      <span className="si-hint">Tap to skip</span>
    </div>
  );
}

/** Faint lines of type on a turning leaf. */
function Lines({ seed }: { seed: number }) {
  const rows = 13;
  return (
    <span className="si-lines">
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} style={{ width: `${i === rows - 1 ? 45 : 80 + ((i * 7 + seed * 13) % 18)}%` }} />
      ))}
    </span>
  );
}
