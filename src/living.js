/* Booze Elroy - living backgrounds (web edition, 2026-11-22: the author's idea, "space" and "ocean", backgrounds that move).
   Each is a 224x288 canvas painted afresh every frame and handed to the renderer like a picture, so every look (CRT,
   plain, TV, vector's backdrop, Lantern's dark) takes it as it takes the others. Dark like the pictures (baked at 25%,
   shown at 35%), and calm: they sit behind the maze. Pictures only: their randomness is Math.random, never the game's. */
(function (root) {
  "use strict";
  const W = 224, H = 288;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const canvas = (w = W, h = H) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  // space and ocean can be made wider / taller than the game's screen (W x H: the plain look's whole window, the author,
  // 2026-12-01): the game shows the 224x288 in the middle (ox, oy), laid out as before; the rest fills out round it
  const frame = (w, h) => ({ W: Math.max(W, Math.round(w || W)), H: Math.max(H, Math.round(h || H)) });

  // ---------------------------------------------------------------- space
  // drifting through deep space (the author: more colour, sparkling, not snow): stars come out of the distance near the
  // middle and spread slowly outward, brightening as they near; two layers of coloured nebulae turn slowly against each
  // other, breathing; a large spiral galaxy turns slowly; stars now and then flare into a four-pointed sparkle;
  // a shooting star every so often, once in a long while a satellite blinking its way across, and a flying saucer
  function space(w, h) {
    const { W, H } = frame(w, h), ox = (W - 224) / 2, oy = (H - 288) / 2, A = (W * H) / (224 * 288);
    const c = canvas(W, H), x = c.getContext("2d");
    const sky = x.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#04030f"); sky.addColorStop(1, "#08041a");
    const CX = W / 2, CY = oy + 288 * 0.45, S = 420, NS = Math.max(1, Math.hypot(W / 2, Math.max(CY, H - CY)) / 205); // (the nebula layers are bigger than the screen, so they can turn)
    const NEB_BOOST = 1.45; // (the author: the nebulae's colour "juuust a tad" stronger)
    const cloud = (blobs) => {
      const n = document.createElement("canvas"); n.width = S; n.height = S; const nx = n.getContext("2d");
      for (const [cx, cy, r, col, a0] of blobs) {
        const a = a0 * NEB_BOOST;
        const gr = nx.createRadialGradient(cx, cy, 0, cx, cy, r);
        gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.45, `rgba(${col},${a * 0.45})`); gr.addColorStop(1, `rgba(${col},0)`);
        nx.fillStyle = gr; nx.fillRect(0, 0, S, S);
      }
      return n;
    };
    const nebA = cloud([[130, 150, 130, "150,40,190", 0.32], [300, 260, 120, "200,50,120", 0.26], [220, 90, 70, "90,60,220", 0.24], [110, 320, 90, "170,60,150", 0.2]]);
    const nebB = cloud([[290, 130, 120, "20,140,170", 0.26], [130, 270, 130, "30,90,200", 0.26], [240, 330, 80, "40,170,150", 0.2], [330, 220, 60, "220,120,60", 0.14]]);
    // a spiral galaxy, baked once face-on, then drawn tilted (squashed along its tilt) and spun in its own plane
    // (the author: arms too thin, "like someone just drew a spiral": now broad, loosely wound arms that widen outward, a
    // glow under them, dust lanes along their inner edges, blue knots of new stars, a faint disc between, a big bright bulge)
    const spiral = (size, arms, inner, outer, coreCol) => {
      const g = document.createElement("canvas"); g.width = size; g.height = size;
      const q = g.getContext("2d"), m = size / 2, R = m - 2, WIND = 2.3 * Math.PI;
      const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;
      const col = (f) => (f < 0.35 ? inner : outer);
      const armAt = (arm, f) => arm * (Math.PI * 2 / arms) + f * WIND;
      const blob = (bx, by, r, c, a) => { const gl = q.createRadialGradient(bx, by, 0, bx, by, r); gl.addColorStop(0, `rgba(${c},${a})`); gl.addColorStop(1, `rgba(${c},0)`); q.fillStyle = gl; q.fillRect(bx - r, by - r, r * 2, r * 2); };
      blob(m, m, R, outer, 0.07); // the disc's faint light between the arms
      for (let i = 0; i < size * 6; i++) { // and its scattered stars
        const r = Math.abs(gauss()) * R * 0.55, a = rnd(0, Math.PI * 2);
        q.fillStyle = `rgba(${col(r / R)},${0.25 * Math.random() * (1 - r / R)})`; q.fillRect(m + Math.cos(a) * r, m + Math.sin(a) * r, 1, 1);
      }
      for (let arm = 0; arm < arms; arm++) for (let i = 0; i < 70; i++) { // the arms' glow, wide and widening
        const f = 0.08 + 0.92 * i / 70, ang = armAt(arm, f), r = f * R;
        blob(m + Math.cos(ang) * r, m + Math.sin(ang) * r, 4 + f * 13, col(f), 0.06 * (1 - f * 0.7));
      }
      for (let arm = 0; arm < arms; arm++) for (let i = 0; i < size * 16; i++) { // the arms' stars, scattered across their width
        const f = 0.06 + 0.94 * Math.pow(Math.random(), 0.8), w = 1.2 + f * 8, ang = armAt(arm, f) + gauss() * 0.12, r = f * R + gauss() * w;
        q.fillStyle = `rgba(${col(f)},${(1 - f * 0.75) * 0.5 * Math.random()})`;
        q.fillRect(m + Math.cos(ang) * r, m + Math.sin(ang) * r, 1, 1);
      }
      q.globalCompositeOperation = "destination-out"; // dust lanes along the arms' inner edges
      for (let arm = 0; arm < arms; arm++) for (let i = 0; i < size * 3; i++) {
        const f = 0.12 + 0.75 * Math.random(), ang = armAt(arm, f) - 0.16, r = f * R - 1.5 + gauss() * 1.2;
        q.fillStyle = `rgba(0,0,0,${0.35 * Math.random()})`; q.fillRect(m + Math.cos(ang) * r, m + Math.sin(ang) * r, 1, 1);
      }
      q.globalCompositeOperation = "source-over";
      for (let arm = 0; arm < arms; arm++) for (let i = 0; i < 9; i++) { // knots of new stars, blue-white, out along the arms
        const f = rnd(0.35, 0.9), ang = armAt(arm, f) + gauss() * 0.06, r = f * R, kx = m + Math.cos(ang) * r, ky = m + Math.sin(ang) * r;
        blob(kx, ky, rnd(2, 3.5), "170,200,255", 0.28); q.fillStyle = "rgba(220,235,255,0.6)"; q.fillRect(kx, ky, 1, 1);
      }
      blob(m, m, R * 0.38, coreCol, 0.45); blob(m, m, R * 0.16, coreCol, 0.7); // the bulge
      return g;
    };
    // one galaxy, large and still, turning slowly in its own tilted plane (the author, 2026-11-22: three small ones wandering
    // looked like smudges on the screen)
    const galaxy = { img: spiral(128, 2, "255,225,200", "150,185,255", "255,235,210"), x: 0.7, y: 0.24, tilt: -0.45, squash: 0.5, spin: 0.15 };
    const TINTS = ["255,255,255", "255,255,255", "170,200,255", "140,180,255", "255,220,160", "255,170,150", "220,170,255"];
    const tint = () => TINTS[Math.floor(rnd(0, TINTS.length))];
    const MAXR = Math.hypot(W, H) / 2 + 10;
    const star = (anywhere) => ({ a: rnd(0, Math.PI * 2), r: anywhere ? rnd(2, MAXR) : rnd(2, 30), v: rnd(0.025, 0.06), tw: rnd(0.5, 2.5), p: rnd(0, 7), tint: tint(), b: rnd(0.5, 1) });
    const stars = Array.from({ length: Math.round(170 * A) }, () => star(true));
    const still = Array.from({ length: Math.round(90 * A) }, () => ({ x: rnd(0, W), y: rnd(0, H), b: rnd(0.08, 0.22), tw: rnd(0.3, 1.5), p: rnd(0, 7), tint: tint() })); // (the far, unmoving ones)
    const sparkles = []; let nextSparkle = rnd(0.3, 1);
    let shoot = null, nextShoot = rnd(4, 9), sat = null, nextSat = rnd(30, 60), ufo = null, nextUfo = rnd(5, 15);
    const glint = (px, py, k, col, len) => { // a four-pointed sparkle: two thin spikes, brightest in the middle
      x.globalCompositeOperation = "lighter";
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const gr = x.createLinearGradient(px - dx * len, py - dy * len, px + dx * len, py + dy * len);
        gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(0.5, `rgba(${col},${0.8 * k})`); gr.addColorStop(1, `rgba(${col},0)`);
        x.fillStyle = gr; x.fillRect(px - dx * len - dy * 0.5, py - dy * len - dx * 0.5, dx * len * 2 + dy, dy * len * 2 + dx);
      }
      x.fillStyle = `rgba(255,255,255,${0.9 * k})`; x.fillRect(px - 0.5, py - 0.5, 1, 1);
      x.globalCompositeOperation = "source-over";
    };
    let noUfo = false; // (while Elroids plays: no saucer, it's the way in)
    return { canvas: c,
      // the saucer's middle on the screen, while one is crossing (clicking it opens Elroids: main.js)
      saucer: () => (ufo && !noUfo && ufo.x - ox > 4 && ufo.x - ox < 220 && ufo.y - oy > 0 && ufo.y - oy < 288 ? { x: ufo.x - ox, y: ufo.y - oy - 1 } : null),
      quietSaucer(q) { noUfo = !!q; if (q) ufo = null; else nextUfo = rnd(15, 30); },
      paint(t, dt) {
      x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
      x.fillStyle = sky; x.fillRect(0, 0, W, H);
      // nebulae: two layers turning slowly against each other, each breathing in its own time
      x.globalCompositeOperation = "lighter";
      for (const [neb, spin, br, ph] of [[nebA, 0.006, 0.17, 0], [nebB, -0.0045, 0.13, 2]]) {
        x.save(); x.globalAlpha = 0.75 + 0.25 * Math.sin(t * br + ph);
        x.translate(CX, CY); x.rotate(t * spin); x.scale(NS, NS); x.drawImage(neb, -S / 2, -S / 2); x.restore();
      }
      // the galaxy, turning
      { const sz = galaxy.img.width;
        x.save(); x.translate(ox + 224 * galaxy.x, oy + 288 * galaxy.y); x.rotate(galaxy.tilt); x.scale(1, galaxy.squash); x.rotate(t * galaxy.spin);
        x.drawImage(galaxy.img, -sz / 2, -sz / 2); x.restore(); }
      x.globalCompositeOperation = "source-over";
      for (const s of still) { x.fillStyle = `rgba(${s.tint},${s.b * (0.6 + 0.4 * Math.sin(t * s.tw + s.p))})`; x.fillRect(Math.floor(s.x), Math.floor(s.y), 1, 1); }
      // the stars we're drifting through: outward from the middle, faster and brighter as they near
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.r += s.r * s.v * dt + 0.6 * dt;
        if (s.r > MAXR) { stars[i] = star(false); continue; }
        const near = s.r / MAXR, px = CX + Math.cos(s.a) * s.r, py = CY + Math.sin(s.a) * s.r;
        const a = s.b * Math.min(1, near * 1.6) * (0.25 + 0.5 * near) * (0.7 + 0.3 * Math.sin(t * s.tw + s.p));
        x.fillStyle = `rgba(${s.tint},${a})`;
        const z = near > 0.75 ? 2 : 1; x.fillRect(Math.floor(px), Math.floor(py), z, z);
      }
      // sparkles: now and then a star flares into a four-pointed glint and fades
      if ((nextSparkle -= dt) <= 0) {
        nextSparkle = rnd(0.4, 1.4);
        const s = Math.random() < 0.5 ? stars[Math.floor(rnd(0, stars.length))] : null;
        const at = s ? { ref: s } : { x: rnd(4, W - 4), y: rnd(4, H - 4) };
        sparkles.push({ ...at, life: 0, len: rnd(0.8, 1.6), size: rnd(3, 7), col: s ? s.tint : tint() });
      }
      for (let i = sparkles.length - 1; i >= 0; i--) {
        const sp = sparkles[i]; sp.life += dt;
        if (sp.life >= sp.len) { sparkles.splice(i, 1); continue; }
        const k = Math.sin(Math.PI * sp.life / sp.len) ** 2;
        const px = sp.ref ? CX + Math.cos(sp.ref.a) * sp.ref.r : sp.x, py = sp.ref ? CY + Math.sin(sp.ref.a) * sp.ref.r : sp.y;
        glint(Math.floor(px) + 0.5, Math.floor(py) + 0.5, k * 0.6, sp.col, sp.size * (0.6 + 0.4 * k));
      }
      // a shooting star every 6-14 s: a quick streak, fading
      if ((nextShoot -= dt) <= 0 && !shoot) {
        const dir = Math.random() < 0.5 ? 1 : -1;
        shoot = { x: rnd(20, W - 20), y: rnd(0, oy + 144), vx: dir * rnd(140, 200), vy: rnd(60, 110), life: 0, len: rnd(0.55, 0.8) };
      }
      if (shoot) {
        shoot.life += dt;
        const k = shoot.life / shoot.len;
        if (k >= 1) { shoot = null; nextShoot = rnd(6, 14); } else {
          const hx = shoot.x + shoot.vx * shoot.life, hy = shoot.y + shoot.vy * shoot.life, fade = Math.sin(Math.PI * k);
          const tail = x.createLinearGradient(hx, hy, hx - shoot.vx * 0.12, hy - shoot.vy * 0.12);
          tail.addColorStop(0, `rgba(255,255,240,${0.6 * fade})`); tail.addColorStop(1, "rgba(255,255,240,0)");
          x.strokeStyle = tail; x.lineWidth = 1; x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx - shoot.vx * 0.12, hy - shoot.vy * 0.12); x.stroke();
        }
      }
      // a satellite, now and then: a tiny light crossing slowly, blinking
      if ((nextSat -= dt) <= 0 && !sat) {
        const ltr = Math.random() < 0.5;
        sat = { x: ltr ? -4 : W + 4, y: rnd(20, H - 20), vx: (ltr ? 1 : -1) * rnd(6, 9), vy: rnd(-2, 2) };
      }
      if (sat) {
        sat.x += sat.vx * dt; sat.y += sat.vy * dt;
        if (sat.x < -6 || sat.x > W + 6) { sat = null; nextSat = rnd(60, 120); } else {
          x.fillStyle = "rgba(220,220,230,0.35)"; x.fillRect(Math.floor(sat.x), Math.floor(sat.y), 1, 1);
          if ((t % 1.6) < 0.12) { x.fillStyle = "rgba(255,90,90,0.7)"; x.fillRect(Math.floor(sat.x), Math.floor(sat.y), 1, 1); }
        }
      }
      // a flying saucer, every half minute or so (the author, 2026-11-22: a nod to the arcade's vector saucers): white strokes,
      // across the screen, now and then jinking off on a diagonal and back
      if ((nextUfo -= dt) <= ox / 33 && !ufo && !noUfo) { const ltr = Math.random() < 0.5; ufo = { x: ltr ? -14 : W + 14, y: oy + rnd(30, 258), vx: (ltr ? 1 : -1) * rnd(28, 38), vy: 0, turn: rnd(0.8, 1.8) }; }
      if (ufo) {
        if ((ufo.turn -= dt) <= 0) { ufo.turn = rnd(0.8, 1.8); ufo.vy = [0, 22, -22][Math.floor(rnd(0, 3))]; }
        ufo.x += ufo.vx * dt; ufo.y += ufo.vy * dt;
        if (ufo.y < oy + 12 || ufo.y > oy + 276) { ufo.vy = -ufo.vy; ufo.y = Math.max(oy + 12, Math.min(oy + 276, ufo.y)); } // (within the game's height: clickable)
        if (ufo.x < -16 || ufo.x > W + 16) { ufo = null; nextUfo = rnd(15, 30); } else {
          const ux = Math.round(ufo.x) + 0.5, uy = Math.round(ufo.y) + 0.5, P = (pts) => { x.moveTo(ux + pts[0], uy + pts[1]); for (let i = 2; i < pts.length; i += 2) x.lineTo(ux + pts[i], uy + pts[i + 1]); };
          x.strokeStyle = "rgba(235,240,255,0.6)"; x.lineWidth = 1; x.lineJoin = "miter"; x.beginPath();
          P([-10, 0, -4, 4, 4, 4, 10, 0, 4, -3, -4, -3, -10, 0, 10, 0]); // hull, and the band round its middle
          P([-4, -3, -2, -6, 2, -6, 4, -3]); // dome
          x.stroke();
        }
      }
    } };
  }

  // ---------------------------------------------------------------- ocean
  // deep water: light rays swaying down from a shimmering surface, bubbles rising, specks of marine snow drifting in the
  // current, kelp swaying from the floor, a small school of fish passing now and then, and once in a long while a whale,
  // far off, a shadow gliding by
  function ocean(w, h) {
    const { W, H } = frame(w, h), ox = (W - 224) / 2, oy = (H - 288) / 2, A = (W * H) / (224 * 288);
    const c = canvas(W, H), x = c.getContext("2d");
    const water = x.createLinearGradient(0, 0, 0, H);
    water.addColorStop(0, "#0b3a4e"); water.addColorStop(0.35, "#06223a"); water.addColorStop(1, "#020a16");
    // a light ray, baked once: bright at the top, fading down, soft at the sides
    const ray = document.createElement("canvas"); ray.width = 32; ray.height = H;
    { const r = ray.getContext("2d"), v = r.createLinearGradient(0, 0, 0, H);
      v.addColorStop(0, "rgba(150,230,255,0.16)"); v.addColorStop(0.6, "rgba(120,210,255,0.05)"); v.addColorStop(1, "rgba(120,210,255,0)");
      r.fillStyle = v; r.fillRect(0, 0, 32, H);
      r.globalCompositeOperation = "destination-in";
      const s = r.createLinearGradient(0, 0, 32, 0);
      s.addColorStop(0, "rgba(0,0,0,0)"); s.addColorStop(0.5, "rgba(0,0,0,1)"); s.addColorStop(1, "rgba(0,0,0,0)");
      r.fillStyle = s; r.fillRect(0, 0, 32, H); }
    const r0 = Math.ceil(ox / 38), rays = Array.from({ length: 6 + 2 * r0 }, (_, i) => ({ x: ox + 10 + (i - r0) * 38 + rnd(-8, 8), w: rnd(14, 30), sw: rnd(0.15, 0.3), p: rnd(0, 7), a: rnd(0.6, 1) }));
    // the surface's shimmer: a small strip computed pixel by pixel (caustic ripples, sums of sines)
    const SH = 28, surf = document.createElement("canvas"); surf.width = W; surf.height = SH;
    const sctx = surf.getContext("2d"), simg = sctx.createImageData(W, SH);
    const snow = Array.from({ length: Math.round(70 * A) }, () => ({ x: rnd(0, W), y: rnd(0, H), v: rnd(1.5, 4), s: Math.random() < 0.2 ? 2 : 1, a: rnd(0.08, 0.22), p: rnd(0, 7) }));
    const bubbles = [], VENTS = [{ x: ox + 38, every: 0.9 }, { x: ox + 171, every: 1.4 }];
    for (let vx = ox - 95; vx > 12; vx -= 190) VENTS.push({ x: vx, every: rnd(1, 1.6) }); // (and out to the sides)
    for (let vx = ox + 224 + 95; vx < W - 12; vx += 190) VENTS.push({ x: vx, every: rnd(1, 1.6) });
    for (const v of VENTS) v.next = rnd(0, v.every);
    const k0 = Math.ceil(ox / 26), kelp = Array.from({ length: 9 + 2 * k0 }, (_, i) => ({ x: ox + 6 + (i - k0) * 26 + rnd(-6, 6), h: rnd(60, 130), p: rnd(0, 7), sp: rnd(0.4, 0.7), w: rnd(2, 3.5),
      col: Math.random() < 0.5 ? "rgba(6,34,30,0.95)" : "rgba(10,44,34,0.9)" }));
    let school = null, nextSchool = rnd(8, 15), whale = null, nextWhale = rnd(35, 60);
    return { canvas: c, paint(t, dt) {
      x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
      x.fillStyle = water; x.fillRect(0, 0, W, H);
      // a whale, far off: a shadow gliding slowly across the middle depths, every couple of minutes
      if ((nextWhale -= dt) <= 0 && !whale) { const ltr = Math.random() < 0.5; whale = { x: ltr ? -110 : W + 110, y: oy + rnd(110, 180), dir: ltr ? 1 : -1 }; }
      if (whale) {
        whale.x += whale.dir * 7 * dt;
        if (whale.x < -120 || whale.x > W + 120) { whale = null; nextWhale = rnd(90, 150); } else {
          const wy = whale.y + Math.sin(t * 0.3) * 3, tail = Math.sin(t * 1.1) * 6;
          x.save(); x.translate(whale.x, wy); x.scale(whale.dir, 1);
          x.fillStyle = "rgba(1,10,20,0.55)"; x.beginPath();
          x.moveTo(45, 0); x.quadraticCurveTo(40, -14, 5, -15); x.quadraticCurveTo(-30, -14, -55, -3); // head and back
          x.lineTo(-75, -10 + tail); x.lineTo(-70, 0 + tail * 0.3); x.lineTo(-76, 9 + tail); x.lineTo(-55, 3); // tail flukes
          x.quadraticCurveTo(-20, 12, 10, 11); x.quadraticCurveTo(35, 10, 45, 0); x.fill(); // belly
          x.beginPath(); x.moveTo(5, 8); x.quadraticCurveTo(-5, 22, -14, 24); x.quadraticCurveTo(-6, 14, -6, 9); x.fill(); // flipper
          x.restore();
        }
      }
      // light rays swaying down from the surface
      x.globalCompositeOperation = "lighter";
      for (const r of rays) {
        const sway = Math.sin(t * r.sw + r.p) * 10, a = r.a * (0.6 + 0.4 * Math.sin(t * r.sw * 1.7 + r.p * 2));
        x.save(); x.globalAlpha = a; x.translate(r.x + sway, 0); x.transform(1, 0, -0.25 + Math.sin(t * r.sw * 0.7 + r.p) * 0.06, 1, 0, 0);
        x.drawImage(ray, -r.w / 2, 0, r.w, H); x.restore();
      }
      // the surface shimmering
      const d = simg.data;
      for (let j = 0; j < SH; j++) {
        const fall = Math.pow(1 - j / SH, 2);
        for (let i = 0; i < W; i++) {
          const v = Math.sin(i * 0.11 + t * 1.3 + Math.sin(j * 0.3 + t * 0.7) * 2) + Math.sin(i * 0.07 - t * 0.9 + j * 0.2) + Math.sin((i + j * 2) * 0.05 + t * 0.5);
          const k = Math.max(0, v - 1.2) * fall * 70, o = (j * W + i) * 4;
          d[o] = 120; d[o + 1] = 220; d[o + 2] = 255; d[o + 3] = Math.min(255, k);
        }
      }
      sctx.putImageData(simg, 0, 0); x.drawImage(surf, 0, 0);
      x.globalCompositeOperation = "source-over";
      // marine snow, drifting down in the current
      for (const s of snow) {
        s.y += s.v * dt; s.x += (2 + Math.sin(t * 0.4 + s.p) * 3) * dt;
        if (s.y > H) { s.y = -2; s.x = rnd(0, W); } if (s.x > W) s.x -= W;
        x.fillStyle = `rgba(190,220,230,${s.a})`; x.fillRect(Math.floor(s.x), Math.floor(s.y), s.s, s.s);
      }
      // kelp swaying from the floor, a little more at the tips
      x.lineCap = "round";
      for (const k of kelp) {
        x.strokeStyle = k.col; let px = k.x, py = H + 2;
        for (let s = 1; s <= 12; s++) {
          const f = s / 12, nx = k.x + Math.sin(t * k.sp + k.p + f * 2) * 10 * f * f, ny = H + 2 - k.h * f;
          x.lineWidth = k.w * (1 - f * 0.6); x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke();
          px = nx; py = ny;
        }
      }
      // bubbles: streams from two vents in the kelp, and the odd stray one
      for (const v of VENTS) if ((v.next -= dt) <= 0) { v.next = v.every * rnd(0.4, 1.6); bubbles.push({ x: v.x + rnd(-2, 2), y: H - 4, r: rnd(0.8, 2), v: rnd(14, 22), p: rnd(0, 7) }); }
      if (Math.random() < dt * 0.4 * W / 224) bubbles.push({ x: rnd(0, W), y: H - 2, r: rnd(0.6, 1.4), v: rnd(10, 16), p: rnd(0, 7) });
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i]; b.y -= b.v * dt; b.r += dt * 0.08;
        if (b.y < SH * 0.4) { bubbles.splice(i, 1); continue; }
        const bx = b.x + Math.sin(t * 3 + b.p) * 1.5;
        x.strokeStyle = "rgba(170,230,255,0.32)"; x.lineWidth = 0.8; x.beginPath(); x.arc(bx, b.y, b.r, 0, Math.PI * 2); x.stroke();
        x.fillStyle = "rgba(230,250,255,0.4)"; x.fillRect(Math.floor(bx - b.r * 0.4), Math.floor(b.y - b.r * 0.5), 1, 1);
      }
      // a small school of fish, now and then, swimming across together
      if ((nextSchool -= dt) <= 0 && !school) {
        const ltr = Math.random() < 0.5, y = oy + rnd(60, 198);
        school = { x: ltr ? -30 : W + 30, dir: ltr ? 1 : -1, v: rnd(16, 24), fish: Array.from({ length: Math.floor(rnd(5, 10)) }, () => ({ dx: rnd(-22, 22), dy: rnd(-12, 12) + y, p: rnd(0, 7) })) };
      }
      if (school) {
        school.x += school.dir * school.v * dt;
        if (school.x < -60 || school.x > W + 60) { school = null; nextSchool = rnd(14, 28); } else {
          x.fillStyle = "rgba(120,170,190,0.33)";
          for (const f of school.fish) {
            const fx = Math.floor(school.x + f.dx), fy = Math.floor(f.dy + Math.sin(t * 2 + f.p) * 2), tl = school.dir > 0 ? -1 : 1;
            x.fillRect(fx - 2, fy, 5, 2); x.fillRect(fx - 1, fy - 1, 3, 1); // body
            x.fillRect(fx + tl * 3, fy - (Math.sin(t * 9 + f.p) > 0 ? 1 : 0), 1, 3); // tail, flicking
          }
        }
      }
    } };
  }


  // ---------------------------------------------------------------- bar
  // LAST CALL's own (the author, 2026-11-22: "Cheers colours, brown / mahogany bar wood"; not in the Options list): a dark
  // mahogany-panelled wall, a back bar of bottles on two shelves with the odd glint, three brass pendant lamps swaying a
  // little in warm pools of light, a neon martini sign humming (it only ever dims, never flashes), dust in the lamplight
  function bar() {
    const c = canvas(), x = c.getContext("2d");
    // the wall, baked once: planks of mahogany with grain, darker toward the edges
    const wall = canvas(), w = wall.getContext("2d");
    for (let px = 0, k = 0; px < W; k++) {
      const pw = 18 + Math.floor(rnd(0, 10)), base = [52 + rnd(-6, 6), 22 + rnd(-4, 4), 12 + rnd(-3, 3)];
      const gr = w.createLinearGradient(px, 0, px + pw, 0);
      gr.addColorStop(0, `rgb(${base[0] * 0.8},${base[1] * 0.8},${base[2] * 0.8})`); gr.addColorStop(0.5, `rgb(${base[0]},${base[1]},${base[2]})`); gr.addColorStop(1, `rgb(${base[0] * 0.75},${base[1] * 0.75},${base[2] * 0.75})`);
      w.fillStyle = gr; w.fillRect(px, 0, pw, H);
      w.fillStyle = "rgba(10,3,1,0.8)"; w.fillRect(px + pw - 1, 0, 1, H); // the seam
      for (let i = 0; i < 22; i++) { // grain: long wavy streaks
        const gx = px + rnd(1, pw - 2), a = rnd(0.05, 0.16), dark = Math.random() < 0.6;
        w.strokeStyle = dark ? `rgba(20,6,2,${a})` : `rgba(120,60,30,${a * 0.6})`; w.lineWidth = rnd(0.4, 1.1); w.beginPath();
        for (let y = 0; y <= H; y += 12) { const ox = gx + Math.sin(y * 0.02 + i) * rnd(0.3, 1.5); if (y) w.lineTo(ox, y); else w.moveTo(ox, y); }
        w.stroke();
      }
      px += pw;
    }
    // a wainscot rail across the middle and a darker lower wall, and the back bar's two shelves at the top
    w.fillStyle = "rgba(0,0,0,0.25)"; w.fillRect(0, 150, W, H - 150);
    w.fillStyle = "rgba(150,90,40,0.25)"; w.fillRect(0, 148, W, 2);
    const shelves = [44, 74];
    const bottles = [];
    for (const sy of shelves) {
      w.fillStyle = "#2a1006"; w.fillRect(0, sy, W, 3); w.fillStyle = "rgba(170,110,60,0.35)"; w.fillRect(0, sy, W, 1);
      for (let bx = 4; bx < W - 6;) { // bottles: muted ambers, greens, clears and reds, all sorts of shapes
        const bw = Math.floor(rnd(5, 9)), bh = Math.floor(rnd(14, 24)), neck = Math.floor(rnd(4, 9)), col = [[90, 50, 18], [40, 70, 34], [70, 80, 82], [96, 26, 22], [110, 80, 30]][Math.floor(rnd(0, 5))];
        w.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},0.85)`;
        w.fillRect(bx, sy - bh + neck, bw, bh - neck); w.fillRect(bx + Math.floor(bw / 2) - 1, sy - bh, 2, neck); // body and neck
        w.fillStyle = "rgba(255,240,200,0.12)"; w.fillRect(bx + 1, sy - bh + neck + 1, 1, bh - neck - 3); // a sheen down one side
        bottles.push({ x: bx + 1, y: sy - bh + neck + 2 + Math.floor(rnd(0, 4)) });
        bx += bw + Math.floor(rnd(1, 4));
      }
    }
    // edges darker
    const vg = w.createRadialGradient(W / 2, H * 0.45, 40, W / 2, H * 0.45, H * 0.75);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.6)"); w.fillStyle = vg; w.fillRect(0, 0, W, H);
    const lamps = [{ x: 40, p: 0 }, { x: 112, p: 2.1 }, { x: 184, p: 4.2 }];
    const glints = [];
    const motes = Array.from({ length: 40 }, () => ({ x: rnd(0, W), y: rnd(20, H), v: rnd(1, 3), p: rnd(0, 7), a: rnd(0.15, 0.4) }));
    let neonDim = 0, nextDim = rnd(4, 9);
    // the neon martini: a few strokes (pink glass, teal olive), the light round it drawn soft
    const neon = (k) => {
      const nx = 186, ny = 108;
      x.save(); x.globalCompositeOperation = "lighter"; x.lineJoin = "round"; x.lineCap = "round";
      const strokes = () => { x.beginPath(); x.moveTo(nx - 12, ny - 10); x.lineTo(nx + 12, ny - 10); x.lineTo(nx, ny + 2); x.closePath(); x.moveTo(nx, ny + 2); x.lineTo(nx, ny + 12); x.moveTo(nx - 6, ny + 12); x.lineTo(nx + 6, ny + 12); };
      for (const [lw, a] of [[5, 0.12], [2.5, 0.25], [1, 0.8]]) { x.strokeStyle = `rgba(255,90,200,${a * k})`; x.lineWidth = lw; strokes(); x.stroke(); }
      for (const [r, a] of [[4, 0.15], [2, 0.8]]) { x.fillStyle = `rgba(60,255,210,${a * k})`; x.beginPath(); x.arc(nx + 4, ny - 6, r, 0, Math.PI * 2); x.fill(); }
      x.restore();
    };
    // a painted sign on the wall, BOOZE ELROY in gold leaf, with the game's flourishes under it: a row of dots, an energizer
    // at each end, Pac-Man chomping along from the left and Blinky waiting at the right (the author; an arcade cabinet came
    // first and didn't fit); a gold glint sweeps the letters now and then
    const SX = 70, SY = 95, SW = 84, SH = 25;
    const F5 = { B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"], O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
      Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"], E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
      L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"], R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
      Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"] };
    const letters = (col) => { // the words, in one colour, on a sign-sized canvas
      const cv = document.createElement("canvas"); cv.width = SW; cv.height = SH; const q = cv.getContext("2d"); q.fillStyle = col;
      let lx = Math.round((SW - 11 * 6 + 1) / 2);
      for (const ch of "BOOZE ELROY") { if (F5[ch]) F5[ch].forEach((row, ry) => { for (let rx = 0; rx < 5; rx++) if (row[rx] === "1") q.fillRect(lx + rx, 3 + ry, 1, 1); }); lx += 6; }
      return cv;
    };
    const sign = document.createElement("canvas"); sign.width = SW; sign.height = SH;
    { const q = sign.getContext("2d"), art = (rows, ax, ay, pal) => rows.forEach((row, ry) => { for (let rx = 0; rx < row.length; rx++) if (pal[row[rx]]) { q.fillStyle = pal[row[rx]]; q.fillRect(ax + rx, ay + ry, 1, 1); } });
      q.fillStyle = "#1c0a04"; q.fillRect(0, 0, SW, SH); // the board
      for (let i = 0; i < 6; i++) { q.fillStyle = `rgba(90,40,16,${rnd(0.15, 0.35)})`; q.fillRect(1, Math.floor(rnd(1, SH - 1)), SW - 2, 1); } // its grain
      q.strokeStyle = "#b8862e"; q.lineWidth = 1; q.strokeRect(0.5, 0.5, SW - 1, SH - 1); // a gold frame
      q.fillStyle = "rgba(255,220,140,0.35)"; q.fillRect(1, 1, SW - 2, 1);
      q.drawImage(letters("#3a1804"), 1, 1); q.drawImage(letters("#e8b040"), 0, 0); // gold leaf, a shadow under it
      const dy = 16; // the flourishes: dots, an energizer at each end, Pac-Man and Blinky
      for (let dx = 20; dx <= SW - 22; dx += 4) { q.fillStyle = "#ffb8ae"; q.fillRect(dx, dy + 3, 1, 1); }
      for (const ex of [14, SW - 17]) { q.fillStyle = "#ffb8ae"; q.fillRect(ex, dy + 2, 3, 3); q.clearRect(ex, dy + 2, 1, 1); q.clearRect(ex + 2, dy + 2, 1, 1); q.clearRect(ex, dy + 4, 1, 1); q.clearRect(ex + 2, dy + 4, 1, 1); q.fillStyle = "#ffb8ae"; q.fillRect(ex + 1, dy + 2, 1, 3); q.fillRect(ex, dy + 3, 3, 1); }
      art(["..YYY..", ".YYYYY.", "YYYY...", "YYY....", "YYYY...", ".YYYYY.", "..YYY.."], 4, dy, { Y: "#ffff00" });
      art(["..RRR..", ".RRRRR.", "RWBRWBR", "RRRRRRR", "RRRRRRR", "RRRRRRR", "R.R.R.R"], SW - 11, dy, { R: "#ff0000", W: "#ffffff", B: "#2121ff" });
    }
    const signShine = letters("#fff4c8");
    let shineAt = rnd(3, 6), shineT = -1;
    function drawSign(t, dt) {
      x.fillStyle = "rgba(0,0,0,0.45)"; x.fillRect(SX + 2, SY + 2, SW, SH); // its shadow on the wall
      x.drawImage(sign, SX, SY);
      x.fillStyle = "#c8a050"; for (const [a, b] of [[2, 2], [SW - 3, 2], [2, SH - 3], [SW - 3, SH - 3]]) x.fillRect(SX + a, SY + b, 1, 1); // brass screws
      if (shineT < 0 && (shineAt -= dt) <= 0) shineT = 0;
      if (shineT >= 0) { // the glint, sweeping left to right across the letters
        shineT += dt; const sx = -8 + shineT * 90;
        if (sx > SW + 8) { shineT = -1; shineAt = rnd(5, 9); } else { x.save(); x.beginPath(); x.rect(SX + sx, SY, 5, SH); x.clip(); x.drawImage(signShine, SX, SY); x.restore(); }
      }
    }
    return { canvas: c, paint(t, dt) {
      x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
      x.drawImage(wall, 0, 0);
      drawSign(t, dt);
      // the lamps: swaying a little on their cords, warm pools of light breathing
      x.globalCompositeOperation = "lighter";
      for (const L of lamps) {
        const sway = Math.sin(t * 0.7 + L.p) * 3, lx = L.x + sway, ly = 22, br = 0.85 + 0.15 * Math.sin(t * 1.3 + L.p * 2);
        const pool = x.createRadialGradient(lx, ly + 30, 4, lx, ly + 60, 90);
        pool.addColorStop(0, `rgba(255,170,80,${0.2 * br})`); pool.addColorStop(1, "rgba(255,140,60,0)");
        x.fillStyle = pool; x.fillRect(lx - 100, ly, 200, 170);
        const bulb = x.createRadialGradient(lx, ly + 3, 0, lx, ly + 3, 10); bulb.addColorStop(0, `rgba(255,230,170,${0.8 * br})`); bulb.addColorStop(1, "rgba(255,180,90,0)");
        x.fillStyle = bulb; x.fillRect(lx - 10, ly - 7, 20, 20);
      }
      x.globalCompositeOperation = "source-over";
      for (const L of lamps) { // their cords and brass shades
        const sway = Math.sin(t * 0.7 + L.p) * 3, lx = L.x + sway;
        x.strokeStyle = "rgba(20,10,4,0.9)"; x.lineWidth = 1; x.beginPath(); x.moveTo(L.x, 0); x.lineTo(lx, 18); x.stroke();
        x.fillStyle = "#6a4a1a"; x.beginPath(); x.moveTo(lx - 7, 24); x.lineTo(lx + 7, 24); x.lineTo(lx + 3, 17); x.lineTo(lx - 3, 17); x.closePath(); x.fill();
        x.fillStyle = "rgba(220,170,80,0.6)"; x.fillRect(lx - 7, 23, 14, 1);
      }
      // glints on the bottles, now and then
      if (Math.random() < dt * 1.2) { const b = bottles[Math.floor(rnd(0, bottles.length))]; glints.push({ x: b.x, y: b.y, life: 0, len: rnd(0.5, 1.1) }); }
      for (let i = glints.length - 1; i >= 0; i--) {
        const g = glints[i]; g.life += dt; if (g.life >= g.len) { glints.splice(i, 1); continue; }
        const k = Math.sin(Math.PI * g.life / g.len); x.fillStyle = `rgba(255,245,215,${0.7 * k})`; x.fillRect(g.x, g.y, 1, 2);
        if (k > 0.6) { x.fillStyle = `rgba(255,245,215,${0.35 * k})`; x.fillRect(g.x - 1, g.y + 0.5, 3, 1); }
      }
      // the neon sign: humming, and now and then stuttering dim (only ever dimmer, never a flash)
      if ((nextDim -= dt) <= 0) { neonDim = rnd(0.25, 0.6); nextDim = rnd(5, 11); }
      const stutter = neonDim > 0 ? 0.45 + 0.25 * Math.sin(neonDim * 40) : 1; if (neonDim > 0) neonDim -= dt;
      neon((0.82 + 0.08 * Math.sin(t * 2.3)) * stutter);
      // dust drifting in the lamplight
      for (const m of motes) {
        m.y -= m.v * dt * 0.6; m.x += Math.sin(t * 0.5 + m.p) * dt * 1.5; if (m.y < 18) { m.y = H; m.x = rnd(0, W); }
        const near = Math.min(...lamps.map((L) => Math.abs(m.x - L.x))), lit = Math.max(0, 1 - near / 60);
        if (lit > 0.05) { x.fillStyle = `rgba(255,220,160,${m.a * lit})`; x.fillRect(Math.floor(m.x), Math.floor(m.y), 1, 1); }
      }
    } };
  }

  // ---------------------------------------------------------------- meadow
  // a hidden clearing high on a forested mountainside (the author, 2026-12-02: "peaceful, hidden, lush"): late golden light
  // slanting in from the upper left through the pines, hazy ridges and snowy peaks far off, slow clouds; tall grass and
  // wildflowers swaying as gusts of wind roll across; a lazy river out of the trees at one side, winding across, ripples drifting
  // downstream, reeds and cattails on its banks; pollen drifting and catching the light; and wildlife (the author: "more
  // wildlife"): deer stepping out of the trees to graze, a fawn among them now and then, a bunny hopping through the grass,
  // a fox trotting along the treeline, songbirds flitting across, a flock passing over, a hawk circling high, a butterfly
  function meadow(w, h) {
    const { W, H } = frame(w, h), ox = (W - 224) / 2, oy = (H - 288) / 2, A = (W * H) / (224 * 288);
    const c = canvas(W, H), x = c.getContext("2d");
    const HZ = oy + 132; // the meadow's far edge, where the trees stand
    const CL = ox + 44, CR = ox + 180; // the clearing: no trees in front between these
    // ridge lines: sums of sines, a different set for each (sharp tent-shaped peaks were tried and reverted: the author)
    const ridge = (base, amp, seed) => { const f = [rnd(0.008, 0.014), rnd(0.02, 0.035), rnd(0.05, 0.09)], p = [seed, seed * 2.1, seed * 3.7];
      return (px) => base - amp * (0.55 * Math.sin(px * f[0] + p[0]) + 0.3 * Math.sin(px * f[1] + p[1]) + 0.15 * Math.abs(Math.sin(px * f[2] + p[2]))); };
    // a conifer, baked once, every one its own (the author: the first, symmetric zigzag tiers looked "stick-figure cut/paste
    // cartoonish"): a slightly leaning, tapering trunk; whorls of uneven drooping branches from the bottom up, each with needles
    // hanging under it and its upper edge catching the low sun from the left; narrow spruces, broad firs and the odd scraggly
    // one with gaps and a broken top; needle texture; the far ones hazier (haze 0-1 toward the distance's blue-grey)
    const HAZE = [34, 42, 58];
    const pine = (ht, base, lit, haze = 0) => {
      const kind = Math.random(), wr = kind < 0.45 ? rnd(0.24, 0.3) : kind < 0.85 ? rnd(0.32, 0.4) : rnd(0.28, 0.36);
      const wd = Math.ceil(ht * wr * 1.3) + 4, hh = ht + 3, p = canvas(wd, hh), q = p.getContext("2d");
      const tone = (k, a = 1) => `rgba(${base.map((v, i) => Math.round(Math.min(255, v * k) + (HAZE[i] - Math.min(255, v * k)) * haze)).join(",")},${a})`;
      const lean = rnd(-0.05, 0.05), cx = (y) => wd / 2 + lean * (ht - y), sc = Math.max(1, ht / 70);
      const scraggly = kind >= 0.85, broken = scraggly && Math.random() < 0.5, top = broken ? ht * rnd(0.07, 0.16) : ht * 0.05, bot = ht * rnd(0.82, 0.9);
      q.fillStyle = `rgba(${Math.round(16 + 14 * haze)},${Math.round(11 + 20 * haze)},${Math.round(8 + 30 * haze)},1)`; // the trunk
      q.beginPath(); q.moveTo(cx(hh) - 0.6 - ht * 0.012, hh); q.lineTo(cx(top) - 0.35, top); q.lineTo(cx(top) + 0.35, top); q.lineTo(cx(hh) + 0.6 + ht * 0.012, hh); q.fill();
      if (!broken) { q.fillStyle = tone(0.9); q.fillRect(cx(0) - 0.5, 0, 1, top + 2); } // the leader
      const ys = []; for (let y = top; y < bot; y += rnd(1.4, 3) * sc) ys.push(y);
      for (let n = ys.length - 1; n >= 0; n--) {
        const y = ys[n], f = (y - top) / (bot - top), hwMax = wd / 2 - 2;
        let hw = hwMax * (0.07 + 0.93 * Math.pow(f, kind < 0.45 ? 0.95 : 0.78)) * rnd(0.7, 1.12);
        if (scraggly && Math.random() < 0.14) hw *= rnd(0.25, 0.5); // (gaps)
        const c0 = cx(y), thick = Math.max(1, (0.8 + f * 2.2) * sc);
        for (const side of Math.random() < 0.5 ? [-1, 1] : [1, -1]) {
          const sw = hw * rnd(0.75, 1.1), droop = sw * rnd(0.22, 0.5), tx = c0 + side * sw, ty = y + droop;
          q.fillStyle = tone(rnd(0.75, 1.05));
          q.beginPath(); q.moveTo(c0, y - thick * 0.6);
          q.quadraticCurveTo(c0 + side * sw * 0.55, y - thick * 0.5, tx, ty);
          q.quadraticCurveTo(c0 + side * sw * 0.5, y + thick + droop * 0.45, c0, y + thick * 1.2); q.fill();
          q.strokeStyle = tone(0.62); q.lineWidth = 0.8; q.beginPath(); // needles hanging under it
          for (let k = 0, nk = Math.ceil(sw / 1.6); k < nk; k++) { const u = rnd(0.15, 1), bx = c0 + side * sw * u, by = y + droop * u * u + thick * 0.4; q.moveTo(bx, by); q.lineTo(bx + side * rnd(0, 0.8), by + rnd(0.8, 2.2) * sc); }
          q.stroke();
          if (lit) { // its upper edge in the sun, mostly on the left
            q.strokeStyle = lit.replace(/[\d.]+\)$/, (m) => `${parseFloat(m) * (side < 0 ? 1 : 0.3) * (1 - haze * 0.6)})`); q.lineWidth = 0.7;
            q.beginPath(); q.moveTo(c0 + side * sw * 0.25, y - thick * 0.45); q.quadraticCurveTo(c0 + side * sw * 0.6, y - thick * 0.35 + droop * 0.2, tx, ty); q.stroke();
          }
        }
      }
      q.globalCompositeOperation = "source-atop";
      for (let i = 0, ni = wd * hh * 0.18; i < ni; i++) { q.fillStyle = Math.random() < 0.6 ? "rgba(0,0,0,0.22)" : "rgba(140,150,100,0.07)"; q.fillRect(Math.floor(rnd(0, wd)), Math.floor(rnd(0, hh)), 1, 1); } // needle texture
      const side = q.createLinearGradient(0, 0, wd, 0); // sun on the left, shade on the right
      side.addColorStop(0, lit ? lit.replace(/[\d.]+\)$/, (m) => `${parseFloat(m) * 0.6})`) : "rgba(0,0,0,0)"); side.addColorStop(0.5, "rgba(0,0,0,0)"); side.addColorStop(1, "rgba(0,0,0,0.3)");
      q.fillStyle = side; q.fillRect(0, 0, wd, hh);
      return p;
    };
    // the far scene, baked: sky, peaks, two hazy ridges, the far treeline
    // (the sky on its own, the land (peaks, ridges, treeline) over it with nothing above the ridges, so the clouds go between
    // them whole: the land used to be drawn with the sky in it below a line, cutting every cloud off straight along it)
    const skyC = canvas(W, H), back = canvas(W, H), b = back.getContext("2d");
    { const sc = skyC.getContext("2d"), sky = sc.createLinearGradient(0, oy, 0, HZ);
      sky.addColorStop(0, "#0f1a30"); sky.addColorStop(0.45, "#2c3350"); sky.addColorStop(1, "#56443a");
      sc.fillStyle = sky; sc.fillRect(0, 0, W, H);
      const far = ridge(oy + 66, 30, rnd(0, 6)), mid = ridge(oy + 98, 16, rnd(0, 6)), near = ridge(oy + 118, 9, rnd(0, 6));
      b.fillStyle = "#1e263a"; b.beginPath(); b.moveTo(0, H); for (let px = 0; px <= W; px += 2) b.lineTo(px, far(px)); b.lineTo(W, H); b.fill();
      b.save(); b.clip(); // snow on the high peaks, catching the low sun on their left faces
      for (let px = 0; px <= W; px += 1) { const top = far(px); if (top < oy + 50) { const d = oy + 50 - top; b.fillStyle = `rgba(200,195,210,${Math.min(0.3, d / 40)})`; b.fillRect(px, top, 1, Math.min(7, d * 0.4) + 1); } } // (only the highest peaks)
      b.restore();
      const haze = b.createLinearGradient(0, oy + 60, 0, HZ); haze.addColorStop(0, "rgba(90,80,90,0)"); haze.addColorStop(1, "rgba(90,78,70,0.35)");
      b.fillStyle = haze; b.fillRect(0, oy + 40, W, HZ - oy - 40);
      b.fillStyle = "#172030"; b.beginPath(); b.moveTo(0, H); for (let px = 0; px <= W; px += 2) b.lineTo(px, mid(px)); b.lineTo(W, H); b.fill();
      b.fillStyle = "#121c22"; b.beginPath(); b.moveTo(0, H); for (let px = 0; px <= W; px += 2) b.lineTo(px, near(px)); b.lineTo(W, H); b.fill();
      // tiny pines along the ridges, then the far treeline round the meadow
      for (let px = rnd(0, 4); px < W; px += rnd(2.5, 6)) { const t = pine(Math.round(rnd(6, 11)), [12, 22, 24], null, 0.45); b.drawImage(t, px - t.width / 2, near(px) - t.height + 3); }
      for (let px = rnd(0, 4); px < W; px += rnd(3, 9)) { const t = pine(Math.round(rnd(13, 28)), Math.random() < 0.5 ? [12, 24, 16] : [14, 28, 18], "rgba(150,130,70,0.3)", 0.22); b.drawImage(t, px - t.width / 2, HZ - t.height + 4 + rnd(-2, 2)); }
    }
    // the river (the author, 2026-12-02: "a lazy river coursing through the scene"; then "no pointy river": it narrowed to a
    // point at the far end): it comes in from one side, out of the trees partway across the meadow, already a fair width,
    // swings across in a lazy S and flows out along the bottom, widest nearest us. A curve (cubic), its width by its depth,
    // foreshortened across the ground (so where it runs sideways it's a band, not a wall)
    const RB = oy + 288, sd = Math.random() < 0.5 ? -1 : 1, bph = rnd(0, 6); // (it comes in from the left, -1, or the right)
    // out along the bottom within 70 px of the game's middle (the author: not always the middle; then right across the window,
    // which looked bad far off to the side, so back nearer the middle); the curve ends just under the bottom, so where it
    // crosses the bottom is where it was sent
    const R3 = [ox + 112 + rnd(-70, 70), Math.max(H, RB) + 12];
    const sameSide = sd * (R3[0] - W / 2) > 0; // (it comes out on the side it came in from: no swinging all the way across first, or it doubles back in a hairpin)
    const R0 = [sd < 0 ? -40 : W + 40, HZ + rnd(16, 26)], R1 = [ox + 112 - sd * (sameSide ? rnd(-20, 15) : rnd(10, 55)), HZ + rnd(22, 34)];
    const R2 = [R3[0] + rnd(-10, 10), HZ + rnd(85, 115)]; // (right above where it comes out: it flows straight toward us at the bottom; a slanting end left a wedge of grass where the water should run on, the author)
    const bez = (u, k) => { const v = 1 - u; return v * v * v * R0[k] + 3 * v * v * u * R1[k] + 3 * v * u * u * R2[k] + u * u * u * R3[k]; };
    const depth = (y) => Math.max(0, (y - HZ) / (RB - HZ));
    const RIV = []; // samples along it: centre, unit normal (foreshortened), half its width
    for (let i = 0; i <= 400; i++) {
      const u = i / 400, cx0 = bez(u, 0), cy0 = bez(u, 1), tx = bez(Math.min(1, u + 0.002), 0) - bez(Math.max(0, u - 0.002), 0), ty = bez(Math.min(1, u + 0.002), 1) - bez(Math.max(0, u - 0.002), 1);
      const tl = Math.hypot(tx, ty) || 1, f = depth(cy0), hw = (16 + 100 * Math.pow(f, 1.1)) / 2, squash = 0.3 + 0.55 * Math.min(1, f);
      const nx = -ty / tl, ny = (tx / tl) * squash, bank = 2 + 8 * Math.min(1.2, f);
      // its banks' widths, each side its own and wandering along it; where it runs sideways the far bank's slope shows more than the near one's
      const wob = (ph) => 0.5 + 0.9 * (0.5 + 0.5 * Math.sin(i * 0.05 + ph)) * (0.75 + 0.25 * Math.sin(i * 0.19 + ph * 2));
      const far = (side) => (ny * side < 0 ? 1 + 0.8 * Math.abs(tx / tl) : 1 - 0.35 * Math.abs(tx / tl));
      RIV.push({ x: cx0, y: cy0, nx, ny, hw, f, bankR: bank * wob(bph) * far(1), bankL: bank * wob(bph + 2.7) * far(-1) });
    }
    const bankOf = (r, side) => (side > 0 ? r.bankR : r.bankL);
    const edgeAt = (r, side, extra = 0) => [r.x + r.nx * (r.hw + extra) * side, r.y + r.ny * (r.hw + extra) * side];
    // where it is, as a mask (game pixels), for the grass, reeds, trees and the bunny
    const mask = new Uint8Array(W * H);
    { const mc = canvas(W, H), m = mc.getContext("2d"); m.beginPath();
      RIV.forEach((r, i) => { const [ex, ey] = edgeAt(r, 1, bankOf(r, 1) * 0.5); if (i) m.lineTo(ex, ey); else m.moveTo(ex, ey); });
      for (let i = RIV.length - 1; i >= 0; i--) { const [ex, ey] = edgeAt(RIV[i], -1, bankOf(RIV[i], -1) * 0.5); m.lineTo(ex, ey); }
      m.closePath(); m.fillStyle = "#fff"; m.fill();
      const d = m.getImageData(0, 0, W, H).data; for (let i = 0; i < W * H; i++) mask[i] = d[i * 4 + 3] > 100 ? 1 : 0; }
    const wet = (px, py) => { const ix = Math.round(px), iy = Math.round(py); return ix >= 0 && iy >= 0 && ix < W && iy < H && mask[iy * W + ix] === 1; };
    const inRiver = (px, py, pad = 0) => { if (wet(px, py)) return true; for (const [dx, dy] of [[pad, 0], [-pad, 0], [0, pad * 0.6], [0, -pad * 0.6]]) if (pad && wet(px + dx, py + dy)) return true; return false; };
    // flower beds (the author, 2026-12-02: "the ground looks a little too green without much variety"): drifts of wildflowers,
    // each mostly one kind, squashed by distance, kept out of the river; their colours steer clear of the dots' peach-pink
    const BEDS = [["170,130,230", 1], ["235,200,80", 1], ["235,235,220", 0.8], ["120,150,240", 0.9], ["205,105,200", 0.8], ["240,140,60", 0.6]]; // lupine, buttercup, daisy, bluebell, fireweed, poppy
    const beds = [];
    // only beside the game's picture, never behind the maze (the author: they looked like its dots): so only a wide window in the
    // plain look has any. offMaze(x, r): all of x-r..x+r clear of it
    const offMaze = (fx, r = 0) => fx + r < ox - 2 || fx - r > ox + 226;
    for (let n = Math.round(11 * A), tries = 0; beds.length < n && tries < n * 20; tries++) {
      const y = HZ + 10 + Math.pow(Math.random(), 0.85) * (H - HZ - 14), near = (y - HZ) / (H - HZ), bx = rnd(0, W), rx = (10 + 42 * near) * rnd(0.6, 1.4);
      if (inRiver(bx, y, rx * 0.5) || !offMaze(bx, rx * 1.15)) continue;
      let k = 0, r = Math.random() * BEDS.reduce((a, bd) => a + bd[1], 0); while ((r -= BEDS[k][1]) > 0) k++;
      beds.push({ x: bx, y, rx, ry: rx * (0.22 + 0.25 * near), col: BEDS[k][0], alt: BEDS[(k + 1 + Math.floor(rnd(0, BEDS.length - 1))) % BEDS.length][0], near });
    }
    // and far off, near the treeline (the author: "that bare area way back there needs a little life"): small, dense drifts, also
    // only beside the maze
    for (let n = Math.round(14 * W / 224), tries = 0, made = 0; made < n && tries < n * 20; tries++) {
      const y = HZ + rnd(4, 34), near = (y - HZ) / (H - HZ), bx = rnd(0, W), rx = rnd(5, 15);
      if (inRiver(bx, y, rx * 0.6) || !offMaze(bx, rx * 1.15)) continue;
      const bd = BEDS[Math.floor(rnd(0, BEDS.length))];
      beds.push({ x: bx, y, rx, ry: rx * rnd(0.18, 0.28), col: bd[0], alt: BEDS[Math.floor(rnd(0, BEDS.length))][0], near }); made++;
    }
    // the meadow's ground, baked: green going darker toward us, a little mottling
    const ground = canvas(W, H), gd = ground.getContext("2d");
    { const gg = gd.createLinearGradient(0, HZ, 0, H); gg.addColorStop(0, "#22341a"); gg.addColorStop(0.35, "#142816"); gg.addColorStop(1, "#08150a");
      gd.fillStyle = gg; gd.fillRect(0, HZ, W, H - HZ);
      const blob = (bx, by, rx, ry, col) => { gd.save(); gd.translate(bx, by); gd.scale(1, ry / rx); const gr = gd.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, "0)")); gd.fillStyle = gr; gd.fillRect(-rx, -rx, rx * 2, rx * 2); gd.restore(); };
      for (let i = 0, n = 46 * A; i < n; i++) { // its tone, here sunnier and yellower, there darker and lusher
        const y = rnd(HZ + 4, H), near = (y - HZ) / (H - HZ), rx = (14 + 60 * near) * rnd(0.6, 1.5);
        blob(rnd(0, W), y, rx, rx * (0.25 + 0.25 * near), Math.random() < 0.5 ? `rgba(96,112,36,${rnd(0.06, 0.13)})` : `rgba(0,14,4,${rnd(0.1, 0.2)})`);
      }
      for (const bd of beds) blob(bd.x, bd.y, bd.rx * 1.1, bd.ry * 1.1, `rgba(${bd.col},0.07)`); // (a beds' colour, faintly, on the ground under it)
      for (let i = 0; i < 900 * A; i++) { const yy = rnd(HZ, H); gd.fillStyle = Math.random() < 0.5 ? "rgba(0,0,0,0.12)" : "rgba(80,110,50,0.08)"; gd.fillRect(rnd(0, W), yy, rnd(1, 3), 1); }
      // the river (the author: "less cartoon"): one smooth outline, so its edges are soft; damp, muddy banks blurring into the
      // grass; the water mirroring the sky (the warm dusk low down far off, the deeper blue overhead near us), the banks' dark
      // reflections in along its edges (a sheen down the middle read as a stripe: the author)
      const outline = (k = 0) => { gd.beginPath(); RIV.forEach((r, i) => { const [ex, ey] = edgeAt(r, 1, bankOf(r, 1) * k); if (i) gd.lineTo(ex, ey); else gd.moveTo(ex, ey); }); for (let i = RIV.length - 1; i >= 0; i--) { const [ex, ey] = edgeAt(RIV[i], -1, bankOf(RIV[i], -1) * k); gd.lineTo(ex, ey); } gd.closePath(); };
      gd.lineJoin = "round";
      // its banks (the author: "a bit of a bank, so it's not just a stark transition between grass and water"): a strip of
      // earth, soft where it meets the grass, drier on top, darker and wet toward the water, pebbles and stones in it
      outline(1.25); gd.fillStyle = "rgba(34,30,20,0.35)"; gd.fill(); // (the grass going thin and earthy at its edge)
      const earth = gd.createLinearGradient(0, HZ, 0, RB); earth.addColorStop(0, "#3a3328"); earth.addColorStop(1, "#2c2418");
      outline(1); gd.fillStyle = earth; gd.fill();
      outline(0.45); gd.fillStyle = "rgba(14,11,7,0.35)"; gd.fill(); // (damp lower down)
      for (let i = 0, n = 1400 * W / 224; i < n; i++) { // its pebbles and grit, lighter on top
        const r = RIV[Math.floor(rnd(0, RIV.length))], k = rnd(0, 1), sdd = Math.random() < 0.5 ? -1 : 1, [ex, ey] = edgeAt(r, sdd, bankOf(r, sdd) * k);
        if (ey < HZ || ey > H) continue;
        gd.fillStyle = Math.random() < 0.55 ? `rgba(${90 + k * 40},${82 + k * 34},${66 + k * 24},${0.25 + k * 0.2})` : "rgba(10,8,5,0.35)";
        const z = r.f > 0.6 && Math.random() < 0.25 ? 2 : 1; gd.fillRect(Math.round(ex), Math.round(ey), z, z === 2 && Math.random() < 0.5 ? 1 : z);
      }
      for (let i = 0, n = 26 * W / 224; i < n; i++) { // and a few stones at the water's edge
        const r = RIV[Math.floor(rnd(0, RIV.length))], sdd = Math.random() < 0.5 ? -1 : 1, [ex, ey] = edgeAt(r, sdd, bankOf(r, sdd) * rnd(0.05, 0.6)), sz = Math.max(1, Math.round(1 + r.f * 3 * Math.random()));
        if (ey < HZ || ey > H) continue;
        const sx = Math.round(ex), y = Math.round(ey);
        gd.fillStyle = "rgba(64,62,58,0.85)"; gd.fillRect(sx, y - sz + 1, sz + 1, sz); gd.fillStyle = "rgba(130,120,104,0.45)"; gd.fillRect(sx, y - sz + 1, Math.max(1, sz - 1), 1); gd.fillStyle = "rgba(0,0,0,0.3)"; gd.fillRect(sx, y + 1, sz + 1, 1);
      }
      for (const [lw, a] of [[2.5, 0.3], [1.2, 0.45]]) { outline(); gd.strokeStyle = `rgba(14,10,6,${a})`; gd.lineWidth = lw; gd.stroke(); } // the wet line at the water
      const sky2 = gd.createLinearGradient(0, HZ, 0, RB); // (a mirror: the horizon's colour far off, the sky overhead nearer)
      sky2.addColorStop(0, "#5e5054"); sky2.addColorStop(0.2, "#45445a"); sky2.addColorStop(0.55, "#283450"); sky2.addColorStop(1, "#142036");
      outline(); gd.fillStyle = sky2; gd.fill();
      gd.save(); outline(); gd.clip();
      for (const [lw, a] of [[16, 0.16], [9, 0.22], [4, 0.3]]) { outline(); gd.strokeStyle = `rgba(6,10,8,${a})`; gd.lineWidth = lw; gd.stroke(); } // the banks' reflections
      gd.restore();
    }
    // its ripples, drifting lazily downstream (quicker as it comes nearer), glinting where a sunbeam crosses
    const FLOW = 2; // how quick the water runs (the author: "a little quicker"; 1 was the first, lazier pace)
    const ripple = (anywhere) => ({ g: anywhere ? Math.random() * 0.999 : 0, u: rnd(-0.36, 0.36), len: rnd(0.6, 1.4), p: rnd(0, 7), warm: Math.random() < 0.5 });
    const ripples = Array.from({ length: Math.round(110 * Math.max(1, H / 288)) }, () => ripple(true));
    // clouds: soft, slow, baked once each
    const cloud = () => { const cw = Math.round(rnd(40, 80)), ch = Math.round(cw * 0.35), k = canvas(cw, Math.ceil(ch * 1.3)), q = k.getContext("2d"); // (room for its puffs: a canvas their own height cut them off flat)
      for (let i = 0; i < 7; i++) { const cx = rnd(cw * 0.15, cw * 0.85), cy = rnd(ch * 0.45, ch * 0.7), r = rnd(ch * 0.25, ch * 0.5), gr = q.createRadialGradient(cx, cy, 0, cx, cy, r);
        gr.addColorStop(0, "rgba(150,130,140,0.22)"); gr.addColorStop(1, "rgba(150,130,140,0)"); q.fillStyle = gr; q.fillRect(0, 0, cw, ch * 1.3); }
      return k; };
    const clouds = Array.from({ length: Math.max(3, Math.round(3 * W / 224)) }, () => ({ img: cloud(), x: rnd(-40, W), y: rnd(oy + 8, oy + 60), v: rnd(1.2, 2.4) }));
    // the pines in front, round the clearing: big and dark, swaying a little
    const trees = [];
    const TREE_COLS = [[8, 22, 12], [10, 26, 15], [12, 24, 13], [7, 19, 13], [11, 22, 10]];
    for (let px = rnd(-6, 4); px < W + 10; px += Math.random() < 0.15 ? rnd(16, 26) : rnd(5, 14)) { // (in clumps, with gaps)
      if (px > CL && px < CR) continue;
      const edge = Math.min(Math.abs(px - CL), Math.abs(px - CR)), ht = Math.round(Math.min(160, 40 + edge * 0.9 + rnd(-10, 40)));
      const y = HZ + 6 + Math.min(32, edge * 0.25) + rnd(0, 10);
      if (inRiver(px, y, 4)) continue; // (none standing in the river: it comes out from between them)
      trees.push({ img: pine(ht, TREE_COLS[Math.floor(rnd(0, TREE_COLS.length))], "rgba(170,135,70,0.32)", Math.max(0, 0.2 - (y - HZ) / 200)), x: px + rnd(-2, 2), y, p: rnd(0, 7) });
    }
    trees.sort((a, bb) => a.y - bb.y);
    // the grass: blades from the far edge to the bottom, farther ones shorter and hazier; some carry a flower
    const FLOWERS = ["200,170,230", "235,215,120", "235,235,225", "230,150,170", "150,170,240"];
    const blades = Array.from({ length: Math.round(650 * A) }, () => {
      const y = HZ + 3 + Math.pow(Math.random(), 0.8) * (H - HZ), near = (y - HZ) / (H - HZ);
      const g0 = 38 + near * 22, flower = Math.random() < 0.035 ? FLOWERS[Math.floor(rnd(0, FLOWERS.length))] : null; // (dropped below if it's behind the maze)
      let bx = rnd(-4, W + 4); for (let k = 0; k < 6 && inRiver(bx, y, 0.5); k++) bx = rnd(-4, W + 4); // (no grass in the river)
      return { x: bx, y, h: (4 + near * 22) * rnd(0.6, 1.2), lean: rnd(-0.25, 0.25), flower,
        col: `rgba(${Math.round(g0 * 0.55)},${Math.round(g0 * 1.2)},${Math.round(g0 * 0.45)},${0.4 + near * 0.3})` };
    }).filter((bl) => !inRiver(bl.x, bl.y, 0.5));
    for (const bl of blades) if (bl.flower && !offMaze(bl.x, 2)) bl.flower = null; // (no flowers among the dots)
    for (let i = 0, n = Math.round(160 * A); i < n; i++) { // the grass creeping onto the banks' outer edge, in tufts
      const r = RIV[Math.floor(rnd(0, RIV.length))], sdd = Math.random() < 0.5 ? -1 : 1, [ex, y] = edgeAt(r, sdd, bankOf(r, sdd) * rnd(0.55, 1.1)), near = Math.max(0, (y - HZ) / (H - HZ)), g0 = 38 + near * 22;
      if (y < HZ + 3 || y > H + 3 || ex < -4 || ex > W + 4) continue;
      for (let k = 0, nk = Math.floor(rnd(2, 5)); k < nk; k++) blades.push({ x: ex + rnd(-1.5, 1.5), y: y + rnd(-0.5, 0.5), h: (3 + near * 14) * rnd(0.5, 1), lean: rnd(-0.3, 0.3),
        col: `rgba(${Math.round(g0 * 0.6)},${Math.round(g0 * 1.15)},${Math.round(g0 * 0.45)},${0.45 + near * 0.3})` });
    }
    for (let i = 0, n = Math.round(60 * A); i < n; i++) { // reeds along the banks, some with a cattail
      const r = RIV[Math.floor(rnd(0, RIV.length))], sdd = Math.random() < 0.5 ? -1 : 1, [ex, y] = edgeAt(r, sdd, bankOf(r, sdd) * rnd(0.3, 1.3)), near = Math.max(0, (y - HZ) / (H - HZ)), g0 = 34 + near * 18;
      if (y < HZ + 4 || y > H + 4 || ex < -4 || ex > W + 4) continue;
      blades.push({ x: ex, y, h: (6 + near * 28) * rnd(0.7, 1.2), lean: rnd(-0.15, 0.15), cattail: Math.random() < 0.35,
        col: `rgba(${Math.round(g0 * 0.75)},${Math.round(g0 * 1.1)},${Math.round(g0 * 0.4)},${0.5 + near * 0.3})` });
    }
    for (const bd of beds) { // the flowers in the beds: thick in the middle, thinning out to the edges, the odd one of another kind
      for (let i = 0, n = Math.min(260, Math.round(bd.rx * bd.ry * 0.9)); i < n; i++) {
        const a = rnd(0, Math.PI * 2), d = Math.min(1, Math.abs((Math.random() + Math.random() + Math.random() - 1.5) / 1.5) * 1.15), fx = bd.x + Math.cos(a) * bd.rx * d, fy = bd.y + Math.sin(a) * bd.ry * d;
        if (inRiver(fx, fy, 1) || !offMaze(fx, 1)) continue;
        const near = Math.max(0, (fy - HZ) / (H - HZ));
        blades.push({ x: fx, y: fy, h: (2 + near * 11) * rnd(0.6, 1.2), lean: rnd(-0.2, 0.2), bed: true, flower: Math.random() < 0.88 ? bd.col : bd.alt,
          col: `rgba(${Math.round(20 + near * 12)},${Math.round(48 + near * 22)},${Math.round(18 + near * 8)},${0.5 + near * 0.3})` });
      }
    }
    // nothing stands up across the water: a blade rooted on the near bank (where the river runs sideways, just under it) is
    // only as tall as the room it has before the water, and a pixel or two over (the author: tall grass in the foreground stood
    // up over the river as if growing in it); reeds may lean out a little further
    for (const bl of blades) for (let d = 1; d <= bl.h; d++) if (wet(bl.x, bl.y - d)) { bl.h = Math.min(bl.h, d + (bl.cattail !== undefined ? 4 : 1.5)); break; }
    blades.sort((a, bb) => a.y - bb.y);
    // (performance, 2026-12-02: a wide window has thousands of blades and bed flowers, and drawing each on its own cost ~40 ms a
    // frame. So, once: the grass is cut into bands 3 px deep (a tree's foot always starts a new one), and in each band the blades
    // of one colour and width are one path, the flowers of one colour one fill; the order within a band doesn't show)
    const q = (v, k) => Math.round(v / k) * k, qcol = (c) => { const m = c.match(/[\d.]+/g).map(Number); return `rgba(${q(m[0], 3)},${q(m[1], 3)},${q(m[2], 3)},${q(m[3], 0.04).toFixed(2)})`; };
    const scene = [];
    { const items = blades.map((bl) => ({ y: bl.y, bl })).concat(trees.map((tr) => ({ y: tr.y, tr }))).sort((a, bb) => a.y - bb.y);
      let band = null;
      for (const it of items) {
        if (it.tr) { scene.push(it); band = null; continue; }
        const bl = it.bl;
        if (!band || bl.y - band.y > 3) { band = { y: bl.y, strokes: new Map(), cattails: [], flowers: new Map() }; scene.push(band); }
        const col = qcol(bl.col), lw = bl.h > 16 ? 1.3 : 1, key = col + lw;
        if (!band.strokes.has(key)) band.strokes.set(key, { col, lw, list: [] });
        band.strokes.get(key).list.push(bl);
        if (bl.cattail) band.cattails.push(bl);
        if (bl.flower) {
          const near = (bl.y - HZ) / (H - HZ), fc = `rgba(${bl.flower},${q(bl.bed ? 0.26 + 0.24 * near : 0.18 + 0.2 * near, 0.04).toFixed(2)})`; /* (soft, and clustered in beds: never mistaken for dots) */
          bl.fs = bl.bed ? (near > 0.45 ? 2 : 1) : bl.h > 14 ? 2 : 1;
          if (!band.flowers.has(fc)) band.flowers.set(fc, []);
          band.flowers.get(fc).push(bl);
        }
      }
    }
    const wind = (px, t) => 0.55 * Math.sin(px * 0.028 - t * 0.9) + 0.45 * Math.sin(px * 0.009 - t * 0.37) + 0.2; // (gusts rolling left to right)
    // the sun's beams, slanting down from the upper left through the trees
    const NB = Math.max(4, Math.round(4 * W / 224)), beams = Array.from({ length: NB }, (_, i) => ({ x: (i + rnd(0.2, 0.8)) * W / NB - (H - oy) * 0.3, w: rnd(10, 26), p: rnd(0, 7), sp: rnd(0.12, 0.25) }));
    const motes = Array.from({ length: Math.round(45 * A) }, () => ({ x: rnd(0, W), y: rnd(oy + 40, H), v: rnd(0.8, 2.5), p: rnd(0, 7), a: rnd(0.25, 0.6) }));
    let fly = null, nextFly = rnd(6, 14), flock = null, nextFlock = rnd(15, 35);
    // the wildlife: on the ground (deer, a bunny, a fox: drawn far to near in among the grass) and in the air (songbirds, a hawk)
    const critters = [];
    let nextHerd = rnd(6, 18), nextBunny = rnd(4, 10), nextFox = rnd(30, 60), nextSong = rnd(3, 8), hawk = null, nextHawk = rnd(15, 35);
    const px4 = (f, bx, by) => (dx, dy, w, h) => x.fillRect(f > 0 ? bx + dx : bx - dx - w + 1, by + dy, w, h); // (pixels, mirrored for the way it faces)
    const spawn = (t) => {
      if ((nextHerd -= t) <= 0) { // deer: one to three out of the trees, now and then a spotted fawn among them
        nextHerd = rnd(40, 80);
        const ltr = Math.random() < 0.5, dir = ltr ? 1 : -1, home = ltr ? CL - 4 : CR + 4, n = 1 + (Math.random() < 0.6 ? 1 : 0) + (Math.random() < 0.3 ? 1 : 0);
        for (let i = 0; i < n; i++) critters.push({ kind: "deer", fawn: i > 0 && Math.random() < 0.45, x: home - dir * (8 + i * rnd(7, 12)), y: HZ + 5 + rnd(0, 6), dir, exit: home - dir * 10,
          state: "out", walk: rnd(18, 48) + i * 8, stops: Math.floor(rnd(1, 3)), t: rnd(0, 5) });
      }
      if ((nextBunny -= t) <= 0) { // a bunny from the trees at one side, hopping out into the grass
        nextBunny = rnd(18, 35);
        const ltr = Math.random() < 0.5; let y = HZ + rnd(26, Math.min(150, H - HZ - 8)), bx = ltr ? CL - rnd(0, 20) : CR + rnd(0, 20);
        for (let k = 0; k < 8 && inRiver(bx, y, 4); k++) y = HZ + rnd(26, Math.min(150, H - HZ - 8));
        critters.push({ kind: "bunny", x: bx, y, dir: ltr ? 1 : -1, state: "sit", timer: rnd(0.3, 1), hop: 0, hops: Math.floor(rnd(10, 24)), t: 0 });
      }
      if ((nextFox -= t) <= 0) { const ltr = Math.random() < 0.5; nextFox = rnd(60, 110); critters.push({ kind: "fox", x: ltr ? -10 : W + 10, y: HZ + rnd(9, 22), dir: ltr ? 1 : -1, state: "trot", timer: 0, sniffs: 2, t: 0 }); }
      if ((nextSong -= t) <= 0) { const ltr = Math.random() < 0.5; nextSong = rnd(5, 12); critters.push({ kind: "song", air: true, x: ltr ? -4 : W + 4, y: HZ + rnd(8, 70), dir: ltr ? 1 : -1, v: rnd(34, 48), p: rnd(0, 7), t: 0 }); }
    };
    const stepCritter = (c, dt) => { // false: it's gone
      c.t += dt;
      if (c.kind === "deer") {
        const sp = c.fawn ? 4.2 : 3.5;
        if (c.state === "out") { c.x += c.dir * sp * dt; if ((c.walk -= sp * dt) <= 0) { c.state = "graze"; c.graze = rnd(4, 10); } }
        else if (c.state === "graze") { if ((c.graze -= dt) <= 0) { if (c.stops-- > 0) { c.state = "out"; c.walk = rnd(5, 15); } else { c.state = "back"; c.dir = -c.dir; } } }
        else { c.x += c.dir * sp * dt; if (c.dir > 0 ? c.x >= c.exit : c.x <= c.exit) return false; }
      } else if (c.kind === "bunny") {
        if (c.state === "hop") {
          c.hop += dt / 0.32; c.x += c.dir * 7 * dt / 0.32;
          if (c.hop >= 1) { c.hop = 0; c.hops -= 1; c.state = "sit"; c.timer = c.hops > 0 ? rnd(0.2, 1.2) : 0.1; }
        } else if ((c.timer -= dt) <= 0) {
          const r = Math.random();
          if (c.hops > 0 && r < 0.12) { c.state = "nibble"; c.timer = rnd(1.5, 4); }
          else if (c.hops > 0 && r < 0.2) { c.state = "up"; c.timer = rnd(1, 2.5); }
          else {
            if (c.hops > 0 && Math.random() < 0.1) c.dir = -c.dir;
            if (inRiver(c.x + c.dir * 9, c.y, 3)) c.dir = -c.dir; // (no swimming)
            c.state = "hop"; c.hop = 0; c.y = Math.max(HZ + 20, Math.min(H - 6, c.y + rnd(-1.5, 1.5)));
          }
        }
        if (c.x < -12 || c.x > W + 12) return false;
      } else if (c.kind === "fox") {
        if (c.state === "trot") { c.x += c.dir * 10 * dt; if (c.sniffs > 0 && Math.random() < dt * 0.1) { c.state = "sniff"; c.timer = rnd(1.5, 3); c.sniffs -= 1; } }
        else if ((c.timer -= dt) <= 0) c.state = "trot";
        if (c.x < -14 || c.x > W + 14) return false;
      } else if (c.kind === "song") { c.x += c.dir * c.v * dt; if (c.x < -8 || c.x > W + 8) return false; }
      return true;
    };
    const drawCritter = (c) => {
      const bx = Math.round(c.x), by = Math.round(c.y), f = c.dir, p = px4(f, bx, by);
      if (c.kind === "deer") {
        const s = c.state === "graze" ? 0 : Math.round(Math.sin(c.t * (c.fawn ? 8 : 6))), down = c.state === "graze" && Math.sin(c.t * 0.7) > -0.6; // (head down to graze, up now and then to look about)
        if (c.fawn) {
          x.fillStyle = "rgba(132,90,52,0.95)"; p(-3, -5, 6, 2); p(-2 + s, -3, 1, 3); p(-1 - s, -3, 1, 3); p(1 - s, -3, 1, 3); p(2 + s, -3, 1, 3);
          if (down) p(3, -4, 2, 2); else { p(3, -7, 1, 3); p(3, -8, 2, 2); p(3, -9, 1, 1); }
          x.fillStyle = "rgba(220,200,165,0.7)"; p(-2, -5, 1, 1); p(0, -4, 1, 1); p(1, -5, 1, 1); // its spots
        } else {
          x.fillStyle = "rgba(112,76,44,0.95)"; p(-4, -6, 9, 3); p(-3 + s, -3, 1, 3); p(-2 - s, -3, 1, 3); p(3 - s, -3, 1, 3); p(4 + s, -3, 1, 3);
          if (down) { p(5, -5, 2, 2); p(6, -3, 2, 2); } else { p(4, -9, 2, 4); p(5, -10, 3, 2); p(4, -12, 1, 2); } // neck, head, an ear
          x.fillStyle = "rgba(230,222,205,0.75)"; p(-5, -6, 1, 1); // the white of its tail
        }
      } else if (c.kind === "bunny") {
        const lift = c.state === "hop" ? Math.round(Math.sin(Math.PI * c.hop) * 3) : 0, q = px4(f, bx, by - lift), twitch = Math.sin(c.t * 3) > 0.92;
        x.fillStyle = "rgba(118,100,80,0.97)";
        if (c.state === "up") { q(-1, -6, 3, 6); q(0, -8, 2, 2); q(0, -11, 1, 3); q(1, twitch ? -9 : -10, 1, 2); }
        else if (c.state === "hop") { q(-4, -3, 7, 2); q(-3, -4, 3, 1); q(3, -4, 2, 2); q(1, -6, 1, 2); q(2, -5, 1, 1); }
        else if (c.state === "nibble") { q(-3, -3, 5, 3); q(-3, -4, 3, 1); q(2, -3, 2, 2); q(1, -6, 1, 3); q(2, twitch ? -5 : -6, 1, 2); }
        else { q(-3, -3, 5, 3); q(-3, -4, 3, 1); q(2, -5, 2, 2); q(2, -8, 1, 3); q(3, twitch ? -6 : -7, 1, 2); }
        x.fillStyle = "rgba(225,220,210,0.7)"; if (c.state === "up") q(-2, -1, 1, 1); else q(-4, -3, 1, 1); // its cottontail
      } else if (c.kind === "fox") {
        const s = c.state === "trot" ? Math.round(Math.sin(c.t * 9)) : 0;
        x.fillStyle = "rgba(30,18,12,0.9)"; p(-3 + s, -3, 1, 3); p(-2 - s, -3, 1, 3); p(2 - s, -3, 1, 3); p(3 + s, -3, 1, 3); // legs
        x.fillStyle = "rgba(160,80,34,0.95)"; p(-4, -5, 8, 2); p(-7, -5, 3, 1); p(-8, -4, 2, 1); // body, brush
        if (c.state === "sniff") { p(4, -4, 2, 2); p(6, -3, 1, 1); p(4, -5, 1, 1); } else { p(4, -7, 2, 2); p(6, -6, 1, 1); p(4, -8, 1, 1); p(5, -8, 1, 1); } // head, snout, ears
        x.fillStyle = "rgba(215,205,195,0.7)"; p(-9, -4, 1, 1); // the white tip of its brush
      } else if (c.kind === "song") { // bobbing as it flies: a few beats, then wings tucked
        const ph = Math.sin(c.t * 10.5 + c.p), yy = Math.round(c.y + ph * 2.5), q = px4(f, bx, yy);
        x.fillStyle = "rgba(120,86,56,0.95)"; q(0, 0, 2, 1); q(2, -1, 1, 1); x.fillStyle = "rgba(190,110,70,0.9)"; q(1, 0, 1, 1); x.fillStyle = "rgba(120,86,56,0.95)"; // (a robin-ish brown, its breast warm)
        if (ph > 0 && Math.sin(c.t * 30) > 0) { q(0, -1, 1, 1); q(-1, -2, 1, 1); } else q(-1, 0, 1, 1);
      }
    };
    // the sun's beams shift lazily back and forth (the author, 2026-12-02): the whole set drifts (two slow waves, a minute or
    // so each), leans a little more and less, and each beam fades in and out on its own slow breath
    const beamShift = (t) => ({ dx: Math.sin(t * 0.07) * 22 + Math.sin(t * 0.031 + 1.3) * 12, slope: 0.55 + 0.1 * Math.sin(t * 0.043 + 0.7) });
    const beamX = (bm, sh, t) => bm.x + sh.dx + Math.sin(t * bm.sp * 0.5 + bm.p) * 5;
    const inBeam = (px, py, t) => { const sh = beamShift(t); for (const bm of beams) { const cx = beamX(bm, sh, t) + (py - oy) * sh.slope; if (Math.abs(px - cx) < bm.w / 2) return 1; } return 0; };
    return { canvas: c, paint(t, dt) {
      x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
      x.drawImage(skyC, 0, 0); // (the sky; the clouds drift over it, the land over them)
      for (const k of clouds) {
        k.x += k.v * dt; if (k.x > W + 10) { k.x = -k.img.width - rnd(0, 40); k.y = rnd(oy + 8, oy + 60); }
        x.drawImage(k.img, Math.round(k.x), Math.round(k.y));
      }
      x.drawImage(back, 0, 0);
      // birds: a loose few, flapping their way across the sky
      if ((nextFlock -= dt) <= 0 && !flock) { const ltr = Math.random() < 0.5; flock = { x: ltr ? -20 : W + 20, y: rnd(oy + 20, oy + 70), dir: ltr ? 1 : -1, birds: Array.from({ length: Math.floor(rnd(3, 7)) }, (_, i) => ({ dx: -i * rnd(5, 9), dy: (i % 2 ? 1 : -1) * i * rnd(1.5, 3), p: rnd(0, 7) })) }; }
      if (flock) {
        flock.x += flock.dir * 14 * dt;
        if (flock.x < -80 || flock.x > W + 80) { flock = null; nextFlock = rnd(25, 50); } else {
          x.strokeStyle = "rgba(12,10,16,0.9)"; x.lineWidth = 1;
          for (const bd of flock.birds) {
            const bx = flock.x + bd.dx * flock.dir, by = flock.y + bd.dy + Math.sin(t * 0.8 + bd.p) * 2, wg = Math.sin(t * 7 + bd.p) * 1.6;
            x.beginPath(); x.moveTo(bx - 3.5, by - wg); x.lineTo(bx, by); x.lineTo(bx + 3.5, by - wg); x.stroke();
          }
        }
      }
      // a hawk, now and then, circling slowly high over the clearing as it drifts across
      if ((nextHawk -= dt) <= 0 && !hawk) { const ltr = Math.random() < 0.5; hawk = { cx: ltr ? -40 : W + 40, cy: oy + rnd(28, 55), r: rnd(18, 30), dir: ltr ? 1 : -1, ang: rnd(0, 7) }; }
      if (hawk) {
        hawk.cx += hawk.dir * 3.2 * dt; hawk.ang += dt * Math.PI * 2 / 13;
        if (hawk.cx < -hawk.r - 50 || hawk.cx > W + hawk.r + 50) { hawk = null; nextHawk = rnd(70, 140); } else {
          const hx = hawk.cx + Math.cos(hawk.ang) * hawk.r, hy = hawk.cy + Math.sin(hawk.ang) * hawk.r * 0.3, tilt = Math.sin(hawk.ang) * 1.2;
          x.strokeStyle = "rgba(24,18,20,0.75)"; x.lineWidth = 1; x.beginPath(); x.moveTo(hx - 4.5, hy - 1 - tilt); x.lineTo(hx - 1.5, hy - 0.3); x.lineTo(hx, hy); x.lineTo(hx + 1.5, hy - 0.3); x.lineTo(hx + 4.5, hy - 1 + tilt); x.stroke();
        }
      }
      // the meadow
      x.drawImage(ground, 0, 0);
      // the river's ripples
      for (const r of ripples) {
        const s0 = RIV[Math.floor(r.g * (RIV.length - 1))];
        r.g += dt * FLOW * (0.004 + 0.009 * Math.min(1, s0.f)); if (r.g >= 1) Object.assign(r, ripple(false));
        const rv = RIV[Math.floor(r.g * (RIV.length - 1))], wob = r.u + Math.sin(t * 0.8 + r.p) * 0.04, px = rv.x + rv.nx * rv.hw * 2 * wob, y = rv.y + rv.ny * rv.hw * 2 * wob;
        if (y < HZ || y > H + 2) continue;
        const L = Math.max(1.5, rv.hw * 0.44 * r.len * (0.4 + 0.6 * Math.abs(rv.nx)));
        const a = (0.05 + 0.1 * Math.sin(t * 1.1 + r.p) ** 2) * (1 + 1.8 * inBeam(px, y, t)), col = r.warm ? "235,205,165" : "150,175,215";
        const st = x.createLinearGradient(px - L / 2, 0, px + L / 2, 0); st.addColorStop(0, `rgba(${col},0)`); st.addColorStop(0.5, `rgba(${col},${a})`); st.addColorStop(1, `rgba(${col},0)`);
        x.fillStyle = st; x.fillRect(px - L / 2, Math.round(y), L, rv.hw > 20 && r.len > 1.1 ? 2 : 1);
      }
      // the wildlife: new arrivals, everyone moves, and the ground ones go in among the grass by their depth
      spawn(dt);
      for (let i = critters.length - 1; i >= 0; i--) if (!stepCritter(critters[i], dt)) critters.splice(i, 1);
      const onGround = critters.filter((cr) => !cr.air).sort((a, bb) => a.y - bb.y);
      // the grass and the pines, far to near (the grass in front of a tree's foot hides it), all leaning with the wind
      x.lineCap = "round";
      let gi = 0;
      for (const it of scene) {
        while (gi < onGround.length && onGround[gi].y <= it.y) drawCritter(onGround[gi++]);
        if (it.strokes) { // a band of grass
          for (const st of it.strokes.values()) {
            x.strokeStyle = st.col; x.lineWidth = st.lw; x.beginPath();
            for (const bl of st.list) { const sw = (wind(bl.x, t) * 0.6 + bl.lean) * bl.h * 0.45; bl.tx = bl.x + sw; bl.ty = bl.y - bl.h; x.moveTo(bl.x, bl.y); x.quadraticCurveTo(bl.x + sw * 0.2, bl.y - bl.h * 0.6, bl.tx, bl.ty); }
            x.stroke();
          }
          if (it.cattails.length) { x.fillStyle = "rgba(60,38,22,0.85)"; for (const bl of it.cattails) x.fillRect(Math.round(bl.tx - 0.5), Math.round(bl.ty), 1, Math.max(2, Math.round(bl.h * 0.15))); }
          for (const [fc, list] of it.flowers) { x.fillStyle = fc; x.beginPath(); for (const bl of list) x.rect(Math.round(bl.tx - bl.fs / 2), Math.round(bl.ty - bl.fs / 2), bl.fs, bl.fs); x.fill(); }
        } else {
          const tr = it.tr, sk = Math.sin(t * 0.45 + tr.p) * 0.015 + wind(tr.x, t) * 0.01;
          x.fillStyle = "rgba(0,0,0,0.22)"; x.beginPath(); x.ellipse(tr.x + 3, tr.y, tr.img.width * 0.45, 2.5, 0, 0, Math.PI * 2); x.fill(); // its shade at its foot
          x.save(); x.translate(tr.x, tr.y); x.transform(1, 0, -sk, 1, 0, 0); x.drawImage(tr.img, -tr.img.width / 2, -tr.img.height + 1); x.restore();
        }
      }
      while (gi < onGround.length) drawCritter(onGround[gi++]);
      for (const cr of critters) if (cr.air) drawCritter(cr);
      // the low sun through the trees: warm beams slanting down, breathing
      x.globalCompositeOperation = "lighter";
      const sh = beamShift(t);
      for (const bm of beams) {
        const a = Math.max(0.006, 0.033 + 0.025 * Math.sin(t * bm.sp * 0.6 + bm.p)), sx = beamX(bm, sh, t);
        const gr = x.createLinearGradient(0, oy, 0, H); gr.addColorStop(0, `rgba(255,205,130,${a})`); gr.addColorStop(0.7, `rgba(255,205,130,${a * 0.4})`); gr.addColorStop(1, "rgba(255,205,130,0)");
        x.save(); x.translate(sx, oy); x.transform(1, 0, sh.slope, 1, 0, 0); x.fillStyle = gr; x.fillRect(-bm.w / 2, 0, bm.w, H - oy); x.restore();
      }
      const glow = x.createRadialGradient(ox - 20, oy + 10, 10, ox - 20, oy + 10, 260);
      glow.addColorStop(0, "rgba(255,190,110,0.12)"); glow.addColorStop(1, "rgba(255,190,110,0)"); x.fillStyle = glow; x.fillRect(0, 0, W, H);
      // pollen drifting, brighter where the sun catches it
      for (const m of motes) {
        m.y -= m.v * dt * 0.3; m.x += (1.2 + Math.sin(t * 0.6 + m.p) * 1.5) * dt * (0.6 + wind(m.x, t) * 0.4);
        if (m.y < oy + 30) m.y = H; if (m.x > W) m.x -= W;
        const lit = inBeam(m.x, m.y, t), a = m.a * (0.35 + 0.65 * lit) * (0.7 + 0.3 * Math.sin(t * 2 + m.p));
        x.fillStyle = `rgba(255,230,160,${a})`; x.fillRect(Math.floor(m.x), Math.floor(m.y), 1, 1);
      }
      x.globalCompositeOperation = "source-over";
      // a butterfly now and then, fluttering across the clearing
      if ((nextFly -= dt) <= 0 && !fly) { const ltr = Math.random() < 0.5; fly = { x: ltr ? -6 : W + 6, y: rnd(HZ + 10, H - 30), dir: ltr ? 1 : -1, p: rnd(0, 7), col: ["235,225,170", "230,200,230", "200,220,240", "240,190,120"][Math.floor(rnd(0, 4))] }; }
      if (fly) {
        fly.x += fly.dir * (9 + 4 * Math.sin(t * 1.3 + fly.p)) * dt; fly.y += Math.sin(t * 2.1 + fly.p) * 10 * dt;
        if (fly.x < -10 || fly.x > W + 10) { fly = null; nextFly = rnd(12, 25); } else {
          const open = Math.sin(t * 16 + fly.p) > 0, fx = Math.round(fly.x), fy = Math.round(fly.y);
          x.fillStyle = `rgba(${fly.col},0.75)`;
          if (open) { x.fillRect(fx - 2, fy - 1, 2, 2); x.fillRect(fx + 1, fy - 1, 2, 2); } else { x.fillRect(fx - 1, fy - 2, 1, 2); x.fillRect(fx + 1, fy - 2, 1, 2); }
          x.fillStyle = "rgba(30,25,20,0.8)"; x.fillRect(fx, fy - 1, 1, 2);
        }
      }
    } };
  }

  // ---------------------------------------------------------------- sun
  // the author, 2026-12-02: "a rather stark black background, a few stars bright enough to overcome the brilliant, shining,
  // pulsing / flaming sun larger than the screen, so we just see a segment of it over on the left side". The sun's centre is
  // off past the left edge (its limb about a quarter of the way across whatever shows: the window in the plain look); its
  // surface churns (granulation drifting two ways; sunspots "read as melanomas": gone), white-hot ("full, insane brightness", the
  // author: the sun in Sunshine), gold to orange only at the rim; flame tongues flicker all
  // along the limb, prominences arch off it and writhe, the corona glows out into the black; it all breathes slowly. Kept
  // bright but not blinding (the maze goes over it), and nothing flashes
  function sun(w, h) {
    const { W, H } = frame(w, h), A = (W * H) / (224 * 288), ox = (W - 224) / 2;
    const c = canvas(W, H), x = c.getContext("2d");
    // a second sun, not far off (the author): small and fierce, upper right, only where there's room beside the maze
    const room = W - (ox + 224), twin = room >= 60 ? { x: ox + 224 + room * 0.55, y: Math.max(30, H * 0.17), r: 4 } : null;
    // the limb 27% across at mid-height, but never over the maze (the author): where the window has no room beside it (the other
    // looks, narrow windows) only a sliver shows at the left edge
    // (2026-12-04: in between, windows a little wider than the game, the limb came in up to 5 px over the maze and its flames
    // washed out the upper-left corridor: now kept 15 px off the game's edge wherever there's room for it, its flames creeping over a little (30 was "too clean"))
    const LX = Math.min(W * 0.27, Math.max(ox - 15, 8));
    const R = Math.max(W, H) * 1.15, CY = H * 0.3, CX = LX - Math.sqrt(R * R - (H * 0.5 - CY) ** 2); // (higher than the middle, the author: not symmetrical)
    // the visible stretch of the limb: angles from the centre whose limb point is on the screen (with room for flames)
    const aMax = Math.asin(Math.min(1, (H - CY + 60) / R)), aMin = -Math.asin(Math.min(1, (CY + 60) / R));
    const noise = (a, t, s) => Math.sin(a * 23 + t * 1.7 + s) * 0.5 + Math.sin(a * 57 - t * 2.9 + s * 2) * 0.3 + Math.sin(a * 131 + t * 4.3 + s * 3) * 0.2;
    // the surface's granulation, baked once: a tile of soft bright cells and dark lanes
    const GT = 160, gran = canvas(GT, GT), gq = gran.getContext("2d");
    for (let i = 0; i < 1100; i++) {
      const gx = rnd(0, GT), gy = rnd(0, GT), r = rnd(1.5, 4), bright = Math.random() < 0.55;
      for (const [ox2, oy2] of [[0, 0], [GT, 0], [-GT, 0], [0, GT], [0, -GT]]) { // (wrapped, so the tile repeats seamlessly)
        const gr = gq.createRadialGradient(gx + ox2, gy + oy2, 0, gx + ox2, gy + oy2, r);
        gr.addColorStop(0, bright ? "rgba(255,255,230,0.2)" : "rgba(230,110,20,0.12)"); gr.addColorStop(1, "rgba(0,0,0,0)");
        gq.fillStyle = gr; gq.fillRect(gx + ox2 - r, gy + oy2 - r, r * 2, r * 2);
      }
    }
    const granPat = x.createPattern(gran, "repeat");
    // the plasma, baked once: big boiling cells, orange lanes round white-hot hearts, drawn twice over the disc, drifting and
    // swelling against each other (the author: "the whole thing moving, pumping out power"; it was still but for its edge)
    const PT = 256, plasma = canvas(PT, PT), pq = plasma.getContext("2d");
    for (let i = 0; i < 260; i++) {
      const gx = rnd(0, PT), gy = rnd(0, PT), r = rnd(6, 22), hot = Math.random() < 0.5;
      for (const [ox2, oy2] of [[0, 0], [PT, 0], [-PT, 0], [0, PT], [0, -PT], [PT, PT], [-PT, -PT], [PT, -PT], [-PT, PT]]) {
        const gr = pq.createRadialGradient(gx + ox2, gy + oy2, 0, gx + ox2, gy + oy2, r);
        if (hot) { gr.addColorStop(0, "rgba(255,240,190,0.5)"); gr.addColorStop(1, "rgba(255,220,150,0)"); }
        else { gr.addColorStop(0, "rgba(255,150,40,0)"); gr.addColorStop(0.7, "rgba(255,130,30,0.18)"); gr.addColorStop(1, "rgba(255,130,30,0)"); }
        pq.fillStyle = gr; pq.fillRect(gx + ox2 - r, gy + oy2 - r, r * 2, r * 2);
      }
    }
    const plasmaPat = x.createPattern(plasma, "repeat");
    // flares blooming on the face near the limb, and now and then an eruption
    const flares = [], blasts = []; // (sparks streaming off it, a solar wind, were tried and removed: the author)
    let lastT = null, nextFlare = 0.5, nextBlast = rnd(3, 6);
    const randA = () => rnd(aMin * 0.9, aMax * 0.9), onScreen = (a) => { const yy = CY + Math.sin(a) * R; return yy > -10 && yy < H + 10; };
    // prominences: loops off the limb, each with its own slow writhing
    const proms = Array.from({ length: Math.max(2, Math.round(3 * H / 288)) }, () => ({ a: rnd(aMin * 0.85, aMax * 0.85), span: rnd(0.025, 0.07), hgt: rnd(18, 42), p: rnd(0, 7), sp: rnd(0.15, 0.3) }));
    // behind the maze (rows 3-33 of the game's picture, 24-272) they read as its dots (the author, 2026-12-04): there they dim
    // quickly from its right edge leftward, gone a third of the way in (none there at all looked like a wall stopping them)
    const oy = (H - 288) / 2;
    const mazeDim = (sx, sy) => sy < oy + 22 || sy > oy + 274 || sx > ox + 224 ? 1 : Math.max(0, 1 - (ox + 224 - sx) / 75) ** 2;
    const stars = Array.from({ length: Math.round(16 * A) }, () => ({ x: rnd(W * 0.45, W), y: rnd(0, H), b: rnd(0.5, 1), tw: rnd(0.4, 1.4), p: rnd(0, 7), big: Math.random() < 0.3,
      tint: ["255,255,255", "200,220,255", "255,235,200"][Math.floor(rnd(0, 3))] }));
    for (const s of stars) s.dim = mazeDim(s.x, s.y);
    // and fainter ones crowding in from the right (the author, 2026-12-04): thicker toward the right edge, reaching further over
    // the maze but kept dim, none of them big
    for (let i = 0, n = Math.round(34 * A); i < n; i++) {
      const sx = W - (W - LX) * Math.pow(Math.random(), 1.7), sy = rnd(0, H);
      const over = sy < oy + 22 || sy > oy + 274 || sx > ox + 224 ? 1 : Math.max(0, 1 - (ox + 224 - sx) / 150);
      stars.push({ x: sx, y: sy, b: rnd(0.15, 0.4), tw: rnd(0.4, 1.4), p: rnd(0, 7), big: false, tint: ["255,255,255", "200,220,255", "255,235,200"][Math.floor(rnd(0, 3))], dim: over });
    }
    const limbAt = (a, r = R) => [CX + Math.cos(a) * r, CY + Math.sin(a) * r];
    // where it is and how hard it's shining, for render.js to light the ghosts by (in this canvas's pixels; the game's picture
    // is its middle, from ox, oy)
    const light = { x: CX, y: CY, r: R, reach: W * 1.1, ox, oy: (H - 288) / 2, power: 0.9, rays: [] }; // (rays: the beams, { a, spread, k })
    return { canvas: c, light, paint(t) {
      const dt = lastT === null ? 0 : Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
      // its power swelling and ebbing with no rhythm to it: waves of unrelated lengths added up, so it never repeats (a heartbeat
      // every 2.4 s, with waves of light rolling out on each, was too clockwork: "it disturbs my SUN MADNESS", the author)
      const sw = Math.sin(t * 0.37) + Math.sin(t * 0.61 + 1.3) + Math.sin(t * 1.03 + 4.1) + 0.5 * Math.sin(t * 1.71 + 2.2), surge = Math.max(0, sw) / 3.5;
      const breath = 0.9 + 0.05 * Math.sin(t * 0.5) + 0.03 * Math.sin(t * 1.3 + 1) + 0.08 * surge;
      light.power = breath;
      // the living things: flares, eruptions
      if ((nextFlare -= dt) <= 0) { nextFlare = rnd(0.4, 1.2); let a = randA(); for (let k = 0; k < 6 && !onScreen(a); k++) a = randA(); flares.push({ a, d: rnd(0.002, 0.03), s: rnd(10, 30), age: 0, life: rnd(2, 4.5) }); }
      if ((nextBlast -= dt) <= 0) { nextBlast = rnd(5, 10); let a = randA(); for (let k = 0; k < 6 && !onScreen(a); k++) a = randA(); blasts.push({ a, age: 0, life: rnd(3.5, 5.5), sp: rnd(40, 70), size: rnd(14, 26) }); }
      for (const f of flares) f.age += dt; for (const b2 of blasts) b2.age += dt;
      for (const arr of [flares, blasts]) for (let k = arr.length - 1; k >= 0; k--) if (arr[k].age >= arr[k].life) arr.splice(k, 1);

      x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
      x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
      // the stars, few and bright, twinkling a little; the bigger ones with a soft cross
      for (const s of stars) {
        const k = s.b * (0.75 + 0.25 * Math.sin(t * s.tw + s.p)), fade = Math.min(1, (s.x - LX) / (W * 0.25)) * s.dim; // (lost in the glare nearer the sun, and dimmed over the maze)
        if (fade <= 0) continue;
        x.fillStyle = `rgba(${s.tint},${k * fade})`; x.fillRect(Math.floor(s.x), Math.floor(s.y), 1, 1);
        if (s.big) { x.fillStyle = `rgba(${s.tint},${0.3 * k * fade})`; x.fillRect(Math.floor(s.x) - 1, Math.floor(s.y), 3, 1); x.fillRect(Math.floor(s.x), Math.floor(s.y) - 1, 1, 3); }
      }
      // the corona: a glow out into the black, breathing
      x.globalCompositeOperation = "lighter";
      if (twin) { // the second sun, a red one (the author): a hot core in its own glow, faint diffraction spikes fading out, pulsing out of step with the big one
        // (25 px across with drawn rays was "three times too large, and too cartoonish": the author)
        const { x: tx, y: ty, r } = twin, tb = 0.9 + 0.06 * Math.sin(t * 0.8 + 2) + 0.04 * Math.sin(t * 2.1);
        let gr = x.createRadialGradient(tx, ty, 0, tx, ty, r * 9); gr.addColorStop(0, `rgba(255,170,130,${0.5 * tb})`); gr.addColorStop(0.12, `rgba(255,110,70,${0.24 * tb})`); gr.addColorStop(0.4, `rgba(220,60,40,${0.07 * tb})`); gr.addColorStop(1, "rgba(200,40,30,0)");
        x.fillStyle = gr; x.fillRect(tx - r * 9, ty - r * 9, r * 18, r * 18);
        for (let k = 0; k < 4; k++) { // (the spikes turning slowly round it, a turn every ~2 minutes; the author)
          const ang = t * 0.05 + k * Math.PI / 4, dx = Math.cos(ang), dy = Math.sin(ang), L = k % 2 ? r * 3.5 : r * 7, Lk = L * (0.9 + 0.1 * Math.sin(t * 1.3 + k * 2));
          gr = x.createLinearGradient(tx - dx * Lk, ty - dy * Lk, tx + dx * Lk, ty + dy * Lk);
          gr.addColorStop(0, "rgba(255,140,100,0)"); gr.addColorStop(0.5, `rgba(255,190,160,${0.35 * tb})`); gr.addColorStop(1, "rgba(255,140,100,0)");
          x.strokeStyle = gr; x.lineWidth = 1; x.beginPath(); x.moveTo(tx - dx * Lk, ty - dy * Lk); x.lineTo(tx + dx * Lk, ty + dy * Lk); x.stroke();
        }
        gr = x.createRadialGradient(tx, ty, 0, tx, ty, r * 1.4); gr.addColorStop(0, "rgba(255,235,220,1)"); gr.addColorStop(0.55, `rgba(255,170,130,${0.95 * tb})`); gr.addColorStop(1, "rgba(240,90,60,0)");
        x.fillStyle = gr; x.fillRect(tx - r * 1.5, ty - r * 1.5, r * 3, r * 3);
      }
      { const gr = x.createRadialGradient(CX, CY, R * 0.995, CX, CY, R + 280 * breath); // the bloom pouring off it
        gr.addColorStop(0, `rgba(255,245,215,${0.95 * breath})`); gr.addColorStop(0.04, `rgba(255,215,140,${0.7 * breath})`); gr.addColorStop(0.14, `rgba(255,160,70,${0.38 * breath})`);
        gr.addColorStop(0.4, `rgba(255,110,35,${0.14 * breath})`); gr.addColorStop(1, "rgba(255,80,20,0)");
        x.fillStyle = gr; x.fillRect(0, 0, W, H); }
      light.rays.length = 0;
      for (let i = 0; i < 9; i++) { // light streaming out of it, turning very slowly
        const a = aMin + (aMax - aMin) * ((i + 0.5) / 9) + Math.sin(t * 0.12 + i * 1.7) * 0.08, spread = 0.04 + 0.03 * Math.sin(t * 0.7 + i), k = (0.07 + 0.05 * Math.sin(t * 1.1 + i * 2.3)) * (1 + 0.8 * surge);
        light.rays.push({ a, spread, k: k * breath });
        const gr = x.createRadialGradient(CX, CY, R, CX, CY, R + W * 1.1); gr.addColorStop(0, `rgba(255,220,160,${k * breath})`); gr.addColorStop(1, "rgba(255,200,140,0)");
        x.fillStyle = gr; x.beginPath(); x.moveTo(CX, CY); x.arc(CX, CY, R + W * 1.1, a - spread, a + spread); x.closePath(); x.fill();
      }
      x.fillStyle = `rgba(255,200,150,${0.05 * breath + 0.03 * surge})`; x.fillRect(0, 0, W, H); // the glare over everything
      // eruptions: a great blob of plasma thrown off the limb, swelling and fading as it goes
      for (const b2 of blasts) {
        const f = b2.age / b2.life, [bx2, by2] = limbAt(b2.a, R + b2.age * b2.sp), sz = b2.size * (1 + f * 2.5), al = Math.sin(Math.PI * Math.min(1, f * 1.4 + 0.05)) * (1 - f);
        const gr = x.createRadialGradient(bx2, by2, 0, bx2, by2, sz);
        gr.addColorStop(0, `rgba(255,250,220,${0.7 * al})`); gr.addColorStop(0.35, `rgba(255,170,70,${0.45 * al})`); gr.addColorStop(1, "rgba(255,90,20,0)");
        x.fillStyle = gr; x.fillRect(bx2 - sz, by2 - sz, sz * 2, sz * 2);
        const [lx, ly] = limbAt(b2.a, R); x.strokeStyle = `rgba(255,200,120,${0.35 * al})`; x.lineWidth = sz * 0.5; x.beginPath(); x.moveTo(lx, ly); x.lineTo(bx2, by2); x.stroke(); // (the stream behind it)
      }
      // prominences: glowing loops arching off the limb, writhing
      x.lineCap = "round";
      for (const pr of proms) {
        // each slowly morphs (the author): its feet creep along the limb, it rises and sags, leans one way and the other, and its
        // top swells into a bulge or pinches thin, on slow unrelated waves, so no two moments look alike
        const m = t * pr.sp, wob = Math.sin(m * 0.8 + pr.p);
        const ac = pr.a + 0.02 * Math.sin(m * 0.21 + pr.p * 2), span = pr.span * (0.75 + 0.35 * Math.sin(m * 0.33 + pr.p)), hh = pr.hgt * (0.55 + 0.45 * (0.5 + 0.5 * Math.sin(m * 0.27 + pr.p * 3)));
        const lean = span * 0.9 * Math.sin(m * 0.19 + pr.p * 1.7), bulge = 0.4 + 0.5 * (0.5 + 0.5 * Math.sin(m * 0.41 + pr.p * 2.3));
        const a0 = ac - span, a1 = ac + span;
        const [x0, y0] = limbAt(a0, R - 2), [x1, y1] = limbAt(a1, R - 2), [cx1, cy1] = limbAt(ac - span * bulge + lean, R + hh * (1.3 + 0.2 * wob)), [cx2, cy2] = limbAt(ac + span * bulge + lean, R + hh * (1.2 - 0.2 * wob));
        x.strokeStyle = `rgba(255,170,80,${0.14 * breath})`; x.lineWidth = 14; x.beginPath(); x.moveTo(x0, y0); x.bezierCurveTo(cx1, cy1, cx2, cy2, x1, y1); x.stroke(); // its glow
        for (let k = 0; k < 9; k++) { // its strands, twisting about each other
          const ph = pr.p + k * 0.7, j1 = Math.sin(t * 0.5 + ph) * 6, j2 = Math.cos(t * 0.37 + ph * 1.3) * 6, f0 = Math.sin(ph * 2 + t * 0.2) * 2;
          x.strokeStyle = k % 3 === 0 ? `rgba(255,250,220,${0.35 * breath})` : `rgba(255,${170 + k * 8},${80 + k * 6},${0.24 * breath})`; x.lineWidth = k % 3 === 0 ? 1.2 : 1.8;
          x.beginPath(); x.moveTo(x0 + f0, y0 + f0); x.bezierCurveTo(cx1 + j1, cy1 + j2, cx2 - j2, cy2 + j1, x1 - f0, y1 + f0); x.stroke();
        }
      }
      // flame tongues all along the limb, flickering (at 40% of their first speed since 2026-12-04: "splashing around pretty
      // quickly", the author)
      const ft = t * 0.4;
      for (let a = aMin; a <= aMax; a += 0.0035) {
        const n = noise(a, ft * 1.6, 0), len = Math.max(0, (6 + 11 * n + 6 * Math.sin(a * 9 + ft * 0.9)) * (1 + 0.5 * surge)), [bx, by] = limbAt(a, R - 3), [tx, ty] = limbAt(a + 0.002 * Math.sin(ft * 2 + a * 40), R + len);
        if (by < -20 || by > H + 20) continue;
        x.strokeStyle = `rgba(255,${Math.round(150 + 50 * n)},60,${0.3 * breath})`; x.lineWidth = 3.4; x.beginPath(); x.moveTo(bx, by); x.lineTo(tx, ty); x.stroke();
        const [mx, my] = limbAt(a, R + len * 0.45); x.strokeStyle = `rgba(255,${Math.round(235 + 20 * n)},190,${0.45 * breath})`; x.lineWidth = 1.6; x.beginPath(); x.moveTo(bx, by); x.lineTo(mx, my); x.stroke();
      }
      x.globalCompositeOperation = "source-over";
      // the disc: darker and redder toward the limb, brighter inward
      x.save(); x.beginPath(); x.arc(CX, CY, R, 0, Math.PI * 2); x.clip();
      { const gr = x.createRadialGradient(CX, CY, R * 0.6, CX, CY, R);
        const sh = (r, g2, b2) => `rgb(${Math.round(r * breath)},${Math.round(g2 * breath)},${Math.round(b2 * breath)})`;
        gr.addColorStop(0, sh(250, 190, 80)); gr.addColorStop(0.8, sh(250, 180, 70)); gr.addColorStop(0.93, sh(245, 160, 55)); gr.addColorStop(0.985, sh(240, 130, 40)); gr.addColorStop(1, sh(230, 100, 30));
        x.fillStyle = gr; x.fillRect(0, 0, W, H); }
      x.globalCompositeOperation = "lighter";
      // its boiling surface: the plasma twice, at different scales, flowing different ways, swelling and ebbing in turn
      for (const [dx, dy, sc, a] of [[t * 2.2, -t * 1, 1.6, 0.5 + 0.06 * Math.sin(t * 0.23)], [-t * 1.5, t * 1.8 + 90, 1.1, 0.5 + 0.06 * Math.sin(t * 0.23 + Math.PI)]]) { // (toned down: it waved, the author)
        x.save(); x.globalAlpha = Math.max(0, a); x.scale(sc, sc); x.translate((dx / sc) % PT, (dy / sc) % PT); x.fillStyle = plasmaPat; x.fillRect(-PT, -PT, W / sc + PT * 2, H / sc + PT * 2); x.restore();
      }
      x.globalCompositeOperation = "source-over";
      // and the fine granulation over it, churning
      for (const [dx, dy, a] of [[t * 5, t * 2, 0.8], [-t * 3.5, t * 4 + 50, 0.6]]) {
        x.save(); x.globalAlpha = a; x.translate(dx % GT, dy % GT); x.fillStyle = granPat; x.fillRect(-GT, -GT, W + GT * 2, H + GT * 2); x.restore();
      }
      // flares blooming white-hot on the face
      x.globalCompositeOperation = "lighter";
      { const gr = x.createRadialGradient(CX, CY, R * 0.55, CX, CY, R); // the face's own brilliance, brightest toward the limb we see
        gr.addColorStop(0, `rgba(255,220,140,${0.12 + 0.1 * surge})`); gr.addColorStop(0.85, `rgba(255,225,150,${0.2 + 0.12 * surge})`); gr.addColorStop(0.97, `rgba(255,240,200,${0.4 + 0.15 * surge})`); gr.addColorStop(1, `rgba(255,200,120,${0.25 + 0.1 * surge})`);
        x.fillStyle = gr; x.fillRect(0, 0, W, H); }
      for (const f of flares) {
        const ph = f.age / f.life, al = Math.sin(Math.PI * ph) ** 1.5, [fx, fy] = limbAt(f.a, R * (1 - f.d)), sz = f.s * (0.6 + 0.6 * ph);
        const gr = x.createRadialGradient(fx, fy, 0, fx, fy, sz); gr.addColorStop(0, `rgba(255,255,255,${0.6 * al})`); gr.addColorStop(0.4, `rgba(255,240,200,${0.3 * al})`); gr.addColorStop(1, "rgba(255,220,150,0)");
        x.fillStyle = gr; x.fillRect(fx - sz, fy - sz, sz * 2, sz * 2);
      }
      x.globalCompositeOperation = "source-over";
      // the limb itself: a deep red rim
      { const gr = x.createRadialGradient(CX, CY, R - 6, CX, CY, R); gr.addColorStop(0, "rgba(255,120,30,0)"); gr.addColorStop(1, "rgba(255,120,30,0.35)"); x.fillStyle = gr; x.fillRect(0, 0, W, H); }
      x.restore();
    } };
  }

  // ---------------------------------------------------------------- midnight
  // New Year's Eve for the 2027 maze (the owner, 2026-12-25: "an appropriate environment/maze style for this, clearly. Living,
  // full-screen, of course"): a city across a harbor, fireworks going up behind it and mirrored in the water, slowly. The city's
  // our own, from Pluto ("it should be the city from the Pluto game, with the cherry on top visible", the owner, the same day; a
  // clock tower and a Ferris wheel looked like London, then the Empire State and the Statue of Liberty were too American): dark
  // stepped towers, the tallest floodlit at their crowns, orange street light low down, and Cherry On Top, the tallest, its round
  // bar turning in a ring of light, red neon round its rim, the cherries on its roof. Pac-Man's car from
  // Pluto drives the street along the water. Now and then one burst spells 2027 (a countdown to it, on a clock tower and then a
  // sign on a roof, was tried and dropped: "just have the 2027 firework show up occasionally", the owner). Behind the maze
  // everything dims, and sparks are streaks, never points (they'd read as its dots); nothing flashes hard
  function midnight(w, h, o) { // o.play: how wide the maze in front is, in the normal look
    const { W, H } = frame(w, h), PW = Math.min(W, (o && o.play) || 224), ox = (W - PW) / 2, oy = (H - 288) / 2, HZ = Math.round(oy + 226), room = ox;
    const c = canvas(W, H), x = c.getContext("2d"), mir = canvas(W, HZ), mx = mir.getContext("2d");

    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    // how much shows at (px, py): all of it beside the maze, a third behind it, easing across its edge
    const dimAt = (px, py) => {
      const out = Math.max(ox - px, px - (ox + PW), oy + 22 - py, py - (oy + 274));
      return 0.34 + 0.66 * Math.max(0, Math.min(1, (out + 6) / 22));
    };
    // the sky and its few stars, then the city, baked: three rows of towers, nearer ones darker, windows lit here and there
    const sky = canvas(W, H), s = sky.getContext("2d");
    { const gr = s.createLinearGradient(0, 0, 0, HZ); gr.addColorStop(0, "#03031a"); gr.addColorStop(0.55, "#0a0828"); gr.addColorStop(1, "#33182f"); s.fillStyle = gr; s.fillRect(0, 0, W, H); }
    for (let i = Math.round(W * H / 1500); i > 0; i--) { const px = rnd(0, W), py = rnd(0, HZ * 0.7); s.fillStyle = `rgba(205,215,255,${rnd(0.12, 0.5) * dimAt(px, py)})`; s.fillRect(Math.floor(px), Math.floor(py), 1, 1); }
    const city = canvas(W, HZ), q = city.getContext("2d"), lamps = [], beacons = [];
    for (const [col, top, lo, hi, lit, a] of [["#17133a", "#241c4c", 34, 92, 0.16, 0.3], ["#0f0d2a", "#1d183f", 22, 72, 0.26, 0.55], ["#080818", "#15132c", 10, 38, 0.3, 0.75]]) {
      for (let bx = -rnd(0, 12); bx < W;) {
        const bw = Math.round(rnd(10, 24)), bh = Math.round(rnd(lo, hi) * (Math.random() < 0.15 ? 1.25 : 1)), X = Math.round(bx), Y = HZ - bh;
        q.fillStyle = col; q.fillRect(X, Y, bw, bh); q.fillStyle = top; q.fillRect(X, Y, bw, 1);
        if (bh > 45 && Math.random() < 0.5) { // a stepped top, and a mast with a slow red light
          const sw = Math.round(bw * 0.5), sx = X + Math.round((bw - sw) / 2); q.fillStyle = col; q.fillRect(sx, Y - 6, sw, 6); q.fillRect(X + (bw >> 1), Y - 16, 1, 10); beacons.push({ x: X + (bw >> 1), y: Y - 17, p: rnd(0, 7) });
        }
        const tint = pick(["255,205,130", "255,224,170", "190,215,255"]);
        for (let wy = Y + 3; wy < HZ - 3; wy += 3) for (let wx = X + 2; wx < X + bw - 2; wx += 3) {
          if (Math.random() > lit) continue;
          const k = a * rnd(0.5, 1) * dimAt(wx, wy);
          q.fillStyle = `rgba(${tint},${k})`; q.fillRect(wx, wy, 1, 1);
          if (Math.random() < 0.04) lamps.push({ x: wx, y: wy, col, p: rnd(0, 60), len: rnd(14, 40) }); // (one that goes out and comes on again)
        }
        bx += bw + (Math.random() < 0.3 ? rnd(1, 6) : 0);
      }
    }
    { const gr = q.createLinearGradient(0, HZ - 46, 0, HZ); gr.addColorStop(0, "rgba(255,140,60,0)"); gr.addColorStop(1, "rgba(255,140,60,0.16)"); q.globalCompositeOperation = "source-atop"; q.fillStyle = gr; q.fillRect(0, HZ - 46, W, 46); q.globalCompositeOperation = "source-over"; } // (the streets' orange light, up the towers' feet)
    // the tall ones, stepping in as they go up, a pyramid or steps on top washed with floodlight, a mast (heights are up from the water)
    const big = room >= 56, box = (col, cx, half, y0, y1) => { q.fillStyle = col; q.fillRect(cx - half, HZ - y1, half * 2 + 1, y1 - y0); };
    const tierOf = (cx, half, y0, y1, lit, fins) => {
      box("#100e26", cx, half, y0, y1); q.fillStyle = "#2a2450"; q.fillRect(cx - half, HZ - y1, half * 2 + 1, 1); q.fillRect(cx - half, HZ - y1, 1, y1 - y0);
      if (fins) { q.fillStyle = "rgba(60,52,104,0.35)"; for (let k = -half + 3; k < half; k += 3) q.fillRect(cx + k, HZ - y1 + 1, 1, y1 - y0 - 1); }
      for (let wy = y0 + 3; wy < y1 - 2; wy += 3) for (let wx = -half + 2; wx <= half - 1; wx += fins ? 3 : 2) if (Math.random() < lit) { q.fillStyle = `rgba(${Math.random() < 0.8 ? "255,208,140" : "200,220,255"},${rnd(0.25, 0.75) * dimAt(cx + wx, HZ - wy)})`; q.fillRect(cx + wx, HZ - wy, 1, 1); }
    };
    const landmark = (cx, half, top, crown, rgb) => {
      const mid = Math.round(top * 0.62), in1 = Math.round(half * 0.72);
      tierOf(cx, half, 0, mid, 0.3, crown === "steps"); tierOf(cx, in1, mid, top, 0.34, crown === "steps");
      const gr = q.createLinearGradient(0, HZ - top + 9, 0, HZ - top); gr.addColorStop(0, `rgba(${rgb},0)`); gr.addColorStop(1, `rgba(${rgb},0.4)`); q.fillStyle = gr; q.fillRect(cx - in1, HZ - top, in1 * 2 + 1, 9);
      let tip = top;
      if (crown === "steps") for (const [f, up] of [[0.7, 4], [0.42, 4], [0.18, 3]]) { const hf = Math.round(in1 * f); box("#1c1838", cx, hf, tip, tip + up); box(`rgba(${rgb},0.38)`, cx, hf, tip, tip + up); tip += up; }
      else { q.fillStyle = "#1c1838"; for (const col of ["#1c1838", `rgba(${rgb},0.42)`]) { q.fillStyle = col; q.beginPath(); q.moveTo(cx - in1, HZ - top); q.lineTo(cx + 0.5, HZ - top - in1 * 1.7); q.lineTo(cx + in1 + 1, HZ - top); q.fill(); } tip += Math.round(in1 * 1.7) - 1; }
      q.fillStyle = "#4a4274"; q.fillRect(cx, HZ - tip - 9, 1, 9); beacons.push({ x: cx, y: HZ - tip - 10, p: rnd(0, 7) });
    };
    if (big) {
      landmark(Math.round(room * 0.7), 9, 74, "steps", "165,204,255"); landmark(Math.round(room * 0.3), 11, 104, "pyramid", "255,200,128");
      landmark(Math.round(W - room * 0.84), 8, 82, "pyramid", "165,204,255"); landmark(Math.round(W - room * 0.14), 8, 66, "steps", "255,200,128");
    }
    // Cherry On Top (pluto/src/citytop.js): the podium, two tiers, a bronze flare lit from below, the round bar, its roof and mast
    const cherry = { x: Math.round(big ? W - room * 0.5 : W * 0.86) }; cherry.k = dimAt(cherry.x, HZ - 130);
    {
      const cx = cherry.x, k = cherry.k;
      box("#0c0b20", cx, 14, 0, 11); box(`rgba(255,206,130,${0.55 * k})`, cx, 11, 1, 4); tierOf(cx, 10, 11, 76, 0.3, true); tierOf(cx, 6, 76, 118, 0.34, true);
      const gr = q.createLinearGradient(0, HZ - 117, 0, HZ - 125); gr.addColorStop(0, "#c98a48"); gr.addColorStop(1, "#4a3028");
      const flare = (col) => { q.fillStyle = col; q.beginPath(); q.moveTo(cx - 6, HZ - 118); q.lineTo(cx - 13, HZ - 125); q.lineTo(cx + 14, HZ - 125); q.lineTo(cx + 7, HZ - 118); q.fill(); };
      flare("#241a26"); q.globalAlpha = k; flare(gr); q.globalAlpha = 1;
      box("#1a141c", cx, 13, 125, 131); box("#2c1f24", cx, 13, 131, 137); box("#5a4034", cx, 13, 136, 137); box("#17121f", cx, 9, 137, 139);
      q.fillStyle = "#4a4274"; q.fillRect(cx, HZ - 166, 1, 27); beacons.push({ x: cx, y: HZ - 167, p: 0 });
    }

    // the street along the water, its lamps
    q.fillStyle = "#1a1624"; q.fillRect(0, HZ - 3, W, 3); q.fillStyle = "#322a3c"; q.fillRect(0, HZ - 4, W, 1);
    for (let lx = Math.round(rnd(4, 20)); lx < W; lx += 26) {
      const k = dimAt(lx, HZ - 10), gr = q.createRadialGradient(lx + 0.5, HZ - 13, 0, lx + 0.5, HZ - 13, 9); gr.addColorStop(0, `rgba(255,170,80,${0.4 * k})`); gr.addColorStop(1, "rgba(255,150,60,0)");
      q.fillStyle = gr; q.fillRect(lx - 9, HZ - 22, 19, 19); q.fillStyle = "#3a3048"; q.fillRect(lx, HZ - 13, 1, 10); q.fillStyle = `rgba(255,214,150,${k})`; q.fillRect(lx - 1, HZ - 14, 3, 1);
    }

    const COLS = ["255,120,150", "255,205,110", "120,215,255", "185,140,255", "140,240,170", "255,240,215"], GOLD = "255,196,96";
    const rockets = [], bursts = [], heard = []; // (heard: the ones gone off since last asked, for their sound: audio.js firework)
    const DIGITS = { 2: ["01110", "10001", "00001", "00110", "01000", "10000", "11111"], 0: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"], 7: ["11111", "00001", "00010", "00100", "00100", "01000", "01000"] };
    function burst(bx, by, kind, t0) {
      const col = kind === "willow" ? GOLD : pick(COLS), B = { x: bx, y: by, kind, col, t0, k: 1.8, g: 13, tail: 0.22, life: rnd(2.4, 3.2), v: [], big: 1 };
      if (kind === "year") {
        // (jaunty and sparkly, the owner: "a little drab and straight up and down" at first, all gold and level)
        B.u = Math.min(3.3, room * 0.82 / 23); B.life = 8; B.tilt = pick([-1, 1]) * rnd(0.13, 0.2); B.pts = []; B.embers = [];
        [2, 0, 2, 7].forEach((d, n) => DIGITS[d].forEach((row, r) => [...row].forEach((on, i) => { if (on === "1") B.pts.push({ n, x: i - 2, y: r - 3, p: rnd(0, 6.3), sp: rnd(5, 11) }); })));
        for (const k of ["peony", "ring", "ring"]) burst(bx, by, k, t0); // (a big burst for them to come out of)
        bursts.push(B); return 2;
      }
      const R = rnd(24, 44), n = kind === "ring" ? 26 : kind === "willow" ? 40 : 54;
      if (kind === "willow") Object.assign(B, { k: 1.5, g: 20, tail: 0.55, life: rnd(3.6, 4.6) });
      const turn = rnd(0, 6.3), flat = rnd(0.35, 0.9);
      for (let i = 0; i < n; i++) {
        const a = turn + i / n * Math.PI * 2 + (kind === "ring" ? 0 : rnd(-0.1, 0.1)), m = kind === "ring" ? 1 : Math.sqrt(Math.random()) * 0.75 + 0.25;
        B.v.push([Math.cos(a) * R * m * B.k, Math.sin(a) * R * m * B.k * (kind === "ring" ? flat : 1)]);
      }
      bursts.push(B);
      if (kind === "peony" && Math.random() < 0.45) { burst(bx, by, "ring", t0); } // (a ring round some, in its own colour)
      return R / 34; // (its size)
    }
    const spot = () => (room >= 40 && Math.random() < 0.78 ? (Math.random() < 0.5 ? rnd(room * 0.12, room * 0.88) : W - rnd(room * 0.12, room * 0.88)) : rnd(W * 0.08, W * 0.92));
    const launch = (t, kind, at) => rockets.push({ x: at === undefined ? spot() : at, y: rnd(oy + 24, oy + 104), t0: t, up: rnd(1.1, 1.6), kind: kind || pick(["peony", "peony", "willow", "ring", "peony", "willow"]), lean: rnd(-9, 9) });
    let next = null, nextYear = null;
    const light = { k: 0, rgb: "255,196,96" }; // how brightly the fireworks light the scene now, and in what colour (render.js: the neon walls)

    const YEAR = ["255,110,180", "255,205,90", "110,225,255", "190,140,255"]; // (a colour to a digit, the maze's own)
    function drawYear(B, t, dt) {
      const age = t - B.t0, out = Math.max(0, Math.min(1, (B.life - age) / 1.8)), co = Math.cos(B.tilt), si = Math.sin(B.tilt);
      const at = (o) => { // each digit springs out after the one before, leaning its own way, and bobs
        const a = Math.max(0, age - 0.15 - o.n * 0.14), pop = a <= 0 ? 0 : 1 + Math.exp(-3.2 * a) * (-Math.cos(a * 9)), lean = (o.n % 2 ? 0.16 : -0.14) + 0.07 * Math.sin(t * 2.1 + o.n * 1.7);
        const lx = (o.x * Math.cos(lean) - o.y * Math.sin(lean)) * pop + (o.n - 1.5) * 6 * Math.min(1, pop), ly = (o.x * Math.sin(lean) + o.y * Math.cos(lean)) * pop + 0.55 * Math.sin(t * 2.7 - o.n * 1.1);
        return [B.x + (lx * co - ly * si) * B.u, B.y + (lx * si + ly * co) * B.u + (1 - out) * (1 - out) * 14, pop];
      };
      for (let n = 0; n < 4; n++) { const [gx, gy, k] = at({ n, x: 0, y: 0 }), R = 7 * B.u, gr = x.createRadialGradient(gx, gy, 0, gx, gy, R); gr.addColorStop(0, `rgba(${YEAR[n]},${0.3 * out * Math.min(1, k)})`); gr.addColorStop(1, `rgba(${YEAR[n]},0)`); x.fillStyle = gr; x.fillRect(gx - R, gy - R, R * 2, R * 2); }
      for (const o of B.pts) {
        const [px, py, k] = at(o); if (k <= 0) continue;
        const tw = 0.5 + 0.5 * Math.sin(t * o.sp + o.p), a = out * (0.55 + 0.45 * tw), z = B.u * 0.62;
        x.fillStyle = `rgba(${YEAR[o.n]},${a})`; x.fillRect(px - z / 2, py - z / 2, z, z);
        x.fillStyle = `rgba(255,250,230,${a * tw})`; x.fillRect(px - z / 4, py - z / 4, z / 2, z / 2);
        if (tw > 0.9) { const L = 3.4 * (tw - 0.9) / 0.1 * out; x.strokeStyle = `rgba(255,250,225,${0.8 * out})`; x.lineWidth = 0.5; x.beginPath(); x.moveTo(px - L, py); x.lineTo(px + L, py); x.moveTo(px, py - L); x.lineTo(px, py + L); x.stroke(); } // (a glint)
        if (Math.random() < dt * 0.55 * out && B.embers.length < 160) B.embers.push({ x: px, y: py, vx: rnd(-5, 5), vy: rnd(-3, 5), age: 0, life: rnd(0.8, 2), n: o.n, p: rnd(0, 6) });
      }
      for (let i = B.embers.length - 1; i >= 0; i--) { // sparks shaken off them, falling, glittering
        const m = B.embers[i]; m.age += dt; if (m.age > m.life) { B.embers.splice(i, 1); continue; }
        m.vy += 16 * dt; m.x += m.vx * dt; m.y += m.vy * dt;
        const a = (1 - m.age / m.life) * (0.45 + 0.55 * Math.abs(Math.sin(t * 13 + m.p))) * dimAt(m.x, m.y);
        x.strokeStyle = `rgba(${m.age < 0.3 ? "255,250,225" : YEAR[m.n]},${a})`; x.lineWidth = 0.8; x.beginPath(); x.moveTo(m.x - m.vx * 0.09, m.y - m.vy * 0.09); x.lineTo(m.x, m.y); x.stroke();
      }
      return Math.min(1, age / 0.4) * out * 0.7;
    }
    function drawBurst(B, t) {
      const age = t - B.t0, f = Math.pow(Math.max(0, 1 - age / B.life), 1.3), at = (v, a) => { const e = (1 - Math.exp(-B.k * a)) / B.k; return [B.x + v[0] * e, B.y + v[1] * e + B.g * (a - e) / B.k]; };
      const paths = [[], [], [], []]; // (by how much shows there, so each is one stroke)
      for (const v of B.v) { const p = at(v, age); paths[Math.min(3, Math.floor((dimAt(p[0], p[1]) - 0.34) / 0.66 * 3.99))].push([p, at(v, Math.max(0, age - B.tail)), at(v, Math.max(0, age - B.tail * 0.35))]); }
      paths.forEach((P, i) => {
        if (!P.length) return;
        const a = f * (0.34 + 0.66 * i / 3);
        x.lineWidth = B.big; x.strokeStyle = `rgba(${B.col},${0.4 * a})`; x.beginPath(); for (const [p, far] of P) { x.moveTo(far[0], far[1]); x.lineTo(p[0], p[1]); } x.stroke();
        x.strokeStyle = `rgba(${B.col},${0.85 * a})`; x.beginPath(); for (const [p, , near] of P) { x.moveTo(near[0], near[1]); x.lineTo(p[0] + 0.4, p[1] + 0.4); } x.stroke();
      });
      const glow = Math.max(0, 1 - age / 1.5) * Math.min(1, age / 0.12) * dimAt(B.x, B.y); // the sky lit softly round it: up quickly, down slowly, never a flash
      if (glow > 0.02) { const gr = x.createRadialGradient(B.x, B.y, 0, B.x, B.y, 80); gr.addColorStop(0, `rgba(${B.col},${0.2 * glow})`); gr.addColorStop(1, `rgba(${B.col},0)`); x.fillStyle = gr; x.fillRect(B.x - 80, B.y - 80, 160, 160); }
      return Math.max(0, 1 - age / 1.8) * Math.min(1, age / 0.15);
    }
    // Pac-Man's car (pluto/src/citycar.js, its own outline, the mouth a little wider to show from here): cruising along the water and off
    // into town, back a while later from either side; one trip in seven he pulls up for a moment, or comes about ("stops and starts way too
    // often, almost comically", the owner, of the first go); all but gone behind the maze, where it might be taken for him
    const S = 5, car = { x: rnd(0, W), way: Math.random() < 0.5 ? 1 : -1, face: 0, v: 34, pace: 34, wait: 0, stop: null, turn: false };
    car.face = car.way;
    function drawCar(dt) {
      if (car.x < -26 || car.x > W + 26) { // off in town
        if (car.wait <= 0) car.wait = rnd(5, 16);
        if ((car.wait -= dt) > 0) return;
        const side = room >= 40 ? rnd(room * 0.3, room * 0.7) : W * 0.3;
        Object.assign(car, { way: Math.random() < 0.5 ? 1 : -1, pace: rnd(28, 42), wait: 0, turn: Math.random() < 0.5, stop: Math.random() < 0.14 ? (Math.random() < 0.5 ? side : W - side) : null });
        car.face = car.way; car.v = car.pace; car.x = car.way > 0 ? -25 : W + 25;
      }
      const left = car.stop === null ? Infinity : (car.stop - car.x) * car.way;
      if (car.wait > 0) { // pulled up
        if ((car.wait -= dt) <= 0) { car.stop = null; car.wait = 0; if (car.turn) car.way = -car.way; }
      } else if (Math.abs(car.face - car.way) > 0.01) car.face = Math.max(-1, Math.min(1, car.face + car.way * dt * 2)); // (coming about)
      else {
        const want = left === Infinity ? car.pace : Math.min(car.pace, Math.sqrt(2 * 16 * Math.max(0, left)));
        car.v = want < car.v ? want : Math.min(want, car.v + 14 * dt); car.x += car.way * car.v * dt;
        if (left < 0.6) { car.v = 0; car.wait = rnd(2, 4); }
      }
      if (car.x < -20 || car.x > W + 20) return;
      const out = Math.max(ox - car.x, car.x - (ox + PW)), k = 0.1 + 0.9 * Math.max(0, Math.min(1, (out + 4) / 14)), f = Math.abs(car.face) < 0.3 ? 0.3 * (car.face < 0 ? -1 : 1) : car.face, wheels = [-1.2, 1.2];
      x.save(); x.globalAlpha = k; x.translate(car.x, HZ - 1); x.scale(f * S, -S);
      const beam = x.createLinearGradient(1.8, 0, 8.5, 0); beam.addColorStop(0, "rgba(255,236,190,0.5)"); beam.addColorStop(1, "rgba(255,236,190,0)"); x.fillStyle = beam; x.beginPath(); x.moveTo(1.8, 0.85); x.lineTo(8.5, 1.5); x.lineTo(8.5, -0.1); x.lineTo(1.8, 0.65); x.fill();
      x.fillStyle = "#26304a"; x.beginPath(); x.moveTo(0.6, 0.95); x.quadraticCurveTo(0.25, 1.22, 0.02, 1.4); x.lineTo(-0.82, 1.4); x.quadraticCurveTo(-1.2, 1.25, -1.36, 0.95); x.fill();
      x.strokeStyle = "#ffe800"; x.lineWidth = 0.17; x.beginPath(); x.moveTo(0.6, 0.98); x.quadraticCurveTo(0.25, 1.25, 0.05, 1.42); x.quadraticCurveTo(-0.38, 1.54, -0.86, 1.42); x.quadraticCurveTo(-1.2, 1.28, -1.36, 0.98); x.stroke();
      x.fillStyle = "#ffe800"; x.beginPath(); x.moveTo(-1.62, 0.27); x.lineTo(1.6, 0.27); x.quadraticCurveTo(1.75, 0.27, 1.76, 0.34); x.lineTo(1.0, 0.58); x.lineTo(1.82, 0.84); x.quadraticCurveTo(1.76, 0.94, 1.5, 0.95); x.quadraticCurveTo(1, 1, 0.56, 1.02); x.lineTo(-1.3, 1.02); x.quadraticCurveTo(-1.74, 1, -1.8, 0.7); x.quadraticCurveTo(-1.82, 0.35, -1.62, 0.27); x.fill();
      x.fillStyle = "#040408"; x.beginPath(); x.moveTo(1.76, 0.34); x.lineTo(1.0, 0.58); x.lineTo(1.82, 0.84); x.fill();
      for (const wx of wheels) { x.fillStyle = "#08080c"; x.beginPath(); x.arc(wx, 0.3, 0.38, 0, Math.PI * 2); x.fill(); x.fillStyle = "#9a9cae"; x.beginPath(); x.arc(wx, 0.3, 0.17, 0, Math.PI * 2); x.fill(); }
      x.fillStyle = "#fff6d8"; x.fillRect(1.55, 0.76, 0.22, 0.2); x.fillStyle = car.wait > 0 || car.stop !== null && (car.stop - car.x) * car.way < 40 ? "#ff3a2a" : "#b01a14"; x.fillRect(-1.84, 0.66, 0.24, 0.24);
      x.restore();
    }
    // now and then a helicopter ("sort of echoing the beach and city scenes from Pluto", the owner), or when it's called (main.js: H): over
    // the rooftops from either side, some coming about once to go back; small and dark, its lamps winking, wandering up and down and a
    // little faster and slower ("not just fly in a perfectly straight line"), never stopping to hover; faint behind the maze. Heard
    // before it's seen (audio.js helicopter, from what `chopper` says of it)
    const heli = { on: false, next: null, x: 0, y: 0, v: 0, way: 1, alt: 0, back: null, p: [0, 0, 0, 0], lean: 0 }, FAR = 90;
    const takeOff = (from) => {
      const H = heli; H.on = true; H.way = Math.random() < 0.5 ? 1 : -1; H.x = H.way > 0 ? -from : W + from; H.v = 27 * H.way; H.y = H.alt = oy + rnd(36, 56); H.p = H.p.map(() => rnd(0, 6.3)); H.lean = 0;
      const side = room >= 40 ? room * rnd(0.35, 0.65) : W * 0.2; H.back = Math.random() < 0.45 ? (H.way > 0 ? W - side : side) : null;
    };
    const chopper = () => { // how near (0-1), where, which way it's going
      if (!heli.on) return null;
      const off = Math.max(0, -heli.x, heli.x - W) / FAR, mid = 1 - Math.abs(heli.x - W / 2) / (W / 2); return { near: off > 0 ? 0.4 * Math.max(0, 1 - off) : 0.4 + 0.6 * mid, pan: heli.x / W * 2 - 1, coming: (W / 2 - heli.x) * heli.way > 0 ? 1 : -1 };
    };
    function drawHeli(t, dt) {
      const H = heli; if (H.next === null) H.next = t + rnd(12, 45);
      if (!H.on) { if (t < H.next) return; takeOff(FAR); }
      if (H.back !== null && (H.back - H.x) * H.way <= 0) { H.back = null; H.way = -H.way; H.alt = oy + (H.alt > oy + 46 ? rnd(34, 42) : rnd(50, 60)); } // (coming about, higher or lower)
      const pace = 27 * (1 + 0.28 * Math.sin(t * 0.37 + H.p[0])) * H.way, was = H.y, to = H.alt + 10 * Math.sin(t * 0.33 + H.p[1]) + 5 * Math.sin(t * 0.71 + H.p[2]) + 1.4 * Math.sin(t * 1.7 + H.p[3]);
      H.v += Math.max(-15 * dt, Math.min(15 * dt, pace - H.v)); H.x += H.v * dt; H.y += (Math.max(oy + 28, to) - H.y) * Math.min(1, dt * 1.1);
      if (dt > 0) H.lean += (Math.max(-0.2, Math.min(0.2, (H.y - was) / dt * 0.022)) - H.lean) * Math.min(1, dt * 2.5); // (nose down going down, up going up)
      if ((H.x < -FAR && H.way < 0) || (H.x > W + FAR && H.way > 0)) { H.on = false; H.next = t + rnd(50, 140); return; }
      if (H.x < -20 || H.x > W + 20) return;
      const face = Math.max(-1, Math.min(1, H.v / 20)), f = Math.abs(face) < 0.3 ? 0.3 * (face < 0 ? -1 : 1) : face, out = Math.max(ox - H.x, H.x - (ox + PW)), k = 0.2 + 0.8 * Math.max(0, Math.min(1, (out + 8) / 20));
      x.save(); x.globalAlpha = k; x.translate(H.x, H.y); x.scale(f * 0.66, 0.66); x.rotate(0.07 * Math.abs(f) + H.lean);
      x.fillStyle = "#3b3f52"; x.beginPath(); x.moveTo(-3, -2.4); x.lineTo(-15, -2.2); x.lineTo(-15, -1.2); x.lineTo(-3, 1); x.fill(); x.fillStyle = "#54222c"; x.beginPath(); x.moveTo(-13.4, -1.6); x.lineTo(-16.4, -5.4); x.lineTo(-14.8, -5.4); x.lineTo(-12, -1.6); x.fill(); // (the boom and the fin)
      x.fillStyle = "#484c62"; x.beginPath(); x.ellipse(1.6, 0, 6.6, 3.7, 0, 0, Math.PI * 2); x.fill();
      x.save(); x.beginPath(); x.rect(-6, 0.7, 16, 4); x.clip(); x.fillStyle = "#54222c"; x.beginPath(); x.ellipse(1.6, 0, 6.6, 3.7, 0, 0, Math.PI * 2); x.fill(); x.restore();
      x.fillStyle = "#141c30"; x.beginPath(); x.moveTo(3.4, -3.2); x.quadraticCurveTo(7, -2.4, 7.9, 0); x.lineTo(3.4, 0); x.fill(); x.fillStyle = "rgba(255,196,120,0.5)"; x.fillRect(0, -2, 2.2, 1.7); // (the windshield, a lit window)
      x.strokeStyle = "#34374a"; x.lineWidth = 0.9; x.beginPath(); x.moveTo(-3, 5.3); x.lineTo(6.4, 5.3); x.moveTo(-1, 3.2); x.lineTo(-1.4, 5.3); x.moveTo(4, 3.2); x.lineTo(4.4, 5.3); x.moveTo(1, -3.6); x.lineTo(1, -5.4); x.stroke();
      const spin = t * 31; x.strokeStyle = "rgba(150,158,190,0.24)"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-11, -5.6); x.lineTo(13, -5.6); x.stroke(); // (the rotor: its blur, and a blade going round in it; the little one on the tail)
      x.strokeStyle = "rgba(165,172,205,0.45)"; x.lineWidth = 0.9; x.beginPath(); x.moveTo(1 - 12 * Math.cos(spin), -5.6); x.lineTo(1 + 12 * Math.cos(spin), -5.6); x.moveTo(-15.6 - 2 * Math.cos(spin * 1.3), -3.4 - 2 * Math.sin(spin * 1.3)); x.lineTo(-15.6 + 2 * Math.cos(spin * 1.3), -3.4 + 2 * Math.sin(spin * 1.3)); x.stroke();
      const lamp = (lx, ly, rgb, a, R) => { const gr = x.createRadialGradient(lx, ly, 0, lx, ly, R); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = gr; x.fillRect(lx - R, ly - R, R * 2, R * 2); }, wink = (rate, p) => Math.pow(Math.max(0, Math.sin(t * rate + p)), 6);
      lamp(1, 4.4, "255,60,50", 0.95 * wink(3.6, 0), 8); lamp(-15.4, -5.4, "255,255,255", 0.8 * wink(3.6, 2.4), 6); x.globalCompositeOperation = "lighter"; lamp(8, 1.4, "20,255,90", 0.45, 4.5); x.globalCompositeOperation = "source-over"; x.fillStyle = "#3fd873"; x.fillRect(7.2, 0.7, 1.6, 1.6); // (the red beacon, the white one on the tail, the green: a bright lamp in its own light; only laid over the dark hull it was "olive drab", twice this strong "TOO glowy", the owner)
      x.restore();
    }
    // the bar's ring of light, its window frames and the red neon on its rim going slowly round (the sign's there three times), and the cherries
    function drawCherry(t) {
      const { x: cx, k } = cherry, X = cx + 0.5, turn = t * 0.12, gy = HZ - 131;
      const glow = (gx, y, rad, rgb, a) => { const gr = x.createRadialGradient(gx, y, 0, gx, y, rad); gr.addColorStop(0, `rgba(${rgb},${a * k})`); gr.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = gr; x.fillRect(gx - rad, y - rad, rad * 2, rad * 2); };
      glow(X, gy + 3, 26, "255,190,110", 0.3);
      x.fillStyle = `rgba(255,212,140,${0.9 * k})`; x.fillRect(cx - 12, gy + 1, 25, 4); x.fillStyle = `rgba(255,244,214,${0.6 * k})`; x.fillRect(cx - 6, gy + 2, 13, 2);
      x.fillStyle = "rgba(40,24,30,0.75)"; for (let i = 0; i < 18; i++) { const a = turn + i * Math.PI / 9; if (Math.cos(a) > 0.1) x.fillRect(X + Math.sin(a) * 12.5 - 0.3, gy + 1, 0.6, 4); }
      for (let n = 0; n < 3; n++) for (let i = 0; i < 13; i++) { // CHERRY ON TOP: too far off to read, a letter a stroke
        if (i === 6 || i === 9) continue;
        const a = turn + n * Math.PI * 2 / 3 + (i - 6) * 0.125, near = Math.cos(a); if (near < 0.12) continue;
        x.fillStyle = `rgba(255,62,92,${(0.35 + 0.65 * near) * k})`; x.fillRect(X + Math.sin(a) * 13 - 0.5, HZ - 135 - (i % 3 === 1 ? 0.5 : 0), 1, i % 2 ? 2 : 2.5);
      }
      const Y = HZ - 148, u = 9, hum = 0.94 + 0.06 * Math.sin(t * 1.9);
      glow(X, Y + 2, 24, "255,50,80", 0.42 * hum);
      x.globalAlpha = k; x.lineCap = "round"; x.strokeStyle = "#7ddf7a"; x.lineWidth = 1.1; x.beginPath();
      for (const [px, py] of [[-0.5, 0.55], [0.42, 0.72]]) { x.moveTo(X + px * u, Y + (py - 0.36) * u); x.quadraticCurveTo(X + px * u * 0.5, Y - 0.4 * u, X + 0.22 * u, Y - 0.95 * u); }
      x.lineTo(X + 0.62 * u, Y - 1.02 * u); x.stroke(); x.lineCap = "butt";
      for (const [px, py] of [[-0.5, 0.55], [0.42, 0.72]]) {
        x.fillStyle = "#e01838"; x.beginPath(); x.arc(X + px * u, Y + py * u, u * 0.42, 0, Math.PI * 2); x.fill(); x.strokeStyle = "#ff6a80"; x.lineWidth = 0.8; x.stroke();
        x.fillStyle = "#ffe4e8"; x.fillRect(X + (px - 0.2) * u, Y + (py - 0.22) * u, 1.3, 1.3);
      }
      x.globalAlpha = 1;
    }

    return { canvas: c, light, heard, chopper, call() { if (!heli.on) takeOff(34); }, paint(t, dt) {
      if (next === null) { next = t + rnd(0.2, 1); burst(spot(), rnd(oy + 30, oy + 95), "willow", t - rnd(0.3, 1.2)); } // (already going on when you arrive)
      if (nextYear === null) nextYear = t + rnd(8, 40);
      if (t >= nextYear) { nextYear = t + rnd(45, 120); if (room >= 56) launch(t, "year", Math.random() < 0.5 ? room / 2 : W - room / 2); }
      if (t >= next) { launch(t); if (Math.random() < 0.25) launch(t + 0.35); next = t + rnd(1.6, 4.6); }

      x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; x.drawImage(sky, 0, 0);
      x.globalCompositeOperation = "lighter"; x.lineCap = "round";
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i], u = (t - r.t0) / r.up; if (u < 0) continue;
        if (u >= 1) {
          const size = burst(r.x, r.kind === "year" ? oy + 48 : r.y, r.kind, t); rockets.splice(i, 1);
          if (heard.length < 8) heard.push({ size, pan: r.x / W * 2 - 1, crackle: r.kind === "year" || (r.kind === "willow" && Math.random() < 0.6) });
          continue;
        }
        const top = r.kind === "year" ? oy + 48 : r.y, P = (v) => { const e = 1 - (1 - v) * (1 - v); return [r.x - r.lean * (1 - v), HZ - (HZ - top) * e]; }, a = P(u), b = P(Math.max(0, u - 0.1));
        x.strokeStyle = `rgba(255,214,150,${0.6 * (1 - u * 0.6) * dimAt(a[0], a[1])})`; x.lineWidth = 1; x.beginPath(); x.moveTo(b[0], b[1]); x.lineTo(a[0], a[1]); x.stroke();
      }
      let best = 0, sum = 0;
      for (let i = bursts.length - 1; i >= 0; i--) {
        const B = bursts[i]; if (t - B.t0 >= B.life) { bursts.splice(i, 1); continue; }
        const k = B.kind === "year" ? drawYear(B, t, dt) : drawBurst(B, t); sum += k; if (k > best) { best = k; light.rgb = B.col; }
      }
      light.k += (Math.min(1, sum * 0.6) - light.k) * Math.min(1, dt * 5);
      x.globalCompositeOperation = "source-over"; x.lineCap = "butt"; x.drawImage(city, 0, 0);
      for (const l of lamps) if (((t + l.p) % (l.len * 2)) < l.len) { x.fillStyle = l.col; x.fillRect(l.x, l.y, 1, 1); }
      for (const b of beacons) { x.fillStyle = `rgba(255,60,60,${(0.15 + 0.6 * Math.max(0, Math.sin(t * 1.3 + b.p))) * dimAt(b.x, b.y)})`; x.fillRect(b.x, b.y, 1, 1); }
      drawCherry(t); drawCar(Math.min(0.1, dt || 0)); drawHeli(t, Math.min(0.1, dt || 0));

      // the harbor: the scene upside down in it, squeezed, its rows swaying with the swell and fading toward us
      mx.drawImage(c, 0, 0, W, HZ, 0, 0, W, HZ);
      x.fillStyle = "#04041a"; x.fillRect(0, HZ, W, H - HZ);
      for (let y = 0; y < H - HZ; y += 2) {
        const sy = HZ - 2 - y * 2.6; if (sy < 0) break;
        x.globalAlpha = 0.62 * Math.max(0.12, 1 - y / (H - HZ) * 0.75);
        x.drawImage(mir, 0, sy, W, 2, (1 + y * 0.06) * (Math.sin(y * 0.55 - t * 1.4) + 0.6 * Math.sin(y * 0.21 + t * 0.8)), HZ + y, W, 2);
      }
      x.globalAlpha = 1; x.fillStyle = "rgba(255,190,140,0.14)"; x.fillRect(0, HZ, W, 1);
    } };
  }

  // ---------------------------------------------------------------- cyber
  // (the author, 2026-12-05: "think blade runner, a dark, rainy, foggy cyberpunk city, with an advertising blimp floating
  // around in the sky, BUT, booze elroy appears projected on the blimp's display ... Get wild with it"). A city at night in
  // the rain: clouds lit from below, far towers and two great stepped arcologies in the haze, gas flares bursting on the
  // horizon, searchlights sweeping the clouds, mid towers with windows, antenna lights, steam and flickering neon (made-up
  // glyph columns, words, a martini, a ghost, a chomping Pac-Man), a video wall, flying cars (now and then a police one),
  // fog drifting, street glow, now and then lightning far off, rain everywhere. And the blimp: a hull in true perspective,
  // drifting about the sky, nearer and farther, turning and rocking a little, fins, a gondola with lit windows, spotlights
  // sweeping down through the rain, nav lights, a strobe, LED tickers along its sides, and a big portrait screen on its flank.
  // stage (main.js, the plain look): painted at the window's size into the given canvas (#bezel) and fore (a canvas over the
  // game: the nearest rain, fog in front, a flying car whooshing past close); the screen is left black and its corners
  // are `quad` (TL, TR, BR, BL), where main.js puts the game, in perspective, every frame. Otherwise (the other looks): the
  // usual 224x288 background, darkened, the blimp showing an ad of its own
  function cyber(w, h, opts) {
    const stage = !!(opts && opts.stage);
    const W = stage ? Math.max(64, Math.round(w)) : 224, H = stage ? Math.max(64, Math.round(h)) : 288;
    const c = (opts && opts.canvas) || canvas(W, H), fore = stage ? (opts && opts.fore) || canvas(W, H) : null;
    const x = c.getContext("2d"), fx = fore && fore.getContext("2d");
    const U = Math.min(H, W / 1.25), HZ = H * 0.64, LW = Math.max(0.6, U / 700);
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const layer = (cw, ch) => { const k = canvas(Math.max(1, Math.ceil(cw)), Math.max(1, Math.ceil(ch))); return [k, k.getContext("2d")]; };
    const NEON = ["255,50,160", "40,225,255", "255,165,40", "175,80,255", "80,255,150", "255,60,60", "255,240,90"];
    const WIN = ["255,190,110", "255,215,150", "140,205,255", "120,255,230", "255,120,170", "255,200,120"];
    const glows = {};
    const glow = (col) => glows[col] || (glows[col] = (() => {
      const [k, kx] = layer(64, 64), gr = kx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(0.2, `rgba(${col},0.5)`); gr.addColorStop(0.55, `rgba(${col},0.12)`); gr.addColorStop(1, `rgba(${col},0)`);
      kx.fillStyle = gr; kx.fillRect(0, 0, 64, 64); return k; })());
    const dot = (ctx, col, px, py, r, a) => { if (a <= 0.004 || r <= 0) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(glow(col), px - r, py - r, 2 * r, 2 * r); ctx.globalAlpha = 1; };

    // soft blobs (clouds, fog), tiling across their width so they can scroll
    function blobs(cw, ch, n, r0, r1, col, a, lit, litA) {
      const [k, kx] = layer(cw, ch);
      for (let i = 0; i < n; i++) {
        const r = U * rnd(r0, r1), bx = rnd(0, cw), by = rnd(r * 0.2, ch - r * 0.4);
        for (const dx of [-k.width, 0, k.width]) {
          const X = bx + dx; if (X + r < 0 || X - r > k.width) continue;
          const g1 = kx.createRadialGradient(X, by, 0, X, by, r); g1.addColorStop(0, `rgba(${col},${a})`); g1.addColorStop(1, `rgba(${col},0)`);
          kx.fillStyle = g1; kx.fillRect(X - r, by - r, 2 * r, 2 * r);
          if (lit) { const ly = by + r * 0.45, lr = r * 0.7, la = litA * (0.3 + by / ch), g2 = kx.createRadialGradient(X, ly, 0, X, ly, lr);
            g2.addColorStop(0, `rgba(${lit},${la})`); g2.addColorStop(1, `rgba(${lit},0)`); kx.fillStyle = g2; kx.fillRect(X - lr, ly - lr, 2 * lr, 2 * lr); }
        }
      }
      return k;
    }
    const fadeBottom = (k, from) => { const kx = k.getContext("2d"); kx.globalCompositeOperation = "destination-in";
      const gr = kx.createLinearGradient(0, 0, 0, k.height); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(from, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      kx.fillStyle = gr; kx.fillRect(0, 0, k.width, k.height); kx.globalCompositeOperation = "source-over"; return k; };
    const cloudA = fadeBottom(blobs(W + U, HZ * 0.8, Math.round(16 * (W + U) / U), 0.08, 0.22, "14,10,26", 0.6, "190,70,110", 0.12), 0.6);
    const cloudB = fadeBottom(blobs(W + U, HZ * 0.7, Math.round(12 * (W + U) / U), 0.05, 0.14, "26,16,40", 0.4, "230,110,90", 0.1), 0.5);
    const fogT = blobs(W + U, H * 0.5, Math.round(12 * (W + U) / U), 0.06, 0.18, "120,95,150", 0.12);
    const scroll = (ctx, k, ox, y, a) => { const o = ((ox % k.width) + k.width) % k.width; ctx.globalAlpha = a; ctx.drawImage(k, -o, y); if (k.width - o < W) ctx.drawImage(k, k.width - o, y); ctx.globalAlpha = 1; };

    // the sky, with the far city baked in
    const [skyC, sx] = layer(W, H);
    { const gr = sx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, "#030308"); gr.addColorStop(0.3, "#0a0a1a"); gr.addColorStop(0.52, "#22122c"); gr.addColorStop(0.66, "#4e2236"); gr.addColorStop(0.8, "#2a1428"); gr.addColorStop(1, "#120a16");
      sx.fillStyle = gr; sx.fillRect(0, 0, W, H); }

    // towers: a row of them between xs ranges, each with a setback crown now and then, an antenna, windows; fogged toward the street
    const lights = [], vents = [];
    function towers(kx, o) {
      const out = [];
      for (const [xa, xb] of o.xs) {
        let bx = xa - rnd(0, o.w1 * U * 0.5);
        while (bx < xb) {
          const bw = U * rnd(o.w0, o.w1), top = H * rnd(o.top0, o.top1), t = { x: bx, w: bw, top };
          out.push(t);
          kx.fillStyle = o.body; kx.fillRect(Math.round(bx), Math.round(top), Math.ceil(bw), Math.ceil(H - top + 2));
          let peak = top, px = bx + bw / 2;
          if (Math.random() < 0.5) { const cw = bw * rnd(0.4, 0.75), ch = U * rnd(0.015, 0.06), cx = bx + (bw - cw) * rnd(0.2, 0.8);
            kx.fillRect(Math.round(cx), Math.round(top - ch), Math.ceil(cw), Math.ceil(ch + 1)); peak = top - ch; px = cx + cw / 2; }
          if (Math.random() < 0.6) { const ah = U * rnd(0.015, 0.07); kx.fillRect(px - LW * 0.7, peak - ah, LW * 1.4, ah); if (o.lights) lights.push({ x: px, y: peak - ah, p: rnd(0, 2), r: o.lights }); }
          if (o.vents && Math.random() < 0.3) vents.push({ x: bx + bw * rnd(0.2, 0.8), y: top, next: rnd(0, 2), r: U * 0.02 });
          const cs = U * o.cell, ww = Math.max(1, cs * 0.55), wh = Math.max(1, cs * 0.42), lit = o.lit * rnd(0.4, 1.6);
          for (let wy = top + cs * 0.8; wy < H; wy += cs) for (let wx = bx + cs * 0.45; wx < bx + bw - cs * 0.6; wx += cs) {
            if (Math.random() < lit) { kx.fillStyle = `rgba(${pick(WIN)},${rnd(0.2, 0.85) * o.winA})`; kx.fillRect(wx, wy, ww, wh); }
            else if (o.spare && Math.random() < 0.003) o.spare.push({ x: wx, y: wy, w: ww, h: wh, col: pick(WIN), on: Math.random() < 0.5, a: rnd(0.4, 0.9) * o.winA });
          }
          if (o.bands && Math.random() < o.bands) { // a neon band round the building
            const col = pick(NEON), by = top + U * rnd(0.01, 0.04);
            kx.fillStyle = `rgba(${col},0.55)`; kx.fillRect(bx, by, bw, Math.max(1, LW * 1.2));
          }
          bx += bw * rnd(0.6, 1.1);
        }
      }
      kx.globalCompositeOperation = "source-atop";
      const gr = kx.createLinearGradient(0, H * o.top0, 0, H); gr.addColorStop(0, `rgba(${o.fog},${o.fogA * 0.3})`); gr.addColorStop(1, `rgba(${o.fog},${o.fogA})`);
      kx.fillStyle = gr; kx.fillRect(0, 0, W, H); kx.globalCompositeOperation = "source-over";
      return out;
    }
    // far: two great stepped arcologies in the haze, flare stacks, and rows of towers
    const [farC, farX] = layer(W, H), stacks = [];
    for (let i = 0, n = W > U * 1.3 ? 2 : 1; i < n; i++) {
      const mw = U * rnd(0.35, 0.5), mx = n === 1 ? rnd(0, W - mw) : (i === 0 ? rnd(-mw * 0.2, W * 0.4 - mw) : rnd(W * 0.6, W - mw * 0.8)), mtop = H * rnd(0.33, 0.4), tiers = 6;
      for (let k = 0; k < tiers; k++) {
        const f = k / tiers, tw = mw * (1 - f * 0.8), ty = mtop + (HZ + H * 0.06 - mtop) * (1 - (k + 1) / tiers), tx = mx + (mw - tw) / 2;
        farX.fillStyle = "#140f22"; farX.fillRect(tx, ty, tw, H);
        for (let r = ty + U * 0.006; r < ty + (HZ - mtop) / tiers; r += U * 0.008) for (let q = tx + U * 0.004; q < tx + tw; q += U * 0.006)
          if (Math.random() < 0.18) { farX.fillStyle = `rgba(255,${180 + Math.random() * 60 | 0},120,${rnd(0.2, 0.6)})`; farX.fillRect(q, r, Math.max(1, U * 0.002), Math.max(1, U * 0.002)); }
      }
      lights.push({ x: mx + mw / 2, y: mtop, p: rnd(0, 2), r: U * 0.012 });
    }
    for (let i = 0, n = Math.max(2, Math.round(3 * W / U)); i < n; i++) {
      const sxp = rnd(0, W), st = H * rnd(0.5, 0.57);
      farX.fillStyle = "#120d1c"; farX.fillRect(sxp - U * 0.005, st, U * 0.01, H);
      stacks.push({ x: sxp, y: st, next: rnd(1, 10), burst: 0, len: 0 });
    }
    towers(farX, { xs: [[0, W]], w0: 0.03, w1: 0.08, top0: 0.5, top1: 0.62, body: "#17122a", cell: 0.006, lit: 0.22, winA: 0.7, fog: "90,50,95", fogA: 0.55, lights: U * 0.008 });
    sx.drawImage(farC, 0, 0);
    // mid: the city proper
    const [midC, midX] = layer(W, H), midSpare = [];
    const mids = towers(midX, { xs: [[0, W]], w0: 0.06, w1: 0.14, top0: 0.52, top1: 0.8, body: "#0b0912", cell: 0.011, lit: 0.26, winA: 0.9, fog: "60,35,75", fogA: 0.5, spare: midSpare, lights: U * 0.012, vents: true, bands: 0.25 });
    // near: dark towers framing the sides (wide windows only: on narrow ones there's no room beside the blimp)
    const nearOn = stage && W > U * 1.45, [nearC, nearX] = nearOn ? layer(W, H) : [null, null], nearSpare = []; // (only when there are any: a full-size layer)
    let nearL = 0, nearR = W, nears = [];
    if (nearOn) {
      nears = towers(nearX, { xs: [[-U * 0.05, W * 0.07], [W * 0.93, W + U * 0.05]], w0: 0.09, w1: 0.17, top0: 0.06, top1: 0.32, body: "#050408", cell: 0.02, lit: 0.16, winA: 1, fog: "45,25,55", fogA: 0.35, spare: nearSpare, lights: U * 0.016, bands: 0.4 });
      for (const t of nears) { if (t.x + t.w / 2 < W / 2) nearL = Math.max(nearL, t.x + t.w); else nearR = Math.min(nearR, t.x); }
    }

    // neon signs, glow baked in; drawn each frame, now and then stuttering dimmer (never brighter)
    function neonImg(col, size, wd, ht, draw) {
      const pad = size * 0.6, [k, kx] = layer(wd + 2 * pad, ht + 2 * pad);
      kx.translate(pad, pad); kx.lineCap = "round"; kx.lineJoin = "round";
      kx.shadowColor = `rgba(${col},1)`; kx.shadowBlur = size * 0.45; kx.strokeStyle = `rgba(${col},0.95)`; kx.fillStyle = `rgba(${col},0.95)`; kx.lineWidth = Math.max(1, size * 0.09);
      draw(kx, false); draw(kx, false);
      kx.shadowBlur = 0; kx.strokeStyle = "rgba(255,255,255,0.7)"; kx.fillStyle = "rgba(255,255,255,0.7)"; kx.lineWidth = Math.max(0.5, size * 0.035); draw(kx, true);
      return { k, pad };
    }
    const WORDS = ["BAR", "OY", "BOOZE", "ELROY", "GIN", "24H", "HOTEL", "NOODLES", "ARCADE", "MARTINI", "OPEN", "KARAOKE", "LIQUOR", "PAC", "1UP"];
    const font = (s) => `bold ${Math.round(s)}px "Arial Narrow", Arial, sans-serif`;
    function glyph(kx, gx, gy, s) { // a made-up character: 3-5 strokes on a 4 x 5 grid
      kx.beginPath();
      for (let i = 0, n = 3 + Math.floor(Math.random() * 3); i < n; i++) {
        const tp = Math.random(), a = Math.floor(rnd(0, 4)), b = Math.floor(rnd(0, 5));
        if (tp < 0.4) { const b2 = Math.min(4, b + 1 + Math.floor(rnd(0, 3))); kx.moveTo(gx + a * s / 3, gy + b * s / 4 * 1.25); kx.lineTo(gx + a * s / 3, gy + b2 * s / 4 * 1.25); }
        else if (tp < 0.8) { const a2 = Math.min(3, a + 1 + Math.floor(rnd(0, 2))); kx.moveTo(gx + a * s / 3, gy + b * s / 4 * 1.25); kx.lineTo(gx + a2 * s / 3, gy + b * s / 4 * 1.25); }
        else { kx.moveTo(gx + a * s / 3, gy + b * s / 4 * 1.25); kx.lineTo(gx + (a + (Math.random() < 0.5 ? 1 : -1)) * s / 3, gy + Math.min(4, b + 1) * s / 4 * 1.25); }
      }
      return kx;
    }
    function makeSign(size) {
      const col = pick(NEON), kind = Math.random();
      if (kind < 0.35) { // a column of glyphs in a frame
        const n = 3 + Math.floor(rnd(0, 4)), gs = size, wd = gs * 1.6, ht = n * gs * 1.6 + gs * 0.4, g0 = [];
        for (let i = 0; i < n; i++) { const segs = []; glyph({ beginPath() {}, moveTo(a, b) { segs.push(["m", a, b]); }, lineTo(a, b) { segs.push(["l", a, b]); } }, 0, 0, gs); g0.push(segs); } // (recorded, so its three passes draw the same strokes)
        return { col, wd, ht, img: neonImg(col, size, wd, ht, (kx) => {
          kx.strokeRect(0, 0, wd, ht);
          g0.forEach((segs, i) => { kx.beginPath(); for (const [m, a, b] of segs) (m === "m" ? kx.moveTo : kx.lineTo).call(kx, a + gs * 0.3, b + gs * 0.35 + i * gs * 1.6); kx.stroke(); });
        }) };
      }
      if (kind < 0.75) { // a word
        const word = pick(WORDS), tmp = canvas(1, 1).getContext("2d"); tmp.font = font(size * 1.4);
        const wd = tmp.measureText(word).width + size * 0.4, ht = size * 1.5, vert = Math.random() < 0.3 && word.length <= 6;
        if (vert) { const vw = size * 1.4, vh = word.length * size * 1.5 + size * 0.3;
          return { col, wd: vw, ht: vh, img: neonImg(col, size, vw, vh, (kx) => { kx.font = font(size * 1.3); kx.textAlign = "center"; kx.textBaseline = "top";
            for (let i = 0; i < word.length; i++) kx.strokeText(word[i], vw / 2, size * 0.25 + i * size * 1.5); }) }; }
        return { col, wd, ht, img: neonImg(col, size, wd, ht, (kx) => { kx.font = font(size * 1.4); kx.textBaseline = "middle"; kx.strokeText(word, size * 0.2, ht / 2);
          if (Math.random() < 0.5) { kx.beginPath(); kx.moveTo(0, ht); kx.lineTo(wd, ht); kx.stroke(); } }) };
      }
      const s = size * 2.4;
      if (kind < 0.85) return { col: "120,230,255", wd: s, ht: s * 1.2, img: neonImg("120,230,255", size, s, s * 1.2, (kx) => { // a martini
        kx.beginPath(); kx.moveTo(0, 0); kx.lineTo(s, 0); kx.lineTo(s / 2, s * 0.55); kx.closePath(); kx.moveTo(s / 2, s * 0.55); kx.lineTo(s / 2, s * 1.05); kx.moveTo(s * 0.25, s * 1.1); kx.lineTo(s * 0.75, s * 1.1); kx.stroke();
        kx.save(); kx.strokeStyle = "rgba(120,255,120,0.95)"; kx.beginPath(); kx.arc(s * 0.6, s * 0.18, s * 0.09, 0, 7); kx.stroke(); kx.restore(); }) };
      if (kind < 0.93 && stage) { const gc = pick(["255,60,60", "255,150,220", "60,230,255", "255,170,60"]); return { col: gc, wd: s, ht: s, img: neonImg(gc, size, s, s, (kx) => { // a ghost
        kx.beginPath(); kx.moveTo(0, s); kx.lineTo(0, s * 0.45); kx.arc(s / 2, s * 0.45, s / 2, Math.PI, 0); kx.lineTo(s, s);
        for (let i = 3; i >= 0; i--) kx.lineTo(s * i / 4 + s / 8, s * (i % 2 ? 0.85 : 0.85)), kx.lineTo(s * i / 4, s);
        kx.stroke(); kx.beginPath(); kx.arc(s * 0.32, s * 0.42, s * 0.1, 0, 7); kx.moveTo(s * 0.78, s * 0.42); kx.arc(s * 0.68, s * 0.42, s * 0.1, 0, 7); kx.stroke(); }) }; }
      const pacs = [0.25, 0.04].map((m) => neonImg("255,240,60", size, s, s, (kx) => { kx.beginPath(); kx.moveTo(s / 2, s / 2); kx.arc(s / 2, s / 2, s / 2, m * Math.PI, (2 - m) * Math.PI); kx.closePath(); kx.stroke(); }));
      return { col: "255,240,60", wd: s, ht: s, img: pacs[0], alt: pacs[1] }; // a chomping Pac-Man
    }
    const signs = [];
    function hang(list, ts, size, chance) {
      for (const t of ts) {
        if (Math.random() > chance) continue;
        const sg = makeSign(size * rnd(0.8, 1.3)); if (sg.wd > t.w * 0.9) continue;
        const sy = rnd(t.top + U * 0.02, Math.min(H * 0.9, t.top + U * 0.25));
        list.push(Object.assign(sg, { x: t.x + (t.w - sg.wd) * rnd(0.1, 0.9), y: sy, stut: 0, next: rnd(2, 20), lv: 1 }));
      }
    }
    hang(signs, mids, U * 0.014, 0.5);
    const nearSigns = []; hang(nearSigns, nears, U * 0.028, 0.9);
    function drawSigns(list, t, dt) {
      x.globalCompositeOperation = "lighter";
      for (const s of list) {
        if ((s.next -= dt) <= 0 && s.stut <= 0) { s.stut = rnd(0.15, 0.7); s.next = rnd(4, 25); }
        if (s.stut > 0) { s.stut -= dt; s.lv = Math.random() < 0.5 ? rnd(0.15, 0.5) : 0.85; } else s.lv = Math.min(1, s.lv + dt * 4);
        const im = s.alt && Math.floor(t * 3) % 2 ? s.alt : s.img;
        x.globalAlpha = s.lv * 0.9; x.drawImage(im.k, s.x - im.pad, s.y - im.pad);
        x.globalAlpha = 1; dot(x, s.col, s.x + s.wd / 2, s.y + s.ht / 2, Math.max(s.wd, s.ht) * 1.1, 0.12 * s.lv);
      }
      x.globalCompositeOperation = "source-over";
    }
    // the video wall: on the broadest mid tower
    let vb = null;
    { const t = mids.filter((m) => m.w > U * 0.1).sort((a, b) => Math.abs(a.x + a.w / 2 - W * 0.3) - Math.abs(b.x + b.w / 2 - W * 0.3))[0];
      if (t) { const vw = Math.min(t.w * 0.8, U * 0.13); vb = { x: t.x + (t.w - vw) / 2, y: t.top + U * 0.03, w: vw, h: vw * 1.25 }; } }
    const GHOST = ["....####....", "..########..", ".##########.", "############", "############", "############", "############", "############", "############", "############", "##.##..##.##", "#...#..#...#"];
    function drawGhost(ctx, gx, gy, cell, col, look, scared) {
      ctx.fillStyle = col;
      for (let r = 0; r < GHOST.length; r++) for (let q = 0; q < 12; q++) if (GHOST[r][q] === "#") ctx.fillRect(gx + q * cell, gy + r * cell, cell + 0.5, cell + 0.5);
      if (scared) { ctx.fillStyle = "rgba(255,220,200,0.95)"; ctx.fillRect(gx + 3 * cell, gy + 4 * cell, 2 * cell, 2 * cell); ctx.fillRect(gx + 7 * cell, gy + 4 * cell, 2 * cell, 2 * cell); return; }
      ctx.fillStyle = "rgba(255,255,255,0.95)"; ctx.fillRect(gx + 2 * cell, gy + 3 * cell, 3 * cell, 4 * cell); ctx.fillRect(gx + 7 * cell, gy + 3 * cell, 3 * cell, 4 * cell);
      ctx.fillStyle = "rgba(40,60,255,1)"; ctx.fillRect(gx + (3 + look * 0.8) * cell, gy + 4.5 * cell, 1.5 * cell, 2 * cell); ctx.fillRect(gx + (8 + look * 0.8) * cell, gy + 4.5 * cell, 1.5 * cell, 2 * cell);
    }
    function drawVB(t) {
      const { x: X, y: Y, w: VW, h: VH } = vb, act = Math.floor(t / 8) % 3;
      x.fillStyle = "#06040c"; x.fillRect(X, Y, VW, VH);
      x.save(); x.beginPath(); x.rect(X, Y, VW, VH); x.clip(); x.globalCompositeOperation = "lighter";
      let col = "255,120,200";
      if (act === 0) { const cell = VW / 15, gx = X + VW / 2 - 6 * cell, gy = Y + VH * 0.3 + Math.sin(t * 2) * cell * 0.6;
        drawGhost(x, gx, gy, cell, "rgba(255,120,200,0.9)", Math.sin(t * 0.9) > 0 ? 1 : -1, false); }
      else if (act === 1) { col = "120,230,255"; const s = VW * 0.6, mx = X + VW / 2, my = Y + VH * 0.22, tip = Math.sin(t * 1.5) * 0.12;
        x.save(); x.translate(mx, my + s * 0.55); x.rotate(tip); x.translate(-mx, -(my + s * 0.55));
        x.strokeStyle = "rgba(160,235,255,0.9)"; x.lineWidth = Math.max(1, VW * 0.03); x.beginPath(); x.moveTo(mx - s / 2, my); x.lineTo(mx + s / 2, my); x.lineTo(mx, my + s * 0.55); x.closePath(); x.moveTo(mx, my + s * 0.55); x.lineTo(mx, my + s); x.moveTo(mx - s * 0.25, my + s); x.lineTo(mx + s * 0.25, my + s); x.stroke();
        x.fillStyle = "rgba(230,200,90,0.5)"; x.beginPath(); x.moveTo(mx - s * 0.4, my + s * 0.08); x.lineTo(mx + s * 0.4, my + s * 0.08); x.lineTo(mx, my + s * 0.52); x.fill();
        x.fillStyle = "rgba(90,220,90,0.95)"; x.beginPath(); x.arc(mx + s * 0.08, my + s * 0.2 + Math.sin(t * 3) * s * 0.03, s * 0.08, 0, 7); x.fill(); x.restore();
        x.font = font(VW * 0.2); x.textAlign = "center"; x.fillStyle = "rgba(255,230,120,0.9)"; x.fillText("BOOZE", mx, Y + VH * 0.95); }
      else { col = "255,200,60"; const cell = VW / 30, ph = (t % 8) / 8, px = X - VW * 0.3 + ph * VW * 1.8, py = Y + VH * 0.45;
        x.fillStyle = "rgba(255,230,60,0.95)"; x.beginPath(); const m = Math.abs(Math.sin(t * 9)) * 0.7; x.moveTo(px, py); x.arc(px, py, cell * 5, m, Math.PI * 2 - m); x.fill();
        for (let i = 0; i < 4; i++) drawGhost(x, px - cell * (14 + i * 13), py - cell * 6, cell, "rgba(40,60,255,0.9)", 0, true);
        for (let q = 0; q < 6; q++) { const dx = X + (q + 0.5) * VW / 6; if (dx > px) { x.fillStyle = "rgba(255,200,170,0.9)"; x.fillRect(dx - cell, py - cell, cell * 2, cell * 2); } } }
      x.globalCompositeOperation = "source-over"; x.fillStyle = "rgba(0,0,0,0.4)";
      const sl = Math.max(2, VH / 50); for (let yy = Y; yy < Y + VH; yy += sl) x.fillRect(X, yy, VW, sl / 2);
      x.restore();
      x.globalCompositeOperation = "lighter"; dot(x, col, X + VW / 2, Y + VH / 2, VW * 1.3, 0.22); x.globalCompositeOperation = "source-over";
    }

    // searchlights from the streets, sweeping the clouds
    const beams = Array.from({ length: Math.max(2, Math.round(2.5 * W / U)) }, () => ({ x: rnd(0, W), a: rnd(0.15, 0.45), sp: rnd(0.08, 0.2), p: rnd(0, 7), col: pick(["200,215,255", "255,220,190", "190,255,240"]) }));
    // rain: far fine streaks, nearer longer ones (and in the stage, the nearest, in front of the game)
    const drops = (n, len, v, a, wd) => ({ len: U * len, v: H * v, a, wd: wd * LW, d: Array.from({ length: Math.max(4, Math.round(n)) }, () => ({ x: rnd(-U * 0.2, W + U * 0.1), y: rnd(0, H), k: rnd(0.8, 1.2) })) });
    const rainFar = drops(W * H / 2600, 0.014, 1.0, 0.16, 1), rainMid = drops(W * H / 9000, 0.035, 1.7, 0.2, 1.3), rainNear = stage ? drops(W * H / 32000, 0.1, 3.2, 0.13, 2.4) : null;
    let wind = 0.2;
    function rain(ctx, R, dt, col) {
      ctx.strokeStyle = `rgba(${col},${R.a})`; ctx.lineWidth = R.wd; ctx.beginPath();
      for (const d of R.d) {
        d.y += R.v * d.k * dt; d.x += R.v * d.k * dt * wind;
        if (d.y > H + R.len) { d.y = -rnd(0, R.len * 2); d.x = rnd(-U * 0.2, W + U * 0.1); }
        ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - wind * R.len * d.k, d.y - R.len * d.k);
      }
      ctx.stroke();
    }
    // flying cars
    const cars = []; let nextCar = rnd(0.3, 1.5), nextFg = rnd(12, 25);
    function spawnCar(fg) {
      const z = fg ? rnd(2.4, 3.4) : Math.pow(Math.random(), 1.5) * 0.9 + 0.2, dir = Math.random() < 0.5 ? 1 : -1, sz = U * 0.022 * z;
      cars.push({ z, dir, sz, fg, x: dir > 0 ? -sz * 8 : W + sz * 8, y: fg ? rnd(H * 0.1, H * 0.85) : rnd(H * 0.1, HZ + H * 0.05), v: U * rnd(0.1, 0.22) * z * (fg ? 1.8 : 1), vy: U * rnd(-0.015, 0.015) * z, cop: Math.random() < 0.12, p: rnd(0, 7) });
    }
    function drawCar(ctx, k, t, a = 1) {
      const s = k.sz, bx = k.x, by = k.y + Math.sin(t * 1.3 + k.p) * s * 0.25, d = k.dir;
      ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = a;
      const gr = ctx.createLinearGradient(bx + d * s, by, bx + d * s * 8, by); gr.addColorStop(0, "rgba(255,245,215,0.22)"); gr.addColorStop(1, "rgba(255,245,215,0)");
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(bx + d * s * 0.9, by - s * 0.08); ctx.lineTo(bx + d * s * 8, by - s * 1.1); ctx.lineTo(bx + d * s * 8, by + s * 1.4); ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#08080e";
      ctx.beginPath(); ctx.moveTo(bx + d * s, by + s * 0.12); ctx.lineTo(bx + d * s * 0.35, by - s * 0.32); ctx.lineTo(bx - d * s * 0.7, by - s * 0.36); ctx.lineTo(bx - d * s, by + s * 0.05); ctx.lineTo(bx - d * s * 0.8, by + s * 0.3); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(150,170,220,0.35)"; ctx.lineWidth = Math.max(0.5, s * 0.06); ctx.stroke();
      ctx.globalCompositeOperation = "lighter";
      dot(ctx, "255,245,220", bx + d * s, by, s * 1.1, a); dot(ctx, "255,40,50", bx - d * s, by + s * 0.05, s * 0.9, 0.85 * a);
      dot(ctx, "60,220,255", bx, by + s * 0.32, s * 0.7, 0.5 * a); // (the underglow)
      if (k.cop) dot(ctx, Math.floor(t * 4) % 2 ? "255,40,40" : "60,90,255", bx, by - s * 0.5, s * 1.8, a);
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    }
    const puffs = [];
    let flash = 0, nextFlash = rnd(12, 30), bolt = null;
    const street = x.createLinearGradient(0, H * 0.62, 0, H); street.addColorStop(0, "rgba(255,60,150,0)"); street.addColorStop(0.7, "rgba(255,70,140,0.12)"); street.addColorStop(1, "rgba(255,120,90,0.2)");
    midX.globalCompositeOperation = "lighter"; midX.fillStyle = street; midX.fillRect(0, H * 0.62, W, H * 0.38); midX.globalCompositeOperation = "source-over"; // (the street's glow, baked into the city)
    const vig = x.createRadialGradient(W / 2, H * 0.45, U * 0.3, W / 2, H * 0.5, Math.hypot(W, H) * 0.62); vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(0,0,0,0.55)");

    // ---- the blimp, in true perspective: x along the hull (nose +x), y down, z toward its far side (the screen's on its near
    // flank, z < 0); the camera at the origin looking down +z
    const L2 = 1.2, RAD = 0.5, PW = 0.56, PH = 0.72, PZ = -0.535, F = U * (stage ? 1.15 : 0.5), // (behind the maze: smaller, out of the way)
      CX0 = W / 2, CY0 = H * 0.42, ZMIN = 3.05, ZMAX = 4.3; // (further off, the author: 2.55-3.7 at first)
    const B = { X: 0, Y: 0, Z: 3, vx: 0, vy: 0, vz: 0, tx: 0, ty: 0, tz: 3, next: 0, p: rnd(0, 60) };
    let cr = 1, sr = 0, cp = 1, sp = 0, cyw = 1, syw = 0, bob = 0;
    function target(first) {
      // (worked out at the screen, nearer than the hull's middle: perspective throws it further out, so it could leave the window)
      const Z = rnd(ZMIN, ZMAX), Zs = Z + PZ, half = F * L2 * 1.15 / (Z - 0.4), hh = F * (RAD + 0.04) / (Z - 0.5), m = U * 0.02;
      const a = nearL + half + m, b = nearR - half - m, px = a < b ? rnd(a, b) : (nearL + nearR) / 2;
      const ya = hh + H * 0.02, yb = Math.max(ya, H * 0.32), py = rnd(ya, yb); // (high in the sky: its middle above a third of the way down)
      B.tz = Z; B.tx = (px - CX0) * Zs / F; B.ty = (py - CY0) * Zs / F; B.next = rnd(14, 28);
      if (first) { B.X = B.tx; B.Y = B.ty; B.Z = B.tz; }
    }
    target(true);
    const world = (lx, ly, lz) => {
      const y1 = ly * cr - lz * sr, z1 = ly * sr + lz * cr, x2 = lx * cp - y1 * sp, y2 = lx * sp + y1 * cp;
      return [B.X + x2 * cyw + z1 * syw, B.Y + bob + y2, B.Z - x2 * syw + z1 * cyw];
    };
    const turn = (lx, ly, lz) => { const y1 = ly * cr - lz * sr, z1 = ly * sr + lz * cr, x2 = lx * cp - y1 * sp, y2 = lx * sp + y1 * cp; return [x2 * cyw + z1 * syw, y2, -x2 * syw + z1 * cyw]; };
    const P = (lx, ly, lz) => { const v = world(lx, ly, lz); return [CX0 + F * v[0] / v[2], CY0 + F * v[1] / v[2], v]; };
    const faces = (pt, n) => { const nn = turn(n[0], n[1], n[2]); return nn[0] * pt[0] + nn[1] * pt[1] + nn[2] * pt[2] < 0; };
    const hullR = (ct) => RAD * Math.pow(Math.max(0, 1 - ct * ct), 0.42) * (ct < 0 ? 1 - 0.2 * ct * ct : 1);
    const hullPt = (lx, ph) => { const r = hullR(lx / L2); return [lx, -r * Math.cos(ph), -r * Math.sin(ph)]; };
    const hullN = (lx, ph) => [lx / (L2 * L2) * RAD * RAD * 1.6, -Math.cos(ph), -Math.sin(ph)];
    function poly(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); }
    function hull2d(pts) { // convex hull (monotone chain)
      pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
      for (const p of pts) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
      for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length > 1 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
      return lo.slice(0, -1).concat(up.slice(0, -1));
    }
    // the LED ticker's text (twice, so a slice never runs off its end)
    const TICK = "  BOOZE ELROY  •  INSERT COIN  •  ONE MORE FOR THE ROAD  •  READY!  •  HIGH SCORE  •  LAST CALL  •  ", TH = 24;
    const tickC = (() => { const m = canvas(1, 1).getContext("2d"); m.font = `bold ${TH * 0.8}px "Courier New", monospace`; const tw = Math.ceil(m.measureText(TICK).width);
      const [k, kx] = layer(tw * 2, TH); kx.fillStyle = "#0a0503"; kx.fillRect(0, 0, tw * 2, TH);
      kx.font = m.font; kx.textBaseline = "middle"; kx.fillStyle = "#ffb640"; kx.shadowColor = "#ff8a20"; kx.shadowBlur = 4; kx.fillText(TICK, 0, TH / 2 + 1); kx.fillText(TICK, tw, TH / 2 + 1);
      kx.shadowBlur = 0; kx.fillStyle = "rgba(0,0,0,0.45)"; for (let i = 0; i < tw * 2; i += 3) kx.fillRect(i, 0, 1, TH); for (let j = 0; j < TH; j += 3) kx.fillRect(0, j, tw * 2, 1);
      k.tw = tw; return k; })();
    // its ad, when it isn't the stage: a martini (a ghost behind the maze looked like one of the game's)
    const adC = (() => { const [k, kx] = layer(56, 72); kx.fillStyle = "#100418"; kx.fillRect(0, 0, 56, 72);
      kx.strokeStyle = "#9feaff"; kx.lineWidth = 3; kx.beginPath(); kx.moveTo(10, 10); kx.lineTo(46, 10); kx.lineTo(28, 30); kx.closePath(); kx.moveTo(28, 30); kx.lineTo(28, 46); kx.moveTo(18, 48); kx.lineTo(38, 48); kx.stroke();
      kx.fillStyle = "#5ad25a"; kx.beginPath(); kx.arc(31, 16, 4, 0, 7); kx.fill();
      kx.fillStyle = "#ffe040"; kx.font = 'bold 10px "Arial Narrow", Arial, sans-serif'; kx.textAlign = "center"; kx.fillText("BOOZE", 28, 64); return k; })();
    function ticker(t, lx0, lx1, startU) {
      const n = 14, y0 = -0.065, y1 = 0.065, perU = TH / (y1 - y0);
      for (let i = 0; i < n; i++) {
        const a = lx0 + (lx1 - lx0) * i / n, b = lx0 + (lx1 - lx0) * (i + 1) / n;
        const za = (ly, lx) => -Math.sqrt(Math.max(0.0001, hullR(lx / L2) ** 2 - ly * ly)) - 0.004;
        const p00 = P(a, y0, za(y0, a)), p10 = P(b, y0, za(y0, b)), p01 = P(a, y1, za(y1, a));
        if (!faces(p00[2], hullN((a + b) / 2, Math.PI / 2))) continue;
        const sw = (b - a) * perU, su = ((startU + (a - lx0)) * perU + t * 0.22 * perU) % tickC.tw;
        const ax = (p10[0] - p00[0]) / sw, ay = (p10[1] - p00[1]) / sw, cx = (p01[0] - p00[0]) / TH, cy = (p01[1] - p00[1]) / TH;
        x.setTransform(ax, ay, cx, cy, p00[0] - ax * su, p00[1] - ay * su); x.drawImage(tickC, su, 0, sw + 0.6, TH, su, 0, sw + 0.6, TH);
      }
      x.setTransform(1, 0, 0, 1, 0, 0);
    }
    // the screen's marquee (the author, 2026-12-05: "enhance the border ... to attract more of the city's denizens"): a neon tube
    // round a wider frame, slowly cycling through the colours, and the screen's light thrown wide into the fog in its colour
    // (chasing theatre bulbs and a NOW PLAYING sign with chevrons came out: the wider, more colourful border is enough)
    const hsl = (hd) => { const f = (n) => { const k = (n + hd / 30) % 12; return Math.round(255 * (0.6 - 0.4 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return `${f(0)},${f(8)},${f(4)}`; };
    function marquee(t, fr, M) {
      const kz = 3.6 / B.Z, col = hsl(Math.round((t * 18) % 360 / 6) * 6), z = PZ - 0.003; // (in 6-degree steps: glow() caches a sprite per colour)
      x.globalCompositeOperation = "lighter";
      const q = fr(M - 0.006, z), c0 = fr(0, z);
      const cx = (c0[0][0] + c0[2][0]) / 2, cy = (c0[0][1] + c0[2][1]) / 2, ph = Math.hypot(c0[3][0] - c0[0][0], c0[3][1] - c0[0][1]);
      dot(x, col, cx, cy, ph * 1.5, 0.22);
      for (const [wd, a, cc] of [[14, 0.1, col], [6, 0.3, col], [2.6, 0.85, col], [1, 0.8, "255,255,255"]]) { x.strokeStyle = `rgba(${cc},${a})`; x.lineWidth = LW * wd * kz; poly(x, q.map((p) => [p[0], p[1]])); x.stroke(); }
      x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    }
    let quad = null;
    function drawBlimp(t, dt) {
      // drifting (a slow spring toward a spot it picks every 15-30 s), turning and rocking a little
      if ((B.next -= dt) <= 0) target(false);
      for (const [p, v, tg] of [["X", "vx", "tx"], ["Y", "vy", "ty"], ["Z", "vz", "tz"]]) { B[v] += ((B[tg] - B[p]) * 0.045 - B[v] * 0.38) * dt; B[p] += B[v] * dt; }
      B.Z = Math.max(ZMIN - 0.1, Math.min(ZMAX + 0.2, B.Z));
      const yaw = 0.42 * Math.sin(t * 0.029 + B.p) + 0.12 * Math.sin(t * 0.071 + B.p * 2) - Math.max(-0.2, Math.min(0.2, B.vz * 3));
      const roll = 0.03 * Math.sin(t * 0.37 + B.p) + 0.012 * Math.sin(t * 0.91), pitch = 0.022 * Math.sin(t * 0.23 + 1 + B.p) + B.vy * 0.3;
      cr = Math.cos(roll); sr = Math.sin(roll); cp = Math.cos(pitch); sp = Math.sin(pitch); cyw = Math.cos(yaw); syw = Math.sin(yaw); bob = 0.015 * Math.sin(t * 0.6);
      const corners = [[-PW / 2, -PH / 2], [PW / 2, -PH / 2], [PW / 2, PH / 2], [-PW / 2, PH / 2]].map(([a, b]) => P(a, b, PZ));
      quad = corners.map((p) => [p[0], p[1]]);
      const pcx = (quad[0][0] + quad[2][0]) / 2, pcy = (quad[0][1] + quad[2][1]) / 2, ph = Math.hypot(quad[3][0] - quad[0][0], quad[3][1] - quad[0][1]);
      // the screen's light in the fog round it, and the city's glow from below
      x.globalCompositeOperation = "lighter"; dot(x, "70,140,255", pcx, pcy, ph * 1.6, 0.3); dot(x, "255,70,170", pcx, pcy + ph * 0.6, ph * 1.4, 0.12); x.globalCompositeOperation = "source-over";
      // spotlights from the gondola, sweeping down through the rain
      const beamPolys = [];
      for (const [i, lx] of [[0, -0.18], [1, 0.12]]) {
        const ap = P(lx * 0.8, 0.58, 0), a = 0.32 * Math.sin(t * 0.21 + i * 2.1 + B.p) + (i ? 0.12 : -0.12), len = H * 1.1, hw = U * 0.12 * 3 / B.Z;
        const ex = ap[0] + Math.sin(a) * len, ey = ap[1] + Math.cos(a) * len, nx = Math.cos(a) * hw, ny = -Math.sin(a) * hw;
        const pts = [[ap[0] - nx * 0.04, ap[1] - ny * 0.04], [ap[0] + nx * 0.04, ap[1] + ny * 0.04], [ex + nx, ey + ny], [ex - nx, ey - ny]];
        const gr = x.createLinearGradient(ap[0], ap[1], ex, ey); gr.addColorStop(0, "rgba(255,240,215,0.3)"); gr.addColorStop(0.5, "rgba(255,240,215,0.08)"); gr.addColorStop(1, "rgba(255,240,215,0)");
        x.globalCompositeOperation = "lighter"; x.fillStyle = gr; poly(x, pts); x.fill(); x.globalCompositeOperation = "source-over"; beamPolys.push(pts);
      }
      // fins: the far one, top and bottom, behind the hull
      const fin = (pts, near) => { const q = pts.map((p) => P(p[0], p[1], p[2])); x.fillStyle = near ? "#0d0f18" : "#08090f"; poly(x, q); x.fill(); x.strokeStyle = "rgba(130,150,210,0.25)"; x.lineWidth = LW; x.stroke(); return q; };
      fin([[-0.88, 0, 0.3], [-1.16, 0, 0.56], [-1.3, 0, 0.56], [-1.26, 0, 0.16]]);
      const topFin = fin([[-0.86, -0.3, 0], [-1.16, -0.58, 0], [-1.3, -0.58, 0], [-1.26, -0.15, 0]], true);
      fin([[-0.86, 0.3, 0], [-1.16, 0.54, 0], [-1.3, 0.54, 0], [-1.26, 0.15, 0]], true);
      // the hull
      const pts = []; for (let i = 0; i <= 26; i++) { const lx = L2 * Math.cos(Math.PI * i / 26); for (let j = 0; j < 20; j++) { const hp = hullPt(lx, Math.PI * 2 * j / 20), q = P(hp[0], hp[1], hp[2]); pts.push([q[0], q[1]]); } }
      const sil = hull2d(pts); let top = Infinity, bot = -Infinity; for (const p of sil) { top = Math.min(top, p[1]); bot = Math.max(bot, p[1]); }
      const hg = x.createLinearGradient(0, top, 0, bot); hg.addColorStop(0, "#030308"); hg.addColorStop(0.3, "#0b0d16"); hg.addColorStop(0.62, "#131624"); hg.addColorStop(0.88, "#2b1a33"); hg.addColorStop(1, "#4a2648");
      x.fillStyle = hg; poly(x, sil); x.fill();
      x.save(); poly(x, sil); x.clip();
      x.globalCompositeOperation = "lighter"; dot(x, "60,130,255", pcx, pcy, ph * 1.1, 0.35); x.globalCompositeOperation = "source-over";
      // ribs and seams, the near side only; a wet sheen along the top
      const seam = (fn, n, col, wd) => { x.strokeStyle = col; x.lineWidth = wd; x.beginPath(); let on = false;
        for (let i = 0; i <= n; i++) { const [p, nn] = fn(i / n), q = P(p[0], p[1], p[2]); if (faces(q[2], nn)) { if (on) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); on = true; } else on = false; }
        x.stroke(); };
      for (const lx of [-0.95, -0.7, -0.45, 0.45, 0.7, 0.95]) seam((f) => { const ph2 = f * Math.PI * 2; return [hullPt(lx, ph2), hullN(lx, ph2)]; }, 30, "rgba(140,160,220,0.13)", LW);
      for (const ph2 of [0.55, 2.4]) seam((f) => { const lx = -L2 * 0.98 + f * L2 * 1.96; return [hullPt(lx, ph2), hullN(lx, ph2)]; }, 30, "rgba(140,160,220,0.12)", LW);
      x.globalCompositeOperation = "lighter"; for (const [ph2, a, wd] of [[0.42, 0.07, 10], [0.42, 0.1, 5], [0.38, 0.2, 2]]) seam((f) => { const lx = -L2 * 0.9 + f * L2 * 1.8; return [hullPt(lx, ph2), hullN(lx, ph2)]; }, 30, `rgba(150,175,255,${a})`, LW * wd); // (wet: a soft sheen along the top, a sharper line in it)
      x.globalCompositeOperation = "source-over"; x.restore();
      x.strokeStyle = "rgba(120,140,210,0.3)"; x.lineWidth = LW; poly(x, sil); x.stroke();
      // the LED tickers along its flank, either side of the screen (one ribbon of text, the screen in the way)
      ticker(t, -0.95, -0.36, 0); ticker(t, 0.36, 0.95, 0.59 + 0.72);
      // the near fin
      fin([[-0.88, 0, -0.3], [-1.16, 0, -0.56], [-1.3, 0, -0.56], [-1.26, 0, -0.16]], true);
      // the gondola: a box under the belly, lit windows along it
      { const X0 = -0.24, X1 = 0.2, Y0 = 0.44, Y1 = 0.57, Z0 = -0.11, Z1 = 0.11, v = (a, b, cc) => P(a, b, cc);
        const F6 = [[[X0, Y0, Z0], [X1, Y0, Z0], [X1, Y1, Z0], [X0, Y1, Z0], [0, 0, -1], "#12131d"], [[X0, Y1, Z0], [X1, Y1, Z0], [X1, Y1, Z1], [X0, Y1, Z1], [0, 1, 0], "#1d1424"],
          [[X1, Y0, Z0], [X1, Y0, Z1], [X1, Y1, Z1], [X1, Y1, Z0], [1, 0, 0], "#0c0d14"], [[X0, Y0, Z1], [X0, Y0, Z0], [X0, Y1, Z0], [X0, Y1, Z1], [-1, 0, 0], "#0c0d14"]];
        for (const f of F6) { const q = f.slice(0, 4).map((p) => v(p[0], p[1], p[2])); if (!faces(q[0][2], f[4])) continue; x.fillStyle = f[5]; poly(x, q); x.fill(); }
        x.globalCompositeOperation = "lighter";
        for (let i = 0; i < 6; i++) { const a = X0 + 0.03 + i * 0.065, q = P(a + 0.02, 0.5, Z0 - 0.002); dot(x, "255,200,130", q[0], q[1], F * 0.035 / B.Z, 0.55); }
        x.globalCompositeOperation = "source-over"; }
      // the screen's mount: its frame standing off the flank, its edges catching the light
      const M = 0.065, fr = (m, z) => [[-PW / 2 - m, -PH / 2 - m], [PW / 2 + m, -PH / 2 - m], [PW / 2 + m, PH / 2 + m], [-PW / 2 - m, PH / 2 + m]].map(([a, b]) => P(a, b, z));
      const front = fr(M, PZ), back = fr(M * 0.5, PZ + 0.16);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; x.fillStyle = i === 2 ? "#1a1222" : "#0b0c13"; poly(x, [front[i], front[j], back[j], back[i]]); x.fill(); }
      x.fillStyle = "#0e0f17"; poly(x, front); x.fill();
      marquee(t, fr, M);
      if (stage) { x.fillStyle = "#020205"; poly(x, quad); x.fill(); } // (the game goes here, main.js)
      else { // its own ad (an affine stand-in for the perspective, small enough not to tell)
        const a = quad[0], b = quad[1], d = quad[3]; x.setTransform((b[0] - a[0]) / 56, (b[1] - a[1]) / 56, (d[0] - a[0]) / 72, (d[1] - a[1]) / 72, a[0], a[1]);
        x.drawImage(adC, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
        x.globalCompositeOperation = "lighter"; dot(x, "120,220,255", pcx, pcy, ph * 0.8, 0.2); x.globalCompositeOperation = "source-over";
      }
      // lights: a red one blinking on the top fin, the nose's white, green / red on the flank, the belly strobe
      x.globalCompositeOperation = "lighter";
      const lr = F * 0.06 / B.Z, tf = topFin[1];
      if ((t + B.p) % 1.4 < 0.7) dot(x, "255,40,40", tf[0], tf[1], lr * 1.6, 0.95);
      const nose = P(L2 * 0.99, 0, 0); dot(x, "255,255,240", nose[0], nose[1], lr * 1.2, 0.8);
      for (const [lx, col] of [[0.75, "60,255,120"], [-0.75, "255,60,60"]]) { const hp = hullPt(lx, 0.5), q = P(hp[0], hp[1], hp[2]); if (faces(q[2], hullN(lx, 0.5))) dot(x, col, q[0], q[1], lr, 0.75); }
      if ((t + B.p * 0.3) % 1.7 < 0.06) { const q = P(0.3, 0.6, 0); dot(x, "255,255,255", q[0], q[1], lr * 3, 1); }
      // rain caught in the spotlights
      x.strokeStyle = "rgba(255,245,225,0.45)"; x.lineWidth = rainMid.wd;
      for (const pts2 of beamPolys) { x.save(); poly(x, pts2); x.clip(); x.beginPath();
        for (const R of [rainFar, rainMid]) for (const d of R.d) { x.moveTo(d.x, d.y); x.lineTo(d.x - wind * R.len * d.k, d.y - R.len * d.k); }
        x.stroke(); x.restore(); }
      x.globalCompositeOperation = "source-over";
    }

    const box = { w: F * PW / (ZMIN - 0.35) * 1.12, h: F * PH / (ZMIN - 0.35) * 1.12 };
    const api = { canvas: c, fore, W, H, box, quad: null, flashes: 0, passes: 0, passDir: 1, paint(t, dt) { // (flashes: lightning so far, for the thunder: main.js)
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      if (fore && (fore.width !== W || fore.height !== H)) { fore.width = W; fore.height = H; }
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
      wind = 0.18 + 0.08 * Math.sin(t * 0.13) + 0.04 * Math.sin(t * 0.47);
      x.drawImage(skyC, 0, 0);
      // lightning far off now and then: the clouds lit for a moment, a bolt to the horizon (one soft flash, never strobing)
      if ((nextFlash -= dt) <= 0) { flash = 1; api.flashes += 1; nextFlash = rnd(20, 50); const bx0 = rnd(W * 0.1, W * 0.9); bolt = [[bx0, H * rnd(0.08, 0.18)]];
        while (bolt[bolt.length - 1][1] < H * 0.55) { const l = bolt[bolt.length - 1]; bolt.push([l[0] + U * rnd(-0.03, 0.03), l[1] + U * rnd(0.02, 0.05)]); } }
      if (flash > 0) {
        x.globalCompositeOperation = "lighter"; x.fillStyle = `rgba(120,110,190,${flash * 0.14})`; x.fillRect(0, 0, W, HZ);
        x.strokeStyle = `rgba(210,210,255,${flash * 0.8})`; x.lineWidth = LW * 1.5; x.beginPath(); bolt.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke();
        x.strokeStyle = `rgba(160,150,255,${flash * 0.25})`; x.lineWidth = LW * 7; x.stroke(); x.globalCompositeOperation = "source-over";
        flash = Math.max(0, flash - dt * 2.5);
      }
      // searchlights sweeping the clouds
      x.globalCompositeOperation = "lighter";
      for (const b of beams) {
        const a = Math.sin(t * b.sp + b.p) * b.a, len = H * 1.1, hw = U * 0.05, ex = b.x + Math.sin(a) * len, ey = H - Math.cos(a) * len;
        const gr = x.createLinearGradient(b.x, H, ex, ey); gr.addColorStop(0, `rgba(${b.col},0.12)`); gr.addColorStop(1, `rgba(${b.col},0)`);
        x.fillStyle = gr; poly(x, [[b.x - 2, H], [b.x + 2, H], [ex + Math.cos(a) * hw, ey + Math.sin(a) * hw], [ex - Math.cos(a) * hw, ey - Math.sin(a) * hw]]); x.fill();
      }
      x.globalCompositeOperation = "source-over";
      scroll(x, cloudA, t * U * 0.006, 0, 1); scroll(x, cloudB, t * U * 0.014 + W * 0.3, H * 0.04, 1);
      if (flash > 0) { x.globalCompositeOperation = "lighter"; scroll(x, cloudA, t * U * 0.006, 0, flash * 0.8); x.globalCompositeOperation = "source-over"; }
      // gas flares on the horizon
      x.globalCompositeOperation = "lighter";
      for (const s of stacks) {
        if ((s.next -= dt) <= 0 && s.burst <= 0) { s.burst = rnd(1.2, 2.6); s.len = s.burst; s.next = rnd(5, 16); }
        const k = s.burst > 0 ? Math.sin(Math.PI * (1 - s.burst / s.len)) : 0; s.burst -= dt;
        const fl = U * (0.008 + 0.07 * k) * (0.85 + 0.3 * Math.random());
        dot(x, "255,120,30", s.x, s.y - fl * 0.3, U * (0.01 + 0.2 * k), 0.25 + 0.4 * k);
        for (let i = 0; i < 4; i++) dot(x, i < 2 ? "255,170,60" : "255,240,180", s.x + rnd(-1, 1) * fl * 0.12, s.y - fl * (0.25 + i * 0.18), fl * (0.5 - i * 0.08), 0.7);
      }
      x.globalCompositeOperation = "source-over";
      scroll(x, fogT, t * U * 0.01, H * 0.42, 0.8);
      // the far flying cars
      if ((nextCar -= dt) <= 0) { spawnCar(false); nextCar = rnd(1, 3.8) * 224 / Math.max(224, W * 0.5); }
      for (let i = cars.length - 1; i >= 0; i--) { const k = cars[i]; k.x += k.dir * k.v * dt; k.y += k.vy * dt; if (k.x < -k.sz * 12 || k.x > W + k.sz * 12) cars.splice(i, 1); }
      for (const k of cars) if (!k.fg && k.z < 0.55) drawCar(x, k, t);
      // the city
      x.drawImage(midC, 0, 0);
      x.globalCompositeOperation = "lighter";
      for (const s of midSpare) { if (Math.random() < dt * 0.04) s.on = !s.on; if (s.on) { x.fillStyle = `rgba(${s.col},${s.a})`; x.fillRect(s.x, s.y, s.w, s.h); } }
      for (const l of lights) { const on = (t + l.p) % 2 < 0.9; if (on) dot(x, "255,40,30", l.x, l.y, l.r, 0.9); }
      x.globalCompositeOperation = "source-over";
      drawSigns(signs, t, dt);
      if (vb && stage) drawVB(t); // (behind the maze, no ghosts that could be taken for the game's)
      // steam from the roofs
      for (const v of vents) if ((v.next -= dt) <= 0) { v.next = rnd(0.3, 1.2); puffs.push({ x: v.x, y: v.y, r: v.r, a: 0.2, vx: rnd(-1, 1) * U * 0.005 }); }
      for (let i = puffs.length - 1; i >= 0; i--) { const q = puffs[i]; q.y -= U * 0.02 * dt; q.x += (q.vx + wind * U * 0.03) * dt; q.r += U * 0.02 * dt; q.a -= dt * 0.07;
        if (q.a <= 0) { puffs.splice(i, 1); continue; } dot(x, "150,120,170", q.x, q.y, q.r, q.a); }
      scroll(x, fogT, -t * U * 0.007 + W * 0.5, H * 0.55, 1);
      for (const k of cars) if (!k.fg && k.z >= 0.55) drawCar(x, k, t);
      rain(x, rainFar, dt, "170,180,220");
      drawBlimp(t, dt); api.quad = quad;
      if (nearOn) { x.drawImage(nearC, 0, 0);
        x.globalCompositeOperation = "lighter"; for (const s of nearSpare) { if (Math.random() < dt * 0.03) s.on = !s.on; if (s.on) { x.fillStyle = `rgba(${s.col},${s.a})`; x.fillRect(s.x, s.y, s.w, s.h); } }
        x.globalCompositeOperation = "source-over"; drawSigns(nearSigns, t, dt); }
      rain(x, rainMid, dt, "180,190,230");
      // (the stage's vignette is a CSS gradient over it: main.js)
      if (!stage) { x.fillStyle = vig; x.fillRect(0, 0, W, H); x.fillStyle = "rgba(0,0,0,0.5)"; x.fillRect(0, 0, W, H); return; }
      // in front of the game: the nearest rain, fog drifting by, now and then a flying car whooshing past close
      fx.setTransform(1, 0, 0, 1, 0, 0); fx.globalAlpha = 1; fx.globalCompositeOperation = "source-over"; fx.clearRect(0, 0, W, H);
      scroll(fx, fogT, t * U * 0.018, H * 0.3, 0.35);
      rain(fx, rainNear, dt, "190,200,235");
      if ((nextFg -= dt) <= 0) { spawnCar(true); nextFg = rnd(18, 40); api.passes += 1; api.passDir = cars[cars.length - 1].dir; } // (its engine heard close: main.js)
      for (const k of cars) if (k.fg) { for (let i = 3; i >= 1; i--) { const ox = k.x; k.x -= k.dir * k.v * 0.012 * i; drawCar(fx, k, t, 0.25); k.x = ox; } drawCar(fx, k, t); }
    } };
    return api;
  }

  const MAKERS = { space, ocean, meadow, sun, midnight, bar, cyber };
  root.BoozeLiving = { NAMES: Object.keys(MAKERS), create: (name, w, h, o) => MAKERS[name](w, h, o), WIDE: ["space", "ocean", "meadow", "sun", "midnight"] };
})(typeof self !== "undefined" ? self : this);
