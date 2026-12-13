// Flying the starship (the owner, 2026-12-08: "a simplified fighter jet": W / S throttle, the mouse steers, A / D roll; you can't crash; it lands on its pad and docks at the station, nowhere else yet).
import * as THREE from "three";
import { RS, PAD, smooth, toButte, butteDist, butteTop, BUTTE, L } from "./world.js";
import { toFlat, fromFlat, tilt, CHARON } from "./globe.js";
import { FOOT } from "./shipgeo.js";
import { over, WORLDS, spin, BASE } from "./charonview.js";
import { PADL } from "./basegeo.js";
// How big space is. Near Pluto and near Charon everything is the size it looks; out between them every meter counts for up to FAR, so the trip is as long as the real one (some 18,000 km) while both look right from anywhere. Speeds and distances on the screens are the real ones.
// JUMP: the jump drive's top speed (the owner, 2026-12-09: "just a very fast engine", but the trip "a commitment ... not just zipping": five minutes to Charon was too long once flown: six times faster, the same night)
export const FAR = 21, JUMP = 490000, CRUISE = 8000; const gap = (P) => { let d = P.length() - RS; for (const b of WORLDS) d = Math.min(d, P.distanceTo(b.at) - b.r); return Math.max(0, d); };
export const wide = (P) => { let d = (P.length() - RS) / RS; for (const b of WORLDS) d = Math.min(d, (P.distanceTo(b.at) - b.r) / b.big); return 1 + (FAR - 1) * smooth(0.6, 2.4, d); };
const deep = (P) => JUMP + 450000 * smooth(3, 7, gap(P) / RS), near = (P) => { let h = 1e9; for (const b of WORLDS) h = Math.min(h, P.distanceTo(b.at) - b.r); return h; }; // (deep: faster still on the long hauls)
const V = () => new THREE.Vector3(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), E = new THREE.Euler(), dq = new THREE.Quaternion(), a = V(), b = V(), c = V(), m = new THREE.Matrix4();
const facing = (fwd, up, q) => { b.copy(fwd).normalize(); c.copy(b).cross(up).normalize(); a.copy(c).cross(b); return q.setFromRotationMatrix(m.makeBasis(b, a, c)); }; // (nose, up -> the way it lies)
// the station: over the ground between the pad and the heart, its docking port toward the pad
export const STATION = (() => { const up = new THREE.Vector3(0.42, 0.8, 0.42).normalize(), at = up.clone().multiplyScalar(RS + 70000), x = new THREE.Vector3(0, RS, 0).sub(at); x.addScaledVector(up, -x.dot(up)).normalize(); const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, x.clone().cross(up))); return { at, up, q, port: new THREE.Vector3(46, 0, 0), solid: [[0, 0, 0, 44], [0, 0, 0, 1]] }; })();
export class Ship {
  constructor(ground, padY) { this.g = ground; this.burn = 0; this.jet = false; this.moon = 1e6; this.at = WORLDS[0]; this.padY = padY; this.P = V(); this.q = new THREE.Quaternion(); this.v = V(); this.flat = {}; this.w = V(); this.park(); }
  get onPad() { return fromFlat(PAD.x, this.padY + FOOT + 0.1, PAD.z, V()); }
  park() { this.P.copy(this.onPad); this.q.identity(); this.v.set(0, 0, 0); this.w.set(0, 0, 0); this.aim = { x: 0, y: 0 }; this.thr = 0; this.mode = "parked"; this.t = 0; this.hit = 0; this.push = 0; this.gear = 1; toFlat(this.P, this.flat); }
  port(out = 8.4) { return a.copy(STATION.port).setX(STATION.port.x + out).applyQuaternion(STATION.q).add(STATION.at).clone(); }
  docked() { this.P.copy(this.port()); this.dockQ(this.q); this.v.set(0, 0, 0); this.w.set(0, 0, 0); this.thr = 0; this.aim.x = this.aim.y = 0; this.mode = "docked"; toFlat(this.P, this.flat); }
  // the base on Charon (the owner, 2026-12-09): its pad, the way the ship sits on it (nose toward the base), parked there
  baseSpot(up = 0) { return BASE.at(PADL.x, FOOT - 0.1 + up, PADL.z); }
  baseQ(q) { return facing(BASE.X, BASE.Y, q); }
  based() { this.P.copy(this.baseSpot()); this.baseQ(this.q); this.v.set(0, 0, 0); this.w.set(0, 0, 0); this.thr = 0; this.aim.x = this.aim.y = 0; this.mode = "based"; this.look(); toFlat(this.P, this.flat); }
  canBase() { const d = this.baseSpot().distanceTo(this.P), h = V().copy(this.P).sub(BASE.P0).dot(BASE.Y); return this.mode === "free" && d < 520 && h < 300 && this.speed < 170; }
  dockQ(q) { return facing(V().set(-1, 0, 0).applyQuaternion(STATION.q), STATION.up, q); }
  go(mode) { this.mode = mode; this.jet = false; this.burn = 0; this.t = 0; this.from = { P: this.P.clone(), q: this.q.clone(), v: this.v.length() }; this.thr = 0; this.aim.x = this.aim.y = 0; }
  nose(o = V()) { return o.set(1, 0, 0).applyQuaternion(this.q); }
  get speed() { return this.v.length(); }
  canLand() { const p = this.onPad, d = p.distanceTo(this.P), y = this.flat.y - this.padY; return this.mode === "free" && d < 420 && y < 300 && this.speed < 170; }
  canDock() { const p = this.port(30), d = p.distanceTo(this.P); return this.mode === "free" && d < 300 && this.speed < 90 && V().copy(this.P).sub(STATION.at).applyQuaternion(STATION.q.clone().invert()).x > 40 && this.nose().dot(V().copy(STATION.at).sub(this.P).normalize()) > 0.5; }
  // the fastest it goes here: slower near the ground and near the station, faster and faster out in space
  // coming in to one of the pads it slows by itself, as at the station (the owner, 2026-12-13: "otherwise the tendency is to just smash into them at full speed"); not when you're pointed away from it, so leaving is as quick as ever
  ease(pad, P) { const d = pad.distanceTo(P), t = smooth(-0.3, 0.3, pad.sub(P).normalize().dot(this.nose(V()))); return 24 + 0.15 * Math.max(0, d - 110) + 400 * (1 - t) + (t < 0.01 ? CRUISE : 0); }
  top(P = this.P, y = this.flat.y, hc = this.moon) { return Math.min(CRUISE, this.ease(this.onPad, P), this.ease(this.baseSpot(), P), 300 + 0.12 * Math.max(0, y), 22 + 0.13 * Math.max(0, P.distanceTo(STATION.at) - 60), Math.min(260, 60 + this.at.r * 0.04) + 0.09 * Math.max(0, hc)); }
  look() { let h = 1e12; for (const b of WORLDS) { const d = over(this.P, b); if (d < h) { h = d; this.at = b; } } return (this.moon = h); } // (which moon is nearest, and how high over its ground you are)
  // the jump drive: how fast here. It eases off by itself near anything
  jumpTop(P = this.P, y = this.flat.y, hc = this.moon) { const k = wide(P), n = this.top(P, y, hc), J = deep(P); return Math.min(J, Math.max(n, J / 19 * k), n + 0.17 * gap(P) * k); }
  get clear() { return this.mode === "free" && this.flat.y > 22000 && this.moon > Math.min(14000, 3 * this.at.r); } // (far enough out for it)
  jump() { if (this.jet) this.jet = false; else if (this.clear) this.jet = true; else return false; return true; }
  // a straight line from here to there: how far it really is, and how long with the jump drive
  way(to, r = 0) { const d = this.P.distanceTo(to) - r, N = 40, p = V(); let far = 0, t = 0; if (d < 2000) return { far: Math.max(0, d), t: 0 }; for (let i = 0; i < N; i++) { const s = (i + 0.5) / N; p.copy(this.P).lerp(to, s * d / (d + r)); const k = wide(p) * d / N; far += k; t += k / this.jumpTop(p, p.length() - RS, near(p)); } return { far, t }; }
  step(dt, k) { // k: go (throttle, -1..1), roll
    this.t += dt; spin(dt); this.gear += ((this.mode === "free" ? 0 : 1) - this.gear) * Math.min(1, dt * 1.6);
    if (this.mode === "parked" || this.mode === "docked" || this.mode === "based") { this.push = 0; return; }
    if (this.mode === "unbase") { const T = 4, s = smooth(0, T, this.t); this.P.copy(this.baseSpot(30 * s)); this.push = 0.5; if (this.t >= T) { this.mode = "free"; this.thr = 0.3; } this.look(); toFlat(this.P, this.flat); return; }
    if (this.mode === "lift") { const T = 3.2, s = smooth(0, T, this.t); this.P.copy(fromFlat(PAD.x, this.padY + FOOT + 0.1 + 24 * s, PAD.z, a)); this.push = 0.55; if (this.t >= T) { this.mode = "free"; this.thr = 0.35; } toFlat(this.P, this.flat); return; }
    if (this.mode === "undock") { const T = 5, s = smooth(0, T, this.t); this.P.copy(this.port(8.4 + 70 * s)); this.push = 0.1; if (this.t >= T) this.mode = "free"; toFlat(this.P, this.flat); return; }
    if (this.mode === "base") { // down onto the base's pad, like landing at home
      const over = this.baseSpot(30), end = this.baseSpot(), d = this.from.P.distanceTo(over), T1 = clamp(d / 32, 2.5, 9), T2 = 5, q = this.baseQ(new THREE.Quaternion()), s = smooth(0, T1, this.t), r = smooth(T1, T1 + T2, this.t), h = this.from.P.clone().addScaledVector(V().set(1, 0, 0).applyQuaternion(this.from.q), Math.min(d * 0.3, this.from.v * T1 * 0.33));
      a.copy(this.from.P).lerp(h, s); b.copy(h).lerp(over, s); this.P.copy(a).lerp(b, s).lerp(end, r); this.q.copy(this.from.q).slerp(q, smooth(0, T1 * 0.95, this.t)); this.v.set(0, 0, 0); this.push = 0.4 * (1 - r) + 0.12; this.look(); toFlat(this.P, this.flat);
      if (this.t >= T1 + T2) { this.hit = 0.5; this.based(); this.reached = true; } return; }
    if (this.mode === "land" || this.mode === "dock") { // the last bit by itself: to a place over the pad (or in front of the port), then gently in
      const land = this.mode === "land", over = land ? fromFlat(PAD.x, this.padY + FOOT + 30, PAD.z, V()) : this.port(38), end = land ? this.onPad : this.port(), d = this.from.P.distanceTo(over), T1 = clamp(d / 32, 2.5, 9), T2 = land ? 5 : 6, q = land ? new THREE.Quaternion() : this.dockQ(new THREE.Quaternion()), s = smooth(0, T1, this.t), r = smooth(T1, T1 + T2, this.t);
      const h = this.from.P.clone().addScaledVector(V().set(1, 0, 0).applyQuaternion(this.from.q), Math.min(d * 0.3, this.from.v * T1 * 0.33)); a.copy(this.from.P).lerp(h, s); b.copy(h).lerp(over, s); this.P.copy(a).lerp(b, s).lerp(end, r); this.q.copy(this.from.q).slerp(q, smooth(0, T1 * 0.95, this.t)); this.v.set(0, 0, 0); this.push = land ? 0.4 * (1 - r) + 0.12 : 0.12; toFlat(this.P, this.flat);
      if (land) { const y = this.padY + FOOT + 0.1; if (this.flat.y < y) this.P.setLength(RS + y); } if (this.t >= T1 + T2) { this.hit = 0.6; if (land) { this.park(); this.landed = true; } else { this.docked(); this.arrived = true; } } return;
    }
    // ---- flying
    this.thr = clamp(this.thr + k.go * dt * 0.55, 0, 1); const A = this.aim, W = this.w; A.x = clamp(A.x, -0.55, 0.55); A.y = clamp(A.y, -0.5, 0.5);
    if (this.jet && !this.clear) this.jet = false; this.burn += clamp((this.jet ? 1 : 0) - this.burn, -dt / 4, dt / 5); const J = smooth(0, 1, this.burn), heavy = 1 - 0.62 * J; // (burn: how far the jump drive is lit)
    const e = 1 - Math.exp(-dt * (7 - 4 * J)); W.y += (clamp(A.x * 2.6, -1.15, 1.15) * heavy - W.y) * e; W.z += (clamp(A.y * 2.6, -1.15, 1.15) * heavy - W.z) * e; W.x += (k.roll * 1.9 - W.x) * (1 - Math.exp(-dt * 5)); A.x -= W.y * dt; A.y -= W.z * dt; // (it turns until it points where you did)
    this.q.multiply(dq.setFromEuler(E.set(W.x * dt, -W.y * dt, W.z * dt))).normalize(); this.look(); const cruise = this.top(), top = cruise * (1 - J) + this.jumpTop() * J, n = this.nose(a), was = this.v.length(); this.push = Math.max(this.thr, J); b.copy(n).multiplyScalar(Math.max(this.thr * cruise, top * J)).sub(this.v); const slow = J > 0 && was < top * 0.98 ? 0.5 + 0.4 * (1 - J) ** 3 : 0.9; this.v.addScaledVector(b, 1 - Math.exp(-dt * (slow + 0.5 * (was > top)))); if (this.v.length() > top * 1.6) this.v.setLength(top * 1.6); this.P.addScaledVector(this.v, dt / wide(this.P));
    this.bump(dt); toFlat(this.P, this.flat);
  }
  bump(dt) { // nothing breaks: the ground, the rock, the station and Charon push you off
    const F = toFlat(this.P, this.flat), up = c.copy(this.P).normalize(), lift = (y, soft) => { if (F.y >= y) return; const vu = this.v.dot(up); if (vu < 0) { if (vu < -6 && !soft) this.hit = Math.min(1, -vu / 60); this.v.addScaledVector(up, -vu * (soft ? Math.min(1, dt * 4) : 1.15)); } this.P.setLength(RS + (soft ? F.y + (y - F.y) * Math.min(1, dt * 2) : y)); const n = this.nose(V()), d = n.dot(up); if (d < 0.1) { const ax = n.cross(up).normalize(); this.q.premultiply(dq.setFromAxisAngle(ax, Math.min(dt * 1.2, 0.1 - d))); this.aim.y = Math.max(this.aim.y, 0); } };
    if (F.y < 400 && F.d < 60000) { lift(this.g.height(F.x, F.z) + 4); const bx = F.x - BUTTE.x, bz = F.z - BUTTE.z + L; void bx; if (Math.abs(F.x - BUTTE.x) < 400 && Math.abs(F.z - BUTTE.z) < 400) { const q = toButte(F.x, F.z); if (butteDist(q.u, q.v) < 4) lift(this.padH + butteTop(q.u, q.v) + 4); } void bz; }
    lift(9000 * smooth(26000, 44000, F.d), true); // (far from the pad there's no low flying: there's nothing but the map down there)
    const ball = (at, r) => { b.copy(this.P).sub(at); const d = b.length(); if (d < r) { b.divideScalar(d || 1); const v = this.v.dot(b); if (v < 0) { if (v < -5) this.hit = Math.min(1, -v / 60); this.v.addScaledVector(b, -v * 1.3); } this.P.copy(at).addScaledVector(b, r); } }; ball(STATION.at, 62); { const h = this.look(); if (h < 6) { b.copy(this.P).sub(this.at.at).normalize(); const vu = this.v.dot(b); if (vu < 0) { if (vu < -6) this.hit = Math.min(1, -vu / 60); this.v.addScaledVector(b, -vu * 1.15); } this.P.addScaledVector(b, 6 - h); const n = this.nose(V()), d = n.dot(b); if (d < 0.1) { const ax = n.cross(b).normalize(); this.q.premultiply(dq.setFromAxisAngle(ax, Math.min(dt * 1.2, 0.1 - d))); this.aim.y = Math.max(this.aim.y, 0); } } }
    const far = this.P.length(); if (far > RS * 30) { b.copy(this.P).divideScalar(far); const v = this.v.dot(b); if (v > 0) this.v.addScaledVector(b, -v * Math.min(1, dt * 3)); this.P.setLength(Math.max(RS * 30, far - dt * 2000)); }
  }
  tilt(q) { return tilt(this.P, q); }
}
