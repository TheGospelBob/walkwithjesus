// Walk with Jesus chapter select (Bobby, 2026-12-19): the game is "Walk with Jesus"; each story is a chapter.
// Shown after loading, before a chapter's own title screen. Bobby's art fills the screen (the Walk with Jesus sign
// and Jesus with His friends on the left, a soft haze on the right); the chapter cards sit in the haze under
// "Chapters". Choosing A Day in Nazareth plays a short activation and opens Mary's title screen (New Game,
// Continue, Load Game, Options), which is unchanged. Back (Escape / B) on that title returns here.
// Everything animates with transform and opacity only, so the compositor keeps it at 60 fps.
(() => {
  const CHAPTERS = [
    { id: "nazareth", n: 1, logo: "data/title/logo-nazareth-v3.webp?v=1", name: "A Day in Nazareth", sub: "Mary's story · Luke 1:26" },
    { id: "soon", n: 2, soon: true, name: "More chapters", sub: "Coming soon" },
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
        ? `<button type="button" class="ch-card soon" data-ch="${c.id}" disabled aria-label="${c.name}, ${c.sub}">
             <span class="ch-num">Chapter ${c.n}</span><span class="ch-lock" aria-hidden="true"></span>
             <span class="ch-name">${c.name}</span><span class="ch-sub">${c.sub}</span></button>`
        : `<button type="button" class="ch-card" data-ch="${c.id}" aria-label="Chapter ${c.n}: ${c.name}">
             <span class="ch-glow" aria-hidden="true"></span><span class="ch-shine" aria-hidden="true"></span>
             <span class="ch-num">Chapter ${c.n}</span><img class="ch-logo" src="${c.logo}" alt="" decoding="async">
             <span class="ch-sub">${c.sub}</span></button>`).join("")}</div>
      <div class="ch-hint"><span class="ch-key" data-k="ok">Enter</span> Choose</div>
    </div><div class="ch-flash" aria-hidden="true"></div>`;
  document.body.appendChild(el);
  const cards = () => [...el.querySelectorAll(".ch-card:not([disabled])")];
  let open = false, busy = false;

  function show(first) {
    open = true; busy = false;
    el.hidden = false; el.classList.remove("go", "leave");
    if (!first) { el.classList.add("enter"); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove("enter"))); }
    title.hidden = true; scene.hidden = true;            // the title's video pauses while this is up
    // Bobby's "Walk with Jesus - Main Menu" song plays here, and only here (his request, 2026-12-19)
    try { if (typeof Sound !== "undefined") { Sound.trackLevel(1); Sound.track(MENU_SONG); } } catch (_) { /* */ }
    setTimeout(() => { const c = cards()[0]; if (c) c.focus({ preventScroll: true }); }, 30);
  }
  function choose(card) {
    if (busy || !card || card.disabled) return; busy = true;
    try { if (typeof Sound !== "undefined") Sound.sfx("select"); } catch (_) { /* */ }
    card.classList.add("picked"); el.classList.add("go");          // card pops, light blooms from it
    setTimeout(() => {
      try { if (typeof Sound !== "undefined") Sound.track(null); } catch (_) { /* */ }   // the menu song fades; Mary's title starts its own
      scene.hidden = false; title.hidden = false;                   // Mary's title screen, unchanged
      el.classList.add("leave");
      const first = title.querySelector(".menu-item:not([hidden]):not([disabled])"); if (first) first.focus();
      setTimeout(() => { el.hidden = true; open = false; busy = false; card.classList.remove("picked"); el.classList.remove("go", "leave"); }, 620);
    }, 720);
  }
  el.addEventListener("click", (e) => { const c = e.target.closest(".ch-card"); if (c) choose(c); });
  // the pointer hovering a card gives it focus, so the mouse, the keyboard and a controller all light the same card
  el.addEventListener("pointerover", (e) => { const c = e.target.closest(".ch-card:not([disabled])"); if (c && document.activeElement !== c) c.focus({ preventScroll: true }); });

  // keys (and a controller's stick and buttons, which arrive as keys) while this screen is up never reach the title under it
  window.addEventListener("keydown", (e) => {
    if (!open) return;
    if (document.querySelector(".logo-loader")) return;
    const list = cards(), i = list.indexOf(document.activeElement);
    const k = e.key;
    if (/^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|w|s|a|d)$/.test(k)) {
      const d = /^(ArrowUp|ArrowLeft|w|a)$/.test(k) ? -1 : 1;
      if (list.length) { list[(Math.max(0, i) + (i < 0 ? 0 : d) + list.length) % list.length].focus(); try { if (list.length > 1) Sound.sfx("move"); } catch (_) { /* */ } }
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
    try { if (typeof Sound !== "undefined") Sound.sfx("back"); } catch (_) { /* */ }
    show(false);
  });

  // the "< Chapters" button on the chapter's title screen (the only way back on a phone)
  const back = document.getElementById("ti-chapters");
  if (back) back.addEventListener("click", () => { if (open) return; try { if (typeof Sound !== "undefined") Sound.sfx("back"); } catch (_) { /* */ } show(false); });
  // a controller's buttons: input.js treats this like a menu (A clicks the focused card, B sends Escape)
  window.WWJChapters = { show, isOpen: () => open };
  show(true);
  document.addEventListener("logoloaderdone", () => { if (open) { const c = cards()[0]; if (c) c.focus({ preventScroll: true }); } });
})();
