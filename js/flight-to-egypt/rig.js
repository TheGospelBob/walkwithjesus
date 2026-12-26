// The Flight to Egypt: the donkey, the cart and the family. The rig stands at z = 0 and looks down -Z; the road moves.
const FlightRig = (() => {
  const WHEEL = .52, LANES = [-2.3, 0, 2.3], JUMP_H = 2.3, JUMP_T = .55, DUCK_T = .60, SWITCH_T = .12, FALL = 24, BUFFER = .17;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (t) => 1 - (1 - t) * (1 - t) * (1 - t), smooth = (t) => t * t * (3 - 2 * t);
  let warmth = 1, warmNow = 1, star, robes = {}, stock = [];
  let root, body, cart, donkey, head, legs = {}, wheels = [], lantern, joseph, mary, baby, light, glow, bubble, reins, blob;
  const S = { lane: 1, from: 0, x: 0, y: 0, st: 1, air: -1, fall: false, duck: 0, want: 0, buf: null, bufT: 0, land: 9, trot: 0, roll: 0, yaw: 0, pitch: 0, flash: 0, ward: 0, jolt: 9, duckK: 0, sway: 0, swayV: 0, prevLane: 1, block: false };
  const on = {};                                                   // callbacks: jump, duck, move, land
  const mesh = (g, m) => { const o = new THREE.Mesh(g, m || FlightKit.mats.clay); o.castShadow = true; return o; };
  function init(scene) {
    const M = FlightKit.mats, P = FlightKit.part; root = new THREE.Group(); body = new THREE.Group(); root.add(body); scene.add(root);
    cart = new THREE.Group(); cart.add(mesh(P("wooden_cart_runner", "cart").clay)); body.add(cart);
    for (const n of ["wheel_L", "wheel_R"]) { const p = P("wooden_cart_runner", n, true), w = mesh(p.clay); w.position.copy(p.pivot); wheels.push(w); cart.add(w); }
    const l = P("wooden_cart_runner", "hanging_lantern", true); lantern = new THREE.Group(); lantern.position.copy(l.pivot); stock = [mesh(l.clay), new THREE.Mesh(l.glow, M.glow)]; const st = P("cart_extras", "lantern_star", true); star = new THREE.Group(); star.add(mesh(st.clay, Object.assign(M.clay.clone(), { emissive: new THREE.Color("#b87820"), emissiveIntensity: .5 })), new THREE.Mesh(st.glow, M.glow)); star.visible = false; lantern.add(...stock, star); cart.add(lantern); for (const n of ["blue", "red"]) { robes[n] = mesh(P("cart_extras", "blanket_" + n).clay); robes[n].visible = false; cart.add(robes[n]); }
    light = new THREE.PointLight("#FFA84C", 9, 10, 1.5); light.position.set(.25, .55, .95); lantern.add(light); glow = FlightWorld.glowSprite("rgba(255,176,84,.62)", 1.7); glow.position.set(0, -.3, .05); lantern.add(glow);
    joseph = FlightKit.person("joseph"); joseph.position.set(.34, .90, -.22); mary = FlightKit.person("mary"); mary.position.set(-.34, .90, -.22); const b = P("baby", null); baby = mesh(b.clay); baby.scale.setScalar(.9); cart.add(joseph, mary, baby);
    donkey = new THREE.Group(); donkey.position.z = -1.95; body.add(donkey); const D = (n) => { const p = P("donkey_runner", n, n !== "body" && n !== "harness"), g = new THREE.Group(); if (p.own) { const m = D.m = D.m || new THREE.MeshLambertMaterial({ map: p.ownMat.map, flatShading: false }); g.add(mesh(p.own, m)); } if (p.clay) g.add(mesh(p.clay)); if (n !== "body" && n !== "harness") g.position.copy(p.pivot).sub(new THREE.Vector3(0, 0, 0)); donkey.add(g); return g; };
    D("body"); D("harness"); head = D("head"); for (const n of ["FL", "FR", "BL", "BR"]) legs[n] = D("leg_" + n);
    // the golden bubble of the Angel's Watch
    // clear in the middle, bright at the rim, with its planes only just showing
    bubble = new THREE.Mesh(new THREE.IcosahedronGeometry(1.62, 5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 } },
      vertexShader: "varying vec3 n, e; varying vec3 q; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normalize(position)); e = normalize(-m.xyz); q = m.xyz; gl_Position = projectionMatrix * m; }",
      fragmentShader: "uniform float k; varying vec3 n, e; varying vec3 q; void main(){ vec3 f = normalize(cross(dFdx(q), dFdy(q))); float r = 1. - abs(dot(normalize(mix(normalize(n), f, .3)), normalize(e))); float a = .07 + .16 * r + .75 * pow(r, 4.5); gl_FragColor = vec4(mix(vec3(1., .66, .2), vec3(1., .80, .36), r), a * k); \n#include <colorspace_fragment>\n }" })); bubble.position.set(0, 1.0, -.35); bubble.visible = false; bubble.renderOrder = 4; body.add(bubble);
    // two braided reins, bent afresh each frame from his hands to the bit
    const n = 9, g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(2 * n * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(2 * n * 4 * 2), 2)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(2 * n * 4 * 3).fill(.95), 3)); const ix = [];
    for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const o = (r * n + i) * 4 + k; g.attributes.uv.setXY(o, .02 + .21 * (i / n), .27 + .02 * k); if (i < n - 1) { const p = (r * n + i) * 4 + (k + 1) % 4; ix.push(o, p, o + 4, p, p + 4, o + 4); } }
    g.setIndex(ix); reins = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: M.clay.map, vertexColors: true, flatShading: true, side: THREE.DoubleSide })); reins.frustumCulled = false; reins.userData.n = n; body.add(reins);
    blob = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 5.0), new THREE.MeshBasicMaterial({ map: FlightKit.soft("rgba(18,16,22,.62)", "rgba(18,16,22,0)"), transparent: true, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.set(0, .035, -1.0); blob.renderOrder = 1; scene.add(blob);
    reset();
  }
  function reset() { Object.assign(S, { lane: 1, prevLane: 1, from: 0, x: 0, y: 0, st: 1, air: -1, fall: false, duck: 0, buf: null, bufT: 0, land: 9, roll: 0, yaw: 0, pitch: 0, flash: 0, ward: 0, jolt: 9, duckK: 0, sway: 0, swayV: 0, block: false }); bubble.visible = false; warmth = 1; }
  // what the player has chosen for the cart
  function wear(blanket, lamp) { for (const n in robes) robes[n].visible = n === blanket; star.visible = lamp === "star"; for (const o of stock) o.visible = !star.visible; }
  // the fork: the rocks turn the cart to one side of the road
  function turn(lane) { S.prevLane = S.lane; S.from = S.x; S.lane = lane; S.st = 0; S.buf = null; }
  function act(a) {
    if (a === "left" || a === "right") { if (S.st < .72) return hold(a); const to = S.lane + (a === "left" ? -1 : 1); if (to < 0 || to > 2) { S.jolt = Math.min(S.jolt, 9); return true; } if (S.block && to === 1) return true; S.prevLane = S.lane; S.from = S.x; S.lane = to; S.st = 0; S.swayV += (a === "left" ? 1 : -1) * 3.2; on.move && on.move(); return true; }
    if (a === "up") { if (S.y > 0 || S.air >= 0) return hold(a); S.duck = 0; S.air = 0; S.fall = false; on.jump && on.jump(); return true; }
    if (a === "down") { if (S.air >= 0) { S.fall = true; S.want = 1; on.slam && on.slam(); return true; } S.duck = DUCK_T; on.duck && on.duck(); return true; }
  }
  const hold = (a) => { S.buf = a; S.bufT = BUFFER; return false; };
  function stumble() { S.jolt = 0; S.swayV += 5; }
  // The title's walk: each hoof stays planted while the ground carries it back, then lifts and swings forward, and the
  // family breathes. It eases into the trot when a run begins.
  const REACH = .30, LEG = .98, STAND = .64, ORDER = { BL: 0, FL: .25, BR: .5, FR: .75 }, TAU = Math.PI * 2, foot = {}; let strolling = false, walkK = 0, steps = 0;
  const mix = (a, b, k) => a + (b - a) * k, swing = (k) => k * k * k * (k * (k * 6 - 15) + 10);
  function stroll(dt, speed, t, calm) {
    walkK = strolling ? 1 : Math.max(0, walkK - dt / .5); for (const n in legs) if (foot[n] === undefined) foot[n] = legs[n].position.y; if (!walkK) return; const w = smooth(walkK); steps += speed * dt / (2 * Math.tan(REACH) * LEG / STAND);
    for (const n in ORDER) { const k = (steps + ORDER[n]) % 1, g = legs[n]; let r, up = 0; if (k < STAND) r = Math.atan(Math.tan(REACH) * (1 - 2 * k / STAND)); else { const q = (k - STAND) / (1 - STAND); r = -REACH + 2 * REACH * swing(q); up = .085 * Math.sin(Math.PI * q); } g.rotation.x = mix(g.rotation.x, r, w); g.position.y = foot[n] + up * w; }
    const m = calm ? 0 : 1, p = steps * TAU, b = m * Math.sin(t * 1.35), b2 = m * Math.sin(t * 1.35 + 1.1), k = walkK < .02 ? 0 : w; donkey.position.y = mix(donkey.position.y, 0, w); donkey.rotation.z = mix(donkey.rotation.z, .012 * m * Math.sin(p), w); cart.position.y = mix(cart.position.y, 0, w); head.rotation.x = mix(head.rotation.x, .035 * Math.sin(p * 2 + .8) - .03, w); head.rotation.y = k * .03 * m * Math.sin(t * .5);
    lantern.rotation.z = mix(lantern.rotation.z, .075 * m * Math.sin(t * 1.9), w); lantern.rotation.x = mix(lantern.rotation.x, .05 * m * Math.sin(t * 1.5 + 1), w); joseph.scale.y = mix(joseph.scale.y, 1 + .010 * b, w); mary.scale.y = mix(mary.scale.y, 1 + .010 * b2, w); joseph.rotation.set(0, k * .05 * m * Math.sin(t * .37), k * .014 * m * Math.sin(p)); mary.rotation.set(0, k * .06 * m * Math.sin(t * .31 + 2), k * .014 * m * Math.sin(p + .3));
  }
  const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  function rein(i, hx) {
    const n = reins.userData.n, p = reins.geometry.attributes.position, d = S.duckK;
    a.set(.34 + hx, 1.21 - .30 * d - .10 * d, -.22 - .49 - .09 * d); b.set(hx > 0 ? .13 : -.13, 1.02, -2.68); v.set(0, 0, 0).applyEuler(head.rotation); b.y += -Math.sin(head.rotation.x) * -.0; b.y += Math.sin(head.rotation.x) * .55;
    for (let k = 0; k < n; k++) { const t = k / (n - 1), x = a.x + (b.x - a.x) * t + (hx > 0 ? .16 : -.10) * Math.sin(Math.PI * t), y = a.y + (b.y - a.y) * t - .10 * Math.sin(Math.PI * t) + (t > .3 && t < .95 ? .06 : 0), z = a.z + (b.z - a.z) * t, r = .022, o = (i * n + k) * 4; p.setXYZ(o, x - r, y, z); p.setXYZ(o + 1, x, y + r, z); p.setXYZ(o + 2, x + r, y, z); p.setXYZ(o + 3, x, y - r, z); }
    p.needsUpdate = true;
  }
  // speed in units a second; still: 0..1, how much the player asked for calmer motion
  function update(dt, speed, t, calm) {
    if (S.buf && (S.bufT -= dt) > 0) { const q = S.buf; S.buf = null; const T = S.bufT; if (!act(q)) S.bufT = T; } else S.buf = null;
    // lane
    const dir = Math.sign(LANES[S.lane] - S.from); if (S.st < 1) { S.st = Math.min(1, S.st + dt / SWITCH_T); S.x = S.from + (LANES[S.lane] - S.from) * ease(S.st); }
    const lean = S.st < 1 ? Math.sin(Math.PI * S.st) : 0, m = calm ? .35 : 1; S.roll += (-dir * lean * .122 * m - S.roll) * Math.min(1, dt * 26); S.yaw += (-dir * lean * .105 * m - S.yaw) * Math.min(1, dt * 26);
    // jump
    let vy = 0; if (S.air >= 0) {
      if (S.fall) { S.y -= FALL * dt; vy = -1; } else { S.air += dt / JUMP_T; const k = Math.min(1, S.air); S.y = JUMP_H * 4 * k * (1 - k); vy = 1 - 2 * k; }
      if (S.y <= 0 || S.air >= 1) { const hard = S.fall; S.y = 0; S.air = -1; S.fall = false; S.land = 0; on.land && on.land(hard); if (S.want) { S.want = 0; S.duck = DUCK_T; on.duck && on.duck(); } }
    }
    S.pitch += ((S.air >= 0 ? clamp(vy, -1, 1) * .13 * m : 0) - S.pitch) * Math.min(1, dt * 14); S.land += dt; S.jolt += dt;
    if (S.duck > 0) S.duck -= dt; S.duckK += ((S.duck > 0 || (S.fall && S.want) ? 1 : 0) - S.duckK) * Math.min(1, dt * 20);
    const sq = S.land < .28 ? Math.sin(S.land / .28 * Math.PI) * Math.exp(-S.land * 5) * .16 * m : 0, jolt = S.jolt < .45 ? Math.sin(S.jolt * 34) * Math.exp(-S.jolt * 8) : 0;
    root.position.set(S.x, S.y, 0); body.rotation.set(S.pitch + jolt * .07 * m, S.yaw, S.roll + jolt * .05 * m, "YXZ"); body.scale.set(1 + sq * .6, 1 - sq, 1 + sq * .3);
    // the family
    const d = S.duckK, bump = S.air < 0 && speed > .5 ? Math.abs(Math.sin(S.trot * .5)) * .018 * m : 0; cart.position.y = bump; joseph.morphTargetInfluences[0] = d; mary.morphTargetInfluences[0] = d; const low = .90 - .30 * d; joseph.position.y = low + bump * .5; mary.position.y = low + bump * .7; joseph.scale.y = mary.scale.y = 1 - .08 * d;
    baby.position.set(-.34 + .0, low + .325 - .05 * d + bump * .7, -.22 - .31 - .07 * d); baby.rotation.set(-.55 * -1, Math.PI, 0); baby.rotation.set(.55, Math.PI, .22);
    // wheels, lantern
    const spin = speed * dt / WHEEL; for (const w of wheels) w.rotation.x -= spin; S.swayV += (-S.sway * 60 - S.swayV * 3.2) * dt + (S.air >= 0 ? vy * 5 * dt : 0); S.sway += S.swayV * dt; lantern.rotation.z = clamp(S.sway, -.7, .7) * m; lantern.rotation.x = .12 * m * Math.sin(t * 5.2) * Math.min(1, speed / 10) + S.pitch * -1.2; const fl = 1 + .07 * Math.sin(t * 13) + .05 * Math.sin(t * 23.7); warmNow += (warmth - warmNow) * Math.min(1, dt * 3); const wm = warmNow - 1; light.intensity = 9 * fl * (1 + .16 * wm); light.distance = 10 + wm; const gs = 1.7 * (1 + .2 * wm); glow.scale.set(gs, gs, 1); glow.material.opacity = Math.min(1, .8 * fl * (1 + .06 * wm));
    // the donkey's trot: opposite legs together; it gathers its legs in the air
    S.trot += dt * (speed > .3 ? 5 + speed * 1.05 : 0); const sw = clamp(speed / 14, 0, 1) * .62, p = S.trot, up = S.air >= 0 ? 1 : 0;
    legs.FL.rotation.x += ((up ? 1.05 : Math.sin(p) * sw) - legs.FL.rotation.x) * Math.min(1, dt * 30); legs.BR.rotation.x += ((up ? -.85 : Math.sin(p + .25) * sw) - legs.BR.rotation.x) * Math.min(1, dt * 30); legs.FR.rotation.x += ((up ? .8 : Math.sin(p + Math.PI) * sw) - legs.FR.rotation.x) * Math.min(1, dt * 30); legs.BL.rotation.x += ((up ? -1.05 : Math.sin(p + Math.PI + .25) * sw) - legs.BL.rotation.x) * Math.min(1, dt * 30);
    donkey.position.y = S.air < 0 ? Math.abs(Math.sin(p)) * .045 * clamp(speed / 10, 0, 1) : 0; donkey.rotation.z = Math.sin(p) * .018 * m; head.rotation.x = Math.sin(p * 2 + .6) * .05 * clamp(speed / 10, 0, 1) - .72 * d + (up ? .08 : 0);
    stroll(dt, speed, t, calm);
    rein(0, -.23); rein(1, .23);
    S.flash = Math.max(0, S.flash - dt);
    if (bubble.visible) { bubble.rotation.y = t * .3; bubble.material.uniforms.k.value = S.ward > 0 ? .75 * S.ward / 1.2 : 1 + .1 * Math.sin(t * 3); }
    if (S.ward > 0 && (S.ward -= dt) <= 0) bubble.visible = false;   // a broken shield fades out, and nothing can hurt the cart until it has
    blob.position.x = S.x; const k = 1 - S.y / JUMP_H * .45; blob.scale.set(k, k, 1); blob.material.opacity = .9 * k;
  }
  return { init, set strolling(v) { strolling = v; if (v) walkK = 1; }, reset, wear, turn, warm(m) { warmth = m; }, act, update, stumble, S, on, LANES, get bubble() { return bubble; }, get root() { return root; }, JUMP_T, DUCK_T, SWITCH_T };
})();
