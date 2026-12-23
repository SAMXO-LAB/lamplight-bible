import type { ReactNode } from "react";

/**
 * The wallpaper in the Space Universe theme: real photographs, set together as one view. Saturn
 * (Cassini) and the Earth (Suomi NPP) in front of the spiral galaxy NGC 1300 and thousands of
 * far galaxies in the eXtreme Deep Field (both Hubble). The credits are on the About page.
 *
 * The photos are CSS backgrounds (.sp-* in globals.css), so other themes never download them.
 * Sizes follow the container, so it works across the homepage and in the sign-in panel. Only
 * whole layers move, as in HeroWallpaper. The left side stays dark and quiet for the headline.
 */
function Photo({ name, depth, children }: { name: string; depth: number; children?: ReactNode }) {
  return (
    <div data-depth={depth} className="hw-layer absolute inset-0">
      <div className={`sp-photo sp-${name}`}>{children}</div>
    </div>
  );
}

export function SpaceWallpaper() {
  return (
    <div className="sp-scene absolute inset-0 overflow-hidden bg-[#04030a]">
      <Photo name="deep" depth={4} />
      <Photo name="galaxy" depth={8} />
      <Photo name="saturn" depth={18} />
      <Photo name="earth" depth={30} />
    </div>
  );
}
