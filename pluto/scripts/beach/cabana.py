# The beach's cabana: teak with worn round edges, canvas on its frame, cushions blown up and a throw let fall by Blender's cloth, curtains in gathers; the shade of all of it on itself.
# Run by Blender (see README.md here): blender -b --factory-startup --python-exit-code 1 --python cabana.py -- <work folder>
# Leaves cabana.bin (read by src/beachcabana2.js), teak-c.png, teak-n.png (1 m along the grain by 0.5 m, joining itself), weave-n.png. Deterministic.
# The cabana's own frame, as src/beachcabana.js has it: x across, y up, z out to sea; the same places and sizes (the seats, the walking and the posts depend on them).
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
PH, HALF, POST, TOP, APEX = .18, 2.2, 1.95, 3.85, 4.95; E = POST + .32; EAVE = TOP + .06
dbW, dbD = 2.1, 1.45; dbZ = -POST + .5 + dbD / 2; dbY = PH + .32; TB = (1.45, -.75)
def throw():
    """a throw let fall over the bed's corner"""
    clean(); nx, nz = 46, 64; w, l = .78, 1.75; V, F = [], []; r = np.random.RandomState(3); a = .16; ca, sa = np.cos(a), np.sin(a)
    for j in range(nz + 1):
        for i in range(nx + 1): x, z = (i / nx - .5) * w, (j / nz - .5) * l; x, z = x * ca + z * sa, -x * sa + z * ca; V.append([-.56 + x + .02 * np.sin(z * 9), dbY + .26 + .015 * np.sin(x * 14 + 1) + r.uniform(-.003, .003), dbZ + .62 + z])
    for j in range(nz):
        for i in range(nx): k = j * (nx + 1) + i; F.append([k, k + nx + 1, k + nx + 2, k + 1])
    def box(c, s, bev):
        bpy.ops.mesh.primitive_cube_add(size=1, location=tuple(to_b(np.array(c, float)))); o = bpy.context.object; o.scale = (s[0], s[2], s[1]); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); m = o.modifiers.new("b", "BEVEL"); m.width = bev; m.segments = 4; cm = o.modifiers.new("c", "COLLISION"); o.collision.thickness_outer = .012; o.collision.cloth_friction = 25; return o
    box((0, dbY + .1, dbZ), (dbW, .2, dbD), .06); box((0, PH + .15, dbZ), (dbW + .1, .3, dbD + .1), .012); box((0, PH - .25, 0), (6, .5, 6), .01); o = mesh("throw", V, F); md = o.modifiers.new("c", "CLOTH"); c = md.settings; c.quality = 10; c.mass = .25; c.tension_stiffness = c.compression_stiffness = 12; c.shear_stiffness = 4; c.bending_stiffness = .12; c.air_damping = 1.5; md.collision_settings.collision_quality = 5; md.collision_settings.use_self_collision = True; md.collision_settings.self_distance_min = .008
    P, N, _ = run(o, 110); T = tris(F); print("throw", P.min(0).round(2), P.max(0).round(2)); return P, smooth(P, T), T, nx, nz
PIL = [pillow(.68, .62, .24, 26, 1, 5.), pillow(.68, .62, .25, 26, 2, 7.), pillow(.46, .40, .19, 20, 3, 6.), pillow(.60, .30, .20, 22, 4, 7.)]
TH = throw()

