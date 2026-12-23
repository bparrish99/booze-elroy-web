// The beach's weather (the owner, 2026-12-22: "introducing weather to the beach area. Varying winds, occasionally tropical storms"; 2026-12-23: "a much greater, more realistic
// variety. Fewer giant storms, and more real-life patterns in between"). One kind of weather after another (KINDS), each growing out of the last as it does in life (NEXT): cloud
// builds before a shower, a gray sky drizzles, then breaks up; mist lies at dawn, the wind gets up in the afternoon, lightning flickers far out at night. A big storm is rare.
// Everything that feels the wind feels this one (wind 1 is the old steady breeze).
// beach.js's shaders read it from its uniforms, all 0 in fair weather, when everything is drawn exactly as before: uWx (gray cloud, gale, flash, rain), uSk (puffs of cloud, -1 none
// to 1 a sky full; thin high cloud; mist; rainbow), uGloom (how dark the gray is), uFar (lightning beyond the horizon), uWet, uBolt (which way the lightning is), uCldX (how far the
// clouds have drifted), and uSwellK (how much bigger the waves).
import * as THREE from "three";
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, rnd = (a, b) => a + Math.random() * (b - a);
const QUICK = 45, STEP = 15, HOUR = 225; /* (seconds: how fast a storm comes or goes when called by the owner's key; how fast each kind comes by the other key; one hour of the beach's day) */
export function weatherUniforms(U) { Object.assign(U, { uWx: { value: new THREE.Vector4() }, uSk: { value: new THREE.Vector4() }, uGloom: { value: 0 }, uFar: { value: 0 }, uWet: { value: 0 }, uBolt: { value: new THREE.Vector3(0, 0.2, 1) }, uCldX: { value: 0 }, uSwellK: { value: 1 }, uHid: { value: 0 } }); }
// what each kind is. gray, gloom: a closed sky, and how dark; puff, veil, mist, as uSk; rain, and how much of it comes in bursts; wind, how far it wanders, how hard it's pushed by squalls;
// swell; calm: glassy water; bolt: lightning; far: it's beyond the horizon; hush: how quiet the birds and crickets go. t: seconds [to come on, shortest, longest]. dry: it may lie over the
// sunset and the fireworks
const FAIR = { gray: 0, gloom: 0, puff: 0, veil: 0, mist: 0, rain: 0, burst: 0, wind: 1, vary: 0.72, push: 0, swell: 1, calm: 0, bolt: 0, far: 0, hush: 0 }, KEYS = Object.keys(FAIR);
// never the same weather twice (the owner, 2026-12-23: "I don't want the "exact same weather" each time a new pattern arrives"): each time a kind comes it's rolled afresh, a little more or less of everything it has
const roll = (k) => { const v = { ...KINDS[k].v }, m = (n, a, b, top = 1) => { v[n] = Math.min(top, v[n] * rnd(a, b)); }; if (k === "storm") { m("wind", 0.93, 1.08, 9); m("push", 0.8, 1.3, 9); m("swell", 0.92, 1.08, 9); m("burst", 0.5, 1.3); return v; } /* (a big storm is always a big storm) */
  v.puff = clamp(v.puff + rnd(-0.28, 0.28), -1, 1); if (k === "fair" || k === "breezy" || k === "swell") v.veil = Math.max(0, rnd(-0.35, 0.35)); m("gray", 0.92, 1.05); m("gloom", 0.65, 1.35); m("veil", 0.65, 1.15); m("mist", 0.6, 1.1); m("rain", 0.6, 1.4); m("burst", 0.5, 1.4, 0.9); m("wind", 0.78, 1.25, 9); m("vary", 0.6, 1.35, 9); m("push", 0.6, 1.5, 9); v.swell = 1 + (v.swell - 1) * rnd(0.65, 1.35); return v; };
