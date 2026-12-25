// End-to-end: the built page + dev server (real API code, local Blobs store), driven by Playwright.
//   node tests/leaderboard.e2e.mjs        (SHOTS=dir to save screenshots)
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { startDev } from "../tools/dev-server.mjs";

const blobsDir = mkdtempSync(join(tmpdir(), "booze-e2e-"));
const dev = await startDev({ port: 0, blobsDir, password: "pw", quiet: true });
const DEFAULT = "pac.0.f.f.f.3.1.f.0.4.t.f.f";
const api = (path, body) => fetch(dev.url + "/api/scores" + path, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}).then((r) => r.json());
let failed = false;
const check = (ok, msg) => { console.log((ok ? "PASS " : "FAIL ") + msg); if (!ok) { failed = true; process.exitCode = 1; } };

const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  await api("", { board: DEFAULT, name: "pinback", score: 5000 });
  const p = await b.newPage({ viewport: { width: 672, height: 864 } });
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  const shot = async (n) => { if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, n + ".png") }); };
  const ev = (f, a) => p.evaluate(f, a);
  const g = (expr) => p.evaluate(`(() => { const g = window.__core.g; return ${expr}; })()`);
  const until = async (expr, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await g(expr)) return true; await p.waitForTimeout(100); } return false; };

  await p.goto(dev.url + "/"); await p.waitForTimeout(1500);
  check(await until("g.highScore === 5000 && g.highScoreName === 'PINBACK'"), "title header shows the online leader for the default settings");
  await shot("1-title");
  // a new leader set elsewhere: an idle title screen picks it up once its copy is a minute old (clock faked forward)
  await api("", { board: DEFAULT, name: "newcomer", score: 6000 });
  await p.waitForTimeout(500);
  check(await g("g.highScoreName === 'PINBACK'"), "(the title's copy is still the old one for now)");
  await ev(() => { const real = performance.now.bind(performance); window.__realNow = real; performance.now = () => real() + 61000; });
  check(await until("g.highScore === 6000 && g.highScoreName === 'NEWCOMER'"), "a minute on, the title refetches: the new leader shows without a reload");
  await ev(() => { performance.now = window.__realNow; });
  // put the board back as the rest of this test expects it (only PINBACK 5000)
  await api("/reset", { password: "pw", board: DEFAULT });
  await api("", { board: DEFAULT, name: "pinback", score: 5000 });
  await ev(() => { const real = performance.now.bind(performance); performance.now = () => real() + 122000; });
  check(await until("g.highScore === 5000 && g.highScoreName === 'PINBACK'"), "(board restored)");
  await ev(() => { performance.now = window.__realNow; });
  check(await ev(() => window.__core.attractMenu.map((i) => i.text).join(",")) === "Play,Arenas,Favorites,Options,Leaderboards", "main menu: Play, Arenas, Favorites, Options, Leaderboards");
  // Play drops a coin (it lost the sound when "Play" became "Play 1P", the author noticed, 2026-11-17; "Play" again since 2026-12-02)
  await ev(() => { const c = window.__core, snd = c.g.sounds.coindrop, play = snd.play.bind(snd); window.__coins = 0; snd.play = () => { window.__coins += 1; window.__coinScene = c.g.scene.name; return play(); };
    c.attractMenu.selectedItem = c.attractMenu.findIndex((i) => i.text === "Play") + 1; });
  await p.keyboard.press("Enter"); await p.waitForTimeout(150);
  check(await ev(() => window.__coins) >= 1, "Play plays the coin drop");
  // and Play on a leaderboard page too, still sounding once the game has started (the switch silences every sound)
  await until("g.scene.name === 'game'", 5000); await p.keyboard.press("Escape"); await until("g.scene.name === 'attract'");
  await ev(() => { window.__coins = 0; window.__core.setScene("leaderboard"); }); await p.waitForTimeout(300);
  await p.keyboard.press("Enter"); await p.waitForTimeout(250);
  check(await ev(() => window.__coins >= 1 && window.__coinScene === "game"), "a leaderboard's Play: the coin drop, played once the game has started (so the switch doesn't cut it off)");
  await until("g.scene.name === 'game'", 5000); await p.keyboard.press("Escape"); await until("g.scene.name === 'attract'");
  // the attract demo: Enter starts a real game (the author, 2026-11-15), like Play; the demo's mute is undone
  await ev(() => { const c = window.__core; c.g.attract = true; c.g.originalVolume = c.g.config.volume; c.g.config.volume = 0; c.setScene("game"); });
  await p.waitForTimeout(300);
  check(await g("g.scene.name === 'game' && g.attract"), "the demo is playing");
  await p.keyboard.press("Enter");
  check(await until("g.scene.name === 'game' && !g.attract && g.config.volume > 0", 6000), "Enter in the demo starts a real game (sound back)");
  await p.keyboard.press("Escape");
  check(await until("g.scene.name === 'attract'"), "and Esc leaves it for the title");
  // C cycles clean (default since 2026-12-05) -> CRT -> ratty old TV -> vector -> discarded (not on the Options page), saved at once
  check(await g("g.config.crtEffect === false"), "the clean look by default");
  await p.keyboard.press("c");
  check(await ev(() => window.__core.g.config.crtEffect === true && JSON.parse(localStorage.getItem("booze-elroy-options")).crtEffect === true), "C turns the CRT on, and that's saved");
  await p.keyboard.press("c");
  check(await ev(() => window.__core.g.config.crtEffect === "tv" && JSON.parse(localStorage.getItem("booze-elroy-options")).crtEffect === "tv"), "C again: the ratty old TV");
  await p.keyboard.press("c");
  check(await ev(() => window.__core.g.config.crtEffect === "vector" && JSON.parse(localStorage.getItem("booze-elroy-options")).crtEffect === "vector" && document.getElementById("look").title.startsWith("Visuals: vector")), "C again: the vector monitor");
  await p.keyboard.press("c");
  check(await ev(() => window.__core.g.config.crtEffect === "discarded" && document.getElementById("look").title.startsWith("Visuals: discarded")), "C again: the discarded CRT in a ruin");
  await p.keyboard.press("c");
  check(await ev(() => window.__core.g.config.crtEffect === false && JSON.parse(localStorage.getItem("booze-elroy-options")).crtEffect === false), "and once more: back to clean");
  check(await ev(() => !window.__core.optMenu.some((i) => i.key === "crtEffect" || i.key === "volume")), "no CRT or volume rows on the Options page");
  await p.click("#look");
  check(await ev(() => window.__core.g.config.crtEffect === true && document.getElementById("look").title.startsWith("Visuals: CRT")), "the TV button changes the look too (for phones)");
  await p.click("#look"); await p.click("#look"); await p.click("#look"); await p.click("#look");
  check(await ev(() => window.__core.g.config.crtEffect === false && JSON.parse(localStorage.getItem("booze-elroy-options")).crtEffect === false), "round the five looks and back to clean, saved");
  await p.keyboard.press("c"); // (the rest of this test was written in the CRT look, the default until 2026-12-05)
  check(await g("g.config.volume === 8"), "the game plays at a fixed volume (8)");
  // the mute button (next to fullscreen): mutes the page, remembered; M does it too, but only during gameplay
  check(await ev(() => !document.getElementById("mute").classList.contains("muted") && document.getElementById("volume").value === "60"), "not muted to begin with, volume 60");
  await p.click("#mute");
  check(await ev(() => document.getElementById("mute").classList.contains("muted") && localStorage.getItem("booze-elroy-muted") === "1"), "the mute button mutes, and that's remembered");
  await p.keyboard.press("m");
  check(await ev(() => document.getElementById("mute").classList.contains("muted")), "M on a menu does nothing (it's a letter in cheat codes)");
  await p.click("#mute");
  check(await ev(() => !document.getElementById("mute").classList.contains("muted") && localStorage.getItem("booze-elroy-muted") === "0"), "clicking again unmutes");
  // the volume slider drops down below the speaker on hover; remembered; moving it unmutes
  await p.mouse.move(600, 400);
  check(await ev(() => getComputedStyle(document.getElementById("volPanel")).display === "none"), "the volume slider is hidden at first");
  await p.hover("#mute");
  check(await ev(() => getComputedStyle(document.getElementById("volPanel")).display !== "none"), "hovering the speaker shows the volume slider");
  await p.click("#mute");
  const setVol = (v) => ev((v) => { const s = document.getElementById("volume"); s.value = String(v); s.dispatchEvent(new Event("input")); }, v);
  await setVol(30);
  check(await ev(() => localStorage.getItem("booze-elroy-volume") === "30" && localStorage.getItem("booze-elroy-muted") === "0" && !document.getElementById("mute").classList.contains("muted")), "the slider sets the volume (remembered) and unmutes");
  await setVol(0);
  check(await ev(() => document.getElementById("mute").classList.contains("muted")), "volume 0 shows as muted");
  await p.click("#mute");
  check(await ev(() => localStorage.getItem("booze-elroy-volume") === "50" && !document.getElementById("mute").classList.contains("muted")), "unmuting from volume 0 comes back at 50");
  await setVol(100);
  await p.mouse.move(600, 400);
  // Options tips: hover text (the canvas's title) on the option row under the mouse; none on the buttons or other pages
  await ev(() => { window.__core.g.config.crtEffect = false; window.__core.setScene("options"); });
  await p.waitForTimeout(300);
  const rowPoint = (pick) => ev((pick) => {
    const c = document.getElementById("screen"), rc = c.getBoundingClientRect(), m = window.__core.optMenu;
    const it = m.find((i) => pick === "radar" ? i.key === "radar" : i.text === "Back");
    return { x: rc.left + 100 * rc.width / 224, y: rc.top + (it.y * 8 + 4) * rc.height / 288 };
  }, pick);
  let pt = await rowPoint("radar"); await p.mouse.move(pt.x, pt.y); await p.waitForTimeout(150);
  check(await ev(() => /Limited ghost visibility/.test(document.getElementById("screen").title)), "hovering an option gives its hover text");
  pt = await rowPoint("back"); await p.mouse.move(pt.x, pt.y); await p.waitForTimeout(150);
  check(await ev(() => document.getElementById("screen").title === ""), "none on the buttons");
  await p.keyboard.press("Escape"); await until("g.scene.name === 'attract'");
  await ev(() => { window.__core.g.config.crtEffect = true; });
  // cheat "xyzzy": a small frame-rate readout, off by default
  check(await ev(() => !document.getElementById("fps").classList.contains("on")), "fps readout is off by default");
  await p.keyboard.type("xyzzy"); await p.waitForTimeout(1300);
  check(await ev(() => { const e = document.getElementById("fps"); return e.classList.contains("on") && / fps$/.test(e.textContent) && window.__core.g.scene.name === "attract"; }), "typing xyzzy shows it (" + await ev(() => document.getElementById("fps").textContent) + "), still on the title");
  // test mode: every character's tile in the readout, and M in a game is only the page's mute (the core's own stays off)
  await ev(() => { const c = window.__core; c.g.autoplay = false; c.g.attract = false; c.setScene("game"); });
  check(await until("g.mode === 'normal'", 3000) && await ev(() => /pac +\d+, *\d+/.test(document.getElementById("fps").textContent) && /blinky +\d+, *\d+/.test(document.getElementById("fps").textContent)), "test mode shows the characters' tiles");
  check(await ev(() => window.__core.projectGhost(window.__core.g.chars.blinky).path.length > 1), "and Blinky's projected path");
  // the training readout (the author, 2026-11-16): the scatter / chase clock, the pen, Elroy, speeds; and the no-up tiles
  check(await ev(() => { const t = document.getElementById("fps").textContent; return /mode +SCATTER, chase in \d+\.\ds/.test(t) && /pen +\w+ out in \d+ dots?/.test(t) && /elroy +in \d+ dots/.test(t) && /pac +\d+, *\d+ +\d+%/.test(t); }), "test mode: the scatter / chase clock, the pen, Elroy and speeds");
  await ev(() => { const e = window.__core.g.powers[0]; e.action(e.x, e.y); });
  check(await until("true", 300) && await ev(() => /blue +\d+\.\ds, flashing in \d+\.\ds/.test(document.getElementById("fps").textContent)), "test mode: the blue time and when they flash");
  await p.keyboard.press("m");
  check(await ev(() => document.getElementById("mute").classList.contains("muted") && !window.__core.g.muted && window.__core.g.config.volume === 8), "M mutes the page (the button shows it), not the game's own volume");
  await p.keyboard.press("m");
  check(await ev(() => !document.getElementById("mute").classList.contains("muted")), "and M again unmutes");
  // and its games stay off the leaderboards (a score that would place: no name entry, a toast)
  await ev(() => { const c = window.__core; c.g.score = 999990; c.mode.setMode("gameover"); });
  check(await until("g.scene.name === 'attract'", 8000) && await g("!g.toast"), "test mode: a game over posts nothing, silently (no name entry, no toast)");
  await p.keyboard.press("Escape"); await until("g.scene.name === 'attract'");
  // Blindfold: Lantern (the author, 2026-11-16): dark but for a circle of light round Pac-Man
  {
    await ev(() => { const c = window.__core; c.g.config.afterDark = 6; c.g.autoplay = false; c.g.attract = false; c.setScene("game"); });
    await until("g.mode === 'ready'", 5000); await p.waitForTimeout(100);
    const wall = () => ev(() => { const d = window.__R.screen.getContext("2d").getImageData(0, 0, 224, 60).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k + 2] > 150 && d[k] < 100) n++; return n; }); // blue wall pixels up top
    check(await wall() > 50, "Lantern: the whole maze shows at READY");
    await until("g.mode === 'normal'", 5000); await p.waitForTimeout(900); // (then the dark comes down in 0.6 s)
    check(await wall() < 10, "and goes dark once play starts");
    const lit = (fx, fy) => ev(([fx, fy]) => { const d = window.__R.screen.getContext("2d").getImageData(fx, fy, 1, 1).data; return d[0] + d[1] + d[2]; }, [fx, fy]);
    // (where he is and how bright it is there read in one go, the brightest of a few pixels: read apart, he'd moved on, or his mouth was open there)
    const pacLit = await ev(() => { const pc = window.__core.g.chars.pac, d = window.__R.screen.getContext("2d").getImageData(Math.round(pc.x) - 6, Math.round(pc.y + 24) - 6, 12, 12).data; let m = 0; for (let k = 0; k < d.length; k += 4) m = Math.max(m, d[k] + d[k + 1] + d[k + 2]); return m; });
    check(pacLit > 200 && await lit(112, 40) < 60, "Lantern: Pac-Man lit, the far end of the maze dark");
    check(await ev(() => window.__core.optMenu.find((i) => i.key === "afterDark").options.some((o) => o.text === "Lantern")), "Lantern is a Blindfold choice");
    await ev(() => { window.__core.g.config.afterDark = false; });
    await p.keyboard.press("Escape"); await until("g.scene.name === 'attract'");
  }
  // test mode also skips the opening jingle: straight from the blank pregame to READY
  await ev(() => { const c = window.__core; c.g.autoplay = false; c.g.attract = false; c.setScene("game"); });
  check(await until("g.mode === 'ready'", 3000) && await g("!g.sounds.opening.isPlaying()"), "test mode: a game skips the opening jingle");
  await p.keyboard.press("Escape"); await until("g.scene.name === 'attract'");
  await p.keyboard.type("xyzzy"); await p.waitForTimeout(400);
  check(await ev(() => !document.getElementById("fps").classList.contains("on") && localStorage.getItem("booze-elroy-fps") === "0"), "typing it again hides it");
  // darkstar (the author's rave): it's maze style 27, picked on purpose (Random never picks it); the old cheat does nothing
  await p.keyboard.type("darkstar"); await p.waitForTimeout(300);
  check(await ev(() => !window.__rave.on()), "typing darkstar does nothing now");
  await ev(() => { window.__core.g.config.mazeColor = 100; }); await p.waitForTimeout(400);
  check(await ev(() => window.__rave.on()), "maze style 27 starts the rave");
  { const b0 = await ev(() => window.__rave.beat()); await p.waitForTimeout(700); const b1 = await ev(() => window.__rave.beat());
    check(b1 > b0, "its beat clock runs (" + b0.toFixed(2) + " -> " + b1.toFixed(2) + ")"); }
  // in a real game it plays only while Pac-Man is alive and playing: not over the jingle / READY, not while he dies
  await ev(() => { const c = window.__core; c.g.config.proMode = false; c.g.autoplay = false; c.g.attract = false; c.setScene("game"); });
  check(await until("g.mode === 'playerUp' || g.mode === 'ready'", 3000) && await ev(() => window.__rave.ducked), "the music is quiet over the opening jingle / READY");
  check(await until("g.mode === 'normal'", 12000) && await p.waitForTimeout(150).then(() => ev(() => !window.__rave.ducked && window.__rave.beat() < 1)), "and plays once play starts, from the top (" + await ev(() => window.__rave.beat().toFixed(2)) + " beats in)");
  await ev(() => window.__core.mode.setMode("levelAnimation")); await p.waitForTimeout(150);
  check(await ev(() => window.__rave.ducked), "and goes quiet for the board-complete animation");
  await ev(() => window.__core.mode.setMode("normal")); await p.waitForTimeout(150);
  await ev(() => window.__core.mode.setMode("dying")); await p.waitForTimeout(150);
  check(await ev(() => window.__rave.ducked), "and goes quiet when Pac-Man dies");
  await p.keyboard.press("Escape"); await until("g.scene.name === 'attract'"); await p.waitForTimeout(150);
  check(await ev(() => !window.__rave.ducked), "back on the title it plays again");
  await ev(() => { window.__core.g.config.mazeColor = 99; }); await p.waitForTimeout(400);
  check(await ev(() => !window.__rave.on()), "another maze style stops it");
  check(await ev(() => window.__core.optMenu.filter((i) => i.text).map((i) => i.text).join(",")) === "Reset Classic Pac-Man,Add Favorite,Create Arena,Back", "Options: Reset Classic Pac-Man, Add Favorite (where Share Config was), Create Arena, Back (Credits moved to the title)");
  await ev(() => { const c = window.__core; c.setScene("options"); c.g.config.ghostCount = 2; c.optMenu.selectedItem = c.optMenu.findIndex((i) => i.text === "Create Arena") + 1; });
  await p.keyboard.press("Enter"); await p.waitForTimeout(100);
  check(await g("g.scene.name === 'options' && g.toast && g.toast.text === 'log in to create an arena'"), "logged out: Options > Create Arena says to log in");
  check(await ev(() => window.__acc.signup("options maker", "pass").then((r) => r.ok)), "signs up");
  await ev(() => { window.__core.g.toast = null; });
  await p.keyboard.press("Enter");
  check(await g("g.scene.name === 'nameEntry' && g.scene.mode === 'createArena' && g.scene.summary(26).join() === 'ghosts 2'"), "Options > Create Arena names an arena with the current settings");
  await p.keyboard.press("Escape");
  check(await g("g.scene.name === 'options'"), "Esc there goes back to Options");
  await ev(() => window.__acc.logout());
  await ev(() => { window.__core.g.config.ghostCount = 4; });
  await ev(() => window.__core.setScene("attract"));
  await p.waitForTimeout(300);
  await p.mouse.click(336, 822); // "credits", bottom row (3x scale, inside the bezel)
  check(await g("g.scene.name === 'credits'"), "clicking CREDITS on the title opens the credits");
  await p.keyboard.press("Escape");
  check(await g("g.scene.name === 'attract'"), "and Esc goes back to the title");

  for (let i = 0; i < 4; i++) await p.keyboard.press("ArrowDown"); // (Play, Arena, Favorites, Options, Leaderboards)
  await p.keyboard.press("Enter");
  check(await until("g.scene.name === 'leaderboard' && g.scene.board().entries.length === 1"), "leaderboard page lists the board");
  check(await ev(() => window.__core.g.scene.menu.map((i) => i.text).join(",")) === "Play,Add Favorite,Back", "leaderboard page has Play, Add Favorite and Back (sharing is on a favorite's page)");
  await p.keyboard.press("ArrowDown"); await p.keyboard.press("Enter"); await p.waitForTimeout(200);
  check(await g("g.scene.name === 'leaderboard' && g.toast && g.toast.text === 'log in to save favorites'"), "Add Favorite, logged out, says to log in");
  await p.keyboard.press("ArrowDown");
  check(await ev(() => { const m = window.__core.g.scene.menu; return m[m.selectedItem - 1].text; }) === "Back", "down moves to Back");
  await ev(() => { window.__w = []; for (const n of ["wakka1", "wakka2"]) { const snd = window.__core.g.sounds[n], play = snd.play.bind(snd); snd.play = () => { window.__w.push(n); play(); }; } });
  await p.keyboard.press("ArrowUp"); await p.keyboard.press("ArrowDown");
  check(await ev(() => window.__w.length === 2 && window.__w[0] !== window.__w[1]), "menu moves alternate the two wakkas: " + await ev(() => window.__w.join()));
  await p.waitForTimeout(300); await shot("2-leaderboard");
  // other boards with scores: left / right flip through them (current settings first), Share Config shares the one on show
  await api("", { board: "mspac.0.f.f.f.3.1.f.0.4.t.f.f", name: "beefart", score: 900 });
  await ev(() => window.__core.setScene("leaderboard"));
  check(await until("g.scene.subtitle() === 'prev    1/2     next'"), "Leaderboards: board 1 of 2 (current settings first)");
  await p.keyboard.press("ArrowRight");
  check(await until("g.scene.key === 'mspac.0.f.f.f.3.1.f.0.4.t.f.f' && g.scene.board().entries[0]?.name === 'BEEFART' && g.highScoreName === 'BEEFART'"), "right flips to the other board (header follows)");
  check(await g("g.scene.summary(26).join(' ')") === "maze mspac-4", "its settings are summarised");
  await shot("2b-leaderboard-other");
  await p.keyboard.press("ArrowRight");
  check(await g("g.scene.key === 'pac.0.f.f.f.3.1.f.0.4.t.f.f'"), "and wraps round");
  await p.mouse.click(4 * 24 + 30, 4 * 24 + 12); // "prev" (3x scale)
  check(await g("g.scene.key === 'mspac.0.f.f.f.3.1.f.0.4.t.f.f'"), "clicking prev flips too");
  check(await g("g.config.mazepack === 'pac'"), "flipping doesn't change the player's settings");
  await p.keyboard.press("Escape");
  check(await until("g.scene.name === 'attract'"), "Esc returns to the title");

  // PLAY on the Leaderboards page: a game with the board's settings (own starting level), for that game only
  const MSPAC = "mspac.0.f.f.f.3.1.f.0.4.t.f.f";
  await ev(() => { const c = window.__core; c.g.config.startingLevel = 3; c.setScene("leaderboard"); });
  await p.keyboard.press("ArrowRight");
  check(await until(`g.scene.key === '${MSPAC}'`), "on the mspac board");
  check(await ev(() => { const m = window.__core.g.scene.menu; return m[m.selectedItem - 1].text; }) === "Play", "PLAY is selected first");
  await p.keyboard.press("Enter");
  check(await until("g.scene.name === 'game' && g.mode === 'normal' && g.config.mazepack === 'mspac' && g.config.startingLevel === 3", 12000), "PLAY: a game with that board's settings, own starting level");
  { // HIGH SCORE in the game: that board's top score, not the player's own settings' (the author, 2026-11-16)
    const top = await ev((k) => fetch("/api/scores?board=" + encodeURIComponent(k)).then((r) => r.json()).then((d) => d.entries[0].score), MSPAC);
    check(await until(`g.highScore === ${top}`, 5000), "HIGH SCORE in a borrowed game: the borrowed board's (" + top + ")");
  }
  await p.keyboard.press("c"); // CRT toggled while the settings are borrowed: kept and saved as the player's own
  await p.keyboard.press("Escape");
  check(await until(`g.scene.name === 'leaderboard' && g.scene.key === '${MSPAC}' && g.config.mazepack === 'mspac'`), "Esc mid-game: back on that board");
  check(await ev(() => { const s = JSON.parse(localStorage.getItem("booze-elroy-options") || "null"); return !s || s.mazepack !== "mspac"; }), "the borrowed settings are never saved");
  await p.keyboard.press("Enter");
  check(await until("g.scene.name === 'game' && g.mode === 'normal'", 12000), "PLAY again");
  await ev(() => { const c = window.__core; c.g.score = 0; c.mode.setMode("gameover"); });
  check(await until(`g.scene.name === 'leaderboard' && g.scene.key === '${MSPAC}'`, 12000), "a game over that doesn't place comes back to the board");
  await ev(() => { window.__core.g.scene.menu.selectedItem = 1; }); await p.keyboard.press("Enter");
  check(await until("g.scene.name === 'game' && g.mode === 'normal'", 12000), "and once more");
  await ev(() => { const c = window.__core; c.g.score = 1000; c.mode.setMode("gameover"); });
  check(await until("g.scene.name === 'nameEntry' && g.scene.place === 1", 12000), "a placing score asks for a name");
  await ev(() => { window.__core.g.scene.entry = "BORROWER"; window.__core.g.scene.submit(); });
  check(await until(`g.scene.name === 'leaderboard' && g.scene.key === '${MSPAC}' && g.scene.highlight === 1`), "and lands on that board, highlighted");
  check((await api("?board=" + MSPAC)).entries[0].name === "BORROWER", "server: the score went on the mspac board");
  await p.keyboard.press("Escape");
  check(await until("g.scene.name === 'attract' && g.config.mazepack === 'pac' && g.config.startingLevel === 3"), "leaving the leaderboard gives the player's own settings back");
  check(await ev(() => { const s = JSON.parse(localStorage.getItem("booze-elroy-options")); return window.__core.g.config.crtEffect === "tv" && s.crtEffect === "tv" && s.mazepack === "pac"; }), "except the CRT toggled with C meanwhile, which stays (and was saved with the own settings)");
  await p.evaluate(() => { window.__core.g.config.crtEffect = false; }); // (what follows was written in the clean look, where C used to land here)
  await ev(() => { window.__core.g.config.crtEffect = true; });
  await ev(() => { window.__core.g.config.startingLevel = 1; localStorage.removeItem("booze-elroy-name"); }); // name entry below starts blank

  // Classic Pac-Man (once Restore Defaults): gameplay options reset, Audio/Video ones stay
  await ev(() => { const c = window.__core; c.setScene("options"); Object.assign(c.g.config, { ghostCount: 2, crtEffect: false, volume: 9, background: "stars", mazeColor: 5 }); c.optMenu.find((i) => i.text === "Reset Classic Pac-Man").action(); });
  check(await g("g.config.ghostCount === 4 && g.config.crtEffect === false && g.config.volume === 9 && g.config.background === 'stars' && g.config.mazeColor === 5"), "Classic Pac-Man (the old Restore Defaults) keeps the Audio/Video settings");
  await ev(() => { const c = window.__core; Object.assign(c.g.config, { crtEffect: true, volume: 4, background: "none", mazeColor: 99 }); c.setScene("attract"); });

  // a different gameplay setting is a different board; a cosmetic one isn't
  await ev(() => { window.__core.g.config.crtEffect = false; window.__core.g.config.background = "galaxy"; });
  await p.waitForTimeout(600);
  check(await g("g.highScore === 5000"), "cosmetic options keep the same board");
  await ev(() => { window.__core.g.config.ghostCount = 2; });
  check(await until("g.highScore === false && !g.highScoreName"), "changing ghost count switches to an (empty) board");
  await ev(() => { window.__core.g.config.ghostCount = 4; window.__core.g.config.crtEffect = true; window.__core.g.config.background = "none"; });
  check(await until("g.highScore === 5000"), "and back");

  // play, force a game over with a top score -> name entry
  await p.keyboard.press("Home"); await ev(() => { window.__core.attractMenu.selectedItem = 1; });
  await p.keyboard.press("Enter");
  check(await until("g.scene.name === 'game' && g.mode === 'normal'", 12000), "game starts");
  await ev(() => { const c = window.__core; c.g.score = 7000; c.mode.setMode("gameover"); });
  check(await until("g.scene.name === 'nameEntry'", 8000), "top-10 score at game over opens name entry");
  await p.keyboard.type("tester-1?f");          // "?" isn't allowed (no glyph); "f" must type, not toggle fullscreen
  await p.keyboard.press("Backspace");
  check(await g("g.scene.name === 'nameEntry' && g.scene.entry") === "TESTER-1", "typing (letters, digits, shifted symbols, backspace) fills the name");
  await shot("3-name-entry");
  // arrow navigation: right from "/" wraps to "4"; down from the short last row lands on a special; then to END
  const sel = () => ev(() => { const m = window.__core.g.scene.menu; return m[m.selectedItem - 1].text; });
  for (let i = 0; i < 3; i++) await p.keyboard.press("ArrowDown");
  await p.keyboard.press("ArrowLeft");
  check(await sel() === "/", "left from 4 wraps to / (short row)");
  await p.keyboard.press("ArrowUp"); check(await sel() === "2", "up from / (column 8) lands on 2");
  await p.keyboard.press("ArrowDown"); await p.keyboard.press("ArrowDown"); check(await sel() === "end", "down from / lands on END");
  await p.keyboard.press("ArrowDown"); check(await sel() === "save replay yes", "down from END: save replay (yes to start)");
  await p.keyboard.press("ArrowDown"); check(await sel() === "I", "down again (from column 8) wraps to I");
  await p.keyboard.press("ArrowUp"); await p.keyboard.press("ArrowUp");
  // navigate the grid to END and confirm
  check(await sel() === "end", "on END");
  await p.keyboard.press("Enter");
  check(await until("g.scene.name === 'leaderboard' && g.scene.highlight === 1", 8000), "submitting shows the board with the new entry highlighted");
  await p.waitForTimeout(300); await shot("4-after-submit");
  const board = await api("?board=" + DEFAULT);
  check(JSON.stringify(board.entries.map((e) => [e.name, e.score])) === JSON.stringify([["TESTER-1", 7000], ["PINBACK", 5000]]), "server stored it: " + JSON.stringify(board.entries.map((e) => e.name)));
  await p.keyboard.press("Escape");
  check(await until("g.scene.name === 'attract' && g.highScore === 7000 && g.highScoreName === 'TESTER-1'"), "title header shows the new leader");

  // Reset High Scores: cheat "reset" on a menu screen -> password dialog
  check(await ev(() => !window.__core.optMenu.some((i) => /reset high score/i.test(i.text || ""))), "Options has no Reset High Score item (Reset Classic Pac-Man is the settings)");
  await ev(() => window.__core.setScene("options"));
  await p.keyboard.type("reset");
  check(await p.isVisible("#reset") && await ev(() => document.querySelector("#reset h2").textContent === "RESET HIGH SCORES"), "typing reset asks for the password");
  await p.fill("#reset input[name=password]", "wrong");
  await p.click("#reset button[value=reset]");
  await p.waitForFunction(() => document.querySelector("#reset .msg").textContent === "Wrong password.", null, { timeout: 5000 }).then(() => check(true, "wrong password is refused"), () => check(false, "wrong password is refused"));
  check((await api("?board=" + DEFAULT)).entries.length === 2, "nothing was deleted");
  await shot("5-reset-dialog");
  await p.check("#reset input[value=all]");
  await p.fill("#reset input[name=password]", "pw");
  await p.press("#reset input[name=password]", "Enter");
  await p.waitForFunction(() => !document.querySelector("#reset").open, null, { timeout: 5000 }).then(() => check(true, "right password resets and closes"), () => check(false, "right password resets and closes"));
  check((await api("?board=" + DEFAULT)).entries.length === 0, "all boards cleared on the server");
  check(await until("g.highScore === false"), "header cleared");

  // ?cfg= links (made by the Share Config / Share buttons until 2026-11-16, when the last one became Create Arena: the
  // author): the code holds the gameplay settings; opening such a link still preselects them (and nothing else)
  {
    const ctx = await b.newContext({ viewport: { width: 672, height: 864 } });
    const q = await ctx.newPage(); q.on("pageerror", (e) => errs.push(e.message));
    await q.goto(dev.url + "/"); await q.waitForTimeout(1000);
    await q.evaluate(() => { const c = window.__core.g.config; c.mazepack = "mspac"; c.ghostCount = 2; c.radar = 60; c.startingLevel = 7; c.volume = 3; });
    const link = await q.evaluate(() => location.origin + "/?cfg=" + window.BoozeScoreKey.shareCode(window.__core.g.config));
    const code = new URL(link).searchParams.get("cfg");
    check(/^[0-9a-z]{6}$/.test(code), "a share code is short: " + link);
    check(await q.evaluate((c) => window.BoozeScoreKey.keyFor(window.BoozeScoreKey.configFromCode(c)), code) === "mspac.0.f.f.60.3.1.f.0.2.t.f.f", "the code holds only the gameplay settings");
    await ctx.close();

    const ctx2 = await b.newContext({ viewport: { width: 672, height: 864 } });
    const r = await ctx2.newPage(); r.on("pageerror", (e) => errs.push(e.message));
    await r.goto(link); await r.waitForTimeout(1000);
    const cfg = await r.evaluate(() => window.__core.g.config);
    check(cfg.mazepack === "mspac" && cfg.ghostCount === 2 && cfg.radar === 60, "opening the link selects the shared settings");
    check(cfg.startingLevel === 1 && cfg.volume !== 3, "starting level and volume are not shared");
    check(await r.evaluate(() => location.search === "" && JSON.parse(localStorage.getItem("booze-elroy-options")).ghostCount === 2), "settings saved, ?cfg removed from the address");
    await r.goto(dev.url + "/?cfg=garbage"); await r.waitForTimeout(800);
    check(await r.evaluate(() => window.__core.g.config.ghostCount === 2), "a bad ?cfg is ignored");
    // Rewind (a value added later) shares as a 7-character code, and the server takes its boards
    const rwCode = await r.evaluate(() => window.BoozeScoreKey.shareCode({ ...window.__core.g.config, ability: 4 }));
    check(/^[0-9a-z]{7}$/.test(rwCode), "a Rewind config shares as a 7-character code: " + rwCode);
    await r.goto(dev.url + "/?cfg=" + rwCode); await r.waitForTimeout(1000);
    check(await r.evaluate(() => window.__core.g.config.ability === 4 && window.__core.g.config.ghostCount === 2), "opening it selects Rewind");
    const rwKey = await r.evaluate(() => window.BoozeScoreKey.keyFor(window.__core.g.config));
    const posted = await api("", { board: rwKey, name: "rewinder", score: 1234 });
    check(posted && posted.rank === 1 && rwKey.split(".")[7] === "4", "the server takes a Rewind board: " + rwKey);
    await ctx2.close();
  }
  // OG ELROY (2026-11-23: NEAT, the arcade-exact game, became the default; the author's original behind "ogelroy"): its own
  // boards, out of everyone else's sight; the default game on the plain ones
  {
    await ev(() => window.__core.setScene("attract")); await p.waitForTimeout(400);
    check(await ev(() => window.__core.g.ogOn === false), "the default game is the exact one (OG off)");
    await p.keyboard.type("ogelroy"); await p.waitForTimeout(600);
    check(await ev(() => localStorage.getItem("booze-elroy-og") === "1"), "typing ogelroy on the title switches the original game on");
    const plain = await ev(() => window.BoozeScoreKey.keyFor(window.__core.g.config)), ogKey = "og:" + plain;
    const before = await api("?board=" + plain);
    await ev(() => { const c = window.__core; c.g.autoplay = false; c.g.attract = false; c.setScene("game"); });
    check(await until("g.scene.name === 'game' && g.mode === 'normal'", 12000), "an OG game starts");
    await ev(() => { const c = window.__core; c.g.score = 4321; c.mode.setMode("gameover"); });
    check(await until("g.scene.name === 'nameEntry'", 8000), "its top-10 score opens name entry");
    check(await g("g.scene.key") === ogKey, "name entry is for the OG board: " + await g("g.scene.key"));
    await ev(() => { window.__core.g.scene.entry = ""; }); await p.keyboard.type("oldtimer"); await ev(() => window.__core.g.scene.submit()); // (the field starts with the last name used)
    check(await until("g.scene.name === 'leaderboard'", 8000), "submitting shows the board");
    const ob = await api("?board=" + encodeURIComponent(ogKey));
    check(JSON.stringify(ob.entries.map((e) => [e.name, e.score])) === JSON.stringify([["OLDTIMER", 4321]]), "the score is on the OG board: " + JSON.stringify(ob.entries.map((e) => e.name)));
    const after = await api("?board=" + plain);
    check(JSON.stringify(after.entries) === JSON.stringify(before.entries), "the default game's board for those settings is untouched");
    const reg = await api("/boards"), ol = await api("/boards?og=1");
    check(!reg.boards.some((x) => x.board.startsWith("og:")) && ol.boards.some((x) => x.board === ogKey), "the regular list never shows it; OG's does");
    check(await g("g.scene.name === 'leaderboard' && g.scene.key") === ogKey, "with OG on, the Leaderboards page is on OG's board");
    await p.keyboard.press("Escape"); await p.waitForTimeout(400);
    await ev(() => window.__core.setScene("attract")); await p.waitForTimeout(300);
    await p.keyboard.type("ogelroy"); await p.waitForTimeout(600);
    check(await ev(() => localStorage.getItem("booze-elroy-og") === "0"), "ogelroy again switches it off");
    await ev(() => window.__core.setScene("leaderboard")); await p.waitForTimeout(400);
    check(await g("g.scene.key") === plain, "OG off: the Leaderboards page is back on the default game's board");
    await ev(() => window.__core.setScene("attract"));
  }
  // the swap in a browser that played before it (Beefart, 2026-11-23: the header showed his original-game best on the NEAT
  // board): its own bests move once like the boards did, plain -> og:, neat: -> plain
  {
    const CLASSIC = "pac.0.f.f.f.3.1.f.0.4.t.f.f";
    const ctx3 = await b.newContext({ viewport: { width: 672, height: 864 } }), q = await ctx3.newPage(); q.on("pageerror", (e) => errs.push(e.message));
    await q.addInitScript((k) => { if (!localStorage.getItem("booze-elroy-bests-swapped")) localStorage.setItem("booze-elroy-highscores", JSON.stringify({ [k]: 9999990, ["neat:" + k]: 1234560 })); }, CLASSIC);
    await q.goto(dev.url + "/"); await q.waitForTimeout(1500);
    const bests = await q.evaluate(() => JSON.parse(localStorage.getItem("booze-elroy-highscores")));
    check(bests["og:" + CLASSIC] === 9999990 && bests[CLASSIC] === 1234560 && !bests["neat:" + CLASSIC], "a browser's old bests move once: the original's to og:, NEAT's to the plain key " + JSON.stringify(bests));
    await q.evaluate(() => window.__core.setScene("leaderboard")); await q.waitForTimeout(800); await q.evaluate(() => window.__core.setScene("attract")); await q.waitForTimeout(800);
    check(await q.evaluate(() => window.__core.g.highScore) !== 9999990, "the header no longer shows the original game's best on the default game (" + await q.evaluate(() => window.__core.g.highScore) + ")");
    await q.reload(); await q.waitForTimeout(1200);
    check(JSON.stringify(await q.evaluate(() => JSON.parse(localStorage.getItem("booze-elroy-highscores")))) === JSON.stringify(bests), "and only once (a reload changes nothing)");
    await ctx3.close();
  }
  check(errs.length === 0, "no page errors" + (errs.length ? ": " + errs.join(" | ") : ""));
} finally {
  await b.close(); await dev.stop(); rmSync(blobsDir, { recursive: true, force: true });
}
if (failed) console.log("e2e FAILED");
