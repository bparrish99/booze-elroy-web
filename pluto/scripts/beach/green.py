# The museum island's green: trees, shrubs, flowers, grasses, rocks, and a picture of its turf. Run by Blender (see README.md here): blender -b --factory-startup --python-exit-code 1 --python green.py -- <work folder>
# Leaves green.bin (the shapes, as src/beachgreen.js reads them), turf-c.png and turf-n.png (2 m, joining itself; blue of turf-n its shade). Deterministic.
# Everything stands on y 0, y up, in meters. A tree is a trunk with its limbs, and a list of places where the sprays of leaves go; the sprays are shapes of their own, in three finenesses.
import bpy, bmesh, sys, os, json, struct, numpy as np
OUT = sys.argv[sys.argv.index("--") + 1:][0]; f32 = np.float32; pi = np.pi
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def unit(v): v = np.asarray(v, float); return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
class Mesh:
    def __init__(s): s.V, s.N, s.C, s.T = [], [], [], []
    def add(s, V, N, C, T): o = len(s.V); s.V += [list(v) for v in V]; s.N += [list(v) for v in N]; s.C += [list(v) for v in C]; s.T += [[a + o for a in t] for t in T]
def tube(m, P, rad, sides, col, flex=0.):
    P = np.array(P, float); n = len(P); d = unit(np.gradient(P, axis=0)); ref = np.array([.31, .2, .93]); a = unit(np.cross(d, np.where(np.abs(d @ ref)[:, None] < .9, ref[None], [[1., 0, 0]]))); b = np.cross(d, a); V, N, C, T = [], [], [], []
    for i in range(n):
        for k in range(sides): u = 2 * pi * k / sides; r = a[i] * np.cos(u) + b[i] * np.sin(u); V.append(P[i] + r * rad[i]); N.append(r); C.append([*(np.array(col) * (.8 + .4 * ((k * 7 + i * 3) % 5) / 4)), flex if np.isscalar(flex) else flex[i]])
    for i in range(n - 1):
        for k in range(sides): p, q = i * sides + k, i * sides + (k + 1) % sides; T += [[p, q, p + sides], [q, q + sides, p + sides]]
    m.add(V, N, C, T)
def leaf(m, p, d, up, L, W, col, puff, flex, fold=.25, droop=.25, far=False):
    """a leaf from p along d; its two halves folded a little up from its rib; puff: which way the bush bulges there, to light it as a mass"""
    d = unit(d); w = unit(np.cross(d, up)); n = unit(np.cross(w, d)); n = n if n @ up > 0 else -n; q = p + d * L * .45; tip = p + d * L * .96 - np.array([0, droop * L, 0]); nn = unit(n * .55 + puff * .75); c = np.array(col)
    if far: m.add([p, q + w * W, tip, q - w * W], [nn] * 4, [[*c * .85, flex * .6], [*c, flex], [*c * 1.1, flex], [*c, flex]], [[0, 1, 2], [0, 2, 3]]); return
    e = n * fold * W; m.add([p, q + w * W + e, tip, q - w * W + e, q], [nn, unit(nn + w * .35), nn, unit(nn - w * .35), nn], [[*c * .7, flex * .5], [*c, flex], [*c * 1.12, flex], [*c, flex], [*c * .84, flex]], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]])
def flower(m, p, d, R, col, eye, flex, n=5, open_=.55):
    d = unit(d); a = unit(np.cross(d, [.3, .9, .2])); b = np.cross(d, a)
    for k in range(n):
        u = 2 * pi * k / n + p[0] * 31; r = a * np.cos(u) + b * np.sin(u); t = -a * np.sin(u) + b * np.cos(u); g = unit(r * open_ + d * (1 - open_) * .8); tip = p + g * R; mid = p + g * R * .62 + d * R * .12; nn = unit(d + r * .2); m.add([p, mid + t * R * .40, tip, mid - t * R * .40], [nn] * 4, [[*eye, flex], [*col, flex], [*(np.array(col) * 1.1), flex], [*col, flex]], [[0, 1, 2], [0, 2, 3]])

