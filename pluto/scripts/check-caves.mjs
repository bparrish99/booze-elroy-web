// A robot drives out of a lot of caves, start to mouth, with the real rover: node scripts/check-caves.mjs [first] [how many]
import { layout, carve, Cave, MOUTH } from "../src/cave.js";
import { registerHooks } from "node:module";
registerHooks({ load: (u, c, n) => (u.endsWith("?inline") ? { format: "module", source: "export default null", shortCircuit: true } : n(u, c)) }); // (the decal is a picture)
const { Rover } = await import("../src/rover.js");
const [from = 1, many = 20] = process.argv.slice(2).map(Number), ground = { height: () => 0.1, macro: () => 0.1, normal: () => [0, 1, 0] }, key = (p) => p.map((v) => v.toFixed(1)).join(), bad = [], T = [];
for (let seed = from; seed < from + many; seed++) {
  const W = layout(seed), cave = new Cave(carve(seed), 0), adj = {}; for (const [a, b] of W.segs) { (adj[key(a)] ??= []).push(b); (adj[key(b)] ??= []).push(a); }
  const Q = [W.start], pr = { [key(W.start)]: null }; for (const p of Q) for (const n of adj[key(p)] || []) if (!(key(n) in pr)) { pr[key(n)] = p; Q.push(n); }
  const goal = W.segs.at(-1)[1]; if (!(key(goal) in pr) || Q.length < Object.keys(adj).length) { bad.push([seed, "not joined up"]); continue; }
  const path = []; for (let p = goal; p; p = pr[key(p)]) path.unshift(p);
  Rover.prototype.build = () => null; const r = new Rover(ground, 0, cave); r.reset(MOUTH.x + W.start[0], MOUTH.z + W.start[2], W.yaw, W.start[1]);
  let up = 0, i = 1, t = 0, last = 0, still = 0, back = 0; if (!r.under) { bad.push([seed, "starts in the rock"]); continue; }
  for (; t < 600 && i < path.length; t += 1 / 120) { const dx = path[i][0] + MOUTH.x - r.x, dz = path[i][2] + MOUTH.z - r.z; if (Math.hypot(dx, dz) < 2.5) { i++; last = t; continue; } if (t - last > 40) break; if (!r.under && i < path.length - 4) { up = 1; break; }
    const e = ((Math.atan2(dz, dx) - r.yaw + 9 * Math.PI) % (2 * Math.PI)) - Math.PI;
    still = r.speed < 0.6 && back <= 0 ? still + 1 / 120 : 0; if (still > 2) { back = 1.8; still = 0; } if (back > 0) { back -= 1 / 120; r.step(1 / 120, { go: -1, turn: -Math.sign(e), boost: 0, jet: 0 }); continue; } // (nose against a wall: back up, as anyone would)
    r.step(1 / 120, { go: r.speed < (Math.abs(e) > 0.5 ? 2.5 : 7) ? 1 : 0, turn: Math.max(-1, Math.min(1, e * 2.5)), boost: 0, jet: 0 }); }
  if (i < path.length) bad.push([seed, up ? "OUT OF THE ROCK" : "stuck", path[i].map(Math.round).join(), [r.x - MOUTH.x, r.y, r.z - MOUTH.z].map((v) => +v.toFixed(1)).join()]); else T.push(Math.round(t));
}
T.sort((a, b) => a - b); console.log(JSON.stringify({ from, many, out: T.length, seconds: [T[0], T[T.length >> 1], T.at(-1)], bad }));
