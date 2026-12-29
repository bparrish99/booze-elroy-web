// THE LAKE GAME'S LIGHTS (the owner, 2026-12-20: "effects ... hidden in the lights in the cavern lake": the Sun style's dissolving eat-a-ghost score,
// every actor leaving "a trail of twinkly lights in keeping with the theme of the cavern", the walls "sort of shimmer a little"; ONLY in the cavern
// lake's game). Its own layer over the game's (shore.js lakeDom), sharp at the window's resolution, screen-blended; it only reads the game (where
// Pac-Man and the ghosts are, its mode, its picture), never changes it: the game's RNG and timing untouched (Math.random here is ours).
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
const COL = { pac: [255, 226, 90], blinky: [255, 70, 60], pinky: [255, 150, 210], inky: [70, 230, 255], clyde: [255, 170, 70], scared: [90, 120, 255], white: [235, 235, 255], eyes: [170, 200, 255] };
const CAVE = [[255, 200, 90], [200, 230, 90], [100, 225, 140], [70, 215, 205], [95, 145, 255], [145, 110, 255], [255, 120, 190]]; // the cavern's lights: gold, yellow-green, green, teal, blue, indigo (lake.worker.js), and the picture's pink
const STAR = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); for (const [w, h] of [[64, 3], [3, 64]]) { const g = w > h ? x.createLinearGradient(0, 0, 64, 0) : x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,0.9)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(32 - w / 2, 32 - h / 2, w, h); } return c; })(); // (the four-point glint)
const sprites = new Map(); // a soft speck per color: a white-hot core in the color, fading out (the cavern's own lights)
function speck([r, g, b]) {
  const k = r + "," + g + "," + b; if (sprites.has(k)) return sprites.get(k);
  const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d"), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.18, `rgba(${r},${g},${b},0.95)`); gr.addColorStop(0.45, `rgba(${r},${g},${b},0.28)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, 32, 32); sprites.set(k, c); return c;
}
// the walls' shimmer: light off moving water on wet rock, two drifting fields of soft blobs crossing, seen only through the walls' own pixels
function caustic() {
  const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d");
  for (let i = 0; i < 36; i++) { const px = (i % 6 + rnd(0.15, 0.85)) * 256 / 6, py = (Math.floor(i / 6) + rnd(0.15, 0.85)) * 256 / 6, r = rnd(14, 30); /* (one in each square of a 6 x 6 grid: thrown anywhere, they left gaps, and where three fields' gaps crossed, a wall sat plain blue for long: the owner) */
    for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { const gr = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r); gr.addColorStop(0, "rgba(90,140,255,0.85)"); gr.addColorStop(0.5, "rgba(70,110,255,0.3)"); gr.addColorStop(1, "rgba(60,90,255,0)"); x.fillStyle = gr; x.fillRect(px + ox - r, py + oy - r, 2 * r, 2 * r); } }
  return c;
}

