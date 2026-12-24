# The underground lake's rocks: the great pillar, the mountains standing in the water, the arch to row through (the owner, 2026-12-23).
# Run by Blender: blender -b --factory-startup --python-exit-code 1 --python rocks.py -- <work folder> [faces in all, 420000] [part, of how many: 0 1]
# Each is ONE solid (a signed distance on a grid, rock < 0): a crowd of leaning, flat-faced towers grown together, broken along level beds and upright joints into ledges and blocks, worn, with
# fallen blocks round its foot. Skinned by surface nets, thinned, its shade (how closed in each spot is) worked out from the solid itself. Same places and sizes as the first ones (lakeshape.js FILL),
# so nothing new stands in the picture's view or on the way. Leaves lake.bin (layout: lakeshape.js readRocks): shapes, and how far the rock is from anywhere near (boat, lights).
# Coordinates: a into the cliff, c to the side, y up (lakeshape.js).
import bpy, sys, os, json, math, numpy as np
A = sys.argv[sys.argv.index("--") + 1:]; OUT = A[0]; FACES = int(A[1]) if len(A) > 1 else 420000; PART, OF = (int(A[2]), int(A[3])) if len(A) > 3 else (0, 1); SEA = -1.0; f32 = np.float32; bpy.ops.wm.read_factory_settings(use_empty=True)
CAV = dict(a=330, c=18, ra=222, rc=170, up=90)
# (a, c, r, H as lakeshape.js FILL; kind)
ROCKS = [(163.6, 12.7, 12, 0, "pillar"), (252, -101, 42, 41, "crag"), (397, -127, 42, 30, "crag"), (497, -45, 42, 46, "crag"), (472, 142, 42, 24, "crag"), (343, -33, 27, 55, "crag"), (143, -61, 27, 20, "crag"), (541, 52, 24, 19, "crag"),
  (368, 179, 24, 23, "crag"), (412, -8, 15, 41, "crag"), (263, -14, 10, 30, "crag"), (205, -23, 10, 30, "crag"), (390, 120, 8, 26, "crag"), (229, 43, 25, 58, "arch"), (144, 92, 32, 29, "crag"), (243, 149, 40, 28, "crag")]
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def hsh(i, j, k): h = (i.astype(np.int64) * 374761393 + j.astype(np.int64) * 668265263 + k.astype(np.int64) * 1442695041) & 0xffffffff; h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; return ((h ^ (h >> 16)) & 0xffffff).astype(f32) / 16777215
def vn(x, y, z):
    i, j, k = np.floor(x), np.floor(y), np.floor(z); u, v, w = x - i, y - j, z - k; u, v, w = (t * t * (3 - 2 * t) for t in (u, v, w)); i, j, k = i.astype(np.int64), j.astype(np.int64), k.astype(np.int64); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + hsh(i + a, j + b, k + c) * (u if a else 1 - u) * (v if b else 1 - v) * (w if c else 1 - w)
    return r * 2 - 1
def fbm(x, y, z, n):
    s, a, f = 0, .5, 1.0
    for o in range(n): s = s + a * vn(x * f + o * 17.3, y * f - o * 9.1, z * f + o * 5.7); f *= 2.03; a *= .5
    return s

