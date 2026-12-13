// The road from the base's rover garage to THE ELROY PROJECT (the owner, 2026-12-10: "a little road, or at least path marked with 'runway lights'"): a strip of
// packed ground that darkens Charon's own (multiplied over it, so its texture and light stay), two faint ruts, soft edges, and blue edge lights on short posts
// either side with a faint pool of light under each. In the base's frame; draped on the ground (charonground.js), a few cm above it.
import * as THREE from "three";
import { GARAGE } from "./basegeo.js";
import * as PG from "./portalgeo.js";
const V = (x, z) => new THREE.Vector2(x, z);
export function makeRoad(groundAt) {
  const g = new THREE.Group(), G = GARAGE, gx = (G.dx0 + G.dx1) / 2;
  const P = [V(gx, G.z1 + G.ramp), V(gx, G.z1 + 40), V(PG.HX, PG.TZ1 + 85), V(PG.HX, PG.TZ1 + 32)]; // (out of the garage's door, round, and straight into the bay's)
  const at = (t) => { const u = 1 - t; return P[0].clone().multiplyScalar(u * u * u).add(P[1].clone().multiplyScalar(3 * u * u * t)).add(P[2].clone().multiplyScalar(3 * u * t * t)).add(P[3].clone().multiplyScalar(t * t * t)); };
  const pts = [at(0)]; { let t = 0; while (t < 1) { let s = t + 0.001; while (s < 1 && at(s).distanceTo(pts[pts.length - 1]) < 1) s += 0.001; t = Math.min(1, s); pts.push(at(t)); } } for (let z = PG.TZ1 + 31; z >= PG.TZ1 + PG.GT + 0.3; z -= 1) pts.push(V(PG.HX, z)); // (a point every meter; the last 30 m straight at the bay's door)
  const W = 2.3, L = pts.length, across = [-1.3, -1, -0.82, -0.62, -0.42, 0, 0.42, 0.62, 0.82, 1, 1.3], pos = [], col = [], idx = [];
  const shade = (a, i) => { const e = Math.min(1, i / 4, (L - 1 - i) / 1.5), r = Math.abs(a); let k = r >= 1.3 ? 0 : r > 1 ? (1.3 - r) / 0.3 : 1; k *= e; let d = 0.34 * k; if (Math.abs(r - 0.62) < 0.05) d += 0.1 * k; return 1 - d; }; // (how much it darkens: soft edges, faded ends, two ruts)
  for (let i = 0; i < L; i++) { const p = pts[i], q = pts[Math.min(L - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), n = V(-q.y, q.x); for (const a of across) { const x = p.x + n.x * a * W, z = p.y + n.y * a * W; pos.push(x, groundAt(x, z) + 0.04, z); const c = shade(a, i); col.push(c, c * 0.995, c * 0.99); } }
  const A = across.length; for (let i = 0; i < L - 1; i++) for (let j = 0; j < A - 1; j++) { const a = i * A + j, b = a + A; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); rg.setIndex(idx);
  const road = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, premultipliedAlpha: true, blending: THREE.MultiplyBlending, depthWrite: false, side: THREE.DoubleSide })); road.renderOrder = -5; road.frustumCulled = false; g.add(road);
  // the edge lights: every 12 m on both sides, 0.7 m off the edge, none on the garage's ramp or in the bay's
  const spots = []; for (let i = 3; i < L - 6; i += 12) { const p = pts[i], q = pts[i + 1].clone().sub(pts[i - 1]).normalize(), n = V(-q.y, q.x); for (const s of [-1, 1]) { const x = p.x + n.x * s * (W * 1.3 + 0.7), z = p.y + n.y * s * (W * 1.3 + 0.7); spots.push([x, groundAt(x, z), z]); } }
  const N = spots.length, m4 = new THREE.Matrix4(), post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.06, 0.34, 8).translate(0, 0.17, 0), new THREE.MeshBasicMaterial({ color: 0x1a1c20 }), N), lamp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 12, 8).translate(0, 0.4, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.0, 2.6) }), N);
  const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex, color: new THREE.Color(0.05, 0.16, 0.42), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), N); pool.renderOrder = -4;
  spots.forEach(([x, y, z], i) => { m4.makeTranslation(x, y, z); post.setMatrixAt(i, m4); lamp.setMatrixAt(i, m4); m4.makeTranslation(x, y + 0.05, z); pool.setMatrixAt(i, m4); });
  for (const o of [post, lamp, pool]) { o.frustumCulled = false; g.add(o); }
  return g;
}