const kind = (name, t, dry, v) => ({ name, t, dry, v: { ...FAIR, ...v } });
export const KINDS = {
  fair: kind("fair", [100, 150, 380], 1, {}),
  clear: kind("not a cloud", [140, 180, 420], 1, { puff: -1, wind: 0.8, vary: 0.4 }),
  calm: kind("dead calm", [120, 120, 320], 1, { puff: -0.5, wind: 0.26, vary: 0.1, swell: 0.6, calm: 1 }),
  broken: kind("sun and cloud", [130, 170, 400], 1, { puff: 0.75, wind: 1.25, vary: 0.5 }),
  veil: kind("high thin cloud", [150, 160, 360], 1, { veil: 0.85, puff: -0.4, wind: 0.75, vary: 0.35 }),
  breezy: kind("a stiff breeze", [110, 150, 380], 1, { puff: 0.3, wind: 2.25, vary: 0.45, push: 0.35, swell: 1.35 }),
  swell: kind("a long swell", [150, 160, 360], 1, { puff: -0.3, wind: 0.55, vary: 0.2, swell: 1.75, calm: 0.3 }),
  overcast: kind("overcast", [150, 130, 330], 0, { gray: 0.94, gloom: 0.25, wind: 0.95, vary: 0.45 }),
  drizzle: kind("drizzle", [90, 100, 260], 0, { gray: 0.97, gloom: 0.42, rain: 0.15, burst: 0.4, mist: 0.18, wind: 0.75, vary: 0.3, hush: 0.12 }),
  rain: kind("steady rain", [120, 130, 320], 0, { gray: 1, gloom: 0.62, rain: 0.46, burst: 0.3, mist: 0.1, wind: 1.55, vary: 0.35, push: 0.2, swell: 1.2, hush: 0.3 }),
  shower: kind("a passing shower", [75, 70, 170], 0, { gray: 0.6, gloom: 0.55, puff: 0.9, rain: 0.6, burst: 0.65, wind: 1.9, vary: 0.3, push: 0.5, swell: 1.15, hush: 0.3 }),
  sunshower: kind("a sunshower", [60, 70, 150], 0, { puff: 0.35, rain: 0.3, burst: 0.45, wind: 1.2, vary: 0.4, hush: 0.1 }),
  mist: kind("sea mist", [140, 140, 340], 0, { gray: 0.2, gloom: 0.1, mist: 1, wind: 0.3, vary: 0.12, swell: 0.7, calm: 0.7 }),
  far: kind("lightning far out", [100, 130, 300], 0, { puff: 0.35, wind: 0.8, vary: 0.4, bolt: 1, far: 1 }),
  thunder: kind("a thundershower", [110, 100, 220], 0, { gray: 1, gloom: 0.85, rain: 0.82, burst: 0.4, wind: 2.7, vary: 0.2, push: 0.6, swell: 1.65, bolt: 0.6, hush: 0.7 }),
  storm: kind("a storm", [210, 360, 600], 0, { gray: 1, gloom: 1, rain: 1, burst: 0.25, wind: 3.956, vary: 0, push: 0.644, swell: 3.2, bolt: 1, hush: 1 }),
};
// what may follow what, and how likely
const NEXT = {
  fair: { clear: 2.5, broken: 5, veil: 2.5, breezy: 2, calm: 2, swell: 1.2, mist: 1, far: 2, sunshower: 0.6 },
  clear: { fair: 5, calm: 2, breezy: 1.5, veil: 1.5, swell: 1, mist: 1 },
  calm: { fair: 4, clear: 2, veil: 1, mist: 2, far: 1.5, swell: 1 },
  broken: { fair: 3, shower: 5, sunshower: 3, breezy: 1.5, overcast: 4, far: 1.5 },
  veil: { fair: 2.5, overcast: 6, clear: 1.5, broken: 1 },
  breezy: { fair: 3, broken: 3, clear: 1, shower: 2, swell: 1, storm: 1.6 },
  swell: { fair: 4, clear: 1.5, veil: 1.5, storm: 2.5 },
  overcast: { drizzle: 3.5, rain: 2.5, broken: 2.5, thunder: 2, storm: 2.5 },
  drizzle: { overcast: 3, rain: 1.5, broken: 1.5, mist: 1 },
  rain: { drizzle: 2.5, overcast: 2, broken: 2.5, thunder: 1.2 },
  shower: { broken: 5, sunshower: 2.5, fair: 2, thunder: 1.5 },
  sunshower: { broken: 3, fair: 5 },
  mist: { fair: 4, clear: 2, calm: 2, overcast: 1.5 },
  far: { fair: 3, broken: 2, thunder: 2, calm: 1 },
  thunder: { rain: 2.5, broken: 3, drizzle: 1.5 },
  storm: { rain: 3, overcast: 2, swell: 2, breezy: 1.5 },
};
// the hours each one likes
const LIKES = { mist: (h) => (h > 3.5 && h < 8 ? 6 : h > 22 || h < 3.5 ? 0.5 : 0.06), calm: (h) => (h < 8 || h > 19 ? 1.8 : 0.5), breezy: (h) => (h > 11 && h < 18 ? 2 : 0.6), shower: (h) => (h > 11 && h < 21 ? 1.5 : 0.8), sunshower: (h) => (h > 6.8 && h < 16.5 ? 1.6 : 0), far: (h) => (h > 18.7 || h < 4 ? 1.8 : 0), veil: (h) => (h > 6 && h < 19 ? 1.3 : 0.6) };
const KEPT = [[16.6, 18.8], [21.6, 22.7]]; /* (the sunset, and the 10 PM fireworks: never behind rain, mist or a shut sky) */
const kept = (h) => KEPT.some(([a, b]) => h > a && h < b), clears = (k, h) => { const [on, , long] = KINDS[k].t, end = h + (on + long + 130) / HOUR; return !KEPT.some(([a, b]) => [0, 24].some((d) => h < b + d && end > a + d)); };
// which part of a change each thing happens in: cloud first, then the wind, the sea, the rain last; and the other way about as it passes
const WHEN = { gray: [0, 0.6], gloom: [0, 0.7], puff: [0, 0.7], veil: [0, 0.9], mist: [0.1, 1], rain: [0.55, 0.95], burst: [0, 0.5], swell: [0.1, 1], bolt: [0.6, 0.9], far: [0, 0.1], hush: [0.1, 0.5] };
// the shaders' own noise (hh, vn, fbm in COMMON: change both), to know when a cloud you can see is over the sun
const hh = (x, y) => { let h = Math.imul(x + 65536, 1597334677) ^ Math.imul(y + 65536, 3812015801); h = Math.imul(h, 1597334677); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = u * u * (3 - 2 * u), g = v * v * (3 - 2 * v), a = hh(i, j), b = hh(i + 1, j), c = hh(i, j + 1), d = hh(i + 1, j + 1); return (a + (b - a) * f) * (1 - g) + (c + (d - c) * f) * g; };
const fbm = (x, y) => { let a = 0.5, s = 0; for (let i = 0; i < 5; i++) { s += a * vn(x, y); x = x * 2.03 + 1.7; y = y * 2.03 + 9.2; a *= 0.5; } return s; };
const puffAt = (d, drift, puff) => { if (d.y < 0.004) return 0; const k = 0.9 / (d.y + 0.06), n = fbm((d.x * k + drift) * 0.35 + 3, d.z * k * 0.35 + 1); return sm(0.52 - 0.15 * puff, 0.8 - 0.2 * puff, n) * sm(0.004, 0.05, d.y) * (1 - sm(0.3, 0.75, d.y) * (1 - clamp(puff, 0, 1))); };
export function makeWeather(U) {
  const q = new URLSearchParams(location.search), held = q.has("storm") ? "storm" : KINDS[q.get("weather")] ? q.get("weather") : null; /* (looking: ?weather=<kind> stays) */
  let now = "fair", to = FAIR, from = { ...FAIR }, u = 1, rate = 1, hold = 0, clock = 0, visit = 0, sinceBig = 0, b0 = 0, strike = 9, flashT = 9, flashK = 0, farK = 0, second = 0.2; const cur = { ...FAIR }, first = Object.keys(KINDS);
  const turn = (k, secs) => { from = { ...cur }; now = k; to = roll(k); u = 0; rate = 1 / secs; const [, a, b] = KINDS[k].t; hold = rnd(a, b); if (k === "storm") sinceBig = 0; };
  const pick = (h) => { const o = []; let sum = 0; for (const [k, w0] of Object.entries(NEXT[now])) { const K = KINDS[k]; let w = w0 * (LIKES[k]?.(h) ?? 1); if (!K.dry && !clears(k, h)) w = 0; if (k === "storm" && (visit < 40 * 60 || sinceBig < 150 * 60 || (h > 12.4 && h < 22.8))) w = 0; if (w > 0) { o.push([k, w]); sum += w; } } let r = Math.random() * sum; for (const [k, w] of o) if ((r -= w) <= 0) return k; return "fair"; };
  const W = { wind: 1, storm: 0, cover: 0, rain: 0, flash: 0, t: 0, gust: 0.55, thunder: [], bolt: null, shade: 0, veil: 0, mist: 0, gloom: 0, dark: 0, open: 1, look: 0,
    get kind() { return now; },
    /* each visit starts to the same fair sunset, the first change a few minutes in */
    arrive() { now = held || "fair"; to = roll(now); U.uCldX.value = rnd(0, 3000); /* (another stretch of sky each visit) */ Object.assign(cur, to); from = { ...cur }; u = 1; hold = held ? 1e9 : rnd(120, 260); clock = visit = 0; sinceBig = 1e9; b0 = rnd(0, 6); W.shade = 0; U.uWet.value = cur.rain > 0.3 ? 1 : 0; W.thunder.length = 0; W.bolt = null; flashT = 9; },
    /* the owner's keys: a storm now, or the one that's here sent on its way; and each kind in turn, by name */
    call() { const on = now !== "storm"; turn(on ? "storm" : "fair", QUICK); return on; },
    go(k, secs = STEP) { turn(k, secs); }, /* (for looking: __shore.B.weather.go("mist", 1)) */
    step() { turn(first[(first.indexOf(now) + 1) % first.length], STEP); return KINDS[now].name; },
    frame(dt, hour) { clock += dt; visit += dt; if (now !== "storm") sinceBig += dt;
      if (u < 1) u = Math.min(1, u + dt * rate); else if ((hold -= dt) < 0) { const k = pick(hour); turn(k, Math.max(KINDS[k].t[0], 0.6 * KINDS[now].t[0])); }
      if (!held && !KINDS[now].dry && rate !== 1 / STEP && rate !== 1 / QUICK && kept(hour)) turn("fair", 100); /* (the day hurried along by its key: it can't lie over the sunset after all) */
      for (const k of KEYS) { const a = from[k], b = to[k], [t0, t1] = WHEN[k] || [0.1, 0.9]; cur[k] = a + (b - a) * (Math.abs(b) >= Math.abs(a) ? sm(t0, t1, u) : sm(1 - t1, 1 - t0, u)); }
      const wave = Math.sin(clock * 0.071) * Math.sin(clock * 0.043 + 2), squall = 0.5 + 0.5 * wave;
      W.storm = cur.hush; W.cover = cur.gray; W.gloom = cur.gloom; W.veil = cur.veil; W.mist = cur.mist; W.rain = cur.rain * (1 - cur.burst + cur.burst * squall); W.wind = Math.max(0.1, cur.wind + cur.vary * Math.sin(clock / 70) * Math.sin(clock / 43 + b0) + cur.push * wave);
      W.t += dt * (0.55 + 0.45 * Math.min(W.wind, 4.2)); W.gust = 0.55 + 0.45 * Math.sin(W.t * 0.21) * Math.sin(W.t * 0.13 + 1.7); /* (the wind's own clock: a stronger one moves things faster, and never in a jump) */
      U.uCldX.value += dt * 0.004 * (0.4 + 0.6 * W.wind) * (1 + 1.5 * Math.max(0, cur.puff));
      const S = U.uSun?.value, M = U.uMoon?.value, L = S && S.y > -0.02 ? S : M, over = L ? puffAt(L, U.uCldX.value, cur.puff) * sm(0, 0.3, cur.puff) : 0; W.shade += (over - W.shade) * (1 - Math.exp(-dt / 2.5)); /* (a cloud over the sun, or the moon: the beach goes dull, and brightens again) */
      W.dark = W.cover * (0.25 + 0.75 * W.gloom); W.open = (1 - W.cover) * (1 - 0.75 * W.shade) * (1 - 0.4 * W.veil) * (1 - 0.6 * W.mist); W.look = W.cover + 0.4 * W.gloom + 0.5 * W.shade + 0.5 * W.veil + 0.8 * W.mist; U.uHid.value = 1 - (1 - W.cover) * (1 - 0.95 * W.shade) * (1 - 0.35 * W.veil) * (1 - 0.8 * W.mist);
      if (cur.bolt > 0.3 && (cur.far > 0.5 || W.rain > 0.25)) { strike -= dt; if (strike < 0) { const far = cur.far > 0.5; strike = rnd(9, 30) / (0.6 + 0.55 * cur.bolt); const km = far ? rnd(8, 16) : 0.7 + 5 * Math.random() ** 1.4 + 1.5 * (1 - cur.bolt), az = rnd(-1.15, 1.15); flashT = 0; flashK = far ? 0 : 1 / (1 + km * 0.45); farK = far ? rnd(0.4, 1) : 0; second = rnd(0.34, 0.5); U.uBolt.value.set(Math.sin(az), far ? 0.05 : 0.22, Math.cos(az)).normalize(); if (km < 12) W.thunder.push({ at: km * 2.9, km, pan: az }); W.bolt = !far && Math.random() < 0.65 ? { az, km } : null; } } /* (past 12 km you see it and never hear it) */
      flashT += dt; { const a = flashT < 0.04 ? flashT / 0.04 : Math.exp(-(flashT - 0.04) / 0.13), b = flashT > second ? 0.6 * Math.min(1, (flashT - second) / 0.04) * Math.exp(-Math.max(0, flashT - second - 0.04) / 0.2) : 0, f = flashT > 2 ? 0 : Math.max(a, b); W.flash = flashK * f; U.uFar.value = farK * f; } /* (a glow and one softer after it, never a strobe) */
      for (const k of W.thunder) k.at -= dt;
      U.uWet.value = clamp(U.uWet.value + dt * (W.rain > 0.05 ? W.rain / 40 : -1 / 260), 0, 1); /* (wet within the minute, drying over four or five) */
      const e = S ? S.y : 0, bow = sm(0.05, 0.3, W.rain) * (1 - sm(0.1, 0.5, W.cover)) * (1 - 0.8 * W.shade) * sm(0.03, 0.12, e) * sm(0.67, 0.5, e); /* (rain with the sun out and low enough: a rainbow, opposite the sun) */
      U.uSk.value.set(cur.puff, cur.veil, cur.mist, bow); U.uGloom.value = W.gloom; U.uWx.value.set(W.cover, clamp((W.wind - 1) / 3.6, -0.2, 1) - 0.65 * cur.calm, W.flash, W.rain); U.uSwellK.value = cur.swell + 0.06 * clamp(W.wind - 1, -1, 1) * clamp(1 - (cur.swell - 1) / 2.2, 0, 1); /* (a storm's 3.2: the owner, 2026-12-22: "cranked way up"; 1.45 at first) */ },
    /* the hour's colors under a closed sky: the sun gone from them, gray with a little sea-green, the light coming from everywhere and nowhere; an ordinary gray day's far lighter than a storm's */
    tint(P, day) { const k = W.cover, G = W.gloom;
      if (k > 0) { const dim = (1 - 0.45 * day * G) * (1 + 0.25 * day * (1 - G)), /* (by day it has a long way to darken; at night hardly) */ gray = (v, m, t = [0.86, 0.98, 1.04]) => { m *= dim; const g = v[0] * 0.3 + v[1] * 0.5 + v[2] * 0.2; return v.map((c, i) => c + (g * t[i] * m - c) * k); };
        const hor = P.horA.map((v, i) => (v * 2 + P.horS[i]) / 3), mid = P.midA.map((v, i) => (v + P.midS[i]) / 2); for (const [n, src, m] of [["horA", hor, 0.62], ["horS", hor, 0.62], ["midA", mid, 0.6], ["midS", mid, 0.6]]) { const g = src[0] * 0.3 + src[1] * 0.5 + src[2] * 0.2; P[n] = P[n].map((c, i) => c + (g * [0.86, 0.98, 1.04][i] * (m + 0.2 * (1 - G)) * dim - c) * k); }
        P.zen = gray(P.zen, 0.9); for (const n of ["glow", "halo", "disc", "glit"]) P[n] = P[n].map((v) => v * (1 - k) ** 2); P.sunC = gray(P.sunC, 0.07 + 0.08 * (1 - G)); P.cldA = gray(P.cldA, 0.42 + 0.2 * (1 - G)); P.cldS = gray(P.cldS, 0.3 + 0.2 * (1 - G)); P.cldD = gray(P.cldD, 0.36 + 0.5 * (1 - G)); P.amb = gray(P.amb, 1.35); P.ambUp = gray(P.ambUp, 1.7); P.water = gray(P.water, 0.62, [0.8, 1.05, 1]); P.foam = gray(P.foam, 0.62); P.lit = gray(P.lit, 0.55); P.star = P.star.map((v, i) => (i ? v : v * (1 - k))); }
      const m = W.mist, s = (1 - 0.8 * W.shade) * (1 - 0.4 * W.veil) * (1 - 0.6 * m); if (s < 1) { P.sunC = P.sunC.map((v) => v * s); P.glit = P.glit.map((v) => v * s ** 1.5); P.glow = P.glow.map((v) => v * (0.4 + 0.6 * s)); P.halo = P.halo.map((v) => v * s); P.amb = P.amb.map((v) => v * (1 + 0.3 * (1 - s))); }
      if (m > 0) { for (const [n, c] of [["horA", 1.15], ["horS", 1], ["midA", 1.35], ["midS", 1.2], ["zen", 1.5]]) { const v = P[n], g = (v[0] * 0.3 + v[1] * 0.5 + v[2] * 0.2) * c; P[n] = v.map((x, i) => x + (g * [0.97, 1, 1.03][i] - x) * 0.7 * m); } P.star = P.star.map((v, i) => (i ? v : v * (1 - 0.85 * m))); } /* (mist: everything pale and one color) */
      return P; } };
  W.arrive(); return W; }

