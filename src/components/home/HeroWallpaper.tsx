import { rng } from "@/components/story/cartoon/palette";

/**
 * The homepage wallpaper: Jerusalem on its hill above a sea at sunrise, drawn in code.
 * Pure and deterministic, so it renders on the server. Motion is CSS (see .hw-* in
 * globals.css) and stops under prefers-reduced-motion. Layers read --mx and --my
 * (set by the hero on pointer move) for a gentle parallax.
 */

const W = 1600;
const H = 1000;
const HORIZON = 640;
const SUN = { x: 760, y: 596 };

/** Rounds so server and browser maths print identical attributes (avoids hydration mismatches). */
const n = (v: number) => Math.round(v * 100) / 100;

function ridge(seed: number, base: number, amp: number, step: number, rough = 0.5) {
  const r = rng(seed);
  let d = `M0 ${H} L0 ${base}`;
  let y = base - amp * r();
  for (let x = 0; x <= W + step; x += step) {
    y = Math.min(base, Math.max(base - amp, y + (r() - 0.5) * amp * rough));
    d += ` Q${n(x - step / 2)} ${n(y - amp * 0.18 * r())} ${x} ${n(y)}`;
  }
  return `${d} L${W} ${H} Z`;
}

const layer = (depth: number) => ({ transform: `translate(calc(var(--mx, 0) * ${-depth}px), calc(var(--my, 0) * ${-depth * 0.5}px))` });

