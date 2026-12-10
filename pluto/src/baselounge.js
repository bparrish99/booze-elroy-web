// The base's lounge, a retro-future cocktail lounge (the owner, 2026-12-10, with a picture of one as "a general guide": a sweeping curved bar whose front glows
// teal like lit onyx, a black top with a brass edge, barrel stools in oxblood leather on chrome; a back bar of bottles glowing amber; globe pendants on long cords;
// curved bands across the ceiling edged in gold light; round booths; a glossy dark floor). Kept from before: the machine (basegeo.js), the music (loungesound.js),
// the view: a curved sofa facing Pluto through the big windows. Around the room by bay (bay k faces (k + 1) x 30 degrees; +x is Pluto):
// 10, 11, 0 the sofa and its cocktail tables, 1-3 the back bar (solid), the bar's arc in front of it, 4, 6, 7, 9 the booths, 5 the door, 8 the machine.
// Deterministic: no Math.random.
import * as THREE from "three";
import { box, turned, tube, ball } from "./shapes.js";
import { roomKit } from "./baselab.js";
const PI = Math.PI;
const BRASS = [0.9, 0.62, 0.26], CHROME = [0.85, 0.86, 0.88], OX = [0.42, 0.07, 0.06], BLUSH = [0.78, 0.56, 0.5], DARK = [0.025, 0.025, 0.03], TEAL = [0.12, 0.85, 0.75], AMBER = [1.6, 0.85, 0.3];
export function buildLounge({ add, block, bulb, panel, seats, d, RING }) {
  let barCab = null; const T = roomKit({ add, block, panel, seats }, d), { x, z, R, bay, bx, foot } = T, Ro = R * 0.4, top = RING + R / 6;
  const ceilAt = (r) => RING + (R / 6) * Math.min(1, Math.max(0, (R - r) / (R - Ro)));
  const P = (r, th, y = 0) => [x + Math.cos(th) * r, y, z + Math.sin(th) * r];
  // an arc of a lathe round the room's middle (or round c): profile [[r, y]...], from angle t0 to t1
  const arc = (pts, t0, t1, seg = 48, c = [x, z]) => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), seg, PI / 2 - t1, t1 - t0); g.deleteAttribute("uv"); g.translate(c[0], 0, c[1]); return g; };
  const hang = (px, pz, y, r = 0.003) => add(tube([[px, y, pz], [px, ceilAt(Math.hypot(px - x, pz - z)) + 0.02, pz]], r, 1, false, 4), "metal", { tint: DARK, ghost: true });
  const globe = (px, py, pz, s = 0.17, k = 0.05, to) => { if (to) add(tube([[px, py + s, pz], [px, to, pz]], 0.003, 1, false, 4), "metal", { tint: DARK, ghost: true }); else hang(px, pz, py + s); add(turned([[0, 0], [0.04, 0], [0.04, 0.03], [0, 0.03]], 12), "metal", { at: [px, py + s - 0.01, pz], tint: BRASS }); add(ball(s, 20, 14), "glow", { at: [px, py, pz], tint: [1.0, 0.92, 0.45], ghost: true }); bulb(px, py - s - 0.05, pz, [1, 0.9, 0.5].map((v) => v * k), s); };
  const blockArc = (r0, r1, t0, t1, c = [x, z]) => { const n = Math.max(1, Math.ceil((t1 - t0) * (r0 + r1) / 2 / 0.4)); for (let i = 0; i < n; i++) { const a = t0 + (t1 - t0) * (i + 0.5) / n, h = (t1 - t0) / n / 2 + 0.01, pts = [[r0, a - h], [r1, a - h], [r0, a + h], [r1, a + h]].map(([r, t]) => [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r]); block(Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))); } };
  // marbled light: a lathe whose colours swirl like lit onyx (kit.js `cols`)
  const marble = (g, c0 = [x, z], f = 1) => { const p = g.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const t = Math.atan2(p.getZ(i) - c0[1], p.getX(i) - c0[0]), y = p.getY(i) * f, w = Math.sin(t * 31 + 2.6 * Math.sin(y * 6.5 + t * 11)) * 0.5 + Math.sin(t * 13 - y * 9 + 1.7 * Math.sin(t * 47)) * 0.3, v = 0.3 + 0.7 * Math.max(0, w) ** 0.6 + 0.5 * Math.exp(-((w * 9) ** 2)); col.set([v * 0.8, v, v * 0.95], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(col, 3)); return g; };

  // ======== the bar: an arc from 55 to 125 degrees, its front lit teal onyx between brass rails, a black top with a brass nosing ========
  { const t0 = 55 * PI / 180, t1 = 125 * PI / 180, rf = 4.2, rb = 4.85, S = 96;
    add(arc([[rf + 0.06, 0.1], [rf + 0.06, 0]], t0, t1, S), "paint", { tint: DARK }); add(arc([[rf + 0.06, 0.1], [rf, 0.1]], t0, t1, S), "paint", { tint: DARK });
    add(marble(arc([[rf, 0.96], [rf, 0.12]], t0, t1, S * 2)), "glow", { tint: TEAL.map((v) => v * 0.3), cols: true, ghost: true });
    for (const y of [0.12, 0.96]) add(arc([[rf - 0.012, y - 0.018], [rf - 0.03, y], [rf - 0.012, y + 0.018], [rf + 0.01, y + 0.018], [rf + 0.01, y - 0.018], [rf - 0.012, y - 0.018]].reverse(), t0, t1, S), "metal", { tint: BRASS });
    add(arc([[rf + 0.01, 0.978], [rf - 0.08, 0.99], [rf - 0.1, 1.04], [rf - 0.08, 1.085]].reverse(), t0, t1, S), "metal", { tint: BRASS }); add(arc([[rf - 0.08, 1.085], [rb + 0.03, 1.085]].reverse(), t0, t1, S), "metal", { tint: [0.03, 0.03, 0.035] });
    add(arc([[rb, 0.0], [rb, 1.085]], t0, t1, S), "paint", { tint: [0.06, 0.05, 0.05] }); add(arc([[rb, 1.05], [rb + 0.03, 1.05], [rb + 0.03, 1.085]], t0, t1, S), "paint", { tint: [0.06, 0.05, 0.05] });
    for (const t of [t0, t1]) { add(turned([[0, 0], [0.34, 0], [0.34, 1.09], [0, 1.09]], 32), "paint", { at: P((rf + rb) / 2, t), size: [1, 1, 1], tint: [0.06, 0.05, 0.05] }); add(turned([[0.345, 0.12], [0.345, 0.96]], 32), "metal", { at: P((rf + rb) / 2, t), tint: BRASS }); add(turned([[0.36, 1.085], [0, 1.085]], 32), "metal", { at: P((rf + rb) / 2, t), tint: [0.03, 0.03, 0.035] }); }
    add(tube(Array.from({ length: 41 }, (_, i) => P(rf - 0.17, t0 + 0.02 + (t1 - t0 - 0.04) * i / 40, 0.2)), 0.018, 80, false, 8), "metal", { tint: BRASS });
    for (let i = 0; i <= 8; i++) { const t = t0 + 0.02 + (t1 - t0 - 0.04) * i / 8; add(tube([P(rf - 0.17, t, 0.2), P(rf - 0.02, t, 0.2)], 0.008, 1, false, 6), "metal", { tint: BRASS }); }
    blockArc(rf - 0.05, rb + 0.05, t0 - 0.09, t1 + 0.09); for (let i = 0; i < 5; i++) bulb(...P(rf - 0.4, t0 + (t1 - t0) * (i + 0.5) / 5, 0.35), TEAL.map((v) => v * 0.025), 0.2);
    // under the counter, the bartender's side: a well, shelves of glasses
    for (let i = 0; i < 7; i++) { const t = t0 + 0.1 + (t1 - t0 - 0.2) * i / 6; add(box(0.5, 0.03, 0.3, 0.004, 0.2), "metal", { at: P(rb + 0.17, t, 0.85), turn: [0, -t, 0], tint: CHROME }); }
    // the barrel stools: oxblood leather, tufted bands, a chrome pedestal and foot ring
    const NS = 8, CABI = 5; let cab = null; for (let i = 0; i < NS; i++) { const t = t0 + 0.06 + (t1 - t0 - 0.12) * (i + 0.5) / NS, [sx, , sz] = P(3.62, t); add(turned([[0, 0], [0.22, 0], [0.22, 0.015], [0.05, 0.035], [0.035, 0.06], [0.035, 0.52], [0, 0.52]], 28), "metal", { at: [sx, 0, sz], tint: CHROME }); add(turned([[0.17, -0.01], [0.185, 0], [0.17, 0.01]], 28), "metal", { at: [sx, 0.28, sz], tint: CHROME });
      add(turned([[0, 0], [0.19, 0], [0.2, 0.02], [0.205, 0.1], [0.2, 0.2], [0.21, 0.24], [0.19, 0.26], [0, 0.26]], 28), "leather", { at: [sx, 0.52, sz], tint: OX }); for (const y of [0.6, 0.68]) add(turned([[0.207, y - 0.006], [0.212, y], [0.207, y + 0.006]], 28), "paint", { at: [sx, 0, sz], tint: OX.map((v) => v * 0.6) });
      block(sx - 0.2, sz - 0.2, sx + 0.2, sz + 0.2); const seat = [sx, sz, t, 1.42, -0.05]; seats.push(seat); if (i === CABI) cab = { t, seat }; }
    // on the counter: martinis, a shaker, an olive dish, coasters, a couple of bottles
    const mart = (p, fill) => { add(turned([[0, 0], [0.04, 0], [0.042, 0.004], [0.004, 0.008], [0.004, 0.1], [0.06, 0.155], [0.057, 0.157], [0.003, 0.105]], 20), "glass", { at: p, ghost: true }); if (fill) add(turned([[0, 0.112], [0.046, 0.145], [0, 0.145]], 18), "paint", { at: p, tint: [0.75, 0.7, 0.45], ghost: true }); if (fill) add(ball(0.009, 8, 6), "paint", { at: [p[0] + 0.012, p[1] + 0.13, p[2]], tint: [0.3, 0.45, 0.1] }); };
    for (const [t, f] of [[0.15, 1], [0.25, 0], [0.44, 1], [0.9, 0]]) { const p = P(rf + 0.18, t0 + (t1 - t0) * t, 1.085); add(turned([[0, 0], [0.045, 0], [0.045, 0.004], [0, 0.004]], 16), "paint", { at: p, tint: [0.75, 0.65, 0.45] }); mart([p[0], p[1] + 0.004, p[2]], f); }
    { const p = P(rf + 0.3, t0 + (t1 - t0) * 0.34, 1.085); add(turned([[0, 0], [0.04, 0], [0.045, 0.14], [0.042, 0.15], [0.025, 0.2], [0.012, 0.23], [0, 0.23]], 20), "metal", { at: p, tint: CHROME }); }
    { const p = P(rf + 0.25, t0 + (t1 - t0) * 0.52, 1.085); add(turned([[0, 0], [0.04, 0], [0.07, 0.03], [0.065, 0.032], [0, 0.01]], 20), "glass", { at: p, ghost: true }); for (let i = 0; i < 7; i++) add(ball(0.011, 8, 6), "paint", { at: [p[0] + Math.cos(i * 2.4) * 0.03 * (i % 2 + 0.5), p[1] + 0.02, p[2] + Math.sin(i * 2.4) * 0.03 * (i % 2 + 0.5)], size: [1.2, 1, 1], tint: [0.3, 0.42, 0.1] }); }
    for (const [t, c] of [[0.38, [0.2, 0.35, 0.15]], [0.41, [0.5, 0.3, 0.08]]]) { const p = P(rf + 0.45, t0 + (t1 - t0) * t, 1.085); add(turned([[0, 0], [0.035, 0], [0.035, 0.2], [0.012, 0.26], [0.012, 0.31], [0, 0.31]], 16), "paint", { at: p, tint: c }); }
    // a BOOZE ELROY set into the counter at one stool, like a casino's bar-top video poker (the owner, 2026-12-10): its screen sloping up toward you under the glass
    // of a black housing with a brass trim and a red strip; it plays the same game as the cabinet (base.js; the same picture on both glasses)
    { const t = cab.t, lean = 1.13, w = 0.3, h = 0.386, rc = rf + 0.27, yc = 1.085 + 0.012 + (h / 2) * Math.cos(lean), at = P(rc, t, yc), F = { at: (a, b, y) => P(rc - b, t + a / rc, y), turn: [0, -(t + PI / 2), 0] };
      const E = new THREE.Euler(-lean, -PI / 2 - t, 0, "YXZ"), N = new THREE.Vector3(0, 0, 1).applyEuler(E), slab = (g, m, tint, off) => add(g, m, { at: at.map((v, i) => v - N.getComponent(i) * off), turn: [-lean, -PI / 2 - t, 0], tint });
      slab(box(w + 0.07, h + 0.07, 0.2, 0.01, 0.1), "metal", [0.02, 0.02, 0.025], 0.105); slab(box(w + 0.09, h + 0.09, 0.012, 0.004, 0.1), "metal", BRASS, 0.02);
      bx(F, 0.4, 0.006, 0.008, 0, 0.215, 1.089, "glow", [1.1, 0.04, 0.03], { ghost: true });
      cab.screen = { at, lean, w, h, yaw: -t }; barCab = cab; }
  }

  // ======== the back bar (1-3): cabinets, over them shelves of bottles in front of a wall of amber light ========
  for (const k of [1, 2, 3]) { const B = bay(k), W = 3.4;
    bx(B, W, 0.95, 0.5, 0, 0.25, 0.475, "walnut", [0.22, 0.12, 0.07]); bx(B, W + 0.04, 0.04, 0.54, 0, 0.27, 0.97, "metal", [0.03, 0.03, 0.035]); for (let i = 1; i < 4; i++) bx(B, 0.006, 0.85, 0.006, -W / 2 + W * i / 4, 0.501, 0.475, "paint", DARK); for (let i = 0; i < 4; i++) bx(B, 0.16, 0.014, 0.02, -W / 2 + W * (i + 0.5) / 4, 0.51, 0.86, "metal", BRASS);
    { const g = new THREE.PlaneGeometry(W, 1.8, 24, 12), p = g.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const u = p.getX(i) / W, v = p.getY(i) / 1.8 + 0.5, q = 0.55 + 0.45 * Math.exp(-((u * 2.2) ** 2)) * (1 - 0.4 * v) + 0.25 * Math.exp(-(((v - 0.03) * 7) ** 2)); col.set([q, q * 0.92, q * 0.85], i * 3); } g.deleteAttribute("uv"); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); add(g, "glow", { at: B.at(0, 0.03, 1.95), turn: B.turn, tint: AMBER.map((v) => v * 0.42), cols: true, ghost: true }); }
    for (const q of [-1, 1]) bx(B, 0.04, 1.9, 0.36, q * (W / 2 - 0.02), 0.18, 1.95, "metal", BRASS); bx(B, W, 0.05, 0.36, 0, 0.18, 2.9, "metal", BRASS);
    for (let s = 0; s < 4; s++) { const y = 1.12 + s * 0.44; add(box(W - 0.08, 0.012, 0.3, 0.002, 0.3), "glass", { at: B.at(0, 0.18, y), turn: B.turn, ghost: true }); bx(B, W - 0.08, 0.02, 0.01, 0, 0.335, y, "metal", BRASS);
      for (let i = 0; i < 17; i++) { const a = -W / 2 + 0.15 + i * (W - 0.3) / 16 + 0.02 * Math.sin(i * 7 + s + k), sh = (i * 5 + s * 3 + k) % 6, h = [0.3, 0.26, 0.34, 0.22, 0.28, 0.36][sh], r = [0.038, 0.045, 0.034, 0.05, 0.04, 0.03][sh], c = [[1.1, 0.55, 0.15], [0.35, 0.8, 0.3], [1.3, 1.1, 0.7], [0.9, 0.3, 0.1], [0.6, 0.35, 0.12], [0.4, 0.6, 0.9]][(i * 3 + s + k) % 6], glow = (i + s) % 3 !== 0;
        add(turned([[0, 0], [r, 0], [r, h * 0.65], [r * 0.35, h * 0.82], [r * 0.3, h], [0, h]], 14), glow ? "glow" : "paint", { at: B.at(a, 0.17 + 0.05 * ((i + s) % 2), y + 0.006), tint: glow ? c.map((v) => v * 0.45) : c.map((v) => v * 0.25), ghost: true }); } }
    bulb(...B.at(0, 0.6, 2.0), [1, 0.62, 0.28].map((v) => v * 0.06), 0.4); foot(B, -W / 2, W / 2, 0, 0.55); }

  // ======== the sofa facing Pluto: a long curve of blush leather, its back to the room; cocktail tables between it and the windows ========
  { const t0 = -32 * PI / 180, t1 = 32 * PI / 180, S = 72;
    add(arc([[4.05, 0], [4.9, 0], [4.9, 0.1], [4.05, 0.1]], t0, t1, S), "paint", { tint: DARK });
    add(arc([[4.25, 0.1], [4.95, 0.1], [5.0, 0.18], [4.97, 0.42], [4.9, 0.46], [4.25, 0.46]], t0, t1, S), "leather", { tint: BLUSH });
    add(arc([[3.95, 0.08], [4.25, 0.08], [4.3, 0.5], [4.36, 0.88], [4.3, 0.95], [4.1, 0.96], [3.95, 0.9], [3.95, 0.08]], t0, t1, S), "leather", { tint: BLUSH.map((v) => v * 0.92) });
    for (const t of [t0, t1]) { const c = [P(4.48, t)[0], P(4.48, t)[2]]; add(turned([[0, 0], [0.12, 0], [0.12, 0.62], [0, 0.62]], 20), "leather", { at: [c[0], 0, c[1]], size: [1, 1, 1], tint: BLUSH.map((v) => v * 0.92) }); }
    for (let i = 1; i < 6; i++) { const t = t0 + (t1 - t0) * i / 6; add(tube([P(4.28, t, 0.47), P(4.92, t, 0.465)], 0.006, 1, false, 4), "paint", { tint: BLUSH.map((v) => v * 0.6) }); }
    blockArc(3.9, 5.05, t0 - 0.04, t1 + 0.04); for (const t of [-0.4, -0.13, 0.13, 0.4]) { const [sx, , sz] = P(4.6, t); seats.push([sx, sz, t, 1.15, 0.3]); } // (near the glass, so Pluto, 27 degrees up, is in the windows: from further in it was above them)
    for (const t of [-0.68, 0.68]) { const [tx, , tz] = P(4.65, t); add(turned([[0, 0], [0.22, 0], [0.22, 0.015], [0.03, 0.03], [0.03, 0.5], [0, 0.5]], 24), "metal", { at: [tx, 0, tz], tint: BRASS }); add(turned([[0, 0], [0.32, 0], [0.33, 0.015], [0.32, 0.03], [0, 0.03]], 32), "metal", { at: [tx, 0.5, tz], tint: [0.02, 0.02, 0.025] }); block(tx - 0.33, tz - 0.33, tx + 0.33, tz + 0.33);
      for (const [u, w] of [[0.1, 0.06], [-0.08, -0.1]]) { const p = [tx + u, 0.53, tz + w]; add(turned([[0, 0], [0.04, 0], [0.042, 0.004], [0.004, 0.008], [0.004, 0.1], [0.06, 0.155], [0.057, 0.157], [0.003, 0.105]], 20), "glass", { at: p, ghost: true }); } add(turned([[0, 0], [0.05, 0], [0.04, 0.02], [0.02, 0.14], [0, 0.14]], 16), "metal", { at: [tx - 0.05, 0.53, tz + 0.12], tint: BRASS }); add(ball(0.03, 10, 8), "glow", { at: [tx - 0.05, 0.69, tz + 0.12], tint: [2.2, 1.3, 0.6], ghost: true }); bulb(tx - 0.05, 0.75, tz + 0.12, [1, 0.6, 0.3].map((v) => v * 0.02), 0.06); } }

  // ======== the booths (4, 6, 7, 9): a C of blush leather round a round table, a globe over each ========
  for (const deg of [150, 213, 245, 295]) { const th = deg * PI / 180, rc = deg === 150 ? 5.75 : 5.8, c = [x + Math.cos(th) * rc, z + Math.sin(th) * rc], open = th + PI, t0 = open + 0.95, t1 = open + 2 * PI - 0.95;
    add(arc([[0.55, 0], [1.05, 0], [1.05, 0.1], [0.55, 0.1]], t0, t1, 40, c), "paint", { tint: DARK }); add(arc([[0.5, 0.1], [0.52, 0.4], [0.56, 0.45], [0.95, 0.45], [0.95, 0.1]].reverse(), t0, t1, 40, c), "leather", { tint: BLUSH });
    add(arc([[0.95, 0.08], [0.95, 0.5], [0.98, 0.95], [1.05, 1.02], [1.15, 1.0], [1.15, 0.08]].reverse(), t0, t1, 40, c), "leather", { tint: BLUSH.map((v) => v * 0.9) });
    for (const t of [t0, t1]) add(turned([[0, 0], [0.09, 0], [0.09, 0.6], [0, 0.6]], 16), "leather", { at: [c[0] + Math.cos(t) * 0.85, 0, c[1] + Math.sin(t) * 0.85], tint: BLUSH.map((v) => v * 0.85) });
    for (let i = 1; i < 7; i++) { const t = t0 + (t1 - t0) * i / 7; add(tube([[c[0] + Math.cos(t) * 0.97, 0.52, c[1] + Math.sin(t) * 0.97], [c[0] + Math.cos(t) * 0.99, 0.94, c[1] + Math.sin(t) * 0.99]], 0.005, 1, false, 4), "paint", { tint: BLUSH.map((v) => v * 0.55) }); }
    add(turned([[0, 0], [0.24, 0], [0.24, 0.02], [0.04, 0.04], [0.04, 0.72], [0, 0.72]], 24), "metal", { at: [c[0], 0, c[1]], tint: BRASS }); add(turned([[0, 0], [0.42, 0], [0.43, 0.02], [0.42, 0.04], [0, 0.04]], 36), "metal", { at: [c[0], 0.72, c[1]], tint: [0.02, 0.02, 0.025] });
    { const p = [c[0] + 0.12, 0.76, c[1] - 0.08]; add(turned([[0, 0], [0.04, 0], [0.042, 0.004], [0.004, 0.008], [0.004, 0.1], [0.06, 0.155], [0.057, 0.157], [0.003, 0.105]], 20), "glass", { at: p, ghost: true }); add(turned([[0, 0], [0.045, 0], [0.04, 0.02], [0.022, 0.06], [0, 0.06]], 14), "glass", { at: [c[0] - 0.12, 0.76, c[1] + 0.05], ghost: true }); add(ball(0.018, 8, 6), "glow", { at: [c[0] - 0.12, 0.785, c[1] + 0.05], tint: [2.2, 1.2, 0.5], ghost: true }); }
    globe(c[0], 1.75, c[1], 0.17, 0.09, 3.08); block(c[0] - 1.15, c[1] - 1.15, c[0] + 1.15, c[1] + 1.15); seats.push([c[0] + Math.cos(th) * 0.75, c[1] + Math.sin(th) * 0.75, open, 1.15, -0.15]); }

  // ======== the ceiling: two hanging bands curving round the room, gold light along their edges; the skylight's well lit teal onyx ========
  for (const [r0, r1, y] of [[3.3, 4.4, 3.45], [5.3, 6.4, 3.08]]) { add(arc([[r0, y], [r1, y]], 0, 2 * PI, 96), "paint", { tint: [0.05, 0.045, 0.06] }); add(arc([[r1, y], [r1, y + 0.12], [r0, y + 0.12], [r0, y]], 0, 2 * PI, 96), "paint", { tint: [0.05, 0.045, 0.06] });
    for (const r of [r0, r1]) add(tube(Array.from({ length: 97 }, (_, i) => P(r + (r === r0 ? -0.012 : 0.012), i / 96 * 2 * PI, y + 0.01)), 0.012, 192, true, 5), "glow", { tint: [2.2, 1.5, 0.6], ghost: true });
    for (let i = 0; i < 6; i++) { const t = i / 6 * 2 * PI + 0.3; for (const r of [r0 + 0.1, r1 - 0.1]) add(tube([P(r, t, y + 0.12), P(r, t, ceilAt(r) + 0.02)], 0.004, 1, false, 4), "metal", { tint: DARK, ghost: true }); } }
  add(marble(arc([[Ro - 0.01, top + 0.43], [Ro - 0.01, top + 0.02]], 0, 2 * PI, 96), [x, z], 4), "glow", { tint: TEAL.map((v) => v * 0.35), cols: true, ghost: true });
  // globes over the bar and the sofa
  for (const t of [70, 90, 110]) { const [px, , pz] = P(4.5, t * PI / 180); globe(px, 2.15, pz, 0.2, 0.06); } for (const t of [-20, 20]) { const [px, , pz] = P(4.85, t * PI / 180); globe(px, 2.45, pz, 0.16, 0.03); }
  // uplights at the pillars, amber and teal by turns
  for (let k = 0; k < 12; k++) { const a = k / 12 * 2 * PI + PI / 12, c = k % 2 ? [1, 0.55, 0.18] : [0.1, 0.75, 0.65], [px, , pz] = P(R - 0.42, a); add(box(0.16, 0.05, 0.16, 0.01), "metal", { at: [px, 0.025, pz], turn: [0, -a, 0], tint: BRASS }); add(box(0.1, 0.01, 0.1, 0.003), "glow", { at: [px, 0.052, pz], turn: [0, -a, 0], tint: c.map((v) => v * 2.5), ghost: true }); bulb(px, 0.3, pz, c.map((v) => v * 0.05), 0.15); }
  // a brass planter with a tall palm either side of the door
  for (const t of [168, 192]) { const th = t * PI / 180, [px, , pz] = P(6.55, th); add(turned([[0, 0], [0.18, 0], [0.24, 0.55], [0.26, 0.58], [0, 0.58]], 28), "metal", { at: [px, 0, pz], tint: BRASS }); for (let i = 0; i < 9; i++) { const a = i * 2.4, l = 0.55 + (i % 3) * 0.15, pts = [[px, 0.58, pz], [px + Math.cos(a) * 0.08, 1.2 + (i % 3) * 0.2, pz + Math.sin(a) * 0.08], [px + Math.cos(a) * l * 0.7, 1.4 + (i % 3) * 0.2, pz + Math.sin(a) * l * 0.7], [px + Math.cos(a) * l, 1.1 + (i % 3) * 0.2, pz + Math.sin(a) * l]]; add(tube(pts, 0.008, 12, false, 4), "paint", { tint: [0.12, 0.2, 0.06], ghost: true }); for (let j = 0; j < 12; j++) { const u = 0.35 + j * 0.05, q = pts[2].map((v, m) => v + (pts[3][m] - v) * (u - 0.35) / 0.65); add(box(0.25, 0.004, 0.03, 0.001, 0.2), "paint", { at: [q[0], q[1] - 0.04, q[2]], turn: [0.5 * (j % 2 ? 1 : -1), -a + PI / 2, 0.6], tint: [0.08, 0.22, 0.06], ghost: true }); } } block(px - 0.26, pz - 0.26, px + 0.26, pz + 0.26); }
  bulb(x, top - 0.4, z, [1, 0.7, 0.4].map((v) => v * 0.04), 0.4);
  return barCab;
}
