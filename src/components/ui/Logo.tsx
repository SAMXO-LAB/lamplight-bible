import Image from "next/image";

/** The golden Last Supper, cut out on a transparent background. Width over height of the artwork. */
export const BRAND_ART = { src: "/brand/last-supper-sm.webp", large: "/brand/last-supper.webp", width: 420, height: 154 } as const;

/**
 * Bible Gallery mark: a golden relief of the Last Supper.
 * Size it by height (for example `h-9`); the width follows the artwork.
 */
export function BrandMark({ className = "h-8", priority = false, large = false }: { className?: string; priority?: boolean; large?: boolean }) {
  return (
    <Image
      src={large ? BRAND_ART.large : BRAND_ART.src}
      width={large ? 1200 : BRAND_ART.width}
      height={large ? 440 : BRAND_ART.height}
      alt=""
      aria-hidden
      priority={priority}
      unoptimized
      draggable={false}
      className={`brand-mark w-auto select-none ${className}`}
    />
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
