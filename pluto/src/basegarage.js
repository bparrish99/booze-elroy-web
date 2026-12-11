// The base's rover garage, furnished (the owner, 2026-12-10: "basically an empty rectangle ... various garage-style stuff, maybe a small screen for maintenance
// readouts and things, toolchests, random crap. Busy but not slovenly"). A working bay kept by professionals: everything has a place, some of it out being used.
// The building itself (walls, windows, doors, lights, the hoist, lockers, wheel rack, charger) is basegeo.js's; this is what fills it. Around the room:
// west wall (x0): oil drums on a spill pallet, the workbench (pegboard, vise, grinder, a hub being serviced), the big red tool chest, (the wheel rack), a compressor;
// back wall (z0): the suit-up bench under a helmet shelf, (the lockers), the door, the checklist board, first aid, a shop vac and bins;
// east wall (x1): the battery cabinet, a tool cart, the charger's power box with conduit, a parts rack, a small-parts cabinet, coolant drums, the welding cart;
// the bay: the service cart with the rover's readout, a creeper, chocks, a floor jack, a hose reel from the ceiling, bollards at the big door, cable trays overhead.
// Deterministic: no Math.random (the bake must match what's drawn).
import { box, turned, tube, ball } from "./shapes.js";
import { roomKit } from "./baselab.js";

const PI = Math.PI, RED = [0.62, 0.06, 0.05], YEL = [0.8, 0.6, 0.05], BLK = [0.06, 0.06, 0.07], STEEL = [0.55, 0.56, 0.58], FRAME = [0.3, 0.31, 0.33], DARK = [0.12, 0.12, 0.13],
  BLUE = [0.1, 0.22, 0.5], GREEN = [0.14, 0.3, 0.18], WOOD = [0.55, 0.38, 0.22], WHITE = [0.85, 0.86, 0.86];

