// Pluto from above (the owner, 2026-12-08: a starship). The ground you drive on is flat and repeats for ever; flying, it's wrapped round a small
// globe (RS: a Pluto an eighth the real size, so a climb takes a minute, not a day). The ship's place is a point round the globe's middle, in the launch
// pad's own directions; near the ground it's also a place on the flat map (the pad in the middle), and everything is drawn the way up it is there.
import * as THREE from "three";
import { RS, PAD, L, SUN_ELEV } from "./world.js";
import MAP from "./deep/globe.webp?url";
const f = (x) => x.toFixed(6), UP = new THREE.Vector3(0, 1, 0);
export const SUNV = new THREE.Vector3(Math.cos(SUN_ELEV), Math.sin(SUN_ELEV), 0);
export const CHARON = { at: new THREE.Vector3(0.8, 0.165, -0.56).normalize().multiplyScalar(RS * 9.8).add(new THREE.Vector3(0, RS, 0)), r: RS * 9.8 * 0.052 }; // (as big in the pad's sky as it always was)
// the map on the globe: NASA's (New Horizons; public domain), turned so the heart is in the sun (truly, with the sun and Charon where they are here, it would be in the dark)
const HEART = new THREE.Vector3(0.66, 0.52, 0.54).normalize(), POLE = new THREE.Vector3(-0.35, 0.55, -0.76).addScaledVector(HEART, 0).normalize();
export const MAPM = (() => { const lat = 20 * Math.PI / 180, e = POLE.clone().cross(HEART).normalize(), up = HEART.clone().cross(e).normalize(), north = up.clone().multiplyScalar(Math.cos(lat)).addScaledVector(HEART, Math.sin(lat)), mid = HEART.clone().multiplyScalar(Math.cos(lat)).addScaledVector(up, -Math.sin(lat)), east = north.clone().cross(mid); return new THREE.Matrix3().set(mid.x, mid.y, mid.z, east.x, east.y, east.z, north.x, north.y, north.z); })(); // (rows: the middle of the map, east, north)
export const heartDir = HEART;

// a point round the globe <-> the flat map
export function toFlat(P, o = {}) { const r = P.length(), h = Math.hypot(P.x, P.z), a = Math.atan2(h, P.y) * RS, k = h > 1e-9 ? a / h : 0; o.x = PAD.x + P.x * k; o.z = PAD.z + P.z * k; o.y = r - RS; o.d = a; return o; }
export function fromFlat(x, y, z, o = new THREE.Vector3()) { const dx = x - PAD.x, dz = z - PAD.z, d = Math.hypot(dx, dz), a = d / RS, s = d > 1e-9 ? Math.sin(a) / d : 0; return o.set(dx * s, Math.cos(a), dz * s).multiplyScalar(RS + y); }
const dir = new THREE.Vector3(); export function tilt(P, q) { return q.setFromUnitVectors(UP, dir.copy(P).normalize()); } // (the way up it is there)

export function airUniforms() {
  const map = new THREE.Texture(); map.wrapS = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; let asked = false;
  return { uAir: { value: 0 }, uHigh: { value: 0 }, uHz: { value: 1 }, uBend: { value: 1 / (2 * 1188300) }, uEye: { value: new THREE.Vector3(0, 1, 0) }, uL2P: { value: new THREE.Matrix3() }, uMapM: { value: MAPM }, uMap: { value: map }, uChar: { value: new THREE.Vector4(0, 9, 0, 0.5) }, uHole: { value: new THREE.Vector3(0, 0, 0) },
    load: () => { if (asked) return; asked = true; const i = new Image(); i.onload = () => { map.image = i; map.needsUpdate = true; }; i.src = MAP; } };
}
// the globe, for the shaders: uEye (the eye, globe radii from its middle), uHigh (metres up), uL2P (the way up here -> the pad's directions)
export const GLOBE = /* glsl */`
uniform float uAir, uHigh; uniform vec3 uEye; uniform mat3 uL2P, uMapM; uniform sampler2D uMap; uniform vec4 uChar;
float ballT(vec3 D) { float a = uHigh / ${f(RS)}, c = a * (2.0 + a), b = dot(uEye, D), q = b * b - c; return q < 0.0 || b > 0.0 ? -1.0 : c / (-b + sqrt(q)); } // (how far to the ground that way, in globe radii; -1: sky)
vec3 tri(vec3 n, float k) { vec3 w = n * n; return texture(uD1, n.yz * k).xyz * w.x + texture(uD1, n.zx * k + 0.31).xyz * w.y + texture(uD1, n.xy * k + 0.67).xyz * w.z; }
vec3 farGround(vec3 n, vec3 rel) { // n: straight up there (the pad's directions); rel: where it is from the eye (the way up here)
  vec3 m = uMapM * n; float lon = atan(m.y, m.x) / 6.2831853 + 0.5, lat = asin(clamp(m.z, -1.0, 1.0)) / 3.14159265 + 0.5;
  vec2 uv = vec2(lon, lat), gx = dFdx(uv), gy = dFdy(uv); gx.x -= floor(gx.x + 0.5); gy.x -= floor(gy.x + 0.5); // (no seam where the map's ends meet)
  vec3 c = textureGrad(uMap, uv, gx, gy).rgb, t = tri(n, 3.1), t2 = tri(n, 11.0), t3 = tri(n, 41.0);
  c = pow(max(c, 0.0), vec3(1.5)) * 1.05; c = mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 0.72); c = mix(vec3(0.30, 0.25, 0.21) * (1.0 + 0.45 * t.x + 0.35 * t2.x), c, smoothstep(-0.46, -0.36, m.z + 0.05 * t.x)); // (nobody has seen the far south)
  vec3 bump = vec3(t.y, t.z, -t.y) * 0.05 + vec3(t2.y, t2.z, -t2.y) * 0.10 + vec3(t3.y, t3.z, -t3.y) * 0.12; float flat_ = smoothstep(0.35, 0.5, c.r) * 0.6;
  vec3 N = normalize(n - bump * (1.0 - flat_)); float l = smoothstep(-0.03, 0.10, dot(n, SUN)) * max(dot(N, SUN), 0.0);
  vec3 far_ = c * (1.0 + 0.22 * t2.x + 0.2 * t3.x) * (SUNC * l * 0.5 + vec3(0.004, 0.006, 0.010));
  float k = (1.0 - smoothstep(3500.0, 24000.0, uHigh)) * smoothstep(0.80, 0.90, n.y); if (k <= 0.0) return far_;
  float h = length(n.xz); vec2 w = vec2(${f(PAD.x)}, ${f(PAD.z)}) + n.xz * (h > 1e-6 ? atan(h, n.y) / h : 1.0) * ${f(RS)};
  vec4 M = texture(uM, w / ${f(L)}); vec4 B = texture(uD1, w / ${f(L / 27)}); float sl = length(M.xy), fr = smoothstep(-0.35, 0.45, texture(uD1, w / ${f(L / 9)}).r + 0.6 * texture(uD1, w.yx / ${f(L / 23)}).r + (0.35 - sl) * 0.5);
  vec3 near_ = light(rel, normalize(vec3(-M.x - B.y * 0.3 * M.a, 1.0, -M.y - B.z * 0.3 * M.a)), mix(vec3(0.085, 0.088, 0.094), vec3(0.30, 0.31, 0.315), fr) * 0.95, 0.55, smoothstep(0.35, -0.35, M.b), 0.8);
  return mix(far_, near_, k);
}
`;