# ================ the teak
teak, cloth, canvas, sheer, loun, pad = (Part() for _ in range(6)); DARK = .72
z = -HALF + .075
for i in range(29): board(teak, (0, PH - .02 + R.uniform(-.0015, .0015), -HALF + .08 + i * .152), (HALF * 2, .04, .143), 0, R.uniform(-.0006, .0006), 0, 1., .005, 16)
for s in (-1, 1): board(teak, (0, (PH - .3) / 2, s * (HALF + .01)), (HALF * 2 + .08, PH + .28, .045), tint=DARK, b=.007, seg=12); board(teak, (s * (HALF + .01), (PH - .3) / 2, 0), (.045, PH + .28, HALF * 2 - .03), tint=DARK, b=.007, seg=12)
for k in range(3): board(teak, (0, .06, HALF + .10 + k * .118), (1.6, .035, .108), b=.006, seg=6)
for s in (-1, 1): board(teak, (s * .72, -.07, HALF + .22), (.06, .22, .34), tint=DARK, b=.006)
for sx in (-1, 1):
    for sz in (-1, 1):
        x, zz = sx * POST, sz * POST; board(teak, (x, (TOP + PH) / 2, zz), (.125, TOP - PH + .1, .125), b=.014, seg=22, tint=.96); board(teak, (x, PH + .055, zz), (.185, .11, .185), tint=DARK, b=.012); board(teak, (x, PH + .125, zz), (.155, .03, .155), tint=DARK, b=.009)
        for ax in (0, 1):  # (a brace, curved by three straight pieces, from the post up to each beam)
            for k in range(4):
                a0, a1 = k / 4 * pi / 2, (k + 1) / 4 * pi / 2; r = .46; p0, p1 = np.array([r * (1 - np.cos(a0)), r * np.sin(a0)]), np.array([r * (1 - np.cos(a1)), r * np.sin(a1)]); m = (p0 + p1) / 2; d = p1 - p0; L = np.hypot(*d) + .018; an = np.arctan2(d[1], d[0]); y = TOP - .07 - r + m[1]; o = .055 + m[0]
                if ax == 0: board(teak, (x - sx * o, y, zz), (L, .05, .04), 0, 0, an if sx < 0 else pi - an, .95, .007)
                else: board(teak, (x, y, zz - sz * o), (.04, .05, L), (-an if sz < 0 else pi + an), 0, 0, .95, .007)
        for h in (.03, -.03): lathe(teak, (x + sx * .064, TOP - .0 + h, zz), [[.0, .004], [.009, .003], [.011, 0]], 8, .35)
for s in (-1, 1): board(teak, (0, TOP, s * POST), (POST * 2 + .3, .14, .07), b=.012, seg=12); board(teak, (s * POST, TOP + .002, 0), (.07, .138, POST * 2 + .3), b=.012, seg=12)
for sx in (-1, 1):
    for sz in (-1, 1): a = np.array([sx * (E - .04), EAVE - .035, sz * (E - .04)]); b = np.array([0, APEX - .05, 0]); d = b - a; L = np.linalg.norm(d); yaw = np.arctan2(d[0], d[2]); pit = -np.arcsin(d[1] / L); m = rot(0, yaw, 0) @ rot(pit, 0, 0); board(teak, (0, 0, 0), (.05, .065, L), tint=.9, b=.008, seg=8, M=(m, (a + b) / 2))
lathe(teak, (0, APEX - .34, 0), [[0, 0], [.05, .01], [.075, .06], [.075, .26], [.05, .3], [.03, .33], [.035, .37], [.06, .40], [.072, .45], [.06, .5], [.03, .535], [.018, .56], [.022, .585], [.012, .61], [0, .615]], 18, .85)
# the daybed: panelled base on short turned feet, a slatted back; the mattress with its piping
for s in (-1, 1): board(teak, (0, PH + .19, dbZ + s * (dbD / 2 + .02)), (dbW + .1, .20, .045), tint=.9, b=.01, seg=10); board(teak, (s * (dbW / 2 + .02), PH + .19, dbZ), (.045, .20, dbD - .01), tint=.9, b=.01, seg=8)
board(teak, (0, PH + .295, dbZ), (dbW + .14, .022, dbD + .13), tint=1., b=.008, seg=10)
for sx in (-1, 1):
    for sz in (-1, 1): lathe(teak, (sx * (dbW / 2 - .02), PH, dbZ + sz * (dbD / 2 - .02)), [[.03, 0], [.034, .02], [.028, .035], [.044, .07], [.044, .1]], 12, .8)
