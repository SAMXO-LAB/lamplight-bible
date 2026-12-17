import { useId } from "react";

/** Paths of the Bible Gallery mark, drawn on a 48 by 48 grid: a flame of light rising from an open book. */
const FLAME = "M24.6 3.5c-1.2 3.6-.6 6.6 1.6 9.4 2.6 3.3 6.1 5.9 6.1 11a8.3 8.3 0 0 1-16.6 0c0-3.4 1.6-5.6 3.4-7.6.2 2.2 1.1 3.6 2.5 4.4-.9-4.9.1-9.5 3-17.2Z";
const CORE = "M24 17.6c1.6 2.4 3.4 3.9 3.4 6.6a3.4 3.4 0 0 1-6.8 0c0-2.3 1.8-3.9 3.4-6.6Z";
const LEAVES = "M4.5 34.2c7-3.7 13.5-3.5 19.5 1 6-4.5 12.5-4.7 19.5-1v1.6c-7-3.4-13.5-3.2-19.5 1.3-6-4.5-12.5-4.7-19.5-1.3Z";
const BOOK = "M4.5 36.4c7-3.6 13.5-3.4 19.5 1.1 6-4.5 12.5-4.7 19.5-1.1v5.4c-7-3.5-13.5-3.3-19.5 1.2-6-4.5-12.5-4.7-19.5-1.2Z";

/**
 * Bible Gallery mark: a flame of light rising from an open book ("Thy word is a lamp unto my feet").
 * `tile` sets it on a dark, gold-rimmed square, as the favicon and app icon do.
 */
export function BrandMark({ className = "h-7 w-7", animated = false, tile = false }: { className?: string; animated?: boolean; tile?: boolean }) {
  const id = useId().replace(/:/g, "");
  const art = (
    <>
      <ellipse cx="24" cy="21" rx="13" ry="14" fill={`url(#${id}-halo)`} className={animated ? "brand-glow" : undefined} />
      <g className={animated ? "brand-flame" : undefined}>
        <path d={FLAME} fill={`url(#${id}-flame)`} />
        <path d={CORE} fill={`url(#${id}-core)`} />
      </g>
      <path d={LEAVES} fill={`url(#${id}-gold)`} opacity="0.55" />
      <path d={BOOK} fill={`url(#${id}-gold)`} />
      <path d="M24 37.5V43" stroke="#2a1a08" strokeWidth="0.9" strokeLinecap="round" opacity="0.45" />
    </>
  );
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6dc9c" />
          <stop offset="0.5" stopColor="#d6a24a" />
          <stop offset="1" stopColor="#9a6420" />
        </linearGradient>
        <radialGradient id={`${id}-halo`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd98a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-flame`} x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0" stopColor="#ffe7a3" />
          <stop offset="0.5" stopColor="#f0b452" />
          <stop offset="1" stopColor="#c06a1f" />
        </linearGradient>
        <linearGradient id={`${id}-core`} x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0" stopColor="#fffdf5" />
          <stop offset="1" stopColor="#ffe3a0" />
        </linearGradient>
      </defs>
      {tile ? (
        <>
          <rect width="48" height="48" rx="11" fill="#14110d" />
          <rect x="0.75" y="0.75" width="46.5" height="46.5" rx="10.3" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="1.2" opacity="0.55" />
          <g transform="translate(4.8 4.2) scale(0.8)">{art}</g>
        </>
      ) : (
        art
      )}
    </svg>
  );
}

/** Wordmark used in the header and footer. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display font-semibold tracking-tight ${className}`}>
      Bible <span className="brand-gallery italic">Gallery</span>
    </span>
  );
}
