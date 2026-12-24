# The beach's cliff, built to fit the beach as it is laid out (layout.json: the old cliff's own shape, out of the running game: README.md here), in the rock of rock.py.
# Run by Blender: blender -b --factory-startup --python-exit-code 1 --python cliff.py -- <work folder> [faces in all, 170000]
# The old cliff's big bends, its foot and its brink stay where they were (walking, the turf, the lighthouse's yard, the steps, the cove all meet it there); between them the
# rock is new: real ledges with undersides, clefts, slabs. By the big fall a groove, a shelf of blocks, and a hollow behind the lower fall. Loose blocks for the foot of it.
# Leaves cliff.glb (chunks of the wall, named wall*, the shelf, block0-5) and cliff-shape.bin (where the rock's face is by the fall, for plants and water; how far out its foot
# comes, for walking), cliff.json (what the game needs to know). In the game: src/beachcliff.js. Here x is the beach's x, y is minus the beach's z, z is height.
import bpy, sys, os, json, struct, numpy as np
from mathutils import kdtree
A = sys.argv[sys.argv.index("--") + 1:]; OUT = A[0]; FACES = int(A[1]) if len(A) > 1 else 170000; SEA = -1.0; TW, TH = 64.0, 32.0; f32 = np.float32
D = json.load(open(os.path.join(OUT, "layout.json"))); LN = np.array(D["line"]); NR = D["NR"]; P0 = np.array(D["pos"]).reshape(len(LN), NR, 3); LS = LN[:, 2]; H = np.load(os.path.join(OUT, "rock-h.npy")).astype(np.float64); FS = D["fall"]["s"]
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def n1(x, seed): r = np.random.RandomState(seed).rand(4096) * 2 - 1; i = np.floor(x).astype(int); f = x - i; f = f * f * (3 - 2 * f); return r[i % 4096] * (1 - f) + r[(i + 1) % 4096] * f
def n2(x, y, seed): r = np.random.RandomState(seed).rand(256, 256) * 2 - 1; i, j = np.floor(x).astype(int), np.floor(y).astype(int); f, g = x - i, y - j; f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g); return (r[i % 256, j % 256] * (1 - f) + r[(i + 1) % 256, j % 256] * f) * (1 - g) + (r[i % 256, (j + 1) % 256] * (1 - f) + r[(i + 1) % 256, (j + 1) % 256] * f) * g
def gauss(a, sg, ax):
    k = int(sg * 3 + 1); w = np.exp(-.5 * (np.arange(-k, k + 1) / sg) ** 2); w /= w.sum(); pad = [(0, 0)] * a.ndim; pad[ax] = (k, k); b = np.pad(a, pad, "edge"); return np.apply_along_axis(lambda v: np.convolve(v, w, "valid"), ax, b)
wander = lambda s: 1.5 * np.sin(s * .021 + 1) + .8 * np.sin(s * .047 + 2.2)  # (the beds rise and dip along the cliff; the same in src/beachcliff.js)
def tile(h, s, y):
    x, z = (s / TW % 1) * h.shape[1] - .5, ((y + wander(s)) / TH % 1) * h.shape[0] - .5; i, j = np.floor(x).astype(int), np.floor(z).astype(int); f, g = x - i, z - j; a, b = h.shape; return (h[j % a, i % b] * (1 - f) + h[j % a, (i + 1) % b] * f) * (1 - g) + (h[(j + 1) % a, i % b] * (1 - f) + h[(j + 1) % a, (i + 1) % b] * f) * g
Hb = gauss(np.pad(H, 12, "wrap"), 1.4, 0); Hb = gauss(Hb, 1.4, 1)[12:-12, 12:-12]

