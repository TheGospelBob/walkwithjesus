// Chapter close and credits for the village chapters (Bobby, 2026-12-12).
//
//   VGEnding.close(api, o)    the clay "Chapter complete" screen over the live village:
//                             the chapter's Scripture (read aloud by the chosen narrator),
//                             what was collected and how much is left, Back to village, Continue.
//   VGEnding.credits(api, o)  the credits roll: the camera visits people at work around the
//                             real, running village while the credits scroll up on the right.
//
// o = { no, title, place, passage: "Luke 1:26-38", pages: [{ ref, hint }], got: Set of page
//       indexes found, stats: [{ label, n, of, icon }], coins, items: [{ icon, name, have }],
//       onBack(), onTitle(), onNext() (optional, when another chapter is unlocked) }
//
// Text shown here that is not Scripture or a credit (the kicker lines, "Thank you for playing",
// the closing line about Mary's journey) was written for the game.
const VGEnding = (() => {
  const CREDITS_SONG = "data/audio/music/credits.mp3?v=1";
  const TR = "kjv";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ICON = {
    play: '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" fill="#fff4cc" stroke="#8a5a18" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    home: '<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9H4z" fill="#e8b08a" stroke="#3b2a1c" stroke-width="1.6" stroke-linejoin="round"/><path d="M10 20v-5h4v5" fill="#8d5730" stroke="#3b2a1c" stroke-width="1.4"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1z" fill="#fbf2de" stroke="#3b2a1c" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 6v14" stroke="#3b2a1c" stroke-width="1.4"/></svg>',
    speak: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#f0a828" stroke="#3b2a1c" stroke-width="1.5" stroke-linejoin="round"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="#3b2a1c" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
    stop: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2" fill="#e05a3a" stroke="#3b2a1c" stroke-width="1.5"/></svg>',
    title: '<svg viewBox="0 0 24 24"><path d="M5 21V4" stroke="#3b2a1c" stroke-width="2" stroke-linecap="round"/><path d="M5 4.5h12l-2.5 4 2.5 4H5z" fill="#f0c75e" stroke="#3b2a1c" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  };

  // ---------------------------------------------------------------- shared bits
  function narratorName() {
    try {
      const want = Settings.get(`narrator.${TR}`) || Narration.defaultId(TR);
      const n = Narration.narrators(TR).find((x) => x.id === want);
      return n ? n.name : "Hope";
    } catch (e) { return "Hope"; }
  }
  // "Luke 1:26-29" -> { chapter: "Luke 1", from: 26, to: 29 }
  function seg(ref) { const m = /^(.+ \d+):(\d+)(?:-(\d+))?$/.exec(ref); return m ? { chapter: m[1], from: +m[2], to: +(m[3] || m[2]) } : null; }
  function percent(stats) {
    const list = stats.filter((s) => s.of > 0);
    return list.length ? Math.round(100 * list.reduce((a, s) => a + Math.min(1, s.n / s.of), 0) / list.length) : 100;
  }
  // a slow drift over the village while the close screen is up
  function vista(api, from) {
    const shot = { x: 48, y: 1.5, z: 38, ox: 0, oy: 15, oz: 22 };
    api.cine(shot);
    let t = 0, live = true;
    (async () => { while (live && api.locked()) { const dt = await api.frame(); t += dt; const a = -0.25 + Math.sin(t * 0.05) * 0.18; shot.x = 48 + Math.sin(t * 0.04) * 3; shot.ox = Math.sin(a) * 26; shot.oz = Math.cos(a) * 26; } })();
    return () => { live = false; };
  }

  // ---------------------------------------------------------------- the chapter close screen
  function close(api, o) {
    const old = document.getElementById("vg-close"); if (old) old.remove();
    if (!api.locked()) api.lock(true);          // leaving the village already locked her
    const hideHero = () => { if (api.player.mesh) api.player.mesh.visible = false; };
    hideHero();
    const stopVista = vista(api);
    const stats = (o.stats || []).filter((x) => x.of > 0), pct = percent(stats);
    const el = document.createElement("div"); el.className = "vg-close"; el.id = "vg-close"; el.setAttribute("data-tabs", "");
    // scripture: the chapter's verses, with each page the player found in full and the rest locked
    let verses = "";
    o.pages.forEach((pg, i) => {
      if (!o.got.has(i)) { verses += `<div class="vc-lock"><b>${esc(pg.ref)}</b><span>Page not found yet. ${esc(pg.hint || "")}</span></div>`; return; }
      let vs = []; try { vs = Bible.passage(pg.ref); } catch (e) { vs = []; }
      verses += `<div class="vc-page"><div class="vc-pref">❖ ${esc(pg.ref)}</div>` + vs.map((v) => `<p data-k="${esc(v.ref)}"><sup>${esc(v.ref.split(":")[1])}</sup>${esc(v.text)}</p>`).join("") + "</div>";
    });
    const found = o.pages.filter((p, i) => o.got.has(i)).length;
    const trName = (() => { try { return Bible.current().id === "kjv" ? "King James Version" : Bible.current().name || ""; } catch (e) { return ""; } })();
    const rows = stats.map((s) => `<div class="vc-st${s.n >= s.of ? " full" : ""}"><span class="ic">${s.icon || "•"}</span><span class="lb">${esc(s.label)}</span><span class="n">${s.n} / ${s.of}</span><i><em style="width:${Math.round(100 * Math.min(1, s.n / Math.max(1, s.of)))}%"></em></i></div>`).join("");
    const items = (o.items || []).map((it) => `<span class="vc-it${it.have ? "" : " no"}" title="${esc(it.name)}">${it.icon}</span>`).join("");
    el.innerHTML = `<div class="vp-dim"></div>
      <div class="vp-rail">
        <div class="vc-sign"><small>Chapter ${o.no || 1} complete</small><b>${esc(o.title)}</b></div>
        <button type="button" class="vp-clay vp-gold" data-a="next"><span class="vp-ico">${ICON.play}</span>Continue</button>
        <button type="button" class="vp-clay" data-a="read"><span class="vp-ico">${ICON.speak}</span><span class="vc-rl">Read it to me</span></button>
        <button type="button" class="vp-clay" data-a="back"><span class="vp-ico">${ICON.home}</span>Back to village</button>
        <button type="button" class="vp-clay vp-quit" data-a="title"><span class="vp-ico">${ICON.title}</span>Back to title</button>
      </div>
      <div class="vp-main">
        <div class="vp-tabs" role="tablist"><button type="button" class="vp-clay vp-tab" role="tab" data-tab="sc">${esc(o.passage.replace(/:.*/, ""))}</button><button type="button" class="vp-clay vp-tab" role="tab" data-tab="nz">Your ${esc(o.place || "village")}</button></div>
        <div class="vp-card">
          <div class="vp-pane" data-pane="sc"><div class="vc-sh"><div><h4>${esc(o.passage)}</h4><i>${esc(trName)} · ${found} of ${o.pages.length} pages found · read by <b class="vc-nar">${esc(narratorName())}</b></i></div></div><div class="vc-verses" data-scroll tabindex="-1">${verses}</div></div>
          <div class="vp-pane" data-pane="nz"><div class="vc-nz">
            <div class="vc-ring" style="--p:${pct}"><div><b>${pct}%</b><span>complete</span></div></div>
            <div class="vc-left">${pct >= 100 ? "You found everything in " + esc(o.place || "the village") + "!" : `<b>${100 - pct}%</b> of ${esc(o.place || "the village")} left to find`}</div>
            <div class="vc-coins"><span>◉</span> ${o.coins || 0} coins</div>
            <div class="vc-items">${items}</div>
            <div class="vc-stats">${rows}</div>
          </div></div>
        </div>
      </div>`;
    api.ui.screen.appendChild(el);
    api.ui.screen.classList.add("vg-cine");
    // tabs (click, LB/RB)
    const tabs = [...el.querySelectorAll(".vp-tab")], panes = [...el.querySelectorAll(".vp-pane")];
    let tab = 0;
    const show = (i) => { tab = (i + tabs.length) % tabs.length; tabs.forEach((b, k) => b.setAttribute("aria-selected", k === tab)); panes.forEach((p, k) => p.classList.toggle("on", k === tab)); };
    tabs.forEach((b, i) => (b.onclick = () => { show(i); Sound.sfx("select"); }));
    el.addEventListener("tabpage", (e) => { show(tab + e.detail); Sound.sfx("select"); });
    show(0);
    // read aloud: the pages found, in the narrator chosen in Options, following along verse by verse
    const rl = el.querySelector(".vc-rl"), rb = el.querySelector('[data-a="read"] .vp-ico');
    const segs = o.pages.map((p, i) => (o.got.has(i) ? seg(p.ref) : null)).filter(Boolean);
    const setReading = (on) => { rl.textContent = on ? "Stop reading" : "Read it to me"; rb.innerHTML = on ? ICON.stop : ICON.speak; if (!on) el.querySelectorAll(".vc-verses p.on").forEach((p) => p.classList.remove("on")); };
    const read = () => {
      if (Narration.active()) { Narration.stop(); setReading(false); return; }
      if (!segs.length) { api.flash("Find a page of the account to hear it read.", 3); return; }
      show(0);
      const go = () => {
        const ok = Narration.playList(TR, segs, {
          narrator: Settings.get(`narrator.${TR}`), volume: 1,
          onVerse(k) { el.querySelectorAll(".vc-verses p.on").forEach((p) => p.classList.remove("on")); const p = el.querySelector(`.vc-verses p[data-k="${k}"]`); if (p) { p.classList.add("on"); p.scrollIntoView({ block: "center", behavior: "smooth" }); } },
          onEnd() { setReading(false); },
        });
        setReading(!!ok);
      };
      Narration.load().then(go).catch(() => api.flash("The narration couldn't load.", 3));
    };
    const done = (fn) => { Narration.stop(); document.removeEventListener("keydown", onKey, true); stopVista(); el.remove(); fn(); };
    const act = {
      read,
      next: () => done(() => credits(api, o)),
      back: () => done(() => { api.ui.screen.classList.remove("vg-cine"); if (api.player.mesh) api.player.mesh.visible = true; api.cine(null); api.lock(false); o.onBack && o.onBack(); }),
      title: () => done(() => { api.ui.screen.classList.remove("vg-cine"); o.onTitle && o.onTitle(); }),
    };
    el.querySelectorAll("[data-a]").forEach((b) => (b.onclick = () => { Sound.sfx("select"); act[b.dataset.a](); }));
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); if (Narration.active()) { Narration.stop(); setReading(false); } } };
    document.addEventListener("keydown", onKey, true);
    api.fade(false, 900);
    setTimeout(() => { const b = el.querySelector('[data-a="next"]'); if (b) b.focus(); }, 60);
    if (Settings.get("autoRead") === "on") setTimeout(read, 900);
  }

  // ---------------------------------------------------------------- the credits
  // The credits are facts about who made what (see data/audio/CREDITS.md and the README).
  const CREDITS = [
    { logo: true },
    { h: "Chapter 1", l: ["Highly Favoured", "Luke 1:26-38"] },
    { h: "Created by", big: "Bobby Kraft", l: ["a.k.a. Gospel Bob"] },
    { h: "Game concept and direction", l: ["Bobby Kraft"] },
    { h: "Concept art and character designs", l: ["Bobby Kraft"] },
    { h: "3D models", l: ["Bobby Kraft, made in Tripo3D", "Prepared, rigged and animated in Blender"] },
    { h: "Music", l: ["“Walk with Jesus — Main Title Theme”", "“Walk with Jesus — Main Menu”", "“Morning in Nazareth”", "by Bobby Kraft, made with Suno"] },
    { h: "Scripture", l: ["The Holy Bible", "King James Version", "(public domain)"] },
    { h: "Narration", l: ["Hope, Emma, George and Michael", "Kokoro-82M text to speech by hexgrad", "(Apache License 2.0)"] },
    { h: "Programming", l: ["Claude, by Anthropic", "working with Bobby Kraft"] },
    { h: "Built with", l: ["three.js (MIT License)", "Blender", "Sentry for crash reports"] },
    { h: "Fonts", l: ["Nunito, Cinzel and Lilita One", "(SIL Open Font License)"] },
    { h: "Testing", l: ["Bobby Kraft"] },
    { verse: "And Mary arose in those days, and went into the hill country with haste, into a city of Juda.", ref: "Luke 1:39" },
  ];
  // who the camera visits, in order (names of villagers in the game); a shot whose person isn't found uses its spot
  const SHOTS = [
    { at: [48, 34], d: 34, h: 24, a0: -0.35, a1: 0.25, wide: true, cap: "Nazareth" },
    { who: "Water carrier", at: [49.5, 37] },
    { who: "Sweeper", at: [55.6, 34] },
    { who: "Bread seller", d: 12, h: 7.5, at: [63, 44] },
    { who: "Potter's wife", d: 12, h: 7.5, at: [68, 42] },
    { who: "Wool seller", d: 12, h: 7.5, at: [66, 44] },
    { who: "Shepherd boy", at: [84, 36] },
    { who: "Farmer", at: [16.2, 49] },
    { who: "Vine dresser", at: [48, 10] },
    { who: "Child", at: [44, 40] },
    { who: "Basket carrier", at: [52, 46] },
    { who: "Old man", at: [62, 25] },
    { at: [15, 61], d: 16, h: 9, cap: "Olive Grove" },
    { at: [48, 40], d: 40, h: 30, a0: 0.3, a1: -0.15, wide: true, cap: "Nazareth", last: true },
  ];
  function areaAt(x, z) {
    try {
      const list = (typeof NazWorld !== "undefined" && NazWorld.L.areas || []).slice().sort((a, c) => (a.x1 - a.x0) * (a.z1 - a.z0) - (c.x1 - c.x0) * (c.z1 - c.z0));
      const a = list.find((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
      return a ? a.name : "Nazareth";
    } catch (e) { return "Nazareth"; }
  }
  function credits(api, o) {
    api.ui.screen.classList.add("vg-cine");
    if (api.player.mesh) api.player.mesh.visible = false;
    if (Sound.track) Sound.track(CREDITS_SONG);
    const el = document.createElement("div"); el.className = "vg-credits"; el.id = "vg-credits";
    const roll = CREDITS.map((c) => {
      if (c.logo) return '<div class="cr-logo"><small>Walk with</small><b>Jesus</b></div>';
      if (c.verse) return `<div class="cr-verse"><p>${esc(c.verse)}</p><cite>${esc(c.ref)}</cite></div>`;
      return `<div class="cr-blk"><h5>${esc(c.h)}</h5>${c.big ? `<div class="big">${esc(c.big)}</div>` : ""}${c.l.map((x) => `<p>${esc(x)}</p>`).join("")}</div>`;
    }).join("");
    el.innerHTML = `<div class="cr-bar t"></div><div class="cr-bar b"></div><div class="cr-side"><div class="cr-roll">${roll}</div></div>
      <div class="cr-cap"><span></span></div><div class="cr-black"></div>
      <button type="button" class="vp-clay cr-skip">Skip</button>
      <div class="cr-end" hidden><div class="cr-logo"><small>Walk with</small><b>Jesus</b></div><p class="ty">Thank you for playing.</p><p class="soon">Mary's journey continues in the next chapter.</p>
        <div class="row"><button type="button" class="vp-clay vp-gold" data-a="title"><span class="vp-ico">${ICON.title}</span>Back to title</button><button type="button" class="vp-clay" data-a="back"><span class="vp-ico">${ICON.home}</span>Back to village</button>${o.onNext ? `<button type="button" class="vp-clay" data-a="next"><span class="vp-ico">${ICON.play}</span>Next chapter</button>` : ""}</div></div>`;
    api.ui.screen.appendChild(el);
    const rollEl = el.querySelector(".cr-roll"), cap = el.querySelector(".cr-cap"), capT = cap.querySelector("span"), black = el.querySelector(".cr-black"), endEl = el.querySelector(".cr-end");
    const SHOT_T = 9.5, total = SHOTS.length * SHOT_T;
    const shot = { x: 48, y: 1, z: 40, ox: 0, oy: 10, oz: 14 };
    api.cine(shot);
    let live = true, t = 0, ended = false;
    const finish = () => {
      if (ended) return; ended = true; live = false;
      black.style.opacity = 0; el.querySelector(".cr-side").style.opacity = 0; el.querySelector(".cr-skip").hidden = true; cap.classList.remove("on");
      // rest on the wide view of the village behind the end card
      Object.assign(shot, { x: 48, y: 1.5, z: 40, ox: 6, oy: 26, oz: 34 });
      endEl.hidden = false; setTimeout(() => endEl.querySelector("button").focus(), 60);
    };
    const leave = (fn) => { live = false; document.removeEventListener("keydown", onKey, true); el.remove(); api.ui.screen.classList.remove("vg-cine"); fn(); };
    endEl.querySelectorAll("[data-a]").forEach((b) => (b.onclick = () => {
      Sound.sfx("select");
      if (b.dataset.a === "title") leave(() => o.onTitle && o.onTitle());
      else if (b.dataset.a === "next") leave(() => o.onNext && o.onNext());
      else leave(() => { if (api.player.mesh) api.player.mesh.visible = true; api.cine(null); api.lock(false); o.onBack && o.onBack(); });
    }));
    el.querySelector(".cr-skip").onclick = () => { Sound.sfx("select"); finish(); };
    const onKey = (e) => { if (e.key === "Escape" && !ended) { e.stopPropagation(); finish(); } };
    document.addEventListener("keydown", onKey, true);
    setTimeout(() => el.querySelector(".cr-skip").focus(), 60);
    (async () => {
      let idx = -1, s = null, sub = null, st = 0, last = 0;
      const rollH = () => rollEl.scrollHeight, sideH = () => el.querySelector(".cr-side").clientHeight;
      while (live) {
        // real time, not game time: on a slow device the shots still keep pace with the song
        const now = performance.now(), dt = Math.min(1, (now - (last || now)) / 1000); last = now;
        await api.frame(); if (!live) break;
        t += dt; st += dt;
        const k = Math.floor(t / SHOT_T);
        if (k >= SHOTS.length) { finish(); break; }
        if (k !== idx) {
          idx = k; s = SHOTS[k]; st = 0;
          sub = s.who ? api.ents.find((e) => e.name === s.who && e.map === "out" && e.mesh) : null;
          const x = sub ? sub.x : s.at[0], z = sub ? sub.z : s.at[1];
          capT.textContent = s.cap || areaAt(x, z);
          cap.classList.remove("on"); void cap.offsetWidth; cap.classList.add("on");
        }
        // a short dip to black between shots
        const u = st / SHOT_T;
        black.style.opacity = st < 0.6 ? 1 - st / 0.6 : SHOT_T - st < 0.5 ? 1 - (SHOT_T - st) / 0.5 : 0;
        if (k === 0 && st < 0.6) black.style.opacity = 1 - st / 0.6;
        // the camera: a slow orbit around the person, framed left of centre so the credits have the right side
        const d = s.d || 7.5, h = s.h || 4.2, a = (s.a0 ?? -0.38) + ((s.a1 ?? 0.12) - (s.a0 ?? -0.38)) * u;
        const x = sub ? sub.x : s.at[0], z = sub ? sub.z : s.at[1], y = sub ? (sub.y || 0) + 0.9 : 0.6;
        const push = s.wide ? 0 : 2.4;          // look a little right of them
        const tx = x + Math.cos(a) * push, tz = z - Math.sin(a) * push;
        const kk = idx === k && st > 0.05 ? 1 - Math.exp(-dt * 3) : 1;
        shot.x += (tx - shot.x) * kk; shot.z += (tz - shot.z) * kk; shot.y += (y - shot.y) * kk;
        shot.ox = Math.sin(a) * d; shot.oz = Math.cos(a) * d; shot.oy = h * (s.last ? 1 + u * 0.25 : 1);
        // the roll: from below the side panel to fully past it over the whole song section
        const y0 = sideH(), y1 = -rollH() + sideH() * 0.42;
        rollEl.style.transform = `translateY(${(y0 + (y1 - y0) * Math.min(1, t / (total - 2))).toFixed(1)}px)`;
      }
    })();
  }

  return { close, credits, CREDITS, SHOTS };
})();
