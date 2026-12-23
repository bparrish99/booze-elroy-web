# The little lava island behind the museum's (THE SUN PANEL): basalt columns, as lava sets by the sea, stepping down into the water round the black surface.
# Run by Blender (see README.md here): blender -b --factory-startup --python-exit-code 1 --python isle.py -- <work folder>
# Leaves isle.bin and lava-n.png (read by src/beachsun.js, in its own frame: x is s, toward where the sun goes down; y over the sea; z is w).
# THE BLACK SURFACE, THE GLASS, THE STEPS, THE PIER AND THE CHAIR ARE src/beachsun.js's AND DO NOT MOVE. No rock may stand higher than top() says: that is the first rock's own outline, open toward the sun. Deterministic.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
A = 12 * pi / 180; fx, fz = np.sin(A), np.cos(A); H, RT, DECK, S0, S1 = 3.6, 3.35, 1.5, -6.56, -3.2  # (beachsun.js's)
RR = lambda a: 6.6 * (1 + .07 * np.sin(2 * a + 1) + .05 * np.sin(3 * a + 4) + .03 * np.sin(7 * a)); ramp = lambda s: DECK + (H - DECK) * np.clip((s - S0) / (S1 - S0), 0, 1); CH = 1.12  # (CH: half the way cut in for the steps)
def shore(s, w): return RR(np.arctan2(s * fz + w * fx, s * fx - w * fz + 1e-6))
def top(s, w):
    r = np.hypot(s, w); y = (shore(s, w) - r) / .72; y = y if y > 0 else y * .55; y = min(y, H + .32 * sm(RT, RT + .7, r) * sm(2.4, -1.5, s))
    if s < S1 + .15 and s > S0 - .25 and abs(w) < 1.95: y = max(y, ramp(s) + .40)
    return y
r = np.random.RandomState(21); P = []; D = .60
for j in range(-18, 19):
    for i in range(-18, 19): x, z = (i + .5 * (j % 2)) * D, j * D * .866; P.append([x + r.uniform(-.17, .17), z + r.uniform(-.17, .17)])
P = np.array(P); P = P[np.hypot(P[:, 0], P[:, 1]) < 10.2]
def clip(poly, n, d):  # (keep n . p <= d)
    out = []; m = len(poly)
    for i in range(m):
        a, b = poly[i], poly[(i + 1) % m]; da, db = a @ n - d, b @ n - d
        if da <= 0: out.append(a)
        if da * db < 0: out.append(a + (b - a) * da / (da - db))
    return np.array(out) if len(out) > 2 else None
def cells(P):
    C = []
    for p in P:
        q = p + np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]]) * 1.2; near = np.argsort(((P - p) ** 2).sum(1))[1:15]
        for k in near:
            n = P[k] - p; q = clip(q, n, n @ (P[k] + p) / 2)
            if q is None: break
        C.append(q)
    return C
def middle(q): x, y = q[:, 0], q[:, 1]; X, Y = np.roll(x, -1), np.roll(y, -1); c = x * Y - X * y; a = c.sum() / 2; return np.array([((x + X) * c).sum(), ((y + Y) * c).sum()]) / (6 * a), abs(a)
for _ in range(2): P = np.array([middle(q)[0] for q in cells(P)])
C = cells(P); hts = np.zeros(len(P)); tiers = r.uniform(0, 1, len(P))
for k, (s, w) in enumerate(P):
    y = top(s, w); ed = np.hypot(s, w) < RT + .62; bank = s < S1 + .15 and abs(w) < 1.95; hts[k] = min(y - (.0 if y < .2 else r.uniform(0, .07) if ed or bank else r.uniform(0, .75) * min(1, y / 1.2)), top(s, w))
rock = Part(); GLASS = []
def flare(V):  # (the columns lean out as they go down, all together, so they still fit; not by the steps and the pier)
    s, y, w = V[:, 0], V[:, 1], V[:, 2]; k = .030 * np.clip(H - y, 0, 6) ** 1.5 * sm(-3.4, -1.2, s) - .05 * sm(-3.4, -1.2, s) * np.clip(H - y, 0, 2); rr = np.hypot(s, w) + 1e-6; return np.stack([s + s / rr * k, y, w + w / rr * k], -1)
