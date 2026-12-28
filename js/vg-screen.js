// The game screen in clay (mockup, Bobby 2026-12-28: map button top left, the weather sign top middle, the menu button top right,
// all in the game's clay style; a tap on the weather tells the weather and the time of day, and nobody can change it).
// Three designs to choose from, by VGScreen.set():
//
//   stone   smooth field stones with the clay pieces lying on them
//   wood    little wooden signs that hang from the top of the screen, like the village signposts
//   clay    nothing behind the pieces: only the clay map, sun and menu themselves
//
// The pieces are modeled and rendered in Blender (make_hud.py in the project files, living-nazareth/hud-clay), pictures in data/hud.
// It replaces the clay sign, the counter pill, the round 📜 and the three round buttons, and reads the same numbers they show.
// Like the view itself, this does nothing without ?view=. It shows indoors too.
const VGScreen = (() => {
  if (typeof VGFirst === "undefined" || !VGFirst.enabled) return {};
  const KIND = ["stone", "wood", "clay"], store = (v) => { try { if (v) localStorage.setItem("wwj.first.hud", v); return localStorage.getItem("wwj.first.hud"); } catch (e) { return null; } };
  let kind = KIND.includes(store()) ? store() : "wood", root = null, open = "", last = {}, drawer = false, countT = -1e9;          // open: "", "menu" or "sky"; drawer: the task list was open a moment ago (a press anywhere else already folds it)
  const pic = (n) => `data/hud/${n}.webp`, img = (n, c = "") => `<img src="${pic(n)}" alt="" draggable="false"${c ? ` class="${c}"` : ""}>`;

  const st = document.createElement("style");
  st.textContent = `
    body.sc-on .sky-sign, body.sc-on #village-screen .vg-count, body.sc-on #tc .tc-pause, body.sc-on #tc .tc-map, body.sc-on #tc .tc-gear, body.sc-on #tc .tc-view, body.sc-on .vf-open { display: none !important; }
    body.sc-on #village-screen .vh-btn { opacity: 0; pointer-events: none; }
    body.sc-on #village-screen .vg-area { top: 26px !important; left: 118px !important; } body.sc-on #village-screen:has(.vg-hour) .vg-area { opacity: 0 !important; }
    @media (max-height: 460px) { .vf-card { padding-top: 10px !important; padding-bottom: 12px !important; } .vf-card .vf-row { padding-top: 3px !important; padding-bottom: 3px !important; } }
    /* the thumb controls stay light */
    body.sc-on #tc .tc-stick { background: none; border-width: 1.500px; border-color: rgba(255,250,240,.38); box-shadow: none; } body.sc-on #tc .tc-knob { background: rgba(255,250,240,.34); box-shadow: 0 1px 5px rgba(34,20,10,.25); } body.sc-on #tc .tc-stick:not(.live) { opacity: .5; }
    body.sc-on #tc .tc-btn { background: rgba(40,26,18,.2); border: 1.500px solid rgba(255,250,240,.55); box-shadow: none; } body.sc-on #tc .tc-btn.on { background: rgba(255,240,205,.4); }

    .sc { position: fixed; z-index: 62; pointer-events: none; --ink: #4a2c18; --soft: #7a5432; --lift: drop-shadow(0 calc(2px * var(--u)) calc(3px * var(--u)) rgba(40,22,8,.45)); font: 900 calc(16px * var(--u))/1.1 Nunito, system-ui, sans-serif; color: var(--ink); -webkit-user-select: none; user-select: none; }
    .sc[hidden], .sc [hidden] { display: none !important; } .sc img { display: block; -webkit-user-drag: none; }
    :where(.sc) button { all: unset; box-sizing: border-box; pointer-events: auto; cursor: pointer; color: inherit; touch-action: none; -webkit-tap-highlight-color: transparent; }
    .sc button:focus-visible { outline: 3px solid #fff3cc; outline-offset: 2px; border-radius: 14px; }
    /* map left, sign middle, menu right */
    .sc-b, .sc-sign { position: absolute; display: grid; place-items: center; background: center / 100% 100% no-repeat; filter: var(--lift); transition: transform .09s; } .sc-b:active, .sc-sign:active { transform: scale(.94); }
    .sc-b { top: calc(5px * var(--u)); width: calc(58px * var(--u)); height: calc(58px * var(--u)); } .sc-map { left: calc(10px * var(--u)); } .sc-menu { right: calc(10px * var(--u)); }
    .sc-b > img { width: 64%; } .sc-b em { position: absolute; right: 2%; top: 4%; min-width: calc(18px * var(--u)); height: calc(18px * var(--u)); box-sizing: border-box; padding: 0 calc(4px * var(--u)); border-radius: 99px; background: linear-gradient(#ffd978, #eda22c); box-shadow: inset 0 calc(-2px * var(--u)) 0 rgba(140,80,10,.35); color: #3a2414; font: 900 calc(11px * var(--u))/calc(17px * var(--u)) Nunito, sans-serif; text-align: center; }
    .sc-sign { left: 50%; translate: -50% 0; grid-auto-flow: column; justify-content: center; gap: calc(7px * var(--u)); white-space: nowrap; top: calc(6px * var(--u)); width: calc(172px * var(--u)); height: calc(56px * var(--u)); }
    .sc-sign img { width: calc(38px * var(--u)); height: calc(38px * var(--u)); }
    /* the card under the sign, and the menu under its button */
    .sc-card, .sc-tray { position: absolute; background: center / 100% 100% no-repeat; pointer-events: auto; filter: var(--lift); animation: scIn .18s ease-out; box-sizing: border-box; } @keyframes scIn { from { opacity: 0; transform: translateY(-6px); } }
    .sc-card { left: 50%; margin-left: calc(-150px * var(--u)); width: calc(300px * var(--u)); height: calc(202px * var(--u)); top: calc(64px * var(--u)); padding: calc(20px * var(--u)) calc(26px * var(--u)); }
    .sc-now { display: flex; align-items: center; gap: calc(14px * var(--u)); } .sc-now > img { width: calc(74px * var(--u)); height: calc(74px * var(--u)); } .sc-now b { display: block; font: 400 calc(25px * var(--u))/1.05 "Lilita One", Nunito, sans-serif; } .sc-now span { display: block; margin-top: calc(4px * var(--u)); font: 800 calc(14px * var(--u))/1.2 Nunito, sans-serif; color: var(--soft); } .sc-now strong { display: block; margin-top: calc(6px * var(--u)); font: 900 calc(17px * var(--u))/1.1 Nunito, sans-serif; }
    .sc-arc { display: block; width: 100%; height: calc(58px * var(--u)); margin-top: calc(4px * var(--u)); overflow: visible; }
    .sc-x { position: absolute; right: calc(8px * var(--u)); top: calc(6px * var(--u)); width: calc(44px * var(--u)); height: calc(44px * var(--u)); display: grid !important; place-items: center; } .sc-x img { width: calc(26px * var(--u)); }
    .sc-tray { right: calc(10px * var(--u)); top: calc(66px * var(--u)); width: calc(196px * var(--u)); height: calc(214px * var(--u)); padding: calc(12px * var(--u)) calc(14px * var(--u)); }
    .sc-tray button { display: flex; align-items: center; gap: calc(12px * var(--u)); width: 100%; height: calc(50px * var(--u)); padding: 0 calc(6px * var(--u)); font: 900 calc(18px * var(--u))/1 Nunito, sans-serif; } .sc-tray button:active { opacity: .6; } .sc-tray button img { width: calc(36px * var(--u)); height: calc(36px * var(--u)); } .sc-tray button b { margin-left: auto; }
    .sc-nums { display: flex; justify-content: space-around; margin-top: calc(6px * var(--u)); padding-top: calc(8px * var(--u)); border-top: 2px solid color-mix(in srgb, var(--ink) 22%, transparent); font-size: calc(14px * var(--u)); } .sc i { font-style: normal; margin-right: 4px; color: #a8691c; }
    .sc-toast { position: absolute; right: calc(76px * var(--u)); top: calc(23px * var(--u)); display: flex; gap: calc(11px * var(--u)); color: #fffaf0; font-size: calc(14px * var(--u)); text-shadow: 0 1px 2px rgba(34,20,10,.85), 0 0 9px rgba(34,20,10,.5); opacity: 0; transition: opacity .35s; } .sc-toast i { color: #ffdf8c; } .sc.count .sc-toast { opacity: 1; }
    /* 1 stone */
    .sc[data-k=stone] .sc-b { background-image: url(${pic("stone")}); } .sc[data-k=stone] .sc-sign { background-image: url(${pic("stonewide")}); } .sc[data-k=stone] .sc-card { background-image: url(${pic("stonecard")}); } .sc[data-k=stone] .sc-tray { background-image: url(${pic("stonetray")}); }
    .sc[data-k=stone] .sc-b > img { width: 60%; }
    /* 2 wood: the ropes run up out of the picture */
    .sc[data-k=wood] { --cut: #fff0cf; } .sc[data-k=wood] .sc-b { top: calc(-9px * var(--u)); width: calc(62px * var(--u)); height: calc(70px * var(--u)); background-image: url(${pic("wood")}); padding-top: calc(17px * var(--u)); } .sc[data-k=wood] .sc-b > img { width: calc(39px * var(--u)); } .sc[data-k=wood] .sc-b em { top: 22%; right: -2%; }
    .sc[data-k=wood] .sc-sign { top: calc(-12px * var(--u)); width: calc(176px * var(--u)); height: calc(71px * var(--u)); padding-top: calc(20px * var(--u)); background-image: url(${pic("woodwide")}); } .sc[data-k=wood] :is(.sc-sign, .sc-card, .sc-tray) { color: var(--cut); --soft: #f3d5a4; text-shadow: 0 calc(1.500px * var(--u)) 0 rgba(60,28,8,.75); } .sc[data-k=wood] i { color: #ffd978; }
    .sc[data-k=wood] .sc-card { background-image: url(${pic("woodcard")}); height: calc(236px * var(--u)); top: calc(52px * var(--u)); padding-top: calc(48px * var(--u)); } .sc[data-k=wood] .sc-tray { background-image: url(${pic("woodtray")}); height: calc(232px * var(--u)); top: calc(56px * var(--u)); padding-top: calc(38px * var(--u)); } .sc[data-k=wood] .sc-arc { margin-top: calc(18px * var(--u)); } .sc[data-k=wood] .sc-nums { border-top-color: transparent; } .sc[data-k=wood] .sc-x { top: calc(34px * var(--u)); }
    /* 3 only the clay */
    .sc[data-k=clay] .sc-b { width: calc(54px * var(--u)); height: calc(54px * var(--u)); } .sc[data-k=clay] .sc-b > img { width: 96%; } .sc[data-k=clay] .sc-menu > img { width: 78%; }
    .sc[data-k=clay] .sc-sign { top: calc(3px * var(--u)); height: calc(58px * var(--u)); width: auto; padding: 0 calc(10px * var(--u)); color: #fff6e0; font: 400 calc(20px * var(--u))/1 "Lilita One", Nunito, sans-serif; text-shadow: 0 0 calc(3px * var(--u)) #4a2c18, 0 calc(1px * var(--u)) calc(2px * var(--u)) #4a2c18, 0 calc(2px * var(--u)) 0 #4a2c18; } .sc[data-k=clay] .sc-sign img { width: calc(52px * var(--u)); height: calc(52px * var(--u)); }
    .sc[data-k=clay] .sc-card { background-image: url(${pic("card")}); } .sc[data-k=clay] .sc-tray { background-image: url(${pic("cardtray")}); }`;
  document.head.append(st);

  // red clay is lost against wood and red earth: there the menu, the cross and the pause are cream and gold
  const tone = (n) => n + (kind === "wood" || (kind === "clay" && n === "menu") || (kind === "clay" && n === "close" && open !== "sky") ? "l" : "");
  const press = (n) => { Input.touchButton(n, true); setTimeout(() => Input.touchButton(n, false), 70); };
  const show = (w) => { open = open === w ? "" : w; root.querySelector(".sc-card").hidden = open !== "sky"; root.querySelector(".sc-tray").hidden = open !== "menu"; root.querySelector(".sc-menu").firstElementChild.src = pic(tone(open === "menu" ? "close" : "menu")); root.querySelector(".sc-tray [data-a=pause] img").src = pic(tone("pause")); root.querySelector(".sc-sign").setAttribute("aria-expanded", open === "sky"); };
  const DO = { pause: () => press("pause"), map: () => press("map"), menu: () => { Sound.sfx("move"); show("menu"); }, sky: () => { Sound.sfx("move"); show("sky"); }, task: () => { const b = document.querySelector(".vh-btn"); if (b && !drawer) b.click(); drawer = false; },
    gear: () => { press("pause"); let n = 0; const t = setInterval(() => { const b = document.getElementById("vg-p-set"), p = document.getElementById("vg-pause"); if (!p.hidden) { b.click(); clearInterval(t); } else if (++n > 40) clearInterval(t); }, 50); } };
  function set(k) { if (!KIND.includes(k)) return; kind = k; store(k); if (root) { root.dataset.k = k; last = { box: last.box }; show(open); } }
  function build() {
    root = Object.assign(document.createElement("div"), { className: "sc" });
    root.innerHTML = `<button type="button" class="sc-b sc-map" data-a="map" aria-label="Map">${img("map")}</button>
      <button type="button" class="sc-sign" data-a="sky"></button><div class="sc-toast"></div>
      <button type="button" class="sc-b sc-menu" data-a="menu" aria-label="Menu">${img("menu")}<em hidden></em></button>
      <div class="sc-card" role="status" hidden></div>
      <div class="sc-tray" hidden><button type="button" data-a="pause">${img("pause")}Pause</button><button type="button" data-a="task">${img("task")}Tasks<b></b></button><button type="button" data-a="gear">${img("gear")}Settings</button><div class="sc-nums"></div></div>`;
    document.body.append(root);
    const go = (a) => { if (open === "menu" && !["menu", "sky"].includes(a)) show("menu"); DO[a](); };
    root.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); const a = e.target.closest("[data-a]"); if (a) go(a.dataset.a); });
    root.addEventListener("click", (e) => { const a = e.detail === 0 && e.target.closest("[data-a]"); if (a) go(a.dataset.a); });
    document.addEventListener("pointerdown", (e) => { if (open === "menu" && !e.target.closest(".sc")) show("menu"); }, true);          // the weather card stays until it is closed by a button
    for (const n of ["close", "closel", "sun", "moon", "evening", "cloud", "cloudn", "wind", "rain", "gather", "after", "mist", kind === "stone" ? "stonecard" : kind === "wood" ? "woodcard" : "card"]) new Image().src = pic(n);
    set(kind);
  }
  const put = (k, sel, html) => { if (last[k] !== html) { last[k] = html; root.querySelector(sel).innerHTML = html; } };
  // the hour as people say it today, beside the hour as the Gospels count it
  const plain = (h) => { const n = Math.round(h) % 24, t = n % 12 || 12; return n === 12 ? "About noon" : n === 0 ? "About midnight" : `About ${t} ${n < 12 ? "in the morning" : n < 17 ? "in the afternoon" : n < 21 ? "in the evening" : "at night"}`; };
  function draw() {
    const T = VGThumbs.now(), night = T.night, w = night && VGWeather.S.kind === "after" ? "clear" : VGWeather.S.kind, say = w === "clear" && night ? "Clear and starry" : w === "clear" && T.phase === "dusk" ? "Clear sunset" : { clear: "Sunny", wind: "Windy", cloud: "Some clouds", gather: "Rain clouds coming", rain: "Rain", after: "The rain has passed", mist: "Morning mist" }[w] || "Sunny";
    const p = night ? { clear: "moon", cloud: "cloudn", mist: "cloudn" }[w] || w : T.phase === "dusk" && w === "clear" ? "evening" : { clear: "sun" }[w] || w, name = p in { sun: 1, moon: 1, evening: 1, cloud: 1, cloudn: 1, wind: 1, rain: 1, gather: 1, after: 1, mist: 1 } ? p : "sun";
    put("sky", ".sc-sign", `${img(name)}<span>${T.name}</span>`); const lab = `${T.name}. ${say}. Tap for more`; if (last.lab !== lab) { last.lab = lab; root.querySelector(".sc-sign").setAttribute("aria-label", lab); }
    if (open === "sky") {
      const u = Math.max(0.04, Math.min(0.96, night ? ((T.hour + 6) % 24) / 12 : (T.hour - 6) / 12)), a = Math.PI * (1 - u), x = 120 + Math.cos(a) * 104, y = 52 - Math.sin(a) * 40;
      put("card", ".sc-card", `<button type="button" class="sc-x" data-a="sky" aria-label="Close">${img(tone("close"))}</button><div class="sc-now">${img(name)}<div><b>${T.name}</b><span>${plain(T.hour)}</span><strong>${say}</strong></div></div>
        <svg class="sc-arc" viewBox="0 0 240 58"><path d="M16 52A104 40 0 0 1 224 52" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-dasharray=".1 9" opacity=".6"/><path d="M4 53H236" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".45"/><image href="${pic(night ? "moon" : "sun")}" x="${(x - 16).toFixed(1)}" y="${(y - 16).toFixed(1)}" width="32" height="32"/></svg>`);
    }
    const v = (id) => ((document.getElementById(id) || {}).textContent || "").replace(/\s/g, ""), c = [["❖", v("vg-pages")], ["✦", v("vg-notes")], ["◉", (document.querySelector("#vg-coinbox b") || {}).textContent || "0"]].map(([i, t]) => `<span><i>${i}</i>${t}</span>`).join("");
    if (last.n && last.n !== c) countT = performance.now(); put("n", ".sc-toast", c); put("n2", ".sc-nums", c);
    const b = document.querySelector(".vh-badge"), q = b && !b.hidden ? b.textContent : ""; if (last.q !== q) { last.q = q; const e = root.querySelector(".sc-menu em"); e.hidden = !q; e.textContent = q; root.querySelector(".sc-tray b").textContent = q; }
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
    const busy = VG.api.locked() || !VG.api.ui.bubble.hidden || !VG.api.ui.map.hidden || !document.getElementById("vg-pause").hidden || document.body.classList.contains("vg-moment") || !!document.querySelector("#village-screen.vg-cine"); root.hidden = busy; if (busy) { if (open) show(open); mode(); return; }
    const r = document.getElementById("stage").getBoundingClientRect(), box = [r.left, r.top, r.width, r.height].map(Math.round).join(); if (last.box !== box) { last.box = box; const u = Math.max(0.9, Math.min(1.6, r.height / 430)).toFixed(3); document.body.style.setProperty("--u", u); Object.assign(root.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" }); }
    draw(); drawer = document.body.classList.contains("vh-open"); root.classList.toggle("count", drawer || performance.now() < countT + 4000);
  }, 100);
  return { set, KIND, get kind() { return kind; } };
})();
