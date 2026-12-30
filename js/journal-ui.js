// The save journal screens on the title (Bobby approved the concept 2026-12-12):
// New Game (pick a journal) -> overwrite check -> write your name; Load Game (pick up or delete a journal).
// Works with touch, an Xbox pad (js/input.js moves focus; A presses, X deletes a letter, Y picks a name,
// Menu is done) and a keyboard (arrows, Enter, Esc, and typing straight into the name).
const JournalUI = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const sfx = (n) => { try { Sound.sfx(n); } catch (e) { /* */ } };
  const MAX = 12;
  const NAMES = ["Miriam", "Levi", "Hannah", "Tobias", "Joanna", "Eli", "Susanna", "Jonah", "Martha", "Reuben", "Salome", "Asher"];
  const BOOKS = ["#2f6fb0", "#b0472f", "#5f8a2e"];
  const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="#3b2a1c" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" fill="none" stroke="#9c3d24" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>';

  let layer = null, screen = null, back = null, title = null;
  function build() {
    if (layer) return;
    title = $("#title-screen");
    layer = document.createElement("div");
    layer.id = "jr-layer"; layer.hidden = true;
    layer.innerHTML = `
      <div class="jr-dim"></div>
      <section class="jr-screen" id="jr-pick" hidden aria-label="New game">
        <header class="jr-head"><button type="button" class="clay-round jr-back" aria-label="Back">${BACK}</button><div class="jr-sign">New Game</div><p>Pick a journal to write your account in.</p></header>
        <div class="jr-cards"></div>
        <p class="jr-foot"></p>
      </section>
      <section class="jr-screen" id="jr-load" hidden aria-label="Load game">
        <header class="jr-head"><button type="button" class="clay-round jr-back" aria-label="Back">${BACK}</button><div class="jr-sign">Load Game</div><p>Pick up any journal where it left off.</p></header>
        <div class="jr-rows"></div>
        <p class="jr-foot"></p>
      </section>
      <section class="jr-screen" id="jr-name" hidden aria-label="Write your name">
        <header class="jr-head"><button type="button" class="clay-round jr-back" aria-label="Back">${BACK}</button><div class="jr-sign">Your name</div><p>It goes on your journal, and later on your follower.</p></header>
        <div class="jr-name-wrap">
          <div class="jr-kb-col">
            <div class="jr-field" role="textbox" aria-label="Your name" aria-live="polite"><span class="jr-typed"></span><i class="jr-caret"></i><b class="jr-count"></b></div>
            <div class="jr-kb"></div>
          </div>
          <div class="jr-side">
            <button type="button" class="jr-clay jr-gold jr-begin">Begin the journey</button>
            <button type="button" class="jr-clay jr-random">Pick a name for me</button>
            <p class="jr-tip"></p>
          </div>
        </div>
      </section>
      <div id="jr-confirm" hidden role="dialog" aria-modal="true" aria-labelledby="jr-c-title">
        <div class="jr-card">
          <h2 id="jr-c-title"></h2>
          <p class="jr-c-body"></p>
          <div class="jr-c-btns">
            <button type="button" class="jr-clay jr-gold jr-keep">Keep my journey</button>
            <button type="button" class="jr-clay jr-hold" data-hold><span class="jr-fill"></span><span class="jr-hold-label"></span></button>
          </div>
          <p class="jr-c-tip"></p>
        </div>
      </div>`;
    title.appendChild(layer);
    layer.querySelectorAll(".jr-back").forEach((b) => b.addEventListener("click", () => goBack()));
    buildKeyboard();
    $(".jr-begin", layer).addEventListener("click", () => finishName());
    $(".jr-random", layer).addEventListener("click", () => randomName());
    $(".jr-keep", layer).addEventListener("click", () => closeConfirm(false));
    setupHold($(".jr-hold", layer));
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("padbtn", (e) => onPad(e.detail));
    document.addEventListener("inputdevice", refreshTips);
  }

  // ---- showing one screen at a time
  function show(id) {
    build();
    layer.hidden = false; title.classList.add("jr-open");
    layer.querySelectorAll(".jr-screen").forEach((s) => (s.hidden = s.id !== id));
    screen = id; refreshTips();
  }
  function close() {
    if (!layer) return;
    layer.hidden = true; title.classList.remove("jr-open"); screen = null;
    $("#jr-confirm").hidden = true;
  }
  function goBack() {
    if (!$("#jr-confirm").hidden) { closeConfirm(false); return; }
    sfx("back");
    const b = back; back = null;
    if (b) b(); else { close(); if (onCancel) onCancel(); }
  }
  const focusFirst = (sel) => requestAnimationFrame(() => {
    if (dev() === "touch" && document.activeElement && layer.contains(document.activeElement)) { document.activeElement.blur(); return; }   // no focus ring under a finger
    if (dev() === "touch") return; const el = layer.querySelector(sel); if (el) el.focus({ preventScroll: true }); });
  const dev = () => (typeof Input !== "undefined" ? Input.device() : "kbd");
  function refreshTips() {
    if (!layer) return;
    const d = dev();
    const pickFoot = d === "pad" ? "A Choose · B Back · A used journal asks before it's erased" : d === "touch" ? "Tap a journal. A used journal asks before it's erased." : "Enter Choose · Esc Back · A used journal asks before it's erased";
    const loadFoot = d === "pad" ? "A Load · B Back · The bin deletes (it asks first)" : d === "touch" ? "Tap a journal to play. The bin deletes it (it asks first)." : "Enter Load · Esc Back · The bin deletes (it asks first)";
    $("#jr-pick .jr-foot").textContent = pickFoot; $("#jr-load .jr-foot").textContent = loadFoot;
    if (cloud()) CloudUI.feet(layer);
    $(".jr-tip", layer).textContent = d === "pad" ? "Stick or D-pad moves, A types, X deletes, Y picks a name, Menu is done."
      : d === "touch" ? "Tap the letters, or let the game pick a name from the time."
      : "Just type on your keyboard. Enter is done, Backspace deletes.";
    $(".jr-hold-label", layer).textContent = d === "pad" ? "Hold A to erase" : d === "touch" ? "Press and hold to erase" : "Hold to erase";
    $(".jr-c-tip", layer).textContent = d === "pad" ? "Hold A until the bar fills, so a stray press can't wipe a save." : d === "touch" ? "Keep your finger on it until the bar fills, so a stray tap can't wipe a save." : "Hold Enter or the mouse button until the bar fills, so a stray click can't wipe a save.";
  }

  // ---- for js/cloud-ui.js: its screens sit in this layer and use the same Back, keys and erase check
  function openScreen(id, onBack, first) { back = onBack || null; show(id); if (first) focusFirst(first); }
  function check({ title: heading, body, keep, hold, action }) {
    build(); confirmAction = action; prevFocus = document.activeElement;
    $("#jr-c-title").textContent = heading; $(".jr-c-body", layer).textContent = body; refreshTips();
    $(".jr-keep", layer).textContent = keep; if (hold) $(".jr-hold-label", layer).textContent = hold;
    $(".jr-c-tip", layer).textContent = "Hold it until the bar fills."; $("#jr-confirm").hidden = false; focusFirst(".jr-keep");
  }
  const cloud = () => typeof CloudUI !== "undefined" && Cloud.can();

  // ---- New Game: pick a journal
  let onStart = null, onCancel = null;
  function cardHtml(j) {
    if (j.empty) return `<button type="button" class="jr-card-btn jr-empty" data-n="${j.n}"><span class="jr-kick">Journal ${j.n}</span><span class="jr-plus">${PLUS}</span><span class="jr-big">Empty</span><span class="jr-sub">Start a new journey here</span></button>`;
    return `<button type="button" class="jr-card-btn${j.gold ? " jr-goldj" : ""}" data-n="${j.n}"><span class="jr-kick">Journal ${j.n}${j.gold ? " · ★ 100%" : ""}</span><span class="jr-big">${esc(j.name || `Journal ${j.n}`)}</span>
      <span class="jr-line">${esc(j.chapter)}</span>
      <span class="jr-chips"><b>${j.coins} coins</b><b>${j.pages} pages</b><b>${j.items} items</b></span>
      <span class="jr-when">Played ${Journals.fmtPlayed(j.played)} · ${esc(Journals.fmtWhen(j.last))}</span></button>`;
  }
  function openNew(start, cancel) {
    onStart = start; onCancel = cancel; back = null;
    const list = Journals.list();
    const box = $("#jr-pick .jr-cards", layer || (build(), layer));
    box.innerHTML = list.map(cardHtml).join("");
    box.querySelectorAll(".jr-card-btn").forEach((b) => b.addEventListener("click", () => pickSlot(+b.dataset.n)));
    if (cloud()) CloudUI.pick($("#jr-pick", layer), () => openNew(onStart, onCancel));
    show("jr-pick");
    const firstEmpty = list.find((j) => j.empty);
    focusFirst(`.jr-card-btn[data-n="${firstEmpty ? firstEmpty.n : 1}"]`);
  }
  function pickSlot(n) {
    const j = Journals.list()[n - 1];
    sfx("select");
    const toName = () => askName({ title: "Your name", initial: "", onDone: (name) => { Journals.create(n, name); close(); onStart && onStart(); }, onBack: () => openNew(onStart, onCancel) });
    if (j.empty) { toName(); return; }
    confirmErase(j, `Start over in Journal ${n}?`, toName);
  }

  // ---- Load Game
  function rowHtml(j) {
    if (j.empty) return `<div class="jr-row-empty"><b>Journal ${j.n}</b> Empty. Start one from New Game.</div>`;
    return `<div class="jr-row"><button type="button" class="jr-row-btn${j.gold ? " jr-goldj" : ""}" data-n="${j.n}">
        <span class="jr-book${j.gold ? " gold" : ""}" style="background:${j.gold ? "linear-gradient(90deg,#a86a18,#e8b040 30%,#ffe390)" : BOOKS[j.n - 1]}">${j.gold ? "★" : ""}</span>
        <span class="jr-who"><span class="jr-big">${esc(j.name || `Journal ${j.n}`)}</span><span class="jr-sub">Journal ${j.n}${j.gold ? " · ★ 100%" : ""}</span></span>
        <span class="jr-detail">${esc(j.chapter)}<br>${j.coins} coins · ${j.pages} pages · ${j.items} items</span>
        <span class="jr-time"><b>${Journals.fmtPlayed(j.played)}</b>${esc(Journals.fmtWhen(j.last))}</span>
      </button><button type="button" class="jr-del" data-n="${j.n}" aria-label="Delete ${esc(j.name || `Journal ${j.n}`)}'s journal">${TRASH}</button></div>`;
  }
  function openLoad(start, cancel) {
    onStart = start; onCancel = cancel; back = null;
    build();
    const list = Journals.list(), box = $("#jr-load .jr-rows", layer);
    box.innerHTML = list.map(rowHtml).join("");
    box.querySelectorAll(".jr-row-btn").forEach((b) => b.addEventListener("click", () => loadSlot(+b.dataset.n)));
    box.querySelectorAll(".jr-del").forEach((b) => b.addEventListener("click", () => {
      const n = +b.dataset.n, j = Journals.list()[n - 1]; sfx("select");
      confirmErase(j, `Delete Journal ${n}?`, () => {
        Journals.erase(n);
        if (Journals.any()) openLoad(onStart, onCancel); else { close(); onCancel && onCancel(); }
      });
    }));
    if (cloud()) CloudUI.load($("#jr-load", layer), () => openLoad(onStart, onCancel), list);
    show("jr-load");
    const act = list.find((j) => j.active && !j.empty) || list.find((j) => !j.empty);
    focusFirst(act ? `.jr-row-btn[data-n="${act.n}"]` : ".jr-back");
  }
  function loadSlot(n) {
    sfx("select");
    resume(n, onStart, () => openLoad(onStart, onCancel));
  }
  // Continue / Load: a journal moved over from before journals existed has no name yet, so ask once
  function resume(n, start, backTo) {
    onStart = start;
    const j = Journals.list()[n - 1];
    if (!j || j.empty) return false;
    if (!j.name) {
      askName({ title: "Name your journal", initial: "", onDone: (name) => { Journals.rename(n, name); Journals.load(n); close(); start && start(); }, onBack: backTo || (() => { close(); onCancel && onCancel(); }) });
      return true;
    }
    Journals.load(n); close(); start && start();
    return true;
  }

  // ---- the overwrite / delete check
  let confirmAction = null, prevFocus = null;
  function confirmErase(j, heading, action) {
    build();
    confirmAction = action; prevFocus = document.activeElement;
    $("#jr-c-title").textContent = heading;
    $(".jr-c-body", layer).textContent = `${j.name || `Journal ${j.n}`}'s journey will be erased: ${j.chapter}, ${j.coins} coins, ${j.pages} pages, ${j.items} items, ${Journals.fmtPlayed(j.played)} played. This can't be undone.`;
    refreshTips(); $(".jr-keep", layer).textContent = "Keep my journey";
    if (typeof Cloud !== "undefined" && Cloud.on()) $(".jr-c-body", layer).textContent += " It is erased from the cloud too.";
    $("#jr-confirm").hidden = false;
    focusFirst(".jr-keep");
  }
  function closeConfirm(go) {
    $("#jr-confirm").hidden = true;
    const a = confirmAction; confirmAction = null;
    if (go && a) { sfx("select"); a(); return; }
    sfx("back");
    if (prevFocus && prevFocus.isConnected) prevFocus.focus({ preventScroll: true });
  }
  function setupHold(btn) {
    const fill = $(".jr-fill", btn), MS = 1500;
    let t0 = 0, raf = 0;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / MS); fill.style.width = (k * 100) + "%";
      if (k >= 1) { stop(); closeConfirm(true); return; }
      raf = requestAnimationFrame(step);
    };
    const start = () => { if (raf || $("#jr-confirm").hidden) return; t0 = performance.now(); raf = requestAnimationFrame(step); try { Input.rumble("tap"); } catch (e) { /* */ } };
    function stop() { cancelAnimationFrame(raf); raf = 0; fill.style.width = "0%"; }
    btn.addEventListener("pointerdown", (e) => { e.preventDefault(); start(); });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => btn.addEventListener(ev, stop));
    btn.addEventListener("holdstart", start); btn.addEventListener("holdend", stop);
    btn.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); e.stopPropagation(); start(); } });
    btn.addEventListener("keyup", (e) => { if (e.key === "Enter" || e.key === " ") stop(); });
    btn.addEventListener("click", (e) => e.preventDefault());       // a plain click never erases
    btn.addEventListener("contextmenu", (e) => e.preventDefault());  // long press on a phone
  }

  // ---- write your name
  let name = "", upper = true, nameDone = null;
  function buildKeyboard() {
    const kb = $(".jr-kb", layer);
    const rows = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
    kb.innerHTML = rows.map((r) => `<div class="jr-kr">${r.split("").map((c) => `<button type="button" class="jr-key" data-c="${c}">${c}</button>`).join("")}</div>`).join("") +
      `<div class="jr-kr"><button type="button" class="jr-key jr-wide jr-shift" aria-pressed="false">Shift</button><button type="button" class="jr-key jr-space">Space</button><button type="button" class="jr-key jr-wide jr-delk" aria-label="Delete a letter">Delete</button></div>`;
    kb.querySelectorAll("[data-c]").forEach((b) => b.addEventListener("click", () => type(caseOf(b.dataset.c))));
    $(".jr-shift", kb).addEventListener("click", () => { upper = !upper; renderName(); });
    $(".jr-space", kb).addEventListener("click", () => type(" "));
    $(".jr-delk", kb).addEventListener("click", () => erase1());
  }
  const caseOf = (c) => (upper ? c.toUpperCase() : c);
  function type(c) {
    if (name.length >= MAX) { sfx("back"); try { Input.rumble("deny"); } catch (e) { /* */ } return; }
    if (c === " " && (!name || name.endsWith(" "))) return;
    name += c; upper = false; sfx("move"); renderName();
  }
  function erase1() { if (!name) return; name = name.slice(0, -1); upper = !name || name.endsWith(" "); sfx("move"); renderName(); }
  function randomName() { const pool = NAMES.filter((n) => n !== name); name = pool[Math.floor(Math.random() * pool.length)]; upper = false; sfx("select"); renderName(); }
  function renderName() {
    $(".jr-typed", layer).textContent = name;
    $(".jr-count", layer).textContent = `${name.length} / ${MAX}`;
    $(".jr-field", layer).classList.toggle("jr-blank", !name);
    $(".jr-shift", layer).setAttribute("aria-pressed", String(upper));
    layer.querySelectorAll("[data-c]").forEach((b) => (b.textContent = caseOf(b.dataset.c)));
  }
  function askName({ title: heading, initial, onDone, onBack }) {
    build();
    name = initial || ""; upper = !name; nameDone = onDone; back = onBack || null;
    $("#jr-name .jr-sign").textContent = heading || "Your name";
    renderName(); show("jr-name"); focusFirst('.jr-key[data-c="q"]');
  }
  function finishName() {
    const n = name.trim().replace(/\s+/g, " ");
    if (!n) { const f = $(".jr-field", layer); f.classList.remove("jr-shake"); void f.offsetWidth; f.classList.add("jr-shake"); sfx("back"); return; }
    sfx("select"); back = null;
    const d = nameDone; nameDone = null; d && d(n);
  }

  // ---- keys and pad buttons
  function onKey(e) {
    if (!layer || layer.hidden) return;
    const k = e.key;
    if (k === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); goBack(); return; }
    if (!$("#jr-confirm").hidden) return;
    if (screen === "cl-enter" && e.isTrusted && !e.ctrlKey && !e.metaKey && !e.altKey && CloudUI.typed(k)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (screen === "jr-name" && e.isTrusted && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (k === "Enter") { e.preventDefault(); e.stopImmediatePropagation(); finishName(); return; }
      if (k === "Backspace") { e.preventDefault(); e.stopImmediatePropagation(); erase1(); return; }
      if (k.length === 1 && /[\p{L}' -]/u.test(k)) { e.preventDefault(); e.stopImmediatePropagation(); if (name.length < MAX && !(k === " " && (!name || name.endsWith(" ")))) { name += k; upper = false; sfx("move"); renderName(); } return; }
    }
    // the title list's own keys (Enter, WASD) must not fire behind this screen
    if (k === "Enter" || /^[wasdWASD]$/.test(k)) { if (k !== "Enter" || !(document.activeElement instanceof HTMLButtonElement)) e.stopImmediatePropagation(); }
  }
  function onPad(b) {
    if (!layer || layer.hidden || !$("#jr-confirm").hidden) return;
    if (screen === "cl-enter" && b === "x") CloudUI.typed("Backspace");
    if (screen !== "jr-name") return;
    if (b === "x") erase1(); else if (b === "y") randomName(); else if (b === "menu") finishName();
  }

  return {
    openNew, openLoad, resume, close, openScreen, check, back: () => goBack(), layer: () => { build(); return layer; }, get screen() { return layer && !layer.hidden ? screen : null; },
    isOpen: () => !!layer && !layer.hidden,
  };
})();
