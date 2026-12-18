// The shark (the owner, 2026-12-18, "a huge Jaws fan": very occasionally a fin comes up out at sea, tows its floats along for a while and goes back under). Our own take,
// nothing of the film's: a dark dorsal fin (now and then the tip of its tail behind it), a wake, the shadow of its body under the surface, and four ghost-shaped floats on lines
// in the ghosts' colors (the owner's idea: dragged hem first), coming up one after another where it surfaced and pulled under one after another where it dives. Silent (the beach is the owner's sleep aid).
// Only by day, never during the fireworks; out past the breakers, never under the pier or by the coaster's concrete; laid across where you're looking, so it isn't missed
// entirely, though nothing waits for you to look. B.shark() starts one now (tests).
import * as THREE from "three";
import { SEA } from "./beachboat.js";
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, rnd = (a, b) => a + (b - a) * Math.random();
const SPEED = 6.5, RISE = 2, DIVE = 3, BACK = [11, 14.5, 18, 21.5], LAGS = BACK.map((d) => d / SPEED), COLORS = [0xd8281e, 0xf0a0c4, 0x38c8d8, 0xf0983a]; /* (Blinky, Pinky, Inky, Clyde; how far back on their lines, m) */ const SIDE = [0.6, -0.9, 0.4, -0.6], TAIL = 5.3, SPRAY = 160;
/* (a 25-footer, the owner: the dorsal fin 1.45 m, its tail tip 5.3 m behind it; shark-fin gray, not black. About 6.5 m/s, a shark in a hurry: at 2.3 it "should be swimming WAY faster", the owner) */