# ---- the old face as distances out from the cliff's line, its small ledges smoothed away
nx, nz = LN[:, 3], LN[:, 4]; dx, dz = P0[..., 0] - LN[:, None, 0], P0[..., 2] - LN[:, None, 1]; d0 = dx * nx[:, None] + dz * nz[:, None]; t0 = -dx * nz[:, None] + dz * nx[:, None]; y0 = P0[..., 1]; db = gauss(gauss(d0, 3.2, 0), 4.0, 1); foot, top = LN[:, 7], y0[:, -1]
TOPF = P0[np.argmin(abs(LS - FS)), -1, 1]; YS = SEA + (TOPF - SEA) * .43; print("fall top", TOPF, "shelf", YS)
def lerp1(a, s): return np.interp(s, LS, a)
def build(sa, sb, ds, dy):
    """a stretch of the wall as a fine grid: positions, the smooth normal under its detail, s and y of each spot"""
    s = np.linspace(sa, sb, int(round((sb - sa) / ds)) + 1); nr = int(round(40 / dy)); k = np.linspace(0, 1, nr); i = np.clip(np.searchsorted(LS, s, side="right") - 1, 0, len(LS) - 2); f = ((s - LS[i]) / (LS[i + 1] - LS[i]))[:, None]; row = k * (NR - 1); j = np.clip(np.floor(row).astype(int), 0, NR - 2); g = (row - j)[None]
    def at(a): b = a[i] * (1 - f) + a[i + 1] * f; return b[:, j] * (1 - g) + b[:, j + 1] * g
    y, dold, dbase, tj = at(y0), at(d0), at(db), at(t0); Y = y; S = np.broadcast_to(s[:, None], y.shape); tp = y[:, -1:]; ft = lerp1(foot, s)[:, None]; rc = lerp1(np.minimum(LN[:, 5], 50), s)[:, None]; u = S - FS
    end = sm(sa, sa + 5, S) * sm(sb, sb - 5, S) if True else 1; brink = sm(tp - .25, tp - 1.7, Y); w = end * brink
    # by the fall: the groove above the shelf, the hollow under it, the rock swelling out a little to either side
    gv = np.exp(-(np.abs(u) / 2.3) ** 4) * sm(YS - .5, YS + .6, Y); ho = sm(6.4 + .8 * n1(Y * .6, 3), 4.6, np.abs(u)) * sm(YS - .2, YS - 1.1 + .4 * n1(S * .7, 4), Y); bay = -1.15 * gv - 3.4 * ho; under = 1 - .75 * np.clip(gv + ho, 0, 1)
    h = tile(Hb, S, Y); amp = 1.18 * under * (1 - .15 * sm(ft + 1.6, ft + .2, Y)); smooth_d = dold * (1 - w) + (dbase + bay) * w; d = smooth_d + w * amp * h; d = np.maximum(d, -np.maximum(rc, .4) - .6 * w); d = np.maximum(d, dold - .3 - 5 * sm(tp - 3.5, tp - 6.5, Y)); lx, lz, ax, az = (lerp1(LN[:, q], s)[:, None] for q in (0, 1, 3, 4)); al = np.hypot(ax, az); ax, az = ax / al, az / al; back = -.05 * (1 - end)
    pos = lambda q: np.stack([lx + ax * q - az * tj, -(lz + az * q + ax * tj), Y], -1); P, B = pos(d + back), pos(gauss(gauss(smooth_d, 6, 0), 5, 1)); e1, e2 = np.gradient(B, axis=0), np.gradient(B, axis=1); N = np.cross(e1, e2); N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9; N *= np.sign((N[..., 0] * ax - N[..., 1] * az).mean()); return P, N, S, Y, d
def mesh_of(P, name, drop=None):
    n, m = P.shape[:2]; me = bpy.data.meshes.new(name); ix = np.arange(n * m, dtype=np.int32).reshape(n, m); Q = np.stack([ix[:-1, :-1], ix[1:, :-1], ix[1:, 1:], ix[:-1, 1:]], -1).reshape(-1, 4); Q = Q if drop is None else Q[~drop[Q].all(1)]; me.vertices.add(n * m); me.vertices.foreach_set("co", P.reshape(-1).astype(f32)); me.loops.add(Q.size); me.loops.foreach_set("vertex_index", Q.reshape(-1)); me.polygons.add(len(Q)); me.polygons.foreach_set("loop_start", np.arange(0, Q.size, 4, dtype=np.int32)); me.update(calc_edges=True); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def light(o, faces):
    """the same shape in far fewer faces: small ones where it bends, big ones where it's flat"""
    t = len(o.data.polygons) * 2; m = o.modifiers.new("d", "DECIMATE"); m.ratio = min(1, faces / t); m.use_collapse_triangulate = True; dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); V = np.empty(len(me.vertices) * 3, f32); me.vertices.foreach_get("co", V); me.calc_loop_triangles(); T = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("vertices", T); return V.reshape(-1, 3).astype(np.float64), T.reshape(-1, 3)
