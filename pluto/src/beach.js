// Beyond the portal (the owner, 2026-12-10): a beach at sunset. The portal's far end is set into a sandstone cliff; the sand runs down to the sea, the waves roll
// in and run up the beach, and on the sand a see-through glass panel (after The Witness's, larger) plays BOOZE ELROY with the world itself as its background:
// the game's black is clear glass. Everything here is made as it's drawn (no bake): the sky, the sea and the sand are shaders sharing one clock and one sun;
// the cliff and its boulders are faceted rock lit by that sun.
// Its own scene, in its own coordinates: local x along the beach, local z out to sea (the cliff behind you at z 0, the portal in it at x 0); placed at
// OFF in the base's frame, far from anything there, so nothing of the base answers where you walk. Deterministic shapes (a seeded random).
import * as THREE from "three";
import { surfMat, hexGeo } from "./vortex.js";
import { SEA, ISLE, ISLE_GLSL, isleH, makeExtras, keepClear, MUSEUM_BUILT } from "./beachboat.js";
import { makeCabana } from "./beachcabana.js";
import { makeMuseum } from "./beachmuseum.js";
import { makeMuseumBuilt } from "./beachmuseumbuilt.js";
export { SEA };
const PI = Math.PI, R3 = Math.sqrt(3), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const OFF = { x: 4000, z: 0 };
export const PERIOD = 9, WAVE = 26;
const SUN = new THREE.Vector3(0.42, 0.058, 0.906).normalize(); // (where the sun is as you arrive: the arrival view was composed for it)
// ---- the day (the owner, 2026-12-10: "the sun should gradually set, and then if you wait long enough, it rises ... a whole day/night cycle take about 90 minutes"):
// the sun on a tilted circle: down into the sea on the left as you come out, under the world, up behind the cliff at your back (behind-right), high over the sea
// a little to the right at noon (NOON_Y: how high, 0.8 ~ 53 degrees), and down on the left again. Each trip through the portal starts at the sunset you arrive to.
// The moon (full: opposite the sun, a little behind it) rises behind the cliff just after you arrive and is high over the sea at midnight.
export const DAY = 5400; const NOON_Y = 0.8, NOON_H = Math.sqrt(1 - NOON_Y * NOON_Y), PH0 = PI - Math.asin(SUN.y / NOON_Y), MOON_LAG = 0.12;
const AZ = Math.atan2(SUN.x, SUN.z) + Math.atan2(NOON_H * Math.sin(PH0), -Math.cos(PH0)), DA = new THREE.Vector3(Math.sin(AZ), 0, Math.cos(AZ)), DB = new THREE.Vector3(-Math.cos(AZ) * NOON_H, NOON_Y, Math.sin(AZ) * NOON_H); // (AZ: so the arrival's sun is exactly SUN)
const skyDir = (ph, out = new THREE.Vector3()) => out.copy(DA).multiplyScalar(-Math.cos(ph)).addScaledVector(DB, Math.sin(ph)); // (ph 0 rising behind the cliff, PI/2 noon, PI setting into the sea)
// the sky's colours and the light by the sun's height (its direction's y): keys, blended between; the 0.058 key is the sunset as it was before the day came (keep it)
const KEYS = [
  { e: -0.36, zen: [0.0016, 0.003, 0.009], midA: [0.005, 0.008, 0.018], midS: [0.006, 0.009, 0.019], horA: [0.01, 0.014, 0.026], horS: [0.011, 0.015, 0.027], glow: [0, 0, 0], halo: [0, 0, 0], disc: [0, 0, 0], cldA: [0.018, 0.02, 0.028], cldS: [0.018, 0.02, 0.028], cldD: [0.004, 0.005, 0.008], sunC: [0, 0, 0], amb: [0.016, 0.02, 0.036], ambUp: [0.008, 0.01, 0.02], water: [0.14, 0.17, 0.24], foam: [0.1, 0.11, 0.15], lit: [0.1, 0.11, 0.16], glit: [0, 0, 0], star: [1, 1], env: 0.6 },
  { e: -0.19, zen: [0.0025, 0.0045, 0.014], midA: [0.01, 0.012, 0.026], midS: [0.025, 0.018, 0.035], horA: [0.018, 0.018, 0.035], horS: [0.06, 0.028, 0.038], glow: [0.05, 0.015, 0.015], halo: [0, 0, 0], disc: [0, 0, 0], cldA: [0.015, 0.015, 0.024], cldS: [0.045, 0.024, 0.03], cldD: [0.006, 0.006, 0.01], sunC: [0, 0, 0], amb: [0.018, 0.02, 0.036], ambUp: [0.008, 0.009, 0.018], water: [0.18, 0.19, 0.26], foam: [0.13, 0.12, 0.16], lit: [0.12, 0.12, 0.17], glit: [0, 0, 0], star: [1, 0.75], env: 0.55 },
  { e: -0.07, zen: [0.006, 0.01, 0.034], midA: [0.032, 0.028, 0.075], midS: [0.11, 0.045, 0.085], horA: [0.075, 0.045, 0.095], horS: [0.42, 0.12, 0.075], glow: [0.45, 0.12, 0.04], halo: [0, 0, 0], disc: [0, 0, 0], cldA: [0.045, 0.028, 0.055], cldS: [0.45, 0.13, 0.075], cldD: [0.018, 0.013, 0.028], sunC: [0, 0, 0], amb: [0.03, 0.027, 0.05], ambUp: [0.018, 0.012, 0.016], water: [0.45, 0.36, 0.36], foam: [0.38, 0.27, 0.25], lit: [0.35, 0.3, 0.33], glit: [0, 0, 0], star: [1, 0.25], env: 0.45 },
  { e: 0, zen: [0.01, 0.015, 0.048], midA: [0.06, 0.036, 0.105], midS: [0.23, 0.085, 0.115], horA: [0.2, 0.085, 0.13], horS: [1.02, 0.3, 0.08], glow: [1.05, 0.33, 0.08], halo: [2.4, 0.85, 0.25], disc: [36, 14, 4.5], cldA: [0.12, 0.045, 0.085], cldS: [1.25, 0.38, 0.11], cldD: [0.04, 0.025, 0.06], sunC: [0.9, 0.33, 0.11], amb: [0.045, 0.036, 0.06], ambUp: [0.03, 0.018, 0.018], water: [0.9, 0.62, 0.55], foam: [0.88, 0.57, 0.46], lit: [0.82, 0.78, 0.82], glit: [2.6, 1.0, 0.3], star: [1, 0], env: 0.45 },
  { e: 0.058, zen: [0.012, 0.018, 0.055], midA: [0.07, 0.04, 0.12], midS: [0.26, 0.1, 0.13], horA: [0.24, 0.1, 0.15], horS: [1.15, 0.36, 0.1], glow: [1.2, 0.4, 0.1], halo: [3, 1.2, 0.4], disc: [40, 20, 8], cldA: [0.16, 0.055, 0.1], cldS: [1.5, 0.48, 0.14], cldD: [0.05, 0.03, 0.07], sunC: [2.2, 0.924, 0.374], amb: [0.05, 0.04, 0.065], ambUp: [0.035, 0.02, 0.02], water: [1.06, 0.745, 0.655], foam: [1.0625, 0.697, 0.561], lit: [1, 1, 1], glit: [3.4, 1.5, 0.55], star: [1, 0], env: 0.45 },
  { e: 0.18, zen: [0.03, 0.07, 0.17], midA: [0.12, 0.13, 0.22], midS: [0.36, 0.22, 0.17], horA: [0.38, 0.28, 0.27], horS: [1.1, 0.58, 0.24], glow: [1.0, 0.55, 0.2], halo: [2.6, 1.6, 0.7], disc: [40, 28, 14], cldA: [0.4, 0.3, 0.3], cldS: [1.4, 0.8, 0.4], cldD: [0.12, 0.1, 0.12], sunC: [2.9, 2.0, 1.15], amb: [0.07, 0.068, 0.085], ambUp: [0.04, 0.04, 0.05], water: [1.05, 1.0, 0.95], foam: [1.15, 0.98, 0.85], lit: [1.05, 1.0, 0.95], glit: [3.2, 2.2, 1.1], star: [0, 0], env: 0.5 },
  { e: 0.45, zen: [0.045, 0.13, 0.36], midA: [0.15, 0.28, 0.52], midS: [0.26, 0.36, 0.52], horA: [0.42, 0.52, 0.64], horS: [0.66, 0.68, 0.66], glow: [0.6, 0.52, 0.38], halo: [2.2, 2.0, 1.6], disc: [40, 37, 32], cldA: [0.85, 0.87, 0.93], cldS: [1.15, 1.12, 1.05], cldD: [0.36, 0.38, 0.46], sunC: [2.7, 2.55, 2.3], amb: [0.1, 0.12, 0.16], ambUp: [0.06, 0.08, 0.12], water: [1.2, 1.75, 1.95], foam: [1.0, 1.0, 1.0], lit: [1.1, 1.12, 1.15], glit: [3.0, 2.9, 2.6], star: [0, 0], env: 0.55 },
  { e: 0.85, zen: [0.035, 0.115, 0.34], midA: [0.13, 0.26, 0.5], midS: [0.2, 0.32, 0.52], horA: [0.4, 0.5, 0.62], horS: [0.55, 0.62, 0.68], glow: [0.5, 0.48, 0.4], halo: [2.2, 2.1, 1.8], disc: [40, 38, 34], cldA: [0.9, 0.92, 0.97], cldS: [1.1, 1.1, 1.06], cldD: [0.38, 0.4, 0.48], sunC: [1.75, 1.68, 1.55], amb: [0.1, 0.12, 0.16], ambUp: [0.065, 0.085, 0.13], water: [1.25, 1.85, 2.0], foam: [1.0, 1.0, 1.0], lit: [1.12, 1.14, 1.16], glit: [3.0, 2.95, 2.7], star: [0, 0], env: 0.55 }];
function palette(e) { let i = 0; while (i < KEYS.length - 2 && e > KEYS[i + 1].e) i++; const a = KEYS[i], b = KEYS[i + 1], t = clamp((e - a.e) / (b.e - a.e), 0, 1), f = t * t * (3 - 2 * t), o = {};
  for (const k in a) if (k !== "e") o[k] = Array.isArray(a[k]) ? a[k].map((v, j) => v + (b[k][j] - v) * f) : a[k] + (b[k] - a[k]) * f; return o; }
