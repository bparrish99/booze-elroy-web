// THE ATTRACT MODE (the owner, 2026-12-20; pluto/NOTES.md "THE ATTRACT MODE"): the secret word DEMO, typed out here, and a slow camera drifts through the places on
// its own, "suitable for a demo, screensaver, sleep video": a while swooping round one place, then another, in random order (never the same one twice running),
// each with its own sounds; slow fades through black between them (hiding the loads); nothing on screen; any key, click or pad button ends it, back where you were.
// The paths are laid by hand (a free camera would fly through rock): beach-local metres (x along the shore, z out to sea), the lake's in its own a / c / y
// (lakeshape.js: a in past the fall, c across, checked clear of its rock in node), the museum's in the hall's own.
// Piece one (2026-12-20): the places on this page: the beach, the island, behind the big fall, the museum's great hall. Charon's side comes next.
// Each visit is one short shot (~18 s, the owner: "more like 15-20 seconds"), picked from the place's few, never the same shot twice running.
import * as THREE from "three";
import { tunC, SEA, frameOf, LSPOT } from "./lakeshape.js";
import { HALL } from "./greathallgeo.js";
import { path as MAZE, T } from "./mazehallgeo.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

// the maze's straight corridors (the museum's walk-through, the city's streets: the same pac maze, flooded from Pac-Man's start), min tiles or longer, [first tile, last tile]
export function straightRuns(min) { const open = new Set(MAZE.map(([i, j]) => i + "," + j)), runs = []; for (const [di, dj] of [[1, 0], [0, 1]]) for (const [i, j] of MAZE) { if (open.has((i - di) + "," + (j - dj))) continue; let n = 0; while (open.has((i + di * (n + 1)) + "," + (j + dj * (n + 1)))) n++; if (n >= min) runs.push([[i, j], [i + di * n, j + dj * n]]); } return runs; }

// the secret word, on either page: D and E also walk and act there, so an E straight after a tapped D (not one held to walk) and the M after it are held back
// (on the beach's daybed E would start the panel's game); returns a keydown handler for the capture phase
export function wordWatch(ok, go, held) { let typed = "", at = 0; return (e) => { if (e.repeat || e.key.length !== 1 || !ok()) return; const now = performance.now(), c = e.key.toLowerCase(); if (now - at > 1200) typed = ""; typed = (typed + c).slice(-4); at = now;
  if (typed === "demo") { typed = ""; e.stopImmediatePropagation(); go(); return; } if ((c === "e" && typed.endsWith("de")) || (c === "m" && typed.endsWith("dem"))) { if (!held()) e.stopImmediatePropagation(); } }; }
const FADE_OUT = 1.4, FADE_IN = 1.4, SETTLE = 0.5; /* (seconds: down to black, up from it, and a moment rendering in the dark first so the new place's shaders are ready) */

// a smooth path through waypoints [x, y, z, tx, ty, tz] (where the camera is, what it looks at), walked at an even pace by its length, easing in and out
function pathOf(W, secs, hold = 0) {
  const cr = (i, t, k) => { const p0 = W[Math.max(0, i - 1)][k], p1 = W[i][k], p2 = W[Math.min(W.length - 1, i + 1)][k], p3 = W[Math.min(W.length - 1, i + 2)][k]; return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t); };
  const at = (u) => { const f = clamp(u, 0, 1) * (W.length - 1), i = Math.min(W.length - 2, Math.floor(f)), t = f - i; return [0, 1, 2, 3, 4, 5].map((k) => cr(i, t, k)); };
  const N = 1200, len = [0]; let prev = at(0); for (let j = 1; j <= N; j++) { const p = at(j / N); len.push(len[j - 1] + Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2])); prev = p; }
  const L = len[N], R = 0.1; /* (the first and last 10% of the time spent speeding up and slowing down; the pace "a little more eye-catching", not a roller coaster: the owner, 2026-12-20) */
  const dist = (x) => { const v = 1 / (1 - R); if (x < R) return v * x * x / (2 * R); if (x > 1 - R) { const y = 1 - x; return 1 - v * y * y / (2 * R); } return v * (x - R / 2); };
  return { secs: secs + hold, L, at(time) { const d = dist(clamp(time / secs, 0, 1)) * L; let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (len[m] < d) lo = m; else hi = m; } const q = len[hi] > len[lo] ? (d - len[lo]) / (len[hi] - len[lo]) : 0; return at((lo + q) / N); } };
}

