// Energizers, far apart, each in sight of the last: the only hint of where to go. Drive through one and it's eaten.
import * as THREE from "three";
import { near } from "./world.js";
export const TRAIL = []; // off for now (the owner, 2026-12-06: found the rock without them). It was: [[6120, 5240], [5850, 5150], [5550, 4800], [5150, 4650], [4900, 4250]]
export function makeTrail(shared, ground) {
  const n = Math.max(1, TRAIL.length), pos = new Float32Array(n * 3), P = TRAIL.map(([x, z]) => ({ x, z, y: ground.height(x, z) + 1.9, on: 1 })), geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("on", new THREE.BufferAttribute(new Float32Array(n), 1));
  const u = { ...shared, uBeat: { value: 0 }, uFar: { value: 1 } }, mesh = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `uniform float uPx, uFar; attribute float on; out float vA; out float vNear; void main() { vec4 p = viewMatrix * vec4(position, 1.0); float d = -p.z, s = uFar * 2.6 / max(d, 0.5); vNear = smoothstep(6.0, 30.0, s); gl_PointSize = max(s, 9.0 * uPx); vA = on * smoothstep(1000.0, 500.0, length(position)); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `precision highp float; uniform float uBeat; in float vA, vNear; void main() { float r = length(gl_PointCoord - 0.5) * 2.0, ball = smoothstep(0.52, 0.46, r), glow = pow(max(1.0 - r, 0.0), 2.0); float far = exp(-r * r * 5.0); vec3 c = vec3(1.0, 0.80, 0.66); float sh = 0.55 + 0.45 * clamp(1.0 - r * r * 2.6, 0.0, 1.0); gl_FragColor = vec4(mix(vec3(1.7, 0.95, 0.6), c, vNear) * mix(1.0, mix(0.12, 1.25, uBeat) * sh, vNear * step(r, 0.5)), mix(far * uBeat, max(ball, glow * 0.45 * uBeat), vNear) * vA); }` })); mesh.frustumCulled = false;
  return { mesh, P, frame(t, cam, r) {
    let ate = false; const s = 0.5 + 0.5 * Math.sin(t * 2.2); u.uBeat.value = window.__beat ?? 0.1 + 0.9 * s * s * (3 - 2 * s); u.uFar.value = innerHeight * shared.uPx.value * 0.83 * (devicePixelRatio > 1 ? 1 : 1);
    P.forEach((p, i) => { const dx = near(p.x - r.x), dz = near(p.z - r.z); if (p.on && Math.hypot(dx, dz) < 3.2 && Math.abs(p.y - r.y - 1) < 4) { p.on = 0; ate = true; } pos[i * 3] = near(p.x - cam.x); pos[i * 3 + 1] = p.y - cam.y; pos[i * 3 + 2] = near(p.z - cam.z); geo.attributes.on.array[i] = p.on; });
    geo.attributes.position.needsUpdate = geo.attributes.on.needsUpdate = true; return ate;
  } };
}
