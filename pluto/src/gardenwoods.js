// The garden's woods (the owner, 2026-12-17): below the bottom lawn a wood you walk through on one winding path, which starts at a round
// stone disc at the lawn's edge and leads out from it, like a line drawn from a Witness puzzle's start circle, and comes back out at an end nub
// further along the lawn. Off the path the wood is thick (you can't leave it). Somewhere along it, in a glade to one side, is the illusion
// (gardenwitness.js SPOT is a point of the path); nothing of it lines up from the house, the lawn or anywhere else on the path.
import * as THREE from "three";
import { SPOT, nearView } from "./gardenwitness.js";
const PI = Math.PI;
export const WOODS = { x: 56, z1: 120 }; // (as wide as the bottom lawn; the hills rise beyond both)
export const edge = (x) => Math.abs(x) < 4 ? 46.4 : 47.4 + 1.2 * Math.sin(x * 0.13) + 0.8 * Math.sin(x * 0.31 + 1); /* (right at the foot of the terraces: the owner, "can't the walk just start right at the bottom?"; the stairs land at 44.8) */ // (the lawn's south edge, where the trees begin)
export const inWoods = (x, z) => Math.abs(x) < WOODS.x + 1 && z > edge(x) && z < WOODS.z1 + 1;
export const woodsK = (x, z) => { const t = Math.max(0, Math.min(1, (z - edge(x) + 1) / 5)); return t * t * (3 - 2 * t); }; // (0 on the lawn, 1 in the wood)
// the path's line: a curve through these points (the spot is one of them)
const CTRL = [[0, 96.2], [2, 103], [-3, 109], [-11, 113], [-17, 120], [-19, 128], [SPOT.x, 136], [-21, 143], [-14, 149], [-3, 153], [9, 150], [20, 155], [32, 152], [41, 143], [44, 132], [39, 122], [30, 117], [24, 109], [21, 102], [20, 96.8]].map(([x, z]) => [x, z - (136 - SPOT.z)]); /* (laid out first with the spot at z 136, moved up whole) */
export const START = { x: CTRL[0][0], z: CTRL[0][1], r: 1.3 }, END = { x: CTRL[CTRL.length - 1][0], z: CTRL[CTRL.length - 1][1], r: 0.75 }, HALF = 0.7;
export const PTS = (() => { const out = [], P = CTRL; for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)], n = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.25);
  for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); out.push({ x: f(p0[0], p1[0], p2[0], p3[0]), z: f(p0[1], p1[1], p2[1], p3[1]) }); } } out.push({ x: P[P.length - 1][0], z: P[P.length - 1][1] }); return out; })();
// how far from the path's middle line (a grid of 4 m cells, each listing the points near it)
const CELL = 4, grid = new Map(); PTS.forEach((p, i) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = (Math.floor(p.x / CELL) + a) + "," + (Math.floor(p.z / CELL) + b); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); } });
export function pathDist(x, z) { const L = grid.get(Math.floor(x / CELL) + "," + Math.floor(z / CELL)); if (!L) return 99; let d = 99; for (const i of L) { const p = PTS[i], q = PTS[Math.min(PTS.length - 1, i + 1)], ex = q.x - p.x, ez = q.z - p.z, l2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - p.x) * ex + (z - p.z) * ez) / l2)); d = Math.min(d, Math.hypot(x - p.x - ex * t, z - p.z - ez * t)); } return d; }
// on the path (its disc and nub included)?
export const onPath = (x, z, m = 0) => pathDist(x, z) < HALF + m || Math.hypot(x - START.x, z - START.z) < START.r + m || Math.hypot(x - END.x, z - END.z) < END.r + m;
// what's kept clear of trees and undergrowth: the path and the glade the illusion stands in
export const clearOf = (x, z, m) => onPath(x, z, m) || nearView(x, z, m);
// the trunks, the only thing in the wood you can't walk through (the owner: "you should be able to free-walk the woods"); filled by makeWoods
const trunks = new Map(); export function trunk(x, z) { const L = trunks.get(Math.floor(x / CELL) + "," + Math.floor(z / CELL)); if (L) for (const [tx, tz, r] of L) if (Math.hypot(x - tx, z - tz) < r) return true; return false; }

