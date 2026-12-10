// The cavern below the lab (stage 3, the owner, 2026-12-09: "a huge, wondrous cavern out of a fantasy novel. Lit only by luminescent vegetation everywhere ...
// a giant mushroom towering several stories ... A river cutting through the cavern (wonka-style) glinting with the reflected colors"; "evoke shock and wonder").
// Beyond the ramp's second hatch: a short mossy dirt passage, then the cavern. All of it is made here at load, lit by the glowing plants themselves: every
// cluster of plants is a light, worked out once per vertex (no shadows; it's a fantasy). Life is sparse on purpose (the owner: "a few random spores, maybe a
// hint of luminescent fish in the river"; no animals or creatures): spores drifting, a few fish glimmering under the water.
// Coordinates follow the lab's: +x away from the elevator, the second hatch at x = H2x, the passage floor at y0 (the ramp's foot).
import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
// photographed surfaces, CC0 from polyhaven.com (the owner: "public domain images of vegetative cave walls and stuff"): mossy_rock, mud_forest, roots; laid on by world position (no UVs here)
import ROCK_T from "./cavern/rock.webp?url";
import SOIL_T from "./cavern/soil.webp?url";
import ROOTS_T from "./cavern/roots.webp?url";
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const hash = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), L = mix;
  return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w); };
const fbm = (x, y, z) => 0.55 * noise(x, y, z) + 0.3 * noise(x * 2.03 + 5, y * 2.03, z * 2.03) + 0.15 * noise(x * 4.1, y * 4.1 + 9, z * 4.1);
// the palette (the owner, 2026-12-09: "the darker world of teal and violet"): every hue asked for is folded into teal - blue - violet, about one in twelve a rare
// accent (magenta, or gold), so the special things can be the bright ones
const pal = (h, acc) => { const f = ((h % 1) + 1) % 1, k = Math.abs(Math.sin(f * 9173.13) * 43758.5453 % 1); return acc && k < 0.06 ? 0.9 : acc && k < 0.1 ? 0.12 : 0.46 + 0.29 * (0.5 - 0.5 * Math.cos(2 * PI * f)); }; // (0.46 teal .. 0.75 violet: 0.8 read as magenta)
const hue = (h, s = 1, l = 0.5, acc = false) => { const c = new THREE.Color().setHSL(pal(h, acc), s, l); return [c.r, c.g, c.b]; }; // (acc: may be an accent; only small things are: the flowers' bulbs, the cap's flecks)

