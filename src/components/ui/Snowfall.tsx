/**
 * The Christmas sky behind every page: fine stars, some of them twinkling, and a light
 * snowfall in front. Pure CSS (see .xmas-stars and .snowfall); hidden in other themes.
 */
export function Snowfall() {
  return (
    <>
      <div aria-hidden className="xmas-stars xmas-only">
        <i />
        <i />
      </div>
      <div aria-hidden className="snowfall xmas-only">
        <i />
      </div>
    </>
  );
}