// the rain itself, what it lands on, and the lightning. Rain knows what's over it: every little while in a storm the beach round you is drawn once from straight above, only
// how high each spot is, so no drop falls under the cabana's canvas, a roof or the rock, and each splash sits on whatever is really there
export function makeRain(root, { U, COMMON, SEA, OFF, renderer, scene, W, skip }) {
  const NS = 26000, SPAN = 44, top = new THREE.WebGLRenderTarget(512, 512, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), eyeC = new THREE.OrthographicCamera(-SPAN / 2, SPAN / 2, SPAN / 2, -SPAN / 2, 1, 260), LAYER = 6; eyeC.up.set(0, 0, -1); eyeC.layers.set(LAYER);
  const hM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: "#include <common>\n#include <batching_pars_vertex>\nvarying float vY; void main() {\n#include <batching_vertex>\nvec4 w = vec4(position, 1.);\n#ifdef USE_BATCHING\nw = batchingMatrix * w;\n#endif\n#ifdef USE_INSTANCING\nw = instanceMatrix * w;\n#endif\nw = modelMatrix * w; vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: "varying float vY; void main() { gl_FragColor = vec4(vY + 100., 0., 0., 1.); }" });
  const R = { ...U, uTopT: { value: top.texture }, uTopM: { value: new THREE.Matrix4() }, uSheet: { value: new THREE.Vector2() }, uVel: { value: new THREE.Vector3(0, -9, -3) }, uPx: { value: 0.001 } };
  const HEAD = COMMON + "uniform sampler2D uTopT; uniform mat4 uTopM; uniform vec3 uFoam, uAmb; float topAt(vec3 w) { vec4 k = uTopM * vec4(w, 1.); vec2 u = k.xy * .5 + .5; return texture2D(uTopT, clamp(u, 0., 1.)).r - 100.; } vec3 dropCol(vec3 w) { return uAmb * 3.2 + uFoam * .3 + vec3(.7, .8, 1.) * uWx.z * .8 + lampPool(w, vec3(0., 1., 0.)) * .8; }\n";
  const quads = (n) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute("aS", new THREE.InstancedBufferAttribute(a, 4)); return g; };
  const add = (g, m, o) => { const p = new THREE.Mesh(g, m); p.frustumCulled = false; p.renderOrder = o; p.visible = false; scene.add(p); return p; }; /* (in the world's own coordinates) */
  /* the downpour (the owner, 2026-12-22, of the first one: "wind and waves look like a torrential nightmare, rain looks like a light summer drizzle"): heavy streaks close by, and a second, far bigger field of long ones out to 45 m, both thick and thin in sheets that sweep past on the wind; some lighter than what's behind them and some darker, or they'd be lost against a sky of their own gray */
  const field = ({ n, box, len, wide, a, near, far, order }) => { const off = { value: new THREE.Vector3() }, V = (v) => `vec3(${v.map((x) => x.toFixed(1)).join(", ")})`, f = (x) => x.toFixed(4), m = add(quads(n), new THREE.ShaderMaterial({ uniforms: { ...R, uOff: off }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: HEAD + `attribute vec4 aS; uniform vec3 uOff, uVel; uniform vec2 uSheet; uniform float uPx; varying vec2 vQ; varying vec3 vC; varying float vA;
      void main() { const vec3 B = ${V(box)}; vec3 w = mod(aS.xyz * B + uOff - cameraPosition, B) - B * .5 + cameraPosition, dir = normalize(uVel); float h = fract(aS.w * 7.31), len = mix(${f(len[0])}, ${f(len[1])}, aS.w) * mix(.5, 1., smoothstep(.1, .7, uWx.w)), dist = distance(w, cameraPosition), w0 = mix(${f(wide[0])}, ${f(wide[1])}, h) * mix(.4, 1., smoothstep(.1, .7, uWx.w)), wide = max(w0, dist * uPx * .6); vec3 sideV = normalize(cross(dir, w - cameraPosition) + 1e-5);
        vec3 p = w + dir * len * (position.y - .5) + sideV * wide * position.x; vQ = vec2(position.x, position.y); vec2 g = w.xz * .085 - uSheet; float sheet = smoothstep(.28, .72, vn(g) * .72 + vn(g * 2.7 + 9.) * .28);
        vA = ${f(a)} * mix(.6, 1., smoothstep(.1, .7, uWx.w)) /* (a drizzle's finer, shorter drops) */ * mix(.4, 1.25, sheet) * min(1., w0 * 2.2 / wide) * smoothstep(${f(near[0])}, ${f(near[1])}, dist) * smoothstep(${f(far[1])}, ${f(far[0])}, dist) * smoothstep(.5, .4, abs(w.y - cameraPosition.y) / B.y); if (w.y < max(topAt(w), ${SEA.toFixed(2)})) vA = 0.; vC = dropCol(w) * mix(.62, 1.3, step(.38, h)); gl_Position = vA <= .004 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: "varying vec2 vQ; varying vec3 vC; varying float vA; void main() { float a = vA * max(0., 1. - vQ.x * vQ.x) * smoothstep(0., .35, vQ.y) * smoothstep(1., .75, vQ.y); /* (max: a streak's edge pixels reach past its edge, and below 0 they drew black) */ gl_FragColor = vec4(vC, a); }" }), order); return { m, n, box, off: off.value }; };
  const fields = [field({ n: 22000, box: [26, 20, 26], len: [0.55, 1.25], wide: [0.0028, 0.0062], a: 0.5, near: [0.6, 1.8], far: [9, 13], order: 9 }), field({ n: 26000, box: [90, 40, 90], len: [1.8, 4.2], wide: [0.008, 0.02], a: 0.34, near: [7, 12], far: [30, 45], order: 8.5 })];
  const splash = add(quads(NS), new THREE.ShaderMaterial({ uniforms: R, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: HEAD + `attribute vec4 aS; uniform vec3 uVel; varying vec2 vQ; varying vec3 vC; varying float vA, vT, vM;
      void main() { vM = step(.965, fract(aS.w * 13.7)); /* (one in thirty isn't a splash but the spray off the ground: a low soft puff, torn away downwind) */ float c = uT * mix(3.6 + aS.w, 1.1 + .5 * aS.w, vM) + aS.z * 9., n = floor(c), t = c - n; const float B = 30.; vec2 h = fract(aS.xy + vec2(n * .7548777, n * .5698403)) * B; vec2 xz = mod(h - cameraPosition.xz, B) - B * .5 + cameraPosition.xz; vec3 w = vec3(xz.x, 0., xz.y); w.y = max(topAt(w), ${SEA.toFixed(2)}); { vec2 q = w.xz - vec2(${OFF.x.toFixed(1)}, ${OFF.z.toFixed(1)}); float v = q.y - shoreZ(q.x); if (v > -17. && v < 110.) w.y = max(w.y, waterH(q)); } /* (on the waves too) */ vec3 X = normalize(cross(vec3(0., 1., 0.), w - cameraPosition) + 1e-5); w.xz += uVel.xz * .45 * t * vM; float d = distance(w, cameraPosition), s = max((.012 + .022 * aS.z) * (.5 + t), d * .0011); s = mix(s, (.7 + 1.1 * aS.z) * (.6 + .7 * t), vM);
        vec3 p = w + X * position.x * s + vec3(0., position.y * s * mix(1.7 * (1. - .5 * t), .5, vM) + .004, 0.); vQ = position.xy; vT = t; vA = mix(.62 * (1. - t) * smoothstep(15., 6., d) * smoothstep(.4, 1., d), .15 * sin(3.1416 * t) * smoothstep(15., 9., d) * smoothstep(2.5, 7., d), vM); if (w.y > cameraPosition.y + 3.) vA = 0.; vC = dropCol(w); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: "varying vec2 vQ; varying vec3 vC; varying float vA, vT, vM; void main() { if (vM > .5) { float m = vA * pow(max(0., 1. - vQ.x * vQ.x), 1.5) * smoothstep(.12, .6, vQ.y) * smoothstep(1., .55, vQ.y); /* (nothing in its lowest part, where a slope would cut it off in a line) */ if (m < .002) discard; gl_FragColor = vec4(vC, m); return; } float r = length(vQ), an = atan(vQ.y, vQ.x + 1e-4), sp = pow(abs(sin(an * 5.5 + vC.g * 9.)), 1.5), a = vA * max(smoothstep(.45 + .5 * sp, .1, r) * smoothstep(vT * .7 - .3, vT * .7 + .1, r), .8 * smoothstep(.3, .0, abs(vQ.x)) * smoothstep(1., .2, vQ.y) * (1. - vT)); /* (a few drops thrown up and out, not a ring: rings read as little arches) */ if (a < .004) discard; gl_FragColor = vec4(vC * 1.1, a); }" }), 8);
  // a bolt: a jagged ribbon from the cloud to the sea, a fork or two, made afresh each time, there as long as its flash
  const BN = 400, bp = new Float32Array(BN * 12), bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.BufferAttribute(bp, 3)); const bc = new Float32Array(BN * 12); bg.setAttribute("color", new THREE.BufferAttribute(bc, 3)); /* (fading up into the cloud it comes from) */ { const I = []; for (let i = 0; i < BN; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); bg.setIndex(I); } const boltM = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, vertexColors: true, color: 0 }), bolt = add(bg, boltM, 1); let seen = null;
  function strike({ az, km }) { const D = 1100 + km * 420, X = [Math.cos(az), -Math.sin(az)], cx = OFF.x + Math.sin(az) * D, cz = OFF.z + Math.cos(az) * D, H = 260 + D * 0.3; let n = 0; const seg = (u0, y0, u1, y1, w) => { if (n >= BN) return; const o = n++ * 12, put = (j, u, y) => { bp[o + j] = cx + X[0] * u; bp[o + j + 1] = y; bp[o + j + 2] = cz + X[1] * u; bc.fill(sm(H, H * 0.45, y), o + j, o + j + 3); }; put(0, u0 - w, y0); put(3, u0 + w, y0); put(6, u1 - w, y1); put(9, u1 + w, y1); };
    const run = (u, y, end, w, lean, forks) => { while (y > end) { const dy = rnd(7, 20), v = u + rnd(-1, 1) * dy * 0.75 + lean * dy; seg(u, y, v, y - dy, w); u = v; y -= dy; if (forks > 0 && Math.random() < 0.05) { forks--; run(u, y, y - rnd(70, 190), w * 0.45, rnd(0.4, 0.9) * (Math.random() < 0.5 ? -1 : 1), 0); } } }; run(0, H, SEA, 0.9 + D * 0.0005, rnd(-0.2, 0.2), 4); bg.setDrawRange(0, n * 6); bg.attributes.position.needsUpdate = bg.attributes.color.needsUpdate = true; }
  let since = 9, marked = false; const at = new THREE.Vector3(1e9, 0, 0), px = new Float32Array(9 * 9 * 4), cc = new THREE.Color(); let reading = false;
  function above(cam) { if (!marked) { marked = true; scene.traverse((o) => { if (!o.isMesh || skip.has(o) || o.renderOrder !== 0) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m.transparent && m.depthWrite !== false) o.layers.enable(LAYER); }); }
    const cell = SPAN / 512; at.set(Math.round(cam.position.x / cell) * cell, 0, Math.round(cam.position.z / cell) * cell); eyeC.position.set(at.x, 180, at.z); eyeC.lookAt(at.x, 0, at.z); eyeC.updateMatrixWorld(); R.uTopM.value.multiplyMatrices(eyeC.projectionMatrix, eyeC.matrixWorldInverse);
    const was = renderer.getRenderTarget(), a = renderer.getClearAlpha(), auto = renderer.autoClear; renderer.getClearColor(cc); renderer.setClearColor(0, 0); renderer.autoClear = true; scene.overrideMaterial = hM; renderer.setRenderTarget(top); renderer.render(scene, eyeC); scene.overrideMaterial = null; renderer.setRenderTarget(was); renderer.setClearColor(cc, a); renderer.autoClear = auto;
    if (!reading) { reading = true; const y = cam.position.y; renderer.readRenderTargetPixelsAsync(top, 252, 252, 9, 9, px).then(() => { let n = 0; for (let i = 0; i < 81; i++) if (px[i * 4] - 100 > y + 0.15) n++; api.shelter = n / 81; }).catch(() => {}).finally(() => { reading = false; }); } }
  const api = { shelter: 0, /* (how much of what's right over your head is roof: 0-1, for the sound) */
    /* the shaders made ready before anyone sees rain, or the first drops would stall the picture */ warm(v) { for (const f of fields) { f.m.visible = v; if (v) f.m.geometry.instanceCount = 1; } splash.visible = bolt.visible = v; if (v) { splash.geometry.instanceCount = 1; bg.setDrawRange(0, 6); above({ position: root.position }); marked = false; } },
    frame(dt, cam) { const k = W.rain, wet = k > 0.01; splash.visible = wet; for (const f of fields) f.m.visible = wet; if (wet) { const v = R.uVel.value.set(-0.4 * W.wind, -(7 + 6 * sm(0.1, 0.7, k)), -(0.9 + 2.1 * W.wind * (0.6 + 0.7 * W.gust))); for (const { off: o, box: B, m, n } of fields) { o.addScaledVector(v, dt); o.set(o.x % B[0], o.y % B[1], o.z % B[2]); m.geometry.instanceCount = Math.round(n * Math.max(k, 0.9 * k ** 0.6)); } /* (a light rain is many fine drops, not a few big ones) */ R.uSheet.value.x += v.x * dt * 0.085; R.uSheet.value.y += v.z * dt * 0.085; R.uPx.value = 2 * Math.tan(cam.fov * PI / 360) / renderer.domElement.height; splash.geometry.instanceCount = Math.round(NS * k);
        since += dt; if (since > 0.3 && (since > 2 || Math.hypot(cam.position.x - at.x, cam.position.z - at.z) > 0.8)) { since = 0; above(cam); } }
      else { since = 9; api.shelter = 0; }
      if (W.bolt && W.bolt !== seen) { seen = W.bolt; strike(seen); } bolt.visible = !!W.bolt && W.flash > 0.01; if (bolt.visible) boltM.color.setRGB(0.8, 0.88, 1).multiplyScalar(Math.min(6, 11 * W.flash)); else if (W.bolt && W.flash <= 0) W.bolt = null; } };
  return api; }
