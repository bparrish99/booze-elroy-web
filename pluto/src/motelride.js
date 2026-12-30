// THE MOTEL's yellow car (the owner, 2026-12-29: "your pac-man car from the city scene should be parked outside your room. You should be able to drive it."): the city's own (citycar.js,
// carphys.js, citypit.js), lit by the motel's lamps instead of the street's. Where it may go is motel.js's drv(): the lot, the clearing, between the trees, and the road both ways.
import * as THREE from "three";
import { makeCar } from "./citycar.js";
// "That Pac car glows too much in the sun, whether you're in or outside it" (the owner, 2026-12-30): sunlit, the yellow went past white-bright and the picture's glow spilled off it. Its brightest is held under
// that now, eased, so in the shade and at night it is as it was
const EASE = 0.42, MOST = 0.72, tame = (m) => { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", `{ float b = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); if (b > ${EASE}) { float r = ${(MOST - EASE).toFixed(3)}; outgoingLight *= (${EASE} + r * (1.0 - exp(-(b - ${EASE}) / r))) / b; } }
#include <opaque_fragment>`); }; m.customProgramCacheKey = () => "pacpaint"; };
export function makeRide(scene, { drivable, spot, ground }) {
  const paint = (role, c, rough) => { const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(...c), roughness: Math.max(0.12, rough), metalness: role === 0 && c[0] > 0.4 ? 0.8 : 0, side: THREE.DoubleSide }); if (role === 2) Object.assign(m, { transparent: true, opacity: 0.55, depthWrite: false }); if (role === 1) tame(m); return m; };
  const ride = makeCar(scene, { paint, drivable, cars: [], carSize: [], spot });
  // the cockpit's lamps: one kept, always there and only turned down when you're out of the seat (a lamp that comes and goes makes every surface at the motel be made again: a freeze)
  const L = []; ride.group.traverse((o) => { if (o.isPointLight) L.push(o); }); const pit = L[0].parent, lamp = new THREE.PointLight(0xd8c8b0, 0, 3.2, 2); for (const l of L) l.parent.remove(l); lamp.position.copy(pit.position).add(new THREE.Vector3(-0.1, 0.2, 0.38)); pit.parent.add(lamp);
  // the headlights' light on the ground: laid over it bump by bump, and gone before its end. (In the city it is one flat sheet; here, where the ground rises, that went under: "The car's headlights end in a straight line", the owner, 2026-12-30)
  let pool = null; ride.group.traverse((o) => { if (o.isMesh && o.material.uniforms && o.material.uniforms.uK) pool = o; }); const PN = 40, PM = 12; pool.geometry = new THREE.PlaneGeometry(32, 14, PN, PM).rotateX(-Math.PI / 2).translate(18, 0.02, 0); pool.frustumCulled = false;
  Object.assign(pool.material, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fragmentShader: pool.material.fragmentShader.replace("exp(-x * 0.16)", "0.55 * smoothstep(0.034, 0.24, 1.0 / max(x, 0.5))").replace("w = 0.75 + x * 0.32", "w = min(0.75 + x * 0.32, 6.6)") /* (evenly to nothing as the eye sees it: fading by the meter, all of it fell in a thin line far off) */ });
  const drape = () => { const S = ride.S; if (!S.drive || pool.material.uniforms.uK.value < 0.01) return; const p = pool.geometry.attributes.position, c = Math.cos(S.yaw), s = Math.sin(S.yaw); for (let j = 0; j <= PM; j++) { let was = S.y; for (let i = 0; i <= PN; i++) { const n = j * (PN + 1) + i, x = p.getX(n), z = p.getZ(n), g = ground(S.x + x * c - z * s, S.z + x * s + z * c); if (g !== null && g !== undefined && Math.abs(g - was) < 1.2) was = g; /* (under a wall: as it was just before it) */ p.setY(n, was - S.y + 0.04); } } p.needsUpdate = true; };
  const frame = ride.frame; ride.frame = (dt, k) => { frame(dt, k); lamp.intensity = ride.S.drive ? 0.9 : 0; drape(); }; return ride;
}