export function buildGarage({ add, block, bulb, panel, gb, G }) {
  const { card, cable } = roomKit({ add, block, panel, seats: [] }, { x: 0, z: 0, R: 1 }), { x0, x1, z0, z1, H } = G, cx = G.park[0];
  let seed = 23; const rr = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const B = (w, h, d, x, y, z, m, tint, o = {}) => add(box(w, h, d, o.r ?? Math.min(0.008, w / 4, h / 4, d / 4), o.st ?? 0.25), m, { at: [x, y, z], tint, turn: o.turn, ghost: o.ghost });
  const cyl = (r, h, x, y, z, m, tint, o = {}) => add(turned([[0, 0], [r, 0], [r, h], [0, h]], o.n ?? 20), m, { at: [x, y, z], tint, turn: o.turn, ghost: o.ghost });
  // a sign or screen flat on a wall: n its facing ([x, z]), centred at (x, y, z)
  const sign = (cell, x, y, z, n, w, h, m = "labels") => card(m, cell, [x + n[0] * 0.012, y, z + n[1] * 0.012], [n[1], 0, -n[0]], [0, 1, 0], w, h);
  const drawers = (w, h, x, y0, z, n, rows, tint, face) => { // drawer fronts with handles on a cabinet's face ([x, z] its middle, n its facing)
    const rw = [n[1], -n[0]]; for (let i = 0; i < rows.length; i++) { const [y, dh] = rows[i]; B(n[0] ? 0.012 : w - 0.03, dh - 0.012, n[0] ? w - 0.03 : 0.012, x + n[0] * 0.006, y0 + y + dh / 2, z + n[1] * 0.006, "paint", face || tint);
      B(n[0] ? 0.02 : w * 0.6, 0.018, n[0] ? w * 0.6 : 0.02, x + n[0] * 0.022, y0 + y + dh - 0.04, z + n[1] * 0.022, "metal", STEEL); } void rw; };

  // ---- the west wall
  // oil drums on a yellow spill pallet in the corner, a hand pump in one; LUBRICANTS over them
  { const px = x0 + 0.62, pz = z0 + 1.05; B(1.0, 0.14, 1.5, px, 0.07, pz, "paint", YEL); for (let i = 0; i < 5; i++) B(0.98, 0.004, 0.04, px, 0.142, pz - 0.6 + i * 0.3, "paint", BLK);
    for (const [dz, t] of [[-0.36, BLUE], [0.36, [0.08, 0.08, 0.09]]]) { cyl(0.29, 0.88, px, 0.14, pz + dz, "paint", t); for (const y of [0.3, 0.6]) add(turned([[0.295, 0], [0.3, 0.01], [0.295, 0.025]], 24), "paint", { at: [px, 0.14 + y, pz + dz], tint: t.map((v) => v * 0.8) }); cyl(0.04, 0.02, px + 0.12, 1.02, pz + dz - 0.1, "metal", STEEL); }
    add(tube([[px - 0.05, 1.0, pz - 0.36], [px - 0.05, 1.32, pz - 0.36]], 0.025, 1, false, 8), "metal", { tint: STEEL }); B(0.32, 0.05, 0.05, px + 0.05, 1.34, pz - 0.36, "paint", RED); add(tube([[px - 0.05, 1.25, pz - 0.36], [px - 0.25, 1.15, pz - 0.2], [px - 0.3, 0.95, pz - 0.05]], 0.012, 12, false, 6), "paint", { tint: BLK });
    sign("gLube", x0, 1.75, pz, [1, 0], 0.7, 0.35); block(x0, z0, x0 + 1.15, pz + 0.8); gb(x0, z0, x0 + 1.15, pz + 0.8); }
  // the workbench: a steel frame, a butcher-block top, a red drawer unit and bins under it; pegboard between the windows; a strip light under a shelf
  { const bx = x0 + 0.42, b0 = 14.75, b1 = 19.65, bm = (b0 + b1) / 2, TOP = 0.92;
    B(0.76, 0.06, b1 - b0, bx, TOP - 0.03, bm, "paint", WOOD); for (const z of [b0 + 0.05, bm, b1 - 0.05]) for (const dx of [-0.33, 0.33]) B(0.05, TOP - 0.06, 0.05, bx + dx, (TOP - 0.06) / 2, z, "paint", FRAME); B(0.7, 0.03, b1 - b0 - 0.1, bx, 0.22, bm, "paint", FRAME);
    B(0.66, 0.78, 0.6, bx, 0.47, b0 + 0.42, "paint", RED); drawers(0.6, 0.78, bx + 0.33, 0.08, b0 + 0.42, [1, 0], [[0, 0.24], [0.24, 0.2], [0.44, 0.16], [0.6, 0.14]], RED);
    for (let i = 0; i < 6; i++) { const z = b0 + 1.0 + i * 0.55, t = [BLUE, RED, YEL, BLUE, [0.2, 0.2, 0.22], RED][i]; B(0.36, 0.17, 0.42, bx + 0.12, 0.33, z, "paint", t); }
    // the backsplash: a low shelf of parts bins under the window, the pegboard between the windows, a light under it
    B(0.22, 0.02, 1.4, x0 + 0.12, 1.22, 15.5, "paint", FRAME); for (let i = 0; i < 7; i++) B(0.15, 0.1, 0.17, x0 + 0.12, 1.28, 14.9 + i * 0.2, "paint", [BLUE, YEL, RED, BLUE, [0.2, 0.2, 0.22], YEL, BLUE][i]);
    const p0 = 16.42, p1 = 18.1, pm = (p0 + p1) / 2; B(0.025, 1.45, p1 - p0, x0 + 0.02, 1.68, pm, "paint", [0.24, 0.25, 0.27]); for (let y = 1.0; y < 2.38; y += 0.06) for (let z = p0 + 0.04; z < p1 - 0.03; z += 0.06) if ((y * 100 + z * 77) % 3 < 1) B(0.004, 0.008, 0.008, x0 + 0.034, y, z, "paint", BLK, { r: 0.001 });
    // the tools on it: wrenches graded by size, screwdrivers, two hammers, pliers, a saw; each in its painted outline
    const tool = (y, z, l, w, t, a = 0) => { B(0.004, l + 0.02, w + 0.02, x0 + 0.034, y, z, "paint", [0.85, 0.86, 0.86], { turn: [a, 0, 0] }); B(0.02, l, w, x0 + 0.05, y, z, "metal", t, { turn: [a, 0, 0] }); };
    for (let i = 0; i < 8; i++) tool(2.05, p0 + 0.14 + i * 0.09, 0.14 + i * 0.022, 0.022, STEEL);
    for (let i = 0; i < 6; i++) { tool(1.68, p0 + 0.12 + i * 0.07, 0.1, 0.012, STEEL); B(0.03, 0.1, 0.028, x0 + 0.055, 1.6, p0 + 0.12 + i * 0.07, "paint", [RED, YEL, BLUE][i % 3]); }
    for (const [z, a] of [[p0 + 0.62, 0.0], [p0 + 0.8, 0.0]]) { tool(1.7, z, 0.28, 0.026, [0.25, 0.18, 0.1], a); B(0.04, 0.05, 0.12, x0 + 0.06, 1.85, z, "metal", STEEL); }
    for (const z of [p0 + 1.0, p0 + 1.12]) { tool(1.72, z - 0.02, 0.2, 0.012, STEEL, 0.18); tool(1.72, z + 0.02, 0.2, 0.012, STEEL, -0.18); B(0.03, 0.09, 0.03, x0 + 0.06, 1.6, z, "paint", RED); }
    tool(1.35, pm + 0.35, 0.05, 0.5, STEEL); tool(1.4, pm - 0.35, 0.03, 0.4, [0.7, 0.55, 0.1]);
    B(0.12, 0.03, p1 - p0 + 0.1, x0 + 0.08, 2.43, pm, "paint", FRAME); for (let i = 0; i < 4; i++) cyl(0.045, 0.14, x0 + 0.08, 2.445, p0 + 0.2 + i * 0.42, "paint", [YEL, BLUE, RED, WHITE][i], { n: 12 });
    B(0.06, 0.03, 1.3, x0 + 0.1, 2.38, pm, "paint", WHITE); B(0.03, 0.01, 1.2, x0 + 0.1, 2.36, pm, "glow", [1.5, 1.45, 1.35], { ghost: true }); bulb(x0 + 0.3, 2.2, pm, [0.25, 0.24, 0.22], 0.1);
    // on the bench: a vise, a bench grinder, a wheel hub being serviced with its parts laid out, a torque wrench, a rag, a mug, a tablet
    { const vz = b1 - 0.3; B(0.16, 0.1, 0.12, bx + 0.25, TOP + 0.05, vz, "paint", BLUE); B(0.14, 0.09, 0.03, bx + 0.25, TOP + 0.14, vz - 0.07, "paint", BLUE); B(0.14, 0.09, 0.03, bx + 0.25, TOP + 0.14, vz + 0.05, "paint", BLUE); add(tube([[bx + 0.36, TOP + 0.08, vz], [bx + 0.5, TOP + 0.08, vz]], 0.008, 1, false, 6), "metal", { tint: STEEL }); B(0.012, 0.012, 0.12, bx + 0.5, TOP + 0.08, vz, "metal", STEEL); }
    { const gz = b1 - 0.95; B(0.14, 0.04, 0.22, bx, TOP + 0.02, gz, "paint", DARK); cyl(0.06, 0.16, bx, TOP + 0.1, gz, "paint", [0.22, 0.4, 0.3], { turn: [PI / 2, 0, 0] }); for (const s of [-1, 1]) { cyl(0.075, 0.025, bx, TOP + 0.1, gz + s * 0.12, "paint", [0.55, 0.55, 0.5], { turn: [PI / 2, 0, 0], n: 16 }); cyl(0.085, 0.05, bx, TOP + 0.1, gz + s * 0.13, "metal", FRAME, { turn: [PI / 2, 0, 0], n: 16 }); } }
    { const hz = 17.5; add(turned([[0, 0], [0.17, 0], [0.17, 0.05], [0.09, 0.07], [0.06, 0.14], [0, 0.14]], 24), "metal", { at: [bx + 0.05, TOP, hz], tint: [0.45, 0.46, 0.48] }); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; cyl(0.008, 0.03, bx + 0.05 + Math.cos(a) * 0.12, TOP + 0.05, hz + Math.sin(a) * 0.12, "metal", STEEL, { n: 6 }); }
      for (let i = 0; i < 6; i++) cyl(0.012, 0.012, bx - 0.15 + (i % 3) * 0.04, TOP, hz + 0.3 + Math.floor(i / 3) * 0.04, "metal", STEEL, { n: 6 }); B(0.22, 0.015, 0.14, bx - 0.12, TOP + 0.008, hz + 0.32, "paint", [0.35, 0.36, 0.38]);
      add(turned([[0.06, 0], [0.07, 0.005], [0.07, 0.02], [0.06, 0.025], [0.045, 0.02], [0.045, 0.005]], 20), "paint", { at: [bx - 0.12, TOP, hz - 0.32], tint: BLK });
      add(tube([[bx + 0.2, TOP + 0.015, hz - 0.65], [bx - 0.15, TOP + 0.015, hz - 0.35]], 0.011, 1, false, 6), "metal", { tint: STEEL }); B(0.06, 0.03, 0.04, bx + 0.22, TOP + 0.015, hz - 0.67, "paint", BLK, { turn: [0, 0.7, 0] });
      B(0.28, 0.012, 0.2, bx - 0.1, TOP + 0.006, hz - 0.85, "paint", [0.55, 0.12, 0.1], { turn: [0, 0.3, 0] }); }
    add(turned([[0, 0], [0.04, 0], [0.042, 0.1], [0, 0.1]], 14), "paint", { at: [bx + 0.15, TOP, 15.85], tint: [0.85, 0.85, 0.82] }); B(0.2, 0.012, 0.28, bx - 0.02, TOP + 0.006, 16.3, "paint", BLK, { turn: [0, -0.2, 0] });
    block(x0, b0 - 0.05, x0 + 0.85, b1 + 0.05); gb(x0, b0 - 0.05, x0 + 0.85, b1 + 0.05); }
  // the big red tool chest between the windows: a roller cabinet, a top chest, its lid closed; a parts tray on top
  { const tz = 20.75, tx = x0 + 0.35, W = 1.5; B(0.6, 0.98, W, tx, 0.11 + 0.49, tz, "paint", RED); B(0.58, 0.92, W - 0.04, tx, 1.11 + 0.46, tz, "paint", RED);
    for (const dz of [-0.6, 0.6]) for (const dx of [-0.22, 0.22]) { cyl(0.05, 0.03, tx + dx, 0.05, tz + dz, "paint", BLK, { turn: [0, 0, PI / 2], n: 12 }); B(0.05, 0.04, 0.05, tx + dx, 0.09, tz + dz, "metal", STEEL); }
    drawers(W - 0.04, 0.98, tx + 0.3, 0.13, tz, [1, 0], [[0, 0.3], [0.3, 0.22], [0.52, 0.16], [0.68, 0.14], [0.82, 0.12]], RED);
    drawers(W - 0.08, 0.92, tx + 0.29, 1.14, tz, [1, 0], [[0, 0.16], [0.16, 0.13], [0.29, 0.11], [0.4, 0.1], [0.5, 0.1], [0.6, 0.1]], RED);
    B(0.6, 0.012, W, tx, 1.11, tz, "metal", STEEL); B(0.54, 0.16, W - 0.1, tx - 0.01, 1.83 + 0.06, tz, "paint", [0.5, 0.05, 0.04]); B(0.03, 0.02, 0.5, tx + 0.29, 1.93, tz, "metal", STEEL);
    B(0.3, 0.05, 0.4, tx, 2.0, tz - 0.4, "paint", FRAME); for (let i = 0; i < 4; i++) cyl(0.015, 0.03, tx - 0.08 + (i % 2) * 0.12, 2.025, tz - 0.48 + Math.floor(i / 2) * 0.14, "metal", STEEL, { n: 6 });
    block(x0, tz - W / 2 - 0.05, x0 + 0.7, tz + W / 2 + 0.05); gb(x0, tz - W / 2 - 0.05, x0 + 0.7, tz + W / 2 + 0.05); }
  // the compressor in the corner by the big door: a red tank on feet, its motor and pump, a gauge; its hose on a reel on the wall
  { const kx = x0 + 0.45, kz = 25.0; cyl(0.26, 1.1, kx, 0.42, kz - 0.55, "paint", RED, { turn: [PI / 2, 0, 0] }); for (const s of [-1, 1]) add(ball(0.26, 20, 10).scale(1, 1, 0.4), "paint", { at: [kx, 0.42, kz + s * 0.55], tint: RED }); for (const s of [-1, 1]) B(0.36, 0.17, 0.06, kx, 0.085, kz + s * 0.35, "paint", FRAME);
    cyl(0.12, 0.32, kx, 0.7, kz + 0.2, "paint", [0.2, 0.21, 0.23], { turn: [0, 0, PI / 2] }); B(0.2, 0.22, 0.22, kx, 0.79, kz - 0.25, "paint", [0.2, 0.21, 0.23]); add(turned([[0, 0], [0.05, 0], [0.05, 0.02], [0, 0.02]], 14), "paint", { at: [kx + 0.27, 0.6, kz - 0.4], turn: [0, 0, -PI / 2], tint: WHITE });
    const ry = 1.75; cyl(0.2, 0.18, x0 + 0.03, ry, kz - 0.1, "paint", YEL, { turn: [0, 0, -PI / 2] }); for (let i = 0; i < 5; i++) add(turned([[0.17, 0], [0.19, 0.015], [0.17, 0.03]], 24), "paint", { at: [x0 + 0.06 + i * 0.03, ry, kz - 0.1], turn: [0, 0, -PI / 2], tint: [0.85, 0.65, 0.08] });
    add(tube([[x0 + 0.12, ry - 0.19, kz - 0.1], [x0 + 0.22, 1.2, kz - 0.25], [x0 + 0.3, 0.95, kz - 0.42]], 0.012, 12, false, 6), "paint", { tint: [0.85, 0.65, 0.08] }); B(0.05, 0.12, 0.04, x0 + 0.3, 0.9, kz - 0.42, "metal", STEEL);
    block(x0, kz - 0.75, x0 + 0.8, z1); gb(x0, kz - 0.75, x0 + 0.8, z1); }

  // ---- the back wall (z0), beside the lockers: the suit-up bench under a shelf of helmets; boots under it
  { const sx = 25.65, sz = z0 + 0.32; B(1.4, 0.05, 0.38, sx, 0.46, sz, "paint", WOOD); for (const dx of [-0.6, 0.6]) B(0.05, 0.44, 0.34, sx + dx, 0.22, sz, "paint", FRAME);
    B(1.4, 0.03, 0.32, sx, 1.62, z0 + 0.17, "paint", FRAME); for (const dx of [-0.6, 0.6]) B(0.03, 0.18, 0.3, sx + dx, 1.53, z0 + 0.16, "paint", FRAME);
    for (let i = 0; i < 3; i++) { const hx = sx - 0.45 + i * 0.45; add(ball(0.15, 20, 14), "white", { at: [hx, 1.79, z0 + 0.18] }); add(ball(0.152, 20, 14, 0, 2 * PI, 0.35, 1.0).scale(1, 1, 1), "metal", { at: [hx, 1.8, z0 + 0.19], tint: [0.75, 0.55, 0.15], turn: [-PI / 2, 0, 0] }); add(turned([[0.13, 0], [0.155, 0.01], [0.155, 0.05], [0.13, 0.06]], 20), "paint", { at: [hx, 1.62, z0 + 0.18], tint: [0.4, 0.41, 0.43] }); }
    for (let i = 0; i < 2; i++) for (const s of [-1, 1]) B(0.12, 0.14, 0.28, sx - 0.3 + i * 0.5 + s * 0.08, 0.07, sz + 0.02, "paint", [0.85, 0.85, 0.83]);
    sign("gHelm", sx, 2.15, z0, [0, 1], 1.2, 0.3); block(sx - 0.72, z0, sx + 0.72, z0 + 0.55); }
  // beside the door: the checklist board, first aid, a clock; a shop vac, a rag bin and a trash can in the corner
  { sign("gCheck", 32.75, 1.6, z0, [0, 1], 1.0, 0.5); B(1.06, 0.56, 0.02, 32.75, 1.6, z0 + 0.008, "metal", [0.7, 0.71, 0.73]);
    B(0.34, 0.26, 0.1, 34.15, 1.55, z0 + 0.05, "white"); B(0.07, 0.18, 0.004, 34.15, 1.55, z0 + 0.102, "paint", [0.75, 0.06, 0.05]); B(0.18, 0.07, 0.004, 34.15, 1.55, z0 + 0.102, "paint", [0.75, 0.06, 0.05]);
    add(turned([[0, 0], [0.16, 0], [0.16, 0.03], [0, 0.03]], 24), "paint", { at: [35.2, 2.45, z0 + 0.02], turn: [PI / 2, 0, 0], tint: WHITE }); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; B(0.01, 0.025, 0.004, 35.2 + Math.sin(a) * 0.13, 2.45 + Math.cos(a) * 0.13, z0 + 0.052, "paint", BLK, { turn: [0, 0, -a] }); }
    B(0.012, 0.09, 0.004, 35.2 + 0.03, 2.45 + 0.03, z0 + 0.055, "paint", BLK, { turn: [0, 0, -0.8] }); B(0.012, 0.12, 0.004, 35.2 - 0.04, 2.45 + 0.04, z0 + 0.057, "paint", BLK, { turn: [0, 0, 0.75] });
    cyl(0.2, 0.42, 34.95, 0, z0 + 0.4, "paint", YEL); add(turned([[0, 0], [0.2, 0], [0.18, 0.08], [0, 0.1]], 20), "paint", { at: [34.95, 0.42, z0 + 0.4], tint: BLK }); add(tube([[35.1, 0.48, z0 + 0.45], [35.3, 0.7, z0 + 0.5], [35.35, 0.2, z0 + 0.62], [35.2, 0.02, z0 + 0.8]], 0.02, 20, false, 8), "paint", { tint: BLK });
    cyl(0.22, 0.6, 35.85, 0, z0 + 0.32, "paint", RED); add(turned([[0, 0], [0.23, 0], [0.2, 0.06], [0, 0.07]], 20), "paint", { at: [35.85, 0.6, z0 + 0.32], tint: RED });
    cyl(0.2, 0.62, 36.2, 0, z0 + 0.8, "paint", [0.35, 0.36, 0.38]);
    block(34.7, z0, x1, z0 + 1.05); gb(34.7, z0, x1, z0 + 1.05); }

  // ---- the east wall (x1)
  // the battery cabinet in the corner: a steel rack of packs, a green light on each; BATTERY STORAGE over it
  { const bx = x1 - 0.32, z0b = 12.35, z1b = 14.55, bm = (z0b + z1b) / 2; for (const z of [z0b, z1b]) for (const dx of [-0.25, 0.25]) B(0.04, 2.0, 0.04, bx + dx, 1.0, z, "paint", FRAME);
    for (const y of [0.08, 0.68, 1.28, 1.88]) B(0.56, 0.04, z1b - z0b, bx, y, bm, "paint", FRAME);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const y = 0.1 + j * 0.6, z = z0b + 0.32 + i * 0.52; B(0.46, 0.36, 0.42, bx, y + 0.18, z, "paint", [0.16, 0.17, 0.19]); B(0.01, 0.05, 0.3, bx - 0.235, y + 0.28, z, "paint", YEL); B(0.008, 0.02, 0.02, bx - 0.236, y + 0.14, z + 0.12, "glow", (i + j) % 5 === 3 ? [2.2, 1.2, 0.1] : [0.2, 2.2, 0.5], { ghost: true }); }
    sign("gBatt", x1, 2.35, bm, [-1, 0], 1.2, 0.4); block(x1 - 0.65, z0b - 0.05, x1, z1b + 0.05); gb(x1 - 0.65, z0b - 0.05, x1, z1b + 0.05); }
  // a blue rolling tool cart under the window: three trays, a few tools out on top
  { const tx = x1 - 0.45, tz = 15.5; for (const y of [0.25, 0.55, 0.88]) B(0.48, 0.1, 0.8, tx, y, tz, "paint", BLUE); for (const dx of [-0.21, 0.21]) for (const dz of [-0.37, 0.37]) { B(0.03, 0.85, 0.03, tx + dx, 0.5, tz + dz, "paint", BLUE); cyl(0.035, 0.02, tx + dx, 0.06, tz + dz, "paint", BLK, { turn: [0, 0, PI / 2], n: 10 }); }
    add(tube([[tx - 0.27, 0.95, tz - 0.3], [tx - 0.34, 0.95, tz - 0.3], [tx - 0.34, 0.95, tz + 0.3], [tx - 0.27, 0.95, tz + 0.3]], 0.012, 12, false, 6), "metal", { tint: STEEL });
    for (let i = 0; i < 4; i++) B(0.03, 0.015, 0.18 + i * 0.03, tx - 0.1 + i * 0.06, 0.94, tz - 0.1, "metal", STEEL); B(0.1, 0.06, 0.16, tx + 0.1, 0.96, tz + 0.2, "paint", YEL); cyl(0.035, 0.09, tx + 0.12, 0.93, tz + 0.2 - 0.25, "paint", RED, { n: 10 });
    block(tx - 0.3, tz - 0.45, x1, tz + 0.45); gb(tx - 0.3, tz - 0.45, x1, tz + 0.45); }
  // the charger's power: a grey distribution box on the wall, conduit up to the ceiling, DANGER HIGH VOLTAGE; its cable to the post under a yellow-and-black cable guard
  { const ez = 17.25; B(0.2, 0.8, 0.6, x1 - 0.1, 1.0, ez, "paint", [0.6, 0.61, 0.63]); B(0.01, 0.74, 0.54, x1 - 0.205, 1.0, ez, "paint", [0.66, 0.67, 0.69]); B(0.02, 0.1, 0.03, x1 - 0.215, 1.0, ez + 0.22, "metal", STEEL); B(0.012, 0.1, 0.14, x1 - 0.212, 1.25, ez - 0.12, "paint", [0.75, 0.6, 0.05]);
    for (const dz of [-0.15, 0.15]) add(tube([[x1 - 0.1, 1.4, ez + dz], [x1 - 0.1, H - 0.08, ez + dz]], 0.03, 1, false, 8), "metal", { tint: [0.6, 0.61, 0.63] });
    sign("gVolt", x1, 1.85, ez, [-1, 0], 0.84, 0.28); add(tube([[x1 - 0.1, 0.6, ez], [x1 - 0.12, 0.05, ez], [x1 - 0.3, 0.02, ez]], 0.03, 10, false, 8), "metal", { tint: [0.6, 0.61, 0.63] });
    const gx0 = cx + 3.5, gx1 = x1 - 0.3; B(gx1 - gx0, 0.045, 0.3, (gx0 + gx1) / 2, 0.022, ez, "paint", BLK); for (let x = gx0 + 0.2; x < gx1 - 0.1; x += 0.4) B(0.18, 0.004, 0.08, x, 0.046, ez, "paint", YEL, { turn: [0, 0.6, 0] });
    block(x1 - 0.25, ez - 0.35, x1, ez + 0.35); }
  // a tall steel parts rack between the windows: bins with labels, boxed spares, a spool of cable; then a small-parts cabinet under the next window
  { const sx = x1 - 0.33, z0s = 19.9, z1s = 21.6, sm = (z0s + z1s) / 2; for (const z of [z0s, z1s]) for (const dx of [-0.24, 0.24]) B(0.035, 2.3, 0.035, sx + dx, 1.15, z, "paint", BLUE);
    for (const y of [0.08, 0.62, 1.16, 1.7, 2.24]) B(0.52, 0.03, z1s - z0s, sx, y, sm, "paint", [0.6, 0.6, 0.62]);
    for (let j = 0; j < 4; j++) { let z = z0s + 0.06; while (z < z1s - 0.25) { const u = rr(), w = j === 1 ? 0.2 : 0.3 + Math.floor(u * 3) * 0.12; if (z + w > z1s - 0.05) break; const y = 0.1 + j * 0.54;
      if (j === 1) { B(0.4, 0.16, w - 0.02, sx, y + 0.08, z + w / 2, "paint", [BLUE, YEL, RED, [0.2, 0.2, 0.22]][Math.floor(u * 4)]); B(0.004, 0.04, w * 0.6, sx - 0.202, y + 0.11, z + w / 2, "paint", WHITE); }
      else if (j === 3 && z > sm) { cyl(0.18, 0.3, sx, y + 0.18, z + 0.2, "paint", [0.75, 0.45, 0.15], { turn: [0, 0, PI / 2] }); add(turned([[0.2, 0], [0.22, 0.01], [0.2, 0.02]], 20), "paint", { at: [sx - 0.16, y + 0.18, z + 0.2], turn: [0, 0, PI / 2], tint: BLK }); add(turned([[0.2, 0], [0.22, 0.01], [0.2, 0.02]], 20), "paint", { at: [sx + 0.14, y + 0.18, z + 0.2], turn: [0, 0, PI / 2], tint: BLK }); z += 0.5; continue; }
      else { const h = 0.22 + Math.floor(u * 7) % 3 * 0.08; B(0.44, h, w - 0.03, sx, y + h / 2, z + w / 2, "paint", [[0.7, 0.55, 0.32], [0.62, 0.48, 0.28], [0.8, 0.8, 0.78]][Math.floor(u * 9) % 3]); B(0.004, 0.06, 0.1, sx - 0.222, y + h * 0.6, z + w / 2, "paint", WHITE); } z += w; } }
    block(sx - 0.3, z0s - 0.05, x1, z1s + 0.05); gb(sx - 0.3, z0s - 0.05, x1, z1s + 0.05);
    const cz = 22.5, ccx = x1 - 0.27; B(0.5, 1.0, 1.4, ccx, 0.5, cz, "paint", [0.32, 0.38, 0.46]); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { B(0.01, 0.1, 0.31, ccx - 0.252, 0.12 + j * 0.115, cz - 0.51 + i * 0.34, "paint", [0.38, 0.44, 0.52]); B(0.012, 0.015, 0.1, ccx - 0.262, 0.15 + j * 0.115, cz - 0.51 + i * 0.34, "metal", STEEL); B(0.004, 0.03, 0.08, ccx - 0.259, 0.1 + j * 0.115, cz - 0.51 + i * 0.34, "paint", WHITE); }
    B(0.3, 0.12, 0.4, ccx, 1.06, cz - 0.3, "paint", [0.2, 0.2, 0.22]); for (let i = 0; i < 6; i++) B(0.08, 0.04, 0.1, ccx - 0.08 + (i % 2) * 0.12, 1.14, cz - 0.42 + Math.floor(i / 2) * 0.12, "paint", [RED, YEL, BLUE][i % 3]); cyl(0.09, 0.05, ccx, 1.0, cz + 0.4, "paint", [0.7, 0.4, 0.12], { turn: [0, 0, PI / 2] });
    block(ccx - 0.3, cz - 0.75, x1, cz + 0.75); gb(ccx - 0.3, cz - 0.75, x1, cz + 0.75); }
  // coolant drums on a spill pallet (COOLANT over them), and the welding cart, its two cylinders chained to the wall
  { const px = x1 - 0.55, pz = 24.0; B(1.0, 0.14, 1.4, px, 0.07, pz, "paint", YEL); for (const [dz, t] of [[-0.33, [0.1, 0.4, 0.2]], [0.33, BLUE]]) cyl(0.28, 0.86, px, 0.14, pz + dz, "paint", t);
    sign("gCool", x1, 1.4, pz, [-1, 0], 0.6, 0.3); block(px - 0.5, pz - 0.72, x1, pz + 0.72); gb(px - 0.5, pz - 0.72, x1, pz + 0.72);
    const wx = x1 - 0.4, wz = 25.35; B(0.45, 0.05, 0.6, wx, 0.25, wz, "paint", [0.35, 0.36, 0.38]); B(0.45, 0.05, 0.6, wx, 0.75, wz, "paint", [0.35, 0.36, 0.38]); for (const dz of [-0.28, 0.28]) B(0.03, 0.75, 0.03, wx - 0.2, 0.62, wz + dz, "paint", FRAME);
    B(0.38, 0.32, 0.5, wx, 0.94, wz, "paint", [0.12, 0.3, 0.55]); B(0.005, 0.1, 0.16, wx - 0.192, 1.0, wz - 0.1, "paint", BLK); for (let i = 0; i < 2; i++) cyl(0.022, 0.02, wx - 0.2, 0.92, wz + 0.08 + i * 0.08, "paint", BLK, { turn: [0, 0, PI / 2], n: 10 });
    for (const [dz, t] of [[-0.12, [0.2, 0.4, 0.25]], [0.14, [0.55, 0.56, 0.58]]]) { cyl(0.11, 1.25, x1 - 0.13, 0, wz + dz, "paint", t); add(turned([[0.11, 0], [0.08, 0.08], [0.03, 0.12], [0, 0.12]], 16), "paint", { at: [x1 - 0.13, 1.25, wz + dz], tint: t }); cyl(0.025, 0.08, x1 - 0.13, 1.37, wz + dz, "metal", [0.7, 0.6, 0.3], { n: 8 }); }
    for (let i = 0; i < 8; i++) B(0.012, 0.025, 0.04, x1 - 0.25, 0.95, wz - 0.25 + i * 0.07, "metal", STEEL, { turn: [i % 2 ? 0.8 : -0.8, 0, 0] });
    add(tube([[wx, 1.1, wz + 0.2], [wx - 0.1, 1.2, wz + 0.1], [wx - 0.25, 0.9, wz - 0.1], [wx - 0.2, 0.6, wz - 0.25], [wx - 0.1, 0.4, wz - 0.3]], 0.012, 20, false, 6), "paint", { tint: BLK }); B(0.04, 0.04, 0.2, wx - 0.1, 0.38, wz - 0.3, "paint", [0.2, 0.2, 0.22], { turn: [0.6, 0, 0] });
    block(wx - 0.3, wz - 0.4, x1, z1); gb(wx - 0.3, wz - 0.4, x1, z1); }

  // ---- by the big door: ROVER BAY 1 over it, the speed limit beside it, yellow bollards guarding its sides; a stack of cones
  sign("gSign", cx, 3.98, z1, [0, -1], 2.7, 0.45); sign("gSpeed", 25.55, 1.75, z1, [0, -1], 0.6, 0.3);
  for (const x of [G.dx0 - 0.35, G.dx1 + 0.35]) { cyl(0.1, 1.0, x, 0, z1 - 0.45, "paint", YEL, { n: 16 }); add(turned([[0.1, 0], [0.1, 0.02], [0.06, 0.07], [0, 0.08]], 16), "paint", { at: [x, 1.0, z1 - 0.45], tint: YEL }); for (const y of [0.6, 0.8]) cyl(0.102, 0.06, x, y, z1 - 0.45, "paint", BLK, { n: 16 }); block(x - 0.13, z1 - 0.58, x + 0.13, z1 - 0.32); gb(x - 0.13, z1 - 0.58, x + 0.13, z1 - 0.32); }
  for (let i = 0; i < 4; i++) { add(turned([[0.17, 0], [0.17, 0.03], [0.11, 0.03], [0.03, 0.62], [0, 0.62]], 16), "paint", { at: [25.9, i * 0.07, z1 - 0.6], tint: [0.95, 0.35, 0.05] }); } for (const y of [0.3, 0.45]) add(turned([[0.066, 0], [0.08, 0], [0.068, 0.07], [0.055, 0.07]], 16), "paint", { at: [25.9, y, z1 - 0.6], tint: WHITE });
  block(25.7, z1 - 0.8, 26.1, z1 - 0.4); gb(25.7, z1 - 0.8, 26.1, z1 - 0.4);

  // ---- in the bay
  // the service cart: the rover's readout on a screen on its arm, a keyboard, a scanner in a holster, its lead coiled on a hook
  { const sx = 26.55, sz = 16.7, ya = Math.atan2(0.62, -0.78), n = [0.62, -0.78], t = [n[1], -n[0]], at = (a, b, y) => [sx + t[0] * a + n[0] * b, y, sz + t[1] * a + n[1] * b], turn = [0, ya - PI / 2, 0], o = (y, w, h, d, a, b, m, tint) => add(box(w, h, d, Math.min(0.008, w / 4, h / 4, d / 4), 0.25), m, { at: at(a, b, y), turn, tint });
    void turn; for (const y of [0.18, 0.82]) add(box(0.7, 0.05, 0.5, 0.008, 0.25), "paint", { at: at(0, 0, y), turn: [0, -Math.atan2(t[1], t[0]), 0], tint: [0.35, 0.36, 0.38] });
    for (const a of [-0.32, 0.32]) for (const b of [-0.22, 0.22]) { add(box(0.03, 0.8, 0.03, 0.006), "paint", { at: at(a, b, 0.5), tint: FRAME }); cyl(0.04, 0.02, ...at(a, b, 0.04), "paint", BLK, { turn: [0, 0, PI / 2], n: 10 }); }
    add(box(0.4, 0.2, 0.3, 0.01, 0.25), "paint", { at: at(-0.1, 0, 0.32), turn: [0, -Math.atan2(t[1], t[0]), 0], tint: [0.2, 0.21, 0.23] });
    add(tube([at(0.2, -0.15, 0.85), at(0.2, -0.15, 1.15)], 0.02, 1, false, 8), "metal", { tint: STEEL });
    const C = at(0.2, -0.1, 1.35), Rt = t.length ? [t[0], 0, t[1]] : 0, tilt = 0.2, U = [n[0] * -Math.sin(tilt), Math.cos(tilt), n[1] * -Math.sin(tilt)];
    add(box(0.68, 0.46, 0.04, 0.01, 0.2), "paint", { at: C.map((v, i) => v - [n[0], 0, n[1]][i] * 0.025), turn: [-tilt, -Math.atan2(t[1], t[0]), 0], tint: [0.08, 0.08, 0.09] });
    card("panels", "gMaint", C.map((v, i) => v + [n[0], 0, n[1]][i] * 0.0), Rt, U, 0.62, 0.39); panel(at(-0.11, 0.15, 1.16), [t[0] * 0.62, 0, t[1] * 0.62], [0, 0.38, 0], [0.012, 0.02, 0.026]);
    add(box(0.44, 0.02, 0.15, 0.004), "paint", { at: at(-0.05, 0.12, 0.86), turn: [0, -Math.atan2(t[1], t[0]), 0], tint: BLK });
    add(box(0.07, 0.18, 0.05, 0.01), "paint", { at: at(-0.3, 0.27, 0.72), turn: [0, -Math.atan2(t[1], t[0]), 0], tint: YEL });
    add(tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 2 * PI, p = at(0.36 + Math.cos(a) * 0.12, 0.05, 0.55 + Math.sin(a) * 0.12); return p; }), 0.01, 40, true, 6), "paint", { tint: BLK });
    const [ax, , az] = at(0, 0, 0); block(ax - 0.5, az - 0.5, ax + 0.5, az + 0.5); gb(ax - 0.5, az - 0.5, ax + 0.5, az + 0.5); }
  // a mechanic's creeper on the floor, two wheel chocks stowed by the bay line, a floor jack by the wheels
  { const kx = 26.6, kz = 20.0; add(box(0.45, 0.04, 1.0, 0.012, 0.2), "paint", { at: [kx, 0.1, kz], turn: [0, 0.25, 0], tint: [0.2, 0.2, 0.22] }); add(box(0.4, 0.06, 0.22, 0.02, 0.2), "paint", { at: [kx - 0.1, 0.15, kz + 0.38], turn: [0, 0.25, 0], tint: RED });
    for (const [dx, dz] of [[-0.18, -0.42], [0.18, -0.42], [-0.08, 0.45], [0.28, 0.4]]) cyl(0.035, 0.07, kx + dx, 0.02, kz + dz, "paint", BLK, { n: 10 });
    for (let i = 0; i < 2; i++) add(box(0.2, 0.14, 0.3, 0.01, 0.2), "paint", { at: [26.95, 0.07, 22.0 + i * 0.36], turn: [0, 0, 0], tint: YEL });
    const jx = 26.4, jz = 23.6; B(0.3, 0.14, 0.7, jx, 0.1, jz, "paint", RED); for (const [dx, dz] of [[-0.12, -0.28], [0.12, -0.28], [-0.12, 0.28], [0.12, 0.28]]) cyl(0.045, 0.04, jx + dx, 0.045, jz + dz, "paint", BLK, { turn: [0, 0, PI / 2], n: 10 });
    cyl(0.09, 0.03, jx, 0.18, jz - 0.3, "metal", STEEL); add(tube([[jx, 0.2, jz + 0.3], [jx + 0.05, 0.6, jz + 0.9], [jx + 0.08, 0.9, jz + 1.25]], 0.016, 8, false, 6), "metal", { tint: STEEL });
    block(25.9, 19.4, 27.2, 20.6); block(25.95, 23.1, 26.85, 24.9); gb(25.9, 19.4, 27.2, 20.6); gb(25.95, 23.1, 26.85, 24.9); }
  // a hose reel on the ceiling over the bay's east side, its yellow hose hanging in a loose coil
  { const hx = cx + 3.0, hz = 14.6; cyl(0.22, 0.2, hx, H - 0.45, hz, "paint", [0.2, 0.21, 0.23], { turn: [PI / 2, 0, 0] }); B(0.1, 0.3, 0.3, hx, H - 0.18, hz, "paint", FRAME);
    add(tube([[hx, H - 0.6, hz + 0.05], [hx + 0.02, 3.2, hz + 0.05], [hx + 0.1, 2.6, hz + 0.1], [hx + 0.02, 2.2, hz + 0.18], [hx - 0.1, 2.35, hz + 0.25], [hx - 0.04, 2.6, hz + 0.3], [hx + 0.05, 2.25, hz + 0.32]], 0.014, 40, false, 6), "paint", { tint: [0.85, 0.65, 0.08] }); B(0.04, 0.14, 0.04, hx + 0.05, 2.15, hz + 0.32, "metal", STEEL); }
  // cable trays along both long walls under the ceiling, a few cables in them
  for (const [x, s] of [[x0 + 0.25, 1], [x1 - 0.25, -1]]) { B(0.3, 0.012, z1 - z0 - 0.6, x, H - 0.35, (z0 + z1) / 2, "metal", [0.5, 0.51, 0.53]); for (const d of [-0.15, 0.15]) B(0.012, 0.07, z1 - z0 - 0.6, x + d, H - 0.315, (z0 + z1) / 2, "metal", [0.5, 0.51, 0.53]);
    for (let i = 0; i < 3; i++) add(tube([[x - 0.08 + i * 0.07, H - 0.32, z0 + 0.35], [x - 0.08 + i * 0.07, H - 0.32, z1 - 0.35]], 0.016, 1, false, 6), "paint", { tint: [BLK, [0.5, 0.15, 0.1], [0.12, 0.2, 0.45]][i] });
    for (let z = z0 + 1; z < z1 - 0.5; z += 2) B(0.012, 0.3, 0.03, x + s * 0.16, H - 0.18, z, "metal", FRAME); }
  void cable; void rr; void WHITE;
}
