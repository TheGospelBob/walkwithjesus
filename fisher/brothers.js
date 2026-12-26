// Andrew, and the places where the brothers need each other.
// He crosses the whole level himself: he runs, hops, rides, swings on the ropes and climbs, a few steps behind Simon.
// His hops always land, because each one is aimed at where the board is, not where it was. At six places neither man
// gets past alone: first Andrew helps Simon, then Simon helps Andrew.
const Brothers = (() => {
  const { abs, sign, min, max, sin, cos, sqrt, exp, PI } = Math, sat = (x) => min(1, max(0, x)), ease = (u) => u * u * (3 - 2 * u), mix = (a, b, k) => a + (b - a) * k;
  const RUN = 5.7, GR = 34, HALF = 0.34;
  const J = (o) => { const r = {}; for (const k in o) r[k] = o[k]; return r; };
  // ---- held tasks
  const haul = (h, k = 1) => { const a = sin(h), b = -a; return J({ spine: [-0.16 * k - 0.05 * a, 0.06 * a, 0], chest: [-0.08 * k, 0.08 * a, 0], upper_armR: [-1.75 + 0.42 * a, 0, 0.12], forearmR: [-0.55 - 0.35 * max(0, a), 0, 0], upper_armL: [-1.75 + 0.42 * b, 0, -0.12], forearmL: [-0.55 - 0.35 * max(0, b), 0, 0], head: [-0.18, 0, 0] }); };
  const PUSH = J({ spine: [0.42, 0, 0], chest: [0.12, 0, 0], upper_armR: [-1.62, 0, 0.05], forearmR: [-0.12, 0, 0], upper_armL: [-1.62, 0, -0.05], forearmL: [-0.12, 0, 0], head: [-0.30, 0, 0] });
  const CUP = J({ spine: [0.42, 0, 0], chest: [0.16, 0, 0], upper_armR: [-0.62, 0, 0.30], forearmR: [-0.62, 0, 0], upper_armL: [-0.62, 0, -0.30], forearmL: [-0.62, 0, 0], head: [-0.25, 0, 0] });
  const FLING = J({ spine: [-0.10, 0, 0], chest: [-0.08, 0, 0], upper_armR: [-2.5, 0, 0.12], forearmR: [-0.3, 0, 0], upper_armL: [-2.5, 0, -0.12], forearmL: [-0.3, 0, 0], head: [-0.4, 0, 0] });
  const REACH = J({ spine: [0.78, 0, 0], chest: [0.24, 0, 0], upper_armR: [-0.95, 0, 0.05], forearmR: [-0.10, 0, 0], upper_armL: [-0.75, 0, -0.10], forearmL: [-0.25, 0, 0], head: [-0.30, 0, 0] });
  const UPARM = J({ spine: [-0.04, 0, 0], chest: [-0.04, 0, 0], upper_armR: [-2.75, 0, -0.10], forearmR: [-0.15, 0, 0], upper_armL: [-2.55, 0, 0.10], forearmL: [-0.35, 0, 0], head: [-0.35, 0, 0] });
  const CARRY = J({ spine: [-0.14, 0, 0], chest: [-0.05, 0, 0], upper_armR: [-0.72, 0, 0.22], forearmR: [-0.95, 0, 0], upper_armL: [-0.72, 0, -0.22], forearmL: [-0.95, 0, 0], head: [0.04, 0, 0] });
  const line = (k) => J({ spine: [0.16 - 0.40 * k, 0, 0], chest: [0.05 - 0.10 * k, 0, 0], upper_armR: [-1.55 + 0.75 * k, 0, 0.08], forearmR: [-0.10 - 1.15 * k, 0, 0], upper_armL: [-1.40 + 0.75 * k, 0, -0.08], forearmL: [-0.10 - 1.15 * k, 0, 0], head: [-0.10 + 0.12 * k, 0, 0] });

  function make(X) {
    const { L, C, S, W, M, p, P, lifts, swings, rafts, aws, loose, floats, ROPES, cord, chat, tip, snd, buzz, got, view, camS, hangOn } = X;
    const pic = (n, x, s, ro) => W.pic(n, x, s, ro);
    // ---- the new pieces
    const cartP = { x0: -2.7, x1: -1.2, y: 3.55, wall: true, safe: true, snd: "wood" }, doorP = { x0: 80.72, x1: 81.28, y: 5.4, wall: true, safe: true }; P.push(cartP, doorP);
    const art = { cart: pic("cart", 0, 0, 14.4), w1: pic("wheel", 0, 0, 14.5), w2: pic("wheel", 0, 0, 14.5), door: pic("door", 0, 0, 14.4), stone: pic("stone", 0, 0, 14.6) }; const GX = 81.0, GY = 2.4;
    pic("gateback", GX, GY * C, 13.6); pic("gatefront", GX, GY * C, 21.2); for (const [x, y] of [[3.08, 3.3], [19.85, 6]]) pic("stack", x, y * C, 13.8);
    const STK = [[124.55, 1.3], [133.1, 1.8]]; for (const [x, y] of [...STK, [79.8, 2.4]]) pic("stake", x, y * C + 0.55 * S, 13.5);
    const cords = []; let used = 0; for (let i = 0; i < 7; i++) { const g = W.rope(i < 2 ? 13.55 : 20.4); cords.push(g); } const rope = (x0, s0, x1, s1) => { const g = cords[used++]; if (g) { g.visible = true; cord(g, x0, s0, x1, s1); } };

    // ---- the route: every place a man can stand, in order
    const N = []; { const G = [...L.ground, ...L.blocks], xs = [...new Set(G.flatMap((q) => [q.x0, q.x1]))].sort((a, b) => a - b); let last = null;
      for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1], m = (a + b) / 2, T = G.filter((q) => q.x0 <= m && q.x1 >= m).reduce((o, q) => (!o || q.y > o.y ? q : o), null); if (!T) { last = null; continue; } if (last && last.y === T.y && last.x1 === a) { last.x1 = b; continue; } last = { x0: a, x1: b, y: T.y, k: a, st: true, z: T.kind === "post" ? 0 : /crate|stack/.test(T.kind) ? -0.2 : -0.85 }; N.push(last); } }
    for (let i = N.length; i--;) if (N[i].x1 - N[i].x0 < 0.5) N.splice(i, 1);
    { const i = N.findIndex((n) => n.x0 < GX && n.x1 > GX), n = N[i]; N.splice(i, 1, { ...n, x1: GX - 0.3 }, { ...n, x0: GX + 0.3, k: GX + 0.3 }); }
    const mv = (q, k, kind, z) => N.push({ q, k, kind, z, get x0() { return q.x0; }, get x1() { return q.x1; }, get y() { return q.y; } });
    mv(cartP, 1.8, "cart", -0.2); loose.forEach((q) => mv(q, q.x0 + 0.75, "loose", -0.4)); floats.forEach((q) => mv(q, q.x0 + 0.95, "float", -0.4)); rafts.forEach((q) => mv(q, q.raft.x0, "raft", -0.6)); lifts.forEach((q) => mv(q, q.lift.x, "lift", -0.7)); swings.forEach((q) => mv(q, q.swing.x, "swing", -0.6)); aws.forEach((q) => mv(q, (q.x0 + q.x1) / 2, "aw", -0.5));
    N.sort((a, b) => a.k - b.k); N[0].x0 = -5.6; Object.defineProperty(N[0], "x1", { get: () => cartP.x0 - 0.1 });
    const at = (x) => N.findIndex((n) => n.st && x >= n.x0 && x <= n.x1), of = (q) => N.findIndex((n) => n.q === q), I = { cart: 0, crate: at(18.6), quay: at(47), l0: of(lifts[0]), ga: at(80), rock: at(123.5), raft: of(rafts[2]), q2: at(139), a: of(lifts[1]), b: of(lifts[2]), top: at(150) };
    const tied = (n) => n.kind === "swing" && ROPES.find((r) => r.q === n.q && got("rope"));

    // ---- Andrew
    const A = { n: 0, x: -5, y: 2.4, z: -0.85, vx: 0, turn: 1.2, turnV: 0, hop: null, rope: null, climb: null, seen: {}, said: new Set(), h: 0, idle: 0, sp: 0, step: 0, act: null, sink: 0, look: 0, hold: 0, landed: 0, px: 0 };
    const H = { cart: { on: false, done: false, v: 0, spin: 0, s: 0 }, boost: { on: false, ready: false, w: 0 }, hoist: { on: false, w: 0, slip: 0 }, gate: { on: false, k: 0, tied: false, w: 0, pass: false }, raft: { cx: rafts[2].raft.x0, v: 0, b: 0, pull: 0, hit: 0, idle: 0, did: -1 }, sc: { on: false, s: 0, v: 0, carry: false, x: 138.7, y: 1.8, fly: null, w: 0, pick: 0 } };
    let goal = 0, holding = false, press = false; const simon = { act: null, sink: 0, face: 0, lock: false };
    const say1 = (id, text, secs) => { if (!A.said.has(id)) { A.said.add(id); chat(text, secs); } };
    function place(x, y) { let b = 0, d = 1e9; N.forEach((n, i) => { if (!n.st) return; const e = abs(n.y - y) * 3 + max(0, n.x0 - x, x - n.x1); if (e < d) { d = e; b = i; } }); const n = N[b], l = x - 1.3, r = x + 1.3; Object.assign(A, { n: b, x: l > n.x0 + 0.2 ? l : min(n.x1 - 0.25, r), y: n.y, z: n.z, vx: 0, hop: null, climb: null, idle: 0 }); if (A.rope) { A.rope.on = false; A.rope = null; } goal = b; fresh(); }
    // puzzles that are only half done start again; a cart in its place and a gate tied open stay so
    function fresh() { const { boost: b, hoist: h, gate: g, raft: r, sc } = H; b.on = b.ready = false; b.w = 0; h.on = false; h.w = 0; if (!g.tied) { g.on = g.pass = false; g.w = 0; } H.cart.on = false; if (p.x < 128) r.cx = rafts[2].raft.x0; r.v = 0; if (p.x < 146) Object.assign(sc, { on: false, carry: false, x: 138.7, y: 1.8, fly: null, w: 0, pick: 0 }); }
    function reset() { Object.assign(cartP, { x0: -2.7, x1: -1.2 }); Object.assign(H.cart, { on: false, done: false, v: 0, spin: 0 }); Object.assign(H.gate, { k: 0, tied: false }); H.sc.s = H.sc.v = 0; A.said.clear(); place(-3.9, 2.4); A.x = -5.2; A.turn = 1.2; H.gate.w = 0; movers(0); }

    // ---- where Simon is on the route
    function where() { if (p.mode !== "ground" || p.rope) return goal; if (p.ground && !p.ground.safe && !p.ground.wall) { const i = N.findIndex((n) => n.q === p.ground); if (i >= 0) return i; } if (p.ground === cartP) return of(cartP); let b = goal, d = 0.5; N.forEach((n, i) => { if (n.q || abs(n.y - p.y) > 0.08) return; const e = max(0, n.x0 - p.x, p.x - n.x1); if (e < d) { d = e; b = i; } }); return b; }

    // ---- moving pieces that belong to the puzzles: called with the other movers
    function movers(dt) {
      { const c = H.cart; cartP.x0 = min(1.05, cartP.x0 + c.v * dt); cartP.x1 = cartP.x0 + 1.5; const cx = cartP.x0 + 0.75; c.spin += c.v * dt / 0.33; art.cart.position.set(cx, 2.4 * C, 0); for (const [g, d] of [[art.w1, -0.42], [art.w2, 0.42]]) { g.position.set(cx + d, (2.4 + 0.33) * C - 0.62 * S, 0); g.rotation.z = -c.spin; } }
      { const g = H.gate, up = g.up || 0; g.k = max(0, min(1, g.k + (g.tied ? 1 / 1.2 : up) * dt)); if (g.was > 0.02 && g.k <= 0) { snd("thud", GX, 0.8); buzz("land"); } g.was = g.k; doorP.wall = g.k < 0.82; art.door.position.set(GX, (GY + 2.25 * g.k) * C, 0); }
      { const r = H.raft, q = rafts[2]; r.v *= exp(-1.5 * dt); const x = r.cx + r.v * dt, cx = max(q.raft.x0, min(q.raft.x1, x)); if (x !== cx) { if (abs(r.v) > 0.3) { snd("knock", cx, 0.5); buzz("tap"); } r.v = 0; } r.cx = cx; }
      { const s = H.sc, on = (q) => p.ground === q, wa = (on(lifts[1]) ? 1 : 0) + (A.n === I.a && !A.hop ? (s.carry ? 3 : 1) : 0), wb = (on(lifts[2]) ? 1 : 0) + (A.n === I.b && !A.hop ? 1 : 0), d = wa - wb; let to = abs(d) >= 2 ? (d > 0 ? 1 : -0.3) : d * 0.25; if (s.lift) to = 1; const v = max(-0.36, min(0.36, (to - s.s) * 2.2)); s.v += (v - s.v) * (1 - exp(-5 * dt)); s.s += s.v * dt; s.ya = 3.3 - 1.8 * s.s; s.yb = 3.3 + 4.8 * s.s; if (abs(s.v) > 0.05 && (s.tk = (s.tk || 0) + abs(s.v) * dt) > 0.07) { s.tk = 0; snd("ratchet", 144, 0.5); } }
    }

    // ---- walking and hopping
    function walk(to, dt, top = RUN) { const n = N[A.n], t = max(n.x0 + 0.2, min(n.x1 - 0.2, to)), d = t - A.x, v = abs(d) < 0.05 ? 0 : sign(d) * min(top, abs(d) * 5 + 0.35); A.vx += max(-34 * dt, min(28 * dt, v - A.vx)); if (!v && abs(A.vx) < 0.6) A.vx = 0; const nx = A.x + A.vx * dt; A.x = d > 0 ? min(nx, max(A.x, t)) : max(nx, min(A.x, t)); return abs(t - A.x) < 0.09; }
    function hop(T, dir, o = {}) { const w = T.x1 - T.x0, off = o.off != null ? o.off : dir > 0 ? min(0.5, w / 2) : w - min(0.5, w / 2), dx = abs(T.x0 + off - A.x); let top = max(A.y, T.y) + (o.up || 0.42), tr, tf; for (;;) { tr = sqrt(2 * (top - A.y) / GR); tf = sqrt(2 * (top - T.y) / GR); if (dx / (tr + tf) < 6.2 || top > max(A.y, T.y) + 2.4) break; top += 0.08; } A.hop = { T, i: N.indexOf(T), off, x0: A.x, y0: A.y, z0: A.z, ty: T.y, top, tr, d: tr + tf, t: 0, late: T.y > A.y + 0.6 ? 0.3 : 0 }; A.dir = dir; A.dust = false; }
    function fly(dt) { const h = A.hop, y0 = A.y; h.t += dt; const u = min(1, h.t / h.d), v = max(0, (u - h.late) / (1 - h.late)); A.x = mix(h.x0, h.T.x0 + h.off, v); A.y = h.top - GR / 2 * (h.t - h.tr) ** 2 + (h.T.y - h.ty) * u; A.z = mix(h.z0, h.T.z, u); A.vy = dt ? (A.y - y0) / dt : 0; A.vx = (h.T.x0 + h.off - h.x0) / h.d;
      if (u >= 1 && h.rope) { A.hop = null; A.n = h.i; if (h.rope.on || p.rope === h.rope) { A.n -= A.dir; const b = N[A.n]; A.x = A.dir > 0 ? b.x1 - 0.3 : b.x0 + 0.3; A.y = b.y; return; } A.rope = h.rope; h.rope.on = true; h.rope.th = Math.asin(max(-0.7, min(0.7, (A.x - h.rope.x) / h.rope.L))); h.rope.om = A.dir * 1.1; h.rope.hand = null; snd("creak", A.x, 0.9); return; }
      if (u >= 1) { A.hop = null; A.n = h.i; A.y = h.T.y; A.landed = 0.35; A.pause = 0.05; const q = h.T.q; A.px = h.T.x0; if (q && q.spring) { q.v = -7; snd("boing", A.x, 0.5); hop(N[A.n + A.dir], A.dir, { up: A.dir > 0 ? 0.7 : 0.3 }); return; } if (q && q.float) { q.y -= 0.12; snd("lap", A.x, 0.7); } else snd("step", A.x, 0.8, X.kind(q || { y: A.y, x: A.x })); if (h.T.kind === "cart" || !h.T.st) A.vx *= 0.4; } }
    const wideR = () => view.w / 2 + 6;
    const DEAD = (T) => T.q && T.q.st >= 2 && !tied(T);   // a loose board waits for Andrew too: it does not drop while he is on it or on his way to it
    // may he go from here to the next place now?
    function onward(dt, dir) {
      const n = N[A.n], T = N[A.n + dir]; if (!T) return walk(A.x, dt); const w = T.x1 - T.x0, r = tied(T), shaky = (q) => q.kind === "loose" || q.kind === "float";
      if (T.st && n.st && abs(T.y - n.y) < 0.05 && abs(dir > 0 ? T.x0 - n.x1 : n.x0 - T.x1) < 0.6) { const e = dir > 0 ? T.x0 + 0.25 : T.x1 - 0.25; A.vx += (dir * RUN - A.vx) * (1 - exp(-9 * dt)); A.x += A.vx * dt; if (dir * (A.x - e) > 0) A.n += dir; return; }
      const edge = dir > 0 ? min(n.x1 - 0.22, max(n.x0 + 0.2, T.x0 - 0.62)) : max(n.x0 + 0.22, min(n.x1 - 0.2, T.x1 + 0.62)); let ok = true;
      if (DEAD(T)) { ok = false; if (T.q.st === 2 && T.q.y < -0.5) T.q.t += dt * 3; else if (T.q.st === 3) T.q.t += dt; } if (goal === A.n + dir && w < 1.95 && !X.air() && !A.force) ok = false;
      const stop = ok ? edge : edge - dir * 0.7, here = walk(stop, dt, RUN * A.hurry); if (!ok || dir * (A.x - edge) < -0.16 || (A.pause -= dt) > 0) return;
      if (r) { if (r.on || r.cool > 0 || p.rope === r) return; const tx = r.x + r.L * sin(r.th), ty = r.y - r.L * cos(r.th); if (abs(tx - A.x) > 4.3 * A.reach) return; const F = { kind: "rope", r, z: -0.1, get x0() { return r.x + r.L * sin(r.th); }, get x1() { return this.x0; }, get y() { return r.y - r.L * cos(r.th); } }; hop(F, dir, { off: 0, up: 0.5 }); A.hop.i = A.n + dir; A.hop.rope = r; return; }
      const gap = dir > 0 ? T.x0 - A.x : A.x - T.x1; if (gap > (T.st || shaky(T) ? 4.4 : T.kind === "swing" ? 4.1 : 3.3) * A.reach) return; hop(T, dir);
    }
    function swing(dt) { const r = A.rope, dir = A.dir, i = A.n + dir, T = N[i]; A.x = r.x + r.L * sin(r.th); A.y = r.y - r.L * cos(r.th); r.push = sign(r.om || dir); const gap = dir > 0 ? T.x0 - A.x : A.x - T.x1; if (dir * r.om > 0.1 && dir * r.th > 0.14 && gap < 3.4 * A.reach && gap > -0.4 && !DEAD(T)) { A.vx = r.L * r.om; r.on = false; r.cool = 0.5; r.push = 0; r.hand = null; A.rope = null; hop(T, dir); } }

    // ---- the six places. Each returns true while it has Andrew in hand
    const near = (x, d) => abs(p.x - x) < d, on = () => p.mode === "ground";
    function helpCart(dt) { const c = H.cart; if (c.done || A.n !== 0 || !A.free) { c.v = 0; return false; } if (goal === 0 && p.x > -5 && X.playing()) say1("cart", "That cart is too heavy for one man. Let's push it to the wall!", 4.5); if (!c.on) return false;
      const at_ = walk(cartP.x0 - 0.62, dt), push = on() && p.y < 2.5 && p.ax > 0.2 && p.x > cartP.x0 - HALF - 0.14 && p.x < cartP.x0; c.v += ((at_ && push ? 1.75 : 0) - c.v) * (1 - exp(-6 * dt)); if (c.v < 0.02) c.v = 0; if (push && at_) { p.x = cartP.x0 + c.v * dt - HALF; simon.act = PUSH; simon.sink = 0.05; simon.sp = c.v; A.sp = c.v; } A.act = at_ ? PUSH : null; A.sink = 0.05; A.look = 1.25; c.s += c.v * dt; if (c.s > 0.42) { c.s = 0; snd("creak", cartP.x0, 0.6); buzz("drag"); }
      if (cartP.x0 >= 1.05) { c.done = true; c.on = false; c.v = 0; snd("thud", 2.5, 1); buzz("land"); chat("Good! Now up and over.", 2.6); } return true; }
    function helpBoost(dt) { const b = H.boost; if (goal > I.crate && A.n < I.crate) b.on = false; if (goal <= I.crate) b.w = 0; if (!A.free) { b.ready = false; return false; }
      if (goal >= I.crate - 1 && goal <= I.crate && on() && p.x > 16.2) say1("boost", "Too high to jump. I'll lift you up!", 3.6);
      if (b.on && goal <= I.crate) { if (p.x < 14.9) { b.on = b.ready = false; return false; } if (A.n < I.crate) { if (A.free) { A.force = true; onward(dt, 1); A.force = false; } return true; } b.ready = walk(18.92, dt); A.look = 1.2; if (b.ready) { say1("hands", "Now jump from my hands!", 3); A.act = b.fling > 0 ? FLING : CUP; A.sink = b.fling > 0 ? 0 : 0.24; } b.fling = (b.fling || 0) - dt; return true; }
      b.ready = false; if (A.n !== I.crate || goal <= I.crate) return false; walk(18.8, dt); A.look = 1.2; if (b.fling > 0) { b.fling -= dt; A.act = FLING; return true; } b.w += X.haste() * dt * (goal > I.crate + 1 ? 2 : 1); b.on = false; if (goal === I.crate + 1) say1("hand", "Now give me a hand up, brother!", 3.4); if (b.w > 8 || goal > I.crate + 2) climb(false); return true; }
    function climb(w) { A.climb = { t: 0, w, d: w ? 1.25 : 1.9, x: A.x }; snd("cloth", A.x, 1); }
    function climbing(dt) { const c = A.climb, n = N[I.crate], T = N[I.crate + 1]; c.t += dt / c.d; const u = min(1, c.t), y0 = A.y; A.x = mix(mix(c.x, 18.93, sat(u * 5)), T.x0 + 0.42, ease(sat((u - 0.72) / 0.28))); A.y = u < 0.28 ? mix(n.y, n.y + 1.25, ease(u / 0.28)) : u < 0.78 ? mix(n.y + 1.25, T.y - 0.35, ease((u - 0.28) / 0.5)) : mix(T.y - 0.35, T.y, ease((u - 0.78) / 0.22)); A.vy = (A.y - y0) / max(dt, 0.001) * 0.3; A.act = u < 0.76 ? UPARM : null; A.look = 1.25; if (c.w) { simon.act = REACH; simon.sink = 0.34 * (1 - sat((u - 0.7) / 0.3)); simon.face = -1; simon.lock = true; p.x += (20.12 - p.x) * (1 - exp(-8 * dt)); if (u > 0.28 && !c.g) { c.g = 1; snd("clasp", A.x, 1); buzz("grab"); } } if (u >= 1) { A.climb = null; A.n = I.crate + 1; A.y = T.y; A.landed = 0.2; A.pause = 0.3; if (c.w) chat("Two are better than one!", 2.4); } }
    function helpHoist(dt) { const h = H.hoist, l = lifts[0]; l.rider = A.n === I.l0 && !A.hop; l.drive = 0; h.slack = false; if (!A.free) return false;
      if (l.rider) { A.look = 1.1; if (goal < I.l0) { l.drive = -1 / 2.6; return l.k > 0.03; } if (l.k >= 1) return false; h.w += X.haste() * dt; const pull = holding && offerId() === "haul0"; if (pull) { l.drive = 1 / 2.3; h.w = min(h.w, 6); simonHaul(dt); } else if (h.w > 8 || p.x > 61) { l.drive = 1 / 3.6; A.act = haul(A.h += dt * 5); } else { l.drive = l.k > 0 ? -0.05 : 0; say1("up0", "Now you pull me up!", 3.4); } h.pull = pull; if (l.drive > 0 && (h.t = (h.t || 0) + dt) > 0.3) { h.t = 0; snd("ratchet", 51.6, 0.8); if (pull) buzz("tick"); } return true; }
      if (A.n !== I.quay) return false; if (goal === I.quay && p.x < 44) { h.on = false; return false; }
      if (goal === I.quay || goal === I.l0) { if (near(49.5, 3)) say1("hoist", "Step onto the hoist. I'll pull you up!", 3.6); if (p.ground === l) { h.s = (h.s || 0) + dt; if (h.s > 5) h.on = true; } else h.s = 0; if (!h.on) return goal === I.l0 ? (walk(48.7, dt), true) : false; const here = walk(48.7, dt); A.look = 1.05; if (here && p.ground === l && l.k < 1) l.call = true; if (here && !l.busy) A.act = CUPLINE; if (l.busy) { A.act = haul(A.h += dt * 5.4); A.sink = 0.08; if ((h.t = (h.t || 0) + dt) > 0.33) { h.t = 0; snd("ratchet", 51.6, 0.7); buzz("tick"); } } return true; }
      if (goal > I.l0) { h.on = false; if (l.k > 0.02) { walk(48.7, dt); A.look = 1.05; A.act = haul(A.h += dt * 3.6, 0.55); A.sink = 0.05; h.slack = true; h.w = 0; return true; } h.w = 0; if (walk(50.15, dt)) hop(N[I.l0], 1, { off: 1.05 }); return true; } return false; }
    const CUPLINE = haul(0.6, 0.5);
    function simonHaul(dt) { simon.h = (simon.h || 0) + dt * 5.4; simon.act = haul(simon.h); simon.sink = 0.08; simon.lock = true; simon.face = -1; simon.hauling = true; }
    function helpGate(dt) { const g = H.gate; g.up = 0; if (g.tied) return false; const past = p.x > GX + 0.6 && goal > I.ga; if (A.n !== I.ga) { if (A.n > I.ga) g.tied = true; else if (g.k > 0) g.up = abs(p.x - GX) < 0.64 ? 0 : -1 / 1.6; return false; } if (!A.free) return false;
      if (!past) { g.w = 0; if (goal === I.ga && p.x > 78) say1("gate", "I can hold it up from here. You go through!", 3.6); if (p.x < 77) g.on = false; if (!g.on) { if (g.k > 0) g.up = -1 / 1.6; return false; } const here = walk(80.05, dt); A.look = 1.1; if (here) { g.up = 1 / 1.3; A.act = haul(g.k < 1 ? (A.h += dt * 5.4) : A.h); A.sink = 0.07; g.rope = "A"; if (g.k < 1 && (g.t = (g.t || 0) + dt) > 0.3) { g.t = 0; snd("ratchet", GX, 0.7); buzz("tick"); } } return true; }
      if (g.pass) { g.up = 1; if (holding) simonHaul(dt); A.vx += (4.2 - A.vx) * (1 - exp(-8 * dt)); A.x += A.vx * dt; if (A.x > GX + 0.45) { A.n = I.ga + 1; A.y = N[A.n].y; g.tied = true; g.pass = false; snd("knock", GX, 0.8); chat("I've tied it open. On we go!", 2.4); } return true; }
      g.on = false; walk(80.2, dt); A.look = 1.1; g.w += X.haste() * dt; const pull = holding && offerId() === "gate2", own = g.w > 9 || p.x > 87.5; if (pull) { g.up = 1 / 1.3; g.w = min(g.w, 7); simonHaul(dt); g.rope = "S"; } else if (own) { g.up = 1 / 2.4; A.act = haul(A.h += dt * 5); g.rope = "A"; } else { g.up = abs(p.x - GX) < 0.64 && g.k > 0 ? 0 : -1 / 1.6; if (g.k < 0.4) say1("gate2", "Now hold it for me!", 3.4); } if (g.up > 0 && g.k < 1 && (g.t = (g.t || 0) + dt) > 0.3) { g.t = 0; snd("ratchet", GX, 0.7); if (pull) buzz("tick"); } if (g.k > 0.93 && g.up > 0) g.pass = true; return true; }
    // the raft on the line: two men, pulling together. A pull on the beat brings it a good way over
    const BEAT = 1.25; function helpRaft(dt) { const r = H.raft, q = rafts[2], S_ = p.ground === q, B_ = A.n === I.raft && !A.hop, l = q.raft.x0, e = q.raft.x1; r.two = S_ && B_; r.hit = max(0, r.hit - dt); r.pull = max(0, r.pull - dt * 1.7);
      if (r.two) { r.b += dt; const u = (r.b % BEAT) / BEAT, k = Math.floor(r.b / BEAT), way = p.x < q.x0 + 0.4 && r.cx >= e ? -1 : 1, more = way > 0 ? r.cx < e - 0.02 : r.cx > l + 0.02; if (r.b < BEAT * 1.2) say1("raft", "It takes two on this line. Pull with me, on the beat!", 4); if (k !== r.k) { r.k = k; if (more) { snd("drum", A.x, 0.9); buzz("beat"); if (k > 1 && k % 2) chat("Heave!", 0.7); } } r.u = u;
        if (press && more && r.did < r.b - 0.5) { const off = min(u, 1 - u) * BEAT; r.did = r.b; r.pull = 1; const good = off < 0.24; r.v += way * (good ? 1.75 : 0.65); snd("heave", r.cx, good ? 1 : 0.5); X.splash(r.cx, good ? 8 : 3); if (good) { r.hit = 0.4; snd("good", r.cx, 0.8); buzz("grab"); } else buzz("tick"); } r.more = more; if (more) { const v = max(r.pull, 0); A.act = line(v); A.sink = 0.10; simon.act = line(v); simon.sink = 0.10; A.look = way * 1.25; A.vx = 0; return true; } return false; }
      r.b = 0; r.k = -1; r.did = -1; if (B_ && A.free && goal !== I.raft) { const d = goal > I.raft ? 1 : -1; if (d > 0 ? r.cx < e - 0.05 : r.cx > l + 0.05) { r.v += (d * 1.5 - r.v) * (1 - exp(-2 * dt)); A.act = line(0.5 + 0.5 * sin(A.h += dt * 5)); A.sink = 0.1; A.look = d * 1.25; return true; } }
      if (S_ && A.n > I.raft) r.v += (1.4 - r.v) * (1 - exp(-2 * dt)); else if (!S_ && !B_ && !(A.hop && A.hop.T.q === q)) { r.idle += dt; const to = A.n > I.raft ? e : l; if (r.idle > 1 && abs(r.cx - to) > 0.05) r.v += (sign(to - r.cx) * min(1.5, abs(to - r.cx) * 2) - r.v) * (1 - exp(-3 * dt)); } else { r.idle = 0; if (S_ && A.n < I.raft && abs(r.cx - l) < 0.1 && p.x - A.x > 9) tip("two", "It takes two to move this raft. Wait for Andrew."); } return false; }
    // the two pallets hang from one rope, like a pair of scales. Simon can only go up if the other side is heavier than he is
    function helpScales(dt) { const s = H.sc; s.lift = false; if (s.fly) { const f = s.fly; f.t += dt; s.x = f.x + 2.4 * f.t * -0.55; s.y = f.y + 3.2 * f.t - 13 * f.t * f.t; if (s.y < -0.4) { s.fly = null; s.x = -99; X.splash(f.x - 1.2, 16); snd("splash", f.x, 1); buzz("land"); } }
      if (goal <= I.q2 && s.x < -50 && A.n <= I.q2) { s.x = 138.7; s.y = 1.8; s.on = false; } if (![I.q2, I.a, I.b].includes(A.n)) { if (goal < I.q2 - 2) s.on = false; return false; }
      if (!A.free) return false; const sOnB = p.ground === lifts[2]; if (A.n === I.q2) { if (goal < I.q2) { if (s.carry) { s.carry = false; s.x = 138.7; s.y = 1.8; } s.on = false; return false; } if (goal >= I.top) { if (s.carry) drop(); if (walk(139.7, dt)) hop(N[I.a], 1, { off: 1 }); return true; }
        if (p.x > 138) say1("sc", "These two hang from one rope. When one goes down, the other goes up.", 4.6); if (goal === I.b && !s.on) say1("sc1", "You need more weight on this side!", 3); if (!s.on) return goal > I.q2 ? (walk(139.0, dt), true) : false;
        if (!s.carry) { if (walk(s.x, dt)) { s.pick += dt; A.act = REACH; A.sink = 0.30; A.look = 0.9; if (s.pick > 0.45) { s.carry = true; s.pick = 0; snd("knock", s.x, 0.7); } } return true; }
        A.act = CARRY; if (walk(139.6, dt, 2.2) && !A.hop) { A.look = 1.1; if (sOnB) { hop(N[I.a], 1, { off: 0.95 }); } else say1("far", "You take the far one. Then I'll step on with this.", 4); } return true; }
      if (A.n === I.a) { A.look = 1.1; if (s.carry) A.act = CARRY; if (goal >= I.top) { if (s.carry) { drop(); A.pause = 0.7; } if ((A.pause -= dt) > 0) return true; if (s.s < 0.42) { if (walk(143.0, dt)) hop(N[I.b], 1, { off: 1.05 }); } return true; } if (!sOnB && goal !== I.b) { s.off = (s.off || 0) + dt; if (s.off > 1 && s.s < 0.5 || s.off > 2.5) { s.off = 0; hop(N[I.q2], -1); } } else s.off = 0; return true; }
      A.look = 1.1; if (goal < I.b) return false; if (s.s > 0.94) return false; if (goal === I.b) return true; s.w += X.haste() * dt; const pull = holding && offerId() === "haul2"; if (pull) { s.lift = true; s.w = min(s.w, 6); simonHaul(dt); if ((s.t = (s.t || 0) + dt) > 0.3) { s.t = 0; buzz("tick"); } } else if (s.w > 8 || p.x > 156) { s.lift = true; A.act = haul(A.h += dt * 5); } else say1("up2", "Pull me up, and we're over!", 3.4); return true; }
    function drop() { const s = H.sc; s.carry = false; s.fly = { t: 0, x: A.x - 0.3, y: A.y + 0.9 }; s.w = 0; A.act = FLING; snd("cloth", A.x, 1); }

    // ---- what the button would do here
    let offId = null; const offerId = () => offId;
    function offer() { const o = find(); offId = o && o.id; return o; }
    function find() { if (!on() || p.rope || !X.playing()) return null; const nearA = (d) => abs(A.x - p.x) < d && !A.hop, B = H;
      if (!B.cart.done && !B.cart.on && goal === 0 && A.n === 0 && p.x > cartP.x0 - 2.6) return { id: "cart", label: "Push together", go() { B.cart.on = true; chat("Right behind you!", 1.8); } };
      if (!B.boost.on && goal <= I.crate && goal >= I.crate - 1 && p.x > 15.6 && nearA(8)) return { id: "boost", label: "Lift me up", go() { B.boost.on = true; } };
      if (goal === I.crate + 1 && A.n === I.crate && !A.hop && !A.climb && p.x < 20.6) return { id: "hand", label: "Give him a hand", go() { chat(); climb(true); } };
      if (!B.hoist.on && A.n === I.quay && lifts[0].k < 0.02 && (goal === I.quay || goal === I.l0) && p.x > 48.2) return { id: "hoist", label: "Pull me up", go() { B.hoist.on = true; chat(p.ground === lifts[0] ? "Hold on, brother!" : "Ready! Step on.", 2.2); } };
      if (goal === I.l0 + 1 && A.n === I.l0 && !A.hop && lifts[0].k < 1 && p.x < 56.2) return { id: "haul0", hold: true, label: "Hold to pull him up" };
      if (!B.gate.tied) { if (!B.gate.on && goal === I.ga && A.n === I.ga && p.x > 77.6) return { id: "gate", label: "Raise the gate", go() { B.gate.on = true; } }; if (goal > I.ga && A.n === I.ga && p.x < 84.9 && p.x > GX + 0.5 && !B.gate.pass) return { id: "gate2", hold: true, label: "Hold it up for him" }; }
      if (B.raft.two && B.raft.more) return { id: "raft", tap: true, label: "Pull!", beat: true };
      if (!B.sc.on && A.n === I.q2 && goal >= I.q2 && goal <= I.b && B.sc.x > 0 && (goal !== I.q2 || p.x > 138)) return { id: "stone", label: "Bring the stone", go() { B.sc.on = true; chat("I'll carry it.", 1.8); } };
      if (goal === I.top && A.n === I.b && !A.hop && B.sc.s < 0.94 && p.x < 150.4) return { id: "haul2", hold: true, label: "Hold to pull him up" };
      return null; }
    // Simon springs from Andrew's hands
    function spring() { const b = H.boost; if (!b.ready || goal !== I.crate || abs(p.x - A.x) > 1.1) return 0; b.fling = 0.5; snd("cloth", p.x, 1); buzz("big"); return 17.4; }

    // ---- each frame, after Simon has moved
    function update(dt, actHeld, actPress) {
      const g = X.andrew.group, wide = view.w / 2 + 1.2, seen = abs(A.x - camS.x) < wide, x0 = A.x; used = 0; for (const c of cords) c.visible = false; for (const l of M.haul) l.visible = false; H.gate.rope = null;
      const end = N.length - 1, sail = state.boat && A.n === end && !A.hop && !A.climb && !A.rope; goal = state.boat ? end : where(); offer(); holding = !!(actHeld && offId && find() && find().hold); press = !!(actPress && offId === "raft"); Object.assign(simon, { act: null, sink: 0, face: 0, lock: false, hauling: false, sp: null }); A.act = null; A.sink = 0; A.look = 0; A.sp = null;
      const n = N[A.n]; if (!A.hop && !A.rope && !A.climb) { if (!n.st && n.kind !== "cart") { A.x += n.x0 - A.px; A.px = n.x0; } A.y = n.y; if (n.q && n.q.float) n.q.y -= 0.6 * dt; } else if (n && !n.st) A.px = n.x0;
      A.hurry = seen ? (abs(goal - A.n) > 2 || abs(p.x - A.x) > 5 ? 1.32 : 1) : 2; A.reach = seen ? 1 : 1.5; const step = seen ? dt * (p.x - A.x > 4.5 ? 1.15 : 1) : dt * 1.7; let busy = false;
      if (sail) toBoat(dt); else if (A.climb) climbing(dt); else if (A.hop) { fly(step); }
      else if (A.rope) swing(dt);
      A.free = !A.hop && !A.climb && !A.rope; if (!sail) for (const f of [helpCart, helpBoost, helpHoist, helpGate, helpRaft, helpScales]) busy = f(dt) || busy;
      if (!busy && A.free && !A.hop && !A.climb && !sail) { const d = sign(goal - A.n); if (d) { const far = blocked(d); if (far != null) walk(far, dt); else onward(dt, d); } else { const side = p.x >= A.x ? 1 : -1, gap = abs(p.x - A.x); if (gap > 1.9) A.go = true; if (gap < 1.35) A.go = false; if (A.go) walk(p.x - side * 1.25, dt, RUN * A.hurry); else walk(A.x, dt); } }
      // out of sight and stuck, he takes the path round; he never appears where the player can see it
      A.idle = abs(A.x - x0) > 0.01 || A.hop || busy ? 0 : A.idle + dt; if (!seen && (goal - A.n > 1) && (A.idle > 6 || p.x - A.x > 34)) { const e = camS.x - wide - 0.3; let b = -1; N.forEach((q, i) => { if (q.st && q.x0 < e - 0.6 && i > A.n && i < goal) b = i; }); if (b > 0) { const q = N[b]; Object.assign(A, { n: b, x: min(q.x1 - 0.3, e), y: q.y, z: q.z, idle: 0, vx: 0 }); } }
      for (const q of loose) { const j = of(q); q.keep = (A.hop && A.hop.T.q === q) || (!A.hop && A.n === j) || (p.ground !== q && j > A.n && j < goal && j - A.n < 4); } pose(dt, g, seen);
      const o = offer(); return o;
    }
    const blocked = (d) => (d < 0 ? null : A.n === 0 && !H.cart.done ? A.x : A.n === I.crate || A.n === I.quay ? A.x : A.n === I.ga && !H.gate.tied ? A.x : null);
    // when everything is aboard, he follows Simon into the boat
    const state = { boat: false, k: 0 }; function board() { state.boat = true; state.k = -0.75; state.x = null; }
    function toBoat(dt) { const bx = L.boat[0] + 0.95, by = L.boat[1] + 0.3 + (W.bob || 0); if (A.x < L.ground[L.ground.length - 1].x1 - 1.1 && state.x == null) { const n = N[N.length - 1]; A.y = n.y; A.vx += (RUN - A.vx) * (1 - exp(-8 * dt)); A.x += A.vx * dt; return; } state.k += dt / 0.8; if (state.k < 0) { A.vx *= exp(-9 * dt); return; } if (state.x == null) { state.x = A.x; state.y = A.y; } const u = min(1, state.k); A.x = mix(state.x, bx, u); A.y = mix(state.y, by, u) + 4 * 1.7 * u * (1 - u); A.z = mix(A.z, -0.05, u); A.vx = 0; A.vy = u < 0.5 ? 1 : -1; if (u >= 1 && !state.in) { state.in = true; A.landed = 0.5; snd("wood", bx, 1); X.splash(bx, 6); } }
    function pose(dt, g, seen) {
      const air = !!A.hop || (state.boat && state.x != null && state.k < 1), roped = !!A.rope; A.zz = A.zz == null ? A.z : A.zz + (A.z - A.zz) * (1 - exp(-10 * dt)); if (!A.hop && !A.climb && !roped && !state.boat) A.z = N[A.n].z; if (A.climb) A.z = -0.2;
      const sp = A.sp != null ? A.sp : air || roped || A.climb ? abs(A.vx) : min(RUN * 1.2, abs(A.vx)), look = state.in ? -0.85 : A.look && sp < 0.6 ? A.look : sp > 0.5 || roped || air ? sign(A.vx || 1) * 1.25 : (p.x > A.x ? 1 : -1) * 1.05; A.turnV += ((look - A.turn) * 220 - A.turnV * 28) * min(dt, 0.02); A.turn += A.turnV * min(dt, 0.02);
      const z = roped ? 0 : A.zz; g.visible = true; g.position.set(A.x, A.y, z); g.rotation.y = A.turn; A.tilt = (A.tilt || 0) + ((roped ? A.rope.th : 0) - (A.tilt || 0)) * (1 - exp(-14 * dt)); g.rotation.z = A.tilt; X.andrew.pose({ mode: air || A.climb ? "air" : roped ? "air" : "ground", speed: sp, acc: 0, vy: A.vy || 0, land: A.landed, act: roped ? hangOn : A.act, sink: A.sink }, dt); A.landed = 0;
      if (roped) { g.updateMatrixWorld(true); const a = X.hand(X.andrew, "R"), b = X.hand(X.andrew, "L"); A.rope.hand = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
      if (!air && !roped && !A.climb && sp > 0.7) { const f = Math.floor(X.andrew.S.ph * 2); if (f !== A.step) { A.step = f; if (seen) snd("step", A.x, 0.45, X.kind(N[A.n].q || { y: A.y, x: A.x })); } }
      const under = P.filter((q) => !(q.st >= 2) && A.x > q.x0 - 0.2 && A.x < q.x1 + 0.2 && q.y <= A.y + 0.15).reduce((a, b) => (!a || b.y > a.y ? b : a), null), d = under ? A.y - under.y : 9; W.blobA.visible = !!under && d < 3 && !state.boat; if (under) { W.blobA.position.set(A.x, under.y * C - z * S, 0); W.blobA.material.uniforms.op.value = 0.42 * max(0, 1 - d / 3); }
      // ropes in hand
      g.updateMatrixWorld(true); const hands = (m) => { const a = X.hand(m, "R"), b = X.hand(m, "L"); return a[1] > b[1] ? [a, b] : [b, a]; }; const to = (m, x, s, foot) => { const [hi, lo] = hands(m); rope(hi[0], hi[1], x, s); rope(lo[0] - 0.2 * sign(x - lo[0]), foot, lo[0], lo[1]); };
      const l = lifts[0], h = H.hoist; if (A.n === I.quay && (l.busy || h.slack)) to(X.andrew, 50.05, (l.lift.y1 + 3.2) * C + 1.7 * S, A.y * C - z * S); if (l.rider && l.drive > 0 && !h.pull) { const [hi] = hands(X.andrew); rope(hi[0], hi[1], 51.6, (l.lift.y1 + 3.2) * C + 1.7 * S); }
      const gt = H.gate; if (gt.rope === "A") to(X.andrew, GX, (GY + 5.5) * C, A.y * C - z * S); if (gt.k > 0.01 || gt.rope) rope(GX, (GY + 2.95 + 2.25 * gt.k) * C, GX, (GY + 5.5) * C);
      { const a = [STK[0][0], (STK[0][1] + 0.95) * C + 0.5 * S], b = [STK[1][0], (STK[1][1] + 0.95) * C + 0.5 * S], q = rafts[2], pts = [], hold = (m) => { const u = X.hand(m, "R"), v = X.hand(m, "L"); pts.push([(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]); };   // the line runs through their hands while they pull
        if (abs(camS.x - 129) < wideR()) { if (A.act && A.n === I.raft && !A.hop) hold(X.andrew); if (H.raft.two && simon.act) hold(X.simon()); pts.sort((m, n) => m[0] - n[0]); let l = a; for (const c of [...pts, b]) { rope(l[0], l[1], c[0], c[1]); l = c; } } }
      const s = H.sc; if (s.carry) { const a = X.hand(X.andrew, "R"), b = X.hand(X.andrew, "L"); art.stone.position.set((a[0] + b[0]) / 2 + 0.12 * sign(A.turn), (a[1] + b[1]) / 2 - 0.05, 0); art.stone.q.renderOrder = 20.6; } else { art.stone.position.set(s.x, s.y * C + 0.85 * S * (s.fly ? 0.5 : 1), 0); art.stone.q.renderOrder = 14.6; } art.stone.visible = s.x > -50;
    }
    // Simon's own rope while he hauls. Called once his pose is set
    function simonRope() { if (!simon.hauling) return; const a = X.hand(X.simon(), "R"), b = X.hand(X.simon(), "L"), [hi, lo] = a[1] > b[1] ? [a, b] : [b, a], id = offId === "haul2" || A.n === I.b ? [145.9, (8.1 + 3.2) * C + 1.7 * S] : A.n === I.l0 ? [51.6, (6.7 + 3.2) * C + 1.7 * S] : [GX, (GY + 5.5) * C]; rope(hi[0], hi[1], id[0], id[1]); rope(lo[0] + 0.2, p.y * C, lo[0], lo[1]); }
    return { A, H, N, I, movers, update, reset, place, fresh, offer, spring, board, simon, simonRope, state, doorP, cartP, get goal() { return goal; }, leaveBoat() { Object.assign(state, { boat: false, in: false, x: null, k: 0 }); } };
  }
  return { make };
})();
