"""
Shapes the people of the 3D chapter films and packs them for the browser (public/film3d/people-2.bin; raise the number in people.ts when the shapes change).
  python3 -m venv v && v/bin/pip install bpy scikit-image && v/bin/python scripts/film3d/bake.py
sculpt.py makes the heads, and Blender melts simple bodies into hands and feet; everything else is made in the browser (src/components/film/three).
Here z is up and people look along -y; the file has y up and people look along +z.
"""
import bpy, gzip, json, math, multiprocessing, os, random, struct, sys
import numpy as np
from mathutils import Euler, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sculpt as S

OUT = sys.argv[1] if len(sys.argv) > 1 else "public/film3d/people-2.bin"
ROBE, TRIM, GOLD, SASH, SHAWL, HEM, SKIN, HAIR, LIP, INSIDE, LASH, TEETH = range(12)

# ── simple shapes ──
def ball(c, r, seg=24, rot=None):
    v, f = [], []; R = Euler(rot).to_matrix() if rot else None; r = r if hasattr(r, "__len__") else (r,) * 3
    for i in range(seg // 2 + 1):
        a = math.pi * i / (seg // 2)
        for j in range(seg):
            b = 2 * math.pi * j / seg; p = Vector((r[0] * math.sin(a) * math.cos(b), r[1] * math.sin(a) * math.sin(b), r[2] * math.cos(a)))
            v.append((R @ p if R else p) + Vector(c))
    for i in range(seg // 2):
        for j in range(seg): f.append((i * seg + j, (i + 1) * seg + j, (i + 1) * seg + (j + 1) % seg, i * seg + (j + 1) % seg))
    return v, f

def tube(pts, rad, seg=10, flat=1, cap=True):
    pts = [Vector(p) for p in pts]; n = len(pts); rad = rad if hasattr(rad, "__len__") else [rad] * n; v, f = [], []; up = Vector((0, 0, 1))
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized(); x = t.cross(up)
        if x.length < .05: x = t.cross(Vector((0, 1, 0)))
        x.normalize(); y = t.cross(x).normalized()
        for j in range(seg): a = 2 * math.pi * j / seg; v.append(p + x * math.cos(a) * rad[i] + y * math.sin(a) * rad[i] * flat)
    for i in range(n - 1):
        for j in range(seg): f.append((i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j))
    if cap: f += [tuple(range(seg))[::-1], tuple(range((n - 1) * seg, n * seg))]
    return v, f

def join(parts):
    v, f = [], []
    for a, b in parts: k = len(v); v += list(a); f += [tuple(i + k for i in q) for q in b]
    return v, f

def smoothed(rings, per):
    R = np.array([list(r) + [0] * (5 - len(r)) for r in rings], float); t = np.linspace(0, len(R) - 1, (len(R) - 1) * per + 1); idx = np.arange(len(R))
    R = np.stack([np.interp(t, idx, R[:, k]) for k in range(5)], 1)
    for _ in range(2): R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4
    return R

def folds_of(seed, folds):
    r = random.Random(seed); ph = [r.uniform(0, 6.28) for _ in range(4)]
    return lambda a, z: math.sin(folds * a + ph[0] + 1.3 * math.sin(2 * a + ph[1])) * .7 + math.sin((folds * 2 - 3) * a + ph[2] + z * 2) * .3

def lathe(rings, seg=60, folds=11, seed=0, arc=(0, 1), per=3):
    """rings: (z, rx, ry, depth of folds, y)."""
    v, f = [], []; whole = arc == (0, 1); n = seg if whole else seg + 1; R = smoothed(rings, per); w = folds_of(seed, folds)
    for z, rx, ry, d, y in R:
        for j in range(n): a = 2 * math.pi * (arc[0] + (arc[1] - arc[0]) * j / seg); k = 1 + d * w(a, z); v.append((rx * k * math.cos(a), y + ry * k * math.sin(a), z))
    for i in range(len(R) - 1):
        for j in range(seg): q = (j + 1) % n; f.append((i * n + j, i * n + q, (i + 1) * n + q, (i + 1) * n + j))
    return v, f

def loft(path, seg=52, folds=9, seed=0, per=4):
    """Cloth along a bent path: (y, z, tilt in degrees, rx, ry, folds)."""
    P = np.array(path, float); t = np.linspace(0, len(P) - 1, (len(P) - 1) * per + 1); P = np.stack([np.interp(t, np.arange(len(P)), P[:, k]) for k in range(6)], 1)
    for _ in range(3): P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    v, f = [], []; w = folds_of(seed, folds)
    for y, z, tilt, rx, ry, d in P:
        c, s = math.cos(math.radians(tilt)), math.sin(math.radians(tilt))
        for j in range(seg): a = 2 * math.pi * j / seg; k = 1 + d * w(a, z); q = ry * k * math.sin(a); v.append((rx * k * math.cos(a), y + q * c, z + q * s))
    for i in range(len(P) - 1):
        for j in range(seg): q = (j + 1) % seg; f.append((i * seg + j, i * seg + q, (i + 1) * seg + q, (i + 1) * seg + j))
    return v, f

def clay(parts, size=.006, smooth=10, keep=1.0):
    """Parts melted into one smooth body, then made lighter."""
    v, f = join(parts); d = bpy.data.meshes.new("m"); d.from_pydata([tuple(p) for p in v], [], f); o = bpy.data.objects.new("o", d); bpy.context.scene.collection.objects.link(o)
    r = o.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = size; s = o.modifiers.new("s", "SMOOTH"); s.factor = .5; s.iterations = smooth
    if keep < 1: q = o.modifiers.new("q", "DECIMATE"); q.ratio = keep
    m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); m.calc_loop_triangles()
    out = [w.co.copy() for w in m.vertices], [tuple(t.vertices) for t in m.loop_triangles]; bpy.data.objects.remove(o); return out

# ── packing ──
parts, blob = {}, bytearray()
def add(name, pieces, morphs=None):
    """pieces: (slot, (v, f)). morphs: name -> all vertices of the pieces in that shape."""
    V, F, C = [], [], []
    for slot, (v, f) in pieces:
        k = len(V); V += [tuple(p) for p in v]; C += [slot] * len(v)
        for q in f:
            for i in range(1, len(q) - 1): F.append((q[0] + k, q[i] + k, q[i + 1] + k))
    P = np.array(V, float); P = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1); s = float(np.abs(P).max()) / 32767
    used = np.array(F, np.uint32); assert len(P) < 65536, (name, len(P))
    e = {"n": len(P), "t": len(F), "s": s, "at": len(blob)}
    blob.extend((P / s).round().astype("<i2").tobytes()); blob.extend(used.astype("<u2").tobytes()); blob.extend(np.array(C, np.uint8).tobytes()); blob.extend(b"\0" * (-len(blob) % 4))
    if morphs:
        e["m"] = {}
        for k, v in morphs.items():
            Q = np.array([tuple(p) for p in v], float); Q = np.stack([Q[:, 0], Q[:, 2], -Q[:, 1]], 1) - P; q = max(1e-6, float(np.abs(Q).max())) / 32767
            e["m"][k] = {"s": q, "at": len(blob)}; blob.extend((Q / q).round().astype("<i2").tobytes()); blob.extend(b"\0" * (-len(blob) % 4))
    parts[name] = e; print(name, len(P), len(F))

def fine(name, pieces, morphs=None, **more):
    """Sculpted pieces, which look forward along +z already: (slot or slots, points, triangles, directions, light, how red)."""
    P = np.concatenate([q[1] for q in pieces]).astype(float); F, k = [], 0
    for q in pieces: F.append(np.asarray(q[2]) + k); k += len(q[1])
    F = np.concatenate(F); s = float(np.abs(P).max()) / 32767; n = len(P); assert n < 65536
    col = lambda i, d: np.concatenate([np.broadcast_to(np.asarray(q[i] if len(q) > i and q[i] is not None else d, float), len(q[1])) for q in pieces])
    N = np.concatenate([q[3] if q[3] is not None else flat(q[1], q[2]) for q in pieces]); e = {"n": n, "t": len(F), "s": s, "at": len(blob), "f": 1, **more}
    blob.extend((P / s).round().astype("<i2").tobytes()); blob.extend(F.astype("<u2").tobytes()); blob.extend(np.concatenate([np.broadcast_to(np.asarray(q[0]), len(q[1])) for q in pieces]).astype(np.uint8).tobytes())
    blob.extend((np.clip(N, -1, 1) * 127).round().astype("i1").tobytes()); blob.extend((np.clip(col(4, 1.0), 0, 1) * 255).round().astype("u1").tobytes()); blob.extend((np.clip(col(5, 0.0), 0, 1) * 255).round().astype("u1").tobytes()); blob.extend(b"\0" * (-len(blob) % 4))
    if morphs:
        e["m"] = {}
        for k, v in morphs.items(): Q = v - P; q = max(1e-6, float(np.abs(Q).max())) / 32767; e["m"][k] = {"s": q, "at": len(blob)}; blob.extend((Q / q).round().astype("<i2").tobytes()); blob.extend(b"\0" * (-len(blob) % 4))
    parts[name] = e; print(name, n, len(F), flush=True)
def flat(v, t):
    t = np.asarray(t); c = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); n = np.zeros((len(v), 3))
    for k in range(3): np.add.at(n, t[:, k], c)
    L = np.linalg.norm(n, axis=1, keepdims=True); return np.where(L > 1e-12, n / np.maximum(L, 1e-12), np.array([0, 0, 1.0]))

