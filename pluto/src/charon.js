// Charon, as numbers (the owner, 2026-12-09: fly there with the jump drive and fly around it). Its shape: how high the ground is in any direction from its middle, what color, what's in shadow.
// Made up, but after the real one: a dark red north, rough highlands, a canyon round its waist deep enough to fly in, smoother plains to the south with a mountain standing in a moat.
// Its own directions: +z its north pole, +x the side toward the sun. Used by the worker (the shapes) and the ship (not flying into it).
export const CR = 76440, LEVELS = 11, GRID = 48; // (11: 1.5 m between points at the finest, near you; it was 8, 12 m, and the ground looked painted on: the owner, 2026-12-09)
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, y, z, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1274126177) ^ Math.imul(s, 1103515245); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519); return (h ^ (h >>> 15)) >>> 0; };
const U = 1 / 4294967296;
function noise(x, y, z, s) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10); w = w * w * w * (w * (w * 6 - 15) + 10); const c = (a, b, d) => hash(i + a, j + b, k + d, s) * U, l = (a, b, t) => a + (b - a) * t; return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1; }
const fbm = (x, y, z, n, s) => { let a = 1, t = 0; for (let i = 0; i < n; i++) { t += a * noise(x, y, z, s + i); x = x * 2.03 + 3.1; y = y * 2.03 + 7.7; z = z * 2.03 + 1.3; a *= 0.5; } return t; };
// craters, by size: cells this many meters across, one in each or none
export const SIZES = [42000, 19000, 8600, 3900, 1750, 800, 360], SHARE = [0.5, 0.55, 0.5, 0.5, 0.5, 0.5, 0.45];
let bright = 0;
function craters(x, y, z, n, south, CR_ = CR, SZ = SIZES) { // x y z: on the ball, meters
  let h = 0; bright = 0;
  for (let o = 0; o < n; o++) { const c = SZ[o], px = x / c, py = y / c, pz = z / c, i = Math.floor(px), j = Math.floor(py), k = Math.floor(pz), keep = SHARE[o] * (o < 4 ? 1 - 0.6 * south : 1);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let d = -1; d < 2; d++) { const q = hash(i + a, j + b, k + d, 40 + o); if ((q & 1023) / 1023 > keep) continue; const q2 = hash(q | 0, i + a, k + d, 3);
      let cx = i + a + (q >>> 10 & 2047) / 2047, cy = j + b + (q >>> 21) / 2047, cz = k + d + (q2 & 1023) / 1023; const l = Math.sqrt(cx * cx + cy * cy + cz * cz) * c; if (Math.abs(l - CR_) > c * 0.5) continue; const f = CR_ / l; cx *= f; cy *= f; cz *= f;
      const u = (q2 >>> 10 & 1023) / 1023, r = 0.12 + 0.34 * u * u, e = Math.hypot(px - cx, py - cy, pz - cz) / r; if (e > 2.1) continue; const R = r * c, deep = R < 2200 ? 0.34 * R : 748 + (R - 2200) * 0.09, rim = deep * 0.22, old = (q2 >>> 20 & 255) / 255, w = 0.35 + 0.65 * old;
      if (e < 1) { const t = e * e; h += w * (Math.max(-deep, (deep + rim) * t * (0.5 + 0.5 * t) - deep) + (R > 4000 ? deep * 0.5 * Math.exp(-e * e * 60) : 0)); } else h += w * rim * Math.max(0, 1 - (e - 1) / 1.1) ** 3;
      if (old > 0.9) bright += smooth(2.1, 0.7, e) * 0.5; } }
  return h;
}
// the canyon: how far from its middle line (in its own widths), how deep there
const waist = (lon, z) => Math.asin(Math.max(-1, Math.min(1, z))) - (0.085 * Math.sin(lon * 2 + 0.6) + 0.045 * Math.sin(lon * 5 + 2) + 0.016 * Math.sin(lon * 13));
export const canyonAt = (lon) => 0.085 * Math.sin(lon * 2 + 0.6) + 0.045 * Math.sin(lon * 5 + 2) + 0.016 * Math.sin(lon * 13); // (the latitude of its middle)
const MONS = (() => { const a = -0.42, b = -0.35; return [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)]; })();
// how high the ground is, n a unit direction; oct: how many sizes of crater; fine: how much small roughness
function ground(nx, ny, nz, oct = 7, fine = 5) {
  const x = nx * CR, y = ny * CR, z = nz * CR, lon = Math.atan2(ny, nx), w = 0.008 * noise(nx * 34, ny * 34, nz * 34, 5) + 0.004 * noise(nx * 90, ny * 90, nz * 90, 6), la = waist(lon, nz) + w, south = smooth(0.0, -0.16, la);
  const rough = fbm(nx * 7, ny * 7, nz * 7, Math.min(4, fine + 1), 11); let h = rough * (760 - 560 * south) + 500 * (1 - south); if (fine > 2) h += fbm(nx * 130, ny * 130, nz * 130, fine, 21) * (95 - 45 * south);
  const cr = noise(nx * 5 + 9, ny * 5, nz * 5, 31), tr = Math.abs(cr); if (tr < 0.06 && south < 1) h -= 620 * smooth(0.06, 0.018, tr) * (1 - south) * smooth(0.0, 0.2, la); // (old cracks across the north)
  h += craters(x, y, z, oct, south);
  const wide = 0.047 * (1 + 0.28 * Math.sin(lon * 3 + 1)), e = Math.abs(la) / wide; if (e < 1.5) { const wall = smooth(1, 0.62, e) * 0.72 + smooth(0.6, 0.42, e) * 0.28, floor = -2300 + 130 * rough; h += (h * 0.3 + floor - h) * wall + 190 * Math.exp(-((e - 1.08) ** 2) * 90); }
  const m = Math.hypot(nx - MONS[0], ny - MONS[1], nz - MONS[2]) * CR; if (m < 12000) h += 2500 * Math.exp(-((m / 2300) ** 2)) * (1 + 0.22 * fbm(nx * 55, ny * 55, nz * 55, Math.min(4, fine), 8)) - 800 * Math.exp(-(((m - 5200) / 1500) ** 2));
  return h;
}
// the base (the owner, 2026-12-09: "a place to land on Charon, and a modular moonbase there"): where Pluto stands 27 degrees up, nearly full (the sun is
// behind you, 7 degrees up: from Charon the two are 146 degrees apart, so one is always low). The ground is levelled 400 m round it, eased back over the next 800.
// PL / SUN: Pluto and the sun in Charon's own directions, from globe.js CHARON / SUNV (charonview.js checks they still agree)
export const PL = [-0.771, -0.547, -0.325], SUN = [0.851, 0, 0.526];
export const SITE = (() => { const n = PL.map((v, i) => v + 0.9 * SUN[i]), l = Math.hypot(...n); return { n: n.map((v) => v / l), r0: 400, r1: 1200 }; })(); SITE.h = ground(...SITE.n);
// the portal installation (the owner, 2026-12-10: "another installation a short drive away", seen from the lounge's windows): where it stands in the base's own frame
// (basegeo.js AXES: x toward Pluto, z across), its direction from Charon's middle, and how far a direction is from it along the ground (no grit round it either)
export const PORTAL = (() => { const y = SITE.n, d = PL[0] * y[0] + PL[1] * y[1] + PL[2] * y[2], x0 = PL.map((v, i) => v - d * y[i]), l = Math.hypot(...x0), x = x0.map((v) => v / l), z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], X = 270, Z = -160, p = y.map((v, i) => v * CR + x[i] * X + z[i] * Z), q = Math.hypot(...p); return { x: X, z: Z, n: p.map((v) => v / q) }; })();
export function height(nx, ny, nz, oct = 7, fine = 5) { const h = ground(nx, ny, nz, oct, fine), d = 1 - (nx * SITE.n[0] + ny * SITE.n[1] + nz * SITE.n[2]); if (d > 2.6e-4) return h + grit(nx, ny, nz, fine, 1); const m = Math.sqrt(2 * Math.max(0, d)) * CR, mp = Math.hypot(nx - PORTAL.n[0], ny - PORTAL.n[1], nz - PORTAL.n[2]) * CR; return (m >= SITE.r1 ? h : SITE.h + (h - SITE.h) * smooth(SITE.r0, SITE.r1, m)) + grit(nx, ny, nz, fine, smooth(70, 160, m) * smooth(55, 100, mp)); } // (2.6e-4: a little past r1)
// the last few meters, only in the finest squares (fine 7 and up), so you see it close and the rover feels it (the owner, 2026-12-09: the ground round the landing area looked "painted on"):
// bumps down to half a meter, little craters; round the base (wild 0) only the gentlest bumps, so nothing comes up through its floors
function grit(nx, ny, nz, fine, wild) { if (fine < 7) return 0; const x = nx * CR, y = ny * CR, z = nz * CR, keep = bright; let h = fbm(x / 14, y / 14, z / 14, fine - 4, 71) * (0.07 + 0.3 * wild) + fbm(x / 3.1, y / 3.1, z / 3.1, 2, 77) * (0.025 + 0.05 * wild);
  if (wild > 0) h += craters(x, y, z, fine - 5, 0, CR, GRIT) * 0.45 * wild; bright = keep; return h; }
