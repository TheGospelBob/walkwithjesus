// Part 3, the dream. Joseph sleeps, the wall opens on the sky and the angel of the Lord speaks Matthew 1:20-21. Nothing
// to win while he speaks. Afterwards the player joins his words, star by star. Matthew doesn't name this angel; the
// wings and halo are tradition.
const JosephDream = (() => {
  const K = JosephKit, v3 = K.v3, WORDS = ["And she shall bring forth a son,", "and thou shalt call", "his name Jesus:", "for he shall save", "his people", "from their sins."];
  const SPOTS = [[.18, .23], [.46, .18], [.20, .43], [.47, .39], [.17, .63], [.45, .60]], LAY = [[4, 0, 2, 3, 5, 1], [2, 4, 0, 5, 1, 3], [3, 1, 5, 0, 2, 4]];
  let set, angel, S, halo, glow, motes, lamp, g, G, layer, line;
  async function load(game) { G = game; [set, angel] = await Promise.all([K.still("dream"), K.figure("gabriel")]); }
  function build() {
    S = new THREE.Scene(); S.add(set.root, angel.root); S.add(new THREE.HemisphereLight(0xfff0d0, 0x8a90d0, 2.1)); const d = new THREE.DirectionalLight(0xffe0a8, 1.5); d.position.set(-2, 4, 6); S.add(d);
    angel.root.scale.setScalar(1.15); angel.root.rotation.y = -.42; halo = K.sprite("rgba(255,214,130,.75)", 7.5); glow = K.sprite("rgba(255,244,210,.7)", 3.6); S.add(halo, glow); halo.material.depthTest = glow.material.depthTest = true;
    lamp = K.flame(1); lamp.root.position.copy(set.spot("lamp")); S.add(lamp.root);
    const n = 90, P = new Float32Array(n * 3), q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(P, 3)); motes = new THREE.Points(q, new THREE.PointsMaterial({ color: 0xffdf9a, size: .075, map: K.soft("rgba(255,255,255,1)", "rgba(255,255,255,0)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); motes.frustumCulled = false; motes.data = Array.from({ length: n }, () => ({ a: Math.random() * 6.28, r: .7 + Math.random() * 2.6, y: Math.random() * 3.4, s: .1 + Math.random() * .22, z: Math.random() * 2 - 1 })); S.add(motes); set.parts.forEach((p, i) => { p.seed = i * 1.7; });
    layer = document.getElementById("words"); line = document.getElementById("wlines"); return S;
  }
  function start() { g = { t: 0, come: 0, want: 0, wrong: 0, at: 0, game: false, sel: 0, lay: LAY[Math.floor(Math.random() * LAY.length)], out: false }; set.tint.set(.55, .6, .85); layer.hidden = true; G.task(null); G.hint(""); story(); }
  async function story() {
    await G.wait(1.6); if (G.part !== "dream") return; g.want = 1; JosephSound.glory(); await G.wait(3.4);
    await G.say({ text: "Behold, the angel of the Lord appeared unto him in a dream, saying,", ref: "Matthew 1:20", voice: ["v20b"] });
    await G.say({ who: "The angel of the Lord", text: "Joseph, thou son of David, fear not to take unto thee Mary thy wife: for that which is conceived in her is of the Holy Ghost.", ref: "Matthew 1:20", voice: ["v20c", "v20d", "v20e"] });
    await G.say({ who: "The angel of the Lord", text: "And she shall bring forth a son, and thou shalt call his name Jesus: for he shall save his people from their sins.", ref: "Matthew 1:21", voice: ["v21a", "v21b", "v21c"] });
    if (G.part === "dream") words();
  }
  function words() {
    g.game = true; g.at = 0; layer.hidden = false; layer.classList.add("on"); line.innerHTML = ""; layer.querySelectorAll("button").forEach((b) => b.remove());
    WORDS.forEach((w, i) => { const s = SPOTS[g.lay[i]], b = document.createElement("button"); b.type = "button"; b.dataset.i = i; b.style.left = s[0] * 100 + "%"; b.style.top = s[1] * 100 + "%"; b.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2l4.600 13.400L42 10l-7 12 11 6-13 2 2 13-11-8-11 8 2-13-13-2 11-6-7-12 13.400 5.400z"/></svg><span>${w}</span>`; b.onclick = () => pick(b); layer.appendChild(b); });
    G.task("Join the angel's words", 0, 6); G.hint(G.touch ? "Tap his words in order" : "Choose his words in order", "walk"); if (!G.touch) focus(0);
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
  function update(dt) {
    g.t += dt; g.come += (g.want - g.come) * Math.min(1, dt * .9); const e = g.come * g.come * (3 - 2 * g.come), t = g.t, calm = G.calm;
    const T = .55 + .45 * Math.min(1, t / 3) + 0 * e, w = g.game || g.at === 6 ? .62 : 1; g.dim = (g.dim || 1) + (w - (g.dim || 1)) * Math.min(1, dt * 2.5); set.tint.set((T + .02) * g.dim, (T + .02) * g.dim, Math.min(1.02, T + .12) * g.dim);
    angel.root.position.set(1.95, -.42 + (1 - e) * 2.6 + (calm ? 0 : .05 * Math.sin(t * .9)), -.95 - (1 - e) * 2.2); angel.root.visible = e > .02; angel.move(dt, 0); const s = 1.15 * (.55 + .45 * Math.min(1, e * 1.6)); angel.root.scale.setScalar(s);
    halo.position.copy(angel.root.position).add(v3(.1, 1.7, -.9)); glow.position.copy(angel.root.position).add(v3(0, 1.75, -.45)); halo.material.opacity = e * (.42 + .04 * Math.sin(t * .8)) * g.dim; glow.material.opacity = e * .42 * g.dim;
    for (const p of set.parts) { const k = calm ? .25 : 1; p.position.set(.07 * Math.sin(t * .33 + p.seed) * k, .13 * Math.sin(t * .5 + p.seed * 2) * k, 0); }
    const A = motes.geometry.attributes.position; motes.data.forEach((q, i) => { q.y += q.s * dt; if (q.y > 3.6) q.y = 0; A.setXYZ(i, 2.05 + Math.cos(q.a + t * .08) * q.r, q.y, -1 + q.z); }); A.needsUpdate = true; motes.material.opacity = e * .9; lamp.set(dt, 1);
  }
  return { load, build, start, update, steer, words, still: () => set.J, song: "dream", drift: true, get playing() { return g && g.game; }, stop() { if (layer) layer.hidden = true; }, get state() { return g; } };
})();
