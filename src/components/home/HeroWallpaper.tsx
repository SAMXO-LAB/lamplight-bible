import { rng } from "@/components/story/cartoon/palette";

/**
 * The homepage wallpaper: a quiet night over the hills of Bethlehem, drawn in code.
 * Layered hills fade into mist, a little town glows under the star, and the sky is full of
 * fine stars along a soft Milky Way. In the Christmas theme the hills are under snow, with
 * fir trees strung with red and white lights.
 *
 * Built for smoothness: the picture is split into stacked SVG layers that never change
 * inside. All motion moves or fades a whole layer (transform and opacity only), which the
 * browser does on the GPU without repainting the drawing. Layers carry data-depth, which
 * the hero uses for mouse parallax. Motion stops under prefers-reduced-motion.
 * Pure and deterministic, so it renders on the server.
 */

const W = 1600;
const H = 1000;
const STAR = { x: 780, y: 250 };
const TOWN = { x: 790, y: 676 };

/** Rounds so server and browser maths print identical attributes (avoids hydration mismatches). */
const n = (v: number) => Math.round(v * 100) / 100;

/** A smooth hill line through the given points, closed down to the bottom edge. */
function hill(points: [number, number][]) {
  let d = `M-60 ${H} L-60 ${points[0][1]} L${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const mx = (x0 + x1) / 2;
    d += ` C${mx} ${y0} ${mx} ${y1} ${x1} ${y1}`;
  }
  const last = points[points.length - 1];
  return `${d} L${W + 60} ${last[1]} L${W + 60} ${H} Z`;
}

/** Just the top line of a hill, for rim light and snow edges. */
function ridgeLine(points: [number, number][]) {
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const mx = (x0 + x1) / 2;
    d += ` C${mx} ${y0} ${mx} ${y1} ${x1} ${y1}`;
  }
  return d;
}

const FAR: [number, number][] = [[-60, 628], [180, 600], [420, 626], [700, 596], [980, 620], [1240, 588], [1460, 612], [1660, 596]];
const MID: [number, number][] = [[-60, 690], [240, 664], [520, 694], [800, 652], [1080, 688], [1340, 660], [1660, 684]];
const NEAR: [number, number][] = [[-60, 790], [260, 752], [560, 786], [880, 760], [1180, 798], [1440, 764], [1660, 780]];
const FRONT: [number, number][] = [[-60, 880], [300, 852], [640, 892], [980, 870], [1300, 846], [1660, 874]];

type Align = "xMidYMid" | "xMinYMid";

function Layer({ align, depth, motion, className = "", children }: { align: Align; depth?: number; motion?: string; className?: string; children: React.ReactNode }) {
  return (
    <div data-depth={depth} className={`hw-layer absolute -inset-[3%] ${className}`}>
      <div className={`absolute inset-0 ${motion ?? ""}`}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio={`${align} slice`} className="h-full w-full" aria-hidden>{children}</svg>
      </div>
    </div>
  );
}

/** A four-pointed sparkle star. */
const Sparkle = ({ x, y, s, fill = "#fff" }: { x: number; y: number; s: number; fill?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 -12 L1.3 -1.3 L12 0 L1.3 1.3 L0 12 L-1.3 1.3 L-12 0 L-1.3 -1.3 Z" fill={fill} />
    <circle r={1.8} fill={fill} />
  </g>
);

/** A cypress, tall and narrow, as they stand on the hills of Judea. */
const Cypress = ({ x, y, h, fill }: { x: number; y: number; h: number; fill: string }) => (
  <path d={`M${x} ${y - h} C${x + h * 0.11} ${y - h * 0.7} ${x + h * 0.13} ${y - h * 0.25} ${x + h * 0.05} ${y} L${x - h * 0.05} ${y} C${x - h * 0.13} ${y - h * 0.25} ${x - h * 0.11} ${y - h * 0.7} ${x} ${y - h} Z`} fill={fill} />
);

/** A fir tree with snow on its boughs and, optionally, a string of lights. */
function Fir({ x, y, h, lights, seed }: { x: number; y: number; h: number; lights?: boolean; seed: number }) {
  const r = rng(seed);
  const tiers = 4;
  const w = h * 0.42;
  return (
    <g>
      <rect x={n(x - h * 0.025)} y={n(y - h * 0.12)} width={n(h * 0.05)} height={n(h * 0.14)} fill="#2a1a14" />
      {Array.from({ length: tiers }, (_, i) => {
        const top = y - h + (i * h * 0.8) / tiers;
        const bot = top + h * 0.38;
        const half = (w * (0.45 + (i / (tiers - 1)) * 0.55)) / 2;
        return (
          <g key={i}>
            <path d={`M${n(x)} ${n(top)} L${n(x + half)} ${n(bot)} Q${n(x)} ${n(bot + 6)} ${n(x - half)} ${n(bot)} Z`} fill={i % 2 ? "#0f4a35" : "#11573e"} />
            <path d={`M${n(x - half)} ${n(bot)} Q${n(x)} ${n(bot + 6)} ${n(x + half)} ${n(bot)} Q${n(x + half * 0.5)} ${n(bot - 5)} ${n(x)} ${n(bot - 2)} Q${n(x - half * 0.5)} ${n(bot - 5)} ${n(x - half)} ${n(bot)} Z`} fill="#f4f8fc" opacity={0.92} />
          </g>
        );
      })}
      <path d={`M${n(x)} ${n(y - h)} l${n(h * 0.05)} ${n(h * 0.06)} l${n(-h * 0.1)} 0 Z`} fill="#f4f8fc" />
      {lights &&
        Array.from({ length: 9 }, (_, i) => {
          const t = 0.22 + (i / 8) * 0.7;
          const half = (w * t) / 2;
          const ly = y - h + t * h * 0.95;
          return <circle key={i} cx={n(x + (r() * 2 - 1) * half * 0.8)} cy={n(ly)} r={n(h * 0.016 + 0.8)} fill={["#ff3b4e", "#ffffff", "#ffd36b"][i % 3]} />;
        })}
    </g>
  );
}

export function HeroWallpaper({ align = "xMidYMid" }: { align?: Align }) {
  const r = rng(20261215);
  const stars = Array.from({ length: 220 }, () => {
    const y = Math.pow(r(), 1.35) * 560;
    return { x: n(r() * W), y: n(y), s: n(0.4 + r() * 1.2), o: n(0.3 + (1 - y / 560) * 0.7) };
  });
  // a denser drift of tiny stars along the Milky Way, running from lower left to upper right
  const milky = Array.from({ length: 260 }, () => {
    const t = r();
    const off = (r() + r() + r() - 1.5) * 70;
    return { x: n(-40 + t * 1700 + off * 0.45), y: n(540 - t * 520 + off), s: n(0.3 + r() * 0.7), o: n(0.25 + r() * 0.5) };
  });
  const sparkles = Array.from({ length: 11 }, () => ({ x: n(80 + r() * (W - 160)), y: n(40 + r() * 360), s: n(0.45 + r() * 0.6) }));
  const houses = Array.from({ length: 16 }, (_, i) => {
    const x = TOWN.x - 190 + i * 24 + (r() - 0.5) * 8;
    const dist = Math.abs(x - TOWN.x) / 200;
    const h = n(16 + r() * 18 + (1 - dist) * 14);
    const w = n(20 + r() * 14);
    return { x: n(x), w, h, y: n(TOWN.y - h + dist * dist * 22), win: r() > 0.25, win2: r() > 0.6, dome: i === 7 || i === 11 };
  });

  const half = Math.ceil(stars.length / 2);
  return (
    <div className="hero-wallpaper relative h-full w-full overflow-hidden bg-[#070c1c]" role="img" aria-label="A starry night over the hills of Bethlehem">
      {/* night sky, the Milky Way and steady stars */}
      <Layer align={align} depth={3}>
        <defs>
          <linearGradient id="hw-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#050916" />
            <stop offset="0.3" stopColor="#0b1631" />
            <stop offset="0.5" stopColor="#15264a" />
            <stop offset="0.6" stopColor="#24375f" />
            <stop offset="0.66" stopColor="#465479" />
            <stop offset="0.7" stopColor="#7d7590" />
          </linearGradient>
          <radialGradient id="hw-horizon" cx={TOWN.x} cy={TOWN.y - 40} r="620" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#f3c58d" stopOpacity="0.5" />
            <stop offset="0.35" stopColor="#c88a83" stopOpacity="0.18" />
            <stop offset="1" stopColor="#c88a83" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="hw-milky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c9d6ff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#c9d6ff" stopOpacity="0.13" />
            <stop offset="1" stopColor="#c9d6ff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="hw-neb"><stop offset="0" stopColor="#6d7fd8" stopOpacity="0.22" /><stop offset="1" stopColor="#6d7fd8" stopOpacity="0" /></radialGradient>
          <radialGradient id="hw-neb2"><stop offset="0" stopColor="#b07ab8" stopOpacity="0.14" /><stop offset="1" stopColor="#b07ab8" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width={W} height={H} fill="url(#hw-sky)" />
        <g transform="rotate(-18 800 300)">
          <rect x={-200} y={210} width={2000} height={190} fill="url(#hw-milky)" />
          <rect x={-200} y={265} width={2000} height={80} fill="url(#hw-milky)" />
        </g>
        <ellipse cx={1180} cy={150} rx={420} ry={140} fill="url(#hw-neb)" />
        <ellipse cx={360} cy={360} rx={380} ry={120} fill="url(#hw-neb2)" />
        <rect width={W} height={H} fill="url(#hw-horizon)" />
        {milky.map((s, i) => <circle key={`m${i}`} cx={s.x} cy={s.y} r={s.s} fill="#eef2ff" opacity={s.o} />)}
        {stars.slice(0, half).map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#fff" opacity={s.o} />)}
      </Layer>

      {/* twinkling stars: half of them fade in and out */}
      <Layer align={align} depth={3} motion="hw-twinkle-a">
        {stars.slice(half).map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#fff" opacity={s.o} />)}
        {sparkles.map((b, i) => <Sparkle key={i} {...b} fill={i % 4 === 0 ? "#ffe9b8" : "#ffffff"} />)}
      </Layer>

      {/* the star over Bethlehem, with its beam falling on the town (on phones it moves up and right, clear of the headline) */}
      <Layer align={align} depth={5} motion="hw-star" className="max-sm:translate-x-[26%] max-sm:-translate-y-[9%]">
        <defs>
          <radialGradient id="hw-stargl"><stop offset="0" stopColor="#fffbe8" stopOpacity="0.95" /><stop offset="0.18" stopColor="#ffe9b0" stopOpacity="0.4" /><stop offset="1" stopColor="#ffe9b0" stopOpacity="0" /></radialGradient>
          <linearGradient id="hw-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff4d4" stopOpacity="0.2" /><stop offset="1" stopColor="#fff4d4" stopOpacity="0" /></linearGradient>
        </defs>
        <path d={`M${STAR.x - 4} ${STAR.y + 20} L${TOWN.x - 120} ${TOWN.y} L${TOWN.x + 120} ${TOWN.y} L${STAR.x + 4} ${STAR.y + 20} Z`} fill="url(#hw-beam)" />
        <g transform={`translate(${STAR.x} ${STAR.y})`}>
          <circle r={150} fill="url(#hw-stargl)" />
          <path d="M0 -70 L5 -5 L56 0 L5 5 L0 92 L-5 5 L-56 0 L-5 -5 Z" fill="#fffaf0" />
          <path d="M0 -24 L3 -3 L24 0 L3 3 L0 24 L-3 3 L-24 0 L-3 -3 Z" fill="#ffffff" transform="rotate(45)" opacity={0.85} />
          <circle r={5} fill="#fff" />
        </g>
      </Layer>

      {/* far hills and mist */}
      <Layer align={align} depth={8} motion="hw-clouds">
        <defs>
          <linearGradient id="hw-mist" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b9c3dc" stopOpacity="0" />
            <stop offset="0.6" stopColor="#b9c3dc" stopOpacity="0.2" />
            <stop offset="1" stopColor="#b9c3dc" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={hill(FAR)} fill="#36456d" />
        <path d={ridgeLine(FAR)} stroke="#f3d3a6" strokeOpacity={0.22} strokeWidth={1.5} fill="none" />
        <rect x={-60} y={600} width={W + 120} height={110} fill="url(#hw-mist)" />
      </Layer>

      {/* the middle hill with the little town of Bethlehem */}
      <Layer align={align} depth={14}>
        <defs>
          <radialGradient id="hw-townglow" cx={TOWN.x} cy={TOWN.y - 20} r="230" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffcf7d" stopOpacity="0.38" />
            <stop offset="1" stopColor="#ffcf7d" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={TOWN.x} cy={TOWN.y - 20} r={230} fill="url(#hw-townglow)" />
        <path d={hill(MID)} fill="#212f52" />
        <g fill="#1a2645">
          {houses.map((h, i) => (
            <g key={i}>
              <rect x={h.x} y={h.y} width={h.w} height={TOWN.y + 30 - h.y} />
              {h.dome && <path d={`M${h.x + 2} ${h.y} a${n(h.w / 2 - 2)} ${n(h.w / 2 - 2)} 0 0 1 ${n(h.w - 4)} 0 Z`} />}
            </g>
          ))}
        </g>
        {houses.map((h, i) => (
          <g key={i} fill="#ffd27e">
            {h.win && <rect x={n(h.x + h.w * 0.3)} y={n(h.y + h.h * 0.35)} width={3.6} height={5} rx={0.8} />}
            {h.win2 && <rect x={n(h.x + h.w * 0.65)} y={n(h.y + h.h * 0.55)} width={3.4} height={4.6} rx={0.8} />}
          </g>
        ))}
        <path d={ridgeLine(MID)} stroke="#f3d3a6" strokeOpacity={0.16} strokeWidth={1.2} fill="none" />
      </Layer>

      {/* Christmas: snow on the far hills and the roofs */}
      <Layer align={align} depth={14} className="xmas-only">
        {houses.map((h, i) => (
          <rect key={i} x={n(h.x - 1.5)} y={n(h.y - 3)} width={n(h.w + 3)} height={4.5} rx={2.2} fill="#f2f6fb" opacity={h.dome ? 0 : 0.95} />
        ))}
        <path d={ridgeLine(MID)} stroke="#eef3f9" strokeOpacity={0.55} strokeWidth={5} fill="none" strokeLinecap="round" />
      </Layer>

      {/* a shooting star now and then */}
      <div className="hw-shooting pointer-events-none absolute left-0 top-[6%] h-4 w-40" aria-hidden>
        <svg viewBox="0 -50 160 54" className="h-full w-full overflow-visible">
          <defs><linearGradient id="hw-ray2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff6dc" /><stop offset="1" stopColor="#fff6dc" stopOpacity="0" /></linearGradient></defs>
          <line x1={0} y1={0} x2={150} y2={-46} stroke="url(#hw-ray2)" strokeWidth={2.2} strokeLinecap="round" />
        </svg>
      </div>

      {/* near hills with cypresses and an olive tree (all year) */}
      <Layer align={align} depth={22} className="xmas-hide">
        <path d={hill(NEAR)} fill="#141d38" />
        <rect x={-60} y={735} width={W + 120} height={80} fill="url(#hw-mist)" opacity={0.6} />
        {[[180, 762, 120], [212, 766, 86], [1250, 790, 110], [1282, 792, 80], [1500, 770, 96]].map(([x, y, h], i) => <Cypress key={i} x={x} y={y} h={h} fill="#10182f" />)}
      </Layer>
      <Layer align={align} depth={32} className="xmas-hide">
        <path d={hill(FRONT)} fill="#0a1022" />
        <g transform="translate(1390 852)" fill="#0a1022">
          <path d="M-8 0 C-6 -36 -20 -62 -4 -94 C4 -110 -4 -128 6 -142 L13 -137 C6 -120 16 -106 9 -90 C2 -68 12 -36 10 0 Z" />
          {[[-80, -134, 42], [-34, -168, 50], [22, -176, 54], [76, -150, 46], [-100, -104, 30], [104, -116, 32], [-8, -136, 44]].map(([x, y, rr], i) => (
            <ellipse key={i} cx={x} cy={y} rx={rr} ry={rr * 0.6} />
          ))}
        </g>
        {[[90, 884, 150], [124, 886, 104], [560, 890, 90]].map(([x, y, h], i) => <Cypress key={i} x={x} y={y} h={h} fill="#0a1022" />)}
      </Layer>

      {/* Christmas: snowy hills and fir trees strung with red and white lights */}
      <Layer align={align} depth={22} className="xmas-only">
        <defs>
          <linearGradient id="hw-snow1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c9d6e8" /><stop offset="1" stopColor="#7d8eab" /></linearGradient>
        </defs>
        <path d={hill(NEAR)} fill="url(#hw-snow1)" />
        <path d={ridgeLine(NEAR)} stroke="#ffffff" strokeOpacity={0.7} strokeWidth={2} fill="none" />
        {[[180, 768, 70], [214, 772, 52], [1240, 800, 66], [1276, 802, 48], [1500, 776, 58]].map(([x, y, h], i) => <Fir key={i} x={x} y={y} h={h} seed={i + 3} />)}
      </Layer>
      <Layer align={align} depth={32} className="xmas-only">
        <defs>
          <linearGradient id="hw-snow2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f3f7fc" /><stop offset="1" stopColor="#b6c4d9" /></linearGradient>
        </defs>
        <path d={hill(FRONT)} fill="url(#hw-snow2)" />
        <path d={ridgeLine(FRONT)} stroke="#ffffff" strokeWidth={2.5} fill="none" />
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M${120 + i * 170} ${890 + (i % 3) * 22} q50 -10 110 0`} stroke="#9fb0c9" strokeOpacity={0.45} strokeWidth={2} fill="none" strokeLinecap="round" />
        ))}
        {[[1330, 860, 150, true], [1430, 866, 120, false], [1520, 858, 170, true], [96, 890, 160, true], [170, 894, 110, false], [580, 896, 92, false]].map(([x, y, h, lights], i) => (
          <Fir key={i} x={x as number} y={y as number} h={h as number} lights={lights as boolean} seed={i + 11} />
        ))}
      </Layer>
    </div>
  );
}
