"""
Shapes the people of the 3D chapter films and packs them for the browser (public/film3d/people-1.bin; raise the number in people.ts when the shapes change).
  python3 -m venv v && v/bin/pip install bpy && v/bin/python scripts/film3d/bake.py
Blender melts simple bodies into smooth faces and hands; everything else is made in the browser (src/components/film/three).
Here z is up and people look along -y; the file has y up and people look along +z.
"""
import bpy, gzip, json, math, random, struct, sys
import numpy as np
from mathutils import Euler, Vector
from mathutils.bvhtree import BVHTree

OUT = sys.argv[1] if len(sys.argv) > 1 else "public/film3d/people-1.bin"
ROBE, TRIM, GOLD, SASH, SHAWL, HEM, SKIN, HAIR, LIP, INSIDE, LASH = range(11)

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

# ── heads, around the middle of the skull ──
def head(name, y=0, fem=0, old=0):
    J = 1 - y; M = J * (1 - .75 * fem)
    q = [ball((0, .015, .05), (.132, .148, .142), 32), ball((0, -.03, -.045 + .01 * y), (.103 + .006 * y - .006 * fem - .005 * old, .105, .112 - .012 * y - .004 * fem), 32), ball((0, -.082, -.138 + .025 * y + .006 * fem), (.040 + .012 * M - .006 * fem, .034, .030 - .003 * fem)),
         tube([(0, -.122, .035), (0, -.142, .008), (0, -.158 - .012 * M - .004 * old, -.022)], [.015 - .002 * fem, .0135 - .001 * y - .002 * fem, .0175 - .002 * y - .003 * fem + .002 * old], 12), ball((0, -.156 - .014 * M - .004 * old, -.030 - .003 * old), (.0205 - .003 * y - .003 * fem, .019, .0175 - .001 * y - .002 * fem)),
         ball((0, -.128, -.078), (.036, .022, .018)), tube([(0, .02, -.09), (0, .012, -.24)], [.062 - .012 * y - .010 * fem, .058 - .012 * y - .010 * fem], 24)]
    for s in (-1, 1):
        q += [ball((s * .052, -.07, -.05), (.05 + .006 * y - .004 * old, .046 - .004 * old, .048 + .006 * y)), ball((s * .019, -.146 - .005 * M, -.034), (.0135 - .002 * fem, .016, .012)), ball((s * .048, -.100, .064), (.046, .022, .016 + .004 * M + .004 * old)),
              ball((s * .050, -.090, .010), (.047, .0285, .044)), ball((s * .138, .02, .002), (.012, .032, .046), 20, (0, s * .25, -s * .35)), ball((s * .128, .008, -.03), (.014, .016, .02), 16)]
        if old: q += [tube([(s * .030, -.138, -.045), (s * .046, -.122, -.075), (s * .048, -.108, -.10)], [.007, .008, .006], 8)]
    face = clay(q, .0055, 9, .34); tree = BVHTree.FromPolygons(face[0], face[1])
    def on(x, z, off=0): p = tree.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))[0]; return (x, (p.y if p else -.1) - off, z)
    add("head-" + name, [(SKIN, face)])
    # brows and mouth change their shape
    t = np.linspace(0, 1, 9); thick = (.0085 + .002 * M) * (1 - .32 * fem) * (1 + .25 * old)
    def brows(lift, tilt):
        out = []
        for s in (-1, 1): out.append(tube([on(s * (.017 + .072 * k), .066 + .004 * y + .004 * fem + lift + .012 * math.sin(k * 2.6) + tilt * (k - .4) - .010 * k, .003) for k in t], [thick * (.55 + .6 * math.sin(math.pi * min(1, k * .8 + .18))) * (1 - .55 * k) for k in t], 7, .8))
        return [(HAIR, join(out))]
    m = np.linspace(-1, 1, 15); w = .035 - .004 * y - .003 * fem; z = -.083 + .008 * y; full = 1 + .25 * fem
    def mouth(k, up, dz=0, op=0):
        a = [on(q * w * k, z + dz + up * (abs(q) ** 1.7), .0) for q in m]; b = [on(q * w * k * .86, z + .0045 + dz + up * (abs(q) ** 1.7) + op * .35 * (1 - q * q), -.001) for q in m]; c = [on(q * w * k * .74, z - .0065 + dz + up * (abs(q) ** 1.7) - op * (1 - q * q), -.0005) for q in m]
        e = lambda r: [r * math.sqrt(max(.03, 1 - q * q)) for q in m]
        return [(INSIDE, tube(a, [(.0026 + op * .52 * (1 - q * q)) * (1 - .5 * abs(q) ** 3) for q in m], 8, 1)), (LIP, tube(b, e(.0050 * full), 7)), (LIP, tube(c, e(.0064 * full), 7))]
    allv = lambda pc: [p for _, (v, _) in pc for p in v]
    add("brows-" + name, brows(0, 0), {"up": allv(brows(.013, -.026)), "firm": allv(brows(-.007, .024)), "worry": allv(brows(.006, -.030))})
    add("mouth-" + name, mouth(1, .001), {"smile": allv(mouth(1.32, .017, -.004)), "sad": allv(mouth(.95, -.007)), "open": allv(mouth(.92, .001, 0, .017))})
    return tree

