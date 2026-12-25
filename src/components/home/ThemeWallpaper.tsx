/**
 * The homepage picture for each theme that is not Midnight or Comet: the caravan for Parchment, the
 * olive tree for Olive Garden, the fishing boat for Ocean, and so on.
 *
 * The pictures are painted by scripts/build-wallpapers.ts into public/wallpapers, in a wide and a
 * tall (phone) composition, each as three stacked layers. They are CSS backgrounds (.tw-* in
 * globals.css), so a visitor only downloads the picture of the theme they use. Only whole layers
 * move, as in HeroWallpaper, and data-depth gives the hero its mouse parallax.
 */
export function ThemeWallpaper() {
  return (
    <>
      {([["back", 3], ["mid", 9], ["front", 16]] as const).map(([layer, depth]) => (
        <div key={layer} data-depth={depth} className="hw-layer absolute -inset-[3%]">
          <div className={`tw-layer tw-${layer}`} />
        </div>
      ))}
    </>
  );
}
