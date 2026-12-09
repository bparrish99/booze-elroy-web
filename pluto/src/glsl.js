// Shared by everything drawn: the sky, the light, the haze, the rover's headlights and its long shadow.
import { SUN_ELEV } from "./world.js";
const f = (x) => x.toFixed(6);
export const COMMON = /* glsl */`
precision highp float; precision highp sampler2D;
const vec3 SUN = vec3(${f(Math.cos(SUN_ELEV))}, ${f(Math.sin(SUN_ELEV))}, 0.0);
const vec3 SUNC = vec3(1.0, 0.965, 0.9) * 2.6;
uniform vec4 uLampP; uniform vec3 uLampD;       // the headlights: where (w: how bright), which way
uniform vec4 uHat; // the helmet lamp, at your eyes: which way (w: how bright)
uniform float uHz; // how thick the haze is where you are: 1 on the ground, thinner as you climb
float gLamp = 1.0; uniform mat4 uRoverInv; uniform float uGlow;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 skyCol(vec3 d) { // a thin blue haze: bright and warm along the horizon under the sun, deep blue away from it
  float y = max(d.y, 0.0), s = dot(normalize(d.xz + 1e-5), vec2(1.0, 0.0)) * 0.5 + 0.5, c = max(dot(d, SUN), 0.0);
  vec3 col = mix(vec3(0.0016, 0.0026, 0.0062), vec3(0.0055, 0.0115, 0.026), exp(-y * 3.2)) * (0.75 + 0.8 * s);
  col += vec3(0.026, 0.045, 0.078) * exp(-y * 9.0) * (0.25 + 0.9 * s * s);
  col += vec3(0.42, 0.40, 0.33) * exp(-y * 34.0) * (0.10 + 1.1 * pow(s, 5.0));
  col += vec3(0.16, 0.15, 0.135) * pow(c, 14.0) * 0.16 + vec3(0.5, 0.47, 0.42) * pow(c, 160.0) * 0.26;
  return col;
}
vec3 hazed(vec3 col, vec3 rel) { // distance: the ground sinks into the horizon's glow
  float d = length(rel); vec3 v = rel / d;
  float k = 1.0 - exp(-pow(d * uHz / 2700.0, 1.35)), s = max(dot(normalize(v.xz), vec2(1.0, 0.0)), 0.0);
  return mix(col, skyCol(normalize(vec3(v.x, 0.012 + max(v.y, 0.0), v.z))) * 0.8, k) + vec3(0.02, 0.022, 0.024) * pow(s, 6.0) * (1.0 - exp(-d / 500.0)) * uHz;
}
vec3 lamps(vec3 rel, vec3 n, vec3 alb) {
  vec3 hat = vec3(0.0); if (uHat.w > 0.0) { float d = length(rel); vec3 v = rel / max(d, 1e-3); float c = max(dot(v, uHat.xyz), 0.0); hat = alb * vec3(1.0, 0.9, 0.74) * uHat.w * (pow(c, 22.0) + 0.16 * c * c) * (0.2 + 0.8 * max(dot(n, -v), 0.0)) * 7.5 / (11.0 + d * 1.2 + d * d * 0.06); }
  if (uLampP.w <= 0.0) return hat;
  vec3 l = uLampP.xyz - rel; float d = length(l); l /= d;
  vec3 a = normalize(uLampD), r = normalize(cross(a, vec3(0.0, 1.0, 0.0)));
  vec3 b1 = normalize(a + r * 0.13), b2 = normalize(a - r * 0.13);
  float c = pow(max(dot(-l, b1), 0.0), 26.0) + pow(max(dot(-l, b2), 0.0), 26.0);
  return hat + gLamp * alb * vec3(1.0, 0.86, 0.62) * uLampP.w * c * (0.25 + 0.75 * max(dot(n, l), 0.0)) * 26.0 / (14.0 + d * 1.2 + d * d * 0.045);
}
float roverShade(vec3 rel) { // the rover between here and the sun: its body, mast and wheels, as simple solids
  vec3 o = (uRoverInv * vec4(rel, 1.0)).xyz; if (dot(o, o) > 1600.0) return 1.0;
  vec3 d = mat3(uRoverInv) * SUN, i = 1.0 / d, a, b, t0, t1; float s = 1.0, e = 0.02;
  a = (vec3(-1.05, 0.62, -0.62) - o) * i; b = (vec3(1.05, 1.12, 0.62) - o) * i; t0 = min(a, b); t1 = max(a, b);
  s *= 1.0 - smoothstep(-0.01, 0.05, min(t1.x, min(t1.y, t1.z)) - max(max(t0.x, t0.y), max(t0.z, e)));
  a = (vec3(0.7, 1.1, -0.06) - o) * i; b = (vec3(0.82, 1.95, 0.06) - o) * i; t0 = min(a, b); t1 = max(a, b);
  s *= 1.0 - smoothstep(-0.01, 0.05, min(t1.x, min(t1.y, t1.z)) - max(max(t0.x, t0.y), max(t0.z, e)));
  for (int k = 0; k < 6; k++) { vec3 c = vec3(float(k / 2) * 1.1 - 1.1, 0.34, (k % 2 == 0) ? 0.86 : -0.86) - o; float t = dot(c, d); if (t > 0.05) s *= smoothstep(0.30, 0.38, length(c - d * t)); }
  return s;
}
vec3 light(vec3 rel, vec3 n, vec3 alb, float rough, float lit, float ao) {
  vec3 v = -normalize(rel), hv = normalize(v + SUN);
  float nl = max(dot(n, SUN), 0.0), nv = max(dot(n, v), 0.04), nh = max(dot(n, hv), 0.0), vh = max(dot(v, hv), 0.0);
  float a2 = rough * rough, q = nh * nh * (a2 - 1.0) + 1.0, D = a2 / (3.14159 * q * q);
  float k = rough * 0.5, G = 1.0 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k) * 4.0), F = 0.045 + 0.955 * pow(1.0 - vh, 5.0);
  vec3 c = SUNC * lit * nl * (alb * 0.95 + min(D * G * F, 14.0));
  vec3 sky = vec3(0.022, 0.030, 0.044) * (0.55 + 0.45 * n.y) + vec3(0.05, 0.048, 0.042) * max(dot(n, normalize(vec3(1.0, 0.12, 0.0))), 0.0) + vec3(0.020, 0.021, 0.023) * max(0.3 - n.y, 0.0);
  return c + alb * sky * ao * 1.5 + lamps(rel, n, alb);
}`;
