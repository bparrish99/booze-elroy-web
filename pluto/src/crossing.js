// The portal joins two pages (the owner, 2026-12-13): the beach and its museum (beach.html, shore.js) and everything out in space (index.html, main.js). Whichever
// you started in keeps the other in a frame over itself, loaded as you come near the portal, and hands you over in the flash of stepping through. Each side has
// { ready, arrive() } on its window (__shore / __pluto): ready when it can be seen, arrive() as you step out of the portal there.
export const DEV = import.meta.env.DEV;
export function makeOther(page, name) {
  const el = document.createElement("iframe"); el.setAttribute("aria-label", "Booze Elroy"); /* (not a title: arcade.js) */ el.tabIndex = -1; el.allow = "autoplay; fullscreen; gamepad; clipboard-write"; el.src = import.meta.env.BASE_URL + page;
  el.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;z-index:30;opacity:0;pointer-events:none;color-scheme:normal;background:#000"; document.body.appendChild(el);
  const api = { el, up: false, win: () => el.contentWindow, show() { api.up = true; el.style.opacity = 1; el.style.pointerEvents = "auto"; el.contentWindow.focus(); el.contentWindow[name].arrive(); }, hide() { api.up = false; el.style.opacity = 0; el.style.pointerEvents = "none"; window.focus(); } };
  api.ready = new Promise((ok, no) => { const t0 = performance.now(), look = () => { const s = el.contentWindow && el.contentWindow[name]; if (s) s.ready.then(ok, no); else if (performance.now() - t0 > 90000) no(new Error("crossing: " + page)); else setTimeout(look, 100); }; el.addEventListener("error", no); look(); });
  api.ready.catch(() => el.remove()); return api;
}