def column(poly, y0, y1, seed, tilt=.05, M=None, bev=.022, lay=True):
    q = np.random.RandomState(seed); c, area = middle(poly)
    if area < .012: return
    if ((np.roll(poly[:, 0], -1) - poly[:, 0]) * (np.roll(poly[:, 1], -1) + poly[:, 1])).sum() > 0: poly = poly[::-1]
    keep = [poly[0]]
    for v in poly[1:]:
        if np.linalg.norm(v - keep[-1]) > .07: keep.append(v)
    if np.linalg.norm(keep[0] - keep[-1]) < .07: keep.pop()
    poly = np.array(keep); n = len(poly)
    if n < 3: return
    R0 = np.sqrt(area / pi); poly = c + (poly - c) * (1 - .010 / R0); b = min(bev * q.uniform(.7, 1.6), .25 * min(np.linalg.norm(np.roll(poly, -1, 0) - poly, axis=1))); O, NO, U = [], [], []; run_ = q.uniform(0, 5)
    for i in range(n): a, d = poly[i], poly[(i + 1) % n]; e = (d - a) / np.linalg.norm(d - a); nn = np.array([e[1], -e[0]]); nn = nn if nn @ (a - c) > 0 else -nn; L = np.linalg.norm(d - a); O += [a + e * b, d - e * b]; NO += [nn, nn]; U += [run_ + b, run_ + L - b]; run_ += L
    O, NO, U = np.array(O), np.array(NO), np.array(U); m = 2 * n; js = []; y = y1 - q.uniform(.25, .9)
    while y > max(y0 + .15, -.35) and lay: js.append(y); y -= q.uniform(.35, 1.1)
    tl = q.normal(0, tilt, 2) if y1 > .1 else np.zeros(2); rings = [(y0, 0, 0, 0)]; sh = np.zeros(2)
    for y in js[::-1]: g = q.uniform(.008, .02); rings += [(y - .018, 0, 0, 0), (y, g, 0, 0), (y + .018, 0, 0, 0)]
    rings += [(y1 - b * .9, 0, 1, 0), (y1, b * 1.1, 1, 1)]; V, N, T, UV, W = [], [], [], [], []; glass = q.rand()
    for (y, ins, t, up) in rings:
        for i in range(m): p = O[i] - NO[i] * ins; h = y + (min(0, (p - c) @ tl - abs(tl).sum() * R0) if t else 0); V.append([p[0], h, p[1]]); N.append([NO[i][0] * (.35 if up else 1), 1. if up else 0, NO[i][1] * (.35 if up else 1)]); UV.append([U[i], h]); W.append(glass)
    for j in range(len(rings) - 1):
        for i in range(m): a, d = j * m + i, j * m + (i + 1) % m; T += [[a, a + m, d], [d, a + m, d + m]]
    k0 = len(V); up_ = unit(np.array([-tl[0], 1., -tl[1]])); dome = q.uniform(-.03, 0)
    for f in (1., .55):
        for i in range(m): p = c + (O[i] - NO[i] * b * 1.1 - c) * f; h = y1 + min(0, (p - c) @ tl - abs(tl).sum() * R0) + (dome * .7 if f < 1 else 0) + (-abs(q.normal(0, .006)) if f < 1 else 0); V.append([p[0], h, p[1]]); N.append(up_ if f == 1 else unit(up_ + q.normal(0, .05, 3))); UV.append([p[0] + seed * .37, p[1]]); W.append(glass)
    V.append([c[0], y1 - abs(tl).sum() * R0 + dome, c[1]]); N.append(up_); UV.append([c[0] + seed * .37, c[1]]); W.append(glass)
    for i in range(m): a, d = k0 + i, k0 + (i + 1) % m; T += [[a, a + m, d], [d, a + m, d + m], [a + m, len(V) - 1, d + m]]
    V, N, T = np.array(V), np.array(N, float), np.array(T); cr = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); fl = (cr * (N[T[:, 0]] + N[T[:, 1]] + N[T[:, 2]])).sum(1) < 0; T[fl] = T[fl][:, ::-1]
    if M is not None: V, N = V @ M[0].T + M[1], N @ M[0].T
    else: V = flare(V)
    tone = q.uniform(.75, 1.25); rock.add(V, unit(N), T, np.ones(3) * tone, np.array(UV) / 1.6, np.array(W))
