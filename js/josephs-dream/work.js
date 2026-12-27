// Part 1, the workshop: five jobs in a row. A yoke is carved, then Joseph makes a table for the home he hopes to share with
// Mary: saw it, smooth it, drill it, fit it (carpentry.js has the other four). Three legs go in and the fourth lies
// on the bench. Then he hears the news, and the table waits. After the dream he finishes it (JosephLast, below). Imagined for the game: Matthew 13:55 calls Jesus
// "the carpenter's son", and doesn't say what Joseph made.
const JosephWork = (() => {
  const K = JosephKit, v3 = K.v3, CX = -.35, TOP = .935, HALF = 1.2, N = 26, LAYERS = 2, ORDER = ["yoke", "saw", "plane", "drill", "fit"];
  let at = 0;   // the job in hand, kept while the page is open, so "Start this part over" starts this job over
  let set, J, joe, wood, board, plane, shadow, jobs, tex, ctx, cells, knots, light, sun, lamp, curls, g, G, S, dusk = 0, last = false;
  async function load(game) {
    G = game; const [s, f] = await Promise.all([K.still("work"), K.figure("joseph_work")]); set = s; J = s.J; joe = f;
  }
  function build() {
    S = new THREE.Scene(); S.add(set.root, joe.root); wood = new THREE.Group(); S.add(wood); light = new THREE.HemisphereLight(0xffe3c0, 0x9a6440, 1.75); sun = new THREE.DirectionalLight(0xffdba8, 1.9); sun.position.set(-4, 5, 5); S.add(light, sun);
    const c = document.createElement("canvas"); c.width = 1024; c.height = 128; ctx = c.getContext("2d"); tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const side = new THREE.MeshLambertMaterial({ map: K.wood("#c4935a", "#6f4526") }), top = new THREE.MeshLambertMaterial({ map: tex });
    board = new THREE.Group(); const b = K.box(2.7, .09, .42, side, .018); board.add(b); const t = new THREE.Mesh(new THREE.PlaneGeometry(2.66, .385), top); t.rotation.x = -Math.PI / 2; t.position.y = .0465; board.add(t); board.position.set(CX, .89, -.12); wood.add(board);
    const sh = shadow = K.blob(1); sh.scale.set(1.5, .32, 1); sh.position.set(CX, .851, -.1); wood.add(sh);
    const dark = new THREE.MeshLambertMaterial({ map: K.wood("#7a4a2a", "#3c2010", 128, 64) }), iron = new THREE.MeshLambertMaterial({ color: 0x9aa0a4 });
    plane = new THREE.Group(); const body = K.box(.52, .13, .17, dark, .025), h = K.box(.07, .16, .07, dark, .02), k = K.box(.06, .12, .06, dark, .02), ir = K.box(.03, .2, .11, iron, .006); body.position.y = .065; h.position.set(-.17, .18, 0); h.rotation.z = -.2; k.position.set(.18, .17, 0); ir.position.set(.03, .16, 0); ir.rotation.z = .5; plane.add(body, h, k, ir); wood.add(plane);
    lamp = K.flame(1); lamp.root.position.copy(set.spot("lamp")); S.add(lamp.root);
    curls = []; for (let i = 0; i < 14; i++) curls.push(newCurl(wood)); jobs = JosephCarpentry.init(G, wood, joe); return S;
  }
  // a shaving: a ribbon that rolls itself up; longer strokes make bigger rolls
  function newCurl(S) { const n = 40, P = new Float32Array(n * 6), I = []; for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(P, 3)); q.setIndex(I); const m = new THREE.Mesh(q, new THREE.MeshLambertMaterial({ color: 0xf0cf98, side: THREE.DoubleSide })); m.frustumCulled = false; m.visible = false; S.add(m); return { m, len: 0, t: 0, v: v3(), spin: 0, live: false }; }
  function shape(c) { const P = c.m.geometry.attributes.position, n = 40, turns = 1.2 + c.len * 2.6, r0 = .022, r1 = .035 + c.len * .035; for (let i = 0; i < n; i++) { const u = i / (n - 1), a = u * turns * 6.283, r = r0 + (r1 - r0) * u; P.setXYZ(i * 2, Math.cos(a) * r, Math.sin(a) * r, -.07); P.setXYZ(i * 2 + 1, Math.cos(a) * r, Math.sin(a) * r, .07); } P.needsUpdate = true; c.m.geometry.computeVertexNormals(); }
  function paint() {
    const w = 1024 / N; for (let i = 0; i < N; i++) { const d = cells[i], x = i * w; ctx.fillStyle = ["#eccb93", "#cfa268", "#a87a4c", "#7f5a3a"][d]; ctx.fillRect(x, 0, w + 1, 128); sd = 11 + i * 37 + d; for (let k = 0; k < 5 + d * 9; k++) { ctx.strokeStyle = d ? "#3f2614" : "#b98a50"; ctx.globalAlpha = d ? .16 + d * .07 : .16; ctx.lineWidth = d ? 1 + rnd() * (d * 1.7) : 1; const y = rnd() * 128; ctx.beginPath(); ctx.moveTo(x + rnd() * w * .5, y); ctx.lineTo(x + w * (.5 + rnd() * .5), y + rnd() * 4 - 2); ctx.stroke(); } ctx.globalAlpha = 1; }
    for (const k of knots) { const x = (k.i + .5) * w; for (let r = 5; r > 0; r--) { ctx.strokeStyle = r % 2 ? "#6f4526" : "#a06d3e"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, 60 + k.o, r * 6.5, r * 4, 0, 0, 7); ctx.stroke(); } ctx.fillStyle = "#4f2f18"; ctx.beginPath(); ctx.ellipse(x, 60 + k.o, 6, 4, 0, 0, 7); ctx.fill(); }
    tex.needsUpdate = true;
  }
  let sd = 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const near = (x) => knots.some((k) => Math.abs((k.i + .5) / N * 2.4 - 1.2 - x) < .17);

  function start() { last = G.part === "last"; dusk = 0; g = { job: "", slips: 0, t: 0, over: false }; begin(last ? "fit" : ORDER[at]);
    if (last) JosephFinds.hide(S, "boat", 1.12, 1.385, -2.62, { turn: -.35 }); else { JosephFinds.hide(S, "lamb", .3, 1.385, -2.62); JosephFinds.hide(S, "lamp", -2.35, .02, -.25, { turn: .3 }); } }
  function begin(job) {
    Object.assign(g, { job, x: -HALF, v: 0, pace: 0, slips: 0, long: 0, stroke: 0, clean: true, bad: 0, hop: 0, drag: null, jx: -HALF, done: false, right: false, told: false, cut: null, over: false, beat: 0, seen: 0, news: false, dark: false });
    const own = job === "plane"; board.visible = shadow.visible = plane.visible = own; curls.forEach((c) => { c.m.visible = false; c.live = false; }); for (const k in jobs) jobs[k].root.visible = k === job; JosephCarpentry.sweep(); joe.root.position.set(CX - 1, .12, -.98); joe.root.rotation.y = 0; JosephCarpentry.place(CX - 1, job); G.ring(null); G.slips(last ? null : 0);
    if (!own) return jobs[job].start(last); cells = new Array(N).fill(LAYERS); knots = [{ i: 8, o: 6 }, { i: 18, o: -8 }]; paint(); G.task("Smooth the table top", 0); G.hint(G.touch ? "Slide the plane to the right, slow and steady" : "Push right along the grain, slow and steady", "work");
  }
  const JOB = { yoke: "The yoke", saw: "The saw", plane: "The plane", drill: "The drill", fit: "The table" };
  // two slips or fewer earn a gold star, and none at all earns the sparkle too. Without gold, one button plays the job again
  async function rate(slips) {
    const me = g, job = g.job, had = G.golds([job]); G.slips(null); if (G.gold(job, slips, "Well made!", JOB[job]) || had) { await G.wait(1.7); return me === g; }
    const it = job === "fit" ? "Three legs are in" : JOB[job] + " is done"; G.award("plain", it, `${slips} slips. Gold allows ${G.ALLOW}`); await G.wait(1.5); if (me !== g) return false;
    if (await G.say({ text: `${it}, with ${slips} slips. Gold allows ${G.ALLOW}.`, go: job === "fit" ? "Continue" : "Next job", alt: "Try for gold" }) === "alt") { await G.blink(() => { if (me === g) begin(job); }); return false; }
    return me === g;
  }
  async function after(slips) {
    const me = g; g.over = true; if (last) { await G.wait(.4); if (me === g) G.next("light"); return; }
    if (await rate(slips)) { at++; await G.blink(() => { if (me === g) begin(ORDER[at]); }); if (me === g) G.how(ORDER[at]); }
  }
  // every eighth of a job is one good move; a slip ends the run
  function count(slips) { if (slips > g.seen) { g.seen = slips; g.beat = Math.floor(G.prog * 8 + .01); return G.miss(); const t = G.left(slips); G.slips(slips); return t && G.wait(.9).then(() => G.pop(t)); } const b = Math.floor(G.prog * 8 + .01); if (b > g.beat) { g.beat = b; G.good(); } }
  // one leg is left when the news comes, and the light goes out of the day
  async function news() {
    const me = g; g.news = true; await G.wait(.5); if (me !== g || !await rate(jobs.fit.slips)) return;
    await G.say({ text: "Three legs are in. The table is nearly done, but news has come to Joseph about Mary, and he puts down his tools." }); if (me !== g) return; g.dark = true; JosephSound.music(""); await G.wait(1.9); if (me !== g) return;
    await G.say({ text: "Now the birth of Jesus Christ was on this wise: When as his mother Mary was espoused to Joseph, before they came together, she was found with child of the Holy Ghost.", ref: "Matthew 1:18", voice: ["v18"] }); if (me !== g) return; at = 0; g.over = true; G.next();
  }
  function freeCurl(len, x) { const c = curls.find((k) => !k.live) || curls.reduce((a, b) => a.t > b.t ? a : b); c.len = len; shape(c); c.live = true; c.m.visible = true; c.t = 0; c.rest = false; c.m.position.set(x, TOP + .16, -.12); c.v.set(.5 + Math.random() * .5, 1.5 + Math.random() * .4, .75 + Math.random() * .7); c.spin = (Math.random() - .5) * 9; c.m.rotation.set(Math.random(), Math.random() * 3, 0); }
  function planing(dt, I) {
    // a finger moves the plane itself; keys and sticks build up speed while they are held
    let want; const old = g.x;
    if (I.point && I.down) { const at = G.onPlane(I.point, TOP + .05); if (at) { if (g.drag === null) g.drag = at.x - g.x; want = Math.max(-HALF, Math.min(HALF, at.x - g.drag)); const v = Math.max(-3.4, Math.min(3.4, (want - g.x) * 11)); g.v += (v - g.v) * Math.min(1, dt * 18); } }
    else { g.drag = null; const to = I.x * (I.x > 0 ? 1.1 : 2.3); g.v += Math.max(-dt * 6, Math.min(dt * (I.x > 0 ? 1.0 : 6), to - g.v)); if (!I.x) g.v *= Math.exp(-dt * 9); }
    g.x = Math.max(-HALF, Math.min(HALF, g.x + g.v * dt)); if (g.x === -HALF || g.x === HALF) g.v *= .5; const v = (g.x - old) / Math.max(dt, .001);
    const knot = near(g.x), lim = g.drag === null ? (knot ? 1.02 : 1.4) : (knot ? 2.1 : 2.7); g.pace += (v - g.pace) * Math.min(1, dt * 9); g.bad = Math.max(0, g.bad - dt); g.hop = Math.max(0, g.hop - dt * 5);
    if (v > .05) {
      if (g.pace > lim && !g.bad) { g.bad = .55; g.pace = 0; g.slips++; g.clean = false; g.hop = 1; JosephSound.skip(); G.buzz(40); G.pop(knot ? "Easy at the knot" : "Too fast, it skipped"); if (g.stroke > .25) freeCurl(g.stroke * .5, g.x); g.stroke = 0; }
      if (!g.bad) {
        const a = Math.floor((old + HALF) / (HALF * 2) * N), b = Math.floor((g.x + HALF) / (HALF * 2) * N + (g.x >= HALF - .12 ? 1 : 0)); let cut = 0; for (let i = Math.max(0, a); i < Math.min(N, b); i++) if (cells[i] > 0 && !(g.cut && g.cut[i])) { cells[i]--; (g.cut = g.cut || {})[i] = 1; cut++; }
        if (cut) { paint(); G.task("Smooth the table top", 1 - cells.reduce((p, c) => p + c, 0) / (N * LAYERS)); g.stroke += cut / N; } if (g.stroke) JosephSound.shave(v, g.stroke); g.right = true;
      }
    } else if (v < -.12) {
      JosephSound.back(-v);
      if (g.right) { end(); }
    }
    if (g.x >= HALF - .005 && g.right) end();
    if (!g.told && g.slips === 0 && cells.every((c) => c < LAYERS)) { g.told = true; G.hint(G.touch ? "Bring it back, then push again" : "Pull back left, then push again", "work"); }
    if (cells.every((c) => c === 0) && !g.done) { g.done = true; end(); JosephSound.curl(); G.pop("Smooth as can be"); G.hint(""); const me = g; G.wait(1.3).then(() => { if (me === g) after(g.slips); }); }
  }
  function end() { if (g.stroke > .06) { freeCurl(g.stroke, g.x); if (g.stroke > .93 && g.clean) { g.long++; JosephSound.curl(); G.pop("One long curl!"); } } g.stroke = 0; g.clean = true; g.right = false; g.cut = null; }
  const pole = v3(0, -1, -.35);
  function update(dt, I) {
    g.t += dt; const J2 = jobs[g.job]; dusk += ((g.dark ? 1 : 0) - dusk) * Math.min(1, dt * .8); const T = 1 - dusk; if (last) set.tint.set(1.12, 1.06, .98); else set.tint.set(.5 + .5 * T, .44 + .56 * T, .58 + .42 * T); light.intensity = 1.75 - .8 * dusk + (last ? .2 : 0); sun.intensity = 1.9 - 1.3 * dusk; lamp.set(dt, 1); JosephCarpentry.settle(dt);
    if (J2) { if (!G.busy && !g.over) { J2.update(dt, I); if (!last) count(J2.slips); if (J2.state.mode === "rest" && !g.news) news(); } J2.pose(dt); if (J2.done && !g.over) after(J2.slips); return; }
    if (!G.busy && !g.done) { planing(dt, I); count(g.slips); } const tx = CX + g.x * .86, k = Math.min(1, dt * 6); g.jx += (tx - CX - g.jx) * k; const sp = Math.abs(tx - CX - g.jx);
    joe.root.position.x = CX + g.jx; joe.move(dt, Math.min(.6, sp * 1.5), 1.1); joe.turn("spine", v3(1, 0, 0), .16); joe.turn("head", v3(1, 0, 0), .12); JosephCarpentry.lean(dt);
    plane.position.set(CX + g.x, TOP + g.hop * .05 + (g.v < -.12 ? .03 : 0), -.14); plane.rotation.z = g.hop * .08; plane.updateMatrixWorld();
    JosephCarpentry.grip("R", v3(-.17, .24, 0).applyMatrix4(plane.matrixWorld), pole); JosephCarpentry.grip("L", v3(.18, .22, 0).applyMatrix4(plane.matrixWorld), pole);
    for (const c of curls) if (c.live) { c.t += dt; if (c.rest) continue; c.v.y -= 7.5 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += c.spin * dt; c.m.rotation.z += c.spin * .6 * dt; const y = c.m.position.z < .4 && c.m.position.z > -.4 && c.m.position.y > .7 ? .87 : .05; if (c.m.position.y < y + c.len * .03 + .02) { c.m.position.y = y + c.len * .03 + .02; if (c.v.y < -1) { c.v.y *= -.25; c.v.x *= .5; c.v.z *= .6; c.spin *= .3; } else { c.rest = true; } } }
  }
  return { load, build, start, update, get cells() { return cells; }, still: () => J, song: "day", zoom: .72, lift: -.024, get state() { return g; }, get jobs() { return jobs; }, set at(i) { at = i; }, get at() { return at; }, ORDER, JOB };
})();

// The morning after the dream: the last leg. The same bench, in new light.
const JosephLast = Object.create(JosephWork, { song: { value: "morning" } });
