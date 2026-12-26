// Every sound in the chapter apart from the voice, made on the spot: no recordings. Steps know what they fall on,
// things far off to one side are heard there, and a short echo ties it all to the same shore. Also the haptics.
const Sound = (() => {
  const { random, min, max, abs, sin, exp, PI } = Math, rnd = (a, b) => a + (b - a) * random();
  function make(ac, out, where, amb = out) {   // amb: the breeze, the lake and the birds, which have a volume of their own
    let dest = out; const level = () => (dest === out ? 1 : dest.gain.value);
    const N = ac.sampleRate, buf = (len, f, ch = 1) => { const b = ac.createBuffer(ch, Math.floor(N * len), N); for (let c = 0; c < ch; c++) f(b.getChannelData(c), c); return b; };
    const white = buf(2, (d) => { for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1; });
    const verb = ac.createConvolver(), wet = ac.createGain(); verb.buffer = buf(1.5, (d) => { let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.55 + (random() * 2 - 1) * 0.45; d[i] = l * exp(-i / N * 4.6) * min(1, i / 300); } }, 2); wet.gain.value = 0.32; verb.connect(wet); wet.connect(out);
    // one voice: a gain with a shape, placed left to right by where it happens
    let live = 0; function voice(at, a, len, vol, x, echo) { const g = ac.createGain(), T = ac.currentTime + at; g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(vol, T + a); g.gain.exponentialRampToValueAtTime(0.0001, T + a + len); let o = g; if (x != null && ac.createStereoPanner) { const v = where(), d = (x - v.x) / (v.w / 2), q = ac.createStereoPanner(); q.pan.value = max(-0.75, min(0.75, d * 0.6)); g.connect(q); o = q; } o.connect(dest); if (echo) { const e = ac.createGain(); e.gain.value = echo * level(); o.connect(e); e.connect(verb); } live++; return [g, T, T + a + len + 0.03]; }
    const done = (n) => { n.onended = () => { live--; try { n.disconnect(); } catch (_) { /* gone */ } }; };
    function hiss(o) { if (live > 40) return; const [g, T, E] = voice(o.at || 0, o.a || 0.003, o.len, o.vol, o.x, o.echo), s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = white; s.loop = true; f.type = o.type || "bandpass"; f.frequency.setValueAtTime(o.f, T); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, E); f.Q.value = o.q || 0.8; s.connect(f); f.connect(g); s.start(T, random() * 1.5); s.stop(E); done(s); }
    function tone(o) { if (live > 40) return; const [g, T, E] = voice(o.at || 0, o.a || 0.004, o.len, o.vol, o.x, o.echo), s = ac.createOscillator(); s.type = o.type || "sine"; s.frequency.setValueAtTime(o.f, T); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, E); s.connect(g); s.start(T); s.stop(E); done(s); }
    // a plucked gut string, like a small lyre
    const strings = {}; function pluck(f, at = 0, vol = 0.2, x) { const k = Math.round(f), b = strings[k] || (strings[k] = buf(1.6, (d) => { const n = Math.round(N / f), r = []; let l = 0; for (let i = 0; i < n; i++) { l = l * 0.45 + (random() * 2 - 1) * 0.55; r[i] = l; } for (let i = 0, j = 0; i < d.length; i++) { const v = r[j], w = r[(j + 1) % n]; d[i] = v * min(1, i / 60) * min(1, (d.length - i) / 2000); r[j] = (v + w) * 0.4985; j = (j + 1) % n; } })); const [g, T, E] = voice(at, 0.002, 1.5, vol, x, 0.7), s = ac.createBufferSource(); s.buffer = b; s.connect(g); s.start(T); s.stop(E); done(s); }
    const WOODS = [196, 233, 175, 220], pick = (a) => a[Math.floor(random() * a.length)];
    const K = {
      step(x, v, on) { const k = v * rnd(0.75, 1.1); if (on === "wood") { const f = pick(WOODS) * rnd(0.96, 1.05); tone({ f, to: f * 0.72, len: 0.075, vol: 0.075 * k, type: "triangle", x, echo: 0.2 }); hiss({ f: 1100, len: 0.03, vol: 0.05 * k, q: 1.2, x }); } else if (on === "stone") { hiss({ f: rnd(1900, 2600), len: 0.032, vol: 0.075 * k, q: 1.1, x, echo: 0.25 }); tone({ f: 150, to: 95, len: 0.05, vol: 0.07 * k, x }); } else { hiss({ f: rnd(480, 700), len: 0.075, vol: 0.19 * k, q: 0.6, x, a: 0.012 }); hiss({ f: rnd(2600, 3600), len: 0.045, vol: 0.016 * k, q: 0.7, x, a: 0.01 }); } },
      land(x, v, on) { tone({ f: 118, to: 58, len: 0.13, vol: 0.17 * v, x }); K.step(x, 1.5 * v, on); },
      jump(x) { hiss({ f: 520, to: 1500, len: 0.13, vol: 0.10, q: 0.9, x, a: 0.03 }); },
      cloth(x, v) { hiss({ f: 420, to: 1700, len: 0.22, vol: 0.15 * v, q: 0.8, x, a: 0.05 }); },
      clasp(x, v) { hiss({ f: 1300, len: 0.035, vol: 0.14 * v, q: 0.9, x, echo: 0.2 }); tone({ f: 170, to: 110, len: 0.07, vol: 0.09 * v, x }); },
      knock(x, v) { const f = pick(WOODS); tone({ f, to: f * 0.8, len: 0.12, vol: 0.13 * v, type: "triangle", x, echo: 0.35 }); tone({ f: f * 2.4, len: 0.05, vol: 0.05 * v, type: "triangle", x }); hiss({ f: 900, len: 0.03, vol: 0.08 * v, x }); },
      wood(x, v) { K.knock(x, v); },
      thud(x, v) { tone({ f: 96, to: 44, len: 0.26, vol: 0.26 * v, x, echo: 0.3 }); hiss({ f: 340, len: 0.14, vol: 0.16 * v, q: 0.6, x }); K.knock(x, 0.6 * v); },
      ratchet(x, v) { hiss({ f: 1700, len: 0.022, vol: 0.07 * v, q: 2, x, echo: 0.2 }); tone({ f: 260, to: 210, len: 0.04, vol: 0.045 * v, type: "square", x }); if (random() < 0.4) K.creak(x, 0.4 * v); },
      // rope or timber under load: a quick run of tiny catches that slides in pitch
      creak(x, v) { const n = 9 + Math.floor(random() * 6), f = rnd(420, 640), up = random() < 0.5 ? 1 : -1; for (let i = 0; i < n; i++) hiss({ at: i * rnd(0.020, 0.030), f: f * (1 + up * i * 0.028), len: 0.018, vol: 0.40 * v * sin((i + 0.5) / n * PI), q: 7, x, echo: 0.2 }); },
      boing(x, v) { tone({ f: 130, to: 250, len: 0.24, vol: 0.15 * v, x }); hiss({ f: 300, to: 900, len: 0.16, vol: 0.10 * v, q: 0.7, x }); },
      drum(x, v) { tone({ f: 124, to: 74, len: 0.20, vol: 0.20 * v, x, echo: 0.25 }); hiss({ f: 700, len: 0.02, vol: 0.05 * v, x }); },
      heave(x, v) { hiss({ f: 380, to: 1000, len: 0.42, vol: 0.20 * v, q: 0.6, x, a: 0.08 }); K.creak(x, 0.8 * v); },
      good(x, v) { pluck(392, 0, 0.13 * v, x); pluck(587, 0.06, 0.11 * v, x); },
      splash(x, v) { hiss({ f: 1900, to: 420, len: 0.62, vol: 0.24 * v, q: 0.5, x, a: 0.012, echo: 0.35 }); hiss({ f: 5200, to: 2600, len: 0.30, vol: 0.05 * v, q: 0.5, x, a: 0.02 }); tone({ f: 170, to: 62, len: 0.20, vol: 0.16 * v, x }); for (let i = 0; i < 7; i++) { const f = rnd(380, 950); tone({ at: rnd(0.14, 0.85), f, to: f * rnd(1.3, 1.9), len: rnd(0.04, 0.09), vol: 0.030 * v, x }); } },
      lap(x, v) { hiss({ f: rnd(500, 800), to: rnd(260, 380), len: rnd(0.35, 0.6), vol: 0.075 * v, q: 0.7, x, a: 0.09 }); if (random() < 0.6) { const f = rnd(420, 760); tone({ at: rnd(0.1, 0.3), f, to: f * 1.5, len: 0.06, vol: 0.016 * v, x }); } },
      drip(x, v) { const f = rnd(700, 1200); tone({ f, to: f * 1.6, len: 0.05, vol: 0.03 * v, x, echo: 0.4 }); },
      snap(x, v) { hiss({ f: 1500, to: 500, len: 0.07, vol: 0.16 * v, q: 0.8, x }); K.creak(x, 1.2 * v); },
      flame(x) { hiss({ f: 700, to: 2400, len: 0.38, vol: 0.065, q: 0.6, x, a: 0.09, echo: 0.2 }); pluck(294, 0.05, 0.13, x); pluck(440, 0.17, 0.12, x); pluck(587, 0.30, 0.11, x); },
      weight(x, v, n) { pluck([587, 659, 784, 880, 988, 1175][n % 6], 0, 0.10, x); tone({ f: 2100, len: 0.03, vol: 0.020, x }); },
      find(x, v, last) { (last ? [294, 370, 440, 587, 740] : [294, 440, 587]).forEach((f, i) => pluck(f, i * 0.10, 0.19, x)); },
      gull(x, v) { const n = 2 + Math.floor(random() * 3), f = rnd(1250, 1550); for (let i = 0; i < n; i++) { const at = i * rnd(0.26, 0.34); tone({ at, f: f * 1.18, to: f * 0.72, len: 0.20, vol: 0.030 * v, type: "sawtooth", x, a: 0.03, echo: 1 }); } },
    };
    // the animals and birds along the shore, soft enough to miss
    Object.assign(K, {
      cluck(x, v) { const n = 2 + Math.floor(random() * 3), f = rnd(560, 680); for (let i = 0; i < n; i++) { const at = i * rnd(0.10, 0.15), q = i === n - 1 ? 1.35 : 1; tone({ at, f: f * q, to: f * 0.62 * q, len: 0.06, vol: 0.030 * v, type: "triangle", x }); hiss({ at, f: 1500, len: 0.03, vol: 0.022 * v, q: 3, x }); } },
      cheep(x, v) { const n = 1 + Math.floor(random() * 3), f = rnd(3000, 3700); for (let i = 0; i < n; i++) tone({ at: i * rnd(0.13, 0.22), f, to: f * 0.72, len: 0.05, vol: 0.013 * v, x, echo: 0.4 }); },
      wings(x, v) { for (let i = 0; i < 9; i++) hiss({ at: i * 0.055, f: 900 + 60 * i, len: 0.035, vol: 0.055 * v * (1 - i / 11), q: 0.8, x }); K.cheep(x, 1.4 * v); },
      baa(x, v) { const f = 235 * v * rnd(0.94, 1.06), n = 10; for (let i = 0; i < n; i++) { const k = sin((i + 0.7) / (n + 0.4) * PI); tone({ at: i * 0.062, f: f * (1.03 - i * 0.012), to: f * (0.97 - i * 0.012), len: 0.07, vol: 0.013 * k, type: "sawtooth", x, a: 0.012, echo: 0.6 }); hiss({ at: i * 0.062, f: 950, len: 0.05, vol: 0.008 * k, q: 3, x }); } },
      plop(x, v) { tone({ f: 260, to: 640, len: 0.07, vol: 0.045 * v, x, echo: 0.3 }); hiss({ f: 1500, to: 600, len: 0.22, vol: 0.05 * v, q: 0.6, x, a: 0.01 }); },
    });
    // thunder a long way off: a low roll with no crack in it
    K.thunder = (x, v) => { for (let i = 0; i < 5; i++) hiss({ at: i * rnd(0.28, 0.5), f: rnd(90, 150), to: 60, len: rnd(0.9, 1.5), vol: 0.20 * v * (1 - i * 0.15), q: 0.6, x, a: 0.25 }); };
    const nature = (n, x, v = 1) => { dest = amb; try { K[n](x, v); } finally { dest = out; } };
    // ---- what is always there: a breeze, the lake close by, gulls by day and crickets once the lamps are lit
    const loop = (b, f, type, q) => { const s = ac.createBufferSource(), g = ac.createGain(), k = ac.createBiquadFilter(); s.buffer = b; s.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; s.connect(k); k.connect(g); g.connect(amb); s.start(); return g; };
    const wind = loop(white, 420, "bandpass", 0.5), chirp = loop(buf(2.2, (d) => { for (const [t0, f, v] of [[0.05, 4300, 1], [0.62, 4300, 0.8], [1.30, 4650, 0.5], [1.72, 4300, 0.9]]) for (let k = 0; k < 4; k++) { const a = Math.floor((t0 + k * 0.045) * N), l = Math.floor(0.03 * N); for (let i = 0; i < l && a + i < d.length; i++) d[a + i] += v * sin(2 * PI * f * i / N) * sin(PI * i / l); } }), 4300, "bandpass", 1.2); rain = loop(white, 2300, "bandpass", 0.35), gale = loop(white, 300, "bandpass", 0.7); let lapT = 1, gullT = 5, t = 0;
    const storm = (k, g) => { rain.gain.setTargetAtTime(0.030 * k, ac.currentTime, 0.5); gale.gain.setTargetAtTime(k * (0.05 + 0.10 * g), ac.currentTime, 0.35); };
    function ambient(dt, eve, wet_, quiet) { t += dt; dest = amb; wind.gain.setTargetAtTime((0.020 + 0.012 * sin(t * 0.31) + 0.007 * sin(t * 0.83)) * (1 - 0.4 * eve), ac.currentTime, 0.6); chirp.gain.setTargetAtTime(quiet ? 0 : max(0, eve - 0.45) * 0.030, ac.currentTime, 1.2); lapT -= dt; if (lapT < 0) { lapT = rnd(1.1, 3.4) / (0.5 + wet_); const v = where(); K.lap(v.x + rnd(-6, 6), 0.35 + 0.75 * wet_); } gullT -= dt; if (gullT < 0) { gullT = rnd(9, 22); if (eve < 0.7 && !quiet) { const v = where(); K.gull(v.x + rnd(-9, 9), 1 - eve); } } dest = out; }
    return { play: (n, x, v = 1, o) => { if (K[n]) K[n](x, v, o); }, ambient, nature, storm, pluck, get live() { return live; } };
  }

  // ---- haptics. Controllers rumble; Android phones buzz. An iPhone gives web pages neither: all it has is the small tick
  // of a real switch under the finger, so the buttons in this chapter carry one (see #act, #vbox and #menuB in index.html).
  // Up to iOS 26.4 a switch flipped by the page ticked too, so that is tried as well; where it no longer works nothing happens.
  const FEEL = { tick: [45, 0.10, 0.40, 6], tap: [80, 0.25, 0.55, 10], drag: [60, 0.30, 0.15, 8], jump: [40, 0.05, 0.35, 0], land: [80, 0.35, 0.30, 14], grab: [95, 0.35, 0.65, 18], beat: [70, 0.45, 0.10, 0], pickup: [110, 0.40, 0.60, [14, 40, 14]], lamp: [200, 0.15, 0.55, [10, 60, 20]], big: [240, 0.75, 0.50, 34], splash: [320, 0.80, 0.45, [40, 40, 25]], snap: [120, 0.55, 0.15, 22] };
  let sw = null, last = 0; const count = {}; const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform || "") && navigator.maxTouchPoints > 1), allowed = () => { try { return JSON.parse(localStorage.getItem("wwj.settings") || "{}").rumble !== "off"; } catch (_) { return true; } };
  function buzz(name) { const f = FEEL[name]; if (!f || !allowed()) return; count[name] = (count[name] || 0) + 1; const now = performance.now(), xb = document.body.classList.contains("xb") && !document.body.classList.contains("touch");
    try { if (xb) { const g = [...navigator.getGamepads()].find((q) => q && q.connected && (q.vibrationActuator || (q.hapticActuators || [])[0])); if (!g) return; if (g.vibrationActuator) { const q = g.vibrationActuator.playEffect("dual-rumble", { startDelay: 0, duration: f[0], strongMagnitude: f[1], weakMagnitude: f[2] }); if (q && q.catch) q.catch(() => { }); } else g.hapticActuators[0].pulse(max(f[1], f[2]), f[0]); return; }
      if (!document.body.classList.contains("touch") || !f[3] || now - last < 70) return; last = now;
      if (navigator.vibrate) navigator.vibrate(f[3]); else if (iOS) { if (!sw) { sw = document.createElement("label"); sw.setAttribute("aria-hidden", "true"); sw.style.cssText = "position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0"; sw.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.append(sw); } sw.click(); } } catch (_) { /* not offered here */ } }
  return { make, buzz, count };
})();
