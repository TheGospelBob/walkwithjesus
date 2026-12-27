// Tag around the well (Bobby, 2026-12-27): Mary chases the children, then one of them chases her, in quick 60-second rounds.
//   VGTag.play(api, { mod }) -> { score, round, tags, title, lines } or null when stopped
//   Mary starts "it". Run into a child: 10 points, and now that child is after her. Staying free earns 2 a second; if she gets
//   away for 9 seconds the child gives up (10 more) and Mary is "it" again. Being caught costs 5.
//   Each round needs more points and adds something: quicker children, hiding, a fourth child, dodging.
// Children's games are in the Gospels (Matthew 11:16-17, children in the marketplace); this one, its rules and scores are imagined.
const VGTag = (() => {
  const C = { x: 48, z: 38 }, R = 12.6, WELL = 2.5, LEN = 60, FREE = 9;
  // places to crouch: behind clay ovens and tree trunks near the plaza (the same open spots hide and seek uses)
  const HIDES = [[39.75, 31.25], [51.25, 29.75], [42.0, 44.1]];
  const NEED = [0, 60, 80, 95, 110, 120, 130];
  const round = (r, mod) => ({ need: NEED[Math.min(r, 6)] + Math.max(0, r - 6) * 5, kids: mod.kids || (r >= 4 ? 4 : 3), flee: Math.min(5.7, 4.0 + r * 0.28), chase: Math.min(6.0, 4.5 + r * 0.24), hide: r >= 3, dodge: r >= 5 });
  const NEWS = ["", "", "They've had their breath back: everyone is quicker.", "New trick: they crouch behind ovens and trees. 5 extra for finding one!", "A fourth child wants to play!", "Watch out, now they dodge when you get close.", "Quicker still. How long can you last?"];
  const ICON = ["👦", "👧", "🧒", "👧"];
  let G = null, dbg = null;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  function open(api, e, x, z) { const g = api.maps.out.grid; return Math.hypot(x - C.x, z - C.z) < R && Math.hypot(x - C.x, z - C.z) > WELL - 0.4 && Math.abs(g.maxAt(x, z, e.r) - e.y) < 0.3 && !G.others.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + e.r + 0.1); }
  // step one way, turning smoothly; slides along anything solid like everyone else in the village
  function go(api, e, dx, dz, v, dt) {
    const d = Math.hypot(dx, dz) || 1, k = Math.min(1, dt * 9); e.hx = (e.hx || 0) + (dx / d - (e.hx || 0)) * k; e.hz = (e.hz || 0) + (dz / d - (e.hz || 0)) * k;
    const x0 = e.x, z0 = e.z; api.moveEnt(e, e.hx * v * dt, e.hz * v * dt); const m = Math.hypot(e.x - x0, e.z - z0) / Math.max(dt, 1e-3); e.speed = m > 0.3 ? Math.max(1.5, m) : 0; if (m > 0.4) e.turn = Math.atan2(e.x - x0, e.z - z0); return m;
  }
  // running away: look in sixteen directions and take the one that keeps the most room
  function flee(api, e, from, v, dt) {
    e.think = (e.think || 0) - dt;
    if (e.think <= 0 || !e.way) {
      e.think = 0.16 + Math.random() * 0.1; let best = -1e9, way = null; const d0 = dist(e, from);
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2, sx = Math.sin(a), sz = Math.cos(a); if (!open(api, e, e.x + sx * 0.7, e.z + sz * 0.7) || !open(api, e, e.x + sx * 1.6, e.z + sz * 1.6)) continue;
        const x = e.x + sx * 2.4, z = e.z + sz * 2.4, rr = Math.hypot(x - C.x, z - C.z); let s = Math.hypot(x - from.x, z - from.z) * 1.4 - Math.max(0, rr - R * 0.72) * 0.9;
        s += (e.way ? (sx * e.way[0] + sz * e.way[1]) * 0.7 : 0) + (open(api, e, x, z) ? 0.4 : -0.6);
        for (const q of G.kids) if (q.e !== e) s -= Math.max(0, 2.2 - Math.hypot(x - q.e.x, z - q.e.z)) * 0.5;
        // the well between her and them is the best shield of all
        const mx = (x + from.x) / 2, mz = (z + from.z) / 2; if (Math.hypot(mx - C.x, mz - C.z) < 2.2) s += 1.1;
        if (s > best) { best = s; way = [sx, sz]; }
      }
      e.way = way || [(C.x - e.x) / d0, (C.z - e.z) / d0];
    }
    return go(api, e, e.way[0], e.way[1], v, dt);
  }
  // chasing: straight at Mary, or round the shorter side of the well when it is in the way
  function chase(api, e, to, v, dt) {
    let tx = to.x, tz = to.z; const ax = tx - e.x, az = tz - e.z, L = ax * ax + az * az || 1, u = Math.max(0, Math.min(1, ((C.x - e.x) * ax + (C.z - e.z) * az) / L)), near = Math.hypot(e.x + ax * u - C.x, e.z + az * u - C.z);
    if (near < WELL && u > 0 && u < 1) { const a0 = Math.atan2(e.x - C.x, e.z - C.z); let da = Math.atan2(tx - C.x, tz - C.z) - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; const a = a0 + Math.sign(da || 1) * 0.65, r = WELL + 0.75; tx = C.x + Math.sin(a) * r; tz = C.z + Math.cos(a) * r; }
    // held up by a sign or a neighbor? slide round it for a moment
    if (e.detour > 0) { e.detour -= dt; const s = e.side || 1; return go(api, e, (tz - e.z) * s + (tx - e.x) * 0.3, -(tx - e.x) * s + (tz - e.z) * 0.3, v, dt); }
    const m = go(api, e, tx - e.x, tz - e.z, v, dt); if (m < v * 0.3) { e.block = (e.block || 0) + dt; if (e.block > 0.2) { e.block = 0; e.detour = 0.45; e.side = Math.random() < 0.5 ? 1 : -1; } } else e.block = 0; return m;
  }

  function kidUpdate(api, k, dt) {
    const e = k.e, p = api.player, g = G; if (!g) return; if (g.paused || !g.live) { e.speed = 0; if (!g.paused) api.faceTo(e, p.x, p.z); return; }
    k.rest = Math.max(0, k.rest - dt); const d = dist(e, p);
    if (!k.plays) { e.speed = 0; e.curAct = "chat"; api.faceTo(e, p.x, p.z); return; }
    if (g.it === k) { e.curAct = null; if (k.rest > 0) { e.speed = 0; api.faceTo(e, p.x, p.z); return; } chase(api, e, p, g.o.chase * (Math.hypot(p.x - C.x, p.z - C.z) > R + 1 ? 1.5 : 1), dt); return; }
    // a crouching child stays down until Mary is close
    if (k.hid) { e.speed = 0; e.curAct = "sit"; if (d < 2.6 || g.it) { k.hid = null; k.found = g.it ? 0 : 1.6; e.curAct = null; if (!g.it) api.pop(e, "Eek!", 1); } return; }
    k.found = Math.max(0, (k.found || 0) - dt);
    if (g.it) { e.curAct = null; if (d < 3) flee(api, e, p, 2.6, dt); else { e.speed = 0; e.curAct = "chat"; api.faceTo(e, p.x, p.z); } return; }          // someone else is it: they cheer and keep out of the way
    e.curAct = null;
    if (g.o.hide && !k.goal && d > 6 && (k.idea -= dt) < 0) { k.idea = 4 + Math.random() * 6; const h = HIDES.filter((q) => !g.kids.some((o) => o.goal === q) && Math.hypot(q[0] - p.x, q[1] - p.z) > 6).sort((a, b) => Math.hypot(a[0] - e.x, a[1] - e.z) - Math.hypot(b[0] - e.x, b[1] - e.z))[0]; if (h) k.goal = h; }
    if (k.goal) { if (d < 3.2) k.goal = null; else { if (Math.hypot(k.goal[0] - e.x, k.goal[1] - e.z) < 0.5) { k.hid = k.goal; k.goal = null; return; } const m = chase(api, e, { x: k.goal[0], z: k.goal[1] }, g.o.flee, dt); if (m < 0.3 && (k.lost = (k.lost || 0) + dt) > 1.2) { k.lost = 0; k.goal = null; } return; } }
    // dodging: a quick sidestep when she is almost on them
    let v = g.o.flee; if (g.o.dodge && d < 2.0 && k.dodge <= 0) { k.dodge = 2.6; const s = Math.random() < 0.5 ? 1 : -1, x = (e.x - p.x) / d, z = (e.z - p.z) / d; e.way = [z * s + x * 0.3, -x * s + z * 0.3]; e.think = 0.32; }
    k.dodge = Math.max(0, k.dodge - dt); if (k.dodge > 2.2) v *= 1.35;
    if (d > 7.5) { e.speed = 0; api.faceTo(e, p.x, p.z); if (Math.random() < dt * 0.12) api.pop(e, ["Can't catch me!", "Over here, Mary!", "Too slow!"][(Math.random() * 3) | 0], 1.3); return; }
    flee(api, e, p, d < 4.5 ? v : v * 0.75, dt);
  }

  function pops(g, text, e, api, bad) { const s = api.toScreen(e.x, api.headY(e) + 0.4, e.z), el = document.createElement("div"); el.className = "ng-pop" + (bad ? " bad" : ""); el.textContent = text; el.style.left = s.x / 0.75 + "px"; el.style.top = s.y / 0.75 + "px"; g.ui.appendChild(el); g.pop.push({ el, t: 0, y: s.y / 0.75 }); }
  function add(g, n) { g.pts = Math.max(0, g.pts + n); g.total = Math.max(0, g.total + n); }

  async function play(api, o = {}) {
    const mod = o.mod || {}, p = api.player, kids = api.ents.filter((e) => e.hsKid).slice(0, 4); if (kids.length < 3) return null;
    let again = false, quit = false, res = null;
    const g = G = dbg = { r: window.__tagFrom || 0, total: 0, pts: 0, tags: 0, t: LEN, it: null, freeT: 0, free: 0, safe: 0, live: false, paused: false, pop: [], C, R, bot: window.__tagAuto || 0 };
    g.kids = kids.map((e, i) => ({ e, i, plays: false, rest: 0, idea: 3 + i, dodge: 0, saved: { update: e.update, route: e.route, greet: e.greet, ri: e.ri, wait: e.wait, home: e.home, x: e.x, z: e.z, face: e.face, act: e.curAct, talk: e.talk } }));
    for (const k of g.kids) { const e = k.e; e.route = null; e.greet = null; e.nav = null; e.curAct = null; e.update = (_, dt) => kidUpdate(api, k, dt); }
    g.others = api.ents.filter((e) => e.map === "out" && !e.hsKid && e !== p && !e.ghost && Math.hypot(e.x - C.x, e.z - C.z) < R + 14);
    document.body.classList.add("ng-play"); api.noFocus = true;
    g.ui = VGGames.el("", `<div class="ng-pill"></div>`); const box = g.ui.firstChild;
    // a dashed ring on the ground follows whoever is "it"; pebbles mark how far the game goes
    const mk = (r0, r1, col) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 30, 1), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; api.maps.out.group.add(m); return m; };
    g.ring = mk(0.62, 0.8, "#ff6a3a"); g.edge = new THREE.Group(); { const geo = new THREE.SphereGeometry(0.13, 8, 6), mat = new THREE.MeshStandardMaterial({ color: "#f4e6c4", roughness: 1 }); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832, x = C.x + Math.sin(a) * R, z = C.z + Math.cos(a) * R, y = api.maps.out.grid.maxAt(x, z, 0.1); if (y > 0.3) continue; const m = new THREE.Mesh(geo, mat); m.position.set(x, y + 0.04, z); m.scale.y = 0.6; g.edge.add(m); } api.maps.out.group.add(g.edge); }
    api.onPause = async () => { if (g.paused || !g.live) return; g.paused = true; const c = await VGGames.pauseCard("Tag Around the Well"); if (c) { again = c === 1; quit = true; } g.paused = false; };
    try {
      while (!quit) {
        g.r++; g.o = round(g.r, mod); g.t = LEN; g.pts = 0; g.it = null; g.live = false; g.safe = 0;
        api.lock(true);
        try {
          await api.fade(true, 240); if (api.cur.id !== "out") api.gotoMap("out", 48, 42.6, 0);
          api.place(p, "out", 48, 42.6, Math.PI); p.vx = p.vz = 0; p.turn = p.face = Math.PI; api.cine(null);
          const POS = [[42.8, 37.4], [48.4, 32.2], [53.4, 37.8], [44.2, 33.6]];
          g.kids.forEach((k, i) => { k.plays = i < g.o.kids; k.goal = k.hid = null; k.rest = 0; k.e.way = null; k.e.curAct = null; const q = k.plays ? POS[i] : [44.0, 45.0]; api.place(k.e, "out", q[0], q[1], 0); });
          await api.wait(120); await api.fade(false, 280);
        } finally { api.lock(false); }
        hud(g, box);
        if (g.r > 1) await VGGames.roundCard(`Round ${g.r}`, `Score ${g.o.need} in 60 seconds`, [NEWS[Math.min(g.r, NEWS.length - 1)]]);
        await VGGames.countdown(api, "You're it!"); if (!VG.isRunning() || !G) return null;
        g.live = true; let hudT = 0;
        while (!quit && g.t > 0) {
          const dt = (await api.frame()) || 1 / 30; if (!VG.isRunning() || !G) return null; if (g.paused) continue;
          g.t = Math.max(0, g.t - dt); g.safe = Math.max(0, g.safe - dt); step(api, g, dt);
          if ((hudT -= dt) <= 0) { hudT = 0.1; hud(g, box); }
        }
        g.live = false; hud(g, box); if (quit) break;
        const won = g.pts >= g.o.need; Sound.sfx(won ? "chime" : "denied"); Input.rumble && Input.rumble(won ? "big" : "deny");
        for (const k of g.kids) if (k.plays && won) api.pop(k.e, ["Again! Again!", "You're quick, Mary!", "One more!"][k.i % 3], 1.6);
        await api.wait(won ? 900 : 700);
        if (!won) { res = { score: Math.round(g.total), round: g.r, tags: g.tags, title: g.r >= 5 ? "Fastest feet in Nazareth!" : g.r >= 3 ? "What a chase!" : "Out of breath!", lines: [`Round ${g.r}`, `${g.tags} tags`, `${Math.round(g.pts)} of ${g.o.need} this round`] }; break; }
      }
    } finally { clean(api); }
    return again ? play(api, o) : res;
  }
  function step(api, g, dt) {
    const p = api.player;
    if (!g.it) {
      if (g.safe <= 0) for (const k of g.kids) if (k.plays && dist(k.e, p) < p.r + k.e.r + 0.34) {
        const extra = k.hid || k.found > 0 ? 5 : 0; g.tags++; add(g, 10 + extra); pops(g, extra ? "Found you! +15" : "Tag! +10", k.e, api); Sound.sfx("catch"); Input.rumble && Input.rumble("pickup");
        k.hid = k.goal = null; k.e.curAct = null; k.rest = 1.5; g.it = k; g.free = 0; api.pop(k.e, "Now I'm it!", 1.1); break;
      }
    } else {
      const k = g.it; if (k.rest <= 0 && Math.hypot(p.x - C.x, p.z - C.z) < R + 1) { g.free += dt; add(g, dt * 2); }          // running off through the village earns nothing
      if (k.rest <= 0 && dist(k.e, p) < p.r + k.e.r + 0.2) { add(g, -5); pops(g, "Caught! -5", p, api, true); Sound.sfx("denied"); Input.rumble && Input.rumble("land"); g.it = null; g.safe = 1.3; api.pop(k.e, "Got you!", 1.2); }
      else if (g.free >= FREE) { add(g, 10); pops(g, "Got away! +10", p, api); Sound.sfx("chime"); api.pop(k.e, "Phew! You win!", 1.4); g.it = null; g.safe = 0.8; }
    }
    const w = g.it ? g.it.e : p; g.ring.position.set(w.x, w.y + 0.08, w.z); g.ring.material.color.set(g.it ? "#ff5a2a" : "#ffd45a");
    for (let i = g.pop.length - 1; i >= 0; i--) { const q = g.pop[i]; q.t += dt; q.el.style.top = q.y - q.t * 46 + "px"; q.el.style.opacity = Math.max(0, 1 - q.t * q.t); if (q.t > 1) { q.el.remove(); g.pop.splice(i, 1); } }
  }
  function hud(g, box) {
    const far = G && Math.hypot(VG.api.player.x - C.x, VG.api.player.z - C.z) > R + 1;
    box.innerHTML = `<span>⏱ <b class="${g.t < 10 ? "low" : ""}">${Math.ceil(g.t)}</b></span><span>Round ${g.r} &nbsp;<b>${Math.floor(g.pts)}</b> / ${g.o.need}</span><span>${far && g.it ? "Stay near the well!" : g.it ? `${ICON[g.it.i]} is it. Run! ${Math.max(0, Math.ceil(FREE - g.free))}` : "You're it!"}</span><small>Total ${Math.floor(g.total)}</small>`;
  }
  function clean(api) {
    const g = G; G = null; if (!g) return;
    g.ui.remove(); for (const m of [g.ring, g.edge]) m && m.parent && m.parent.remove(m);
    for (const k of g.kids) { const e = k.e, s = k.saved; e.update = s.update; e.route = s.route || [[s.x, s.z, 1e9, s.act || "chat", s.home]]; e.greet = s.greet; e.ri = s.ri || 0; e.wait = 0.5; e.home = s.home; e.nav = null; e.curAct = null; e.hx = e.hz = 0; e.way = null; }
    api.noFocus = false; api.onPause = null; document.body.classList.remove("ng-play");
  }
  return { play, teardown: (api) => { try { clean(api); } catch (e) { G = null; } }, debug: () => dbg, playing: () => !!G };
})();
