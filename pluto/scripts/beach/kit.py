# What the beach's cabana and lifeguard tower are both made with (cabana.py, tower.py): boards with worn edges, turned pieces, ropes, cloth by Blender, the shade, the packing.
import bpy, sys, os, json, struct, numpy as np
OUT = sys.argv[sys.argv.index("--") + 1:][0]; f32 = np.float32; pi = np.pi
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def unit(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def rot(rx=0, ry=0, rz=0):  # (three.js's order, XYZ)
    a, b, c = np.cos([rx, ry, rz]); d, e, f = np.sin([rx, ry, rz]); return np.array([[1, 0, 0], [0, a, -d], [0, d, a]]) @ np.array([[b, 0, e], [0, 1, 0], [-e, 0, b]]) @ np.array([[c, -f, 0], [f, c, 0], [0, 0, 1]])
R = np.random.RandomState(4)
class Part:
    """corners: place, way, tint, how much the wind takes it, place in its picture"""
    def __init__(s): s.V, s.N, s.C, s.W, s.U, s.T, s.n = [], [], [], [], [], [], 0
    def add(s, V, N, T, C, U=None, W=0.):
        V = np.asarray(V, float); n = len(V); s.V.append(V); s.N.append(np.asarray(N, float)); s.C.append(np.broadcast_to(np.asarray(C, float), (n, 3))); s.W.append(np.broadcast_to(np.asarray(W, float), (n,))); s.U.append(np.zeros((n, 2)) if U is None else np.asarray(U, float)); s.T.append(np.asarray(T, int) + s.n); s.n += n
    def done(s): return dict(V=np.concatenate(s.V), N=np.concatenate(s.N), C=np.concatenate(s.C), W=np.concatenate(s.W), U=np.concatenate(s.U), T=np.concatenate(s.T))
def board(p, at, size, rx=0, ry=0, rz=0, tint=1., b=.006, seg=1, M=None, base=None):
    """a piece of teak, its edges rounded; cut across its length into seg (for the shade)"""
    h = np.array(size) / 2; L = int(np.argmax(size)); V, N, U, T = [], [], [], []; q = {}; off = R.uniform(0, 1, 2); t = tint * R.uniform(.86, 1.12)
    def corner(ax, sg, a, sa, c, sc, l):  # (a corner of the face ax: pulled in by b along the other two)
        k = (ax, sg, sa, sc, l)
        if k not in q: v = np.zeros(3); v[ax] = sg * h[ax]; v[a] = sa * (h[a] - b); v[c] = sc * (h[c] - b); n = np.zeros(3); n[ax] = sg; q[k] = len(V); V.append(v); N.append(n)
        return q[k]
    for ax in range(3):
        a, c = [(1, 2), (2, 0), (0, 1)][ax]
        for sg in (-1, 1):
            la, lc = (seg if a == L else 1), (seg if c == L else 1); g = np.zeros((la + 1, lc + 1), int)
            for i in range(la + 1):
                for j in range(lc + 1): v = np.zeros(3); v[ax] = sg * h[ax]; v[a] = (2 * i / la - 1) * (h[a] - b); v[c] = (2 * j / lc - 1) * (h[c] - b); n = np.zeros(3); n[ax] = sg; g[i, j] = len(V); V.append(v); N.append(n)
            for i in range(la):
                for j in range(lc): w = [g[i, j], g[i + 1, j], g[i + 1, j + 1], g[i, j + 1]]; w = w if sg > 0 else w[::-1]; T += [[w[0], w[1], w[2]], [w[0], w[2], w[3]]]
            q[(ax, sg)] = (g, a, c)
    def edge(a1, s1, a2, s2):  # (the rounded strip between two faces)
        def side(ax, sg, o, so): g, a, c = q[(ax, sg)]; return (g[-1 if so > 0 else 0, :] if a == o else g[:, -1 if so > 0 else 0])
        A, B = side(a1, s1, a2, s2), side(a2, s2, a1, s1)
        for i in range(len(A) - 1):
            for t_ in ([A[i], A[i + 1], B[i]], [A[i + 1], B[i + 1], B[i]]):
                n = np.cross(V[t_[1]] - V[t_[0]], V[t_[2]] - V[t_[0]]); T.append(t_ if n @ (N[t_[0]] + N[B[i]] + N[A[i]]) > 0 else t_[::-1])
    for a1, a2 in ((0, 1), (1, 2), (0, 2)):
        for s1 in (-1, 1):
            for s2 in (-1, 1): edge(a1, s1, a2, s2)
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                s3 = (sx, sy, sz); t_ = []
                for ax in range(3): g, a, c = q[(ax, s3[ax])]; t_.append(g[-1 if s3[a] > 0 else 0, -1 if s3[c] > 0 else 0])
                n = np.cross(V[t_[1]] - V[t_[0]], V[t_[2]] - V[t_[0]]); T.append(t_ if n @ np.array(s3) > 0 else t_[::-1])
    V, N = np.array(V), np.array(N); o = [k for k in range(3) if k != L]; U = np.stack([V[:, L] + off[0], np.where(np.abs(N[:, o[0]]) > .5, V[:, o[1]], V[:, o[0]]) * 2 + off[1]], -1); m = rot(rx, ry, rz); V, N = V @ m.T + np.array(at), N @ m.T
    if M is not None: V, N = V @ M[0].T + M[1], N @ M[0].T
    p.add(V, N, T, np.array(base if base is not None else [1, 1, 1]) * t, U)
def lathe(p, at, prof, n, tint, nose=True):
    prof = np.array(prof, float); d = np.gradient(prof, axis=0); V, N, U = [], [], []; run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(prof, axis=0), axis=1))])
    for j, (r, y) in enumerate(prof):
        for i in range(n + 1): a = 2 * pi * i / n; V.append([r * np.cos(a) + at[0], y + at[1], r * np.sin(a) + at[2]]); N.append([d[j, 1] * np.cos(a), -d[j, 0], d[j, 1] * np.sin(a)]); U.append([run[j], i / n])
    T = []
    for j in range(len(prof) - 1):
        for i in range(n): a = j * (n + 1) + i; T += [[a, a + n + 1, a + 1], [a + 1, a + n + 1, a + n + 2]]
    p.add(V, unit(np.array(N)), T, np.ones(3) * tint, U)
