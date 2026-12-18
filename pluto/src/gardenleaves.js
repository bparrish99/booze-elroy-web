// Leafy crowns for the garden's trees and bushes (the owner's wife, 2026-12-17: "them trees need work"; they were smooth lumpy balls).
// Every crown is now a small dark core (so you still can't see through the middle) wrapped in a cluster of leaf cards: flat sprays of
// drawn leaves, cut out by their own alpha, hung all round its outside. Their normals point out from the crown's middle, so the light
// reads as one leafy mass, and their vertex colors darken toward the inside and underneath (the shade inside a real crown).
// One picture holds four kinds of spray: 0 broad leaves, 1 fir needles, 2 a fern frond, 3 blossoms.
import * as THREE from "three";
const PI = Math.PI;

// the picture: 2 x 2 cells of 512 px, drawn in grays (each instance's color tints it)
let atlas = null; // (made once, shared)
export function leafAtlas() { if (atlas) return atlas;
  const c = document.createElement("canvas"); c.width = c.height = 1024; const x = c.getContext("2d");
  let s = 12345; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * r();
  const leaf = (px, py, L, a, w, tone) => { x.save(); x.translate(px, py); x.rotate(a); const v = Math.round(tone); x.fillStyle = `rgb(${v},${v},${Math.round(v * 0.93)})`; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * 0.45, -L * w, L, 0); x.quadraticCurveTo(L * 0.45, L * w, 0, 0); x.fill(); x.strokeStyle = `rgba(0,0,0,0.22)`; x.lineWidth = 1.3; x.beginPath(); x.moveTo(L * 0.05, 0); x.lineTo(L * 0.85, 0); x.stroke(); x.restore(); };
  // 0: a spray of broad leaves on a few twigs, round
  { x.save(); x.translate(256, 256); const tw = [];
    for (let k = 0; k < 7; k++) { const a = k / 7 * 2 * PI + rr(-0.3, 0.3), l = rr(150, 215); tw.push([a, l]); x.strokeStyle = "rgb(70,60,48)"; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * l, Math.sin(a) * l); x.stroke(); }
    for (let i = 0; i < 150; i++) { const [a, l] = tw[i % tw.length], t = rr(0.15, 1), bx = Math.cos(a) * l * t, by = Math.sin(a) * l * t, side = r() < 0.5 ? -1 : 1; leaf(bx, by, rr(38, 62) * (1.1 - 0.3 * t), a + side * rr(0.5, 1.1), rr(0.26, 0.34), rr(140, 250)); }
    x.restore(); }
  // 1: a fir branch: the stem along the cell from its left edge (the trunk) to the tip, needles on both sides, tapering
  { x.save(); x.translate(512, 0);
    const stem = (x0, y0, a, len, w0, depth) => { x.strokeStyle = "rgb(80,66,52)"; x.lineWidth = depth ? 2 : 4; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + Math.cos(a) * len, y0 + Math.sin(a) * len); x.stroke();
      for (let i = 0; i < len / 3; i++) { const t = i * 3 / len, px = x0 + Math.cos(a) * len * t, py = y0 + Math.sin(a) * len * t, w = w0 * (1 - t * 0.7); for (const sd of [-1, 1]) { const na = a + sd * rr(0.7, 1.2), nl = w * rr(0.7, 1.05), v = Math.round(rr(110, 220)); x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 2.2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(na) * nl, py + Math.sin(na) * nl); x.stroke(); } }
      if (!depth) for (let k = 0; k < 9; k++) { const t = 0.12 + k * 0.09, sd = k % 2 ? 1 : -1; stem(x0 + Math.cos(a) * len * t, y0 + Math.sin(a) * len * t, a + sd * rr(0.5, 0.8), len * (0.42 - 0.3 * t), w0 * 0.75, 1); } };
    stem(4, 256, 0, 495, 30, 0); x.restore(); }
  // 2: a fern frond, its base at the cell's bottom, its tip at the top
  { x.save(); x.translate(0, 512); x.strokeStyle = "rgb(90,96,70)"; x.lineWidth = 3; x.beginPath(); x.moveTo(256, 508); x.quadraticCurveTo(262, 260, 256, 8); x.stroke();
    for (let i = 0; i < 34; i++) { const t = 0.06 + i / 36, y = 508 - t * 500, L = 210 * Math.pow(Math.sin(PI * Math.min(1, t * 1.05)), 0.7) * (1 - 0.35 * t) + 8; for (const sd of [-1, 1]) { const a = sd > 0 ? -0.35 : PI + 0.35; x.save(); x.translate(256, y); x.rotate(a); const n = Math.max(3, Math.round(L / 11)); for (let j = 0; j < n; j++) { const u = j / n, v = Math.round(rr(150, 235)); x.fillStyle = `rgb(${v},${v},${Math.round(v * 0.92)})`; x.beginPath(); x.ellipse(u * L + 6, 0, 7, 6 * (1 - 0.5 * u) + 3, 0, 0, 2 * PI); x.fill(); } x.restore(); } }
    x.restore(); }
  // 3: blossoms, white five-petalled flowers in loose trusses
  { x.save(); x.translate(512, 512);
    for (let k = 0; k < 9; k++) { const cx = rr(90, 420), cy = rr(90, 420); for (let i = 0; i < 9; i++) { const fx = cx + rr(-50, 50), fy = cy + rr(-50, 50), fr = rr(13, 19), rot = r() * 2; for (let p = 0; p < 5; p++) { const a = rot + p * 2 * PI / 5, v = Math.round(rr(225, 255)); x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(fx + Math.cos(a) * fr * 0.55, fy + Math.sin(a) * fr * 0.55, fr * 0.55, fr * 0.4, a, 0, 2 * PI); x.fill(); } x.fillStyle = "rgb(190,170,110)"; x.beginPath(); x.arc(fx, fy, fr * 0.22, 0, 2 * PI); x.fill(); } }
    x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (atlas = t);
}
const CELL = [[0, 0.5], [0.5, 0.5], [0, 0], [0.5, 0]]; // each cell's lower-left corner in uv (the canvas is flipped)
const uvOf = (cell, u, v) => [CELL[cell][0] + 0.004 + u * 0.492, CELL[cell][1] + 0.004 + v * 0.492];

