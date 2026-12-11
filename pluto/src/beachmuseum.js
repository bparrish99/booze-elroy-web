// The Pac-Man Museum's building site, on the island's flattened top (the owner, 2026-12-10): "ultimately there's going to be a Pac-Man Museum at the top of that
// other island ... a classic Chicago museum, pillars out front", for now under construction: a chain-link fence with a PAC-MAN MUSEUM / COMING SOON banner,
// the podium and grand steps poured, the row of columns from finished (capital, a run of the stone beam over them) to bare rebar, the steel frame of the hall
// behind, stone walls a few courses up, scaffolding, a tower crane slowly turning with a column drum on its hook, the site office, stacked drums and blocks.
// Built in the site's own frame (x across, z toward the front, which faces the beach; y up from the plateau, TOP). Deterministic; only the crane moves.
import * as THREE from "three";
import { TOP, SITE, siteL, beamM, instanced, rng, glowTex } from "./beachboat.js";
const PI = Math.PI, V3 = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PH = 1.2, POD = { x0: -14, x1: 14, z0: -9, z1: 5 }, STEPS = { x0: -8, x1: 8, z1: 8.6, n: 6 }, COLZ = 3.5, SHAFT = 8.5; // (the podium, its steps, the colonnade)

function bannerTex() { const W = 2048, H = 340, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  x.fillStyle = "#0b0f3a"; x.fillRect(0, 0, W, H); x.strokeStyle = "#ffd21f"; x.lineWidth = 14; x.strokeRect(14, 14, W - 28, H - 28); x.strokeStyle = "#2a3bd6"; x.lineWidth = 5; x.strokeRect(34, 34, W - 68, H - 68);
  for (const gx of [72, W - 72]) for (const gy of [72, H - 72]) { x.fillStyle = "#f6f0c8"; x.beginPath(); x.arc(gx, gy, 9, 0, 2 * PI); x.fill(); } // (grommets)
  const pac = (cx, cy, r, open) => { x.fillStyle = "#ffd21f"; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, r, open, 2 * PI - open); x.closePath(); x.fill(); };
  const ghost = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, PI, 0); x.lineTo(cx + r, cy + r); for (let i = 0; i < 4; i++) { const a = cx + r - (i + 0.5) * r / 2; x.lineTo(a, cy + r * 0.72); x.lineTo(a - r / 4, cy + r); } x.closePath(); x.fill();
    for (const s of [-1, 1]) { x.fillStyle = "#fff"; x.beginPath(); x.ellipse(cx + s * r * 0.38, cy - r * 0.1, r * 0.22, r * 0.28, 0, 0, 2 * PI); x.fill(); x.fillStyle = "#1c2bd0"; x.beginPath(); x.arc(cx + s * r * 0.38 - r * 0.08, cy - r * 0.06, r * 0.12, 0, 2 * PI); x.fill(); } };
  pac(190, 170, 92, 0.6); x.fillStyle = "#f6d8b8"; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(330 + i * 70, 170, 12, 0, 2 * PI); x.fill(); }
  x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 150px 'Arial Black', Impact, sans-serif"; x.lineJoin = "round"; x.strokeStyle = "#7a1d00"; x.lineWidth = 16; x.strokeText("PAC-MAN MUSEUM", W / 2 + 40, 132); x.fillStyle = "#ffd21f"; x.fillText("PAC-MAN MUSEUM", W / 2 + 40, 132);
  x.font = "bold 78px 'Arial Black', Impact, sans-serif"; x.fillStyle = "#ff9ad5"; x.fillText("COMING SOON", W / 2 + 40, 262);
  ghost(1700, 262, 40, "#ff2a2a"); ghost(1800, 262, 40, "#ffa1d9"); ghost(1900, 262, 40, "#22e4ff"); ghost(1600, 262, 40, "#ffb640");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function signTex(lines, bg, fg, w = 512, h = 256) { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 10; x.strokeRect(8, 8, w - 16, h - 16);
  x.fillStyle = fg; x.textAlign = "center"; x.textBaseline = "middle"; lines.forEach(([t, sz], i) => { x.font = `900 ${sz}px 'Arial Black', Impact, sans-serif`; const fit = Math.min(1, (w - 64) / x.measureText(t).width); if (fit < 1) x.font = `900 ${Math.floor(sz * fit)}px 'Arial Black', Impact, sans-serif`; x.fillText(t, w / 2, h * (i + 1) / (lines.length + 1)); }); // (each line shrunk to fit inside the border: Arial Black ran off the board, the owner, 2026-12-10)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function linkTex() { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); x.clearRect(0, 0, 64, 64); x.strokeStyle = "rgba(205,210,214,1)"; x.lineWidth = 3.2; // (chain-link: a diamond weave)
  x.beginPath(); x.moveTo(0, 32); x.lineTo(32, 0); x.lineTo(64, 32); x.lineTo(32, 64); x.closePath(); x.stroke(); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }

