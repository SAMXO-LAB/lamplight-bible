import type { Place, Time } from "./vocab";
import { SKIES, rng, type Sky } from "./palette";
import { shade } from "./Figure";

export const W = 1200;
export const H = 675;
export const HORIZON = 420;

function ridge(r: () => number, base: number, amp: number, rough = 1) {
  const pts: string[] = [];
  const f1 = 1 + r() * 2, f2 = 3 + r() * 4, p1 = r() * 6.28, p2 = r() * 6.28;
  for (let x = -20; x <= W + 20; x += 20) {
    const t = x / W;
    const y = base - amp * (0.65 * Math.sin(t * f1 * Math.PI + p1) + 0.35 * rough * Math.sin(t * f2 * Math.PI + p2));
    pts.push(`${x},${y.toFixed(1)}`);
  }
  return `M-20,${H} L${pts.join(" L")} L${W + 20},${H} Z`;
}

const INTERIOR = new Set<Place>(["palace", "temple", "house", "prison", "cave"]);
export const isInterior = (p: Place) => INTERIOR.has(p);

function SkyLayer({ sky, time, seed, showSun, uid }: { sky: Sky; time: Time; seed: number; showSun: boolean; uid: string }) {
  const r = rng(seed + 1);
  const sunX = 200 + r() * 800;
  const sunY = time === "day" ? 120 : time === "night" ? 110 : HORIZON - 40;
  return (
    <>
      <rect width={W} height={H} fill={`url(#${uid}-sky)`} />
      {time === "night" && Array.from({ length: 70 }, (_, i) => (
        <circle key={i} cx={r() * W} cy={r() * HORIZON * 0.9} r={0.8 + r() * 1.6} fill="#fff" className="c-twinkle" style={{ animationDelay: `${-r() * 4}s` }} />
      ))}
      {showSun && time !== "storm" && (
        <g transform={`translate(${sunX} ${sunY})`}>
          <circle r={150} fill="url(#c-glow)" />
          <circle r={time === "night" ? 34 : 46} fill={sky.sun} />
        </g>
      )}
      {time !== "night" && [0, 1, 2].map((i) => (
        <g key={i} className="c-drift" style={{ animationDelay: `${-i * 13 - r() * 10}s` }} opacity={time === "storm" ? 0.95 : 0.75}>
          <g transform={`translate(${100 + i * 380 + r() * 100} ${60 + r() * 120}) scale(${0.6 + r() * 0.6})`}>
            <ellipse cx={0} cy={0} rx={110} ry={30} fill={time === "storm" ? "#5d666c" : "#fffaf0"} />
            <circle cx={-34} cy={-18} r={34} fill={time === "storm" ? "#666f75" : "#fffaf0"} />
            <circle cx={28} cy={-26} r={42} fill={time === "storm" ? "#6c757a" : "#fffaf0"} />
          </g>
        </g>
      ))}
    </>
  );
}

function SmallTree({ x, y, s, c }: { x: number; y: number; s: number; c: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-3} y={-30} width={6} height={30} fill={shade(c, -0.4)} />
      <circle cx={0} cy={-44} r={22} fill={c} />
    </g>
  );
}

