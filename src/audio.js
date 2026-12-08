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
    // web edition: the game's own sounds go through gameBus (the master after it), so the cyber background can send them far off
    const gameBus = ctx ? ctx.createGain() : null;
    if (gameBus) gameBus.connect(master);
    // web edition: the cyber background's sound (the author, 2026-12-05: "cyber city sounds / cyber police sirens / rain, and give
    // the game sounds some echo and distance that you might expect to hear coming out of a floating screen"). Built the first
    // time it's wanted. far: the game's sounds through a big outdoor space (thinner, quieter dry, a long reverb, a slapback echo
    // off the towers). ambience: rain (a hiss and a spatter of drops), the city's low rumble, a faint neon buzz, and now and then a
    // police siren drifting past (Doppler, panned, far off in the reverb) or a flying car whooshing by; thunder() after lightning.
    // All synthesized, into the master gain, so the page's volume and mute apply
    // (and grand, the same day: "canyon" effects: the game's sounds echoing off the canyon walls, wind and a hawk far off; see buildCanyon)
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
    // grand: the game's sounds thrown across the canyon, coming back off its walls in distinct echoes, each later one darker,
    // quieter and from the other side, a light open-air reverb behind; the canyon itself: wind gusting, a thin whistle over the
    // rocks, and now and then a hawk's cry far off, echoing
    function buildCanyon() {
      const C = buildBase(2.2, 0.22);
      const { node, chain } = C;
      C.inp = node("Gain", { gain: 1 });
      const hp = node("BiquadFilter", { type: "highpass", frequency: 160, Q: 0.7 }), lp = node("BiquadFilter", { type: "lowpass", frequency: 5200, Q: 0.6 }), dry = node("Gain", { gain: 0.62 });
      chain(C.inp, hp, lp, dry, C.out); lp.connect(C.pre);
      [[0.42, 0.34, 3200, -0.6], [0.88, 0.22, 2400, 0.65], [1.37, 0.14, 1800, -0.45], [1.93, 0.08, 1300, 0.5], [2.6, 0.045, 1000, -0.3]].forEach(([d, gn, f, pan]) => {
        const dl = node("Delay", { delayTime: d }), fl = node("BiquadFilter", { type: "lowpass", frequency: f }), g = node("Gain", { gain: gn });
        const pn = ctx.createStereoPanner ? ctx.createStereoPanner() : node("Gain", {}); if (pn.pan) pn.pan.value = pan;
        chain(lp, dl, fl, g, pn, C.out); g.connect(C.pre);
      });
      // the wind: noise, its level and colour drifting on slow unrelated waves (gusts)
      const white = noiseBuf(5), brown = noiseBuf(6, "brown"), loop = (buf, off) => { const n = ctx.createBufferSource(); n.buffer = buf; n.loop = true; n.start(0, off || 0); return n; };
      const lfo = (f, depth, param) => { const o = node("Oscillator", { type: "sine", frequency: f }), g = node("Gain", { gain: depth }); chain(o, g, param); o.start(); };
      const wl = node("BiquadFilter", { type: "lowpass", frequency: 500, Q: 0.5 }), wg = node("Gain", { gain: 0.25 });
      chain(loop(brown), wl, wg, C.amb); lfo(0.07, 0.12, wg.gain); lfo(0.031, 0.08, wg.gain); lfo(0.05, 250, wl.frequency);
      const ws = node("BiquadFilter", { type: "bandpass", frequency: 1300, Q: 6 }), wsg = node("Gain", { gain: 0.012 });
      chain(loop(white, 1), ws, wsg, C.amb); lfo(0.043, 0.01, wsg.gain); lfo(0.11, 300, ws.frequency); // (the whistle over the rocks)
      C.white = white; C.events = [[hawk, 12, 45]];
      return C;
    }
    function hawk() { // a red-tail's scream far off: a falling, rasping "keeee-arr", then the canyon throwing it back
      const C = SCN.grand, t = ctx.currentTime, dur = rnd(1.4, 2.2), f0 = rnd(2600, 3200), pan = rnd(-0.8, 0.8);
      const o = C.node("Oscillator", { type: "sawtooth", frequency: f0 }), rasp = C.node("Oscillator", { type: "square", frequency: rnd(70, 110) }), rg = C.node("Gain", { gain: f0 * 0.04 });
      C.chain(rasp, rg, o.frequency);
      o.frequency.setValueAtTime(f0 * 0.85, t); o.frequency.linearRampToValueAtTime(f0, t + 0.12); o.frequency.exponentialRampToValueAtTime(f0 * 0.55, t + dur);
      const bp = C.node("BiquadFilter", { type: "bandpass", frequency: f0 * 0.8, Q: 2.5 }), g = C.node("Gain", { gain: 0 }), p = ctx.createStereoPanner ? ctx.createStereoPanner() : C.node("Gain", {});
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03, t + 0.1); g.gain.linearRampToValueAtTime(0.022, t + dur * 0.6); g.gain.linearRampToValueAtTime(0, t + dur);
      if (p.pan) p.pan.value = pan;
      C.chain(o, bp, g, p, C.amb); g.connect(C.pre);
      for (const [d, k] of [[0.7, 0.35], [1.5, 0.15]]) { const dl = C.node("Delay", { delayTime: d }), dg = C.node("Gain", { gain: k }); C.chain(g, dl, dg, C.amb); } // (the canyon's answer)
      o.start(t); rasp.start(t); o.stop(t + dur + 0.1); rasp.stop(t + dur + 0.1);
    }
    // pluto (the author, 2026-12-06: "ultimate calm"): the game's sounds from far off, dark and soft, in a short, muffled reverb with one
    // faint echo (8 seconds of it first: the wakkas piled up into mush); the
    // universe in front of them, like a sleep video (the author), nothing manmade: the solar wind, and now and then a deep swell or the sky singing (long soft whistles falling, as probes hear lightning's and plasma's
    // radio waves). (A radio channel with static and a probe's beeps came first: "harsh"; a very low steady hum went too)
    function buildPluto() {
      const C = buildBase(1.8, 0.5), { node, chain } = C;
      const loop = (buf, off) => { const n = ctx.createBufferSource(); n.buffer = buf; n.loop = true; n.start(0, off || 0); return n; };
      const lfo = (f, depth, param) => { const o = node("Oscillator", { type: "sine", frequency: f }), g = node("Gain", { gain: depth }); chain(o, g, param); o.start(); };
      C.inp = node("Gain", { gain: 1 });
      const lp = chain(C.inp, node("BiquadFilter", { type: "highpass", frequency: 110, Q: 0.5 }), node("BiquadFilter", { type: "lowpass", frequency: 1500, Q: 0.4 }), node("BiquadFilter", { type: "lowpass", frequency: 2200, Q: 0.4 }));
      chain(lp, node("Gain", { gain: 0.19 }), C.out); chain(lp, node("BiquadFilter", { type: "lowpass", frequency: 900, Q: 0.4 }), node("Gain", { gain: 0.4 }), C.pre);
      chain(lp, node("Delay", { delayTime: 0.46 }), node("BiquadFilter", { type: "lowpass", frequency: 650, Q: 0.4 }), node("Gain", { gain: 0.07 }), C.out); // (one faint echo)
      // (the author falls asleep to it: a long loop, its end faded into its start, so there's no bump where it comes round)
      const raw = noiseBuf(24, "brown"), fade = 2 * ctx.sampleRate, len = raw.length - fade, brown = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const r = raw.getChannelData(ch), d = brown.getChannelData(ch); d.set(r.subarray(0, len)); for (let i = 0; i < fade; i++) { const k = i / fade; d[i] = r[i] * Math.sqrt(k) + r[len + i] * Math.sqrt(1 - k); } }
      const wl = node("BiquadFilter", { type: "lowpass", frequency: 480, Q: 0.4 }), wg = node("Gain", { gain: 0.21 });
      chain(loop(brown), node("BiquadFilter", { type: "highpass", frequency: 110, Q: 0.5 }), wl, wg, C.amb); lfo(0.053, 0.08, wg.gain); lfo(0.037, 220, wl.frequency); // (the solar wind)
      C.brown = brown; C.events = [[skysong, 25, 80], [swell, 30, 90]];
      return C;
    }
    function skysong() { // a few long whistles falling, slowly, mostly reverb
      const C = SCN.pluto; let t = ctx.currentTime + 0.05;
      for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n; i++) {
        const dur = rnd(5, 8), f0 = rnd(650, 1000), o = C.node("Oscillator", { type: "sine", frequency: f0 }), g = C.node("Gain", { gain: 0 }), p = ctx.createStereoPanner ? ctx.createStereoPanner() : C.node("Gain", {});
        o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(rnd(170, 260), t + dur);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.021, t + dur * 0.4); g.gain.linearRampToValueAtTime(0, t + dur);
        if (p.pan) p.pan.value = rnd(-0.8, 0.8);
        C.chain(o, g, p, C.node("Gain", { gain: 0.4 }), C.amb); C.chain(p, C.pre);
        o.start(t); o.stop(t + dur + 0.1); t += rnd(2.5, 5);
      }
    }
    function swell() { // something vast, far below hearing nearly: a deep breath of low noise rising and sinking over a quarter of a minute
      const C = SCN.pluto, t = ctx.currentTime, dur = rnd(12, 18), n = ctx.createBufferSource(); n.buffer = C.brown; n.loop = true;
      const f = C.node("BiquadFilter", { type: "lowpass", frequency: 70, Q: 1 }), g = C.node("Gain", { gain: 0 });
      f.frequency.setValueAtTime(70, t); f.frequency.linearRampToValueAtTime(190, t + dur / 2); f.frequency.linearRampToValueAtTime(70, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13, t + dur / 2); g.gain.linearRampToValueAtTime(0, t + dur);
      C.chain(n, f, g, C.amb); n.start(t, rnd(0, 20)); n.stop(t + dur + 0.1);
    }
    // what every scene has: node helpers (delays up to 3 s, for the canyon's echoes), its ambience bus and a reverb (seconds long, how wet)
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
    const BUILD = { cyber: () => (cy = buildCyber()), grand: buildCanyon, pluto: buildPluto };
    const rnd = (a, b) => a + Math.random() * (b - a);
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
      hp.connect(lp); lp.connect(honk); honk.connect(shaper); shaper.connect(wire); wire.connect(out); out.connect(ctx.destination);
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
    const ready = ctx ? Promise.all(Object.keys(buffersB64).map(async (name) => {
      try {
        const bin = Uint8Array.from(atob(buffersB64[name]), (c) => c.charCodeAt(0));
        buffers[name] = await ctx.decodeAudioData(bin.buffer);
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
      setMaster(v) { if (master) master.gain.value = v; },
      /** a scene's sound (cyber, grand): amb, the scene whose surroundings play (or null); far, the scene the game's sounds come from */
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
      thunder, skycar,
      /** the discarded look's dying speaker, on or off */
      setRuin(on) {
        on = !!on;
        if (!ctx || on === ruinOn) return;
        ruinOn = on;
        if (on && !ruin) ruin = buildRuin();
        master.disconnect();
        master.connect(on ? ruin.input : ctx.destination);
        if (on) dropouts();
        else {
          clearTimeout(dropTimer); const t = ctx.currentTime;
          for (const [n, v] of [["wire", 1], ["dry", 1], ["capIn", 0], ["fb", 0], ["loopOut", 0]]) { ruin[n].gain.cancelScheduledValues(t); ruin[n].gain.value = v; }
        }
      } };
  }
  root.BoozeAudio = { createAudio };
})(typeof self !== "undefined" ? self : this);