def make(ix, spec):
    a0, c0, R, H, kind = spec; rng = np.random.default_rng(4100 + ix * 7); ro = lambda a, b: rng.uniform(a, b); h = .28 if R <= 15 else .38 if R < 30 else .48
    roof = SEA + CAV["up"] * math.sqrt(max(0, 1 - ((a0 - CAV["a"]) / CAV["ra"]) ** 2 - ((c0 - CAV["c"]) / CAV["rc"]) ** 2)); top = roof + 9 if kind == "pillar" else SEA + H + 5; ext = R * 1.28 + (4 if kind == "pillar" else 3)
    x = np.arange(-ext, ext + h, h, dtype=f32); y = np.arange(SEA - 4.5, top, h, dtype=f32); nx, ny = len(x), len(y); X, Z, Y = np.meshgrid(x, x, y, indexing="ij"); D = np.full(X.shape, 1e3, f32); th = ro(0, 3.14)  # (th: the way its joints run)
    # ---- the towers: [x, z, radius, height, lean x, lean z, narrowing, how closely it joins the rest]
    T = []
    if kind == "pillar":
        Ht = top - SEA + 9
        for k in range(6): an = k * 1.05 + ro(-.3, .3); d = ro(3.2, 6.2) if k else 0; T.append([math.cos(an) * d, math.sin(an) * d, ro(4.6, 6.8), Ht, ro(-.03, .03), ro(-.03, .03), ro(-.02, .10), 1.2])
        for k in range(9): an = k * .7 + ro(-.25, .25); d = ro(8.5, 12.2); T.append([math.cos(an) * d, math.sin(an) * d, ro(2.0, 4.2), ro(5, 30) * (1 if k % 3 else 1.35), -math.cos(an) * ro(.02, .10), -math.sin(an) * ro(.02, .10), ro(.15, .35), 1.0])
        for k in range(6): an = k * 1.05 + ro(-.3, .3); d = ro(7.5, 9.5); T.append([math.cos(an) * d, math.sin(an) * d, ro(2.6, 4.4), -ro(10, 26), 0, 0, ro(.1, .3), 1.2])  # (hanging from the roof, grown to it: negative heights)
    else:
        n = int(9 + R * 1.05); T.append([ro(-.08, .08) * R, ro(-.08, .08) * R, R * ro(.30, .36), H, ro(-.05, .05), ro(-.05, .05), ro(.16, .28), 1.4])
        for k in range(n): an = k * 2.39996 + ro(-.35, .35); q = math.sqrt((k + .7) / n) * .86; hh = H * max(.10, (1 - q ** 1.25 * .93) * ro(.55, 1.3)); T.append([math.cos(an) * q * R, math.sin(an) * q * R, R * ro(.13, .25) * (1.15 - .35 * q) + 1.2, min(H, hh), -math.cos(an) * ro(-.02, .12), -math.sin(an) * ro(-.02, .12), ro(.10, .42), .9])
    for k in range(int(8 + R * .7)): an = ro(0, 6.283); q = ro(.86, 1.14); r = ro(.8, 1.3 + R * .055); T.append([math.cos(an) * q * R, math.sin(an) * q * R, r, r * ro(.35, 1.1), 0, 0, ro(.05, .5), .35])  # (fallen blocks round its foot)
    for tx, tz, r, ht, lx, lz, nar, kj in T:
        hang = ht < 0; ht = abs(ht); reach = r * 1.7 + 4; yy = Y - SEA; m = (slice(*np.searchsorted(x, [tx + min(0, lx * ht) - reach, tx + max(0, lx * ht) + reach])), slice(*np.searchsorted(x, [tz + min(0, lz * ht) - reach, tz + max(0, lz * ht) + reach])), slice(None))
        if hang: yy = (roof - SEA) - yy + 4
        up = yy[m]; t = np.clip(up / max(ht, 1), -.2, 1.2); px, pz = X[m] - tx - lx * up, Z[m] - tz - lz * up; n = int(rng.integers(5, 8)); a1 = th + ro(-.25, .25); s = None; rr = r * (1 - nar * t) + r * .12 * np.clip(1 - up / 3, 0, 1) ** 2
        for k in range(n): an = a1 + (k + ro(-.28, .28)) * 6.28318 / n; q = px * math.cos(an) + pz * math.sin(an) - rr * ro(.82, 1.12); s = q if s is None else smax(s, q, .5)
        sl, sa_ = ro(.05, .5), ro(0, 6.283); cap = (up - ht + sl * (px * math.cos(sa_) + pz * math.sin(sa_))) * .92; s2 = ro(.3, .9); sb = sa_ + ro(1.8, 4.4); cap = smax(cap, (up - ht * 1.0 - .25 * r + s2 * (px * math.cos(sb) + pz * math.sin(sb))) * .75, .6)  # (its top: two broken faces)
        D[m] = smin(D[m], smax(s, cap, .7), kj)
    if kind == "arch":  # (the way through it: along the line from the tunnel to the far end)
        an = .16; u = X * math.cos(an) + Z * math.sin(an); v = -X * math.sin(an) + Z * math.cos(an) + 2.2 * np.sin(u * .09 + .6); up = Y - SEA; W = 8.2 + 1.8 * np.abs(u / R) ** 2 + .9 * np.sin(u * .21 + 1); Hh = 17 + 3.5 * np.abs(u / R) ** 2 + 1.6 * np.sin(u * .17); e = (np.abs(v / W) ** 2.4 + np.abs(np.maximum(up, 0) / Hh) ** 2.4) ** (1 / 2.4); D = smax(D, -(e - 1) * np.minimum(W, Hh) * .9, 1.4)
    # ---- broken and worn, near its skin only
    b = np.abs(D) < 7; p, q, r_, d = X[b] + a0, Z[b] + c0, Y[b], D[b]; k = min(1.35, .62 + R / 45)
    warp = 1.7 * vn(p / 21, r_ / 30, q / 21) + .5 * vn(p / 6, r_ / 9, q / 6); bed = r_ + warp + .07 * (p - a0) + .045 * (q - c0)
    edges = np.cumsum(np.random.default_rng(77).choice([1.1, 1.8, 3.4, 6.5, 9, 13], 40)) - 14; j = np.clip(np.searchsorted(edges, bed) - 1, 0, 38); lo, hi = edges[j], edges[j + 1]; f = (bed - lo); g = hi - bed
    setb = (hsh(j, j * 3 + 1, j * 0 + 9) - .5) * 1.7 * k; groove = .55 * k * (np.exp(-(f / .2) ** 2) + np.exp(-(g / .2) ** 2)) * (.1 + .9 * sm(-.1, .5, vn(p / 7, r_ / 5, q / 7)))  # (each bed stands a little out or back; the soft seams between them eaten in)
    ct, st = math.cos(th), math.sin(th); w1 = p * ct + q * st + .8 * vn(p / 9, r_ / 14, q / 9 + 3); w2 = -p * st + q * ct + .8 * vn(p / 9 + 5, r_ / 14, q / 9); s1, s2 = 6.8 * k, 5.1 * k; o1, o2 = hsh(j, j * 0 + 3, j * 0 + 1) * s1, hsh(j, j * 0 + 5, j * 0 + 2) * s2; g1, g2 = (w1 + o1) / s1, (w2 + o2) / s2; i1, i2 = np.floor(g1), np.floor(g2)
    block = (hsh(i1, i2, j) - .5) * 2.0 * k; e1, e2 = (np.minimum(t - np.floor(t), 1 - t + np.floor(t)) * s for t, s in ((g1, s1), (g2, s2))); crack = .55 * k * np.exp(-(np.minimum(e1, e2) / .22) ** 2) * sm(-.1, .35, vn(p / 8 + 9, r_ / 11, q / 8))  # (blocks along the joints, some gone; cracks between them)
    big = 3.0 * k * fbm(p / 17 + ix, r_ / 24, q / 17, 2); med = .9 * fbm(p / 4.6, r_ / 3.8, q / 4.6 + ix, 2); fine = .28 * fbm(p / 1.25, r_ / 1.0, q / 1.25, 2)
    # (gullies worn down its faces, deep and sharp; and a finer break of splinters and flakes between them)
    gully = 2.6 * k * (1 - sm(0, .42, np.abs(vn(p / 11 + 3 + .3 * warp, r_ / 60, q / 11)))) * sm(-.5, .3, vn(p / 26, r_ / 30, q / 26 + 7)); rib = .95 * k * (1 - sm(0, .5, np.abs(vn(p / 3.6, r_ / 22, q / 3.6 + .2 * warp)))); w3 = w1 * .8 + r_ * .55; fl1, fl2, fl3 = np.floor(w3 / 1.9), np.floor((w2 * .9 - r_ * .3) / 1.6), np.floor(r_ / 2.7 + .3 * w2 / 2.7); flake = (hsh(fl1, fl2, fl3) - .5) * .62
    d = d + big + med + fine + setb + block + groove + crack + gully + rib + flake; D[b] = d; del p, q, r_, warp, bed, big, med, fine
    # (nothing further out than the first ones stood: the picture, the way and the boat's gaps between them are measured to those)
    lim = (R * 1.2 if kind != "pillar" else R * 1.32); D = smax(D, np.sqrt(X * X + Z * Z) - lim, 1.5)
    hold = D.copy() # ---- how far the rock is, coarse: everywhere round it (2 m), and at the boat's height (.5 m)
    def lin(P): q = np.clip((P - [x[0], x[0], y[0]]) / h, 0, np.array(D.shape) - 1.001); i = q.astype(int); f = q - i; return sum(hold[i[..., 0] + a, i[..., 1] + b_, i[..., 2] + c] * (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b_ else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2]) for a in (0, 1) for b_ in (0, 1) for c in (0, 1))
    g3, gy3 = np.arange(-ext, ext + 2, 2.0), np.arange(SEA - 1, top + 2, 2.0); G3 = lin(np.stack(np.meshgrid(g3, g3, np.minimum(gy3, y[-1]), indexing="ij"), -1)); g2 = np.arange(-ext, ext + .5, .5); G2 = np.maximum(*(lin(np.stack(np.meshgrid(g2, g2, [SEA + v], indexing="ij"), -1))[..., 0] for v in (.25, 1.1))); q8 = lambda v: np.clip(np.round(v * 10), -127, 127).astype(np.int8)
    # ---- the skin: surface nets
    s = D < 0; C = np.zeros([n - 1 for n in s.shape], np.uint8)
    for a in (0, 1):
        for b_ in (0, 1):
            for e in (0, 1): C += s[a:nx - 1 + a, b_:nx - 1 + b_, e:ny - 1 + e]
    cells = np.argwhere((C > 0) & (C < 8)); idx = -np.ones(C.shape, np.int32); idx[tuple(cells.T)] = np.arange(len(cells)); acc = np.zeros((len(cells), 3), f32); cnt = np.zeros(len(cells), f32)
    for ax in range(3):
        o1_, o2_ = [i for i in range(3) if i != ax]
        for a in (0, 1):
            for b_ in (0, 1):
                p = cells.copy(); p[:, o1_] += a; p[:, o2_] += b_; q = p.copy(); q[:, ax] += 1; fa, fb = D[tuple(p.T)], D[tuple(q.T)]; m = (fa < 0) != (fb < 0); t = np.where(m, fa / np.where(m, fa - fb, 1), 0); v = p.astype(f32); v[:, ax] += t; acc[m] += v[m]; cnt[m] += 1
    V = acc / cnt[:, None]; Q = []
    for ax in range(3):
        o1_, o2_ = (ax + 1) % 3, (ax + 2) % 3; sl = [slice(None)] * 3; sl[ax] = slice(0, -1); aa = s[tuple(sl)]; sl[ax] = slice(1, None); bb = s[tuple(sl)]; e = np.argwhere(aa != bb); e = e[(e[:, o1_] > 0) & (e[:, o2_] > 0) & (e[:, o1_] < s.shape[o1_] - 1) & (e[:, o2_] < s.shape[o2_] - 1)]; fl = aa[tuple(e.T)]
        def cell(i, j_): p = e.copy(); p[:, o1_] -= i; p[:, o2_] -= j_; return idx[tuple(p.T)]
        q = np.stack([cell(1, 1), cell(0, 1), cell(0, 0), cell(1, 0)], -1); q[~fl] = q[~fl][:, ::-1]; Q.append(q)
    V, Q = V * h + [x[0], x[0], y[0]], np.concatenate(Q); Q = Q[(V[Q][:, :, 2] > SEA - 2.6).all(1)]
    par = np.arange(len(V))  # (only what hangs together with the main body, or stands as a block of some size)
    while True:
        m = par[Q].min(1); p2 = par.copy(); [np.minimum.at(p2, Q[:, i], m) for i in range(4)]; p2 = p2[p2]
        if (p2 == par).all(): break
        par = p2
    cnt = np.bincount(par[Q[:, 0]], minlength=len(V)); foot = np.full(len(V), 1e9); np.minimum.at(foot, par, V[:, 2]); keep = (cnt > 60) & (foot < SEA - .5); Q = Q[keep[par[Q[:, 0]]]]; u, inv = np.unique(Q, return_inverse=True); V = V[u]; Q = inv.reshape(-1, 4)
    return dict(V=V, Q=Q, D=hold, x=x, y=y, h=h, ext=ext, G3=q8(G3), G2=q8(G2), spec=spec)

