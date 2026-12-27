// The end of the walk home: Joseph in his room. A short scene with nothing to do. He comes in, sits on his bed and thinks
// while Hope reads on, then lies down and draws the blanket up, and she reads the start of Matthew 1:20, "But while
// he thought on these things". The dream opens on this same room. The house, the bed and the lying down are imagined;
// that he slept is Matthew's (1:20, 1:24).
const JosephBed = (() => {
  const K = JosephKit, v3 = K.v3, ease = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
  const HIP = .6, LAST = 8, WAY = [[3.06, -1.35], [1.0, 1.5], [-1.78, 1.62]], SEAT = v3(-1.84, .75, 1.0), LIE = v3(-1.88, .79, .55), POLE = v3(0, -1, .2);
  const UP = new THREE.Quaternion(), DOWN = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v3(0, 0, -1), v3(-1, 0, 0), v3(0, 1, 0)));   // on his back, his head on the pillow
  let set, joe, root, lamp, hemi, moon, warm, cloth, shade, lids, G, g = null, on = false; const q = new THREE.Quaternion(), hip = v3(), p0 = v3(), p1 = v3();

  async function load(game) { G = game; let t; [set, joe, t] = await Promise.all([K.still("bed"), K.figure("joseph_sleep"), K.texture("data/joseph/blanket.webp")]); t.wrapS = t.wrapT = THREE.RepeatWrapping; cloth = blanket(t); }
  // the blanket: folded at the foot of the bed, then drawn up over him. It lies on whatever is under it
  const NX = 34, NZ = 22;
  function blanket(map) {
    const geo = new THREE.PlaneGeometry(1, 1, NX, NZ), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.5, uv.getY(i) * 1.3);
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map, color: 0xa08088, side: THREE.DoubleSide })); m.frustumCulled = false; return m;
  }
  function spread(k, t) {   // k: 0 folded, 1 up to his chest
    const P = cloth.geometry.attributes.position, front = mix(-.98, -2.05, k), back = -.32, calm = G.calm ? 0 : 1; let n = 0;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const u = i / NX, v = j / NZ * 2 - 1, x = mix(front, back, u), a = Math.abs(v), over = ease(-1.12, -1.5, x) * .4 + ease(-.7, -1.2, x) * .6, fold = (1 - k) * (.10 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 5)), .5) + .008 * Math.sin(u * 9 + v * 3)) + k * .012 * Math.sin(u * 9 + v * 5) + calm * .006 * Math.sin(t * 1.6) * over;
      P.setXYZ(n++, x, .6 + fold + .59 * over * (1 - Math.pow(a, 3.4)) * k - (.16 * k + .1 * (1 - k)) * (a > .97 ? 1 : 0), .55 + v * .76);
    }
    P.needsUpdate = true; cloth.geometry.computeVertexNormals();
  }
  function build() {
    root = new THREE.Group(); root.visible = false; hemi = new THREE.HemisphereLight(0xcfd0f2, 0x5a4038, 1); moon = new THREE.DirectionalLight(0x9fb4ff, .6); moon.position.set(3, 6, 6); warm = new THREE.PointLight(0xffa04a, 5, 9, 1.5); lamp = K.flame(1); lamp.root.position.copy(set.spot("lamp")); warm.position.copy(lamp.root.position).add(v3(.5, .7, 1.1)); shade = K.blob(.5);
    root.add(set.root, joe.root, hemi, moon, warm, lamp.root, cloth, shade); lids = shut(); return root;
  }
  // his eyelids, made to fit his face and carried by his head
  function shut() {
    joe.root.position.set(0, 0, 0); joe.root.quaternion.identity(); joe.move(1e-3, 0); const meshes = [], ray = new THREE.Raycaster(), skin = new THREE.MeshLambertMaterial({ color: 0xc98058 }), dark = new THREE.MeshLambertMaterial({ color: 0x2a1710 }), h = joe.bones.head; joe.root.traverse((o) => { if (o.isSkinnedMesh) { o.skeleton.update(); o.computeBoundingSphere && o.computeBoundingSphere(); meshes.push(o); } });
    return [-1, 1].map((s) => { let z = .3; for (const a of [-.03, 0, .03]) for (const b of [-.05, 0, .05]) { ray.set(v3(s * (.122 + a), 1.497 + b, 2), v3(0, 0, -1)); const r = ray.intersectObjects(meshes, false)[0]; if (r) z = Math.max(z, r.point.z); }
      const l = new THREE.Group(), e = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), skin), c = []; e.scale.set(.054, .066, .03); for (let i = -5; i <= 5; i++) { const t = i / 5; c.push(v3(t * .052, -.022 - .018 * (1 - t * t), .034 * Math.sqrt(1 - t * t * .8))); } l.add(e, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 12, .0085, 5), dark)); l.position.set(s * .122, 1.497, z - .018); joe.root.add(l); joe.root.updateMatrixWorld(true); h.attach(l); l.visible = false; return l; });
  }
  function start(done) { on = true; root.visible = true; g = { t: 0, x: WAY[0][0], z: WAY[0][1], leg: 1, sit: 0, sat: 0, lie: 0, v: 0, step: 0, done, read: 0 }; joe.root.quaternion.identity(); joe.root.rotation.set(0, 0, 0); lids.forEach((l) => { l.visible = false; }); spread(0, 0); G.skip(leap); update(1e-3); }
  function leap() { if (!g || !g.done) return; const f = g.done; g.done = null; G.skip(null); JosephSound.hush(); f(); }
  function update(dt) {
    if (!on || !g) return; g.t += dt; const t = g.t;
    // in at the door and round to the side of the bed
    const w = WAY[g.leg]; if (w) { const dx = w[0] - g.x, dz = w[1] - g.z, d = Math.hypot(dx, dz), last = g.leg === WAY.length - 1; if (d < (last ? .04 : .3)) g.leg++; else { const to = last ? Math.min(1.75, .35 + d * 2.4) : 1.75; g.v += (to - g.v) * Math.min(1, dt * 6); const s = Math.min(d, g.v * dt); g.x += dx / d * s; g.z += dz / d * s; joe.face(Math.atan2(dx, dz), dt, 6); } g.step += g.v * dt; if (g.step > .72) { g.step = 0; JosephSound.step(); } } else { g.v = Math.max(0, g.v - dt * 6); if (!g.sit) joe.face(0, dt, 6); g.turned = (g.turned || 0) + dt; if (g.turned > .8) g.sit = Math.min(1, g.sit + dt / 1.25); }
    if (g.sit >= 1) g.sat += dt;
    // he lies down as the last verse begins
    if (g.sat > 1.3 && !g.lie && (!JosephSound.reading || JosephSound.at >= LAST)) g.lie = 1e-4; if (g.lie) g.lie += dt;
    const L = g.lie, s = ease(0, 1, g.sit), l = ease(.2, 2.3, L), up = ease(1.9, 3.7, L); if (g.read) g.read += dt; if (L > 3.5 && !g.read && !JosephSound.reading) { g.read = 1e-4; JosephSound.recite([{ n: "n20", len: 1.7, ref: "Matthew 1:20", parts: [[0, "But while he thought on these things,"]] }], (a, b) => G.caption(a, b)); } if (g.read > 3.6 && !JosephSound.reading && g.done) { const f = g.done; g.done = null; G.skip(null); f(); }
    // the hips lead: down onto the edge, then over and back as his legs come up
    joe.move(dt, w ? Math.min(1, g.v / 1.1) : 0, .55 + g.v * .33); if (!g.sit) { joe.root.position.set(g.x, 0, g.z); }
    else {
      const yaw = joe.root.rotation.y; if (!g.from) g.from = new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), yaw); q.copy(g.from).slerp(UP, s); q.slerp(DOWN, l); hip.set(mix(g.x, SEAT.x, s), mix(HIP, SEAT.y, s) + .05 * Math.sin(s * Math.PI), mix(g.z, SEAT.z, s)).lerp(LIE, l); hip.y += .1 * Math.sin(l * Math.PI); joe.root.quaternion.copy(q); joe.root.position.copy(hip).sub(p0.set(0, HIP, 0).applyQuaternion(q)); joe.root.updateMatrixWorld(true);
      const bow = s * (1 - ease(.1, 1.2, L)), a = s * (1 - ease(.5, 2.1, L)) * 1.42, b = s * (1 - ease(.2, 1.5, L)) * .12; for (const k of ["L", "R"]) { const o = k === "L" ? .1 : -.1; joe.aim("thigh" + k, p0.set(o, -Math.cos(a), Math.sin(a)).applyQuaternion(q)); joe.aim("shin" + k, p0.set(0, -Math.cos(b), Math.sin(b)).applyQuaternion(q)); }
      const side = p1.set(1, 0, 0).applyQuaternion(q).clone(); joe.turn("spine", side, .16 * bow); joe.turn("head", side, (.34 + (G.calm ? 0 : .03 * Math.sin(t * .8))) * bow); if (l > 0) joe.turn("head", v3(1, 0, 0), .85 * ease(2.8, 4.2, L));
      // hands folded in his lap, then on the blanket's edge, then at rest
      const hold = ease(1.5, 2.0, L) * (1 - ease(3.7, 4.5, L)), lap = s * (1 - ease(.1, .9, L)), f = mix(-.98, -2.05, up); for (const k of ["L", "R"]) { const d = k === "L" ? 1 : -1; if (lap > .01) joe.reach(k, p0.copy(hip).add(v3(d * .06, .13, .34)).clone(), POLE, lap); if (hold > .01) joe.reach(k, v3(Math.min(f + .04, -1.75), .98, .55 - d * .3), v3(1, .1, 0), hold); }
    }
    lids.forEach((e) => { const k = ease(1.5, 2.6, g.read); e.visible = k > .02; e.scale.set(1, Math.max(.05, k), 1); }); spread(up, t); shade.position.set(joe.root.position.x, .02, joe.root.position.z + .02); shade.visible = !L; shade.material.opacity = .8 * (1 - .4 * s);
    // the room settles into the light the dream begins in
    const n = ease(0, 5, L), T = [mix(1.5, .8, n), mix(1.38, .8, n), mix(1.3, 1, n)]; set.tint.set(...T); hemi.intensity = mix(1.35, .85, n); moon.intensity = mix(.75, .55, n); warm.intensity = mix(5, 2.6, n); lamp.set(dt, 1);
  }
  return { load, build, start, update, stop() { on = false; g = null; if (root) root.visible = false; }, still: () => set.J, get on() { return on; }, get state() { return g; } };
})();
