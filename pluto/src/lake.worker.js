// The lake's rock, made off the page's thread (beachlake.js asks as the boat nears the fall): the shape (lakeshape.js) skinned by surface nets in two boxes,
// the tunnel's finer (it's close), the cavern's coarser, each keeping its own side of a = SPLIT; then the specks of light strewn over it, more where it's close.
import { nets, frameOf, SEA } from "./lakeshape.js";
const SPLIT = 106;
const rnd = (() => { let s = 90210; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
self.onmessage = (e) => { const F = frameOf(e.data.fall), parts = [
  { box: [-8, -18, -6, SPLIT + 3, 22, 7], h: 0.35, keep: (a) => a < SPLIT + 1, dots: 18 }, // (the tunnel: specks per square metre)
  { box: [SPLIT - 3, -62, -15, 302, 98, 47], h: 0.9, keep: (a) => a >= SPLIT - 1, dots: 2 } ];
  const pos = [], nrm = [], idx = [], dot = [], seed = []; let base = 0;
  for (const p of parts) { const m = nets(p.box, p.h, p.keep), n = m.P.length / 3;
    for (let i = 0; i < n; i++) { const [x, z] = F.toXZ(m.P[i * 3], m.P[i * 3 + 2]), nx = F.D[0] * m.N[i * 3] + F.C[0] * m.N[i * 3 + 2], nz = F.D[1] * m.N[i * 3] + F.C[1] * m.N[i * 3 + 2]; pos.push(x, m.P[i * 3 + 1], z); nrm.push(nx, m.N[i * 3 + 1], nz); }
    for (let q = 0; q < m.Q.length; q += 4) { const v = [m.Q[q], m.Q[q + 1], m.Q[q + 2], m.Q[q + 3]].map((k) => k + base);
      for (const [A, B, C] of [[v[0], v[1], v[2]], [v[0], v[2], v[3]]]) { const P = (k) => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]], a = P(A), b = P(B), c = P(C), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], cr = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        const nn = [nrm[A * 3] + nrm[B * 3] + nrm[C * 3], nrm[A * 3 + 1] + nrm[B * 3 + 1] + nrm[C * 3 + 1], nrm[A * 3 + 2] + nrm[B * 3 + 2] + nrm[C * 3 + 2]], face = cr[0] * nn[0] + cr[1] * nn[1] + cr[2] * nn[2] > 0; idx.push(A, face ? B : C, face ? C : B); // (facing the air)
        // the specks: as many as its area earns (the fraction by chance), each a little off the rock toward the air, none under the water
        const area = Math.hypot(...cr) / 2; let k = area * p.dots; for (; k > 0; k--) { if (k < 1 && rnd() > k) break; let r1 = rnd(), r2 = rnd(); if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; } const y = a[1] + u[1] * r1 + w[1] * r2; if (y < SEA + 0.04) continue; const l = Math.hypot(...nn) || 1;
          dot.push(a[0] + u[0] * r1 + w[0] * r2 + nn[0] / l * 0.04, y + nn[1] / l * 0.04, a[2] + u[2] * r1 + w[2] * r2 + nn[2] / l * 0.04); seed.push(rnd(), rnd(), rnd()); } } }
    base = pos.length / 3; }
  const out = { pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint32Array(idx), dot: new Float32Array(dot), seed: new Float32Array(seed) };
  self.postMessage(out, [out.pos.buffer, out.nrm.buffer, out.idx.buffer, out.dot.buffer, out.seed.buffer]); };
