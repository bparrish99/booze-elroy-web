// Makes the ground once, when the page opens (a second or three), off the main thread.
import { L, N, CELL, P1, N1, P2, N2, SUN_TAN, BUTTE, PAD, toButte, butteDist, butteTop, smooth, near, mod } from "./world.js";
import { MOUTH, carve, skin } from "./cave.js";
import { digDoor } from "./doorspot.js";
let seed = 1930; // (the year it was found)
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const GX = new Float32Array(256), GY = new Float32Array(256), PM = new Uint8Array(512);
for (let i = 0; i < 256; i++) { const a = rnd() * 6.2832; GX[i] = Math.cos(a); GY[i] = Math.sin(a); PM[i] = i; }
for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = PM[i]; PM[i] = PM[j]; PM[j] = t; } for (let i = 0; i < 256; i++) PM[i + 256] = PM[i];
function noise(x, y, px, py, s) { // gradient noise repeating every px, py
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
  const i0 = ((i % px) + px) % px, j0 = ((j % py) + py) % py, i1 = (i0 + 1) % px, j1 = (j0 + 1) % py;
  const h = (p, q) => PM[(PM[(p + s) & 255] + q + (p >> 8) * 31) & 255];
  const A = h(i0, j0), B = h(i1, j0), C = h(i0, j1), D = h(i1, j1), u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10);
  const n0 = GX[A] * a + GY[A] * b, n1 = GX[B] * (a - 1) + GY[B] * b, n2 = GX[C] * a + GY[C] * (b - 1), n3 = GX[D] * (a - 1) + GY[D] * (b - 1);
  return ((n0 + (n1 - n0) * u) * (1 - v) + (n2 + (n3 - n2) * u) * v) * 1.5;
}
function fbm(u, v, fx, fy, oct, s, gain = 0.5) { let a = 1, r = 0; for (let o = 0; o < oct; o++) { r += a * noise(u * fx, v * fy, fx, fy, s + o * 17); fx *= 2; fy *= 2; a *= gain; } return r; }
function ridged(u, v, fx, fy, oct, s) { let a = 1, r = 0; for (let o = 0; o < oct; o++) { const n = 1 - Math.abs(noise(u * fx, v * fy, fx, fy, s + o * 13)) * 1.7; r += a * n * n; fx *= 2; fy *= 2; a *= 0.5; } return r; }
function crater(arr, n, cell, cx, cz, r, depth) { // a bowl with a raised rim, wrapping round the tile
  const R = Math.ceil(r * 2 / cell), ix = Math.round(cx / cell), iz = Math.round(cz / cell), ph = rnd() * 6.28, el = 0.06 + rnd() * 0.08;
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const an = Math.atan2(j, i), q = Math.hypot(i, j) * cell / (r * (1 + el * Math.sin(an * 2 + ph) + 0.04 * Math.sin(an * 5 + ph * 3))); if (q > 2) continue;
    const bowl = q < 1 ? -depth * (1 - q * q * q) : 0, rim = depth * 0.28 * Math.exp(-((q - 1) ** 2) / (q < 1 ? 0.02 : 0.09));
    arr[mod(iz + j, n) * n + mod(ix + i, n)] += bowl + rim;
  }
}
function shadows(h, n, cell) { // how high the shadow reaches over each point (less than its own height: in the sun)
  const top = new Float32Array(n * n);
  for (let j = 0; j < n; j++) { let t = -1e9; for (let k = 2 * n - 1; k >= 0; k--) { const i = k % n, o = j * n + i; if (k < n) top[o] = t; t = Math.max(t, h[o]) - cell * SUN_TAN; } }
  return top;
}
function gradients(h, n, cell, out) {
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i, gx = (h[j * n + (i + 1) % n] - h[j * n + (i + n - 1) % n]) / (2 * cell), gz = (h[((j + 1) % n) * n + i] - h[((j + n - 1) % n) * n + i]) / (2 * cell); out(o, gx, gz); }
}

