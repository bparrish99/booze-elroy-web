// The way into the bar: a door in the ice, in every cave, somewhere off the beaten track (never tell the owner where: no spoilers).
import * as THREE from "three";
import { MOUTH, layout } from "./cave.js";
import { near } from "./world.js";
import { COMMON } from "./glsl.js";
export const DOOR = { w: 2.5, h: 2.75 };
// where: against a stretch of wall flat enough for it, level ground before it, in a room the caves' numbers pick. From the mouth: x, y (the floor), z, and the way it faces
export function doorSpot(cave, seed) {
  const W = layout(seed), y0 = cave.y0, sd = (x, y, z) => cave.sd(x + MOUTH.x, y + y0, z + MOUTH.z); let s = (seed * 7919 + 13) % 2147483647; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 5; i++) rnd();
  let best = null; for (const [p, r] of W.rooms) { const luck = rnd() * 2.2; if (r > 9 || p[1] > -15 || Math.hypot(p[0] - W.start[0], p[2] - W.start[2]) < 14) continue;
    for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * Math.PI, c = Math.cos(a), q = Math.sin(a), D = []; let lo = 9e9, hi = 0;
      for (const u of [-1.35, -0.7, 0, 0.7, 1.35]) for (const h of [0.5, 1.4, 2.3, 2.9]) { let d = 0; while (d < 11 && sd(p[0] + c * d - q * u, p[1] + h, p[2] + q * d + c * u) < 0) d += 0.1; D.push(d); lo = Math.min(lo, d); hi = Math.max(hi, d); }
      if (lo < 2.6 || hi > 10) continue; const f = lo - 0.15, x = p[0] + c * f, z = p[2] + q * f; let room = 0; for (const b of [1.2, 2.2, 3.2]) if (b < f + 1) room = Math.max(room, 1.45 + sd(x - c * b, p[1] + 1.05, z - q * b)); // (the rover must fit before it)
      const floor = [0.2, 1, 2].map((b) => cave.floor(x - c * b + MOUTH.x, p[1] + y0 + 1, z - q * b + MOUTH.z) - y0), bump = Math.max(...floor) - Math.min(...floor), cost = (hi - lo) + Math.max(0, room) * 8 + bump * 2 + luck; if (!best || cost < best.cost) best = { x, z, y: Math.min(...floor), yaw: a + Math.PI, deep: hi - lo + 0.6, cost, fit: room, rough: hi - lo, bump }; } }
  return best;
}
function paint() { // an old plank front with a door in it, a lit round window; how much is wood (rgb), and how much shines (the second picture)
  const mk = () => { const c = document.createElement("canvas"); c.width = 640; c.height = 704; return [c, c.getContext("2d")]; }, [a, x] = mk(), [b, g] = mk(), S = 256; let s = 11; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const plank = (px, py, w, h, c, k = 1) => { const t = (0.75 + 0.4 * rnd()) * k; x.fillStyle = `rgb(${c.map((v) => v * t)})`; x.fillRect(px, py, w, h); for (let i = 0; i < w * 0.9; i++) { x.fillStyle = `rgba(${rnd() < 0.6 ? "0,0,0" : "190,170,140"},${0.05 + 0.12 * rnd()})`; x.fillRect(px + rnd() * w, py + rnd() * h * 0.7, 0.7 + rnd(), h * (0.15 + rnd() * 0.5)); } x.fillStyle = "rgba(0,0,0,.75)"; x.fillRect(px + w - 2, py, 2, h); };
  for (let i = 0; i < 8; i++) plank(i * 80, 0, 80, 704, [104, 82, 60]); for (const y of [60, 640]) for (let i = 0; i < 8; i++) for (const q of [22, 58]) { x.fillStyle = "#17130f"; x.beginPath(); x.arc(i * 80 + q, y, 2.6, 0, 7); x.fill(); }
  const dx = 320 - 0.48 * S, dw = 0.96 * S, dy = 704 - 2.1 * S; x.fillStyle = "#1b130c"; x.fillRect(dx - 28, dy - 28, dw + 56, 2.1 * S + 28); for (const q of [dx - 26, dx + dw + 4]) plank(q, dy - 26, 22, 2.1 * S + 26, [70, 46, 28]); x.save(); x.translate(dx + dw + 26, dy - 26); x.rotate(Math.PI / 2); plank(0, 0, 22, dw + 52, [70, 46, 28]); x.restore(); for (let i = 0; i < 5; i++) plank(dx + i * dw / 5, dy, dw / 5, 2.1 * S, [112, 34, 24]); x.fillStyle = "#1c1a19"; for (const y of [dy + 70, dy + 440]) x.fillRect(dx, y, dw * 0.8, 16); x.fillStyle = "#b08a3a"; x.beginPath(); x.arc(dx + dw - 22, dy + 290, 9, 0, 7); x.fill();
  g.fillRect(0, 0, 640, 704); const wx = 320, wy = dy + 130; x.fillStyle = "#b08a3a"; x.beginPath(); x.arc(wx, wy, 52, 0, 7); x.fill(); x.fillStyle = "#000"; x.beginPath(); x.arc(wx, wy, 42, 0, 7); x.fill(); const r = g.createRadialGradient(wx + 8, wy + 10, 4, wx, wy, 42); r.addColorStop(0, "rgb(255,190,104)"); r.addColorStop(1, "rgb(190,98,34)"); g.fillStyle = r; g.beginPath(); g.arc(wx, wy, 42, 0, 7); g.fill(); g.fillStyle = "#000"; g.fillRect(wx - 3, wy - 44, 6, 88); g.fillRect(wx - 44, wy - 3, 88, 6); g.fillStyle = "rgb(200,110,44)"; g.fillRect(dx + 6, 699, dw - 12, 5); // (and a line of light under it)
  g.lineWidth = 6; g.lineCap = g.lineJoin = "round"; g.strokeStyle = "rgb(70,215,255)"; g.beginPath(); g.moveTo(286, 28); g.lineTo(354, 28); g.lineTo(320, 64); g.closePath(); g.moveTo(320, 64); g.lineTo(320, 98); g.moveTo(301, 98); g.lineTo(339, 98); g.stroke(); g.strokeStyle = "rgb(110,255,80)"; g.beginPath(); g.arc(325, 39, 5, 0, 7); g.stroke(); // (a little neon martini)
  return [a, b].map((c) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; });
}
export function makeBarDoor(shared, cave, seed) {
  const at = doorSpot(cave, seed), [uPaint, uShine] = paint(), { w, h } = DOOR, d = at.deep, g = new THREE.BoxGeometry(w, h + 0.5, d).translate(0, (h - 0.5) / 2, -d / 2), T = uGlowAt(shared, at); g.deleteAttribute("uv");
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...shared, uPaint: { value: uPaint }, uShine: { value: uShine } }, vertexShader: "out vec3 vP, vN, vRel; void main() { vP = position; vec4 p = modelMatrix * vec4(position, 1.0); vRel = p.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: COMMON + `uniform sampler2D uPaint, uShine; in vec3 vP, vN, vRel; void main() { bool front = vP.z > -0.001; vec2 q = front ? vec2(vP.x / ${w.toFixed(2)} + 0.5, vP.y / ${h.toFixed(2)}) : vec2(fract(vP.z * 0.8) * 0.12, vP.y / ${h.toFixed(2)}); vec3 alb = pow(texture(uPaint, clamp(q, 0.0, 1.0)).rgb, vec3(2.2)), s = front ? pow(texture(uShine, clamp(q, 0.0, 1.0)).rgb, vec3(2.2)) : vec3(0.0);
  vec2 l = vec2(vP.x, vP.y - 1.5); float near_ = front ? exp(-dot(l, l) * 0.9) : 0.0, n2 = front ? exp(-length(vec2(vP.x, vP.y - 2.5)) * 3.0) : 0.0; gl_FragColor = vec4(light(vRel, normalize(vN), alb, 0.7, 0.0, 0.1) + alb * (vec3(0.5, 0.22, 0.07) * near_ + vec3(0.05, 0.4, 0.55) * n2) + s * 2.2, 1.0); }` })); m.frustumCulled = false; m.matrixAutoUpdate = false; void T;
  const c = Math.cos(at.yaw), s = Math.sin(at.yaw);
  return { mesh: m, at, // place: where it is from the camera. ahead: how far something is in front of it, and to the side
    place(cam) { m.matrix.set(-s, 0, c, near(MOUTH.x + at.x - cam.x), 0, 1, 0, cave.y0 + at.y - cam.y, c, 0, s, near(MOUTH.z + at.z - cam.z), 0, 0, 0, 1); m.matrixWorldNeedsUpdate = true; },
    ahead(r) { const x = near(r.x - MOUTH.x - at.x), z = near(r.z - MOUTH.z - at.z); return Math.abs(r.y - cave.y0 - at.y) > 2.5 ? null : [x * c + z * s, -x * s + z * c]; } };
}
// its light on the ice (cavemesh.js): warm, from a little in front of the window
function uGlowAt(shared, at) { shared.uBar.value.set(at.x + Math.cos(at.yaw) * 0.7, at.y + 1.55, at.z + Math.sin(at.yaw) * 0.7); return shared.uBar; }