BZ = dbZ - dbD / 2 - .035; TL = .16
for s in (-1, 1): board(teak, (s * (dbW / 2 + .02), PH + .52, BZ - .03), (.06, .92, .05), -TL * .35, 0, 0, .95, .01, 6)
for k, h in enumerate((.98, .60)): board(teak, (0, PH + h - (.02 if k else 0), BZ - .03 - (h - .52) * .056), (dbW + .1, .085 if not k else .06, .04), -TL * .35, 0, 0, .95, .01, 10)
for i in range(15): board(teak, (-dbW / 2 + .10 + i * (dbW - .2) / 14, PH + .78, BZ - .044), (.055, .34, .016), -TL * .35, 0, 0, 1, .004, 2)
LIN = np.array([.86, .82, .74]); RUST = np.array([.60, .185, .095]); SEA_ = np.array([.095, .30, .33]); SAND = np.array([.74, .55, .29]); CREAM = np.array([.85, .79, .67])
bt = [(x, zz) for x in (-.78, -.26, .26, .78) for zz in (-.42, 0, .42)]
edge = soft(cloth, (0, dbY + .1, dbZ), (dbW, .2, dbD), .055, LIN, puff=.022, seed=1, buttons=bt); rope(cloth, edge + [0, -.012, 0], .0075, LIN * .82, 5)
def cushion(k, at, rx, ry, rz, col, pipe):
    P, N, T, U, loop = PIL[k]; m = rot(rx, ry, rz); V = P @ m.T + np.array(at); C = np.tile(np.array(col, float), (len(V), 1)); cloth.add(V, N @ m.T, T, C, U); L = V[loop + loop[:1]]; L = np.concatenate([L, L[1:2]]); rope(cloth, L, .006, pipe, 5)
