// The Full Jar Run (Bobby, 2026-12-27): a race from the well to Mary's door with a full jar on her head.
//   VGRun.play(api, { mod, daily }) -> { score, water, time, title, lines } or null when stopped
//   Gold rings on the ground mark the way through the village; goats and children cross the lane on their own steady paces,
//   so a good player can learn them. Bumps, sharp turns and hops spill water (the same water as the morning chore, makeSlosh
//   in js/vg-nazareth.js). Score: 10 for each percent of water left, plus 60 for each second under 45. The best run comes back as a faint Mary to race.
// The race and its scoring are imagined, not from Scripture. The camera is the calm village camera, unchanged.
const VGRun = (() => {
  const START = [44.2, 39.8, Math.PI];
  // the way home: rings to pass in order (x, z, reach)
  const RINGS = [[45.6, 34.2, 2.2], [47.6, 28.0, 2.4], [42.0, 27.6, 2.4], [36.4, 27.0, 2.4], [36.9, 36.6, 2.3], [36.5, 45.6, 2.0], [31.6, 48.4, 2.2], [25.6, 43.0, 2.4], [24.0, 38.2, 2.3], [17.2, 36.0, 2.3], [13.8, 31.4, 1.9], [13.75, 25.4, 1.7], [9.0, 21.2, 1.7]];
  const PAR = 45;                       // seconds that still earn a time bonus
  // who crosses the way: kind, from, to, seconds for one crossing, a head start in the rhythm. Extra ones come out on "Goats on the lane" days
  const CROSS = [
    { kind: "goat", a: [44.4, 25.6], b: [44.2, 30.4], s: 2.9, o: 0.2 }, { kind: "kid", a: [38.9, 24.6], b: [38.7, 29.6], s: 1.9, o: 0.9 },
    { kind: "goat", a: [34.6, 39.2], b: [39.4, 39.4], s: 2.7, o: 1.2 }, { kind: "kid", a: [39.6, 43.0], b: [35.4, 42.8], s: 1.8, o: 0.1 },
    { kind: "goat", a: [28.6, 46.9], b: [28.4, 50.6], s: 2.4, o: 1.6 }, { kind: "kid", a: [22.6, 40.6], b: [27.4, 40.4], s: 2.0, o: 0.7 },
    { kind: "goat", a: [20.4, 34.2], b: [20.8, 39.2], s: 2.6, o: 0.5 }, { kind: "kid", a: [11.6, 33.4], b: [16.4, 33.2], s: 2.1, o: 1.1 },
    { kind: "goat", a: [40.4, 30.2], b: [40.6, 25.4], s: 2.5, o: 1.5, extra: true }, { kind: "goat", a: [39.0, 34.4], b: [35.6, 34.6], s: 2.2, o: 0.4, extra: true },
    { kind: "goat", a: [33.8, 47.4], b: [33.6, 50.8], s: 2.1, o: 1.0, extra: true }, { kind: "goat", a: [27.6, 44.8], b: [23.4, 45.0], s: 2.3, o: 0.2, extra: true },
    { kind: "goat", a: [17.6, 33.2], b: [16.6, 38.6], s: 2.4, o: 1.3, extra: true },
  ];
  let G = null, dbg = null;
  const hy = (api, x, z) => { const y = api.maps.out.grid.at(x, z); return y > 50 ? 0 : y; };

  // ---------------------------------------------------------------- the way, drawn on the ground
  function track(api) {
    const out = api.maps.out, g = new THREE.Group(), rings = [], T = THREE;
    const gold = new T.MeshBasicMaterial({ color: "#ffd45a", transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
    const dot = new T.MeshBasicMaterial({ color: "#ffcf50", transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
    RINGS.forEach(([x, z, r], i) => { const m = new T.Mesh(new T.RingGeometry(r - 0.22, r, 44), gold.clone()); m.rotation.x = -Math.PI / 2; m.position.set(x, hy(api, x, z) + 0.07, z); m.renderOrder = 2; g.add(m); rings.push(m);
      if (i === RINGS.length - 1) { const f = new T.Mesh(new T.CircleGeometry(r - 0.3, 36), dot.clone()); f.material.opacity = 0.35; f.rotation.x = -Math.PI / 2; f.position.copy(m.position); f.renderOrder = 2; g.add(f); } });
    const pts = [[START[0], START[1], 0], ...RINGS], list = [];
    for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az); for (let d = 1.1; d < L; d += 1.25) list.push([ax + (bx - ax) * d / L, az + (bz - az) * d / L, i - 1]); }
    const dots = list.map(([x, z, leg]) => { const m = new T.Mesh(track.geo || (track.geo = new T.CircleGeometry(0.17, 14)), leg % 2 ? dot : dot); m.rotation.x = -Math.PI / 2; m.position.set(x, hy(api, x, z) + 0.06, z); m.renderOrder = 2; g.add(m); return { m, leg }; });
    out.group.add(g); return { g, rings, dots };
  }

  // ---------------------------------------------------------------- goats and children crossing
  function crossers(api, extra) {
    const kids = api.ents.filter((e) => e.hsKid), list = []; let k = 0;
    for (const c of CROSS) {
      if (c.extra && !extra) continue;
      let e; const saved = {};
      if (c.kind === "kid") {
        e = kids[k++]; if (!e) continue;
        Object.assign(saved, { update: e.update, route: e.route, greet: e.greet, ri: e.ri, wait: e.wait, home: e.home, x: e.x, z: e.z, face: e.face, act: e.curAct });
      } else { e = VGGames.hooks().goat(c.a[0], c.a[1]); e.mine = true; }
      e.route = null; e.greet = null; e.nav = null; e.curAct = null; api.place(e, "out", c.a[0], c.a[1], 0);
      e.update = (q, dt) => cross(api, q, c, dt); e.cool = 0; list.push({ e, saved });
    }
    return list;
  }
  // each one walks to and fro on the clock; Mary in the way makes them wait, and touching them jogs the jar
  function cross(api, e, c, dt) {
    if (!G || G.paused) { e.speed = 0; return; }
    const t = Math.max(0, G.t) + c.o + (G.t < 0 ? 0 : 0), per = c.s + 0.55, n = Math.floor(t / per), u = Math.min(1, (t % per) / c.s), back = n % 2 === 1;
    const f = back ? c.b : c.a, g = back ? c.a : c.b, tx = f[0] + (g[0] - f[0]) * u, tz = f[1] + (g[1] - f[1]) * u, dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz);
    const top = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]) / c.s * 1.6;
    if (d > 0.03) { const m = Math.min(d, top * dt); e.turn = Math.atan2(g[0] - f[0], g[1] - f[1]); api.moveEnt(e, dx / d * m, dz / d * m); e.speed = u < 1 ? Math.min(3, d / Math.max(dt, 0.01)) : 0; if (u < 1) e.speed = Math.max(1.4, e.speed); } else e.speed = 0;
    e.cool = Math.max(0, (e.cool || 0) - dt);
    const p = api.player; if (G.t > 0 && !e.cool && Math.hypot(p.x - e.x, p.z - e.z) < p.r + e.r + 0.13 && Math.abs(p.y - e.y) < 0.8) {
      e.cool = 1.4; G.bumps++; G.jar.bump(); Sound.sfx("thud"); Input.rumble && Input.rumble("land"); api.pop(e, c.kind === "goat" ? "Meh!" : ["Oops! Sorry, Mary!", "Whoa!", "Careful!"][(Math.random() * 3) | 0], 1.2);
    }
  }

  // ---------------------------------------------------------------- the ghost: the best run, played back
  function makeGhost(api, data) {
    if (!data || !data.p || data.p.length < 8) return null;
    const e = api.makeEnt({ kind: "ghost", map: "out", name: "Best run", x: data.p[0] / 20, z: data.p[2] / 20, face: 0, r: 0.3, fig: "mary", look: api.player.look });
    e.fly = true; e.ghost = true; e.update = () => {};
    const ms = e.c && e.c.meshes ? e.c.meshes : []; for (const m of ms) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.34; m.material.depthWrite = false; if (m.material.emissive) { m.material.emissive.set("#ffd98a"); m.material.emissiveIntensity = 0.35; } m.castShadow = false; m.renderOrder = 3; }
    if (e.c && e.c.meshes) Figures.setShadow(e.c, false);
    return { e, p: data.p, t: data.t };
  }
  function ghostStep(gh, t) {
    const n = gh.p.length / 4, f = Math.max(0, Math.min(n - 1.001, t * 10)), i = Math.floor(f), u = f - i, q = (k, j) => gh.p[(i + k) * 4 + j] / 20, e = gh.e;
    e.x = q(0, 0) + (q(1, 0) - q(0, 0)) * u; e.y = q(0, 1) + (q(1, 1) - q(0, 1)) * u; e.z = q(0, 2) + (q(1, 2) - q(0, 2)) * u; e.turn = gh.p[i * 4 + 3] / 20; e.ground = true;
    e.speed = t > 0 && f < n - 1.01 ? Math.hypot(q(1, 0) - q(0, 0), q(1, 2) - q(0, 2)) * 10 : 0; if (e.mesh) e.mesh.visible = t < gh.t + 1.2;
  }

  // ---------------------------------------------------------------- the race
  async function play(api, o = {}) {
    const H = VGGames.hooks(), J = H.jarRun, mod = o.mod || {}, p = api.player; if (!J) return null;
    const saved = o.daily ? null : (H.loadV().games || {}).runGhost;
    let again = false, res = null;
    G = dbg = { t: -1, next: 0, bumps: 0, jar: J, paused: false, rec: [], recT: 0, crossers: [], RINGS, START };
    api.lock(true); document.body.classList.add("ng-play");
    let pill = null;
    try {
      await api.fade(true, 260); if (api.cur.id !== "out") api.gotoMap("out", START[0], START[1], START[2]);
      api.place(p, "out", START[0], START[1], START[2]); p.vx = p.vz = 0; p.turn = p.face = START[2];
      G.track = track(api); G.crossers = crossers(api, !!mod.goats); G.ghost = makeGhost(api, saved); if (G.ghost) ghostStep(G.ghost, 0);
      J.begin(); api.noFocus = true; api.cine(null);
      pill = G.pill = VGGames.el("", `<div class="ng-pill"></div><div class="ng-tip">Through the gold rings to Mary's door</div>`);
      await api.wait(200); await api.fade(false, 320);
    } finally { api.lock(false); }
    try {
      api.onPause = async () => { if (!G || G.paused) return; G.paused = true; const c = await VGGames.pauseCard("Full Jar Run"); if (!G) return; if (c) { again = c === 1; G.quit = true; } G.paused = false; };
      await VGGames.countdown(api); G.t = 0; J.settle();
      const box = pill.querySelector(".ng-pill"), tip = pill.querySelector(".ng-tip"); setTimeout(() => tip.remove(), 5000);
      let last = "";
      for (;;) {
        const dt = (await api.frame()) || 1 / 30; if (!VG.isRunning() || !G) return null;
        if (G.quit) break; if (G.paused || api.locked()) { continue; }
        G.t += dt; const [rx, rz, rr] = RINGS[G.next];
        if (Math.hypot(p.x - rx, p.z - rz) < rr && (G.next < RINGS.length - 1 || p.y > 0.8)) { G.next++; Sound.sfx("catch"); Input.rumble && Input.rumble("tick"); }
        G.recT -= dt; while (G.recT <= 0) { G.recT += 0.1; G.rec.push(Math.round(p.x * 20), Math.round(p.y * 20), Math.round(p.z * 20), Math.round(p.turn * 20)); }
        if (G.ghost) ghostStep(G.ghost, G.t);
        if (G.next !== G.seen) { G.seen = G.next; G.track.rings.forEach((m, i) => { m.visible = i >= G.next && i < G.next + 3; m.material.opacity = i === G.next ? 0.95 : 0.4; }); for (const d of G.track.dots) d.m.visible = d.leg >= G.next && d.leg < G.next + 3; }
        const w = J.pct(), txt = `<span>💧 <b class="${w < 40 ? "low" : ""}">${w}%</b></span><span>⏱ <b>${G.t.toFixed(1)}</b></span><small>${Math.min(G.next, RINGS.length)} of ${RINGS.length} rings</small>${G.ghost ? `<small>Best ${saved.t.toFixed(1)}s</small>` : ""}`;
        if (txt !== last) { box.innerHTML = txt; last = txt; }
        const dry = w < 4, home = G.next >= RINGS.length;
        if (home || dry || G.t > 150) {
          api.lock(true); p.vx = p.vz = 0; Sound.sfx(home ? "chime" : "denied"); Input.rumble && Input.rumble(home ? "big" : "deny");
          const t = Math.round(G.t * 10) / 10, water = dry ? 0 : w, bonus = home ? Math.max(0, Math.round((PAR - t) * 60)) : 0, score = home ? water * 10 + bonus : G.next * 20;
          try { await api.wait(home ? 900 : 1100); } finally { api.lock(false); }
          res = { score, water: home ? water : 0, time: home ? t : 999, title: !home ? (dry ? "The jar ran dry" : "The sun got too high") : water >= 85 ? "Hardly a drop lost!" : "Home with the water!", lines: home ? [`${water}% of the water`, `${t.toFixed(1)} seconds`, G.bumps ? `${G.bumps} bump${G.bumps > 1 ? "s" : ""}` : "No bumps"] : [`${G.next} of ${RINGS.length} rings`] };
          // the best scoring run is the one that comes back as the ghost
          if (!o.daily && home) { const r = VGGames.rec("run"); if (!saved || r.best == null || score > r.best) H.saveV("runGhost", (v) => { v.games = v.games || {}; v.games.runGhost = { t, p: G.rec.slice(0, 6400) }; }); }
          break;
        }
      }
    } finally { clean(api); }
    return again ? play(api, o) : res;
  }
  function clean(api) {
    const g = G; G = null; if (!g) return;
    if (g.jar) g.jar.end(); if (g.pill) g.pill.remove(); if (g.track) { g.track.g.parent && g.track.g.parent.remove(g.track.g); g.track.g.traverse((m) => { if (m.isMesh) { if (m.geometry !== track.geo) m.geometry.dispose(); m.material.dispose(); } }); }
    if (g.ghost) api.removeEnt(g.ghost.e);
    for (const { e, saved } of g.crossers) { if (e.mine) { api.removeEnt(e); continue; } api.place(e, "out", saved.x, saved.z, saved.face || 0); e.update = saved.update; e.route = saved.route; e.greet = saved.greet; e.ri = saved.ri || 0; e.wait = 0.5; e.home = saved.home; e.nav = null; e.curAct = saved.act; }
    api.noFocus = false; api.onPause = null; document.body.classList.remove("ng-play");
  }
  return { play, teardown: (api) => { try { clean(api); } catch (e) { G = null; } }, debug: () => dbg, RINGS, START };
})();
