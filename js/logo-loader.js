// Loading screen (Bobby, 2026-12-19): his clean clay "A Day in Nazareth" logo over a slow drift across a still of the
// village well (the title clip's first frame), with a slim progress bar under the logo.
// Smoothness: the drift and the logo's fade-in are CSS transform/opacity animations only, which the browser runs on
// the compositor (GPU) thread at the display's rate (60 fps), even while the main thread is busy parsing the game's
// scripts. No video, no canvas, no per-frame JavaScript. The drift is slow and small (Bobby gets motion sick).
// This file loads before every other script: it shows the boot screen at once, counts the page's assets as they
// arrive and fades into the opening screen as soon as that screen is ready (not the chapters behind it). LogoLoader.open() shows the same screen for the village load.
(() => {
  const ART = "data/chapters/walk-with-jesus.webp?v=2";   // boot: Bobby's Walk with Jesus art, which the chapter screen then sits on
  const BG = "data/title/title-wide-poster.webp?v=1", LOGO = "data/title/logo-nazareth-v3.webp?v=2";
  const MIN_SHOW = 1200;            // ms: never just flash past
  let boot = null;                  // the screen that is up, if any

  function make(o) {
    const el = document.createElement("div");
    el.className = "logo-loader" + (o.art ? " art" : "");
    el.setAttribute("role", "progressbar"); el.setAttribute("aria-label", o.label || "Loading");
    el.setAttribute("aria-valuemin", "0"); el.setAttribute("aria-valuemax", "100");
    el.innerHTML = `<div class="ll-bg" style="background-image:url(${o.art ? ART : BG})"></div><div class="ll-shade"></div>
      <div class="ll-mid">${o.art ? "" : `<img class="ll-logo" src="${LOGO}" alt="A Day in Nazareth" decoding="async">`}
      <div class="ll-bar"><i></i></div><div class="ll-text">${o.text || "Loading"}<span class="ll-pct"></span></div></div>`;
    const bar = el.querySelector(".ll-bar i"), pct = el.querySelector(".ll-pct");
    const t0 = performance.now();
    let shown = 0, closing = null;
    const api = {
      el,
      progress(f) {
        f = Math.max(shown, Math.min(1, f || 0)); shown = f;
        bar.style.transform = `scaleX(${(0.04 + 0.96 * f).toFixed(3)})`;     // scaleX, not width: stays on the GPU
        const n = Math.round(f * 100); pct.textContent = ` ${n}%`; el.setAttribute("aria-valuenow", String(n));
      },
      busy: () => !closing,
      close() {                                   // fades out; resolves when the screen is gone and released
        if (closing) return closing; api.progress(1);
        closing = new Promise((res) => {
          setTimeout(() => {
            el.classList.add("out");
            setTimeout(() => { el.remove(); if (boot === api) boot = null; res(); }, 560);   // the drift stops with it
          }, Math.max(250, MIN_SHOW - (performance.now() - t0)));
        });
        return closing;
      },
    };
    api.progress(0);
    return api;
  }

  // keys and controller buttons don't reach the menu underneath while it loads
  window.addEventListener("keydown", (e) => { if (boot) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  function open(o) {
    if (boot) return boot;
    boot = make(o || {});
    document.body.appendChild(boot.el);
    return boot;
  }

  // ---- the boot screen: shown before the rest of the page's scripts run
  document.documentElement.classList.add("wwj-front");   // the opening screens work upright too: no "turn your phone" note over them (touch.css)
  const b = open({ text: "Loading", label: "Loading Walk with Jesus", art: true });
  // Progress: scripts sit at the end of the page and run one by one, so until the page is parsed the bar eases toward 80%
  // as they come in. The rest of the bar is the opening screen's own pictures, counted exactly.
  let seen = 0, parsed = false;
  const step = () => { if (!parsed) b.progress(0.8 * (1 - Math.exp(-seen / 14))); };
  document.addEventListener("load", (e) => {
    const t = e.target; if (!t || !t.tagName || (t.closest && t.closest(".logo-loader"))) return;
    if (/^(SCRIPT|LINK|IMG)$/.test(t.tagName)) { seen++; step(); }
  }, true);
  seen += document.querySelectorAll("link[rel=stylesheet]").length;

  // Done = every script has run, and the pictures and lettering of the opening screen are in. It does not wait for the
  // window's load event: that also counts everything the chapters behind it use, and held the bar at 85% (2026-12-26).
  const ready = new Promise((r) => (document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", r) : r()));
  const timeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms))]);
  function pictures() {                          // what the opening screen shows, held the way the device is held now
    const urls = new Set(), root = document.getElementById("wwj-chapters");
    if (root) for (const x of [root, ...root.querySelectorAll("*")]) {
      if (!x.getClientRects().length) continue;
      if (x.tagName === "IMG") urls.add(x.src);
      for (const m of getComputedStyle(x).backgroundImage.matchAll(/url\("?([^")]+)"?\)/g)) if (!m[1].startsWith("data:")) urls.add(m[1]);
    }
    return [...urls];
  }
  const picture = (url) => new Promise((r) => { const i = new Image(); i.onload = i.onerror = r; i.src = url; });
  ready.then(() => {
    parsed = true; b.progress(0.8);
    const list = pictures(); let n = 0;
    const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    return timeout(Promise.all([timeout(fonts, 2500), ...list.map((u) => picture(u).then(() => b.progress(0.8 + 0.2 * ++n / list.length)))]), 8000);
  }).then(() => window.Privacy && Privacy.done)           // the privacy policy is accepted first (js/privacy.js)
  .then(() => window.StudioIntro && StudioIntro.done)   // the studio logo plays over this screen first
  .then(() => { return b.close(); }).then(() => {
    // the title menu gets focus back (it was focused under the screen, where keys couldn't reach it)
    const t = document.getElementById("title-screen");
    const first = t && !t.hidden && t.querySelector(".menu-item:not([hidden]):not([disabled])");
    if (first && document.activeElement !== first) first.focus();
    document.dispatchEvent(new CustomEvent("logoloaderdone"));
    // now the opening screen is up, fetch the still and the logo that A Day in Nazareth opens with
    setTimeout(() => { picture(BG); picture(LOGO); }, 400);
  });

  window.LogoLoader = {
    open,                                     // { text, label } -> { progress(0..1), close() -> Promise }
    busy: () => !!boot && boot.busy(),
    skip: () => {},
  };
})();
