// Where the bar's door is (never tell the owner: no spoilers), and the recess dug for it. The worker does both before the walls are made.
import { layout, ORG, VOX, VX, VY, VZ, MOUTH, FLOOR, Cave } from "./cave.js";
const HALF = 1.35, TALL = 2.8, DEEP = 2.4; // the recess: half its width, its height, how far back the door stands
// a stretch of wall flat enough, level ground before it, nothing but ice behind it, in a room the caves' numbers pick. From the mouth: x, y (the floor), z: the door's foot; and the way it faces
export function doorSpot(cave, seed) {
  const W = layout(seed), y0 = cave.y0, sd = (x, y, z) => cave.sd(x + MOUTH.x, y + y0, z + MOUTH.z); let s = (seed * 7919 + 13) % 2147483647; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 5; i++) rnd();
  let best = null; for (const [p, r] of W.rooms) { const luck = rnd() * 2.2; if (r > 9 || p[1] > FLOOR + 3 || Math.hypot(p[0] - W.start[0], p[2] - W.start[2]) < 14) continue;
    for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * Math.PI, c = Math.cos(a), q = Math.sin(a), D = []; let lo = 9e9, hi = 0;
      for (const u of [-1.35, -0.7, 0, 0.7, 1.35]) for (const h of [0.5, 1.4, 2.3, 2.9]) { let d = 0; while (d < 11 && sd(p[0] + c * d - q * u, p[1] + h, p[2] + q * d + c * u) < 0) d += 0.1; D.push(d); lo = Math.min(lo, d); hi = Math.max(hi, d); }
      if (lo < 2.6 || hi > 10) continue; const f = lo - 0.15, x = p[0] + c * f, z = p[2] + q * f; let room = 0; for (const b of [1.2, 2.2, 3.2]) if (b < f + 1) room = Math.max(room, 1.45 + sd(x - c * b, p[1] + 1.05, z - q * b)); // (the rover must fit before it)
      const deep = hi - lo + DEEP; let thin = 0; for (let b = hi - f + 0.5; b <= deep + 1.3; b += 0.45) for (const u of [-1.8, 0, 1.8]) for (const h of [-0.6, 1.4, 3.4]) thin = Math.max(thin, 0.35 - sd(x + c * b - q * u, p[1] + h, z + q * b + c * u)); // (another tunnel behind: no good)
      const floor = [0.2, 1, 2].map((b) => cave.floor(x - c * b + MOUTH.x, p[1] + y0 + 1, z - q * b + MOUTH.z) - y0), bump = Math.max(...floor) - Math.min(...floor), cost = (hi - lo) + Math.max(0, room) * 8 + bump * 2 + luck + (thin > 0 ? 20 + thin * 10 : 0); if (!best || cost < best.cost) best = { x: x + c * deep, z: z + q * deep, y: floor[0], yaw: a + Math.PI, deep, f, cost, thin, fit: room, rough: hi - lo, bump }; } }
  return best;
}
export function digDoor(cave, seed) {
  const d = doorSpot(new Cave(cave, 0), seed), c = -Math.cos(d.yaw), q = -Math.sin(d.yaw), f = cave.f, a = (v, o, n) => Math.max(0, Math.min(n - 1, Math.round((v - o) / VOX))), R = d.deep + 3;
  for (let k = a(d.z - R, ORG.z, VZ); k <= a(d.z + R, ORG.z, VZ); k++) for (let j = a(d.y - 2, ORG.y, VY); j <= a(d.y + 5, ORG.y, VY); j++) for (let i = a(d.x - R, ORG.x, VX); i <= a(d.x + R, ORG.x, VX); i++) {
    const x = ORG.x + i * VOX - d.x, y = ORG.y + j * VOX - d.y, z = ORG.z + k * VOX - d.z, b = x * c + z * q, u = -x * q + z * c, rough = 0.12 * Math.sin(b * 2.1 + y * 1.7) * Math.sin(y * 1.3 + u), B = Math.max(-d.deep - 0.8 - b, b - 0.75), U = Math.abs(u) - HALF + rough, H = Math.max(-y, y - TALL + 0.35 * u * u / (HALF * HALF) + rough), v = Math.max(B, U, H), o = (k * VY + j) * VX + i; if (v < f[o]) f[o] = v; }
  return d;
}
