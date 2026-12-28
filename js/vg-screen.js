// The top of the game screen in clay (Bobby's pick, 2026-12-28: "just the clay"): a clay map top left, a clay menu top right,
// and nothing else over the village. The menu holds the time of day and the weather (told there, never chosen), pause, tasks, settings and the counts. The counts show beside it for a moment when one changes.
//
// The pieces are modeled and rendered in Blender (make_hud.py in the project files, living-nazareth/hud-clay), pictures in data/hud.
// It stands in for the counter pill, the round 📜 and the round pause and map buttons, reads the numbers they show and presses
// the same buttons they press, so keys and controllers are as before. While a village game is on (its own screen), it steps aside.
const VGScreen = (() => {
  if (typeof VG === "undefined" || typeof VGClock === "undefined") return {};
  let root = null, open = false, last = {}, drawer = false, countT = -1e9;          // drawer: the task list was open a moment ago (a press anywhere else already folds it)
  const pic = (n) => `data/hud/${n}.webp`, img = (n) => `<img src="${pic(n)}" alt="" draggable="false">`, $ = (s) => root.querySelector(s);

  const st = document.createElement("style");
  st.textContent = `
    body.sc-on #village-screen .vg-count, body.sc-on #tc .tc-pause, body.sc-on #tc .tc-map { display: none !important; }
    body.sc-on #village-screen .vh-btn { opacity: 0; pointer-events: none; }
    body.sc-on #village-screen .vg-area { top: 26px; left: 118px; } body.sc-on #village-screen .vg-fps { left: 26px !important; top: 92px !important; }
    /* the thumb controls stay light */
    body.sc-on #tc .tc-stick { background: none; border-width: 1.500px; border-color: rgba(255,250,240,.38); box-shadow: none; } body.sc-on #tc .tc-knob { background: rgba(255,250,240,.34); box-shadow: 0 1px 5px rgba(34,20,10,.25); }
    body.sc-on #tc .tc-btn { background: rgba(40,26,18,.2); border: 1.500px solid rgba(255,250,240,.55); box-shadow: none; } body.sc-on #tc .tc-btn.on { background: rgba(255,240,205,.4); }

    .sc { position: fixed; z-index: 62; pointer-events: none; --lift: drop-shadow(0 calc(2px * var(--u)) calc(3px * var(--u)) rgba(40,22,8,.5)); font: 900 calc(16px * var(--u))/1.1 Nunito, system-ui, sans-serif; color: #4a2c18; -webkit-user-select: none; user-select: none; }
    .sc[hidden], .sc [hidden] { display: none !important; } .sc img { display: block; -webkit-user-drag: none; } .sc i { font-style: normal; margin-right: 4px; color: #a8691c; }
    :where(.sc) button { all: unset; box-sizing: border-box; pointer-events: auto; cursor: pointer; color: inherit; touch-action: none; -webkit-tap-highlight-color: transparent; } .sc button:focus-visible { outline: 3px solid #fff3cc; outline-offset: 2px; border-radius: 14px; }
    .sc-b { position: absolute; top: calc(5px * var(--u)); width: calc(56px * var(--u)); height: calc(56px * var(--u)); display: grid; place-items: center; filter: var(--lift); transition: transform .09s; } .sc-b:active { transform: scale(.92); } .sc-map { left: calc(10px * var(--u)); } .sc-menu { right: calc(10px * var(--u)); }
    .sc-map img { width: 96%; } .sc-menu > img { width: 78%; } .sc-b em { position: absolute; right: 0; top: 0; min-width: calc(18px * var(--u)); height: calc(18px * var(--u)); box-sizing: border-box; padding: 0 calc(4px * var(--u)); border-radius: 99px; background: linear-gradient(#ffd978, #eda22c); box-shadow: inset 0 calc(-2px * var(--u)) 0 rgba(140,80,10,.35); color: #3a2414; font: 900 calc(11px * var(--u))/calc(17px * var(--u)) Nunito, sans-serif; text-align: center; }
    .sc-tray { position: absolute; right: calc(10px * var(--u)); top: calc(64px * var(--u)); width: calc(238px * var(--u)); padding: calc(13px * var(--u)) calc(17px * var(--u)) calc(21px * var(--u)); box-sizing: border-box; background: url(${pic("cardtray")}) center / 100% 100% no-repeat; pointer-events: auto; filter: var(--lift); animation: scIn .18s ease-out; } @keyframes scIn { from { opacity: 0; transform: translateY(-6px); } }
    .sc-sky { display: flex; align-items: center; gap: calc(10px * var(--u)); padding-bottom: calc(8px * var(--u)); margin-bottom: calc(3px * var(--u)); border-bottom: 2px solid rgba(74,44,24,.2); } .sc-sky img { width: calc(56px * var(--u)); height: calc(56px * var(--u)); } .sc-sky b { display: block; font: 400 calc(20px * var(--u))/1.05 "Lilita One", Nunito, sans-serif; } .sc-sky span { display: block; white-space: nowrap; margin-top: calc(3px * var(--u)); font: 800 calc(12px * var(--u))/1.2 Nunito, sans-serif; color: #7a5432; } .sc-sky strong { display: block; margin-top: calc(3px * var(--u)); font: 900 calc(14px * var(--u))/1.1 Nunito, sans-serif; }
    .sc-tray button { display: flex; align-items: center; gap: calc(12px * var(--u)); width: 100%; height: calc(46px * var(--u)); padding: 0 calc(8px * var(--u)); font: 900 calc(18px * var(--u))/1 Nunito, sans-serif; } .sc-tray button:active { opacity: .6; } .sc-tray button img { width: calc(35px * var(--u)); height: calc(35px * var(--u)); } .sc-tray button b { margin-left: auto; }
    .sc-nums { display: flex; justify-content: space-around; margin-top: calc(4px * var(--u)); padding-top: calc(9px * var(--u)); border-top: 2px solid rgba(74,44,24,.2); font-size: calc(14px * var(--u)); }
    .sc-nums span, .sc-toast span { display: flex; align-items: center; gap: calc(5px * var(--u)); } .sc-nums img, .sc-toast img { width: calc(20px * var(--u)); height: calc(20px * var(--u)); }
    .sc-toast { position: absolute; right: calc(76px * var(--u)); top: calc(24px * var(--u)); display: flex; gap: calc(11px * var(--u)); color: #fffaf0; font-size: calc(14px * var(--u)); text-shadow: 0 1px 2px rgba(34,20,10,.85), 0 0 9px rgba(34,20,10,.5); opacity: 0; transition: opacity .35s; } .sc-toast i { color: #ffdf8c; } .sc.count .sc-toast { opacity: 1; }`;
  document.head.append(st);

  const press = (n) => { Input.touchButton(n, true); setTimeout(() => Input.touchButton(n, false), 70); };
  const show = (on) => { open = on; $(".sc-tray").hidden = !on; $(".sc-menu img").src = pic(on ? "closel" : "menul"); $(".sc-menu").setAttribute("aria-expanded", on); if (on) draw(); };
  const DO = { pause: () => press("pause"), map: () => press("map"), menu: () => { Sound.sfx("move"); show(!open); },
    task: () => { const b = document.querySelector(".vh-btn"); if (b && !drawer) b.click(); drawer = false; },
    gear: () => { press("pause"); let n = 0; const t = setInterval(() => { const b = document.getElementById("vg-p-set"), p = document.getElementById("vg-pause"); if (p && !p.hidden) { b.click(); clearInterval(t); } else if (++n > 40) clearInterval(t); }, 50); } };
  function build() {
    root = Object.assign(document.createElement("div"), { className: "sc" });
    root.innerHTML = `<button type="button" class="sc-b sc-map" data-a="map" aria-label="Map">${img("map")}</button><div class="sc-toast"></div>
      <button type="button" class="sc-b sc-menu" data-a="menu" aria-label="Menu" aria-expanded="false">${img("menul")}<em hidden></em></button>
      <div class="sc-tray" hidden><div class="sc-sky" role="status"></div><button type="button" data-a="pause">${img("pause")}Pause</button><button type="button" data-a="task">${img("task")}Tasks<b></b></button><button type="button" data-a="gear">${img("gear")}Settings</button><div class="sc-nums"></div></div>`;
    document.body.append(root);
    const go = (a) => { if (open && a !== "menu") show(false); DO[a](); };
    root.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); const a = e.target.closest("[data-a]"); if (a) go(a.dataset.a); });
    root.addEventListener("click", (e) => { const a = e.detail === 0 && e.target.closest("[data-a]"); if (a) go(a.dataset.a); });
    document.addEventListener("pointerdown", (e) => { if (open && !e.target.closest(".sc")) show(false); }, true);
    for (const n of ["closel", "sun", "moon", "evening", "cloud", "cloudn", "wind", "gather", "rain", "after", "mist"]) new Image().src = pic(n);
  }
  // Settings > Graphics: which view the village is seen from (the still one from above, as the game opens, or behind Mary), and its comforts
  const mode = () => document.querySelectorAll("#sc-mode .vp-clay").forEach((b) => b.classList.toggle("on", b.dataset.v === VGFirst.S.mode));
  function rows() {
    const g = document.getElementById("vg-s-gx"); if (!g || typeof VGFirst === "undefined" || document.getElementById("sc-mode")) return;
    const row = (name, small, seg) => Object.assign(document.createElement("div"), { className: "vp-row", innerHTML: `<div><b>${name}</b><i>${small}</i></div>${seg}` });
    const w = row("View", "From above, or walk behind Mary", '<div class="vp-seg" id="sc-mode"><button type="button" class="vp-clay" data-v="classic">Classic</button><button type="button" class="vp-clay" data-v="behind">Behind Mary</button></div>');
    w.addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) { Sound.sfx("move"); VGFirst.setMode(b.dataset.v); mode(); } }); g.after(w);
    const r = row("View & comfort", "Turning speed, buttons on a phone", '<div class="vp-seg"><button type="button" class="vp-clay" id="sc-view">Open</button></div>'); r.querySelector("button").addEventListener("click", () => VGFirst.openPanel()); g.parentElement.append(r); mode();
  }
  const put = (k, sel, html) => { if (last[k] !== html) { last[k] = html; $(sel).innerHTML = html; } };
  // the hour as people say it today, beside the hour as the Gospels count it
  const plain = (h) => { const n = Math.round(h) % 24, t = n % 12 || 12; return n === 12 ? "About noon" : n === 0 ? "About midnight" : `About ${t} ${n < 12 ? "in the morning" : n < 17 ? "in the afternoon" : n < 21 ? "in the evening" : "at night"}`; };
  const SAY = { clear: "Sunny", wind: "Windy", cloud: "Some clouds", gather: "Rain clouds coming", rain: "Rain", after: "The rain has passed", mist: "Morning mist" };
  function sky() {
    const T = VGClock.now(), W = typeof VGWeather !== "undefined" && VGWeather.enabled ? VGWeather.S.kind : null, w = !SAY[W] || (T.night && W === "after") ? "clear" : W, dusk = T.phase === "dusk";
    const p = w !== "clear" ? (T.night && (w === "cloud" || w === "mist") ? "cloudn" : w) : T.night ? "moon" : dusk ? "evening" : "sun";
    return `${img(p)}<div><b>${T.name}</b><span>${plain(T.hour)}</span>${W ? `<strong>${w === "clear" && T.night ? "Clear and starry" : w === "clear" && dusk ? "Clear sunset" : SAY[w]}</strong>` : ""}</div>`;
  }
  function draw() {
    if (open) put("sky", ".sc-sky", sky());
    const v = (id) => ((document.getElementById(id) || {}).textContent || "").replace(/\s/g, ""), c = [["book", v("vg-pages")], ["task", v("vg-notes")], ["coin", (document.querySelector("#vg-coinbox b") || {}).textContent || "0"]].map(([i, t]) => `<span><img src="data/clay/${i}.webp?v=1" alt="">${t}</span>`).join("");
    if (last.n && last.n !== c) countT = performance.now(); put("n", ".sc-toast", c); put("n2", ".sc-nums", c);
    const b = document.querySelector(".vh-badge"), q = b && !b.hidden ? b.textContent : ""; if (last.q !== q) { last.q = q; const e = $(".sc-menu em"); e.hidden = !q; e.textContent = q; $(".sc-tray button b").textContent = q; }
  }
  setInterval(() => {
    const host = VG.isRunning() && VG.api.cur && VG.api.player && document.querySelector("#village-screen .vh"), scr = document.getElementById("village-screen"), on = !!host && getComputedStyle(host).visibility !== "hidden" && getComputedStyle(scr).display !== "none";
    document.body.classList.toggle("sc-on", on); if (!on) { if (root) { root.hidden = true; if (open) show(false); } return; } if (!root) { build(); rows(); }
    const busy = VG.api.locked() || !VG.api.ui.bubble.hidden || !VG.api.ui.map.hidden || !document.getElementById("vg-pause").hidden || document.body.classList.contains("vg-moment") || !!scr.querySelector(".vg-end:not([hidden]), .vg-hour");
    root.hidden = busy; if (busy) { if (open) show(false); mode(); return; }
    const r = document.getElementById("stage").getBoundingClientRect(), box = [r.left, r.top, r.width, r.height].map(Math.round).join(); if (last.box !== box) { last.box = box; root.style.setProperty("--u", Math.max(0.9, Math.min(1.6, r.height / 430)).toFixed(3)); Object.assign(root.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" }); }
    draw(); drawer = document.body.classList.contains("vh-open"); root.classList.toggle("count", drawer || performance.now() < countT + 4000);
  }, 100);
  return { get open() { return open; } };
})();
