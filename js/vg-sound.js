// Village world sounds, all made on the fly with Web Audio (no sound files to license).
// Each sound has a place in the world: it gets louder as Mary walks closer and pans left or right.
//   VGSound.play("cluck", x, z)       a one-shot at a spot (chickens, sheep, goats, hammer, chirps...)
//   VGSound.update(dt, api)           call every frame: moves the listener, runs loops and timed emitters
//   VGSound.stop()                    silence the loops (leaving the village)
const VGSound = (() => {
  let ac = null, bus = null, noise = null, on = false;
  const L = { x: 0, z: 0, map: "out" };
  const loops = [];                     // continuous beds: { kind, x, z, r, base, g, pan, nodes }
  const emitters = [];                  // timed one-shots: { kind, x, z, r, every: [a, b], t, when }
  const rnd = Math.random;

  function ready() {
    if (ac) return true;
    if (!Sound.started || !Sound.started()) return false;
    ac = Sound.ctx(); bus = Sound.envBus && Sound.envBus();
    if (!ac || !bus) { ac = null; return false; }
    const len = ac.sampleRate * 2, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = rnd() * 2 - 1;
    noise = b;
    return true;
  }
  // distance falloff and stereo position for a source
  function spatial(x, z, r) {
    if (r >= 500) return { g: 1, pan: 0 };            // everywhere (the breeze)
    const d = Math.hypot(x - L.x, (z - L.z) * 1.1);
    const k = Math.max(0, 1 - d / r);
    return { g: k * k * (3 - 2 * k), pan: Math.max(-0.85, Math.min(0.85, (x - L.x) / 9)) };
  }
  function out(g, pan) {
    const gn = ac.createGain(); gn.gain.value = g;
    const p = ac.createStereoPanner ? ac.createStereoPanner() : null;
    if (p) { p.pan.value = pan; gn.connect(p).connect(bus); } else gn.connect(bus);
    return gn;
  }
  function noiseSrc(t, dur) { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.start(t, rnd() * 1.5); if (dur) s.stop(t + dur); return s; }
  function env(param, t, peak, a, d, hold = 0) { param.setValueAtTime(0.0001, t); param.linearRampToValueAtTime(peak, t + a); param.setValueAtTime(peak, t + a + hold); param.exponentialRampToValueAtTime(0.0001, t + a + hold + d); }
  function bp(f, q) { const n = ac.createBiquadFilter(); n.type = "bandpass"; n.frequency.value = f; n.Q.value = q; return n; }

  // ---- one-shot voices: each takes (t, dest, v) where v is 0..1 variety
  // A villager's voice: a soft, closed-mouth "hm", "mm-hm", "hmm?" (no words), pitch set per person.
  // A rounded triangle tone with a gentle pitch curve, a nasal bump near 300 Hz and a low-pass, very quiet.
  function hum(t, dest, o = {}) {
    const base = (o.pitch || 150) * (0.96 + rnd() * 0.08), n = o.n || 1 + ((rnd() * 2.4) | 0);
    const ask = o.ask != null ? o.ask : rnd() < 0.35;          // a rising end, like a question
    let tt = t;
    for (let i = 0; i < n; i++) {
      const last = i === n - 1, dur = o.short ? 0.05 + rnd() * 0.03 : (last ? 0.2 : 0.11) + rnd() * 0.12;
      const f0 = base * (i === 0 ? 1 : 0.97 + rnd() * 0.08), f1 = last ? f0 * (ask ? 1.16 : 0.84) : f0 * (0.97 + rnd() * 0.05);
      const osc = ac.createOscillator(); osc.type = "triangle";
      osc.frequency.setValueAtTime(f0, tt); osc.frequency.exponentialRampToValueAtTime(f1, tt + dur);
      const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 5 + rnd() * 2; vg.gain.value = f0 * 0.012; vib.connect(vg).connect(osc.frequency);
      const nas = ac.createBiquadFilter(); nas.type = "peaking"; nas.frequency.value = 260 + rnd() * 80; nas.Q.value = 1.2; nas.gain.value = 7;
      const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 850 + rnd() * 250; lp.Q.value = 0.5;
      const g = ac.createGain(), pk = (o.level || 0.07) * (0.8 + rnd() * 0.3);
      g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(pk, tt + 0.035); g.gain.setValueAtTime(pk * 0.85, tt + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, tt + dur + 0.05);
      osc.connect(nas).connect(lp).connect(g).connect(dest);
      osc.start(tt); vib.start(tt); osc.stop(tt + dur + 0.08); vib.stop(tt + dur + 0.08);
      tt += dur + 0.03 + rnd() * 0.05;
    }
  }
  const V = {
    hum,
    cluck(t, dest) {                      // a hen: 1-4 quick throaty blips, sometimes a rising "ba-gawk"
      const n = 1 + ((rnd() * 4) | 0), long = rnd() < 0.18;
      for (let i = 0; i < n + (long ? 1 : 0); i++) {
        const at = t + i * (0.11 + rnd() * 0.05), o = ac.createOscillator(), g = ac.createGain(), f = bp(1100 + rnd() * 400, 3);
        const last = long && i === n;
        o.type = "square"; const f0 = 520 + rnd() * 160;
        o.frequency.setValueAtTime(last ? f0 * 0.9 : f0 * 1.15, at); o.frequency.exponentialRampToValueAtTime(last ? f0 * 1.5 : f0 * 0.75, at + (last ? 0.22 : 0.06));
        env(g.gain, at, 0.22, 0.006, last ? 0.2 : 0.05, last ? 0.05 : 0);
        o.connect(f).connect(g).connect(dest); o.start(at); o.stop(at + 0.4);
      }
    },
    baa(t, dest, high) {                  // sheep (or goat when high): a buzzy vowel with a wobbling bleat
      const dur = high ? 0.55 + rnd() * 0.3 : 0.75 + rnd() * 0.4, f0 = high ? 340 + rnd() * 80 : 200 + rnd() * 50;
      const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(f0 * 1.08, t); o.frequency.linearRampToValueAtTime(f0 * 0.9, t + dur);
      const lfo = ac.createOscillator(), ld = ac.createGain(); lfo.frequency.value = high ? 9 + rnd() * 2 : 6 + rnd(); ld.gain.value = f0 * 0.05; lfo.connect(ld).connect(o.frequency);
      const trem = ac.createGain(), tl = ac.createGain(); tl.gain.value = high ? 0.45 : 0.25; trem.gain.value = 0.7; lfo.connect(tl).connect(trem.gain);
      const f1 = bp(high ? 900 : 700, 4), f2 = bp(high ? 1700 : 1150, 6), mix = ac.createGain(), g = ac.createGain();
      o.connect(trem); trem.connect(f1).connect(mix); trem.connect(f2).connect(mix);
      env(g.gain, t, 0.5, 0.06, 0.25, dur - 0.2); mix.connect(g).connect(dest);
      o.start(t); lfo.start(t); o.stop(t + dur + 0.4); lfo.stop(t + dur + 0.4);
    },
    hammer(t, dest) {                     // a carpenter's mallet on wood: 2-5 knocks, then a rest
      const n = 2 + ((rnd() * 4) | 0), gap = 0.42 + rnd() * 0.12;
      for (let i = 0; i < n; i++) {
        const at = t + i * gap, s = noiseSrc(at, 0.12), f = bp(1800 + rnd() * 500, 2.5), g = ac.createGain();
        env(g.gain, at, 0.8, 0.002, 0.07); s.connect(f).connect(g).connect(dest);
        const o = ac.createOscillator(), og = ac.createGain(); o.type = "sine"; o.frequency.setValueAtTime(190, at); o.frequency.exponentialRampToValueAtTime(110, at + 0.1);
        env(og.gain, at, 0.6, 0.002, 0.12); o.connect(og).connect(dest); o.start(at); o.stop(at + 0.2);
      }
    },
    saw(t, dest) {                        // a hand saw: rasping strokes back and forth
      const n = 4 + ((rnd() * 4) | 0), stroke = 0.32 + rnd() * 0.06;
      for (let i = 0; i < n; i++) {
        const at = t + i * stroke, s = noiseSrc(at, stroke), f = bp(i % 2 ? 2600 : 3200, 1.6), g = ac.createGain();
        g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(0.32, at + stroke * 0.5); g.gain.linearRampToValueAtTime(0.0001, at + stroke * 0.95);
        s.connect(f).connect(g).connect(dest);
      }
    },
    chirp(t, dest) {                      // sparrows: a few quick bright tweets
      const n = 2 + ((rnd() * 4) | 0);
      for (let i = 0; i < n; i++) {
        const at = t + i * (0.08 + rnd() * 0.1), o = ac.createOscillator(), g = ac.createGain(), f0 = 3200 + rnd() * 1600;
        o.type = "sine"; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f0 * (rnd() < 0.5 ? 1.35 : 0.7), at + 0.05);
        env(g.gain, at, 0.12, 0.004, 0.05); o.connect(g).connect(dest); o.start(at); o.stop(at + 0.1);
      }
    },
    drip(t, dest) {                       // water at the well: a plop, sometimes a bucket splash
      const o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.setValueAtTime(380, t); o.frequency.exponentialRampToValueAtTime(1300, t + 0.07);
      env(g.gain, t, 0.3, 0.003, 0.08); o.connect(g).connect(dest); o.start(t); o.stop(t + 0.15);
      if (rnd() < 0.3) { const s = noiseSrc(t + 0.3, 0.6), f = bp(900, 0.8), sg = ac.createGain(); env(sg.gain, t + 0.3, 0.25, 0.02, 0.45); s.connect(f).connect(sg).connect(dest); }
    },
    rustle(t, dest) {                     // leaves stirring in a gust
      const dur = 1.2 + rnd() * 1.4, s = noiseSrc(t, dur + 0.2), f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = "highpass"; f.frequency.value = 2200 + rnd() * 800;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + dur * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + dur);
      s.connect(f).connect(g).connect(dest);
    },
    crackle(t, dest) {                    // oven fire: a scatter of tiny pops
      for (let i = 0; i < 5 + ((rnd() * 6) | 0); i++) {
        const at = t + rnd() * 1.2, s = noiseSrc(at, 0.02), f = bp(2500 + rnd() * 3000, 4), g = ac.createGain();
        env(g.gain, at, 0.2 + rnd() * 0.25, 0.001, 0.015); s.connect(f).connect(g).connect(dest);
      }
    },
    grind(t, dest) {                      // a stone turning on stone (hand mill or press): a slow gritty sweep
      const dur = 1.6 + rnd() * 0.6, s = noiseSrc(t, dur + 0.2), lo = ac.createBiquadFilter(), gr = bp(1300, 1.2), g = ac.createGain(), g2 = ac.createGain();
      lo.type = "lowpass"; lo.frequency.value = 260;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + dur * 0.5); g.gain.linearRampToValueAtTime(0.0001, t + dur);
      g2.gain.setValueAtTime(0.0001, t); g2.gain.linearRampToValueAtTime(0.12, t + dur * 0.5); g2.gain.linearRampToValueAtTime(0.0001, t + dur);
      s.connect(lo).connect(g).connect(dest); s.connect(gr).connect(g2).connect(dest);
    },
  };

  V.rooster = (t, dest) => {               // a cockerel's crow: short, short, then a long rising-and-falling call
    const parts = [[0.12, 520, 700], [0.14, 600, 760], [0.55, 700, 520]]; let at = t;
    for (const [d, f0, f1] of parts) {
      const o = ac.createOscillator(), g = ac.createGain(), f = bp(1400, 2.2), f2 = bp(2600, 4); o.type = "sawtooth";
      o.frequency.setValueAtTime(f0, at); o.frequency.linearRampToValueAtTime(f1 * 1.1, at + d * 0.35); o.frequency.exponentialRampToValueAtTime(f1, at + d);
      const mix = ac.createGain(); o.connect(f).connect(mix); o.connect(f2).connect(mix);
      env(g.gain, at, 0.18, 0.02, 0.08, d - 0.08); mix.connect(g).connect(dest); o.start(at); o.stop(at + d + 0.2); at += d + 0.06;
    }
  };
  V.cricket = (t, dest) => {               // a cricket: two or three quick trills
    const n = 2 + ((rnd() * 2) | 0), f0 = 4200 + rnd() * 600;
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
      const at = t + i * 0.32 + k * 0.035, o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = f0;
      env(g.gain, at, 0.05, 0.003, 0.02); o.connect(g).connect(dest); o.start(at); o.stop(at + 0.05);
    }
  };
  // ---- loop beds: built once, their gain follows the listener
  const BEDS = {
    murmur(dest) {                        // people chatting nearby: soft hums from a few voices, over a faint hush of talk
      const s = noiseSrc(ac.currentTime), f = bp(420, 0.9), lp = ac.createBiquadFilter(), g = ac.createGain();
      lp.type = "lowpass"; lp.frequency.value = 800; g.gain.value = 0;
      s.connect(f).connect(lp).connect(g).connect(dest);
      const voices = [110, 125, 190, 215, 240].map((p) => ({ p: p * (0.95 + rnd() * 0.1), next: rnd() * 3 }));
      return { tick(now) {
        g.gain.setTargetAtTime(0.012 + 0.008 * Math.sin(now * 0.37) * Math.sin(now * 0.13 + 2), now, 0.6);
        for (const v of voices) {
          if (now < v.next) continue;
          hum(now + 0.02, dest, { pitch: v.p, level: 0.035 + rnd() * 0.02 });
          v.next = now + 1.6 + rnd() * 4.5;                // unhurried, so it never sounds like a machine
        }
      } };
    },
    breeze(dest) {                        // soft wind, rising and falling
      const s = noiseSrc(ac.currentTime), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = "lowpass"; f.frequency.value = 500; g.gain.value = 0.12;
      s.connect(f).connect(g).connect(dest);
      return { tick(now) { const k = 0.5 + 0.5 * Math.sin(now * 0.21) * Math.sin(now * 0.077 + 1); f.frequency.setTargetAtTime(320 + k * 520, now, 0.5); g.gain.setTargetAtTime(0.05 + k * 0.1, now, 0.5); } };
    },
    fire(dest) {                          // the low roar inside a clay oven
      const s = noiseSrc(ac.currentTime), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = "lowpass"; f.frequency.value = 180; g.gain.value = 0.25;
      s.connect(f).connect(g).connect(dest); return { tick() {} };
    },
  };

  // with the sound asleep (a call, the lock screen) its clock stands still: anything started then would all play at once on waking
  const awake = () => on && ready() && ac.state === "running";
  function play(kind, x, z, r = 14, base = 1, extra) {
    if (!awake() || !V[kind]) return;
    const sp = spatial(x, z, r); if (sp.g < 0.02) return;
    V[kind](ac.currentTime + 0.02, out(sp.g * base, sp.pan), extra);
  }
  function addLoop(kind, x, z, r, base = 1, when) { loops.push({ kind, x, z, r, base, when, built: null }); }
  function addEmitter(kind, x, z, r, every, base = 1, when) { emitters.push({ kind, x, z, r, every, base, when, t: every[0] * rnd() }); }
  function clear() { stop(); loops.length = 0; emitters.length = 0; }
  function stop() {
    on = false;
    for (const l of loops) if (l.built) { try { l.out.gain.setTargetAtTime(0, ac.currentTime, 0.3); } catch (e) { /* closed */ } }
  }
  function start() { on = true; }
  let wait = 0;
  function update(dt, api) {
    if (!awake()) return;
    wait += dt; if (wait < 0.1) return; dt = wait; wait = 0;          // ten times a second is plenty: every change glides
    const p = api.player, outside = api.cur.id === "out";
    const at = api.cur.interior && api.cur.outside ? api.cur.outside : p;
    L.x = at.x; L.z = at.z;
    const now = ac.currentTime, muffle = outside ? 1 : 0.25;          // indoors the street is heard faintly
    for (const l of loops) {
      const sp = spatial(l.x, l.z, l.r), g = l.when && !l.when() ? 0 : sp.g * l.base * muffle;
      if (!l.built && g > 0.01) { l.out = out(0, sp.pan); l.built = BEDS[l.kind](l.out); }
      if (!l.built) continue;
      l.out.gain.setTargetAtTime(g, now, 0.25);
      if (g > 0.005 && l.built.tick) l.built.tick(now);
    }
    for (const e of emitters) {
      e.t -= dt; if (e.t > 0) continue;
      e.t = e.every[0] + rnd() * (e.every[1] - e.every[0]);
      if (e.when && !e.when()) continue;
      if (!outside && rnd() < 0.7) continue;
      play(e.kind, typeof e.x === "function" ? e.x() : e.x, typeof e.z === "function" ? e.z() : e.z, e.r, e.base * muffle);
    }
  }
  // a person says something: a hum from where they stand (o: { pitch, n, ask })
  // a child's giggle, "hee-hee-hee", from where the child is (hide and seek, js/vg-hide.js)
  function giggle(e, r = 16) { if (!awake()) return; const sp = spatial(e.x, e.z, r); if (sp.g < 0.03) return; hum(ac.currentTime + 0.02, out(sp.g, sp.pan), { pitch: pitchFor(e) * 1.35, n: 3 + ((rnd() * 2) | 0), short: true, ask: false, level: 0.075 }); }
  function say(e, o, near) { if (!awake()) return; const sp = near ? { g: 1, pan: 0 } : spatial(e.x, e.z, 14); if (sp.g < 0.03) return; hum(ac.currentTime + 0.02, out(sp.g, sp.pan), o); }
  // pitch from how someone looks: men low, women higher, children highest
  function pitchFor(e) {
    if (e.voiceP) return e.voiceP;
    const l = e.look || {}, kid = (e.scale || 0.8) < 0.7, man = !!l.beard;
    return (e.voiceP = (kid ? 290 : man ? 112 : 200) * (0.9 + rnd() * 0.2));
  }
  return { play, say, giggle, pitchFor, addLoop, addEmitter, update, start, stop, clear, get on() { return on; } };
})();
