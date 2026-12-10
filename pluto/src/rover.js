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
  build() { // (rebuilt 2026-12-09, the owner: "spruce that baby up": the dish stands clear of the deck, a finned power unit, a real suspension with shocks, the patch on a plate of its own)
    const g = new THREE.Group(), M = (color, metalness, roughness, emissive = 0) => new THREE.MeshStandardMaterial({ color, metalness, roughness, emissive });
    const foil = M(0xd9a227, 0.75, 0.38), white = M(0xd3d6da, 0.1, 0.55), dark = M(0x1c1e22, 0.4, 0.6), tyre = M(0x3a3c40, 0.2, 0.85), steel = M(0x9aa0a8, 0.8, 0.35), cell = M(0x101828, 0.6, 0.25), black = M(0x08090b, 0.3, 0.4);
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, to = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); to.add(m); return m; }, box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (r, h, n = 16, r2 = r) => new THREE.CylinderGeometry(r, r2, h, n);
    const rod = (a, b, r, mat) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = add(cyl(r, A.distanceTo(B), 8), mat, 0, 0, 0); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return m; };
    // the body: gold foil, a white deck with a lip, seams down its sides
    add(box(1.95, 0.4, 1.1), foil, 0, 0.82, 0); add(box(2.06, 0.06, 1.24), white, 0, 1.06, 0); add(box(2.08, 0.03, 1.26), steel, 0, 1.025, 0);
    for (const x of [-0.5, 0.15, 0.7]) for (const z of [-0.552, 0.552]) add(box(0.012, 0.36, 0.006), dark, x, 0.82, z);
    add(box(1.5, 0.05, 0.9), dark, 0, 0.6, 0); // (the belly pan)
    // the front: a dark face with the lamps in round bezels, a bumper bar
    add(box(0.03, 0.26, 1.0), black, 0.985, 0.84, 0); this.lampMat = new THREE.MeshBasicMaterial({ color: 0x000000 }); for (const z of [-0.36, 0.36]) { add(cyl(0.1, 0.05, 20), steel, 1.0, 0.84, z, 0, 0, Math.PI / 2); add(new THREE.SphereGeometry(0.075, 14, 8), this.lampMat, 1.0, 0.84, z); }
    add(box(0.06, 0.06, 1.18), steel, 1.04, 0.66, 0); for (const z of [-0.45, 0.45]) add(box(0.08, 0.1, 0.05), steel, 1.0, 0.7, z);
    // the mast: a collar, the pole, a head with two eyes and a smaller one
    add(cyl(0.09, 0.06, 16), steel, 0.76, 1.12, 0); add(cyl(0.045, 0.85, 10), white, 0.76, 1.5, 0); add(cyl(0.06, 0.05, 12), steel, 0.76, 1.9, 0);
    add(box(0.17, 0.2, 0.46), white, 0.78, 2.0, 0); add(box(0.2, 0.025, 0.48), steel, 0.78, 2.11, 0); for (const z of [-0.14, 0.14]) { add(cyl(0.065, 0.05, 16), steel, 0.87, 2.0, z, 0, 0, Math.PI / 2); add(cyl(0.045, 0.052, 16), black, 0.875, 2.0, z, 0, 0, Math.PI / 2); } add(cyl(0.025, 0.04, 10), black, 0.87, 2.06, 0, 0, 0, Math.PI / 2);
    // solar cells on the deck, a grid of dark panes
    add(box(0.64, 0.02, 0.58), steel, 0.2, 1.1, -0.28); for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) add(box(0.145, 0.012, 0.17), cell, 0.2 - 0.24 + i * 0.158 - 0.0, 1.115, -0.28 - 0.18 + k * 0.18);
    // the dish: on a post, well clear of the deck, a feed in its middle; a whip antenna beside it
    { const dg = new THREE.Group(); dg.position.set(-0.42, 1.52, 0.3); dg.rotation.set(0.35, 0, 0.55); g.add(dg); add(cyl(0.03, 0.42, 8), steel, -0.42, 1.3, 0.3); add(cyl(0.07, 0.04, 12), steel, -0.42, 1.1, 0.3); add(new THREE.SphereGeometry(0.06, 12, 8), steel, -0.42, 1.5, 0.3);
      const bowl = add(new THREE.SphereGeometry(0.42, 28, 8, 0, 2 * Math.PI, 0, 0.78), M(0xdfe2e6, 0.15, 0.45), 0, 0.42, 0, Math.PI, 0, 0, dg); bowl.material.side = THREE.DoubleSide; bowl.position.y = 0.42 + 0.02;
      for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * Math.PI, r = 0.27; const st = add(cyl(0.008, 0.26, 5), steel, 0, 0, 0, 0, 0, 0, dg); const A = new THREE.Vector3(Math.cos(a) * r, 0.17, Math.sin(a) * r), B = new THREE.Vector3(0, 0.3, 0); st.position.copy(A).add(B).multiplyScalar(0.5); st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); }
      add(cyl(0.025, 0.06, 10), dark, 0, 0.31, 0, 0, 0, 0, dg); }
    add(cyl(0.006, 0.9, 5), black, -0.05, 1.54, 0.52); add(new THREE.SphereGeometry(0.014, 6, 4), black, -0.05, 1.99, 0.52);
    // the power unit at the back: a finned canister leaning back, on two struts
    { const pg = new THREE.Group(); pg.position.set(-0.78, 1.3, -0.26); pg.rotation.z = 0.32; g.add(pg); add(cyl(0.11, 0.5, 18), dark, 0, 0, 0, 0, 0, 0, pg); for (const y of [-0.27, 0.27]) add(cyl(0.125, 0.04, 18), steel, 0, y, 0, 0, 0, 0, pg);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * Math.PI, f = add(box(0.1, 0.44, 0.012), dark, Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15, 0, -a, 0, pg); f.material = M(0x5a5f68, 0.6, 0.45); }
      rod([-0.62, 1.09, -0.26], [-0.74, 1.2, -0.26], 0.03, steel); rod([-0.95, 1.09, -0.26], [-0.86, 1.2, -0.26], 0.03, steel); }
    // the tail lights
    const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.03, 0.02) }); for (const z of [-0.45, 0.45]) { add(box(0.02, 0.08, 0.16), black, -0.985, 0.92, z); add(box(0.03, 0.06, 0.14), tailMat, -0.99, 0.92, z); }
    // on its back: a round plate with Booze Elroy on it, like a mission patch (the owner, 2026-12-06), now on a white panel standing at the deck's back edge
    const pc = document.createElement("canvas"), px = pc.getContext("2d"), patch = new THREE.CanvasTexture(pc), im = new Image(); pc.width = pc.height = 256; patch.colorSpace = THREE.SRGBColorSpace; patch.anisotropy = 8;
    im.onload = () => { px.fillStyle = "#05060c"; px.fillRect(0, 0, 256, 256); px.strokeStyle = "#f2c400"; px.lineWidth = 9; px.beginPath(); px.arc(128, 128, 115, 0, 7); px.stroke(); px.imageSmoothingEnabled = false; px.drawImage(im, 48, 48, 160, 160); patch.needsUpdate = true; }; im.src = ELROY;
    { const lean = new THREE.Group(); lean.position.set(-1.0, 1.09, 0); lean.rotation.z = -0.18; g.add(lean); add(box(0.04, 0.6, 0.62), white, 0, 0.3, 0, 0, 0, 0, lean); add(box(0.05, 0.03, 0.64), steel, 0, 0.6, 0, 0, 0, 0, lean);
      add(cyl(0.262, 0.02, 40), steel, -0.026, 0.3, 0, 0, 0, Math.PI / 2, lean); const face = add(new THREE.CircleGeometry(0.244, 40), new THREE.MeshStandardMaterial({ map: patch, roughness: 0.6, emissive: 0xffffff, emissiveMap: patch, emissiveIntensity: 0.12 }), -0.037, 0.3, 0, 0, -Math.PI / 2, 0, lean); face.renderOrder = 1;
      rod([-0.9, 1.09, -0.25], [-0.99, 1.45, -0.25], 0.015, steel); rod([-0.9, 1.09, 0.25], [-0.99, 1.45, 0.25], 0.015, steel); }
    // the suspension: a beam each side on a pivot, a shock down to every wheel (sleeve on the beam, the rod with the wheel), the wheel on an axle
    for (const s of [-1, 1]) { add(box(2.24, 0.07, 0.07), white, 0, 0.76, s * 0.64); add(cyl(0.09, 0.1, 16), steel, 0, 0.76, s * 0.6, Math.PI / 2, 0, 0); for (const x of WX) { add(cyl(0.04, 0.3, 10), steel, x, 0.6, s * 0.64); add(box(0.12, 0.05, 0.1), white, x, 0.75, s * 0.64); } }
    this.wheels = []; this.spinners = []; const tread = box(0.055, 0.04, 0.29);
    for (const x of WX) for (const z of [WZ, -WZ]) {
      const s = Math.sign(z), w = new THREE.Group(); w.position.set(x, WR, z); g.add(w); add(cyl(0.022, 0.32, 8), M(0xc8ccd2, 0.9, 0.25), 0, 0.16, -s * 0.22, 0, 0, 0, w); add(cyl(0.03, 0.14, 8), steel, 0, 0, -s * 0.15, Math.PI / 2, 0, 0, w); add(box(0.08, 0.08, 0.06), steel, 0, 0.02, -s * 0.22, 0, 0, 0, w);
      const sp = new THREE.Group(); w.add(sp); add(cyl(WR - 0.02, 0.28, 24), tyre, 0, 0, 0, Math.PI / 2, 0, 0, sp); add(cyl(0.2, 0.29, 20), foil, 0, 0, 0, Math.PI / 2, 0, 0, sp); add(cyl(0.07, 0.3, 12), steel, 0, 0, 0, Math.PI / 2, 0, 0, sp);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * Math.PI; add(box(0.03, 0.15, 0.02), steel, Math.cos(a) * 0.12, Math.sin(a) * 0.12, s * 0.14, 0, 0, a + Math.PI / 2, sp); }
      for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * Math.PI; add(tread, dark, Math.cos(a) * (WR - 0.01), Math.sin(a) * (WR - 0.01), 0, 0, 0, a - Math.PI / 2, sp); } // (grousers across the tyre)
      this.wheels.push(w); this.spinners.push(sp);
    }
    return g;
  }
  pose(cam) { // drawn round the camera; each wheel on the ground under it
    this.basis(this.mesh.matrix); this.mesh.matrix.setPosition(near(this.x - cam.x), this.y - cam.y, near(this.z - cam.z)); this.mesh.matrixAutoUpdate = false;
    const e = this.mesh.matrix.elements;
    this.wheels.forEach((w, i) => { const x = WX[i >> 1], z = i & 1 ? -WZ : WZ, wx = this.x + e[0] * x + e[8] * z, wz = this.z + e[2] * x + e[10] * z, wy = this.y + e[1] * x + e[9] * z; const t = Math.max(-0.16, Math.min(0.2, this.ground(wx, wz) - wy)); w.position.y += (WR + (this.grounded ? t : -0.14) - w.position.y) * 0.4; this.spinners[i].rotation.z = -this.spin; if (i < 2) w.rotation.y = -this.steer * 0.4; });
    this.mesh.updateMatrixWorld(true);
  }
}
