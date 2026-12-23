import { rng } from "@/components/story/cartoon/palette";
import { H, Layer, Sparkle, W, n, type Align } from "./wallpaper-parts";

/**
 * The wallpaper in the Space Universe theme: a calm violet sky with fine stars, and real
 * photographs kept small in it: Saturn (Cassini), the Earth (Suomi NPP) and the spiral galaxy
 * NGC 1300 (Hubble). The credits are on the About page.
 *
 * The photographs are CSS backgrounds (.sp-* in globals.css), so other themes never download
 * them, and their sizes follow the container, for the homepage and the sign-in panel alike.
 * Only whole layers move, as in HeroWallpaper. The left side stays quiet for the headline.
 */
function Photo({ name, depth }: { name: string; depth: number }) {
  return (
    <div data-depth={depth} className="hw-layer absolute inset-0">
      <div className={`sp-photo sp-${name}`} />
    </div>
  );
}

export function SpaceWallpaper({ align }: { align: Align }) {
  const r = rng(777001);
  const stars = Array.from({ length: 230 }, () => ({ x: n(r() * W), y: n(r() * H), s: n(0.4 + Math.pow(r(), 3) * 1.5), o: n(0.25 + r() * 0.65), c: r() }));
  const half = Math.ceil(stars.length / 2);

  return (
    <div className="sp-scene absolute inset-0 overflow-hidden">
      <div className="absolute inset-y-0 right-0 w-full max-sm:w-[260%] max-sm:-translate-y-[17%]">
        <Layer align={align} depth={3}>
          <defs>
            <linearGradient id="sp-sky" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#05040c" />
              <stop offset="0.55" stopColor="#0c0820" />
              <stop offset="1" stopColor="#120a2b" />
            </linearGradient>
            <radialGradient id="sp-n1"><stop offset="0" stopColor="#7a4be0" stopOpacity="0.5" /><stop offset="0.5" stopColor="#5a36b8" stopOpacity="0.18" /><stop offset="1" stopColor="#5a36b8" stopOpacity="0" /></radialGradient>
            <radialGradient id="sp-n2"><stop offset="0" stopColor="#d65aa8" stopOpacity="0.32" /><stop offset="1" stopColor="#d65aa8" stopOpacity="0" /></radialGradient>
            <radialGradient id="sp-n3"><stop offset="0" stopColor="#2f8fd6" stopOpacity="0.3" /><stop offset="1" stopColor="#2f8fd6" stopOpacity="0" /></radialGradient>
          </defs>
          <rect width={W} height={H} fill="url(#sp-sky)" />
          <g transform="rotate(-24 1150 450)">
            <ellipse cx={1150} cy={430} rx={720} ry={300} fill="url(#sp-n1)" />
            <ellipse cx={1380} cy={600} rx={420} ry={190} fill="url(#sp-n2)" />
            <ellipse cx={860} cy={300} rx={430} ry={170} fill="url(#sp-n3)" />
          </g>
          {stars.slice(0, half).map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.s} fill={s.c > 0.85 ? "#ffdcb8" : s.c > 0.65 ? "#c4d4ff" : "#fff"} opacity={s.o} />)}
        </Layer>
        <Layer align={align} depth={5} motion="hw-twinkle-a">
          {stars.slice(half).map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#fff" opacity={s.o} />)}
          <Sparkle x={870} y={260} s={0.9} />
          <Sparkle x={1500} y={655} s={0.7} fill="#ffe1c4" />
        </Layer>
      </div>
      <Photo name="galaxy" depth={8} />
      <Photo name="saturn" depth={16} />
      <Photo name="earth" depth={24} />
    </div>
  );
}
