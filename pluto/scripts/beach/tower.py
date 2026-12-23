# The lifeguard tower: weathered posts and boards, old paint over them, a cushioned seat with a throw let fall on it (Blender's cloth); the shade of all of it on itself.
# Run by Blender (see README.md here): blender -b --factory-startup --python-exit-code 1 --python tower.py -- <work folder>
# Leaves tower.bin (read by src/beachtower.js, in the cabana's teak and weave). Its own frame and measures are src/beachtower.js's: u (x) to the pier's side, y up from the deck, w (z) out to the view.
# NOTHING may stand further into the view than the first tower's pieces did: the slim low rail, and no more. Deterministic.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
HU, WB, WF, US, RUN, SU, SW = 1.9, -1.7, 1.4, 1.2, 4.9, -.35, -.95; FOOT = -3.689; LOW = -4.45  # (FOOT: the sand at the stairs' bottom, as the game has it; LOW: the posts' ends, in the sand)
wood, paint, cloth = Part(), Part(), Part(); WHITE, BLUE, RED, STEEL = np.array([.80, .79, .73]), np.array([.25, .53, .62]), np.array([.62, .13, .08]), np.array([.42, .43, .45]); DARK = .66; TOPY = lambda w: 2.62 + (w + .5) * .12
W_ = lambda *a, **k: board(wood, *a, **k); P_ = lambda at, size, col, *a, **k: board(paint, at, size, *a, base=col, **{"tint": 1.02, **k})
def beam(p, a, b, w, h, col=None, tint=1., bev=.006, seg=4):
    a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d); z = d / L; up = np.array([1., 0, 0]) if abs(d[1]) > .98 * L else np.array([0, 1., 0]); x = unit(np.cross(up, z)); y = np.cross(z, x); board(p, (0, 0, 0), (w, h, L), tint=tint, b=bev, seg=seg, M=(np.stack([x, y, z], 1), (a + b) / 2), base=col)
def bolt(at, ax, s=1.): at = np.array(at, float); d = np.zeros(3); d[ax] = s; rope(paint, [at - d * .01, at + d * .012, at + d * .016], [.017, .017, .0005], STEEL * .7, 8)
for su in (-1, 1):
    for w in (1.12, -1.42): W_((su * 1.62, (LOW - .27) / 2, w), (.2, -.27 - LOW, .2), tint=DARK * 1.1, b=.022, seg=18); W_((su * 1.62, -3.35, w), (.235, .05, .235), tint=DARK * .8, b=.01)
y = (-3.45, -.45)
for s in (-1.62, 1.62):
    o = .125 * np.sign(s); beam(wood, [s - o, y[0], 1.12], [s - o, y[1], -1.42], .05, .13, tint=.9, seg=12); beam(wood, [s + o, y[1], 1.12], [s + o, y[0], -1.42], .05, .13, tint=.9, seg=12)
    for yy, w in ((y[1], 1.12), (y[0], -1.42)): bolt([s + o * 1.2, yy, w], 0, np.sign(s))
beam(wood, [-1.62, y[0], 1.245], [1.62, y[1], 1.245], .05, .13, tint=.9, seg=12); beam(wood, [-1.62, y[1], 1.295], [1.62, y[0], 1.295], .05, .13, tint=.9, seg=12)
for u, yy in ((-1.62, y[1]), (1.62, y[0])): bolt([u, yy, 1.322], 2)
for w in (1.12, -1.42): W_((0, -.17, w), (HU * 2 - .04, .2, .12), tint=DARK, b=.012, seg=14)
for u in (-1.62, -.54, .54, 1.62): W_((u, -.095, (WF + WB) / 2), (.1, .1, WF - WB - .06), tint=DARK, b=.008, seg=10)
for i in range(21): W_((0, -.0225 - R.uniform(0, .003), WB + .074 + i * .1476), (HU * 2, .045, .139), 0, R.uniform(-.0006, .0006), 0, 1., .006, 16)
P_((0, -.11, WF + .02), (HU * 2 + .08, .2, .04), WHITE, b=.007, seg=12); P_((-.6, -.11, WB - .02), (2.6, .2, .04), WHITE, b=.007, seg=8)
for s in (-1, 1): P_((s * (HU + .02), -.11, (WF + WB) / 2), (.04, .2, WF - WB), WHITE, b=.007, seg=10)
# the stairs, up the back
NT = 15
for s in (-1, 1): beam(wood, [US + s * .47, FOOT - .12, WB - RUN - .05], [US + s * .47, -.13, WB - .02], .06, .24, tint=DARK, bev=.01, seg=18)
for i in range(NT):
    k = (i + .5) / NT; h = FOOT * (1 - k) + .02; w = WB - RUN + RUN * k
    for o in (-.075, .075): W_((US, h, w + o), (.88, .045, .143), tint=1., b=.007, seg=5)
    for s in (-1, 1): W_((US + s * .42, h - .045, w), (.04, .045, .22), tint=DARK, b=.004)
