// Plants for the base's garden, leaf by leaf (the owner, 2026-12-10: the first garden was "very plain looking"; blobs of green read as cheap). Every leaf a curved,
// folded strip with both faces (the bake lights each), every plant gathered into one piece per bed / tray with its own colours per leaf (kit.js `cols`).
// Deterministic: a seeded random, so the bake matches what's drawn.
import * as THREE from "three";
import { geo, ball } from "./shapes.js";
const PI = Math.PI;
export function plantKit(add, seed = 5) {
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647), J = (c, k = 0.12) => c.map((v) => v * (1 - k + 2 * k * R()));
  // a gathering of leaves, fruit and stems: one piece in the end
  const mesh = () => { const P = [], N = [], C = [], I = []; const v = (p, n, c) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(c[0], c[1], c[2]); return P.length / 3 - 1; };
    const M = { v, I, n: () => P.length / 3,
      put(g, at, col, size = [1, 1, 1], turn = 0) { const p = g.attributes.position, n = g.attributes.normal, o = P.length / 3, cy = Math.cos(turn), sy = Math.sin(turn); for (let i = 0; i < p.count; i++) { const x = p.getX(i) * size[0], y = p.getY(i) * size[1], z = p.getZ(i) * size[2], nx = n.getX(i) / size[0], ny = n.getY(i) / size[1], nz = n.getZ(i) / size[2], l = Math.hypot(nx, ny, nz) || 1; v([at[0] + x * cy - z * sy, at[1] + y, at[2] + x * sy + z * cy], [(nx * cy - nz * sy) / l, ny / l, (nx * sy + nz * cy) / l], col); } if (g.index) for (const q of g.index.array) I.push(q + o); else for (let i = 0; i < p.count; i++) I.push(i + o); },
      done(m = "paint", o = {}) { if (!I.length) return; const g = geo(P, N, I); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(C), 3)); add(g, m, { cols: true, ...o }); } };
    return M; };
  // a leaf: from P, heading yaw (0 = +x), rising at elev, len long, wid wide (half-width), bending down by droop over its length; fold lifts its edges (cupped)
  const leaf = (M, P, yaw, elev, len, wid, droop, col, o = {}) => { const n = o.n || 4, shape = o.shape || "oval", fold = o.fold ?? 0.25, cy = Math.cos(yaw), sy = Math.sin(yaw), side = [-sy, 0, cy]; let p = P.slice(), e = elev; const rows = [];
    for (let i = 0; i <= n; i++) { const t = i / n, ce = Math.cos(e), se = Math.sin(e), f = [cy * ce, se, sy * ce], up = [-cy * se, ce, -sy * se];
      const w = wid * (shape === "blade" ? (1 - t) ** 0.8 * (i === n ? 0 : 1) + (i === n ? 0 : 0) : shape === "round" ? Math.sin(PI * Math.min(t * 0.95 + 0.04, 1)) ** 0.45 : shape === "long" ? Math.sin(PI * t) ** 0.5 * (1 - 0.35 * t) : Math.sin(PI * t) ** 0.75);
      rows.push({ p: p.slice(), up, w, c: col.map((q) => q * (0.72 + 0.38 * t)) }); if (i < n) { p = p.map((q, k) => q + f[k] * len / n); e -= droop / n; } }
    for (const sd of [1, -1]) { const ids = rows.map(({ p, up, w, c }) => { const off = up.map((q) => q * 0.0012 * sd), nn = up.map((q) => q * sd), E = (k) => p.map((q, j) => q + side[j] * w * k + up[j] * fold * w + off[j]); return [M.v(E(-1), nn, c), M.v(p.map((q, j) => q + off[j]), nn, c.map((q) => q * 1.12)), M.v(E(1), nn, c)]; });
      for (let i = 0; i < n; i++) { const [a, b, c] = ids[i], [d, e2, f2] = ids[i + 1], T = (x, y, z) => (sd > 0 ? M.I.push(x, y, z) : M.I.push(x, z, y)); T(a, b, d); T(b, e2, d); T(b, c, e2); T(c, f2, e2); } } };
  // a rosette (lettuce, strawberry, herbs in a tray): cnt leaves round P, the outer ones lower
  const rosette = (M, P, cnt, len, wid, col, o = {}) => { const rot = o.rot ?? R() * 6.28; for (let i = 0; i < cnt; i++) { const t = i / cnt, outer = 1 - t, yaw = rot + i * 2.39996, l = len * (0.6 + 0.4 * outer) * (0.85 + 0.3 * R());
    leaf(M, [P[0] + Math.cos(yaw) * 0.006, P[1] + (1 - outer) * len * 0.12, P[2] + Math.sin(yaw) * 0.006], yaw, (o.elev ?? 0.5) + (1 - outer) * (o.rise ?? 0.8) + (R() - 0.5) * 0.2, l, wid * (0.75 + 0.35 * R()), (o.droop ?? 0.6) * (0.5 + outer), J(o.cols ? o.cols[i % o.cols.length] : col), { shape: o.shape || "round", fold: o.fold ?? 0.45, n: o.n || 4 }); } };
  // a tuft of blades (grass, wheat, reeds)
  const tuft = (M, P, cnt, len, col, o = {}) => { for (let i = 0; i < cnt; i++) { const yaw = R() * 6.28, r = (o.spread ?? 0.04) * R(); leaf(M, [P[0] + Math.cos(yaw) * r, P[1], P[2] + Math.sin(yaw) * r], yaw, (o.elev ?? 1.25) + (R() - 0.5) * 0.35, len * (0.55 + 0.6 * R()), o.wid ?? 0.006, (o.droop ?? 1.0) * (0.5 + R()), J(col, 0.18), { shape: "blade", fold: 0, n: 3 }); } };
  // a leafy stem (basil, peppers, tomatoes): a stem up from P, leaves in pairs along it; returns the points along the stem
  const stemmed = (M, P, h, lean, leaves, lenL, widL, col, stemCol, o = {}) => { const pts = []; const yaw0 = R() * 6.28; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([P[0] + Math.cos(yaw0) * lean * t * t + (o.zig ? Math.sin(t * 9) * 0.02 : 0), P[1] + h * t, P[2] + Math.sin(yaw0) * lean * t * t]); }
    const sg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), 12, o.stemR ?? 0.006, 5, false); M.put(sg, [0, 0, 0], stemCol);
    for (let i = 0; i < leaves; i++) { const t = 0.15 + 0.85 * i / leaves, k = Math.min(5, Math.floor(t * 6)), u = t * 6 - k, a = pts[k], b = pts[k + 1] || pts[k], q = a.map((v, j) => v + (b[j] - v) * u), yaw = i * 2.2 + R() * 0.6, sz = 1 - 0.45 * t; leaf(M, q, yaw, 0.35 + R() * 0.4, lenL * sz * (0.8 + 0.4 * R()), widL * sz, 0.7, J(col), { shape: o.shape || "oval", fold: o.fold ?? 0.3 }); }
    return pts; };
  const fruit = (M, at, r, col, size = [1, 1, 1]) => M.put(ball(r, 8, 6), at, J(col, 0.08), size);
  const stalk = (M, pts, r, col) => M.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), Math.max(4, pts.length * 4), r, 6, false), [0, 0, 0], col);
  return { R, J, mesh, leaf, rosette, tuft, stemmed, fruit, stalk };
}
