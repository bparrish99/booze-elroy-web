// The ground, as numbers: the same functions here (driving) and in the shaders (drawing). Everything repeats every L metres, so
// there's no edge: drive far enough one way and you come round again. The sun is always toward +x.
export const L = 8192, N = 2048, CELL = L / N;
export const P1 = 128, P1B = L / 27, N1 = 1024, P2 = 8, N2 = 512; // the detail tiles: size in metres, texels
export const AMP_B = 1.7;                                          // the second, larger copy of tile 1
export const SUN_ELEV = 11.5 * Math.PI / 180, SUN_TAN = Math.tan(SUN_ELEV);
export const G = 1.2; // gravity, m/s2: about twice Pluto's real 0.62, which was too floaty (the owner, 2026-12-06)
export const R_PLUTO = 1188300;
// the butte with the wall: where the face's foot is, which way it looks (out of the shade, half away from the sun), its size
export const BUTTE = { x: 4700, z: 4096, ang: Math.PI - 0.42, halfW: 44, depth: 125, top: 56, tail: 20, artW: 28, artH: 36, artY: 27 };
// the starship's launch pad: far from the rock and the cave, so neither can be seen from it; and how big the globe is that the ship flies round (globe.js)
// how far a step goes at a speed: running, longer steps rather than more of them (the owner, 2026-12-08). beat: steps a second, before the speed adds its share
export const stepLength = (v, beat = 1.17) => Math.max(0.6, v / (beat + 0.35 * v));
export const PAD = { x: 700, z: 7900, r: 10 }, RS = 150000;
export const START = { x: 3440, z: 3360, yaw: 0.12 };
export const mod = (a, n) => ((a % n) + n) % n;
export const near = (d) => mod(d + L / 2, L) - L / 2; // the short way round
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// world -> butte: u along the face (its right, seen from in front, is -u), v out of it (negative: inside)
export function toButte(x, z) { const dx = near(x - BUTTE.x), dz = near(z - BUTTE.z), c = Math.cos(BUTTE.ang), s = Math.sin(BUTTE.ang); return { u: -dx * s + dz * c, v: dx * c + dz * s }; }
export function butteDist(u, v) { // metres outside its outline (a rounded box), negative inside
  const r = 14, qx = Math.abs(u) - BUTTE.halfW + r, qz = Math.abs(v + BUTTE.depth / 2) - BUTTE.depth / 2 + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
}
export const butteTop = (u, v) => BUTTE.top + (BUTTE.tail - BUTTE.top) * smooth(-0.05, 1.05, -v / BUTTE.depth) - 5 * smooth(0, 1, (u + BUTTE.halfW) / (2 * BUTTE.halfW));

export class Ground {
  constructor(d) { Object.assign(this, d); }
  macro(x, z) { // a quadratic B-spline over the cells: smooth, no facets
    const fx = mod(x, L) / CELL, fz = mod(z, L) / CELL, ix = Math.floor(fx + 0.5), iz = Math.floor(fz + 0.5), a = fx - ix, b = fz - iz;
    const wx = [0.5 * (0.5 - a) ** 2, 0.75 - a * a, 0.5 * (0.5 + a) ** 2], wz = [0.5 * (0.5 - b) ** 2, 0.75 - b * b, 0.5 * (0.5 + b) ** 2];
    let h = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) h += this.h[((iz + j - 1 + N) % N) * N + ((ix + i - 1 + N) % N)] * wx[i] * wz[j];
    return h;
  }
  bil(arr, n, ch, stride, u, v) { // (as the graphics card filters: texel centres at half)
    const x = mod(u, 1) * n - 0.5, y = mod(v, 1) * n - 0.5, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, at = (p, q) => arr[(mod(q, n) * n + mod(p, n)) * stride + ch];
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  }
  rough(x, z) { return this.bil(this.m, N, 3, 4, (mod(x, L) / CELL + 0.5) / N, (mod(z, L) / CELL + 0.5) / N); }
  height(x, z) { return this.macro(x, z) + this.rough(x, z) * (this.bil(this.d1, N1, 0, 4, x / P1, z / P1) + AMP_B * this.bil(this.d1, N1, 0, 4, x / P1B, z / P1B)); }
  shade(x, z, up) { return this.bil(this.m, N, 2, 4, (mod(x, L) / CELL + 0.5) / N, (mod(z, L) / CELL + 0.5) / N) - up; } // > 0: in shadow
}
