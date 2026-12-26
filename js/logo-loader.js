// Loading screen (Bobby, 2026-12-19): his clean clay "A Day in Nazareth" logo over a slow drift across a still of the
// village well (the title clip's first frame), with a slim progress bar under the logo.
// Smoothness: the drift and the logo's fade-in are CSS transform/opacity animations only, which the browser runs on
// the compositor (GPU) thread at the display's rate (60 fps), even while the main thread is busy parsing the game's
// scripts. No video, no canvas, no per-frame JavaScript. The drift is slow and small (Bobby gets motion sick).
// This file loads before every other script: it shows the boot screen at once, counts the page's assets as they
// arrive and fades into the title when they're all in. LogoLoader.open() shows the same screen for the village load.
(() => {
  const ART = "data/chapters/walk-with-jesus.webp?v=1";   // boot: Bobby's Walk with Jesus art, which the chapter screen then sits on
  const BG = "data/title/title-wide-poster.jpg?v=2", LOGO = "data/title/logo-nazareth-v3.webp?v=1";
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
  // Progress: each stylesheet, script and image counts as it arrives. Scripts sit at the end of the page and run one
  // by one, so until the page is parsed the bar eases toward 80% as they come in; then the rest are counted exactly.
  let seen = 0, parsed = false, done = false;
  const step = () => {
    if (done) return;
    const ease = 0.8 * (1 - Math.exp(-seen / 14));
    if (!parsed) { b.progress(ease); return; }
    const all = [...document.querySelectorAll("script[src], link[rel=stylesheet], img")].filter((x) => !x.closest(".logo-loader"));
    const n = all.filter((x) => (x.tagName === "IMG" ? x.complete : x.dataset.llDone)).length;
    b.progress(Math.max(ease, 0.85 * n / Math.max(1, all.length)));
  };
  document.addEventListener("load", (e) => {
    const t = e.target; if (!t || !t.tagName || (t.closest && t.closest(".logo-loader"))) return;
    if (/^(SCRIPT|LINK|IMG)$/.test(t.tagName)) { if (t.dataset) t.dataset.llDone = "1"; seen++; step(); }
  }, true);
  for (const l of document.querySelectorAll("link[rel=stylesheet]")) { l.dataset.llDone = "1"; seen++; }
  document.addEventListener("DOMContentLoaded", () => { parsed = true; step(); });

  // Done = every script, stylesheet and image is in, the fonts are ready and the title video can play
  const pageLoaded = new Promise((r) => (document.readyState === "complete" ? r() : window.addEventListener("load", r)));
  const timeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms))]);
  pageLoaded.then(() => {
    b.progress(0.9);
    const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    const tv = document.getElementById("ti-video");
    const video = tv && tv.readyState < 3 && tv.closest("#stage.vidtitle")
      ? new Promise((r) => { tv.addEventListener("canplay", r, { once: true }); tv.addEventListener("error", r, { once: true }); })
      : Promise.resolve();
    return timeout(Promise.all([timeout(fonts, 4000), video.then(() => b.progress(0.97))]), 8000);
  }).then(() => { done = true; return b.close(); }).then(() => {
    // the title menu gets focus back (it was focused under the screen, where keys couldn't reach it)
    const t = document.getElementById("title-screen");
    const first = t && !t.hidden && t.querySelector(".menu-item:not([hidden]):not([disabled])");
    if (first && document.activeElement !== first) first.focus();
    document.dispatchEvent(new CustomEvent("logoloaderdone"));
  });

  window.LogoLoader = {
    open,                                     // { text, label } -> { progress(0..1), close() -> Promise }
    busy: () => !!boot && boot.busy(),
    skip: () => {},
  };
})();