bpy.ops.wm.read_factory_settings(use_empty=True); PARTS = []
# (each stretch: from, to along the line, how fine, its share of the faces; the steps up to the lighthouse are cut in the old shape: left out, the old one showing the new rock)
S = lambda i: float(LS[i]); STR = [(0, S(D["i0"]) + .7, .26, .19, .20), (S(D["i1"]) - .7, 600, .15, .12, .72), (600, S(len(LS) - 1), .30, .2, .08)]
HOLE = dict(of=STR[1][:4], s=[float(np.interp(x, LN[(abs(LN[:, 1]) < 6) & (LN[:, 0] > -20) & (LN[:, 0] < 40)][:, 0], LS[(abs(LN[:, 1]) < 6) & (LN[:, 0] > -20) & (LN[:, 0] < 40)])) for x in (5.4, 16.6)], y=8.1)  # (the way into the cove: that piece of the face comes with it, cove.py)
walk = np.full(len(LS), np.nan); grid = None
for k, (sa, sb, ds, dy, share) in enumerate(STR):
    P, N, Sg, Yg, d = build(sa, sb, ds, dy); o = mesh_of(P, f"hi{k}", (Sg > HOLE["s"][0]).reshape(-1) & (Sg < HOLE["s"][1]).reshape(-1) & (Yg < HOLE["y"]).reshape(-1)); V, T = light(o, FACES * share); print("stretch", k, P.shape, "->", len(T))
    kd = kdtree.KDTree(P[::2, ::2].size // 3); q = P[::2, ::2].reshape(-1, 3)
    for i, p in enumerate(q): kd.insert(p, i)
    kd.balance(); near = np.array([kd.find(v)[1] for v in V]); s0 = Sg[::2, ::2].reshape(-1)[near]; Nn = N[::2, ::2].reshape(-1, 3)[near]
    # how far along the line each corner is, exactly, from where it is (so the picture on the rock never swims)
    best = np.full(len(V), 1e9); s = s0.copy(); mx, mz = V[:, 0], -V[:, 1]; i0 = np.searchsorted(LS, s0)
    for e in range(-5, 6): i = np.clip(i0 + e, 0, len(LS) - 2); ax, az = LN[i, 0], LN[i, 1]; bx, bz = LN[i + 1, 0] - ax, LN[i + 1, 1] - az; L2 = bx * bx + bz * bz; t = np.clip(((mx - ax) * bx + (mz - az) * bz) / L2, 0, 1); q2 = (mx - ax - bx * t) ** 2 + (mz - az - bz * t) ** 2; m = q2 < best; best = np.where(m, q2, best); s = np.where(m, LS[i] + t * np.sqrt(L2), s)
    s = np.where(np.abs(s - s0) > 1.2, s0 + np.clip(s - s0, -1.2, 1.2), s); PARTS.append(dict(V=V, T=T, N=Nn, s=s, name="wall")); bpy.data.objects.remove(o)
    for i in range(len(LS)):  # (how far out the rock comes at the height of a body)
        if sa + .7 <= LS[i] <= sb - .7: c = np.abs(Sg[:, 0] - LS[i]) < .5; m = (Yg[c] > max(foot[i], SEA - .55) + .25) & (Yg[c] < max(foot[i], SEA - .55) + 1.95); walk[i] = d[c][m].max() if m.any() else np.nan
    if sa < FS < sb:  # (the face by the fall)
        gs = np.arange(FS - 50, FS + 50.01, .2); gy = np.arange(-3, 22.01, .15); grid = np.zeros((len(gs), len(gy)), f32); r = np.clip(np.round((gs - sa) / ds).astype(int), 0, len(Sg) - 1)
        for a, b in enumerate(r): grid[a] = np.interp(gy, Yg[b], d[b])

# ---- blocks: sandstone broken along its planes, edges worn, its layers showing
def block(seed, prop, nsub=6):
    r = np.random.RandomState(seed); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=nsub, radius=1); o = bpy.context.object; me = o.data; V = np.empty(len(me.vertices) * 3, f32); me.vertices.foreach_get("co", V); dr = V.reshape(-1, 3).astype(np.float64); dr /= np.linalg.norm(dr, axis=1, keepdims=True); pl = []
    for a in range(3):
        for sg in (-1, 1): n = np.zeros(3); n[a] = sg; n += r.normal(0, .13, 3); pl.append((n / np.linalg.norm(n), prop[a] * r.uniform(.85, 1.1)))
    for _ in range(5): n = r.normal(0, 1, 3); n[2] = abs(n[2]) * .8; n /= np.linalg.norm(n); pl.append((n, np.dot(np.abs(n), prop) * r.uniform(.68, .84)))
    q = np.stack([np.maximum(dr @ n, 1e-3) / d for n, d in pl]); rad = (q ** 15).sum(0) ** (-1 / 15); p = dr * rad[:, None]; tilt = p[:, 2] + .15 * p[:, 0]; nn = lambda f, sd: n2(p[:, 0] * f + p[:, 2] * f * .6 + sd, p[:, 1] * f - p[:, 2] * f * .7 + sd, sd); lay = np.abs((tilt * 3.1 + .3 * nn(1.5, seed + 1)) % 1 - .5) * 2; rad *= 1 + .07 * nn(2.2, seed + 2) + .045 * nn(5, seed + 3) + .022 * nn(11, seed + 4) - .05 * sm(.2, 0, lay) * (np.abs(dr[:, 2]) < .8); p = dr * rad[:, None]
    me.vertices.foreach_set("co", p.reshape(-1).astype(f32)); me.update(); return o
