/* Booze Elroy - WebAudio shim with the small love.audio Source API the game logic uses. */
(function (root) {
  "use strict";
  function createAudio(buffersB64) {
    const AC = root.AudioContext || root.webkitAudioContext;
    const ctx = AC ? new AC() : null;
    const buffers = {};
    // web edition: a master gain for the page's volume slider and mute button (the game's own volume logic stays per sound)
    const master = ctx ? ctx.createGain() : null;
    if (master) master.connect(ctx.destination);
    // web edition: where this page is a screen in Pluto's world, its sound comes from there (setPlace): to one side, its highs lost on the way
    let placed = null;
    const speakers = () => (placed ? placed.lp : ctx.destination);
    // web edition: the game's own sounds go through gameBus (the master after it), so the cyber background can send them far off
    const gameBus = ctx ? ctx.createGain() : null;
    if (gameBus) gameBus.connect(master);
    // the beach's cliff (the author, 2026-12-13: "flat, without any effects ... it would sound different here in this cliffside location"):
    // one echo straight off the rock, and a soft tail rolling round the bay. Both out of what reaches the place's filter, so they follow the
    // game's volume; echo: { t: its delay (s), g: how loud beside the direct sound, pan: where the rock is, tail: the tail's loudness }
    function setEcho({ t, g, pan, tail }) {
      const now = ctx.currentTime;
      if (!placed.delay) {
        const E = placed, filt = (type, f) => { const q = ctx.createBiquadFilter(); q.type = type; q.frequency.value = f; q.Q.value = 0.4; return q; };
        E.delay = ctx.createDelay(1); E.delay.delayTime.value = t;
        const rock = filt("lowpass", 2600), thin = filt("highpass", 180);
        E.eg = ctx.createGain(); E.eg.gain.value = 0; E.ep = ctx.createStereoPanner();
        E.lp.connect(E.delay); E.delay.connect(rock); rock.connect(thin); thin.connect(E.eg); E.eg.connect(E.ep); E.ep.connect(ctx.destination);
        // the tail: a couple of seconds of ever duller, thinning reflections, a few of them standing out (the headlands, the boulders)
        const sr = ctx.sampleRate, n = Math.floor(sr * 2.4), ir = ctx.createBuffer(2, n, sr);
        for (let c = 0; c < 2; c++) {
          const d = ir.getChannelData(c); let y = 0, sum = 0;
          for (let i = 0; i < n; i++) {
            const s = i / sr, a = Math.min(1, s / 0.05) * Math.exp(-s * 2.9);
            y += ((Math.random() * 2 - 1) - y) * (0.1 + 0.5 * Math.exp(-s * 2.2)); d[i] = y * a;
          }
          for (const s of [0.07, 0.13, 0.21, 0.34, 0.52]) {
            const at = Math.floor((s + Math.random() * 0.03) * sr), k = 0.9 * Math.exp(-s * 3);
            for (let i = 0; i < sr * 0.004; i++) d[at + i] += (Math.random() * 2 - 1) * k * (1 - i / (sr * 0.004));
          }
          for (let i = 0; i < n; i++) sum += d[i] * d[i];
          for (let i = 0; i < n; i++) d[i] /= Math.sqrt(sum);
        }
        const conv = ctx.createConvolver(), low = filt("highpass", 160); conv.normalize = false; conv.buffer = ir;
        E.tg = ctx.createGain(); E.tg.gain.value = 0;
        E.delay.connect(low); low.connect(conv); conv.connect(E.tg); E.tg.connect(ctx.destination);
      }
      placed.delay.delayTime.setTargetAtTime(Math.min(0.95, Math.max(0.005, t)), now, 0.25); // (slowly: a delay that jumps bends the pitch)
      placed.eg.gain.setTargetAtTime(g, now, 0.1); placed.tg.gain.setTargetAtTime(tail, now, 0.1);
      placed.ep.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), now, 0.06);
    }
    // web edition: the cyber background's sound (the author, 2026-12-05: "cyber city sounds / cyber police sirens / rain, and give
    // the game sounds some echo and distance that you might expect to hear coming out of a floating screen"). Built the first
    // time it's wanted. far: the game's sounds through a big outdoor space (thinner, quieter dry, a long reverb, a slapback echo
    // off the towers). ambience: rain (a hiss and a spatter of drops), the city's low rumble, a faint neon buzz, and now and then a
    // police siren drifting past (Doppler, panned, far off in the reverb) or a flying car whooshing by; thunder() after lightning.
    // All synthesized, into the master gain, so the page's volume and mute apply
    const SCN = {}, sc = { amb: null, far: null, timers: [] }; let cy = null;
    function noiseBuf(sec, kind) {
      const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let last = 0;
        for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1;
          if (kind === "brown") { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
          else if (kind === "drops") d[i] = 0;
          else d[i] = w; }
        if (kind === "drops") for (let k = 0, n = Math.floor(sec * 70); k < n; k++) { // (a spatter: little clicks, each a few ms decaying)
          const at = Math.floor(Math.random() * (len - 400)), a = Math.pow(Math.random(), 2) * 0.9;
          for (let j = 0; j < 300; j++) d[at + j] += (Math.random() * 2 - 1) * a * Math.exp(-j / 50); } }
      return b;
    }
    function buildCyber() {
      const C = buildBase(3, 0.6), { node, chain } = C; // (the outdoor reverb, 3 s, among the towers)
      // far: the game's sounds
      C.inp = node("Gain", { gain: 1 });
      const hp = node("BiquadFilter", { type: "highpass", frequency: 260, Q: 0.7 }), lp = node("BiquadFilter", { type: "lowpass", frequency: 3400, Q: 0.6 });
      const pk = node("BiquadFilter", { type: "peaking", frequency: 1600, Q: 1, gain: 3 }), dry = node("Gain", { gain: 0.55 });
      chain(C.inp, hp, lp, pk, dry, C.out); pk.connect(C.pre);
      const echo = node("Delay", { delayTime: 0.29 }), efb = node("Gain", { gain: 0.3 }), elp = node("BiquadFilter", { type: "lowpass", frequency: 1800 }), eout = node("Gain", { gain: 0.3 });
      pk.connect(echo); chain(echo, elp, efb, echo); chain(echo, eout, C.out);
      // ambience
      const loop = (buf, off) => { const n = ctx.createBufferSource(); n.buffer = buf; n.loop = true; n.start(0, off || 0); return n; };
      const white = noiseBuf(4), brown = noiseBuf(5, "brown"), drops = noiseBuf(4, "drops");
      chain(loop(white), node("BiquadFilter", { type: "highpass", frequency: 1000 }), node("BiquadFilter", { type: "lowpass", frequency: 7500 }), node("Gain", { gain: 0.05 }), C.amb); // (rain's hiss)
      chain(loop(white, 2), node("BiquadFilter", { type: "bandpass", frequency: 500, Q: 0.6 }), node("Gain", { gain: 0.035 }), C.amb); // (its weight)
      chain(loop(drops), node("BiquadFilter", { type: "highpass", frequency: 1800 }), node("Gain", { gain: 0.16 }), C.amb); // (drops spattering)
      chain(loop(brown), node("BiquadFilter", { type: "lowpass", frequency: 170 }), node("Gain", { gain: 0.4 }), C.amb); // (the city's rumble)
      const hum = node("Oscillator", { type: "sawtooth", frequency: 120 }); chain(hum, node("BiquadFilter", { type: "lowpass", frequency: 400 }), node("Gain", { gain: 0.006 }), C.amb); hum.start(); // (neon buzz)
      C.white = white; C.brown = brown; C.node = node; C.chain = chain;
      C.events = [[siren, 8, 40], [flyby, 6, 22], [skycar, 10, 30]];
      return C;
    }
    // what every scene has: node helpers (delays up to 3 s), its ambience bus and a reverb (seconds long, how wet)
    function buildBase(sec, wetK) {
      const C = {}, node = (type, o) => { const n = type === "Delay" ? ctx.createDelay(3) : ctx["create" + type](); for (const k in o) { if (n[k] instanceof AudioParam) n[k].value = o[k]; else n[k] = o[k]; } return n; };
      const chain = (...ns) => { for (let i = 0; i < ns.length - 1; i++) ns[i].connect(ns[i + 1]); return ns[ns.length - 1]; };
      const len = Math.floor(ctx.sampleRate * sec), ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * Math.min(1, i / (ctx.sampleRate * 0.015)); }
      // (C.out: everything the scene sounds goes through it, joined to the master only while the scene's in use: a reverb works
      // on even in silence, so an idle scene is cut off entirely and costs nothing)
      C.out = node("Gain", { gain: 1 }); C.live = false; C.cut = 0;
      C.verb = node("Convolver", { buffer: ir }); C.pre = node("Delay", { delayTime: 0.07 });
      chain(C.pre, C.verb, node("Gain", { gain: wetK }), C.out);
      C.amb = node("Gain", { gain: 0 }); C.amb.connect(C.out);
      C.node = node; C.chain = chain;
      return C;
    }
    const BUILD = { cyber: () => (cy = buildCyber()), midnight: () => (mid = buildMidnight()) };
    const rnd = (a, b) => a + Math.random() * (b - a);
    // midnight's fireworks (the 2027 maze; the owner, 2026-12-25: "the "pluto" game already has excellent fireworks sounds, so just use
    // those (but quieted so they're in the background)"): Pluto's own recordings (pluto/src/fireworksound.js, CC0 from freesound.org: single
    // shells 721166 dr19, crackle 376656 LOVEBURD) and its way with them: the sharp top taken off, each shell's own rumble brought up behind
    // its pop. In public/fireworks, fetched only once this scene is on (they'd weigh on the page for everyone); offline, silent
    let mid = null;
    const FIREWORKS = 1.5; // (how loud all of it is; the owner: 0.3 "TOO quiet", 0.8 "a touch louder", 1.05 "still very quiet"; the limiter after it adds about half as much again)
    function buildMidnight() {
      const C = { live: false, cut: 0, events: [], clips: {}, last: 0 }, gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
      C.out = gain(1); C.amb = gain(0, C.out);
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -8; comp.ratio.value = 3.5; comp.knee.value = 10; comp.attack.value = 0.012; comp.release.value = 0.4; // (many at once in the finale: held together)
      const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 20; lim.knee.value = 0; lim.attack.value = 0.002; lim.release.value = 0.25; lim.connect(C.amb); // (the biggest booms held under full scale)
      comp.connect(gain(FIREWORKS, lim)); C.bus = gain(1, comp);
      if (!root.location || !/^https?:$/.test(root.location.protocol)) return C;
      for (const n of ["crackle", ...Array.from({ length: 10 }, (_, i) => "shell" + (i + 1))]) {
        fetch("/fireworks/" + n + ".mp3").then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).then((b) => { C.clips[n] = trim(b, n !== "crackle"); }).catch(() => { /* (silent without it) */ });
      }
      return C;
    }
    // the 2027 maze's helicopter (the owner, 2026-12-25: "the helicopter sounds from the beach"): Pluto's own REAL recording (455879 from
    // freesound.org, CC0, a distant news helicopter), 14 s of it made a seamless loop so it's light to fetch (public/sky, only once one
    // flies); louder, brighter and a hair higher coming, duller going, from the side it's on, at the beach's level
    const CHOPPER = 0.54; let chop = null;
    function helicopter(h) { // h: living.js chopper, every frame; null, none
      if (!mid || ctx.state !== "running" || (!h && !chop)) return;
      if (!chop) {
        chop = { src: null }; const C = chop;
        if (!root.location || !/^https?:$/.test(root.location.protocol)) return;
        fetch("/sky/helicopter.mp3").then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).then((b) => {
          C.g = ctx.createGain(); C.g.gain.value = 0; C.f = ctx.createBiquadFilter(); C.f.type = "lowpass"; C.f.frequency.value = 400; C.f.Q.value = 0.4; C.p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
          const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0.2; s.loopEnd = 14.2; s.connect(C.f); C.f.connect(C.g); if (C.p) { C.g.connect(C.p); C.p.connect(mid.amb); } else C.g.connect(mid.amb);
          s.start(); C.src = s;
        }).catch(() => { /* (silent without it) */ });
        return;
      }
      if (!chop.src) return;
      const t = ctx.currentTime, gn = chop.g.gain, now = gn.value; gn.cancelScheduledValues(t); gn.setValueAtTime(now, t); gn.setTargetAtTime(h ? CHOPPER * h.near : 0, t, 0.35); gn.setTargetAtTime(0, t + 1.5, 0.4); // (and away by itself if the page stops asking: another tab)
      if (!h) return;
      chop.f.frequency.setTargetAtTime(260 + 2300 * h.near, t, 0.5); chop.src.playbackRate.setTargetAtTime(1 + 0.02 * h.coming, t, 0.8); if (chop.p) chop.p.pan.setTargetAtTime(Math.max(-0.75, Math.min(0.75, h.pan * 0.75)), t, 0.3);
    }
    // a recording's loudest point, and for a shell: from its very bang, up to the next shell in the recording if there is one
    function trim(b, shell) {
      const d = b.getChannelData(0), sr = b.sampleRate; let top = 1e-6, from = 0, end = b.duration;
      for (const v of d) if (Math.abs(v) > top) top = Math.abs(v);
      if (shell) {
        while (from < d.length && Math.abs(d[from]) < top * 0.3) from++;
        const w = Math.round(sr * 0.01), e = [];
        for (let i = from; i + w < d.length; i += w) { let m = 0; for (let k = 0; k < w; k++) m += d[i + k] * d[i + k]; e.push(m / w); }
        for (let i = 35; i < e.length; i++) { let was = 1e-9; for (let k = i - 25; k < i - 2; k++) was += e[k] / 23; if (e[i] > was * 9) { end = from / sr + (i - 2) * 0.01; break; } }
      }
      return { b, k: 1 / top, at: Math.max(0, from / sr - 0.006), end };
    }
    /** one of midnight's fireworks going off: size about 0.7 to 1.3, 2 for the year itself; pan -1..1; crackle: its stars crackle after */
    function firework({ size, pan, crackle }) {
      if (!mid || sc.amb !== "midnight" || ctx.state !== "running") return;
      const C = mid, filt = (type, f, to) => { const q = ctx.createBiquadFilter(); q.type = type; q.frequency.value = f; q.Q.value = 0.4; q.connect(to); return q; };
      const side = () => { if (!ctx.createStereoPanner) return C.bus; const p = ctx.createStereoPanner(); p.pan.value = Math.max(-0.6, Math.min(0.6, pan * 0.6)); p.connect(C.bus); return p; };
      const shell = (when, peak, rate, cut, rumble) => {
        let n; do n = 1 + Math.floor(Math.random() * 10); while (n === C.last); C.last = n;
        const q = C.clips["shell" + n]; if (!q) return;
        const s = ctx.createBufferSource(), T = when + (q.end - q.at) / rate, k = peak * q.k, p = side(), g = ctx.createGain(), r = ctx.createGain();
        s.buffer = q.b; s.playbackRate.value = rate; g.connect(p); r.connect(p);
        s.connect(filt("lowpass", cut * 1.5, filt("lowpass", cut, g))); s.connect(filt("lowpass", 150, r));
        g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(k, when + 0.006); g.gain.setValueAtTime(k, Math.max(when + 0.007, T - 0.4)); g.gain.linearRampToValueAtTime(0, T - 0.01);
        r.gain.setValueAtTime(0, when + 0.05); r.gain.linearRampToValueAtTime(k * rumble, Math.min(when + 0.5, T - 0.2)); r.gain.setValueAtTime(k * rumble, Math.min(when + 0.8, T - 0.1)); r.gain.linearRampToValueAtTime(0, T - 0.02); // (swelling in as the pop dies, then rolling away)
        s.start(when, q.at); s.stop(T + 0.02);
      };
      const t = ctx.currentTime + rnd(0.3, 0.6); // (across the harbor: a moment after its light)
      if (size >= 2) { shell(t, 1, rnd(0.76, 0.82), 2200, 9); shell(t + 0.035, 0.6, rnd(0.66, 0.72), 1300, 6); }
      else shell(t, 0.42 * size ** 1.4 * rnd(0.85, 1.1), rnd(0.88, 1.02), 2200, 5); // (more top than Pluto's: small speakers hardly play the rumble)
      const q = crackle && C.clips.crackle; if (!q) return;
      const len = size >= 2 ? 3 : rnd(1.4, 1.9), at = t + 0.9, s = ctx.createBufferSource(), g = ctx.createGain(), k = 0.2 * q.k;
      s.buffer = q.b; s.playbackRate.value = rnd(0.95, 1.05); g.connect(side()); s.connect(filt("lowpass", 2400, filt("highpass", 350, g)));
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(k, at + 0.25); g.gain.setValueAtTime(k, at + len - 0.5); g.gain.linearRampToValueAtTime(0, at + len);
      s.start(at, rnd(0, Math.max(0, Math.min(15.5, q.b.duration - 1.2) - len * 1.05)), len * 1.05 + 0.05);
    }
    function siren() { // a police siren far off, drifting past: a wail or a hi-lo, Doppler falling as it goes, panned across, in the reverb
      const C = cy, t = ctx.currentTime, dur = rnd(7, 11), base = rnd(700, 950), pan0 = Math.random() < 0.5 ? -0.9 : 0.9;
      const o = C.node("Oscillator", { type: "sawtooth", frequency: base }), lfo = C.node("Oscillator", { type: Math.random() < 0.5 ? "sine" : "square", frequency: rnd(0.35, 0.6) }), lg = C.node("Gain", { gain: base * 0.32 });
      if (lfo.type === "square") { lfo.frequency.value = rnd(0.9, 1.3); lg.gain.value = base * 0.18; }
      C.chain(lfo, lg, o.frequency);
      o.detune.setValueAtTime(70, t); o.detune.linearRampToValueAtTime(-70, t + dur); // (Doppler)
      const f = C.node("BiquadFilter", { type: "lowpass", frequency: 1600 }), g = C.node("Gain", { gain: 0 }), p = ctx.createStereoPanner ? ctx.createStereoPanner() : C.node("Gain", {});
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.022, t + dur * 0.5); g.gain.linearRampToValueAtTime(0, t + dur);
      if (p.pan) { p.pan.setValueAtTime(pan0, t); p.pan.linearRampToValueAtTime(-pan0, t + dur); }
      C.chain(o, f, g, p, C.amb); g.connect(C.pre);
      o.start(t); lfo.start(t); o.stop(t + dur + 0.1); lfo.stop(t + dur + 0.1);
    }
    function flyby() { // a flying car whooshing past: noise swept up and down, a turbine's whine, panned
      const C = cy, t = ctx.currentTime, dur = rnd(1.6, 3), pan0 = Math.random() < 0.5 ? -1 : 1;
      const n = ctx.createBufferSource(); n.buffer = C.white;
      const bp = C.node("BiquadFilter", { type: "bandpass", frequency: 400, Q: 1.4 }), g = C.node("Gain", { gain: 0 }), p = ctx.createStereoPanner ? ctx.createStereoPanner() : C.node("Gain", {});
      bp.frequency.setValueAtTime(350, t); bp.frequency.exponentialRampToValueAtTime(2200, t + dur * 0.5); bp.frequency.exponentialRampToValueAtTime(450, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.1, t + dur * 0.5); g.gain.linearRampToValueAtTime(0, t + dur);
      if (p.pan) { p.pan.setValueAtTime(pan0, t); p.pan.linearRampToValueAtTime(-pan0, t + dur); }
      const w = C.node("Oscillator", { type: "triangle", frequency: 900 }), wg = C.node("Gain", { gain: 0 });
      w.frequency.setValueAtTime(980, t); w.frequency.linearRampToValueAtTime(760, t + dur);
      wg.gain.setValueAtTime(0, t); wg.gain.linearRampToValueAtTime(0.008, t + dur * 0.5); wg.gain.linearRampToValueAtTime(0, t + dur);
      C.chain(n, bp, g, p, C.amb); C.chain(w, wg, p); g.connect(C.pre);
      n.start(t, Math.random() * 2); n.stop(t + dur + 0.1); w.start(t); w.stop(t + dur + 0.1);
    }
    // a sky car's engine passing (the author: "an occasional cyber-engine sound from passing sky cars"): a hovering turbine,
    // detuned buzzing oscillators throbbing, a resonant filter opening as it nears and closing as it goes, a high whine, the
    // pitch falling past (Doppler), panned across. Far ones now and then; close: the flying car passing in front of the screen
    function skycar(close, dir) {
      if (!cy || sc.amb !== "cyber") return;
      const C = cy, t = ctx.currentTime, dur = close ? rnd(1.8, 2.6) : rnd(3, 5), f0 = rnd(70, 110), d = dir || (Math.random() < 0.5 ? -1 : 1), peak = close ? 0.09 : 0.03;
      const out = C.node("Gain", { gain: 0 }), p = ctx.createStereoPanner ? ctx.createStereoPanner() : C.node("Gain", {});
      out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(peak, t + dur * 0.48); out.gain.linearRampToValueAtTime(peak * 0.7, t + dur * 0.55); out.gain.linearRampToValueAtTime(0, t + dur);
      if (p.pan) { p.pan.setValueAtTime(-d * 0.95, t); p.pan.linearRampToValueAtTime(d * 0.95, t + dur); }
      const flt = C.node("BiquadFilter", { type: "lowpass", Q: 9, frequency: 300 });
      flt.frequency.setValueAtTime(260, t); flt.frequency.exponentialRampToValueAtTime(close ? 2600 : 1400, t + dur * 0.5); flt.frequency.exponentialRampToValueAtTime(220, t + dur);
      const throb = C.node("Gain", { gain: 0.65 }), tl = C.node("Oscillator", { type: "sine", frequency: rnd(9, 15) }), tg = C.node("Gain", { gain: 0.35 });
      C.chain(tl, tg, throb.gain);
      const oscs = [];
      for (const [k, det, type] of [[1, 0, "sawtooth"], [1, 14, "sawtooth"], [2, -9, "square"], [0.5, 0, "sawtooth"]]) {
        const o = C.node("Oscillator", { type, frequency: f0 * k, detune: det });
        o.frequency.setValueAtTime(f0 * k * 1.07, t); o.frequency.linearRampToValueAtTime(f0 * k, t + dur * 0.5); o.frequency.linearRampToValueAtTime(f0 * k * 0.88, t + dur);
        o.connect(throb); oscs.push(o);
      }
      const wh = C.node("Oscillator", { type: "sine", frequency: f0 * 24 }), whg = C.node("Gain", { gain: close ? 0.05 : 0.03 });
      wh.frequency.setValueAtTime(f0 * 25.5, t); wh.frequency.linearRampToValueAtTime(f0 * 21, t + dur); oscs.push(wh);
      C.chain(throb, flt, out); C.chain(wh, whg, out); C.chain(out, p, C.amb); out.connect(C.pre);
      oscs.push(tl); for (const o of oscs) { o.start(t); o.stop(t + dur + 0.1); }
    }
    function thunder() { // a long low rumble from far off, rolling
      if (!cy || sc.amb !== "cyber") return;
      const C = cy, t = ctx.currentTime + rnd(1.2, 3.5), dur = rnd(3.5, 6);
      const n = ctx.createBufferSource(); n.buffer = C.brown;
      const lp = C.node("BiquadFilter", { type: "lowpass", frequency: 220 }), g = C.node("Gain", { gain: 0 });
      lp.frequency.setValueAtTime(260, t); lp.frequency.exponentialRampToValueAtTime(70, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9, t + 0.4); g.gain.linearRampToValueAtTime(0.5, t + 1.2); g.gain.linearRampToValueAtTime(0.7, t + 1.8); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      C.chain(n, lp, g, C.amb); g.connect(C.pre);
      n.start(t, Math.random() * 2); n.stop(t + dur + 0.1);
    }
    function schedule(name, fn, a, b) { const id = setTimeout(() => { if (sc.amb !== name) return; if (ctx.state === "running") fn(); schedule(name, fn, a, b); }, rnd(a, b) * 1000); sc.timers.push(id); }
    const scene = (n) => SCN[n] || (SCN[n] = BUILD[n]());
    // web edition: the "discarded" look's dying speaker (the author, 2026-11-14), switched in between the master gain and
    // the speakers by setRuin: tinny and honky (cut lows and highs, a nasal bump), a blown cone (soft clipping), and now and
    // then a crack, a hiss, or a dropout like a loose wire. Built the first time it's switched on.
    // (Mina's film plays through its <video>, not through here, so it's never touched.)
    let ruin = null, ruinOn = false, dropTimer = 0;
    function buildRuin() {
      const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 420; hp.Q.value = 0.9;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2400; lp.Q.value = 1.2;
      const honk = ctx.createBiquadFilter(); honk.type = "peaking"; honk.frequency.value = 1300; honk.Q.value = 1.4; honk.gain.value = 7;
      const shaper = ctx.createWaveShaper(); shaper.oversample = "2x";
      const curve = new Float32Array(1024);
      for (let i = 0; i < curve.length; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(x * 3.2) / Math.tanh(3.2); }
      shaper.curve = curve;
      const wire = ctx.createGain(); wire.gain.value = 1;                       // the loose wire (dropouts)
      // its output turned down ~9 dB: the clipping stage lifts quiet sounds about 3x and the honk adds 7 dB, so the game
      // came out far louder than in the other looks (the author); the cracks / hisses / buzzes go in through fx, turned
      // up to match, so they stay as loud as they were tuned
      const out = ctx.createGain(); out.gain.value = 0.2; // (0.3 was still a bit loud)
      const fx = ctx.createGain(); fx.gain.value = 2.8; fx.connect(master);
      hp.connect(lp); lp.connect(honk); honk.connect(shaper); shaper.connect(wire); wire.connect(out); out.connect(speakers());
      // noise for the cracks and hisses (a steady bed of pops was tried: "a geiger counter")
      const len = ctx.sampleRate * 2, noise = ctx.createBuffer(1, len, ctx.sampleRate), d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // getting stuck: the input splits into the dry path and a short delay line; to stick, the delay grabs a few
      // hundredths of a second of whatever's playing, then loops it on itself (feedback) while the dry path goes quiet:
      // the sound effect buzzing on one stuck slice, like a stuck record
      const split = ctx.createGain(), dry = ctx.createGain(), capIn = ctx.createGain(), delay = ctx.createDelay(0.2);
      const fb = ctx.createGain(), loopOut = ctx.createGain();
      capIn.gain.value = 0; fb.gain.value = 0; loopOut.gain.value = 0;
      split.connect(dry); dry.connect(hp);
      split.connect(capIn); capIn.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(loopOut); loopOut.connect(hp);
      return { input: split, wire, noise, dry, capIn, delay, fb, loopOut, fx };
    }
    // a crack (a snap, from a tick to a bang) or a hiss (a hard burst of static), through the master gain and the speaker
    let stuckUntil = 0;
    function stick() {
      const t = ctx.currentTime, grain = 0.03 + Math.random() * 0.04, dur = 0.3 + Math.random() * 0.6, on = t + grain, off = on + dur;
      stuckUntil = off + 0.5;
      const R = ruin;
      R.delay.delayTime.setValueAtTime(grain, t);
      R.capIn.gain.setValueAtTime(1, t); R.capIn.gain.setValueAtTime(0, on);
      R.fb.gain.setValueAtTime(0.97, on); R.fb.gain.setValueAtTime(0, off);
      R.loopOut.gain.setValueAtTime(1.1, on); R.loopOut.gain.setValueAtTime(0, off);
      R.dry.gain.setValueAtTime(0, on); R.dry.gain.setValueAtTime(1, off);
      // and a mains buzz under it, so it buzzes even when nothing was playing
      const osc = ctx.createOscillator(), of = ctx.createBiquadFilter(), og = ctx.createGain();
      osc.type = "square"; osc.frequency.value = 120; of.type = "lowpass"; of.frequency.value = 900;
      og.gain.setValueAtTime(0, t); og.gain.setValueAtTime(0.05, on); og.gain.setValueAtTime(0, off);
      osc.connect(of); of.connect(og); og.connect(R.fx); osc.start(t); osc.stop(off + 0.05);
    }
    // an electrical buzz (a bad ground, an arcing transformer), steady or sputtering. Dirty on purpose (clean oscillators
    // sounded like "a nice note from a synthesizer"): three detuned saws and a square beating against each other, hard
    // clipped, plus noise chopped on and off at 120 Hz (the frying, arcing rasp), with a shrill peak in the upper mids
    let clipCurve = null;
    function buzz() {
      const t = ctx.currentTime, dur = 0.3 + Math.random() * 0.9, end = t + dur;
      if (!clipCurve) { clipCurve = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 255.5 - 1; clipCurve[i] = Math.max(-1, Math.min(1, x * 9)); } }
      const mix = ctx.createGain(); mix.gain.value = 0.3;
      const oscs = [["sawtooth", 60], ["sawtooth", 60.9 + Math.random()], ["sawtooth", 119.3], ["square", 180.6]].map(([type, fq]) => {
        const o = ctx.createOscillator(); o.type = type; o.frequency.value = fq; o.connect(mix); return o;
      });
      const clip = ctx.createWaveShaper(); clip.curve = clipCurve; mix.connect(clip);
      // the rasp: noise, its level chopped by a 120 Hz square
      const ns = ctx.createBufferSource(); ns.buffer = ruin.noise; ns.loop = true;
      const chop = ctx.createGain(); chop.gain.value = 0;
      const lfo = ctx.createOscillator(); lfo.type = "square"; lfo.frequency.value = 120;
      const lfoAmt = ctx.createGain(); lfoAmt.gain.value = 0.5; lfo.connect(lfoAmt); lfoAmt.connect(chop.gain);
      const chopBias = ctx.createConstantSource ? ctx.createConstantSource() : null;
      if (chopBias) { chopBias.offset.value = 0.5; chopBias.connect(chop.gain); }
      ns.connect(chop);
      const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 180;
      const spike = ctx.createBiquadFilter(); spike.type = "peaking"; spike.frequency.value = 1800 + Math.random() * 1200; spike.Q.value = 2; spike.gain.value = 9;
      const g = ctx.createGain();
      clip.connect(hp); chop.connect(hp); hp.connect(spike); spike.connect(g); g.connect(ruin.fx);
      const peak = 0.06 + Math.random() * 0.07;
      g.gain.setValueAtTime(0, t);
      if (Math.random() < 0.5) { g.gain.linearRampToValueAtTime(peak, t + 0.005); g.gain.setValueAtTime(peak, end - 0.01); } // steady
      else for (let u = t; u < end; u += 0.02 + Math.random() * 0.06) g.gain.setValueAtTime(Math.random() < 0.6 ? peak : 0, u); // sputtering
      g.gain.linearRampToValueAtTime(0, end);
      for (const n of [...oscs, lfo, ns, ...(chopBias ? [chopBias] : [])]) { n.start(t); n.stop(end + 0.05); }
    }
    function blip(kind) {
      const t = ctx.currentTime, src = ctx.createBufferSource(); src.buffer = ruin.noise;
      const f = ctx.createBiquadFilter(), g = ctx.createGain();
      if (kind === "crack") {
        f.type = "bandpass"; f.frequency.value = 1500 + Math.random() * 3000; f.Q.value = 0.7;
        const k = Math.pow(Math.random(), 2.5), peak = 0.04 + 0.7 * k;              // mostly small ticks, now and then a bang
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.002); g.gain.exponentialRampToValueAtTime(0.001, t + 0.015 + 0.08 * k);
        src.start(t, Math.random() * 1.5, 0.12);
      } else {
        f.type = "highpass"; f.frequency.value = 2000 + Math.random() * 1500;
        const dur = 0.2 + Math.random() * 0.45, peak = 0.18 + Math.random() * 0.12;   // hard on, hard off (a fade was too soft)
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.004); g.gain.setValueAtTime(peak * 0.85, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.015);
        src.start(t, Math.random() * 0.4, dur + 0.05);
      }
      src.connect(f); f.connect(g); g.connect(ruin.fx);
    }
    function dropouts() { // now and then the wire lets go for a moment, or snaps, or hisses
      clearTimeout(dropTimer);
      if (!ruinOn) return;
      const r = Math.random();
      if (r < 0.34) blip("crack"); else if (r < 0.38) blip("hiss");           // a crack every ~0.75 s, a hiss every ~6 s
      else if (r < 0.392 && ctx.currentTime > stuckUntil) stick();            // stuck every ~20 s
      else if (r < 0.413) buzz();                                             // a buzz every ~12 s
      if (Math.random() < 0.05) {
        const t = ctx.currentTime, g = ruin.wire.gain;
        // dead silence, cut and back at once (a dip and a fade back was too gentle)
        const back = t + 0.06 + Math.random() * 0.25;
        g.cancelScheduledValues(t); g.setValueAtTime(1, t); g.linearRampToValueAtTime(0, t + 0.002);
        g.setValueAtTime(0, back); g.linearRampToValueAtTime(1, back + 0.003);
      }
      dropTimer = setTimeout(dropouts, 250);
    }
    // the sirens clicked each time round (the author, 2026-12-14; 3 and 4 the most): the files' ends don't quite meet, and the
    // browser's resampling to the sound card's rate spoils the edges too. So, once decoded: the edges dropped, the loop's length
    // picked (within a wave or two) where the end runs into the beginning in step, and the two
    // blended over a millisecond and a half (the siren's pace stays within about 2% of the file's).
    function seamless(buf) {
      const x = buf.getChannelData(0), sr = buf.sampleRate, edge = Math.ceil(sr * 0.0005), fade = Math.round(sr * 0.0015);
      const longest = x.length - 2 * edge - fade, shortest = longest - Math.round(sr * 0.005);
      let len = longest, best = Infinity;
      for (let n = longest; n >= shortest; n--) {
        let d = 0;
        for (let i = 0; i < fade; i++) { const e = x[edge + i] - x[edge + n + i]; d += e * e; }
        if (d < best) { best = d; len = n; }
      }
      const out = ctx.createBuffer(1, len, sr), y = out.getChannelData(0);
      y.set(x.subarray(edge, edge + len));
      for (let i = 0; i < fade; i++) { const k = 0.5 - 0.5 * Math.cos(Math.PI * i / fade); y[i] = k * y[i] + (1 - k) * x[edge + len + i]; }
      return out;
    }
    const ready = ctx ? Promise.all(Object.keys(buffersB64).map(async (name) => {
      try {
        const bin = Uint8Array.from(atob(buffersB64[name]), (c) => c.charCodeAt(0));
        const buf = await ctx.decodeAudioData(bin.buffer);
        buffers[name] = /^siren/.test(name) ? seamless(buf) : buf;
      } catch (e) { console.warn("audio decode failed", name, e); }
    })) : Promise.resolve();

    let rate = 1; const live = new Set(); // (the game's speed, the keypad's - / +: its sounds run faster and higher, or slower and lower, with it)
    class Snd {
      constructor(name, loop) { this.name = name; this.loop = !!loop; this.vol = 1; this.node = null; this.gain = null; this.playing = false; this.offset = 0; this.startedAt = 0; }
      _start(offset) {
        const buf = buffers[this.name];
        if (!ctx || !buf) return;
        const src = ctx.createBufferSource(); src.buffer = buf; src.loop = this.loop; src.playbackRate.value = rate;
        const gain = ctx.createGain(); gain.gain.value = this.vol;
        src.connect(gain); gain.connect(gameBus);
        const me = src;
        src.onended = () => { if (this.node === me) { this.playing = false; this.node = null; this.offset = 0; live.delete(this); } };
        this.node = src; this.gain = gain; this.playing = true; live.add(this);
        this.startedAt = ctx.currentTime - offset / rate;
        src.start(0, offset % buf.duration);
      }
      play() { if (this.playing) return; if (ctx && ctx.state === "suspended") ctx.resume(); this._start(this.offset); }
      stop() { this._kill(); this.offset = 0; }
      pause() { if (!this.playing) return; this.offset = (ctx.currentTime - this.startedAt) * rate; this._kill(); }
      _kill() { live.delete(this); if (this.node) { const n = this.node; this.node = null; n.onended = null; try { n.stop(); } catch { /* ignore */ } } this.playing = false; }
      isPlaying() { return this.playing; }
      setVolume(v) { this.vol = v; if (this.gain) this.gain.gain.value = v; }
      setLooping(l) { this.loop = !!l; if (this.node) this.node.loop = this.loop; }
    }
    return { ctx, ready, makeSound: (name, loop) => new Snd(name, loop), unlock() { if (ctx && ctx.state === "suspended") ctx.resume(); },
      setRate(r) {
        if (r === rate) return;
        for (const s of live) { const at = (ctx.currentTime - s.startedAt) * rate; s.startedAt = ctx.currentTime - at / r; s.node.playbackRate.value = r; }
        rate = r;
      },
      // (darkstar's music: plays into the master gain, so the page's volume and mute apply; and the game's own samples)
      master: () => master, buffer: (name) => buffers[name] || null,
      setMaster(v) {
        if (!master) return;
        if (placed) master.gain.setTargetAtTime(v, ctx.currentTime, 0.05); // (smoothly, as you walk)
        else master.gain.value = v;
      },
      /** a screen in Pluto's world: how far to the left / right it is (-1..1), and the highest pitch that gets to you (Hz) */
      setPlace(pan, cut, echo) {
        if (!ctx || !ctx.createStereoPanner) return;
        if (!placed) {
          const lp = ctx.createBiquadFilter(), p = ctx.createStereoPanner();
          lp.type = "lowpass"; lp.Q.value = 0.3; lp.connect(p); p.connect(ctx.destination);
          placed = { lp, p };
          if (!ruinOn) { master.disconnect(); master.connect(lp); }
        }
        placed.p.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), ctx.currentTime, 0.06);
        placed.lp.frequency.setTargetAtTime(Math.min(cut, ctx.sampleRate / 2 - 100), ctx.currentTime, 0.08);
        if (echo) setEcho(echo);
      },
      /** the game played across Pluto's sky (the author, 2026-12-24: "it sounds like you're playing on the panel instead of playing in the ENTIRE UNIVERSE"): its sounds
       *  from the whole sky at once: spread wide, the highs softened, more weight below, late repeats rolling in from either side and a six-second tail.
       *  The first sound still comes at once, so it can be played by ear. After setPlace */
      setSky(on) {
        if (!ctx || !placed) return;
        const now = ctx.currentTime;
        if (!placed.sky) {
          if (!on) return;
          const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
          const filt = (type, fr, to, db) => { const q = ctx.createBiquadFilter(); q.type = type; q.frequency.value = fr; q.Q.value = 0.5; if (db) q.gain.value = db; q.connect(to); return q; };
          const pan = (v, to) => { const p = ctx.createStereoPanner(); p.pan.value = v; p.connect(to); return p; };
          const late = (t, to) => { const d = ctx.createDelay(2); d.delayTime.value = t; d.connect(to); return d; };
          const out = G(0, ctx.destination), body = filt("lowshelf", 170, filt("lowpass", 3400, out), 7), feed = G(1, body);
          const wide = G(0.5, late(0.013, pan(-0.95, body))); wide.connect(late(0.029, pan(0.95, body)));          // (two of it, a hair apart: no one place it comes from)
          for (const [t, p, v, cut] of [[0.34, -0.8, 0.34, 1700], [0.57, 0.8, 0.26, 1250], [0.93, -0.35, 0.17, 900], [1.41, 0.5, 0.11, 700]]) feed.connect(late(t, filt("lowpass", cut, G(v, pan(p, out)))));
          const sr = ctx.sampleRate, n = Math.floor(sr * 6), ir = ctx.createBuffer(2, n, sr);
          for (let c = 0; c < 2; c++) {
            const d = ir.getChannelData(c); let y = 0, sum = 0;
            for (let i = 0; i < n; i++) { const t = i / sr; y += ((Math.random() * 2 - 1) - y) * (0.05 + 0.3 * Math.exp(-t * 1.3)); d[i] = y * Math.min(1, t / 0.12) * Math.exp(-t * 1.05) * Math.min(1, (6 - t) / 0.5); sum += d[i] * d[i]; }
            for (let i = 0; i < n; i++) d[i] /= Math.sqrt(sum);
          }
          const conv = ctx.createConvolver(); conv.normalize = false; conv.buffer = ir; conv.connect(G(0.5, out));
          const send = late(0.05, filt("highpass", 120, conv)), dry = G(1, ctx.destination);
          placed.p.disconnect(); placed.p.connect(dry); feed.gain.value = 0.5;
          placed.sky = { out, dry, ins: [feed, wide, send], on: false };
        }
        const S = placed.sky; if (!!on === S.on) return;
        S.on = !!on; if (on) for (const i of S.ins) master.connect(i); // (connected twice is connected once)
        S.out.gain.setTargetAtTime(on ? 0.72 : 0, now, 0.25); S.dry.gain.setTargetAtTime(on ? 1.1 : 1, now, 0.25); // (nearly all of it straight to you as well: at 0.3 it was still only far off; "both far away and close ... filling up the whole universe": the author)
        clearTimeout(S.cut); if (!on) S.cut = setTimeout(() => { for (const i of S.ins) master.disconnect(i); }, 3000); // (nothing left running behind the panel)
      },
      /** a scene's sound (cyber): amb, the scene whose surroundings play (or null); far, the scene the game's sounds come from */
      setScene(amb, far) {
        amb = amb && BUILD[amb] ? amb : null; far = far && BUILD[far] ? far : null;
        if (!ctx || (amb === sc.amb && far === sc.far)) return;
        if (far !== sc.far) { sc.far = far; gameBus.disconnect(); gameBus.connect(far ? scene(far).inp : master); }
        for (const n of [amb, far]) if (n) { const C = scene(n); clearTimeout(C.cut); if (!C.live) { C.live = true; C.out.connect(master); } }
        for (const n in SCN) { const C = SCN[n]; if (n !== amb && n !== far && C.live) { clearTimeout(C.cut); C.cut = setTimeout(() => { C.live = false; C.out.disconnect(); }, 4000); } } // (after its fade and echoes)
        if (amb !== sc.amb) {
          const t = ctx.currentTime, fade = (n, v) => { const gn = SCN[n].amb.gain; gn.cancelScheduledValues(t); gn.setValueAtTime(gn.value, t); gn.linearRampToValueAtTime(v, t + 1.2); };
          if (sc.amb) fade(sc.amb, 0);
          sc.amb = amb; sc.timers.forEach(clearTimeout); sc.timers = [];
          if (amb) { fade(amb, 1); for (const [fn, a, b] of scene(amb).events) schedule(amb, fn, a, b); }
        }
      },
      thunder, skycar, firework, helicopter,
      /** the discarded look's dying speaker, on or off */
      setRuin(on) {
        on = !!on;
        if (!ctx || on === ruinOn) return;
        ruinOn = on;
        if (on && !ruin) ruin = buildRuin();
        master.disconnect();
        master.connect(on ? ruin.input : speakers());
        if (on) dropouts();
        else {
          clearTimeout(dropTimer); const t = ctx.currentTime;
          for (const [n, v] of [["wire", 1], ["dry", 1], ["capIn", 0], ["fb", 0], ["loopOut", 0]]) { ruin[n].gain.cancelScheduledValues(t); ruin[n].gain.value = v; }
        }
      } };
  }
  root.BoozeAudio = { createAudio };
})(typeof self !== "undefined" ? self : this);
