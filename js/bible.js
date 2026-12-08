// Loads Gospel verses for the chosen translation.
//
//   await Bible.load();                    // uses saved choice, or the default
//   Bible.verse("Matthew 5:3")             // -> "Blessed are the poor in spirit..."
//   Bible.passage("Matthew 5:3-10")        // -> [{ ref: "Matthew 5:3", text: "..." }, ...]
//   Bible.list()                           // translations for the Options screen
//   await Bible.setTranslation("bsb")      // switch and remember the choice

const Bible = (() => {
  const BASE = "data/bible/";
  const STORAGE_KEY = "wwj.translation";
  let manifest = null;
  let current = null;
  const cache = {};

  async function fetchJson(path) {
    const res = await fetch(BASE + path);
    if (!res.ok) throw new Error(`Could not load ${path} (${res.status})`);
    return res.json();
  }

  async function load(id) {
    manifest = manifest || (await fetchJson("translations.json"));
    const wanted = id || localStorage.getItem(STORAGE_KEY) || manifest.default;
    const entry =
      manifest.translations.find((t) => t.id === wanted) ||
      manifest.translations.find((t) => t.id === manifest.default);
    cache[entry.id] = cache[entry.id] || (await fetchJson(entry.file));
    current = cache[entry.id];
    return current;
  }

  async function setTranslation(id) {
    await load(id);
    localStorage.setItem(STORAGE_KEY, current.id);
    return current;
  }

  // "Matthew 5:3" or "Matthew 5:3-10"
  function parse(ref) {
    const m = /^\s*(.+?)\s+(\d+):(\d+)(?:-(\d+))?\s*$/.exec(ref);
    if (!m) throw new Error(`Bad reference: ${ref}`);
    const from = Number(m[3]);
    return { book: m[1], chapter: m[2], from, to: m[4] ? Number(m[4]) : from };
  }

  function requireLoaded() {
    if (!current) throw new Error("Call Bible.load() first");
  }

  // Returns the verse text, or "" if this translation omits it.
  function verse(ref) {
    requireLoaded();
    const { book, chapter, from } = parse(ref);
    const text = current.books[book]?.[chapter]?.[String(from)];
    if (text === undefined) throw new Error(`No such verse: ${ref}`);
    return text;
  }

  // Returns the verses in a range, skipping any this translation omits.
  function passage(ref) {
    requireLoaded();
    const { book, chapter, from, to } = parse(ref);
    const out = [];
    for (let v = from; v <= to; v++) {
      const text = current.books[book]?.[chapter]?.[String(v)];
      if (text) out.push({ ref: `${book} ${chapter}:${v}`, text });
    }
    return out;
  }

  return {
    load,
    setTranslation,
    verse,
    passage,
    list: () => (manifest ? manifest.translations : []),
    current: () => current && { id: current.id, name: current.name, abbr: current.abbr, notice: current.notice },
  };
})();

if (typeof module !== "undefined") module.exports = Bible;
