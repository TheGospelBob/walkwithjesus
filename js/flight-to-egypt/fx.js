// The Flight to Egypt: dust from the wheels, golden sparkles, and the patrol's torches. Fixed pools, nothing made while playing.
const FlightFX = (() => {
  const N = 84, K = 48; let dust, spark, torches = [], tg, di = 0, si = 0; const D = [], G = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Z = new THREE.Vector3();
  const mk = () => ({ a: 9, l: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, r: 0 });
  function init(scene) {
    dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: "#d9b88e", emissive: "#4a3825", flatShading: true, transparent: true, opacity: .94 }), N); spark = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: "#ffd77a", fog: false }), K);
    for (const o of [dust, spark]) { o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(o); } for (let i = 0; i < N; i++) D.push(mk()); for (let i = 0; i < K; i++) G.push(mk());
    const A = FlightKit.part("patrol_torch", "patrol_torch"), F = FlightKit.part("patrol_torch", "flame"); tg = new THREE.Group(); for (const [x, z, s] of [[-1, 0, 1], [1, .1, 1.04], [-.70, .8, .9]]) { const g = new THREE.Group(), f = new THREE.Mesh(F.glow, FlightKit.mats.glow); g.add(new THREE.Mesh(A.clay, FlightKit.mats.clay), f); const s1 = FlightWorld.glowSprite("rgba(255,140,50,.85)", 2.2); s1.position.y = 1.9; g.add(s1); g.userData = { x, z, f, s1 }; g.scale.setScalar(s * .8); tg.add(g); torches.push(g); } tg.visible = false; scene.add(tg);
  }
  function puff(x, y, z, n, big, back) { for (let i = 0; i < n; i++) { const p = D[di = (di + 1) % N]; p.a = 0; p.l = .38 + Math.random() * .34; p.x = x + (Math.random() - .5) * .3; p.y = y + .08; p.z = z + (Math.random() - .5) * .3; p.vx = (Math.random() - .5) * 1.5 * big; p.vy = (.7 + Math.random() * 1.2) * big; p.vz = back * (.35 + Math.random() * .3); p.s = (.055 + Math.random() * .075) * big; p.r = Math.random() * 6; } }
  function sparkle(x, y, z, n, sp) { for (let i = 0; i < n; i++) { const p = G[si = (si + 1) % K], a = Math.random() * 6.28, b = Math.random() * 2 - .6; p.a = 0; p.l = .35 + Math.random() * .4; p.x = x; p.y = y; p.z = z; p.vx = Math.cos(a) * sp; p.vy = b * sp + 1; p.vz = Math.sin(a) * sp; p.s = .05 + Math.random() * .06; p.r = Math.random() * 6; } }
  // the shield breaking: golden clay chips thrown out from all over the sphere
  function shatter(x, y, z) { for (let i = 0; i < 40; i++) { const p = G[si = (si + 1) % K], b = 1 - 2 * (i + .5) / 40, a = i * 2.4, r = Math.sqrt(1 - b * b), v = 2.2 + Math.random() * 2; p.a = 0; p.l = .5 + Math.random() * .4; p.x = x + Math.cos(a) * r * 1.5; p.y = y + b * 1.5; p.z = z + Math.sin(a) * r * 1.5; p.vx = Math.cos(a) * r * v; p.vy = b * v + .8; p.vz = Math.sin(a) * r * v; p.s = .07 + Math.random() * .08; p.r = a; } }
  function run(o, L, dt, grow) { let n = 0; for (const p of L) { if (p.a >= p.l) continue; p.a += dt * (grow && p.z > 2.6 ? 3 : 1); const k = Math.min(1, p.a / p.l); p.x += p.vx * dt; p.y = Math.max(.03, p.y + p.vy * dt); p.z += p.vz * dt; p.vy -= (grow ? 1.6 : 4) * dt; const s = p.s * (grow ? (.6 + 1.5 * k) * (1 - k * k * k) : 1 - k); P.set(p.x, p.y, p.z); E.set(p.r + k * 2, p.r, 0); Q.setFromEuler(E); Z.set(s, s * (grow ? .8 : 1.5), s); M.compose(P, Q, Z); o.setMatrixAt(n++, M); } o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = true; }
  // heat: 0 out of sight, 1 the scouts are close behind, 2 they have caught up
  function update(dt, t, heat, cam) {
    run(dust, D, dt, true); run(spark, G, dt, false); tg.visible = heat > .01; if (!tg.visible) return;
    const hw = Math.tan(cam.fov * Math.PI / 360) * cam.aspect; tg.position.copy(cam.position); tg.rotation.copy(cam.rotation); const d = 4.2;
    for (const g of torches) { const u = g.userData, e = Math.min(1, heat), more = Math.max(0, heat - 1), dd = d - u.z * .8; g.position.set(u.x * hw * dd * (.86 - .22 * more), -Math.tan(cam.fov * Math.PI / 360) * dd - 1.75 + e * (1.0 + .5 * more) + .05 * Math.sin(t * 7 + u.x * 3), -dd); g.rotation.z = -u.x * .14 + .03 * Math.sin(t * 5 + u.x); u.f.scale.set(1, 1 + .16 * Math.sin(t * 15 + u.x * 9), 1); u.s1.material.opacity = .75 + .25 * Math.sin(t * 17 + u.x * 5); }
  }
  return { init, puff, sparkle, shatter, update };
})();
