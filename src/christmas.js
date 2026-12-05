/* Booze Elroy - Christmas (web edition, 2026-12-05: the author's idea, "out there" for the holidays). A living room on
   Christmas night: a fire in the hearth, stockings on the mantel, a big tree with lights, ornaments and tinsel, presents
   under it, a window onto a white Christmas with the snow coming down. In the plain look the game is on one side of a big
   present toward the back by the tree, turned at an angle (main.js diorama projects the game's canvas onto it), a small part
   of the window, always (the author: no zooming), so a glance at the screen shows a room, not Pac-Man. In the other looks the
   room is an ordinary background behind the maze, and the game's own picture on the present is its wrapping paper (giftwrap).
   Pictures only: Math.random, never the game's.

   Painted, not clip-art (the author: "slightly more photorealistic"; a photograph was offered and they chose this): seen
   through a camera (eye height EYE, the vanishing point at VX, HY; the presents are boxes in 3D), everything painted in its
   own colours and then lit: a light map multiplied over it (a dim cool room, a big warm pool from the fire, the tree's glow,
   moonlight from the window), the boxes' faces shaded by where they face, textures (wood grain, stone, paper), soft shadows,
   the view outside a little out of focus, bloom on every light, film grain, a vignette. What never moves is drawn once per
   window size (bake); the fire, candles, lights, snow, the big present and the grain every frame.

   Room units: the view is 1000 tall, the back wall's foot at 640, as wide as the window makes it. */
