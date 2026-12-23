# The beach's sand up close: the wind's ripples (4.8 m), sand churned by feet and settled again (6 m), its grains (0.4 m); each joins itself on every side.
# Run by Blender (see README.md here): blender -b --factory-startup --python-exit-code 1 --python sand.py -- <work folder>
# Leaves sand-rip.png, sand-dim.png, sand-grain.png: red and green how steep it is across and along (0.5 level), blue its shade (grain: how light each grain is). Deterministic.
import bpy, sys, os, numpy as np
OUT = sys.argv[sys.argv.index("--") + 1:][0]; f32 = np.float32; pi = np.pi
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def freq(n, size): k = 2 * pi * np.fft.fftfreq(n, size / n); return k[None], k[:, None]
def noise(n, size, lam, seed, wide=.5):
    """soft random hills about lam meters across, repeating; -1..1 or so"""
    kx, ky = freq(n, size); k = np.sqrt(kx ** 2 + ky ** 2); k0 = 2 * pi / lam; f = np.fft.fft2(np.random.RandomState(seed).randn(n, n)) * np.exp(-((k - k0) / (wide * k0)) ** 2); q = np.fft.ifft2(f).real; return q / q.std() * .5
def blur(h, r, size): kx, ky = freq(len(h), size); return np.fft.ifft2(np.fft.fft2(h) * np.exp(-(kx ** 2 + ky ** 2) * r * r / 2)).real
def shade(H, size, dist):
    """how much sky each spot sees: the surface laid out as a real shape (Cycles)"""
    n = len(H); m = n // 16; d = size / n; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = "CYCLES"; pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "OPTIX"; pr.get_devices()
    for q in pr.devices: q.use = q.type == "OPTIX"
    sc.cycles.device = "GPU"; sc.cycles.samples = 64; w = bpy.data.worlds.new("w"); sc.world = w; w.light_settings.distance = dist; h = np.pad(H, m, "wrap"); N = len(h); X, Y = np.meshgrid((np.arange(N) - m) * d, (np.arange(N) - m) * d); P = np.stack([X, Y, h], -1).astype(f32); ix = np.arange(N * N, dtype=np.int32).reshape(N, N); Q = np.stack([ix[:-1, :-1], ix[:-1, 1:], ix[1:, 1:], ix[1:, :-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new("s"); me.vertices.add(N * N); me.vertices.foreach_set("co", P.reshape(-1)); me.loops.add(Q.size); me.loops.foreach_set("vertex_index", Q.reshape(-1)); me.polygons.add(len(Q)); me.polygons.foreach_set("loop_start", np.arange(0, Q.size, 4, dtype=np.int32)); uv = me.uv_layers.new(name="uv"); uv.data.foreach_set("uv", (np.stack([X + d / 2, Y + d / 2], -1) / size).astype(f32).reshape(-1, 2)[Q.reshape(-1)].reshape(-1)); me.update(calc_edges=True); me.shade_smooth(); o = bpy.data.objects.new("s", me); sc.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    im = bpy.data.images.new("ao", n, n, float_buffer=True); im.colorspace_settings.name = "Non-Color"; mt = bpy.data.materials.new("m"); mt.use_nodes = True; t = mt.node_tree.nodes.new("ShaderNodeTexImage"); t.image = im; mt.node_tree.nodes.active = t; me.materials.append(mt); sc.render.bake.margin = 0; bpy.ops.object.bake(type="AO"); a = np.empty(n * n * 4, f32); im.pixels.foreach_get(a); return np.clip(blur(a.reshape(n, n, 4)[..., 0].astype(float), d, size), 0, 1)
def png(name, a): im = bpy.data.images.new(name, a.shape[1], a.shape[0], alpha=False, float_buffer=False); im.colorspace_settings.name = "Non-Color"; p = np.ones((*a.shape[:2], 4), f32); p[..., :3] = a; im.pixels.foreach_set(p.reshape(-1)); im.filepath_raw = os.path.join(OUT, name); im.file_format = "PNG"; im.save()
def save(name, H, size, lim, b): d = size / len(H); gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / (2 * d); gy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) / (2 * d); print(name, "steepest", np.abs(gx).max().round(2), np.abs(gy).max().round(2), "usual", gy.std().round(3)); png(name, np.stack([np.clip(gx / lim, -1, 1) * .5 + .5, np.clip(gy / lim, -1, 1) * .5 + .5, b], -1))

# ---- the wind's ripples: a pattern that grows by itself, as ripples do (the Swift-Hohenberg equation, held to lie across the wind), so they fork, end and join like real ones
n, S, LAM = 1024, 4.8, .115; kx, ky = freq(n, S); k0 = 2 * pi / LAM; q2 = (kx ** 2 + ky ** 2) / k0 ** 2; L = .32 - (1 - q2) ** 2 - .30 * (kx / k0) ** 2; dt = .6; u = np.random.RandomState(1).randn(n, n) * .1; bend = noise(n, S, 1.6, 2, .5)  # (held only loosely across the wind: held hard, they ran unbroken for meters, like corduroy: the owner's "pants-y")
for i in range(70): f = np.fft.fft2(u + dt * (-u ** 3 + .10 * u * bend)); u = np.fft.ifft2(f / (1 - dt * L) * (q2 < 9)).real
u /= np.abs(u).max(); from_y = (np.arange(n)[:, None] + u * .20 * LAM / S * n + bend * .10 * LAM / S * n) % n; j = np.floor(from_y).astype(int); f = from_y - j; c = np.arange(n)[None]; u = u[j % n, c] * (1 - f) + u[(j + 1) % n, c] * f  # (leaning over, steeper on the lee side)
u = blur(u, .013, S); alive = sm(-.35, .55, noise(n, S, .75, 21, .7)) * (.55 + .45 * sm(-.5, .5, noise(n, S, .28, 22, .7)))  # (soft hollows; dying away and starting again every step or so)
H = .0060 * u * alive + .0040 * noise(n, S, .6, 5) + .0011 * noise(n, S, .16, 23, .7) + .00022 * noise(n, S, .03, 6); save("sand-rip.png", H, S, .6, shade(H * 1.4, S, .12))
# ---- churned: thousands of dents, each with its rim, the older ones slumped
S = 6.0; H = np.zeros((n, n)); d = S / n; r = np.random.RandomState(7); G = (np.arange(-40, 41)) * d; X, Y = np.meshgrid(G, G)
for k in range(2600):
    if k in (1000, 1800, 2300): H = blur(H, .022, S)
    a = r.uniform(0, 2 * pi); R = r.uniform(.035, .085); e = r.uniform(1, 1.9); x, y = X * np.cos(a) + Y * np.sin(a), -X * np.sin(a) + Y * np.cos(a); q = np.sqrt((x / e) ** 2 + y ** 2) / R * (1 + .15 * np.sin(3 * np.arctan2(y, x) + a * 5)); dent = -R * .19 * np.exp(-q ** 2.6 * .8) + R * .075 * np.exp(-((q - 1.35) / .33) ** 2); i, j = r.randint(0, n, 2); H[np.ix_((np.arange(-40, 41) + j) % n, (np.arange(-40, 41) + i) % n)] += dent
H = blur(H, .009, S) + .004 * noise(n, S, .7, 8) + .0005 * noise(n, S, .035, 9); save("sand-dim.png", H, S, .8, shade(H * 1.2, S, .2))
# ---- the grains: each its own tone, most honey and pale, a few dark, a few bits of shell
n, S = 512, .4; r = np.random.RandomState(11); m = 170; cx, cy, tone, hh = (r.rand(m, m) for _ in range(4)); U, V = np.meshgrid((np.arange(n) + .5) / n * m, (np.arange(n) + .5) / n * m); i, j = np.floor(U).astype(int), np.floor(V).astype(int); best = np.full((n, n), 9.); T = np.zeros((n, n)); HG = np.zeros((n, n))
for dj in (-1, 0, 1):
    for di in (-1, 0, 1): a, b = (i + di) % m, (j + dj) % m; q = np.hypot(U - i - di - cx[b, a], V - j - dj - cy[b, a]); k = q < best; best = np.where(k, q, best); T = np.where(k, tone[b, a], T); HG = np.where(k, hh[b, a], HG)
col = .50 + .16 * (T - .5) - .34 * (T < .035) + .30 * (T > .975); H = .0011 * (np.sqrt(np.clip(1 - best ** 2, 0, 1)) * .7 + .6 * HG) + .0009 * noise(n, S, .03, 12); col += .05 * noise(n, S, .05, 13); save("sand-grain.png", blur(H, S / n * .7, S), S, 1.0, np.clip(col, 0, 1))
