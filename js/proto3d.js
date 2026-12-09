// 2.5D test level: blocky 3D Jesus on the Galilee shore at dawn.
// A side-scroller with run and jump physics, platforms, scroll pickups,
// talk prompts and speech bubbles. It tries out the new style before
// Levels 1 and 2 are rebuilt in it.
const Proto3D = (() => {
  const GRAV = -40, JUMP_V = 13.2, HOLD_GRAV = 0.5, MAX_RUN = 7.5, ACC = 48, DEC = 56, AIR_ACC = 30;
  const COYOTE = 0.1, BUFFER = 0.13, END_X = 118;
  let renderer, scene, camera, sun, sky, farHills, midHills, dirLight;
  let running = false, paused = false, onExit = null, last = 0, t = 0, built = false;
  let player, jc, npcs = [], solids = [], pickups = [], glints = [], reeds = [], puffs = [], seaBoats = [], birds = [];
  let ui, dlg = null, got = 0, camX = 0, camY = 0, ended = false;
  const $ = (s) => document.querySelector(s);
  const B = () => Blocky;

  const FACTS = [
    "The Sea of Galilee is a freshwater lake, about 13 miles long and 8 miles wide.",
    "Luke calls it the Lake of Gennesaret. John calls it the Sea of Tiberias.",
    "Fishermen on Galilee often worked at night, when the fish come up to feed.",
    "Capernaum, Peter's home town, sits on the lake's northern shore.",
    "Jesus called Simon, Andrew, James and John from their fishing boats.",
  ];

  // ---------- helpers to place blocks in world units
  const geo = new THREE.BoxGeometry(1, 1, 1);
  function block(x0, y0, z0, x1, y1, z1, color, o = {}) {
    const m = new THREE.Mesh(geo, o.mat || B().mat(color));
    m.scale.set(x1 - x0, y1 - y0, z1 - z0);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    m.castShadow = o.cast !== false; m.receiveShadow = true;
    (o.parent || scene).add(m);
    return m;
  }
  function solid(x0, x1, top, kind = "block") { solids.push({ x0, x1, top, kind }); }
  const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

  function gradientTexture(stops, w = 4, h = 256) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, h);
    stops.forEach(([o, col]) => gr.addColorStop(o, col));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
  }
  function glowTexture() {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,240,200,1)"); gr.addColorStop(0.3, "rgba(255,220,160,0.5)"); gr.addColorStop(1, "rgba(255,200,140,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
  }

  // ---------- build the shore
  function build() {
    const canvas = $("#proto-view");
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(960, 540, false);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog("#f2b98e", 40, 120);
    camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 400);

    scene.add(new THREE.HemisphereLight("#fff0dc", "#8a6a7a", 1.35));
    const fill = new THREE.DirectionalLight("#ffe8d0", 0.9); fill.position.set(0, 4, 20); scene.add(fill);
    dirLight = new THREE.DirectionalLight("#ffd6a0", 1.7);
    dirLight.castShadow = true; dirLight.shadow.mapSize.set(2048, 2048);
    Object.assign(dirLight.shadow.camera, { left: -16, right: 16, top: 12, bottom: -6, near: 1, far: 60 });
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight); scene.add(dirLight.target);

    // sky and sun follow the camera (far away, so they barely move)
    sky = new THREE.Mesh(new THREE.PlaneGeometry(420, 150), new THREE.MeshBasicMaterial({
      map: gradientTexture([[0, "#433c78"], [0.28, "#6a5690"], [0.45, "#9a6a94"], [0.58, "#d68a86"], [0.7, "#f0a47c"], [0.8, "#f8c482"], [0.88, "#ffdc96"], [1, "#ffe6b0"]]),
      fog: false, depthWrite: false }));
    sky.position.set(0, 22, -120); scene.add(sky);
    sun = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CircleGeometry(5, 24), new THREE.MeshBasicMaterial({ color: "#fff3cc", fog: false }));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    glow.scale.set(46, 46, 1);
    sun.add(glow); sun.add(disc); sun.position.set(30, 6, -110); scene.add(sun);

    farHills = new THREE.Group(); midHills = new THREE.Group(); scene.add(farHills); scene.add(midHills);
    for (let i = -6; i < 16; i++) {
      const x = i * 18 + rnd() * 6, w = 10 + rnd() * 14, h = 3 + rnd() * 5;
      block(x, -1, -82, x + w, h, -78, "#7a5a7e", { parent: farHills, cast: false });
      block(x + 2, h, -82, x + w - 3, h + 1.5 + rnd() * 2, -78, "#7a5a7e", { parent: farHills, cast: false });
    }
    for (let i = -4; i < 14; i++) {
      const x = i * 22 + rnd() * 8, w = 6 + rnd() * 8;
      block(x, -1, -58, x + w, 1.5 + rnd() * 2, -54, "#9a7488", { parent: midHills, cast: false });
      if (rnd() < 0.5) block(x + 1, 0, -57, x + 2.2, 2.6 + rnd() * 2, -56, "#b98a7e", { parent: midHills, cast: false });   // far town houses
    }

    // the lake
    block(-60, -2, -100, 200, -0.35, -1, "#4a78b5", { cast: false });
    block(-60, -2.2, -1, 200, -0.7, 4, "#3f6aa6", { cast: false });            // water in the gaps
    for (let i = 0; i < 26; i++) {
      const g = block(0, -0.33, 0, 1, -0.31, 0.12, "#f7d9a0", { cast: false, mat: new THREE.MeshBasicMaterial({ color: "#f7d9a0", transparent: true, opacity: 0.8, fog: false }) });
      glints.push({ m: g, z: -8 - i * 3.6, w: 1.4 + rnd() * 2.6, ph: rnd() * 6 });
    }
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Group();
      block(-1.4, 0, -0.5, 1.4, 0.5, 0.5, "#7a4a22", { parent: b }); block(-0.1, 0.5, -0.1, 0.1, 2.6, 0.1, "#5a3518", { parent: b });
      block(0.1, 1.0, -0.05, 1.3, 2.4, 0.05, "#ece5d2", { parent: b });
      b.position.set(i * 34 + 10, -0.4, -26 - i * 6); scene.add(b); seaBoats.push(b);
    }
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Group();
      block(-0.5, 0, 0, 0, 0.12, 0.1, "#2e2648", { parent: b, cast: false }); block(0, -0.1, 0, 0.5, 0.02, 0.1, "#2e2648", { parent: b, cast: false });
      b.position.set(i * 20, 9 + rnd() * 4, -40); scene.add(b); birds.push({ b, sp: 1.5 + rnd(), ph: rnd() * 6 });
    }

    // ---- ground: sand with two inlets to jump over
    const grounds = [[-12, 36], [41, 80], [84.5, 132]];
    for (const [a, b] of grounds) {
      block(a, -4, -1.2, b, 0, 3.4, "#c9a46a");
      block(a, -1.1, 3.4, b, -0.8, 3.42, "#b08a52", { cast: false }); block(a, -2.4, 3.4, b, -2.1, 3.42, "#a07a48", { cast: false });
      block(a, -0.05, -1.2, b, 0.02, -0.5, "#8f7048", { cast: false });       // wet edge
      for (let x = a + 1; x < b - 1; x += 2.2 + rnd() * 3) block(x, 0, 0.2 + rnd() * 2.6, x + 0.8 + rnd() * 1.2, 0.06, 0.9 + rnd() * 2.6, "#d8b67c", { cast: false });
      for (let x = a + 1; x < b - 1; x += 3 + rnd() * 5) { const z = -0.2 + rnd() * 3; block(x, 0, z, x + 0.3, 0.2, z + 0.3, "#8a8aa0"); }
      solid(a, b, 0, "ground");
    }
    // stepping stones in the inlets
    rock(37.6, 39.4, 0.5, 1.2); rock(81.6, 83.0, 0.4, 1.2);

    // ---- platforms
    rock(8, 10.5, 1.0); rock(12, 14.2, 1.9); rock(14.2, 15.4, 0.9);
    crate(18, 19.4, 0); crate(19.4, 20.8, 0); crate(18.7, 20.1, 1.3);
    rock(26, 27.4, 1.2);
    boat(45.5, 51.5);
    basket(56, 57.2); basket(57.4, 58.6);
    jetty(62, 70, 1.7);
    rock(73.5, 75.5, 2.3); rock(75.5, 77.5, 1.1);
    rock(96, 97.6, 0.9);
    // Simon's boat at the water's edge, nets drying on a rack
    const sb = new THREE.Group();
    block(-3.2, 0, -1.1, 3.2, 0.9, 1.1, "#8a5528", { parent: sb }); block(-2.8, -0.4, -0.9, 2.8, 0, 0.9, "#5e3818", { parent: sb });
    block(-3.5, 0.9, -1.2, 3.5, 1.1, 1.2, "#a8703a", { parent: sb });
    block(-0.12, 1.1, -0.12, 0.12, 5.2, 0.12, "#5a3518", { parent: sb }); block(0.12, 2.0, -0.06, 2.4, 4.8, 0.06, "#ece5d2", { parent: sb });
    sb.position.set(112, -0.2, -2.6); scene.add(sb);
    netRack(103, -0.4);

    // reeds, some in the foreground for depth
    for (const [x, z] of [[2, -0.7], [16, 2.9], [34, -0.8], [43, 2.8], [55, -0.7], [72, 2.9], [79, -0.8], [90, 2.9], [101, -0.7], [120, 2.8]]) reedClump(x, z);

    // scroll pickups
    for (const [x, y] of [[13.1, 3.6], [19.4, 4.1], [48.5, 3.4], [66, 3.7], [82.3, 2.6]]) {
      const g = new THREE.Group();
      block(-0.35, -0.16, -0.16, 0.35, 0.16, 0.16, "#f2e6c4", { parent: g });
      block(-0.45, -0.2, -0.2, -0.32, 0.2, 0.2, "#8a5a3a", { parent: g }); block(0.32, -0.2, -0.2, 0.45, 0.2, 0.2, "#8a5a3a", { parent: g });
      block(-0.06, -0.17, 0.16, 0.06, 0.17, 0.18, "#d8262e", { parent: g, cast: false });
      const light = new THREE.PointLight("#ffd890", 1.2, 3); g.add(light);
      g.position.set(x, y, 0); scene.add(g);
      pickups.push({ g, x, y, got: false });
    }

    // characters
    jc = B().character(B().JESUS); scene.add(jc.group);
    const cast = [
      ["villager1", 5, "Shalom! The road along the shore is rocky. Press jump to climb over the rocks."],
      ["villager3", 30, "Mind the inlets! The water comes right up to the path here."],
      ["villager2", 59, "The boats came back at dawn with nothing. Not one fish all night."],
      ["villager4", 92, "Is that the teacher from Nazareth? The crowd is following him along the shore!"],
      ["villager3", 99, "Simon and Andrew are washing their nets by the boat. Go and see them."],
    ];
    npcs = cast.map(([kind, x, line], i) => {
      const c = B().character(B().CAST[kind]); c.group.position.set(x, 0, -0.2 - (i % 2) * 0.4); scene.add(c.group);
      return { c, x, line, name: ["Fisherman's wife", "Old man", "Woman at the well", "Traveller", "Neighbour"][i] || "Villager", kind };
    });
    npcs[0].name = "Fish seller"; npcs[2].name = "Woman";
    for (const [kind, x, name] of [["simon", 106.5, "Simon"], ["andrew", 109.2, "Andrew"]]) {
      const c = B().character(B().CAST[kind]); c.group.position.set(x, 0, -0.4); scene.add(c.group);
      npcs.push({ c, x, name, kind, story: true });
    }
    built = true;
  }
  function rock(x0, x1, top, depth = 1.6) {
    block(x0, -0.6, -depth / 2, x1, top, depth / 2, "#7e7a72");
    block(x0 + 0.2, top - 0.25, -depth / 2 + 0.1, x1 - 0.2, top + 0.02, depth / 2 - 0.1, "#9a958a", { cast: false });
    solid(x0, x1, top);
  }
  function crate(x0, x1, y0) {
    const top = y0 + 1.3;
    block(x0 + 0.02, y0, -0.65, x1 - 0.02, top, 0.65, "#a8783e");
    block(x0 + 0.02, y0 + 0.55, 0.65, x1 - 0.02, y0 + 0.75, 0.68, "#7a5228", { cast: false });
    block(x0 + 0.08, y0, 0.65, x0 + 0.24, top, 0.68, "#7a5228", { cast: false }); block(x1 - 0.24, y0, 0.65, x1 - 0.08, top, 0.68, "#7a5228", { cast: false });
    solid(x0, x1, top);
  }
  function basket(x0, x1) {
    block(x0, 0, -0.55, x1, 0.9, 0.55, "#b88a48");
    for (let k = 0; k < 3; k++) block(x0 + 0.15 + k * 0.32, 0.85, -0.3, x0 + 0.4 + k * 0.32, 1.0, 0.3, "#c8d8e0", { cast: false });
    solid(x0, x1, 0.95);
  }
  function boat(x0, x1) {
    // an upturned boat on the sand, good for standing on
    block(x0, 0, -1, x1, 0.8, 1, "#8a5528"); block(x0 + 0.4, 0.8, -0.8, x1 - 0.4, 1.3, 0.8, "#a8703a");
    block(x0 - 0.3, 0, -0.4, x0, 0.6, 0.4, "#6e4420");
    solid(x0, x1, 1.3);
  }
  function jetty(x0, x1, top) {
    block(x0, top - 0.25, -1, x1, top, 1.2, "#9a6a3a");
    for (let x = x0; x < x1; x += 0.7) block(x, top - 0.27, 1.2, x + 0.6, top + 0.01, 1.22, "#7a5228", { cast: false });
    for (let x = x0 + 0.3; x < x1; x += 2.6) { block(x, -1.5, 0.9, x + 0.3, top - 0.25, 1.2, "#5e3c1e"); block(x, -1.5, -1, x + 0.3, top - 0.25, -0.7, "#5e3c1e"); }
    solid(x0, x1, top, "oneway");
  }
  function netRack(x, y) {
    block(x, y, -1.6, x + 0.15, y + 2.8, -1.45, "#5e432a"); block(x + 4, y, -1.6, x + 4.15, y + 2.8, -1.45, "#5e432a");
    block(x, y + 2.7, -1.6, x + 4.15, y + 2.85, -1.45, "#5e432a");
    const net = new THREE.MeshLambertMaterial({ color: "#efe2c2", transparent: true, opacity: 0.6 });
    for (let k = 0; k < 9; k++) block(x + 0.3 + k * 0.42, y + 0.8, -1.55, x + 0.34 + k * 0.42, y + 2.7, -1.53, "", { mat: net, cast: false });
    for (let k = 0; k < 5; k++) block(x + 0.15, y + 0.9 + k * 0.4, -1.55, x + 4, y + 0.93 + k * 0.4, -1.53, "", { mat: net, cast: false });
  }
  function reedClump(x, z) {
    const g = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const h = 1.0 + rnd() * 1.4, xx = k * 0.22;
      block(xx, 0, 0, xx + 0.08, h, 0.08, k % 2 ? "#4f7f33" : "#6fa046", { parent: g });
      if (k % 2 === 0) block(xx - 0.04, h, -0.04, xx + 0.12, h + 0.35, 0.12, "#6b4a2a", { parent: g });
    }
    g.position.set(x, 0, z); scene.add(g); reeds.push(g);
  }

  // ---------- player physics
  function resetPlayer() {
    player = { x: 1, y: 0, vx: 0, vy: 0, face: 1, ground: true, coyote: 0, buffer: 0, safeX: 1, idle: 0 };
    jc.group.position.set(1, 0, 0);
  }
  function landOn(prevY, y, x) {
    let best = null;
    for (const s of solids) {
      if (x + 0.35 < s.x0 || x - 0.35 > s.x1) continue;
      if (prevY >= s.top - 0.02 && y <= s.top && (!best || s.top > best.top)) best = s;
    }
    return best;
  }
  function updatePlayer(dt) {
    const free = !dlg && !ended;
    const left = free && Input.held("left"), right = free && Input.held("right");
    const dir = (right ? 1 : 0) - (left ? 1 : 0);
    if (free && Input.pressed("jump")) player.buffer = BUFFER;
    const acc = player.ground ? ACC : AIR_ACC;
    if (dir) {
      if (Math.sign(player.vx) !== dir && player.ground && Math.abs(player.vx) > 3) puff(player.x, 0.1, 3);   // skid
      player.vx += dir * acc * dt; player.face = dir;
    } else {
      const d = (player.ground ? DEC : DEC * 0.3) * dt;
      player.vx = Math.abs(player.vx) <= d ? 0 : player.vx - Math.sign(player.vx) * d;
    }
    player.vx = Math.max(-MAX_RUN, Math.min(MAX_RUN, player.vx));
    // jump: buffered press, coyote time, higher while held
    player.coyote = player.ground ? COYOTE : player.coyote - dt;
    player.buffer -= dt;
    if (player.buffer > 0 && player.coyote > 0) {
      player.vy = JUMP_V; player.ground = false; player.coyote = 0; player.buffer = 0;
      jc.squash = -0.6; Sound.sfx("jump"); puff(player.x, player.y + 0.05, 4);
    }
    const holding = free && Input.held("jump");
    const g = GRAV * (player.vy > 0 && holding ? HOLD_GRAV : player.vy < 0 ? 1.25 : 1);
    player.vy = Math.max(-24, player.vy + g * dt);
    const prevY = player.y;
    const prevX = player.x;
    player.x = Math.max(-10, Math.min(END_X + 10, player.x + player.vx * dt));
    for (const s of solids) {
      if (s.kind !== "block" || player.y >= s.top - 0.05) continue;
      if (player.x + 0.55 > s.x0 && player.x - 0.55 < s.x1) {
        player.x = prevX <= s.x0 ? s.x0 - 0.55 : s.x1 + 0.55; player.vx = 0;
      }
    }
    player.y += player.vy * dt;
    const wasGround = player.ground;
    player.ground = false;
    if (player.vy <= 0) {
      const s = landOn(prevY, player.y, player.x);
      if (s) {
        if (!wasGround && player.vy < -6) { jc.squash = Math.min(1, -player.vy / 18); puff(player.x, s.top + 0.05, 6); Sound.sfx("step"); }
        player.y = s.top; player.vy = 0; player.ground = true;
        if (s.kind === "ground") player.safeX = player.x;
      }
    }
    if (player.ground && Math.abs(player.vx) > 1 && Math.floor(t * 4.2) !== Math.floor((t - dt) * 4.2)) Sound.sfx("step");
    if (player.y < -2.5) {          // fell in the water
      Sound.sfx("splash"); flash("Splash! Back up onto the shore.");
      player.x = player.safeX - player.face * 1.5; player.y = 1; player.vx = 0; player.vy = 0;
    }
    if (!player.ground) player.idle = 0;
    player.idle = dir || !player.ground ? 0 : player.idle + dt;
    jc.group.position.set(player.x, player.y, 0);
    jc.turn = player.idle > 0.5 || (dlg && player.ground) ? 0 : player.face * 1.2;
    B().animate(jc, { speed: Math.abs(player.vx) / MAX_RUN, air: player.ground ? 0 : player.vy, dt, t });
  }
  function puff(x, y, n) {
    for (let i = 0; i < n; i++) {
      const m = block(0, 0, 0, 0.18, 0.18, 0.18, "#e6cfa0", { cast: false });
      m.position.set(x + (Math.random() - 0.5) * 0.6, y + 0.1, (Math.random() - 0.5) * 0.6);
      puffs.push({ m, vx: (Math.random() - 0.5) * 2, vy: 1 + Math.random() * 1.5, life: 0.5 });
    }
  }

  // ---------- dialogue in speech bubbles
  function verse(ref) { try { return Bible.verse(ref) || ""; } catch (e) { return ""; } }
  function abbr() { try { return Bible.current().abbr; } catch (e) { return "KJV"; } }
  function say(lines, onEnd) { dlg = { lines, i: 0, onEnd }; showLine(); }
  function showLine() {
    const l = dlg.lines[dlg.i];
    dlg.full = (l.ref && !l.text ? verse(l.ref) : l.text) || "";
    dlg.shown = 0; dlg.start = t;
    ui.bubbleName.textContent = l.who || "";
    ui.bubbleName.hidden = !l.who;
    ui.bubbleRef.textContent = l.ref && Settings.get("verseRefs") !== "off" ? `${l.ref} (${abbr()})` : "";
    ui.bubble.classList.toggle("narration", !l.at);
    ui.bubble.hidden = false;
    ui.bubble.classList.remove("pop"); void ui.bubble.offsetWidth; ui.bubble.classList.add("pop");
    renderText(0);
  }
  function renderText(n) {
    const shown = document.createElement("span"); shown.textContent = dlg.full.slice(0, n);
    const rest = document.createElement("span"); rest.className = "rest"; rest.textContent = dlg.full.slice(n);
    ui.bubbleText.replaceChildren(shown, rest);
  }
  const cps = () => ({ slow: 28, normal: 55, fast: 120 }[Settings.get("textSpeed")] || 55);
  function updateDialogue() {
    if (!dlg) return;
    if (Input.pressed("jump") || Input.pressed("act")) {
      if (dlg.shown < dlg.full.length) dlg.start = -1e9;
      else { dlg.i++; if (dlg.i >= dlg.lines.length) { const cb = dlg.onEnd; dlg = null; ui.bubble.hidden = true; if (cb) cb(); return; } showLine(); }
    }
    const n = Math.min(dlg.full.length, Math.floor((t - dlg.start) * cps()));
    if (n !== dlg.shown) { if (Math.floor(n / 3) !== Math.floor(dlg.shown / 3)) Sound.sfx("talk"); dlg.shown = n; renderText(n); }
    ui.bubbleMore.hidden = n < dlg.full.length;
    const at = dlg.lines[dlg.i].at;
    if (at) placeAbove(ui.bubble, at(), 18, true);
  }
  // Put an HTML element above a point in the 3D world (stage pixels, 960x540).
  const tmp = new THREE.Vector3();
  function toScreen(p) {
    tmp.set(p.x, p.y, p.z || 0).project(camera);
    return { x: (tmp.x + 1) * 480, y: (1 - tmp.y) * 270 };
  }
  function placeAbove(el, p, gap, tail) {
    const s = toScreen(p), w = el.offsetWidth, h = el.offsetHeight;
    let left = s.x - w / 2, top = s.y - h - gap;
    left = Math.max(10, Math.min(950 - w, left)); top = Math.max(8, top);
    el.style.left = left + "px"; el.style.top = top + "px";
    if (tail) el.style.setProperty("--tail", Math.max(18, Math.min(w - 18, s.x - left)) + "px");
  }
  const headOf = (who) => () => {
    const n = who === "Jesus" ? { x: player.x, y: player.y } : npcs.find((m) => m.name === who);
    const x = n.x ?? n.c.group.position.x, y = n.y ?? 0;
    return { x, y: y + Blocky.HEAD_TOP + 0.15, z: 0 };
  };

  // ---------- talking
  function nearestNpc() {
    let best = null, bd = 2.2;
    for (const n of npcs) { const d = Math.abs(n.c.group.position.x - player.x); if (d < bd && player.y < 1.6) { bd = d; best = n; } }
    return best;
  }
  function talk(n) {
    Sound.sfx("select");
    const p = n.c.group.position;
    n.c.turn = player.x < p.x ? -0.9 : 0.9;
    player.face = p.x > player.x ? 1 : -1;
    if (!n.story) { say([{ who: n.name, text: n.line, at: headOf(n.name) }], () => (n.c.turn = 0)); return; }
    say([
      { ref: "Luke 5:2" },
      { who: "Simon", text: "Rabbi! We fished all night and caught nothing. We're washing the nets before we sleep.", at: headOf("Simon") },
      { who: "Andrew", text: "Look at all these people following you along the shore!", at: headOf("Andrew") },
      { who: "Jesus", text: "Simon, take me out a little from the land, so the people can hear.", at: headOf("Jesus") },
      { ref: "Luke 5:3" },
    ], endTest);
  }
  function endTest() {
    ended = true; Sound.sfx("unlock");
    $("#p3-end-count").textContent = `${got} of ${pickups.length}`;
    ui.end.hidden = false; $("#p3-end-title").focus();
  }

  // ---------- frame
  let promptFor = null;
  function frame(ts) {
    if (!running) return;
    const dt = Math.min(0.033, (ts - (last || ts)) / 1000); last = ts;
    if (Input.pressed("pause") && !ended) togglePause();
    if (!paused) {
      t += dt;
      updateDialogue();
      updatePlayer(dt);
      // talk prompt pops up as you walk up to someone
      const n = !dlg && !ended ? nearestNpc() : null;
      if (n !== promptFor) {
        promptFor = n;
        if (n) {
          ui.promptName.textContent = n.story ? `Speak with ${n.name}` : `Talk to ${n.name}`;
          ui.promptKey.textContent = Input.glyph("act");
          ui.prompt.hidden = false; ui.prompt.classList.remove("pop"); void ui.prompt.offsetWidth; ui.prompt.classList.add("pop");
          Sound.sfx("move");
        } else ui.prompt.hidden = true;
      }
      if (n) { ui.promptKey.textContent = Input.glyph("act"); placeAbove(ui.prompt, { x: n.c.group.position.x, y: Blocky.HEAD_TOP + 0.3, z: n.c.group.position.z }, 6, true); }
      if (n && Input.pressed("act")) { ui.prompt.hidden = true; promptFor = null; talk(n); }
      if (!dlg) Input.pressed("act");
      // pickups
      for (const pk of pickups) {
        if (pk.got) continue;
        pk.g.rotation.y = t * 2; pk.g.position.y = pk.y + Math.sin(t * 3 + pk.x) * 0.12;
        if (Math.abs(pk.x - player.x) < 0.7 && Math.abs(pk.y - (player.y + 1.1)) < 1.3) {
          pk.got = true; pk.g.visible = false; got++; Sound.sfx("catch");
          ui.count.textContent = `${got} / ${pickups.length}`;
          flash(FACTS[got - 1]);
        }
      }
      for (const n of npcs) {
        const dx = player.x - n.c.group.position.x;
        if (!dlg && Math.abs(dx) < 3.2) n.c.turn = Math.sign(dx) * 0.5;
        else if (!dlg) n.c.turn = 0;
        B().animate(n.c, { speed: 0, dt, t: t + n.x });
      }
      // particles and scenery
      puffs = puffs.filter((p) => {
        p.life -= dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.vy -= 4 * dt;
        p.m.scale.setScalar(Math.max(0.01, p.life * 0.4));
        if (p.life <= 0) { scene.remove(p.m); return false; }
        return true;
      });
      reeds.forEach((g, i) => (g.rotation.z = Math.sin(t * 1.3 + i) * 0.05));
      seaBoats.forEach((b, i) => { b.position.y = -0.4 + Math.sin(t * 1.1 + i) * 0.08; b.rotation.z = Math.sin(t * 0.9 + i) * 0.04; });
      birds.forEach((o, i) => { o.b.position.x = ((o.b.position.x + o.sp * dt - camX + 40) % 90 + 90) % 90 + camX - 40; o.b.position.y += Math.sin(t * 2 + o.ph) * 0.004; o.b.children[0].rotation.z = Math.sin(t * 8 + i) * 0.4; });
    }
    // camera: smooth follow with a little look-ahead
    const tx = Math.max(6, Math.min(END_X - 4, player.x + player.face * 2.2)), ty = Math.max(0, player.y - 1) * 0.6;
    camX += (tx - camX) * Math.min(1, (1 / 60) * 6); camY += (ty - camY) * Math.min(1, (1 / 60) * 4);
    camera.position.set(camX, 2.9 + camY, 15.5); camera.lookAt(camX, 1.75 + camY, 0);
    sky.position.x = camX; sun.position.x = camX + 26; farHills.position.x = camX * 0.75; midHills.position.x = camX * 0.45;
    glints.forEach((g) => {
      const s = Math.sin(t * 2.4 + g.ph); g.m.position.set(sun.position.x * 0.24 + camX * 0.76 + Math.sin(t * 0.7 + g.ph) * 0.3, -0.33, g.z);
      g.m.scale.x = g.w * (0.8 + s * 0.25); g.m.material.opacity = 0.45 + s * 0.3;
    });
    dirLight.position.set(player.x + 8, 12, 8); dirLight.target.position.set(player.x, 0, 0);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  let flashTimer;
  function flash(m) { ui.flash.textContent = m; ui.flash.hidden = false; clearTimeout(flashTimer); flashTimer = setTimeout(() => (ui.flash.hidden = true), 3200); }
  function togglePause() { paused = !paused; ui.pause.hidden = !paused; Input.clear(); if (paused) $("#p3-resume").focus(); }

  // ---------- public
  function start(exitCb) {
    onExit = exitCb;
    ui = {
      bubble: $("#p3-bubble"), bubbleName: $("#p3-name"), bubbleRef: $("#p3-ref"), bubbleText: $("#p3-text"), bubbleMore: $("#p3-more"),
      prompt: $("#p3-prompt"), promptName: $("#p3-prompt-name"), promptKey: $("#p3-prompt-key"),
      count: $("#p3-count"), flash: $("#p3-flash"), end: $("#p3-end"), pause: $("#p3-pause"),
    };
    if (!built) {
      build();
      $("#p3-resume").addEventListener("click", togglePause);
      $("#p3-quit").addEventListener("click", () => { togglePause(); stop(); });
      $("#p3-end-title").addEventListener("click", stop);
      $("#p3-end-again").addEventListener("click", restart);
    }
    restart();
    running = true; last = 0;
    requestAnimationFrame(frame);
  }
  function restart() {
    resetPlayer(); dlg = null; ended = false; paused = false; got = 0; promptFor = null;
    pickups.forEach((p) => { p.got = false; p.g.visible = true; });
    [ui.bubble, ui.prompt, ui.flash, ui.end, ui.pause].forEach((el) => (el.hidden = true));
    ui.count.textContent = `0 / ${pickups.length}`;
    camX = 6; Input.clear();
    flash("Run with the arrows or stick. Jump with Space or A. Talk with E or B.");
  }
  function stop() { running = false; Input.clear(); if (onExit) onExit(); }
  return { start, isRunning: () => running };
})();
