import Image from "next/image";

/**
 * The Last Supper relief in two metals, cut out on transparent backgrounds.
 * Silver suits the cool and monochrome themes; gold suits the warm ones. Which one shows is
 * decided in CSS (globals.css, "Logo metal by theme"), so it follows a theme change instantly.
 */
const ART = {
  gold: { sm: "/brand/last-supper-sm.webp", lg: "/brand/last-supper.webp" },
  silver: { sm: "/brand/last-supper-silver-sm.webp", lg: "/brand/last-supper-silver.webp" },
} as const;

/**
 * Bible Gallery mark: the Last Supper relief, in gold or silver to suit the theme.
 * Size it by height (for example `h-9`); the width follows the artwork.
 */
export function BrandMark({ className = "h-8", priority = false, large = false }: { className?: string; priority?: boolean; large?: boolean }) {
  const size = large ? { width: 1200, height: 442 } : { width: 420, height: 155 };
  return (
    <>
      {(["gold", "silver"] as const).map((metal) => (
        <Image
          key={metal}
          src={ART[metal][large ? "lg" : "sm"]}
          {...size}
          alt=""
          aria-hidden
          priority={priority}
          loading={priority ? undefined : "lazy"}
          unoptimized
          draggable={false}
          className={`brand-mark brand-${metal} w-auto select-none ${className}`}
        />
      ))}
    </>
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