(function (root) {
  "use strict";
  const rnd = (a, b) => a + Math.random() * (b - a);
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const F = 1461, VX = 60, HY = 260, EYE = 1.3, WALLZ = 5; // the camera: focal length, vanishing point, eye height (m), the back wall's distance (m)
  const proj = (X, Y, Z) => [VX + F * X / Z, HY + F * (EYE - Y) / Z];
  const WALL = 640, TX = 113, TTOP = 105, TBASE = 718, TW = 228; // the floor line; the tree (at 4.15 m): its middle, top, foot, half its width at the foot
  const FIRE = { x: -600, y: 640 }; // the fire's foot, in the firebox
  const FIRE3 = [-2.26, 0.45, 4.95]; // and where it is in the room
  const PANE = { x0: 440, y0: 170, x1: 760, y1: 480 }; // the window's glass
  const LIGHT_COLS = [[255, 70, 50], [70, 220, 90], [80, 140, 255], [255, 185, 50], [255, 236, 200], [225, 90, 230]];
  // the big present: on the floor toward the back, left of the tree, turned so its side with the game faces the fire
  const BIG = { x: -0.3, z: 3.72, a: -0.66, w: 0.342, h: 0.44, d: 0.38 };

  // a soft glow, made once per colour, drawn scaled
  const glows = new Map();
  function glow(rgb) {
    const k = rgb.join(); let c = glows.get(k);
    if (!c) {
      c = mk(64, 64); const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(0.18, `rgba(${rgb},0.55)`); g.addColorStop(0.5, `rgba(${rgb},0.14)`); g.addColorStop(1, `rgba(${rgb},0)`);
      x.fillStyle = g; x.fillRect(0, 0, 64, 64); glows.set(k, c);
    }
    return c;
  }
  // value noise, a few octaves: the grain of wood, stone, paper and film
  let noiseC = null;
  function noise() {
    if (noiseC) return noiseC;
    const N = 256, c = mk(N, N), x = c.getContext("2d"), img = x.createImageData(N, N), v = new Float32Array(N * N);
    for (let o = 0, amp = 1; o < 5; o++, amp *= 0.55) {
      const cell = 64 >> o, G = N / cell + 1, grid = []; for (let i = 0; i < G * G; i++) grid.push(Math.random());
      for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) {
        const gx = xx / cell, gy = y / cell, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
        const at = (a, b) => grid[((b % (G - 1)) * G) + (a % (G - 1))];
        v[y * N + xx] += amp * ((at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx) * (1 - sy) + (at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx) * sy);
      }
    }
    for (let i = 0; i < N * N; i++) { const g = Math.max(0, Math.min(255, Math.round((v[i] / 2.1) * 255))); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = g; img.data[i * 4 + 3] = 255; }
    x.putImageData(img, 0, 0); noiseC = c; return c;
  }
  // texture laid over the current path (overlay: light and dark grain round the colour underneath)
  function grain(x, alpha, sx = 1, sy = 1, rot = 0) {
    const p = x.createPattern(noise(), "repeat"); p.setTransform(new DOMMatrix().rotate(rot).scale(sx, sy).translate(rnd(0, 256), rnd(0, 256)));
    x.save(); x.clip(); x.globalCompositeOperation = "overlay"; x.globalAlpha = alpha; x.fillStyle = p; x.fillRect(-5000, -3000, 10000, 6000); x.restore();
  }

  // ------------------------------------------------------------------ boxes in the room
  // a box standing on the floor at (bx, bz), turned a; its corners; which of its sides face us; how each is lit
  function box(b) {
    const c = Math.cos(b.a), s = Math.sin(b.a);
    const P = (lx, ly, lz) => { const X = b.x + lx * c - lz * s, Z = b.z + lx * s + lz * c; return { p: proj(X, ly, Z), X, Y: ly, Z }; };
    const w = b.w / 2, d = b.d / 2, h = b.h;
    const faces = {
      front: { q: [P(-w, h, -d), P(w, h, -d), P(w, 0, -d), P(-w, 0, -d)], n: [s, 0, -c] },
      right: { q: [P(w, h, -d), P(w, h, d), P(w, 0, d), P(w, 0, -d)], n: [c, 0, s] },
      back: { q: [P(w, h, d), P(-w, h, d), P(-w, 0, d), P(w, 0, d)], n: [-s, 0, c] },
      left: { q: [P(-w, h, d), P(-w, h, -d), P(-w, 0, -d), P(-w, 0, d)], n: [-c, 0, -s] },
      top: { q: [P(-w, h, d), P(w, h, d), P(w, h, -d), P(-w, h, -d)], n: [0, 1, 0] },
    };
    for (const k in faces) {
      const f = faces[k], m = f.q.reduce((a, v) => [a[0] + v.X / 4, a[1] + v.Y / 4, a[2] + v.Z / 4], [0, 0, 0]);
      f.vis = f.n[0] * m[0] + f.n[1] * (m[1] - EYE) + f.n[2] * m[2] < 0;
      const L = [FIRE3[0] - m[0], FIRE3[1] - m[1], FIRE3[2] - m[2]], ll = Math.hypot(...L);
      f.lit = 0.42 + 0.75 * Math.max(0, (f.n[0] * L[0] + f.n[1] * L[1] + f.n[2] * L[2]) / ll) + (k === "top" ? 0.28 : 0); // (the fire's side brightest, the top catching the room)
    }
    faces.foot = [P(-w, 0, -d), P(w, 0, -d), P(w, 0, d), P(-w, 0, d)].map((v) => v.p);
    return faces;
  }
  const shade = (hex, k, warm = 0) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return `rgb(${Math.min(255, Math.round(r * k * (1 + warm * 0.12)))},${Math.min(255, Math.round(g * k))},${Math.min(255, Math.round(b * k * (1 - warm * 0.15)))})`; };
  // paint one side of a box: its paper, a pattern of little stars or dots, the ribbon down its middle, its light
  function boxFace(x, f, paper, ribbon, dots, opts = {}) {
    const [A, B, , D] = f.q.map((v) => v.p);
    x.save(); x.beginPath(); f.q.forEach((v, i) => (i ? x.lineTo(v.p[0], v.p[1]) : x.moveTo(v.p[0], v.p[1]))); x.closePath();
    const k = f.lit * (opts.light || 1);
    x.fillStyle = shade(paper, k, 1); x.fill();
    x.clip();
    x.transform(B[0] - A[0], B[1] - A[1], D[0] - A[0], D[1] - A[1], A[0], A[1]); // (the face as a unit square: near enough at this size)
    if (dots && !opts.bare) { x.fillStyle = shade(dots, k * 0.9); x.globalAlpha = 0.55; for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) { x.beginPath(); x.ellipse((i + 0.5 + (j % 2) * 0.5) / 5.5, (j + 0.5) / 6, 0.018, 0.014, 0, 0, Math.PI * 2); x.fill(); } x.globalAlpha = 1; }
    if (ribbon && !opts.bare) {
      const rw = opts.top ? 0.1 : 0.09;
      x.fillStyle = shade(ribbon, k * 1.05); x.fillRect(0.5 - rw / 2, 0, rw, 1); if (opts.top) x.fillRect(0, 0.5 - rw / 2, 1, rw);
      x.fillStyle = "rgba(255,245,220,0.18)"; x.fillRect(0.5 - rw / 2, 0, rw * 0.3, 1);
    }
    x.restore();
    x.save(); x.beginPath(); f.q.forEach((v, i) => (i ? x.lineTo(v.p[0], v.p[1]) : x.moveTo(v.p[0], v.p[1]))); x.closePath(); grain(x, 0.18, 0.6, 0.6); x.restore(); // (the paper's texture)
  }
  function bow(x, b, faces, ribbon, size) {
    const t = faces.top.q.map((v) => v.p), cx = (t[0][0] + t[1][0] + t[2][0] + t[3][0]) / 4, cy = (t[0][1] + t[1][1] + t[2][1] + t[3][1]) / 4;
    const s = size * F / b.z;
    for (const sd of [-1, 1]) {
      x.save(); x.translate(cx + sd * s * 0.42, cy - s * 0.32); x.rotate(sd * -0.5);
      const g = x.createRadialGradient(-sd * s * 0.1, -s * 0.15, s * 0.05, 0, 0, s * 0.62); g.addColorStop(0, shade(ribbon, 1.35)); g.addColorStop(0.6, shade(ribbon, 0.95)); g.addColorStop(1, shade(ribbon, 0.55));
      x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, s * 0.56, s * 0.26, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = shade(ribbon, 0.3); x.beginPath(); x.ellipse(sd * s * 0.08, s * 0.03, s * 0.36, s * 0.1, 0, 0, Math.PI * 2); x.fill();
      x.strokeStyle = shade(ribbon, 0.5); x.lineWidth = Math.max(0.6, s * 0.03); x.beginPath(); x.ellipse(0, 0, s * 0.56, s * 0.26, 0, 0, Math.PI * 2); x.stroke();
      x.restore();
      x.fillStyle = shade(ribbon, 0.7); x.beginPath(); x.moveTo(cx + sd * s * 0.05, cy - s * 0.05); x.quadraticCurveTo(cx + sd * s * 0.4, cy + s * 0.25, cx + sd * s * 0.55, cy + s * 0.6); x.lineTo(cx + sd * s * 0.33, cy + s * 0.55); x.quadraticCurveTo(cx + sd * s * 0.22, cy + s * 0.22, cx, cy); x.closePath(); x.fill();
    }
    const g = x.createRadialGradient(cx - s * 0.06, cy - s * 0.24, 1, cx, cy - s * 0.15, s * 0.2); g.addColorStop(0, shade(ribbon, 1.4)); g.addColorStop(1, shade(ribbon, 0.7));
    x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy - s * 0.15, s * 0.2, s * 0.17, 0, 0, Math.PI * 2); x.fill();
  }
  function drawBox(x, b) {
    const f = box(b);
    for (const k of ["back", "left", "right", "front", "top"]) if (f[k].vis && !(b.game && k === "front")) boxFace(x, f[k], b.paper, b.ribbon, b.dots, { top: k === "top", light: b.light });
    if (b.game) boxFace(x, f.front, b.paper, null, null, { bare: true, light: (b.light || 1) * 0.5 }); // (behind the game's canvas)
    bow(x, b, f, b.ribbon, Math.min(b.w, b.d) * 0.36);
    return f;
  }
  // a soft shadow on the floor round a box's foot, longer away from the fire
  function boxShadow(x, b, s) {
    const f = box(b), foot = f.foot, cx = foot.reduce((a, p) => a + p[0], 0) / 4, cy = foot.reduce((a, p) => a + p[1], 0) / 4;
    x.save(); x.filter = `blur(${Math.max(1, 6 * s)}px)`; x.fillStyle = "rgba(0,0,0,0.55)";
    x.beginPath(); foot.forEach((p, i) => { const q = [p[0] + (p[0] - cx) * 0.25 + 10, p[1] + (p[1] - cy) * 0.35 + 2]; if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.closePath(); x.fill();
    x.filter = `blur(${Math.max(1, 18 * s)}px)`; x.fillStyle = "rgba(0,0,0,0.35)"; // the long one, away from the fire
    x.beginPath(); foot.forEach((p, i) => { const q = [p[0] + (p[0] - cx) * 0.4 + 40 + (p[1] - cy) * 0.2, p[1] + (p[1] - cy) * 0.5 + 6]; if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.closePath(); x.fill();
    x.restore();
  }
  const GIFTS = [ // the others round the tree (far ones first)
    { x: -0.42, z: 4.55, a: 0.35, w: 0.32, h: 0.2, d: 0.3, paper: "#c49a3a", ribbon: "#7a1424", dots: "#f3dc9a" },
    { x: 0.62, z: 4.45, a: -0.25, w: 0.22, h: 0.34, d: 0.22, paper: "#5d2d80", ribbon: "#e2c25a", dots: "#d9b8ef" },
    { x: 0.5, z: 3.9, a: 0.38, w: 0.42, h: 0.26, d: 0.34, paper: "#245f38", ribbon: "#c8202a", dots: "#d8e8c8" },
    { x: 0.95, z: 3.62, a: 0.7, w: 0.22, h: 0.18, d: 0.22, paper: "#a51c26", ribbon: "#f2eee4", dots: "#f6d0c8" },
    { x: -0.86, z: 3.55, a: -0.2, w: 0.3, h: 0.22, d: 0.3, paper: "#22468e", ribbon: "#dcdce6", dots: "#c8d8f6" },
    { x: 0.38, z: 3.32, a: -0.5, w: 0.36, h: 0.13, d: 0.28, paper: "#ebe5d6", ribbon: "#2a7a3e", dots: "#c8202a" },
  ];
  const BIGBOX = { ...BIG, paper: "#9a1824", ribbon: "#d9a93a", dots: "#e8be5a", game: true };

  // ------------------------------------------------------------------ the tree's shape
  const TIERS = 7;
  function treeHalf(y) {
    if (y < TTOP || y > TBASE) return 0;
    const f = (y - TTOP) / (TBASE - TTOP), tier = f * TIERS, ph = tier - Math.floor(tier);
    return TW * Math.pow(f, 0.92) * (0.78 + 0.22 * Math.pow(ph, 1.6)) + 5;
  }

  // ------------------------------------------------------------------ what never moves, in its own colours
  function drawRoom(x, st) {
    const s = st.s;
    // the wall: cream paper with a soft stripe, a dado rail, panelled wainscot, the skirting
    x.fillStyle = "#c2a982"; x.fillRect(-4000, -2000, 8000, WALL + 2000);
    for (let i = -120; i < 120; i++) { x.fillStyle = i % 2 ? "rgba(120,80,40,0.10)" : "rgba(255,240,210,0.06)"; x.fillRect(i * 26, -2000, 13, WALL + 2000); }
    x.beginPath(); x.rect(-4000, -2000, 8000, WALL + 2000); grain(x, 0.22, 2, 2);
    x.fillStyle = "#6e4628"; x.fillRect(-4000, 515, 8000, WALL - 515);
    x.beginPath(); x.rect(-4000, 515, 8000, WALL - 515); grain(x, 0.35, 6, 0.6);
    for (let i = -40; i < 40; i++) { x.strokeStyle = "rgba(0,0,0,0.35)"; x.lineWidth = 2.5; x.strokeRect(i * 110 + 12, 532, 86, 92); x.strokeStyle = "rgba(255,225,180,0.12)"; x.lineWidth = 1.5; x.strokeRect(i * 110 + 14, 534, 86, 92); }
    x.fillStyle = "#8a5a34"; x.fillRect(-4000, 506, 8000, 11); x.fillStyle = "rgba(255,230,190,0.3)"; x.fillRect(-4000, 506, 8000, 2);
    x.fillStyle = "#3a2414"; x.fillRect(-4000, WALL - 13, 8000, 13);
    // the floor: oak boards running toward us, each its own shade, joints, grain
    for (let i = -70; i <= 70; i++) {
      const xa = i * 0.16, xb = xa + 0.16, a = proj(xa, 0, WALLZ), b = proj(xb, 0, WALLZ), c = proj(xb, 0, 1.2), d = proj(xa, 0, 1.2);
      x.fillStyle = shade("#9a653c", rnd(0.8, 1.12)); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(c[0], c[1]); x.lineTo(d[0], d[1]); x.closePath(); x.fill();
      x.strokeStyle = "rgba(30,15,5,0.55)"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(d[0], d[1]); x.stroke();
      for (let z = WALLZ - rnd(0, 1.5); z > 1.3; z -= rnd(1.2, 2.2)) { const p = proj(xa, 0, z), q = proj(xb, 0, z); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); }
    }
    x.beginPath(); x.rect(-4000, WALL, 8000, 2000); grain(x, 0.4, 0.5, 8);
    { const g = x.createLinearGradient(0, WALL, 0, WALL + 60); g.addColorStop(0, "rgba(0,0,0,0.5)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(-4000, WALL, 8000, 60); } // (where floor meets wall)
    // a round rug before the hearth, in perspective
    const ring = (X, Z, r, ry = 1) => { x.beginPath(); for (let k = 0; k <= 48; k++) { const a = (k / 48) * Math.PI * 2, p = proj(X + Math.cos(a) * r, 0, Z + Math.sin(a) * r * ry); if (k) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); } x.closePath(); };
    ring(-2.1, 3.9, 1.05); x.fillStyle = "#6e1a1e"; x.fill(); grain(x, 0.35, 0.4, 0.4);
    ring(-2.1, 3.9, 0.95); x.strokeStyle = "#c9a46a"; x.lineWidth = 9; x.stroke();
    ring(-2.1, 3.9, 0.82); x.strokeStyle = "#2f5a3a"; x.lineWidth = 6; x.stroke();
    ring(-2.1, 3.9, 0.45); x.strokeStyle = "#c9a46a"; x.lineWidth = 3; x.stroke();
    drawFireplace(x);
    drawWindowFrame(x);
    // soft shadows on the floor: the tree's, every box's
    x.save(); x.filter = `blur(${Math.max(1, 14 * s)}px)`; x.fillStyle = "rgba(0,0,0,0.5)"; ring(0.15, 4.15, 0.75); x.fill(); x.restore();
    for (const g of GIFTS) boxShadow(x, g, s);
    boxShadow(x, BIGBOX, s);
    for (const g of GIFTS.filter((g) => g.z > 4.15)) drawBox(x, g);
    drawTree(x, st);
    for (const g of GIFTS.filter((g) => g.z <= 4.15)) drawBox(x, g);
  }

  function drawFireplace(x) {
    // the hearth stone out on the floor, the stone surround, soot over the dark firebox, logs
    const h0 = proj(-3.0, 0, WALLZ - 0.02), h1 = proj(-1.55, 0, WALLZ - 0.02), h2 = proj(-1.5, 0, 4.55), h3 = proj(-3.08, 0, 4.55);
    x.fillStyle = "#8c847a"; x.beginPath(); x.moveTo(h0[0], h0[1]); x.lineTo(h1[0], h1[1]); x.lineTo(h2[0], h2[1]); x.lineTo(h3[0], h3[1]); x.closePath(); x.fill(); grain(x, 0.45, 1, 1);
    x.fillStyle = "rgba(255,240,220,0.12)"; x.fillRect(h3[0], h3[1] - 3, h2[0] - h3[0], 3);
    x.fillStyle = "#b0a493"; x.fillRect(-820, 380, 440, WALL - 380);
    x.save(); x.beginPath(); x.rect(-820, 380, 440, WALL - 380); x.clip();
    for (let r = 0; r < 12; r++) for (let c = -1; c < 10; c++) {
      const sx = -820 + c * 50 + (r % 2) * 25, sy = 380 + r * 22;
      x.fillStyle = shade("#b0a493", rnd(0.78, 1.1)); x.fillRect(sx + 2, sy + 2, 46, 18);
      x.strokeStyle = "rgba(40,30,20,0.55)"; x.lineWidth = 2.2; x.strokeRect(sx + 1, sy + 1, 48, 20);
    }
    x.beginPath(); x.rect(-820, 380, 440, WALL - 380); grain(x, 0.5, 0.7, 0.7);
    { const g = x.createRadialGradient(-600, 470, 10, -600, 470, 150); g.addColorStop(0, "rgba(20,12,8,0.75)"); g.addColorStop(1, "rgba(20,12,8,0)"); x.fillStyle = g; x.fillRect(-820, 380, 440, 260); } // (soot)
    x.restore();
    x.fillStyle = "#0a0503"; x.beginPath(); x.moveTo(-690, WALL); x.lineTo(-690, 520); x.arc(-600, 520, 90, Math.PI, 0); x.lineTo(-510, WALL); x.closePath(); x.fill();
    x.strokeStyle = "#776d61"; x.lineWidth = 9; x.beginPath(); x.moveTo(-694, WALL); x.lineTo(-694, 520); x.arc(-600, 520, 94, Math.PI, 0); x.lineTo(-506, WALL); x.stroke();
    for (const [lx, ly, lw, a, col] of [[-675, 628, 118, -0.05, "#3b2516"], [-640, 620, 104, 0.07, "#4a2e1a"], [-660, 612, 92, -0.02, "#352013"]]) {
      x.save(); x.translate(lx + lw / 2, ly); x.rotate(a);
      const g = x.createLinearGradient(0, -10, 0, 10); g.addColorStop(0, shade(col, 1.4)); g.addColorStop(1, shade(col, 0.5)); x.fillStyle = g; x.fillRect(-lw / 2, -10, lw, 20);
      x.fillStyle = "#6b4a2c"; x.beginPath(); x.ellipse(lw / 2, 0, 5, 10, 0, 0, Math.PI * 2); x.fill(); x.restore();
    }
    // the mantel: a dark wood shelf, a garland along it, stockings hung, candlesticks, a wreath above
    { const g = x.createLinearGradient(0, 350, 0, 388); g.addColorStop(0, "#6a4024"); g.addColorStop(0.2, "#4a2c18"); g.addColorStop(1, "#2a180c"); x.fillStyle = g; x.fillRect(-850, 350, 500, 38); }
    x.beginPath(); x.rect(-850, 350, 500, 38); grain(x, 0.4, 5, 0.5);
    for (let i = 0; i <= 60; i++) { // the garland: a rope of fir tufts sagging between three hooks
      const f = i / 60, gx = -845 + f * 490, gy = 392 + Math.sin(f * Math.PI * 3) ** 2 * 18;
      for (let k = 0; k < 9; k++) { x.strokeStyle = shade(Math.random() < 0.5 ? "#2a5c3a" : "#3c7a4c", rnd(0.6, 1.1)); x.lineWidth = 2.5; x.beginPath(); const a = rnd(0, Math.PI * 2), l = rnd(5, 12); x.moveTo(gx, gy); x.lineTo(gx + Math.cos(a) * l, gy + Math.sin(a) * l); x.stroke(); }
    }
    for (const [sx, col, cuff] of [[-790, "#b31c24", "#f2ece0"], [-712, "#24683c", "#f2ece0"], [-488, "#f2ece0", "#b31c24"], [-410, "#b31c24", "#f2ece0"]]) {
      x.beginPath(); x.moveTo(sx - 16, 400); x.lineTo(sx + 16, 400); x.lineTo(sx + 16, 478); x.quadraticCurveTo(sx + 16, 498, sx + 38, 500); x.quadraticCurveTo(sx + 52, 504, sx + 46, 518);
      x.quadraticCurveTo(sx + 30, 528, sx - 2, 520); x.quadraticCurveTo(sx - 16, 512, sx - 16, 490); x.closePath();
      const g = x.createLinearGradient(sx - 16, 0, sx + 30, 0); g.addColorStop(0, shade(col, 1.15)); g.addColorStop(1, shade(col, 0.6)); x.fillStyle = g; x.fill(); grain(x, 0.45, 0.4, 0.4);
      const g2 = x.createLinearGradient(0, 392, 0, 410); g2.addColorStop(0, shade(cuff, 1.05)); g2.addColorStop(1, shade(cuff, 0.7)); x.fillStyle = g2; x.beginPath(); x.roundRect(sx - 19, 391, 38, 19, 4); x.fill(); x.beginPath(); x.roundRect(sx - 19, 391, 38, 19, 4); grain(x, 0.5, 0.3, 0.3);
    }
    for (const cx of [-810, -390]) { x.fillStyle = "#c7a24a"; x.fillRect(cx - 10, 342, 20, 8); const g = x.createLinearGradient(cx - 6, 0, cx + 6, 0); g.addColorStop(0, "#fff6e2"); g.addColorStop(1, "#b8ab90"); x.fillStyle = g; x.fillRect(cx - 6, 290, 12, 52); }
    x.save(); x.translate(-600, 232); // the wreath
    for (let i = 0; i < 700; i++) { const a = rnd(0, Math.PI * 2), r = rnd(44, 74); x.strokeStyle = shade(Math.random() < 0.5 ? "#24553a" : "#3a7350", rnd(0.55, 1.15)); x.lineWidth = 2.6; x.beginPath(); x.moveTo(Math.cos(a) * r, Math.sin(a) * r); x.lineTo(Math.cos(a + 0.16) * (r + rnd(-7, 7)), Math.sin(a + 0.16) * (r + rnd(-7, 7))); x.stroke(); }
    for (let i = 0; i < 18; i++) { const a = rnd(0, Math.PI * 2), r = rnd(50, 68), g = x.createRadialGradient(Math.cos(a) * r - 1, Math.sin(a) * r - 1, 0.3, Math.cos(a) * r, Math.sin(a) * r, 4.5); g.addColorStop(0, "#ff7a70"); g.addColorStop(1, "#7a0a10"); x.fillStyle = g; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, 4.5, 0, Math.PI * 2); x.fill(); }
    for (const sd of [-1, 1]) { x.fillStyle = "#b3141c"; x.beginPath(); x.ellipse(sd * 16, 64, 19, 10, sd * 0.4, 0, Math.PI * 2); x.fill(); x.fillStyle = "#8a0c12"; x.beginPath(); x.moveTo(sd * 4, 68); x.lineTo(sd * 22, 108); x.lineTo(sd * 10, 110); x.closePath(); x.fill(); }
    x.restore();
  }

  function drawWindowFrame(x) {
    const p = PANE;
    x.fillStyle = "#101318"; x.fillRect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0); // (the glass: the view goes in after the light)
    x.fillStyle = "#e4dac4"; x.fillRect(p.x0 - 22, p.y0 - 22, p.x1 - p.x0 + 44, 22); x.fillRect(p.x0 - 22, p.y1, p.x1 - p.x0 + 44, 16);
    x.fillRect(p.x0 - 22, p.y0, 22, p.y1 - p.y0); x.fillRect(p.x1, p.y0, 22, p.y1 - p.y0);
    x.fillStyle = "rgba(0,0,0,0.3)"; x.fillRect(p.x0 - 4, p.y0, 4, p.y1 - p.y0); x.fillRect(p.x0, p.y0 - 4, p.x1 - p.x0, 4);
    { const g = x.createLinearGradient(0, p.y1 + 16, 0, p.y1 + 36); g.addColorStop(0, "#efe6d2"); g.addColorStop(1, "#a89c86"); x.fillStyle = g; x.fillRect(p.x0 - 40, p.y1 + 16, p.x1 - p.x0 + 80, 16); }
    x.fillStyle = "rgba(0,0,0,0.4)"; x.fillRect(p.x0 - 40, p.y1 + 32, p.x1 - p.x0 + 80, 6);
    x.fillStyle = "#2b2014"; x.fillRect(p.x0 - 90, 112, p.x1 - p.x0 + 180, 7);
    for (const sd of [-1, 1]) { // velvet curtains, folds catching the light, tied back
      const ex = sd < 0 ? p.x0 - 18 : p.x1 + 18, out = sd < 0 ? p.x0 - 92 : p.x1 + 92;
      x.beginPath(); x.moveTo(out, 116); x.lineTo(ex + sd * -30, 116); x.quadraticCurveTo(ex + sd * 14, 330, out + sd * -26, 410); x.quadraticCurveTo(ex - sd * 4, 470, ex + sd * 12, WALL - 10); x.lineTo(out, WALL - 10); x.closePath();
      x.fillStyle = "#8e1a22"; x.fill();
      x.save(); x.clip();
      for (let k = 0; k < 9; k++) { const fx = Math.min(out, ex) + Math.abs(ex - out) * (k / 9) - 10, g = x.createLinearGradient(fx, 0, fx + 16, 0); g.addColorStop(0, "rgba(0,0,0,0.38)"); g.addColorStop(0.5, "rgba(255,170,150,0.14)"); g.addColorStop(1, "rgba(0,0,0,0.3)"); x.fillStyle = g; x.fillRect(fx, 100, 16, 560); }
      x.beginPath(); x.rect(out - 200, 100, 400, 560); grain(x, 0.4, 0.3, 3);
      x.restore();
      x.fillStyle = "#c9a046"; x.fillRect(out + sd * -30 - 10, 400, 30, 9);
    }
    x.fillStyle = "#c7a24a"; x.fillRect(592, p.y1 + 8, 16, 8); { const g = x.createLinearGradient(595, 0, 605, 0); g.addColorStop(0, "#fff6e2"); g.addColorStop(1, "#b8ab90"); x.fillStyle = g; x.fillRect(595, p.y1 - 36, 10, 44); }
  }
  // the view outside, after the light (it's the night out there, not the room's light): drawn a little out of focus
  function drawOutside(x, st) {
    const p = PANE;
    x.save(); x.beginPath(); x.rect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0); x.clip(); x.filter = `blur(${Math.max(0.5, 1.2 * st.s)}px)`;
    { const g = x.createLinearGradient(0, p.y0, 0, p.y1); g.addColorStop(0, "#08112a"); g.addColorStop(0.6, "#1d2c52"); g.addColorStop(1, "#3a4b74"); x.fillStyle = g; x.fillRect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0); }
    { const g = x.createRadialGradient(705, 215, 0, 705, 215, 130); g.addColorStop(0, "rgba(235,240,255,0.95)"); g.addColorStop(0.1, "rgba(225,232,255,0.85)"); g.addColorStop(0.14, "rgba(190,205,240,0.3)"); g.addColorStop(1, "rgba(150,170,220,0)"); x.fillStyle = g; x.fillRect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0); }
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${rnd(0.2, 0.7)})`; x.fillRect(rnd(p.x0, p.x1), rnd(p.y0, p.y0 + 140), 1.5, 1.5); }
    const hill = (y0, amp, col, seed) => { x.fillStyle = col; x.beginPath(); x.moveTo(p.x0, p.y1); for (let hx = p.x0; hx <= p.x1; hx += 6) x.lineTo(hx, y0 + Math.sin(hx * 0.013 + seed) * amp + Math.sin(hx * 0.031 + seed * 2) * amp * 0.4); x.lineTo(p.x1, p.y1); x.fill(); };
    hill(395, 14, "#7584a8", 1);
    const pine = (px, py, h, col) => {
      for (let k = 0; k < 5; k++) { const ty = py - h + k * h * 0.19, w = h * (0.13 + k * 0.07); x.fillStyle = col; x.beginPath(); x.moveTo(px, ty - h * 0.06); x.lineTo(px + w, ty + h * 0.17); x.lineTo(px - w, ty + h * 0.17); x.closePath(); x.fill();
        x.fillStyle = "rgba(225,234,250,0.8)"; x.beginPath(); x.moveTo(px, ty - h * 0.06); x.lineTo(px + w * 0.75, ty + h * 0.1); x.lineTo(px - w * 0.55, ty + h * 0.08); x.closePath(); x.fill(); }
    };
    for (let i = 0; i < 10; i++) pine(p.x0 + 15 + i * 34 + rnd(-8, 8), 410 + rnd(-6, 4), rnd(28, 44), "#1a2a3e");
    x.fillStyle = "#26202c"; x.fillRect(500, 398, 54, 34); x.fillStyle = "#dde6f8"; x.beginPath(); x.moveTo(492, 400); x.lineTo(527, 372); x.lineTo(562, 400); x.closePath(); x.fill();
    x.fillStyle = "#ffcf6a"; x.fillRect(508, 408, 10, 10); x.fillRect(536, 408, 10, 10);
    st.cottage = [[513, 413], [541, 413]];
    hill(440, 10, "#b6c2dc", 4); hill(462, 8, "#dbe3f4", 7);
    for (let i = 0; i < 5; i++) pine(p.x0 + 30 + i * 70 + rnd(-10, 10), 478, rnd(55, 75), "#132234");
    x.restore();
    // the bars, dark against the night, frost in the corners, the room's lights faintly in the glass
    x.fillStyle = "#3a332a"; x.fillRect((p.x0 + p.x1) / 2 - 6, p.y0, 12, p.y1 - p.y0); x.fillRect(p.x0, (p.y0 + p.y1) / 2 - 5, p.x1 - p.x0, 10);
    for (const [cx, cy, sx, sy] of [[p.x0, p.y0, 1, 1], [p.x1, p.y0, -1, 1], [p.x0, p.y1, 1, -1], [p.x1, p.y1, -1, -1], [(p.x0 + p.x1) / 2 + 6, p.y0, 1, 1], [(p.x0 + p.x1) / 2 - 6, p.y1, -1, -1], [(p.x0 + p.x1) / 2 - 6, (p.y0 + p.y1) / 2 - 5, -1, -1], [(p.x0 + p.x1) / 2 + 6, (p.y0 + p.y1) / 2 + 5, 1, 1]]) {
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, 50); g.addColorStop(0, "rgba(225,235,252,0.5)"); g.addColorStop(1, "rgba(225,235,252,0)");
      x.fillStyle = g; x.fillRect(cx - (sx < 0 ? 50 : 0), cy - (sy < 0 ? 50 : 0), 50, 50);
    }
    x.globalCompositeOperation = "lighter"; x.globalAlpha = 0.08; x.drawImage(glow([255, 190, 120]), p.x0 - 60, p.y0 + 40, 260, 300); x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
  }

  function drawTree(x, st) {
    const s = st.s;
    // the skirt, the trunk, the body, needles (the fire's side and the tips lighter), tinsel, ornaments
    { const r = 0.62; x.beginPath(); for (let k = 0; k <= 48; k++) { const a = (k / 48) * Math.PI * 2, p = proj(0.15 + Math.cos(a) * r, 0, 4.15 + Math.sin(a) * r * 0.9); if (k) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); } x.closePath();
      x.fillStyle = "#8a1a24"; x.fill(); grain(x, 0.4, 0.4, 0.4); x.strokeStyle = "#efe8dc"; x.lineWidth = 14; x.stroke(); }
    x.fillStyle = "#3a2414"; x.fillRect(TX - 14, TBASE - 26, 28, 36);
    x.beginPath(); x.moveTo(TX, TTOP);
    for (let y = TTOP; y <= TBASE; y += 3) x.lineTo(TX + treeHalf(y) * 0.95, y);
    for (let y = TBASE; y >= TTOP; y -= 3) x.lineTo(TX - treeHalf(y) * 0.95, y);
    x.closePath();
    { const g = x.createLinearGradient(TX - TW, 0, TX + TW, 0); g.addColorStop(0, "#21502f"); g.addColorStop(0.5, "#123420"); g.addColorStop(1, "#0a2414"); x.fillStyle = g; x.fill(); }
    x.save(); x.clip();
    for (let k = 1; k < TIERS; k++) { const y = TTOP + (k / TIERS) * (TBASE - TTOP) + 4, hw = treeHalf(y - 6), g = x.createLinearGradient(0, y - 6, 0, y + 16); g.addColorStop(0, "rgba(0,0,0,0.45)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(TX - hw, y - 6, hw * 2, 22); }
    x.restore();
    for (let i = 0; i < 22000; i++) {
      const y = TTOP + Math.pow(Math.random(), 0.8) * (TBASE - TTOP), hw = treeHalf(y) * (i % 5 ? 1 : rnd(1, 1.14)), ox = (Math.random() * 2 - 1) * hw * Math.sqrt(Math.random()), side = ox / Math.max(1, hw);
      const edge = Math.abs(side), depth = Math.random();
      const light = 0.5 + 0.45 * depth + 0.2 * (-side) - 0.3 * (1 - edge) * (1 - depth);
      x.strokeStyle = `rgb(${Math.round(18 + 30 * light)},${Math.round(52 + 78 * light)},${Math.round(30 + 34 * light)})`; x.lineWidth = rnd(1.2, 2.2);
      const a = Math.PI / 2 - Math.sign(ox || 1) * rnd(0.6, 1.25), l = rnd(4, 9);
      x.beginPath(); x.moveTo(TX + ox, y); x.lineTo(TX + ox + Math.cos(a) * l * 0.9, y + Math.sin(a) * l * 0.55); x.stroke();
    }
    st.tinsel = [];
    for (let j = 0; j < 6; j++) {
      const y0 = TTOP + 70 + j * (TBASE - TTOP - 90) / 6, hw0 = treeHalf(y0), dir = j % 2 ? 1 : -1;
      for (let i = 0; i <= 90; i++) {
        const f = i / 90, xx = TX - hw0 * 0.95 + f * hw0 * 1.9, yy = y0 + Math.sin(f * Math.PI) * 24 + dir * f * 24;
        if (Math.abs(xx - TX) > treeHalf(yy) * 0.97) continue;
        for (let k = 0; k < 3; k++) { const b = rnd(0.35, 1); x.fillStyle = `rgba(${Math.round(200 * b + 40)},${Math.round(205 * b + 40)},${Math.round(215 * b + 40)},0.9)`; x.fillRect(xx + rnd(-2, 2), yy + rnd(-2, 2), rnd(1, 2.2), rnd(1, 2.2)); }
        if (Math.random() < 0.3) st.tinsel.push([xx, yy, rnd(0, 7)]);
      }
    }
    const ORN = [[178, 24, 34], [205, 160, 50], [205, 210, 220], [40, 80, 170], [120, 40, 140], [30, 120, 70]];
    st.ornaments = [];
    for (let i = 0; i < 44; i++) {
      const y = rnd(TTOP + 60, TBASE - 30), hw = treeHalf(y), xx = TX + (Math.random() * 2 - 1) * hw * 0.82, r = rnd(6, 10) * (0.7 + 0.4 * ((y - TTOP) / (TBASE - TTOP))), c = ORN[i % ORN.length];
      x.save(); x.filter = `blur(${Math.max(0.5, 2 * s)}px)`; x.fillStyle = "rgba(0,0,0,0.45)"; x.beginPath(); x.arc(xx + 2, y + 3, r, 0, Math.PI * 2); x.fill(); x.restore();
      const g = x.createRadialGradient(xx - r * 0.35, y - r * 0.4, r * 0.05, xx, y, r);
      g.addColorStop(0, `rgb(${c.map((v) => Math.min(255, v + 140)).join()})`); g.addColorStop(0.25, `rgb(${c.join()})`); g.addColorStop(0.85, `rgb(${c.map((v) => Math.round(v * 0.35)).join()})`); g.addColorStop(1, `rgb(${c.map((v) => Math.round(v * 0.6)).join()})`);
      x.fillStyle = g; x.beginPath(); x.arc(xx, y, r, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#b9a46a"; x.fillRect(xx - r * 0.25, y - r - 2.5, r * 0.5, 3);
      st.ornaments.push([xx - r * 0.38, y - r * 0.42, r, rnd(0, 7)]);
    }
    st.lights = [];
    for (let j = 0; j < 8; j++) {
      const y0 = TTOP + 40 + j * (TBASE - TTOP - 70) / 8, hw0 = treeHalf(y0 + 30);
      for (let i = 0; i <= 14 + j * 2; i++) {
        const f = i / (14 + j * 2), xx = TX - hw0 * 0.9 + f * hw0 * 1.8, yy = y0 + Math.sin(f * Math.PI) * 28 + f * 20 + rnd(-3, 3);
        if (Math.abs(xx - TX) > treeHalf(yy) * 0.95) continue;
        st.lights.push({ x: xx, y: yy, c: LIGHT_COLS[Math.floor(Math.random() * LIGHT_COLS.length)], p: rnd(0, 7), w: rnd(0.4, 1.3) });
      }
    }
  }

  // ------------------------------------------------------------------ the light
  function lightMap(x) {
    x.fillStyle = "rgb(52,50,68)"; x.fillRect(-5000, -3000, 10000, 6000); // the room's own dim, cool light
    x.globalCompositeOperation = "lighter";
    const pool = (cx, cy, r, rgb, a, sy = 1) => { x.save(); x.translate(cx, cy); x.scale(1, sy); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.35, `rgba(${rgb},${a * 0.45})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(-r, -r, 2 * r, 2 * r); x.restore(); };
    pool(-600, 560, 1250, "255,150,70", 0.95); // the fire
    pool(-600, 700, 600, "255,140,60", 0.55, 0.35); // its glow on the floor before it
    pool(TX, 430, 620, "255,205,150", 0.5); // the tree's lights
    pool(600, 330, 420, "120,140,200", 0.32); // moonlight round the window
    { const a = proj(1.25, 0, 4.95), b = proj(2.45, 0, 4.95), c = proj(2.7, 0, 3.9), d = proj(1.3, 0, 3.9); // and on the floor below it
      x.save(); x.filter = "blur(18px)"; x.fillStyle = "rgba(110,130,190,0.32)"; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(c[0], c[1]); x.lineTo(d[0], d[1]); x.closePath(); x.fill(); x.restore(); }
    for (const [cx, cy] of [[-810, 290], [-390, 290], [600, PANE.y1 - 36]]) pool(cx, cy, 150, "255,190,110", 0.3);
    x.globalCompositeOperation = "source-over";
  }

  // ------------------------------------------------------------------ the big present (every frame: lit by hand as the light map would)
  function bigPresent(x, st) { drawBox(x, { ...BIGBOX, light: st.bigLight }); }

  // ------------------------------------------------------------------ what moves
  function flame(x, fx, fy, h, w, t, sd) {
    const sway = Math.sin(t * 3.1 + sd) * w * 0.5 + Math.sin(t * 7.3 + sd * 2) * w * 0.25;
    x.beginPath(); x.moveTo(fx - w, fy); x.bezierCurveTo(fx - w * 1.2, fy - h * 0.35, fx + sway - w * 0.4, fy - h * 0.7, fx + sway, fy - h); x.bezierCurveTo(fx + sway + w * 0.4, fy - h * 0.7, fx + w * 1.2, fy - h * 0.35, fx + w, fy); x.closePath(); x.fill();
  }
  // the fire, drawn small on its own and laid in softly (blurred, glowing)
  const fireC = mk(240, 240), fx2 = fireC.getContext("2d");
  function drawFire(x, st, t, dt, s) {
    const c = fx2, ox = -720, oy = 420; // (fireC's corner in room units: 1 px each)
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 240, 240); c.setTransform(1, 0, 0, 1, -ox, -oy);
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 12; i++) {
      const fx = FIRE.x - 66 + i * 12, h = (55 + 30 * Math.sin(i * 2.3)) * (0.65 + 0.35 * Math.sin(t * (2.6 + i * 0.37) + i * 1.9) + 0.15 * Math.sin(t * 9 + i));
      const g = c.createLinearGradient(0, FIRE.y - 20, 0, FIRE.y - 20 - h); g.addColorStop(0, "rgba(255,190,80,0.55)"); g.addColorStop(0.45, "rgba(255,100,20,0.35)"); g.addColorStop(1, "rgba(180,30,0,0)");
      c.fillStyle = g; flame(c, fx, FIRE.y - 14, h, 15, t, i * 1.7);
    }
    for (let i = 0; i < 5; i++) { const g = c.createLinearGradient(0, FIRE.y - 16, 0, FIRE.y - 70); g.addColorStop(0, "rgba(255,250,215,0.85)"); g.addColorStop(1, "rgba(255,200,120,0)"); c.fillStyle = g; flame(c, FIRE.x - 36 + i * 18, FIRE.y - 16, 42 + 14 * Math.sin(t * 4 + i * 2), 8, t * 1.3, i * 3.1); }
    c.globalAlpha = 0.6 + 0.3 * Math.sin(t * 3.7); c.drawImage(glow([255, 110, 20]), FIRE.x - 75, FIRE.y - 34, 150, 40); c.globalAlpha = 1;
    for (const sp of st.sparks) { sp.y -= sp.v * dt; sp.x += Math.sin(t * 3 + sp.p) * 10 * dt; sp.l -= dt; const a = Math.max(0, sp.l / sp.L); c.fillStyle = `rgba(255,${Math.round(150 + 80 * a)},60,${a})`; c.fillRect(sp.x, sp.y, 2, 2); }
    st.sparks = st.sparks.filter((sp) => sp.l > 0);
    if (Math.random() < dt * 4) { const L = rnd(0.8, 1.8); st.sparks.push({ x: FIRE.x + rnd(-40, 40), y: FIRE.y - 30, v: rnd(30, 70), p: rnd(0, 7), l: L, L }); }
    c.globalCompositeOperation = "source-over";
    x.save(); x.beginPath(); x.moveTo(-688, WALL); x.lineTo(-688, 520); x.arc(-600, 520, 88, Math.PI, 0); x.lineTo(-512, WALL); x.closePath(); x.clip();
    x.globalCompositeOperation = "lighter";
    x.drawImage(glow([255, 120, 30]), FIRE.x - 160, FIRE.y - 200, 320, 260);
    x.filter = `blur(${Math.max(1, 4.5 * s)}px)`; x.drawImage(fireC, ox, oy); x.filter = `blur(${Math.max(0.5, 1.5 * s)}px)`; x.globalAlpha = 0.65; x.drawImage(fireC, ox, oy); x.filter = "none"; x.globalAlpha = 1;
    x.restore();
  }
  function drawLive(x, st, t, dt, opt) {
    const s = st.s, fl = 0.75 + 0.15 * Math.sin(t * 5.3) + 0.1 * Math.sin(t * 11.7 + 1) + 0.06 * Math.sin(t * 23.1);
    drawFire(x, st, t, dt, s);
    x.globalCompositeOperation = "lighter";
    x.globalAlpha = 0.1 * fl; x.drawImage(glow([255, 140, 50]), FIRE.x - 760, FIRE.y - 560, 1520, 1000); // (the firelight on the room, flickering)
    for (const [cx, cy, sd] of [[-810, 290, 0], [-390, 290, 2], [600, PANE.y1 - 36, 4]]) {
      const h = 13 + 2 * Math.sin(t * 6 + sd) + Math.sin(t * 13 + sd * 2);
      x.globalAlpha = 0.45 + 0.1 * Math.sin(t * 7 + sd); x.drawImage(glow([255, 180, 80]), cx - 46, cy - 58, 92, 92);
      x.globalAlpha = 1; const g = x.createLinearGradient(0, cy, 0, cy - h); g.addColorStop(0, "rgba(255,240,190,1)"); g.addColorStop(1, "rgba(255,150,40,0)"); x.fillStyle = g; flame(x, cx, cy, h, 3.2, t, sd);
    }
    for (let i = 0; i < 15; i++) { const f = (i + 0.5) / 15, gx = -845 + f * 490, gy = 396 + Math.sin(f * Math.PI * 3) ** 2 * 18; x.globalAlpha = 0.55 + 0.35 * Math.sin(t * 1.3 + i * 2.1); x.drawImage(glow([255, 214, 140]), gx - 12, gy - 12, 24, 24); }
    for (const L of st.lights) { // each bulb, a bloom round it
      const a = 0.55 + 0.45 * Math.sin(t * L.w + L.p) ** 2;
      x.globalAlpha = a * 0.5; x.drawImage(glow(L.c), L.x - 22, L.y - 22, 44, 44);
      x.globalAlpha = a * 0.9; x.drawImage(glow(L.c), L.x - 9, L.y - 9, 18, 18);
      x.globalAlpha = Math.min(1, a + 0.3); x.drawImage(glow(L.c.map((v) => Math.min(255, v + 100))), L.x - 3, L.y - 3, 6, 6);
    }
    for (const o of st.ornaments) { x.globalAlpha = 0.3 + 0.3 * Math.sin(t * 0.9 + o[3]); x.drawImage(glow([255, 245, 225]), o[0] - o[2] * 0.35, o[1] - o[2] * 0.35, o[2] * 0.7, o[2] * 0.7); }
    for (const sp of st.tinsel) { const a = Math.max(0, Math.sin(t * 2.2 + sp[2] * 3)) ** 12; if (a > 0.05) { x.globalAlpha = a; x.drawImage(glow([240, 245, 255]), sp[0] - 5, sp[1] - 5, 10, 10); } }
    x.globalAlpha = 0.7 + 0.15 * Math.sin(t * 1.1) + 0.1 * Math.sin(t * 2.9); x.drawImage(glow([255, 225, 140]), TX - 55, TTOP - 60, 110, 110);
    x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    { const g = x.createLinearGradient(TX - 18, TTOP - 30, TX + 18, TTOP + 14); g.addColorStop(0, "#fff0b0"); g.addColorStop(1, "#b8862a"); x.fillStyle = g; }
    x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 8 : 20; x.lineTo(TX + Math.cos(a) * r, TTOP - 6 + Math.sin(a) * r); } x.closePath(); x.fill();
    x.save(); x.beginPath(); x.rect(PANE.x0, PANE.y0, PANE.x1 - PANE.x0, PANE.y1 - PANE.y0); x.clip();
    x.globalCompositeOperation = "lighter"; for (const [cx, cy] of st.cottage) { x.globalAlpha = 0.35; x.drawImage(glow([255, 190, 90]), cx - 14, cy - 14, 28, 28); }
    x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    for (const f of st.snow) {
      f.y += f.v * dt; f.x += (Math.sin(t * f.w + f.p) * 8 + 4) * dt;
      if (f.y > PANE.y1 + 4) { f.y = PANE.y0 - 4; f.x = rnd(PANE.x0 - 20, PANE.x1); }
      x.fillStyle = `rgba(240,245,255,${f.a})`; x.beginPath(); x.arc(f.x, f.y, f.r, 0, Math.PI * 2); x.fill();
    }
    x.restore();
    if (!opt.bg) bigPresent(x, st);
  }

  // ------------------------------------------------------------------ the room, at a window's size (device pixels)
  // faceMin: the least the present's side may be tall, in pixels (the camera closer in where it would be less); bg: made as
  // a background for the other looks (224x288) instead
  function room(W, H, opt = {}) {
    const st = { sparks: [], snow: [] };
    for (let i = 0; i < 150; i++) st.snow.push({ x: rnd(PANE.x0 - 20, PANE.x1), y: rnd(PANE.y0, PANE.y1), v: rnd(14, 34), r: rnd(0.9, 2.3), w: rnd(0.5, 1.4), p: rnd(0, 7), a: rnd(0.55, 0.95) });
    const bigF = box(BIGBOX), q = bigF.front.q.map((v) => v.p), faceH = Math.max(q[3][1] - q[0][1], q[2][1] - q[1][1]);
    const fcx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, fcy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
    let s, ox, oy;
    if (opt.bg) { s = H / 900; ox = W / 2 - s * 40; oy = H / 2 - s * 520; } else {
      const base = H / 1000, z = Math.max(1, (opt.faceMin || 0) / (faceH * base)), xc0 = W / H < 1.2 ? 0 : 0, xc = fcx + (xc0 - fcx) / z, yc = fcy + (500 - fcy) / z;
      s = base * z; ox = W / 2 - s * xc; oy = H / 2 - s * yc;
    }
    st.s = s;
    // bake: the room in its colours, then the light multiplied over it, then what makes its own light (the view outside), a vignette
    const bake = mk(W, H), bx = bake.getContext("2d");
    bx.setTransform(s, 0, 0, s, ox, oy); drawRoom(bx, st);
    const lm = mk(W, H), lx = lm.getContext("2d"); lx.setTransform(s, 0, 0, s, ox, oy); lightMap(lx);
    bx.setTransform(1, 0, 0, 1, 0, 0); bx.globalCompositeOperation = "multiply"; bx.drawImage(lm, 0, 0); bx.globalCompositeOperation = "source-over";
    { const c = lx.getImageData(Math.max(0, Math.min(W - 1, Math.round(ox + s * fcx))), Math.max(0, Math.min(H - 1, Math.round(oy + s * fcy))), 1, 1).data; st.bigLight = (c[0] * 0.5 + c[1] * 0.35 + c[2] * 0.15) / 255; } // (how much light falls where the big present is)
    bx.setTransform(s, 0, 0, s, ox, oy); drawOutside(bx, st);
    bx.setTransform(1, 0, 0, 1, 0, 0);
    { const g = bx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.hypot(W, H) * 0.6); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.6)"); bx.fillStyle = g; bx.fillRect(0, 0, W, H); }
    const grainP = (() => { const c = mk(256, 256), x = c.getContext("2d"), img = x.createImageData(256, 256); for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; } x.putImageData(img, 0, 0); return c; })();
    const quadAt = () => box(BIGBOX).front.q.map((v) => [ox + s * v.p[0], oy + s * v.p[1]]);
    return {
      W, H, quad: quadAt(),
      paint(x, t, dt) {
        x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(bake, 0, 0);
        x.setTransform(s, 0, 0, s, ox, oy); drawLive(x, st, t, dt, opt);
        x.setTransform(1, 0, 0, 1, 0, 0);
        if (!opt.bg) { const p = x.createPattern(grainP, "repeat"); p.setTransform(new DOMMatrix().translate(Math.floor(Math.random() * 256), Math.floor(Math.random() * 256))); x.globalCompositeOperation = "overlay"; x.globalAlpha = 0.07; x.fillStyle = p; x.fillRect(0, 0, W, H); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; }
      },
    };
  }

  // the other looks: the room as a background behind the maze (dark like the others), on the living backgrounds' terms
  function background(w, h) {
    const W = Math.round(w || 224), H = Math.round(h || 288), c = mk(W, H), x = c.getContext("2d"), R = room(W, H, { bg: true });
    let last = null;
    return { canvas: c, paint(t) {
      const dt = last === null ? 0 : Math.min(0.1, Math.max(0, t - last)); last = t;
      R.paint(x, t, dt); x.fillStyle = "rgba(0,0,0,0.5)"; x.fillRect(0, 0, W, H);
    } };
  }
  // the game's own picture when it's on the present: the box's side, its paper in shadow (dark like the backgrounds, so the
  // maze reads), gold stars, the firelight from the left flickering faintly over it
  function giftwrap() {
    const c = mk(224, 288), x = c.getContext("2d"), paper = mk(224, 288), p = paper.getContext("2d");
    p.fillStyle = "#2c070b"; p.fillRect(0, 0, 224, 288);
    p.fillStyle = "rgba(232,190,90,0.14)";
    for (let j = 0; j < 12; j++) for (let i = 0; i < 9; i++) { p.beginPath(); p.ellipse(i * 26 + 13 + (j % 2) * 13 - 6, j * 25 + 12, 2.6, 2.2, 0, 0, Math.PI * 2); p.fill(); }
    p.beginPath(); p.rect(0, 0, 224, 288); grain(p, 0.25, 0.5, 0.5);
    return { canvas: c, paint(t) {
      x.drawImage(paper, 0, 0);
      const fl = 0.75 + 0.15 * Math.sin(t * 5.3) + 0.1 * Math.sin(t * 11.7 + 1) + 0.06 * Math.sin(t * 23.1);
      const g = x.createLinearGradient(0, 0, 224, 0); g.addColorStop(0, `rgba(255,140,50,${0.1 * fl})`); g.addColorStop(0.7, "rgba(255,140,50,0)");
      x.globalCompositeOperation = "lighter"; x.fillStyle = g; x.fillRect(0, 0, 224, 288); x.globalCompositeOperation = "source-over";
    } };
  }

  root.BoozeChristmas = { room, background, giftwrap };
})(typeof window !== "undefined" ? window : globalThis);