def rope(p, P, r, col, sides=6, W=0.):
    P = np.array(P, float); d = unit(np.gradient(P, axis=0)); a = unit(np.cross(d, np.where(np.abs(d[:, 1:2]) < .9, [[0., 1, 0]], [[1., 0, 0]]))); b = np.cross(d, a); r = np.broadcast_to(r, len(P)); V, N, T = [], [], []
    for i in range(len(P)):
        for k in range(sides): u = 2 * pi * k / sides + i * .5; o = a[i] * np.cos(u) + b[i] * np.sin(u); V.append(P[i] + o * r[i]); N.append(o)
    for i in range(len(P) - 1):
        for k in range(sides): x, y = i * sides + k, i * sides + (k + 1) % sides; T += [[x, y, x + sides], [y, y + sides, x + sides]]
    p.add(V, N, T, col, None, np.repeat(np.broadcast_to(W, len(P)), sides))

# ================ cloth, by Blender
def to_b(v): v = np.asarray(v); return np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1)
def from_b(v): return np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1)
def clean(): bpy.ops.wm.read_factory_settings(use_empty=True)
def mesh(name, V, F): me = bpy.data.meshes.new(name); me.from_pydata(to_b(V).tolist(), [], [list(map(int, f)) for f in F]); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def run(o, frames):
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames; md = next(m for m in o.modifiers if m.type == "CLOTH"); md.point_cache.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh(); V = np.empty(len(m.vertices) * 3, f32); m.vertices.foreach_get("co", V); N = np.empty(len(m.vertices) * 3, f32); m.vertices.foreach_get("normal", N); T = [list(p.vertices) for p in m.polygons]; e.to_mesh_clear(); return from_b(V.reshape(-1, 3)).astype(float), from_b(N.reshape(-1, 3)).astype(float), T
def tris(F): return np.array([t for f in F for t in ([f[0], f[1], f[2]], [f[0], f[2], f[3]])] if len(F[0]) == 4 else F)
def pillow(w, h, thick, n, seed, press):
    """two squares of cloth sewn at their edge and blown up: the seam draws in, the corners stand out in ears, creases run in from them"""
    clean(); r = np.random.RandomState(seed); m = max(4, int(round(n * h / w))); V, F = [], []; ix = {}
    for s in (1, -1):
        for j in range(m + 1):
            for i in range(n + 1):
                e = i in (0, n) or j in (0, m); k = (i, j) if e else (i, j, s)
                if k in ix: continue
                u, v = 2 * i / n - 1, 2 * j / m - 1; ix[k] = len(V); V.append([u * w / 2 * 1.10, v * h / 2 * 1.10, 0 if e else s * .02 * (1 - u ** 4) * (1 - v ** 4) + r.uniform(-.0015, .0015)])
        g = lambda i, j: ix[(i, j)] if (i, j) in ix else ix[(i, j, s)]
        for j in range(m):
            for i in range(n): q = [g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)]; F.append(q if s > 0 else q[::-1])
    o = mesh("p", V, F); md = o.modifiers.new("c", "CLOTH"); c = md.settings; c.quality = 8; c.mass = .3; c.tension_stiffness = c.compression_stiffness = 25; c.shear_stiffness = 8; c.bending_stiffness = .25; c.use_pressure = True; c.uniform_pressure_force = press; c.effector_weights.gravity = 0; c.air_damping = 4; md.collision_settings.use_collision = False
    P, N, _ = run(o, 60); P -= P.mean(0); z = np.abs(P[:, 2]).max(); assert np.isfinite(P).all() and z < .6, z; P[:, 2] *= thick / 2 / z; ext = np.abs(P).max(0); P[:, 0] *= w / 2 / ext[0]; P[:, 1] *= h / 2 / ext[1]; T = tris(F); rim = np.array([v for k, v in ix.items() if len(k) == 2])
    loop = [ix[(i, 0)] for i in range(n)] + [ix[(n, j)] for j in range(m)] + [ix[(i, m)] for i in range(n, 0, -1)] + [ix[(0, j)] for j in range(m, 0, -1)]; UV = np.array([V[k][:2] for k in range(len(V))]) / 1.10; print("pillow", round(float(z), 3), len(T)); return P, smooth(P, T), T, UV, loop
