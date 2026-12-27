"""
Sculpts the heads of the people of the 3D films: faces, hair, beards and head cloths (used by bake.py).
Everything is a distance field: a function that says how far a point is from the surface, so that one body melts softly
into the next. The surface is then cut out of a fine grid, made lighter, and keeps the exact direction and shade of the fine one.
Here y is up, z is forward and x is to the side, around the middle of the skull, in metres.
"""
import bpy, math
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

V = lambda *a: np.array(a, np.float32)
def ell(P, c, r):
    q = P - V(*c); r = V(*r) if hasattr(r, "__len__") else V(r, r, r); a = np.linalg.norm(q / r, axis=-1); b = np.linalg.norm(q / (r * r), axis=-1) + 1e-6
    return np.where(a < 1e-4, -r.min(), a * (a - 1) / b)
def cap(P, a, b, ra, rb):
    a, b = V(*a), V(*b); d = b - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
def path(P, pts, rad): return np.minimum.reduce([cap(P, pts[i], pts[i + 1], rad[i], rad[i + 1]) for i in range(len(pts) - 1)])
def smin(a, b, k): h = np.clip(k - np.abs(a - b), 0, None) / k; return np.minimum(a, b) - h * h * h * k / 6
def smax(a, b, k): return -smin(-a, -b, k)
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def bump(P, c, r): q = (P - V(*c)) / V(*r); return np.exp(-(q * q).sum(-1))
def side(P): Q = P.copy(); Q[..., 0] = np.abs(Q[..., 0]); return Q
def noise(a, b=0.0, s=0.0): return np.sin(a * 1.7 + s) * np.cos(b * 1.3 + s * 2.1) * .6 + np.sin(a * 3.9 + b * 2.7 + s * 3.7) * .4

# ── from a field to a mesh ──
def surface(f, box, size, faces):
    """The surface of `f` in the box ((x0, x1), (y0, y1), (z0, z1)): points and triangles, about `faces` of them."""
    ax = [np.arange(a, b + size, size, dtype=np.float32) for a, b in box]; G = np.stack(np.meshgrid(*ax, indexing="ij"), -1); F = np.empty(G.shape[:3], np.float32)
    for i in range(0, len(G), 16): F[i:i + 16] = f(G[i:i + 16])
    v, t, _, _ = marching_cubes(F, 0, spacing=(size,) * 3); v = v + V(*[a[0] for a in ax]); t = t[:, ::-1] if np.sum(np.cross(v[t[:, 0]], v[t[:, 1]]) * v[t[:, 2]]) < 0 else t
    d = bpy.data.meshes.new("m"); d.from_pydata(v.tolist(), [], t.tolist()); o = bpy.data.objects.new("o", d); bpy.context.scene.collection.objects.link(o)
    q = o.modifiers.new("q", "DECIMATE"); q.ratio = min(1, faces / len(t)); m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); m.calc_loop_triangles()
    v = np.array([w.co[:] for w in m.vertices], np.float32); t = np.array([w.vertices[:] for w in m.loop_triangles]); bpy.data.objects.remove(o)
    for _ in range(2): n, h = slope(f, v); v = v - n * np.clip(h, -.002, .002)[:, None]
    return v, t
def slope(f, v, e=.0012):
    g = np.stack([f(v + V(*(e * (k == j) for j in range(3)))) - f(v - V(*(e * (k == j) for j in range(3)))) for k in range(3)], -1) / (2 * e); L = np.linalg.norm(g, axis=1, keepdims=True) + 1e-9
    return g / L, f(v) / L[:, 0]
def shade(f, v, n, deep=.022, power=1.0):
    """How much light reaches a point past what stands around it: 1 is all."""
    o = np.zeros(len(v))
    for k, w in ((.25, .45), (.55, .33), (1, .22)): o += w * np.clip(1 - f(v + n * deep * k) / (deep * k), 0, 1.2)
    return np.clip(1 - o * power, .25, 1)

