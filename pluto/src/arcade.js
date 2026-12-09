// The machine in the bar's back room: booze-elroy.com itself (the owner, 2026-12-08: "the only place I want to play the game"): its own page, login, options, boards and all.
// Walking about, its picture is on the glass; stepped up to, the page itself sits exactly over the glass.
const LOUD = 0.3; // (no louder than a machine in a bar: the owner; its own volume still works on top)
export function makeArcade({ full, leave, pads, playing }) {
  const el = document.createElement("iframe"), gl = document.createElement("div"), win = () => el.contentWindow, g = () => win().__core.g; let ready = false, held = false, on = false, box = "", wait = [], live = true;
  el.id = "arcade"; gl.id = "arcglass"; el.title = "Booze Elroy"; el.tabIndex = -1; el.allow = "fullscreen; gamepad; autoplay; clipboard-write"; el.src = import.meta.env.DEV ? "/play/" : "/"; document.getElementById("view").after(el, gl);
  const dialog = () => !!win().document.querySelector("dialog[open]"), inGame = () => g().scene.name === "game" && !g().autoplay && !g().attract;
  el.addEventListener("load", () => { const w = win(); if (!w.__core || !w.__R) { console.error("arcade: no game"); return; } ready = true; w.document.body.classList.add("popout"); w.document.head.insertAdjacentHTML("beforeend", "<style>#popout,#pop,#popbtn{display:none!important}</style>"); if (w.__level) w.__level(on ? LOUD : 0); Object.defineProperty(w.navigator, "getGamepads", { value: pads, configurable: true });
    const raf = w.requestAnimationFrame.bind(w); wait = []; w.requestAnimationFrame = (f) => (live ? raf(f) : (wait.push(f), 0)); // (outside the bar it stands still)
    w.addEventListener("keydown", (e) => { if (!playing() || e.ctrlKey || e.metaKey || e.altKey || dialog()) return; const s = g().scene.name, stop = () => { e.preventDefault(); e.stopImmediatePropagation(); }; if (e.code === "KeyF" && s !== "nameEntry") { stop(); if (!e.repeat) full(); } else if (e.code === "Tab" || (e.code === "Escape" && s === "attract" && !(w.__elroids && w.__elroids.active()) && !(w.__invaders && w.__invaders.active()) && !(w.__lastcall && w.__lastcall.active()))) { stop(); if (!e.repeat) leave(); } }, true); if (on) api.focus(); });
  const api = { el, win, get ready() { return ready; }, screen: () => (ready ? win().__R.screen : null), focus() { el.focus(); win().focus(); },
    run(v) { live = v; if (!ready) return; if (v) { const q = wait; wait = []; for (const f of q) win().requestAnimationFrame(f); } },
    play() { on = true; if (!ready) return; win().__level?.(LOUD); if (held) { if (inGame() && g().paused) win().__core.keypressed("p"); held = false; } api.focus(); },
    leave() { on = false; if (!ready) return; if (inGame() && !g().paused) { win().__core.keypressed("p"); held = true; } win().__level?.(0); },
    place(r, show) { const b = [r.x, r.y, r.w, r.h].map(Math.round).join(); if (b !== box) { box = b; const [x, y, w, h] = b.split(","); for (const o of [el, gl]) o.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; } el.classList.toggle("on", show); gl.classList.toggle("on", show); } };
  return api;
}