def thin(V, Q, faces):
    me = bpy.data.meshes.new("r"); me.vertices.add(len(V)); me.vertices.foreach_set("co", V.reshape(-1).astype(f32)); me.loops.add(Q.size); me.loops.foreach_set("vertex_index", Q.reshape(-1).astype(np.int32)); me.polygons.add(len(Q)); me.polygons.foreach_set("loop_start", np.arange(0, Q.size, 4, dtype=np.int32)); me.update(calc_edges=True); o = bpy.data.objects.new("r", me); bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new("d", "DECIMATE"); m.ratio = min(1, faces / (len(Q) * 2)); m.use_collapse_triangulate = True; me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); W = np.empty(len(me.vertices) * 3, f32); me.vertices.foreach_get("co", W); me.calc_loop_triangles(); T = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("vertices", T); bpy.data.objects.remove(o); return W.reshape(-1, 3).astype(np.float64), T.reshape(-1, 3)
def order(V, T): # (nearby triangles together, corners numbered as they're first used: it packs far smaller)
    c = V[T].mean(1); g = ((c - V.min(0)) / (np.ptp(V, axis=0).max() + 1e-6) * 1023).astype(np.int64); k = np.zeros(len(T), np.int64)
    for b in range(10): k |= sum(((g[:, a] >> b) & 1) << (3 * b + a) for a in range(3))
    T = T[np.argsort(k)]; fl = T.reshape(-1); u, first = np.unique(fl, return_index=True); o = u[np.argsort(first)]; inv = np.empty(len(V), np.int64); inv[o] = np.arange(len(o)); return o, inv[T]

