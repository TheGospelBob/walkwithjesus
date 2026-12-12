// Player settings, saved in the browser. The translation choice is kept by Bible (js/bible.js).
const Settings = (() => {
  const KEY = "wwj.settings";
  const DEFAULTS = { music: 5, sfx: 5, env: 7, textSpeed: "normal", verseRefs: "on", autoRead: "off", rumble: "on", voiceLines: "on", reports: "on", graphics: "auto", resolution: "auto" };   // narrator choice: "narrator.<translation>"
  const VERSION = 2; // bump to reset saved volumes when the defaults change
  let values = { ...DEFAULTS };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    if (saved.v !== VERSION) { delete saved.music; delete saved.sfx; }
    values = { ...DEFAULTS, ...saved, v: VERSION };
  } catch (e) { /* storage off */ }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(values)); } catch (e) { /* storage off */ }
  }
  return {
    get: (k) => values[k],
    set(k, v) { values[k] = v; save(); try { window.dispatchEvent(new CustomEvent("wwj:setting", { detail: { k, v } })); } catch (e) { /* old browser */ } },
    reset() { values = { ...DEFAULTS, v: VERSION }; save(); try { window.dispatchEvent(new CustomEvent("wwj:setting", { detail: { k: "*" } })); } catch (e) { /* old browser */ } },
    defaults: DEFAULTS,
  };
})();