def smooth_n(V, T): N = np.zeros_like(V); c = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); [np.add.at(N, T[:, i], c) for i in range(3)]; return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
BL = [(1, (1, .8, .72)), (2, (1, .95, .6)), (3, (.9, .8, .95)), (4, (1.1, .75, .55)), (5, (.95, 1, .8)), (6, (1.15, .85, .5))]; hi = []
for k, (sd, pr) in enumerate(BL): o = block(sd * 17, pr); V, T = light(o, 700); hi.append(light(o, 2600)); r = np.linalg.norm(V[:, :2], axis=1).max(); PARTS.append(dict(V=V / r, T=T, N=smooth_n(V, T), s=None, name=f"block{k}")); v2, t2 = light(o, 150); PARTS.append(dict(V=v2 / r, T=t2, N=smooth_n(v2, t2), s=None, name=f"stone{k}")); hi[-1] = (hi[-1][0] / r, hi[-1][1]); bpy.data.objects.remove(o)
# ---- the shelf the water lands on: a broken bed of hard rock standing out of the wall over the hollow
i = int(np.argmin(abs(LS - FS))); fx, fz, fnx, fnz = LN[i, 0], LN[i, 1], nx[i], nz[i]; tx, tz = nz[i] * 1.0, -nx[i] * 1.0; g0 = lambda u, y: float(grid[int(round((u + 50) / .2)), int(round((y + 3) / .15))]); face0 = max(g0(u, y) for u in np.arange(-5, 5.1, .4) for y in np.arange(YS + .2, YS + 1.4, .3)); SH = face0 + 1.25; VV, TT, off = [], [], 0; r = np.random.RandomState(5)
for (u, dd, w, dp, ht, drop) in [(-5.9, -1.3, 1.5, 1.8, .75, .55), (-4.0, -.75, 1.75, 2.1, .8, .28), (-1.75, -.35, 1.9, 2.3, .85, .02), (.75, -.3, 1.95, 2.3, .8, .0), (3.0, -.55, 1.8, 2.2, .85, .10), (5.0, -1.15, 1.6, 1.9, .75, .42), (-2.9, -1.0, 1.7, 1.9, .8, .75), (1.9, -.95, 1.9, 1.9, .8, .7)]:
    v, t = hi[r.randint(0, 6)]; a = r.uniform(-.2, .2); ca, sa_ = np.cos(a), np.sin(a); mz = v[:, 2].max(); x, y, z = v[:, 0] * ca - v[:, 1] * sa_, v[:, 0] * sa_ + v[:, 1] * ca, np.minimum(v[:, 2] / mz, .82 + .12 * v[:, 2] / mz); q = SH + dd - dp * .75 + y * dp * .95; uu = u + x * w * .98; VV.append(np.stack([fx + tx * uu + fnx * q, -(fz + tz * uu + fnz * q), YS - drop - ht * .9 + z * ht], -1)); TT.append((t if (tx * -fnz + tz * fnx) < 0 else t[:, ::-1]) + off); off += len(v)
