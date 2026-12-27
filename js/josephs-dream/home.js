// Part 4, the morning. "Then Joseph being raised from sleep did as the angel of the Lord had bidden him, and took unto
// him his wife." Joseph has finished the table (JosephLast in work.js). He fetches Mary through the street at sunrise
// (street.js) and here he brings her to the house, where the table stands ready and her flowers go in the jar. The
// garland, the neighbors, the flowers and the table are imagined.
const JosephHome = (() => {
  const K = JosephKit, v3 = K.v3, R = JosephStreet, Y = .045, JAR = v3(1.735, 1.2, -1.9), UPP = v3(0, 1, 0), pole = v3(0, -1, .1), ease = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
  const FROM = -5.7, STOP = .2; let set, joe, mary, folk, S, yard, petals, g, G, blobs, glow;
  const FOLK = [["village_woman", -3.75, -1.5, .75, "wave"], ["villager_elder", 3.7, -.75, -.85, "nod"], ["village_girl", 2.75, .5, -1.0, "toss"], ["village_boy", -2.55, -1.0, .6, "cheer"]];
  async function load(game) { G = game; const r = await Promise.all([K.still("home"), K.figure("joseph"), K.figure("mary"), ...FOLK.map((f) => K.figure(f[0]))]); [set, joe, mary] = r; folk = r.slice(3); await R.load(game, { joe, mary, folk }); }
  function flakes() {
    const n = 150, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(.075, .05), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n), col = new THREE.Color(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), P3 = v3(), S3 = v3(); m.frustumCulled = false;
    const D = Array.from({ length: n }, (_, i) => { m.setColorAt(i, col.set(["#d8452f", "#f7ead2", "#eeb042", "#e88a7a"][i % 4])); return { x: Math.random() * 9 - 4.5, y: 0, z: Math.random() * 4 - 1.2, s: .6 + Math.random() * .6, p: Math.random() * 6 }; });
    return { root: m, get visible() { return m.visible; }, set visible(v) { if (v && !m.visible) D.forEach((p) => { p.y = 3 + Math.random() * 5; }); m.visible = v; },
      fall(dt, t, much) { if (!m.visible) return; const k = Math.ceil(n * Math.min(1, much === undefined ? 1 : much)); D.forEach((p, i) => { if (p.y > .07) p.y -= p.s * dt; else if (Math.random() < dt * .05) p.y = 4 + Math.random() * 2; const f = p.y > .07; E3.set(f ? t * 2 * p.s + p.p : -1.57, f ? t * 1.4 + p.p : 0, p.p); M4.compose(P3.set(p.x + (f ? .22 * Math.sin(t * p.s + p.p) : .22 * Math.sin(p.p)), Math.max(.07, p.y), p.z), Q.setFromEuler(E3), S3.setScalar(i < k ? 1 : .0001)); m.setMatrixAt(i, M4); }); m.instanceMatrix.needsUpdate = true; } };
  }
  function build() {
    S = new THREE.Scene(); petals = flakes(); petals.visible = false; yard = new THREE.Group(); S.add(yard, R.build({ petals }), petals.root); yard.add(set.root, new THREE.HemisphereLight(0xffe9cf, 0xb08468, 1.7)); const sun = new THREE.DirectionalLight(0xffcf90, 2.3); sun.position.set(-5.6, 4.6, 5.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 5; c.bottom = -5; c.near = 1; c.far = 22; sun.shadow.bias = -.002; sun.shadow.normalBias = .03; yard.add(sun, sun.target); sun.target.position.set(0, .6, 0);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), new THREE.ShadowMaterial({ color: 0x3a1c10, opacity: .42 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, .05, .5); fl.receiveShadow = true; yard.add(fl);
    blobs = [joe, mary, ...folk].map((f) => { const b = K.blob(.55); b.material.opacity = .7; yard.add(b); return [b, f]; }); glow = K.sprite("rgba(255,214,130,.8)", 2.6); glow.position.copy(JAR).add(v3(.35, 0, .3)); glow.visible = false; yard.add(glow); return S;
  }
  function start() { g = { t: 0, x: FROM, v: 0, met: false, cheer: .5, step: 0, put: 0, done: 0, near: 0 }; yard.visible = false; petals.visible = false; R.start(arrive); }
  async function arrive(r) {   // the end of the street, then the last few steps to the house
    const me = g, gold = r.joined === 4 && r.got >= r.all * .8 && !r.bumps; me.res = r; G.task(null); G.hint(""); if (gold) G.gold("home", true, "What a morning!", "The morning: gold star"); else G.award("plain", `${r.got} flowers, ${r.joined} neighbor${r.joined === 1 ? "" : "s"}`, r.bumps ? "Pass every sheep without a bump to earn gold" : "All 4 neighbors and most of the flowers earn gold"); await G.wait(1.9); if (me !== g) return;
    await G.blink(() => { if (me !== g) return; R.stop(); yard.visible = true; yard.add(joe.root, mary.root, R.held, ...folk.map((f) => f.root)); folk.forEach((f, i) => { const d = FOLK[i]; f.root.visible = true; f.root.position.set(d[1], Y, d[2]); f.root.rotation.y = d[3]; }); petals.root.position.x = 0; petals.visible = false; petals.visible = true; joe.root.rotation.y = mary.root.rotation.y = Math.PI / 2; g.yard = true; g.t = 0; place(); G.hint(G.touch ? "Slide right to bring Mary to the table" : "Walk right, to the table", "walk"); JosephSound.cheer(); });
  }
  const way = (x) => ease(-2.4, STOP, x);   // from the open yard in to the table
  function place() { const k = way(g.x); joe.root.position.set(g.x, Y, mix(.45, -.72, k)); mary.root.position.set(g.x + mix(-.4, .74, k), Y, mix(1.0, -1.02, k)); }
  async function meet() {
    g.met = true; G.hint(""); const me = g; await G.wait(.7); if (me !== g) return; g.put = .001; await G.wait(1.5); if (me !== g || G.part !== "home") return; g.cheer = 1; JosephSound.joy(); JosephSound.cheer(); G.pop("Welcome home"); await G.wait(1.9); if (me !== g || G.part !== "home") return;
    await G.say({ text: "Then Joseph being raised from sleep did as the angel of the Lord had bidden him, and took unto him his wife:", ref: "Matthew 1:24", voice: ["v24"] });
    await G.say({ text: "And knew her not till she had brought forth her firstborn son: and he called his name Jesus.", ref: "Matthew 1:25", voice: ["v25"] }); if (G.part === "home") G.next();
  }
  function update(dt, I) {
    if (R.on) return R.update(dt, I); if (!g.yard) return;
    g.t += dt; const t = g.t; if (!g.met) { const go = G.busy ? 0 : Math.max(-.5, Math.min(1, I.x)); g.v += (go * 1.75 - g.v) * Math.min(1, dt * 6); g.x = Math.max(FROM, Math.min(STOP, g.x + g.v * dt)); if (g.x >= STOP - .01) { g.v = 0; meet(); } g.step += Math.abs(g.v) * dt; if (g.step > .7) { g.step = 0; JosephSound.step(); } }
    const ox = mary.root.position.x, oz = mary.root.position.z, jz = joe.root.position.z; place(); const go = g.met ? 0 : Math.min(1, Math.abs(g.v) / 1.1), back = g.v < -.1, dir = (dx, dz) => Math.atan2(back ? -1 : 1, (back ? -1 : 1) * dz / Math.max(.002, Math.abs(dx)) * .8);
    joe.face(g.met ? .95 : go > .1 ? dir(g.v * dt, joe.root.position.z - jz) : joe.root.rotation.y, dt, 6); mary.face(g.met ? mix(1.75, .1, ease(.9, 1, g.put)) : go > .1 ? dir(mary.root.position.x - ox, mary.root.position.z - oz) : mary.root.rotation.y, dt, 5); joe.move(dt, go, .55 + Math.abs(g.v) * .33); mary.move(dt, go, .55 + Math.abs(g.v) * .36);
    // her flowers go in the jar on the finished table
    if (g.put > 0) g.put = Math.min(1, g.put + dt / 1.5); const k = ease(.15, .75, g.put), q = mary.root.rotation.y, h = R.held; h.position.copy(mary.root.position).add(v3(Math.sin(q) * .36, .96, Math.cos(q) * .36 + .05)).lerp(JAR, k); h.position.y += Math.sin(k * Math.PI) * .22; h.rotation.set(.12 * (1 - k), 0, 0); const let1 = 1 - ease(.8, 1, g.put);
    if (let1 > .02) for (const s of ["L", "R"]) { const side = v3(-Math.cos(q), 0, Math.sin(q)).multiplyScalar(s === "R" ? .06 : -.06); mary.reach(s, h.position.clone().add(side), pole, let1 * (s === "L" || k < .1 ? 1 : 1 - k)); }
    g.done += ((g.put > .5 ? 1 : 0) - g.done) * Math.min(1, dt * 2.6); if (g.done > .02) joe.reach("L", mary.root.position.clone().add(v3(-.2, .92, .12)), pole, g.done); joe.turn("head", UPP, mix(.12, .35, g.done)); mary.turn("head", UPP, -.3 * g.done); glow.visible = g.done > .02; glow.material.opacity = .5 * g.done * (1 - .5 * ease(2, 6, t));
    folk.forEach((f, i) => { const d = FOLK[i], c = g.cheer * Math.min(1, Math.max(0, (t - i * .2) * 2)); f.move(dt, 0); const r = f.root.rotation.y, fw = v3(Math.sin(r), 0, Math.cos(r)), rt = v3(-fw.z, 0, fw.x), a = Math.sin(t * 5 + i);
      // everyone watches them come, turning the head only as far as a neck goes
      let to = Math.atan2(g.x - d[1], joe.root.position.z - d[2]) - r; to = Math.max(-.6, Math.min(.6, Math.atan2(Math.sin(to), Math.cos(to)))); f.look = (f.look || 0) + (to - (f.look || 0)) * Math.min(1, dt * 3); f.turn("head", UPP, f.look);
      if (d[4] === "wave") { f.aim("upperarmR", rt.clone().multiplyScalar(.75).add(v3(0, .25, 0)), c); f.aim("forearmR", rt.clone().multiplyScalar(.3 + .28 * a).add(v3(0, 1, 0)), c); f.aim("handR", rt.clone().multiplyScalar(.2 + .3 * a).add(v3(0, 1, 0)), c); }
      if (d[4] === "cheer") for (const [s, q2] of [["R", 1], ["L", -1]]) { f.aim("upperarm" + s, rt.clone().multiplyScalar(.6 * q2).add(v3(0, .55, 0)), c); f.aim("forearm" + s, rt.clone().multiplyScalar((.25 + .15 * a) * q2).add(v3(0, 1, 0)), c); }
      if (d[4] === "toss") { f.aim("upperarmL", fw.clone().multiplyScalar(.7).add(v3(0, .2 + .35 * a, 0)), c); f.aim("forearmL", fw.clone().multiplyScalar(.5).add(v3(0, .7 + .5 * a, 0)), c); } });
    for (const [b, f] of blobs) b.position.set(f.root.position.x, .062, f.root.position.z + .02); petals.fall(dt, t, g.met ? 1 : .5);
  }
  return { load, build, start, update, get camera() { return R.on ? R.camera : null; }, still: () => set.J, song: "morning", shadows: true, drift: true, get state() { return g; } };
})();
