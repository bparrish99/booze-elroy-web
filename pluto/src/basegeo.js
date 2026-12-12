// The base on Charon (the owner, 2026-12-09: "a modular moonbase there with at least four connected clear-domed modules: 1) lab, 2) garden/bio,
// 3) lounge (with a Booze machine, of course), and 4) bed"). An airlock, a glass-roofed spine, four glass domes off it; the ship on its pad outside.
// Its own directions: +x toward Pluto (27 degrees up, nearly full), +y up, the sun low behind (charon.js SITE). Bake again after any change: node scripts/bake-bar.mjs base
import * as THREE from "three";
import { sheet, box, turned, tube, ball, geo } from "./shapes.js";
import { cabinet } from "./fittings.js";
import { makeKit } from "./kit.js";
import { buildLab } from "./baselab.js";
import { buildGarden } from "./basegarden.js";
import { buildBed } from "./basebed.js";
import { buildLounge } from "./baselounge.js";
import { buildGarage } from "./basegarage.js";
import { roomKit } from "./baselab.js";
import { SITE, PL, SUN } from "./charon.js";
const PI = Math.PI;
export const ALBEDO = { onyx: [0.03, 0.03, 0.035], walnut: [0.12, 0.07, 0.04], carpet: [0.12, 0.1, 0.09], leather: [0.2, 0.1, 0.05], soil: [0.09, 0.07, 0.05], leafw: [0.08, 0.15, 0.05], hexf: [0.3, 0.38, 0.5], wpanel: [0.72, 0.72, 0.7], rtile: [0.4, 0.4, 0.4], labels: [0.7, 0.7, 0.7], panels: [0.05, 0.05, 0.05], white: [0.74, 0.73, 0.7], deck: [0.44, 0.44, 0.43], tread: [0.06, 0.055, 0.045], steel: [0.16, 0.165, 0.175], metal: [0.5, 0.5, 0.5], paint: [1, 1, 1], glow: [0, 0, 0], glass: [0, 0, 0], cloth: [1, 1, 1], cab: [0.4, 0.2, 0.05], panel: [0.05, 0.05, 0.05], marquee: [0, 0, 0], ground: [0.13, 0.128, 0.125] };
// the base's directions in Charon's own: x toward Pluto, flat; y up; z = x cross y
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
export const AXES = (() => { const y = SITE.n, x = norm(PL.map((v, i) => v - dot(PL, y) * y[i])), z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; return { x, y, z }; })();
export const local = (d) => [dot(d, AXES.x), dot(d, AXES.y), dot(d, AXES.z)]; // (a direction in Charon's own -> the base's)
export const SUNL = local(SUN), PLL = local(PL);
export const AIR = { x0: -4, x1: 0, w: 1.4, h: 2.8 }, SPINE = { x0: 0, w: 1.4, wall: 2.75 }, PADL = { x: -22, z: 0, r: 9 }, APRON = { x: 18, z: 0, r: 64 };
export const DOMES = [{ n: "lab", x: 12, z: -16, R: 6, solid: [5, 6, 7, 8, 9] }, { n: "garden", x: 12, z: 16, R: 6, solid: [1, 2, 3, 7] }, { n: "bed", x: 30, z: -15, R: 5.2, solid: [4, 5, 6, 7, 8] }, { n: "lounge", x: 44, z: 0, R: 7.5, solid: [1, 2, 3] }]; // (spread out: the owner, 2026-12-09, "the corridors should be longer, each module considerably more spaced out")
export const RING = 3.0, SILL = 1.05; // (the domes: walls RING high, the counters' tops at SILL, the windows over them)
export const CAB = { x: 44, z: -6.55, yaw: PI / 2 }; // (in the lounge, its back to the wall, facing in)
// the rover garage (the owner, 2026-12-09: "a new corridor that leads to... a rover garage! Where I can get on a rover and then go drivin' around Charon"): across the spine
// from the bedroom, a corridor from the spine's second vestibule; its big door (dx0..dx1, dh high) at the far end, the ramp down to the ground outside; park: where the rover waits
export const GARAGE = { x0: 23.5, x1: 36.5, z0: 12, z1: 26, H: 4.6, dx0: 27, dx1: 33, dh: 3.4, ramp: 2.5, park: [30, 18.6, PI / 2] };
// what the rover can't drive through, outside and in the garage: boxes [x0, z0, x1, z1] and circles [x, z, r] (the garage's furniture is added by build())
export function rovSolids() { const B = [], C = [], SW = SPINE.w, cos = Math.cos(PI / 12), G = GARAGE, LG = DOMES[3];
  B.push([AIR.x0 - 0.3, -AIR.w - 0.3, 0.1, AIR.w + 0.3], [0, -SW - 0.15, LG.x - LG.R * cos + 0.2, SW + 0.15]);
  for (const d of DOMES) { C.push([d.x, d.z, d.R + 0.2]); if (d.n !== "lounge") { const s = Math.sign(d.z), e = d.z - s * d.R * cos; B.push([d.x - 1.15, Math.min(s * SW, e), d.x + 1.15, Math.max(s * SW, e)]); } }
  B.push([G.park[0] - 1.15, SW, G.park[0] + 1.15, G.z0], [G.x0 - 0.2, G.z0 - 0.2, G.x1 + 0.2, G.z0 + 0.12], [G.x0 - 0.2, G.z0, G.x0 + 0.12, G.z1], [G.x1 - 0.12, G.z0, G.x1 + 0.2, G.z1], [G.x0 - 0.2, G.z1 - 0.12, G.dx0, G.z1 + 0.2], [G.dx1, G.z1 - 0.12, G.x1 + 0.2, G.z1 + 0.2]);
  C.push([PADL.x, PADL.z, 4.6], [-7, -11, 0.4], [-11, -16, 2.0]); B.push([-14.3, 6.8, -11.7, 15.2]);
  for (const [cx, cz, r] of [[-5, 17, 0.2], [-5, 19.6, 0.1], [-9.5, 21, 0.9]]) { const c = Math.abs(Math.cos(r)), sn = Math.abs(Math.sin(r)), hx = 3 * c + 1.2 * sn, hz = 3 * sn + 1.2 * c; B.push([cx - hx, cz - hz, cx + hx, cz + hz]); }
  for (const z of [-34, -39, -44]) for (let x = -2; x <= 26; x += 4.2) B.push([x - 0.95, z - 1.85, x + 0.95, z + 1.85]);
  for (let k = 0; k < 14; k++) { const a = k / 14 * 2 * PI; C.push([APRON.x + Math.cos(a) * 52, Math.sin(a) * 52, 0.25]); }
  return { B, C }; }