export function makeLakeFx(after) {
  const cv = document.createElement("canvas"); Object.assign(cv.style, { position: "fixed", pointerEvents: "none", mixBlendMode: "screen", zIndex: "1", display: "none" }); after.after(cv);
  const cx = cv.getContext("2d"), mask = document.createElement("canvas"); mask.width = 224; mask.height = 288; const mx = mask.getContext("2d");
  const gm = document.createElement("canvas"); gm.width = 448; gm.height = 576; const gmx = gm.getContext("2d"); const gw = document.createElement("canvas"); gw.width = 448; gw.height = 576; const gwx = gw.getContext("2d");
  const sh = document.createElement("canvas"); sh.width = 224; sh.height = 288; const sx = sh.getContext("2d"), CA = caustic(), CAD = CA.getContext("2d").getImageData(0, 0, 256, 256).data;
  const FIELDS = [[21, 11, 0], [-14, 18, 97], [6, -19, 181]]; /* (the light's drift, px a second: about 1.6x the first, "slightly faster": the owner) */
  const lightAt = (x, y) => { let v = 0; for (const [vx, vy, ph] of FIELDS) { const ox = ((T * vx + ph) % 256 + 256) % 256, oy = ((T * vy + ph) % 256 + 256) % 256, u = (((x - ox) % 256) + 256) % 256 | 0, w = (((y - oy) % 256) + 256) % 256 | 0; v += CAD[(w * 256 + u) * 4 + 3]; } return v / 255; }; /* (how bright the moving light is on a wall pixel) */
  let trail = [], glints = [], scores = [], walls = [], seen = {}, wasMode = null, modeT = 0, T = 0, wallsFor = -1;
  const reset = () => { trail = []; glints = []; scores = []; seen = {}; };

  function readWalls(src, G, X, Y) { // the walls' pixels, read once a level from the game's own picture as READY! shows (blue, nothing else blue on screen then)
    const d = src.getImageData(0, 0, 224, 288).data, m = mx.createImageData(224, 288); walls = []; const at = G.chars ? Object.entries(G.chars).filter(([n, c]) => c && n !== "pac").map(([, c]) => [X(c.x), Y(c.y)]) : [], near = (x, y) => at.some(([a, b]) => Math.abs(x - a) <= 5 && y - b >= -6 && y - b <= 1); /* (only the ghosts' eyes: 9 px round every actor took in the wall under Pac-Man's start, which never shimmered, the owner) */ /* (not the ghosts' blue eyes: read as wall, two dots glowed on in the pen after they left, the owner) */
    for (let i = 0; i < 224 * 288; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; if (b > 120 && r < 110 && g < 110 && b > r * 1.6 && !near(i % 224, Math.floor(i / 224))) { walls.push(i); m.data[i * 4] = 110; m.data[i * 4 + 1] = 140; m.data[i * 4 + 2] = 255; m.data[i * 4 + 3] = 255; } }
    mx.putImageData(m, 0, 0); gmx.clearRect(0, 0, 448, 576); gmx.filter = "blur(5px)"; gmx.drawImage(mask, 0, 0, 448, 576); gmx.drawImage(mask, 0, 0, 448, 576); gmx.filter = "none"; gmx.drawImage(mask, 0, 0, 448, 576); /* (the walls spread into a soft halo: the glow's reach) */
  }
  // THE SCORE: the Sun style's own (../../src/render.js spawnScore / sunScores, ported as it is, the owner: "that's the exact effect I want"): it blazes
  // white-hot keeping a little of its own color, comes apart pixel by pixel, downwind side first, each pixel blown off on the wind, cooling (white, gold,
  // orange, deep red) and fading; what's still whole drifts off and slowly turns. Its time in 60ths of a second, as there
  const SCORE_HOLD = 22, SCORE_SPREAD = 40, SCORE_TINT = 0.76, LIFE = 60, WIND_T = Math.random() * 1000, WIND_A = Math.random() * TAU;
  function solarWind(t) { t += WIND_T; return { a: WIND_A + t * 0.025 + 2.2 * Math.sin(t * 0.041) + 0.9 * Math.sin(t * 0.11 + 1.1) + 0.25 * Math.sin(t * 0.43 + 2.3), v: 0.3 + 0.12 * Math.sin(t * 0.31 + 0.5) + 0.07 * Math.sin(t * 0.73 + 2) }; }
  let scoreWay = Math.random() * TAU; const nextWay = () => (scoreWay = (scoreWay + TAU * (1 / 6 + Math.random() * 2 / 3)) % TAU); /* (each score its own way, never close to the one before it, as in render.js: the owner, 2026-12-25) */
  const glows = new Map();
  function glowOf(r, gg, b) {
    const k = r + "," + gg + "," + b; if (glows.has(k)) return glows.get(k);
    const c = document.createElement("canvas"); c.width = 16; c.height = 16;
    const c2 = c.getContext("2d"), gr = c2.createRadialGradient(8, 8, 0, 8, 8, 5), m = (v, w) => Math.round(v * 0.3 + w * 0.7);
    gr.addColorStop(0, `rgba(${m(255, r)},${m(245, gg)},${m(200, b)},1)`); gr.addColorStop(0.35, `rgba(${m(255, r)},${m(190, gg)},${m(90, b)},0.55)`); gr.addColorStop(1, "rgba(255,120,20,0)");
    c2.fillStyle = gr; c2.fillRect(0, 0, 16, 16); glows.set(k, c); return c;
  }
  const CYAN = (r, g, b) => g > 140 && b > 140 && r < 160, PINK = (r, g, b) => r > 180 && b > 180 && g < 235; /* (the ghosts' scores, the fruit's) */
  function catchScore(src, cx0, cy0, hw = 10, is = CYAN, fruit = false) { // the score as the game draws it (cyan), read off its picture: its lit pixels about Pac-Man's middle, where it stands
    const x0 = Math.round(cx0) - hw, y0 = Math.round(cy0) - 10, w = 2 * hw, d = src.getImageData(x0, y0, w, 20).data, px = [], blot = [];
    for (let k = 0; k < w * 20; k++) { const r = d[k * 4], g = d[k * 4 + 1], b = d[k * 4 + 2]; if (is(r, g, b)) { const x = x0 + (k % w), y = y0 + Math.floor(k / w); blot.push([x, y]); px.push([x + 0.5 - cx0, y + 0.5 - cy0, r, g, b]); } }
    if (!px.length) return false; const W = solarWind(T);
    const way = nextWay(), ux = Math.cos(way), uy = Math.sin(way), along = px.map(([x, y]) => x * ux + y * uy), lo = Math.min(...along), hi = Math.max(...along), tint = px[Math.floor(px.length / 2)];
    scores.push({ rows: [Math.min(...blot.map((b) => b[1])) - 2, Math.max(...blot.map((b) => b[1])) + 2], /* (give or take a row: Pac-Man had hidden the top row, and it stayed) */ box: [x0, y0, w], has: new Set(blot.map(([x, y]) => x + "," + y)), dir: [ux, uy, lo, hi], blot, is, fruit, way, age: 0, cx: cx0, cy: cy0, dx: 0, dy: 0, bvx: ux * W.v * 0.12, bvy: uy * W.v * 0.12, ang: 0,
      drift: rnd(0.45, 1.7), slant: rnd(-0.6, 0.6), spin: (Math.random() < 0.5 ? -1 : 1) * rnd(0.0025, 0.013) / (fruit ? Math.sqrt(3) : 1), /* (a wide one turns slower, as there) */ wob: rnd(0.3, 0.8), wobF: rnd(0.03, 0.08), wobP: rnd(0, 6.3), glow: glowOf(tint[2], tint[3], tint[4]),
      parts: px.map(([x, y, r, gg, b], k) => ({ lx: x, ly: y, x: 0, y: 0, vx: 0, vy: 0, free: -1, rgb: [r, gg, b], at: SCORE_HOLD + (1 - (along[k] - lo) / Math.max(1, hi - lo)) * SCORE_SPREAD + Math.random() * 10, off: (Math.random() - 0.5) * 1.1, seed: Math.random() * 6.3, sp: 1.6 + Math.random() * 1.6, to: CAVE[Math.floor(Math.random() * CAVE.length)], tw: Math.random() < 0.2, z: rnd(1.3, 2.2) })) }); return true;
  }
  function growScore(src, f) { // (the fruit's score, while it still stands whole: pixels Pac-Man covered as it appeared, taken in as he moves off; only a quarter came apart, the owner)
    const [x0, y0, w] = f.box, d = src.getImageData(x0, y0, w, 20).data, [ux, uy, lo, hi] = f.dir;
    for (let k = 0; k < w * 20; k++) { const x = x0 + (k % w), y = y0 + Math.floor(k / w), key = x + "," + y; if (f.has.has(key) || y < f.rows[0] || y > f.rows[1] || !f.is(d[k * 4], d[k * 4 + 1], d[k * 4 + 2])) continue; /* (in the score's own rows: Pinky is the same pink) */
      f.has.add(key); f.blot.push([x, y]); const lx = x + 0.5 - f.cx, ly = y + 0.5 - f.cy, al = lx * ux + ly * uy;
      f.parts.push({ lx, ly, x: 0, y: 0, vx: 0, vy: 0, free: -1, rgb: [d[k * 4], d[k * 4 + 1], d[k * 4 + 2]], at: SCORE_HOLD + (1 - Math.min(1, Math.max(0, (al - lo) / Math.max(1, hi - lo)))) * SCORE_SPREAD + Math.random() * 10, off: (Math.random() - 0.5) * 1.1, seed: Math.random() * 6.3, sp: 1.6 + Math.random() * 1.6, to: CAVE[Math.floor(Math.random() * CAVE.length)], tw: Math.random() < 0.2, z: rnd(1.3, 2.2) }); }
  }
  const body = (f, p) => { const c = Math.cos(f.ang), sn = Math.sin(f.ang); return [f.cx + f.dx + p.lx * c - p.ly * sn, f.cy + f.dy + p.lx * sn + p.ly * c]; };
  function stepScores(dt) { // dt in 60ths
    const W = solarWind(T);
    if (dt > 0) for (const f of scores) {
      f.age += dt; const e = 1 - Math.pow(0.975, dt), ramp = Math.min(1, f.age / 12), da = f.way + f.slant, dv = W.v * 0.32 * f.drift;
      f.bvx += (Math.cos(da) * dv - f.bvx) * e; f.bvy += (Math.sin(da) * dv - f.bvy) * e; f.dx += f.bvx * dt; f.dy += f.bvy * dt; f.ang += f.spin * ramp * (1 + f.wob * Math.sin(f.age * f.wobF + f.wobP)) * dt;
      for (const p of f.parts) {
        if (p.free < 0) { if (f.age < p.at) continue; p.free = 0; [p.x, p.y] = body(f, p); p.vx = f.bvx; p.vy = f.bvy; }
        p.free += dt; const e2 = 1 - Math.pow(0.95, dt), ta = f.way + p.off + 0.6 * Math.sin(p.free * 0.12 + p.seed);
        p.vx += (Math.cos(ta) * W.v * p.sp - p.vx) * e2; p.vy += (Math.sin(ta) * W.v * p.sp - p.vy) * e2; p.x += p.vx * dt; p.y += p.vy * dt;
      }
    }
    scores = scores.filter((f) => !f.parts.every((p) => p.free >= LIFE));
  }
  function drawScores() { // (in game pixels)
    const mix = (c, o) => [c[0] + (o[0] - c[0]) * SCORE_TINT, c[1] + (o[1] - c[1]) * SCORE_TINT, c[2] + (o[2] - c[2]) * SCORE_TINT];
    for (const f of scores) {
      const whole = f.parts.filter((p) => p.free < 0).length / f.parts.length;
      for (const p of f.parts) {
        let c, a, x, y;
        if (p.free < 0) { const warm = Math.min(1, f.age / (SCORE_HOLD + SCORE_SPREAD)); c = mix([255, 255 - 25 * warm, 235 - 120 * warm], p.rgb); a = 1; const b = body(f, p); x = b[0] - 0.5; y = b[1] - 0.5;
          cx.globalCompositeOperation = "lighter"; cx.globalAlpha = 0.085 * whole; cx.drawImage(f.glow, x - 7.5, y - 7.5); }
        else { const k2 = p.free / LIFE; if (k2 >= 1) continue; /* (once free, one of the trails' specks, the score's own color: the owner) */ const u = Math.round(Math.min(1, k2 * 1.6) * 4) / 4, cc = [0, 1, 2].map((i) => Math.round(p.rgb[i] + (p.to[i] - p.rgb[i]) * u * 0.3)); cx.globalCompositeOperation = "lighter"; cx.globalAlpha = Math.min(1, p.free / 4) * (1 - k2) * (p.tw ? 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(p.free * 0.3 + p.seed * 3), 2) : 0.8 + 0.2 * Math.sin(p.free * 0.1 + p.seed)); const z = p.z; cx.drawImage(speck(cc), p.x - z, p.y - z, 2 * z, 2 * z); continue; }
        cx.globalCompositeOperation = "source-over"; cx.globalAlpha = a; cx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; cx.fillRect(x, y, 1, 1);
        cx.globalCompositeOperation = "lighter"; cx.globalAlpha = a * 0.5; cx.fillRect(x, y, 1, 1);
      }
    }
  }

  // each frame, after the game's picture is copied (src: that copy's 2d context, which the score's pixels are wiped from while ours stand in)
  function frame(dt, G, src, rect, k, dpr, core) {
    if (!G || k <= 0.001 || !rect) { cv.style.display = "none"; return; }
    const W = Math.max(1, Math.round(rect.w * dpr)), H = Math.max(1, Math.round(rect.h * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    Object.assign(cv.style, { display: "block", left: rect.x + "px", top: rect.y + "px", width: rect.w + "px", height: rect.h + "px", opacity: k.toFixed(3) });
    const inGame = G.scene && G.scene.name === "game" && !G.attract && !G.autoplay; if (!inGame) { reset(); wasMode = null; }
    const film = /intermission/i.test(G.mode || ""); if (film) reset(); /* (an intermission has no maze: its walls went on shimmering over the cartoon, "the maze doesn't clear": the owner, 2026-12-28) */
    const mode = G.mode, run = inGame && !G.paused ? dt : 0; if (mode !== wasMode) { modeT = 0; wasMode = mode; } else modeT += run; T += run;
    const X = (v) => v - (G.startX || 0), Y = (v) => v - (G.startY || 0) + 24;
    if (inGame && mode === "ready" && modeT > 0.05 && wallsFor !== G.levelNumber) { readWalls(src, G, X, Y); wallsFor = G.levelNumber; }
    if (mode === "ateGhost" && G.ghostScore !== seen.points) { seen.points = G.ghostScore; seen.score = false; modeT = 0; } /* (a second ghost on the same spot, eaten as the first one's pause ends: the same mode, a new score; the owner, 2026-12-25) */
    if (inGame && mode === "ateGhost" && modeT > 0.05 && !seen.score && G.chars && G.chars.pac) { if (catchScore(src, X(G.chars.pac.x), Y(G.chars.pac.y))) seen.score = true; }
    if (mode !== "ateGhost") { seen.score = false; seen.points = null; }
    const fl = inGame && G.fruitScoreTimer && G.fruitScoreTimer !== 0; /* (the fruit's score: the same, from where the fruit was; the game plays on under it) */
    if (fl && !seen.fruit) { const cm = core && core.getCurrentMaze ? core.getCurrentMaze() : null, at = cm && cm.fruitLoc; if (at && catchScore(src, X(at.x), Y(at.y), 28, PINK, true)) seen.fruit = true; /* (until it's drawn: the first frames it isn't yet) */ }
    if (!fl) seen.fruit = false;
    if (fl) for (const f of scores) if (f.fruit && f.age < 50) growScore(src, f);
    if (fl) for (const f of scores) if (f.fruit) { const xs = f.blot.map((b) => b[0]), ys = f.blot.map((b) => b[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 + 1, h = Math.max(...ys) - y0 + 1, d = src.getImageData(x0, y0, w, h).data; for (const [x, y] of f.blot) { const k = ((y - y0) * w + x - x0) * 4; if (f.is(d[k], d[k + 1], d[k + 2])) src.clearRect(x, y, 1, 1); } } /* (only what's still the score's pink: Pac-Man may be passing over it) */
    if (mode === "ateGhost") for (const f of scores) if (!f.fruit) for (const [x, y] of f.blot) src.clearRect(x, y, 1, 1); // (the game's own copy of the score away: ours stands in its place)

    // trails: a speck now and then where each one passes, more when it moves, none while it stands
    if (run > 0 && inGame && G.chars && /^(normal|ateGhost)$/.test(mode)) for (const n of Object.keys(G.chars)) {
      const c = G.chars[n]; if (!c || c.hidden || (n !== "pac" && !c.target)) continue; if (c.housing || c.leaving || c.entering) { seen[n] = null; continue; } /* (none in the pen: only out on the move, the owner) */ const x = X(c.x), y = Y(c.y), o = seen[n];
      seen[n] = { x, y }; if (!o) continue; const mv = Math.hypot(x - o.x, y - o.y); if (mv < 0.05 || mv > 12) continue; /* (still, or through the tunnel) */
      const fr = c.frightened && c.frightened !== 0, col = n === "pac" ? COL.pac : c.dead ? COL.eyes : fr ? (G.frightened < 120 && Math.floor(G.frightened / 14) % 2 === 0 ? COL.white : COL.scared) : COL[n] || COL.white;
      for (let e = Math.random() < Math.min(0.75, mv * 0.45) ? 1 : 0; /* (a few more back: the owner) */ e > 0; e--) { const th = rnd(0, TAU), sp = rnd(22, 60), kind = Math.random(); trail.push({ x: x + rnd(-1.5, 1.5), y: y + rnd(-1.5, 1.5), vx: Math.cos(th) * sp, vy: Math.sin(th) * sp, age: 0, life: rnd(0.6, 1.1), sz: rnd(1.3, 2.4) * (c.dead ? 0.75 : 1), ph: rnd(0, TAU), fq: rnd(0.35, 1.15) * TAU, wf: rnd(0.2, 0.6), kind: kind < 0.2 ? 1 : 0, /* (no four-point glints: too big and bright, the owner) */ from: col, to: CAVE[Math.floor(Math.random() * CAVE.length)] }); }
    }
    // the walls' glints: a few at a time, each a slow breath of light on the rock
    if (run > 0 && walls.length && inGame && !film) for (let n = 0; n < 4; n++) { if (glints.length >= 90 || Math.random() > run * 30) continue; let best = -1, bv = 0; for (let t = 0; t < 10; t++) { const i = walls[Math.floor(Math.random() * walls.length)], v = lightAt(i % 224, Math.floor(i / 224)); if (v > bv) { bv = v; best = i; } } if (bv > 0.55) glints.push({ x: (best % 224) + 0.5, y: Math.floor(best / 224) + 0.5, age: 0, life: rnd(0.25, 0.7), sz: rnd(1.6, 2.8) }); } /* (the bright patches sparkle: quick small twinkles where the light is strongest, the owner) */

    for (const p of trail) { p.age += run; const dr = Math.pow(0.008, run); p.vx *= dr; p.vy *= dr; p.x += (p.vx + 0.9 * Math.sin(p.age * p.wf * TAU + p.ph)) * run; p.y += (p.vy + 0.7 * Math.cos(p.age * p.wf * 5 + p.ph) - 0.6) * run; } /* (a burst that slows to a hang, then wanders a little, as the cavern's own) */
    trail = trail.filter((p) => p.age < p.life); if (trail.length > 900) trail.splice(0, trail.length - 900);
    for (const p of glints) p.age += run; glints = glints.filter((p) => p.age < p.life);
    stepScores(run * 60);

    const sc = W / 224; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, H);
    if (walls.length && inGame && !film) { /* (all through a game, deaths too: the owner) */ // the shimmer: two fields drifting across each other, through the walls' pixels only
      sx.globalCompositeOperation = "source-over"; sx.clearRect(0, 0, 224, 288); sx.globalAlpha = 1;
      for (const [vx, vy, ph] of FIELDS) { const ox = ((T * vx + ph) % 256 + 256) % 256, oy = ((T * vy + ph) % 256 + 256) % 256; for (let a = -1; a < 1; a++) for (let b = -1; b < 2; b++) sx.drawImage(CA, ox + a * 256, oy + b * 256); }
      gwx.globalCompositeOperation = "source-over"; gwx.clearRect(0, 0, 448, 576); gwx.drawImage(sh, 0, 0, 448, 576); gwx.globalCompositeOperation = "destination-in"; gwx.drawImage(gm, 0, 0); /* (the moving light, through the walls' halo) */
      sx.globalCompositeOperation = "destination-in"; sx.drawImage(mask, 0, 0); /* (and sharp on the walls themselves) */
      const br = 0.8 + 0.2 * Math.sin(T * 0.9) * Math.sin(T * 0.37 + 1); cx.globalCompositeOperation = "lighter";
      cx.globalAlpha = 0.16 * br; cx.drawImage(gm, 0, 0, W, H); /* (a steady glow, breathing) */ cx.globalAlpha = 0.9 * br; cx.drawImage(gw, 0, 0, W, H);
      cx.imageSmoothingEnabled = false; cx.globalAlpha = 0.5; cx.drawImage(sh, 0, 0, W, H); cx.globalAlpha = 1; cx.imageSmoothingEnabled = true; cx.globalCompositeOperation = "source-over";
    }
    cx.setTransform(sc, 0, 0, sc, 0, 0); cx.globalCompositeOperation = "lighter";
    const blue = speck([140, 175, 255]);
    for (const p of glints) { const e = Math.sin(Math.PI * p.age / p.life); cx.globalAlpha = 0.95 * e; const z = p.sz; cx.drawImage(blue, p.x - z, p.y - z, 2 * z, 2 * z); }
    for (const p of trail) { // a bright bead in a soft halo, its actor's color passing into one of the cavern's; most breathing, one in five twinkling, one in fifteen shining with a four-point glint
      const u = Math.min(1, p.age / 0.6), q = Math.round(u * 6) / 6 * 0.67, /* (two thirds of the way toward the cavern's color: the owner) */ col = [0, 1, 2].map((i) => Math.round(p.from[i] + (p.to[i] - p.from[i]) * q)), f = Math.min(1, p.age * 10) * Math.min(1, (p.life - p.age) / 0.4);
      const tw = p.kind === 1 ? 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(p.age * p.fq * 3 + p.ph), 2) : 0.8 + 0.2 * Math.sin(p.age * p.fq + p.ph); cx.globalAlpha = f * tw; const z = p.sz; cx.drawImage(speck(col), p.x - z, p.y - z, 2 * z, 2 * z);
      if (p.kind === 2) { const sh = Math.pow(0.5 + 0.5 * Math.sin(p.age * p.fq * 1.5 + p.ph), 6); if (sh > 0.02) { cx.globalAlpha = f * sh; const L = 5 * p.sz; cx.drawImage(STAR, p.x - L, p.y - L, 2 * L, 2 * L); } } }
    drawScores();
    cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over";
  }
  return { frame, hide() { cv.style.display = "none"; } };
}