def lean(k, x, y, zz, tilt, ry, rz, col, pipe): cushion(k, (x, y, zz), -tilt, ry, rz, col, pipe)
back = dbZ - dbD / 2; yT = dbY + .2
lean(0, -.70, yT + .30, back + .17, .30, .05, .03, RUST, CREAM); lean(1, -.02, yT + .30, back + .165, .27, -.02, -.02, CREAM, RUST); lean(0, .69, yT + .30, back + .17, .31, -.06, .02, SEA_, CREAM)
lean(2, -.36, yT + .185, back + .385, .46, .22, -.05, SAND, CREAM); lean(3, .40, yT + .15, back + .385, .42, -.16, .03, RUST * 1.0, CREAM)
P, N, T, nx, nz = TH; u = (np.arange(len(P)) % (nx + 1)) / nx; v = (np.arange(len(P)) // (nx + 1)) / nz; band = [min(j, nz - 1 - j) in (3, 4, 7, 8, 9, 10, 11, 14, 15) for j in range(nz)]; tc = [tuple(CREAM if band[int(min(t) // (nx + 1))] else SEA_ * 1.15) for t in T]; P2 = P + N * .004; UVt = np.stack([u * .78, v * 1.75], -1); cloth.add(*(lambda a: (a[0], a[1], a[2], a[3], a[4]))(crisp(P2, N, T, UVt, tc))); cloth.add(P2 - N * .007, -N, T[:, ::-1], SEA_, UVt)
r = np.random.RandomState(8)
for row, d in ((0, -1), (nz, 1)):  # (its fringe)
    for i in range(0, nx + 1):
        k = row * (nx + 1) + i; k2 = (row - d * 2) * (nx + 1) + i; w = unit(P2[k] - P2[k2]); q = P2[k]; dn = unit(w + [0, -.4 if q[1] < dbY + .19 else -.1, 0]) ; rope(cloth, [q, q + dn * .035, q + dn * .07 + [r.uniform(-.008, .008), -.003, r.uniform(-.008, .008)]], [.0035, .003, .002], CREAM, 3)
def towel(p, at, r0, w, col, stripe, M=None):  # (rolled: the end shows its turns)
    n = 90; tn = 4.5; V, N, F, C, U = [], [], [], [], []
    for i in range(n + 1):
        t = i / n; a = t * tn * 2 * pi; rr = r0 * (.12 + .88 * t); y, zz = np.sin(a) * rr, np.cos(a) * rr
        for j in range(9): x = (j / 8 - .5) * w; V.append([x + .004 * np.sin(a * 3), y, zz]); N.append([0, np.sin(a), np.cos(a)]); U.append([x, t * 1.4])
    for i in range(n):
        for j in range(8): k = i * 9 + j; F.append([k, k + 9, k + 10, k + 1])
    V, N, T = np.array(V), np.array(N), tris(F); cr = np.cross(V[T[-1][1]] - V[T[-1][0]], V[T[-1][2]] - V[T[-1][0]]); T = T if cr @ N[T[-1][0]] > 0 else T[:, ::-1]; V2 = V + at; tc = [tuple(stripe if min(t) % 9 in (1, 6) else col) for t in T]; p.add(*crisp(V2, N, T, U, tc)); p.add(V2 - N * .006, -N, T[:, ::-1], np.array(col) * .8, U)
m = rot(0, .35, 0); keep = len(cloth.V); towel(cloth, np.zeros(3), .088, .46, SEA_ * 1.05, CREAM);
for k in range(keep, len(cloth.V)): cloth.V[k] = cloth.V[k] @ m.T + np.array([.70, yT + .105, dbZ + dbD / 2 - .26]); cloth.N[k] = cloth.N[k] @ m.T
# the table: a turned leg on three feet, a round top of boards
lathe(teak, (TB[0], PH, TB[1]), [[.024, .06], [.036, .075], [.03, .1], [.045, .15], [.05, .2], [.036, .28], [.026, .36], [.03, .42], [.045, .45], [.045, .475], [.12, .5], [.12, .525]], 16, .82); lathe(teak, (TB[0], PH, TB[1]), [[.0, .524], [.262, .524], [.276, .532], [.281, .547], [.276, .562], [.262, .57], [.255, .57], [.2, .5695], [.12, .57], [0, .57]], 36, 1.02)
for k in range(3): a = k * 2 * pi / 3 + .4; m = rot(0, a, 0); board(teak, (.10, .055, 0), (.19, .035, .034), 0, 0, -.28, .8, .008, M=(m, np.array([TB[0], PH, TB[1]]))); board(teak, (.20, .018, 0), (.05, .034, .036), 0, 0, 0, .8, .008, M=(m, np.array([TB[0], PH, TB[1]])))

# ================ the canvas: drawn tight from the peak to the corners, hanging a little between; seams; a deep scalloped edge bound in braid
STR = 7
for f in range(4):
    a = rot(0, -f * pi / 2, 0); NS, NT = 42, 20; V, U, W = [], [], []
    for j in range(NT + 1):
        for i in range(NS + 1):
            u_, t = i / NS, j / NT; x = (2 * u_ - 1) * E * (1 - t); zz = E * (1 - t); y = EAVE + (APEX - EAVE) * t; s = np.sin(pi * u_); sag = .13 * s ** .8 * np.sin(pi * min(1, t * 1.06 + .03)) + .012 * np.sin(pi * u_ * STR * 2) * s * (1 - t) * sm(0, .15, t); e = .035 * s * (1 - t) ** 6; pk = .010 * np.sin(u_ * 40 + 3 * t) * np.exp(-min(u_, 1 - u_) * 9) * (1 - t)
            V.append([x, y - sag + e * 0 + pk, zz - sag * .35 - e]); U.append([u_ * STR * 2, t]); W.append(s * np.sin(pi * t) * .6)
    F = [[j * (NS + 1) + i, j * (NS + 1) + i + 1, (j + 1) * (NS + 1) + i + 1, (j + 1) * (NS + 1) + i] for j in range(NT) for i in range(NS)]; V = np.array(V); T = tris(F); T = T[np.linalg.norm(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]), axis=1) > 1e-9]; canvas.add(V @ a.T, smooth(V, T) @ a.T, T, [1, 1, 1], U, W)
    SC = 7; NV = SC * 12; V, U, W = [], [], []; bot = []
    for i in range(NV + 1):
        u_ = i / NV; s = np.sin(pi * u_); q = (u_ * SC) % 1; drop = .215 + .115 * np.sin(pi * q) ** .75; x = (2 * u_ - 1) * E; z0 = E + .012 - .035 * s
        for j in range(6): t = j / 5; wv = .016 * np.sin(u_ * SC * 2 * pi) * t + .010 * np.sin(u_ * 23 + f) * t; V.append([x, EAVE + .012 - drop * t, z0 + .012 * np.sin(pi * t) + wv]); U.append([u_ * STR * 2, -t]); W.append(1 + t)  # (over 1: the hanging edge)
        bot.append(V[-1])
    F = [[i * 6 + j, i * 6 + j + 1, (i + 1) * 6 + j + 1, (i + 1) * 6 + j] for i in range(NV) for j in range(5)]; V = np.array(V); T = tris(F); canvas.add(V @ a.T, smooth(V, T) @ a.T, T, [1, 1, 1], U, W); canvas_edge = np.array(bot) @ a.T; rope(canvas, canvas_edge, .0065, [.9, .9, .9], 5, 2.); canvas.U[-1][:] = [-9, 0]
    top_ = np.array([[(2 * u_ - 1) * E, EAVE + .016, E + .016 - .035 * np.sin(pi * u_)] for u_ in np.linspace(0, 1, 40)]) @ a.T; rope(canvas, top_, .008, [.9, .9, .9], 5, 0); canvas.U[-1][:] = [-9, 0]
    hip = np.array([[E * (1 - t) + .003, EAVE + (APEX - EAVE) * t + .008, E * (1 - t) + .003] for t in np.linspace(0, .985, 12)]) @ a.T; rope(canvas, hip, .010, [.9, .9, .9], 5, 0); canvas.U[-1][:] = [-9, 0]