export const RI = 2.4; // the portal's inner hexagon (sides), as wide as a doorway and then some
const shoreZ = (x) => 34 + 5 * Math.sin(x * 0.025 + 1) + 2.5 * Math.sin(x * 0.061 + 2);
function sandH0(x, z) { const v = z - shoreZ(x); let h = SEA - 0.035 * v - 0.03 * Math.max(v - 20, 0); h = Math.max(h, -15); h += 0.18 * Math.sin(x * 0.13 + z * 0.07) * Math.sin(z * 0.11 - x * 0.05) * clamp((-v - 6) / 14, 0, 1); const k = sm(12, 3, Math.hypot(x - POOL.x, z - POOL.z)); return h + (Math.min(h, SEA - 2.2) - h) * k; } // (the pool under the falls)
export const sandH = (x, z) => Math.max(sandH0(x, z), isleH(x, z)); // (the island far out, beachboat.js, is part of the ground)
// the cove (the owner, 2026-12-10): a notch in the left headland's inner face, its own little beach, a waterfall into a pool; the waves die down in it
export const COVE = { x: 99, z: 47 }, POOL = { x: 103, z: 45 };
const coveK = (x, z) => sm(26, 12, Math.hypot(x - COVE.x, z - COVE.z));
const jit = (x) => 0.06 * Math.sin(x * 0.021) + 0.04 * Math.sin(x * 0.057 + 1.3);
export const runup = (x, t) => { const q = (((t / PERIOD + jit(x) + 0.05) % 1) + 1) % 1; return 0.3 * sm(0.02, 0.2, q) * (1 - sm(0.2, 0.95, q)) * (1 - sm(85, 100, x)); }; // (none in the cove)
// the water's height (as waterH in COMMON below; the boat rides it)
export function waterH(x, z, t) { const v = z - shoreZ(x); let A = (0.2 + 0.65 * sm(60, 17, v)) * sm(12.5, 16, v) + 0.3 * (1 - sm(12.5, 16, v)) * sm(1, 8, v); A *= (1 - sm(70, 95, v)) * (1 - sm(130, 180, Math.abs(x + 30))) * (1 - 0.85 * coveK(x, z));
  const ph = (((t / PERIOD + v / WAVE + jit(x)) % 1) + 1) % 1, a = (1 - ph) / 0.05, b = ph / 0.24; return SEA + A * Math.max(Math.exp(-a * a), Math.exp(-b * b)) + runup(x, t) * (1 - sm(0, 14, v)); }
// ---- GLSL shared by the sky, the sea, the sand and the glass: the same shore, waves and sky as above
const COMMON = /* glsl */ `
uniform vec3 uSun; uniform float uT; uniform vec3 uZen, uMidA, uMidS, uHorA, uHorS, uGlow, uHalo, uDisc, uCldA, uCldS, uCldD, uMoon; uniform float uMoonK; uniform vec4 uLamps[8];
float hh(vec2 p) { uvec2 q = uvec2(ivec2(floor(p)) + 65536); uint h = (q.x * 1597334677u) ^ (q.y * 3812015801u); h *= 1597334677u; h ^= h >> 16; return float(h) * (1. / 4294967295.); } // (integers: float hashes turned the GPU's rounding, different at each call, into hard-edged patches and seams)
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return s; }
float shoreZ(float x) { return 34. + 5. * sin(x * .025 + 1.) + 2.5 * sin(x * .061 + 2.); }
float jit(float x) { return .06 * sin(x * .021) + .04 * sin(x * .057 + 1.3); }
${ISLE_GLSL}
float sandH(vec2 p) { float v = p.y - shoreZ(p.x); float h = ${SEA.toFixed(2)} - .035 * v - .03 * max(v - 20., 0.); h = max(h, -15.); h += .18 * sin(p.x * .13 + p.y * .07) * sin(p.y * .11 - p.x * .05) * clamp((-v - 6.) / 14., 0., 1.); h = mix(h, min(h, ${SEA.toFixed(2)} - 2.2), smoothstep(12., 3., length(p - vec2(${POOL.x.toFixed(1)}, ${POOL.z.toFixed(1)})))); return max(h, isleH(p)); }
float coveK(vec2 p) { return smoothstep(26., 12., length(p - vec2(${COVE.x.toFixed(1)}, ${COVE.z.toFixed(1)}))); }
float runup(float x) { float q = fract(uT / ${PERIOD.toFixed(1)} + jit(x) + .05); return .3 * smoothstep(.02, .2, q) * (1. - smoothstep(.2, .95, q)) * (1. - smoothstep(85., 100., x)); }
float swellP(vec2 p) { return fract(uT / ${PERIOD.toFixed(1)} + (p.y - shoreZ(p.x)) / ${WAVE.toFixed(1)} + jit(p.x)); }
float crest(float ph) { float a = (1. - ph) / .05, b = ph / .24; return max(exp(-a * a), exp(-b * b)); } // (a steep face toward the shore, a long back)
float waterH(vec2 p) { float v = p.y - shoreZ(p.x), A = mix(.2, .85, smoothstep(60., 17., v)) * smoothstep(12.5, 16., v) + .3 * (1. - smoothstep(12.5, 16., v)) * smoothstep(1., 8., v); /* (building as it nears the shore, breaking ~15 m out, then a lower bore of whitewater) */
  A *= (1. - smoothstep(70., 95., v)) * (1. - smoothstep(130., 180., abs(p.x + 30.))) * (1. - .85 * coveK(p)); return ${SEA.toFixed(2)} + A * crest(swellP(p)) + runup(p.x) * (1. - smoothstep(0., 14., v)); }
vec3 sunGlow(vec3 d) { float sa = max(dot(d, uSun), 0.); return uGlow * pow(sa, 14.) * .35 + uHalo * pow(sa, 400.) * .9; }
vec3 skyGrad(vec3 d) { float h = max(d.y, 0.); vec2 dh = normalize(d.xz + 1e-5), sh = normalize(uSun.xz); float az = clamp(dot(dh, sh) * .5 + .5, 0., 1.); /* (clamped: a hair below 0 opposite the sun, pow() made NaN: a dotted line across the wet sand) */
  vec3 zen = uZen, mid = mix(uMidA, uMidS, az * az), hor = mix(uHorA, uHorS, pow(az, 3.)); /* (the colours by the time of day: beach.js KEYS) */
  vec3 c = mix(hor, mid, smoothstep(0., .1, h)); c = mix(c, zen, smoothstep(.06, .55, h));
  float ma = max(dot(d, uMoon), 0.); c += vec3(.55, .65, 1.) * uMoonK * (pow(ma, 12.) * .012 + pow(ma, 300.) * .05); /* (the moon's glow on the sky round it) */
  return c; }
vec3 moonDisc(vec3 d) { float ma = dot(d, uMoon); if (uMoonK <= 0. || ma < .9998) return vec3(0.); vec3 X = normalize(cross(uMoon, vec3(0., 1., 0.)) + vec3(1e-4, 0., 0.)), Y = cross(X, uMoon); vec2 q = vec2(dot(d, X), dot(d, Y)) / .0125; float r = length(q);
  float mare = smoothstep(.45, .7, vn(q * 2.2 + 4.) * .7 + vn(q * 5.3 + 1.) * .3), body = (1. - smoothstep(.93, 1., r)) * (.88 - .3 * mare + .08 * vn(q * 14.)) * (1. - .25 * r * r); /* (a full moon: maria, a little limb darkening) */
  return vec3(2.6, 2.6, 2.45) * body * uMoonK; }
vec4 clouds(vec3 d) { if (d.y < .004) return vec4(0.); vec2 uv = d.xz / (d.y + .06) * .9; uv.x += uT * .004; float n = fbm(uv * .35 + vec2(3., 1.));
  float c = smoothstep(.52, .8, n) * smoothstep(.004, .05, d.y) * (1. - smoothstep(.3, .75, d.y)), ci = fbm(vec2(uv.x * .15, uv.y * 1.4) + 7.) * smoothstep(.55, .8, fbm(uv * .2 + 2.)) * smoothstep(.01, .1, d.y);
  float sa = max(dot(normalize(vec3(d.x, 0., d.z) + vec3(1e-4, 0., 0.)), normalize(vec3(uSun.x, 0., uSun.z))), 0.); /* (+1e-4: straight up it was NaN, which the light probe spread into black blotches on the rock) */ vec3 lit = mix(uCldA, uCldS, pow(sa, 5.)); lit = mix(lit, uCldD, smoothstep(.55, .95, n) * .55);
  return vec4(lit, clamp(c + ci * .45, 0., 1.)); }
vec3 skyBase(vec3 d) { return skyGrad(d) + sunGlow(d); }
// the night's lamps (the pier's six, the cabana's candle; world positions, w their strength: beach.js day.frame): their images in the water and the wet sand, a streak each, broken up by the waves
vec3 lampRefl(vec3 r, vec3 w, float g) { vec3 c = vec3(0.); for (int i = 0; i < 8; i++) { if (uLamps[i].w <= 0.) continue; vec3 L = normalize(uLamps[i].xyz - w); float k = max(dot(r, L), 0.), D = distance(cameraPosition, w) + distance(w, uLamps[i].xyz); c += uLamps[i].w * min(1., 900. / (D * D)) * (exp(-(1. - k) / (.0012 * g)) * 2. / g + exp(-(1. - k) / (.012 * g)) * .22); } /* (g: how rough the surface is; dimmer with the light's path, eye to water to lamp, past 30 m: from out at sea the six stacked into a fake sunset, the owner, 2026-12-10; then the brightest, up close, a third of what it was: "the reflection of a nuclear explosion") */ return vec3(1., .58, .24) * c; }
// their light on the sand: a warm pool under each
vec3 lampPool(vec3 w, vec3 n) { vec3 c = vec3(0.); for (int i = 0; i < 8; i++) { if (uLamps[i].w <= 0.) continue; vec3 d = uLamps[i].xyz - w; float q = dot(d, d); c += uLamps[i].w * max(dot(n, d * inversesqrt(q)), 0.) * .35 * exp(-q / 14.); } /* (a pool under each: 1/d² spread a pink wash over the whole beach) */ return vec3(1., .55, .22) * c; }
vec3 sunDisc(vec3 d) { return uDisc * smoothstep(.99988, .99994, max(dot(d, uSun), 0.)); } // (not in skyBase: through the haze the rising sun showed on the cliff, the owner's sunrise)
vec3 sky(vec3 d) { if (d.y < 0.) return skyBase(vec3(d.x, -d.y, d.z)) * .35; vec4 c = clouds(d); return mix(skyBase(d) + sunDisc(d) + moonDisc(d), c.rgb, c.a); }
// the cliff's shadow (local coordinates): the sun rises behind it, so in the morning the beach is in its shade, pulling back toward the cliff as the sun climbs.
// The cliff taken as a wall along z 0, ~27 m tall (its line wanders a little; the headlands aren't counted)
float cliffSh(vec3 p) { if (uSun.z > -.02 || p.z <= .5) return 1.; float s = -p.z / uSun.z, h = p.y + s * uSun.y - 27.; return smoothstep(-.6 - s * .015, .6 + s * .015, h); }
vec3 haze(vec3 c, vec3 w, vec3 cam) { vec3 d = w - cam; float k = 1. - exp(-length(d) / 1400.); vec3 dd = normalize(vec3(d.x, max(d.y, 0.) * .3 + .01, d.z)); return mix(c, skyGrad(dd) + sunGlow(normalize(d)), k); } /* (the sun's glow by the true direction: by the flattened one the rising sun's halo stood on the cliff) */
`;
// a seeded random, so the rocks come out the same every time
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function noise2() { const r = rng(7), P = new Uint8Array(512), G = []; for (let i = 0; i < 256; i++) { P[i] = i; const a = r() * 2 * PI; G.push([Math.cos(a), Math.sin(a)]); } for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [P[i], P[j]] = [P[j], P[i]]; } for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const f = (t) => t * t * t * (t * (t * 6 - 15) + 10); return (x, y) => { const X = Math.floor(x), Y = Math.floor(y), xf = x - X, yf = y - Y, xi = X & 255, yi = Y & 255, d = (i, j, dx, dy) => { const g = G[P[P[i] + j] ]; return g[0] * dx + g[1] * dy; }, u = f(xf), v = f(yf);
    const a = d(xi, yi, xf, yf), b = d(xi + 1, yi, xf - 1, yf), c = d(xi, yi + 1, xf, yf - 1), e = d(xi + 1, yi + 1, xf - 1, yf - 1); return (a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v) * 1.4; }; }