G1, G2, G3 = np.array([.045, .115, .022]), np.array([.10, .20, .035]), np.array([.17, .24, .045])
def green(r, k=.5, a=G1, b=G2): t = np.clip(k + r.uniform(-.35, .35), 0, 1); c = a * (1 - t) + b * t; return c * r.uniform(.82, 1.18)
# ---- sprays: the end of a branch, about a meter, growing along +y (outward), bulging toward +y
def broad(seed, lod):  # (a sea almond's, a fig's: glossy leaves in whorls)
    r = np.random.RandomState(seed); m = Mesh(); nt = 9
    for i in range(nt):
        a = i * 2.39996; e = .25 + .75 * np.sqrt((i + .5) / nt); d = unit([np.cos(a) * e, .9 - .45 * e, np.sin(a) * e]); L = r.uniform(.42, .62); tip = d * L + np.array([0, .04, 0])
        if lod == 0: tube(m, [[0, 0, 0], d * L * .55 + [0, .03, 0], tip], [.012, .009, .005], 3, [.16, .115, .07], [0, .15, .3])
        k = [13, 5, 2][lod]; big = [1, 1.62, 2.7][lod]
        for j in range(k):
            q = np.random.RandomState(seed * 131 + i * 17 + j); b = j * 2.39996 + i; s = q.uniform(.35, 1.02) if lod < 2 else .8; out = unit(d * .55 + np.array([np.cos(b), q.uniform(-.25, .55), np.sin(b)])); p = tip * s; deep = sm(.15, .62, np.linalg.norm(p)); c = green(q, .25 + .6 * deep) * (.42 + .62 * deep); c = c * 1.0 if q.rand() > .045 else np.array([.30, .12, .035]) * .8
            leaf(m, p, out, np.array([0, 1., 0]) + out * .3, q.uniform(.15, .23) * big, q.uniform(.045, .062) * big, c, unit(p + [0, .12, 0]), .35 + .5 * deep, far=lod > 0)
    return m
def flame(seed, lod):  # (the flame tree's: feathery fronds in flat layers, red flowers standing on top of them)
    r = np.random.RandomState(seed); m = Mesh(); n = [11, 8, 5][lod]
    for i in range(n):
        a = i * 2.39996 + r.uniform(-.2, .2); L = r.uniform(.42, .66); d = unit([np.cos(a), r.uniform(-.05, .38), np.sin(a)]); side = unit(np.cross(d, [0, 1, 0])); base = d * r.uniform(.02, .12) + np.array([0, r.uniform(-.05, .14), 0]); c = green(r, .55, G1 * 1.1, G3) * r.uniform(.75, 1.05); pr = [9, 4, 1][lod]
        for j in range(pr):
            t = (j + .7) / pr; p = base + d * L * t - np.array([0, .16 * L * t * t, 0]); w = L * .34 * np.sin(pi * (.12 + .80 * t)) + .02
            if lod == 2: leaf(m, base, d, np.array([0, 1., 0]), L * 1.1, L * .30, c * .9, np.array([0, 1., 0]), .6, far=True); continue
            for sd in (-1, 1): leaf(m, p, side * sd + d * .5, np.array([0, 1., 0]), w, L * [.040, .085][lod - 0], c * (.72 + .4 * t), np.array([0, 1., 0]), .3 + .6 * t, far=True, droop=.12)
    for i in range([15, 8, 5][lod]):
        q = np.random.RandomState(seed * 57 + i); a = i * 2.39996 + 1; e = .50 * np.sqrt((i + .5) / [15, 8, 5][lod]); p = np.array([np.cos(a) * e, .17 + q.uniform(-.02, .10), np.sin(a) * e]); col = np.array([[.72, .055, .012], [.80, .11, .012], [.60, .025, .015]][q.randint(3)]) * q.uniform(.85, 1.1); R = q.uniform(.062, .088) * [1, 1.5, 2.3][lod]
        for k in range([3, 1, 1][lod]): flower(m, p + (0 if k == 0 else q.uniform(-.06, .06, 3)), [q.uniform(-.4, .4), 1, q.uniform(-.4, .4)], R, col, [.75, .30, .03], .7, [5, 4, 3][lod], .75)
    return m
