// Title screen and Options screen.
(() => {
  const $ = (s) => document.querySelector(s);
  const TITLE_VERSE = "Matthew 4:19";
  // Shown in the picker but not playable yet.
  const UPCOMING = [];          // NIV, ESV, NLT, NKJV and NET are copyrighted and can't be bundled in full

  // ---- Fit the 960x540 stage to the window
  const stage = $("#stage");
  // The title and Options (opened from the title) fill the whole window: the stage grows to the
  // window's shape (still 540 units tall on a wide phone) and the painting covers it.
  // The village fills it too (Bobby, 2026-12-28: no dark bars beside it on a phone), between 4:3 and 2.4:1; past that,
  // and everywhere else, the frame has edges.
  const ART_RATIO = 1672 / 941;
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;" +
    "padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)";
  document.body.appendChild(probe);
  function fullMode() {
    const vis = (id) => { const el = document.getElementById(id); return el && !el.hidden; };
    return vis("scene") && (vis("title-screen") || vis("options-screen")) ? "title" : vis("village-screen") ? "village" : "";
  }
  function fit() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const s = Math.min(vw / 960, vh / 540);
    const mode = fullMode(), full = !!mode, most = mode === "village" ? [1296, 720] : [1e9, 1e9];
    const W = full ? Math.min(most[0], Math.max(960, vw / s)) : 960, H = full ? Math.min(most[1], Math.max(540, vh / s)) : 540;
    stage.style.width = W + "px"; stage.style.height = H + "px";
    stage.style.margin = `${-H / 2}px 0 0 ${-W / 2}px`;
    stage.style.transform = `scale(${s})`;
    stage.classList.toggle("full", mode === "title");
    // the phone's safe areas, less whatever lies outside the stage
    const cs = getComputedStyle(probe), gapX = (vw - W * s) / 2, gapY = (vh - H * s) / 2;
    const px = (k) => Math.max(0, (parseFloat(cs[k]) || 0) - (/Top|Bottom/.test(k) ? gapY : gapX)) / s + "px";
    stage.style.setProperty("--st", full ? px("paddingTop") : "0px");
    stage.style.setProperty("--sr", full ? px("paddingRight") : "0px");
    stage.style.setProperty("--sb", full ? px("paddingBottom") : "0px");
    stage.style.setProperty("--sl", full ? px("paddingLeft") : "0px");
    // the painting covers the stage, keeping the logo and the figures in view
    const art = document.getElementById("ti-art");
    if (art) {
      const aw = Math.max(W, H * ART_RATIO), ah = aw / ART_RATIO;
      art.style.cssText += `;inset:auto;left:${(W - aw) / 2}px;top:${(H - ah) * 0.12}px;width:${aw}px;height:${ah}px`;
    }
    // the title video always fits the stage's width: on wide phones it crops a little top and bottom,
    // on squarer screens (iPad) it shows whole over a blurred fill, so the drawn buttons are never cut off
    const vid = document.getElementById("ti-video");
    if (vid && stage.classList.contains("vidtitle")) {
      const vw2 = W, vh2 = W / VIDEO_RATIO, top = vh2 > H ? (H - vh2) * 0.3 : (H - vh2) / 2;
      vid.style.cssText = `left:0;top:${top}px;width:${vw2}px;height:${vh2}px`;
      stage.style.setProperty("--vy", top + "px"); stage.style.setProperty("--vw", vw2 + "px"); stage.style.setProperty("--vh", vh2 + "px");
    }
  }
  const VIDEO_RATIO = 16 / 9;
  (function titleVideo() {
    const vid = document.getElementById("ti-video");
    if (!vid || !vid.canPlayType || !vid.canPlayType("video/mp4")) { stage.classList.remove("vidtitle"); return; }
    const off = () => { stage.classList.remove("vidtitle"); fit(); };   // any load failure brings the painting back
    vid.addEventListener("error", off);
    stage.classList.add("vidtitle");
    vid.muted = true;                                                    // the title theme plays instead of the video's own sound
    const sync = () => {
      const show = !document.getElementById("scene").hidden && stage.classList.contains("vidtitle");
      if (show && !vid.src && !document.documentElement.classList.contains("wwj-front")) { vid.poster = vid.dataset.poster; vid.src = vid.dataset.src; }
      if (!vid.src) return;                                              // not asked for yet: the opening screen comes first
      if (show) { const p = vid.play(); if (p && p.catch) p.catch(() => {}); } else vid.pause();
    };
    new MutationObserver(sync).observe(document.getElementById("scene"), { attributes: true, attributeFilter: ["hidden"] });
    for (const ev of ["pointerdown", "keydown", "touchend"]) window.addEventListener(ev, sync, { passive: true });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });
    sync();
  })();
  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", () => { setTimeout(fit, 200); setTimeout(fit, 700); });
  // in play many small things are hidden and shown every second: only a change of screen needs a new fit
  let fitted = null;
  new MutationObserver(() => { const m = fullMode(); if (m !== fitted) { fitted = m; fit(); } }).observe(stage, { subtree: true, attributes: true, attributeFilter: ["hidden"] });
  fit(); fitted = fullMode();
  // Safety net for older browsers without overflow:clip: never let the stage or page sit scrolled
  const unscroll = () => {
    for (const el of [stage, document.scrollingElement, document.body, ...stage.querySelectorAll(".screen")]) if (el && (el.scrollTop || el.scrollLeft)) { el.scrollTop = 0; el.scrollLeft = 0; }
  };
  document.addEventListener("scroll", unscroll, true); document.addEventListener("focusin", () => requestAnimationFrame(unscroll));
  if (!(window.CSS && CSS.supports && CSS.supports("overflow", "clip"))) setInterval(unscroll, 1000);          // reading scroll positions makes the page lay itself out, so only where it's needed
  // The painted title art replaced the drawn Galilee scene (2026-12-10); TitleScene stays for its verse picker.
  (function titleArt() {
    const rnd = (a, b) => a + Math.random() * (b - a);
    const clouds = $("#ta-clouds"), motes = $("#ta-motes"), birds = $("#ta-birds");
    for (let i = 0; i < 6; i++) {                    // clouds drift right across the sky band, behind the hills
      const c = document.createElement("img"); c.className = "ta-cloud"; c.loading = "lazy"; c.src = "data/title/cloud.webp?v=2"; c.alt = "";
      const w = rnd(70, 170), dur = rnd(90, 160);
      c.style.cssText = `width:${w}px; left:${-w}px; top:${rnd(-6, 78)}px; --dx:${960 + w * 2}px; animation-duration:${dur}s; animation-delay:${-rnd(0, dur)}s; opacity:${rnd(.7, .95)}`;
      clouds.appendChild(c);
    }
    for (let i = 0; i < 18; i++) {                   // dust motes in the sunlight
      const m = document.createElement("i"); m.className = "ta-mote"; const dur = rnd(7, 14);
      m.style.cssText = `left:${rnd(10, 95)}%; top:${rnd(35, 95)}%; --mx:${rnd(-40, 40)}px; animation-duration:${dur}s; animation-delay:${-rnd(0, dur)}s; transform:scale(${rnd(.6, 1.3)})`;
      motes.appendChild(m);
    }
    const fx = $("#ta-fx");
    for (let i = 0; i < 7; i++) {                    // cooking smoke rising from a courtyard behind the far houses
      const p = document.createElement("i"); p.className = "ta-smoke"; const dur = rnd(6, 8);
      p.style.cssText = `left:74.6%; top:31%; animation-duration:${dur}s; animation-delay:${-i * dur / 7}s; --sx:${rnd(14, 34)}px`;
      fx.appendChild(p);
    }
    for (let i = 0; i < 9; i++) {                    // olive leaves drifting down from the trees on the left
      const l = document.createElement("i"); l.className = "ta-leaf"; const dur = rnd(9, 15);
      l.style.cssText = `left:${rnd(-2, 30)}%; top:${rnd(30, 60)}%; --lx:${rnd(160, 380)}px; --ly:${rnd(140, 260)}px; --lr:${rnd(300, 900)}deg; animation-duration:${dur}s; animation-delay:${-rnd(0, dur)}s; background:${["#7a9a3a", "#93ad4a", "#a7b85a"][i % 3]}`;
      fx.appendChild(l);
    }
    for (let i = 0; i < 3; i++) {                    // butterflies over the grass
      const b = document.createElement("i"); b.className = "ta-fly"; const dur = rnd(10, 16);
      b.style.cssText = `left:${[14, 44, 84][i]}%; top:${[72, 70, 58][i]}%; animation-duration:${dur}s; animation-delay:${-rnd(0, dur)}s; --c:${["#fff6d6", "#ffd66a", "#f8f1ff"][i]}`;
      fx.appendChild(b);
    }
    for (let i = 0; i < 6; i++) {                    // birds gliding over the hills
      const b = document.createElement("i"); b.className = "ta-bird"; const dur = rnd(28, 40);
      b.style.cssText = `left:-30px; top:${rnd(20, 110)}px; --bx:1020px; animation-duration:${dur}s; animation-delay:${-rnd(0, dur) - i * 3}s; scale:${rnd(.7, 1.1)}`;
      birds.appendChild(b);
    }
  })();

  // ---- Controller rumble on key moments, keyed off the game's sound effects
  // 2026-12-19: firmer everyday effects (pickup, coin, interact) so Bobby can feel them; see Input RUMBLE.
  const RUMBLE_FOR = { chime: "page", heal: "heal", call: "call", rumble: "big", rip: "big", catch: "coin", haul: "pickup",
    splash: "land", unlock: "page", denied: "deny", door: "tap", lamp: "tap", select: "select", flop: "tap", thud: "land", smash: "big" };
  const sfx = Sound.sfx;
  Sound.sfx = (name, ...rest) => { const r = sfx.call(Sound, name, ...rest); if (RUMBLE_FOR[name]) Input.rumble(RUMBLE_FOR[name]); return r; };

  // ---- Toast
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 2600);
  }

  // ---- Title verse, in the chosen translation
  let bibleReady = false;
  function showTitleVerse() {
    $(".verse-panel").classList.toggle("no-ref", Settings.get("verseRefs") === "off");
    if (!bibleReady) return;
    const cur = Bible.current();
    const ref = (TitleScene.verse && TitleScene.verse()) || TITLE_VERSE;
    $("#title-verse").textContent = Bible.verse(ref) || Bible.verse(TITLE_VERSE);
    $("#title-ref").textContent = `${Bible.verse(ref) ? ref : TITLE_VERSE} (${cur.abbr})`;
    $("#hint-abbr").textContent = cur.abbr;
    $("#reading-name").textContent = cur.name;
  }

  // ---- Bobby, 2026-12-10: only Mary's day in Nazareth is playable until that level is locked down.
  // The other chapters stay in the code; flip this to false to open them again.
  const ONLY_NAZARETH = window.WWJ_ONLY_NAZARETH = true;
  const SOON = "More of the story is coming soon.";
  // ---- Title menu
  const items = [...document.querySelectorAll(".menu-item")];
  const cont = items.find((b) => b.dataset.action === "continue");
  const loadBtn = items.find((b) => b.dataset.action === "load");
  // Save journals (2026-12-12): Continue opens the journal played last; New Game and Load Game open js/journal-ui.js
  function lastJournal() {
    const list = Journals.list().filter((j) => !j.empty);
    return list.find((j) => j.active) || list.sort((a, b) => (b.last || 0) - (a.last || 0))[0] || null;
  }
  function refreshContinue() {
    const j = lastJournal();
    cont.hidden = !j;
    cont.querySelector(".note").textContent = j ? `${j.name || `Journal ${j.n}`} · ${j.chapter.replace(" in Nazareth", "")}` : "";
    // Mary's day finished (credits seen): Continue takes the player back into Nazareth to finish side tasks
    const lbl = [...cont.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()); if (lbl) lbl.textContent = j && j.done ? "Return to Nazareth " : "Continue "; cont.classList.toggle("long", !!(j && j.done));
    // 100% in Nazareth (js/vg-cheer.js): a gold star under the title
    document.querySelectorAll("#title-screen .ti-sign, #title-screen .ti-title").forEach((box) => {
      let chip = box.querySelector(".ti-gold");
      if (!chip) { chip = document.createElement("div"); chip.className = "ti-gold"; chip.textContent = "★ 100% complete"; box.appendChild(chip); }
      chip.hidden = !(j && j.gold);
    });
    loadBtn.disabled = !Journals.any();
    loadBtn.querySelector(".note").textContent = Journals.any() ? "" : "No journals yet";
  }
  function backToTitle() {
    title.hidden = false; $("#scene").hidden = false;
    refreshContinue(); select(0, true); showTitleVerse(); enabled()[0].focus();
  }
  CloudUI.setLoad(() => playJournal(), backToTitle);
  refreshContinue();
  document.addEventListener("wwj:cloud", refreshContinue);          // a journal may have come down from the cloud
  const enabled = () => items.filter((b) => !b.disabled && !b.hidden);
  let sel = 0;
  function select(i, quiet) {
    const list = enabled();
    const prev = sel;
    sel = (i + list.length) % list.length;
    if (!quiet && sel !== prev) Sound.sfx("btnHover");   // a soft click when a plank is highlighted (Bobby, 2026-12-19)
    items.forEach((b) => b.classList.toggle("selected", b === list[sel]));
  }
  // Button click sounds: a mouse or finger plays the press on pointerdown and the release on pointerup, like a real button;
  // keys and the controller play both together when they activate it.
  let pointerPress = 0;
  function btnClick(btn) { if (performance.now() - pointerPress < 800) return; Sound.sfx("btnDown"); setTimeout(() => Sound.sfx("btnUp"), 70); }
  function wireClick(b) {
    b.addEventListener("pointerdown", () => { if (b.disabled) return; pointerPress = performance.now(); Sound.sfx("btnDown"); });
    b.addEventListener("pointerup", () => { if (!b.disabled) Sound.sfx("btnUp"); });
  }
  function activate(btn) {
    const a = btn.dataset.action;
    btnClick(btn);   // press + release click (sd-squelchy)
    btn.classList.add("pressed"); setTimeout(() => btn.classList.remove("pressed"), 160);
    if (a === "options") openOptions();
    else if (a === "start") CloudUI.ready(() => JournalUI.openNew(() => playJournal(), backToTitle));
    else if (a === "load") CloudUI.ready(() => JournalUI.openLoad(() => playJournal(), backToTitle));
    else if (a === "proto") startProto();
    else if (a === "village") startVillage();
    else if (a === "continue") CloudUI.ready(() => { const j = lastJournal(); if (j) JournalUI.resume(j.n, () => playJournal(), backToTitle); });
  }
  // Play the journal that was just loaded into the live save
  function playJournal() {
    if (ONLY_NAZARETH) startPrologue(0);
    else {
      const done = savedProgress(), next = Math.max(0, ...done) + 1;
      if (!done.length && Prologue.nextIndex() >= 0) startPrologue(Prologue.nextIndex());
      else if (!done.length && !Player.get()) withCreator(() => startLevel(1));
      else if (!LEVELS[next]) toast(`You've finished every level so far. Level ${next} is coming soon.`);
      else if (!Player.get()) withCreator(() => startLevel(next));   // saves from before the creator existed
      else startLevel(next);
    }
  }
  items.forEach((b) => {
    b.addEventListener("mouseenter", () => { if (!b.disabled) select(enabled().indexOf(b)); });
    b.addEventListener("focus", () => { if (!b.disabled) select(enabled().indexOf(b)); });
    b.addEventListener("click", () => activate(b));
  });
  select(0, true);
  // the menu planks and the corner planks (Chapters, sound) click like real buttons
  items.forEach(wireClick);
  ["ti-chapters", "ti-sound"].forEach((id) => { const b = document.getElementById(id); if (b) { wireClick(b); b.addEventListener("click", () => btnClick(b)); } });

  // ---- Title theme (Bobby's song, 2026-12-10): loops while the title backdrop shows (title, Options, creator),
  // under the Music slider. Leaving for a level fades it out, unless that level already started its own song.
  const TITLE_SONG = "data/audio/music/title-screen.mp3?v=1";   // Bobby's title clip sound (2026-12-12), raised 8.5 dB to match the old theme
  function titleMusic() {
    const onTitle = !$("#scene").hidden;
    if (onTitle && !Sound.current()) { Sound.holdMusic(true); Sound.ambience(false); Sound.trackLevel(1); Sound.track(TITLE_SONG); }
    else if (!onTitle && Sound.current() === TITLE_SONG) { Sound.track(null); Sound.holdMusic(false); Sound.ambience(true); }
  }
  new MutationObserver(titleMusic).observe($("#scene"), { attributes: true, attributeFilter: ["hidden"] });
  titleMusic();

  // ---- Level 1
  const levelScreen = $("#level-screen");
  const LEVELS = StoryLevels;
  const anyRunning = () => LEVELS.some((L) => L && L.isRunning()) || Prologue.chapters.some((L) => L.isRunning()) || Proto3D.isRunning() || (typeof VG !== "undefined" && VG.isRunning());
  Input.setGameMode(anyRunning);
  const protoScreen = $("#proto-screen");
  function startProto() {
    Sound.unlock();
    title.hidden = true; protoScreen.hidden = false; $("#scene").hidden = true;
    try {
      Proto3D.start(() => {
        protoScreen.hidden = true; title.hidden = false; $("#scene").hidden = false;
        select(0, true); enabled()[0].focus();
      });
    } catch (err) {
      console.error(err);
      protoScreen.hidden = true; title.hidden = false; $("#scene").hidden = false;
      toast("The 3D test needs WebGL, which this browser didn't allow.");
    }
  }
  // ---- The explorable village (new look, 2026-12-09): Mary's morning and Joseph's evening in Nazareth
  function startVillage() {
    Sound.unlock();
    title.hidden = true; $("#scene").hidden = true;
    try {
      Nazareth.open(() => {
        title.hidden = false; $("#scene").hidden = false;
        refreshContinue(); select(0, true); showTitleVerse(); enabled()[0].focus();
      });
    } catch (err) {
      console.error(err);
      title.hidden = false; $("#scene").hidden = false;
      toast("The village needs WebGL, which this browser didn't allow.");
    }
  }
  // ---- Character creator: a new game starts by making your own follower
  function withCreator(then) {
    title.hidden = true;
    Creator.open(() => { TitleScene.refresh(); then(); }, () => {
      title.hidden = false; refreshContinue(); select(0, true); enabled()[0].focus();
    });
  }
  // A new game begins with the prologue (playing as Mary and the others who were there),
  // then the character creator opens as the ministry begins.
  function newGame() { startPrologue(0); }
  // The main game's prologue: the explorable village stands in for chapter 1 (Mary's day in Nazareth)
  // and chapter 3 (Joseph's evening); the other chapters are the painted 2.5D levels.
  function prologueSeq() {
    const P = Prologue.chapters.slice();
    if (typeof Nazareth !== "undefined" && Nazareth.level && typeof VG !== "undefined") { P[0] = Nazareth.level("mary"); P[2] = Nazareth.level("joseph"); }
    return P;
  }
  function startPrologue(i = 0) {
    if (ONLY_NAZARETH && i > 0) { title.hidden = false; $("#scene").hidden = false; refreshContinue(); select(0, true); showTitleVerse(); enabled()[0].focus(); toast(SOON); return; }
    const P = prologueSeq(), L = P[i];
    if (!L) { withCreator(() => startLevel(1)); return; }
    Sound.unlock();
    if (L.village) {
      title.hidden = true; $("#scene").hidden = true;
      try {
        L.start((reason) => {
          if (reason === "next") { if (P[i + 1]) startPrologue(i + 1); else withCreator(() => startLevel(1)); return; }
          if (reason === "done" && window.WWJChapters) { refreshContinue(); select(0, true); showTitleVerse(); WWJChapters.finished("nazareth"); return; }
          title.hidden = false; $("#scene").hidden = false;
          refreshContinue(); select(0, true); showTitleVerse(); enabled()[0].focus();
        });
      } catch (err) {
        console.error(err); title.hidden = false; $("#scene").hidden = false;
        toast("Nazareth needs WebGL, which this browser didn't allow.");
      }
      return;
    }
    const screen = $(L.screen);
    title.hidden = true; screen.hidden = false; $("#scene").hidden = true;
    L.start((reason) => {
      if (reason === "next") { screen.hidden = true; if (P[i + 1]) startPrologue(i + 1); else withCreator(() => startLevel(1)); return; }
      screen.hidden = true; title.hidden = false; $("#scene").hidden = false;
      refreshContinue(); select(0, true); showTitleVerse(); enabled()[0].focus();
    });
  }
  function savedProgress() {
    try { return JSON.parse(localStorage.getItem("wwj.save") || "{}").completed || []; } catch (e) { return []; }
  }
  function startLevel(n = 1) {
    Sound.unlock();
    const screen = LEVELS[n].screen ? $(LEVELS[n].screen) : levelScreen;
    title.hidden = true; screen.hidden = false;
    $("#scene").hidden = true;
    LEVELS[n].start((reason) => {
      if (reason === "next" && LEVELS[n + 1]) { startLevel(n + 1); return; }
      screen.hidden = true; title.hidden = false; $("#scene").hidden = false;
      if (reason === "next") toast("That's every level so far. More of the journey is coming soon.");
      refreshContinue(); select(0, true); showTitleVerse();
      enabled()[0].focus();
    });
  }

  // ---- Options
  const title = $("#title-screen"), options = $("#options-screen");
  // Options can also be opened from the pause menu in a level; onBack returns there.
  let optionsBack = null;
  let optionsQuit = null;   // set when Options is opened from inside the game: shows "Quit game"
  window.WWJ = { openOptions: (onBack, onQuit) => { optionsBack = onBack; optionsQuit = onQuit || null; openOptions(true); } };
  function openOptions(fromGame) {
    if (fromGame !== true) { optionsBack = null; optionsQuit = null; }
    { const qb = $("#opt-quit"); if (qb) qb.hidden = !optionsQuit; }
    $("#opt-cloud").hidden = fromGame === true || !Cloud.can();
    title.hidden = true; options.hidden = false;
    renderOptions();
    showTab($('.op-tab[aria-selected="true"]').dataset.tab, true);
  }
  // ---- Options tabs: Sound, Bible, Play (tap them, or LB / RB on a pad, PgUp / PgDn on a keyboard)
  const tabs = [...document.querySelectorAll(".op-tab:not(.op-link)")];
  function showTab(id, focus) {
    tabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.tab === id)));
    document.querySelectorAll(".op-pane").forEach((p) => (p.hidden = p.id !== id));
    if (focus) tabs.find((t) => t.dataset.tab === id).focus();
  }
  tabs.forEach((t) => t.addEventListener("click", () => { if (t.getAttribute("aria-selected") !== "true") Sound.sfx("move"); showTab(t.dataset.tab); }));
  $(".options-panel").addEventListener("tabpage", (e) => {
    const i = tabs.findIndex((t) => t.getAttribute("aria-selected") === "true");
    const next = tabs[(i + e.detail + tabs.length) % tabs.length];
    Sound.sfx("move"); showTab(next.dataset.tab, true);
  });
  function closeOptions() {
    Sound.sfx("back");
    Narration.stop();
    options.hidden = true;
    if (optionsBack) { const cb = optionsBack; optionsBack = null; cb(); return; }
    title.hidden = false;
    showTitleVerse();
    items.find((b) => b.dataset.action === "options").focus();
  }

  function renderTranslations() {
    const list = $("#tr-list");
    const cur = bibleReady ? Bible.current().id : "kjv";
    const ready = bibleReady ? Bible.list() : [{ id: "kjv", name: "King James Version", abbr: "KJV" }];
    const rows = [
      ...ready.map((t) => ({ id: t.id, name: t.name, desc: t.about || `${t.abbr} · ${t.license || "public domain"} · all four Gospels`, badge: t.id === "kjv" ? "Default" : "Free", ok: true })),
      ...UPCOMING,
    ];
    list.replaceChildren(...rows.map((t) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "tr" + (t.ok ? " available" : "");
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(t.id === cur));
      b.disabled = !t.ok;
      const body = document.createElement("span"); body.className = "body";
      const n = document.createElement("span"); n.className = "name"; n.textContent = t.name;
      const d = document.createElement("span"); d.className = "desc"; d.textContent = t.desc;
      const g = document.createElement("span"); g.className = "badge"; g.textContent = t.badge;
      body.append(n, d); b.append(body, g);
      if (t.ok) b.addEventListener("click", async () => {
        if (!bibleReady) return;
        Sound.sfx("move");
        await Bible.setTranslation(t.id);
        renderTranslations(); renderNarrators();
        list.querySelector('[aria-checked="true"]').focus();
        $("#reading-name").textContent = Bible.current().name;
      });
      return b;
    }));
  }

  // ---- Narrator list for the chosen translation (js/narration.js)
  function renderNarrators() {
    const sel = $("#opt-narrator"), trId = bibleReady ? Bible.current().id : "kjv";
    const list = (() => { try { return Narration.narrators(trId); } catch (e) { return []; } })();
    if (!list.length) {
      const o = document.createElement("option"); o.textContent = "None for this translation yet";
      sel.replaceChildren(o); sel.disabled = true; $("#opt-preview").disabled = true; return;
    }
    sel.disabled = false; $("#opt-preview").disabled = false;
    const chosen = Settings.get(`narrator.${trId}`) || Narration.defaultId(trId) || list[0].id;
    const opt = (n) => {
      const o = document.createElement("option"); o.value = n.id; o.textContent = `${n.name} · ${n.desc}`; o.selected = n.id === chosen; return o;
    };
    const group = (label, items) => { const g = document.createElement("optgroup"); g.label = label; g.append(...items.map(opt)); return g; };
    const ai = list.filter((n) => !n.human), people = list.filter((n) => n.human);
    sel.replaceChildren(...(people.length ? [group("AI voices", ai), group("Human readers (LibriVox)", people)] : ai.map(opt)));
  }
  $("#opt-narrator").addEventListener("change", (e) => {
    const trId = bibleReady ? Bible.current().id : "kjv";
    Settings.set(`narrator.${trId}`, e.target.value);
    Sound.sfx("move");
    if (Narration.active()) preview();
  });
  let previewTimer;
  function preview() {
    const trId = bibleReady ? Bible.current().id : "kjv";
    clearTimeout(previewTimer);
    const narrator = Settings.get(`narrator.${trId}`);
    const ok = Narration.play(trId, Narration.sample(trId, narrator) || "Matthew 4", { narrator });
    if (ok) previewTimer = setTimeout(() => Narration.stop(), 9000);
  }
  $("#opt-preview").addEventListener("click", () => { if (Narration.active()) { Narration.stop(); clearTimeout(previewTimer); } else preview(); });
  Narration.load().then(() => { if (!options.hidden) renderNarrators(); }).catch((err) => console.warn("Narration not loaded:", err.message));

  function renderOptions() {
    renderTranslations();
    renderNarrators();
    for (const k of ["music", "sfx", "env"]) {
      $(`#opt-${k}`).value = Settings.get(k);
      $(`#out-${k}`).textContent = Settings.get(k);
      $(`#opt-${k}`).style.setProperty("--v", Settings.get(k) * 10 + "%");
    }
    document.querySelectorAll(".pills").forEach((group) => {
      const v = Settings.get(group.dataset.setting);
      group.querySelectorAll(".pill").forEach((p) => {
        p.setAttribute("role", "radio");
        p.setAttribute("aria-checked", String(p.dataset.value === v));
      });
    });
  }

  for (const k of ["music", "sfx", "env"]) {
    $(`#opt-${k}`).addEventListener("input", (e) => {
      Settings.set(k, Number(e.target.value));
      Settings.set("muted", "off");     // moving a slider means they want to hear it
      applyVolumes();
      $(`#out-${k}`).textContent = e.target.value;
      e.target.style.setProperty("--v", e.target.value * 10 + "%");
    });
  }
  document.querySelectorAll(".pills").forEach((group) => {
    group.addEventListener("click", (e) => {
      const p = e.target.closest(".pill");
      if (!p) return;
      Sound.sfx("move");
      Settings.set(group.dataset.setting, p.dataset.value);
      renderOptions();
    });
  });
  $("#opt-back").addEventListener("click", closeOptions);
  $("#opt-cloud").addEventListener("click", () => { Sound.sfx("select"); const back = () => { JournalUI.close(); title.hidden = true; options.hidden = false; $("#opt-cloud").focus(); }; options.hidden = true; title.hidden = false; CloudUI.page(back); });
  $("#opt-privacy").addEventListener("click", () => { if (window.Privacy) Privacy.open(); });
  $("#opt-report").addEventListener("click", () => { if (window.Report) Report.open({ onClose: () => $("#opt-report").focus() }); });
  // Quit game (only shown when Options was opened from inside the game): back to the game's pause menu, which asks first
  $("#opt-quit").addEventListener("click", () => { const q = optionsQuit; if (!q) return; optionsQuit = null; closeOptions(); setTimeout(q, 30); });
  $("#opt-reset").addEventListener("click", async () => {
    Settings.reset();
    applyVolumes();
    Sound.sfx("back");
    if (bibleReady) await Bible.setTranslation("kjv");
    renderOptions();
    $("#reading-name").textContent = bibleReady ? Bible.current().name : "King James Version";
  });

  // ---- Keyboard
  document.addEventListener("keydown", (e) => {
    if (!options.hidden) {
      if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); closeOptions(); }
      return;
    }
    if (anyRunning() || Creator.isOpen() || JournalUI.isOpen()) return;
    if (e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === "s" || e.key === "d") { e.preventDefault(); select(sel + 1); enabled()[sel].focus(); }
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "w" || e.key === "a") { e.preventDefault(); select(sel - 1); enabled()[sel].focus(); }
    else if (e.key === "Enter" && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); activate(enabled()[sel]); }
  });

  // ---- Sound starts on the first click or key press (browsers block autoplay)
  function applyVolumes() {
    const m = Settings.get("muted") === "on" ? 0 : 1;
    Sound.setMusic(Settings.get("music") * m);
    Sound.setSfx(Settings.get("sfx") * m);
    Sound.setEnv(Settings.get("env") * m);
    const b = $("#ti-sound");
    if (b) { b.setAttribute("aria-pressed", String(!m)); b.setAttribute("aria-label", m ? "Sound on: tap to mute" : "Sound off: tap to turn on"); }
  }
  applyVolumes();
  // the round sound button on the title: its first tap also starts the sound (see unlock below)
  let soundStarted = 0;
  $("#ti-sound").addEventListener("click", () => {
    const off = Settings.get("muted") === "on";
    if (!off && performance.now() - soundStarted < 1500) return;   // this tap just started the sound: keep it on
    Settings.set("muted", off ? "off" : "on"); applyVolumes();
    if (off) Sound.sfx("select");
  });
  // iPhone/iPad Safari only lets sound start on a finished tap (pointerup/touchend), not on pointerdown,
  // and a gamepad button never counts. So listen for all of them and keep listening until sound is running.
  // audioSession "playback" lets the game be heard even when the iPhone's silent switch is on (Safari 17+).
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (_) {}
  const UNLOCK_EVENTS = ["pointerdown", "pointerup", "touchend", "click", "keydown"];
  const unlock = () => {
    Sound.unlock();
    if (Sound.running && !Sound.running()) return;   // still suspended (e.g. pointerdown on iOS): try again on the next event
    soundStarted = performance.now();
    UNLOCK_EVENTS.forEach((ev) => window.removeEventListener(ev, unlock, true));
  };
  UNLOCK_EVENTS.forEach((ev) => window.addEventListener(ev, unlock, true));

  // ---- Load Scripture
  Bible.load()
    .then(() => { bibleReady = true; showTitleVerse(); })
    .catch((err) => {
      console.warn("Bible data not loaded:", err.message);
      showTitleVerse();
    });
})();
