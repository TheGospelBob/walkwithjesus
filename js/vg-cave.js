// Gospel Bob's cave: a secret in the hill behind Mary's house (Bobby's idea, 2026-12-12).
// A fallen boulder hides a cave mouth in the north cliff. Push it aside and go in: inside is the cave dungeon (cave.html,
// js/cave), six rooms of an old cistern and quarry. At its end Mary frees Gospel Bob, who came to see how the story begins
// and got stuck. He prays for the player (Bobby's recorded prayer), and the badge "A light in the dark" is hers.
// All invented for the game except Psalm 119:105 (KJV). A boulder that fell, not a rolled tomb stone.
//   VGCave.install(api, { loadV, saveV, owned })   once per run of Mary's day (the mouth is built once and kept)
//   VGCave.update(dt, api)                          every frame
//   VGCave.teardown(api)
const VGCave = (() => {
  const CX = 14.2, FZ = 1.55;                                   // the cave mouth in the north cliff, just west of Mary's house
  const B0 = { x: CX + 0.25, z: FZ + 0.9 }, B1 = { x: CX + 1.75, z: FZ + 1.25 };   // the boulder, before and after the push
  const CALLS = ["Help… over here!", "Hello? Is someone there?", "Over here! Mind the rocks!"];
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

  // ---------------------------------------------------------------- inside: the dungeon (cave.html), laid over the village, which stands still behind it
  // cave.html reads window.WWJ_CAVE: what Mary carries in, where she left off, and what to do when Gospel Bob is free or she leaves.
  function playerName() { try { const j = typeof Journals !== "undefined" && Journals.active(); return j && j.name ? String(j.name) : ""; } catch (e) { return ""; } }
  function insets() { const d = document.createElement("i"); d.style.cssText = "position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)"; document.body.appendChild(d); const c = getComputedStyle(d), r = [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft]; d.remove(); return r; }
  async function enter(api) {
    if (S.busy || S.frame) return; S.busy = true; api.lock(true); const run = S;
    try { Sound.sfx("select"); } catch (e) { /* */ }
    api.ui.fade.classList.add("on"); await api.wait(480); if (S !== run) return;
    const f = document.createElement("iframe"); f.title = "The cave"; f.allow = "autoplay; gamepad; fullscreen"; f.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;z-index:9000;background:#050302";
    const back = (msg) => leave(api, run, msg);
    window.WWJ_CAVE = {
      name: playerName(), lamp: !!H.owned("lamp"), found: () => S === run && S.found, insets,
      load: () => (H.loadV().cave || {}).run || null,
      save: (d) => { if (S === run) save((c) => { c.run = d; }); },
      freed: () => { if (S !== run) return; S.found = true; S.calling = false; save((c) => { c.found = c.moved = true; }); },
      leave: () => back(),
      error: (e, where) => { try { if (window.Report) Report.error(e, { where: "cave " + (where || "") }); } catch (x) { /* */ } },
    };
    const late = setTimeout(() => { let ok = false; try { ok = !!f.contentDocument.getElementById("front"); } catch (e) { /* */ } if (!ok) back("The way in is blocked just now. Check your connection and try again."); }, 25000);          // never stuck in the dark on a lost connection
    f.addEventListener("load", () => { clearTimeout(late); let ok = false; try { ok = !!f.contentDocument.getElementById("front"); if (ok) f.contentWindow.focus(); } catch (e) { /* */ } if (!ok) back("The way in is blocked just now. Check your connection and try again."); });
    f.src = "cave.html?v=" + (window.WWJ_BUILD || ""); S.frame = f; document.body.appendChild(f);
    api.hold(true); try { Sound.rest(true); } catch (e) { /* */ }
  }
  function leave(api, run, msg) {
    const f = run.frame; if (!f) return; run.frame = null; window.WWJ_CAVE = null;
    f.remove(); window.focus(); api.hold(false); try { Sound.rest(false); } catch (e) { /* */ }
    if (S !== run) return;
    const p = api.player; api.place(p, "out", CX, FZ + 1.75, 0); p.speed = 0;
    api.lock(false); S.busy = false; api.ui.fade.classList.remove("on");
    if (msg) api.flash(msg, 4);
    setTimeout(() => reward(api, run), 900);
  }
  // the badge and coins, once: on the way out, or at the next visit if the page was closed inside
  function reward(api, run) { if (S !== run || !S.found || api.hasBadge("cave")) return; if (api.badge("cave")) setTimeout(() => api.addCoins(5, "You found Gospel Bob"), 900); }

  function save(fn) { H.saveV("cave", (v) => { v.cave = v.cave || {}; fn(v.cave); }); }

  // ---------------------------------------------------------------- the push
  async function push(api) {
    if (S.moved || S.busy) return; S.busy = true; api.lock(true);
    const p = api.player, bo = S.mouth.boulder;
    api.faceTo(p, B0.x, B0.z);
    try { Sound.sfx("haul"); } catch (e) { /* */ }
    await api.wait(350);
    try {
    try { Sound.sfx("rumble"); } catch (e) { /* */ }
    const r0 = bo.rotation.z;
    await api.tween(1500, (u) => { bo.position.x = B0.x + (B1.x - B0.x) * u; bo.position.z = B0.z + (B1.z - B0.z) * u; bo.rotation.z = r0 - u * 2.1; bo.position.y = 0.68 + Math.sin(u * Math.PI) * 0.05; });
    try { Sound.sfx("thud"); } catch (e) { /* */ }
    S.moved = true; save((c) => (c.moved = true));
    } finally { api.lock(false); if (S) S.busy = false; }
    api.flash("The boulder rolls aside. There's a cave behind it!", 3.2);
  }
  // ---------------------------------------------------------------- install / update
  function install(api, hooks) {
    H = hooks; const v = H.loadV().cave || {};
    S = { moved: !!(v.moved || v.found), found: !!v.found, busy: false, frame: null, callT: 0, callI: 0, calling: !v.found };
    S.mouth = buildMouth(api);
    // the boulder where it was left
    const B = S.moved ? B1 : B0; S.mouth.boulder.position.set(B.x, 0.68, B.z); S.mouth.boulder.rotation.z = S.moved ? -2.1 : 0;
    api.addSolid({ id: "cave-boulder", map: "out", x: B0.x, z: B0.z, r: 0.78, on: () => !S.moved });
    api.addSolid({ id: "cave-boulder2", map: "out", x: B1.x, z: B1.z, r: 0.7, on: () => S.moved });
    // the push and the way in (the map is kept between runs, so take out last run's first)
    const out = api.maps.out;
    out.spots = out.spots.filter((s) => !s.cave); out.doors = out.doors.filter((d) => !d.cave);
    out.spots.push({ cave: true, x: B0.x, z: B0.z + 0.6, r: 1.4, label: "Push", prio: 1, when: () => !S.moved && api.player.name === "Mary", act: () => push(api) });
    out.spots.push({ cave: true, x: CX, z: FZ + 0.9, r: 1.3, label: "Go in", prio: 1, when: () => S.moved && !S.busy && !api.held && api.player.name === "Mary", act: () => enter(api) });
    { const run = S; setTimeout(() => reward(api, run), 4000); }
    // the voice
    if (!document.getElementById("vg-cave-css")) { const st = document.createElement("style"); st.id = "vg-cave-css";
      st.textContent = ".vg-cave-voice{position:absolute;transform:translate(-50%,-100%);font:italic 800 15px Nunito,sans-serif;color:#fff6e0;text-shadow:0 2px 4px rgba(0,0,0,.85),0 0 12px rgba(0,0,0,.5);pointer-events:none;letter-spacing:.5px;white-space:nowrap}.vg-cave-voice[hidden]{display:none}#village-screen:has(#vg-bubble:not([hidden])) .vg-cave-voice,#village-screen:has(.vg-narr:not([hidden])) .vg-cave-voice,#village-screen:has(.vg-pause:not([hidden])) .vg-cave-voice{display:none}";
      document.head.appendChild(st); }
    if (!S.voice) { const el = document.createElement("div"); el.className = "vg-cave-voice"; el.hidden = true; api.ui.screen.insertBefore(el, api.ui.screen.querySelector(".vg-fade")); S.voice = el; }
  }
  function update(dt, api) {
    if (!S) return;
    const p = api.player; if (!p) return;
    // the voice: faint from outside the mouth, louder as Mary comes closer
    const el = S.voice; let show = false;
    if (S.calling && !S.busy && !api.locked()) {
      S.callT -= dt; if (S.callT <= 0) { S.callT = 3.6; S.callI = (S.callI + 1) % CALLS.length; el.textContent = "“" + CALLS[S.callI] + "”"; }
      let k = 0, at = null;
      if (p.map === "out") { const d = Math.hypot(p.x - CX, p.z - FZ); if (d < 8) { k = Math.min(0.75, (8 - d) / 6); at = api.toScreen(CX - 0.1, 2.5, FZ + 0.3); } }
      if (at && k > 0.05 && !at.behind) {
        show = true; const fade = Math.min(1, S.callT / 0.4, (3.6 - S.callT) / 0.4);
        el.style.left = at.x + "px"; el.style.top = at.y + "px"; el.style.opacity = (k * fade).toFixed(2); el.style.fontSize = (13 + 6 * k).toFixed(1) + "px";
      }
    }
    if (el.hidden === show) el.hidden = !show;
  }
  function teardown(api) {
    const out = api && api.maps.out; if (out) { out.spots = out.spots.filter((x) => !x.cave); out.doors = out.doors.filter((d) => !d.cave); }
    if (S && S.frame) { S.frame.remove(); window.WWJ_CAVE = null; api && api.hold(false); try { Sound.rest(false); } catch (e) { /* */ } }
    if (S && S.voice) S.voice.remove(); S = null; }
  return { install, update, teardown, CX, FZ };
})();
