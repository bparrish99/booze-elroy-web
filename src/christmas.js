/* Booze Elroy - Christmas (web edition, 2026-12-05: the author's idea, "out there" for the holidays). An idyllic living room
   on Christmas night: a fire in the hearth, stockings on the mantel, a big tree with lights, ornaments and tinsel, presents
   under it, a window onto a white Christmas with the snow coming down. In the plain look the game itself is on one side of
   the biggest present under the tree, a small part of the whole window (main.js diorama: the camera pulls back from the
   game when play starts and pushes in again after), so a glance at the screen shows a cosy room, not Pac-Man. In the other
   looks the room is an ordinary background behind the maze, and the game's own picture on the present is its wrapping paper
   (giftwrap). Pictures only: Math.random, never the game's.

   Drawn in room units: the room is 1000 tall (the floor meets the wall at 640), as wide as the window makes it; the present's
   side that the game shows on is FACE, 200 tall (the game's 224:288). What never moves is drawn once (bake), at the size of
   the view pulled right back; what does (the fire, candles, the tree's lights, the snow, the present) is drawn every frame
   under the camera, so it stays sharp when the camera is close. */
(function (root) {
  "use strict";
  const rnd = (a, b) => a + Math.random() * (b - a);
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const FACE = { x: -40, y: 742, w: 200 * 224 / 288, h: 200 };
  const WALL = 640, TX = 120, TTOP = 215, TBASE = 790, TW = 265; // the floor line; the tree: its middle, top, foot, half its width at the foot
  const DEPTH = [54, -36]; // the big present's depth, up and to the right
  const FIRE = { x: -600, y: 662 }; // the fire's foot, in the firebox
  const PANE = { x0: 440, y0: 170, x1: 760, y1: 480 }; // the window's glass
  const LIGHT_COLS = [[255, 70, 50], [70, 220, 90], [80, 140, 255], [255, 185, 50], [255, 236, 200], [225, 90, 230]];

  // a soft glow, made once per colour, drawn scaled (dozens of gradients a frame would cost more)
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

  // ------------------------------------------------------------------ the tree's shape
  // half its width at height y: tiers drooping one over the next, each widest at its lower edge
  const TIERS = 7;
  function treeHalf(y) {
    if (y < TTOP || y > TBASE) return 0;
    const f = (y - TTOP) / (TBASE - TTOP), tier = f * TIERS, ph = tier - Math.floor(tier);
    return TW * Math.pow(f, 0.92) * (0.78 + 0.22 * Math.pow(ph, 1.6)) + 6;
  }

  // ------------------------------------------------------------------ what never moves
  function drawStatic(x, st) {
    // the wall: warm striped paper by the light of the fire, a dado rail, panelled wainscot
    x.fillStyle = "#4c3626"; x.fillRect(-4000, -2000, 8000, WALL + 2000);
    for (let i = -100; i < 100; i++) { x.fillStyle = i % 2 ? "rgba(255,220,150,0.035)" : "rgba(0,0,0,0.05)"; x.fillRect(i * 28, -2000, 14, WALL + 2000); }
    for (let i = -60; i < 60; i++) for (let j = 0; j < 12; j++) { // a faint damask: little diamonds in the stripes
      const cx = i * 56 + 7 + (j % 2) * 28, cy = j * 54 + 20; x.fillStyle = "rgba(255,215,140,0.05)";
      x.beginPath(); x.moveTo(cx, cy - 9); x.lineTo(cx + 5, cy); x.lineTo(cx, cy + 9); x.lineTo(cx - 5, cy); x.closePath(); x.fill();
    }
    x.fillStyle = "#3a2416"; x.fillRect(-4000, 515, 8000, WALL - 515);
    x.fillStyle = "#5a3a22"; x.fillRect(-4000, 508, 8000, 10); x.fillStyle = "rgba(255,220,160,0.15)"; x.fillRect(-4000, 508, 8000, 2);
    for (let i = -40; i < 40; i++) { x.strokeStyle = "rgba(0,0,0,0.35)"; x.lineWidth = 2; x.strokeRect(i * 110 + 12, 532, 86, 92); x.strokeStyle = "rgba(255,210,150,0.06)"; x.strokeRect(i * 110 + 14, 534, 86, 92); }
    x.fillStyle = "#2a190f"; x.fillRect(-4000, WALL - 12, 8000, 12); // skirting
    // the floor: warm boards running toward us, a little sheen
    x.fillStyle = "#4a2c1a"; x.fillRect(-4000, WALL, 8000, 2000);
    const VP = [60, 260];
    for (let i = -60; i <= 60; i++) { const bx = i * 70; x.strokeStyle = "rgba(0,0,0,0.3)"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(VP[0] + (bx - VP[0]) * ((WALL - VP[1]) / (1000 - VP[1])), WALL); x.lineTo(bx, 1000); x.lineTo(bx + (bx - VP[0]) * 2, 1800); x.stroke(); }
    for (let r = 0; r < 14; r++) { const y = WALL + Math.pow(r / 14, 1.7) * 600; x.strokeStyle = "rgba(0,0,0,0.12)"; x.beginPath(); x.moveTo(-4000, y); x.lineTo(4000, y); x.stroke(); }
    { const g = x.createLinearGradient(0, WALL, 0, 1000); g.addColorStop(0, "rgba(0,0,0,0.35)"); g.addColorStop(0.3, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(-4000, WALL, 8000, 400); }
    // a rug before the hearth
    x.save(); x.translate(-560, 800); x.scale(1, 0.24);
    x.fillStyle = "#5e1418"; x.beginPath(); x.arc(0, 0, 280, 0, Math.PI * 2); x.fill();
    x.strokeStyle = "#c9a46a"; x.lineWidth = 14; x.beginPath(); x.arc(0, 0, 250, 0, Math.PI * 2); x.stroke();
    x.strokeStyle = "#2f5a3a"; x.lineWidth = 8; x.beginPath(); x.arc(0, 0, 225, 0, Math.PI * 2); x.stroke();
    x.strokeStyle = "#c9a46a"; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 120, 0, Math.PI * 2); x.stroke();
    x.restore();
    drawFireplace(x);
    drawWindow(x, st);
    drawTree(x, st);
    // the small presents round the big one
    gift(x, 214, 838, 92, 84, [30, 22], "#1f5a32", "#c8202a", "#e8d9a0");
    gift(x, -178, 862, 78, 72, [24, -16], "#1d3f86", "#d8d8e0", "#ffffff");
    gift(x, 336, 800, 74, 64, [22, -15], "#c79a2a", "#7a1020", "#fff1c0");
    gift(x, -232, 808, 46, 72, [18, -12], "#5a2a7a", "#e2c25a", "#fff1c0");
    gift(x, 300, 896, 66, 52, [20, -13], "#e7e2d6", "#2a7a3e", "#c8202a");
    // a corner of darkness round the edges of the view
    { const v = st.view, cx = (v.x0 + v.x1) / 2, cy = (v.y0 + v.y1) / 2, rr = Math.hypot(v.x1 - v.x0, v.y1 - v.y0) / 2;
      const g = x.createRadialGradient(cx, cy, rr * 0.45, cx, cy, rr * 1.05); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.55)");
      x.fillStyle = g; x.fillRect(v.x0 - 10, v.y0 - 10, v.x1 - v.x0 + 20, v.y1 - v.y0 + 20); }
  }

  // a wrapped box seen a little from above and from the left: front, top, right side, a ribbon each way and a little bow
  function gift(x, fx, fy, w, h, d, paper, ribbon, dots) {
    const [dx, dy] = [d[0], -Math.abs(d[1])];
    x.fillStyle = "rgba(0,0,0,0.35)"; x.beginPath(); x.moveTo(fx - 4, fy + h); x.lineTo(fx + w + dx + 10, fy + h + dy * 0.2); x.lineTo(fx + w + dx + 4, fy + h + 8); x.lineTo(fx - 8, fy + h + 8); x.fill();
    x.fillStyle = paper; x.fillRect(fx, fy, w, h);
    x.fillStyle = "rgba(255,255,255,0.12)"; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx + w, fy); x.lineTo(fx + w + dx, fy + dy); x.lineTo(fx + dx, fy + dy); x.closePath();
    x.fillStyle = paper; x.fill(); x.fillStyle = "rgba(255,240,210,0.18)"; x.fill();
    x.beginPath(); x.moveTo(fx + w, fy); x.lineTo(fx + w + dx, fy + dy); x.lineTo(fx + w + dx, fy + h + dy); x.lineTo(fx + w, fy + h); x.closePath();
    x.fillStyle = paper; x.fill(); x.fillStyle = "rgba(0,0,0,0.38)"; x.fill();
    x.fillStyle = dots; x.globalAlpha = 0.35; // a scatter of little dots on the front
    for (let i = 0; i < (w * h) / 260; i++) { x.beginPath(); x.arc(fx + 4 + Math.random() * (w - 8), fy + 4 + Math.random() * (h - 8), 1.6, 0, Math.PI * 2); x.fill(); }
    x.globalAlpha = 1;
    const rw = Math.max(5, w * 0.11);
    x.fillStyle = ribbon; x.fillRect(fx + w / 2 - rw / 2, fy, rw, h); // down the front
    x.beginPath(); x.moveTo(fx + w / 2 - rw / 2, fy); x.lineTo(fx + w / 2 + rw / 2, fy); x.lineTo(fx + w / 2 + rw / 2 + dx, fy + dy); x.lineTo(fx + w / 2 - rw / 2 + dx, fy + dy); x.fill(); // over the top
    x.beginPath(); x.moveTo(fx + w, fy + h / 2 - rw / 2 + 0); x.lineTo(fx + w + dx, fy + h / 2 - rw / 2 + dy); x.lineTo(fx + w + dx, fy + h / 2 + rw / 2 + dy); x.lineTo(fx + w, fy + h / 2 + rw / 2); x.fill(); // round the side
    const bx = fx + w / 2 + dx / 2, by = fy + dy / 2;
    x.fillStyle = ribbon;
    for (const s of [-1, 1]) { x.beginPath(); x.ellipse(bx + s * rw * 1.1, by - rw * 0.5, rw * 1.2, rw * 0.7, s * -0.5, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = "rgba(0,0,0,0.25)"; x.beginPath(); x.arc(bx, by - rw * 0.4, rw * 0.45, 0, Math.PI * 2); x.fill();
  }

  function drawFireplace(x) {
    // the hearth stone out on the floor, the stone surround, the dark firebox, logs
    x.fillStyle = "#6b625a"; x.beginPath(); x.moveTo(-850, WALL - 4); x.lineTo(-350, WALL - 4); x.lineTo(-320, 704); x.lineTo(-880, 704); x.closePath(); x.fill();
    x.fillStyle = "rgba(255,240,220,0.08)"; x.fillRect(-880, 700, 560, 4);
    x.fillStyle = "#857a6c"; x.fillRect(-820, 380, 440, WALL - 380);
    x.save(); x.beginPath(); x.rect(-820, 380, 440, WALL - 380); x.clip(); // (the stones inside the surround)
    for (let r = 0; r < 12; r++) for (let c = 0; c < 9; c++) { // stones, staggered
      const sx = -820 + c * 50 + (r % 2) * 25, sy = 380 + r * 23;
      x.fillStyle = `rgba(${Math.random() < 0.5 ? "0,0,0" : "255,240,210"},${rnd(0.03, 0.12)})`; x.fillRect(sx + 2, sy + 2, 46, 19);
      x.strokeStyle = "rgba(0,0,0,0.25)"; x.lineWidth = 1.5; x.strokeRect(sx + 1, sy + 1, 48, 21);
    }
    x.restore();
    x.fillStyle = "#0d0705"; x.beginPath(); x.moveTo(-690, WALL); x.lineTo(-690, 520); x.arc(-600, 520, 90, Math.PI, 0); x.lineTo(-510, WALL); x.closePath(); x.fill();
    { const g = x.createLinearGradient(0, 430, 0, WALL); g.addColorStop(0, "rgba(0,0,0,0.6)"); g.addColorStop(1, "rgba(60,20,5,0.2)"); x.fillStyle = g; x.fill(); }
    x.strokeStyle = "#5c544c"; x.lineWidth = 8; x.beginPath(); x.moveTo(-694, WALL); x.lineTo(-694, 520); x.arc(-600, 520, 94, Math.PI, 0); x.lineTo(-506, WALL); x.stroke();
    x.fillStyle = "#2a160c"; x.lineWidth = 1; // logs
    for (const [lx, ly, lw, a] of [[-668, 648, 120, -0.06], [-632, 641, 104, 0.08], [-650, 633, 92, -0.02]]) {
      x.save(); x.translate(lx + lw / 2, ly); x.rotate(a); x.fillStyle = "#2b170c"; x.fillRect(-lw / 2, -9, lw, 18);
      x.fillStyle = "#4a2c18"; x.beginPath(); x.ellipse(lw / 2, 0, 5, 9, 0, 0, Math.PI * 2); x.fill(); x.restore();
    }
    // the mantel: a dark wood shelf, a garland along it, stockings hung, candles, a wreath above
    x.fillStyle = "#2c180d"; x.fillRect(-850, 356, 500, 30); x.fillStyle = "#3e2414"; x.fillRect(-845, 352, 490, 8);
    x.fillStyle = "rgba(255,220,170,0.12)"; x.fillRect(-845, 352, 490, 2);
    for (let i = 0; i <= 40; i++) { // garland: a rope of dark green tufts sagging between three hooks
      const f = i / 40, gx = -845 + f * 490, sag = Math.sin(f * Math.PI * 3) ** 2 * 18, gy = 392 + sag;
      for (let k = 0; k < 7; k++) { x.strokeStyle = Math.random() < 0.5 ? "#18402a" : "#25583a"; x.lineWidth = 3; x.beginPath(); const a = rnd(0, Math.PI * 2), l = rnd(6, 13); x.moveTo(gx, gy); x.lineTo(gx + Math.cos(a) * l, gy + Math.sin(a) * l); x.stroke(); }
    }
    for (const [sx, col, cuff] of [[-790, "#a5161e", "#efe9dd"], [-712, "#1e5a33", "#efe9dd"], [-488, "#efe9dd", "#a5161e"], [-410, "#a5161e", "#efe9dd"]]) {
      x.fillStyle = col; x.beginPath(); x.moveTo(sx - 16, 400); x.lineTo(sx + 16, 400); x.lineTo(sx + 16, 478); x.quadraticCurveTo(sx + 16, 498, sx + 38, 500); x.quadraticCurveTo(sx + 52, 504, sx + 46, 518);
      x.quadraticCurveTo(sx + 30, 528, sx - 2, 520); x.quadraticCurveTo(sx - 16, 512, sx - 16, 490); x.closePath(); x.fill();
      x.fillStyle = "rgba(0,0,0,0.25)"; x.fillRect(sx + 6, 404, 10, 96);
      x.fillStyle = cuff; x.fillRect(sx - 19, 392, 38, 18); x.fillStyle = "rgba(0,0,0,0.15)"; x.fillRect(sx - 19, 406, 38, 4);
    }
    for (const cx of [-810, -390]) { x.fillStyle = "#c7a24a"; x.fillRect(cx - 9, 344, 18, 8); x.fillStyle = "#efe6cf"; x.fillRect(cx - 6, 290, 12, 54); x.fillStyle = "rgba(0,0,0,0.2)"; x.fillRect(cx + 1, 290, 5, 54); }
    x.save(); x.translate(-600, 235); // the wreath
    for (let i = 0; i < 300; i++) { const a = rnd(0, Math.PI * 2), r = rnd(46, 72); x.strokeStyle = Math.random() < 0.5 ? "#17402a" : "#2a603e"; x.lineWidth = 3.5; x.beginPath(); x.moveTo(Math.cos(a) * r, Math.sin(a) * r); x.lineTo(Math.cos(a + 0.18) * (r + rnd(-6, 6)), Math.sin(a + 0.18) * (r + rnd(-6, 6))); x.stroke(); }
    for (let i = 0; i < 14; i++) { const a = rnd(0, Math.PI * 2), r = rnd(50, 66); x.fillStyle = "#b3141c"; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, 4, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = "#b3141c"; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 16, 62, 18, 10, s * 0.4, 0, Math.PI * 2); x.fill(); x.beginPath(); x.moveTo(s * 4, 66); x.lineTo(s * 22, 104); x.lineTo(s * 10, 106); x.closePath(); x.fill(); }
    x.restore();
  }

  function drawWindow(x, st) {
    const p = PANE;
    // outside: a deep blue night over snow, hills, snowy pines, a cottage far off with its windows lit, the moon behind cloud
    x.save(); x.beginPath(); x.rect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0); x.clip();
    { const g = x.createLinearGradient(0, p.y0, 0, p.y1); g.addColorStop(0, "#0b1530"); g.addColorStop(0.6, "#25365e"); g.addColorStop(1, "#4a5b82"); x.fillStyle = g; x.fillRect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0); }
    { const g = x.createRadialGradient(705, 215, 0, 705, 215, 120); g.addColorStop(0, "rgba(235,240,255,0.95)"); g.addColorStop(0.12, "rgba(225,232,255,0.8)"); g.addColorStop(0.16, "rgba(190,205,240,0.25)"); g.addColorStop(1, "rgba(150,170,220,0)"); x.fillStyle = g; x.fillRect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0); }
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${rnd(0.2, 0.7)})`; x.fillRect(rnd(p.x0, p.x1), rnd(p.y0, p.y0 + 140), 1.5, 1.5); }
    const hill = (y0, amp, col, seed) => { x.fillStyle = col; x.beginPath(); x.moveTo(p.x0, p.y1); for (let hx = p.x0; hx <= p.x1; hx += 8) x.lineTo(hx, y0 + Math.sin(hx * 0.013 + seed) * amp + Math.sin(hx * 0.031 + seed * 2) * amp * 0.4); x.lineTo(p.x1, p.y1); x.fill(); };
    hill(395, 14, "#8796b8", 1); // far hills, blue in the moonlight
    const pine = (px, py, h, col) => {
      x.fillStyle = col; for (let k = 0; k < 4; k++) { const ty = py - h + k * h * 0.24, w = h * (0.16 + k * 0.08); x.beginPath(); x.moveTo(px, ty - h * 0.08); x.lineTo(px + w, ty + h * 0.2); x.lineTo(px - w, ty + h * 0.2); x.closePath(); x.fill(); }
      x.fillStyle = "rgba(240,245,255,0.85)"; for (let k = 0; k < 4; k++) { const ty = py - h + k * h * 0.24, w = h * (0.16 + k * 0.08); x.beginPath(); x.moveTo(px, ty - h * 0.08); x.lineTo(px + w * 0.7, ty + h * 0.12); x.lineTo(px - w * 0.5, ty + h * 0.1); x.closePath(); x.fill(); }
    };
    for (let i = 0; i < 9; i++) pine(p.x0 + 20 + i * 38 + rnd(-8, 8), 410 + rnd(-6, 4), rnd(30, 46), "#1f3044");
    // the cottage: snow on its roof, two warm windows, smoke
    x.fillStyle = "#2a2430"; x.fillRect(500, 398, 54, 34); x.fillStyle = "#e8eefc"; x.beginPath(); x.moveTo(492, 400); x.lineTo(527, 372); x.lineTo(562, 400); x.closePath(); x.fill();
    x.fillStyle = "#ffcf6a"; x.fillRect(508, 408, 10, 10); x.fillRect(536, 408, 10, 10);
    st.cottage = [[513, 413], [541, 413]];
    hill(440, 10, "#c6d0e6", 4); // the near snow
    hill(462, 8, "#e6ecf8", 7);
    for (let i = 0; i < 5; i++) pine(p.x0 + 30 + i * 70 + rnd(-10, 10), 478, rnd(55, 75), "#18283a");
    x.restore();
    // the frame: cream-painted wood, the bars, a deep sill; frost in the corners of the panes; curtains tied back
    x.fillStyle = "#d8ccb0"; x.fillRect(p.x0 - 22, p.y0 - 22, p.x1 - p.x0 + 44, 22); x.fillRect(p.x0 - 22, p.y1, p.x1 - p.x0 + 44, 16);
    x.fillRect(p.x0 - 22, p.y0, 22, p.y1 - p.y0); x.fillRect(p.x1, p.y0, 22, p.y1 - p.y0);
    x.fillRect((p.x0 + p.x1) / 2 - 6, p.y0, 12, p.y1 - p.y0); x.fillRect(p.x0, (p.y0 + p.y1) / 2 - 5, p.x1 - p.x0, 10);
    x.fillStyle = "rgba(0,0,0,0.35)"; x.fillRect(p.x0 - 22, p.y0 - 22, p.x1 - p.x0 + 44, 3);
    x.fillStyle = "#e6dcc2"; x.fillRect(p.x0 - 40, p.y1 + 16, p.x1 - p.x0 + 80, 14); x.fillStyle = "rgba(0,0,0,0.35)"; x.fillRect(p.x0 - 40, p.y1 + 30, p.x1 - p.x0 + 80, 6);
    for (const [cx, cy, sx, sy] of [[p.x0, p.y0, 1, 1], [p.x1, p.y0, -1, 1], [p.x0, p.y1, 1, -1], [p.x1, p.y1, -1, -1], [(p.x0 + p.x1) / 2 + 6, p.y0, 1, 1], [(p.x0 + p.x1) / 2 - 6, p.y1, -1, -1]]) {
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, 46); g.addColorStop(0, "rgba(235,242,255,0.55)"); g.addColorStop(1, "rgba(235,242,255,0)");
      x.fillStyle = g; x.fillRect(cx - (sx < 0 ? 46 : 0), cy - (sy < 0 ? 46 : 0), 46, 46);
    }
    x.fillStyle = "#2b2014"; x.fillRect(p.x0 - 90, 112, p.x1 - p.x0 + 180, 7); // the rod
    for (const s of [-1, 1]) { // velvet curtains, gathered in folds, tied back
      const ex = s < 0 ? p.x0 - 18 : p.x1 + 18, out = s < 0 ? p.x0 - 92 : p.x1 + 92;
      x.fillStyle = "#6e1218"; x.beginPath(); x.moveTo(out, 116); x.lineTo(ex + s * -30, 116); x.quadraticCurveTo(ex + s * 14, 330, out + s * -26, 410); x.quadraticCurveTo(ex - s * 4, 470, ex + s * 12, WALL - 10); x.lineTo(out, WALL - 10); x.closePath(); x.fill();
      for (let k = 0; k < 6; k++) { const fx = out + (ex - out) * (k / 6) * 0.8; x.strokeStyle = k % 2 ? "rgba(0,0,0,0.3)" : "rgba(255,180,160,0.08)"; x.lineWidth = 5; x.beginPath(); x.moveTo(fx, 118); x.quadraticCurveTo(fx + s * 8, 300, out + s * -20 + (fx - out) * 0.3, 408); x.lineTo(fx + (ex - fx) * 0.4, WALL - 12); x.stroke(); }
      x.fillStyle = "#c9a046"; x.fillRect(out + s * -30 - 10, 400, 30, 9); // the tie
    }
    // a candle on the sill
    x.fillStyle = "#c7a24a"; x.fillRect(592, p.y1 + 8, 16, 8); x.fillStyle = "#efe6cf"; x.fillRect(595, p.y1 - 36, 10, 44);
  }

  function drawTree(x, st) {
    // the skirt, the trunk, the boughs needle by needle (lit warmer from the fire's side), tinsel, ornaments
    x.save(); x.translate(TX, TBASE + 14); x.scale(1, 0.22);
    x.fillStyle = "#7a1420"; x.beginPath(); x.arc(0, 0, 300, 0, Math.PI * 2); x.fill(); x.strokeStyle = "#ece6da"; x.lineWidth = 26; x.stroke();
    x.restore();
    x.fillStyle = "#2b1a10"; x.fillRect(TX - 16, TBASE - 30, 32, 44);
    // its body first, dark and deep, so the needles sit on something (strokes alone read as scattered sticks)
    x.beginPath(); x.moveTo(TX, TTOP);
    for (let y = TTOP; y <= TBASE; y += 3) x.lineTo(TX + treeHalf(y) * 0.96, y);
    for (let y = TBASE; y >= TTOP; y -= 3) x.lineTo(TX - treeHalf(y) * 0.96, y);
    x.closePath();
    { const g = x.createLinearGradient(TX - TW, 0, TX + TW, 0); g.addColorStop(0, "#1d4a2c"); g.addColorStop(0.5, "#123722"); g.addColorStop(1, "#0b2616"); x.fillStyle = g; x.fill(); }
    x.save(); x.clip(); // (the tiers' shadows inside it only)
    for (let k = 1; k < TIERS; k++) { // the shadow under each tier's drooping edge
      const y = TTOP + (k / TIERS) * (TBASE - TTOP) + 4, hw = treeHalf(y - 6);
      const g = x.createLinearGradient(0, y - 6, 0, y + 14); g.addColorStop(0, "rgba(0,0,0,0.35)"); g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g; x.fillRect(TX - hw, y - 6, hw * 2, 20);
    }
    x.restore();
    const N = 16000;
    for (let i = 0; i < N; i++) {
      const y = TTOP + Math.pow(Math.random(), 0.8) * (TBASE - TTOP), hw = treeHalf(y), ox = (Math.random() * 2 - 1) * hw * Math.sqrt(Math.random()), side = ox / Math.max(1, hw);
      const edge = Math.abs(side), depth = Math.random();
      const light = 0.55 + 0.35 * depth + 0.25 * (-side) * 0.5 - 0.25 * (1 - edge) * (1 - depth); // (the outer tips and the fire's side lighter)
      const gr = Math.round(40 + 60 * light), rr = Math.round(14 + 22 * light), bb = Math.round(22 + 26 * light);
      x.strokeStyle = `rgb(${rr},${gr},${bb})`; x.lineWidth = rnd(1.6, 2.6);
      const a = Math.PI / 2 - Math.sign(ox || 1) * rnd(0.6, 1.25), l = rnd(5, 10);
      x.beginPath(); x.moveTo(TX + ox, y); x.lineTo(TX + ox + Math.cos(a) * l * 0.9, y + Math.sin(a) * l * 0.55); x.stroke();
    }
    // tinsel: silver strands swagged round the tree, glittering
    st.tinsel = [];
    for (let j = 0; j < 6; j++) {
      const y0 = TTOP + 70 + j * (TBASE - TTOP - 90) / 6, hw0 = treeHalf(y0), dir = j % 2 ? 1 : -1;
      for (let i = 0; i <= 70; i++) {
        const f = i / 70, xx = TX - hw0 * 0.95 + f * hw0 * 1.9, sag = Math.sin(f * Math.PI) * 26 + dir * f * 26, yy = y0 + sag;
        if (Math.abs(xx - TX) > treeHalf(yy) * 0.97) continue;
        for (let k = 0; k < 3; k++) { const b = rnd(0.35, 0.9); x.fillStyle = `rgba(${Math.round(200 * b + 40)},${Math.round(205 * b + 40)},${Math.round(215 * b + 40)},0.9)`; x.fillRect(xx + rnd(-2, 2), yy + rnd(-2, 2), rnd(1.2, 2.6), rnd(1.2, 2.6)); }
        if (Math.random() < 0.35) st.tinsel.push([xx, yy, rnd(0, 7)]);
      }
    }
    // ornaments: glass balls, each with a shine and a little cap
    const ORN = [[178, 24, 34], [205, 160, 50], [200, 205, 215], [40, 80, 170], [120, 40, 140], [30, 120, 70]];
    st.ornaments = [];
    for (let i = 0; i < 40; i++) {
      const y = rnd(TTOP + 70, TBASE - 40), hw = treeHalf(y), xx = TX + (Math.random() * 2 - 1) * hw * 0.82, r = rnd(7, 12) * (0.7 + 0.4 * ((y - TTOP) / (TBASE - TTOP))), c = ORN[i % ORN.length];
      const g = x.createRadialGradient(xx - r * 0.35, y - r * 0.4, r * 0.1, xx, y, r);
      g.addColorStop(0, `rgb(${c.map((v) => Math.min(255, v + 110)).join()})`); g.addColorStop(0.35, `rgb(${c.join()})`); g.addColorStop(1, `rgb(${c.map((v) => Math.round(v * 0.3)).join()})`);
      x.fillStyle = g; x.beginPath(); x.arc(xx, y, r, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#b9a46a"; x.fillRect(xx - r * 0.25, y - r - 2.5, r * 0.5, 3);
      st.ornaments.push([xx - r * 0.38, y - r * 0.42, r, rnd(0, 7)]);
    }
    // the lights: strings wound round the tree, each bulb's place and colour (drawn every frame, twinkling)
    st.lights = [];
    for (let j = 0; j < 8; j++) {
      const y0 = TTOP + 40 + j * (TBASE - TTOP - 70) / 8, hw0 = treeHalf(y0 + 30);
      for (let i = 0; i <= 13 + j * 2; i++) {
        const f = i / (13 + j * 2), xx = TX - hw0 * 0.9 + f * hw0 * 1.8, yy = y0 + Math.sin(f * Math.PI) * 30 + f * 22 + rnd(-3, 3);
        if (Math.abs(xx - TX) > treeHalf(yy) * 0.95) continue;
        st.lights.push({ x: xx, y: yy, c: LIGHT_COLS[Math.floor(Math.random() * LIGHT_COLS.length)], p: rnd(0, 7), w: rnd(0.4, 1.3) });
      }
    }
  }

  // ------------------------------------------------------------------ the big present (every frame: it's what the camera is close to)
  function bigPresent(x, t) {
    const f = FACE, b = 3, x0 = f.x - b, y0 = f.y - b, x1 = f.x + f.w + b, y1 = f.y + f.h + b, [dx, dy] = DEPTH;
    // its shadow on the floor, away from the fire
    x.fillStyle = "rgba(0,0,0,0.45)"; x.beginPath(); x.moveTo(x0 - 6, y1); x.lineTo(x1 + dx + 40, y1 + dy * 0.1); x.lineTo(x1 + dx + 30, y1 + 14); x.lineTo(x0 - 12, y1 + 14); x.closePath(); x.fill();
    const face = (pts, base, shade) => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) x.lineTo(p[0], p[1]); x.closePath(); x.fillStyle = base; x.fill(); if (shade) { x.fillStyle = shade; x.fill(); } };
    const top = [[x0, y0], [x1, y0], [x1 + dx, y0 + dy], [x0 + dx, y0 + dy]], side = [[x1, y0], [x1 + dx, y0 + dy], [x1 + dx, y1 + dy], [x1, y1]];
    face([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], "#4a0d14");
    face(top, "#9e1a26", "rgba(255,210,150,0.12)");
    face(side, "#6a1018", "rgba(0,0,0,0.3)");
    // gold stars on the paper, on the top and side (in each face's own slant)
    const starsOn = (o, u, v, nu, nv, al) => {
      x.save(); x.transform(u[0] / nu, u[1] / nu, v[0] / nv, v[1] / nv, o[0], o[1]); x.fillStyle = `rgba(232,190,90,${al})`;
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const cx = i + 0.5 + ((j % 2) * 0.5 - 0.25), cy = j + 0.5; x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 0.11 : 0.26; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.fill(); }
      x.restore();
    };
    starsOn([x0, y0], [dx, dy], [x1 - x0, 0], 3, 9, 0.55);
    starsOn([x1, y0], [dx, dy], [0, y1 - y0], 3, 11, 0.4);
    // the gold ribbon: over the top both ways and down the side; the game's side is left clear
    const rw = 13, mid = (x0 + x1) / 2, rib = "#d9a93a", ribD = "#a37a22";
    face([[mid - rw / 2, y0], [mid + rw / 2, y0], [mid + rw / 2 + dx, y0 + dy], [mid - rw / 2 + dx, y0 + dy]], rib);
    face([[x0 + dx * 0.5 - 0, y0 + dy * 0.5 - rw * 0.35], [x1 + dx * 0.5, y0 + dy * 0.5 - rw * 0.35], [x1 + dx * 0.5, y0 + dy * 0.5 + rw * 0.35], [x0 + dx * 0.5, y0 + dy * 0.5 + rw * 0.35]], rib, "rgba(0,0,0,0.08)");
    face([[x1 + dx * 0.5 - 0, y0 + dy * 0.5 - rw * 0.35], [x1 + dx * 0.5 + 0, y0 + dy * 0.5 + rw * 0.35], [x1 + dx * 0.5, y1 + dy * 0.5 + 0], [x1 + dx * 0.5 - 0, y1 + dy * 0.5]], ribD);
    { const sx = x1 + dx * 0.5; x.fillStyle = ribD; x.beginPath(); x.moveTo(sx - rw * 0.42, y0 + dy * 0.5); x.lineTo(sx + rw * 0.42, y0 + dy * 0.5 - rw * 0.28); x.lineTo(sx + rw * 0.42, y1 + dy * 0.5 - rw * 0.28); x.lineTo(sx - rw * 0.42, y1 + dy * 0.5); x.closePath(); x.fill();
      x.fillStyle = "rgba(255,230,160,0.18)"; x.fillRect(sx - rw * 0.42, y0 + dy * 0.5, 2, y1 - y0); }
    // the bow: two big loops, the knot, two tails; a glint drifting along it
    const bx = mid + dx * 0.5, by = y0 + dy * 0.5;
    for (const s of [-1, 1]) {
      x.save(); x.translate(bx + s * 22, by - 16); x.rotate(s * -0.45);
      x.fillStyle = rib; x.beginPath(); x.ellipse(0, 0, 28, 15, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#6a4a12"; x.beginPath(); x.ellipse(s * 3, 2, 15, 6, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = "rgba(255,240,190,0.35)"; x.beginPath(); x.ellipse(-s * 4, -7, 18, 4, 0, 0, Math.PI * 2); x.fill();
      x.restore();
      x.fillStyle = ribD; x.beginPath(); x.moveTo(bx + s * 4, by - 4); x.quadraticCurveTo(bx + s * 22, by + 12, bx + s * 30, by + 30); x.lineTo(bx + s * 18, by + 28); x.quadraticCurveTo(bx + s * 12, by + 12, bx, by); x.closePath(); x.fill();
    }
    x.fillStyle = rib; x.beginPath(); x.ellipse(bx, by - 8, 10, 9, 0, 0, Math.PI * 2); x.fill();
    const gl = (t * 0.25) % 1, ga = Math.sin(gl * Math.PI) ** 4;
    if (ga > 0.02) { x.globalCompositeOperation = "lighter"; x.globalAlpha = ga * 0.6; const s = gl < 0.5 ? -1 : 1; x.drawImage(glow([255, 236, 180]), bx + s * 22 - 20 + (gl % 0.5) * 30, by - 36, 40, 40); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; }
    // a thin gold trim round the game's side
    x.strokeStyle = "rgba(217,169,58,0.55)"; x.lineWidth = 1.5; x.strokeRect(x0 + 0.75, y0 + 0.75, x1 - x0 - 1.5, y1 - y0 - 1.5);
  }

  // ------------------------------------------------------------------ what moves
  function flame(x, fx, fy, h, w, t, sd) {
    const sway = Math.sin(t * 3.1 + sd) * w * 0.5 + Math.sin(t * 7.3 + sd * 2) * w * 0.25;
    x.beginPath(); x.moveTo(fx - w, fy); x.quadraticCurveTo(fx - w * 1.1, fy - h * 0.45, fx + sway, fy - h); x.quadraticCurveTo(fx + w * 1.1, fy - h * 0.45, fx + w, fy); x.closePath(); x.fill();
  }
  function drawLive(x, st, t, dt, opt) {
    const fl = 0.75 + 0.15 * Math.sin(t * 5.3) + 0.1 * Math.sin(t * 11.7 + 1) + 0.06 * Math.sin(t * 23.1); // the fire's flicker
    // the fire: tongues licking up from the logs, a hot core, embers glowing, sparks
    x.save(); x.beginPath(); x.moveTo(-688, WALL); x.lineTo(-688, 520); x.arc(-600, 520, 88, Math.PI, 0); x.lineTo(-512, WALL); x.closePath(); x.clip();
    x.globalCompositeOperation = "lighter";
    x.drawImage(glow([255, 120, 30]), FIRE.x - 160, FIRE.y - 190, 320, 260);
    for (let i = 0; i < 7; i++) {
      const fx = FIRE.x - 60 + i * 20, h = (70 + 40 * Math.sin(i * 2.3)) * (0.7 + 0.35 * Math.sin(t * (2.6 + i * 0.37) + i * 1.9) + 0.15 * Math.sin(t * 9 + i));
      const g = x.createLinearGradient(0, FIRE.y - 20, 0, FIRE.y - 20 - h); g.addColorStop(0, "rgba(255,200,90,0.85)"); g.addColorStop(0.5, "rgba(255,110,25,0.55)"); g.addColorStop(1, "rgba(200,40,0,0)");
      x.fillStyle = g; flame(x, fx, FIRE.y - 14, h, 13, t, i * 1.7);
    }
    for (let i = 0; i < 4; i++) { const g = x.createLinearGradient(0, FIRE.y - 16, 0, FIRE.y - 66); g.addColorStop(0, "rgba(255,250,210,0.8)"); g.addColorStop(1, "rgba(255,200,120,0)"); x.fillStyle = g; flame(x, FIRE.x - 30 + i * 20, FIRE.y - 16, 40 + 14 * Math.sin(t * 4 + i * 2), 9, t * 1.3, i * 3.1); }
    x.globalAlpha = 0.5 + 0.3 * Math.sin(t * 3.7); x.drawImage(glow([255, 90, 20]), FIRE.x - 70, FIRE.y - 30, 140, 40); x.globalAlpha = 1;
    for (const s of st.sparks) { s.y -= s.v * dt; s.x += Math.sin(t * 3 + s.p) * 10 * dt; s.l -= dt; const a = Math.max(0, s.l / s.L); x.fillStyle = `rgba(255,${Math.round(150 + 80 * a)},60,${a})`; x.fillRect(s.x, s.y, 2, 2); }
    st.sparks = st.sparks.filter((s) => s.l > 0);
    if (Math.random() < dt * 4) { const L = rnd(0.8, 1.8); st.sparks.push({ x: FIRE.x + rnd(-40, 40), y: FIRE.y - 30, v: rnd(30, 70), p: rnd(0, 7), l: L, L }); }
    x.restore();
    // the firelight on the room, and the tree's
    x.globalCompositeOperation = "lighter";
    x.globalAlpha = 0.16 * fl; x.drawImage(glow([255, 140, 50]), FIRE.x - 700, FIRE.y - 520, 1400, 900);
    x.globalAlpha = 0.08 + 0.01 * Math.sin(t * 0.7); x.drawImage(glow([255, 200, 140]), TX - 420, TTOP - 60, 840, 900);
    // candles on the mantel and the sill
    for (const [cx, cy, sd] of [[-810, 290, 0], [-390, 290, 2], [600, PANE.y1 - 36, 4]]) {
      const h = 13 + 2 * Math.sin(t * 6 + sd) + Math.sin(t * 13 + sd * 2);
      x.globalAlpha = 0.5 + 0.1 * Math.sin(t * 7 + sd); x.drawImage(glow([255, 180, 80]), cx - 40, cy - 52, 80, 80);
      x.globalAlpha = 1; const g = x.createLinearGradient(0, cy, 0, cy - h); g.addColorStop(0, "rgba(255,240,190,1)"); g.addColorStop(1, "rgba(255,150,40,0)"); x.fillStyle = g; flame(x, cx, cy, h, 3.2, t, sd);
    }
    // the mantel garland's warm little lights
    for (let i = 0; i < 15; i++) { const f = (i + 0.5) / 15, gx = -845 + f * 490, gy = 396 + Math.sin(f * Math.PI * 3) ** 2 * 18, a = 0.55 + 0.35 * Math.sin(t * 1.3 + i * 2.1); x.globalAlpha = a; x.drawImage(glow([255, 214, 140]), gx - 10, gy - 10, 20, 20); }
    // the tree's lights, each twinkling slowly in its own time; a shine sliding over the ornaments; tinsel glinting; the star
    for (const L of st.lights) {
      const a = 0.55 + 0.45 * Math.sin(t * L.w + L.p) ** 2;
      x.globalAlpha = a * 0.9; x.drawImage(glow(L.c), L.x - 13, L.y - 13, 26, 26);
      x.globalAlpha = Math.min(1, a + 0.3); x.drawImage(glow(L.c.map((v) => Math.min(255, v + 80))), L.x - 3.5, L.y - 3.5, 7, 7);
    }
    for (const o of st.ornaments) { x.globalAlpha = 0.25 + 0.25 * Math.sin(t * 0.9 + o[3]); x.drawImage(glow([255, 245, 225]), o[0] - o[2] * 0.4, o[1] - o[2] * 0.4, o[2] * 0.8, o[2] * 0.8); }
    for (const s of st.tinsel) { const a = Math.max(0, Math.sin(t * 2.2 + s[2] * 3)) ** 12; if (a > 0.05) { x.globalAlpha = a; x.drawImage(glow([240, 245, 255]), s[0] - 5, s[1] - 5, 10, 10); } }
    { const sa = 0.7 + 0.15 * Math.sin(t * 1.1) + 0.1 * Math.sin(t * 2.9); x.globalAlpha = sa; x.drawImage(glow([255, 225, 140]), TX - 50, TTOP - 58, 100, 100); }
    x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    x.fillStyle = "#e9c25a"; x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 9 : 22; x.lineTo(TX + Math.cos(a) * r, TTOP - 8 + Math.sin(a) * r); } x.closePath(); x.fill();
    x.fillStyle = "rgba(255,250,220,0.6)"; x.beginPath(); x.arc(TX - 3, TTOP - 13, 4, 0, Math.PI * 2); x.fill();
    // the cottage far off: its windows' glow; the snow coming down outside
    x.save(); x.beginPath(); x.rect(PANE.x0, PANE.y0, PANE.x1 - PANE.x0, PANE.y1 - PANE.y0); x.clip();
    x.globalCompositeOperation = "lighter"; for (const [cx, cy] of st.cottage) { x.globalAlpha = 0.35; x.drawImage(glow([255, 190, 90]), cx - 14, cy - 14, 28, 28); }
    x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    for (const f of st.snow) {
      f.y += f.v * dt; f.x += (Math.sin(t * f.w + f.p) * 8 + 4) * dt;
      if (f.y > PANE.y1 + 4) { f.y = PANE.y0 - 4; f.x = rnd(PANE.x0 - 20, PANE.x1); }
      x.fillStyle = `rgba(245,248,255,${f.a})`; x.beginPath(); x.arc(f.x, f.y, f.r, 0, Math.PI * 2); x.fill();
    }
    x.restore();
    if (!opt.noPresent) bigPresent(x, t);
  }

  // ------------------------------------------------------------------ the room, at a window's size (device pixels)
  // faceMin: the least the present's side may be, in pixels (the game's own 288, where the window allows: the author wanted the
  // game clear, however small); bg: made as a 224x288 background for the other looks instead
  function room(W, H, opt = {}) {
    const st = { sparks: [], snow: [] };
    for (let i = 0; i < 150; i++) st.snow.push({ x: rnd(PANE.x0 - 20, PANE.x1), y: rnd(PANE.y0, PANE.y1), v: rnd(14, 34), r: rnd(0.9, 2.3), w: rnd(0.5, 1.4), p: rnd(0, 7), a: rnd(0.55, 0.95) });
    // the view pulled back: the room fitting the window's height, a fifth of it the game's side (more where that's under faceMin),
    // closer in round the present
    let s1, ox1, oy1;
    if (opt.bg) { s1 = H / 900; ox1 = W / 2 - s1 * 70; oy1 = H / 2 - s1 * 520; } else {
      const base = H / 1000, z = Math.max(1, (opt.faceMin || 0) / (FACE.h * base)), fcx = FACE.x + FACE.w / 2, fcy = FACE.y + FACE.h / 2;
      const xc0 = W / H < 1.2 ? 60 : 0, xc = fcx + (xc0 - fcx) / z, yc = fcy + (500 - fcy) / z;
      s1 = base * z; ox1 = W / 2 - s1 * xc; oy1 = H / 2 - s1 * yc;
      const bottom = oy1 + s1 * (FACE.y + FACE.h + 6); if (bottom > H * 0.965) oy1 -= bottom - H * 0.965; // (the present's foot kept in view)
    }
    st.view = { x0: -ox1 / s1, y0: -oy1 / s1, x1: (W - ox1) / s1, y1: (H - oy1) / s1 };
    const bake = mk(W, H), bx = bake.getContext("2d");
    bx.setTransform(s1, 0, 0, s1, ox1, oy1); drawStatic(bx, st);
    const cam1 = { s: s1, ox: ox1, oy: oy1 };
    const faceAt = (c) => ({ x: c.ox + c.s * FACE.x, y: c.oy + c.s * FACE.y, w: c.s * FACE.w, h: c.s * FACE.h });
    return {
      W, H, cam1,
      face: faceAt(cam1), faceAt,
      // the camera e of the way from close (the present's side exactly over the game's usual place, G) to pulled right back
      cam(e, G) {
        if (e >= 1 || !G) return cam1;
        const s0 = G.h / FACE.h, fcx = FACE.x + FACE.w / 2, fcy = FACE.y + FACE.h / 2;
        const s = s0 * Math.pow(s1 / s0, e), p1x = ox1 + s1 * fcx, p1y = oy1 + s1 * fcy, gx = G.x + G.w / 2, gy = G.y + G.h / 2;
        const cx = gx + (p1x - gx) * e, cy = gy + (p1y - gy) * e;
        return { s, ox: cx - s * fcx, oy: cy - s * fcy };
      },
      paint(x, t, dt, cam = cam1) {
        x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = true;
        const r = cam.s / s1; x.drawImage(bake, cam.ox - r * ox1, cam.oy - r * oy1, W * r, H * r);
        x.setTransform(cam.s, 0, 0, cam.s, cam.ox, cam.oy);
        drawLive(x, st, t, dt, opt);
        x.setTransform(1, 0, 0, 1, 0, 0);
      },
    };
  }

  // the other looks: the room as a background behind the maze (dark like the others), on the living backgrounds' terms
  function background(w, h) {
    const W = Math.round(w || 224), H = Math.round(h || 288), c = mk(W, H), x = c.getContext("2d"), R = room(W, H, { bg: true });
    let last = null;
    return { canvas: c, paint(t) {
      const dt = last === null ? 0 : Math.min(0.1, Math.max(0, t - last)); last = t;
      R.paint(x, t, dt); x.fillStyle = "rgba(0,0,0,0.55)"; x.fillRect(0, 0, W, H);
    } };
  }
  // the game's own picture when it's on the present: the box's side, its paper in shadow (dark like the backgrounds, so the
  // maze reads), gold stars, the firelight from the left flickering faintly over it
  function giftwrap() {
    const c = mk(224, 288), x = c.getContext("2d"), paper = mk(224, 288), p = paper.getContext("2d");
    p.fillStyle = "#2a0609"; p.fillRect(0, 0, 224, 288);
    p.fillStyle = "rgba(232,190,90,0.16)";
    for (let j = 0; j < 12; j++) for (let i = 0; i < 9; i++) {
      const cx = i * 26 + 13 + (j % 2) * 13 - 6, cy = j * 25 + 12; p.beginPath();
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 2 : 4.6; p.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } p.fill();
    }
    return { canvas: c, paint(t) {
      x.drawImage(paper, 0, 0);
      const fl = 0.75 + 0.15 * Math.sin(t * 5.3) + 0.1 * Math.sin(t * 11.7 + 1) + 0.06 * Math.sin(t * 23.1);
      const g = x.createLinearGradient(0, 0, 224, 0); g.addColorStop(0, `rgba(255,140,50,${0.1 * fl})`); g.addColorStop(0.6, "rgba(255,140,50,0)");
      x.globalCompositeOperation = "lighter"; x.fillStyle = g; x.fillRect(0, 0, 224, 288); x.globalCompositeOperation = "source-over";
    } };
  }

  root.BoozeChristmas = { room, background, giftwrap, FACE };
})(typeof window !== "undefined" ? window : globalThis);
