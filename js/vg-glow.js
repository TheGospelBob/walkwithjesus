// Richer light (mockup, Bobby 2026-12-27: "can any of this make the game look better?"): colour grading by the hour, sunbeams
// and a night glow. All of it is cheap on purpose: the grade is three numbers in the finish the game already draws, a beam is a
// soft see-through ribbon, and a lamp is a picture of its glow and not a real light. Nothing flickers fast or moves the camera.
//
// VGGlow.set(false) gives today's look, so before and after can be compared. Like the view, it needs ?view= to do anything.
const VGGlow = (() => {
  const enabled = typeof VGFirst !== "undefined" && VGFirst.enabled, S = { on: true, beam: 0, map: null, built: null, t: 0 };
  // shadow tint, light tint, [colour, contrast, glow] for each hour
  const HOUR = {
    morning: [[0.98, 0.98, 1.05], [1.05, 1.01, 0.93], [1.12, 1.02, 0.55]], day: [[0.98, 0.99, 1.04], [1.03, 1.01, 0.96], [1.12, 1.03, 0.45]], noon: [[0.99, 1, 1.02], [1.02, 1.01, 0.98], [1.1, 1.03, 0.4]],
    afternoon: [[0.98, 0.98, 1.04], [1.06, 1.01, 0.92], [1.12, 1.02, 0.5]], dusk: [[0.95, 0.9, 1.1], [1.1, 0.99, 0.88], [1.1, 1.02, 0.75]], night: [[0.84, 0.92, 1.14], [1.02, 1, 0.98], [1.05, 1.02, 0.95]],
  };
  const BEAM = { morning: 1, day: 0.4, noon: 0, afternoon: 0.7, dusk: 1, night: 0 }, PLAIN = [[1, 1, 1], [1, 1, 1], [1.04, 1, 0.45]], now = PLAIN.map((a) => a.slice());
  // the lamps beside the doors: every home that is up in the evening, a few that burn through the night (Proverbs 31:18)
  const EVE = ["mary", "nbr", "joseph", "family", "hA", "potter", "hC", "weaver", "hE", "hG", "farm"], LATE = ["mary", "family", "hA", "potter"];

  const phase = () => (typeof VGClock !== "undefined" && VGClock.running ? VGClock.now().phase : VG.lightNow()), active = () => enabled && S.on;
  // read by the finish in vg-core.js, once a frame
  function grade(u) {
    const T = active() ? HOUR[phase()] || PLAIN : PLAIN, k = S.jump ? 1 : 0.02; S.jump = false;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) now[i][j] += (T[i][j] - now[i][j]) * k;
    u.gS.value.fromArray(now[0]); u.gL.value.fromArray(now[1]); u.gA.value.fromArray(now[2]);
  }

  let _soft = null;
  function soft() { if (_soft) return _soft; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,206,130,1)"); r.addColorStop(0.22, "rgba(255,170,84,.5)"); r.addColorStop(0.55, "rgba(255,140,60,.14)"); r.addColorStop(1, "rgba(255,130,50,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return (_soft = new THREE.CanvasTexture(c)); }
  const add = (o) => ({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, ...o });
  const U = { uDir: { value: null }, uK: { value: 0 }, uCol: { value: null }, uT: { value: 0 } };
  // Soft light under the trees (Bobby, 2026-12-28: the first ones looked like hard lamps shining through the clouds). Each is a
  // wide, blurred pool of haze that leans with the sun and never has an edge: it swells out of nothing below the crown, is
  // uneven inside, thins out before it reaches the ground and is gone against the open sky.
  function beamMat() {
    return new THREE.ShaderMaterial(add({ side: THREE.DoubleSide, uniforms: U,
      vertexShader: `uniform vec3 uDir; attribute vec4 aP; attribute vec2 aS; varying vec2 vUv; varying float vK, vS;
        void main(){ vec3 foot = aP.xyz, c = foot + uDir * (position.y + .5) * aS.x, to = cameraPosition - foot; vec3 side = normalize(cross(uDir, to));
          vec3 w = c + side * position.x * aP.w; vUv = uv; vS = aP.x * 3.7 + aP.z; float d = distance(cameraPosition.xz, foot.xz), f = dot(normalize(foot - cameraPosition), normalize(vec3(uDir.x, 0., uDir.z)));
          vK = aS.y * smoothstep(4., 11., d) * (1. - smoothstep(20., 34., d)) * (.4 + .6 * smoothstep(-.6, .7, f)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      fragmentShader: `uniform float uK, uT; uniform vec3 uCol; varying vec2 vUv; varying float vK, vS;
        void main(){ float x = vUv.x * 2. - 1., g = exp(-x * x * 5.) - .0067, v = smoothstep(0., .45, vUv.y) * (1. - smoothstep(.4, 1., vUv.y));
          float n = .72 + .28 * sin(vUv.x * 7. + vS + uT * .05) * sin(vUv.x * 11.3 - vS * 1.7);
          gl_FragColor = vec4(uCol * max(g, 0.) * v * n * vK * uK, 1.); }` }));
  }
  function beams(list, len) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), P = new Float32Array(list.length * 4), Q = new Float32Array(list.length * 2);
    g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv;
    list.forEach((b, i) => { P.set([b[0], b[1], b[2], b[3]], i * 4); Q.set([b[5] || len, b[4]], i * 2); });
    g.setAttribute("aP", new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute("aS", new THREE.InstancedBufferAttribute(Q, 2));
    const m = new THREE.Mesh(g, beamMat()); m.frustumCulled = false; m.renderOrder = 5; return m;
  }
  function build(A) {
    const out = A.maps.out; S.built = out; U.uDir.value = new THREE.Vector3(0, 1, 0); U.uCol.value = new THREE.Color("#ffd9a0");
    // one or two under each tree, wide and faint
    const L = [], h = (n) => { const v = Math.sin(n * 91.7) * 4375.5; return v - Math.floor(v); };
    out.occluders.forEach((o, i) => { for (let k = 0; k < 1 + (i % 2); k++) L.push([o.x + (h(i * 7 + k) - 0.5) * 2.4, -0.3, o.z + (h(i * 5 + k + 40) - 0.5) * 2, 2.6 + h(i + k * 13) * 1.8, 0.6 + h(i * 3 + k) * 0.4]); });
    S.beams = beams(L, 5.2); out.group.add(S.beams);
    // lamps in the wall beside the doors
    S.lamps = []; const flameG = new THREE.SphereGeometry(0.045, 8, 8), flameM = new THREE.MeshBasicMaterial({ color: "#ffe0a0", fog: false }), dish = new THREE.SphereGeometry(0.12, 12, 8), one = new THREE.PlaneGeometry(1, 1);
    for (const d of out.doors) {
      if (!d.house || !EVE.includes(d.house.id)) continue;
      const g = new THREE.Group(), x = d.x + 1.05, y = (d.y || 0) + 1.72, bowl = new THREE.Mesh(dish, VG.mat("clay")), fl = new THREE.Mesh(flameG, flameM), wall = new THREE.Mesh(one, new THREE.MeshBasicMaterial(add({ map: soft(), opacity: 0.75 }))), pool = new THREE.Mesh(one, new THREE.MeshBasicMaterial(add({ map: soft(), opacity: 0.5 }))), halo = new THREE.Sprite(new THREE.SpriteMaterial(add({ map: soft(), opacity: 0.6 })));
      bowl.scale.set(1.25, 0.5, 0.9); bowl.position.set(0, 0, 0.1); fl.scale.y = 1.8; fl.position.set(0, 0.12, 0.14); wall.scale.set(3.6, 3.2, 1); wall.position.set(0, 0.15, 0.03); halo.scale.set(1.5, 1.5, 1); halo.position.set(0, 0.14, 0.3);
      pool.rotation.x = -Math.PI / 2; pool.scale.set(4.6, 3.8, 1); pool.position.set(-0.2, -1.69, 1.5); wall.renderOrder = pool.renderOrder = 3;
      g.add(bowl, fl, wall, pool, halo); g.position.set(x, y, d.z + 0.02); out.group.add(g); S.lamps.push({ g, id: d.house.id, d, bits: [fl, wall, pool, halo] });
    }
    // daylight falling in at the window of each room
    S.rooms = [];
    for (const id of ["mary", "joseph", "potter", "weaver", "family", "farm"]) {
      const m = A.maps[id]; if (!m || m.w == null) continue; const x = m.w * 0.7, g = new THREE.Group(), geo = new THREE.BufferGeometry(), v = [], uv = [], a = [];
      for (let i = 0; i < 4; i++) { const f = (i - 1.5) * 0.2; v.push(x + f - 0.09, 2.25, 0.08, x + f + 0.09, 1.8, 0.08, x + f * 1.6 - 1.5, 0.1, 3.3 + (i % 2) * 0.2, x + f * 1.6 - 1.0, 0.1, 3.0 + (i % 2) * 0.2); uv.push(0, 0.55, 1, 0.55, 0, 0.12, 1, 0.12); const n = i * 4; a.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); }
      geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(a);
      const mat = new THREE.ShaderMaterial(add({ side: THREE.DoubleSide, uniforms: U, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: `uniform vec3 uCol; varying vec2 vUv; void main(){ float x = 1. - abs(vUv.x * 2. - 1.); gl_FragColor = vec4(uCol * x * vUv.y * .5, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
      const patch = new THREE.Mesh(one, new THREE.MeshBasicMaterial(add({ map: soft(), opacity: 0.4 }))); patch.rotation.x = -Math.PI / 2; patch.scale.set(2.4, 1.6, 1); patch.position.set(x - 1.25, 0.06, 3.1);
      g.add(new THREE.Mesh(geo, mat), patch); m.group.add(g); S.rooms.push(g);
    }
  }
  const COL = { morning: "#ffd9a0", day: "#fff0cc", noon: "#fff6e0", afternoon: "#ffd9a0", dusk: "#ff9a50", night: "#9fb4ff" };
  function update() {
    if (!enabled || !VG.isRunning() || !VG.api.cur || !VG.api.maps.out || !VG.api.maps.out.occluders) return;
    const A = VG.api; if (S.built !== A.maps.out) build(A);
    const p = phase(), on = active(), W = typeof VGWeather !== "undefined" ? VGWeather.S.now : null, clear = W ? Math.max(0, Math.min(1, (W.sun - 0.45) / 0.5)) : 1; U.uT.value += 0.1;
    const d = VG.sunDir() || [-14, 22, 10]; U.uDir.value.set(d[0], d[1] * 0.72, d[2]).normalize(); U.uCol.value.set(COL[p] || COL.day);
    U.uK.value = (BEAM[p] || 0) * clear * 0.42; S.beams.visible = on && U.uK.value > 0.01 && VGFirst.on(A.cur);
    for (const l of S.lamps) { const lit = p === "dusk" ? true : p === "night" && LATE.includes(l.id); l.g.visible = on; for (const b of l.bits) b.visible = lit; }
    for (const r of S.rooms) r.visible = on && p !== "night" && p !== "dusk" && clear > 0.3;
  }
  if (enabled) setInterval(update, 100);
  return { enabled, grade, update, S, U, get on() { return S.on; }, set: (v) => { S.on = !!v; S.jump = true; update(); } };
})();
