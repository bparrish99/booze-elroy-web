// Unit tests: board keys vs the core's options, and the leaderboard API against a local Blobs server.
//   node --test tests/   (or npm test)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { handle, updateJSON, SWAP_MARK, resetSwapMemo } from "../netlify/lib/scores.mjs";
import { handleArenas, HOUR, GRACE } from "../netlify/lib/arenas.mjs";
import { handleAccounts, nameChecker, anonLogger, accountOf } from "../netlify/lib/accounts.mjs";
import { startBlobs } from "./blobs.mjs";

const require = createRequire(import.meta.url);
const SK = require("../src/scorekey.js");
const BoozeCore = require("../src/core.js");
const DATA = require("../assets/data.json");

// Audio/Video options, plus the starting level (same game whichever level you start on)
const NOT_COUNTED = ["startingLevel", "background", "mazeColor", "crtEffect", "volume"];

test("board key covers exactly the gameplay options, with the core's values in the core's order", () => {
  const core = BoozeCore.create(DATA, { noExit: true });
  core.init();
  const menuKeys = core.optMenu.filter((it) => it.key).map((it) => it.key);
  assert.deepEqual(SK.FIELDS.map((f) => f[0]), menuKeys.filter((k) => !NOT_COUNTED.includes(k)));
  for (const [key, vals] of SK.FIELDS) {
    const item = core.optMenu.find((it) => it.key === key);
    const seen = item.options.map((o) => { o.action(); return core.g.config[key]; });
    assert.deepEqual(seen, vals, key);
    item.options[0].action(); // (back to the first: a free-form maze pack holds Ability and Movement at Off)
  }
});

test("keyFor: defaults, cosmetic options and starting level ignored, Lua-style falsy flags, unknown values rejected", () => {
  const core = BoozeCore.create(DATA, {});
  const def = { ...core.g.defaultConfig };
  const k = SK.keyFor(def);
  assert.equal(k, "pac.0.f.f.f.3.1.f.0.4.t.f.f");
  assert.ok(SK.isKey(k));
  assert.equal(SK.keyFor({ ...def, background: "galaxy", mazeColor: 7, crtEffect: false, volume: 0 }), k);
  assert.equal(SK.keyFor({ ...def, startingLevel: 5 }), k);
  assert.equal(SK.keyFor({ ...def, afterDark: null, radar: undefined }), k);
  assert.notEqual(SK.keyFor({ ...def, ghostCount: 0 }), k);
  assert.equal(SK.keyFor({ ...def, ghostCount: 99 }), null);
  assert.ok(!SK.isKey("pac.1.0"));
  assert.ok(!SK.isKey("pac.0.f.f.f.3.1.f.0.4.t.f.x"));
});

test("configFor: inverse of keyFor, rejects bad keys", () => {
  const core = BoozeCore.create(DATA, {});
  const cfg = { ...core.g.defaultConfig, mazepack: "random", afterDark: 3, radar: false, pinkyBug: false, ghostCount: 0 };
  const back = SK.configFor(SK.keyFor(cfg));
  assert.deepEqual(Object.keys(back), SK.FIELDS.map((f) => f[0]));
  for (const k of Object.keys(back)) assert.equal(back[k], cfg[k], k);
  assert.equal(SK.configFor("nope"), null);
  assert.equal(SK.configFor(null), null);
});

test("share codes: short, reversible for every option value, reject junk", () => {
  const core = BoozeCore.create(DATA, {});
  const def = { ...core.g.defaultConfig };
  assert.equal(SK.COMBOS, 55296000);
  const seen = new Set();
  for (const [k, vals] of SK.FIELDS) for (const v of vals) {
    const cfg = { ...def, [k]: v }, code = SK.shareCode(cfg);
    // Rewind needs the 7-character format, Pause the 8-character one
    assert.match(code, k === "ability" && v === 4 ? /^[0-9a-z]{7}$/ : k === "ability" && v === 5 ? /^[0-9a-z]{8}$/ : k === "ability" && v === 6 ? /^[0-9a-z]{9}$/ : k === "ability" && v === 7 ? /^[0-9a-z]{10}$/ : k === "ability" && v === 8 ? /^[0-9a-z]{11}$/ : k === "afterDark" && v === 6 ? /^[0-9a-z]{12}$/ : v === "2027" ? /^[0-9a-z]{13}$/ : /^[0-9a-z]{6}$/);
    assert.equal(SK.keyFor(SK.configFromCode(code)), SK.keyFor(cfg), k + "=" + v);
    seen.add(code);
  }
  assert.ok(seen.size > 40); // different settings, different codes
  for (let i = 0; i < 2000; i++) { // random combinations round-trip
    const cfg = {}; for (const [k, vals] of SK.FIELDS) cfg[k] = vals[Math.floor(Math.random() * vals.length)];
    assert.equal(SK.keyFor(SK.configFromCode(SK.shareCode(cfg))), SK.keyFor(cfg));
  }
  const code = SK.shareCode(def);
  assert.equal(SK.configFromCode(code.toUpperCase()) !== null, true);
  const typo = code.slice(0, 2) + (code[2] === "a" ? "b" : "a") + code.slice(3);
  assert.equal(SK.configFromCode(typo), null);
  for (const bad of [null, "", "zzzzzz", "abc", "pac.0.f.f.f.3.1.f.0.4.t.f.f", "!!!!!!", "zzzzzzz", "12345678"]) assert.equal(SK.configFromCode(bad), null, String(bad));
});

test("share codes: links shared before Rewind existed still mean the same settings", () => {
  // codes made by the original 6-character format (before the Rewind ability was appended), with what they stand for
  const def = { mazepack: "pac", difficulty: 0, plusMode: false, afterDark: false, radar: false, startingLives: 3, freeGuy: 1, ability: false, movement: 0, ghostCount: 4, pinkyBug: true, scatterOption: false, freeGhost: false };
  const FIXTURES = [[{}, "1y8ir9"], [{ ability: 1 }, "0v4wzu"], [{ ability: 3, ghostCount: 7 }, "viger3"], [{ mazepack: "random", afterDark: 5, radar: 120 }, "vgalfv"],
    [{ movement: 3, freeGuy: 5, scatterOption: 3 }, "go1b5n"], [{ plusMode: true, difficulty: 2, startingLives: 1, pinkyBug: false, freeGhost: true }, "9xvlif"]];
  for (const [over, code] of FIXTURES) {
    const cfg = { ...def, ...over };
    assert.equal(SK.shareCode(cfg), code, JSON.stringify(over));
    assert.deepEqual(SK.configFromCode(code), cfg, code);
  }
  // Rewind: 7 characters, round-trips; board keys of the old values are unchanged ("pac...f..." keeps its form)
  const rw = { ...def, ability: 4 }, code = SK.shareCode(rw);
  assert.match(code, /^[0-9a-z]{7}$/);
  assert.deepEqual(SK.configFromCode(code), rw);
  assert.equal(SK.keyFor(def), "pac.0.f.f.f.3.1.f.0.4.t.f.f");
  assert.equal(SK.keyFor(rw), "pac.0.f.f.f.3.1.4.0.4.t.f.f");
  // 7-character codes shared before Pause existed still mean the same settings
  assert.equal(code, "0p3iqry");
  const rw2 = { ...def, ability: 4, mazepack: "random", ghostCount: 7, afterDark: 5 };
  assert.equal(SK.shareCode(rw2), "0pkfir3");
  assert.deepEqual(SK.configFromCode("0pkfir3"), rw2);
  // Pause: 8 characters, round-trips; a made-up 8-character code for older values is rejected
  const ps = { ...def, ability: 5 }, pcode = SK.shareCode(ps);
  assert.match(pcode, /^[0-9a-z]{8}$/);
  assert.deepEqual(SK.configFromCode(pcode), ps);
  assert.equal(SK.keyFor(ps), "pac.0.f.f.f.3.1.5.0.4.t.f.f");
  // 8-character codes shared before Vacuum existed still mean the same settings; Vacuum gets 9 characters
  assert.equal(pcode, "00ikx43l");
  assert.deepEqual(SK.configFromCode("00xal5fk"), { ...def, ability: 5, mazepack: "random", ghostCount: 7 });
  const vc = { ...def, ability: 6 }, vcode = SK.shareCode(vc);
  assert.match(vcode, /^[0-9a-z]{9}$/);
  assert.deepEqual(SK.configFromCode(vcode), vc);
  assert.equal(vcode, "0010r7hfe"); // and 9-character (Vacuum) codes stay the same now that Push exists (10 characters)
  const pu = { ...def, ability: 7 }, pucode = SK.shareCode(pu);
  assert.match(pucode, /^[0-9a-z]{10}$/);
  assert.deepEqual(SK.configFromCode(pucode), pu);
  assert.equal(pucode, "00012gwirq"); // 10-character (Blow) codes stay the same now that Random exists (11 characters)
  const ra = { ...def, ability: 8 }, racode = SK.shareCode(ra);
  assert.match(racode, /^[0-9a-z]{11}$/);
  assert.deepEqual(SK.configFromCode(racode), ra);
  // 11-character (Random) codes stay the same now that Blindfold: Lantern exists; Lantern gets 12 characters
  assert.equal(racode, "0000213s83m"); // (what the shipped version gave before Lantern)
  const la = { ...def, afterDark: 6 }, lacode = SK.shareCode(la);
  assert.match(lacode, /^[0-9a-z]{12}$/);
  assert.deepEqual(SK.configFromCode(lacode), la);
  assert.equal(SK.keyFor(la).split(".")[3], "6", "Lantern has its own boards");
  const both = { ...def, afterDark: 6, ability: 8, ghostCount: 7, mazepack: "random" };
  assert.deepEqual(SK.configFromCode(SK.shareCode(both)), both);
  // 12-character (Lantern) codes stay the same now that the 2027 maze pack exists; it gets 13 characters
  assert.equal(lacode, "000002ebjqbt");
  const ff = { ...def, mazepack: "2027" }, ffcode = SK.shareCode(ff);
  assert.match(ffcode, /^[0-9a-z]{13}$/);
  assert.deepEqual(SK.configFromCode(ffcode), ff);
});

