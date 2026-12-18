// The shark (the owner, 2026-12-18, "a huge Jaws fan": very occasionally a fin comes up out at sea, tows its floats along for a while and goes back under). Our own take,
// nothing of the film's: a dark dorsal fin (now and then the tip of its tail behind it), a wake, the shadow of its body under the surface, and four round buoys on lines
// in the ghosts' colors, coming up one after another where it surfaced and pulled under one after another where it dives. Silent (the beach is the owner's sleep aid).
// Only by day, never during the fireworks; out past the breakers, never under the pier or by the coaster's concrete; laid across where you're looking, so it isn't missed
// entirely, though nothing waits for you to look. B.shark() starts one now (tests).
import * as THREE from "three";
import { SEA } from "./beachboat.js";
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, rnd = (a, b) => a + (b - a) * Math.random();
const SPEED = 2.3, RISE = 3, DIVE = 4.5, LAGS = [2.4, 3.5, 4.6, 5.7], COLORS = [0xd8281e, 0xf0a0c4, 0x38c8d8, 0xf0983a]; /* (Blinky, Pinky, Inky, Clyde) */ const SIDE = [0.5, -0.7, 0.3, -0.4];

function finGeo(h, back) { // a dorsal fin, leading edge toward +x, swept back, its foot under the water; thinner toward the tip
  const s = new THREE.Shape(); s.moveTo(0.5 * h, -0.35 * h); s.lineTo(0.48 * h, 0); s.quadraticCurveTo(0.26 * h, 0.62 * h, -back * h, h); s.quadraticCurveTo(-0.24 * h, 0.42 * h, -0.62 * h, 0); s.lineTo(-0.66 * h, -0.35 * h); s.lineTo(0.5 * h, -0.35 * h);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.07 * h, bevelEnabled: true, bevelThickness: 0.025 * h, bevelSize: 0.02 * h, bevelSegments: 2, curveSegments: 14 }); g.translate(0, 0, -0.035 * h);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, p.getZ(i) * (1 - 0.65 * clamp(y / h, 0, 1))); } g.computeVertexNormals(); return g;
}
function canvasTex(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

export function planRun(eye, dir, any, ok) { /* (a path that keeps to good water, ok(x, z), all the while anything shows, at least 20 m from you; or null) */ const look = Math.atan2(dir.z, dir.x);
    for (let k = 0; k < 60; k++) { const D = rnd(40, 75), a = any ? rnd(-PI, PI) : look + rnd(-0.6, 0.6), r = rnd(40, k < 30 ? 95 : 140), mx = eye.x + Math.cos(a) * r, mz = eye.z + Math.sin(a) * r, h0 = a + PI / 2 * (Math.random() < 0.5 ? 1 : -1) + rnd(-0.5, 0.5), ph = rnd(0, 2 * PI), wob = rnd(0.15, 0.4);
      const pts = [], T0 = -10, T1 = D + DIVE + LAGS[3] + 4, st = 0.25; let x = 0, z = 0, mi = 0; for (let t = T0; t <= T1; t += st) { const h = h0 + wob * Math.sin(t * 0.06 + ph) + 0.08 * Math.sin(t * 0.23 + ph * 2); pts.push([x, z, h]); if (Math.abs(t - D / 2) < st / 2) mi = pts.length - 1; x += Math.cos(h) * SPEED * st; z += Math.sin(h) * SPEED * st; }
      const sx = mx - pts[mi][0], sz = mz - pts[mi][1]; let good = true, near = 1e9; for (let i = 0; i < pts.length && good; i++) { const p = pts[i]; p[0] += sx; p[1] += sz; const t = T0 + i * st; if (t > -LAGS[3] - 1 && t < D + DIVE + 1) { if (!ok(p[0], p[1])) good = false; near = Math.min(near, Math.hypot(p[0] - eye.x, p[1] - eye.z)); } }
      if (good && near > 20) return { pts, T0, st, D, t: -1, end: T1 - 2 }; }
    return null; }

export function makeShark(root, X) { // X: hz, waterH(x, z, t), shoreZ, blocks(x, z), time()
  const group = new THREE.Group(); group.visible = false; root.add(group);
  const skin = X.hz(new THREE.MeshStandardMaterial({ color: 0x3b4249, roughness: 0.38, metalness: 0.05 }));
  const fin = new THREE.Mesh(finGeo(1.2, 0.34), skin), tail = new THREE.Mesh(finGeo(0.75, 0.5), skin); group.add(fin, tail);
  // the wake: a vee of foam opening behind the fin, brightest at its point
  const wakeT = canvasTex(128, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = Math.random() ** 0.8, side = Math.random() < 0.5 ? -1 : 1, spread = 0.06 + v * 0.42, x = w / 2 + side * spread * w * (0.85 + 0.3 * Math.random()) + (Math.random() - 0.5) * 10 * v, y = v * h, a = (1 - v) ** 1.6 * 0.5; g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(x, y, 1 + 2.5 * Math.random() * (1 - v * 0.5), 0, 2 * PI); g.fill(); } const r = g.createRadialGradient(w / 2, 8, 0, w / 2, 8, 30); r.addColorStop(0, "rgba(255,255,255,0.85)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, w, 60); });
  const foamM = (map) => X.hz(new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1, color: 0xe8eef0, polygonOffset: true, polygonOffsetFactor: -2 }));
  const flat = (w, l, m) => { const g = new THREE.PlaneGeometry(w, l); g.rotateX(-PI / 2); const o = new THREE.Mesh(g, m); o.renderOrder = 3; group.add(o); return o; };
  const wakeM = foamM(wakeT), wake = flat(3.8, 8.5, wakeM); wake.geometry.rotateY(PI / 2); wake.geometry.translate(-4.25 + 0.65, 0, 0); /* (its point at the fin, opening behind it) */
  // its body's shadow under the water
  const bodyT = canvasTex(64, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, "rgba(0,0,0,0.9)"); r.addColorStop(0.6, "rgba(0,0,0,0.5)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.setTransform(1, 0, 0, h / w, 0, 0); g.fillRect(0, 0, w, w); });
  const bodyM = new THREE.MeshBasicMaterial({ map: bodyT, transparent: true, depthWrite: false, color: 0x0a1a22, opacity: 0, polygonOffset: true, polygonOffsetFactor: -1 }), body = flat(1.5, 5.6, bodyM); body.geometry.rotateY(PI / 2); body.geometry.translate(-1.4, 0, 0);
  // the buoys: round floats with a dark band and a ring on top, each on its line, a ring of foam round it
  const ringT = canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, w * 0.22, w / 2, w / 2, w / 2); r.addColorStop(0, "rgba(255,255,255,0)"); r.addColorStop(0.35, "rgba(255,255,255,0.7)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const band = X.hz(new THREE.MeshStandardMaterial({ color: 0x222428, roughness: 0.6 })), lineM = X.hz(new THREE.MeshStandardMaterial({ color: 0x6a5a3e, roughness: 0.9 }));
  const buoys = COLORS.map((c, i) => { const o = new THREE.Group(), m = X.hz(new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 })), R = 0.42;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 20, 14), m); ball.scale.y = 0.9; const bd = new THREE.Mesh(new THREE.TorusGeometry(R * 0.995, 0.035, 6, 28), band); bd.rotation.x = PI / 2; bd.position.y = -0.04;
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 6, 14), band); eye.position.y = R * 0.9 + 0.05; const ln = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.4, 5), lineM); ln.geometry.translate(0, -0.7, 0); ln.rotation.z = -1.0; /* (down under the water toward the fin) */
    o.add(ball, bd, eye, ln); group.add(o); const ring = flat(1.6, 1.6, foamM(ringT)); ring.material.opacity = 0; return { o, ring, R }; });
  // the run: a path worked out beforehand, from before it comes up to after the last float has gone under
  let run = null, wait = rnd(4, 12) * 60;
  const water = (x, z) => X.waterH(x, z, X.time());
  const ok = (x, z) => { const v = z - X.shoreZ(x); if (v < 32 || z > 260 || x < -150 || x > 82) return false; if (x > 19 && x < 37 && z < 120) return false; /* (the pier) */ if (x < -30 && z < 84) return false; /* (the coaster's concrete) */ for (const [dx, dz] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) if (X.blocks?.(x + dx, z + dz)) return false; return true; };
  const plan = (eye, dir, any) => planRun(eye, dir, any, ok);
  const at = (t) => { const r = run, f = clamp((t - r.T0) / r.st, 0, r.pts.length - 1.001), i = Math.floor(f), u = f - i, a = r.pts[i], b = r.pts[i + 1]; let dh = b[2] - a[2]; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + dh * u]; };
  const up = (t) => sm(0, RISE, t) * (1 - sm(run.D, run.D + DIVE, t)); /* (how far out of the water: 0 under, 1 cruising) */
  function start(eye, dir) { run = plan(eye, dir, false) || plan(eye, dir, true); if (run) group.visible = true; return !!run; }
  return {
    get on() { return !!run; }, get fin() { return run ? fin.position : null; }, /* (where it is, in the beach's own frame: tests) */
    now(eye, dir) { return start(eye, dir); },
    frame(dt, eye, dir, night, busy) { dt = Math.min(dt, 0.05);
      if (!run) { if ((wait -= dt) > 0) return; if (night > 0.2 || busy || !start(eye, dir)) { wait = 60; return; } wait = rnd(9, 22) * 60; }
      const r = run; r.t += dt; const t = r.t; if (t > r.end) { run = null; group.visible = false; return; } const T = X.time();
      const [x, z, h] = at(t), k = up(t), y = water(x, z); fin.position.set(x, y - (1 - k) * 1.3 - 0.04 * Math.sin(T * 1.3), z); fin.rotation.set(0.04 * Math.sin(T * 0.9), -h, 0.05 * Math.sin(t * 2.2)); fin.visible = k > 0.001;
      { const [tx, tz, th] = at(t - 1.5), sw = Math.sin(t * 2.2 - 0.8), ty = clamp(-0.34 + 0.3 * Math.sin(t * 0.31 + 1.7) + 0.12 * Math.sin(t * 0.83), -0.6, 0.0); tail.position.set(tx - Math.cos(th) * 1.8 + Math.sin(th) * sw * 0.35, water(tx, tz) + ty - (1 - k) * 1.2, tz - Math.sin(th) * 1.8 - Math.cos(th) * sw * 0.35); tail.rotation.set(0, -th + PI + 0.35 * sw, 0); tail.visible = k > 0.001; } /* (the tip of its tail, swinging, breaking the surface only now and then) */
      wake.position.set(x, y + 0.03, z); wake.rotation.y = -h; wakeM.opacity = k * (0.75 + 0.15 * Math.sin(T * 7.3)); body.position.set(x, y + 0.02, z); body.rotation.y = -h; bodyM.opacity = 0.28 * sm(-2, RISE, t) * (1 - sm(r.D, r.D + DIVE * 0.8, t));
      buoys.forEach((b, i) => { const tb = t - LAGS[i], [bx0, bz0, bh] = at(tb), off = SIDE[i] * (1 + 0.3 * Math.sin(t * 0.4 + i)), bx = bx0 - Math.sin(bh) * off, bz = bz0 + Math.cos(bh) * off, kb = up(tb), wy = water(bx, bz), bob = 0.05 * Math.sin(T * 2.1 + i * 1.7) + 0.03 * Math.sin(T * 3.7 + i);
        const pull = 0.25 + 0.12 * Math.sin(t * 1.4 + i * 2); b.o.position.set(bx, wy + bob - (1 - kb) * 1.1 - b.R * 0.25, bz); b.o.rotation.set(0, -bh, 0); b.o.rotateZ(-pull); b.o.visible = b.o.position.y > wy - b.R * 2;
        const pop = sm(0, 0.6, tb) * (1 - sm(0.6, 2.2, tb)) + sm(r.D, r.D + 0.8, tb) * (1 - sm(r.D + DIVE * 0.6, r.D + DIVE + 1, tb)); /* (a splash where it comes up and where it's dragged under) */ b.ring.position.set(bx, wy + 0.025, bz); b.ring.scale.setScalar(1 + 0.6 * pop + 0.05 * Math.sin(T * 3 + i)); b.ring.material.opacity = Math.min(1, kb * 0.6 + pop * 0.9); });
    } };
}