# ── faces ──
SKULL = (0, .045, -.015); SR = V(.128, .135, .145)
class Face:
    """y: how young (0 to 1), fem: a woman's, old: with wrinkles."""
    def __init__(s, y=0.0, fem=0.0, old=0.0):
        s.y, s.fem, s.old = y, fem, old; s.m = (1 - y) * (1 - fem)
        s.eye = V(.0485, .010 - .004 * y, .0885); s.r = .0385 + .0045 * y + .0018 * fem
        s.mouth = -.0855 + .008 * y + .002 * fem
    def gap(s, u):
        """The opening between the lids, as heights on the eyeball (sines), at u = -1 (at the nose) to 1."""
        t = np.clip(u / .90, -1, 1); a = np.clip(1 - np.abs(t) ** 2.3, 0, 1); hi = .50 + .05 * s.y + .03 * s.fem - .09 * s.old; lo = .40 + .05 * s.y - .02 * s.old
        return -.02 + .09 * t * (1 - .3 * s.old) + hi * a ** .72 * (1 + .10 * t), -.02 + .09 * t * (1 - .3 * s.old) - lo * a ** .85 * (1 + .06 * t)
    def __call__(s, P, open=True, ears=True):
        y, fem, old, m = s.y, s.fem, s.old, s.m; Q = side(P)
        d = ell(P, SKULL, SR)
        d = smin(d, ell(P, (0, -.030 + .004 * y, .018), (.1020 + .006 * y - .004 * fem - .004 * old, .114 - .010 * y - .003 * fem, .103)), .05)      # the face
        d = smin(d, ell(Q, (.016 + .012 * m, -.122 + .020 * y + .004 * fem, .066), (.036 + .006 * m - .005 * fem, .029, .034)), .06)                           # the jaw
        d = smin(d, ell(P, (0, -.139 + .027 * y + .006 * fem, .086), (.021 + .008 * m - .002 * fem, .019 + .002 * m, .022)), .03)                    # the chin
        d = smin(d, ell(Q, (.054, -.035, .074), (.036 + .006 * y - .004 * old, .032 + .006 * y, .035 - .004 * old)), .05)                          # cheeks
        d = smin(d, ell(P, (0, -.080 + .008 * y, .098), (.036, .027, .022)), .04)                                                                   # around the mouth
        d = smin(d, ell(Q, (.036, .062, .100), (.042, .014 + .003 * m, .020 + .004 * m - .003 * fem)), .035)                                         # the brow
        d = smax(d, -ell(Q, (.053, .010, .152), (.034, .024, .024)), .03)                                                                          # where the eyes lie
        nose = path(P, [(0, .042, .108), (0, .006, .126 + .003 * m), (0, -.026 + .005 * y, .143 + .009 * m + .003 * old - .004 * y)], [.0085, .0095 - .001 * fem, .0125 - .0015 * fem + .001 * old])
        nose = smin(nose, ell(P, (0, -.0315 + .005 * y - .002 * old, .1445 + .009 * m + .003 * old - .004 * y), (.0155 - .002 * fem - .001 * y, .0140, .0145 - .001 * fem)), .012)
        nose = smin(nose, ell(Q, (.0158 - .0015 * fem, -.0355 + .005 * y, .1300 + .004 * m - .003 * y), (.0092, .0092, .0120)), .017)
        d = smin(d, nose, .022)
        d = smax(d, -ell(Q, (.0082, -.0475 + .005 * y, .1385 + .005 * m - .003 * y), (.0050, .0050, .0068)), .006)                                   # nostrils
        d = smin(d, cap(P, (0, -.09, -.012), (0, -.27, -.022), .058 - .011 * y - .012 * fem, .062 - .011 * y - .010 * fem), .04)                      # the neck
        if not ears: return d
        # ears
        e = Q - V(.134, .004, -.014); c, k = math.cos(.35), math.sin(.35); E = np.stack([e[..., 0] * c + e[..., 2] * k, e[..., 1] * .98 + e[..., 2] * .2, -e[..., 0] * k + e[..., 2] * c - e[..., 1] * .2], -1)
        ear = ell(E, (0, 0, 0), (.0105, .038, .0235)); ear = smin(ear, ell(E, (-.004, -.032, .006), (.0085, .013, .012)), .012)
        ear = smax(ear, -ell(E, (.0115, .003, .003), (.0085, .0245, .0135)), .007); d = smin(d, ear, .014)
        # the lids go round the eyeball, with an opening between them
        q = Q - s.eye; L = np.linalg.norm(q, axis=-1) + 1e-6; u, v = q[..., 0] / L, q[..., 1] / L; hi, lo = s.gap(u)
        d = smin(d, L - s.r * 1.105, .016)
        d = d + .0026 * np.exp(-((v - hi - .23) / .075) ** 2) * step(.95, .6, np.abs(u)) * step(.02, 0, np.abs(L - s.r * 1.12) - .012)                 # the fold over the lid
        if old: # wrinkles
            f = Q[..., 2] > .05; w = np.zeros(d.shape, np.float32)
            for k, h in enumerate((.088, .104, .119)): w += np.exp(-((P[..., 1] - h - .004 * np.cos(P[..., 0] * 34)) / .0026) ** 2) * step(.075, .03, Q[..., 0])
            for a, b, r in (((.029, -.034, 0), (.050, -.082, 0), .0042), ((.024, -.026, 0), (.062, -.036, 0), .003), ((.091, .016, 0), (.104, .026, 0), .0026), ((.091, .008, 0), (.106, .008, 0), .0026), ((.090, .000, 0), (.103, -.010, 0), .0026)): w += np.exp(-(cap(Q * V(1, 1, 0), a, b, 0, 0) / r) ** 2)
            d = d + .0014 * old * w * f
        if open:
            lip = np.maximum(v - hi, lo - v) * L; hole = np.maximum(np.maximum(lip, (np.abs(u) - .90) * L), np.maximum(-q[..., 2], L - s.r * 1.2)); d = smax(d, -hole, .003); d = np.maximum(d, -(L - s.r * 1.02))
        return d
    def on(s, x, y, off=0.0):
        """Points of the face seen from the front, a little in front of it."""
        x, y = np.broadcast_arrays(np.asarray(x, np.float32), np.asarray(y, np.float32)); P = np.stack([x, y, np.full_like(x, .2)], -1)
        for _ in range(60): P[..., 2] -= np.clip(s(P, False), -.01, .01) * .8
        n, _ = slope(lambda p: s(p, False), P.reshape(-1, 3)); return P + n.reshape(P.shape) * np.asarray(off, np.float32)[..., None]
    def mesh(s, faces=8600):
        v, t = surface(s, ((-.165, .165), (-.245, .195), (-.175, .185)), .003, faces); n, _ = slope(s, v); a = shade(s, v, n, .014, .38); Q = side(v)
        b = .80 * bump(Q, (.066, -.048, .090), (.027, .021, .05)) + .55 * bump(v, (0, -.030, .156), (.018, .015, .02)) + .5 * step(.128, .142, Q[:, 0]) + .25 * bump(v, (0, -.135, .10), (.03, .02, .04))
        q = Q - s.eye; L = np.linalg.norm(q, axis=1); inner = np.clip((s.r * 1.085 - L) / (s.r * .05), 0, 1); a = np.where(L < s.r * 1.12, 1, a); return v, t, n, a, np.clip(b + .8 * inner, 0, 1)
    def rims(s, n=26, seg=7):
        """The soft edge of both lids, all around the opening."""
        u = np.sin(np.linspace(-math.pi / 2, math.pi / 2, n)) * .93; hi, lo = s.gap(u); U = np.concatenate([u, u[::-1][1:-1]]); H = np.concatenate([hi, lo[::-1][1:-1]]); c = np.stack([U, H, np.sqrt(np.clip(1 - U * U - H * H, .01, 1))], 1); m = len(U)
        f = np.roll(c, -1, 0) - np.roll(c, 1, 0); f /= np.linalg.norm(f, axis=1, keepdims=True) + 1e-9; k = np.cross(f, c); v, N = [], []
        for j in range(seg): a = 2 * math.pi * j / seg; d = c * math.cos(a) + k * math.sin(a); v.append(c * s.r * 1.066 + d * np.array([.0030]) * (1 - .35 * abs(math.sin(a)))); N.append(d)
        v, N = np.concatenate(v), np.concatenate(N); t = [q for j in range(seg) for i in range(m) for a, b, c2, d in [(j * m + i, j * m + (i + 1) % m, (j + 1) % seg * m + (i + 1) % m, (j + 1) % seg * m + i)] for q in ((a, b, c2), (a, c2, d))]; t = facing(v, t, N); out = []
        for q in (1, -1): w = v * V(q, 1, 1) + s.eye * V(q, 1, 1); out.append((w, t[:, ::q], N * V(q, 1, 1)))
        return out
    def lid(s, nu=22, nv=7):
        """The part that closes the eye, drawn open, around the middle of the eyeball; and the lashes on its edge."""
        u = np.linspace(-.97, .97, nu); hi, _ = s.gap(u); r = s.r * 1.045; rows = []
        for k in range(nv): a = np.arcsin(np.clip(hi / np.sqrt(1 - u * u), -1, 1)) + math.radians(115) * k / (nv - 1); c = np.sqrt(1 - u * u); rows.append(np.stack([r * u, r * c * np.sin(a), r * c * np.cos(a)], 1))
        v = np.concatenate(rows); t = []
        for k in range(nv - 1):
            for j in range(nu - 1): q = k * nu + j; t += [(q, q + 1, q + nu + 1), (q, q + nu + 1, q + nu)]
        skin = (v, np.array(t), v / np.linalg.norm(v, axis=1, keepdims=True)); g = rows[0] / r; w = np.sin(np.linspace(0, math.pi, nu)) ** .6
        R = s.r * (1.150 + .040 * w * (.5 + .5 * np.linspace(0, 1, nu)) * (1 + 1.6 * s.fem)); lift = np.array([0, 1, 0]) * (.0022 * w * (1 + 1.4 * s.fem * np.linspace(.2, 1, nu)))[:, None]
        root = g * (s.r * 1.06) - np.array([0, .0012, 0]); top = g * (s.r * 1.152) + np.array([0, .0030, 0]) * (w * (1 + .3 * s.fem))[:, None]; tip = g * R[:, None] + lift; v = np.concatenate([root, tip, top]); t = []
        for a, b in ((0, 1), (1, 2), (2, 0)):
            for j in range(nu - 1): p, q = a * nu + j, b * nu + j; t += [(p, p + 1, q + 1), (p, q + 1, q)]
        n = np.concatenate([g * .3 + np.array([0, -1, 0]), g, g * .6 + np.array([0, .8, 0])]); return skin, (v, np.array(t), n / np.linalg.norm(n, axis=1, keepdims=True))

    # brows and mouth lie on the face and change their shape
    def brows(s, lift=0.0, tilt=0.0):
        n, seg = 13, 8; t = np.linspace(0, 1, n); m = s.m; out, nor = [], []; thick = (.0072 + .0022 * m) * (1 - .30 * s.fem) * (1 + .22 * s.old)
        for q in (-1, 1):
            x = q * (.0165 + .069 * t); y = .0600 + .003 * s.y + .004 * s.fem + lift + .0125 * np.sin(t * 2.5) + tilt * (t - .4) - .012 * t ** 2; c = s.on(x, y, .0012); f = np.gradient(c, axis=0); f /= np.linalg.norm(f, axis=1, keepdims=True)
            k = c - V(0, 0, .02); k[:, 1] = 0; k[:, 0] *= .8; k /= np.linalg.norm(k, axis=1, keepdims=True); up = np.cross(k, f); up *= np.sign(up[:, 1:2]); r = thick * np.minimum(1, .28 + t * 5) * (1 - t ** 1.6 * .86)
            for j in range(seg): a = 2 * math.pi * j / seg; d = up * math.cos(a) + k * math.sin(a) * .62; out.append(c + d * r[:, None]); nor.append(up * math.cos(a) + k * math.sin(a))
        v = np.concatenate(out); N = np.concatenate(nor); tri = []
        for g in range(2):
            for j in range(seg):
                for i in range(n - 1): a, b = (g * seg + j) * n + i, (g * seg + (j + 1) % seg) * n + i; tri += [(a, a + 1, b + 1), (a, b + 1, b)]
        return v, facing(v, tri, N), N
    def lips(s, up=0.0, wide=1.0, open=0.0, drop=0.0):
        """[(slot, points, triangles, how red)]: the dark inside, the teeth, the upper and the lower lip."""
        n = 19; u = np.linspace(-1, 1, n); w = (.0390 - .005 * s.y - .003 * s.fem) * wide; full = (1.12 + .26 * s.fem + .08 * s.y) * (1 - .3 * s.old); a = np.clip(1 - u * u, 0, 1)
        line = s.mouth + drop + up * np.abs(u) ** 1.8 - .0012 * a + .0014 * np.exp(-(u / .22) ** 2) * -1; hi = line + open * .22 * a; lo = line - open * a; x = u * w; out = []
        inner = [s.on(x * .97, lo + (hi - lo) * k - (0 if open else .0002), .0010 + .0006 * a) for k in np.linspace(0, 1, 4)]; out.append(("inside", inner, np.zeros((4, n))))
        th = np.minimum(open * .42, .0062) * a ** .5; out.append(("teeth", [s.on(x * .88, hi + .0008 - th * k, .0022 + .0008 * a) for k in (0, .5, 1)], np.zeros((3, n))))
        bow = (.0088 * a ** .55 * (1 - .20 * np.exp(-(u / .13) ** 2) + .10 * np.exp(-((np.abs(u) - .28) / .16) ** 2))) * full; k = np.linspace(0, 1, 6)
        out.append(("lip", [s.on(x * (1 + .03 * q), hi - .0006 + bow * q, a ** .5 * (.0044 * full ** .5 * math.sin(math.pi * min(1, .22 + q * .78)) ** .8) - .0006 * q - .0004) for q in k], np.array([np.clip(1.25 * (1 - q) + .15, 0, 1) * (.25 + .75 * a ** .4) for q in k])))
        out.append(("lip", [s.on(x * (1 + .01 * q), lo + .0004 - .0112 * full * a ** .62 * q, a ** .5 * (.0058 * full ** .5 * math.sin(math.pi * min(1, .20 + q * .80)) ** .8) - .0006 * q - .0004) for q in k], np.array([np.clip(1.25 * (1 - q) + .1, 0, 1) * (.25 + .75 * a ** .4) for q in k])))
        res = []
        for slot, rows, red in out:
            v = np.concatenate(rows); t = []
            for i in range(len(rows) - 1):
                for j in range(n - 1): q = i * n + j; t += [(q, q + 1, q + n + 1), (q, q + n + 1, q + n)]
            res.append((slot, v, facing(v, t, np.tile(V(0, 0, 1), (len(v), 1))), red.reshape(-1)))
        return res