// a geometry made of quads: q(corners [4 x 3], normals [4 x 3] or one, uvs [4 x 2], shade [4]) adds one
function builder() { const P = [], N = [], U = [], C = [], I = []; return { q(cs, ns, uvs, sh) { const b = P.length / 3; for (let k = 0; k < 4; k++) { P.push(...cs[k]); N.push(...(ns.length === 4 ? ns[k] : ns)); U.push(...uvs[k]); C.push(sh[k], sh[k], sh[k]); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); },
  done() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; } }; }
const nrm = (v) => { const l = Math.hypot(...v) || 1; return v.map((a) => a / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// how much light reaches a point of a crown (unit radius): less inside and underneath
const shadeAt = (p, lo = 0.3) => { const r = Math.min(1, Math.hypot(...p)), up = nrm(p)[1] * 0.5 + 0.5; return lo + (1 - lo) * Math.min(1, 0.25 + 0.45 * up + 0.5 * r * r) ** 1.3; };

// a round crown: n cards of the given cell round a unit ball (flatter underneath), each `size` across
export function crownCards(R, n, cell = 0, size = 0.8, lo = 0.3, fill = 0.4) { /* (fill: how far in the cards reach: 0 right to the middle) */
  const b = builder();
  for (let i = 0; i < n; i++) { const d = nrm([R(-1, 1), R(-1, 1), R(-1, 1)]), rad = fill + (0.98 - fill) * Math.sqrt(R(0, 1)), c = [d[0] * rad, d[1] * rad * (d[1] < 0 ? 0.7 : 1), d[2] * rad];
    const f = nrm([d[0] + R(-0.6, 0.6), d[1] + R(-0.6, 0.6) + 0.2, d[2] + R(-0.6, 0.6)]), t0 = nrm(cross(f, Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), t1 = cross(f, t0), sz = size * R(0.8, 1.15), a = R(0, 2 * PI), ca = Math.cos(a) * sz / 2, sa = Math.sin(a) * sz / 2;
    const ax = t0.map((v, k) => v * ca + t1[k] * sa), ay = t0.map((v, k) => -v * sa + t1[k] * ca), cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => c.map((q, k) => q + ax[k] * u + ay[k] * v));
    const ns = cs.map((p) => nrm([p[0], p[1] * 1.3 + 0.25, p[2]])), jit = R(0.85, 1.12); b.q(cs, ns, [uvOf(cell, 0, 0), uvOf(cell, 1, 0), uvOf(cell, 1, 1), uvOf(cell, 0, 1)], cs.map((p) => shadeAt(p, lo) * jit)); }
  return b.done();
}
// a fir's crown: tiers of drooping branches, unit height (0 at the lowest branches, 1 the tip), unit radius at the bottom
export function firCards(R, tiers = 18) {
  const b = builder();
  for (let t = 0; t < tiers; t++) { const y0 = t / tiers * 0.94, rad = (1 - y0) * 0.95 + 0.06, m = Math.round(7 + 11 * (1 - y0)), off = R(0, 2 * PI);
    for (let k = 0; k < m; k++) { const a = off + k / m * 2 * PI + R(-0.2, 0.2), ca = Math.cos(a), sa = Math.sin(a), len = rad * R(0.85, 1.08), droop = R(0.08, 0.16) + 0.06 * (1 - y0), w = 0.3 + 0.32 * rad, y = y0 + R(-0.02, 0.02), px = [-sa, 0, ca];
      const base = [ca * 0.03, y + 0.04, sa * 0.03], tip = [ca * len, y - droop, sa * len], cs = [base.map((v, i) => v - px[i] * w * 0.35), tip.map((v, i) => v - px[i] * w * 0.5), tip.map((v, i) => v + px[i] * w * 0.5), base.map((v, i) => v + px[i] * w * 0.35)];
      const ns = cs.map((p) => nrm([p[0] * 1.4, 0.9, p[2] * 1.4])), sh = cs.map((p) => { const out = Math.min(1, Math.hypot(p[0], p[2]) / rad); return (0.3 + 0.7 * (0.35 + 0.65 * out) * (0.55 + 0.45 * y0)) * R(0.9, 1.1); });
      b.q(cs, ns, [uvOf(1, 0, 0.15), uvOf(1, 1, 0.15), uvOf(1, 1, 0.85), uvOf(1, 0, 0.85)], sh); } }
  for (let k = 0; k < 3; k++) { const a = k * PI / 3, ca = Math.cos(a) * 0.09, sa = Math.sin(a) * 0.09; b.q([[-ca, 0.9, -sa], [ca, 0.9, sa], [ca, 1.06, sa], [-ca, 1.06, -sa]], [0, 1, 0], [uvOf(1, 0, 0.05), uvOf(1, 0, 0.95), uvOf(1, 1, 0.95), uvOf(1, 1, 0.05)], [0.8, 0.8, 1, 1]); } // (the leader at the top)
  return b.done();
}
// a fern: fronds arching out from the middle, unit size
export function fernCards(R, n = 8) {
  const b = builder(), seg = 4;
  for (let f = 0; f < n; f++) { const a = f / n * 2 * PI + R(-0.25, 0.25), ca = Math.cos(a), sa = Math.sin(a), L = R(0.75, 1.05), lift = R(0.45, 0.7), px = [-sa, 0, ca];
    const at = (t) => [ca * L * t, lift * L * Math.sin(t * PI * 0.62) - 0.15 * t * t, sa * L * t];
    for (let k = 0; k < seg; k++) { const t0 = k / seg, t1 = (k + 1) / seg, w0 = 0.21, p0 = at(t0), p1 = at(t1), cs = [p0.map((v, i) => v - px[i] * w0), p1.map((v, i) => v - px[i] * w0), p1.map((v, i) => v + px[i] * w0), p0.map((v, i) => v + px[i] * w0)];
      b.q(cs, [ca * 0.6, 0.8, sa * 0.6], [uvOf(2, 0, t0), uvOf(2, 0, t1), uvOf(2, 1, t1), uvOf(2, 1, t0)], [0.45 + 0.4 * t0, 0.45 + 0.4 * t1, 0.45 + 0.4 * t1, 0.45 + 0.4 * t0]); } }
  return b.done();
}

// the leaves' material: cut out by alpha, both sides lit as the crown's outside (no flipping on the back), a gentle sway in the breeze
export function leafMaterial(tex, U, sway = 0.03, cut = 0.45) {
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: cut, side: THREE.DoubleSide, vertexColors: true, roughness: 0.95 });
  m.onBeforeCompile = (sh) => { sh.uniforms.uT = U.uT; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", `#include <begin_vertex>
#ifdef USE_INSTANCING
{ vec3 iw = instanceMatrix[3].xyz; float g = 0.6 + 0.4 * sin(uT * 0.31 + iw.x * 0.045 + iw.z * 0.03); float h = max(position.y + 1.0, 0.0);
  transformed.x += (sin(uT * 1.1 + iw.x * 0.21 + iw.z * 0.17 + position.y * 2.0) + 0.4 * sin(uT * 2.7 + dot(position, vec3(3.0, 2.0, 4.0)))) * ${sway.toFixed(4)} * h * g;
  transformed.z += (cos(uT * 0.9 + iw.z * 0.23 + position.x * 2.0) + 0.4 * sin(uT * 3.1 + dot(position, vec3(4.0, 1.0, 3.0)))) * ${sway.toFixed(4)} * 0.8 * h * g; }
#endif`);
    sh.fragmentShader = sh.fragmentShader.replace("normal *= faceDirection;", "/* (both faces lit as the crown's outside) */"); };
  m.customProgramCacheKey = () => "leafcards" + sway + cut; return m;
}
// the shadow they cast: holes where the picture is clear
export function leafDepth(tex, cut = 0.45) { return new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: cut, side: THREE.DoubleSide }); }