function finGeo(h, back) { // a dorsal fin, leading edge toward +x, swept back, its foot under the water; thinner toward the tip
  const s = new THREE.Shape(); s.moveTo(0.5 * h, -0.35 * h); s.lineTo(0.48 * h, 0); s.quadraticCurveTo(0.26 * h, 0.62 * h, -back * h, h); s.quadraticCurveTo(-0.24 * h, 0.42 * h, -0.62 * h, 0); s.lineTo(-0.66 * h, -0.35 * h); s.lineTo(0.5 * h, -0.35 * h);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.07 * h, bevelEnabled: true, bevelThickness: 0.025 * h, bevelSize: 0.02 * h, bevelSegments: 2, curveSegments: 14 }); g.translate(0, 0, -0.035 * h);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, p.getZ(i) * (1 - 0.65 * clamp(y / h, 0, 1))); } g.computeVertexNormals(); return g;
}
function ghostGeo(R, L, n) { // a ghost lying along +x: its round head at +x, the body a tube, the hem at -x cut in n points (the zigzag); open at the hem, so drawn both sides. Middle at the origin
  const N = 40, M = 18, body = L - R, pos = [], ix = [], zig = (a) => { const f = ((a / (2 * PI)) * n % 1 + 1) % 1; return R * 0.42 * (1 - Math.abs(f * 2 - 1)); };
  for (let j = 0; j <= M; j++) { const u = j / M; for (let i = 0; i <= N; i++) { const a = i / N * 2 * PI; let x, r; if (u < 0.55) { x = (u / 0.55) * body; r = R; if (j === 0) x = -zig(a); } else { const b = (u - 0.55) / 0.45 * PI / 2; x = body + Math.sin(b) * R; r = Math.cos(b) * R; } pos.push(x - L / 2, Math.sin(a) * r, Math.cos(a) * r); } }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function canvasTex(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

export function planRun(eye, dir, any, ok) { /* (a path that keeps to good water, ok(x, z), all the while anything shows, at least 20 m from you; or null) */ const look = Math.atan2(dir.z, dir.x);
    for (let k = 0; k < 80; k++) { const D = rnd(18, 32), a = any ? rnd(-PI, PI) : look + rnd(-0.6, 0.6), r = rnd(40, k < 40 ? 95 : 150), mx = eye.x + Math.cos(a) * r, mz = eye.z + Math.sin(a) * r, h0 = a + PI / 2 * (Math.random() < 0.5 ? 1 : -1) + rnd(-0.5, 0.5), ph = rnd(0, 2 * PI), wob = rnd(0.15, 0.4), sw = rnd(0.25, 0.5), ph2 = rnd(0, 2 * PI), ph3 = rnd(0, 2 * PI);
      const pts = [], T0 = -6, T1 = D + DIVE + LAGS[3] + 3, st = 0.1; let x = 0, z = 0, mi = 0; for (let t = T0; t <= T1; t += st) { const h = h0 + wob * Math.sin(t * 0.16 + ph) + sw * Math.sin(t * 0.5 + ph2) + 0.12 * Math.sin(t * 1.3 + ph3); /* (never dead straight: a long drift, sweeping S-curves, a weave: "he should not swim perfectly straight", the owner) */ pts.push([x, z, h]); if (Math.abs(t - D / 2) < st / 2) mi = pts.length - 1; x += Math.cos(h) * SPEED * st; z += Math.sin(h) * SPEED * st; }
      const sx = mx - pts[mi][0], sz = mz - pts[mi][1]; let good = true, near = 1e9; for (let i = 0; i < pts.length && good; i++) { const p = pts[i]; p[0] += sx; p[1] += sz; const t = T0 + i * st; if (t > -LAGS[3] - 1 && t < D + DIVE + 1) { if (!ok(p[0], p[1])) good = false; near = Math.min(near, Math.hypot(p[0] - eye.x, p[1] - eye.z)); } }
      if (good && near > 20) return { pts, T0, st, D, t: -1, end: T1 - 2 }; }
    return null; }

export function makeShark(root, X) { // X: hz, waterH(x, z, t), shoreZ, blocks(x, z), time()
  const group = new THREE.Group(); group.visible = false; root.add(group);
  const skin = X.hz(new THREE.MeshStandardMaterial({ color: 0x66707a, roughness: 0.45, metalness: 0.03 }));
  const fin = new THREE.Mesh(finGeo(1.45, 0.34), skin), tail = new THREE.Mesh(finGeo(1.0, 0.5), skin); group.add(fin, tail);
  // foam pictures: the wake (a churned trail down the middle, a vee opening from its point; the point at the canvas's top), a bow wave, a ring, a fleck of spray
  const wakeT = canvasTex(256, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const dot = (x, y, r, a) => { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(x, y, r, 0, 2 * PI); g.fill(); };
    for (let i = 0; i < 2600; i++) { const v = Math.random() ** 0.7, wd = 0.05 + 0.13 * v ** 0.6; dot(w / 2 + (Math.random() - 0.5) * 2 * wd * w * Math.random() ** 0.5, v * h, 1 + 3.5 * Math.random() * (1 - v * 0.4), (1 - v) ** 1.3 * 0.55); } /* (the churned middle) */
    for (let i = 0; i < 2200; i++) { const v = Math.random() ** 0.8, sd = Math.random() < 0.5 ? -1 : 1, x = w / 2 + sd * (0.06 + v * 0.4) * w * (0.9 + 0.2 * Math.random()) + (Math.random() - 0.5) * 16 * v; dot(x, v * h, 1 + 2.5 * Math.random(), (1 - v) ** 1.5 * 0.6); } /* (the vee) */
    const r = g.createRadialGradient(w / 2, 10, 0, w / 2, 10, 50); r.addColorStop(0, "rgba(255,255,255,0.9)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, w, 90); });
  const bowT = canvasTex(128, 128, (g, w) => { for (let i = 0; i < 900; i++) { const a = rnd(-PI, PI), q = Math.random() ** 0.6, x = w / 2 + Math.cos(a) * q * w * 0.45, y = w / 2 + Math.sin(a) * q * w * 0.3, al = (1 - q) * 0.7 + 0.15; g.fillStyle = `rgba(255,255,255,${al})`; g.beginPath(); g.arc(x, y, 1 + 3 * Math.random(), 0, 2 * PI); g.fill(); } });
  const ringT = canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, w * 0.22, w / 2, w / 2, w / 2); r.addColorStop(0, "rgba(255,255,255,0)"); r.addColorStop(0.35, "rgba(255,255,255,0.7)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const fleckT = canvasTex(32, 32, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.5, "rgba(255,255,255,0.6)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const foamM = (map) => X.hz(new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1, color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -2 }));
  const flat = (w, l, m, back) => { const g = new THREE.PlaneGeometry(w, l); g.rotateX(-PI / 2); g.rotateY(-PI / 2); g.translate(-back, 0, 0); const o = new THREE.Mesh(g, m); o.renderOrder = 3; group.add(o); return o; }; /* (its length along -x, the picture's top at the front: back is how far its middle is behind) */
  const wakeM = foamM(wakeT), WS = 40, WL = 24, wakeG = new THREE.BufferGeometry(); wakeG.setAttribute("position", new THREE.BufferAttribute(new Float32Array((WS + 1) * 6), 3)); { const uv = [], ix = []; for (let j = 0; j <= WS; j++) { uv.push(0, 1 - j / WS, 1, 1 - j / WS); if (j < WS) { const a = j * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } wakeG.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); wakeG.setIndex(ix); } const wake = new THREE.Mesh(wakeG, wakeM); wake.renderOrder = 3; wake.frustumCulled = false; group.add(wake); /* (a ribbon laid along the path it swam, widening behind: it curves with him) */ const bowM = foamM(bowT), bow = flat(2.6, 3.2, bowM, -0.3);
  // its body's shadow under the water
  const bodyT = canvasTex(64, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, "rgba(0,0,0,0.9)"); r.addColorStop(0.6, "rgba(0,0,0,0.5)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.setTransform(1, 0, 0, h / w, 0, 0); g.fillRect(0, 0, w, w); });
  const bodyM = new THREE.MeshBasicMaterial({ map: bodyT, transparent: true, depthWrite: false, color: 0x0a1a22, opacity: 0, polygonOffset: true, polygonOffsetFactor: -1 }), body = flat(2.2, 8.4, bodyM, 2.4);
  // spray: flecks thrown up off the fin's front and the buoys, falling back
  const sprayP = new Float32Array(SPRAY * 3).fill(-999), sprayV = new Float32Array(SPRAY * 3), sprayG = new THREE.BufferGeometry(); sprayG.setAttribute("position", new THREE.BufferAttribute(sprayP, 3));
  const spray = new THREE.Points(sprayG, new THREE.PointsMaterial({ map: fleckT, color: 0xeef4f6, size: 0.16, transparent: true, depthWrite: false, opacity: 0.9 })); spray.frustumCulled = false; group.add(spray); let sprayI = 0, sprayAcc = 0;
  const fling = (x, y, z, h, side, up, fwd) => { const i = sprayI++ % SPRAY, sd = side * rnd(0.6, 1); sprayP.set([x, y, z], i * 3); sprayV.set([Math.cos(h) * fwd - Math.sin(h) * sd, up * rnd(0.6, 1.2), Math.sin(h) * fwd + Math.cos(h) * sd], i * 3); };
  // the floats: ghosts in the ghosts' colors, no faces, each on its line, plowing along with a wake of its own and a ring of foam round it
  const lineM = X.hz(new THREE.MeshStandardMaterial({ color: 0x6a5a3e, roughness: 0.9 }));
  const buoys = COLORS.map((c, i) => { const o = new THREE.Group(), m = X.hz(new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, side: THREE.DoubleSide })), R = 0.44, L = 1.3;
    const ghost = new THREE.Mesh(ghostGeo(R, L, 4), m); ghost.rotation.x = rnd(-0.6, 0.6); /* (lying on its back, rolled a little; head toward the shark, hem trailing: dragged, the owner's) */ const ln = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.4, 5), lineM); ln.geometry.translate(0, -0.7, 0); ln.position.x = L / 2 - 0.05; ln.rotation.z = 1.0; /* (from its head down under the water toward the fin) */
    o.add(ghost, ln); group.add(o); const ring = flat(1.9, 1.9, foamM(ringT), 0); ring.material.opacity = 0; const wk = flat(2.4, 7, foamM(wakeT), 3.5 - 0.3); wk.material.opacity = 0; return { o, ring, wk, R, ghost, dunk: rnd(2, 6), dk: 0 }; });
  // the run: a path worked out beforehand, from before it comes up to after the last float has gone under
  let run = null, wait = rnd(4, 12) * 60;
  const water = (x, z) => X.waterH(x, z, X.time());
  const ok = (x, z) => { const v = z - X.shoreZ(x); if (v < 32 || z > 320) return false; if (z < 125 ? x < -150 || x > 82 : Math.abs(x) > 260) return false; /* (past the pier's head and the headlands it may range along the coast) */ if (x > 19 && x < 37 && z < 120) return false; /* (the pier) */ if (x < -30 && z < 84) return false; /* (the coaster's concrete) */ for (const [dx, dz] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) if (X.blocks?.(x + dx, z + dz)) return false; return true; };
  const plan = (eye, dir, any) => planRun(eye, dir, any, ok);
  const at = (t) => { const r = run, f = clamp((t - r.T0) / r.st, 0, r.pts.length - 1.001), i = Math.floor(f), u = f - i, a = r.pts[i], b = r.pts[i + 1]; let dh = b[2] - a[2]; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + dh * u]; };
  const up = (t) => sm(0, RISE, t) * (1 - sm(run.D, run.D + DIVE, t)); /* (how far out of the water: 0 under, 1 cruising) */
  function start(eye, dir) { run = plan(eye, dir, false) || plan(eye, dir, true); if (run) { group.visible = true; sprayP.fill(-999); } return !!run; }
  return {
    get on() { return !!run; }, get fin() { return run ? fin.position : null; }, /* (where it is, in the beach's own frame: tests) */
    now(eye, dir) { return start(eye, dir); },
    frame(dt, eye, dir, night, busy) { dt = Math.min(dt, 0.05);
      if (!run) { if ((wait -= dt) > 0) return; if (night > 0.2 || busy || !start(eye, dir)) { wait = 60; return; } wait = rnd(9, 22) * 60; }
      const r = run; r.t += dt; const t = r.t; if (t > r.end) { run = null; group.visible = false; return; } const T = X.time();
      const [x, z, h] = at(t), k = up(t), y = water(x, z), cx = Math.cos(h), sz = Math.sin(h); fin.position.set(x, y - (1 - k) * 1.3 - 0.05 * Math.sin(T * 2.3), z); fin.rotation.set(0.05 * Math.sin(T * 1.7), -h, 0.06 * Math.sin(t * 3.1)); fin.visible = k > 0.001;
      { const tt = t - TAIL / SPEED, [tx, tz, th] = at(tt), sw = Math.sin(t * 4.2), ty = clamp(-0.3 + 0.32 * Math.sin(t * 0.9 + 1.7) + 0.12 * Math.sin(t * 2.1), -0.6, 0.0); tail.position.set(tx - Math.sin(th) * sw * 0.35, water(tx, tz) + ty - (1 - up(tt)) * 1.2, tz + Math.cos(th) * sw * 0.35); tail.rotation.set(0, -th + 0.45 * sw, 0); tail.visible = up(tt) > 0.001; } /* (the tip of its tail a shark's length back along the very path it swam, so it swings out on the turns; swept back like the fin, beating, breaking the surface now and then) */
      { const P = wakeG.attributes.position.array; for (let j = 0; j <= WS; j++) { const tj = Math.max(0, t - j / WS * WL / SPEED), [wx, wz, wh] = at(tj), w = (0.25 + 3.3 * (j / WS) ** 0.8) * (0.4 + 0.6 * sm(0, 1.5, tj)), wy = water(wx, wz) + 0.03, nx = -Math.sin(wh) * w, nz = Math.cos(wh) * w; P.set([wx - nx, wy, wz - nz, wx + nx, wy, wz + nz], j * 6); } wakeG.attributes.position.needsUpdate = true; wakeG.computeBoundingSphere(); }
      wakeM.opacity = k * (0.95 + 0.05 * Math.sin(T * 9.3)); wakeM.color.setScalar(1.25); bow.position.set(x, y + 0.04, z); bow.rotation.y = -h; bowM.opacity = k * (0.7 + 0.3 * Math.sin(T * 13 + Math.sin(T * 5)));
      body.position.set(x, y + 0.02, z); body.rotation.y = -h; bodyM.opacity = 0.3 * sm(-1.5, RISE, t) * (1 - sm(r.D, r.D + DIVE * 0.8, t));
      sprayAcc += dt * 90 * k; while (sprayAcc > 1) { sprayAcc--; const sd = Math.random() < 0.5 ? -1 : 1; fling(x + cx * 0.55 + rnd(-0.2, 0.2), y + rnd(0, 0.15), z + sz * 0.55 + rnd(-0.2, 0.2), h, sd * rnd(1, 2.6), rnd(1.2, 2.6), SPEED * rnd(0.2, 0.6)); } /* (off the fin's front, both ways) */
      buoys.forEach((b, i) => { const tb = t - LAGS[i], [bx0, bz0, bh] = at(tb), off = SIDE[i] * (1 + 0.35 * Math.sin(t * 0.9 + i)), bx = bx0 - Math.sin(bh) * off, bz = bz0 + Math.cos(bh) * off, kb = up(tb), wy = water(bx, bz), bob = 0.09 * Math.sin(T * 3.1 + i * 1.7) + 0.05 * Math.sin(T * 5.3 + i);
        if ((b.dunk -= dt) < 0 && kb > 0.9) { b.dunk = rnd(2.5, 8); b.dk = 1; } const du = b.dk > 0 ? Math.sin(PI * (1 - b.dk)) * 0.75 : 0; if (b.dk > 0) { b.dk = Math.max(0, b.dk - dt / 0.9); if (b.dk === 0) for (let n = 0; n < 14; n++) fling(bx, wy, bz, bh, rnd(-1.5, 1.5), rnd(1.5, 3), SPEED * 0.3); } /* (yanked under now and then, popping back up in a splash) */
        const pull = 0.12 + 0.08 * Math.sin(t * 2.3 + i * 2); b.o.position.set(bx, wy + bob - (1 - kb) * 1.1 + b.R * 0.15 - du, bz); b.o.rotation.set(0, -bh, 0); b.o.rotateZ(-pull); b.o.rotateX(0.25 * Math.sin(T * 4.1 + i)); /* (head pulled down a little, rocking) */ b.o.visible = b.o.position.y > wy - b.R * 2;
        const pop = sm(0, 0.4, tb) * (1 - sm(0.4, 1.6, tb)) + sm(r.D, r.D + 0.5, tb) * (1 - sm(r.D + DIVE * 0.6, r.D + DIVE + 0.8, tb)); /* (a splash where it comes up and where it's dragged under) */ b.ring.position.set(bx, wy + 0.025, bz); b.ring.scale.setScalar(1 + 0.7 * pop + 0.4 * du + 0.06 * Math.sin(T * 5 + i)); b.ring.material.opacity = Math.min(1, kb * 0.75 + pop * 0.9);
        b.wk.position.set(bx, wy + 0.028, bz); b.wk.rotation.y = -bh; b.wk.material.opacity = kb * 0.8 * (1 - 0.6 * du); if (Math.random() < dt * 14 * kb) fling(bx + Math.cos(bh) * b.R, wy + 0.05, bz + Math.sin(bh) * b.R, bh, rnd(-1.6, 1.6), rnd(0.8, 1.8), SPEED * 0.4); });
      for (let i = 0; i < SPRAY; i++) { const j = i * 3; if (sprayP[j + 1] < -900) continue; sprayV[j + 1] -= 9.8 * dt; sprayP[j] += sprayV[j] * dt; sprayP[j + 1] += sprayV[j + 1] * dt; sprayP[j + 2] += sprayV[j + 2] * dt; if (sprayP[j + 1] < SEA - 0.3) sprayP[j + 1] = -999; } sprayG.attributes.position.needsUpdate = true;
    } };
}
