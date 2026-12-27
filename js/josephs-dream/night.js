// Part 2, the walk home. Joseph lights five lamps while Hope reads Matthew 1:19-20 straight through; the game never
// stops for it. When the wind comes he covers his flame. If it goes out he lights it again at the last lamp. The nearer he comes to "put her away privily" the
// heavier it gets: his step slows, his head bows, the night darkens, the wind lasts longer, and a lamp needs more breaths
// before it catches. The walk itself is imagined.
const JosephNight = (() => {
  const K = JosephKit, v3 = K.v3, VERSE = [[0, "Then Joseph her husband, being a just man, and not willing to make her a public example, was minded to put her away privily.", "Matthew 1:19"], [8.3, "But while he thought on these things…", "Matthew 1:20"]];
  const FROM = -18.6, TO = 16.4, road = (x) => -.5 * Math.sin(x * .22), DARK = [-11, -4.7, 1.7, 8.3], BREATHS = [1, 2, 3, 5, 3], CLOSE = [1, 1.15, 1.05, .82, 1.05];
  let set, joe, S, flames, lan, lanFire, warm, warm2, shade, dust, leaves, air, puff, g, G, cam, arrow;
  async function load(game) { G = game; [set, joe] = await Promise.all([K.night(), K.figure("joseph_awake")]); }
  function lantern() {
    const m = new THREE.MeshLambertMaterial({ color: 0x6b4a2c }), q = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(.05, .011, 6, 12), m), cap = new THREE.Mesh(new THREE.ConeGeometry(.12, .09, 8), m), base = new THREE.Mesh(new THREE.CylinderGeometry(.11, .12, .045, 8), m); ring.position.y = -.04; cap.position.y = -.12; base.position.y = -.4; q.add(ring, cap, base); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, .25, 5), m), a = i * Math.PI / 2 + .78; b.position.set(Math.cos(a) * .09, -.27, Math.sin(a) * .09); q.add(b); } return q;
  }
  function build() {
    S = new THREE.Scene(); S.add(set.root, joe.root); S.add(new THREE.HemisphereLight(0x8ea6e8, 0x3a3350, .8)); const moon = new THREE.DirectionalLight(0xa9c0ff, .95); moon.position.set(-5, 8, 5); S.add(moon);
    warm = new THREE.PointLight(0xffa04a, 0, 7, 1.6); warm2 = new THREE.PointLight(0xffa04a, 0, 8, 1.6); S.add(warm, warm2);
    flames = set.lamps.map((l) => { const f = K.flame(1.25); f.root.position.copy(l); S.add(f.root); return f; }); lan = lantern(); S.add(lan); lanFire = K.flame(.95); lanFire.root.position.y = -.3; lan.add(lanFire.root); shade = K.blob(.62); S.add(shade);
    // the wind: ribbons of air, dust along the road and tumbling olive leaves
    air = K.gusts(12); S.add(air.root); const n = 70, P = new Float32Array(n * 3), q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(P, 3)); dust = new THREE.Points(q, new THREE.PointsMaterial({ color: 0xcdbf9c, size: .09, map: K.soft("rgba(255,255,255,1)", "rgba(255,255,255,0)", .3), transparent: true, depthWrite: false })); dust.frustumCulled = false; dust.data = Array.from({ length: n }, () => ({ x: Math.random() * 16 - 8, y: Math.random() ** 2 * 2.2 + .1, z: Math.random() * 5 - 2.6, s: .7 + Math.random() * .7, p: Math.random() * 6 })); S.add(dust);
    const lf = new THREE.BufferGeometry(); lf.setAttribute("position", new THREE.Float32BufferAttribute([-.12, 0, 0, -.02, .02, .045, .12, 0, 0, -.02, .02, -.045], 3)); lf.setIndex([0, 1, 2, 0, 2, 3]); lf.computeVertexNormals(); const col = new THREE.Color();
    leaves = new THREE.InstancedMesh(lf, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: 0x4a4a30 }), 52); leaves.data = Array.from({ length: 52 }, (_, i) => { leaves.setColorAt(i, col.set(["#c3cb7c", "#e0b566", "#a9b86c", "#ecd79a"][i % 4])); return { x: Math.random() * 17 - 8.5, y: Math.random() * 2.7 + .15, z: Math.random() * 4.6 - 2.2, s: .75 + Math.random() * .6, p: Math.random() * 6, k: 1 + Math.random() * .8 }; }); leaves.frustumCulled = false; S.add(leaves);
    puff = K.sprite("rgba(196,200,214,.6)", .3, 0, .05); puff.visible = false; S.add(puff);
    arrow = K.sprite("rgba(255,214,120,.9)", .9); S.add(arrow); return S;
  }
  function start() {
    g = { x: FROM, z: road(FROM) + .1, vx: 0, vz: 0, flame: 1, lit: [], outs: 0, gust: 0, wind: 0, dark: DARK.slice(), t: 0, step: 0, cover: 0, camx: FROM + 1.6, face: Math.PI / 2, warned: false, end: false, back: 0, kin: null, heard: -1, glowed: 0, low: 0, blew: 0 };
    JosephFinds.hide(S, "donkey", -10.6, .05, -1.95, { near: 1.25, flat: true, size: 1.35 }); JosephFinds.hide(S, "tree", 8.6, .05, -2.5, { near: 1.25, flat: true, size: 1.35 }); set.power.fill(0); joe.root.rotation.y = g.face; G.task("Light the way home", 0, 5); G.slips(0); G.pieces([]); G.hint(G.touch ? "Slide your left thumb to walk" : "Walk right, and light the lamps", "walk");
  }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), P3 = v3(), S3 = v3();
  const nearest = () => { let b = -1, d = 1.75; set.lamps.forEach((l, i) => { const q = Math.hypot(l.x - g.x, (l.z - g.z) * .8); if (q < d) { d = q; b = i; } }); return b; };
  function update(dt, I) {
    if (!G.busy && G.part === "night" && !g.end) {   // the reading starts with his first step and goes on by itself; the words on screen keep up with it
      if (g.heard < 0) { g.heard = g.line = 0; JosephSound.read("v19"); } g.heard += dt; const q = VERSE[g.line]; if (q && g.heard >= q[0]) { g.line++; G.caption(q[1], q[2]); if (g.line === VERSE.length) G.uncaption(3.6); }
    }
    g.t += dt; const n = g.lit.length, busy = G.busy || g.end, near = nearest(), dead = g.flame <= 0, hard = 3.9 + g.blew * .3, blow = g.gust > 0 && g.gust < hard, can = near >= 0 && (!g.lit.includes(near) ? !dead && !blow : dead), kin = g.kin; g.low += (Math.min(4, n) / 4 - g.low) * Math.min(1, dt * .6);
    // walking, with a little weight to starting and stopping
    const cover = !busy && I.hold && !dead && (!can || g.gust > 0); g.cover += ((cover ? 1 : 0) - g.cover) * Math.min(1, dt * 12); if (cover && !g.was) JosephSound.cover(); g.was = cover;
    const max = (cover ? 1.0 : 2.3 - .6 * g.low), still = busy || (kin && !(kin.go > .35)), mx = still ? 0 : I.x * max, mz = still ? 0 : -I.y * max * .75, e = Math.min(1, dt * 8); g.vx += (mx - g.vx) * e; g.vz += (mz - g.vz) * e; g.x = Math.max(FROM - .6, Math.min(TO + .4, g.x + g.vx * dt)); const c = road(g.x); g.z = Math.max(c - 1.25, Math.min(c + 1.35, g.z + g.vz * dt));
    for (const l of set.lamps) { const dx = g.x - l.x, dz = g.z - (l.z - .1), d = Math.hypot(dx, dz); if (d < .62 && d > .001) { g.x = l.x + dx / d * .62; g.z = l.z - .1 + dz / d * .62; } }
    const sp = Math.hypot(g.vx, g.vz); if (sp > .25) joe.face(Math.atan2(g.vx, g.vz), dt, 9); joe.root.position.set(g.x, .055, g.z); joe.move(dt, Math.min(1, sp / 1.1), .55 + sp * .33); g.step += sp * dt; if (g.step > .72) { g.step = 0; JosephSound.step(); } shade.position.set(g.x, .1, g.z);
    // wind
    if (!busy && g.dark.length && g.x > g.dark[0] && !g.gust && !kin) { g.dark.shift(); g.gust = .001; g.blew++; g.held = true; } if (g.gust) { if (!busy) g.gust += dt; const u = g.gust; g.wind = u < 1.5 ? u / 1.5 * .45 : u < hard ? 1 : Math.max(0, 1 - (u - hard)); if (u < hard && !dead && !busy) G.hint(G.touch ? "Wind! Hold to shield the flame" : "Wind! Hold to shield the flame", "act", "Shield"); else if (G.hintKind === "act" && !can) G.hint(""); if (u >= hard && g.held) { g.held = false; if (!dead) { G.good(); G.pop("The flame held"); } } if (u > 1.5 && u < hard && !dead && !busy) g.flame = Math.max(0, g.flame - dt * (g.cover > .5 ? -.25 : .85)); if (u > hard + 1) { g.gust = 0; g.wind = 0; } } else g.wind *= Math.exp(-dt * 2);
    if (!dead && g.wind < .5) g.flame = Math.min(1, g.flame + dt * .5); JosephSound.wind(g.wind); JosephSound.crickets(dt);
    if (!dead && g.flame <= 0) { g.outs++; g.held = false; G.miss(); G.slips(g.outs); g.puff = 1; puff.position.copy(lan.position).y -= .25; JosephSound.out(); G.buzz(60); G.pop("The flame went out"); }
    if (g.flame <= 0 && !g.lit.length) { g.back += dt; if (g.back > 2) { g.back = 0; g.flame = 1; G.pop("Joseph lights it again"); } }
    // lamps
    if (g.flame <= 0 && g.lit.length) { const i = g.lit.reduce((a, b) => Math.abs(set.lamps[b].x - g.x) < Math.abs(set.lamps[a].x - g.x) ? b : a); arrow.visible = true; arrow.position.copy(set.lamps[i]).y += .75; arrow.material.opacity = .6; if (!can && !busy) G.hint("Light it again at the last lamp", "walk"); } else arrow.visible = false;
    if (kin) kindle(dt, I); else if (can && !busy) { G.hint(dead ? "Light your lantern again" : "Light the lamp", "act", "Light"); if (I.hit) { if (dead) { g.flame = 1; JosephSound.lamp(0); G.hint(""); } else if (BREATHS[n] < 2) light(near); else { g.kin = { i: near, n: 0, r: 1.15, go: 0, ember: 0, wait: .15 }; JosephSound.breath(0); if (n === 3) G.pop("This one is hard to light"); } } } else if (!can && !busy && G.hintKind === "act" && !g.gust) G.hint("");
    if (g.t > 5 && G.hintKind === "walk" && g.flame > 0 && sp > 1) G.hint("");
    if (!g.end && g.x > TO - .2) { if (g.lit.length < 5) { if (!busy && !G.hintKind) G.hint("A lamp behind you is still dark", "walk"); } else { g.end = true; finish(); } }
    // light on everything; he leans into the wind, the lantern swings and every flame bends with it
    const W = g.wind * g.wind, calm = G.calm; { const f = joe.root.rotation.y, fwd = v3(Math.cos(f), 0, -Math.sin(f)), k = kin ? 1 : 0; g.lean = (g.lean || 0) + (k - (g.lean || 0)) * Math.min(1, dt * 6); joe.turn("spine", fwd, .13 * g.low + .1 * g.lean); joe.turn("head", fwd, .3 * g.low); } joe.turn("spine", v3(0, 0, 1), -.15 * W); joe.turn("head", v3(0, 0, 1), -.08 * W);
    const h = (() => { const f = joe.root.rotation.y, fw = v3(Math.sin(f), 0, Math.cos(f)), rt = v3(-fw.z, 0, fw.x), p = joe.root.position, a = p.clone().addScaledVector(rt, .36).addScaledVector(fw, .34).setY(p.y + 1.02 + .02 * g.cover); joe.reach("R", a.addScaledVector(rt, -.14 * g.cover), v3(0, -1, 0).addScaledVector(fw, -.4)); if (g.cover > .02) joe.reach("L", p.clone().addScaledVector(rt, .02).addScaledVector(fw, .46).setY(p.y + .92), v3(0, -1, 0).addScaledVector(fw, -.4), g.cover); return joe.hand("R"); })();
    lan.position.copy(h); lan.rotation.z = Math.sin(g.t * 2.1) * .03 - W * (.42 - .22 * g.cover) + (calm ? 0 : W * .1 * Math.sin(g.t * 6.3)); lan.rotation.x = Math.cos(g.t * 1.7) * .03; const fl = g.flame * (g.wind > .5 && g.cover < .5 ? .75 + .25 * Math.sin(g.t * 31) : 1); const bend = (n) => W * (.95 + (calm ? 0 : .22 * Math.sin(g.t * 19 + n) + .12 * Math.sin(g.t * 31 + n * 2))); lanFire.set(dt, fl, bend(0) * (1 - .75 * g.cover) + W * .3); const N = set.lamps.length;
    set.light[N].copy(h).y -= .3; set.power[N] = 2.6 * fl * (1 - .35 * g.cover); warm.position.set(h.x + Math.sin(joe.root.rotation.y) * .25, h.y + .1, h.z + .45); warm.intensity = 1.7 * fl;
    let b = 0; set.lamps.forEach((l, i) => { const on = g.lit.includes(i) ? 1 : kin && kin.i === i ? .1 + .4 * kin.n / BREATHS[n] : 0; set.light[i].copy(l); set.light[i].y += .25; set.power[i] += (on * 5 - set.power[i]) * Math.min(1, dt * 3); flames[i].set(dt, set.power[i] / 5 * (1 - .22 * W), bend(i + 1)); if (Math.abs(l.x - g.x) < Math.abs(set.lamps[b].x - g.x)) b = i; }); warm2.position.copy(set.lamps[b]).add(v3(0, .5, .5)); warm2.intensity = set.power[b] * 1.5;
    air.set(dt, g.wind, g.camx, calm); const go = dt * (1.2 + g.wind * 6.5) * (calm ? .6 : 1), A = dust.geometry.attributes.position; dust.material.opacity = Math.min(.8, g.wind * 1.2); dust.visible = leaves.visible = g.wind > .02;
    if (dust.visible) {
      dust.data.forEach((q, i) => { q.x -= go * q.s; if (q.x < -8) q.x += 16; A.setXYZ(i, g.camx + q.x, q.y + .12 * Math.sin(g.t * 3 + q.p), q.z); }); A.needsUpdate = true;
      leaves.data.forEach((q, i) => { q.x -= go * q.s * .85; if (q.x < -8.5) { q.x += 17; q.y = Math.random() * 2.7 + .15; } const a = g.t * (calm ? 1.5 : 4) * q.s + q.p, k = q.k * Math.min(1, g.wind * 2.2) * (calm && i % 2 ? 0 : 1); M4.compose(P3.set(g.camx + q.x, q.y + .28 * Math.sin(g.t * 2.3 * q.s + q.p), q.z), Q.setFromEuler(E3.set(a, a * .6, .5 * Math.sin(a * .8))), S3.setScalar(Math.max(.001, k))); leaves.setMatrixAt(i, M4); }); leaves.instanceMatrix.needsUpdate = true;
    }
    if (g.puff > 0) { g.puff -= dt * .9; puff.visible = g.puff > 0; puff.position.x -= dt * (.3 + g.wind * 1.4); puff.position.y += dt * .5; puff.scale.setScalar(.25 + (1 - g.puff) * .6); puff.material.opacity = Math.max(0, g.puff) * .55; } else puff.visible = false;
    const want = Math.max(-15.2, Math.min(13.4, g.x + 1.5)); g.camx += (want - g.camx) * (1 - Math.exp(-dt * 2.4)); set.back.position.x = g.camx; set.uni.uMoon.value = 2 - .85 * g.low; set.glow.color.setRGB(1 - .55 * g.low, .456 * (1 - .62 * g.low), .102 * (1 - .6 * g.low)); JosephFinds.touch(g.x, 0, g.z);
  }
  // blow on the spark as the ring closes on the wick. A breath at the wrong time costs one
  function kindle(dt, I) {
    const k = g.kin, need = BREATHS[g.lit.length], T = CLOSE[g.lit.length], l = set.lamps[k.i]; { const e = Math.min(1, dt * 5), tz = Math.max(road(l.x) - 1.25, l.z + .3); g.x += (l.x - .74 - g.x) * e; g.z += (tz - g.z) * e; } joe.face(Math.atan2(l.x - g.x, l.z - g.z), dt, 7);   // beside it, so the lamp can be seen
    if (Math.abs(I.x) > .5 || Math.abs(I.y) > .6) k.go += dt; else k.go = 0; if (k.go > .4) { g.kin = null; G.ring(null); G.hint(""); return; }   // walking off leaves it
    G.hint(k.n ? `${need - k.n} more` : "Tap when the ring turns gold", "act", "Breathe"); if (k.wait > 0) { k.wait -= dt; G.ring(null); return; }
    k.r -= dt / T; const p = G.toScreen(l.clone().setY(l.y + .12)); G.ring({ x: p.x, y: p.y, r: Math.max(0, k.r), near: .25 });
    const miss = () => { k.n = Math.max(0, k.n - 1); k.r = 1.1; k.wait = .3; G.miss(); JosephSound.no(); G.buzz(30); };
    if (I.hit) { if (k.r < .27) { k.n++; k.r = 1.05; k.wait = .22; G.good(true); G.buzz(15); JosephSound.breath(k.n); if (k.n >= need) { g.kin = null; G.ring(null); light(k.i); } } else { miss(); G.pop("Wait for the gold"); } } else if (k.r < -.18) { miss(); G.pop("The spark is fading"); }
  }
  function light(i) { G.good(); g.lit.push(i); JosephSound.lamp(g.lit.length - 1); G.buzz(20); const n = g.lit.length; G.task("Light the way home", n, 5); G.hint(""); }
  async function finish() { const me = g; G.ring(null); G.slips(null); joe.move(0, 0); G.uncaption(); G.gold("night", g.outs, "Joseph is home", g.outs > G.ALLOW ? `The flame went out ${g.outs} times. Gold allows ${G.ALLOW}` : "The lamps"); await G.wait(2.1); if (me === g && G.part === "night") G.next(); }
  // the camera glides beside him: no bob, no sway
  function camera(c, W, H) { const a = W / H, f = Math.max(27, Math.min(34, 34 * 1.778 / a)); c.fov = f; c.aspect = a; c.near = .3; c.far = 600; c.position.set(g.camx, 3.15, 9.6); c.rotation.set(-.135, 0, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(true); }
  return { load, build, start, update, camera, song: "night", get state() { return g; } };
})();
