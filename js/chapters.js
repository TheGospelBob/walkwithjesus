// Walk with Jesus chapter select (Bobby, 2026-12-19): the game is "Walk with Jesus"; each story is a chapter.
// Shown after loading, before a chapter's own title screen. Bobby's art fills the screen (the Walk with Jesus sign
// and Jesus with His friends on the left, a soft haze on the right); the chapter cards sit in the haze under
// "Chapters". Choosing A Day in Nazareth plays a short activation and opens Mary's title screen (New Game,
// Continue, Load Game, Options), which is unchanged. Back (Escape / B) on that title returns here.
// The chapters follow the order of the Gospels. Chapter 2, The Flight to Egypt (2026-12-26), is its own upright 9:16 page,
// flight-to-egypt.html, and Chapter 3, A Fisher of Men (2026-12-25), its own page in fisher/, so only one 3D world is ever
// loaded. A card opens its page; the "Chapters" button there comes back here with that card lit.
// Everything animates with transform and opacity only, so the compositor keeps it at 60 fps.
(() => {
  const CHAPTERS = [
    { id: "nazareth", n: 1, logo: "data/title/logo-nazareth-v3-norays.webp?v=1", rays: "data/title/nazareth-sun-ring.webp?v=1", name: "A Day in Nazareth", sub: "Mary's story", ref: "Luke 1:26" },
    { id: "flight", n: 2, href: "flight-to-egypt.html", logo: "data/chapters/logo-flight.webp?v=1", name: "The Flight to Egypt", sub: "Joseph and Mary's journey", ref: "Matthew 2:13–15" },
    { id: "fisher", n: 3, href: "fisher/", logo: "data/chapters/logo-fisher.webp?v=2", name: "A Fisher of Men", sub: "A Simon and Andrew story", ref: "Luke 5:1–11" },
  ];
  const MENU_SONG = "data/audio/music/main-menu.mp3?v=1";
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
             <span class="ch-logo-wrap">${c.rays ? `<span class="ch-sun" aria-hidden="true"><span class="ch-sun-glow"></span><img class="ch-rays" src="${c.rays}" alt="" decoding="async"></span>` : ""}<img class="ch-logo" src="${c.logo}" alt="" decoding="async"></span>
             <span class="ch-text"><span class="ch-num">Chapter ${c.n}</span><span class="ch-sub">${c.sub}</span><span class="ch-ref">${c.ref}</span></span></button>`).join("")}</div>
      <div class="ch-hint"><span class="ch-key" data-k="ok">Enter</span> Choose</div>
    </div><div class="ch-flash" aria-hidden="true"></div>`;
  document.body.appendChild(el);
  const cards = () => [...el.querySelectorAll(".ch-card")];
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
  const lit = () => { const id = ss(LAST); return cards().find((c) => c.dataset.ch === id) || cards()[0]; };
  window.addEventListener("pageshow", (e) => { if (e.persisted && busy) show(false); });

  function show(first) {
    open = true; busy = false;
    el.hidden = false; el.classList.remove("go", "leave", "away"); cards().forEach((c) => c.classList.remove("picked"));
    if (!first) { el.classList.add("enter"); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove("enter"))); }
    title.hidden = true; scene.hidden = true;            // the title's video pauses while this is up
    try { if (fx()) fx().open(el.querySelector(".ch-bg")); } catch (_) { /* */ }
    // Bobby's "Walk with Jesus - Main Menu" song plays here, and only here; no beeps on this screen (his request, 2026-12-19)
    try { if (typeof Sound !== "undefined") { Sound.trackLevel(1); Sound.track(MENU_SONG); } } catch (_) { /* */ }
    setTimeout(() => { const c = lit(); if (c) c.focus({ preventScroll: true }); }, 30);
  }
  function choose(card) {
    if (!card) return;
    if (card.classList.contains("soon")) { wiggle(card); return; }
    if (busy || card.disabled) return; busy = true;
    card.classList.add("picked"); el.classList.add("go");          // card pops, light blooms from it
    const ch = CHAPTERS.find((c) => c.id === card.dataset.ch); ss(LAST, card.dataset.ch);
    if (ch && ch.href) {
      try { if (typeof Sound !== "undefined") Sound.track(null); } catch (_) { /* */ }
      setTimeout(() => el.classList.add("away"), 620);              // the light covers the screen, then the chapter's page opens
      setTimeout(() => { location.href = ch.href + "?v=" + (window.WWJ_BUILD || ""); }, 1000);
      return;
    }
    setTimeout(() => {
      try { if (typeof Sound !== "undefined") Sound.track(null); } catch (_) { /* */ }   // the menu song fades; Mary's title starts its own
      scene.hidden = false; title.hidden = false;                   // Mary's title screen, unchanged
      el.classList.add("leave");
      const first = title.querySelector(".menu-item:not([hidden]):not([disabled])"); if (first) first.focus();
      setTimeout(() => { el.hidden = true; open = false; try { if (fx()) fx().close(); } catch (_) { /* */ } busy = false; card.classList.remove("picked"); el.classList.remove("go", "leave"); }, 620);
    }, 720);
  }
  el.addEventListener("click", (e) => { const c = e.target.closest(".ch-card"); if (c) choose(c); });
  // the pointer hovering a card gives it focus, so the mouse, the keyboard and a controller all light the same card
  el.addEventListener("pointerover", (e) => { const c = e.target.closest(".ch-card"); if (c && document.activeElement !== c) c.focus({ preventScroll: true }); });

  // keys (and a controller's stick and buttons, which arrive as keys) while this screen is up never reach the title under it
  window.addEventListener("keydown", (e) => {
    if (!open) return;
    if (document.querySelector(".logo-loader")) return;
    const list = cards(), i = list.indexOf(document.activeElement);
    const k = e.key;
    if (/^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|w|s|a|d)$/.test(k)) {
      const d = /^(ArrowUp|ArrowLeft|w|a)$/.test(k) ? -1 : 1;
      if (list.length) { list[(Math.max(0, i) + (i < 0 ? 0 : d) + list.length) % list.length].focus(); }
    } else if (k === "Enter" || k === " ") choose(i >= 0 ? list[i] : list[0]);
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
  window.WWJChapters = { show, isOpen: () => open };
  show(true);
  document.addEventListener("logoloaderdone", () => { if (open && fx()) fx().replay(); if (open) { const c = lit(); if (c) c.focus({ preventScroll: true }); } });
})();
