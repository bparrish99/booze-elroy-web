// The wheels at THE MOTEL turn (the owner, 2026-12-29: "The cars wheels don't spin ... I'm wondering if there's some magic you can do on it"): each rolls exactly as far as its car has gone, the front
// ones steer as it turns, and at speed a smear fades in over each: its own picture averaged all the way round, as your eye would, so spokes never flicker or seem to run backward.
// A kit's rolls: [{ x, y, z (its hub), r, front, parts: [{ g (round 0, 0, 0), m }] }]; an axle with a wheel at each end has z 0.
import * as THREE from "three";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pics = new Map();
/* a material's picture, to read colors from */
const pic = (m) => { const im = m.map && m.map.image; if (!im) return null; if (!pics.has(im)) { let d = null; try { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, 256, 256); d = x.getImageData(0, 0, 256, 256).data; } catch { /* (no picture: its plain color) */ } pics.set(im, d); } return pics.get(im); };
const N = 26, A = 90, S = 36;
function smear(roll, s) {
  const deep = new Float32Array(N * A).fill(-9), col = new Float32Array(N * A * 3), R = roll.r * 0.97, P = [0, 1, 2].map(() => new THREE.Vector3()), T = [0, 1, 2].map(() => new THREE.Vector2()), e = new THREE.Vector3(), f = new THREE.Vector3(), c = new THREE.Color(), uv = new THREE.Vector2();
  for (const { g, m } of roll.parts) { const a = g.attributes.position, u = g.attributes.uv, ix = g.index, n = ix ? ix.count : a.count, d = pic(m); if (m.map) m.map.updateMatrix();
    for (let i = 0; i < n; i += 3) { for (let k = 0; k < 3; k++) { const q = ix ? ix.getX(i + k) : i + k; P[k].fromBufferAttribute(a, q); if (u) T[k].fromBufferAttribute(u, q); } if (P[0].z * s < 0 && P[1].z * s < 0 && !roll.front && !roll.z) continue; e.subVectors(P[1], P[0]); f.subVectors(P[2], P[0]); e.cross(f); const area = e.length() / 2; if (area < 1e-9 || e.z * s < 0.12 * area * 2) continue;
      const n1 = clamp(Math.ceil(Math.sqrt(area) / 0.007), 2, 40); for (let p = 0; p <= n1; p++) for (let q = 0; q <= n1 - p; q++) { const b = p / n1, h = q / n1, w = 1 - b - h, x = P[0].x * w + P[1].x * b + P[2].x * h, y = P[0].y * w + P[1].y * b + P[2].y * h, z = (P[0].z * w + P[1].z * b + P[2].z * h) * s, r = Math.hypot(x, y) / R; if (r >= 1) continue; const at = Math.floor(r * N) * A + Math.floor((Math.atan2(y, x) / (2 * Math.PI) + 0.5) * A) % A; if (z <= deep[at]) continue; deep[at] = z;
        c.copy(m.color); if (d) { uv.set(T[0].x * w + T[1].x * b + T[2].x * h, T[0].y * w + T[1].y * b + T[2].y * h).applyMatrix3(m.map.matrix); const X = Math.floor((uv.x - Math.floor(uv.x)) * 255.9), Y = Math.floor((uv.y - Math.floor(uv.y)) * 255.9), o = (Y * 256 + X) * 4, C = new THREE.Color().setRGB(d[o] / 255, d[o + 1] / 255, d[o + 2] / 255, THREE.SRGBColorSpace); c.multiply(C); } c.toArray(col, at * 3); } } }
  const pos = [], cl = [], idx = [], ring = []; let far = -9; for (let i = 0; i < N; i++) { let z = -9, q = [0, 0, 0], k = 0; for (let j = 0; j < A; j++) { const o = i * A + j; if (deep[o] < -8) continue; k++; z = Math.max(z, deep[o]); for (let l = 0; l < 3; l++) q[l] += col[o * 3 + l]; } far = Math.max(far, z); ring.push({ z, c: q.map((v) => v / Math.max(k, A * 0.9)) }); }
  for (let i = 0; i < N; i++) if (ring[i].z < -8) ring[i] = { ...(ring[i - 1] || ring.find((q) => q.z > -8) || { z: far, c: [0, 0, 0] }) };
  for (let i = 0; i <= N; i++) { const a = ring[Math.max(0, i - 1)], b = ring[Math.min(N - 1, i)], z = Math.max(a.z, b.z) + 0.004; for (let j = 0; j < S; j++) { const t = j / S * 2 * Math.PI, r = i / N * R; pos.push(r * Math.cos(t), r * Math.sin(t), z * s); for (let l = 0; l < 3; l++) cl.push((a.c[l] + b.c[l]) / 2); if (i < N) { const k = (j + 1) % S, p = i * S + j, q = i * S + k, p2 = p + S, q2 = q + S; if (s > 0) idx.push(p, p2, q2, p, q2, q); else idx.push(p, q2, p2, p, q, q2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const blur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1, transparent: true, opacity: 0, depthWrite: false });
/* one car's wheels, hung on it */
export function mount(K, G) {
  const L = K.rolls || [], mat = blur.clone(), all = new THREE.Group(), W = L.map((r) => { r.smear ||= (r.z ? [Math.sign(r.z)] : [-1, 1]).map((s) => smear(r, s)); const hub = new THREE.Group(), spin = new THREE.Group(); hub.position.set(r.x, r.y, r.z); for (const p of r.parts) { const o = new THREE.Mesh(p.g, p.m); o.castShadow = true; spin.add(o); } hub.add(spin); const over = r.smear.map((g) => { const o = new THREE.Mesh(g, mat); o.renderOrder = 2; hub.add(o); return o; }); all.add(hub); return { r, hub, spin, over }; }); G.add(all);
  const fx = L.filter((r) => r.front), bx = L.filter((r) => !r.front), mean = (q) => q.reduce((a, r) => a + r.x, 0) / (q.length || 1), base = Math.max(1.5, mean(fx) - mean(bx)); let gone = Math.random() * 9, st = 0, want = 0, yaw = null, id = null;
  const fade = (k) => { mat.opacity = k; for (const w of W) for (const o of w.over) o.visible = k > 0.01; }; fade(0);
  return { mat,
    // dt; the car (its speed, whether it's backing, which trip)
    turn(dt, c) { if (c.id !== id) { id = c.id; yaw = null; } const ds = c.v * dt * (c.rev ? -1 : 1), now = G.rotation.y; gone += ds;
      if (yaw !== null && Math.abs(ds) > 0.002) { let d = (now - yaw) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; want = clamp(Math.atan(base * d / ds), -0.6, 0.6); } yaw = now; st += (want - st) * Math.min(1, dt * 5);
      for (const w of W) { w.spin.rotation.z = -(gone / w.r.r) % (2 * Math.PI); if (w.r.front) w.hub.rotation.y = st; } const k = clamp((Math.abs(c.v) - 4) / 7, 0, 1); fade(0.94 * k * k * (3 - 2 * k)); } };
}
