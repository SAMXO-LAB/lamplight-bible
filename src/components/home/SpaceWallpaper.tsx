import { rng } from "@/components/story/cartoon/palette";
import { H, Layer, Sparkle, W, n, type Align } from "./wallpaper-parts";

/**
 * The homepage wallpaper in the Space Universe theme: a ringed planet and its moon in front of
 * a violet nebula and a far spiral galaxy. Built like HeroWallpaper: still SVG layers, with
 * only whole layers moving or fading. The left side stays dark and quiet for the headline.
 */

const PLANET = { x: 1190, y: 470, r: 165 };

export function SpaceWallpaper({ align }: { align: Align }) {
  const r = rng(777001);
  const stars = Array.from({ length: 230 }, () => ({ x: n(r() * W), y: n(r() * H), s: n(0.4 + Math.pow(r(), 3) * 1.5), o: n(0.25 + r() * 0.65), c: r() }));
  const half = Math.ceil(stars.length / 2);
  // two arms of a small spiral galaxy, seen at a slant
  const galaxy = Array.from({ length: 170 }, (_, i) => {
    const t = Math.pow(r(), 0.8);
    const a = t * 7.4 + (i % 2) * Math.PI + (r() - 0.5) * 0.55;
    const d = 6 + t * 84;
    return { x: n(Math.cos(a) * d), y: n(Math.sin(a) * d), s: n(0.45 + r() * 0.8), o: n(0.85 - t * 0.6) };
  });
  const { x, y, r: pr } = PLANET;
  const ring = (front: boolean) => (
    <g transform={`translate(${x} ${y}) rotate(-20)`} fill="none">
      {[[1.52, 15, 0.5], [1.72, 20, 0.34], [1.93, 7, 0.24]].map(([k, w, o], i) => (
        <path key={i} d={`M${n(-pr * k)} 0 A${n(pr * k)} ${n(pr * k * 0.27)} 0 0 ${front ? 0 : 1} ${n(pr * k)} 0`} stroke="url(#sp-ring)" strokeWidth={w} opacity={o * 1.3} />
      ))}
    </g>
  );

  return (
    <>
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
          <radialGradient id="sp-core"><stop offset="0" stopColor="#fff3dc" stopOpacity="0.95" /><stop offset="0.25" stopColor="#d9b8ff" stopOpacity="0.45" /><stop offset="1" stopColor="#8a6bff" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width={W} height={H} fill="url(#sp-sky)" />
        <g transform="rotate(-24 1150 450)">
          <ellipse cx={1150} cy={430} rx={720} ry={300} fill="url(#sp-n1)" />
          <ellipse cx={1380} cy={600} rx={420} ry={190} fill="url(#sp-n2)" />
          <ellipse cx={860} cy={300} rx={430} ry={170} fill="url(#sp-n3)" />
        </g>
        {stars.slice(0, half).map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.s} fill={s.c > 0.85 ? "#ffdcb8" : s.c > 0.65 ? "#c4d4ff" : "#fff"} opacity={s.o} />)}
        <g transform="translate(1455 190) rotate(-28) scale(1 0.48)">
          <circle r={62} fill="url(#sp-core)" />
          {galaxy.map((g, i) => <circle key={i} cx={g.x} cy={g.y} r={g.s} fill={i % 3 ? "#e3d8ff" : "#ffd9ec"} opacity={g.o} />)}
        </g>
      </Layer>

      <Layer align={align} depth={5} motion="hw-twinkle-a">
        {stars.slice(half).map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#fff" opacity={s.o} />)}
        <Sparkle x={870} y={260} s={0.9} />
        <Sparkle x={1500} y={655} s={0.7} fill="#ffe1c4" />
      </Layer>

      <Layer align={align} depth={14} motion="sp-float">
        <defs>
          <radialGradient id="sp-body" cx="0.32" cy="0.28" r="0.85">
            <stop offset="0" stopColor="#ffd9c2" /><stop offset="0.28" stopColor="#e08bb4" /><stop offset="0.6" stopColor="#7a47b8" /><stop offset="1" stopColor="#1d1147" />
          </radialGradient>
          <radialGradient id="sp-shade" cx="0.3" cy="0.27" r="0.88"><stop offset="0.45" stopColor="#0a0520" stopOpacity="0" /><stop offset="1" stopColor="#0a0520" stopOpacity="0.85" /></radialGradient>
          <radialGradient id="sp-air"><stop offset="0.7" stopColor="#c08bff" stopOpacity="0.32" /><stop offset="1" stopColor="#c08bff" stopOpacity="0" /></radialGradient>
          <linearGradient id="sp-ring" gradientUnits="userSpaceOnUse" x1={-320} y1={0} x2={320} y2={0}><stop offset="0" stopColor="#ffe3cf" /><stop offset="0.5" stopColor="#d9a9e8" /><stop offset="1" stopColor="#7d63d6" /></linearGradient>
          <clipPath id="sp-clip"><circle cx={x} cy={y} r={pr} /></clipPath>
        </defs>
        <circle cx={x} cy={y} r={pr * 1.32} fill="url(#sp-air)" />
        {ring(false)}
        <circle cx={x} cy={y} r={pr} fill="url(#sp-body)" />
        <g clipPath="url(#sp-clip)">
          <g transform={`rotate(-20 ${x} ${y})`} fill="none" strokeLinecap="round">
            {[[-96, 16, "#ffe9d6", 0.16], [-52, 26, "#6a3a9e", 0.2], [-8, 12, "#ffd6e8", 0.18], [38, 30, "#4a2788", 0.26], [92, 18, "#f0a8cc", 0.12]].map(([dy, w, c, o], i) => (
              <path key={i} d={`M${x - 200} ${y + (dy as number)} q200 ${36 - i * 4} 400 0`} stroke={c as string} strokeWidth={w as number} opacity={o as number} />
            ))}
          </g>
        </g>
        <circle cx={x} cy={y} r={pr} fill="url(#sp-shade)" />
        {ring(true)}
      </Layer>

      <Layer align={align} depth={24}>
        <defs>
          <radialGradient id="sp-moon" cx="0.32" cy="0.3" r="0.8"><stop offset="0" stopColor="#f2edff" /><stop offset="0.55" stopColor="#a49ac6" /><stop offset="1" stopColor="#2a2350" /></radialGradient>
        </defs>
        <circle cx={1445} cy={760} r={30} fill="url(#sp-moon)" />
        {[[1435, 752, 6], [1453, 766, 4.5], [1442, 773, 3]].map(([cx, cy, cr], i) => <circle key={i} cx={cx} cy={cy} r={cr} fill="#6f6596" opacity={0.4} />)}
      </Layer>
    </>
  );
}
