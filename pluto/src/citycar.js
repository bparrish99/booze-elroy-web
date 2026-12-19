// THE CAR (the owner, 2026-12-19): "we need a car the player can drive in. It should be colored PAC-MAN YELLOW. It can be a fake car you create. I think you could make
// a little wedge on its front black"; "it should appear close to the portal entrance"; "it should go pretty fast at top speed, and the shift key should be a hand brake,
// for slidin'". A round little coupe of our own, Pac-Man's yellow, his mouth a black wedge cut into its nose (seen from the side it's him), parked at the curb across
// from the portal. E by it gets in (from the driver's seat; C for the view from behind), W / S gas and brake (and reverse), A / D steer, Shift the hand brake: the back
// wheels lock and let go of the road, and it slides. Walls and parked cars stop it; it keeps to the streets and sidewalks (not the park, not the bar's steps).
import * as THREE from "three";

const PI = Math.PI, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const CAR = { L: 3.7, W: 1.74, WB: 2.4, TRACK: 1.46, R: 0.31, TOP: 36, REV: 9 }; /* (length, width, wheelbase, track, wheel radius, top speed m/s (about 80 mph), reverse) */

// paint(role, rgb, rough): a material lit by the street's own light, as the parked cars are (role 1 paint, 2 glass, 0 the rest)
export function makeCar(scene, { paint, drivable, cars, carSize, spot }) {
  const { L, W, WB, TRACK, R, TOP, REV } = CAR, G = new THREE.Group(), body = new THREE.Group(); G.add(body); scene.add(G);
  const YEL = paint(1, [1.0, 0.93, 0.0], 0.25), BLK = paint(0, [0.006, 0.006, 0.007], 0.6), RUB = paint(0, [0.018, 0.018, 0.02], 0.85), CHR = paint(0, [0.55, 0.56, 0.58], 0.15), GLS = paint(2, [0.06, 0.07, 0.08], 0.05), DASH = paint(0, [0.03, 0.028, 0.026], 0.7);
  const ext = (shape, depth, mat, bev = 0.05) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 4, curveSegments: 14 }); g.translate(0, 0, -depth / 2); const m = new THREE.Mesh(g, mat); body.add(m); return m; };
  // the body, in profile: round, low, its wheel arches cut out; the nose split by Pac-Man's mouth
  { const s = new THREE.Shape(), A = 1.2, AR = 0.41, Y0 = 0.27; s.moveTo(-1.62, Y0); s.lineTo(-A - AR, Y0); s.absarc(-A, Y0, AR, PI, 0, true); s.lineTo(A - AR, Y0); s.absarc(A, Y0, AR, PI, 0, true); s.lineTo(1.66, Y0);
    s.quadraticCurveTo(1.79, Y0, 1.8, 0.4); /* (the lower jaw) */ s.lineTo(1.36, 0.585); /* (into the mouth) */ s.lineTo(1.82, 0.76); s.quadraticCurveTo(1.8, 0.86, 1.6, 0.89); /* (the upper jaw) */
    s.quadraticCurveTo(1.0, 0.95, 0.56, 0.97); s.lineTo(-1.3, 0.98); s.quadraticCurveTo(-1.74, 0.96, -1.78, 0.7); s.quadraticCurveTo(-1.8, 0.4, -1.62, Y0);
    ext(s, W - 0.1, YEL); }
  // the mouth: black, filling the wedge just inside the paint
  { const s = new THREE.Shape(); s.moveTo(1.86, 0.42); s.lineTo(1.4, 0.585); s.lineTo(1.86, 0.74); s.lineTo(1.86, 0.42); ext(s, W - 0.06, BLK, 0); }
  // the glass house and its roof, rounded like the rest
  { const s = new THREE.Shape(); s.moveTo(0.6, 0.95); s.quadraticCurveTo(0.25, 1.22, 0.02, 1.36); s.lineTo(-0.82, 1.37); s.quadraticCurveTo(-1.2, 1.25, -1.36, 0.96); s.lineTo(0.6, 0.95); ext(s, W - 0.34, GLS, 0.04); }
  { const s = new THREE.Shape(); s.moveTo(0.12, 1.37); s.quadraticCurveTo(-0.38, 1.5, -0.92, 1.38); s.lineTo(-0.86, 1.33); s.quadraticCurveTo(-0.38, 1.42, 0.08, 1.32); s.lineTo(0.12, 1.37); ext(s, W - 0.2, YEL, 0.03); } /* (the roof: over the glass all round) */
  for (const [x0, y0, x1, y1] of [[0.6, 0.95, 0.02, 1.36], [-0.82, 1.37, -1.36, 0.96]]) for (const sd of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, Math.hypot(x1 - x0, y1 - y0), 8), YEL); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, sd * (W / 2 - 0.2)); m.rotation.z = Math.atan2(y1 - y0, x1 - x0) - PI / 2; body.add(m); } /* (the pillars) */
  // inside: a dash, a wheel, two seats
  { const d = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, W - 0.36), DASH); d.position.set(0.42, 0.965, 0); body.add(d); const tub = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, W - 0.36), DASH); tub.position.set(-0.5, 1.03, 0); /* (over the paint's rounded top edge, 1.03 with its bevel) */ body.add(tub); /* (the dash, and the floor of the cabin over the body) */
    const sg = new THREE.Group(); sg.position.set(0.1, 0.95, -0.38); sg.rotation.z = 0.55; body.add(sg); const sw = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.016, 8, 28), BLK); sw.rotation.y = PI / 2; sg.add(sw); const col = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.3, 8), BLK); col.rotation.z = PI / 2; col.position.x = 0.15; sg.add(col); /* (the wheel, leaning back toward you, on its column) */
    for (const z of [-0.38, 0.38]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.48), DASH); b.position.set(-0.62, 1.12, z); b.rotation.z = 0.18; body.add(b); } }
  // lamps: round headlights on the upper jaw, red tail lights; a pool of their light on the road ahead when someone's in
  const lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.48, 0.4), toneMapped: false }), tail = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.01, 0.005), toneMapped: false });
  for (const z of [-0.58, 0.58]) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 10), lit); h.scale.set(0.45, 1, 1); h.position.set(1.72, 0.8, z); body.add(h); const r = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.18, 4, 10), tail); r.rotation.x = PI / 2; r.position.set(-1.79, 0.78, z * 1.05); body.add(r); }
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(16, 9).rotateX(-PI / 2).translate(10, 0.02, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 } },
    vertexShader: "varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float uK; varying vec2 vP; void main() { float x = vP.x - 1.9, w = 0.75 + x * 0.32, a = smoothstep(0.0, 1.5, x) * exp(-x * 0.16) * (1.0 - smoothstep(w * 0.55, w, abs(vP.y))); gl_FragColor = vec4(vec3(1.0, 0.92, 0.75) * a * 0.22 * uK, 1.0); }" }));
  pool.renderOrder = 2; G.add(pool); /* (in the car's frame, not the body's: it stays on the road when the body leans) */
  { const sh = new THREE.Mesh(new THREE.PlaneGeometry(L + 0.8, W + 0.6).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 vU; void main() { vec2 d = abs(vU - 0.5) * 2.0; float a = (1.0 - smoothstep(0.55, 1.0, d.x)) * (1.0 - smoothstep(0.45, 1.0, d.y)); gl_FragColor = vec4(0.0, 0.0, 0.0, a * 0.82); }" })); sh.position.y = 0.012; sh.renderOrder = 2; G.add(sh); } /* (the dark under it, as under the parked cars) */
  // the wheels: tires, a chrome hubcap; the front ones steer
  const wheels = []; { const tg = new THREE.CylinderGeometry(R, R, 0.22, 24).rotateX(PI / 2), hg = new THREE.CylinderGeometry(R * 0.62, R * 0.62, 0.232, 18).rotateX(PI / 2), sg = new THREE.CylinderGeometry(0.02, 0.02, 0.24, 6).rotateX(PI / 2);
    for (const [x, z] of [[WB / 2, -TRACK / 2], [WB / 2, TRACK / 2], [-WB / 2, -TRACK / 2], [-WB / 2, TRACK / 2]]) { const turn = new THREE.Group(); turn.position.set(x, R, z); body.add(turn); const spin = new THREE.Group(); turn.add(spin); spin.add(new THREE.Mesh(tg, RUB), new THREE.Mesh(hg, CHR)); for (let i = 0; i < 5; i++) { const n = new THREE.Mesh(sg, BLK); n.position.set(Math.cos(i * 1.2566) * R * 0.36, Math.sin(i * 1.2566) * R * 0.36, 0); spin.add(n); } /* (five lug nuts: you see it turn) */ wheels.push({ turn, spin, front: x > 0 }); } }

  // ---- the cockpit (the owner, 2026-12-19: "the inside needs to be a completely different setup, not just the camera inserted into the car. We're gonna want a cockpit
  // like the spaceship, and clear views"): its own furniture in the driver's frame (x ahead, y up, z right, the eye at 0), shown instead of the body while you drive.
  // Nothing but thin pillars and a header between you and the street, no glass; the yellow hood running out ahead; a low dash with two lit gauges; a wheel that turns.
  const pit = new THREE.Group(), EYE = [-0.42, 1.12, -0.38]; pit.position.set(...EYE); pit.visible = false; G.add(pit); const CZ = -EYE[2]; /* (the car's middle, across from the eye) */
  const padd = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); pit.add(o); return o; };
  const rod = (a, b, r, m) => { const A = V3(...a), B = V3(...b), o = padd(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 10), m); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V3(0, 1, 0), B.clone().sub(A).normalize()); return o; };
  { const s = new THREE.Shape(); s.moveTo(0.98, -0.25); s.quadraticCurveTo(1.6, -0.2, 2.26, -0.27); s.quadraticCurveTo(2.36, -0.3, 2.3, -0.4); s.lineTo(0.98, -0.4); s.lineTo(0.98, -0.25); const g = new THREE.ExtrudeGeometry(s, { depth: W - 0.14, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 5, curveSegments: 16 }); g.translate(0, 0, -(W - 0.14) / 2); padd(g, YEL, 0, 0, CZ); } /* (the hood, Pac-Man's yellow, curving away) */
  { const s = new THREE.Shape(); s.moveTo(0.5, -0.46); s.lineTo(1.05, -0.46); s.quadraticCurveTo(1.07, -0.3, 0.98, -0.285); s.lineTo(0.66, -0.3); s.quadraticCurveTo(0.6, -0.31, 0.5, -0.46); const g = new THREE.ExtrudeGeometry(s, { depth: W - 0.2, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3 }); g.translate(0, 0, -(W - 0.2) / 2); padd(g, DASH, 0, 0, CZ); } /* (the dash, low, its brow over the gauges) */
  for (const sd of [-1, 1]) { const z = CZ + sd * (W / 2 - 0.08); rod([1.0, -0.26, z], [0.14, 0.27, z - sd * 0.08], 0.022, YEL); padd(new THREE.BoxGeometry(1.7, 0.06, 0.07), YEL, -0.35, -0.3, z); } /* (the windshield's pillars, thin; the door tops either side) */
  rod([0.1, 0.27, CZ - (W / 2 - 0.16)], [0.1, 0.27, CZ + (W / 2 - 0.16)], 0.03, YEL); padd(new THREE.BoxGeometry(1.0, 0.02, W - 0.3), DASH, -0.38, 0.29, CZ); /* (the header and the roof's lining, above the view) */
  { const m = padd(new THREE.BoxGeometry(0.02, 0.05, 0.2), BLK, 0.13, 0.22, CZ); m.rotation.z = -0.15; } /* (a mirror) */
  // the gauges: speed (mph) and revs, lit amber, needles live
  const gauge = (z, label, max, step) => { const c = document.createElement("canvas"); c.width = c.height = 256; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = padd(new THREE.CircleGeometry(0.058, 40), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), 0.655, -0.222, z); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(V3(-0.94, 0.33, -z * 0.8), V3(), V3(0, 1, 0))); /* (facing you, upright) */ /* (in the pit's own frame: lookAt wants the world's) */ m.renderOrder = 1; /* (on the dash's slope, up at you) */
    const x = c.getContext("2d"); return (v) => { x.fillStyle = "#07080a"; x.fillRect(0, 0, 256, 256); x.strokeStyle = "#3a3f46"; x.lineWidth = 8; x.beginPath(); x.arc(128, 128, 122, 0, 2 * PI); x.stroke(); const a0 = PI * 0.75, a1 = PI * 2.25;
      x.fillStyle = "#ffb347"; x.strokeStyle = "#ffb347"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "bold 22px Arial, sans-serif"; for (let k = 0; k <= max; k += step) { const a = a0 + (a1 - a0) * k / max; x.lineWidth = 4; x.beginPath(); x.moveTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104); x.lineTo(128 + Math.cos(a) * 88, 128 + Math.sin(a) * 88); x.stroke(); x.fillText(String(k), 128 + Math.cos(a) * 68, 128 + Math.sin(a) * 68); }
      x.font = "bold 18px Arial, sans-serif"; x.fillStyle = "#9a8f80"; x.fillText(label, 128, 186); const a = a0 + (a1 - a0) * Math.min(1.02, v / max); x.strokeStyle = "#ff3b1f"; x.lineWidth = 6; x.beginPath(); x.moveTo(128 - Math.cos(a) * 14, 128 - Math.sin(a) * 14); x.lineTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100); x.stroke(); x.fillStyle = "#222"; x.beginPath(); x.arc(128, 128, 12, 0, 2 * PI); x.fill(); t.needsUpdate = true; }; };
  padd(new THREE.BoxGeometry(0.1, 0.014, 0.3), DASH, 0.665, -0.155, 0).rotation.z = -0.25; padd(new THREE.BoxGeometry(0.12, 0.13, 0.3), DASH, 0.74, -0.225, 0); /* (the gauges' little hood, and the pod they sit in) */
  const speedo = gauge(-0.075, "MPH", 100, 20), tacho = gauge(0.075, "x1000", 8, 1);
  // the wheel: a dark rim on three spokes, Pac-Man on its hub, turning as you steer
  const wheel = new THREE.Group(); wheel.position.set(0.44, -0.36, 0); wheel.rotation.z = -0.35; pit.add(wheel); const wspin = new THREE.Group(); wheel.add(wspin);
  { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.017, 10, 40), BLK); ring.rotation.y = PI / 2; wspin.add(ring); for (const a of [0, 2.2, 4.08]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.15, 0.022), BLK); sp.position.set(0, Math.cos(a) * 0.085, Math.sin(a) * 0.085); sp.rotation.x = a; wspin.add(sp); }
    const hub = new THREE.Mesh(new THREE.CircleGeometry(0.045, 30, 0.35, 2 * PI - 0.7), YEL); hub.rotation.y = -PI / 2; hub.position.x = -0.012; wspin.add(hub); const col = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.3, 8), BLK); col.rotation.z = PI / 2; col.position.x = 0.16; wheel.add(col); }
  // ---- driving: the car's state, its own simple physics (grip that lets go under the hand brake), kept out of walls and parked cars
  const S = { x: spot.x, z: spot.z, yaw: spot.yaw, vx: 0, vz: 0, w: 0, steer: 0, y: 0, roll: 0, pitch: 0, roll2: 0, spin: 0, slide: 0, load: 0, hb: false, drive: false, view: "in", gear: 1, rpm: 0, bump: 0 };
  const pts = []; for (const fx of [-L / 2 + 0.05, -L / 4, 0, L / 4, L / 2 - 0.05]) for (const fz of [-W / 2 + 0.04, W / 2 - 0.04]) pts.push([fx, fz]); pts.push([L / 2, 0], [-L / 2, 0]); /* (where it touches the world) */
  const others = cars.map((C) => { const f = carSize[C.m]; return { x: C.x, z: C.z, c: Math.cos(C.yaw), s: Math.sin(C.yaw), hl: (f ? f.L : 4.4) / 2 + 0.05, hw: (f ? f.W : 1.8) / 2 + 0.05 }; });
  const inCar = (x, z, o) => { const dx = x - o.x, dz = z - o.z, a = dx * o.c + dz * o.s, b = -dx * o.s + dz * o.c; return Math.abs(a) < o.hl && Math.abs(b) < o.hw; };
  const fits = (x, z, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw), near = others.filter((o) => Math.abs(o.x - x) < 7 && Math.abs(o.z - z) < 7); for (const [fx, fz] of pts) { const px = x + fx * c - fz * s, pz = z + fx * s + fz * c; if (drivable(px, pz) === null) return false; for (const o of near) if (inCar(px, pz, o)) return false; } return true; };
  const step = (dt, k) => { const c = Math.cos(S.yaw), s = Math.sin(S.yaw); let vf = S.vx * c + S.vz * s, vr = -S.vx * s + S.vz * c; const go = S.drive ? k.go : 0, side = S.drive ? k.side : 0, hb = S.drive ? !!k.fast : true, sp = Math.abs(vf);
    // engine and brakes, along the car
    let a = 0; if (go > 0 && !(hb && S.drive)) a = /* (the hand brake takes the drive away: the clutch in, as you would) */ vf < -0.3 ? 16 : 13 * (1 - Math.max(0, vf) / TOP) * (1 - 0.35 * Math.min(1, Math.abs(vr) / 6)); else if (go < 0) a = vf > 0.3 ? -16 : -6 * (1 - Math.max(0, -vf) / REV);
    vf += a * dt; if (!go) vf -= Math.sign(vf) * Math.min(sp, (0.9 + 0.012 * sp * sp) * dt); else vf -= 0.0035 * vf * Math.abs(vf) * dt;
    if (hb && S.drive) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 5.5 * dt); /* (the back wheels locked: it slows, and they let go sideways) */ if (!S.drive) { vf -= Math.sign(vf) * Math.min(Math.abs(vf), 8 * dt); }
    // steering: less lock the faster you go; the car turns as its wheels say while they grip, and swings round past them on the hand brake
    const lock = 0.62 / (1 + Math.abs(vf) / 11); S.steer += Math.max(-dt * 3.2, Math.min(dt * 3.2, side * lock - S.steer)); const wt = vf * Math.tan(S.steer) / WB;
    const slip = Math.min(1, Math.abs(vr) / 7); S.w += ((hb && sp > 2 ? wt * 1.5 + 0.2 * Math.sign(vf) * side : wt) - S.w) * (1 - Math.exp(-dt * (hb && sp > 2 ? 2.2 : 9 - 4 * slip)));
    vr -= Math.sign(vr) * Math.min(Math.abs(vr), (hb && sp > 2 ? 4.5 : 7 + 22 * (1 - slip)) * dt); /* (grip: the tires pull the car's sideways speed back to nothing, a little scrubbed off as they slide; on the hand brake, much less) */ /* (grip: the tires pull the car's sideways speed back to nothing; on the hand brake, hardly at all) */
    S.slide = Math.max(Math.abs(vr) > 1.6 ? Math.min(1, (Math.abs(vr) - 1.6) / 5) : 0, hb && sp > 3 && S.drive ? Math.min(1, sp / 12) * 0.7 : 0);
    let nyaw = S.yaw + S.w * dt; const nc = Math.cos(nyaw), ns = Math.sin(nyaw); let vx = vf * nc - vr * ns, vz = vf * ns + vr * nc;
    if (!fits(S.x, S.z, nyaw)) { nyaw = S.yaw; S.w = 0; }
    const nx = S.x + vx * dt, nz = S.z + vz * dt, hit = Math.hypot(vx, vz);
    if (fits(nx, nz, nyaw)) { S.x = nx; S.z = nz; } else if (fits(nx, S.z, nyaw)) { S.x = nx; S.bump = Math.max(S.bump, Math.abs(vz)); vz *= -0.15; } else if (fits(S.x, nz, nyaw)) { S.z = nz; S.bump = Math.max(S.bump, Math.abs(vx)); vx *= -0.15; } else { S.bump = Math.max(S.bump, hit); vx *= -0.2; vz *= -0.2; S.w *= 0.3; } /* (into a wall: it slides along it, or stops dead, with a little rebound) */
    S.yaw = nyaw; S.vx = vx; S.vz = vz; S.load = go > 0 ? 1 : 0; S.roll2 = -S.w * vf * 0.0055; S.hb = hb && S.drive; };
  const gears = [0, 8, 15, 23, 31, 99];
  const api = { S, group: G, CAR,
    get drive() { return S.drive; }, get speed() { const c = Math.cos(S.yaw), s = Math.sin(S.yaw); return S.vx * c + S.vz * s; },
    near: (me) => !S.drive && Math.hypot(me.x - S.x, me.z - S.z) < 3.2,
    blocks: (x, z) => !S.drive && inCar(x, z, { x: S.x, z: S.z, c: Math.cos(S.yaw), s: Math.sin(S.yaw), hl: L / 2 + 0.15, hw: W / 2 + 0.15 }), /* (walking into it, parked) */
    getIn() { S.drive = true; S.view = "in"; S.lastYaw = S.yaw; },
    canGetOut: () => S.drive && Math.hypot(S.vx, S.vz) < 1.5,
    getOut(me, walkable) { const c = Math.cos(S.yaw), s = Math.sin(S.yaw); for (const [fx, fz] of [[-0.1, -1.6], [-0.1, 1.6], [-2.6, 0], [2.6, 0], [-0.1, -2.4], [-0.1, 2.4]]) { const x = S.x + fx * c - fz * s, z = S.z + fx * s + fz * c; const h = walkable(x, z); if (h !== null && h !== undefined) { S.drive = false; S.vx = S.vz = S.w = 0; me.x = x; me.z = z; me.y = me.ey = h; me.vx = me.vz = 0; me.pitch = 0; return true; } } return false; },
    park() { Object.assign(S, { x: spot.x, z: spot.z, yaw: spot.yaw, vx: 0, vz: 0, w: 0, steer: 0, drive: false, view: "in" }); },
    flip() {}, /* (no view from behind: the owner, 2026-12-19, "If you have to you can abandon the external view. I'd almost suggest it") */
    seat: () => { const c = Math.cos(S.yaw), s = Math.sin(S.yaw), [fx, fy, fz] = EYE; return { x: S.x + fx * c - fz * s, z: S.z + fx * s + fz * c, y: S.y + fy }; },
    frame(dt, k) { const n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n; for (let i = 0; i < n; i++) step(h, k || { go: 0, side: 0 });
      { let gy = drivable(S.x, S.z); if (gy === null) gy = S.y; S.y += (gy - S.y) * Math.min(1, dt * 12); }
      const vf = api.speed; S.spin += vf * dt / R; S.roll += (Math.max(-0.07, Math.min(0.07, S.roll2)) - S.roll) * Math.min(1, dt * 5);
      { const g = Math.max(1, gears.findIndex((v) => Math.abs(vf) < v)); S.gear = g; const lo = gears[g - 1], hi = gears[g]; const r = Math.min(1, (Math.abs(vf) - lo) / Math.max(1, Math.min(hi, TOP + 2) - lo)); S.rpm += ((S.drive ? (Math.abs(vf) < 0.5 ? 0 : 0.18 + 0.82 * r) : 0) - S.rpm) * Math.min(1, dt * 6); }
      body.visible = !S.drive; pit.visible = S.drive; if (S.drive) { wspin.rotation.x = -S.steer * 4.5; if ((S.tick = (S.tick || 0) + 1) % 2 === 0) { speedo(Math.abs(vf) * 2.237); tacho(S.rpm > 0.01 ? 0.9 + 5.8 * S.rpm : 0.8); } } /* (from the seat: the cockpit, not the body) */
      G.position.set(S.x, S.y, S.z); G.rotation.y = -S.yaw; body.rotation.x = S.roll; body.position.y = 0;
      for (const wl of wheels) { wl.turn.rotation.y = wl.front ? -S.steer : 0; wl.spin.rotation.z = -S.spin; }
      lit.color.setRGB(S.drive ? 6 : 0.5, S.drive ? 5.6 : 0.48, S.drive ? 4.6 : 0.4); tail.color.setRGB(S.drive ? (k && k.go < 0 && vf > 0.3 ? 9 : 2.6) : 0.35, S.drive ? 0.08 : 0.01, S.drive ? 0.04 : 0.005); pool.material.uniforms.uK.value += ((S.drive ? 1 : 0) - pool.material.uniforms.uK.value) * Math.min(1, dt * 4);
      S.bumpNow = S.bump; S.bump = 0; } };
  api.frame(0, null); return api;
}
