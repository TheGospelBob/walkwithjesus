// A lighter game screen (mockup, Bobby 2026-12-27: "more transparent, less distracting, blended into the screen"; the pause,
// map and settings buttons were "bulky" and the top "too busy"). Bobby picked "corner" (2026-12-27); the other two stay reachable by VGScreen.set() until this goes into the game:
//
//   glass   thin white drawings straight on the picture, no boxes: pause and map left, the hour, the counts and tasks right
//   corner  two small things only: a menu button that opens into pause, map, tasks and settings, and one glass pill with the hour
//   clear   nothing while Mary walks but the sun on a hair-thin path; stand still or touch the top and the rest fades in
//
// It replaces the clay sign, the counter pill, the round 📜 and the three round buttons, and reads the same numbers they show.
// Like the view itself, this does nothing without ?view=. It shows indoors too.
const VGScreen = (() => {
  if (typeof VGFirst === "undefined" || !VGFirst.enabled) return {};
  const KIND = ["glass", "corner", "clear"]; let kind = "corner", root = null, open = false, stillT = 0, seenT = 0, last = {}, px = 0, pz = 0, py = 0, drawer = false, countT = -1e9;   // drawer: the task list was open a moment ago (a press anywhere else already folds it)

  const S = (d, extra = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
  const cloud = '<path d="M7 18a4 4 0 0 1 .3-8A5.500 5.500 0 0 1 18 9.500a4.300 4.300 0 0 1 0 8.500z"/>', small = '<path d="M6.500 15a3.600 3.600 0 0 1 .3-7.200A5 5 0 0 1 16.500 7.300a3.900 3.900 0 0 1 .5 7.700z"/>';
  const I = {
    pause: S('<path d="M9 6v12M15 6v12" stroke-width="2.6"/>'), menu: S('<path d="M5 8h14M5 12h14M5 16h14" stroke-width="2.1"/>'), close: S('<path d="M7 7l10 10M17 7L7 17"/>'),
    map: S('<path d="M4 7l5-2 6 2 5-2v12l-5 2-6-2-5 2zM9 5v12M15 7v12"/>'), task: S('<path d="M7 5h11v11a3 3 0 0 1-3 3H6a2 2 0 0 1-2-2v-1h8v1a2 2 0 0 0 3 1.700M7 5a2 2 0 0 0-2 2v6M10 9h5M10 12h5"/>'),
    gear: S('<circle cx="12" cy="12" r="3"/><path d="M12 4v2.500M12 17.500V20M4 12h2.500M17.500 12H20M6.300 6.300l1.800 1.800M15.900 15.900l1.800 1.800M17.700 6.300l-1.800 1.800M8.100 15.900l-1.800 1.800"/>'),
    clear: S('<circle cx="12" cy="12" r="4"/><path d="M12 3.500v2M12 18.500v2M3.500 12h2M18.500 12h2M6 6l1.400 1.400M16.600 16.600L18 18M18 6l-1.400 1.400M7.400 16.600L6 18"/>'), moon: S('<path d="M19 14.500A7.500 7.500 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z"/>'),
    wind: S('<path d="M3 9h10.500a2.500 2.500 0 1 0-2.500-2.500M3 13h15a2.700 2.700 0 1 1-2.700 2.700M3 17h7"/>'), gather: S(cloud), cloud: S(cloud), rain: S(small + '<path d="M8 18l-.8 2.500M12 18l-.8 2.500M16 18l-.8 2.500"/>'),
    after: S('<path d="M3.500 18a8.500 8.500 0 0 1 17 0M7 18a5 5 0 0 1 10 0"/>'), mist: S('<path d="M4 8h13M7 12h13M4 16h12"/>'), evening: S('<path d="M7 16a5 5 0 0 1 10 0M3 19.500h18M12 5v3M5.500 9l1.700 1.700M18.500 9l-1.700 1.700"/>'),
  };
  I.night = I.moon; I.then = S('<path d="M9 5l7 7-7 7" stroke-width="3"/>');

  const st = document.createElement("style");
  st.textContent = `
    body.sc-on .sky-sign, body.sc-on #village-screen .vg-count, body.sc-on #tc .tc-pause, body.sc-on #tc .tc-map, body.sc-on #tc .tc-gear, body.sc-on #tc .tc-view, body.sc-on .vf-open { display: none !important; }
    body.sc-on #village-screen .vh-btn { opacity: 0; pointer-events: none; }
    .sc { position: fixed; z-index: 62; pointer-events: none; color: #fffaf0; font: 800 13px/1 Nunito, system-ui, sans-serif; text-shadow: 0 1px 2px rgba(34,20,10,.75), 0 0 9px rgba(34,20,10,.4); transition: opacity .3s; -webkit-user-select: none; user-select: none; }
    .sc[hidden] { display: none; } .sc svg { display: block; filter: drop-shadow(0 1px 1.500px rgba(34,20,10,.7)); }
    .sc button { all: unset; box-sizing: border-box; pointer-events: auto; cursor: pointer; display: grid; place-items: center; width: 44px; height: 44px; color: inherit; touch-action: none; -webkit-tap-highlight-color: transparent; } .sc button:active { opacity: .55; } .sc button:focus-visible { outline: 2px solid #fff3d6; border-radius: 12px; }
    .sc button svg { width: 25px; height: 25px; }
    .sc-l, .sc-r { position: absolute; top: 4px; display: flex; align-items: center; transition: opacity .45s; } .sc-l { left: 6px; } .sc-r { right: 8px; gap: 14px; height: 44px; }
    .sc-sky { display: flex; align-items: center; gap: 7px; pointer-events: auto; height: 44px; white-space: nowrap; } .sc-sky svg { width: 21px; height: 21px; } .sc-sky .nx { display: flex; align-items: center; gap: 4px; opacity: .62; } .sc-sky .nx svg { width: 17px; height: 17px; } .sc-sky .nx svg:first-child { width: 9px; }
    .sc-n { display: flex; gap: 11px; opacity: .88; } .sc-n span { display: flex; gap: 4px; align-items: center; } .sc-n i { font-style: normal; color: #ffdf8c; font-size: 12px; }
    .sc-task { position: relative; } .sc-task em { position: absolute; right: 4px; top: 5px; min-width: 15px; height: 15px; box-sizing: border-box; border-radius: 8px; background: #f3d07a; color: #3a2414; font: 900 10px/15px Nunito, sans-serif; text-align: center; text-shadow: none; } .sc-task em[hidden] { display: none; }
    .sc .sc-path { position: absolute; left: 50%; top: 3px; width: 168px; height: 24px; margin-left: -84px; display: none; opacity: .8; } .sc .sc-menu, .sc-tray { display: none; }
    body.sc-on #village-screen .vg-area { top: 13px !important; left: 70px !important; } body.sc-on #village-screen:has(.vg-hour) .vg-area { opacity: 0 !important; }
    @media (max-height: 460px) { .vf-card { padding-top: 10px !important; padding-bottom: 12px !important; } .vf-card .vf-row { padding-top: 3px !important; padding-bottom: 3px !important; } }
    /* the thumb controls follow suit */
    body.sc-on #tc .tc-stick { background: none; border-width: 1.500px; border-color: rgba(255,250,240,.38); box-shadow: none; } body.sc-on #tc .tc-knob { background: rgba(255,250,240,.34); box-shadow: 0 1px 5px rgba(34,20,10,.25); } body.sc-on #tc .tc-stick:not(.live) { opacity: .5; }
    body.sc-on #tc .tc-btn { background: rgba(40,26,18,.2); border: 1.500px solid rgba(255,250,240,.55); box-shadow: none; } body.sc-on #tc .tc-btn.on { background: rgba(255,240,205,.4); }
    .sc-n { transition: opacity .35s; } .sc[data-k=glass]:not(.count) .sc-n { opacity: 0; } .sc[data-k=glass] .sc-r { gap: 10px; } .sc[data-k=glass] .sc-n { order: -1; margin-right: 8px; } .sc[data-k=glass] .w { display: none; } .sc[data-k=corner].count .sc-n { display: flex; order: -1; }
    /* corner */
    .sc[data-k=corner] button.sc-one, .sc[data-k=corner] .sc-n, .sc[data-k=corner] .sc-r > button.sc-task { display: none; }
    .sc[data-k=corner] button.sc-menu { display: grid; } .sc-menu > span { width: 34px; height: 34px; display: grid; place-items: center; border-radius: 50%; background: rgba(40,26,18,.26); border: 1px solid rgba(255,250,240,.34); position: relative; } .sc-menu svg { width: 20px !important; height: 20px !important; } .sc-menu em { position: absolute; right: -1px; top: -1px; width: 9px; height: 9px; border-radius: 50%; background: #f3d07a; } .sc-menu em[hidden] { display: none; }
    .sc[data-k=corner] .sc-sky { height: 32px; padding: 0 12px 0 9px; border-radius: 16px; background: rgba(40,26,18,.26); border: 1px solid rgba(255,250,240,.26); } .sc[data-k=corner] .sc-sky .w, .sc[data-k=corner] .sc-sky .nx { display: none; }
    .sc[data-k=corner].open .sc-tray { display: block; position: absolute; left: 8px; top: 48px; width: 178px; padding: 5px 4px 9px; border-radius: 16px; background: rgba(40,26,18,.58); border: 1px solid rgba(255,250,240,.24); pointer-events: auto; animation: scIn .16s ease-out; } @keyframes scIn { from { opacity: 0; } }
    .sc .sc-tray button { width: 100%; display: flex; align-items: center; gap: 12px; padding: 0 12px; font: 800 15px Nunito, sans-serif; } .sc-tray button svg { width: 21px; height: 21px; } .sc-tray button b { margin-left: auto; color: #f3d07a; } .sc-tray .sc-n2 { display: flex; justify-content: space-between; margin: 5px 12px 0; padding-top: 10px; border-top: 1px solid rgba(255,250,240,.2); } .sc-n2 i { font-style: normal; color: #ffdf8c; margin-right: 4px; }
    /* clear */
    .sc[data-k=clear] .sc-path { display: block; transition: opacity .45s; } .sc[data-k=clear].show .sc-path { opacity: 0; } .sc[data-k=clear] .sc-l, .sc[data-k=clear] .sc-r { opacity: 0; } .sc[data-k=clear].show .sc-l, .sc[data-k=clear].show .sc-r { opacity: 1; } .sc[data-k=clear]:not(.show) :is(button, .sc-sky) { pointer-events: none; }
    .sc-top { display: none; position: absolute; left: 0; right: 0; top: 0; height: 46px; } .sc[data-k=clear]:not(.show) .sc-top { display: block; pointer-events: auto; } body.sc-clear.sc-walk #tc.bh .tc-hop { opacity: .4; }`;
  document.head.append(st);

  const press = (n) => { Input.touchButton(n, true); setTimeout(() => Input.touchButton(n, false), 70); };
  const DO = { pause: () => press("pause"), map: () => press("map"), task: () => { const b = document.querySelector(".vh-btn"); if (b && !drawer) b.click(); drawer = false; }, gear: () => { press("pause"); let n = 0; const t = setInterval(() => { const b = document.getElementById("vg-p-set"), p = document.getElementById("vg-pause"); if (!p.hidden) { b.click(); clearInterval(t); } else if (++n > 40) clearInterval(t); }, 50); }, menu: () => { open = !open; root.classList.toggle("open", open); root.querySelector(".sc-menu span").firstElementChild.outerHTML = open ? I.close : I.menu; }, sky: () => VGWeather.pick() };
  function set(k) { kind = k; if (open) DO.menu(); seenT = performance.now(); last = {}; root.dataset.k = k; document.body.classList.toggle("sc-clear", k === "clear"); }
  function build() {
    root = Object.assign(document.createElement("div"), { className: "sc" });
    root.innerHTML = `<svg class="sc-path" viewBox="0 0 168 24"></svg><div class="sc-top"></div>
      <div class="sc-l"><button type="button" class="sc-menu" data-a="menu" aria-label="Menu"><span>${I.menu}<em hidden></em></span></button><button type="button" class="sc-one" data-a="pause" aria-label="Pause">${I.pause}</button><button type="button" class="sc-one" data-a="map" aria-label="Map">${I.map}</button></div>
      <div class="sc-r"><div class="sc-sky" data-a="sky" role="status"></div><div class="sc-n"></div><button type="button" class="sc-task" data-a="task" aria-label="Tasks">${I.task}<em></em></button></div>
      <div class="sc-tray"><button type="button" data-a="pause">${I.pause}Pause</button><button type="button" data-a="map">${I.map}Map</button><button type="button" data-a="task">${I.task}Tasks<b></b></button><button type="button" data-a="gear">${I.gear}Settings</button><div class="sc-n2"></div></div>`;
    document.body.append(root);
    root.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); if (e.target.classList.contains("sc-top")) { seenT = performance.now() + 2500; return; }
      const a = e.target.closest("[data-a]"); if (a) { if (open && a.dataset.a !== "menu") DO.menu(); DO[a.dataset.a](); } });
    root.addEventListener("click", (e) => { const a = e.detail === 0 && e.target.closest("button"); if (a) DO[a.dataset.a](); });
    document.addEventListener("pointerdown", (e) => { if (open && !e.target.closest(".sc")) DO.menu(); }, true);
    set(kind);
  }
  const put = (k, sel, html) => { if (last[k] !== html) { last[k] = html; root.querySelector(sel).innerHTML = html; } };
  function draw() {
    const T = VGThumbs.now(), W = VGWeather, night = T.night, k = night && W.S.kind === "after" ? "clear" : W.S.kind, ic = (q) => (night && (q === "clear") ? I.moon : I[q] || I.clear), n = W.S.auto ? W.next() : null;
    put("sky", ".sc-sky", `${ic(k)}<span>${T.name}</span><span class="w" style="opacity:.75">${VGThumbs.say(k, night)}</span>${n ? `<span class="nx">${I.then}${ic(n)}</span>` : ""}`);
    const v = (id) => ((document.getElementById(id) || {}).textContent || "").replace(/\s/g, ""), c = [["❖", v("vg-pages")], ["✦", v("vg-notes")], ["◉", (document.querySelector("#vg-coinbox b") || {}).textContent || "0"]].map(([i, t]) => `<span><i>${i}</i>${t}</span>`).join("");
    if (last.n && last.n !== c) countT = performance.now(); put("n", ".sc-n", c); put("n2", ".sc-n2", c);
    const b = document.querySelector(".vh-badge"), q = b && !b.hidden ? b.textContent : ""; if (last.q !== q) { last.q = q; for (const e of root.querySelectorAll(".sc-task em, .sc-menu em")) e.hidden = !q; root.querySelector(".sc-task em").textContent = q; root.querySelector(".sc-tray b").textContent = q; }
    if (kind === "clear") { const u = (((T.hour - 6) % 12) + 12) % 12 / 12, x = 10 + u * 148, y = 20 - Math.sin((x - 4) / 160 * Math.PI) * 14; put("path", ".sc-path", `<path d="M4 20Q84 -8 164 20" fill="none" stroke="#fffaf0" stroke-width="1.200" opacity=".65"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.500" fill="${night ? "#e9e4cf" : "#ffd879"}"/>`); }
  }
  // the view's own choices (turning, dark edges, classic view) move from the top of the screen into Settings > Graphics
  function entry() { const g = document.getElementById("vg-s-gx"); if (!g || document.getElementById("sc-view")) return; const r = document.createElement("div"); r.className = "vp-row"; r.innerHTML = `<div><b>View & comfort</b><i>Turning speed, buttons on a phone</i></div><div class="vp-seg"><button type="button" class="vp-clay" id="sc-view">Open</button></div>`; r.querySelector("button").addEventListener("click", () => VGFirst.openPanel()); g.parentElement.append(r);
    // which view the village is seen from: the still one from above (the game opens with it) or behind Mary
    const w = document.createElement("div"); w.className = "vp-row"; w.innerHTML = `<div><b>View</b><i>From above, or walk behind Mary</i></div><div class="vp-seg" id="sc-mode"><button type="button" class="vp-clay" data-v="classic">Classic</button><button type="button" class="vp-clay" data-v="behind">Behind Mary</button></div>`;
    w.addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) { Sound.sfx("move"); VGFirst.setMode(b.dataset.v); mode(); } }); g.after(w); mode(); }
  const mode = () => document.querySelectorAll("#sc-mode .vp-clay").forEach((b) => b.classList.toggle("on", b.dataset.v === VGFirst.S.mode));
  setInterval(() => {
    const A = VG.isRunning() && VG.api.cur && VG.api.player, host = document.querySelector(".vh"), on = !!(A && host); document.body.classList.toggle("sc-on", on);
    if (!on) { if (root) root.hidden = true; return; } if (!root) { build(); entry(); }
    const busy = VG.api.locked() || !VG.api.ui.bubble.hidden || !VG.api.ui.map.hidden || !document.getElementById("vg-pause").hidden || document.body.classList.contains("vg-moment") || !!document.querySelector("#village-screen.vg-cine"); root.hidden = busy; if (busy) { if (open) DO.menu(); mode(); return; }
    const r = document.getElementById("stage").getBoundingClientRect(), box = [r.left, r.top, r.width, r.height].map(Math.round).join(); if (last.box !== box) { last.box = box; Object.assign(root.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" }); }
    const p = VG.api.player, moved = Math.hypot(p.x - px, p.z - pz) > 0.02 || Math.abs(VGFirst.S.yaw - py) > 0.01, t = performance.now(); px = p.x; pz = p.z; py = VGFirst.S.yaw; if (moved) stillT = t;
    root.classList.toggle("show", t - stillT > 1100 || t < seenT + 1800); document.body.classList.toggle("sc-walk", moved); draw();
    drawer = document.body.classList.contains("vh-open"); root.classList.toggle("count", drawer || t < countT + 4000);
  }, 100);
  return { set, KIND, get kind() { return kind; } };
})();
