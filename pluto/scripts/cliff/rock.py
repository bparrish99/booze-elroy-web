# The beach's sandstone, sculpted: a wall 64 m wide and 32 m tall that joins itself on every side, as heights (meters out from the wall), color and shade.
# Run by Blender (see README.md here): blender -b --factory-startup --python-exit-code 1 --python rock.py -- <work folder> [size, 4096]
# Leaves in the work folder: rock-h.npy (the heights: cliff.py builds the cliff's shape from the same ones, so the picture lies exactly on the rock),
# rock-c.png (color, the shade of its cracks in it), rock-n.png (the way each spot faces). Deterministic.
import bpy, sys, os, numpy as np
A = sys.argv[sys.argv.index("--") + 1:]; OUT = A[0]; W = int(A[1]) if len(A) > 1 else 4096; HH = W // 2; TW, TH = 64.0, 32.0; PX = TW / W
f32 = np.float32

def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def pn(u, v, pu, pv, seed):
    """gradient noise, repeating after pu x pv cells; u, v in 0..1 over the tile; about -1..1"""
    r = np.random.RandomState(seed); a = r.rand(pv, pu) * 2 * np.pi; gx, gy = np.cos(a).astype(f32), np.sin(a).astype(f32); x, y = u * pu, v * pv; i, j = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32); f, g = (x - i).astype(f32), (y - j).astype(f32); i0, j0, i1, j1 = i % pu, j % pv, (i + 1) % pu, (j + 1) % pv
    d = lambda jj, ii, fx, fy: gx[jj, ii] * fx + gy[jj, ii] * fy; s, t = f * f * f * (f * (f * 6 - 15) + 10), g * g * g * (g * (g * 6 - 15) + 10); a0 = d(j0, i0, f, g); b0 = d(j0, i1, f - 1, g); a1 = d(j1, i0, f, g - 1); b1 = d(j1, i1, f - 1, g - 1)
    p = a0 + (b0 - a0) * s; q = a1 + (b1 - a1) * s; return (p + (q - p) * t) * 1.5
def fbm(u, v, pu, pv, o, seed, gain=.5): return sum(gain ** k * pn(u, v, pu * 2 ** k, pv * 2 ** k, seed + k) for k in range(o))
def cups(u, v, pu, pv, seed, tilt=.5, curv=1.0):
    """scallops as rock breaks: the lowest of a crowd of shallow tilted bowls: ridges between them, never a gap. In cells; also each spot's cell and how far to its middle"""
    r = np.random.RandomState(seed); cx, cy, ga, gb, o = (r.rand(pv, pu).astype(f32) for _ in range(5)); x, y = u * pu, v * pv; i, j = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32); best = np.full(x.shape, 1e9, f32); near = np.full(x.shape, 1e9, f32); idn = np.zeros(x.shape, f32)
    for dj in (-1, 0, 1):
        for di in (-1, 0, 1):
            a, b = (i + di) % pu, (j + dj) % pv; dx = (x - i - di).astype(f32) - cx[b, a]; dy = (y - j - dj).astype(f32) - cy[b, a]; q = dx * dx + dy * dy; h = curv * q + tilt * ((ga[b, a] - .5) * dx + (gb[b, a] - .5) * dy) * 2 + .25 * o[b, a]; best = np.minimum(best, h); k = q < near; near = np.where(k, q, near); idn = np.where(k, o[b, a], idn)
    return best, np.sqrt(near), idn
def blur(h, r):
    """(round the tile's edges)"""
    fy, fx = np.fft.fftfreq(h.shape[0], PX), np.fft.rfftfreq(h.shape[1], PX); return np.fft.irfft2(np.fft.rfft2(h) * np.exp(-2 * (np.pi * r) ** 2 * (fx[None] ** 2 + fy[:, None] ** 2)), s=h.shape).astype(f32)

U, V = np.meshgrid(((np.arange(W) + .5) / W).astype(f32), ((np.arange(HH) + .5) / HH).astype(f32)); X, Y = U * TW, V * TH  # (row 0 the bottom)
R = np.random.RandomState(11)
# ---- the beds: thick hard ones, thin soft ones between them worn back
th = []; hard = []
while sum(th) < TH - 3.2:
    th.append(R.choice([1.5, 2.3, 3.1, 4.0], p=[.3, .32, .25, .13]) * R.uniform(.85, 1.15)); hard.append(1)
    if R.rand() < .72: th.append(R.uniform(.28, .75)); hard.append(0)