// ---- round the base, outside (the owner, 2026-12-09: "the base appears to be sitting on a perfectly smooth black disk. Be nice to jazz up the landing environment"):
// a field of solar panels turned to the low sun, a radio mast and a dish, fuel tanks on cradles, stacked cargo containers, a cable to the spine, beacons round the edge.
// put(geometry, color, glowing): basegeo.js bakes it with the rest (seen through the windows), baseout.js draws the same from the ship
export function yard(put) { const G = -0.25, e = Math.asin(SUNL[1]), th = PI / 2 - e, PANEL = [0.05, 0.07, 0.16], FRAME = [0.55, 0.56, 0.58], WHITE = [0.82, 0.82, 0.8], ORANGE = [0.7, 0.25, 0.04];
  for (const z of [-34, -39, -44]) for (let x = -2; x <= 26; x += 4.2) { put(tube([[x, G, z], [x, G + 1.2, z]], 0.06, 1, false, 6), FRAME); put(box(1.7, 0.05, 3.6, 0.01, 1).rotateZ(th).translate(x, G + 1.5, z), PANEL); put(box(1.74, 0.03, 0.06, 0.005, 1).rotateZ(th).translate(x + 0.02, G + 1.5, z), FRAME); }
  put(tube([[24, G + 0.05, -34], [14, G + 0.05, -26], [6, G + 0.05, -6], [5, G + 0.05, -SPINE.w - 0.12]], 0.06, 30, false, 6), [0.08, 0.08, 0.09]);
  { const mx = -7, mz = -11; put(tube([[mx, G, mz], [mx, G + 9, mz]], 0.09, 1, false, 6), WHITE); for (let k = 1; k < 5; k++) put(box(1.0 - k * 0.15, 0.04, 0.04, 0.005, 1).translate(mx, G + k * 1.9, mz), WHITE); for (const a of [0, 2.1, 4.2]) put(tube([[mx, G + 6, mz], [mx + Math.cos(a) * 4, G, mz + Math.sin(a) * 4]], 0.015, 1, false, 4), [0.3, 0.3, 0.32]); put(ball(0.16, 10, 8).translate(mx, G + 9.15, mz), [3, 0.2, 0.1], true); }
  { const dx = -11, dz = -16, tilt = 0.6; put(tube([[dx, G, dz], [dx, G + 1.6, dz]], 0.2, 1, false, 8), WHITE); put(turned(Array.from({ length: 9 }, (_, i) => { const r = i / 8 * 1.8; return [r, r * r * 0.14]; }), 32).rotateZ(tilt).translate(dx, G + 1.9, dz), WHITE); put(tube([[dx, G + 1.9, dz], [dx - Math.sin(tilt) * 0.9, G + 1.9 + Math.cos(tilt) * 0.9, dz]], 0.03, 1, false, 4), [0.3, 0.3, 0.32]); }
  for (const z of [9.5, 12.5]) { const tx = -13; put(turned([[0, -2.6], [0.9, -2.6], [1.1, -2.2], [1.1, 2.2], [0.9, 2.6], [0, 2.6]], 24).rotateX(PI / 2).translate(tx, G + 1.5, z), WHITE); put(turned([[1.12, -0.2], [1.12, 0.2]], 24).rotateX(PI / 2).translate(tx, G + 1.5, z), ORANGE); for (const q of [-1.6, 1.6]) put(box(0.3, 0.8, 1.6, 0.01, 1).translate(tx, G + 0.4, z + q * 0), [0.3, 0.3, 0.32]); }
  for (const [cx, cz, y, c, r] of [[-5, 17, 0, ORANGE, 0.2], [-5, 19.6, 0, [0.1, 0.35, 0.4], 0.1], [-5, 18.3, 2.5, [0.5, 0.5, 0.52], -0.05], [-9.5, 21, 0, [0.6, 0.55, 0.3], 0.9]]) put(box(6, 2.5, 2.4, 0.03, 1).rotateY(r).translate(cx, G + 1.25 + y, cz), c);
  for (let k = 0; k < 14; k++) { const a = k / 14 * 2 * PI, bx = APRON.x + Math.cos(a) * 52, bz = Math.sin(a) * 52; put(tube([[bx, G, bz], [bx, G + 1.4, bz]], 0.05, 1, false, 6), [0.3, 0.3, 0.32]); put(ball(0.1, 8, 6).translate(bx, G + 1.5, bz), [2.6, 1.5, 0.3], true); } }
