// Behind Mary on a phone (mockup, Bobby 2026-12-27): the right thumb turns the world now, so nothing may sit in its way.
//
//   - pause, map and settings move up to the top left corner
//   - ✋ comes up in the bottom right corner only when there is something to do; ⤒ is a small button above it
//   - a drag that starts on a button still turns the view, and the buttons fade while the thumb is turning
//   - "Just tap" (View & comfort): no buttons at all. A tap does what the prompt says, or hops when there is nothing to do
//
// And the sky sign at the top of the screen: the sun or moon on its way across, the hour, the weather now and what comes next.
// It only reads the clock (js/vg-clock.js, when it is there) and the weather (js/vg-weather.js); it changes neither.
// Like the view itself, this does nothing without ?view=.
const VGThumbs = (() => {
  if (typeof VGFirst === "undefined" || !VGFirst.enabled) return { on: () => false };
  const tc = document.getElementById("tc"), $ = (s) => tc && tc.querySelector(s);
  const on = () => VG.isRunning() && !!VG.api.cur && VGFirst.S.mode !== "classic" && VGFirst.on(VG.api.cur);
  const tapOnly = () => VGFirst.O.buttons === "tap";
  // something to do: a prompt over what Mary faces, words to move on, or a job on screen
  const todo = () => { const p = document.getElementById("vg-prompt"); return !!(p && !p.hidden) || !!document.querySelector("#vg-bubble:not([hidden]), #vg-narr:not([hidden]), #vg-note:not([hidden]), #st-dialog:not([hidden]), .vg-hour, .vg-mg"); };

  const st = document.createElement("style");
  st.textContent = `
    #tc.bh .tc-btn, #tc.bh .tc-sm { transition: transform .06s, background .06s, opacity .18s; }
    #tc.bh .tc-pause { right: auto; bottom: auto; left: calc(env(safe-area-inset-left, 0px) + 14px); top: calc(env(safe-area-inset-top, 0px) + 10px); }
    #tc.bh .tc-map { right: auto; bottom: auto; left: calc(env(safe-area-inset-left, 0px) + 66px); top: calc(env(safe-area-inset-top, 0px) + 10px); }
    #tc.bh .tc-gear { left: calc(env(safe-area-inset-left, 0px) + 118px); top: calc(env(safe-area-inset-top, 0px) + 10px); }
    #tc .tc-gear { display: none; font-size: 21px; } #tc.bh .tc-gear { display: grid; } #tc.bh[data-mode=map] .tc-gear { display: none; }
    #tc.bh .tc-view { display: none; }
    #tc.bh .tc-act { right: calc(env(safe-area-inset-right, 0px) + 18px); bottom: calc(env(safe-area-inset-bottom, 0px) + 18px); width: 76px; height: 76px; }
    #tc.bh .tc-act.rest { opacity: 0; transform: scale(.6); pointer-events: none; }
    #tc.bh .tc-hop { right: calc(env(safe-area-inset-right, 0px) + 28px); bottom: calc(env(safe-area-inset-bottom, 0px) + 106px); width: 56px; height: 56px; opacity: .8; }
    #tc.bh .tc-hop span { font-size: 22px; } #tc.bh .tc-hop small { font-size: 9px; }
    #tc.bh.turning .tc-btn { opacity: .22; } #tc.bh.turning .tc-act.rest { opacity: 0; }
    #tc.bh.tap .tc-btn { display: none; }
    #tc .tc-tip { position: absolute; right: 12%; bottom: 40%; padding: 9px 16px; border-radius: 99px; background: rgba(38,24,18,.78); color: #ffeccb; font: 800 14px Nunito, system-ui, sans-serif; opacity: 0; transition: opacity .4s; pointer-events: none; } #tc .tc-tip.on { opacity: 1; }
    body.bh-touch .vf-open { display: none !important; }
    body.bh-touch .vg-area { top: 88px !important; }
    body.bh-touch .vf-row:has([data-k=step]) { display: none; }
    .sky-sign { position: absolute; left: 47%; top: 10px; transform: translateX(-50%); z-index: 11; display: flex; align-items: center; gap: 10px; height: 50px; padding: 0 14px 0 8px; box-sizing: border-box; border-radius: 26px; cursor: default;
      background: linear-gradient(#f7ecd4, #e9d6ae); border: 2px solid #b0814e; box-shadow: 0 3px 0 #8a5e36, 0 6px 14px rgba(0,0,0,.3); color: #4a2e1a; font-family: Nunito, system-ui, sans-serif; white-space: nowrap; }
    .sky-sign[hidden] { display: none; } .sky-sign svg { display: block; } .sky-sign .dial { width: 66px; height: 40px; }
    .sky-sign b { display: block; font: 900 16px/1.15 Nunito, sans-serif; } .sky-sign small { display: block; font: 800 12.5px/1.15 Nunito, sans-serif; color: #7a5228; }
    .sky-sign .now { width: 34px; height: 34px; } .sky-sign .nx { display: flex; align-items: center; gap: 5px; padding-left: 10px; border-left: 2px solid rgba(160,102,30,.28); } .sky-sign .nx[hidden] { display: none; }
    .sky-sign .nx svg { width: 24px; height: 24px; } .sky-sign .nx span { font: 800 11px/1 Nunito, sans-serif; color: #7a5228; }`;
  document.head.append(st);

  // ---------------------------------------------------------------- the buttons
  let tip = null, tipped = false, turnT = 0;
  if (tc) {
    const gear = Object.assign(document.createElement("div"), { className: "tc-sm tc-gear", textContent: "⚙️" }); gear.setAttribute("aria-label", "View and comfort");
    gear.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); VGFirst.openPanel(); }); tc.append(gear);
    tip = Object.assign(document.createElement("div"), { className: "tc-tip", textContent: "Drag here to look around" }); tc.append(tip);
    // a drag that starts on ✋ or ⤒ turns the view too
    for (const el of [$(".tc-act"), $(".tc-hop")]) {
      let id = null, x = 0, y = 0, far = 0;
      el.addEventListener("pointerdown", (e) => { if (!on()) return; id = e.pointerId; x = e.clientX; y = e.clientY; far = 0; });
      el.addEventListener("pointermove", (e) => { if (e.pointerId !== id) return; const dx = e.clientX - x, dy = e.clientY - y; x = e.clientX; y = e.clientY; far += Math.hypot(dx, dy); if (far > 14) VGFirst.look(dx, dy, true); });
      for (const n of ["pointerup", "pointercancel"]) el.addEventListener(n, (e) => { if (e.pointerId === id) id = null; });
    }
  }
  // a quick tap on the right side (from vg-first): what the prompt says, or a hop in "Just tap"
  const tap = () => (tapOnly() && on() && !todo() ? "hop" : "act");

  // ---------------------------------------------------------------- the sky sign
  const ln = 'stroke="#5a3820" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';
  const cloud = (x, y, k, c) => `<path transform="translate(${x} ${y}) scale(${k})" d="M6 20a5.5 5.5 0 0 1 .6-11A7.5 7.5 0 0 1 21 8.500a6 6 0 0 1 1 11.500z" fill="${c}" ${ln}/>`;
  const sun = (x, y, r) => `<g ${ln}>${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<path d="M${(x + Math.cos(a) * (r + 2.5)).toFixed(1)} ${(y + Math.sin(a) * (r + 2.5)).toFixed(1)}L${(x + Math.cos(a) * (r + 5)).toFixed(1)} ${(y + Math.sin(a) * (r + 5)).toFixed(1)}" stroke="#c9851c" stroke-width="2.4"/>`; }).join("")}<circle cx="${x}" cy="${y}" r="${r}" fill="#f6c344"/></g>`;
  const moon = '<path d="M20 5a11 11 0 1 0 7 17A10 10 0 0 1 20 5z" fill="#f3e3b0" ' + ln + "/>";
  const svg = (s) => `<svg viewBox="0 0 32 32">${s}</svg>`;
  const ICON = {
    clear: svg(sun(16, 16, 7)), clearN: svg(moon),
    wind: svg(`<g fill="none" stroke="#6f8fae" stroke-width="3" stroke-linecap="round"><path d="M3 12h16a4 4 0 1 0-4-4"/><path d="M3 18h22a4 4 0 1 1-4 4"/><path d="M5 24h9"/></g>`),
    gather: svg(sun(21, 11, 5) + cloud(1, 6, 1, "#e6e2da")),
    cloud: svg(sun(21, 11, 5) + cloud(1, 6, 1, "#f4f0e6")),
    rain: svg(cloud(2, 0, 1.05, "#a9b7c6") + '<g stroke="#4f86b8" stroke-width="2.8" stroke-linecap="round"><path d="M10 25l-1.500 4M17 25l-1.500 4M24 25l-1.500 4"/></g>'),
    after: svg('<g fill="none" stroke-width="3"><path d="M4 26a12 12 0 0 1 24 0" stroke="#d8705a"/><path d="M7 26a9 9 0 0 1 18 0" stroke="#efb63e"/><path d="M10 26a6 6 0 0 1 12 0" stroke="#7fae5a"/><path d="M13 26a3 3 0 0 1 6 0" stroke="#6d8fc4"/></g>'),
    evening: svg('<path d="M7 23a9 9 0 0 1 18 0z" fill="#ef8a4e" ' + ln + '/><g stroke="#c9651c" stroke-width="2.4" stroke-linecap="round"><path d="M3 27h26M16 6v4M5 12l3 3M27 12l-3 3"/></g>'), night: svg(moon),
    mist: svg('<g stroke="#b3a68e" stroke-width="3.2" stroke-linecap="round"><path d="M5 9h18M9 15h18M4 21h20M10 27h14"/></g>'),
  };
  const SAY = { clear: "Fair", wind: "Windy", gather: "Clouds in the west", cloud: "Cloudy", rain: "Rain", after: "Clearing up", mist: "Mist", evening: "Fair", night: "Clear" };
  const FALL = { morning: [8, "Morning"], day: [10, "Day"], noon: [12, "Midday"], afternoon: [15, "Afternoon"], dusk: [18, "Evening"], night: [22, "Night"] };
  const now = () => { if (typeof VGClock !== "undefined") return VGClock.now(); const [hour, name] = FALL[VG.lightNow()] || FALL.morning; return { hour, name, night: VG.lightNow() === "night" }; };
  let sign = null, last = "";
  // the sun climbs from the left at six and sets on the right at six; then the moon takes the same road
  function dial(h, night) {
    const u = (((h - 6) % 12) + 12) % 12 / 12, a = Math.PI * (1 - (0.06 + u * 0.88)), x = 33 + Math.cos(a) * 25, y = 33 - Math.sin(a) * 23;
    return `<svg class="dial" viewBox="0 0 66 40"><path d="M4 34a29 29 0 0 1 58 0z" fill="${night ? "#37457c" : h >= 16.500 || h < 6.500 ? "#eeb08c" : "#a9cfe8"}" ${ln}/><path d="M8 33a25 23 0 0 1 50 0" fill="none" stroke="${night ? "#8f9bd0" : "#fff6e0"}" stroke-width="1.5" stroke-dasharray="2 3"/>${night ? '<g fill="#f3e3b0"><circle cx="24" cy="22" r="1"/><circle cx="41" cy="26" r="1"/><circle cx="34" cy="17" r="1"/></g>' : ""}
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${night ? "#f3e3b0" : "#f6c344"}" ${ln}/><path d="M2 35.500q9-6 17-2.500t17-1 28 3.500z" fill="#9aa565" ${ln}/></svg>`;
  }
  function draw() {
    const host = document.querySelector("#village-screen .vh"); if (!host) return;
    if (!sign) { sign = Object.assign(document.createElement("div"), { className: "sky-sign" }); sign.setAttribute("role", "status"); host.append(sign); sign.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); VGWeather.pick(); }); }
    sign.hidden = !!VG.api.cur.interior || VG.api.locked() || !VG.api.ui.bubble.hidden; if (sign.hidden) return;
    const t = now(), W = VGWeather, k = t.night && W.S.kind === "after" ? "clear" : SAY[W.S.kind] ? W.S.kind : "clear", n = W.S.auto ? W.next() : null, nk = n && SAY[n] ? n : n ? "clear" : null, h = Math.round(t.hour * 4) / 4, key = [k, nk, h, t.name, t.night].join();
    if (key === last) return; last = key; const ic = (q) => (q === "clear" && t.night ? ICON.clearN : ICON[q]);
    sign.setAttribute("aria-label", `${t.name}. ${SAY[k]}.${nk ? ` Next: ${SAY[nk]}.` : ""}`);
    sign.innerHTML = `${dial(h, t.night)}<div><b></b><small></small></div><div class="now">${ic(k)}</div>${nk ? `<div class="nx"><span>next</span>${ic(nk)}</div>` : ""}`;
    sign.querySelector("b").textContent = t.name; sign.querySelector("small").textContent = k === "clear" && t.night ? "Clear" : SAY[k];
  }

  let yaw = 0, pitch = 0;
  setInterval(() => {
    if (!VG.isRunning() || !VG.api.cur) return;
    draw(); if (!tc) return;
    const b = on(), touch = Input.device() === "touch"; tc.classList.toggle("bh", b); tc.classList.toggle("tap", b && tapOnly()); document.body.classList.toggle("bh-touch", b && touch);
    $(".tc-act").classList.toggle("rest", b && !todo());
    const S = VGFirst.S, moved = Math.abs(S.yaw - yaw) + Math.abs(S.pitch - pitch); yaw = S.yaw; pitch = S.pitch;
    if (moved > 0.012) { turnT = performance.now(); tipped = true; } tc.classList.toggle("turning", b && performance.now() - turnT < 260);
    tip.classList.toggle("on", b && touch && !tipped && Input.playing() && !VG.api.locked());
  }, 90);
  return { on, tap, todo, now, say: (k, night) => (k === "clear" && night ? "Clear" : SAY[k] || SAY.clear) };
})();
