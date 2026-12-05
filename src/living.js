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
    return { canvas: c, paint(t) {
      const dt = lastT === null ? 0 : Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
      // its power swelling and ebbing with no rhythm to it: waves of unrelated lengths added up, so it never repeats (a heartbeat
      // every 2.4 s, with waves of light rolling out on each, was too clockwork: "it disturbs my SUN MADNESS", the author)
      const sw = Math.sin(t * 0.37) + Math.sin(t * 0.61 + 1.3) + Math.sin(t * 1.03 + 4.1) + 0.5 * Math.sin(t * 1.71 + 2.2), surge = Math.max(0, sw) / 3.5;
      const breath = 0.9 + 0.05 * Math.sin(t * 0.5) + 0.03 * Math.sin(t * 1.3 + 1) + 0.08 * surge;
      // the living things: flares, eruptions
      if ((nextFlare -= dt) <= 0) { nextFlare = rnd(0.4, 1.2); let a = randA(); for (let k = 0; k < 6 && !onScreen(a); k++) a = randA(); flares.push({ a, d: rnd(0.002, 0.03), s: rnd(10, 30), age: 0, life: rnd(2, 4.5) }); }
      if ((nextBlast -= dt) <= 0) { nextBlast = rnd(5, 10); let a = randA(); for (let k = 0; k < 6 && !onScreen(a); k++) a = randA(); blasts.push({ a, age: 0, life: rnd(4.5, 6.5), span: rnd(0.03, 0.055), H: rnd(26, 44), sp: rnd(60, 110), lean: rnd(-0.6, 0.6), p: rnd(0, 7), drops: [], knots: [], tore: false }); }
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
      for (let i = 0; i < 9; i++) { // light streaming out of it, turning very slowly
        const a = aMin + (aMax - aMin) * ((i + 0.5) / 9) + Math.sin(t * 0.12 + i * 1.7) * 0.08, spread = 0.04 + 0.03 * Math.sin(t * 0.7 + i), k = (0.07 + 0.05 * Math.sin(t * 1.1 + i * 2.3)) * (1 + 0.8 * surge);
        const gr = x.createRadialGradient(CX, CY, R, CX, CY, R + W * 1.1); gr.addColorStop(0, `rgba(255,220,160,${k * breath})`); gr.addColorStop(1, "rgba(255,200,140,0)");
        x.fillStyle = gr; x.beginPath(); x.moveTo(CX, CY); x.arc(CX, CY, R + W * 1.1, a - spread, a + spread); x.closePath(); x.fill();
      }
      x.fillStyle = `rgba(255,200,150,${0.05 * breath + 0.03 * surge})`; x.fillRect(0, 0, W, H); // the glare over everything
      // eruptions (2026-12-04: a ball on a stick read as cartoony, the author): an eruptive prominence. A bundle of glowing strands
      // rises off the limb in an arch, swelling, faster as it goes; then its top tears free and balloons outward, slowing, a bright
      // rim round a darker hollow with a glowing core, coming apart into broken threads; the legs left behind drain and sink back,
      // knots of plasma sliding down them, and clumps thrown off at the tear arc back down onto the surface (coronal rain)
      const toward = (px, py) => { const dx = px - CX, dy = py - CY, d = Math.sqrt(dx * dx + dy * dy) || 1; return [dx / d, dy / d, d]; };
      const strandCol = (k, al) => k % 3 === 0 ? `rgba(255,250,220,${0.4 * al})` : `rgba(255,${170 + k * 8},${80 + k * 6},${0.28 * al})`;
      for (const b2 of blasts) {
        const f = b2.age / b2.life, T1 = 0.32, al = Math.min(1, f / 0.1) * (1 - Math.max(0, (f - 0.55) / 0.45)) * breath;
        const a0 = b2.a - b2.span, a1 = b2.a + b2.span, F0 = limbAt(a0, R - 2), F1 = limbAt(a1, R - 2);
        if (f < T1) { // rising: the arch lifting and swelling, its strands twisting
          const gr = f / T1, hh = b2.H * (0.35 + 0.65 * gr * gr), sw = 0.5 + 0.6 * gr, ln = b2.lean * b2.span * gr;
          const C1 = limbAt(b2.a - b2.span * sw + ln, R + hh * 1.35), C2 = limbAt(b2.a + b2.span * sw + ln, R + hh * 1.3);
          x.strokeStyle = `rgba(255,170,80,${0.16 * al})`; x.lineWidth = 12 + 6 * gr; x.beginPath(); x.moveTo(F0[0], F0[1]); x.bezierCurveTo(C1[0], C1[1], C2[0], C2[1], F1[0], F1[1]); x.stroke();
          for (let k = 0; k < 9; k++) {
            const ph = b2.p + k * 0.7, j1 = Math.sin(t * 1.4 + ph) * (3 + 5 * gr), j2 = Math.cos(t * 1.1 + ph * 1.3) * (3 + 5 * gr);
            x.strokeStyle = strandCol(k, al); x.lineWidth = k % 3 === 0 ? 1.2 : 1.8;
            x.beginPath(); x.moveTo(F0[0], F0[1]); x.bezierCurveTo(C1[0] + j1, C1[1] + j2, C2[0] - j2, C2[1] + j1, F1[0], F1[1]); x.stroke();
          }
          continue;
        }
        const g2 = (f - T1) / (1 - T1);
        if (!b2.tore) { // the moment it tears: what's thrown off, and what will drain down the legs
          b2.tore = true;
          for (let k = 0; k < 6; k++) {
            const [px, py] = limbAt(b2.a + rnd(-1, 1) * b2.span, R + b2.H * rnd(0.8, 1.2)), [ux, uy] = toward(px, py), v = rnd(25, 60), side = rnd(-30, 30);
            b2.drops.push({ x: px, y: py, vx: ux * v - uy * side, vy: uy * v + ux * side, s: rnd(1.2, 2.4) });
          }
          for (let k = 0; k < 8; k++) b2.knots.push({ leg: k % 2, u: rnd(0.75, 1), v: 0, d: rnd(0, 0.25), s: rnd(1, 2) });
        }
        // the torn top, ballooning out: rising, slowing (gravity), widening, its rim breaking into threads
        const rise = R + b2.H * 1.15 + b2.sp * (1 - (1 - g2) * (1 - g2)), ang = b2.a + b2.lean * b2.span * (1 + g2);
        const [ccx, ccy] = limbAt(ang, rise), [ux, uy] = toward(ccx, ccy), vx = -uy, vy = ux;
        const rt = R * b2.span * (0.8 + 1.2 * g2), rr = rt * 0.8, bal = al * (1 - g2 * 0.4);
        { const core = x.createRadialGradient(ccx - ux * rr * 0.25, ccy - uy * rr * 0.25, 0, ccx - ux * rr * 0.25, ccy - uy * rr * 0.25, rr * 0.55); // its glowing core
          core.addColorStop(0, `rgba(255,220,150,${0.3 * bal})`); core.addColorStop(1, "rgba(255,140,50,0)"); x.fillStyle = core; x.fillRect(ccx - rr * 2, ccy - rr * 2, rr * 4, rr * 4); }
        x.setLineDash([]);
        for (let k = 0; k < 8; k++) { // the rim: strands round the outer side, open toward the sun
          const jr = 1 + 0.12 * Math.sin(b2.p + k * 1.9 + t * 0.9), dash = 3 + 14 * (1 - g2), gap = 1 + 9 * g2 * g2;
          x.setLineDash([dash, gap]); x.lineDashOffset = k * 5 + t * 6;
          x.strokeStyle = strandCol(k, bal); x.lineWidth = k % 3 === 0 ? 1.1 : 1.6;
          x.beginPath();
          for (let i = 0; i <= 24; i++) {
            const th = -1.95 + (3.9 * i) / 24, wob = 1 + 0.06 * Math.sin(th * 5 + k + t * 1.3);
            const px = ccx + ux * Math.cos(th) * rr * jr * wob + vx * Math.sin(th) * rt * jr * wob, py = ccy + uy * Math.cos(th) * rr * jr * wob + vy * Math.sin(th) * rt * jr * wob;
            if (i) x.lineTo(px, py); else x.moveTo(px, py);
          }
          x.stroke();
        }
        x.setLineDash([]); x.lineDashOffset = 0;
        // its legs, still tied to the surface (a lightbulb shape): from each foot up to the rim's open end, thinning and breaking up
        // as it rises, until they snap
        const rimEnd = (th) => [ccx + ux * Math.cos(th) * rr + vx * Math.sin(th) * rt, ccy + uy * Math.cos(th) * rr + vy * Math.sin(th) * rt];
        const legs = [[F0, rimEnd(-1.95)], [F1, rimEnd(1.95)]].map(([P0, P2]) => { const mx = (P0[0] + P2[0]) / 2, my = (P0[1] + P2[1]) / 2, [lx, ly] = toward(mx, my);
          return [P0, [mx - lx * 6, my - ly * 6], P2]; }); // (bowed in a little, the way the field lines pinch)
        const legA = al * Math.max(0, 1 - g2 * 1.3);
        if (legA > 0) for (const [P0, P1, P2] of legs) for (let k = 0; k < 5; k++) {
          const j = Math.sin(b2.p + k * 1.3 + t) * 2;
          x.setLineDash(g2 > 0.25 ? [2 + 10 * (1 - g2), 2 + 10 * g2] : []); x.lineDashOffset = -t * 10 + k * 3; // (draining down, then breaking up)
          x.strokeStyle = strandCol(k, legA); x.lineWidth = k % 3 === 0 ? 1 : 1.4;
          x.beginPath(); x.moveTo(P0[0], P0[1]); x.quadraticCurveTo(P1[0] + j, P1[1] - j, P2[0] + j, P2[1]); x.stroke();
        }
        x.setLineDash([]); x.lineDashOffset = 0;
        // knots of plasma sliding down the legs, quicker as they fall
        for (const kn of b2.knots) {
          if (g2 < kn.d) continue;
          kn.v += dt * 0.5; kn.u = Math.max(0, kn.u - kn.v * dt);
          const [P0, P1, P2] = legs[kn.leg], q = kn.u, [px, py] = [(1 - q) * (1 - q) * P0[0] + 2 * (1 - q) * q * P1[0] + q * q * P2[0], (1 - q) * (1 - q) * P0[1] + 2 * (1 - q) * q * P1[1] + q * q * P2[1]];
          const ka = al * Math.min(1, kn.u * 4);
          if (ka <= 0) continue;
          const kg = x.createRadialGradient(px, py, 0, px, py, kn.s * 2.5); kg.addColorStop(0, `rgba(255,245,210,${0.7 * ka})`); kg.addColorStop(1, "rgba(255,150,50,0)");
          x.fillStyle = kg; x.fillRect(px - 6, py - 6, 12, 12);
        }
        // clumps thrown off at the tear, arcing back down onto the surface
        for (const d of b2.drops) {
          if (d.gone) continue;
          const [gx, gy, dist] = toward(d.x, d.y);
          if (dist < R) { d.gone = true; continue; }
          d.vx -= gx * 38 * dt; d.vy -= gy * 38 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
          const da = al * Math.min(1, (dist - R) / 6);
          x.strokeStyle = `rgba(255,${200},${120},${0.5 * da})`; x.lineWidth = d.s; x.beginPath(); x.moveTo(d.x, d.y); x.lineTo(d.x - d.vx * 0.12, d.y - d.vy * 0.12); x.stroke();
          x.fillStyle = `rgba(255,245,215,${0.8 * da})`; x.fillRect(d.x - d.s / 2, d.y - d.s / 2, d.s, d.s);
        }
      }
      x.setLineDash([]);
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

  const MAKERS = { space, ocean, meadow, sun, bar };
  root.BoozeLiving = { NAMES: Object.keys(MAKERS), create: (name, w, h) => MAKERS[name](w, h), WIDE: ["space", "ocean", "meadow", "sun"] };
})(typeof self !== "undefined" ? self : this);
