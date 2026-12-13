// Gospel Bob's cave: a secret in the hill behind Mary's house (Bobby's idea, 2026-12-12).
// A fallen boulder hides a cave mouth in the north cliff. Push it aside, take a lamp in, follow a voice calling
// "Help... over here!", clear a rockfall, and find Gospel Bob, who came to see how the story begins and got stuck.
// He thanks Mary, prays for the player (Bobby's recorded prayer) and waves.
// All invented for the game except Psalm 119:105 (KJV). A boulder that fell, not a rolled tomb stone.
//   VGCave.install(api, { loadV, saveV, owned })   once per run of Mary's day (the maps are built once and kept)
//   VGCave.update(dt, api)                          every frame
//   VGCave.teardown(api)
const VGCave = (() => {
  const CX = 14.2, FZ = 1.55;                                   // the cave mouth in the north cliff, just west of Mary's house
  const B0 = { x: CX + 0.25, z: FZ + 0.9 }, B1 = { x: CX + 1.75, z: FZ + 1.25 };   // the boulder, before and after the push
  const PRAYER_VOICE = "data/audio/voice/gospelbob-prayer.mp3?v=1";
  const BOB = { x: 6, z: 1.35 }, PILES = [[5.0, 3.7], [6.0, 3.75], [7.0, 3.7]];
  const CALLS = ["Help… over here!", "Hello? Is someone there?", "Over here! Mind the rocks!"];
  const LINES = [
    "Shalom! I'm Gospel Bob. You found me!",
    "I came to see how the story begins, and I got stuck in a cave. Thank you for the light!",
    "“Thy word is a lamp unto my feet” (Psalm 119:105), and today so was yours.",
    "Let me pray for you before you go.",
  ];
  const AFTER = ["Thank you again, friend. I'll rest here a while.", "This is where the story begins. Go on, Mary's day isn't over yet!"];
  let H = null, S = null;                                       // hooks from the chapter; this run's state

  let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  // a lumpy clay rock (the same look as the cliff's own pieces)
  function rockGeo(r, seed) {
    sd = seed || 7;
    const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + 0.16 * Math.sin(v.x * 5.1 + v.y * 3.3) * Math.cos(v.z * 4.7 + v.y * 2.1) + (rnd() - 0.5) * 0.05; v.multiplyScalar(n); p.setXYZ(i, v.x, v.y, v.z); }
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.3 + uv.getX(i) * 0.22 * r, 0.3 + uv.getY(i) * 0.22 * r);
    g.computeVertexNormals(); return g;
  }
  function rock(mat, x, y, z, r, sx = 1, sy = 1, sz = 1, seed) {
    const m = new THREE.Mesh(rockGeo(r, seed), mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
  }
  // the cliff's own material, so the new rocks match the hill around them
  function cliffMat(api) {
    let best = 1e9, mat = VG.mat("rock");
    api.maps.out.group.traverse((o) => {
      if (!o.isMesh || !o.material || Array.isArray(o.material) || !o.material.map) return;
      const box = new THREE.Box3().setFromObject(o); if (box.max.y < 1.2) return;
      const w = new THREE.Vector3(); o.getWorldPosition(w);
      const d = Math.abs(box.max.z - FZ) + Math.abs(w.x - CX) * 0.05;
      if (box.min.z < FZ + 0.5 && box.max.x > CX - 3 && box.min.x < CX + 3 && d < best) { best = d; mat = o.material; }
    });
    return mat;
  }

  // ---------------------------------------------------------------- outside: the mouth, rubble and the boulder (built once)
  function buildMouth(api) {
    const out = api.maps.out; if (out.cave) return out.cave;
    const g = new THREE.Group(), mat = cliffMat(api);
    const arch = (w, h, col, dz) => {
      const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(-w, h); s.absarc(0, h, w, Math.PI, 0, true); s.lineTo(w, 0); s.lineTo(-w, 0);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 24), new THREE.MeshBasicMaterial({ color: col })); m.position.set(CX, 0.02, FZ + dz); g.add(m);
    };
    arch(0.95, 0.9, 0x1a120c, 0.02); arch(0.6, 0.8, 0x050302, 0.03);
    g.add(rock(mat, CX - 1.15, 0.7, FZ + 0.25, 0.55, 0.8, 1.4, 0.7, 3));
    g.add(rock(mat, CX + 1.2, 0.6, FZ + 0.25, 0.6, 0.85, 1.2, 0.7, 5));
    g.add(rock(mat, CX, 2.0, FZ + 0.2, 0.6, 2.1, 0.55, 0.7, 9));
    sd = 11; for (let i = 0; i < 9; i++) { const x = CX - 1.4 + rnd() * 2.9, z = FZ + 0.9 + rnd() * 1.1, r = 0.12 + rnd() * 0.12; g.add(rock(mat, x, 0.08, z, r, 1, 0.7, 1, 20 + i)); }
    const boulder = rock(mat, B0.x, 0.68, B0.z, 0.72, 1.05, 0.95, 0.95, 31);
    g.add(boulder); out.group.add(g);
    out.cave = { g, boulder, mat };
    return out.cave;
  }

  // ---------------------------------------------------------------- inside: a winding cave, dark but for Mary's lamp
  const PATH = [[6, 14.8], [6, 10.8], [4.2, 9.2], [3.8, 7.4], [5.6, 6.0], [7.4, 5.4], [6, 4.6], [6, 1.7]], PR = 1.15, CH = { x: 6, z: 1.7, r: 1.5 };
  function segD(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }
  function openD(x, z) { let d = Math.hypot(x - CH.x, z - CH.z) - CH.r; for (let i = 1; i < PATH.length; i++) d = Math.min(d, segD(x, z, PATH[i - 1], PATH[i]) - PR); return d; }
  function buildCave(api, mat) {
    if (api.maps.cave) return api.maps.cave;
    if (!VG.LIGHT.cave) VG.LIGHT.cave = { sky: "#7478a0", ground: "#2a1e16", hemi: 0.5, sun: "#9aa0d0", sunI: 0.3, dir: [-6, 14, 9], bg: "#030204", fog: null, exp: 1.18 };
    const m = VG.addMap({ id: "cave", interior: true, title: "A cave in the hill", sub: "Someone is calling", grid: VG.Grid(-1, -1, 14, 17) });
    const g = m.grid;
    g.rect(-1, -1, 13, 16, (x, z) => (openD(x, z) < 0 ? 0 : VG.SOLID));
    // the floor: packed earth, darker than outside
    const floorMat = mat.clone(); floorMat.color = new THREE.Color("#8a7462");
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 17), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.set(6, 0, 7.5); floor.receiveShadow = true; m.group.add(floor);
    // rock walls: lumps all along the edge of the open floor, one shared shape, drawn as instances
    const geo = rockGeo(1, 41), spots = [];
    sd = 77;
    for (let z = -0.6; z < 15.6; z += 0.8) for (let x = -0.6; x < 12.6; x += 0.8) {
      const jx = x + (rnd() - 0.5) * 0.5, jz = z + (rnd() - 0.5) * 0.5, d = openD(jx, jz);
      if (d > 0.25 && d < 1.5) spots.push([jx, jz, d]);
    }
    const inst = new THREE.InstancedMesh(geo, mat, spots.length), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    spots.forEach(([x, z, d], i) => {
      const r = 0.55 + rnd() * 0.35, h = (d > 0.9 ? 1.6 : 1.0) + rnd() * 0.9;
      e.set((rnd() - 0.5) * 0.3, rnd() * 6.28, (rnd() - 0.5) * 0.3); q.setFromEuler(e);
      M4.compose(new THREE.Vector3(x, h * 0.35, z), q, new THREE.Vector3(r, h * 0.6, r)); inst.setMatrixAt(i, M4);
    });
    inst.castShadow = inst.receiveShadow = true; m.group.add(inst);
    // a few loose stones on the floor
    for (let i = 0; i < 14; i++) { const t = 1 + ((i * 0.53) % 1) * (PATH.length - 2), k = Math.floor(t), u = t - k, a = PATH[k], b = PATH[k + 1]; const x = a[0] + (b[0] - a[0]) * u + (rnd() - 0.5) * 1.6, z = a[1] + (b[1] - a[1]) * u + (rnd() - 0.5) * 1.6; if (openD(x, z) < -0.4) m.group.add(rock(mat, x, 0.04, z, 0.08 + rnd() * 0.1, 1, 0.6, 1, 50 + i)); }
    // a thin shaft of daylight through a crack above the back chamber, where Bob waited
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.0, 5, 20, 1, true), new THREE.MeshBasicMaterial({ color: "#cfe0ff", transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    shaft.position.set(BOB.x - 0.2, 2.5, BOB.z - 0.1); m.group.add(shaft);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.0, 28), new THREE.MeshBasicMaterial({ color: "#9ab0d8", transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(BOB.x - 0.2, 0.015, BOB.z - 0.1); m.group.add(pool);
    // the rockfall between the passage and Bob's chamber
    m.piles = PILES.map(([x, z], i) => {
      const p = new THREE.Group(); p.position.set(x, 0, z);
      p.add(rock(mat, 0, 0.3, 0, 0.42, 1.1, 0.8, 1, 60 + i)); p.add(rock(mat, -0.25, 0.15, 0.22, 0.25, 1, 0.8, 1, 63 + i)); p.add(rock(mat, 0.26, 0.6, -0.05, 0.22, 1, 0.9, 1, 66 + i));
      m.group.add(p); return p;
    });
    // Mary's lamp lights the cave (one point light, like a room's lamp)
    const lamp = new THREE.PointLight("#ffb860", 0, 10, 1.3); lamp.position.set(6, 1.4, 12); m.group.add(lamp); m.lamp = lamp;
    m.exits = [{ x0: 5, x1: 7, z0: 13.7, z1: 16, to: { map: "out", x: CX, z: FZ + 1.55, face: 0 } }];
    m.cam = {};
    m.camBounds = { x0: 3, x1: 9, z0: 2.4, z1: 10.6 };
    m.lightName = () => "cave";
    return m;
  }

  // the clay lamp in Mary's right hand (and its light)
  function lampMesh() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), VG.mat("clay")); body.scale.set(1.5, 0.6, 1); g.add(body);
    const spout = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.05), VG.mat("clay")); spout.position.set(0.1, 0.01, 0); g.add(spout);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.08, 8), new THREE.MeshBasicMaterial({ color: "#ffd070" })); flame.position.set(0.12, 0.06, 0); g.add(flame); g.userData.flame = flame;
    return g;
  }
  function holdLamp(p) {
    if (S.lampOn === p.c) return;
    const bone = p.c && p.c.bones && (p.c.bones["hand.R"] || p.c.bones.handR);
    const l = S.lampG || (S.lampG = lampMesh());
    if (bone) { bone.updateWorldMatrix(true, false); const s = new THREE.Vector3(); bone.getWorldScale(s); l.scale.setScalar(1 / (s.x || 1)); l.position.set(0, 0.08 / (s.x || 1), 0.04 / (s.x || 1)); l.rotation.set(0, 0, 0); bone.add(l); }
    else { l.scale.setScalar(1); l.position.set(0.32, 0.8, 0.2); p.mesh.add(l); }
    S.lampOn = p.c;
  }
  function dropLamp() { if (S && S.lampG && S.lampG.parent) S.lampG.parent.remove(S.lampG); if (S) S.lampOn = null; }

  // play one of Bob's own clips (Wave, Pray) in place of his idle; null goes back to the idle
  function bobClip(name, once) {
    const e = S.bob; if (!e || !e.c || !e.c.glb) return 0;
    const c = e.c; if (!c.idle0) c.idle0 = c.idle;
    if (c.idle !== c.idle0 && c.idle) { c.idle.stop(); }
    if (!name) { c.idle = c.idle0; return 0; }
    const clip = Figures.get("gospelbob").animations.find((a) => a.name === name); if (!clip) { c.idle = c.idle0; return 0; }
    const a = c.mixer.clipAction(clip); a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = !!once; a.play();
    c.idle0.setEffectiveWeight(0); c.idle = a;
    return clip.duration;
  }
  function playerName() { try { const j = typeof Journals !== "undefined" && Journals.active(); return j && j.name ? String(j.name) : ""; } catch (e) { return ""; } }
  function prayer() { return `Lord, thank you for walking with ${playerName() || "my friend"} today. As they follow the story of Jesus, light their path and keep them close to you. Amen.`; }

  function save(fn) { H.saveV("cave", (v) => { v.cave = v.cave || {}; fn(v.cave); }); }

  // ---------------------------------------------------------------- the push, the rockfall, the meeting
  async function push(api) {
    if (S.moved || S.busy) return; S.busy = true; api.lock(true);
    const p = api.player, bo = S.mouth.boulder;
    api.faceTo(p, B0.x, B0.z);
    try { Sound.sfx("haul"); } catch (e) { /* */ }
    await api.wait(350);
    try { Sound.sfx("rumble"); } catch (e) { /* */ }
    const r0 = bo.rotation.z;
    await api.tween(1500, (u) => { bo.position.x = B0.x + (B1.x - B0.x) * u; bo.position.z = B0.z + (B1.z - B0.z) * u; bo.rotation.z = r0 - u * 2.1; bo.position.y = 0.68 + Math.sin(u * Math.PI) * 0.05; });
    try { Sound.sfx("thud"); } catch (e) { /* */ }
    S.moved = true; save((c) => (c.moved = true));
    api.lock(false); S.busy = false;
    api.flash("The boulder rolls aside. There's a cave behind it!", 3.2);
  }
  function clearPile(api, i) {
    if (S.cleared[i] || S.busy) return;
    const pile = api.maps.cave.piles[i], from = pile.position.clone(), side = PILES[i][0] < 6 ? -1 : PILES[i][0] > 6 ? 1 : (i % 2 ? 1 : -1);
    S.cleared[i] = true; S.busy = true;
    try { Sound.sfx("haul"); } catch (e) { /* */ }
    api.faceTo(api.player, from.x, from.z);
    api.tween(700, (u) => { pile.position.set(from.x + side * 0.9 * u, -0.25 * u, from.z + 0.25 * u); pile.scale.setScalar(1 - 0.45 * u); }).then(() => {
      S.busy = false;
      const n = S.cleared.filter(Boolean).length;
      if (n < PILES.length) api.flash(`You move the stones aside (${n} of ${PILES.length}).`, 2.2);
      else meet(api);
    });
  }
  async function meet(api) {
    const bob = S.bob, p = api.player; if (!bob) return;
    S.busy = true; api.lock(true); S.calling = false;
    await api.wait(300);
    await api.walkTo(bob, BOB.x, 2.75, 1.3, 3000); api.faceTo(bob, p.x, p.z); api.faceTo(p, bob.x, bob.z);
    const who = "Gospel Bob", sp = { speakers: { [who]: bob, [p.name]: p } };
    bobClip("Wave", true);
    await new Promise((r) => api.say(LINES.map((text) => ({ who, text })), r, sp));
    bobClip("Pray", true);
    try { Narration.clip(PRAYER_VOICE); } catch (e) { /* no sound */ }
    await new Promise((r) => api.say([{ who, text: prayer() }], r, sp));
    const wave = bobClip("Wave", true);
    S.found = true; save((c) => { c.found = true; c.moved = true; });
    api.lock(false); S.busy = false;
    api.badge("cave");
    setTimeout(() => api.addCoins(5, "You found Gospel Bob"), 900);
    setTimeout(() => { if (S && S.bob === bob) bobClip(null); }, (wave || 3.5) * 1000);
    bob.talk = AFTER; bob.cycle = true;
  }

  // ---------------------------------------------------------------- install / update
  function install(api, hooks) {
    H = hooks; const v = H.loadV().cave || {};
    S = { moved: !!(v.moved || v.found), found: !!v.found, cleared: PILES.map(() => !!v.found), busy: false, bob: null, callT: 0, callI: 0, calling: !v.found };
    S.mouth = buildMouth(api);
    const cave = buildCave(api, S.mouth.mat);
    // the boulder where it was left
    const B = S.moved ? B1 : B0; S.mouth.boulder.position.set(B.x, 0.68, B.z); S.mouth.boulder.rotation.z = S.moved ? -2.1 : 0;
    api.addSolid({ id: "cave-boulder", map: "out", x: B0.x, z: B0.z, r: 0.78, on: () => !S.moved });
    api.addSolid({ id: "cave-boulder2", map: "out", x: B1.x, z: B1.z, r: 0.7, on: () => S.moved });
    // the rockfall inside
    cave.piles.forEach((pl, i) => { const [x, z] = PILES[i]; pl.position.set(x + (S.cleared[i] ? (x < 6 ? -0.9 : 0.9) : 0), S.cleared[i] ? -0.25 : 0, z + (S.cleared[i] ? 0.25 : 0)); pl.scale.setScalar(S.cleared[i] ? 0.55 : 1); });
    PILES.forEach(([x, z], i) => api.addSolid({ id: "cave-pile" + i, map: "cave", x, z, r: 0.55, on: () => !S.cleared[i] }));
    // spots and the door (the maps are kept between runs, so take out last run's first)
    const out = api.maps.out;
    out.spots = out.spots.filter((s) => !s.cave); out.doors = out.doors.filter((d) => !d.cave);
    cave.spots = cave.spots.filter((s) => !s.cave);
    out.spots.push({ cave: true, x: B0.x, z: B0.z + 0.6, r: 1.4, label: "Push", prio: 1, when: () => !S.moved && api.player.name === "Mary", act: () => push(api) });
    out.doors.push({ cave: true, x: CX, z: FZ + 0.2, y: 0, face: Math.PI, label: "Go in", r: 1.3, when: () => S.moved,
      locked: () => (H.owned("lamp") || S.found ? null : "It's pitch dark in there. A clay lamp would help (the potter's stall at the market sells them)."),
      to: { map: "cave", x: 6, z: 12.9, face: Math.PI } });
    PILES.forEach(([x, z], i) => cave.spots.push({ cave: true, x, z: z + 0.45, r: 1.1, label: "Clear the rocks", prio: 1, when: () => !S.cleared[i] && !S.busy, act: () => clearPile(api, i) }));
    // Gospel Bob, once his figure has loaded
    if (typeof Figures !== "undefined") Promise.resolve(Figures.load("gospelbob")).then(() => {
      if (!S || S.bob || !api.maps.cave) return;
      const pos = S.found ? { x: BOB.x, z: 2.75 } : BOB;
      S.bob = api.makeEnt({ kind: "npc", map: "cave", look: { robe: "#c9b48a" }, name: "Gospel Bob", x: pos.x, z: pos.z, face: 0, scale: 0.8, r: 0.32, fig: "gospelbob", figH: 1.08 });
      if (S.found) { S.bob.talk = AFTER; S.bob.cycle = true; }
      else S.bob.talk = () => (S.cleared.every(Boolean) ? null : ["Over here! I can see your lamp. Can you move those stones?"]);
    }).catch(() => {});
    // the voice
    if (!document.getElementById("vg-cave-css")) { const st = document.createElement("style"); st.id = "vg-cave-css";
      st.textContent = ".vg-cave-voice{position:absolute;transform:translate(-50%,-100%);font:italic 800 15px Nunito,sans-serif;color:#fff6e0;text-shadow:0 2px 4px rgba(0,0,0,.85),0 0 12px rgba(0,0,0,.5);pointer-events:none;letter-spacing:.5px;white-space:nowrap}.vg-cave-voice[hidden]{display:none}#village-screen:has(#vg-bubble:not([hidden])) .vg-cave-voice,#village-screen:has(.vg-narr:not([hidden])) .vg-cave-voice,#village-screen:has(.vg-pause:not([hidden])) .vg-cave-voice{display:none}";
      document.head.appendChild(st); }
    if (!S.voice) { const el = document.createElement("div"); el.className = "vg-cave-voice"; el.hidden = true; api.ui.screen.insertBefore(el, api.ui.screen.querySelector(".vg-fade")); S.voice = el; }
  }
  function update(dt, api) {
    if (!S) return;
    const p = api.player, cave = api.maps.cave; if (!p || !cave) return;
    const inCave = p.map === "cave";
    // the lamp
    if (inCave) { holdLamp(p); const fl = S.lampG.userData.flame; S.lampG.getWorldPosition(cave.lamp.position); cave.lamp.position.y += 0.45; cave.lamp.position.z += 0.55; cave.lamp.intensity = 8 * (0.92 + Math.sin(api.t * 13) * 0.04 + Math.sin(api.t * 7.3) * 0.04); fl.scale.y = 1 + Math.sin(api.t * 17) * 0.18; }
    else if (S.lampOn) dropLamp();
    // near the back chamber the view rests on the rockfall, so Bob and Mary are both in the shot
    if (inCave) { const near = p.z < 5.6 && Math.abs(p.x - 6) < 2.6; if (near && !cave.cam.fixed) cave.cam.fixed = [6, 3.0]; else if (!near && cave.cam.fixed) delete cave.cam.fixed; }
    // the voice: faint from outside the mouth, louder as Mary comes closer to him
    const el = S.voice; let show = false;
    if (S.calling && !S.busy && !api.locked()) {
      S.callT -= dt; if (S.callT <= 0) { S.callT = 3.6; S.callI = (S.callI + 1) % CALLS.length; el.textContent = "“" + CALLS[S.callI] + "”"; }
      let k = 0, at = null;
      if (inCave && S.bob) { const d = Math.hypot(p.x - S.bob.x, p.z - S.bob.z); k = Math.max(0.35, Math.min(1, 1.25 - d / 12)); at = api.toScreen(S.bob.x, 2.5, S.bob.z); }
      else if (p.map === "out") { const d = Math.hypot(p.x - CX, p.z - FZ); if (d < 8) { k = Math.min(0.75, (8 - d) / 6); at = api.toScreen(CX - 0.1, 2.5, FZ + 0.3); } }
      if (at && k > 0.05 && !at.behind) {
        show = true; const fade = Math.min(1, S.callT / 0.4, (3.6 - S.callT) / 0.4);
        el.style.left = at.x + "px"; el.style.top = at.y + "px"; el.style.opacity = (k * fade).toFixed(2); el.style.fontSize = (13 + 6 * k).toFixed(1) + "px";
      }
    }
    if (el.hidden === show) el.hidden = !show;
  }
  function teardown(api) {
    const out = api && api.maps.out; if (out) { out.spots = out.spots.filter((x) => !x.cave); out.doors = out.doors.filter((d) => !d.cave); }
    dropLamp(); if (S && S.voice) S.voice.hidden = true; if (S && S.voice) S.voice.remove(); S = null; }
  return { install, update, teardown, CX, FZ };
})();