test("achievements: the list the server checks ids against", () => {
  const ACH = require("../src/achievements.js");
  const MODES = ["haunted", "terror", "afterdark", "rocketman", "coke", "booze", "seven", "yolo", "spelunker", "photo"];
  assert.deepEqual(ACH.LIST.map((a) => a.id), ["quarter", "respects", "stylish", "park", "kind", "trust", "dedication", "martini", "streak", "scratch", "scratch2", "scratch3", "fever", "hoover", "space", "now", "clyde", "inky", "pinky", "blinky", "rj", "master", "legend", "god", "purist", "purist2", "purist3", "patternless", "patternless2", "patternless3",
    ...MODES.flatMap((m) => [m, m + "2", m + "3"]), "elephant", "arena", "planner", "dinner", "trailblazer", "billy", "pug", "beagle", "boxer", "hound", "wake", "neil"]);
  assert.equal(ACH.byId("yolo2").name, "yolo 2");
  assert.equal(ACH.byId("seven2").desc, "Score 20,000 points with 7 ghosts.");
  assert.equal(ACH.byId("photo3").desc, "Score 30,000 points with Blindfold: Blackout, with at least 4 ghosts.");
  assert.equal(ACH.LIST.filter((a) => a.minGhosts === 4).length, 44); // the author's list: 30 points-in-a-mode (spelunker since 2026-11-16), 8 scores, 6 getting far
  assert.deepEqual(ACH.byId("coke").mode, { key: "plusMode", value: true });
  assert.equal(ACH.byId("purist").board, SK.keyFor(BoozeCore.create(DATA, {}).g.defaultConfig), "purist: the Classic Pac-Man board");
  assert.equal(ACH.byId("patternless3").board, SK.keyFor({ ...BoozeCore.create(DATA, {}).g.defaultConfig, scatterOption: 1 }), "patternless: Classic with Scatter: Random");
  assert.equal(ACH.byId("purist2").name, "purist silver");
  assert.equal(new Set(ACH.LIST.map((a) => a.id)).size, ACH.LIST.length);
  const font = "abcdefghijklmnopqrstuvwxyz0123456789!-/ ";
  for (const a of ACH.LIST) assert.ok([...a.name].every((c) => font.includes(c)) && a.name.length <= 24 && a.desc, a.name);
});

test("cleanName", () => {
  assert.equal(SK.cleanName("x-1/y!"), "X-1/Y!");
  assert.equal(SK.cleanName("  pin   back!  "), "PIN BACK!");
  assert.equal(SK.cleanName("A".repeat(16)), "A".repeat(16));
  assert.equal(SK.cleanName("A".repeat(17)), null);
  assert.equal(SK.cleanName("   "), null);
  assert.equal(SK.cleanName("bad.name"), null);
  assert.equal(SK.cleanName("$%"), null);
  assert.equal(SK.cleanName("who?"), null); // no "?" glyph in the font
});

// ---------------------------------------------------------------- API
let blobs;
before(async () => { blobs = await startBlobs(); });
after(async () => { await blobs.stop(); });