th = np.array(th) * TH / sum(th); hard = np.array(hard); lo = np.concatenate([[0], np.cumsum(th)]); NB = len(th)
wob = .55 * fbm(U, V, 3, 1, 3, 30) + .07 * fbm(U, V, 26, 14, 3, 36); y = Y + wob
def curve(k, amp):  # (each bed's floor wanders on its own, so beds swell, thin and pinch out)
    q = np.zeros(W, f32); u = (np.arange(W) + .5) / W
    for o, n in enumerate((3, 7, 16, 38)): r = np.random.RandomState(500 + k * 7 + o).rand(n) * 2 - 1; i = np.floor(u * n).astype(int); f = u * n - i; f = f * f * (3 - 2 * f); q += .55 ** o * (r[i % n] * (1 - f) + r[(i + 1) % n] * f)
    return (q * amp).astype(f32)
FL = np.stack([lo[k] + curve(k, min(.42, .38 * min(th[k], th[k - 1]) + .12)) for k in range(NB)]); FL = np.maximum.accumulate(FL, 0); FL = np.concatenate([FL, FL[:1] + TH]); yy = FL[0] + (y - FL[0]) % TH; bed = np.zeros(X.shape, np.int32)
for k in range(1, NB): bed += yy >= FL[k]
col = np.broadcast_to(np.arange(W), X.shape); below, above = yy - FL[bed, col], FL[bed + 1, col] - yy
out = np.where(hard, R.uniform(-.05, .8, NB), R.uniform(-.8, -.35, NB)).astype(f32); vary = np.stack([curve(k + 60, .5) for k in range(NB)]); out = (out[:, None] * np.clip(1 + 1.3 * vary, .15, 1.7) + .35 * vary).astype(f32)  # (how far each stands out, here more, there less)
worn = sm(-.45, .5, fbm(U, V, 5, 4, 4, 48))  # (0 crisp, 1 worn smooth)
# ---- the joints: upright cracks, few and uneven; most beds' blocks run on for many meters
xw = X + .5 * fbm(U, V, 8, 12, 3, 40) + .09 * fbm(U, V, 50, 40, 2, 44); H = np.zeros_like(X); side = np.full_like(X, 9); jk = np.zeros_like(X); block = np.zeros_like(X)
for b in range(NB):
    m = bed == b
    if not m.any(): continue
    gap = th[b] * R.uniform(1.8, 3.2) if hard[b] else 3.5; n = max(5, int(round(TW / max(gap, 2.2)))); q = np.sort(R.uniform(0, TW, n)); lean = R.uniform(-.3, .3); xs = xw[m] + lean * below[m]; z = xs % TW; k = np.searchsorted(q, z, side="right") - 1; L = np.where(k < 0, q[-1] - TW, q[k % n]); k = k % n; Rr = np.where(k + 1 >= n, q[0] + TW, q[(k + 1) % n])
    a, c = z - L, Rr - z; s = np.minimum(a, c); deep = R.uniform(0, 1, n) ** 2.2; dk = np.where(a < c, deep[k], deep[(k + 1) % n]); amp = .22 if hard[b] else .1; o = R.uniform(-amp, amp, n); tx = R.uniform(-.05, .05, n) * hard[b]; ty = R.uniform(-.12, .06, n) * hard[b]
    soft = sm(0, .5, s); H[m] = out[b][col[m]] + o[k] * (.4 + .6 * soft) + tx[k] * np.clip(z - (L + Rr) / 2, -3, 3) + ty[k] * (below[m] - th[b] / 2); side[m] = s; jk[m] = dk; block[m] = (R.rand(n))[k]
hd = hard[bed].astype(f32); rag = .7 + .8 * sm(-.6, .6, fbm(U, V, 30, 20, 3, 50)); rag *= .7 + 1.3 * worn
round_ = lambda d, r: 1 - np.sqrt(np.clip(1 - (1 - np.clip(d / r, 0, 1)) ** 2, 0, 1))  # (a quarter round: 1 at the edge, 0 inside)
H -= hd * .40 * round_(above, .5 * rag) + hd * .10 * round_(below, .12 * rag)  # (the tops worn round, the undersides still sharp)
H -= (.02 + .34 * jk * hd) * round_(side, (.06 + .36 * jk) * rag) + .26 * jk * (1 - .6 * worn) * np.exp(-(side / (.015 + .06 * jk)) ** 2)
# ---- the great joints: long cracks down through several beds, the rock on one side standing forward of the other
rm = np.random.RandomState(52)
for c in range(19):
    x0, y0, half, d, w, st = rm.uniform(0, TW), rm.uniform(0, TH), rm.uniform(2.5, 8), rm.uniform(.12, .6), rm.uniform(.03, .14), rm.uniform(-.55, .55); e = (X + .7 * pn(U, V, 3, 5, 700 + c) + .16 * pn(U, V, 20, 24, 720 + c) + rm.uniform(-.12, .12) * (Y - y0) - x0 + TW / 2) % TW - TW / 2; dy = np.abs((Y - y0 + TH / 2) % TH - TH / 2); k = sm(half, half * .55, dy)
    H -= k * d * np.exp(-(e / w) ** 2) + k * .5 * d * np.exp(-np.abs(e) / .35); H += k * st * np.sign(e) * np.exp(-np.abs(e) / 2.6) * .5
