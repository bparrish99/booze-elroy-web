// The sea's surface (beach.js; the owner, 2026-12-12: six sines added together were "an obvious repeated pattern"): its small waves as a real sea has them, about a
// hundred of every length from 60 m down to a hand's breadth, mostly running in with the wind, each at its own true speed (long ones faster), crests sharper than
// troughs. Their slopes are drawn afresh every frame into one tiling picture (rg: the long ones, a 61 m tile; ba: the short ones, 9.7 m), then laid over the sea three
// times at sizes and turns that never line up, with gusts and slicks drifting across (SEAWAVES).
import * as THREE from "three";
const N = 48;
export function makeSeaWaves(renderer, size = 256) {
  let s = 20261212; const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, W = [];
  for (const [L, n0, n1, mss, spread] of [[61, 1.6, 17, 0.0032, 0.75], [9.7, 2, 27, 0.0062, 1.25]]) { const c = []; for (let i = 0; i < N; i++) { const n = n0 * (n1 / n0) ** ((i + rnd()) / N), a = -Math.PI / 2 - 0.15 + spread * (rnd() + rnd() + rnd() - 1.5) * 1.3, x = Math.round(n * Math.cos(a)), y = Math.round(n * Math.sin(a)) || -1, k = 2 * Math.PI * Math.hypot(x, y) / L; c.push({ x, y, w: Math.sqrt(9.81 * k + 7e-5 * k ** 3), p: rnd() * 2 * Math.PI, amp: 0.5 + rnd() }); }
    const q = Math.sqrt(mss / c.reduce((t, o) => t + o.amp ** 2 * 0.163, 0)); for (const o of c) o.amp *= q; W.push(...c); } // (0.163: the mean square of cos(p) exp(sin(p) - 1), so the sea is as rough as asked)
  const U = { uW: { value: W.map((o) => new THREE.Vector4(o.x, o.y, o.p, o.amp)) } }, rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, anisotropy: 8 });
  const m = new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `varying vec2 v; uniform vec4 uW[${2 * N}]; vec2 one(vec4 w) { float p = 6.2831853 * dot(w.xy, v) - w.z; return normalize(w.xy) * (w.w * cos(p) * exp(sin(p) - 1.)); }
      void main() { vec2 a = vec2(0.), b = vec2(0.); for (int i = 0; i < ${N}; i++) { a += one(uW[i]); b += one(uW[i + ${N}]); } gl_FragColor = vec4(a, b); }` });
  const sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), cam = new THREE.Camera(); q.frustumCulled = false; sc.add(q);
  return { texture: rt.texture, frame(t) { W.forEach((o, i) => { U.uW.value[i].z = (o.p + o.w * t) % (2 * Math.PI); }); const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(was); } };
}
// GLSL, after COMMON (vn): the slope of the small waves at p; and how rough it is there (gust), for the far sea's shine
export const SEAWAVES = /* glsl */ `
uniform sampler2D uSeaT;
float gust(vec2 p) { vec2 q = p + vec2(uT * 1.1, -uT * 1.9); float a = vn(q / 93.) * .5 + vn(vec2(q.x * .8 - q.y * .6, q.x * .6 + q.y * .8) / 37.) * .3 + vn(p / 260. + 7.) * .2; return mix(.5, 1.45, smoothstep(.28, .72, a)); }
vec2 ripples(vec2 p, float g) { vec2 c = vec2(.8, .6), q = vec2(p.x * c.x - p.y * c.y, p.x * c.y + p.y * c.x) / 1.73; /* (the long ones again, turned and larger) */
  vec2 a = texture2D(uSeaT, p / 61.).rg, d = texture2D(uSeaT, q / 61.).rg, b = texture2D(uSeaT, p / 9.7).ba; d = vec2(d.x * c.x + d.y * c.y, -d.x * c.y + d.y * c.x);
  vec2 q2 = vec2(p.x * .96 + p.y * .28, -p.x * .28 + p.y * .96) / .61, e = texture2D(uSeaT, q2 / 9.7).ba; e = vec2(e.x * .96 - e.y * .28, e.x * .28 + e.y * .96);
  return a * .75 * mix(1., g, .4) + d * .6 + (b * .75 + e * .55) * g; }
`;
