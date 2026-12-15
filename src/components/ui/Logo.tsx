import { useId } from "react";

/**
 * Bible Gallery mark: an arched gallery frame holding an open book, with a star of light
 * rising from its pages.
 */
export function BrandMark({ className = "h-7 w-7", animated = false }: { className?: string; animated?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6dc9a" />
          <stop offset="0.5" stopColor="#d4a24c" />
          <stop offset="1" stopColor="#9c6a22" />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="0.5" cy="0.42" r="0.5">
          <stop offset="0" stopColor="#ffe7a6" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffe7a6" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* arched frame */}
      <path d="M5 29.5V13.5a11 11 0 0 1 22 0v16Z" fill={`url(#${id}-gold)`} />
      <path d="M8 27V13.8a8 8 0 0 1 16 0V27Z" fill="#1d1530" />
      <circle cx="16" cy="15" r="8" fill={`url(#${id}-glow)`} className={animated ? "brand-glow" : undefined} />
      {/* star of light */}
      <g className={animated ? "brand-star" : undefined}>
        <path d="M16 8.6l1.05 4.2 4.2 1.05-4.2 1.05L16 19.1l-1.05-4.2-4.2-1.05 4.2-1.05Z" fill="#fff4cf" />
      </g>
      {/* open book */}
      <path d="M9.6 25.4c2.3-1.2 4.4-1.2 6.4.2 2-1.4 4.1-1.4 6.4-.2v-3.6c-2.3-1.2-4.4-1.2-6.4.2-2-1.4-4.1-1.4-6.4-.2Z" fill={`url(#${id}-gold)`} />
      <path d="M16 22v3.6" stroke="#1d1530" strokeWidth="0.7" />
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
