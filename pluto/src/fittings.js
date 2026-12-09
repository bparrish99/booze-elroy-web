// Things that stand in more than one place: the BOOZE ELROY machine (the bar's back room, the space station) and the elevator's car (the cellar, the hangar, the lab).
import * as THREE from "three";
import { sheet, box, turned, cut } from "./shapes.js";
const PI = Math.PI;
// the machine, its back to a wall at x = X, facing -x. Its side view, then its width along z
export function cabinet({ add, panel }, X, Y, CZ, group = 3) { // (group: which of the place's live light groups its glow is on; 0: baked as it is)
  const W = 0.62, SIDE = [[0, 0], [0.74, 0], [0.74, 0.1], [0.72, 0.76], [0.8, 0.86], [0.78, 0.94], [0.56, 1.03], [0.4, 1.56], [0.6, 1.64], [0.6, 1.86], [0.08, 1.86], [0, 1.7]];
  const px = (d) => X - d; for (const s of [-1, 1]) add(cut(SIDE, 0.022, 0.004), "cab", { at: [px(0), Y + 0.02, (s > 0 ? CZ + W / 2 + 0.022 : CZ - W / 2) /* (the board reaches 0.022 back from here: the left one used to stand 0.022 off the cabinet; the owner, 2026-12-09) */], turn: [0, PI, 0], uv: [0, 0, 1, 1] });
  const face = (d0, y0, d1, y1, mat, o = {}) => { const g = sheet([px(d0), Y + y0 + 0.02, CZ - W / 2], [0, 0, W], [px(d1) - px(d0), y1 - y0, 0], o.step || 0.06); return add(g, mat, o); }; // (a panel across its front, from one point of the side view up to the next)
  face(0.7, 0.02, 0.69, 0.76, "paint", { tint: [0.016, 0.016, 0.02] }); face(0.69, 0.76, 0.775, 0.86, "paint", { tint: [0.016, 0.016, 0.02] }); face(0.775, 0.86, 0.765, 0.925, "paint", { tint: [0.016, 0.016, 0.02] }); face(0.765, 0.925, 0.54, 1.015, "panel", { uv: [0, 0, 1, 1], uvAxes: ["z", "y"] }); face(0.54, 1.015, 0.37, 1.565, "paint", { tint: [0.01, 0.01, 0.012] });
  face(0.37, 1.565, 0.585, 1.645, "paint", { tint: [0.016, 0.016, 0.02] }); face(0.585, 1.645, 0.585, 1.855, "marquee", { uv: [0, 0, 1, 1], uvAxes: ["z", "y"] }); add(sheet([px(0.585), Y + 1.878, CZ - W / 2], [0, 0, W], [0.5, 0, 0], 0.1), "paint", { tint: [0.016, 0.016, 0.02] });
  add(box(0.02, 0.36, 0.3, 0.006), "metal", { at: [px(0.705), Y + 0.36, CZ], tint: [0.16, 0.16, 0.17] }); for (const z of [-0.06, 0.06]) { add(box(0.02, 0.07, 0.045, 0.006), "metal", { at: [px(0.72), Y + 0.44, CZ + z], tint: [0.4, 0.4, 0.42] }); add(box(0.006, 0.03, 0.02, 0.002), "glow", { at: [px(0.732), Y + 0.445, CZ + z], tint: [2.2, 0.25, 0.08], ghost: true }); }
  { const d = 0.655, y = Y + 0.995, t = Math.atan2(0.09, 0.225); add(turned([[0, 0], [0.03, 0], [0.03, 0.004], [0.006, 0.008], [0.006, 0.055], [0.012, 0.058], [0.02, 0.068], [0.02, 0.08], [0.012, 0.092], [0, 0.094]], 20), "paint", { at: [px(d), y - 0.005, CZ], turn: [0, 0, t], tint: [0.6, 0.02, 0.015] }); for (const z of [-0.2]) add(turned([[0, 0], [0.016, 0], [0.016, 0.006], [0.012, 0.01], [0, 0.011]], 16), "paint", { at: [px(d), y - 0.005, CZ + z], turn: [0, 0, t], tint: [0.75, 0.72, 0.65] }); }
  const sl = Math.atan2(0.17, 0.55), sc = { at: [px(0.463), Y + 1.318, CZ], lean: sl, w: 0.4, h: 0.514 }; panel([px(0.56), Y + 1.1, CZ - 0.2], [0, 0, 0.4], [0.16, 0.5, 0], [2.6, 2.6, 2.6], group); panel([px(0.6), Y + 1.68, CZ - 0.29], [0, 0, 0.58], [0, 0.17, 0], [7, 7, 7], group);
  return sc;
}
// the elevator: an old steel car, its doorway at x = X looking along +x, three buttons (liftButtons, below). The doors (who: "liftL", "liftR") slide apart
export const CAR = { w: 2.2, d: 1.9, h: 2.3 };
export function elevator({ add, bulb }, X, Y, Z, HALL, wall = "plain") {
  const { w, d, h } = CAR, x1 = X - 0.14, x0 = x1 - d, z0 = Z - w / 2, z1 = Z + w / 2, S = 0.13, put = (o, u, v, m, e = {}) => add(sheet(o, u, v, e.step || S), m, { stiff: true, ...e }), P = [0.5, 0.47, 0.4], D = 0.62, DH = 2.08;
  put([x0, Y, z0], [0, 0, w], [d, 0, 0], "tread"); put([x0, Y + h, z0], [d, 0, 0], [0, 0, w], "lift", { tint: P }); put([x0, Y, z0], [d, 0, 0], [0, h, 0], "lift", { tint: P }); put([x1, Y, z1], [-d, 0, 0], [0, h, 0], "lift", { tint: P }); put([x0, Y, z1], [0, 0, -w], [0, h, 0], "lift", { tint: P });
  for (const s of [-1, 1]) { const a = Z + s * D, b = Z + s * w / 2; put([x1, Y, Math.min(a, b)], [0, 0, Math.abs(b - a)], [0, h, 0], "lift", { tint: P }); } put([x1, Y + DH, Z - D], [0, 0, 2 * D], [0, h - DH, 0], "lift", { tint: P });
  // the hall's end wall round the doorway, its frame, a worn sill
  for (const s of [-1, 1]) { const a = Z + s * D, b = Z + s * 0.75; put([X, Y, Math.max(a, b)], [0, 0, -Math.abs(b - a)], [0, HALL, 0], wall, { off: 0 }); add(box(0.24, DH + 0.06, 0.07, 0.008, 0.2), "metal", { at: [X - 0.05, Y + (DH + 0.06) / 2, Z + s * (D + 0.02)], tint: [0.3, 0.29, 0.27], stiff: true }); } put([X, Y + DH, Z + D], [0, 0, -2 * D], [0, HALL - DH, 0], wall, { off: 0 }); add(box(0.24, 0.08, 2 * D + 0.1, 0.008, 0.2), "metal", { at: [X - 0.05, Y + DH + 0.03, Z], tint: [0.3, 0.29, 0.27], stiff: true }); add(box(0.2, 0.02, 2 * D, 0.004, 0.2), "metal", { at: [X - 0.07, Y + 0.002, Z], tint: [0.25, 0.24, 0.22], stiff: true });
  for (const s of [-1, 1]) add(box(0.04, DH, D + 0.012, 0.006, 0.16), "lift", { at: [X - 0.08, Y + DH / 2, Z + s * D / 2], tint: [0.42, 0.4, 0.35], who: s < 0 ? "liftL" : "liftR", ghost: true });
  // a light over the doors; the car's lamp; a rail; the button
  add(box(0.03, 0.07, 0.2, 0.01), "paint", { at: [X + 0.012, Y + DH + 0.15, Z], tint: [0.03, 0.03, 0.03], stiff: true, ghost: true }); add(box(0.01, 0.04, 0.16, 0.004), "glow", { at: [X + 0.03, Y + DH + 0.15, Z], tint: [2.6, 1.3, 0.4], stiff: true, ghost: true }); bulb(X + 0.16, Y + DH + 0.12, Z, [0.26, 0.13, 0.045], 0.03);
  const cx = (x0 + x1) / 2; add(turned([[0.2, 0], [0.2, -0.02], [0.17, -0.05], [0, -0.055]].reverse(), 28), "glow", { at: [cx, Y + h, Z], tint: [2.2, 1.9, 1.35], stiff: true, ghost: true }); bulb(cx, Y + h - 0.16, Z, [1.5, 1.25, 0.85], 0.09);
  for (const s of [-1, 1]) add(box(d - 0.3, 0.05, 0.03, 0.01, 0.2), "metal", { at: [cx, Y + 0.95, Z + s * (w / 2 - 0.05)], tint: [0.6, 0.58, 0.52], stiff: true }); add(box(0.03, 0.05, w - 0.3, 0.01, 0.2), "metal", { at: [x0 + 0.05, Y + 0.95, Z], tint: [0.6, 0.58, 0.52], stiff: true });
  add(box(0.02, 0.46, 0.17, 0.006), "metal", { at: [x1 - 0.012, Y + 1.25, Z + 0.86], tint: [0.55, 0.53, 0.48], stiff: true }); // (the buttons themselves are live: liftButtons)
  return { x0, x1, z0, z1, X, Y, Z, D, button: [x1, Z + 0.86] };
}

