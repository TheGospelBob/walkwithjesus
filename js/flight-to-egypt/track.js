// The Flight to Egypt: what stands on the road. Hand-made three-lane rows, chosen by how far the cart has come,
// drawn from fixed pools. Every row leaves a way through, and the lamps always mark a safe one.
//   .  open     L  low, jump it (campfire, jars, boulder)     H  high, duck it (awning)     F  full, go round it (crates)
const FlightTrack = (() => {
  const LANES = [-2.3, 0, 2.3];
  // rows: [lanes, lane the lamps follow, seconds until the next row]; from / to: how hard, 0..1
  const PATTERNS = [
    { from: 0, to: .35, w: 3, rows: [["L..", 1, 1.35], ["..L", 1, 1.35]] },
    { from: 0, to: .35, w: 3, rows: [[".L.", 1, 1.5]] },
    { from: 0, to: .4, w: 3, rows: [["F..", 1, 1.35], ["..F", 0, 1.35]] },
    { from: 0, to: .4, w: 2, rows: [[".H.", 1, 1.5]] },
    { from: 0, to: .5, w: 2, rows: [[".F.", 0, 1.35], ["F..", 1, 1.3]] },
    { from: .12, to: .8, w: 3, rows: [["FF.", 2, 1.4], ["..L", 2, 1.3]] },
    { from: .12, to: .8, w: 3, rows: [["F.F", 1, 1.35], [".L.", 1, 1.4]] },
    { from: .12, to: .8, w: 3, rows: [[".FF", 0, 1.35], ["FH.", 1, 1.45]] },
    { from: .15, to: 1, w: 3, rows: [["LLL", 1, 1.5]] },
    { from: .15, to: 1, w: 2, rows: [["HFH", 2, 1.5], [".L.", 2, 1.2]] },
    { from: .2, to: 1, w: 3, rows: [["F.L", 1, 1.15], ["L.F", 1, 1.15], [".F.", 0, 1.3]] },
    { from: .2, to: 1, w: 3, rows: [["FHF", 1, 1.45], [".L.", 1, 1.3]] },
    { from: .3, to: 1, w: 3, rows: [["FLF", 1, 1.4], ["F.F", 1, 1.2]] },
    { from: .3, to: 1, w: 2, rows: [["HHH", 0, 1.55]] },
    { from: .35, to: 1, w: 3, rows: [["FF.", 2, 1.3], [".FF", 0, 1.45], ["F.F", 1, 1.3]] },
    { from: .4, to: 1, w: 3, rows: [["LFH", 0, 1.35], ["HFL", 2, 1.4]] },
    { from: .45, to: 1, w: 3, rows: [["LLL", 1, 1.35], ["F.F", 1, 1.15], ["LLL", 1, 1.4]] },
    { from: .5, to: 1, w: 3, rows: [["FHF", 1, 1.35], ["FLF", 1, 1.4]] },
    { from: .55, to: 1, w: 3, rows: [["FFL", 2, 1.35], ["LFF", 0, 1.45]] },
    { from: .6, to: 1, w: 3, rows: [["LLL", 0, 1.3], ["HHH", 0, 1.35], ["F.F", 1, 1.3]] },
    { from: .7, to: 1, w: 3, rows: [["FFH", 2, 1.3], ["F.L", 1, 1.15], ["HFF", 0, 1.4]] },
  ];
  const KINDS = { campfire: { lane: "L", half: .62, n: 7 }, jars: { lane: "L", half: .42, n: 7 }, boulder: { lane: "L", half: .55, n: 7 }, awning: { lane: "H", half: 1.0, n: 9 }, crates: { lane: "F", half: .72, n: 12 }, gap: { lane: "L", half: 1.0, n: 6 }, nose: { lane: "F", half: .9, n: 2 } };   // gap: boards missing from the bridge; nose: the rocks where the road divides
  const MODEL = { campfire: ["obstacle_campfire", "campfire", "flame"], jars: ["obstacle_terracotta_jars", "jars"], boulder: ["obstacle_boulder", "boulder"], awning: ["obstacle_tent_awning", "awning"], crates: ["obstacle_crate_stack", "crates"] };
  const LAMPS = 130, pools = {}, list = []; let lampClay, lampFar, lampGlow, fireLight, powers = {}, next = 0, lampAt = 0, seed = 1, lastProv = 0, provs = [], lastPower = 0, endAt = Infinity, lastRow = null, lastKind = "", halos, safeWas = -1, rowWas = 0;
  let fork = { g: null, s: -999 }; const FORKED = 52;
  const lamps = []; const R = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Z = new THREE.Vector3();
  function init(scene) {
    const mats = FlightKit.mats, glowMap = FlightKit.soft("rgba(255,140,50,.55)", "rgba(0,0,0,0)"), haloM = new THREE.MeshBasicMaterial({ map: glowMap, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }), haloG = new THREE.PlaneGeometry(6.4, 6.4).rotateX(-Math.PI / 2), shM = new THREE.MeshBasicMaterial({ map: FlightKit.soft("rgba(18,16,22,.7)", "rgba(18,16,22,0)"), transparent: true, depthWrite: false }), shG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    { const f = new THREE.Group(), r = FlightKit.part("env_fork_rocks", "ridge").clay; r.translate(-8, 0, 0); const add = (g, z, rot) => { const m = new THREE.Mesh(g, mats.clay); m.position.z = -z; m.rotation.y = rot; m.castShadow = m.receiveShadow = true; f.add(m); }; add(FlightKit.part("env_fork_rocks", "nose").clay, 0, 0); [7.4, 19, 30.6, 42.2].forEach((z, i) => add(r, z, i % 2 ? Math.PI : 0)); f.visible = false; scene.add(f); fork.g = f; }
    for (const k of ["gap", "nose"]) { pools[k] = []; for (let i = 0; i < KINDS[k].n; i++) { const g = new THREE.Group(); g.visible = false; scene.add(g); pools[k].push({ g, veil: null, flame: null, kind: k, code: KINDS[k].lane, half: KINDS[k].half, on: false, s: 0, lane: 0, hit: 0, tilt: 0 }); } list.push(...pools[k]); }
    for (const k in MODEL) {
      const [r, c, f] = MODEL[k], A = FlightKit.part(r, c), F = f && FlightKit.part(r, f); pools[k] = [];
      for (let i = 0; i < KINDS[k].n; i++) { const g = new THREE.Group(), m = new THREE.Mesh(A.clay, k === "awning" ? Object.assign(mats.clay.clone(), { transparent: true }) : mats.clay); m.castShadow = true; m.receiveShadow = true; g.add(m); let flame = null; const glowG = (F && F.glow) || A.glow; if (A.glow) g.add(new THREE.Mesh(A.glow, mats.glow)); if (F && F.glow) { flame = new THREE.Mesh(F.glow, mats.glow); g.add(flame); const h = new THREE.Mesh(haloG, haloM); h.position.y = .06; h.renderOrder = 2; g.add(h); }
        const sh = new THREE.Mesh(shG, shM); sh.scale.set(k === "awning" ? 3 : 2.9, 1, k === "awning" ? 3 : KINDS[k].half * 2 + 1.3); sh.position.y = .03; sh.renderOrder = 1; g.add(sh); g.visible = false; scene.add(g); pools[k].push({ g, veil: k === "awning" ? m.material : null, flame, kind: k, code: KINDS[k].lane, half: KINDS[k].half, on: false, s: 0, lane: 0, hit: 0, tilt: 0 }); }
      list.push(...pools[k]);
    }
    const L = FlightKit.part("pickup_oil_lamp", "oil_lamp"), LF = FlightKit.part("pickup_oil_lamp", "flame"); lampClay = new THREE.InstancedMesh(L.clay, new THREE.MeshLambertMaterial({ map: mats.clay.map, vertexColors: true, side: THREE.DoubleSide, emissive: "#c07a18", emissiveIntensity: .66 }), LAMPS); lampFar = new THREE.InstancedMesh(FlightKit.part("lod_oil_lamp", "oil_lamp").clay, lampClay.material, LAMPS); lampGlow = new THREE.InstancedMesh(LF.glow, mats.glow, LAMPS); halos = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: FlightKit.soft("rgba(255,180,80,.55)", "rgba(0,0,0,0)"), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }), LAMPS);
    for (const o of [lampClay, lampFar, lampGlow, halos]) { o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(o); } for (let i = 0; i < LAMPS; i++) lamps.push({ on: false, s: 0, x: 0, y: 0, pull: false });
    const bright = Object.assign(mats.clay.clone(), { emissive: new THREE.Color("#ffd9a0"), emissiveMap: mats.clay.map, emissiveIntensity: .34 });
    { const A = FlightKit.part("pickup_desert_provisions", null); for (let i = 0; i < 3; i++) { const g = new THREE.Group(), s = FlightWorld.glowSprite("rgba(150,205,235,.55)", 2.7); g.add(new THREE.Mesh(A.clay, bright), s); s.position.y = .6; g.visible = false; scene.add(g); provs.push({ g, on: false, s: 0, lane: 1, y: 0 }); } }
    for (const [k, r] of [["shield", "pickup_angels_shield"], ["magnet", "pickup_guiding_light"]]) { const A = FlightKit.part(r, null), g = new THREE.Group(); if (A.clay) g.add(new THREE.Mesh(A.clay, k === "shield" ? Object.assign(bright.clone(), { emissiveIntensity: .48 }) : bright)); if (A.glow) g.add(new THREE.Mesh(A.glow, mats.glow)); const s = FlightWorld.glowSprite("rgba(255,214,120,.8)", 2.6); s.position.set(0, k === "shield" ? .72 : .45, k === "shield" ? -.7 : 0); g.add(s); g.scale.setScalar(k === "shield" ? 1.1 : 1.25); g.visible = false; scene.add(g); powers[k] = { g, s1: s, size: k === "shield" ? 3.2 : 2.6, on: false, s: 0, lane: 1, kind: k }; }
    fireLight = new THREE.PointLight("#FFA84C", 0, 11, 1.5); scene.add(fireLight);
  }
  function reset(sd, end, from) { seed = Math.max(1, sd | 0); endAt = end || Infinity; next = (from || 0) + 46; lampAt = 0; lastPower = next + 14; lastProv = next - 16; fork.s = -999; fork.g.visible = false; done = null; lastRow = null; for (const p of provs) { p.on = false; p.g.visible = false; } safeWas = -1; for (const o of list) { o.on = false; o.g.visible = false; } for (const l of lamps) l.on = false; for (const k in powers) { powers[k].on = false; powers[k].g.visible = false; } }
  function lamp(s, lane, y, x) { if (s > endAt + 12) return; for (const l of lamps) if (!l.on) { l.on = true; l.s = s; l.x = x === undefined ? LANES[lane] : x; l.y = y; l.pull = false; return; } }
  function place(code, lane, s) {
    let k = code === "H" ? "awning" : code === "F" ? "crates" : null; if (!k) { const c = ["campfire", "jars", "boulder"].filter((q) => q !== lastKind); k = c[Math.floor(R() * c.length)]; lastKind = k; }
    const o = pools[k].find((q) => !q.on); if (!o) return; o.on = true; o.s = s; o.lane = lane; o.hit = 0; o.tilt = 0; o.passed = false; o.close = false; o.g.visible = true; o.g.position.set(LANES[lane], 0, -999); o.g.rotation.set(0, k === "crates" ? (R() < .5 ? .06 : -.05) : k === "awning" ? 0 : (R() - .5) * .5, 0); o.g.scale.set(1, k === "crates" ? 1 : 1, 1);
  }
  const spot = (d) => { const p = FlightRoad.at(d); return p && !(p.kind === "rest" && endAt === Infinity) ? p : null; };   // Endless Mode never stops to rest
  let done = null; const put = (kind, lane, s) => { const o = pools[kind].find((q) => !q.on); if (!o) return; Object.assign(o, { on: true, s, lane, hit: 0, tilt: 0, passed: false, close: false }); o.g.visible = true; o.g.position.set(LANES[lane], 0, -999); };
  const arc = (s, lane, speed) => { const span = speed * .55; for (let i = -3; i <= 3; i++) { const q = i / 3.6, u = .5 + q * .5; lamp(s + q * span * .5, lane, .55 + 2.3 * 4 * u * (1 - u) * .86); } };
  // the special places: rows made by hand for the fork and the bridge; a resting place is left empty
  function special(p, speed) {
    if (p.kind === "fork") {     // one side has more to jump and many more lamps, the other is easy and has the provisions
      const rich = R() < .5 ? 0 : 2, easy = 2 - rich; fork.s = p.s; put("nose", 1, p.s); const rows = speed > 22 ? [15, 43] : [14, 29, 44];
      for (const a of rows) { place("L", rich, p.s + a); arc(p.s + a, rich, speed); } for (let a = 5; a < 52; a += 2.3) if (!rows.some((r) => Math.abs(a - r) < speed * .3)) lamp(p.s + a, rich, .55);
      place("L", easy, p.s + 25); for (let i = 0; i < 4; i++) lamp(p.s + 6 + i * 2.4, easy, .55); const v = provs.find((q) => !q.on); if (v) { Object.assign(v, { on: true, s: p.s + 42, lane: easy, y: .3 }); v.g.visible = true; lastProv = p.s + 42; }
    } else if (p.kind === "bridge") {
      const m = FlightRoad.mirrored(Math.round(p.s / FlightRoad.STEP)), L = (l) => m ? 2 - l : l; put("gap", L(0), p.s + 15); put("gap", L(1), p.s + 15); put("gap", L(2), p.s + 25);
      for (let i = 0; i < 6; i++) lamp(p.s + 8 + i * 2.2, L(2), .55); for (let i = 0; i < 6; i++) lamp(p.s + 24 + i * 2.2, L(1), .55);
    }
  }
  // lays rows until the road ahead is full; speed sets the spacing, so a row always leaves time to land and turn
  function lay(dist, speed, hard, shielded) {
    while (next < dist + 175 && next < endAt - 36) {
      const sp1 = spot(next); if (sp1) { if (done !== sp1.s) { done = sp1.s; special(sp1, speed); } next = sp1.to; safeWas = -1; continue; }
      let tot = 0; for (const p of PATTERNS) if (hard >= p.from && hard <= p.to) tot += p.w; let r = R() * tot, pat = PATTERNS[0]; for (const p of PATTERNS) if (hard >= p.from && hard <= p.to) { r -= p.w; if (r <= 0) { pat = p; break; } }
      const mirror = R() < .5;
      for (const [raw, sf, gap] of pat.rows) {
        if (next >= endAt - 36 || spot(next)) break; const row = mirror ? raw[2] + raw[1] + raw[0] : raw, safe = mirror ? 2 - sf : sf, sp = speed; for (let i = 0; i < 3; i++) if (row[i] !== ".") place(row[i], i, next);
        const code = row[safe], step = 2.15;
        // a curving trail across the open road, from the last safe lane to the next one
        if (safeWas >= 0 && safeWas !== safe && next - rowWas < 60 && R() < .7) { const a = rowWas + 9, b = next - 8, n = Math.floor((b - a) / 2.5); if (n > 2) for (let i = 0; i <= n; i++) { const q = i / n, e = q * q * (3 - 2 * q); lamp(a + (b - a) * q, 0, .5, LANES[safeWas] + (LANES[safe] - LANES[safeWas]) * e); } } safeWas = safe; rowWas = next;
        if (R() < .82) {
          if (code === "L") { const span = sp * .55; for (let i = -3; i <= 3; i++) { const q = i / 3.6, u = .5 + q * .5; lamp(next + q * span * .5, safe, .55 + 2.3 * 4 * u * (1 - u) * .86); } }
          else if (code === "H") for (let i = -2; i <= 2; i++) lamp(next + i * 1.7, safe, .28);
          else for (let i = -2; i <= 3; i++) lamp(next + i * step, safe, .55);
        }
        // desert provisions: never on the lamps' own lane; at the top of a jump, or low under an awning
        if (next - lastProv > 150 && R() < .6) { const at = [0, 1, 2].filter((i) => i !== safe && row[i] === "L"), un = [0, 1, 2].filter((i) => i !== safe && row[i] === "H"), c = at.length ? at : un, p = provs.find((q) => !q.on); if (c.length && p) { p.on = true; p.s = next; p.lane = c[Math.floor(R() * c.length)]; p.y = at.length ? 2.4 : .3; p.g.visible = true; lastProv = next; } }
        const pressure = 1.22 - .30 * hard; lastRow = row; next += Math.max(17, sp * Math.max(1.0, gap * pressure)); }
      // now and then, a rare help in an open stretch between two patterns
      if (next - lastPower > 240 && R() < .55 && next < endAt - 90) { const k = R() < .5 && !shielded ? "shield" : "magnet", p = powers[k]; if (!p.on) { p.on = true; p.s = next - sp0(speed); p.lane = Math.floor(R() * 3); p.g.visible = true; lastPower = next; } }
      else if (R() < .4) { const l = Math.floor(R() * 3); next += 6; for (let i = 0; i < 5; i++) lamp(next - 8 + i * 2.15, l, .55); next += 8; }
    }
  }
  const sp0 = (v) => Math.max(8, v * .45);
  // moves everything to where the cart sees it, and reports what the cart touches
  function update(dt, dist, t, rig, magnet, live, hooks) {
    const fr = fork.s - dist; fork.g.visible = fr < 180 && fr > -75; if (fork.g.visible) fork.g.position.z = -fr; rig.block = fr < 3.3 && fr > -FORKED + 1;
    let near = null, nd = 1e9;
    for (const o of list) {
      if (!o.on) continue; const rel = o.s - dist; if (rel < -13) { o.on = false; o.g.visible = false; continue; }
      o.g.position.z = -rel; if (o.veil) { const a = Math.max(.12, Math.min(1, (rel - .4) / 2.4)); o.veil.opacity = a; o.veil.depthWrite = a > .95; }   // cloth thins as it passes over the cart, so the road is never hidden
      if (o.flame) { o.flame.scale.set(1 + .05 * Math.sin(t * 9 + o.s), 1 + .12 * Math.sin(t * 12 + o.s) + .06 * Math.sin(t * 19), 1); const d = Math.abs(rel - 4); if (d < nd) { nd = d; near = o; } }
      if (!live || o.passed) continue; const ahead = o.code === "F" ? 2.55 : 1.55; if (rel - o.half > ahead) continue; if (rel + o.half < (o.kind === "gap" ? .6 : -.55)) { o.passed = true; if (o.close) hooks.close(o); continue; }
      const dx = Math.abs(rig.x - LANES[o.lane]); if (dx > (o.code === "F" ? 1.42 : 1.2)) continue;
      if (o.code === "L" && rig.y > .60) continue; if (o.code === "H" && (rig.duck > 0 || rig.duckK > .55) && rig.y < .5) continue; if (o.code === "H" && rig.y > 2.6) continue;
      hooks.hit(o);
    }
    if (near && nd < 60) { fireLight.position.set(near.g.position.x, 1.1, near.g.position.z); fireLight.intensity += (13 * (1 + .1 * Math.sin(t * 14)) - fireLight.intensity) * Math.min(1, dt * 8); } else fireLight.intensity *= .9;
    let n = 0, nn = 0, nf = 0; for (const l of lamps) {
      if (!l.on) continue; let rel = l.s - dist; if (rel < -6) { l.on = false; continue; }
      if (live) { const dx = Math.abs(l.x - rig.x); if (magnet && rel < 15 && rel > -2) l.pull = true; if (l.pull) { const k = Math.min(1, dt * 9); l.x += (rig.x - l.x) * k; l.y += (rig.y + .8 - l.y) * k; l.s += (dist + 1 - l.s) * k * .6; rel = l.s - dist; } if (rel < 3.0 && rel > -1.2 && dx < 1.3 && Math.abs(l.y - .7 - rig.y) < 1.25) { l.on = false; hooks.lamp(l.x, l.y, -rel); continue; } }
      P.set(l.x, l.y + .09 * Math.sin(t * 3 + l.s * .5), -rel); E.set(0, t * 1.9 + l.s * .22, 0); Q.setFromEuler(E); Z.setScalar(Math.max(.01, Math.min(1, (rel + 2.6) / 1.8))); M.compose(P, Q, Z); if (rel < 24) lampClay.setMatrixAt(nn++, M); else lampFar.setMatrixAt(nf++, M); lampGlow.setMatrixAt(n, M); M.makeScale(Z.x, Z.x, Z.x); M.setPosition(P.x, P.y + .28, P.z + .02); halos.setMatrixAt(n, M); n++;
    }
    lampClay.count = nn; lampFar.count = nf; lampGlow.count = halos.count = n; lampClay.instanceMatrix.needsUpdate = lampFar.instanceMatrix.needsUpdate = lampGlow.instanceMatrix.needsUpdate = halos.instanceMatrix.needsUpdate = true;
    for (const p of provs) { if (!p.on) continue; const rel = p.s - dist; if (rel < -6) { p.on = false; p.g.visible = false; continue; } p.g.position.set(LANES[p.lane], p.y + .08 * Math.sin(t * 2.2 + p.s), -rel); p.g.rotation.y = t * .9; p.g.scale.setScalar(.95 * Math.max(.01, Math.min(1, (rel + 2.6) / 1.8))); if (live && rel < 2.4 && rel > -1.1 && Math.abs(LANES[p.lane] - rig.x) < 1.25 && (p.y > 1 ? rig.y > .75 : rig.y < 1)) { p.on = false; p.g.visible = false; hooks.provisions(LANES[p.lane], p.y + .6, -rel); } }
    for (const k in powers) { const p = powers[k]; if (!p.on) continue; const rel = p.s - dist; if (rel < -6) { p.on = false; p.g.visible = false; continue; } p.g.position.set(LANES[p.lane], .75 + .12 * Math.sin(t * 2.4), -rel); p.g.rotation.y = Math.sin(t * 1.6) * .45; { const q = p.size * (1 + .10 * Math.sin(t * 2.6)); p.s1.scale.set(q, q, 1); } if (live && rel < 2.6 && rel > -1 && Math.abs(LANES[p.lane] - rig.x) < 1.2 && rig.y < 1.6) { p.on = false; p.g.visible = false; hooks.power(k, LANES[p.lane], 1.2, -rel); } }
  }
  // the cart has just left a lane: if something stood right in front of it there, that was a close call
  function dodge(dist, lane, speed) { for (const o of list) { if (!o.on || o.passed || o.lane !== lane || o.kind === "gap") continue; const gap = o.s - dist - o.half - (o.code === "F" ? 2.55 : 1.55); if (gap > 0 && gap < speed * .36) o.close = true; } }
  function strike(o) { o.hit = 1; o.on = false; o.g.visible = false; }
  function clear(from, to) { for (const o of list) if (o.on && o.s > from && o.s < to) { o.on = false; o.g.visible = false; } }
  return { init, reset, lay, update, strike, dodge, clear, PATTERNS, list, lamps, powers, provs, get next() { return next; } };
})();
