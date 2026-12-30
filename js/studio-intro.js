// GospelBob Studio intro (Bobby's 10 second logo video, 2026-12-28). Plays once per visit, before the opening screen, while
// the game loads behind it. Coming back from a chapter or an update does not play it again (sessionStorage).
// - It waits until the privacy policy is accepted (js/privacy.js). Accepting is a tap or a key, so the sound may play right away then.
// - Browsers block sound until the player touches the page (iPhone always): then it plays silent with a "Tap for sound" button.
// - Skip, any key or any controller button ends it. If the video can't start or gets stuck, the game just opens.
// - "Reduce motion" on the device: the finished logo is shown still for a moment instead of the video.
// ?intro=1 plays it again. js/logo-loader.js waits for StudioIntro.done before it fades into the opening screen.
(() => {
  const SRC = "data/intro/studio-intro.mp4?v=1", STILL = "data/intro/studio-end.webp?v=1", SEEN = "wwj.intro";
  const START_WAIT = 5000, STUCK = 3000, STILL_MS = 2500;      // ms
  let finish; const done = new Promise((r) => { finish = r; });
  window.StudioIntro = { done, playing: () => !!el };
  let el = null, seen = false;
  try { seen = !!sessionStorage.getItem(SEEN); } catch (_) { /* storage off */ }
  if (seen && !/[?&]intro=1\b/.test(location.search)) { finish(); return; }

  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let saved = {}; try { saved = JSON.parse(localStorage.getItem("wwj.settings") || "{}") || {}; } catch (_) { /* */ }
  const level = saved.muted === "on" ? 0 : Math.min(1, (saved.music === undefined ? 5 : +saved.music || 0) / 5);   // the player's own music level
  el = document.createElement("div");
  el.id = "studio-intro"; el.setAttribute("role", "region"); el.setAttribute("aria-label", "GospelBob Studio");
  el.innerHTML = (calm ? `<img class="si-pic" src="${STILL}" alt="GospelBob Studio">`
    : `<video class="si-pic" src="${SRC}" preload="auto" playsinline disablepictureinpicture disableremoteplayback></video>`) +
    `<button type="button" class="si-btn si-sound" hidden>Tap for sound</button><button type="button" class="si-btn si-skip">Skip</button>`;
  document.body.appendChild(el);
  const video = el.querySelector("video"), soundBtn = el.querySelector(".si-sound");
  let started = false, ended = false, watch = 0;

  // The player's first touch may be spent here, so it also wakes the game's own sound; the menu song rests until the intro ends.
  function sound(touched, rest) { try { if (typeof Sound !== "undefined") { if (touched) Sound.unlock(); Sound.rest(rest); } } catch (_) { /* not loaded yet */ } }

  function end(touched) {
    if (ended) return; ended = true;
    clearInterval(watch);
    for (const t of KEYS) window.removeEventListener(t, onKey, true);
    for (const t of TOUCHES) window.removeEventListener(t, onTouch, true);
    document.removeEventListener("visibilitychange", onHide);
    sound(touched === true || !!(navigator.userActivation && navigator.userActivation.hasBeenActive), false);
    el.classList.add("out"); finish();
    const from = video ? video.volume : 0, t0 = performance.now();
    const fade = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / 600);
      if (video) video.volume = from * (1 - k);                  // iPhones ignore volume: there it just stops with the picture
      if (k < 1) return;
      clearInterval(fade);
      if (video) { video.pause(); video.removeAttribute("src"); video.load(); }
      el.remove(); el = null;
    }, 40);
  }

  function start() {
    if (started) return; started = true;
    try { sessionStorage.setItem(SEEN, "1"); } catch (_) { /* */ }
    el.classList.add("on"); sound(false, true);
    if (!video) { setTimeout(end, STILL_MS); return; }
    video.addEventListener("ended", () => end());
    video.addEventListener("error", () => end());
    video.volume = level; video.muted = !level;
    const p = video.play();
    if (p) p.catch(() => {                                       // sound not allowed yet: play silent and offer it
      if (ended) return;
      video.muted = true; soundBtn.hidden = !level;
      const q = video.play(); if (q) q.catch(() => end());       // not even silent (iPhone's Low Power Mode): open the game
    });
    let at = 0, since = performance.now();
    watch = setInterval(() => {
      const now = performance.now();
      if (document.hidden || video.currentTime !== at) { at = video.currentTime; since = now; }
      else if (now - since > (at ? STUCK : START_WAIT)) end();
    }, 250);
  }

  function unmute() { if (!video || !video.muted || !level) return; video.muted = false; soundBtn.hidden = true; const p = video.play(); if (p) p.catch(() => {}); }
  // touches and keys stay here: nothing behind the intro hears them (this file loads first, so its listeners run first)
  const TOUCHES = ["pointerdown", "pointerup", "touchstart", "touchend", "click"];
  function onTouch(e) {
    if (!started) return;                                        // the privacy card is still up
    e.stopImmediatePropagation();
    if (e.type !== "click") return;
    if (e.target.closest && e.target.closest(".si-skip")) end(true);
    else { unmute(); sound(true, true); }                        // a tap anywhere else turns the sound on
  }
  for (const t of TOUCHES) window.addEventListener(t, onTouch, true);
  const KEYS = ["keydown", "keyup"];
  function onKey(e) {
    if (!started) return;                                        // the privacy card is still up
    if (e.ctrlKey || e.metaKey || e.altKey || /^(Tab|Shift|F\d+)$/.test(e.key)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.type === "keydown" && !e.repeat) end(true);
  }
  for (const t of KEYS) window.addEventListener(t, onKey, true);
  function onHide() { if (video && started && !ended) { if (document.hidden) video.pause(); else { const p = video.play(); if (p) p.catch(() => end()); } } }
  document.addEventListener("visibilitychange", onHide);

  if (window.Privacy && !Privacy.accepted()) document.addEventListener("wwj:gateopen", start, { once: true });
  else start();
})();
