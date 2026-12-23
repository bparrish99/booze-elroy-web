# The beach's palms: fronds, crowns and bark. Run by Blender (see README.md here): blender -b --factory-startup --python-exit-code 1 --python palm.py -- <work folder>
# Leaves palm.bin (the shapes, as src/beachpalm.js reads them), bark-c.png and bark-n.png (0.7 m round by 1.4 m up, joining itself). Deterministic.
# A frond lies along +x from its foot, one unit long; y is up. The game hangs them on its own joints and the wind moves those.
import bpy, bmesh, sys, os, json, struct, numpy as np
OUT = sys.argv[sys.argv.index("--") + 1:][0]; f32 = np.float32; pi = np.pi
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def unit(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
class Mesh:
    def __init__(s): s.V, s.N, s.C, s.T = [], [], [], []
    def add(s, V, N, C, T): o = len(s.V); s.V += [list(v) for v in V]; s.N += [list(v) for v in N]; s.C += [list(v) for v in C]; s.T += [[a + o for a in t] for t in T]
def tube(m, P, rad, sides, col, flex=0., cap=False, flat=1.):
    """a round thing along a path; col: a color, or one for each step"""
    P = np.array(P, float); n = len(P); d = unit(np.gradient(P, axis=0)); a = unit(np.cross(d, np.where(np.abs(d[:, 1:2]) < .9, [[0., 1, 0]], [[1., 0, 0]]))); b = np.cross(d, a); V, N, C = [], [], []
    for i in range(n):
        for k in range(sides): u = 2 * pi * k / sides; r = a[i] * np.cos(u) + b[i] * np.sin(u) * flat; V.append(P[i] + r * rad[i]); N.append(unit(r)); c = col[i] if np.ndim(col) == 2 else col; C.append([*c, flex if np.isscalar(flex) else flex[i]])
    T = []
    for i in range(n - 1):
        for k in range(sides): p, q = i * sides + k, i * sides + (k + 1) % sides; T += [[p, q, p + sides], [q, q + sides, p + sides]]
    if cap: T += [[(n - 1) * sides, (n - 1) * sides + k, (n - 1) * sides + k + 1] for k in range(1, sides - 1)]
    m.add(V, N, C, T)

# ---- a frond. lod 0: near; 1: a way off; 2: far. The leaflets hang by their own weight: each is grown a piece at a time, turning down as it goes
def frond(seed, droop, dead, lod):
    r = np.random.RandomState(seed); m = Mesh(); n = [48, 27, 13][lod]; seg = [4, 1, 1][lod]; wide = [1, 1.75, 3.1][lod]; twist = r.uniform(-.25, .25); bend = r.uniform(-.10, .10)
    def spine(t): return np.array([t * np.cos(droop * t * t), -np.sin(droop * t * t) * .9 - (.3 * t if dead else 0), bend * t * t])
    ns = [15, 7, 4][lod]; ts = np.linspace(0, .985, ns); cs = np.array([[.30, .32, .10], [.17, .25, .06]]) if not dead else np.array([[.30, .21, .11], [.34, .25, .13]]); tube(m, [spine(t) for t in ts], .0115 * (1 - ts) ** .8 + .0015, [4, 3, 3][lod], [cs[0] * (1 - t) + cs[1] * t for t in ts], ts * .25)
    for i in range(n):
        for sd in (-1, 1):
            q = np.random.RandomState(seed * 977 + int((i + .5) / n * 48) * 2 + (sd > 0)); t = .10 + .895 * ((i + .5 + q.uniform(-.25, .25) * (lod == 0)) / n) ** .92
            if dead and q.rand() < .18: continue
            f = unit(spine(min(1, t + .01)) - spine(t - .01)); side = unit(np.cross(f, [0, 1., 0])) * sd; up = unit(np.cross(side * sd, f)); roll = twist * t; side, up = side * np.cos(roll) + up * np.sin(roll) * sd, up * np.cos(roll) - side * np.sin(roll) * sd
            L = (.30 * sm(-.12, .30, t) * (1 - .72 * sm(.45, 1.02, t)) + .012) * q.uniform(.86, 1.12) * (.85 if dead else 1); fwd = np.radians(60 - 34 * t + q.uniform(-6, 6)); lift = (.38 - .28 * t + q.uniform(-.16, .16)) * (0 if dead else 1); d = unit(f * np.cos(fwd) + side * np.sin(fwd) + up * lift); g = (.55 + .5 * q.rand()) if not dead else 2.6; hw = (.0088 + .003 * q.rand()) * wide * (.62 + .38 * sm(1, .55, t)) * (.7 if dead else 1)
            p = spine(t) + side * .004; V, N, C, prof = [], [], [], [.55, 1, .92, .6, 0] if seg == 4 else [.9, 0]; tone = q.uniform(.80, 1.18); yel = q.rand() ** 3; dry = q.rand() < .16; roll2 = q.uniform(-.5, .5)
            for k in range(seg + 1):
                s = k / seg
                if k: d = unit(d + np.array([0, -g * (1.5 / seg) * s ** .8 * (.55 + .45 * np.linalg.norm(d[[0, 2]])), 0]) if seg > 1 else unit(d + np.array([0, -g * .42, 0]))); p = p + d * L / seg
                w = np.cross(d, up); w = unit(w) if np.linalg.norm(w) > .1 else unit(np.cross(d, side)); nn = unit(np.cross(w, d)); nn = nn if nn @ up > 0 else -nn; w = w * np.cos(roll2 * s) + nn * np.sin(roll2 * s); nn = unit(np.cross(w, d)); nn = nn if nn @ up > 0 else -nn; nn = unit(nn * .75 + up * .3 + np.array([0, .12, 0]))
                if dead: c = np.array([.36, .26, .14]) * tone * (.8 + .3 * s)
                else: c = np.array([.055, .135, .026]) * (1 - s * .55) + np.array([.12, .215, .035]) * s * .55; c = (c * (1 - .5 * yel) + np.array([.20, .24, .04]) * .5 * yel) * tone * (.72 + .28 * sm(0, .25, s)); c = c * (1 - .75 * dry * sm(.7, 1, s)) + np.array([.34, .24, .10]) * .75 * dry * sm(.7, 1, s)
                fl = .25 * t + (.75 * s) * (1.2 if not dead else .8)
                for e in ((-1, 1) if prof[k] else (0,)): V.append(p + w * hw * prof[k] * e); N.append(nn); C.append([*c, min(1, fl)])
            T = []
            for k in range(seg): T += [[2 * k, 2 * k + 1, 2 * k + 2]] + ([[2 * k + 1, 2 * k + 3, 2 * k + 2]] if prof[k + 1] else [])
            m.add(V, N, C, T)
    return m

# ---- a crown: the brown matting round the bud, the clasping feet of the fronds (live and long gone), nuts in their bunches on their stalks. In meters, y 0 the trunk's top
def crown(seed, lod):
    r = np.random.RandomState(seed); m = Mesh(); s8 = [10, 5][lod]; ys = np.linspace(-.55, .42, [9, 4][lod]); tube(m, [[0, y, 0] for y in ys], [.135 + .055 * np.exp(-((y + .02) / .26) ** 2) - .10 * sm(.15, .45, y) for y in ys], s8, [np.array([.20, .135, .07]) * r.uniform(.75, 1.15) for _ in ys], 0, True)
    for i in range([19, 8][lod]):  # (the feet: broad, clasping, curving out)
        a = i * 2.39996 + r.uniform(-.15, .15); h = -.42 + .62 * i / [19, 8][lod]; old = h < -.12; L = r.uniform(.13, .26) if old else r.uniform(.28, .4); e = r.uniform(.5, .9) if old else r.uniform(.75, 1.05); c, s = np.cos(a), np.sin(a); P = [[c * (.10 + L * k * np.cos(e)), h + L * k * np.sin(e) - (.05 * k * k), s * (.10 + L * k * np.cos(e))] for k in (0, .35, .7, 1)]; w = r.uniform(.055, .075)
        tube(m, P if lod == 0 else P[::3], [w * 1.25, w, w * .7, w * .5] if lod == 0 else [w * 1.2, w * .5], [6, 3][lod], np.array([.27, .20, .12] if old else [.27, .27, .10]) * r.uniform(.75, 1.15), 0, True, .55)
    if lod == 0:  # (loose fibers of the matting)
        for i in range(26): a = r.uniform(0, 2 * pi); h = r.uniform(-.3, .25); c, s = np.cos(a), np.sin(a); L = r.uniform(.12, .3); tube(m, [[c * .15, h, s * .15], [c * (.17 + L * .3), h - L * .4, s * (.17 + L * .3)], [c * (.17 + L * .35), h - L, s * (.17 + L * .35)]], [.004, .003, .001], 3, [.25, .17, .09], .4)
    bunch = r.randint(2, 4); a0 = r.uniform(0, 6)
    for b in range(bunch):
        a = a0 + b * 2 * pi / bunch + r.uniform(-.4, .4); c, s = np.cos(a), np.sin(a); E = np.array([c * .33, -.34, s * .33]); tube(m, [[c * .12, .02, s * .12], [c * .27, -.04, s * .27], E], [.022, .017, .011], [5, 3][lod], [.36, .27, .10])
        for k in range(r.randint(3, 6)):
            u = r.uniform(0, 2 * pi); q = E + np.array([np.cos(u) * .11, r.uniform(-.15, .06), np.sin(u) * .11]); R = r.uniform(.088, .112); col = np.array([[.20, .23, .055], [.31, .25, .06], [.22, .14, .065]][r.randint(0, 3)]) * r.uniform(.85, 1.15); nu, nv = [(9, 7), (5, 4)][lod]; V, N, C = [], [], []; ax = unit(np.array([r.uniform(-.4, .4), -1, r.uniform(-.4, .4)])); bx = unit(np.cross(ax, [1, 0, 0.])); cx = np.cross(ax, bx)
            for j in range(nv + 1):
                for i in range(nu): th = pi * j / nv; ph = 2 * pi * i / nu; rr = R * (1 + .05 * np.cos(3 * ph)) * np.sin(th); n = bx * np.cos(ph) * np.sin(th) + cx * np.sin(ph) * np.sin(th) + ax * np.cos(th); V.append(q + bx * np.cos(ph) * rr + cx * np.sin(ph) * rr + ax * R * 1.22 * (np.cos(th) + .10 * np.cos(th) ** 3)); N.append(unit(n)); C.append([*(col * (.62 if j == 0 else 1)), 0])
            m.add(V, N, C, [t for j in range(nv) for i in range(nu) for t in ([j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + i], [j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i])])
    return m

PARTS = {}
for k, dr in enumerate((.42, .60, .78, .98)):
    for l in range(3): PARTS[f"frond{k}-{l}"] = frond(31 + k * 7, dr, False, l)
for k in range(2):
    for l in range(3): PARTS[f"dead{k}-{l}"] = frond(91 + k * 7, 1.75 + .25 * k, True, l)
for k in range(3):
    for l in range(2): PARTS[f"crown{k}-{l}"] = crown(141 + k * 7, l)

# ---- the shade in a crown (Cycles, each corner's share of sky), so it's dark in among the feet and nuts
def gpu():
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "OPTIX"; pr.get_devices()
    for d in pr.devices: d.use = d.type == "OPTIX"
    sc.cycles.device = "GPU"; return sc
bpy.ops.wm.read_factory_settings(use_empty=True); sc = gpu(); sc.cycles.samples = 128; w = bpy.data.worlds.new("w"); sc.world = w; w.light_settings.distance = .5; sc.render.bake.target = "VERTEX_COLORS"
for name, m in PARTS.items():
    if not name.startswith("crown"): continue
    me = bpy.data.meshes.new(name); me.from_pydata([(v[0], -v[2], v[1]) for v in m.V], [], m.T); me.validate(); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.shade_smooth(); c = me.color_attributes.new("ao", "FLOAT_COLOR", "POINT"); me.color_attributes.active_color = c; o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type="AO"); a = np.empty(len(me.vertices) * 4, f32); me.color_attributes["ao"].data.foreach_get("color", a); a = a.reshape(-1, 4)[:, 0]; assert len(a) == len(m.V)
    for i, c in enumerate(m.C): k = .30 + .75 * float(np.clip(a[i], 0, 1)); m.C[i] = [c[0] * k, c[1] * k, c[2] * k, c[3]]
    bpy.data.objects.remove(o)