function Exterior({ place, sky, seed }: { place: Place; sky: Sky; seed: number }) {
  const r = rng(seed + 2);
  const hillAmp = place === "desert" ? 18 : place === "hills" || place === "valley" ? 60 : place === "wilderness" ? 46 : 32;
  const far = place === "desert" || place === "wilderness" || place === "road" ? shade(sky.far, 0.05) : sky.far;
  const ground = place === "desert" || place === "wilderness" || place === "road" ? sky.ground : place === "city" ? shade(sky.ground, 0.08) : sky.near;
  const groundDark = place === "desert" || place === "wilderness" || place === "road" ? sky.groundDark : shade(ground, -0.14);
  const water = place === "sea" || place === "lake" || place === "shore" || place === "void";
  return (
    <>
      {/* distant mountains */}
      <path d={ridge(r, HORIZON - 40, 50, 1.2)} fill={far} opacity={0.8} filter="url(#c-soft)" />
      {place === "mountain" && (
        <g>
          <path d="M240 440 L600 70 L960 440 Z" fill={shade(far, -0.18)} />
          <path d="M600 70 L700 180 L640 170 L600 210 L560 160 L520 175 Z" fill="#f4efe6" opacity={0.85} />
        </g>
      )}
      {place === "valley" && (
        <>
          <path d="M-20 675 L-20 150 Q200 180 420 675 Z" fill={shade(sky.mid2, -0.05)} />
          <path d="M1220 675 L1220 170 Q1000 200 780 675 Z" fill={shade(sky.mid2, -0.08)} />
        </>
      )}
      {!water && <path d={ridge(r, HORIZON, hillAmp, 1)} fill={sky.mid2} />}
      {water ? (
        <>
          {place === "lake" && <path d={ridge(r, HORIZON - 6, 24, 1)} fill={sky.mid2} />}
          <rect x={0} y={HORIZON} width={W} height={H - HORIZON} fill={place === "void" ? "#141c33" : sky.water} />
          {Array.from({ length: 14 }, (_, i) => (
            <path key={i} d={`M${r() * W} ${HORIZON + 20 + i * 18} q20 -6 40 0 t40 0`} stroke="#fff" strokeOpacity={0.35} strokeWidth={2} fill="none" className="c-wavecrest" style={{ animationDelay: `${-r() * 4}s` }} />
          ))}
          {(place === "shore" || place === "sea") && <path d={`M-20 ${H} L-20 560 Q300 530 600 556 Q900 580 1220 540 L1220 ${H} Z`} fill={sky.ground} />}
        </>
      ) : (
        <>
          <path d={ridge(r, HORIZON + 40, 20, 0.6)} fill={ground} />
          <rect x={0} y={HORIZON + 60} width={W} height={H} fill={ground} />
          <path d={`M-20 ${H} L-20 600 Q400 570 700 596 Q1000 620 1220 590 L1220 ${H} Z`} fill={groundDark} opacity={0.5} />
        </>
      )}
      {place === "river" && (
        <path d={`M-20 520 Q300 470 620 500 Q900 530 1220 470 L1220 510 Q900 570 620 540 Q300 510 -20 562 Z`} fill={sky.water} />
      )}
      {place === "road" && <path d="M560 432 Q600 432 640 432 L860 675 L340 675 Z" fill={shade(sky.ground, 0.16)} />}
      {place === "vineyard" && Array.from({ length: 5 }, (_, i) => (
        <path key={i} d={`M-20 ${470 + i * 34} L1220 ${460 + i * 34}`} stroke="#5f8f4e" strokeWidth={10 + i * 3} strokeDasharray="20 10" opacity={0.85} />
      ))}
      {(place === "garden" || place === "field" || place === "hills" || place === "valley") &&
        Array.from({ length: place === "garden" ? 16 : 7 }, (_, i) => {
          const x = r() * W, y = HORIZON + 8 + r() * 40;
          return <SmallTree key={i} x={x} y={y} s={0.5 + r() * 0.5} c={place === "hills" ? "#8a9a6a" : shade(sky.near, 0.08 + r() * 0.1)} />;
        })}
      {place === "garden" && (
        <>
          <path d="M-20 540 Q300 500 600 520 Q900 540 1220 500 L1220 530 Q900 570 600 552 Q300 534 -20 574 Z" fill={sky.water} opacity={0.9} />
          {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={r() * W} cy={590 + r() * 80} r={4} fill={["#e07a8a", "#f2d06a", "#fbf6ea", "#b28ad6"][i % 4]} />)}
        </>
      )}
      {(place === "wilderness" || place === "desert") && Array.from({ length: 6 }, (_, i) => (
        <ellipse key={i} cx={r() * W} cy={HORIZON + 50 + r() * 140} rx={20 + r() * 30} ry={8 + r() * 8} fill={sky.groundDark} opacity={0.7} />
      ))}
      {place === "camp" && Array.from({ length: 6 }, (_, i) => (
        <path key={i} transform={`translate(${80 + i * 200 + r() * 60} ${HORIZON + 30}) scale(${0.45 + r() * 0.2})`} d="M-120 0 L-90 -110 L0 -140 L90 -110 L120 0 Z" fill={["#5a4436", "#6b5242", "#7a5a3f"][i % 3]} />
      ))}
      {place === "city" && (
        <g transform={`translate(600 ${HORIZON + 30}) scale(1.6 0.9)`} opacity={0.85}>
          {Array.from({ length: 13 }, (_, i) => {
            const h = 40 + r() * 70, x = -380 + i * 60;
            return <rect key={i} x={x} y={-h} width={56} height={h} fill={i % 2 ? "#d8c4a0" : "#cbb690"} />;
          })}
        </g>
      )}
      {place === "heaven" && (
        <>
          <rect width={W} height={H} fill="#fff4d0" opacity={0.35} />
          {Array.from({ length: 10 }, (_, i) => (
            <ellipse key={i} cx={r() * W} cy={460 + r() * 220} rx={160 + r() * 120} ry={50} fill="#fffaf0" opacity={0.9} className="c-drift" style={{ animationDelay: `${-r() * 30}s` }} />
          ))}
        </>
      )}
    </>
  );
}

