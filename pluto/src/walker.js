// You, out of the rover (the owner, 2026-12-08: "get out of the rover and walk around (anywhere)"): a suit, a helmet lamp, and Pluto's gravity: long, slow, floating jumps.
import { stepLength, G, L, mod, near, toButte, butteDist, BUTTE, butteTop } from "./world.js";
import { MOUTH } from "./cave.js";
const TALL = 1.65, R = 0.35, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Walker {
  constructor(ground, padH, cave, rover, door) { Object.assign(this, { g: ground, padH, cave, rover, door }); this.put(0, 0, 0); }
  put(x, z, yaw, y) { Object.assign(this, { x, z, yaw, pitch: 0, under: y !== undefined, y: y === undefined ? this.g.height(x, z) : y, vx: 0, vy: 0, vz: 0, ok: null, grounded: false, air: 0, hit: 0, pace: 0, bob: 0, eyeY: null }); this.y = this.ground(x, z); }
  ground(x, z) { return this.under ? this.cave.floor(x, this.y, z) : this.g.height(x, z); }
  room(x, y, z) { return [0.6, 1.3].every((h) => this.cave.sd(x, y + h, z) < -R - 0.05); }
  step(dt, k) { // k: go, side (-1..1), fast, jump
    const mx = near(this.x - MOUTH.x), rock = this.cave.sd(this.x, this.y + 0.9, this.z); this.under = mx < 1 && (rock < 0 || (this.under && mx < -20));
    if (!this.under) this.ok = null; else if (rock < -0.3) this.ok = [this.x, this.y, this.z]; else if (rock > -0.08 && this.ok) { [this.x, this.y, this.z] = this.ok; this.vx = this.vy = this.vz = 0; } // (as the rover: never into the rock)
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), l = Math.max(1, Math.hypot(k.go, k.side)), v = (k.fast ? 7.5 : 2.4) / l, /* (run 5 -> 6.25 -> 7.5 (2026-12-13): "a lot of long walks in this game", the owner, 2026-12-10) */ wx = (c * k.go - s * k.side) * v, wz = (s * k.go + c * k.side) * v, e = 1 - Math.exp(-dt * (this.grounded ? 7 : 0.9)); this.vx += (wx - this.vx) * e * (this.grounded || k.go || k.side ? 1 : 0); this.vz += (wz - this.vz) * e * (this.grounded || k.go || k.side ? 1 : 0);
    if (this.grounded) { const q = 0.35, gx = (this.ground(this.x + q, this.z) - this.ground(this.x - q, this.z)) / (2 * q), gz = (this.ground(this.x, this.z + q) - this.ground(this.x, this.z - q)) / (2 * q), st = Math.hypot(gx, gz); if (st > 1.1) { const up = (this.vx * gx + this.vz * gz) / st; if (up > 0) { this.vx -= gx / st * up; this.vz -= gz / st * up; } this.vx -= gx / st * 1.5 * dt; this.vz -= gz / st * 1.5 * dt; } } // (too steep to climb)
    if (k.jump && this.grounded) { this.vy = 2.2; this.grounded = false; this.air = 0.001; this.leapt = true; }
    this.vy -= G * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt; if (this.grounded) { const v = Math.hypot(this.vx, this.vz); this.pace += v * dt * 0.85 / stepLength(v, 0.66); }
    if (this.under) for (const h of [0.55, 1.35]) { const d = this.cave.sd(this.x, this.y + h, this.z) + R; if (d > 0) { const n = this.cave.grad(this.x, this.y + h, this.z); if (n[1] < -0.6) continue; const m = Math.min(d, 0.2), u = Math.max(0, n[1]), into = this.vx * n[0] + this.vy * u + this.vz * n[2]; this.x -= n[0] * m; this.z -= n[2] * m; this.y -= u * m; if (into > 0) { this.vx -= n[0] * into; this.vy -= u * into; this.vz -= n[2] * into; } } }
    const gh = this.ground(this.x, this.z), was = this.grounded; if (this.y <= gh || (was && !this.leapt && this.y - gh < 0.3)) { if (this.air > 0.5 && this.vy < -0.5) this.hit = Math.min(0.5, -this.vy / 8); this.y = gh; this.vy = Math.max(0, Math.min(0, this.vy)); this.grounded = true; this.air = 0; this.leapt = false; } else { this.grounded = false; this.air += dt; }
    { const r = this.rover, dx = near(this.x - r.x), dz = near(this.z - r.z), a = Math.cos(r.yaw), b = Math.sin(r.yaw), f = dx * a + dz * b, w = -dx * b + dz * a, F = 1.65 - Math.abs(f), W = 1.35 - Math.abs(w); if (F > 0 && W > 0 && Math.abs(this.y - r.y) < 1.6) { const pf = F < W ? F * Math.sign(f || 1) : 0, pw = F < W ? 0 : W * Math.sign(w || 1); this.x += a * pf - b * pw; this.z += b * pf + a * pw; } } // (the rover's in the way)
    { const q = this.under && this.door.ahead(this); if (q && q[0] < 0.5 && q[0] > -1.2 && Math.abs(q[1]) < 1.9) this.door.out(this, 0.5 - q[0]); }
    const b = toButte(this.x, this.z), d = butteDist(b.u, b.v) - 3, din = b.v + BUTTE.depth, bc = Math.cos(BUTTE.ang), bs = Math.sin(BUTTE.ang), top = this.padH + butteTop(b.u, b.v);
    if (din > -4 && din < 8 && Math.abs(b.u) < 2.9 && this.y < this.padH + 10) { const side = din > -1.5 ? Math.sign(b.u) * Math.max(0, Math.abs(b.u) - 2) : 0, deep = Math.max(0, din - 4.5); this.x += bs * side - bc * deep; this.z -= bc * side + bs * deep; } // (the maze in the rock is for the rover)
    else if (d < 0 && this.y < top - 2) { const e2 = 0.2, nu = (butteDist(b.u + e2, b.v) - butteDist(b.u - e2, b.v)) / (2 * e2), nv = (butteDist(b.u, b.v + e2) - butteDist(b.u, b.v - e2)) / (2 * e2), ox = -bs * nu + bc * nv, oz = bc * nu + bs * nv, m = Math.min(-d, 0.5); this.x += ox * m; this.z += oz * m; }
    else if (butteDist(b.u, b.v) < 0 && this.y < top + 1.2) { this.y = top + 1.2; this.vy = Math.max(0, this.vy); this.grounded = true; this.air = 0; this.leapt = false; }
    this.x = mod(this.x, L); this.z = mod(this.z, L);
  }
  eye(dt) { const v = this.grounded ? Math.min(1, Math.hypot(this.vx, this.vz) / 3) : 0; this.bob += (v - this.bob) * Math.min(1, dt * 6); if (this.eyeY === null || Math.abs(this.eyeY - this.y) > 0.5) this.eyeY = this.y; this.eyeY += (this.y - this.eyeY) * Math.min(1, dt * 16); this.pitch = clamp(this.pitch, -1.45, 1.45); return this.eyeY + TALL + 0.04 * this.bob * Math.cos(this.pace / 0.85 * Math.PI * 2); }
}
