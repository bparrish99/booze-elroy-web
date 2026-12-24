# The cove: the round hollow behind the cliff's face, the arched passage into it, and the cliff's face round its mouth, carved as ONE solid (no two sheets to sew together).
# Run by Blender: blender -b --factory-startup --python-exit-code 1 --python cove.py -- <work folder> [faces, 60000]
# The hollow's air comes out of the running game (cove-air.bin: README.md here), so its plants, water, light and walking all fit it; the face is the very sheet cliff.py builds (which leaves a
# hole here, the pieces overlapping by .4 m on the same surface). Leaves cove.glb: corner colors are shade, how far it faces up, how much sky it sees, how much it is the cliff's own face.
import bpy, sys, os, json, struct, ast, numpy as np
from mathutils import kdtree
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "cliff.py")).read(); body = ast.parse(src).body; run = lambda n: exec(compile(ast.Module([n], []), "cliff.py", "exec"), globals()); stop = next(i for i, n in enumerate(body) if "read_factory_settings" in (ast.get_source_segment(src, n) or "") and isinstance(n, ast.Expr))
for n in body[:stop]: run(n)
for n in body[stop:]:
    if (isinstance(n, ast.FunctionDef) and n.name in ("smooth_n", "shade", "out", "order")) or (isinstance(n, ast.Assign) and getattr(n.targets[0], "id", "") in ("S", "STR", "HOLE")): run(n)
FACES = int(A[1]) if len(A) > 1 else 60000; J = json.load(open(os.path.join(OUT, "cove.json"))); G, X0, Y0, Z0, FY = J["d"], J["x0"], J["y0"], J["z0"], J["FY"]; NX, NZ, NY = J["nx"], J["nz"], J["ny"]
air = np.fromfile(os.path.join(OUT, "cove-air.bin"), f32).reshape(NX, NZ, NY).astype(np.float64); land = np.fromfile(os.path.join(OUT, "cove-land.bin"), f32).reshape(NX, NZ).astype(np.float64)
gx, gz, gy = X0 + np.arange(NX) * G, Z0 + np.arange(NZ) * G, Y0 + np.arange(NY) * G; bpy.ops.wm.read_factory_settings(use_empty=True)

# ---- the cliff's face here, as how far out (z) it stands at each x and height
sa, sb, ds, dy = HOLE["of"]; P, N, Sg, Yg, d = build(sa, sb, ds, dy); c = np.where((Sg[:, 0] > HOLE["s"][0] - 25) & (Sg[:, 0] < HOLE["s"][1] + 25))[0]; Pc = P[c]; Xi, Zi = np.stack([[np.interp(gy, q[:, 2], q[:, 0]), np.interp(gy, q[:, 2], -q[:, 1])] for q in Pc]).transpose(1, 0, 2)
Zf = np.empty((NX, NY)); Nf = np.empty((NX, NY, 3)); Nc = np.stack([np.stack([np.interp(gy, q[:, 2], n[:, a]) for a in range(3)], -1) for q, n in zip(Pc, N[c])]); Sx = np.empty((NX, NY))
for k in range(NY):
    o = np.argsort(Xi[:, k]); Zf[:, k] = np.interp(gx, Xi[o, k], Zi[o, k]); Sx[:, k] = np.interp(gx, Xi[o, k], Sg[c, 0][o])
    for a in range(3): Nf[:, k, a] = np.interp(gx, Xi[o, k], Nc[o, k, a])
front = gz[None, :, None] - Zf[:, None, :]; m = (gy > FY + 5) & (gy < 22); near_ = (np.abs(gx - 12.8) < 4); hol = np.where(air > 0, gz[None, :, None], -99).max(1); th = (Zf - hol)[near_][:, m]; print("shape rock between the cliff's face and the hollow, over the passage: least", th.min(), "median", np.median(th))
k_ = .5; h_ = np.maximum(k_ - np.abs(air - front), 0) / k_; F = np.maximum(air, front) + h_ * h_ * k_ * .25  # (one body of air; the arch's edge a little worn)

def tri(V, i): return V[i[0], i[1], i[2]]
def sample(V, p):
    q = np.stack([(p[:, 0] - X0) / G, (p[:, 1] - Z0) / G, (p[:, 2] - Y0) / G]); q = np.clip(q, 0, np.array(V.shape[:3])[:, None] - 1.001); i = q.astype(int); f = q - i; r = 0
    for a in (0, 1):
        for b in (0, 1):
            for e in (0, 1): w = (f[0] if a else 1 - f[0]) * (f[1] if b else 1 - f[1]) * (f[2] if e else 1 - f[2]); v = V[i[0] + a, i[1] + b, i[2] + e]; r = r + (w[:, None] * v if v.ndim > 1 else w * v)
    return r