head, blob = [], bytearray(); area = lambda s: (s[2] * 2 * (s[3] or 85) + s[2] ** 2) ** .72; tot = sum(area(s) for s in ROCKS)
def put(a): global blob; at = len(blob); blob += a.tobytes(); blob += b"\0" * (-len(blob) % 4); return at
for i, spec in enumerate(ROCKS):
    if i % OF != PART: continue  # (made in several parts side by side; join.py puts them together)
    r = make(i, spec); want = int(FACES * area(spec) / tot); V, T = thin(r["V"], r["Q"], want); D, h, x, y = r["D"], r["h"], r["x"], r["y"]
    def lin(F, P): q = np.clip((P - [x[0], x[0], y[0]]) / h, 0, np.array(F.shape[:3]) - 1.001); j = q.astype(int); f = q - j; return sum(F[j[:, 0] + a, j[:, 1] + b, j[:, 2] + c] * (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2]) for a in (0, 1) for b in (0, 1) for c in (0, 1))
    e = h * .9; N = np.stack([lin(D, V + np.eye(3)[a] * e) - lin(D, V - np.eye(3)[a] * e) for a in range(3)], -1); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    # its shade: how closed in each spot is, near (cracks, ledges) and far (gullies), feeling outward through the solid
    ao = np.zeros(len(V)); k = np.arange(40); yy = 1 - 2 * (k + .5) / 40; q = np.sqrt(1 - yy * yy); wt = np.zeros(len(V))
    for l in np.stack([q * np.cos(k * 2.39996), q * np.sin(k * 2.39996), yy], -1):
        w = np.maximum(0, N @ l); o = np.ones(len(V))
        for t in (.5, 1.1, 2.2, 4.5, 9): o = np.minimum(o, np.clip(lin(D, V + N * .25 + l * t) / (t * .45) + .35, t / 14, 1))
        ao += w * o; wt += w
    ao /= wt; cr = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); fl = (cr * N[T[:, 0]]).sum(1).mean() < 0; T = T[:, ::-1] if fl else T
    od, T = order(V, T); V, N, ao = V[od], N[od], ao[od]; lo, hi = V.min(0), V.max(0); P = np.round((V - lo) / (hi - lo) * 65535).astype(np.uint16); hw = np.maximum.accumulate(np.concatenate([[-1], T.reshape(-1)[:-1]])) + 1; code = (hw - T.reshape(-1)).astype(np.uint32); assert (code >= 0).all()
    dP = np.diff(P.astype(np.int32), axis=0, prepend=0).astype(np.uint16)  # (each corner from the one before)
    head.append(dict(a=spec[0], c=spec[1], r=spec[2], kind=spec[4], nv=len(V), nt=len(T), lo=[float(v) for v in lo], hi=[float(v) for v in hi], pos=[put(dP[:, a]) for a in range(3)], nrm=[put(np.round(N[:, a] * 127).astype(np.int8)) for a in range(3)], ao=put(np.round(np.clip(ao, 0, 1) * 255).astype(np.uint8)), idx=put(code), ext=float(r["ext"]), n3=[r["G3"].shape[0], r["G3"].shape[2]], g3=put(r["G3"]), n2=r["G2"].shape[0], g2=put(r["G2"])))
    print("shape", spec, "h", h, "skin", len(r["V"]), "faces", len(T), "corners", len(V), "shade %.2f" % ao.mean(), "top %.1f" % hi[2], flush=True)
j = json.dumps(head, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); open(os.path.join(OUT, f"lake-{PART}.bin"), "wb").write(np.array([len(j)], np.uint32).tobytes() + j + bytes(blob)); print("faces", sum(q["nt"] for q in head), "bytes", len(blob))
