// Richer light (Bobby, 2026-12-27: "can any of this make the game look better?"): colour grading by the hour
// and a night glow. All of it is cheap on purpose: the grade is three numbers in the finish the game already draws, and a
// lamp is a picture of its glow and not a real light. Nothing flickers fast or moves the camera.
//
// VGGlow.set(false) turns it off, so before and after can be compared.
const VGGlow = (() => {
  const S = { on: true, map: null, built: null, t: 0 };
  // shadow tint, light tint, [colour, contrast, glow] for each hour
  const HOUR = {
    morning: [[0.98, 0.98, 1.05], [1.05, 1.01, 0.93], [1.12, 1.02, 0.55]], day: [[0.98, 0.99, 1.04], [1.03, 1.01, 0.96], [1.12, 1.03, 0.45]], noon: [[0.99, 1, 1.02], [1.02, 1.01, 0.98], [1.1, 1.03, 0.4]],
    afternoon: [[0.98, 0.98, 1.04], [1.06, 1.01, 0.92], [1.12, 1.02, 0.5]], dusk: [[0.95, 0.9, 1.1], [1.1, 0.99, 0.88], [1.1, 1.02, 0.75]], night: [[0.84, 0.92, 1.14], [1.02, 1, 0.98], [1.05, 1.02, 0.95]],
  };
  const PLAIN = [[1, 1, 1], [1, 1, 1], [1.04, 1, 0.45]], now = PLAIN.map((a) => a.slice());
  // the lamps beside the doors: every home that is up in the evening, a few that burn through the night (Proverbs 31:18)
  const EVE = ["mary", "nbr", "joseph", "family", "hA", "potter", "hC", "weaver", "hE", "hG", "farm"], LATE = ["mary", "family", "hA", "potter"];

  const phase = () => (typeof VGClock !== "undefined" && VGClock.running ? VGClock.now().phase : VG.lightNow()), active = () => S.on;
  // read by the finish in vg-core.js, once a frame
  function grade(u) {
    const T = active() ? HOUR[phase()] || PLAIN : PLAIN, k = S.jump ? 1 : 0.02; S.jump = false;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) now[i][j] += (T[i][j] - now[i][j]) * k;
    u.gS.value.fromArray(now[0]); u.gL.value.fromArray(now[1]); u.gA.value.fromArray(now[2]);
  }

  let _soft = null;
  function soft() { if (_soft) return _soft; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,206,130,1)"); r.addColorStop(0.22, "rgba(255,170,84,.5)"); r.addColorStop(0.55, "rgba(255,140,60,.14)"); r.addColorStop(1, "rgba(255,130,50,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return (_soft = new THREE.CanvasTexture(c)); }
  const add = (o) => ({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, ...o });
  const U = { uCol: { value: null } };
  function build(A) {
    const out = A.maps.out; S.built = out; U.uCol.value = new THREE.Color("#ffd9a0");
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
    if (!VG.isRunning() || !VG.api.cur || !VG.api.maps.out || !VG.api.maps.out.occluders) return;
    const A = VG.api; if (S.built !== A.maps.out) build(A);
    const p = phase(), on = active(), W = typeof VGWeather !== "undefined" ? VGWeather.S.now : null, clear = W ? Math.max(0, Math.min(1, (W.sun - 0.45) / 0.5)) : 1;
    U.uCol.value.set(COL[p] || COL.day);
    for (const l of S.lamps) { const lit = p === "dusk" ? true : p === "night" && LATE.includes(l.id); l.g.visible = on; for (const b of l.bits) b.visible = lit; }
    for (const r of S.rooms) r.visible = on && p !== "night" && p !== "dusk" && clear > 0.3;
  }
  setInterval(update, 100);
  return { grade, update, S, U, get on() { return S.on; }, set: (v) => { S.on = !!v; S.jump = true; update(); } };
})();
