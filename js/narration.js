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
    const res = await fetch("data/audio/index.json");
    if (!res.ok) throw new Error(`Could not load narration list (${res.status})`);
    return (manifest = await res.json());
  }
  const tr = (id) => (manifest && manifest.translations[id]) || null;
  function narrators(id) { const t = tr(id); return t ? t.narrators : []; }
  function has(id, chapter) { const t = tr(id); return !!(t && t.chapters[chapter]); }
  function pick(id, wanted) {
    const list = narrators(id);
    return list.find((n) => n.id === wanted) || list[0];
  }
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

  function stop() {
    clearInterval(timer); timer = null;
    if (audio) { audio.pause(); audio.src = ""; }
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
    const done = () => { const cb = cur && cur.onEnd; stop(); if (cb) cb(); };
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
  function toggle() {
    if (!audio) return false;
    if (audio.paused) audio.play().catch(() => {}); else audio.pause();
    return !audio.paused;
  }
  return {
    load, narrators, has, play, stop, toggle, sample,
    playing: () => !!audio && !audio.paused,
    active: () => !!audio,
    credit: (id, narrator, chapter) => { const n = chapter ? resolve(id, chapter, narrator) : pick(id, narrator); return n ? n.credit : ""; },
  };
})();
