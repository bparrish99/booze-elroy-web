// The lake's rock, made off the page's thread (beachlake.js asks as the boat nears the fall): the shape (lakeshape.js) skinned by surface nets in two boxes,
// the tunnel's finer (it's close), the cavern's coarser, each keeping its own side of a = SPLIT. Then the little lights strewn over it (the owner, 2026-12-18,
// after a first try as Scanner Sombre's dense scan: "little lights sparkling all over the walls, lighting your way": fewer, larger, each its own color, in patches),
// and their light on the rock round them, worked out once per corner of the rock (no shadows; the sum of every light within reach).
import { nets, frameOf, SEA, air, tunC, tunW, tunTop, CAV, LSPOT, lookDir } from "./lakeshape.js";
import DATA from "../../assets/data.json" with { type: "json" };
import { CHARS } from "./gardenwitness.js";
const SPLIT = 106, REACH = 9;
const rnd = (() => { let s = 90210; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
// the colors: starlight (the owner, 2026-12-18: "it should feel like you're rowing through a starry night"): colorful (teal, cyan, blue, green, gold), a few paler
const PAL = [[0.1, 0.9, 0.85], [0.15, 0.6, 1], [0.13, 0.13, 1], [0.6, 0.3, 1], [1, 0.35, 0.8], [0.2, 1, 0.45], [1, 0.75, 0.2], [1, 0.1, 0.08], [1, 0.72, 1], [1, 0.72, 0.32], [1, 1, 0.1]], PW = [0.08, 0.06, 0.2, 0.05, 0.06, 0.05, 0.05, 0.1, 0.12, 0.1, 0.13]; /* (the picture's own colors most of all: maze blue, red, pink, orange, yellow, everywhere) */ /* (every color the picture uses is common here too, the maze's blue most of all, so its lights never stand out: the owner, "vary the colors enough") */ /* (more colorful: the owner) */
function colorAt() { let r = rnd(), i = 0; while (i < PAL.length - 1 && (r -= PW[i]) > 0) i++; const c = PAL[i], w = rnd() < 0.12 ? 0.4 : 0.03; /* (colorful, a few paler: all white was too plain, the owner) */ return c.map((x, k) => x * (1 - w) + [0.92, 0.95, 1][k] * w); }
self.onmessage = (e) => { const F = frameOf(e.data.fall), parts = [
  { box: [-8, -18, -6, SPLIT + 3, 22, 7], h: 0.35, keep: (a) => a < SPLIT + 1, dots: 1.8 }, // (the tunnel: lights per square metre)
  { box: [SPLIT - 3, CAV.c - CAV.rc - 10, SEA - CAV.dn - 3, CAV.a + CAV.ra + 10, CAV.c + CAV.rc + 10, SEA + CAV.up + 10], h: 1.6, keep: (a) => a >= SPLIT - 1, dots: 0.3 } ];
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
  // a point's place on the picture's screen from the spot (null if behind): the floating lights mostly keep out of it, so the picture reads clean
  const inPic = (a, c, y) => { const da = a - LSPOT.a, dc = c - LSPOT.c, dy = y - LSPOT.y, ch = Math.cos(LSPOT.th), sh = Math.sin(LSPOT.th), cp = Math.cos(LSPOT.pitch), sp = Math.sin(LSPOT.pitch);
    const f = da * cp * ch + dc * cp * sh + dy * sp; if (f < 1) return false; const r = da * sh - dc * ch, u = -da * sp * ch - dc * sp * sh + dy * cp, k = LSPOT.D0 / f / (2 * LSPOT.D0 * Math.tan(LSPOT.half) / 288), px = 112 + r * k, py = 144 - u * k; return px > -6 && px < 230 && py > 14 && py < 282; };
  for (let a = 1, n = 0; a < SPLIT && n < 5000; n++) { const w = tunW(a) * 0.8; if (put(a, tunC(a) + (rnd() * 2 - 1) * w, SEA + 1 + rnd() * (tunTop(a) - SEA - 1.6), 0.8)) a += (0.8 + 8 * (1 - a / SPLIT) ** 1.8) * (0.6 + 0.8 * rnd()); }
  for (let k = 0, n = 0; k < 11000 && n < 260000; n++) { const t = rnd() * 6.2832, r = Math.sqrt(rnd()), a = CAV.a + Math.cos(t) * r * CAV.ra * 0.92, c = CAV.c + Math.sin(t) * r * CAV.rc * 0.92, y = SEA + 1.2 + rnd() ** 1.5 * 82; if (put(a, c, y, 2.5)) k++; } 
  const joinFrom = dot.length / 3; for (let k = 0, n = 0; k < 2600 && n < 90000; n++) { const a = SPLIT - 6 + 140 * rnd() ** 1.7, half = CAV.rc * Math.sqrt(Math.max(0, 1 - ((a - CAV.a) / CAV.ra) ** 2)) + 8, c = tunC(Math.min(a, SPLIT)) + (rnd() * 2 - 1) * Math.min(half, 12 + (a - SPLIT) * 0.9), y = SEA + 1.1 + rnd() ** 1.8 * Math.min(34, 4 + (a - SPLIT) * 0.5); if (put(a, c, y, 1.2)) k++; } void inPic; /* (the join: the tunnel's lights thinning out into the cavern's, no dark gap where it opens: the owner, 2026-12-18, "this should all be floatin' lights") */ /* (no clearing round the picture: a thinned patch gave it away) */
  // their light on the rock: each corner sums the lights within REACH (a soft falloff, a little more on what faces them), found through a coarse grid
  const G = new Map(), key = (i, j, k) => (i * 4096 + j) * 4096 + k, nl = dot.length / 3; for (let i = 0; i < nl; i++) { const K = key(Math.floor(dot[i * 3] / REACH) + 2048, Math.floor(dot[i * 3 + 1] / REACH) + 64, Math.floor(dot[i * 3 + 2] / REACH) + 2048); if (!G.has(K)) G.set(K, []); G.get(K).push(i); }
  const nv = pos.length / 3, vcol = new Float32Array(nv * 3);
  for (let v = 0; v < nv; v++) { const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], gi = Math.floor(x / REACH) + 2048, gj = Math.floor(y / REACH) + 64, gk = Math.floor(z / REACH) + 2048; let r = 0, g = 0, b = 0;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (let dk = -1; dk <= 1; dk++) { const L = G.get(key(gi + di, gj + dj, gk + dk)); if (!L) continue;
      for (const i of L) { const dx = dot[i * 3] - x, dy = dot[i * 3 + 1] - y, dz = dot[i * 3 + 2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > REACH * REACH) continue; const d = Math.sqrt(d2) + 1e-3, facing = 0.35 + 0.65 * Math.max(0, (dx * nrm[v * 3] + dy * nrm[v * 3 + 1] + dz * nrm[v * 3 + 2]) / d);
        const k = (i >= joinFrom ? 0.06 : 1) * facing * (0.6 + 0.6 * seed[i * 3 + 1]) /* (the join's lights glow only faintly on the rock: crowded at the tunnel's end they lit it up gray) */ / (1 + d2 / 3) * (1 - d2 / (REACH * REACH)); /* (a soft pool of light on the rock round each) */ r += lcol[i * 3] * k; g += lcol[i * 3 + 1] * k; b += lcol[i * 3 + 2] * k; } }
    vcol[v * 3] = r; vcol[v * 3 + 1] = g; vcol[v * 3 + 2] = b; }
  // ---- the picture: every lit pixel of the game's READY screen, the maze's walls and the five, one light each, on its own line of sight from the spot at its own depth
  const wsz = new Array(dot.length / 3).fill(1), pic = picture(); let made = 0;
  for (const [px, py, col, wd] of pic) { const d = lookDir(px, py); let t = 4, end = 0; for (; t < 420; t += 2) { const a = LSPOT.a + d[0] * t, c = LSPOT.c + d[1] * t, y = LSPOT.y + d[2] * t; if (y < SEA + 1 || air(a, c, y) > -1.2) break; end = t; } if (end < 14) continue;
    const tt = 10 + (end - 13) * rnd() ** 0.6, /* (spread through the whole depth: crowded near the spot, they read from afar as a bright streak pointing at it) */ /* (from 6 m out to the rock: near ones swing wide as you move, so it only comes together close to the spot, never lucked into) */ a = LSPOT.a + d[0] * tt, c = LSPOT.c + d[1] * tt, y = LSPOT.y + d[2] * tt, [x, z] = F.toXZ(a, c); dot.push(x, y, z); seed.push(rnd(), rnd(), wd < 2 ? 0.09 : 0.08); lcol.push(...col); wsz.push(-tt * wd * (2 * LSPOT.D0 * Math.tan(LSPOT.half) / 288) / LSPOT.D0 / 0.16); made++; } /* (size: negative marks a picture light, held still; its width ~2.4 of the game's pixels) */
  const out = { pos: new Float32Array(pos), nrm: new Float32Array(nrm), vcol, idx: new Uint32Array(idx), dot: new Float32Array(dot), seed: new Float32Array(seed), lcol: new Float32Array(lcol), wsz: new Float32Array(wsz), made };
  self.postMessage(out, [out.pos.buffer, out.nrm.buffer, out.vcol.buffer, out.idx.buffer, out.dot.buffer, out.seed.buffer, out.lcol.buffer, out.wsz.buffer]); };

// the game's screen at READY as lit pixels [x, y, color]: the "pac" maze's walls as the arcade outlines them (the wall tiles less ~3.5 px beside any open tile), its pen door, and the five's sprites
function picture() { const M = DATA.mazes.pac, MAP = M.map, W = M.w, H = M.h, WALK = new Set([".", " ", "`", "_", ";", ":"]), open = new Uint8Array(W * H), st = [[13, 23], [14, 23]];
  while (st.length) { const [i, j] = st.pop(); if (i < 0 || j < 0 || i >= W || j >= H || open[j * W + i] || !WALK.has(MAP[j][i])) continue; open[j * W + i] = 1; st.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); } /* (flooded from Pac-Man's start: the blank outside the walls stays wall) */
  for (let j = 13; j <= 15; j++) for (let i = 11; i <= 16; i++) open[j * W + i] = 1; for (let i = 0; i < W; i++) if (MAP[12][i] === "P") open[12 * W + i] = 1; /* (the pen's inside and its door) */
  const op = (i, j) => i >= 0 && j >= 0 && i < W && j < H && open[j * W + i], PW = W * 8, PH = H * 8, solid = new Uint8Array(PW * PH);
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const i = x >> 3, j = y >> 3; if (op(i, j)) continue; let d = 99; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (op(i + a, j + b)) { const cx = x + 0.5, cy = y + 0.5, x0 = (i + a) * 8, y0 = (j + b) * 8; d = Math.min(d, Math.max(x0 - cx, 0, cx - x0 - 8, y0 - cy, cy - y0 - 8)); } solid[y * PW + x] = d > 3.5 ? 1 : 0; }
  const S = (x, y) => x < 0 || y < 0 || x >= PW || y >= PH || solid[y * PW + x], out = [], BLUE = [0.13, 0.13, 1];
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) if (S(x, y) && (!S(x + 1, y) || !S(x - 1, y) || !S(x, y + 1) || !S(x, y - 1)) && x >= 0 && (x + y) % 2 === 0) out.push([x + 0.5, 24 + y + 0.5, BLUE, 2.2]);
  for (let i = 0; i < W; i++) if (MAP[12][i] === "P") for (let x = 0; x < 8; x += 1) out.push([i * 8 + x + 0.5, 24 + 12 * 8 + 6.5, [1, 0.72, 1], 2.2]); /* (the door's pink bar) */
  const COL = { Y: [1, 1, 0], R: [1, 0, 0], P: [1, 0.72, 1], C: [0, 1, 1], O: [1, 0.72, 0.32], W: [0.87, 0.87, 1], B: [0.13, 0.13, 1] };
  for (const ch of Object.values(CHARS)) ch.rows.forEach((row, j) => [...row].forEach((k, i) => { if (COL[k]) out.push([ch.x - 8 + i + 0.5, ch.y - 8 + j + 0.5, COL[k], 1.1]); /* (small: every pixel is a light, and big ones ran together into white blobs) */ }));
  return out; }
