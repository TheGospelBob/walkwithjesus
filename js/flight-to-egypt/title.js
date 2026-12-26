// The Flight to Egypt: the title, "The Road Ahead" (Bobby's pick, 2026-12-26). Seen from behind the cart, a road of lamps and
// palms runs to the gate of Egypt under a great moon. Everything moves as a smooth function of time, and the camera only
// drifts. A tap on Story or Endless dissolves this road into the run's own while the camera glides to its place (game.js).
const FlightTitle = (() => {
  const SPEED = 2.3, ROW = 6.5, ROWS = 11, PALMS = 48; let group, lamps = [], palms = [], breeze = { value: 0 }, far = 0;
  // leaves lean with a slow breeze; the foot of the trunk stays where it stands
  function leaves() {
    const m = FlightKit.mats.clay.clone(); m.onBeforeCompile = (s) => { s.uniforms.uT = breeze; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat sw = .0055 * position.y * position.y; transformed.x += sw * (sin(uT * .9 + position.z * .35) + .4 * sin(uT * 1.7 + position.z * .6)); transformed.z += sw * .6 * sin(uT * .75 + position.x * .4);"); }; return m;
  }
  function init(scene) {
    group = new THREE.Group(); scene.add(group); const P = FlightKit.part, L = P("pickup_oil_lamp", "oil_lamp").clay, F = P("pickup_oil_lamp", "flame").glow, M = Object.assign(FlightKit.mats.clay.clone(), { emissive: new THREE.Color("#c07a18"), emissiveIntensity: .66 });
    for (let i = 0; i < ROWS * 2; i++) { const g = new THREE.Group(), s = FlightWorld.glowSprite("rgba(255,176,80,.6)", 1.9); s.position.y = .25; g.add(new THREE.Mesh(L, M), new THREE.Mesh(F, FlightKit.mats.glow), s); g.scale.setScalar(1.15); lamps.push(g); group.add(g); }
    const palm = P("env_palm_tree", "palm").clay, green = leaves(), q = new THREE.Quaternion(), E = new THREE.Euler();
    for (let n = 0; n < 2; n++) { const c = []; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = -(i * 8 + 3 + (s > 0 ? 3.5 : 0)), x = s * (5.7 + (i * 1.9 + n) % 2.2), k = 1.05 + ((i * 7 + n * 3) % 5) * .09; c.push({ g: palm, m: new THREE.Matrix4().compose(new THREE.Vector3(x, FlightWorld.lift(x, -z) - .05, z), q.setFromEuler(E.set(0, i * 2 + s, 0)).clone(), new THREE.Vector3(k, k, k)) }); } const m = new THREE.Mesh(FlightKit.merge(c), green); m.receiveShadow = true; group.add(m); palms.push(m); }
    group.visible = false;
  }
  // far: how far the title has travelled. It keeps its own count, so the road never jumps when a run begins
  function update(t, calm) {
    breeze.value = calm ? 0 : t; lamps.forEach((g, i) => { const r = i >> 1; g.position.set(i % 2 ? 3.1 : -3.1, .5 + (calm ? 0 : .06 * Math.sin(t * 1.5 + r)), (r * ROW + far) % (ROW * ROWS) - 66); g.rotation.y = calm ? r : t * .5 + r; });
    palms.forEach((g, i) => { g.position.z = (i * PALMS + far) % (PALMS * 2) - 40; });
  }
  // on a shorter screen (9:16) the view tips down a little, so the cart stays clear of the words
  const view = (cam, aim, t, calm, aspect) => { const short = Math.max(0, Math.min(1, (aspect - .46) / .1)); cam.set(calm ? 0 : .5 * Math.sin(t * Math.PI * 2 / 26), 5.2, 10.4); aim.set(0, -.5 - 1.7 * short, -14); };
  return { SPEED, init, update, view, go(d) { far += d; }, get far() { return far; }, set shown(v) { group.visible = v; } };
})();