def crisp(V, N, F, U, col):
    """one color to a face, its edges sharp: corners shared only by faces of the same color"""
    ix, v, n, c, u, T = {}, [], [], [], [], []
    for f, q in zip(F, col):
        t = []
        for k in f:
            key = (k, tuple(q))
            if key not in ix: ix[key] = len(v); v.append(V[k]); n.append(N[k]); c.append(q); u.append(U[k])
            t.append(ix[key])
        T += [[t[0], t[1], t[2]], [t[0], t[2], t[3]]] if len(t) == 4 else [t]
    return np.array(v), np.array(n), np.array(T), np.array(c), np.array(u)
def smooth(V, T): N = np.zeros_like(V); c = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); [np.add.at(N, T[:, i], c) for i in range(3)]; return unit(N)
def soft(p, at, size, r, col, nx=16, nz=12, puff=.02, seed=0, M=None, buttons=()):
    """a mattress: a rounded box, puffed between its buttons"""
    hx, hy, hz = np.array(size) / 2; V, F = [], []; g = {}; q = np.random.RandomState(seed); ph = q.uniform(0, 6, 4)
    prof = [(1, -hy + r)] + [(np.cos(a), None, np.sin(a)) for a in ()]; rows = [("s", a) for a in np.linspace(-pi / 2, pi / 2, 9)]; P = []
    peri = []; n1, n2 = nx, nz
    for i in range(n1): peri.append((-1 + 2 * i / n1, 1, 0, 1))
    for i in range(n2): peri.append((1, 1 - 2 * i / n2, 1, 0))
    for i in range(n1): peri.append((1 - 2 * i / n1, -1, 0, -1))
    for i in range(n2): peri.append((-1, -1 + 2 * i / n2, -1, 0))
    m = len(peri)
    def top(x, z, s): h = puff * (1 - (x / hx) ** 4) * (1 - (z / hz) ** 4); h += .004 * np.sin(x * 9 + ph[0]) * np.sin(z * 7 + ph[1]); return hy + h - sum(.022 * np.exp(-((x - bx) ** 2 + (z - bz) ** 2) / .0022) + .012 * np.exp(-np.sqrt((x - bx) ** 2 + (z - bz) ** 2) / .07) for bx, bz in buttons) if s > 0 else -hy
    k = 24; k2 = 18; GX = np.linspace(-1, 1, k + 1); GZ = np.linspace(-1, 1, k2 + 1)
    for s in (1, -1):
        for j in range(k2 + 1):
            for i in range(k + 1): x, zz = GX[i] * hx, GZ[j] * hz; e = max(abs(GX[i]), 0); cx = max(abs(x) - (hx - r), 0) / r; cz = max(abs(zz) - (hz - r), 0) / r; d = min(1, np.hypot(cx, cz)); y = top(x, zz, s); y -= s * r * (1 - np.sqrt(max(0, 1 - d ** 2))); c = np.hypot(cx, cz); f = 1 if c <= 1 else 1 / c; x2 = np.sign(x) * ((hx - r) + cx * r * f) if cx else x; z2 = np.sign(zz) * ((hz - r) + cz * r * f) if cz else zz; g[(i, j, s)] = len(V); V.append([x2, y, z2])
        for j in range(k2):
            for i in range(k): w = [g[(i, j, s)], g[(i, j + 1, s)], g[(i + 1, j + 1, s)], g[(i + 1, j, s)]]; F.append(w if s > 0 else w[::-1])
    lp = [(i, k2) for i in range(k)] + [(k, j) for j in range(k2, 0, -1)] + [(i, 0) for i in range(k, 0, -1)] + [(0, j) for j in range(k2)]
    for a in range(len(lp)): x, y = lp[a], lp[(a + 1) % len(lp)]; F.append([g[(*x, 1)], g[(*x, -1)], g[(*y, -1)], g[(*y, 1)]])
    V = np.array(V); T = tris(F); N = smooth(V, T); U = V[:, [0, 2]] + V[:, 1:2] * .7; edge = np.array([V[g[(*x, 1)]] for x in lp + [lp[0]]])
    def place(A, dirn=False): A = A if M is None else A @ M[0].T; return A if dirn else A + (np.array(at) if M is None else M[1] + M[0] @ np.array(at))
    p.add(place(V), place(N, True), T, col, U)
    for bx, bz in buttons: c = np.array([bx, top(bx, bz, 1) + .004, bz]); n = 7; vv = [c + [0, .005, 0]] + [c + [.012 * np.cos(2 * pi * i / n), 0, .012 * np.sin(2 * pi * i / n)] for i in range(n)]; nn = [[0, 1, 0]] + [[np.cos(2 * pi * i / n) * .7, .7, np.sin(2 * pi * i / n) * .7] for i in range(n)]; p.add(place(np.array(vv)), place(np.array(nn), True), [[0, 1 + (i + 1) % n, 1 + i] for i in range(n)], np.array(col) * .8)
    e = edge.copy(); return place(e)
