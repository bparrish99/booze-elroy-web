# The beach's cliff, made in Blender

What makes `src/cliff/` (loaded by `src/beachcliff.js`). Blender 5.3.1, run without its window; nothing here is needed to build or play the game, only to change the rock.

- `rock.py`: the rock itself, a 64 x 32 m piece that joins itself on every side: sculpted beds, joints, cracks, scars and weathering pits; baked to a color picture with the shade of its cracks in it (rock-c), a picture of which way each spot faces (rock-n), and its heights (rock-h.npy, for the next one).
- `cliff.py`: the wall: the old cliff's big shape, smoothed, with the rock's heights laid over it, thinned to ~170,000 faces; the ledge of the big fall; the loose blocks and stones; and cliff-shape.bin (how far out the rock stands at a walker's height, and by the fall).
- `cove.py`: the cove's hollow, the arched passage and the cliff's face round its mouth, one solid (cove.glb, 60,000 faces). Its air comes out of the running game (beachnook.js airAt), so after any change to the cove's shape there: load the page, `import('/shots/cliff/cove-out.js')` (samples nook.info.airAt and landY on a .15 m grid into cove-air.bin, cove-land.bin, cove.json: x0 -.5, z0 -23, y0 -2; 181 x 175 x 200, x then z then height), then `-Only cove`. The hole it fills in the cliff is HOLE in cliff.py: change that and make both.
- `far.py`: the coast going on past the headlands, 2.3 km each way, out of reach: fins, gullies and ledges in the same rock, 90,000 faces, finer near the headlands (far.glb). Reads `shots/cliff/far.json`, the line it follows, out of the running game (below); made again only if that line moves (beach.js farAt).
- `water.py`: the falling water's picture: clots, threads and beads of it (red, green, blue).
- `make.ps1`: all three (`-Only rock|cliff|far|water` for one), then `pack.sh` (webp and gzip, into `src/cliff/`). About two minutes.

`cliff.py` reads `shots/cliff/layout.json`: the cliff's line and the old mesh, out of the running game. It only has to be made again if the cliff's line (beach.js) moves. On the dev server's beach.html:

    const R = __shore.B.rock, L = R.line, ci = (s) => L.findIndex((p) => p.s >= s);
    copy(JSON.stringify({ line: L.map((p) => [p.x, p.z, p.s, p.nx, p.nz, p.rc, R.top(p.s), R.ground(p.x, p.z)]), pos: [...R.mesh.geometry.attributes.position.array], NR: R.NR,
      IL: L.findIndex((p) => p.x > -1.2 && Math.abs(p.z) < 6), IR: L.findIndex((p) => p.x > 25.2 && Math.abs(p.z) < 6), i0: ci(188.2), i1: ci(262.5) + 1, fall: __shore.B.fallAt }));

And for `far.py`, into far.json:

    copy(JSON.stringify([-1, 1].map((sd) => R.far(sd).map(([x, z, h]) => [x, z, h, R.ground(x, z)]))));

The steps up to the lighthouse (i0 to i1) and the cove (IL to IR) keep the old shapes, cut and carved in the game, dressed in the new rock.
