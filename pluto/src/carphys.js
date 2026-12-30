// THE CAR's physics (the owner, 2026-12-19: "fix the car physics. Make it feel like a car from ... another popular open-world game that features a lot of GRAND driving
// in AUTOs"; "bonus points for spinning out or at least reacting with something other than just stopping dead when you run into something"). No DOM, no three: tested in node.
// A rigid body on the street's plane: mass and a turning inertia, rear-wheel drive, four tires as two axles, each one's sideways grip from its slip angle on a
// Pacejka-like curve (rising to a peak, falling off past it, so a car sliding wide stays sliding until you catch it). Weight shifts forward under braking and back
// under power, so braking into a corner tucks the nose in and lifting can swing the tail. The rear axle's grip is shared between driving and cornering (power out
// of a corner and the tail steps out; floor it from a standstill and the tires spin). Ctrl (was Shift): the hand brake locks the rear wheels: their sideways grip mostly gone,
// the car pivots round its front and slides; let go, gas, and counter-steer to hold the drift. A light stability help keeps it catchable (arcade, not a simulator).
// Hitting things: an impulse at the point that touched, bounce and friction both, so a glancing blow kicks the car round and a corner clipped at speed spins it.
// Directions: yaw 0 = +x; forward f = (cos, sin); right r = (-sin, cos); yaw rate w > 0 turns toward the right.
export const PHYS = { m: 1250, I: 1750, a: 1.15, b: 1.25, h: 0.52, mu: 1.45, muX: 1.3, B: 12, C: 1.42, P: 210000, Fcap: 10500, cd: 2.6, roll: 240, top: 42, boostTop: 65, rev: 11 };
const G = 9.81, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sgn = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);

