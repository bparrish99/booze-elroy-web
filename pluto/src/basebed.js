// The base's bedroom, a captain's quarters (the owner, 2026-12-10: "think Picard's quarters on the Enterprise. Sleek furniture, some personal artifacts,
// relatively dimly / cozily lit, a desk for late-night tasks, a screen or two for entertainment. Perhaps a fishtank"). Warm and low-lit: walnut, leather,
// a dark carpet, light from lamps, coves and the things on show rather than the ceiling. Around the room from the door (bay 2), counterclockwise as seen from above:
// a spacesuit on its stand (3), the fish tank set into the wall (4), the entertainment wall (5), lit niches of keepsakes (6), the wardrobe (7), the bed (8),
// a window seat (9), credenzas under the Pluto windows (10, 0) with the sofa between them (11), the desk under its window (1). Deterministic: no Math.random.
import * as THREE from "three";
import { box, turned, tube, ball } from "./shapes.js";
import { roomKit } from "./baselab.js";
import { plantKit } from "./plants.js";
const PI = Math.PI;
const WAL = [0.42, 0.25, 0.14], WALD = [0.26, 0.15, 0.08], BRASS = [0.85, 0.6, 0.28], DARK = [0.03, 0.028, 0.026], LEA = [0.5, 0.26, 0.14], LEA2 = [0.32, 0.17, 0.1];
const LINEN = [0.8, 0.77, 0.72], DUV = [0.16, 0.2, 0.3], OCHRE = [0.6, 0.38, 0.12], WARM = [1, 0.78, 0.5];
export function buildBed({ add, block, bulb, panel, seats, fish, d }) {
  const T = roomKit({ add, block, panel, seats }, d), { x, z, bay, bx, foot, card, face, screen, chair, mug, book } = T;
  const P = plantKit(add, 41), { R, mesh, leaf, tuft, stemmed } = P;
  const wood = (B, w, h, dp, a, b, y, t = WAL, o) => bx(B, w, h, dp, a, b, y, "walnut", t, o);
  const glowBar = (B, w, a, b, y, t, dp = 0.02) => add(box(w, 0.012, dp, 0.003, 0.3), "glow", { at: B.at(a, b, y), turn: B.turn, tint: t, ghost: true });
  // a frame standing anywhere: its front (local +z) toward yaw; at(a, b, y) a to its right... (as a side of the room: bx / face take it)
  const frame = (cx, cz, yaw) => { const f = [Math.cos(yaw), Math.sin(yaw)], l = [Math.sin(yaw), -Math.cos(yaw)]; return { am: yaw + PI, at: (a, b, y) => [cx + l[0] * a + f[0] * b, y, cz + l[1] * a + f[1] * b], turn: [0, PI / 2 - yaw, 0], t: [l[0], 0, l[1]], n: [f[0], 0, f[1]] }; };
  const tilted = (B, g, m, a, b, y, tilt, tint) => add(g, m, { at: B.at(a, b, y), turn: [tilt, B.turn[1], 0], tint });
  const pot = (px, pz, r, h, t = [0.08, 0.075, 0.07]) => { add(turned([[0, 0], [r * 0.8, 0], [r, h], [r * 0.94, h], [r * 0.9, h * 0.9], [0, h * 0.9]], 28), "paint", { at: [px, 0, pz], tint: t }); add(turned([[0, 0], [r * 0.9, 0]].reverse(), 24), "soil", { at: [px, h * 0.88, pz], tint: [1, 1, 1] }); block(px - r, pz - r, px + r, pz + r); };

  // ======== the bed (8), opposite the door: a floating walnut platform, a leather headboard across the wall, a painting of a ship at sea over it ========
  { const B = bay(8);
    wood(B, 2.3, 1.15, 0.05, 0, 0.025, 0.95); for (const a of [-0.6, -0.2, 0.2, 0.6]) bx(B, 0.38, 0.85, 0.06, a, 0.08, 0.95, "leather", LEA2, { r: 0.025, st: 0.1 });
    glowBar(B, 2.2, 0, 0.03, 1.532, WARM.map((v) => v * 0.7)); bulb(...B.at(0, 0.15, 1.75), WARM.map((v) => v * 0.03), 0.15);
    wood(B, 1.12, 0.74, 0.04, 0, 0.02, 2.25, WALD); face(B, "labels", "sea", 0, 0.042, 2.25, 1.0, 0.62); bx(B, 0.5, 0.025, 0.04, 0, 0.12, 2.68, "metal", BRASS); glowBar(B, 0.44, 0, 0.13, 2.664, WARM.map((v) => v * 1.2), 0.012); bulb(...B.at(0, 0.3, 2.55), WARM.map((v) => v * 0.012), 0.06);
    bx(B, 1.4, 0.1, 1.8, 0, 1.13, 0.05, "paint", DARK); wood(B, 1.66, 0.2, 2.1, 0, 1.13, 0.2); for (const q of [-1, 1]) glowBar(B, 0.012, q * 0.7, 1.13, 0.012, WARM.map((v) => v * 0.5), 1.76); glowBar(B, 1.38, 0, 2.03, 0.012, WARM.map((v) => v * 0.5)); bulb(...B.at(0, 2.3, 0.06), WARM.map((v) => v * 0.01), 0.1);
    bx(B, 1.58, 0.22, 2.0, 0, 1.12, 0.41, "cloth", LINEN, { r: 0.05, st: 0.12 });
    bx(B, 1.64, 0.06, 1.46, 0, 1.43, 0.55, "cloth", DUV, { r: 0.03 }); for (const q of [-1, 1]) bx(B, 0.03, 0.22, 1.46, q * 0.815, 1.43, 0.45, "cloth", DUV.map((v) => v * 0.9), { r: 0.012 }); bx(B, 1.64, 0.22, 0.03, 0, 2.165, 0.45, "cloth", DUV.map((v) => v * 0.9), { r: 0.012 });
    bx(B, 1.62, 0.05, 0.14, 0, 0.75, 0.575, "cloth", LINEN.map((v) => v * 1.05), { r: 0.03 });
    for (const q of [-1, 1]) { bx(B, 0.68, 0.13, 0.4, q * 0.38, 0.48, 0.58, "cloth", LINEN.map((v) => v * 1.08), { r: 0.06, st: 0.1 }); tilted(B, box(0.46, 0.38, 0.11, 0.05, 0.1, 2), "cloth", q * 0.36, 0.22, 0.77, -0.28, q < 0 ? OCHRE : [0.25, 0.32, 0.36]); }
    bx(B, 1.7, 0.03, 0.42, 0, 1.86, 0.598, "cloth", OCHRE.map((v) => v * 0.9), { r: 0.012 }); for (const q of [-1, 1]) bx(B, 0.02, 0.16, 0.42, q * 0.855, 1.86, 0.52, "cloth", OCHRE.map((v) => v * 0.85), { r: 0.008 });
    foot(B, -0.84, 0.84, 0, 2.2);
    // nightstands floating either side: a globe lamp each; a clock, a book and reading glasses on the left, a glass of water on the right
    for (const q of [-1, 1]) { const a = q * 1.0; wood(B, 0.36, 0.2, 0.4, a, 0.2, 0.5); bx(B, 0.3, 0.006, 0.004, a, 0.401, 0.5, "paint", DARK); bx(B, 0.1, 0.012, 0.016, a, 0.41, 0.5, "metal", BRASS);
      add(turned([[0, 0], [0.06, 0], [0.06, 0.012], [0.012, 0.03], [0.012, 0.16], [0, 0.16]], 18), "metal", { at: B.at(a, 0.28, 0.6), tint: BRASS }); add(ball(0.075, 16, 12), "glow", { at: B.at(a, 0.28, 0.83), tint: [1.6, 1.15, 0.7], ghost: true }); bulb(...B.at(a, 0.34, 0.86), WARM.map((v) => v * 0.045), 0.1); foot(B, a - 0.18, a + 0.18, 0, 0.42); }
    { const a = -1.0; bx(B, 0.1, 0.05, 0.05, a + 0.08, 0.1, 0.625, "paint", DARK); face(B, "panels", "bclock", a + 0.08, 0.126, 0.625, 0.085, 0.042); book(B, a - 0.06, 0.16, 0.61, 0.13, 0.19, [0.35, 0.12, 0.1], 0.3);
      for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.018, 0.0018, 5, 20), "metal", { at: B.at(a - 0.05 + s * 0.022, 0.16, 0.623), turn: [PI / 2, B.turn[1] + 0.3, 0], tint: [0.15, 0.13, 0.12] }); }
    { const a = 1.0; add(turned([[0, 0], [0.03, 0], [0.034, 0.11], [0.031, 0.11], [0.027, 0.004], [0, 0.004]], 18), "glass", { at: B.at(a + 0.08, 0.12, 0.6), ghost: true }); add(turned([[0, 0], [0.026, 0], [0.029, 0.08], [0, 0.08]], 16), "paint", { at: B.at(a + 0.08, 0.12, 0.605), tint: [0.4, 0.45, 0.5], ghost: true }); }
    // slippers by the left side
    for (const s of [-1, 1]) add(box(0.1, 0.05, 0.25, 0.03, 0.1, 2), "cloth", { at: B.at(-1.0 + s * 0.06, 0.95, 0.025), turn: [0, B.turn[1] + 0.15, 0], tint: [0.3, 0.22, 0.16] });
    seats.push([...(() => { const p = B.at(0, 0.5, 0); return [p[0], p[2]]; })(), Math.atan2(z - B.at(0, 0.5, 0)[2], x + 5 - B.at(0, 0.5, 0)[0]), 0.72, 0.38, "lie"]); }

  // ======== the wardrobe (7): walnut wall to wall, three doors, slim brass pulls ========
  { const B = bay(7); wood(B, 2.3, 2.5, 0.6, 0, 0.3, 1.27); bx(B, 2.24, 0.05, 0.56, 0, 0.29, 0.02, "paint", DARK); for (const a of [-0.383, 0.383]) bx(B, 0.006, 2.44, 0.006, a, 0.601, 1.27, "paint", DARK); bx(B, 2.26, 0.006, 0.006, 0, 0.601, 2.18, "paint", DARK);
    for (const a of [-0.43, -0.335, 0.43]) bx(B, 0.018, 0.55, 0.03, a, 0.62, 1.15, "metal", BRASS); foot(B, -1.16, 1.16, 0, 0.64); }

  // ======== the keepsakes (6): a walnut cabinet, over it nine lit niches: a ship model, an armillary sphere, a stone figure, old books, a flute in its case,
  // an amphora, a framed photograph, an ammonite, a meteorite ========
  { const B = bay(6), D = 0.34, Y = [0.75, 1.37, 1.97, 2.57], Yb = [0.75, 1.41, 2.01], A = [-0.76, 0, 0.76];
    wood(B, 2.3, 0.75, 0.42, 0, 0.21, 0.375); for (const a of [-0.383, 0.383]) bx(B, 0.006, 0.7, 0.006, a, 0.421, 0.38, "paint", DARK); for (const a of A) bx(B, 0.12, 0.014, 0.02, a, 0.43, 0.68, "metal", BRASS);
    bx(B, 2.26, Y[3] - Y[0] + 0.04, 0.02, 0, 0.01, (Y[0] + Y[3]) / 2 + 0.02, "paint", [0.55, 0.48, 0.4]); for (const y of Y.slice(1)) wood(B, 2.3, 0.04, D, 0, D / 2, y + 0.02); for (const q of [-1, 1]) wood(B, 0.04, Y[3] - Y[0] + 0.04, D, q * 1.13, D / 2, (Y[0] + Y[3]) / 2 + 0.02); for (const a of [-0.38, 0.38]) wood(B, 0.03, Y[3] - Y[0], D, a, D / 2, (Y[0] + Y[3]) / 2);
    for (let r = 0; r < 3; r++) for (const a of A) { glowBar(B, 0.6, a, D - 0.05, Y[r + 1] - 0.006, WARM.map((v) => v * 0.55), 0.012); bulb(...B.at(a, D - 0.08, Y[r + 1] - 0.08), WARM.map((v) => v * 0.008), 0.06); }
    foot(B, -1.16, 1.16, 0, 0.44);
    // row 1: the ship model, on two brass posts
    { const a = 0, y = Yb[0], b = 0.17, F = frame(...(() => { const p = B.at(a, b, 0); return [p[0], p[2]]; })(), B.am + PI), HULL = [0.22, 0.12, 0.06];
      wood(F, 0.4, 0.03, 0.1, 0, 0, y + 0.015, WALD); for (const s of [-0.1, 0.1]) bx(F, 0.008, 0.06, 0.008, s, 0, y + 0.06, "metal", BRASS);
      bx(F, 0.5, 0.04, 0.11, 0, 0, y + 0.115, "paint", HULL, { r: 0.012 }); bx(F, 0.42, 0.035, 0.08, -0.01, 0, y + 0.085, "paint", HULL.map((v) => v * 0.8), { r: 0.012 }); bx(F, 0.3, 0.02, 0.04, -0.02, 0, y + 0.06, "paint", DARK); bx(F, 0.5, 0.008, 0.112, 0, 0, y + 0.13, "paint", [0.5, 0.36, 0.18]); bx(F, 0.08, 0.04, 0.1, -0.22, 0, y + 0.15, "paint", HULL, { r: 0.008 });
      add(tube([F.at(0.24, 0, y + 0.12), F.at(0.36, 0, y + 0.17)], 0.003, 1, false, 4), "paint", { tint: HULL });
      for (const [s, h] of [[-0.14, 0.3], [0.0, 0.36], [0.13, 0.3]]) { add(tube([F.at(s, 0, y + 0.13), F.at(s, 0, y + 0.13 + h)], 0.0035, 1, false, 4), "paint", { tint: HULL }); for (let k = 0; k < 3; k++) { const w = 0.13 - k * 0.025, sh = 0.075 - k * 0.012, sy = y + 0.17 + k * 0.088 + sh / 2; tilted(F, box(w, sh, 0.003, 0.001, 0.1), "cloth", s, 0.006, sy, 0.08, [0.85, 0.8, 0.68]); add(tube([F.at(s - w / 2 - 0.01, 0, sy + sh / 2 + 0.004), F.at(s + w / 2 + 0.01, 0, sy + sh / 2 + 0.004)], 0.0018, 1, false, 4), "paint", { tint: HULL }); } }
      add(tube([F.at(0.36, 0, y + 0.17), F.at(0.13, 0, y + 0.43), F.at(0, 0, y + 0.49), F.at(-0.14, 0, y + 0.43), F.at(-0.24, 0, y + 0.15)], 0.0008, 12, false, 3), "paint", { tint: [0.3, 0.25, 0.2], ghost: true }); }
    // the armillary sphere: brass rings on a turned stand
    { const p = B.at(A[0], 0.17, Yb[0]); add(turned([[0, 0], [0.06, 0], [0.06, 0.015], [0.012, 0.03], [0.008, 0.16], [0, 0.16]], 20), "metal", { at: p, tint: BRASS }); const c = [p[0], p[1] + 0.27, p[2]];
      for (const [rx, ry] of [[PI / 2, 0], [0, 0], [0, PI / 2], [PI / 2 - 0.41, 0.6], [1.1, 1.9]]) add(new THREE.TorusGeometry(0.1, 0.0035, 6, 40), "metal", { at: c, turn: [rx, ry + B.turn[1], 0], tint: BRASS }); add(ball(0.025, 12, 8), "paint", { at: c, tint: [0.2, 0.35, 0.5] }); add(tube([[c[0], c[1] - 0.12, c[2]], [c[0], c[1] + 0.12, c[2]]], 0.002, 1, false, 4), "metal", { tint: BRASS }); }
    // a stone figure on a plinth
    { const p = B.at(A[2], 0.17, Yb[0]); add(box(0.12, 0.06, 0.12, 0.004, 0.1), "paint", { at: [p[0], p[1] + 0.03, p[2]], turn: B.turn, tint: [0.12, 0.11, 0.1] }); add(turned([[0, 0], [0.035, 0], [0.042, 0.06], [0.03, 0.14], [0.038, 0.2], [0.026, 0.27], [0.016, 0.3], [0.028, 0.33], [0.026, 0.37], [0, 0.38]], 20), "paint", { at: [p[0], p[1] + 0.06, p[2]], size: [1, 1, 0.75], tint: [0.5, 0.46, 0.4] }); }
    // row 2: old books (leather spines), the flute in its open case, an amphora
    { const a = A[0], y = Yb[1]; for (let i = 0; i < 9; i++) { const w = 0.05 + (i % 3) * 0.008, h = 0.22 + ((i * 7) % 5) * 0.012; bx(B, w, h, 0.2, a - 0.27 + i * 0.062, 0.13, y + h / 2, "paint", [[0.3, 0.1, 0.08], [0.12, 0.2, 0.14], [0.35, 0.2, 0.1], [0.12, 0.12, 0.22]][i % 4]); }
      tilted(B, box(0.055, 0.22, 0.2, 0.004, 0.1), "paint", a + 0.29, 0.13, y + 0.105, 0, [0.4, 0.22, 0.1]); face(B, "labels", "spines", a - 0.02, 0.2305, y + 0.13, 0.56, 0.2); }
    { const a = A[1], y = Yb[1], F = frame(...(() => { const p = B.at(a, 0.17, 0); return [p[0], p[2]]; })(), B.am + PI); wood(F, 0.5, 0.05, 0.16, 0, 0, y + 0.025, WALD); bx(F, 0.46, 0.012, 0.13, 0, 0, y + 0.05, "cloth", [0.4, 0.05, 0.07]); tilted(F, box(0.5, 0.025, 0.13, 0.006, 0.1), "walnut", 0, -0.135, y + 0.06, 0.35, WALD); tilted(F, box(0.46, 0.005, 0.11, 0.002, 0.1), "cloth", 0, -0.13, y + 0.074, 0.35, [0.4, 0.05, 0.07]);
      add(tube([F.at(-0.2, 0.01, y + 0.065), F.at(0.2, 0.01, y + 0.065)], 0.009, 1, false, 10), "metal", { tint: [0.9, 0.9, 0.92] }); add(turned([[0, 0], [0.014, 0], [0.014, 0.04], [0, 0.04]], 12).rotateZ(PI / 2), "metal", { at: F.at(-0.19, 0.01, y + 0.065), turn: F.turn, tint: [0.4, 0.3, 0.2] }); for (let i = 0; i < 6; i++) add(ball(0.0035, 6, 4), "paint", { at: F.at(-0.08 + i * 0.045, 0.01, y + 0.074), tint: DARK }); }
    { const p = B.at(A[2], 0.16, Yb[1]); add(turned([[0, 0], [0.03, 0], [0.026, 0.02], [0.07, 0.1], [0.08, 0.17], [0.06, 0.25], [0.025, 0.3], [0.022, 0.36], [0.032, 0.37], [0, 0.37]], 24), "paint", { at: p, tint: [0.55, 0.26, 0.12] }); add(turned([[0.0805, 0.15], [0.0805, 0.19]], 24), "paint", { at: p, tint: [0.06, 0.04, 0.03] }); for (const s of [-1, 1]) add(tube([B.at(A[2] + s * 0.024, 0.16, Yb[1] + 0.34), B.at(A[2] + s * 0.06, 0.16, Yb[1] + 0.31), B.at(A[2] + s * 0.05, 0.16, Yb[1] + 0.25)], 0.006, 8, false, 5), "paint", { tint: [0.55, 0.26, 0.12] }); }
    // row 3: a framed photograph, an ammonite on a stand, a meteorite
    { const a = A[0], y = Yb[2]; tilted(B, box(0.28, 0.34, 0.02, 0.004, 0.1), "walnut", a, 0.12, y + 0.17, -0.12, WALD); card("labels", "vine", B.at(a, 0.132, y + 0.174), B.t, [-Math.sin(0.12) * B.n[0], Math.cos(0.12), -Math.sin(0.12) * B.n[2]], 0.24, 0.3); }
    { const a = A[1], y = Yb[2], F = frame(...(() => { const p = B.at(a, 0.16, 0); return [p[0], p[2]]; })(), B.am + PI); wood(F, 0.14, 0.03, 0.1, 0, 0, y + 0.015, WALD); bx(F, 0.01, 0.06, 0.01, 0, -0.01, y + 0.06, "metal", BRASS);
      for (let i = 0; i < 60; i++) { const t = i / 60 * 3.3 * PI, r = 0.11 * Math.exp(-0.2 * t), q = 0.0035 + 0.022 * Math.exp(-0.2 * t) * 0.9; add(ball(q, 8, 6), "paint", { at: F.at(r * Math.cos(t), 0, y + 0.2 + r * Math.sin(t)), size: [1, 1, 0.75], tint: [0.58 - i * 0.003, 0.48 - i * 0.002, 0.36] }); } }
    { const p = B.at(A[2], 0.16, Yb[2]); add(turned([[0, 0], [0.05, 0], [0.05, 0.02], [0.006, 0.03], [0.006, 0.08], [0, 0.08]], 16), "metal", { at: p, tint: BRASS }); add(ball(0.07, 9, 7), "metal", { at: [p[0], p[1] + 0.14, p[2]], size: [1.25, 0.85, 1], turn: [0.3, 0.7, 0.2], tint: [0.18, 0.16, 0.14] }); } }

  // ======== the entertainment wall (5): a walnut wall, a big screen, a floating console with a soundbar and a few things ========
  { const B = bay(5); wood(B, 2.32, 3.0, 0.04, 0, 0.02, 1.5); bx(B, 2.14, 1.24, 0.04, 0, 0.06, 1.62, "paint", DARK, { r: 0.008 }); screen(B, "tv", 0, 0.0815, 1.62, 2.06, 1.16, 0.5);
    wood(B, 2.0, 0.34, 0.42, 0, 0.25, 0.44); for (const a of [-0.333, 0.333]) bx(B, 0.006, 0.3, 0.006, a, 0.461, 0.44, "paint", DARK); glowBar(B, 1.9, 0, 0.3, 0.262, WARM.map((v) => v * 0.45), 0.3); bulb(...B.at(0, 0.5, 0.15), WARM.map((v) => v * 0.008), 0.08);
    bx(B, 1.0, 0.07, 0.09, 0, 0.12, 0.65, "cloth", [0.05, 0.05, 0.055], { r: 0.02 }); foot(B, -1.0, 1.0, 0, 0.48);
    { const p = B.at(-0.75, 0.25, 0.61); add(turned([[0, 0], [0.05, 0], [0.05, 0.02], [0, 0.02]], 16), "paint", { at: p, tint: [0.1, 0.1, 0.1] }); add(tube([[p[0], p[1] + 0.02, p[2]], [p[0] + 0.02, p[1] + 0.12, p[2]], [p[0] - 0.02, p[1] + 0.22, p[2] + 0.01], [p[0] + 0.03, p[1] + 0.32, p[2]]], 0.018, 20, false, 8), "metal", { tint: [0.35, 0.24, 0.12] }); }
    for (let i = 0; i < 3; i++) book(B, 0.72, 0.26, 0.62 + i * 0.019, 0.2 - i * 0.02, 0.26 - i * 0.02, [[0.15, 0.17, 0.2], [0.4, 0.3, 0.2], [0.5, 0.48, 0.45]][i], i * 0.1); }

  // ======== the fish tank (4): set into a walnut wall over its cabinet, lit from above; a lionfish, small yellow and blue fish, rocks, sand, plants ========
  { const B = bay(4), y0 = 0.88, y1 = 1.62, b0 = 0.06, b1 = 0.48, aw = 1.0;
    wood(B, 2.32, 0.86, 0.52, 0, 0.26, 0.43); for (const a of [-0.383, 0.383]) bx(B, 0.006, 0.8, 0.006, a, 0.521, 0.43, "paint", DARK); wood(B, 2.32, 0.18, 0.54, 0, 0.27, y1 + 0.09); wood(B, 2.32, 1.2, 0.04, 0, 0.02, 2.4);
    for (const q of [-1, 1]) wood(B, 0.14, y1 - y0, 0.52, q * (aw + 0.08), 0.26, (y0 + y1) / 2); bx(B, 2 * aw, 0.024, 0.5, 0, 0.26, y0 - 0.01, "paint", DARK);
    add(box(2 * aw, y1 - y0, 0.01, 0.002, 0.3), "glow", { at: B.at(0, b0, (y0 + y1) / 2), turn: B.turn, tint: [0.01, 0.05, 0.1], ghost: true });
    bx(B, 2 * aw, 0.07, b1 - b0, 0, (b0 + b1) / 2, y0 + 0.035, "paint", [0.62, 0.55, 0.42]); add(box(2 * aw, 0.012, 0.08, 0.004, 0.3), "glow", { at: B.at(0, (b0 + b1) / 2, y1 - 0.01), turn: B.turn, tint: [0.7, 0.95, 1.2], ghost: true }); bulb(...B.at(0, 0.3, y1 - 0.08), [0.03, 0.12, 0.22].map((v) => v * 0.25), 0.15);
    for (const y of [y0 + 0.005, y1 - 0.005]) bx(B, 2 * aw, 0.012, 0.014, 0, b1 + 0.01, y, "paint", DARK);
    foot(B, -1.16, 1.16, 0, 0.56);
    const M = mesh(), tOf = Math.atan2(B.t[2], B.t[0]), o0 = B.at(0, 0, 0), o1 = B.at(0, 1, 0), tank = { x: o0[0], z: o0[2], near: 13, o: [o0[0], o0[2]], t: [B.t[0], B.t[2]], n: [o1[0] - o0[0], o1[2] - o0[2]], a: [-aw + 0.01, aw - 0.01], b: [b0 + 0.02, b1 - 0.01], y: [y0 + 0.16, y1 - 0.08], fish: [] }; fish.push(tank);
    for (const [a, b, s, t] of [[-0.7, 0.2, 0.09, [0.3, 0.28, 0.26]], [-0.55, 0.32, 0.06, [0.42, 0.38, 0.33]], [0.5, 0.18, 0.12, [0.25, 0.24, 0.23]], [0.72, 0.3, 0.07, [0.4, 0.36, 0.3]], [0.1, 0.2, 0.05, [0.35, 0.32, 0.28]]]) M.put(ball(s, 10, 7), B.at(a, b, y0 + 0.07), t, [1.3, 0.9, 1]);
    for (const [a, b, h] of [[-0.85, 0.15, 0.5], [-0.62, 0.25, 0.35], [0.38, 0.14, 0.55], [0.62, 0.2, 0.4], [0.88, 0.3, 0.3], [-0.2, 0.13, 0.3]]) tuft(M, B.at(a, b, y0 + 0.07), 9, h, [0.12, 0.4, 0.12], { elev: 1.45, droop: 0.25, wid: 0.01, spread: 0.04 });
    // the lionfish: striped body, a fan of striped spines, broad pectoral fins
    { const M = mesh(), c = B.at(-0.1, 0.27, 1.25), yaw = tOf + 0.25, K = 1.25, /* (it was 1.6: too long to turn round in there) */ f = [Math.cos(yaw), 0, Math.sin(yaw)], s = [-f[2], 0, f[0]], at = (u, v, w) => c.map((q, i) => q + f[i] * u + s[i] * w + (i === 1 ? v : 0) * 0 + (f[i] * u + s[i] * w + (i === 1 ? v : 0)) * (K - 1));
      M.put(ball(0.05 * K, 14, 10), c, [0.7, 0.18, 0.1], [2.0, 1.1, 0.75], yaw); for (let i = 0; i < 5; i++) M.put(ball(0.05 * K, 12, 8), at(-0.06 + i * 0.028, 0, 0), [0.92, 0.88, 0.8], [0.12, 1.08 - i * 0.07, 0.78 - i * 0.04], yaw); M.put(ball(0.008 * K, 6, 4), at(0.082, 0.012, 0.022), DARK); M.put(ball(0.008 * K, 6, 4), at(0.082, 0.012, -0.022), DARK);
      for (let i = 0; i < 11; i++) { const u = 0.06 - i * 0.014; leaf(M, at(u, 0.04, 0), yaw + PI, 1.3 - i * 0.06, (0.09 + 0.02 * Math.sin(i)) * K, 0.004 * K, -0.2, i % 2 ? [0.9, 0.85, 0.78] : [0.55, 0.12, 0.08], { shape: "blade", fold: 0, n: 3 }); }
      for (const w of [-1, 1]) for (let i = 0; i < 7; i++) leaf(M, at(0.03, -0.01, w * 0.03), yaw + PI + w * (0.6 + i * 0.16), -0.25 + i * 0.03, 0.12 * K, 0.012 * K, 0.3, i % 2 ? [0.85, 0.8, 0.72] : [0.55, 0.15, 0.1], { shape: "long", fold: 0, n: 3 });
      leaf(M, at(-0.085, 0, 0), yaw + PI, 0.1, 0.07 * K, 0.035 * K, 0, [0.6, 0.3, 0.2], { shape: "round", fold: 0, n: 3 }); M.done("paint", { who: "lionfish", ghost: true }); tank.fish.push({ who: "lionfish", at: at(-0.04, 0, 0), yaw, r: 0.17, half: 0.185, lion: true }); }
    for (let i = 0; i < 8; i++) { const M = mesh(), a = -0.8 + i * 0.22 + 0.05 * Math.sin(i * 3), c = B.at(a, 0.2 + 0.18 * ((i * 5) % 3) / 2, 1.0 + ((i * 7) % 5) * 0.11), yaw = tOf + (i % 2 ? PI : 0) + 0.2 * Math.sin(i), col = i % 3 === 0 ? [0.1, 0.25, 0.85] : [0.95, 0.78, 0.08];
      M.put(ball(0.022, 14, 8), c, col, [1.5, 1.2, 0.45], yaw); leaf(M, [c[0] - Math.cos(yaw) * 0.022, c[1], c[2] - Math.sin(yaw) * 0.022], yaw + PI, 0, 0.038, 0.018, 0, col.map((v) => v * 0.8), { fold: 0, n: 4 }); for (const w of [-1, 1]) M.put(ball(0.0035, 6, 4), [c[0] + Math.cos(yaw) * 0.022 - Math.sin(yaw) * w * 0.008, c[1] + 0.004, c[2] + Math.sin(yaw) * 0.022 + Math.cos(yaw) * w * 0.008], DARK); M.done("paint", { who: "reef" + i, ghost: true }); tank.fish.push({ who: "reef" + i, at: c, yaw, r: 0.05, half: 0.055, slow: 0.8 }); }
    M.done();
    for (let i = 0; i < 9; i++) add(ball(0.004 + (i % 3) * 0.002, 6, 4), "glow", { at: B.at(0.75, 0.38, y0 + 0.12 + i * 0.07), tint: [0.4, 0.55, 0.6], ghost: true });
    // over it, an old star chart
    wood(B, 0.98, 0.64, 0.035, 0, 0.055, 2.35, WALD); face(B, "labels", "chart", 0, 0.0735, 2.35, 0.9, 0.56); }

  // ======== the spacesuit on its stand (3), by the door: white, orange bands, a gold visor ========
  { const B = bay(3), [sx, , sz] = B.at(0.1, 0.42, 0), S = [0.9, 0.9, 0.88], O = [0.7, 0.18, 0.02]; add(turned([[0, 0], [0.3, 0], [0.3, 0.04], [0.03, 0.05], [0.03, 0.2], [0, 0.2]], 20), "metal", { at: [sx, 0, sz], tint: [0.3, 0.3, 0.32] });
    for (const q of [-0.1, 0.1]) { add(tube([[sx, 0.12, sz + q], [sx, 0.55, sz + q * 1.1], [sx, 0.95, sz + q * 1.2]], 0.075, 6, false, 10), "cloth", { tint: S }); add(box(0.24, 0.12, 0.14, 0.04, 0.1, 2), "paint", { at: [sx + 0.04, 0.08, sz + q * 1.1], tint: [0.4, 0.4, 0.42] }); add(tube([[sx, 0.6, sz + q * 1.1], [sx, 0.66, sz + q * 1.1]], 0.085, 1, false, 10), "paint", { tint: O }); }
    add(box(0.3, 0.55, 0.44, 0.1, 0.12, 3), "cloth", { at: [sx, 1.25, sz], tint: S }); add(box(0.26, 0.6, 0.4, 0.06, 0.12, 2), "paint", { at: [sx - 0.25, 1.28, sz], tint: [0.8, 0.8, 0.78] }); add(box(0.04, 0.14, 0.2, 0.01), "paint", { at: [sx + 0.16, 1.32, sz], tint: [0.2, 0.2, 0.22] }); add(box(0.01, 0.03, 0.04, 0.003), "glow", { at: [sx + 0.18, 1.35, sz - 0.05], tint: [0.2, 1.6, 0.3], ghost: true });
    for (const q of [-1, 1]) { add(tube([[sx, 1.45, sz + q * 0.24], [sx + 0.05, 1.15, sz + q * 0.3], [sx + 0.1, 0.9, sz + q * 0.28]], 0.065, 6, false, 10), "cloth", { tint: S }); add(ball(0.07, 10, 8), "paint", { at: [sx + 0.1, 0.84, sz + q * 0.28], tint: [0.35, 0.35, 0.37] }); add(tube([[sx, 1.32, sz + q * 0.27], [sx + 0.03, 1.27, sz + q * 0.28]], 0.075, 1, false, 10), "paint", { tint: O }); }
    add(ball(0.19, 20, 14), "paint", { at: [sx, 1.72, sz], tint: S }); add(ball(0.17, 20, 14), "metal", { at: [sx + 0.05, 1.72, sz], size: [0.9, 0.75, 0.9], tint: [1.2, 0.85, 0.3] }); block(sx - 0.35, sz - 0.35, sx + 0.35, sz + 0.35);
    face(bay(2), "labels", "sQ", 0, 0.004, 2.6, 0.72, 0.09); }

  // ======== the desk (1), under its window, for late nights: a slim screen, a tablet, an arched lamp, tea, a notebook ========
  { const B = bay(1), TOPY = 0.74; wood(B, 1.7, 0.04, 0.68, 0, 0.34, TOPY - 0.02); wood(B, 0.4, TOPY - 0.04, 0.64, 0.62, 0.34, (TOPY - 0.04) / 2); for (const y of [0.2, 0.45]) bx(B, 0.36, 0.006, 0.006, 0.62, 0.661, y, "paint", DARK); bx(B, 0.12, 0.012, 0.016, 0.62, 0.67, 0.6, "metal", BRASS);
    for (const b of [0.06, 0.62]) bx(B, 0.03, TOPY - 0.04, 0.03, -0.82, b, (TOPY - 0.04) / 2, "metal", BRASS); bx(B, 0.03, 0.03, 0.56, -0.82, 0.34, 0.1, "metal", BRASS);
    bx(B, 0.2, 0.01, 0.14, -0.3, 0.16, TOPY + 0.005, "paint", DARK); bx(B, 0.03, 0.2, 0.02, -0.3, 0.12, TOPY + 0.1, "paint", DARK); bx(B, 0.6, 0.36, 0.02, -0.3, 0.12, TOPY + 0.36, "paint", DARK); screen(B, "desk", -0.3, 0.1315, TOPY + 0.36, 0.57, 0.33, 0.35);
    { bx(B, 0.2, 0.008, 0.15, 0.15, 0.4, TOPY + 0.004, "paint", DARK); card("panels", "pad", B.at(0.15, 0.4, TOPY + 0.0085), B.t, [B.c, 0, B.s], 0.18, 0.13); }
    book(B, -0.25, 0.48, TOPY + 0.009, 0.22, 0.28, [0.2, 0.18, 0.15], 0.15); add(tube([B.at(-0.12, 0.5, TOPY + 0.022), B.at(-0.02, 0.54, TOPY + 0.022)], 0.003, 1, false, 5), "metal", { tint: [0.15, 0.15, 0.17] }); mug(B.at(0.38, 0.32, TOPY), [0.9, 0.88, 0.84]); add(turned([[0, 0], [0.033, 0]].reverse(), 14), "paint", { at: B.at(0.38, 0.32, TOPY + 0.07), tint: [0.3, 0.14, 0.05] });
    { const b0 = B.at(0.62, 0.18, TOPY), top = B.at(0.45, 0.32, TOPY + 0.62), sh = B.at(0.2, 0.36, TOPY + 0.5); add(turned([[0, 0], [0.07, 0], [0.07, 0.015], [0.012, 0.025], [0, 0.025]], 18), "metal", { at: b0, tint: BRASS }); add(tube([[b0[0], b0[1] + 0.02, b0[2]], [b0[0], b0[1] + 0.4, b0[2]], top, [sh[0], sh[1] + 0.06, sh[2]]], 0.007, 16, false, 6), "metal", { tint: BRASS });
      add(turned([[0.004, 0.06], [0.03, 0.05], [0.075, 0], [0.072, -0.004], [0.027, 0.044], [0.004, 0.052]], 20), "metal", { at: sh, tint: BRASS }); add(turned([[0, 0.004], [0.06, 0.004]], 18), "glow", { at: sh, tint: [1.6, 1.2, 0.75], ghost: true }); bulb(sh[0], sh[1] - 0.06, sh[2], WARM.map((v) => v * 0.05), 0.08); }
    foot(B, -0.86, 0.86, 0, 0.7); chair(B, -0.15, 0.95); }

  // ======== the Pluto side: the sofa under the window (11), credenzas either side (10, 0), a telescope, the coffee table, two armchairs, a rug ========
  { const B = bay(11); bx(B, 2.04, 0.1, 0.78, 0, 0.5, 0.05, "paint", DARK); bx(B, 2.24, 0.22, 0.88, 0, 0.5, 0.21, "leather", LEA); for (const a of [-0.67, 0, 0.67]) bx(B, 0.66, 0.13, 0.7, a, 0.56, 0.38, "leather", LEA.map((v) => v * 1.06), { r: 0.04, st: 0.1 });
    bx(B, 2.24, 0.48, 0.18, 0, 0.15, 0.55, "leather", LEA, { r: 0.03 }); for (const a of [-0.67, 0, 0.67]) tilted(B, box(0.64, 0.4, 0.14, 0.05, 0.1, 2), "leather", a, 0.3, 0.64, -0.18, LEA.map((v) => v * 1.04)); for (const q of [-1, 1]) bx(B, 0.14, 0.52, 0.88, q * 1.05, 0.5, 0.32, "leather", LEA, { r: 0.04 });
    tilted(B, box(0.42, 0.38, 0.12, 0.05, 0.1, 2), "cloth", -0.78, 0.4, 0.63, -0.35, OCHRE); tilted(B, box(0.4, 0.36, 0.12, 0.05, 0.1, 2), "cloth", 0.8, 0.4, 0.63, -0.3, [0.25, 0.32, 0.36]);
    foot(B, -1.13, 1.13, 0, 0.95); for (const a of [-0.67, 0, 0.67]) { const p = B.at(a, 0.62, 0); seats.push([p[0], p[2], B.am + PI, 1.15, -0.05]); } }
  for (const k of [10, 0]) { const B = bay(k); wood(B, 2.1, 0.5, 0.44, 0, 0.22, 0.37); bx(B, 1.9, 0.12, 0.34, 0, 0.17, 0.06, "paint", DARK); for (const a of [-0.35, 0.35]) bx(B, 0.006, 0.46, 0.006, a, 0.441, 0.37, "paint", DARK); glowBar(B, 1.9, 0, 0.33, 0.112, WARM.map((v) => v * 0.35), 0.02); foot(B, -1.05, 1.05, 0, 0.46); }
  { const B = bay(10), y = 0.62; // a Saturn V on its stand, a photograph of Earth from orbit, a bonsai
    const p = B.at(-0.6, 0.2, y); add(turned([[0, 0], [0.05, 0], [0.05, 0.02], [0, 0.02]], 16), "paint", { at: p, tint: DARK }); add(turned([[0, 0], [0.035, 0], [0.035, 0.18], [0.03, 0.2], [0.03, 0.3], [0.024, 0.32], [0.024, 0.4], [0.018, 0.42], [0.008, 0.47], [0.002, 0.52], [0, 0.52]], 18), "paint", { at: [p[0], p[1] + 0.02, p[2]], tint: [0.88, 0.88, 0.86] }); for (const h of [0.06, 0.12, 0.22, 0.34]) add(turned([[0.0362, h], [0.0362, h + 0.015]], 18), "paint", { at: [p[0], p[1] + 0.02, p[2]], tint: DARK });
    tilted(B, box(0.22, 0.28, 0.02, 0.004, 0.1), "walnut", 0.05, 0.12, y + 0.14, -0.12, WALD); card("labels", "earth", B.at(0.05, 0.132, y + 0.142), B.t, [-Math.sin(0.12) * B.n[0], Math.cos(0.12), -Math.sin(0.12) * B.n[2]], 0.18, 0.23);
    const q = B.at(0.6, 0.22, y); add(box(0.26, 0.06, 0.18, 0.01, 0.1), "paint", { at: [q[0], q[1] + 0.03, q[2]], turn: B.turn, tint: [0.12, 0.2, 0.24] }); const M = mesh(); const tr = [[0, 0.06, 0], [0.03, 0.14, 0.01], [-0.02, 0.22, 0], [0.05, 0.28, -0.01]].map(([u, v, w]) => [q[0] + u, q[1] + v, q[2] + w]); P.stalk(M, tr, 0.01, [0.25, 0.18, 0.12]);
    for (const c of [tr[2], tr[3], [tr[3][0] - 0.08, tr[3][1] - 0.02, tr[3][2] + 0.03], [tr[1][0] + 0.09, tr[1][1] + 0.05, tr[1][2]]]) for (let i = 0; i < 26; i++) leaf(M, [c[0] + (R() - 0.5) * 0.08, c[1] + (R() - 0.3) * 0.04, c[2] + (R() - 0.5) * 0.08], R() * 6.28, 0.2 + R() * 0.4, 0.025, 0.008, 0.2, [0.12, 0.3, 0.08], { shape: "oval", n: 2 }); M.done(); }
  { const B = bay(0), y = 0.62; // a decanter and two glasses on a tray; books
    bx(B, 0.4, 0.015, 0.26, -0.45, 0.22, y + 0.0075, "metal", BRASS); const p = B.at(-0.55, 0.22, y + 0.015); add(turned([[0, 0], [0.05, 0], [0.055, 0.06], [0.05, 0.12], [0.016, 0.17], [0.014, 0.21], [0, 0.21]], 20), "glass", { at: p, ghost: true }); add(turned([[0, 0], [0.047, 0], [0.051, 0.06], [0.047, 0.09], [0, 0.09]], 20), "paint", { at: [p[0], p[1] + 0.003, p[2]], tint: [0.45, 0.18, 0.04], ghost: true }); add(ball(0.025, 12, 8), "glass", { at: [p[0], p[1] + 0.23, p[2]], ghost: true });
    for (const s of [-0.34, -0.26]) { const g = B.at(s, 0.24, y + 0.015); add(turned([[0, 0], [0.03, 0], [0.032, 0.07], [0.029, 0.07], [0.027, 0.004], [0, 0.004]], 16), "glass", { at: g, ghost: true }); }
    for (let i = 0; i < 4; i++) book(B, 0.45, 0.22, y + 0.01 + i * 0.019, 0.24 - i * 0.015, 0.17, [[0.3, 0.1, 0.08], [0.12, 0.2, 0.14], [0.5, 0.45, 0.38], [0.2, 0.2, 0.3]][i], i * 0.12);
    // the telescope, on its tripod, pointed out at Pluto
    const t = B.at(0, 0.95, 0), h = 1.15; for (const a of [0, 2.1, 4.2]) add(tube([[t[0], h, t[2]], [t[0] + Math.cos(a) * 0.32, 0, t[2] + Math.sin(a) * 0.32]], 0.014, 1, false, 6), "walnut", { tint: WAL }); add(ball(0.03, 10, 8), "metal", { at: [t[0], h, t[2]], tint: BRASS });
    const dir = [1, Math.tan(0.47), 0], l = Math.hypot(...dir), u = dir.map((v) => v / l), c0 = [t[0] - u[0] * 0.35, h + 0.06 - u[1] * 0.35, t[2]], c1 = [t[0] + u[0] * 0.45, h + 0.06 + u[1] * 0.45, t[2]]; add(tube([c0, c1], 0.04, 1, false, 16), "metal", { tint: BRASS }); add(tube([c1, c1.map((v, i) => v + u[i] * 0.12)], 0.048, 1, false, 16), "metal", { tint: BRASS.map((v) => v * 0.8) }); add(tube([c0, c0.map((v, i) => v - u[i] * 0.08)], 0.015, 1, false, 8), "paint", { tint: DARK }); block(t[0] - 0.3, t[2] - 0.3, t[0] + 0.3, t[2] + 0.3); }
  // the rug, the coffee table (a tea set, a book), the armchairs
  add(turned([[1, 0.004], [0, 0.004]], 48), "carpet", { at: [x + 2.75, 0, z], size: [1.85, 1, 2.5], tint: [0.42, 0.2, 0.1] }); add(turned([[1, 0.005], [0.96, 0.005]], 48), "carpet", { at: [x + 2.75, 0, z], size: [1.85, 1, 2.5], tint: [0.7, 0.52, 0.25] });
  { const cx = x + 2.55, cz = z; add(turned([[0, 0], [0.6, 0], [0.6, 0.04], [0, 0.04]], 40), "walnut", { at: [cx, 0.36, cz], size: [0.62, 1, 1], tint: WAL }); add(turned([[0, 0], [0.4, 0], [0.38, 0.02], [0.3, 0.05], [0.3, 0.36], [0, 0.36]], 40), "metal", { at: [cx, 0, cz], size: [0.6, 1, 1], tint: BRASS.map((v) => v * 0.6) }); block(cx - 0.38, cz - 0.6, cx + 0.38, cz + 0.6);
    const y = 0.4, tp = [cx - 0.05, y, cz - 0.2]; add(turned([[0, 0], [0.05, 0], [0.065, 0.04], [0.06, 0.08], [0.035, 0.1], [0, 0.1]], 20), "paint", { at: tp, tint: [0.88, 0.86, 0.8] }); add(ball(0.012, 8, 6), "paint", { at: [tp[0], y + 0.11, tp[2]], tint: [0.88, 0.86, 0.8] }); add(tube([[tp[0] + 0.05, y + 0.04, tp[2]], [tp[0] + 0.1, y + 0.08, tp[2]], [tp[0] + 0.12, y + 0.1, tp[2]]], 0.007, 8, false, 5), "paint", { tint: [0.88, 0.86, 0.8] }); add(new THREE.TorusGeometry(0.03, 0.006, 5, 14, PI), "paint", { at: [tp[0] - 0.06, y + 0.055, tp[2]], turn: [0, 0, PI / 2], tint: [0.88, 0.86, 0.8] });
    for (const [u, w] of [[0.12, -0.05], [-0.12, 0.05]]) { add(turned([[0, 0], [0.06, 0], [0.065, 0.008], [0, 0.008]], 20), "paint", { at: [cx + u, y, cz + w], tint: [0.88, 0.86, 0.8] }); mug([cx + u, y + 0.008, cz + w], [0.88, 0.86, 0.8]); }
    add(box(0.16, 0.03, 0.22, 0.004, 0.1), "paint", { at: [cx + 0.02, y + 0.015, cz + 0.3], turn: [0, 0.25, 0], tint: [0.12, 0.2, 0.3] }); }
  for (const s of [-1, 1]) { const cx = x + 2.6, cz = z + s * 1.75, yaw = -s * (PI / 2 + 0.25), F = frame(cx, cz, yaw);
    add(turned([[0, 0], [0.28, 0], [0.28, 0.02], [0.04, 0.04], [0.04, 0.24], [0, 0.24]], 28), "metal", { at: [cx, 0, cz], tint: BRASS.map((v) => v * 0.6) }); bx(F, 0.78, 0.16, 0.72, 0, 0, 0.32, "leather", LEA, { r: 0.04 }); bx(F, 0.62, 0.1, 0.58, 0, 0.04, 0.44, "leather", LEA.map((v) => v * 1.06), { r: 0.04 }); tilted(F, box(0.76, 0.5, 0.16, 0.05, 0.1, 2), "leather", 0, -0.3, 0.68, -0.2, LEA); for (const q of [-1, 1]) bx(F, 0.12, 0.2, 0.66, q * 0.36, -0.02, 0.5, "leather", LEA, { r: 0.04 });
    block(cx - 0.42, cz - 0.42, cx + 0.42, cz + 0.42); seats.push([cx, cz, yaw, 1.15, -0.1]); }

  // ======== the window seat (9) beside the bed, and plants in the corners ========
  { const B = bay(9); wood(B, 2.1, 0.4, 0.52, 0, 0.26, 0.2); bx(B, 2.04, 0.08, 0.48, 0, 0.27, 0.44, "leather", LEA2.map((v) => v * 1.4), { r: 0.03 }); tilted(B, box(0.44, 0.36, 0.12, 0.05, 0.1, 2), "cloth", -0.7, 0.1, 0.64, -0.3, [0.25, 0.32, 0.36]); foot(B, -1.05, 1.05, 0, 0.54); { const p = B.at(0.2, 0.32, 0); seats.push([p[0], p[2], 0.3, 1.15, 0]); } }
  for (const k of [9, 0, 2]) { const an = (k + 1) * PI / 6 + PI / 12, px = x + Math.cos(an) * 4.45, pz = z + Math.sin(an) * 4.45; pot(px, pz, 0.2, 0.42); const M = mesh();
    for (let s = 0; s < 4; s++) { const pts = stemmed(M, [px + (s - 1.5) * 0.04, 0.4, pz + ((s * 3) % 4 - 1.5) * 0.03], 0.7 + s * 0.22, 0.12, 0, 0, 0, [0.12, 0.3, 0.07], [0.2, 0.16, 0.1], { stemR: 0.008 }); for (let i = 2; i < 7; i++) leaf(M, pts[i], s * 1.7 + i * 2.3, 0.3 + R() * 0.4, 0.22, 0.1, 0.5, [0.1, 0.28, 0.06].map((v) => v * (0.8 + 0.4 * R())), { shape: "round", fold: 0.25, n: 4 }); } M.done(); }
  // the room's own light: low and warm, mostly from the lamps above; a little from the ceiling's ring (basegeo.js dims it for this room)
  bulb(x + 2.6, 2.4, z, WARM.map((v) => v * 0.02), 0.3);
}
