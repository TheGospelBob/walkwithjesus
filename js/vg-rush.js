// The Baker's Rush (Bobby, 2026-12-27): neighbors line up at the oven with orders, several loaves bake at once, each round is faster.
//   VGRush.play(api, { mod }) -> { score, loaves, loavesClean, round, title, lines } or null when stopped
//   Left / right choose one of four spots on the oven's hot inside wall; A slaps dough on, or peels the loaf that is there.
//   On a phone (or with the mouse) tap the spot itself. A loaf goes dough -> golden (soft) -> brown (crisp) -> burnt.
//   Three slips end it: a burnt loaf or a neighbor who gives up. The first is forgiven, the second breaks the streak.
// It plays in the bread game's courtyard (js/vg-bread.js). One still camera. Orders, rounds and scoring are imagined, not from Scripture.
const VGRush = (() => {
  const W = 1280, H = 720;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u;
  const CAM = [[4.5, 2.1, 4.1], [4.42, 1.13, 0.2]];
  const BIG = 1.75, MARY = 2.92;                                      // the shared village oven is a large one
  const QX = [3.55, 4.62, 5.68], QZ = -2.2, BACKZ = -2.95;          // where neighbors stand, behind the low yard wall
  const SOFT = 0.46, CRISP = 0.7, BURN = 1;                          // the bake, as a part of the time to burning
  const SHELF = 4;
  const TB = [5.62, 0, 0.55], TOP = [5.62, 0.58, 0.55];               // the low table for spare loaves
  let dbg = null, table = null;
  // how each round plays: seconds to burn, patience for each loaf, time between neighbors, order sizes
  const round = (r, mod) => ({
    cook: Math.max(3.8, 9.8 - r * 0.8), wait: Math.max(0.3, 1.06 - r * 0.11), gap: Math.max(1.5, 5.6 - r * 0.65),
    line: r < 2 ? 2 : 3, orders: 3 + Math.min(3, r), max: r < 3 ? 2 : 3, crisp: mod.crisp ? 1 : r < 3 ? 0 : 0.45,
  });
  const NEWS = ["", "Soft bread, please: peel it when it turns golden", "Quicker now, and the line is longer", "Some want it crisp: leave it a little longer", "Bigger orders. Keep the oven full", "Hotter oven. Watch every loaf"];

  function css() {
    if (document.getElementById("vg-rush-css")) return;
    const st = document.createElement("style"); st.id = "vg-rush-css";
    st.textContent = `
.br-tap{position:absolute;inset:0;pointer-events:auto;touch-action:none}
.br-top{position:absolute;right:22px;top:16px;display:flex;gap:10px;align-items:center;padding:7px 10px 7px 20px;border-radius:999px;font:400 32px/1 'Lilita One',Nunito,sans-serif;color:#5a3418}
.br-top .m{font-size:23px;color:#fff;background:#b9a27c;border-radius:999px;padding:6px 14px}.br-top .m.on{background:#c8641e}
.br-slips{position:absolute;right:22px;top:78px;display:flex;gap:7px;align-items:center;padding:6px 16px;border-radius:999px;font:900 15px Nunito,sans-serif}
.br-slips i{width:24px;height:24px;border-radius:50%;background:#8fbf6a;box-shadow:inset 0 -3px 0 rgba(0,0,0,.18);display:grid;place-items:center;font:900 15px Nunito,sans-serif;color:#fff;font-style:normal}.br-slips i.x{background:#b0401e}
.br-rd{position:absolute;left:22px;top:92px;padding:6px 18px;border-radius:999px;font:900 17px Nunito,sans-serif}
.br-ord{position:absolute;transform:translate(-50%,0);width:176px;padding:7px 8px 8px;border-radius:16px;text-align:center}
.br-ord.hot{background:linear-gradient(#ffe4c8,#f3b98a);border-color:#b0562e}
.br-ord .l{display:flex;justify-content:center;gap:5px;margin-bottom:6px}
.br-loaf{position:relative;width:46px;height:40px;border-radius:50%;background:radial-gradient(ellipse at 42% 34%,#ffe2a0,#e0a24a 62%,#b87a2c);box-shadow:0 3px 0 rgba(90,50,20,.35);display:grid;place-items:center;font:900 20px Nunito,sans-serif;color:#fff}
.br-loaf.c{background:repeating-linear-gradient(115deg,rgba(60,28,8,.5) 0 5px,rgba(60,28,8,0) 5px 13px),radial-gradient(ellipse at 42% 34%,#c98848,#96561f 62%,#6a3a14)}
.br-loaf.g{filter:grayscale(.5) brightness(1.1);opacity:.6}.br-loaf.g:after{content:"✓";color:#2f6a1e;font-size:30px;text-shadow:0 0 3px #fff,0 0 3px #fff}
.br-lb{font:900 13px Nunito,sans-serif;color:#6a4020;margin:-2px 0 5px}
.br-wait{height:10px;border-radius:6px;background:#cdb489;overflow:hidden}.br-wait i{display:block;height:100%;border-radius:6px}
.br-spot{position:absolute;transform:translate(-50%,-50%)}
.br-key{position:absolute;transform:translate(-50%,0);display:flex;gap:7px;align-items:center;white-space:nowrap;padding:4px 14px 4px 5px;border-radius:999px;font:900 17px Nunito,sans-serif}
.br-key.soft{background:linear-gradient(#fff6c8,#f6d066)}.br-key.crisp{background:linear-gradient(#ffd9a8,#e2985a)}.br-key.dark{background:linear-gradient(#e0b8a0,#b86a4a)}
.br-help{position:absolute;left:22px;bottom:18px;padding:8px 18px;border-radius:999px;font:800 16px Nunito,sans-serif;display:flex;gap:16px;align-items:center}
.br-help span{display:flex;gap:7px;align-items:center}.br-help .br-loaf{width:30px;height:26px}
.br-shelf{position:absolute;transform:translate(-50%,0);font:900 14px Nunito,sans-serif;color:#fff4d6;text-shadow:0 2px 3px rgba(0,0,0,.7);white-space:nowrap}
.br-stop{position:absolute;right:22px;bottom:18px;padding:7px 16px 7px 7px;border-radius:999px;display:flex;gap:8px;align-items:center;font:800 15px Nunito,sans-serif;pointer-events:auto;cursor:pointer}`;
    document.head.appendChild(st);
  }

  async function play(api, o = {}) {
    css();
    const I = VGBread.courtyard(), K = I.kit, { OV, BACK, oven, M } = K, mod = o.mod || {}, p = api.player;
    const mary = VGBread.figureFor(p, 1.6) || (Figures.ready("mary") ? Figures.character("mary", { height: 1.6, hero: true }) : null); if (!mary) return null;
    I.scene.add(mary.group); I.setMary(mary); I.pops.length = 0; I.setCam(...CAM);
    oven.g.scale.setScalar(BIG); oven.g.updateMatrixWorld(true); const wall = K.yardWall; wall.scale.y = 0.74; wall.position.y = 0.425; oven.smoke.forEach((q) => (q.m.visible = false));
    // four spots across the back of the oven wall
    const SP = [-1.0, -0.34, 0.34, 1.0].map((d, i) => ({ i, a: BACK - d, y: i % 2 ? 0.45 : 0.335, loaf: null, mesh: null }));
    for (const s of SP) { s.mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.026, 22), M.dough.clone()); K.onWall(s.mesh, s.a, s.y); s.mesh.visible = false; oven.g.add(s.mesh); s.at = K.scr(s.mesh.getWorldPosition(new THREE.Vector3())); }
    SP.sort((a, b) => a.at[0] - b.at[0]); SP.forEach((s, i) => (s.i = i));
    // a low table beside the oven for loaves nobody has asked for yet
    if (!table) { table = new THREE.Group(); table.position.set(...TB); K.box(0.62, 0.06, 0.44, M.woodL, 0, 0.46, 0, table); for (const [x, z] of [[-0.26, -0.17], [0.26, -0.17], [-0.26, 0.17], [0.26, 0.17]]) K.box(0.06, 0.44, 0.06, M.wood, x, 0.22, z, table); K.box(0.54, 0.012, 0.38, M.cloth, 0, 0.497, 0, table); table.userData.loaves = [0, 1, 2, 3].map((i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.11, 0.045, 20), M.dough.clone()); m.position.set(-0.13 + (i % 2) * 0.26, 0.525, -0.09 + (i >> 1) * 0.18); m.castShadow = true; table.add(m); return m; }); }
    I.scene.add(table); oven.patches.forEach((q) => (q.visible = false)); oven.aim.visible = false; if (oven.pat) oven.pat.visible = false;
    const COL = { dough: new THREE.Color("#f2e4c4"), soft: new THREE.Color("#e0a24a"), crisp: new THREE.Color("#96561f"), burnt: new THREE.Color("#2c1a10") };
    const tint = (m, u) => { if (u < SOFT) m.color.copy(COL.dough).lerp(COL.soft, Math.pow(u / SOFT, 2.2) * 0.9); else if (u < CRISP) m.color.copy(COL.soft).lerp(COL.crisp, (u - SOFT) / (CRISP - SOFT) * 0.35); else if (u < BURN) m.color.copy(COL.crisp).lerp(COL.burnt, Math.pow((u - CRISP) / (BURN - CRISP), 3) * 0.6); else m.color.copy(COL.burnt); };
    // the neighbors: villagers in their own clothes, taking turns
    const cast = []; for (const e of api.ents) { if (e.kind !== "npc" || e.hsKid || !["Neighbour", "Old man", "Shopper", "Farmer", "Vine dresser", "Basket carrier", "Farmer's wife", "Elder", "Sweeper"].includes(e.name) || cast.length >= 6) continue; const c = VGBread.figureFor(e, 1.58); if (c) { c.group.visible = false; I.scene.add(c.group); cast.push({ c, busy: false }); } }
    const root = document.createElement("div"); root.className = "vb-root ng-over"; api.ui.screen.appendChild(root);
    const tap = document.createElement("div"); tap.className = "br-tap"; root.appendChild(tap);
    const hud = document.createElement("div"); root.appendChild(hud);
    const stopB = document.createElement("div"); stopB.className = "clay br-stop"; stopB.innerHTML = `${VGBread.gl("P", "✕")} pause`; root.appendChild(stopB);
    let pauseTap = false; const taps = [];          // two quick taps in one frame both count
    tap.addEventListener("pointerdown", (e) => {
      e.preventDefault(); e.stopPropagation(); const r = tap.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
      let best = -1, bd = 95; for (const s of SP) { const d = Math.hypot(s.at[0] - x, (s.at[1] - y) * 0.7); if (d < bd) { bd = d; best = s.i; } } if (best >= 0) taps.push(best);
    });
    stopB.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); pauseTap = true; });
    document.body.classList.add("vg-baking");
    api.lock(true); api.mgInput = true; Input.clear(); api.stageScene = { scene: I.scene, camera: I.camera };

    const s = dbg = { t: 0, r: 0, sel: 1, score: 0, streak: 0, best: 0, slips: 0, loaves: 0, burnt: 0, clean: 0, served: 0, left: 0, line: [], shelf: [], gap: 0, end: 0, reach: 0, fly: [], news: 0, SP, auto: window.__rushAuto || 0, bc: 0, out: 0 };
    const mult = () => 1 + Math.min(4, Math.floor(s.streak / 5));
    const R = () => round(s.r, mod);
    function nextRound() { s.r++; const r = R(); s.toCome = r.orders; s.gap = s.r === 1 ? 0.4 : 1.6; s.news = 3.4; Sound.sfx(s.r === 1 ? "select" : "chime"); Input.rumble && Input.rumble("select"); }
    function slip(text, at) {
      s.slips++; Sound.sfx("denied"); Input.rumble && Input.rumble("deny"); K.pop(text, at, true);
      if (s.slips === 1) K.pop("Forgiven! Keep going", [W / 2, 330], true, 0);
      else if (s.slips === 2) { s.streak = 0; K.pop("Streak lost! One more ends it", [W / 2, 330], true, 0); }
      else { s.end = 0.001; K.pop("The baking is done for today", [W / 2, 330], true, 0); }
    }
    function come() {
      const r = R(), used = new Set(s.line.map((n) => n.q)), q = [0, 1, 2].find((i) => !used.has(i)), who = cast.filter((c) => !c.busy); if (q == null || !who.length) return false;
      const c = who[(Math.random() * who.length) | 0], n = 1 + ((Math.random() * r.max) | 0), items = Array.from({ length: n }, () => ({ crisp: Math.random() < r.crisp, got: false }));
      const max = (13 + n * 6.5) * r.wait * (mod.crisp ? 1.15 : 1); c.busy = true;
      s.line.push({ c, q, items, max, left: max, x: 7.6, z: BACKZ, state: "in", cheer: 0 }); c.c.group.visible = true; return true;
    }
    // a finished loaf goes to whoever has waited longest and wants that kind, else to the table
    function give(kind, from, fresh, pts) {
      const n = s.line.filter((x) => x.state === "wait" || x.state === "in").sort((a, b) => a.left - b.left).find((x) => x.items.some((it) => !it.got && it.crisp === (kind === "crisp"))); if (!n) return false;
      const it = n.items.find((x) => !x.got && x.crisp === (kind === "crisp")); it.got = true;
      s.streak++; s.best = Math.max(s.best, s.streak); s.loaves++; if (!s.burnt) s.clean = s.loaves; s.score += pts * mult(); s.fly.push({ from, to: [QX[n.q], 1.2, QZ + 0.3], t: 0, kind });
      if (s.streak % 5 === 0 && s.streak <= 20) { K.pop(`${s.streak} in a row! ×${mult()}`, [W / 2, 330], false, 0); Sound.sfx("chime"); }
      if (n.items.every((x) => x.got)) { const tip = Math.round(100 * n.left / n.max); s.score += (50 * n.items.length + tip) * mult(); s.served++; n.state = "glad"; n.cheer = 0.9; K.pop(tip > 55 ? "So quick! Thank you!" : "Thank you, Mary!", K.scr(new THREE.Vector3(QX[n.q], 1.45, QZ))); Input.rumble && Input.rumble("coin"); }
      return true;
    }
    function act(i) {
      const q = SP[i], L = q.loaf, at = q.mesh.getWorldPosition(new THREE.Vector3()); s.sel = i;
      if (!L) { q.loaf = { u: 0 }; s.reach = 1; Sound.sfx("tap"); Input.rumble && Input.rumble("tap"); return; }
      if (L.u >= BURN) { q.loaf = null; s.reach = 1; Sound.sfx("thud"); return; }
      if (L.u < SOFT) { K.pop("Still dough", at, true); Sound.sfx("step"); return; }
      const kind = L.u < CRISP ? "soft" : "crisp", mid = kind === "soft" ? (SOFT + CRISP) / 2 : (CRISP + BURN) / 2, just = Math.abs(L.u - mid) < 0.05;
      if (!give(kind, [at.x, at.y, at.z], true, just ? 70 : 50)) {
        if (s.shelf.length >= SHELF) { K.pop("The table is full", at, true); Sound.sfx("denied"); return; }
        s.shelf.push(kind); s.fly.push({ from: [at.x, at.y, at.z], to: TOP, t: 0, kind });
      } else if (just) K.pop("Perfect!", at);
      q.loaf = null; s.reach = 1; Sound.sfx("catch"); Input.rumble && Input.rumble("pickup");
    }
    const flyM = [0, 1, 2, 3, 4, 5].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 18), M.dough.clone()); m.visible = false; I.scene.add(m); return m; });

    let result = null, again = false;
    try {
      nextRound();
      for (;;) {
        const dt = ((await api.frame()) || 1 / 30) * (s.auto ? window.__rushSpeed || 1 : 1); if (s.gone || !VG.isRunning()) { s.gone = true; return null; }
        if (Input.pressed("pause") || pauseTap) {
          pauseTap = false; root.style.visibility = "hidden"; const c = await VGGames.pauseCard("Baker's Rush"); root.style.visibility = "";
          api.mgInput = true; Input.clear(); if (c === 1) { again = true; break; } if (c === 2) break; continue;
        }
        s.t += dt; const r = R();
        if (!s.end) {
          if (Input.pressed("left")) { s.sel = Math.max(0, s.sel - 1); Sound.sfx("move"); } if (Input.pressed("right")) { s.sel = Math.min(3, s.sel + 1); Sound.sfx("move"); }
          if (Input.pressed("up")) Input.pressed("jump"); Input.pressed("down"); Input.pressed("back"); Input.pressed("run");
          if (Input.pressed("hop") | Input.pressed("jump") | Input.pressed("act")) act(s.sel);
          for (const i of taps.splice(0)) if (!s.end) act(i);
          if (s.auto) bot(s, dt, act, SP);
          for (const q of SP) if (q.loaf) { const was = q.loaf.u; q.loaf.u += dt / r.cook; if (was < BURN && q.loaf.u >= BURN) { s.burnt++; slip("Burnt!", q.mesh.getWorldPosition(new THREE.Vector3())); } if (was < SOFT && q.loaf.u >= SOFT) Sound.sfx("drip"); }
          s.gap -= dt;
          if (s.toCome > 0 && s.gap <= 0 && s.line.filter((n) => n.state !== "out").length < r.line) { if (come()) { s.toCome--; s.gap = r.gap * (0.8 + Math.random() * 0.4); } }
          if (s.toCome <= 0 && !s.line.some((n) => n.state === "in" || n.state === "wait")) { s.score += 100 * s.r; K.pop(`Round ${s.r} done! +${100 * s.r}`, [W / 2, 330], false, 0); nextRound(); }
          // loaves on the table go to anyone who asks for that kind
          for (let i = s.shelf.length - 1; i >= 0; i--) if (give(s.shelf[i], TOP, false, 30)) s.shelf.splice(i, 1);
        } else { s.end += dt; if (s.end > 2.1) { result = { score: s.score, loaves: s.loaves, loavesClean: s.clean, round: s.r, title: s.r >= 6 ? "Nazareth is well fed!" : s.r >= 3 ? "Busy hands, warm bread!" : "A good morning's baking", lines: [`${s.loaves} loaves served`, `Round ${s.r}`, `Best streak ${s.best}`] }; break; } }
        s.news = Math.max(0, s.news - dt); s.reach = Math.max(0, s.reach - dt * 4);
        // the neighbors walk in along the lane behind the wall, wait, and go home the same way
        for (const n of s.line) {
          const c = n.c.c, tx = n.state === "out" ? 7.8 : QX[n.q], tz = n.state === "out" ? BACKZ : Math.abs(n.x - QX[n.q]) < 0.12 ? QZ : BACKZ; let sp = 0;
          if (n.state === "in" || n.state === "out") {
            const v = 2.6 * dt;
            if (n.state === "out" && n.z > BACKZ + 0.02) { n.z = Math.max(BACKZ, n.z - v); sp = 1; }
            else if (Math.abs(tx - n.x) > 0.02) { n.x += clamp(tx - n.x, -v, v); sp = 1; }
            else if (Math.abs(tz - n.z) > 0.02) { n.z += clamp(tz - n.z, -v, v); sp = 1; }
            else if (n.state === "in") n.state = "wait"; else n.gone = true;
          }
          if ((n.state === "wait" || n.state === "in") && !s.end) { n.left -= n.state === "wait" ? dt : 0; if (n.left <= 0) { n.state = "out"; s.left++; slip("Gone home hungry", K.scr(new THREE.Vector3(QX[n.q], 1.3, QZ))); } }
          if (n.state === "glad") { n.cheer -= dt; if (n.cheer <= 0) n.state = "out"; }
          const turn = sp ? (Math.abs(tx - n.x) > 0.02 && n.z <= BACKZ + 0.03 ? (tx < n.x ? -Math.PI / 2 : Math.PI / 2) : n.state === "out" ? Math.PI : 0) : 0;
          c.turn = turn; c.group.rotation.y = turn; c.group.position.set(n.x, 0, n.z);
          const up = n.state === "glad" ? -2.4 : 0; c.arms[0].rotation.set(up, 0, up ? 0.3 : 0); c.arms[1].rotation.set(up, 0, up ? -0.3 : 0);
          Figures.animate(c, { speed: sp, dt });
        }
        for (let i = s.line.length - 1; i >= 0; i--) if (s.line[i].gone) { s.line[i].c.busy = false; s.line[i].c.c.group.visible = false; s.line.splice(i, 1); }
        for (const q of SP) { const L = q.loaf; q.mesh.visible = !!L; if (L) { tint(q.mesh.material, L.u); const k = 1 + Math.min(1, L.u / SOFT) * 0.16; q.mesh.scale.set(k, 1 + Math.min(1, L.u) * 1.2, k); } }
        table.userData.loaves.forEach((m, i) => { m.visible = i < s.shelf.length; if (m.visible) m.material.color.copy(COL[s.shelf[i]]); });
        flyM.forEach((m, i) => { const f = s.fly[i]; m.visible = !!f; if (!f) return; f.t += dt * 2.4; const u = Math.min(1, f.t); m.position.set(lerp(f.from[0], f.to[0], u), lerp(f.from[1], f.to[1], u) + Math.sin(u * Math.PI) * 0.45, lerp(f.from[2], f.to[2], u)); m.rotation.set(0.5 * (1 - u), 0, 0); m.material.color.copy(COL[f.kind]); });
        s.fly = s.fly.filter((f) => f.t < 1);
        I.fireScene({}, dt, 0.34, 1); K.maryAtOven({}, dt, -1, 0.3 + s.reach * 0.5); mary.group.position.x = MARY; mary.group.position.z = 0.35;
        VG.paint(hud, draw(s, SP, K, r, mult()) + "\x01" + I.drawPops(dt));
      }
    } finally {
      oven.g.scale.setScalar(1); wall.scale.y = 1; wall.position.y = 0.575; oven.smoke.forEach((q) => (q.m.visible = true));
      api.stageScene = null; root.remove(); document.body.classList.remove("vg-baking");
      for (const q of SP) { oven.g.remove(q.mesh); q.mesh.geometry.dispose(); q.mesh.material.dispose(); } for (const m of flyM) { I.scene.remove(m); m.geometry.dispose(); m.material.dispose(); }
      for (const c of cast) I.scene.remove(c.c.group); I.scene.remove(table); I.scene.remove(mary.group); I.setMary(null); I.pops.length = 0;
      dbg = null; if (!s.gone) { api.mgInput = false; Input.clear(); api.lock(false); }
    }
    return again ? play(api, o) : result;
  }

  // one round gauge for each loaf: gold is soft, brown is crisp
  function gauge(u) {
    const R = 40, C = 2 * Math.PI * R, arc = (a, b, col, w) => `<circle r="${R}" cx="58" cy="58" fill="none" stroke="${col}" stroke-width="${w}" stroke-dasharray="${(b - a) * C} ${C}" stroke-dashoffset="${-a * C}" transform="rotate(-90 58 58)"/>`;
    const n = Math.min(1, u) * 2 * Math.PI - Math.PI / 2, x = 58 + Math.cos(n) * R, y = 58 + Math.sin(n) * R;
    return `<svg width="116" height="116" style="display:block">${arc(0, 1, "rgba(60,34,16,.8)", 13)}${arc(0, SOFT, "#efe3c8", 8)}${arc(SOFT, CRISP, "#ffc83a", 10)}${arc(CRISP, BURN, "#a85a20", 10)}<circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke="#3a2010" stroke-width="3"/></svg>`;
  }
  function draw(s, SP, K, r, mult) {
    const touch = Input.device() === "touch", A = (big) => VGBread.gl("A", "👆", big); let h = K.titleH("🫓", "The Baker's Rush", "“Give us this day our daily bread.” · Matthew 6:11");
    h += "\x01" + `<div class="clay br-top">${Math.round(s.score).toLocaleString("en-US")}<span class="m${mult > 1 ? " on" : ""}">×${mult}</span></div>`;
    h += "\x01" + `<div class="clay br-slips">Slips ${[0, 1, 2].map((i) => `<i class="${i < s.slips ? "x" : ""}">${i < s.slips ? "✕" : ""}</i>`).join("")}</div>`;
    h += "\x01" + `<div class="clay br-rd">Round ${s.r}${s.streak > 1 ? ` · ${s.streak} in a row` : ""}</div>`;
    for (const n of s.line) {
      if (n.state !== "wait" && n.state !== "in") continue;
      const [x, y] = K.scr(new THREE.Vector3(QX[n.q], 0.98, QZ)), u = clamp(n.left / n.max, 0, 1), soft = n.items.some((i) => !i.crisp), cr = n.items.some((i) => i.crisp);
      h += "\x01" + `<div class="clay br-ord${u < 0.28 ? " hot" : ""}" style="left:${x}px;top:${y}px"><div class="l">${n.items.map((i) => `<div class="br-loaf${i.crisp ? " c" : ""}${i.got ? " g" : ""}"></div>`).join("")}</div><div class="br-lb">${soft && cr ? "soft and crisp" : cr ? "crisp" : "soft"}</div><div class="br-wait"><i style="width:${u * 100}%;background:${u > 0.5 ? "#6fae4c" : u > 0.28 ? "#e0a02a" : "#d0452a"}"></i></div></div>`;
    }
    SP.forEach((q, i) => {
      const L = q.loaf, [x, y] = q.at, me = i === s.sel && !touch;
      if (L && L.u < BURN) h += "\x01" + `<div class="br-spot" style="left:${x}px;top:${y}px">${gauge(L.u)}</div>`;
      else if (me || !L) h += "\x01" + `<div class="br-spot" style="left:${x}px;top:${y}px;width:78px;height:78px;border-radius:50%;border:4px dashed rgba(255,226,150,${me ? 0.95 : 0.4})"></div>`;
      if (me) h += "\x01" + `<div class="br-spot" style="left:${x}px;top:${y}px;width:104px;height:104px;border-radius:50%;border:5px solid #ffd34e;box-shadow:0 0 16px rgba(255,205,80,.8)"></div>`;
      const st = !L ? "" : L.u >= BURN ? "dark" : L.u >= CRISP ? "crisp" : L.u >= SOFT ? "soft" : "";
      const label = !L ? "Dough" : st === "dark" ? "Clear it" : st === "crisp" ? "Crisp" : st === "soft" ? "Soft" : "";
      if (label && (st || (me && !s.end) || (touch && s.t < 12 && !SP.some((x) => x.loaf)))) h += "\x01" + `<div class="clay br-key ${st}" style="left:${x}px;top:${y + 54}px${st && !me ? ";padding-left:14px" : ""}">${me || (touch && !L) ? A() : ""} ${label}</div>`;
    });
    { const [x, y] = K.scr(new THREE.Vector3(TB[0], 0.36, TB[2] + 0.24)); h += "\x01" + `<div class="br-shelf" style="left:${x}px;top:${y + 18}px">${s.shelf.length ? `Table ${s.shelf.length} of ${SHELF}` : "Spare loaves go here"}</div>`; }
    if (s.news > 0) h += "\x01" + `<div class="ng-tip" style="top:128px;font-size:21px;padding:9px 24px"><b style="color:#ffd977">Round ${s.r}</b> &nbsp;${NEWS[Math.min(s.r, NEWS.length - 1)]}</div>`;
    if (!touch) h += "\x01" + `<div class="clay br-help"><span>${Input.device() === "pad" ? '<span class="g stick">L</span>' : '<span class="g key">◀ ▶</span>'} choose a spot</span><span>${A()} slap on, peel off</span><span><i class="br-loaf"></i>soft</span><span><i class="br-loaf c"></i>crisp</span></div>`;
    return h;
  }

  // plays by itself for tests: 1 = steady hands, 2 = slower, 3 = a first try
  function bot(s, dt, act, SP) {
    s.bc -= dt; if (s.bc > 0) return; const slow = s.auto >= 2, need = { soft: 0, crisp: 0 };
    for (const n of s.line) if (n.state === "wait" || n.state === "in") for (const it of n.items) if (!it.got) need[it.crisp ? "crisp" : "soft"]++;
    for (const k of s.shelf) need[k]--;
    const done = (i) => { act(i); s.bc = s.auto === 3 ? 1.15 : slow ? 0.75 : 0.36; };
    for (const q of SP) { if (!q.loaf) continue; if (q.loaf.u >= BURN) return done(q.i); if (q.loaf.u >= CRISP + 0.05 && (need.crisp > 0 || s.shelf.length < SHELF)) return done(q.i); if (q.loaf.u >= SOFT + 0.03 && q.loaf.u < CRISP && need.soft > 0) return done(q.i); }
    const cooking = SP.filter((q) => q.loaf && q.loaf.u < BURN).length, total = Math.max(0, need.soft) + Math.max(0, need.crisp), q = SP.find((x) => !x.loaf);
    if (q && cooking < total + (slow ? 0 : 1)) done(q.i);
  }
  // the village closed in the middle of a round: the game steps aside, and its own clean-up runs when its loop next wakes
  function teardown(api) {
    if (!dbg) return; dbg.gone = true; api.stageScene = null; document.body.classList.remove("vg-baking"); document.querySelectorAll(".vb-root.ng-over").forEach((e) => e.remove());
  }
  return { play, teardown, debug: () => dbg };
})();
