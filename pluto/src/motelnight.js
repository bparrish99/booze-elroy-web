// THE MOTEL's small hours, for whoever sits out all night (the owner, 2026-12-29: "I'm gonna be sittin' out front all night by the dumpster ... What other variety can we bring out there"):
// moths at the walk's lamps, and now and then, at some odd hour, a TV going behind the curtains of a room that had gone dark. (A raccoon was on the list: "no raccoon, that could be cheesy".)
import * as THREE from "three";
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const N = 34;
export function makeNight(scene, { rooms, lamps, spillM, wall, parked }) {
  // ---- moths: two wings that beat, pale in the light and gone out of it. Each keeps losing the lamp and finding it again; some sit on the wall a while. How many, and at which lamps, is new every visit and drifts through the night
  const wing = new THREE.BufferGeometry(); wing.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0, -0.35, 0.95, 0, -0.6, 0.8, 0, 0.45, 0, 0, -0.35, 0.8, 0, 0.45, 0, 0, 0.5]), 3));
  const mk = () => { const m = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), N); m.frustumCulled = false; for (let i = 0; i < N; i++) m.setColorAt(i, new THREE.Color(1, 1, 1)); scene.add(m); return m; }, L = mk(), R = mk(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color(), W = new THREE.Matrix4(), F = new THREE.Matrix4();
  const moths = Array.from({ length: N }, () => ({ at: null, p: new THREE.Vector3(), v: new THREE.Vector3(), sit: 0, ph: Math.random() * 9, s: 1, r: 1, tone: 1, go: 0 }));
  let crowd = [], drawT = 0; const liked = () => { crowd = lamps.map(() => (Math.random() < 0.55 ? rnd(0.4, 3.2) ** 1.3 : 0)); const k = lamps.length - 1; if (Math.random() < 0.8) crowd[k] = rnd(1.5, 4); }, choose = () => { const t = crowd.reduce((a, b) => a + b, 0); let q = Math.random() * (t || 1); for (let i = 0; i < lamps.length; i++) if ((q -= crowd[i]) < 0) return lamps[i]; return null; };
  const settle = (m, l) => { m.at = l; m.s = rnd(0.013, 0.026); m.r = rnd(0.16, 0.5); m.tone = rnd(0.55, 1); m.sit = 0; m.go = rnd(60, 400); m.p.copy(l).add(P.set(rnd(-1, 1), rnd(-0.6, 0.5), rnd(0.2, 1.4))); m.v.set(0, 0, 0); };
  // ---- a TV at an odd hour: its blue light out through the curtains onto the walk
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.6).rotateX(-Math.PI / 2), spillM); spill.renderOrder = 4; spill.position.y = wall.step + 0.012; scene.add(spill); let tvT = 0;
  return { moths, get tvIn() { return tvT; }, set tvIn(v) { tvT = v; },
    fresh() { liked(); drawT = rnd(200, 700); tvT = rnd(300, 5400); for (const m of moths) { m.at = null; m.go = rnd(0, 3); } },
    frame(dt, rate, hr, dusk, rain, eye) {
      const late = hr >= 0.4 && hr < 5.4, on = rooms.find((r) => r.st === "tv"); if (late && !on && (tvT -= dt * rate) < 0) { const L = rooms.filter((r) => r.st === "dark" && r.n < 109 && parked().some((c) => c.n === r.n)), r = L[Math.floor(Math.random() * L.length)]; if (r) { r.st = "tv"; r.t = rnd(900, 5200); } tvT = rnd(2400, 11000); } /* (only where someone's staying) */
      spillM.opacity = on && on.n < 109 ? 0.3 * dusk * (on.s || 0) : 0; if (on) { spill.position.x = on.wx; spill.position.z = wall.z + 0.95; }
      if ((drawT -= dt) < 0) { drawT = rnd(200, 900); const i = Math.floor(Math.random() * crowd.length); crowd[i] = crowd[i] ? 0 : rnd(0.4, 3); }
      const want = Math.round(clamp(crowd.reduce((a, b) => a + b, 0) * 1.6, 0, N) * sm(0.5, 0.95, dusk) * (1 - sm(0.02, 0.12, rain)) * (hr > 4 && hr < 12 ? 0.6 : 1)); let k = Math.min(dt, 0.05);
      for (let i = 0; i < N; i++) { const m = moths[i]; if ((m.go -= dt) < 0) { if (m.at && Math.random() < 0.5) { m.at = null; m.go = rnd(5, 40); } else { const l = i < want ? choose() : null; if (l) settle(m, l); else { m.at = null; m.go = rnd(5, 25); } } } if (m.at && i >= want && m.go > 6) m.go = rnd(0, 6);
        if (!m.at || Math.abs(m.at.x - eye.x) > 45 || Math.abs(eye.z) > 40) { M.makeScale(0, 0, 0); L.setMatrixAt(i, M); R.setMatrixAt(i, M); continue; }
        const l = m.at, d = P.copy(l).sub(m.p), q = d.length(); let beat = 0;
        if (m.sit > 0) { m.sit -= dt; beat = 0.12 + 0.05 * Math.sin(m.ph += dt * 0.7); if (m.sit <= 0) m.v.set(rnd(-0.5, 0.5), rnd(-0.2, 0.6), rnd(0.5, 1.1)); }
        else { const pull = 5 * (q - m.r) / (0.3 + q); m.v.addScaledVector(d, pull * k / Math.max(q, 0.05)); P.set(d.z, 0, -d.x).multiplyScalar((i % 2 ? 1 : -1) * 3.2 * k / Math.max(q, 0.1)); m.v.add(P); const j = 26 * Math.sqrt(k) * 0.16; m.v.x += rnd(-j, j); m.v.y += rnd(-j, j); m.v.z += rnd(-j, j); m.v.multiplyScalar(Math.exp(-k * 1.9)); m.p.addScaledVector(m.v, k); m.ph += dt * rnd(75, 115);
          if (m.p.z < wall.z + 0.05) { m.p.z = wall.z + 0.05; m.v.z = Math.abs(m.v.z) * 0.6; if (q < 0.9 && Math.random() < 0.18) { m.sit = rnd(3, 45); m.p.z = wall.z + 0.04; } } beat = 0.25 + 0.95 * Math.sin(m.ph); }
        const near = 1 / (1 + (q / 0.55) ** 2), b = m.tone * near * dusk; C.setRGB(1.9 * b, 1.45 * b, 0.85 * b); L.setColorAt(i, C); R.setColorAt(i, C);
        if (m.sit > 0) Q.setFromEuler(E.set(Math.PI / 2, 0, m.ph % 0.6)); else Q.setFromEuler(E.set(-0.5, Math.atan2(m.v.x, m.v.z), 0, "YXZ")); M.compose(m.p, Q, S.setScalar(m.s)); L.setMatrixAt(i, W.multiplyMatrices(M, F.makeRotationZ(beat))); R.setMatrixAt(i, W.multiplyMatrices(M, F.makeScale(-1, 1, 1).multiply(ROT.makeRotationZ(beat)))); }
      for (const o of [L, R]) { o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true; } } };
}
const ROT = new THREE.Matrix4();