# ---- a few great clefts from top to bottom, where whole slabs have come away
cl = np.zeros_like(X)
for c, w, d in ((5, .5, .9), (17.5, .9, 1.25), (27, .35, .7), (38.5, .7, 1.1), (47, .4, .8), (58, 1.0, 1.0)): e = np.abs((X + 1.7 * pn(U, V, 2, 4, int(c * 7)) + .5 * fbm(U, V, 9, 10, 3, int(c * 9)) - c + TW / 2) % TW - TW / 2); k = np.clip(1.5 * pn(U, V, 3, 5, int(c * 11)) + .45, 0, 1); cl = np.maximum(cl, k * d * np.exp(-(e / (w * (.7 + .8 * worn))) ** 1.4))
H -= cl; H += .30 * fbm(U, V, 14, 8, 3, 60)
# ---- scars: hollows meters wide where slabs broke off, straight across the beds
c0, _, _ = cups(U + .02 * pn(U, V, 9, 6, 64), V + .02 * pn(U, V, 9, 6, 65), 13, 5, 62, .9, .9); H += .62 * (np.clip(c0, 0, 1.1) - .4)
# ---- how it breaks: scallops and chips, big and small; hard beds more than soft
c1, _, _ = cups(U, V, 52, 34, 70, .55, .9); c2, _, id2 = cups(U + .004 * pn(U, V, 40, 20, 76), V, 170, 100, 72, .6, .9); ch = sm(-.35, .35, fbm(U, V, 12, 8, 3, 74)); H += hd * (.24 * (c1 - .3) + .075 * ch * (c2 - .3)) + (1 - hd) * .035 * (c2 - .3)
# ---- the layers in each bed, some of them slantwise (old dunes), the soft beds flaking
r1 = np.random.RandomState(80).rand(4096).astype(f32); lam1 = lambda q: (lambda i, f: r1[i % 4096] * (1 - f) + r1[(i + 1) % 4096] * f)(np.floor(q).astype(np.int64), (lambda f: f * f * (3 - 2 * f))((q - np.floor(q)).astype(f32))) * 2 - 1
sl = (np.random.RandomState(81).choice([0, 0, .16, -.2, .28], NB) * hard)[bed]; q = below + sl * (X % 8 - 4) * 1.0 + .1 * fbm(U, V, 16, 10, 3, 82) + bed * 13.7; lam = lam1(q * 9) * .6 + lam1(q * 23 + 300) * .4; lk = sm(-.3, .45, fbm(U, V, 9, 7, 3, 84)); H += np.where(hard[bed] == 1, .034 * lk, .075) * lam
# ---- small round hollows, in crowds, in two or three of the beds
_, f1, idh = cups(U + .003 * pn(U, V, 60, 30, 92), V, 150, 96, 90); tf = hd * sm(.42, .75, fbm(U, V, 5, 6, 3, 94)); hole = tf * sm(.6, .1, f1 / (.45 + .8 * idh)); H -= .13 * hole
# ---- the grain
g1 = fbm(U, V, 220, 110, 3, 100, .6); g2 = np.random.RandomState(101).rand(HH, W).astype(f32) - .5; g2 = blur(g2, PX * .8); g2 /= g2.std(); H += .012 * g1 + .0016 * g2; H = H.astype(f32); print("height", H.min(), H.max(), H.std())
np.save(os.path.join(OUT, "rock-h.npy"), H[::2, ::2] if W > 2048 else H)

# ---- the way each spot faces (x along the wall, y up, z out)
def png(name, a, srgb):
    im = bpy.data.images.new(name, a.shape[1], a.shape[0], alpha=False, float_buffer=False); im.colorspace_settings.name = "sRGB" if srgb else "Non-Color"; p = np.ones((*a.shape[:2], 4), f32); p[..., :3] = a; im.pixels.foreach_set(p.reshape(-1)); im.filepath_raw = os.path.join(OUT, name); im.file_format = "PNG"; im.save(); return im