const N2 = noise2(), fbm2 = (x, y, o = 4) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * N2(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 5.3; a *= 0.5; } return s; };
// ---- the cliffs: a line along the foot of the rock (the rock to its right as you walk it), resampled; the face is a sheet hung from it, pushed out and in
// by noise, ledges at the strata, a talus flare at the foot, rolling back at the top
const CLIFF = [[-262, -40], [-215, -6], [-200, 24], [-194, 52], [-188, 76], [-180, 84], [-170, 78], [-160, 56], [-148, 26], [-128, 6], [-104, -2], [-74, -5], [-44, 0], [-22, -2], [-9, 0], [9, 0], [22, -1.5], [42, 1], [58, 6], [72, 16], [80, 27], [89, 30], [98, 31], [106, 35], [111, 44], [110, 54], [104, 61], [95, 63], [89, 67], [93, 76], [99, 94], [108, 104], [118, 102], [125, 88], [129, 62], [138, 32], [156, 4], [196, -18], [262, -36]];
function resample(pts, step, closed) { const P = closed ? [...pts, pts[0]] : pts, out = []; for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / step)); for (let k = 0; k < n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); } if (!closed) out.push(P[P.length - 1]);
  // smooth the corners (a few passes), keeping the ends
  for (let pass = 0; pass < 6; pass++) for (let i = 1; i < out.length - 1; i++) out[i] = [(out[i - 1][0] + 2 * out[i][0] + out[i + 1][0]) / 4, (out[i - 1][1] + 2 * out[i][1] + out[i + 1][1]) / 4];
  let s = 0; return out.map((p, i) => { if (i) s += Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]); return { x: p[0], z: p[1], s }; }); }
const cliffLine = resample(CLIFF, 0.7, false);
for (let i = 0; i < cliffLine.length; i++) { const a = cliffLine[Math.max(0, i - 1)], b = cliffLine[Math.min(cliffLine.length - 1, i + 1)], tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz); cliffLine[i].nx = -tz / l; cliffLine[i].nz = tx / l; }
const PORTAL_S = (() => { let best = 0, d = 1e9; cliffLine.forEach((p) => { const q = Math.abs(p.x); if (q < d && Math.abs(p.z) < 3) { d = q; best = p.s; } }); return best; })();
const cliffTop = (s, x) => 26 + 6 * fbm2(s * 0.012, 3.3, 3) - 12 * sm(70, 110, x) * (x < 130 ? 1 : 0) + (x > 125 ? -4 : 0) - 10 * sm(-150, -185, x);
const ground = (x, z) => Math.max(sandH(x, z), SEA - 6);
function cliffDisp(s, y, foot, top, seed = 0) { let d = 2.6 * fbm2(s * 0.07 + seed, y * 0.09, 4) + 0.9 * fbm2(s * 0.25 + seed * 3, y * 0.3, 2); const k = y / 2.7 + 0.35 * N2(s * 0.05, seed); d += 0.55 * Math.abs(((k % 1) + 1) % 1 - 0.5) * 2 - 0.3; // (ledges at the strata)
  d += 2.2 * Math.max(0, 1 - (y - foot) / 3.2) ** 1.5; d -= 3.2 * Math.max(0, (y - (top - 4)) / 4) ** 2; return d; }
const FALL = (() => { let best = null, d = 1e9; for (const p of cliffLine) { const q = (p.x - 114) ** 2 + (p.z - 46) ** 2; if (q < d) { d = q; best = p; } } return best; })(); // (the cove's back wall, where the water comes down)
const fallCut = (s, y, foot) => sm(4.5, 2.4, Math.abs(s - FALL.s)) * sm(foot - 2, foot + 1, y); // (the groove it has worn in the rock)
function portalFlat(s, y, base) { const a = sm(7.5, 4.2, Math.abs(s - PORTAL_S)) * sm(base + 8.5, base + 6.0, y); return a; }
// the rock's colours: banded sandstone, darker and wet toward the sea, a darker cap
function rockColor(y, s, seed, top) { const band = Math.floor(y / 2.7 + 0.35 * N2(s * 0.05, seed) + 40), r = rng(band * 131 + seed * 7)(), base = r < 0.33 ? [0.62, 0.34, 0.19] : r < 0.66 ? [0.72, 0.44, 0.24] : [0.55, 0.31, 0.2], v = 0.88 + 0.24 * fbm2(s * 0.3, y * 0.3, 2), wet = sm(SEA + 1.6, SEA - 0.2, y), cap = sm(top - 2.5, top, y);
  return base.map((c, i) => c * v * (1 - 0.6 * wet) * (1 - 0.35 * cap) + [0.05, 0.07, 0.03][i] * cap); }
