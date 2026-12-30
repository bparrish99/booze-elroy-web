// THE MOTEL's lot, as its guests drive it (the owner, 2026-12-29: "Every once in a whle I'd like one of the "NPC" cars to leave the motel, and others cme from the road and park at the motel"):
// the lines a car follows out of a space and onto the road, or off the road and into one. Numbers only; motelcars.js drives them. A line is where the back axle goes, as a real car steers:
// the nose swings wide of it. s: +1 along the road toward +x (its far lane), -1 toward -x (the near one). x: the space's middle.
import { roadZ, roadDir, ROADW } from "./motelway.js";
export const AXLE = 1.35, STALLZ = 9.55; /* (the back axle, behind the car's middle; the middle of a space) */
const R = 4.3, TURN = 11.3, AISLE = TURN + R, PI = Math.PI;
// a car's middle and its heading on the road at x
export const lane = (x, s) => { const [ux, uz] = roadDir(x), o = ROADW * 0.5 * s; return { x: x - uz * o, z: roadZ(x) + ux * o, hx: ux * s, hz: uz * s }; };
const line = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2)); return Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
const arc = (f) => Array.from({ length: 41 }, (_, i) => f(PI / 2 * i / 40));
/* a smooth way from one place and heading to another */
const bend = (a, ha, b, hb) => { const m = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.05, n = Math.ceil(m / 0.2); return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, q = t * t, c = q * t, h0 = 2 * c - 3 * q + 1, h1 = c - 2 * q + t, h2 = 3 * q - 2 * c, h3 = c - q; return [0, 1].map((k) => h0 * a[k] + h1 * m * ha[k] + h2 * b[k] + h3 * m * hb[k]); }); };
// one stretch, all forward or all backward: where the car is and which way it faces, so far along it
const run = (pts, rev, v, ax = AXLE) => { const p = [pts[0]], L = [0]; for (const q of pts) { const o = p.at(-1), l = Math.hypot(q[0] - o[0], q[1] - o[1]); if (l > 1e-4) { p.push(q); L.push(L.at(-1) + l); } }
  const len = L.at(-1), dir = (i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  return { len, rev, v, at(d) { d = Math.max(0, Math.min(len, d)); let lo = 0, hi = L.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m] <= d) lo = m; else hi = m; } const f = (d - L[lo]) / (L[hi] - L[lo]), a = dir(lo), b = dir(hi), g = rev ? -1 : 1; let hx = (a[0] * (1 - f) + b[0] * f) * g, hz = (a[1] * (1 - f) + b[1] * f) * g; const l = Math.hypot(hx, hz) || 1; hx /= l; hz /= l; return { x: p[lo][0] * (1 - f) + p[hi][0] * f + hx * ax, z: p[lo][1] * (1 - f) + p[hi][1] * f + hz * ax, hx, hz }; } }; };
const back = (q, ax = AXLE) => [q.x - q.hx * ax, q.z - q.hz * ax];
/* the edge of the road: where it waits for a gap */
const waits = (r, nose = 2.5, w = 0.9) => { for (let d = 0; d < r.len; d += 0.2) { const c = r.at(d); if (c.z + c.hz * nose + Math.abs(c.hx) * w > roadZ(c.x + c.hx * nose) - ROADW - 0.6) { r.hold = d; r.gate = c.x + c.hx * (nose + 3.5); break; } } return r; };
// out of a space: nose: true if it's parked nose to the wall (it backs out first), z: its middle. Nothing if there's no good way out on that side
export function wayOut(x, nose, s, z = STALLZ) {
  const ax = nose ? x - s * R : x + s * R, from = s > 0 ? Math.max(6.5, ax + 0.5) : Math.min(-13, ax - 0.5); if (s > 0 ? from > 14.5 : from < -17) return null;
  const to = from + s * (s > 0 ? 24 : 19), q = lane(to, s), runs = [];
  const T = nose ? TURN : 9.7, A = T + R, /* (nose out, its front swings wide toward the sign's island: it turns sooner) */ go = [...line([ax, A], [from, A]), ...bend([from, A], [s, 0], back(q), [q.hx, q.hz])];
  if (nose) { runs.push(run([...line([x, z + AXLE], [x, Math.max(TURN, z + AXLE + 0.05)]), ...arc((a) => [ax + s * R * Math.cos(a), TURN + R * Math.sin(a)])], true, 1.7)); runs.push(run(go, false, 5)); }
  else runs.push(run([...line([x, z - AXLE], [x, T]), ...arc((a) => [ax - s * R * Math.cos(a), T + R * Math.sin(a)]), ...go], false, 4.2));
  waits(runs.at(-1));
  return { runs, s, end: to }; }
// into a space, off the road, nose in
export function wayIn(x, s, z = STALLZ) {
  if (s > 0 ? x < -12 : x > 10) return null; const ax = x - s * R, to = s > 0 ? Math.min(ax - 0.5, -17) : Math.max(ax + 0.5, 8), from = to - s * (s > 0 ? 25 : 20), q = lane(from, s);
  return { runs: [run([...bend(back(q), [q.hx, q.hz], [to, AISLE], [s, 0]), ...line([to, AISLE], [ax, AISLE]), ...arc((a) => [ax + s * R * Math.sin(a), TURN + R * Math.cos(a)]), ...line([x, TURN], [x, Math.min(TURN - 0.02, z + AXLE)])], false, 4.6)], s, start: from, gate: to - s * 12 }; }
// straight through the lot, slowly, with a stop to look (the patrol car: the owner, 2026-12-29, "start the service vehicle batch"). stop: where along the rooms, rest: how long
export function through(s, stop, rest) {
  const to = s > 0 ? -17 : 8, from = to - s * (s > 0 ? 25 : 20), out = s > 0 ? 7.5 : -13, end = out + s * (s > 0 ? 24 : 19), q = lane(from, s), e = lane(end, s), B = bend(back(q), [q.hx, q.hz], [to, AISLE], [s, 0]);
  const a = run([...B, ...line([to, AISLE], [stop, AISLE])], false, 4.6), b = waits(run([...line([stop, AISLE], [out, AISLE]), ...bend([out, AISLE], [s, 0], back(e), [e.hx, e.hz])], false, 2.5)); a.slow = 17; a.rest = rest;
  return { runs: [a, b], s, start: from, gate: to - s * 12, end, through: true }; }
// the garbage truck: in off the near lane, past the rooms' end, then backing round to the dumpster, tail to it; and out the way it came. LEN, TAXLE: its length, its back axle behind its middle
export const LEN = 8.6, TAXLE = 1.9;
export function collect(x, z, rest) { /* (x, z: where its tail stops) */
  const s = -1, q = lane(28, s), e = lane(-32, s), A = [13, AISLE], ex = x - LEN / 2 + TAXLE, B = [ex - 2.6, z], S = [...line(A, A), ...bend(A, [1, 0], B, [1, 0]), ...line(B, [ex, z])], T = TAXLE;
  const a = run([...bend(back(q, T), [q.hx, q.hz], [8, AISLE], [s, 0]), ...line([8, AISLE], [6.5, AISLE])], false, 4, T), b = run([...line([6.5, AISLE], A), ...S], true, 1.5, T), c = waits(run([...[...S].reverse(), ...line(A, [-13, AISLE]), ...bend([-13, AISLE], [s, 0], back(e, T), [e.hx, e.hz])], false, 3.6, T), LEN / 2, 1.25); a.rest = 1.6; b.rest = rest; b.job = true;
  return { runs: [a, b, c], s, start: 28, gate: 20, end: -32, through: true }; }
