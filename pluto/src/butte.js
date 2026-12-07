// The butte, and the game painted on its shaded face: a slab of rock swept round its outline, rough everywhere but where the paint is
// (there only gently uneven, so the picture still follows the rock).
import * as THREE from "three";
import { BUTTE as B, butteTop, smooth, P2, R_PLUTO } from "./world.js";
import { COMMON } from "./glsl.js";
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function vn(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t) => t * t * (3 - 2 * t), a = s(x - i), b = s(y - j), c = s(z - k), l = (p, q, t) => p + (q - p) * t;
  return l(l(l(h3(i, j, k), h3(i + 1, j, k), a), l(h3(i, j + 1, k), h3(i + 1, j + 1, k), a), b), l(l(h3(i, j, k + 1), h3(i + 1, j, k + 1), a), l(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), a), b), c) * 2 - 1; }
const fbm = (x, y, z, o) => { let a = 1, r = 0; while (o--) { r += a * vn(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; } return r; };
// over the little cave at the back, small, as if an ancient civilization had left it there (the owner): the game's first logo, a martini, Blinky
// and Pac-Man, as rough hieroglyphs, Elroy eyeing the martini. A picture of how deep: white is cut away, black is the rock's face
const SIGN = { y: 12.7, w: 3.5, h: 1.2 };
function carving() {
  const raw = document.createElement("canvas"), x = raw.getContext("2d"), c = document.createElement("canvas"), o = c.getContext("2d"), t = new THREE.CanvasTexture(c), W = 1024, H = 352; raw.width = c.width = W; raw.height = c.height = H; t.anisotropy = 8;
  x.fillRect(0, 0, W, H); let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
  const cut = (col, ...p) => { x.fillStyle = col; x.beginPath(); p.forEach(([a, b], i) => { const [c1, d] = p[(i + 1) % p.length], n = Math.max(1, Math.round(Math.hypot(c1 - a, d - b) / 34)); for (let k = 0; k < n; k++) x.lineTo(a + (c1 - a) * k / n + rnd() * 11, b + (d - b) * k / n + rnd() * 11); }); x.fill(); }, IN = "#fff", OUT = "#000"; // (hacked out with a blunt chisel: straight cuts, none of them true)
  cut(IN, [28, 66], [310, 62], [310, 92], [190, 208], [188, 284], [246, 290], [246, 322], [92, 324], [92, 290], [150, 284], [148, 208], [28, 94]); cut(OUT, [84, 92], [254, 90], [236, 112], [104, 114]); cut(IN, [214, 120], [282, 26], [302, 38], [236, 126]); cut(IN, [272, 14], [318, 12], [322, 54], [276, 56]); // the glass, the air over its drink, its olive
  cut(IN, [372, 322], [370, 136], [408, 66], [470, 28], [546, 28], [610, 68], [646, 138], [644, 322], [598, 276], [554, 322], [508, 276], [462, 322], [418, 276]); for (const e of [394, 512]) { cut(OUT, [e, 110], [e + 84, 108], [e + 86, 186], [e, 188]); cut(IN, [e - 6, 130], [e + 36, 130], [e + 36, 172], [e - 6, 172]); } // the ghost, its eyes on the martini
  cut(IN, [826, 176], [964, 92], [920, 44], [852, 22], [784, 28], [728, 66], [698, 128], [698, 218], [728, 284], [786, 324], [856, 328], [922, 304], [964, 258]); // Pac-Man
  o.filter = "blur(2px)"; o.drawImage(raw, 0, 0); return t;
}
export function makeButte(shared, padH) {
  const out = [], S = 560, Y = 120, C = 60, r = 14, hw = B.halfW - r, hd = B.depth / 2 - r, per = [];
  // the outline, walked at an even pace
  const segs = [[2 * hw, (t) => [hw - t, 0, 0, 1, r]], [r * Math.PI / 2, (t) => { const a = Math.PI / 2 + t / r; return [-hw, 0, Math.cos(a), Math.sin(a), r]; }], [2 * hd, (t) => [-hw, -t, -1, 0, r]], [r * Math.PI / 2, (t) => { const a = Math.PI + t / r; return [-hw, -2 * hd, Math.cos(a), Math.sin(a), r]; }],
    [2 * hw, (t) => [-hw + t, -2 * hd, 0, -1, r]], [r * Math.PI / 2, (t) => { const a = 1.5 * Math.PI + t / r; return [hw, -2 * hd, Math.cos(a), Math.sin(a), r]; }], [2 * hd, (t) => [hw, -2 * hd + t, 1, 0, r]], [r * Math.PI / 2, (t) => { const a = t / r; return [hw, 0, Math.cos(a), Math.sin(a), r]; }]];
  const tot = segs.reduce((a, s) => a + s[0], 0);
  for (let i = 0; i < S; i++) { let t = i / S * tot, k = 0; while (t > segs[k][0]) t -= segs[k++][0]; const [cu, cv, nu, nv, rr] = segs[k][1](t); per.push([cu + nu * rr, cv - r + nv * rr, nu, nv]); }
  const wall = (u, v, nu, nv, y) => { // pushed in and out along its own face
    const art = nv > 0.9 ? (1 - smooth(B.artW / 2 - 1, B.artW / 2 + 9, Math.abs(u))) * (1 - smooth(B.artH / 2 - 1, B.artH / 2 + 7, Math.abs(y - B.artY))) : 0;
    const str = y / 5.5 + vn(u / 30, 3, v / 30) * 0.8, f = str - Math.floor(str), led = h3(Math.floor(str), 7, 1) * (1 - smooth(0.82, 1, f)) + h3(Math.floor(str) + 1, 7, 1) * smooth(0.82, 1, f);
    const big = fbm(u / 26, y / 34, v / 26, 5) * 3.6 + (led - 0.5) * 2.6 - 3.2 * smooth(14, 0, y) * (nv > 0.9 ? 0.6 : 1) + 2.4 * smooth(18, 52, y) * nv;
    const door = nv < -0.9 ? (1 - smooth(6, 11, Math.abs(u))) * (1 - smooth(14.5, 19, y)) : 0; if (door) return big * (1 - door) + door * (0.2 + 0.3 * fbm(u / 4, y / 4, 5, 3)); // (even round the little cave at the back: maze.js)
    return big * (1 - art) + art * (1.1 + 0.28 * fbm(u / 7, y / 7, 9, 4));
  };
  const put = (u, v, y) => out.push(u, y, v), tops = per.map(([u, v]) => butteTop(u, v) + 1.8 * fbm(u / 12, 5, v / 12, 4));
  for (let j = 0; j <= Y; j++) for (let i = 0; i < S; i++) { const [u, v, nu, nv] = per[i], y = -14 + (tops[i] + 14) * j / Y, d = wall(u, v, nu, nv, y) - 2.2 * smooth(tops[i] - 3, tops[i], y); put(u + nu * d, v + nv * d, y); }
  for (let j = 1; j <= C; j++) for (let i = 0; i < S; i++) { const k = 1 - j / C, o = (Y * S + i) * 3, cu = 0, cv = -B.depth / 2, u = cu + (out[o] - cu) * k, v = cv + (out[o + 2] - cv) * k, e = smooth(0, 0.12, 1 - k); put(u, v, (out[o + 1]) * (1 - e) + e * (butteTop(u, v) + 1.8 * fbm(u / 12, 5, v / 12, 4) + 1.2)); }
  const idx = []; for (let j = 0; j < Y + C; j++) for (let i = 0; i < S; i++) { const a = j * S + i, b = j * S + (i + 1) % S, c = a + S, d = b + S; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(out), 3)); g.setIndex(idx); g.computeVertexNormals();
  { const nn = g.attributes.normal, o = Math.floor(Y / 2) * S + Math.floor(hw / tot * S); if (nn.getZ(o) < 0) for (let i = 0; i < nn.array.length; i++) nn.array[i] *= -1; } // (pointing out, whichever way round it was wound)
  const u = { ...shared, uArt: { value: null }, uOn: { value: 0 }, uSign: { value: carving() } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide,
    vertexShader: `out vec3 vP, vN, vRel; void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); w.y -= dot(w.xz, w.xz) / ${(2 * R_PLUTO).toFixed(1)}; vRel = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: COMMON + /* glsl */`
uniform sampler2D uD2, uArt, uSign; uniform float uOn; in vec3 vP, vN, vRel;
void main() {
  if (vP.z < ${(4 - B.depth).toFixed(1)} && pow(abs(vP.x) / 3.2, 3.0) + pow(max(vP.y - 5.6, 0.0) / 5.05, 3.0) < 1.0) discard; // (the way into the little cave)
  vec3 n0 = normalize(vN), n = n0, w = abs(normalize(cross(dFdx(vP), dFdy(vP)))); w = pow(w, vec3(4.0)); w /= w.x + w.y + w.z;
  vec4 a = texture(uD2, vP.zy / ${P2.toFixed(1)}) * w.x + texture(uD2, vP.xz / ${P2.toFixed(1)}) * w.y + texture(uD2, vP.xy / ${P2.toFixed(1)}) * w.z;
  vec4 b = texture(uD2, vP.zy / 61.0) * w.x + texture(uD2, vP.xz / 61.0) * w.y + texture(uD2, vP.xy / 61.0) * w.z; b.r *= 6.0;
  vec3 t = normalize(cross(vec3(0.0, 1.0, 0.001), n0)), up = cross(n0, t);
  vec2 uv = vec2(0.5 - vP.x / ${B.artW.toFixed(1)}, (vP.y - ${(B.artY - B.artH / 2).toFixed(1)}) / ${B.artH.toFixed(1)});
  float in_ = (vP.z > -8.0 && uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) ? 1.0 : 0.0, calm = 1.0 - 0.5 * in_;
  n = normalize(n0 - t * (a.y + b.y * 0.9) * calm - up * (a.z + b.z * 0.9) * calm);
  float tone = clamp(0.9 + 9.0 * a.r + 0.45 * b.r, 0.3, 1.5);
  vec3 alb = vec3(0.15, 0.154, 0.16) * tone; alb = mix(alb, vec3(0.3, 0.31, 0.315), smoothstep(0.55, 0.9, n0.y));
  vec2 sv = vec2(0.5 + vP.x / ${SIGN.w.toFixed(2)}, 0.5 + (vP.y - ${SIGN.y.toFixed(2)}) / ${SIGN.h.toFixed(2)}); float cut = 0.0, shade = 1.0;
  if (vP.z < ${(8 - B.depth).toFixed(1)} && sv.x > 0.0 && sv.x < 1.0 && sv.y > 0.0 && sv.y < 1.0) { // the carving: its edges crumbled, worn shallow here and there, dark with age inside
    sv += (a.yz * 0.02 + b.yz * 0.01) * vec2(0.34, 1.0); vec2 e = vec2(0.004, 0.0116); float wear = clamp(0.95 + 5.0 * a.r + 0.5 * b.r, 0.45, 1.0);
    cut = texture(uSign, sv).r; float gx = texture(uSign, sv + vec2(e.x, 0.0)).r - texture(uSign, sv - vec2(e.x, 0.0)).r, gy = texture(uSign, sv + vec2(0.0, e.y)).r - texture(uSign, sv - vec2(0.0, e.y)).r;
    n = normalize(n + (t * gx + up * gy) * 1.1 * wear); cut = smoothstep(0.25, 0.7, cut) * wear;
    shade = 1.0 - 0.45 * cut * smoothstep(0.9, 0.1, texture(uSign, sv + vec2(0.0, 0.05)).r); alb *= mix(vec3(1.0), vec3(0.23, 0.215, 0.2), cut); } // (and darker still under its upper edges)
  float lit = smoothstep(0.02, 0.2, dot(n0, SUN)) * shade;
  vec3 col = light(vRel, n, alb, 0.5, lit, clamp(0.75 + 0.5 * b.r, 0.4, 1.1));
  // the paint: chalky, worn by the grain, a faint light of its own
  if (in_ > 0.5 && uOn > 0.0) {
    vec3 p = texture(uArt, uv).rgb; float v = max(p.r, max(p.g, p.b)), cover = pow(v, 0.7) * clamp(tone * 0.95, 0.35, 1.0);
    vec3 hue = mix(vec3(dot(p, vec3(0.3, 0.55, 0.15))), p, 0.82);
    vec3 paint = hue * (0.085 + 0.22 * uGlow) * tone + lamps(vRel, n, hue * 0.5);
    col = mix(col, col * 0.35 + paint, cover * uOn);
  }
  gl_FragColor = vec4(hazed(col, vRel), 1.0);
}` }));
  m.frustumCulled = false; m.userData.padH = padH; return m;
}
