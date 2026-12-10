// Charon's ground under the base's rover (the owner, 2026-12-09: "a rover garage! Where I can get on a rover and then go drivin' around Charon"): how high the
// ground is at a point of the base's own frame (basegeo.js: x, z on the ground, y up), the very triangles charonview.js draws at its finest (level LEVELS),
// so the wheels sit on what you see; plus the garage's floor and the ramp out of its door.
import * as THREE from "three";
import { CR, LEVELS, GRID, height, FACES, dirAt, detailFor } from "./charon.js";
import { BASE, toBody } from "./charonview.js";
import { GARAGE } from "./basegeo.js";
import * as PG from "./portalgeo.js";
const CS = 2 / 2 ** LEVELS / GRID, { oct: OCT, fine: FINE } = detailFor(CR * CS); // (as charon.js patch() works them out)
const w = new THREE.Vector3(), Yb = new THREE.Vector3(), memo = new Map(), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
toBody(BASE.at(0, 1, 0), Yb); toBody(BASE.at(0, 0, 0), w); Yb.sub(w); // (the base's up, in Charon's own directions)
function corner(f, a, b) { const k = f * 1e8 + a * 1e4 + b; let p = memo.get(k); if (!p) { if (memo.size > 20000) memo.clear(); const n = dirAt(f, -1 + a * CS, -1 + b * CS), r = CR + height(...n, OCT, FINE); p = n.map((q) => q * r); memo.set(k, p); } return p; }
export function terrain(x, z) {
  toBody(BASE.at(x, 0, z), w); const l = w.length(), n = [w.x / l, w.y / l, w.z / l]; let f = 0, best = -2; FACES.forEach(([A], i) => { const d = dot(n, A); if (d > best) { best = d; f = i; } });
  const [A, B, C] = FACES[f], u = (dot(n, B) / dot(n, A) + 1) / CS, v = (dot(n, C) / dot(n, A) + 1) / CS, a = Math.floor(u), b = Math.floor(v), fu = u - a, fv = v - b;
  const [P, Q, R] = fu + fv < 1 ? [corner(f, a, b), corner(f, a + 1, b), corner(f, a, b + 1)] : [corner(f, a + 1, b), corner(f, a + 1, b + 1), corner(f, a, b + 1)];
  const e1 = [Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]], e2 = [R[0] - P[0], R[1] - P[1], R[2] - P[2]], N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], r = dot(N, P) / dot(N, n);
  return (r - l) / (Yb.x * n[0] + Yb.y * n[1] + Yb.z * n[2]); }
// the garage's floor (y 0) and its ramp down to the ground outside the door
export function ground(x, z) { const G = GARAGE, t = terrain(x, z); if (x > G.x0 && x < G.x1 && z > G.z0 && z < G.z1) return 0; if (x > G.dx0 - 0.3 && x < G.dx1 + 0.3 && z >= G.z1 && z < G.z1 + G.ramp) return Math.max(t, -0.25 * (z - G.z1) / G.ramp);
  if (Math.abs(x - PG.HX) < PG.TS / 2 + 0.2 && z > PG.TZ0 - 0.5 && z < PG.TZ1 + PG.GT) return PG.FY; if (Math.abs(x - PG.HX) < PG.DS / 2 + 0.3 && z >= PG.TZ1 + PG.GT && z < PG.TZ1 + PG.GT + PG.RAMP) return Math.max(t, PG.FY - 0.5 * (z - PG.TZ1 - PG.GT) / PG.RAMP); return t; } // (and the portal installation's bay and ramp)