# ── heads, around the middle of the skull ──
FACES = {"man": S.Face(), "old": S.Face(old=1), "youth": S.Face(y=.42, fem=.15), "woman": S.Face(y=.22, fem=1), "child": S.Face(y=1, fem=.3)}
BOX = ((-.215, .215), (-.10, .24), (-.23, .19)); JAW = ((-.15, .15), (-.24, .06), (-.03, .20)); LOW = lambda b, y: (b[0], (y, b[1][1]), b[2]); man = FACES["man"]
def solid(f, box, faces, size=.0032, deep=.014, power=.8): v, t = S.surface(f, box, size, faces); n, _ = S.slope(f, v); return v, t, n, S.shade(f, v, n, deep, power)
WIDE = lambda low: ((-.25, .25), (low, .25), (-.26, .19))
JOBS = {**{"head-" + k: (lambda f=f: f.mesh()) for k, f in FACES.items()}, "head-lo": lambda: man.mesh(1150),
    "hair-short": lambda: solid(S.hair_short, BOX, 11000), "hair-curly": lambda: solid(S.curls(4, 230), BOX, 13000), "hair-ring": lambda: solid(S.hair_ring, BOX, 6000), "hair-long": lambda: solid(S.hair_long, LOW(BOX, -.30), 14000), "hair-lo": lambda: solid(S.hair_short, BOX, 1100, .005),
    "beard-short": lambda: solid(S.beard(man, .0125, True, .035), JAW, 6500, .0028), "beard-full": lambda: solid(S.beard(man, .0165, True, .085), JAW, 7500, .0028), "beard-long": lambda: solid(S.beard(man, .0165, True, .235), LOW(JAW, -.37), 9000, .0028), "beard-lo": lambda: solid(S.beard(man, .016, True, .06), JAW, 700, .004), "beard-long-lo": lambda: solid(S.beard(man, .0165, True, .235), LOW(JAW, -.37), 900, .004),
    "cloth": lambda: solid(S.cloth("cloth")[0], WIDE(-.24), 6000, .0035, .03, .7), "veil": lambda: solid(S.cloth("veil")[0], WIDE(-.33), 7000, .0035, .03, .7), "cloth-lo": lambda: solid(S.cloth("cloth", .014)[0], WIDE(-.24), 950, .005, .03, .7),
    "torso": lambda: solid(S.torso, ((-.27, .27), (-.05, .48), (-.19, .19)), 4600, .0045, .03, .7), "sleeve": lambda: solid(S.sleeve, ((-.11, .11), (-.35, .09), (-.11, .11)), 1800, .0035, .03, .7),
    "torso-lo": lambda: solid(S.torso, ((-.27, .27), (-.05, .48), (-.19, .19)), 650, .008, .03, .7), "sleeve-lo": lambda: solid(S.sleeve, ((-.11, .11), (-.35, .09), (-.11, .11)), 280, .0045, .03, .7), "shawl-lo": lambda: solid(lambda P: S.mantle(P, wide=True)[0], ((-.30, .30), (.0, .50), (-.22, .22)), 700, .0055, .03, .7),
    "oversleeve": lambda: solid(S.oversleeve, ((-.11, .11), (-.20, .09), (-.11, .11)), 1300, .0035, .03, .7), "sleeve-long": lambda: solid(lambda P: S.sleeve(P, True), ((-.10, .10), (-.38, .09), (-.10, .10)), 1500, .0035, .03, .7),
    "shawl": lambda: solid(lambda P: S.mantle(P)[0], ((-.30, .30), (.0, .50), (-.22, .22)), 4600, .0042, .03, .7), "cloak": lambda: solid(lambda P: S.mantle(P, True)[0], ((-.40, .40), (-.93, .50), (-.40, .22)), 5200, .0062, .03, .7)}
