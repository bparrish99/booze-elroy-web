// The wooden coaster, heard (beachcoaster.js; called by beachsound.js, into its sum): the wheels on the wood, a soft broad rumble that swells and fades with the train's speed
// and dulls with distance; the lift's chain and its clacking; the wind in your ears when you're aboard. From the cabana it is faint (the owner,
// 2026-12-13: "you should hear it faintly ... coaster white noise is good for my sleep"): nothing from over there may ever be sharp or sudden. No screams, no music, no hum.
import aboardU from "./coaster/lift-aboard.mp3";
import groundU from "./coaster/lift-ground.mp3";
import idleU from "./coaster/chain-idle.mp3";
import wheelsU from "./coaster/wheels.mp3";
import roarU from "./coaster/roar.mp3";
import windU from "./coaster/wind.mp3";
import brakeU from "./coaster/brake.mp3";
import airU from "./coaster/air.mp3";
import barU from "./coaster/bar.mp3";
import wakka1U from "./coaster/wakka1.mp3";
import wakka2U from "./coaster/wakka2.mp3";
// EVERYTHING HERE IS A REAL RECORDING (the owner, 2026-12-13: "if we get to choose between you making up sounds and free real ones, always go for the real ones"), all CC0 from
// freesound.org: wheels 438678 (a coaster's steady thud on its track), roar 438679 (one going by), wind 20108 (racing downhill on a bicycle), brake 388568 (a
// train easing its air brakes: a soft hiss; a train scraping to a stop, 400093, was "horrible": the owner; never a squeal), air 140036 (a train letting its brakes' air go), bar 106116 (a rusty gate: the lap bars), and the lift's three below.
const AB = { on: 0.2, a: 3, z: 9.8 }; // (lift-aboard: the chain takes hold; then round and round between these two, each on a clack)
export function makeCoasterSound(ctx, to, { filt, gain, ease }) {
  const now = () => ctx.currentTime, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const out = gain(1, to), pan = ctx.createStereoPanner(); pan.connect(out); const far = filt("lowpass", 900, 0.4, pan); // (the air between: the further, the duller)
  const rollG = gain(0, far), rollF = filt("lowpass", 500, 0.5, filt("highpass", 60, 0.5, rollG)), roarG = gain(0, far), roarF = filt("highpass", 80, 0.5, roarG); // (the wheels under you; the train going by, from outside)
  const windG = gain(0, out), windF = filt("lowpass", 900, 0.4, filt("highpass", 160, 0.5, windG)), brakeG = gain(0, far), airF = filt("highpass", 420, 0.6, filt("highpass", 420, 0.6, far)), /* (off with the hum under it) */ brakeF = filt("lowpass", 3400, 0.5, filt("highpass", 320, 0.5, brakeG));
  // the lift: REAL RECORDINGS (a synthesized clack and chain sounded like "a kid playing a toy xylophone": the owner, 2026-12-13; a real one is all noise, no notes: some ten hard
  // uneven strikes a second over a grind). Both CC0, from freesound.org: aboard, 867944 (Robo9418; a train catching its chain, then climbing); from the ground, 136596
  // (Bruce Burbank; an old wood-frame coaster's lift, and its chain running empty). Loaded the first time the beach is heard; silent until then.
  const aboardG = gain(0, out), humF = filt("peaking", 96, 1.6, aboardG), aboardF = filt("lowshelf", 170, 0.7, humF); aboardF.gain.value = -9; humF.gain.value = -11; /* (its recorder's boom, and a steady hum at 96 Hz: the owner dislikes hums) */ const groundG = gain(0, far), groundF = filt("highpass", 130, 0.5, groundG), idleG = gain(0, pan), idleF = filt("highpass", 420, 0.5, idleG);
  const buf = {}, load = async (url, f) => { const r = await fetch(url); return f(await ctx.decodeAudioData(await r.arrayBuffer())); }, each = (b, f) => { for (let c = 0; c < b.numberOfChannels; c++) f(b.getChannelData(c)); return b; };
  const level = (b, want, win = 0.6) => { const W = (b.sampleRate * win) | 0, n = b.length, q = new Float64Array(n + 1); each(b, (d) => { for (let i = 0; i < n; i++) q[i + 1] += d[i] * d[i] / b.numberOfChannels; }); for (let i = 1; i <= n; i++) q[i] += q[i - 1]; const g = new Float32Array(n); for (let i = 0; i < n; i++) { const a0 = Math.max(0, i - W), a1 = Math.min(n, i + W); g[i] = want / Math.sqrt((q[a1] - q[a0]) / (a1 - a0) + 1e-7); } return each(b, (d) => { for (let i = 0; i < n; i++) d[i] *= g[i]; }); }; // (the recordist's train came and went: the same loudness all along)
  const seam = (b, a, z, x) => { const A = (a * b.sampleRate) | 0, Z = (z * b.sampleRate) | 0, X = (x * b.sampleRate) | 0; each(b, (d) => { for (let i = 0; i < X; i++) { const k = i / X * Math.PI / 2; d[Z - X + i] = d[Z - X + i] * Math.cos(k) + d[A - X + i] * Math.sin(k); } }); b.from = a; b.to = z; return b; }; // (round again without a click)
  load(aboardU, (b) => (buf.aboard = seam(b, AB.a, AB.z, 0.03))).catch(() => {}); load(groundU, (b) => (buf.ground = seam(level(b, 0.06), 1.2, b.duration - 0.3, 0.8))).catch(() => {}); const tame = (b, k) => each(b, (d) => { let q = 0; for (const v of d) q += v * v; const m = Math.sqrt(q / d.length) * k; for (let i = 0; i < d.length; i++) d[i] = m * Math.tanh(d[i] / m); }); // (an old film's clicks)
  load(wheelsU, (b) => (buf.wheels = seam(tame(level(b, 0.1, 1.5), 3.5), 1.5, b.duration - 0.2, 1))).catch(() => {}); load(roarU, (b) => (buf.roar = seam(tame(level(b, 0.1), 4), 1.3, b.duration - 0.2, 1))).catch(() => {}); load(windU, (b) => (buf.wind = seam(tame(level(b, 0.1), 4), 1.3, b.duration - 0.2, 1))).catch(() => {});
  load(brakeU, (b) => (buf.brake = b)).catch(() => {}); load(airU, (b) => (buf.air = b)).catch(() => {}); load(barU, (b) => (buf.bar = b)).catch(() => {}); load(wakka1U, (b) => (buf.w1 = b)).catch(() => {}); load(wakka2U, (b) => (buf.w2 = b)).catch(() => {}); /* (the game's own chomp, both halves: the maze tunnel's dots) */
  load(idleU, (b) => (buf.idle = seam(level(b, 0.05), 1, b.duration - 0.3, 0.6))).catch(() => {});
  const play = (b, to, at0) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = b.from; s.loopEnd = b.to; s.connect(to); s.start(0, at0); return s; }; let lift = null, liftMe = false, idle = null, bar = 0; const drop = (s, sec) => s.stop(now() + sec);
  const once = (b, to, peak, at0 = 0, rate = 1, a = 0.01) => { if (!b) return null; const s = ctx.createBufferSource(), g = ctx.createGain(), t = now(); s.buffer = b; s.playbackRate.value = rate; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); s.connect(g); g.connect(to); s.start(t, at0); return s; };
  const on = {}, keep = (n, to) => { if (!on[n] && buf[n]) on[n] = play(buf[n], to, rnd(buf[n].from, buf[n].to)); return on[n]; }; let braking = false, ran = false, off = false, chomps = -1, wk = 0;
  return { out, frame(dt, c, x, z, yaw) { const h = c.hear(x, z), d = h.d, fade = 1 / (1 + (d / 13) ** 1.25) /* (about -11 dB at 35 m, -20 at 80) */, v = h.v / 20, me = h.rider;
      ease(pan.pan, me ? 0 : clamp((h.dx * -Math.sin(yaw) + h.dz * Math.cos(yaw)) / Math.max(d, 6) * 0.75, -0.75, 0.75), 0.3); ease(far.frequency, me ? 5000 : 500 + 4500 / (1 + (d / 22) ** 1.4), 0.3);
      const k = v <= 0 ? 0 : v ** 1.4, W = keep("wheels", rollF), Ro = keep("roar", roarF), Wi = keep("wind", windF); /* (faster: louder, brighter, a little higher) */
      ease(rollG.gain, (me ? 1.5 : 0.9) * k * fade, 0.35); ease(rollF.frequency, 350 + 2600 * v, 0.3); if (W) ease(W.playbackRate, 0.7 + 0.4 * v, 0.3); ease(roarG.gain, me ? 0 : 1.45 * k * fade, 0.35); if (Ro) ease(Ro.playbackRate, 0.8 + 0.3 * v, 0.3);
      ease(windG.gain, me ? 0.9 * v ** 2 : 0, 0.25); ease(windF.frequency, 500 + 2200 * v, 0.3); if (Wi) ease(Wi.playbackRate, 0.8 + 0.3 * v, 0.3);
      if (h.braking && !braking) once(buf.brake, brakeF, 1, 0.1, 1, 0.4); /* (straight in the station, slowing: a soft hiss, swelling, gone as it stops) */ braking = h.braking; ease(brakeG.gain, braking ? (me ? 1.5 : 1.8 * fade) * Math.min(1, h.v / 3) : 0, 0.25);
      if (ran && !h.run) once(buf.air, airF, me ? 0.3 : 0.4 * fade, 0.15, 0.85, 0.06); /* (stopped: the air let go) */ ran = h.run;
      if (h.off && !off) once(buf.air, airF, me ? 0.24 : 0.32 * fade, 0.15, 1.02, 0.05); /* (the brakes let go, a moment before it rolls out: the owner, 2026-12-13; a little shorter and lighter than when it stops) */ off = h.off;
      const ck = 1 / (1 + (h.lift / 7) ** 2); if (!idle && buf.idle && h.lift < 60) idle = play(buf.idle, idleF, 1); ease(idleG.gain, (me && h.climbing ? 0 : 0.5) * ck, 0.4); /* (the chain running empty, close by only) */
      if (lift && (!h.climbing || liftMe !== me)) { drop(lift, 2.5); lift = null; } /* (off the top: it fades with the gains) */ if (h.climbing && !lift) { const b = me ? buf.aboard : buf.ground; if (b) { lift = play(b, me ? aboardF : groundF, me ? AB.on : rnd(1.2, 8)); liftMe = me; } }
      ease(aboardG.gain, me && h.climbing ? 0.42 : 0, h.climbing ? 0.02 : 0.45); ease(groundG.gain, !me && h.climbing ? 2.2 * fade ** 1.35 : 0, 0.8); // (aboard: at once, with the clunk as the chain takes hold; from the sand it comes and goes gently)
      if (bar < 0.9 && h.bar >= 0.9 && d < 25) once(buf.bar, far, 0.5 * fade, 0.3); /* (the bars lock) */ bar = h.bar;
      if (chomps >= 0 && h.chomps > chomps && (me || d < 40)) { const b = (wk ^= 1) ? buf.w1 : buf.w2; if (b) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = me ? 2.2 : 2.5 * fade * (1 - d / 40); /* (way louder: over the wheels and the wind, the owner) */ s.connect(g); g.connect(me ? out : far); s.start(); } } /* (Inky eating the middle run's dots, wakka1 and wakka2 in turn as in the game: aboard, and from the ground close by, dulled with distance; never from the cabana) */ chomps = h.chomps; } };
}