def facing(v, t, n):
    t = np.array(t); c = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); bad = (c * n[t].mean(1)).sum(1) < 0; t[bad] = t[bad][:, ::-1]; return t

# ── hair ──
def around(P):
    """Where a point is as seen from the middle of the skull: turn from the front (0 to pi), height angle, angle from the top, side."""
    d = (P - V(*SKULL)) / SR; L = np.linalg.norm(d, axis=-1) + 1e-6; return np.arctan2(np.abs(d[..., 0]), d[..., 2]), np.arcsin(np.clip(d[..., 1] / L, -1, 1)), np.arccos(np.clip(d[..., 1] / L, -1, 1)), np.where(d[..., 0] < 0, -1.0, 1.0)
def line(a, pts): return np.interp(a, np.radians([p[0] for p in pts]), np.radians([p[1] for p in pts]))
HAIRLINE = [(0, 41), (22, 41), (40, 34), (52, 26), (62, 4), (70, -14), (78, -16), (83, 8), (100, 14), (112, -12), (128, -44), (180, -50)]
def rounded(h, w): t = np.clip(h / w, 0, 1); return np.sqrt(np.clip(t * (2 - t), 0, 1))
def lock(u): return np.abs(np.sin(u * .5)) ** .75     # round locks with sharp valleys between them
def parted(a, th, sgn, half=.80, back=-.12):
    """Which strand a point belongs to when the hair falls from a parting along the top: 0 at the front to pi at the back."""
    x, z = th * np.sin(a), th * np.cos(a) - back; w = np.arccosh((z + 1j * np.maximum(x, 1e-4)) / half + 0j); return np.abs(w.imag)