def locks(points, curl, length, radius, seed, sweep, out, k, seg, spread=.2):
    r = random.Random(seed); ps = []
    for p, n in points:
        n = Vector(n); g = Vector(sweep); g = g - n * n.dot(g); g = g.normalized() if g.length > .05 else Vector((0, -1, 0))
        d = (n * out + g * (1 - out) + Vector([r.uniform(-spread, spread) for _ in range(3)])).normalized(); L = length * r.uniform(.75, 1.25); side = d.cross(n + Vector((.01, .02, 0))).normalized(); up = d.cross(side).normalized(); turn = r.choice((-1, 1)); ph = r.uniform(0, 6); path, rad = [], []
        for i in range(k):
            t = i / (k - 1); c = Vector(p) + d * L * t + n * (.3 * L * math.sin(t * 2.6)) * (1 if curl else .55) + g * L * .25 * t * t
            if curl: a = ph + turn * t * 2 * math.pi * 1.5; w = curl * (1 - .35 * t) * min(1, t * 4); c = c + side * math.cos(a) * w + up * math.sin(a) * w
            path.append(c); rad.append(radius * (1 - t ** 3 * .75) * (.6 + .4 * min(1, t * 5)))
        ps.append(tube(path, rad, seg, .75))
    return join(ps)

def scalp(N, seed, line=((-1, -.75), (-.1, -.35), (.25, .12), (.55, .60))):
    r = random.Random(seed); out = []
    for i in range(N):
        z = 1 - 2 * (i + .5) / N; a = i * 2.39996; q = Vector((math.sqrt(1 - z * z) * math.cos(a), math.sqrt(1 - z * z) * math.sin(a), z))
        if q.z < np.interp(-q.y, [p[0] for p in line], [p[1] for p in line]) + r.uniform(-.05, .05): continue
        out.append((Vector((q.x * .130, .015 + q.y * .146, .05 + q.z * .140)), Vector((q.x / .130, q.y / .146, q.z / .140)).normalized()))
    return out
def cap(line=((-1, -.7), (-.1, -.3), (.25, .2), (.55, .62), (1, .68)), grow=1.0, seg=32):
    v, f = ball((0, .022, .056), (.137 * grow, .149 * grow, .143 * grow), seg); keep = []
    for w in f:
        c = sum((Vector(v[i]) for i in w), Vector()) / 4
        if (c.z - .056) / .143 > np.interp(-(c.y - .022) / .149, [p[0] for p in line], [p[1] for p in line]): keep.append(w)
    return v, keep