def gpu():
    clean(); sc = bpy.context.scene; sc.render.engine = "CYCLES"; pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "OPTIX"; pr.get_devices()
    for d in pr.devices: d.use = d.type == "OPTIX"
    sc.cycles.device = "GPU"; sc.cycles.samples = 200; w = bpy.data.worlds.new("w"); sc.world = w; sc.render.bake.target = "VERTEX_COLORS"; return sc, w
def shade(PARTS, names, dist, ground, off=.0015):
    sc, w = gpu()
    w.light_settings.distance = dist; obs = {}
    for n in names: p = PARTS[n]; V = p["V"] + p["N"] * off; o = mesh(n, V, p["T"]); me = o.data; me.shade_smooth(); me.normals_split_custom_set_from_vertices(to_b(p["N"]).tolist()); c = me.color_attributes.new("ao", "FLOAT_COLOR", "POINT"); me.color_attributes.active_color = c; obs[n] = o
    g = mesh("ground", [[-9, ground, -9], [-9, ground, 9], [9, ground, 9], [9, ground, -9]], [[0, 1, 2, 3]])
    for n, o in obs.items(): bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type="AO"); a = np.empty(len(PARTS[n]["V"]) * 4, f32); o.data.color_attributes["ao"].data.foreach_get("color", a); PARTS[n]["ao"] = np.clip(a.reshape(-1, 4)[:, 0], 0, 1)
    for o in [*obs.values(), g]: bpy.data.objects.remove(o)