# ---- shrubs, whole: a mound of stems and leaves with its flowers
def shrub(seed, lod, R, H, n, L, W, a, b, blooms=0, col=None, eye=None, size=.07, round_=False, loose=.12, bract=False):
    r = np.random.RandomState(seed); m = Mesh(); k = [1, .34, .10][lod]; big = [1, 1.62, 2.75][lod]; n *= 1.55; L *= 1.22; W *= 1.30; N = int(n * k)
    if lod == 0:
        for i in range(12): a_ = i * 2.4; e = r.uniform(.3, .8); tube(m, [[np.cos(a_) * .05, 0, np.sin(a_) * .05], [np.cos(a_) * R * e * .5, H * .4, np.sin(a_) * R * e * .5], [np.cos(a_) * R * e * .8, H * .75, np.sin(a_) * R * e * .8]], [.018, .012, .006], 3, [.15, .11, .07], [0, .1, .3])
    lump = [(r.uniform(0, 2 * pi), r.uniform(.2, 1), r.uniform(.12, .34)) for _ in range(6)]
    def shell(q, s):
        u = q.rand(); th = q.rand() * 2 * pi; y = u ** .85; e = np.sqrt(max(0, 1 - y ** 2.4)) ; d = np.array([np.cos(th) * e, y, np.sin(th) * e]); g = 1 + sum(h * np.exp(-((np.angle(np.exp(1j * (th - t0))) / .6) ** 2 + ((y - y0) / .35) ** 2)) for t0, y0, h in lump) - .12; return np.array([d[0] * R, max(.05, d[1] * H), d[2] * R]) * g * s, unit([d[0] / R, d[1] / H + .15, d[2] / R])
    for i in range(N):
        q = np.random.RandomState(seed * 911 + i); s = 1 - loose * 2.6 * q.rand() ** 1.7; p, o = shell(q, s); deep = sm(1 - loose * 2.6, 1.0, s) * (.45 + .55 * sm(0, .5, p[1] / H)); d = unit(o * .5 + q.uniform(-1, 1, 3) * .75 + [0, .1, 0]); c = green(q, .2 + .6 * deep, a, b) * (.30 + .78 * deep)
        leaf(m, p, d, o + [0, .5, 0], L * q.uniform(.75, 1.25) * big, W * q.uniform(.85, 1.15) * big, c, o, .25 + .55 * p[1] / H, fold=.1 if round_ else .28, far=lod > 0 or bract)
    for i in range(int(blooms * [1, .55, .28][lod])):
        q = np.random.RandomState(seed * 733 + i); p, o = shell(q, q.uniform(.98, 1.05)); c = np.array(col[q.randint(len(col))]) * q.uniform(.85, 1.12); flower(m, p, o + q.uniform(-.35, .35, 3), size * q.uniform(.8, 1.2) * [1, 1.35, 1.9][lod], c, eye, .5, [5, 4, 3][lod] if not bract else 3, .8)
    return m
