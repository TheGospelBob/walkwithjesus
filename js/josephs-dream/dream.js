// Part 3, the dream. A short scene: Joseph sleeps, the wall drifts apart on the night sky, and the angel of the Lord comes
// from far off to speak Matthew 1:20-21 over his bed. Nothing to win while he speaks. How the dream looks is imagined. Afterwards the player joins his words, star by star. Matthew doesn't name this angel; the
// wings and halo are tradition.
const JosephDream = (() => {
  const K = JosephKit, v3 = K.v3, WORDS = ["And she shall bring forth a son,", "and thou shalt call", "his name Jesus:", "for he shall save", "his people", "from their sins."];
  const SPOTS = [[.19, .22], [.79, .18], [.20, .43], [.78, .40], [.19, .64], [.79, .62]], LAY = [[4, 0, 2, 3, 5, 1], [2, 4, 0, 5, 1, 3], [3, 1, 5, 0, 2, 4]];
  const OVER = v3(-1, 1.32, -.15), YAW = -.72, UP = v3(0, 1, 0), SIDE = v3(Math.cos(YAW), 0, -Math.sin(YAW));   // he stays in the air over the bed, turned to Joseph
  const ease = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, END = 9.6;
  let set, wall, angel, far, skip, S, halo, glow, motes, lamp, g, G, layer, line;
  async function load(game) { G = game; [set, angel] = await Promise.all([K.still("dream"), K.figure("angel")]); wall = await K.bricks("dream-wall", set.proj); }
  function build() {
    S = new THREE.Scene(); S.add(set.root, wall.root, angel.root); far = K.sprite("rgba(255,244,214,1)", 1); S.add(far); skip = document.getElementById("skip"); skip.onclick = leap; S.add(new THREE.HemisphereLight(0xfff2da, 0xd2bcc0, 2.5)); const d = new THREE.DirectionalLight(0xffe6b8, 1.8); d.position.set(-3, 3, 6); S.add(d);
    angel.root.scale.setScalar(.86); angel.root.rotation.y = YAW; halo = K.sprite("rgba(255,214,130,.75)", 6); glow = K.sprite("rgba(255,244,210,.7)", 3.2); S.add(halo, glow); halo.material.depthTest = glow.material.depthTest = true;
    lamp = K.flame(1); lamp.root.position.copy(set.spot("lamp")); S.add(lamp.root);
    const n = 90, P = new Float32Array(n * 3), q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(P, 3)); motes = new THREE.Points(q, new THREE.PointsMaterial({ color: 0xffdf9a, size: .075, map: K.soft("rgba(255,255,255,1)", "rgba(255,255,255,0)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); motes.frustumCulled = false; motes.data = Array.from({ length: n }, () => ({ a: Math.random() * 6.28, r: .7 + Math.random() * 2.6, y: Math.random() * 3.4, s: .1 + Math.random() * .22, z: Math.random() * 2 - 1 })); S.add(motes); set.parts.forEach((p, i) => { p.seed = i * 1.7; });
    layer = document.getElementById("words"); line = document.getElementById("wlines"); return S;
  }
  function start() { g = { t: 0, come: 0, want: 0, wrong: 0, at: 0, game: false, sel: 0, lay: LAY[Math.floor(Math.random() * LAY.length)], cut: G.part && !G.calm ? 0 : -1 }; skip.hidden = true; set.tint.set(.55, .6, .85); layer.hidden = true; G.task(null); G.hint(""); if (G.part) story(); }
  function leap() { if (!g || g.cut < 0 || g.cut >= END || g.leap) return; g.leap = true; skip.hidden = true; JosephSound.tap(); G.blink(() => { g.cut = END; }); }
  async function story() {
    const me = g; if (g.cut < 0) { await G.wait(1.6); if (me !== g || G.part !== "dream") return; g.want = 1; JosephSound.glory(); await G.wait(3.4); } else { await new Promise((ok) => { g.there = ok; }); } if (me !== g || G.part !== "dream") return;
    await G.say({ text: "Behold, the angel of the Lord appeared unto him in a dream, saying,", ref: "Matthew 1:20", voice: ["v20b"] });
    await G.say({ who: "The angel of the Lord", text: "Joseph, thou son of David, fear not to take unto thee Mary thy wife: for that which is conceived in her is of the Holy Ghost.", ref: "Matthew 1:20", voice: ["v20c", "v20d", "v20e"] });
    await G.say({ who: "The angel of the Lord", text: "And she shall bring forth a son, and thou shalt call his name Jesus: for he shall save his people from their sins.", ref: "Matthew 1:21", voice: ["v21a", "v21b", "v21c"] });
    if (G.part === "dream") words();
  }
  function words() {
    g.game = true; g.at = 0; layer.hidden = false; layer.classList.add("on"); line.innerHTML = ""; layer.querySelectorAll("button").forEach((b) => b.remove());
    WORDS.forEach((w, i) => { const s = SPOTS[g.lay[i]], b = document.createElement("button"); b.type = "button"; b.dataset.i = i; b.style.left = s[0] * 100 + "%"; b.style.top = s[1] * 100 + "%"; b.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2l4.600 13.400L42 10l-7 12 11 6-13 2 2 13-11-8-11 8 2-13-13-2 11-6-7-12 13.400 5.400z"/></svg><span>${w}</span>`; b.onclick = () => pick(b); layer.appendChild(b); });
    const safe = document.getElementById("task"); G.task("Join the angel's words", 0, 6); for (const b of btns()) { const r = b.getBoundingClientRect(), over = safe.offsetLeft - r.left; if (over > 0) b.style.left = `calc(${b.style.left} + ${over}px)`; } G.hint(G.touch ? "Tap his words in order" : "Choose his words in order", "walk"); if (!G.touch) focus(0);
  }
  const btns = () => [...layer.querySelectorAll("button")]; function focus(i) { const b = btns(); g.sel = (i + b.length) % b.length; b[g.sel].focus({ preventScroll: true }); }
  function steer(dx, dy) { const b = btns(), a = document.activeElement, from = b.includes(a) ? a : b[g.sel || 0], r = from.getBoundingClientRect(); let best = null, bd = 1e9; for (const o of b) { if (o === from || o.classList.contains("got")) continue; const q = o.getBoundingClientRect(), x = q.x + q.width / 2 - r.x - r.width / 2, y = q.y + q.height / 2 - r.y - r.height / 2, al = x * dx + y * dy; if (al <= 4) continue; const d = al + Math.abs(x * dy - y * dx) * 1.8; if (d < bd) { bd = d; best = o; } } if (best) best.focus({ preventScroll: true }); else if (from !== a) from.focus({ preventScroll: true }); }
  function pick(b) {
    if (!g.game || b.classList.contains("got")) return; const i = +b.dataset.i;
    if (i !== g.at) { g.wrong++; JosephSound.no(); G.buzz(40); b.classList.remove("no"); void b.offsetWidth; b.classList.add("no"); if (g.wrong % 2 === 0) { const n = btns().find((x) => +x.dataset.i === g.at); if (n) { n.classList.add("clue"); setTimeout(() => n.classList.remove("clue"), 1800); } } return; }
    b.classList.add("got"); JosephSound.star(g.at); G.buzz(15); if (g.at) { const p = SPOTS[g.lay[g.at - 1]], q = SPOTS[g.lay[g.at]], l = document.createElementNS("http://www.w3.org/2000/svg", "line"); for (const [k, v] of [["x1", p[0]], ["y1", p[1]], ["x2", q[0]], ["y2", q[1]]]) l.setAttribute(k, v * 100 + "%"); line.appendChild(l); }
    g.at++; G.hint(""); G.task("Join the angel's words", g.at, 6); G.pieces([WORDS.slice(0, g.at).join(" ")], "Matthew 1:21", true); if (g.at === 6) done(); else if (!G.touch) { const n = btns().find((x) => !x.classList.contains("got")); if (n) n.focus({ preventScroll: true }); }
  }
  async function done() {
    g.game = false; G.hint(""); const star = g.wrong <= 1; G.star("dream", star); JosephSound.joy(); await G.wait(1.5); G.pieces([]); layer.classList.remove("on"); setTimeout(() => { layer.hidden = true; }, 500); G.task(null);
    await G.say({ text: "Behold, a virgin shall be with child, and shall bring forth a son, and they shall call his name Emmanuel, which being interpreted is, God with us.", ref: "Matthew 1:23", voice: ["v23b"], note: star ? "You remembered his words. You earned a star." : "Join them with one slip or none to earn a star." }); g.want = 0; G.next("light");
  }
  function update(dt, I) {
    g.t += dt; const film = g.cut >= 0, c = film ? (g.cut += dt) : 99;
    if (film) { if (I && I.hit) leap(); skip.hidden = c < 1.2 || c >= END - .4 || !!g.leap || !G.part; if (c >= 1.4 && !g.s1) { g.s1 = true; if (!g.leap) JosephSound.stones(); } if (c >= 4.1 && !g.s2) { g.s2 = true; if (!g.leap) JosephSound.glory(); } if (c >= END && g.there) { const ok = g.there; g.there = null; ok(); } }
    g.come += (g.want - g.come) * Math.min(1, dt * .9); const e = g.come * g.come * (3 - 2 * g.come), t = g.t, calm = G.calm;
    const T = film ? mix(.62, 1, ease(1.8, 7.6, c)) : .82 + .18 * Math.min(1, t / 3), w = g.game || g.at === 6 ? .62 : 1; g.dim = (g.dim || 1) + (w - (g.dim || 1)) * Math.min(1, dt * 2.5); set.tint.set((T + .02) * g.dim, (T + .02) * g.dim, Math.min(1.02, T + .12) * g.dim);
    const d = ease(3.8, 9.4, c), k = d * d * (3 - 2 * d), on = film ? ease(4.2, 6.4, c) : e, lit = film ? ease(3, 8.8, c) : e, p = angel.root.position.copy(OVER);
    if (film) p.set(mix(1.7, OVER.x, k), mix(1.5, OVER.y, k), mix(-26, OVER.z, 1 - Math.pow(1 - d, 2.1))); else p.y += (1 - e) * 3.4; if (!calm) p.y += .04 * Math.sin(t * 1.2);
    set.light(lit * .92); wall.set(film ? c - 1.4 : 99, t, lit, set.tint.x, calm); const star = film ? ease(2.4, 3.9, c) * (1 - ease(5.6, 7.4, c)) : 0; far.visible = star > .01; if (far.visible) { far.position.set(p.x, p.y + 1.2, p.z - 1); far.scale.setScalar(2 + 3 * ease(3.8, 6.4, c)); far.material.opacity = star; }
    angel.root.visible = on > .02; angel.root.rotation.y = film ? mix(-.25, YAW, k) : YAW; angel.move(dt, 0); if (film && d < 1) { const b = .16 * Math.sin(t * 2.6) * (1 - d) * 1.6; angel.turn("wingL", UP, b); angel.turn("wingR", UP, -b); angel.turn("wingtipL", UP, b * .8); angel.turn("wingtipR", UP, -b * .8); } angel.turn("head", UP, -.22); angel.turn("head", SIDE, .2);
    halo.position.copy(p).add(v3(.05, 1.25, -.75)); glow.position.copy(p).add(v3(0, 1.35, -.45)); halo.material.opacity = on * (.42 + .04 * Math.sin(t * .8)) * g.dim; glow.material.opacity = on * .4 * g.dim;
    for (const p of set.parts) { const k = calm ? .25 : 1; p.position.set(.07 * Math.sin(t * .33 + p.seed) * k, .13 * Math.sin(t * .5 + p.seed * 2) * k, 0); }
    const A = motes.geometry.attributes.position; motes.data.forEach((q, i) => { q.y += q.s * dt; if (q.y > 3.6) q.y = 0; A.setXYZ(i, OVER.x + Math.cos(q.a + t * .08) * q.r, q.y + .6, OVER.z + q.z * .8); }); A.needsUpdate = true; motes.material.opacity = (film ? ease(5.6, 8.6, c) : e) * .9; lamp.set(dt, 1);
  }
  return { load, build, start, update, steer, words, still: () => set.J, song: "dream", drift: true, get zoom() { return g && g.cut >= 0 ? mix(1, .93, ease(.8, 10.5, g.cut)) : 1; }, get lift() { return g && g.cut >= 0 ? mix(-.06, -.045, ease(.8, 10.5, g.cut)) : -.06; }, get playing() { return g && g.game; }, stop() { if (layer) layer.hidden = true; if (skip) skip.hidden = true; }, get state() { return g; } };
})();
