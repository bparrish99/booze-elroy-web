// The garden's illusion (the owner, 2026-12-17, after The Witness and a T-shirt): tall flowering plants on the bottom lawn that, seen from one exact
// spot, are Pac-Man and the four ghosts where a Classic game puts them at READY, pixel for pixel (the game's own sprites, read off its screen:
// CHARS below). Every lit pixel is one bloom; a character's pixels are split into patches, each patch one plant (a stem, a bouquet) at its own
// depth along the lines of sight, each bloom sized so that from the spot it covers its pixel. Anywhere else they are just tall plants in flower.
// The game's 224 x 288 screen stands on a plane D0 ahead of the spot, PS meters a pixel, its middle at eye height.
import * as THREE from "three";
const PI = Math.PI;
export const SPOT = { x: 6, z: 107.5, yaw: -0.977 }; /* (moved to the walk's long stretch across the top, heading west: the afternoon sun behind you, full on the figures' faces; the owner: "in shadow, which made them dull") */ // (a point of the woods' path, gardenwoods.js; looking BACK the way you came, 40 degrees off the path to its left: walking up, the figures are beside you, seen side-on, nothing; past the spot, turn around and they start to form (the owner))
export const EYE = 1.66, D0 = 10, PS = 2 * D0 * Math.tan(29 * Math.PI / 180) / 288; /* (the screen 58 degrees tall: the view is 62) */
// READY in a Classic game: each character's middle on the game's screen and its sprite (Y yellow, R red, P pink, C cyan, O orange, W eye white, B pupil)
export const CHARS = {
  pac: { x: 112, y: 212, rows: ["................", ".....YYYYY......", "...YYYYYYYYY....", "..YYYYYYYYYYY...", "..YYYYYYYYYYY...", ".YYYYYYYYYYYYY..", ".YYYYYYYYYYYYY..", ".YYYYYYYYYYYYY..", ".YYYYYYYYYYYYY..", ".YYYYYYYYYYYYY..", "..YYYYYYYYYYY...", "..YYYYYYYYYYY...", "...YYYYYYYYY....", ".....YYYYY......", "................", "................"] },
  blinky: { x: 112, y: 116, rows: ["................", "......RRRR......", "....RRRRRRRR....", "...RRRRRRRRRR...", "..RWWRRRRWWRRR..", "..WWWWRRWWWWRR..", "..BBWWRRBBWWRR..", ".RBBWWRRBBWWRRR.", ".RRWWRRRRWWRRRR.", ".RRRRRRRRRRRRRR.", ".RRRRRRRRRRRRRR.", ".RRRRRRRRRRRRRR.", ".RRRRRRRRRRRRRR.", ".RR.RRR..RRR.RR.", ".R...RR..RR...R.", "................"] },
  pinky: { x: 112, y: 140, rows: ["................", "......PPPP......", "....PPPPPPPP....", "...PPPPPPPPPP...", "..PPPPPPPPPPPP..", "..PPWWPPPPWWPP..", "..PWWWWPPWWWWP..", ".PPWWWWPPWWWWPP.", ".PPWBBWPPWBBWPP.", ".PPPBBPPPPBBPPP.", ".PPPPPPPPPPPPPP.", ".PPPPPPPPPPPPPP.", ".PPPPPPPPPPPPPP.", ".PP.PPP..PPP.PP.", ".P...PP..PP...P.", "................"] },
  inky: { x: 96, y: 140, rows: ["................", "......CCCC......", "....BBCCCCBB....", "...WBBWCCWBBW...", "..CWWWWCCWWWWC..", "..CWWWWCCWWWWC..", "..CCWWCCCCWWCC..", ".CCCCCCCCCCCCCC.", ".CCCCCCCCCCCCCC.", ".CCCCCCCCCCCCCC.", ".CCCCCCCCCCCCCC.", ".CCCCCCCCCCCCCC.", ".CCCCCCCCCCCCCC.", ".CC.CCC..CCC.CC.", ".C...CC..CC...C.", "................"] },
  clyde: { x: 128, y: 140, rows: ["................", "......OOOO......", "....BBOOOOBB....", "...WBBWOOWBBW...", "..OWWWWOOWWWWO..", "..OWWWWOOWWWWO..", "..OOWWOOOOWWOO..", ".OOOOOOOOOOOOOO.", ".OOOOOOOOOOOOOO.", ".OOOOOOOOOOOOOO.", ".OOOOOOOOOOOOOO.", ".OOOOOOOOOOOOOO.", ".OOOOOOOOOOOOOO.", ".OO.OOO..OOO.OO.", ".O...OO..OO...O.", "................"] },
};
// the arcade's colors (linear-ish, a little deeper so they read as petals in sunlight)
const OTHER = [[0.75, 0.2, 0.9], [0.55, 0.4, 1], [1, 0.55, 0.45], [1, 0.7, 0.35], [0.6, 0.9, 0.2], [0.95, 0.3, 0.55], [0.4, 0.6, 1], [1, 0.95, 0.6], [0.85, 0.75, 1], [0.95, 0.15, 0.35], [0.3, 0.8, 0.6]]; // (the lookalikes' own colors: violet, lavender, coral, apricot, lime, rose, cornflower, cream, lilac, crimson, jade)
const COL = { Y: [1, 0.85, 0.02], R: [0.85, 0.02, 0.02], P: [1, 0.5, 0.85], C: [0.02, 0.85, 0.95], O: [1, 0.45, 0.06], W: [0.95, 0.95, 1], B: [0.05, 0.08, 0.9] };
const RANGE = { pac: [2.4, 9], blinky: [12, 25], pinky: [5, 15], inky: [5.5, 21], clyde: [6, 22] }; /* (spread deep: the deeper, the sooner a shape falls apart a step off the line; the owner: "only start to notice it when you're close, and from the correct angle") */ /* (Blinky behind Pinky, or his stems hang down across her) */ // (how far each one's plants stand)
const PATCH = { pac: 22, blinky: 14, pinky: 14, inky: 13, clyde: 13 }; // (how many plants make it)
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, R = (a, b) => a + (b - a) * rnd();
// the spot's frame: f forward, r right, u up; a point on the game's screen
const F = new THREE.Vector3(Math.cos(SPOT.yaw), 0, Math.sin(SPOT.yaw)), RT = new THREE.Vector3(-F.z, 0, F.x), UP = new THREE.Vector3(0, 1, 0);
export const screenDir = (px, py) => F.clone().multiplyScalar(D0).addScaledVector(RT, (px - 112) * PS).addScaledVector(UP, (144 - py) * PS).normalize();
// what's kept clear of the garden's other plants: the cone from the spot over the five, out past the farthest
export function nearView(x, z, m) { const dx = x - SPOT.x, dz = z - SPOT.z, a = dx * F.x + dz * F.z; if (a < -0.5 || a > 27) return false; return Math.abs(dx * RT.x + dz * RT.z) < 0.13 * Math.max(0, a) + m; } // (the cone, m meters wider: for trees and undergrowth)
// can something h meters tall standing at (x, z) come in front of a figure from the spot? (its top below Pac-Man's bottom edge, or behind him and lower than the ghosts' feet)
// THE GLADE (the owner: "a little more open so that as you approach you are looking at it from the side or 2/3 behind it ... oh, look at all those nice flowers"):
// an open meadow round the figures reaching to the walk on the side you come from; no trees or thickets in it, wildflowers and lookalikes all through it
export const GLADE = { x: SPOT.x + F.x * 12 - RT.x * 3, z: SPOT.z + F.z * 12 - RT.z * 3, a: 16, b: 13 };
export function glade(x, z, m = 0) { const dx = x - GLADE.x, dz = z - GLADE.z, u = (dx * F.x + dz * F.z) / (GLADE.a + m), v = (dx * RT.x + dz * RT.z) / (GLADE.b + m); return u * u + v * v < 1; }
// would something this tall, here, throw the afternoon's shadow into the glade? (the sun at the trip's arrival: garden.js sunDir at DAY * 0.375, 34 degrees up)
const SHD = { x: 0.858, z: -0.514 }; export function shades(x, z, h) { for (let k = 0; k <= h * 1.5; k += 1.5) if (glade(x + SHD.x * k, z + SHD.z * k, -2)) return true; return false; }
export function lowEnough(x, z, h) { const dx = x - SPOT.x, dz = z - SPOT.z, a = dx * F.x + dz * F.z; if (a < 0.3) return true; return (EYE - h) / a >= 0.33 || (a > 6 && h <= 0.45); }
export function inView(x, z) { const dx = x - SPOT.x, dz = z - SPOT.z, a = dx * F.x + dz * F.z; if (a < 0.5 || a > 26) return false; const s = Math.abs(dx * RT.x + dz * RT.z) / a; return s < 0.13; }
// a bloom: a soft dome of petals facing +z, its outline a circle of radius ~1
function bloomGeo() {
  const parts = [], petal = (a, len, w, tilt, z0) => { const g = new THREE.CircleGeometry(1, 10); g.scale(w, len / 2, 1); g.translate(0, len / 2, 0); g.rotateX(-tilt); g.rotateZ(a); g.translate(0, 0, z0); parts.push(g); };
  for (let i = 0; i < 14; i++) petal(i * 2 * PI / 14, 0.98, 0.3, 0.35, 0);
  for (let i = 0; i < 10; i++) petal(i * 2 * PI / 10 + 0.3, 0.7, 0.28, 0.75, 0.08);
  for (let i = 0; i < 7; i++) petal(i * 2 * PI / 7 + 0.1, 0.42, 0.22, 1.1, 0.18);
  const c = new THREE.SphereGeometry(0.22, 10, 6); c.scale(1, 1, 0.6); c.translate(0, 0, 0.28); parts.push(c);
  let n = 0; for (const p of parts) n += (p.index ? p.index.count : p.attributes.position.count); const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const p of parts) { const q = p.index ? p.toNonIndexed() : p; q.computeVertexNormals(); pos.set(q.attributes.position.array, o * 3); const nn = q.attributes.normal.array; for (let i = 0; i < nn.length; i += 3) { const z = nn[i + 2] < 0 ? -1 : 1; nor[o * 3 + i] = nn[i] * z * 0.5; nor[o * 3 + i + 1] = nn[i + 1] * z * 0.5; nor[o * 3 + i + 2] = Math.abs(nn[i + 2]) * 0.5 + 0.5; } o += q.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); return g;
}
export function makeWitness(scene, ground, decoys = []) {
  seed = 11; const V = new THREE.Vector3(SPOT.x, ground(SPOT.x, SPOT.z) + EYE, SPOT.z), blooms = [], stems = [], leaves = [], group = new THREE.Group(); scene.add(group);
  // NOTHING GREEN IN FRONT OF THEM from the spot (the owner: "the pac man circle is a pure yellow circle, and not blocked by the flower stems"): each patch's
  // stems meet behind its blooms, each bloom held by a stalk straight back along its own line of sight (so the bloom itself hides it); lower patches stand
  // nearer, so a stem hanging down from one above passes behind them; and every stem and leaf is checked against every bloom, a patch rerouted further
  // back until nothing of it covers any petal (api.covered counts what's left: 0)
  const patches = [];
  for (const [name, ch] of Object.entries(CHARS)) {
    const px = []; ch.rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== ".") px.push({ x: ch.x - 8 + i + 0.5, y: ch.y - 8 + j + 0.5, c }); }));
    // patches: seeds spread over the sprite, each pixel to the nearest (a little noise in the distance, so the edges between them wander)
    const seeds = []; for (let k = 0; k < PATCH[name]; k++) { const p = px[Math.floor(rnd() * px.length)]; seeds.push({ x: p.x + R(-0.3, 0.3), y: p.y + R(-0.3, 0.3), list: [] }); }
    for (const p of px) { let best = null, bd = 1e9; for (const s of seeds) { const d = (s.x - p.x) ** 2 + (s.y - p.y) ** 2 * 0.8 + rnd() * 0.6; if (d < bd) { bd = d; best = s; } } best.list.push(p); }
    const [t0, t1] = RANGE[name], fig = [];
    for (const s of seeds) { if (!s.list.length) continue; const cy = s.list.reduce((a, p) => a + p.y, 0) / s.list.length, cx = s.list.reduce((a, p) => a + p.x, 0) / s.list.length;
      let t = Math.max(t0, Math.min(t1, t1 - (cy - (ch.y - 8)) / 16 * (t1 - t0) + R(-0.14, 0.14) * (t1 - t0))); /* (the lower, the nearer) */
      const dc = screenDir(cx, cy); for (;;) { const P = V.clone().addScaledVector(dc, t); if (P.y - ground(P.x, P.z) > 0.25 || t < 1.2) break; t *= 0.9; } // (never into the ground)
      const heads = s.list.map((p) => { const d = screenDir(p.x, p.y), tt = t * (1 + R(-0.02, 0.02)), P = V.clone().addScaledVector(d, tt), r = PS * (tt / (D0 / d.dot(F))) * 0.82; return { P, r, d, tt, c: COL[p.c] }; });
      const pt = { heads, dc, t, tmax: Math.max(...heads.map((h) => h.tt)), fig, jx: R(-0.15, 0.15), jz: R(-0.15, 0.15), lv: [] }; for (let k = 0; k < 20; k++) pt.lv.push([R(0, 1), R(0, 2 * PI), R(0.3, 0.55)]); fig.push(pt); patches.push(pt); for (const h of heads) { h.pt = pt; blooms.push(h); } }
  }
  // a stem as the polyline it's drawn as (a slight bow), so what's checked is what's drawn
  const line = (a, b) => { const d = b.clone().sub(a), L = d.length(), side = new THREE.Vector3(-d.z, 0, d.x); if (side.lengthSq() < 1e-8) side.set(1, 0, 0); side.normalize().multiplyScalar(L * 0.04); return Array.from({ length: 5 }, (_, i) => a.clone().addScaledVector(d, i / 4).addScaledVector(side, Math.sin(PI * i / 4))); };
  // a plant: a stem from the ground up to a fork under its blooms, one to the back of each bloom (upright, as a plant grows; the owner, after stalks
  // run straight back along the sight lines came out as "the most bizarre looking plants I've ever seen")
  const build = (pt) => { const C = pt.heads.reduce((a, h) => a.add(h.P), new THREE.Vector3()).multiplyScalar(1 / pt.heads.length), foot = new THREE.Vector3(C.x + pt.jx, ground(C.x, C.z) - 0.05, C.z + pt.jz), fork = new THREE.Vector3().lerpVectors(foot, C, 0.72); fork.y = Math.max(fork.y - 0.25, foot.y + 0.1);
    const st = [{ pts: line(foot, fork), r: 0.014 + 0.004 * Math.sqrt(pt.heads.length) * Math.min(2, pt.t / 8) }];
    for (const h of pt.heads) st.push({ pts: line(fork, h.P.clone().addScaledVector(h.d, h.r * 0.6)), r: 0.004 + h.r * 0.12 });
    const H = fork.y - foot.y, lf = []; pt.lv.slice(0, 6 + Math.round(H * 3)).forEach(([u0, a, l], k) => { const u = k === 0 ? 0 : u0 ** 1.4 * 0.6, at = foot.clone().lerp(fork, u), len = l * Math.min(1.5, 0.7 + H * 0.25) * (1 - 0.5 * u); lf.push([at, a, len, 0]); }); return { st, lf }; };
  // what of a leaf counts for covering: its midrib, as two segments as wide as it is
  const leafSegs = ([f, a, len, h]) => { const c = Math.cos(a), s = Math.sin(a), b = new THREE.Vector3(f.x, f.y + h, f.z), m = new THREE.Vector3(f.x + c * len * 0.5, f.y + h + len * 0.3, f.z + s * len * 0.5), e = new THREE.Vector3(f.x + c * len, f.y + h + len * 0.12, f.z + s * len); return [[b, m, len * 0.28], [m, e, len * 0.2]]; };
  // does segment a-b (radius rad) come in front of bloom h from the spot? the closest approach between it and the sight line V -> h.P
  const u = new THREE.Vector3(), w0 = new THREE.Vector3(), e1 = new THREE.Vector3();
  const covers = (a, b, rad, h) => { const L = h.tt; u.copy(h.d); e1.subVectors(b, a); w0.subVectors(V, a); const A = 1, B = u.dot(e1), C = e1.dot(e1), D = u.dot(w0), E = e1.dot(w0), den = A * C - B * B; let sc, tc; if (den < 1e-9) { sc = 0; tc = C > 0 ? E / C : 0; } else { sc = (B * E - C * D) / den; tc = (A * E - B * D) / den; }
    tc = Math.max(0, Math.min(1, tc)); sc = Math.max(0, Math.min(L, B * tc - D)); /* (re-solve s for the clamped t) */ const cpR = V.clone().addScaledVector(u, sc), cpS = a.clone().addScaledVector(e1, tc); const dist = cpR.distanceTo(cpS); return sc < L - h.r * 0.2 && sc > 0.3 && dist < h.r * 1.1 * (sc / L) + rad; };
  const hits = (pt, parts) => { let n = 0; for (const h of blooms) { if (h.pt === pt) continue; for (const [a, b, rad] of parts) if (covers(a, b, rad, h)) { n++; break; } } return n; };
  const segsOf = (st) => { const out = []; for (const s of st) { if (s.stalk) continue; for (let i = 0; i < s.pts.length - 1; i++) out.push([s.pts[i], s.pts[i + 1], s.r]); } return out; };
  let covered = 0;
  for (const pt of patches) { const b = build(pt); covered += hits(pt, segsOf(b.st)); for (const st of b.st) stems.push(st); for (const l of b.lf) leaves.push(l); } /* (covered: how many blooms a stem crosses from the spot, for the record; the owner let that go) */
  // LOOKALIKES (the owner: "way more similar tall bushes and flowers so this patch doesn't stand out"): plants built exactly the same way, the same
  // flower heads in the same arcade colors on the same little grid, at the same sizes and heights, each facing its own way, all through the wood
  const dBlooms = [], dStems = [], dLeaves = [], MAIN = ["Y", "R", "P", "C", "O", "Y", "R", "P", "C", "O", "W", "B"];
  const scr = (P) => { const d = P.clone().sub(V), a = d.dot(F); if (a < 0.2) return null; return [112 + d.dot(RT) / a * D0 / PS, 144 - d.y / a * D0 / PS]; };
  for (const [x, z] of decoys) { const t = R(2.4, 17), ps = PS * t / D0, a = R(0, 2 * PI), f = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), rt = new THREE.Vector3(-f.z, 0, f.x), hy = R(0.5, 1.3) + R(0, 1) * R(0, 1) * 3, n = Math.round(R(5, 30)), main = MAIN[Math.floor(rnd() * MAIN.length)], eyes = rnd() < 0.25, other = rnd() < 0.55 ? OTHER[Math.floor(rnd() * OTHER.length)].map((v) => Math.min(1, v * R(0.75, 1.15))) : rnd() < 0.5 ? COL[main].map((v) => Math.min(1, v * R(0.6, 0.85) + R(0, 0.12))) : null; /* (more than half in colors of their own, or a shade off the game's: the owner, so the patch isn't "a weirdly specifically shaped flower section") */
    const cells = [[0, 0]], has = new Set(["0,0"]); while (cells.length < n) { const [cx, cy] = cells[Math.floor(rnd() * cells.length)], [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(rnd() * 4)], k = (cx + dx) + "," + (cy + dy); if (!has.has(k)) { has.add(k); cells.push([cx + dx, cy + dy]); } }
    const g0 = ground(x, z), heads = cells.map(([cx, cy]) => { const P = new THREE.Vector3(x, g0 + hy, z).addScaledVector(rt, cx * ps).add(new THREE.Vector3(0, -cy * ps, 0)).addScaledVector(f, -ps * R(-1, 1) * 0.6), c = eyes && rnd() < 0.2 ? (rnd() < 0.6 ? "W" : "B") : main; return { P, r: ps * 0.82, d: f.clone().negate(), face: f, c: c === main && other ? other : COL[c] }; });
    if (heads.some((h) => { const q = scr(h.P); return q && ((q[0] > 74 && q[0] < 150 && q[1] > 92 && q[1] < 240) || (h.P.distanceTo(V) < 6 && q[0] > -20 && q[0] < 244 && q[1] > -20 && q[1] < 308)); })) continue; /* (none where a figure is, from the spot, and none big and near on the game's screen) */ const pt = { heads, t, jx: R(-0.15, 0.15), jz: R(-0.15, 0.15), lv: [] }; for (let k = 0; k < 20; k++) pt.lv.push([R(0, 1), R(0, 2 * PI), R(0.3, 0.55)]); const b = build(pt); if (nearView(x, z, 1.5) && hits(pt, [...segsOf(b.st), ...b.lf.flatMap(leafSegs)])) continue; /* (nor a stem or leaf across one) */ for (const h of heads) dBlooms.push(h); for (const st of b.st) dStems.push(st); for (const l of b.lf) dLeaves.push(l); }
  // the blooms: one instanced mesh, each facing the spot (so its outline is round from there)
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), Cc = new THREE.Color();
  const meshes = (blooms, stems, leaves, group) => {
  const bm = new THREE.MeshStandardMaterial({ roughness: 0.65, side: THREE.DoubleSide, transparent: true, opacity: 1 }), bi = new THREE.InstancedMesh(bloomGeo(), bm, blooms.length);
  blooms.forEach((b, i) => { Q.setFromUnitVectors(Z, b.face || V.clone().sub(b.P).normalize()); const roll = new THREE.Quaternion().setFromAxisAngle(Z, R(0, 2 * PI)); Q.multiply(roll); M4.compose(b.P, Q, S.setScalar(b.r)); bi.setMatrixAt(i, M4); bi.setColorAt(i, Cc.setRGB(...b.c)); });
  bi.castShadow = true; bi.receiveShadow = true; bi.frustumCulled = false; group.add(bi);
  // stems (tapering tubes, a slight bow) and leaves at the feet: one mesh each
  { const P = [], N = []; const poly = (pts, r) => { const n = 5, rings = pts.map((c, i) => { const ax = (i < pts.length - 1 ? pts[i + 1].clone().sub(c) : c.clone().sub(pts[i - 1])).normalize(), uu = new THREE.Vector3().crossVectors(ax, Math.abs(ax.y) > 0.9 ? RT : UP).normalize(), vv = new THREE.Vector3().crossVectors(ax, uu), rr = r * (1 - 0.4 * i / (pts.length - 1)); return Array.from({ length: n }, (_, k) => { const an = k / n * 2 * PI, o = uu.clone().multiplyScalar(Math.cos(an)).addScaledVector(vv, Math.sin(an)); return [c.clone().addScaledVector(o, rr), o]; }); });
      for (let s = 0; s < rings.length - 1; s++) { const r0 = rings[s], r1 = rings[s + 1]; for (let k = 0; k < n; k++) { const k1 = (k + 1) % n; for (const [p, o] of [r0[k], r1[k], r1[k1], r0[k], r1[k1], r0[k1]]) { P.push(p.x, p.y, p.z); N.push(o.x, o.y, o.z); } } } };
    for (const st of stems) poly(st.pts, st.r);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2c5a1e, roughness: 0.8, transparent: true })); m.castShadow = true; m.receiveShadow = true; group.add(m); }
  { const P = []; for (const [f, a, len, h] of leaves) { const c = Math.cos(a), s = Math.sin(a), w = len * 0.28, b = [f.x, f.y + h, f.z], m = [f.x + c * len * 0.5, f.y + h + len * 0.3, f.z + s * len * 0.5], e = [f.x + c * len, f.y + h + len * 0.12, f.z + s * len]; const l = [m[0] - s * w, m[1], m[2] + c * w], r = [m[0] + s * w, m[1], m[2] - c * w]; P.push(...b, ...l, ...m, ...b, ...m, ...r, ...l, ...e, ...m, ...m, ...e, ...r); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2f6a22, roughness: 0.75, side: THREE.DoubleSide, transparent: true })); m.receiveShadow = true; group.add(m); }
  };
  meshes(blooms, stems, leaves, group); group.children[0].renderOrder = 998.5; /* (the figures' blooms, the first added, drawn after the veil: they never dim with the wood) */
  // as the game fades in the blooms brighten to exactly the sprites' colors, unlit, so they're the game's own picture when it takes over (the owner)
  const glowU = { value: 0 }, fm = group.children[0].material; fm.onBeforeCompile = (sh) => { sh.uniforms.uGlow = glowU; sh.fragmentShader = "uniform float uGlow;\n" + sh.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight = mix(outgoingLight, vColor.rgb * 0.85, uGlow);\n#include <opaque_fragment>"); }; fm.customProgramCacheKey = () => "witness-glow"; const others = new THREE.Group(); scene.add(others); meshes(dBlooms, dStems, dLeaves, others); /* (the lookalikes stay when the figures fade for the game) */
  // the game's own picture, on the screen's plane, over everything: its black see-through, so the garden stays behind the maze
  const ov = new THREE.Mesh(new THREE.PlaneGeometry(224 * PS, 288 * PS), new THREE.ShaderMaterial({ uniforms: { uArt: { value: null }, uFade: { value: 0 }, uHush: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: "varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D uArt; uniform float uFade, uHush; varying vec2 vU; void main() { vec2 t = (floor(vU * vec2(224.0, 288.0)) + 0.5) / vec2(224.0, 288.0); vec3 c = texture2D(uArt, t).rgb; float a = max(c.r, max(c.g, c.b)); if (a < 0.01) discard; vec2 px = vec2(vU.x * 224.0, (1.0 - vU.y) * 288.0); if (uHush > 0.5 && px.x > 64.0 && px.x < 168.0 && px.y > 108.0 && px.y < 124.0 && c.r < 0.5 && c.g > 0.5 && c.b > 0.5) discard; /* (PLAYER ONE, cyan, across Blinky's flowers while the tune plays: left out here; the owner, \"ugly\") */ float al = smoothstep(0.0, 0.12, a); gl_FragColor = vec4(pow(c, vec3(2.2)) / max(al, 0.01) * 0.85, al * uFade); }" })); /* (the game's colors are sRGB: into the renderer's linear light, or Pinky comes out white) */
  ov.position.copy(V).addScaledVector(F, D0); ov.lookAt(V); ov.renderOrder = 999; ov.frustumCulled = false; ov.visible = false; scene.add(ov);
  // a dark panel behind the game's picture only, its edges feathered: the game area darkened a LOT, the rest of the view left as it is (the owner, 2026-12-17: it was a light veil over the whole view)
  const feather = (() => { const c = document.createElement("canvas"); c.width = 112; c.height = 144; const x = c.getContext("2d"), im = x.createImageData(112, 144), E = 6; for (let j = 0; j < 144; j++) for (let i = 0; i < 112; i++) { const d = Math.min(i + 0.5, 111.5 - i, j + 0.5, 143.5 - j) / E, a = d >= 1 ? 1 : d * d * (3 - 2 * d), o = (j * 112 + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = Math.round(a * 255); im.data[o + 3] = 255; } x.putImageData(im, 0, 0); return new THREE.CanvasTexture(c); })();
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(224 * PS * 1.1, 288 * PS * 1.07), new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: feather, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false })); veil.position.copy(ov.position); veil.quaternion.copy(ov.quaternion); veil.renderOrder = 998; veil.frustumCulled = false; veil.visible = false; scene.add(veil);
  const api = { V, group, count: blooms.length, decoys: dBlooms.length, covered, ov,
    setGame(tx) { ov.material.uniforms.uArt.value = tx; },
    glow(k) { glowU.value = k; },
    hush(on) { ov.material.uniforms.uHush.value = on ? 1 : 0; }, show(k) { veil.material.opacity = 0.9 * k; veil.visible = k > 0.001; ov.material.uniforms.uFade.value = k; ov.visible = k > 0.001 && !!ov.material.uniforms.uArt.value; },
    // where the screen lies in the window (for the page under it: clicks), with the view locked straight at it
    glassAt(w, h) { const b = h * Math.tan(29 * PI / 180) / Math.tan(31 * PI / 180), a = b * 224 / 288; return { x: (w - a) / 2, y: (h - b) / 2, w: a, h: b }; },
    // how near the shape is to forming: the eye's distance from the spot (meters) and the view's angle off it (radians)
    off(eye, look) { return [Math.hypot(eye.x - V.x, eye.z - V.z, (eye.y - V.y) * 0.5), Math.acos(Math.max(-1, Math.min(1, look.dot(F))))]; },
    fade(k) { group.visible = k > 0.001; for (const o of group.children) { o.material.opacity = k; o.material.depthWrite = k > 0.99; } } };
  return api;
}
