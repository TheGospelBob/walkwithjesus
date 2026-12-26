// The Flight to Egypt: night sky, moonlight, and a road that is laid again and again from six 40-unit stretches.
const FlightWorld = (() => {
  const LEN = 40, COUNT = 6, WALL = 4.35, BACK = 24;
  const C = (h) => new THREE.Color(h), rand = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const NIGHT = { top: C("#10264a"), mid: C("#1f416b"), low: C("#587a98"), fog: C("#4f6a84"), moon: C("#B8D0E8"), sky: C("#a8b0c0"), ground: C("#b98455") };
  const DAWN = { top: C("#5f86a8"), mid: C("#d9a877"), low: C("#ffdc9a"), fog: C("#f0bd86"), moon: C("#ffd9a0"), sky: C("#ffe2bd"), ground: C("#b98a5c") };
  let scene, sky, stars, moon, moonGlow, sun, dir, hemi, chunks = [], arch, archMat, archFlames, scouts, ridges, dawn = -1, near = false; const now = {}; for (const k in NIGHT) now[k] = NIGHT[k].clone();

  // ground height either side of the road; repeats every stretch so the joins never show
  function lift(x, z) {
    const a = Math.abs(x), w = z / LEN * Math.PI * 2, t = Math.max(0, Math.min(1, (a - 5) / 10)), s = Math.sign(x);
    return t * t * (.55 + .45 * Math.sin(w + s * 1.3 + x * .11) + .28 * Math.sin(w * 3 + x * .31)) + Math.max(0, a - 16) * .10;
  }
  function groundGeo() {
    const xs = [-44, -30, -21, -15, -11, -8, -6, -5]; for (let x = -4.4; x <= 4.41; x += .4) xs.push(+x.toFixed(2)); xs.push(5, 6, 8, 11, 15, 21, 30, 44);
    const R = rand(77), nz = 26, V = [], jit = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i < xs.length; i++) { const q = j === nz ? jit[i] : [R() - .5, R() - .5, R()]; if (j === 0) jit[i] = q; V.push([xs[i], j / nz * LEN, q]); }
    const P = V.map(([x, z, q]) => {
      const w = z / LEN * Math.PI * 2, road = Math.abs(x) < 4.2; let y = lift(x, z), dark = 0;
      if (road) for (const l of [-2.3, 0, 2.3]) for (const s of [-.72, .72]) { const d = Math.abs(x - l - s - .06 * Math.sin(w * 2 + l)); if (d < .24) { y -= .035 * (1 - d / .24); dark = Math.max(dark, 1 - d / .24); } }
      return { x: x + (road ? q[0] * .1 : q[0] * 1.2), y: y + q[2] * (road ? .025 : .16), z: -(z + (z === 0 || z === LEN ? 0 : q[1] * .8)), dark, road: Math.max(0, Math.min(1, (4.5 - Math.abs(x) + .5 * Math.sin(w * 3 + x)) / 1.4)), sh: .9 + q[2] * .12 };
    });
    const n = xs.length, pos = [], uv = [], col = [], rd = [], put = (p) => { pos.push(p.x, p.y, p.z); uv.push(p.x / 8, p.z / 8); const k = p.sh * (1 - .46 * p.dark); col.push(k, k * .985, k * .96); rd.push(p.road); };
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
  // a stretch of roadside: broken walls, cliffs, palms, scrub and stones, joined into one mesh
  function sceneryGeo(seed) {
    const R = rand(seed * 7919 + 13), items = [], K = (r, p) => FlightKit.part(r, p).clay, q = new THREE.Quaternion(), E = new THREE.Euler();
    const put = (g, x, y, z, rot, s, sy, tint) => items.push({ g, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(E.set(0, rot, 0)).clone(), new THREE.Vector3(s, sy || s, Math.abs(s))), tint });
    const wall = K("env_dry_stone_wall", "wall"), palm = K("env_palm_tree", "palm"), bA = K("env_desert_bush", "bush_A"), bB = K("env_desert_bush", "bush_B"), cA = K("env_sandstone_cliff", "cliff_A"), cB = K("env_sandstone_cliff", "cliff_B"), jars = K("obstacle_terracotta_jars", "jars"), rock = K("obstacle_boulder", "boulder");
    bB.translate(-3, 0, 0); cB.translate(-20, 0, 0);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 8; i++) { if (R() < .16) { put(rock, s * (WALL + R() * .5), -.05, -(i * 5 + 2.5), R() * 6, .5 + R() * .3); continue; } const h = R(); put(wall, s * WALL, h < .25 ? -.22 : 0, -(i * 5 + 2.5), Math.PI / 2 + (R() < .5 ? Math.PI : 0), 1.0); }
      const cl = seed === 2 && s > 0 ? 1 : 2;
      for (let i = 0; i < cl; i++) { const z = -(10 + i * 20 + R() * 4), sc = .85 + R() * .45, x = s * (13.6 + R() * 4 + sc * 2.4); put(R() < .5 ? cA : cB, x, lift(x, -z) - .4, z, -s * Math.PI / 2 + (R() - .5) * .5, sc, sc * (.8 + R() * .5)); }
      for (let i = 0; i < 2; i++) { const z = -(5 + i * 20 + R() * 12), x = s * (6.1 + R() * 3.6); put(palm, x, lift(x, -z) - .05, z, R() * 6, .95 + R() * .45); }
      for (let i = 0; i < 7; i++) { const z = -R() * 40, x = s * (R() < .3 ? 3.75 - R() * .1 : 5.3 + R() * 6); put(R() < .5 ? bA : bB, x, lift(x, -z) - .02, z, R() * 6, Math.abs(x) < 4 ? .4 + R() * .15 : .8 + R() * .7); }
      for (let i = 0; i < 3; i++) { const z = -R() * 40, x = s * (6 + R() * 5); put(rock, x, lift(x, -z) - .08, z, R() * 6, .5 + R() * .9); }
      if (R() < .6) put(jars, s * 5.6, 0, -(4 + R() * 30), Math.PI / 2, .9);
    }
    return FlightKit.merge(items);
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
    sky = skyDome(); sky.renderOrder = -5; stars = starField(); stars.renderOrder = -4; moon = moonMesh(); moon.position.set(25, 33, -170); moon.scale.setScalar(.6); moon.renderOrder = -3; moonGlow = glowSprite("rgba(190,214,240,.5)", 46); moonGlow.position.copy(moon.position); moonGlow.renderOrder = -4;
    sun = new THREE.Mesh(new THREE.IcosahedronGeometry(11, 2), new THREE.MeshBasicMaterial({ color: "#fff0c0", fog: false })); sun.position.set(0, -20, -175); sun.renderOrder = -3; const sg = glowSprite("rgba(255,214,140,.8)", 9); sun.add(sg); sg.scale.set(130, 130, 1); sun.visible = false;
    ridges = farHills(); scene.add(sky, stars, moonGlow, moon, sun, ridges);
    dir = new THREE.DirectionalLight(0xffffff, 2.5); dir.color = now.moon; dir.position.set(7, 14, 7); dir.target.position.set(0, 0, -9); dir.castShadow = true; const s = dir.shadow; s.mapSize.set(1024, 1024); s.camera.left = -12; s.camera.right = 12; s.camera.top = 16; s.camera.bottom = -14; s.camera.near = 1; s.camera.far = 50; s.bias = -.0006; s.normalBias = .03;
    hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.75); hemi.color = now.sky; hemi.groundColor = now.ground; scene.add(dir, dir.target, hemi);
    const G = groundGeo(), GM = groundMat(), SG = [1, 2, 3].map(sceneryGeo);
    for (let i = 0; i < COUNT; i++) { const g = new THREE.Group(), a = new THREE.Mesh(G, GM), b = new THREE.Mesh(SG[i % 3], FlightKit.mats.clay); a.receiveShadow = true; b.receiveShadow = true; g.add(a, b); g.userData.i = i; scene.add(g); chunks.push(g); }
    // the border arch, with its braziers
    arch = new THREE.Group(); const A = FlightKit.part("env_egypt_border_arch", "arch"), F = FlightKit.part("env_egypt_border_arch", "flame"); archMat = FlightKit.mats.clay.clone(); archMat.emissive = C("#ffa04a"); archMat.emissiveMap = archMat.map; arch.add(new THREE.Mesh(A.clay, archMat)); archFlames = new THREE.Mesh(F.glow, FlightKit.mats.glow); arch.add(archFlames);
    for (const x of [-5.4, 5.4]) { const s1 = glowSprite("rgba(255,150,50,.75)", 7); s1.position.set(x, 2.4, 2.7); arch.add(s1); } arch.visible = false; scene.add(arch);
    // patrol torches far off along the ridge
    scouts = new THREE.Group(); for (let i = 0; i < 5; i++) { const s1 = glowSprite("rgba(255,150,60,1)", 1.7); s1.position.set(-27 - i * 2.1, 14.2 + (i % 2) * .5, -96 - i * 5); scouts.add(s1); } scene.add(scouts);
    setDawn(0);
  }
  function setDawn(k) { if (k === dawn) return; dawn = k; const e = k * k * (3 - 2 * k); for (const n in NIGHT) now[n].copy(NIGHT[n]).lerp(DAWN[n], e); stars.material.uniforms.a.value = 1 - e; stars.visible = e < .98; moon.material.opacity = 1 - e * .8; moonGlow.material.opacity = 1 - e; sun.visible = e > .02; sun.position.y = -16 + e * 30; dir.intensity = 3.3 + e * .5; hemi.intensity = 2.35 + e * .3; ridges.children.forEach((m) => m.material.color.copy(now.fog).lerp(now.mid, .55).multiplyScalar(m.userData.k)); scouts.visible = e < .3; }
  // dist: how far the cart has gone; archAt: where the arch stands, or null
  function update(dist, t, archAt) {
    for (const g of chunks) { g.position.z = -(((g.userData.i * LEN - dist + LEN + BACK) % (LEN * COUNT) + LEN * COUNT) % (LEN * COUNT) - LEN - BACK); }
    if (near) for (const g of chunks) g.visible = g.position.z > -125;      // a slow device lays a shorter road
    stars.material.uniforms.t.value = t; arch.visible = archAt != null && archAt - dist > -30;
    // from the first step the arch glows on the horizon: far off it is drawn smaller at a fixed place, and grows into its true size
    if (arch.visible) { const far = archAt - dist, near = Math.min(far, 150); arch.position.z = -near; archMat.emissiveIntensity = .9 * Math.max(0, Math.min(1, (near - 30) / 100)); arch.scale.setScalar(1 - .45 * Math.min(1, (far - near) / 900)); for (const c of arch.children) if (c.isSprite) c.scale.setScalar(7 + 5 * Math.max(0, Math.min(1, (near - 40) / 110))); }
    archFlames.scale.y = 1 + .06 * Math.sin(t * 11) + .04 * Math.sin(t * 17.3); for (let i = 0; i < scouts.children.length; i++) scouts.children[i].material.opacity = .7 + .3 * Math.sin(t * (5 + i) + i * 2);
  }
  return { init, update, shorten() { near = true; }, setDawn, lift, glowSprite, get dir() { return dir; }, get dawn() { return dawn; }, LEN, COUNT };
})();
