// The Pac-Man Museum's great hall (the owner, 2026-12-11): the room behind the bronze doors, built onto THE MAZE's lobby (mazehallgeo.js calls buildHall;
// one place, one bake: you walk from the hall into the lobby with no door to wait at). Beaux-Arts like the outside: white marble walls with pilasters and a
// cornice, a coffered ceiling round a frosted laylight (daylight through the glass vault above), a marble floor with dark bands. In the middle, the
// centrepiece (the owner's: "a statue showing Blinky chasing Pac who is about to eat a dot"): THE CHASE, in bronze on a black stone plinth. The front
// doors (west) lead back out; the opening in the east wall is THE MAZE's lobby. Real things only (the museum's rule).
import { sheet, box, turned, ball, geo } from "./shapes.js";
import { buildDisplays } from "./hallshowgeo.js";
const PI = Math.PI;
// the room: x from the front doors (HX0) to the wall shared with the lobby's passage (HX1), z across; the passage to the lobby GATE (its two edges)
export const HALL = { x0: -31.4, x1: -9.4, z0: -0.05, z1: 31.95, zc: 15.95, xc: -20.4, top: 12.2, wall: 0.6 };
export const DOORS = [{ z: HALL.zc, w: 2.8, h: 5.0, t: 3.7 }, { z: HALL.zc - 5.2, w: 2.0, h: 4.0, t: 3.0 }, { z: HALL.zc + 5.2, w: 2.0, h: 4.0, t: 3.0 }]; // (t: where the bronze ends and the transom's glass begins)
export const PLINTH = { x0: HALL.xc - 1.3, x1: HALL.xc + 1.3, z0: HALL.zc - 3.3, z1: HALL.zc + 3.3, y: 1.28 };
export function buildHall(K, { GATE, H, GX0 }) {
  const { add, block, walk: room, panel } = K, { x0, x1, z0, z1, zc, xc, top } = HALL, prev = K.room; K.room = "hall";
  const MARBLE = [1, 0.985, 0.95], DARK = [0.34, 0.32, 0.31], SOFT = [0.86, 0.84, 0.8], BRONZE = [0.5, 0.33, 0.16], S = 0.32;
  // ---- the floor: marble, a dark band framing the room and another round the statue; the passage to the lobby
  { const xs = [x0, x0 + 1.0, x0 + 1.25, xc - 4.5, xc - 4.25, xc + 4.25, xc + 4.5, x1 - 1.25, x1 - 1.0, x1, GX0], zs = [z0, z0 + 1.0, z0 + 1.25, zc - 5.0, zc - 4.75, zc + 4.75, zc + 5.0, z1 - 1.25, z1 - 1.0, z1];
    const inR = (x, z, a, b, c, d) => x > a && x < c && z > b && z < d, band = (x, z, a, b, c, d) => inR(x, z, a, b, c, d) && !inR(x, z, a + 0.25, b + 0.25, c - 0.25, d - 0.25);
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) { const a = xs[i], c = xs[i + 1], b = zs[j], d = zs[j + 1], mx = (a + c) / 2, mz = (b + d) / 2; if (a >= x1 && (b < GATE.z0 - 0.01 || d > GATE.z1 + 0.01)) continue;
      const t = band(mx, mz, x0 + 1, z0 + 1, x1 - 1, z1 - 1) || band(mx, mz, xc - 4.5, zc - 5, xc + 4.5, zc + 5) ? DARK : inR(mx, mz, x0 + 1, z0 + 1, x1 - 1, z1 - 1) && !inR(mx, mz, xc - 4.25, zc - 4.75, xc + 4.25, zc + 4.75) ? MARBLE : SOFT;
      add(sheet([a, 0, b], [0, 0, d - b], [c - a, 0, 0], S), "marble", { tint: t }); } }
  // ---- walls (each a sheet facing in, pieces round the doorways), the doorways' reveals
  const wallX = (x, za, zb, ya, yb, inward) => add(inward > 0 ? sheet([x, ya, za], [0, yb - ya, 0], [0, 0, zb - za], S) : sheet([x, ya, za], [0, 0, zb - za], [0, yb - ya, 0], S), "marble", { tint: MARBLE });
  const wallZ = (z, xa, xb, ya, yb, inward) => add(inward > 0 ? sheet([xa, ya, z], [xb - xa, 0, 0], [0, yb - ya, 0], S) : sheet([xa, ya, z], [0, yb - ya, 0], [xb - xa, 0, 0], S), "marble", { tint: MARBLE });
  wallZ(z0, x0, x1, 0, top, 1); wallZ(z1, x0, x1, 0, top, -1);
  { const cuts = [...DOORS].sort((p, q) => p.z - q.z); let z = z0; for (const d of cuts) { wallX(x0, z, d.z - d.w / 2, 0, top, 1); wallX(x0, d.z - d.w / 2, d.z + d.w / 2, d.h, top, 1); z = d.z + d.w / 2; } wallX(x0, z, z1, 0, top, 1); }
  wallX(x1, z0, GATE.z0, 0, top, -1); wallX(x1, GATE.z0, GATE.z1, H, top, -1); wallX(x1, GATE.z1, z1, 0, top, -1);
  for (const [zz, s] of [[GATE.z0, 1], [GATE.z1, -1]]) wallZ(zz, x1, GX0, 0, H, s); add(sheet([x1, H, GATE.z0], [GX0 - x1, 0, 0], [0, 0, GATE.z1 - GATE.z0], S), "marble", { tint: SOFT }); // (the passage: its sides, its ceiling)
  // ---- the front doors: reveals, bronze leaves (panelled, pulls), the transom's glass lit by the day outside, a grille over it
  K.doors = []; for (const d of DOORS) { const D = HALL.wall, za = d.z - d.w / 2, zb = d.z + d.w / 2; K.doors.push({ x: x0, z: d.z, w: d.w });
    wallZ(za, x0 - D, x0, 0, d.h, 1); wallZ(zb, x0 - D, x0, 0, d.h, -1); add(sheet([x0 - D, d.h, za], [D, 0, 0], [0, 0, d.w], S), "marble", { tint: SOFT });
    const lx = x0 - D * 0.55, lw = d.w / 2 - 0.02; for (const s of [-1, 1]) { const mz = d.z + s * (lw / 2 + 0.01); add(box(0.08, d.t, lw, 0.01, 0.2), "metal", { at: [lx, d.t / 2, mz], tint: BRONZE });
        for (const [py, ph] of [[0.25 + (d.t - 0.75) * 0.62 / 2, (d.t - 0.75) * 0.62], [0.25 + (d.t - 0.75) * 0.62 + 0.25 + (d.t - 0.75) * 0.38 / 2, (d.t - 0.75) * 0.38]]) add(box(0.03, ph, lw - 0.3, 0.008, 0.2), "metal", { at: [lx + 0.05, py, mz], tint: [0.42, 0.27, 0.13] });
        add(box(0.05, 0.9, 0.05, 0.02, 0.1), "metal", { at: [lx + 0.12, 1.15, d.z + s * 0.1], tint: [0.9, 0.68, 0.36] }); for (const y of [0.75, 1.55]) add(box(0.1, 0.03, 0.03, 0.01, 0.1), "metal", { at: [lx + 0.07, y, d.z + s * 0.1], tint: [0.9, 0.68, 0.36] }); }
      add(box(0.1, 0.12, d.w, 0.01, 0.2), "metal", { at: [lx, d.t + 0.06, d.z], tint: BRONZE }); add(sheet([lx - 0.04, d.t + 0.12, zb], [0, 0, -d.w], [0, d.h - d.t - 0.12, 0], 0.4), "glow", { tint: [1.55, 1.6, 1.68], ghost: true });
      const nb = Math.round(d.w / 0.25); for (let i = 1; i < nb; i++) add(box(0.04, d.h - d.t - 0.12, 0.025, 0.004, 0.3), "metal", { at: [lx + 0.03, (d.h + d.t + 0.12) / 2, za + d.w * i / nb], tint: BRONZE, ghost: true });
      panel([lx + 0.02, d.t + 0.12, zb], [0, 0, -d.w], [0, d.h - d.t - 0.12, 0], [1.1, 1.15, 1.25]); // (daylight through the transom, into the hall)
      for (const s of [-1, 1]) add(box(0.16, d.h + 0.2, 0.22, 0.01, 0.2), "marble", { at: [x0 + 0.02, (d.h + 0.2) / 2, d.z + s * (d.w / 2 + 0.112)], tint: SOFT }); add(box(0.16, 0.22, d.w + 0.44, 0.01, 0.2), "marble", { at: [x0 + 0.02, d.h + 0.112, d.z], tint: SOFT }); add(box(0.22, 0.12, d.w + 0.7, 0.02, 0.2), "marble", { at: [x0 + 0.11, d.h + 0.28, d.z], tint: SOFT }); }
  // ---- the passage's frame (the hall's side), its sign above (drawn by mazehall.js)
  for (const s of [-1, 1]) add(box(0.16, H + 0.2, 0.24, 0.01, 0.2), "marble", { at: [x1 - 0.02, (H + 0.2) / 2, s < 0 ? GATE.z0 - 0.122 : GATE.z1 + 0.122], tint: SOFT }); add(box(0.16, 0.24, GATE.z1 - GATE.z0 + 0.48, 0.01, 0.2), "marble", { at: [x1 - 0.02, H + 0.122, zc], tint: SOFT }); /* (set back into the wall: their rounded back edges only touched it, and a hairline of the hall showed between, seen from the lobby) */ add(box(0.24, 0.14, GATE.z1 - GATE.z0 + 0.8, 0.02, 0.2), "marble", { at: [x1 - 0.12, H + 0.31, zc], tint: SOFT });
  K.mazeSign = { x: x1 - 0.02, y: H + 1.35, z: zc };
  // ---- skirting, a dado rail, pilasters (on plinths, with capitals), the entablature round the room, a crown at the ceiling
  const runX = (x, s, fn) => { const cuts = x === x0 ? [...DOORS].sort((p, q) => p.z - q.z).map((d) => [d.z - d.w / 2 - 0.22, d.z + d.w / 2 + 0.22]) : [[GATE.z0 - 0.24, GATE.z1 + 0.24]]; let z = z0; for (const [a, b] of cuts) { fn(z, a); z = b; } fn(z, z1); }; void runX;
  for (const [y, hh, d, t] of [[0, 0.32, 0.05, DARK], [0.98, 0.06, 0.04, SOFT]]) { for (const zz of [z0, z1]) add(box(x1 - x0, hh, d, 0.006, 0.3), "marble", { at: [(x0 + x1) / 2, y + hh / 2, zz + (zz === z0 ? d / 2 : -d / 2)], tint: t });
    for (const xx of [x0, x1]) runX(xx, 0, (a, b) => { if (b - a > 0.05) add(box(d, hh, b - a, 0.006, 0.3), "marble", { at: [xx + (xx === x0 ? d / 2 : -d / 2), y + hh / 2, (a + b) / 2], tint: t }); }); }
  const pil = (x, z, nx, nz) => { const along = nx === 0, w = 0.95, d = 0.28; const B = (bw, bh, bd, y, t, r = 0.01) => add(box(along ? bw : bd, bh, along ? bd : bw, r, 0.25), "marble", { at: [x + nx * bd / 2, y + bh / 2, z + nz * bd / 2], tint: t });
    B(w + 0.2, 0.5, d + 0.1, 0, SOFT); B(w, 8.5, d, 0.5, MARBLE); for (let k = -2; k <= 2; k++) add(box(along ? 0.09 : 0.03, 7.9, along ? 0.03 : 0.09, 0.012, 0.25), "marble", { at: [x + nx * (d + 0.005) + (along ? k * 0.17 : 0), 4.75, z + nz * (d + 0.005) + (along ? 0 : k * 0.17)], tint: [0.8, 0.78, 0.74] }); // (fluted)
    B(w + 0.16, 0.18, d + 0.08, 9.0, SOFT); B(w + 0.28, 0.42, d + 0.14, 9.18, SOFT, 0.03); if (along) block(x - w / 2 - 0.1, Math.min(z, z + nz * 0.4), x + w / 2 + 0.1, Math.max(z, z + nz * 0.4)); else block(Math.min(x, x + nx * 0.4), z - w / 2 - 0.1, Math.max(x, x + nx * 0.4), z + w / 2 + 0.1); };
  for (let k = 0; k < 4; k++) { const x = x0 + 2.75 + k * 5.5; /* (three bays a side, a display in each: hallshowgeo.js) */ pil(x, z0, 0, 1); pil(x, z1, 0, -1); }
  for (const s of [-1, 1]) { pil(x0, zc + s * 3.0, 1, 0); pil(x0, zc + s * 7.4, 1, 0); pil(x0, zc + s * 14.6, 1, 0); pil(x1, zc + s * 2.6, -1, 0); pil(x1, zc + s * 9.2, -1, 0); pil(x1, zc + s * 14.6, -1, 0); }
  for (const [y, hh, d, t] of [[9.6, 0.55, 0.12, SOFT], [10.15, 0.75, 0.06, MARBLE], [10.9, 0.12, 0.26, SOFT], [11.02, 0.22, 0.42, SOFT], [11.85, 0.35, 0.16, SOFT]]) { for (const zz of [z0, z1]) add(box(x1 - x0, hh, d, 0.01, 0.3), "marble", { at: [(x0 + x1) / 2, y + hh / 2, zz + (zz === z0 ? d / 2 : -d / 2)], tint: t }); for (const xx of [x0, x1]) add(box(d, hh, z1 - z0 - 0.01, 0.01, 0.3), "marble", { at: [xx + (xx === x0 ? d / 2 : -d / 2), y + hh / 2, zc], tint: t }); }
  K.frieze = { y: 10.52, x0, x1, z0, z1 }; // (the inscription on the frieze above the passage: mazehall.js)
  // ---- the ceiling: plaster coffers round the laylight; the laylight itself, frosted panes in a bronze grid, recessed in a well, lit from above
  { const L = { x0: x0 + 3, x1: x1 - 3, z0: z0 + 3, z1: z1 - 3 }, C = [0.93, 0.92, 0.88], ceil = (a, b, c, d) => add(sheet([a, top, b], [c - a, 0, 0], [0, 0, d - b], 0.45), "paint", { tint: C });
    ceil(x0, z0, x1, L.z0); ceil(x0, L.z1, x1, z1); ceil(x0, L.z0, L.x0, L.z1); ceil(L.x1, L.z0, x1, L.z1);
    const well = 0.8, LY = top + well; add(sheet([L.x0, top, L.z0], [0, well, 0], [L.x1 - L.x0, 0, 0], 0.4), "paint", { tint: C }); add(sheet([L.x0, top, L.z1], [L.x1 - L.x0, 0, 0], [0, well, 0], 0.4), "paint", { tint: C }); add(sheet([L.x0, top, L.z0], [0, 0, L.z1 - L.z0], [0, well, 0], 0.4), "paint", { tint: C }); add(sheet([L.x1, top, L.z0], [0, well, 0], [0, 0, L.z1 - L.z0], 0.4), "paint", { tint: C });
    add(sheet([L.x0, LY, L.z0], [L.x1 - L.x0, 0, 0], [0, 0, L.z1 - L.z0], 0.5), "glow", { tint: [1.5, 1.55, 1.6], ghost: true });
    for (let x = L.x0; x <= L.x1 + 0.01; x += (L.x1 - L.x0) / 16) add(box(0.07, 0.1, L.z1 - L.z0, 0.005, 0.5), "metal", { at: [x, LY - 0.06, (L.z0 + L.z1) / 2], tint: BRONZE, ghost: true });
    for (let z = L.z0; z <= L.z1 + 0.01; z += (L.z1 - L.z0) / 24) add(box(L.x1 - L.x0, 0.1, 0.07, 0.005, 0.5), "metal", { at: [(L.x0 + L.x1) / 2, LY - 0.06, z], tint: BRONZE, ghost: true });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const w = (L.x1 - L.x0) / 4, d = (L.z1 - L.z0) / 4; panel([L.x0 + i * w, LY - 0.02, L.z0 + j * d], [w, 0, 0], [0, 0, d], [0.62, 0.64, 0.68]); }
    add(box(L.x1 - L.x0 + 0.6, 0.22, 0.3, 0.02, 0.3), "paint", { at: [(L.x0 + L.x1) / 2, top - 0.11, L.z0 - 0.15], tint: C }); add(box(L.x1 - L.x0 + 0.6, 0.22, 0.3, 0.02, 0.3), "paint", { at: [(L.x0 + L.x1) / 2, top - 0.11, L.z1 + 0.15], tint: C }); add(box(0.3, 0.22, L.z1 - L.z0, 0.02, 0.3), "paint", { at: [L.x0 - 0.15, top - 0.11, (L.z0 + L.z1) / 2], tint: C }); add(box(0.3, 0.22, L.z1 - L.z0, 0.02, 0.3), "paint", { at: [L.x1 + 0.15, top - 0.11, (L.z0 + L.z1) / 2], tint: C });
    const beams = (a, b, c, d, nx, nz) => { for (let i = 1; i < nx; i++) add(box(0.22, 0.32, d - b, 0.02, 0.3), "paint", { at: [a + (c - a) * i / nx, top - 0.16, (b + d) / 2], tint: C }); for (let j = 1; j < nz; j++) add(box(c - a, 0.32, 0.22, 0.02, 0.3), "paint", { at: [(a + c) / 2, top - 0.16, b + (d - b) * j / nz], tint: C }); };
    beams(x0 + 0.45, z0 + 0.45, x1 - 0.45, L.z0 - 0.3, 11, 2); beams(x0 + 0.45, L.z1 + 0.3, x1 - 0.45, z1 - 0.45, 11, 2); beams(x0 + 0.45, L.z0 - 0.3, L.x0 - 0.3, L.z1 + 0.3, 2, 13); beams(L.x1 + 0.3, L.z0 - 0.3, x1 - 0.45, L.z1 + 0.3, 2, 13); }
  // ---- THE CHASE: a black stone plinth; on it, in bronze, Blinky at Pac-Man's heels, Pac-Man's mouth wide open on a dot (the owner's three: Blinky, Pac, dot)
  { const P = PLINTH, Y = P.y, mx = (P.x0 + P.x1) / 2, mz = (P.z0 + P.z1) / 2; add(box(P.x1 - P.x0 + 0.6, 0.3, P.z1 - P.z0 + 0.6, 0.02, 0.2), "onyx", { at: [mx, 0.15, mz] }); add(box(P.x1 - P.x0, Y - 0.38, P.z1 - P.z0, 0.01, 0.2), "onyx", { at: [mx, 0.3 + (Y - 0.38) / 2, mz] }); add(box(P.x1 - P.x0 + 0.2, 0.08, P.z1 - P.z0 + 0.2, 0.02, 0.2), "onyx", { at: [mx, Y - 0.04, mz] });
    block(P.x0 - 0.3, P.z0 - 0.3, P.x1 + 0.3, P.z1 + 0.3); K.plaque = { x: P.x0 - 0.002, y: 0.82, z: mz };
    const r = 0.85, pz = mz + 0.75, py = Y + r; add(pacHead(r, 0.52), "metal", { at: [mx, py, pz], tint: [0.6, 0.38, 0.14] });
    const dz = pz + r + 0.32; add(ball(0.16, 28, 18), "metal", { at: [mx, py, dz], tint: [0.92, 0.7, 0.36] }); add(turned([[0.015, 0], [0.015, py - Y - 0.14], [0, py - Y - 0.14]], 10), "metal", { at: [mx, Y, dz], tint: [0.3, 0.2, 0.1] }); add(turned([[0.09, 0], [0.09, 0.02], [0.02, 0.04], [0, 0.04]], 16), "metal", { at: [mx, Y, dz], tint: [0.3, 0.2, 0.1] }); // (the dot, on a thin rod: just out of reach)
    const gz = mz - 1.65, lean = 0.07; add(ghostBody(0.82, 2.05), "metal", { at: [mx, Y + 0.02, gz], turn: [lean, 0, 0], tint: [0.4, 0.25, 0.12] }); // Blinky, leaning into the chase, his eyes on Pac-Man
    const ey = 1.42, rot = (y, z) => [y * Math.cos(lean) - z * Math.sin(lean), y * Math.sin(lean) + z * Math.cos(lean)]; for (const s of [-1, 1]) { const [wy, wz] = rot(ey, 0.55), [qy, qz] = rot(ey - 0.05, 0.71); add(ball(1, 20, 14), "metal", { at: [mx + s * 0.3, Y + 0.02 + wy, gz + wz], size: [0.2, 0.27, 0.2], tint: [0.95, 0.76, 0.45] }); add(ball(1, 16, 10), "metal", { at: [mx + s * 0.3, Y + 0.02 + qy, gz + qz], size: [0.11, 0.13, 0.11], tint: [0.12, 0.08, 0.05] }); }
    K.chase = { x: mx, z: mz }; }
  // ---- two benches, left and right of the statue, off the way in (walnut on bronze legs, leather tops); the displays round the walls; where you can walk
  for (const s of [-1, 1]) { const bz = zc + s * 7.2, L2 = 3.2; add(box(L2, 0.06, 0.6, 0.02, 0.2), "leather", { at: [xc, 0.47, bz], tint: [0.32, 0.2, 0.13] }); add(box(L2 + 0.02, 0.08, 0.62, 0.01, 0.2), "walnut", { at: [xc, 0.4, bz], tint: [0.5, 0.27, 0.14] }); for (const q of [-1, 1]) for (const p of [-1, 1]) add(box(0.05, 0.36, 0.05, 0.01, 0.2), "metal", { at: [xc + q * (L2 / 2 - 0.15), 0.18, bz + p * 0.24], tint: BRONZE }); block(xc - L2 / 2 - 0.02, bz - 0.32, xc + L2 / 2 + 0.02, bz + 0.32); }
  buildDisplays(K, HALL, pacHead);
  room(x0, z0, x1, z1); room(x1 - 1, GATE.z0, GX0 + 1.4, GATE.z1); // (the hall; the passage, overlapping both rooms)
  K.room = prev;
}
// a ghost's body, closed underneath (its skirt's points down to y=0): mazehallgeo's shape, made again here at any size
function ghostBody(R, topY) { const pos = [], nor = [], idx = [], A = 48, B = 26, yc = topY - R; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const a = 2 * PI * i / A, hem = 0.16 * (0.5 + 0.5 * Math.cos(8 * a)), s = j / B; let r, y, n; if (s < 0.55) { const q = s / 0.55; y = hem + (yc - hem) * q; r = R * (1 - 0.04 * (1 - q)); n = [Math.cos(a), 0, Math.sin(a)]; } else { const q = (s - 0.55) / 0.45 * PI / 2; y = yc + R * Math.sin(q); r = R * Math.cos(q); n = [Math.cos(q) * Math.cos(a), Math.sin(q), Math.cos(q) * Math.sin(a)]; } pos.push(r * Math.cos(a), y, r * Math.sin(a)); nor.push(...n); if (i < A && j < B) { const p = j * (A + 1) + i, q = p + A + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); } }
  const c = pos.length / 3; pos.push(0, 0.08, 0); nor.push(0, -1, 0); for (let i = 0; i <= A; i++) { const a = 2 * PI * i / A, hem = 0.16 * (0.5 + 0.5 * Math.cos(8 * a)), r = R * 0.96; pos.push(r * Math.cos(a), hem, r * Math.sin(a)); nor.push(0, -1, 0); if (i) idx.push(c, c + i, c + i + 1); }
  return geo(pos, nor, idx); }