const h = new Float32Array(N * N), tick = (p) => postMessage({ p });
const padH = { v: 0 };
for (let j = 0; j < N; j++) {
  if (!(j & 127)) tick(j / N * 0.75);
  for (let i = 0; i < N; i++) {
    const u = i / N, v = j / N, wx = fbm(u, v, 9, 9, 2, 3) * 0.02, wz = fbm(u, v, 9, 9, 2, 57) * 0.02;
    const broad = fbm(u + wx, v + wz, 4, 6, 4, 11) * 62 + noise(u * 34, v * 46, 34, 46, 5) * 5;
    // mesas: slabs of harder ice left standing, long across the sun's line, flat-topped and steep
    const m = fbm(u + wx * 1.6, v + wz * 1.6, 13, 9, 5, 91, 0.46) + 0.25 * noise(u * 5, v * 5, 5, 5, 23);
    const mesa = 15 * smooth(0.36, 0.43, m) + 13 * smooth(0.52, 0.57, m) + 10 * smooth(0.7, 0.74, m) - 11 * smooth(-0.42, -0.5, m) + 0;
    h[j * N + i] = broad + mesa + fbm(u, v, 110, 150, 3, 41) * 1.5;
  }
}
for (let k = 0; k < 900; k++) { const r = Math.min(260, 9 / Math.pow(rnd() + 0.0006, 0.62)), x = rnd() * L, z = rnd() * L; crater(h, N, CELL, x, z, Math.max(r, 11), Math.max(r, 11) * (r > 120 ? 0.2 : 0.3)); }
// the cave's mouth: a level ledge looking at the sun, a steep little hill behind it for the tunnel to come out of, rock enough over the maze
const my = h[Math.round(MOUTH.z / CELL) * N + Math.round(MOUTH.x / CELL)], calm = new Float32Array(N * N);
for (let j = -60; j <= 60; j++) for (let i = -80; i <= 60; i++) {
  const ii = mod(Math.round(MOUTH.x / CELL) + i, N), jj = mod(Math.round(MOUTH.z / CELL) + j, N), o = jj * N + ii, x = ii * CELL - MOUTH.x, z = jj * CELL - MOUTH.z;
  const k = 1 - smooth(26, 120, Math.hypot(Math.max(0, Math.abs(x - 12) - 14), z)); calm[o] = 1 - smooth(16, 70, Math.hypot(x - 6, z)); h[o] += (my - h[o]) * k;
  const over = (1 - smooth(90, 150, Math.abs(z))) * smooth(-310, -250, x) * (1 - smooth(-40, 0, x)); h[o] += Math.max(0, my - 3 - h[o]) * over;
  h[o] += 17 * smooth(-2, -11, x) * (1 - smooth(14, 70, Math.abs(z + 3))) * (1 - smooth(60, 170, -x)) * (1 + 0.25 * noise(x / 17 + 50, z / 17 + 50, 256, 256, 9) * smooth(-10, -30, x));
}
// the launch pad (under the frost until it opens): level ground round it, high enough to be in the sun
let padY = 0; { const I = Math.round(PAD.x / CELL), J = Math.round(PAD.z / CELL); let s = 0, c = 0; for (let j = -30; j <= 30; j += 3) for (let i = -30; i <= 30; i += 3) { s += h[mod(J + j, N) * N + mod(I + i, N)]; c++; } padY = s / c + 7;
  for (let j = -90; j <= 90; j++) for (let i = -90; i <= 90; i++) { const o = mod(J + j, N) * N + mod(I + i, N), d = Math.hypot(i, j) * CELL; h[o] += (padY - h[o]) * (1 - smooth(45, 330, d)); calm[o] = Math.max(calm[o], 1 - smooth(22, 90, d)); } }
