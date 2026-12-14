// Putting shapes down: what the hangar (deepgeo.js) and the station (stationgeo.js) are built with. Straight-edged, unlike the bar's (nothing sags here).
import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
export function makeKit(first) {
  const K = { parts: [], solid: [], lights: [], rooms: [], room: first };
  K.add = (g, mat, o = {}) => {
    if (!g.index) g = mergeVertices(g, 1e-5); g = g.clone(); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...(o.at || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.turn || [0, 0, 0]), "YXZ")), new THREE.Vector3(...(o.size || [1, 1, 1]))));
    const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), col = new Float32Array(p.count * 3), t = o.tint || [1, 1, 1], k = o.off ?? (K.parts.length * 0.377) % 1 * 4;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)), q = b >= a && b >= c ? [x, z] : a >= c ? [z, y] : [x, y]; uv[i * 2] = q[0] + k; uv[i * 2 + 1] = q[1] + (o.off ?? k * 0.61); col.set(o.cols && g.attributes.color ? [0, 1, 2].map((j) => t[j] * g.attributes.color.getComponent(i, j)) : t, i * 3); }
    if (o.uv) { const [u, v, w, h] = o.uv, bx = o.uvAxes || ["x", "y"], get = (i, s) => p["get" + s.toUpperCase()](i); let X = [1e9, -1e9], Y = [1e9, -1e9]; for (let i = 0; i < p.count; i++) { const a = get(i, bx[0]), b = get(i, bx[1]); X = [Math.min(X[0], a), Math.max(X[1], a)]; Y = [Math.min(Y[0], b), Math.max(Y[1], b)]; } for (let i = 0; i < p.count; i++) { const a = (get(i, bx[0]) - X[0]) / (X[1] - X[0]); uv[i * 2] = u + w * a; uv[i * 2 + 1] = v + h * (get(i, bx[1]) - Y[0]) / (Y[1] - Y[0]); } }
    if (mat === "cab") for (let i = 0; i < p.count; i++) if (Math.abs(n.getZ(i)) < 0.5) uv.set([0.03, 0.97], i * 2);
    if (o.uvOwn && g.attributes.uv) uv.set(g.attributes.uv.array); // (a picture card brings its own)
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); K.parts.push({ g, mat, who: o.who || "", tint: t, room: o.room || K.room, ghost: !!o.ghost }); return g;
  };
  K.block = (x0, z0, x1, z1, turned) => K.solid.push(turned ? [x0, z0, x1, z1, turned] : [x0, z0, x1, z1]); /* (turned: the true shape of something standing at an angle, [middle x, z, along x, z, half length, half depth]; place.js free) */ K.walk = (...r) => K.rooms.push(r);
  K.bulb = (x, y, z, c, r = 0.06, group = 0) => K.lights.push({ at: [x, y, z], r, c, group }); K.panel = (o, u, v, c, group = 0) => K.lights.push({ o, u, v, c, group });
  return K;
}