function Interior({ place, sky, seed, time, uid }: { place: Place; sky: Sky; seed: number; time: Time; uid: string }) {
  const r = rng(seed + 3);
  if (place === "cave") {
    return (
      <>
        <rect width={W} height={H} fill={`url(#${uid}-sky)`} />
        <path d={ridge(r, HORIZON, 40, 1)} fill={sky.mid2} />
        <rect y={HORIZON + 20} width={W} height={H} fill={sky.ground} />
        <path d={`M0 0 L${W} 0 L${W} ${H} L1080 ${H} Q1100 200 860 110 Q600 30 340 110 Q100 200 120 ${H} L0 ${H} Z`} fill="#3a2f2a" />
        <path d={`M0 ${H} L${W} ${H} L${W} 600 Q600 560 0 610 Z`} fill="#4a3d35" />
      </>
    );
  }
  const wall = place === "palace" ? "#c9a77a" : place === "temple" ? "#e2cf9e" : place === "prison" ? "#5a5550" : "#d6bf96";
  const floor = place === "palace" ? "#8a5a3a" : place === "temple" ? "#b8955a" : place === "prison" ? "#3e3a36" : "#a88a62";
  return (
    <>
      <rect width={W} height={H} fill={wall} />
      {Array.from({ length: 12 }, (_, row) => Array.from({ length: 10 }, (_, i) => (
        <rect key={`${row}-${i}`} x={i * 130 + (row % 2) * 65 - 20} y={row * 42} width={126} height={2} fill={shade(wall, -0.12)} opacity={place === "palace" || place === "temple" ? 0.3 : 0.6} />
      )))}
      {(place === "house" || place === "prison" || place === "palace") && (
        <g>
          <rect x={place === "prison" ? 860 : 800} y={150} width={place === "prison" ? 110 : 170} height={place === "prison" ? 90 : 180} rx={place === "palace" ? 85 : 6} fill={time === "night" ? "#1d2b5a" : time === "dusk" ? "#f0a868" : "#a9d2ea"} />
          {place === "prison" && [0, 1, 2, 3].map((i) => <rect key={i} x={870 + i * 28} y={150} width={6} height={90} fill="#2a2622" />)}
          {place === "prison" && <path d="M860 240 L970 240 L760 675 L480 675 Z" fill="#fff6d8" opacity={0.14} />}
        </g>
      )}
      {(place === "palace" || place === "temple") && [140, 360, 840, 1060].map((x) => (
        <g key={x}>
          <rect x={x - 26} y={60} width={52} height={500} fill={shade(wall, 0.18)} />
          <rect x={x - 34} y={50} width={68} height={22} fill={place === "temple" ? "#e4b947" : shade(wall, -0.1)} />
        </g>
      ))}
      {place === "palace" && (
        <>
          <path d="M0 0 L240 0 Q160 220 60 300 L0 300 Z" fill="#7a2433" />
          <path d="M1200 0 L960 0 Q1040 220 1140 300 L1200 300 Z" fill="#7a2433" />
        </>
      )}
      {place === "temple" && <circle cx={600} cy={260} r={240} fill="url(#c-glow)" opacity={0.6} />}
      {place === "house" && (
        <g transform="translate(260 330)">
          <rect x={-40} y={-50} width={80} height={60} rx={30} fill={shade(wall, -0.2)} />
          <path d="M-14 0 Q0 -12 14 0 Z" fill="#b8704a" />
          <circle cx={14} cy={-10} r={18} fill="url(#c-glow)" />
        </g>
      )}
      <rect y={540} width={W} height={H - 540} fill={floor} />
      {(place === "palace" || place === "temple") && Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={`M${600 + (i - 6) * 40} 540 L${600 + (i - 6) * 160} ${H}`} stroke={shade(floor, -0.15)} strokeWidth={2} />
      ))}
      <rect y={536} width={W} height={8} fill={shade(floor, -0.2)} />
    </>
  );
}

export function Backdrop({ place, time, seed, sunVisible, uid }: { place: Place; time: Time; seed: number; sunVisible: boolean; uid: string }) {
  const sky = SKIES[time];
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={place === "heaven" ? "#f6e2a8" : place === "void" ? "#05070f" : sky.top} />
          <stop offset="0.55" stopColor={place === "heaven" ? "#fff2cf" : place === "void" ? "#0b1230" : sky.mid} />
          <stop offset="1" stopColor={place === "heaven" ? "#fffaf0" : place === "void" ? "#141c33" : sky.low} />
        </linearGradient>
        {/* identical in every scene, so repeated ids on one page are harmless */}
        <radialGradient id="c-glow">
          <stop offset="0" stopColor="#fff1c4" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff1c4" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="c-vignette" cx="0.5" cy="0.48" r="0.78">
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.45" />
        </radialGradient>
        {/* depth of field for the far distance */}
        <filter id="c-soft" x="-5%" y="-20%" width="110%" height="140%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
      </defs>
      {isInterior(place) ? (
        <Interior place={place} sky={sky} seed={seed} time={time} uid={uid} />
      ) : (
        <>
          <SkyLayer sky={sky} time={time} seed={seed} showSun={sunVisible && place !== "void"} uid={uid} />
          <Exterior place={place} sky={sky} seed={seed} />
        </>
      )}
    </>
  );
}

export function groundY(place: Place) {
  return isInterior(place) ? 600 : 610;
}
