// All game sound is generated in code with the Web Audio API, so there are no
// audio files to license. Browsers only allow sound after the player clicks or
// presses a key, so Sound.unlock() is called on the first interaction.
//
//   Sound.unlock()            // start music and ambience
//   Sound.sfx("move")         // see SFX below for every name
//   Sound.setMusic(0..10)     // volume levels from the Options sliders
//   Sound.setSfx(0..10)
const Sound = (() => {
  let ac = null, musicBus, sfxBus, ambBus, reverb, trackBus, envBus;
  let envLevel = 7, trackK = 1;     // world sounds volume; the recorded song's share (softer in the village)
  let musicLevel = 5, sfxLevel = 5;
  const vol = (lvl) => Math.pow(lvl / 10, 2);   // gentler at the low end

  function makeReverb() {
    const len = ac.sampleRate * 3, buf = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
    }
    const c = ac.createConvolver(); c.buffer = buf; return c;
  }
  function noiseBuffer(sec) {
    const len = ac.sampleRate * sec, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; } // brown noise
    return buf;
  }

  // ---- Music: a slow, warm progression with a plucked melody over soft pads.
  const CHORDS = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]]; // D, Bm, G, A
  const SCALE = [62, 64, 66, 69, 71, 74, 76, 78];                                          // D major pentatonic+
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const BAR = 4.8;

  function pad(notes, t) {
    notes.forEach((m, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
      o.type = i === 0 ? "sine" : "triangle"; o.frequency.value = hz(m); o.detune.value = (i - 1.5) * 4;
      f.type = "lowpass"; f.frequency.value = 900;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.07 : 0.035, t + 1.6);
      g.gain.setValueAtTime(i === 0 ? 0.07 : 0.035, t + BAR - 1.2);
      g.gain.linearRampToValueAtTime(0, t + BAR + 0.6);
      o.connect(f).connect(g).connect(musicBus);
      o.start(t); o.stop(t + BAR + 0.7);
    });
  }
  function pluck(m, t, level = 0.09) {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
    o.type = "triangle"; o.frequency.value = hz(m);
    o2.type = "sine"; o2.frequency.value = hz(m + 12);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 1.8);
    o.connect(g); o2.connect(g); g.connect(musicBus);
    [o, o2].forEach((x) => { x.start(t); x.stop(t + 1.9); });
  }
  let bar = 0, nextBar = 0, step = 3;
  function scheduleMusic() {
    while (nextBar < ac.currentTime + 1) {
      const t = nextBar, chord = CHORDS[bar % CHORDS.length];
      pad(chord, t);
      // a wandering melody: 4 to 6 notes a bar, small steps, mostly on chord tones
      const notes = 4 + Math.floor(Math.random() * 3);
      for (let i = 0; i < notes; i++) {
        step = Math.max(0, Math.min(SCALE.length - 1, step + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]));
        const at = t + (i * BAR) / notes + (Math.random() * 0.06);
        if (Math.random() > 0.15) pluck(SCALE[step], at);
      }
      bar++; nextBar += BAR;
    }
  }

  // ---- Ambience: waves rolling in and out, and a gull now and then.
  function startWaves() {
    const src = ac.createBufferSource(); src.buffer = noiseBuffer(6); src.loop = true;
    const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 700;
    const g = ac.createGain(); g.gain.value = 0.25;
    const lfo = ac.createOscillator(), depth = ac.createGain();
    lfo.frequency.value = 0.12; depth.gain.value = 0.2;           // one wave every ~8 seconds
    lfo.connect(depth).connect(g.gain);
    const flfo = ac.createGain(); flfo.gain.value = 350; lfo.connect(flfo).connect(f.frequency);
    src.connect(f).connect(g).connect(ambBus);
    src.start(); lfo.start();
  }
  function gull() {
    const t = ac.currentTime + 0.05, cries = 2 + Math.floor(Math.random() * 3), pan = ac.createStereoPanner();
    pan.pan.value = Math.random() * 1.6 - 0.8; pan.connect(ambBus);
    for (let i = 0; i < cries; i++) {
      const s = t + i * 0.32, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
      o.type = "sawtooth"; f.type = "bandpass"; f.frequency.value = 2200; f.Q.value = 3;
      o.frequency.setValueAtTime(1500, s);
      o.frequency.linearRampToValueAtTime(2300, s + 0.06);
      o.frequency.exponentialRampToValueAtTime(1100, s + 0.26);
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(0.05, s + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0005, s + 0.28);
      o.connect(f).connect(g).connect(pan);
      o.start(s); o.stop(s + 0.3);
    }
    setTimeout(gull, 9000 + Math.random() * 14000);
  }

  // ---- Menu sounds
  function blip(freq, len, type, level, slideTo) {
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + len);
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    o.connect(g).connect(sfxBus); o.start(t); o.stop(t + len + 0.02);
  }
  // Title button clicks (Bobby's pick, 2026-12-19): "sd-squelchy" from Josh W. Comeau's Button Sounds (MIT, see data/audio/CREDITS.md),
  // real Steam Deck d-pad recordings. One file holds 6 presses and 6 releases: press N starts at N s (0.19 s long), its release at
  // N + 0.2 s (0.79 s). A random sample and a small pitch change every time, so repeated clicks never sound canned.
  const BTN_SPRITE = "data/audio/sfx/sd-squelchy.mp3?v=1", BTN_SAMPLES = 6;
  function btnSound(kind, level) {
    const url = BTN_SPRITE;
    if (!bufCache[url]) bufCache[url] = fetch(url).then((r) => r.arrayBuffer()).then((a) => new Promise((res, rej) => ac.decodeAudioData(a, res, rej)));
    bufCache[url].then((buf) => {
      const n = 1 + Math.floor(Math.random() * BTN_SAMPLES), down = kind === "down";
      const s = ac.createBufferSource(), g = ac.createGain();
      s.buffer = buf; s.playbackRate.value = 0.95 + Math.random() * 0.1; g.gain.value = level;
      s.connect(g).connect(sfxBus); s.start(0, down ? n : n + 0.2, down ? 0.19 : 0.79);
    }).catch(() => { delete bufCache[url]; });
  }
  const SFX = {
    btnDown: () => btnSound("down", 0.9),
    btnUp: () => btnSound("up", 0.9),
    btnHover: () => btnSound("down", 0.22),
    move: () => blip(880, 0.06, "square", 0.04),
    select: () => { blip(hz(74), 0.5, "triangle", 0.12); setTimeout(() => blip(hz(81), 0.7, "triangle", 0.1), 90); },
    back: () => blip(660, 0.12, "triangle", 0.08, 440),
    denied: () => blip(180, 0.15, "square", 0.04),
    talk: () => blip(520 + Math.random() * 80, 0.03, "square", 0.012),
    step: () => noiseHit(0.05, 900, 0.05),
    splash: () => { noiseHit(0.5, 1400, 0.22); setTimeout(() => noiseHit(0.3, 2400, 0.08), 120); },
    smash: () => { noiseHit(0.22, 3400, 0.2); setTimeout(() => noiseHit(0.12, 5200, 0.12), 40); setTimeout(() => noiseHit(0.1, 2600, 0.08), 110); blip(900, 0.06, "square", 0.03, 400); },
    thud: () => noiseHit(0.12, 320, 0.16),
    drip: () => noiseHit(0.12, 2000 + Math.random() * 900, 0.05),
    haul: () => { blip(140 + Math.random() * 30, 0.12, "sawtooth", 0.03, 90); noiseHit(0.08, 600, 0.06); },
    rip: () => { for (let i = 0; i < 6; i++) setTimeout(() => noiseHit(0.05, 3000, 0.12), i * 45); },
    flop: () => { for (let i = 0; i < 10; i++) setTimeout(() => noiseHit(0.06, 1800 + Math.random() * 1500, 0.08), i * 90 + Math.random() * 60); },
    call: () => { blip(hz(69), 0.25, "triangle", 0.08); setTimeout(() => blip(hz(74), 0.4, "triangle", 0.08), 180); },
    chime: () => [74, 78, 81, 86].forEach((m, i) => setTimeout(() => blip(hz(m), 0.9, "triangle", 0.08), i * 110)),
    catch: () => { noiseHit(0.2, 1600, 0.1); blip(hz(81), 0.35, "triangle", 0.1); setTimeout(() => blip(hz(86), 0.5, "triangle", 0.09), 90); },
    door: () => { blip(220, 0.35, "sawtooth", 0.02, 150); noiseHit(0.25, 500, 0.08); },
    heal: () => { [74, 78, 81, 86, 90].forEach((m, i) => setTimeout(() => blip(hz(m), 0.8, "sine", 0.07), i * 70)); noiseHit(0.6, 5000, 0.03); },
    rumble: () => { blip(70, 1.6, "sawtooth", 0.05, 40); noiseHit(1.4, 200, 0.12); },
    lamp: () => { noiseHit(0.18, 700, 0.1); setTimeout(() => blip(hz(81), 0.9, "triangle", 0.08), 80); },
    jump: () => blip(330, 0.16, "square", 0.03, 660),
    land: () => noiseHit(0.1, 380, 0.09),
    skid: () => noiseHit(0.22, 1500, 0.06),
    climb: () => { noiseHit(0.08, 700, 0.06); setTimeout(() => noiseHit(0.1, 420, 0.07), 160); },
    vault: () => { blip(300, 0.14, "triangle", 0.025, 520); noiseHit(0.1, 900, 0.05); },
    unlock: () => [62, 66, 69, 74, 78, 81, 86].forEach((m, i) => setTimeout(() => blip(hz(m), 1.2, "triangle", 0.07), i * 120)),
  };
  // A short burst of filtered noise: footsteps, splashes, rope and net sounds.
  function noiseHit(len, freq, level) {
    const t = ac.currentTime, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = whiteNoise(); f.type = "bandpass"; f.frequency.value = freq; f.Q.value = 0.8;
    g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    src.connect(f).connect(g).connect(sfxBus); src.start(t); src.stop(t + len + 0.02);
  }
  let white = null;
  function whiteNoise() {
    if (white) return white;
    white = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = white.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return white;
  }

  function unlock() {
    // an iPhone says "interrupted", not "suspended", after a call or the lock screen
    if (ac) { if (ac.state !== "running" && !asleep) { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); } return; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ac = new Ctx();
    const master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    reverb = makeReverb();
    const wet = ac.createGain(); wet.gain.value = 0.35; reverb.connect(wet).connect(master);
    musicBus = ac.createGain(); musicBus.connect(master); musicBus.connect(reverb);
    sfxBus = ac.createGain(); sfxBus.connect(master);
    setTimeout(() => btnSound("down", 0), 0);   // load the button clicks now, so the very first click is heard
    trackBus = ac.createGain(); trackBus.gain.value = 0; trackBus.connect(master);
    ambBus = ac.createGain(); ambBus.connect(master); ambBus.connect(reverb);
    envBus = ac.createGain(); envBus.connect(master); const envWet = ac.createGain(); envWet.gain.value = 0.25; envBus.connect(envWet).connect(reverb);
    apply();
    // fade the music in
    musicBus.gain.setValueAtTime(0, ac.currentTime);
    musicBus.gain.linearRampToValueAtTime(vol(musicLevel) * duckK * holdK, ac.currentTime + 3);   // stays silent while a recorded song holds it (title theme)
    nextBar = ac.currentTime + 0.2;
    // Bobby (2026-12-19): the generated background tune and the sea waves / gulls are gone from the whole game,
    // because they played under his own songs (the overworld song). Only his recorded songs (Sound.track) and the
    // sound effects play now. scheduleMusic / startWaves / gull stay below, unused.
    if (track.pending !== undefined) { const u = track.pending; delete track.pending; playTrack(u); }
  }
  let duckK = 1;                 // lowered while a chapter is read aloud
  let holdK = 1;                 // 0 while a mini-game plays its own music
  function apply(ramp = 0.05) {
    if (!ac) return;
    const t = ac.currentTime;
    musicBus.gain.setTargetAtTime(vol(musicLevel) * duckK * holdK, t, ramp);
    sfxBus.gain.setTargetAtTime(vol(sfxLevel) * Math.max(duckK, 0.35), t, ramp);
    ambBus.gain.setTargetAtTime(vol(sfxLevel) * duckK * ambK, t, ramp);
    trackBus.gain.setTargetAtTime(track.url ? vol(musicLevel) * duckK * 0.9 * trackK : 0, t, ramp);
    envBus.gain.setTargetAtTime(vol(envLevel) * Math.max(duckK, 0.45), t, ramp);
  }
  let asleep = false;            // the cave dungeon plays its own sounds: all of the village's rest
  let ambK = 1;                  // 0 where the sea ambience doesn't belong (inland Nazareth)
  // ---- Recorded music tracks (MP3), looped with a soft crossfade so the seam isn't heard
  const track = { url: null, buf: null, srcs: [], timer: 0, gen: 0 };
  const bufCache = {};
  function loadBuf(url) {
    if (!bufCache[url]) bufCache[url] = fetch(url).then((r) => r.arrayBuffer()).then((a) => new Promise((res, rej) => ac.decodeAudioData(a, res, rej)));
    bufCache[url].catch(() => { delete bufCache[url]; });          // a dropped connection: the next try fetches it again
    return bufCache[url];
  }
  function playTrack(url, xf = 2.5) {
    if (!ac) { track.pending = url; return; }
    if (track.url === url) return;
    stopTrack(1.2);
    track.url = url; const gen = ++track.gen; apply(1.0);
    if (!url) return;
    loadBuf(url).then((buf) => {
      if (gen !== track.gen) return;
      // an unpacked song takes 40 to 70 MB, so only the one playing is kept (phones close a page that holds too much)
      for (const k of Object.keys(bufCache)) if (k !== url) delete bufCache[k];
      const dur = buf.duration, step = Math.max(4, dur - xf);
      let at = ac.currentTime + 0.15;
      const startOne = () => {
        if (gen !== track.gen) return;
        const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = buf;
        g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + xf);
        g.gain.setValueAtTime(1, at + step); g.gain.linearRampToValueAtTime(0, at + dur);
        src.connect(g).connect(trackBus); src.start(at); src.stop(at + dur + 0.05);
        track.srcs.push({ src, g }); src.onended = () => { track.srcs = track.srcs.filter((x) => x.src !== src); };
        at += step;
        track.timer = setTimeout(startOne, Math.max(0, (at - ac.currentTime - 1.5) * 1000));
      };
      startOne();
    }).catch(() => { if (gen === track.gen) track.url = null; /* no song: stay silent, and let the next call try again */ });
  }
  function stopTrack(fade = 1.2) {
    clearTimeout(track.timer); track.gen++;
    const t = ac ? ac.currentTime : 0;
    for (const { src, g } of track.srcs) { try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + fade); src.stop(t + fade + 0.05); } catch (e) { /* already stopped */ } }
    track.srcs = []; track.url = null;
  }
  // A call or an alarm can put the sound to sleep while the game stays in front: the next touch or key wakes it.
  for (const ev of ["pointerup", "touchend", "keydown"]) window.addEventListener(ev, () => { if (ac && ac.state !== "running" && !asleep && !document.hidden) unlock(); }, { capture: true, passive: true });
  // Pause everything while the tab is hidden.
  document.addEventListener("visibilitychange", () => {
    if (!ac) return;
    if (document.hidden) ac.suspend(); else if (!asleep) ac.resume();
  });

  return {
    unlock,
    running: () => !!ac && ac.state === "running",
    sfx: (name) => { if (ac && SFX[name]) SFX[name](); },
    setMusic: (l) => { musicLevel = l; apply(); },
    setSfx: (l) => { sfxLevel = l; apply(); },
    duck: (on) => { const k = on ? 0.18 : 1; if (k !== duckK) { duckK = k; apply(on ? 0.25 : 0.6); } },
    started: () => !!ac,
    rest: (on) => { asleep = !!on; if (ac) { if (asleep) ac.suspend(); else if (!document.hidden) ac.resume(); } },
    // for mini-games that play their own music in time with the game
    ctx: () => ac,
    musicVol: () => vol(musicLevel),
    holdMusic: (on) => { holdK = on ? 0 : 1; apply(0.4); },
    // play a recorded track (looped), or null to fade it out
    track: (url) => { if (url) playTrack(url); else if (ac) { stopTrack(1.5); apply(0.5); } else delete track.pending; },
    ambience: (on) => { ambK = on ? 1 : 0; apply(0.8); },
    // world sounds (village chickens, hammering...): their own bus and Options slider
    setEnv: (l) => { envLevel = l; apply(); },
    envBus: () => envBus,
    trackLevel: (k) => { trackK = k; apply(1.2); },
    // the url of the recorded track playing (or waiting for the first click), or null
    current: () => track.url || track.pending || null,
  };
})();
