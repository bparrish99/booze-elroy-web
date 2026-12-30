// WAKING UP in the motel bed: how booze-elroy.com opens (the owner, 2026-12-30: "just a strange room with no context"). Black while the room is made; then your eyes, heavy, all but shut, the room a blur
// behind the lids. The browser gives no sound and no mouse until a click or a key, so that is what opens them. No title, no instructions; only after a good while, faintly: "wake up".
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (v) => v * v * (3 - 2 * v);
const OPENS = [[0, 0.1], [0.35, 0], [0.8, 0], [1.7, 0.42], [2.15, 0.36], [2.5, 0], [2.75, 0], [4.4, 1]]; /* (seconds, how far open: shut, a first look, a slow blink, awake) */
export function makeWaking(canvas, go) { // go(): the click itself (sound, the mouse), called right in it
  const el = document.createElement("div"); el.id = "waking"; el.style.cssText = "position:fixed;inset:0;z-index:40;overflow:hidden;cursor:default;background:#000";
  const lids = [1, -1].map((s) => { const d = document.createElement("div"); d.style.cssText = `position:absolute;left:-30vw;width:160vw;height:90vh;${s > 0 ? "bottom:50%;border-radius:0 0 50% 50%/0 0 16vh 16vh" : "top:50%;border-radius:50% 50% 0 0/12vh 12vh 0 0"};background:#000;box-shadow:0 0 7vh 5vh #000;will-change:transform`; el.appendChild(d); return d; });
  const word = document.createElement("div"); word.textContent = "wake up"; word.style.cssText = "position:absolute;left:0;right:0;bottom:16vh;text-align:center;font:italic 19px/1 Georgia,serif;letter-spacing:.14em;color:#8d8a86;opacity:0;transition:opacity 3s"; el.appendChild(word); document.body.appendChild(el);
  let st = "dark", t = 0, asked = false, prev = performance.now(), blur = -1; const ph = Math.random() * 9;
  const show = (k) => { lids[0].style.transform = `translateY(${-(k * 74).toFixed(2)}vh)`; lids[1].style.transform = `translateY(${(k * 74).toFixed(2)}vh)`; };
  const soft = (b) => { b = Math.round(b * 4) / 4; if (b !== blur) { blur = b; canvas.style.filter = b > 0 ? `blur(${b}px)` : ""; } };
  const poke = () => { if (asked) return; asked = true; word.style.transition = "opacity .3s"; word.style.opacity = 0; go(); if (st === "doze") { st = "waking"; t = 0; } };
  const onKey = (e) => { if (st === "waking" || e.ctrlKey || e.metaKey || e.altKey || /^(F\d+|Shift|Control|Alt|Meta|Tab)/.test(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) poke(); };
  const onDown = (e) => { e.preventDefault(); e.stopImmediatePropagation(); poke(); };
  addEventListener("keydown", onKey, true); el.addEventListener("pointerdown", onDown); show(0);
  const api = { poke, get done() { return st === "awake"; }, get st() { return st; }, ready() { if (st !== "dark") return; el.style.background = "none"; soft(7); st = asked ? "waking" : "doze"; t = 0; } };
  const end = () => { st = "awake"; soft(0); el.remove(); removeEventListener("keydown", onKey, true); };
  const frame = (now) => { if (st === "awake") return; requestAnimationFrame(frame); const dt = Math.min(0.05, (now - prev) / 1000); prev = now; if (st === "dark") return; t += dt;
    if (st === "doze") { const up = ease(clamp((t - 0.6) / 3, 0, 1)), a = Math.sin(t * 0.52 + ph) + 0.6 * Math.sin(t * 0.83 + ph * 2); show(up * clamp(0.105 + 0.05 * a, 0, 0.2)); if (t > 9 && !asked) word.style.opacity = 0.75; return; }
    let i = 1; while (i < OPENS.length - 1 && t > OPENS[i][0]) i++; const [a, p] = OPENS[i - 1], [b, q] = OPENS[i], k = p + (q - p) * ease(clamp((t - a) / (b - a), 0, 1)); show(k); soft(7 * (1 - ease(clamp((t - 0.9) / 3.2, 0, 1)))); if (t > OPENS.at(-1)[0]) end(); };
  requestAnimationFrame(frame); return api;
}
