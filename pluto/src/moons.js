import * as THREE from "three";
import { SUN_ELEV } from "./world.js";
import { STARV } from "./sky.js";
// Pluto's four small moons (the owner, 2026-12-07: a nod to a friend ready to "talk accuracy"), where they really are at the player's
// date: fitted to two years of JPL Horizons positions (plu060), within a degree. They go round in Charon's plane, slower than
// Pluto turns, so they drift back across the sky along one line through Charon, behind it now and then, and some are always down.
// Just points, as they'd look: Nix and Hydra about as bright as Sirius when full, Kerberos and Styx ordinary stars; lit by the sun in phases
// [name, km from the middle of the system, radians ahead of Charon on 2026-12-07 0h, radians a day, brightness]
const MOONS = [["Styx", 42409, 3.3435, -0.672075, 0.95], ["Nix", 48689, 0.8985, -0.730915, 2.4], ["Kerberos", 57751, 4.1276, -0.788386, 0.8], ["Hydra", 64721, 1.6384, -0.819238, 2.2]];
const EPOCH = Date.UTC(2026, 11, 7), PLUTO = 2126; // (km from Pluto to that middle)
const CH = new THREE.Vector3(0.8, 0.165, -0.56).normalize(), SUN = new THREE.Vector3(Math.cos(SUN_ELEV), Math.sin(SUN_ELEV), 0);
const rise = new THREE.Vector3(0, 1, 0).addScaledVector(CH, -CH.y).normalize(), side = rise.clone().cross(CH), AHEAD = rise.multiplyScalar(0.82).addScaledVector(side, 0.572).normalize(); // (the line's slant: up from Charon, away from the sun)
export function moonsAt(ms) {
  return MOONS.map(([name, r, a0, w, b]) => {
    const a = a0 + w * (ms - EPOCH) / 864e5, d = new THREE.Vector3().addScaledVector(CH, r * Math.cos(a) + PLUTO).addScaledVector(AHEAD, r * Math.sin(a)).normalize();
    return { name, d, km: r, b: d.angleTo(CH) < 0.053 ? 0 : b * Math.sqrt((1 - d.dot(SUN)) / 2) }; // (the lit part we'd see; nothing while behind Charon)
  });
}
export function makeMoons(shared) {
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(12), 3)); geo.setAttribute("b", new THREE.BufferAttribute(new Float32Array(4), 1));
  const place = () => { moonsAt(Date.now()).forEach((m, i) => { m.d.toArray(geo.attributes.position.array, i * 3); geo.attributes.b.array[i] = m.b; }); geo.attributes.position.needsUpdate = geo.attributes.b.needsUpdate = true; }; place(); setInterval(place, 60000);
  const p = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: shared, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: STARV + `uniform float uPx; attribute float b; out float vB; void main() { vB = uAir > 0.5 && uHigh > 60000.0 ? 0.0 : b * seen(position, 0.0, 0.15); gl_PointSize = (2.4 + 1.3 * b) * uPx; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * here(position) * 50.0, 1.0); }`,
    fragmentShader: `precision highp float; in float vB; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.98, 0.95) * vB * 1.5 * max(1.0 - r * r, 0.0), 1.0); }` }));
  p.frustumCulled = false; p.renderOrder = -8; return p;
}