// Pac-Man's head: a sphere, his mouth a wedge cut out of it toward +z (m: half its angle), the jaws' flat faces too. (Every face must turn outward: built inside out
// at first, you saw the hollow far side of him, which seemed to turn and follow you round the room: the owner, 2026-12-11.)
export function pacHead(r, m) { const pos = [], nor = [], idx = [], NA = 56, NB = 40;
  for (let j = 0; j <= NB; j++) for (let i = 0; i <= NA; i++) { const lat = PI * j / NB, psi = m + (2 * PI - 2 * m) * i / NA, n = [Math.cos(lat), Math.sin(lat) * Math.sin(psi), Math.sin(lat) * Math.cos(psi)]; pos.push(n[0] * r, n[1] * r, n[2] * r); nor.push(...n); if (i < NA && j < NB) { const p = j * (NA + 1) + i, q = p + NA + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); } }
  for (const s of [1, -1]) { const psi = s > 0 ? m : 2 * PI - m, n = [0, -Math.cos(psi) * s, Math.sin(psi) * s], K = 10, c = pos.length / 3; /* (a jaw: rings out from the middle, for the light) */
    for (let k = 0; k <= K; k++) for (let j = 0; j <= NB; j++) { const lat = PI * j / NB, q = r * k / K; pos.push(Math.cos(lat) * q, Math.sin(lat) * Math.sin(psi) * q, Math.sin(lat) * Math.cos(psi) * q); nor.push(...n); if (k && j) { const a = c + k * (NB + 1) + j, b = a - NB - 1; if (s > 0) idx.push(b - 1, a - 1, a, b - 1, a, b); else idx.push(b - 1, a, a - 1, b - 1, b, a); } } }
  return geo(pos, nor, idx); }