cnt = 0
for k, p in enumerate(P):
    q = C[k]; rad = np.hypot(*p)
    if q is None or rad > shore(*p) + 2.1: continue
    nb = np.argsort(((P - p) ** 2).sum(1))[1:8]; low = min(min(hts[nb]), hts[k]) - .35; low = max(min(low, hts[k] - .4), -3.4); low = -3.2 if rad > shore(*p) - 1.0 else low; parts = []
    u = p / max(rad, 1e-6); lim = q @ u
    if rad < RT - .45: continue
    if lim.min() < RT + .03: q = clip(q, -u, -(RT + .03)) ; low = min(low, H - 1.2)
    if q is None: continue
    if p[0] < S1 + .3:  # (the way up: cut along its sides; inside it only what holds the steps)
        for sd in (-1, 1): o = clip(q, np.array([0, -sd]), -CH); parts += [(o, min(top(p[0], sd * max(abs(p[1]), CH + .25)), hts[k] if abs(p[1]) > CH else 9), min(low, ramp(p[0]) - .8))] if o is not None else []
        o = clip(q, np.array([0, 1]), CH); o = clip(o, np.array([0, -1]), CH) if o is not None else None
        if o is not None: parts.append((o, min(ramp(p[0]) - .42 if p[0] > S0 - .1 else .55, hts[k]), min(low, .0)))
    else: parts = [(q, hts[k], low)]
    for (o, h, l) in parts: column(o, min(l, h - .3), h, 1000 + k); cnt += 1
# the seat under the surface: a dark wall behind the columns, so no gap shows through; broken drums in the shallows and on the ledges
n = 48; V = [[np.cos(a) * (RT + .06), y, np.sin(a) * (RT + .06)] for y in (H - .16, 1.) for a in np.linspace(0, 2 * pi, n + 1)]; N = [[np.cos(a), 0, np.sin(a)] for _ in range(2) for a in np.linspace(0, 2 * pi, n + 1)]; T = [t for i in range(n) for t in ([i, i + 1, i + n + 1], [i + 1, i + n + 2, i + n + 1])]; rock.add(V, N, T, [.4, .4, .4], np.array(V)[:, :2] / 1.6, .5); q = np.random.RandomState(77); done = 0
hexa = lambda R: np.array([[np.cos(a) * R * q.uniform(.86, 1.1), np.sin(a) * R * q.uniform(.86, 1.1)] for a in np.arange(6) * pi / 3 + q.uniform(-.12, .12, 6)])
for i in range(400):
    if done > 46: break
    a = q.uniform(0, 2 * pi); s, w = np.cos(a), np.sin(a); R_ = shore(s, w); d = R_ + q.uniform(-1.5, .9); s, w = s * d, w * d
    if s < -4.2 and abs(w) < 2.3: continue
    big = q.uniform(.12, .27) * (1.15 if d > R_ - .3 else .8); y = max(top(s, w) - .30, -.5) if d < R_ else -.18 - .35 * (d - R_); L = big * q.uniform(1.2, 3.0); lie = q.rand() < .7; m = rot(0, q.uniform(0, 6.3), 0) @ rot(pi / 2 + q.normal(0, .22) if lie else q.normal(0, .3), 0, q.normal(0, .15)); lift = big * .62 if lie else L * .3
    if y + lift + (big * 1.2 + L * .25 if lie else L * .55 + big * .4) > H - .3: continue
    v = np.array([[s, y + lift, w]]); column(hexa(big), -L / 2, L / 2, 5000 + i, .16, (m, flare(v)[0]), .03, False); done += 1