V, T = np.concatenate(VV), np.concatenate(TT); N = smooth_n(V, T); PARTS.append(dict(V=V, T=T, N=N, s=None, name="shelf"))

# ---- the shade of the whole of it (Cycles): how much open sky each corner sees, the sand and sea under it counted
def shade(parts):
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "OPTIX"; pr.get_devices()
    for d in pr.devices: d.use = d.type == "OPTIX"
    sc.cycles.device = "GPU"; sc.cycles.samples = 256; w = bpy.data.worlds.new("w"); sc.world = w; w.light_settings.distance = 9; obs = []
    for p in parts: me = bpy.data.meshes.new("s"); me.from_pydata(p["V"].tolist(), [], p["T"].tolist()); me.shade_smooth(); c = me.color_attributes.new("ao", "FLOAT_COLOR", "POINT"); me.color_attributes.active_color = c; o = bpy.data.objects.new("s", me); sc.collection.objects.link(o); obs.append(o)
    ls = LN[::4]; g = []
    for a, o_ in enumerate((-9, 14)): g += [(p[0] + p[3] * o_, -(p[1] + p[4] * o_), max(p[7], SEA) - (.0 if a else .0)) for p in ls]
    n = len(ls); me = bpy.data.meshes.new("ground"); me.from_pydata(g, [], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]); go = bpy.data.objects.new("ground", me); sc.collection.objects.link(go); sc.render.bake.target = "VERTEX_COLORS"
    for p, o in zip(parts, obs):
        bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type="AO"); a = np.empty(len(p["V"]) * 4, f32); o.data.color_attributes["ao"].data.foreach_get("color", a); a = a.reshape(-1, 4)[:, 0].astype(np.float64); T = p["T"]
        for _ in range(2): s_, c_ = a * 2, np.full(len(a), 2.0); [(np.add.at(s_, T[:, i], a[T[:, j]]), np.add.at(c_, T[:, i], 1)) for i in range(3) for j in range(3) if i != j]; a = s_ / c_
        p["ao"] = np.clip(a, 0, 1)
walls = [p for p in PARTS if p["name"] in ("wall", "shelf")]; shade(walls)
for p in PARTS: p.setdefault("ao", np.ones(len(p["V"])))

