/**
 * The sky behind every page in the Christmas and Space Universe themes: fine stars, some of
 * them twinkling. Christmas adds a light snowfall in front. Pure CSS (see .xmas-stars and
 * .snowfall); hidden in other themes.
 */
export function Snowfall() {
  return (
    <>
      <div aria-hidden className="xmas-stars xmas-only space-only">
        <i />
        <i />
      </div>
      <div aria-hidden className="snowfall xmas-only">
        <i />
      </div>
    </>
  );
}