PARTS = dict(isle=rock.done()); V = PARTS["isle"]["V"]; hi = V[(V[:, 0] > 2.4)][:, 1].max(); print("isle columns", cnt, "drums", done, "highest toward the sun", round(float(hi), 3), "of", H, "highest", round(float(V[:, 1].max()), 3)); by = V[:, 0] < S1 + .75; assert hi <= H + 1e-6 and V[~by][:, 1].max() <= H + .33 and V[by][:, 1].max() <= H + .44  # (beside the steps' head the first rock's banks stood that high too: behind you as you face the glass)
ins = (np.hypot(V[:, 0], V[:, 2]) < RT - .001) & (V[:, 1] > H - .15); assert not ins.any(), ins.sum()
shade(PARTS, ["isle"], 1.1, -3.6); pack(PARTS, "isle.bin")
# ---- its face: shells and ripples where the glass has broken, pits where gas was, chisel marks across the columns
n_ = 512; S = 1.6; U, Vv = np.meshgrid((np.arange(n_) + .5) / n_, (np.arange(n_) + .5) / n_)
def cups(u, v, pu, pv, seed, tilt=.5):
    r = np.random.RandomState(seed); cx, cy, ga, gb, o = (r.rand(pv, pu) for _ in range(5)); x, y = u * pu, v * pv; i, j = np.floor(x).astype(int), np.floor(y).astype(int); best = np.full(x.shape, 1e9); rad = np.zeros(x.shape)
    for dj in (-1, 0, 1):
        for di in (-1, 0, 1): a, b = (i + di) % pu, (j + dj) % pv; dx, dy = x - i - di - cx[b, a], y - j - dj - cy[b, a]; q = dx * dx + dy * dy; h = q + tilt * ((ga[b, a] - .5) * dx + (gb[b, a] - .5) * dy) * 2 + .25 * o[b, a]; k = h < best; best = np.where(k, h, best); rad = np.where(k, np.sqrt(q), rad)
    return best, rad
def soft_(lam, seed): k = 2 * pi * np.fft.fftfreq(n_, S / n_); kk = np.sqrt(k[None] ** 2 + k[:, None] ** 2); q = np.fft.ifft2(np.fft.fft2(np.random.RandomState(seed).randn(n_, n_)) * np.exp(-((kk - 2 * pi / lam) / (pi / lam)) ** 2)).real; return q / q.std()
c1, r1 = cups(U, Vv, 9, 8, 1); c2, r2 = cups(U, Vv, 26, 24, 2); _, p1 = cups(U, Vv, 60, 60, 3); pits = sm(.30, .12, p1) * sm(.3, 1.1, soft_(.5, 4)); H_ = .016 * c1 + .0016 * np.sin(r1 * 46) * sm(.1, .5, r1) + .0045 * c2 + .0016 * soft_(.10, 5) + .0007 * soft_(.02, 6) - .0045 * pits + .0002 * np.sin(Vv * 2 * pi * 34 + 1.2 * soft_(.4, 7)) * sm(-.3, .8, soft_(.6, 8))  # (the chisel marks faint: strong, the tops looked like sawn wood)
d = S / n_; gx = (np.roll(H_, -1, 1) - np.roll(H_, 1, 1)) / (2 * d); gy = (np.roll(H_, -1, 0) - np.roll(H_, 1, 0)) / (2 * d); nn = np.stack([-gx, -gy, np.ones_like(gx)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True); im = bpy.data.images.new("l", n_, n_, alpha=False); im.colorspace_settings.name = "Non-Color"; p = np.ones((n_, n_, 4), f32); p[..., :3] = nn * .5 + .5; im.pixels.foreach_set(p.reshape(-1)); im.filepath_raw = os.path.join(OUT, "lava-n.png"); im.file_format = "PNG"; im.save()
