# The coast past the headlands, out of reach: 2.3 km of cliff each way, in the rock of rock.py, along the line the game lays down (far.json: README.md here).
# Run by Blender: blender -b --factory-startup --python-exit-code 1 --python far.py -- <work folder> [faces in all, 90000]
# Fins and gullies cut down it, ledges, a skirt of fallen rock along its foot; its brink rolls back under the turf. Finer near the headlands, coarser as it goes. Leaves far.glb.
# x is the beach's x, y is minus the beach's z, z is height (as cliff.py, whose tools it borrows).
import bpy, sys, os, json, struct, ast, numpy as np
from mathutils import kdtree
A = sys.argv[sys.argv.index("--") + 1:]; OUT = A[0]; FACES = int(A[1]) if len(A) > 1 else 90000; SEA = -1.0; TW, TH = 64.0, 32.0; f32 = np.float32
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "cliff.py")).read(); want = {"sm", "n1", "n2", "gauss", "tile", "mesh_of", "light", "smooth_n", "shade", "out", "order", "wander"}
for node in ast.parse(src).body:
    if (isinstance(node, ast.FunctionDef) and node.name in want) or (isinstance(node, ast.Assign) and getattr(node.targets[0], "id", "") in want): exec(compile(ast.Module([node], []), "cliff.py", "exec"))
