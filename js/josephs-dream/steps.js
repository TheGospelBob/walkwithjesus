// The end of the dream: Cloud Steps. Joseph walks on by himself, and a tap hops him from cloud to cloud after the angel.
// The angel has begun Matthew 1:21 over the bed; here the hops carry the rest of it, each part once. Clouds give under his feet and sink behind him.
// A missed hop is not the end: a little cloud lifts him back up. The last clouds climb towards the angel, and with the last
// star the whole sky lights up at the name JESUS. The hopping and the light are imagined; the words are Matthew's.
const JosephSteps = (() => {
  const K = JosephKit, v3 = K.v3, STARS = 5;
  const GRAV = 15, JUMP = 6.5, LEDGE = .34, HID = [["star", 4], ["dove", 7]], ease = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
  let root, joe, angel, halo, shade, lift, sky, G, g = null, on = false, pool, far, bricks, stars, sparks, puffs, shapes, soft, uni, white, tone, burst; const TONE = [0x5f78c4, 0x4a62b2, 0x3e55a0], ROSE = new THREE.Color(0xf0b08c), CREAM = new THREE.Color(0xfff1d2), PALE = new THREE.Color(0xf3f1f5), C0 = new THREE.Color();
  let sd = 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  async function load(game) { G = game; [joe, angel] = await Promise.all([K.figure("joseph_sleep"), K.figure("angel")]); }

  // ---- clay clouds: a level row of puffs to walk on, a round belly below, higher puffs behind his feet
  function join(list) {
    const ball = new THREE.IcosahedronGeometry(1, 4), P = ball.attributes.position, N = ball.attributes.normal, n = P.count, p = new Float32Array(n * 3 * list.length), q = new Float32Array(p.length), a = v3();
    list.forEach(([x, y, z, rx, ry, rz], i) => { for (let k = 0; k < n; k++) { const o = (i * n + k) * 3; p[o] = P.getX(k) * rx + x; p[o + 1] = P.getY(k) * ry + y; p[o + 2] = P.getZ(k) * rz + z; a.set(N.getX(k) / rx, N.getY(k) / ry, N.getZ(k) / rz).normalize(); q[o] = a.x; q[o + 1] = a.y; q[o + 2] = a.z; } });
    const m = new THREE.BufferGeometry(); m.setAttribute("position", new THREE.BufferAttribute(p, 3)); m.setAttribute("normal", new THREE.BufferAttribute(q, 3)); return m;
  }
  function step() {
    const L = []; for (let i = 0; i < 6; i++) { const x = -.82 + i * .328 + (rnd() - .5) * .06, r = .28 + rnd() * .09; L.push([x, .015 - r * .8, .04, r * 1.2, r * .8, .44 + rnd() * .08]); }
    for (let i = 0; i < 3; i++) { const r = .3 + rnd() * .2; L.push([-.55 + i * .52 + (rnd() - .5) * .24, -.02 - rnd() * .12, -.66 - rnd() * .12, r * 1.3, r, r]); }
    for (let i = 0; i < 3; i++) { const r = .27 + rnd() * .17; L.push([-.56 + i * .54 + (rnd() - .5) * .26, -.4 - rnd() * .16, .3, r * 1.4, r, r]); }
    L.push([.05, -.52, -.1, .74, .36, .6]); return join(L);
  }
  const drift = () => { const L = [[0, -.32, 0, 1.9, .42, .8]]; for (let i = 0; i < 8; i++) { const k = (i + .5) / 4 - 1, r = (.42 + rnd() * .3) * (1.15 - .5 * Math.abs(k)); L.push([k * 1.9, r * .2 - .2, (rnd() - .5) * .7, r * 1.35, r, r]); } return join(L); };
  function star() { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .13 : .27; s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } const m = new THREE.ExtrudeGeometry(s, { depth: .08, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 3 }); m.center(); return m; }

  function build(wall) {
    root = new THREE.Group(); root.visible = false; sd = 11; root.add(new THREE.HemisphereLight(0xe4eaff, 0x5262b4, 1.65)); const sun = new THREE.DirectionalLight(0xffe2ac, 2.5); sun.position.set(5, 7, 6); root.add(sun);
    sky = new THREE.Group(); root.add(sky); sky.add(new THREE.Mesh(new THREE.SphereGeometry(200, 24, 16), new THREE.ShaderMaterial({ uniforms: uni = { uG: { value: 0 }, uD: { value: new THREE.Vector2() }, uT: { value: 0 } }, side: THREE.BackSide, depthWrite: false, vertexShader: "varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `uniform float uG,uT;uniform vec2 uD;varying vec3 p;void main(){vec3 c=mix(vec3(.10,.17,.42),vec3(.030,.055,.20),smoothstep(-.15,.25,p.y));
if(uG>.001&&p.z<0.){vec2 q=p.xy/-p.z-uD;float d=length(q),a=atan(q.y,q.x);float r=.5+.5*sin(a*9.+uT*.22)*sin(a*5.-uT*.15+1.);vec3 g=mix(vec3(1.,.86,.52),vec3(.95,.50,.17),smoothstep(0.,.28,d));g=mix(g,vec3(.56,.20,.24),smoothstep(.2,.95,d));g+=vec3(.42,.27,.10)*r*smoothstep(.02,.16,d)*(1.-smoothstep(.3,1.1,d));c=mix(c,g,smoothstep(0.,.55,uG*1.9-d*1.1));}
gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })));
    const P = []; for (let i = 0; i < 240; i++) { const a = (rnd() - .5) * 2.4, e = (rnd() - .4) * .8; P.push(180 * Math.sin(a) * Math.cos(e), 180 * Math.sin(e), -180 * Math.cos(a) * Math.cos(e)); } const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); sky.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xfff2d2, size: 3, sizeAttenuation: false, map: K.soft("rgba(255,255,255,1)", "rgba(255,255,255,0)"), transparent: true, depthWrite: false })));
    white = new THREE.MeshLambertMaterial({ color: 0xf3f1f5 }); shapes = [step(), step(), step()]; pool = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(shapes[i % 3], white); m.frustumCulled = false; root.add(m); return m; });
    tone = TONE.map((c) => new THREE.MeshLambertMaterial({ color: c })); const ds = [drift(), drift()];
    far = Array.from({ length: 11 }, (_, i) => { const m = new THREE.Mesh(ds[i % 2], tone[i % 3]), high = i % 3 === 2; m.scale.setScalar(1.3 + rnd() * .9); m.data = { x: i * 3.6, y: high ? 3.1 + rnd() * 1.4 : -3.2 + rnd() * 1.1, z: -7 - rnd() * 6 }; root.add(m); return m; });
    // a few of the wall's own bricks, still adrift
    bricks = wall.root.children.filter((_, i) => i % 13 === 4).map((p, i) => { const b = new THREE.Group(), m = new THREE.Mesh(p.children[0].geometry, p.children[0].material); m.frustumCulled = false; m.position.copy(p.children[0].position); b.add(m); b.data = { x: i * 3.1, y: 2.9 + rnd() * 1.1, z: -2.6 - rnd() * 2, s: rnd() * 6 }; root.add(b); return b; });
    const gold = new THREE.MeshLambertMaterial({ color: 0xffc94f, emissive: 0x8a5a10 }), sh = star(); stars = [0, 1].map(() => { const m = new THREE.Mesh(sh, gold), h = K.sprite("rgba(255,190,90,.5)", 1.5); m.add(h); root.add(m); return m; });
    const bead = new THREE.IcosahedronGeometry(.085, 2); sparks = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(bead, gold); m.visible = false; m.data = {}; root.add(m); return m; });
    soft = Array.from({ length: 8 }, () => { const s = K.sprite("rgba(250,248,255,.85)", .4, null, .2); s.visible = false; s.data = { t: 9 }; root.add(s); return s; });
    // lights that fly out from the angel when the sky opens
    { const n = 150, q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); burst = new THREE.Points(q, new THREE.PointsMaterial({ color: 0xffe6a0, size: .3, map: K.soft("rgba(255,255,255,1)", "rgba(255,255,255,0)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); burst.frustumCulled = false; burst.visible = false; burst.data = Array.from({ length: n }, () => { const a = rnd() * 6.28, s = 2 + rnd() * 8; return { x: Math.cos(a) * s, y: Math.sin(a) * s * .75, z: (rnd() - .6) * 4 }; }); root.add(burst); }
    halo = K.sprite("rgba(255,222,150,.42)", 4.8); shade = K.blob(.42); shade.renderOrder = 2; lift = new THREE.Mesh(shapes[1], white); lift.visible = false; angel.root.scale.setScalar(.85); angel.root.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.emissive && !m.emissive.getHex()) { m.emissive.set(0x5a4a34); m.emissiveMap = m.map; m.emissiveIntensity = 1.6; } }); root.add(joe.root, angel.root, halo, shade, lift); return root;
  }

  // ---- the way ahead, made as he goes: gaps widen a little, clouds get shorter, some rise and fall
  function cloud(j) {
    const p = g.way[j - 1], r = rnd(), k = Math.min(1, j / 11); if (!p) return { j, x: 1.6, w: 6.4, base: 0, y: 0, dip: 0, sink: 0, vd: 0 };
    if (g.climb && j > g.climb) { const w = 2.9; return { j, x: right(p) + .95 + w / 2, w, base: p.base + .64, y: p.base + .64, dip: 0, sink: 0, vd: 0, sway: 0 }; }   // up to the angel
    const sway = j > 5 && j % 4 === 2 && !G.calm ? .26 : 0, w = mix(3.6, 3.0, k) + r * .4, gap = mix(1.0, 1.25, k) + rnd() * .15 - (sway || p.sway ? .2 : 0), base = p.base + (rnd() - .4) * mix(.5, 1, k); return { j, x: p.x + p.w / 2 + gap + w / 2, w, base, y: base, dip: 0, sink: 0, vd: 0, sway };
  }
  const top = (c) => c.y, left = (c) => c.x - c.w / 2, right = (c) => c.x + c.w / 2;
  function need(j) { while (g.way.length <= j) { const c = cloud(g.way.length), n = g.way.length; if (g.goal === n) { c.w = 15; c.x = right(g.way[n - 1]) + 1.15 + 7.5; c.base = c.y = g.way[n - 1].base + .5; c.sway = 0; } g.way.push(c); } return g.way[j]; }
  // the next star waits over a gap that is still ahead; the last one waits just before the wide cloud
  function hang(from) { let j = Math.max(from, 1); while (g.n < STARS - 1 && g.hid.some((h) => h.on && h.j === j)) j++; if (g.n === STARS - 1) { g.way.length = Math.min(g.way.length, j + 1); g.climb = j; g.goal = j + 6; for (const h of g.hid) if (h.on && h.j >= j) lay(h); j += 5; } const a = need(j), b = need(j + 1); g.star = { j, x: (right(a) + left(b)) / 2, y: Math.max(a.base, b.base) + 2.2 }; }
  function beads(j) { const a = need(j), b = need(j + 1), x0 = right(a) - .35, x1 = left(b) + .45; for (let i = 0; i < 4; i++) { const m = sparks[g.bead++ % sparks.length], k = (i + .5) / 4; m.data = { on: true, x: mix(x0, x1, k), y: mix(a.base, b.base, k) + 1.0 + 3.6 * k * (1 - k), got: 0 }; } }

  // a carving hangs over a gap, right where an ordinary hop goes. One he falls past waits over a gap farther on
  function lay(h) { if (!h.on) return; const a = need(h.j), b = need(h.j + 1); h.x = (right(a) + left(b)) / 2; h.y = Math.max(a.base, b.base) + 1.0; JosephFinds.move(h.id, h.x, h.y, 0); }
  function seek() { for (const h of g.hid) { if (!h.on) continue; if (G.save.finds.includes(h.id)) { h.on = false; continue; } if (g.state === "run" && Math.abs(g.x - h.x) < .6 && Math.abs(g.y + .6 - h.y) < 1.4) { JosephFinds.touch(h.x, h.y, 0); h.on = false; } else if (g.x > h.x + 1.2) { let j = g.at + 2; while ((g.star && g.star.j === j) || g.hid.some((q) => q !== h && q.on && q.j === j)) j++; if (g.goal && j >= g.goal) { h.x = 1e9; continue; } h.j = j; lay(h); } } }
  function start(done) {
    sd = 7 + Math.floor(Math.random() * 9999); g = { t: 0, x: -.3, y: 0, vx: 0, vy: 0, at: 0, air: false, state: "wait", n: 0, falls: 0, way: [], bead: 0, buf: 9, coy: 0, got: 9, step: 0, cy: 0, cx: 0, sp: 0, pitch: 0, end: 0, done, glow: 0, peak: -1 }; white.color.copy(PALE); white.emissive.setHex(0); tone.forEach((m, i) => m.color.setHex(TONE[i])); burst.visible = false; uni.uG.value = 0;
    need(11); g.hid = HID.map(([id, j]) => ({ id, j, on: !!JosephFinds.hide(root, id, 0, 0, 0, { near: 1, size: 1.5, spin: true }) })); g.hid.forEach(lay); hang(1); sparks.forEach((s) => { s.data = {}; s.visible = false; }); g.beaded = 2; on = true; root.visible = true; g.cx = g.x + 2.3; joe.root.rotation.y = Math.PI / 2 - .35; G.pieces([]); G.task("Follow the angel", 0, STARS); G.slips(0); G.hint(G.touch ? "Tap to jump from cloud to cloud" : "Jump from cloud to cloud", "act"); update(1e-3, { x: 0, y: 0 });
  }
  function puff(x, y) { for (let i = 0; i < 4; i++) { const s = soft[(g.sp++) % soft.length]; s.data = { t: 0, x: x + (i - 1.5) * .16, y: y + .08, vx: (i - 1.5) * .7 }; } }
  function caught() {
    g.last = g.star; g.got = 0; JosephSound.star(g.n); G.good(true); G.buzz(15); g.n++; G.task("Follow the angel", g.n, STARS); G.hint(""); if (g.n === 2) { G.caption("And she shall bring forth a son,", "Matthew 1:21", ["v21a"], true); G.uncaption(4.5); }
    if (g.n < STARS) hang(g.star.j + (g.n > 2 ? 3 : 2)); else { g.star = null; peak(); }
  }
  // the whole sky opens at the name
  function peak() { g.peak = 0; G.pop(""); G.buzz(80); JosephSound.name(); G.caption("and thou shalt call his name Jesus:", "Matthew 1:21", ["v21b"], true); document.getElementById("name").classList.add("on"); burst.position.copy(angel.root.position).add(v3(0, 1, -.4)); }

  function update(dt, I) {
    if (!on || !g) return; g.t += dt; const t = g.t, calm = G.calm; g.buf += dt; g.got += dt; if (I.hit) g.buf = 0;
    if (g.state === "wait") { if (g.buf < .1 || I.x > .3) { g.state = "run"; if (I.x > .3) g.buf = 9; } }
    // clouds: they give when he lands, then sink slowly once he has moved on
    for (const c of g.way) { const under = !g.air && g.state !== "lift" && g.at === c.j; c.vd += (-60 * c.dip - 9 * c.vd) * dt; c.dip += c.vd * dt; if (c.j < g.at && c.j !== g.goal) c.sink += Math.min(1.6, .5 + c.sink) * dt; c.y = c.base - Math.min(.3, c.dip) - c.sink + (c.sway ? c.sway * Math.sin(t * 1.25 + c.j) : 0); c.under = under; }
    const speed = Math.min(2.55, 2.2 + g.at * .03), stop = g.goal && g.n === STARS && g.at === g.goal && !g.air;
    if (g.state === "run") {
      const want = stop ? (g.halt === undefined ? (g.halt = g.x + 1.5, speed) : Math.max(0, Math.min(speed, (g.halt - g.x) * 2.2))) : speed; g.vx += (want - g.vx) * Math.min(1, dt * 7);
      if (!g.air) { const c = need(g.at); g.y = top(c); g.coy = 0; if (g.x > right(c) + LEDGE) { g.air = true; g.vy = 0; g.hop = false; } } else g.coy += dt;
      if (g.buf < .16 && !stop && (!g.air || (!g.hop && g.coy < .13))) { g.buf = 9; g.air = true; g.hop = true; g.vy = JUMP; g.coy = 9; need(g.at).vd += 1.1; JosephSound.hop(); G.hint(""); }
      if (g.air) {
        if (g.hop && !I.hold && !(I.y > .3) && g.vy > 3.4 && g.vy < JUMP - 1.2) g.vy -= 16 * dt;   // a short tap is a shorter hop
        const py = g.y; g.vy -= GRAV * dt; g.y += g.vy * dt; const nx = g.x + g.vx * dt;
        for (const c of [need(g.at), need(g.at + 1)]) { const h = top(c); if (g.vy <= 0 && nx > left(c) - LEDGE && nx < right(c) + LEDGE && py >= h - .2 && g.y <= h) { g.at = c.j; g.air = false; g.y = h; c.vd += Math.min(2.6, -g.vy * .4); g.vy = 0; JosephSound.land(); puff(nx, h); break; } }
        const c = need(g.at + 1); if (g.air && g.y < top(c) - .2 && nx > left(c) - .5) { g.vx = 0; g.x = Math.min(g.x, left(c) - .5); }   // he never goes through a cloud
        if (g.air && g.y < Math.min(top(need(g.at + 1)), need(g.at).base) - 2.3) { g.state = "lift"; g.falls++; G.miss(); G.slips(g.falls); g.up = { t: 0, x: g.x, y: g.y }; JosephSound.lifted(); }
      }
      g.x += g.vx * dt;
    } else if (g.state === "lift") {
      const u = g.up, c = need(g.at + 1), k = (u.t += dt) / 1.5, tx = left(c) + .55; g.x = mix(u.x, tx, ease(.5, 1, k)); g.y = mix(u.y, top(c) + .22, ease(0, .55, k)) - .22 * ease(.8, 1, k); if (k >= 1) { g.at = c.j; g.state = "run"; g.air = false; g.vy = 0; g.vx = 1; g.buf = 9; g.y = top(c); puff(g.x, g.y); JosephSound.land(); }
    }
    need(g.at + 5);
    // stars and beads
    if (g.star) { const s = g.star, dx = g.x - s.x, dy = g.y + 1 - s.y; if ((Math.abs(dx) < .55 && Math.abs(dy) < 1.15) || (g.n === STARS - 1 && dx > 0 && g.state === "run" && dy > -1.6)) caught(); else if (dx > 1) { if (g.n === STARS - 1) { g.star = { j: s.j, x: Math.max(s.x, g.x) + 3, y: need(g.goal).base + 1.7 }; } else hang(Math.max(g.at, s.j) + 1); } }
    while (g.beaded <= g.at + 2) { const j = g.beaded++; if (!(g.star && g.star.j === j) && !g.hid.some((h) => h.on && h.j === j) && !(g.goal && j >= g.goal)) beads(j); }
    sparks.forEach((m, i) => { const d = m.data; if (!d.on) { m.visible = false; return; } if (!d.got && Math.hypot(g.x - d.x, g.y + .85 - d.y) < .72) { d.got = 1e-4; g.pitch = t - (g.pt || -9) < 1 ? g.pitch + 1 : 0; g.pt = t; JosephSound.bead(g.pitch); G.good(true); } if (d.got) d.got += dt; m.visible = d.got < .22 && !(g.star && Math.abs(d.x - g.star.x) < 1); m.scale.setScalar(d.got ? 1 + d.got * 5 : 1); m.position.set(d.x, d.y + (d.got ? d.got * 1.5 : calm ? 0 : .04 * Math.sin(t * 2 + i)), 0); });
    const A = stars[0], B = stars[1]; A.visible = !!g.star; if (g.star) { A.position.set(g.star.x, g.star.y + (calm ? 0 : .06 * Math.sin(t * 2)), 0); A.rotation.y = calm ? 0 : .5 * Math.sin(t * 1.6); A.scale.setScalar(1.25); } B.visible = g.got < .4; if (B.visible) { B.position.set(g.last.x + g.got * 2, g.last.y + g.got * 1.6, 0); B.rotation.y = g.got * 13; B.scale.setScalar((1.25 + g.got * 1.6) * (1 - ease(.22, .4, g.got))); }
    // figures
    const run = g.state === "run" && !g.air ? Math.min(1, g.vx / 1.2) : g.air ? .8 : 0; joe.root.position.set(g.x, g.y, 0); if (stop && g.vx < .4) joe.face(.95, dt, 4); else joe.face(g.state === "wait" ? .9 : Math.PI / 2 - .35, dt, 8); joe.move(dt, run, g.air ? .25 : .55 + g.vx * .36);
    g.arm = (g.arm || 0) + ((g.air ? 1 : 0) - (g.arm || 0)) * Math.min(1, dt * 12); if (g.arm > .02) { const y = g.vy > 0 ? .75 : .45; joe.aim("upperarmL", v3(.5, y, .55), g.arm * .8); joe.aim("upperarmR", v3(-.35, y - .15, .6), g.arm * .8); }
    if (run && !g.air) { g.step += g.vx * dt; if (g.step > .8) { g.step = 0; JosephSound.soft(); } }
    const c0 = need(g.at), c1 = need(g.at + 1), over = g.x > left(c1) - .1 ? c1 : g.x < right(c0) + .1 ? c0 : null, h = over ? g.y - top(over) : 9; shade.visible = !!over && h > -.05 && h < 2.2 && g.state !== "lift"; if (shade.visible) { shade.position.set(g.x, top(over) + .05, .1); shade.material.opacity = .5 * (1 - h / 2.2); }
    lift.visible = g.state === "lift" || (g.up && g.up.t < 9 && (g.up.t += dt) < 1.9); if (lift.visible) { const k = g.up.t / 1.5, s = .5 * ease(0, .2, k) * (1 - ease(.95, 1.25, k)); lift.scale.set(Math.max(.01, s), Math.max(.01, s * 1.2), Math.max(.01, s)); if (g.state === "lift") lift.position.set(g.x, g.y, 0); else lift.position.y -= dt * .8; }
    // the view glides level with the clouds, never with the hop
    const ty = mix(need(g.at).base, need(g.at + 1).base, .5); g.cy += (ty - g.cy) * (1 - Math.exp(-dt * 1.3)); g.cx += (g.x + 2.3 - g.cx) * (1 - Math.exp(-dt * 5));
    const s = stop ? 1 : 0; g.near = (g.near || 0) + (s - (g.near || 0)) * Math.min(1, dt * 1.1); angel.root.position.set(g.cx + mix(Math.min(3.7, (g.half || 6) - 1.1), 2.5, g.near), g.cy + mix(1.75, .5, g.near) + (calm ? 0 : .06 * Math.sin(t * 1.3)), mix(-2.1, -.7, g.near)); angel.root.rotation.y = -.75; angel.move(dt, 0); angel.turn("head", v3(0, 1, 0), -.2); halo.position.copy(angel.root.position).add(v3(0, 1.1, -.6));
    // the scenery slides round again as he passes
    const wrap = (x, span, par) => { const q = x - g.cx * (1 - par); return g.cx * 1 + ((q - g.cx * par + span * 1e4 + span / 2) % span) - span / 2; };
    far.forEach((m) => { const d = m.data; m.position.set(wrap(d.x + g.cx * .0, 39.6, 1), g.cy * .8 + d.y, d.z); }); bricks.forEach((b) => { const d = b.data; b.position.set(wrap(d.x, bricks.length * 3.1, 1), g.cy + d.y + (calm ? 0 : .1 * Math.sin(t * .7 + d.s)), d.z); b.rotation.set(d.s + (calm ? 0 : t * .13), d.s * 2 + (calm ? 0 : t * .1), d.s); });
    soft.forEach((q) => { const d = q.data; d.t += dt; q.visible = d.t < .5; if (q.visible) { q.position.set(d.x + d.vx * d.t, d.y + d.t * .25, .5); q.scale.setScalar(.22 + d.t * .7); q.material.opacity = .55 * (1 - d.t / .5); } });
    // the light grows a little with every star, and all at once with the last
    if (g.peak >= 0) g.peak += dt; g.glow += ((g.peak >= 0 ? 1.15 : g.n * .035) - g.glow) * Math.min(1, dt * (g.peak >= 0 ? 1.5 : .8)); const gl = g.glow, warm = ease(.1, .9, gl), ap = angel.root.position; uni.uG.value = gl; uni.uT.value = calm ? 0 : t; uni.uD.value.set((ap.x - g.cx) / (12.2 - ap.z), (ap.y - g.cy - .75) / (12.2 - ap.z)); if (warm > 0) { white.color.copy(PALE).lerp(CREAM, warm); white.emissive.setRGB(.13 * warm, .08 * warm, .03 * warm); tone.forEach((m, i) => m.color.copy(C0.setHex(TONE[i])).lerp(ROSE, warm * (.85 - i * .12))); } halo.scale.setScalar(4.8 + 3 * warm);
    burst.visible = g.peak >= 0 && g.peak < 3.2; if (burst.visible) { const A = burst.geometry.attributes.position, k = (1 - Math.exp(-g.peak * 1.3)) * (calm ? .5 : 1); burst.data.forEach((q, i) => A.setXYZ(i, q.x * k, q.y * k - .12 * g.peak * g.peak, q.z * k)); A.needsUpdate = true; burst.material.opacity = Math.min(1, g.peak * 5) * (1 - ease(1.6, 3.2, g.peak)); } if (g.peak > 4.6) document.getElementById("name").classList.remove("on");
    seek();
    sky.position.set(g.cx, g.cy, 0); pool.forEach((m) => { m.visible = false; }); let k = 0; const show = (x, y, w, i) => { if (k >= pool.length) return; const m = pool[k++]; m.visible = true; m.geometry = shapes[i % 3]; m.position.set(x, y, 0); m.scale.set(w / 2, 1, 1); };
    for (let j = Math.max(0, g.at - 2); j < g.way.length && j < g.at + 6; j++) { const c = g.way[j]; if (left(c) > g.cx + 9 || right(c) < g.cx - 9) continue; if (c.w > 8) for (let i = 0; i < 5; i++) show(left(c) + 1.6 + i * 2.95, c.y, 3.4, i); else if (c.w > 5) { show(c.x - c.w / 4, c.y, c.w / 2 + .4, 0); show(c.x + c.w / 4, c.y, c.w / 2 + .4, 1); } else show(c.x, c.y, c.w, c.j); }
    if (stop && g.vx < .25) { g.end += dt; if (g.end > 1 && g.peak > 4.4 && g.done) { const f = g.done; g.done = null; f(g.falls); } }
  }
  function camera(c, W, H) { const a = W / H, y = g.cy + .84; g.half = Math.tan(c.fov * Math.PI / 360) * 12.2 * a; c.matrixAutoUpdate = true; c.fov = Math.min(38, 27 * Math.max(1, 1.62 / a)); c.aspect = a; c.near = .3; c.far = 600; c.position.set(g.cx, y + .75, 12.2); c.lookAt(g.cx, y, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(true); }
  return { load, build, start, update, camera, get on() { return on; }, get playing() { return on && !!g && !!g.done; }, stop() { on = false; const n = document.getElementById("name"); if (n) n.classList.remove("on"); if (root) root.visible = false; }, get state() { return g; }, right: (j) => right(need(j)) };
})();