def hair_short(P, top=1.0, low=0.0):
    a, e, th, sg = around(P); az = a * sg; C = V(.02, .172, -.055); q = P - C; turn = np.arctan2(q[..., 0], q[..., 2]); far = np.linalg.norm(q, axis=-1)
    u = turn + .55 * np.sin(far * 13) + .10 * np.sin(far * 42 + turn * 3); big = lock(u * 17 + 1.5 * np.sin(turn * 2 + 1)); small = lock(u * 47 + 2 * np.sin(turn * 3)); fade = step(.012, .05, far)
    h = e - line(a, HAIRLINE) + (big * .10 - .05) * step(1.3, .3, a) + .02 * small - low
    T = .0235 * top * rounded(h, .30) * (1 + .22 * step(1.2, .2, a) * step(0, .6, h)) + (.0075 * (big - .6) + .0022 * (small - .6)) * fade * step(0, .12, h) - .016 * step(.02, -.06, h)
    return (ell(P, SKULL, SR) - T) * .8
def curls(seed, n, low=0.0):
    r = np.random.RandomState(seed); k = np.arange(n) + .5; y = 1 - 2 * k / n; g = k * 2.399963; c = np.stack([np.sqrt(1 - y * y) * np.cos(g), y, np.sqrt(1 - y * y) * np.sin(g)], 1) + r.normal(0, .035, (n, 3)); c /= np.linalg.norm(c, axis=1, keepdims=True); ph, turn, big = r.uniform(0, 6.28, n), r.choice((-1, 1), n), r.uniform(.85, 1.2, n)
    e1 = np.cross(c, np.array([0, 1, .02])); e1 /= np.linalg.norm(e1, axis=1, keepdims=True); e2 = np.cross(c, e1); tree = cKDTree(c); R = 2.05 / math.sqrt(n)
    ca = np.arctan2(np.abs(c[:, 0]), c[:, 2]); ce = np.arcsin(np.clip(c[:, 1], -1, 1)); ok = ce - line(ca, HAIRLINE) > .03 + low
    def f(P):
        d = (P - V(*SKULL)) / SR; L = np.linalg.norm(d, axis=-1, keepdims=True) + 1e-6; d = d / L; D, I = tree.query(d.reshape(-1, 3), k=3); D, I = D.reshape(*d.shape[:-1], 3), I.reshape(*d.shape[:-1], 3); best = np.full(d.shape[:-1], -.016, np.float32)
        for j in range(3):
            i = I[..., j]; w = d - c[i]; x, z = (w * e1[i]).sum(-1), (w * e2[i]).sum(-1); rho = np.sqrt(x * x + z * z) / (R * big[i]); coil = turn[i] * np.arctan2(z, x) + ph[i] + rho * 10.5
            t = np.where(ok[i], .018 + .0190 * big[i] * np.clip(1 - rho * rho, 0, 1) ** .75 - .0058 * (1 - np.abs(np.sin(coil * .5)) ** .8) * step(1.05, .75, rho) * step(.10, .38, rho) - .06 * np.clip(rho - 1, 0, 1), -.016); best = np.maximum(best, t)
        return (ell(P, SKULL, SR) - best) * .72
    return f
