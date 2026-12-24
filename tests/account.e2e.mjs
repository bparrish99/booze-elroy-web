// End-to-end: accounts (the corner where 2UP would be, the account dialog) in the built page against the dev server.
//   node tests/account.e2e.mjs        (SHOTS=dir to save screenshots)
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { startDev } from "../tools/dev-server.mjs";

const blobsDir = mkdtempSync(join(tmpdir(), "booze-account-e2e-"));
let clock = Date.now(); // the server's clock (arenas close after 24 hours)
const dev = await startDev({ port: 0, blobsDir, quiet: true, failDelay: 0, now: () => clock });
let failed = false;
const check = (ok, msg) => { console.log((ok ? "PASS " : "FAIL ") + msg); if (!ok) { failed = true; process.exitCode = 1; } };

const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const ctx = await b.newContext({ viewport: { width: 672, height: 864 } });
  const p = await ctx.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  // logged in, a top-10 game over opens name entry with the account's name filled in (still editable); take it
  const submitPrefilled = async () => {
    await p.waitForFunction(() => window.__core.g.scene.name === "nameEntry", null, { timeout: 15000 });
    check(await p.evaluate(() => { const s = window.__core.g.scene; return s.entry === "PINBACK" && !s.sending; }), "logged in: name entry, the account's name filled in (not saved yet)");
    await p.evaluate(() => window.__core.g.scene.submit());
    await p.waitForFunction(() => window.__core.g.scene.name === "leaderboard", null, { timeout: 15000 });
  };
  const shot = async (n) => { if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, n + ".png") }); };
  await p.goto(dev.url + "/"); await p.waitForTimeout(1500);
  // plain look, so a game pixel maps straight onto the canvas
  await p.evaluate(() => { window.__core.g.config.crtEffect = false; window.dispatchEvent(new Event("resize")); });
  await p.waitForTimeout(300);
  const clickGame = async (x, y) => {
    const r = await p.evaluate(() => { const c = document.getElementById("screen").getBoundingClientRect(); return { x: c.left, y: c.top, w: c.width, h: c.height }; });
    await p.mouse.click(r.x + x / 224 * r.w, r.y + y / 288 * r.h);
  };
  const corner = () => clickGame(200, 4);
  const box = () => p.evaluate(() => { const B = window.__R && window.__R.accountBox(); return B ? B.name : undefined; });

  await shot("acc1-title");
  await corner();
  check(await p.evaluate(() => document.getElementById("account").open), "clicking LOGIN in the corner opens the dialog");
  check(await p.locator("#account h2").textContent() === "LOG IN", "it starts on Log in");
  await p.click("#account .switch a");
  check(await p.locator("#account h2").textContent() === "CREATE ACCOUNT", "Create an account switches it");
  // typing in the dialog is just typing: F (fullscreen), C (look), letters of cheat codes do nothing else
  const look0 = await p.evaluate(() => window.__core.g.config.crtEffect);
  await p.click("#account input[name=name]");
  await p.keyboard.type("fcfc xyzzy reset");
  check(await p.inputValue("#account input[name=name]") === "fcfc xyzzy reset" && await p.evaluate(() => !document.fullscreenElement && document.getElementById("account").open && document.getElementById("reset").open === false)
    && await p.evaluate(() => window.__core.g.config.crtEffect) === look0, "typing F / C / cheat codes in the form doesn't trigger hotkeys");
  await p.fill("#account input[name=name]", "pinback");
  await p.fill("#account input[name=password]", "secret1");
  await p.fill("#account input[name=password2]", "secret2");
  await p.click("#account button.go");
  check((await p.locator("#account .msg").textContent()).includes("match"), "mismatched passwords are caught");
  await p.fill("#account input[name=password2]", "secret1");
  await shot("acc2-signup");
  await p.click("#account button.go");
  await p.waitForFunction(() => !document.getElementById("account").open);
  check(await p.evaluate(() => JSON.parse(localStorage.getItem("booze-elroy-account")).name) === "PINBACK", "signed up and logged in as PINBACK");
  await p.waitForTimeout(200);
  check(await box() === "PINBACK", "the corner shows the name");
  await shot("acc3-logged-in");

  // still logged in after a reload (the saved token checks out)
  await p.reload(); await p.waitForTimeout(1500);
  check(await box() === "PINBACK", "still logged in after a reload");

  // the same name can't be taken twice, in any case
  const taken = await p.evaluate(() => fetch("/api/account/signup", { method: "POST", body: JSON.stringify({ name: "PinBack", password: "xxxx" }) }).then((r) => r.status));
  check(taken === 409, "the name is taken (case doesn't matter)");

  // play a game to the end: "played a game"
  await p.evaluate(() => { window.__core.g.config.crtEffect = false; window.dispatchEvent(new Event("resize")); });
  await p.waitForTimeout(300);
  // in Haunted, Sonar: Terror, Jetpack (set on the title, so that board loads as it would after Options)
  await p.evaluate(() => { const c = window.__core.g.config; c.afterDark = 4; c.radar = 120; c.movement = 3; });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { const m = window.__core.g.scene.menu || window.__core.attractMenu; m.selectedItem = m.findIndex((i) => i.text === "Play") + 1; });
  await p.keyboard.press("Enter");
  await p.waitForFunction(() => window.__core.g.scene.name === "game" && window.__core.g.mode === "normal", null, { timeout: 15000 });
  await p.evaluate(() => { const c = window.__core; c.g.score = 9990; c.mode.setMode("gameover"); });
  await submitPrefilled();
  check(await p.evaluate(() => window.__core.g.toast && window.__core.g.toast.text) === "achievements unlocked\nspent a quarter\ntrailblazer", "game over: achievements unlocked, named (9,990 in Haunted / Terror / Jetpack: not yet)");
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  // the same modes plus Plus Mode, with Rewind: be kind (its popup waits for play to stop), then 10,000 points
  await p.evaluate(() => { const c = window.__core.g.config; c.plusMode = true; c.ability = 4; c.startingLives = 1; });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { const c = window.__core; c.g.toast = null; const m = c.attractMenu; m.selectedItem = m.findIndex((i) => i.text === "Play") + 1; });
  await p.keyboard.press("Enter");
  await p.waitForFunction(() => window.__core.g.scene.name === "game" && window.__core.g.mode === "normal", null, { timeout: 15000 });
  await p.waitForTimeout(1000); // some history to rewind
  await p.keyboard.press("Space");
  await p.waitForTimeout(200);
  check(await p.evaluate(() => window.__core.g.rewinding && !window.__core.g.toast), "Rewind in a game: no popup on the maze while it plays");
  await p.waitForFunction(() => !window.__core.g.rewinding, null, { timeout: 5000 }); // a rewind restores everything, game over included
  await p.evaluate(() => { const c = window.__core; c.g.score = 10000; c.mode.setMode("gameover"); });
  await p.waitForTimeout(200);
  check(await p.evaluate(() => !window.__core.g.toast), "game over, still on the game screen: be kind still held");
  await submitPrefilled();
  check(await p.evaluate(() => window.__core.g.toast && window.__core.g.toast.text) === "achievements unlocked\nbe kind\nhouse of horrors 1\nhouse of terrors 1\nrocketman 1\ncoke and a smile 1\nyolo 1\nclyde",
    "the game over: be kind; 10,000 in Haunted / Terror / Jetpack / Plus Mode / 1 life: house of horrors, house of terror, rocketman, coke and a smile, yolo (and clyde)");
  await shot("acc8-many");
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  await p.evaluate(() => { const c = window.__core.g; for (const k of ["afterDark", "radar", "movement", "plusMode", "ability", "startingLives"]) c.config[k] = c.defaultConfig[k]; c.toast = null; });
  // the credits: pay respects; clicking "what is seeing this?" there: time to wake up (secret)
  await p.evaluate(() => window.__core.setScene("credits"));
  await p.waitForTimeout(200);
  const popup = p.context().waitForEvent("page").catch(() => null);
  await clickGame(112, 274);
  const pg = await popup; if (pg) await pg.close();
  check(await p.evaluate(() => window.__core.g.toast && window.__core.g.toast.text) === "achievements unlocked\npay respects\ntime to wake up", "credits: pay respects; the marquee link: time to wake up");
  await p.evaluate(() => { window.__core.setScene("attract"); window.__core.g.toast = null; });
  // the "mina" cheat: dedication too (the author: however people get to see her), its popup only after the film
  await p.keyboard.type("mina");
  await p.waitForFunction(() => window.__core.g.scene.name === "mina", null, { timeout: 5000 });
  await p.waitForTimeout(300);
  check(await p.evaluate(() => !window.__core.g.toast), "the mina cheat: no popup over the film");
  await p.keyboard.press("Escape");
  await p.waitForFunction(() => window.__core.g.scene.name !== "mina", null, { timeout: 5000 });
  await p.waitForTimeout(200);
  check(await p.evaluate(() => window.__core.g.toast && window.__core.g.toast.text) === "achievement unlocked\ndedication", "after the film: dedication");
  await p.evaluate(() => { window.__core.setScene("attract"); window.__core.g.toast = null; });
  // the same far-reaching game twice, on the large pack with Blindfold: Blackout. Everything earned in it waits for the
  // game to end (the author: no popups mid-game). Past board 2 (without a scratch 1, elephantine memory), the martini
  // (peer pressure), a life lost, past board 21 (pac-man fever; no without a scratch 2/3 after the life lost). With 0
  // ghosts only walk in the park counts (the rest need at least 4 ghosts); with 4 the rest do (dedication was earned
  // already, from the cheat)
  const farGame = async (ghosts, expected) => {
    const tag = ghosts + " ghosts: ";
    await p.evaluate((n) => { const c = window.__core; Object.assign(c.g.config, { ghostCount: n, mazepack: "large", afterDark: 5 }); const m = c.attractMenu; m.selectedItem = m.findIndex((i) => i.text === "Play") + 1; }, ghosts);
    await p.keyboard.press("Enter");
    await p.waitForFunction(() => window.__core.g.scene.name === "game", null, { timeout: 15000 });
    await p.waitForTimeout(300);
    check(await p.evaluate(() => !window.__core.g.toast), tag + "nothing on screen as it starts");
    // past board 2 with every life (on a large maze, Blackout): without a scratch, elephantine memory; then a life lost:
    // no "2" past board 5
    await p.waitForFunction(() => window.__core.g.mode === "normal", null, { timeout: 15000 });
    check(await p.evaluate(() => { const m = window.__core.getCurrentMaze(); return m.w > 28 || m.h > 31; }), tag + "(playing a large maze: " + await p.evaluate(() => window.__core.g.currentMaze) + ")");
    await p.evaluate(() => { const g = window.__core.g; g.toast = null; g.levelNumber = 3; });
    await p.waitForTimeout(200);
    check(await p.evaluate(() => !window.__core.g.toast), tag + "past board 2: nothing on screen while play goes on");
    await p.evaluate(() => { const c = window.__core, g = c.g; g.level = { ...g.level, fruit: c.fruits.galaxian }; g.fruitScoreTimer = 120; }); // the martini eaten
    await p.waitForTimeout(200);
    await p.evaluate(() => { const g = window.__core.g; g.toast = null; g.lives -= 1; });
    await p.waitForTimeout(100);
    await p.evaluate(() => { window.__core.g.levelNumber = 6; });
    await p.waitForTimeout(200);
    await p.evaluate(() => { window.__core.g.levelNumber = 22; }); // past the ninth key (board 21), from board 1: pac-man fever
    await p.waitForTimeout(200);
    await p.evaluate(() => window.__core.mode.setMode("intermission3"));
    await p.waitForTimeout(300);
    check(await p.evaluate(() => !window.__core.g.toast), tag + "intermission 3: nothing on screen (the game isn't over)");
    await p.keyboard.press("Escape");
    await p.waitForFunction(() => window.__core.g.scene.name === "attract", null, { timeout: 15000 });
    await p.waitForTimeout(200);
    check(await p.evaluate(() => window.__core.g.toast && window.__core.g.toast.text) === expected,
      tag + "leaving the game: " + JSON.stringify(await p.evaluate(() => window.__core.g.toast && window.__core.g.toast.text)));
    await p.evaluate(() => { const c = window.__core.g; for (const k of ["mazepack", "afterDark"]) c.config[k] = c.defaultConfig[k]; });
  };
  await farGame(0, "achievement unlocked\nwalk in the park");
  await p.evaluate(() => { window.__core.g.toast = null; });
  await farGame(4, "achievements unlocked\nwithout a scratch 1\nelephantine memory\npeer pressure\npac-man fever");
  await p.waitForFunction(() => window.__core.g.scene.name === "attract", null, { timeout: 15000 });
  await p.evaluate(() => { const c = window.__core.g; c.config.ghostCount = c.defaultConfig.ghostCount; c.toast = null; });
  await p.waitForTimeout(500);
  check(await p.evaluate(() => fetch("/api/account/achievements", { headers: { authorization: "Bearer " + JSON.parse(localStorage.getItem("booze-elroy-account")).token } }).then((r) => r.json()).then((d) => !!d.achievements.quarter)), "the server has it");

  // a top-10 score goes on the board under the account's name (filled in, then submitted); top of the default-settings board:
  // "billy mitchell"; a maze style of their own: "stylish" (style isn't in the board key, so it's still that board)
  await p.evaluate(() => { window.__core.g.config.mazeColor = 3; });
  await p.evaluate(() => { const m = window.__core.attractMenu; m.selectedItem = m.findIndex((i) => i.text === "Play") + 1; });
  await p.keyboard.press("Enter");
  await p.waitForFunction(() => window.__core.g.scene.name === "game" && window.__core.g.mode === "normal", null, { timeout: 15000 });
  await p.evaluate(() => { const c = window.__core; c.g.score = 31230; c.mode.setMode("gameover"); }); // past clyde and inky
  await submitPrefilled();
  const top = await p.evaluate(() => window.__core.g.scene.board().entries[0]);
  check(top && top.name === "PINBACK" && top.score === 31230, "logged in: the score went on the board as PINBACK");
  check(await p.evaluate(() => (window.__core.g.toast && window.__core.g.toast.text || "").replace(/\nbooze pug$/, "")) === "achievements unlocked\nstylish\ninky\nbilly mitchell", "stylish, inky (31,230), billy mitchell in one popup; no second spent a quarter, clyde or trailblazer"); // (booze pug, the third board, joins them once the server has answered: before or after this look)
  await shot("acc6-billy");
  await p.evaluate(() => { window.__core.g.config.mazeColor = 99; });
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);

  // creating an arena (Options > Create Arena, then a name): "party planner"
  await p.evaluate(() => { window.__core.g.toast = null; window.__core.setScene("options"); });
  await p.evaluate(() => { const m = window.__core.optMenu; m.selectedItem = m.findIndex((i) => i.text === "Create Arena") + 1; });
  await p.keyboard.press("Enter");
  await p.waitForFunction(() => window.__core.g.scene.name === "nameEntry");
  await p.keyboard.type("TEST ARENA");
  await p.evaluate(() => window.__core.g.scene.submit());
  await p.waitForFunction(() => window.__core.g.scene.name === "arena", null, { timeout: 15000 });
  check(await p.evaluate(() => window.__core.g.toast && window.__core.g.toast.text) === "achievement unlocked\nparty planner", "creating an arena: party planner");

  // finishing an arena game: "up for a challenge" (and not "spent a quarter" again)
  await p.waitForFunction(() => window.__core.g.scene.menu.some((i) => i.text === "Play"), null, { timeout: 15000 });
  await p.evaluate(() => { const m = window.__core.g.scene.menu; m.selectedItem = m.findIndex((i) => i.text === "Play") + 1; });
  await p.keyboard.press("Enter");
  await p.waitForFunction(() => window.__core.g.scene.name === "game" && window.__core.g.mode === "normal", null, { timeout: 15000 });
  await p.evaluate(() => { const c = window.__core; c.g.score = 0; c.mode.setMode("gameover"); });
  await p.waitForFunction(() => window.__core.g.scene.name === "arena", null, { timeout: 15000 });
  check(await p.evaluate(() => window.__core.g.toast && window.__core.g.toast.text) === "achievement unlocked\nparty animal", "an arena game: party animal");
  await shot("acc5-arena-unlock");
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);

  // winning an arena: on top when it closes (and the 15-minute grace is over): chicken dinner, noticed at start-up
  const testArena = await p.evaluate(() => fetch("/api/arenas").then((r) => r.json()).then((d) => d.arenas.find((a) => a.name === "TEST ARENA").id));
  await p.evaluate((id) => fetch("/api/arenas/score", { method: "POST", headers: { authorization: "Bearer " + JSON.parse(localStorage.getItem("booze-elroy-account")).token }, body: JSON.stringify({ id, name: "PINBACK", score: 500 }) }), testArena); // PINBACK's own login
  clock += 24.5 * 3600 * 1000;
  await p.goto(dev.url + "/"); await p.waitForTimeout(1500);
  check(await p.evaluate(() => window.__core.g.toast && window.__core.g.toast.text) === "achievement unlocked\nchicken dinner", "won an arena: chicken dinner (at start-up)");
  await p.evaluate(() => { window.__core.g.toast = null; });
  await p.evaluate(() => { window.__core.g.config.crtEffect = false; window.dispatchEvent(new Event("resize")); });
  await p.waitForTimeout(300);

  // clicking the name opens the profile page, which lists it; Log Out from there
  await corner();
  check(await p.evaluate(() => window.__core.g.scene.name) === "profile", "clicking the name opens the profile");
  await p.reload(); await p.waitForTimeout(1500); // a fresh page loads the achievements from the server
  check(await p.evaluate(() => !window.__core.g.toast), "reloading: no chicken dinner again (wins are checked only once the earned list is in)");
  await p.evaluate(() => { window.__core.g.config.crtEffect = false; window.dispatchEvent(new Event("resize")); });
  await p.waitForTimeout(300);
  await corner();
  await p.waitForTimeout(500);
  check(await p.evaluate(() => window.__core.g.scene.achievements().filter((a) => a.earned > 0).length) === 24, "the profile shows the twenty-four earned so far (booze pug: three boards)");
  { // hovering an achievement's name: its description in a popup; off it, gone
    const r = await p.evaluate(() => { const c = document.getElementById("screen").getBoundingClientRect(); return { x: c.left, y: c.top, w: c.width, h: c.height }; });
    await p.mouse.move(r.x + (3 * 8 + 20) / 224 * r.w, r.y + (8 * 8 + 4) / 288 * r.h);
    check(await p.evaluate(() => document.getElementById("tip").classList.contains("on") && document.getElementById("tip").textContent) === "Finish a game.\nAchieved: " + await p.evaluate(() => { const d = new Date(), p2 = (n) => String(n).padStart(2, "0"); return p2(d.getMonth() + 1) + "/" + p2(d.getDate()) + "/" + d.getFullYear(); }), "hovering an achievement shows its description and the date it was earned (MM/DD/YYYY)");
    await shot("acc7-tip");
    // the last pixel row of the first name's row is still the first achievement; the next row is the second
    const tipAt = async (gy) => { await p.mouse.move(r.x + (3 * 8 + 20) / 224 * r.w, r.y + gy / 288 * r.h); return p.evaluate(() => document.getElementById("tip").textContent); };
    const first = await p.evaluate(() => window.__core.g.scene.pageItems()[0]), second = await p.evaluate(() => window.__core.g.scene.pageItems()[1]);
    check((await tipAt(second.y * 8 - 0.5)).startsWith(first.desc) && (await tipAt(second.y * 8 + 0.5)).startsWith(second.desc), "hover boxes switch exactly at the next row");
    await p.mouse.move(r.x + r.w / 2, r.y + 40 / 288 * r.h);
    check(await p.evaluate(() => !document.getElementById("tip").classList.contains("on")), "moving off hides it");
  }
  await shot("acc4-profile");
  { // pages: every achievement on one of them, each in rows 8-29 (earned ones take a second row for the date)
    const pages = await p.evaluate(async () => {
      const sc = window.__core.g.scene, out = [];
      const n = sc.pageLabel() ? Number(sc.pageLabel().match(/\/(\d+)/)[1]) : 1;
      for (let i = 0; i < n; i++) { sc.page = i; out.push(sc.pageItems()); }
      sc.page = 0; return out.map((pg) => pg.map((a) => ({ name: a.name, y: a.y, earned: !!a.earned })));
    });
    const all = pages.flat(), count = await p.evaluate(() => window.BoozeAchievements.LIST.length);
    check(all.length === count && all.every((a) => a.y >= 8 && a.y <= 29), "every achievement fits on a page (" + pages.length + " page(s))");
    if (pages.length > 1) {
      await p.keyboard.press("ArrowRight");
      check(await p.evaluate(() => window.__core.g.scene.page) === 1, "right: the next page");
      await shot("acc4b-profile-page2");
      await clickGame(14 * 8 - 40, 6 * 8 + 4); // "prev"
      check(await p.evaluate(() => window.__core.g.scene.page) === 0, "clicking prev goes back");
    }
  }
  await p.evaluate(() => { const m = window.__core.g.scene.menu; m.selectedItem = m.findIndex((i) => i.text === "Log Out") + 1; });
  await p.keyboard.press("Enter");
  await p.waitForTimeout(200);
  check(await box() === null && await p.evaluate(() => localStorage.getItem("booze-elroy-account")) === null && await p.evaluate(() => window.__core.g.scene.name) === "attract", "Log Out: logged out, back on the title");
  // logged out, an account's name can't go on a board: name entry says so and starts over
  await p.evaluate(() => { const c = window.__core; const m = c.attractMenu; m.selectedItem = m.findIndex((i) => i.text === "Play") + 1; });
  await p.keyboard.press("Enter");
  await p.waitForFunction(() => window.__core.g.scene.name === "game" && window.__core.g.mode === "normal", null, { timeout: 15000 });
  await p.evaluate(() => { const c = window.__core; c.g.score = 50000; c.mode.setMode("gameover"); });
  await p.waitForFunction(() => window.__core.g.scene.name === "nameEntry", null, { timeout: 15000 });
  await p.evaluate(() => { window.__core.g.scene.entry = "PINBACK"; window.__core.g.scene.submit(); });
  await p.waitForFunction(() => { const s = window.__core.g.scene; return s.name === "nameEntry" && !s.sending; }, null, { timeout: 8000 });
  check(await p.evaluate(() => { const s = window.__core.g.scene; return s.message === "that name is taken" && s.entry === ""; }), "logged out: an account's name is refused (\"that name is taken\")");
  await shot("acc5b-name-taken");
  await p.evaluate(() => { window.__core.g.scene.entry = "VISITOR"; window.__core.g.scene.submit(); });
  await p.waitForFunction(() => window.__core.g.scene.name === "leaderboard", null, { timeout: 8000 });
  check(await p.evaluate(() => window.__core.g.scene.board().entries.some((e) => e.name === "VISITOR")), "another name goes on the board");
  await p.evaluate(() => window.__core.setScene("attract"));
  await corner();
  await p.fill("#account input[name=name]", "pinback");
  await p.fill("#account input[name=password]", "nope");
  await p.click("#account button.go");
  await p.waitForFunction(() => /Wrong/.test(document.querySelector("#account .msg").textContent));
  check(true, "a wrong password is refused");
  await p.fill("#account input[name=password]", "secret1");
  await p.keyboard.press("Enter");
  await p.waitForFunction(() => !document.getElementById("account").open);
  await p.waitForTimeout(200);
  check(await box() === "PINBACK", "logged back in (Enter submits)");
  // typing in the dialog never reaches the game (no cheat codes, no menu moves)
  check(await p.evaluate(() => window.__core.g.scene.name) === "attract", "still on the title screen");

  // the pop-out window: the game in a window of its own (no pop-out button there); this tab stands still under a cover,
  // ignores keys, and picks up again when that window closes
  {
    const popP = ctx.waitForEvent("page");
    await p.click("#pop");
    const q = await popP; q.on("pageerror", (e) => errs.push("pop-out: " + e.message));
    await q.waitForFunction(() => window.__core && window.__core.g && window.__core.g.scene && window.__core.g.scene.name === "attract", null, { timeout: 15000 });
    check(await q.evaluate(() => window.name === "booze-elroy-popout" && getComputedStyle(document.getElementById("pop")).display === "none"), "Pop out opens the game in its own window (without the button)");
    await q.mouse.move(60, 30); await q.waitForTimeout(300);
    check(await q.evaluate(() => ["vol", "look", "fs", "esc"].every((id) => getComputedStyle(document.getElementById(id)).display === "none")), "in the pop-out: no controls at all, even with the mouse at the top");
    await p.evaluate(() => window.__core.setScene("attract"));
    const sel = await p.evaluate(() => window.__core.attractMenu.selectedItem);
    await p.keyboard.press("ArrowDown"); await p.waitForTimeout(200);
    check(await p.evaluate((s0) => document.getElementById("popped").classList.contains("on") && window.__core.attractMenu.selectedItem === s0, sel), "this tab: covered, keys ignored");
    await q.close(); await p.waitForTimeout(900);
    check(await p.evaluate(() => !document.getElementById("popped").classList.contains("on")), "closing the pop-out: this tab plays again");
  }
  // favorites (the author, 2026-11-15): Add Favorite asks for a name; the list shows it; Play makes its settings the
  // player's own; Remove takes it off
  {
    // (the score for the HIGH SCORE check below goes up first: the Options page and the list each fetch that board as they show
    // it, and a fetch racing the post cached it empty for a minute, so the check failed whenever the fetch won)
    await p.evaluate(async () => { const c = window.__core, k = window.BoozeScoreKey.keyFor({ ...c.g.config, ghostCount: 6, mazepack: "mspac" });
      await fetch("/api/scores", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ board: k, name: "FAV HIGH", score: 43210 }) }); });
    await p.evaluate(() => { const c = window.__core; c.g.toast = null; Object.assign(c.g.config, { ghostCount: 6, mazepack: "mspac" }); c.setScene("options"); const m = c.optMenu; m.selectedItem = m.findIndex((i) => i.text === "Add Favorite") + 1; });
    await p.keyboard.press("Enter"); await p.waitForTimeout(200);
    check(await p.evaluate(() => document.getElementById("fav").open), "Add Favorite asks for a name");
    await p.fill("#fav input[name=name]", "six of them"); await p.click("#fav button[value=ok]");
    await p.waitForFunction(() => !document.getElementById("fav").open, null, { timeout: 5000 });
    check(await p.evaluate(() => window.__core.g.toast && window.__core.g.toast.text) === "saved to favorites", "saved");
    await p.evaluate(() => { const c = window.__core; Object.assign(c.g.config, { ghostCount: 4, mazepack: "pac" }); c.setScene("attract"); const m = c.attractMenu; m.selectedItem = m.findIndex((i) => i.text === "Favorites") + 1; });
    await p.keyboard.press("Enter");
    await p.waitForFunction(() => window.__core.g.scene.name === "favorites" && window.__core.g.scene.menu.some((i) => i.text === "SIX OF THEM"), null, { timeout: 5000 });
    check(true, "Favorites lists it");
    check(await p.evaluate(() => window.__core.g.scene.decor.some((d) => d.text === "ghosts" && d.o === 0) && window.__core.g.scene.decor.some((d) => d.text === "6" && d.o === 6)), "with its settings under the list (the option's name white, its value yellow)");
    { // HIGH SCORE: the highlighted favorite's board (the author, 2026-11-16)
      await p.evaluate(() => { const c = window.__core; c.setScene("attract"); c.setScene("favorites"); });
      await p.waitForFunction(() => window.__core.g.scene.menu.some((i) => i.text === "SIX OF THEM"), null, { timeout: 5000 });
      await p.evaluate(() => { const m = window.__core.g.scene.menu; m.selectedItem = m.findIndex((i) => i.text === "SIX OF THEM") + 1; });
      check(await p.waitForFunction(() => window.__core.g.highScore === 43210, null, { timeout: 5000 }).then(() => true, () => false), "Favorites: HIGH SCORE is the highlighted favorite's board");
    }
    await p.keyboard.press("Enter"); await p.waitForTimeout(200);
    check(await p.evaluate(() => window.__core.g.scene.name === "favorite" && window.__core.g.scene.menu.map((i) => i.text).join() === "Play,Create Arena,Remove,Back"), "its page: Play, Create Arena, Remove, Back");
    check(await p.evaluate(() => { const c = window.__core.g.config, saved = JSON.parse(localStorage.getItem("booze-elroy-options")); return c.ghostCount === 6 && c.mazepack === "mspac" && saved.ghostCount === 6; }), "picking a favorite makes its settings the player's own at once (saved), no need to play it");
    // Create Arena (it was Share; the author, 2026-11-16): an arena with the favorite's settings, not the current ones
    await p.evaluate(() => { const m = window.__core.g.scene.menu; m.selectedItem = m.findIndex((i) => i.text === "Create Arena") + 1; });
    await p.keyboard.press("Enter"); await p.waitForTimeout(200);
    check(await p.evaluate(() => { const s = window.__core.g.scene; return s.name === "nameEntry" && s.mode === "createArena" && /ghosts 6/.test(s.summary(28).join(" ")); }), "Create Arena: names an arena with the favorite's settings");
    await p.keyboard.press("Escape"); await p.waitForTimeout(200);
    check(await p.evaluate(() => window.__core.g.scene.name === "favorite"), "Esc there goes back to the favorite");
    await p.evaluate(() => { const m = window.__core.g.scene.menu; m.selectedItem = 1; });
    await p.keyboard.press("Enter");
    await p.waitForFunction(() => window.__core.g.scene.name === "game", null, { timeout: 5000 });
    check(await p.evaluate(() => { const c = window.__core.g.config, saved = JSON.parse(localStorage.getItem("booze-elroy-options")); return c.ghostCount === 6 && c.mazepack === "mspac" && saved.ghostCount === 6; }), "Play: its settings become the player's own (saved)");
    await p.keyboard.press("Escape"); await p.waitForTimeout(400);
    // Pinback's Picks (the author, 2026-11-15): PINBACK's favorites, for everyone, from the title's sign; a pick plays
    // at once with its settings borrowed (the player's own come back on the list); "trust me"
    check(await p.evaluate(() => fetch("/api/account/picks").then((r) => r.json()).then((d) => d.picks.some((f) => f.name === "SIX OF THEM"))), "picks: PINBACK's favorites, no login needed");
    await p.evaluate(() => { const c = window.__core.g.config; c.ghostCount = 4; c.mazepack = "pac"; localStorage.setItem("booze-elroy-options", JSON.stringify(c)); window.__core.setScene("attract"); });
    await p.waitForTimeout(300);
    check(await p.evaluate(() => window.__R.creditsLinks().some((L) => L.scene === "picks")), "the title's sign links to the picks");
    await p.evaluate(() => window.__core.setScene("picks"));
    await p.waitForFunction(() => window.__core.g.scene.name === "picks" && window.__core.g.scene.menu.some((i) => i.text === "SIX OF THEM"), null, { timeout: 5000 });
    await p.evaluate(() => { const m = window.__core.g.scene.menu; m.selectedItem = m.findIndex((i) => i.text === "SIX OF THEM") + 1; });
    await p.keyboard.press("Enter");
    await p.waitForFunction(() => window.__core.g.scene.name === "game", null, { timeout: 5000 });
    check(await p.evaluate(() => { const c = window.__core.g.config, saved = JSON.parse(localStorage.getItem("booze-elroy-options")); return c.ghostCount === 6 && c.mazepack === "mspac" && saved.ghostCount === 4; }), "a pick plays at once, its settings borrowed (not saved)");
    await p.waitForTimeout(500);
    check(await p.evaluate(() => fetch("/api/account/achievements", { headers: window.__acc.auth() }).then((r) => r.json()).then((d) => !!d.achievements.trust)), "trust me");
    await p.keyboard.press("Escape"); await p.waitForTimeout(400);
    // (quitting lands on the pick's leaderboard, settings still borrowed; Back from there: the picks, own settings back)
    check(await p.evaluate(() => { const g = window.__core.g; return g.scene.name === "leaderboard" && g.config.ghostCount === 6 && JSON.stringify(g.scene.summaryParts(28)) === JSON.stringify([[["", "pinback's pick"]], [["", "SIX OF THEM", 6]]]); }), "quitting a pick's game lands on its leaderboard (top 10 or not)");
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
    check(await p.evaluate(() => window.__core.g.scene.name === "picks" && window.__core.g.config.ghostCount === 4 && window.__core.g.config.mazepack === "pac"), "Back from it goes to the picks, the player's own settings back");
    check(await p.evaluate(() => { const s = window.__core.g.scene, it = s.menu[s.menu.selectedItem - 1]; return it && it.text === "SIX OF THEM"; }), "with the pick just played highlighted (Enter plays it again)");
    // a leaderboard of a pick's settings shows the pick's name, not the settings (Classic Pac-Man stays "classic Pac-Man")
    await p.evaluate(() => { const c = window.__core; c.setScene("leaderboard"); c.g.scene.key = c.g.scene.menu ? window.BoozeScoreKey.keyFor({ ...c.g.defaultConfig, ghostCount: 6, mazepack: "mspac" }) : null; });
    await p.waitForTimeout(800);
    check(await p.evaluate(() => JSON.stringify(window.__core.g.scene.summaryParts(28))) === JSON.stringify([[["", "pinback's pick"]], [["", "SIX OF THEM", 6]]]), "a pick's leaderboard: \"pinback's pick\" and its name");
    await p.evaluate(() => { const c = window.__core; c.g.scene.key = window.BoozeScoreKey.keyFor(c.g.defaultConfig); });
    check(await p.evaluate(() => JSON.stringify(window.__core.g.scene.summaryParts(28))) === JSON.stringify([[["", "classic Pac-Man"]]]), "the Classic board stays \"classic Pac-Man\"");
    // and an arena with a pick's settings, the same (the author, 2026-11-20)
    await p.evaluate(() => { const c = window.__core; c.setScene("arena", { arena: { id: "abcdefghij", name: "PICK ARENA", board: window.BoozeScoreKey.keyFor({ ...c.g.defaultConfig, ghostCount: 6, mazepack: "mspac" }), createdAt: Date.now(), endsAt: Date.now() + 3600000, leader: null } }); });
    await p.waitForTimeout(500);
    check(await p.evaluate(() => window.__core.g.scene.name === "arena" && JSON.stringify(window.__core.g.scene.summaryParts(28)) === JSON.stringify([[["", "pinback's pick"]], [["", "SIX OF THEM", 6]]])), "an arena of a pick's settings: \"pinback's pick\" and its name");
    await p.evaluate(() => window.__core.setScene("attract"));
    await p.evaluate(() => { const c = window.__core; c.setScene("favorites"); });
    await p.waitForFunction(() => window.__core.g.scene.menu.some((i) => i.text === "SIX OF THEM"), null, { timeout: 5000 });
    await p.evaluate(() => { const c = window.__core; c.setScene("favorite", { fav: c.g.scene.menu.find((i) => i.fav).fav }); const m = c.g.scene.menu; m.selectedItem = m.findIndex((i) => i.text === "Remove") + 1; });
    await p.keyboard.press("Enter"); await p.waitForTimeout(500);
    check(await p.evaluate(() => window.__core.g.scene.name === "favorites" && !window.__core.g.scene.menu.some((i) => i.text === "SIX OF THEM")), "Remove takes it off the list");
    await p.evaluate(() => { const c = window.__core.g.config; c.ghostCount = 4; c.mazepack = "pac"; localStorage.setItem("booze-elroy-options", JSON.stringify(c)); window.__core.setScene("attract"); });
  }
  // logged in, after a score put up under another name, that name is filled in next time (a player's request, 2026-11-16)
  {
    const enter = () => p.evaluate(() => { window.__core.setScene("nameEntry", { mode: "score", score: 50, place: 1 }); return window.__core.g.scene.entry; });
    check(await enter() === "PINBACK", "logged in, before any other name: the login name");
    await p.evaluate(() => { const s = window.__core.g.scene; s.entry = "FUNNY GUY"; s.submit(); });
    await p.waitForFunction(() => window.__core.g.scene.name === "leaderboard", null, { timeout: 15000 });
    check(await enter() === "FUNNY GUY", "logged in, after a score under another name: that name next time");
    await p.evaluate(() => { const s = window.__core.g.scene; s.entry = "PINBACK"; s.submit(); });
    await p.waitForFunction(() => window.__core.g.scene.name === "leaderboard", null, { timeout: 15000 });
    check(await enter() === "PINBACK", "and back to the login name once it's used again");
    await p.evaluate(() => window.__core.setScene("attract"));
  }
  // a token the server doesn't know logs out at start-up
  await p.evaluate(() => localStorage.setItem("booze-elroy-account", JSON.stringify({ name: "GHOST", token: "x".repeat(32) })));
  await p.reload(); await p.waitForTimeout(1500);
  check(await box() === null, "an unknown saved login is dropped");
  // the author's activity page: the password after #, else it asks
  await p.goto(dev.url + "/activity.html#nope"); await p.waitForTimeout(500);
  check(await p.evaluate(() => !document.getElementById("ask").hidden && /Wrong/.test(document.getElementById("askMsg").textContent)), "activity page: a wrong password just asks again");
  await p.goto(dev.url + "/activity.html#dev"); await p.reload(); await p.waitForTimeout(800);
  check(await p.evaluate(() => { const t = ["log", "accts", "stats"].map((id) => document.getElementById(id).textContent).join(" "); return !/PINBACK/.test(t) && document.getElementById("log").rows.length > 0; }), "activity page: the author's own account (PINBACK) is left out");
  await p.goto(dev.url + "/activity.html?all#dev"); await p.reload(); await p.waitForTimeout(800); // ?all shows it
  const log = await p.evaluate(() => document.getElementById("log").textContent);
  check(/PINBACK\s*created an account/.test(log) && /earned SPENT A QUARTER/.test(log) && /logged in/.test(log) && /played blindfold Haunted {2}sonar Terror {2}speed Jetpack \(first game today\)/.test(log) && /played in the arena TEST ARENA: classic Pac-Man/.test(log) && /placed #1 with 31,230 on classic Pac-Man/.test(log), "activity page: signups, logins, scores, achievements (by name) and games");
  await shot("acc9-activity");
  // a logged-out player's game (the author, 2026-11-20): logged as "anonymous", and "Hide anonymous" hides those
  await p.evaluate(() => fetch("/api/account/anonplayed", { method: "POST", body: JSON.stringify({ settings: "ghosts 7", arena: "" }) }));
  await p.click("#reload"); await p.waitForTimeout(600);
  check(/anonymous\s*played ghosts 7 \(not logged in\)/.test(await p.evaluate(() => document.getElementById("log").textContent)), "activity page: a logged-out player's game, as \"anonymous\"");
  await p.click("#anon");
  check(await p.evaluate(() => !/not logged in/.test(document.getElementById("log").textContent) && document.getElementById("anon").textContent === "Show anonymous"), "activity page: \"Hide anonymous\" hides logged-out players");
  await p.click("#anon");
  check(/played ghosts 7/.test(await p.evaluate(() => document.getElementById("log").textContent)), "activity page: and \"Show anonymous\" brings them back");
  // OG ELROY's games and scores (the original game, "ogelroy"): a log of their own, behind a button (the regular log to start)
  await p.evaluate(() => fetch("/api/account/anonplayed", { method: "POST", body: JSON.stringify({ settings: "OG  classic Pac-Man", arena: "" }) }));
  await p.click("#reload"); await p.waitForTimeout(600);
  check(await p.evaluate(() => !/played OG/.test(document.getElementById("log").textContent) && /ghosts 7/.test(document.getElementById("log").textContent) && document.getElementById("neat").textContent === "Show OG"), "activity page: OG games stay out of the regular log");
  await p.click("#neat");
  check(await p.evaluate(() => /played OG {2}classic Pac-Man/.test(document.getElementById("log").textContent) && !/ghosts 7/.test(document.getElementById("log").textContent) && document.getElementById("logHead").textContent === "OG ACTIVITY"), "activity page: \"Show OG\" shows only OG's log");
  await p.click("#neat");
  check(await p.evaluate(() => !/played OG/.test(document.getElementById("log").textContent)), "activity page: and \"Show normal\" goes back");
  // auto-refresh: a new signup shows up (lit), and the "updated" line says it's live
  await p.evaluate(() => fetch("/api/account/signup", { method: "POST", body: JSON.stringify({ name: "night owl", password: "hoot" }) }));
  await p.evaluate(() => window.__refresh());
  await p.waitForTimeout(500);
  check(await p.evaluate(() => { const tr = document.querySelector("tr.new"); return !!tr && /NIGHT OWL\s*created an account/.test(tr.textContent) && /updated/.test(document.getElementById("live").textContent); }), "activity page: auto-refresh brings in new activity, lit up");
  // the last 24 hours to start (the author, 2026-11-15), older entries a button away
  {
    const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
    await p.route("**/api/account/activity", (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify({ accounts: ["NEWBIE", "OLDIE"], events: [
      { at: ago(1), type: "login", name: "NEWBIE", detail: "" }, { at: ago(30), type: "login", name: "YESTERDAY", detail: "" }, { at: ago(80), type: "login", name: "OLDIE", detail: "" }] }) }));
    await p.reload(); await p.waitForTimeout(800);
    const logText = () => p.evaluate(() => document.getElementById("log").textContent);
    let t = await logText();
    check(/NEWBIE/.test(t) && !/YESTERDAY|OLDIE/.test(t) && await p.evaluate(() => !document.getElementById("more").hidden && /2 earlier entries/.test(document.getElementById("moreNote").textContent)), "activity page: the last 24 hours, older a button away");
    await p.click("#earlier"); t = await logText();
    check(/YESTERDAY/.test(t) && !/OLDIE/.test(t), "activity page: 24 hours earlier");
    await p.click("#all"); t = await logText();
    check(/OLDIE/.test(t) && await p.evaluate(() => document.getElementById("more").hidden), "activity page: show everything");
    await p.click("#all").catch(() => {});
    await p.reload(); await p.waitForTimeout(800);
    await p.click("#accts button[data-n=OLDIE]");
    check(/OLDIE/.test(await logText()), "activity page: one player's entries all show, however old");
    await p.unroute("**/api/account/activity");
  }
  // PINBACK hidden to start, a button shows it; a player picked: their achievements, x/y and the earned ones (2026-11-16)
  {
    const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
    await p.route("**/api/account/activity", (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify({ accounts: ["PINBACK", "RJ"],
      events: [{ at: ago(1), type: "login", name: "PINBACK", detail: "" }, { at: ago(2), type: "login", name: "RJ", detail: "" }],
      achievements: { RJ: { quarter: Date.now() - 864e5, dinner: Date.now() } } }) }));
    await p.goto(dev.url + "/activity.html#dev"); await p.reload(); await p.waitForTimeout(800);
    const txt = () => p.evaluate(() => ["log", "accts"].map((id) => document.getElementById(id).textContent).join(" "));
    check(!/PINBACK/.test(await txt()) && await p.evaluate(() => document.getElementById("pinback").textContent === "Show PINBACK"), "activity page: PINBACK hidden to start");
    await p.click("#pinback"); await p.waitForTimeout(500);
    check(/PINBACK/.test(await txt()) && await p.evaluate(() => document.getElementById("pinback").textContent === "Hide PINBACK"), "activity page: the button shows PINBACK");
    await p.click("#pinback"); await p.waitForTimeout(500);
    check(!/PINBACK/.test(await txt()), "activity page: and hides it again");
    check(await p.evaluate(() => document.getElementById("achBox").hidden), "activity page: no achievements box until a player is picked");
    await p.click("#accts button[data-n=RJ]");
    check(await p.evaluate(() => { const h = document.getElementById("achHead").textContent, l = document.getElementById("achList").textContent;
      return !document.getElementById("achBox").hidden && /^RJ'S ACHIEVEMENTS 2\/\d+$/.test(h) && /SPENT A QUARTER/.test(l) && /CHICKEN DINNER/.test(l) && l.indexOf("SPENT A QUARTER") < l.indexOf("CHICKEN DINNER"); }), "activity page: a player's achievements, earned / all, the earned ones listed");
    await p.unroute("**/api/account/activity");
  }
  check(errs.length === 0, "no page errors" + (errs.length ? ": " + errs.join("; ") : ""));
} finally {
  await b.close(); await dev.stop(); rmSync(blobsDir, { recursive: true, force: true });
}
if (failed) console.log("account e2e: FAILED");
