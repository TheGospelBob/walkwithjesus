// Joseph's Dream: effects and the night and dream music are made here with Web Audio. The workshop and the morning use
// Bobby's "Morning in Nazareth", and Hope reads every verse (cut from her own reading of Matthew 1).
const JosephSound = (() => {
  let ac = null, sfx, song, talk, noise, cur = null, el = null, elG = null, padG = null, padOn = null, pads = 0, crick = 0, tale = null, book = null, held = false, nudge = 0, mood = "", windG, windF, last = 0;
  const S = (k) => { try { return Settings.get(k); } catch (_) { return k === "voiceLines" ? "on" : 5; } }, off = () => S("muted") === "on";
  const vS = () => off() ? 0 : S("sfx") / 5 * .6, vM = () => off() ? 0 : S("music") / 5;
  // "playback" lets an iPhone play this with its silent switch on (Safari 17 and later)
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (_) { /* not on this phone */ }
  function wake() {
    if (ac) { if (ac.state !== "running" && !held) ac.resume(); if (el && el.paused && !held) play(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A();
    const c = ac.createDynamicsCompressor(); c.connect(ac.destination); sfx = ac.createGain(); sfx.gain.value = vS(); sfx.connect(c); song = ac.createGain(); song.gain.value = vM(); song.connect(c); talk = ac.createGain(); talk.gain.value = off() ? 0 : 1; talk.connect(c);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = .97 * b + .03 * w; d[i] = w * .35 + b * 3; }
    const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; windF = ac.createBiquadFilter(); windF.type = "bandpass"; windF.frequency.value = 380; windF.Q.value = .8; windG = ac.createGain(); windG.gain.value = 0; s.connect(windF); windF.connect(windG); windG.connect(sfx); s.start();
    padG = ac.createGain(); padG.gain.value = 0; padG.connect(song);
    // The song file plays from the first tap to the last, turned down to nothing where a part has other music. An iPhone
    // on silent only lets the page be heard while a file like this is playing, so stopping it cut Hope off mid-verse.
    el = new Audio("data/audio/music/morning-in-nazareth.mp3?v=1"); el.loop = true; el.preload = "auto"; elG = ac.createGain(); elG.gain.value = 0; try { ac.createMediaElementSource(el).connect(elG); elG.connect(song); } catch (_) { /* plays on its own */ } play();
    if (mood) { const m = mood; mood = ""; music(m); }
  }
  function play() { const p = el.play(); if (p) p.catch(() => {}); }
  const env = (g, t, a, d, v) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  function tone(f, d, v, o) { if (!ac) return; o = o || {}; const t = ac.currentTime + (o.at || 0), x = ac.createOscillator(), g = ac.createGain(); x.type = o.type || "sine"; x.frequency.setValueAtTime(f, t); if (o.to) x.frequency.exponentialRampToValueAtTime(o.to, t + d); env(g, t, o.a || .008, d, v); x.connect(g); g.connect(o.out || sfx); x.start(t); x.stop(t + d + (o.a || 0) + .1); }
  function hiss(f0, f1, d, v, q, at) { if (!ac) return; const t = ac.currentTime + (at || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = "bandpass"; f.Q.value = q || 1; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, d * .25, d * .75, v); s.connect(f); f.connect(g); g.connect(sfx); s.start(t, Math.random()); s.stop(t + d + .1); }
  // a soft wooden key, low and warm, the sound Bobby liked for the lamps on the road to Egypt
  function key(f, v, at, d) { if (!ac) return; [[1, 1, d || .3], [2, .1, .12], [3.93, .08, .04]].forEach(([m, k, l]) => tone(f * m, l, v * k, { at })); }
  // music: a song file, or slow chords made here
  const CHORDS = { night: [[146.8, 220, 293.7, 349.2], [130.8, 196, 261.6, 329.6], [116.5, 174.6, 233.1, 293.7], [130.8, 196, 246.9, 329.6]], dream: [[174.6, 261.6, 349.2, 440, 523.3], [196, 293.7, 392, 493.9, 587.3], [164.8, 246.9, 329.6, 440, 493.9], [174.6, 261.6, 349.2, 440, 698.5]] };
  function chord(name, i, me) {
    if (!ac || padOn !== name || me !== pads) return; if (held || ac.state !== "running") { setTimeout(() => chord(name, i, me), 500); return; }   // while the sound is held its clock stands still, and chords would pile up
    const c = CHORDS[name][i % 4], L = name === "dream" ? 7 : 8;
    c.forEach((f, k) => { tone(f, L * .9, (name === "dream" ? .045 : .038) / (1 + k * .25), { a: 2.2, type: "triangle", out: padG }); tone(f * 1.004, L * .9, .018, { a: 2.6, out: padG }); });
    const scale = c.slice(1).map((f) => f * 2); for (let n = 0; n < (name === "dream" ? 7 : 3); n++) if (Math.random() < .8) tone(scale[Math.floor(Math.random() * scale.length)], 1.8, name === "dream" ? .032 : .022, { at: .6 + n * (L / (name === "dream" ? 7 : 3.4)) + Math.random() * .25, a: .02, out: padG });
    setTimeout(() => chord(name, i + 1, me), L * 1000 - 400);
  }
  function music(m) {
    if (m === mood) return; const file = (n) => n === "day" || n === "morning", was = file(mood); mood = m; if (!ac) return; const now = ac.currentTime;
    if (file(m)) { if (!was) try { el.currentTime = 0; } catch (_) { /* not loaded yet */ } if (el.paused) play(); } elG.gain.setTargetAtTime(file(m) ? (m === "day" ? .32 : .5) : 0, now, .6);
    padG.gain.setTargetAtTime(CHORDS[m] ? 1 : 0, now, CHORDS[m] ? .3 : .5); padOn = CHORDS[m] ? m : null; if (padOn) chord(padOn, 0, ++pads);
  }
  function refresh() { if (!ac) return; const t = ac.currentTime; sfx.gain.setTargetAtTime(vS(), t, .04); song.gain.setTargetAtTime(vM(), t, .06); talk.gain.setTargetAtTime(off() ? 0 : 1, t, .04); }
  window.addEventListener("wwj:setting", refresh);
  const bufs = {}, load = (n) => bufs[n] || (bufs[n] = fetch(`data/joseph/${n}.mp3?v=1`).then((r) => { if (!r.ok) throw new Error("verse " + r.status); return r.arrayBuffer(); }).then((d) => new Promise((ok, no) => ac.decodeAudioData(d, ok, no))).catch(() => { delete bufs[n]; return null; }));
  const duck = (k, t) => { if (song) song.gain.setTargetAtTime(vM() * k, ac.currentTime, t); }, still = () => { if (tale) { try { tale.g.gain.setTargetAtTime(0, ac.currentTime, .05); tale.s.stop(ac.currentTime + .3); } catch (_) { /* over */ } tale = null; } };
  function hush() { book = null; still(); duck(1, .5); }
  const mute = () => !ac || off() || S("voiceLines") === "off";
  // Hope reads a list of clips, one after another, while the game goes on. Each is { n: clip, len: seconds, ref, parts: [[from, words]] };
  // show(words, ref) keeps the screen with her voice, and with her voice off the words still come in their own time
  function recite(list, show) { hush(); if (ac) list.forEach((l) => load(l.n)); book = { list, i: -1, gap: .3, show }; }
  // reads one piece after another; the music steps back while Hope speaks
  function read(...names) { hush(); if (mute()) return; names.forEach(load); book = { list: names.map((n) => ({ n })), i: -1, gap: 0 }; }
  function begin() {
    const b = book, l = b.list[++b.i]; if (!l) { book = null; duck(1, .6); return; } b.t = 0; b.part = 0; b.len = l.len || 0; b.src = null; b.wait = !mute(); b.at = 0; b.stall = 0;
    if (b.wait) { const i = b.i; duck(.45, .2); load(l.n).then((d) => { if (book !== b || b.i !== i || !b.wait) return; b.wait = false; if (!d) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = d; s.connect(g); g.connect(talk); tale = { s, g }; b.src = s; b.len = d.duration; b.from = ac.currentTime + .03; s.start(b.from); }); }
  }
  // once a frame: keeps the reading in step with the sound itself, and brings the sound back if the phone took it away
  function follow(dt) {
    if (ac && !held && ac.state !== "running") { nudge -= dt; if (nudge <= 0) { nudge = .6; const p = ac.resume(); if (p && p.catch) p.catch(() => {}); if (el && el.paused) play(); } } else nudge = 0;
    const b = book; if (!b) return; if (b.gap > 0 || b.i < 0) { b.gap -= dt; if (b.gap <= 0) { b.gap = 0; begin(); } if (book !== b || b.gap > 0) return; }
    if (b.wait) { b.at += dt; if (b.at < 6) return; b.wait = false; }   // the clip never came: only the words
    if (b.src) { const t = Math.max(0, ac.currentTime - b.from); if (t > b.t) { b.t = t; b.stall = 0; } else if ((b.stall += dt) > 8) { still(); b.src = null; } } else b.t += dt;   // a sound that stays stuck doesn't hold up the words
    const l = b.list[b.i]; while (l.parts && b.part < l.parts.length && b.t >= l.parts[b.part][0]) { const q = l.parts[b.part++]; if (b.show) b.show(q[1], l.ref); }
    if (b.t >= b.len) { tale = null; b.gap = l.gap || .001; }
  }
  return {
    wake, music, read, recite, follow, hush, refresh, get reading() { return !!book; }, get at() { return book ? book.i : -1; }, get state() { return ac ? ac.state : "none"; }, get mood() { return mood; }, preload(...n) { if (ac) n.forEach(load); },
    // the reading goes on to clip i once the one being read is over
    ahead(i) { if (book && book.i < i - 1) book.i = i - 1; },
    sleep(z) { held = z; if (!ac) return; if (z) { ac.suspend(); el.pause(); } else { ac.resume(); play(); } },
    tap() { tone(420, .06, .12, { type: "triangle", to: 300 }); }, page() { hiss(900, 1700, .16, .1, .8); },
    shave(v, k) { if (!ac || ac.currentTime - last < .055) return; last = ac.currentTime; hiss(1500 + v * 900, 1100 + v * 700, .09, .09 + .05 * k, 1.6); },
    skip() { [0, .06, .12].forEach((a) => { tone(170, .05, .2, { type: "triangle", at: a, to: 90 }); hiss(2400, 1200, .04, .16, 2, a); }); }, back(v) { if (!ac || ac.currentTime - last < .1) return; last = ac.currentTime; hiss(500, 420, .09, .025 + v * .015, .9); },
    curl() { key(261.6, .13, 0, .4); key(392, .09, .09, .5); },
    knock(k) { tone(150 + k * 40, .1, .5, { to: 70 }); tone(520 + k * 120, .05, .14, { type: "triangle" }); hiss(1500, 600, .05, .22, 2); if (k > 1) key(392, .08, .05, .3); }, dull() { tone(110, .12, .3, { to: 60 }); hiss(700, 300, .08, .16, 1); },
    lamp(i) { const f = [220, 261.6, 293.7, 349.2, 440][i % 5]; key(f, .16, 0, .7); key(f * 1.5, .09, .12, .9); hiss(600, 1500, .3, .06, 1); }, out() { hiss(1600, 300, .4, .2, 1); tone(196, .5, .12, { to: 110 }); }, cover() { hiss(500, 300, .12, .06, 1); },
    wind(k) { if (windG) { windG.gain.setTargetAtTime(k * .55, ac.currentTime, .25); windF.frequency.setTargetAtTime(300 + k * 420, ac.currentTime, .3); } },
    step() { hiss(700 + Math.random() * 300, 300, .06, .035, 1.2); }, crickets(dt) { if (!ac) return; crick -= dt; if (crick < 0) { crick = .9 + Math.random() * 2.2; const f = 3900 + Math.random() * 500; for (let i = 0; i < 4; i++) tone(f, .03, .010, { at: i * .055 }); } },
    rasp(v) { hiss(1500, 900, .12, Math.min(.16, .05 + v * .03), 1.8); tone(150, .06, .05, { type: "triangle", to: 110 }); }, grate(v) { if (!ac || ac.currentTime - last < .07) return; last = ac.currentTime; hiss(1200 + v * 160, 850 + v * 120, .1, Math.min(.11, .03 + v * .025), 1.7); },
    squeak(i) { tone(300 + i * 22, .09, .035, { type: "triangle", to: 350 + i * 22, a: .02 }); hiss(700, 480, .13, .08, 1.5); },
    hop() { tone(262, .13, .1, { to: 392 }); hiss(700, 1500, .16, .035, 1); }, land() { tone(120, .12, .16, { to: 78 }); hiss(620, 260, .16, .07, .8); }, soft() { hiss(520 + Math.random() * 160, 260, .07, .028, 1); }, lifted() { key(261.6, .09, 0, .5); key(329.6, .08, .16, .5); key(392, .08, .32, .7); },
    // perfect landings in a row play an old tune of the church, "O come, O come, Emmanuel", one note each (white keys, like the chords)
    tune(i) { const N = [220, 261.6, 329.6, 329.6, 329.6, 293.7, 349.2, 329.6, 293.7, 261.6, 293.7, 329.6, 261.6, 220, 261.6, 293.7, 246.9, 220, 196, 220], f = N[i % N.length] * 2; key(f, .17, 0, .9); key(f / 2, .1, 0, .7); tone(f * 2, .9, .035, { at: .01 }); tone(f * 3, .5, .012, { at: .02 }); },
    spring() { tone(150, .28, .2, { to: 480 }); tone(300, .22, .06, { type: "triangle", to: 900, at: .02 }); }, ride() { hiss(400, 2200, .7, .12, .8); }, melt() { hiss(1400, 300, .5, .05, .8); },
    stair(i) { const f = [174.6, 196, 220, 261.6, 293.7, 349.2][i % 6]; [1, 1.5, 2].forEach((m, k) => { key(f * m, .13 - k * .03, k * .05, 1.1); }); tone(f, 1.6, .05, { a: .2, type: "triangle" }); },
    bead(i) { key([392, 440, 523.3, 587.3, 659.3, 784][Math.min(5, i)], .07, 0, .22); },
    stones() { for (let i = 0; i < 11; i++) { const at = i * .3 + Math.random() * .14; tone(66 + Math.random() * 34, .3, .13, { at, to: 46 }); hiss(420, 190, .3, .05, 1, at); } },
    glory() { [174.6, 261.6, 349.2, 440, 523.3, 698.5].forEach((f, i) => tone(f, 4, .05, { at: i * .12, a: .7, type: "triangle" })); hiss(500, 2600, 2, .05, .8); },
    star(i) { const f = [261.6, 293.7, 329.6, 392, 440, 523.3][i % 6]; key(f, .16, 0, .7); key(f * 2, .05, .04, .9); }, no() { key(196, .12, 0, .25); key(174.6, .1, .1, .3); },
    // a run of good moves climbs a low wooden scale and starts again, soft enough to hear all day
    climb(n) { const k = n % 10; key(174.6 * Math.pow(2, ([0, 2, 4, 7, 9][k % 5] + (k > 4 ? 12 : 0)) / 12), .07, 0, .2); },
    lost() { key(261.6, .07, 0, .2); key(220, .07, .1, .3); }, gold() { [[0, 0], [.09, 4], [.18, 7], [.3, 12]].forEach(([t, n]) => key(329.6 * Math.pow(2, n / 12), .13, t, .7)); },
    found() { [[0, 0], [.1, 7], [.2, 12], [.34, 16], [.46, 19]].forEach(([t, n]) => key(293.7 * Math.pow(2, n / 12), .11, t, .6)); }, breath(k) { hiss(700, 1300 + k * 200, .3, .1, .9); key([220, 261.6, 293.7, 349.2, 392][k % 5], .1, 0, .4); },
    baa() { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), d = ac.createGain(); o.type = "sawtooth"; o.frequency.setValueAtTime(330, t); o.frequency.linearRampToValueAtTime(270, t + .5); l.frequency.value = 9; d.gain.value = 26; l.connect(d); d.connect(o.frequency); f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 1.4; env(g, t, .05, .5, .16); o.connect(f); f.connect(g); g.connect(sfx); o.start(t); l.start(t); o.stop(t + .65); l.stop(t + .65); },
    // the name: a wide warm chord that opens slowly, with a low bell under it
    name() { [87.3, 130.8, 174.6, 261.6, 349.2, 440, 523.3, 698.5, 880].forEach((f, i) => { tone(f, 6, .06 / (1 + i * .08), { at: i * .07, a: .5, type: "triangle" }); tone(f * 1.003, 6, .02, { at: i * .07, a: .9 }); }); [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => key(f, .1, .5 + i * .13, 1.4)); hiss(400, 3200, 2.4, .07, .7); },
    joy() { [[0, 0], [.16, 4], [.32, 7], [.48, 12], [.8, 7], [.96, 12], [1.12, 16]].forEach(([t, n]) => key(261.6 * Math.pow(2, n / 12), .15, t, .9)); }, cheer() { for (let i = 0; i < 16; i++) hiss(1200 + Math.random() * 1400, 1000, .03, .10, 2.5, i * .11 + Math.random() * .06); },
  };
})();
