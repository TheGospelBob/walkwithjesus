// Walk with Jesus chapter select (Bobby, 2026-12-19): the game is "Walk with Jesus"; each story is a chapter.
// Shown after loading, before a chapter's own title screen. Bobby's art fills the screen (the Walk with Jesus sign
// and Jesus with His friends on the left, a soft haze on the right); the chapter cards sit in the haze under
// "Chapters". Choosing A Day in Nazareth plays a short activation and opens Mary's title screen (New Game,
// Continue, Load Game, Options), which is unchanged. Back (Escape / B) on that title returns here.
// The chapters follow the order of the Gospels. Joseph's Dream (Chapter 2, josephs-dream.html), The Flight to Egypt
// (Chapter 3, upright 9:16, flight-to-egypt.html) and A Fisher of Men (Chapter 4, fisher/) are pages of their own, so only
// one 3D world is ever loaded. A card opens its page; the "Chapters" button there comes back here with that card lit.
// Held upright (Bobby, 2026-12-26) the same chapters sit in the Chapter Shelf instead (css/shelf.css): a tap on one opens
// it, and Continue opens the one with the gold rim, the last one played on this device. The Flight to Egypt is played
// upright; the others ask for the phone to be turned once they open, so the shelf says which way to hold it.
// Everything animates with transform and opacity only, so the compositor keeps it at 60 fps.
(() => {
  const CHAPTERS = [
    { id: "nazareth", n: 1, logo: "data/title/logo-nazareth-v3-norays.webp?v=1", rays: "data/title/nazareth-sun-ring.webp?v=1", name: "A Day in Nazareth", sub: "Mary's story", ref: "Luke 1:26", hold: "side" },
    { id: "joseph", n: 2, href: "josephs-dream.html", logo: "data/chapters/logo-joseph.webp?v=1", name: "Joseph's Dream", sub: "Joseph's story", ref: "Matthew 1:18–25", hold: "side" },
    { id: "flight", n: 3, href: "flight-to-egypt.html", logo: "data/chapters/logo-flight.webp?v=1", name: "The Flight to Egypt", sub: "Joseph and Mary's journey", ref: "Matthew 2:13–15", hold: "up" },
    { id: "fisher", n: 4, href: "fisher/", logo: "data/chapters/logo-fisher.webp?v=2", name: "A Fisher of Men", sub: "A Simon and Andrew story", ref: "Luke 5:1–11", hold: "side" },
  ];
  const MENU_SONG = "data/audio/music/main-menu.mp3?v=1";
  const HOLD = {
    up: ["Hold upright", '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.4"/><path d="M10.7 18.3h2.6"/></svg>'],
    side: ["Turn sideways", '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="7" width="19" height="10" rx="2.4"/><path d="M18.3 10.7v2.6"/></svg>'],
  };
  const upright = matchMedia("(orientation: portrait)");
  const $ = (s) => document.querySelector(s);
  const scene = $("#scene"), title = $("#title-screen");
  const el = document.createElement("section");
  el.id = "wwj-chapters"; el.setAttribute("aria-label", "Walk with Jesus: choose a chapter");
  el.innerHTML = `<div class="ch-bg"></div><div class="ch-haze"></div>
    <div class="ch-side">
      <h2 class="ch-head"><span class="ch-rule"></span>Chapters<span class="ch-rule"></span></h2>
      <div class="ch-list">${CHAPTERS.map((c) => c.soon
        ? `<button type="button" class="ch-card soon" data-ch="${c.id}" aria-disabled="true" aria-label="${c.name}, ${c.sub}">
             <span class="ch-num">Chapter ${c.n}</span><span class="ch-lock" aria-hidden="true"></span>
             <span class="ch-name">${c.name}</span><span class="ch-sub">${c.sub}</span></button>`
        : `<button type="button" class="ch-card" data-ch="${c.id}" aria-label="Chapter ${c.n}: ${c.name}">
             <span class="ch-glow" aria-hidden="true"></span><span class="ch-shine" aria-hidden="true"></span>
             <span class="ch-logo-wrap">${c.rays ? `<span class="ch-sun" aria-hidden="true"><span class="ch-sun-glow"></span><img loading="lazy" class="ch-rays" src="${c.rays}" alt="" decoding="async"></span>` : ""}<img loading="lazy" class="ch-logo" src="${c.logo}" alt="" decoding="async"></span>
             <span class="ch-text"><span class="ch-num">Chapter ${c.n}</span><span class="ch-sub">${c.sub}</span><span class="ch-ref">${c.ref}</span></span></button>`).join("")}</div>
      <div class="ch-hint"><span class="ch-key" data-k="ok">Enter</span> Choose</div>
    </div>
    <div class="sh">
      <h1 class="sh-logo" role="img" aria-label="Walk with Jesus"></h1>
      <div class="sh-shelf">${CHAPTERS.map((c, i) => `<button type="button" class="sh-card" data-ch="${c.id}" style="--i:${i}" aria-label="Chapter ${c.n}: ${c.name}, ${c.ref}. ${HOLD[c.hold][0]}">
          <span class="sh-logo2"></span><span class="sh-tag"><b>Chapter ${c.n}</b><i>${c.ref}</i><em>${HOLD[c.hold][1]}${HOLD[c.hold][0]}</em></span></button>`).join("")}
        <span class="sh-frame"></span>${CHAPTERS.map((c, i) => `<span class="sh-rim" data-ch="${c.id}" style="--i:${i}"></span>`).join("")}</div>
      <div class="sh-foot"><button type="button" class="sh-go"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2c0-1 1.1-1.6 2-1.1l9.4 6.6c.8.6.8 1.8 0 2.4L10 19.8c-.9.6-2-.1-2-1.1z" fill="currentColor"/></svg><span></span></button>
        <button type="button" class="sh-gear" aria-label="Settings"><svg viewBox="0 0 64 64" aria-hidden="true"><path fill="#f8ead0" fill-rule="evenodd" d="M28 5h8l1.5 7 5 2 6-4 5.6 5.6-4 6 2 5 7 1.5v8l-7 1.5-2 5 4 6-5.6 5.6-6-4-5 2L36 59h-8l-1.5-7-5-2-6 4-5.6-5.6 4-6-2-5L5 36v-8l7-1.5 2-5-4-6L15.6 9.9l6 4 5-2zM32 23a9 9 0 1 0 0 18a9 9 0 1 0 0-18z"/></svg></button></div>
      <div class="sh-set" role="dialog" aria-label="Settings" hidden><div class="sh-box"><h2>Settings</h2>
        ${[["music", "Music"], ["sfx", "Sound effects"]].map(([k, t]) => `<div class="sh-row">${t}<span><button type="button" data-k="${k}" data-d="-1" aria-label="${t} down">&minus;</button><output data-k="${k}"></output><button type="button" data-k="${k}" data-d="1" aria-label="${t} up">+</button></span></div>`).join("")}
        <div class="sh-row">Read Scripture aloud<button type="button" class="wide" data-t="voiceLines"></button></div>
        <div class="sh-row">Vibration<button type="button" class="wide" data-t="rumble"></button></div>
        <p>Each chapter has more settings of its own once you open it.</p>
        <button type="button" class="sh-privacy">Privacy Policy</button>
        <button type="button" class="sh-done">Done</button></div></div>
    </div><button type="button" class="ch-privacy">Privacy Policy</button><div class="ch-flash" aria-hidden="true"></div>`;
  document.body.appendChild(el);
  const cards = () => [...el.querySelectorAll(upright.matches ? ".sh-card" : ".ch-card")];
  // the living painting (js/chapters-fx.js): trees, clouds, light, figures, birds, the sign pressing in
  const fx = () => window.ChapterFX;
  // A chapter that is not ready: its lock gives a small wiggle when it's picked or chosen (and "Coming soon" shimmers in CSS)
  function wiggle(card) {
    const lock = card && card.querySelector(".ch-lock"); if (!lock) return;
    lock.classList.remove("wiggle"); void lock.offsetWidth; lock.classList.add("wiggle");
  }
  el.addEventListener("focusin", (e) => { const c = e.target.closest && e.target.closest(".ch-card.soon"); if (c) wiggle(c); });
  let open = false, busy = false;
  // back from another chapter's page: its card is the one lit
  const LAST = "wwj.chapter", ss = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (_) { /* storage off */ } return null; };
  const PLAYED = "wwj.lastChapter", ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) { /* storage off */ } return null; };
  const lit = () => { const id = ss(LAST) || ls(PLAYED); return cards().find((c) => c.dataset.ch === id) || cards()[0]; };
  window.addEventListener("pageshow", (e) => { if (e.persisted && busy) show(false); });

  // the shelf: which chapter has the gold rim, and what its button says
  let rim = null;
  function light(id) { rim = id; el.querySelectorAll(".sh-rim").forEach((r) => r.classList.toggle("lit", r.dataset.ch === id)); }
  function shelf() {
    const c = lit(); if (c) light(c.dataset.ch);
    const been = ls(PLAYED) || ss(LAST) || title.querySelector('[data-action="continue"]:not([hidden])');
    el.querySelector(".sh-go span").textContent = been ? "Continue" : "Play";
  }
  el.addEventListener("focusin", (e) => { const c = e.target.closest && e.target.closest(".sh-card"); if (c) light(c.dataset.ch); });
  // the wide painting only runs while it can be seen
  const paint = (fresh) => { try { if (fx()) { if (open && !upright.matches) fx().open(el.querySelector(".ch-bg"), fresh); else fx().close(); } } catch (_) { /* */ } };
  const turned = () => { if (!open) return; settings(false); shelf(); paint(false); if (!busy) { const c = lit(); if (c) c.focus({ preventScroll: true }); } };
  if (upright.addEventListener) upright.addEventListener("change", turned); else if (upright.addListener) upright.addListener(turned);

  // the shelf's Settings card. The same saved settings as the game's Options screen.
  const set = el.querySelector(".sh-set");
  const muted = () => Settings.get("muted") === "on";
  function paintSet() {
    set.querySelectorAll("output").forEach((o) => { o.textContent = muted() ? 0 : Settings.get(o.dataset.k); });
    set.querySelectorAll("[data-t]").forEach((b) => { const on = Settings.get(b.dataset.t) !== "off"; b.textContent = on ? "On" : "Off"; b.setAttribute("aria-pressed", String(on)); });
  }
  function settings(up) {
    if (up === !set.hidden) return;
    set.hidden = !up;
    if (up) { paintSet(); set.querySelector(".sh-done").focus({ preventScroll: true }); }
    else if (open && upright.matches) el.querySelector(".sh-gear").focus({ preventScroll: true });
  }
  set.addEventListener("click", (e) => {
    if (e.target === set || e.target.closest(".sh-done")) { settings(false); return; }
    const b = e.target.closest("button"); if (!b) return;
    if (b.matches(".sh-privacy")) { if (window.Privacy) Privacy.open(); return; }
    if (b.dataset.t) Settings.set(b.dataset.t, Settings.get(b.dataset.t) === "off" ? "on" : "off");
    else if (b.dataset.k) {
      const k = b.dataset.k, was = muted() ? 0 : +Settings.get(k);
      if (muted()) { Settings.set("muted", "off"); Settings.set("music", 0); Settings.set("sfx", 0); }   // unmute only the one turned up
      Settings.set(k, Math.max(0, Math.min(10, was + +b.dataset.d)));
      try { Sound.setMusic(Settings.get("music")); Sound.setSfx(Settings.get("sfx")); } catch (_) { /* */ }
    }
    paintSet();
  });

  function show(first) {
    open = true; busy = false; document.documentElement.classList.add("wwj-front");
    el.hidden = false; el.classList.remove("go", "leave", "away"); cards().forEach((c) => c.classList.remove("picked"));
    if (!first) { el.classList.add("enter"); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove("enter"))); }
    title.hidden = true; scene.hidden = true;            // the title's video pauses while this is up
    set.hidden = true; shelf(); paint();
    // Bobby's "Walk with Jesus - Main Menu" song plays here, and only here; no beeps on this screen (his request, 2026-12-19)
    try { if (typeof Sound !== "undefined") { Sound.trackLevel(1); Sound.track(MENU_SONG); } } catch (_) { /* */ }
    setTimeout(() => { const c = lit(); if (c) c.focus({ preventScroll: true }); }, 30);
  }
  function choose(card) {
    if (!card) return;
    if (card.classList.contains("soon")) { wiggle(card); return; }
    if (busy || card.disabled) return; busy = true;
    card.classList.add("picked"); el.classList.add("go");          // card pops, light blooms from it
    const ch = CHAPTERS.find((c) => c.id === card.dataset.ch); ss(LAST, card.dataset.ch); ls(PLAYED, card.dataset.ch); light(card.dataset.ch);
    if (ch && ch.href) {
      try { if (typeof Sound !== "undefined") Sound.track(null); } catch (_) { /* */ }
      setTimeout(() => el.classList.add("away"), 620);              // the light covers the screen, then the chapter's page opens
      setTimeout(() => { location.href = ch.href + "?v=" + (window.WWJ_BUILD || ""); }, 1000);
      return;
    }
    setTimeout(() => {
      try { if (typeof Sound !== "undefined") Sound.track(null); } catch (_) { /* */ }   // the menu song fades; Mary's title starts its own
      document.documentElement.classList.remove("wwj-front");
      scene.hidden = false; title.hidden = false;                   // Mary's title screen, unchanged
      el.classList.add("leave");
      const first = title.querySelector(".menu-item:not([hidden]):not([disabled])"); if (first) first.focus();
      setTimeout(() => { el.hidden = true; open = false; try { if (fx()) { fx().close(); if (fx().free) fx().free(); } } catch (_) { /* */ } busy = false; card.classList.remove("picked"); el.classList.remove("go", "leave"); }, 620);
    }, 720);
  }
  el.addEventListener("click", (e) => { const c = e.target.closest(".ch-card, .sh-card"); if (c) { choose(c); return; }
    if (e.target.closest(".sh-go")) choose(cards().find((x) => x.dataset.ch === rim) || cards()[0]);
    else if (e.target.closest(".sh-gear")) settings(true);
    else if (e.target.closest(".ch-privacy") && !busy && window.Privacy) Privacy.open();
  });
  // the pointer hovering a card gives it focus, so the mouse, the keyboard and a controller all light the same card
  el.addEventListener("pointerover", (e) => { if (e.pointerType === "touch" && upright.matches) return; const c = e.target.closest(".ch-card, .sh-card"); if (c && document.activeElement !== c) c.focus({ preventScroll: true }); });

  // keys (and a controller's stick and buttons, which arrive as keys) while this screen is up never reach the title under it
  window.addEventListener("keydown", (e) => {
    if (!open) return;
    if (document.querySelector(".logo-loader")) return;
    if (!set.hidden) {        // Settings is up: its own buttons take the keys
      const b = [...set.querySelectorAll("button")], at = b.indexOf(document.activeElement), k = e.key;
      if (k === "Escape") settings(false);
      else if (/^Arrow(Up|Left)$/.test(k)) b[(at - 1 + b.length) % b.length].focus();
      else if (/^Arrow(Down|Right)$/.test(k)) b[(at + 1) % b.length].focus();
      else if (k === "Enter" || k === " ") { if (at >= 0) b[at].click(); }
      else return;
      e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    const list = upright.matches ? [...cards(), el.querySelector(".sh-go"), el.querySelector(".sh-gear")] : [...cards(), el.querySelector(".ch-privacy")], i = list.indexOf(document.activeElement);
    const k = e.key;
    if (/^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|w|s|a|d)$/.test(k)) {
      const d = /^(ArrowUp|ArrowLeft|w|a)$/.test(k) ? -1 : 1;
      if (list.length) { list[(Math.max(0, i) + (i < 0 ? 0 : d) + list.length) % list.length].focus(); }
    } else if (k === "Enter" || k === " ") { const b = i >= 0 ? list[i] : list[0]; if (b && b.matches(".sh-go, .sh-gear, .ch-privacy")) b.click(); else choose(b); }
    else if (k !== "Escape" && k !== "Tab") return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  // Back from the chapter's title screen (Escape, or B on a controller) comes here, when nothing else is open on it
  document.addEventListener("keydown", (e) => {
    if (open || e.key !== "Escape" || title.hidden) return;
    const vis = (id) => { const x = document.getElementById(id); return x && !x.hidden; };
    if (vis("options-screen") || document.querySelector("#jr-layer:not([hidden])") || (window.Creator && Creator.isOpen && Creator.isOpen())) return;
    if (document.querySelector("#vg-screen:not([hidden]), .vg-screen:not([hidden])")) return;
    e.preventDefault();
    show(false);
  });

  // the "< Chapters" button on the chapter's title screen (the only way back on a phone)
  const back = document.getElementById("ti-chapters");
  if (back) back.addEventListener("click", () => { if (open) return; show(false); });
  // a controller's buttons: input.js treats this like a menu (A clicks the focused card, B sends Escape)
  // A chapter was just finished: back here to choose another, with the next one lit (Bobby, 2026-12-28). The chapters that
  // are pages of their own do the same by leaving the next chapter's id in the notes before they come back.
  function finished(id) {
    const next = CHAPTERS[CHAPTERS.findIndex((c) => c.id === id) + 1];
    if (next) { ss(LAST, next.id); ls(PLAYED, next.id); }
    try { Sound.holdMusic(true); Sound.ambience(false); } catch (_) { /* */ }     // this screen has only its song
    show(false);
  }
  window.WWJChapters = { show, finished, isOpen: () => open };
  show(true);
  document.addEventListener("logoloaderdone", () => { if (open && fx() && !upright.matches) fx().replay(); if (open) { const c = lit(); if (c) c.focus({ preventScroll: true }); } });
})();
