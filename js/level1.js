// Level 1: "Fishers of Men" (Luke 5:1-11, Matthew 4:18-22, Mark 1:16-20).
//
// Jesus walks the shore of Galilee through the crowd to Simon's boat, teaches
// from it, and tells Simon to let down the nets. The player hauls in the great
// catch, signals James and John for help, then calls them from their father's
// boat. The level ends with a verse puzzle: catch the words of Matthew 4:19 in order.
//
// Art is drawn at 240x135 and scaled 4x, like the title screen.
const Level1 = (() => {
  const W = 240, H = 135, WORLD = 480, SURF = 60;
  let view, vctx, pix, p, hud, running = false, onExit = null;
  let t0 = 0, now = 0, last = 0, phase = "", camX = 0;
  const keys = {};
  let actionQueued = false;

  // ---------- small helpers
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  function r(x, y, w, h, c, a = 1) {
    p.globalAlpha = a; p.fillStyle = c; p.fillRect(Math.round(x), Math.round(y), w, h); p.globalAlpha = 1;
  }
  function circ(cx, cy, rad, c, a) {
    for (let dy = -rad; dy <= rad; dy++) {
      const w = Math.floor(Math.sqrt(rad * rad - dy * dy));
      r(cx - w, cy + dy, 2 * w + 1, 1, c, a);
    }
  }
  function verse(ref) {
    try { return Bible.verse(ref) || ""; } catch (e) { return ""; }
  }
  function abbr() { try { return Bible.current().abbr; } catch (e) { return "KJV"; } }

  // ---------- sprites
  // A villager or disciple, 8 wide and 14 tall, standing with feet at (x, y).
  function person(x, y, o) {
    const top = y - 14, hair = o.hair || "#3a2618", skin = o.skin || "#e2b48a", robe = o.robe;
    const bob = o.walk ? (Math.floor(now / 140) % 2) : 0;
    const ty = top - bob * 0;
    r(x + 2, ty, 4, 1, hair); r(x + 1, ty + 1, 6, 2, hair); r(x + 2, ty + 2, 4, 3, skin);
    r(x + 1, ty + 3, 1, 2, hair); r(x + 6, ty + 3, 1, 2, hair);
    if (o.beard) { r(x + 2, ty + 4, 4, 1, o.beard); r(x + 3, ty + 5, 2, 1, o.beard); }
    if (o.headcloth) { r(x + 1, ty, 6, 2, o.headcloth); r(x + 1, ty + 2, 1, 3, o.headcloth); r(x + 6, ty + 2, 1, 3, o.headcloth); }
    r(x + 1, ty + 5, 6, 7, robe); r(x, ty + 6, 1, 4, robe); r(x + 7, ty + 6, 1, 4, robe);
    r(x + 5, ty + 5, 2, 7, "#000", 0.12);
    if (o.belt) r(x + 1, ty + 8, 6, 1, o.belt);
    if (o.arms === "up") { r(x - 1, ty + 2, 1, 4, robe); r(x + 8, ty + 2, 1, 4, robe); r(x - 1, ty + 1, 1, 1, skin); r(x + 8, ty + 1, 1, 1, skin); }
    const lf = o.walk ? Math.floor(now / 140) % 2 : 0;
    r(x + 2, ty + 12, 1, lf ? 1 : 2, "#5a3a22"); r(x + 5, ty + 12, 1, lf ? 2 : 1, "#5a3a22");
  }
  // A seated listener: only head and shoulders show.
  function sitter(x, y, robe, hair, skin = "#e2b48a") {
    r(x + 2, y - 9, 4, 1, hair); r(x + 1, y - 8, 6, 2, hair); r(x + 2, y - 7, 4, 3, skin);
    r(x + 1, y - 4, 6, 3, robe); r(x, y - 2, 8, 2, robe);
  }
  function jesus(x, y, o = {}) {
    const top = y - 18;
    if (o.glow !== false) { circ(x + 6, top + 9, 13, "#ffe7a8", 0.16 + (o.pulse || 0)); circ(x + 6, top + 9, 9, "#ffe7a8", 0.16); }
    r(x + 3, top - 1, 6, 1, "#f2c94c");
    r(x + 3, top, 6, 1, "#6b3f22"); r(x + 2, top + 1, 8, 3, "#6b3f22"); r(x + 3, top + 2, 6, 4, "#e8b88a");
    r(x + 2, top + 3, 1, 5, "#6b3f22"); r(x + 9, top + 3, 1, 5, "#6b3f22");
    r(x + 4, top + 3, 1, 1, "#2e5a3a"); r(x + 7, top + 3, 1, 1, "#2e5a3a"); r(x + 4, top + 5, 4, 1, "#7a4a2a");
    r(x + 1, top + 6, 10, 10, "#f4f0e6"); r(x, top + 7, 1, 6, "#f4f0e6"); r(x + 11, top + 7, 1, 6, "#f4f0e6");
    r(x + 7, top + 6, 4, 10, "#e3d4b6"); r(x + 1, top + 10, 10, 1, "#3d6fb6");
    if (o.arms === "up") { r(x - 1, top + 3, 1, 5, "#f4f0e6"); r(x + 12, top + 3, 1, 5, "#f4f0e6"); r(x - 1, top + 2, 1, 1, "#e8b88a"); r(x + 12, top + 2, 1, 1, "#e8b88a"); }
    const lf = o.walk ? Math.floor(now / 130) % 2 : 0;
    r(x + 3, top + 16, 2, lf ? 1 : 2, "#6b4a2a"); r(x + 7, top + 16, 2, lf ? 2 : 1, "#6b4a2a");
  }
  function boat(x, y, o = {}) {
    // y is the waterline. 48 wide.
    const sink = o.sink || 0, yy = y + sink;
    if (o.sail) { r(x + 22, yy - 26, 2, 22, "#5a3518"); r(x + 24, yy - 24, 12, 13, "#ece5d2"); r(x + 24, yy - 12, 12, 1, "#cfc6b0"); }
    r(x, yy - 4, 48, 4, "#8a5528"); r(x + 3, yy, 42, 3, "#5e3818"); r(x - 2, yy - 6, 4, 2, "#8a5528"); r(x + 46, yy - 6, 4, 2, "#8a5528");
    r(x, yy - 4, 48, 1, "#a8703a");
    if (o.fish) for (let i = 0; i < o.fish; i++) r(x + 4 + ((i * 7) % 40), yy - 5 - Math.floor(i / 6), 3, 1, i % 2 ? "#d8e4ea" : "#b8c8d0");
  }
  function fishSprite(x, y, dir, c = "#c8d8e0") {
    r(x, y, 4, 2, c); r(x + (dir > 0 ? -2 : 4), y, 2, 2, c, 0.8); r(x + (dir > 0 ? 3 : 0), y, 1, 1, "#203040");
  }
  function netRack(x, y) {
    r(x, y - 16, 1, 16, "#5e432a"); r(x + 22, y - 16, 1, 16, "#5e432a"); r(x, y - 16, 23, 1, "#5e432a");
    for (let i = 0; i < 7; i++) r(x + 1 + i * 3, y - 15, 1, 11, "#efe2c2", 0.6);
    for (let j = 0; j < 4; j++) r(x + 1, y - 14 + j * 3, 21, 1, "#efe2c2", 0.6);
  }
  function reeds(x, y) {
    const sway = Math.round(Math.sin(now / 700 + x) * 0.6);
    for (const [dx, h, c] of [[0, 14, "#6fa046"], [2, 10, "#4f7f33"], [4, 16, "#7fb04e"], [6, 11, "#4f7f33"], [8, 13, "#6fa046"]]) r(x + dx + sway, y - h, 1, h, c);
    r(x + 3 + sway, y - 19, 2, 4, "#6b4a2a"); r(x + 7 + sway, y - 16, 2, 3, "#6b4a2a");
  }
  function sky(sunX) {
    for (const [y, h, c] of [[0, 18, "#46407a"], [18, 16, "#6a5690"], [34, 12, "#9a6a94"], [46, 10, "#d68a86"], [56, 8, "#f0a47c"], [64, 6, "#f8c482"], [70, 4, "#ffdc96"]]) r(0, y, W, h, c);
    circ(sunX, 60, 24, "#ffe2a6", 0.14); circ(sunX, 60, 15, "#ffe2a6", 0.22); circ(sunX, 60, 8, "#fff3cc");
  }
  function birds(off) {
    const d = (now / 120) % 300;
    for (const [bx, by] of [[30, 26], [48, 20], [180, 16]]) {
      const x = ((bx + d - off) % 300 + 300) % 300 - 30, f = Math.floor(now / 250 + bx) % 2;
      r(x, by + f, 2, 1, "#2e2648"); r(x + 2, by + 1 - f, 1, 1, "#2e2648"); r(x + 3, by + f, 2, 1, "#2e2648");
    }
  }

  // ---------- characters on the shore
  const CROWD_LINES = [
    "Rabbi! We came from Capernaum to hear you teach.",
    "He read from the prophet Isaiah in Nazareth. Everyone was talking about it.",
    "Let me through! I want to hear the word of God.",
    "The fishermen came in at dawn with empty nets.",
    "My mother was healed of a fever. Simon's mother-in-law too, they say.",
    "Teacher, speak to us!",
  ];
  let npcs = [], followers = [], player, trail = [];
  function setupShore(stage) {
    player = { x: stage === 1 ? 24 : 228, y: 124, face: 1, walking: false, target: null };
    trail = [];
    npcs = [];
    if (stage === 1) {
      const robes = ["#8a5a3a", "#4f7a8e", "#a07a4a", "#7a5a8a", "#b46a5a", "#5e7a4e", "#c9b48a", "#6c8aa6"];
      for (let i = 0; i < 9; i++) {
        npcs.push({ kind: "crowd", x: 66 + i * 13 + (i % 2) * 3, y: 118 + (i % 3) * 5, robe: robes[i % robes.length],
          hair: ["#3a2618", "#5a3a22", "#2a2018", "#6b4a2a"][i % 4], headcloth: i % 3 === 0 ? "#d8c8a8" : null,
          line: CROWD_LINES[i % CROWD_LINES.length], arms: i === 4 ? "up" : null, phase: i });
      }
      npcs.push({ kind: "simon", name: "Simon", x: 214, y: 118, robe: "#8a5a3a", hair: "#2a2018", beard: "#2a2018", belt: "#5a3a22" });
      npcs.push({ kind: "andrew", name: "Andrew", x: 238, y: 121, robe: "#5e7a4e", hair: "#4a2e1a", beard: "#4a2e1a" });
      npcs.push({ kind: "james", name: "James", x: 392, y: 118, robe: "#4f6f9e", hair: "#3a2618", beard: "#3a2618" });
      npcs.push({ kind: "john", name: "John", x: 410, y: 121, robe: "#a85a4a", hair: "#5a3a22" });
      npcs.push({ kind: "zebedee", name: "Zebedee", x: 428, y: 117, robe: "#6a5a7e", hair: "#c8c0b0", beard: "#d8d0c0" });
    } else {
      npcs.push({ kind: "zebedee2", name: "Zebedee", x: 404, y: 108, robe: "#6a5a7e", hair: "#c8c0b0", beard: "#d8d0c0", inBoat: true });
      npcs.push({ kind: "james2", name: "James", x: 392, y: 108, robe: "#4f6f9e", hair: "#3a2618", beard: "#3a2618", inBoat: true });
      npcs.push({ kind: "john2", name: "John", x: 418, y: 108, robe: "#a85a4a", hair: "#5a3a22", inBoat: true });
      npcs.push({ kind: "servant", name: "Hired man", x: 430, y: 108, robe: "#a89470", hair: "#3a2618", inBoat: true });
      followers = [
        { name: "Simon", robe: "#8a5a3a", hair: "#2a2018", beard: "#2a2018", belt: "#5a3a22", x: 210, y: 124 },
        { name: "Andrew", robe: "#5e7a4e", hair: "#4a2e1a", beard: "#4a2e1a", x: 200, y: 126 },
      ];
    }
  }

  // ---------- dialogue
  let dlg = null; // { lines, i, shown, done, onEnd }
  function say(lines, onEnd) {
    dlg = { lines, i: 0, shown: 0, onEnd };
    hud.dlg.hidden = false;
    showLine();
  }
  function lineText(l) { return l.ref && !l.text ? verse(l.ref) : l.text; }
  function showLine() {
    const l = dlg.lines[dlg.i];
    dlg.full = lineText(l) || "";
    dlg.shown = 0; dlg.started = now;
    hud.dlgName.textContent = l.who || "";
    hud.dlgName.hidden = !l.who;
    const showRef = l.ref && Settings.get("verseRefs") !== "off";
    hud.dlgRef.textContent = showRef ? `${l.ref} (${abbr()})` : "";
    hud.dlgText.textContent = "";
    hud.dlg.classList.toggle("narration", !l.who);
  }
  function cps() { return { slow: 28, normal: 55, fast: 120 }[Settings.get("textSpeed")] || 55; }
  function updateDialogue() {
    if (!dlg) return;
    const n = Math.min(dlg.full.length, Math.floor(((now - dlg.started) / 1000) * cps()));
    if (n !== dlg.shown) {
      if (Math.floor(n / 3) !== Math.floor(dlg.shown / 3)) Sound.sfx("talk");
      dlg.shown = n; hud.dlgText.textContent = dlg.full.slice(0, n);
    }
    hud.dlgMore.hidden = n < dlg.full.length;
  }
  function advanceDialogue() {
    if (dlg.shown < dlg.full.length) { dlg.started = -1e9; return; }
    dlg.i++;
    if (dlg.i >= dlg.lines.length) {
      const cb = dlg.onEnd; dlg = null; hud.dlg.hidden = true;
      if (cb) cb();
    } else showLine();
  }

  // ---------- HUD
  function setLocation(a, b) { hud.locA.textContent = a; hud.locB.textContent = b; }
  function setGoal(text) { hud.goal.textContent = text; hud.goalBox.hidden = !text; }
  function setPrompt(text, wx, wy) {
    if (!text) { hud.prompt.hidden = true; return; }
    hud.prompt.hidden = false; hud.prompt.textContent = text;
    const sx = clamp((wx - camX) * 4, 90, 870), sy = clamp(wy * 4, 40, 380);
    hud.prompt.style.left = sx + "px"; hud.prompt.style.top = sy + "px";
  }
  function fade(cb) {
    hud.fade.classList.add("on");
    setTimeout(() => { cb(); setTimeout(() => hud.fade.classList.remove("on"), 60); }, 650);
  }
  function banner(title, sub) {
    hud.bannerA.textContent = title; hud.bannerB.textContent = sub;
    hud.banner.hidden = false; hud.banner.classList.remove("show"); void hud.banner.offsetWidth; hud.banner.classList.add("show");
    setTimeout(() => (hud.banner.hidden = true), 3600);
  }

  // ---------- phases
  // shore1 -> teach (cutscene) -> deep (catch) -> shore2 -> words (verse puzzle) -> done
  let deep = null, words = null, teach = null;

  function startShore1() {
    phase = "shore1"; setupShore(1); followers = [];
    setLocation("SEA OF GALILEE", "Lake of Gennesaret");
    setGoal("Walk along the shore to the fishermen's boats");
    banner("Level 1: Fishers of Men", "Luke 5 · Matthew 4 · Mark 1");
    setTimeout(() => {
      if (phase === "shore1" && !dlg) say([{ ref: "Luke 5:1" }, { ref: "Luke 5:2" }]);
    }, 1800);
  }

  function talkTo(n) {
    if (n.kind === "crowd") { Sound.sfx("select"); say([{ who: "Villager", text: n.line }]); return; }
    if (n.kind === "simon" || n.kind === "andrew") {
      Sound.sfx("select");
      say([
        { who: n.name, text: n.kind === "simon"
          ? "Rabbi, we toiled all night and caught nothing. We're washing the nets before we sleep."
          : "My brother Simon owns this boat. We fished the whole night through." },
        { who: "Jesus", text: "Simon, take me out a little way from the shore, so the people can hear." },
        { ref: "Luke 5:3" },
      ], startTeach);
      return;
    }
    if (n.kind === "james" || n.kind === "john" || n.kind === "zebedee") {
      Sound.sfx("select");
      say([{ who: n.name, text: n.kind === "zebedee"
        ? "I am Zebedee. My sons and I fish with Simon. They say you speak with authority."
        : n.kind === "james" ? "Our boat had no better luck than Simon's last night." : "Rabbi, will you teach here today? Look how many have come!" }]);
      return;
    }
    if (n.kind === "farewell") {
      say([{ who: n.name, text: n.name === "Zebedee" ? "Go with God, my sons. Listen to the Teacher." : "We'll have these nets mended by evening." }]);
      return;
    }
    if (n.kind === "zebedee2" || n.kind === "james2" || n.kind === "john2" || n.kind === "servant") {
      Sound.sfx("select");
      say([
        { ref: "Matthew 4:21" },
        { who: "Jesus", text: "James, John. Come, follow me." },
        { who: "Zebedee", text: "Go, my sons. The hired men and I will finish mending the nets." },
        { ref: "Mark 1:20" },
        { ref: "Matthew 4:22" },
      ], () => {
        Sound.sfx("chime");
        npcs = npcs.filter((x) => x.kind === "zebedee2" || x.kind === "servant").map((x) => ({ ...x, kind: "farewell" }));
        followers.push({ name: "James", robe: "#4f6f9e", hair: "#3a2618", beard: "#3a2618", x: 392, y: 118 });
        followers.push({ name: "John", robe: "#a85a4a", hair: "#5a3a22", x: 418, y: 120 });
        setGoal("Walk on along the shore with your new disciples");
        phase = "shore2-end";
      });
    }
  }

  function startTeach() {
    fade(() => {
      phase = "teach"; setGoal(""); camX = 120;
      teach = { t: now };
      say([
        { who: "Jesus", text: "Blessed are those who hear the word of God and keep it." },
        { ref: "Luke 5:4" },
        { ref: "Luke 5:5" },
      ], () => fade(startDeep));
    });
  }

  function startDeep() {
    phase = "deep"; camX = 0;
    setLocation("SEA OF GALILEE", "Out in the deep water");
    deep = { step: "drop", net: 0, haul: 0, fish: [], partner: 260, ripped: false, sink: 0, caught: 0, bx: 80 };
    for (let i = 0; i < 6; i++) deep.fish.push(newFish());
    setGoal("Let down the net");
    hud.meter.hidden = true;
  }
  function newFish(depth) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    return { x: dir > 0 ? rand(-20, 0) : rand(240, 260), y: depth || rand(SURF + 18, 128), dir, sp: rand(8, 18), c: Math.random() < 0.3 ? "#e0eaee" : "#b8c8d0", school: false };
  }

  function deepAction() {
    const d = deep;
    if (d.step === "drop") {
      d.step = "sinking"; Sound.sfx("splash"); setGoal("");
      say([{ who: "Simon", text: "At your word, Master. Let down the net!" }], () => {});
    } else if (d.step === "haul") {
      d.haul = Math.min(100, d.haul + 4.5); Sound.sfx("haul");
      if (d.haul >= 55 && !d.ripped) {
        d.ripped = true; d.step = "rip"; Sound.sfx("rip");
        say([{ ref: "Luke 5:6" }, { who: "Andrew", text: "The net is tearing! Signal James and John!" }], () => {
          d.step = "signal"; setGoal("Wave to your partners in the other boat");
        });
      }
      if (d.haul >= 100) finishCatch();
    } else if (d.step === "signal") {
      d.step = "partners"; d.wave = now; Sound.sfx("call"); setGoal("");
    }
  }
  function finishCatch() {
    const d = deep;
    d.step = "full"; hud.meter.hidden = true; setGoal(""); Sound.sfx("chime");
    say([
      { ref: "Luke 5:7" },
      { ref: "Luke 5:8" },
      { ref: "Luke 5:9" },
      { ref: "Luke 5:10" },
      { ref: "Luke 5:11" },
    ], () => fade(startShore2));
  }

  function startShore2() {
    phase = "shore2"; setupShore(2);
    setLocation("SEA OF GALILEE", "Near Capernaum");
    camX = clamp(player.x - 120, 0, WORLD - W);
    say([
      { ref: "Matthew 4:18" },
      { who: "Jesus", ref: "Matthew 4:19" },
      { ref: "Matthew 4:20" },
    ], () => setGoal("Go on along the shore to Zebedee's boat"));
  }

  function startWords() {
    fade(() => {
      phase = "words"; setLocation("SEA OF GALILEE", "Verse challenge");
      const text = verse("Matthew 4:19") || "And he saith unto them, Follow me, and I will make you fishers of men.";
      const list = text.replace(/[“”"‘’,.;:!?]/g, "").split(/\s+/).filter(Boolean);
      const per = Math.ceil(list.length / 6), chunks = [];
      for (let i = 0; i < list.length; i += per) chunks.push(list.slice(i, i + per).join(" "));
      words = { text, chunks, got: 0, fish: [], bx: 96, drop: null, spawn: 0 };
      setGoal("Catch the words of Matthew 4:19 in order");
      hud.words.hidden = false; renderWords();
      say([{ who: "Jesus", text: "Now you will catch men with the word of God. Catch the words of the verse, in order." }]);
    });
  }
  function renderWords() {
    hud.words.replaceChildren(...words.chunks.map((c, i) => {
      const s = document.createElement("span");
      s.className = "w" + (i < words.got ? " got" : "");
      s.textContent = i < words.got ? c : "· · ·";
      return s;
    }));
  }
  function wordsAction() {
    if (words.drop) return;
    words.drop = { x: words.bx + 24, d: 0, start: now }; Sound.sfx("splash");
  }
  function finishLevel() {
    phase = "done"; setGoal(""); hud.words.hidden = true; Sound.sfx("unlock");
    try {
      const save = JSON.parse(localStorage.getItem("wwj.save") || "{}");
      save.completed = Array.from(new Set([...(save.completed || []), 1]));
      localStorage.setItem("wwj.save", JSON.stringify(save));
    } catch (e) { /* storage off */ }
    $("#lv-end-h").textContent = "Level 1 complete";
    $("#lv-end-sub").textContent = "Simon Peter, Andrew, James and John left their nets and followed Jesus.";
    $("#lv-end-note").textContent = "Verse unlocked. Next: the Sabbath in Capernaum.";
    $("#lv-end-next").hidden = false;
    hud.endVerse.textContent = words.text;
    hud.endRef.textContent = `Matthew 4:19 (${abbr()})`;
    hud.end.hidden = false;
    $("#lv-end-next").focus();
  }

  // ---------- update
  function nearestTalkable() {
    let best = null, bd = 18;
    for (const n of npcs) {
      const d = Math.abs(n.x + 4 - (player.x + 6)) + Math.abs(n.y - player.y) * 0.5;
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  function updateShore(dt) {
    let dx = 0, dy = 0;
    if (!dlg) {
      if (keys.left) dx -= 1; if (keys.right) dx += 1; if (keys.up) dy -= 1; if (keys.down) dy += 1;
      if (!dx && !dy && player.target != null) {
        const diff = player.target - player.x;
        if (Math.abs(diff) > 1.5) dx = Math.sign(diff); else player.target = null;
      }
    }
    if (dx || dy) player.target = dx && keys.left !== keys.right ? null : player.target;
    const speed = 38;
    const ox = player.x, oy = player.y;
    player.x = clamp(player.x + dx * speed * dt, 4, WORLD - 16);
    player.y = clamp(player.y + dy * speed * 0.6 * dt, 116, 132);
    player.walking = player.x !== ox || player.y !== oy;
    if (dx) player.face = dx;
    if (player.walking) {
      trail.unshift({ x: player.x, y: player.y }); if (trail.length > 120) trail.pop();
      if (Math.floor(now / 260) !== Math.floor((now - dt * 1000) / 260)) Sound.sfx("step");
    }
    // followers trail behind
    followers.forEach((f, i) => {
      const tp = trail[Math.min(trail.length - 1, 14 + i * 12)];
      if (tp) { f.walking = Math.abs(f.x - tp.x) > 0.3; f.x += (tp.x - 8 - f.x) * Math.min(1, dt * 6); f.y += (tp.y + (i % 2) * 3 - f.y) * Math.min(1, dt * 6); }
    });
    camX = clamp(player.x - 110, 0, WORLD - W);

    // goals that trigger by walking
    if (phase === "shore2-end" && player.x > 452) { setPrompt(""); startWords(); return; }
    const n = dlg ? null : nearestTalkable();
    const story = n && ["simon", "andrew", "zebedee2", "james2", "john2", "servant"].includes(n.kind);
    if (n) setPrompt(`[A] ${story ? "Speak with" : "Talk to"} ${n.name || "villager"}`, n.x + 4, n.y - 26);
    else setPrompt("");
    if (actionQueued && n && !dlg) talkTo(n);
  }
  function updateDeep(dt) {
    const d = deep;
    d.fish.forEach((f) => {
      if (f.school) {
        // swim toward the net and stay inside it
        f.ox = f.ox ?? rand(0, 26); f.oy = f.oy ?? rand(0.25, 0.95);
        const tx = d.bx + 9 + f.ox + Math.sin(now / 300 + f.oy * 9) * 2, ty = SURF + 2 + d.net * f.oy;
        f.x += (tx - f.x) * dt * 1.8; f.y += (ty + Math.sin(now / 200 + f.ox) - f.y) * dt * 1.5;
        f.dir = Math.sin(now / 400 + f.y) > 0 ? 1 : -1;
      } else {
        f.x += f.dir * f.sp * dt;
        if (f.x < -30 || f.x > 270) Object.assign(f, newFish());
      }
    });
    if (d.step === "sinking") {
      d.net = Math.min(60, d.net + dt * 30);
      if (d.net >= 60 && !dlg) {
        d.step = "swarm"; d.swarmAt = now; Sound.sfx("flop");
        for (let i = 0; i < 46; i++) { const f = newFish(rand(SURF + 20, 130)); f.school = true; f.x = rand(-40, 280); d.fish.push(f); }
        d.fish.forEach((f) => (f.school = true));
        say([{ who: "Andrew", text: "Look! The water is boiling with fish!" }], () => {
          d.step = "haul"; hud.meter.hidden = false; setGoal("Haul in the net: press A again and again");
        });
      }
    }
    if (d.step === "haul" || d.step === "partners") {
      d.haul = Math.max(d.ripped ? 55 : 0, d.haul - dt * (d.step === "partners" ? 0 : 3));
      d.net = 60 - d.haul * 0.42;
      hud.meterFill.style.width = d.haul + "%";
      hud.meterLabel.textContent = d.step === "partners" ? "Your partners are coming" : d.ripped ? "Haul together!" : "Haul!";
    }
    if (d.step === "partners") {
      d.partner = Math.max(d.bx + 54, d.partner - dt * 40);
      if (d.partner <= d.bx + 54) { d.step = "haul"; setGoal("Haul together: press A again and again"); }
    }
    if (d.step === "full") {
      d.sink = Math.min(4, d.sink + dt * 2); d.net = Math.max(0, d.net - dt * 20);
      d.fish = d.fish.filter((f) => !f.school || d.net > 4);
      d.caught = Math.min(28, d.caught + dt * 20);
    }
    if (actionQueued && !dlg) deepAction();
  }
  function updateWords(dt) {
    const w = words;
    if (!dlg && !w.drop) {
      if (keys.left) w.bx -= 50 * dt; if (keys.right) w.bx += 50 * dt;
      if (w.target != null) { const df = w.target - (w.bx + 24); if (Math.abs(df) > 1) w.bx += Math.sign(df) * Math.min(Math.abs(df), 60 * dt); else w.target = null; }
      w.bx = clamp(w.bx, 0, W - 48);
    }
    // keep 4 word fish swimming: the next word always among them
    w.spawn -= dt;
    if (w.spawn <= 0 && w.fish.length < 4) {
      w.spawn = 0.8;
      const need = w.chunks[w.got], has = w.fish.some((f) => f.word === need);
      const pool = w.chunks.filter((c, i) => i >= w.got && !w.fish.some((f) => f.word === c));
      const word = !has ? need : pool[Math.floor(Math.random() * pool.length)];
      if (word) { const f = newFish(rand(SURF + 22, 124)); f.word = word; f.sp = rand(10, 16); w.fish.push(f); }
    }
    w.fish.forEach((f) => (f.x += f.dir * f.sp * dt));
    w.fish = w.fish.filter((f) => f.x > -40 && f.x < 280);
    if (w.drop) {
      const dr = w.drop;
      dr.d = Math.min(72, dr.d + dt * 90);
      const hit = w.fish.find((f) => Math.abs(f.x + 2 - dr.x) < 7 && f.y < SURF + 4 + dr.d && f.y > SURF + dr.d - 10);
      if (hit) {
        if (hit.word === w.chunks[w.got]) {
          w.got++; Sound.sfx("catch"); renderWords();
          w.fish = w.fish.filter((f) => f !== hit); w.drop = null;
          if (w.got >= w.chunks.length) finishLevel();
        } else {
          Sound.sfx("denied"); hit.dir *= -1; hit.sp = 30; hit.word = hit.word; w.drop = null;
          flashMsg("Not that one yet. Look for: " + w.chunks[w.got]);
        }
      } else if (dr.d >= 72) w.drop = null;
    }
    if (actionQueued && !dlg) wordsAction();
  }
  let flashTimer;
  function flashMsg(m) {
    hud.flash.textContent = m; hud.flash.hidden = false;
    clearTimeout(flashTimer); flashTimer = setTimeout(() => (hud.flash.hidden = true), 2000);
  }

  // ---------- draw
  function drawShore() {
    const cx = Math.round(camX);
    sky(172 - cx * 0.08);
    birds(cx * 0.3);
    // far hills, parallax
    const hx = -cx * 0.3;
    for (let k = -1; k < 3; k++) {
      const o = hx + k * 200;
      r(o, 64, 46, 10, "#7a5a7e"); r(o + 8, 60, 28, 4, "#7a5a7e"); r(o + 120, 62, 70, 12, "#7a5a7e"); r(o + 132, 58, 34, 4, "#7a5a7e");
      r(o + 60, 68, 4, 6, "#b98a7e"); r(o + 66, 70, 6, 4, "#a77a72");
    }
    for (const [y, h, c] of [[74, 8, "#4a78b5"], [82, 10, "#3f6aa6"], [92, 10, "#365d98"], [102, 10, "#2f528a"]]) r(0, y, W, h, c);
    const gx = 172 - cx * 0.08;
    [[76, 10], [79, 14], [82, 9], [86, 16], [90, 11], [95, 18], [100, 12], [106, 15]].forEach(([y, w], i) => {
      const s = Math.sin(now / 300 + i * 1.7), ww = w + Math.round(s * 2);
      r(gx - ww / 2, y, ww, 1, "#f7d9a0", (i < 4 ? 0.75 : 0.45) * (0.8 + s * 0.2));
    });
    for (let i = 0; i < 14; i++) r(((i * 53 - cx * 0.9 + Math.sin(now / 1200 + i) * 2) % 300 + 300) % 300 - 30, 84 + (i * 7) % 26, 8 + (i % 3) * 3, 1, "#9cc3ea", 0.7);
    // shoreline foam rolling in
    const foam = Math.sin(now / 900) * 1.5;
    r(0, 111 + foam * 0.3, W, 1, "#cfe4f2", 0.55);
    r(0, 112, W, 2, "#8f7048"); r(0, 114, W, 21, "#c9a46a");
    for (let k = 0; k < 8; k++) r(k * 70 + 22 - cx, 118 + (k % 3) * 4, 30 + (k % 2) * 12, 7, "#d8b67c");
    for (let k = 0; k < 14; k++) r(k * 37 + 10 - cx, 120 + (k * 5) % 13, 3, 2, "#8a8aa0");

    // world objects (sorted by y for depth)
    const items = [];
    items.push({ y: 112, d: () => boat(196 - cx, 110, { sail: true, fish: phase === "shore2" || phase === "shore2-end" ? 22 : 0 }) });
    items.push({ y: 112, d: () => boat(384 - cx, 110, { sail: true, fish: phase !== "shore1" ? 18 : 0 }) });
    if (phase === "shore1") { items.push({ y: 117, d: () => netRack(224 - cx, 120) }); items.push({ y: 117, d: () => netRack(400 - cx, 119) }); }
    items.push({ y: 125, d: () => reeds(6 - cx, 126) }); items.push({ y: 121, d: () => reeds(170 - cx, 121) });
    items.push({ y: 127, d: () => reeds(300 - cx, 127) }); items.push({ y: 126, d: () => reeds(462 - cx, 126) });
    items.push({ y: 126, d: () => { r(330 - cx, 124, 16, 6, "#6e6e82"); r(332 - cx, 122, 10, 2, "#808096"); } });
    for (const n of npcs) {
      items.push({ y: n.inBoat ? 109 : n.y, d: () => {
        const nx = n.x - cx;
        if (n.kind === "crowd") {
          const bob = Math.round(Math.sin(now / 500 + n.phase) * 0.6);
          person(nx, n.y + bob, { robe: n.robe, hair: n.hair, headcloth: n.headcloth, arms: Math.floor(now / 900 + n.phase) % 5 === 0 ? "up" : n.arms });
        } else if (n.inBoat) {
          const work = Math.floor(now / 400 + n.x) % 2;
          person(nx, 108, { robe: n.robe, hair: n.hair, beard: n.beard, arms: work ? "up" : null });
        } else {
          const work = phase === "shore1" && (n.kind === "simon" || n.kind === "andrew" || n.kind === "james" || n.kind === "john") && Math.floor(now / 600 + n.x) % 2;
          person(nx, n.y, { robe: n.robe, hair: n.hair, beard: n.beard, belt: n.belt, arms: work ? "up" : null });
        }
      } });
    }
    for (const f of followers) items.push({ y: f.y, d: () => person(f.x - cx, f.y, { ...f, walk: f.walking }) });
    items.push({ y: player.y + 0.5, d: () => jesus(player.x - cx, player.y, { walk: player.walking }) });
    items.sort((a, b) => a.y - b.y).forEach((i) => i.d());
    if (phase === "shore2" || phase === "shore2-end") {
      // the boats in shore2 are beached with fish; Zebedee's boat sits in the water, people drawn above
    }
  }
  function drawTeach() {
    camX = 120; const cx = 120;
    drawShoreBackdropOnly(cx);
    // Simon's boat a little off shore, Jesus seated teaching
    const bob = Math.round(Math.sin(now / 900));
    boat(196 - cx, 104 + bob, { sail: true });
    person(200 - cx, 100 + bob, { robe: "#8a5a3a", hair: "#2a2018", beard: "#2a2018" });
    const pulse = 0.06 + Math.sin(now / 500) * 0.05;
    jesus(222 - cx, 100 + bob, { pulse, arms: Math.floor(now / 1200) % 2 ? "up" : null });
    // crowd seated on the shore listening
    const robes = ["#8a5a3a", "#4f7a8e", "#a07a4a", "#7a5a8a", "#b46a5a", "#5e7a4e", "#c9b48a", "#6c8aa6"];
    for (let i = 0; i < 16; i++) {
      const x = 6 + (i % 8) * 28 + (i >= 8 ? 12 : 0), y = i >= 8 ? 132 : 124;
      sitter(x, y + Math.round(Math.sin(now / 700 + i) * 0.4), robes[i % 8], ["#3a2618", "#5a3a22", "#2a2018", "#6b4a2a"][i % 4]);
    }
  }
  function drawShoreBackdropOnly(cx) {
    sky(172 - cx * 0.08); birds(cx * 0.3);
    const hx = -cx * 0.3;
    for (let k = -1; k < 3; k++) { const o = hx + k * 200; r(o, 64, 46, 10, "#7a5a7e"); r(o + 8, 60, 28, 4, "#7a5a7e"); r(o + 120, 62, 70, 12, "#7a5a7e"); }
    for (const [y, h, c] of [[74, 8, "#4a78b5"], [82, 10, "#3f6aa6"], [92, 10, "#365d98"], [102, 10, "#2f528a"]]) r(0, y, W, h, c);
    for (let i = 0; i < 10; i++) r(((i * 53 + Math.sin(now / 1200 + i) * 2) % 260), 80 + (i * 7) % 26, 9, 1, "#9cc3ea", 0.7);
    r(0, 112, W, 2, "#8f7048"); r(0, 114, W, 21, "#c9a46a");
  }
  function drawUnderwater(sunX) {
    for (const [y, h, c] of [[0, 14, "#4a4480"], [14, 12, "#6e5a94"], [26, 10, "#a06e96"], [36, 8, "#da8e88"], [44, 8, "#f2aa7e"], [52, 8, "#fbd090"]]) r(0, y, W, h, c);
    circ(sunX, 52, 18, "#ffe2a6", 0.18); circ(sunX, 52, 7, "#fff3cc");
    r(0, 50, 60, 8, "#7a5a7e"); r(10, 47, 30, 3, "#7a5a7e"); r(190, 49, 50, 9, "#7a5a7e");
    for (const [y, h, c] of [[SURF, 10, "#3f78b0"], [SURF + 10, 14, "#33689e"], [SURF + 24, 16, "#2a5888"], [SURF + 40, 18, "#214a75"], [SURF + 58, 20, "#1a3c62"]]) r(0, y, W, h, c);
    // light shafts
    for (let i = 0; i < 5; i++) {
      const x = ((i * 57 + now / 90) % 280) - 20;
      p.globalAlpha = 0.06; p.fillStyle = "#cfe8ff";
      p.beginPath(); p.moveTo(x, SURF); p.lineTo(x + 8, SURF); p.lineTo(x + 30, H); p.lineTo(x + 16, H); p.fill(); p.globalAlpha = 1;
    }
    // surface ripples
    for (let x = 0; x < W; x += 12) r(x + Math.round(Math.sin(now / 400 + x) * 2), SURF - 1, 7, 1, "#a8d0f0", 0.8);
    // sea floor
    r(0, 130, W, 5, "#5a5040"); for (let x = 4; x < W; x += 22) { r(x, 126, 1, 4, "#3f7a4a"); r(x + 2, 124, 1, 6, "#4f8a52"); }
  }
  function drawDeep() {
    const d = deep;
    drawUnderwater(176);
    const bob = Math.round(Math.sin(now / 900)), bx = d.bx;
    // net
    if (d.net > 0) {
      const nx = bx + 8, nw = 32, ny = SURF + 2, nh = d.net;
      for (let i = 0; i <= 8; i++) r(nx + i * 4, ny, 1, nh, "#efe2c2", 0.55);
      for (let j = 0; j <= nh; j += 4) r(nx, ny + j, nw + 1, 1, "#efe2c2", 0.55);
      if (d.ripped) { r(nx + 12, ny + nh - 10, 7, 9, "#1a3c62", 0.85); r(nx + 26, ny + nh - 18, 5, 6, "#214a75", 0.85); }
      r(nx, ny + nh - 1, nw + 1, 2, "#8a7a5a");
      r(nx - 1, ny - 4, 1, 6, "#efe2c2"); r(nx + nw + 1, ny - 4, 1, 6, "#efe2c2");
    }
    d.fish.forEach((f) => fishSprite(f.x, f.y, f.dir, f.c));
    // boats
    const sinkMain = d.sink;
    boat(bx, SURF + bob, { sail: true, sink: sinkMain, fish: Math.floor(d.caught) });
    person(bx + 6, SURF - 3 + bob + sinkMain, { robe: "#8a5a3a", hair: "#2a2018", beard: "#2a2018", arms: d.step === "haul" && Math.floor(now / 200) % 2 ? "up" : null });
    person(bx + 36, SURF - 3 + bob + sinkMain, { robe: "#5e7a4e", hair: "#4a2e1a", beard: "#4a2e1a", arms: (d.step === "signal" || (d.step === "partners" && now - d.wave < 2500)) && Math.floor(now / 250) % 2 ? "up" : null });
    jesus(bx + 18, SURF - 3 + bob + sinkMain, { glow: true });
    if (d.partner < 250) {
      const px = d.partner, pb = Math.round(Math.sin(now / 800 + 1));
      boat(px, SURF + pb, { sail: true, sink: d.sink, fish: Math.floor(d.caught * 0.8) });
      person(px + 8, SURF - 3 + pb + d.sink, { robe: "#4f6f9e", hair: "#3a2618", beard: "#3a2618", arms: d.step === "partners" && Math.floor(now / 300) % 2 ? "up" : null });
      person(px + 30, SURF - 3 + pb + d.sink, { robe: "#a85a4a", hair: "#5a3a22" });
      if (d.step === "partners") for (let i = 0; i < 3; i++) r(px + 50 + i * 5 + (now / 60) % 5, SURF + 1 + pb, 3, 1, "#dfeefa", 0.8);
    }
  }
  function drawWords() {
    const w = words;
    drawUnderwater(176);
    const bob = Math.round(Math.sin(now / 900)), bx = Math.round(w.bx);
    w.fish.forEach((f) => fishSprite(f.x, f.y, f.dir, "#f0dca0"));
    if (w.drop) {
      const nx = w.drop.x - 6;
      for (let i = 0; i <= 3; i++) r(nx + i * 4, SURF + 2, 1, w.drop.d, "#efe2c2", 0.6);
      for (let j = 0; j <= w.drop.d; j += 4) r(nx, SURF + 2 + j, 13, 1, "#efe2c2", 0.6);
    }
    boat(bx, SURF + bob, { sail: true });
    person(bx + 6, SURF - 3 + bob, { robe: "#8a5a3a", hair: "#2a2018", beard: "#2a2018" });
    person(bx + 34, SURF - 3 + bob, { robe: "#5e7a4e", hair: "#4a2e1a", beard: "#4a2e1a" });
    jesus(bx + 18, SURF - 3 + bob, {});
    // aim marker straight down from the boat
    if (!w.drop) for (let y = SURF + 4; y < 126; y += 6) r(bx + 24, y, 1, 2, "#fff3cc", 0.35);
  }
  function drawLabels() {
    // word labels are drawn at full resolution on top of the pixel art
    if (phase !== "words") return;
    vctx.font = "700 14px Nunito, sans-serif"; vctx.textAlign = "center"; vctx.textBaseline = "middle";
    for (const f of words.fish) {
      const x = (f.x + 2) * 4, y = (f.y - 4) * 4, tw = vctx.measureText(f.word).width + 14;
      vctx.fillStyle = "rgba(30,23,32,0.88)"; vctx.strokeStyle = "#c9a24a"; vctx.lineWidth = 2;
      roundRect(x - tw / 2, y - 12, tw, 24, 6); vctx.fill(); vctx.stroke();
      vctx.fillStyle = "#f3e6c8"; vctx.fillText(f.word, x, y + 1);
    }
  }
  function roundRect(x, y, w, h, rr) {
    vctx.beginPath(); vctx.moveTo(x + rr, y); vctx.arcTo(x + w, y, x + w, y + h, rr); vctx.arcTo(x + w, y + h, x, y + h, rr);
    vctx.arcTo(x, y + h, x, y, rr); vctx.arcTo(x, y, x + w, y, rr); vctx.closePath();
  }

  // ---------- loop
  function frame(ts) {
    if (!running) return;
    if (!t0) t0 = ts;
    now = ts - t0;
    const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
    if (!paused) {
      if (dlg && actionQueued) { advanceDialogue(); actionQueued = false; }
      if (phase === "shore1" || phase === "shore2" || phase === "shore2-end") updateShore(dt);
      else if (phase === "deep") updateDeep(dt);
      else if (phase === "words") updateWords(dt);
      if (phase !== "shore1" && phase !== "shore2" && phase !== "shore2-end") setPrompt("");
      updateDialogue();
    }
    actionQueued = false;
    p.clearRect(0, 0, W, H);
    if (phase === "teach") drawTeach();
    else if (phase === "deep") drawDeep();
    else if (phase === "words" || phase === "done") drawWords();
    else drawShore();
    vctx.imageSmoothingEnabled = false;
    vctx.drawImage(pix, 0, 0, 960, 540);
    drawLabels();
    requestAnimationFrame(frame);
  }

  // ---------- input
  let paused = false;
  const MAP = { ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right", ArrowUp: "up", w: "up", W: "up", ArrowDown: "down", s: "down", S: "down" };
  function onKey(e) {
    if (!running) return;
    if (!hud.end.hidden) return;
    if (e.key === "Escape") { if (e.type === "keydown") { e.preventDefault(); togglePause(); } return; }
    if (paused) return;
    if (MAP[e.key]) { keys[MAP[e.key]] = e.type === "keydown"; e.preventDefault(); }
    if (e.type === "keydown" && !e.repeat && (e.key === " " || e.key === "Enter" || e.key === "e" || e.key === "E" || e.key === "z" || e.key === "Z")) {
      e.preventDefault(); actionQueued = true;
    }
  }
  function onPointer(e) {
    if (!running || paused || !hud.end.hidden) return;
    const rect = view.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / rect.width) * W, wy = ((e.clientY - rect.top) / rect.height) * H;
    if (dlg) { actionQueued = true; return; }
    if (phase.startsWith("shore")) {
      const n = nearestTalkable();
      const clickedNpc = npcs.find((m) => Math.abs(m.x + 4 - (wx + camX)) < 8 && wy > m.y - 18 && wy < m.y + 2);
      if (clickedNpc && n === clickedNpc) { actionQueued = true; return; }
      player.target = wx + camX - 6;
    } else if (phase === "words") {
      if (!words.drop && Math.abs(wx - (words.bx + 24)) < 10) actionQueued = true; else words.target = wx;
    } else actionQueued = true;
  }
  function togglePause() {
    paused = !paused; hud.pause.hidden = !paused;
    Object.keys(keys).forEach((k) => (keys[k] = false));
    if (paused) hud.pause.querySelector("button").focus();
  }

  // ---------- public
  function start(exitCb) {
    onExit = exitCb;
    view = $("#level-view"); vctx = view.getContext("2d");
    pix = document.createElement("canvas"); pix.width = W; pix.height = H; p = pix.getContext("2d");
    hud = {
      locA: $("#lv-loc-a"), locB: $("#lv-loc-b"), goalBox: $("#lv-goal"), goal: $("#lv-goal-text"),
      dlg: $("#lv-dialog"), dlgName: $("#lv-name"), dlgRef: $("#lv-ref"), dlgText: $("#lv-text"), dlgMore: $("#lv-more"),
      prompt: $("#lv-prompt"), fade: $("#lv-fade"), banner: $("#lv-banner"), bannerA: $("#lv-banner-a"), bannerB: $("#lv-banner-b"),
      meter: $("#lv-meter"), meterFill: $("#lv-meter-fill"), meterLabel: $("#lv-meter-label"),
      words: $("#lv-words"), flash: $("#lv-flash"), end: $("#lv-end"), endVerse: $("#lv-end-verse"), endRef: $("#lv-end-ref"),
      pause: $("#lv-pause"),
    };
    if (!start.bound) {
      document.addEventListener("keydown", onKey); document.addEventListener("keyup", onKey);
      view.addEventListener("pointerdown", onPointer);
      $("#lv-dialog").addEventListener("pointerdown", () => { if (running && dlg) actionQueued = true; });
      $("#lv-resume").addEventListener("click", () => { if (running) togglePause(); });
      $("#lv-quit").addEventListener("click", () => { if (running) { togglePause(); stop("title"); } });
      $("#lv-end-title").addEventListener("click", () => { if (running) stop("title"); });
      $("#lv-end-next").addEventListener("click", () => { if (running) stop("next"); });
      $("#lv-end-again").addEventListener("click", () => { if (running) { hud.end.hidden = true; startShore1(); } });
      start.bound = true;
    }
    [hud.dlg, hud.prompt, hud.meter, hud.words, hud.flash, hud.end, hud.pause, hud.banner].forEach((el) => (el.hidden = true));
    dlg = null; paused = false; running = true; t0 = 0; last = 0;
    startShore1();
    requestAnimationFrame(frame);
  }
  function stop(reason = "title") {
    running = false; dlg = null;
    Object.keys(keys).forEach((k) => (keys[k] = false));
    if (onExit) onExit(reason);
  }
  return { start, stop, isRunning: () => running };
})();
