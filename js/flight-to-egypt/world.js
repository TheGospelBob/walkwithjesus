// The Flight to Egypt: night sky, moonlight, and a road laid again and again from six 40-unit stretches. Each stretch takes
// the look of the country it has reached (see journey.js): Bethlehem's hills, the canyon with its ravine, the desert.
const FlightWorld = (() => {
  const LEN = 40, COUNT = 6, WALL = 4.35, BACK = 24;
  const C = (h) => new THREE.Color(h), rand = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const NIGHT = { top: C("#10264a"), mid: C("#1f416b"), low: C("#587a98"), fog: C("#4f6a84"), moon: C("#B8D0E8"), sky: C("#a8b0c0"), ground: C("#b98455") };
  const DAWN = { top: C("#5f86a8"), mid: C("#d9a877"), low: C("#ffdc9a"), fog: C("#f0bd86"), moon: C("#ffd9a0"), sky: C("#ffe2bd"), ground: C("#b98a5c") };
  // how each leg tints the night, and what a sandstorm does to it
  const MOODS = [NIGHT, { ...NIGHT, mid: C("#2a3d66"), low: C("#6d7590"), fog: C("#4d5672"), ground: C("#c07a50") }, { ...NIGHT, top: C("#142c52"), mid: C("#2a5078"), low: C("#7590a6"), fog: C("#647c92"), ground: C("#c89a64") }];
  const SAND = { top: C("#4a4340"), mid: C("#7d6950"), low: C("#94795a"), fog: C("#8c7355"), moon: C("#cdb894"), sky: C("#b8a488"), ground: C("#b98a58") }, THIN = .0066, THICK = .030;
  let mood = null, gale = 0, looks = {}, camp;
  let scene, sky, stars, moon, moonGlow, sun, dir, hemi, chunks = [], arch, archMat, archFlames, scouts, ridges, dawn = -1, near = false; const now = {}; for (const k in NIGHT) now[k] = NIGHT[k].clone();

  // ground height either side of the road; repeats every stretch so the joins never show
  function lift(x, z) {
    const a = Math.abs(x), w = z / LEN * Math.PI * 2, t = Math.max(0, Math.min(1, (a - 5) / 10)), s = Math.sign(x);
    return t * t * (.55 + .45 * Math.sin(w + s * 1.3 + x * .11) + .28 * Math.sin(w * 3 + x * .31)) + Math.max(0, a - 16) * .10;
  }
  function groundGeo(ravine) {
    const xs = [-44, -30, -21, -15, -11, -8, -6, -5]; for (let x = -4.4; x <= 4.41; x += .4) xs.push(+x.toFixed(2)); xs.push(5, 6, 8, 11, 15, 21, 30, 44);
    const R = rand(77), zs = ravine ? [0, 1.5, 3, 4.5, 6, 7.2, 7.8, 8.4, 9.6, 12, 16, 20, 24, 28, 30.4, 31.6, 32.2, 32.8, 34, 35.5, 37, 38.5, 40] : Array.from({ length: 27 }, (_, j) => j / 26 * LEN), nz = zs.length - 1, V = [], jit = []; const fall = (z) => { const e = Math.min(z - 7.8, 32.2 - z); return e <= 0 ? 0 : e < .7 ? -3.5 : e < 2 ? -11 : -15; };
    for (let j = 0; j <= nz; j++) for (let i = 0; i < xs.length; i++) { const q = j === nz ? jit[i] : [R() - .5, R() - .5, R()]; if (j === 0) jit[i] = q; V.push([xs[i], zs[j], q]); }
    const P = V.map(([x, z, q]) => {
      const w = z / LEN * Math.PI * 2, road = Math.abs(x) < 4.2; let y = lift(x, z), dark = 0;
      if (road) for (const l of [-2.3, 0, 2.3]) for (const s of [-.72, .72]) { const d = Math.abs(x - l - s - .06 * Math.sin(w * 2 + l)); if (d < .24) { y -= .035 * (1 - d / .24); dark = Math.max(dark, 1 - d / .24); } }
      const deep = ravine ? fall(z) : 0; if (deep) { y = lift(x, z) + deep * (.92 + q[2] * .16); dark = 0; }
      return { x: x + (road ? q[0] * .1 : q[0] * 1.2), y: y + q[2] * (road ? .025 : .16), z: -(z + (z === 0 || z === LEN ? 0 : q[1] * (ravine ? .25 : .8))), dark, deep, road: deep ? 0 : Math.max(0, Math.min(1, (4.5 - Math.abs(x) + .5 * Math.sin(w * 3 + x)) / 1.4)), sh: .9 + q[2] * .12 };
    });
    const n = xs.length, pos = [], uv = [], col = [], rd = [], put = (p) => { pos.push(p.x, p.y, p.z); uv.push(p.x / 8, p.z / 8); const k = p.sh * (1 - .46 * p.dark) * (p.deep ? Math.max(.07, .42 + p.deep * .026) : 1); col.push(k, k * .985, k * .96); rd.push(p.road); };
    for (let j = 0; j < nz; j++) for (let i = 0; i < n - 1; i++) { const a = P[j * n + i], b = P[j * n + i + 1], c = P[(j + 1) * n + i], d = P[(j + 1) * n + i + 1]; ((i + j) % 2 ? [a, b, c, b, d, c] : [a, b, d, a, d, c]).forEach(put); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("aRoad", new THREE.Float32BufferAttribute(rd, 1)); g.computeVertexNormals(); return g;
  }
  function groundMat() {
    const m = new THREE.MeshLambertMaterial({ map: FlightKit.mats.sand, vertexColors: true });
    m.onBeforeCompile = (s) => {
      s.uniforms.uDirt = { value: FlightKit.mats.dirt };
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aRoad; varying float vRoad;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRoad = aRoad;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uDirt; varying float vRoad;").replace("#include <map_fragment>", "vec4 sandC = texture2D(map, vMapUv); vec4 dirtC = texture2D(uDirt, vMapUv * 1.4); diffuseColor *= mix(sandC, mix(sandC, dirtC, .55) * vec4(1.06, 1.0, .94, 1.), smoothstep(0., 1., vRoad)); diffuseColor.rgb *= vec3(1.12, .97, .78);");
    };
    return m;
  }
  // a stretch of roadside, joined into one mesh, with a second one for what gives light (windows, a campfire)
  function sceneryGeo(look, seed) {
    const R = rand(seed * 7919 + 13), items = [], lit = [], K = (r, p, k) => FlightKit.part(r, p)[k || "clay"], q = new THREE.Quaternion(), E = new THREE.Euler();
    const put = (g, x, y, z, rot, s, sy, to) => (to || items).push({ g, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(E.set(0, rot, 0)).clone(), new THREE.Vector3(s, sy || Math.abs(s), Math.abs(s))) }), moved = (g, x) => { g.translate(-x, 0, 0); return g; }, half = Math.PI / 2;
    const wall = K("env_dry_stone_wall", "wall"), palm = K("env_palm_tree", "palm"), bush = [K("env_desert_bush", "bush_A"), moved(K("env_desert_bush", "bush_B"), 3)], cliff = [K("env_sandstone_cliff", "cliff_A"), moved(K("env_sandstone_cliff", "cliff_B"), 20)], jars = K("obstacle_terracotta_jars", "jars"), rock = K("obstacle_boulder", "boulder");
    const scrub = (s, n, x0, x1) => { for (let i = 0; i < n; i++) { const z = -R() * 40, x = s * (x0 + R() * (x1 - x0)); put(bush[R() < .5 ? 0 : 1], x, lift(x, -z) - .02, z, R() * 6, .8 + R() * .7); } }, stones = (s, n, x0, x1, big) => { for (let i = 0; i < n; i++) { const z = -R() * 40, x = s * (x0 + R() * (x1 - x0)); put(rock, x, lift(x, -z) - .08, z, R() * 6, .4 + R() * big); } };
    const fence = (s, z0, z1, gaps) => { for (let i = 0; i < 8; i++) { const z = i * 5 + 2.5; if (z < z0 || z > z1) continue; if (R() < gaps) { put(rock, s * (WALL + R() * .5), -.05, -z, R() * 6, .5 + R() * .3); continue; } put(wall, s * WALL, R() < .25 ? -.22 : 0, -z, half + (R() < .5 ? Math.PI : 0), 1.0); } };
    if (look === "hills") {
      const olive = K("env_olive_tree", "olive"), HA = [K("env_village_house", "house_A"), K("env_village_house", "windows_A", "glow")], HB = [moved(K("env_village_house", "house_B"), 12), moved(K("env_village_house", "windows_B", "glow"), 12)];
      for (const s of [-1, 1]) {
        fence(s, 0, 40, .16);
        for (let i = 0; i < 2; i++) { const z = -(10 + i * 20 + R() * 3), home = (i + seed + (s > 0 ? 1 : 0)) % 2 === 0; if (home) { const h = R() < .5 ? HA : HB, x = s * (9.4 + R() * 2.2), y = lift(x, -z) - .25, r = -s * half + (R() - .5) * .35, k = 1.05 + R() * .2; put(h[0], x, y, z, r, k); put(h[1], x, y, z, r, k, 0, lit); } else { const sc = .85 + R() * .4, x = s * (13.6 + R() * 4 + sc * 2.4); put(cliff[R() < .5 ? 0 : 1], x, lift(x, -z) - .4, z, -s * half + (R() - .5) * .5, sc, sc * (.7 + R() * .4)); } }
        for (let i = 0; i < 3; i++) { const z = -(3 + i * 13 + R() * 8), x = s * (6.1 + R() * 1.6); if ((i + seed) % 3) put(olive, x, lift(x, -z) - .05, z, R() * 6, .9 + R() * .35); else put(palm, x, lift(x, -z) - .05, z, R() * 6, .95 + R() * .4); }
        for (let i = 0; i < 4; i++) { const x = s * 17.5, z = -(i * 5 + 10 + seed * 4 % 9); put(wall, x, lift(x, -z) - .1, z, half, 1.0); }      // terraces on the hillside
        scrub(s, 6, 5.3, 11); stones(s, 2, 6, 11, .8); if (R() < .6) put(jars, s * 5.6, 0, -(4 + R() * 30), half, .9);
      }
    } else if (look === "canyon" || look === "bridge") {
      const W = [K("env_canyon_wall", "canyon_A"), moved(K("env_canyon_wall", "canyon_B"), 24)], gorge = look === "bridge";
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) { const z = -(5 + i * 10), mid = gorge && (i === 1 || i === 2), x = s * (mid ? 8.2 : 5.35 + R() * .7), k = (i + seed + (s > 0 ? 1 : 0)) % 2; put(W[k], x, -R() * .8, z, -s * half, 1, .95 + R() * .3); if (mid) put(W[1 - k], x, -13.2, z, -s * half, 1, 1.05); }
        if (!gorge) { stones(s, 6, 4.35, 5.0, .45); for (let i = 0; i < 3; i++) { const z = -R() * 40; put(bush[i % 2], s * (4.5 + R() * .4), 0, z, R() * 6, .5 + R() * .4); } }
      }
      if (gorge) put(K("env_rope_bridge", "bridge"), 0, 0, -20, 0, seed === 2 ? -1 : 1, 1);
    } else if (look === "desert") {
      const dune = K("env_dune", "dune");
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) { const z = -(7 + i * 13 + R() * 4), sc = .75 + R() * .4, x = s * (9.6 + sc * 3.4 + R() * 2); put(dune, x, lift(x, -z) - .55, z, half + (R() - .5) * .5 + (R() < .5 ? Math.PI : 0), sc, sc * (.6 + R() * .5)); }
        put(dune, s * (27 + R() * 5), .3, -(8 + R() * 24), half + (R() - .5) * .4, 1.8, 1.7 + R() * .6);
        stones(s, 7, 4.4, 5.1, .22); stones(s, 2, 6, 10, .6); scrub(s, 3, 5.2, 8.5); fence(s, seed * 9 % 26, seed * 9 % 26 + 7, .1); if (R() < .6) { const z = -R() * 38, x = s * (6 + R() * 2); put(palm, x, lift(x, -z) - .05, z, R() * 6, 1 + R() * .4); }
      }
    } else {      // a resting place: a tent, a well and a small fire beside the road, under the palms
      fence(-1, 0, 40, .2); fence(1, 24, 40, .1); put(K("env_rest_camp", "camp"), 6.9, .02, -9.2, -half + .5, 1.12); put(K("obstacle_campfire", "campfire"), 5.0, 0, -4.6, .4, .72); put(K("obstacle_campfire", "flame", "glow"), 5.0, 0, -4.6, .4, .72, 0, lit);
      for (const [x, z, k] of [[6.2, -19, 1.25], [10.4, -15, 1.4], [8.6, -3.2, 1.15], [-6.4, -9, 1.2], [-7.4, -17, 1.35], [-6.6, -31, 1.1], [7, -30, 1.2]]) put(palm, x, lift(x, -z) - .05, z, x * 3, k);
      for (const s of [-1, 1]) { scrub(s, 6, 6, 11); stones(s, 4, 6, 11, .7); for (let i = 0; i < 2; i++) { const z = -(10 + i * 20), x = s * (17 + R() * 3); put(cliff[i], x, lift(x, -z) - .4, z, -s * half, 1, .8); } }
    }
    return { clay: FlightKit.merge(items), glow: lit.length ? FlightKit.merge(lit) : null };
  }
  function skyDome() {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: now.top }, mid: { value: now.mid }, low: { value: now.low } },
      vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: "varying vec3 d; uniform vec3 top, mid, low; void main(){ float h = normalize(d).y; vec3 c = mix(low, mid, smoothstep(-.02, .22, h)); c = mix(c, top, smoothstep(.2, .62, h)); gl_FragColor = vec4(c, 1.); \n#include <colorspace_fragment>\n }" });
    return new THREE.Mesh(new THREE.SphereGeometry(210, 24, 16), m);
  }
  function starField() {
    const g = new THREE.OctahedronGeometry(1, 0), n = 260, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 1 } },
      vertexShader: "attribute float ph; uniform float t; varying float k; varying float f; void main(){ k = .62 + .38 * sin(t * (1. + ph) + ph * 40.); f = .75 + .25 * normal.x + .1 * normal.y; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position * (.75 + .25 * k), 1.); }",
      fragmentShader: "uniform float a; varying float k; varying float f; void main(){ gl_FragColor = vec4(vec3(1., .96, .86) * f, a * k); }" });
    const o = new THREE.InstancedMesh(g, m, n), R = rand(4242), M = new THREE.Matrix4(), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { const az = (R() - .5) * 2.4, el = .10 + R() * .85, r = 190, s = .28 + R() * R() * .85; M.makeScale(s * (i % 9 ? 1 : .8), s * (i % 9 ? 1 : 2), s); M.setPosition(Math.sin(az) * Math.cos(el) * r, Math.sin(el) * r, -Math.cos(az) * Math.cos(el) * r); o.setMatrixAt(i, M); ph[i] = R() * 2; }
    g.setAttribute("ph", new THREE.InstancedBufferAttribute(ph, 1)); o.frustumCulled = false; return o;
  }
  function moonMesh() {
    const g = new THREE.IcosahedronGeometry(8, 4).toNonIndexed(), p = g.attributes.position, c = [], R = rand(9); const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i += 3) { v.set(0, 0, 0); for (let k = 0; k < 3; k++) v.add(new THREE.Vector3().fromBufferAttribute(p, i + k)); v.divideScalar(24); const cr = Math.sin(v.x * 5 + 1) * Math.sin(v.y * 6 + 2) + .5 * Math.sin(v.x * 11 + v.y * 9), k = .97 - Math.max(0, cr - .35) * .22 - R() * .025; for (let q = 0; q < 3; q++) c.push(k, k * .985, k * .93); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true }));
  }
  const glowSprite = (inner, size) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: FlightKit.soft(inner, "rgba(0,0,0,0)"), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true })); s.scale.set(size, size, 1); return s; };
  function farHills() {
    const g = new THREE.Group(), R = rand(31);
    for (let l = 0; l < 2; l++) {
      const pos = [], n = 34, r = 185 - l * 25; let prev = null;
      for (let i = 0; i <= n; i++) { const a = -1.9 + 3.8 * i / n, h = (l ? 9 : 17) * (.35 + .65 * R()) * (Math.abs(a) < .13 ? .45 : 1), q = [Math.sin(a) * r, h, -Math.cos(a) * r]; if (prev) pos.push(prev[0], -8, prev[2], q[0], -8, q[2], q[0], q[1], q[2], prev[0], -8, prev[2], q[0], q[1], q[2], prev[0], prev[1], prev[2]); prev = q; }
      const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); const m = new THREE.Mesh(b, new THREE.MeshBasicMaterial({ fog: false, side: THREE.DoubleSide })); m.userData.k = l ? .80 : .93; m.renderOrder = -2 + l; g.add(m);
    }
    return g;
  }
  function init(sc) {
    scene = sc; scene.fog = new THREE.FogExp2(0xffffff, .0066); scene.fog.color = now.fog;
    sky = skyDome(); sky.renderOrder = -5; stars = starField(); stars.renderOrder = -4; moon = moonMesh(); moon.position.set(...MOON); moon.scale.setScalar(.6); moon.renderOrder = -3; moonGlow = glowSprite("rgba(190,214,240,.5)", 46); moonGlow.position.copy(moon.position); moonGlow.renderOrder = -4;
    sun = new THREE.Mesh(new THREE.IcosahedronGeometry(11, 2), new THREE.MeshBasicMaterial({ color: "#fff0c0", fog: false })); sun.position.set(0, -20, -175); sun.renderOrder = -3; const sg = glowSprite("rgba(255,214,140,.8)", 9); sun.add(sg); sg.scale.set(130, 130, 1); sun.visible = false;
    ridges = farHills(); scene.add(sky, stars, moonGlow, moon, sun, ridges);
    dir = new THREE.DirectionalLight(0xffffff, 2.5); dir.color = now.moon; dir.position.set(7, 14, 7); dir.target.position.set(0, 0, -9); dir.castShadow = true; const s = dir.shadow; s.mapSize.set(1024, 1024); s.camera.left = -12; s.camera.right = 12; s.camera.top = 16; s.camera.bottom = -14; s.camera.near = 1; s.camera.far = 50; s.bias = -.0006; s.normalBias = .03;
    hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.75); hemi.color = now.sky; hemi.groundColor = now.ground; scene.add(dir, dir.target, hemi);
    const flat = groundGeo(false), split = groundGeo(true), GM = groundMat(); looks = { hills: [1, 2, 3], canyon: [1, 2], desert: [1, 2, 3], bridge: [1, 2], rest: [1] }; for (const k in looks) looks[k] = looks[k].map((n) => Object.assign(sceneryGeo(k, n), { ground: k === "bridge" ? split : flat }));
    for (let i = 0; i < COUNT; i++) { const g = new THREE.Group(), a = new THREE.Mesh(flat, GM), b = new THREE.Mesh(looks.hills[i % 3].clay, FlightKit.mats.clay), c = new THREE.Mesh(looks.hills[0].glow, FlightKit.mats.glow); a.receiveShadow = true; b.receiveShadow = true; g.add(a, b, c); g.userData = { i, n: null, a, b, c }; scene.add(g); chunks.push(g); }
    camp = glowSprite("rgba(255,150,50,.75)", 5); camp.visible = false; scene.add(camp);
    // the border arch, with its braziers
    arch = new THREE.Group(); const A = FlightKit.part("env_egypt_border_arch", "arch"), F = FlightKit.part("env_egypt_border_arch", "flame"); archMat = FlightKit.mats.clay.clone(); archMat.emissive = C("#ffa04a"); archMat.emissiveMap = archMat.map; arch.add(new THREE.Mesh(A.clay, archMat)); archFlames = new THREE.Mesh(F.glow, FlightKit.mats.glow); arch.add(archFlames);
    for (const x of [-5.4, 5.4]) { const s1 = glowSprite("rgba(255,150,50,.75)", 7); s1.position.set(x, 2.4, 2.7); arch.add(s1); } arch.visible = false; scene.add(arch);
    // patrol torches far off along the ridge
    scouts = new THREE.Group(); for (let i = 0; i < 5; i++) { const s1 = glowSprite("rgba(255,150,60,1)", 1.7); s1.position.set(-27 - i * 2.1, 14.2 + (i % 2) * .5, -96 - i * 5); scouts.add(s1); } scene.add(scouts);
    setDawn(0);
  }
  // the sky and the light: the leg's own night, turned by the storm, then by the dawn
  function paint(k) {
    dawn = k; const e = k * k * (3 - 2 * k), w = gale * .92; for (const n in NIGHT) now[n].copy(mood[n]).lerp(SAND[n], w).lerp(DAWN[n], e); scene.fog.density = THIN + (THICK - THIN) * gale;
    stars.material.uniforms.a.value = (1 - e) * (1 - gale); stars.visible = e < .98 && gale < .98; moon.material.opacity = (1 - e * .8) * (1 - gale * .72); moonGlow.material.opacity = (1 - e) * (1 - gale * .5); sun.visible = e > .02; sun.position.y = -16 + e * 30; dir.intensity = (3.3 + e * .5) * (1 - gale * .35); hemi.intensity = 2.35 + e * .3; ridges.visible = gale < .8; ridges.children.forEach((m) => m.material.color.copy(now.fog).lerp(now.mid, .55).multiplyScalar(m.userData.k)); scouts.visible = e < .3 && gale < .3;
  }
  function setDawn(k) { if (!mood) { mood = {}; for (const n in NIGHT) mood[n] = NIGHT[n].clone(); } if (k !== dawn) paint(k); }
  // eases towards the country the cart is in; at once when a run starts
  let moodAt = 0; function weather(dist, dt, storm) { if (gate) return; const M = MOODS[FlightRoad.leg(dist)], f = dt ? Math.min(1, dt * .8) : 1, i = FlightRoad.leg(dist); if (i !== moodAt || !dt) { moodAt = i; moodT = 6; } if (storm === gale && moodT <= 0) return; moodT -= dt || 6; gale = storm; for (const n in NIGHT) mood[n].lerp(M[n], f); paint(dawn); } let moodT = 0;
  // the title's own country: the desert, just before dawn, with a great moon behind the gate of Egypt (see title.js)
  let gate = false, kept = null; const MOON = [25, 33, -170];
  function gateway(on) {
    if (on === gate) return; gate = on; for (const g of chunks) g.userData.n = null; const m = on ? [0, 37, -170] : MOON; moon.position.set(...m); moonGlow.position.set(...m); moon.scale.setScalar(on ? 2.6 : .6); moon.material.color.set(on ? "#e9dcc4" : "#ffffff"); moonGlow.scale.setScalar(on ? 148 : 46);
    if (on) { kept = { mood: {}, dawn, gale }; for (const n in NIGHT) { kept.mood[n] = mood[n].clone(); mood[n].copy(MOODS[2][n]); } gale = 0; paint(.17); hemi.intensity *= 1.15; scouts.visible = sun.visible = false; }
    else { for (const n in NIGHT) mood[n].copy(kept.mood[n]); gale = kept.gale; paint(kept.dawn); arch.position.y = 0; }
  }
  function dress(g, n) {
    const u = g.userData; u.n = n; const k = gate ? "desert" : FlightRoad.look(n), L = looks[k], v = L[k === "bridge" ? (FlightRoad.mirrored(n) ? 1 : 0) : ((n % L.length) + L.length) % L.length]; u.a.geometry = v.ground; u.b.geometry = v.clay; u.c.visible = !!v.glow; if (v.glow) u.c.geometry = v.glow; u.camp = k === "rest";
  }
  // dist: how far the cart has gone; archAt: where the arch stands, or null
  function update(dist, t, archAt) {
    for (const g of chunks) { g.position.z = -(((g.userData.i * LEN - dist + LEN + BACK) % (LEN * COUNT) + LEN * COUNT) % (LEN * COUNT) - LEN - BACK); const n = Math.round((dist - g.position.z) / LEN); if (n !== g.userData.n) dress(g, n); }
    camp.visible = false; for (const g of chunks) if (g.userData.camp) { camp.visible = true; camp.position.set(5.0, .75, g.position.z - 4.5); camp.material.opacity = .8 + .12 * Math.sin(t * 11); }
    if (near) for (const g of chunks) g.visible = g.position.z > -125;      // a slow device lays a shorter road
    stars.material.uniforms.t.value = t; arch.visible = gate || (archAt != null && archAt - dist > -30);
    // from the first step the arch glows on the horizon: far off it is drawn smaller at a fixed place, and grows into its true size
    if (gate) { arch.position.set(0, -1, -150); arch.scale.setScalar(3.5); archMat.emissiveIntensity = .75; for (const c of arch.children) if (c.isSprite) c.scale.setScalar(5 + .25 * Math.sin(t * 3 + c.position.x)); }
    else if (arch.visible) { const far = archAt - dist, near = Math.min(far, 150); arch.position.z = -near; archMat.emissiveIntensity = .9 * Math.max(0, Math.min(1, (near - 30) / 100)); arch.scale.setScalar(1 - .45 * Math.min(1, (far - near) / 900)); for (const c of arch.children) if (c.isSprite) c.scale.setScalar(7 + 5 * Math.max(0, Math.min(1, (near - 40) / 110))); }
    archFlames.scale.y = 1 + .06 * Math.sin(t * 11) + .04 * Math.sin(t * 17.3); for (let i = 0; i < scouts.children.length; i++) scouts.children[i].material.opacity = .7 + .3 * Math.sin(t * (5 + i) + i * 2);
  }
  return { init, update, gateway, weather, shorten(on) { near = on; }, setDawn, lift, glowSprite, get dir() { return dir; }, shapes() { const all = new Set(); for (const k in looks) for (const v of looks[k]) for (const g of [v.ground, v.clay, v.glow]) if (g) all.add(g); return [...all]; }, get dawn() { return dawn; }, LEN, COUNT };
})();