B = bytearray(); H = []
for name, m in PARTS.items():
    V = np.array(m.V); N = np.array(m.N); C = np.array(m.C); T = np.array(m.T); assert np.abs(V).max() < 1.3 and len(V) < 65536, (name, np.abs(V).max()); H.append([name, len(V), len(T)]); B += np.round(V * 25000).astype("<i2").tobytes(); B += np.round(np.clip(N, -1, 1) * 127).astype("i1").tobytes(); C = C.copy(); C[:, :3] = np.sqrt(np.clip(C[:, :3], 0, 1)); B += np.round(np.clip(C, 0, 1) * 255).astype("u1").tobytes(); B += b"\0" * (-len(B) % 2); B += T.astype("<u2").tobytes()
h = json.dumps(H, separators=(",", ":")).encode(); h += b" " * (-len(h) % 2); open(os.path.join(OUT, "palm.bin"), "wb").write(struct.pack("<I", len(h)) + h + bytes(B)); print("faces", {n: t for n, _, t in H}); print("palm bytes", len(B))

# ---- the bark: rings where fronds have been, uneven, each a shallow lip; between them the trunk's long cracks; pale lichen
W, HH, TW, TH = 512, 1024, .7, 1.4; U, Vv = np.meshgrid(((np.arange(W) + .5) / W).astype(f32), ((np.arange(HH) + .5) / HH).astype(f32)); PX = TW / W
def pn(u, v, pu, pv, seed):
    r = np.random.RandomState(seed); a = r.rand(pv, pu) * 2 * pi; gx, gy = np.cos(a), np.sin(a); x, y = u * pu, v * pv; i, j = np.floor(x).astype(int), np.floor(y).astype(int); f, g = x - i, y - j; q = lambda di, dj: gx[(j + dj) % pv, (i + di) % pu] * (f - di) + gy[(j + dj) % pv, (i + di) % pu] * (g - dj); s, t = f ** 3 * (f * (f * 6 - 15) + 10), g ** 3 * (g * (g * 6 - 15) + 10); p = q(0, 0) * (1 - s) + q(1, 0) * s; z = q(0, 1) * (1 - s) + q(1, 1) * s; return (p * (1 - t) + z * t) * 1.5
