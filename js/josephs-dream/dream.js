// Part 3, the dream. A short scene: Joseph sleeps, the wall drifts apart on the night sky, and the angel of the Lord comes
// from far off to speak Matthew 1:20-21 over his bed. Nothing to win while he speaks. How the dream looks is
// imagined. Then Cloud Steps (steps.js) follows. Matthew doesn't name this angel; the wings and halo are tradition.
const JosephDream = (() => {
  const K = JosephKit, v3 = K.v3, Q = JosephSteps;
  const OVER = v3(-1, 1.32, -.15), YAW = -.72, UP = v3(0, 1, 0), SIDE = v3(Math.cos(YAW), 0, -Math.sin(YAW));   // he stays in the air over the bed, turned to Joseph
  const ease = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, END = 9.6;
  let set, wall, angel, far, skip, S, room, halo, glow, motes, lamp, g, G;
  async function load(game) { G = game; [set, angel] = await Promise.all([K.still("dream"), K.figure("angel"), Q.load(game)]); wall = await K.bricks("dream-wall", set.proj); }
  function build() {
    S = new THREE.Scene(); room = new THREE.Group(); S.add(room, Q.build(wall)); room.add(set.root, wall.root, angel.root); far = K.sprite("rgba(255,244,214,1)", 1); room.add(far); skip = document.getElementById("skip"); skip.onclick = leap; room.add(new THREE.HemisphereLight(0xfff2da, 0xd2bcc0, 2.5)); const d = new THREE.DirectionalLight(0xffe6b8, 1.8); d.position.set(-3, 3, 6); room.add(d);
    angel.root.scale.setScalar(.86); angel.root.rotation.y = YAW; halo = K.sprite("rgba(255,214,130,.75)", 6); glow = K.sprite("rgba(255,244,210,.7)", 3.2); room.add(halo, glow); halo.material.depthTest = glow.material.depthTest = true;
    lamp = K.flame(1); lamp.root.position.copy(set.spot("lamp")); room.add(lamp.root);
    const n = 90, P = new Float32Array(n * 3), q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(P, 3)); motes = new THREE.Points(q, new THREE.PointsMaterial({ color: 0xffdf9a, size: .075, map: K.soft("rgba(255,255,255,1)", "rgba(255,255,255,0)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); motes.frustumCulled = false; motes.data = Array.from({ length: n }, () => ({ a: Math.random() * 6.28, r: .7 + Math.random() * 2.6, y: Math.random() * 3.4, s: .1 + Math.random() * .22, z: Math.random() * 2 - 1 })); room.add(motes); set.parts.forEach((p, i) => { p.seed = i * 1.7; }); return S;
  }
  function start() { g = { t: 0, come: 0, want: 0, cut: G.part && !G.calm ? 0 : -1 }; skip.hidden = true; set.tint.set(.55, .6, .85); Q.stop(); room.visible = true; G.task(null); G.hint(""); if (G.part) story(); }
  function leap() { if (!g || g.cut < 0 || g.cut >= END || g.leap) return; g.leap = true; skip.hidden = true; JosephSound.tap(); G.blink(() => { g.cut = END; }); }
  async function story() {
    const me = g; if (g.cut < 0) { await G.wait(1.6); if (me !== g || G.part !== "dream") return; g.want = 1; JosephSound.glory(); await G.wait(3.4); } else { await new Promise((ok) => { g.there = ok; }); } if (me !== g || G.part !== "dream") return;
    await G.say({ text: "Behold, the angel of the Lord appeared unto him in a dream, saying,", ref: "Matthew 1:20", voice: ["v20b"] });
    await G.say({ who: "The angel of the Lord", text: "Joseph, thou son of David, fear not to take unto thee Mary thy wife: for that which is conceived in her is of the Holy Ghost.", ref: "Matthew 1:20", voice: ["v20c", "v20d", "v20e"] });
    await G.say({ who: "The angel of the Lord", text: "And she shall bring forth a son, and thou shalt call his name Jesus: for he shall save his people from their sins.", ref: "Matthew 1:21", voice: ["v21a", "v21b", "v21c"] });
    if (me === g && G.part === "dream") hop();
  }
  // then he follows the angel over the clouds, and the words come back one by one
  async function hop() {
    await G.blink(() => { room.visible = false; Q.start(done); });
  }
  async function done(falls) {
    const star = falls === 0, me = g; G.pieces([]); G.task(null); if (star) G.gold("dream", true, "Not one fall!", "The clouds: gold star"); else JosephSound.joy(); await G.wait(1.8); if (me !== g || G.part !== "dream") return; G.pieces([]); G.task(null);
    await G.say({ text: "Behold, a virgin shall be with child, and shall bring forth a son, and they shall call his name Emmanuel, which being interpreted is, God with us.", ref: "Matthew 1:23", voice: ["v23b"], note: star ? "" : "Cross the clouds without a fall to earn a gold star." }); G.next("light");
  }
  function update(dt, I) {
    if (Q.on) return Q.update(dt, I);
    g.t += dt; const film = g.cut >= 0, c = film ? (g.cut += dt) : 99;
    if (film) { if (I && I.hit) leap(); skip.hidden = c < 1.2 || c >= END - .4 || !!g.leap || !G.part; if (c >= 1.4 && !g.s1) { g.s1 = true; if (!g.leap) JosephSound.stones(); } if (c >= 4.1 && !g.s2) { g.s2 = true; if (!g.leap) JosephSound.glory(); } if (c >= END && g.there) { const ok = g.there; g.there = null; ok(); } }
    g.come += (g.want - g.come) * Math.min(1, dt * .9); const e = g.come * g.come * (3 - 2 * g.come), t = g.t, calm = G.calm;
    const T = film ? mix(.62, 1, ease(1.8, 7.6, c)) : .82 + .18 * Math.min(1, t / 3); set.tint.set(T + .02, T + .02, Math.min(1.02, T + .12));
    const d = ease(3.8, 9.4, c), k = d * d * (3 - 2 * d), on = film ? ease(4.2, 6.4, c) : e, lit = film ? ease(3, 8.8, c) : e, p = angel.root.position.copy(OVER);
    if (film) p.set(mix(1.7, OVER.x, k), mix(1.5, OVER.y, k), mix(-26, OVER.z, 1 - Math.pow(1 - d, 2.1))); else p.y += (1 - e) * 3.4; if (!calm) p.y += .04 * Math.sin(t * 1.2);
    set.light(lit * .92); wall.set(film ? c - 1.4 : 99, t, lit, set.tint.x, calm); const star = film ? ease(2.4, 3.9, c) * (1 - ease(5.6, 7.4, c)) : 0; far.visible = star > .01; if (far.visible) { far.position.set(p.x, p.y + 1.2, p.z - 1); far.scale.setScalar(2 + 3 * ease(3.8, 6.4, c)); far.material.opacity = star; }
    angel.root.visible = on > .02; angel.root.rotation.y = film ? mix(-.25, YAW, k) : YAW; angel.move(dt, 0); if (film && d < 1) { const b = .16 * Math.sin(t * 2.6) * (1 - d) * 1.6; angel.turn("wingL", UP, b); angel.turn("wingR", UP, -b); angel.turn("wingtipL", UP, b * .8); angel.turn("wingtipR", UP, -b * .8); } angel.turn("head", UP, -.22); angel.turn("head", SIDE, .2);
    halo.position.copy(p).add(v3(.05, 1.25, -.75)); glow.position.copy(p).add(v3(0, 1.35, -.45)); halo.material.opacity = on * (.42 + .04 * Math.sin(t * .8)); glow.material.opacity = on * .4;
    for (const p of set.parts) { const k = calm ? .25 : 1; p.position.set(.07 * Math.sin(t * .33 + p.seed) * k, .13 * Math.sin(t * .5 + p.seed * 2) * k, 0); }
    const A = motes.geometry.attributes.position; motes.data.forEach((q, i) => { q.y += q.s * dt; if (q.y > 3.6) q.y = 0; A.setXYZ(i, OVER.x + Math.cos(q.a + t * .08) * q.r, q.y + .6, OVER.z + q.z * .8); }); A.needsUpdate = true; motes.material.opacity = (film ? ease(5.6, 8.6, c) : e) * .9; lamp.set(dt, 1);
  }
  return { load, build, start, update, get camera() { return Q.on ? Q.camera : null; }, still: () => set.J, song: "dream", drift: true, get zoom() { return g && g.cut >= 0 ? mix(1, .93, ease(.8, 10.5, g.cut)) : 1; }, get lift() { return g && g.cut >= 0 ? mix(-.06, -.045, ease(.8, 10.5, g.cut)) : -.06; }, get playing() { return Q.playing; }, stop() { Q.stop(); if (skip) skip.hidden = true; }, get state() { return g; } };
})();