for s in (-1, 1):
    u = US + s * .535; at = lambda k, h: [u, FOOT * (1 - k) + h, WB - RUN + RUN * k]
    for k in (.03, .35, .67, .985): beam(paint, at(k, -.25), at(k, .92), .07, .07, WHITE, 1.02, .010, 6); bolt([u + s * .037, at(k, -.04)[1], at(k, 0)[2]], 0, s)
    beam(paint, at(-.012, .93), at(1, .93), .095, .045, WHITE, 1.02, .013, 14); beam(paint, at(0, .5), at(1, .5), .035, .08, WHITE, 1.02, .007, 14)
# the rails: white at the sides, one slim one low at the front, under the view
for s in (-1, 1):
    u = s * (HU - .06)
    for w in (WF - .06, .45): P_((u, .33, w), (.07, .66, .07), WHITE, b=.010, seg=5)
    beam(paint, [u, .68, WF - .02], [u, .68, -.52], .095, .042, WHITE, 1.02, .013, 10); beam(paint, [u, .36, WF - .06], [u, .36, -.52], .035, .07, WHITE, 1.02, .007, 10)
rope(paint, [[x, .62, WF - .06] for x in np.linspace(-HU + .04, HU - .04, 14)], .020, WHITE, 10)
for yy in (.2, .41): rope(paint, [[-HU + .06, yy, WF - .06], [HU - .06, yy, WF - .06]], .0055, STEEL, 6)
# the hut: tongued boards behind and beside the seat, the roof reaching forward over it, held from the back
P_((-.62, 1.22, WB + .068), (2.5, 2.44, .012), BLUE * .8, b=.002, seg=6)
for s in (-1, 1): P_((s * (HU - .067), 1.235, -1.12), (.012, 2.47, 1.12), BLUE * .8, b=.002, seg=6)
for i in range(12):
    u = -HU + .12 + i * .2
    if u < .62: P_((u, TOPY(WB) / 2, WB + .04), (.196, TOPY(WB), .04), BLUE * R.uniform(.92, 1.08), b=.009, seg=12)
for s in (-1, 1):
    for i in range(6): w = WB + .13 + i * .196; P_((s * (HU - .04), TOPY(w) / 2, w), (.04, TOPY(w), .192), BLUE * R.uniform(.92, 1.08), b=.009, seg=12)
    P_((s * (HU - .05), TOPY(-.52) / 2, -.52), (.105, TOPY(-.52), .105), WHITE, b=.012, seg=14); P_((s * (HU - .05), TOPY(WB) / 2, WB + .05), (.105, TOPY(WB), .105), WHITE, b=.012, seg=14); beam(paint, [s * (HU - .05), 1.95, -.5], [s * (HU - .05), TOPY(.35) - .03, .35], .07, .09, WHITE, 1.02, .010); beam(paint, [s * (HU - .05), TOPY(-1.95) + .04, -1.95], [s * (HU - .05), TOPY(.9) + .04, .9], .1, .2, WHITE, 1.02, .012, 12); bolt([s * (HU + .003), 2.0, -.455], 0, s)
    P_((s * (HU - .098), .06, -1.12), (.02, .12, 1.05), WHITE, b=.005, seg=6)
