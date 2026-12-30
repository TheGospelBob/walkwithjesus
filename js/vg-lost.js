// Lost and found, the trading road, and water for the widow (Bobby's picks, 2026-12-13).
// Coins no longer come from smashing the potter's jars. Mary earns them by finding what her neighbours have lost,
// and each find needs a tool that opens the next corner of the village (broom, rope, pruning hook, staff, lamp).
// The trading road is a barter chain: dried figs -> juglet -> oil -> cord -> raisins -> a water skin for the road.
// All people, lines, finds and trades are invented for the game, true to first-century village life.
// Verses (KJV): Deuteronomy 22:3, 1 Samuel 25:18, Isaiah 2:4, James 1:27.
//   VGLost.install(api, hooks)  after the market is set up (hooks: loadV, saveV, owned, inv, addInv, headJar, mainBusy, kidDone)
//   VGLost.update(dt, api)      every frame
//   VGLost.finds(api)           the pause menu's Lost & Found tab
//   VGLost.teardown(api)
const VGLost = (() => {
  const DUST = [[0.75, 3.45], [4.0, 4.45], [5.9, 6.25]];            // Mary's house: coins in the dusty corners
  const CIST = { x: 6.6, z: 44.4 };                                   // the old cistern by the threshing floor
  const BRAM = { x: 4.7, z: 50.4 };                                   // brambles against the low terrace wall
  const TREE = { x: 70, z: 37 };                                      // the olive tree by the family house
  const WELL = { x: 48, z: 38 };
  const TOOLS = [
    { id: "broom", icon: "🧹", name: "Borrowed broom", hint: "The sweeper by the well might lend you one.", desc: "A bundle of stiff twigs bound to a stick. Sweeps the dust out of dark corners." },
    { id: "rope", icon: "🪢", name: "Goat-hair rope", hint: "Sold at the wool stall in the market (2 prutah).", desc: "Strong cord twisted from black goat hair, long enough to reach deep water." },
    { id: "hook", icon: "🪝", name: "Pruning hook", hint: "The vine dressers use them in the vineyard north of the well.", desc: "A small curved blade for cutting back vines and brambles.", verse: { ref: "Isaiah 2:4", text: "…they shall beat their swords into plowshares, and their spears into pruninghooks…" } },
    { id: "staff", icon: "🪵", name: "Shepherd's staff", hint: "The shepherd boy on the east hill has one, but he needs it for his flock.", desc: "A long wooden staff with a crook, for guiding sheep and reaching high places." },
    { id: "lamp", icon: "🪔", name: "Clay oil lamp", hint: "Sold at the potter's stall in the market (3 prutah).", desc: "A small clay lamp. It lights the way into dark places." },
  ];
  const LOST = [
    { id: "coins", icon: "🪙", name: "Coins in the dust", owner: "Mary's family", tool: "broom", where: "Three coins rolled into dusty corners of Mary's house.", reward: "1 prutah each" },
    { id: "ring", icon: "💍", name: "The farmer's wife's ring", owner: "Farmer's wife", tool: "rope", where: "It slipped down the old cistern by the threshing floor.", reward: "4 prutah" },
    { id: "whorl", icon: "⚪", name: "The weaver's daughter's spindle whorl", owner: "Weaver's daughter", tool: "hook", where: "It rolled into the brambles (a thorny bush) at the far west edge, south of the old cistern. Look for the twinkle.", reward: "3 prutah" },
    { id: "bird", icon: "🐦", name: "The little boy's clay bird whistle", owner: "Little boy", tool: "staff", where: "Stuck high in the olive tree by the family house.", reward: "2 prutah" },
    { id: "cave", icon: "🗣️", name: "A voice in the hills", owner: "Someone…", tool: null, where: "Listen near the hill behind Mary's house.", reward: "A friend", secret: true },
  ];
  const TRADE = [
    { icon: "🟤", name: "Dried figs", to: "Potter's apprentice", hint: "Buy a handful at the fig stall, then find someone hungry.", line: "The potter's apprentice has worked since dawn without a bite." },
    { icon: "🏺", name: "Little juglet", to: "Olive seller", hint: "The olive seller has run out of small jars.", line: "A tiny clay flask, fresh from the kiln." },
    { icon: "🫒", name: "Juglet of oil", to: "Grandmother", hint: "The grandmother in the family house says her lamp is dry.", line: "Golden oil from the press." },
    { icon: "🧵", name: "Goat-hair cord", to: "Vine dresser", hint: "The vine dressers tie up the vines with cord.", line: "Cord the grandmother twisted herself." },
    { icon: "🍇", name: "Cluster of raisins", to: "Elder", hint: "The elder by the synagogue has a sweet tooth.", line: "Grapes dried in last summer's sun.", verse: { ref: "1 Samuel 25:18", text: "…and an hundred clusters of raisins, and two hundred cakes of figs…" } },
    { icon: "💧", name: "Leather water skin", to: null, hint: "Ready for a journey.", line: "A goatskin bottle for water on the road." },
  ];
  let H = null, S = null;

  // ---------------------------------------------------------------- save
  function V() { return (H.loadV().lost) || {}; }
  function save(fn) { H.saveV("lost", (v) => { v.lost = v.lost || {}; fn(v.lost); }); }
  const known = (id) => !!(V().known || {})[id];
  function know(id) { if (S) S.lastKnown = id; if (known(id)) return; save((l) => { l.known = l.known || {}; l.known[id] = true; }); refresh(); }
  function hasTool(id) { const l = V(); if (id === "rope" || id === "lamp") return H.owned(id); return !!l[id]; }
  function coinsGot() { return (V().coins || []).filter(Boolean).length; }
  function state(id) {                                    // 0 missing, 1 found (not given back yet), 2 returned
    const l = V();
    if (id === "coins") return coinsGot() >= DUST.length ? 2 : coinsGot() > 0 ? 1 : 0;
    if (id === "cave") { const c = H.loadV().cave || {}; return c.found ? 2 : 0; }
    return l[id] || 0;
  }
  const returned = () => ["coins", "ring", "whorl", "bird"].filter((id) => state(id) === 2).length;
  const tradeStep = () => V().trade || 0;                 // how many trades done (0..5)

  // ---------------------------------------------------------------- small clay meshes
  const box = (g, w, h, d, x, y, z, m, rx = 0, ry = 0, rz = 0) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.rotation.set(rx, ry, rz); k.castShadow = true; k.receiveShadow = true; g.add(k); return k; };
  let sd = 5; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  function dustMesh() {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: "#cdb894", roughness: 1 }), m2 = new THREE.MeshStandardMaterial({ color: "#b8a17c", roughness: 1 }), fl = new THREE.MeshStandardMaterial({ color: "#e2d4b4", roughness: 1 });
    sd = 9;
    box(g, 0.5, 0.05, 0.4, 0, 0.025, 0, m2, 0, 0.4);
    for (let i = 0; i < 9; i++) { const s = 0.06 + rnd() * 0.08; box(g, s, s * 0.7, s, (rnd() - 0.5) * 0.46, 0.06 + rnd() * 0.04, (rnd() - 0.5) * 0.36, rnd() < 0.5 ? m : fl, 0, rnd() * 3); }
    box(g, 0.03, 0.03, 0.12, -0.15, 0.07, 0.12, new THREE.MeshStandardMaterial({ color: "#8a6a3a" }), 0, 0.8);        // a bit of straw
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.025, 14), new THREE.MeshStandardMaterial({ color: "#d89a40", metalness: 0.5, roughness: 0.3, emissive: "#6a3a08", emissiveIntensity: 0.8 }));
    coin.position.set(0.1, 0.1, 0.04); coin.rotation.set(0.5, 0, 0.3); g.add(coin); g.userData.coin = coin;
    return g;
  }
  function cisternMesh() {
    const g = new THREE.Group(), st = VG.mat("stone"), dark = new THREE.MeshBasicMaterial({ color: "#0a0806" });
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; box(g, 0.36, 0.5, 0.2, Math.cos(a) * 0.68, 0.25, Math.sin(a) * 0.68, st, 0, -a + Math.PI / 2); }
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2; box(g, 0.34, 0.08, 0.26, Math.cos(a) * 0.7, 0.54, Math.sin(a) * 0.7, st, 0, -a + Math.PI / 2); }
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.6, 20), dark); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.32; g.add(hole);
    const glint = new THREE.Mesh(new THREE.CircleGeometry(0.05, 8), new THREE.MeshBasicMaterial({ color: "#e8c060" })); glint.rotation.x = -Math.PI / 2; glint.position.set(0.12, 0.33, -0.08); g.add(glint); g.userData.glint = glint;
    const wood = VG.mat("woodD"); box(g, 0.1, 1.1, 0.1, -0.85, 0.55, 0, wood); box(g, 0.1, 1.1, 0.1, 0.85, 0.55, 0, wood); box(g, 1.9, 0.09, 0.09, 0, 1.12, 0, wood);
    const rope = box(g, 0.025, 1, 0.025, 0, 0.6, 0, new THREE.MeshStandardMaterial({ color: "#2a2018", roughness: 1 })); rope.visible = false; g.userData.rope = rope;
    return g;
  }
  function brambleMesh() {
    const g = new THREE.Group(), leaf = new THREE.MeshStandardMaterial({ color: "#3e5a2a", roughness: 1 }), leaf2 = new THREE.MeshStandardMaterial({ color: "#56703a", roughness: 1 }), thorn = new THREE.MeshStandardMaterial({ color: "#5a3a24", roughness: 1 });
    sd = 21;
    for (let i = 0; i < 22; i++) { const a = rnd() * 6.28, r = rnd() * 0.85, s = 0.22 + rnd() * 0.3; box(g, s, s * 0.8, s, Math.cos(a) * r, 0.15 + rnd() * 0.65, Math.sin(a) * r * 0.8, rnd() < 0.5 ? leaf : leaf2, rnd(), rnd() * 3, rnd()); }
    for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, r = 0.3 + rnd() * 0.7; box(g, 0.035, 0.7 + rnd() * 0.5, 0.035, Math.cos(a) * r, 0.4, Math.sin(a) * r * 0.8, thorn, (rnd() - 0.5) * 1.6, 0, (rnd() - 0.5) * 1.6); }
    sd = 33; for (let i = 0; i < 7; i++) box(g, 0.07, 0.07, 0.07, (rnd() - 0.5) * 1.3, 0.5 + rnd() * 0.4, (rnd() - 0.5) * 1, new THREE.MeshStandardMaterial({ color: "#2a1830" }));   // a few dark berries
    return g;
  }
  function whorlMesh() {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: "#d8cfbf", roughness: 0.8 });
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 14), m); w.castShadow = true; g.add(w);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.06, 8), new THREE.MeshBasicMaterial({ color: "#2a2018" })); g.add(h);
    return g;
  }
  function birdMesh() {
    const g = new THREE.Group(), c = VG.mat("clay"), d = new THREE.MeshStandardMaterial({ color: "#2a1a12" });
    box(g, 0.14, 0.1, 0.2, 0, 0, 0, c); box(g, 0.1, 0.1, 0.1, 0, 0.07, 0.11, c); box(g, 0.04, 0.03, 0.06, 0, 0.06, 0.18, VG.mat("clayL")); box(g, 0.1, 0.03, 0.1, 0, 0.04, -0.13, c, 0.4);
    box(g, 0.02, 0.02, 0.02, 0.05, 0.09, 0.14, d); box(g, 0.02, 0.02, 0.02, -0.05, 0.09, 0.14, d);
    return g;
  }
  // a soft twinkle that marks a hidden find (Bobby, 2026-12-13: the brambles were hard to spot)
  let sparkTex = null;
  function sparkle() {
    if (!sparkTex) {
      const cv = document.createElement("canvas"); cv.width = cv.height = 64; const g = cv.getContext("2d");
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, "rgba(255,250,220,1)"); gr.addColorStop(0.25, "rgba(255,230,150,.7)"); gr.addColorStop(1, "rgba(255,220,120,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.fillStyle = "rgba(255,255,240,.95)"; g.fillRect(30, 4, 4, 56); g.fillRect(4, 30, 56, 4);
      sparkTex = new THREE.CanvasTexture(cv);
    }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
    sp.renderOrder = 4; sp.scale.set(0.5, 0.5, 1); return sp;
  }
  // the water jar Mary carries on her head for the widow
  function headPot(api) {
    if (S.wpot) return S.wpot;
    const j = H.headJar ? H.headJar("pot") : null; if (!j) return null;
    j.position.set(0, Blocky.HEAD_TOP - 0.02, 0); if (j.userData.water) j.userData.water.visible = true; j.visible = false;
    api.player.c.rig.add(j); S.wpot = j; return j;
  }

  // ---------------------------------------------------------------- talking: wrap a villager's talk with ours
  function wrap(e, fn) {
    if (!e || e.lostWrapped) return; e.lostWrapped = true;
    const t0 = e.talk, o0 = e.onTalked;
    e.talk = (ee) => {
      const r = fn(ee);
      if (r) { ee.lostDo = r.done || (() => {}); ee.lostCyc = ee.cycle; ee.cycle = false; return r.lines; }
      ee.lostDo = null; return typeof t0 === "function" ? t0(ee) : t0;
    };
    e.onTalked = (ee) => {
      const d = ee.lostDo; ee.lostDo = null;
      if (d) { ee.cycle = ee.lostCyc; d(); refresh(); return; }
      if (o0) o0(ee);
    };
  }
  const ent = (api, name, map) => api.ents.filter((e) => e.name === name && (!map || e.map === map));
  function giveCoins(api, n, why) { setTimeout(() => api.addCoins(n, why), 500); }

  // A task target that follows a person: the guide arrow and map marker sit on them wherever they are (Bobby,
  // 2026-12-19: point at the trader or the one who gets the item, not at the market). Reads live each frame; if the
  // person can't be found it falls back to the fixed spot.
  function who(name, fb) {
    let had = null, t = -1;          // map, x and z are read one after the other: one look a frame is enough
    const find = () => {
      const api = S && S.api; if (!api) return null; if (t === api.t) return had; t = api.t; return (had = look(api));
    };
    const look = (api) => {
      const all = api.ents.filter((e) => e.name === name && e.mesh && e.mesh.visible !== false); if (!all.length) return null;
      const p = api.player; all.sort((a, b) => (a.map !== p.map) - (b.map !== p.map) || Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
      return all[0];
    };
    return { get map() { const e = find(); return e ? e.map : "out"; }, get x() { const e = find(); return e ? e.x : fb.x; }, get z() { const e = find(); return e ? e.z : fb.z; }, who: name };
  }
  // ---------------------------------------------------------------- the journal entries: one task each, with the next step
  function lostStep() {
    const coins = !hasTool("broom") ? { step: "Coins hide in the dust. Ask the sweeper near the well to lend you a broom.", at: who("Sweeper", { x: 55.6, z: 34.6 }) } : { step: `Sweep the dusty corners of your house (${coinsGot()} of 3 coins found).`, at: { map: "out", x: 8.9, z: 20.6 } };
    if (state("ring") === 1) return { step: "Give the ring back to the farmer's wife, in the farmhouse.", at: who("Farmer's wife", { x: 17, z: 47.6 }) };
    if (state("whorl") === 1) return { step: "Give the spindle whorl back to the weaver's daughter.", at: who("Weaver's daughter", { x: 56, z: 33.6 }) };
    if (state("bird") === 1) return { step: "Give the clay bird back to the little boy in the family house.", at: who("Little boy", { x: 69, z: 33.6 }) };
    if (state("coins") < 2 && hasTool("broom")) return coins;
    const ring = () => ({ step: hasTool("rope") ? "Lower your rope into the old cistern by the threshing floor (far west)." : "Buy a rope at the wool stall (2 prutah) to reach the ring in the old cistern.", at: hasTool("rope") ? { map: "out", ...CIST } : who("Wool seller", { x: 63.5, z: 47 }) });
    const whorl = () => ({ step: hasTool("hook") ? "Cut back the brambles (a thorny bush) at the far west edge, south of the old cistern." : "The whorl is in the brambles, a thorny bush south of the old cistern. Borrow a pruning hook from a vine dresser.", at: hasTool("hook") ? { map: "out", ...BRAM } : who("Vine dresser", { x: 48, z: 27 }) });
    const bird = () => ({ step: hasTool("staff") ? "Knock the clay bird out of the olive tree by the family house with the staff." : "Borrow the shepherd boy's staff to reach the clay bird in the olive tree.", at: hasTool("staff") ? { map: "out", ...TREE } : who("Shepherd boy", { x: 80.6, z: 36.8 }) });
    const live = [];
    if (state("ring") === 0 && known("ring")) live.push(ring);
    if (state("whorl") === 0 && (known("whorl") || S.seenBram)) live.push(whorl);
    if (state("bird") === 0 && (known("bird") || S.seenTree)) live.push(bird);
    const last = S.lastKnown && live.find((f) => f === { ring, whorl, bird }[S.lastKnown]);
    if (live.length) return (last || live[0])();
    if (state("coins") < 2) return coins;
    if (state("ring") === 0) return { step: "The farmer's wife in the farmhouse has lost something.", at: { map: "out", x: 17, z: 47.6 } };
    if (state("whorl") === 0) return { step: "The weaver's daughter has lost something.", at: { map: "out", x: 56, z: 33.6 } };
    if (state("bird") === 0) return { step: "The little boy in the family house has lost something.", at: { map: "out", x: 69, z: 33.6 } };
    return { step: "Everything is back where it belongs." };
  }
  function tradeQuest() {
    const n = tradeStep(); if (n === 0 && !S.tradeSeen) return null;
    if (n >= 5) return { step: "Your water skin is ready for the road.", done: true };
    const t = TRADE[n], have = n > 0 || H.inv("figs") > 0;
    const at = { "Potter's apprentice": { x: 24.9, z: 45.9 }, "Olive seller": { x: 60, z: 46.4 }, Grandmother: { x: 69, z: 33.6 }, "Vine dresser": { x: 48, z: 27 }, Elder: { x: 62, z: 26.4 } }[t.to];
    if (n === 0 && !have) return { step: "The potter's apprentice is hungry. Buy dried figs at the fig stall and trade them.", at: who("Fig seller", { x: 63, z: 47 }) };
    return { step: `Trade your ${t.name.toLowerCase()} with the ${t.to.toLowerCase()}.`, at: who(t.to, at) };
  }
  function refresh() {
    if (!S || !S.api) return; const api = S.api;
    if (S.lostOn || returned() > 0 || known("ring") || known("whorl") || known("bird") || hasTool("broom")) {
      S.lostOn = true;
      if (returned() >= 4) { api.quest("lost", { title: "Lost and found", step: "" }); api.questDone("lost"); api.badge("finder"); }
      else { const s = lostStep(); api.quest("lost", { title: "Lost and found", step: s.step, at: s.at }); }
    }
    const tq = tradeQuest();
    if (tq) { api.quest("trade", { title: "The trading road", step: tq.step, at: tq.at }); if (tq.done) { api.questDone("trade"); api.badge("road"); } }
  }

  // ---------------------------------------------------------------- the finds
  // Mary stands still while fn plays out; whatever happens in it, she can walk again afterwards
  async function held(api, fn) { S.busy = true; api.lock(true); try { await fn(); } finally { api.lock(false); if (S) S.busy = false; } }
  function sweep(api, i) {
    if (S.busy || (V().coins || [])[i]) return;
    if (!hasTool("broom")) { api.flash("A drift of dust in the corner. Is that something shiny? A broom would help.", 3.2); return; }
    S.busy = true; const g = S.dust[i], p = api.player; api.faceTo(p, DUST[i][0], DUST[i][1]);
    // a real sweep (Bobby, 2026-12-19): Mary sets the twigs down and swishes three times, a puff and a rustle on each
    // stroke, the drift shrinking stroke by stroke; then the coin hops out of what's left
    let br = null; const prevPose = p.carryPose;
    try { br = H.broomFor ? H.broomFor(p) : null; } catch (e) { br = null; }
    api.lock(true); p.vx = p.vz = 0; p.speed = 0; p.fidget = null;
    const t0 = performance.now(), STROKE = Math.PI / 4;              // broomPose swings with sin(t * 4): one stroke every pi/4 s
    let strokes = 0;
    if (br) p.carryPose = (e) => { if (prevPose) prevPose(e); br.pose((performance.now() - t0) / 1000 + STROKE / 2); };
    const rustle = () => { try { VGSound.play("rustle", p.x, p.z, 6, 1.2 + strokes * 0.15); } catch (e) { /* */ } };
    rustle();
    api.tween(br ? STROKE * 3000 : 700, (u) => {
      const lu = br ? Math.min(1, (performance.now() - t0) / (STROKE * 3000)) : u;   // tween() eases; strokes keep a steady beat
      const n = Math.min(3, Math.floor(lu * 3 + 1e-6));
      if (n > strokes) { strokes = n; if (n < 3) rustle(); }
      const k = br ? Math.min(1, (strokes + (lu * 3 - strokes) * 0.6) / 3) : u;      // the drift shrinks with each stroke
      g.scale.set(1 - k * 0.75, 1 - k * 0.7, 1 - k * 0.75);
    }).then(() => api.tween(450, (u) => { g.scale.set(0.25 - u * 0.15, 0.3 - u * 0.2, 0.25 - u * 0.15); g.userData.coin.position.y = 0.1 + Math.sin(u * Math.PI) * 0.3; })).then(() => {
      if (br) { br.off(); p.carryPose = prevPose; }
      api.lock(false);
      g.visible = false; S.busy = false;
      save((l) => { l.coins = l.coins || []; l.coins[i] = true; });
      const n = coinsGot(); api.addCoins(1, n < 3 ? `A coin in the dust (${n} of 3)` : "The last coin in the dust!");
      if (n >= 3) setTimeout(() => api.flash("Every corner swept! That's all three coins.", 3), 900);
      refresh();
    }).catch((e) => { console.error("sweep", e); if (br) br.off(); p.carryPose = prevPose; if (S && S.busy) { S.busy = false; api.lock(false); } });
  }
  async function cistern(api) {
    if (S.busy) return; const st = state("ring");
    if (st > 0) { api.flash("Just dark, still water, far below.", 2.4); return; }
    if (!hasTool("rope")) { know("ring"); api.flash("Something glints far down in the dark water. It's too deep to reach. A long rope would do it.", 3.6); return; }
    await held(api, async () => {
    api.faceTo(api.player, CIST.x, CIST.z);
    const rope = S.cist.userData.rope; rope.visible = true;
    try { Sound.sfx("haul"); } catch (e) { /* */ }
    await api.tween(1400, (u) => { rope.scale.y = 0.2 + u * 2.4; rope.position.y = 1.12 - rope.scale.y / 2; });
    try { Sound.sfx("drip"); } catch (e) { /* */ }
    await api.wait(400);
    await api.tween(1200, (u) => { rope.scale.y = 2.6 - u * 2.4; rope.position.y = 1.12 - rope.scale.y / 2; });
    rope.visible = false; S.cist.userData.glint.visible = false;
    save((l) => { l.ring = 1; l.known = l.known || {}; l.known.ring = true; });
    });
    api.itemGet("💍", "The farmer's wife's ring", "A bronze ring on the end of your rope! Take it back to the farmer's wife.");
    refresh();
  }
  async function brambles(api) {
    if (S.busy) return;
    if (S.cut) { if (state("whorl") === 0) pickWhorl(api); return; }
    if (!hasTool("hook")) { know("whorl"); S.seenBram = true; api.flash("Thorny brambles. Something pale is caught deep inside. A pruning hook would cut through.", 3.6); refresh(); return; }
    await held(api, async () => {
    api.faceTo(api.player, BRAM.x, BRAM.z);
    for (let i = 0; i < 3; i++) { try { Sound.sfx("haul"); VGSound.play("rustle", BRAM.x, BRAM.z, 8, 1.5); } catch (e) { /* */ } await api.wait(260); }
    const b = S.bram; await api.tween(700, (u) => { b.scale.set(1 - u * 0.75, 1 - u * 0.8, 1 - u * 0.75); b.position.x = BRAM.x - 0.8 * u; });
    S.cut = true; save((l) => (l.cut = true));
    });
    api.flash("The brambles are cut back. There's the spindle whorl!", 2.8);
  }
  function pickWhorl(api) {
    S.whorl.visible = false; save((l) => { l.whorl = 1; l.known = l.known || {}; l.known.whorl = true; });
    api.itemGet("⚪", "A stone spindle whorl", "The weaver's daughter's spindle whorl! Take it back to her."); refresh();
  }
  async function tree(api) {
    if (S.busy || state("bird") > 0) return;
    if (!hasTool("staff")) { know("bird"); S.seenTree = true; api.flash("A little clay bird is caught high in the olive branches. Too high to reach... A shepherd's staff might do it.", 3.8); refresh(); return; }
    await held(api, async () => {
    api.faceTo(api.player, TREE.x, TREE.z);
    try { Sound.sfx("haul"); VGSound.play("rustle", TREE.x, TREE.z, 8, 1.6); } catch (e) { /* */ }
    await api.wait(350);
    const b = S.bird, y0 = b.position.y, p = api.player, tx = (b.position.x + p.x) / 2, tz = (b.position.z + p.z) / 2, x0 = b.position.x, z0 = b.position.z, gy = Math.max(0, api.maps.out.grid.at(tx, tz)) + 0.06;
    await api.tween(650, (u) => { b.position.set(x0 + (tx - x0) * u, y0 + (gy - y0) * u * u + Math.sin(u * Math.PI) * 0.4, z0 + (tz - z0) * u); b.rotation.z = u * 5; });
    try { Sound.sfx("thud"); } catch (e) { /* */ }
    await api.wait(300); b.visible = false;
    save((l) => { l.bird = 1; l.known = l.known || {}; l.known.bird = true; });
    });
    api.itemGet("🐦", "A clay bird whistle", "The little boy's clay bird! Take it back to him."); refresh();
  }

  // ---------------------------------------------------------------- install
  function install(api, hooks) {
    H = hooks; S = { api, busy: false, cut: !!V().cut, lostOn: false, tradeSeen: tradeStep() > 0 };
    const v = V(), out = api.maps.out, home = api.maps.mary;
    // Mary's house: three drifts of dust, each hiding a coin
    if (home) {
      if (!home.lostDust) { home.lostDust = DUST.map(([x, z]) => { const g = dustMesh(); g.position.set(x, Math.max(0, home.grid.at(x, z)), z); home.group.add(g); return g; }); }
      S.dust = home.lostDust;
      S.dust.forEach((g, i) => { const got = !!(v.coins || [])[i]; g.visible = !got; g.scale.set(1, 1, 1); g.userData.coin.position.y = 0.1; });
      home.spots = home.spots.filter((s) => !s.lost);
      DUST.forEach(([x, z], i) => home.spots.push({ lost: true, x, z, r: 0.95, prio: 1.2, label: () => (hasTool("broom") ? "Sweep" : "Dusty corner"), when: () => !(V().coins || [])[i] && !S.busy, act: () => sweep(api, i) }));
    }
    // outside: the cistern, the brambles, the clay bird in the tree
    if (!out.lostProps) {
      const gy = (x, z) => { const h = out.grid.at(x, z); return h > 50 ? 0 : h; };
      const c = cisternMesh(); c.position.set(CIST.x, gy(CIST.x, CIST.z), CIST.z); out.group.add(c);
      const b = brambleMesh(); b.position.set(BRAM.x, gy(BRAM.x, BRAM.z), BRAM.z); out.group.add(b);
      const w = whorlMesh(); w.position.set(BRAM.x + 0.1, gy(BRAM.x, BRAM.z) + 0.03, BRAM.z + 0.15); out.group.add(w);
      const bd = birdMesh(); bd.scale.setScalar(1.7); out.group.add(bd);
      const sb = sparkle(); sb.position.set(BRAM.x + 0.1, gy(BRAM.x, BRAM.z) + 1.25, BRAM.z + 0.2); out.group.add(sb);
      const st = sparkle(); st.position.set(TREE.x + 0.35, gy(TREE.x, TREE.z) + 2.75, TREE.z + 0.5); out.group.add(st);
      out.lostProps = { c, b, w, bd, gy, sb, st };
    }
    const P = out.lostProps; S.cist = P.c; S.bram = P.b; S.whorl = P.w; S.bird = P.bd;
    // Bobby's clay bramble texture (2026-12-13), modelled in Blender: swap it in for the block bush once it loads
    if (!P.glb && typeof Figures !== "undefined" && Figures.FILES.bramble) Promise.resolve(Figures.load("bramble")).then(() => {
      const m = Figures.propMesh("bramble", 1.05); if (!m || P.glb) return; P.glb = true;
      m.traverse((k) => { if (k.isMesh && k.material && k.material.map) { k.material = k.material.clone(); k.material.color.setScalar(1.3); } });
      while (P.b.children.length) P.b.remove(P.b.children[0]);
      m.rotation.y = 0.5; P.b.add(m);
    }).catch(() => {});
    P.c.userData.glint.visible = state("ring") === 0; P.c.userData.rope.visible = false;
    if (S.cut) { P.b.scale.set(0.25, 0.2, 0.25); P.b.position.x = BRAM.x - 0.8; } else { P.b.scale.set(1, 1, 1); P.b.position.x = BRAM.x; }
    P.w.visible = state("whorl") === 0;
    P.bd.visible = state("bird") === 0; P.bd.position.set(TREE.x + 0.35, P.gy(TREE.x, TREE.z) + 2.25, TREE.z + 0.45); P.bd.rotation.set(0, 0.6, 0);
    api.addSolid({ id: "lost-cistern", map: "out", x: CIST.x, z: CIST.z, r: 0.85 });
    api.addSolid({ id: "lost-brambles", map: "out", x: BRAM.x, z: BRAM.z, r: 0.95, on: () => !S.cut });
    out.spots = out.spots.filter((s) => !s.lost);
    out.spots.push({ lost: true, x: CIST.x, z: CIST.z, r: 1.6, prio: 1, label: () => (state("ring") === 0 && hasTool("rope") ? "Lower the rope" : "Old cistern"), when: () => !S.busy, act: () => cistern(api) });
    out.spots.push({ lost: true, x: BRAM.x, z: BRAM.z, r: 1.7, prio: 1, label: () => (S.cut ? "Pick up" : hasTool("hook") ? "Cut the brambles" : "Brambles"), when: () => !S.busy && !(S.cut && state("whorl") > 0), act: () => brambles(api) });
    out.spots.push({ lost: true, x: TREE.x, z: TREE.z + 0.9, r: 1.7, prio: 0.8, label: () => (hasTool("staff") ? "Reach with the staff" : "Something in the tree"), when: () => !S.busy && state("bird") === 0, act: () => tree(api) });
    // the well: fill the widow's jar
    out.spots.push({ lost: true, x: WELL.x, z: WELL.z, r: 1.9, prio: 5, label: "Fill the widow's jar", when: () => { if (!S.ww) { const q = api.quests().find((x) => x.id === "widow" && !x.done); if (q) S.ww = "fill"; } return S.ww === "fill" && !H.mainBusy(); }, act: () => fillWidow(api) });

    // ---- the villagers
    // the sweeper lends a broom
    for (const e of ent(api, "Sweeper")) wrap(e, () => {
      if (hasTool("broom")) return null;
      return { lines: ["Coins in the dust? Every house loses a few. They roll into the corners and hide.", "Here, borrow my spare broom. Sweep the corners of your house and see what turns up!"],
        done: () => { save((l) => (l.broom = true)); api.itemGet("🧹", "Borrowed broom", "You got the sweeper's broom! Sweep the dusty corners of your house for coins."); } };
    });
    // the farmer's wife and her ring
    for (const e of ent(api, "Farmer's wife")) wrap(e, () => {
      const s = state("ring");
      if (s === 1) return { lines: ["My ring! You found it! My mother gave me that ring on my wedding day.", "Bless you, Mary. Here, take these coins, and don't argue with me!"], done: () => { save((l) => (l.ring = 2)); giveCoins(api, 4, "The farmer's wife's thanks"); } };
      if (s === 0 && !known("ring")) return { lines: ["Oh, Mary. I leaned over the old cistern by the threshing floor, and my ring slipped right off my finger!", "It's far too deep to reach. You'd need a long rope. The wool seller has rope."], done: () => know("ring") };
      return null;
    });
    // the weaver's daughter and her spindle whorl
    for (const e of ent(api, "Weaver's daughter")) wrap(e, () => {
      const s = state("whorl");
      if (s === 1) return { lines: ["My whorl! Now my spindle will spin again. Thank you, Mary!", "Mother says to give you these. For being honest."], done: () => { save((l) => (l.whorl = 2)); giveCoins(api, 3, "The weaver's daughter's thanks"); } };
      if (s === 0 && !known("whorl")) return { lines: ["I was spinning at the far west edge of the village, past the old cistern, and my spindle whorl rolled right into the brambles! That big thorny bush by the wall.", "It's only a little stone wheel, but I can't spin without it. And those thorns!"], done: () => know("whorl") };
      return null;
    });
    // the little boy and his clay bird
    for (const e of ent(api, "Little boy")) wrap(e, () => {
      const s = state("bird");
      if (s === 1) return { lines: ["My bird! *tweet tweet* Thank you, Mary!", "Mama! Mary found my bird! Mama says you can have these."], done: () => { save((l) => (l.bird = 2)); giveCoins(api, 2, "The little boy's mother thanks you"); } };
      if (s === 0 && !known("bird")) return { lines: ["I threw my clay bird whistle up high, to make it fly... and now it's stuck in the olive tree outside!", "I'm too little to reach. Can you get it down?"], done: () => know("bird") };
      return null;
    });
    // the vine dressers: a pruning hook to lend, and raisins to trade
    for (const e of ent(api, "Vine dresser")) wrap(e, () => {
      if (tradeStep() === 3) return { lines: ["Goat-hair cord? Just what I need to tie up these vines!", "Trade you for a cluster of raisins. Dried them myself last summer."], done: () => trade(api, 4) };
      if (!hasTool("hook") && (known("whorl") || S.seenBram)) return { lines: ["Brambles on the low terrace? They grow back every spring, the rascals.", "Take my spare pruning hook. Mind your fingers, it's sharp!"], done: () => { save((l) => (l.hook = true)); api.itemGet("🪝", "Pruning hook", "You got a pruning hook! It can cut back the brambles."); } };
      return null;
    });
    // the shepherd boy lends his staff once his kid is safe
    for (const e of ent(api, "Shepherd boy")) wrap(e, () => {
      if (hasTool("staff") || !(known("bird") || S.seenTree)) return null;
      if (H.kidDone()) return { lines: ["A bird in a tree? Ha! Take my staff, it reaches anything.", "You brought my kid back, so it's the least I can do. I'll manage the flock with my sling."], done: () => { save((l) => (l.staff = true)); api.itemGet("🪵", "Shepherd's staff", "You got the shepherd boy's staff! It can reach things high up in the trees."); } };
      if (api.state.kid === "seek") return { lines: ["My staff? I can't lend it while one of my kids is lost! Help me find her first, and then it's yours."] };
      return null;
    });
    // ---- the trading road
    const tradeTalk = (name, at, lines) => { for (const e of ent(api, name)) wrap(e, () => (tradeStep() === at && (at > 0 || H.inv("figs") > 0) ? { lines, done: () => trade(api, at + 1) } : null)); };
    for (const e of ent(api, "Potter's apprentice")) wrap(e, () => {
      if (tradeStep() > 0) return null;
      if (H.inv("figs") > 0) return { lines: ["Are those dried figs? I've been working since dawn without a bite!", "Trade you? I made this little juglet myself. My first one that didn't crack in the kiln!"], done: () => { H.addInv(api, "figs", -1, null); trade(api, 1); } };
      return { lines: ["Mind the shards! These grey jars cracked in the kiln. We grind them to grit for new clay.", "Oof, I'm starving. I'd trade anything for a bite to eat. Dried figs, even..."], done: () => { S.tradeSeen = true; refresh(); } };
    });
    tradeTalk("Olive seller", 1, ["A juglet! I've run out of small jars, and everyone wants a little oil for their lamp.", "Here, I'll fill this one up for you, and you keep it. A fair trade?"]);
    tradeTalk("Grandmother", 2, ["Is that oil? Oh, my lamp has been dry for two nights. These old eyes need it.", "I've nothing much to give... but take this cord. I twisted it from goat hair myself."]);
    tradeTalk("Elder", 4, ["Raisins! My grandchildren will be so happy. And so will I, I confess.", "Take this water skin, child. A traveller should never be without water.", "You never know when the LORD will send you on a journey."]);

    // ---- the widow's water (after her barley is ground)
    S.ww = null;
    for (const e of ent(api, "Widow")) {
      S.widow = e;
      wrap(e, () => {
        const st = api.state;
        // a journal picked up later: her water task's state comes back from the saved task list
        if (!S.ww) { const q = api.quests().find((x) => x.id === "widow"); if (q) S.ww = q.done ? "done" : "fill"; }
        if (S.ww === "carry") return { lines: ["Water! Cool and clear. Oh, Mary, my knees thank you, and so do I.", "I have no coin to give you, child. But the LORD sees what you do for a widow.", "May he bless you more than you know."], done: () => {
          S.ww = "done"; if (S.wpot) S.wpot.visible = false; api.questDone("widow"); api.badge("kind"); } };
        if (st.barley === "done" && !S.ww) return { lines: ["Bless you again for the flour, Mary.", "My water jar is empty, and the walk to the well is long for these old knees. Would you fill it for me?"], done: () => {
          S.ww = "fill"; api.quest("widow", { title: "Water for the widow", step: "Fill the widow's jar at the village well.", at: { map: "out", ...WELL } }); } };
        if (S.ww === "fill") return { lines: ["The well is just up the lane, child."] };
        return null;
      });
    }
    refresh();
  }
  function fillWidow(api) {
    const j = headPot(api);
    if (j && !(H.jarOn && H.jarOn())) j.visible = true;
    S.ww = "carry"; try { VGSound.play("drip", WELL.x, WELL.z, 6, 1.4); Sound.sfx("chime"); } catch (e) { /* */ }
    api.flash("You fill the widow's jar to the brim.", 2.4);
    api.quest("widow", { step: "Carry the water to the widow by the south lane.", at: { map: "out", x: 41.6, z: 53.2 } });
  }
  function trade(api, n) {
    save((l) => (l.trade = n)); S.tradeSeen = true;
    const t = TRADE[n]; try { Sound.sfx("chime"); } catch (e) { /* */ }
    api.toast(t.icon, n >= 5 ? "Trading road complete!" : "Traded for", t.name);
    refresh();
  }

  function update(dt, api) {
    if (!S) return;
    if (S.bird && S.bird.visible && !S.busy) S.bird.rotation.y = 0.6 + Math.sin(api.t * 1.4) * 0.15;
    if (S.cist && S.cist.userData.glint.visible) S.cist.userData.glint.material.color.setHSL(0.11, 0.7, 0.5 + Math.sin(api.t * 3) * 0.2);
    if (S.dust) for (const g of S.dust) if (g.visible) g.userData.coin.material.emissiveIntensity = 0.6 + Math.max(0, Math.sin(api.t * 2.5 + g.position.x)) * 1.2;
    if (S.whorl && S.whorl.visible && S.cut) S.whorl.rotation.y += dt;
    const P = api.maps.out && api.maps.out.lostProps;
    if (P && P.sb) {
      const tw = (sp, on, ph) => { sp.visible = on; if (!on) return; const k = Math.max(0, Math.sin(api.t * 2.2 + ph)); sp.material.opacity = 0.55 + 0.45 * k; const sc = 0.6 + 0.45 * k; sp.scale.set(sc, sc, 1); };
      tw(P.sb, state("whorl") === 0, 0); tw(P.st, state("bird") === 0 && !S.busy, 1.7);
    }
    if (S.wpot && S.ww === "carry") S.wpot.visible = !(H.jarOn && H.jarOn());
  }

  // ---------------------------------------------------------------- the pause menu's Lost & Found tab
  function finds(api) {
    if (!H) return null;
    const lost = LOST.map((it) => {
      const s = state(it.id), tool = TOOLS.find((t) => t.id === it.tool);
      const hide = it.secret && s < 2;
      return { icon: hide ? "❔" : it.icon, name: hide ? "A secret" : it.name, have: s === 2, found: s === 1, status: s === 2 ? "Returned" : s === 1 ? "Found: give it back" : "Missing",
        desc: hide ? "Something in Nazareth is waiting to be found. " + it.where : `${it.where} Belongs to: ${it.owner}. Reward: ${it.reward}.`,
        need: tool ? `${tool.icon} ${tool.name}: ${hasTool(tool.id) ? "you have it" : "not yet"}` : "", verse: it.id === "ring" ? { ref: "Deuteronomy 22:3", text: "…with all lost thing of thy brother's, which he hath lost, and thou hast found, shalt thou do likewise…" } : null };
    });
    const tools = TOOLS.map((t) => ({ icon: t.icon, name: t.name, have: hasTool(t.id), status: hasTool(t.id) ? "In your bag" : "Not yet", desc: hasTool(t.id) ? t.desc : "Where to get it: " + t.hint, verse: t.verse }));
    const n = tradeStep();
    const road = TRADE.map((t, i) => ({ icon: i <= n && (i > 0 || n > 0 || H.inv("figs") > 0) ? t.icon : "❔", name: i <= n ? t.name : "???", have: i < n || (i === 5 && n >= 5), now: i === n && n < 5,
      status: i < n ? "Traded" : i === n && n < 5 ? (i === 0 && H.inv("figs") <= 0 ? "Next" : "You have it") : i === 5 && n >= 5 ? "Yours" : "Later",
      desc: i <= n ? t.line + (t.to && i === n ? " Trade it with the " + t.to.toLowerCase() + ". " + t.hint : "") : "Keep trading to find out.", verse: i <= n ? t.verse : null }));
    return { sections: [
      { title: `Lost things · ${returned()} of 4 returned`, list: lost },
      { title: "Tools", list: tools },
      { title: `The trading road · ${Math.min(5, n)} of 5 trades`, list: road },
    ] };
  }
  function teardown(api) {
    const out = api && api.maps.out; if (out) out.spots = out.spots.filter((s) => !s.lost);
    const home = api && api.maps.mary; if (home) home.spots = home.spots.filter((s) => !s.lost);
    if (S && S.wpot && S.wpot.parent) S.wpot.parent.remove(S.wpot);
    S = null;
  }
  // map pins for finds Mary has heard about but not found yet
  function marks() {
    if (!S) return [];
    const m = [];
    if (known("ring") && state("ring") === 0) m.push({ x: CIST.x, z: CIST.z });
    if ((known("whorl") || S.seenBram) && state("whorl") === 0) m.push({ x: BRAM.x, z: BRAM.z });
    if ((known("bird") || S.seenTree) && state("bird") === 0) m.push({ x: TREE.x, z: TREE.z });
    return m;
  }
  return { install, update, finds, marks, teardown, refresh: () => refresh(), TOOLS, LOST, TRADE, carrying: () => !!(S && S.ww === "carry") };
})();
