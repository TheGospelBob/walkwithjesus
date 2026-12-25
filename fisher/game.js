// Movement, the moving platforms, gathering, camera and sound.
{
  const $ = (s) => document.querySelector(s), { C, S, PITCH } = Scene2D, L = LEVEL;
  // jump: just over his own height when held, about half that when tapped; quick up, quicker down
  const JUMPH = 2.05, RISE = 0.33, G = 2 * JUMPH / (RISE * RISE), JUMP = G * RISE, CUT = 3.2, FALL = 1.55, HANG = 0.62, MAXFALL = 17, RUN = 5.5, ACC = 42, DEC = 48, TURN = 74, AIR = 30, AIRREL = 20, HALF = 0.34, TALL = 1.9, COYOTE = 0.1, BUFFER = 0.13, SPRING = 16.2, END = L.ground[L.ground.length - 1].x1, X0 = -4.6, X1 = END - 0.5;
  const NAMES = { net: "The net", rope: "A coil of rope", oar: "The oar", jar: "A jar of water", basket: "The fish basket", anchor: "The stone anchor" }, WHERE = { oar: "the oar on the first stone wall", basket: "the basket on the first house roof", jar: "the jar on the rock between the rafts", rope: "the rope on the scaffold past the first hoist", anchor: "the anchor on the watchtower", net: "the net on the tall rock past the last swings" };
  const touch = matchMedia("(pointer:coarse)").matches; document.body.classList.toggle("touch", touch);
  const renderer = new THREE.WebGLRenderer({ canvas: $("#gl"), antialias: true }); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-8, 8, 5, -5, 1, 160); cam.rotation.x = -PITCH; scene.background = new THREE.Color("#8fb0b4");
  const W = Scene2D.build(scene, renderer.capabilities.getMaxAnisotropy()), M = W.movers;
  // Simon is a live 3D figure, lit from the same side as the rendered level
  const sun = new THREE.DirectionalLight("#ffdca8", 3.3), fill = new THREE.HemisphereLight("#cfe0f2", "#c08d62", 2.3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 30 }); sun.shadow.radius = 5; sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target, fill);

  // ---- what he can stand on
  const P = [];
  for (const g of L.ground) P.push({ x0: g.x0, x1: g.x1, y: g.y, wall: true, safe: true, dust: g.kind === "dock" ? 0 : 1 });
  for (const b of L.blocks) P.push({ x0: b.x0, x1: b.x1, y: b.y, wall: b.kind !== "scaffold", safe: true });
  const loose = L.loose.map(([x, y, hold], i) => ({ hold, x0: x - 0.75, x1: x + 0.75, y, home: y, loose: true, g: M.loose[i], st: 0, t: 0 })), rafts = L.rafts.map((r, i) => ({ x0: 0, x1: 0, y: r.y, raft: r, g: M.rafts[i], dip: 0, i })), aws = L.awnings.map((a, i) => ({ x0: a.x0, x1: a.x1 + 0.08, y: a.y, spring: true, g: M.awnings[i], k: 0, v: 0 })), lifts = L.lifts.map((l, i) => ({ x0: l.x - 1.05, x1: l.x + 1.05, y: l.y0, lift: l, g: M.lifts[i], ph: l.p })),
    swings = L.swings.map((w, i) => ({ x0: w.x - 1, x1: w.x + 1, y: w.y - w.l, swing: w, g: M.swings[i], vx: 0 })), floats = L.floats.map(([x, y], i) => ({ x0: x - 0.95, x1: x + 0.95, y, home: y, float: true, g: M.floats[i], v: 0, i }));
  P.push(...loose, ...rafts, ...aws, ...lifts, ...swings, ...floats);

  let simon = null, t = 0, clock = 0, falls = 0, state = "intro", mute = false;
  const p = { acc: 0, skid: false, turnV: 0, x: 0, y: 0, vx: 0, vy: 0, vis: 0, ground: null, mode: "ground", face: 1, turn: 1, coy: 0, buf: 0, held: false, safe: null, land: 0, boing: false }, camS = { x: 0, y: 0, vx: 0, vy: 0, gy: 0 }, key = { left: 0, right: 0, jump: 0, axis: 0 };
  const got = (id) => W.items.find((i) => i.id === id).got, left = () => W.items.filter((i) => !i.got);
  function reset() {
    Object.assign(p, { x: -2.6, y: 2.4, vis: 2.4, vx: 0, vy: 0, ground: null, mode: "ground", face: 1, turn: 1, safe: [-2.6, 2.4], coy: 0, buf: 0, boing: false, wave: false }); clock = 0; falls = 0; $("#fade").style.opacity = 0;
    for (const it of W.items) { it.got = false; it.fly = 0; it.stow = false; it.g.visible = true; it.g.scale.setScalar(1); it.g.rotation.z = 0; it.g.q.renderOrder = 16; } for (const q of W.weights) { q.got = false; q.fly = 0; q.g.visible = true; q.g.scale.setScalar(1); }
    for (const q of loose) { q.st = 0; q.y = q.home; } for (const q of floats) { q.y = q.home; q.v = 0; } for (const l of W.lamps) { l.lit = false; l.k = 0; } hush(); document.querySelectorAll("#gear li").forEach((l) => l.classList.remove("got")); count(); camS.gy = 2.4; snapCam(); tips.clear();
  }
  const count = () => ($("#cnt").textContent = `${W.weights.filter((q) => q.got).length} / ${W.weights.length}`);

  // ---- words
  let sayT = 0; const tips = new Set();
  function say(text, secs = 2.6) { if (reading && !$("#verse").hidden) $("#say").classList.add("up"); else $("#say").classList.remove("up"); const e = $("#say"); if (e.textContent !== text) e.textContent = text; e.classList.add("on"); sayT = secs; }
  function tip(id, text, secs = 4) { if (!tips.has(id)) { tips.add(id); say(text, secs); } }

  // ---- sound: plucked notes, wood knocks, and quiet water underneath
  let ac = null, out = null, fx = null; const LOUD = (() => { try { const v = JSON.parse(localStorage.getItem("wwj.settings") || "{}").sfx; return v == null ? 1 : Math.max(0, Math.min(2, v / 5)); } catch (_) { return 1; } })();   // the main game's own sound effects setting
  function unlock() { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = mute ? 0 : 1; out.connect(ac.destination); fx = ac.createGain(); { const v = ac.createGain(); v.gain.value = LOUD; fx.connect(v); v.connect(out); } const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = l * 3 * Math.min(1, i / 9000, (d.length - i) / 9000); } n.buffer = b; n.loop = true; const f = ac.createBiquadFilter(), g = ac.createGain(), o = ac.createOscillator(), og = ac.createGain(); f.type = "lowpass"; f.frequency.value = 620; g.gain.value = 0.10; o.frequency.value = 0.13; og.gain.value = 0.045; o.connect(og).connect(g.gain); n.connect(f).connect(g).connect(fx); n.start(); o.start(); } ac.resume(); } catch (e) { ac = null; } }
  function note(f, at = 0, vol = 0.12, len = 0.7, type = "triangle", to) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), T = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, T); if (to) o.frequency.exponentialRampToValueAtTime(to, T + len); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol, T + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, T + len); o.connect(g).connect(fx); o.start(T); o.stop(T + len); }
  const STONE = [0.55, 0.42, 0.29], FOAM = [0.93, 0.97, 0.94], GOLD = [1, 0.84, 0.5];

  // ---- moving pieces
  const ease = (u) => u * u * (3 - 2 * u), wave = (ph) => { const u = ph % 2; return u < 1 ? ease(u) : 1 - ease(u - 1); };
  function movers(dt) {
    for (const r of rafts) { const on = p.ground === r; r.dip += ((on ? 1 : 0) - r.dip) * (1 - Math.exp(-7 * dt)); const cx = r.raft.x0 + (r.raft.x1 - r.raft.x0) * wave(t / r.raft.t + r.i * 0.6), dx = cx - 1.25 - r.x0; r.x0 = cx - 1.25; r.x1 = cx + 1.25; r.y = r.raft.y + 0.035 * Math.sin(t * 1.3 + r.i) - 0.09 * r.dip; if (on) { p.x += dx; p.y = r.y; } r.tilt = r.tilt || 0; r.tilt += ((on ? (cx - p.x) * 0.03 : 0) + 0.008 * Math.sin(t * 1.1 + r.i * 2) - r.tilt) * (1 - Math.exp(-5 * dt)); r.g.position.set(cx, r.y * C, 0); r.g.rotation.z = r.tilt; r.g.foam.position.set(cx, 0.02, 0); r.g.sh.position.set(cx, r.y, 0); }
    for (const q of loose) {
      const on = p.ground === q; if (q.st === 0 && on) { q.st = 1; q.t = 0; note(170, 0, 0.10, 0.12, "square", 90); }
      if (q.st === 1) { q.t += dt; if (Math.random() < dt * 14) Scene2D.puff(W, q.x0 + 0.75, q.y - 0.1, 1, { c: [0.5, 0.33, 0.2], s: 0.12, w: 1.3, vx: 0.6, vy: -0.4, g: 9, life: 0.7, a: 0.9 }); if (q.t > q.hold) { q.st = 2; q.t = 0; q.vy = 0; if (on) { p.ground = null; p.mode = "air"; p.coy = COYOTE; } note(120, 0, 0.12, 0.25, "square", 60); } }
      else if (q.st === 2) { q.t += dt; q.vy -= 26 * dt; const y0 = q.y; q.y += q.vy * dt; if (y0 > 0 && q.y <= 0) { Scene2D.ring(W, q.x0 + 0.75); drops(q.x0 + 0.75, 10); note(210, 0, 0.09, 0.35, "sine", 80); } if (q.t > 2.3) { q.st = 3; q.t = 0; q.y = q.home; } }
      else if (q.st === 3) { q.t += dt; if (q.t > 0.45) q.st = 0; }
      const sh = q.st === 1 ? Math.min(1, q.t * 3) : 0; q.g.position.set(q.x0 + 0.75, q.y * C + (q.st === 3 ? (1 - ease(q.t / 0.45)) * 0.25 : 0), 0); q.g.rotation.z = q.st === 1 ? sh * 0.025 * Math.sin(t * 38) : q.st === 2 ? q.t * 0.7 * (q.home > 3 ? 1 : -1) : 0; q.g.u.op.value = q.st === 2 ? Math.max(0, Math.min(1, (q.y + 0.6) / 0.8)) : q.st === 3 ? q.t / 0.45 : 1; q.g.sh.visible = q.st < 2; q.g.sh.position.y = q.y;
    }
    // the awning is a stiff, damped spring
    for (const aw of aws) { const a = (-190 * aw.k - 9 * aw.v) * dt; aw.v += a; aw.k += aw.v * dt; aw.g.scale.set(1 + 0.02 * aw.k, 1 - 0.35 * aw.k, 1); aw.g.position.y = (aw.y + 0.30 * aw.k) * C + 0.012 * Math.sin(t * 1.7); aw.g.q.renderOrder = p.y < aw.y - 0.25 && Math.abs(p.x - aw.x0 - 1.1) < 2 ? 23 : 14; }
    // the hoist: waits at each end, and never comes down on his head
    for (const lift of lifts) { const Q = lift.lift, under = p.ground !== lift && p.x > lift.x0 - HALF && p.x < lift.x1 + HALF && p.y < lift.y - 0.3 && p.y + TALL > lift.y - 0.75, T = Q.t; const ph1 = (lift.ph + dt / T) % 1, f = (u) => (u < 0.12 ? 0 : u < 0.5 ? ease((u - 0.12) / 0.38) : u < 0.62 ? 1 : 1 - ease((u - 0.62) / 0.38)); if (!(under && f(ph1) < f(lift.ph))) lift.ph = ph1; lift.y = Q.y0 + (Q.y1 - Q.y0) * f(lift.ph); if (p.ground === lift) p.y = lift.y;
      lift.g.position.y = lift.y * C; lift.g.sh.position.set(Q.x, lift.y, lift.g.sh.position.z); hang(lift.g, Q.x, lift.y * C + 1.55 * S + 0.95 * C, Q.x, (Q.y1 + 3.15) * C + 1.7 * S); }
    // rope swings: a real pendulum on two ropes, so the boards stay level
    for (const q of swings) { const w = q.swing, u = 2 * Math.PI / w.t, A = w.a * Math.PI / 180, th = A * Math.sin(u * t + w.p * 2 * Math.PI), cx = w.x + w.l * Math.sin(th), dx = cx - 1 - q.x0; q.vx = dt ? dx / dt : 0; q.x0 = cx - 1; q.x1 = cx + 1; q.y = w.y - w.l * Math.cos(th); if (p.ground === q) { p.x += dx; p.y = q.y; } q.g.position.set(cx, q.y * C, 0); q.g.sh.position.set(cx, q.y, q.g.sh.position.z); hang(q.g, cx, q.y * C + 1.55 * S + 0.08, w.x, w.y * C + 1.7 * S); }
    // floats: too small to hold him, so they start to go under at once, then bob back up
    for (const q of floats) { const on = p.ground === q; if (on) q.v = Math.min(1.5, q.v + 2.1 * dt); else q.v = 0; q.y = on ? q.y - q.v * dt : q.y + (q.home - q.y) * (1 - Math.exp(-2.6 * dt)); if (on) p.y = q.y; const cx = q.x0 + 0.95, y = q.y + (on ? 0 : 0.03 * Math.sin(t * 1.5 + q.i * 2)); q.g.position.set(cx, y * C, 0); q.g.rotation.z = 0.02 * Math.sin(t * 1.2 + q.i); q.g.u.line.value = Math.max(0, (0.13 - (y - 0.4)) / 1.4 - 0.02) ; q.g.foam.position.set(cx, 0.02, 0); q.g.sh.position.set(cx, q.y, 0); q.g.sh.visible = q.y > 0.05; if (on && Math.random() < dt * 10) drops(cx + (Math.random() - 0.5) * 1.8, 1); }
    const by = 0.05 * Math.sin(t * 0.95), rz = 0.008 * Math.sin(t * 0.7); W.bob = by; for (const g of [M.back, M.near]) { g.position.y = (L.boat[1] + by) * C; g.rotation.z = rz; }
  }
  // stretch a pair of ropes from the boards (x0, s0) up to the beam (x1, s1)
  function hang(g, x0, s0, x1, s1) { const h = Math.hypot(x1 - x0, s1 - s0), a = Math.atan2(x0 - x1, s1 - s0); g.ropes.forEach((r, i) => { r.position.set(x0 + (i ? 0.8 : -0.8), s0, 0); r.rotation.z = a; r.q.scale.y = h; r.q.position.y = h / 2; const uv = r.q.geometry.attributes.uv; uv.setY(0, h / 3.72); uv.setY(1, h / 3.72); uv.needsUpdate = true; }); }
  const drops = (x, n) => Scene2D.puff(W, x, 0.05, n, { c: FOAM, s: 0.17, w: 0.9, vx: 3.4, vy: 5.5, g: 15, life: 0.75, a: 0.9 });

  // ---- finding the ground
  const live = (q) => !(q.st >= 2), over = (q, x) => x > q.x0 - HALF * 0.55 && x < q.x1 + HALF * 0.55;
  function physics(dt, k) {
    const axis = k.axis || 0, dir = Math.sign(axis); if (k.jump && !p.held) p.buf = BUFFER; p.held = !!k.jump; p.buf -= dt; p.coy -= dt;
    // the stick sets the speed he aims for: a small push walks, a full push runs
    const aim = axis * RUN, back = dir && dir * p.vx < -0.4, slow = Math.abs(aim) < Math.abs(p.vx), v0 = p.vx, rate = p.mode === "ground" ? (back ? TURN : dir ? (slow ? DEC * 0.7 : ACC) : DEC) : dir ? AIR : AIRREL;
    p.vx += Math.max(-rate * dt, Math.min(rate * dt, aim - p.vx)); p.acc = (p.vx - v0) / dt * p.face; p.skid = p.mode === "ground" && back && Math.abs(p.vx) > 1.6; if (dir) p.face = dir;
    if (p.buf > 0 && (p.mode === "ground" || p.coy > 0)) { Scene2D.puff(W, p.x, p.y, 4, { c: [0.86, 0.72, 0.52], s: 0.22, vx: 1.6, vy: 0.5, a: 0.4 }); if (p.ground && p.ground.swing) p.vx += p.ground.vx * 0.8; p.mode = "air"; p.vy = JUMP; p.buf = 0; p.coy = 0; p.ground = null; p.boing = false; note(250, 0, 0.03, 0.11, "sine", 380); }
    let nx = Math.max(X0, Math.min(X1, p.x + p.vx * dt));
    for (const q of P) if (q.wall && p.y + 0.16 < q.y) { if (nx + HALF > q.x0 && p.x + HALF <= q.x0 + 0.05) { nx = q.x0 - HALF; p.vx = 0; } else if (nx - HALF < q.x1 && p.x - HALF >= q.x1 - 0.05) { nx = q.x1 + HALF; p.vx = 0; } }
    p.x = nx;
    if (p.mode === "ground") {
      if (!p.ground) p.ground = P.find((q) => live(q) && !q.spring && over(q, p.x) && Math.abs(q.y - p.y) < 0.06) || null;
      let q = p.ground; if (q && !over(q, p.x)) q = p.ground = P.find((o) => live(o) && !o.spring && over(o, p.x) && Math.abs(o.y - p.y) < 0.12) || null;
      if (q) { p.y = q.y; p.vy = 0; if (q.float && p.y < -0.3) dunk(); } else { p.mode = "air"; p.vy = 0; p.coy = COYOTE; }
    } else {
      const hold = k.jump || p.boing, g = p.vy > 0 ? (hold ? (p.vy < 1.8 ? G * HANG : G) : G * CUT) : hold && p.vy > -1.8 ? G * HANG : G * FALL, y0 = p.y; p.vy = Math.max(-MAXFALL, p.vy - g * dt); p.y += p.vy * dt;
      if (p.vy <= 0) for (const q of P) {
        if (!live(q) || !over(q, p.x) || !(y0 >= q.y - 0.16 && p.y <= q.y)) continue;
        if (q.spring) { p.y = q.y; q.v = -9; p.vy = SPRING; p.boing = true; p.land = 0.3; note(150, 0, 0.12, 0.35, "sine", 340); break; }
        p.land = Math.min(1, -p.vy / 15); if (p.land > 0.5) { Scene2D.puff(W, p.x, q.y, 7, { c: q.raft ? FOAM : [0.86, 0.72, 0.52], s: 0.3, w: 0.8, vx: 3, vy: 0.7, a: 0.45 }); note(q.safe ? 95 : 130, 0, 0.07, 0.1, "sine", 60); } if (q.raft) Scene2D.ring(W, p.x);
        p.y = q.y; p.vy = 0; p.mode = "ground"; p.ground = q; p.boing = false; break;
      }
      if (p.y < -0.7) dunk();
    }
  }
  let wetT = 0;
  function dunk() { if (state !== "play") return; state = "wet"; falls++; wetT = 0.55; Scene2D.ring(W, p.x); drops(p.x, 18); note(260, 0, 0.16, 0.5, "sine", 70); }
  // ---- lamps: each is a resting place, and seven of them light up a verse that Hope reads aloud
  const clips = {}; let reading = null, queue = [], readT = 0;
  function clip(ref) { return clips[ref] || (clips[ref] = fetch("audio/" + SCRIPTURE[ref].file + (window.VER || "")).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => new Promise((y, n) => ac.decodeAudioData(b, y, n))).catch(() => { delete clips[ref]; return null; })); }
  function hush() { queue = []; if (reading && reading.src) try { reading.src.stop(); } catch (_) { /* already over */ } reading = null; readT = 0; $("#verse").classList.remove("on"); duck(1); }
  const duck = (v) => { if (ac && fx) fx.gain.setTargetAtTime(v, ac.currentTime, 0.25); };
  function read(ref) { if (reading) { queue.push(ref); return; } const v = SCRIPTURE[ref], me = (reading = { ref, src: null }); $("#vref").textContent = ref; $("#vtext").textContent = v.text; $("#verse").classList.add("on"); $("#say").classList.remove("on"); sayT = 0; readT = v.secs + 1.6; duck(0.35);
    if (ac) clip(ref).then((buf) => { if (!buf || reading !== me) return; const s = ac.createBufferSource(); s.buffer = buf; s.connect(out); s.start(); me.src = s; readT = v.secs + 1; }); }
  function lampsNear() { for (const l of W.lamps) if (l.lit && p.mode === "ground" && Math.abs(p.x - l.x) < 0.9 && Math.abs(p.y - l.y) < 0.3) p.safe = [l.x, l.y]; else if (!l.lit && p.mode === "ground" && Math.abs(p.x - l.x) < 0.9 && Math.abs(p.y - l.y) < 0.3) { l.lit = true; p.safe = [l.x, l.y]; Scene2D.puff(W, l.x + 0.3, l.y + 1.5, 10, { c: GOLD, s: 0.1, w: 0.4, vx: 2, vy: 2.4, life: 0.9, a: 0.95 }); [392, 587].forEach((f, i) => note(f, i * 0.12, 0.07, 0.9, "sine")); if (l.ref) read(l.ref); else if (!reading) say("The lamp is lit. You can rest here.", 2); const nx = W.lamps.find((o) => !o.lit && o.ref); if (nx && ac) clip(nx.ref); } }

  function gather(it) { it.got = true; it.fly = 0.0001; it.from = [it.g.position.x, it.g.position.y]; it.g.q.renderOrder = 21; p.reach = true; const N = W.items.length, n = N - left().length; $("#g-" + it.id).classList.add("got"); Scene2D.puff(W, it.x, it.y + 0.7, 14, { c: GOLD, s: 0.13, w: 0.7, vx: 4, vy: 3, life: 0.8, a: 0.95 }); say(n < N ? `${NAMES[it.id]}. ${N - n} to go.` : `${NAMES[it.id]}. That is everything. To the boat!`, 3); [523, 659, 784, 1047].slice(0, n === N ? 4 : 2).forEach((f, i) => note(f, i * 0.09)); }

  // ---- the hop aboard
  let cut = 0, hop = null; const SEAT = () => [L.boat[0] - 1.15, L.boat[1] + 0.15 + (W.bob || 0)];
  function aboard(dt) {
    cut += dt; const D = 0.8, [bx, by] = SEAT();
    if (cut < D) { const u = cut / D; p.mode = "air"; p.x = hop.x + (bx - hop.x) * u; p.y = p.vis = hop.y + (by - hop.y) * u + 4 * 1.7 * u * (1 - u); p.vy = u < 0.5 ? 1 : -1; p.vx = 0; return; }
    if (p.mode === "air") { p.land = 0.5; Scene2D.ring(W, L.boat[0]); note(110, 0, 0.1, 0.2, "sine", 60); [523, 659, 784].forEach((f, i) => note(f, 0.15 + i * 0.12)); const A = { net: [1.55, 0.95, 0.55], rope: [0.15, 0.62, 0.55], oar: [2.35, 0.75, 0.7], jar: [-2.1, 1.0, 0.62], basket: [-2.75, 1.0, 0.5], anchor: [0.75, 0.62, 0.5] }; for (const it of W.items) { const a = A[it.id]; it.fly = 0; it.stow = a; it.g.visible = true; it.g.scale.setScalar(a[2]); it.g.q.renderOrder = 18; } }
    p.mode = "ground"; p.x = bx; p.y = p.vis = by; p.vx = p.vy = 0; for (const it of W.items) it.g.position.set(L.boat[0] + it.stow[0], (L.boat[1] + W.bob) * C + it.stow[1] * 0.9, 0); p.wave = cut > 1.5 && cut < 3.2;
    if (cut > 3.3 && state === "aboard") { state = "done"; keep({ part: 1 }); hush(); const m = Math.floor(clock / 60), s = Math.floor(clock % 60), w = W.weights.filter((q) => q.got).length; $("#res").innerHTML = `<div><b>${m}:${String(s).padStart(2, "0")}</b>time</div><div><b>${w} / ${W.weights.length}</b>net weights</div><div><b>${W.lamps.filter((l) => l.lit && l.ref).length} / ${W.lamps.filter((l) => l.ref).length}</b>verses</div><div><b>${falls}</b>${falls === 1 ? "swim" : "swims"}</div>`; $("#done").hidden = false; $("#sail").focus({ preventScroll: true }); }
  }

  // ---- camera: a damped glide that cannot overshoot, and only changes height when he lands somewhere new
  const view = { x: 0, s: 0, w: 15.6, h: 8.8 };
  function sd(o, k, v, target, T, dt) { const w = 2 / T, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), c = o[k] - target, tm = (o[v] + w * c) * dt; o[v] = (o[v] - w * tm) * e; o[k] = target + (c + tm) * e; }
  const range = () => { const a = -9 + view.w / 2, b = L.boat[0] + 3.8 - view.w / 2; return a < b ? [a, b] : [36, 36.01]; };
  const camTX = () => { const [a, b] = range(); return Math.max(a, Math.min(b, p.x + 1.6)); }, camTY = () => camS.gy * C * 0.86 + 2.35 + (view.h - 9.6) * 0.3;
  function snapCam() { camS.x = camTX(); camS.y = camTY(); camS.vx = camS.vy = 0; }
  function camera(dt) { if (p.ground && !p.ground.loose) camS.gy = Math.max(1.0, p.ground.raft ? p.ground.raft.y + 0.7 : p.y); else if (p.y < camS.gy - 1.5) camS.gy = Math.max(1, p.y); sd(camS, "x", "vx", camTX(), 0.34, dt); sd(camS, "y", "vy", camTY(), 0.8, dt); placeCam(dt); }
  function placeCam(dt) { view.x = camS.x; view.s = camS.y; cam.position.set(camS.x, camS.y * C + 60 * S, -camS.y * S + 60 * C); Scene2D.update(W, t, dt, view, range()); }
  function size() { const w = innerWidth, h = innerHeight, a = w / h, pr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (w * h))); renderer.setPixelRatio(pr); renderer.setSize(w, h, false); view.h = a > 1.15 ? Math.max(7.8, Math.min(8.8, 20 / a)) : Math.min(13, 10 / a); view.w = view.h * a; Object.assign(cam, { left: -view.w / 2, right: view.w / 2, top: view.h / 2, bottom: -view.h / 2 }); cam.updateProjectionMatrix(); W.puff.px.value = h * pr / view.h; snapCam(); placeCam(0); }
  addEventListener("resize", size);

  function hints() {
    const inn = (a, b) => p.x > a && p.x < b;
    if (inn(0, 2.4)) tip("jump", touch ? "Tap jump. Hold it to go higher." : "Space to jump. Hold it to go higher.");
    if (inn(5, 7)) tip("loose", "Those boards are loose. Keep moving!"); if (inn(22.4, 24) && p.y > 5) tip("awn", "Drop onto the awning for a bounce."); if (inn(22.4, 24) && p.y < 2.5 && !got("net")) tip("awn2", "Jump up onto the awning. It throws you to the roof.");
    if (inn(30.6, 32.4) && p.y < 4) tip("raft", "Wait for the raft to drift close."); if (inn(48.5, 52) && p.y < 2.5) tip("lift", "Step onto the hoist and ride it up."); if (inn(83.4, 86)) tip("swing", "Time the swing, then ride it across."); if (inn(112, 115)) tip("float", "Those floats sink. Hop straight across!"); if (inn(137, 140)) tip("lift2", "Two hoists. Cross over at the top.");
    if (p.x > END - 1.8 && p.mode === "ground") { const m = left().map((i) => WHERE[i.id]); if (m.length) say(`Not ready yet. Still to find: ${m.join(", ")}.`, 0.4); else if (p.x > END - 1.1 && state === "play") { state = "aboard"; cut = 0; hop = { x: p.x, y: p.y }; } }
  }

  // ---- the night on the lake, after everything is aboard
  let F = null, andrew = null, part = ""; const words = (dt) => { if (reading && (readT -= dt) <= 0) { const nx = queue.shift(); reading = null; if (nx) read(nx); else { $("#verse").classList.remove("on"); duck(1); } } if (sayT > 0 && (sayT -= dt) <= 0) $("#say").classList.remove("on"); };
  function night(morn) { if (!F) return; unlock(); part = ""; padS.lock = true; keep({ part: morn === true ? 2 : 1 }); hush(); for (const c of ["#intro", "#done", "#dawn"]) $(c).hidden = true; document.body.classList.add("on"); $("#fade").style.opacity = 1; state = "dusk"; setTimeout(() => { F.start(morn === true); state = "fish"; $("#fade").style.opacity = 0; }, WJ.manual ? 0 : 260); if (ac) ["Luke 1:78-79", "Luke 5:1", "Luke 5:2", "Luke 5:3", "Luke 5:4", "Luke 5:5", "Luke 5:6", "Luke 5:7", "Luke 5:8", "Luke 5:9", "Luke 5:10", "Luke 5:11"].forEach(clip); }
  function shore() { hush(); $("#dawn").hidden = true; document.body.classList.remove("fishing", "dawned", "morning"); simon.group.visible = andrew.group.visible = true; simon.group.position.z = 0; scene.add(simon.group, andrew.group); reset(); state = "play"; }

  // ---- how far they have come (0 the run, 1 the night, 2 the morning), kept on this device
  const HOME = window.WWJ_HOME || null, PARTS = ["The gear run", "The long night", "The morning"]; let paused = false;
  const saved = () => { try { return JSON.parse(localStorage.getItem("wwj.fisher") || "{}"); } catch (_) { return {}; } }, keep = (o) => { try { localStorage.setItem("wwj.fisher", JSON.stringify(Object.assign(saved(), o))); } catch (_) { /* storage off */ } };
  const goHome = () => { hush(); $("#fade").style.background = "#fff1d0"; $("#fade").style.zIndex = 9; $("#fade").style.opacity = 1; setTimeout(() => { location.href = HOME; }, 260); };
  const playing = () => state === "play" || state === "wet" || (state === "fish" && !(F.mo && F.mo.name === "end"));
  function pause(on) { if (on === paused || (on && !playing())) return; paused = on; $("#pause").hidden = !on; document.body.classList.toggle("on", !on); for (const k in key) key[k] = 0; if (ac) on ? ac.suspend() : ac.resume(); padS.lock = true; if (on) $("#on").focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur(); }
  function title() { pause(false); hush(); if (andrew) shore(); else reset(); $("#done").hidden = $("#dawn").hidden = true; state = "intro"; $("#intro").hidden = false; document.body.classList.remove("on"); menu(); }
  function menu() { const n = saved().part || 0, b = $("#go"); b.textContent = n ? "Continue" : "Start"; $("#sub").textContent = n ? `Next: ${PARTS[n].toLowerCase()}` : "A Simon and Andrew story"; b.disabled = !ready || (n > 0 && !F); b.focus({ preventScroll: true }); }
  function begin() { unlock(); $("#intro").hidden = true; document.body.classList.add("on"); reset(); state = "play"; padS.lock = true; if (document.activeElement) document.activeElement.blur(); }
  // the page or card that is up, and moving between its buttons with arrows, a d-pad or a stick
  const card = () => ["#pause", "#intro", "#done", "#dawn"].map($).find((c) => !c.hidden) || null;
  function step(d) { const c = card(); if (!c) return; const l = [...c.querySelectorAll("button")].filter((b) => !b.disabled && b.offsetParent !== null); if (!l.length) return; const i = l.indexOf(document.activeElement); l[i < 0 ? 0 : (i + d + l.length) % l.length].focus({ preventScroll: true }); document.body.classList.add("nav"); }

  function tick(dt) {
    t += dt; pad(); if (paused) return; if (state === "fish") { if (F.mo && F.mo.name !== part) { part = F.mo.name; keep(part === "end" ? { part: 0, done: true } : { part: 2 }); } F.tick(dt, { jump: key.jump || padS.jump || stick.jump, axis: key.right || key.left ? (key.right ? 1 : 0) - (key.left ? 1 : 0) : padS.axis || stick.axis }); words(dt); return; } const k = state === "play" || state === "fish" ? { jump: key.jump || padS.jump || stick.jump, axis: key.right || key.left ? (key.right ? 1 : 0) - (key.left ? 1 : 0) : key.axis || padS.axis || stick.axis } : {}; if (state === "play") clock += dt; movers(dt);
    if (state !== "aboard" && state !== "done" && state !== "wet") { const n = Math.ceil(dt / 0.0084); for (let i = 0; i < n && state !== "wet"; i++) physics(dt / n, k); }
    if (state === "wet") { p.vx = 0; p.y = Math.max(-2.6, p.y - 4 * dt); wetT -= dt; if (wetT < 0.33) $("#fade").style.opacity = 1; if (wetT <= 0) { const [x, y] = p.safe; Object.assign(p, { x, y, vis: y, vx: 0, vy: 0, mode: "ground", ground: null, boing: false }); camS.gy = y; snapCam(); state = "play"; $("#fade").style.opacity = 0; say("A quick swim. Back to the last lamp.", 1.8); } }
    if (state === "aboard" || state === "done") aboard(dt);
    if (state === "play") { lampsNear(); hints(); for (const it of W.items) if (!it.got && Math.abs(p.x - it.x) < 0.95 && p.y < it.y + 1.4 && p.y > it.y - 1.3) gather(it); for (const q of W.weights) if (!q.got && Math.abs(p.x - q.x) < 0.68 && q.y > p.y - 0.35 && q.y < p.y + 2.15) { q.got = true; q.fly = 0.0001; count(); const n = W.weights.filter((o) => o.got).length; note(660 + n * 26, 0, 0.06, 0.28, "sine"); Scene2D.puff(W, q.x, q.y, 5, { c: GOLD, s: 0.1, vx: 2.4, vy: 2, a: 0.9 }); } }
    if (simon) {
      p.vis += (p.y - p.vis) * (p.mode === "ground" && p.ground && p.ground.safe ? 1 - Math.exp(-30 * dt) : 1); const ta = p.wave || state === "intro" ? 0.35 : p.face * 1.25; p.turnV = (p.turnV || 0) + ((ta - p.turn) * 420 - (p.turnV || 0) * 39) * Math.min(dt, 0.02); p.turn += p.turnV * Math.min(dt, 0.02); simon.group.position.set(p.x, p.vis, 0); simon.group.rotation.y = p.turn; simon.group.visible = !(state === "wet" && p.y < -2.2);
      simon.pose({ mode: p.mode, speed: Math.abs(p.vx), acc: p.acc, skid: p.skid, vy: p.vy, y: p.y, land: p.land, reach: p.reach, wave: p.wave }, dt); p.land = 0; p.reach = false; sun.target.position.set(p.x, p.vis + 0.6, 0); sun.position.set(p.x - 6.2, p.vis + 9.2, 7.6);
      const under = P.filter((q) => live(q) && over(q, p.x) && q.y <= p.vis + 0.1).reduce((a, b) => (!a || b.y > a.y ? b : a), null), d = under ? p.vis - under.y : 9, mv = under && !under.safe; for (const [b, on] of [[W.blob, !mv], [W.blob2, mv]]) { b.visible = !!under && on && d < 3 && state !== "aboard" && state !== "done"; if (under) b.position.set(p.x, under.y * C, 0); b.scale.set(1.25 + d * 0.15, 0.40 + d * 0.05, 1); } W.blob.material.uniforms.op.value = 0.42 * Math.max(0, 1 - d / 3);
    }
    // Andrew is waiting in the boat, and waves when his brother comes along the dock
    if (F && p.x > L.boat[0] - 30) { const g = andrew.group; g.position.set(L.boat[0] + 0.95, L.boat[1] + 0.3 + W.bob, -0.05); g.rotation.y = -0.85; andrew.pose({ mode: "ground", speed: 0, acc: 0, vy: 0, wave: state === "play" && p.x > L.boat[0] - 15 && p.x < L.boat[0] - 6 }, dt); }
    words(dt); camera(dt);
    const hx = p.x, hy = (p.vis + 1.1) * C; for (const it of W.items) if (it.fly > 0) { it.fly += dt / 0.55; const u = Math.min(1, it.fly), e = ease(u); it.g.position.set(it.from[0] + (hx - it.from[0]) * e, it.from[1] + (hy - it.from[1]) * e + 1.3 * Math.sin(u * Math.PI), 0); it.g.scale.setScalar(Math.max(0.02, 1 - u * u)); if (u >= 1) { it.fly = 0; it.g.visible = false; } }
    for (const q of W.weights) if (q.fly > 0) { q.fly += dt / 0.35; q.g.position.y += dt * 2.6; q.g.scale.setScalar(Math.max(0.02, 1 - q.fly)); if (q.fly >= 1) { q.fly = 0; q.g.visible = false; } }
  }
  // pictures of the ground go to the graphics card before they are needed. Phones have less room, so there the far ones are let go again.
  const tileTex = (q) => [q.material.uniforms.map.value, q.material.uniforms.data.value];
  function stream() { for (const q of W.tiles) { const d = Math.abs(q.position.x - camS.x); if (!q.up && d < 30) { tileTex(q).forEach((x) => renderer.initTexture(x)); q.up = true; return; } if (q.up && touch && d > 48) { tileTex(q).forEach((x) => x.dispose()); q.up = false; } } }
  const draw = () => (state === "fish" ? renderer.render(F.scene, F.cam) : renderer.render(scene, cam));

  // ---- keys and thumbs
  const MAP = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "jump", KeyW: "jump", Space: "jump" };
  addEventListener("keydown", (e) => { if (e.code === "KeyM" && !e.repeat) return $("#snd").click(); if (e.code === "Escape" || e.code === "KeyP") { if (e.repeat) return; e.preventDefault(); if (paused || playing()) pause(!paused); else if (HOME && e.code === "Escape" && !$("#intro").hidden) goHome(); return; } if (card()) { const d = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.code]; if (d) { e.preventDefault(); step(d); } return; } const m = MAP[e.code]; if (!m) return; if (state === "play" || state === "fish" && !F.over) e.preventDefault(); key[m] = 1; unlock(); }); addEventListener("keyup", (e) => { const m = MAP[e.code]; if (m) key[m] = 0; }); addEventListener("blur", () => { for (const k in key) key[k] = 0; });
  // the thumbstick floats: it appears wherever the left thumb lands, as in the main game. The whole right side jumps.
  const stick = { axis: 0, jump: 0 }, padS = { axis: 0, jump: 0, was: 0 }, curve = (x) => { const a = Math.abs(x), D = 0.16; return a < D ? 0 : Math.sign(x) * Math.min(1, (a - D) / (0.86 - D)); };
  { const R = 52, z = $("#zoneL"), st = $("#stick"), kn = $("#knob"); let id = null, sx = 0, sy = 0;
    const rest = () => { id = null; stick.axis = 0; st.classList.remove("live"); st.style.left = st.style.top = kn.style.transform = ""; };
    const move = (e) => { if (e.pointerId !== id) return; let dx = e.clientX - sx, dy = e.clientY - sy; const m = Math.hypot(dx, dy); if (m > R) { const q = (m - R) / m; sx += dx * q; sy += dy * q; dx *= 1 - q; dy *= 1 - q; st.style.left = sx + "px"; st.style.top = sy + "px"; } kn.style.transform = `translate(${dx}px,${dy}px)`; stick.axis = curve(dx / R); };
    z.addEventListener("pointerdown", (e) => { e.preventDefault(); unlock(); id = e.pointerId; try { z.setPointerCapture(id); } catch (_) { } sx = Math.max(R + 8, Math.min(innerWidth / 2 - 10, e.clientX)); sy = Math.max(R + 8, Math.min(innerHeight - R - 8, e.clientY)); st.classList.add("live"); st.style.left = sx + "px"; st.style.top = sy + "px"; move(e); });
    z.addEventListener("pointermove", move); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) z.addEventListener(n, (e) => e.pointerId === id && rest());
    const b = $("#zoneR"), J = $("#pJ"); let jd = null; b.addEventListener("pointerdown", (e) => { e.preventDefault(); unlock(); jd = e.pointerId; try { b.setPointerCapture(jd); } catch (_) { } stick.jump = 1; J.classList.add("on"); }); const off = (e) => { if (e && e.pointerId !== jd) return; jd = null; stick.jump = 0; J.classList.remove("on"); }; for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, off);
    const all = () => { rest(); jd = null; stick.jump = 0; J.classList.remove("on"); }; for (const n of ["touchend", "touchcancel"]) addEventListener(n, (e) => { if (!e.touches || !e.touches.length) all(); }, { capture: true, passive: true }); addEventListener("blur", all); document.addEventListener("visibilitychange", all); }
  addEventListener("pointerdown", (e) => { if (e.pointerType === "touch") document.body.classList.add("touch"); }, true);
  // Xbox (or any standard) controller: left stick or d-pad to move, A or B to jump, A or Menu to press the button on a card
  function pad() { let all = []; try { all = [...navigator.getGamepads()]; } catch (_) { /* a host page may not allow controllers */ } const g = all.filter((q) => q && q.connected).sort((a, b) => (b.mapping === "standard") - (a.mapping === "standard"))[0]; if (!g) { padS.axis = padS.jump = 0; return; } const on = (i) => !!(g.buttons[i] && g.buttons[i].pressed), std = g.mapping === "standard", m = Math.hypot(g.axes[0] || 0, g.axes[1] || 0); padS.axis = std && on(15) ? 1 : std && on(14) ? -1 : m < 0.24 ? 0 : curve(g.axes[0] || 0); const j = on(0) || on(1), go = on(0) || on(9), c = card(); padS.jump = j && !padS.lock ? 1 : 0; if (!j) padS.lock = false; { const ay = g.axes[1] || 0, ax = g.axes[0] || 0, d = (std && (on(12) || on(14))) || ay < -.6 || ax < -.6 ? -1 : (std && (on(13) || on(15))) || ay > .6 || ax > .6 ? 1 : 0; if (c && d && d !== padS.d) step(d); padS.d = d; }
    if (c && on(1) && !padS.b) { padS.lock = true; if (paused) pause(false); else if (HOME && c.id === "intro") goHome(); } padS.b = on(1); if (c) padS.jump = 0;
    if (go && !padS.was) { if (c) { const f = document.activeElement, b = on(9) && paused ? $("#on") : c.contains(f) && f.tagName === "BUTTON" ? f : c.querySelector("button:not(:disabled):not([hidden]):not(.clay)"); if (b && !b.disabled) { padS.lock = true; padS.jump = 0; b.click(); } } else if (on(9)) pause(true); } padS.was = go; if (padS.axis || j) document.body.classList.remove("touch"); }
  addEventListener("contextmenu", (e) => e.preventDefault());
  $("#snd").onclick = () => { mute = !mute; if (out) out.gain.value = mute ? 0 : 1; $("#snd").setAttribute("aria-pressed", mute); $("#snd").textContent = mute ? "Sound is off" : "Sound is on"; };
  $("#menuB").onclick = () => pause(true); $("#on").onclick = () => pause(false); $("#ptitle").onclick = title; for (const b of ["#home", "#phome", "#dhome"]) { $(b).hidden = !HOME; $(b).onclick = goHome; }
  document.addEventListener("visibilitychange", () => { if (document.hidden && !WJ.manual) pause(true); }); addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });
  $("#go").onclick = () => { const n = saved().part || 0; if (n) night(n === 2); else begin(); }; $("#p1").onclick = () => { keep({ part: 0 }); begin(); }; $("#again").onclick = () => { $("#done").hidden = true; $("#again").blur(); reset(); state = "play"; };
  $("#sail").onclick = $("#skip").onclick = $("#fagain").onclick = (e) => { e.currentTarget.blur(); night(); }; $("#skip2").onclick = $("#magain").onclick = (e) => { e.currentTarget.blur(); night(true); }; $("#frun").onclick = shore;

  for (const id of ["oar", "basket", "jar", "rope", "anchor", "net"]) $("#gear").insertAdjacentHTML("beforeend", `<li id="g-${id}"><img alt="${NAMES[id]}" src="art/s_${id}.webp${window.VER || ""}"></li>`);
  size(); reset(); let ready = false, last = 0, steps = 0; const total = W.jobs.length + 6, prog = () => ($("#bar i").style.width = Math.max(3, steps / total * 100) + "%"); W.jobs.forEach((j) => j.then(() => { steps++; prog(); }, () => { }));
  window.createImageBitmap = undefined;          // makes the loader read Simon's texture as a plain image, which stricter hosts allow
  const glb = (f) => new Promise((y, n) => new GLTFLoader().load(f + (window.VER || ""), y, undefined, n)), figure = glb("simon.glb").then((g) => { simon = Simon.make(g, 1.95); simon.group.traverse((o) => { if (o.isMesh) { o.material.transparent = true; o.renderOrder = 20; } }); scene.add(simon.group); steps += 6; prog(); });
  Promise.all([figure, ...W.jobs]).then(() => { ready = true; if (!touch) for (const q of W.tiles) { tileTex(q).forEach((x) => renderer.initTexture(x)); q.up = true; } document.body.classList.add("ready"); $("#p1").disabled = false; menu(); lake(); }, () => { $("#go").textContent = "Something did not load. Refresh to try again."; });
  // the lake loads quietly while the run is being played
  function lake() { Promise.all(["andrew", "jesus", "james", "john"].map((n) => glb(n + ".glb"))).then(([g, a, b, c]) => { andrew = Simon.make(g, 2.0); const f = Fishing.make({ $, note, say, read, simon, andrew, jesus: Simon.make(a, 2.08), james: Simon.make(b, 2.05), john: Simon.make(c, 1.95), hush, sprites: SPRITES, reading: () => !!reading, touch: () => document.body.classList.contains("touch"), weights: () => (got("net") ? W.weights.filter((q) => q.got).length / W.weights.length : 0.6) }); return Promise.all(f.jobs).then(() => { F = f; scene.add(andrew.group); for (const s of ["#sail", "#skip", "#skip2"]) { $(s).disabled = false; } $("#sail").textContent = "Push off"; if (!$("#intro").hidden && $("#go").disabled) menu(); }); }).catch((e) => { console.error(e); $("#sail").textContent = "The lake did not load. Refresh to try again."; }); }
  // landscape only: held upright on a phone or tablet, everything waits behind the turn-your-phone screen, and a run comes back on its pause card
  const UP = matchMedia("(orientation: portrait) and (hover: none) and (pointer: coarse)"); let upright = false;
  function turned() { if (upright === UP.matches) return; upright = UP.matches; for (const k in key) key[k] = 0; if (upright) pause(true); if (ac) upright || paused ? ac.suspend() : ac.resume(); }
  UP.addEventListener ? UP.addEventListener("change", turned) : UP.addListener(turned); addEventListener("resize", turned); turned();
  // Android and iPad: full screen on the first tap, held in landscape, as in the main game. iPhones do not offer this to web pages.
  let asked = false; addEventListener("pointerup", (e) => { const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen; if (asked || !HOME || upright || e.pointerType !== "touch" || /iPhone|iPod/.test(navigator.userAgent) || !req || document.fullscreenElement || document.webkitFullscreenElement || matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches) return; asked = true; try { const q = req.call(el, { navigationUI: "hide" }); if (q && q.then) q.then(() => { try { screen.orientation.lock("landscape").catch(() => { }); } catch (_) { /* not offered */ } }).catch(() => { }); } catch (_) { /* not offered */ } });
  function frame(now) { const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; turned(); if (!WJ.manual && !upright) { tick(dt); stream(); draw(); } requestAnimationFrame(frame); }
  // for testing: step the game by hand
  window.WJ = { manual: false, get F() { return F; }, night, shore, stream, renderer, p, key, tick, draw, W, P, rafts, lifts, swings, floats, loose, get reading() { return reading && reading.ref; }, clip, camS, view, get state() { return state; }, get ready() { return ready; }, get falls() { return falls; }, get clock() { return clock; }, warp(x, y) { Object.assign(p, { x, y, vis: y, vx: 0, vy: 0, mode: "ground", ground: null }); camS.gy = y; snapCam(); } };
  requestAnimationFrame(frame);
}