P_((.68, TOPY(WB) / 2, WB + .05), (.09, TOPY(WB), .09), WHITE, b=.011, seg=14); P_((-.62, .06, WB + .085), (2.4, .12, .02), WHITE, b=.005, seg=8)
for i in range(20): u = -2.04 + i * .2147; o = .004 * (i % 2); beam(paint, [u, TOPY(-2) + .12 + o, -2], [u, TOPY(.95) + .12 + o, .95], .2125, .036, np.array([.70, .69, .64]) * R.uniform(.95, 1.05), 1.02, .009, 14)
for w in (-2., .95): P_((0, TOPY(w) + .1, w + np.sign(w) * .012), (4.38, .14, .036), RED, b=.009, seg=14)
for s in (-1, 1): beam(paint, [s * 2.17, TOPY(-2) + .1, -2], [s * 2.17, TOPY(.95) + .1, .95], .036, .14, RED, 1.02, .009, 12)
# the seat: wide enough for two: a boarded front, broad arms; mattress and back, cushions, a throw
W_((SU, .30, SW - .02), (1.76, .58, .92), tint=.6, b=.004, seg=6)
for i in range(13): W_((SU - .84 + i * .14, .31, SW + .462), (.134, .54, .024), b=.006, seg=4)
W_((SU, .045, SW + .472), (1.86, .09, .03), tint=.8, b=.007, seg=8); W_((SU, .60, SW + .474), (1.86, .055, .04), tint=.9, b=.008, seg=8)
for s in (-1, 1):
    W_((SU + s * .90, .47, SW - .02), (.05, .92, .96), tint=.85, b=.008, seg=5); W_((SU + s * .90, .47, SW + .47), (.085, .92, .06), tint=.9, b=.010, seg=6); W_((SU + s * .89, .945, SW + .01), (.15, .034, 1.07), b=.012, seg=8)
LIN = np.array([.86, .82, .74]); RUST = np.array([.60, .185, .095]); TEAL = np.array([.095, .30, .33]); OCH = np.array([.60, .39, .13]); CREAM = np.array([.85, .79, .67])
e = soft(cloth, (SU, .72, SW + .02), (1.70, .20, .98), .06, LIN, puff=.028, seed=1, buttons=[(x, q) for x in (-.56, 0, .56) for q in (-.18, .24)]); rope(cloth, e + [0, -.012, 0], .0075, LIN * .82, 5)
mb = rot(pi / 2 - .2, 0, 0); e = soft(cloth, (0, 0, 0), (1.68, .19, .74), .06, LIN, puff=.034, seed=2, M=(mb, np.array([SU, 1.13, SW - .40])), buttons=[(x, q) for x in (-.56, 0, .56) for q in (-.10, .16)]); rope(cloth, e - mb @ np.array([0, .012, 0]), .0075, LIN * .82, 5)
def cushion(P, at, rx, ry, rz, col, pipe): V, N, T, U, loop = P; m = rot(rx, ry, rz); V = V @ m.T + np.array(at); cloth.add(V, N @ m.T, T, np.tile(np.array(col, float), (len(V), 1)), U); L = V[loop + loop[:2]]; rope(cloth, L, .006, pipe, 5)
cushion(pillow(.54, .50, .21, 24, 11, 6.), (SU - .56, 1.09, SW - .17), -.34, .20, .05, TEAL, CREAM); cushion(pillow(.54, .50, .21, 24, 12, 6.), (SU + .56, 1.09, SW - .17), -.34, -.20, -.04, RUST, CREAM)
def throw():
    nx, nz = drape_sheet(.52, 1.05, 30, 62, (SU - .44, .868, SW + .26), .05, 5, .25); box((SU, .72, SW + .02), (1.70, .23, .98), .06); box((SU, .30, SW), (1.86, .62, .97), .01); box((SU, 1.1, SW - .42), (1.7, .9, .2), .05); box((0, -.25, 0), (8, .5, 8), .01); return settle(nx, nz, 90, 30)
