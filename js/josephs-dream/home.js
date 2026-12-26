// Part 4, the morning. "Then Joseph being raised from sleep did as the angel of the Lord had bidden him, and took unto
// him his wife." The player walks him to her. The garland, the neighbors and the table are imagined.
const JosephHome = (() => {
  const K = JosephKit, v3 = K.v3, GAP = -.68; let set, joe, mary, folk, S, petals, g, G, blobs;
  const FOLK = [["village_woman", -3.7, -1.15, .75, 1, "wave"], ["villager_elder", 3.75, -1.1, -.7, 1, "nod"], ["village_girl", 3.0, .35, -.75, 1, "toss"], ["village_boy", -2.95, .25, .8, 1, "cheer"]];
  async function load(game) { G = game; const r = await Promise.all([K.still("home"), K.figure("joseph"), K.figure("mary"), ...FOLK.map((f) => K.figure(f[0]))]); [set, joe, mary] = r; folk = r.slice(3); }
  function build() {
    S = new THREE.Scene(); S.add(set.root, joe.root, mary.root); S.add(new THREE.HemisphereLight(0xffe9cf, 0xb08468, 1.7)); const sun = new THREE.DirectionalLight(0xffcf90, 2.3); sun.position.set(-5.6, 4.6, 5.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 5; c.bottom = -5; c.near = 1; c.far = 22; sun.shadow.bias = -.002; sun.shadow.normalBias = .03; S.add(sun, sun.target); sun.target.position.set(0, .6, 0);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), new THREE.ShadowMaterial({ color: 0x3a1c10, opacity: .42 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, .05, .5); fl.receiveShadow = true; S.add(fl);
    folk.forEach((f, i) => { const d = FOLK[i]; f.root.position.set(d[1], .045, d[2]); f.root.rotation.y = d[3]; S.add(f.root); }); blobs = [joe, mary, ...folk].map((f) => { const b = K.blob(.55); b.material.opacity = .7; S.add(b); return [b, f]; });
    const n = 150, q = new THREE.PlaneGeometry(.075, .05), m = new THREE.InstancedMesh(q, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n), col = new THREE.Color(); m.data = Array.from({ length: n }, (_, i) => { m.setColorAt(i, col.set(["#d8452f", "#f7ead2", "#eeb042", "#e88a7a"][i % 4])); return { x: Math.random() * 9 - 4.5, y: Math.random() * 5 + 3, z: Math.random() * 4 - 1.2, s: .6 + Math.random() * .6, p: Math.random() * 6, d: 0 }; }); m.frustumCulled = false; petals = m; S.add(m); return S;
  }
  function start() { g = { t: 0, x: -5.6, v: 0, hands: 0, met: false, cheer: 0, step: 0 }; joe.root.position.set(g.x, .045, .45); joe.root.rotation.y = Math.PI / 2; mary.root.position.set(.45, .045, .4); mary.root.rotation.y = -.55; petals.visible = false; petals.data.forEach((p) => { p.y = 3 + Math.random() * 5; }); G.task(null); G.hint(G.touch ? "Slide right to walk to Mary" : "Walk right, to Mary", "walk"); }
  async function meet() {
    g.met = true; G.hint(""); await G.wait(1.3); if (G.part !== "home") return; g.cheer = 1; petals.visible = true; JosephSound.joy(); JosephSound.cheer(); await G.wait(1.2);
    await G.say({ text: "Then Joseph being raised from sleep did as the angel of the Lord had bidden him, and took unto him his wife:", ref: "Matthew 1:24", voice: ["v24"] });
    await G.say({ text: "And knew her not till she had brought forth her firstborn son: and he called his name Jesus.", ref: "Matthew 1:25", voice: ["v25"] }); if (G.part === "home") G.next();
  }
  const pole = v3(0, -1, .1), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), P3 = v3(), S3 = v3(1, 1, 1);
  function update(dt, I) {
    g.t += dt; const t = g.t; if (!g.met) { const go = G.busy ? 0 : Math.max(-.6, Math.min(1, I.x + (I.down && I.point && !G.stick ? .9 : 0))); g.v += (go * 1.9 - g.v) * Math.min(1, dt * 6); g.x = Math.max(-5.8, Math.min(GAP, g.x + g.v * dt)); if (g.x >= GAP - .01) { g.v = 0; meet(); } if (Math.abs(g.v) > .1) joe.face(g.v > 0 ? Math.PI / 2 : -Math.PI / 2, dt, 9); g.step += Math.abs(g.v) * dt; if (g.step > .7) { g.step = 0; JosephSound.step(); } } else { joe.face(.95, dt, 5); }
    joe.root.position.x = g.x; joe.move(dt, g.met ? 0 : Math.min(1, Math.abs(g.v) / 1.1), .55 + Math.abs(g.v) * .33); mary.face(g.x < -3 ? -.55 : -.95, dt, 3); mary.move(dt, 0);
    g.hands += ((g.met ? 1 : 0) - g.hands) * Math.min(1, dt * 3.2); if (g.hands > .01) { const at = v3((g.x + .45) / 2, .98, .62); joe.reach("L", at.clone().add(v3(-.05, 0, 0)), pole, g.hands); mary.reach("R", at.clone().add(v3(.05, 0, .01)), pole, g.hands); }
    joe.turn("head", v3(0, 1, 0), .3 * g.hands); mary.turn("head", v3(0, 1, 0), -.25);
    folk.forEach((f, i) => { const d = FOLK[i], k = g.cheer * Math.min(1, Math.max(0, (t - i * .2) * 2)); f.move(dt, 0); const r = f.root.rotation.y, fw = v3(Math.sin(r), 0, Math.cos(r)), rt = v3(-fw.z, 0, fw.x), a = Math.sin(t * 5 + i); 
      // everyone watches Joseph come, turning the head only as far as a neck goes
      let to = Math.atan2(g.x - d[1], .45 - d[2]) - r; to = Math.max(-.6, Math.min(.6, Math.atan2(Math.sin(to), Math.cos(to)))); f.look = (f.look || 0) + (to - (f.look || 0)) * Math.min(1, dt * 3); f.turn("head", v3(0, 1, 0), f.look);
      if (d[5] === "wave") { f.aim("upperarmR", rt.clone().multiplyScalar(.75).add(v3(0, .25, 0)), k); f.aim("forearmR", rt.clone().multiplyScalar(.3 + .28 * a).add(v3(0, 1, 0)), k); f.aim("handR", rt.clone().multiplyScalar(.2 + .3 * a).add(v3(0, 1, 0)), k); }
      if (d[5] === "cheer") for (const [s, q] of [["R", 1], ["L", -1]]) { f.aim("upperarm" + s, rt.clone().multiplyScalar(.6 * q).add(v3(0, .55, 0)), k); f.aim("forearm" + s, rt.clone().multiplyScalar((.25 + .15 * a) * q).add(v3(0, 1, 0)), k); }
      if (d[5] === "toss") { f.aim("upperarmL", fw.clone().multiplyScalar(.7).add(v3(0, .2 + .35 * a, 0)), k); f.aim("forearmL", fw.clone().multiplyScalar(.5).add(v3(0, .7 + .5 * a, 0)), k); } });
    for (const [b, f] of blobs) b.position.set(f.root.position.x, .062, f.root.position.z + .02);
    if (petals.visible) { petals.data.forEach((p, i) => { if (p.y > .07) { p.y -= p.s * dt; } else if (Math.random() < dt * .05) p.y = 4 + Math.random() * 2; const f = p.y > .07; E3.set(f ? t * 2 * p.s + p.p : -1.57, f ? t * 1.4 + p.p : 0, p.p); M4.compose(P3.set(p.x + (f ? .22 * Math.sin(t * p.s + p.p) : .22 * Math.sin(p.p)), p.y, p.z), Q.setFromEuler(E3), S3); petals.setMatrixAt(i, M4); }); petals.instanceMatrix.needsUpdate = true; }
  }
  return { load, build, start, update, still: () => set.J, song: "morning", shadows: true, drift: true, get state() { return g; } };
})();
