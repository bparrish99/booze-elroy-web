// Free-form mazes (src/freeform.js, the owner, 2026-12-25): the tracks themselves, steering, and whole games on them.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const F = require("../src/freeform.js"), { create } = require("../src/core.js"), { mulberry32 } = (() => {
  const seeded = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  return { mulberry32: seeded };
})();
const DATA = JSON.parse(readFileSync(new URL("../assets/data.json", import.meta.url), "utf8"));
const RIGHT = 0, DOWN = 1, LEFT = 2, UP = 3;

for (const name of Object.keys(F.MAZES)) {
  const net = F.build(F.MAZES[name]);
  test(name + ": no dead ends, no confusing junctions, everything in reach", () => {
    for (const n of net.nodes) {
      assert.ok(n.out.length >= 2, n.name + " is a dead end");
      assert.ok(n.out.length <= 4, n.name + " has more ways than the stick");
      const picks = new Set();
      for (const o of n.out) for (const q of n.out) if (o !== q) assert.ok(o.vx * q.vx + o.vy * q.vy < 0.82, n.name + ": two ways out too close together");
      // every way out can be asked for: it's the closest to at least one way of the stick
      [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach((w) => picks.add(n.out.reduce((a, b) => (b.vx * w[0] + b.vy * w[1] > a.vx * w[0] + a.vy * w[1] ? b : a))));
      if (n.out.length > 2) assert.equal(picks.size, n.out.length, n.name + ": a way out no press picks");
    }
    assert.ok(net.dist.every(isFinite), "eyes can get home from everywhere");
    assert.equal(net.powers.length, 4);
    assert.ok(net.dots.length > 150);
  });
}

const net = F.build(F.MAZES[2027]);
test("walls: a square corner is the arcade's, pixel for pixel, and so is a block's", () => {
  const W = F.walls(net, F.MAZES[2027]), row = (x, y, n) => Array.from({ length: n }, (_, i) => ([1, 4, 5].includes(W.px[y * W.w + x + i]) ? "#" : ".")).join("");
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((y) => row(0, y, 8)), ["....####", "..##....", ".#......", ".#...###", "#...#...", "#..#....", "#..#...."]);
  assert.deepEqual([20, 21, 22, 23].map((y) => row(20, y, 8)), ["..######", ".#......", "#.......", "#......."]);
  // no gaps in a wall: every pixel of a block's line has a line pixel on two sides of it at least
  const line = (x, y) => W.px[y * W.w + x] === 5; let loose = 0;
  for (let y = 1; y < W.h - 1; y++) for (let x = 1; x < W.w - 1; x++) if (line(x, y)) { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((i || j) && line(x + i, y + j)) n++; if (n < 2) loose++; }
  assert.equal(loose, 0, loose + " loose ends in the blocks' lines");
});
test("tunnels: slow only off past the maze's own sides", () => {
  const e = net.edges.find((q) => q.wraps); for (let s = 0; s <= e.len; s += 2) { const x = F.pointAt(e, s).x; assert.equal(F.inTunnel(net, { e: e.i, s }), x < 6 || x > 346, "x " + x); }
});
test("dots: one on every square corner and junction that has any, none crowded, none missing between", () => {
  const all = net.dots.concat(net.powers), near = (x, y, r) => all.some((o) => Math.hypot(o.px - x, o.py - y) <= r);
  const start = [176, 188];
  for (const e of net.edges) { if (e.bare || e.empty || e.wraps) continue; for (let s = 0; s <= e.len; s += 1) { const p = F.pointAt(e, s); if (Math.hypot(p.x - start[0], p.y - start[1]) > 12 && !net.nodes.some((n) => n.out.some((o) => net.edges[o.e].bare) && Math.hypot(n.x - p.x, n.y - p.y) < 9)) assert.ok(near(p.x, p.y, 6.6), "a gap at " + Math.round(p.x) + "," + Math.round(p.y)); } }
  for (const [x, y] of [[44, 12], [308, 12], [76, 116], [12, 46], [340, 46], [12, 188], [340, 188]]) assert.ok(near(x, y, 0.5), "a dot at " + x + "," + y);
  assert.deepEqual(all.filter((o) => o.px === 176).map((o) => o.py).sort((a, b) => a - b), [46, 236]); // (the middle corridor: only the rows' own)
  for (const a of net.dots) for (const b of all) if (a !== b) assert.ok(Math.hypot(a.px - b.px, a.py - b.py) >= 5, "two dots together at " + a.px + "," + a.py);
});
function ride(from, dir, held, steps) { // held: (step) => stick; -> where he ends up
  const r = F.attach(net, ...from, dir); let moved = 0;
  for (let i = 0; i < steps; i++) moved += F.stepPac(net, r, held(i)) ? 1 : 0;
  return { ...F.place(net, r, dir), r, moved };
}
test("steering: every square corner and flat wall stops him, held on or let go; the other way out of it then takes him on", () => {
  const corners = net.nodes.filter((n) => n.out.length === 2 && Math.abs(n.out[0].vx * n.out[1].vx + n.out[0].vy * n.out[1].vy) < 0.1);
  assert.ok(corners.length >= 8, corners.length + " corners");
  for (const n of net.nodes) for (const o of n.out) { // into every junction, along every way
    const e = net.edges[o.e], g = o.d > 0 ? e.segs[0] : e.segs[e.segs.length - 1], hx = -g.ux * o.d, hy = -g.uy * o.d; // (his heading as he gets there)
    const on = n.out.some((q) => q !== o && q.vx * hx + q.vy * hy > 0.6), held = [[1, 0], [0, 1], [-1, 0], [0, -1]].findIndex((w) => w[0] * hx + w[1] * hy > 0.99);
    if (on) continue;
    for (const want of held < 0 ? [null] : [null, held]) {
      const r = { e: o.e, d: -o.d, s: o.d > 0 ? Math.min(3, e.len) : Math.max(0, e.len - 3), ox: 0, oy: 0, held: want };
      for (let i = 0; i < 12; i++) F.stepPac(net, r, want);
      const p = F.place(net, r, 0); assert.ok(r.stopped && Math.hypot(p.x - n.x, p.y - n.y) < 0.01, "stopped at " + n.name + " from " + o.e + ": " + JSON.stringify(p));
    }
  }
});
test("steering: a bend carries him round, holding the same way all along", () => {
  // up the 0's left side holding up: over the top and down the right side, no U-turn as the stick ends up against his way
  const p = ride([212, 46], UP, () => UP, 90);
  assert.ok(p.x > 264 && p.hy > 0.7, JSON.stringify(p));
});
test("steering: a new press against his way turns him round, at once", () => {
  const p = ride([212, 46], UP, (i) => (i < 20 ? UP : DOWN), 40);
  assert.ok(Math.abs(p.x - 212) < 3 && Math.abs(p.y - 46) < 3, JSON.stringify(p));
});
test("steering: on the 7's slant, up and right both go up it, down and left down it", () => {
  for (const [w, up] of [[UP, true], [DOWN, false]]) { const p = ride([244, 216.36], w === UP ? DOWN : UP, () => w, 10); assert.equal(p.hy < 0, up); }
});
test("steering: the closest way at a junction; a press ahead of time waits for it; the walls stop him", () => {
  const slant = ride([214, 188], RIGHT, () => DOWN, 70); // from the crossbar: down is down the slant
  assert.ok(slant.y > 205 && slant.hx < 0, JSON.stringify(slant));
  const thru = ride([214, 188], RIGHT, () => RIGHT, 70);
  assert.ok(thru.y === 188 && thru.x > 270, "holding right crosses it");
  const stop = ride([176, 60], DOWN, () => null, 60); // down to the pen's door, nothing held
  assert.equal(Math.round(stop.y), 92); assert.ok(stop.moved < 40);
});
test("steering: he cuts corners like the arcade's (a turn from 4 px before the junction)", () => {
  const cut = ride([176, 60], DOWN, () => LEFT, 40), square = 40 - (92 - 60);
  assert.ok(176 - cut.x > square + 2, "ahead of a ghost's square turn: " + (176 - cut.x) + " vs " + square);
});
test("a tunnel: off the left, on at the right", () => {
  const p = ride([30, 188], LEFT, () => LEFT, 80);
  assert.ok(p.x > 300 && p.y === 188, JSON.stringify(p));
});