// the path drawn: a ribbon of pale fine gravel laid on the ground, the disc and the nub; the trees
export function makeWoods(scene, ground, noisy, R) {
  const pathM = noisy(new THREE.MeshStandardMaterial({ color: 0xbfac8a, roughness: 0.97, side: THREE.DoubleSide }), 0.22, 9), edgeM = noisy(new THREE.MeshStandardMaterial({ color: 0x6a5c49, roughness: 0.97, side: THREE.DoubleSide }), 0.25, 6);
  const ribbon = (half, lift, m) => { const pos = [], idx = []; const n = PTS.length; for (let i = 0; i < n; i++) { const p = PTS[Math.max(0, i - 1)], q = PTS[Math.min(n - 1, i + 1)], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; for (let k = 0; k <= 4; k++) { const s = (k / 4 * 2 - 1) * half, x = PTS[i].x + nx * s, z = PTS[i].z + nz * s; pos.push(x, ground(x, z) + lift, z); } if (i) for (let k = 0; k < 4; k++) { const a = (i - 1) * 5 + k, b = i * 5 + k; idx.push(a, b, a + 1, a + 1, b, b + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; scene.add(o); };
  const disc = (c, r, lift, m) => { const g = new THREE.CircleGeometry(r, 48); g.rotateX(-PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + c.x, z = p.getZ(i) + c.z; p.setXYZ(i, x, ground(x, z) + lift, z); } g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; scene.add(o); };
  ribbon(HALF + 0.12, 0.045, edgeM); ribbon(HALF, 0.06, pathM); disc(START, START.r + 0.12, 0.05, edgeM); disc(START, START.r, 0.065, pathM); disc(END, END.r + 0.12, 0.045, edgeM); disc(END, END.r, 0.06, pathM);
  // trees: tall trunks, crowns high up (you see between them, under the canopy), spaced like a real wood; a few placed to hide the glade from behind the spot
  const trees = [], room = (x, z, d) => trees.every((t) => Math.hypot(t[0] - x, t[1] - z) > d);
  for (const [x, z] of [[7, 0], [9.5, 3.5], [10, -3.5], [13, 0.5]]) trees.push([SPOT.x + x, SPOT.z + z, R(0.9, 1.1)]); /* (behind the spot, hiding the glade's line from further along) */
  for (let i = 0; i < 9000 && trees.length < 760; i++) { const x = R(-WOODS.x, WOODS.x), z = R(edge(x) + 0.5, WOODS.z1); const s = R(0, 1) < 0.12 ? R(1.4, 1.75) : R(0.6, 1.2); const ax = (x - SPOT.x) * Math.cos(SPOT.yaw) + (z - SPOT.z) * Math.sin(SPOT.yaw); if (onPath(x, z, 1.5 + 0.5 * s) || nearView(x, z, ax < 13 ? 0.9 + 0.3 * s : 4.2 * s) || !room( /* (close beside the sight lines where the crowns stand above the figures: a bare lane pointed at them) */x, z, R(2.6, 3.4) + 1.6 * s - 1.2)) continue; /* (big old trees among younger ones, spaced unevenly) */ trees.push([x, z, s]); }
  const crownG = (() => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.24 * (Math.sin(x * 4.1 + z * 2.3) * Math.cos(y * 3.7 - x * 1.9) * 0.5) + 0.1 * Math.sin(x * 9 + y * 7 + z * 5); p.setXYZ(i, x * k, y * k * (y < 0 ? 0.65 : 1), z * k); } g.computeVertexNormals(); return g; })();
  const trunkG = new THREE.CylinderGeometry(0.62, 1, 1, 9, 6).translate(0, 0.5, 0), limbG = new THREE.CylinderGeometry(0.45, 1, 1, 6).translate(0, 0.5, 0);
  const barkM = noisy(new THREE.MeshStandardMaterial({ color: 0x5e4e40, roughness: 0.95 }), 0.32, 4), leafM = noisy(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), 0.4, 2.6);
  const tm = new THREE.InstancedMesh(trunkG, barkM, trees.length), lm = new THREE.InstancedMesh(limbG, barkM, trees.length * 4), cm = new THREE.InstancedMesh(crownG, leafM, trees.length * 6);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color(), E = new THREE.Euler(); let nl = 0, nc = 0;
  trees.forEach(([x, z, s], i) => { const y = ground(x, z), H = R(9, 13) * s, r = R(0.2, 0.3) * s ** 1.2, lean = R(-0.04, 0.04); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = (Math.floor(x / CELL) + a) + "," + (Math.floor(z / CELL) + b); if (!trunks.has(k)) trunks.set(k, []); trunks.get(k).push([x, z, r + 0.05]); } tm.setMatrixAt(i, M.compose(P.set(x, y - 0.2, z), Q.setFromEuler(E.set(lean, R(0, 6), -lean)), S.set(r, H, r)));
    const base = [R(0.05, 0.075), R(0.11, 0.15), R(0.03, 0.045)], low = H * R(0.42, 0.5);
    for (let k = 0; k < 4; k++) { const a = k * PI / 2 + R(0, 1), up = R(0.6, 1.0), len = R(2, 3.2) * s, hy = low + k * 0.6; lm.setMatrixAt(nl++, M.compose(P.set(x, y + hy, z), Q.setFromEuler(E.set(0, -a, -up, "YZX")), S.set(r * 0.45, len, r * 0.45)));
      const ex = x + Math.cos(a) * Math.sin(up) * len, ez = z + Math.sin(a) * Math.sin(up) * len, ey = y + hy + Math.cos(up) * len, cr = R(1.8, 2.6) * s; cm.setMatrixAt(nc, M.compose(P.set(ex, ey + cr * 0.4, ez), Q.setFromAxisAngle(S.set(0, 1, 0), R(0, 6)), S.set(cr, cr * 0.8, cr))); const sh = R(0.85, 1.1); cm.setColorAt(nc++, C.setRGB(base[0] * sh, base[1] * sh, base[2] * sh)); }
    for (let k = 0; k < 2; k++) { const cr = R(2.3, 3.2) * s, hy = H * (0.72 + 0.2 * k); cm.setMatrixAt(nc, M.compose(P.set(x + R(-0.8, 0.8), y + hy, z + R(-0.8, 0.8)), Q.setFromAxisAngle(S.set(0, 1, 0), R(0, 6)), S.set(cr, cr * 0.85, cr))); const sh = 1.05 + 0.15 * k; cm.setColorAt(nc++, C.setRGB(base[0] * sh, base[1] * sh, base[2] * sh)); } });
  for (const o of [tm, lm, cm]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); }
  // THICKETS (the owner: "filled with lots of tall bushes and foliage ... so it too feels like a bit of a maze, and you can't just see across the whole forest"):
  // clumps of shrubs head-high and over, each a few lumpy masses of leaves, solid (you go round them); never on the path, never in front of the figures
  const sh = [], free = (x, z, r) => trees.every((t) => Math.hypot(t[0] - x, t[1] - z) > r * 0.7 + 0.4) && sh.every((b) => Math.hypot(b[0] - x, b[1] - z) > (r + b[2]) * 0.62);
  for (let i = 0; i < 30000 && sh.length < 1100; i++) { const x = R(-WOODS.x, WOODS.x), z = R(edge(x) + 0.8, WOODS.z1), r = R(0.9, 1.9); if (onPath(x, z, r + 0.55) || nearView(x, z, r + 0.6) || !free(x, z, r)) continue; sh.push([x, z, r, R(1.7, 3.2)]); }
  const bm = new THREE.InstancedMesh(crownG, leafM, sh.length * 3); let nb = 0;
  for (const [x, z, r, h] of sh) { const y = ground(x, z), base = [R(0.045, 0.07), R(0.1, 0.15), R(0.03, 0.05)];
    for (let k = 0; k < 3; k++) { const rr = r * R(0.6, 0.85), a = R(0, 2 * PI), o = k ? r * 0.45 : 0; bm.setMatrixAt(nb, M.compose(P.set(x + Math.cos(a) * o, y + h * (0.35 + 0.22 * k) , z + Math.sin(a) * o), Q.setFromAxisAngle(S.set(0, 1, 0), R(0, 6)), S.set(rr, h * (0.42 - 0.07 * k), rr))); const q = R(0.85, 1.15) * (1 + 0.1 * k); bm.setColorAt(nb++, C.setRGB(base[0] * q, base[1] * q, base[2] * q)); }
    for (let a2 = -1; a2 <= 1; a2++) for (let b2 = -1; b2 <= 1; b2++) { const k = (Math.floor(x / CELL) + a2) + "," + (Math.floor(z / CELL) + b2); if (!trunks.has(k)) trunks.set(k, []); trunks.get(k).push([x, z, r * 0.75]); } }
  // the canopy closed over the figures' glade (a hole of sky over it was a beacon): leaves only, high enough that from the spot they stay above Blinky's head
  const fx = Math.cos(SPOT.yaw), fz = Math.sin(SPOT.yaw), over = []; for (let a = 4; a <= 31; a += 2.6) for (const side of [-1, 1]) { const r = R(2.4, 3.4), x = SPOT.x + fx * a - fz * side * R(0.5, 2.5), z = SPOT.z + fz * a + fx * side * R(0.5, 2.5); over.push([x, ground(SPOT.x, SPOT.z) + 1.66 + 0.2 * a + r * 0.62 + 1.2, z, r]); }
  const om = new THREE.InstancedMesh(crownG, leafM, over.length); over.forEach(([x, y, z, r], i) => { om.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(S.set(0, 1, 0), R(0, 6)), S.set(r, r * 0.6, r))); om.setColorAt(i, C.setRGB(R(0.055, 0.075), R(0.12, 0.16), R(0.035, 0.05))); }); om.castShadow = om.receiveShadow = true; om.frustumCulled = false; scene.add(om);
  bm.count = nb; bm.castShadow = bm.receiveShadow = true; bm.frustumCulled = false; scene.add(bm);
  return { trees, shrubs: sh };
}
