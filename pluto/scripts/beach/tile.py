# What sand.py and water.py are both made with: pictures that join themselves on every side, as heights in meters.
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
