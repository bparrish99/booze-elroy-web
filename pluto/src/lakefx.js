// THE LAKE GAME'S LIGHTS (the owner, 2026-12-20: "effects ... hidden in the lights in the cavern lake": the Sun style's dissolving eat-a-ghost score,
// every actor leaving "a trail of twinkly lights in keeping with the theme of the cavern", the walls "sort of shimmer a little"; ONLY in the cavern
// lake's game). Its own layer over the game's (shore.js lakeDom), sharp at the window's resolution, screen-blended; it only reads the game (where
// Pac-Man and the ghosts are, its mode, its picture), never changes it: the game's RNG and timing untouched (Math.random here is ours).
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
const COL = { pac: [255, 226, 90], blinky: [255, 70, 60], pinky: [255, 150, 210], inky: [70, 230, 255], clyde: [255, 170, 70], scared: [90, 120, 255], white: [235, 235, 255], eyes: [170, 200, 255] };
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
  for (let i = 0; i < 70; i++) { const px = rnd(0, 256), py = rnd(0, 256), r = rnd(10, 30);
    for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { const gr = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r); gr.addColorStop(0, "rgba(170,200,255,0.5)"); gr.addColorStop(1, "rgba(170,200,255,0)"); x.fillStyle = gr; x.fillRect(px + ox - r, py + oy - r, 2 * r, 2 * r); } }
  return c;
}