function sheet(line, closed, topOf, seed, flatAt) { // the face, rows from under the sea to the top
  const NR = 64, cols = line.length + (closed ? 1 : 0), pos = [], col = [], idx = [], tops = [];
  for (let i = 0; i < cols; i++) { const p = line[i % line.length], top = topOf(p), foot = ground(p.x, p.z), yb = Math.min(foot, SEA) - 7;
    for (let j = 0; j < NR; j++) { const y = yb + (top - yb) * (j / (NR - 1)) ** 0.92; let d = cliffDisp(p.s, y, foot, top, seed); if (flatAt) { const f = portalFlat(p.s, y, foot); d = d * (1 - f) - 0.6 * f; const g = fallCut(p.s, y, foot); d = d * (1 - 0.7 * g) - 1.0 * g; }
      const tj = 0.5 * N2(p.s * 0.2 + seed, y * 0.2); pos.push(p.x + p.nx * d - p.nz * tj, y, p.z + p.nz * d + p.nx * tj); const wt = flatAt ? sm(10, 2.5, Math.abs(p.s - FALL.s)) * sm(top + 1, top - 2, y) : 0; col.push(...rockColor(y, p.s, seed, top).map((c, k) => c * (1 - 0.5 * wt) + [0.015, 0.05, 0.02][k] * wt * sm(SEA + 4, SEA + 1, y) + [0.02, 0.035, 0.01][k] * wt)); } // (dark and wet by the falls, mossy low down)
    tops.push([pos[pos.length - 3], pos[pos.length - 2], pos[pos.length - 1]]); }
  for (let i = 0; i < cols - 1; i++) for (let j = 0; j < NR - 1; j++) { const a = i * NR + j, b = (i + 1) * NR + j; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return { g, tops }; }
function landCap() { // the land behind the cliff: a grid, kept where it's well inside the cliff's line, a little under the face's top (the face rolls back over its edge)
  const D = 3, X0 = -270, X1 = 270, Z0 = -330, Z1 = 115, NX = Math.round((X1 - X0) / D) + 1, NZ = Math.round((Z1 - Z0) / D) + 1, pos = [], col = [], keep = [], idx = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * D, z = Z0 + j * D; let best = null, d = 1e9; for (let k = 0; k < cliffLine.length; k += 3) { const p = cliffLine[k], q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; best = p; } }
    const out = (x - best.x) * best.nx + (z - best.z) * best.nz, top = cliffTop(best.s, best.x); keep.push(out < -1.2); pos.push(x, top - 0.9 + 1.5 * fbm2(x * 0.03, z * 0.03, 3) * sm(-2, -14, out), z); const v = 0.8 + 0.4 * fbm2(x * 0.1, z * 0.1, 2); col.push(0.2 * v, 0.15 * v, 0.08 * v); }
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i, b = a + NX; if (keep[a] && keep[a + 1] && keep[b] && keep[b + 1]) idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
function farCoast() { // the coast going on past the headlands, out of reach: sand to the water's edge, a cliff, its top; coarse, hazed (seen from out at sea)
  const pos = [], col = [], idx = [], NR = 9;
  for (const sd of [-1, 1]) { const x0 = sd < 0 ? -2600 : 250, x1 = sd < 0 ? -250 : 2600, NX = Math.round((x1 - x0) / 6) + 1, b0 = pos.length / 3;
    for (let i = 0; i < NX; i++) { const x = x0 + (x1 - x0) * i / (NX - 1), zf = -32 + 12 * fbm2(x * 0.004, 2.1, 3) - 0.004 * Math.abs(x), ht = 24 + 20 * fbm2(x * 0.004, 7.7, 4) + 9 * fbm2(x * 0.02, 3.1, 2) + 10 * sm(600, 2600, Math.abs(x)), sz = shoreZ(x);
      const rows = [[sz + 12, sandH0(x, sz + 12)], [sz, sandH0(x, sz)], [sz - 8, sandH0(x, sz - 8)], [zf + 2, sandH0(x, zf + 2)], [zf, sandH0(x, zf) + 0.3], [zf - 1.5, ht * 0.35], [zf - 2.5, ht * 0.7], [zf - 4, ht], [zf - 80, ht + 4]];
      rows.forEach(([z, y], j) => { pos.push(x, y, z); const v = 0.85 + 0.3 * fbm2(x * 0.05, j * 1.3, 2); col.push(...(j < 4 ? [0.7 * v, 0.55 * v, 0.4 * v] : j < 8 ? rockColor(y, x, 3, ht).map((c) => c * v) : [0.2 * v, 0.15 * v, 0.08 * v])); }); }
    for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NR - 1; j++) { const a = b0 + i * NR + j, b = a + NR; idx.push(a, b, a + 1, a + 1, b, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
function skyJS(d, sun, P) { // the sky's colour that way (as skyBase in COMMON, less the sun's disc), and the sand's below the horizon: for the light probe
  if (d.y < -0.02) { const k = P.amb[1] / 0.04; return [0.13 * Math.min(k, 2.2), 0.08 * Math.min(k, 2.4), 0.06 * Math.min(k, 2.8)]; } const h = Math.max(d.y, 0), sa = Math.max(d.dot(sun), 0), l = Math.hypot(d.x, d.z) || 1, sl = Math.hypot(sun.x, sun.z) || 1, az = clamp((d.x / l * sun.x / sl + d.z / l * sun.z / sl) * 0.5 + 0.5, 0, 1);
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), mid = mix(P.midA, P.midS, az * az), hor = mix(P.horA, P.horS, az ** 3);
  let c = mix(hor, mid, sm(0, 0.1, h)); c = mix(c, P.zen, sm(0.06, 0.55, h)); const g = 0.35 * sa ** 14, s2 = 0.9 * sa ** 60; return c.map((v, i) => v + P.glow[i] * g + P.halo[i] * s2); }
export async function makeBeach(renderer) {
  const scene = new THREE.Scene(), root = new THREE.Group(); root.position.set(OFF.x, 0, OFF.z); scene.add(root); const P0 = palette(SUN.y), V3 = (a) => new THREE.Vector3(...a), U = { uSun: { value: SUN.clone() }, uT: { value: 0 }, uMoon: { value: skyDir(PH0 - PI + MOON_LAG) }, uMoonK: { value: 1 } }; for (const k of ['zen', 'midA', 'midS', 'horA', 'horS', 'glow', 'halo', 'disc', 'cldA', 'cldS', 'cldD', 'sunC', 'amb', 'ambUp', 'water', 'foam', 'lit', 'glit']) U['u' + k[0].toUpperCase() + k.slice(1)] = { value: V3(P0[k]) }; // (the day's uniforms, shared by every shader here)
  // the haze of the sky over distance (as the sea's) on lit materials: from the island the beach is 650 m off
  const hz = (m) => { m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vHW;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\n{ vec4 hw = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nhw = instanceMatrix * hw;\n#endif\nvHW = (modelMatrix * hw).xyz; }");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + COMMON + "\nvarying vec3 vHW;").replace("#include <fog_fragment>", "#include <fog_fragment>\ngl_FragColor.rgb = haze(gl_FragColor.rgb, vHW, cameraPosition);").replace("#include <lights_fragment_end>", `#include <lights_fragment_end>\n{ float cs = cliffSh(vHW - vec3(${OFF.x.toFixed(1)}, 0., ${OFF.z.toFixed(1)})); reflectedLight.directDiffuse *= cs; reflectedLight.directSpecular *= cs; }`); }; /* (the cliff's morning shadow on the sun's light; in the day the lamps are off, so only the sun's light is direct) */ m.customProgramCacheKey = () => "hz"; return m; };
  // ---- the sky: drawn first, behind everything, round the camera
  U.uStar = { value: new THREE.Vector2(1, 0) }; U.uLamps = { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }; const skyM = new THREE.ShaderMaterial({ uniforms: U, depthWrite: false, depthTest: false, side: THREE.BackSide, vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: COMMON + `uniform vec2 uStar; varying vec3 vD; void main() { vec3 d = normalize(vD); vec3 c = sky(d); float h = d.y, az = dot(normalize(d.xz + 1e-5), normalize(uSun.xz)) * .5 + .5; vec3 p = d * 420.; vec2 cell = floor(p.xz) + floor(p.y) * 37.; float st = step(.993, hh(cell)) * step(.5, hh(cell + 11.)) * hh(cell + 3.); c += vec3(.8, .85, 1.) * st * uStar.x * mix(smoothstep(.12, .55, h) * (1. - az), smoothstep(.0, .2, h), uStar.y) * 1.2 * (1. - clouds(d).a) * (1. - smoothstep(.9996, .99985, dot(d, uMoon))) * (.7 + .3 * sin(uT * 3. + st * 40.)); /* (uStar: how many show, and how far round the sky: the far side at sunset, all of it at night) */ gl_FragColor = vec4(c, 1.); }` });
  const skyBox = new THREE.Mesh(new THREE.SphereGeometry(5000, 48, 24), skyM); skyBox.renderOrder = -100; skyBox.frustumCulled = false; scene.add(skyBox);
  // the same sky (less the stars) for what reflects it: the panel's base, the portal's frame
  const probe = (() => { const sc = new THREE.Scene(), g = new THREE.SphereGeometry(40, 96, 48), a = g.attributes.position, col = new THREE.Float32BufferAttribute(new Float32Array(a.count * 3), 3), V = new THREE.Vector3(), pm = new THREE.PMREMGenerator(renderer); // (colours per point, worked out here: the shader's sky rendered into the probe gave NaNs, black blotches on everything)
    g.setAttribute("color", col); sc.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); let rt = null;
    return (sun, P) => { for (let i = 0; i < a.count; i++) { V.fromBufferAttribute(a, i).normalize(); col.setXYZ(i, ...skyJS(V, sun, P)); } col.needsUpdate = true; const old = rt; rt = pm.fromScene(sc, 0.03); scene.environment = rt.texture; if (old) old.dispose(); scene.environmentIntensity = P.env; }; })(); probe(SUN, P0); // (remade as the day goes on: day.frame)
  const sunL = new THREE.DirectionalLight(new THREE.Color(1, 0.42, 0.17), 2.2); sunL.position.copy(SUN).multiplyScalar(100); root.add(sunL, sunL.target); const moonL = new THREE.DirectionalLight(new THREE.Color(0.45, 0.56, 1), 0); root.add(moonL, moonL.target); // (its target in here too: left at the world's middle, 4 km off, the light came from the side) scene.fog = new THREE.FogExp2(new THREE.Color(0.26, 0.11, 0.13), 0.0011);
  // ---- the sand: a height field, shaded here (dry, wet where the waves reach, a sheen of sky on it), the panel's long shadow on it
  const panel = { x: -9.6, z: 23.6 }; panel.y = sandH(panel.x, panel.z) - 0.08; { const L = -0.15; /* (-0.3 as it was by the cabana's old place; the sun still well off the glass's left) (0.75 put the low sun behind the glass: "too much sun glare behind it", the owner; now right of straight out, the sun well off to the left, and straight out from the cabana) */ panel.nx = -Math.sin(L); panel.nz = -Math.cos(L); panel.yaw = Math.atan2(panel.nx, panel.nz); } // (the owner, 2026-12-10: down toward the water in view of the cabana, turned so that playing it you look out to sea with the cove and the palms on the left: L, how far left of straight out)
  const PS = 1.5, PB = { w: 2.8 * PS, h: 0.62 * PS, d: 0.74 * PS }, GL = { w: 2.36 * PS, h: 3.17 * PS, y0: 0.42 * PS }, GAME = { h: 2.62 * PS }; GAME.w = GAME.h * 224 / 288; GAME.y = 0.8 * PS + GAME.h / 2; /* (PS: half again as big, the owner, 2026-12-10) */ /* (the game's bottom row 12 cm clear of the plinth's top: it sat in it, the lives and fruit buried; the owner) */
  U.uMoonC = { value: new THREE.Vector3() }; const SU = { uPanel: { value: new THREE.Vector3(panel.x, panel.y, panel.z) }, uPN: { value: new THREE.Vector2(panel.nx, panel.nz) } };
  const sandM = new THREE.ShaderMaterial({ uniforms: { ...U, ...SU }, vertexShader: "varying vec3 vL, vW, vN; void main() { vL = position; vN = normal; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: COMMON + `uniform vec3 uPanel, uSunC, uMoonC, uAmb, uAmbUp; uniform vec2 uPN; varying vec3 vL, vW, vN;
      float boxHit(vec3 ro, vec3 rd, vec3 lo, vec3 hi) { vec3 a = (lo - ro) / rd, b = (hi - ro) / rd, mn = min(a, b), mx = max(a, b); float t0 = max(max(mn.x, mn.y), mn.z), t1 = min(min(mx.x, mx.y), mx.z); return t1 > max(t0, 0.) ? 1. : 0.; }
      float shade(vec3 p) { vec3 Z = vec3(uPN.x, 0., uPN.y), X = vec3(Z.z, 0., -Z.x); vec3 q = p - uPanel, ro = vec3(dot(q, X), q.y, dot(q, Z)), rd = vec3(dot(uSun, X), uSun.y, dot(uSun, Z));
        float s = boxHit(ro, rd, vec3(-${(PB.w / 2).toFixed(3)}, -1., -${(PB.d / 2).toFixed(3)}), vec3(${(PB.w / 2).toFixed(3)}, ${PB.h.toFixed(3)}, ${(PB.d / 2).toFixed(3)})) * .8;
        s = max(s, boxHit(ro, rd, vec3(-${(GL.w / 2).toFixed(3)}, ${GL.y0.toFixed(3)}, -.03), vec3(${(GL.w / 2).toFixed(3)}, ${(GL.y0 + GL.h).toFixed(3)}, .03)) * .22); return 1. - s; }
      void main() { vec2 p = vL.xz; float v = p.y - shoreZ(p.x); vec3 n = normalize(vN);
        float rip = sin(p.x * 5.1 + sin(p.y * .9) * 2.3 + p.y * 1.7), dry = smoothstep(-6., -11., v); n = normalize(n + vec3(.022 * rip, 0., .016 * rip) * dry * (1. - smoothstep(10., 40., length(vW - cameraPosition))));
        float wet = smoothstep(-11., -6.5, v), film = smoothstep(-9.5, -1., v) * (.4 + .6 * smoothstep(0., .3, runup(p.x)));
        vec3 alb = mix(vec3(.74, .58, .42), vec3(.36, .27, .2), wet) * (.92 + .16 * vn(p * 3.1)); float sh = shade(vL) * cliffSh(vL);
        vec3 c = alb * (uSunC * max(dot(n, uSun), 0.) * sh + uMoonC * max(dot(n, uMoon), 0.) + uAmb + uAmbUp * max(n.y, 0.));
        vec3 V = normalize(cameraPosition - vW), r = reflect(-V, normalize(mix(n, vec3(0., 1., 0.), .7))); float F = .02 + .98 * pow(1. - max(dot(V, vec3(0, 1, 0)), 0.), 5.);
        c += sky(normalize(vec3(r.x, max(r.y, .002), r.z))) * F * film * .9 * (sh * .7 + .3); c += alb * lampPool(vW, n) + lampRefl(normalize(vec3(r.x, max(r.y, .002), r.z)), vW, 4.) * F * film * .5; /* (wet sand: rougher than the water, a soft smear, not a sharp blob) */
        gl_FragColor = vec4(haze(c, vW, cameraPosition), 1.); }` });
  { const X0 = -205, X1 = 145, Z0 = -14, Z1 = 112, D = 0.8, NX = Math.round((X1 - X0) / D) + 1, NZ = Math.round((Z1 - Z0) / D) + 1, pos = new Float32Array(NX * NZ * 3), idx = [];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * D, z = Z0 + j * D, k = (j * NX + i) * 3; pos[k] = x; pos[k + 1] = sandH(x, z); pos[k + 2] = z; }
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; idx.push(a, a + NX, a + 1, a + 1, a + NX, a + NX + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); root.add(new THREE.Mesh(g, sandM)); }
  // ---- the sea: near the beach a fine grid that rises and falls with the swell and runs up the sand; beyond it flat to the horizon (the same shader)
  const seaM = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: true, vertexShader: COMMON + "uniform float uMove; varying vec3 vL, vW; void main() { vec3 p = position; if (uMove > .5) p.y = waterH(p.xz); vL = p; vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: COMMON + `uniform float uMove; uniform vec3 uGlit, uWater, uFoam; varying vec3 vL, vW;
      vec2 wv(vec2 p, vec2 d, float L, float A, float sp) { float k = 6.2832 / L, ph = dot(d, p) * k + uT * sp * k; float fw = fwidth(dot(d, p)) / L; return d * (A * k * cos(ph)) * (1. - smoothstep(.15, .6, fw)); }
      void main() { vec2 p = vL.xz; float v = p.y - shoreZ(p.x); vec3 V = normalize(cameraPosition - vW); float dist = length(vW - cameraPosition);
        vec2 g = wv(p, vec2(.1, -.995), 26., .05, 2.9) + wv(p, normalize(vec2(.5, -.85)), 7.3, .045, 1.5) + wv(p, normalize(vec2(-.6, -.8)), 4.1, .03, 1.1) + wv(p, normalize(vec2(.9, -.3)), 2.3, .016, .8) + wv(p, normalize(vec2(-.2, -.98)), 1.3, .01, .6) + wv(p, normalize(vec2(.7, .7)), .7, .005, .45);
        float lost = smoothstep(30., 900., dist); if (uMove > .5) { float e = .25, h0 = waterH(p); g += vec2(waterH(p + vec2(e, 0.)) - h0, waterH(p + vec2(0., e)) - h0) / e; } vec3 n = normalize(vec3(-g.x, 1., -g.y)); /* (the swell's own slope, so each wave's face catches the sky) */
        float depth = vL.y - sandH(p), F = .02 + .98 * pow(1. - max(dot(V, n), 0.), 5.); vec3 r = reflect(-V, n); r.y = abs(r.y) + .002;
        vec3 refl = sky(r); float sg = .015 + .06 * lost; refl += uGlit * exp(-(1. - max(dot(r, uSun), 0.)) / (sg * sg)) * (1.6 / (1. + 30. * sg)); refl += lampRefl(r, vW, 1.); float mg = sg * 1.6; refl += vec3(1.1, 1.2, 1.35) * uMoonK * smoothstep(0., .08, uMoon.y) * exp(-(1. - max(dot(r, uMoon), 0.)) / (mg * mg)) * (.5 / (1. + 30. * mg)); /* (the moon's path on the water) */
        vec3 body = mix(vec3(.06, .13, .12), vec3(.008, .03, .045), smoothstep(.2, 4., depth)) * uWater;
        vec3 c = mix(body, refl, F); float a = mix(.25, 1., smoothstep(0., 1.3, depth)); a = max(a, F);
        // foam: where waves break (the whitewater behind each crest), and the lace at the edge of each run-up
        float ph = swellP(p), fr = exp(-(1. - ph) * (1. - ph) / .0025), lipZ = smoothstep(23., 18., v) * smoothstep(13., 15.5, v), white = smoothstep(16.5, 12.5, v) * smoothstep(1., 4., v), crestF = (lipZ * smoothstep(.55, .95, fr) + white * (smoothstep(.7, 1., fr) + (1. - smoothstep(0., .3, ph)) * .9)) * uMove * (1. - coveK(p)), zone = 1.;
        float lace = smoothstep(.42, .62, vn(p * 1.4 + vec2(0., uT * .6)) * .6 + vn(p * 4.3 - uT * .3) * .4);
        float edge = (1. - smoothstep(.0, .09, depth)) * (1. - smoothstep(6., 14., v)) * uMove, wash = smoothstep(-.02, .2, runup(p.x)) * (1. - smoothstep(-2., 9., v)) * uMove;
        float lap = (1. - uMove) * (1. - smoothstep(.0, .14 + .1 * sin(uT * .8 + p.x * .05 + p.y * .07), depth)) * step(0., depth) * step(300., p.y); /* (the island's shore, lapping; it's in the flat far sea) */
        float foam = clamp(crestF * zone * (.55 + .45 * lace) + edge * (.5 + .5 * lace) + wash * lace * .35 * smoothstep(0., .25, depth) + lap * (.45 + .55 * lace), 0., 1.);
        c = mix(c, uFoam, foam * .9); a = max(a, foam * .9); if (depth < 0.) a = 0.;
        gl_FragColor = vec4(haze(c, vW, cameraPosition), a); }` });
  const nearSea = new THREE.Mesh(new THREE.PlaneGeometry(380, 150, 760, 300).rotateX(-PI / 2).translate(-30, 0, 70), seaM.clone()); nearSea.material.uniforms = { ...U, uMove: { value: 1 } }; nearSea.renderOrder = 2; root.add(nearSea);
  { const sh = new THREE.Shape([[-12000, -12000], [12000, -12000], [12000, 12000], [-12000, 12000]].map(([x, y]) => new THREE.Vector2(x, y))); sh.holes.push(new THREE.Path([[-219, -5], [-219, -145], [159, -145], [159, -5]].map(([x, y]) => new THREE.Vector2(x, y)))); // (the near sea's rectangle, in the shape's y = -z)
    const g = new THREE.ShapeGeometry(sh).rotateX(-PI / 2).translate(0, SEA, 0), m = new THREE.Mesh(g, seaM.clone()); m.material.uniforms = { ...U, uMove: { value: 0 } }; m.renderOrder = 1; root.add(m); }
  // ---- the rock: faceted, lit by the sun (the cliff and its two headlands; no sea stacks: the owner, the Witness picture was only for the panel)
  const rockM = hz(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, metalness: 0, envMapIntensity: 0.6 }));
  { const { g, tops } = sheet(cliffLine, false, (p) => cliffTop(p.s, p.x), 0, true); root.add(new THREE.Mesh(g, rockM));
    void tops; root.add(new THREE.Mesh(landCap(), rockM)); root.add(new THREE.Mesh(farCoast(), rockM)); }
  // boulders at the cliff's foot and in the surf, Witness-faceted
  const boulders = []; { const r = rng(99), geo = new THREE.IcosahedronGeometry(1, 1); for (let i = 0; i < 46; i++) { const k = Math.floor(r() * cliffLine.length), p = cliffLine[k]; if (Math.abs(p.s - PORTAL_S) < 12) continue; const out = 1.5 + r() * (r() < 0.25 ? 14 : 4), x = p.x + p.nx * out, z = p.z + p.nz * out, s = 0.4 + r() * r() * 2.2;
      const g = geo.clone(), a = g.attributes.position; for (let j = 0; j < a.count; j++) { const f = 1 + 0.28 * N2(a.getX(j) * 1.7 + i, a.getY(j) * 1.7 + a.getZ(j)); a.setXYZ(j, a.getX(j) * f * (1 + r() * 0.15), a.getY(j) * f * 0.72, a.getZ(j) * f); } g.computeVertexNormals();
      const c = rockColor(ground(x, z) + 0.5, p.s, i, 99), col = []; for (let j = 0; j < a.count; j++) col.push(...c.map((v) => v * (0.85 + 0.3 * r()))); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      const m = new THREE.Mesh(g, rockM); m.scale.set(s * (0.8 + r() * 0.6), s, s * (0.8 + r() * 0.6)); m.rotation.y = r() * 2 * PI; m.position.set(x, ground(x, z) + s * 0.25, z); if (!keepClear(x, z)) { root.add(m); boulders.push([x, z, s * 1.15]); } } } // (made all the same, so the rest come out as before; none where the pier and the cabana stand)
  // ---- the waterfall in the cove: a sheet of falling water hugging the groove, foam where it lands, mist; its sound in beachsound.js
  const fallFx = (() => { const p = FALL, top = cliffTop(p.s, p.x), foot = ground(p.x, p.z), NR = 48, NC = 14, W = 3.0, P = [], UV = [], I = [], tx = p.nz, tz = -p.nx, H = top - SEA;
    const faceD = (y) => { const g = fallCut(p.s, y, foot); return cliffDisp(p.s, y, foot, top, 0) * (1 - 0.7 * g) - 1.0 * g; };
    for (let j = 0; j <= NR; j++) { const r = j / NR, y = top - 0.35 - (top - 0.35 - SEA + 0.15) * r, out = Math.max(faceD(y), faceD(Math.min(top, y + 1))) + 0.3 + 1.1 * Math.sqrt(r), wd = W * (0.75 + 0.45 * r);
      for (let i = 0; i <= NC; i++) { const c = (i / NC - 0.5) * wd, bow = 0.25 * Math.cos((i / NC - 0.5) * PI); P.push(p.x + p.nx * (out + bow) + tx * c, y, p.z + p.nz * (out + bow) + tz * c); UV.push(i / NC, r * H); } }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NC; i++) { const a = j * (NC + 1) + i, b = a + NC + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: "varying vec2 vUv; varying vec3 vW; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: COMMON + `uniform vec3 uLit; varying vec2 vUv; varying vec3 vW; void main() { float x = vUv.x, y = vUv.y, Y = 3. * sqrt(y + 1.); /* (Y stretches the sheet so a fixed scroll falls ~3 m/s at the lip and speeds up below, like falling water; a speed that grew with y times the clock ran upward after a few seconds: the owner) */ float st = vn(vec2(x * 16., Y * .5 - uT * 2.25)) * .55 + vn(vec2(x * 41., Y * 1.6 - uT * 7.2)) * .3 + vn(vec2(x * 7., Y * .18 - uT * .8)) * .15;
        float edge = smoothstep(0., .14 + .06 * vn(vec2(Y * .6 - uT * 2.7, 1.)), x) * smoothstep(1., .86 - .06 * vn(vec2(Y * .6 - uT * 2.7, 7.)), x), a = edge * (.3 + .62 * smoothstep(.3, .78, st)) * smoothstep(0., .5, y);
        vec3 c = mix(vec3(.3, .3, .42), vec3(1.05, .97, .95), smoothstep(.4, .85, st)) * uLit; gl_FragColor = vec4(haze(c, vW, cameraPosition), a); }` }));
    m.renderOrder = 5; root.add(m);
    const at = { x: p.x + p.nx * (faceD(SEA + 1) + 1.6), z: p.z + p.nz * (faceD(SEA + 1) + 1.6) }; // (where it lands)
    const foam = new THREE.Mesh(new THREE.CircleGeometry(4.5, 48).rotateX(-PI / 2), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: "varying vec3 vL, vW; void main() { vL = position; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: COMMON + `uniform vec3 uLit; varying vec3 vL, vW; void main() { float r = length(vL.xz) / 4.5, an = atan(vL.z, vL.x + 1e-5); float n = vn(vec2(an * 5., r * 6. - uT * 1.4)) * .6 + vn(vL.xz * 3. + uT * .3) * .4; float a = (1. - smoothstep(.15, 1., r)) * smoothstep(.35, .7, n + .35 * (1. - r)); gl_FragColor = vec4(haze(vec3(1.1, .95, .9) * .8 * uLit, vW, cameraPosition), a * .85); }` }));
    foam.position.set(at.x, SEA + 0.05, at.z); foam.renderOrder = 4; root.add(foam);
    const mt = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,245,240,0.8)"); gr.addColorStop(1, "rgba(255,245,240,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    const mist = []; for (let i = 0; i < 40; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, color: new THREE.Color(0.55, 0.5, 0.55), transparent: true, depthWrite: false, opacity: 0 })); /* (grey: white piled up into a glowing ball under the bloom) */ sp.renderOrder = 6; root.add(sp); mist.push({ sp, ph: i / 40, ox: (Math.sin(i * 12.9) * 0.5) * 3, oz: Math.cos(i * 7.3) * 1.2, k: 0.7 + 0.6 * ((i * 0.618) % 1) }); }
    const mistC = new THREE.Color(0.55, 0.5, 0.55); return { at, top, frame(T) { for (const q of mist) { { const l = U.uLit.value; q.sp.material.color.setRGB(mistC.r * l.x, mistC.g * l.y, mistC.b * l.z); } const t = (T * 0.16 * q.k + q.ph) % 1; q.sp.position.set(at.x + tx * q.ox * (0.6 + t) + p.nx * (q.oz + t * 2), SEA + 0.2 + t * 4.5, at.z + tz * q.ox * (0.6 + t) + p.nz * (q.oz + t * 2)); q.sp.scale.setScalar(2.2 + t * 5); q.sp.material.opacity = 0.05 * Math.sin(PI * t); } } }; })();
  // ---- the portal's far end: a hexagonal frame set into the cliff's flattened face, a stone step before it, the vortex inside
  const PF = { y0: sandH(0, 1.2) + 0.22 }; PF.cy = PF.y0 + RI * R3 / 2;
  const frameM = new THREE.MeshStandardMaterial({ color: 0x6e7076, roughness: 0.35, metalness: 0.85, envMapIntensity: 1.4 }), neonM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.6, 2.2), toneMapped: false });
  { const hexPts = (r) => Array.from({ length: 6 }, (_, i) => new THREE.Vector2(Math.cos(i * PI / 3) * r, Math.sin(i * PI / 3) * r)), ring = (ri, ro, d) => { const sh = new THREE.Shape(hexPts(ro)); sh.holes.push(new THREE.Path(hexPts(ri))); return new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 1 }); };
    const f = new THREE.Mesh(ring(RI + 0.05, RI + 0.75, 1.4), frameM); f.position.set(0, PF.cy, -1.0); root.add(f); const n = new THREE.Mesh(ring(RI + 0.02, RI + 0.1, 0.02), neonM); n.position.set(0, PF.cy, 0.47); root.add(n);
    const thr = new THREE.Mesh(ring(RI - 0.05, RI + 0.06, 1.3), frameM); thr.position.set(0, PF.cy, -0.95); root.add(thr); // (the frame's throat)
    const step = new THREE.Mesh(new THREE.BoxGeometry(2 * RI + 1.6, 0.6, 2.0), new THREE.MeshStandardMaterial({ color: 0x8a6a52, roughness: 0.85, flatShading: true })); step.position.set(0, PF.y0 - 0.3, 0.55); root.add(step);
    for (const s of [-1, 1]) { const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 2, 0.5) })); lamp.position.set(s * (RI + 0.45), PF.cy + 0.2, 0.5); root.add(lamp); } }
  const vortex = new THREE.Mesh(hexGeo(1), surfMat(1)); vortex.scale.setScalar(RI); vortex.position.set(0, PF.cy, 0.0); vortex.material.uniforms.uOpen.value = 1; vortex.renderOrder = 4; root.add(vortex);
  const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(160,230,255,0.9)"); gr.addColorStop(0.4, "rgba(80,170,255,0.25)"); gr.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const pglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.35 })); pglow.scale.setScalar(14); pglow.position.set(0, PF.cy, 0.8); root.add(pglow);
  // ---- palm trees (the owner, 2026-12-10: "swaying palm trees"): in clumps along the back of the beach, leaning seaward, ringed trunks, feathery fronds leaf by leaf,
  // coconuts, a few dead fronds hanging; they sway on the breeze (the whole tree a little from its foot, the crown more, every frond on its own beat), gusts rolling through
  const palms = []; let plantPalm = null; {
    const r = rng(314), barkM = hz(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })), leafM = hz(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })), nutM = hz(new THREE.MeshStandardMaterial({ color: 0x4a3a1c, roughness: 0.6 })), bootM = hz(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.3, 0.24, 0.14), roughness: 0.95 }));
    const frondGeo = (len, dead, rr) => { const P = [], C = [], I = [], N = 26, droop = dead ? 1.9 : 0.55 + rr() * 0.45; // a spine along +x arching down, two rows of leaflets in a shallow V
      const spine = (t) => [len * t * Math.cos(droop * t * t), -len * Math.sin(droop * t * t) * 0.9 - (dead ? len * 0.3 * t : 0), 0];
      const tint = (t, side) => dead ? [0.33 + 0.08 * t, 0.24 + 0.04 * t, 0.12] : [0.09 + 0.12 * t * t + side * 0.02, 0.2 + 0.1 * t, 0.06 + 0.02 * t];
      for (let i = 2; i < N; i++) { const t = i / N, a = spine(t), b = spine(Math.min(1, t + 0.02)), dx = b[0] - a[0], dy = b[1] - a[1], dl = Math.hypot(dx, dy) || 1, fx = dx / dl, fy = dy / dl;
        const L = (dead ? 0.55 : 0.95) * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (0.75 + rr() * 0.4) + 0.08;
        for (const sd of [-1, 1]) { const ang = (dead ? 0.25 : 0.55 + rr() * 0.2), fold = dead ? -0.9 : -0.35 - 0.25 * t; // leaflets angled forward, drooping off the spine
          const ex = a[0] + fx * L * Math.cos(ang) * 0.9, ey = a[1] + fy * L * Math.cos(ang) * 0.9 + L * fold * 0.8, ez = sd * L * Math.sin(ang) * 1.1;
          const w = 0.045 + 0.03 * (1 - t), k = P.length / 3;
          P.push(a[0], a[1], a[2], a[0] + fx * w * 2, a[1] + fy * w * 2, a[2], ex, ey, ez, a[0] + fx * w * 2 + ex * 0.04, a[1] + fy * w * 2 - 0.02, ez * 0.55);
          const c0 = tint(t, 0), c1 = tint(Math.min(1, t + 0.25), 1); C.push(...c0, ...c0, ...c1, ...c1); I.push(k, k + 1, k + 3, k, k + 3, k + 2); } }
      for (let i = 0; i < N; i++) { const t = i / N, a = spine(t), b = spine((i + 1) / N), k = P.length / 3, w = 0.035 * (1 - t) + 0.008; // the stem
        P.push(a[0], a[1] - w, -w, a[0], a[1] + w, w, b[0], b[1] - w, -w, b[0], b[1] + w, w); const c = dead ? [0.3, 0.22, 0.12] : [0.2, 0.22, 0.1]; C.push(...c, ...c, ...c, ...c); I.push(k, k + 1, k + 3, k, k + 3, k + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
    const spots = []; // clumps of 1-4 along the back of the sand, none by the portal or the panel
    for (let c = 0; c < 5000 && spots.length < 90; c++) { const k = Math.floor(r() * cliffLine.length), p = cliffLine[k]; if (Math.abs(p.s - PORTAL_S) < 16 || p.x < -172 || p.x > 122) continue; const n = 1 + Math.floor(r() * r() * 4);
      for (let i = 0; i < n; i++) { const out = 4 + r() * 15, sl = (r() - 0.5) * 9, x = p.x + p.nx * out - p.nz * sl, z = p.z + p.nz * out + p.nx * sl;
        if (x < -178 || x > 126 || keepClear(x, z) || Math.hypot(x - panel.x, z - panel.z) < 9.5 || Math.hypot(x, z) < 9 || sandH(x, z) < SEA + 0.35 || spots.some(([a, b]) => Math.hypot(x - a, z - b) < 2.6) || boulders.some(([a, b, rr]) => Math.hypot(x - a, z - b) < rr + 0.8)) continue;
        spots.push([x, z, p.nx, p.nz]); } }
    // the arrival (the owner, 2026-12-10: "amazed at the idyllic vacation spot when I walk out of that portal"): out of the portal facing the sea, the island dead ahead and clear,
    // the sunset on the left framed by a few palms, on the right the panel down by the water and the cabana in its own grove behind it
    for (const [x, z] of [[9, 20], [12.5, 23.5], [10.5, 26.5], [15, 19], [-16.5, 30.5], [-17.5, 27], [-19.5, 14], [-21, 18], [-20, 22.5], [-17, 12], [-23.5, 16]]) {
      if (spots.some(([a, b]) => Math.hypot(x - a, z - b) < 2.2) || sandH(x, z) < SEA + 0.35) continue; spots.push([x, z, 0.15 * Math.sign(x), 1]); }
    plantPalm = (x, z, nx, nz) => { const rr = rng(Math.floor(x * 131 + z * 71) >>> 0), H = 6.5 + rr() * 6, lean = 0.12 + rr() * 0.3, la = Math.atan2(nz, nx) + (rr() - 0.5) * 1.2, lx = Math.cos(la), lz = Math.sin(la);
      const y0 = ground(x, z), tree = new THREE.Group(); tree.position.set(x, y0 - 0.15, z); root.add(tree);
      const at = (t) => new THREE.Vector3(lx * lean * H * Math.pow(t, 1.7), H * t, lz * lean * H * Math.pow(t, 1.7)); // a trunk curving up out of its lean
      { const S = 40, R = 10, P = [], C = [], I = []; for (let j = 0; j <= S; j++) { const t = j / S, c = at(t), d = at(Math.min(1, t + 0.01)).sub(at(Math.max(0, t - 0.01))).normalize(), a = new THREE.Vector3(0, 0, 1).cross(d).normalize(), b = d.clone().cross(a);
          const ring = 0.5 + 0.5 * Math.cos(t * H * 2 * PI * 2.6), rad = (0.24 - 0.09 * t + 0.1 * Math.max(0, 1 - t * 9)) * (1 - 0.07 * ring), sh = 0.62 + 0.2 * ring + 0.06 * Math.sin(j * 3.1);
          for (let i = 0; i <= R; i++) { const u = i / R * 2 * PI, o = a.clone().multiplyScalar(Math.cos(u) * rad).add(b.clone().multiplyScalar(Math.sin(u) * rad)); P.push(c.x + o.x, c.y + o.y, c.z + o.z); C.push(0.42 * sh, 0.34 * sh, 0.25 * sh); } }
        for (let j = 0; j < S; j++) for (let i = 0; i < R; i++) { const a = j * (R + 1) + i; I.push(a, a + 1, a + R + 1, a + 1, a + R + 2, a + R + 1); }
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); tree.add(new THREE.Mesh(g, barkM)); }
      const crown = new THREE.Group(); crown.position.copy(at(1)); tree.add(crown); const fronds = [];
      const nf = 13 + Math.floor(rr() * 5); for (let i = 0; i < nf; i++) { const dead = i >= nf - 2 && rr() < 0.7, piv = new THREE.Group(); piv.rotation.y = i * 2.4 + rr() * 0.3; // golden-angle spread
        const tilt = new THREE.Group(); tilt.rotation.z = dead ? -0.6 : 0.55 - (i / nf) * 0.75 + (rr() - 0.5) * 0.2; piv.add(tilt); const m = new THREE.Mesh(frondGeo(dead ? 2.4 : 3.2 + rr() * 1.4, dead, rr), leafM); tilt.add(m); crown.add(piv);
        fronds.push({ tilt, base: tilt.rotation.z, ph: rr() * 6.3, sp: 1.3 + rr() * 0.9, amp: dead ? 0.03 : 0.045 + rr() * 0.03 }); }
      for (let i = 0; i < 3 + Math.floor(rr() * 4); i++) { const a = rr() * 2 * PI, nut = new THREE.Mesh(new THREE.SphereGeometry(0.13 + rr() * 0.03, 8, 6), nutM); nut.position.set(Math.cos(a) * 0.2, -0.22 - rr() * 0.12, Math.sin(a) * 0.2); crown.add(nut); }
      { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.45, 9), bootM); g.position.y = -0.1; crown.add(g); } // the boot of old leaf bases under the crown
      palms.push({ tree, crown, fronds, lx, lz, H, ph: rr() * 6.3 }); boulders.push([x, z, 0.38]); };
    for (const [x, z, nx, nz] of spots) plantPalm(x, z, nx, nz); }
  // ---- the glass panel: a dark plinth on the sand, a pane of clear glass standing in its slot, the game on the glass (its black is the glass: you see the world through it)
  const pg = new THREE.Group(); pg.position.set(panel.x, panel.y, panel.z); pg.rotation.y = panel.yaw; root.add(pg);
  { const dark = new THREE.MeshStandardMaterial({ color: 0x24262b, roughness: 0.5, metalness: 0.3, envMapIntensity: 1 }), base = new THREE.Mesh(new THREE.BoxGeometry(PB.w, PB.h, PB.d), dark); base.position.y = PB.h / 2; pg.add(base);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(PB.w - 0.3, 0.06, PB.d - 0.24), new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.4, metalness: 0.4 })); lip.position.y = PB.h + 0.03; pg.add(lip);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(GL.w + 0.04, 0.02, 0.1), new THREE.MeshBasicMaterial({ color: 0x050506 })); slot.position.y = PB.h + 0.065; pg.add(slot);
    const edgeM = new THREE.MeshStandardMaterial({ color: 0x9fd6e0, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.55, envMapIntensity: 2 }), T = 0.045;
    for (const [w, h, x, y] of [[GL.w, T, 0, GL.y0 + GL.h - T / 2], [T, GL.h - T, -GL.w / 2 + T / 2, GL.y0 + (GL.h - T) / 2], [T, GL.h - T, GL.w / 2 - T / 2, GL.y0 + (GL.h - T) / 2]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, T), edgeM); e.position.set(x, y, 0); e.renderOrder = 5; pg.add(e); } }
  const glassM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, uArt: { value: null }, uOn: { value: 0 }, uGame: { value: new THREE.Vector4(GAME.w / GL.w, GAME.h / GL.h, (GAME.y - GL.y0) / GL.h, 0) } },
    vertexShader: "varying vec2 vUv; varying vec3 vW, vN; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: COMMON + `uniform sampler2D uArt; uniform float uOn; uniform vec4 uGame; varying vec2 vUv; varying vec3 vW, vN;
      void main() { vec2 t = vec2((vUv.x - .5) / uGame.x + .5, (vUv.y - uGame.z) / uGame.y + .5); vec3 g = vec3(0.);
        if (uOn > .5 && t.x > 0. && t.x < 1. && t.y > 0. && t.y < 1.) { vec2 px = t * vec2(224., 288.) - .5, f = fract(px), w = clamp(fwidth(px), 1e-4, 1.); f = clamp((f - .5) / w + .5, 0., 1.); /* (sharp texels, blended only across their edges; measured from texel centres: from their corners every texel was half its neighbour's, and the dots read as plusses) */ g = pow(texture2D(uArt, (floor(px) + .5 + f) / vec2(224., 288.)).rgb, vec3(2.2)); }
        float L = max(g.r, max(g.g, g.b)), on = smoothstep(.015, .09, L); vec3 V = normalize(cameraPosition - vW), n = normalize(vN) * (gl_FrontFacing ? 1. : -1.); float F = .03 + .97 * pow(1. - abs(dot(V, n)), 5.);
        vec3 r = reflect(-V, n); vec3 refl = sky(normalize(vec3(r.x, abs(r.y) + .002, r.z)));
        float rim = max(smoothstep(.035, 0., min(vUv.x, 1. - vUv.x) * 2.36), smoothstep(.03, 0., (1. - vUv.y) * 2.95)); /* (the glass shows a little more toward its edges) */
        vec3 glass = vec3(.32, .62, .78) * .06 + refl * F; float ga = .05 + .12 * rim + F * .55;
        vec3 c = mix(glass, g * 1.05 + refl * F * .15, on); /* (1.05, was 2.4: brighter went over the bloom's threshold and the tone curve, washing the colours out; the owner) */ float a = mix(ga, .97, on); gl_FragColor = vec4(c, a); }` });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(GL.w, GL.h), glassM); pane.position.set(0, GL.y0 + GL.h / 2, 0); pane.renderOrder = 6; pg.add(pane);
  // ---- further out: the pier, its boat, the island and its jetty (beachboat.js); the cabana (beachcabana.js)
  let floor = null; const cliffOut = (x, z) => { const p = nearLine(x, z); return (x - p.x) * p.nx + (z - p.z) * p.nz; };
  const X = { U, COMMON, hz, sandH, waterH, plantPalm, boulders, fbm2, N2, rockM, cliffOut, free: (x, z) => free(x, z), floorAt: (x, z) => floor(x, z), time: () => T, day: () => day }, extras = makeExtras(root, X), cab = makeCabana(root, X), museum = (MUSEUM_BUILT ? makeMuseumBuilt : makeMuseum)(root, X);
  // ---- walking here (local coordinates): the sand, a little way into the shallows, never into the rock; the portal's step
  const nearLine = (x, z) => { let best = null, d = 1e9; for (let i = 0; i < cliffLine.length; i += 2) { const p = cliffLine[i], q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; best = i; } } for (let i = Math.max(0, best - 2); i <= Math.min(cliffLine.length - 1, best + 2); i++) { const p = cliffLine[i], q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; best = i; } } return cliffLine[best]; };
  const toPanel = (x, z) => { const dx = x - panel.x, dz = z - panel.z; return [dx * panel.nz - dz * panel.nx, dx * panel.nx + dz * panel.nz]; }; // (across it, out from its face)
  const R = 0.26, onStep = (x, z) => Math.abs(x) < RI + 0.8 && z > -0.45 && z < 1.55;
  function free(x, z) { for (const e of [extras, cab, museum]) { const q = e.walk(x, z); if (q !== null) return q; } if (z < -30 || (z < 150 && (x < -186 || x > 132))) return false; /* (the decks and the cabana first; beyond the headlands only the island) */ if (onStep(x, z)) return z > (Math.abs(x) < RI - 0.4 ? 0.12 : 0.35); /* (into the frame's mouth, where the portal takes you back) */
    const p = nearLine(x, z), out = (x - p.x) * p.nx + (z - p.z) * p.nz, foot = ground(p.x, p.z); if (out < cliffDisp(p.s, foot + 0.6, foot, cliffTop(p.s, p.x), 0) * (1 - portalFlat(p.s, foot + 0.6, foot)) + 0.6 + R) return false;
    if (sandH(x, z) < SEA - 0.55) return false; for (const [bx, bz, br] of boulders) if (Math.hypot(x - bx, z - bz) < br + R) return false;
    const [u, w] = toPanel(x, z); if (Math.abs(u) < PB.w / 2 + R && Math.abs(w) < PB.d / 2 + R) return false; return true; }
  floor = (x, z) => { if (extras.boating) return extras.eyeY - 1.66; for (const e of [extras, cab, museum]) { const q = e.floor(x, z); if (q !== null) return q; } return onStep(x, z) ? PF.y0 : Math.max(sandH(x, z), SEA - 0.55); };
  // ---- what's asked of it each frame
  // ---- the day's clock (DAY seconds round; reset to the arrival's sunset each trip: arrive()); ?t=<minutes> starts that far in (for looking: ?beach&t=45 is about midnight)
  const day = (() => { let D = 0, lastE = 9, lastM = 9; const sun = new THREE.Vector3(), moon = new THREE.Vector3(), q = new URLSearchParams(location.search), t0 = q.has("t") ? +q.get("t") * 60 || 0 : 0;
    const lampV = new THREE.Vector3(), RATES = [0, 0.25, 0.5, 1, 2, 4, 8, 16, 32, 64, 128]; let ri = 3, since = 9; // (the day's speed: keypad - / +, the owner's secret; kept between trips, a reload is 1)
    const api = { get t() { return D; }, night: 0, lamps: 1, get rate() { return RATES[ri]; }, speed(d) { ri = clamp(ri + d, 0, RATES.length - 1); return RATES[ri]; }, arrive() { D = t0; lastE = 9; this.frame(0); },
      frame(dt) { D += dt * RATES[ri]; since += dt; const ph = PH0 + 2 * PI * D / DAY; skyDir(ph, sun); skyDir(ph - PI + MOON_LAG, moon); const e = sun.y, P = palette(e); U.uSun.value.copy(sun); U.uMoon.value.copy(moon);
        for (const k in P) { const u = U["u" + k[0].toUpperCase() + k.slice(1)]; if (u && Array.isArray(P[k])) u.value.set(...P[k]); }
        const mk = sm(-0.05, 0.03, moon.y) * sm(0.0, -0.2, e); U.uMoonK.value = sm(-0.03, 0.02, moon.y) * (0.35 + 0.65 * sm(0.04, -0.12, e)); U.uStar.value.set(...P.star); U.uMoonC.value.set(0.45, 0.56, 1).multiplyScalar(0.12 * mk); // (the moon's light: only once the sun's well down)
        sunL.position.copy(sun).multiplyScalar(100); sunL.intensity = 1; sunL.color.setRGB(...P.sunC); moonL.position.copy(moon).multiplyScalar(100); moonL.intensity = 0.15 * mk;
        this.night = sm(-0.02, -0.2, e); this.lamps = sm(0.14, 0.08, e); this.e = e;
        { const L = U.uLamps.value, k = this.lamps * (0.25 + 0.75 * this.night); extras.lampAt.forEach((p, i) => L[i].set(p.x + OFF.x, p.y, p.z + OFF.z, k)); cab.flame.getWorldPosition(lampV); L[6].set(lampV.x, lampV.y, lampV.z, 0.35 * (0.3 + 0.7 * this.night)); } // (the lamps' reflections and pools: sea and sand)
        if ((Math.abs(e - lastE) > 0.006 || Math.abs(moon.y - lastM) > 0.02) && (since > 0.25 || lastE === 9)) { since = 0; lastE = e; lastM = moon.y; probe(sun, P); } } }; return api; })(); day.arrive();
  let T = 0; const api = { scene, root, OFF, free, floor: (x, z) => floor(x, z), panel: pane, seats: [...extras.seats, ...cab.seats], boat: extras,
    get boating() { return extras.boating; }, atBoat: (me) => extras.near(me.x - OFF.x, me.z - OFF.z, me.yaw), board: (me) => extras.board(me, OFF), toIsland: (me) => { extras.toIsland(me, OFF); me.y = floor(me.x - OFF.x, me.z - OFF.z); }, toMuseum: (me) => { extras.toIsland(me, OFF); const st = museum.start || { x: me.x - OFF.x, z: me.z - OFF.z, yaw: me.yaw }; Object.assign(me, { x: st.x + OFF.x, z: st.z + OFF.z, yaw: st.yaw, pitch: st.pitch ?? 0.1 }); me.y = floor(st.x, st.z); }, // (?museum: on the plaza facing the steps; the boat at the jetty below) getOut: (me) => extras.getOut(me, OFF), canGetOut: () => !!extras.spotOut(OFF), steer: (dt, k, me) => extras.steer(dt, k, me, OFF), get boatTips() { return extras.boat.tips; },
    boatSound: () => extras.sound(), fall: fallFx.at, waterDist(x, z) { /* how far from the surf (for its loudness): from the sand, to the water's edge; out at sea, past where the waves break (~18 m out), counted 2.4x, so they fade within ~50 m (out in the boat the surf was at full volume: the owner); the island only laps */ const sh = shoreZ(x), home = z < sh ? sh - z : 2.4 * Math.max(0, z - sh - 18), isle = 2.4 * Math.abs(Math.hypot(x - ISLE.x, z - ISLE.z) - ISLE.R) + 40; return Math.min(isle, home); }, glass: glassM, spawn: { x: 0, z: 2.6, yaw: PI / 2 }, sun: U.uSun.value, day, arrive: () => day.arrive(),
    backThrough: (x, z) => Math.abs(x) < RI - 0.5 && z < 0.4, // (walked back into the frame's mouth)
    aim(x, z, eye) { const dx = panel.x - x, dz = panel.z - z; return { yaw: Math.atan2(dz, dx), pitch: Math.atan2(panel.y + GAME.y - eye, Math.hypot(dx, dz)) }; }, // (the look that centres the game: playing from a seat, lying back, its top was out of view)
    atPanel(x, z, yaw, far = 9.5) { const [u, w] = toPanel(x, z); if (w < 0.3 || w > far || Math.abs(u) > 4.6) return false; /* (far: further from a seat, the cabana's daybed and loungers: the owner, 2026-12-10, "how perfect") */ return Math.cos(Math.atan2(panel.z - z, panel.x - x) - yaw) > 0.55; },
    waves: (x) => ({ run: runup(x, T), phase: ((T / PERIOD + jit(x)) % 1 + 1) % 1, shore: shoreZ(x) }), get time() { return T; },
    setGame(tx) { glassM.uniforms.uArt.value = tx; glassM.uniforms.uOn.value = tx ? 1 : 0; },
    frame(dt, camera) { T += dt; { const gust = 0.55 + 0.45 * Math.sin(T * 0.21) * Math.sin(T * 0.13 + 1.7); // the breeze off the sea (toward -z), gusts rolling along the beach
        for (const p of palms) { const g = gust * (0.8 + 0.2 * Math.sin(T * 0.5 - p.tree.position.x * 0.03)), w = g * (0.012 + 0.006 * Math.sin(T * 0.9 + p.ph)) + 0.004 * Math.sin(T * 1.7 + p.ph * 2);
          p.tree.rotation.x = -w; p.tree.rotation.z = 0.35 * w * Math.sin(T * 0.4 + p.ph); p.crown.rotation.x = -w * 2.5; p.crown.rotation.z = 0.02 * g * Math.sin(T * 0.8 + p.ph);
          for (const f of p.fronds) f.tilt.rotation.z = f.base + f.amp * g * Math.sin(T * f.sp + f.ph) + 0.4 * f.amp * Math.sin(T * f.sp * 2.7 + f.ph * 3); } } U.uT.value = T; day.frame(dt); fallFx.frame(T); extras.frame(dt); cab.frame(dt, T); museum.frame(dt); vortex.material.uniforms.uT.value = T; skyBox.position.copy(camera.position); pglow.material.opacity = 0.3 + 0.06 * Math.sin(T * 2.3); } };
  return api;
}