# ---- out: corners packed small (KHR_mesh_quantization), in pieces short enough to be left undrawn when out of view
def out(parts, name="cliff.glb"):
    J = dict(asset=dict(version="2.0", generator="booze-elroy cliff.py"), extensionsUsed=["KHR_mesh_quantization"], extensionsRequired=["KHR_mesh_quantization"], scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], buffers=[]); B = bytearray()
    def view(a, target, stride=None): b = a.tobytes(); J["bufferViews"].append(dict(buffer=0, byteOffset=len(B), byteLength=len(b), target=target, **({"byteStride": stride} if stride else {}))); B.extend(b); B.extend(b"\0" * (-len(B) % 4)); return len(J["bufferViews"]) - 1
    def acc(a, ct, ty, target, norm=False, stride=None, mm=False): v = view(a, target, stride); x = dict(bufferView=v, componentType=ct, count=len(a), type=ty); (x.update(normalized=True) if norm else 0); (x.update(min=[int(q) for q in a[:, :3].min(0)], max=[int(q) for q in a[:, :3].max(0)]) if mm else 0); J["accessors"].append(x); return len(J["accessors"]) - 1
    for p in parts:
        V = np.stack([p["V"][:, 0], p["V"][:, 2], -p["V"][:, 1]], -1); N = np.stack([p["N"][:, 0], p["N"][:, 2], -p["N"][:, 1]], -1); T = p["T"]; gn = smooth_n(V, T); up = sm(.66, .93, gn[:, 1]) if p["s"] is not None else np.zeros(len(V)); lo = V.min(0); sc = float((V.max(0) - lo).max()) / 65535
        q = np.zeros((len(V), 4), np.uint16); q[:, :3] = np.round((V - lo) / sc); n = np.zeros((len(V), 4), np.int8); n[:, :3] = np.round(np.clip(N, -1, 1) * 127); c = np.zeros((len(V), 4), np.uint8); c[:, 0] = np.round(p["ao"] * 255); c[:, 1] = np.round(up * 255); c[:, 2] = 0; c[:, 3] = 255; c = np.round(np.clip(p["c"], 0, 1) * 255).astype(np.uint8) if "c" in p else c
        at = dict(POSITION=acc(q, 5123, "VEC3", 34962, False, 8, True), NORMAL=acc(n, 5120, "VEC3", 34962, True, 4), COLOR_0=acc(c, 5121, "VEC4", 34962, True, 4))
        if p["s"] is not None: at["TEXCOORD_0"] = acc(np.stack([(p["s"] - p["sref"]) / TW, (V[:, 1] + wander(p["s"])) / TH], -1).astype(f32), 5126, "VEC2", 34962, False, 8)
        assert len(V) < 65536; J["meshes"].append(dict(name=p["name"], primitives=[dict(attributes=at, indices=acc(T.reshape(-1).astype(np.uint16), 5123, "SCALAR", 34963))])); J["nodes"].append(dict(name=p["name"], mesh=len(J["meshes"]) - 1, translation=[float(v) for v in lo], scale=[sc] * 3)); J["scenes"][0]["nodes"].append(len(J["nodes"]) - 1)
    J["buffers"].append(dict(byteLength=len(B))); j = json.dumps(J, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); open(os.path.join(OUT, name), "wb").write(struct.pack("<III", 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack("<II", len(j), 0x4E4F534A) + j + struct.pack("<II", len(B), 0x004E4942) + bytes(B))
def order(V, T):
    """corners numbered as they're first used, faces near each other kept together: kinder to the card, and it packs smaller"""
    c = V[T].mean(1); k = np.lexsort((c[:, 2], np.floor((c[:, 0] + c[:, 1]) / 1.5))); T = T[k]; u, first = np.unique(T.reshape(-1), return_index=True); o = u[np.argsort(first)]; m = np.zeros(len(V), np.int64); m[o] = np.arange(len(o)); return o, m[T]
PIECES = []; n = 0
for p in PARTS:
    if p["name"] != "wall": o, T = order(p["V"], p["T"]); PIECES.append(dict(p, V=p["V"][o], N=p["N"][o], ao=p["ao"][o], T=T)); continue
    cs = p["s"][p["T"]].mean(1); a = cs.min(); L = cs.max() - a; m = max(1, int(round(L / 48))); g = np.clip(((cs - a) / L * m).astype(int), 0, m - 1)
    for i in range(m): T = p["T"][g == i]; o, T2 = order(p["V"], T); s = p["s"][o]; PIECES.append(dict(V=p["V"][o], N=p["N"][o], ao=p["ao"][o], s=s, sref=np.floor(s.min() / TW) * TW, T=T2, name=f"wall{n}")); n += 1
out(PIECES); print("faces", sum(len(p["T"]) for p in PIECES), "corners", sum(len(p["V"]) for p in PIECES), "pieces", len(PIECES))
np.concatenate([np.round(np.nan_to_num(walk, nan=-32) * 1000).astype(np.int16), np.round(grid * 1000).astype(np.int16).reshape(-1)]).tofile(os.path.join(OUT, "cliff-shape.bin"))
json.dump(dict(n=len(LS), ns=grid.shape[0], ny=grid.shape[1], s0=FS - 50, ds=.2, y0=-3, dy=.15, yS=round(YS, 3), shelf=round(SH, 3)), open(os.path.join(OUT, "cliff.json"), "w")); print("shelf", SH, "old foot vs new", np.nanmean(walk - d0[np.arange(len(LS)), np.argmin(np.abs(y0 - (np.maximum(foot, SEA - .55) + .6)[:, None]), 1)]))
