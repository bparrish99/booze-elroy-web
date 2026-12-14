// EXACT (the side project, 2026-11-20): an arcade-exact mode behind env.exact(), its numbers read from the ROMs (the
// harness in tools/arcade checks the play itself against the user's own ROMs; that can't run here). Off, the author's
// game is untouched (tests/golden.test.mjs proves it frame for frame); these check the level data the switch brings in.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadCore } from "../tools/golden.mjs";

const DATA = JSON.parse(readFileSync(new URL("../assets/data.json", import.meta.url), "utf8"));
const create = loadCore(new URL("../src/core.js", import.meta.url).pathname);
function level(n, difficulty, exact, old) {
  const core = create(DATA, { rng: Math.random, isDown: () => false, exact: () => exact, oldLevelOneSwitch: () => !!old });
  core.init(); core.g.config.difficulty = difficulty;
  return core.levels.getLevel(n);
}

test("level 1's last scatter / chase switch is the ROM's 5040 (fixed in the game too, 2026-11-22; an older replay keeps 4200)", () => {
  assert.equal(level(1, 0, true).switch[6], 5040);
  assert.equal(level(1, 0, false).switch[6], 5040);
  assert.equal(level(1, 0, false, true).switch[6], 4200);
  assert.equal(level(1, 0, false).switch[6], 5040); // (and back)
  assert.deepEqual(level(3, 0, true).switch, [420, 1620, 2040, 3240, 3540, 65534, 65535]);
  assert.deepEqual(level(7, 0, true).switch, [300, 1500, 1800, 3000, 3300, 65534, 65535]);
});
test("exact: the Plus difficulty plays Pac-Man Plus's own levels (and fruit scare times)", () => {
  const l1 = level(1, 2, true);
  assert.equal(l1.pacSpeed, 1); assert.equal(l1.frightenedSpeed, 0.6); assert.equal(l1.elroy1, 30); assert.equal(l1.clydeCounter, 50);
  assert.equal(l1.frightened, 240); assert.equal(l1.fruitFrightenedDuration, 360); assert.equal(l1.starvation, 240);
  const l18 = level(18, 2, true);
  assert.equal(l18.pacSpeed, 0.9); assert.equal(l18.frightened, 120); assert.equal(l18.elroy1, 120);
  assert.equal(level(25, 2, true).fruitFrightenedDuration, 0);
  // off: the author's own Plus table, as it was
  const own = level(1, 2, false);
  assert.equal(own.elroy1, DATA.levels.plus["1"].elroy1); assert.equal(own.frightened, DATA.levels.plus["1"].frightened);
});
test("exact: the switch never changes the shared tables (a copy)", () => {
  level(1, 2, true); level(1, 0, true);
  assert.equal(DATA.levels.normal["1"].switch[6], 5040);
  assert.equal(level(1, 2, false).elroy1, DATA.levels.plus["1"].elroy1);
});

// NEAT with Boost (the author, 2026-11-22): a boosted Pac-Man (off his speed pattern) used to check walls by this game's
// tiles while turning by the arcade's, so a corner cut while boosting stuck him there till the Boost ran out; and his dot
// pause counted down once a frame instead of every tick, so each dot cost him two frames
function boostGame(exact) {
  const keys = { held: "left" };
  const core = create(DATA, { rng: Math.random, isDown: (k) => k === keys.held, noAutoplay: true, exact: () => exact });
  core.init(); Object.assign(core.g.config, { ability: 2, ghostCount: 0 });
  core.g.autoplay = false; core.g.attract = false; core.setScene("game");
  for (let f = 0; core.g.mode !== "normal" && f < 2000; f++) core.update();
  return { core, keys };
}
test("NEAT: a corner cut while boosting goes round the corner", () => {
  for (const k of [4, 5, 6, 7]) {
    const { core, keys } = boostGame(true);
    const g = core.g, p = g.chars.pac, open = (x, y) => !core.getCurrentMaze().isWall(x, y);
    for (let f = 0; f < 600; f++) {
      core.update();
      const tx = Math.floor(p.x / 8), ty = Math.floor(p.y / 8);
      if (tx > 2 && open(tx - 1, ty - 1) && p.x - ((tx - 1) * 8 + 4) === k) break;
    }
    core.keypressed("space"); keys.held = "up";
    const y0 = p.y;
    for (let f = 0; f < 20; f++) core.update();
    assert.ok(y0 - p.y >= 16, "boosted " + k + " px before the corner: went up " + (y0 - p.y) + " px in 20 frames");
  }
});
test("NEAT: Boost is as fast as in the regular game (the dot pause counted every tick)", () => {
  const run = (exact) => {
    const { core } = boostGame(exact), p = core.g.chars.pac;
    for (let i = 0; i < 3; i++) core.update();
    const x0 = p.x; core.keypressed("space");
    for (let i = 0; i < 30; i++) core.update();
    return x0 - p.x;
  };
  assert.equal(run(true), run(false));
});

