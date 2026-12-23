/** Shared pieces for the homepage wallpapers (HeroWallpaper and SpaceWallpaper). */

export const W = 1600;
export const H = 1000;

/** Rounds so server and browser maths print identical attributes (avoids hydration mismatches). */
export const n = (v: number) => Math.round(v * 100) / 100;

export type Align = "xMidYMid" | "xMaxYMid";

/** One still drawing in the stack. Motion moves or fades the whole layer, never what is inside it. */
export function Layer({ align, depth, motion, className = "", children }: { align: Align; depth?: number; motion?: string; className?: string; children: React.ReactNode }) {
  return (
    <div data-depth={depth} className={`hw-layer absolute -inset-[3%] ${className}`}>
      <div className={`absolute inset-0 ${motion ?? ""}`}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio={`${align} slice`} className="h-full w-full" aria-hidden>{children}</svg>
      </div>
    </div>
  );
}

/** A four-pointed sparkle star. */
export const Sparkle = ({ x, y, s, fill = "#fff" }: { x: number; y: number; s: number; fill?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 -12 L1.3 -1.3 L12 0 L1.3 1.3 L0 12 L-1.3 1.3 L-12 0 L-1.3 -1.3 Z" fill={fill} />
    <circle r={1.8} fill={fill} />
  </g>
);
