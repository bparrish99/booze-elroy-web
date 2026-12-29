// The visitor's sound (beachufo.js; the owner, 2026-12-28: "properly ufo-y sounds as it flies through the scene"). Synthesized: there is no real recording of one. A low hum that beats slowly against itself,
// a thin wavering voice over it that wanders from note to note, a shimmer while the cone is down, and a long rise as it leaves; all of it through a slow echo, so it seems to come from high up and far off.
// Everything swells and sinks: nothing sudden.
const LEVEL = 0.3, NOTES = [220, 246.9, 277.2, 329.6, 370, 415.3];
export function makeUfoSound(ctx, to) {
  const now = () => ctx.currentTime, rnd = (a, b) => a + Math.random() * (b - a), ease = (p, v, k) => p.setTargetAtTime(v, now(), k);
  const gain = (v, d) => { const g = ctx.createGain(); g.gain.value = v; g.connect(d); return g; }, osc = (type, f, d) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(d); o.start(); all.push(o); return o; }, all = [];
  const pan = ctx.createStereoPanner(); pan.connect(to); const out = gain(0, pan), lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.4; lp.frequency.value = 2400; lp.connect(out);
  const dl = ctx.createDelay(1), fb = gain(0.42, dl), wet = gain(0.5, out), dull = ctx.createBiquadFilter(); dull.type = "lowpass"; dull.frequency.value = 1300; dl.delayTime.value = 0.43; dl.connect(dull); dull.connect(fb); dull.connect(wet); const mix = gain(1, lp); mix.connect(dl);
  // the hum: two pairs a hair apart, high enough for small speakers, throbbing as the lights go round
  const hum = gain(0.3, mix), throb = gain(0.3, hum.gain), hums = [[82.4, 0.5], [83.3, 0.5], [164.8, 0.34], [166.1, 0.34], [247.5, 0.12]].map(([f, a]) => osc("sine", f, gain(a, hum))); osc("sine", 0.72, throb);
  // the voice: a sine and its octave, a slow wide waver on both
  const voice = gain(0.1, mix), v1 = osc("sine", 277.2, voice), v2 = osc("triangle", 554.4, gain(0.16, voice)), wav = osc("sine", 4.3, gain(5, v1.frequency)); { const g = gain(10, v2.frequency); wav.connect(g); } let next = 0;
  // the cone: three high tones beating, trembling quickly
  const sh = gain(0, mix), tr = gain(0.6, sh), tg = gain(0.38, tr.gain), trem = osc("sine", 7.5, tg), shim = [[831, 0.3], [837, 0.3], [1247, 0.13]].map(([f, a]) => osc("sine", f, gain(a, tr)));
  let went = false, dead = false; return {
    get dead() { return dead; },
    frame(h, yaw) { if (dead) return; if (!h) { dead = true; ease(out.gain, 0, 0.5); for (const o of all) o.stop(now() + 4); setTimeout(() => pan.disconnect(), 5000); return; }
      ease(pan.pan, Math.max(-0.7, Math.min(0.7, (h.dx * -Math.sin(yaw) + h.dz * Math.cos(yaw)) * 0.75)), 0.3); ease(lp.frequency, 700 + 2300 * Math.min(1, h.k), 0.8); ease(sh.gain, 0.17 * h.scan, 0.5); ease(trem.frequency, 6 + 3 * h.scan, 1);
      if (h.go < 0) { went = false; ease(out.gain, LEVEL * h.k, 1); if (now() > next) { next = now() + rnd(2.2, 5); const f = NOTES[Math.floor(Math.random() * NOTES.length)] * (Math.random() < 0.3 ? 2 : 1); ease(v1.frequency, f, 0.55); ease(v2.frequency, f * 2, 0.55); ease(voice.gain, rnd(0.04, 0.15), 1); } }
      else if (!went) { went = true; const t = now(); /* (it gathers itself, then climbs away, thinning to nothing) */ for (const [o, f, up] of [...hums.map((o, i) => [o, [82.4, 83.3, 164.8, 166.1, 247.5][i], 3.2]), [v1, 0, 3.4], [v2, 0, 3.4]]) { o.frequency.cancelScheduledValues(t); const f0 = f || o.frequency.value; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 1.12, t + 1.3); o.frequency.exponentialRampToValueAtTime(f0 * up, t + 5); }
        ease(voice.gain, 0.17, 0.5); out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(LEVEL * 1.05, t, 0.6); out.gain.setTargetAtTime(0, t + 2.1, 1); } } };
}
