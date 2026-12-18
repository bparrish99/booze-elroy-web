// The lake's rock, made off the page's thread (beachlake.js asks as the boat nears the fall): the shape (lakeshape.js) skinned by surface nets in two boxes,
// the tunnel's finer (it's close), the cavern's coarser, each keeping its own side of a = SPLIT. Then the little lights strewn over it (the owner, 2026-12-18,
// after a first try as Scanner Sombre's dense scan: "little lights sparkling all over the walls, lighting your way": fewer, larger, each its own color, in patches),
// and their light on the rock round them, worked out once per corner of the rock (no shadows; the sum of every light within reach).
import { nets, frameOf, SEA, air, tunC, tunW, tunTop, CAV } from "./lakeshape.js";
const SPLIT = 106, REACH = 9;
const rnd = (() => { let s = 90210; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
// the colors: starlight (the owner, 2026-12-18: "it should feel like you're rowing through a starry night"): colorful (teal, cyan, blue, green, gold), a few paler
const PAL = [[0.1, 0.9, 0.85], [0.15, 0.6, 1], [0.3, 0.35, 1], [0.6, 0.3, 1], [1, 0.35, 0.8], [0.2, 1, 0.45], [1, 0.75, 0.2]], PW = [0.2, 0.18, 0.14, 0.13, 0.1, 0.14, 0.11]; /* (more colorful: the owner) */
function colorAt() { let r = rnd(), i = 0; while (i < PAL.length - 1 && (r -= PW[i]) > 0) i++; const c = PAL[i], w = rnd() < 0.12 ? 0.4 : 0.03; /* (colorful, a few paler: all white was too plain, the owner) */ return c.map((x, k) => x * (1 - w) + [0.92, 0.95, 1][k] * w); }
self.onmessage = (e) => { const F = frameOf(e.data.fall), parts = [
  { box: [-8, -18, -6, SPLIT + 3, 22, 7], h: 0.35, keep: (a) => a < SPLIT + 1, dots: 1.8 }, // (the tunnel: lights per square metre)
  { box: [SPLIT - 3, -62, -15, 302, 98, 47], h: 0.9, keep: (a) => a >= SPLIT - 1, dots: 0.3 } ];
  const pos = [], nrm = [], idx = [], dot = [], seed = [], lcol = []; let base = 0;
  for (const p of parts) { const m = nets(p.box, p.h, p.keep), n = m.P.length / 3;
    for (let i = 0; i < n; i++) { const [x, z] = F.toXZ(m.P[i * 3], m.P[i * 3 + 2]), nx = F.D[0] * m.N[i * 3] + F.C[0] * m.N[i * 3 + 2], nz = F.D[1] * m.N[i * 3] + F.C[1] * m.N[i * 3 + 2]; pos.push(x, m.P[i * 3 + 1], z); nrm.push(nx, m.N[i * 3 + 1], nz); }
    for (let q = 0; q < m.Q.length; q += 4) { const v = [m.Q[q], m.Q[q + 1], m.Q[q + 2], m.Q[q + 3]].map((k) => k + base);
      for (const [A, B, C] of [[v[0], v[1], v[2]], [v[0], v[2], v[3]]]) { const P = (k) => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]], a = P(A), b = P(B), c = P(C), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], cr = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        const nn = [nrm[A * 3] + nrm[B * 3] + nrm[C * 3], nrm[A * 3 + 1] + nrm[B * 3 + 1] + nrm[C * 3 + 1], nrm[A * 3 + 2] + nrm[B * 3 + 2] + nrm[C * 3 + 2]], face = cr[0] * nn[0] + cr[1] * nn[1] + cr[2] * nn[2] > 0; idx.push(A, face ? B : C, face ? C : B); // (facing the air)
} }
    base = pos.length / 3; }
  // the lights FLOAT in the air (the owner, 2026-12-18, after lights on the walls: "lights FLOATING in the air, that are casting a faint glow on the tunnel / cavern walls so you can see where you're going"):
  // few and far between at the tunnel's start (one every ~8 m, just enough not to leave you in the dark), more and more toward the cavern, and in it everywhere (the owner); never against a wall or the water
  const put = (a, c, y, keep) => { if (y < SEA + 0.9 || air(a, c, y) > -keep) return false; const [x, z] = F.toXZ(a, c); dot.push(x, y, z); seed.push(rnd(), rnd(), rnd()); lcol.push(...colorAt()); return true; };
  for (let a = 1, n = 0; a < SPLIT && n < 5000; n++) { const w = tunW(a) * 0.8; if (put(a, tunC(a) + (rnd() * 2 - 1) * w, SEA + 1 + rnd() * (tunTop(a) - SEA - 1.6), 0.8)) a += (0.8 + 8 * (1 - a / SPLIT) ** 1.8) * (0.6 + 0.8 * rnd()); }
  for (let k = 0, n = 0; k < 2600 && n < 60000; n++) { const t = rnd() * 6.2832, r = Math.sqrt(rnd()), a = CAV.a + Math.cos(t) * r * CAV.ra * 0.92, c = CAV.c + Math.sin(t) * r * CAV.rc * 0.92, y = SEA + 1.2 + rnd() ** 1.6 * 34; if (put(a, c, y, 2.5)) k++; }
  // their light on the rock: each corner sums the lights within REACH (a soft falloff, a little more on what faces them), found through a coarse grid
  const G = new Map(), key = (i, j, k) => (i * 4096 + j) * 4096 + k, nl = dot.length / 3; for (let i = 0; i < nl; i++) { const K = key(Math.floor(dot[i * 3] / REACH) + 2048, Math.floor(dot[i * 3 + 1] / REACH) + 64, Math.floor(dot[i * 3 + 2] / REACH) + 2048); if (!G.has(K)) G.set(K, []); G.get(K).push(i); }
  const nv = pos.length / 3, vcol = new Float32Array(nv * 3);
  for (let v = 0; v < nv; v++) { const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], gi = Math.floor(x / REACH) + 2048, gj = Math.floor(y / REACH) + 64, gk = Math.floor(z / REACH) + 2048; let r = 0, g = 0, b = 0;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (let dk = -1; dk <= 1; dk++) { const L = G.get(key(gi + di, gj + dj, gk + dk)); if (!L) continue;
      for (const i of L) { const dx = dot[i * 3] - x, dy = dot[i * 3 + 1] - y, dz = dot[i * 3 + 2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > REACH * REACH) continue; const d = Math.sqrt(d2) + 1e-3, facing = 0.35 + 0.65 * Math.max(0, (dx * nrm[v * 3] + dy * nrm[v * 3 + 1] + dz * nrm[v * 3 + 2]) / d);
        const k = facing * (0.6 + 0.6 * seed[i * 3 + 1]) / (1 + d2 / 3) * (1 - d2 / (REACH * REACH)); /* (a soft pool of light on the rock round each) */ r += lcol[i * 3] * k; g += lcol[i * 3 + 1] * k; b += lcol[i * 3 + 2] * k; } }
    vcol[v * 3] = r; vcol[v * 3 + 1] = g; vcol[v * 3 + 2] = b; }
  const out = { pos: new Float32Array(pos), nrm: new Float32Array(nrm), vcol, idx: new Uint32Array(idx), dot: new Float32Array(dot), seed: new Float32Array(seed), lcol: new Float32Array(lcol) };
  self.postMessage(out, [out.pos.buffer, out.nrm.buffer, out.vcol.buffer, out.idx.buffer, out.dot.buffer, out.seed.buffer, out.lcol.buffer]); };
