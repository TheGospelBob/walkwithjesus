// The Flight to Egypt: every sound effect is made here with Web Audio; the one song, "Moonlit Caravan Dash", is loaded.
// Effects are tuned to the song (D sharp, F sharp, G sharp, C sharp), so a lamp never clashes with it. Wakes on the first tap or key.
const FlightSound = (() => {
  let ac = null, out, noise, roll, rollG, muted = false, run = 0, lastLamp = -9, hoof = 0;
  const SONG = { url: "data/audio/music/moonlit-caravan.mp3?v=1", from: .2, to: 61.102, level: .30 }; let songData = null, songBuf = null, songSrc = null, songG = null, songWant = false, songAt = 1, musicOn = true;
  try { musicOn = localStorage.getItem("wwj.flight.music") !== "0"; } catch (_) { /* storage off */ }
  const songVol = () => muted || !musicOn ? 0 : SONG.level * songAt * (typeof Settings !== "undefined" ? Settings.get("music") / 5 : 1), songEase = (s) => { if (songG) songG.gain.setTargetAtTime(songVol(), ac.currentTime, s || .25); };
  try { muted = localStorage.getItem("wwj.flight.muted") === "1"; } catch (_) { /* storage off */ }
  const vol = () => muted ? 0 : (typeof Settings !== "undefined" ? Settings.get("sfx") / 5 : 1) * .55;
  function wake() {
    if (ac) { if (ac.state === "suspended") ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = vol(); const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); songG = ac.createGain(); songG.gain.value = 0; songG.connect(ac.destination); decode();
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = .97 * b + .03 * w; d[i] = w * .35 + b * 3; }
    roll = ac.createBufferSource(); roll.buffer = noise; roll.loop = true; const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 210; rollG = ac.createGain(); rollG.gain.value = 0; roll.connect(f); f.connect(rollG); rollG.connect(out); roll.start();
  }
  // the song loops from bar to bar on a join blended into the file, so the beat never trips
  function load() { if (songData || typeof fetch === "undefined") return; songData = fetch(SONG.url).then((r) => { if (!r.ok) throw new Error("song " + r.status); return r.arrayBuffer(); }).catch(() => { songData = null; return null; }); }
  function decode() { load(); if (!songData) return; songData.then((d) => { if (!d || songBuf) return; ac.decodeAudioData(d, (b) => { songBuf = b; if (songWant) play(); }, () => { /* the run goes on without music */ }); }); }
  function play() { if (!ac || !songBuf) return; const old = songSrc; if (old) { try { old.stop(); } catch (_) { /* */ } } songSrc = ac.createBufferSource(); songSrc.buffer = songBuf; songSrc.loop = true; songSrc.loopStart = SONG.from; songSrc.loopEnd = SONG.to; songSrc.connect(songG); songG.gain.cancelScheduledValues(ac.currentTime); songG.gain.setValueAtTime(0, ac.currentTime); songEase(.12); songSrc.start(ac.currentTime + .02); }
  const env = (g, t, a, d, v) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  function tone(f, d, v, type, at, to) { if (!ac || muted) return; const t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, .008, d, v); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .1); }
  function hiss(f0, f1, d, v, q, at) { if (!ac || muted) return; const t = ac.currentTime + (at || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = "bandpass"; f.Q.value = q || 1; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, d * .25, d * .75, v); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + .1); }
  const bell = (f, v, at, d) => { tone(f, d || .7, v, "sine", at); tone(f * 2.76, (d || .7) * .4, v * .28, "sine", at); tone(f * 2, (d || .7) * .6, v * .2, "triangle", at); };
  // a soft wooden key: one warm low note, a very short knock on top, everything bright filtered away
  function key(f, v, at, d) { if (!ac || muted) return; const t = ac.currentTime + (at || 0), lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1500; lp.Q.value = .3; lp.connect(out); for (const [m, k, l] of [[1, 1, d || .26], [2, .10, .10], [3.93, .10, .035]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = f * m; env(g, t, .006, l, v * k); o.connect(g); g.connect(lp); o.start(t); o.stop(t + l + .1); } }
  const drop = (f, v, at) => { tone(f, .11, v, "sine", at, f * 1.55); };   // one drop of water: a small note that slides up
  const NOTES = [311.13, 415.3, 369.99, 415.3, 554.37, 415.3];                       // the lamps rock gently between a few low notes and never climb
  return {
    wake, get muted() { return muted; },
    mute(m) { muted = m; try { localStorage.setItem("wwj.flight.muted", m ? "1" : "0"); } catch (_) { /* */ } if (out) out.gain.setTargetAtTime(vol(), ac.currentTime, .03); songEase(.05); },
    refresh() { if (out) out.gain.setTargetAtTime(vol(), ac.currentTime, .03); songEase(.05); },
    load, get music() { return musicOn; }, setMusic(m) { musicOn = m; try { localStorage.setItem("wwj.flight.music", m ? "1" : "0"); } catch (_) { /* */ } songEase(.05); },
    song(on) { songWant = on; songAt = on ? 1 : 0; if (on) play(); else songEase(.35); },   // from the top at each start; fades away on the title
    songTo(k, s) { songAt = k; songEase(s); },
    hush(h) { if (!ac) return; songAt = h ? .35 : 1; songEase(.15); if (h) rollG.gain.setTargetAtTime(0, ac.currentTime, .03); },   // paused: the song steps back, the wheels stop
    sleep(z) { if (ac) z ? ac.suspend() : ac.resume(); }, get songState() { return { ready: !!songBuf, want: songWant, at: songAt, gain: songG ? songG.gain.value : 0, secs: songBuf ? songBuf.duration : 0 }; },
    ride(dt, speed, ground) { if (!ac) return; rollG.gain.setTargetAtTime(ground && speed > .5 ? .05 + speed * .0045 : 0, ac.currentTime, .05); if (!ground || speed < .5) return; hoof += dt * (1.6 + speed * .335); if (hoof >= 1) { hoof -= 1; const v = .10 + Math.random() * .04; tone(150 + Math.random() * 40, .07, v, "sine", 0, 70); hiss(900, 500, .04, v * .35, 2); tone(130 + Math.random() * 30, .06, v * .6, "sine", .055, 62); } },
    jump() { hiss(320, 1500, .30, .30, 1.1); tone(210, .20, .07, "sine", 0, 420); }, duck() { hiss(1700, 600, .22, .22, .8); hiss(2600, 1400, .12, .10, 1.5, .05); }, move() { hiss(700, 1100, .12, .10, 1); }, slam() { hiss(1300, 260, .16, .24, 1); },
    land(hard) { tone(hard ? 92 : 108, .18, hard ? .42 : .26, "sine", 0, 46); hiss(420, 160, .16, hard ? .3 : .18, .8); },
    lamp() { if (!ac) return; const t = ac.currentTime; if (t - lastLamp < .07) return; run = t - lastLamp < .9 ? run + 1 : 0; lastLamp = t; key(NOTES[run % NOTES.length], .13 * Math.max(.6, 1 - run * .08)); },
    water() { [[622, 0], [831, .09], [740, .17], [932, .26]].forEach(([f, a]) => drop(f, .09, a)); hiss(700, 1500, .32, .05, 1.2); key(415.3, .08, .12, .5); key(622.25, .06, .24, .6); },
    power() { [0, 5, 7, 12].forEach((n, i) => key(311.13 * Math.pow(2, n / 12), .11, i * .08, .8)); hiss(500, 1600, .5, .05, 1); }, shatter() { [12, 7, 10, 5, 0].forEach((n, i) => key(415.3 * Math.pow(2, n / 12), .10, i * .045, .35)); hiss(3200, 900, .35, .14, 1); tone(120, .18, .22, "sine", 0, 60); },
    // what it was made of: splitting wood and cloth, breaking clay, knocking stone, scattered embers
    crash(kind) {
      tone(kind === "boulder" ? 88 : 112, .24, .42, "sine", 0, 40); hiss(420, 170, .22, .26, .8);
      if (kind === "crates" || kind === "awning") [0, .035, .08, .14].forEach((a, i) => hiss(1100 - i * 160, 520, .055, .30 - i * .05, 2.2, a)); else if (kind === "jars") [[830, 0], [622, .04], [1108, .07], [740, .12]].forEach(([f, a]) => { key(f, .09, a, .08); hiss(2300, 1300, .05, .10, 1.8, a); }); else if (kind === "boulder") [0, .06, .13].forEach((a) => tone(190, .08, .20, "triangle", a, 80)); else hiss(1500, 500, .4, .16, .9, .02);
    },
    stumble() { tone(96, .26, .5, "sine", 0, 40); tone(180, .1, .16, "triangle", .02, 90); hiss(500, 200, .2, .3, .9); }, caught() { tone(110, .5, .4, "sine", 0, 42); [0, -3, -7].forEach((n, i) => tone(311.13 * Math.pow(2, n / 12), .9, .10, "triangle", .15 + i * .22)); },
    win() { [[0, 0], [.16, 4], [.32, 7], [.48, 12], [.8, 7], [.96, 12], [1.12, 16]].forEach(([t, n]) => bell(415.3 * Math.pow(2, n / 12), .16, t, 1.4)); [0, 4, 7, 12, 16].forEach((n) => { tone(207.65 * Math.pow(2, n / 12), 3.4, .07, "triangle", 1.35); bell(415.3 * Math.pow(2, n / 12), .10, 1.35, 3); }); }, tap() { tone(420, .06, .10, "triangle", 0, 300); },
  };
})();
