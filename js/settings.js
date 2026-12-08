// Player settings, saved in the browser. The translation choice is kept by Bible (js/bible.js).
const Settings = (() => {
  const KEY = "wwj.settings";
  const DEFAULTS = { music: 7, sfx: 8, textSpeed: "normal", verseRefs: "on" };
  let values = { ...DEFAULTS };
  try { values = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch (e) { /* storage off */ }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(values)); } catch (e) { /* storage off */ }
  }
  return {
    get: (k) => values[k],
    set(k, v) { values[k] = v; save(); },
    reset() { values = { ...DEFAULTS }; save(); },
    defaults: DEFAULTS,
  };
})();
