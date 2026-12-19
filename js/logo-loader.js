// Clay logo loading screen (Bobby, 2026-12-19). Two clips on a pure white page:
//   assets/video/logo-intro.mp4 plays once as the clay logo drops in,
//   assets/video/logo-loop.mp4 (preloaded underneath) takes over and loops until loading is done.
// Both videos were re-encoded so their backdrop is exactly #ffffff, and the loop was scaled to sit on the
// intro's last frame, so the handoff is a short crossfade with no jump and no edges.
// This file loads before every other script: it shows the boot screen at once, counts the page's assets as
// they arrive, and fades into the title when they're all in (after the intro has played, unless a key or tap skips it).
// LogoLoader.open() shows the same screen again later (the village load), with the logo already settled.
(() => {
  const V = "assets/video/", VER = "?v=1";
  const INTRO_FADE = 0.35;          // seconds of crossfade into the loop before the intro's last frame
  let boot = null;                  // the screen that is up, if any

  function make(o) {
    const el = document.createElement("div");
    el.className = "logo-loader";
    el.setAttribute("role", "progressbar"); el.setAttribute("aria-label", o.label || "Loading");
    el.setAttribute("aria-valuemin", "0"); el.setAttribute("aria-valuemax", "100");
    el.innerHTML = `<div class="ll-logo">
        <video class="ll-loop" muted playsinline preload="auto" loop disablepictureinpicture disableremoteplayback poster="${V}logo-loop-poster.jpg${VER}"></video>
        <video class="ll-intro" muted playsinline preload="auto" disablepictureinpicture disableremoteplayback></video>
      </div>
      <div class="ll-bar"><i></i></div>
      <div class="ll-text">${o.text || "Loading"}<span class="ll-pct"></span></div>`;
    const intro = el.querySelector(".ll-intro"), loop = el.querySelector(".ll-loop");
    const bar = el.querySelector(".ll-bar i"), pct = el.querySelector(".ll-pct");
    // attribute AND property: some WebViews only honour one of them for autoplay
    for (const v of [intro, loop]) { v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute("webkit-playsinline", ""); }
    const play = (v) => { try { const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch (_) { /* */ } };

    let shown = 0, introDone = !!o.loopOnly, swapped = false, closing = false, dead = false;
    const toLoop = () => {                       // the loop (already buffered) fades in over the intro's last frame
      if (swapped || dead) return; swapped = true;
      loop.currentTime = 0; play(loop);
      el.classList.add("looping");
      setTimeout(() => { introDone = true; if (!dead) intro.pause(); }, INTRO_FADE * 1000 + 60);
    };
    if (o.loopOnly) { loop.src = V + "logo-loop.mp4" + VER; el.classList.add("looping", "instant"); swapped = true; play(loop); }
    else {
      intro.src = V + "logo-intro.mp4" + VER;
      loop.src = V + "logo-loop.mp4" + VER;      // buffers underneath while the intro plays
      intro.addEventListener("timeupdate", () => { if (intro.duration && intro.currentTime >= intro.duration - INTRO_FADE) toLoop(); });
      intro.addEventListener("ended", toLoop);
      intro.addEventListener("error", toLoop);   // a clip that won't play never holds the screen up
      play(intro);
      // autoplay refused (data saver, an old WebView): the posters show a still logo and the screen moves on
      setTimeout(() => { if (!dead && intro.paused && !intro.currentTime) { introDone = true; swapped = true; el.classList.add("looping", "instant"); } }, 2500);
    }
    loop.addEventListener("error", () => { el.classList.remove("looping"); });

    const api = {
      el,
      progress(f) {
        f = Math.max(shown, Math.min(1, f || 0)); shown = f;
        bar.style.width = (4 + 96 * f).toFixed(1) + "%";
        const n = Math.round(f * 100); pct.textContent = ` ${n}%`; el.setAttribute("aria-valuenow", String(n));
      },
      busy: () => !closing,
      skip() { introDone = true; },
      // fades out once the intro has played (or was skipped); resolves when the screen is gone
      close() {
        if (closing) return closing; api.progress(1);
        closing = new Promise((res) => {
          const go = () => {
            if (!introDone) { setTimeout(go, 100); return; }
            el.classList.add("out");
            setTimeout(() => { release(); res(); }, 520);
          };
          setTimeout(go, 200);                    // let the full bar show for a moment
        });
        return closing;
      },
    };
    // Pause and let go of both videos so their decoders and buffers are freed (the Onn TV box has little to spare)
    function release() {
      if (dead) return; dead = true;
      for (const v of [intro, loop]) { try { v.pause(); v.removeAttribute("src"); v.removeAttribute("poster"); v.load(); } catch (_) { /* */ } }
      el.remove();
      if (boot === api) boot = null;
    }
    api.progress(0);
    return api;
  }

  // keys and controller buttons don't reach the menu underneath; once loading is done they skip the rest of the intro
  window.addEventListener("keydown", (e) => {
    if (!boot) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (boot.ready) boot.skip();
  }, true);

  function open(o) {
    o = o || {};
    if (boot) return boot;
    const api = make(o);
    document.body.appendChild(api.el);
    boot = api;
    api.el.addEventListener("pointerdown", () => { if (api.ready) api.skip(); });
    return api;
  }

  // ---- the boot screen: shown before the rest of the page's scripts run
  const b = open({ text: "Loading", label: "Loading A Day in Nazareth" });
  const origClose = b.close;
  b.close = () => { b.ready = true; return origClose(); };
  // Progress: each stylesheet, script and image counts as it arrives. Scripts sit at the end of the page and run one
  // by one, so until the page is parsed the bar eases toward 80% as they come in; then the rest are counted exactly.
  let seen = 0, parsed = false;
  const step = () => {
    if (b.ready) return;
    if (!parsed) { b.progress(0.8 * (1 - Math.exp(-seen / 14))); return; }
    const all = [...document.querySelectorAll("script[src], link[rel=stylesheet], img")].filter((x) => !x.closest(".logo-loader"));
    const done = all.filter((x) => x.tagName === "IMG" ? x.complete : x.dataset.llDone).length;
    b.progress(Math.max(0.8 * (1 - Math.exp(-seen / 14)), 0.85 * done / Math.max(1, all.length)));
  };
  document.addEventListener("load", (e) => {
    const t = e.target; if (!t || !t.tagName || (t.closest && t.closest(".logo-loader"))) return;
    if (/^(SCRIPT|LINK|IMG)$/.test(t.tagName)) { if (t.dataset) t.dataset.llDone = "1"; seen++; step(); }
  }, true);
  // the stylesheets in <head> loaded before this file ran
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
  }).then(() => b.close()).then(() => {
    // the title menu gets focus back (it was focused under the screen, where keys couldn't reach it)
    const t = document.getElementById("title-screen");
    const first = t && !t.hidden && t.querySelector(".menu-item:not([hidden]):not([disabled])");
    if (first && document.activeElement !== first) first.focus();
    document.dispatchEvent(new CustomEvent("logoloaderdone"));
  });

  window.LogoLoader = {
    open,                                     // { text, loopOnly } -> { progress(0..1), close() -> Promise }
    busy: () => !!boot && boot.busy(),
    skip: () => { if (boot && boot.ready) boot.skip(); },
  };
})();