// NEAT's blue ghosts (the author, 2026-11-22): the arcade's first way to try is the low two bits of a byte of
// its own program, so Plus (other code) has its own odds: right 1817, down 2398, left 2557, up 1420 of 8192 (Pac-Man's ROM:
// 2064 / 2338 / 2452 / 1338, which the game's 0.252 / 0.537 / 0.836 round; NEAT uses the exact counts); a replay from before keeps the game's
function blueTurn(r, plus, exact, old) {
  const core = create(DATA, { rng: () => r, isDown: () => false, noAutoplay: true, exact: () => exact, oldNeatFright: () => !!old });
  core.init(); Object.assign(core.g.config, plus ? { plusMode: true, difficulty: 2 } : {});
  core.g.autoplay = false; core.g.attract = false; core.setScene("game");
  for (let f = 0; core.g.mode !== "normal" && f < 2000; f++) core.update();
  const cm = core.getCurrentMaze(), b = core.g.chars.blinky, open = (x, y) => !cm.isWall(x, y);
  for (let y = 1; y < 30; y++) for (let x = 1; x < 27; x++) {
    if (open(x, y) && open(x + 1, y) && open(x, y + 1) && open(x - 1, y)) { // came in going right: right and down both open
      b.x = x * 8 + 4; b.y = y * 8 + 4; b.dir = 0; b.iDir = 0; b.frightened = true; b.exactNext = null;
      b.target.call(b); return b.iDir;
    }
  }
}
test("NEAT: blue ghosts turn at the ROMs' exact odds (Pac-Man Plus's its own)", () => {
  const r = 0.235; // under Pac-Man's 0.252 (right), over Plus's 0.2218 (down)
  assert.equal(blueTurn(r, false, true), 0);
  assert.equal(blueTurn(r, true, false), 0); // (NEAT off: the regular game, untouched)
  assert.equal(blueTurn(r, true, true), 1);
  assert.equal(blueTurn(r, true, true, true), 0); // (an older replay)
  const s = 0.25197; // between Pac-Man's exact 2064 / 8192 (0.251953) and the game's rounded 0.252
  assert.equal(blueTurn(s, false, false), 0); // (the regular game: right)
  assert.equal(blueTurn(s, false, true), 1); // (NEAT: down)
  assert.equal(blueTurn(s, false, true, true), 0); // (an older replay)
});

// NEAT, Faster / Fastest (2026-12-01): the same as Boost's: never on a pattern, he turned by the arcade's tiles but met
// walls by this game's, so a corner cut 4-5 px before the corner stuck him there for good
// (and Jetpack, the same bug, 2026-12-09: stuck 4 px before the corner)
for (const movement of [1, 2, 3]) test("NEAT: a corner cut at " + ["", "Faster", "Fastest", "Jetpack"][movement] + " goes round the corner", () => {
  let tried = 0;
  for (const k of [1, 2, 3, 4, 5, 6, 7]) {
    const keys = { held: "left" };
    const core = create(DATA, { rng: Math.random, isDown: (q) => q === keys.held, noAutoplay: true, exact: () => true });
    core.init(); Object.assign(core.g.config, { movement, ghostCount: 0 });
    core.g.autoplay = false; core.g.attract = false; core.setScene("game");
    for (let f = 0; core.g.mode !== "normal" && f < 2000; f++) core.update();
    const p = core.g.chars.pac, open = (x, y) => !core.getCurrentMaze().isWall(x, y);
    let found = false;
    for (let f = 0; f < 600 && !found; f++) {
      core.update();
      const tx = Math.floor(p.x / 8), ty = Math.floor(p.y / 8);
      found = tx > 2 && open(tx - 1, ty - 1) && Math.round(p.x - ((tx - 1) * 8 + 4)) === k;
    }
    if (!found) continue; // (at his speed he may step over that pixel)
    tried++; keys.held = "up";
    const y0 = p.y;
    const n = movement === 3 ? 60 : 20; // (Jetpack builds speed slowly)
    for (let f = 0; f < n; f++) core.update();
    assert.ok(y0 - p.y >= 16, k + " px before the corner: went up " + (y0 - p.y) + " px in " + n + " frames");
  }
  assert.ok(tried > 0);
});

// NEAT on the big mazes (2026-12-01): the arcade's energized touch (0x1789) compares bytes, which wrap at 256 px; its screen
// never gets there, the Jr. mazes (432 px wide) and large1 (312 tall) do, so a blue ghost 253-256 px away was eaten off the
// screen ("an invisible ghost", 800 points, in an arena)
test("NEAT: a blue ghost 256 px away on a big maze isn't eaten", () => {
  for (const old of [false, true]) {
    const core = create(DATA, { rng: Math.random, isDown: () => false, noAutoplay: true, exact: () => true, oldNeatWrap: () => old });
    core.init(); Object.assign(core.g.config, { mazepack: "junior", ghostCount: 4 });
    core.g.autoplay = false; core.g.attract = false; core.setScene("game");
    for (let f = 0; core.g.mode !== "normal" && f < 2000; f++) core.update();
    const g = core.g, p = g.chars.pac, ink = g.chars.inky;
    g.frightened = 600;
    Object.assign(ink, { x: Math.floor(p.x) + 254, y: Math.floor(p.y), housing: false, leaving: false, frightened: true, speed: 0 });
    const s0 = g.score;
    for (let f = 0; f < 2; f++) core.update();
    assert.equal(!!ink.dead, old, old ? "an older replay keeps the wrap" : "eaten from " + (ink.x - p.x) + " px away");
    if (!old) assert.equal(g.score, s0);
  }
});

