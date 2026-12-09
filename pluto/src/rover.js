// The rover: how it drives (Pluto's real gravity once it leaves the ground, kinder grip than ice would give while it's on it) and looks.
import * as THREE from "three";
import { G, L, mod, near, smooth, toButte, butteDist, BUTTE, START, butteTop } from "./world.js";
import { MOUTH } from "./cave.js";
import ELROY from "./elroy.png?inline";
const WX = [1.1, 0, -1.1], WZ = 0.86, WR = 0.34;
export class Rover {
  constructor(ground, padH, cave, o = {}) { this.g = ground; this.padH = padH; this.cave = cave; this.plain = !!o.plain; // (plain: Charon's, from the base's garage: no cave, no butte, no world wrapping round)
    this.reset(START.x, START.z, START.yaw); this.mesh = this.build(); }
  reset(x, z, yaw, y) { Object.assign(this, { ok: null, x, z, yaw, under: y !== undefined, y: (y === undefined ? this.g.height(x, z) : y) + 0.3, vx: 0, vy: 0, vz: 0, yawV: 0, steer: 0, nx: 0, ny: 1, nz: 0, air: 0, jets: 1, thrust: 0, slip: 0, hit: 0, grounded: false, spin: 0, speed: 0, hopped: false }); }
  ground(x, z) { return this.under ? this.cave.floor(x, this.y, z) : this.g.height(x, z); }
  step(dt, k) { // k: go (-1..1), turn (-1..1), boost, jet
    const mx = this.plain ? 99 : mod(this.x - MOUTH.x + L / 2, L) - L / 2, rock = this.plain ? 1 : this.cave.sd(this.x, this.y + 0.8, this.z); this.under = mx < 1 && (rock < 0 || (this.under && mx < -20));
    if (!this.under) this.ok = null; else if (rock < -0.4) this.ok = [this.x, this.y, this.z]; else if (rock > -0.08 && this.ok) { [this.x, this.y, this.z] = this.ok; this.vx = this.vy = this.vz = 0; } // (leant on a wall until it's in the rock: back where it last had room. It used to come out on the surface)
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), H = [], at = (f, r) => this.ground(this.x + c * f - s * r, this.z + s * f + c * r);
    H.push(at(1.1, -0.86), at(1.1, 0.86), at(-1.1, -0.86), at(-1.1, 0.86));
    const gh = (H[0] + H[1] + H[2] + H[3]) / 4, sf = (H[0] + H[1] - H[2] - H[3]) / 4.4, sr = (H[1] + H[3] - H[0] - H[2]) / 3.44;
    const gx = c * sf - s * sr, gz = s * sf + c * sr, il = 1 / Math.hypot(gx, 1, gz), comp = gh - this.y; // (the slope under it)
    this.steer += (k.turn - this.steer) * Math.min(1, dt * 7);
    let vf = this.vx * c + this.vz * s, vl = -this.vx * s + this.vz * c; const vg = this.vx * gx + this.vz * gz;
    const was = this.grounded; this.grounded = comp > -0.04; if (was && !this.grounded && !k.jet) this.vy = Math.min(this.vy, k.boost ? 2.6 : 1.7); this.vy -= G * dt; this.thrust = 0;
    if (this.grounded) {
      const closing = vg - this.vy; if (this.air > 0.5 && closing > 0.4) this.hit = Math.min(1, closing / 5);
      this.air = 0; this.hopped = false;
      // (the ground pushes square to itself, so climbing costs speed: nothing for nothing)
      const j = Math.max(0, comp * 60 + closing * 15 + G) * dt * il * il, lose = Math.min(j, 0.35); this.vy += j / (il * il); vf -= sf * lose; vl -= sr * lose;
      if (comp > 0.22) { this.y = gh - 0.22; this.vy = Math.max(this.vy, vg); }
      const steep = Math.hypot(gx, gz), bite = 1 - smooth(0.7, 1.25, steep), max = (k.boost ? 26 : 13) * Math.max(0.12, Math.abs(k.go)); // (a trigger half pulled: half the speed)
      if (k.go) { if (k.go * vf < 0) vf += k.go * 9 * dt * bite; else if (Math.abs(vf) < (k.go > 0 ? max : 6 * Math.abs(k.go))) vf += k.go * (k.boost ? 7 : 4.5) * dt * bite; else vf -= Math.sign(vf) * 2 * dt; } else vf -= vf * 0.35 * dt + Math.sign(vf) * Math.min(Math.abs(vf), 0.35 * dt);
      const l0 = vl; vl -= vl * Math.min(1, dt * (k.boost ? 2 : 3.2) * bite); this.slip = Math.abs(l0);
      const slide = G + 5 * smooth(0.7, 1.4, steep);
      if (steep > 0.12 || Math.abs(vf) > 0.5) { vf -= sf * il * slide * dt; vl -= sr * il * slide * dt; }
      if (k.brake && steep < 1.1) { const v = Math.hypot(vf, vl), q = v < 0.25 ? 0 : Math.max(0, 1 - 9 * dt / v); vf *= q; vl *= q; } // (the parking brake: stops it, and holds it on any hill it could climb)
      this.vx = c * vf - s * vl; this.vz = s * vf + c * vl;
      if (vg > 0 && steep > 1.0) { const ux = gx / steep, uz = gz / steep, into = this.vx * ux + this.vz * uz; if (into > 0) { this.vx -= ux * into * 1.25; this.vz -= uz * into * 1.25; this.vy = Math.min(this.vy, 1.5); if (into > 2) this.hit = Math.min(1, into / 10); } } // (a cliff: a bump, not a launch)
      const tr = 1.35 * smooth(0, 3.5, Math.abs(vf)) / (1 + Math.abs(vf) * 0.035) * Math.sign(vf || 1);
      this.yawV += (this.steer * tr - this.yawV) * Math.min(1, dt * 6);
      this.jets = Math.min(1, this.jets + dt * 0.5);
    } else {
      this.air += dt; this.slip = 0;
      if (comp > -0.7 && !k.jet && !this.hopped) this.vy -= (k.boost ? 2 : 5) * dt; // (held down over small bumps)
      this.yawV += (this.steer * 0.7 - this.yawV) * Math.min(1, dt * 1.2);
      if (k.go * vf < 12) { this.vx += c * k.go * 1.6 * dt; this.vz += s * k.go * 1.6 * dt; } // (a breath of thruster, to aim the landing)
    }
    if (k.jet && this.jets > 0) { this.thrust = 1; this.hopped = true; this.jets = Math.max(0, this.jets - dt * 0.42); this.vy += 3.1 * dt; }
    this.yaw += this.yawV * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
    // the cave's walls and roof
    if (this.under) for (const up of [1.2, 1.8]) { const d = this.cave.sd(this.x, this.y + up, this.z) + (up > 1.5 ? 0.4 : 0.85); if (d > 0) { const n = this.cave.grad(this.x, this.y + up, this.z); if (n[1] < -0.6) continue; const into = this.vx * n[0] + this.vy * Math.max(0, n[1]) + this.vz * n[2], m = Math.min(d, 0.3); this.x -= n[0] * m; this.z -= n[2] * m; this.y -= Math.max(0, n[1]) * m; if (into > 0) { this.vx -= n[0] * into * 1.2; this.vy -= Math.max(0, n[1]) * into * 1.2; this.vz -= n[2] * into * 1.2; if (into > 1.5) this.hit = Math.min(1, into / 10); } } }
    { const q = this.under && this.door && this.door.ahead(this); const m = q && this.door.at.deep + 2.5; if (q && q[0] < m && q[0] > -1.5 && Math.abs(q[1]) < 2.2) this.door.out(this, Math.min(0.03, m - q[0])); } // (the bar's recess: not in here, you don't)
    // the butte is solid
    const b = toButte(this.x, this.z), d = this.plain ? 1 : butteDist(b.u, b.v) - 4.5, din = this.plain ? -99 : b.v + BUTTE.depth;
    if (din > -5 && din < 14 && Math.abs(b.u) < 2.7 && this.y < this.padH + 10) { // (but for the little cave at its back: straight in, and no wider)
      const bc = Math.cos(BUTTE.ang), bs = Math.sin(BUTTE.ang), side = din > -1.5 ? Math.sign(b.u) * Math.max(0, Math.abs(b.u) - 1.7) : 0, deep = Math.max(0, din - 12); this.x += bs * side - bc * deep; this.z -= bc * side + bs * deep;
      if (side) { const vu = -this.vx * bs + this.vz * bc; if (vu * side > 0) { this.vx += bs * vu; this.vz -= bc * vu; } } if (deep) this.vx = this.vz = 0;
    } else if (d < 0 && this.y < this.padH + butteTop(b.u, b.v) - 2) {
      const e = 0.2, nu = (butteDist(b.u + e, b.v) - butteDist(b.u - e, b.v)) / (2 * e), nv = (butteDist(b.u, b.v + e) - butteDist(b.u, b.v - e)) / (2 * e), bc = Math.cos(BUTTE.ang), bs = Math.sin(BUTTE.ang);
      const ox = -bs * nu + bc * nv, oz = bc * nu + bs * nv, into = -(this.vx * ox + this.vz * oz); this.x -= ox * d; this.z -= oz * d;
      if (into > 0) { this.vx += ox * into * 1.3; this.vz += oz * into * 1.3; if (into > 1.5) this.hit = Math.min(1, into / 10); }
    } else if (!this.plain && butteDist(b.u, b.v) < 0 && this.y < this.padH + butteTop(b.u, b.v) + 1.5) { this.y = this.padH + butteTop(b.u, b.v) + 1.5; this.vy = Math.max(0, this.vy); this.grounded = true; this.jets = Math.min(1, this.jets + dt * 0.5); } // (landed on top of it: well done)
    const q = this.grounded ? 9 : 0.5, tx = -gx * il, ty = il, tz = -gz * il; this.nx += (tx - this.nx) * Math.min(1, dt * q); this.ny += (ty - this.ny) * Math.min(1, dt * q); this.nz += (tz - this.nz) * Math.min(1, dt * q);
    this.speed = vf; this.spin += (this.grounded ? vf : k.go * 8) / WR * dt;
    if (this.plain) return [0, 0]; const wx = mod(this.x, L), wz = mod(this.z, L), jump = [wx - this.x, wz - this.z]; this.x = wx; this.z = wz; return jump; // (round the world)
  }
  basis(out = new THREE.Matrix4()) { // forward +x, up +y, right +z
    const up = new THREE.Vector3(this.nx, this.ny, this.nz).normalize(), f = new THREE.Vector3(Math.cos(this.yaw), 0, Math.sin(this.yaw)); f.addScaledVector(up, -f.dot(up)).normalize();
    return out.makeBasis(f, up, new THREE.Vector3().crossVectors(f, up));
  }
  build() {
    const g = new THREE.Group(), M = (color, metalness, roughness, emissive = 0) => new THREE.MeshStandardMaterial({ color, metalness, roughness, emissive });
    const foil = M(0xd9a227, 0.75, 0.38), white = M(0xc9ccd0, 0.1, 0.6), dark = M(0x1c1e22, 0.4, 0.6), tyre = M(0x55585e, 0.7, 0.5);
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, to = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); to.add(m); return m; }, box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (r, h, n = 16, r2 = r) => new THREE.CylinderGeometry(r, r2, h, n);
    add(box(1.95, 0.4, 1.1), foil, 0, 0.82, 0); add(box(2.06, 0.06, 1.24), white, 0, 1.06, 0); add(box(0.5, 0.2, 0.5), white, -0.2, 1.17, -0.25); add(box(1.0, 0.02, 0.5), dark, 0.2, 1.1, 0.3);
    add(cyl(0.16, 0.62, 10), dark, -1.22, 1.05, 0, 0, 0, 0.5); for (let i = 0; i < 6; i++) add(box(0.5, 0.5, 0.02), dark, -1.22, 1.05, 0, 0, i * Math.PI / 6, 0.5);
    add(cyl(0.045, 0.85, 8), white, 0.76, 1.5, 0); add(box(0.17, 0.2, 0.46), white, 0.78, 2.0, 0); for (const z of [-0.14, 0.14]) add(cyl(0.06, 0.06, 12), dark, 0.88, 2.0, z, 0, 0, Math.PI / 2);
    const dish = add(new THREE.SphereGeometry(0.42, 20, 8, 0, 6.283, 0, 0.9), white, -0.65, 1.42, 0.28, 0.5, 0, 2.6); dish.material = M(0xc9ccd0, 0.1, 0.5); dish.material.side = THREE.DoubleSide; add(cyl(0.025, 0.4, 6), dark, -0.65, 1.28, 0.28);
    this.lampMat = new THREE.MeshBasicMaterial({ color: 0x000000 }); for (const z of [-0.36, 0.36]) add(new THREE.SphereGeometry(0.075, 12, 8), this.lampMat, 1.0, 0.84, z);
    const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.03, 0.02) }); for (const z of [-0.45, 0.45]) add(box(0.03, 0.06, 0.14), tailMat, -0.99, 0.92, z);
    // on its back, over the generator: a round plate with Booze Elroy on it, like a mission patch (the owner, 2026-12-06)
    const pc = document.createElement("canvas"), px = pc.getContext("2d"), patch = new THREE.CanvasTexture(pc), im = new Image(); pc.width = pc.height = 256; patch.colorSpace = THREE.SRGBColorSpace; patch.anisotropy = 8;
    im.onload = () => { px.fillStyle = "#05060c"; px.fillRect(0, 0, 256, 256); px.strokeStyle = "#f2c400"; px.lineWidth = 9; px.beginPath(); px.arc(128, 128, 115, 0, 7); px.stroke(); px.imageSmoothingEnabled = false; px.drawImage(im, 48, 48, 160, 160); patch.needsUpdate = true; }; im.src = ELROY;
    add(cyl(0.262, 0.04, 40), white, -1.6, 1.06, 0, 0, 0, Math.PI / 2 - 0.22); const face = add(new THREE.CircleGeometry(0.244, 40), new THREE.MeshStandardMaterial({ map: patch, roughness: 0.6, emissive: 0xffffff, emissiveMap: patch, emissiveIntensity: 0.12 }), -1.6, 1.08, 0); face.rotation.set(0, -Math.PI / 2, 0); const lean = new THREE.Group(); lean.position.set(-1.6, 1.06, 0); lean.rotation.z = -0.22; g.add(lean); face.position.set(-0.024, 0, 0); lean.add(face);
    this.wheels = []; const groove = box(0.03, 0.27, 0.05);
    for (const x of WX) for (const z of [WZ, -WZ]) {
      const w = new THREE.Group(); w.position.set(x, WR, z); g.add(w); add(cyl(WR, 0.28, 20), tyre, 0, 0, 0, Math.PI / 2, 0, 0, w); add(cyl(0.15, 0.3, 10), foil, 0, 0, 0, Math.PI / 2, 0, 0, w);
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, t = add(groove, dark, Math.cos(a) * WR, Math.sin(a) * WR, 0, 0, 0, 0, w); t.rotation.set(Math.PI / 2, 0, 0); }
      this.wheels.push(w); const s = Math.sign(z); add(box(0.07, 0.5, 0.07), white, x * 0.86, 0.6, s * 0.66, s * 0.4, 0, x * 0.18);
    }
    add(box(2.0, 0.07, 0.07), white, 0, 0.72, 0.62); add(box(2.0, 0.07, 0.07), white, 0, 0.72, -0.62);
    return g;
  }
  pose(cam) { // drawn round the camera; each wheel on the ground under it
    this.basis(this.mesh.matrix); this.mesh.matrix.setPosition(near(this.x - cam.x), this.y - cam.y, near(this.z - cam.z)); this.mesh.matrixAutoUpdate = false;
    const e = this.mesh.matrix.elements;
    this.wheels.forEach((w, i) => { const x = WX[i >> 1], z = i & 1 ? -WZ : WZ, wx = this.x + e[0] * x + e[8] * z, wz = this.z + e[2] * x + e[10] * z, wy = this.y + e[1] * x + e[9] * z; const t = Math.max(-0.16, Math.min(0.2, this.ground(wx, wz) - wy)); w.position.y += (WR + (this.grounded ? t : -0.14) - w.position.y) * 0.4; w.rotation.z = -this.spin; if (i < 2) w.rotation.y = -this.steer * 0.4; w.rotation.order = "YXZ"; });
    this.mesh.updateMatrixWorld(true);
  }
}
