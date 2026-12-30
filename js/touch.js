// On-screen touch controls for phones and tablets held sideways.
//
//   Left side:  a floating thumbstick (put your thumb down anywhere and drag)
//   Right side: ✋ talk / act and ⤒ hop / jump; a tap anywhere also acts (talk, next line, mini-games)
//   Top corners: 🗺 map (or tap the minimap) and ❚❚ pause
//   Village map: drag to pan, pinch to zoom, buttons to find you / the goal / close
//
// The controls only show after the screen is touched, while a game is being played, and hide again
// as soon as a key or a controller button is used. Everything goes through Input, so the village,
// the story levels and every mini-game read touch the same way as keys and pads.
// Also here: the "turn your phone sideways" hint, the iPhone "Add to Home Screen" hint (Safari
// has no fullscreen for pages; a Home Screen web app opens full screen), and the Fullscreen API
// where the browser allows it (Android, iPad).
(() => {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = () => navigator.standalone === true || matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches;
  const landscape = () => window.innerWidth > window.innerHeight;

  const root = document.createElement("div");
  root.id = "tc"; root.hidden = true;
  root.innerHTML = `
    <div class="tc-zone tc-left"></div><div class="tc-zone tc-right"></div>
    <div class="tc-stick"><div class="tc-knob"></div></div>
    <div class="tc-btn tc-act" data-b="act"><span>✋</span><small>Talk</small></div>
    <div class="tc-btn tc-hop" data-b="hop"><span>⤒</span><small>Hop</small></div>
    <div class="tc-sm tc-map" data-b="map" aria-label="Map">🗺️</div>
    <div class="tc-sm tc-pause" data-b="pause" aria-label="Pause"><i class="pz"></i></div>
    <div class="tc-mapbar">
      <div class="tc-sm" data-b="zin" aria-label="Zoom in">＋</div>
      <div class="tc-sm" data-b="zout" aria-label="Zoom out">－</div>
      <div class="tc-sm" data-b="padx" aria-label="Find me">◎</div>
      <div class="tc-sm" data-b="pady" aria-label="Find the goal">★</div>
      <div class="tc-sm tc-close" data-b="map" aria-label="Close map">✕</div>
    </div>`;
  document.body.appendChild(root);

  const rot = document.createElement("div");
  rot.id = "tc-rotate";
  rot.innerHTML = `<div class="ph"><i></i></div><b>Turn your phone sideways</b><span>A Day in Nazareth plays in landscape.</span><button type="button" hidden>Back to chapters</button>`;
  document.body.appendChild(rot);
  // on Mary's title screen the note can also go back to the shelf (in play it can't, so nothing is lost by a tap)
  const rotBack = rot.querySelector("button"), titleUp = () => { const t = document.getElementById("title-screen"); rotBack.hidden = !t || t.hidden; };
  rotBack.addEventListener("click", () => { if (window.WWJChapters) WWJChapters.show(false); });
  if (document.getElementById("title-screen")) new MutationObserver(titleUp).observe(document.getElementById("title-screen"), { attributes: true, attributeFilter: ["hidden"] });
  titleUp();

  const $ = (s) => root.querySelector(s);
  const stick = $(".tc-stick"), knob = $(".tc-knob");
  const vibrate = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* */ } };

  // ---- buttons: press on touch-down, release on lift (hold ⤒ for a higher jump in the levels)
  root.querySelectorAll("[data-b]").forEach((el) => {
    const n = el.dataset.b; let id = null;
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault(); e.stopPropagation(); id = e.pointerId;
      try { el.setPointerCapture(id); } catch (_) { /* */ }
      el.classList.add("on"); Input.touchButton(n, true); vibrate(8);
    });
    const up = (e) => { if (e.pointerId !== id) return; id = null; el.classList.remove("on"); Input.touchButton(n, false); };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.addEventListener("lostpointercapture", up);
  });
  const tapAct = () => { Input.touchButton("act", true); setTimeout(() => Input.touchButton("act", false), 60); };

  // ---- the floating thumbstick
  const R = 56;                       // how far the knob travels, in CSS pixels
  let sId = null, sx = 0, sy = 0, sT = 0, sMoved = 0;
  function restStick() { stick.classList.remove("live"); stick.style.left = ""; stick.style.top = ""; knob.style.transform = ""; }
  $(".tc-left").addEventListener("pointerdown", (e) => {
    e.preventDefault();
    sId = e.pointerId;               // a new thumb always takes the stick over (a lost lift can never freeze it)
    sT = performance.now(); sMoved = 0;
    try { e.target.setPointerCapture(sId); } catch (_) { /* */ }
    // the base appears under the thumb, kept fully on screen
    sx = Math.max(R + 8, Math.min(window.innerWidth / 2 - R, e.clientX));
    sy = Math.max(R + 8, Math.min(window.innerHeight - R - 8, e.clientY));
    stick.classList.add("live"); stick.style.left = sx + "px"; stick.style.top = sy + "px";
    move(e);
  });
  function move(e) {
    if (e.pointerId !== sId) return;
    let dx = e.clientX - sx, dy = e.clientY - sy;
    const m = Math.hypot(dx, dy); sMoved = Math.max(sMoved, m);
    if (m > R) {                      // drag past the edge: the base follows the thumb
      const k = (m - R) / m; sx += dx * k; sy += dy * k; dx -= dx * k; dy -= dy * k;
      stick.style.left = sx + "px"; stick.style.top = sy + "px";
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    let x = dx / R, y = dy / R; const a = Math.hypot(x, y), DZ = 0.14;
    if (a < DZ) { x = y = 0; } else { const k = Math.min(1, (a - DZ) / (1 - DZ)) / a; x *= k; y *= k; }
    Input.touchAxis(x, y);
  }
  function endStick(e) {
    if (e.pointerId !== sId) return;
    sId = null; Input.touchAxis(0, 0); restStick();
    if (sMoved < 12 && performance.now() - sT < 300) tapAct();     // a quick tap acts too
  }
  $(".tc-left").addEventListener("pointermove", move);
  $(".tc-left").addEventListener("pointerup", endStick);
  $(".tc-left").addEventListener("pointercancel", endStick);
  $(".tc-left").addEventListener("lostpointercapture", (e) => { if (e.pointerId === sId) { sId = null; Input.touchAxis(0, 0); restStick(); } });
  $(".tc-right").addEventListener("pointerdown", (e) => { e.preventDefault(); try { e.target.setPointerCapture(e.pointerId); } catch (_) { /* */ } Input.touchButton("act", true); });
  $(".tc-right").addEventListener("pointerup", () => Input.touchButton("act", false));
  $(".tc-right").addEventListener("pointercancel", () => Input.touchButton("act", false));

  // Safety net: when no finger is left on the glass, everything lets go (iOS can drop a pointerup)
  function releaseAll() {
    if (sId !== null) { sId = null; restStick(); }
    Input.touchAxis(0, 0);
    root.querySelectorAll(".on").forEach((el) => el.classList.remove("on"));
    for (const n of ["act", "hop", "map", "pause", "zin", "zout", "padx", "pady"]) Input.touchButton(n, false);
  }
  const allUp = (e) => { if (!e.touches || e.touches.length === 0) releaseAll(); };
  window.addEventListener("touchend", allUp, { capture: true, passive: true });
  window.addEventListener("touchcancel", allUp, { capture: true, passive: true });
  document.addEventListener("visibilitychange", releaseAll); window.addEventListener("blur", releaseAll);

  // ---- the village map: drag to pan, pinch to zoom; a tap on the corner minimap opens it
  const pts = new Map(); let pinch = 0, press = 0;
  function onMap(e) {
    const mt = typeof VG !== "undefined" && VG.mapTouch; if (!mt || !mt.open()) return null;
    return mt;
  }
  document.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch") return;
    const map = e.target.closest && e.target.closest("#vg-map");
    if (map && onMap(e)) {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }); pinch = 0; e.preventDefault();
      // hold a finger still on the map to drop a pin there (or take one away)
      clearTimeout(press); press = pts.size === 1 ? setTimeout(() => { const p = pts.get(e.pointerId); const mt = onMap(e); if (p && mt && mt.pin && Math.hypot(p.x - p.x0, p.y - p.y0) < 14) mt.pin(p.x, p.y); press = 0; }, 550) : 0;
      return;
    }
    const mini = e.target.closest && e.target.closest("#vg-mini");
    if (mini && Input.playing()) { e.preventDefault(); Input.touchButton("map", true); setTimeout(() => Input.touchButton("map", false), 60); }
  }, { passive: false });
  document.addEventListener("pointermove", (e) => {
    const p = pts.get(e.pointerId); const mt = p && onMap(e); if (!mt) return;
    const rect = document.querySelector("#vg-map").getBoundingClientRect();
    if (pts.size === 1) mt.pan(e.clientX - p.x, e.clientY - p.y, rect.width);
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size >= 2) {
      const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) mt.zoom(d / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch = d;
    }
  });
  const mapUp = (e) => { pts.delete(e.pointerId); pinch = 0; clearTimeout(press); press = 0; };
  document.addEventListener("pointerup", mapUp); document.addEventListener("pointercancel", mapUp);

  // ---- which controls show, every frame
  let mode = "", label = "";
  function frame() {
    requestAnimationFrame(frame);          // asked for first: one bad frame can never stop the controls
    const touch = Input.device() === "touch";
    const mapUp = !!document.querySelector("#vg-map:not([hidden])");
    const m = !touch || !landscape() ? "" : mapUp && Input.inGame() ? "map" : Input.playing() ? "play" : "";
    if (m !== mode) {
      mode = m; root.hidden = !m; root.dataset.mode = m;
      if (m !== "play" && sId !== null) { sId = null; Input.touchAxis(0, 0); restStick(); }
      if (!m) root.querySelectorAll(".on").forEach((el) => el.classList.remove("on"));
    }
    const village = typeof VG !== "undefined" && VG.isRunning();
    const l = village ? "Hop" : "Jump";
    if (l !== label) { label = l; $(".tc-hop small").textContent = l; }
    root.classList.toggle("no-map", !village);
    if (m === "play") actionLabel();
  }
  requestAnimationFrame(frame);

  // ---- the action button says what it will do: it follows the prompt over what Mary faces
  const ACTS = [
    [/^(talk|greet|ask|say|speak)/i, "💬", "Talk"],
    [/^pick up|^take|^lift|^carry|^gather|^collect/i, "🤲", "Pick up"],
    [/^set down|^put/i, "⬇️", "Put down"],
    [/^throw/i, "🫳", "Throw"],
    [/^(enter|open|go in|go out|leave|exit|step|climb)/i, "🚪", null],
    [/^read|sign|note/i, "📜", "Read"],
    [/^(lie down|sleep|rest)/i, "💤", "Sleep"],
    [/^(buy|shop|trade|sell)/i, "🪙", "Buy"],
    [/^(wear|put on|change)/i, "👘", "Wear"],
    [/^(pour|refill|fill|draw|drink)/i, "🏺", null],
    [/^(bake|grind|spin|knead|weave|milk|feed|pray|give|help|search|look|use|light|play|sweep|pet)/i, "✋", null],
  ];
  const btnIcon = $(".tc-act span"), btnText = $(".tc-act small");
  let lastAct = "";
  function verb(t) { const w = t.split(/\s+/); return /^(pick|set|lie|go|put)$/i.test(w[0]) && w[1] ? w[0] + " " + w[1] : w[0]; }
  function actionLabel() {
    let icon = "✋", text = "Act", dim = true;
    const promptEl = document.getElementById("vg-prompt"), promptT = document.getElementById("vg-prompt-t");   // made when the village first opens
    const talking = document.querySelector("#vg-bubble:not([hidden]), #vg-narr:not([hidden]), #vg-note:not([hidden]), #st-dialog:not([hidden])");
    if (talking) { icon = "▶"; text = "Next"; dim = false; }
    else if (document.querySelector(".vg-mg")) { icon = "✋"; text = "Act"; dim = false; }
    else if (promptEl && !promptEl.hidden && promptT && promptT.textContent) {
      const t = promptT.textContent.trim(); dim = false;
      const hit = ACTS.find(([re]) => re.test(t));
      if (hit) { icon = hit[1]; text = hit[2] || verb(t); }
      else { icon = "🔍"; text = "Look"; }        // a thing's name ("Clay oven"): pressing looks at it
    }
    if (text.length > 9) text = verb(text).slice(0, 9);
    const key = icon + text + dim;
    if (key === lastAct) return;
    lastAct = key; btnIcon.textContent = icon; btnText.textContent = text; $(".tc-act").classList.toggle("idle", dim);   // not "dim": the menus use .dim as a full-screen overlay class
    if (Input.setTouchGlyph) Input.setTouchGlyph("act", icon === "▶" ? "✋" : icon);
  }

  // ---- text that names a key on the title screen
  const hint = document.querySelector("#title-screen .hint-key"), hintHTML = hint ? hint.innerHTML : "";
  document.addEventListener("inputdevice", (e) => {
    if (hint) { if (e.detail.device === "touch") hint.textContent = "Tap Start Game"; else if (hint.textContent === "Tap Start Game") { hint.innerHTML = hintHTML; Input.refreshHints && setTimeout(Input.refreshHints, 0); } }
  });

  // ---- full screen
  // Android and iPad: the Fullscreen API, asked once per visit on the first tap in landscape.
  let askedFs = false;
  document.addEventListener("pointerup", (e) => {
    if (askedFs || e.pointerType !== "touch" || /iPhone|iPod/.test(navigator.userAgent)) return;
    const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req || document.fullscreenElement || document.webkitFullscreenElement || standalone() || !landscape()) return;
    askedFs = true;
    try {
      const p = req.call(el, { navigationUI: "hide" });
      if (p && p.then) p.then(() => { try { screen.orientation.lock("landscape").catch(() => {}); } catch (_) { /* */ } }).catch(() => {});
    } catch (_) { /* */ }
  });
  // iPhone: Safari can't make a page full screen, but a Home Screen web app opens full screen.
  if (ios && !standalone()) {
    let seen = false; try { seen = localStorage.getItem("wwj.a2hs") === "1"; } catch (_) { /* */ }
    if (!seen) {
      const card = document.createElement("div");
      card.id = "tc-a2hs"; card.hidden = true;
      card.innerHTML = `<div class="a2-head"><img class="a2-icon" src="data/icons/icon11-180.png" alt=""><div><b>Walk with Jesus</b><small>Play full screen</small></div></div>`
        + `<span>In Safari tap the <em>3 lines</em> left of the address (or <em>•••</em>), then <em>Share</em>, <em>View More</em>, <em>Add to Home Screen</em>. Start the game from its new icon.</span><button type="button">Got it</button>`;
      document.body.appendChild(card);
      card.querySelector("button").addEventListener("click", () => { card.remove(); try { localStorage.setItem("wwj.a2hs", "1"); } catch (_) { /* */ } });
      const show = () => { if (!card.isConnected) return; const t = document.querySelector("#title-screen"), c = document.querySelector("#wwj-chapters"); card.hidden = !((t && !t.hidden) || (c && !c.hidden)) || !!document.querySelector(".logo-loader"); requestAnimationFrame(() => setTimeout(show, 400)); };
      setTimeout(show, 1500);
    }
  }
  // no page zoom from pinches or double taps while playing
  document.addEventListener("gesturestart", (e) => e.preventDefault());
})();