fbm = lambda u, v, pu, pv, o, sd: sum(.5 ** k * pn(u, v, pu * 2 ** k, pv * 2 ** k, sd + k) for k in range(o))
r = np.random.RandomState(7); n = 19; g = r.uniform(.6, 1.45, n); lo = np.concatenate([[0], np.cumsum(g)]) / g.sum(); y = (Vv + .010 * pn(U, Vv, 2, 5, 3) + .004 * pn(U, Vv, 9, 24, 4)) % 1; k = np.clip(np.searchsorted(lo, y, side="right") - 1, 0, n - 1); a = (y - lo[k]) * TH; b = (lo[k + 1] - y) * TH; s = np.minimum(a, b); amp = r.uniform(.5, 1.2, n)[k]
H_ = .0065 * amp * np.exp(-a / .011) - .0060 * amp * np.exp(-(b / .0055) ** 2) + .0022 * np.sin(np.clip(a / (a + b), 0, 1) * pi)
cr = np.abs(pn(U + .02 * pn(U, Vv, 8, 20, 20), Vv, 26, 9, 21)); crack = np.exp(-(cr / .055) ** 2) * sm(-.25, .35, pn(U, Vv, 6, 18, 22)) * sm(.004, .016, s); H_ -= .0060 * crack; H_ += .0016 * fbm(U, Vv, 40, 26, 3, 30) + .0011 * pn(U, Vv, 90, 18, 34) + .0030 * fbm(U, Vv, 4, 7, 2, 36)
png_n = 1.25; gx = (np.roll(H_, -1, 1) - np.roll(H_, 1, 1)) / (2 * PX) * png_n; gy = (np.roll(H_, -1, 0) - np.roll(H_, 1, 0)) / (2 * PX) * png_n; nn = np.stack([-gx, -gy, np.ones_like(gx)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
def png(name, a, srgb): im = bpy.data.images.new(name, a.shape[1], a.shape[0], alpha=False, float_buffer=False); im.colorspace_settings.name = "sRGB" if srgb else "Non-Color"; p = np.ones((*a.shape[:2], 4), f32); p[..., :3] = a; im.pixels.foreach_set(p.reshape(-1)); im.filepath_raw = os.path.join(OUT, name); im.file_format = "PNG"; im.save()
png("bark-n.png", nn * .5 + .5, False)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = gpu(); sc.cycles.samples = 48; w = bpy.data.worlds.new("w"); sc.world = w; w.light_settings.distance = .05; m_ = 32; h = np.pad(H_ * 1.6, m_, "wrap"); nr, nc = h.shape; X, Y = np.meshgrid((np.arange(nc) - m_) * PX, (np.arange(nr) - m_) * PX); P = np.stack([X, Y, h], -1).astype(f32); idx = np.arange(nr * nc, dtype=np.int32).reshape(nr, nc); Q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
me = bpy.data.meshes.new("bark"); me.vertices.add(nr * nc); me.vertices.foreach_set("co", P.reshape(-1)); me.loops.add(Q.size); me.loops.foreach_set("vertex_index", Q.reshape(-1)); me.polygons.add(len(Q)); me.polygons.foreach_set("loop_start", np.arange(0, Q.size, 4, dtype=np.int32)); uv = me.uv_layers.new(name="uv"); uv.data.foreach_set("uv", np.stack([(X + PX / 2) / TW, (Y + PX / 2) / TH], -1).astype(f32).reshape(-1, 2)[Q.reshape(-1)].reshape(-1)); me.update(calc_edges=True); me.shade_smooth(); o = bpy.data.objects.new("bark", me); sc.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
im = bpy.data.images.new("ao", W, HH, float_buffer=True); im.colorspace_settings.name = "Non-Color"; mt = bpy.data.materials.new("m"); mt.use_nodes = True; t = mt.node_tree.nodes.new("ShaderNodeTexImage"); t.image = im; mt.node_tree.nodes.active = t; me.materials.append(mt); sc.render.bake.margin = 0; bpy.ops.object.bake(type="AO"); ao = np.empty(W * HH * 4, f32); im.pixels.foreach_get(ao); ao = np.clip(ao.reshape(HH, W, 4)[..., 0], 0, 1); print("shade", ao.min(), ao.mean())
C = np.array([.335, .285, .225]) * (1 + .20 * fbm(U, Vv, 5, 8, 4, 50) + .10 * fbm(U, Vv, 60, 20, 2, 54) + .16 * (r.rand(n)[k] - .5))[..., None]; li = sm(.18, .55, fbm(U, Vv, 5, 9, 4, 60)); C = C * (1 - .45 * li[..., None]) + np.array([.47, .45, .39]) * .45 * li[..., None]; C *= (1 - .45 * crack - .28 * np.exp(-(b / .006) ** 2))[..., None]; C *= (.30 + .70 * sm(.15, .95, ao))[..., None]; C = np.clip(C, .004, .95); print("color", C.reshape(-1, 3).mean(0)); png("bark-c.png", np.where(C < .0031308, C * 12.92, 1.055 * C ** (1 / 2.4) - .055), True)