// NEAT, Faster / Fastest (2026-12-09): stopped against a wall he kept chomping (the first tick kept the last frame's "moved")
for (const movement of [1, 2]) test("NEAT: at " + ["", "Faster", "Fastest"][movement] + ", stopped against a wall he stops chomping", () => {
  const core = create(DATA, { rng: Math.random, isDown: (q) => q === "left", noAutoplay: true, exact: () => true });
  core.init(); Object.assign(core.g.config, { movement, ghostCount: 0 });
  core.g.autoplay = false; core.g.attract = false; core.setScene("game");
  for (let f = 0; core.g.mode !== "normal" && f < 2000; f++) core.update();
  const p = core.g.chars.pac;
  for (let f = 0; f < 300; f++) core.update();
  const x = p.x, fr = new Set();
  for (let f = 0; f < 60; f++) { core.update(); fr.add(p.frame); }
  assert.equal(p.x, x); assert.equal(fr.size, 1);
});

// NEAT Jetpack (2026-12-09): its thrust ran on both of the frame's ticks, so he sped up twice as fast as in the original
test("NEAT: Jetpack speeds up as the original does", () => {
  const run = (exact) => { const core = create(DATA, { rng: () => 0.5, isDown: (q) => q === "left", noAutoplay: true, exact: () => exact });
    core.init(); Object.assign(core.g.config, { movement: 3, ghostCount: 0 }); core.g.autoplay = false; core.g.attract = false; core.setScene("game");
    for (let f = 0; core.g.mode !== "normal" && f < 2000; f++) core.update();
    const s = []; for (let f = 0; f < 90; f++) { core.update(); s.push(core.g.chars.pac.speed.toFixed(4)); } return s; };
  const a = run(true), b = run(false);
  assert.deepEqual(a.slice(0, 35), b.slice(0, 35)); // (to the first dot exactly; after it NEAT's own dot pause shifts it a frame now and then)
  a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) <= 0.0161, "frame " + i + ": " + v + " vs " + b[i]));
});

// the siren (2026-12-14): the ROM steps it up at 128, 64, 32 and 16 of 244 left, energizers counted; every maze the same shares; OG its own
const SIRENS = [1, 2, 3, 4, 5], sirenOn = (g) => SIRENS.filter((i) => g.sounds["siren" + i].isPlaying()).join();
function sirenGame(exact, name) {
  const core = create(DATA, { rng: () => 0.5, isDown: (q) => q === "left", noAutoplay: true, exact: () => exact, ...(name ? { testMaze: name } : {}) });
  core.init(); core.g.autoplay = false; core.g.attract = false; core.setScene("game");
  for (let f = 0; core.g.mode !== "normal" && f < 2000; f++) core.update();
  return core;
}
test("exact: the siren steps up as the dot is eaten that the arcade's does", () => {
  for (const [exact, at] of [[true, [128, 64, 32, 16]], [false, [150, 100, 40, 20]]]) at.forEach((n, k) => {
    const core = sirenGame(exact), g = core.g, p = g.chars.pac, left = () => g.dots.length + (exact ? g.powers.length : 0);
    const near = g.dots.filter((d) => d.y === Math.floor(p.y / 8) && d.x < p.x / 8), rest = g.dots.filter((d) => !near.includes(d));
    const want = n + 3 - (exact ? g.powers.length : 0);
    g.dots.splice(0, g.dots.length, ...near, ...rest.slice(0, Math.max(0, want - near.length))); if (near.length > want) g.dots.splice(0, near.length - want);
    core.resyncLoops(); assert.equal(left(), n + 3); assert.equal(sirenOn(g), String(k + 1));
    const seen = {}; for (let f = 0; f < 200 && left() > n - 1; f++) { core.update(); seen[left()] = sirenOn(g); }
    assert.deepEqual(seen, { [n + 3]: String(k + 1), [n + 2]: String(k + 1), [n + 1]: String(k + 1), [n]: String(k + 2), [n - 1]: String(k + 2) });
  });
});
test("exact: every maze's siren steps at the arcade maze's shares of its own dots", () => {
  for (const name of Object.keys(DATA.mazes)) {
    const core = sirenGame(true, name), g = core.g, total = g.exactBoardTotal, steps = [];
    assert.equal(g.currentMaze, name);
    let was = "1"; while (g.dots.length > 1) { g.dots.pop(); core.resyncLoops(); const s = sirenOn(g); if (s !== was) { steps.push(g.dots.length + g.powers.length); was = s; } }
    assert.deepEqual(steps, [128, 64, 32, 16].map((n) => Math.round(total * n / 244)), name);
  }
});