def work(k): return JOBS[k]()
with multiprocessing.get_context("fork").Pool(min(4, os.cpu_count())) as pool: DONE = dict(zip(JOBS, pool.map(work, JOBS, 1)))
for name, f in FACES.items():
    v, t, n, a, b = DONE["head-" + name]; fine("head-" + name, [(SKIN, v, t, n, a, b)] + [(SKIN, *q, 1.0, .35) for q in f.rims()], eye=[round(float(q), 5) for q in (*f.eye, f.r)])
    skin, lash = f.lid(); fine("lid-" + name, [(SKIN, *skin, .9, .25), (LASH, *lash)])
    v, t, n = f.brows(); fine("brows-" + name, [(HAIR, v, t, n)], {"up": f.brows(.011, -.018)[0], "firm": f.brows(-.0075, .024)[0], "worry": f.brows(.007, -.034)[0]})
    lips = lambda **k: f.lips(**{"up": .0045, **k}); pts = lambda q: np.concatenate([w[1] for w in q]); SL = {"lip": LIP, "inside": INSIDE, "teeth": TEETH}
    fine("mouth-" + name, [(SL[k], v, t, None, 1.0, r) for k, v, t, r in lips()], {"smile": pts(lips(up=.0150, wide=1.22, drop=-.003)), "sad": pts(lips(up=-.0085, wide=.95, drop=.002)), "open": pts(lips(up=.002, wide=.92, open=.019))})