tree = head("man"); head("old", 0, 0, 1); head("youth", .4); head("woman", .15, 1); head("child", 1)
add("hair-curly", [(HAIR, cap()), (HAIR, locks(scalp(330, 9), .0150, .056, .0125, 9, (0, -.25, -.8), .42, 10, 5))])
add("hair-short", [(HAIR, cap()), (HAIR, locks(scalp(620, 4), 0, .062, .0135, 4, (.35, -.55, -.75), .16, 5, 5))])
# long hair falls behind the ears to the shoulders, parted in the middle
def long_hair(N, L, seed, rad=.0125):
    r = random.Random(seed); ps = []
    for p, n in scalp(N, seed, ((-1, -.55), (-.1, -.15), (.25, .22), (.55, .55), (1, .62))):
        s = 1 if p.x >= 0 else -1; path = [p]; front = -p.y
        a = Vector((s * r.uniform(.125, .150), p.y * .7 + .03 + (.0 if front < .03 else .02), r.uniform(-.02, .03))); path.append((p * .5 + a * .5) + Vector((p.x * .28, p.y * .25, .035)))
        path.append(a); e = Vector((s * r.uniform(.065, .150), r.uniform(.0, .125), -L * r.uniform(.8, 1.1))); path += [a * .6 + e * .4 + Vector((s * .012, .01, 0)), a * .25 + e * .75 + Vector((s * r.uniform(-.004, .014), r.uniform(-.01, .01), 0)), e]
        ps.append(tube(path, [rad * .8, rad * 1.1, rad * 1.2, rad * 1.2, rad, rad * .3], 5, .7))
    for i in range(46): x = r.uniform(-.125, .125); ps.append(tube([(x, .15 - x * x * 2, .06), (x * 1.03, .165 - x * x * 2, -.05), (x * .95, .15 - x * x * 2, -L * .6), (x * .85, .13 - x * x * 2, -L * r.uniform(.95, 1.15))], [rad * 1.2, rad * 1.3, rad * 1.2, rad * .3], 5, .7))
    return join(ps)
add("hair-long", [(HAIR, cap()), (HAIR, long_hair(330, .235, 6))])
add("hair-ring", [(HAIR, locks([q for q in scalp(700, 5, ((-1, -.75), (-.1, -.35), (.10, -.1), (.3, 1.2))) if q[0].z < .095], 0, .045, .0125, 5, (0, .2, -1), .2, 5, 5))])

def beard(seed, length, N, low):
    r = random.Random(seed); pts = []
    while len(pts) < N:
        x, z = r.uniform(-.115, .115), r.uniform(-.175, .0); top = -.058 - .055 * (1 - min(1, abs(x) / .085) ** 2.2) if abs(x) > .03 else -.112
        if abs(x) > .088: top = .0
        if z > top: continue
        h = tree.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))
        if h[0] and h[1].z > -.95: pts.append((h[0], h[1]))
    lip = []
    for i in range(54):
        x = r.uniform(-.038, .038); h = tree.ray_cast(Vector((x, -1, -.0615 - abs(x) * .28 + r.uniform(-.004, .004))), Vector((0, 1, 0)))
        if h[0]: lip.append((h[0], (h[1] + Vector((math.copysign(1.2, x), 0, -.2))).normalized()))
    chin = [q for q in pts if q[0].z < low]; return join([locks(pts, 0, .028, .0078, seed, (0, -.15, -1), .3, 4, 5), locks(lip, 0, .027, .0066, seed + 1, (0, -.15, -1), .3, 4, 5)] + ([locks(chin, 0, length, .0105, seed + 2, (0, -.25, -1), .12, 6, 5, .12)] if length else []))
