// The portal's open face (a blue-white vortex in a hexagon), shared by both its ends: the hall on Charon (portal.js) and the beach beyond it (beach.js).
import * as THREE from "three";
const PI = Math.PI;
export const surfMat = (k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uOpen: { value: 0 }, uK: { value: k } }, vertexShader: "varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 vP; uniform float uT, uOpen, uK; float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { vec2 p = vP; float d = max(abs(p.y), 0.866 * abs(p.x) + 0.5 * abs(p.y)) / 0.866, r = length(p), a = atan(p.y, p.x); float edge = uOpen * 1.02; if (d > edge) discard;
        float sw = a + 1.6 / (r + 0.35) - uT * 0.6; vec2 q = vec2(cos(sw), sin(sw)) * r * 3.0; float f = n(q * 1.3 + uT * 0.4) * 0.5 + n(q * 2.7 - uT * 0.7) * 0.3 + n(q * 6.0 + uT) * 0.2; float rip = 0.5 + 0.5 * sin(r * 22.0 - uT * 5.0 + f * 4.0);
        vec3 c = mix(vec3(0.02, 0.12, 0.35), vec3(0.25, 0.75, 1.25), f) + vec3(0.2, 0.45, 0.7) * rip * 0.35 + vec3(0.9, 1.2, 1.5) * pow(f, 4.0) * 1.6; c += vec3(1.0, 1.4, 2.0) * smoothstep(0.75, 1.0, d) * 1.2; c += vec3(2.0, 2.4, 3.0) * exp(-pow((d - edge) * 18.0, 2.0)) * (1.0 - smoothstep(0.95, 1.0, uOpen) * 0.7);
        c += vec3(1.6, 1.9, 2.4) * exp(-r * 4.0) * 0.6; gl_FragColor = vec4(c * uK, 0.96); }` });
export const hexGeo = (rr) => { const sh = new THREE.Shape(Array.from({ length: 6 }, (_, i) => new THREE.Vector2(Math.cos(i * PI / 3) * rr, Math.sin(i * PI / 3) * rr))); return new THREE.ShapeGeometry(sh, 1); };