const BOARD = "pac.0.f.f.f.3.1.f.0.4.t.f.f";
const env = { LEADERBOARD_ADMIN_PASSWORD: "correct horse" };
const call = async (method, path, body) => {
  const req = new Request("http://x" + path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
  const res = await handle(req, blobs.store, { env, failDelay: 0 });
  return { status: res.status, data: await res.json() };
};
const submit = (name, score, board = BOARD) => call("POST", "/api/scores", { board, name, score });

test("API: empty board, ranking, ties, top 10", async () => {
  assert.deepEqual((await call("GET", "/api/scores?board=" + BOARD)).data, { board: BOARD, entries: [] });
  let r = await submit("first", 5000);
  assert.equal(r.data.rank, 1);
  r = await submit("second", 7000);
  assert.equal(r.data.rank, 1);
  r = await submit("tie", 5000); // equal scores: the earlier one keeps the higher place
  assert.equal(r.data.rank, 3);
  assert.deepEqual(r.data.entries.map((e) => e.name), ["SECOND", "FIRST", "TIE"]);
  for (let i = 0; i < 7; i++) await submit("fill " + i, 100 + i);
  r = await submit("too low", 50);
  assert.equal(r.data.rank, null);
  assert.equal(r.data.entries.length, 10);
  r = await submit("bumps", 101);
  assert.equal(r.data.rank, 10);
  assert.equal(r.data.entries.length, 10);
  assert.equal(r.data.entries.at(-1).name, "BUMPS");
  const g = await call("GET", "/api/scores?board=" + BOARD);
  assert.deepEqual(g.data.entries, r.data.entries);
});

// in-memory store with atomic conditional writes (like the real service), and a yield on every call so requests interleave
function memStore() {
  const m = new Map(); let n = 0;
  const tick = () => new Promise((r) => setTimeout(r, Math.random() * 5));
  return {
    async getWithMetadata(k) { await tick(); const v = m.get(k); return v ? { data: JSON.parse(v.body), etag: v.etag, metadata: {} } : null; },
    async setJSON(k, data, o = {}) {
      await tick();
      const v = m.get(k);
      if ((o.onlyIfNew && v) || (o.onlyIfMatch && (!v || v.etag !== o.onlyIfMatch))) return { modified: false };
      const etag = String(++n); m.set(k, { body: JSON.stringify(data), etag }); return { etag, modified: true };
    },
    async get(k) { await tick(); const v = m.get(k); return v ? JSON.parse(v.body) : null; },
  };
}

test("API: simultaneous submissions to one board are all kept", async () => {
  const B = "booze.0.f.f.f.3.1.f.0.4.t.f.f", store = memStore();
  const post = (name, score) => handle(new Request("http://x/api/scores", { method: "POST", body: JSON.stringify({ board: B, name, score }) }), store, { env })
    .then(async (r) => ({ status: r.status, data: await r.json() }));
  const rs = await Promise.all([1, 2, 3, 4, 5, 6].map((i) => post("racer " + i, i * 1000)));
  assert.ok(rs.every((r) => r.status === 200 && r.data.rank), JSON.stringify(rs.map((r) => r.status)));
  assert.deepEqual((await store.get(B)).map((e) => e.score), [6000, 5000, 4000, 3000, 2000, 1000]);
});

test("API: rejects bad input", async () => {
  assert.equal((await call("GET", "/api/scores?board=nope")).status, 400);
  assert.equal((await submit("ok", 100, "nope")).status, 400);
  assert.equal((await submit("bad.name", 100)).status, 400);
  assert.equal((await submit("x".repeat(17), 100)).status, 400);
  assert.equal((await submit("ok", 0)).status, 400);
  assert.equal((await submit("ok", 12.5)).status, 400);
  assert.equal((await submit("ok", 10000000)).status, 400);
  assert.equal((await call("POST", "/api/scores", "not an object")).status, 400);
  assert.equal((await call("DELETE", "/api/scores")).status, 405);
});

test("API: reset needs the password; one board or all", async () => {
  const OTHER = "mspac.0.f.f.f.3.1.f.0.4.t.f.f";
  await submit("keep", 900, OTHER);
  assert.equal((await call("POST", "/api/scores/reset", { password: "wrong" })).status, 403);
  assert.equal((await call("POST", "/api/scores/reset", {})).status, 403);
  assert.equal((await call("GET", "/api/scores/reset")).status, 405);
  assert.equal((await call("GET", "/api/scores?board=" + BOARD)).data.entries.length, 10);

  let r = await call("POST", "/api/scores/reset", { password: "correct horse", board: BOARD });
  assert.deepEqual(r.data, { reset: BOARD });
  assert.equal((await call("GET", "/api/scores?board=" + BOARD)).data.entries.length, 0);
  assert.equal((await call("GET", "/api/scores?board=" + OTHER)).data.entries.length, 1);

  r = await call("POST", "/api/scores/reset", { password: "correct horse" });
  assert.deepEqual(r.data, { reset: "all" });
  assert.equal((await call("GET", "/api/scores?board=" + OTHER)).data.entries.length, 0);
});

test("API: boards lists every board with scores (count and leader); regular boards keep duplicate names", async () => {
  const OTHER_B = "mspac.0.f.f.f.3.1.f.0.4.t.f.f";
  await call("POST", "/api/scores/reset", { password: "correct horse" });
  assert.deepEqual((await call("GET", "/api/scores/boards")).data, { boards: [] });
  await submit("pinback", 500); await submit("pinback", 700); await submit("beefart", 600, OTHER_B);
  const r = await call("GET", "/api/scores/boards");
  const byKey = Object.fromEntries(r.data.boards.map((b) => [b.board, b]));
  assert.equal(r.data.boards.length, 2);
  assert.deepEqual(byKey[BOARD], { board: BOARD, count: 2, top: { name: "PINBACK", score: 700 } });
  assert.deepEqual(byKey[OTHER_B], { board: OTHER_B, count: 1, top: { name: "BEEFART", score: 600 } });
  assert.equal((await call("POST", "/api/scores/boards", {})).status, 405);
  await call("POST", "/api/scores/reset", { password: "correct horse" });
});

test("API: reset is disabled when no password is configured", async () => {
  const req = new Request("http://x/api/scores/reset", { method: "POST", body: JSON.stringify({ password: "" }) });
  const res = await handle(req, blobs.store, { env: {}, failDelay: 0 });
  assert.equal(res.status, 503);
});

// ---------------------------------------------------------------- arenas API (fake clock)
let clock = Date.UTC(2026, 10, 8, 12);
const acall = async (method, path, body) => {
  const req = new Request("http://x" + path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
  const res = await handleArenas(req, blobs.arenaStore, { env, failDelay: 0, now: () => clock });
  return { status: res.status, data: await res.json() };
};

test("arenas: create, list, unique open names, scores and leader, closing, grace, falling off", async () => {
  assert.deepEqual((await acall("GET", "/api/arenas")).data.arenas, []);
  let r = await acall("POST", "/api/arenas", { name: "  sunday  fun ", board: BOARD });
  assert.equal(r.status, 200);
  const a = r.data.arena;
  assert.equal(a.name, "SUNDAY FUN");
  assert.equal(a.endsAt - a.createdAt, 24 * HOUR);
  assert.equal((await acall("POST", "/api/arenas", { name: "sunday fun", board: BOARD })).status, 409, "open names are unique");
  assert.equal((await acall("POST", "/api/arenas", { name: "bad.name", board: BOARD })).status, 400);
  assert.equal((await acall("POST", "/api/arenas", { name: "ok", board: "nope" })).status, 400);
  const b = (await acall("POST", "/api/arenas", { name: "ghostly", board: "mspac.0.f.f.f.3.1.f.0.2.t.f.f" })).data.arena;
  assert.deepEqual((await acall("GET", "/api/arenas")).data.arenas.map((x) => x.name), ["SUNDAY FUN", "GHOSTLY"]);

  r = await acall("POST", "/api/arenas/score", { id: a.id, name: "pinback", score: 3000 });
  assert.equal(r.data.rank, 1);
  r = await acall("POST", "/api/arenas/score", { id: a.id, name: "beefart", score: 9000 });
  assert.equal(r.data.rank, 1);
  r = await acall("POST", "/api/arenas/score", { id: a.id, name: "dj larry", score: 5000 });
  assert.equal(r.data.rank, 2);
  assert.deepEqual(r.data.arena.leader, { name: "BEEFART", score: 9000 });
  r = await acall("GET", "/api/arenas/board?id=" + a.id);
  assert.deepEqual(r.data.entries.map((e) => e.name), ["BEEFART", "DJ LARRY", "PINBACK"]);
  assert.equal(r.data.arena.board, BOARD);
  assert.equal((await acall("POST", "/api/arenas/score", { id: "zzzzzzzzzz", name: "x", score: 1 })).status, 404);
  assert.equal((await acall("POST", "/api/arenas/score", { id: a.id, name: "x", score: 0 })).status, 400);
  // one entry per name on an arena board: a better score replaces the old one, a worse one doesn't place
  r = await acall("POST", "/api/arenas/score", { id: a.id, name: "Pinback", score: 2000 });
  assert.equal(r.data.rank, null); assert.equal(r.data.best, 3000);
  assert.deepEqual(r.data.entries.map((e) => e.name), ["BEEFART", "DJ LARRY", "PINBACK"]);
  r = await acall("POST", "/api/arenas/score", { id: a.id, name: "pinback", score: 3000 });
  assert.equal(r.data.rank, null, "a tie with your own best doesn't add a second entry");
  r = await acall("POST", "/api/arenas/score", { id: a.id, name: "pinback", score: 6000 });
  assert.equal(r.data.rank, 2);
  assert.deepEqual(r.data.entries.map((e) => e.name + " " + e.score), ["BEEFART 9000", "PINBACK 6000", "DJ LARRY 5000"]);
  r = await acall("POST", "/api/arenas/score", { id: a.id, name: "pinback", score: 9500 });
  assert.equal(r.data.rank, 1);
  assert.deepEqual(r.data.arena.leader, { name: "PINBACK", score: 9500 });
  assert.deepEqual(r.data.entries.map((e) => e.name), ["PINBACK", "BEEFART", "DJ LARRY"]);

  clock += 24 * HOUR + GRACE / 2; // closed, but a game that was running may still post
  assert.equal((await acall("POST", "/api/arenas/score", { id: a.id, name: "late", score: 100 })).status, 200);
  clock += GRACE;
  assert.equal((await acall("POST", "/api/arenas/score", { id: a.id, name: "too late", score: 100 })).status, 410);
  r = await acall("GET", "/api/arenas");
  assert.equal(r.data.arenas.length, 2, "finished arenas stay listed");
  assert.ok(r.data.arenas.every((x) => x.endsAt < r.data.now));
  assert.equal((await acall("POST", "/api/arenas", { name: "sunday fun", board: BOARD })).status, 200, "a finished arena's name is free again");

  clock += 24 * HOUR; // the first two fall off; creating one tidies their scores away
  r = await acall("GET", "/api/arenas");
  assert.deepEqual(r.data.arenas.map((x) => x.name), ["SUNDAY FUN"]);
  assert.equal((await acall("GET", "/api/arenas/board?id=" + a.id)).status, 404);
  await acall("POST", "/api/arenas", { name: "tidy", board: BOARD });
  assert.equal(await blobs.arenaStore.get("e/" + a.id), null);

  // delete needs the admin password
  assert.equal((await acall("POST", "/api/arenas/delete", { id: b.id, password: "nope" })).status, 403);
  const c = r.data.arenas[0];
  assert.equal((await acall("POST", "/api/arenas/delete", { id: c.id, password: "correct horse" })).status, 200);
  assert.ok(!(await acall("GET", "/api/arenas")).data.arenas.some((x) => x.id === c.id));
});

// ---------------------------------------------------------------- accounts
const acct = async (method, action, body, token, headers = {}) => {
  if (token) headers = { ...headers, authorization: "Bearer " + token };
  const req = new Request("http://x/api/account/" + action, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const res = await handleAccounts(req, blobs.accountStore, { failDelay: 0, env });
  return { status: res.status, data: await res.json() };
};

test("accounts: sign up, log in, me, log out", async () => {
  const s = await acct("POST", "signup", { name: " pin  back ", password: "hunter2" });
  assert.equal(s.status, 200);
  assert.equal(s.data.name, "PIN BACK");
  assert.equal((await acct("GET", "me", undefined, s.data.token)).data.name, "PIN BACK");
  // names are case-insensitive (upper-cased), so this one is taken
  assert.equal((await acct("POST", "signup", { name: "Pin Back", password: "other" })).status, 409);
  assert.equal((await acct("POST", "login", { name: "pin back", password: "wrong!" })).status, 403);
  assert.equal((await acct("POST", "login", { name: "nobody", password: "hunter2" })).status, 403);
  const l = await acct("POST", "login", { name: "pin back", password: "hunter2" });
  assert.equal(l.status, 200);
  assert.notEqual(l.data.token, s.data.token);
  // logging out ends that session only
  assert.equal((await acct("POST", "logout", undefined, s.data.token)).status, 200);
  assert.equal((await acct("GET", "me", undefined, s.data.token)).status, 401);
  assert.equal((await acct("GET", "me", undefined, l.data.token)).data.name, "PIN BACK");
  assert.equal((await acct("GET", "me")).status, 401);
  // the password is not stored in the clear
  const { blobs: keys } = await blobs.accountStore.list();
  for (const k of keys) assert.ok(!(await blobs.accountStore.get(k.key)).includes("hunter2") && !k.key.includes("hunter2"));
});

test("accounts: an account's name goes on the boards only from its own login", async () => {
  const { token } = (await acct("POST", "signup", { name: "taken name", password: "mine" })).data;
  const other = (await acct("POST", "signup", { name: "someone else", password: "theirs" })).data.token;
  const nameCheck = nameChecker(blobs.accountStore);
  const B = "pac.0.f.f.f.3.2.f.0.4.t.f.f";
  const post = (name, tok) => handle(new Request("http://x/api/scores", { method: "POST", headers: tok ? { authorization: "Bearer " + tok } : {}, body: JSON.stringify({ board: B, name, score: 100 }) }), blobs.store, { env, nameCheck })
    .then(async (r) => ({ status: r.status, data: await r.json() }));
  const no = await post("Taken Name");
  assert.equal(no.status, 403); assert.equal(no.data.error, "name taken");
  assert.equal((await post("taken name", other)).status, 403); // someone else's login doesn't do
  assert.equal((await post("taken name", token)).status, 200);
  assert.equal((await post("free name")).status, 200); // a name nobody has: anyone
  // arenas too
  const a = (await handleArenas(new Request("http://x/api/arenas", { method: "POST", body: JSON.stringify({ name: "name check cup", board: B }) }), blobs.arenaStore, { env, now: () => clock }).then((r) => r.json())).arena;
  const ascore = (tok) => handleArenas(new Request("http://x/api/arenas/score", { method: "POST", headers: tok ? { authorization: "Bearer " + tok } : {}, body: JSON.stringify({ id: a.id, name: "TAKEN NAME", score: 50 }) }), blobs.arenaStore, { env, now: () => clock, nameCheck }).then((r) => r.status);
  assert.equal(await ascore(), 403);
  assert.equal(await ascore(token), 200);
});

test("accounts: bad names and passwords are refused", async () => {
  for (const name of ["", "x".repeat(17), "what?", 7]) assert.equal((await acct("POST", "signup", { name, password: "good pw" })).status, 400, String(name));
  for (const password of ["abc", "x".repeat(129), 1234, undefined]) assert.equal((await acct("POST", "signup", { name: "someone", password })).status, 400, String(password));
  assert.equal((await acct("GET", "signup")).status, 405);
});

test("accounts: boards placed on are counted once each", async () => {
  const { data: a } = await acct("POST", "signup", { name: "placer", password: "pw12" });
  const B2 = "pac.0.f.f.f.3.1.f.0.6.t.f.f";
  assert.deepEqual((await acct("POST", "placed", { board: BOARD }, a.token)).data, { count: 1 });
  assert.deepEqual((await acct("POST", "placed", { board: BOARD }, a.token)).data, { count: 1 });
  assert.deepEqual((await acct("POST", "placed", { board: B2 }, a.token)).data, { count: 2 });
  assert.equal((await acct("POST", "placed", { board: "nope" }, a.token)).status, 400);
  assert.equal((await acct("POST", "placed", { board: BOARD })).status, 401);
});

test("accounts: days played, and the streak of days in a row", async () => {
  const { data: a } = await acct("POST", "signup", { name: "regular", password: "pw12" });
  const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
  const play = (d) => acct("POST", "played", { day: d }, a.token);
  assert.deepEqual((await play(day(-1))).data, { streak: 1 });
  assert.deepEqual((await play(day(-1))).data, { streak: 1 }); // the same day again
  assert.deepEqual((await play(day(0))).data, { streak: 2 });
  assert.deepEqual((await play(day(2))).data, { streak: 1 }); // skipped a day: a new run
  assert.deepEqual((await play(day(1))).data, { streak: 3 }); // days -1, 0, 1 (day 2 comes after)
  assert.deepEqual((await play(day(2))).data, { streak: 4 });
  for (const d of ["2026-13-01", "yesterday", day(-5), 20261111]) assert.equal((await play(d)).status, 400, String(d));
  assert.equal((await acct("POST", "played", { day: day(0) })).status, 401);
});

test("accounts: achievements are earned once, per account, known ids only", async () => {
  const { data: a } = await acct("POST", "signup", { name: "achiever", password: "pw12" });
  const { data: b } = await acct("POST", "signup", { name: "other one", password: "pw12" });
  assert.deepEqual((await acct("GET", "achievements", undefined, a.token)).data, { achievements: {} });
  const first = await acct("POST", "achievements", { id: "quarter" }, a.token);
  assert.equal(first.data.earned, true);
  assert.ok(first.data.achievements.quarter > 0);
  const again = await acct("POST", "achievements", { id: "quarter" }, a.token);
  assert.equal(again.data.earned, false);
  assert.equal(again.data.achievements.quarter, first.data.achievements.quarter); // keeps the first date
  assert.deepEqual((await acct("GET", "achievements", undefined, b.token)).data, { achievements: {} });
  assert.equal((await acct("POST", "achievements", { id: "nonsense" }, a.token)).status, 400);
  assert.equal((await acct("POST", "achievements", { id: "quarter" })).status, 401);
  assert.equal((await acct("GET", "achievements")).status, 401);
});

test("accounts: the activity log (signups, logins, achievements, every game with its settings), behind the admin password", async () => {
  const { data: a } = await acct("POST", "signup", { name: "logged one", password: "pw12" });
  await acct("POST", "login", { name: "logged one", password: "pw12" });
  await acct("POST", "achievements", { id: "quarter" }, a.token);
  await acct("POST", "achievements", { id: "quarter" }, a.token); // already had it: not logged again
  const today = new Date().toISOString().slice(0, 10);
  await acct("POST", "played", { day: today, settings: "ghosts 2  blindfold maze/dots", arena: "" }, a.token);
  await acct("POST", "played", { day: today, settings: "default settings", arena: "FRIDAY FIGHT" }, a.token); // every game, the streak only on the first of the day
  assert.equal((await acct("GET", "activity")).status, 403);
  assert.equal((await acct("GET", "activity", undefined, null, { "x-admin-key": "nope" })).status, 403);
  const r = await acct("GET", "activity", undefined, null, { "x-admin-key": "correct horse" });
  assert.equal(r.status, 200);
  assert.ok(r.data.accounts.includes("LOGGED ONE"));
  const mine = r.data.events.filter((e) => e.name === "LOGGED ONE").map((e) => e.type + (e.detail ? ":" + e.detail : ""));
  assert.deepEqual(mine.sort(), ["achievement:quarter", 'game:["default settings",0,"FRIDAY FIGHT"]', 'game:["ghosts 2  blindfold maze/dots",1,""]', "login", "signup"]);
  // top-10 scores: on a board (with the client's summary of it) and in an arena
  await acct("POST", "placed", { board: BOARD, rank: 3, score: 12340, settings: "default settings" }, a.token);
  await acct("POST", "placed", { arena: "FRIDAY FIGHT", rank: 1, score: 8200 }, a.token);
  assert.equal((await acct("POST", "placed", { arena: "X", rank: 11, score: 5 }, a.token)).status, 400);
  // an OG board (the original game, "ogelroy"): logged (its settings start "OG"), never counted as a board placed on
  assert.deepEqual((await acct("POST", "placed", { board: "og:" + BOARD, rank: 1, score: 9990, settings: "OG  classic Pac-Man" }, a.token)).data, { count: null });
  assert.deepEqual((await acct("POST", "placed", { board: "elroids", rank: 2, score: 4410 }, a.token)).data, { count: null }); // (Elroids: logged too, never counted)
  const r2 = await acct("GET", "activity", undefined, null, { "x-admin-key": "correct horse" });
  const scores = r2.data.events.filter((e) => e.name === "LOGGED ONE" && /score/.test(e.type)).map((e) => [e.type, JSON.parse(e.detail)]);
  assert.deepEqual(scores.sort(), [["arenascore", [1, 8200, "FRIDAY FIGHT"]], ["score", [1, 9990, "OG  classic Pac-Man"]], ["score", [2, 4410, "ELROIDS"]], ["score", [3, 12340, "default settings"]]]);
  assert.deepEqual((await acct("POST", "placed", { board: BOARD }, a.token)).data, { count: 1 }); // (only BOARD: the OG one left out)
  for (let i = 1; i < r.data.events.length; i++) assert.ok(r.data.events[i - 1].at >= r.data.events[i].at, "newest first");
});

test("accounts: a logged-out player's game is logged as \"anonymous\" (a logged-in one only once, by /played)", async () => {
  const before = (await acct("GET", "activity", undefined, null, { "x-admin-key": "correct horse" })).data.events.filter((e) => e.type === "anongame").length;
  assert.equal((await acct("POST", "anonplayed", { settings: "ghosts 6", arena: "" })).status, 200);
  assert.equal((await acct("POST", "anonplayed", { settings: "classic Pac-Man", arena: "SAT NIGHT" })).status, 200);
  const { token } = (await acct("POST", "signup", { name: "not anon", password: "pw12" })).data;
  await acct("POST", "anonplayed", { settings: "x" }, token); // logged in: left to /played
  const ev = (await acct("GET", "activity", undefined, null, { "x-admin-key": "correct horse" })).data.events.filter((e) => e.type === "anongame");
  assert.equal(ev.length, before + 2);
  assert.ok(ev.every((e) => e.name === "anonymous"));
  assert.deepEqual(ev.slice(0, 2).map((e) => JSON.parse(e.detail)).sort(), [["classic Pac-Man", "SAT NIGHT"], ["ghosts 6", ""]]);
});

test("accounts: favorites: named settings, replaced by name, at most 15, removable, own login only", async () => {
  const { token } = (await acct("POST", "signup", { name: "fav fan", password: "pw12" })).data;
  const B1 = "pac.0.f.f.f.3.1.f.0.4.t.f.f", B2 = "booze.0.f.f.f.3.1.6.0.4.t.f.f";
  assert.equal((await acct("GET", "favorites")).status, 401);
  assert.deepEqual((await acct("GET", "favorites", undefined, token)).data.favorites, []);
  assert.deepEqual((await acct("POST", "favorites", { name: "my suck", board: B2 }, token)).data.favorites, [{ name: "MY SUCK", board: B2 }]);
  assert.equal((await acct("POST", "favorites", { name: "x", board: "nope" }, token)).status, 400);
  assert.equal((await acct("POST", "favorites", { name: "bad?name", board: B1 }, token)).status, 400);
  // the same name replaces it, in place
  assert.deepEqual((await acct("POST", "favorites", { name: "MY SUCK", board: B1 }, token)).data.favorites, [{ name: "MY SUCK", board: B1 }]);
  for (let i = 1; i < 15; i++) await acct("POST", "favorites", { name: "fav " + i, board: B1 }, token);
  const full = await acct("POST", "favorites", { name: "one too many", board: B1 }, token);
  assert.equal(full.status, 409); assert.equal(full.data.error, "full"); assert.equal(full.data.favorites.length, 15);
  assert.equal((await acct("POST", "favorites", { name: "fav 3", board: B2 }, token)).status, 200, "replacing works when full");
  const r = await acct("POST", "unfavorite", { name: "fav 3" }, token);
  assert.equal(r.data.favorites.length, 14);
  assert.ok(!r.data.favorites.some((f) => f.name === "FAV 3"));
});

test("accounts: achievements earned before they existed, from the leaderboards (own name, renamed scores it logged, scores posted from it)", async () => {
  const name = "RETRO RJ";
  const { token } = (await acct("POST", "signup", { name, password: "pw12" })).data;
  const nameCheck = nameChecker(blobs.accountStore), whoIs = accountOf(blobs.accountStore);
  const post = (board, nm, score, tok, withBy) => handle(new Request("http://x/api/scores", { method: "POST", headers: tok ? { authorization: "Bearer " + tok } : {}, body: JSON.stringify({ board, name: nm, score }) }),
    blobs.store, { env, nameCheck, ...(withBy ? { accountOf: whoIs } : {}) }).then((r) => r.json());
  const K4 = "junior.0.f.f.f.3.1.f.0.4.t.f.f", K2 = "junior.0.f.f.f.3.1.f.0.2.t.f.f", KYOLO = "junior.0.f.f.f.1.1.f.0.4.t.f.f", KFART = "junior.1.f.f.f.3.1.f.0.4.t.f.f", KBY = "junior.2.f.f.f.3.1.f.0.4.t.f.f";
  await post(K4, name, 160000, token);            // under its own name, 4 ghosts: the score ones up to the rj special
  await post(K2, name, 1000000, token);           // 2 ghosts: the 4-ghost minimum says no
  await post(KYOLO, name, 31000, token);          // 1 starting life: yolo 1-3
  await post(KFART, "FART", 210000);             // another name, logged out (an old score) ...
  await acct("POST", "placed", { board: KFART, rank: 1, score: 210000, settings: "difficulty hard" }, token); // ... but it logged it: elroy master
  const by = await post(KBY, "ALIAS", 600000, token, true); // posted logged in under another name: kept as its (elroy legend)
  assert.ok(by.entries.every((e) => !("by" in e)), "the account it was posted from is never sent out");
  assert.equal((await blobs.store.get(KBY, { type: "json" })).find((e) => e.name === "ALIAS").by, name, "but it's kept with the entry");
  const get = async () => (await handleAccounts(new Request("http://x/api/account/achievements", { headers: { authorization: "Bearer " + token } }), blobs.accountStore, { failDelay: 0, env, scoresStore: blobs.store })).json();
  const d = await get();
  assert.deepEqual([...d.retro].sort(), ["blinky", "clyde", "inky", "legend", "master", "pinky", "rj", "yolo", "yolo2", "yolo3"]);
  for (const id of d.retro) assert.ok(d.achievements[id], id + " saved");
  assert.ok(!d.achievements.god, "not elroy god (the million was with 2 ghosts)");
  assert.equal((await get()).retro, undefined, "checked once (per RETRO_VERSION)");
});

test("accounts: logged-out scores that place are logged (with the client's summary); logged-in and unplaced ones aren't", async () => {
  const logAnon = anonLogger(blobs.accountStore), nameCheck = nameChecker(blobs.accountStore);
  const { token } = (await acct("POST", "signup", { name: "logged two", password: "pw12" })).data;
  const B = "pac.0.f.f.f.3.3.f.0.4.t.f.f";
  const post = (name, score, tok, settings) => handle(new Request("http://x/api/scores", { method: "POST", headers: tok ? { authorization: "Bearer " + tok } : {},
    body: JSON.stringify({ board: B, name, score, ...(settings ? { settings } : {}) }) }), blobs.store, { env, nameCheck, logAnon }).then((r) => r.json());
  await post("josh", 9000, null, "default settings  lives 1");
  await post("logged two", 8000, token); // logged in: /api/account/placed logs these
  for (let i = 0; i < 9; i++) await post("filler", 20000 + i); // fill the board
  await post("too low", 10); // didn't place: not logged
  const a = (await handleArenas(new Request("http://x/api/arenas", { method: "POST", body: JSON.stringify({ name: "anon cup", board: B }) }), blobs.arenaStore, { env, now: () => clock }).then((r) => r.json())).arena;
  await handleArenas(new Request("http://x/api/arenas/score", { method: "POST", body: JSON.stringify({ id: a.id, name: "josh", score: 700 }) }), blobs.arenaStore, { env, now: () => clock, nameCheck, logAnon });
  const r = await acct("GET", "activity", undefined, null, { "x-admin-key": "correct horse" });
  const anon = r.data.events.filter((e) => e.type.startsWith("anon")).map((e) => [e.type, e.name, JSON.parse(e.detail)]);
  assert.deepEqual(anon.filter((x) => x[1] === "JOSH").sort(), [["anonarenascore", "JOSH", [1, 700, "ANON CUP"]], ["anonscore", "JOSH", [1, 9000, "default settings  lives 1"]]]);
  assert.ok(!anon.some((x) => x[1] === "LOGGED TWO" || x[1] === "TOO LOW"));
  assert.ok(anon.some((x) => x[1] === "FILLER" && x[2][2] === B), "no summary sent: the board key");
});

test("accounts: chicken dinner from the server, whatever name won the arena (and for arenas from before \"by\" was kept)", async () => {
  const B = "pac.0.f.f.f.3.3.f.0.4.t.f.f", t0 = clock;
  const whoIs = accountOf(blobs.accountStore), nameCheck = nameChecker(blobs.accountStore);
  const arena = (opts) => (req) => handleArenas(req, blobs.arenaStore, { env, failDelay: 0, nameCheck, accountOf: whoIs, ...opts });
  const now = () => clock;
  const mk = async (name) => (await arena({ now })(new Request("http://x/api/arenas", { method: "POST", body: JSON.stringify({ name, board: B }) })).then((r) => r.json())).arena;
  const score = (id, name, sc, tok) => arena({ now })(new Request("http://x/api/arenas/score", { method: "POST", headers: tok ? { authorization: "Bearer " + tok } : {}, body: JSON.stringify({ id, name, score: sc }) })).then((r) => r.json());
  const ach = (tok) => handleAccounts(new Request("http://x/api/account/achievements", { headers: { authorization: "Bearer " + tok } }), blobs.accountStore, { failDelay: 0, env, now, arenasStore: blobs.arenaStore }).then((r) => r.json());
  const rj = (await acct("POST", "signup", { name: "rj dinner", password: "pw12" })).data.token;
  const other = (await acct("POST", "signup", { name: "loser dinner", password: "pw12" })).data.token;
  // a new arena, won logged in under another name
  const a = await mk("dinner cup");
  await score(a.id, "THE CHAMP", 5000, rj);
  await score(a.id, "loser dinner", 4000, other);
  const list = await arena({ now })(new Request("http://x/api/arenas")).then((r) => r.json());
  assert.ok(list.arenas.every((x) => !x.leader || !("by" in x.leader)), "the leader's account is never sent out");
  assert.equal((await ach(rj)).achievements.dinner, undefined, "not while it's open");
  clock = a.endsAt + GRACE + 1000;
  const d = await ach(rj);
  assert.ok(d.achievements.dinner && d.retro.includes("dinner"), "won under another name: chicken dinner");
  assert.equal((await ach(other)).achievements.dinner, undefined, "not the runner-up");
  // an older arena: its leader has no "by"; the winning score matched with the account's logged arena score
  clock = t0;
  const oldie = (await acct("POST", "signup", { name: "old dinner", password: "pw12" })).data.token;
  const b = await mk("old dinner cup");
  await score(b.id, "SOMEONE", 7777);
  await updateJSON(blobs.arenaStore, "index", (data) => ({ value: { arenas: data.arenas.map((x) => (x.id === b.id ? { ...x, leader: { name: "SOMEONE", score: 7777 } } : x)) }, result: null }));
  await acct("POST", "placed", { arena: "OLD DINNER CUP", rank: 1, score: 7777 }, oldie);
  clock = b.endsAt + GRACE + 1000;
  assert.ok((await ach(oldie)).achievements.dinner, "an older arena: matched through the activity log");
  clock = t0;
});

test("accounts: purist / patternless from the boards (Classic Pac-Man, and with Scatter: Random)", async () => {
  const whoIs = accountOf(blobs.accountStore), nameCheck = nameChecker(blobs.accountStore);
  const { token, name } = (await acct("POST", "signup", { name: "purist test", password: "pw12" })).data;
  const post = (board, nm, score) => handle(new Request("http://x/api/scores", { method: "POST", headers: { authorization: "Bearer " + token }, body: JSON.stringify({ board, name: nm, score }) }),
    blobs.store, { env, nameCheck, accountOf: whoIs }).then((r) => r.json());
  await post("pac.0.f.f.f.3.1.f.0.4.t.f.f", name, 130000);   // Classic: bronze and silver
  await post("pac.0.f.f.f.3.1.f.0.4.t.1.f", name, 65000);    // Scatter: Random: bronze
  await post("pac.0.f.f.f.3.1.f.0.4.t.2.f", name, 999990);   // MSPAC scatter: neither
  const d = await (await handleAccounts(new Request("http://x/api/account/achievements", { headers: { authorization: "Bearer " + token } }), blobs.accountStore, { failDelay: 0, env, scoresStore: blobs.store })).json();
  for (const id of ["purist", "purist2", "patternless"]) assert.ok(d.achievements[id], id);
  for (const id of ["purist3", "patternless2", "patternless3"]) assert.ok(!d.achievements[id], "not " + id);
});

test("replays: kept only with a score that places, served by id, gone when the score leaves the board or the board is reset", async () => {
  const B = "junior.1.f.f.f.1.1.f.0.3.t.f.f", R = blobs.replayStore;
  const call = (method, path, body) => handle(new Request("http://x" + path, { method, body: body === undefined ? undefined : JSON.stringify(body) }), blobs.store, { env, failDelay: 0, replays: R }).then(async (r) => ({ status: r.status, data: await r.json() }));
  const first = await call("POST", "/api/scores", { board: B, name: "replayer", score: 100, replay: "js:{\"x\":1}" });
  const rid = first.data.entries[0].rid;
  assert.ok(rid, "the entry carries its replay's id");
  assert.equal((await call("GET", "/api/scores/replay?id=" + rid)).data.replay, "js:{\"x\":1}", "served by id");
  assert.equal((await call("POST", "/api/scores", { board: B, name: "junk", score: 90, replay: "not a replay" })).data.entries.find((e) => e.name === "JUNK").rid, undefined, "a malformed replay isn't kept");
  for (let i = 0; i < 10; i++) await call("POST", "/api/scores", { board: B, name: "better", score: 1000 + i });
  assert.equal((await call("GET", "/api/scores/replay?id=" + rid)).status, 404, "pushed off the board: its replay is gone");
  const low = await call("POST", "/api/scores", { board: B, name: "too low", score: 5, replay: "js:{}" });
  assert.equal(low.data.rank, null);
  const kept = await call("POST", "/api/scores", { board: B, name: "kept", score: 5000, replay: "js:{\"y\":2}" });
  const rid2 = kept.data.entries.find((e) => e.name === "KEPT").rid;
  await call("POST", "/api/scores/reset", { password: env.LEADERBOARD_ADMIN_PASSWORD, board: B });
  assert.equal((await call("GET", "/api/scores/replay?id=" + rid2)).status, 404, "a reset board: its replays go too");
  assert.equal((await call("GET", "/api/scores/replay?id=../etc")).status, 400, "bad ids are refused");
});

test("replays: a long game's replay (tens of KB) goes up with its score, on a board and in an arena", async () => {
  const B = "junior.2.f.f.f.1.1.f.0.2.t.f.f", R = blobs.replayStore, big = "gz:" + "A".repeat(60000);
  const res = await handle(new Request("http://x/api/scores", { method: "POST", body: JSON.stringify({ board: B, name: "long game", score: 4321, replay: big }) }), blobs.store, { env, failDelay: 0, replays: R });
  assert.equal(res.status, 200, "accepted (the old 2 KB body cap refused it, score and all)");
  const rid = (await res.json()).entries[0].rid;
  assert.equal(await R.get("r/" + rid), big, "stored whole");
  const ar = (req) => handleArenas(req, blobs.arenaStore, { env, failDelay: 0, now: () => clock, replays: R });
  const a = (await ar(new Request("http://x/api/arenas", { method: "POST", body: JSON.stringify({ name: "long cup", board: B }) })).then((r) => r.json())).arena;
  const s = await ar(new Request("http://x/api/arenas/score", { method: "POST", body: JSON.stringify({ id: a.id, name: "long game", score: 4321, replay: big }) }));
  assert.equal(s.status, 200, "and in an arena");
  assert.ok((await s.json()).entries[0].rid, "with its replay");
});

test("replays: every board's and every arena's in one request each (the olive's loop)", async () => {
  const B1 = "junior.2.f.f.f.3.2.f.0.2.t.f.f", B2 = "junior.2.f.f.f.3.3.f.0.2.t.f.f", R = blobs.replayStore;
  const post = (board, name, score, replay) => handle(new Request("http://x/api/scores", { method: "POST", body: JSON.stringify({ board, name, score, ...(replay ? { replay } : {}) }) }), blobs.store, { env, failDelay: 0, replays: R });
  await post(B1, "one", 100, "js:{}"); await post(B2, "two", 200, "js:{}"); await post(B2, "none", 300);
  const all = await (await handle(new Request("http://x/api/scores/replays"), blobs.store, { env, replays: R })).json();
  const names = all.replays.map((e) => e.name);
  assert.ok(names.includes("ONE") && names.includes("TWO") && !names.includes("NONE"), "the boards' replays, and only scores with one: " + names);
  assert.ok(all.replays.every((e) => e.rid && !("by" in e)), "ids and names only");
  const ar = (req) => handleArenas(req, blobs.arenaStore, { env, failDelay: 0, now: () => clock, replays: R });
  const a = (await ar(new Request("http://x/api/arenas", { method: "POST", body: JSON.stringify({ name: "olive cup", board: B1 }) })).then((r) => r.json())).arena;
  await ar(new Request("http://x/api/arenas/score", { method: "POST", body: JSON.stringify({ id: a.id, name: "arena one", score: 50, replay: "js:{}" }) }));
  const ar2 = await (await ar(new Request("http://x/api/arenas/replays"))).json();
  assert.ok(ar2.replays.some((e) => e.name === "ARENA ONE" && e.rid), "and the arenas'");
});

test("replays: only the author's account can take one off a score (the score stays)", async () => {
  const B = "junior.2.f.f.f.3.3.f.0.3.t.f.f", R = blobs.replayStore, whoIs = accountOf(blobs.accountStore);
  const call = (path, body, tok) => handle(new Request("http://x" + path, { method: "POST", headers: tok ? { authorization: "Bearer " + tok } : {}, body: JSON.stringify(body) }), blobs.store, { env, failDelay: 0, replays: R, accountOf: whoIs }).then(async (r) => ({ status: r.status, data: await r.json() }));
  const posted = await call("/api/scores", { board: B, name: "keeper", score: 777, replay: "js:{}" });
  const rid = posted.data.entries[0].rid;
  const stranger = (await acct("POST", "signup", { name: "stranger", password: "pw12" })).data.token;
  assert.equal((await call("/api/scores/unreplay", { board: B, rid }, stranger)).status, 403, "someone else: refused");
  assert.equal((await call("/api/scores/unreplay", { board: B, rid })).status, 403, "logged out: refused");
  let owner = (await acct("POST", "signup", { name: "pinback", password: "pw12" })).data.token;
  if (!owner) owner = (await acct("POST", "login", { name: "pinback", password: "pw12" })).data.token;
  const done = await call("/api/scores/unreplay", { board: B, rid }, owner);
  assert.equal(done.status, 200, "the author's account: done");
  const e = done.data.entries.find((x) => x.name === "KEEPER");
  assert.ok(e && e.score === 777 && !e.rid, "the score stays, without its replay");
  assert.equal(await R.get("r/" + rid), null, "the replay itself is gone");
});

test("Elroids: one board of its own, out of the board list and the replay loop; arenas refuse it", async () => {
  const SK = createRequire(import.meta.url)("../src/scorekey.js");
  const B = "pac.1.t.f.f.3.1.f.0.4.t.f.f", E = SK.ELROIDS;
  assert.ok(SK.isBoardKey(E) && !SK.isKey(E) && !SK.isNeat(E) && SK.configFor(E) === null);
  const call = (method, path, body) => handle(new Request("http://x" + path, { method, body: body === undefined ? undefined : JSON.stringify(body) }), blobs.store, { env, failDelay: 0, replays: blobs.replayStore }).then(async (r) => ({ status: r.status, data: await r.json() }));
  await call("POST", "/api/scores/reset", { password: "correct horse" });
  await call("POST", "/api/scores", { board: B, name: "regular", score: 100 });
  for (const [name, score] of [["rock star", 4200], ["martini", 9100]]) await call("POST", "/api/scores", { board: E, name, score, settings: "ELROIDS" });
  assert.deepEqual((await call("GET", "/api/scores?board=elroids")).data.entries.map((e) => [e.name, e.score]), [["MARTINI", 9100], ["ROCK STAR", 4200]]);
  assert.deepEqual((await call("GET", "/api/scores/boards")).data.boards.map((b) => b.board), [B], "not on the Leaderboards page");
  assert.deepEqual((await call("GET", "/api/scores/boards?og=1")).data.boards, [], "nor OG's");
  assert.ok(SK.isBoardKey(SK.INVADERS) && !SK.isKey(SK.INVADERS), "Booze Invaders: a board of its own too");
  await call("POST", "/api/scores", { board: SK.INVADERS, name: "invader", score: 777, settings: "INVADERS" });
  assert.deepEqual((await call("GET", "/api/scores?board=invaders")).data.entries.map((e) => e.name), ["INVADER"]);
  assert.deepEqual((await call("GET", "/api/scores/boards")).data.boards.map((b) => b.board), [B], "neither on the Leaderboards page");
  await call("POST", "/api/scores", { board: SK.FISHING, name: "angler", score: 10000, settings: "FISHING" });
  assert.deepEqual((await call("GET", "/api/scores?board=fishing")).data.entries.map((e) => [e.name, e.score]), [["ANGLER", 10000]], "the fishing challenge too");
  assert.deepEqual((await call("GET", "/api/scores/boards")).data.boards.map((b) => b.board), [B], "nor is that on the Leaderboards page");
  const arena = await handleArenas(new Request("http://x/api/arenas", { method: "POST", body: JSON.stringify({ name: "rock cup", board: E }) }), blobs.arenaStore, { env, now: () => 1 });
  assert.equal(arena.status, 400, "no Elroids arenas");
  await call("POST", "/api/scores/reset", { password: "correct horse" });
});

test("OG boards: the original game's own (og:<key>), never in the regular board list or the replay loop; arenas refuse them", async () => {
  const SK = createRequire(import.meta.url)("../src/scorekey.js");
  const B = "pac.1.t.f.f.3.1.f.0.4.t.f.f", O = SK.OG + B, R = blobs.replayStore;
  assert.ok(SK.isBoardKey(O) && SK.isOg(O) && !SK.isKey(O), "a board key, but not a plain one");
  assert.deepEqual(SK.configFor(O), SK.configFor(B), "the same settings as its plain key");
  assert.ok(!SK.isBoardKey("og:nonsense") && !SK.isBoardKey("og:" + O));
  const call = (method, path, body) => handle(new Request("http://x" + path, { method, body: body === undefined ? undefined : JSON.stringify(body) }), blobs.store, { env, failDelay: 0, replays: R }).then(async (r) => ({ status: r.status, data: await r.json() }));
  await call("POST", "/api/scores/reset", { password: "correct horse" });
  await call("POST", "/api/scores", { board: B, name: "regular", score: 100, replay: "js:{\"r\":1}" });
  const posted = await call("POST", "/api/scores", { board: O, name: "og player", score: 999, replay: "js:{\"og\":true}" });
  assert.equal(posted.data.rank, 1, "an OG score posts to its own board");
  assert.deepEqual((await call("GET", "/api/scores?board=" + B)).data.entries.map((e) => e.name), ["REGULAR"], "the regular board is untouched");
  assert.deepEqual((await call("GET", "/api/scores?board=" + encodeURIComponent(O))).data.entries.map((e) => e.name), ["OG PLAYER"]);
  assert.deepEqual((await call("GET", "/api/scores/boards")).data.boards.map((b) => b.board), [B], "the regular list never shows OG boards");
  assert.deepEqual((await call("GET", "/api/scores/boards?og=1")).data.boards.map((b) => b.board), [O], "OG's list shows only its own");
  const loop = (await call("GET", "/api/scores/replays")).data.replays.map((r) => r.name);
  assert.deepEqual(loop, ["REGULAR"], "the replay loop leaves OG replays out");
  const rid = posted.data.entries[0].rid;
  assert.equal((await call("GET", "/api/scores/replay?id=" + rid)).data.replay, "js:{\"og\":true}", "a shared link still plays it");
  const arena = await handleArenas(new Request("http://x/api/arenas", { method: "POST", body: JSON.stringify({ name: "og cup", board: O }) }), blobs.arenaStore, { env, now: () => 1 });
  assert.equal(arena.status, 400, "no OG arenas");
  await call("POST", "/api/scores/reset", { password: "correct horse" });
});

test("reset scope main: every board of the default game and their replays; the OG archive and the hidden games stay", async () => {
  const SK = createRequire(import.meta.url)("../src/scorekey.js");
  const B = "pac.0.f.f.f.3.1.f.0.4.t.f.f", C = "pac.1.t.f.f.3.1.f.0.4.t.f.f", R = blobs.replayStore;
  const call = (method, path, body) => handle(new Request("http://x" + path, { method, body: body === undefined ? undefined : JSON.stringify(body) }), blobs.store, { env, failDelay: 0, replays: R }).then(async (r) => ({ status: r.status, data: await r.json() }));
  await call("POST", "/api/scores/reset", { password: "correct horse" });
  const main = await call("POST", "/api/scores", { board: B, name: "neato", score: 900, replay: "js:{\"n\":1}" });
  await call("POST", "/api/scores", { board: C, name: "neato2", score: 800 });
  await call("POST", "/api/scores", { board: SK.OG + B, name: "original", score: 700 });
  await call("POST", "/api/scores", { board: SK.ELROIDS, name: "rocker", score: 600 });
  assert.equal((await call("POST", "/api/scores/reset", { password: "wrong", scope: "main" })).status, 403, "the password, as ever");
  const r = await call("POST", "/api/scores/reset", { password: "correct horse", scope: "main" });
  assert.deepEqual(r.data, { reset: "main", boards: 2 });
  assert.equal((await call("GET", "/api/scores?board=" + B)).data.entries.length, 0, "the main boards are empty");
  assert.equal((await call("GET", "/api/scores?board=" + C)).data.entries.length, 0);
  assert.equal(await R.get("r/" + main.data.entries[0].rid), null, "their replays gone");
  assert.deepEqual((await call("GET", "/api/scores?board=" + encodeURIComponent(SK.OG + B))).data.entries.map((e) => e.name), ["ORIGINAL"], "the OG archive stays");
  assert.deepEqual((await call("GET", "/api/scores?board=elroids")).data.entries.map((e) => e.name), ["ROCKER"], "the hidden games' boards stay");
  await call("POST", "/api/scores/reset", { password: "correct horse" });
});

test("the swap (2026-11-23, NEAT became the default): once, the original's boards move to og:, NEAT's take the plain keys; never twice", async () => {
  const SK = createRequire(import.meta.url)("../src/scorekey.js");
  const B = "pac.0.f.f.f.3.1.f.0.4.t.f.f", C = "pac.1.t.f.f.3.1.f.0.4.t.f.f", st = blobs.store;
  const call = (path) => handle(new Request("http://x" + path), st, { env, failDelay: 0 }).then((r) => r.json());
  await handle(new Request("http://x/api/scores/reset", { method: "POST", body: JSON.stringify({ password: "correct horse" }) }), st, { env, failDelay: 0 });
  // the store as it stood before the deploy: the original's boards plain, NEAT's under "neat:", no marker
  await st.delete(SWAP_MARK);
  const entry = (name, score) => [{ name, score, at: "2026-11-22T00:00:00.000Z", rid: "abcdefgh" + name.length }];
  await st.setJSON(B, entry("ORIGINAL", 5000)); await st.setJSON(C, entry("ORIGINAL2", 300)); await st.setJSON(SK.NEAT + B, entry("NEATO", 4321));
  resetSwapMemo();
  const plain = await call("/api/scores?board=" + B);
  assert.deepEqual(plain.entries.map((e) => [e.name, e.score, e.rid]), [["NEATO", 4321, "abcdefgh5"]], "NEAT's board took the plain key, replay and all");
  assert.deepEqual((await call("/api/scores?board=" + encodeURIComponent(SK.OG + B))).entries.map((e) => e.name), ["ORIGINAL"], "the original's moved to og:");
  assert.deepEqual((await call("/api/scores?board=" + encodeURIComponent(SK.OG + C))).entries.map((e) => e.name), ["ORIGINAL2"], "every one of them");
  assert.equal((await call("/api/scores?board=" + C)).entries.length, 0, "a board NEAT never had starts empty: a fresh start");
  assert.equal(await st.get(SK.NEAT + B), null, "no neat: board left");
  // never twice: even with the memo forgotten (another instance), the marker stops it
  resetSwapMemo();
  await call("/api/scores/boards");
  assert.deepEqual((await call("/api/scores?board=" + B)).entries.map((e) => e.name), ["NEATO"], "a second run moves nothing");
  assert.equal((await st.get(SWAP_MARK, { type: "json" })).state, "done");
  await handle(new Request("http://x/api/scores/reset", { method: "POST", body: JSON.stringify({ password: "correct horse" }) }), st, { env, failDelay: 0 });
});
