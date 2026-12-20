// THE ATTRACT MODE (the owner, 2026-12-20; pluto/NOTES.md "THE ATTRACT MODE"): the secret word DEMO, typed out here, and a slow camera drifts through the places on
// its own, "suitable for a demo, screensaver, sleep video": a while swooping round one place, then another, in random order (never the same one twice running),
// each with its own sounds; slow fades through black between them (hiding the loads); nothing on screen; any key, click or pad button ends it, back where you were.
// The paths are laid by hand (a free camera would fly through rock): beach-local metres (x along the shore, z out to sea), the lake's in its own a / c / y
// (lakeshape.js: a in past the fall, c across, checked clear of its rock in node), the museum's in the hall's own.
// Piece one (2026-12-20): the places on this page: the beach, the island, behind the big fall, the museum's great hall. Charon's side comes next.
import * as THREE from "three";
import { tunC, SEA, frameOf, LSPOT } from "./lakeshape.js";
import { HALL } from "./greathallgeo.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const FADE_OUT = 3, FADE_IN = 3.5, SETTLE = 0.8; /* (seconds: down to black, up from it, and a moment rendering in the dark first so the new place's shaders are ready) */

// a smooth path through waypoints [x, y, z, tx, ty, tz] (where the camera is, what it looks at), walked at an even pace by its length, easing in and out
function pathOf(W, secs, hold = 0) {
  const cr = (i, t, k) => { const p0 = W[Math.max(0, i - 1)][k], p1 = W[i][k], p2 = W[Math.min(W.length - 1, i + 1)][k], p3 = W[Math.min(W.length - 1, i + 2)][k]; return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t); };
  const at = (u) => { const f = clamp(u, 0, 1) * (W.length - 1), i = Math.min(W.length - 2, Math.floor(f)), t = f - i; return [0, 1, 2, 3, 4, 5].map((k) => cr(i, t, k)); };
  const N = 1200, len = [0]; let prev = at(0); for (let j = 1; j <= N; j++) { const p = at(j / N); len.push(len[j - 1] + Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2])); prev = p; }
  const L = len[N], R = 0.14; /* (the first and last 14% of the time spent speeding up and slowing down) */
  const dist = (x) => { const v = 1 / (1 - R); if (x < R) return v * x * x / (2 * R); if (x > 1 - R) { const y = 1 - x; return 1 - v * y * y / (2 * R); } return v * (x - R / 2); };
  return { secs: secs + hold, L, at(time) { const d = dist(clamp(time / secs, 0, 1)) * L; let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (len[m] < d) lo = m; else hi = m; } const q = len[hi] > len[lo] ? (d - len[lo]) / (len[hi] - len[lo]) : 0; return at((lo + q) / N); } };
}

