// Steady background sound with no start, stop or repeat to hear (the owner, 2026-12-29, of the motel's night: "on obvious loops with starts/stops... no obvious 'computer pressing a button
// to make a sound' stuff"). What gave it away: one bed hopping every five seconds between two different recordings, each from a new side. Here every recording has a lane of its own,
// always from the same side, playing long stretches cut at random and melted into each other over several seconds; the lanes run together and never change places.
const rnd = (a, b) => a + Math.random() * (b - a), IN = new Float32Array(64).map((_, i) => Math.sin(i / 63 * Math.PI / 2)), OUT = IN.slice().reverse();
export function lanes(ctx) {
  const L = [];
  return {
    // get: the recording once it's loaded; dest: where it goes; pan: its side; gain: its share
    add(get, dest, { pan = 0, gain = 1, rate = [0.985, 1.015] } = {}) { const g = ctx.createGain(), p = ctx.createStereoPanner(); g.gain.value = gain; p.pan.value = pan; g.connect(p); p.connect(dest); L.push({ get, g, rate, next: 0, xf: 2 }); },
    // (fed eight seconds ahead: a stutter, or a look at another tab, leaves no hole)
    feed() { const now = ctx.currentTime; for (const l of L) { const b = l.get(); if (!b) continue; if (l.next < now) { l.next = now + 0.05; l.xf = 2; } let n = 0; while (l.next < now + 8 && n++ < 3) { const have = b.duration - 1.2, r = rnd(...l.rate), span = Math.min(30, have * rnd(0.62, 0.86)), len = span / r, xf = Math.min(6, len * 0.36), s = ctx.createBufferSource(), e = ctx.createGain(); s.buffer = b; s.playbackRate.value = r; e.gain.value = 0; s.connect(e); e.connect(l.g); const t = l.next; e.gain.setValueCurveAtTime(IN, t, l.xf); e.gain.setValueCurveAtTime(OUT, t + len - xf, xf - 0.01); s.start(t, rnd(0, have - span), span); s.stop(t + len + 0.05); l.next = t + len - xf; l.xf = xf; } } },
  };
}
// a recording made into a ring: its tail melted into its head, so going round has no seam
export const seam = (ctx, b, xf = 0.35) => { const n = Math.floor(xf * b.sampleRate), L = b.length - n, o = ctx.createBuffer(1, L, b.sampleRate), d = o.getChannelData(0), s = b.getChannelData(0); for (let i = 0; i < L; i++) d[i] = s[i]; for (let i = 0; i < n; i++) { const t = i / n * Math.PI / 2; d[i] = s[i] * Math.sin(t) + s[L + i] * Math.cos(t); } return o; };
