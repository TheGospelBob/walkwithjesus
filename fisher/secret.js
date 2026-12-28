// A secret on the shore: under a reed mat on the second roof there is a hatch, and below it a lamplit room
// where the brothers sort a catch. Good fish have fins and scales; the catfish has no scales (Leviticus 11:9 to 10).
// The room, the hatch and the sorting are imagined. The verse on the card (Matthew 13:47 to 48) is the reward for finding them.
const Secret = (() => {
  const { C, S, PITCH } = Scene2D, { mat, quad, tex, GLOW, BLOB } = Scene2D.kit, T = THREE, { sin, cos, PI, abs, min, max, random, hypot, atan2, sign } = Math;
  const mix = (a, b, k) => a + (b - a) * k, sat = (x) => min(1, max(0, x)), ease = (x) => { x = sat(x); return x * x * (3 - 2 * x); };
  const HATCH = [157.9, 6.6], SIDE = 1.05, SLIP = 1.5;                 // where the mat lies, how far beside it he stands, how much lamp a mistake costs
  // three nets to sort, each a little fuller. Weed and broken pots come up with the fish from the second one on
  const NETS = [{ secs: 26, n: { tilapia: 3, sardine: 2, barbel: 3, catfish: 4 } }, { secs: 27, n: { tilapia: 3, sardine: 3, barbel: 3, catfish: 3, weed: 1, pot: 1 } }, { secs: 28, n: { tilapia: 4, sardine: 3, barbel: 3, catfish: 3, weed: 2, pot: 1 } }], MOST = 16;
  const KIND = { tilapia: 1, sardine: 1, barbel: 1, catfish: 0, weed: 0, pot: 0 }, FILE = { weed: "n_junkweed", pot: "n_junkpot" }, SIZE = { tilapia: [1.22, 0.65], sardine: [1.06, 0.57], barbel: [1.17, 0.62], catfish: [1.22, 0.65], weed: [1.25, 0.79], pot: [0.72, 0.66] }, BASKET = [-2.75, -1.75, 0.80], TUB = [3.55, -1.70, 0.84];
  // the room is one picture, with the table and the front of each vessel laid over the men and the fish: width, height, x, height on screen
  const LAYERS = { sr_table: [6.2943, 3.0359, -0.6244, 1.3618, 10], sr_basket: [1.8975, 0.988, -2.7509, -0.1857, 14], sr_tub: [1.8059, 1.0011, 3.55, -0.1595, 14] };
  // the way a fish comes: out of Andrew's basket, down the chute, along the table to Simon
  const WAY = [[-3.85, 3.36], [-3.42, 2.42], [-1.42, 1.10], [-0.98, 0.80], [0.55, 0.80]], LEGS = WAY.slice(1).map((b, i) => hypot(b[0] - WAY[i][0], b[1] - WAY[i][1])), END = LEGS.reduce((a, b) => a + b), GAP = 1.22;
  function along(d) { let i = 0; while (i < LEGS.length - 1 && d > LEGS[i]) d -= LEGS[i++]; const a = WAY[i], b = WAY[i + 1], k = sat(d / LEGS[i]); return [mix(a[0], b[0], k), mix(a[1], b[1], k), atan2(b[1] - a[1], b[0] - a[0])]; }
  const PLAIN = "uniform sampler2D map;uniform float op;void main(){gl_FragColor=texture2D(map,vu)*op;/*e_g()*/}", EVENING = "uniform sampler2D map;uniform float op;void main(){gl_FragColor=texture2D(map,vu)*op;}", SHADE = "uniform float op;void main(){gl_FragColor=vec4(vec3(.05,.02,.01)*op,op);/*e_g()*/}";
  const AT = { upper_armR: [-0.80, 0, -0.10], forearmR: [-0.80, 0, 0], upper_armL: [-0.80, 0, 0.10], forearmL: [-0.80, 0, 0], spine: [0.12, 0, 0], chest: [0.06, 0, 0], neck: [0.05, 0, 0], head: [0.14, -0.12, 0] };
  const REACH = { "-1": Object.assign({}, AT, { upper_armR: [-1.10, 0, -0.55], forearmR: [-0.25, 0, 0], spine: [0.12, -0.16, 0.03], chest: [0.06, -0.18, 0], head: [0.12, -0.36, 0] }), 1: Object.assign({}, AT, { upper_armL: [-1.10, 0, 0.55], forearmL: [-0.25, 0, 0], spine: [0.12, 0.16, -0.03], chest: [0.06, 0.18, 0], head: [0.12, 0.36, 0] }) };
  const TIP = { upper_armR: [-1.15, 0, 0.10], forearmR: [-0.55, 0, 0], upper_armL: [-1.15, 0, -0.10], forearmL: [-0.55, 0, 0], spine: [0.16, 0, 0], chest: [0.08, 0, 0], head: [0.12, 0, 0] };
  const SAY = { good: "Fins and scales? Flick it into the basket!", bad: "No scales! Flick it into the tub.", weed: "That is only weed. Into the tub!", pot: "A broken pot! Into the tub.", oops: "Look again: fins and scales. Into the basket!", slip: "Look again: no scales. Into the tub!", junk: "That is no fish. Into the tub!", net0: "The first net is sorted! Andrew fills the lamp.", net1: "Two nets sorted! One more to go." };

  function make(X) {
    const { $, W } = X, jobs = [], tx = {}, mark = (k) => tex(k + ".webp", true, jobs);
    const pic = (map, w, h, x, s, ro, parent, frag = PLAIN) => { const q = quad(mat(frag, { map: { value: map }, op: { value: 1 } }), w, h, x, s, ro, parent); q.op = q.material.uniforms.op; return q; };
    const glow = (x, s, w, h, op, ro, col, parent) => { const q = quad(mat(GLOW, { op: { value: op }, col: { value: new T.Color(...col) } }, true), w, h, x, s, ro, parent); q.op = q.material.uniforms.op; q.o0 = op; return q; };

    // ---- the mat on the roof, and the hatch under it
    const hs = HATCH[1] * C + 0.02, shut = pic(mark("sr_hatch_shut"), 3, 3, HATCH[0], hs + 0.55 * C, 13.05, W.root, EVENING), wide = pic(mark("sr_hatch_open"), 3, 3, HATCH[0], hs + 0.55 * C, 13.06, W.root, EVENING);
    const leak = [glow(HATCH[0], hs, 3.4, 1.5, 0.75, 13.07, [1, 0.55, 0.2], W.root), glow(HATCH[0], hs - 0.05, 1.8, 0.5, 0.5, 13.08, [1, 0.7, 0.3], W.root)], pour = [glow(HATCH[0], hs + 0.35, 4.6, 3.6, 0.62, 13.09, [1, 0.52, 0.2], W.root), glow(HATCH[0], hs + 0.05, 1.9, 0.9, 0.5, 13.1, [1, 0.7, 0.35], W.root)];
    const roof = { open: false, k: 0, to: null, d: 0, wait: 0 };
    function lay(k) { const near = abs(X.view.x - HATCH[0]) < 14; for (const q of [shut, wide, ...leak, ...pour]) q.visible = near; if (!near) return; const f = 0.93 + 0.05 * sin(W.now * 7.1) + 0.03 * sin(W.now * 12.7); shut.op.value = 1; shut.visible = k < 0.999; wide.op.value = ease(k); wide.visible = k > 0.001; for (const q of leak) q.op.value = q.o0 * f * (1 - k); for (const q of pour) q.op.value = q.o0 * f * k; }
    const here = () => { const p = X.p; return p.mode === "ground" && p.ground && abs(p.y - HATCH[1]) < 0.1 && abs(p.x - HATCH[0]) < 1.9; };
    // what the button offers up there
    function offer() { if (!here() || roof.to != null) return null; if (!roof.open) return { id: "mat", label: "Lift the mat", go: lift }; return { id: "hatch", label: "Climb in", go: X.enter }; }
    function lift() { const p = X.p, d = p.x < HATCH[0] ? -1 : 1; roof.to = d * (p.x - HATCH[0]) >= SIDE ? p.x : HATCH[0] + d * SIDE; roof.d = 0; roof.wait = 0; }
    // Andrew gives them room, on the other side of it
    const clear = () => { const A = X.B().A, dx = A.x - HATCH[0]; if (abs(A.y - HATCH[1]) > 0.3 || A.hop) return true; if (abs(dx) < 1.1) A.aside = HATCH[0] + (X.p.x < HATCH[0] ? 1.25 : -1.25); return abs(dx) > 0.95; };
    function beside() { roof.to = null; roof.open = true; X.p.face = X.p.x < HATCH[0] ? 1 : -1; X.snd("cloth", X.p.x, 1.2); X.snd("creak", X.p.x, 0.7); X.buzz("grab"); X.chat("A lamp, down there? After you, brother!", 5); }
    // he steps to the side of the mat before he lifts it, and nobody walks over the open hatch: the mat goes back down first
    function steer(k) { if (roof.to == null) return; const p = X.p, d = sign(roof.to - p.x); if (!here()) { roof.to = null; return; } if (roof.d && d !== roof.d || abs(roof.to - p.x) < 0.05) { roof.to = p.x; roof.d = 0; k.axis = 0; k.jump = 0; if (clear() || (roof.wait += 1 / 60) > 1.5) beside(); return; } clear(); roof.d = d; k.axis = d * 0.5; k.jump = 0; }
    function onRoof(dt, t) { W.now = t; if (roof.open) { const p = X.p, A = X.B().A, dx = p.x - HATCH[0]; if (abs(dx) < SIDE - 0.25 || abs(dx) > 3.4 || p.y < HATCH[1] - 1) { roof.open = false; X.snd("cloth", HATCH[0], 0.8); } else clear(); } if (!roof.open && roof.to == null) X.B().A.aside = null; roof.k = mix(roof.k, roof.open ? 1 : 0, 1 - Math.exp(-9 * dt)); if (abs(roof.k - (roof.open ? 1 : 0)) < 0.004) roof.k = roof.open ? 1 : 0; lay(roof.k); }

    // ---- the room below
    const scene = new T.Scene(), root = new T.Group(), cam = new T.OrthographicCamera(-6.5, 6.5, 3, -3, 1, 160); root.quaternion.setFromEuler(new T.Euler(-PITCH, 0, 0)); scene.add(root); scene.background = new T.Color("#5d3a26"); cam.rotation.x = -PITCH;
    pic(mark("sr_room"), 13.4, 13.4 * 1528 / 2048, 0.2, 2.16, 0, root); for (const k in LAYERS) { const [w, h, x, s, ro] = LAYERS[k]; pic(mark(k), w, h, x, s, ro, root); }
    for (const k in KIND) tx[k] = mark(FILE[k] || "sr_" + k); const tip = pic(mark("sr_tip"), 1.4, 1.4, -4.03, 3.55, 5, root);
    const lamps = [[1.75, 3.56], [-5, 3.98], [3.9, 3.86]].map(([x, s], i) => glow(x, s, 2.7, 2.7, 0.30, 1.2, [1, 0.56, 0.2], root)), dim = quad(mat(SHADE, { op: { value: 0 } }), 30, 30, 0, 2, 30, root);
    const blobs = [0, 1].map(() => quad(mat("/*e_g()*/" + BLOB, { op: { value: 0.42 } }), 1.25, 0.4, 0, 0, 1.5, root));
    const sun = new T.DirectionalLight("#ffc98c", 2.5), fill = new T.HemisphereLight("#ffdcb8", "#7a4a30", 1.9); sun.position.set(3, 8, 9); scene.add(sun, sun.target, fill);
    const pool = [...Array(MOST)].map(() => { const q = pic(tx.tilapia, 1.36, 0.725, 0, 0, 12, root); q.visible = false; return q; });
    const stand = (m, x, y, z, i, ro) => { m.group.position.set(x, z, -y); m.group.traverse((o) => { if (o.isMesh) o.renderOrder = ro; }); blobs[i].position.set(x, z * C + y * S, 0); blobs[i].renderOrder = ro - 0.1; };
    let mode = "off", fish = [], net = 0, N = 12, secs = 26, out = 0, sorted = 0, slips = 0, row = 0, left = secs, burning = false, t = 0, act = 0, actT = 0, want = 0, wantT = 0, tipK = 0, endT = 0, hintK = "", hintT = 0, wide_ = 13, high = 6, was = 0;
    const seen = new Set(), fingers = new Map(), CS = 2.16, CX = 0.2, clear_ = () => { for (const h of fingers.values()) if (h.f.st === "held") h.f.st = "home"; fingers.clear(); };
    const hint = (k, secs_ = 0, words) => { if (k === hintK) return; hintK = k; hintT = secs_; const e = $("#srHint"); if (k) e.textContent = words || SAY[k]; e.classList.toggle("on", !!k); };
    // mixed up, except that the first net opens with one of each so the two kinds are seen, and new things never come first
    function deal() { const all = []; for (const k in NETS[net].n) for (let i = 0; i < NETS[net].n[k]; i++) all.push(k); for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } for (const [i, k] of [[0, "tilapia"], [1, net ? "barbel" : "catfish"]]) { const j = all.indexOf(k, i); [all[i], all[j]] = [all[j], all[i]]; } return all; }
    function begin(i) {
      net = i; secs = NETS[i].secs; const kinds = deal(); N = kinds.length; clear_(); for (const q of pool) q.visible = false; fish = kinds.map((k, i) => { const q = pool[i]; q.material.uniforms.map.value = tx[k]; q.op.value = 1; return { k, good: KIND[k], q, st: "wait", d: 0, v: 0, r: -1.1, x: 0, y: 0, size: SIZE[k] }; });
      mode = "play"; out = sorted = row = 0; left = secs; burning = false; act = actT = want = endT = 0; hint(""); $("#found").hidden = $("#missed").hidden = true; hud();
    }
    // from the first net, or from the one the lamp went out on
    function start(same) {
      if (!same) { slips = 0; seen.clear(); } begin(same ? net : 0); was = 0;
      const s = X.simon(), a = X.andrew(); scene.add(s.group, a.group); s.group.visible = a.group.visible = true; s.group.rotation.set(0, 0, 0); a.group.rotation.set(0, 1.05, 0); stand(s, 0.45, 0, 0, 0, 4); stand(a, -4.85, 0.75, 2.38, 1, 3); document.body.classList.add("sorting");
    }
    function leave() { mode = "off"; clear_(); show(null); document.body.classList.remove("sorting"); $("#found").hidden = $("#missed").hidden = true; $("#srHint").classList.remove("on"); for (const f of fish) f.q.visible = false; roof.open = false; roof.k = 0; }
    function hud() { const n = `${sorted} of ${N}`, m = `Net ${net + 1} of ${NETS.length}`; if ($("#srN").textContent !== n) $("#srN").textContent = n; if ($("#srNet").textContent !== m) $("#srNet").textContent = m; $("#srBar").style.transform = `scaleX(${(left / secs).toFixed(3)})`; $("#sort").classList.toggle("low", left < 6 && mode === "play"); }
    const onTable = (f) => f.st === "come" || f.st === "home" || f.st === "held" || f.st === "back", front = () => fish.find(onTable) || null;
    // where each kept or cast-off fish comes to rest: the heap fills from the middle and grows
    const BED = [[-0.30, 0.02], [0.28, 0.0], [0.0, 0.10], [-0.36, 0.20], [0.34, 0.20], [0.02, 0.26], [-0.20, 0.36], [0.22, 0.38], [0.0, 0.48], [-0.04, 0.60]], TURN = [0.35, -0.42, 0.12, -0.55, 0.60, -0.15, 0.48, -0.36, 0.2, -0.3];
    // one fish goes left into the basket or right into the tub, as fast as it was flicked
    function toss(f, d, speed = 9) {
      act = d; actT = 0.34; burning = true; show(null); const fits = f.good === (d < 0 ? 1 : 0), v = d < 0 ? BASKET : TUB; f.from = [f.x, f.y, f.r]; f.u = 0; X.snd("cloth", null, 0.8);
      if (!fits) { slips++; row = 0; left = max(0, left - SLIP); f.st = "back"; f.hit = false; f.to = [v[0] - d * 0.72, v[2] * C + v[1] * S + 0.30]; hint(f.good ? "oops" : FILE[f.k] ? "junk" : "slip", 2.2); hud(); return; }
      const n = fish.filter((o) => (o.st === "fly" || o.st === "rest") && o.good === f.good).length, [bx, bs] = BED[n % BED.length], x1 = v[0] + bx * 0.86, y1 = v[2] * C + v[1] * S - 0.10 + bs * 0.72; Object.assign(f, { st: "fly", to: [x1, y1, TURN[n % 10] + (d < 0 ? 0 : 0.2)], n, flip: n % 2 ? -1 : 1, dur: max(0.24, min(0.46, hypot(x1 - f.x, y1 - f.y) / max(9, speed))) });
      sorted++; row++; X.buzz("tap"); if (row % 5 === 0 && sorted < N) { hint("row" + sorted, 1.1, `${row} in a row!`); X.snd("good", null, 1); } else if (hintK !== "" && !hintT) hint(""); hud();
    }
    // a key, the stick or the d-pad sends the fish that has reached Simon
    function sort(d) { if (mode !== "play") return; const f = front(); if (!f || f.st === "held" || f.st === "back") return; if (f.d < END - 0.4) { want = d; wantT = 0.3; return; } toss(f, d); }
    // a finger or the mouse: the fish under it comes along, and a flick lets it fly. Put down gently, it slides back to its place
    const at = (px, py) => [CX + (px / innerWidth - 0.5) * wide_, CS + (0.5 - py / innerHeight) * high];
    function grab(id, px, py, ms) {
      if (mode !== "play") return; const [x, y] = at(px, py); let f = null, best = 1.05; for (const o of fish) { if ((o.st !== "come" && o.st !== "home") || o.d < 0.7) continue; const e = hypot((o.x - x) * 0.8, o.y - y); if (e < best) { best = e; f = o; } }
      if (!f) { f = front(); if (!f || (f.st !== "come" && f.st !== "home") || f.d < 0.7) return; } f.st = "held"; fingers.set(id, { f, dx: f.x - x, dy: f.y - y, x0: x, x, y, p: [[ms, x, y]] }); X.snd("cloth", null, 0.35); X.buzz("tick");
    }
    function drag(id, px, py, ms) { const h = fingers.get(id); if (!h || h.f.st !== "held") return; [h.x, h.y] = at(px, py); h.p.push([ms, h.x, h.y]); while (h.p.length > 2 && ms - h.p[0][0] > 90) h.p.shift(); const dt = (ms - h.p[0][0]) / 1000; if (dt > 0.02 && abs(h.x - h.p[0][1]) / dt > 7) { const x = h.x + h.dx; if (abs(x - BASKET[0]) < 0.8 && h.y < 1.8 || abs(x - TUB[0]) < 0.8 && h.y < 1.8) drop(id, ms); } }
    function drop(id, ms) {
      const h = fingers.get(id); if (!h) return; fingers.delete(id); const f = h.f; if (f.st !== "held") return; if (mode !== "play") { f.st = "home"; return; }
      const a = h.p[0], b = h.p[h.p.length - 1], dt = max(0.016, (b[0] - a[0]) / 1000), idle = ms - b[0] > 110, vx = idle ? 0 : (b[1] - a[1]) / dt, vy = idle ? 0 : (b[2] - a[2]) / dt, x = h.x + h.dx, moved = h.x - h.x0;
      const d = abs(vx) > 2.2 && abs(vx) > abs(vy) * 0.45 && abs(moved) > 0.18 ? sign(vx) : abs(x - BASKET[0]) < 1.1 && h.y + h.dy < 1.5 && moved < -0.6 ? -1 : abs(x - TUB[0]) < 1.1 && h.y + h.dy < 1.5 ? 1 : 0;
      if (d) toss(f, d, min(26, hypot(vx, vy))); else f.st = "home";
    }
    // the first two are shown: a hand that flicks from the fish to where it belongs
    let shown = ""; function show(f) { const k = f ? f.k + net : ""; if (k === shown) return; shown = k; const e = $("#srShow"); e.classList.toggle("on", !!f); if (!f) return; const v = f.good ? BASKET : TUB, px = (x, y) => [((x - CX) / wide_ + 0.5) * innerWidth, (0.5 - (y - CS) / high) * innerHeight], [x0, y0] = px(f.x, f.y), [x1, y1] = px(v[0], v[2] * C + v[1] * S + 0.2); e.style.left = x0 + "px"; e.style.top = y0 + "px"; e.style.setProperty("--dx", x1 - x0 + "px"); e.style.setProperty("--dy", y1 - y0 + "px"); }
    function tick(dt, k) {
      t += dt; const s = X.simon(), a = X.andrew(); if (actT > 0 && (actT -= dt) <= 0) act = 0; if (wantT > 0 && (wantT -= dt) <= 0) want = 0; if (hintT > 0 && (hintT -= dt) <= 0) { hintT = 0; hint(""); }
      if (mode === "play") {
        // a push of the stick, a key or a thumb is one fish, never two
        const ax = k.axis || 0, d = abs(ax) > 0.55 ? sign(ax) : abs(ax) < 0.3 ? 0 : was; if (d && d !== was) sort(d); was = d;
        if (burning && sorted < N) { left -= dt; if (left <= 0) { left = 0; mode = "low"; endT = 0; clear_(); show(null); hint(""); X.snd("snap", null, 0.5); } } hud();
        // Andrew tips another out as soon as there is room at the top of the chute
        const last = fish[out - 1]; if (out < N && (!last || !onTable(last) || last.d > GAP * 0.95)) { const f = fish[out++]; f.st = "come"; f.d = 0; f.v = 1.5; f.q.visible = true; f.r = -1.1; tipK = 1; X.snd("cloth", null, 0.25); }
      }
      let stop = END, lead = true; const set = (f, x, y, k = 1, ro = 12) => { const q = f.q; f.x = x; f.y = y; q.position.set(x, y, 0); q.rotation.z = f.r; q.scale.set(f.size[0] * k, f.size[1] * k, 1); q.renderOrder = ro; };
      for (const f of fish) { const q = f.q;
        if (onTable(f)) {
          if (f.st === "come" || f.st === "home") { if (mode === "play" || f.d < stop) { f.v = min(6, f.v + 14 * dt); const d1 = f.d + f.v * dt; if (d1 >= stop) { if (f.v > 3 && lead) X.snd("weight", null, 0.5, 0); f.d = max(f.d, stop); f.v = 0; } else f.d = d1; } } else f.v = 0;
          const [x, y0, r] = along(f.d), y = y0 + 0.1, soon = 1 - Math.exp(-16 * dt); q.op.value = sat(f.d / 0.35);
          if (f.st === "come") { f.r += (r - f.r) * soon; set(f, x, y, 1, 12 + f.d * 0.01); }
          else if (f.st === "home") { f.r += (r - f.r) * soon; const x1 = f.x + (x - f.x) * soon, y1 = f.y + (y - f.y) * soon; set(f, x1, y1, 1, 14.5); if (hypot(x - x1, y - y1) < 0.03) f.st = "come"; }
          else if (f.st === "held") { const h = [...fingers.values()].find((o) => o.f === f); if (!h) f.st = "home"; else { const x1 = max(CX - wide_ / 2 + 0.4, min(CX + wide_ / 2 - 0.4, h.x + h.dx)), y1 = max(-0.4, min(4.6, h.y + h.dy)); f.r += (max(-0.5, min(0.5, (f.x - x1) * -1.2)) - f.r) * soon; set(f, x1, y1, 1.12, 16); } }
          // the wrong place: it knocks against the rim and hops back
          else { f.u += dt / 0.62; const u = sat(f.u), o = 0.42, [xa, ya] = f.from, [xb, yb] = f.to; if (u < o) { const e = u / o; set(f, mix(xa, xb, e), mix(ya, yb, e) + 1.6 * e * (1 - e), 1, 16); } else { if (!f.hit) { f.hit = true; X.snd("knock", null, 1); X.buzz("snap"); } const e = (u - o) / (1 - o); f.r = r + 0.5 * sin(e * PI) * sign(xa - xb); set(f, mix(xb, x, ease(e)), mix(yb, y, e) + 2.6 * e * (1 - e), 1, 16); } if (u >= 1) f.st = "come"; }
          if (lead && mode === "play" && f.st === "come") { if (f.d > END - 0.4) { if (want) { const w = want; want = 0; sort(w); } else if (net === 0 && sorted < 2) { if (!hintT) hint(f.good ? "good" : "bad"); if (f.d >= END) show(f); } else if (FILE[f.k] && !seen.has(f.k) && !hintT) { seen.add(f.k); hint(f.k, 2.6); } } }
          lead = false; stop = f.d - GAP; }
        else if (f.st === "fly") { f.u += dt / f.dur; const u = sat(f.u), [x0, y0, r0] = f.from, [x1, y1, r1] = f.to, z = mix(1, 0.86, u); f.r = mix(r0, r1, ease(u)); set(f, mix(x0, x1, u), mix(y0, y1, u) + 7.5 * f.dur * u * (1 - u), z, u < 0.72 ? 15 : 13 + f.n * 0.02); if (u > 0.5) q.scale.x *= f.flip; if (u >= 1) { f.st = "rest"; X.snd(f.good ? "weight" : "thud", null, f.good ? 1 : 0.35, f.n); X.buzz("tick"); } } }
      // everything sorted: they are glad, and then the card comes up
      if (mode === "play" && sorted === N && fish.every((f) => f.st === "rest")) { endT = 0; if (net < NETS.length - 1) { mode = "next"; hint("net" + net, 1.9); X.snd("find", null, 0.9); X.buzz("pickup"); } else { mode = "won"; endT = 0; hint(""); X.snd("find", null, 1, true); X.buzz("pickup"); stand(s, -1.13, -1.40, 0, 0, 16); X.won(slips); } }
      // the lamp goes down while Andrew fills it, and the next net is on the way when it burns up again
      if (mode === "next") { endT += dt; left = min(secs, left + max(0, endT - 1) * secs * 2.5 * dt); hud(); if (endT > 1.95) { begin(net + 1); X.snd("flame", null, 1); } }
      if (mode === "won" || mode === "low") { const e = endT; endT += dt; if (mode === "won" && e < 1.5 && endT >= 1.5) { $("#found").hidden = false; $("#srBack").focus({ preventScroll: true }); X.card(true); } if (mode === "low" && e < 0.7 && endT >= 0.7) { $("#srGot").textContent = `You sorted ${sorted} of ${N} from ${["the first", "the second", "the last"][net]} net. Andrew has more oil for the lamp.`; $("#missed").hidden = false; $("#srAgain").focus({ preventScroll: true }); X.card(false); } }
      const won = mode === "won", glad = (won && endT < 3.2) || (mode === "next" && endT < 1.6); s.pose({ act: won || mode === "next" ? null : act ? REACH[act] : AT, wave: glad, mode: "ground", speed: 0, vy: 0, acc: 0, idle: won && !glad }, dt); a.pose({ act: won ? null : TIP, wave: glad, mode: "ground", speed: 0, vy: 0, acc: 0, idle: won && !glad }, dt); a.group.rotation.y += ((won ? 0.35 : 1.05) - a.group.rotation.y) * (1 - Math.exp(-6 * dt));
      tipK *= Math.exp(-5 * dt); tip.rotation.z = -0.12 * tipK; tip.position.y = 3.55 + 0.05 * tipK; tip.visible = !won || endT < 0.05;
      const low = mode === "low" ? 1 : mode !== "play" ? 0 : sat((secs * 0.45 - left) / (secs * 0.45)), dark = mode === "next" && endT > 1.2; dim.material.uniforms.op.value += ((dark ? 1 : 0.40 * low) - dim.material.uniforms.op.value) * (1 - Math.exp(-(dark ? 8 : 4) * dt)); lamps.forEach((q, i) => (q.op.value = 0.30 * (1 - 0.6 * low) * (0.94 + 0.05 * sin(t * 6.3 + i * 2) + 0.03 * sin(t * 11.9 + i * 5))));
    }
    // thirteen across at any shape of screen, with a name on the front of each vessel
    function size(a) { const h = min(9.8, 13 / a), w = h * a; wide_ = w; high = h; Object.assign(cam, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 }); cam.position.set(CX, CS * C + 60 * S, -CS * S + 60 * C); cam.updateProjectionMatrix(); for (const [id, v] of [["#srL", BASKET], ["#srR", TUB]]) { const e = $(id).style; e.left = ((v[0] - CX) / w + 0.5) * 100 + "%"; e.top = (0.5 - (-0.22 - CS) / h) * 100 + "%"; } }
    return { jobs, scene, cam, size, start, leave, tick, sort, grab, drag, drop, offer, steer, onRoof, roof, get mode() { return mode; }, get left() { return left; }, get sorted() { return sorted; }, get slips() { return slips; }, get net() { return net; }, get next() { const f = front(); return f && f.st === "come" && f.d > END - 0.4 ? (f.good ? "good" : "bad") : null; }, get fish() { return fish; }, reset() { roof.open = false; roof.k = 0; roof.to = null; if (mode !== "off") leave(); } };
  }
  return { make };
})();