function play(seed, exact, frames, cfg = {}) {
  const core = create(DATA, { rng: mulberry32(seed), exact: () => exact, proMode: true }); core.init();
  Object.assign(core.g.config, { mazepack: "2027", proMode: true, ...cfg });
  core.g.autoplay = true; core.setScene("game");
  const g = core.g, seen = { eaten: 0, deaths: 0, boards: 0, out: new Set(), home: 0, fruit: 0, tunnel: 0 };
  let mode = "", trace = 0;
  for (let i = 0; i < frames && g.scene.name === "game"; i++) {
    const was = {}; for (const n of core.charKeys()) was[n] = [g.chars[n].x, g.chars[n].y, g.chars[n].dead];
    core.update();
    if (g.mode !== mode) { mode = g.mode; if (mode === "ateGhost") seen.eaten++; if (mode === "caught") seen.deaths++; if (mode === "levelComplete") seen.boards++; }
    if (g.fruitScoreTimer) seen.fruit++;
    for (const n of core.charKeys()) {
      const c = g.chars[n];
      assert.ok(Number.isFinite(c.x) && Number.isFinite(c.y), n + " is somewhere");
      if (c.rail) seen.out.add(n);
      if (was[n][2] && !c.dead) seen.home++;
      if (c.x < 0) seen.tunnel++;
      const d = Math.hypot(c.x - was[n][0], c.y - was[n][1]);
      if (g.mode === "normal" && mode === "normal" && c.rail && d > 6) assert.ok(d > 200, n + " jumped " + d.toFixed(1) + " px"); // (only the tunnel)
      trace = (trace * 31 + Math.round(c.x * 64) + Math.round(c.y * 64)) % 1000000007;
    }
  }
  return { ...seen, trace, score: g.score, level: g.levelNumber, core };
}
test("whole games: the autoplayer clears boards, ghosts hunt, are eaten and get home", () => {
  const all = [1, 2, 3, 4, 5, 6].map((s) => play(s, true, 20000));
  const sum = (k) => all.reduce((a, r) => a + r[k], 0);
  console.log(all.map((r) => `level ${r.level} score ${r.score} eaten ${r.eaten} deaths ${r.deaths}`).join("\n"));
  assert.ok(sum("boards") > 0, "a board cleared"); assert.ok(sum("eaten") > 0); assert.ok(sum("deaths") > 0); assert.ok(sum("home") > 0); assert.ok(sum("tunnel") > 0);
  assert.equal(all[0].out.size, 5, "all four ghosts come out");
});
test("the same game twice is the same game (replays)", () => { assert.equal(play(9, true, 6000).trace, play(9, true, 6000).trace); });
test("OG mode, Plus Mode, Sonar, Blindfold and the ghost options: it plays there too", () => {
  play(3, false, 8000); assert.ok(play(4, true, 8000, { ghostCount: 7 }).out.size <= 5, "never more than four ghosts (and Pac-Man)"); play(5, true, 8000, { plusMode: true, difficulty: 2 });
  play(6, true, 8000, { radar: 120, afterDark: 6 }); play(7, true, 8000, { scatterOption: 1, freeGhost: true, pinkyBug: false }); play(8, true, 8000, { scatterOption: 2, afterDark: 5, ghostCount: 1 });
});
test("the pack: on its own, abilities and movement off, never in the mixed packs", () => {
  const core = create(DATA, {}); core.init();
  for (const [k, p] of Object.entries(core.g.mazes)) if (k !== "2027") assert.ok(!p.list.includes("2027"), k);
  Object.assign(core.g.config, { mazepack: "2027", ability: 2, movement: 3, ghostCount: 7 }); core.g.autoplay = false; core.setScene("game");
  assert.equal(core.g.config.ability, false); assert.equal(core.g.config.movement, 0); assert.equal(core.g.config.ghostCount, 4); assert.equal(core.g.currentMaze, "2027");
  // its own background and maze style, no choice; the player's own picks are back on any other maze
  assert.deepEqual([core.g.currentBackground, core.g.currentMazeColor], ["midnight", 102]);
  Object.assign(core.g.config, { background: "ocean", mazeColor: 7 }); core.applyLooks(); assert.equal(core.g.currentBackground, "midnight"); assert.equal(core.g.currentMazeColor, 102);
  const row = core.optMenu.find((it) => it.key === "background"); core.setScene("options"); core.optMenu.selectedItem = core.optMenu.indexOf(row) + 1; core.keypressed("right"); core.keypressed("left"); assert.equal(core.g.config.background, "ocean");
  core.g.config.mazepack = "pac"; core.setScene("game"); assert.deepEqual([core.g.currentBackground, core.g.currentMazeColor], ["ocean", 7]);
  core.g.config.mazepack = "9999"; core.setScene("game");
  assert.equal(core.g.currentMaze, "pac", "a pack that's been switched off falls back to pac");
});
test("2027: scattering, Blinky settles round the top right block from anywhere, never the pen (the owner, 2026-12-29)", () => {
  const { x, y } = F.MAZES[2027].scatterPositions.blinky;
  for (const e of net.edges) for (const d of [1, -1]) {
    const r = { e: e.i, d, s: e.len / 2, ox: 0, oy: 0 };
    for (let i = 0; i < 2000; i++) {
      F.stepGhost(net, r, { dead: false, random: null, free: false, target: () => [8 * x + 4, 8 * y + 4] });
      const p = F.pointAt(net.edges[r.e], r.s);
      if (i > 1000) assert.ok(p.x >= 300 && p.x <= 345 && p.y <= 50, "from track " + e.i + " he's at " + p.x + "," + p.y);
    }
  }
});
test("2027: an older replay keeps Blinky's old corner, a new game has the new one", () => {
  const corner = (old) => { const core = create(DATA, { rng: mulberry32(1), exact: () => true, oldCorner2027: () => old }); core.init(); core.g.config.mazepack = "2027"; core.setScene("game"); return core.g.chars.blinky.scatterX; };
  assert.equal(corner(true), 41); assert.equal(corner(false), 49);
});