export function makeAttract(S) { // S: the beach page's hooks (shore.js): B, OFF, camera, load(place) -> promise, enter(place) (in the dark), frame(place, dt), save(), restore(saved)
  const { camera, OFF } = S, B = S.B, V = new THREE.Vector3();
  const black = document.createElement("div"); black.style.cssText = "position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:50;transition:none"; document.body.appendChild(black);
  const fall = frameOf(B.fallAt), lakeAt = ([a, c, y]) => { const [x, z] = fall.toXZ(a, c); return [x + OFF.x, y, z + OFF.z]; };

  // ---- the places' shots (world coordinates): several short ones each, one picked at random a visit ("more like 15-20 seconds" a scene, and quicker: the owner, 2026-12-20)
  const beachW = (pts) => pts.map(([x, y, z, tx, ty, tz]) => [x + OFF.x, y, z + OFF.z, tx + OFF.x, ty, tz + OFF.z]), rnd = (a, b) => a + Math.random() * (b - a);
  /* (the lake's whole route, from just before the tunnel opens into the cavern (not the fall: the owner, 2026-12-20), looking two waypoints on, round its bends before you reach them; then cut into shots) */
  const lakeRoute = () => { const P = []; for (let a = 88; a <= 112; a += 8) P.push([a, tunC(a), SEA + 1.5]); const nT = P.length; P.push([126, 2, 2.5], [165, -14, 8], [230, 5, 14], [300, 12, 19], [370, 28, 17], [430, 62, 11], [490, 78, 6], [475, 55, 2.4], [LSPOT.a, LSPOT.c, LSPOT.y]);
    const W = P.map((p, i) => { const q = P[Math.min(P.length - 1, i + 2)], w = lakeAt(p), t = lakeAt(q); return [...w, t[0], i < nT ? w[1] + 0.2 : t[1], t[2]]; });
    const sp = S.spot(), end = W[W.length - 1]; end[3] = end[0] + sp.f.x * 30; end[4] = end[1] + sp.f.y * 30; end[5] = end[2] + sp.f.z * 30; for (const k of [3, 4, 5]) W[W.length - 2][k] = end[k]; return W; };
  /* (the maze's straight corridors 9 tiles or longer, [first tile, last tile]) */
  const mazeRuns = straightRuns(8);
  const SHOT = 18; /* (seconds a scene, fades included) */
  const PLACES = {
    beach: [ /* (in from the sea to the pier's end; along the water past the panel; round the seaward side of the coaster to the lighthouse; pulling back off the lighthouse; across to the big fall; rising off the cove) */
      () => pathOf(beachW([[90, 4, 260, 0, 4, 20], [50, 4, 140, -9, 6, 32], [58, 6, 84, -9, 7, 32]]), SHOT),
      () => pathOf(beachW([[75, 6, 105, -9, 7, 32], [16, 7.5, 54, -15, 6, 30], [-25, 5, 62, -85, 9, 48]]), SHOT),
      () => pathOf(beachW([[-25, 5, 62, -85, 9, 48], [-80, 15, 108, -90, 9, 45], [-170, 22, 110, -196, 25, 62]]), SHOT),
      () => pathOf(beachW([[-170, 22, 110, -196, 25, 62], [-120, 40, 200, -196, 30, 62], [-40, 50, 240, -100, 10, 60]]), SHOT),
      () => pathOf(beachW([[0, 55, 230, 110, 20, 46], [45, 18, 85, 110, 12, 46], [5, 30, 45, -40, 5, 30]]), SHOT),
      () => pathOf(beachW([[5, 30, 45, -40, 5, 30], [-20, 45, 140, -30, 5, 20], [-30, 60, 220, -30, 5, 20]]), SHOT)],
    island: [ /* (an arc of the way round it from anywhere, swinging in or out, climbing or sinking, the museum in the middle of the view) */
      () => { const I = { x: -140, z: 640 }, a0 = rnd(0, 2 * Math.PI), dir = Math.random() < 0.5 ? 1 : -1, r0 = rnd(150, 220), r1 = rnd(150, 220), h0 = rnd(10, 40), h1 = rnd(10, 40), W = [];
        for (let k = 0; k <= 4; k++) { const f = k / 4, a = a0 + dir * 1.2 * f, r = r0 + (r1 - r0) * f, h = h0 + (h1 - h0) * f; W.push([I.x + Math.sin(a) * r, h, I.z - Math.cos(a) * r, I.x, 10, I.z]); } return pathOf(beachW(W), SHOT); }],
    lake: [ /* (out of the tunnel into the cavern; high among its lights, two ways on; never near THE PICTURE's spot) */
      () => pathOf(lakeRoute().slice(0, 6), SHOT), () => pathOf(lakeRoute().slice(5, 8), SHOT), () => pathOf(lakeRoute().slice(7, 10), SHOT)], /* (no shot onto THE PICTURE's spot: it gave the puzzle away (the owner, 2026-12-20: "don't spoil the witness puzzles", "the cavern just showed me the game")) */
    museum: [ /* (in at the front doors toward the statue; or an arc round it from anywhere, rising or dipping, the displays going by on the walls behind) */
      () => pathOf([[HALL.x0 + 1.2, 2.0, HALL.zc, HALL.xc, 2.6, HALL.zc], [HALL.x0 + 6, 2.6, HALL.zc - 1.5, HALL.xc, 2.8, HALL.zc], [HALL.xc - 7, 3.4, HALL.zc - 4, HALL.xc, 2.8, HALL.zc]], SHOT),
      () => { const a0 = rnd(0, 2 * Math.PI), dir = Math.random() < 0.5 ? 1 : -1, r0 = rnd(6, 8.5), r1 = rnd(6, 8.5), h0 = rnd(1.8, 5.2), h1 = rnd(1.8, 5.2), W = [];
        for (let k = 0; k <= 4; k++) { const f = k / 4, a = a0 + dir * 2.2 * f, r = r0 + (r1 - r0) * f; W.push([HALL.xc + Math.cos(a) * r, h0 + (h1 - h0) * f, HALL.zc + Math.sin(a) * r, HALL.xc, 2.8, HALL.zc]); } return pathOf(W, SHOT); }],
    // THE MAZE, the exhibit itself (the owner, 2026-12-20, it never came up): down one of its long straight corridors at eye height, from either end, looking along it
    maze: [() => { const R = mazeRuns[Math.floor(Math.random() * mazeRuns.length)], [a, b] = Math.random() < 0.5 ? [R[0], R[1]] : [R[1], R[0]], P = (q, y) => [(q[0] + 0.5) * T, y, (q[1] + 0.5) * T], dx = Math.sign(b[0] - a[0]) * T * 6, dz = Math.sign(b[1] - a[1]) * T * 6, h = rnd(1.5, 1.9);
      const p0 = P(a, h), p1 = P(b, h), mid = [(p0[0] + p1[0]) / 2, h + 0.15, (p0[2] + p1[2]) / 2]; return pathOf([[...p0, p0[0] + dx, 1.4, p0[2] + dz], [...mid, mid[0] + dx, 1.4, mid[2] + dz], [...p1, p1[0] + dx, 1.4, p1[2] + dz]], SHOT); }],
  };
  /* (out in space, on the other page (main.js demoFar): each a jump there, as the dev shortcuts, then a gentle move from where you'd arrive; that page draws them) */
  const FAR = { base: ["base:lab", "base:garden", "base:bed", "base:lounge"] /* (no garage: the owner, 2026-12-20, "kill the charon garage") */, station: ["station:lounge", "station:view"] /* (only the viewing room, Pluto in its window: the games room and the bunks were the dull part (the owner, 2026-12-20)) */, lab: ["lab", "mushrooms", "grotto"], garden: ["garden"], city: ["city", "city", "city:park", "city:key", "city:keyout", "city:cherry", "city:cherryview"], pluto: ["rock"], bar: ["bar"] }; /* (pluto: an arc round the magic rock, its game on the wall; the ghost pen bar; its cellar left out for now: the shot looked at the lift's inside) */ /* (the base and the station: from inside their rooms, never their hallways: the owner, 2026-12-20; the hangar and the ship left out for now: dark, and a dashboard of hints; the lab's ramp too: a dark tunnel) */
  if (S.far) for (const [n, jumps] of Object.entries(FAR)) PLACES["far:" + n] = jumps.map((j) => () => ({ secs: SHOT, far: j }));
  const NAMES = Object.keys(PLACES);

  let on = false, loaded = null, lastShot = {}, force = null, arrivals = 0, place = null, path = null, t = 0, phase = "", ph = 0, next = null, saved = null, last = null, stopping = false;
  /* (the island, the great hall and the maze together come up about as often as one other place: "too many museum shots, external and internal" (the owner, 2026-12-20)) */
  const OFTEN = { island: 0.4, museum: 0.4, maze: 0.4 };
  const recent = [], RECENT = 6; /* (no place again until six others have been: the ghost pen bar came up three times in five (the owner, 2026-12-20)) */
  const spot = (n) => (n === "island" || n === "maze" ? "museum" : n); /* (the island, its hall and its maze: one place, for that) */
  const pick = (ok = () => true) => { let c = NAMES.filter((n) => ok(n) && n !== last && !recent.includes(spot(n))); if (!c.length) c = NAMES.filter((n) => n !== last); const w = c.map((n) => OFTEN[n] ?? 1); let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < c.length; i++) if ((r -= w[i]) < 0) return c[i]; return c[c.length - 1]; };
  /* (the next place is loaded while this one still shows; it's swapped in only once the screen is black) */
  function go(name) { next = name; loaded = null; S.load(name).then(() => { if (on && next === name) loaded = name; }).catch((e) => { console.error(e); if (on && next === name) { last = name; go(pick()); } }); }
  function arrive() { const name = loaded; loaded = null; next = null; const L = PLACES[name], c = L.map((_, i) => i).filter((i) => L.length < 2 || i !== lastShot[name]), i = force ?? c[Math.floor(Math.random() * c.length)]; force = null; lastShot[name] = i; const sh = L[i]();
    place = null; path = null; phase = "entering"; /* (still black while it's put on: a jump out in space can take a moment) */
    Promise.resolve(S.enter(name, sh.far)).then(() => { if (!on || phase !== "entering") return; place = name; last = name; recent.push(spot(name)); if (recent.length > RECENT) recent.shift(); arrivals++; path = sh; t = 0; phase = "settle"; ph = 0; }).catch((e) => { console.error(e); if (!on || phase !== "entering") return; last = name; phase = "wait"; go(pick()); }); }

  function view(dt) { const p = path.at(t), isle = place === "beach" || place === "island"; let y = p[1]; if (isle) y = Math.max(y, B.sandH(p[0] - OFF.x, p[2] - OFF.z) + 2.5); camera.position.set(p[0], y, p[2]); camera.up.set(0, 1, 0); camera.lookAt(V.set(p[3], p[4], p[5])); const near = NEAR[place] || 0.05; if (camera.fov !== 62 || camera.near !== near) { camera.fov = 62; camera.near = near; camera.updateProjectionMatrix(); } }
  /* (the near plane pushed out where nothing comes close: at 5 cm, seen from the air, the island's water and sand flickered through each other all round its shore: the owner, 2026-12-20; as city.js up high) */
  const NEAR = { island: 4, beach: 1 };

  return {
    get on() { return on; }, get place() { return place; },
    start(only) { if (on) return; on = true; stopping = false; saved = S.save(); last = null; black.style.opacity = 0; phase = "out"; ph = 0; place = saved.where; path = null; document.documentElement.classList.add("nocursor"); go(only || pick((n) => n === "beach" || n === "island")); if (S.far && !only) S.load("far:base").catch(() => {}); }, /* (the first scene the beach or the island, nothing to load, while the space page loads unseen: first time out there it takes ~10 s, all of it black (the owner, 2026-12-20, "goes to black and never starts")) */
    stop() { if (!on || stopping) return; stopping = true; phase = "out"; ph = +black.style.opacity || 0; /* (down to black from wherever it's got to, then back where you were) */ },
    // dev: straight to a place (its shot number shot, or any), t seconds in
    jump(name, at = 0, shot = null) { force = shot; const n0 = arrivals; if (!on) this.start(name); else { phase = "out"; ph = 1; go(name); } const w = () => { if (arrivals > n0 && place === name && path) { if (at >= 0) { t = at; phase = "run"; black.style.opacity = 0; } } else setTimeout(w, 100); }; w(); }, /* (at < 0: its own fade in, as a run would) */
    frame(dt) {
      if (path) { t += dt; if (path.at) view(dt); } S.frame(place, dt);
      if (phase === "out") { ph += dt / FADE_OUT; const k = Math.min(1, ph); black.style.opacity = Math.max(k, +black.style.opacity || 0).toFixed(3); 
        if (ph >= 1) { if (stopping) { on = false; stopping = false; path = null; place = null; next = null; camera.near = 0.05; S.restore(saved); document.documentElement.classList.remove("nocursor"); black.style.transition = "opacity 1200ms"; black.style.opacity = 0; setTimeout(() => { black.style.transition = "none"; }, 1300); return; } phase = "wait"; } }
      else if (phase === "wait") { black.style.opacity = 1; if (loaded) arrive(); }
      else if (phase === "entering") black.style.opacity = 1;
      else if (phase === "settle") { black.style.opacity = 1; ph += dt / SETTLE; if ((ph >= 1 && (!path?.far || !S.moving || S.moving())) || ph > 20) { phase = "in"; ph = 0; } } /* (out in space, black until its move has begun) */
      else if (phase === "in") { ph += dt / FADE_IN; black.style.opacity = (1 - smooth(ph)).toFixed(3); if (ph >= 1) phase = "run"; }
      else if (phase === "run" && path && t >= path.secs - FADE_OUT) { phase = "out"; ph = 0; go(pick()); }
    },
  };
}