for k in JOBS:
    if k[:4] not in ("head", "tors", "slee", "shaw", "cloa", "over"): fine(k, [(SHAWL if k[:4] in ("clot", "veil") else HAIR, *DONE[k])])

# ── bodies: a grown-up 1.78 m tall; children are the same, smaller ──
HIP = .95
rr = [(.045, .275, .235, .11), (.35, .25, .21, .09), (.7, .225, .185, .06), (.95, .192, .152, .03), (1.0, .19, .15, .02)]
def at(rings, z): return [float(np.interp(z, [r[0] for r in rings], [r[k] for r in rings])) for k in (1, 2, 3)]
def band(rings, z, w, k=1.014, seed=1): a, c = at(rings, z), at(rings, z + w); return lathe([(z, a[0] * k, a[1] * k, a[2]), (z + w, c[0] * k, c[1] * k, c[2])], seed=seed, per=1)
add("lower-stand", [(ROBE, lathe(rr, seed=1)), (TRIM, band(rr, .06, .05)), (GOLD, band(rr, .135, .012))])
# shorter, for soldiers, shepherds and children at play
rs = [(.40, .262, .222, .12), (.6, .24, .20, .08), (.8, .212, .172, .05), (.95, .192, .152, .03), (1.0, .19, .15, .02)]
leg = lambda s: tube([(s * .085, .01, .62), (s * .088, .0, .45), (s * .085, .012, .28), (s * .083, .02, .10)], [.075, .058, .055, .038], 12)
add("lower-short", [(ROBE, lathe(rs, seed=2)), (TRIM, band(rs, .41, .045, seed=2))])
add("legs", [(SKIN, join([leg(-1), leg(1)]))])
kneel = [(.16, .015, 0, .27, .40, .10), (.14, .16, 0, .265, .37, .09), (.06, .30, 4, .235, .27, .06), (.01, .43, 2, .20, .18, .04), (0, .54, 0, .19, .15, .02)]
add("lower-kneel", [(ROBE, loft(kneel, seed=3)), (TRIM, loft([(.16, .015, 0, .274, .406, .10), (.155, .06, 0, .273, .402, .098)], seed=3, per=1))])
sit = [(-.47, .05, 0, .225, .135, .12), (-.46, .24, 0, .205, .125, .09), (-.43, .42, 38, .20, .125, .05), (-.28, .505, 84, .205, .115, .03), (-.10, .50, 70, .21, .14, .02), (.0, .50, 25, .205, .16, .02), (.0, .56, 0, .19, .15, .02)]
add("lower-sit", [(ROBE, loft(sit, seed=4, per=5)), (TRIM, loft([(-.47, .05, 0, .229, .139, .12), (-.468, .10, 0, .226, .137, .113)], seed=4, per=1))])
tr = [(.93, .19, .15, .02), (1.0, .192, .152, .02), (1.12, .20, .15, .012), (1.27, .225, .145, .005), (1.36, .20, .125, 0), (1.415, .135, .10, 0), (1.455, .078, .078, 0)]
up = lambda q: ([(p[0], p[1], p[2] - HIP) for p in q[0]], q[1])
a = at(tr, 1.0); ring = lambda z, k: [(math.cos(t) * at(tr, z)[0] * k, math.sin(t) * at(tr, z)[1] * k, z + .035 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 33)]
turned = lambda q: (np.stack([np.array([p[0] for p in q[0]]), np.array([p[2] for p in q[0]]), -np.array([p[1] for p in q[0]])], 1), np.array([(f[0], f[i], f[i + 1]) for f in q[1] for i in range(1, len(f) - 1)]))
fine("torso", [(ROBE, *DONE["torso"]), (SASH, *turned(up(lathe([(.950, a[0] * 1.045, a[1] * 1.05, .012), (1.0, a[0] * 1.085, a[1] * 1.10, .012), (1.05, a[0] * 1.065, a[1] * 1.07, .012)], 48, 5, 4))), None), (TRIM, *S.ring()), (GOLD, *S.ring(r=.0036, grow=.0125))])
for k, at in (("shawl", .015), ("cloak", .020)): body, hem = S.split(*DONE[k], S.mantle(DONE[k][0], k == "cloak")[1], at); fine(k, [(SHAWL, *body), (HEM, *hem)])
# the arm hangs from the shoulder; the elbow is at (0, 0, -.29)
W = Vector((0, 0, -.25))
fine("oversleeve", [(SHAWL, *DONE["oversleeve"]), (HEM, *S.hoop(np.stack([np.cos(q := np.linspace(0, 2 * math.pi, 28, endpoint=False)) * .087, np.full(28, -.180), np.sin(q) * .087], 1), .0065, 7))])
fine("sleeve-long", [(ROBE, *DONE["sleeve-long"])])
fine("sleeve", [(ROBE, *DONE["sleeve"]), (TRIM, *S.hoop(np.stack([np.cos(q := np.linspace(0, 2 * math.pi, 28, endpoint=False)) * .0865, np.full(28, -.328), np.sin(q) * .0865], 1), .006, 7)), (SKIN, *turned(tube([(0, 0, -.20), (0, 0, -.29)], [.047, .045], 12)), None)])
def hand(grip):
    bend = .055 if grip else .012; q = [tube([(0, 0, .03), (0, 0, 0), W * .5, W], [.044, .044, .040, .028], 16), ball(W + Vector((0, 0, -.045)), (.021, .042, .048)), tube([W + Vector((.004, -.03, -.03)), W + Vector((.016 + bend * .3, -.056, -.062)), W + Vector((.018 + bend * .6, -.05 + bend * .3, -.092 + bend * .3))], [.016, .0135, .0105], 10)]
    for i in range(4):
        y = -.029 + i * .0195; q.append(tube([W + Vector((0, y, -.075)), W + Vector((.004 + bend * .35, y, -.115 + bend * .15)), W + Vector((.016 + bend * (.95 if grip else .6), y * .95, -.146 + bend * (.75 if grip else 0) + abs(i - 1.3) * .008))], [.012, .011, .0088], 8))
    return clay(q, .0058, 4, .30)