def pack(PARTS, name):
    B = bytearray(); H = []
    for n, p in PARTS.items():
        V = p["V"]; o, first = np.unique(p["T"].reshape(-1), return_index=True); o = o[np.argsort(first)]; mp = np.zeros(len(V), int); mp[o] = np.arange(len(o)); T = mp[p["T"]]; assert len(o) < 65536, (n, len(o)); lo = V[o].min(0); sc_ = float((V[o].max(0) - lo).max()) / 65535; U = np.clip(p["U"][o], -15.9, 15.9)
        H.append(dict(name=n, v=len(o), f=len(T), lo=[round(float(x), 5) for x in lo], s=sc_)); B += np.round((V[o] - lo) / sc_).astype("<u2").tobytes() + np.round(np.clip(p["N"][o], -1, 1) * 127).astype("i1").tobytes() + np.round(np.sqrt(np.clip(p["C"][o] / 2, 0, 1)) * 255).astype("u1").tobytes() + np.round(np.clip(p["ao"][o], 0, 1) * 255).astype("u1").tobytes() + np.round(np.clip(p["W"][o] / 2, 0, 1) * 255).astype("u1").tobytes(); B += np.round(U * 2048).astype("<i2").tobytes() + T.astype("<u2").tobytes(); print("faces", n, len(T), "corners", len(o), "shade", round(float(p["ao"].mean()), 2))
    h = json.dumps(H, separators=(",", ":")).encode(); h += b" " * (-len(h) % 2); open(os.path.join(OUT, name), "wb").write(struct.pack("<I", len(h)) + h + bytes(B)); print("bytes", len(B))
_sheet = {}
def drape_sheet(w, l, nx, nz, at, a, seed, lift=1.):
    """a sheet lying in the air at `at`, turned by a: then boxes under it, then settle()"""
    clean(); r = np.random.RandomState(seed); V, F, U = [], [], []; ca, sa = np.cos(a), np.sin(a)
    for j in range(nz + 1):
        for i in range(nx + 1): x, z = (i / nx - .5) * w, (j / nz - .5) * l; U.append([x, z]); x, z = x * ca + z * sa, -x * sa + z * ca; V.append([at[0] + x + .02 * np.sin(z * 9), at[1] + lift * (.015 * np.sin(x * 14 + 1) + r.uniform(-.003, .003)), at[2] + z])
    for j in range(nz):
        for i in range(nx): k = j * (nx + 1) + i; F.append([k, k + nx + 1, k + nx + 2, k + 1])
    _sheet.update(V=V, F=F, U=np.array(U)); return nx, nz
def box(c, s, bev):
    bpy.ops.mesh.primitive_cube_add(size=1, location=tuple(to_b(np.array(c, float)))); o = bpy.context.object; o.scale = (s[0], s[2], s[1]); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); m = o.modifiers.new("b", "BEVEL"); m.width = bev; m.segments = 4; o.modifiers.new("c", "COLLISION"); o.collision.thickness_outer = .012; o.collision.cloth_friction = 25
def settle(nx, nz, frames, held=0):
    """held: how many rows at its back stay put (tucked under something)"""
    o = mesh("throw", _sheet["V"], _sheet["F"]); md = o.modifiers.new("c", "CLOTH"); c = md.settings; c.quality = 10; c.mass = .25; c.tension_stiffness = c.compression_stiffness = 12; c.shear_stiffness = 4; c.bending_stiffness = .12; c.air_damping = 1.5; md.collision_settings.collision_quality = 5; md.collision_settings.use_self_collision = True; md.collision_settings.self_distance_min = .008
    if held: g = o.vertex_groups.new(name="held"); g.add(list(range(held * (nx + 1))), 1., "REPLACE"); c.vertex_group_mass = "held"
    P, N, _ = run(o, frames); T = tris(_sheet["F"]); print("throw", P.min(0).round(2), P.max(0).round(2)); return P, smooth(P, T), T, _sheet["U"], nx, nz
