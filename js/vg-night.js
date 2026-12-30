// Nazareth by night (Bobby, 2026-12-28): Mary can sleep in her bed to pass the time, and the village follows the hour.
//   Evening: the children, the shoppers and the basket carrier go home.
//   Night:   the market is shut and its goods are covered, the lamps go out in most homes, people sleep on their mats,
//            the hens and sparrows roost. Two are awake: the shepherd boy by the fold and a watchman with a lamp.
//   Morning: everyone comes out again and picks up where they left off.
// It listens to js/vg-clock.js and never touches the story: chores that need someone who is asleep wait for the morning.
// Invented village life (who sleeps where, the watchman). Behind it: a lamp kept burning at night (Proverbs 31:18), the
// door shut and the children in bed (Luke 11:7), a flock watched by night (Luke 2:8), "Watchman, what of the night?" (Isaiah 21:11).
const VGNight = (() => {
  const rnd = Math.random;
  // sleeping places by name: map, x, z. The family's own mats are in the rooms already; "extra" ones are unrolled at night.
  const BEDS = {
    Joseph: ["joseph", 1.4, 1.5, { bed: true }],
    Potter: ["potter", 1.5, 1.2], "Potter's wife": ["potter", 2.9, 1.2, { extra: "clothB" }],
    Weaver: ["weaver", 1.4, 1.2], "Weaver's daughter": ["weaver", 2.8, 1.2, { extra: "clothR" }],
    Mother: ["family", 7.8, 1.4], "Little boy": ["family", 9.0, 1.4], Grandmother: ["family", 6.6, 1.4, { extra: "clothR" }],
    Farmer: ["farm", 1.4, 1.3], "Farmer's wife": ["farm", 2.8, 1.3, { extra: "clothB" }],
  };
  const EARLY = ["Child", "Shopper", "Basket carrier"];          // home by evening
  const AWAKE = ["Shepherd boy", "Watchman", "Gabriel"];
  const QUIET = ["potter", "weaver", "family", "farm", "joseph"];          // rooms where people sleep
  const BLANKETS = ["shawl_terracottastripes", "shawl_slatestriped", "textile_coarsewool", "shawl_oliveplaid", "textile_stripedmantle"];
  const MY_BED = { x: 1.3, z: 1.3 };
  let S = null;

  const asleep = () => !!S && VGClock.now().night;
  const byDark = () => asleep() || (!!S && VGClock.now().phase === "dusk");

  function install(api, H) {
    teardown();
    S = { api, H, extras: [], covers: [], panes: [], check: 0, z: 2, sleeping: false, watch: null, off: null };
    S.off = VGClock.on(changed);
    const room = api.maps.mary;
    room.spots.push({ chapter: true, bed: true, x: MY_BED.x + 0.55, z: MY_BED.z + 0.35, y: 0.5, r: 1.5, prio: 0.3, label: "Rest", when: () => H.canSleep() && !S.sleeping, act: () => askSleep() });
    for (const d of api.maps.out.doors) {
      if (d.house && d.to && QUIET.includes(d.to.map)) d.label = () => (asleep() ? "Look in quietly" : "Enter");
      if (d.house && d.locked && !d.byNight) { const day = d.locked, syn = d.house.id === "syn"; d.byNight = true; d.locked = () => (asleep() ? (syn ? "The synagogue is dark and shut for the night." : "The house is dark and the door is shut. Everyone is asleep.") : typeof day === "function" ? day() : day); }
    }
    buildCovers(); buildRooms();
    api.player.noTag = 7;          // the gates at the sides of the stalls are for the sellers
  }
  function teardown() {
    if (!S) return; if (S.off) S.off(); for (const g of S.api.maps.out.stallGates || []) g.rotation.y = 0;
    for (const m of [...S.extras, ...S.covers, ...S.panes]) if (m.parent) m.parent.remove(m);
    S = null;
  }

  // ---------------------------------------------------------------- things that come out at night
  // a cloth laid over a row of goods: soft humps where the pots and baskets are, its hem hanging over the counter
  function drape(w, d, drop, humps, tex) {
    const nx = 40, nz = 20, g = new THREE.PlaneGeometry(w + drop * 2, d + drop * 2, nx, nz).rotateX(-Math.PI / 2), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), z = P.getZ(i), ox = Math.max(0, Math.abs(x) - w / 2), oz = Math.max(0, Math.abs(z) - d / 2), out = Math.max(ox, oz);
      let y = 0.03;
      if (out <= 0) { const edge = Math.min(1, (w / 2 - Math.abs(x)) * 7, (d / 2 - Math.abs(z)) * 7), dip = Math.min(...humps.map((h) => Math.abs(x - h[0]) / h[1])); y = humps[0][2] * Math.sin(Math.max(0, edge) * Math.PI / 2) * (1 - 0.12 * Math.min(1, Math.max(0, dip - 0.55) * 2.2)); }
      else y = 0.02 - out;
      const fold = out > 0 ? 0.025 * Math.sin((ox > oz ? z : x) * 11) * (out / drop) : 0;
      P.setXYZ(i, out > 0 ? Math.sign(x) * Math.min(Math.abs(x), w / 2 + 0.03) + (ox > oz ? Math.sign(x) * fold : 0) : x, y, out > 0 ? Math.sign(z) * Math.min(Math.abs(z), d / 2 + 0.03) + (oz >= ox ? Math.sign(z) * fold : 0) : z);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: VG.clayTex(tex, 1.2), roughness: 0.95, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m;
  }
  function buildCovers() {
    const out = S.api.maps.out, tall = { pots: 0.68, cloth: 0.36, figs: 0.5, bread: 0.5, olives: 0.5 }, lin = ["textile_unbleachedlinen", "textile_coarsewool"];
    NazWorld.L.stalls.forEach((s, i) => {
      const h = tall[s.goods] || 0.36, g = new THREE.Group(); g.position.set(s.x, 0, s.z);
      const top = drape(2.5, 1.0, 0.34, s.goods === "cloth" ? [[-0.6, 0.55, h], [0.25, 0.5, h], [0.88, 0.4, h]] : [[-0.72, 0.42, h], [0, 0.44, h], [0.72, 0.42, h]], lin[i % 2]); top.position.y = 0.87; g.add(top);
      const back = drape(2.6, s.goods === "pots" || s.goods === "cloth" ? 0.62 : 0.92, 0.16, [[-0.8, 0.4, h * 1.05], [0, 0.4, h * 1.05], [0.8, 0.4, h * 1.05]], lin[i % 2]); back.position.set(0, 1.07, -1.67); g.add(back);
      g.visible = false; out.group.add(g); S.covers.push(g);
      out.spots.push({ chapter: true, x: s.x, z: s.z + 0.3, r: 1.9, label: "Stall closed", when: () => asleep(), act: () => S.api.flash("The goods are covered for the night. The market opens again in the morning.") });
    });
  }
  function nightPane() {
    const cv = document.createElement("canvas"); cv.width = 96; cv.height = 64; const g = cv.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, "#1a2350"); gr.addColorStop(1, "#3a4a80"); g.fillStyle = gr; g.fillRect(0, 0, 96, 64);
    g.fillStyle = "#fff4d8"; for (const [x, y, r] of [[14, 14, 2], [34, 36, 1.4], [52, 12, 1.6], [70, 28, 2.2], [84, 10, 1.4], [24, 50, 1.2], [60, 48, 1.4]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, fog: false });
  }
  function buildRooms() {
    const M = S.api.maps, pane = nightPane();
    for (const id of ["mary", ...QUIET]) {          // stars in the window instead of daylight
      const m = M[id]; if (!m || m.w == null) continue;
      const k = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), pane); k.position.set(m.w * 0.7, 2.0, 0.045); k.visible = false; m.group.add(k); S.panes.push(k);
    }
    for (const [id, x, z, o] of Object.values(BEDS)) {
      if (!o || !o.extra || !M[id]) continue;
      const g = new THREE.Group(), b = new VG.Builder(); b.box("straw", x - 0.6, 0.5, z - 1.0, x + 0.6, 0.56, z + 1.0); b.build(g); g.visible = false; M[id].group.add(g); S.extras.push(g);
    }
  }
  // the clay blanket over a sleeper: a soft hill from the shoulders to past the feet
  const blankets = {};
  function blanket(len, tex) {
    const nx = 14, nz = 16, w = 1.12, g = new THREE.PlaneGeometry(w, len, nx, nz).rotateX(-Math.PI / 2), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const u = P.getX(i) / (w / 2), v = P.getZ(i) / len + 0.5, a = Math.max(0, 1 - Math.pow(Math.abs(u) * 1.02, 2.6)), end = Math.min(1, (1 - v) * 6);
      P.setY(i, 0.04 + (0.47 - 0.16 * v) * Math.pow(a, 0.42) * Math.sqrt(Math.max(0, end)) + 0.012 * Math.sin(v * 17 + u * 3) * a);
    }
    g.computeVertexNormals();
    const m = blankets[tex] || (blankets[tex] = new THREE.MeshStandardMaterial({ map: VG.clayTex(tex, 1.1), roughness: 0.95, side: THREE.DoubleSide }));
    const k = new THREE.Mesh(g, m); k.castShadow = k.receiveShadow = true; return k;
  }
  // head to the north, on the back, face turned to the wall
  // (k: 1 for grown people, less for children; the top of the head always lies at the same end of the mat)
  const FEET = (z, k) => z - 0.94 + 1.56 * k;
  function lay(mesh, x, y, z, k = 1) { mesh.rotation.order = "YXZ"; mesh.rotation.set(-Math.PI / 2, 0, 0); mesh.position.set(x, y + 0.1 * k, FEET(z, k)); }
  // the blanket reaches from the chin to past the feet
  function tuck(cloth, x, y, z, k) { const top = z - 0.94 + 0.62 * k, end = FEET(z, k) + 0.08; cloth.position.set(x, y - 0.02, (top + end) / 2); cloth.scale.set(Math.min(1, k + 0.12), k, end - top); return cloth; }

  // arms down and still, whatever they were doing when they lay down
  function limp(e, side = 1) {
    const c = e.c; if (!c) return; if (c.kneeling) Prologue.kneel(c, false); c.seated = false;
    for (const o of [...(c.arms || []), ...(c.fore || []), c.head, c.body]) if (o) o.rotation.set(0, 0, 0);
    c.head.rotation.y = 1.25 * side;          // the face turned aside, as sleepers do (the models' eyes are always open)
    if (c.glb) for (let i = 0; i < 4; i++) Figures.animate(c, { speed: 0, air: 0, dt: 0.2, t: 0, lod: 1 });
  }

  // ---------------------------------------------------------------- who is where
  // n.at: "going" (walking home), "in" (behind their own door), "bed" (asleep in a room), "back" (walking to the day's spot)
  const people = () => S.api.ents.filter((e) => e.kind === "npc" && e.look && e.name && !AWAKE.includes(e.name) && (e.night || e.map === "out" || QUIET.includes(e.map)) && (!e.fly || e.night) && !(S.H.hiding() && e.hsKid));
  const wantsHome = (e) => asleep() || (byDark() && EARLY.includes(e.name));
  function doorFor(e) {
    if (e.nDoor) return e.nDoor;
    const bed = BEDS[e.name], ds = S.api.maps.out.doors.filter((d) => d.house && (bed ? d.to && d.to.map === bed[0] : d.house.id !== "syn" && !d.to && Math.abs((d.y || 0) - (e.y || 0)) < 0.5));
    ds.sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z));
    const few = ds.slice(0, bed ? 1 : 2); return (e.nDoor = few.length ? few[(e.seed * 7 | 0) % few.length] : null);
  }
  function keep(e) { if (e.night) return e.night; return (e.night = { at: "day", map: e.map, x: e.x, z: e.z, face: e.home, turn: e.turn, route: e.route, ri: e.ri, act: e.act === "pack" ? "sell" : e.act, curAct: e.curAct, update: e.update, talk: e.talk, label: e.talkLabel, r: e.talkR, greet: e.greet }); }
  function hide(e) { e.map = "indoors"; e.speed = 0; e.nav = null; e._culled = false; if (e.mesh) { e.mesh.visible = false; if (e.mesh.parent) e.mesh.parent.remove(e.mesh); } if (e.blob) e.blob.visible = false; }
  function show(e) { if (e.mesh) e.mesh.visible = e.mesh.matrixWorldAutoUpdate = true; e._culled = false; }
  function toBed(e, n) {
    const [id, x, z, o] = BEDS[e.name], A = S.api, small = e.mesh.scale.y / 0.8, y = o && o.bed ? 0.98 : 0.56; n.at = "bed"; show(e);
    A.place(e, id, x, z, 0); e.y = 0.5; e.speed = 0; e.pose = 2; e.update = () => { e.speed = 0; }; e.greet = null; e.talkR = 1.5; e.talkLabel = "Asleep"; e.fly = true;
    limp(e, x < (S.api.maps[id].w || 8) / 2 ? 1 : -1);
    for (const t of [e.broom, e.dust, e.tool, e.carried]) if (t) t.visible = false;
    lay(e.mesh, x, y, z, small);
    if (!n.cloth) n.cloth = blanket(1, BLANKETS[Object.keys(BEDS).indexOf(e.name) % BLANKETS.length]);
    tuck(n.cloth, x, y, z, small); n.cloth.userData.k = small; A.maps[id].group.add(n.cloth);
    e.talk = () => { A.flash(`Shh. ${/^(Joseph|Mary)$/.test(e.name) ? e.name + " is" : /^Mother|^Grandmother/.test(e.name) ? e.name + " is" : "The " + e.name.toLowerCase() + " is"} asleep. Come back in the morning.`); return null; };
  }
  function restore(e, n) {
    if (n.cloth && n.cloth.parent) n.cloth.parent.remove(n.cloth);
    if (n.at === "bed") { e.pose = 0; e.fly = false; if (e.mesh) { e.mesh.rotation.order = "XYZ"; e.mesh.rotation.set(0, n.face || 0, 0); } for (const t of [e.broom, e.tool, e.carried, e.dust]) if (t) t.visible = true; }
    Object.assign(e, { route: n.route, ri: n.ri, act: n.act, curAct: null, update: n.update, talk: n.talk, talkLabel: n.label, talkR: n.r, greet: n.greet, home: n.face, wait: 0, nav: null, stuck: 0 });
  }
  function home(e, now) {
    const A = S.api, n = keep(e), here = A.cur && A.cur.id === n.map, bed = BEDS[e.name];
    if (n.at === "in" || n.at === "bed") return;
    if (n.map !== "out") {          // already indoors: into bed, once Mary isn't looking
      if (now || !here) { if (bed) toBed(e, n); else { n.at = "in"; } }
      return;
    }
    const d = doorFor(e);
    const arrive = () => { if (asleep() && bed) toBed(e, n); else { hide(e); n.at = "in"; } };
    if (now || !here || !d) { arrive(); return; }
    if (n.at !== "going") { n.at = "going"; n.since = A.t; n.wait = rnd() * 9; return; }
    if (A.t - n.since < n.wait || e.talking) return;
    if (!n.off) { n.off = true; e.route = [...way(e, n), [d.x, d.z + 0.75, 1e6]]; e.ri = 0; e.wait = 0; e.curAct = null; e.nav = null; }
    const p = A.player;
    if (Math.hypot(e.x - d.x, e.z - d.z - 0.75) < 0.8) { if (Math.hypot(p.x - e.x, p.z - e.z) < 14) Sound.sfx("door"); if (d.door && p.map === "out") swing(d); arrive(); }
    else if (A.t - n.since > 25 && unseen(e)) arrive();          // once she can't see them, they needn't walk the whole way
  }
  function swing(d) { S.api.tween(260, (u) => { d.door.rotation.y = d.openSign * u * 1.5; }).then(() => S && S.api.tween(420, (u) => { d.door.rotation.y = d.openSign * (1 - u) * 1.5; })); }
  function wake(e, now) {
    const A = S.api, n = e.night; if (!n) return;
    const seen = A.cur && (A.cur.id === n.map || (n.at === "bed" && A.cur.id === e.map));
    if (n.at === "going") { restore(e, n); e.night = null; if (n.off && !e.route) back(e, n); return; }
    if (n.map !== "out") { if (!now && seen) return; restore(e, n); show(e); A.place(e, n.map, n.x, n.z, n.face); e.night = null; return; }
    if (n.at === "bed" && !now && A.cur.id === e.map) return;          // she's in the room: they get up after she leaves
    restore(e, n); show(e); e.night = null;
    const d = doorFor(e);
    if (now || A.cur.id !== "out" || !d) { A.place(e, "out", n.x, n.z, n.turn); e.act = n.act; e.curAct = n.route ? null : n.act; return; }
    A.place(e, "out", d.x + (rnd() - 0.5) * 0.4, d.z + 0.8, 0); if (d.door) swing(d);
    if (!e.route) back(e, n);
  }
  // someone who stands at one spot all day walks back to it, and stays there
  function back(e, n) { e.route = [...way(e, n).reverse(), [n.x, n.z, 1e6, n.act || null, n.face]]; e.ri = 0; e.wait = 0; }
  // the way out of (and into) a stall leads through its gate
  // out to where the ground is open again; where the next stall stands close, it bends round the counter
  function way(e, n) {
    const s = n.act === "sell" && NazWorld.L.stalls.find((o) => Math.abs(o.x - n.x) < 1.2 && Math.abs(o.z - 1 - n.z) < 0.6); if (!s) return [];
    return s.goods === "figs" || s.goods === "bread" ? [[s.x + 2, s.z - 1, 0.01], [s.x + 2, s.z + 1.1, 0.01]] : [[s.x + 2.5, s.z - 1, 0.01]];
  }
  const _v = new THREE.Vector3();
  function unseen(e) {
    const p = S.api.player, d = Math.hypot(p.x - e.x, p.z - e.z); if (d > 30) return true; if (d < 5) return false;
    _v.set(e.x, e.y + 0.8, e.z).project(S.api.camera()); return _v.z > 1 || Math.abs(_v.x) > 1.15 || Math.abs(_v.y) > 1.2;
  }
  function gates(dt) {
    for (const g of S.api.maps.out.stallGates || []) {
      const s = g.userData.stall, open = S.api.ents.some((e) => e.kind === "npc" && e.map === "out" && e.speed > 0 && Math.abs(e.x - s.x - 1.3) < 1.3 && Math.abs(e.z - s.z + 1) < 0.7), to = open ? -1.75 : 0;
      if (g.rotation.y !== to) { const k = g.rotation.y + (to - g.rotation.y) * (1 - Math.exp(-dt * 7)); g.rotation.y = Math.abs(to - k) < 0.005 ? to : k; }
    }
  }

  function sort(now) { for (const e of people()) { if (wantsHome(e)) { if (!e.nWait || e.nWait < S.api.t) home(e, now); } else if (e.night) wake(e, now); } }
  function watchman(on, now) {
    const A = S.api;
    if (now && S.watch && !on) S.watchNow = true;
    if (on && !S.watch) {
      const e = S.H.person({ name: "Watchman", look: { ...S.H.look("villager1", 6), robe: "#4a4a5e" }, x: 48, z: 33, walk: 1.1, greet: ["Peace be with you.", "All is quiet."],
        route: [[48, 32.6, 5], [55.5, 38, 0], [62.6, 40.4, 4], [63.5, 45.5, 5], [54.0, 44.4, 0], [48, 46.4, 4], [41, 38.4, 0], [34.5, 38.3, 4], [41, 38.4, 0], [44.4, 33.2, 0]],
        talk: ["Shalom, Mary. You're awake late. I walk the lanes while the village sleeps.", "Isaiah wrote, \"Watchman, what of the night? The watchman said, The morning cometh\" (Isaiah 21:11-12). So it does, every time."] });
      // his clay lamp: a small flame and its glow, held in front of him (no real light, so the picture never has to be rebuilt)
      const g = new THREE.Group(), clay = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), VG.mat("clay")); clay.scale.set(1.2, 0.55, 0.9); g.add(clay);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshBasicMaterial({ color: "#ffd27a" })); fl.scale.y = 1.7; fl.position.set(0, 0.11, 0.08); g.add(fl);
      const glow = S.H.glowSprite(2.6, "255,180,90", 0.6); glow.position.set(0, 0.12, 0.1); g.add(glow);
      g.position.set(-0.3, Blocky.HEAD_TOP * 0.55, 0.42); e.c.rig.add(g);
      const pose = e.carryPose; e.carryPose = (o) => { pose(o); o.c.arms[1].rotation.x = -1.0; o.c.arms[1].rotation.z = 0; };
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: poolTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5, fog: false }));
      A.maps.out.group.add(pool); S.watch = { e, pool, fl, glow };
    } else if (!on && S.watch) {
      const w = S.watch, p = A.player; if (A.cur.id === "out" && Math.hypot(p.x - w.e.x, p.z - w.e.z) < 20 && !S.sleeping && !S.watchNow) { S.watchEnd = true; return; }          // he stays until she's out of sight
      if (w.pool.parent) w.pool.parent.remove(w.pool); A.removeEnt(w.e); S.watch = null; S.watchEnd = S.watchNow = false;
    }
  }
  let _pool = null;
  function poolTex() { if (_pool) return _pool; const cv = document.createElement("canvas"); cv.width = cv.height = 128; const g = cv.getContext("2d"), gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "rgba(255,190,110,1)"); gr.addColorStop(0.4, "rgba(255,170,90,.4)"); gr.addColorStop(1, "rgba(255,160,80,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return (_pool = new THREE.CanvasTexture(cv)); }
  function hens() { for (const e of S.api.ents) if (e.akind === "chicken") { if (asleep()) { if (e.map === "out") { e.roost = [e.x, e.z]; hide(e); } } else if (e.roost) { show(e); S.api.place(e, "out", e.roost[0], e.roost[1], 0); e.roost = null; } } }

  // ---------------------------------------------------------------- the hour changes
  function changed(p, was, o) {
    const now = !!o.now, night = p === "night"; if (!S) return;
    for (const m of [...S.covers, ...S.panes, ...S.extras]) m.visible = night;
    dress(night);
    hens();
    if (!now) S.api.areaBanner(VGClock.now().name, VGClock.now().sub);
    if (p === "morning" && was === "night" && S.H.morning) S.H.morning();
    S.check = now ? 0 : 0.2; if (now) S.late = true;          // the rest waits until the day's own routine has moved people (rhythm)
  }
  // daylight in a room's doorway (js/vg-first.js) turns to night
  function dress(night) { for (const id of ["mary", ...QUIET]) { const m = S.api.maps[id]; if (m && m.shell) m.shell.traverse((n) => { if (n.isPointLight) n.intensity = night ? 0.6 : 5; else if (n.isMesh && n.material.isMeshBasicMaterial) n.material.color.set(night ? "#27325e" : "#fff1d0"); }); } }
  // everyone at once where the hour has them: a saved game opens, or Mary wakes
  function settle() { if (!S) return; const p = VGClock.now().phase; for (const m of [...S.covers, ...S.panes, ...S.extras]) m.visible = p === "night"; hens(); sort(true); watchman(asleep(), true); S.late = false; }
  function update(dt) {
    if (!S) return; const A = S.api;
    if (A.cur && A.cur.id === "out") gates(dt);
    if (S.watch) { const w = S.watch, e = w.e, f = 0.9 + 0.06 * Math.sin(A.t * 11) + 0.04 * Math.sin(A.t * 6.1); w.pool.position.set(e.x + Math.sin(e.turn) * 0.4, e.y + 0.05, e.z + Math.cos(e.turn) * 0.4); w.pool.visible = !e._culled; w.pool.material.opacity = 0.5 * f; w.fl.scale.y = 1.7 * f; }
    // sleepers breathe, and now and then a "z" drifts up
    if (A.cur && QUIET.includes(A.cur.id) && asleep()) {
      const l = A.ents.filter((e) => e.map === A.cur.id && e.night && e.night.at === "bed");
      for (const e of l) if (e.night.cloth) e.night.cloth.scale.y = e.night.cloth.userData.k *  (1 + 0.05 * Math.sin(A.t * 1.5 + e.seed));
      S.z -= dt; if (S.z < 0 && l.length) { S.z = 1.6 + rnd(); const e = l[(rnd() * l.length) | 0]; zzz(e.mesh.position.x + 0.1, e.mesh.position.y + 0.55, e.z - 0.75); }
    }
    S.check -= dt; if (S.check > 0) return; S.check = 0.4;
    dress(asleep()); if (S.sleeping) return;
    sort(!!S.late); S.late = false; if (asleep() !== !!S.watch || S.watchEnd) watchman(asleep());
  }
  function zzz(x, y, z) { const A = S.api, el = document.createElement("div"), sp = A.toScreen(x, y, z); el.className = "vg-zzz"; el.textContent = "z"; el.style.left = sp.x + "px"; el.style.top = sp.y + "px"; A.ui.screen.insertBefore(el, A.ui.fade); setTimeout(() => el.remove(), 2300); }
  // while people sleep, their things aren't Mary's to use
  function spotOK(s) { return !(asleep() && !s.bed && S.api.cur && QUIET.includes(S.api.cur.id)); }

  // ---------------------------------------------------------------- Mary's bed
  const TO = { noon: ["Until midday", "midday"], dusk: ["Until evening", "evening"], night: ["Until night", "night"], morning: ["Until morning", "morning"] };
  function askSleep() {
    const A = S.api, why = S.H.busy(); if (why) { A.flash(why); return; }
    const P = VGClock.PHASES, at = P.indexOf(VGClock.now().phase), next = Object.keys(TO).filter((k) => k !== VGClock.now().phase).sort((a, b) => ((P.indexOf(a) - at + 6) % 6) - ((P.indexOf(b) - at + 6) % 6));
    A.ask("Lie down and rest?", asleep() ? "It is night, and the village is asleep." : "The day goes on while Mary rests. Your chores stay as you left them.", { no: "Not now", choices: next.map((k) => ({ label: TO[k][0], fn: () => sleep(k) })) });
  }
  async function sleep(to) {
    const A = S.api, p = A.player, m = p.mesh, room = A.maps.mary, over = to === "morning" || VGClock.now().night; if (S.sleeping) return;
    S.sleeping = true; A.lock(true); const cloth = blanket(1, "shawl_slatestriped");
    try {
      await A.walkTo(p, MY_BED.x + 0.62, MY_BED.z + 0.5, 1.8, 2500);
      p.speed = 0; p.turn = p.face = -Math.PI / 2; await A.wait(250);
      p.pose = 2; p.ghost = true; const a = m.position.clone(), b = { x: MY_BED.x, y: 0.56 + 0.1, z: MY_BED.z + 0.62 };
      m.rotation.order = "YXZ"; limp(p);
      await A.tween(900, (u) => { m.position.set(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.z + (b.z - a.z) * u); m.rotation.set(-Math.PI / 2 * u, -Math.PI / 2 * (1 - u), 0); });
      tuck(cloth, MY_BED.x, 0.56, MY_BED.z, 1); room.group.add(cloth);
      Sound.sfx("lamp"); await A.tween(700, (u) => { room.lampOff = u > 0.6; });
      for (let i = 0; i < 2; i++) { zzz(MY_BED.x + 0.1, 1.2, MY_BED.z - 0.7); await A.wait(750); }
      await A.fade(true, 900);
      VGClock.go(to, { now: true }); room.lampOff = to !== "night";
      if (S.H.settle) S.H.settle(); settle();
      await A.wait(700); await A.fade(false, 1100); await A.wait(500);
      room.group.remove(cloth);
      await A.tween(800, (u) => { const k = 1 - u; m.position.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k); m.rotation.set(-Math.PI / 2 * k, Math.PI / 2 * u, 0); });
    } catch (e) { console.warn("sleep", e); }
    finally {
      if (cloth.parent) cloth.parent.remove(cloth); room.lampOff = false; m.rotation.order = "XYZ"; m.rotation.set(0, Math.PI / 2, 0); p.pose = false; p.ghost = false;
      A.place(p, "mary", MY_BED.x + 0.62, MY_BED.z + 0.5, Math.PI / 2); S.sleeping = false; A.fade(false, 200); A.lock(false);
    }
    const c = VGClock.now();
    // a psalm Mary would have known (Psalm 4:8, KJV)
    A.hourCard({ kicker: over ? "Mary slept until" : "Mary rested until", title: c.name, sub: over ? "“I will both lay me down in peace, and sleep: for thou, LORD, only makest me dwell in safety.” Psalm 4:8" : c.sub });
  }

  return { install, teardown, update, settle, asleep, spotOK, sleep, get sleeping() { return !!S && S.sleeping; }, S: () => S, BEDS };
})();