add("hand", [(SKIN, hand(False))]); add("grip", [(SKIN, hand(True))])
foot = clay([ball((0, -.045, .028), (.043, .105, .026)), ball((0, .035, .038), (.034, .042, .036)), ball((.012, -.135, .022), (.026, .028, .018)), tube([(0, .025, .04), (0, .02, .14)], [.034, .036], 12)], .008, 4, .5)
add("foot", [(SKIN, foot), (HAIR, lathe([(-.004, .05, .12, 0, -.05), (.010, .05, .12, 0, -.05)], 20, 1, 0, per=1)), (HAIR, tube([(-.043, -.075, .02), (-.02, -.08, .053), (.02, -.08, .053), (.043, -.075, .02)], .006, 5)), (HAIR, tube([(-.036, .02, .06), (0, -.025, .075), (.036, .02, .06)], .006, 5))])
# ── the same with few corners, for crowds ──
v, t, n, l, red = DONE["head-lo"]; pupils = [(q * float(man.eye[0]), float(man.eye[1]) + .002, float(man.eye[2]) + man.r * .72) for q in (-1, 1)]; plain = lambda q: (np.array([tuple(p) for p in q[0]]), np.array([(f[0], f[i], f[i + 1]) for f in q[1] for i in range(1, len(f) - 1)]))
def whole(slot, q, red=0.0): v, t = plain(q); return (slot, v, t, None, 1.0, red)
bv, bt, bn = man.brows(); lp = [q for q in man.lips(up=.0045) if q[0] == "lip"]
fine("head-lo", [(SKIN, v, t, n, l, red)] + [whole(TEETH, ball((q * float(man.eye[0]), float(man.eye[1]), float(man.eye[2])), man.r * .99, 14)) for q in (-1, 1)] + [whole(INSIDE, ball(p, (.0185, .0185, .0125), 10)) for p in pupils] + [(HAIR, bv, bt, bn)] + [(LIP, v, t, None, 1.0, r) for _, v, t, r in lp])
add("lower-stand-lo", [(ROBE, lathe([(.02, .275, .235, .12), (.5, .24, .20, .08), (.95, .192, .152, .02), (1.0, .19, .15, .02)], 28, 7, 1, per=1)), (TRIM, lathe([(.03, .280, .239, .12), (.09, .277, .236, .115)], 28, 7, 1, per=1))])
add("lower-kneel-lo", [(ROBE, loft(kneel, 28, 7, 3, 1))])
fine("torso-lo", [(ROBE, *DONE["torso-lo"]), (SASH, *turned(up(lathe([(.950, a[0] * 1.045, a[1] * 1.05, 0), (1.0, a[0] * 1.09, a[1] * 1.11, 0), (1.05, a[0] * 1.065, a[1] * 1.07, 0)], 20, 5, 4, per=1))), None), (TRIM, *S.ring(18, r=.011, seg=4))])
fine("sleeve-lo", [(ROBE, *DONE["sleeve-lo"]), (SKIN, *turned(tube([(0, 0, -.20), (0, 0, -.29)], .046, 7)), None)]); fine("shawl-lo", [(SHAWL, *DONE["shawl-lo"])])
add("hand-lo", [(SKIN, join([tube([(0, 0, .03), W], [.044, .029], 8), ball(W + Vector((0, 0, -.06)), (.022, .040, .066), 10)]))])

h = json.dumps({"parts": parts}).encode(); h += b" " * (-len(h) % 4)
packed = gzip.compress(struct.pack("<I", len(h)) + h + blob, 9, mtime=0); open(OUT, "wb").write(packed); print(OUT, len(h) + len(blob), len(packed))
