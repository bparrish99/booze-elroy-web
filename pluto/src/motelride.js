// THE MOTEL's yellow car (the owner, 2026-12-29: "your pac-man car from the city scene should be parked outside your room. You should be able to drive it."): the city's own (citycar.js,
// carphys.js, citypit.js), lit by the motel's lamps instead of the street's. Where it may go is motel.js's drv(): the lot, the clearing, between the trees, and the road both ways.
import * as THREE from "three";
import { makeCar } from "./citycar.js";
export function makeRide(scene, { drivable, spot }) {
  const paint = (role, c, rough) => { const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(...c), roughness: Math.max(0.12, rough), metalness: role === 0 && c[0] > 0.4 ? 0.8 : 0, side: THREE.DoubleSide }); if (role === 2) Object.assign(m, { transparent: true, opacity: 0.55, depthWrite: false }); return m; };
  const ride = makeCar(scene, { paint, drivable, cars: [], carSize: [], spot });
  // the cockpit's lamps: one kept, always there and only turned down when you're out of the seat (a lamp that comes and goes makes every surface at the motel be made again: a freeze)
  const L = []; ride.group.traverse((o) => { if (o.isPointLight) L.push(o); }); const pit = L[0].parent, lamp = new THREE.PointLight(0xd8c8b0, 0, 3.2, 2); for (const l of L) l.parent.remove(l); lamp.position.copy(pit.position).add(new THREE.Vector3(-0.1, 0.2, 0.38)); pit.parent.add(lamp);
  const frame = ride.frame; ride.frame = (dt, k) => { frame(dt, k); lamp.intensity = ride.S.drive ? 0.9 : 0; }; return ride;
}