V, N, T, U, nx, nz = throw(); band = [min(j, nz - 1 - j) in (4, 5, 8, 9, 10, 11, 14, 15) for j in range(nz)]; col = [tuple(CREAM if band[int(min(t) // (nx + 1))] else OCH) for t in T]; V2 = V + N * .004; cloth.add(*crisp(V2, N, T, U, col)); cloth.add(V2 - N * .007, -N, T[:, ::-1], OCH * .85, U); r = np.random.RandomState(8)
for row, d in ((0, -1), (nz, 1)):
    for i in range(nx + 1): q = V2[row * (nx + 1) + i]; w = unit(q - V2[(row - d * 2) * (nx + 1) + i]); rope(cloth, [q, q + w * .032, q + w * .06 + [r.uniform(-.007, .007), -.004, r.uniform(-.007, .007)]], [.0035, .003, .002], CREAM, 3)
# a shelf behind you: a mug, the lantern (its light is the game's)
W_((.44, 1.32, WB + .17), (.36, .032, .2), b=.007, seg=3)
for u in (.32, .56): W_((u, 1.265, WB + .13), (.022, .08, .10), tint=.8, b=.004)
lathe(paint, (.34, 1.336, WB + .17), [[0, .004], [.034, .002], [.038, .008], [.040, .09], [.0415, .096], [.038, .096], [.036, .088], [.033, .02], [0, .018]], 20, 1.); paint.C[-1] = np.tile([.42, .06, .04], (len(paint.V[-1]), 1)); rope(paint, [[.34 + .038 + .030 * np.sin(a), 1.384 + .030 * np.cos(a), WB + .17] for a in np.linspace(0, pi, 9)], .0065, [.42, .06, .04], 7)
for pr, y0 in (([[0, 0], [.054, 0], [.055, .01], [.050, .026], [.046, .032], [0, .032]], 1.336), ([[.044, 0], [.052, .004], [.052, .014], [.03, .034], [.014, .042], [.012, .052], [0, .054]], 1.504)): lathe(paint, (.52, y0, WB + .17), pr, 18, 1.); paint.C[-1] = np.tile(STEEL * .45, (len(paint.V[-1]), 1))
for k in range(4): a = k * pi / 2 + .5; c, s = np.cos(a) * .047, np.sin(a) * .047; rope(paint, [[.52 + c, 1.36, WB + .17 + s], [.52 + c * 1.12, 1.435, WB + .17 + s * 1.12], [.52 + c, 1.51, WB + .17 + s]], .0025, STEEL * .5, 5)
rope(paint, [[.52 + .045 * np.cos(a), 1.545 + .05 * np.sin(a), WB + .17] for a in np.linspace(.1, pi - .1, 12)], .0028, STEEL * .5, 5)
# on the outside: a life ring with its line, the red rescue can on its peg
c = np.array([HU + .075, 1.05, -1.12]); ring = lambda a, r=.29, o=0.: c + np.array([o, np.cos(a) * r, np.sin(a) * r])
for i in range(4): a = i * pi / 2 + .5; rope(paint, [ring(q) for q in np.linspace(a, a + .46, 8)], .078, [.66, .075, .045], 16); rope(paint, [ring(q) for q in np.linspace(a + .46, a + pi / 2, 14)], .074, [.80, .78, .71], 16); rope(paint, [ring(q, .378 + .045 * np.sin((q - a) * 2), .01) for q in np.linspace(a, a + pi / 2, 16)], .0085, [.70, .64, .48], 6)
P_((HU + .05, 1.36, -1.12), (.14, .035, .05), WHITE, b=.006)
k = (-HU - .135, .68, -1.1); lathe(paint, k, [[0, 0], [.035, .006], [.066, .03], [.088, .08], [.100, .16], [.103, .30], [.100, .46], [.088, .54], [.066, .59], [.035, .614], [0, .62]], 22, 1.); paint.C[-1] = np.tile([.68, .055, .03], (len(paint.V[-1]), 1))
for a in (.2, 2.9, 4.7): x, z = np.cos(a), np.sin(a); rope(paint, [[k[0] + x * q, k[1] + h, k[2] + z * q] for q, h in ((.095, .20), (.135, .225), (.142, .31), (.135, .395), (.095, .42))], .013, [.62, .05, .03], 8)
rope(paint, [[k[0], 1.29, k[2]], [k[0] + .02, 1.36, k[2] + .01], [k[0] + .07, 1.375, k[2] + .02], [k[0] + .08, 1.34, k[2] + .05], [k[0] + .06, 1.05, k[2] + .16], [k[0] + .06, .82, k[2] + .15], [k[0] + .07, .75, k[2] + .11]], .008, [.72, .66, .50], 6); P_((-HU - .06, 1.345, -1.1), (.13, .04, .045), WHITE, b=.006)
PARTS = {n: p.done() for n, p in dict(wood=wood, paint=paint, cloth=cloth).items()}; shade(PARTS, ["wood", "paint", "cloth"], .8, FOOT - .1); pack(PARTS, "tower.bin")
