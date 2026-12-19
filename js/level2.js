// Level 2: "Authority in Capernaum" (Mark 1:21-34, Luke 4:31-41).
//
// On the Sabbath Jesus walks with his four new disciples through Capernaum to
// the synagogue and teaches with authority. A man with an unclean spirit cries
// out, and Jesus commands the spirit to leave. At the house of Simon and Andrew
// he lifts Simon's mother-in-law from her fever. At sunset the whole town
// gathers at the door, and the player heals the sick who are brought. The level
// ends at night: light the lamps along the street in the order of Mark 1:22.
//
// Same 240x135 pixel canvas and HUD as Level 1.
const Level2 = (() => {
  const W = 240, H = 135, WORLD = 480;
  const PETER_HOUSE = 128, SYNAGOGUE = 380;
  let view, vctx, pix, p, hud, running = false, onExit = null;
  let t0 = 0, now = 0, last = 0, phase = "", camX = 0, paused = false;
  const keys = {};
  let actionQueued = false;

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
  function verse(ref) { try { return Bible.verse(ref) || ""; } catch (e) { return ""; } }
  function abbr() { try { return Bible.current().abbr; } catch (e) { return "KJV"; } }

  // ---------- sprites (same look as Level 1)
  function person(x, y, o) {
    const ty = y - 14, hair = o.hair || "#3a2618", skin = o.skin || "#e2b48a", robe = o.robe;
    if (o.lying) { // lying on a mat, head to the left
      r(x - 2, y - 4, 22, 4, o.mat || "#b89a6a");
      r(x, y - 7, 4, 4, hair); r(x + 1, y - 6, 3, 3, skin); r(x + 4, y - 7, 14, 4, robe); r(x + 4, y - 7, 14, 1, "#fff", 0.15);
      return;
    }
    r(x + 2, ty, 4, 1, hair); r(x + 1, ty + 1, 6, 2, hair); r(x + 2, ty + 2, 4, 3, skin);
    r(x + 1, ty + 3, 1, 2, hair); r(x + 6, ty + 3, 1, 2, hair);
    if (o.beard) { r(x + 2, ty + 4, 4, 1, o.beard); r(x + 3, ty + 5, 2, 1, o.beard); }
    if (o.headcloth) { r(x + 1, ty, 6, 2, o.headcloth); r(x + 1, ty + 2, 1, 3, o.headcloth); r(x + 6, ty + 2, 1, 3, o.headcloth); }
    if (o.shawl) { r(x + 1, ty + 5, 6, 2, o.shawl); }
    r(x + 1, ty + 5 + (o.shawl ? 2 : 0), 6, 7 - (o.shawl ? 2 : 0), robe); r(x, ty + 6, 1, 4, robe); r(x + 7, ty + 6, 1, 4, robe);
    r(x + 5, ty + 5, 2, 7, "#000", 0.12);
    if (o.belt) r(x + 1, ty + 8, 6, 1, o.belt);
    if (o.bandage) r(x + 1, ty + 1, 6, 1, "#f2efe6");
    if (o.closedEyes) r(x + 3, ty + 3, 3, 1, "#7a5a3a");
    if (o.crutch) { r(x + 8, ty + 3, 1, 11, "#7a5a3a"); r(x + 7, ty + 3, 3, 1, "#7a5a3a"); }
    if (o.staff) r(x - 1, ty + 1, 1, 13, "#6b4a2a");
    if (o.arms === "up") { r(x - 1, ty + 2, 1, 4, robe); r(x + 8, ty + 2, 1, 4, robe); r(x - 1, ty + 1, 1, 1, skin); r(x + 8, ty + 1, 1, 1, skin); }
    if (o.basket) { r(x + 6, ty + 6, 5, 3, "#a87a3a"); r(x + 7, ty + 5, 3, 1, "#e8c070"); }
    const lf = o.walk ? Math.floor(now / 140) % 2 : 0;
    r(x + 2, ty + 12, 1, lf ? 1 : 2, "#5a3a22"); r(x + 5, ty + 12, 1, lf ? 2 : 1, "#5a3a22");
  }
  function sitter(x, y, robe, hair) {
    r(x + 2, y - 9, 4, 1, hair); r(x + 1, y - 8, 6, 2, hair); r(x + 2, y - 7, 4, 3, "#e2b48a");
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
    if (o.arms === "out") { r(x + 12, top + 8, 4, 1, "#f4f0e6"); r(x + 16, top + 8, 1, 1, "#e8b88a"); }
    const lf = o.walk ? Math.floor(now / 130) % 2 : 0;
    r(x + 3, top + 16, 2, lf ? 1 : 2, "#6b4a2a"); r(x + 7, top + 16, 2, lf ? 2 : 1, "#6b4a2a");
  }
  function sparkle(x, y, t) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 3, d = 4 + t * 14;
      r(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, 1, 1, "#fff3cc", Math.max(0, 1 - t));
    }
    circ(x, y, Math.round(3 + t * 8), "#ffe7a8", Math.max(0, 0.3 - t * 0.3));
  }
  function palm(x, y) {
    const sway = Math.sin(now / 900 + x) * 0.8;
    for (let i = 0; i < 26; i++) r(x + Math.round(Math.sin(i / 9) * 2), y - i, 2, 1, i % 3 ? "#7a5a3a" : "#5e432a");
    const tx = x + 2 + Math.round(Math.sin(26 / 9) * 2), ty = y - 26;
    for (const [dx, dy, len] of [[-1, 0, 10], [1, 0, 10], [-1, -0.4, 8], [1, -0.4, 8], [-0.6, 0.5, 7], [0.6, 0.5, 7]]) {
      for (let k = 0; k < len; k++) r(tx + dx * k + sway * (k / len), ty + dy * k + (k * k) / 14, 2, 1, k % 2 ? "#5f8a3a" : "#4d7330");
    }
  }

  // ---------- scenery
  const SKIES = {
    morning: [[0, 18, "#5d7dbb"], [18, 16, "#7d9ac8"], [34, 12, "#a6bad6"], [46, 10, "#d6d0c4"], [56, 8, "#f0dcb0"], [64, 6, "#f8e4b8"]],
    sunset: [[0, 18, "#3d3468"], [18, 14, "#6a4a80"], [32, 12, "#a85a7a"], [44, 10, "#e0786a"], [54, 8, "#f49a5c"], [62, 8, "#fbc070"]],
    night: [[0, 20, "#141632"], [20, 18, "#1c1f44"], [38, 14, "#262a56"], [52, 18, "#30335f"]],
  };
  function skyAndLake(kind, sunY) {
    for (const [y, h, c] of SKIES[kind]) r(0, y, W, h, c);
    if (kind === "night") {
      for (let i = 0; i < 40; i++) { const x = (i * 61) % W, y = (i * 37) % 60; r(x, y, 1, 1, "#fff6d8", 0.4 + 0.5 * Math.abs(Math.sin(now / 900 + i))); }
      circ(196, 18, 6, "#f4ecd0"); circ(198, 17, 5, SKIES.night[0][2]);
    } else if (kind === "sunset") {
      circ(60, sunY, 16, "#ffd9a0", 0.2); circ(60, sunY, 8, "#fff0c8");
    } else {
      circ(200, 22, 14, "#fff6dc", 0.25); circ(200, 22, 7, "#fffbe8");
      for (const [x, y, w] of [[30, 14, 30], [120, 24, 40], [170, 10, 24]]) { const cx = (x + now / 400) % 280 - 30; r(cx, y, w, 3, "#ffffff", 0.6); r(cx + 4, y - 2, w - 10, 2, "#ffffff", 0.5); }
    }
    const hill = kind === "night" ? "#2a2c4e" : kind === "sunset" ? "#6e5070" : "#8a8aa4";
    const hx = -camX * 0.25;
    for (let k = -1; k < 3; k++) { const o = hx + k * 180; r(o, 62, 60, 8, hill); r(o + 12, 58, 30, 4, hill); r(o + 100, 60, 60, 10, hill); }
    const lake = kind === "night" ? "#1e2a52" : kind === "sunset" ? "#5a6aa0" : "#5a8cc0";
    r(0, 68, W, 6, lake);
    for (let i = 0; i < 8; i++) r(((i * 41 - camX * 0.3) % 260 + 260) % 260 - 10, 69 + (i % 3) * 2, 6, 1, kind === "night" ? "#8890c0" : "#d8ecfa", 0.6);
  }
  function house(x, y, w, h, o = {}) {
    // basalt stone house with a flat roof
    const dark = o.night ? "#2a2a34" : "#4a4a54", light = o.night ? "#34343f" : "#5e5e6a";
    r(x, y - h, w, h, dark);
    for (let yy = y - h + 2; yy < y - 2; yy += 4) for (let xx = x + ((yy / 4) % 2 ? 1 : 4); xx < x + w - 3; xx += 7) r(xx, yy, 4, 2, light);
    r(x - 1, y - h - 2, w + 2, 2, o.night ? "#4a3a2a" : "#7a5a3a"); r(x - 1, y - h - 3, w + 2, 1, o.night ? "#5a4a3a" : "#9a7a52");
    for (let k = x + 2; k < x + w; k += 6) r(k, y - h - 1, 2, 1, "#3a2a1a");
    const dx = x + Math.floor(w / 2) - 4;
    r(dx, y - 12, 8, 12, o.open ? "#1a1418" : "#6b4a2a"); r(dx - 1, y - 13, 10, 1, "#8a6a4a");
    if (o.open && o.night) r(dx, y - 12, 8, 12, "#f0b860", 0.5);
    if (o.window) { r(x + 4, y - h + 6, 4, 4, o.night ? "#e0a050" : "#1a1418"); if (o.night) circ(x + 6, y - h + 8, 6, "#ffcf80", 0.12); }
    if (o.awning) { r(x + 2, y - 16, w - 4, 2, o.awning); for (let k = x + 2; k < x + w - 2; k += 4) r(k, y - 14, 2, 1, o.awning); }
  }
  function synagogue(x, y, night) {
    const stone = night ? "#8a8270" : "#e8dcc0", shade = night ? "#6a6456" : "#cfc0a0";
    r(x, y - 40, 70, 40, stone); r(x - 3, y - 44, 76, 4, shade); r(x + 5, y - 48, 60, 4, stone);
    r(x + 22, y - 53, 26, 5, stone); r(x + 31, y - 57, 8, 4, "#d8b860");
    for (let i = 0; i < 5; i++) { r(x + 4 + i * 15, y - 38, 4, 34, shade); r(x + 3 + i * 15, y - 39, 6, 2, stone); }
    r(x + 28, y - 22, 14, 22, night ? "#1a1418" : "#5a3a22"); r(x + 26, y - 24, 18, 2, shade);
    r(x - 4, y - 3, 78, 3, shade); r(x - 6, y, 82, 2, stone);
  }
  function street(kind) {
    const base = kind === "night" ? "#5a4a3c" : kind === "sunset" ? "#a87e5a" : "#b89a72";
    const stone = kind === "night" ? "#4a3c30" : kind === "sunset" ? "#987050" : "#a68a64";
    r(0, 104, W, 31, base);
    for (let k = 0; k < 40; k++) r(((k * 29 - camX) % 520 + 520) % 520 - 20, 108 + (k * 7) % 24, 8 + (k % 3) * 3, 2, stone);
  }

  // ---------- dialogue & HUD (shared elements with Level 1)
  let dlg = null;
  function say(lines, onEnd) { dlg = { lines, i: 0, onEnd }; hud.dlg.hidden = false; showLine(); }
  function showLine() {
    const l = dlg.lines[dlg.i];
    dlg.full = (l.ref && !l.text ? verse(l.ref) : l.text) || "";
    dlg.shown = 0; dlg.started = now;
    hud.dlgName.textContent = l.who || ""; hud.dlgName.hidden = !l.who;
    hud.dlgRef.textContent = l.ref && Settings.get("verseRefs") !== "off" ? `${l.ref} (${abbr()})` : "";
    hud.dlgText.textContent = ""; hud.dlg.classList.toggle("narration", !l.who);
  }
  const cps = () => ({ slow: 28, normal: 55, fast: 120 }[Settings.get("textSpeed")] || 55);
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
    if (dlg.i >= dlg.lines.length) { const cb = dlg.onEnd; dlg = null; hud.dlg.hidden = true; if (cb) cb(); }
    else showLine();
  }
  const setLocation = (a, b) => { hud.locA.textContent = a; hud.locB.textContent = b; };
  const setGoal = (t) => { hud.goal.textContent = t; hud.goalBox.hidden = !t; };
  function setPrompt(text, wx, wy) {
    if (!text) { hud.prompt.hidden = true; return; }
    hud.prompt.hidden = false; hud.prompt.textContent = text;
    hud.prompt.style.left = clamp((wx - camX) * 4, 90, 870) + "px"; hud.prompt.style.top = clamp(wy * 4, 40, 380) + "px";
  }
  function fade(cb) {
    hud.fade.classList.add("on");
    setTimeout(() => { cb(); setTimeout(() => hud.fade.classList.remove("on"), 60); }, 650);
  }
  function banner(a, b) {
    hud.bannerA.textContent = a; hud.bannerB.textContent = b;
    hud.banner.hidden = false; hud.banner.classList.remove("show"); void hud.banner.offsetWidth; hud.banner.classList.add("show");
    setTimeout(() => (hud.banner.hidden = true), 3600);
  }
  let flashTimer;
  function flashMsg(m) { hud.flash.textContent = m; hud.flash.hidden = false; clearTimeout(flashTimer); flashTimer = setTimeout(() => (hud.flash.hidden = true), 2200); }

  // ---------- people
  const DISCIPLES = [
    { name: "Simon", robe: "#8a5a3a", hair: "#2a2018", beard: "#2a2018", belt: "#5a3a22" },
    { name: "Andrew", robe: "#5e7a4e", hair: "#4a2e1a", beard: "#4a2e1a" },
    { name: "James", robe: "#4f6f9e", hair: "#3a2618", beard: "#3a2618" },
    { name: "John", robe: "#a85a4a", hair: "#5a3a22" },
  ];
  const TOWN_LINES_1 = [
    "Shabbat shalom! Are you going up to the synagogue?",
    "Our houses are built from the black basalt stone of these hills.",
    "The fish from this lake are salted and sold as far as Jerusalem.",
    "A Roman centurion lives here. They say he loves our nation.",
    "Is that the teacher from Nazareth? I heard he called Zebedee's sons away from their nets!",
  ];
  const TOWN_LINES_2 = [
    "What is this? A new teaching, with authority!",
    "Even the unclean spirits obey him. I saw it with my own eyes.",
    "By tonight all of Galilee will be talking about him.",
    "The scribes only quote other teachers. He speaks as if the words are his own.",
    "Simon's mother-in-law has been sick with a fever for days.",
  ];
  let npcs = [], followers = [], player, trail = [];
  function townsfolk(lines) {
    const robes = ["#a07a4a", "#7a5a8a", "#b46a5a", "#c9b48a", "#6c8aa6"];
    return lines.map((line, i) => ({ kind: "town", name: ["Neighbour", "Stonemason", "Fish seller", "Old man", "Woman at the well"][i],
      x: [70, 190, 250, 312, 440][i], y: 116 + (i % 3) * 5, robe: robes[i], hair: ["#3a2618", "#5a3a22", "#2a2018", "#c8c0b0", "#4a2e1a"][i],
      beard: i === 3 ? "#d8d0c0" : i === 1 ? "#3a2618" : null, headcloth: i === 4 ? "#d8c8a8" : null, shawl: i === 4 ? "#8a6a9a" : null, line, seed: i }));
  }
  function setupStreet(px, lines) {
    player = { x: px, y: 122, walking: false, target: null };
    trail = []; npcs = townsfolk(lines);
    followers = DISCIPLES.map((d, i) => ({ ...d, x: px - 12 - i * 9, y: 120 + (i % 2) * 4, walking: false }));
  }
  function nearestTalkable() {
    let best = null, bd = 18;
    for (const n of npcs) {
      if (n.healed) continue;
      const d = Math.abs(n.x + 4 - (player.x + 6)) + Math.abs(n.y - player.y) * 0.5;
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  function walk(dt, minY = 114, maxY = 132, minX = 4, maxX = WORLD - 16) {
    let dx = 0, dy = 0;
    if (!dlg) {
      if (keys.left) dx -= 1; if (keys.right) dx += 1; if (keys.up) dy -= 1; if (keys.down) dy += 1;
      if (dx || dy) player.target = null;
      else if (player.target != null) { const diff = player.target - player.x; if (Math.abs(diff) > 1.5) dx = Math.sign(diff); else player.target = null; }
    }
    const ox = player.x, oy = player.y;
    player.x = clamp(player.x + dx * 38 * dt, minX, maxX);
    player.y = clamp(player.y + dy * 23 * dt, minY, maxY);
    player.walking = player.x !== ox || player.y !== oy;
    if (player.walking) {
      trail.unshift({ x: player.x, y: player.y }); if (trail.length > 120) trail.pop();
      if (Math.floor(now / 260) !== Math.floor((now - dt * 1000) / 260)) Sound.sfx("step");
    }
    followers.forEach((f, i) => {
      const tp = trail[Math.min(trail.length - 1, 12 + i * 10)];
      if (tp) { f.walking = Math.abs(f.x - (tp.x - 8)) > 0.4; f.x += (tp.x - 8 - f.x) * Math.min(1, dt * 6); f.y += (tp.y + (i % 2) * 3 - 1 - f.y) * Math.min(1, dt * 6); }
    });
  }

  // ---------- phases
  // street1 -> synagogue -> street2 -> house -> sunset (healing) -> lamps (verse) -> done
  let syn = null, home = null, dusk = null, lamps = null;

  function startStreet1() {
    phase = "street1"; setupStreet(24, TOWN_LINES_1);
    setLocation("CAPERNAUM", "The Sabbath");
    setGoal("Walk to the synagogue with your disciples");
    banner("Level 2: Authority in Capernaum", "Mark 1 · Luke 4");
    setTimeout(() => { if (phase === "street1" && !dlg) say([{ ref: "Mark 1:21" }]); }, 1800);
  }
  function startSynagogue() {
    Sound.sfx("door");
    fade(() => {
      phase = "synagogue"; setGoal(""); camX = 0;
      setLocation("CAPERNAUM", "The synagogue");
      syn = { step: "teach", shake: 0, freed: 0 };
      say([
        { who: "Jesus", text: "The time is fulfilled, and the kingdom of God is at hand. Repent, and believe the gospel." },
        { ref: "Mark 1:22" },
        { ref: "Mark 1:23" },
        { who: "The spirit", ref: "Mark 1:24" },
      ], () => { syn.step = "rebuke"; setGoal("Command the unclean spirit to leave the man"); });
    });
  }
  function rebuke() {
    syn.step = "leaving"; syn.at = now; setGoal(""); Sound.sfx("rumble");
    say([{ who: "Jesus", ref: "Mark 1:25" }, { ref: "Mark 1:26" }], () => {
      syn.step = "freed"; Sound.sfx("heal");
      say([
        { who: "Freed man", text: "I am free... It's quiet. Blessed be God, it's finally quiet." },
        { ref: "Mark 1:27" },
        { ref: "Mark 1:28" },
      ], () => fade(startStreet2));
    });
  }
  function startStreet2() {
    phase = "street2"; setupStreet(SYNAGOGUE + 20, TOWN_LINES_2);
    camX = clamp(player.x - 110, 0, WORLD - W);
    setLocation("CAPERNAUM", "After the synagogue");
    say([{ ref: "Mark 1:29" }], () => setGoal("Go to the house of Simon and Andrew"));
  }
  function startHouse() {
    Sound.sfx("door");
    fade(() => {
      phase = "house"; camX = 0; setLocation("CAPERNAUM", "House of Simon and Andrew");
      player = { x: 28, y: 108, walking: false, target: null }; trail = [];
      followers = DISCIPLES.map((d, i) => ({ ...d, x: 8 + i * 4, y: 102 + (i % 2) * 6 }));
      home = { step: "sick", rise: 0 };
      say([
        { ref: "Mark 1:30" },
        { who: "Simon", text: "Master, it's my wife's mother. The fever has not broken for days." },
      ], () => setGoal("Go to her and take her by the hand"));
    });
  }
  function healMother() {
    home.step = "rising"; home.at = now; setGoal(""); Sound.sfx("heal");
    say([{ ref: "Mark 1:31" }], () => {
      home.step = "serving";
      say([{ who: "Simon's mother-in-law", text: "Sit, all of you! There's bread, and fish from this morning. You must be hungry." }], () => {
        setGoal("");
        setTimeout(() => fade(startSunset), 400);
      });
    });
  }
  const SICK = [
    { name: "Lame man", robe: "#8a7a5a", hair: "#3a2618", crutch: true, line: "I haven't walked without this crutch in years!" },
    { name: "Blind woman", robe: "#7a5a8a", hair: "#4a2e1a", shawl: "#b89ab0", staff: true, closedEyes: true, line: "Light! I can see the lamps, and your face!" },
    { name: "Fevered boy", robe: "#c9b48a", hair: "#5a3a22", bandage: true, line: "My head doesn't hurt anymore! Mother, look!" },
    { name: "Old fisherman", robe: "#6c8aa6", hair: "#c8c0b0", beard: "#d8d0c0", crutch: true, line: "My back is straight again, like when I was young." },
    { name: "Troubled man", robe: "#5e5a6e", hair: "#2a2018", beard: "#2a2018", dark: true, line: "The voices are gone. Thank you, Lord." },
    { name: "Weaver", robe: "#b46a5a", hair: "#3a2618", headcloth: "#d8c8a8", bandage: true, line: "My hands! I can work again." },
    { name: "Farmer", robe: "#5e7a4e", hair: "#6b4a2a", beard: "#6b4a2a", staff: true, closedEyes: true, line: "Is that the lake? It's so blue!" },
    { name: "Grandmother", robe: "#8a6a9a", hair: "#c8c0b0", headcloth: "#e8dcc8", crutch: true, line: "Praise God! Praise God, the Holy One of Israel!" },
  ];
  function startSunset() {
    phase = "sunset"; camX = 0; setLocation("CAPERNAUM", "Evening, at the door");
    player = { x: PETER_HOUSE - 4, y: 122, walking: false, target: null }; trail = [];
    followers = DISCIPLES.map((d, i) => ({ ...d, x: PETER_HOUSE - 34 + i * 8, y: 112 + (i % 2) * 3 }));
    npcs = []; dusk = { arrived: 0, healed: 0, next: 0, t: now, sparks: [] };
    say([{ ref: "Mark 1:32" }, { ref: "Mark 1:33" }], () => setGoal(`Heal the sick who are brought to you (0 of ${SICK.length})`));
  }
  function heal(n) {
    n.healed = true; n.healedAt = now; n.crutch = false; n.staff = false; n.closedEyes = false; n.bandage = false; n.dark = false;
    dusk.healed++; dusk.sparks.push({ x: n.x + 4, y: n.y - 8, t: now });
    Sound.sfx("heal");
    setGoal(`Heal the sick who are brought to you (${dusk.healed} of ${SICK.length})`);
    flashMsg(`${n.name}: “${n.line}”`);
    if (dusk.healed >= SICK.length) {
      setTimeout(() => say([{ ref: "Mark 1:34" }], () => fade(startLamps)), 1400);
    }
  }
  function startLamps() {
    phase = "lamps"; setLocation("CAPERNAUM", "Night");
    setupStreet(PETER_HOUSE, []); npcs = [];
    camX = clamp(player.x - 110, 0, WORLD - W);
    const text = verse("Mark 1:22") || "And they were astonished at his doctrine: for he taught them as one that had authority, and not as the scribes.";
    const list = text.replace(/[“”"‘’,.;:!?]/g, "").split(/\s+/).filter(Boolean);
    const per = Math.ceil(list.length / 6), chunks = [];
    for (let i = 0; i < list.length; i += per) chunks.push(list.slice(i, i + per).join(" "));
    const spots = [40, 108, 176, 252, 320, 392, 452].slice(0, chunks.length);
    const order = chunks.map((c, i) => i).sort(() => Math.random() - 0.5);
    lamps = { text, chunks, got: 0, list: spots.map((x, i) => ({ x, chunk: chunks[order[i]], lit: false, flicker: 0 })) };
    hud.words.hidden = false; renderWords();
    say([{ who: "John", text: "The whole town is asleep. Light the lamps along the street, Master, so we remember today's words." }],
      () => setGoal("Light the lamps in the order of Mark 1:22"));
  }
  function renderWords() {
    hud.words.replaceChildren(...lamps.chunks.map((c, i) => {
      const s = document.createElement("span"); s.className = "w" + (i < lamps.got ? " got" : "");
      s.textContent = i < lamps.got ? c : "· · ·"; return s;
    }));
  }
  function nearestLamp() {
    let best = null, bd = 14;
    for (const l of lamps.list) { if (l.lit) continue; const d = Math.abs(l.x - (player.x + 6)); if (d < bd) { bd = d; best = l; } }
    return best;
  }
  function lightLamp(l) {
    if (l.chunk === lamps.chunks[lamps.got]) {
      l.lit = true; l.litAt = now; lamps.got++; Sound.sfx("lamp"); renderWords();
      if (lamps.got >= lamps.chunks.length) setTimeout(finishLevel, 900);
    } else {
      l.flicker = now; Sound.sfx("denied");
      flashMsg("Not that one yet. Look for: " + lamps.chunks[lamps.got]);
    }
  }
  function finishLevel() {
    phase = "done"; setGoal(""); hud.words.hidden = true; setPrompt(""); Sound.sfx("unlock");
    try {
      const save = JSON.parse(localStorage.getItem("wwj.save") || "{}");
      save.completed = Array.from(new Set([...(save.completed || []), 1, 2]));
      localStorage.setItem("wwj.save", JSON.stringify(save));
    } catch (e) { /* storage off */ }
    $("#lv-end-h").textContent = "Level 2 complete";
    $("#lv-end-sub").textContent = "Jesus taught with authority, freed a man from an unclean spirit and healed many in Capernaum.";
    $("#lv-end-note").textContent = "Verse unlocked. Level 3 is coming soon.";
    $("#lv-end-next").hidden = true;
    hud.endVerse.textContent = lamps.text; hud.endRef.textContent = `Mark 1:22 (${abbr()})`;
    hud.end.hidden = false; $("#lv-end-title").focus();
  }

  // ---------- update
  function updateStreet(dt) {
    walk(dt);
    camX = clamp(player.x - 110, 0, WORLD - W);
    let prompt = null, act = null;
    if (!dlg) {
      if (phase === "street1" && Math.abs(player.x + 6 - (SYNAGOGUE + 35)) < 14) { prompt = ["[A] Enter the synagogue", SYNAGOGUE + 35, 64]; act = startSynagogue; }
      else if (phase === "street2" && Math.abs(player.x + 6 - (PETER_HOUSE + 15)) < 12) { prompt = ["[A] Enter Simon's house", PETER_HOUSE + 15, 80]; act = startHouse; }
      else if (phase === "lamps") {
        const l = nearestLamp();
        if (l) { prompt = ["[A] Light this lamp", l.x, 74]; act = () => lightLamp(l); }
      } else {
        const n = nearestTalkable();
        if (n) { prompt = [`[A] Talk to ${n.name}`, n.x + 4, n.y - 26]; act = () => { Sound.sfx("select"); say([{ who: n.name, text: n.line }]); }; }
      }
    }
    if (prompt) setPrompt(...prompt); else setPrompt("");
    if (actionQueued && act) act();
  }
  function updateSynagogue() {
    setPrompt(syn.step === "rebuke" && !dlg ? "[A] Rebuke the spirit" : "", 150, 56);
    if (actionQueued && !dlg && syn.step === "rebuke") rebuke();
  }
  function updateHouse(dt) {
    walk(dt, 102, 112, 6, 200);
    const near = home.step === "sick" && Math.abs(player.x + 6 - 160) < 24;
    setPrompt(near && !dlg ? "[A] Take her by the hand" : "", 158, 80);
    if (actionQueued && near && !dlg) healMother();
    if (home.step === "rising" || home.step === "serving") home.rise = Math.min(1, home.rise + dt * 0.8);
  }
  function updateSunset(dt) {
    walk(dt, 114, 132, 60, 236);
    // the sick arrive one by one from the right, and wait in front of the house
    if (!dlg && dusk.arrived < SICK.length && now > dusk.next) {
      const s = SICK[dusk.arrived], slot = dusk.arrived;
      npcs.push({ ...s, kind: "sick", x: 260, y: 116 + (slot % 3) * 6, tx: 150 + (slot % 4) * 20 + (slot >= 4 ? 8 : 0), walking: true });
      dusk.arrived++; dusk.next = now + 2200;
    }
    npcs.forEach((n) => {
      if (n.healed) { // walk home, happy
        if (now - n.healedAt > 1600) { n.x += 22 * dt; n.walking = true; }
      } else if (n.x > n.tx) { n.x = Math.max(n.tx, n.x - 18 * dt); n.walking = n.x > n.tx; } else n.walking = false;
    });
    npcs = npcs.filter((n) => n.x < 270);
    const n = !dlg ? nearestTalkable() : null;
    if (n && !n.walking) setPrompt(`[A] Heal the ${n.name.toLowerCase()}`, n.x + 4, n.y - 26); else setPrompt("");
    if (actionQueued && n && !n.walking && !dlg) heal(n);
  }

  // ---------- draw
  function drawStreet(kind) {
    const cx = Math.round(camX), night = kind === "night";
    skyAndLake(kind, 50 + (phase === "sunset" ? Math.min(14, (now - dusk.t) / 4000) : 0));
    // far shore and fields behind the town
    r(0, 74, W, 30, night ? "#2e3040" : kind === "sunset" ? "#8a7058" : "#a8a07a");
    for (let k = 0; k < 12; k++) r(((k * 47 - cx * 0.6) % 560 + 560) % 560 - 40, 80 + (k % 4) * 5, 14, 3, night ? "#262838" : kind === "sunset" ? "#7a6450" : "#96906a");
    // back row of houses
    for (const [x, w, h] of [[0, 34, 30], [36, 40, 36], [150, 44, 32], [200, 36, 28], [260, 42, 34], [306, 40, 30], [460, 40, 32]]) house(x - cx, 104, w, h, { night, window: true });
    synagogue(SYNAGOGUE - cx, 104, night);
    house(PETER_HOUSE - cx, 104, 30, 30, { night, open: phase === "sunset" || phase === "lamps", window: true, awning: night ? "#5a3a4a" : "#a85a4a" });
    palm(96 - cx, 104); palm(236 - cx, 104); palm(452 - cx, 104);
    street(kind);
    if (phase === "sunset") { r(PETER_HOUSE - cx + 6, 104, 18, 2, "#f0b860", 0.4); }
    const items = [];
    if (phase === "lamps") for (const l of lamps.list) items.push({ y: 105, d: () => drawLamp(l, cx) });
    for (const n of npcs) items.push({ y: n.y, d: () => {
      if (n.kind === "sick" && n.dark && !n.healed) circ(n.x - cx + 4, n.y - 8, 6, "#201a30", 0.35);
      const bob = n.healed && now - n.healedAt < 1600 ? -Math.abs(Math.round(Math.sin((now - n.healedAt) / 120) * 3)) : 0;
      person(n.x - cx, n.y + bob, { ...n, walk: n.walking, arms: n.healed && now - n.healedAt < 1600 ? "up" : null });
    } });
    for (const f of followers) items.push({ y: f.y, d: () => person(f.x - cx, f.y, { ...f, walk: f.walking }) });
    items.push({ y: player.y + 0.5, d: () => jesus(player.x - cx, player.y, { walk: player.walking, arms: phase === "sunset" && dusk.sparks.length && now - dusk.sparks[dusk.sparks.length - 1].t < 600 ? "out" : null }) });
    items.sort((a, b) => a.y - b.y).forEach((i) => i.d());
    if (dusk && phase === "sunset") dusk.sparks.forEach((s) => { const t = (now - s.t) / 1000; if (t < 1.2) sparkle(s.x - cx, s.y, t); });
    if (night) { p.globalAlpha = 0.25; p.fillStyle = "#0a0c24"; p.fillRect(0, 0, W, H); p.globalAlpha = 1; }
    if (phase === "lamps") for (const l of lamps.list) if (l.lit) { circ(l.x - cx, 76, 16, "#ffcf80", 0.12); circ(l.x - cx, 76, 8, "#ffe0a0", 0.18); r(l.x - cx - 14, 104, 28, 6, "#ffcf80", 0.12); }
  }
  function drawLamp(l, cx) {
    const x = l.x - cx;
    r(x, 78, 1, 26, "#3a2a1a"); r(x - 4, 77, 9, 1, "#3a2a1a");
    r(x - 3, 74, 6, 3, "#c08a4a"); r(x - 2, 73, 4, 1, "#d8a060");
    const fl = l.flicker && now - l.flicker < 500;
    if (l.lit) { const f = Math.round(Math.sin(now / 90 + l.x) * 0.6); r(x - 1, 70 + f, 2, 3, "#ffd060"); r(x, 69 + f, 1, 1, "#fff0b0"); }
    else if (fl) r(x - 1, 71, 2, 2, "#ff9040", 0.6 + Math.sin(now / 30) * 0.4);
  }
  function drawSynagogue() {
    // interior: limestone walls, benches along the sides, the reading platform in the middle
    r(0, 0, W, H, "#d8ccb0");
    for (let y = 4; y < 96; y += 8) for (let x = (y / 8) % 2 ? 0 : 10; x < W; x += 20) r(x, y, 18, 7, "#e4d8be");
    for (const x of [20, 70, 170, 220]) { r(x - 4, 0, 10, 100, "#cbbd9c"); r(x - 6, 0, 14, 4, "#bfae8a"); r(x - 6, 96, 14, 4, "#bfae8a"); }
    for (const x of [44, 196]) { r(x - 6, 14, 12, 18, "#8ab0d0", 0.6); r(x - 6, 14, 12, 1, "#bfae8a"); r(x, 14, 1, 18, "#bfae8a"); }
    for (const x of [44, 196]) { p.globalAlpha = 0.08; p.fillStyle = "#fff6d8"; p.beginPath(); p.moveTo(x - 6, 32); p.lineTo(x + 6, 32); p.lineTo(x + 26, 96); p.lineTo(x + 6, 96); p.fill(); p.globalAlpha = 1; }
    r(0, 86, W, 49, "#a89470");
    for (let x = 0; x < W; x += 16) r(x, 88 + ((x / 16) % 3) * 6, 15, 1, "#968260");
    // benches and seated listeners
    r(0, 94, 80, 6, "#9a8460"); r(160, 94, 80, 6, "#9a8460");
    const robes = ["#8a5a3a", "#4f7a8e", "#a07a4a", "#7a5a8a", "#b46a5a", "#5e7a4e", "#c9b48a", "#6c8aa6"];
    for (let i = 0; i < 8; i++) sitter(4 + i * 9, 95, robes[i], ["#3a2618", "#c8c0b0", "#2a2018", "#6b4a2a"][i % 4]);
    for (let i = 0; i < 8; i++) sitter(164 + i * 9, 95, robes[(i + 3) % 8], ["#3a2618", "#5a3a22", "#c8c0b0", "#6b4a2a"][i % 4]);
    for (let i = 0; i < 4; i++) person(26 + i * 12, 104, { ...DISCIPLES[i] });
    // platform and scroll
    r(100, 90, 50, 6, "#8a7050"); r(104, 86, 42, 4, "#9a8060");
    r(116, 78, 18, 8, "#6b4a2a"); r(118, 76, 14, 2, "#efe2c2"); r(117, 75, 2, 3, "#8a6a4a"); r(131, 75, 2, 3, "#8a6a4a");
    const pulse = 0.05 + Math.sin(now / 500) * 0.04;
    jesus(134, 86, { pulse, arms: syn.step === "teach" && Math.floor(now / 1400) % 2 ? "up" : syn.step === "leaving" ? "out" : null });
    // the man, standing in the crowd
    const mx = 176, my = 102;
    if (syn.step === "leaving") {
      const t = (now - syn.at) / 1000, sh = t < 2.4 ? Math.round(Math.sin(now / 30) * 1.5) : 0;
      person(mx + sh, my, { robe: "#5e5a6e", hair: "#2a2018", beard: "#2a2018", arms: t < 2.4 ? "up" : null });
      // a dark wisp rises and fades
      for (let i = 0; i < 10; i++) {
        const k = Math.max(0, t - i * 0.08), y = my - 10 - k * 26, x = mx + 4 + Math.sin(k * 6 + i) * (3 + k * 4);
        if (y > -10) r(x, y, 2 + (i % 2), 2, "#2a2040", Math.max(0, 0.8 - k * 0.35));
      }
    } else {
      if (syn.step !== "freed") { circ(mx + 4, my - 8, 7, "#201a30", 0.3 + Math.sin(now / 200) * 0.08); }
      const sh = syn.step === "rebuke" || (syn.step === "teach" && dlg && dlg.i >= 2) ? Math.round(Math.sin(now / 60)) : 0;
      person(mx + sh, my, { robe: "#5e5a6e", hair: "#2a2018", beard: "#2a2018" });
      if (syn.step === "freed") circ(mx + 4, my - 8, 8, "#ffe7a8", 0.15);
    }
    // hanging oil lamps
    for (const x of [60, 120, 180]) { r(x, 0, 1, 10, "#5a4a3a"); r(x - 3, 10, 7, 2, "#a87a3a"); r(x, 8 + Math.round(Math.sin(now / 100 + x) * 0.5), 1, 2, "#ffd060"); circ(x, 10, 6, "#ffcf80", 0.12); }
  }
  function drawHouse() {
    r(0, 0, W, H, "#3a3236");
    for (let y = 2; y < 100; y += 6) for (let x = (y / 6) % 2 ? 0 : 6; x < W; x += 13) r(x, y, 11, 5, "#4a4248");
    for (let x = 0; x < W; x += 24) r(x, 0, 4, 6, "#6b4a2a");
    r(0, 6, W, 3, "#5e432a");
    r(206, 24, 20, 64, "#f0d090", 0.25); r(206, 24, 20, 2, "#6b4a2a");
    p.globalAlpha = 0.1; p.fillStyle = "#fff0c0"; p.beginPath(); p.moveTo(206, 32); p.lineTo(226, 32); p.lineTo(190, 110); p.lineTo(150, 110); p.fill(); p.globalAlpha = 1;
    r(0, 88, W, 47, "#6e5a44");
    for (let x = 0; x < W; x += 14) r(x, 90 + ((x / 14) % 3) * 8, 10, 1, "#5e4c38");
    // table, jars, lamp
    r(88, 92, 40, 4, "#7a5a3a"); r(92, 96, 3, 8, "#5e432a"); r(122, 96, 3, 8, "#5e432a");
    r(20, 80, 8, 12, "#a8703a"); r(21, 78, 6, 2, "#8a5528"); r(32, 84, 6, 8, "#b8803a");
    r(110, 89, 6, 3, "#c08a4a"); r(112, 87 + Math.round(Math.sin(now / 90) * 0.5), 2, 2, "#ffd060"); circ(113, 87, 10, "#ffcf80", 0.1);
    if (home.step === "serving") { r(96, 89, 8, 3, "#d8a860"); r(97, 88, 6, 1, "#e8c080"); r(118, 90, 6, 2, "#b8c8d0"); }
    // the sick woman on her mat, then rising
    const mx = 150, my = 108;
    if (home.step === "sick") {
      person(mx, my, { lying: true, robe: "#8a6a9a", hair: "#7a6a5a", skin: "#e8a890" });
      const drip = Math.floor(now / 300) % 3;
      r(mx + 1, my - 9 - drip, 1, 1, "#9cc3ea"); r(mx + 4, my - 10 - ((drip + 1) % 3), 1, 1, "#9cc3ea");
      r(mx + 18, my - 8, 3, 2, "#c8b8a0");
    } else {
      const t = home.rise;
      if (t < 0.5) person(mx, my, { lying: true, robe: "#8a6a9a", hair: "#7a6a5a" });
      else {
        const sx = home.step === "serving" ? Math.max(104, mx + 2 - (now - home.at - 2500) / 40) : mx + 2;
        person(sx, my, { robe: "#8a6a9a", hair: "#7a6a5a", headcloth: "#e8dcc8", basket: home.step === "serving", walk: home.step === "serving" && sx > 104 });
      }
      if (t < 1) sparkle(mx + 8, my - 8, t);
    }
    for (const f of followers) person(f.x, f.y, { ...f });
    jesus(player.x, player.y, { walk: player.walking, arms: home.step === "rising" && home.rise < 1 ? "out" : null });
  }

  // ---------- loop
  function frame(ts) {
    if (!running) return;
    if (!t0) t0 = ts;
    now = ts - t0;
    const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
    if (!paused) {
      if (dlg && actionQueued) { advanceDialogue(); actionQueued = false; }
      if (phase === "street1" || phase === "street2" || phase === "lamps") updateStreet(dt);
      else if (phase === "synagogue") updateSynagogue();
      else if (phase === "house") updateHouse(dt);
      else if (phase === "sunset") updateSunset(dt);
      updateDialogue();
    }
    actionQueued = false;
    p.clearRect(0, 0, W, H);
    if (phase === "synagogue") drawSynagogue();
    else if (phase === "house") drawHouse();
    else if (phase === "sunset") drawStreet("sunset");
    else if (phase === "lamps" || phase === "done") drawStreet("night");
    else drawStreet("morning");
    vctx.imageSmoothingEnabled = false;
    vctx.drawImage(pix, 0, 0, 960, 540);
    drawLabels();
    requestAnimationFrame(frame);
  }
  function drawLabels() {
    if (phase !== "lamps") return;
    vctx.font = "700 14px Nunito, sans-serif"; vctx.textAlign = "center"; vctx.textBaseline = "middle";
    for (const l of lamps.list) {
      const x = (l.x - camX) * 4, y = 60 * 4 - 8;
      if (x < -60 || x > 1020) continue;
      const tw = vctx.measureText(l.chunk).width + 16;
      vctx.fillStyle = l.lit ? "rgba(90,64,20,0.92)" : "rgba(30,23,32,0.9)"; vctx.strokeStyle = l.lit ? "#f0c75e" : "#8d7a52"; vctx.lineWidth = 2;
      roundRect(x - tw / 2, y - 13, tw, 26, 6); vctx.fill(); vctx.stroke();
      vctx.fillStyle = l.lit ? "#f0c75e" : "#f3e6c8"; vctx.fillText(l.chunk, x, y + 1);
    }
  }
  function roundRect(x, y, w, h, rr) {
    vctx.beginPath(); vctx.moveTo(x + rr, y); vctx.arcTo(x + w, y, x + w, y + h, rr); vctx.arcTo(x + w, y + h, x, y + h, rr);
    vctx.arcTo(x, y + h, x, y, rr); vctx.arcTo(x, y, x + w, y, rr); vctx.closePath();
  }

  // ---------- input
  const MAP = { ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right", ArrowUp: "up", w: "up", W: "up", ArrowDown: "down", s: "down", S: "down" };
  function onKey(e) {
    if (!running || !hud.end.hidden) return;
    if (e.key === "Escape") { if (e.type === "keydown") { e.preventDefault(); togglePause(); } return; }
    if (paused) return;
    if (MAP[e.key]) { keys[MAP[e.key]] = e.type === "keydown"; e.preventDefault(); }
    if (e.type === "keydown" && !e.repeat && [" ", "Enter", "e", "E", "z", "Z"].includes(e.key)) { e.preventDefault(); actionQueued = true; }
  }
  function onPointer(e) {
    if (!running || paused || !hud.end.hidden) return;
    const rect = view.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / rect.width) * W;
    if (dlg || phase === "synagogue") { actionQueued = true; return; }
    if (!hud.prompt.hidden) {
      const pr = hud.prompt.getBoundingClientRect();
      const px = ((pr.left + pr.width / 2 - rect.left) / rect.width) * W;
      if (Math.abs(px - wx) < 24) { actionQueued = true; return; }
    }
    player.target = wx + camX - 6;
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
      meter: $("#lv-meter"), words: $("#lv-words"), flash: $("#lv-flash"), end: $("#lv-end"),
      endVerse: $("#lv-end-verse"), endRef: $("#lv-end-ref"), pause: $("#lv-pause"),
    };
    if (!start.bound) {
      document.addEventListener("keydown", onKey); document.addEventListener("keyup", onKey);
      view.addEventListener("pointerdown", onPointer);
      $("#lv-dialog").addEventListener("pointerdown", () => { if (running && dlg) actionQueued = true; });
      $("#lv-resume").addEventListener("click", () => { if (running) togglePause(); });
      $("#lv-quit").addEventListener("click", () => { if (running) { togglePause(); stop("title"); } });
      $("#lv-end-title").addEventListener("click", () => { if (running) stop("title"); });
      $("#lv-end-again").addEventListener("click", () => { if (running) { hud.end.hidden = true; dusk = null; startStreet1(); } });
      start.bound = true;
    }
    [hud.dlg, hud.prompt, hud.meter, hud.words, hud.flash, hud.end, hud.pause, hud.banner].forEach((el) => (el.hidden = true));
    dlg = null; paused = false; running = true; t0 = 0; last = 0; dusk = null;
    startStreet1();
    requestAnimationFrame(frame);
  }
  function stop(reason = "title") {
    running = false; dlg = null;
    Object.keys(keys).forEach((k) => (keys[k] = false));
    if (onExit) onExit(reason);
  }
  return { start, stop, isRunning: () => running };
})();
