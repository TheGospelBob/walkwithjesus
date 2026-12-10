// Title screen and Options screen.
(() => {
  const $ = (s) => document.querySelector(s);
  const TITLE_VERSE = "Matthew 4:19";
  // Shown in the picker but not playable yet.
  const UPCOMING = [];          // NIV, ESV, NLT, NKJV and NET are copyrighted and can't be bundled in full

  // ---- Fit the 960x540 stage to the window
  const stage = $("#stage");
  function fit() {
    const s = Math.min(window.innerWidth / 960, window.innerHeight / 540);
    stage.style.transform = `scale(${s})`;
  }
  window.addEventListener("resize", fit);
  fit();
  // Safety net for older browsers without overflow:clip: never let the stage or page sit scrolled
  const unscroll = () => {
    for (const el of [stage, document.scrollingElement, document.body, ...stage.querySelectorAll(".screen")]) if (el && (el.scrollTop || el.scrollLeft)) { el.scrollTop = 0; el.scrollLeft = 0; }
  };
  document.addEventListener("scroll", unscroll, true); document.addEventListener("focusin", () => requestAnimationFrame(unscroll)); setInterval(unscroll, 1000);
  // The painted title art replaced the drawn Galilee scene (2026-12-10); TitleScene stays for its verse picker.
  (function titleArt() {
    const rnd = (a, b) => a + Math.random() * (b - a);
    const clouds = $("#ta-clouds"), motes = $("#ta-motes"), birds = $("#ta-birds");
    for (let i = 0; i < 6; i++) {                    // clouds drift right across the sky band, behind the hills
      const c = document.createElement("img"); c.className = "ta-cloud"; c.src = "data/title/cloud.webp?v=2"; c.alt = "";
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
  const RUMBLE_FOR = { chime: "page", heal: "heal", call: "call", rumble: "big", rip: "big", catch: "big", haul: "tap",
    splash: "land", unlock: "select", denied: "deny", door: "tap", lamp: "tap", select: "select", flop: "tap" };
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
  function refreshContinue() {
    const hasSave = (() => { try { return !!localStorage.getItem("wwj.save"); } catch (e) { return false; } })();
    cont.disabled = !hasSave;
    const who = hasSave && Player.get();
    cont.querySelector(".note").textContent = !hasSave ? "No save yet" : who ? `${who.name}'s account` : "";
  }
  refreshContinue();
  const enabled = () => items.filter((b) => !b.disabled);
  let sel = 0;
  function select(i, quiet) {
    const list = enabled();
    const prev = sel;
    sel = (i + list.length) % list.length;
    if (!quiet && sel !== prev) Sound.sfx("move");
    items.forEach((b) => b.classList.toggle("selected", b === list[sel]));
  }
  function activate(btn) {
    const a = btn.dataset.action;
    Sound.sfx("select");
    if (a === "options") openOptions();
    else if (a === "start") newGame();
    else if (a === "proto") startProto();
    else if (a === "village") startVillage();
    else if (a === "continue" && ONLY_NAZARETH) startPrologue(0);
    else if (a === "continue") {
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

  // ---- Title theme (Bobby's song, 2026-12-10): loops while the title backdrop shows (title, Options, creator),
  // under the Music slider. Leaving for a level fades it out, unless that level already started its own song.
  const TITLE_SONG = "data/audio/music/title-theme.mp3?v=3";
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
        select(0, true); items[0].focus();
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
        refreshContinue(); select(0, true); showTitleVerse(); items[0].focus();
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
      title.hidden = false; refreshContinue(); select(0, true); items[0].focus();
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
    if (ONLY_NAZARETH && i > 0) { title.hidden = false; $("#scene").hidden = false; refreshContinue(); select(0, true); showTitleVerse(); items[0].focus(); toast(SOON); return; }
    const P = prologueSeq(), L = P[i];
    if (!L) { withCreator(() => startLevel(1)); return; }
    Sound.unlock();
    if (L.village) {
      title.hidden = true; $("#scene").hidden = true;
      try {
        L.start((reason) => {
          if (reason === "next") { if (P[i + 1]) startPrologue(i + 1); else withCreator(() => startLevel(1)); return; }
          title.hidden = false; $("#scene").hidden = false;
          refreshContinue(); select(0, true); showTitleVerse(); items[0].focus();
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
      refreshContinue(); select(0, true); showTitleVerse(); items[0].focus();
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
      items[0].focus();
    });
  }

  // ---- Options
  const title = $("#title-screen"), options = $("#options-screen");
  // Options can also be opened from the pause menu in a level; onBack returns there.
  let optionsBack = null;
  window.WWJ = { openOptions: (onBack) => { optionsBack = onBack; openOptions(true); } };
  function openOptions(fromGame) {
    if (fromGame !== true) optionsBack = null;
    title.hidden = true; options.hidden = false;
    renderOptions();
    ($('.tr[aria-checked="true"]') || $(".tr")).focus();
  }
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
      applyVolumes();
      $(`#out-${k}`).textContent = e.target.value;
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
    if (anyRunning() || Creator.isOpen()) return;
    if (e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === "s" || e.key === "d") { e.preventDefault(); select(sel + 1); enabled()[sel].focus(); }
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "w" || e.key === "a") { e.preventDefault(); select(sel - 1); enabled()[sel].focus(); }
    else if (e.key === "Enter" && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); activate(enabled()[sel]); }
  });

  // ---- Sound starts on the first click or key press (browsers block autoplay)
  function applyVolumes() {
    Sound.setMusic(Settings.get("music"));
    Sound.setSfx(Settings.get("sfx"));
    Sound.setEnv(Settings.get("env"));
  }
  applyVolumes();
  // iPhone/iPad Safari only lets sound start on a finished tap (pointerup/touchend), not on pointerdown,
  // and a gamepad button never counts. So listen for all of them and keep listening until sound is running.
  // audioSession "playback" lets the game be heard even when the iPhone's silent switch is on (Safari 17+).
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (_) {}
  const UNLOCK_EVENTS = ["pointerdown", "pointerup", "touchend", "click", "keydown"];
  const unlock = () => {
    Sound.unlock();
    const h = $("#hint-sound"); if (h) h.remove();
    if (Sound.running && !Sound.running()) return;   // still suspended (e.g. pointerdown on iOS): try again on the next event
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