export function makeAttract(S) { // S: the beach page's hooks (shore.js): B, OFF, camera, load(place) -> promise, enter(place) (in the dark), frame(place, dt), save(), restore(saved)
  const { camera, OFF } = S, B = S.B, V = new THREE.Vector3();
  const black = document.createElement("div"); black.style.cssText = "position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:50;transition:none"; document.body.appendChild(black);
  const fall = frameOf(B.fallAt), lakeAt = ([a, c, y]) => { const [x, z] = fall.toXZ(a, c); return [x + OFF.x, y, z + OFF.z]; };

  // ---- the places' paths (world coordinates)
  const beachW = (pts) => pts.map(([x, y, z, tx, ty, tz]) => [x + OFF.x, y, z + OFF.z, tx + OFF.x, ty, tz + OFF.z]);
  const PLACES = {
    // the cove: in from the sea past the pier's end, along the water's edge by the panel, round the seaward side of the coaster and up, looking back over it all
    beach: () => pathOf(beachW([[70, 3.5, 230, 0, 4, 20], [48, 3.5, 140, -9, 6, 32], [58, 6, 84, -9, 7, 32], [16, 7.5, 54, -15, 6, 30], [-25, 5, 62, -85, 9, 48], [-80, 15, 108, -90, 9, 45], [-150, 24, 118, -60, 6, 38], [-120, 42, 210, 0, 4, 40]]), 170),
    // the island: once round most of it, high and slow, the museum in the middle of the view
    island: () => { const I = { x: -140, z: 640 }, W = []; for (let k = 0; k <= 8; k++) { const a = -0.25 * Math.PI + k * (1.35 * Math.PI) / 8, r = 205 - 30 * Math.sin(k / 8 * Math.PI), h = 16 + 22 * Math.sin(k / 8 * Math.PI); W.push([I.x + Math.sin(a) * r, h, I.z - Math.cos(a) * r, I.x, 10, I.z]); } return pathOf(beachW(W), 170); },
    // behind the big fall: the last bend of the tunnel at a rower's height, out into the cavern, a long slow loop high among its lights, and down onto
    // THE PICTURE's own spot at the far end, where the lights come together as the maze and its five; held there a while
    lake: () => { const P = []; for (let a = 88; a <= 112; a += 8) P.push([a, tunC(a), SEA + 1.5]); const nT = P.length; /* (from just before the tunnel opens into the cavern, not the fall: the owner, 2026-12-20) */ P.push([126, 2, 2.5], [165, -14, 8], [230, 5, 14], [300, 12, 19], [370, 28, 17], [430, 62, 11], [490, 78, 6], [475, 55, 2.4], [LSPOT.a, LSPOT.c, LSPOT.y]);
      const W = P.map((p, i) => { const q = P[Math.min(P.length - 1, i + 2)], w = lakeAt(p), t = lakeAt(q); return [...w, t[0], i < nT ? w[1] + 0.2 : t[1], t[2]]; }); /* (looking two waypoints on: round the tunnel's bends before you reach them) */
      const sp = S.spot(), end = W[W.length - 1]; end[3] = end[0] + sp.f.x * 30; end[4] = end[1] + sp.f.y * 30; end[5] = end[2] + sp.f.z * 30; W[W.length - 2][3] = end[3]; W[W.length - 2][4] = end[4]; W[W.length - 2][5] = end[5];
      return pathOf(W, 165, 25); },
    // the museum's great hall: in at the front doors, then slowly round the statue in the middle, the displays going by on the walls behind it
    museum: () => { const W = [[HALL.x0 + 1.2, 2.0, HALL.zc, HALL.xc, 2.6, HALL.zc]]; for (let k = 0; k <= 9; k++) { const a = Math.PI + 0.5 + k * 0.72, r = 7.5 - 1.2 * Math.sin(k / 9 * Math.PI); W.push([HALL.xc + Math.cos(a) * r, 2.2 + 2.6 * Math.sin(k / 9 * Math.PI), HALL.zc + Math.sin(a) * r, HALL.xc, 2.8, HALL.zc]); } return pathOf(W, 170); },
  };
  const NAMES = Object.keys(PLACES);

  let on = false, loaded = null, place = null, path = null, t = 0, phase = "", ph = 0, next = null, saved = null, last = null, stopping = false;
  const pick = () => { const c = NAMES.filter((n) => n !== last); return c[Math.floor(Math.random() * c.length)]; };
  /* (the next place is loaded while this one still shows; it's swapped in only once the screen is black) */
  function go(name) { next = name; loaded = null; S.load(name).then(() => { if (on && next === name) loaded = name; }).catch((e) => { console.error(e); if (on && next === name) { last = name; go(pick()); } }); }
  function arrive() { const name = loaded; loaded = null; next = null; S.enter(name); place = name; last = name; path = PLACES[name](); t = 0; phase = "settle"; ph = 0; }

  function view(dt) { const p = path.at(t), isle = place === "beach" || place === "island"; let y = p[1]; if (isle) y = Math.max(y, B.sandH(p[0] - OFF.x, p[2] - OFF.z) + 2.5); camera.position.set(p[0], y, p[2]); camera.up.set(0, 1, 0); camera.lookAt(V.set(p[3], p[4], p[5])); if (camera.fov !== 62) { camera.fov = 62; camera.updateProjectionMatrix(); } }

  return {
    get on() { return on; }, get place() { return place; },
    start(only) { if (on) return; on = true; stopping = false; saved = S.save(); last = null; black.style.opacity = 0; phase = "out"; ph = 0; place = saved.where; path = null; document.documentElement.classList.add("nocursor"); go(only || pick()); },
    stop() { if (!on || stopping) return; stopping = true; phase = "out"; ph = +black.style.opacity || 0; /* (down to black from wherever it's got to, then back where you were) */ },
    // dev: straight to a place, t seconds in
    jump(name, at = 0) { if (!on) this.start(name); else { phase = "out"; ph = 1; go(name); } const w = () => { if (place === name && path) { t = at; phase = "run"; black.style.opacity = 0; } else setTimeout(w, 100); }; w(); },
    frame(dt) {
      if (path) { t += dt; view(dt); } S.frame(place, dt);
      if (phase === "out") { ph += dt / FADE_OUT; const k = Math.min(1, ph); black.style.opacity = Math.max(k, +black.style.opacity || 0).toFixed(3); 
        if (ph >= 1) { if (stopping) { on = false; stopping = false; path = null; place = null; next = null; S.restore(saved); document.documentElement.classList.remove("nocursor"); black.style.transition = "opacity 1200ms"; black.style.opacity = 0; setTimeout(() => { black.style.transition = "none"; }, 1300); return; } phase = "wait"; } }
      else if (phase === "wait") { black.style.opacity = 1; if (loaded) arrive(); }
      else if (phase === "settle") { black.style.opacity = 1; ph += dt / SETTLE; if (ph >= 1) { phase = "in"; ph = 0; } }
      else if (phase === "in") { ph += dt / FADE_IN; black.style.opacity = (1 - smooth(ph)).toFixed(3); if (ph >= 1) phase = "run"; }
      else if (phase === "run" && path && t >= path.secs - FADE_OUT) { phase = "out"; ph = 0; go(pick()); }
    },
  };
}
