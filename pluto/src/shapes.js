// The shapes everything indoors is made of (the bar, the hangar, the station): cut fine enough to hold their baked light.
import * as THREE from "three";
const PI = Math.PI;
export const geo = (pos, nor, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx); return g; };
export const sheet = (o, u, v, step = 0.09) => { // a flat piece: a corner, two edges; it faces u x v
  const lu = Math.hypot(...u), lv = Math.hypot(...v), a = Math.max(1, Math.round(lu / step)), b = Math.max(1, Math.round(lv / step)), n = new THREE.Vector3(...u).cross(new THREE.Vector3(...v)).normalize(), pos = [], nor = [], idx = [];
  for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { for (let k = 0; k < 3; k++) pos.push(o[k] + u[k] * i / a + v[k] * j / b); nor.push(n.x, n.y, n.z); if (i < a && j < b) { const p = j * (a + 1) + i, q = p + a + 1; idx.push(p, p + 1, q + 1, p, q + 1, q); } }
  return geo(pos, nor, idx);
};
export const box = (w, h, d, r = 0.008, step = 0.14, seg = 1) => { // a box with rounded edges, cut fine enough to hold its light
  r = Math.min(r, w / 2.01, h / 2.01, d / 2.01); const H = [w / 2, h / 2, d / 2], pos = [], nor = [], idx = [];
  const line = (half) => { const a = []; if (!r) { const n = Math.max(1, Math.round(2 * half / step)); for (let i = 0; i <= n; i++) a.push(-half + 2 * half * i / n); return a; } for (let i = 0; i < seg; i++) a.push(-half + r - r * Math.tan(PI / 4 * (1 - i / seg))); const m = half - r, n = Math.max(1, Math.round(2 * m / step)); for (let i = 0; i <= n; i++) a.push(-m + 2 * m * i / n); for (let i = 1; i <= seg; i++) a.push(m + r * Math.tan(PI / 4 * i / seg)); return a; };
  const L = H.map(line);
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const U = (ax + 1) % 3, V = (ax + 2) % 3, A = L[U], B = L[V], at = pos.length / 3;
    for (const b of B) for (const a of A) { const p = []; p[ax] = s * H[ax]; p[U] = a; p[V] = b; const c = p.map((x, k) => Math.max(-H[k] + r, Math.min(H[k] - r, x))), q = p.map((x, k) => x - c[k]), l = Math.hypot(...q) || 1; if (!r) { q.fill(0); q[ax] = s; } for (let k = 0; k < 3; k++) { pos.push(c[k] + q[k] / l * r); nor.push(q[k] / l); } }
    for (let j = 0; j < B.length - 1; j++) for (let i = 0; i < A.length - 1; i++) { const p = at + j * A.length + i, q = p + A.length; if (s > 0) idx.push(p, p + 1, q + 1, p, q + 1, q); else idx.push(p, q + 1, p + 1, p, q, q + 1); } }
  return geo(pos, nor, idx);
};
export const turned = (pts, n = 24) => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), n); g.deleteAttribute("uv"); return g; }; // (profile from the bottom up: it faces out)
export const tube = (pts, r, n = 40, closed = false, m = 8) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, "catmullrom", 0.35), n, r, m, closed); g.deleteAttribute("uv"); return g; };
export const ball = (r, a = 24, b = 16) => { const g = new THREE.SphereGeometry(r, a, b); g.deleteAttribute("uv"); return g; };
export const cut = (pts, depth, bevel = 0.006) => { const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 20 }); g.deleteAttribute("uv"); return g; };
