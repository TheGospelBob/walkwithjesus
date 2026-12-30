// The vineyard watchtower on the upper terrace: a secret (Bobby's pick "C", 2026-12-13).
// A stone table by the door has four hollows. The first stone already reads "fenced it". Find the other three
// phrases of Isaiah 5:2 around the terraces and set them in the order of the verse, and the door swings open.
// Inside: the empty harvest watchman's room (it's spring, so nobody keeps watch yet), a page with the vineyard
// song, and a ladder to the lookout, where the watchman's view shows where the hidden anemones still grow.
// Invented for the game except the KJV verses (Isaiah 5:1-2, Habakkuk 2:1).
//   VGTower.install(api, { loadV, saveV, flowersLeft })   once per run of Mary's day
//   VGTower.update(dt, api)                                every frame
//   VGTower.teardown(api)
const VGTower = (() => {
  const TW = { x: 73, z: 3, w: 2.6, y: 2 }, DOOR = { x: 73, z: TW.z + TW.w / 2 };
  const TABLE = { x: 75.1, z: 4.9, y: 2, top: 2.7 };
  const PHRASES = ["fenced it", "gathered out the stones thereof", "planted it with the choicest vine", "built a tower in the midst of it"];
  // where each stone lies (0 starts on the table). y is the ground under it.
  // (2026-12-13 fix, Bobby: the vineyard stone sat in a gap too narrow to walk and hidden by the leaves, and the one by the
  // back rocks was inside the rocks' blockers. Both now lie in the open.)
  const SPOTS = [null, { x: 58, z: 4.6, y: 2.62, ry: 0.4, cairn: true }, { x: 51.0, z: 10.6, y: 1, ry: 0.2 }, { x: 61.0, z: 3.6, y: 2, ry: 0.9 }];
  const ISA = { title: "A song of the vineyard", text: "Now will I sing to my wellbeloved a song of my beloved touching his vineyard. My wellbeloved hath a vineyard in a very fruitful hill: And he fenced it, and gathered out the stones thereof, and planted it with the choicest vine, and built a tower in the midst of it, and also made a winepress therein.", tag: "Isaiah 5:1-2 (KJV)" };
  const HAB = "“I will stand upon my watch, and set me upon the tower” (Habakkuk 2:1)";
  const ROOM = { w: 3.8, d: 3.8 };
  let H = null, S = null;

  let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  function rock(mat, x, y, z, r, sx = 1, sy = 1, sz = 1, seed = 7) {
    sd = seed;
    const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + 0.16 * Math.sin(v.x * 5.1 + v.y * 3.3) * Math.cos(v.z * 4.7 + v.y * 2.1) + (rnd() - 0.5) * 0.06; v.multiplyScalar(n); p.setXYZ(i, v.x * sx, v.y * sy, v.z * sz); }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
  }
  const box = (mat, x0, y0, z0, x1, y1, z1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; return m; };

  // a flat stone with its words cut into the top
  function tablet(txt) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 140; const g = c.getContext("2d");
    g.fillStyle = "#cdb794"; g.fillRect(0, 0, 256, 140); g.strokeStyle = "#a89070"; g.lineWidth = 6; g.strokeRect(4, 4, 248, 132);
    g.fillStyle = "#4a3020"; g.textAlign = "center"; const w = txt.split(" "), mid = Math.ceil(w.length / 2), l1 = w.slice(0, mid).join(" "), l2 = w.slice(mid).join(" ");
    let fs = 34; g.font = `bold ${fs}px Georgia, serif`; while (Math.max(g.measureText(l1).width, g.measureText(l2).width) > 232 && fs > 18) { fs -= 2; g.font = `bold ${fs}px Georgia, serif`; }
    if (l2) { g.fillText(l1, 128, 62); g.fillText(l2, 128, 62 + fs + 4); } else g.fillText(l1, 128, 82);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const st = VG.mat("stone"), mats = [st, st, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), st, st, st];
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.36), mats); m.castShadow = m.receiveShadow = true; return m;
  }
  function save(fn) { H.saveV("tower", (v) => { v.tower = v.tower || {}; fn(v.tower); }); }

  // ---------------------------------------------------------------- outside: the table, the stones, the door, the cairn
  function buildOutside(api) {
    const out = api.maps.out; if (out.tower) return out.tower;
    const g = new THREE.Group(), st = VG.mat("stone"), rk = VG.mat("rock"), wd = VG.mat("wood"), wdD = VG.mat("woodD");
    // the low stone table with four hollows
    g.add(box(st, TABLE.x - 0.7, TABLE.y, TABLE.z - 0.4, TABLE.x + 0.7, TABLE.top, TABLE.z + 0.4));
    const slots = [];
    for (let i = 0; i < 4; i++) { const sx = TABLE.x - 0.51 + i * 0.34; g.add(box(VG.mat("dark"), sx - 0.14, TABLE.top, TABLE.z - 0.19, sx + 0.14, TABLE.top + 0.005, TABLE.z + 0.19)); slots.push(sx); }
    // the door: planks on a hinge at its west edge (it swings outward, against the wall)
    const door = new THREE.Group(); door.position.set(DOOR.x - 0.42, TW.y, DOOR.z + 0.03);
    for (let i = 0; i < 4; i++) { const pl = box(i % 2 ? wd : wdD, i * 0.21, 0, -0.04, i * 0.21 + 0.2, 1.48, 0.04); door.add(pl); }
    door.add(box(wdD, 0, 0.3, 0.04, 0.84, 0.4, 0.08)); door.add(box(wdD, 0, 1.05, 0.04, 0.84, 1.15, 0.08));
    g.add(door);
    // a low wooden rail round the lookout on top
    const R = TW.w / 2 + 0.15, top = 5.5;
    for (const [x0, z0, x1, z1] of [[-R, -R, R, -R + 0.08], [-R, -R, -R + 0.08, R], [R - 0.08, -R, R, R], [-R, R - 0.08, R, R]]) g.add(box(wd, TW.x + x0, top + 0.45, TW.z + z0, TW.x + x1, top + 0.53, TW.z + z1));
    for (const [x, z] of [[-R, -R], [R, -R], [-R, R], [R, R], [0, -R], [0, R], [-R, 0], [R, 0]]) g.add(box(wd, TW.x + x - 0.05 + (x > 0 ? -0.03 : x < 0 ? 0.03 : 0), top, TW.z + z - 0.05 + (z > 0 ? -0.03 : z < 0 ? 0.03 : 0), TW.x + x + 0.05, top + 0.53, TW.z + z + 0.05));
    // the gathered stones: a clearance heap on the upper terrace (Isaiah 5:2), with one flat stone on top
    sd = 3; const cp = SPOTS[1];
    for (let i = 0; i < 9; i++) { const a = i * 0.7, r = i < 6 ? 0.45 : 0.15; g.add(rock(rk, cp.x + Math.cos(a) * r, 2 + (i < 6 ? 0.18 : 0.42), cp.z + Math.sin(a) * r, i < 6 ? 0.3 : 0.26, 1, 0.75, 1, 40 + i)); }
    // the stones themselves
    const stones = PHRASES.map((p) => { const m = tablet(p); g.add(m); return m; });
    out.group.add(g);
    out.tower = { g, door, stones, slots };
    return out.tower;
  }

  // ---------------------------------------------------------------- inside: the watchman's room
  function buildRoom(api) {
    if (api.maps.tower) return api.maps.tower;
    const { w, d } = ROOM, h = 3.3;
    const m = VG.addMap({ id: "tower", interior: true, title: "The watchtower", sub: "Empty until the harvest", grid: VG.Grid(-1, -1, w + 2, d + 3) });
    const g = m.grid, G = m.group, st = VG.mat("stone"), wd = VG.mat("wood"), fl = VG.mat("floor");
    g.rect(-1, -1, w + 1, d + 2, VG.SOLID); g.rect(0, 0, w, d + 1.2, 0);
    G.add(box(fl, 0, -0.3, 0, w, 0, d));
    // thick stone walls (cut away at the front so the room shows)
    const cap = (x0, z0, x1, z1, hh) => G.add(box(VG.mat("woodD"), x0 - 0.02, hh, z0 - 0.02, x1 + 0.02, hh + 0.12, z1 + 0.02));
    G.add(box(st, -0.35, -0.3, -0.35, w + 0.35, h, 0)); cap(-0.35, -0.35, w + 0.35, 0, h);
    G.add(box(st, -0.35, -0.3, 0, 0, h, d + 0.35)); cap(-0.35, 0, 0, d + 0.35, h);
    G.add(box(st, w, -0.3, 0, w + 0.35, h, d + 0.35)); cap(w, 0, w + 0.35, d + 0.35, h);
    const dx = w / 2, fh = 0.5;
    g.rect(0, d, dx - 0.6, d + 1.3, VG.SOLID); g.rect(dx + 0.6, d, w, d + 1.3, VG.SOLID);
    G.add(box(st, 0, -0.3, d, dx - 0.6, fh, d + 0.35)); cap(0, d, dx - 0.6, d + 0.35, fh);
    G.add(box(st, dx + 0.6, -0.3, d, w, fh, d + 0.35)); cap(dx + 0.6, d, w, d + 0.35, fh);
    G.add(box(st, dx - 0.6, -0.3, d, dx + 0.6, 0.04, d + 0.5));
    // a slit window of daylight, the beams, and the hatch above the ladder
    G.add(box(VG.mat("glow"), w * 0.7 - 0.1, 1.6, 0.0, w * 0.7 + 0.1, 2.5, 0.03));
    for (const bz of [0.9, 2.1, 3.3]) G.add(box(wd, 0, h - 0.25, bz - 0.1, w, h - 0.05, bz + 0.1));
    G.add(box(new THREE.MeshBasicMaterial({ color: "#fff2c8" }), 0.4, h - 0.02, 0.25, 1.2, h, 1.0));
    // the ladder: two poles and lashed rungs, every one reachable from the floor
    for (const lx of [0.45, 1.15]) G.add(box(wd, lx - 0.05, 0, 0.55, lx + 0.05, h, 0.65));
    for (let y = 0.35; y < h - 0.2; y += 0.42) G.add(box(wd, 0.45, y, 0.56, 1.15, y + 0.06, 0.64));
    g.rect(0.3, 0.4, 1.3, 0.8, VG.SOLID);
    // the watchman's things: straw bedding, a water jar, his cloak on a peg, and the stone shelf with the page
    G.add(box(VG.mat("straw"), w - 1.3, 0, d - 1.5, w - 0.1, 0.16, d - 0.2)); G.add(box(VG.mat("clothB"), w - 1.1, 0.16, d - 1.0, w - 0.3, 0.22, d - 0.4));
    const jar = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), VG.mat("clay")); jar.scale.set(1, 1.3, 1); jar.position.set(w - 0.35, 0.36, 0.35); jar.castShadow = true; G.add(jar);
    G.add(box(VG.mat("clayL"), w - 0.47, 0.7, 0.23, w - 0.23, 0.78, 0.47)); g.rect(w - 0.7, 0, w, 0.7, VG.SOLID);
    G.add(box(wd, w - 0.04, 2.0, 1.55, w, 2.06, 1.85)); G.add(box(VG.mat("clothB"), w - 0.1, 1.1, 1.45, w - 0.03, 2.0, 1.95));
    G.add(box(st, 0, 1.15, d - 2.2, 0.38, 1.25, d - 1.2));
    const page = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), new THREE.MeshStandardMaterial({ color: "#f6ecd0", emissive: "#ffe8b0", emissiveIntensity: 0.5, side: THREE.DoubleSide }));
    page.rotation.x = -Math.PI / 2; page.rotation.z = 0.25; page.position.set(0.22, 1.27, d - 1.7); G.add(page); m.page = page;
    // light: the hatch above, the window, and a soft glow on the page
    const L1 = new THREE.PointLight("#ffd8a0", 5, 7, 1.6); L1.position.set(0.8, h - 0.4, 0.8); G.add(L1);
    const L2 = new THREE.PointLight("#ffe0b0", 2.5, 5, 1.5); L2.position.set(w * 0.7, 2.0, 0.5); G.add(L2);
    const L3 = new THREE.PointLight("#fff0c0", 1.6, 2.4, 1.5); L3.position.set(0.5, 1.7, d - 1.7); G.add(L3); m.pageLight = L3;
    m.exits = [{ x0: dx - 0.6, x1: dx + 0.6, z0: d + 0.35, z1: d + 3, to: { map: "out", x: DOOR.x, z: DOOR.z + 1.0, face: 0 } }];
    m.cam = { fixed: [w / 2, d / 2 + 0.3] };
    m.lightName = () => (api.state.night ? "interiorNight" : "interior");
    return m;
  }

  // ---------------------------------------------------------------- the stones: picked up into Mary's satchel, set at the table
  function layStone(i) {
    const m = S.out.stones[i];
    m.visible = !S.bag.has(i);
    if (S.placed > i || i === 0) { m.scale.setScalar(0.42); m.position.set(S.out.slots[i], TABLE.top + 0.03, TABLE.z); m.rotation.set(0, Math.PI / 2, 0); }
    else { const s = SPOTS[i]; m.scale.setScalar(1); m.position.set(s.x, s.y + 0.06, s.z); m.rotation.set(0, s.ry, 0); }
  }
  function progress() { return `${S.placed} of 4 stones set`; }
  function task(api, silent) {
    if (S.open) return;
    api.quest("tower", { title: "The watchtower door", step: `Find the stones of Isaiah 5:2 and set them in order on the table by the door (${progress()}).`, at: { map: "out", x: TABLE.x, z: TABLE.z }, silent });
  }
  function keep() { save((t) => { t.placed = S.placed; t.bag = [...S.bag]; }); }

  function pick(api, i) {
    if (S.bag.has(i) || S.busy) return;
    S.bag.add(i); layStone(i); keep(); Sound.sfx("catch");
    api.flash(`A flat stone with words cut in it: “…${PHRASES[i]}”. Into your satchel it goes.`, 3.4);
    task(api);
  }
  // which stone comes next? (a real choice: the signpost below the tower quotes the verse)
  function choose(api) {
    if (S.busy) return;
    const so = "And he " + PHRASES.slice(1, S.placed).reduce((a, p) => a + ", and " + p, PHRASES[0]) + ", and …";
    const opts = [...S.bag].sort((a, b) => a - b);
    api.end({ title: "Which stone comes next?", sub: so, html: "", buttons: [
      ...opts.map((i) => ({ label: "…" + PHRASES[i], fn: () => place(api, i) })),
      { label: "Not yet", fn: () => {} },
    ] });
  }
  async function place(api, i) {
    if (i !== S.placed) { Sound.sfx("denied"); api.flash("That doesn't read right yet. The watchtower signpost quotes the verse.", 4); return; }
    S.busy = true; S.bag.delete(i); S.placed++; layStone(i); keep(); Sound.sfx("chime");
    if (S.placed < 4) { api.flash(`“…and ${PHRASES[i]}”. It fits! (${progress()})`, 3); task(api); S.busy = false; return; }
    // the last one: the verse is whole and the door opens
    api.lock(true);
    try {
    await api.wait(500);
    await new Promise((r) => api.showNote(ISA, r));
    try { Sound.sfx("rumble"); } catch (e) { /* */ }
    await api.wait(250);
    try { Sound.sfx("door"); } catch (e) { /* */ }
    const door = S.out.door;
    await api.tween(900, (u) => (door.rotation.y = -1.6 * u));
    } finally { api.lock(false); S.busy = false; S.out.door.rotation.y = -1.6; }          // the verse is whole: the door stands open whatever happened
    S.open = true; save((t) => { t.open = true; t.placed = 4; t.bag = []; });
    api.questDone("tower");
    api.flash("The watchtower door creaks open.", 3);
    // the badge comes with opening the door (Bobby 2026-12-15: unlocking the tower gave no badge)
    setTimeout(() => api.badge("tower"), 1200);
  }
  function readTable(api) {
    api.showNote({ title: "A stone table", text: `Four hollows are cut into the top. The first stone is already set: “And he fenced it…”. ${S.placed > 1 ? "You've set " + (S.placed - 1) + " more. " : ""}Other flat stones with words cut in them must be lying somewhere on the terraces.`, tag: "Isaiah 5:2 is the vinedresser's verse" }, () => task(api));
  }

  // ---------------------------------------------------------------- inside: the page and the lookout
  function readPage(api) {
    api.showNote({ ...ISA, title: "A page by the watchman's bed" }, () => {
      if (S.paged) return;
      S.paged = true; save((t) => (t.page = true));
      api.badge("tower");
      setTimeout(() => api.addCoins(3, "The watchman's tower"), 700);
    });
  }
  async function lookout(api) {
    if (S.busy) return; S.busy = true; api.lock(true);
    const p = api.player, first = !S.view; let pins = [], left = [];
    try {
    await api.fade(true, 380);
    api.gotoMap("out", TW.x + 0.2, TW.z + 0.4, Math.PI); p.y = 5.5; p.camY = null;
    left = H.flowersLeft();
    // a soft red glow standing over each hidden anemone, seen from the top of the tower
    pins = left.map(([x, z]) => {
      const y = api.maps.out.grid.maxAt(x, z, 0.1), sp = new THREE.Sprite(flowerSprite());
      sp.scale.set(2.6, 2.6, 1); sp.position.set(x, (y > 50 ? 0 : y) + 2.2, z); sp.renderOrder = 5; api.maps.out.group.add(sp); return sp;
    });
    api.cine({ x: 71.8, y: 5.4, z: 4.2, ox: -0.5, oy: 7.5, oz: 10.5 });
    await api.fade(false, 500);
    await api.wait(400);
    await new Promise((r) => api.say([{ who: "Mary", text: "You can see all of Nazareth from up here." }, { who: "Mary", text: HAB }], r, { speakers: { Mary: p } }));
    S.view = true; save((t) => (t.view = true));
    if (left.length) api.flash(`Watchman's view: from up here you spot ${left.length} red anemone${left.length > 1 ? "s" : ""} you haven't found. They're marked on your map now.`, 4.5);
    else api.flash("Watchman's view: you've already found every anemone. Well watched!", 4);
    await api.wait(2600);
    await api.fade(true, 380);
    } finally {
    pins.forEach((c) => { c.parent && c.parent.remove(c); });
    api.cine(null);
    // down in the middle of the room, out of reach of both the ladder and the page: back at the ladder's foot the same
    // button climbed again or opened the page, over and over (Bobby, 2026-12-20)
    api.gotoMap("tower", ROOM.w / 2 + 0.2, ROOM.d / 2 + 0.4, 0);
    await api.fade(false, 380);
    api.lock(false); S.busy = false;
    }
    if (first && left.length && api.openMap) api.openMap();          // the map with the flowers on it, once; after that it's one button away
  }

  // a red anemone in a soft glow, floating over a hidden flower during the watchman's view
  let flowerMat = null;
  function flowerSprite() {
    if (flowerMat) return flowerMat;
    const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
    const gr = g.createRadialGradient(64, 64, 8, 64, 64, 62); gr.addColorStop(0, "rgba(255,240,200,.95)"); gr.addColorStop(0.5, "rgba(255,200,150,.55)"); gr.addColorStop(1, "rgba(255,180,120,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#d8282e"; g.strokeStyle = "#6a1010"; g.lineWidth = 3;
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; g.beginPath(); g.arc(64 + Math.cos(a) * 17, 64 + Math.sin(a) * 17, 15, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = "#2a1414"; g.beginPath(); g.arc(64, 64, 9, 0, 7); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    flowerMat = new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false });
    return flowerMat;
  }

  // ---------------------------------------------------------------- install / update
  function install(api, hooks) {
    H = hooks; const v = H.loadV().tower || {};
    S = { placed: Math.max(1, v.placed || 1), open: !!v.open, paged: !!v.page, view: !!v.view, bag: new Set(v.bag || []), busy: false };
    if (S.open) S.placed = 4;
    S.out = buildOutside(api);
    const room = buildRoom(api);
    PHRASES.forEach((_, i) => layStone(i));
    S.out.door.rotation.y = S.open ? -1.6 : 0;
    room.page.visible = true;
    api.addSolid({ id: "tower-table", map: "out", x: TABLE.x - 0.35, z: TABLE.z, r: 0.45 });
    api.addSolid({ id: "tower-table2", map: "out", x: TABLE.x + 0.35, z: TABLE.z, r: 0.45 });
    api.addSolid({ id: "tower-cairn", map: "out", x: SPOTS[1].x, z: SPOTS[1].z, r: 0.62 });
    // spots and the door (maps are kept between runs, so last run's go first)
    const out = api.maps.out, mary = () => api.player.name === "Mary";
    out.spots = out.spots.filter((s) => !s.tower); out.doors = out.doors.filter((d) => !d.tower); room.spots = room.spots.filter((s) => !s.tower);
    for (let i = 1; i < 4; i++) { const s = SPOTS[i]; out.spots.push({ tower: true, x: s.x, z: s.z + (s.dz != null ? s.dz : s.cairn ? 0.75 : 0.35), y: s.cairn ? 2 : s.y, r: 1.1, label: s.cairn ? "Take the stone" : "Pick up", prio: 2, when: () => mary() && !S.open && !S.bag.has(i) && S.placed <= i, act: () => pick(api, i) }); }
    out.spots.push({ tower: true, x: TABLE.x, z: TABLE.z + 0.75, y: TABLE.y, r: 1.2, label: "Set a stone", prio: 3, when: () => mary() && !S.open && S.bag.size > 0, act: () => choose(api) });
    out.spots.push({ tower: true, x: TABLE.x, z: TABLE.z + 0.75, y: TABLE.y, r: 1.2, label: "Look", prio: 1, when: () => mary() && !S.open && S.bag.size === 0, act: () => readTable(api) });
    out.doors.push({ tower: true, x: DOOR.x, z: DOOR.z, y: TW.y, face: Math.PI, label: "Go in", r: 1.2,
      locked: () => (S.open ? null : "The door won't budge. There's a stone table beside it with four hollows."),
      onTry: () => { if (!S.open) task(api); },
      to: { map: "tower", x: ROOM.w / 2, z: ROOM.d - 0.3, face: Math.PI } });
    room.spots.push({ tower: true, x: 0.5, z: ROOM.d - 1.7, r: 1.0, label: "Read the page", prio: 2, act: () => readPage(api) });
    room.spots.push({ tower: true, x: 0.8, z: 1.1, r: 0.9, label: "Climb to the lookout", prio: 2, act: () => lookout(api) });
    if (S.placed > 1 && !S.open) task(api, true);
    // journals that opened the door before the badge came with it get it now
    if (S.open && api.hasBadge && !api.hasBadge("tower")) setTimeout(() => { if (S) api.badge("tower"); }, 4000);
  }
  function update(dt, api) {
    if (!S) return;
    const room = api.maps.tower; if (room && room.page && api.player.map === "tower") { const k = S.paged ? 0.15 : 0.5 + Math.sin(api.t * 3) * 0.2; room.page.material.emissiveIntensity = k; room.pageLight.intensity = S.paged ? 0.4 : 1.6; }
  }
  function teardown(api) {
    const out = api && api.maps.out; if (out) { out.spots = out.spots.filter((x) => !x.tower); out.doors = out.doors.filter((d) => !d.tower); }
    S = null;
  }
  // for the map: whether the watchman's view has been seen
  function viewed(v) { return !!(v && v.tower && v.tower.view); }
  return { install, update, teardown, viewed, TW };
})();