# ---- long leaves from one foot: grass, dune oats, agaves, birds of paradise, ferns
def blades(seed, lod, n, H, W, spread, bend, a, b, segs=4, tipc=None, base=.05, heads=0, headc=None, bloom=None):
    r = np.random.RandomState(seed); m = Mesh(); N = max(3, int(n * [1, .45, .2][lod])); wide = [1, 1.6, 2.7][lod]; segs = [segs, max(2, segs // 2), 1][lod]
    for i in range(N):
        q = np.random.RandomState(seed * 577 + i); th = i * 2.39996 + q.uniform(-.3, .3); out = np.array([np.cos(th), 0, np.sin(th)]); e = spread * np.sqrt((i + .5) / N) * q.uniform(.8, 1.2); L = H * q.uniform(.65, 1.1); d = unit(out * np.sin(e) + np.array([0, np.cos(e), 0])); p = out * base * q.rand(); side = unit(np.cross([0, 1, 0], out)); c0 = green(q, .4, a, b); V, N_, C, T = [], [], [], []
        for k in range(segs + 1):
            s = k / segs
            if k: d = unit(d + (out * .5 - np.array([0, 1, 0])) * bend * s * (2.2 / segs) * q.uniform(.7, 1.3)); p = p + d * L / segs
            w = W * wide * (np.sin(pi * min(1, .22 + .78 * s)) ** .7 if W > .02 else (1 - s ** 1.6)) ; nn = unit(np.cross(side, d)); nn = nn if nn[1] > 0 else -nn; nn = unit(nn * .5 + np.array([0, .8, 0]) + out * .15); c = c0 * (.38 + .72 * s); c = c if tipc is None else c * (1 - sm(.8, 1, s)) + np.array(tipc) * sm(.8, 1, s)
            for sd in ((-1, 1) if k < segs else (0,)): V.append(p + side * w * sd); N_.append(nn); C.append([*c, s * s])
        for k in range(segs): T += [[2 * k, 2 * k + 1, 2 * k + 2]] + ([[2 * k + 1, 2 * k + 3, 2 * k + 2]] if k < segs - 1 else [])
        m.add(V, N_, C, T)
    for i in range(int(heads * [1, .6, .35][lod])):
        q = np.random.RandomState(seed * 379 + i); th = i * 2.39996 + 1; out = np.array([np.cos(th), 0, np.sin(th)]); h = H * q.uniform(1.0, 1.35); top = out * h * .28 + np.array([0, h, 0]); P = [out * .02, out * h * .10 + np.array([0, h * .55, 0]), top]
        if bloom: tube(m, P, [.012, .010, .008], 3, G1 * 1.4, [0, .2, .5]); w = np.cross([0, 1, 0], out); leaf(m, top, out * 1 + np.array([0, .25, 0]), np.array([0, 1., 0]), .24, .022 * wide, np.array([.10, .16, .06]), out, .6, far=True, droop=0); [leaf(m, top + out * .05 * j, out * (.25 + .2 * j) + np.array([0, 1, 0]), out, .20, .030 * wide, bloom[j % len(bloom)], out, .7, far=True, droop=0) for j in range([4, 3, 2][lod])]
        else:
            tube(m, P, [.0035 * wide] * 3, 3, headc, [0, .4, .9])
            for j in range([7, 4, 2][lod]): leaf(m, top - np.array([0, .045 * j, 0]) - out * .012 * j, out * q.uniform(.1, .6) + np.array([q.uniform(-.4, .4), .5, q.uniform(-.4, .4)]), np.array([0, 1., 0]), .055 * wide, .012 * wide, np.array(headc) * q.uniform(.9, 1.25), np.array([0, 1., 0]), .95, far=True)
    return m
def vine(seed, lod):  # (beach morning glory: runners over the sand, round leaves, a few violet trumpets)
    r = np.random.RandomState(seed); m = Mesh()
    for i in range(7):
        a = i * 2 * pi / 7 + r.uniform(-.3, .3); P = [np.array([0, .02, 0])]; q = np.random.RandomState(seed * 91 + i)
        for k in range(9): a += q.uniform(-.35, .35); P.append(P[-1] + np.array([np.cos(a) * .15, 0, np.sin(a) * .15]))
        if lod == 0: tube(m, P, [.006] * 10, 3, [.16, .10, .05])
        for k in range(1, 10, [1, 1, 2][lod]):
            for sd in (-1, 1): b = a + sd * q.uniform(.7, 1.5); leaf(m, P[k] + np.array([0, .015, 0]), [np.cos(b), q.uniform(.35, .9), np.sin(b)], np.array([0, 1., 0]), q.uniform(.075, .11) * [1, 1.25, 1.9][lod], q.uniform(.034, .046) * [1, 1.25, 1.9][lod], green(q, .6), np.array([0, 1., 0]), .15, fold=.3, far=lod > 0)
            if q.rand() < .13: flower(m, P[k] + np.array([0, .06, 0]), [q.uniform(-.4, .4), 1, q.uniform(-.4, .4)], .055 * [1, 1.2, 1.8][lod], [.46, .13, .50], [.70, .55, .65], .2, 5)
    return m
# ---- trees: a trunk, limbs that fork, and where the sprays go: the outside of a crown made of a few great lumps
def tree(seed, H, crown, flat, trunk, nspray, lean=.1):
    r = np.random.RandomState(seed); lods = [Mesh(), Mesh(), Mesh()]; bark = np.array([.27, .225, .175]) * r.uniform(.85, 1.1); fork = np.array([r.uniform(-lean, lean) * H, H * trunk, r.uniform(-lean, lean) * H]); P = [np.zeros(3), fork * [.25, .35, .25], fork * [.7, .7, .7], fork]; rad = H * .034; mid = np.array([fork[0], H * (trunk + (1 - trunk) * .46), fork[2]]); half = H * (1 - trunk) * .54
    for l, m in enumerate(lods): tube(m, P, [rad * 1.65, rad * 1.05, rad * .92, rad * .85], [9, 6, 4][l], bark)
    limbs = []; nl = 7
    for i in range(nl):
        a = i * 2.39996 + r.uniform(-.3, .3); e = .35 + .6 * np.sqrt((i + .5) / nl); end = mid + np.array([np.cos(a) * crown * e * .74, half * ((1 - e) * .9 + .05), np.sin(a) * crown * e * .74]); c = (fork + end) / 2 + np.array([np.cos(a) * crown * .12, -half * .12, np.sin(a) * crown * .12]); ts = np.linspace(0, 1, 7)[:, None]; Q = fork * (1 - ts) ** 2 + 2 * c * ts * (1 - ts) + end * ts ** 2 + np.array([r.uniform(-.05, .05, 3) * (0 < t < 1) for t in ts[:, 0]]); limbs.append(Q)
        for l in range(2): tube(lods[l], Q if l == 0 else Q[::3], np.linspace(rad * .58, rad * .14, 7)[::1 if l == 0 else 3], [6, 4][l], bark)
    pts = np.concatenate(limbs); S = []; lumps = [unit(r.normal(size=3) * [1, .6, 1] + [0, .25, 0]) for _ in range(9)]
    for i in range(nspray):
        y = 1 - (i + .5) / nspray * (1.32 if not flat else 1.10); a = i * 2.39996; e = np.sqrt(max(0, 1 - y * y)); d = np.array([np.cos(a) * e, y, np.sin(a) * e]); g = .80 + .26 * max(np.exp(-((1 - d @ k) / .16)) for k in lumps); p = mid + d * [crown, half * (.62 if flat else 1.), crown] * g * r.uniform(.90, 1.02); o = unit(d * [1, 1.3 if not flat else 2.6, 1] + [0, .35 if not flat else 1.2, 0]); near = pts[np.argmin(np.linalg.norm(pts - (p * .75 + mid * .25), axis=1))]; tube(lods[0], [near, (near + p) / 2 + [0, .08, 0], p], [rad * .16, rad * .11, rad * .06], 3, bark); inner = sm(.72, 1.02, g) * .35 + .65 * sm(-.45, .75, y); S.append([*p, *o, r.uniform(0, 6.28), r.uniform(.85, 1.2), .52 + .52 * inner])
    return lods, S
# ---- rocks: worn, half buried, each a broken lump, its corners knocked off
def rock(seed, lod):
    r = np.random.RandomState(seed); me = bpy.data.meshes.new("r"); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=[5, 4, 2][lod], radius=1); cuts = [(unit(np.random.RandomState(seed * 41 + i).normal(size=3)), np.random.RandomState(seed * 43 + i).uniform(.58, .92)) for i in range(16)]; V = []
    for v in bm.verts:
        p = np.array(v.co); s = 0
        for n, d in cuts: h = p @ n - d; p = p - n * max(0, h) * .93
        for k, (f, a) in enumerate(((1.3, .10), (2.9, .05), (6.5, .022), (14, .010))): p = p * (1 + a * np.sin(p @ [f, f * .6, -f * .8] + seed + k) * np.cos(p @ [-f * .7, f, f * .5] + k * 2.1))
        v.co = p * [1.0, .66, .82]
    bm.normal_update(); idx = {v: i for i, v in enumerate(bm.verts)}; m = Mesh(); V = [list(v.co) for v in bm.verts]; m.V = V; m.N = [list(v.normal) for v in bm.verts]; m.T = [[idx[v] for v in f.verts] for f in bm.faces]; m.C = [[*(np.array([.34, .30, .26]) * (.86 + .22 * np.sin(3 * v[0] + 5 * v[1] + seed))), 0] for v in V]; bm.free(); return m

PARTS = {}; TREES = {}
for k in range(3):
    for l in range(3): PARTS[f"broad{k}-{l}"] = broad(11 + k * 7, l); PARTS[f"flame{k}-{l}"] = flame(51 + k * 7, l)
RED, PINK, GOLD, WHITE, MAG = [[.62, .015, .02], [.70, .03, .03]], [[.72, .16, .26], [.80, .28, .34]], [[.80, .42, .03], [.85, .52, .08]], [[.80, .78, .70]], [[.52, .02, .22], [.62, .035, .30], [.46, .02, .28]]
for l in range(3):
    PARTS[f"hibred-{l}"] = shrub(5, l, .85, 1.35, 520, .115, .036, G1, G2, 22, RED, [.35, .0, .02], .095); PARTS[f"hibpink-{l}"] = shrub(6, l, .95, 1.2, 540, .11, .036, G1, G2 * 1.1, 24, PINK, [.45, .02, .06], .095); PARTS[f"hibgold-{l}"] = shrub(7, l, .8, 1.05, 480, .105, .035, G1, G2, 20, GOLD, [.45, .03, .02], .09)
    PARTS[f"boug-{l}"] = shrub(8, l, 1.25, 1.25, 420, .085, .030, G1, G2, 360, MAG, [.60, .10, .32], .068, loose=.16, bract=True); PARTS[f"grape-{l}"] = shrub(9, l, 1.35, 1.5, 460, .17, .080, np.array([.065, .125, .035]), np.array([.17, .22, .07]), round_=True, loose=.15); PARTS[f"dark-{l}"] = shrub(10, l, 1.05, 1.1, 620, .095, .030, G1 * .85, G2 * .9)
    PARTS[f"turf-{l}"] = blades(21, l, 32, .17, .0056, .85, .5, np.array([.075, .155, .030]), np.array([.16, .25, .055]), 3, [.26, .27, .10], .10); PARTS[f"tall-{l}"] = blades(22, l, 54, .46, .0098, .75, .62, np.array([.085, .15, .035]), np.array([.20, .25, .07]), 4, [.36, .32, .14], .09, 7, [.40, .33, .17]); PARTS[f"oats-{l}"] = blades(23, l, 64, .85, .0100, .62, .70, np.array([.15, .19, .07]), np.array([.30, .30, .13]), 4, [.42, .36, .20], .10, 13, [.50, .40, .22])
    PARTS[f"agave-{l}"] = blades(24, l, 30, .62, .058, 1.25, -.16, np.array([.13, .20, .15]), np.array([.21, .29, .22]), 4, [.10, .06, .03], .06); PARTS[f"bird-{l}"] = blades(25, l, 26, 1.15, .062, .62, .22, G1 * 1.1, G2 * 1.05, 4, None, .10, 7, bloom=[np.array([.82, .30, .015]), np.array([.85, .38, .02]), np.array([.06, .07, .42]), np.array([.80, .27, .015])]); PARTS[f"vine-{l}"] = vine(26, l)
    for k in range(3): PARTS[f"rock{k}-{l}"] = rock(61 + k * 5, l)
for name, a in (("fig0", (71, 7.4, 3.9, False, .30, 96)), ("fig1", (72, 6.2, 3.3, False, .27, 78)), ("fig2", (73, 8.6, 4.2, False, .34, 112)), ("fire0", (81, 6.4, 4.7, True, .46, 84)), ("fire1", (82, 5.6, 4.0, True, .42, 68))):
    ls, S = tree(*a); TREES[name] = [[round(float(x), 3) for x in s] for s in S]
    for l in range(3): PARTS[f"{name}-{l}"] = ls[l]
B = bytearray(); H = []
for name, m in PARTS.items():
    V = np.array(m.V); N = np.array(m.N); C = np.array(m.C); T = np.array(m.T); assert len(V) < 65536 and np.isfinite(V).all() and np.isfinite(N).all(), name; s = float(np.abs(V).max()); H.append([name, len(V), len(T), round(s, 5)]); B += np.round(V / round(s, 5) * 32000).astype("<i2").tobytes(); B += np.round(np.clip(N, -1, 1) * 127).astype("i1").tobytes(); C = C.copy(); C[:, :3] = np.sqrt(np.clip(C[:, :3], 0, 1)); B += np.round(np.clip(C, 0, 1) * 255).astype("u1").tobytes(); B += b"\0" * (-len(B) % 2); B += T.astype("<u2").tobytes()
h = json.dumps({"parts": H, "trees": TREES}, separators=(",", ":")).encode(); h += b" " * (-len(h) % 2); open(os.path.join(OUT, "green.bin"), "wb").write(struct.pack("<I", len(h)) + h + bytes(B)); print("faces", {n: t for n, _, t, _ in H}); print("bytes", len(B))

# ---- the turf from straight above: real blades, clover and dry thatch over soil, laid out so it joins itself, and looked at by Blender (color, then slope and shade)
n, S = 1024, 2.0; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = "CYCLES"; pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "OPTIX"; pr.get_devices()
for q in pr.devices: q.use = q.type == "OPTIX"
sc.cycles.device = "GPU"; r = np.random.RandomState(3); N = 52000; x, y = r.rand(N) * S, r.rand(N) * S; th = r.rand(N) * 2 * pi; L = r.uniform(.045, .115, N); w = r.uniform(.0016, .0030, N); e = r.uniform(.25, 1.15, N); dry = r.rand(N); hh = np.cos(e) * L
def wave(x, y, sd): q = np.random.RandomState(sd); return sum(np.sin(2 * pi * (q.randint(-3, 4) * x + q.randint(-3, 4) * y) / S + q.rand() * 6.3) for _ in range(6)) / 2.6
patch = wave(x, y, 5); c = np.where((dry < .13 + .06 * patch)[:, None], np.array([[.33, .27, .12]]), np.array([[.070, .150, .026]]) * (1 - .5 * r.rand(N)[:, None]) + np.array([[.165, .245, .050]]) * .5 * r.rand(N)[:, None] * 2) * r.uniform(.75, 1.2, N)[:, None]
dx, dy = np.cos(th), np.sin(th); px, py = -dy * w, dx * w; o = np.sin(e) * L; V = np.stack([np.stack([x + px, y + py, 0 * x], -1), np.stack([x - px, y - py, 0 * x], -1), np.stack([x + dx * o * .55 - px * .8, y + dy * o * .55 - py * .8, hh * .72], -1), np.stack([x + dx * o * .55 + px * .8, y + dy * o * .55 + py * .8, hh * .72], -1), np.stack([x + dx * o, y + dy * o, hh * .9], -1)], 1)
F, P, K = [], [], [];
for ox in (-S, 0, S):
    for oy in (-S, 0, S): keep = (x + ox > -.13) & (x + ox < S + .13) & (y + oy > -.13) & (y + oy < S + .13); P.append(V[keep] + [ox, oy, 0]); K.append(c[keep])
P = np.concatenate(P); K = np.concatenate(K); M = len(P); ix = np.arange(M)[:, None] * 5; tri = np.concatenate([ix + [0, 1, 2], ix + [0, 2, 3], ix + [3, 2, 4]]); me = bpy.data.meshes.new("t"); me.from_pydata(P.reshape(-1, 3).tolist(), [], tri.tolist()); ca = me.color_attributes.new("c", "FLOAT_COLOR", "POINT"); ca.data.foreach_set("color", np.concatenate([np.repeat(K, 5, 0) * np.tile([.55, .55, .95, .95, 1.15], M)[:, None], np.ones((M * 5, 1))], 1).astype(f32).reshape(-1)); ob = bpy.data.objects.new("t", me); sc.collection.objects.link(ob)
bpy.ops.mesh.primitive_plane_add(size=S * 3, location=(S / 2, S / 2, -.002)); soil = bpy.context.object; cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = S; co = bpy.data.objects.new("c", cam); co.location = (S / 2, S / 2, 2); sc.collection.objects.link(co); sc.camera = co; sc.render.resolution_x = sc.render.resolution_y = n; sc.render.resolution_percentage = 100; sc.view_settings.view_transform = "Raw"; sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.image_settings.color_depth = "32"; sc.cycles.use_denoising = False
def look(kind, samples):
    for o_, soilish in ((ob, False), (soil, True)):
        mt = bpy.data.materials.new(kind); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear(); em = nt.nodes.new("ShaderNodeEmission"); mo = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(em.outputs[0], mo.inputs[0]); ge = nt.nodes.new("ShaderNodeNewGeometry")
        if kind == "color":
            if soilish: em.inputs[0].default_value = (.115, .080, .046, 1)
            else: at = nt.nodes.new("ShaderNodeVertexColor"); at.layer_name = "c"; nt.links.new(at.outputs[0], em.inputs[0])
        elif kind == "normal": ad = nt.nodes.new("ShaderNodeVectorMath"); ad.operation = "MULTIPLY_ADD"; ad.inputs[1].default_value = (.5, .5, .5); ad.inputs[2].default_value = (.5, .5, .5); nt.links.new(ge.outputs["Normal"], ad.inputs[0]); nt.links.new(ad.outputs[0], em.inputs[0])
        else: ao = nt.nodes.new("ShaderNodeAmbientOcclusion"); ao.inputs["Distance"].default_value = .10; ao.samples = 16; nt.links.new(ao.outputs["AO"], em.inputs[0])
        o_.data.materials.clear(); o_.data.materials.append(mt)
    sc.cycles.samples = samples; fp = os.path.join(OUT, "_" + kind + ".exr"); sc.render.filepath = fp; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(fp); im.colorspace_settings.name = "Non-Color"; a = np.empty(n * n * 4, f32); im.pixels.foreach_get(a); os.remove(fp); return a.reshape(n, n, 4)[..., :3]
col, nor, ao = look("color", 32), look("normal", 32), look("ao", 48)[..., 0]
def png(name, a, srgb): im = bpy.data.images.new(name, n, n, alpha=False, float_buffer=False); im.colorspace_settings.name = "sRGB" if srgb else "Non-Color"; p = np.ones((n, n, 4), f32); p[..., :3] = np.clip(a, 0, 1); im.pixels.foreach_set(p.reshape(-1)); im.filepath_raw = os.path.join(OUT, name); im.file_format = "PNG"; im.save()
C = np.clip(col * (.35 + .65 * ao[..., None]) , .002, .95); print("turf color", C.reshape(-1, 3).mean(0), "shade", ao.mean()); png("turf-c.png", np.where(C < .0031308, C * 12.92, 1.055 * C ** (1 / 2.4) - .055), True); nn = nor.copy(); nn[..., 2] = ao; png("turf-n.png", nn, False)