# ================ the curtains: gathered on a rod, drawn in to their ties, let go below; the hem lies on the boards
def drape(px, pz, ax, az, width, tied, seed):
    r = np.random.RandomState(seed); folds = 7 if tied else 13; NC, NR = (56, 34) if tied else (104, 26); H = TOP - .075 - PH - .012; on = np.array([-az, ax]); tie = .50; ph = r.uniform(-.5, .5, folds + 2); am = r.uniform(.7, 1.3, folds + 2); V, W = [], []
    for j in range(NR + 1):
        t = j / NR; g = (1 - .87 * sm(0, 1, (t / tie)) ** 1.25 if t < tie else .13 + .40 * sm(0, 1.15, (t - tie) / (1 - tie)) ** .9) if tied else 1; wst = np.exp(-((t - tie) / .10) ** 2) if tied else 0
        for i in range(NC + 1):
            c = i / NC; k = c * folds; n = int(min(k, folds - 1)); a_ = am[n] * (1 - (k - n)) + am[n + 1] * (k - n); sway = ph[n] * (1 - (k - n)) + ph[n + 1] * (k - n); depth = (.035 + .03 * sm(0, .5, t)) * a_ * ((.55 + .45 * g) if tied else 1) * (1 - .55 * wst); s = np.sin(2 * pi * k + sway * t * 1.3); s = np.sign(s) * abs(s) ** .8
            d = c * width * g + .010 * np.cos(2 * pi * k) * (1 if g > .3 else .5); hang = 0 if not tied else -.10 * c * sm(.05, tie, t) * (1 - sm(tie, tie + .05, t)); y = TOP - .075 - t * H + hang * .6; o = depth * s + (.05 * wst * np.sin(pi * c) if tied else 0)
            V.append([px + ax * d + on[0] * o, max(y, PH + .008 + .004 * (j == NR)), pz + az * d + on[1] * o]); W.append((c * ((t - tie) * .35 if t > tie else (tie - t) * .12) + .01 * t if tied else (.04 + .16 * np.sin(pi * c)) * t ** 1.2) * 3)
    F = [[j * (NC + 1) + i, j * (NC + 1) + i + 1, (j + 1) * (NC + 1) + i + 1, (j + 1) * (NC + 1) + i] for j in range(NR) for i in range(NC)]; V = np.array(V); T = tris(F); hem = np.where((np.arange(len(V)) // (NC + 1) >= NR - 1) | (np.arange(len(V)) // (NC + 1) < 1), 1., .0); sheer.add(V, smooth(V, T), T, np.ones((len(V), 3)) * (1 - .1 * hem[:, None]), np.stack([np.tile(np.linspace(0, width * 1.8, NC + 1), NR + 1), np.repeat(np.linspace(0, H, NR + 1), NC + 1)], -1), np.clip(W, 0, 1))
    if tied:
        c0 = V[int(round(tie * NR)) * (NC + 1):][:NC + 1].mean(0); rr = .062; loop = [c0 + np.array([ax * np.cos(b) * rr * .85 + on[0] * np.sin(b) * rr, .012 * np.cos(b * 1), az * np.cos(b) * rr * .85 + on[1] * np.sin(b) * rr]) for b in np.linspace(0, 2 * pi, 19)]
        for o in (.008, -.008): rope(cloth, np.array(loop) + [0, o, 0], .0085, [.62, .50, .30], 6)
        e = c0 + np.array([on[0] * rr, 0, on[1] * rr]) * (1 if on[1] > .5 or abs(on[0]) > .5 else -1);
        for q, l in ((-.012, .15), (.012, .19)): b = e + [ax * q, 0, az * q]; rope(cloth, [b, b + [0, -l * .5, 0], b + [0, -l, 0]], .005, [.62, .50, .30], 5); rope(cloth, [b + [0, -l + .01, 0], b + [0, -l - .012, 0], b + [0, -l - .03, 0], b + [0, -l - .10, 0]], [.009, .016, .012, .021], [.70, .58, .36], 8)
k = 20
for sx in (-1, 1):
    for a in ((sx * (POST - .08), POST + .03, -sx, 0, .95), (sx * (POST + .03), POST - .08, 0, -1, .95), (sx * (POST + .03), -POST + .08, 0, 1, .8)): drape(*a, True, k); k += 1
drape(-POST + .08, -POST - .06, 1, 0, POST - .05, False, 40); drape(POST - .08, -POST - .06, -1, 0, POST - .05, False, 41)
for s in (-1, 1): rope(teak, [[-POST, TOP - .082, s * (POST + (.03 if s > 0 else -.06 + .03))], [POST, TOP - .082, s * (POST + (.03 if s > 0 else -.03))]], .011, [.55, .5, .45], 8); rope(teak, [[s * (POST + .03), TOP - .082, -POST], [s * (POST + .03), TOP - .082, POST]], .011, [.55, .5, .45], 8)

# ================ a lounger (its own frame: its foot toward the sea): slatted, the back raised, arms; a pad with a roll for the head
PIV = np.array([0, .33, .08]); BT = .85; mb = rot(BT, 0, 0); L_ = lambda *a, **k: board(loun, *a, **k)
for s in (-1, 1):
    L_((s * .315, .295, .46), (.034, .075, 1.86), tint=.92, b=.009, seg=8)
    for zz, ln, tl in ((-.36, .33, .10), (1.27, .33, -.06)): L_((s * .345, .13, zz), (.032, ln + .02, .055), tl, 0, 0, .85, .009, 2)
    L_((s * .285, .0, -.34), (.03, .055, .80), M=(mb, PIV), tint=.92, b=.008, seg=4)  # (the back's rails)
    L_((s * .36, .535, .10), (.058, .024, .60), .05, 0, 0, 1, .010, 4); L_((s * .345, .42, .34), (.03, .24, .045), 0, 0, 0, .9, .007); L_((s * .345, .42, -.12), (.03, .24, .045), 0, 0, 0, .9, .007)
for i in range(11): L_((0, .338, .14 + i * .113), (.60, .02, .088), b=.005, seg=3)
for i in range(7): L_((0, .02, -.07 - i * .108), (.55, .018, .084), M=(mb, PIV), b=.005, seg=3)
for zz in (-.30, 1.24): L_((0, .22, zz), (.66, .045, .03), tint=.85, b=.007, seg=3)
L_((0, .30, -.42), (.60, .035, .035), tint=.85, b=.007, seg=2)
W_ = np.ones(3); e = soft(pad, (0, .385, .72), (.565, .07, 1.20), .032, W_, puff=.014, seed=5, buttons=[(x, q) for x in (-.13, .13) for q in (-.38, -.0, .38)]); rope(pad, e + [0, -.005, 0], .005, W_ * 1.25, 5)
e = soft(pad, (0, .068, -.40), (.565, .07, .80), .032, W_, puff=.014, seed=6, M=(mb, PIV), buttons=[(x, q) for x in (-.13, .13) for q in (-.16, .16)]); rope(pad, e + [0, -.005, 0], .005, W_ * 1.25, 5)
P, N, T, U, loop = PIL[3]; m = mb @ rot(pi / 2, 0, 0); s_ = np.array([.86, .72, .62]); V = (P * s_) @ m.T + PIV + mb @ np.array([0, .150, -.67]); pad.add(V, unit(N / s_) @ m.T, T, W_ * 1.9, U); rope(pad, V[loop + loop[:2]], .005, W_, 5)
PARTS = {k: p.done() for k, p in dict(teak=teak, cloth=cloth, canvas=canvas, sheer=sheer, lounger=loun, pad=pad).items()}

# ================ the shade of it all on itself (Cycles): how much open sky each corner sees, the sand's own light let in from below by a gray ground
shade(PARTS, ["teak", "cloth"], .9, -.30); shade(PARTS, ["canvas"], .5, -.3); shade(PARTS, ["lounger", "pad"], .6, 0.); PARTS["sheer"]["ao"] = np.ones(len(PARTS["sheer"]["V"]))
pack(PARTS, "cabana.bin")

# ================ the pictures: teak, silvered a little; a plain weave
def pn(u, v, pu, pv, seed):
    r = np.random.RandomState(seed); a = r.rand(pv, pu) * 2 * pi; gx, gy = np.cos(a), np.sin(a); x, y = u * pu, v * pv; i, j = np.floor(x).astype(int), np.floor(y).astype(int); f, g = x - i, y - j; q = lambda di, dj: gx[(j + dj) % pv, (i + di) % pu] * (f - di) + gy[(j + dj) % pv, (i + di) % pu] * (g - dj); s, t = f ** 3 * (f * (f * 6 - 15) + 10), g ** 3 * (g * (g * 6 - 15) + 10); p = q(0, 0) * (1 - s) + q(1, 0) * s; zz = q(0, 1) * (1 - s) + q(1, 1) * s; return (p * (1 - t) + zz * t) * 1.5
def png(name, a, srgb): im = bpy.data.images.new(name, a.shape[1], a.shape[0], alpha=False, float_buffer=False); im.colorspace_settings.name = "sRGB" if srgb else "Non-Color"; p = np.ones((*a.shape[:2], 4), f32); p[..., :3] = a; im.pixels.foreach_set(p.reshape(-1)); im.filepath_raw = os.path.join(OUT, name); im.file_format = "PNG"; im.save()
def nrm(H_, px, py, k): gx = (np.roll(H_, -1, 1) - np.roll(H_, 1, 1)) / (2 * px) * k; gy = (np.roll(H_, -1, 0) - np.roll(H_, 1, 0)) / (2 * py) * k; n = np.stack([-gx, -gy, np.ones_like(gx)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True)
W, HH = 1024, 512; U, V = np.meshgrid((np.arange(W) + .5) / W, (np.arange(HH) + .5) / HH); y = V + .035 * pn(U, V, 2, 3, 1) + .008 * pn(U, V, 6, 9, 2)
ring = pn(U * 0 + .5 * U, y % 1, 2, 34, 3); fine = pn(U, y % 1, 5, 150, 4); fib = pn(U, y % 1, 14, 250, 5); pore = sm(.42, .75, pn(U, y % 1, 26, 190, 6)) ; crk = np.exp(-(pn(U, y % 1, 3, 22, 7) / .018) ** 2) * sm(.15, .5, pn(U, V, 5, 9, 8)); H_ = .00035 * ring + .00020 * fine + .00012 * fib - .0005 * pore - .0012 * crk
png("teak-n.png", nrm(H_, 1 / W, .5 / HH, 1.6) * .5 + .5, False); tone = 1 + .20 * ring + .13 * fine + .07 * fib - .30 * pore - .5 * crk + .10 * pn(U, V, 3, 3, 9); gray = sm(-.1, .7, pn(U, V, 4, 7, 10))[..., None]; C = np.array([.47, .275, .145]) * (1 - .38 * gray) + np.array([.42, .345, .265]) * .38 * gray; C = np.clip(C * tone[..., None], .004, .95); print("teak", C.reshape(-1, 3).mean(0)); png("teak-c.png", np.where(C < .0031308, C * 12.92, 1.055 * C ** (1 / 2.4) - .055), True)
W = 256; n = 24; U, V = np.meshgrid((np.arange(W) + .5) / W, (np.arange(W) + .5) / W); x, y = U * n, V * n; i, j = np.floor(x).astype(int), np.floor(y).astype(int); r = np.random.RandomState(9); tx, ty = r.uniform(.75, 1.2, n)[i], r.uniform(.75, 1.2, n)[j]; over = (i + j) % 2 == 0; a = np.sqrt(np.clip(1 - (2 * (x - i) - 1) ** 2, 0, 1)) * tx * (1 + .5 * np.cos((y - np.floor(y) - .5) * pi) * np.where(over, 1, -1)); b = np.sqrt(np.clip(1 - (2 * (y - j) - 1) ** 2, 0, 1)) * ty * (1 + .5 * np.cos((x - np.floor(x) - .5) * pi) * np.where(over, -1, 1)); H_ = np.maximum(a, b) + .15 * pn(U, V, 60, 60, 12); png("weave-n.png", nrm(H_, 1 / W * n, 1 / W * n, .42) * .5 + .5, False)
