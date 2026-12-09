// The machine in the bar's back room: booze-elroy.com itself (the owner, 2026-12-08: "the only place I want to play the game"): its own page, login, options, boards and all.
// Walking about, its picture is on the glass; stepped up to, the page itself sits exactly over the glass.
// A machine, not the site (the owner, 2026-12-09): ?cabinet locks its look (no background, the default maze style: the game's own hook, which
// leaves the player's saved looks alone), and playing it is the rock's list of game modes, no title or options; logins and boards as ever.
// Stepped up, the picture stays the glass's own, as seen walking about (seamless: the owner); the page lies over it unseen, for the mouse
// and its dialogs (login), shrunk by the glass's zoom so a click lands where the picture shows it.
const LOUD = 0.3; // (no louder than a machine in a bar: the owner; its own volume still works on top)
export function makeArcade({ full, leave, pads, playing }) {
  const el = document.createElement("iframe"), gl = document.createElement("div"), win = () => el.contentWindow, g = () => win().__core.g; let ready = false, held = false, on = false, box = "", wait = [], live = true, last = "";
  el.id = "arcade"; gl.id = "arcglass"; el.title = "Booze Elroy"; el.tabIndex = -1; el.allow = "fullscreen; gamepad; autoplay; clipboard-write"; el.src = import.meta.env.DEV ? "/play/?cabinet" : "/?cabinet"; document.getElementById("view").after(el, gl);
  const dialog = () => !!win().document.querySelector("dialog[open]"), inGame = () => g().scene.name === "game" && !g().autoplay && !g().attract;
  el.addEventListener("load", () => { const w = win(); if (!w.__core || !w.__R) { console.error("arcade: no game"); return; } ready = true; w.document.body.classList.add("popout"); w.document.head.insertAdjacentHTML("beforeend", "<style>#popout,#pop,#popbtn{display:none!important}html,body{background:transparent!important}#screen,#bezel,#loading{opacity:0!important}</style>");
    const f = w.fetch; w.fetch = (u, ...a) => /\/api\/account\/picks$/.test(String(u)) ? f(u, ...a).then(async (r) => { const d = await r.json(); for (const p of d.picks || []) if (/^best game ever$/i.test(p.name)) p.name = "PAC-MAN"; return new Response(JSON.stringify(d), { status: r.status }); }) : f(u, ...a); w.__acc?.loadPicks(); /* ("BEST GAME EVER" is "PAC-MAN" here, as on the rock: the owner) */ if (w.__level) w.__level(on ? LOUD : 0); Object.defineProperty(w.navigator, "getGamepads", { value: pads, configurable: true });
    const raf = w.requestAnimationFrame.bind(w); wait = []; w.requestAnimationFrame = (f) => (live ? raf(f) : (wait.push(f), 0)); // (outside the bar it stands still)
    w.addEventListener("keydown", (e) => { if (!playing() || e.ctrlKey || e.metaKey || e.altKey || dialog()) return; const s = g().scene.name, stop = () => { e.preventDefault(); e.stopImmediatePropagation(); }; if (e.code === "KeyF" && s !== "nameEntry") { stop(); if (!e.repeat) full(); } else if (e.code === "Tab" || (e.code === "Escape" && s === "attract" && !(w.__elroids && w.__elroids.active()) && !(w.__invaders && w.__invaders.active()) && !(w.__lastcall && w.__lastcall.active()))) { stop(); if (!e.repeat) leave(); } }, true); if (on) api.focus(); });
  const list = () => { const c = win().__core; c.setScene("picks"); const s = c.g.scene; if (s.pared) return; s.pared = true; const build = s.build; s.title = () => "select game mode"; s.build = function () { build.call(this); this.decor = this.decor.filter((d) => d.y < 22); }; s.build(); }; // (just the names, as on the rock)
  const keep = () => { // in play, only the list, its games and what they lead to (boards, name entry, the profile); Esc on the list steps back
    const n = g().scene.name, was = last; last = n; if (!on || !playing() || dialog()) return;
    if (n === "attract") { if (was === "picks") leave(); else list(); } else if (n === "game" ? g().autoplay || g().attract : !/^(mina|picks|leaderboard|nameEntry|profile)$/.test(n)) list(); };
  const api = { el, win, get ready() { return ready; }, screen: () => (ready ? win().__R.screen : null), focus() { el.focus(); win().focus(); },
    run(v) { live = v; if (!ready) return; if (v) { const q = wait; wait = []; for (const f of q) win().requestAnimationFrame(f); } },
    play() { on = true; if (!ready) return; win().__level?.(LOUD); if (held && inGame()) { if (g().paused) win().__core.keypressed("p"); } else if (!inGame() && !/^(picks|leaderboard|nameEntry|profile)$/.test(g().scene.name)) list(); held = false; last = g().scene.name; api.focus(); },
    leave() { on = false; if (!ready) return; if (inGame() && !g().paused) { win().__core.keypressed("p"); held = true; } win().__level?.(0); },
    place(r, show) { if (ready) keep(); const k = 1 / 1.02, b = [r.x + r.w * (1 - k) / 2, r.y + r.h * (1 - k) / 2, r.w * k, r.h * k].map(Math.round).join(); /* (machine.js machineGlass: the picture drawn 2% larger) */ if (b !== box) { box = b; const [x, y, w, h] = b.split(","); for (const o of [el, gl]) o.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; } el.classList.toggle("on", show); } };
  return api;
}