// the car's three buttons (the owner, 2026-12-09), top to bottom: a martini (the bar), the little ship (the hangar), an alien glyph (the lab, deep down).
// Live, not baked: the floor you're at (or bound for) is lit, the one you're looking at brighter; E presses it.
export const FLOORS = ["bar", "hangar", "lab"];
function glyph(x, f) {
  x.fillStyle = "#2a2723"; x.beginPath(); x.arc(64, 64, 63, 0, 7); x.fill(); x.fillStyle = "#e9e1cc"; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.fill();
  x.strokeStyle = x.fillStyle = "#16130f"; x.lineWidth = 7; x.lineCap = x.lineJoin = "round"; x.beginPath();
  if (f === "bar") { x.moveTo(36, 40); x.lineTo(92, 40); x.lineTo(64, 70); x.closePath(); x.moveTo(64, 70); x.lineTo(64, 94); x.moveTo(50, 96); x.lineTo(78, 96); x.moveTo(80, 30); x.lineTo(70, 52); x.stroke(); x.beginPath(); x.arc(72, 49, 6, 0, 7); x.fill(); }
  else if (f === "hangar") { x.moveTo(64, 24); x.lineTo(88, 98); x.moveTo(64, 24); x.lineTo(40, 98); x.moveTo(45, 84); x.lineTo(83, 84); x.stroke(); } // (the ship: the arcade rock shooter's, two sides and the back drawn in)
  else { x.moveTo(32, 46); x.lineTo(64, 28); x.lineTo(96, 46); x.moveTo(48, 62); x.lineTo(80, 62); x.lineTo(64, 100); x.moveTo(40, 82); x.lineTo(52, 92); x.stroke(); } // (nobody's letters)
}
export function liftButtons(scene, lift) {
  const g = new THREE.Group(), cam = new THREE.Vector3(), fw = new THREE.Vector3(), d = new THREE.Vector3();
  const list = FLOORS.map((f, i) => { const c = document.createElement("canvas"); c.width = c.height = 128; glyph(c.getContext("2d"), f); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.034, 40), new THREE.MeshBasicMaterial({ map: t, color: 0x555555 })); m.position.set(lift.x1 - 0.0235, lift.Y + 1.25 + (1 - i) * 0.13, lift.Z + 0.86); m.rotation.y = -Math.PI / 2; g.add(m);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.039, 0.049, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.2), transparent: true, opacity: 0.9, depthWrite: false })); ring.position.copy(m.position); ring.position.x -= 0.001; ring.rotation.y = -Math.PI / 2; ring.visible = false; g.add(ring); return { f, m, ring }; });
  scene.add(g); let aimed = null;
  return { get aimed() { return aimed; },
    // which one you're looking at, if you're in the car and its doors are open
    aim(camera, able) { aimed = null; if (!able) return null; camera.getWorldPosition(cam); camera.getWorldDirection(fw); let best = 0.11; for (const b of list) { d.copy(b.m.position).sub(cam); const l = d.length(), a = d.angleTo(fw); if (l < 1.9 && a < best) { best = a; aimed = b.f; } } return aimed; },
    // looked at: bright white, a glowing ring round it, a touch bigger (the owner: the first, subtle brightening didn't show); the floor you're at, amber
    light(lit) { for (const b of list) { const on = b.f === aimed; b.ring.visible = on; b.m.scale.setScalar(on ? 1.15 : 1); b.m.material.color.copy(on ? (b.f === lit ? new THREE.Color(2.6, 1.8, 0.8) : new THREE.Color(2.2, 2.2, 2.1)) : b.f === lit ? new THREE.Color(1.6, 1.05, 0.45) : new THREE.Color(0.22, 0.22, 0.22)); } } };
}