def grad(V): return np.stack(np.gradient(V, G), -1)
# ---- surface nets: a corner in every cell the rock's skin passes through, a face over every edge it crosses. (x, z, y) order
def nets(F):
    s = F > 0; C = np.zeros((NX - 1, NZ - 1, NY - 1), np.uint8)
    for a in (0, 1):
        for b in (0, 1):
            for e in (0, 1): C += s[a:NX - 1 + a, b:NZ - 1 + b, e:NY - 1 + e]
    cells = np.argwhere((C > 0) & (C < 8)); idx = -np.ones(C.shape, np.int64); idx[tuple(cells.T)] = np.arange(len(cells)); acc = np.zeros((len(cells), 3)); cnt = np.zeros(len(cells))
    for ax in range(3):
        o1, o2 = [i for i in range(3) if i != ax]
        for a in (0, 1):
            for b in (0, 1):
                p = cells.copy(); p[:, o1] += a; p[:, o2] += b; q = p.copy(); q[:, ax] += 1; fa, fb = tri(F, p.T), tri(F, q.T); m = (fa > 0) != (fb > 0); t = np.where(m, fa / np.where(m, fa - fb, 1), 0); v = p.astype(float); v[:, ax] += t; acc[m] += v[m]; cnt[m] += 1
    V = acc / cnt[:, None]; Q = []
    for ax in range(3):
        o1, o2 = (ax + 1) % 3, (ax + 2) % 3; sl = [slice(None)] * 3; sl[ax] = slice(0, -1); a = s[tuple(sl)]; sl[ax] = slice(1, None); b = s[tuple(sl)]; e = np.argwhere(a != b); e = e[(e[:, o1] > 0) & (e[:, o2] > 0) & (e[:, o1] < F.shape[o1] - 1) & (e[:, o2] < F.shape[o2] - 1)]; fl = a[tuple(e.T)]
        def cell(i, j): p = e.copy(); p[:, o1] -= i; p[:, o2] -= j; return idx[tuple(p.T)]
        q = np.stack([cell(1, 1), cell(0, 1), cell(0, 0), cell(1, 0)], -1); q[fl] = q[fl][:, ::-1]; Q.append(q)
    return np.stack([X0 + V[:, 0] * G, Z0 + V[:, 1] * G, Y0 + V[:, 2] * G], -1), np.concatenate(Q)
V, Q = nets(F); gF = grad(F)
for _ in range(3): f, g = sample(F, V), sample(gF, V); V -= np.clip(f / np.maximum((g * g).sum(1), .2), -.08, .08)[:, None] * g  # (onto the skin exactly)
ff, fa_, up_ = sample(front, V), sample(air, V), sample(land[..., None].repeat(2, 2), V * [1, 1, 0] + [0, 0, Y0]); sx = sample(Sx[:, None, :].repeat(2, 1), np.stack([V[:, 0], np.full(len(V), Z0), V[:, 2]], -1))
# kept: the hollow and the passage, up to the turf, down to under the sand; of the cliff's face, only the piece round the mouth
s0, s1, yt = HOLE["s"][0] - .4, HOLE["s"][1] + .4, HOLE["y"] + .4; face = fa_ < ff - .02; ok = np.where(face, (sx > s0) & (sx < s1) & (V[:, 2] < yt), V[:, 2] < up_ + .15) & (V[:, 2] > FY - 1.75); V[:, 2] = np.where(face, V[:, 2], np.minimum(V[:, 2], up_ + .05)); Q = Q[ok[Q].all(1)]
# (only what hangs together with the passage: no stray bubbles)
par = np.arange(len(V))
while True:
    m = par[Q].min(1); p2 = par.copy(); [np.minimum.at(p2, Q[:, i], m) for i in range(4)]; p2 = p2[p2]
    if (p2 == par).all(): break
    par = p2