export function makeLakeFx(after) {
  const cv = document.createElement("canvas"); Object.assign(cv.style, { position: "fixed", pointerEvents: "none", mixBlendMode: "screen", zIndex: "1", display: "none" }); after.after(cv);
  const cx = cv.getContext("2d"), mask = document.createElement("canvas"); mask.width = 224; mask.height = 288; const mx = mask.getContext("2d");
  const sh = document.createElement("canvas"); sh.width = 224; sh.height = 288; const sx = sh.getContext("2d"), CA = caustic();
  let trail = [], glints = [], scores = [], walls = [], seen = {}, wasMode = null, modeT = 0, T = 0, wallsFor = -1;
  const reset = () => { trail = []; glints = []; scores = []; seen = {}; };

  function readWalls(src) { // the walls' pixels, read once a level from the game's own picture as READY! shows (blue, nothing else blue on screen then)
    const d = src.getImageData(0, 0, 224, 288).data, m = mx.createImageData(224, 288); walls = [];
    for (let i = 0; i < 224 * 288; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; if (b > 120 && r < 110 && g < 110 && b > r * 1.6) { walls.push(i); m.data[i * 4 + 3] = 255; } }
    mx.putImageData(m, 0, 0);
  }
  function catchScore(src, x, y) { // the ghost's score as the game draws it (cyan): its lit pixels, each to come off on its own
    const x0 = Math.round(x) - 10, y0 = Math.round(y) - 10, d = src.getImageData(x0, y0, 20, 20).data, px = [];
    for (let k = 0; k < 400; k++) { const r = d[k * 4], g = d[k * 4 + 1], b = d[k * 4 + 2]; if (g > 140 && b > 140 && r < 160) px.push({ x: x0 + (k % 20), y: y0 + Math.floor(k / 20), c: [r, g, b] }); }
    if (!px.length) return; const top = Math.min(...px.map((p) => p.y)), bot = Math.max(...px.map((p) => p.y)), lo = Math.min(...px.map((p) => p.x)), hi = Math.max(...px.map((p) => p.x));
    for (const p of px) { p.at = 0.3 + (1 - (p.y - top) / Math.max(1, bot - top)) * 0.35 + ((p.x - lo) / Math.max(1, hi - lo)) * 0.15 + Math.random() * 0.15; /* (top first, rising off like the cavern's lights) */
      p.free = -1; p.vx = rnd(-2, 2); p.vy = rnd(-9, -4); p.ph = rnd(0, TAU); p.fq = rnd(3, 7); p.life = rnd(1.6, 2.8); p.sz = rnd(2.2, 3.4); }
    scores.push({ age: 0, px, blot: px.slice() });
  }

  // each frame, after the game's picture is copied (src: that copy's 2d context, which the score's pixels are wiped from while ours stand in)
  function frame(dt, G, src, rect, k, dpr) {
    if (!G || k <= 0.001 || !rect) { cv.style.display = "none"; return; }
    const W = Math.max(1, Math.round(rect.w * dpr)), H = Math.max(1, Math.round(rect.h * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    Object.assign(cv.style, { display: "block", left: rect.x + "px", top: rect.y + "px", width: rect.w + "px", height: rect.h + "px", opacity: k.toFixed(3) });
    const inGame = G.scene && G.scene.name === "game" && !G.attract && !G.autoplay; if (!inGame) { reset(); wasMode = null; }
    const mode = G.mode, run = inGame && !G.paused ? dt : 0; if (mode !== wasMode) { modeT = 0; wasMode = mode; } else modeT += run; T += run;
    const X = (v) => v - (G.startX || 0), Y = (v) => v - (G.startY || 0) + 24;
    if (inGame && mode === "ready" && modeT > 0.05 && wallsFor !== G.levelNumber) { readWalls(src); wallsFor = G.levelNumber; }
    if (inGame && mode === "ateGhost" && modeT > 0.05 && !seen.score && G.chars && G.chars.pac) { seen.score = true; catchScore(src, X(G.chars.pac.x), Y(G.chars.pac.y)); }
    if (mode !== "ateGhost") seen.score = false;
    if (mode === "ateGhost") for (const s of scores) if (s.age < 1.2) for (const p of s.blot) src.clearRect(p.x, p.y, 1, 1); // (the game's own copy of the score away: ours stands in its place)

    // trails: a speck now and then where each one passes, more when it moves, none while it stands
    if (run > 0 && inGame && G.chars && /^(normal|ateGhost)$/.test(mode)) for (const n of Object.keys(G.chars)) {
      const c = G.chars[n]; if (!c || c.hidden || (n !== "pac" && !c.target)) continue; const x = X(c.x), y = Y(c.y), o = seen[n];
      seen[n] = { x, y }; if (!o) continue; const mv = Math.hypot(x - o.x, y - o.y); if (mv < 0.05 || mv > 12) continue; /* (still, or through the tunnel) */
      const fr = c.frightened && c.frightened !== 0, col = n === "pac" ? COL.pac : c.dead ? COL.eyes : fr ? (G.frightened < 120 && Math.floor(G.frightened / 14) % 2 === 0 ? COL.white : COL.scared) : COL[n] || COL.white;
      if (Math.random() < Math.min(0.95, mv * 0.8)) trail.push({ x: x + rnd(-2.5, 2.5), y: y + rnd(-2.5, 2.5), vx: rnd(-1.5, 1.5), vy: rnd(-3, -0.5), age: 0, life: rnd(0.9, 1.8), sz: rnd(2.6, 4.2) * (c.dead ? 0.7 : 1), ph: rnd(0, TAU), fq: rnd(5, 11), s: speck(col) });
    }
    // the walls' glints: a few at a time, each a slow breath of light on the rock
    if (run > 0 && walls.length && /^(ready|normal|ateGhost)$/.test(mode)) { if (glints.length < 34 && Math.random() < run * 22) { const i = walls[Math.floor(Math.random() * walls.length)]; glints.push({ x: (i % 224) + 0.5, y: Math.floor(i / 224) + 0.5, age: 0, life: rnd(1.4, 3.2), sz: rnd(2.5, 4.5) }); } }

    for (const p of trail) { p.age += run; p.x += p.vx * run; p.y += p.vy * run; } trail = trail.filter((p) => p.age < p.life);
    for (const p of glints) p.age += run; glints = glints.filter((p) => p.age < p.life);
    for (const s of scores) { s.age += run; for (const p of s.px) if (p.free < 0 ? s.age >= p.at : true) { if (p.free < 0) p.free = 0; p.free += run; p.vx += Math.sin(p.free * 2 + p.ph) * 3 * run; p.x += p.vx * run; p.y += p.vy * run; p.vy *= Math.pow(0.6, run); } }
    scores = scores.filter((s) => s.px.some((p) => p.free < 0 || p.free < p.life));

    const sc = W / 224; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, H);
    if (walls.length && /^(ready|normal|ateGhost)$/.test(mode)) { // the shimmer: two fields drifting across each other, through the walls' pixels only
      sx.globalCompositeOperation = "source-over"; sx.clearRect(0, 0, 224, 288); sx.globalAlpha = 0.55;
      for (const [vx, vy, ph] of [[7, 4, 0], [-5, 6, 97]]) { const ox = ((T * vx + ph) % 256 + 256) % 256, oy = ((T * vy + ph) % 256 + 256) % 256; for (let a = -1; a < 1; a++) for (let b = -1; b < 2; b++) sx.drawImage(CA, ox + a * 256, oy + b * 256); }
      sx.globalAlpha = 1; sx.globalCompositeOperation = "destination-in"; sx.drawImage(mask, 0, 0);
      cx.imageSmoothingEnabled = false; cx.globalAlpha = 0.55 + 0.1 * Math.sin(T * 0.7); cx.drawImage(sh, 0, 0, W, H); cx.globalAlpha = 1; cx.imageSmoothingEnabled = true;
    }
    cx.setTransform(sc, 0, 0, sc, 0, 0); cx.globalCompositeOperation = "lighter";
    const blue = speck([140, 175, 255]);
    for (const p of glints) { const e = Math.sin(Math.PI * p.age / p.life); cx.globalAlpha = 0.55 * e * e; const z = p.sz; cx.drawImage(blue, p.x - z, p.y - z, 2 * z, 2 * z); }
    for (const p of trail) { const f = 1 - p.age / p.life, tw = 0.55 + 0.45 * Math.sin(p.age * p.fq + p.ph); cx.globalAlpha = Math.min(1, p.age * 12) * f * tw; const z = p.sz * (0.6 + 0.4 * f); cx.drawImage(p.s, p.x - z, p.y - z, 2 * z, 2 * z); }
    for (const s of scores) for (const p of s.px) {
      if (p.free < 0) { cx.globalAlpha = 1; cx.fillStyle = `rgb(${p.c[0]},${p.c[1]},${p.c[2]})`; cx.fillRect(p.x, p.y, 1, 1); continue; } // (whole: pixel for pixel as the game drew it)
      const f = Math.max(0, 1 - p.free / p.life), tw = 0.6 + 0.4 * Math.sin(p.free * p.fq + p.ph); if (f <= 0) continue;
      cx.globalAlpha = f * tw; const z = p.sz * (0.5 + 0.5 * Math.min(1, p.free * 3)) * (0.7 + 0.3 * f); cx.drawImage(speck(p.c), p.x + 0.5 - z, p.y + 0.5 - z, 2 * z, 2 * z);
    }
    cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over";
  }
  return { frame, hide() { cv.style.display = "none"; } };
}