def falling(P, off, thick, edge, gap, ends, flare, lift=0.0):
    """Cloth or hair that lies on the skull and falls behind the face. off: how far from the skull; edge: the line around the face;
    gap: how far it is open at the front, by height; ends: how low it goes; flare: how wide it is at its ends."""
    a, e, th, sg = around(P); y = P[..., 1]; dome = ell(P, SKULL, SR); k = np.clip((-.005 - y) / .24, 0, 1.4)
    rx, rz = .128 - .018 * step(0, .5, k) + flare * k ** 1.5, .145 - .035 * step(0, .6, k) + flare * .55 * k ** 1.5; zc = -.015 - .008 * k; x, z = P[..., 0], P[..., 2] - zc; q = np.sqrt((x / rx) ** 2 + (z / rz) ** 2) + 1e-6; wall = (q - 1) * np.minimum(rx, rz) * (1 + 0 * k)
    b = step(.05, -.03, y); d = dome * (1 - b) + wall * b; az = np.arctan2(np.abs(x) / rx, z / rz)
    g = (e - line(a, edge)) * .135 * (1 - b) + (az - gap(k)) * .125 * b; shell = np.abs(d - off + thick / 2) - thick / 2; return shell, np.minimum(g, (y - ends)), a, e, th, sg, k, az
