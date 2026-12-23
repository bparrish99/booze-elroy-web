# What falling water is made of, as a picture: 4 m across by 1.6 seconds of water going over the edge (down the picture = let go earlier), joining itself on every side. Water falls in
# clots with a hard bright front and a tail torn off behind, not in even stripes. Red: the big clots and ropes; green: the fine threads; blue: beads and drops.
# The game (src/beachfall.js) lays it by how long each bit has been falling, so it stretches as it speeds up. blender -b --python water.py -- <work folder> [size, 1024]
import bpy, sys, os, numpy as np
A = sys.argv[sys.argv.index("--") + 1:]; OUT = A[0]; N = int(A[1]) if len(A) > 1 else 1024; R = np.random.RandomState(3); f32 = np.float32
def comets(count, wide, long, power, wig):
    a = np.zeros((N, N), f32)
    for _ in range(count):
        w, l = R.uniform(*wide) * N, R.uniform(*long) * N; x0, y0 = R.uniform(0, N), R.uniform(0, N); p, q = R.uniform(0, 6.28), R.uniform(.6, 1.6); g = R.uniform(.35, 1) ** power; hw, up, dn = int(w * 3 + wig * N + 2), int(l * 3 + 2), int(w * 1.5 + 2); xs = np.arange(int(x0) - hw, int(x0) + hw + 1); ys = np.arange(int(y0) - up, int(y0) + dn + 1); X, Y = np.meshgrid(xs, ys); t = (y0 - Y) / l  # (t: how far up its tail)
        mid = x0 + wig * N * np.sin(t * q + p) * np.clip(t, 0, 3) * .5; ww = w * (.55 + .45 * np.exp(-np.clip(t, 0, 9) * 1.2)); s = np.exp(-((X - mid) / ww) ** 2) * np.where(t > 0, np.exp(-t * 1.25), np.exp(-(t * l / (w * .55 + 1)) ** 2)) * g; np.add.at(a, (Y % N, X % N), s.astype(f32))
    return a
big = comets(170, (.012, .045), (.05, .22), 1.2, .010) + .6 * comets(520, (.004, .012), (.04, .20), 1, .006); fine = comets(3600, (.0010, .0032), (.03, .16), 1, .003); bead = comets(9000, (.0010, .0026), (.0015, .010), 1.5, 0)
def fit(a, hi): l = np.percentile(a, 18); a = np.clip((a - l) / (np.percentile(a, hi) - l), 0, 9); return a / (1 + .35 * a) * 1.35
P = np.ones((N, N, 4), f32); P[..., 0], P[..., 1], P[..., 2] = fit(big, 90), fit(fine, 92), fit(bead, 97); P = np.clip(P, 0, 1); im = bpy.data.images.new("water", N, N, alpha=False); im.colorspace_settings.name = "Non-Color"; im.pixels.foreach_set(P[::-1].reshape(-1)); im.filepath_raw = os.path.join(OUT, "water.png"); im.file_format = "PNG"; im.save(); print("water", P[..., :3].reshape(-1, 3).mean(0))