add("beard-short", [(HAIR, beard(5, 0, 420, -1))]); add("beard-full", [(HAIR, beard(6, .085, 330, -.10))]); add("beard-long", [(HAIR, beard(7, .20, 330, -.105))])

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
add("torso", [(ROBE, up(lathe(tr, 48, seed=1))), (SASH, up(lathe([(.955, a[0] * 1.03, a[1] * 1.04, .012), (1.0, a[0] * 1.07, a[1] * 1.09, .012), (1.05, a[0] * 1.05, a[1] * 1.05, .012)], 48, 5, 4))), (TRIM, up(tube(ring(1.432, 1.02), .014, 8))), (GOLD, up(tube(ring(1.412, 1.06), .006, 6)))])
sh = [(.98, .30, .215, .05, .02), (1.12, .292, .212, .05, .015), (1.26, .272, .195, .035, .01), (1.36, .222, .165, .03, .005), (1.415, .16, .132, .03, 0), (1.45, .108, .108, .02, 0)]
add("shawl", [(SHAWL, up(lathe(sh, 52, 9, 8, (.80, 1.70)))), (HEM, up(lathe([(.985, .304, .218, .05, .02), (1.03, .303, .217, .05, .02)], 52, 9, 8, (.80, 1.70), 1)))])
# a cloak that hangs down the back to the ground
ck = [(.05, .37, .30, .09, .06), (.4, .35, .28, .08, .05), (.8, .315, .245, .06, .035), (1.1, .295, .215, .045, .02), (1.3, .258, .185, .03, .01), (1.40, .18, .142, .03, 0), (1.45, .108, .108, .02, 0)]
add("cloak", [(SHAWL, up(lathe(ck, 48, 9, 12, (.90, 1.60)))), (HEM, up(lathe([(.05, .374, .304, .09, .06), (.11, .371, .301, .089, .06)], 48, 9, 12, (.90, 1.60), 1)))])
# the arm hangs from the shoulder; the elbow is at (0, 0, -.29)
E = Vector((0, 0, -.29)); W = Vector((0, 0, -.25))
add("sleeve", [(ROBE, tube([(-.085, 0, .022), (-.03, 0, .012), (.004, 0, -.05), (0, 0, -.15), (0, 0, -.27), (0, 0, -.33)], [.05, .074, .078, .076, .083, .088], 18, 1, False)), (TRIM, tube([(0, 0, -.29), (0, 0, -.332), (0, 0, -.334)], [.089, .0905, .08], 18, 1, False)), (SKIN, tube([(0, 0, -.20), (0, 0, -.29)], [.047, .045], 12))])
def hand(grip):
    bend = .055 if grip else .012; q = [tube([(0, 0, .03), (0, 0, 0), W * .5, W], [.044, .044, .040, .028], 16), ball(W + Vector((0, 0, -.045)), (.021, .042, .048)), tube([W + Vector((.004, -.03, -.03)), W + Vector((.016 + bend * .3, -.056, -.062)), W + Vector((.018 + bend * .6, -.05 + bend * .3, -.092 + bend * .3))], [.016, .0135, .0105], 10)]
    for i in range(4):
        y = -.029 + i * .0195; q.append(tube([W + Vector((0, y, -.075)), W + Vector((.004 + bend * .35, y, -.115 + bend * .15)), W + Vector((.016 + bend * (.95 if grip else .6), y * .95, -.146 + bend * (.75 if grip else 0) + abs(i - 1.3) * .008))], [.012, .011, .0088], 8))
    return clay(q, .0058, 4, .30)
add("hand", [(SKIN, hand(False))]); add("grip", [(SKIN, hand(True))])
foot = clay([ball((0, -.045, .028), (.043, .105, .026)), ball((0, .035, .038), (.034, .042, .036)), ball((.012, -.135, .022), (.026, .028, .018)), tube([(0, .025, .04), (0, .02, .14)], [.034, .036], 12)], .008, 4, .5)
add("foot", [(SKIN, foot), (HAIR, lathe([(-.004, .05, .12, 0, -.05), (.010, .05, .12, 0, -.05)], 20, 1, 0, per=1)), (HAIR, tube([(-.043, -.075, .02), (-.02, -.08, .053), (.02, -.08, .053), (.043, -.075, .02)], .006, 5)), (HAIR, tube([(-.036, .02, .06), (0, -.025, .075), (.036, .02, .06)], .006, 5))])
# a cloth over the head, held by a band; and one that falls to the shoulders, for women
cl = cap(((-1, -1.1), (.2, -.6), (.45, .15), (.62, .55), (1, .62)), 1.10)
add("cloth", [(SHAWL, cl), (SHAWL, lathe([(-.23, .185, .155, .07, .06), (-.10, .165, .145, .06, .045), (.02, .150, .150, .03, .03), (.09, .147, .158, .0, .024)], 40, 7, 3, (.965, 1.535), 2)), (HEM, tube([(math.cos(t) * .149, .022 + math.sin(t) * .163, .098 + .012 * math.sin(t)) for t in np.linspace(0, 6.2832, 33)], .0105, 7))])
add("veil", [(SHAWL, cap(((-1, -1.1), (.1, -.7), (.42, .1), (.60, .50), (1, .56)), 1.09)), (SHAWL, lathe([(-.36, .27, .20, .05, .07), (-.27, .235, .185, .05, .06), (-.14, .172, .155, .05, .045), (.0, .150, .150, .03, .03), (.09, .147, .158, .0, .024)], 44, 7, 6, (.955, 1.545), 3))])

