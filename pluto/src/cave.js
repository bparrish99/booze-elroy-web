// The cave: a maze on three levels under the ice, as a block of numbers (how far each point is from the rock: negative is open air).
// The worker makes it and its walls; the rover, the camera and the lights all ask it what's solid.
import { mod, L, smooth } from "./world.js";
export const MOUTH = { x: 5980, z: 5480 };          // where it comes out, facing the sun
export const VOX = 0.75, VX = 332, VY = 98, VZ = 208, MR = 4.5, AX = 1.5; // the block; the way out's radius, its axis above the floor
export const ORG = { x: -236, y: -61, z: -78 };     // the block's corner, from the mouth
export const FLOORS = [-55, -38, -21, -8], BANDS = [-46.5, -29.5, -14.5]; // the three floors, and the last passage over them; what divides them
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function vn(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t) => t * t * (3 - 2 * t), a = s(x - i), b = s(y - j), c = s(z - k), l = (p, q, t) => p + (q - p) * t;
  return l(l(l(h3(i, j, k), h3(i + 1, j, k), a), l(h3(i, j + 1, k), h3(i + 1, j + 1, k), a), b), l(l(h3(i, j, k + 1), h3(i + 1, j, k + 1), a), l(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), a), b), c) * 2 - 1; }
// the caves to choose from: 1 to 2000, less the ones the robot driver didn't get out of (scripts/check-caves.mjs; run it again if layout or carve changes)
const NOT = new Set([67, 131, 181, 230, 255, 272, 301, 332, 346, 434, 475, 478, 481, 524, 531, 547, 565, 617, 619, 625, 629, 650, 684, 688, 693, 709, 744, 773, 882, 890, 996, 1071, 1079, 1101, 1107, 1178, 1205, 1240, 1292, 1359, 1374, 1416, 1426, 1440, 1467, 1519, 1522, 1587, 1595, 1714, 1722, 1902, 1930]);
export function anyCave() { for (;;) { const n = 1 + Math.floor(Math.random() * 2000); if (!NOT.has(n)) return n; } }
export function layout(seed) { // tunnels as short straight pieces: [x, y (floor), z] to [x, y, z], radius
  // A new one every visit, and nothing a compass could learn (the owner, who plays it too: never tell them where things are, or how
  // the levels join). Each floor is a 4 x 4 grid with cells missing, moved about. Floors are joined by corkscrews, each in a random
  // cell, a dead end on both its floors; the last one climbs to a passage over the top floor, which runs to the mouth.
  seed = ((Math.imul(seed ^ 0x5bd1e995, 2654435761) >>> 0) % 2147483645) + 1;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, pick = (a) => a[Math.floor(rnd() * a.length)], segs = [], rooms = [], cols = [], TAU = 2 * Math.PI; for (let i = 0; i < 5; i++) rnd();
  const dig = (a, b, r = 3.7, wig = 4.5) => { const n = 4, dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), w = (rnd() - 0.5) * 2 * wig, w2 = (rnd() - 0.5) * wig; let p = a; for (let i = 1; i <= n; i++) { const t = i / n, o = i === n ? 0 : w * Math.sin(Math.PI * t) + w2 * Math.sin(2 * Math.PI * t), q = [a[0] + dx * t - dz / l * o, a[1] + (b[1] - a[1]) * t, a[2] + dz * t + dx / l * o]; segs.push([p, q, r + (rnd() - 0.5) * 0.7]); p = q; } };
  const N = 4, R = 10, all = Array.from({ length: N * N }, (_, n) => n), mid = (n) => [-190 + (n % N) * 34, -48 + Math.floor(n / N) * 32], nb = (n) => { const i = n % N, j = Math.floor(n / N); return [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N).map(([a, b]) => b * N + a); };
  const grow = (shut, drop) => { // one floor: its cells, less the corkscrews' and a few more, joined the long way round, then a loop or two
    for (;;) { const cut = new Set(shut); while (cut.size < shut.length + drop) cut.add(Math.floor(rnd() * N * N)); const open = all.filter((n) => !cut.has(n)), first = pick(open), seen = new Set([first]), st = [first], E = [];
      while (st.length) { const n = st[st.length - 1], c = nb(n).filter((m) => !cut.has(m) && !seen.has(m)); if (!c.length) { st.pop(); continue; } const m = pick(c); seen.add(m); st.push(m); E.push([n, m]); }
      if (seen.size < open.length || shut.some((s) => !nb(s).some((m) => seen.has(m)))) continue;
      const has = (a, b) => E.some((e) => e.includes(a) && e.includes(b)), more = open.flatMap((n) => nb(n).filter((m) => m > n && seen.has(m) && !has(n, m)).map((m) => [n, m])); for (let k = rnd() < 0.5 ? 1 : 2; k && more.length; k--) E.push(more.splice(Math.floor(rnd() * more.length), 1)[0]);
      return { open, E, door: new Map(shut.map((s) => [s, pick(nb(s).filter((m) => seen.has(m)))])) }; } };
  const away = (F, from) => { const d = new Map([[from, 0]]), q = [from]; for (const n of q) for (const e of F.E) if (e.includes(n)) { const m = e[0] === n ? e[1] : e[0]; if (!d.has(m)) { d.set(m, d.get(n) + 1); q.push(m); } } return { d, q }; };
  let C, F; do { F = null; C = [pick(all), pick(all), pick(all)]; if (new Set(C).size < 3) continue; F = [grow([C[0]], 2), grow([C[0], C[1]], 2), grow([C[1], C[2]], 3)]; } while (!F || [1, 2].some((k) => away(F[k], F[k].door.get(C[k - 1])).d.get(F[k].door.get(C[k])) < 4)); // (the next way up is never just round the corner)
  const at = F.map((f, k) => new Map(f.open.map((n) => { const [x, z] = mid(n); return [n, [x + (rnd() - 0.5) * 7, FLOORS[k] + (rnd() - 0.5) * 1.6, z + (rnd() - 0.5) * 7]]; })));
  F.forEach((f, k) => { for (const [a, b] of f.E) dig(at[k].get(a), at[k].get(b)); for (const p of at[k].values()) rooms.push([p, k === 2 ? 4.2 + rnd() * 1.3 : 4.6 + rnd() * 2.2]); });
  C.forEach((c, k) => { // the corkscrews
    const [x, z] = mid(c), p0 = at[k].get(F[k].door.get(c)), p1 = k < 2 ? at[k + 1].get(F[k + 1].door.get(c)) : [-58, FLOORS[3], 0], a0 = Math.atan2(p0[2] - z, p0[0] - x), a1 = Math.atan2(p1[2] - z, p1[0] - x); let t = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)); t += (t < 0 ? -1 : 1) * TAU; // (once round, and up to half as much again)
    const n = Math.ceil(Math.abs(t) * 2), pt = (i) => [x + Math.cos(a0 + t * i / n) * R, FLOORS[k] + (FLOORS[k + 1] - FLOORS[k]) * Math.min(1, Math.max(0, i - 1) / (n - 2)), z + Math.sin(a0 + t * i / n) * R], lo = pt(0), hi = pt(n); let q = lo; for (let i = 1; i <= n; i++) { const w = i === n ? hi : pt(i); segs.push([q, w, 3.3]); q = w; }
    dig(p0, lo, 3.6, 1); rooms.push([lo, 5.8], [hi, 5.8]); // (room to turn)
    if (k < 2) dig(hi, p1, 3.6, 1); else { const j = [-56, FLOORS[3] + 0.5, 0]; dig(hi, j, 3.6, Math.min(6, Math.hypot(hi[0] - j[0], hi[2]) / 8)); dig(j, [-22, 0.1, 0], 4.2, 2); segs.push([[-22, 0.1, 0], [13, 0.1, 0], MR]); } });
  const f0 = away(F[0], F[0].door.get(C[0])), s = f0.q[f0.q.length - 1 - Math.floor(rnd() * 3)], start = at[0].get(s); rooms.push([start, 10.5]); // (one of the three furthest rooms from the way up)
  const ways = F[0].E.filter((e) => e.includes(s)).map((e) => { const o = at[0].get(e[0] === s ? e[1] : e[0]); return Math.atan2(o[2] - start[2], o[0] - start[0]); }), off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const yaw = pick(ways) + (rnd() < 0.5 ? -0.55 : 0.55), post = []; // (a way on, in the corner of your eye)
  for (let t = 0; t < 200 && post.length < 3; t++) { const a = rnd() * TAU; if (ways.every((w) => off(a, w) > 0.75) && post.every((b) => off(a, b) > 0.9)) post.push(a); } // (pillars, never in a way out)
  post.forEach((a, i) => { const d = 5.9 + rnd() * 1.5; cols.push([start[0] + Math.cos(a) * d, start[2] + Math.sin(a) * d, [1.4, 1.1, 0.8][i], start[1]]); });
  return { segs, rooms, cols, start, yaw, C };
}
export function carve(seed) {
  const f = new Float32Array(VX * VY * VZ).fill(6), W = layout(seed);
  const each = (x0, x1, y0, y1, z0, z1, fn) => { const a = (v, o, n) => Math.max(0, Math.min(n - 1, Math.round((v - o) / VOX))); for (let k = a(z0, ORG.z, VZ); k <= a(z1, ORG.z, VZ); k++) for (let j = a(y0, ORG.y, VY); j <= a(y1, ORG.y, VY); j++) for (let i = a(x0, ORG.x, VX); i <= a(x1, ORG.x, VX); i++) { const o = (k * VY + j) * VX + i, v = fn(ORG.x + i * VOX, ORG.y + j * VOX, ORG.z + k * VOX, o); if (v < f[o]) f[o] = v; } };
  const N = new Float32Array(f.length).fill(NaN), noise = (x, y, z, o) => { if (N[o] !== N[o]) { N[o] = (1 - 0.15 * smooth(-30, -20, x)) * (0.95 * vn(x / 5.5, y / 4, z / 5.5) + 0.55 * vn(x / 2.4, y / 2, z / 2.4)); } return N[o]; };
  for (const [a, b, r] of W.segs) { const dx = b[0] - a[0], dz = b[2] - a[2], ll = dx * dx + dz * dz, m = r + 3.5;
    each(Math.min(a[0], b[0]) - m, Math.max(a[0], b[0]) + m, Math.min(a[1], b[1]) - 3, Math.max(a[1], b[1]) + m + AX, Math.min(a[2], b[2]) - m, Math.max(a[2], b[2]) + m, (x, y, z, o) => { const t0 = ((x - a[0]) * dx + (z - a[2]) * dz) / ll, t = Math.max(0, Math.min(1, t0)), fl = a[1] + Math.max((b[1] - a[1]) * t, (b[1] - a[1]) * t0) + 0.37 * Math.abs(t0 - t) * Math.sqrt(ll), // (past its ends the floor climbs, so it never digs a ledge into the next piece, ramp or not)
      n = noise(x, y, z, o); return Math.max(Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t, Math.max(0, y - fl - AX)) - r + n, fl + n * 0.16 * (1 - smooth(-30, -20, x)) - y); }); }
  for (const [p, r] of W.rooms) each(p[0] - r - 3, p[0] + r + 3, p[1] - 3, p[1] + r + 3, p[2] - r - 3, p[2] + r + 3, (x, y, z, o) => { const n = noise(x, y, z, o); return Math.max(Math.hypot(x - p[0], z - p[2], Math.max(0, y - p[1] - 0.5) * (r > 9 ? 1.35 : 1.05)) - r + n * 1.2, p[1] + n * 0.16 - y); });
  for (const [x0, z0, r, y0] of W.cols) for (let k = 0; k < VZ; k++) for (let j = 0; j < VY; j++) for (let i = 0; i < VX; i++) { const x = ORG.x + i * VOX - x0, y = ORG.y + j * VOX, z = ORG.z + k * VOX - z0; if (x * x + z * z > 20 || y < y0 - 2 || y > y0 + 12) continue; const o = (k * VY + j) * VX + i, t = (y - y0) / 8; f[o] = Math.max(f[o], r * (0.7 + 1.6 * (t - 0.45) ** 2 * 2) - Math.hypot(x, z) + 0.25 * vn(x, y / 2, z)); }
  return { f, start: W.start, yaw: W.yaw, seed };
}
export function skin(f) { // the walls: one point per cell the surface passes through, joined up
  const S = [1, VX, VX * VY], id = new Int32Array(f.length).fill(-1), P = [], NN = [], I = [];
  const at = (i, j, k) => f[(k * VY + j) * VX + i], c8 = [];
  for (let c = 0; c < 8; c++) c8.push([c & 1, (c >> 1) & 1, c >> 2]);
  const E = []; for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) if (!(a >> b & 1)) E.push([a, a | 1 << b]);
  for (let k = 0; k < VZ - 1; k++) for (let j = 0; j < VY - 1; j++) for (let i = 0; i < VX - 1; i++) {
    const o = (k * VY + j) * VX + i; if (f[o] > 3) continue; let m = 0; const v = []; for (let c = 0; c < 8; c++) { const [x, y, z] = c8[c]; v[c] = at(i + x, j + y, k + z); if (v[c] < 0) m |= 1 << c; } if (!m || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += c8[a][0] + (c8[b][0] - c8[a][0]) * t; y += c8[a][1] + (c8[b][1] - c8[a][1]) * t; z += c8[a][2] + (c8[b][2] - c8[a][2]) * t; n++; }
    id[o] = P.length / 3; P.push(ORG.x + (i + x / n) * VOX, ORG.y + (j + y / n) * VOX, ORG.z + (k + z / n) * VOX);
    let gx = 0, gy = 0, gz = 0; for (let c = 0; c < 8; c++) { gx += (c8[c][0] * 2 - 1) * v[c]; gy += (c8[c][1] * 2 - 1) * v[c]; gz += (c8[c][2] * 2 - 1) * v[c]; } const l = -Math.hypot(gx, gy, gz) || 1; NN.push(gx / l, gy / l, gz / l); // (out of the rock, into the air)
  }
  for (let k = 1; k < VZ - 1; k++) for (let j = 1; j < VY - 1; j++) for (let i = 1; i < VX - 1; i++) { const o = (k * VY + j) * VX + i; if (id[o] < 0) continue;
    for (let a = 0; a < 3; a++) { if ((f[o] < 0) === (f[o + S[a]] < 0)) continue; const u = S[(a + 1) % 3], w = S[(a + 2) % 3], q = [id[o], id[o - u], id[o - u - w], id[o - w]]; if (q.some((n) => n < 0)) continue; I.push(q[0], q[1], q[2], q[0], q[2], q[3]); } }
  // the way each bit of wall faces, read smoothly from the block itself (taken per cell, the cells showed as rings down a tunnel)
  const tri = (x, y, z) => { const i = Math.min(VX - 2, Math.max(0, Math.floor(x))), j = Math.min(VY - 2, Math.max(0, Math.floor(y))), k = Math.min(VZ - 2, Math.max(0, Math.floor(z))), a = x - i, b = y - j, c = z - k, l = (p, q, t) => p + (q - p) * t; return l(l(l(at(i, j, k), at(i + 1, j, k), a), l(at(i, j + 1, k), at(i + 1, j + 1, k), a), b), l(l(at(i, j, k + 1), at(i + 1, j, k + 1), a), l(at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1), a), b), c); };
  for (let n = 0; n < P.length; n += 3) { const x = (P[n] - ORG.x) / VOX, y = (P[n + 1] - ORG.y) / VOX, z = (P[n + 2] - ORG.z) / VOX, e = 1.3, gx = tri(x + e, y, z) - tri(x - e, y, z), gy = tri(x, y + e, z) - tri(x, y - e, z), gz = tri(x, y, z + e) - tri(x, y, z - e), l = -Math.hypot(gx, gy, gz) || 1; NN[n] = gx / l; NN[n + 1] = gy / l; NN[n + 2] = gz / l; }
  return { pos: new Float32Array(P), nor: new Float32Array(NN), idx: new Uint32Array(I) };
}
export class Cave { // asked in world coordinates
  constructor(d, y0) { this.f = d.f; this.y0 = y0; this.start = d.start; this.yaw = d.yaw; }
  sd(x, y, z) { // metres from the rock (negative: in the open air of the cave)
    const a = (mod(x - MOUTH.x + L / 2, L) - L / 2 - ORG.x) / VOX, b = (y - this.y0 - ORG.y) / VOX, c = (mod(z - MOUTH.z + L / 2, L) - L / 2 - ORG.z) / VOX;
    if (a * VOX + ORG.x > 1 && a * VOX < 60 - ORG.x && Math.abs(c * VOX + ORG.z) < 14 && y > this.y0 && y < this.y0 + 30) return this.y0 + 0.1 - y; // (past the mouth: open sky)
    if (a < 0 || b < 0 || c < 0 || a >= VX - 1 || b >= VY - 1 || c >= VZ - 1) return 6;
    const i = Math.floor(a), j = Math.floor(b), k = Math.floor(c), u = a - i, v = b - j, w = c - k, f = this.f, o = (k * VY + j) * VX + i, Y = VX, Z = VX * VY;
    return (((f[o] * (1 - u) + f[o + 1] * u) * (1 - v) + (f[o + Y] * (1 - u) + f[o + Y + 1] * u) * v) * (1 - w) + ((f[o + Z] * (1 - u) + f[o + Z + 1] * u) * (1 - v) + (f[o + Z + Y] * (1 - u) + f[o + Z + Y + 1] * u) * v) * w);
  }
  floor(x, y, z) { let h = y + 1; if (this.sd(x, h, z) >= 0) return y + 0.15; for (let n = 0; n < 60; n++) { const d = -this.sd(x, h, z); if (d < 0.015) break; h -= Math.max(0.02, d * 0.85); } return h; }
  grad(x, y, z) { const e = 0.4, a = this.sd(x + e, y, z) - this.sd(x - e, y, z), b = this.sd(x, y + e, z) - this.sd(x, y - e, z), c = this.sd(x, y, z + e) - this.sd(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; }
}