export function carPhysics(S, { blocked, pts }) {
  const { m, I, a, b, h, mu, muX, B, C, P, Fcap, cd } = PHYS, L = a + b; let ax = 0;
  const curve = (al) => Math.sin(C * Math.atan(B * al)); /* (sideways grip for a slip angle: a peak near 9 degrees, about 80 percent of it well past) */
  const corners = (x, z, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return pts.map(([fx, fz]) => [x + fx * c - fz * s, z + fx * s + fz * c]); };
  const fits = (x, z, yaw) => corners(x, z, yaw).every(([px, pz]) => !blocked(px, pz));
  // one step: ctl { go -1..1, side -1..1, hb bool, on bool (someone's at the wheel) }
  return function step(dt, ctl) {
    const c = Math.cos(S.yaw), s = Math.sin(S.yaw); const u = S.vx * c + S.vz * s, v = -S.vx * s + S.vz * c, w = S.w, sp = Math.hypot(u, v);
    const on = ctl.on, go = on ? ctl.go : 0, side = on ? ctl.side : 0, hb = !on || ctl.hb;
    // steering: lock shrinks with speed; more when the car's sliding (you can counter-steer a drift); quick to center
    const beta = Math.atan2(v, Math.max(Math.abs(u), 1)), lock = (1 - 0.07 * Math.min(1, Math.abs(u) / 9)) * Math.min(0.58 / (1 + Math.abs(u) / 13), 0.12 + L * mu * G / Math.max(1, u * u)) + /* (at speed, about what the tires can use) */ (side * w < 0 ? Math.min(0.35, Math.abs(beta) * 0.9) : 0), want = side * lock; /* (the extra only for counter-steering: steered with the spin it fed it) */
    if (!side) S.steer -= S.steer * Math.min(1, dt * 4.2); else { const r = (want * S.steer < 0 ? 1 / 0.175 : 1 / 0.275) * lock; S.steer += clamp(want - S.steer, -dt * r, dt * r); } const d = S.steer; /* (the wheel winds back over half a second or so when you let go (the owner: 'not instantaneous'), and turns in over a bit more than a quarter of one; 0.24 s, and 7 percent more lock on the move, until the owner's "toning down the steering wheel's sensitivity JUST a touch", 2026-12-30) */
    // the load on each axle, shifting with the last step's pull
    const Nf = clamp(m * G * b / L - m * ax * h / L, 0.25 * m * G, 0.75 * m * G), Nr = m * G - Nf;
    // engine, brakes: what each axle's wheels want along themselves
    let drive = 0, brakeF = 0, brakeR = 0, wantDir = 0; const fwd = u > 0.6 ? 1 : u < -0.6 ? -1 : 0;
    if (go > 0) { if (fwd < 0) { brakeF = 0.9; brakeR = 0.9; } else drive = go * (ctl.boost ? Math.min(Fcap * 1.25, P * 3.4 / Math.max(2, Math.abs(u))) : Math.min(Fcap, P / Math.max(2, Math.abs(u)))) * (u > (ctl.boost ? PHYS.boostTop : PHYS.top) ? 0 : 1); } /* (the boost (the owner, 2026-12-19: "I feel the need for speed"): over three times the power and a top speed of 65 m/s, about 145 mph) */
    else if (go < 0) { if (fwd > 0) { brakeF = 0.9; brakeR = 0.9; } else drive = go * Math.min(6500, 60000 / Math.max(2, Math.abs(u))) * (u < -PHYS.rev ? 0 : 1); }
    if (hb) { drive = 0; brakeR = 1; } /* (the hand brake: the clutch in, the back wheels locked) */
    // the rear axle: drive or the locked brake along it, the rest of its grip for cornering; wheelspin when asking more than it has
    const capR = muX * Nr; let Fxr = 0, spin = 0, lockR = false;
    if (brakeR && Math.abs(u) > 0.3) { lockR = hb; Fxr = -sgn(u) * capR * (hb ? 0.75 : brakeR * 0.95); } else if (brakeR) Fxr = -u * m * 0.5 * 4; else { const tc = capR * (Math.abs(beta) > 0.12 ? 0.7 : 0.9); /* (the gas stays on through a turn (the owner); only eased while it's actually sliding) */ Fxr = clamp(drive, -tc, tc); spin = Math.abs(u) < 4 && !side ? Math.min(1, Math.max(0, Math.abs(drive) / capR - 1) * 2.2) : 0; } /* (traction control: never more drive than leaves the back tires grip to corner with; the owner: one turn and it spun 'like a broken grocery cart after an ice storm') */
    const latCapR = Math.sqrt(Math.max(0, (mu * Nr) ** 2 - Fxr * Fxr * 0.35)) * (lockR ? 0.42 : 1);
    const ar = Math.atan2(v - b * w, Math.max(Math.abs(u), 3)), Fyr = -latCapR * Math.sin(C * Math.atan(B * 0.8 * ar)); /* (the back tires a touch softer and wider-peaked: the car settles rather than snaps) */
    // the front axle: brakes along the wheels, cornering across them
    const ul = u * Math.cos(d) + (v + a * w) * Math.sin(d), vl = -u * Math.sin(d) + (v + a * w) * Math.cos(d);
    const Fxf = brakeF && Math.abs(ul) > 0.3 ? -sgn(ul) * muX * Nf * brakeF * 0.95 : 0, af = Math.atan2(vl, Math.max(Math.abs(ul), 3)), Fyf = -Math.sqrt(Math.max(0, (mu * Nf) ** 2 - Fxf * Fxf * 0.35)) * curve(af);
    // drag and rolling; the engine holding it back off the gas
    const drag = cd * u * Math.abs(u) + PHYS.roll * sgn(u) + (go === 0 && on ? 450 * sgn(u) : 0) + (!on ? 2600 * sgn(u) : 0);
    const kick = ctl.boost && go > 0 && !hb && u > 8 && u < PHYS.boostTop ? Math.min(9000, P * 2.2 / Math.max(8, u)) * Math.min(1, (PHYS.boostTop - u) / 4) : 0; /* (the boost past what the tires would pass on: a push from behind, arcade-style, once rolling; nothing in a slide) */
    let Fx = Fxr + kick + Fxf * Math.cos(d) - Fyf * Math.sin(d) - drag, Fy = Fyr + Fxf * Math.sin(d) + Fyf * Math.cos(d);
    let tq = a * (Fxf * Math.sin(d) + Fyf * Math.cos(d)) - b * Fyr;
    // a light hand: past a skid, pull the spin back toward what the wheels say (not on the hand brake)
    { const lim = mu * G * 1.05 / Math.max(2, Math.abs(u)), wk = clamp(u * Math.tan(d) / L, -lim, lim), ex = Math.abs(w) > Math.abs(wk) || w * wk < 0 ? w - wk : 0; if (!hb) tq += -I * ex * (Math.abs(beta) > 0.45 ? 1.8 : 1.0) * clamp(Math.abs(u) / 6, 0, 1); } /* (only ever calming a spin past what the wheels ask, never adding one) */
    // at a crawl the tire model can't be trusted: there the car just goes where its wheels point
    const crawl = clamp(1 - sp / 3.5, 0, 1);
    ax = Fx / m; S.ax = ax; S.ay = Fy / m;
    let nu = u + (Fx / m) * dt, nv = v + (Fy / m) * dt, nw = w + (tq / I) * dt;
    if (fwd !== 0 && sgn(nu) !== fwd && !drive) nu = 0; /* (brakes stop it; they don't send it back) */ if (!on && Math.abs(nu) < 0.4) nu = 0;
    // the arcade's hand (as those games do it): the car's sideways skid pulled back in hard, and a spin past what the wheels ask cut off, unless you've used the hand brake;
    // after it, a moment's grace for the slide, then the grip comes back. Let go of the keys and it straightens up.
    if (hb && on && Math.abs(u) > 3) S.drift = 1; else S.drift = Math.max(0, (S.drift || 0) - dt / 1.1);
    { const g = 1 - S.drift; nv *= 1 - Math.min(1, dt * 5.5 * g); const lim = mu * G * 1.1 / Math.max(3, Math.abs(nu)), wk = Math.abs(nu) * Math.tan(d) / L * sgn(nu), wt = clamp(wk, -lim, lim); if (!hb) nw += (wt - nw) * Math.min(1, dt * (2 + 9 * g)); }
    if (crawl > 0) { nv *= 1 - crawl * Math.min(1, dt * 12); nw += (nu * Math.tan(d) / L - nw) * crawl * Math.min(1, dt * 14); }
    S.vx = nu * c - nv * s; S.vz = nu * s + nv * c; S.w = nw;
    // where that takes it, unless something's in the way
    const nyaw = S.yaw + nw * dt, nx = S.x + S.vx * dt, nz = S.z + S.vz * dt;
    if (fits(nx, nz, nyaw)) { S.x = nx; S.z = nz; S.yaw = nyaw; }
    else { // the touch: where, and which way the world pushes back
      const P2 = corners(nx, nz, nyaw).filter(([px, pz]) => blocked(px, pz)); let cx = 0, cz = 0; for (const [px, pz] of P2) { cx += px; cz += pz; } cx /= P2.length; cz /= P2.length;
      let n1 = 0, n2 = 0; for (let k = 0; k < 16; k++) { const t = k / 16 * 2 * Math.PI, dx = Math.cos(t), dz = Math.sin(t); if (!blocked(cx + dx * 0.45, cz + dz * 0.45)) { n1 += dx; n2 += dz; } }
      let nl = Math.hypot(n1, n2); if (nl < 1e-3) { n1 = S.x - cx; n2 = S.z - cz; nl = Math.hypot(n1, n2) || 1; } n1 /= nl; n2 /= nl;
      const rx = cx - S.x, rz = cz - S.z, pvx = S.vx - S.w * rz, pvz = S.vz + S.w * rx, vn = pvx * n1 + pvz * n2; /* (the touching point's own speed: the car's, and its turning) */
      if (vn < 0) { const rn = rx * n2 - rz * n1, e = 0.32, j = -(1 + e) * vn / (1 / m + rn * rn / I); /* (bounce) */
        const tx = -n2, tz = n1, vt = pvx * tx + pvz * tz, rt = rx * tz - rz * tx, jt = clamp(-vt / (1 / m + rt * rt / I), -0.35 * j, 0.35 * j); /* (and scrape) */
        S.vx += (j * n1 + jt * tx) / m; S.vz += (j * n2 + jt * tz) / m; S.w += (rn * j + rt * jt) / I; S.hit = Math.max(S.hit || 0, -vn); if (-vn > 2.5) S.drift = Math.max(S.drift || 0, Math.min(1, -vn / 9)); } /* (a real knock lets go of the arcade's hand: it spins and slides off what it hit (the owner: 'bonus points for spinning out')) */
      { const cn = S.vx * n1 + S.vz * n2; if (cn < 0) { S.vx -= cn * 1.25 * n1; S.vz -= cn * 1.25 * n2; } } /* (and the body as a whole comes off it: no more creeping into the wall) */
      { const tx2 = S.x + S.vx * dt, tz2 = S.z + S.vz * dt, ty = S.yaw + S.w * dt; if (fits(tx2, tz2, ty)) { S.x = tx2; S.z = tz2; S.yaw = ty; } else if (fits(tx2, tz2, S.yaw)) { S.x = tx2; S.z = tz2; S.w *= 0.5; } else if (fits(S.x, S.z, ty)) S.yaw = ty; } /* (glancing: it scrapes along) */
      if (!fits(S.x, S.z, S.yaw)) { S.x += n1 * 0.04; S.z += n2 * 0.04; } /* (stuck already: ease it out) */ }
    S.spin2 = spin; S.slipR = Math.abs(ar); S.slipF = Math.abs(af); S.lockR = lockR && Math.abs(u) > 1; S.push = drive; S.u = u;
  };
}