Hs = blur(H, PX * .7); gx = (np.roll(Hs, -1, 1) - np.roll(Hs, 1, 1)) / (2 * PX); gy = (np.roll(Hs, -1, 0) - np.roll(Hs, 1, 0)) / (2 * PX); lim = 2.6; k = np.sqrt(gx ** 2 + gy ** 2); s = lim * np.tanh(k / lim) / np.maximum(k, 1e-6); gx, gy = gx * s, gy * s; n = np.stack([-gx, -gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); png("rock-n.png", n * .5 + .5, False)

# ---- its shade: the wall as a real shape, 2 million faces, how much sky each spot sees (Cycles)
def shade():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = "CYCLES"; pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "OPTIX"; pr.get_devices()
    for d in pr.devices: d.use = d.type == "OPTIX"
    sc.cycles.device = "GPU"; sc.cycles.samples = 48; w = bpy.data.worlds.new("w"); sc.world = w; w.light_settings.distance = 2.6
    st = W // 2048 or 1; h = blur(H, PX)[::st, ::st]; m = 64; h = np.pad(h, m, "wrap"); nr, nc = h.shape; d = PX * st; gx_, gy_ = np.meshgrid((np.arange(nc) - m) * d, (np.arange(nr) - m) * d); P = np.stack([gx_, gy_, h], -1).astype(f32); idx = np.arange(nr * nc, dtype=np.int32).reshape(nr, nc); Q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new("wall"); me.vertices.add(nr * nc); me.vertices.foreach_set("co", P.reshape(-1)); me.loops.add(Q.size); me.loops.foreach_set("vertex_index", Q.reshape(-1)); me.polygons.add(len(Q)); me.polygons.foreach_set("loop_start", np.arange(0, Q.size, 4, dtype=np.int32)); uv = me.uv_layers.new(name="uv"); u = np.stack([(gx_ + d / 2) / TW, (gy_ + d / 2) / TH], -1).astype(f32).reshape(-1, 2)[Q.reshape(-1)]
    uv.data.foreach_set("uv", u.reshape(-1)); me.update(calc_edges=True); me.shade_smooth(); o = bpy.data.objects.new("wall", me); sc.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    im = bpy.data.images.new("ao", 2048, 1024, float_buffer=True); im.colorspace_settings.name = "Non-Color"; mt = bpy.data.materials.new("m"); mt.use_nodes = True; t = mt.node_tree.nodes.new("ShaderNodeTexImage"); t.image = im; mt.node_tree.nodes.active = t; me.materials.append(mt); sc.render.bake.margin = 0; bpy.ops.object.bake(type="AO"); a = np.empty(2048 * 1024 * 4, f32); im.pixels.foreach_get(a); a = a.reshape(1024, 2048, 4)[..., 0]
    if W != 2048: k = W // 2048; a = np.repeat(np.repeat(a, k, 0), k, 1)
    return np.clip(blur(a, PX * 1.2), 0, 1)
ao = shade(); print("shade", ao.min(), ao.mean())

# ---- its color: each bed its own sandstone, its layers' stripes, rust soaked in, black streaks down from the ledges, pale where it's freshly broken
pal = np.array([[.56, .335, .19], [.62, .40, .235], [.47, .255, .15], [.66, .455, .29], [.52, .29, .165]], f32); rc = np.random.RandomState(120); base = pal[np.where(hard, rc.randint(0, 5, NB), 2)] * np.where(hard, 1, .72)[:, None] * rc.uniform(.92, 1.08, NB)[:, None]; C = base[bed].astype(f32)
C *= (1 + .16 * (block - .5) + .13 * lam * (.4 + .6 * lk) + .10 * fbm(U, V, 7, 5, 4, 122) + .09 * g1 + .05 * np.clip(g2, -2, 2))[..., None]
rust = sm(.05, .75, fbm(U, V, 11, 9, 4, 126)); C *= 1 - rust[..., None] * np.array([.10, .27, .40], f32); pale = sm(.62, .86, id2) * ch * hd; C += pale[..., None] * np.array([.05, .05, .045], f32)
fall = sm(.10, .62, fbm(U + .002 * pn(U, V, 30, 8, 131), V, 46, 2, 3, 130) + .35 * pn(U, V, 9, 4, 133)) * sm(-.25, .35, pn(U, V, 8, 5, 134)); C *= 1 - .52 * fall[..., None] * np.array([.94, 1, 1.02], f32)  # (desert varnish)
rel = H - blur(H, .16); C *= (1 + np.clip(1.5 * rel, -.22, .20))[..., None]; C *= (.24 + .76 * np.clip((ao - .12) / .80, 0, 1) ** 1.15)[..., None]
C = np.clip(C, .004, .95); print("color", C.reshape(-1, 3).mean(0)); C = np.where(C < .0031308, C * 12.92, 1.055 * C ** (1 / 2.4) - .055); png("rock-c.png", C, True)
