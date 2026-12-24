# The breaking waves' foam: the lace left lying on the water (8.3 m), the light the ripples throw on the bottom, the boiling whitewater (4 m); all join themselves on every side.
# Run by Blender (see README.md here): blender -b --factory-startup --python-exit-code 1 --python water.py -- <work folder>
# Leaves water-lace.png (red the foam's height, a threshold raised through it tears it: src/beachfoam.js; green fine bubbles; blue the light), water-churn.png (red and green which way it
# faces, blue its height), water-ao.png (red its shade, green soft patches). Deterministic.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tile import *
n = 1024
def bil(F, x, y):  # (F at x, y in pixels, repeating)
    i, j = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32); a, b = (x - i).astype(f32), (y - j).astype(f32); m = len(F) - 1; i0, j0, i1, j1 = i & m, j & m, (i + 1) & m, (j + 1) & m; return (F[j0, i0] * (1 - a) + F[j0, i1] * a) * (1 - b) + (F[j1, i0] * (1 - a) + F[j1, i1] * a) * b
def heap(x, y, m):  # (how many floating specks lie on each spot)
    i, j = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32); a, b = x - i, y - j; q = 0
    for di, dj, w in ((0, 0, (1 - a) * (1 - b)), (1, 0, a * (1 - b)), (0, 1, (1 - a) * b), (1, 1, a * b)): q = q + np.bincount(((j + dj) % m * m + (i + di) % m).ravel(), w.ravel(), m * m)
    return q.reshape(m, m) * m * m / x.size
def slope(F): return (np.roll(F, -1, 1) - np.roll(F, 1, 1)) / 2, (np.roll(F, -1, 0) - np.roll(F, 1, 0)) / 2
# ---- the lace: foam floats; water wells up in places and sinks along the lines between, so what floats is swept into threads and knots, as on a real sea. Four million specks of it, carried
S = 8.3; px = n / S; N = 2048; PULL, SWIRL = 1.05, .10; g = (np.arange(N, dtype=f32) + .5) * n / N; x, y = np.meshgrid(g, g); st = 16
A = [[noise(n, S, lam, 40 + 7 * k + e, .45) * lam * lam * w for e in (0, 1, 2)] for k, (lam, w) in enumerate(((1.5, .050), (.62, .060), (.27, .055)))]; C = [noise(n, S, 1.1, 90 + e, .6) for e in (0, 1)]
for s in range(st):
    t = s / st * 2; e = int(t); f = t - e; P = sum(a[e] * (1 - f) + a[min(e + 1, 2)] * f for a in A) * px * px; q = (C[0] * (1 - s / st) + C[1] * s / st) * px * .05; ux, uy = slope(P); cx, cy = slope(q * px); k = PULL / (slope(ux)[0] + slope(uy)[1]).std(); w = SWIRL * px / np.hypot(cx, cy).std(); vx, vy = ux * k - cy * w, uy * k + cx * w; x, y = x + bil(vx.astype(f32), x, y) / st, y + bil(vy.astype(f32), x, y) / st
D = heap(x, y, n); L = np.log(D + .04); L = blur(L, S / n * .8, S); r = np.empty(n * n); r[np.argsort(L, axis=None)] = np.linspace(0, 1, n * n); lace = r.reshape(n, n); print("water lace: specks", N * N, "thickest", round(float(D.max()), 1))
def bubbles(m, seed):  # (small rings: 0 in a bubble's middle, 1 on the wall between two)
    q = np.random.RandomState(seed); cx, cy = q.rand(m, m), q.rand(m, m); U, V = np.meshgrid((np.arange(n) + .5) / n * m, (np.arange(n) + .5) / n * m); i, j = np.floor(U).astype(int), np.floor(V).astype(int); a = np.full((n, n), 9.); b = a.copy()
    for dj in (-1, 0, 1):
        for di in (-1, 0, 1): d = np.hypot(U - i - di - cx[(j + dj) % m, (i + di) % m], V - j - dj - cy[(j + dj) % m, (i + di) % m]); b = np.where(d < a, a, np.minimum(b, d)); a = np.minimum(a, d)
    return 1 - np.clip((b - a) * 1.6, 0, 1)
bub = bubbles(64, 5) * .55 + bubbles(150, 6) * .45
# ---- the light on the bottom: sunlight through a rippled top, bent and gathered (each ray followed down)
g = (np.arange(3072, dtype=f32) + .5) * n / 3072; x, y = np.meshgrid(g, g); E = sum(noise(n, S, lam, 130 + k, .4) * w for k, (lam, w) in enumerate(((1.15, 1.), (.6, .34), (.3, .10)))); ux, uy = slope(E * px * px * .042); ux, uy = ux.astype(f32), uy.astype(f32); I = heap(x - bil(ux, x, y), y - bil(uy, x, y), n); I = blur(I, S / n * .7, S); caus = np.clip((I - .75) / 3.4, 0, 1) ** .8; caus = np.clip(np.maximum(caus, 1.0 * blur(caus, .030, S) / .34), 0, 1); print("water light: mean", caus.mean().round(3), "brightest", I.max().round(1))
png("water-lace.png", np.stack([lace, bub, caus], -1))
# ---- the whitewater: heaps on heaps, each blob with smaller ones on its back, stirred
S = 4.0; px = n / S; H = noise(n, S, 1.3, 201, .5) * .10 + noise(n, S, .6, 202, .5) * .05; q = np.random.RandomState(203)
for R, k in ((.26, .8), (.14, 1.), (.075, 1.), (.040, 1.), (.021, .9), (.011, .7)):
    m = int(np.ceil(R * px)); o = np.arange(-m, m + 1); X, Y = np.meshgrid(o / px, o / px)
    for _ in range(int(k * S * S / (pi * R * R))):
        r = R * q.uniform(.6, 1.15); c = np.sqrt(np.clip(1 - (X * X + Y * Y) / (r * r), 0, 1)); i, j = q.randint(0, n, 2); ix = np.ix_((o + j) % n, (o + i) % n); h = H[ix]; H[ix] = np.where(c > 0, np.maximum(h, H[j, i] - r * .52 + r * c * .95), h)
w1, w2 = noise(n, S, .8, 204, .5) * .10 * px, noise(n, S, .8, 205, .5) * .10 * px; X, Y = np.meshgrid(np.arange(n), np.arange(n)); H = bil(H.astype(f32), X + w1, Y + w2); H = blur(H, .0035, S); H -= blur(H, .55, S); H -= H.mean(); gx, gy = slope(H * px); L = np.sqrt(1 + gx * gx + gy * gy); lo, hi = np.percentile(H, [.3, 99.7]); print("water churn: from", lo.round(3), "to", hi.round(3), "m")
png("water-churn.png", np.stack([-gx / L * .5 + .5, -gy / L * .5 + .5, np.clip((H - lo) / (hi - lo), 0, 1)], -1)); ao = shade(H, S, .30); pat = np.clip(noise(n, S, 1.0, 210, .8) * .5 + .5, 0, 1); png("water-ao.png", np.stack([ao, pat, pat], -1)[::2, ::2]); print("water shade: mean", ao.mean().round(3))