big = np.bincount(par[Q[:, 0]]).argmax(); Q = Q[par[Q[:, 0]] == big]; u, inv = np.unique(Q, return_inverse=True); V = V[u]; Q = inv.reshape(-1, 4); print("shape skin", len(V), "corners", len(Q), "faces")
B = np.stack([V[:, 0], -V[:, 1], V[:, 2]], -1); me = bpy.data.meshes.new("cove"); me.vertices.add(len(B)); me.vertices.foreach_set("co", B.reshape(-1).astype(f32)); me.loops.add(Q.size); me.loops.foreach_set("vertex_index", Q.reshape(-1).astype(np.int32)); me.polygons.add(len(Q)); me.polygons.foreach_set("loop_start", np.arange(0, Q.size, 4, dtype=np.int32)); me.update(calc_edges=True); o = bpy.data.objects.new("cove", me); bpy.context.scene.collection.objects.link(o)
V, T = light(o, FACES); bpy.data.objects.remove(o); W = np.stack([V[:, 0], -V[:, 1], V[:, 2]], -1)  # (W: x, z, height)
# ---- which way each corner looks: the cliff's own smooth way on its face, the rock's a little blurred inside
b = F
for ax in range(3): b = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 2, "edge"), [.06, .24, .4, .24, .06], "valid"), ax, b)
gi = sample(grad(b), W); gi /= np.linalg.norm(gi, axis=1, keepdims=True) + 1e-9; nf = sample(Nf[:, None].repeat(2, 1), np.stack([W[:, 0], np.full(len(W), Z0), W[:, 2]], -1)); fr = sample(front, W); mo = sm(-1.5, -.12, fr); Ni = np.stack([gi[:, 0], -gi[:, 1], gi[:, 2]], -1); w = (sm(-.5, -.06, fr) * sm(.1, .5, gi[:, 1]))[:, None]; Nn = Ni * (1 - w) + nf * w; Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-9
cr = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); ag = (cr * Ni[T[:, 0]]).sum(1); print("shape faces turned right", (ag > 0).mean()); T = T if (ag > 0).mean() > .5 else T[:, ::-1]
# ---- how much sky each corner sees (as beachnook.js skyOf, but through the rock itself), and the shade of its cracks
solid = (F < -.03) & (gy[None, None] < land[..., None]); solid[:, gz > 2.8] = False
def hit(p): i = np.round((p - [X0, Z0, Y0]) / G).astype(int); inn = ((i >= 0) & (i < [NX, NZ, NY])).all(1); r = np.zeros(len(p), bool); r[inn] = solid[tuple(i[inn].T)]; return r
st = W + gi * .22; i = np.arange(56); y = 1 - (i + .5) / 56; q = np.sqrt(1 - y * y); a = i * 2.39996; DI = np.stack([q * np.cos(a), q * np.sin(a), y], -1); sky = np.zeros(len(W)); wt = np.zeros(len(W))
for l in DI:
    k = .25 + np.maximum(0, gi @ l); go = np.ones(len(W), bool); t = .1
    while t < 34 and go.any(): j = np.where(go)[0]; go[j[hit(st[j] + l * t)]] = False; t += .14 + t * .03
    wt += k; sky += k * go
sky /= wt; ao = np.zeros(len(W)); y = 1 - 2 * (np.arange(64) + .5) / 64; q = np.sqrt(1 - y * y); a = np.arange(64) * 2.39996; aw = np.zeros(len(W))
for l in np.stack([q * np.cos(a), q * np.sin(a), y], -1):
    k = np.maximum(0, gi @ l); go = np.ones(len(W)); j = np.where(k > 0)[0]
    for t in (.12, .3, .5, .75, 1.05, 1.4): h = hit(st[j] + l * t); go[j[h]] = np.minimum(go[j[h]], t / 1.7)
    aw += k; ao += k * go
ao /= aw
def soften(a, n):
    for _ in range(n): s_, c_ = a * 2, np.full(len(a), 2.0); [(np.add.at(s_, T[:, i], a[T[:, j]]), np.add.at(c_, T[:, i], 1)) for i in range(3) for j in range(3) if i != j]; a = s_ / c_
    return a
sky, ao = soften(sky, 2), soften(ao, 1)
sh = [dict(V=V, T=T), dict(V=P[c][::2, ::3].reshape(-1, 3), T=None)]; n, m_ = P[c][::2, ::3].shape[:2]; ix = np.arange(n * m_).reshape(n, m_); q = np.stack([ix[:-1, :-1], ix[1:, :-1], ix[1:, 1:], ix[:-1, 1:]], -1).reshape(-1, 4); cc = sh[1]["V"][q].mean(1); s_q = Sg[c][::2, ::3].reshape(-1)[q].mean(1); q = q[~((s_q > s0) & (s_q < s1) & (cc[:, 2] < yt))]; sh[1]["T"] = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); shade(sh); ao = ao * (1 - mo) + sh[0]["ao"] * mo
up = sm(.66, .93, smooth_n(np.stack([V[:, 0], V[:, 2], -V[:, 1]], -1), T)[:, 1]); print("shape sky seen: floor of the hollow", np.median(sky[(W[:, 2] < FY + 2) & (W[:, 1] < -7)]), "halfway", np.median(sky[(np.abs(W[:, 2] - 13) < 2) & (W[:, 1] < -7)]))
od, T2 = order(V, T); out([dict(V=V[od], N=Nn[od], T=T2, s=None, ao=ao[od], c=np.stack([ao, up, sky, mo], -1)[od], name="cove")], "cove.glb"); print("faces", len(T2), "corners", len(od))
