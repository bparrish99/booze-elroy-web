/* Booze Elroy - browser glue: asset loading, input, fixed-timestep loop, CRT presentation. */
(function () {
  "use strict";
  const A = window.BOOZE_ASSETS;           // { data, images:{name:dataURI}, sounds:{name:b64}, backgrounds:{name:dataURI} }
  const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const KEYMAP = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", Enter: "return", NumpadEnter: "return",
    Escape: "escape", Space: "space", Backspace: "backspace", KeyA: "a", KeyD: "d", KeyW: "w", KeyS: "s", KeyZ: "z", KeyQ: "q" };
  for (let c = 65; c <= 90; c++) { const l = String.fromCharCode(c); KEYMAP["Key" + l] = KEYMAP["Key" + l] || l.toLowerCase(); }
  for (let d = 0; d <= 9; d++) KEYMAP["Digit" + d] = String(d);
  KEYMAP.F11 = null; KEYMAP.AltLeft = "lalt"; // (no Tab: it paused, too easy to hit by accident; the author, 2026-12-06. P pauses)

  // Pluto's BOOZE ELROY machines (?cabinet, inside a frame; the author, 2026-12-09): one look: no background, the default maze style,
  // and no changing them; plain, since the machine draws the picture itself and this page only lies over its glass, unseen, for the
  // clicks and the dialogs; the player's own saved looks (the same storage as the site's) are never touched
  const CABINET = window !== window.top && new URLSearchParams(location.search).has("cabinet");
  if (CABINET) {
    const LOOK = { background: "none", mazeColor: 99, crtEffect: false }, K = "booze-elroy-options", S = Storage.prototype, get = S.getItem, set = S.setItem;
    const mine = (s, k) => k === K && s === window.localStorage;
    S.getItem = function (k) { const v = get.call(this, k); if (!mine(this, k)) return v; try { return JSON.stringify({ ...JSON.parse(v || "{}"), ...LOOK }); } catch { return v; } };
    S.setItem = function (k, v) {
      if (mine(this, k)) try { const own = JSON.parse(get.call(this, K) || "{}"), c = JSON.parse(v); for (const n in LOOK) if (n in own) c[n] = own[n]; else delete c[n]; v = JSON.stringify(c); } catch { /* ignore */ }
      return set.call(this, k, v);
    };
  }

  // Pluto's beach (?panel, inside a frame; the author, 2026-12-12): the whole game on the glass panel: login, options, boards and all,
  // with the site's own saved settings. Only the background is the panel's own (none to start: the beach itself shows through the
  // glass), kept apart from the site's; from the umbrella (?panel=site) it's the site's
  // background too, changed in either place (the author: "I'd like those to remain consistent"); plain, since the glass draws the picture; its volume not saved
  const PANEL = !CABINET && window !== window.top && new URLSearchParams(location.search).has("panel");
  if (PANEL) {
    const SAME = new URLSearchParams(location.search).get("panel") === "site";
    const K = "booze-elroy-options", BG = "booze-elroy-panel-background", S = Storage.prototype, get = S.getItem, set = S.setItem;
    const mine = (s, k) => k === K && s === window.localStorage;
    S.getItem = function (k) { const v = get.call(this, k); if (!mine(this, k)) return v; try { return JSON.stringify({ ...JSON.parse(v || "{}"), ...(SAME ? {} : { background: get.call(this, BG) || "none" }), crtEffect: false }); } catch { return v; } };
    S.setItem = function (k, v) {
      if (mine(this, k)) try {
        const own = JSON.parse(get.call(this, K) || "{}"), c = JSON.parse(v); if (c.background && !SAME) set.call(this, BG, c.background);
        for (const n of SAME ? ["crtEffect"] : ["background", "crtEffect"]) if (n in own) c[n] = own[n]; else delete c[n];
        v = JSON.stringify(c);
      } catch { /* ignore */ }
      return set.call(this, k, v);
    };
  }

  async function start() {
    const down = {};
    const audio = BoozeAudio.createAudio(A.sounds);
    let muted = false;
    let volume = 60; // the page's volume slider, 0-100, 60 for new players (the game itself plays at a fixed 8: env.fixedVolume)
    if (!CABINET && !PANEL) try { // (a machine has its own volume, the bar's, at the new players' 60: the site's saved one doesn't count there, and isn't saved)
      muted = localStorage.getItem("booze-elroy-muted") === "1";
      const v = parseInt(localStorage.getItem("booze-elroy-volume"), 10);
      if (v >= 0 && v <= 100) volume = v;
    } catch { /* ignore */ }
    let level = 1; // (Pluto's bar, where this page is the screen of a machine: silent until someone steps up to it)
    window.__sky = (on) => audio.setSky(on); // (Pluto: the game across the beach's night sky, and its sound with it: audio.js)
    window.__level = (v, pan, cut, echo) => { level = v; if (cut) audio.setPlace(pan || 0, cut, echo); syncMute(); }; // (and where its sound comes from: audio.js setPlace)
    const masterGain = () => muted ? 0 : level * (volume / 100) ** 2; // squared: the slider feels even to the ear
    const filmVolume = () => Math.max(0, Math.min(1, (core.g.config.volume || 0) / 10 * masterGain()));
    // maze editor test play (tools/maze-editor; localhost only): ?testmaze plays the maze the editor left in localStorage,
    // whatever maze pack is chosen, offline
    let testMaze = null;
    if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && new URLSearchParams(location.search).has("testmaze")) {
      try {
        const m = JSON.parse(localStorage.getItem("booze-elroy-editor-test"));
        if (m && m.map) { A.data.mazes.editortest = m; A.data.mazeNames.push("editortest"); testMaze = "editortest"; }
      } catch { /* ignore */ }
    }
    // online leaderboard + per-settings high score (only over http(s); a file:// page plays offline)
    let storage = null; try { storage = window.localStorage; } catch { /* ignore */ }
    const LB = BoozeLeaderboard.create({
      storage: storage || { getItem: () => null, setItem() {}, removeItem() {} },
      apiBase: /^https?:$/.test(location.protocol) && !testMaze ? "/api/scores" : null,
      arenaBase: /^https?:$/.test(location.protocol) && !testMaze ? "/api/arenas" : null,
      fetch: (...a) => fetch(...a),
      share: (cfg) => shareConfig(cfg ? "?cfg=" + SK.shareCode(cfg) : null), // the board on show on the Leaderboards page
      shareArena: (id) => shareConfig("?arena=" + id), // link straight to an arena's page
      // replays (EXPERIMENTAL): the finished game's, packed, for its score post; and watching one fetched from a board
      replay: (score) => (replay ? replay.packed(score) : null),
      shareReplay: (rid) => shareConfig("?replay=" + rid), // (the share icon on a score with a replay)
      watch: async (packed, name, back, rid) => {
        const data = await replay.unpack(packed);
        if (!data) { toast("replay not available"); return; }
        audio.unlock(); replay.start(data, name, back, rid);
      },
      arenaCreated: () => earned(["planner"]),
      toPluto: (place) => toPluto(place), // (the "ghostpen" menu)
      arenaWon: () => earned(["dinner"]),
      arenaPlaced: (p) => ACC.arenaPlaced(p.arena, p.rank, p.score),
      placed: (p) => {
        earned([...(p.rank === 1 && p.isDefault ? ["billy"] : []), ...(p.first ? ["trailblazer"] : [])]);
        // the booze dogs: top 10 on 3 / 5 / 10 / 20 different boards (counted by the server)
        ACC.placedOn(p.key, p.rank, p.score, p.settings).then((n) => { if (n) earned(BoozeAchievements.LIST.filter((a) => a.boards && n >= a.boards).map((a) => a.id)); });
      },
      ogPlaced: (p) => ACC.placedOn(p.key, p.rank, p.score, p.settings), // (OG: only logged, for the activity page's OG log)
      auth: () => ACC.auth(), // logged in: score posts carry the login (an account's name is only its owner's)
      playerName: () => ACC.name(), // logged in: a top-10 score goes on the board under the account's name, no name entry
      // favorites (the author, 2026-11-15): the list (account.js), "Add Favorite" (asks for a name), and playing one
      // makes its settings the player's own (saved)
      favorites: { get: () => ACC.favorites(), load: () => ACC.loadFavorites(), remove: (n) => ACC.removeFavorite(n) },
      picks: { get: () => ACC.picks(), load: () => ACC.loadPicks() }, pickPlayed: () => earned(["trust"]), // Pinback's Picks (trust me)
      addFavorite: (key) => openFavorite(key),
      saveSettings: () => saveOptions(core.g.config, true),
      miniPlaced: (board, rank, score) => ACC.placedOn(board, rank, score, board.toUpperCase()), // (the hidden games' boards: logged in, the activity page)
      og: () => ogOn, // (OG ELROY: its own boards, out of everyone else's sight; read once the game runs, so after ogOn is set below)
    });
    // player accounts (src/account.js): username + password; the corner where 2UP would be logs in / shows the name
    const ACC = BoozeAccount.create({
      storage: storage || { getItem: () => null, setItem() {}, removeItem() {} },
      apiBase: /^https?:$/.test(location.protocol) && !testMaze ? "/api/account" : null,
      fetch: (...a) => fetch(...a),
    });
    const verified = ACC.verify();
    // xorshift-free: normal Math.random in the browser
    // intermission 3 plays a short video (with sound); core calls video.play()/stop()
    let videoEl = null, videoPrimed = false;
    if (A.video) {
      videoEl = document.createElement("video");
      // candidate sources, tried in order if the browser reports a media error (format/CSP differences between hosts)
      const mkBlob = (uri, type) => { const bin = Uint8Array.from(atob(uri.split(",")[1]), (c) => c.charCodeAt(0)); return URL.createObjectURL(new Blob([bin], { type })); };
      const cands = [];
      const add = (uri, type, label) => { if (!uri) return; cands.push({ label: label + " blob", get: () => mkBlob(uri, type) }); cands.push({ label: label + " data", get: () => uri }); };
      const canMp4 = !!videoEl.canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"');
      if (canMp4) { add(A.video, "video/mp4", "mp4"); add(A.videoWebm, "video/webm", "webm"); }
      else { add(A.videoWebm, "video/webm", "webm"); add(A.video, "video/mp4", "mp4"); }
      let ci = 0;
      const tryNext = () => {
        if (ci >= cands.length) return;
        const c = cands[ci++];
        try { videoEl.src = c.get(); videoEl.load(); } catch { tryNext(); }
        videoEl.dataset.src = c.label;
      };
      videoEl.preload = "auto"; videoEl.playsInline = true; videoEl.loop = false;
      videoEl.addEventListener("error", () => {
        const er = videoEl.error;
        console.warn("intermission video error (" + videoEl.dataset.src + ") code=" + (er && er.code) + " msg=" + (er && er.message));
        tryNext();
      });
      tryNext();
    }
    // browsers only let a media element start from script once it has been played during a user gesture
    function primeVideo() {
      if (!videoEl || videoPrimed) return;
      videoPrimed = true;
      videoEl.muted = true;
      const pr = videoEl.play();
      const done = () => { try { videoEl.pause(); videoEl.currentTime = 0; } catch { /* ignore */ } videoEl.muted = false; };
      if (pr && pr.then) pr.then(done, () => { videoPrimed = false; videoEl.muted = false; }); else done();
    }
    const video = {
      play() {
        if (!videoEl) return;
        try {
          videoEl.currentTime = 0; videoEl.muted = muted;
          videoEl.volume = filmVolume();
          const pr = videoEl.play();
          if (pr && pr.catch) pr.catch(() => { videoEl.muted = true; const p2 = videoEl.play(); if (p2 && p2.catch) p2.catch(() => {}); });
        } catch { /* ignore */ }
      },
      stop() { if (videoEl) try { videoEl.pause(); } catch { /* ignore */ } },
    };
    // share links: ?cfg=<share code> preselects the gameplay settings (only those that pick a leaderboard)
    const SK = BoozeScoreKey;
    let sharedCfg = null;
    try { sharedCfg = SK.configFromCode(new URLSearchParams(location.search).get("cfg")); } catch { /* ignore */ }
    const loadSaved = () => { try { return JSON.parse(localStorage.getItem("booze-elroy-options") || "null"); } catch { return null; } };
    // THE FRONT MAZE (the owner, 2026-12-25: "I want this to be the default thing you see when you go to booze-elroy.com for a week or two ...
    // but if someone presses the beach umbrella, it reverts to plain/normal/default when you get to the beach panel"): everyone's visits
    // open on this maze pack, whatever they have saved, until they pick another themselves (remembered). Their own pack stays saved
    // underneath, and that is what the beach's panel plays. TO SET IT BACK: FRONT = null. (Off in the tests' browser, unless one asks)
    const FRONT = navigator.webdriver && !window.__front ? null : "2027";
    const FRONT_KEY = "booze-elroy-front-left", SITE = !PANEL && !CABINET; // (the key: the front maze this player has left for another)
    const frontOn = () => { try { return !!FRONT && SITE && !testMaze && !sharedCfg && localStorage.getItem(FRONT_KEY) !== FRONT; } catch { return !!FRONT && SITE && !testMaze && !sharedCfg; } };
    const loadOptions = () => {
      const s = loadSaved();
      if (frontOn()) return { ...s, mazepack: FRONT };
      return FRONT && !SITE && s && s.mazepack === FRONT ? { ...s, mazepack: "pac" } : s;
    };
    function saveOptions(c, chosen) { // (chosen: by the player, in the options or a favorite)
      try {
        c = core.toSave(c);
        if (FRONT && SITE && !testMaze) {
          if (c.mazepack === FRONT) { const own = (loadSaved() || {}).mazepack, back = chosen && localStorage.getItem(FRONT_KEY) === FRONT; // (back: picked again after leaving it; what's saved then is only whatever the list went past)
            c.mazepack = own && own !== FRONT && !back ? own : "pac"; if (chosen) localStorage.removeItem(FRONT_KEY); }
          else if (chosen) localStorage.setItem(FRONT_KEY, FRONT);
        }
        localStorage.setItem("booze-elroy-options", JSON.stringify(c));
      } catch { /* ignore */ }
    }
    const showToast = (text) => { core.g.toast = { text, until: performance.now() + 2000 }; };
    function shareLink(query) {
      // the real site, except when running locally or on a Netlify deploy/branch preview ("name--site.netlify.app")
      const local = /^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost)$/.test(location.hostname) || location.hostname.includes("--");
      const base = /^https?:$/.test(location.protocol) && local ? location.origin + "/" : window.__opening === "motel" ? "https://game.booze-elroy.com/" : "https://booze-elroy.com/"; // (the two addresses: template/index.html)
      return base + (query || "?cfg=" + SK.shareCode(core.g.config));
    }
    function copyText(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).catch(() => legacyCopy(text));
      return legacyCopy(text);
    }
    function legacyCopy(text) {
      const ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch { /* ignore */ }
      ta.remove();
      return ok ? Promise.resolve() : Promise.reject(new Error("copy failed"));
    }
    function shareConfig(query) {
      const url = shareLink(typeof query === "string" ? query : null);
      copyText(url).then(() => showToast("link copied to clipboard"), () => { console.log("share link: " + url); showToast("could not copy link"); });
    }

    // secret: the intermission 3 film on its own (cheat "mina" on the menu screens)
    const mina = {
      name: "mina", captureInput: true,
      start(from) { this.from = from || "attract"; this.t = 840; }, // same timeline as intermission 3: 840 frames, film at 780
      update() {
        this.t -= 1;
        if (this.t === 780) video.play();
        if (this.t <= 0) this.end();
      },
      end() { video.stop(); core.setScene(this.from, true); },
      keypressed(k) { if (k === "escape" || k === "return" || k === "space" || k === "backspace") this.end(); },
      gamepadpressed() { this.end(); },
    };
    // cheat codes: letters typed on the menu screens (they do nothing there otherwise)
    const CHEAT_SCENES = ["attract", "options", "credits", "leaderboard", "arenas"];
    // OG ELROY (2026-11-23): the default game is NEAT, the arcade-exact one (core env.exact on); the author's original engine,
    // the hand-built one everything stands on, is behind the cheat "ogelroy", remembered in this browser. Its games go on
    // its own hidden boards ("og:" keys), earn no achievements, post to no arena (as NEAT's didn't when it was the extra)
    let ogOn = false; try { ogOn = localStorage.getItem("booze-elroy-og") === "1"; } catch { /* ignore */ }
    const CHEATS = {
      mina: { scenes: CHEAT_SCENES, run() { const from = core.g.scene.name; core.setScene("mina", from); } },
      reset: { scenes: CHEAT_SCENES, run() { openReset(); } }, // admin: reset high scores (asks for the password)
      delete: { scenes: ["arena"], run() { openReset("arena"); } }, // admin: delete the arena on screen (asks for the password)
      xyzzy: { scenes: [...CHEAT_SCENES, "arena"], run() { toggleFps(); } }, // test mode: frame rate, tiles, ghost targets and paths; Pro Mode always
      ogelroy: { scenes: [...CHEAT_SCENES, "arena"], run() { setOg(!ogOn); toast(ogOn ? "OG ELROY on\nthe original game" : "OG ELROY off"); } },
      // where to start, past the umbrella: a menu of places (the author, 2026-12-11; it went straight into the bar before), for friends testing it
      ghostpen: { scenes: CHEAT_SCENES, run() { if (window === window.top) core.setScene("pluto"); } },
      // straight to the motel's river, just before dawn (the author, 2026-12-29: "a secret code ("BEEF") you can type at the main booze-elroy.com menu that brings you to the river location at hour=5.2")
      beef: { scenes: CHEAT_SCENES, run() { toPluto("river"); } },
      // and to THE BEEFSHACK's front, where ELROY'S FISHING CHALLENGE is (the author, 2026-12-31: "I need a shortcut to the beefshack")
      shack: { scenes: CHEAT_SCENES, run() { toPluto("shack"); } },
    };
    // to one of them: the beach's own places by way of the umbrella's frame (BEACH), the rest at booze-elroy.com/pluto: a ticket in (without it,
    // pluto/index.html sends you back here), and where to start (pluto/src/main.js PLACES). Nothing else leads there by its address (2026-12-13)
    function toPluto(place) {
      if (window !== window.top || !/^https?:$/.test(location.protocol)) return;
      if (place === "island" || place === "portal") { core.setScene("attract"); askBeach(place); return; }
      try { sessionStorage.setItem("booze-elroy-ticket", "1"); if (place) sessionStorage.setItem("booze-elroy-place", place); else sessionStorage.removeItem("booze-elroy-place"); } catch { /* ignore */ } location.href = "/pluto/";
    }
    function setOg(on) { ogOn = !!on; core.g.ogOn = ogOn; try { localStorage.setItem("booze-elroy-og", ogOn ? "1" : "0"); } catch { /* ignore */ } }
    // the frame-rate readout: off by default, remembered; counted in the frame loop, shown twice a second
    // test mode's training readout (the author, 2026-11-16; a new player wanted to learn the ghosts): the scatter / chase
    // clock, the blue time, who leaves the pen next and why, and Blinky's Elroy countdown. Read-only: it only looks at g
    const secs = (f) => (Math.max(0, f) / 60).toFixed(1) + "s";
    function trainingRows(g) {
      const rows = [], L = g.level, ch = (n) => g.chars[n];
      // scatter / chase: the level's switch times count up in L.timer, which stands still while the ghosts are blue
      const sw = L.switch || [], next = sw.find((t) => t > L.timer), opt = g.config.scatterOption;
      const phase = L.chase ? "CHASE" : "SCATTER";
      if (opt === 3) rows.push("mode   CHASE (no scatter)");
      else if (opt === 2 && sw.indexOf(next) > 1) rows.push(`mode   ${phase}, no more switches`);
      else if (next === undefined || next >= 65520) rows.push(`mode   ${phase} for good`);
      else rows.push(`mode   ${phase}, ${L.chase ? "scatter" : "chase"} in ${secs(next - L.timer)}${typeof g.frightened === "number" && g.frightened > 0 ? " (held)" : ""}`);
      // blue: time left, and when they start flashing (the last 2 seconds)
      if (typeof g.frightened === "number" && g.frightened > 0) {
        rows.push(`<span style="color:#6f8cff">blue   ${secs(g.frightened)}${g.frightened > 120 ? ", flashing in " + secs(g.frightened - 120) : ", flashing"}</span>`);
      }
      // the pen: the ghosts still in it, in leaving order, and what lets the next one out
      const inPen = core.charKeys().map(ch).filter((c) => c && c.housing && c.leavingPreference != null).sort((a, b) => a.leavingPreference - b.leavingPreference);
      if (inPen.length) {
        const nm = (c) => core.charKeys().find((n) => ch(n) === c);
        const starve = `no dot for ${secs(g.starvation || 0)} of ${secs(L.starvation)}`;
        if (typeof g.globalCounter === "number") { // after a death: one shared count, each ghost leaving at its own number
          rows.push(`pen    shared count ${g.globalCounter}: ` + inPen.map((c) => `${nm(c)} at ${c.globalCounter}`).join(", "));
        } else rows.push(`pen    ${nm(inPen[0])} out in ${inPen[0].dotCounter} dot${inPen[0].dotCounter === 1 ? "" : "s"}`);
        rows.push(`       or ${starve}`);
      }
      // Cruise Elroy: Blinky speeds up (and stops scattering) at elroy1 dots left, faster again at elroy2
      if (ch("blinky")) {
        const left = g.dots.length;
        let e;
        if (g.suspendElroy) e = "on hold until clyde leaves the pen";
        else if (left <= L.elroy2) e = `ELROY 2 (${Math.round(L.elroy2Speed * 100)}%)`;
        else if (left <= L.elroy1) e = `ELROY 1 (${Math.round(L.elroy1Speed * 100)}%), 2 in ${left - L.elroy2} dots`;
        else e = `in ${left - L.elroy1} dots (${left} left)`;
        rows.push(`<span style="color:#ff5050">elroy  ${e}</span>`);
      }
      return rows;
    }
    const fpsEl = document.getElementById("fps");
    let fpsOn = false, fpsFrames = 0, fpsAt = 0, fpsText = "", fpsHtml = "";
    try { fpsOn = localStorage.getItem("booze-elroy-fps") === "1"; } catch { /* ignore */ }
    function toggleFps() {
      fpsOn = !fpsOn; fpsFrames = 0; fpsAt = performance.now(); fpsEl.textContent = ""; fpsText = ""; fpsHtml = "";
      try { localStorage.setItem("booze-elroy-fps", fpsOn ? "1" : "0"); } catch { /* ignore */ }
      fpsEl.classList.toggle("on", fpsOn);
      R.setDebug(fpsOn);
    }
    fpsEl.classList.toggle("on", fpsOn);
    // DARKSTAR (the author, 2026-11-17): a rave in Pac-Man's honour. It's maze style 27 (config.mazeColor 100): picked on
    // purpose in Options, it's on, everywhere; Random never picks it (the author: "you specifically have to go in there")
    const rave = BoozeRave.create(audio);
    const raveWanted = () => core.g.config && core.g.config.mazeColor === 100 && !core.ownLook(); // (not on a maze with its own look)
    let raveLastMode = null;
    let typed = "";
    // R in a real game starts it again on the spot, with the same settings (borrowed ones too: an arena's, a leaderboard's, a
    // pick's), like quitting and pressing Play (the author, 2026-12-04): the old game counts for nothing. Not in the attract demo,
    // autoplay or a replay, and not once it's game over (that game's score may still be going up on a board)
    function restartGame() {
      const g = core.g;
      if (g.scene.name !== "game" || g.attract || g.autoplay || (replay && replay.playing()) || g.mode === "gameover") return false;
      for (const k of Object.keys(g.sounds)) g.sounds[k].stop();
      if (rwd) rwd.reset();
      g.paused = false;
      lastScene = null; // (the frame loop sees a new game: the activity log, the day's streak, the no-life-lost run, walk in the park)
      core.setScene("game");
      g.sounds.coindrop.play();
      return true;
    }
    function cheatKey(e) {
      const sc = core.g.scene.name;
      if (!(CHEAT_SCENES.includes(sc) || sc === "arena") || sc === "attract" && !core.g.state.showHelperText) { typed = ""; return; }
      if (!/^[a-z]$/i.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;
      typed = (typed + e.key.toLowerCase()).slice(-16);
      for (const code of Object.keys(CHEATS)) if (typed.endsWith(code) && CHEATS[code].scenes.includes(sc)) { typed = ""; CHEATS[code].run(); }
    }

    // the game's speed (the author, 2026-12-08; semi-secret: documented nowhere a player looks): the keypad's - / + (_ / + for an hour), 10% a
    // press, 20-300%; not remembered. Everything the game steps goes with it, its sounds too, pitch and all. Not Mina's film,
    // name entry or the hidden games. slowed: this game was played below 100% at some point: off the boards and arenas, no
    // local best, none of the achievements that take skill. Faster counts (it's only harder)
    let speed = 100, slowed = false;
    const pace = () => (EL.active() || core.g.scene.name === "mina" || core.g.scene.name === "nameEntry" || core.g.mode === "intermission3" ? 1 : speed / 100);
    function speedKey(e) {
      if ((e.code !== "NumpadSubtract" && e.code !== "NumpadAdd") || e.ctrlKey || e.metaKey || e.altKey || core.g.scene.name === "nameEntry") return false;
      e.preventDefault();
      speed = Math.max(20, Math.min(300, speed + (e.code === "NumpadAdd" ? 10 : -10)));
      core.g.note = { label: "speed", value: String(speed), until: performance.now() + 1500 };
      return true;
    }
    let rwd = null; // the Rewind ability (rewind.js), made once the core exists
    let replay = null; // (src/replay.js, created just below the core: the core's env reaches it lazily)
    const core = BoozeCore.create(A.data, {
      plusColorEveryMaze: () => true, // (Plus Mode's style 5 is "Default" on every maze, the author)
      testMaze, noExit: true, noAutoplay: true, crtKey: true, defaultLook: false, fixedVolume: 8, centerMenus: true, creditsOnTitle: true, restoreKeepsAV: true, proMode: true, video, rng: () => (replay ? replay.rng() : Math.random()), makeSound: audio.makeSound,
      // (replays, src/replay.js: the held keys a game sees are the replay's while one plays; a real game seeds the RNG as it starts)
      isDown: (k) => (replay ? replay.isDown(k, (q) => !!down[q]) : !!down[k]), gameStarting: () => { slowed = false; if (replay) replay.gameStarting(); },
      // (looks: their own randomness, not the game's, so a viewer's Random styles can't throw a replay out; a version 1
      // replay was recorded the old way, drawing from the game's, so it's played back that way)
      // (the first intermission's bubbles too: Pro Mode skips it; an older replay recorded without Pro Mode drew them from
      // the game's, so it must again: replay.oldIntermissionRng)
      oldClearedDeath: () => !!(replay && replay.olderThan(4)), // (a replay from before that played it the old way)
      oldNeatFright: () => !!(replay && replay.olderThan(8)), // (NEAT's blue ghosts at the game's own odds, in replays from before)
      oldNeatBoost: () => !!(replay && replay.olderThan(7)), // (NEAT off its speed pattern, the old way, in replays from before)
      oldNeatSpeed: () => !!(replay && replay.olderThan(9)), // (NEAT's Faster / Fastest walls, the old way, in replays from before)
      oldNeatJet: () => !!(replay && replay.olderThan(11)), // (NEAT's Jetpack walls, the old way, in replays from before)
      oldCorner2027: () => !!(replay && replay.olderThan(12)), // (2027, Blinky's first corner, in replays from before)
      oldNeatWrap: () => !!(replay && replay.olderThan(10)), // (NEAT's touch wrapping at 256 px, in replays from before)
      oldLevelOneSwitch: () => !!(replay && replay.olderThan(6)), // (level 1's last switch: 4200 in replays from before the fix)
      fxRand: (m, n, gameRand) => (replay && replay.oldIntermissionRng() ? gameRand(m, n) : m === undefined ? Math.random() : (n === undefined ? 1 : m) + Math.floor(Math.random() * ((n === undefined ? m : n) - (n === undefined ? 1 : m) + 1))),
      styleRand: (m, n, gameRand) => (replay && replay.oldStyleRng() ? gameRand(m, n) : m + Math.floor(Math.random() * (n - m + 1))), playStep: () => { if (replay) replay.playStep((q) => !!down[q]); },
      scenes: { ...LB.scenes, ...ACC.scenes, mina, replayEnd: { name: "replayEnd", start() { replay.finish(); }, update() {}, keypressed() {} } },
      loggedIn: () => !!ACC.name(), addFavorite: () => openFavorite(SK.keyFor(LB.ownSettings())), // (Favorites, Options' Add Favorite)
      afterGameOver: (s) => {
        { const g = core.g, pc = g.chars && g.chars.pac; window.__lastGameEnd = { score: s, level: g.levelNumber, dots: g.dots && g.dots.length, pac: pc && [pc.x, pc.y] }; } // (tests: a replay ends as its game did)
        if (replay && replay.playing()) return "replayEnd"; // a replay ran to its game over: back where it was started (and nothing counted)
        if (replay) replay.gameOver(s); // (its replay goes up with the score, if it places)
        const c = core.g.config, d = core.g.defaultConfig, styled = c.background !== d.background || c.mazeColor !== d.mazeColor;
        const ach = BoozeAchievements.LIST;
        earned(["quarter", ...(LB.inArena() ? ["arena"] : []), ...(styled ? ["stylish"] : []),
          ...ach.filter((a) => a.mode && s >= a.points && c[a.mode.key] === a.mode.value).map((a) => a.id), // points in a mode (house of horrors, ...)
          ...ach.filter((a) => a.score && s >= a.score).map((a) => a.id), // clyde / inky / pinky / blinky: the final score
          ...ach.filter((a) => a.board && s >= a.boardScore && SK.keyFor(c) === a.board).map((a) => a.id)]); // purist / patternless: on those exact settings
        return LB.afterGameOver(s, fpsOn || slowed); // (a game slowed down with the keypad's - is kept off them the same way; test mode: no leaderboards, the author, 2026-11-16; OG ELROY: its own boards, LB opts.og)
      }, rewind: () => {
        if (!rwd) return;
        const was = rwd.active(); rwd.trigger();
        if (!was && rwd.active() && !core.g.attract && !core.g.autoplay && !(replay && replay.playing())) earned(["kind"]); // be kind (rewind)
      },
      feat: (id) => { if (!core.g.attract && !core.g.autoplay && !(replay && replay.playing())) earned([id]); }, // a single use of an ability (hoover deluxe, personal space, the power of now)
      testMode: () => fpsOn && !(replay && replay.playing()) /* test mode (xyzzy): Pro Mode always; never in a replay (it changes the timing) */,
      exact: () => { const on = replay && replay.playing() ? replay.neat() : !ogOn; core.g.ogOn = !on; return on; } /* the arcade-exact game (NEAT) is the default since 2026-11-23, the original behind "ogelroy"; a replay plays as it was recorded, either way, the viewer's setting untouched (g.ogOn: the header's "og") */, quitGameTo: () => LB.quitGameTo(), createArena: () => LB.createArena("options"),
      saveHighScore: (s) => { if (!slowed && !(replay && replay.playing())) LB.saveBest(s); }, // (someone else's replayed score isn't the viewer's best)
      saveConfig: (c) => { if (LB.borrowed() || (replay && replay.playing())) return; saveOptions(c, true); },
      loadConfig: () => (sharedCfg ? Object.assign(loadSaved() || {}, sharedCfg) : loadOptions()),
      shareConfig,
      setFullscreen: (on) => { try { if (on) document.documentElement.requestFullscreen(); else if (document.fullscreenElement) document.exitFullscreen(); } catch { /* ignore */ } },
    });
    core.T = BoozeCore.T;
    { // replays: every key / button reaching the core is noted while a game records; while a replay plays, the viewer's
      // own keys are its controls instead (Esc, speed, pause) and the replay's own presses are fed in step by step
      const kp = core.keypressed, gp = core.gamepadpressed;
      replay = BoozeReplay.create(core, { keypressed: kp, gamepadpressed: gp, neat: () => !ogOn }); // (a replay notes the exact game, and with it the player's Pro Mode)
      core.keypressed = (k) => { if (replay.playing()) { replay.viewerKey(k); return; } replay.note("k", k); kp(k); };
      core.gamepadpressed = (b) => { if (replay.playing()) { replay.viewerKey(b === "b" ? "escape" : b === "a" ? "space" : b === "start" ? "p" : ""); return; } replay.note("g", b); gp(b); };
      window.__replay = replay; // tests
    }
    rwd = BoozeRewind.create(core);
    LB.attach(core);
    const toast = (text, ms) => { core.g.toast = { text, until: performance.now() + (ms || 2500) }; }; // "\n" for a second line
    ACC.attach({ wakka: () => LB.wakka(), setScene: (n, o) => core.setScene(n, o), toast,
      unlocked: (got) => { if (livePlay()) held.push(...got); else showUnlocked(got); } }); // achievements earned before they existed (account.js)
    // achievements just earned share one popup (a game over and the board it lands on add up while it's showing).
    // Earned during a real game (any mode: playing, rewinding, dying, an intermission, game over): saved at once, the
    // popup held until the game is over or left (the author: never on screen mid-game).
    // Nothing is awarded before the account's earned list is known (ACC.ready), so an old one never pops up again.
    let unlocked = [], lastScene = null, held = [], run = null, fruitShown = false;
    // (and never over Mina's film: the "mina" scene holds them too)
    const livePlay = () => (core.g.scene.name === "game" && !core.g.attract && !core.g.autoplay) || core.g.scene.name === "mina";
    function earned(ids) {
      if (ogOn && (core.g.scene.name === "game" || core.g.scene.name === "nameEntry")) return; // (OG ELROY games earn nothing, as NEAT's didn't when it was the extra)
      // a ghost minimum (src/achievements.js minGhosts): judged on the settings in play now, when it's earned
      ids = ids.filter((id) => { const a = BoozeAchievements.byId(id); return !(a && a.minGhosts && !(core.g.config.ghostCount >= a.minGhosts)) && !(slowed && a && (a.minGhosts || a.mode || a.score || a.board)); });
      if (!ids.length) return;
      ACC.ready().then(() => earned_(ids));
    }
    function earned_(ids) {
      const got = ids.map((id) => ACC.award(id)).filter(Boolean);
      if (!got.length) return;
      if (livePlay()) { held.push(...got); return; }
      showUnlocked(got);
    }
    function showUnlocked(got) {
      const t = core.g.toast;
      if (!(t && t.unlocked && performance.now() < t.until)) unlocked = [];
      unlocked.push(...got.map((a) => a.name));
      toast((unlocked.length > 1 ? "achievements unlocked" : "achievement unlocked") + "\n" + unlocked.join("\n"), 3500);
      core.g.toast.unlocked = true;
    }
    window.__core = core;
    window.__acc = ACC; // tests: log in / out without the dialog

    const [spr16, spr8, text8, banner] = await Promise.all(["spr16", "spr8", "text8", "banner"].map((n) => loadImg(A.images[n])));
    const backgrounds = {};
    // the background pictures, a little brighter (the author, 2026-11-22: dark by design, but at the 25% they were baked at it
    // was hard to see what they were): drawn once more on top as light, so BG_BOOST times as bright; the plain colours stay
    const BG_BOOST = 1.4, SOLIDS = new Set(["tan", "aqua", "green", "blue", "purple"]);
    function brighter(name, img) {
      if (SOLIDS.has(name) || !img || !img.width) return img;
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
      const x = c.getContext("2d"); x.drawImage(img, 0, 0);
      x.globalCompositeOperation = "lighter"; x.globalAlpha = BG_BOOST - 1; x.drawImage(img, 0, 0);
      return c;
    }
    await Promise.all(Object.keys(A.backgrounds).map(async (n) => { backgrounds[n] = brighter(n, await loadImg(A.backgrounds[n])); }));
    // a scene the game is set into, in the plain look (and how it's laid in)
    const SCENES = {
      // cyber (the author, 2026-12-05): a rainy neon city painted live (living.js cyber, stage), the game on the screen of
      // a blimp drifting about its sky, in perspective, its place moving every frame (paintDiorama); "screen" over the black screen
      cyber: { living: true, blend: "screen", filter: "brightness(1.1) saturate(1.15)" },
    };
    await audio.ready;

    const R = BoozeRender.createRenderer(core, { sprites: { spr16, spr8, text8 }, banner, backgrounds, video: videoEl });
    R.setDebug(fpsOn); // test mode: ghost targets and paths
    R.setReplay(() => replay.info()); // (replays: its label and the EXPERIMENTAL sticker)
    // the author's secret (2026-11-18): the olive in the title's martini, once the logo has settled, plays every replay
    // there is, one after another, round and round, until Esc (the next one fetched while one plays: no gap)
    async function replayLoop() {
      toast("loading replays");
      const list = await LB.allReplays();
      core.g.toast = null;
      if (!list.length) { toast("no replays yet"); return; }
      audio.unlock();
      let i = 0, ahead = LB.fetchReplay(list[0]);
      const next = async () => {
        const it = list[i % list.length], packed = await ahead;
        i += 1; ahead = LB.fetchReplay(list[i % list.length]);
        const data = packed && await replay.unpack(packed);
        if (!data) { if (i > list.length * 2) { core.setScene("attract", true); return; } next(); return; } // (all gone: give up)
        replay.start(data, it.name, (why) => { if (why === "esc") core.setScene("attract", true); else next(); }, it.rid);
      };
      next();
    }
    window.__replayLoop = replayLoop; // (the olive's loop: unhooked 2026-11-22, when the martini became LAST CALL's door; the author will place it again)
    R.setRave(rave); // (on and off in the frame loop; its sound starts with the page's first click / key, like everything else)
    window.__R = R;
    window.__rave = rave; // tests: darkstar's music clock
    const canvas = document.getElementById("screen");
    // (cyber: what's in front of the blimp's screen, the nearest rain and fog, over the game; never in the way of a click)
    const foreCanvas = Object.assign(document.createElement("canvas"), { id: "fore" });
    Object.assign(foreCanvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none", display: "none",
      background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.5) 100%)" }); // (and the scene's vignette, for free)
    canvas.after(foreCanvas);
    // PINBACK'S PICKS, fine, over the title in the plain look (the owner, 2026-12-25: "we've fixed the blocky 'pinback's picks' everywhere
    // but the main game, might as well go ahead and do it"): render.js fineSign, as on the beach's glass. The other looks keep it in the picture
    const signCanvas = Object.assign(document.createElement("canvas"), { id: "sign" }); let signShown = false, beachOpening = false; // (beachOpening: the page is pulling back to the beach, or coming home)
    Object.assign(signCanvas.style, { position: "absolute", pointerEvents: "none", display: "none" });
    foreCanvas.after(signCanvas);
    function paintSign() {
      if (CABINET || PANEL) return; // (Pluto lays its own)
      const S = R.fineSign(core.g.config.crtEffect === false && core.g.scene.name === "attract" && !dio && !beachOpening && !EL.active());
      if (!!S !== signShown) { signShown = !!S; signCanvas.style.display = S ? "block" : "none"; }
      if (!S) return;
      if (signCanvas.width !== S.c.width) { signCanvas.width = S.c.width; signCanvas.height = S.c.height; }
      const c = signCanvas.getContext("2d"), V = R.view(), k = scr.w / V.w; c.clearRect(0, 0, S.c.width, S.c.height); c.drawImage(S.c, 0, 0);
      signCanvas.style.left = canvas.offsetLeft + scr.x + (S.x + V.ox) * k + "px"; signCanvas.style.top = canvas.offsetTop + scr.y + S.y * k + "px";
      signCanvas.style.width = S.w * k + "px"; signCanvas.style.height = S.h * k + "px";
    }
    const stage = document.getElementById("stage"); let cursorHidden = false; // (the cursor hidden during play: the frame loop)
    const P = BoozeRender.createPresenter(canvas, R.screen, () => core.g.config, () => R.filmOn() || R.diorama(), R.textMask, () => R.backdrop());
    // THE HIDDEN GAMES (the author, 2026-11-22): ELROIDS (src/elroids.js: click the flying saucer crossing the space
    // background) and BOOZE INVADERS (src/invaders.js: how it's reached is the author's call; ?invaders for now). One host
    // for both: everything stands still meanwhile (no steps of the game, its sounds paused), anywhere but a replay; Esc
    // comes back to where it was, a real game on its own pause, to go on when ready. EL is whichever is playing.
    // Their leaderboards: a board each ("elroids", "invaders": scorekey MINI_BOARDS), out of every list; the top 10 on their
    // game over. A score that places: the game's own name-entry screen (LB nameEntry, mode "mini"; the author: "just like
    // the Pac-Man one"), put in front for the moment and taken away again without restarting what was there (a Pac-Man
    // game paused underneath stays exactly as it was). Its keys go to it directly, never through core.keypressed, where a
    // recording game's replay would note them (elNaming)
    const EL_API = /^https?:$/.test(location.protocol) && !testMaze ? "/api/scores" : null;
    let elNaming = null;
    const miniBoard = (board, title) => ({
      online: !!EL_API,
      async load() {
        if (!EL_API) return null;
        try { const r = await fetch(EL_API + "?board=" + board, { cache: "no-store" }); return r.ok ? (await r.json()).entries || [] : null; } catch { return null; }
      },
      /** -> { entries, rank } once it's up, or null (skipped, or it failed) */
      submit(score, place, top) {
        return new Promise((resolve) => {
          for (const k in down) down[k] = false;
          elNaming = { prev: core.g.scene };
          core.setScene("nameEntry", { mode: "mini", board, title, score, place, top, onDone: (r) => {
            const n = elNaming; elNaming = null; core.g.scene = n.prev; // (straight back: no start(), nothing restarted)
            for (const k in down) down[k] = false;
            resolve(r);
          } });
        });
      },
    });
    const miniVolume = () => ((core.g.attract && core.g.originalVolume != null ? core.g.originalVolume : core.g.config.volume) || 0) / 10; // (the attract demo mutes the game: the real volume, like the OY egg)
    const MINI = {
      elroids: BoozeElroids.create({ audio, ghostColor: (n) => R.ghostColor(n), board: miniBoard(SK.ELROIDS, "elroids"), volume: miniVolume }),
      invaders: BoozeInvaders.create({ audio, ghostColor: (n) => R.ghostColor(n), board: miniBoard(SK.INVADERS, "invaders"), volume: miniVolume }),
      lastcall: BoozeLastCall.create({ audio, board: miniBoard(SK.LASTCALL, "last call"), volume: miniVolume, fruits: () => core.fruits }),
    };
    let curMini = null, curMiniName = null;
    const MINI_META = { elroids: { board: SK.ELROIDS, title: "ELROIDS" }, invaders: { board: SK.INVADERS, title: "BOOZE INVADERS" }, lastcall: { board: SK.LASTCALL, title: "LAST CALL" } };
    const EL = { // (the one playing)
      active: () => !!(curMini && curMini.active()), key: (k, d) => curMini && curMini.key(k, d), touch: (...a) => curMini && curMini.touch(...a),
      exit: () => curMini && curMini.exit(), step: () => curMini && curMini.step(), draw: (...a) => curMini && curMini.draw(...a),
    };
    let elHeld = [];
    function startMini(name) {
      if (EL.active() || replay.playing() || dialogOpen() || !MINI[name]) return;
      const g = core.g;
      for (const k in down) down[k] = false;
      touches.clear(); touchDir = null; twoFinger = false; hideTip();
      elHeld = Object.values(g.sounds || {}).filter((s) => s.isPlaying()); for (const s of elHeld) s.pause();
      audio.unlock(); R.quietSaucer(true); canvas.style.cursor = "default";
      curMini = MINI[name]; curMiniName = name;
      curMini.start(() => {
        for (const s of elHeld) s.play(); elHeld = [];
        for (const k in down) down[k] = false;
        R.quietSaucer(false); last = performance.now(); acc = 0;
        const gg = core.g;
        if (gg.scene.name === "game" && !gg.attract && !gg.autoplay && !gg.paused) { core.keypressed("p"); toast(touchOnly ? "paused\ntwo-finger tap to go on" : "paused\npress p to go on"); }
      });
    }
    const startElroids = () => startMini("elroids");
    let touchOnly = false; // (the last pointer was a finger: the way back says so)
    const saucerAt = (e) => { const S = R.saucer(); if (!S) return false; const p = toGame(e); return Math.abs(p.x - S.x) < 14 && Math.abs(p.y - S.y) < 10; };
    window.__elroids = { active: () => EL.active(), open: startElroids, saucer: () => R.saucer(), test: MINI.elroids.test }; // tests
    window.__invaders = { active: () => EL.active(), open: () => startMini("invaders"), test: MINI.invaders.test };
    R.setLarry(() => startMini("invaders")); // (DJ LARRY on the credits: BOOZE INVADERS is his favourite game, the author)
    window.__lastcall = { active: () => EL.active(), open: () => startMini("lastcall"), test: MINI.lastcall.test };
    R.setMartini(() => startMini("lastcall")); // (the martini in the title's banner: LAST CALL, the author)
    // ?elroids / ?invaders: straight in (the author's shortcuts for trying them; Esc lands on the title)
    for (const name of Object.keys(MINI)) if (new URLSearchParams(location.search).has(name)) {
      try { history.replaceState(null, "", location.pathname + location.hash); } catch { /* ignore */ }
      setTimeout(() => startMini(name), 0);
    }
    // CRT on (WebGL): the bezel fills the window. The live canvas is only the screen plus a margin wide enough for the rim
    // reflections to fade out; the rest of the bezel is a static image on #bezel behind it, drawn once per resize.
    // scr = the screen's rect inside the canvas, in css px
    const MARGIN = 1.163;
    const bezelCanvas = document.getElementById("bezel");
    let scr = { x: 0, y: 0, w: 1, h: 1 }, fullBezel = false, fitLook = null;
    const wantsFullBezel = () => !!(P.webgl && core.g.config && core.g.config.crtEffect);
    function fit() {
      const dpr = window.devicePixelRatio || 1;
      const st = document.getElementById("stage"); const availH = st.clientHeight, availW = st.clientWidth;
      // (the normal look may show a maze bigger than the arcade's screen whole: the picture's size is the renderer's to say, R.view)
      const plain = core.g.config && core.g.config.crtEffect === false && !CABINET && !dioOn();
      R.setRoom(plain ? availW : 0, availH); R.pickView(miniOn());
      const V = R.view(), scale = Math.min(availH / V.h, availW / V.w);
      let cssW = Math.floor(V.w * scale), cssH = Math.floor(V.h * scale);
      fullBezel = wantsFullBezel(); fitLook = core.g.config && core.g.config.crtEffect; // the bezel is baked per look
      let cw = fullBezel ? Math.min(availW, Math.round(cssW * MARGIN)) : cssW, chh = fullBezel ? Math.min(availH, Math.round(cssH * MARGIN)) : cssH;
      let left = Math.round((availW - cw) / 2), top = Math.round((availH - chh) / 2);
      // a scene in the plain look: it fills the window, the canvas over the game's place in it, the presenter drawing it there in
      // perspective (one resampling: a CSS transform stair-steps)
      const dpr0 = window.devicePixelRatio || 1, dioNow = dioOn();
      R.setDiorama(dioNow);
      if (dioNow) {
        const DW = Math.round(availW * dpr0), DH = Math.round(availH * dpr0);
        if (!dio || dio.W !== DW || dio.H !== DH || dio.name !== dioNow) dio = stageScene(dioNow, DW, DH);
        // (the canvas a box big enough for the blimp's screen at its nearest, moved with it every frame)
        dio.cw = cssW = cw = Math.ceil(dio.living.box.w / (dio.k * dpr0)) + 2; dio.ch = cssH = chh = Math.ceil(dio.living.box.h / (dio.k * dpr0)) + 2;
        [left, top] = livingPlace(); dio.left = left; dio.top = top;
      } else { dio = null; dioWarp = null; canvas.style.mixBlendMode = ""; canvas.style.filter = ""; }
      if (!dio) foreCanvas.style.display = "none";
      if (P.setWarp) P.setWarp(dioWarp && dioWarp.inv, !!dio);
      canvas.style.width = cw + "px"; canvas.style.height = chh + "px";
      canvas.style.left = dioNow ? left + "px" : ""; canvas.style.top = dioNow ? top + "px" : "";
      canvas.style.position = fullBezel || dioNow ? "absolute" : "relative";
      if (dioNow) { canvas.style.mixBlendMode = SCENES[dioNow].blend || ""; canvas.style.filter = SCENES[dioNow].filter || ""; } // (relative: above #bezel, which the plain look paints the window on) canvas.style.left = fullBezel ? left + "px" : ""; canvas.style.top = fullBezel ? top + "px" : "";
      scr = { x: (cw - cssW) / 2, y: (chh - cssH) / 2, w: cssW, h: cssH };
      const W = Math.round(availW * dpr), H = Math.round(availH * dpr);
      const bg = P.resize(Math.round(cw * dpr), Math.round(chh * dpr), chh, { x: scr.x / cw, y: scr.y / chh, w: cssW / cw, h: cssH / chh },
        fullBezel ? { w: W, h: H, x: Math.round(left * dpr), y: Math.round(top * dpr) } : null);
      if (bg) { bezelCanvas.width = W; bezelCanvas.height = H; bezelCanvas.getContext("2d").putImageData(bg, 0, 0); }
      bezelCanvas.style.display = bg ? "block" : "none";
      dioShown = false; // (a scene shows it again on its next paint)
      // the plain look: space and ocean fill the whole window (the author, 2026-12-01). The renderer makes them this many game
      // pixels wide / tall (the 224x288 in the middle, an even margin each side) and paintWide puts the lot behind the canvas
      wide = null;
      if (dioNow) R.setWide(null); // (the scene is the window: no wide background)
      else if (core.g.config && core.g.config.crtEffect === false) {
        const s = cssW / V.w, ww = V.w + 2 * Math.ceil(Math.max(0, availW / s - V.w) / 2 + 1), wh = V.h + 2 * Math.ceil(Math.max(0, availH / s - V.h) / 2 + 1);
        wide = { s, ww, wh, left: (availW - cssW) / 2, top: (availH - cssH) / 2, W, H, dpr };
        R.setWide(ww, wh);
      } else R.setWide(null);
      wideOn = false;
    }
    let wide = null, wideOn = false;
    const miniOn = () => EL.active() && !elNaming; // (a hidden game: the arcade's size)
    // scenes (the author, 2026-12-05): in the plain look the window is the scene and the game is set into it (SCENES), always,
    // menus too, painted on #bezel; fit() puts the canvas in its place. dioOn: the scene showing, or false
    let dio = null, dioShown = false, dioWarp = null;
    // the perspective map from the unit square (the game picture, from the top) onto quad (TL, TR, BR, BL), its inverse (rows)
    function homography(quad) {
      const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = quad;
      const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1;
      const G = (dx3 * dy2 - dx2 * dy3) / den, Hh = (dx1 * dy3 - dx3 * dy1) / den;
      const m = [x1 - x0 + G * x1, x3 - x0 + Hh * x3, x0, y1 - y0 + G * y1, y3 - y0 + Hh * y3, y0, G, Hh, 1];
      const [A, B, C, D, E, Fv, Gv, Hv, I] = m, co = [E * I - Fv * Hv, C * Hv - B * I, B * Fv - C * E, Fv * Gv - D * I, A * I - C * Gv, C * D - A * Fv, D * Hv - E * Gv, B * Gv - A * Hv, A * E - B * D];
      const det = A * co[0] + B * co[3] + C * co[6], inv = co.map((v) => v / det);
      return { inv, back: (X, Y) => { const w = inv[6] * X + inv[7] * Y + inv[8]; return [(inv[0] * X + inv[1] * Y + inv[2]) / w, (inv[3] * X + inv[4] * Y + inv[5]) / w]; } };
    }
    const dioOn = () => { const c = core.g.config, n = c && c.crtEffect === false && c.background; return n && SCENES[n] && typeof BoozeLiving !== "undefined" ? n : false; };
    function stageScene(name, W, H) { // (painted a little under the window's size on big windows, a soft rainy scene, stretched back up)
      const k = Math.min(1, Math.sqrt(0.75e6 / (W * H))), L = BoozeLiving.create(name, W * k, H * k, { stage: true, canvas: bezelCanvas, fore: foreCanvas });
      L.paint(R.styleClock(), 0);
      return { name, W, H, k, living: L, t0: null, n: 0 };
    }
    // cyber: the blimp's screen in css px; the canvas's place round it (whole pixels) and the perspective map into it
    function livingPlace() {
      const s = dio.k * (window.devicePixelRatio || 1), q = dio.living.quad.map((p) => [p[0] / s, p[1] / s]);
      const left = Math.round((q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4 - dio.cw / 2), top = Math.round((q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4 - dio.ch / 2);
      dioWarp = homography(q.map((p) => [(p[0] - left) / dio.cw, (p[1] - top) / dio.ch]));
      return [left, top];
    }
    function paintDiorama() {
      if (!dioOn()) { if (dio) fit(); if (dioShown) { dioShown = false; bezelCanvas.style.display = "none"; foreCanvas.style.display = "none"; } return false; }
      if (!dio || dio.name !== dioOn()) fit(); // (straight from one scene to another: a new stage, the author's bug)
      // (painted every frame, on the styles' clock, so a pause holds it; the governor may skip frames)
      if (!dioShown) { dioShown = true; wideOn = false; bezelCanvas.style.display = "block"; foreCanvas.style.display = "block"; }
      R.heavy(); const lv = R.quality().level;
      if (lv && (dio.n++ % (lv + 1))) return true;
      const t = R.styleClock(); dio.living.paint(t, dio.t0 === null ? 0 : Math.min(0.1, t - dio.t0)); dio.t0 = t;
      const [l, tp] = livingPlace();
      if (l !== dio.left || tp !== dio.top) { dio.left = l; dio.top = tp; canvas.style.left = l + "px"; canvas.style.top = tp + "px"; }
      if (P.setWarp) P.setWarp(dioWarp.inv, true); // (with the film look on its screen)
      return true;
    }
    function paintWide() {
      if (paintDiorama()) return;
      const wb = wide && R.wideBackground();
      if (!wb) { if (wideOn) { wideOn = false; bezelCanvas.style.display = "none"; } return; }
      if (!wideOn) { wideOn = true; bezelCanvas.width = wide.W; bezelCanvas.height = wide.H; bezelCanvas.style.display = "block"; }
      const c = bezelCanvas.getContext("2d"), k = wide.s * wide.dpr, cv = wb.canvas;
      c.imageSmoothingEnabled = false;
      c.drawImage(cv, Math.round((wide.left - cv.cropX * wide.s) * wide.dpr), Math.round((wide.top - cv.cropY * wide.s) * wide.dpr), Math.round(cv.width * k), Math.round(cv.height * k));
      if (wb.dim > 0) { c.fillStyle = `rgba(0,0,0,${wb.dim})`; c.fillRect(0, 0, wide.W, wide.H); } // (Lantern's dark, round the game too)
    }
    // the scenes' sound (audio.js setScene; cyber): the surroundings whenever that background shows (not in Mina's film
    // or a hidden game, which have their own), the game's sounds far off / echoing while it's set into the scene (the plain look),
    // and cyber's thunder after each flash
    let cyFlashes = 0, cyPasses = 0;
    function cyberSound() {
      const g = core.g, far = dioOn() || null, film = g.scene.name === "mina" || g.mode === "intermission3";
      audio.setScene(film ? null : far || (!EL.active() ? g.currentBackground : null), far);
      const n = (dio ? dio.living.flashes : 0) + R.cyberFlashes();
      if (n > cyFlashes) audio.thunder(); cyFlashes = n;
      for (const f of R.fireworks()) audio.firework(f); // (midnight's, the 2027 maze)
      audio.helicopter(film || g.paused || EL.active() ? null : R.chopper());
      const ps = dio ? dio.living.passes : 0; // (the flying car passing in front of the screen: its engine close)
      if (ps > cyPasses) audio.skycar(true, dio.living.passDir); cyPasses = ps;
    }
    let fitQueued = false;
    window.addEventListener("resize", () => { if (!fitQueued) { fitQueued = true; requestAnimationFrame(() => { fitQueued = false; fit(); }); } });
    fit();

    core.init();
    // logged in: any arena won since last time (chicken dinner) shows up in the arena list
    verified.then(() => { if (ACC.name()) LB.loadArenas(true); });
    // ?arena=<id>: a shared arena link opens that arena's page
    {
      const arenaId = new URLSearchParams(location.search).get("arena");
      if (arenaId) {
        try { history.replaceState(null, "", location.pathname + location.hash); } catch { /* ignore */ }
        if (/^[a-z0-9]{10}$/.test(arenaId)) LB.openArena(arenaId);
      }
    }
    // ?replay=<id>: a shared replay plays at once (an EXPERIMENTAL sticker and all), then its game's leaderboard, ready to
    // try and beat it (the author, 2026-11-18); a gone one: a toast
    {
      const rid = new URLSearchParams(location.search).get("replay");
      if (rid) {
        try { history.replaceState(null, "", location.pathname + location.hash); } catch { /* ignore */ }
        if (/^[A-Za-z0-9_-]{6,20}$/.test(rid)) (async () => {
          let r = null;
          try { r = await fetch("/api/scores/replay?id=" + encodeURIComponent(rid), { cache: "no-store" }).then((x) => (x.ok ? x.json() : null)); } catch { r = null; }
          const data = r && r.replay && await replay.unpack(r.replay);
          if (!data) { toast("that replay is gone"); return; }
          const key = SK.keyFor(data.cfg);
          replay.start(data, r.name || "", () => core.setScene("leaderboard", key ? { key } : undefined), rid);
        })();
      }
    }
    if (sharedCfg) {
      // keep the shared settings as the player's own, and drop ?cfg so a reload doesn't undo later changes
      saveOptions(core.g.config);
      try { history.replaceState(null, "", location.pathname + location.hash); } catch { /* ignore */ }
    }

    // Reset High Scores: opened by the cheat "reset" on a menu screen (no menu item); wipes the online boards,
    // the password is checked by the server
    const rs = document.getElementById("reset"), rsForm = rs.querySelector("form"), rsMsg = rs.querySelector(".msg");
    // typing into a dialog (reset, account), or the game popped out into its own window: no hotkeys, no game keys
    let poppedOut = false; // the game is playing in the pop-out window (below)
    let atBeach = false; // (the umbrella's beach is up over this page: below, BEACH)
    const dialogOpen = () => poppedOut || atBeach || !!document.querySelector("dialog[open]");
    // the same dialog deletes an arena (cheat "delete" on an arena's page): rsMode "reset" | "arena"
    let rsMode = "reset";
    function openReset(mode) {
      if (typeof rs.showModal !== "function") return;
      for (const k in down) down[k] = false;
      rsMode = mode === "arena" ? "arena" : mode === "mini" ? "mini" : "reset";
      const arena = rsMode === "arena" ? LB.currentArena() : null;
      if (rsMode === "arena" && !arena) return;
      const mini = rsMode === "mini" ? MINI_META[curMiniName] : null; // (a hidden game's board)
      if (rsMode === "mini" && !mini) return;
      rs.querySelector("h2").textContent = arena ? "DELETE ARENA" : mini ? "RESET LEADERBOARD" : "RESET HIGH SCORES";
      const what = rs.querySelector(".what"); what.hidden = !arena && !mini; what.textContent = arena ? arena.name : mini ? mini.title : "";
      for (const l of rs.querySelectorAll(".scope")) l.hidden = !!(arena || mini);
      rs.querySelector("button[value=reset]").textContent = arena ? "Delete" : "Reset";
      rsMsg.textContent = ""; rsForm.reset();
      rs.showModal();
    }
    rsForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (e.submitter && e.submitter.value === "cancel") { rs.close(); return; }
      const pw = rsForm.elements.password.value;
      if (!pw) { rsMsg.textContent = "Enter the password."; return; }
      rsMsg.textContent = rsMode === "arena" ? "Deleting…" : "Resetting…";
      const res = rsMode === "arena" ? await LB.deleteArena(pw) : rsMode === "mini" ? await LB.resetBoard(pw, MINI_META[curMiniName].board) : await LB.reset(pw, rsForm.elements.scope.value); // ("board", "main" or "all")
      if (res.ok) { rsMsg.textContent = "Done."; if (rsMode === "mini" && curMini && curMini.refreshBoard) curMini.refreshBoard(); setTimeout(() => rs.close(), 900); }
      else rsMsg.textContent = res.status === 403 ? "Wrong password." : res.status === 503 ? "Reset isn't set up on the server." : res.status === 0 ? "Can't reach the leaderboard server." : "Reset failed (" + res.status + ").";
    });
    rs.addEventListener("close", () => canvas.focus && canvas.focus());

    // account dialog (logged out): "login" | "signup". Logged in, the corner opens the profile page instead
    R.setAccount(ACC.name, ACC.online);
    const ac = document.getElementById("account"), acForm = ac.querySelector("form"), acMsg = ac.querySelector(".msg");
    const acSwitch = ac.querySelector(".switch a");
    let acMode = "login", acBusy = false;
    function setAcMode(mode) {
      acMode = mode;
      ac.querySelector("h2").textContent = mode === "signup" ? "CREATE ACCOUNT" : "LOG IN";
      ac.querySelector(".confirm").hidden = mode !== "signup";
      acForm.elements.password.autocomplete = mode === "signup" ? "new-password" : "current-password";
      acForm.querySelector("button.go").textContent = mode === "signup" ? "Create" : "Log in";
      acSwitch.textContent = mode === "signup" ? "I have an account: log in" : "Create an account";
      acMsg.textContent = "";
    }
    function openAccount() {
      const sc = core.g.scene.name;
      if (sc === "nameEntry" || sc === "profile") return; // don't walk out of a name entry
      if (ACC.name()) { LB.wakka(); core.setScene("profile"); return; }
      if (typeof ac.showModal !== "function" || ac.open) return;
      for (const k in down) down[k] = false;
      acForm.reset(); setAcMode("login");
      LB.wakka(); ac.showModal();
    }
    acSwitch.addEventListener("click", (e) => { e.preventDefault(); setAcMode(acMode === "signup" ? "login" : "signup"); acForm.elements.name.focus(); });
    acForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (acBusy) return;
      if (e.submitter && e.submitter.value === "cancel") { ac.close(); return; }
      const f = acForm.elements, name = SK.cleanName(f.name.value), pw = f.password.value;
      if (!name) { acMsg.textContent = f.name.value.trim() ? "Names use letters, digits, spaces and ! - / (up to 16)." : "Enter a username."; return; }
      if (acMode === "signup" && pw.length < 4) { acMsg.textContent = "Passwords need at least 4 characters."; return; }
      if (acMode === "signup" && pw !== f.password2.value) { acMsg.textContent = "The passwords don't match."; return; }
      if (!pw) { acMsg.textContent = "Enter your password."; return; }
      acBusy = true; acMsg.textContent = acMode === "signup" ? "Creating…" : "Logging in…";
      const res = acMode === "signup" ? await ACC.signup(name, pw) : await ACC.login(name, pw);
      acBusy = false;
      if (res.ok) { ac.close(); toast("welcome " + ACC.name().toLowerCase()); LB.loadArenas(true); return; }
      acMsg.textContent = res.status === 409 ? "That name is taken." : res.status === 403 ? "Wrong username or password." : res.status === 0 ? "Can't reach the server." : "That didn't work (" + res.status + ").";
    });
    ac.addEventListener("close", () => canvas.focus && canvas.focus());
    // "Add Favorite" (Options, a leaderboard, an arena): a name for these settings (logged in only), saved on the server
    const fv = document.getElementById("fav"), fvForm = fv.querySelector("form"), fvMsg = fv.querySelector(".msg");
    let fvKey = null, fvBusy = false;
    function openFavorite(key) {
      if (!ACC.name()) { toast("log in to save favorites"); return; }
      if (!key || typeof fv.showModal !== "function" || fv.open) return;
      for (const k in down) down[k] = false;
      fvKey = key; fvForm.reset(); fvMsg.textContent = "";
      LB.wakka(); fv.showModal(); fvForm.elements.name.focus();
    }
    fvForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (fvBusy) return;
      if (e.submitter && e.submitter.value === "cancel") { fv.close(); return; }
      const raw = fvForm.elements.name.value, name = SK.cleanName(raw);
      if (!name) { fvMsg.textContent = raw.trim() ? "Names use letters, digits, spaces and ! - / (up to 16)." : "Give it a name."; return; }
      fvBusy = true; fvMsg.textContent = "Saving…";
      const r = await ACC.addFavorite(name, fvKey);
      fvBusy = false;
      if (r.ok) { fv.close(); toast("saved to favorites"); return; }
      fvMsg.textContent = r.full ? "Your favorites are full (15). Remove one first." : r.status === 0 ? "Can't reach the server." : "That didn't work (" + r.status + ").";
    });
    fv.addEventListener("close", () => canvas.focus && canvas.focus());
    // style hotkeys (the author, 2026-12-05): [ / ] the maze style back / on (9 / 0 for an hour), - / = the background, in the
    // Options page's order, anywhere but name entry; a small note in the corner says what it is now.
    // Saved like the look (C): into the player's own settings even while borrowed ones are applied; a replay's only for the
    // watching. Never reaches the core, so a game's replay never notes it
    const STYLE_KEYS = { BracketLeft: ["mazeColor", -1], BracketRight: ["mazeColor", 1], Minus: ["background", -1], Equal: ["background", 1] };
    const MAZE_STYLES = [99].concat(Array.from({ length: 26 }, (_, i) => i + 1), [100, 101, 0]);
    const styleName = (k, v) => k === "background" ? String(v) : v === 99 ? "default" : v === 100 ? "27" : v === 101 ? "28" : v === 0 ? "random" : String(v);
    function styleKey(e) {
      const sk = STYLE_KEYS[e.code], sc = core.g.scene.name;
      if (!sk || CABINET || e.ctrlKey || e.metaKey || e.altKey || sc === "nameEntry") return false;
      e.preventDefault();
      if (core.ownLook()) return true; // (2027 has its own look, no choice)
      const [k, d] = sk, list = k === "background" ? core.g.backgroundOptions.concat(["random"]) : MAZE_STYLES;
      const i = list.indexOf(core.g.config[k]), v = list[((i < 0 ? 0 : i + d) + list.length) % list.length];
      core.g.config[k] = v;
      if (!replay.playing()) { const own = LB.ownSettings(); own[k] = v; saveOptions(own); }
      core.applyLooks(k);
      core.g.note = { label: k === "background" ? "bg" : "maze", value: styleName(k, v), until: performance.now() + 1500 }; // (in the corner: render.js drawNote)
      return true;
    }
    const accountAt = (e) => { const B = R.accountBox(); if (!B) return null; const p = toGame(e); return p.x >= B.x0 && p.x < B.x1 && p.y >= B.y0 && p.y < B.y1 ? B : null; };

    window.addEventListener("keydown", (e) => {
      if (dialogOpen()) return;
      if (EL.active() && elNaming) { // Elroids' name entry: straight to the screen (typed characters as they are, like the game's)
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); core.g.scene.keypressed(e.key); return; }
        const k = KEYMAP[e.code]; if (k) { e.preventDefault(); if (!down[k]) { down[k] = true; core.g.scene.keypressed(k); } } return;
      }
      if (EL.active()) {
        // admin: "delete" typed on a hidden game's game-over leaderboard wipes that board (asks for the password; the author)
        if (curMini && curMini.onBoard && curMini.onBoard() && /^[a-z]$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
          typed = (typed + e.key.toLowerCase()).slice(-16);
          if (typed.endsWith("delete")) { typed = ""; e.preventDefault(); openReset("mini"); return; }
        }
        const k = KEYMAP[e.code]; if (k) { e.preventDefault(); audio.unlock(); if (!down[k]) { down[k] = true; EL.key(k, true); } } return;
      }
      cheatKey(e);
      if (e.code === "KeyR" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && restartGame()) { e.preventDefault(); return; }
      if (speedKey(e) || styleKey(e)) return;
      // name entry takes typed characters as they are (shifted symbols included)
      if (core.g.scene.name === "nameEntry" && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault(); core.keypressed(e.key); return;
      }
      const k = KEYMAP[e.code]; if (k === undefined || k === null) return;
      // M in a game is the page's mute (below), in step with the volume control; the core's own M (the Lua's, which
      // zeroed the game volume) never sees it, or the two mutes would drift apart
      if (k === "m" && core.g.scene.name === "game") { e.preventDefault(); return; }
      e.preventDefault(); audio.unlock(); primeVideo(); primeVideo();
      if (!down[k]) { down[k] = true; core.keypressed(k); }
    });
    window.addEventListener("keyup", (e) => { const k = KEYMAP[e.code]; if (k) { down[k] = false; e.preventDefault(); if (EL.active()) EL.key(k, false); } });
    // mouse / touch for the menus (pointer position is mapped back through the CRT barrel distortion)
    function toGame(e) {
      const rc = canvas.getBoundingClientRect();
      let ux = (e.clientX - rc.left - scr.x) / scr.w, uy = 1 - (e.clientY - rc.top - scr.y) / scr.h;
      if (dioWarp) { const [u, v] = dioWarp.back((e.clientX - rc.left) / rc.width, (e.clientY - rc.top) / rc.height); ux = u; uy = 1 - v; } // (cyber: back through the perspective)
      let sx = ux, sy = uy;
      if (core.g.config.crtEffect) {
        if (core.g.config.crtEffect === "discarded" && P.ruinAngle) { // the tilted monitor (the same turn as render.js tilt)
          const A = 224 / 288, px = (ux - 0.5) * A, py = uy - 0.5, cs = Math.cos(P.ruinAngle), sn = Math.sin(P.ruinAngle);
          ux = (cs * px - sn * py) / A + 0.5; uy = sn * px + cs * py + 0.5;
        }
        let qx = ux * 2 - 1, qy = uy * 2 - 1;
        if (P.ultra) { const z = P.zoom || 1.035; qx *= z; qy *= z; }
        const vb = core.g.config.crtEffect === "vector" && P.vecBend; // the vector look's glass is nearly flat
        const kx = vb ? vb[0] : P.ultra ? 0.04 : 0.03, ky = vb ? vb[1] : P.ultra ? 0.055 : 0.04;
        const nx = qx + qy * qy * qx * kx, ny = qy + qx * qx * qy * ky;
        sx = (nx + 1) / 2; sy = (ny + 1) / 2;
      }
      const V = R.view();
      return { x: sx * V.w - V.ox, y: (1 - sy) * V.h };
    }
    function openUrl(url) { const a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove(); }
    function linkAt(e) {
      const ls = R.creditsLinks(); if (!ls.length) return null;
      const p = toGame(e);
      return ls.find((L) => p.x >= L.x0 && p.x < L.x1 && p.y >= L.y0 && p.y < L.y1) || null;
    }
    function rowAt(e) {
      const p = toGame(e);
      return R.menuLayout().find((r) => p.x >= r.x0 && p.x < r.x1 && p.y >= r.y0 && p.y < r.y1) || null;
    }
    canvas.addEventListener("pointermove", (e) => {
      if (EL.active() && !elNaming) { const p = toGame(e); EL.touch("move", e.pointerId, p.x, p.y); return; }
      const row = rowAt(e);
      tipRow = row && row.menu === core.optMenu ? row.index : null;
      const acc = accountAt(e); R.setAccountHot(!!acc); accTip = acc ? (acc.name ? "Your profile" : "Log in or create an account") : "";
      const L = linkAt(e);
      if (L && L.tip) showTip(L.tip, e); else if (e.pointerType === "mouse") hideTip(); // touch: a tapped tip stays until the next tap
      if (acc || (L && !L.quiet)) { canvas.style.cursor = L && L.tip ? "help" : "pointer"; return; } // (a quiet link is a secret: no pointer)
      canvas.style.cursor = row ? "pointer" : "default";
      if (row && row.menu.selectedItem !== row.index) { row.menu.selectedItem = row.index; LB.wakka(); }
    });
    // easter egg: tapping the "OY" block on the maze plays oy.mp3 (doesn't swallow the tap); the attract demo mutes the game, so use the real volume
    const oySnd = audio.makeSound("oy");
    canvas.addEventListener("pointerdown", (e) => {
      touchOnly = e.pointerType !== "mouse";
      if (EL.active() && elNaming) { const row = rowAt(e); if (row) { e.preventDefault(); row.menu.selectedItem = row.index; core.g.scene.keypressed("return"); } return; } // (its grid, clicked / tapped)
      if (EL.active()) { e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ } const p = toGame(e); EL.touch("down", e.pointerId, p.x, p.y); return; }
      if (saucerAt(e)) { e.preventDefault(); startElroids(); return; } // (a quiet link: no pointer cursor, it's a secret)
      let oyHit = false;
      { const B = R.oyBlock(), p = toGame(e);
        if (B && p.x >= B.x0 && p.x < B.x1 && p.y >= B.y0 && p.y < B.y1) { oyHit = true; earned(["neil"]); audio.unlock(); oySnd.stop(); oySnd.setVolume((core.g.attract && core.g.originalVolume != null ? core.g.originalVolume : core.g.config.volume) / 10); oySnd.play(); } }
      if (accountAt(e)) { e.preventDefault(); audio.unlock(); openAccount(); return; }
      // a click in the attract demo starts a game, like Enter (not on the OY block or the login corner); touch: the tap does it
      if (e.pointerType === "mouse" && core.g.scene.name === "game" && core.g.attract && !oyHit) { e.preventDefault(); audio.unlock(); core.keypressed("return"); return; }
      if (gestureStart(e)) return;
      { const L = linkAt(e); if (L && L.tip) { e.preventDefault(); showTip(L.tip, e); return; } hideTip();
        if (L && L.secret) earned([L.secret]); // the credits' "what is seeing this?": time to wake up
        if (L && L.share && e.pointerType !== "mouse") { e.preventDefault(); pendingShareLink = { id: e.pointerId, L }; return; } // (copying needs the finger to lift, on touch)
        if (L && !(L.mouse && e.pointerType !== "mouse")) { e.preventDefault(); if (L.action) L.action(); else if (L.scene) { LB.wakka(); core.setScene(L.scene); } else openUrl(L.url); return; } }
      const row = rowAt(e);
      if (!row) return;
      e.preventDefault();
      row.menu.selectedItem = row.index;
      // a touch only counts as a user gesture (needed for the clipboard) once the finger lifts
      if (e.pointerType !== "mouse" && row.menu[row.index - 1].share) { pendingShareTap = e.pointerId; return; }
      if (row.hasOptions) core.keypressed(e.button === 2 ? "left" : "right");
      else core.keypressed("return");
    });
    // mouse wheel scrolls scrollable pages (the arena list)
    canvas.addEventListener("wheel", (e) => {
      const sc = core.g.scene;
      if (!sc.scrollBy || !e.deltaY) return;
      e.preventDefault(); sc.scrollBy(e.deltaY > 0 ? 2 : -2);
    }, { passive: false });
    let pendingShareTap = null, pendingShareLink = null;
    canvas.addEventListener("pointerup", (e) => {
      if (EL.active()) { if (!elNaming) EL.touch("up", e.pointerId); return; }
      if (pendingShareLink && pendingShareLink.id === e.pointerId) { const L = pendingShareLink.L; pendingShareLink = null; L.action(); return; }
      if (pendingShareTap !== e.pointerId) return;
      pendingShareTap = null;
      const row = rowAt(e);
      if (row && row.menu[row.index - 1].share) core.keypressed("return");
    });
    canvas.addEventListener("pointercancel", (e) => { pendingShareTap = null; pendingShareLink = null; if (EL.active()) EL.touch("up", e.pointerId); });
    canvas.addEventListener("pointerleave", (e) => { R.setAccountHot(false); accTip = ""; if (e.pointerType === "mouse") hideTip(); });
    // description popup (the profile's achievement names, link.tip): plain HTML text by the pointer, styled like the dialogs
    const tipEl = document.getElementById("tip");
    function showTip(text, e) {
      if (tipEl.textContent !== text) tipEl.textContent = text;
      tipEl.classList.add("on");
      const w = tipEl.offsetWidth, h = tipEl.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
      tipEl.style.left = Math.max(8, Math.min(vw - w - 8, e.clientX + 14)) + "px";
      tipEl.style.top = (e.clientY + 18 + h > vh - 8 ? Math.max(8, e.clientY - h - 12) : e.clientY + 18) + "px";
    }
    function hideTip() { tipEl.classList.remove("on"); }
    // touch gameplay: swipe = direction (stays latched, like holding a key), tap = ability, two-finger tap = pause
    const touches = new Map(); let touchDir = null, twoFinger = false;
    const setTouchDir = (d) => {
      if (d === touchDir) return;
      if (touchDir) down[touchDir] = false;
      touchDir = d;
      if (d) { down[d] = true; core.keypressed(d); }
    };
    function gestureStart(e) {
      if (e.pointerType === "mouse" || core.g.scene.name !== "game") return false;
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() });
      if (touches.size === 2 && !twoFinger) { twoFinger = true; core.keypressed("p"); }
      return true;
    }
    function gestureMove(e) {
      if (EL.active()) return;
      const t = touches.get(e.pointerId); if (!t) return;
      const dx = e.clientX - t.x, dy = e.clientY - t.y, TH = 18;
      if (Math.abs(dx) < TH && Math.abs(dy) < TH) return;
      setTouchDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
      t.x = e.clientX; t.y = e.clientY; t.moved = true;
    }
    function gestureEnd(e) {
      if (EL.active()) { touches.delete(e.pointerId); return; }
      const t = touches.get(e.pointerId); if (!t) return;
      touches.delete(e.pointerId);
      if (touches.size === 0) {
        if (!twoFinger && !t.moved && Math.hypot(e.clientX - t.sx, e.clientY - t.sy) < 12 && performance.now() - t.t < 350) core.keypressed("space");
        twoFinger = false;
      }
    }
    canvas.addEventListener("pointermove", gestureMove);
    canvas.addEventListener("pointerup", gestureEnd);
    canvas.addEventListener("pointercancel", gestureEnd);
    canvas.addEventListener("contextmenu", (e) => { if (core.g.scene.name !== "game") e.preventDefault(); });
    // fullscreen: standard page controls (button + F key); the browser's own Esc/F11 handling stays in charge
    const fsBtn = document.getElementById("fs");
    // volume (leftmost button): the speaker mutes / unmutes (also M during gameplay, where the Lua had it); a slider
    // drops down below it on hover, or on a first tap on touch screens (a second tap mutes). The whole page, remembered
    const volBox = document.getElementById("vol"), muteBtn = document.getElementById("mute"), volSlider = document.getElementById("volume");
    function syncMute() {
      const gain = masterGain();
      audio.setMaster(gain);
      if (videoEl) { videoEl.muted = muted; videoEl.volume = filmVolume(); }
      const silent = muted || volume === 0;
      muteBtn.classList.toggle("muted", silent);
      muteBtn.classList.toggle("low", volume < 50);
      muteBtn.title = silent ? "Unmute" : "Mute";
      muteBtn.setAttribute("aria-label", muteBtn.title);
      volSlider.value = String(volume);
      volSlider.style.setProperty("--v", (muted ? 0 : volume) + "%");
      volSlider.title = "Volume " + (muted ? 0 : volume) + "%";
    }
    const saveVolume = () => { if (CABINET || PANEL) return; try { localStorage.setItem("booze-elroy-muted", muted ? "1" : "0"); localStorage.setItem("booze-elroy-volume", String(volume)); } catch { /* ignore */ } };
    function toggleMute() {
      if (muted || volume === 0) { muted = false; if (volume === 0) volume = 50; } else muted = true;
      saveVolume(); syncMute();
    }
    let volTouch = false;
    const closeVol = () => volBox.classList.remove("open");
    volBox.addEventListener("pointerdown", (e) => { e.stopPropagation(); audio.unlock(); }, true);
    muteBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); volTouch = e.pointerType !== "mouse"; }, true);
    muteBtn.addEventListener("click", (e) => {
      e.preventDefault(); muteBtn.blur();
      if (volTouch && !volBox.classList.contains("open")) { volBox.classList.add("open"); return; } // touch: first tap shows the slider
      toggleMute();
    });
    volSlider.addEventListener("input", () => { volume = Math.max(0, Math.min(100, Math.round(+volSlider.value))); muted = false; saveVolume(); syncMute(); });
    volSlider.addEventListener("keydown", (e) => e.stopPropagation()); // its arrow keys are its own, not Pac-Man's
    volSlider.addEventListener("change", () => volSlider.blur());
    volSlider.addEventListener("pointerup", () => volSlider.blur());
    window.addEventListener("pointerdown", (e) => { if (!volBox.contains(e.target)) closeVol(); }, true);
    window.addEventListener("keydown", (e) => {
      if (dialogOpen() || core.g.scene.name !== "game" || core.g.attract || e.code !== "KeyM" || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault(); toggleMute();
    });
    syncMute();
    const root = document.documentElement;
    const fsApi = root.requestFullscreen ? { req: () => root.requestFullscreen(), exit: () => document.exitFullscreen(), el: () => document.fullscreenElement }
      : root.webkitRequestFullscreen ? { req: () => root.webkitRequestFullscreen(), exit: () => document.webkitExitFullscreen(), el: () => document.webkitFullscreenElement } : null;
    function toggleFullscreen() {
      if (!fsApi) return;
      try { const pr = fsApi.el() ? fsApi.exit() : fsApi.req(); if (pr && pr.catch) pr.catch(() => {}); } catch { /* ignore */ }
    }
    // Esc in fullscreen goes back in the game, as it does in a window (the author, 2026-12-05): the Keyboard Lock API hands the page
    // the Esc key while fullscreen (Chrome / Edge / Opera only; holding Esc ~2 s still leaves fullscreen, and the browser says so;
    // elsewhere the browser keeps Esc for itself and it just leaves fullscreen, nothing the page can do). F still toggles it.
    function syncEscLock() {
      const kb = navigator.keyboard; if (!kb || !kb.lock) return;
      try { if (fsApi && fsApi.el()) kb.lock(["Escape"]).catch(() => {}); else kb.unlock(); } catch { /* ignore */ }
    }
    function syncFsButton() { syncEscLock(); fsBtn.title = fsApi && fsApi.el() ? "Exit fullscreen (F)" : "Fullscreen (F)"; setTimeout(() => window.dispatchEvent(new Event("resize")), 60); }
    if (fsApi && (document.fullscreenEnabled || document.webkitFullscreenEnabled || true)) {
      fsBtn.classList.add("on");
      fsBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); }, true);
      fsBtn.addEventListener("click", (e) => { e.preventDefault(); toggleFullscreen(); fsBtn.blur(); });
      document.addEventListener("fullscreenchange", syncFsButton);
      document.addEventListener("webkitfullscreenchange", syncFsButton);
      window.addEventListener("keydown", (e) => { if (!dialogOpen() && core.g.scene.name !== "nameEntry" && e.code === "KeyF" && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); toggleFullscreen(); } });
    }
    // pop-out window (the button right of fullscreen; desktop only, and not in the pop-out itself): the game in a window of
    // its own, sized to the screen's height. This tab stands still meanwhile (no updates, no sound, a "Playing in the
    // pop-out window" cover with "Play here instead") and picks up again when that window closes. Same site, so the
    // login and settings are shared through localStorage
    const POP_NAME = "booze-elroy-popout", popBtn = document.getElementById("pop"), popCover = document.getElementById("popped");
    let popWin = null, popTimer = null;
    function setPoppedOut(w) {
      poppedOut = !!w; popWin = w; popCover.classList.toggle("on", poppedOut);
      clearInterval(popTimer); popTimer = null;
      if (poppedOut) {
        if (audio.ctx) audio.ctx.suspend().catch(() => {});
        if (videoEl && !videoEl.paused) videoEl.pause();
        popTimer = setInterval(() => { if (!popWin || popWin.closed) setPoppedOut(null); }, 500);
      } else { if (audio.ctx) audio.ctx.resume().catch(() => {}); last = performance.now(); acc = 0; }
    }
    function popOut() {
      // about two thirds of the screen's height (the author: full height was too big, half too small; it can be resized)
      const sh = (screen.availHeight || 900) - 60, h = Math.max(420, Math.min(680, Math.round(sh * 2 / 3))), w = Math.round(h * 224 / 288);
      const left = Math.max(0, Math.round((screen.availWidth - w) / 2)), top = Math.max(0, Math.round((screen.availHeight - h) / 2 - 20));
      const win = window.open(location.origin + location.pathname, POP_NAME, `popup=yes,width=${w},height=${h},left=${left},top=${top}`);
      if (!win) { core.g.toast = { text: "pop-up blocked", until: performance.now() + 2500 }; return; }
      win.focus();
      setPoppedOut(win);
    }
    // in the pop-out itself the controls would cover the picture (the window is sized tight round it): none there
    // (the author tried them fading in near the top: still in the way). The keys still work: C, F, Esc, M in a game
    if (window.name === POP_NAME) document.body.classList.add("popout");
    else if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      popBtn.classList.add("on");
      popBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); }, true);
      popBtn.addEventListener("click", (e) => { e.preventDefault(); popOut(); popBtn.blur(); });
    }
    document.getElementById("popBack").addEventListener("click", () => { try { if (popWin) popWin.close(); } catch { /* ignore */ } setPoppedOut(null); });
    // BEACH (the author, 2026-12-12): a little beach umbrella lower left on the title. Click it and "the booze elroy screen pulls back to become
    // the beach scene": Pluto's beach on its own (pluto/src/shore.js), the same one, in a frame over this page, with the whole game on its glass
    // panel; B there comes back ("push back into the plain website"). Nothing of it is loaded before the click; the title runs on while it gets
    // ready, then stands still under it. Not on phones (no touch controls there), nor in a frame, the pop-out, or without WebGL 2
    const umb = document.getElementById("umb"), BEACH = window === window.top && window.name !== POP_NAME && /^https?:$/.test(location.protocol) && !!window.WebGL2RenderingContext && matchMedia("(hover: hover) and (pointer: fine)").matches;
    let beach = null, beachAsked = false, beachPlace = ""; // (beachPlace: straight to somewhere out there: the cheat "ghostpen")
    const onTitle = () => core.g.scene.name === "attract" && !EL.active() && !document.querySelector("dialog[open]");
    function holdTitle() { if ((beachAsked || beachOpening) && !atBeach && core.g.scene.name === "game" && core.g.attract) core.setScene("attract"); } // (no demo while the beach gets ready or the page pulls back: it opens from the title; before the frame's drawn, or one of the demo shows)
    function syncUmb() { const show = BEACH && window.__opening !== "motel" /* (the beach is found by way of the motel then; template/index.html) */ && !atBeach && (onTitle() || (core.g.scene.name === "game" && !!core.g.attract)); if (show !== umb.classList.contains("on")) umb.classList.toggle("on", show); if (beachAsked && beach && beach.ready && onTitle()) openBeach(); syncTrip(); }
    // the trip is starting (the author, 2026-12-23): the page dims and BUCKLE UP, in the game's own letters, floats over it, pulsing and swaying. Drawn once, large (ten
    // times the font, a dark edge round it), then moved by CSS alone, which the browser can carry on while the page is busy with the beach's code and shaders
    const trip = document.getElementById("trip"), lit = []; /* (the letters' own pixels, from the word's middle) */
    { const c = trip.querySelector("canvas"), x = c.getContext("2d"), w = document.createElement("canvas"), q = w.getContext("2d"), cols = Math.floor(text8.width / 8); w.width = 74; w.height = 10; [..."BUCKLE UP"].forEach((ch, i) => { if (ch === " ") return; const k = ch.charCodeAt(0) - 65 + (ch > "O" ? 1 : 0); /* (the font's sheet: A-O, a gap, P-Z) */ q.drawImage(text8, (k % cols) * 8, Math.floor(k / cols) * 8, 8, 8, 1 + i * 8, 1, 8, 8); });
      c.width = 740; c.height = 100; x.imageSmoothingEnabled = false; q.globalCompositeOperation = "source-in"; q.fillStyle = "#000"; q.fillRect(0, 0, 74, 10); for (const [i, j] of [[-6, 0], [6, 0], [0, -6], [0, 6], [-6, -6], [6, 6], [-6, 6], [6, -6]]) x.drawImage(w, i, j, 740, 100); q.fillStyle = "#2b968f"; q.fillRect(0, 0, 74, 10); x.drawImage(w, 0, 0, 740, 100); const d = q.getImageData(0, 0, 74, 10).data; for (let i = 0; i < 740; i++) if (d[i * 4 + 3] > 127) lit.push([i % 74 - 36.5, Math.floor(i / 74) - 4.5]); }
    // the sway, and its wake: little squares let go from the letters where they move fastest, hanging back, sinking, fading; every one laid out beforehand and repeating with the sway
    let tripMoves = []; const SWAY = 5200;
    function tripGo() {
      for (const a of tripMoves) a.cancel(); tripMoves = []; const word = trip.querySelector(".sway"), wake = trip.querySelector(".wake"), px = trip.querySelector("canvas").offsetWidth / 74, rnd = (a, b) => a + Math.random() * (b - a);
      const pose = (f) => { const c = Math.cos(f * 2 * Math.PI); return [-18 * c, 5 - 12 * (1 - c * c), -4 * c]; }, at = (f, [u, v]) => { const [x, y, r] = pose(f), t = r * Math.PI / 180; return [x + (u * Math.cos(t) - v * Math.sin(t)) * px, y + (u * Math.sin(t) + v * Math.cos(t)) * px]; };
      tripMoves.push(word.animate(Array.from({ length: 33 }, (_, i) => { const [x, y, r] = pose(i / 32); return { transform: `translate(${x}px,${y}px) rotate(${r}deg)` }; }), { duration: SWAY, iterations: Infinity }));
      while (wake.childElementCount < 150) wake.appendChild(document.createElement("i"));
      for (const el of wake.children) {
        let f, p, a, vx, vy; do { f = Math.random(); p = lit[Math.floor(Math.random() * lit.length)]; a = at(f, p); const b = at(f + 0.002, p); vx = (b[0] - a[0]) / 0.002; vy = (b[1] - a[1]) / 0.002; } while (Math.hypot(vx, vy) < rnd(20, 190)); /* (px a whole sway) */
        const life = rnd(0.24, 0.42), s = px * rnd(0.4, 0.95), dx = -vx * 0.3 + rnd(-10, 10), dy = -vy * 0.3 + rnd(4, 26), T = (k, z) => `translate(${a[0] + dx * k}px,${a[1] + dy * k}px) scale(${s * z / 10})`;
        tripMoves.push(el.animate([{ offset: 0, opacity: 0, transform: T(0, 1) }, { offset: 0.02, opacity: 0.85, transform: T(0.12, 1) }, { offset: life * 0.5, opacity: 0.5, transform: T(0.65, 0.85) }, { offset: life, opacity: 0, transform: T(1, 0.5) }, { offset: 1, opacity: 0, transform: T(1, 0.5) }], { duration: SWAY, iterations: Infinity, delay: f * SWAY, fill: "backwards" })); }
    }
    function syncTrip() { const show = beachAsked && !!beach && !beach.ready && onTitle(); if (show === trip.classList.contains("on")) return; trip.classList.toggle("on", show); if (show) tripGo(); else setTimeout(() => { if (!trip.classList.contains("on")) { for (const a of tripMoves) a.cancel(); tripMoves = []; } }, 400); }
    const titleRect = () => { const r = canvas.getBoundingClientRect(); return { left: r.left + scr.x, top: r.top + scr.y, width: scr.w, height: scr.h }; };
    function askBeach(place = "") {
      if (!BEACH || beachAsked || atBeach || poppedOut) return; beachPlace = place;
      if (core.g.scene.name === "game" && core.g.attract) core.setScene("attract"); // (from the demo: its title)
      beachAsked = true; umb.classList.add("busy");
      // the beach starts in mouse look (the author: "the most striking experience"), but by the time it's ready the click is too old for the
      // browser to hand the mouse over, unless it was a page that last let it go: so it's taken here for an instant and let go
      if (!(beach && beach.ready)) try { const r = umb.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch { /* ignore */ }
      if (beach) return;
      const el = document.createElement("iframe"); el.id = "beach"; el.setAttribute("aria-label", "Booze Elroy, on the beach"); /* (not a title: the browser shows that as a hover label) */ el.allow = "autoplay; fullscreen; gamepad; clipboard-write"; el.src = "/pluto/beach.html"; el.tabIndex = -1;
      const b = beach = { el, ready: false, win: () => el.contentWindow }, t0 = performance.now();
      const fail = () => { if (beach !== b) return; el.remove(); beach = null; beachAsked = false; umb.classList.remove("busy"); showToast("the beach is closed"); }; // (it couldn't be loaded: the title as it was, another click tries again)
      const look = () => { if (beach !== b) return; const s = b.win() && b.win().__shore; if (s) { s.ready.then(() => { b.ready = true; }, fail); return; } if (performance.now() - t0 > 60000) { fail(); return; } setTimeout(look, 150); };
      el.addEventListener("error", fail); setTimeout(() => { if (beach === b) { document.body.appendChild(el); look(); } }, 400); // (the sign up first, then the heavy work)
    }
    function openBeach() {
      beachAsked = false; umb.classList.remove("busy");
      const b = beach; b.el.classList.add("on"); beachOpening = true; paintSign(); // (the sign back in the picture, which is what's seen on the glass)
      b.win().__shore.open({ place: beachPlace, rect: titleRect, screen: () => R.screen, background: () => core.g.currentBackground,
        arrived() { atBeach = true; for (const k in down) down[k] = false; if (audio.ctx) audio.ctx.suspend().catch(() => {}); },
        // on the way back: this page is the title again before it's seen, with whatever changed out there (login, options, best scores)
        leaving() { const was = JSON.stringify(core.g.config); Object.assign(core.g.config, loadOptions() || {}); core.plainOnTracks(); if (JSON.stringify(core.g.config) !== was) core.applyLooks(); ACC.reread(); try { setOg(localStorage.getItem("booze-elroy-og") === "1"); } catch { /* ignore */ } syncLook(); core.setScene("attract", true); /* (from the top: left standing where it was, it could slip into its demo on the way) */ last = performance.now(); acc = 0; atBeach = false; },
        home() { beachOpening = false; b.el.classList.remove("on"); if (audio.ctx) audio.ctx.resume().catch(() => {}); window.focus(); } });
    }
    umb.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); audio.unlock(); }, true);
    umb.addEventListener("click", (e) => { e.preventDefault(); askBeach(); umb.blur(); });
    document.addEventListener("pointerlockchange", () => { if (document.pointerLockElement === umb) document.exitPointerLock(); });
    // B on the title (or its demo): the same (the author)
    window.addEventListener("keydown", (e) => { if (e.code !== "KeyB" || e.repeat || e.ctrlKey || e.metaKey || e.altKey || dialogOpen() || !umb.classList.contains("on")) return; e.preventDefault(); audio.unlock(); askBeach(); });
    window.__beach = { get up() { return atBeach; }, get at() { return beach; }, ask: askBeach }; // tests
    // the look: clean (false, the default since 2026-12-05, the author: it was the CRT) -> CRT (true) -> 1982 living-room TV ("tv") ->
    // vector monitor ("vector") -> discarded -> clean. The C key or the TV button
    // (between mute and fullscreen; phones have no C). Not an option on the Options page (env.crtKey); saved at once, into the player's
    // own settings even while an arena's / leaderboard's are borrowed
    const lookBtn = document.getElementById("look");
    const LOOK_NAMES = { true: "CRT", false: "clean", tv: "retro TV", vector: "vector", discarded: "discarded" };
    const syncLook = () => {
      lookBtn.title = "Visuals: " + LOOK_NAMES[core.g.config.crtEffect] + " (C to change)"; lookBtn.setAttribute("aria-label", lookBtn.title);
      audio.setRuin(core.g.config.crtEffect === "discarded"); // the discarded look's sound comes out of a dying speaker
    };
    function cycleLook() {
      const crt = core.g.config.crtEffect;
      core.g.config.crtEffect = crt === false ? true : crt === true ? "tv" : crt === "tv" ? "vector" : crt === "vector" ? "discarded" : false;
      saveOptions({ ...LB.ownSettings(), crtEffect: core.g.config.crtEffect });
      syncLook();
    }
    window.addEventListener("keydown", (e) => {
      if (CABINET || PANEL || dialogOpen() || core.g.scene.name === "nameEntry" || e.code !== "KeyC" || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault(); cycleLook();
    });
    // H calls the helicopter out on the 2027 maze, as it does in Pluto's city ("give me a shortcut key I can bring a helicopter out with", the owner)
    window.addEventListener("keydown", (e) => {
      if (CABINET || PANEL || e.repeat || dialogOpen() || core.g.scene.name === "nameEntry" || EL.active() || e.code !== "KeyH" || e.ctrlKey || e.metaKey || e.altKey) return;
      if (R.callChopper()) e.preventDefault();
    });
    lookBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); }, true);
    lookBtn.addEventListener("click", (e) => { e.preventDefault(); cycleLook(); lookBtn.blur(); });
    syncLook();
    // Options page tips (src/tips.js): the browser's own hover text on the option row under the mouse (what the option
    // does, and what its current value means)
    let tipRow = null, tipText = "", accTip = "";
    function syncTip() {
      const menu = core.optMenu;
      const tip = core.g.scene.name === "options" && tipRow ? BoozeTips.tipFor(menu[tipRow - 1]) : null;
      const t = accTip && R.accountBox() ? accTip : tip ? tip.text + (tip.value ? "\n\n" + tip.value : "") : "";
      if (t !== tipText) { tipText = t; canvas.title = t; }
    }

    // touch devices have no Esc key: a small button leaves the game / autoplay / sub-screens
    const escBtn = document.getElementById("esc");
    escBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); }, true);
    escBtn.addEventListener("click", (e) => { e.preventDefault(); if (elNaming) core.g.scene.keypressed("escape"); else if (EL.active()) EL.exit(); else core.keypressed("escape"); });
    window.addEventListener("blur", () => { for (const k in down) down[k] = false; });
    window.addEventListener("pointerdown", () => { audio.unlock(); primeVideo(); });

    // gamepad (standard mapping): d-pad -> arrows (held), A/start/B -> buttons
    const padPrev = {}, padDown = {};
    function pollPad() {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const held = { left: false, right: false, up: false, down: false };
      for (const p of pads) {
        if (!p) continue;
        const b = p.buttons;
        if (b[14] && b[14].pressed) held.left = true; if (b[15] && b[15].pressed) held.right = true;
        if (b[12] && b[12].pressed) held.up = true; if (b[13] && b[13].pressed) held.down = true;
        const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
        if (ax < -0.5) held.left = true; if (ax > 0.5) held.right = true; if (ay < -0.5) held.up = true; if (ay > 0.5) held.down = true;
        const names = { 0: "a", 1: "b", 9: "start" };
        for (const i in names) {
          const pr = b[i] && b[i].pressed;
          if (elNaming) { if (pr && !padPrev[i]) core.g.scene.gamepadpressed(names[i]); }
          else if (EL.active()) { const k = { a: "space", b: "escape", start: "p" }[names[i]]; if (pr && !padPrev[i]) EL.key(k, true); else if (!pr && padPrev[i]) EL.key(k, false); }
          else if (pr && !padPrev[i]) core.gamepadpressed(names[i]);
          padPrev[i] = pr;
        }
      }
      for (const d in held) {
        if (held[d] && !down[d]) { down[d] = true; padDown[d] = true; if (elNaming) core.g.scene.keypressed(d); else if (EL.active()) EL.key(d, true); else core.keypressed(d); }
        else if (!held[d] && padDown[d]) { down[d] = false; padDown[d] = false; if (EL.active() && !elNaming) EL.key(d, false); }
      }
    }

    let last = performance.now(), acc = 0;
    function frame(now) {
      if (poppedOut || atBeach) { // playing in the pop-out window, or on the beach: stand still (and stay quiet: a key press could wake the audio)
        if (audio.ctx && audio.ctx.state === "running") audio.ctx.suspend().catch(() => {});
        last = now; requestAnimationFrame(frame); return;
      }
      let dt = (now - last) / 1000; last = now;
      if (dt > 0.1) dt = 0.1;
      const pc = pace(); audio.setRate(pc);
      acc += dt * pc;
      const step = core.FIXED_DT;
      if (touchDir && ["playerUp", "ready", "dying", "caught", "gameover", "levelAnimation", "intermission1", "intermission2", "intermission3", "destroyed"].includes(core.g.mode)) setTouchDir(null);
      if (!dialogOpen()) pollPad();
      if (EL.active()) { // Elroids: the game stands still (no steps), only Elroids moves (or its name entry: that scene alone)
        if (elNaming) { while (acc >= step) { core.update(); acc -= step; } } else while (acc >= step) { EL.step(); acc -= step; }
        if (wantsFullBezel() !== fullBezel || (core.g.config && core.g.config.crtEffect) !== fitLook) fit();
        if (R.pickView(miniOn())) fit();
        rave.duck(true, false);
        if (elNaming) R.draw(); else R.drawWith(EL.draw, curMini && curMini.background);
        paintWide(); P.present(); paintSign(); cyberSound();
        escBtn.classList.add("on");
        requestAnimationFrame(frame); return;
      }
      // (a replay: its keys and presses fed in step by step, at 1x / 2x / 4x or paused)
      if (replay.playing()) acc = acc * replay.speed();
      if (pc < 1 && core.g.scene.name === "game" && core.g.mode === "normal" && !core.g.paused && !core.g.attract && !core.g.autoplay && !replay.playing()) slowed = true;
      while (acc >= step) { replay.beforeStep(); if (!rwd.update()) core.update(); rwd.record(); replay.afterStep(); acc -= step; } // a rewind playing back takes the frame
      LB.tick();
      if (wantsFullBezel() !== fullBezel || (core.g.config && core.g.config.crtEffect) !== fitLook) fit();
      if (raveWanted() !== rave.on()) { if (raveWanted()) rave.start(); else rave.stop(); } // maze style 27 picked or left
      { // darkstar's music: quiet for Mina's film and the pop-out; in a real game, only while Pac-Man is alive and playing (the
        // author, 2026-11-17: not over the opening jingle, READY, a death, ...; the eat-a-ghost / Suck / Blow stops keep it going)
        const g = core.g, real = g.scene.name === "game" && !g.attract && !g.autoplay;
        const live = (g.mode === "normal" || g.mode === "ateGhost" || g.mode === "vacuum" || g.mode === "push") && !g.paused;
        // and from the top the moment READY goes and Pac-Man sets off (a new life, a new board)
        if (real && g.mode === "normal" && (raveLastMode === "ready" || raveLastMode === "playerUp")) rave.restart();
        raveLastMode = g.mode;
        rave.duck(g.scene.name === "mina" || /intermission/i.test(g.mode || "") || poppedOut || (real && !live), real);
      }
      core.g.ogOn = replay && replay.playing() ? !replay.neat() : ogOn; // (the header's "og" while the original game is on, render.js; a replay as recorded)
      holdTitle();
      if (R.pickView(false)) fit(); // (a big maze on or off the screen in the normal look)
      R.draw(); paintWide(); P.present(); paintSign(); cyberSound(); // (paintWide first: cyber moves the game's place before it's drawn)
      { // no mouse cursor over the game while a real game is on (the author, 2026-12-04: never having to move it out of the way);
        // back for the menus, name entry, a replay and the hidden games; the top buttons keep theirs
        const g = core.g, hide = g.scene.name === "game" && !g.attract && !g.autoplay && !replay.playing() && !EL.active();
        if (hide !== cursorHidden) { cursorHidden = hide; stage.classList.toggle("playing", hide); } }
      if (fpsOn) {
        fpsFrames += 1;
        if (now - fpsAt >= 500) { if (fpsAt) fpsText = Math.round(fpsFrames * 1000 / (now - fpsAt)) + " fps"; fpsFrames = 0; fpsAt = now; }
        // and every character's tile (x,y), in its colour, during a game
        const g = core.g, q = R.quality(), rows = [fpsText + (q.level ? `  quality -${q.level}` : "")]; // (the governor turning extras down: render.js Q)
        if (g.scene.name === "game" && g.chars && g.chars.pac && !g.state.hideMaze) {
          const cm = core.getCurrentMaze();
          for (const name of ["pac", ...core.charKeys().filter((n) => n !== "pac")]) {
            const c = g.chars[name]; if (!c) continue;
            const [x, , y] = cm.getLoc(c);
            // (and its speed now, % of the arcade's full speed: tunnels, frightened, Elroy, eating; the author, 2026-11-16)
            const pct = typeof c.speed === "number" ? String(Math.round(c.speed * 100)).padStart(4) + "%" : "";
            rows.push(`<span style="color:${name === "pac" ? "#ffd400" : R.ghostColor(name)}">${name.padEnd(6)} ${String(x).padStart(2)},${String(y).padStart(2)}${pct}</span>`);
          }
        }
        if (g.scene.name === "game" && g.chars && g.chars.pac && !g.state.hideMaze && g.level) rows.push("", ...trainingRows(g));
        const html = rows.join("\n");
        if (html !== fpsHtml) { fpsEl.innerHTML = html; fpsHtml = html; }
      }
      escBtn.classList.toggle("on", core.g.scene.name !== "attract"); syncUmb();
      // achievements for what's on screen: a real game (not the demo / autoplay) just started with no ghosts; the
      // credits; intermission 3 (Mina's film) in a real game
      { const g = core.g, sn = g.scene.name, real = sn === "game" && !g.attract && !g.autoplay && !replay.playing(); // (a replay counts for nothing)
        if (real && lastScene !== "game" && g.config.ghostCount === 0) earned(["park"]);
        // without a scratch 1-3: past board 2 / 5 / 9 (where the intermissions come) with no life lost. By board, so
        // Pro Mode (no intermissions) counts too. These, pac-man fever and peer pressure: games started on level 1 only
        // (run.start)
        if (real && lastScene !== "game") run = { start: g.levelNumber, lives: null, scratched: false, level: g.levelNumber, maze: g.currentMaze };
        if (real && run) {
          if (run.lives === null) { if (g.mode === "normal") run.lives = g.lives; } // the lives on hand once play starts
          else { if (g.lives < run.lives) run.scratched = true; run.lives = g.lives; }
          if (run.start === 1 && !run.scratched && run.lives !== null) earned([[2, "scratch"], [5, "scratch2"], [9, "scratch3"]].filter(([b]) => g.levelNumber > b).map(([, id]) => id));
          if (run.start === 1 && g.levelNumber > 21) earned(["fever"]); // pac-man fever: past the ninth key board (21)
          // elephantine memory: a large maze (bigger than the arcade's 28x31: the Jr. mazes, large1) completed on
          // Blindfold: Blackout; noticed as the next board starts, from the maze the last one was played on
          if (g.levelNumber > run.level) {
            const m = core.maze.getMaze(run.maze);
            if (g.config.afterDark === 5 && m && (m.w > 28 || m.h > 31)) earned(["elephant"]);
            run.level = g.levelNumber;
          }
          run.maze = g.currentMaze;
        }
        // peer pressure: the martini (the bonus on boards 9 and 10, "galaxian" in the data) eaten in a real game
        const fruitNow = real && !!g.fruitScoreTimer;
        if (fruitNow && !fruitShown && run && run.start === 1 && g.level && g.level.fruit && g.level.fruit.name === "galaxian") earned(["martini"]);
        fruitShown = fruitNow;
        if (real && lastScene !== "game") { // one week chip: a game on 7 days in a row (the player's own calendar); every
          // game is logged for the activity page, with its settings (and starting level when it isn't 1) and arena
          const d = new Date(), p2 = (n) => String(n).padStart(2, "0");
          const settings = (ogOn ? "OG  " : "") /* (OG ELROY games: the activity page's OG log) */ + LB.summary(200).join("  ") + (g.config.startingLevel > 1 ? "  starting level " + g.config.startingLevel : "");
          const ar = LB.inArena() && LB.currentArena();
          ACC.playedOn(d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()), settings, ar ? ar.name : null).then((n) => { if (n >= 7) earned(["streak"]); });
        }
        if (sn === "credits" && lastScene !== "credits") earned(["respects"]);
        // dedication: Mina's film, however it's reached (a game from any level, or the "mina" cheat); the author just
        // wants people to see her
        if ((real && g.mode === "intermission3") || (sn === "mina" && lastScene !== "mina")) earned(["dedication"]);
        if (held.length && !livePlay()) { const h = held; held = []; showUnlocked(h); }
        lastScene = sn; }
      if (core.g.scene.name !== "profile") hideTip();
      syncTip();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    document.getElementById("loading").remove();
  }
  start().catch((e) => { console.error(e); const l = document.getElementById("loading"); if (l) l.textContent = "Error: " + e.message; });
})();