def hair_long(P, L=.235):
    a0, e0, th0, sg0 = around(P); s = parted(a0, th0, sg0); y = P[..., 1]; wave = .045 * np.sin(y * 52 + s * 2.2) * step(.06, -.08, y); n = s + wave; big = lock(n * 15 + .9 * np.sin(s * 5) + sg0 * .7); small = lock(n * 43 + sg0)
    off = .0165 + .010 * step(.06, -.04, y) + .0060 * (big - .55) + .0018 * (small - .6) - .008 * np.exp(-(P[..., 0] / .006) ** 2) * step(.05, .12, y) * step(-.09, -.04, P[..., 2])
    f, g, *_ , k, az = falling(P, off, .03 - .012 * step(-.05, -.22, y), [(0, 43), (12, 41), (30, 34), (46, 22), (58, 4), (70, -10), (180, -10)], lambda k: np.radians(66 - 12 * k), -L + .035 * (big - .5) - .02 * np.sin(s * 3), .020)
    inner = np.maximum(-g, 0); d = smax(f, .0 - g * .9, .022); return d * .75
def hair_ring(P):
    a, e, th, sg = around(P); return smax(smax(hair_short(P, .85), (e - math.radians(13) + .05 * lock(a * 23)) * .13 * .8, .02), (math.radians(88) - a) * .10, .015)

# ── beards ──
def beard(face, thick, chin, length):
    def f(P):
        Q = side(P); x, y, z = Q[..., 0], P[..., 1], P[..., 2]; skin = face(P, False, False); a = np.arctan2(P[..., 0], z + .01); flow = a / (1 + 1.1 * step(-.14, -.36, y) * (length > .1)) + (.10 if length > .1 else .05) * np.sin(y * 46 + a * 2) * step(-.09, -.16, y)
        big, small = lock(flow * 23 + .8 * np.sin(a * 5)), lock(flow * 66)
        top = np.interp(x, [0, .030, .046, .062, .085, .100, .112, .125], [-.092, -.092, -.084, -.079, -.062, -.036, .020, .050]) + .006 * (big - .5)
        g = top - y; hole = ell(Q, (0, face.mouth - .006, .12), (.040, .0195, .08)); g = np.minimum(g, hole * 1.2); g = np.minimum(g, z - np.interp(y, [-.05, .05], [-.012, .006])); g = np.minimum(g, np.interp(y, [-.05, .0, .05], [.09, .052, .040]) + .05 * step(-.03, -.08, y) - z + .004 * big); g = np.minimum(g, (y - np.interp(z, [-.01, .03, .07, .10], [-.058, -.104, -.158, -.19])) * .9)
        T = thick * rounded(g, .030) + (.0050 * (big - .55) + .0016 * (small - .6)) * step(0, .014, g) - .008 * step(.001, -.006, g); d = skin - T
        if chin:
            t = np.clip((-.115 - y) / length, 0, 1); w = np.interp(t, [0, .25, .6, 1], [.066, .064, .046 if length > .1 else .05, .006]); dz = np.interp(t, [0, .4, 1], [.030, .034, .012]); zc = .078 + .014 * np.sin(t * 2.2) + (.02 * t if length > .1 else 0)
            q = np.sqrt((P[..., 0] / w) ** 2 + ((z - zc) / dz) ** 2) + 1e-6; b = (q - 1) * np.minimum(w, dz) ; b = np.maximum(b, np.maximum(y + .112, -.115 - length - y + .02 * (big - .5))); d = smin(d, b - (.0055 * (big - .55) + .0016 * (small - .6)), .03)
            d = smax(d, -ell(Q, (0, face.mouth - .004, .13), (.034, .0165, .05)), .008)
        # the moustache
        n = -.0605 + .004 * face.y; c = [(0.003, n, .135), (.020, n - .0055, .130), (.040, n - .020, .115), (.052, n - .037, .100)]; c = [tuple(face.on(p[0], p[1], .002)) for p in c]; m = path(Q, c, [.0085, .0100, .0078, .0030]); v = (Q[..., 1] - np.interp(x, [p[0] for p in c], [p[1] for p in c])); m = m + .0020 * (1 - lock(v * 1250 + x * 60)) + .003 * np.exp(-(x / .0028) ** 2)
        return smin(d, m, .010) * .75
    return f