const GRIT = [150, 64, 28, 12];
export const detailFor = (gap) => ({ oct: SIZES.filter((c) => c * 0.35 > gap).length, fine: Math.max(1, Math.min(9, Math.round(Math.log2(CR / 130 / gap)) + 2)) }); // (how much of the shape a square of this spacing carries)
// ---- the four small moons (the owner, 2026-12-09): lumps of bright ice, an eighth of their real size like everything here, true to the real ones' shapes as far as anyone knows: Nix with its big reddish crater, Kerberos two lumps stuck together
// R: its size, meters (the ball its heights are counted from); axes: how long, wide and tall for that; turn: seconds to go round once; tint
const rock = (name, R, axes, seed, turn, tint, o = {}) => ({ name, R, axes, seed, turn, tint, levels: o.levels || 5, sizes: [1.15, 0.62, 0.3, 0.14, 0.066, 0.031, 0.0145].map((k) => k * R), ...o });
export const ROCKS = [rock("STYX", 700, [1.42, 0.82, 0.72], 101, 800, [0.2, 0.2, 0.197], { levels: 3 }), rock("NIX", 2350, [1.34, 0.95, 0.89], 211, 1300, [0.2, 0.195, 0.187], { red: 1 }), rock("KERBEROS", 800, [1, 1, 1], 307, 1000, [0.17, 0.168, 0.164], { levels: 3, two: 1 }), rock("HYDRA", 2450, [1.3, 0.94, 0.82], 401, 1150, [0.235, 0.24, 0.245], {})];
const ball = (nx, ny, nz, cx, r) => { const b = nx * cx, q = b * b - cx * cx + r * r; return q < 0 ? 0 : b + Math.sqrt(q); }; // (how far out a ball off to one side reaches, that way)
const PIT = [0.25, 0.72, 0.65], pit = (x, y, z) => Math.hypot(x - PIT[0], y - PIT[1], z - PIT[2]);
export function rockHeight(B, nx, ny, nz, oct = 7, fine = 6) {
  const R = B.R, s = B.seed; let r; if (B.two) { const a = ball(nx, ny, nz, 0.42, 0.78), b = ball(nx, ny, nz, -0.8, 0.5), k = 0.13, h = Math.max(0, k - Math.abs(a - b)) / k; r = Math.max(a, b, 0.2) + h * h * k * 0.25; } else r = 1 / Math.hypot(nx / B.axes[0], ny / B.axes[1], nz / B.axes[2]);
  r += 0.17 * fbm(nx * 1.5 + s, ny * 1.5, nz * 1.5, 3, s) + 0.02 * fbm(nx * 9, ny * 9, nz * 9 + s, fine, s + 9); if (B.red) { const e = pit(nx, ny, nz) / 0.52; r += e < 1 ? -0.15 * (1 - e * e) ** 1.2 + 0.03 * e ** 6 : 0.03 * Math.max(0, 1 - (e - 1) * 2.5) ** 3; }
  return R * (r - 1) + craters(nx * R, ny * R, nz * R, oct, 0, R, B.sizes) * 0.95;
}
function rockColor(B, nx, ny, nz, out, o) { const g = fbm(nx * 4 + B.seed, ny * 4, nz * 4, 5, B.seed + 3), k = 0.5 * (1 + 0.45 * g) * (1 + Math.min(0.6, bright * 0.7)), w = B.red ? smooth(0.62, 0.3, pit(nx, ny, nz) + 0.12 * g) : 0; out[o] = B.tint[0] * k * (1 - 0.05 * w); out[o + 1] = B.tint[1] * k * (1 - 0.33 * w); out[o + 2] = B.tint[2] * k * (1 - 0.46 * w); out[o + 3] = 1; }
function color(nx, ny, nz, h, out, o) { const g = fbm(nx * 11, ny * 11, nz * 11, 5, 61), pole = smooth(0.70, 0.93, nz + 0.10 * g), v = (0.098 + 0.034 * g + 0.012 * noise(nx * 400, ny * 400, nz * 400, 66)) * (1 + Math.min(0.9, bright)); out[o] = v * (1 + pole * 0.12); out[o + 1] = v * (0.985 - pole * 0.42); out[o + 2] = v * (0.97 - pole * 0.60); }
// how much of the sun gets there (S: toward it)
function sunAt(nx, ny, nz, S) { const up = nx * S[0] + ny * S[1] + nz * S[2]; if (up > 0.75) return 1; if (up < -0.16) return 0; const h = height(nx, ny, nz, 3, 1) + 25; let w = -1; for (let t = 350; t < 24000; t *= 1.75) { const x = nx * (CR + h) + S[0] * t, y = ny * (CR + h) + S[1] * t, z = nz * (CR + h) + S[2] * t, l = Math.hypot(x, y, z); if (l - CR > 3600) break; w = Math.max(w, (height(x / l, y / l, z / l, 3, 1) - (l - CR)) / t); } return smooth(0.035, -0.035, w); }
// one square of the ground: face (0-5), level, i, j -> its middle, points, normals, colors (a: sunlight); a skirt hides the joins between sizes
export const FACES = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, 1]], [[0, 1, 0], [-1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
export function dirAt(f, u, v) { const [A, B, C] = FACES[f], x = A[0] + B[0] * u + C[0] * v, y = A[1] + B[1] * u + C[1] * v, z = A[2] + B[2] * u + C[2] * v, l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }
export function patch(f, lv, i, j, S, rockN = -1) { // (rockN: one of the small moons, which turn, so no shadows worked out beforehand)
  const B = ROCKS[rockN], R = B ? B.R : CR, SZ = B ? B.sizes : SIZES, height_ = B ? (x, y, z, a, b) => rockHeight(B, x, y, z, a, b) : height, G = GRID, W = G + 3, s = 2 / 2 ** lv, u0 = -1 + i * s, v0 = -1 + j * s, gap = R * s / G, oct = B ? SZ.filter((c) => c * 0.35 > gap).length : detailFor(gap).oct, fine = B ? Math.max(1, Math.min(6, Math.round(Math.log2(R / 9 / gap)) + 2)) : detailFor(gap).fine, mid = dirAt(f, u0 + s / 2, v0 + s / 2), hm = height_(...mid, oct, fine), c = mid.map((q) => q * (R + hm));
  const P = new Float64Array(W * W * 3), D = [], col = new Float32Array((G + 1) ** 2 * 4), nor = new Float32Array((G + 1) ** 2 * 3); // (a row more all round, so the normals match across the joins)
  for (let b = 0; b < W; b++) for (let a = 0; a < W; a++) { const n = dirAt(f, u0 + s * (a - 1) / G, v0 + s * (b - 1) / G), h = height_(...n, oct, fine), o = (b * W + a) * 3; for (let k = 0; k < 3; k++) P[o + k] = n[k] * (R + h) - c[k]; if (a && b && a < W - 1 && b < W - 1) { const q = (b - 1) * (G + 1) + a - 1; D[q] = n; if (B) rockColor(B, ...n, col, q * 4); else color(...n, h, col, q * 4); } }
  const L = (a, b) => D[b * (G + 1) + a], sh = new Float32Array((G / 2 + 1) ** 2); for (let b = 0; b <= G / 2; b++) for (let a = 0; a <= G / 2; a++) sh[b * (G / 2 + 1) + a] = B ? 1 : sunAt(...L(a * 2, b * 2), S);
  for (let b = 0; b <= G; b++) for (let a = 0; a <= G; a++) { const q = b * (G + 1) + a, o = ((b + 1) * W + a + 1) * 3, r = o + 3, l = o - 3, t = o + W * 3, d = o - W * 3, ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[t] - P[d], by = P[t + 1] - P[d + 1], bz = P[t + 2] - P[d + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const m = Math.hypot(x, y, z) || 1; x /= m; y /= m; z /= m; nor.set([x, y, z], q * 3); const a0 = a >> 1, b0 = b >> 1, a1 = (a + 1) >> 1, b1 = (b + 1) >> 1, w = G / 2 + 1; col[q * 4 + 3] = (sh[b0 * w + a0] + sh[b0 * w + a1] + sh[b1 * w + a0] + sh[b1 * w + a1]) / 4; }
  const ring = []; for (let a = 0; a < G; a++) ring.push([a, 0]); for (let b = 0; b < G; b++) ring.push([G, b]); for (let a = G; a > 0; a--) ring.push([a, G]); for (let b = G; b > 0; b--) ring.push([0, b]);
  const n0 = (G + 1) ** 2, n = n0 + ring.length, pos = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 4); N.set(nor); C.set(col); let rad = 0; for (let b = 0; b <= G; b++) for (let a = 0; a <= G; a++) { const q = b * (G + 1) + a, o = ((b + 1) * W + a + 1) * 3; pos[q * 3] = P[o]; pos[q * 3 + 1] = P[o + 1]; pos[q * 3 + 2] = P[o + 2]; rad = Math.max(rad, Math.hypot(P[o], P[o + 1], P[o + 2])); }
  ring.forEach(([a, b], r) => { const q = b * (G + 1) + a, d = D[q], k = n0 + r; for (let m = 0; m < 3; m++) { pos[k * 3 + m] = pos[q * 3 + m] - d[m] * gap * 2.5; N[k * 3 + m] = N[q * 3 + m]; } C.set(C.subarray(q * 4, q * 4 + 4), k * 4); });
  return { c, rad: rad + gap * 3, pos, nor: N, col: C };
}
export function faces() { const G = GRID, n0 = (G + 1) ** 2, ix = [], ring = []; for (let b = 0; b < G; b++) for (let a = 0; a < G; a++) { const q = b * (G + 1) + a; ix.push(q, q + 1, q + G + 1, q + 1, q + G + 2, q + G + 1); } for (let a = 0; a < G; a++) ring.push(a); for (let b = 0; b < G; b++) ring.push(b * (G + 1) + G); for (let a = G; a > 0; a--) ring.push(G * (G + 1) + a); for (let b = G; b > 0; b--) ring.push(b * (G + 1)); ring.forEach((q, i) => { const r = ring[(i + 1) % ring.length], k = n0 + i, l = n0 + (i + 1) % ring.length; ix.push(q, k, r, r, k, l); }); return ix; }