# ── the same with few corners, for crowds ──
def face_lo(fem):
    q = [ball((0, .015, .05), (.132, .148, .142), 24), ball((0, -.03, -.045), (.103 - .006 * fem, .105, .112), 24), ball((0, -.082, -.138), (.044 - .008 * fem, .034, .030), 16), tube([(0, -.122, .035), (0, -.16, -.022)], [.015, .019], 10), ball((0, -.166, -.030), .020, 12), tube([(0, .02, -.09), (0, .012, -.24)], .06, 16)]
    for s in (-1, 1): q += [ball((s * .05, -.07, -.05), .048, 16), ball((s * .138, .02, .0), (.014, .032, .046), 12)]
    return clay(q, .013, 4, .42)
eyes = lambda: (INSIDE, join([ball((s * .049, -.122, .014), (.017, .012, .022), 8) for s in (-1, 1)]))
brow = lambda: (HAIR, join([tube([(s * .02, -.142, .058), (s * .05, -.138, .068), (s * .08, -.115, .060)], [.008, .009, .004], 5) for s in (-1, 1)]))
add("head-lo", [(SKIN, face_lo(0)), eyes(), brow(), (LIP, tube([(-.03, -.128, -.083), (0, -.140, -.085), (.03, -.128, -.083)], [.004, .008, .004], 5))])
add("hair-lo", [(HAIR, cap(grow=1.05, seg=20)), (HAIR, join([ball(p + n * .006, (.030, .030, .026), 6) for p, n in scalp(90, 3)]))])
b = beard(5, 0, 90, -1); add("beard-lo", [(HAIR, join([ball((0, -.092, -.125), (.078, .052, .062), 14), ball((0, -.135, -.068), (.034, .014, .010), 8)]))])
add("cloth-lo", [(SHAWL, cap(((-1, -1.1), (.2, -.6), (.45, .15), (.62, .55), (1, .62)), 1.10, 20)), (SHAWL, lathe([(-.23, .185, .155, .07, .06), (-.08, .163, .145, .06, .04), (.09, .147, .158, .0, .024)], 22, 7, 3, (.965, 1.535), 1)), (HEM, tube([(math.cos(t) * .149, .022 + math.sin(t) * .163, .098 + .012 * math.sin(t)) for t in np.linspace(0, 6.2832, 17)], .0105, 5))])
add("lower-stand-lo", [(ROBE, lathe([(.02, .275, .235, .12), (.5, .24, .20, .08), (.95, .192, .152, .02), (1.0, .19, .15, .02)], 28, 7, 1, per=1)), (TRIM, lathe([(.03, .280, .239, .12), (.09, .277, .236, .115)], 28, 7, 1, per=1))])
add("lower-kneel-lo", [(ROBE, loft(kneel, 28, 7, 3, 1))])
add("torso-lo", [(ROBE, up(lathe(tr, 24, seed=1, per=1))), (SASH, up(lathe([(.955, a[0] * 1.03, a[1] * 1.04, 0), (1.0, a[0] * 1.08, a[1] * 1.1, 0), (1.05, a[0] * 1.05, a[1] * 1.05, 0)], 20, 5, 4, per=1)))])
add("sleeve-lo", [(ROBE, tube([(-.085, 0, .022), (.0, 0, .0), (0, 0, -.15), (0, 0, -.33)], [.05, .078, .077, .088], 10, 1, False)), (SKIN, tube([(0, 0, -.20), (0, 0, -.29)], .046, 7))])
add("hand-lo", [(SKIN, join([tube([(0, 0, .03), W], [.044, .029], 8), ball(W + Vector((0, 0, -.06)), (.022, .040, .066), 10)]))])

h = json.dumps({"parts": parts}).encode(); h += b" " * (-len(h) % 4)
packed = gzip.compress(struct.pack("<I", len(h)) + h + blob, 9, mtime=0); open(OUT, "wb").write(packed); print(OUT, len(h) + len(blob), len(packed))
