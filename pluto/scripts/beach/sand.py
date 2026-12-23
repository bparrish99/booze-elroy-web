# The beach's sand up close: the wind's ripples (4.8 m), sand churned by feet and settled again (6 m), its grains (0.4 m); each joins itself on every side.
# Run by Blender (see README.md here): blender -b --factory-startup --python-exit-code 1 --python sand.py -- <work folder>
# Leaves sand-rip.png, sand-dim.png, sand-grain.png: red and green how steep it is across and along (0.5 level), blue its shade (grain: how light each grain is). Deterministic.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tile import *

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