// round the butte: the ground eased flat, a little apron of fallen rubble at its foot
{ let s = 0, c = 0; for (let j = -60; j <= 60; j += 4) for (let i = -60; i <= 60; i += 4) { s += h[mod(Math.round(BUTTE.z / CELL) + j, N) * N + mod(Math.round(BUTTE.x / CELL) + i, N)]; c++; } padH.v = s / c; }
const hs = new Float32Array(N * N), flat = new Float32Array(N * N); hs.set(h);
const bi = Math.round(BUTTE.x / CELL), bj = Math.round(BUTTE.z / CELL);
for (let j = -160; j <= 160; j++) for (let i = -160; i <= 160; i++) {
  const ii = mod(bi + i, N), jj = mod(bj + j, N), o = jj * N + ii, { u, v } = toButte(ii * CELL, jj * CELL), d = butteDist(u, v);
  const k = 1 - smooth(60, 420, d); flat[o] = 1 - smooth(50, 260, d);
  h[o] += (padH.v + (h[o] - padH.v) * 0.12 - h[o]) * k; h[o] += 5 * (1 - smooth(-6, 26, d)) * (v > -4 && Math.abs(u) < 30 ? 0.35 : 1);
  hs[o] = h[o]; if (d < -1) hs[o] = padH.v + butteTop(u, v) - 1;
}
tick(0.8);
const top = shadows(hs, N, CELL), m = new Float32Array(N * N * 4);
gradients(h, N, CELL, (o, gx, gz) => { m[o * 4] = gx; m[o * 4 + 1] = gz; });
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i; m[o * 4 + 2] = Math.max(-60, Math.min(200, top[o] - h[o])); m[o * 4 + 3] = (0.35 + 0.95 * smooth(-0.5, 0.6, noise(i / N * 40, j / N * 40, 40, 40, 77) + 0.5 * noise(i / N * 11, j / N * 11, 11, 11, 7))) * (1 - 0.7 * flat[o]) * (1 - calm[o]); }
tick(0.88);
// tile 1: what a wheel feels: hummocks, broken ledges, small craters, lumps of ice
const c1 = P1 / N1, a = new Float32Array(N1 * N1);
for (let j = 0; j < N1; j++) for (let i = 0; i < N1; i++) {
  const u = i / N1, v = j / N1, w = fbm(u, v, 5, 7, 2, 33) * 0.05, f = fbm(u + w, v + w, 6, 9, 6, 120, 0.5), t = f * 5, ft = Math.floor(t), led = (ft + smooth(0.55, 0.95, t - ft)) / 5;
  a[j * N1 + i] = f * 0.35 + led * 0.5 + (ridged(u + w, v, 14, 22, 4, 160) - 0.9) * 0.13;
}
for (let k = 0; k < 120; k++) { const r = Math.min(9, 0.7 / Math.pow(rnd() + 0.004, 0.55)); crater(a, N1, c1, rnd() * P1, rnd() * P1, r, r * 0.2); }
for (let k = 0; k < 900; k++) { // lumps, in drifts
  const x = rnd() * P1, z = rnd() * P1; if (noise(x / P1 * 6, z / P1 * 6, 6, 6, 201) < 0.08) continue;
  const r = 0.28 + 0.75 * rnd() ** 4, H = r * (0.35 + 0.4 * rnd()), R = Math.ceil(r * 1.4 / c1), ix = Math.round(x / c1), iz = Math.round(z / c1), p = rnd() * 6.28;
  for (let jj = -R; jj <= R; jj++) for (let ii = -R; ii <= R; ii++) { const an = Math.atan2(jj, ii), q = Math.hypot(ii, jj) * c1 / (r * (1 + 0.22 * Math.cos(an * 2 + p) + 0.12 * Math.cos(an * 3 - p))); if (q < 1) a[mod(iz + jj, N1) * N1 + mod(ix + ii, N1)] += H * Math.min(1, (1 - q * q) * 1.7); }
}
const t1 = shadows(a, N1, c1), d1 = new Float32Array(N1 * N1 * 4), s1 = new Float32Array(N1 * N1);
gradients(a, N1, c1, (o, gx, gz) => { d1[o * 4] = a[o]; d1[o * 4 + 1] = gx; d1[o * 4 + 2] = gz; d1[o * 4 + 3] = gx * gx + gz * gz; s1[o] = t1[o] - a[o]; });
tick(0.96);
// tile 2: the grain underfoot (looks only)
const c2 = P2 / N2, b = new Float32Array(N2 * N2), d2 = new Float32Array(N2 * N2 * 4);
for (let j = 0; j < N2; j++) for (let i = 0; i < N2; i++) { const u = i / N2, v = j / N2; b[j * N2 + i] = fbm(u, v, 9, 13, 5, 300, 0.55) * 0.035 + (ridged(u, v, 7, 9, 4, 340) - 0.9) * 0.016; }
for (let k = 0; k < 900; k++) { // pebbles and chips, sharp-edged
  const x = rnd() * P2, z = rnd() * P2, r = 0.025 + 0.11 * rnd() ** 4, H = r * (0.4 + 0.4 * rnd()), R = Math.ceil(r * 1.4 / c2), ix = Math.round(x / c2), iz = Math.round(z / c2), p = rnd() * 6.28, tx = rnd() - 0.5, tz = rnd() - 0.5;
  for (let jj = -R; jj <= R; jj++) for (let ii = -R; ii <= R; ii++) { const an = Math.atan2(jj, ii), q = Math.hypot(ii, jj) * c2 / (r * (1 + 0.25 * Math.cos(an * 2 + p) + 0.12 * Math.cos(an * 5 - p))); if (q < 1) b[mod(iz + jj, N2) * N2 + mod(ix + ii, N2)] += H * Math.min(1, (1 - q) * 4) * (1 + (tx * ii + tz * jj) / R); }
}
gradients(b, N2, c2, (o, gx, gz) => { d2[o * 4] = b[o]; d2[o * 4 + 1] = gx; d2[o * 4 + 2] = gz; d2[o * 4 + 3] = gx * gx + gz * gz; });
onmessage = (e) => { const cave = carve(e.data); cave.door = digDoor(cave, e.data); const walls = skin(cave.f); // (the page says which cave)
postMessage({ done: { my, padY, cave, walls, h, m, d1, s1, d2, padH: padH.v } }, [h.buffer, m.buffer, d1.buffer, s1.buffer, d2.buffer, cave.f.buffer, walls.pos.buffer, walls.nor.buffer, walls.idx.buffer]); };
void near;
