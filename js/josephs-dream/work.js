// Part 1, the workshop. Smooth a board with the grain (steady hands cut long curls, hurried ones skip), then drive four
// pegs in time. Imagined for the game: Matthew 13:55 calls Jesus "the carpenter's son"; the table is ours.
const JosephWork = (() => {
  const K = JosephKit, v3 = K.v3, CX = -.35, TOP = .935, HALF = 1.2, N = 26, LAYERS = 3;
  let set, J, joe, board, plane, mallet, pegs, tex, ctx, cells, knots, light, sun, lamp, curls, g, G;
  async function load(game) {
    G = game; const [s, f] = await Promise.all([K.still("work"), K.figure("joseph")]); set = s; J = s.J; joe = f;
  }
  function build() {
    const S = new THREE.Scene(); S.add(set.root, joe.root); light = new THREE.HemisphereLight(0xffe3c0, 0x9a6440, 1.75); sun = new THREE.DirectionalLight(0xffdba8, 1.9); sun.position.set(-4, 5, 5); S.add(light, sun);
    const c = document.createElement("canvas"); c.width = 1024; c.height = 128; ctx = c.getContext("2d"); tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const side = new THREE.MeshLambertMaterial({ map: K.wood("#c4935a", "#6f4526") }), top = new THREE.MeshLambertMaterial({ map: tex });
    board = new THREE.Group(); const b = K.box(2.7, .09, .42, side, .018); board.add(b); const t = new THREE.Mesh(new THREE.PlaneGeometry(2.66, .385), top); t.rotation.x = -Math.PI / 2; t.position.y = .0465; board.add(t); board.position.set(CX, .89, -.12); S.add(board);
    const sh = K.blob(1); sh.scale.set(1.5, .32, 1); sh.position.set(CX, .851, -.1); S.add(sh);
    const dark = new THREE.MeshLambertMaterial({ map: K.wood("#7a4a2a", "#3c2010", 128, 64) }), iron = new THREE.MeshLambertMaterial({ color: 0x9aa0a4 });
    plane = new THREE.Group(); const body = K.box(.52, .13, .17, dark, .025), h = K.box(.07, .16, .07, dark, .02), k = K.box(.06, .12, .06, dark, .02), ir = K.box(.03, .2, .11, iron, .006); body.position.y = .065; h.position.set(-.17, .18, 0); h.rotation.z = -.2; k.position.set(.18, .17, 0); ir.position.set(.03, .16, 0); ir.rotation.z = .5; plane.add(body, h, k, ir); S.add(plane);
    mallet = new THREE.Group(); const st = K.box(.05, .5, .05, side, .012), hd = K.box(.17, .16, .3, dark, .03); st.position.y = .12; hd.position.y = .4; mallet.add(st, hd); mallet.visible = false; S.add(mallet);
    pegs = [-.95, -.34, .34, .95].map((x) => { const p = K.box(.07, .3, .07, new THREE.MeshLambertMaterial({ color: 0xe6c391 }), .015); p.position.set(CX + x, TOP + .11, -.12); p.visible = false; S.add(p); return { m: p, x: CX + x, d: 0 }; });
    lamp = K.flame(1); lamp.root.position.copy(set.spot("lamp")); S.add(lamp.root);
    curls = []; for (let i = 0; i < 14; i++) curls.push(newCurl(S)); return S;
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

  function start() {
    g = { job: "plane", x: -HALF, v: 0, pace: 0, slips: 0, miss: 0, long: 0, stroke: 0, clean: true, bad: 0, hop: 0, t: 0, drag: null, jx: -HALF, peg: 0, ring: 0, swing: 0, wait: 0, done: false, lean: 0, right: false, told: false };
    cells = new Array(N).fill(LAYERS); knots = [{ i: 8, o: 6 }, { i: 18, o: -8 }]; paint(); plane.visible = true; mallet.visible = false; pegs.forEach((p) => { p.m.visible = false; p.d = 0; }); curls.forEach((c) => { c.m.visible = false; c.live = false; });
    joe.root.position.set(CX - 1, .12, -.98); joe.root.rotation.y = 0; G.task("Smooth the board", 0); G.hint(G.touch ? "Slide the plane to the right, slow and steady" : "Push right along the grain, slow and steady", "work");
  }
  function freeCurl(len, x) { const c = curls.find((k) => !k.live) || curls.reduce((a, b) => a.t > b.t ? a : b); c.len = len; shape(c); c.live = true; c.m.visible = true; c.t = 0; c.rest = false; c.m.position.set(x, TOP + .16, -.12); c.v.set(.5 + Math.random() * .5, 1.5 + Math.random() * .4, .75 + Math.random() * .7); c.spin = (Math.random() - .5) * 9; c.m.rotation.set(Math.random(), Math.random() * 3, 0); }
  function planing(dt, I) {
    // a finger moves the plane itself; keys and sticks build up speed while they are held
    let want; const old = g.x;
    if (I.point && I.down) { const at = G.onPlane(I.point, TOP + .05); if (at) { if (g.drag === null) g.drag = at.x - g.x; want = Math.max(-HALF, Math.min(HALF, at.x - g.drag)); const v = Math.max(-3.2, Math.min(3.2, (want - g.x) * 11)); g.v += (v - g.v) * Math.min(1, dt * 18); } }
    else { g.drag = null; const to = I.x * (I.x > 0 ? 1.1 : 2.3); g.v += Math.max(-dt * 6, Math.min(dt * (I.x > 0 ? 1.0 : 6), to - g.v)); if (!I.x) g.v *= Math.exp(-dt * 9); }
    g.x = Math.max(-HALF, Math.min(HALF, g.x + g.v * dt)); if (g.x === -HALF || g.x === HALF) g.v *= .5; const v = (g.x - old) / Math.max(dt, .001);
    const knot = near(g.x), lim = g.drag === null ? (knot ? .85 : 1.22) : (knot ? 1.55 : 2); g.pace += (v - g.pace) * Math.min(1, dt * 9); g.bad = Math.max(0, g.bad - dt); g.hop = Math.max(0, g.hop - dt * 5);
    if (v > .05) {
      if (g.pace > lim && !g.bad) { g.bad = .55; g.pace = 0; g.slips++; g.clean = false; g.hop = 1; JosephSound.skip(); G.buzz(40); G.pop(knot ? "Easy at the knot" : "Too fast, it skipped"); if (g.stroke > .25) freeCurl(g.stroke * .5, g.x); g.stroke = 0; }
      if (!g.bad) {
        const a = Math.floor((old + HALF) / (HALF * 2) * N), b = Math.floor((g.x + HALF) / (HALF * 2) * N + (g.x >= HALF - .12 ? 1 : 0)); let cut = 0; for (let i = Math.max(0, a); i < Math.min(N, b); i++) if (cells[i] > 0 && !(g.cut && g.cut[i])) { cells[i]--; (g.cut = g.cut || {})[i] = 1; cut++; }
        if (cut) { paint(); G.task("Smooth the board", 1 - cells.reduce((p, c) => p + c, 0) / (N * LAYERS)); g.stroke += cut / N; } if (g.stroke) JosephSound.shave(v, g.stroke); g.right = true;
      }
    } else if (v < -.12) {
      JosephSound.back(-v);
      if (g.right) { end(); }
    }
    if (g.x >= HALF - .005 && g.right) end();
    if (!g.told && g.slips === 0 && cells.every((c) => c < LAYERS)) { g.told = true; G.hint(G.touch ? "Bring it back, then push again" : "Pull back left, then push again", "work"); }
    if (cells.every((c) => c === 0) && !g.done) { g.done = true; end(); JosephSound.curl(); G.pop("Smooth as can be"); G.hint(""); setTimeout(() => { if (G.part === "work") toPegs(); }, 1300); }
  }
  function end() { if (g.stroke > .06) { freeCurl(g.stroke, g.x); if (g.stroke > .93 && g.clean) { g.long++; JosephSound.curl(); G.pop("One long curl!"); } } g.stroke = 0; g.clean = true; g.right = false; g.cut = null; }
  function toPegs() { g.job = "pegs"; plane.visible = false; mallet.visible = true; pegs.forEach((p) => { p.m.visible = true; }); g.peg = 0; g.ring = -.5; G.task("Drive the pegs", 0); G.hint("Strike when the ring meets the peg", "act", "Strike"); }
  const SPEED = 1.25;
  function pegging(dt, I) {
    const p = pegs[g.peg]; g.wait -= dt; g.swing = Math.max(0, g.swing - dt * 5.5);
    if (!p) { G.ring(null); return; } if (g.wait <= 0) g.ring += dt / SPEED; if (g.ring > 1.22) { g.ring = 0; }
    const s = G.toScreen(v3(p.x, TOP + .26 - p.d * .11, -.12)); G.ring(g.ring < 0 || g.wait > 0 ? { ...s, r: 0 } : { ...s, r: Math.max(0, 1 - g.ring) });
    if (I.hit && g.wait <= 0 && g.ring > .1) {
      const off = Math.abs(1 - g.ring); g.swing = 1; g.ring = 0; g.wait = .34;
      if (off < .17) { p.d += off < .07 ? 1 : .5; p.d = Math.min(1, p.d); JosephSound.knock(off < .07 ? 2 : 1); G.buzz(25); if (off < .07) G.pop("Square on!"); } else { g.miss++; JosephSound.dull(); G.pop(g.ring < 1 ? "Wait for the ring" : ""); }
      G.task("Drive the pegs", pegs.reduce((a, q) => a + q.d, 0) / 4);
      if (p.d >= 1) { g.peg++; g.wait = .75; g.ring = 0; if (g.peg === 4) { G.ring(null); G.hint(""); JosephSound.curl(); setTimeout(() => { if (G.part === "work") finish(); }, 900); } }
    }
  }
  async function finish() { const star = g.slips <= 3 && g.miss <= 3; G.star("work", star); await G.say({ text: "The board is smooth and the pegs are tight. Evening has come, and Joseph has more on his mind than wood.", note: star ? "Steady hands. You earned a star." : "Fewer slips and misses earn a star." }); G.next(); }
  const up = v3(0, 1, 0), pole = v3(0, -1, -.35);
  function update(dt, I) {
    g.t += dt; if (!G.busy) { if (g.job === "plane") { if (!g.done) planing(dt, I); } else pegging(dt, I); }
    const tx = g.job === "plane" ? CX + g.x * .86 : pegs[Math.min(3, g.peg)].x - .12, k = Math.min(1, dt * 6); g.jx += (tx - CX - g.jx) * k; const sp = Math.abs(tx - CX - g.jx);
    joe.root.position.x = CX + g.jx; joe.move(dt, Math.min(.6, sp * 1.5), 1.1); joe.turn("spine", v3(1, 0, 0), .16); joe.turn("head", v3(1, 0, 0), .12);
    if (g.job === "plane") {
      plane.position.set(CX + g.x, TOP + g.hop * .05 + (g.v < -.12 ? .03 : 0), -.14); plane.rotation.z = g.hop * .08; plane.updateMatrixWorld();
      joe.reach("R", v3(-.17, .24, 0).applyMatrix4(plane.matrixWorld), pole); joe.reach("L", v3(.18, .22, 0).applyMatrix4(plane.matrixWorld), pole);
    } else {
      const p = pegs[Math.min(3, g.peg)], s = Math.sin(Math.min(1, g.swing) * Math.PI), h = TOP + .30 - p.d * .22, wind = g.peg < 4 ? Math.max(0, Math.min(1, g.ring)) * .25 : 0;
      const at = v3(p.x - .30, h + .16 + wind * .7 - (g.swing > 0 ? s * .22 : 0), -.26); joe.reach("R", at, pole); joe.reach("L", v3(p.x + .16, TOP + .07, -.24), pole);
      mallet.position.copy(at); mallet.rotation.set(0, .25, -1.25 + wind * 1.5 - (g.swing > 0 ? s * .3 : 0)); pegs.forEach((q) => { const y = TOP + .11 - q.d * .20; q.m.position.y += (y - q.m.position.y) * Math.min(1, dt * 22); });
    }
    for (const c of curls) if (c.live) { c.t += dt; if (c.rest) continue; c.v.y -= 7.5 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += c.spin * dt; c.m.rotation.z += c.spin * .6 * dt; const y = c.m.position.z < .12 && c.m.position.z > -.62 && c.m.position.y > .7 ? .87 : .05; if (c.m.position.y < y + c.len * .03 + .02) { c.m.position.y = y + c.len * .03 + .02; if (c.v.y < -1) { c.v.y *= -.25; c.v.x *= .5; c.v.z *= .6; c.spin *= .3; } else { c.rest = true; } } }
    lamp.set(dt, 1); void up;
  }
  return { load, build, start, update, get cells() { return cells; }, still: () => J, song: "day", zoom: .8, lift: -.03, get state() { return g; } };
})();