export function HeroWallpaper({ align = "xMidYMid" }: { align?: "xMidYMid" | "xMinYMid" }) {
  const r = rng(20261215);
  const stars = Array.from({ length: 150 }, () => {
    const y = Math.pow(r(), 1.6) * 470;
    return { x: n(r() * W), y: n(y), s: n(0.5 + r() * 1.4), o: n(0.35 + (1 - y / 470) * 0.65), d: n(2 + r() * 4), delay: n(-r() * 6) };
  });
  const bright = Array.from({ length: 9 }, () => ({ x: n(60 + r() * (W - 120)), y: n(30 + r() * 260), s: n(0.6 + r() * 0.7), delay: n(-r() * 5) }));
  const windows = Array.from({ length: 34 }, () => ({ x: n(120 + r() * 470), y: n(500 + r() * 52), w: n(3 + r() * 3), delay: n(-r() * 5), d: n(2.5 + r() * 3) }));
  const glints = Array.from({ length: 22 }, (_, i) => {
    const t = i / 21;
    return { y: n(HORIZON + 6 + t * t * 230), w: n(30 + t * 190 + r() * 40), dx: n((r() - 0.5) * 30), delay: n(-r() * 3) };
  });

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio={`${align} slice`} className="hero-wallpaper h-full w-full" role="img" aria-label="Jerusalem on its hill above the sea at sunrise">
      <defs>
        <linearGradient id="hw-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#070619" />
          <stop offset="0.25" stopColor="#1a1349" />
          <stop offset="0.45" stopColor="#43216c" />
          <stop offset="0.57" stopColor="#8f3567" />
          <stop offset="0.63" stopColor="#d8604c" />
          <stop offset="0.66" stopColor="#f6a159" />
          <stop offset="0.7" stopColor="#ffd795" />
        </linearGradient>
        <radialGradient id="hw-sunglow" cx={SUN.x} cy={SUN.y} r="640" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff1c4" stopOpacity="0.95" />
          <stop offset="0.12" stopColor="#ffc979" stopOpacity="0.65" />
          <stop offset="0.4" stopColor="#ff8a5c" stopOpacity="0.22" />
          <stop offset="1" stopColor="#ff8a5c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="hw-sun" cx="0.45" cy="0.4" r="0.6">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#fff4cf" />
          <stop offset="1" stopColor="#ffd98a" />
        </radialGradient>
        <linearGradient id="hw-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7b46a" />
          <stop offset="0.18" stopColor="#c35f5c" />
          <stop offset="0.5" stopColor="#5a2853" />
          <stop offset="1" stopColor="#170d27" />
        </linearGradient>
        <linearGradient id="hw-haze" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb878" stopOpacity="0" />
          <stop offset="0.8" stopColor="#ffb878" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffd8a0" stopOpacity="0.8" />
        </linearGradient>
        <linearGradient id="hw-cloud" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a2258" stopOpacity="0.9" />
          <stop offset="0.7" stopColor="#a8477a" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffb874" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="hw-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff0b8" />
          <stop offset="0.5" stopColor="#e6b257" />
          <stop offset="1" stopColor="#8a5a1c" />
        </linearGradient>
        <linearGradient id="hw-ray" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff0c0" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff0c0" stopOpacity="0" />
        </linearGradient>
        <filter id="hw-blur-xl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40" /></filter>
        <filter id="hw-blur-m" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="6" /></filter>
        <filter id="hw-blur-s"><feGaussianBlur stdDeviation="1.6" /></filter>
      </defs>

      {/* sky */}
      <rect width={W} height={H} fill="url(#hw-sky)" />
      <g style={layer(4)}>
        <g className="hw-nebula" filter="url(#hw-blur-xl)" opacity={0.55}>
          <ellipse cx={380} cy={170} rx={430} ry={110} fill="#6b3fb8" />
          <ellipse cx={1250} cy={110} rx={380} ry={80} fill="#2c6aa8" opacity={0.7} />
          <ellipse cx={820} cy={300} rx={300} ry={70} fill="#b1407e" opacity={0.6} />
        </g>
        {stars.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#fff" opacity={s.o} className="hw-twinkle" style={{ animationDuration: `${s.d}s`, animationDelay: `${s.delay}s` }} />
        ))}
        {bright.map((b, i) => (
          <g key={i} transform={`translate(${b.x} ${b.y}) scale(${b.s})`}>
            <g className="hw-sparkle" style={{ animationDelay: `${b.delay}s` }}>
              <path d="M0 -14 L1.6 -1.6 L14 0 L1.6 1.6 L0 14 L-1.6 1.6 L-14 0 L-1.6 -1.6 Z" fill="#fff" />
              <circle r={2.4} fill="#fff" />
            </g>
          </g>
        ))}
        <g className="hw-shooting">
          <line x1={0} y1={0} x2={150} y2={-46} stroke="url(#hw-ray)" strokeWidth={2.2} strokeLinecap="round" />
        </g>
      </g>

      {/* sun, glow and slowly turning rays */}
      <circle cx={SUN.x} cy={SUN.y} r={640} fill="url(#hw-sunglow)" className="hw-breathe" />
      <g className="hw-rays" style={{ transformOrigin: `${SUN.x}px ${SUN.y}px`, transformBox: "view-box", mixBlendMode: "screen" }}>
        {Array.from({ length: 30 }, (_, i) => {
          const a = (i / 30) * Math.PI * 2;
          const sp = 0.035 + (i % 3) * 0.012;
          const L = 1500;
          return (
            <path key={i} d={`M${SUN.x} ${SUN.y} L${n(SUN.x + Math.cos(a - sp) * L)} ${n(SUN.y + Math.sin(a - sp) * L)} L${n(SUN.x + Math.cos(a + sp) * L)} ${n(SUN.y + Math.sin(a + sp) * L)} Z`} fill="#ffe7b0" opacity={i % 2 ? 0.05 : 0.085} />
          );
        })}
      </g>
      <circle cx={SUN.x} cy={SUN.y} r={58} fill="url(#hw-sun)" className="hw-sun" />

      {/* clouds lit from below */}
      <g style={layer(10)}>
        {[
          { x: 120, y: 452, w: 520, h: 26, d: 0 },
          { x: 760, y: 420, w: 380, h: 18, d: -8 },
          { x: 1240, y: 470, w: 460, h: 22, d: -16 },
          { x: 420, y: 512, w: 640, h: 16, d: -4 },
          { x: 1320, y: 380, w: 300, h: 14, d: -12 },
        ].map((c, i) => (
          <g key={i} className="hw-cloud" style={{ animationDelay: `${c.d}s`, animationDuration: `${38 + i * 7}s` }}>
            <path d={`M${c.x} ${c.y} q${c.w * 0.12} ${-c.h * 1.4} ${c.w * 0.3} ${-c.h * 0.9} q${c.w * 0.16} ${-c.h * 1.5} ${c.w * 0.36} ${-c.h * 0.6} q${c.w * 0.2} ${-c.h * 0.6} ${c.w * 0.34} ${c.h * 0.4} q${-c.w * 0.4} ${c.h * 1.6} ${-c.w} ${c.h * 1.1} Z`} fill="url(#hw-cloud)" />
          </g>
        ))}
      </g>

      {/* far and middle mountains with haze */}
      <g style={layer(14)}>
        <path d={ridge(7, HORIZON, 120, 60, 0.7)} fill="#6a2f61" opacity={0.75} filter="url(#hw-blur-s)" />
        <rect x={-40} y={HORIZON - 140} width={W + 80} height={140} fill="url(#hw-haze)" opacity={0.75} />
        <path d={ridge(19, HORIZON + 2, 70, 44, 0.8)} fill="#46204f" />
      </g>

      {/* sea and the sun's path on the water */}
      <rect y={HORIZON} width={W} height={H - HORIZON} fill="url(#hw-sea)" />
      <rect y={HORIZON} width={W} height={3} fill="#ffe1a6" opacity={0.7} />
      <g style={layer(18)}>
        {glints.map((g, i) => (
          <g key={i} transform={`translate(${SUN.x + g.dx} ${g.y})`}>
            <rect x={n(-g.w / 2)} y={-1.5} width={g.w} height={3} rx={1.5} fill="#ffe7b4" className="hw-glint" style={{ animationDelay: `${g.delay}s` }} />
          </g>
        ))}
        {Array.from({ length: 14 }, (_, i) => (
          <g key={i} className="hw-ripple" style={{ animationDelay: `${-i * 0.9}s` }}>
            <path d={`M${(i * 211) % W} ${HORIZON + 40 + ((i * 53) % 260)} q30 -5 60 0`} stroke="#ffd7a4" strokeOpacity={0.25} strokeWidth={1.5} fill="none" />
          </g>
        ))}
      </g>

      {/* Jerusalem on its hill */}
      <g style={layer(24)}>
        <path d="M-20 1000 L-20 600 C40 585 70 566 110 562 L610 560 C640 570 672 606 700 640 C716 700 704 860 690 1000 Z" fill="#241232" />
        {/* city walls and towers */}
        <g fill="#1e0f2b">
          <rect x={104} y={518} width={510} height={46} />
          {Array.from({ length: 26 }, (_, i) => <rect key={i} x={106 + i * 19.6} y={510} width={10} height={10} />)}
          {[112, 236, 362, 500, 588].map((x, i) => (
            <g key={i}>
              <rect x={x} y={468 - (i % 2) * 14} width={30} height={96} />
              {[0, 1, 2].map((k) => <rect key={k} x={x + k * 11} y={460 - (i % 2) * 14} width={8} height={9} />)}
            </g>
          ))}
          {/* houses */}
          {[150, 182, 284, 312, 446, 470, 540].map((x, i) => <rect key={i} x={x} y={492 - (i % 3) * 8} width={26 + (i % 2) * 10} height={30} />)}
          {/* small domes */}
          {[196, 298, 556].map((x, i) => <path key={i} d={`M${x - 14} ${492 - (i % 2) * 6} a14 14 0 0 1 28 0 Z`} />)}
          {/* temple */}
          <rect x={360} y={444} width={120} height={78} />
          <rect x={350} y={438} width={140} height={10} />
          <rect x={414} y={368} width={4} height={22} />
        </g>
        {/* golden dome catching the sunrise */}
        <path d="M374 440 a46 46 0 0 1 92 0 Z" fill="url(#hw-gold)" />
        <path d="M444 404 a46 46 0 0 1 22 36 h-8 a40 40 0 0 0 -20 -32 Z" fill="#fff6d2" opacity={0.7} />
        <circle cx={416} cy={390} r={22} fill="#ffd98a" opacity={0.25} filter="url(#hw-blur-m)" className="hw-breathe" />
        {/* lit windows */}
        {windows.map((w, i) => (
          <rect key={i} x={w.x} y={w.y} width={w.w} height={w.w * 1.4} rx={0.8} fill="#ffcc6e" className="hw-window" style={{ animationDelay: `${w.delay}s`, animationDuration: `${w.d}s` }} />
        ))}
        {/* rim light along the hill top */}
        <path d="M110 562 L610 560 C640 570 672 606 700 640" stroke="#ffb46b" strokeOpacity={0.45} strokeWidth={2} fill="none" />
      </g>

      {/* birds crossing the sky */}
      <g className="hw-birds">
        {[
          [0, 0, 1], [34, -14, 0.8], [62, 8, 0.9], [90, -22, 0.7], [118, -4, 0.75], [-30, 18, 0.65],
        ].map(([x, y, s], i) => (
          <g key={i} transform={`translate(${x} ${300 + y}) scale(${s})`}>
            <g className="hw-flap" style={{ animationDelay: `${-i * 0.13}s` }}>
              <path d="M-12 0 Q-6 -7 0 0 Q6 -7 12 0" stroke="#1b0f28" strokeWidth={2.6} fill="none" strokeLinecap="round" />
            </g>
          </g>
        ))}
      </g>

      {/* foreground: shepherd, flock and an olive tree on the near hill */}
      <g style={layer(40)}>
        <path d="M-40 1000 L-40 930 C200 880 420 900 620 910 C860 920 1060 860 1260 830 C1420 806 1540 800 1660 790 L1660 1000 Z" fill="#120a1d" />
        <path d="M620 910 C860 920 1060 860 1260 830 C1420 806 1540 800 1660 790" stroke="#ff9f62" strokeOpacity={0.35} strokeWidth={2} fill="none" />
        {/* olive tree */}
        <g transform="translate(1430 806)">
          <path d="M-10 0 C-8 -40 -22 -70 -4 -104 C4 -120 -6 -140 6 -156 L14 -150 C6 -132 18 -118 10 -100 C2 -76 14 -40 12 0 Z" fill="#120a1d" />
          <path d="M2 -112 C30 -130 60 -134 86 -128 M0 -120 C-26 -140 -58 -146 -84 -136" stroke="#120a1d" strokeWidth={6} fill="none" strokeLinecap="round" />
          <g className="hw-sway">
            {[[-90, -150, 46], [-40, -186, 54], [20, -196, 58], [80, -168, 50], [-110, -118, 34], [110, -130, 36], [-10, -150, 48]].map(([x, y, rr], i) => (
              <ellipse key={i} cx={x} cy={y} rx={rr} ry={rr * 0.62} fill="#150c21" />
            ))}
            {[[-60, -190, 30], [30, -226, 34], [96, -196, 26]].map(([x, y, rr], i) => (
              <ellipse key={i} cx={x} cy={y} rx={rr} ry={rr * 0.5} fill="#2a1638" opacity={0.7} />
            ))}
          </g>
        </g>
        {/* shepherd with staff */}
        <g transform="translate(1196 836)">
          <path d="M-14 0 L-11 -44 C-12 -58 -6 -64 0 -66 C8 -64 13 -58 12 -44 L15 0 Z" fill="#100818" />
          <circle cx={0} cy={-74} r={8.5} fill="#100818" />
          <path d="M-9 -78 C-4 -88 6 -88 10 -78 L12 -66 L-11 -66 Z" fill="#100818" />
          <path d="M24 2 L24 -88 C24 -98 34 -98 34 -90" stroke="#100818" strokeWidth={3.2} fill="none" strokeLinecap="round" />
          <path d="M12 -50 L24 -58" stroke="#100818" strokeWidth={5} strokeLinecap="round" />
        </g>
        {/* sheep */}
        {[[1080, 856, 1], [1124, 850, 0.9], [1018, 868, 0.85], [1290, 832, 0.8]].map(([x, y, s], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
            <g className="hw-graze" style={{ animationDelay: `${-i * 1.7}s` }}>
              <ellipse cx={0} cy={-14} rx={20} ry={12} fill="#130a1e" />
              <ellipse cx={i % 2 ? 20 : -20} cy={-18} rx={6} ry={5} fill="#130a1e" />
              <rect x={-12} y={-6} width={3} height={8} fill="#130a1e" />
              <rect x={9} y={-6} width={3} height={8} fill="#130a1e" />
            </g>
          </g>
        ))}
        {/* grass tufts */}
        {Array.from({ length: 18 }, (_, i) => {
          const x = 30 + i * 92 + ((i * 37) % 40);
          const y = i < 7 ? 930 - i * 2 : 900 - (i - 7) * 8;
          return (
            <g key={i} transform={`translate(${x} ${y + 40})`}>
              <g className="hw-grass" style={{ animationDelay: `${-i * 0.4}s` }}>
                <path d="M0 0 Q-4 -20 -10 -34 M0 0 Q1 -24 2 -40 M0 0 Q6 -18 12 -30" stroke="#120a1d" strokeWidth={2.4} fill="none" strokeLinecap="round" />
              </g>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