H = np.load(os.path.join(OUT, "rock-h.npy")).astype(np.float64); Hb = np.pad(H, 12, "wrap"); Hb = gauss(gauss(Hb, 1.4, 0), 1.4, 1)[12:-12, 12:-12]
def fb(x, seed, o=3): return sum(n1(x * 2.03 ** i + 17 * i, seed + i) * .5 ** (i + 1) for i in range(o))
FAR = json.load(open(os.path.join(OUT, "far.json"))); bpy.ops.wm.read_factory_settings(use_empty=True); PARTS = []; GROUND = []
for side, L in enumerate(FAR):
    L = np.array(L); sd = -1 if side == 0 else 1; seg = np.hypot(np.diff(L[:, 0]), np.diff(L[:, 1])); SL = np.concatenate([[0], np.cumsum(seg)])
    for k, (sa, sb, ds, nr, share) in enumerate([(0, 420, .4, 130, .26), (420, 1000, .7, 90, .14), (1000, SL[-1], 1.4, 60, .10)]):
        n = int((sb - sa) / ds) + 1; s = np.linspace(sa, sb, n); x, zf, ht = (np.interp(s, SL, L[:, q]) for q in (0, 1, 2)); foot = np.maximum(np.interp(s, SL, L[:, 3]), SEA - .5) - 1.2
        # which way it faces (smoothed over a few meters, so the detail doesn't fold)
        zs = np.interp(np.clip(s[:, None] + np.linspace(-12, 12, 9)[None], 0, SL[-1]), SL, L[:, 1]).mean(1); xs = np.interp(np.clip(s[:, None] + np.linspace(-12, 12, 9)[None], 0, SL[-1]), SL, L[:, 0]).mean(1); tx, tz = np.gradient(xs), np.gradient(zs); q = np.hypot(tx, tz); nx, nz = -tz / q * sd, tx / q * sd
        # up the face, then back over the brink and down under the turf
        up = int(nr * .86); v = np.concatenate([np.linspace(0, 1, up), np.full(nr - up, 1.0)]); back = np.concatenate([np.zeros(up), np.linspace(0, 1, nr - up + 1)[1:]]); S, V = np.meshgrid(s, v, indexing="ij"); B = np.broadcast_to(back, S.shape); h = (ht - foot)[:, None]; Y = foot[:, None] + V * h - 1.6 * B ** 1.5
        T = S + 300 * (side + 1); gully = np.abs(fb(T * .045, 11 + side, 3)) * 2; small = np.abs(fb(T * .16, 31 + side, 2)) * 2; big = fb(T * .012, 51 + side, 2)  # (0 in the bottom of a gully)
        hv = np.sin(np.clip(V, 0, 1) * np.pi) ** .6; cut = (4.6 * sm(0, .55, gully) + 1.7 * sm(0, .5, small) - 3.6) * (.35 + .65 * hv) * (.7 + .8 * sm(-.3, .4, big))
        slope = -5.2 * sm(.55, 1, V) ** 1.6 - 1.2 * V; tal = 4.2 * np.clip(1 - V / (.16 + .10 * sm(.1, .6, gully)), 0, 1) ** 1.5 * sm(.9, .1, gully); R = tile(Hb, S, Y)
        d = 4.4 + cut + slope + tal + 1.9 * R * (1 - .5 * B) + .35 * fb(T * .5, 71, 2) * (V < 1); lean = 1 - sm(.80, 1, V); d = d * (.25 + .75 * np.maximum(lean, .0)) + (1 - lean) * (-2.2 + .9 * R + 1.1 * fb(T * .21, 81, 2)); d -= 4.5 * B
        X, Z = x[:, None] + nx[:, None] * d, zf[:, None] + nz[:, None] * d; Yp = Y + .5 * fb(T * .13, 91, 2) * sm(.8, 1, V) * (1 - B); P = np.stack([X, -Z, Yp], -1); Bp = np.stack([gauss(gauss(P[..., i], 5, 0), 4, 1) for i in range(3)], -1); N = np.cross(np.gradient(Bp, axis=0), np.gradient(Bp, axis=1)); N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9
        if (N[..., 0] * nx[:, None] - N[..., 1] * nz[:, None]).mean() < 0: N = -N; P, N, S, Y = P[::-1], N[::-1], S[::-1], Y[::-1]
        o = mesh_of(P, f"far{side}{k}"); Ve, Tr = light(o, FACES * share); bpy.data.objects.remove(o); q = P[::2, ::2].reshape(-1, 3); kd = kdtree.KDTree(len(q))
        for i, p in enumerate(q): kd.insert(p, i)
        kd.balance(); near = np.array([kd.find(v_)[1] for v_ in Ve]); Nn = N[::2, ::2].reshape(-1, 3)[near]
        # which way its faces turn, checked against the way it looks
        c = np.cross(Ve[Tr[:, 1]] - Ve[Tr[:, 0]], Ve[Tr[:, 2]] - Ve[Tr[:, 0]]); (Tr.__setitem__(slice(None), Tr[:, ::-1].copy()) if (c * Nn[Tr[:, 0]]).sum() < 0 else 0)
        sv = np.interp(Ve[:, 0] * sd, x * sd, s); PARTS.append(dict(V=Ve, T=Tr, N=Nn, s=sv, name="far")); print("stretch", side, k, P.shape, "->", len(Tr))
        g = np.arange(0, n, 12); GROUND.append([(x[i], zf[i], foot[i] + 1.2, nx[i], nz[i]) for i in g])
LN = np.array([(a[0], a[1], 0, a[3], a[4], 0, 0, a[2]) for G in GROUND[:3] for a in G]); keep = PARTS
shade(PARTS[:3]); LN = np.array([(a[0], a[1], 0, a[3], a[4], 0, 0, a[2]) for G in GROUND[3:] for a in G]); [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; shade(PARTS[3:])
PIECES = []
for p in keep:
    cs = p["s"][p["T"]].mean(1); a = cs.min(); L = cs.max() - a; m = max(1, int(round(L / 160)), int(len(p["T"]) / 30000) + 1); g = np.clip(((cs - a) / L * m).astype(int), 0, m - 1)
    for i in range(m): T = p["T"][g == i]; o, T2 = order(p["V"], T); s = p["s"][o]; PIECES.append(dict(V=p["V"][o], N=p["N"][o], ao=p["ao"][o], s=s, sref=np.floor(s.min() / TW) * TW, T=T2, name=f"wall{len(PIECES)}"))
out(PIECES, "far.glb"); print("faces", sum(len(p["T"]) for p in PIECES), "corners", sum(len(p["V"]) for p in PIECES), "pieces", len(PIECES), "bytes", os.path.getsize(os.path.join(OUT, "far.glb")))