export function build() {
  const K = makeKit("lock"), { block, walk, panel } = K, add = (g, m, o = {}) => (m === "white" ? K.add(g, "paint", { tint: [0.8, 0.8, 0.79], ...o }) : K.add(g, m, o)) /* (the owner: "clean and white": no photographed panels here) */, bulb = (x, y, z, c, r, gr) => K.bulb(x, y, z, c.map((v) => v * 3), r, gr), ORG = [0.5, 0.13, 0.015], DARK = [0.03, 0.032, 0.036], COOL = [0.8, 0.92, 1];
  const wall = (x0, z0, x1, z1, y0, y1, st = 0.2, m = "white") => add(sheet([x0, y0, z0], [x1 - x0, 0, z1 - z0], [0, y1 - y0, 0], st), m, { off: 0 });
  const floor = (x0, z0, x1, z1, f = "deck", y = 0) => add(sheet([x0, y, z0], [0, 0, z1 - z0], [x1 - x0, 0, 0], 0.2), f, { off: 0 });
  const glass = (g, at, turn) => add(g, "glass", { at, turn, ghost: true });
  // ---- outside: the apron of packed ground the base stands on, the pad
  K.room = "out"; yard((g, c, glow) => add(g, glow ? "glow" : "paint", glow ? { tint: c, ghost: true } : { tint: c })); // (no apron: Charon's own ground, levelled, round it)
  add(turned(Array.from({ length: 10 }, (_, i) => [PADL.r * (1 - i / 9), -0.1]).concat([]), 64), "deck", { at: [PADL.x, 0, PADL.z] }); add(turned([[PADL.r + 0.25, -0.25], [PADL.r, -0.1]], 64), "steel", { at: [PADL.x, 0, PADL.z] });
  for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; add(ball(0.07, 8, 6), "glow", { at: [PADL.x + Math.cos(a) * (PADL.r - 0.3), -0.06, PADL.z + Math.sin(a) * (PADL.r - 0.3)], tint: [2.6, 1.6, 0.4], ghost: true }); }
  for (const r of [3.2, 3.4]) add(turned([[r + 0.1, -0.095], [r, -0.095]], 64), "paint", { at: [PADL.x, 0, PADL.z], tint: [0.55, 0.42, 0.1] }); // (a painted ring)
  { const cw = 1.2; add(box(Math.abs(PADL.x + PADL.r - AIR.x0) + 0.2, 0.08, cw, 0.01, 0.3), "steel", { at: [(PADL.x + PADL.r + AIR.x0) / 2, -0.17, 0] }); } // (a walkway from the pad to the hatch)
  // the sun and Pluto's light, from far off (the glass lets them in)
  { const S = SUNL, P = PLL, c = [APRON.x, 0, 0], far = 70, sq = 26, frame = (d) => { const u = norm([-d[2], 0, d[0]]), v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]; return [u, v]; };
    for (const [d, col] of [[S, [5.5, 5.2, 4.6]], [P, [0.5, 0.44, 0.38]]]) { const [u, v] = frame(d), o = c.map((q, i) => q + d[i] * far - (u[i] + v[i]) * sq / 2); panel(o, u.map((q) => q * sq), v.map((q) => q * sq), col); K.lights.at(-1).far = true; } } // (far: outside, glass stops it: scripts/bake-bar.mjs)
  { const r = 70; panel([APRON.x - r, -0.27, -r], [0, 0, 2 * r], [2 * r, 0, 0], [0.15, 0.144, 0.135]); K.lights.at(-1).ground = true; } // (ground: worked out exactly by the bake, from how much open ground a point sees) // (the sunlit ground's glow on the walls outside: they were black beside it)
  // ---- the airlock: the outer hatch at x = AIR.x0, round, like the station's
  { const { x0, x1, w, h } = AIR; floor(x0, -w, x1, w, "tread"); walk(x0, -w, x1 + 0.4, w); wall(x0, -w, x1, -w, 0, h, 0.2, "steel"); wall(x1, w, x0, w, 0, h, 0.2, "steel"); wall(x0, w, x0, -w, 0, h, 0.2, "steel"); add(sheet([x0, h, -w], [x1 - x0, 0, 0], [0, 0, 2 * w], 0.2), "white");
    add(box(x1 - x0, 0.2, 2 * w + 0.44, 0.02, 0.3), "steel", { at: [(x0 + x1) / 2, h + 0.12, 0] }); for (const s of [-1, 1]) add(box(x1 - x0, h + 0.2, 0.2, 0.02, 0.3), "steel", { at: [(x0 + x1) / 2, (h + 0.2) / 2 - 0.25, s * (w + 0.12)] }); add(box(0.2, h + 0.45, 2 * w + 0.44, 0.02, 0.3), "steel", { at: [x0 - 0.12, (h + 0.45) / 2 - 0.25, 0] });
    add(turned([[0, 0], [0.86, 0], [0.9, 0.03], [0.9, 0.09], [0.74, 0.1], [0.7, 0.05], [0, 0.05]], 48), "metal", { at: [x0, 1.12, 0], turn: [0, 0, -PI / 2], tint: [0.4, 0.41, 0.43] }); add(turned([[0.2, 0], [0.235, 0.02], [0.2, 0.04], [0.165, 0.02], [0.2, 0]], 32), "paint", { at: [x0 + 0.08, 1.12, 0], turn: [0, 0, -PI / 2], tint: ORG }); add(ball(0.04, 12, 8), "glow", { at: [x0 + 0.03, 2.2, 0], tint: [0.1, 2.2, 0.4], ghost: true });
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const x = x0 + 1.1 + i * 0.62; add(box(0.58, 2, 0.3, 0.015, 0.2, 2), "paint", { at: [x, 1.02, s * (w - 0.17)], tint: i ? ORG : [0.36, 0.37, 0.38] }); for (let k = 0; k < 4; k++) add(box(0.3, 0.012, 0.012, 0.003), "paint", { at: [x, 1.7 + k * 0.05, s * (w - 0.33)], tint: DARK }); } block(x0 + 0.75, -w, x0 + 2.1, -w + 0.34); block(x0 + 0.75, w - 0.34, x0 + 2.1, w);
    add(box(0.6, 0.04, 0.6, 0.01), "glow", { at: [(x0 + x1) / 2, h - 0.03, 0], tint: [1.6, 1.8, 2], ghost: true }); bulb((x0 + x1) / 2, h - 0.2, 0, COOL.map((v) => v * 0.7), 0.15); }
  const FLOOR = [0.8, 0.81, 0.82], WOOD = [0.5, 0.33, 0.19], seats = [];
  const NS = 12, OFF = PI / NS, flat = (tris) => { const pos = [], nor = [], idx = []; for (const [A, B, C] of tris) { const u = B.map((v, k) => v - A[k]), w = C.map((v, k) => v - A[k]), n = norm([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]), o = pos.length / 3; pos.push(...A, ...B, ...C); nor.push(...n, ...n, ...n); idx.push(o, o + 1, o + 2); } return geo(pos, nor, idx); };
  const sub3 = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const quad = (A, B, C, D, want, m = "white", o = {}, step = 0.25) => { // a four-cornered piece (A B C D round its edge) turned to face `want`, cut fine enough to hold its light
    let n = norm(cross(sub3(B, A), sub3(D, A))); if (dot(n, want) < 0) { [B, D] = [D, B]; n = n.map((v) => -v); }
    const a = Math.max(1, Math.round(Math.max(Math.hypot(...sub3(B, A)), Math.hypot(...sub3(C, D))) / step)), b = Math.max(1, Math.round(Math.max(Math.hypot(...sub3(D, A)), Math.hypot(...sub3(C, B))) / step)), pos = [], nor = [], ix = [];
    for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { pos.push(...lerp(lerp(A, B, i / a), lerp(D, C, i / a), j / b)); nor.push(...n); if (i < a && j < b) { const p0 = j * (a + 1) + i, q = p0 + a + 1; ix.push(p0, p0 + 1, q + 1, p0, q + 1, q); } }
    add(geo(pos, nor, ix), m, { off: 0, ...o }); };
  const tri = (A, B, C, want, m = "white", o = {}) => { const n = cross(sub3(B, A), sub3(C, A)); add(flat([dot(n, want) < 0 ? [A, C, B] : [A, B, C]]), m, { off: 0, ...o }); };
  // a straight wall: inside face from Ai to Bi (points on the floor, [x, z]), outside face from Ao to Bo, H high, n its inward direction ([x, z]), with 8-sided windows cut through
  // (wins: { c: the middle's distance from Ai, w wide, from y0 to y1, ch the corners' cut }), their reveals, a pane in each
  const wallRun = (Ai, Bi, Ao, Bo, n, H, wins = [], mat = "white", tint) => { const Ln = Math.hypot(Bi[0] - Ai[0], Bi[1] - Ai[1]), N = [n[0], 0, n[1]], O = N.map((v) => -v), o = tint ? { tint } : {}, at = (s, y, out) => { const [P, Q] = out ? [Ao, Bo] : [Ai, Bi], t = s / Ln; return [P[0] + (Q[0] - P[0]) * t, y, P[1] + (Q[1] - P[1]) * t]; };
    for (const out of [false, true]) { const w = out ? O : N, y0 = out ? -0.25 : 0, q = (s0, s1, ya, yb) => quad(at(s0, ya, out), at(s1, ya, out), at(s1, yb, out), at(s0, yb, out), w, mat, o); let s = 0;
      for (const W of wins) { const l = W.c - W.w / 2, r = W.c + W.w / 2, ch = W.ch; if (l > s) q(s, l, y0, H); q(l, r, y0, W.y0); q(l, r, W.y1, H); for (const [cs, cy, ds, dy] of [[l, W.y0, 1, 1], [r, W.y0, -1, 1], [l, W.y1, 1, -1], [r, W.y1, -1, -1]]) tri(at(cs, cy, out), at(cs + ds * ch, cy, out), at(cs, cy + dy * ch, out), w, mat, o); s = r; }
      if (Ln > s) q(s, Ln, y0, H); }
    for (const W of wins) { const l = W.c - W.w / 2, r = W.c + W.w / 2, ch = W.ch, P = [[l + ch, W.y0], [r - ch, W.y0], [r, W.y0 + ch], [r, W.y1 - ch], [r - ch, W.y1], [l + ch, W.y1], [l, W.y1 - ch], [l, W.y0 + ch]], my = (W.y0 + W.y1) / 2;
      for (let i = 0; i < 8; i++) { const [s0, y0] = P[i], [s1, y1] = P[(i + 1) % 8]; quad(at(s0, y0, false), at(s1, y1, false), at(s1, y1, true), at(s0, y0, true), sub3(at(W.c, my, false), at((s0 + s1) / 2, (y0 + y1) / 2, false)), mat, o, 0.12); }
      const g = P.map(([s0, y0]) => lerp(at(s0, y0, false), at(s0, y0, true), 0.6)), c = lerp(at(W.c, my, false), at(W.c, my, true), 0.6); glass(flat(g.map((p, i) => [c, p, g[(i + 1) % 8]]))); } };
  const WIN = (c, w) => ({ c, w, y0: SILL + 0.1, y1: 2.25, ch: 0.24 }); // (the windows everywhere: their sills just over the counters)
  // ---- the spine: low walls, a glass vault, ribs
  // ---- the halls (the owner, 2026-12-09: "Corridors need some shape other than plain rectangle. Think slanted corners, or Alien's octagonally-shaped corridors"):
  // walls to Y1, slanted panels up to a narrower flat ceiling, grey ribs every 2.3 m, pipes along the slants, a window between each pair of ribs; where halls meet, a square
  // vestibule; every end closed off where the hall's shape meets a square opening (portal), inside and out, so nothing shows through
  K.room = "spine"; const { x0: S0, w: SW, wall: SH } = SPINE, cos = Math.cos(OFF), LG = DOMES[3], S1 = LG.x - (LG.R * cos - 0.02), Y1 = 2.15, CH = 0.55, RIB = [0.55, 0.56, 0.58];
  const portal = (M, D, u, f, hw, top, hc, hp) => { const w = D(f, 0, 0); for (const s of [-1, 1]) quad(M(u, s * hw, Y1), M(u, s * hw, top), M(u, s * hc, top), M(u, s * hc, hp), w, "white", {}, 0.12); if (top > hp + 0.005) quad(M(u, -hc, hp), M(u, hc, hp), M(u, hc, top), M(u, -hc, top), w, "white", {}, 0.12); };
  const hall = (axis, c, W, u0, u1, ends, o = {}) => { const H = SH, X = axis === "x", M = (u, v, y) => (X ? [u, y, c + v] : [c + v, y, u]), D = (a, b, y) => (X ? [a, y, b] : [b, y, a]), P2 = (u, v) => { const m = M(u, v, 0); return [m[0], m[2]]; }, Wo = W + 0.12, Lh = u1 - u0;
    if (o.f0 !== undefined) quad(M(o.f0, -W, 0), M(o.f1, -W, 0), M(o.f1, W, 0), M(o.f0, W, 0), [0, 1, 0], "paint", { tint: FLOOR });
    const nr = Math.max(1, Math.round(Lh / 2.3)), st = Lh / nr, wins = Array.from({ length: nr }, (_, i) => ({ c: (i + 0.5) * st, w: Math.min(1.1, st - 0.7), y0: 1.12, y1: 1.98, ch: 0.18 /* (raised so the horizon shows: the owner) */ })).filter((q) => q.w > 0.55);
    for (const s of [-1, 1]) { const n = D(0, -s, 0); wallRun(P2(u0, s * W), P2(u1, s * W), P2(u0, s * Wo), P2(u1, s * Wo), [n[0], n[2]], Y1, wins);
      quad(M(u0, s * W, Y1), M(u1, s * W, Y1), M(u1, s * (W - CH), H), M(u0, s * (W - CH), H), D(0, -s, -1)); quad(M(u0, s * Wo, Y1), M(u1, s * Wo, Y1), M(u1, s * (W - CH + 0.05), H + 0.12), M(u0, s * (W - CH + 0.05), H + 0.12), D(0, s, 1));
      for (const [t, r, tint] of [[0.3, 0.04, [0.42, 0.43, 0.46]], [0.64, 0.03, [0.55, 0.3, 0.12]]]) add(tube([M(u0 + 0.02, s * (W - CH * t - 0.06), Y1 + (H - Y1) * t - 0.06), M(u1 - 0.02, s * (W - CH * t - 0.06), Y1 + (H - Y1) * t - 0.06)], r, 1, false, 8), "paint", { tint });
      add(box(X ? Lh : 0.05, 0.03, X ? 0.05 : Lh, 0.01, 0.4), "glow", { at: M((u0 + u1) / 2, s * (W - 0.03), 0.06), tint: [0.3, 0.55, 0.8], ghost: true }); }
    quad(M(u0, -(W - CH), H), M(u1, -(W - CH), H), M(u1, W - CH, H), M(u0, W - CH, H), [0, -1, 0]); quad(M(u0, -(W - CH + 0.05), H + 0.12), M(u1, -(W - CH + 0.05), H + 0.12), M(u1, W - CH + 0.05, H + 0.12), M(u0, W - CH + 0.05, H + 0.12), [0, 1, 0]);
    add(box(X ? Lh - 0.4 : 0.16, 0.03, X ? 0.16 : Lh - 0.4, 0.01, 0.4), "glow", { at: M((u0 + u1) / 2, 0, H - 0.015), tint: [1.4, 1.36, 1.3], ghost: true }); for (let u = u0 + st / 2; u < u1; u += st) bulb(...M(u, 0, H - 0.2), [1, 0.95, 0.88].map((v) => v * 0.16), 0.12);
    add(box(X ? Lh : 0.7, 0.006, X ? 0.7 : Lh, 0.002), "paint", { at: M((u0 + u1) / 2, 0, 0.003), tint: [0.5, 0.51, 0.53] }); // (a darker grating strip down the middle)
    const pr = [[-W + 0.03, 0], [-W + 0.03, Y1], [-(W - CH) + 0.02, H - 0.03], [W - CH - 0.02, H - 0.03], [W - 0.03, Y1], [W - 0.03, 0]];
    for (let i = 0; i <= nr; i++) { const u = Math.min(u1 - 0.06, Math.max(u0 + 0.06, u0 + i * st)); for (let k = 0; k < pr.length - 1; k++) add(tube([M(u, ...pr[k]), M(u, ...pr[k + 1])], 0.055, 1, false, 4), "paint", { tint: RIB }); }
    for (const [i, e] of ends.entries()) if (e) { const u = i ? u1 : u0, f = i ? 1 : -1; portal(M, D, u, f, W, e.h ?? H, W - CH, H); portal(M, D, e.q ?? u, -f, Wo, e.ho ?? H + 0.12, W - CH + 0.05, H + 0.12); } };
  // a vestibule along the spine where halls meet: square, its walls and ceiling flat, a light in the middle; doors: the side halls' middles on each side
  const DW = 1.0, vest = (u0, u1, doors) => { for (const s of [-1, 1]) { let a = u0, ao = u0; for (const dx of [...(doors[s] || []), null]) { const b = dx === null ? u1 : dx - DW, bo = dx === null ? u1 : dx - DW - 0.12; if (b > a + 0.01) wallRun([a, s * SW], [b, s * SW], [ao, s * (SW + 0.12)], [bo, s * (SW + 0.12)], [0, -s], SH); if (dx !== null) { a = dx + DW; ao = dx + DW + 0.12; } } }
    quad([u0, SH, -SW], [u1, SH, -SW], [u1, SH, SW], [u0, SH, SW], [0, -1, 0]); quad([u0, SH + 0.12, -SW - 0.12], [u1, SH + 0.12, -SW - 0.12], [u1, SH + 0.12, SW + 0.12], [u0, SH + 0.12, SW + 0.12], [0, 1, 0]);
    const m = (u0 + u1) / 2; add(box(0.9, 0.03, 0.9, 0.01, 0.3), "glow", { at: [m, SH - 0.015, 0], tint: [1.4, 1.36, 1.3], ghost: true }); bulb(m, SH - 0.25, 0, [1, 0.95, 0.88].map((v) => v * 0.3), 0.15); };
  quad([S0, 0, -SW], [LG.x - LG.R * cos, 0, -SW], [LG.x - LG.R * cos, 0, SW], [S0, 0, SW], [0, 1, 0], "paint", { tint: FLOOR }); walk(S0 - 0.4, -SW, S1 + 1.4, SW); // (the spine's floor, from the airlock to the lounge's floor)
  { const [A, , B] = DOMES, AH = AIR.h; hall("x", 0, SW, S0, A.x - 1.3, [{ h: AH, ho: AH + 0.22 }, {}]); vest(A.x - 1.3, A.x + 1.3, { [-1]: [A.x], [1]: [A.x] }); hall("x", 0, SW, A.x + 1.3, B.x - 1.3, [{}, {}]); vest(B.x - 1.3, B.x + 1.3, { [-1]: [B.x], [1]: [GARAGE.park[0]] }); hall("x", 0, SW, B.x + 1.3, S1, [{}, { q: LG.x - (LG.R + 0.14) * cos }]); }
  // ---- the domes (the owner, 2026-12-09: Planetbase's bases, "not dark and desolate, brightly lit rooms, very livable"; then, with a picture of a white sci-fi room:
  // "it still needs to feel MORE inside ... more walls / ceilings and just an array of windows around the rooms"; and "polygonal windows, angles ... they shouldn't look like
  // snow globes"): a 12-sided room, white walls with an 8-sided window in each side over a counter (stools at it, "as if you could sit at a bar stool around the edges
  // and look outside"), white pillars at the corners, a white ceiling rising in flat facets to a skylight, a ring of light round the skylight
  for (const d of DOMES) { K.room = d.n; const { x, z, R } = d, gaps = [], Ro = R * 0.4, rise = R / 6, V = (k, q, y = 0) => { const a = k / NS * 2 * PI + OFF; return [x + Math.cos(a) * q, y, z + Math.sin(a) * q]; }, xz = (p) => [p[0], p[2]], top = RING + rise, well = top + 0.45;
    { const n = Math.round(R / 0.3); add(turned(Array.from({ length: n + 1 }, (_, i) => [R * (1 - i / n), 0]), NS).rotateY(OFF), d.n === "lab" ? "rtile" : d.n === "garden" ? "hexf" : d.n === "bed" ? "carpet" : d.n === "lounge" ? "onyx" : "paint", { at: [x, 0, z], tint: d.n === "lab" ? [1, 1, 1] : d.n === "garden" ? [0.5, 0.66, 0.95] : d.n === "bed" ? [0.36, 0.3, 0.26] : FLOOR }); } // (the floor, 12-sided; the lab's photographed rubber tiles)
    const own = d.n !== "spine"; /* (every dome furnishes itself now: baselab.js, basegarden.js, basebed.js, baselounge.js) */ if (!own) for (let q = 1.2; q < R - 0.4; q += 1.2) for (let k = 0; k < NS; k++) add(tube([V(k, q, 0.002), V(k + 1, q, 0.002)], 0.006, 1, false, 4), "paint", { tint: [0.58, 0.59, 0.6] }); // (its panels' seams: fine, the thick grey ones read as a soccer ball)
    if (!own) for (let k = 0; k < NS; k++) add(tube([V(k, 1.2, 0.002), V(k, R - 0.1, 0.002)], 0.006, 1, false, 4), "paint", { tint: [0.58, 0.59, 0.6] });
    for (const q of [0.2, 0.42, 0.64, 0.86]) { const a = Math.asin(q), w = Math.cos(a) * (R - 0.4); walk(x - w, z - q * (R - 0.4), x + w, z + q * (R - 0.4)); } // (a disc, as boxes)
    if (d.n === "lounge") gaps.push({ a: PI, hw: SPINE.w }); else { const s = Math.sign(z); gaps.push({ a: s < 0 ? PI / 2 : -PI / 2, hw: 1.0 }); }
    const WM = d.n === "lounge" ? "walnut" : own ? "wpanel" : "white", WT = d.n === "bed" ? [0.66, 0.58, 0.5] : d.n === "lounge" ? [0.26, 0.15, 0.09] : undefined; /* (the bedroom's walls a warm beige) */ for (let k = 0; k < NS; k++) { const am = (k + 0.5) / NS * 2 * PI + OFF, door = gaps.find((g) => Math.abs(Math.atan2(Math.sin(am - g.a), Math.cos(am - g.a))) < 0.05), Ai = xz(V(k, R - 0.02)), Bi = xz(V(k + 1, R - 0.02)), Ao = xz(V(k, R + 0.14)), Bo = xz(V(k + 1, R + 0.14)), n = [-Math.cos(am), -Math.sin(am)], Ln = Math.hypot(Bi[0] - Ai[0], Bi[1] - Ai[1]);
      if (door) { const Lo = Math.hypot(Bo[0] - Ao[0], Bo[1] - Ao[1]), f = (Ln / 2 - door.hw) / Ln, fo = (Lo / 2 - door.hw - 0.12) / Lo, Mi = lerp(Ai, Bi, f), Ni = lerp(Ai, Bi, 1 - f), Mo = lerp(Ao, Bo, fo), No = lerp(Ao, Bo, 1 - fo); wallRun(Ai, Mi, Ao, Mo, n, RING, [], WM, WT); wallRun(Ni, Bi, No, Bo, n, RING, [], WM, WT);
        const P = (p, y) => [p[0], y, p[1]]; quad(P(Mi, SPINE.wall), P(Ni, SPINE.wall), P(Ni, RING), P(Mi, RING), [n[0], 0, n[1]]); quad(P(Mo, SPINE.wall + 0.12), P(No, SPINE.wall + 0.12), P(No, RING), P(Mo, RING), [-n[0], 0, -n[1]]); continue; }
      const wide = d.n === "lounge", WW = wide ? Ln - 0.42 : Math.min(2.1, Ln * 0.6), shut = (d.solid || []).includes(k); wallRun(Ai, Bi, Ao, Bo, n, RING, shut ? [] : [wide ? { c: Ln / 2, w: WW, y0: SILL + 0.08, y1: RING - 0.14, ch: 0.12 } : WIN(Ln / 2, WW)], WM, WT);
      if (own) continue; // (the bedroom's furniture too: basebed.js) (the lab's benches and the garden's planters are their own: baselab.js, basegarden.js) // (the lounge: windows filling every wall, for the view: the owner)
      // the counter under the window: a wood top 0.4 deep, its lip, its underside
      const ww = Math.min(Ln - 0.34, WW + 0.3), f = (Ln - ww) / 2 / Ln, A = lerp(Ai, Bi, f), B = lerp(Ai, Bi, 1 - f), In = (p) => [p[0] + n[0] * 0.4, p[1] + n[1] * 0.4], Y = (p, y) => [p[0], y, p[1]];
      quad(Y(A, SILL + 0.05), Y(B, SILL + 0.05), Y(In(B), SILL + 0.05), Y(In(A), SILL + 0.05), [0, 1, 0], "paint", { tint: WOOD }); quad(Y(In(A), SILL - 0.01), Y(In(B), SILL - 0.01), Y(In(B), SILL + 0.05), Y(In(A), SILL + 0.05), [n[0], 0, n[1]], "paint", { tint: WOOD.map((v) => v * 0.7) }, 0.12);
      quad(Y(A, SILL - 0.01), Y(B, SILL - 0.01), Y(In(B), SILL - 0.01), Y(In(A), SILL - 0.01), [0, -1, 0], "paint", { tint: WOOD.map((v) => v * 0.6) }); if (d.n === "lounge") { const g = [In(A), In(B)].map((p) => [p[0] - n[0] * 0.06, SILL - 0.03, p[1] - n[1] * 0.06]); add(tube(g, 0.012, 1, false, 4), "glow", { tint: [0.25, 0.55, 2.4], ghost: true }); bulb((g[0][0] + g[1][0]) / 2, SILL - 0.12, (g[0][2] + g[1][2]) / 2, [0.06, 0.16, 0.9].map((v) => v * 0.08), 0.05); } for (const e of [A, B]) quad(Y(e, SILL - 0.01), Y(In(e), SILL - 0.01), Y(In(e), SILL + 0.05), Y(e, SILL + 0.05), e === A ? [Bi[0] - Ai[0], 0, Bi[1] - Ai[1]].map((v) => -v) : [Bi[0] - Ai[0], 0, Bi[1] - Ai[1]], "paint", { tint: WOOD.map((v) => v * 0.7) }, 0.12); }
    // the corner pillars
    for (let k = 0; k < NS; k++) { const a = k / NS * 2 * PI + OFF; add(box(0.32, RING, 0.16, 0.02, 0.25), WM, { at: V(k, R - 0.1, RING / 2), turn: [0, -(a + PI / 2), 0], ...(WT ? { tint: WT } : {}) }); }
    // the ceiling: flat facets up from the walls' top to the skylight; its seams; the roof outside
    for (let k = 0; k < NS; k++) { quad(V(k, R - 0.02, RING), V(k + 1, R - 0.02, RING), V(k + 1, Ro, top), V(k, Ro, top), [0, -1, 0], ...(d.n === "garden" ? ["paint", { tint: [0.12, 0.24, 0.42] }] : d.n === "bed" ? ["paint", { tint: [0.3, 0.25, 0.2] }] : d.n === "lounge" ? ["paint", { tint: [0.06, 0.055, 0.07] }] : [])); /* (the garden's ceiling deep blue, the bedroom's a warm taupe) */ quad(V(k, R + 0.14, RING), V(k + 1, R + 0.14, RING), V(k + 1, Ro + 0.12, top + 0.14), V(k, Ro + 0.12, top + 0.14), [0, 1, 0]); }
    // the skylight: a short well, its rim, a low faceted pane over it, and a ring of light round its foot
    for (let k = 0; k < NS; k++) { quad(V(k, Ro, top), V(k + 1, Ro, top), V(k + 1, Ro, well), V(k, Ro, well), sub3([x, 0, z], V(k + 0.5, Ro, 0))); quad(V(k, Ro + 0.12, top + 0.14), V(k + 1, Ro + 0.12, top + 0.14), V(k + 1, Ro + 0.12, well), V(k, Ro + 0.12, well), sub3(V(k + 0.5, Ro, 0), [x, 0, z]));
      quad(V(k, Ro, well), V(k + 1, Ro, well), V(k + 1, Ro + 0.12, well), V(k, Ro + 0.12, well), [0, 1, 0], "white", {}, 0.15);
      add(tube([V(k, Ro + 0.02, top - 0.04), V(k + 1, Ro + 0.02, top - 0.04)], 0.03, 1, false, 4), "glow", { tint: d.n === "lounge" ? [0.25, 1.3, 1.1] : d.n === "bed" ? [0.9, 0.6, 0.32] : [1.5, 1.45, 1.35], ghost: true }); }
    glass(flat(Array.from({ length: NS }, (_, k) => [[x, well + 0.45, z], V(k, Ro, well), V(k + 1, Ro, well)]))); d.apex = well;
    for (let k = 0; k < NS; k += 2) { const a = k / NS * 2 * PI + OFF; bulb(x + Math.cos(a) * (Ro + 0.25), top - 0.25, z + Math.sin(a) * (Ro + 0.25), (d.n === "lounge" ? [1, 0.6, 0.3].map((v) => v * 0.03) : d.n === "bed" ? [1, 0.75, 0.45].map((v) => v * 0.035) : [1, 0.95, 0.88].map((v) => v * 0.22)), 0.1); }
    for (let k = 0; k < NS; k++) { const a = (k + 0.5) / NS * 2 * PI + OFF; bulb(x + Math.cos(a) * (R - 0.7), RING - 0.15, z + Math.sin(a) * (R - 0.7), (d.n === "lounge" ? [1, 0.6, 0.3].map((v) => v * 0.012) : d.n === "bed" ? [1, 0.75, 0.45].map((v) => v * 0.012) : [1, 0.92, 0.82].map((v) => v * 0.09)), 0.08); } // (wall washers under the ceiling's edge)
    { const y = well - 0.06, rr = Ro * 0.9; /* (inside the well, so only the room below sees it: 3 m above the roof it lit the outer walls all round too, the roof edges throwing streaks across them; the owner's catch) */ panel([x - rr, y, z - rr], [2 * rr, 0, 0], [0, 0, 2 * rr], d.n === "garden" ? [0.8, 0.75, 0.78] : d.n === "lounge" ? [0.05, 0.05, 0.05] : d.n === "bed" ? [0.1, 0.09, 0.08] : [0.8, 0.75, 0.66]); } } // (daylight down the skylight)
  // the short halls from the spine to the side domes
  for (const d of DOMES.filter((q) => q.n !== "lounge")) { K.room = d.n; const s = Math.sign(d.z), pin = d.z - s * (d.R * cos - 0.02), pout = d.z - s * ((d.R + 0.14) * cos), fl = d.z - s * d.R * cos;
    walk(d.x - DW + 0.05, Math.min(s * SW, pin) - 2.0, d.x + DW - 0.05, Math.max(s * SW, pin) + 2.0);
    if (s < 0) hall("z", d.x, DW, pin, -SW, [{ q: pout }, {}], { f0: fl, f1: -SW }); else hall("z", d.x, DW, SW, pin, [{}, { q: pout }], { f0: SW, f1: fl }); }
  // ---- the rover garage: a plain white box of a building, its floor grey with the bay marked in yellow, a big door at the far end, lights in strips; a bench and
  // tools, spare wheels, a charging post, suit lockers by the door in, a hoist on a beam (the rover itself is base.js's, live)
  const rov = rovSolids(); { const G = GARAGE, { x0, x1, z0, z1, H, dx0, dx1, dh } = G, cx = G.park[0], YEL = [0.8, 0.6, 0.05], BLK = [0.06, 0.06, 0.07], GREY = [0.42, 0.43, 0.45]; K.room = "garage";
    const gb = (a, b, c, d) => { block(a, b, c, d); rov.B.push([a, b, c, d]); }; const { card } = roomKit({ add, block, panel, seats: [] }, { x: 0, z: 0, R: 1 });
    walk(x0 + 0.25, z0 + 0.25, x1 - 0.25, z1 - 0.4); walk(cx - DW + 0.05, SW - 2.0, cx + DW - 0.05, z0 + 2.0);
    hall("z", cx, DW, SW, z0, [{}, { q: z0 - 0.16 }], { f0: SW, f1: z0 });
    quad([x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [0, 1, 0], "hfloor", { tint: [1.5, 1.5, 1.5] }, 0.5); void GREY; // (sealed concrete, photographed)
    for (const [a, b, c, d] of [[cx - 2.6, 13.6, cx - 2.5, 24.2], [cx + 2.5, 13.6, cx + 2.6, 24.2], [cx - 2.6, 13.6, cx + 2.6, 13.7]]) add(box(c - a, 0.006, d - b, 0.002), "paint", { at: [(a + c) / 2, 0.003, (b + d) / 2], tint: YEL }); // (the bay's lines)
    for (let x = dx0, i = 0; x < dx1 - 0.01; x += 0.5, i++) add(box(0.5, 0.006, 0.5, 0.002), "paint", { at: [x + 0.25, 0.003, z1 - 0.45], tint: i % 2 ? BLK : YEL }); // (hazard stripes at the door)
    const wins = (L) => [0.25, 0.5, 0.75].map((t) => ({ c: L * t, w: 1.6, y0: 1.5, y1: 2.5, ch: 0.22 }));
    // the walls: the way in (a door like the domes'), the long sides with windows, the end with the big door
    { const a = cx - DW, b = cx + DW; wallRun([x0, z0], [a, z0], [x0 - 0.16, z0 - 0.16], [a - 0.12, z0 - 0.16], [0, 1], H + 0.02, [], "wpanel"); wallRun([b, z0], [x1, z0], [b + 0.12, z0 - 0.16], [x1 + 0.16, z0 - 0.16], [0, 1], H + 0.02, [], "wpanel");
      quad([a, SH, z0], [b, SH, z0], [b, H, z0], [a, H, z0], [0, 0, 1]); quad([a - 0.12, SH + 0.12, z0 - 0.16], [b + 0.12, SH + 0.12, z0 - 0.16], [b + 0.12, H + 0.02, z0 - 0.16], [a - 0.12, H + 0.02, z0 - 0.16], [0, 0, -1]); }
    wallRun([x0, z1], [x0, z0], [x0 - 0.16, z1 + 0.16], [x0 - 0.16, z0 - 0.16], [1, 0], H + 0.02, wins(z1 - z0), "wpanel"); wallRun([x1, z0], [x1, z1], [x1 + 0.16, z0 - 0.16], [x1 + 0.16, z1 + 0.16], [-1, 0], H + 0.02, wins(z1 - z0), "wpanel");
    wallRun([dx0, z1], [x0, z1], [dx0, z1 + 0.16], [x0 - 0.16, z1 + 0.16], [0, -1], H + 0.02, [], "wpanel"); wallRun([x1, z1], [dx1, z1], [x1 + 0.16, z1 + 0.16], [dx1, z1 + 0.16], [0, -1], H + 0.02, [], "wpanel");
    quad([dx0, dh, z1], [dx1, dh, z1], [dx1, H, z1], [dx0, H, z1], [0, 0, -1]); quad([dx0, dh, z1 + 0.16], [dx1, dh, z1 + 0.16], [dx1, H + 0.02, z1 + 0.16], [dx0, H + 0.02, z1 + 0.16], [0, 0, 1]);
    quad([dx0, dh, z1], [dx1, dh, z1], [dx1, dh, z1 + 0.16], [dx0, dh, z1 + 0.16], [0, -1, 0], "white", {}, 0.12); for (const [x, s] of [[dx0, 1], [dx1, -1]]) { quad([x, -0.25, z1], [x, -0.25, z1 + 0.16], [x, dh, z1 + 0.16], [x, dh, z1], [s, 0, 0], "white", {}, 0.12); for (let y = 0, i = 0; y < dh - 0.01; y += 0.4, i++) add(box(0.02, 0.4, 0.14, 0.002), "paint", { at: [x + s * 0.012, y + 0.2, z1 - 0.07], tint: i % 2 ? BLK : YEL }); }
    // the ceiling, its light strips, the roof over it all; corner posts outside
    quad([x0, H, z0], [x1, H, z0], [x1, H, z1], [x0, H, z1], [0, -1, 0], "white", {}, 0.5); add(box(x1 - x0 + 0.5, 0.18, z1 - z0 + 0.5, 0.02, 0.5), "white", { at: [(x0 + x1) / 2, H + 0.11, (z0 + z1) / 2] });
    for (const x of [cx - 4, cx, cx + 4]) { add(box(0.18, 0.03, z1 - z0 - 2, 0.01, 0.4), "glow", { at: [x, H - 0.015, (z0 + z1) / 2], tint: [1.4, 1.38, 1.32], ghost: true }); for (let z = z0 + 2.5; z < z1 - 1; z += 3.5) bulb(x, H - 0.3, z, [1, 0.97, 0.92].map((v) => v * 0.22), 0.15); }
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) add(box(0.34, H + 0.45, 0.34, 0.02, 0.3), "white", { at: [x + Math.sign(x - cx) * 0.08, (H + 0.2) / 2 - 0.25 + 0.02, z + Math.sign(z - (z0 + z1) / 2) * 0.08] });
    /* (a light over the garage's solid roof lit only its outer walls, in streaks: removed) */
    // spare wheels on a rack, the same as the rover's
    { const rz = 22.6; add(box(0.06, 1.5, 2.6, 0.01), "paint", { at: [x0 + 0.15, 0.75, rz], tint: [0.3, 0.31, 0.33] }); add(box(0.06, 1.5, 2.6, 0.01), "paint", { at: [x0 + 0.75, 0.75, rz], tint: [0.3, 0.31, 0.33] }); for (const y of [0.3, 1.0]) add(box(0.66, 0.04, 2.6, 0.01), "paint", { at: [x0 + 0.45, y, rz], tint: [0.3, 0.31, 0.33] });
      for (const y of [0.66, 1.36]) for (let k = 0; k < 3; k++) { add(turned([[0, -0.14], [0.34, -0.14], [0.34, 0.14], [0, 0.14]], 20).rotateZ(PI / 2).translate(x0 + 0.45, y, rz - 0.8 + k * 0.8), "metal", { tint: [0.33, 0.34, 0.37] }); add(turned([[0, -0.15], [0.15, -0.15], [0.15, 0.15], [0, 0.15]], 10).rotateZ(PI / 2).translate(x0 + 0.45, y, rz - 0.8 + k * 0.8), "metal", { tint: [0.85, 0.63, 0.15] }); } gb(x0, 21.2, x0 + 0.95, 24); }
    // the charging post on the east side of the bay, its cable coiled on a hook; battery packs; shelves of crates
    { const px = cx + 3.3, pz = 17.2; add(box(0.35, 1.5, 0.35, 0.02, 0.3), "white", { at: [px, 0.75, pz] }); add(box(0.01, 0.17, 0.3, 0.003), "paint", { at: [px - 0.176, 1.25, pz], tint: [0.05, 0.05, 0.06] }); card("panels", "gChg", [px - 0.183, 1.25, pz], [0, 0, 1], [0, 1, 0], 0.26, 0.13); add(tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 2 * PI; return [px - 0.2, 0.9 + Math.sin(a) * 0.18, pz + 0.05 + Math.cos(a) * 0.18]; }), 0.02, 40, true, 6), "paint", { tint: BLK }); add(tube([[px - 0.18, 0.75, pz + 0.2], [px - 0.26, 0.42, pz + 0.32], [px - 0.38, 0.14, pz + 0.45], [px - 0.5, 0.035, pz + 0.55], [px - 0.75, 0.024, pz + 0.68], [px - 1.0, 0.024, pz + 0.8], [px - 1.25, 0.024, pz + 0.9]], 0.02, 30, false, 6) /* (lying on the floor: a three-point curve dipped under it, the owner) */, "paint", { tint: BLK }); add(box(0.12, 0.06, 0.08, 0.01), "paint", { at: [px - 1.3, 0.03, pz + 0.92], turn: [0, -0.38, 0], tint: [0.15, 0.15, 0.17] }); gb(px - 0.3, pz - 0.3, px + 0.3, pz + 0.3);
      }
    // suit lockers beside the way in; a fire extinguisher
    { for (let k = 0; k < 3; k++) { const lx = cx - 2.0 - k * 0.62; add(box(0.6, 1.95, 0.5, 0.01, 0.2), "white", { at: [lx, 0.975, z0 + 0.27] }); add(box(0.56, 1.88, 0.01, 0.003), "paint", { at: [lx, 0.98, z0 + 0.525], tint: [0.88, 0.88, 0.87] }); add(box(0.02, 0.18, 0.02, 0.003), "metal", { at: [lx + 0.2, 1.05, z0 + 0.54], tint: [0.4, 0.4, 0.42] }); for (let j = 0; j < 4; j++) add(box(0.3, 0.012, 0.005, 0.001), "paint", { at: [lx, 1.6 + j * 0.04, z0 + 0.53], tint: [0.4, 0.4, 0.42] }); add(box(0.56, 0.06, 0.01, 0.002), "paint", { at: [lx, 1.85, z0 + 0.53], tint: [0.85, 0.35, 0.05] }); } gb(cx - 3.6, z0, cx - 1.65, z0 + 0.6);
      add(turned([[0, 0], [0.08, 0], [0.08, 0.45], [0.04, 0.52], [0, 0.52]], 14), "paint", { at: [cx + 3.4, 0.6, z0 + 0.15], tint: [0.75, 0.06, 0.04] }); add(box(0.22, 0.04, 0.1, 0.005), "metal", { at: [cx + 3.4, 0.58, z0 + 0.12], tint: [0.4, 0.4, 0.42] }); }
    buildGarage({ add, block, bulb, panel, gb, G }); // (the rest of its furniture: basegarage.js)
    // a beam across the bay with a hoist hanging from it
    { const y = H - 0.45; add(box(x1 - x0, 0.3, 0.16, 0.01, 0.3), "paint", { at: [(x0 + x1) / 2, y, 21.2], tint: YEL }); add(box(0.4, 0.3, 0.3, 0.02, 0.2), "paint", { at: [cx - 1.5, y - 0.3, 21.2], tint: [0.3, 0.31, 0.33] }); add(tube([[cx - 1.5, y - 0.45, 21.2], [cx - 1.5, 2.6, 21.2]], 0.012, 1, false, 4), "metal", { tint: [0.5, 0.5, 0.52] }); add(turned([[0.0, 0], [0.06, 0.02], [0.08, 0.12], [0.05, 0.2], [0, 0.2]], 10), "metal", { at: [cx - 1.5, 2.45, 21.2], tint: [0.8, 0.6, 0.1] }); } }
  // ---- the lab: its own file (baselab.js), a working geochemistry lab
  K.room = "lab"; buildLab({ add, block, bulb, panel, seats, d: DOMES[0] });
  // ---- the garden: its own file (basegarden.js), a bright hydroponics bay
  K.room = "garden"; K.fish = []; /* (the two tanks' fish: basefish.js moves them) */ buildGarden({ add, block, bulb, panel, seats, fish: K.fish, d: DOMES[1] });
  // ---- the bedroom: its own file (basebed.js), a captain's quarters
  K.room = "bed"; buildBed({ add, block, bulb, panel, seats, fish: K.fish, d: DOMES[2] });
  // ---- the lounge: its own file (baselounge.js), a retro-future cocktail lounge; the machine stays here
  { K.room = "lounge";
    // the machine
    { const i0 = K.parts.length, l0 = K.lights.length, sc = cabinet(K, CAB.x, 0, CAB.z, 0), M = new THREE.Matrix4().makeTranslation(CAB.x, 0, CAB.z).multiply(new THREE.Matrix4().makeRotationY(CAB.yaw)).multiply(new THREE.Matrix4().makeTranslation(-CAB.x, 0, -CAB.z)), V = new THREE.Vector3();
      for (const p of K.parts.slice(i0)) p.g.applyMatrix4(M); const pt = (a) => V.set(...a).applyMatrix4(M).toArray(), dir = (a) => V.set(...a).transformDirection(M).multiplyScalar(Math.hypot(...a)).toArray();
      for (const L of K.lights.slice(l0)) { if (L.at) L.at = pt(L.at); else { L.o = pt(L.o); L.u = dir(L.u); L.v = dir(L.v); } } sc.at = pt(sc.at); sc.yaw = CAB.yaw; K.screen = sc; block(CAB.x - 0.42, CAB.z - 0.2, CAB.x + 0.42, CAB.z + 0.95); }
  }
  { const bc = buildLounge({ add, block, bulb, panel, seats, d: DOMES[3], RING }); K.screen2 = bc.screen; K.barSeat = bc.seat; } // (the bar-top machine: base.js)
  return { ...K, cab: CAB, seats, rov, start: [AIR.x0 + 1.2, 0] };
}