export function makeCavern({ H2x, y0, hatch, grotto: GR, cab: CAB, furn: FURN = [] }) {
  let seed = 11; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + r() * (b - a);
  // ---- the lay of it
  const C = { x: 200, y: y0 - 8, z: 0 }, RX = 95, RZ = 80, RY = 68, WATER = C.y - 0.6, MOUTH = H2x + 11; // (the cavern's floor 8 m below the passage's)
  const pz = (x) => 0.9 * Math.sin((x - H2x) * 0.4) * smooth(H2x, H2x + 3, x), hw = (x) => 1.25 + 3.9 * smooth(MOUTH - 5, MOUTH + 1, x), ht = (x) => 2.6 + 4.2 * smooth(MOUTH - 5, MOUTH + 1, x);
  const riverX = (z) => C.x + 38 + 9 * Math.sin(z * 0.045) + 4 * Math.sin(z * 0.11 + 1), riverW = (z) => 3.3 + 0.8 * Math.sin(z * 0.07 + 2);
  const M = { x: C.x - 12, z: -3 }; // (the giant mushroom)
  const ell = (x, z) => ((x - C.x) / RX) ** 2 + (z - C.z) / RZ * ((z - C.z) / RZ);
  const entr = (x, z) => smooth(MOUTH + 22, MOUTH + 8, x) * smooth(7 + (x - MOUTH) * 0.5, 3 + (x - MOUTH) * 0.5, Math.abs(z - pz(MOUTH)));
  // the grotto beyond the river (the owner: "a cave entrance in one of the walls, leading down a short cave corridor that opens into a much smaller, darker cavern",
  // with a BOOZE ELROY machine: labgeo.js puts the machine there): the corridor leaves the cavern at KX, runs east, sloping down, into the grotto (an egg of rock)
  const KX = 279, GX = GR.x, GZ = GR.z, GY = GR.y, GRX = 7.5, GRZ = 5.0;
  const vaultK = (dir) => 1 + 0.1 * (fbm(dir[0] * 3 + 9, dir[1] * 3, dir[2] * 3) - 0.5) + 0.035 * (noise(dir[0] * 14, dir[1] * 14, dir[2] * 14) - 0.5); // (how far the vault's wall is, each way)
  let AX = KX, F0 = 0, GSPECK = []; // (AX: the foot of the wall where the grotto opens; F0: the floor in front of it; worked out once ground() is)
  const kz = (x) => GZ + 0.5 * Math.sin((x - AX) * 0.35) * smooth(AX + 3, AX + 7, x) * smooth(GX - GRX + 1, GX - GRX - 3, x);
  const room = (x) => Math.sqrt(Math.max(0, 1 - ((x - GX) / GRX) ** 2)), pn = (a, b) => (a ** 4 + b ** 4) ** 0.25; // (the corridor and the room joined smoothly)
  const kW = (x) => pn((1.75 + 1.2 * smooth(AX + 3, AX, x)) * smooth(GX + 1, GX - 3, x), GRZ * room(x)), kH = (x) => pn((1.75 + 0.5 * smooth(AX + 3, AX, x)) * smooth(GX + 1, GX - 3, x), 3.0 * room(x)); // (wide and tall enough to walk in easily: the owner, "hard to get into")
  const kf = (x) => mix(F0, GY, smooth(AX + 1, GX - GRX + 1, x)); // (its floor: from the cavern's down to the grotto's)
  const sideK = (x, s) => 1 + room(x) * (0.11 * Math.sin((x - GX) * 0.62 + s * 1.9) + 0.06 * Math.sin((x - GX) * 1.45 + s * 0.7)); // (the room wider on one side here, the other there: not round; s -1 north .. 1 south)
  const inK = (x, z, m = 0) => x > AX - 1.5 && x < GX + GRX && Math.abs(z - kz(x)) < 0.83 * kW(x) * sideK(x, Math.sign(z - kz(x))) + m; // (inside the grotto or its corridor, by its floor)
  function ground(x, z) { // the floor without the river
    if (x < MOUTH - 1) return y0 + 0.4 * smooth(H2x + 1, MOUTH - 2, x);
    let h = C.y + 8.4 * smooth(MOUTH + 42, MOUTH, x) + 0.4 + 0.9 * (fbm(x * 0.035, 0, z * 0.035) - 0.45) + 0.15 * noise(x * 0.4, 3, z * 0.4);
    h += Math.max(0, ell(x, z) - 0.8) * 115 * (1 - entr(x, z)); // (the floor rising into the walls)
    const dm = Math.hypot(x - M.x, z - M.z); h += 1.3 * smooth(16, 5, dm); // (the mushroom stands on a low mound of its roots)
    { const v = smooth(riverW(z) + 3, riverW(z) + 22, Math.abs(x - riverX(z))) * smooth(9, 22, dm) * smooth(MOUTH + 4, MOUTH + 20, x) * smooth(8, 22, Math.hypot(x - KX, z - GZ)); // (the hills (the owner: "more hilly and lush"): the river in a valley, the mushroom and the way in kept clear)
      h += v * (5.2 * smooth(0.32, 0.78, fbm(x * 0.021 + 7, 1, z * 0.021)) + 1.6 * smooth(0.3, 0.8, fbm(x * 0.055 + 2, 5, z * 0.055))); }
    return Math.max(h, C.y - 0.2 + 0.1 * noise(x, 1, z));
  }
  F0 = ground(KX - 6, GZ); for (let x = KX - 6; x < GX; x += 0.05) if (ground(x, GZ) > F0 + 0.25) { AX = x; break; }
  function floorH(x, z) { const h = ground(x, z); if (x < MOUTH) return h; const d = Math.abs(x - riverX(z)), w = riverW(z), bed = C.y - 2.1 + 0.4 * noise(x * 0.3, 7, z * 0.3); return mix(h, Math.min(h, bed), smooth(w + 2.2, w - 0.6, d)); }
  // the stepping stones: two crossings
  const stones = []; for (const zc of [-24, 31]) { const rx = riverX(zc), w = riverW(zc), n = Math.ceil((2 * w + 2.4) / 1.05); for (let i = 0; i <= n; i++) { const x = rx - w - 1.2 + i * (2 * w + 2.4) / n; stones.push({ x, z: zc + 0.25 * Math.sin(i * 2.1 + zc), r: rr(0.5, 0.62), top: WATER + rr(0.22, 0.3), row: zc }); } }
  const onStones = (x, z) => { let best = null; for (let i = 0; i < stones.length; i++) { const s = stones[i]; if (Math.abs(s.row - z) > 3) continue; if (Math.hypot(x - s.x, z - s.z) < s.r) return s; const t = stones[i + 1]; if (t && t.row === s.row) { const dx = t.x - s.x, dz = t.z - s.z, L = dx * dx + dz * dz, u = clamp(((x - s.x) * dx + (z - s.z) * dz) / L, 0, 1); if (Math.hypot(x - s.x - dx * u, z - s.z - dz * u) < 0.42) best = { top: mix(s.top, t.top, u) }; } } return best; };
  const boulders = [];
  const solidAt = (x, z) => Math.hypot(x - M.x, z - M.z) < 5.6 || boulders.some((b) => Math.hypot(x - b.x, z - b.z) < b.r * 0.85 + 0.25);
  const floorAt = (x, z) => (inK(x, z, 0.6) ? kf(x) : floorH(x, z));
  // ---- where you can walk: the passage, then the cavern's floor short of its walls, never into the river but on the stones
  function free(x, z) {
    if (x < MOUTH) return x > H2x - 0.1 && Math.abs(z - pz(x)) < hw(x) - 0.5;
    if (x > AX - 5 && x < AX + 1.5 && Math.abs(z - kz(x)) < 1.1) return true; // (the way in: a clear walk from the cavern's floor into the mouth)
    if (x > AX - 2.5 && x < GX + GRX) { if (inK(x, z, -0.55)) return !FURN.some(([a, b, c, d]) => x > a - 0.2 && x < c + 0.2 && z > b - 0.2 && z < d + 0.2); if (x > AX - 0.6) return false; } // (the grotto and its corridor, round the machine)
    if (!(ell(x, z) < 0.79 || entr(x, z) > 0.6)) return false;
    if (solidAt(x, z)) return false;
    if (ground(x, z) > WATER + 0.1 && floorH(x, z) < WATER + 0.12) return !!onStones(x, z);
    return floorH(x, z) > WATER + 0.12 || !!onStones(x, z);
  }
  // the floor running on into the grotto's mouth (the owner: an "unnatural transition", a sliver to see through): the cavern's floor dips smoothly to the
  // corridor's in a shallow trench as it reaches the wall, so there's one floor, not two meeting at a cut
  function mouthF(x, z) { if (x < AX - 3 || x > AX + 3.5) return null; const d = Math.abs(z - kz(x)), band = 0.83 * kW(x), t = smooth(AX, AX + 1.5, x), lo = band - 0.2 + 0.7 * t, hi = band + 0.6 + 0.6 * t; if (d > hi) return null; return mix(floorH(x, z), kf(x), smooth(AX - 3, AX - 1, x) * smooth(hi, lo, d)); } /* (inside the mouth the floor stays down until well behind the corridor's walls: rising just inside them, it poked through as spikes) */
  const floor = (x, z) => { const mf = mouthF(x, z); if (mf !== null) return mf; if (inK(x, z, 0.3)) return kf(x); const s = x > MOUTH && floorH(x, z) < WATER + 0.3 ? onStones(x, z) : null; return s ? Math.max(s.top, floorH(x, z)) : floorH(x, z); };

  // ---- the lights: every cluster of glowing plants, the mushroom's gills, its cap
  const Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3();
  const lights = []; const light = (x, y, z, c, rad) => lights.push({ x, y, z, c, r: rad, reach: rad * 4 });
  const hueAt = (x, z) => fbm(x * 0.011 + 3, 0, z * 0.011) * 2.2 + 0.04 * Math.sin(z * 0.05);
  // the plants: clusters everywhere you can walk and up the walls' feet, thicker along the river and round the mushroom
  const clusters = [];
  const place = (x, z) => { if (inK(x, z, 0.6)) return kf(x); const h = floorH(x, z); return h > WATER + 0.15 && !solidAt(x, z) && !onStones(x, z) ? h : null; };
  for (let i = 0; clusters.length < 230 && i < 20000; i++) {
    const a = r() * 2 * PI, q = Math.sqrt(r()) * 0.97; let x = C.x + Math.cos(a) * RX * q, z = C.z + Math.sin(a) * RZ * q; if (x < MOUTH + 2) continue;
    if (ell(x, z) > 0.9) continue; const dr = Math.abs(x - riverX(z)) - riverW(z); if (dr > 6 && r() < 0.35) continue; // (more by the water)
    const h = place(x, z); if (h === null) continue; if (Math.abs(z - pz(MOUTH)) < 2.2 && x < MOUTH + 30) continue; if (x > AX - 8 && Math.abs(z - GZ) < 3) continue; // (keep the ways in clear)
    clusters.push({ x, z, y: h, hue: hueAt(x, z) + rr(-0.05, 0.05), n: Math.floor(rr(4, 16)), kind: r() < 0.42 ? "shroom" : "flower", spread: rr(0.8, 2.4) });
  }
  for (let x = GX - 6.4; x < GX + 6.8; x += rr(0.7, 1.2)) for (const sd of [-1, 1]) { const z = kz(x) + sd * (0.83 * kW(x) * sideK(x, sd) - rr(0.15, 0.5)); if (FURN.some(([a, b, c, d]) => x > a - 0.35 && x < c + 0.35 && z > b - 0.35 && z < d + 0.35)) continue;
    clusters.push({ x, z, y: GY, hue: r(), n: 5 + Math.floor(r() * 5), kind: r() < 0.55 ? "shroom" : "flower", small: true, spread: 0.4, dim: 1 }); } // (the grotto (the owner: "more life inside it, smaller, colorful plants"): little ones all round its walls)
  light(GX - 0.2, GY + 0.5, GZ + 1.9, [0.1, 0.02, 0.1], 1.4); light(GX - 0.2, GY + 2.1, GZ + 3.4, [0.025, 0.08, 0.11], 1.5); light(GX + 5, GY + 0.9, GZ, [0.09, 0.055, 0.025], 0.9); // (the owner: dark, "the bright things bright, but casting less light around") // (the bar's neon, its sign, the orb on the table)
  for (let x = AX + 5; x < GX - GRX; x += rr(2.5, 4)) { const sd = r() < 0.5 ? -1 : 1, z = kz(x) + sd * (0.8 * kW(x) - 0.25); clusters.push({ x, z, y: kf(x), hue: rr(0.3, 0.9), n: 4, kind: "shroom", spread: 0.35, dim: 0.45 }); }
  for (let x = H2x + 2.5; x < MOUTH + 4; x += rr(1.6, 2.6)) { const s = r() < 0.5 ? -1 : 1, z = pz(x) + s * (hw(x) - 0.35); clusters.push({ x, z, y: floorH(x, z), hue: 0.42 + rr(-0.15, 0.2), n: Math.floor(rr(3, 7)), kind: r() < 0.6 ? "shroom" : "grass", spread: 0.4, dim: 0.55 }); } // (the passage: a few small ones along its foot)
  for (const c of clusters) { const k = (c.dim || 1) * (0.5 + c.n / 14) * (c.small ? 0.15 : 1); /* (the grotto kept dark: the owner) */ light(c.x, c.y + 0.7, c.z, hue(c.hue, 1, 0.55).map((v) => v * (c.dim ? 0.25 : 0.55) * k), 3 + c.n * 0.2); }
  // the giant mushroom: B the underside of its cap
  const B = floorH(M.x, M.z) + 38, CAPR = 36, DROOP = 3.6; // (the owner: "wider, and curve more downward like an umbrella", then "more shiitake, less porcini": higher, a broad thin cap)
  const und = (r) => B - DROOP * (r / CAPR) ** 2.2; // (the underside's height at r from the stem)
  for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI, rad = [10, 15, 20][i % 3]; light(M.x + Math.cos(a) * rad * 1.3, und(rad * 1.3) - 1.6, M.z + Math.sin(a) * rad * 1.3, hue(0.66 + 0.12 * Math.sin(a * 2), 0.9, 0.55).map((v) => v * 0.45), 11); }
  for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI; light(M.x + Math.cos(a) * 21, B - 13, M.z + Math.sin(a) * 16, hue(0.66 + 0.1 * Math.sin(a), 0.85, 0.55).map((v) => v * 0.22), 24); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; light(M.x + Math.cos(a) * 12, B + 12, M.z + Math.sin(a) * 12, hue(0.85 + 0.12 * i, 1, 0.6).map((v) => v * 0.3), 24); }
  // the tall ones, placed now so their light is counted: lantern flowers (4-7 m) along the river and round the mushroom, groves of tall mushrooms (2.5-6 m) on the hills
  const lanterns = [], groves = [];
  for (let i = 0; i < 46; i++) { const z = rr(-60, 60), side = r() < 0.5 ? -1 : 1, nearR = r() < 0.65, x = nearR ? riverX(z) + side * (riverW(z) + rr(2.5, 6)) : M.x + Math.cos(i * 2.4) * rr(9, 16), zz = nearR ? z : M.z + Math.sin(i * 2.4) * rr(9, 16); if (place(x, zz) === null || ell(x, zz) > 0.8) continue; const y = floorH(x, zz), h = rr(3.5, 7), lean = rr(-0.25, 0.25), yaw = rr(0, 2 * PI), hh = hueAt(x, zz) + rr(-0.08, 0.08); E.set(lean, yaw, 0); Q.setFromEuler(E); V.set(0, h, 0).applyQuaternion(Q); lanterns.push({ x, y, z: zz, h, lean, yaw, hh, tip: [x + V.x, y + V.y, zz + V.z] }); light(x + V.x, y + V.y - 0.6, zz + V.z, hue(hh, 1, 0.6).map((v) => v * 0.5), 6); }
  for (let i = 0; groves.length < 34 && i < 5000; i++) { const a = r() * 2 * PI, q = Math.sqrt(r()) * 0.85, x = C.x + Math.cos(a) * RX * q, z = C.z + Math.sin(a) * RZ * q; if (x < MOUTH + 14 || ell(x, z) > 0.7 || place(x, z) === null || Math.hypot(x - M.x, z - M.z) < 26 || Math.abs(x - riverX(z)) < riverW(z) + 6 || groves.some((g) => Math.hypot(g.x - x, g.z - z) < 15)) continue; const hh = hueAt(x, z) + rr(-0.1, 0.1); groves.push({ x, z, hh, n: Math.floor(rr(3, 7)) }); light(x, floorH(x, z) + 3.5, z, hue(hh, 1, 0.55).map((v) => v * 0.32), 8); }
  light(CAB.x, GY + 1.85, CAB.z + 0.5, [0.2, 0.13, 0.06], 1.2); light(CAB.x, GY + 1.25, CAB.z + 0.7, [0.05, 0.07, 0.13], 1.0); // (the machine's marquee and screen)
  // the way out (the owner: "a small exit light over the corridor back to the ramp/lab (not the word "exit", just a sign indicating, this way out)"):
  // a little green lit box hanging from the passage's roof, facing the cavern: a figure running through a doorway, an arrow
  const OUT = { x: MOUTH - 5.2, z: pz(MOUTH - 5.2) }; OUT.y = floorH(OUT.x, OUT.z) + 2.05; light(OUT.x + 0.5, OUT.y - 0.3, OUT.z, [0.03, 0.2, 0.08], 1.4);
  // a coarse grid of which lights reach where
  const CELL = 8, grid = new Map(), key = (i, j) => i * 4096 + j; for (const L of lights) { const i0 = Math.floor((L.x - L.reach) / CELL), i1 = Math.floor((L.x + L.reach) / CELL), j0 = Math.floor((L.z - L.reach) / CELL), j1 = Math.floor((L.z + L.reach) / CELL); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = key(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(L); } }
  const AMB = [0.0035, 0.003, 0.0055];
  function lightAt(x, y, z, nx, ny, nz, out) {
    out[0] = AMB[0]; out[1] = AMB[1]; out[2] = AMB[2]; const ls = grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!ls) return out;
    for (const L of ls) { const dx = L.x - x, dy = L.y - y, dz = L.z - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-4; if (d > L.reach) continue; const q = d / L.r, w = (1 - d / L.reach) ** 2 / (1 + q * q), lam = Math.max(0, (dx * nx + dy * ny + dz * nz) / d * 0.75 + 0.25); out[0] += L.c[0] * w * lam; out[1] += L.c[1] * w * lam; out[2] += L.c[2] * w * lam; }
    return out;
  }
  const tmp = [0, 0, 0];
  // the air (2026-12-09, the "wonders" pass: there was none, so nothing had depth): a map of the glow over the whole floor, 1 m a texel (rgb: what the plants give off
  // 1.2 m above the ground; a: the ground's height), which the mist marched through per pixel takes its light from, so it glows where the plants are and is dark between
  const GM = { x0: H2x - 2, z0: C.z - RZ - 2, w: 224, h: 168 }; { const D = new Uint16Array(GM.w * GM.h * 4), hf = THREE.DataUtils.toHalfFloat;
    for (let j = 0; j < GM.h; j++) for (let i = 0; i < GM.w; i++) { const x = GM.x0 + i + 0.5, z = GM.z0 + j + 0.5, y = floorAt(x, z), o = (j * GM.w + i) * 4, c = [0, 0, 0], ls = grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || [];
      for (const L of ls) { const dx = L.x - x, dy = L.y - y - 1.2, dz = L.z - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-3; if (d > L.reach) continue; const q = d / L.r, w = (1 - d / L.reach) ** 2 / (1 + q * q); c[0] += L.c[0] * w; c[1] += L.c[1] * w; c[2] += L.c[2] * w; }
      D[o] = hf(c[0]); D[o + 1] = hf(c[1]); D[o + 2] = hf(c[2]); D[o + 3] = hf(y); }
    GM.tex = new THREE.DataTexture(D, GM.w, GM.h, THREE.RGBAFormat, THREE.HalfFloatType); GM.tex.magFilter = GM.tex.minFilter = THREE.LinearFilter; GM.tex.needsUpdate = true; }
  // paint a geometry: albedo(x, y, z, nx, ny, nz) -> [r, g, b] lit by the lights, plus glow(...) -> [r, g, b] as it is
  function paint(g, albedo, glow) {
    if (!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), a = albedo(x, y, z, nx, ny, nz), L = lightAt(x, y, z, nx, ny, nz, tmp), e = glow ? glow(x, y, z, nx, ny, nz) : null; for (let c = 0; c < 3; c++) col[i * 3 + c] = a[c] * L[c] + (e ? e[c] : 0); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); return g;
  }
  // ---- materials: vertex colours as they are (lit above), a little grain, haze with distance
  const T = { value: 0 }, HAZE = "vec3(0.002, 0.007, 0.012)", GLOWMAP = { value: GM.tex };
  // the march: 12 steps from the eye to the pixel, jittered per pixel; mist pooled near the ground (thinning over ~2 m, in drifting patches), lit by the glow map;
  // under the giant's cap, shafts of its light falling (streaks slowly turning, brightest just under the cap, fading toward the ground); a deep teal haze far off
  const AIR = `vec3 airMarch(vec3 ro, vec3 p, vec3 col) { vec3 d = p - ro; float len = length(d), dt = len / 12.0, tr = 1.0; vec3 L = vec3(0.0); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  for (int i = 0; i < 12; i++) { vec3 s = ro + d * ((float(i) + j) / 12.0); vec2 uv = (s.xz - vec2(${GM.x0.toFixed(1)}, ${GM.z0.toFixed(1)})) / vec2(${GM.w}.0, ${GM.h}.0); vec4 g = texture2D(uGlowMap, uv);
    float hh = s.y - g.a, patchy = 0.35 + 0.9 * cn(vec3(s.xz * 0.07 + vec2(uT * 0.05, uT * 0.02), uT * 0.03)) * cn(vec3(s.xz * 0.23 - uT * 0.04, 4.0));
    float dn = 0.04 * exp(-max(hh, 0.0) / 1.2) * patchy * step(0.0, uv.x) * step(uv.x, 1.0); vec3 e = g.rgb * 0.9 / (1.0 + 6.0 * max(g.r, max(g.g, g.b))) + vec3(0.0006, 0.002, 0.003); /* (eased off where strong: right by a cluster the mist burnt into white puffs) */
    vec2 m = s.xz - vec2(${M.x.toFixed(1)}, ${M.z.toFixed(1)}); float r = length(m), un = ${B.toFixed(2)} - ${DROOP.toFixed(2)} * pow(min(r / ${CAPR.toFixed(1)}, 1.0), 2.2);
    if (r < ${CAPR.toFixed(1)} && s.y < un) { float a = atan(m.y, m.x), st = smoothstep(0.35, 1.0, cn(vec3(a * 4.5 + uT * 0.02, r * 0.03, uT * 0.04)) * 0.65 + 0.35 * (0.5 + 0.5 * sin(a * 13.0 + uT * 0.04))), ring = smoothstep(4.0, 9.0, r) * smoothstep(${CAPR.toFixed(1)}, ${(CAPR * 0.7).toFixed(1)}, r);
      float fall = exp(-(un - s.y) / 14.0), sd = 0.035 * st * st * ring * fall; dn += sd; e += sd / max(dn, 1e-4) * (vec3(0.35, 0.25, 1.0) + vec3(-0.25, 0.35, -0.3) * (0.5 + 0.5 * sin(a * 2.0 + uT * 0.1))) * 3.0; }
    float k = exp(-dn * dt); L += tr * (1.0 - k) * e; tr *= k; }
  float far = 1.0 - exp(-len * 0.0055); return mix(col * tr + L, ${HAZE}, far); }`;
  // sway (the owner: "plants/giant mushroom swaying gently ... a living place instead of a beautiful painting"): "inst", every plant bends with a slow breeze rolling
  // across the cavern in waves, by its height above the ground it grows from (aBase, per plant: a flower's bulb moves with its stalk's tip); "giant", the mushroom
  // leaning very slowly, its cap most; pulse: glowing parts breathing, each its own time (the mushroom's gills in a ripple running outward)
  const GB = floorH(M.x, M.z) - 0.8, GH = B - GB + 0.4;
  const SWAY = `vec2 swayF(vec2 p, float t) { float a = sin(t * 0.9 + dot(p, vec2(0.12, 0.07))) * 0.6 + sin(t * 0.37 + p.x * 0.031 - p.y * 0.05) * 0.55 + sin(t * 2.1 + p.x * 0.7 + p.y * 0.5) * 0.12; float b = sin(t * 0.71 + dot(p, vec2(-0.05, 0.11)) + 1.3) * 0.5 + sin(t * 1.7 + p.y * 0.6) * 0.1; return vec2(a, b); }`;
  const loader = new THREE.TextureLoader(), photo = (u) => { const t = loader.load(u); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, TEX = { rock: photo(ROCK_T), soil: photo(SOIL_T), roots: photo(ROOTS_T) };
  // the cavern's ground (the owner: "something... weird, like a faint shimmering green", "swirling alien ground"): slow currents of faint green light curling over
  // it (noise warped by noise, drifting), bands of brighter shimmer riding them; dimmer in the grotto and under the water
  const SWIRL = `if (al > 0.0) { vec2 p = vWp.xz * 0.16; float t = uT * 0.045;
  vec2 q = vec2(cn(vec3(p, t)), cn(vec3(p + vec2(5.2, 1.3), t + 3.1)));
  vec2 w = vec2(cn(vec3(p + 3.5 * q + vec2(1.7, 9.2), t * 1.4)), cn(vec3(p + 3.5 * q + vec2(8.3, 2.8), t * 1.4)));
  float f = cn(vec3(p + 3.5 * w, t * 0.6)), band = 0.5 + 0.5 * sin(f * 21.0 - uT * 0.5 + q.x * 6.0), sh = pow(band, 7.0) * (0.45 + 0.55 * cn(vec3(vWp.xz * 1.9, uT * 0.5)));
  float k = mix(0.45, 0.3, smoothstep(${(GX - 8).toFixed(1)}, ${(GX - 5.5).toFixed(1)}, vWp.x)) * al * smoothstep(0.75, 0.93, normalize(vWn).y) /* (stronger on the grotto's floor, which has little other light) */ * smoothstep(${(WATER - 0.2).toFixed(2)}, ${(WATER + 0.3).toFixed(2)}, vWp.y);
  diffuseColor.rgb += k * (vec3(0.006, 0.03, 0.02) * (0.4 + f) + vec3(0.03, 0.15, 0.085) * sh + vec3(0.02, 0.05, 0.06) * pow(w.y, 5.0)); }`;
  const mat = (o = {}, thick = 0.0045, grain = 1, sw = "", pulse = false, ph = null) => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, ...o }); m.customProgramCacheKey = () => "cav" + thick + grain + !!o.side + sw + pulse + (ph ? ph.name + !!ph.swirl : "");
    m.onBeforeCompile = (s) => { s.uniforms.uT = T; s.uniforms.uGlowMap = GLOWMAP; if (ph) s.uniforms.uPh = { value: TEX[ph.name] };
      const capS = sw === "cap", inst = sw === "inst" || capS, stem = sw === "stem", giant = sw === "giant" || sw === "gills" || stem, move = inst ? `vec2 sd = swayF(wq.xz, uT) * 0.045 * pow(max(wq.y - aBase, 0.0), 1.15);` : giant ? `vec2 sd = vec2(sin(uT * 0.21), 0.7 * sin(uT * 0.17 + 1.3)) * 0.35 * pow(clamp((wq.y - ${GB.toFixed(2)}) / ${GH.toFixed(2)}, 0.0, 1.25), 2.0);` : "";
      const gills = sw === "gills", glowPulse = !pulse ? "" : gills ? `{ vec2 d = wq.xz - vec2(${M.x.toFixed(1)}, ${M.z.toFixed(1)}); float r = length(d), a = atan(d.y, d.x); vColor.rgb = mix(vColor.rgb, vec3(0.5, 0.25, 1.0) * dot(vColor.rgb, vec3(0.45)), 0.5 + 0.5 * sin(uT * 0.23 + a * 2.0 + r * 0.08)); /* (drifting between its teal and violet: the rainbow it cycled through is gone) */ float w = 0.5 + 0.5 * sin(uT * 1.1 - r * 0.5 + a * 5.0), v = 0.5 + 0.5 * sin(uT * 0.7 + r * 0.33 - a * 9.0); vColor.rgb *= 0.3 + 1.1 * w * w * w + 0.5 * v * v * v * v; }` : giant ? `vColor.rgb *= 0.82 + 0.18 * sin(uT * 0.6 - length(wq.xz - vec2(${M.x.toFixed(1)}, ${M.z.toFixed(1)})) * 0.35);` : `{ vec3 o = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vColor.rgb *= 0.86 + 0.14 * sin(uT * (0.5 + 0.4 * fract(o.x * 0.37)) + o.x * 1.7 + o.z * 2.3); }`;
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vWp; varying vec3 vWn; uniform float uT; ${capS ? "varying vec3 vLp;" : ""} ${inst ? "attribute float aBase;" : ""} ${stem ? "attribute vec3 aSt; varying vec3 vSt;" : ""} ${SWAY}`).replace("#include <fog_vertex>", `#include <fog_vertex>
vec4 wq = modelMatrix * vec4(transformed, 1.0);
#ifdef USE_INSTANCING
wq = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
#endif
vWp = wq.xyz; vWn = normalize(mat3(modelMatrix) * normal); ${capS ? "vLp = position; vWn = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);" : ""} ${stem ? "vSt = aSt;" : ""} ${move ? `${move} vWp.xz += sd; mvPosition.xyz += (viewMatrix * vec4(sd.x, 0.0, sd.y, 0.0)).xyz; gl_Position = projectionMatrix * mvPosition;` : ""} ${glowPulse}`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; varying vec3 vWn; uniform float uT; uniform sampler2D uGlowMap; " + (capS ? "varying vec3 vLp; " : "") + (stem ? "varying vec3 vSt; " : "") + (ph ? "uniform sampler2D uPh; " : "") + "float ch(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); } float cn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(ch(i), ch(i + e.yxx), f.x), mix(ch(i + e.xyx), ch(i + e.yyx), f.x), f.y), mix(mix(ch(i + e.xxy), ch(i + e.yxy), f.x), mix(ch(i + e.xyy), ch(i + e.yyy), f.x), f.y), f.z); }" + AIR)
        .replace("#include <color_fragment>", `#include <color_fragment>\ndiffuseColor.rgb *= mix(1.0, 0.7 + 0.25 * cn(vWp * 1.3) + 0.2 * cn(vWp * 5.1), ${grain.toFixed(2)});${capS ? `
{ /* a glowing cap (the wonders pass): dark and translucent toward the middle, glowing at its thin rim and edge-on, paler spots, fine veins; the gills under it brighter toward the rim */
  vec3 Nw = normalize(vWn), Vw = normalize(cameraPosition - vWp); float fr = pow(1.0 - abs(dot(Nw, Vw)), 2.2), rr = length(vLp.xz), ang = atan(vLp.z, vLp.x);
  vec3 c = diffuseColor.rgb, pale = c * 1.25 + vec3(0.02, 0.03, 0.04); /* (kept in colour: mixed toward white, the small ones bloomed into white blobs) */
  if (vLp.y > 0.03) { float rim = smoothstep(0.5, 1.0, rr), sp = smoothstep(0.6, 0.68, cn(vec3(vLp.xz * 6.0, vLp.y * 6.0 + 3.0))) * (1.0 - rim * 0.7), vein = pow(abs(sin(ang * 21.0 + cn(vLp * 7.0) * 2.5)), 18.0) * rim;
    diffuseColor.rgb = c * (0.08 + 0.4 * rim * rim + 0.45 * fr) + pale * (sp * 0.35 + vein * 0.25) + pale * pow(rim, 7.0) * 0.5; }
  else { float g = pow(abs(sin(ang * 34.0)), 6.0); diffuseColor.rgb = c * (0.35 + 0.65 * g) * (0.4 + 0.9 * smoothstep(0.15, 1.0, rr)) + pale * pow(smoothstep(0.85, 1.0, rr), 3.0) * 0.6; } }` : ""}${stem ? `
{ vec2 cs = normalize(vSt.xy); float a = atan(cs.y, cs.x), t = vSt.z; /* the giant's stem: fibres running up it, glowing veins winding round as they climb (per pixel: per vertex they were blocky) */
  diffuseColor.rgb *= 0.78 + 0.3 * cn(vec3(cs * 9.0, t * 2.5)) + 0.12 * cn(vec3(cs * 30.0, t * 9.0));
  float v = abs(sin(a * 6.0 + t * 5.0 + 2.2 * cn(vec3(t * 9.0, cs * 1.5)) + 0.6 * sin(t * 31.0 + a))), g = smoothstep(0.955, 0.995, v) * smoothstep(0.0, 0.15, t) * (0.6 + 0.4 * sin(t * 20.0 + a * 3.0)) * (0.75 + 0.25 * sin(uT * 0.8 - t * 14.0));
  float h = 0.5 + 0.3 * t; diffuseColor.rgb += g * 0.9 * clamp(abs(fract(h + vec3(0.0, 2.0, 1.0) / 3.0) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }` : ""}${ph ? `
{ vec3 w = pow(abs(normalize(vWn)), vec3(4.0)); w /= w.x + w.y + w.z; vec3 q = vWp / ${ph.scale.toFixed(2)}; vec3 t = texture2D(uPh, q.zy).rgb * w.x + texture2D(uPh, q.xz).rgb * w.y + texture2D(uPh, q.xy).rgb * w.z, avg = textureLod(uPh, vec2(0.5), 12.0).rgb;
  float on = step(0.004, dot(avg, vec3(1.0))), al = ${ph.swirl ? `smoothstep(${(MOUTH - 2).toFixed(1)}, ${(MOUTH + 6).toFixed(1)}, vWp.x)` : "0.0"}; diffuseColor.rgb *= mix(vec3(1.0), clamp(mix(vec3(dot(t, vec3(0.33))), t, ${(ph.hue ?? 1).toFixed(2)}) / max(vec3(dot(avg, vec3(0.33))), 0.02), 0.0, 2.6), ${ph.k.toFixed(2)} * on * (1.0 - al * smoothstep(0.75, 0.93, normalize(vWn).y))); ${ph.swirl ? SWIRL : ""} }` : ""}`)
        .replace("#include <opaque_fragment>", `#include <opaque_fragment>\ngl_FragColor.rgb = airMarch(cameraPosition, vWp, min(gl_FragColor.rgb, vec3(6.0))); /* (${thick}: the old haze's thickness, kept for the cache key) */`); }; return m; };
  // every plant's ground, for the sway
  const grounded = (o) => { const n = o.count, a = new Float32Array(n), M4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) { o.getMatrixAt(i, M4); a[i] = floorAt(M4.elements[12], M4.elements[14]) - 0.05; } o.geometry = o.geometry.clone(); o.geometry.setAttribute("aBase", new THREE.InstancedBufferAttribute(a, 1)); };
  const group = new THREE.Group(), rock = mat({ side: THREE.DoubleSide }, 0.0045, 0.3, "", false, { name: "rock", scale: 4, k: 0.9 }), roots = mat({ side: THREE.DoubleSide }, 0.0045, 0.3, "", false, { name: "roots", scale: 2.2, k: 0.85, hue: 0.5 }), glowMat = mat({}, 0.0035, 0), glow2 = mat({ side: THREE.DoubleSide }, 0.0035, 0, "giant", true);
  const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.matrixAutoUpdate = false; group.add(o); return o; };
  const ROCK = [0.16, 0.14, 0.13], DIRT = [0.2, 0.15, 0.1];

  // ---- the floor: one sheet over the passage and the cavern, 0.8 m squares, only where it shows
  { const S = 0.8, x0 = H2x - 0.4, x1 = C.x + RX + 4, z0 = -RZ - 4, z1 = RZ + 4, nx = Math.ceil((x1 - x0) / S), nz = Math.ceil((z1 - z0) / S), pos = new Float32Array((nx + 1) * (nz + 1) * 3), keep = new Uint8Array((nx + 1) * (nz + 1)), idx = [];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = x0 + i * S, z = z0 + j * S, k = i * (nz + 1) + j; const h0 = floorH(x, z), mf = mouthF(x, z); pos.set([x, mf ?? h0, z], k * 3); keep[k] = x < MOUTH ? Math.abs(z - pz(x)) < hw(x) + 1.5 : (x < C.x + RX + 4 && (ell(x, z) < 1.08 || entr(x, z) > 0.01)) ; if (x > AX - 0.4 && x < GX + GRX + 1 && Math.abs(z - kz(x)) < kW(x) + 0.8 && h0 < kf(x) + 1.55 * kH(x) + 0.8 && !(mf !== null && x < AX - 0.6)) keep[k] = 0; keep[k] = keep[k] ? (mf !== null && x > AX - 1 && mf < h0 - 0.3 ? 3 : 1) : (x > AX - 0.4 && Math.abs(z - GZ) < 12 ? 2 : 0); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j, b = a + nz + 1; const q4 = [a, b, a + 1, b + 1], ys = q4.map((v) => pos[v * 3 + 1]); if (q4.some((v) => keep[v] === 1 || keep[v] === 3) && !q4.some((v) => keep[v] === 2) && !(q4.some((v) => keep[v] === 3) && Math.max(...ys) - Math.min(...ys) > 1.2) && !(Math.max(...ys) - Math.min(...ys) > 0.45 && q4.some((v) => { const x = pos[v * 3], z = pos[v * 3 + 2]; return x > AX - 2 && x < GX + GRX && Math.abs(z - kz(x)) < 0.83 * kW(x) * sideK(x, Math.sign(z - kz(x))) + 0.6; }) && q4.some((v) => { const x = pos[v * 3], z = pos[v * 3 + 2]; return !(Math.abs(z - kz(x)) < 0.83 * kW(x) * sideK(x, Math.sign(z - kz(x)))); }))) /* (only quads straddling the corridor's wall, which hides the gap: dropping every steep one near the mouth opened holes beside it) */ idx.push(a, a + 1, b + 1, a, b + 1, b); } // (the floor dipping into the mouth never stitched up to the slope above it: that made a wall across the way in)
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(Math.floor(pos.length / 6)) < 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); }
    paint(g, (x, y, z) => { const m = smooth(0.45, 0.7, fbm(x * 0.09, 1, z * 0.09)), wet = smooth(WATER + 0.6, WATER - 0.4, y), al = smooth(MOUTH - 2, MOUTH + 6, x), d = [mix(DIRT[0], 0.07, m), mix(DIRT[1], 0.17, m), mix(DIRT[2], 0.09, m)], a = [mix(0.022, 0.035, m), mix(0.045, 0.07, m), mix(0.045, 0.06, m)]; return d.map((v, k) => mix(v, a[k], al) * (1 - (0.5 - 0.1 * k) * wet)); },
      (x, y, z) => { if (y < WATER + 0.05) return null; const m = fbm(x * 0.13 + 4, 2, z * 0.13), s = smooth(0.6, 0.78, m) * (0.3 + 0.7 * noise(x * 2.2, 0, z * 2.2)) ** 2, k = (x < MOUTH ? 0.12 : 0.4) * s; return k > 0.004 ? hue(hueAt(x, z) + 0.08, 0.9, 0.55).map((v) => v * k * (x < MOUTH ? 1 : 0.5)) : null; }); // (moss, some of it glowing)
    mesh(g, mat({}, 0.0045, 0.35, "", false, { name: "soil", scale: 2.6, k: 0.9, hue: 0.6, swirl: true })); }

  // ---- the passage: a dirt tube, its walls hung with moss, flaring open into the cavern
  { const ring = 26, xs = []; for (let x = H2x + 0.02; x < MOUTH + 2.5; x += 0.3) xs.push(x); const pos = [], idx = [];
    for (const x of xs) { const c = pz(x), f = floorH(x, c); for (let i = 0; i <= ring; i++) { const a = -0.15 + (PI + 0.3) * i / ring, wob = 1 + 0.12 * (fbm(x * 0.7, a * 2, 3) - 0.5) + 0.05 * (noise(x * 3, a * 6, 1) - 0.5); pos.push(x + 0.15 * (noise(x, a * 3, 5) - 0.5), f - 0.5 + (ht(x) + 0.5) * Math.sin(a) * wob, c - hw(x) * Math.cos(a) * wob * 1.08); } }
    for (let s = 0; s < xs.length - 1; s++) for (let i = 0; i < ring; i++) { const a = s * (ring + 1) + i, b = a + ring + 1; idx.push(a, b, b + 1, a, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    { const n = g.attributes.normal, P = g.attributes.position; let sum = 0; for (let i = 0; i < P.count; i += 7) sum += (P.getY(i) - floorH(P.getX(i), pz(P.getX(i))) - 1.4) * n.getY(i); if (sum > 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); } } // (faces in)
    paint(g, (x, y, z) => { const m = smooth(0.4, 0.65, fbm(x * 0.6, y * 0.6, z * 0.6)); return [mix(0.13, 0.04, m), mix(0.095, 0.09, m), mix(0.065, 0.04, m)]; },
      (x, y, z) => { const s = smooth(0.66, 0.8, fbm(x * 0.9 + 2, y * 0.9, z * 0.9)) * noise(x * 6, y * 6, z * 6) ** 3; return s > 0.01 ? hue(0.38 + 0.25 * noise(x * 0.3, y, z), 0.8, 0.55).map((v) => v * 0.5 * s) : null; });
    mesh(g, roots);
    // round the hatch, its back: the bulkhead seen from the passage
    const b = new THREE.Shape([new THREE.Vector2(-2.5, -0.6), new THREE.Vector2(2.5, -0.6), new THREE.Vector2(2.5, 3.6), new THREE.Vector2(-2.5, 3.6)]); b.holes.push(new THREE.Path([new THREE.Vector2(hatch.z0, hatch.y0), new THREE.Vector2(hatch.z0, hatch.y1), new THREE.Vector2(hatch.z1, hatch.y1), new THREE.Vector2(hatch.z1, hatch.y0)]));
    const bg = new THREE.ShapeGeometry(b); bg.rotateY(PI / 2); bg.translate(H2x + 0.05, y0, 0); bg.scale(1, 1, 1); { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -p.getZ(i)); } bg.computeVertexNormals();
    paint(bg, () => [0.2, 0.19, 0.17]); mesh(bg, rock); }

  // ---- the vault: a great bubble in the rock, craggy, a hole where the passage comes in
  const vault = (a, e) => { const dir = [Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)], k = vaultK(dir); return [C.x + RX * dir[0] * k, C.y + RY * dir[1] * k, C.z + RZ * dir[2] * k]; };
  { const NA = 300, NE = 90, E0 = -0.3, pos = [], idx = [], hole = (p) => (p[0] < MOUTH + 6 && ((p[2] - pz(MOUTH)) / 4.6) ** 2 + ((p[1] - (y0 + 2.6)) / 4.0) ** 2 < 1) || (p[0] > AX && p[0] < GX + GRX + 2 && Math.abs(p[2] - kz(p[0])) < kW(p[0]) + 1.6 && p[1] > kf(p[0]) - 1.6 && p[1] < kf(p[0]) + 1.55 * kH(p[0]) + 1.6);
    for (let j = 0; j <= NE; j++) for (let i = 0; i <= NA; i++) pos.push(...vault(i / NA * 2 * PI, E0 + (PI / 2 - E0) * (j / NE) ** 0.85));
    for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1, P = (k) => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]]; if ((hole(P(a)) && hole(P(b + 1))) || [a, a + 1, b, b + 1].some((k) => P(k)[0] > AX - 1 && hole(P(k)))) continue; idx.push(a, b + 1, b, a, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    { const n = g.attributes.normal, p = g.attributes.position; let s = 0; for (let i = 0; i < p.count; i += 13) s += (p.getX(i) - C.x) * n.getX(i) + (p.getY(i) - C.y) * n.getY(i) + (p.getZ(i) - C.z) * n.getZ(i); if (s > 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); } }
    paint(g, (x, y, z) => { const v = (0.75 + 0.5 * fbm(x * 0.05, y * 0.08, z * 0.05)) * smooth(C.y + 34, C.y + 12, y); return ROCK.map((c) => c * v); /* (dark above: the owner wants no ceiling to be seen, only the lights up there) */ },
      (x, y, z) => { const lo = smooth(C.y + 26, C.y + 4, y), s = smooth(0.58, 0.75, fbm(x * 0.07 + 1, y * 0.07, z * 0.07)) * smooth(0.45, 0.85, noise(x * 0.9, y * 1.6, z * 0.9)) * noise(x * 3.1, y * 3.1, z * 3.1) ** 2 * lo; return s > 0.005 ? hue(hueAt(x, z) + 0.15, 0.9, 0.55).map((v) => v * 0.6 * s) : null; }); // (glowing lichen up the walls' feet)
    mesh(g, rock); }

  // ---- the grotto (the owner: "naturally dug out of the cavern wall"): one shape of rock from the foot of the wall, where its mouth lies on the slope (no
  // tunnel standing out), down a short corridor that swells into a small round chamber and closes behind the machine; its floor is the bottom of the same
  // shape, flattened (so nothing meets at a seam), the walls rough
  { const NR = 88, xs = []; for (let x = AX - 1.5; x < GX + GRX; x += 0.25) xs.push(x); xs.push(GX + GRX);
    const at = (x, i) => { const a = -PI / 2 + 2 * PI * i / NR, W = kW(x), H = kH(x), f = kf(x), cy = f + 0.55 * H, up = Math.sin(a), rm = room(x), wob = 1 + ((0.16 + 0.12 * rm) * (fbm(x * 0.45, a * 1.3, 11) - 0.5) + 0.22 * rm * (fbm(x * 0.2 + 3, Math.cos(a) * 1.1, Math.sin(a) * 1.1) - 0.5) + 0.07 * (noise(x * 2.2, a * 4, 3) - 0.5)) * smooth(-0.6, 0.2, up), ca = Math.cos(a);
      return [cy + H * up * wob * (1 + 0.18 * rm * Math.sin((x - GX) * 0.8 + a * 1.3)), kz(x) + W * ca * wob * sideK(x, clamp(ca * 1.2, -1, 1))]; };
    const rim = []; for (let i = 0; i <= NR; i++) { let x = AX - 1.5; for (; x < AX + 8; x += 0.05) { const [y, z] = at(x, i); if (y < kf(x) + 0.05 || ground(x, z) >= y - 0.05) break; } rim.push(x); } // (where each part of the mouth meets the slope)
    const pos = [], idx = []; for (const x0 of xs) for (let i = 0; i <= NR; i++) { const x = Math.max(x0, rim[i]), [y, z] = at(x, i), f = kf(x); pos.push(x + 0.12 * (noise(x, i * 0.7, 5) - 0.5) * smooth(f + 0.2, f + 0.6, y), Math.max(y, f + 0.03 * noise(x * 2, 4, z * 2) - 0.04 * smooth(AX - 0.2, AX - 0.6, x)), z); }
    for (let q = 0; q < xs.length - 1; q++) for (let i = 0; i < NR; i++) { const a = q * (NR + 1) + i, b = a + NR + 1; idx.push(a, b, b + 1, a, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    { const n = g.attributes.normal, P = g.attributes.position; let q = 0; for (let i = 0; i < P.count; i += 3) q += (P.getY(i) - kf(P.getX(i)) - 0.5 * kH(P.getX(i))) * n.getY(i); if (q > 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); } } // (faces in)
    // the mouth's lip: the rock flaring out from the rim onto the slope (and the floor in front), covering where the floor's sheet was cut for it
    { const NS = 6, lp = [], li = [], cy0 = kf(AX) + 0.55 * kH(AX), base = []; for (let i = 0; i <= NR; i++) { const x = Math.max(xs[0], rim[i]), [y, z] = at(x, i); base.push([x, Math.max(y, kf(x)), z]); }
      for (let q = 0; q <= NS; q++) { const sc = 1 + 1.3 * (1 - q / NS); for (let i = 0; i <= NR; i++) { const [bx, by, bz] = base[i], z = kz(AX) + (bz - kz(AX)) * sc, yy = cy0 + (by - cy0) * sc;
        if (q === NS) { lp.push(bx, by, bz); continue; } let x, y; if (yy <= F0 + 0.3) { x = bx - 1.8 * (sc - 1) / 1.3; y = (mouthF(x, z) ?? ground(x, z)) + 0.04; } else { y = yy; for (x = AX - 5; x < AX + 10; x += 0.05) if (ground(x, z) >= y) break; x -= 0.08; }
        lp.push(x + 0.15 * (noise(x, y, z) - 0.5), y, z); } }
      for (let q = 0; q < NS; q++) for (let i = 0; i < NR; i++) { if (base[i][1] < kf(base[i][0]) + 0.12 && base[i + 1][1] < kf(base[i + 1][0]) + 0.12) continue; /* (only round the arch: the floor runs on under it by itself) */ const a = q * (NR + 1) + i, b = a + NR + 1; li.push(a, b, b + 1, a, b + 1, a + 1); }
      const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3)); lg.setIndex(li); lg.computeVertexNormals();
      { const n = lg.attributes.normal; let q = 0; for (let i = 0; i < n.count; i++) q += n.getX(i); if (q > 0) { li.reverse(); lg.setIndex(li); lg.computeVertexNormals(); } } // (faces the cavern)
      let li_ = 0; const LN = (NS + 1) * (NR + 1); void LN; // (the outer part like the slope it lies on, darkening into rock toward the rim)
      paint(lg, (x, y, z) => { const q = Math.floor(li_++ / (NR + 1)) / NS, m = smooth(0.45, 0.7, fbm(x * 0.09, 1, z * 0.09)), sl = [mix(0.022, 0.035, m), mix(0.045, 0.07, m), mix(0.045, 0.06, m)]; return ROCK.map((c, k) => mix(sl[k], c * (0.6 + 0.4 * fbm(x * 0.3, y * 0.3, z * 0.3)), smooth(0.45, 1, q))); },
        (x, y, z) => { const s_ = smooth(0.6, 0.78, fbm(x * 0.13 + 4, 2, z * 0.13)) * (0.3 + 0.7 * noise(x * 2.2, 0, z * 2.2)) ** 2 * 0.2; return s_ > 0.004 ? hue(hueAt(x, z) + 0.08, 0.9, 0.55).map((v) => v * s_) : null; });
      mesh(lg, mat({ side: THREE.DoubleSide }, 0.0045, 0.35, "", false, { name: "soil", scale: 2.6, k: 0.9, hue: 0.6, swirl: true })); }
    paint(g, (x, y, z) => { const fl = smooth(kf(x) + 0.25, kf(x) + 0.04, y); return ROCK.map((c, k) => mix(c * (0.7 + 0.5 * fbm(x * 0.3, y * 0.3, z * 0.3)), [0.03, 0.05, 0.045][k], fl)); },
      (x, y, z) => { const rm = smooth(GX - GRX - 1, GX - GRX + 1.5, x), q = smooth(0.48, 0.66, fbm(x * 0.6 + 6, y * 0.6, z * 0.6)) * (0.35 + 0.65 * noise(x * 3, y * 3, z * 3)) ** 2 * smooth(kf(x) + 0.05, kf(x) + 0.3, y); return q > 0.01 ? hue(noise(x * 0.35, y * 0.35, z * 0.35) * 1.6 + 0.1 * noise(x * 2, y * 2, z * 2), 0.9, 0.55).map((v) => v * (0.07 + 0.26 * rm) * q) : null; }); // (colorful moss all over its walls: the owner, "colorful moss adorning the walls")
    mesh(g, mat({ side: THREE.DoubleSide }, 0.0045, 0.3, "", false, { name: "rock", scale: 4, k: 0.9, swirl: true }));
    GSPECK = []; { const P = g.attributes.position, n = g.attributes.normal; for (let k = 0; k < 900; k++) { const i = Math.floor(r() * P.count), x = P.getX(i), y = P.getY(i); if (x < GX - GRX - 1 || y < kf(x) + 0.25) continue; GSPECK.push([x + n.getX(i) * 0.04, y + n.getY(i) * 0.04, P.getZ(i) + n.getZ(i) * 0.04, hue(r(), 1, 0.6).map((v) => v * rr(0.5, 1.5))]); } } }

  { const cv = document.createElement("canvas"); cv.width = 128; cv.height = 64; const c = cv.getContext("2d"); c.fillStyle = "#0b7a36"; c.fillRect(0, 0, 128, 64);
    c.strokeStyle = c.fillStyle = "#eafff0"; c.lineWidth = 5; c.lineCap = c.lineJoin = "round"; c.strokeRect(80, 10, 30, 44); // (the doorway)
    c.beginPath(); c.arc(60, 15, 5.5, 0, 2 * PI); c.fill(); c.beginPath(); c.moveTo(57, 23); c.lineTo(50, 38); c.lineTo(60, 46); c.lineTo(58, 56); c.moveTo(50, 38); c.lineTo(40, 48); c.lineTo(32, 46); c.moveTo(56, 27); c.lineTo(66, 33); c.lineTo(73, 28); c.moveTo(55, 27); c.lineTo(45, 28); c.lineTo(40, 34); c.stroke(); // (running for it)
    c.beginPath(); c.moveTo(10, 32); c.lineTo(26, 32); c.moveTo(18, 24); c.lineTo(26, 32); c.lineTo(18, 40); c.stroke(); // (the arrow: this way)
    c.save(); c.translate(128, 0); c.scale(-1, 1); const fl = c.getImageData(0, 0, 128, 64); c.restore(); void fl;
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.28), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(2.2, 2.2, 2.2) })); face.rotation.y = PI / 2; face.position.set(OUT.x + 0.051, OUT.y, OUT.z);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 0.6), new THREE.MeshBasicMaterial({ color: 0x0a0c0b })); box.position.set(OUT.x, OUT.y, OUT.z);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 4), new THREE.MeshBasicMaterial({ color: 0x050505 })); rod.position.set(OUT.x, OUT.y + 0.4, OUT.z);
    group.add(face, box, rod); }

  // ---- the giant mushroom: a stem with roots and glowing veins, a cap 44 m across, gills glowing underneath
  const stemAt = (t) => [M.x + 1.6 * Math.sin(t * 2.2) * t, M.z + 0.9 * Math.sin(t * 3.1 + 1) * t]; // (a lean that wanders as it rises)
  { const base = floorH(M.x, M.z) - 0.8, NA = 64, NT = 70, pos = [], idx = [], H = B - base + 0.4;
    for (let j = 0; j <= NT; j++) { const t = j / NT, [cx, cz] = stemAt(t), y = base + H * t; for (let i = 0; i <= NA; i++) { const a = i / NA * 2 * PI, rad = (3.0 + 1.2 * smooth(0.55, 1, t) + 0.25 * Math.sin(t * 9)) * (1 + 0.045 * Math.sin(a * 11 + t * 6 + 3 * noise(t * 5, a, 0)) + 0.06 * (noise(a * 2, t * 8, 1) - 0.5)) * (1 + 1.4 * (1 - t) ** 7 * (0.55 + 0.45 * Math.sin(a * 5 + 1))); pos.push(cx + Math.cos(a) * rad, y, cz + Math.sin(a) * rad); } }
    for (let j = 0; j < NT; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; idx.push(a, b, b + 1, a, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    { const n = g.attributes.normal, p = g.attributes.position; let s = 0; for (let i = 0; i < p.count; i += 11) { const [cx, cz] = stemAt((p.getY(i) - base) / H); s += (p.getX(i) - cx) * n.getX(i) + (p.getZ(i) - cz) * n.getZ(i); } if (s < 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); } }
    paint(g, (x, y) => { const t = (y - base) / H; return [mix(0.22, 0.3, t), mix(0.2, 0.26, t), mix(0.24, 0.33, t)]; },
      () => null); // (its veins are drawn per pixel: the "stem" shader)
    { const P = g.attributes.position, st = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const t = (P.getY(i) - base) / H, [cx, cz] = stemAt(t), a = Math.atan2(P.getZ(i) - cz, P.getX(i) - cx); st.set([Math.cos(a), Math.sin(a), t], i * 3); } g.setAttribute("aSt", new THREE.BufferAttribute(st, 3)); }
    mesh(g, mat({}, 0.0035, 0.25, "stem")); }
  { const prof = []; const TOP = B + 5.5, top = (r) => TOP - (TOP - (B - DROOP + 0.7)) * (r / CAPR) ** 1.7; // (the cap's outline: a dome flat on top, curving down to the rim like an umbrella's, and back under to the stem)
    for (let i = 0; i <= 30; i++) { const rr_ = CAPR * i / 30; prof.push([rr_, top(rr_), 0]); }
    prof.push([CAPR + 0.5, B - DROOP + 0.2, 0], [CAPR + 0.2, B - DROOP - 0.45, 1], [CAPR - 0.6, und(CAPR - 0.6) - 0.05, 1]); for (let i = 1; i <= 20; i++) { const rr_ = mix(CAPR - 0.6, 4.3, i / 20); prof.push([rr_, und(rr_), 1]); }
    const NA = 120, [cx, cz] = stemAt(1), pos = [], under = [], idx = [];
    for (let j = 0; j < prof.length; j++) for (let i = 0; i <= NA; i++) { const a = i / NA * 2 * PI, [pr, py, u] = prof[j], w = 1 + 0.035 * (fbm(Math.cos(a) * 2, Math.sin(a) * 2, 7) - 0.5) + 0.015 * Math.sin(a * 13); pos.push(cx + Math.cos(a) * pr * w, py + (u ? 0 : 0.6 * (noise(Math.cos(a) * pr * 0.2, Math.sin(a) * pr * 0.2, 2) - 0.5)) - 0.5 * smooth(CAPR - 3, CAPR, pr) * (0.5 + 0.5 * Math.sin(a * 7)), cz + Math.sin(a) * pr * w); under.push(u); }
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; idx.push(a, b + 1, b, a, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    { const n = g.attributes.normal, p = g.attributes.position; if (n.getY(0) < 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); } }
    const UND = g.attributes.position.count; let vi = 0;
    paint(g, () => (under[vi] ? [0.025, 0.02, 0.04] : [0.32, 0.12, 0.26]), (x, y, z) => { const u = under[vi++], d = Math.hypot(x - cx, z - cz); if (u) return hue(0.6 + 0.5 * noise(x * 0.15, 2, z * 0.15), 0.9, 0.5).map((c) => c * 0.12 * (0.4 + 0.6 * smooth(CAPR, 6, d))); const rim = smooth(CAPR - 2.5, CAPR + 0.3, d), spot = smooth(0.62, 0.72, noise(x * 0.35, y * 0.2, z * 0.35)); return hue(0.85 + 0.25 * noise(x * 0.05, 1, z * 0.05), 1, 0.6).map((c) => c * (1.1 * spot + 0.7 * rim)); });
    void UND; mesh(g, glow2);
    // the gills: thin fins radiating under the cap, glowing from the stem outwards
    const gp = [], gc = [], NG = 320; for (let k = 0; k < NG; k++) { const a = k / NG * 2 * PI + 0.004 * Math.sin(k * 7), r0 = 4.6, r1 = CAPR - 0.9 - 2.5 * ((k % 3) === 1 ? 1 : 0) * (k % 2); const pts = []; for (let i = 0; i <= 10; i++) { const rad = mix(r0, r1, i / 10), y = und(rad) - 0.05, dep = 2.2 * Math.sin(PI * (i / 10)) ** 0.7 + 0.15; pts.push([rad, y, dep]); }
      for (let i = 0; i < 10; i++) { const [ra, ya, da] = pts[i], [rb, yb, db] = pts[i + 1], ca = Math.cos(a), sa = Math.sin(a), q = [[ra, ya], [rb, yb], [rb, yb - db], [ra, ya - da]].map(([R, Y]) => [cx + ca * R, Y, cz + sa * R]); gp.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
        const col = (R, edge) => hue(k * 0.618 + 0.35 * R / CAPR + 0.15 * Math.sin(k * 0.37), 0.95, 0.6).map((c) => c * (edge ? 0.9 : 0.16) * (0.45 + 0.55 * smooth(CAPR, 5, R))); /* (softer fin to fin: hard bright edges shimmered into stripes) */ gc.push(...col(ra, 0), ...col(rb, 0), ...col(rb, 1), ...col(ra, 0), ...col(rb, 1), ...col(ra, 1)); } }
    const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(gp, 3)); gg.setAttribute("color", new THREE.Float32BufferAttribute(gc, 3)); mesh(gg, mat({ side: THREE.DoubleSide }, 0.0035, 0, "gills", true));
    // the cap's gift (the owner: "the edges of the cap emitting colored flecks, particles, as if it is giving life to all beneath it"): flecks of every color
    // let go all round the rim, drifting down and out in slow swirls to the ground, each fading in, glittering, fading out; worked out in the shader by time
    { const N = 4200, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), sd = new Float32Array(N * 4), fall = B - DROOP - floorH(M.x, M.z) + 1;
      for (let i = 0; i < N; i++) { const a = r() * 2 * PI, rad = CAPR + rr(-0.6, 0.4); pos.set([cx + Math.cos(a) * rad, B - DROOP - 0.2 + rr(-0.3, 0.3), cz + Math.sin(a) * rad], i * 3); col.set(hue(r(), 1, rr(0.55, 0.7), true).map((v) => v * rr(1.2, 2.4)), i * 3); sd.set([a, rr(32, 60), r(), rr(0.5, 1.5)], i * 4); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("aSd", new THREE.BufferAttribute(sd, 4));
      const m = new THREE.PointsMaterial({ size: 0.3, vertexColors: true, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); m.customProgramCacheKey = () => "capfleck"; // (the owner: "the whole cavern is raining" it: spread out over all of it, swirling as they fall)
      m.onBeforeCompile = (q) => { q.uniforms.uT = T; q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aSd; uniform float uT;").replace("#include <begin_vertex>", `#include <begin_vertex>
float life = fract(uT / aSd.y + aSd.z), fa = aSd.x + life * (0.6 + 0.9 * aSd.w) * sign(aSd.w - 1.0) + 0.25 * sin(uT * 0.05 + aSd.z * 9.0) * life, out_ = pow(life, 0.8) * (12.0 + 38.0 * aSd.w * fract(aSd.z * 13.7)) + 3.0 * sin(uT * 0.11 + aSd.z * 40.0) * life;
vec2 c = vec2(${cx.toFixed(2)}, ${cz.toFixed(2)}), d0 = transformed.xz - c; float r0 = length(d0);
transformed.xz = c + vec2(cos(fa), sin(fa)) * (r0 + out_) + 2.5 * life * vec2(sin(uT * 0.31 + aSd.z * 31.0), cos(uT * 0.23 + aSd.z * 17.0)) + 0.5 * vec2(sin(uT * 1.3 + aSd.z * 7.0), cos(uT * 1.1 + aSd.z * 5.0));
transformed.y -= ${fall.toFixed(2)} * pow(life, 1.15);
float al = smoothstep(0.0, 0.04, life) * smoothstep(1.0, 0.85, life) * (0.55 + 0.45 * sin(uT * (2.0 + 3.0 * aSd.w) + aSd.z * 60.0));
vColor.rgb *= al;`); q.fragmentShader = q.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.a *= smoothstep(0.5, 0.15, length(gl_PointCoord - 0.5)); /* (soft round flecks, not squares) */"); };
      const pts = new THREE.Points(g, m); pts.frustumCulled = false; group.add(pts); } }

  // ---- boulders, mossy, here and there (you walk round them)
  { const parts = []; for (let i = 0; boulders.length < 34 && i < 4000; i++) { const a = r() * 2 * PI, q = Math.sqrt(r()) * 0.95, x = C.x + Math.cos(a) * RX * q, z = C.z + Math.sin(a) * RZ * q; if (x < MOUTH + 10 || ell(x, z) > 0.85 || Math.abs(x - riverX(z)) < riverW(z) + 3 || Math.hypot(x - M.x, z - M.z) < 9 || Math.abs(z - pz(MOUTH)) < 4 && x < MOUTH + 40 || (x > AX - 16 && Math.abs(z - GZ) < 5)) continue; const rad = rr(0.6, 2.6); /* (none in the way to the grotto) */ if (boulders.some((b) => Math.hypot(b.x - x, b.z - z) < b.r + rad + 2)) continue; boulders.push({ x, z, r: rad });
      const g = new THREE.IcosahedronGeometry(rad, 2), p = g.attributes.position, s = rr(0, 99); for (let k = 0; k < p.count; k++) { const vx = p.getX(k), vy = p.getY(k), vz = p.getZ(k), f = 1 + 0.25 * (fbm(vx * 0.8 + s, vy * 0.8, vz * 0.8) - 0.5); p.setXYZ(k, x + vx * f * 1.1, floorH(x, z) - 0.25 * rad + Math.max(vy * f * 0.75, -0.3 * rad), z + vz * f); } g.deleteAttribute("uv"); g.deleteAttribute("normal"); g.computeVertexNormals(); parts.push(g); }
    for (const g of parts) paint(g, (x, y, z, nx, ny) => { const m = smooth(0.3, 0.8, ny) * smooth(0.4, 0.6, noise(x * 1.5, y * 1.5, z * 1.5)); return [mix(0.2, 0.06, m), mix(0.18, 0.18, m), mix(0.16, 0.08, m)]; }, (x, y, z, nx, ny) => { const s = smooth(0.5, 0.9, ny) * smooth(0.65, 0.8, noise(x * 3, y * 3, z * 3)); return s > 0.01 ? hue(hueAt(x, z) + 0.1, 0.9, 0.55).map((c) => c * 0.35 * s) : null; });
    for (const g of parts) mesh(g, rock); }

  // ---- the stepping stones
  { for (const s of stones) { const g = new THREE.CylinderGeometry(s.r * 0.9, s.r * 1.1, s.top - (C.y - 2.3), 16, 6), p = g.attributes.position; const h = s.top - (C.y - 2.3); for (let k = 0; k < p.count; k++) { const vx = p.getX(k), vy = p.getY(k), vz = p.getZ(k), top = vy > h / 2 - 0.01, mid = Math.abs(vy) < h / 2 - 0.01, f = (1 + 0.22 * (noise(vx * 3 + s.x, vy * 2, vz * 3) - 0.5)) * (mid ? 1.12 : 1); p.setXYZ(k, s.x + vx * f, C.y - 2.3 + h / 2 + vy + (top ? 0.05 * (noise(vx * 4, 0, vz * 4) - 0.5) - 0.22 * (vx * vx + vz * vz) / (s.r * s.r) : 0), s.z + vz * f); } g.deleteAttribute("normal"); g.deleteAttribute("uv"); g.computeVertexNormals(); paint(g, (x, y) => (y > WATER + 0.05 ? [0.11, 0.105, 0.1] : [0.04, 0.05, 0.045])); mesh(g, rock); } }

  // ---- the plants (instanced): small mushrooms, bulb flowers, glowing grass; each cluster in its own colour
  const geoCap = (() => { const g = new THREE.SphereGeometry(1, 12, 6, 0, 2 * PI, 0, PI / 2); g.scale(1, 0.55, 1); const p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const y = p.getY(i); c.push(...[1, 1, 1].map((v) => v * (0.55 + 0.45 * (1 - y / 0.55)))); } const u = new THREE.CircleGeometry(1, 12).rotateX(PI / 2); const q = u.attributes.position; for (let i = 0; i < q.count; i++) c.push(1.5, 1.5, 1.5); const m = new THREE.BufferGeometry(); const a = g.toNonIndexed(), b = u.toNonIndexed(); m.setAttribute("position", new THREE.Float32BufferAttribute([...a.attributes.position.array, ...b.attributes.position.array], 3)); const ca = []; for (let i = 0; i < a.attributes.position.count; i++) { const y = a.attributes.position.getY(i); ca.push(...[1, 1, 1].map((v) => v * (0.22 + 0.78 * Math.max(0, 1 - y / 0.55) ** 1.6))); } /* (brightest at the rim, dim on the crown) */ for (let i = 0; i < b.attributes.position.count; i++) ca.push(1.6, 1.6, 1.6); m.setAttribute("color", new THREE.Float32BufferAttribute(ca, 3)); return m; })();
  if (!geoCap.attributes.normal) geoCap.computeVertexNormals(); // (the glowing-cap look needs them: without, its sums went NaN and bloomed into white blobs)
  const geoStem = new THREE.CylinderGeometry(0.11, 0.16, 1, 7, 1).translate(0, 0.5, 0), geoBulb = new THREE.SphereGeometry(1, 10, 7).scale(0.6, 1, 0.6), geoStalk = new THREE.CylinderGeometry(0.015, 0.03, 1, 5, 1).translate(0, 0.5, 0);
  const geoBlades = (() => { const pos = [], col = []; for (let b = 0; b < 6; b++) { const a = b / 6 * 2 * PI + 0.3 * Math.sin(b * 3), lean = 0.25 + 0.2 * Math.sin(b * 5), hh = 0.7 + 0.3 * Math.cos(b * 7), w = 0.035; let prev = null; for (let i = 0; i <= 4; i++) { const t = i / 4, ox = Math.cos(a) * lean * t * t, oz = Math.sin(a) * lean * t * t, ww = w * (1 - t * 0.9), px = -Math.sin(a) * ww, pzz = Math.cos(a) * ww, L = [ox - px, hh * t, oz - pzz], R = [ox + px, hh * t, oz + pzz], k = 0.04 + 0.96 * t ** 2.2; if (prev) { pos.push(...prev[0], ...prev[1], ...R, ...prev[0], ...R, ...L); col.push(...Array(3).fill(prev[2]), ...Array(3).fill(prev[2]), ...Array(3).fill(k), ...Array(3).fill(prev[2]), ...Array(3).fill(k), ...Array(3).fill(k)); } prev = [L, R, k]; } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); return g; })();
  // the groves' tall mushrooms get finer shapes: a rounder cap, glowing brightest at its rim, gills fanning out underneath, rising to the stem; a stem that swells a little
  const geoBigCap = (() => { const pos = [], col = [], NA = 56, top = (a, e) => [Math.cos(a) * Math.cos(e), 0.55 * Math.sin(e), Math.sin(a) * Math.cos(e)], und = (a, t) => { const rr_ = mix(1, 0.07, t); return [Math.cos(a) * rr_, 0.02 + 0.16 * t * t, Math.sin(a) * rr_]; };
    const kt = (a, e) => { const y = Math.sin(e); return (0.2 + 0.8 * Math.max(0, 1 - y) ** 1.8) * (0.86 + 0.14 * Math.sin(a * 5 + y * 9) * Math.sin(a * 3 - 2)); }, ku = (i, t) => (i % 2 ? 1.7 : 0.55) * (0.35 + 0.65 * (1 - t));
    const quad = (A, B_, C_, D, ka, kb, kc, kd) => { pos.push(...A, ...B_, ...C_, ...A, ...C_, ...D); col.push(ka, ka, ka, kb, kb, kb, kc, kc, kc, ka, ka, ka, kc, kc, kc, kd, kd, kd); };
    for (let i = 0; i < NA; i++) { const a0 = i / NA * 2 * PI, a1 = (i + 1) / NA * 2 * PI; for (let j = 0; j < 7; j++) { const e0 = j / 7 * PI / 2, e1 = (j + 1) / 7 * PI / 2; quad(top(a0, e0), top(a0, e1), top(a1, e1), top(a1, e0), kt(a0, e0), kt(a0, e1), kt(a1, e1), kt(a1, e0)); }
      for (let j = 0; j < 4; j++) { const t0 = j / 4, t1 = (j + 1) / 4; quad(und(a0, t0), und(a1, t0), und(a1, t1), und(a0, t1), ku(i, t0), ku(i + 1, t0), ku(i + 1, t1), ku(i, t1)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; })();
  const geoBigStem = (() => { const g = new THREE.CylinderGeometry(0.1, 0.15, 1, 16, 8).translate(0, 0.5, 0), p = g.attributes.position, col = []; for (let i = 0; i < p.count; i++) { const y = p.getY(i), b = 1 + 0.18 * Math.sin(PI * y); p.setX(i, p.getX(i) * b); p.setZ(i, p.getZ(i) * b); const k = 0.5 + 1.6 * y ** 3; col.push(k, k, k); } g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; })();
  const inst = { cap: [], stem: [], bulb: [], bud: [], stalk: [], grass: [], bigcap: [], bigstem: [] }, Sc = new THREE.Vector3();
  const put = (list, x, y, z, sx, sy, sz, rx, ry, rz, c) => { E.set(rx, ry, rz); Q.setFromEuler(E); list.push({ m: new THREE.Matrix4().compose(V.set(x, y, z), Q, Sc.set(sx, sy, sz)), c }); };
  const litStem = (x, y, z, k) => { const L = lightAt(x, y + 0.5, z, 0, 1, 0, [0, 0, 0]); return L.map((v) => v * k); };
  function plant(c, x, z, big) {
    const y = floorAt(x, z), col = hue(c.hue + rr(-0.04, 0.04), 1, 0.55), d = c.dim || 1;
    if (c.kind === "shroom") { const h = rr(0.15, 0.6) * big, w = h * rr(0.5, 0.9), tilt = rr(-0.25, 0.25), yaw = rr(0, 2 * PI); put(inst.stem, x, y - 0.02, z, h * 0.9, h, h * 0.9, tilt, yaw, 0, litStem(x, y, z, 0.6)); put(inst.cap, x + Math.sin(tilt) * h * Math.sin(yaw) * 0, y + h * 0.98, z, w, w, w, tilt * 0.6, yaw, 0, col.map((v) => v * 0.75 * d)); } /* (0.75: at 1.7 they burnt white under the glowing-cap look) */
    else if (c.kind === "flower") { const h = (c.small ? rr(0.25, 0.9) : rr(1.6, 5.6)) * big, s = rr(0.06, 0.12) * big, bc = hue(r() < 0.35 ? r() : c.hue + rr(-0.22, 0.22), 1, rr(0.5, 0.65), true).map((v) => v * rr(0.7, 1.3)), lean = rr(-0.3, 0.3), yaw = rr(0, 2 * PI); put(inst.stalk, x, y, z, 1, h, 1, lean, yaw, 0, litStem(x, y, z, 0.4)); const tx = x + Math.sin(lean) * h * Math.sin(yaw) * -1, tz = z + Math.sin(lean) * h * Math.cos(yaw) * 0; void tx; void tz; E.set(lean, yaw, 0); Q.setFromEuler(E); V.set(0, h, 0).applyQuaternion(Q); put(inst.bud, x + V.x, y + V.y, z + V.z, s, s * 1.7, s, lean, yaw, 0, bc.map((v) => v * 2.4 * d)); }
    else put(inst.grass, x, y - 0.02, z, rr(0.5, 1.1) * big, rr(0.5, 1.2) * big, rr(0.5, 1.1) * big, 0, rr(0, 2 * PI), 0, col.map((v) => v * 1.1 * d));
  }
  for (const c of clusters) for (let i = 0; i < c.n; i++) { const a = r() * 2 * PI, q = Math.sqrt(r()) * c.spread, x = c.x + Math.cos(a) * q, z = c.z + Math.sin(a) * q; if (x > MOUTH && place(x, z) === null) continue; plant(c, x, z, c.dim ? 0.6 : i === 0 && r() < 0.25 ? 2.6 : 1); }
  for (let i = 0; i < 1100; i++) { const a = r() * 2 * PI, q = Math.sqrt(r()) * 0.93, x0 = C.x + Math.cos(a) * RX * q, z0 = C.z + Math.sin(a) * RZ * q; if (x0 < MOUTH + 3 || place(x0, z0) === null || (x0 > KX - 6 && Math.abs(z0 - GZ) < 2.5)) continue; const hh = hueAt(x0, z0) + rr(-0.1, 0.1), n = 2 + Math.floor(r() * 7), sz = rr(0.85, 1.4);
    for (let k = 0; k < n; k++) { const x = x0 + rr(-0.7, 0.7), z = z0 + rr(-0.7, 0.7); if (place(x, z) === null) continue; plant({ kind: "flower", hue: hh, dim: 0.7 }, x, z, sz * rr(0.7, 1.15)); } } // (reeds in bunches all over (the owner: "lots more and taller reeds"), their buds in all colors)
  for (const L of lanterns) { put(inst.stalk, L.x, L.y, L.z, 4, L.h, 4, L.lean, L.yaw, 0, litStem(L.x, L.y, L.z, 0.18)); put(inst.bulb, L.tip[0], L.tip[1] - 0.2, L.tip[2], 0.35, 0.55, 0.35, L.lean + PI, L.yaw, 0, hue(L.hh, 1, 0.6).map((v) => v * 2.6)); }
  for (const G of groves) for (let i = 0; i < G.n; i++) { const a = r() * 2 * PI, q = i === 0 ? 0 : rr(1.5, 4.5), x = G.x + Math.cos(a) * q, z = G.z + Math.sin(a) * q; if (place(x, z) === null) continue; const y = floorH(x, z), h = (i === 0 ? rr(4.5, 6) : rr(2.5, 4.5)), w = h * rr(0.5, 0.75), tilt = rr(-0.2, 0.2), yaw = rr(0, 2 * PI); put(inst.bigstem, x, y - 0.1, z, h * 0.75, h + 0.35 * w, h * 0.75, tilt, yaw, 0, litStem(x, y, z, 0.16).map((v, k) => v + hue(G.hh, 1, 0.5)[k] * 0.05)); E.set(tilt, yaw, 0); Q.setFromEuler(E); V.set(0, h * 0.97, 0).applyQuaternion(Q); put(inst.bigcap, x + V.x, y + V.y - 0.05 * w, z + V.z, w, w * rr(0.7, 1.0), w, tilt * 0.6, yaw, 0, hue(G.hh + rr(-0.04, 0.04), 1, 0.5).map((v) => v * 0.75)); }
  const glowI = mat({}, 0.0035, 0, "inst", true), stemI = mat({}, 0.0045, 0.5, "inst");
  for (const [k, g, m] of [["cap", geoCap, mat({}, 0.0035, 0, "cap", true)], ["stem", geoStem, stemI], ["bulb", geoBulb, glowI], ["bud", new THREE.SphereGeometry(1, 6, 4).scale(0.6, 1, 0.6), glowI], ["stalk", geoStalk, stemI], ["grass", geoBlades, mat({ side: THREE.DoubleSide }, 0.0035, 0, "inst", true)], ["bigcap", geoBigCap, mat({ side: THREE.DoubleSide }, 0.0035, 0.2, "cap", true)], ["bigstem", geoBigStem, stemI]]) { const L = inst[k]; if (!L.length) continue; if (!g.attributes.color) { const n = g.attributes.position.count; g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); } const o = new THREE.InstancedMesh(g, m, L.length); L.forEach((q, i) => { o.setMatrixAt(i, q.m); o.setColorAt(i, new THREE.Color(...q.c)); }); o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true; o.computeBoundingSphere(); grounded(o); group.add(o); }

  // ---- the underbrush (the owner: "more underbrush that you walk through"): ferns, leafy bushes and dark grass in drifts over the floor, tree ferns here and
  // there; foliage, not lights: each lit by the glowing plants near it (dark away from them), a few glowing specks on some. Grouped by 32 m squares so what's
  // behind you isn't drawn, and on layer 1, which the river's reflection doesn't see (it would draw it all twice)
  { const fern = (() => { const pos = [], col = []; for (let f = 0; f < 6; f++) { const a = f / 6 * 2 * PI + 0.4 * Math.sin(f * 2.7), up = 0.55 + 0.25 * Math.sin(f * 1.9), L = 0.85 + 0.25 * Math.cos(f * 3.3), ca = Math.cos(a), sa = Math.sin(a), pts = [];
      for (let i = 0; i <= 6; i++) { const t = i / 6, d = L * t, y = up * Math.sin(PI * 0.62 * t) * 1.1 - 0.25 * t * t, w = 0.13 * Math.sin(PI * Math.min(1, t * 1.15)) ** 0.6 * (i % 2 ? 1 : 0.55); pts.push([ca * d, y, sa * d, w, 0.35 + 0.65 * t]); }
      for (let i = 0; i < 6; i++) { const [x0, y0_, z0, w0, k0] = pts[i], [x1, y1, z1, w1, k1] = pts[i + 1], px = -sa, pz_ = ca, A = [x0 - px * w0, y0_, z0 - pz_ * w0], B_ = [x0 + px * w0, y0_, z0 + pz_ * w0], C_ = [x1 + px * w1, y1, z1 + pz_ * w1], D = [x1 - px * w1, y1, z1 - pz_ * w1]; pos.push(...A, ...B_, ...C_, ...A, ...C_, ...D); col.push(...[k0, k0, k0], ...[k0, k0, k0], ...[k1, k1, k1], ...[k0, k0, k0], ...[k1, k1, k1], ...[k1, k1, k1]); } }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); return g; })();
    const bush = (() => { let q = 5; const rq = () => (q = q * 16807 % 2147483647) / 2147483647, pos = [], col = []; for (let l = 0; l < 16; l++) { const a = rq() * 2 * PI, e = 0.15 + rq() * 1.1, len = 0.35 + rq() * 0.25, wd = 0.13 + rq() * 0.08, base = [Math.cos(a) * 0.08, 0.15 + rq() * 0.35, Math.sin(a) * 0.08], dir = [Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)], side = [-Math.sin(a), 0, Math.cos(a)], tip = base.map((v, k) => v + dir[k] * len), mid = base.map((v, k) => v + dir[k] * len * 0.45), L_ = mid.map((v, k) => v - side[k] * wd), R_ = mid.map((v, k) => v + side[k] * wd), kb = 0.45, kt = 0.75 + 0.25 * e;
        pos.push(...base, ...R_, ...tip, ...base, ...tip, ...L_); col.push(kb, kb, kb, kt, kt, kt, 1, 1, 1, kb, kb, kb, 1, 1, 1, kt, kt, kt); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); return g; })();
    const LEAF = [[0.05, 0.2, 0.12], [0.04, 0.15, 0.19], [0.15, 0.07, 0.18], [0.11, 0.19, 0.05], [0.04, 0.18, 0.16]], CH = 32, sets = new Map(), sp = [], sc = [];
    const add = (kind, x, y, z, sx, sy, sz, rx, ry, c) => { const k = kind + "|" + Math.floor(x / CH) + "|" + Math.floor(z / CH); if (!sets.has(k)) sets.set(k, []); E.set(rx, ry, 0); Q.setFromEuler(E); sets.get(k).push([new THREE.Matrix4().compose(V.set(x, y, z), Q, Sc.set(sx, sy, sz)), c]); };
    const leafAt = (x, z) => { const f = fbm(x * 0.03 + 21, 4, z * 0.03) * LEAF.length * 1.6 % LEAF.length, a = LEAF[Math.floor(f)], b = LEAF[(Math.floor(f) + 1) % LEAF.length], t = smooth(0, 1, f % 1); return a.map((v, k) => mix(v, b[k], t)); };
    const specks = (x, y, z, rad, n, hh) => { for (let i = 0; i < n; i++) { const a = r() * 2 * PI, q = rad * Math.sqrt(r()); sp.push(x + Math.cos(a) * q, y + rr(0.2, 1) * rad * 0.8, z + Math.sin(a) * q); sc.push(...hue(hh + rr(-0.05, 0.05), 1, 0.6).map((v) => v * rr(0.6, 1.6))); } };
    const lit = (x, y, z, k) => { const L = lightAt(x, y + 0.6, z, 0, 1, 0, [0, 0, 0]), a = leafAt(x, z); return a.map((v, i) => v * Math.min(L[i], 3) * k * rr(0.75, 1.25)); };
    let n = 0; for (let i = 0; i < 52000 && n < 0; i++) /* (no ferns or bushes on the ground any more: the owner, 2026-12-09, "kill the bushes/fern things entirely") */ { const a = r() * 2 * PI, q = Math.sqrt(r()) * 0.95, x = C.x + Math.cos(a) * RX * q, z = C.z + Math.sin(a) * RZ * q; if (x < MOUTH + 1 || ell(x, z) > 0.86) continue;
      const dens = 0.1 + 0.9 * smooth(0.36, 0.62, fbm(x * 0.04 + 11, 0, z * 0.04)) + 0.3 * smooth(riverW(z) + 9, riverW(z) + 1.5, Math.abs(x - riverX(z))); if (r() > dens * 0.85) continue; const y = place(x, z); if (y === null || (Math.abs(z - pz(MOUTH)) < 1.1 && x < MOUTH + 24)) continue; n++;
      const t = r(), hh = hueAt(x, z) + rr(-0.06, 0.06), yaw = rr(0, 2 * PI);
      if (t < 0.8) { const s_ = rr(1.6, 3.2); add("fern", x, y - 0.03, z, s_, s_ * rr(0.8, 1.3), s_, rr(-0.1, 0.1), yaw, lit(x, y, z, 2.2)); if (r() < 0.3) specks(x, y + 0.2 * s_, z, 0.8 * s_, 2 + Math.floor(r() * 4), hh); }
      else { const s_ = rr(1.8, 3.4); add("bush", x, y - 0.05, z, s_, s_ * rr(0.7, 1.2), s_, 0, yaw, lit(x, y, z, 2)); if (r() < 0.35) specks(x, y + 0.2 * s_, z, 0.55 * s_, 3 + Math.floor(r() * 5), hh); }
      }
    // tree ferns, 3-6 m, a crown of big fronds on a shaggy trunk
    for (let i = 0, k = 0; i < 4000 && k < 380; i++) { const a = r() * 2 * PI, q = Math.sqrt(r()) * 0.9, x = C.x + Math.cos(a) * RX * q, z = C.z + Math.sin(a) * RZ * q; if (x < MOUTH + 8 || ell(x, z) > 0.78) continue; const y = place(x, z); if (y === null || Math.hypot(x - M.x, z - M.z) < 9 || Math.abs(x - riverX(z)) < riverW(z) + 2.5) continue; k++;
      const h = rr(3, 6), lean = rr(-0.12, 0.12), yaw = rr(0, 2 * PI), hh = hueAt(x, z); add("trunk", x, y - 0.1, z, 7, h, 7, lean, yaw, lit(x, y, z, 1.2)); E.set(lean, yaw, 0); Q.setFromEuler(E); V.set(0, h, 0).applyQuaternion(Q); const s_ = rr(2.6, 3.6); add("fern", x + V.x, y + V.y - 0.2, z + V.z, s_, s_ * 0.8, s_, lean, yaw, lit(x, y + h * 0.5, z, 2.4)); specks(x + V.x, y + V.y - 0.3, z + V.z, s_ * 0.9, 10 + Math.floor(r() * 10), hh); }
    const G_ = { fern, bush, blades: geoBlades, trunk: geoStalk }, m = mat({ side: THREE.DoubleSide }, 0.0045, 0.35, "inst");
    for (const [k, list] of sets) { const o = new THREE.InstancedMesh(G_[k.split("|")[0]], m, list.length); list.forEach(([mm, c], i) => { o.setMatrixAt(i, mm); o.setColorAt(i, new THREE.Color(...c)); }); o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; o.computeBoundingSphere(); grounded(o); o.layers.set(1); group.add(o); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(sc, 3)); group.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.055, vertexColors: true, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); }

  // lights that live (the owner: "have the ceiling lights twinkle and dance"): each point drifts on its own slow loop and twinkles at its own pace (aPh: its phase)
  const lively = (size, reach, deep) => { const m = new THREE.PointsMaterial({ size, vertexColors: true, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); m.customProgramCacheKey = () => "lively" + reach + deep;
    m.onBeforeCompile = (q) => { q.uniforms.uT = T; q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nattribute float aPh; uniform float uT;").replace("#include <begin_vertex>", `#include <begin_vertex>
float f = 0.15 + 0.25 * fract(aPh * 7.13); transformed += ${reach.toFixed(2)} * vec3(sin(uT * f + aPh), 0.5 * sin(uT * f * 0.73 + aPh * 2.1), cos(uT * f * 1.21 + aPh * 3.7));
float tw = 0.5 + 0.5 * sin(uT * (0.7 + 2.2 * fract(aPh * 3.71)) + aPh * 5.0); vColor.rgb *= ${deep.toFixed(2)} + (1.0 - ${deep.toFixed(2)}) * tw * tw * (0.6 + 0.4 * sin(uT * 3.1 + aPh * 11.0));`); }; return m; };
  const phases = (n) => new THREE.Float32BufferAttribute(Float32Array.from({ length: n }, () => r() * 100), 1);
  { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(GSPECK.flatMap((p) => p.slice(0, 3)), 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(GSPECK.flatMap((p) => p[3]), 3)); g.setAttribute("aPh", phases(GSPECK.length)); const o = new THREE.Points(g, lively(0.06, 0.08, 0.2)); o.frustumCulled = false; group.add(o); } // (the grotto's walls alive with little twinkling lights)
  // ---- the ceiling: glow-worm stars in the dark above, threads of glowing beads hanging down out of it
  { const pos = [], col = []; for (let i = 0; i < 9000; i++) { const a = r() * 2 * PI, e = Math.asin(rr(0.22, 1)), p = vault(a, e), k = 0.96 - 0.01 * r(); if (r() > 0.12 + 0.88 * smooth(0.36, 0.62, fbm(p[0] * 0.025 + 3, p[1] * 0.05, p[2] * 0.025) + 0.25 * (noise(p[0] * 0.11, p[1] * 0.11, p[2] * 0.11) - 0.5))) continue; const x = C.x + (p[0] - C.x) * k, y = C.y + (p[1] - C.y) * k, z = C.z + (p[2] - C.z) * k; if (x < MOUTH + 4) continue; pos.push(x, y, z); col.push(...hue(0.48 + rr(-0.06, 0.12) + (r() < 0.08 ? rr(0.2, 0.5) : 0), 0.8, 0.6).map((v) => v * rr(0.8, 2.6))); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("aPh", phases(pos.length / 3)); const st = new THREE.Points(g, lively(0.34, 0.9, 0.15)); st.frustumCulled = false; group.add(st); }
  { const parts = [], lp = [], lc = [], bp = [], bc = []; for (let i = 0; i < 55; i++) { const a = r() * 2 * PI, e = rr(0.45, 1.3), p = vault(a, e); if (p[0] < MOUTH + 10) continue; const len = rr(2, 13), rad = len * rr(0.12, 0.2), g = new THREE.ConeGeometry(rad, len, 9, 4).rotateX(PI); const q = g.attributes.position; for (let k = 0; k < q.count; k++) { const f = 1 + 0.3 * (noise(q.getX(k) * 2 + i, q.getY(k) * 0.7, q.getZ(k) * 2) - 0.5); q.setXYZ(k, p[0] + q.getX(k) * f, p[1] - len / 2 + 1 + q.getY(k), p[2] + q.getZ(k) * f); } g.deleteAttribute("normal"); g.deleteAttribute("uv"); g.computeVertexNormals(); parts.push(g);
      const tip = [p[0], p[1] - len + 1, p[2]], hh = 0.45 + rr(-0.05, 0.15); for (let t = 0; t < (r() < 0.45 ? 1 + Math.floor(r() * 3) : 0); t++) { const ox = rr(-0.4, 0.4) * rad, oz = rr(-0.4, 0.4) * rad, L = rr(2, 9); lp.push(tip[0] + ox, tip[1] + 0.3, tip[2] + oz, tip[0] + ox, tip[1] - L, tip[2] + oz); lc.push(0.02, 0.05, 0.06, 0.01, 0.03, 0.04); for (let y = 0.3; y < L; y += rr(0.12, 0.3)) { bp.push(tip[0] + ox, tip[1] - y, tip[2] + oz); bc.push(...hue(hh, 0.8, 0.6).map((v) => v * rr(0.4, 1.2) * (1 - 0.6 * y / L))); } } }
    /* (the stalactites' rock isn't drawn: it showed where the ceiling is; their threads hang out of the dark) */
    const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute("color", new THREE.Float32BufferAttribute(lc, 3)); group.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8 })));
    const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute("color", new THREE.Float32BufferAttribute(bc, 3)); bg.setAttribute("aPh", phases(bp.length / 3)); group.add(new THREE.Points(bg, lively(0.09, 0.0, 0.45))); }

  // ---- the river: a mirror of everything glowing, rippling as it flows (+z), dark and a little clear
  const RZ0 = -RZ - 6, RZ1 = RZ + 6, RXc = C.x + 38, RW = 40;
  const water = new Reflector(new THREE.PlaneGeometry(RW, RZ1 - RZ0), { textureWidth: 1024, textureHeight: 1024, clipBias: 0.003, shader: { name: "river", uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uT: T },
    vertexShader: "uniform mat4 textureMatrix; varying vec4 vU; varying vec3 vW; void main() { vU = textureMatrix * vec4(position, 1.0); vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uT; varying vec4 vU; varying vec3 vW; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() { vec2 q = vW.xz * vec2(1.3, 0.55) - vec2(0.0, uT * 1.1), q2 = vW.xz * vec2(3.1, 1.6) - vec2(uT * 0.2, uT * 2.3); vec2 d = vec2(n(q) - 0.5, n(q + 17.0) - 0.5) * 0.6 + vec2(n(q2) - 0.5, n(q2 + 5.0) - 0.5) * 0.4;
      vec3 v = cameraPosition - vW; float l = length(v), f = 0.25 + 0.65 * pow(clamp(1.0 - v.y / l, 0.0, 1.0), 2.5); vec2 u = vU.xy / vU.w + d * 0.035 * (1.0 + 4.0 / (l + 2.0));
      vec3 c = min(texture2D(tDiffuse, u).rgb, vec3(5.0)) * f; c *= 0.8 + 0.5 * smoothstep(0.58, 0.8, n(q2 * 1.7 + d * 3.0)); c += vec3(0.004, 0.009, 0.012);
      c = mix(c, ${HAZE}, 1.0 - exp(-l * 0.0045)); gl_FragColor = vec4(c, 0.86); }` } });
  water.rotation.x = -PI / 2; water.position.set(RXc, WATER, (RZ0 + RZ1) / 2); water.material.transparent = true; water.renderOrder = 2; group.add(water);
  // the river's bed under it (dark, wet, a few glowing pebbles), already part of the floor sheet

  // ---- the life: a few spores drifting, a few fish glimmering under the water
  const SP = 46, spP = new Float32Array(SP * 3), spC = new Float32Array(SP * 3), spV = [], spH = []; const spG = new THREE.BufferGeometry(); spG.setAttribute("position", new THREE.BufferAttribute(spP, 3)); spG.setAttribute("color", new THREE.BufferAttribute(spC, 3));
  const spores = new THREE.Points(spG, new THREE.PointsMaterial({ size: 0.05, vertexColors: true, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); spores.frustumCulled = false; group.add(spores);
  const respawn = (i, me, under) => { if (under || i < 16) { const a = r() * 2 * PI, q = Math.sqrt(r()) * (CAPR - 3), [cx, cz] = stemAt(1); spP.set([cx + Math.cos(a) * q, und(q) - rr(0.5, 3.5), cz + Math.sin(a) * q], i * 3); spV[i] = [rr(-0.08, 0.08), -rr(0.12, 0.3), rr(-0.08, 0.08)]; } else { const x = me.x + rr(-18, 18), z = me.z + rr(-18, 18); spP.set([x, floorH(x, z) + rr(0.3, 5), z], i * 3); spV[i] = [rr(-0.1, 0.1), rr(0.02, 0.12), rr(-0.1, 0.1)]; } spH[i] = [hue(rr(0.4, 0.95), 0.8, 0.65), rr(0, 2 * PI), rr(0.6, 1.6), 0]; };
  const fish = []; { const g = new THREE.SphereGeometry(1, 10, 6).scale(0.32, 0.07, 0.1); for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(...hue([0.5, 0.55, 0.85, 0.45, 0.62][i], 1, 0.6)).multiplyScalar(1.4), transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); group.add(m); fish.push({ m, z: rr(-60, 60), off: rr(-0.5, 0.5), v: rr(0.25, 0.6) * (r() < 0.5 ? -1 : 1), ph: rr(0, 9), dart: 0 }); } }
  let first = true;
  function frame(dt, me) {
    T.value += dt;
    if (first) { for (let i = 0; i < SP; i++) respawn(i, me); first = false; }
    for (let i = 0; i < SP; i++) { const p = spP, v = spV[i], H = spH[i]; H[3] += dt; v[0] += Math.sin(T.value * 0.3 + i) * 0.01 * dt; v[2] += Math.cos(T.value * 0.27 + i * 1.7) * 0.01 * dt; for (let k = 0; k < 3; k++) p[i * 3 + k] += v[k] * dt; const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
      const gone = i < 16 ? y < floorH(x, z) + 0.2 : Math.hypot(x - me.x, z - me.z) > 22 || y > floorH(x, z) + 7; if (gone) respawn(i, me); const tw = (0.55 + 0.45 * Math.sin(T.value * H[2] + H[1])) * Math.min(1, H[3] / 2); spC.set(H[0].map((c) => c * 1.6 * tw), i * 3); }
    spG.attributes.position.needsUpdate = spG.attributes.color.needsUpdate = true;
    for (const f of fish) { if (f.dart > 0) f.dart -= dt; else if (Math.random() < dt * 0.05) f.dart = 0.6; const sp = f.v * (f.dart > 0 ? 4 : 1); f.z += sp * dt; if (f.z > 70) f.z = -70; if (f.z < -70) f.z = 70; const w = riverW(f.z), x = riverX(f.z) + f.off * w * 0.8 + 0.3 * Math.sin(T.value * 0.4 + f.ph), dx = riverX(f.z + Math.sign(sp) * 0.5) - riverX(f.z);
      f.m.position.set(x, WATER - 0.35 - 0.15 * Math.sin(T.value * 0.3 + f.ph), f.z); f.m.rotation.set(0, -Math.atan2(Math.sign(sp) * 0.5, dx) + PI / 2 + 0.15 * Math.sin(T.value * 6 + f.ph), 0); f.m.material.opacity = 0.5 + 0.35 * Math.sin(T.value * 0.7 + f.ph); }
  }
  const riverNear = (x, z) => { let best = 1e9, bz = z; for (let dz = -30; dz <= 30; dz += 2) { const zz = z + dz, d = Math.hypot(x - riverX(zz), dz); if (d < best) { best = d; bz = zz; } } return { d: Math.max(0, best - riverW(bz)), x: riverX(bz), z: bz }; };
  return { group, free, floor, frame, water, MOUTH, lights: lights.length, riverNear, inside: (x) => x > H2x + 0.2, C, M, WATER };
}
