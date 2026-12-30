// Spoken narration of whole chapters, with verse timings so the reader can follow along.
//
//   await Narration.load();
//   Narration.narrators("kjv")            // [{ id, name, desc }] for the Options list
//   Narration.has("kjv", "Matthew 4")     // is this chapter recorded for this translation?
//   Narration.play("kjv", "Matthew 4", { narrator, skip: [[7, 11]], onVerse(v), onEnd() })
//   Narration.toggle(); Narration.stop(); Narration.playing()
//   Narration.credit("kjv", narrator, "Mark 1")   // who actually reads that chapter
//   Narration.sample("kjv", narrator)     // a chapter this narrator has recorded, for previews
//
// Recordings live in data/audio/<translation>/<narrator>/<book>-<chapter>.mp3 and are
// listed in data/audio/index.json. Narrators are kept per translation, so a new
// translation only needs its own folder and entry. Not every narrator has every chapter
// (the LibriVox readers each recorded one), so a chapter the chosen narrator hasn't read
// is played by another narrator of the same kind: human for human, AI voice for AI voice.
const Narration = (() => {
  let manifest = null, audio = null, timer = null, cur = null;

  async function load() {
    if (manifest) return manifest;
    const res = await fetch("data/audio/index.json?v=" + (window.WWJ_BUILD || 1));
    if (!res.ok) throw new Error(`Could not load narration list (${res.status})`);
    return (manifest = await res.json());
  }
  const tr = (id) => (manifest && manifest.translations[id]) || null;
  function narrators(id) { const t = tr(id); return t ? t.narrators : []; }
  function has(id, chapter) { const t = tr(id); return !!(t && t.chapters[chapter]); }
  function pick(id, wanted) {
    const list = narrators(id);
    const t = tr(id), def = t && t.default;
    return list.find((n) => n.id === wanted) || list.find((n) => n.id === def) || list[0];
  }
  // the default narrator for a translation (Hope for the KJV, Bobby's pick)
  const defaultId = (id) => { const t = tr(id); return (t && t.default) || (narrators(id)[0] || {}).id; };
  // the narrator who will actually read this chapter
  function resolve(id, chapter, wanted) {
    const t = tr(id), n = pick(id, wanted);
    const recs = t && t.chapters[chapter];
    if (!n || !recs) return n;
    if (recs[n.id]) return n;
    const list = narrators(id).filter((x) => recs[x.id]);
    return list.find((x) => !!x.human === !!n.human) || list[0] || n;
  }
  function sample(id, wanted) {
    const t = tr(id), n = pick(id, wanted); if (!t || !n) return null;
    return Object.keys(t.chapters).find((c) => t.chapters[c][n.id]) || null;
  }

  // One audio element is kept for verse lines and unlocked by the player's first tap. iPhones only let a page
  // start sound from a tap, and a verse starts after its recording is fetched (outside the tap), so a fresh
  // element each line was often refused: lines went silent until the next tap (Bobby's report, 2026-12-12).
  let shared = null, gen = 0;
  const SILENT = (() => {          // 0.05 s of silence as a tiny WAV
    const n = 400, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, t) => [...t].forEach((c, k) => (b[o + k] = c.charCodeAt(0)));
    w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, "data"); v.setUint32(40, n, true); b.fill(128, 44);
    let s = ""; b.forEach((x) => (s += String.fromCharCode(x))); return "data:audio/wav;base64," + btoa(s);
  })();
  function sharedEl() { if (!shared) { shared = new Audio(); shared.preload = "auto"; shared.setAttribute("playsinline", ""); } return shared; }
  function unlock() {
    if (audio === shared && audio) return;          // already speaking
    const a = sharedEl();
    if (a.dataset.ok) return;
    if (!a.dataset.src) a.src = SILENT;
    const p = a.play(); if (p && p.then) p.then(() => { a.dataset.ok = "1"; if (audio !== a) a.pause(); }).catch(() => {});
  }
  for (const ev of ["touchend", "pointerup", "keydown"]) document.addEventListener(ev, unlock, { capture: true, passive: true });

  function stop() {
    clearInterval(timer); timer = null; gen++;
    if (audio) { audio.pause(); if (audio !== shared) audio.src = ""; }
    audio = null; cur = null;
    if (typeof Sound !== "undefined" && Sound.duck) Sound.duck(false);
  }
  function play(id, chapter, o = {}) {
    stop();
    const t = tr(id); if (!t || !t.chapters[chapter]) return false;
    const n = resolve(id, chapter, o.narrator);
    const rec = n && t.chapters[chapter][n.id]; if (!rec) return false;
    const starts = rec.verses, skip = o.skip || [];
    const missing = (v) => skip.some(([a, b]) => v >= a && v <= b);
    const verseAt = (time) => { let v = 0; for (let i = 0; i < starts.length; i++) if (time >= starts[i] - 0.05) v = i + 1; return v; };
    const nextPresent = (v) => { for (let x = v; x <= starts.length; x++) if (!missing(x)) return x; return 0; };
    audio = new Audio(`data/audio/${id}/${rec.file}`);
    audio.volume = o.volume ?? 1;
    cur = { id, chapter, onEnd: o.onEnd, last: -1 };
    const me = audio;
    const done = () => { if (audio !== me) return; const cb = cur && cur.onEnd; stop(); if (cb) cb(); };          // a reading that was stopped must not end the next one
    audio.addEventListener("ended", done);
    audio.addEventListener("error", done);
    timer = setInterval(() => {
      if (!audio || audio.paused || audio.seeking) return;
      let v = verseAt(audio.currentTime);
      if (v && missing(v)) {                       // jump over pages the player hasn't found
        const nx = nextPresent(v);
        if (!nx) { done(); return; }
        audio.currentTime = starts[nx - 1]; v = nx;
      }
      if (v !== cur.last) { cur.last = v; if (o.onVerse) o.onVerse(v); }
    }, 100);
    if (typeof Sound !== "undefined" && Sound.duck) Sound.duck(true);     // music and effects step back while the narrator reads
    audio.play().catch(done);
    return true;
  }
  // Play a list of passages, possibly from different chapters and books, in order:
  //   Narration.playList("kjv", [{ chapter: "Luke 5", from: 1, to: 3 }, ...], { narrator, onVerse(key), onEnd })
  // onVerse gets "Luke 5:2" style keys. Recordings are fetched whole and played from memory
  // so seeking to a verse works even on simple local servers without range requests.
  const blobs = {};
  async function blobUrl(url) {
    if (!blobs[url]) blobs[url] = fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then((b) => URL.createObjectURL(b)).catch((e) => { delete blobs[url]; throw e; });
    return blobs[url];
  }
  function playList(id, segs, o = {}) {
    stop();
    const t = tr(id); if (!t) return false;
    const list = segs.map((sg) => {
      const n = resolve(id, sg.chapter, o.narrator), rec = n && t.chapters[sg.chapter] && t.chapters[sg.chapter][n.id];
      return rec ? { ...sg, rec } : null;
    }).filter(Boolean);
    if (!list.length) return false;
    let i = -1, seg = null, endAt = 0, token = {};
    cur = { id, onEnd: o.onEnd, last: "" };
    audio = sharedEl(); audio.volume = o.volume ?? 1;
    const me = audio, myGen = gen;
    const live = () => audio === me && gen === myGen;
    const done = () => { if (!live()) return; const cb = cur && cur.onEnd; stop(); if (cb) cb(); };
    const next = async () => {
      i++; if (i >= list.length) { done(); return; }
      seg = list[i];
      const v = seg.rec.verses, url = `data/audio/${id}/${seg.rec.file}`;
      const start = v[seg.from - 1] ?? 0;
      endAt = seg.to < v.length ? v[seg.to] - 0.15 : seg.rec.duration + 1;
      const my = (token = {});
      try {
        const src = await blobUrl(url);
        if (!live() || token !== my) return;
        if (me.dataset.src !== src) {
          me.dataset.src = src; me.src = src;
          if (me.readyState < 1) await new Promise((res) => { me.addEventListener("loadedmetadata", res, { once: true }); setTimeout(res, 4000); });
        }
        if (!live()) return;
        me.currentTime = start;
        await me.play();
        me.dataset.ok = "1";
      } catch (e) { done(); }
    };
    me.onended = () => { if (live()) next(); };
    timer = setInterval(() => {
      if (!live() || !seg || me.paused || me.seeking) return;
      const time = me.currentTime;
      if (time >= endAt) { me.pause(); next(); return; }
      let v = seg.from;
      for (let k = seg.from; k <= seg.to && k <= seg.rec.verses.length; k++) if (time >= seg.rec.verses[k - 1] - 0.05) v = k;
      const key = `${seg.chapter}:${v}`;
      if (key !== cur.last) { cur.last = key; if (o.onVerse) o.onVerse(key); }
    }, 100);
    if (typeof Sound !== "undefined" && Sound.duck) Sound.duck(true);
    next();
    return true;
  }
  // Speak one verse (or a short range) during play, in the narrator chosen in Options, by playing
  // just that slice of the chapter recording. Returns false if there is no recording for it.
  //   Narration.verse("kjv", "Luke 5:4")  ·  Narration.verse("kjv", "Mark 1:16-17", { onEnd })
  function verse(id, ref, o = {}) {
    const m = /^(.+ \d+):(\d+)(?:-(\d+))?$/.exec(ref || ""); if (!m) return false;
    const t = tr(id); if (!t || !t.chapters[m[1]]) return false;
    const narrator = o.narrator ?? (typeof Settings !== "undefined" ? Settings.get(`narrator.${id}`) : undefined);
    return playList(id, [{ chapter: m[1], from: +m[2], to: +(m[3] || m[2]) }], { narrator, volume: o.volume ?? 1, onEnd: o.onEnd });
  }
  // fetch a chapter's recording ahead of a scene, so its first line starts at once
  function prefetch(id, ref) {
    const m = /^(.+ \d+)/.exec(ref || ""), t = tr(id); if (!m || !t || !t.chapters[m[1]]) return;
    const n = resolve(id, m[1], typeof Settings !== "undefined" ? Settings.get(`narrator.${id}`) : undefined), rec = n && t.chapters[m[1]][n.id];
    if (rec) blobUrl(`data/audio/${id}/${rec.file}`).catch(() => {});
  }
  // A short recorded line (Gospel Bob's prayer in the credits) on the same unlocked element, music ducked
  //   Narration.clip("data/audio/voice/x.mp3", { onEnd })
  function clip(url, o = {}) {
    stop();
    cur = { onEnd: o.onEnd, last: "" };
    audio = sharedEl(); audio.volume = o.volume ?? 1;
    const me = audio, myGen = gen;
    const done = () => { if (audio !== me || gen !== myGen) return; const cb = cur && cur.onEnd; stop(); if (cb) cb(); };
    me.dataset.src = url; me.src = url; me.onended = done;
    if (typeof Sound !== "undefined" && Sound.duck) Sound.duck(true);
    const p = me.play(); if (p && p.catch) p.catch(done);
    return true;
  }
  function toggle() {
    if (!audio) return false;
    if (audio.paused) audio.play().catch(() => {}); else audio.pause();
    return !audio.paused;
  }
  return {
    load, narrators, defaultId, has, play, playList, verse, prefetch, clip, stop, toggle, sample,
    el: () => audio,
    playing: () => !!audio && !audio.paused,
    active: () => !!audio,
    credit: (id, narrator, chapter) => { const n = chapter ? resolve(id, chapter, narrator) : pick(id, narrator); return n ? n.credit : ""; },
  };
})();