export function makeMuseum(root, X) {
  const { hz } = X, G = new THREE.Group(); G.position.set(SITE.x, TOP, SITE.z); G.rotation.y = Math.atan2(SITE.fx, SITE.fz); root.add(G); // (local +z = toward the beach)
  const toW = (a, b) => [SITE.x + a * SITE.fz + b * SITE.fx, SITE.z - a * SITE.fx + b * SITE.fz], gy = (a, b) => { const [x, z] = toW(a, b); return X.sandH(x, z) - TOP; }; // (the ground under a local spot)
  const boxes = [], tubes = [], solids = [], segs = []; // boxes: unit-box matrices + colours; tubes: unit-cylinder matrices; solids: circles [a, b, r] / boxes ["box", a0, b0, a1, b1]; segs: fence lines
  const box = (cx, cy, cz, sx, sy, sz, col, ry = 0) => boxes.push([new THREE.Matrix4().compose(V3(cx, cy, cz), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), ry), V3(sx, sy, sz)), col]);
  const beam = (a, b, w, h, col) => boxes.push([beamM(a, b, w, h), col]);
  const tube = (a, b, r, col) => { const d = b.clone().sub(a), l = d.length(); tubes.push([new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(r, l, r)), col]); };
  const STONE = [0.86, 0.82, 0.74], STONE2 = [0.78, 0.74, 0.66], CONC = [0.62, 0.61, 0.58], STEEL = [0.36, 0.38, 0.42], RUST = [0.45, 0.26, 0.16], SCAF = [0.72, 0.74, 0.76], PLANK = [0.62, 0.48, 0.3], YEL = [0.95, 0.72, 0.08], r = rng(1893);

  // ---- the fence: galvanized posts, top rail, chain-link; the gate swung open at the front middle; the banner and a site sign on the front
  const FH = 2.2, gate = 3, link = linkTex(), linkM = hz(new THREE.MeshStandardMaterial({ map: link, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.6, color: 0xc8ccd0 }));
  const run = (a0, b0, a1, b1) => { const L = Math.hypot(a1 - a0, b1 - b0), n = Math.max(1, Math.round(L / 3)), ux = (a1 - a0) / L, uz = (b1 - b0) / L; segs.push([a0, b0, a1, b1]);
    for (let i = 0; i <= n; i++) { const a = a0 + ux * L * i / n, b = b0 + uz * L * i / n, g = gy(a, b); tube(V3(a, g - 0.3, b), V3(a, g + FH + 0.05, b), 0.045, SCAF); }
    const g0 = gy(a0, b0), g1 = gy(a1, b1); tube(V3(a0, g0 + FH, b0), V3(a1, g1 + FH, b1), 0.03, SCAF);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, FH - 0.1), linkM); link.repeat.set(1, 1); const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 0.06, uv.getY(i) * (FH - 0.1) / 0.06);
    const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const t = pa.getX(i) / L + 0.5; pa.setY(i, pa.getY(i) + (FH - 0.1) / 2 + 0.02 + g0 + (g1 - g0) * t); } // (following the ground along it)
    m.position.set((a0 + a1) / 2, 0, (b0 + b1) / 2); m.rotation.y = -Math.atan2(uz, ux); G.add(m); };
  const { W, D } = SITE; run(-W, D, -gate, D); run(gate, D, W, D); run(W, D, W, -D); run(W, -D, -W, -D); run(-W, -D, -W, D);
  for (const s of [-1, 1]) { const hx = s * gate, g = gy(hx, D), ang = s * 1.15; // (the gate's two leaves, open outward)
    const ex = hx - s * Math.cos(ang) * gate * 0.98, ez = D + Math.sin(Math.abs(ang)) * gate * 0.98; tube(V3(hx, g, D), V3(hx, g + FH, D), 0.06, SCAF); for (const y of [0.1, FH]) tube(V3(hx, g + y, D), V3(ex, g + y, ez), 0.03, SCAF); tube(V3(ex, g + 0.1, ez), V3(ex, g + FH, ez), 0.03, SCAF);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(gate * 0.98, FH - 0.1), linkM); const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * gate / 0.06, uv.getY(i) * FH / 0.06); m.position.set((hx + ex) / 2, g + FH / 2, (D + ez) / 2); m.rotation.y = -Math.atan2(ez - D, ex - hx); G.add(m); segs.push([hx, D, ex, ez]); }
  { const bw = 11, bh = 1.83, bx = -W / 2 - 1.5, ban = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), hz(new THREE.MeshStandardMaterial({ map: bannerTex(), roughness: 0.75, side: THREE.DoubleSide }))); ban.position.set(bx, gy(bx, D) + 1.12, D + 0.06); G.add(ban);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), hz(new THREE.MeshStandardMaterial({ map: signTex([["CONSTRUCTION SITE", 54], ["HARD HAT AREA", 64], ["AUTHORIZED PERSONNEL ONLY", 30]], "#f5f5f0", "#1a1a1a"), roughness: 0.6 }))); sg.position.set(W / 2 + 1, gy(W / 2, D) + 1.2, D + 0.05); G.add(sg);
    const sb = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), hz(new THREE.MeshStandardMaterial({ map: signTex([["PAC-MAN MUSEUM", 62], ["A NEW HOME FOR", 34], ["THE GHOSTS OF ARCADES PAST", 30], ["BUILT BY ELROY & SONS", 32]], "#14306a", "#ffd21f", 640, 320), roughness: 0.6 }))); sb.position.set(W / 2 + 5.5, gy(W / 2 + 5, D) + 1.15, D + 0.05); G.add(sb); }

  // ---- the podium (poured), the grand steps, the colonnade at every stage, the stone beam over the finished three, the hall's steel frame behind
  box(0, PH / 2, (POD.z0 + POD.z1) / 2, POD.x1 - POD.x0, PH, POD.z1 - POD.z0, CONC); box(0, 0.06 - 0.25, 0, 46, 0.5, 38, [0.36, 0.29, 0.21]); // (and a scraped pad of dirt under it all)
  for (let i = 0; i < STEPS.n; i++) { const h = PH * (STEPS.n - i) / STEPS.n, z0 = POD.z1, z1 = POD.z1 + (STEPS.z1 - POD.z1) * (i + 1) / STEPS.n; box(0, h / 2, (z0 + z1) / 2, STEPS.x1 - STEPS.x0, h, z1 - z0, i % 2 ? STONE : STONE2); }
  for (const s of [-1, 1]) box(s * (STEPS.x1 + 0.5), PH / 2 + 0.25, (POD.z1 + STEPS.z1) / 2, 1, PH + 0.5, STEPS.z1 - POD.z1, STONE2); // (the cheek walls)
  const colX = (k) => -10.5 + 3 * k, built = [1, 1, 1, 0.65, 0.35, 0.12, 0, -1]; // (how much of each shaft is up: 1 finished, 0 just the base, -1 nothing but rebar)
  const shaftGeo = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 48, 1, false), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 - 0.05 * Math.pow(Math.abs(Math.cos(a * 12)), 0.6); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } g.computeVertexNormals(); return g; })(); // (fluted, 24 flutes)
  const stoneM = hz(new THREE.MeshStandardMaterial({ color: 0xded3bd, roughness: 0.8 })), shafts = [];
  built.forEach((b, k) => { const x = colX(k), y0 = PH; if (b >= 0) { box(x, y0 + 0.2, COLZ, 1.7, 0.4, 1.7, STONE2); box(x, y0 + 0.5, COLZ, 1.45, 0.2, 1.45, STONE); solids.push([x, COLZ, 0.9]); }
    if (b > 0) { const h = SHAFT * b, nd = Math.max(1, Math.round(h / 1.4)); for (let i = 0; i < nd; i++) { const m = new THREE.Mesh(shaftGeo, stoneM); m.scale.set(0.62 - 0.05 * (i / nd) * b, h / nd - 0.02, 0.62 - 0.05 * (i / nd) * b); m.position.set(x, y0 + 0.6 + (i + 0.5) * h / nd, COLZ); G.add(m); shafts.push(m); } }
    if (b === 1) { const yc = y0 + 0.6 + SHAFT; box(x, yc + 0.12, COLZ, 1.25, 0.24, 1.25, STONE); box(x, yc + 0.42, COLZ, 1.75, 0.36, 1.75, STONE2); for (const s of [-1, 1]) tube(V3(x + s * 0.78, yc + 0.32, COLZ - 0.75), V3(x + s * 0.78, yc + 0.32, COLZ + 0.75), 0.2, STONE); } // (an Ionic capital: echinus, abacus, the two scrolls)
    if (b < 1) { const top = y0 + 0.6 + SHAFT * Math.max(0, b); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; tube(V3(x + Math.cos(a) * 0.4, top - 0.4, COLZ + Math.sin(a) * 0.4), V3(x + Math.cos(a) * 0.4 + 0.02 * (r() - 0.5), top + 1.1 + 0.3 * r(), COLZ + Math.sin(a) * 0.4), 0.018, RUST); } } }); // (rebar standing out of the unfinished ones)
  { const yb = PH + 0.6 + SHAFT + 0.6, x0 = colX(0) - 1.1, x1 = colX(2) + 1.5; box((x0 + x1) / 2, yb + 0.55, COLZ, x1 - x0, 1.1, 1.9, STONE); box((x0 + x1) / 2, yb + 1.3, COLZ, x1 - x0, 0.4, 2.1, STONE2); // (architrave and frieze: the beam's first run)
    for (let i = 0; i < 3; i++) { const x = x1 + 0.4 + i * 0.9; beam(V3(x, PH, COLZ - 1.0), V3(x, yb, COLZ - 1.0), 0.15, 0.15, PLANK); beam(V3(x, PH, COLZ + 1.0), V3(x, yb, COLZ + 1.0), 0.15, 0.15, PLANK); /* (clear of the next column's base) */ } box(x1 + 1.3, yb + 0.55, COLZ, 2.6, 1.1, 1.9, [0.55, 0.42, 0.28]); } // (formwork and shores where the next run will go)
  const frameX = [-12, -6, 0, 6, 12], frameZ = [-8, -3, 1.5]; // the hall's steel: two storeys, the upper only on the left half
  for (const fx of frameX) for (const fz of frameZ) { const hgt = fx <= 0 ? 12.5 : 6.5; box(fx, PH + hgt / 2, fz, 0.36, hgt, 0.36, STEEL); solids.push([fx, fz, 0.35]); }
  for (const lvl of [6.5, 12.5]) { for (const fz of frameZ) for (let i = 0; i < frameX.length - 1; i++) if (lvl < 7 || frameX[i + 1] <= 0) beam(V3(frameX[i], PH + lvl, fz), V3(frameX[i + 1], PH + lvl, fz), 0.25, 0.45, STEEL);
    for (const fx of frameX) if (lvl < 7 || fx <= 0) for (let j = 0; j < frameZ.length - 1; j++) beam(V3(fx, PH + lvl, frameZ[j]), V3(fx, PH + lvl, frameZ[j + 1]), 0.25, 0.45, STEEL); }
  box(-6, PH + 6.5 + 0.3, -3.25, 12, 0.15, 9.5, [0.5, 0.5, 0.52]); // (the upper floor's deck, left half)
  for (const [a, b] of [[-12, -6], [0, 6]]) { beam(V3(a, PH + 0.2, -8), V3(b, PH + 6.3, -8), 0.18, 0.18, STEEL); } // (cross bracing in the back bays)
  for (let c = 0; c < 9; c++) { const y = PH + 0.25 + c * 0.5, len = c < 5 ? 14 : 14 - (c - 4) * 2.6; box(-14 + 0.4, y, POD.z0 + len / 2, 0.8, 0.48, len - (c % 2) * 0.3, c % 2 ? STONE : STONE2); } // (the left wall, course by course, stepping down)
  for (let c = 0; c < 5; c++) { const y = PH + 0.25 + c * 0.5, len = 14 - c * 2.5; box(-14 + len / 2, y, POD.z0 + 0.4, len, 0.48, 0.8, c % 2 ? STONE : STONE2); }
  solids.push(["box", -14, POD.z0, -13.2, POD.z1 - 0.2], ["box", -14, POD.z0, 0, POD.z0 + 0.8]);

  // ---- scaffolding round the unfinished columns: standards every 2 m, ledgers and planks every 2 m up, braces, toe boards
  { const xs = [], zs = [COLZ - 1.4, COLZ + 1.4]; for (let x = -1.2; x <= 9.2; x += 2.08) xs.push(x); const lv = [2, 4, 6, 8];
    for (const x of xs) for (const z of zs) { tube(V3(x, PH, z), V3(x, PH + 9.2, z), 0.03, SCAF); box(x, PH + 0.02, z, 0.16, 0.04, 0.16, STEEL); solids.push([x, z, 0.1]); }
    for (const y of lv) { for (const z of zs) tube(V3(xs[0], PH + y, z), V3(xs[xs.length - 1], PH + y, z), 0.025, SCAF); for (const x of xs) tube(V3(x, PH + y, zs[0]), V3(x, PH + y, zs[1]), 0.025, SCAF);
      if (y % 4 === 0) for (const z of [zs[0] + 0.3, zs[1] - 0.3]) box((xs[0] + xs[xs.length - 1]) / 2, PH + y + 0.05, z, xs[xs.length - 1] - xs[0], 0.05, 0.5, PLANK); }
    for (let i = 0; i < xs.length - 1; i += 2) tube(V3(xs[i], PH + 0.2, zs[1]), V3(xs[i + 1], PH + 8, zs[1]), 0.022, SCAF); // (the face braces)
    for (let i = 0; i < 4; i++) { const y = PH + 0.3 + i * 2; tube(V3(xs[0] - 0.4, y, zs[1] + 0.4), V3(xs[0] - 0.4, y + 2, zs[1] + 0.4), 0.02, SCAF); } } // (a ladder tower's rails, roughly)
  // ---- the tower crane: a yellow lattice mast in the back right corner, a jib turning slowly over the site, its trolley and a column drum hanging on the hook
  const crane = new THREE.Group(), CX = 16.5, CZ = -12.5, MH = 30; crane.position.set(CX, 0, CZ); G.add(crane); solids.push(["box", CX - 1.4, CZ - 1.4, CX + 1.4, CZ + 1.4]); const latt = [];
  { const L = (a, b) => latt.push([beamM(a, b, 0.09, 0.09), YEL]), m = 0.8; box(CX, 0.4, CZ, 4, 0.8, 4, CONC);
    for (let y = 0.8; y < MH; y += 2) for (let i = 0; i < 4; i++) { const a = i / 4 * 2 * PI + PI / 4, b = (i + 1) / 4 * 2 * PI + PI / 4, pa = V3(Math.cos(a) * m * 1.414, 0, Math.sin(a) * m * 1.414), pb = V3(Math.cos(b) * m * 1.414, 0, Math.sin(b) * m * 1.414);
      L(V3(CX + pa.x, y, CZ + pa.z), V3(CX + pa.x, y + 2, CZ + pa.z)); L(V3(CX + pa.x, y, CZ + pa.z), V3(CX + pb.x, y, CZ + pb.z)); L(V3(CX + pa.x, y, CZ + pa.z), V3(CX + pb.x, y + 2, CZ + pb.z)); } }
  G.add(instanced(new THREE.BoxGeometry(1, 1, 1), hz(new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.3 })), latt));
  const slew = new THREE.Group(); slew.position.set(CX, MH, CZ); G.add(slew); const jl = [], JL = 38, CJ = 11;
  { const L = (a, b, w = 0.08) => jl.push([beamM(a, b, w, w), YEL]), hw = 0.6, top = 1.6;
    for (let x = -CJ; x < JL; x += 2) { const x2 = Math.min(JL, x + 2); for (const s of [-1, 1]) { L(V3(x, 0, s * hw), V3(x2, 0, s * hw)); L(V3(x, 0, s * hw), V3(x2, top * (1 - Math.max(0, x2) / (JL * 1.4)), 0)); } L(V3(x, top * (1 - Math.max(0, x) / (JL * 1.4)), 0), V3(x2, top * (1 - Math.max(0, x2) / (JL * 1.4)), 0)); L(V3(x, 0, -hw), V3(x, 0, hw)); }
    L(V3(0, 0, 0), V3(0, 5.5, 0), 0.25); L(V3(0, 5.5, 0), V3(JL * 0.7, top * 0.5, 0), 0.04); L(V3(0, 5.5, 0), V3(-CJ, 0.2, 0), 0.04); } // (the tower head and its ties)
  slew.add(instanced(new THREE.BoxGeometry(1, 1, 1), hz(new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.3 })), jl));
  { const cw = new THREE.Mesh(new THREE.BoxGeometry(3, 2.2, 2), hz(new THREE.MeshStandardMaterial({ color: 0x8c8a84, roughness: 0.9 }))); cw.position.set(-CJ + 1.8, -0.8, 0); slew.add(cw); // (counterweights)
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.9, 1.6), hz(new THREE.MeshStandardMaterial({ color: 0xe8b416, roughness: 0.5 }))); cab.position.set(1.6, -1.1, 1.3); slew.add(cab); const win = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.1, 1.3), hz(new THREE.MeshStandardMaterial({ color: 0x1a2a33, roughness: 0.1, metalness: 0.6 }))); win.position.set(2.52, -0.9, 1.3); slew.add(win); }
  const beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff2a10, transparent: true, depthWrite: false, opacity: 0 })); beacon.position.set(0, 5.7, 0); beacon.scale.setScalar(1.6); slew.add(beacon);
  const trolley = new THREE.Group(); slew.add(trolley); { const tr = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 1.4), hz(new THREE.MeshStandardMaterial({ color: 0x555a60, roughness: 0.6 }))); tr.position.y = -0.3; trolley.add(tr); }
  const hook = new THREE.Group(); trolley.add(hook); const DROP = 9; /* (14 swung the drum through the steel's top) */ { const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, DROP, 4), hz(new THREE.MeshStandardMaterial({ color: 0x222222 }))); cab.position.y = -DROP / 2 - 0.4; hook.add(cab);
    const blk = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.3), hz(new THREE.MeshStandardMaterial({ color: 0xe8b416, roughness: 0.5 }))); blk.position.y = -DROP - 0.6; hook.add(blk);
    for (const s of [-1, 1]) { const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.6, 4), hz(new THREE.MeshStandardMaterial({ color: 0x333333 }))); sl.position.set(s * 0.35, -DROP - 1.6, 0); sl.rotation.z = s * 0.45; hook.add(sl); }
    const drum = new THREE.Mesh(shaftGeo, stoneM); drum.scale.set(0.6, 1.3, 0.6); drum.position.y = -DROP - 3.0; hook.add(drum); }
  // ---- the yard: site office, a portable toilet, a dumpster, column drums waiting, pallets of cut stone, a cement mixer, cones at the gate
  { const tx = -15, tz = -12.8; box(tx, 1.55, tz, 7.2, 2.6, 2.5, [0.92, 0.92, 0.9]); box(tx, 0.15, tz, 7, 0.3, 2.3, STEEL); for (const wx of [-2, 0.6, 2.4]) box(tx + wx, 1.9, tz + 1.27, 1.1, 0.8, 0.04, [0.15, 0.2, 0.25]); box(tx - 1.0, 1.35, tz + 1.27, 0.9, 2.0, 0.04, [0.7, 0.72, 0.74]);
    for (let i = 0; i < 3; i++) box(tx - 1.0, 0.15 + i * 0.3, tz + 1.55 + (2 - i) * 0.28, 1.0, 0.06, 0.3, STEEL); solids.push(["box", tx - 3.7, tz - 1.35, tx + 3.7, tz + 2.3]);
    const of = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.55), hz(new THREE.MeshStandardMaterial({ map: signTex([["SITE OFFICE", 90]], "#ffffff", "#1d3a8a", 512, 140), roughness: 0.6 }))); of.position.set(tx + 1.5, 2.55, tz + 1.28); G.add(of);
    box(-19.2, 1.2, -14.6, 1.15, 2.4, 1.15, [0.12, 0.38, 0.78]); box(-19.2, 2.45, -14.6, 1.25, 0.12, 1.25, [0.9, 0.9, 0.9]); solids.push(["box", -19.8, -15.2, -18.6, -14.0]);
    box(17.5, 0.85, 9, 2.0, 1.5, 4.2, [0.85, 0.36, 0.08]); box(17.5, 1.62, 9, 2.05, 0.06, 4.25, [0.5, 0.2, 0.05]); solids.push(["box", 16.4, 6.8, 18.6, 11.2]);
    const drumL = [[-11, 11.5, 0.3], [-9.6, 11.5, 0.3], [-10.3, 11.5, 0.3], [-12.8, 13.8, 1.1], [-8.4, 14, 1.4]]; drumL.forEach(([dx, dz, rot], i) => { const m = new THREE.Mesh(shaftGeo, stoneM); m.scale.set(0.62, 1.4, 0.62); m.rotation.set(0, rot, PI / 2); m.position.set(dx, 0.62 + (i === 2 ? 1.1 : 0), dz); G.add(m); solids.push([dx, dz, 0.9]); });
    for (const [px, pz] of [[9, 11.5], [11, 11.5], [9, 13.6]]) { box(px, 0.08, pz, 1.2, 0.16, 1.0, PLANK); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) box(px - 0.3 + i * 0.6, 0.36 + j * 0.42, pz, 0.58, 0.4, 0.9, (i + j) % 2 ? STONE : STONE2); solids.push(["box", px - 0.7, pz - 0.6, px + 0.7, pz + 0.6]); }
    { const mx = 5, mz = 12.5; box(mx, 0.5, mz, 1.6, 0.12, 0.9, [0.85, 0.2, 0.12]); box(mx - 0.1, 0.3, mz, 1.3, 0.28, 0.5, [0.25, 0.25, 0.27]); box(mx + 0.55, 0.65, mz, 0.12, 0.5, 0.7, [0.85, 0.2, 0.12]); for (const s of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 16), hz(new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 }))); wh.rotation.x = PI / 2; wh.position.set(mx - 0.3, 0.28, mz + s * 0.52); G.add(wh); } const dr = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 1.1, 18), hz(new THREE.MeshStandardMaterial({ color: 0xd8461e, roughness: 0.5 }))); dr.position.set(mx + 0.05, 0.98, mz); dr.rotation.z = 0.9; G.add(dr); for (const s of [-1, 1]) tube(V3(mx + s * 0.6, 0, mz + 0.4), V3(mx + s * 0.6, 0.5, mz), 0.03, STEEL); solids.push([mx, mz, 0.9]); }
    for (const [cx, cz] of [[-3.4, 15.8], [3.4, 15.8], [-2.2, 19.5], [2.4, 19.8]]) { const cone = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.5, 14), hz(new THREE.MeshStandardMaterial({ color: 0xff5a10, roughness: 0.6 }))); cone.position.set(cx, gy(cx, cz) + 0.25, cz); G.add(cone); box(cx, gy(cx, cz) + 0.02, cz, 0.36, 0.04, 0.36, [0.1, 0.1, 0.1]); } }
  G.add(instanced(new THREE.BoxGeometry(1, 1, 1), hz(new THREE.MeshStandardMaterial({ roughness: 0.85, envMapIntensity: 0.6 })), boxes));
  G.add(instanced(new THREE.CylinderGeometry(1, 1, 1, 10), hz(new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.5, envMapIntensity: 0.8 })), tubes));

  // ---- walking: the fence (gate open), solid things, the podium only by its steps (its sides a band you can't cross), its top and the steps' floor
  const R = 0.26, inPod = (a, b, m) => a > POD.x0 - m && a < POD.x1 + m && b > POD.z0 - m && b < POD.z1 + m;
  const segD = (a, b, [a0, b0, a1, b1]) => { const vx = a1 - a0, vz = b1 - b0, t = clamp(((a - a0) * vx + (b - b0) * vz) / (vx * vx + vz * vz), 0, 1); return Math.hypot(a - a0 - vx * t, b - b0 - vz * t); };
  function walk(x, z) { const [a, b] = siteL(x, z); if (Math.abs(a) > W + 9 || Math.abs(b) > D + 9) return null;
    for (const s of segs) if (segD(a, b, s) < R + 0.06) return false;
    for (const q of solids) { if (q[0] === "box") { if (a > q[1] - R && a < q[3] + R && b > q[2] - R && b < q[4] + R) return false; } else if (Math.hypot(a - q[0], b - q[1]) < q[2] + R) return false; }
    if (inPod(a, b, R) && !inPod(a, b, -R) && !(a > STEPS.x0 + R && a < STEPS.x1 - R && b > POD.z1 - R)) return false; // (the podium's edge, but for the steps)
    if (b > POD.z1 && b < STEPS.z1 + R && Math.abs(a) > STEPS.x1 - R && Math.abs(a) < STEPS.x1 + 1 + R) return false; // (the cheek walls)
    return Math.abs(a) < W + 8 && Math.abs(b) < D + 8 ? true : null; } // (the plateau: nothing else here to walk into)
  function floor(x, z) { const [a, b] = siteL(x, z); if (inPod(a, b, 0)) return TOP + PH; if (a > STEPS.x0 && a < STEPS.x1 && b >= POD.z1 && b < STEPS.z1) return TOP + PH * Math.ceil(STEPS.n * (STEPS.z1 - b) / (STEPS.z1 - POD.z1) - 1e-6) / STEPS.n; return null; }
  let T = 0, sw = 0;
  function frame(dt) { T += dt; slew.rotation.y = -0.6 + 0.9 * Math.sin(T * 0.025) + 0.25 * Math.sin(T * 0.061 + 1); trolley.position.x = 16 + 9 * Math.sin(T * 0.04 + 0.5); sw = 0.03 * Math.sin(T * 0.7) + 0.02 * Math.sin(T * 0.43 + 2); hook.rotation.z = sw; hook.rotation.x = 0.6 * sw;
    beacon.material.opacity = (T % 1.6) < 0.5 ? 0.9 : 0.08; if (X.day) beacon.scale.setScalar(1.6 + 0.8 * X.day().night); }
  return { walk, floor, frame, group: G, top: TOP, front: toW(0, D + 6) };
}