# ── head cloths ──
def cloth(kind, thick=.0075):
    veil = kind == "veil"; edge = [(0, 52), (18, 50), (36, 42), (52, 28), (66, 8), (75, -10), (180, -10)] if veil else [(0, 36), (25, 34), (45, 24), (60, 8), (75, -10), (180, -10)]
    def f(P):
        a0, e0, th0, sg0 = around(P); y = P[..., 1]; s = parted(a0, th0, sg0, .5, -.2); k = step(.02, -.16, y); fold = np.sin(s * 11 + sg0 + .5 * np.sin(y * 20)) * .6 + np.sin(s * 19 + 2 * sg0) * .4
        off = (.031 if veil else .025) + .012 * step(.05, -.05, y) + fold * (.0012 + .0085 * k); L = -.30 if veil else -.215
        sh, g, *_ = falling(P, off, thick, edge, lambda k: np.radians((62 if veil else 66) - (4 if veil else 6) * k), L + .012 * np.sin(s * 5), .052 if veil else .046)
        rim = .0022 * np.exp(-((g - .008) / .005) ** 2); return smax(sh - rim, -g, .004) * .7
    return f, edge

# ── robes: measured from the hips up; the arms hang from (.185, .395, 0) ──
JOINT = V(.185, .395, 0)
def folds(P, k=1.0): a = np.arctan2(P[..., 0], P[..., 2]); y = P[..., 1]; return k * (np.sin(a * 8 + 1.2 * np.sin(y * 9) + .6) * .6 + np.sin(a * 15 + y * 7 + 2) * .4)
def tubby(P, ys, rx, rz, zs=None): y = np.clip(P[..., 1], ys[0], ys[-1]); at = lambda v: PchipInterpolator(ys, v)(y).astype(np.float32); a, b = at(rx), at(rz); z = P[..., 2] - (at(zs) if zs else 0); q = np.sqrt((P[..., 0] / a) ** 2 + (z / b) ** 2) + 1e-6; return (q - 1) * np.minimum(a, b)
def frame(P, collar=True):
    Q = side(P); y = P[..., 1]; d = smax(tubby(P, [-.03, .05, .17, .30, .40], [.188, .188, .194, .194, .160], [.150, .150, .150, .144, .110]), y - .385, .06)
    d = smin(d, cap(Q, (.040, .428, -.014), (.172, .374, -.004), .052, .061), .08); return d if not collar else smin(d, cap(P, (0, .38, -.014), (0, .47, -.014), .10, .080), .05)
def neck(P, grow=0.0):
    """How far a point is outside the opening for the neck."""
    c = P - V(0, 0, -.012); q = np.linalg.norm(c[..., [0, 2]], axis=-1) + 1e-6; return q - (.0835 + grow + .014 * np.clip(c[..., 2] / q, 0, 1) ** 3)
def ring(n=48, r=.0085, grow=0.0, seg=8):
    """The edge of the robe around the neck."""
    a = np.linspace(0, 2 * math.pi, n, endpoint=False); c = np.stack([np.sin(a), np.zeros(n), np.cos(a)], 1); c = c * (.0835 + grow + .014 * np.clip(np.cos(a), 0, 1) ** 3)[:, None] + np.array([0, .56, -.012])
    for _ in range(80): c[:, 1] -= np.clip(frame(c), -.01, .01) * .7
    c[:, 1] = np.minimum(c[:, 1], .474); return hoop(c, r, seg)
def hoop(c, r, seg=8, flat=1.0):
    n = len(c); f = np.roll(c, -1, 0) - np.roll(c, 1, 0); f /= np.linalg.norm(f, axis=1, keepdims=True); out = c - c.mean(0); out -= (out * f).sum(1, keepdims=True) * f; out /= np.linalg.norm(out, axis=1, keepdims=True); up = np.cross(f, out); v, N = [], []
    for j in range(seg): a = 2 * math.pi * j / seg; N.append(out * math.cos(a) + up * math.sin(a)); v.append(c + out * math.cos(a) * r * flat + up * math.sin(a) * r)
    v, N = np.concatenate(v), np.concatenate(N); t = [q for j in range(seg) for i in range(n) for a, b, d, e in [(j * n + i, j * n + (i + 1) % n, (j + 1) % seg * n + (i + 1) % n, (j + 1) % seg * n + i)] for q in ((a, b, d), (a, d, e))]; return v, facing(v, t, N), N
def torso(P):
    y = P[..., 1]; f = folds(P); d = frame(P) - f * .0045 * step(.34, .10, y) - .003 * np.sin(np.abs(P[..., 0]) * 60 - y * 34) * step(.05, .13, np.abs(P[..., 0])) * step(.12, .24, y) * step(.42, .34, y)
    return np.maximum(smax(np.maximum(d, y - .474), -neck(P), .004), .012 - y) * .85
