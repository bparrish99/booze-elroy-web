// The visitor's sound (beachufo.js; the owner, 2026-12-28: "properly ufo-y sounds as it flies through the scene"; then, of a first one with a thin wavering voice, a high shimmer for the cone and a long rising
// sweep: "less whistlye/sireny sound, and the light ray should be a deeper, more electric hum"). Synthesized: there is no real recording of one. A low hum that beats slowly against itself; a murky drone over it,
// its color turning over slowly, never a tune or a waver; while the cone is down a deep electric hum, buzzing like a great transformer; and as it leaves all of it swells and is drawn away, hardly rising.
// All through a slow echo, so it seems to come from high up and far off. Everything swells and sinks: nothing sudden.
const LEVEL = 0.3, HUMS = [[82.4, 0.5], [83.3, 0.5], [164.8, 0.3], [166.1, 0.3]], DRONE = [[110, 0.5], [110.7, 0.5], [164.6, 0.22]], RAY = [[60, 0.5], [60.35, 0.4], [120.2, 0.42], [180.5, 0.16]];
export function makeUfoSound(ctx, to) {
  const now = () => ctx.currentTime, rnd = (a, b) => a + Math.random() * (b - a), ease = (p, v, k) => p.setTargetAtTime(v, now(), k), all = [];
  const gain = (v, d) => { const g = ctx.createGain(); g.gain.value = v; g.connect(d); return g; }, osc = (type, f, d) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(d); o.start(); all.push(o); return o; }, low = (f, q, d) => { const b = ctx.createBiquadFilter(); b.type = "lowpass"; b.frequency.value = f; b.Q.value = q; b.connect(d); return b; };
  const pan = ctx.createStereoPanner(); pan.connect(to); const out = gain(0, pan), lp = low(1600, 0.4, out), mix = gain(1, lp);
  const dl = ctx.createDelay(1), fb = gain(0.4, dl), wet = gain(0.45, out), dull = low(700, 0.4, fb); dull.connect(wet); dl.delayTime.value = 0.43; dl.connect(dull); mix.connect(dl);
  // the hum: two pairs a hair apart, high enough for small speakers, throbbing as the lights go round
  const hum = gain(0.3, mix); osc("sine", 0.72, gain(0.08, hum.gain)); const hums = HUMS.map(([f, a]) => osc("sine", f, gain(a, hum)));
  // the drone: dark reeds behind a filter that opens and closes slowly, somewhere new each time
  const dr = gain(0.16, mix), drF = low(260, 2.2, dr), drone = DRONE.map(([f, a]) => osc("sawtooth", f, gain(a, drF))); let next = 0;
  // the cone: the mains' own note and its overtones, rasping, with an uneven flutter
  const ray = gain(0, mix), flut = gain(0.8, ray), rayF = low(520, 0.9, flut); osc("sine", 13.7, gain(0.1, flut.gain)); osc("sine", 5.3, gain(0.08, flut.gain)); const rays = RAY.map(([f, a]) => osc("sawtooth", f, gain(a, rayF)));
  let went = false, dead = false; return {
    get dead() { return dead; },
    frame(h, yaw) { if (dead) return; if (!h) { dead = true; ease(out.gain, 0, 0.5); for (const o of all) o.stop(now() + 4); setTimeout(() => pan.disconnect(), 5000); return; }
      ease(pan.pan, Math.max(-0.7, Math.min(0.7, (h.dx * -Math.sin(yaw) + h.dz * Math.cos(yaw)) * 0.75)), 0.3); ease(lp.frequency, 600 + 1100 * Math.min(1, h.k), 0.8); ease(ray.gain, 0.42 * h.scan, 0.5); ease(rayF.frequency, 260 + 420 * h.scan, 0.7);
      if (h.go < 0) { went = false; ease(out.gain, LEVEL * h.k, 1); if (now() > next) { next = now() + rnd(3, 7); ease(drF.frequency, rnd(170, 480), 1.8); ease(dr.gain, rnd(0.1, 0.2), 1.8); } }
      else if (!went) { went = true; const t = now(); /* (it gathers itself, then is drawn away: up by a fourth at most, never a wail) */ for (const [os, F] of [[hums, HUMS], [drone, DRONE], [rays, RAY]]) os.forEach((o, i) => { const f = F[i][0]; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.05, t + 1.3); o.frequency.linearRampToValueAtTime(f * 1.33, t + 4.5); });
        ease(drF.frequency, 620, 0.7); ease(dr.gain, 0.24, 0.5); out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(LEVEL * 1.1, t, 0.5); out.gain.setTargetAtTime(0, t + 1.9, 0.8); } } };
}