def sleeve(P, long=False):
    P = P + V(.008, .014, 0) * step(-.12, 0, P[..., 1])[..., None]; x, y, z = P[..., 0], P[..., 1], P[..., 2]; r = np.interp(y, [-.335, -.28, -.16, 0], [.087, .080, .0665, .0615]); a = np.arctan2(z, x); q = np.sqrt(x * x + z * z)
    crease = .0032 * np.sin(y * 95 + 1.4 * np.sin(a + 1)) * step(-.10, -.18, y) * (.6 + .4 * np.cos(a - 1))
    if long: r = np.interp(y, [-.30, -.24, -.16, 0], [.0600, .0625, .0655, .0615]) + crease * step(-.19, -.14, y)
    else: r = r + crease * step(-.33, -.26, y) + .0030 * np.sin(a * 6 + y * 8) * step(-.14, -.30, y)
    d = np.where(y > 0, np.linalg.norm(P, axis=-1) - .0615, q - r); 
    if long: return np.where(y < -.29, np.linalg.norm(P + V(0, .29, 0), axis=-1) - .0600, d) * .85
    d = np.maximum(d, -.334 - y); return np.maximum(d, -np.maximum(q - r + .009, y + .20)) * .85
def oversleeve(P):
    """The short, wide sleeve of a shawl; it moves with the arm."""
    P = P + V(.008, .014, 0) * step(-.12, 0, P[..., 1])[..., None]; y = P[..., 1]; q = np.linalg.norm(P[..., [0, 2]], axis=-1); r = np.interp(y, [-.19, 0], [.089, .0705]) + .0028 * np.sin(np.arctan2(P[..., 2], P[..., 0]) * 7 + y * 9) * step(-.04, -.18, y)
    d = np.where(y > 0, np.linalg.norm(P, axis=-1) - .0705, q - r); d = np.maximum(d, -.185 - y); return np.maximum(d, -np.maximum(q - r + .008, y + .05)) * .85
def mantle(P, long=False, wide=False):
    """A shawl over both shoulders, open at the front and under the arms; or a cloak that falls down the back to the ground."""
    Q = side(P); x, y, z = Q[..., 0], P[..., 1], P[..., 2]; low = -.90 if long else .112; w = .0075 if long or wide else .0045; f = np.sin(np.arctan2(x, -z) * 9 + .8 * np.sin(y * 6) + 1) * .6 + np.sin(np.arctan2(x, -z) * 17 + y * 5) * .4
    d = smin(frame(P, False), ell(Q, JOINT + V(-.008, -.026, 0), (.063, .070, .064)), .05)
    if long: d = smin(d, np.maximum(tubby(P, [-.92, -.5, -.1, .15, .33, .40], [.345, .325, .285, .255, .215, .15], [.285, .265, .225, .19, .15, .10], [-.06, -.045, -.03, -.015, 0, 0]), np.maximum(y - .40, z)), .04)
    off = (.0195 if long or wide else .0135) + .007 * f * step(.40, .20, y); sh = np.abs(d - off + w) - w
    g = x - (.040 + .10 * np.clip(.44 - y, 0, .5) if not long else .050 + .95 * np.clip(.41 - y, 0, .5)) - .004 * np.sin(y * 40); g = np.where(z < 0, .05, np.minimum(g, .05))                          # open at the front
    g = np.minimum(g, smax(np.maximum(.150 - x, -(z + .05)), y - .325, .05) if long or wide else .176 - x)                                       # and at the arms
    if long: g = np.minimum(g, np.maximum(y - .27, -z - .01))
    g = np.minimum(g, y - low); g = np.minimum(g, np.maximum(neck(P, .006), .37 - y)); rim = .0018 * np.exp(-((g - .010) / .006) ** 2)
    return smax(sh - rim, -g, .004) * .7, g
def split(v, t, n, l, g, at):
    """Cuts a mesh along the line where g is `at`, so that the hem has a clean edge: gives (above, below)."""
    out = []
    for sign in (1, -1):
        h = (g - at) * sign; keep = h >= 0; V2, N2, L2 = list(v), list(n), list(l); cut = {}; T = []
        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in cut: w = h[a] / (h[a] - h[b]); cut[k] = len(V2); V2.append(v[a] + (v[b] - v[a]) * w); N2.append(n[a] + (n[b] - n[a]) * w); L2.append(l[a] + (l[b] - l[a]) * w)
            return cut[k]
        for q in t.tolist():
            c = [k for k in q if keep[k]]
            if len(c) == 3: T.append(q)
            elif len(c) == 1: i = q.index(c[0]); a, b, d = q[i], q[(i + 1) % 3], q[(i + 2) % 3]; T.append([a, mid(a, b), mid(a, d)])
            elif len(c) == 2: i = next(k for k in range(3) if not keep[q[k]]); a, b, d = q[i], q[(i + 1) % 3], q[(i + 2) % 3]; x, y = mid(b, a), mid(d, a); T += [[x, b, d], [x, d, y]]
        T = np.array(T); used, inv = np.unique(T, return_inverse=True); out.append((np.array(V2)[used], inv.reshape(-1, 3), np.array(N2)[used], np.array(L2)[used]))
    return out
