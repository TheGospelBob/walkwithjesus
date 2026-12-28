// Fleece to yarn and the spinning song (Mary's wool chore), Bobby's picks 2026-12-12.
//   Part 1 Pick it clean: move Mary's hand over the fleece (stick / arrows) and pluck out burrs and straw (A or X;
//          on a phone, tap them). Two are buried and only show when the hand passes near. A sun timer runs,
//          but running out only costs a star.
//   Part 2 The spinning song: a rhythm game in 3 verses. Beads slide along a band into Mary's fingers on the beat:
//          RT (run) flicks the spindle on the drum stroke, A (hop) drafts (hold the long ones), X (act) winds on.
//          Missing costs one of 7 "steady hands" (every 6 in a row wins one back); at none the thread breaks and the verse starts again.
//          Music is made in the browser from period instruments: tof frame drum, kinnor lyre, halil double pipe.
//          The tune itself is new (no melodies of the time survive).
// It draws its own small 3D room (the weaver's house) with the main renderer: vg-core renders api.stageScene
// instead of the village while it is set. Static cameras, cut between parts (Bobby gets motion sick from camera moves).
// Master level (2026-12-27, play(api, {master: true}), from the Nazareth Games board only): the full chart, a tighter beat, no second
// tries, a score, and a combo that dyes the yarn: each color is a band on the spindle. Mary's story keeps the gentle song.
// Historical: drop spindles with clay whorls, distaffs and warp-weighted looms with clay weights are known from
// Roman-era Galilee; Proverbs 31:13, 19. Picking burrs, the song and the scoring are game inventions.
const VGSpin = (() => {
  const W = 1280, H = 720;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let built = null, dbg = null;          // dbg: the running game's state, for tests

  // ---------------------------------------------------------------- the room, built once and kept
  function build() {
    if (built) return built;
    const scene = new THREE.Scene(); scene.background = new THREE.Color("#3a2a20"); scene.fog = new THREE.Fog("#3a2a20", 6, 12);
    const camera = new THREE.PerspectiveCamera(33, W / H, 0.05, 40); camera.position.set(0.5, 1.06, 3.6); camera.lookAt(0.12, 0.8, 0); camera.updateMatrixWorld();
    scene.add(new THREE.HemisphereLight("#fff1d8", "#6a4a34", 1.05));
    const key = new THREE.DirectionalLight("#ffe2b0", 2.3); key.position.set(-2.2, 3.4, 3.0); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -1 }); key.shadow.bias = -0.0004; key.shadow.radius = 4;
    scene.add(key); scene.add(key.target);
    const fill = new THREE.DirectionalLight("#b8c8ff", 0.45); fill.position.set(3, 2, 2); scene.add(fill);
    const wl = new THREE.PointLight("#ffd08a", 4, 4.5, 1.6); wl.position.set(-1.05, 1.45, -1.0); scene.add(wl);
    const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o });
    const mat = (k, f) => { try { return VG.mat(k); } catch (e) { return f; } };
    const woolTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); g.fillStyle = "#f3ece0"; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 500; i++) { g.fillStyle = ["rgba(150,120,90,.12)", "rgba(255,255,255,.5)", "rgba(200,180,150,.15)"][i % 3]; g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 0.6 + Math.random() * 3, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
    const M = {
      plaster: mat("plaster", std({ color: "#e6d3b2" })), floor: mat("floor", std({ color: "#a9835c" })), wood: mat("wood", std({ color: "#8a5e38" })), woodL: std({ map: mat("wood", std({})).map || null, color: "#d8b890" }),
      clay: mat("clay", std({ color: "#b8693e" })), clayL: mat("clayL", std({ color: "#cf8a58" })), clayD: std({ color: "#8a4a2a" }),
      wool: std({ map: woolTex, roughness: 1 }), yarn: mat("clothW", std({ color: "#fbf3e2" })), cloth: mat("clothR", std({ color: "#b85a3a" })), rope: mat("rope", std({ color: "#b89060" })),
      fiber: new THREE.MeshStandardMaterial({ color: "#fffaf0", roughness: 1, transparent: true, opacity: 0.6, depthWrite: false }),
      thread: std({ color: "#f6ecd8", roughness: 1 }), sky: new THREE.MeshBasicMaterial({ color: "#ffe9bc", fog: false }),
      glow: new THREE.MeshBasicMaterial({ color: "#ffd878", transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
    };
    const box = (w, h, d, m, x, y, z, p = scene) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; p.add(k); return k; };
    const cyl = (rt, rb, h, m, x, y, z, seg = 16, p = scene) => { const k = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; p.add(k); return k; };
    const ball = (r, m, x, y, z, p = scene, sx = 1, sy = 1, sz = 1) => { const k = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); k.position.set(x, y, z); k.scale.set(sx, sy, sz); k.castShadow = k.receiveShadow = true; p.add(k); return k; };
    let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    // floor, back wall with a window, side wall, beams
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), M.floor); fl.rotation.x = -Math.PI / 2; fl.position.z = 1; fl.receiveShadow = true; scene.add(fl);
    const z = -1.5, t = 0.3;
    box(1.05, 3, t, M.plaster, -2.2, 1.5, z); box(4.2, 3, t, M.plaster, 0.65, 1.5, z);
    box(0.8, 1.0, t, M.plaster, -1.28, 0.5, z); box(0.8, 1.2, t, M.plaster, -1.28, 2.4, z);
    box(0.9, 0.08, 0.42, M.woodL, -1.28, 1.0, z + 0.06); box(0.9, 0.1, 0.36, M.wood, -1.28, 1.82, z + 0.02);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.2), M.sky); sky.position.set(-1.28, 1.4, z - 0.4); scene.add(sky);
    const hill = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std({ color: "#a8b070", fog: false })); hill.position.set(-1.0, 0.95, z - 0.35); hill.scale.set(1, 0.4, 0.1); scene.add(hill);
    box(3, 3, t, M.plaster, -2.6, 1.5, 0).rotation.y = Math.PI / 2;
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 2.4), M.glow); shaft.position.set(-1.1, 0.75, -0.75); shaft.rotation.set(-1.0, 0.25, 0); scene.add(shaft);
    for (let i = 0; i < 4; i++) box(0.16, 0.16, 3.5, M.wood, -1.6 + i * 1.1, 2.55, 0);
    // warp-weighted loom: uprights, beam, woven cloth, warp threads, clay loom weights
    const L = new THREE.Group(); L.position.set(1.55, 0, -1.08); L.rotation.y = -0.18; scene.add(L);
    box(0.09, 2.0, 0.09, M.wood, -0.62, 1.0, 0, L); box(0.09, 2.0, 0.09, M.wood, 0.62, 1.0, 0, L); box(1.42, 0.1, 0.12, M.wood, 0, 1.92, 0.02, L);
    box(1.1, 0.62, 0.025, M.cloth, 0, 1.55, 0.03, L); box(1.2, 0.05, 0.05, M.wood, 0, 1.0, 0.08, L);
    for (let i = 0; i < 26; i++) box(0.006, 0.9, 0.006, M.thread, -0.53 + i * 0.0424, 0.8, 0.03 + (i % 2) * 0.03, L);
    for (let i = 0; i < 9; i++) { const tw = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.022, 8, 14), M.clay); tw.position.set(-0.48 + i * 0.12, 0.32 + (i % 2) * 0.05, 0.05); tw.castShadow = true; L.add(tw); }
    // wool basket, water jar, stool
    cyl(0.26, 0.2, 0.26, M.rope, -1.25, 0.13, 0.15); for (let i = 0; i < 9; i++) ball(0.09, M.wool, -1.25 + (rnd() - 0.5) * 0.3, 0.27 + rnd() * 0.06, 0.15 + (rnd() - 0.5) * 0.3);
    const pts = []; for (let i = 0; i <= 12; i++) { const k = i / 12; pts.push(new THREE.Vector2(0.02 + Math.sin(k * Math.PI * 0.95) * 0.2 + (k > 0.85 ? 0.04 : 0), k * 0.62)); }
    const jar = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), M.clayL); jar.position.set(-1.85, 0, -0.9); jar.castShadow = true; scene.add(jar);
    box(0.42, 0.06, 0.42, M.woodL, -0.95, 0.42, -0.6); for (const [x, zz] of [[-1.12, -0.77], [-0.78, -0.77], [-1.12, -0.43], [-0.78, -0.43]]) box(0.05, 0.4, 0.05, M.wood, x, 0.2, zz);
    // the spindle: shaft, cop of yarn, clay whorl with notches, hook
    const S = { group: new THREE.Group(), inner: new THREE.Group() }; scene.add(S.group); S.inner.scale.setScalar(1.45); S.group.add(S.inner);
    cyl(0.009, 0.007, 0.34, M.woodL, 0, -0.17, 0, 8, S.inner);
    S.cop = ball(0.03, M.yarn, 0, -0.17, 0, S.inner, 1, 2.6, 1);
    S.whorl = new THREE.Group(); S.inner.add(S.whorl); S.whorl.position.y = -0.3;
    cyl(0.06, 0.066, 0.026, M.clay, 0, 0, 0, 22, S.whorl);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; box(0.012, 0.03, 0.012, M.clayD, Math.cos(a) * 0.05, 0.001, Math.sin(a) * 0.05, S.whorl); }
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.002, 6, 10, Math.PI * 1.5), M.thread); hook.position.y = 0.005; S.inner.add(hook);
    // the distaff with its cloud of wool
    const distaff = new THREE.Group(); scene.add(distaff);
    cyl(0.013, 0.016, 1.15, M.wood, 0, 0.575, 0, 8, distaff);
    sd = 5; for (let i = 0; i < 16; i++) { const a = rnd() * 7, r = rnd() * 0.07; ball(0.055 + rnd() * 0.03, M.wool, Math.cos(a) * r, 1.07 + rnd() * 0.17, Math.sin(a) * r, distaff, 1, 1.15, 1); }
    const floorGlow = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), M.glow.clone()); floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.y = 0.006; scene.add(floorGlow);
    // the fleece table (part 1), off to the side at x = 10
    const T = { group: new THREE.Group(), burrs: [] }; T.group.position.set(10, 0, 0); scene.add(T.group);
    { const g = T.group;
      const tf = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), M.floor); tf.rotation.x = -Math.PI / 2; tf.receiveShadow = true; g.add(tf);
      box(1.5, 0.08, 0.95, M.wood, 0, 0.4, 0, g); for (const [x, zz] of [[-0.66, -0.4], [0.66, -0.4], [-0.66, 0.4], [0.66, 0.4]]) box(0.07, 0.4, 0.07, M.wood, x, 0.2, zz, g);
      box(1.15, 0.012, 0.72, M.cloth, 0, 0.45, 0.02, g);
      sd = 11;
      const lump = new THREE.SphereGeometry(1, 12, 8);
      const fleece = new THREE.InstancedMesh(lump, M.wool, 300), o3 = new THREE.Object3D();          // one draw call for the whole fleece (phones)
      for (let i = 0; i < 300; i++) { const a = rnd() * 7, r = Math.sqrt(rnd()), x = Math.cos(a) * r * 0.46, zz = Math.sin(a) * r * 0.27, q = 0.028 + rnd() * 0.026; o3.position.set(x, 0.47 + (1 - r) * 0.06 + rnd() * 0.025, zz + 0.02); o3.scale.set(q * 1.15, q * 0.85, q * 1.1); o3.updateMatrix(); fleece.setMatrixAt(i, o3.matrix); }
      fleece.castShadow = fleece.receiveShadow = true; g.add(fleece);
      const spiky = new THREE.IcosahedronGeometry(0.03, 1), pa = spiky.attributes.position; for (let i = 0; i < pa.count; i++) if (i % 3 === 0) { pa.setXYZ(i, pa.getX(i) * 1.55, pa.getY(i) * 1.55, pa.getZ(i) * 1.55); } spiky.computeVertexNormals();
      [[-0.3, 0.06], [-0.12, -0.15], [0.05, 0.12], [0.22, -0.05], [0.36, 0.1], [-0.38, -0.08], [0.12, -0.2], [-0.05, 0.0]].forEach(([x, zz], i) => {
        const kind = i === 3 || i === 6 ? "straw" : "burr";
        const m = kind === "burr" ? new THREE.Mesh(spiky, std({ color: "#6a5a22", flatShading: true, roughness: 0.7 })) : new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6), std({ color: "#d8b86a" }));
        if (kind === "straw") m.rotation.set(Math.PI / 2, 0, 0.8 + i); m.castShadow = true; g.add(m);
        T.burrs.push({ m, kind, hidden: i === 1 || i === 7, x, z: zz + 0.02 });
      });
      const bp = []; for (let i = 0; i <= 8; i++) { const k = i / 8; bp.push(new THREE.Vector2(0.05 + Math.sin(k * Math.PI / 2) * 0.1, k * 0.07)); }
      const bowl = new THREE.Mesh(new THREE.LatheGeometry(bp, 18), M.clayL); bowl.position.set(0.6, 0.44, 0.28); bowl.castShadow = true; g.add(bowl);
      const skin = std({ color: "#e6b088" }), hd = new THREE.Group();
      box(0.09, 0.03, 0.1, skin, 0, 0, 0, hd); for (let i = 0; i < 4; i++) box(0.019, 0.026, 0.06, skin, -0.034 + i * 0.023, -0.004, -0.075, hd); box(0.024, 0.026, 0.05, skin, 0.06, -0.004, -0.02, hd).rotation.y = -0.6;
      const sl = cyl(0.05, 0.055, 0.06, std({ color: "#4a5f8f" }), 0, 0.01, 0.08, 12, hd); sl.rotation.x = Math.PI / 2;
      hd.scale.setScalar(0.75); g.add(hd); T.hand = hd;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.035, 0.05, 24), new THREE.MeshBasicMaterial({ color: "#ffe9a0", transparent: true, opacity: 0.9, depthWrite: false })); ring.rotation.x = -Math.PI / 2; g.add(ring); T.ring = ring;
    }
    const camT = new THREE.PerspectiveCamera(33, W / H, 0.05, 40); camT.position.set(10.05, 1.62, 1.18); camT.lookAt(10, 0.42, -0.02); camT.updateMatrixWorld();
    built = { scene, camera, camT, T, M, S, distaff, floorGlow, cyl, ball, fiber: null, yarn: null, lumps: [] };
    return built;
  }

  // ---------------------------------------------------------------- figures
  function figureFor(e, h) {
    if (!e || !e.fig || typeof Figures === "undefined" || !Figures.ready(e.fig)) return null;
    try { return Figures.character(e.fig, { height: h, tint: e.tintFor ? e.tintFor(e.look) : e.tint, hero: e.kind === "player" }); } catch (err) { return null; }
  }
  const handPos = new THREE.Vector3(), _v = new THREE.Vector3();
  function poseMary(B, c, dt, o) {
    const A = c.arms;
    A[0].rotation.set(-0.7, 0, 0.1); c.fore[0].rotation.set(-0.9 + (o.pinch || 0) * 0.1, 0, 0);
    A[1].rotation.set(-0.3 - (o.draw || 0) * 0.12, 0, 0); c.fore[1].rotation.set(-1.3 + (o.draw || 0) * 0.15, 0, 0);
    c.head.rotation.set(0.32, 0, -0.18);
    Figures.animate(c, { speed: 0, dt });
    (c.bones["hand.L"] || c.bones.handL).getWorldPosition(handPos); handPos.y -= 0.03; handPos.z += 0.04;
    const hr = new THREE.Vector3(); (c.bones["hand.R"] || c.bones.handR).getWorldPosition(hr);
    const top = new THREE.Vector3(-0.62, 1.5, 0.05), dir = top.clone().sub(hr).normalize();
    B.distaff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); B.distaff.position.copy(hr).addScaledVector(dir, -0.62); B.distaff.updateMatrixWorld();
  }
  // the thread and the drawn-out wool: lasting pieces that are moved and stretched between two points, never built anew
  const UP = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
  function span(m, a, b) { m.position.copy(a).add(b).multiplyScalar(0.5); _d.copy(b).sub(a); const L = Math.max(1e-4, _d.length()); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(L)); m.visible = true; }
  function tube(B, m, a, b, r) { if (!m) { m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 6, 1, true), B.M.thread); m.castShadow = true; B.scene.add(m); } span(m, a, b); return m; }
  function cone(B, m, a, b, r0, r1) {
    if (!m) { m = new THREE.Mesh(new THREE.BufferGeometry(), B.M.fiber); m.userData.g = {}; B.scene.add(m); }
    m.geometry = m.userData.g[r1] || (m.userData.g[r1] = new THREE.CylinderGeometry(r1, r0, 1, 10, 1, true)); span(m, a, b); return m;
  }

  // ---------------------------------------------------------------- prompts that match the device
  function dev() { const d = Input.device(); return d === "pad" ? (Input.padType() === "ps" ? "ps" : Input.padType() === "switch" ? "switch" : "xbox") : d === "touch" ? "touch" : "kbd"; }
  const GL = {
    xbox: { move: ["L", "#4a4038", "stick"], hop: ["A", "#3f9a3a"], act: ["X", "#2f6fd1"], run: ["RT", "#3b3631", "trig"], pause: ["Menu", "#3b3631", "trig"] },
    ps: { move: ["L", "#4a4038", "stick"], hop: ["✕", "#5a7ad8"], act: ["□", "#c070b0"], run: ["R2", "#3b3631", "trig"], pause: ["Options", "#3b3631", "trig"] },
    switch: { move: ["L", "#4a4038", "stick"], hop: ["B", "#3a3a3a"], act: ["Y", "#3a3a3a"], run: ["ZR", "#3b3631", "trig"], pause: ["+", "#3a3a3a"] },
    kbd: { move: ["Arrows", 0, "key"], hop: ["Space", 0, "key"], act: ["E", 0, "key"], run: ["Shift", 0, "key"], pause: ["Esc", 0, "key"] },
  };
  const ICON = { run: "🌀", hop: "✋", act: "🧶", pause: "✕", move: "👆" };
  function gl(b, big) {
    const d = dev();
    if (d === "touch") return `<span class="vs-g touch${big ? " big" : ""}">${ICON[b]}</span>`;
    const [t, c, cls] = GL[d][b];
    return `<span class="vs-g${cls ? " " + cls : ""}${big ? " big" : ""}"${c ? ` style="--c:${c}"` : ""}>${t}</span>`;
  }
  let css = false;
  function addCss() {
    if (css) return; css = true;
    const st = document.createElement("style");
    st.textContent = `
body.vg-spinning #village-screen > :not(canvas.vg-gl):not(.vs-root){visibility:hidden!important}
body.vg-spinning #tc{display:none!important}
body.vg-spinning #village-screen canvas.vg-gl.painted{filter:none}
.vs-root{position:absolute;left:calc(50% - 480px);top:calc(50% - 270px);width:1280px;height:720px;transform:scale(.75);transform-origin:0 0;pointer-events:none;z-index:40;color:#4a2e1a;font:700 15px Nunito,sans-serif}
.vs-root .clay{background:linear-gradient(#f7ecd4,#e9d6ae);border:2px solid #b0814e;box-shadow:0 3px 0 #8a5e36,0 6px 14px rgba(0,0,0,.3);color:#4a2e1a}
.vs-root .abs{position:absolute}
.vs-title{left:22px;top:18px;padding:8px 18px 8px 14px;border-radius:18px;display:flex;gap:12px;align-items:center}
.vs-title .ic{font-size:30px;line-height:1}.vs-title h1{margin:0;font:400 25px 'Lilita One',Nunito,sans-serif;letter-spacing:.4px;color:#5a3418}
.vs-title small{display:block;font:800 12.5px Nunito,sans-serif;color:#8a5e36}
.vs-steps{left:22px;top:92px;display:flex;gap:6px}
.vs-step{padding:5px 12px 5px 6px;border-radius:999px;font:900 14px Nunito,sans-serif;display:flex;gap:6px;align-items:center;opacity:.55}
.vs-step i{font-style:normal;display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#c9a777;color:#fff;font-size:13px}
.vs-step.on{opacity:1;transform:scale(1.06);background:linear-gradient(#fff4d8,#f1d996)}.vs-step.on i{background:#b07a1e}.vs-step.done{opacity:.9}.vs-step.done i{background:#5e9a46}
.vs-pips{right:22px;top:18px;padding:7px 14px;border-radius:999px;display:flex;gap:10px;align-items:center;font:900 15px Nunito,sans-serif}
.vs-pip{width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff,#e8dcc4 60%,#cbb894);box-shadow:inset 0 -2px 0 rgba(120,90,60,.35);opacity:.3}.vs-pip.on{opacity:1}
.vs-chip{padding:6px 14px 6px 6px;border-radius:999px;display:flex;gap:8px;align-items:center;font:900 17px Nunito,sans-serif;white-space:nowrap}
.vs-chip.warn{background:linear-gradient(#ffe4c8,#f3b98a);border-color:#b0562e;box-shadow:0 3px 0 #7a3a1e,0 6px 14px rgba(0,0,0,.3)}
.vs-help{left:22px;bottom:18px;padding:8px 18px;border-radius:999px;font:800 17px Nunito,sans-serif;display:flex;gap:14px;align-items:center;white-space:nowrap}
.vs-help span{display:flex;gap:6px;align-items:center}
.vs-say{padding:14px 22px;border-radius:18px;font:800 16px/1.4 Nunito,sans-serif;text-align:center;transform:translate(-50%,-50%)}
.vs-pop{font:400 34px 'Lilita One',Nunito,sans-serif;color:#fff4d0;text-shadow:0 3px 0 #8a5e36,0 0 14px rgba(0,0,0,.4);white-space:nowrap}
.vs-pop.bad{color:#ffd0b8;text-shadow:0 3px 0 #8a2e1e,0 0 14px rgba(0,0,0,.4)}
.vs-g{display:inline-grid;place-items:center;min-width:34px;height:34px;padding:0 8px;border-radius:17px;font:900 18px Nunito,sans-serif;color:#fff;background:radial-gradient(circle at 38% 30%,rgba(255,255,255,.55),rgba(255,255,255,0) 45%),var(--c,#666);box-shadow:inset 0 -3px 0 rgba(0,0,0,.28),0 2px 0 rgba(0,0,0,.25);text-shadow:0 1px 0 rgba(0,0,0,.35);flex:none}
.vs-g.big{min-width:46px;height:46px;border-radius:23px;font-size:24px}.vs-g.trig{border-radius:10px 10px 14px 14px;min-width:44px;font-size:15px}
.vs-g.key{border-radius:8px;color:#4a2e1a;text-shadow:none;--c:#f4ead8;border:2px solid #b8a080;font-size:15px;min-width:38px}
.vs-g.touch{--c:#c58a4c;border:3px solid #fff3d6}.vs-g.stick{border-radius:50%}
.vs-tap{position:absolute;inset:-180px -320px;pointer-events:auto}
.vs-ring{position:absolute;transform:translate(-50%,-50%)}
.vs-ring .vs-g.key{--c:#6a4428;color:#fff6dc;border-color:#3a2414}
.vs-tb{position:absolute;width:118px;height:118px;border-radius:50%;pointer-events:auto;display:grid;place-items:center;text-align:center;background:radial-gradient(circle at 38% 30%,#fbf1dc,#e2c592);border:3px solid #b0814e;box-shadow:0 4px 0 #8a5e36,0 8px 16px rgba(0,0,0,.35);font:900 15px Nunito,sans-serif;color:#4a2e1a;touch-action:none;-webkit-user-select:none;user-select:none}
.vs-tb.on{transform:translateY(3px);box-shadow:0 1px 0 #8a5e36,0 4px 10px rgba(0,0,0,.35)}
.vs-tb b{display:block;font-size:40px;line-height:1.05}
.vs-tuft{width:26px;height:20px;border-radius:12px 12px 10px 10px;background:radial-gradient(circle at 35% 35%,#fff,#e6dccb 70%);box-shadow:inset 0 -2px 0 rgba(120,90,60,.3)}.vs-tuft.off{opacity:.22}
.vs-combo{right:22px;top:74px;padding:4px 14px;border-radius:999px;font:400 22px 'Lilita One',Nunito,sans-serif;color:#5a3418}
.vs-score{right:22px;top:118px;padding:4px 8px 4px 18px;border-radius:999px;display:flex;gap:10px;align-items:center;font:400 30px 'Lilita One',Nunito,sans-serif;color:#5a3418}.vs-score b{font-weight:400}
.vs-score .mul{font-size:22px;color:#fff;background:#b9a27c;border-radius:999px;padding:3px 13px}.vs-score .mul.on{background:var(--d)}
.vs-dyes{left:22px;top:136px;padding:6px 16px 6px 10px;border-radius:999px;display:flex;gap:6px;align-items:center;font:800 14px Nunito,sans-serif}.vs-dyes i{width:20px;height:20px;border-radius:50%;background:var(--d);opacity:.25;box-shadow:inset 0 -2px 0 rgba(0,0,0,.25)}.vs-dyes i.got{opacity:1;box-shadow:inset 0 -2px 0 rgba(0,0,0,.25),0 0 0 2px #fff4d0}.vs-dyes span{margin-left:6px}
.vs-x{right:22px;bottom:18px;padding:6px 14px 6px 6px;border-radius:999px;display:flex;gap:8px;align-items:center;font:800 14px Nunito,sans-serif;opacity:.85}
.vs-x.tap{pointer-events:auto;cursor:pointer}
`;
    document.head.appendChild(st);
  }
  function ringSVG(r, arcs, needle, w = 13) {
    const a0 = -Math.PI * 1.25, sw = Math.PI * 1.5, s = r * 2 + 30, c = s / 2;
    const P = (u, rr) => [c + Math.cos(a0 + sw * u) * rr, c + Math.sin(a0 + sw * u) * rr];
    const arc = (u0, u1, rr) => { const [x0, y0] = P(u0, rr), [x1, y1] = P(u1, rr); return `M${x0} ${y0} A${rr} ${rr} 0 ${sw * (u1 - u0) > Math.PI ? 1 : 0} 1 ${x1} ${y1}`; };
    let g = `<svg width="${s}" height="${s}" style="overflow:visible"><path d="${arc(0, 1, r)}" stroke="#8a5e36" stroke-width="${w + 7}" fill="none" stroke-linecap="round" transform="translate(0,3)"/><path d="${arc(0, 1, r)}" stroke="#f1e2c2" stroke-width="${w + 6}" fill="none" stroke-linecap="round"/>`;
    for (const [u0, u1, col] of arcs) g += `<path d="${arc(u0, u1, r)}" stroke="${col}" stroke-width="${w}" fill="none"/>`;
    const [x, y] = P(needle, r + w * 0.9), [x2, y2] = P(needle, r - w * 1.1);
    return g + `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="#4a2e1a" stroke-width="7" stroke-linecap="round"/><line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="#fff6dc" stroke-width="3.5" stroke-linecap="round"/></svg>`;
  }

  // ---------------------------------------------------------------- the spinning song (Web Audio, period instruments)
  // Instruments of first-century Judea and Galilee: the tof (hand frame drum), the kinnor (small lyre) and the halil
  // (reed pipe, often played as a pair: one tune, one drone). The tune and rhythm are new: no melodies of the time survive.
  // Bobby's own "Spinning song" (data/audio/music/spinning-song.mp3, cut to 62 s with a fade). 105 BPM; the notes below
  // were placed on its beats by onset analysis: run (RT) on the downbeat of every other bar, hop (A) on the strong
  // drum/pluck hits (sparser in verse 1, eighth notes later), two held drafts in verses 2 and 3, act (X) to wind on
  // at the end of each verse. Times are seconds into the file. Verses: 8 bars each after a 2-bar intro.
  // EASIER (Bobby 2026-12-12 "a little too hard"): play a thinned chart: drum (RT), wind-on (X) and long holds stay; the A taps keep only
  // whole beats, at least ~1 beat apart. The full chart stays in SONG for a later "hard" option.
  const HANDS = 7, WIN = 0.3, PERFECT = 0.09;
  // Master: every note, judged closer, and an early press counts as a miss (so drumming on the button doesn't work)
  const MASTER = { hands: 6, win: 0.135, perfect: 0.055, early: 0.2, back: 10, hold: 0.75 };
  // the dyes: madder, weld, woad, weld over woad, and purple (the costliest of all)
  const DYES = [{ at: 10, name: "Madder red", c: "#b8402c" }, { at: 25, name: "Weld gold", c: "#dca42c" }, { at: 45, name: "Woad blue", c: "#3f6aa8" }, { at: 70, name: "Olive green", c: "#6f8f3a" }, { at: 100, name: "Purple", c: "#7a3a86" }];
  const tierOf = (combo) => DYES.filter((d) => combo >= d.at).length;
  const thinNotes = (all) => { const out = []; let last = -9; for (const n of all) { const onBeat = Math.abs(((n.t - SONG.first) / SONG.beat) - Math.round((n.t - SONG.first) / SONG.beat)) < 0.1; if (n.b === "hop" && !n.hold && (!onBeat || n.t - last < 0.55)) continue; if (n.t - last < 0.5) continue; out.push(n); last = n.t + (n.hold || 0); } return out; };
  const SONG = {"bpm":105,"beat":0.5714,"first":0.385,"verses":[[4.9562,23.241],[23.241,41.5258],[41.5258,59.8106]],"end":59.8106,"notes":[{"t":4.9562,"b":"run"},{"t":5.5276,"b":"hop"},{"t":6.099,"b":"hop"},{"t":6.6704,"b":"hop"},{"t":7.2418,"b":"hop"},{"t":8.3846,"b":"hop"},{"t":8.956,"b":"hop"},{"t":9.5274,"b":"run"},{"t":10.6702,"b":"hop"},{"t":11.2416,"b":"hop"},{"t":11.813,"b":"hop"},{"t":12.9558,"b":"hop"},{"t":13.5272,"b":"hop"},{"t":14.0986,"b":"run"},{"t":15.2414,"b":"hop"},{"t":15.8128,"b":"hop"},{"t":16.3842,"b":"hop"},{"t":18.0984,"b":"hop"},{"t":18.6698,"b":"run"},{"t":19.8126,"b":"hop"},{"t":20.384,"b":"hop"},{"t":20.9554,"b":"hop"},{"t":22.0982,"b":"hop"},{"t":22.6696,"b":"act"},{"t":23.241,"b":"run"},{"t":23.5267,"b":"hop"},{"t":23.8124,"b":"hop"},{"t":24.0981,"b":"hop"},{"t":24.3838,"b":"hop"},{"t":24.9552,"b":"hop"},{"t":25.5266,"b":"hop"},{"t":25.8123,"b":"hop"},{"t":26.098,"b":"hop"},{"t":26.3837,"b":"hop"},{"t":26.6694,"b":"hop"},{"t":27.2408,"b":"hop"},{"t":27.8122,"b":"run"},{"t":28.0979,"b":"hop"},{"t":28.3836,"b":"hop"},{"t":28.6693,"b":"hop"},{"t":28.955,"b":"hop"},{"t":29.5264,"b":"hop"},{"t":30.0978,"b":"hop"},{"t":30.3835,"b":"hop"},{"t":30.6692,"b":"hop"},{"t":30.9549,"b":"hop"},{"t":31.2406,"b":"hop","hold":0.8571},{"t":32.3834,"b":"run"},{"t":32.6691,"b":"hop"},{"t":32.9548,"b":"hop"},{"t":33.2405,"b":"hop"},{"t":33.5262,"b":"hop"},{"t":33.8119,"b":"hop"},{"t":34.0976,"b":"hop"},{"t":34.669,"b":"hop"},{"t":34.9547,"b":"hop"},{"t":35.2404,"b":"hop"},{"t":35.5261,"b":"hop"},{"t":35.8118,"b":"hop"},{"t":36.3832,"b":"hop"},{"t":36.9546,"b":"run"},{"t":37.2403,"b":"hop"},{"t":37.526,"b":"hop"},{"t":37.8117,"b":"hop"},{"t":38.0974,"b":"hop","hold":0.8571},{"t":39.2402,"b":"hop"},{"t":39.5259,"b":"hop"},{"t":39.8116,"b":"hop"},{"t":40.383,"b":"hop"},{"t":40.9544,"b":"act"},{"t":41.5258,"b":"run"},{"t":41.8115,"b":"hop"},{"t":42.0972,"b":"hop"},{"t":42.3829,"b":"hop"},{"t":42.6686,"b":"hop"},{"t":42.9543,"b":"hop"},{"t":43.24,"b":"hop"},{"t":43.8114,"b":"hop"},{"t":44.0971,"b":"hop"},{"t":44.3828,"b":"hop"},{"t":44.6685,"b":"hop"},{"t":44.9542,"b":"hop"},{"t":45.2399,"b":"hop"},{"t":45.5256,"b":"hop"},{"t":46.097,"b":"run"},{"t":46.3827,"b":"hop"},{"t":46.6684,"b":"hop"},{"t":46.9541,"b":"hop"},{"t":47.2398,"b":"hop"},{"t":47.5255,"b":"hop"},{"t":47.8112,"b":"hop"},{"t":48.3826,"b":"hop"},{"t":48.6683,"b":"hop"},{"t":48.954,"b":"hop"},{"t":49.2397,"b":"hop"},{"t":49.5254,"b":"hop","hold":0.8571},{"t":50.6682,"b":"run"},{"t":50.9539,"b":"hop"},{"t":51.2396,"b":"hop"},{"t":51.5253,"b":"hop"},{"t":51.811,"b":"hop"},{"t":52.0967,"b":"hop"},{"t":52.3824,"b":"hop"},{"t":52.9538,"b":"hop"},{"t":53.2395,"b":"hop"},{"t":53.5252,"b":"hop"},{"t":53.8109,"b":"hop"},{"t":54.0966,"b":"hop"},{"t":54.668,"b":"hop"},{"t":54.9537,"b":"hop"},{"t":55.2394,"b":"run"},{"t":55.5251,"b":"hop"},{"t":55.8108,"b":"hop"},{"t":56.0965,"b":"hop"},{"t":56.3822,"b":"hop","hold":0.8571},{"t":57.525,"b":"hop"},{"t":57.8107,"b":"hop"},{"t":58.0964,"b":"hop"},{"t":58.3821,"b":"hop"},{"t":58.6678,"b":"hop"},{"t":59.2392,"b":"act"}]};
  const SONG_URL = "data/audio/music/spinning-song.mp3";
  let songBuf = null, songLoad = null;
  function loadSong() {
    if (songBuf || songLoad) return songLoad;
    const ac = Sound.ctx && Sound.ctx(); if (!ac) return null;
    songLoad = fetch(SONG_URL + "?v=" + (window.WWJ_BUILD || "")).then((r) => r.arrayBuffer()).then((ab) => new Promise((res, rej) => ac.decodeAudioData(ab, res, rej))).then((buf) => (songBuf = buf)).catch(() => { songLoad = null; });
    return songLoad;
  }
  let NOISE = null;
  function voices(ac, out) {
    if (!NOISE || NOISE.sampleRate !== ac.sampleRate) { NOISE = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const env = (g, t, a, peak, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    return {
      // kinnor: a plucked gut-string lyre, soft and bright, ringing out
      kinnor(t, m, v = 0.16, ring = 1.1) {
        const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(800, t + 0.4);
        const g = ac.createGain(); env(g, t, 0.003, v, ring); f.connect(g).connect(out);
        for (const [type, mul, lv] of [["triangle", 1, 1], ["sine", 2, 0.35]]) { const o = ac.createOscillator(), og = ac.createGain(); o.type = type; o.frequency.value = hz(m) * mul; og.gain.value = lv; o.connect(og).connect(f); o.start(t); o.stop(t + ring + 0.1); }
      },
      // halil: a reed pipe, two slightly unequal pipes and a gentle vibrato
      halil(t, m, dur, v = 0.05) {
        const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = Math.min(2400, hz(m) * 2.2); f.Q.value = 0.9;
        const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.06); g.gain.setValueAtTime(v, t + Math.max(0.07, dur - 0.08)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);
        const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 5.3; lg.gain.value = 7; lfo.connect(lg);
        for (const det of [-6, 6]) { const o = ac.createOscillator(); o.type = "square"; o.frequency.value = hz(m); o.detune.value = det; lg.connect(o.detune); o.connect(f); o.start(t); o.stop(t + dur + 0.1); }
        lfo.start(t); lfo.stop(t + dur + 0.1); f.connect(g).connect(out);
      },
      // tof: the low centre stroke (dum) and the rim (tek)
      dum(t, v = 0.5) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.15); env(g, t, 0.003, v, 0.3); o.connect(g).connect(out); o.start(t); o.stop(t + 0.4); },
      tek(t, v = 0.2, f0 = 2600) { const s = ac.createBufferSource(); s.buffer = NOISE; const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = f0; f.Q.value = 2; const g = ac.createGain(); env(g, t, 0.002, v, 0.07); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + 0.12); },
      clap(t, v = 0.18) { for (const dt of [0, 0.012]) { const s = ac.createBufferSource(); s.buffer = NOISE; const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1100; f.Q.value = 1.2; const g = ac.createGain(); env(g, t + dt, 0.002, v, 0.09); s.connect(f).connect(g).connect(out); s.start(t + dt); s.stop(t + dt + 0.15); } },
    };
  }
  // play the song from `from` seconds; the returned clock reads song time
  function songStart(from) {
    const ac = Sound.ctx && Sound.ctx(); if (!ac || ac.state !== "running" || !songBuf) return null;
    const out = ac.createGain(); out.gain.value = 0.95 * Math.max(0.25, Sound.musicVol()); out.connect(ac.destination);
    const src = ac.createBufferSource(); src.buffer = songBuf; src.connect(out);
    const when = ac.currentTime + 0.12; src.start(when, Math.max(0, from));
    return { ac, out, src, t0: when - Math.max(0, from), lat: ac.outputLatency || ac.baseLatency || 0 };
  }
  function songStop(a, fast) { if (!a) return; const { ac, out, src } = a; try { src.stop(ac.currentTime + (fast ? 0.1 : 0.6)); } catch (e) { /* */ } out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(0, ac.currentTime, fast ? 0.03 : 0.25); setTimeout(() => out.disconnect(), 1500); }
  let hitN = 0;
  function hitSound(btn, good) {
    const ac = Sound.ctx && Sound.ctx(); if (!ac || ac.state !== "running") return;
    const out = ac.createGain(); out.gain.value = 0.8 * Math.max(0.25, Sound.musicVol()); out.connect(ac.destination);
    const V = voices(ac, out), t = ac.currentTime;
    if (!good) { V.dum(t, 0.25); setTimeout(() => out.disconnect(), 800); return; }
    if (btn === "run") V.dum(t, 0.3); else if (btn === "act") { V.tek(t, 0.12, 4200); V.tek(t + 0.07, 0.1, 5200); } else V.tek(t, 0.07, 3600 + (hitN++ % 3) * 600);
    setTimeout(() => out.disconnect(), 2000);
  }

  // ---------------------------------------------------------------- the mini game
  async function play(api, o = {}) {
    const B = build(), master = !!o.master, hands0 = master ? MASTER.hands : HANDS, win = master ? MASTER.win : WIN, perfect = master ? MASTER.perfect : PERFECT; addCss();
    const T = B.T, p = api.player;
    const mary = figureFor(p, 1.6) || (Figures.ready("mary") ? Figures.character("mary", { height: 1.6, hero: true }) : null);
    if (!mary) return null;
    mary.group.position.set(0, 0, 0.12); B.scene.add(mary.group);
    const we = api.ents.find((e) => e.name === "Weaver"), weaver = figureFor(we, 1.52);
    if (weaver) { weaver.group.position.set(1.85, 0, -0.75); weaver.group.rotation.y = weaver.turn = Math.PI - 0.5; B.scene.add(weaver.group); }
    T.burrs.forEach((b) => { b.got = false; b.fly = 0; b.m.visible = true; b.m.position.set(b.x, b.hidden ? 0.5 : 0.565, b.z); });
    B.S.cop.scale.set(0.6, 2.6, 0.6); dyeBands(B, 0, 0.6); B.M.thread.color.set("#f6ecd8");
    // HUD layer over the stage; touch buttons and a tap layer on a phone
    const root = document.createElement("div"); root.className = "vs-root"; api.ui.screen.appendChild(root);
    const hud = document.createElement("div"); root.appendChild(hud);
    const tb = document.createElement("div"); root.appendChild(tb);
    const touch = { hop: 0, quit: 0 }, tPress = { pinch: 0, run: 0, hop: 0, act: 0, quit: 0 }; let tap = null;
    const s = { part: 1, t: 0, hx: -0.3, hz: 0.2, got: 0, time: 35, doneT: 0, rot: 0, endT: 0, vi: 0, notes: [], song: null, pt0: 0, wait: 0, hands: hands0, handsMax: hands0, master, score: 0, colors: 0, broke: false, off: false, combo: 0, best: 0, hits: 0, total: 0, spinV: 0.2, cop: 0, copV: 0 };
    const clock = () => s.song ? s.song.ac.currentTime - s.song.t0 - s.song.lat : performance.now() / 1000 - s.pt0;
    loadSong();
    // start (or restart) the song at a verse: one bar early, so its own music counts you in
    function startVerse() {
      const v0 = s.vi ? SONG.verses[s.vi][0] - 4 * SONG.beat : 0;
      s.notes = (master ? SONG.notes : thinNotes(SONG.notes)).map((n) => ({ btn: n.b, t: n.t, holdT: n.hold || 0, hold: !!n.hold, judged: n.t < SONG.verses[s.vi][0] - 0.05 ? 1 : 0, hit: 0 }));
      songStop(s.song, true); s.song = songStart(v0); s.pt0 = performance.now() / 1000 + 0.12 - v0;
    }
    let tbKey = null; dbg = { s, T, clock: () => clock() };
    function buildTouch() {
      const d = dev(), k = d + s.part; if (k === tbKey) return; tbKey = k; tb.innerHTML = "";
      if (d !== "touch") return;
      if (s.part === 1) {
        // on a phone the hand follows your finger: tap a burr to pluck it
        const el = document.createElement("div"); el.className = "vs-tap"; tb.appendChild(el);
        el.addEventListener("pointerdown", (e) => { const r = api.ui.screen.getBoundingClientRect(); tap = { x: (e.clientX - r.left) / r.width * 2 - 1, y: -((e.clientY - r.top) / r.height * 2 - 1) }; });
      } else {
        [["run", "🌀", "Flick", 352, 560], ["hop", "✋", "Draft", 206, 498], ["act", "🧶", "Wind on", 60, 560]].forEach(([n, ic, lb, r, y]) => {
          const el = document.createElement("div"); el.className = "vs-tb"; el.style.right = r + "px"; el.style.top = y - 60 + "px";
          el.innerHTML = `<div><b>${ic}</b>${lb}</div>`;
          el.addEventListener("pointerdown", (e) => { e.preventDefault(); tPress[n] = 1; if (n in pressAt) pressAt[n] = performance.now(); if (n === "hop") touch.hop = 1; el.classList.add("on"); });
          const up = () => { if (n === "hop") touch.hop = 0; el.classList.remove("on"); };
          el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.addEventListener("pointerleave", up);
          tb.appendChild(el);
        });
      }
      const x = document.createElement("div"); x.className = "abs clay vs-x tap"; x.innerHTML = `${gl("pause")} stop`; x.addEventListener("pointerdown", () => { tPress.quit = 1; }); tb.appendChild(x);
    }
    // when a key or touch button went down (a slow frame shouldn't make a good press late); pads are read per frame
    const pressAt = { run: 0, hop: 0, act: 0 }, KEYMAP = { Shift: "run", l: "run", L: "run", " ": "hop", z: "hop", Z: "hop", k: "hop", K: "hop", e: "act", E: "act", Enter: "act", x: "act", X: "act", j: "act", J: "act" };
    const onKey = (e) => { const n = KEYMAP[e.key]; if (n && !e.repeat) pressAt[n] = performance.now(); };
    document.addEventListener("keydown", onKey, true);
    document.body.classList.add("vg-spinning");
    api.lock(true); api.mgInput = true; Input.clear();
    api.stageScene = { scene: B.scene, camera: master ? B.camera : B.camT };
    if (master) { s.part = 2; s.got = 8; Sound.holdMusic && Sound.holdMusic(true); }          // the wool is already clean: straight to the song
    const pops = [];
    const scr = (v, cam) => { api.fitLens(cam); api.toFrame(_v.copy(v).project(cam)); return [(_v.x + 1) / 2 * W, (1 - _v.y) / 2 * H]; };
    const pop = (text, xy, dx, dy, bad) => { pops.push({ text, x: xy[0] + dx, y: xy[1] + dy, t: 0, bad }); };
    const near = () => { let best = null, bd = 0.05; for (const b of T.burrs) { if (b.got || (b.hidden && b.m.position.y < 0.54)) continue; const d = Math.hypot(b.x - s.hx, b.z - s.hz); if (d < bd) { bd = d; best = b; } } return best; };
    const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.565), hit = new THREE.Vector3();
    let quit = false;
    const slip = (text) => { s.combo = 0; s.hands--; pop(text, scr(handPos, B.camera), -40, -80, true); hitSound("", false); if (master) B.M.thread.color.set("#f6ecd8"); Input.rumble && Input.rumble("deny"); };
    try {
      for (;;) {
        const dt = (await api.frame()) || 1 / 30;
        if (!VG.isRunning()) { quit = true; break; }
        buildTouch();
        s.t += dt;
        const hopP = Input.pressed("hop") || tPress.hop, actP = Input.pressed("act") || tPress.act; Input.pressed("jump");
        const flickP = Input.pressed("run") || tPress.run, draftP = hopP, windP = actP, pinchP = hopP || actP || tPress.pinch;
        const draftHeld = Input.held("hop") || Input.held("jump") || touch.hop, quitP = Input.pressed("pause") || tPress.quit;
        tPress.pinch = tPress.run = tPress.hop = tPress.act = tPress.quit = 0;
        if (quitP && !s.endT) { quit = true; break; }
        if (weaver) { const k = Math.sin(performance.now() / 700) * 0.1; weaver.arms[0].rotation.set(-1.3 + k, 0, 0.2); weaver.arms[1].rotation.set(-1.4 - k, 0, -0.2); Figures.animate(weaver, { speed: 0, dt }); }
        if (s.part === 1) {
          // ---- part 1: pick the fleece clean
          const a = Input.axis();
          s.hx = clamp(s.hx + a.x * dt * 0.42, -0.5, 0.5); s.hz = clamp(s.hz + a.y * dt * 0.42, -0.3, 0.32);
          let tapped = null;
          if (tap) { ray.setFromCamera(tap, B.camT); if (ray.ray.intersectPlane(plane, hit)) { s.hx = clamp(hit.x - 10, -0.5, 0.5); s.hz = clamp(hit.z, -0.3, 0.32); for (const b of T.burrs) if (b.hidden && !b.got && Math.hypot(b.x - s.hx, b.z - s.hz) < 0.12) b.m.position.y = 0.565; tapped = near(); } tap = null; }
          if (!s.doneT) s.time = Math.max(0, s.time - dt);
          for (const b of T.burrs) if (b.hidden && !b.got && Math.hypot(b.x - s.hx, b.z - s.hz) < 0.12) b.m.position.y += (0.565 - b.m.position.y) * Math.min(1, dt * 4);
          const nb = tapped || near();
          const handXY = scr(T.hand.getWorldPosition(new THREE.Vector3()), B.camT);
          if ((pinchP || tapped) && nb) { nb.got = true; nb.fly = 0.001; s.got++; pop(nb.kind === "burr" ? "Burr out!" : "Straw out!", scr(nb.m.getWorldPosition(new THREE.Vector3()), B.camT), 0, -40); Sound.sfx("catch"); Input.rumble && Input.rumble("tap"); }
          else if (pinchP) { pop("Just wool here", handXY, 0, -50, true); Sound.sfx("step"); }
          for (const b of T.burrs) if (b.fly > 0 && b.fly < 1) { b.fly = Math.min(1, b.fly + dt * 1.6); const k = b.fly; b.m.position.set(b.x + (0.6 - b.x) * k, 0.56 + Math.sin(k * Math.PI) * 0.25 - k * 0.05, b.z + (0.28 - b.z) * k); if (k >= 1) b.m.visible = false; }
          if (s.got >= T.burrs.length && !s.doneT) { s.doneT = s.t; Sound.sfx("chime"); pop("Clean as snow!", [W / 2, 200], 0, 0); }
          if (s.doneT && s.t - s.doneT > 1.4) { s.part = 2; s.t = 0; api.stageScene.camera = B.camera; Sound.holdMusic && Sound.holdMusic(true); }
          T.hand.position.set(s.hx + 0.005, 0.61 + (pinchP ? -0.03 : 0), s.hz + 0.075);
          T.ring.position.set(s.hx, 0.575, s.hz);
          T.burrs.forEach((b) => { const on = b === nb; b.m.material.emissive.set(on ? "#c08a20" : "#000000"); b.m.material.emissiveIntensity = on ? 0.6 + Math.sin(s.t * 10) * 0.3 : 0; });
          T.ring.material.color.set(nb ? "#ffe070" : "#fff4d8");
          VG.paint(hud, hudPick(s, nb, handXY) + "\x01" + drawPops(pops, dt));
        } else {
          // ---- part 2: the spinning song
          if (!s.started) { if (!songBuf && songLoad && s.t < 3) { /* still decoding the song: wait a moment */ } else { s.started = true; startVerse(); } }
          const ct = s.started ? clock() : -9, b = SONG.beat;
          if (s.wait) { s.wait -= dt; if (s.wait <= 0) { s.wait = 0; startVerse(); } }
          else if (!s.endT && s.started) {
            const press = { run: flickP, hop: draftP, act: windP };
            if (dbg.auto) for (const n of s.notes) if (!n.judged && ct >= n.t && (dbg.auto !== 2 || n.t % 5 > 0.6)) { press[n.btn] = true; pressAt[n.btn] = performance.now() - (ct - n.t) * 1000; }          // test autoplay (2: misses some)
            for (const k in press) {
              if (!press[k]) continue;
              const lag = pressAt[k] && performance.now() - pressAt[k] < 300 ? (performance.now() - pressAt[k]) / 1000 : 0, tp = ct - lag; pressAt[k] = 0;
              let best = null, bd = win;
              for (const n of s.notes) if (!n.judged && n.btn === k && Math.abs(tp - n.t) < bd) { bd = Math.abs(tp - n.t); best = n; }
              if (!best) {
                // Master: too early on the next stroke is a slip
                const e = master && s.notes.find((n) => !n.judged && n.t > tp && n.t - tp <= MASTER.early);
                if (e) { e.judged = 1; s.total++; slip("Too early"); }
                continue;
              }
              best.judged = 1; s.total++;
              const q = bd < perfect ? 2 : 1, at2 = scr(handPos, B.camera);
              best.hit = 1; s.hits++; s.combo++; s.best = Math.max(s.best, s.combo);
              if (s.combo % (master ? MASTER.back : 6) === 0 && s.hands < hands0) s.hands++;
              s.spinV = Math.min(1, s.spinV + (k === "run" ? 0.8 : 0.25)); s.cop += k === "act" ? 0.05 : 0.012;
              if (master) {
                const tr = tierOf(s.combo), d = DYES[tr - 1]; s.score += (q === 2 ? 100 : 60) * (1 + tr);
                if (d && s.combo === d.at) { if (tr > s.colors) s.colors = tr; pop(`${d.name}! ×${1 + tr}`, [W / 2 + 60, 200], 0, 0); Sound.sfx("chime"); Input.rumble && Input.rumble("pickup"); }
                B.M.thread.color.set(d ? d.c : "#f6ecd8");
              }
              pop(q === 2 ? "Even!" : "Good", at2, -40, -80); hitSound(k, true); if (k === "run" && Input.rumble) Input.rumble("tap");
            }
            for (const n of s.notes) {
              if (!n.judged && ct - n.t > win) { n.judged = 1; s.total++; slip("Missed"); }
              if (n.hold && n.hit && !n.let && ct < n.t + n.holdT) { if (draftHeld || dbg.auto) s.cop += dt * 0.012; else if (ct > n.t + 0.12 && ct < n.t + n.holdT * (master ? MASTER.hold : 0.6)) { n.let = true; if (master) slip("Hold it longer"); else pop("Hold it longer", scr(handPos, B.camera), -40, -80, true); } }
            }
            if (s.hands <= 0 && master) { songStop(s.song, true); s.broke = true; s.endT = 0.001; pop("The thread broke!", [W / 2, 260], 0, 0, true); Sound.sfx("denied"); }
            else if (s.hands <= 0) { songStop(s.song, true); s.song = null; s.wait = 1.8; s.hands = hands0; s.combo = 0; s.cop = s.copV; pop("The thread broke! Sing that verse again", [W / 2, 260], 0, 0, true); Sound.sfx("denied"); }
            else if (s.vi < 2 && ct > SONG.verses[s.vi][1] - 0.05) { s.vi++; s.copV = s.cop; pop(`Verse ${s.vi + 1}`, [W / 2, 250], 0, 0); }
            else if (ct > SONG.end + 0.3) { s.endT = 0.001; Sound.sfx("chime"); s.vi = 3; }
          } else if (s.endT) { s.endT += dt; if (s.endT > (master ? 1.9 : 3.4) || (s.endT > 1.2 && (draftP || windP || flickP))) break; }
          s.spinV = Math.max(0.15, s.spinV - dt * 0.25);
          poseMary(B, mary, dt, { pinch: draftHeld ? 1 : 0, draw: draftHeld ? 0.5 : 0 });
          const top = handPos.clone(); top.y -= 0.22 + Math.min(0.26, s.cop * 0.18);
          B.S.group.position.copy(top); s.rot += s.spinV * dt * 32; B.S.group.rotation.set(0.02, s.rot, 0.01);
          const cop = Math.min(1.9, 0.6 + s.cop * 1.1); B.S.cop.scale.set(cop, 2.6 + Math.min(1, cop) * 0.4, cop); if (master) dyeBands(B, s.colors, cop);
          const src = new THREE.Vector3(0.035, 1.02, 0.07).applyMatrix4(B.distaff.matrixWorld), f = handPos.clone().add(new THREE.Vector3(-0.07, 0.03, 0.02));
          B.fiber = cone(B, B.fiber, src, f, 0.024, draftHeld ? 0.006 : 0.01);
          B.yarn = tube(B, B.yarn, handPos, top, 0.0035);
          B.floorGlow.visible = false;
          VG.paint(hud, hudSong(s, ct, b) + "\x01" + drawPops(pops, dt));
        }
      }
    } finally {
      document.removeEventListener("keydown", onKey, true);
      songStop(s.song, true); s.song = null; Sound.holdMusic && Sound.holdMusic(false);
      api.stageScene = null; hud.innerHTML = ""; root.remove();
      B.lumps.forEach((m) => B.scene.remove(m)); B.lumps.length = 0;
      document.body.classList.remove("vg-spinning");
      B.scene.remove(mary.group); if (weaver) B.scene.remove(weaver.group);
      api.mgInput = false; Input.clear(); api.lock(false);
    }
    if (quit) return null;
    return { stars: songStars(s), hits: s.hits, total: s.total, picked: s.got, master, score: s.score, best: s.best, colors: s.colors, broke: s.broke };
  }

  // the dyed yarn wound on so far: one band of color for each combo reached
  function dyeBands(B, n, cop) {
    if (!B.bands) B.bands = DYES.map((d, i) => { const m = B.cyl(1, 1, 0.021, new THREE.MeshStandardMaterial({ map: B.M.yarn.map || null, color: d.c, roughness: 1 }), 0, -0.216 + i * 0.023, 0, 18, B.S.inner); return m; });
    const hh = 0.03 * (2.6 + Math.min(1, cop) * 0.4);
    B.bands.forEach((m, i) => { m.visible = i < n; const dy = (m.position.y + 0.17) / hh, r = 0.03 * cop * Math.sqrt(Math.max(0.05, 1 - dy * dy)) + 0.003; m.scale.set(r, 1, r); });
  }
  function drawPops(pops, dt) {
    let h = "";
    for (let i = pops.length - 1; i >= 0; i--) { const q = pops[i]; q.t += dt; if (q.t > 1.1) { pops.splice(i, 1); continue; } const k = q.t / 1.1; h += `<div class="abs vs-pop${q.bad ? " bad" : ""}" style="left:${q.x}px;top:${q.y - k * 40}px;opacity:${1 - k * k};transform:translate(-50%,-50%) scale(${1 + (1 - Math.min(1, q.t * 6)) * 0.4})">${q.text}</div>`; }
    return h;
  }
  const at = (x, y, cls, html, tf = "translate(-50%,-50%)") => `<div class="abs ${cls}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;transform:${tf}">${html}</div>`;
  const pulse = () => 1 + Math.sin(performance.now() / 120) * 0.05;
  function head(part) {
    return `<div class="abs clay vs-title"><span class="ic">🐑</span><div><h1>From fleece to yarn</h1><small>“She seeketh wool, and flax” · Proverbs 31:13</small></div></div>`
      + `<div class="abs vs-steps">${["Pick it clean", "Spin it even"].map((n, i) => `<div class="vs-step clay ${i + 1 === part ? "on" : i + 1 < part ? "done" : ""}"><i>${i + 1 < part ? "✓" : i + 1}</i>${n}</div>`).join("")}</div>`;
  }
  function hudPick(s, nb, [x, y]) {
    const touch = dev() === "touch";
    let h = head(1);
    h += "\x01" + `<div class="abs clay vs-pips" style="gap:8px"><span>🌰</span><span>${s.got} / 8 picked</span><span style="margin-left:8px${s.time < 8 ? ";color:#b0401e" : ""}">☀️ ${Math.ceil(s.time)}s</span></div>`;
    if (!s.doneT) {
      if (nb) h += "\x01" + at(x + 80, y - 30, "clay vs-chip", `${gl("hop", 1)} ${touch ? "Tap again to pluck" : "Pluck the " + nb.kind}`, `translate(0,-50%) scale(${pulse()})`);
      else h += "\x01" + at(x + 80, y - 30, "clay vs-chip", touch ? `${gl("move", 1)} Tap a burr or straw` : `${gl("move", 1)} Feel through the wool`, "translate(0,-50%)");
    }
    h += "\x01" + (touch ? `<div class="abs clay vs-help"><span>${gl("move")} tap burrs and straw to pluck them</span><span style="opacity:.75">two hide deep in the fleece</span></div>`
      : `<div class="abs clay vs-help"><span>${gl("move")} move your hand</span><span>${gl("hop")} pluck burrs and straw</span><span style="opacity:.75">two hide deep in the fleece</span></div>`);
    if (!touch) h += "\x01" + `<div class="abs clay vs-x">${gl("pause")} stop</div>`;
    return h;
  }
  const LEAD = 2.2;
  function hudSong(s, ct, b) {
    const touch = dev() === "touch";
    let h = `<div class="abs clay vs-title"><span class="ic">🎶</span><div><h1>The spinning song${s.master ? ": Master" : ""}</h1><small>Spin to the beat · Proverbs 31:19</small></div></div>`
      + `<div class="abs vs-steps">${s.master ? "" : `<div class="vs-step clay done"><i>✓</i>Pick it clean</div>`}${[0, 1, 2].map((i) => `<div class="vs-step clay ${i === s.vi && !s.endT ? "on" : i < s.vi ? "done" : ""}"><i>${i < s.vi ? "✓" : i + 1}</i>Verse ${i + 1}</div>`).join("")}</div>`;
    h += "\x01" + `<div class="abs clay vs-pips" style="gap:5px"><span style="margin-right:4px">Steady hands</span>${Array.from({ length: s.handsMax }, (_, i) => i).map((i) => `<div class="vs-tuft${i < s.hands ? "" : " off"}"></div>`).join("")}</div>`;
    if (s.combo > 2 && !s.endT) h += "\x01" + `<div class="abs clay vs-combo">${s.combo} in a row</div>`;
    if (s.master) {
      const tr = tierOf(s.combo), nx = DYES[tr];
      h += "\x01" + `<div class="abs clay vs-score"><b>${s.score.toLocaleString()}</b><span class="mul${tr ? " on" : ""}" style="${tr ? `--d:${DYES[tr - 1].c}` : ""}">×${1 + tr}</span></div>`;
      h += "\x01" + `<div class="abs clay vs-dyes">${DYES.map((d, i) => `<i class="${i < s.colors ? "got" : ""}" style="--d:${d.c}"></i>`).join("")}<span>${s.endT ? "" : nx ? `${nx.name} at ${nx.at} in a row` : "Every color! Keep it going"}</span></div>`;
      if (s.endT) return h;
    }
    if (s.endT) {
      const st = songStars(s);
      return h + at(W / 2, H / 2 - 40, "clay vs-say", `<b style="font:400 30px 'Lilita One',Nunito">A skein of even yarn!</b><br><span style="font-size:30px;color:#c8901e">${"★".repeat(st)}${"☆".repeat(3 - st)}</span><br><small>${s.hits} of ${s.total} in time · best run ${s.best}</small>`);
    }
    const [hx, hy] = (() => { VG.api.toFrame(_v.copy(handPos).project(built.camera)); return [(_v.x + 1) / 2 * W, (1 - _v.y) / 2 * H]; })();
    const P0 = [W + 40, hy - 150], P1 = [hx + 6, hy - 4];
    const path = (u) => { const a = 1 - u, cx = P1[0] + 260, cy = P0[1]; return [a * a * P0[0] + 2 * a * u * cx + u * u * P1[0], a * a * P0[1] + 2 * a * u * cy + u * u * P1[1]]; };
    let d = ""; for (let i = 0; i <= 30; i++) { const [x, y] = path(i / 30); d += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1); }
    h += "\x01" + `<svg class="abs" style="left:0;top:0;overflow:visible" width="${W}" height="${H}"><path d="${d}" stroke="#8a5e36" stroke-width="52" fill="none" stroke-linecap="round" transform="translate(0,4)"/><path d="${d}" stroke="#ecdcb8" stroke-width="48" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#d8c29a" stroke-width="3" stroke-dasharray="2 9" fill="none"/></svg>\x01<svg class="abs" style="left:0;top:0;overflow:visible" width="${W}" height="${H}">`;
    for (let k = Math.ceil((ct - SONG.first) / b); SONG.first + k * b < ct + LEAD; k++) { const tk = SONG.first + k * b; if (tk < 0) continue; const [x, y] = path(1 - (tk - ct) / LEAD); h += `<circle cx="${x}" cy="${y}" r="${k % 4 === 0 ? 5 : 3}" fill="#c9a777"/>`; }
    for (const n of s.notes) {
      if (!n.hold || !n.hit && n.judged) continue;
      const u0 = clamp(1 - (n.t - ct) / LEAD, 0, 1), u1 = clamp(1 - (n.t + n.holdT - ct) / LEAD, 0, 1); if (u0 <= 0 || (n.let) || u1 >= 1) continue;
      let hd = ""; for (let i = 0; i <= 10; i++) { const [x, y] = path(u1 + (u0 - u1) * i / 10); hd += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1); }
      h += `<path d="${hd}" stroke="#5e9a46" stroke-width="16" fill="none" stroke-linecap="round"/><path d="${hd}" stroke="#a8dc8a" stroke-width="9" fill="none" stroke-linecap="round"/>`;
    }
    h += `</svg>`;
    const beatK = ct > SONG.first ? 1 - (((ct - SONG.first) / b) % 1) : 0;
    h += "\x01" + `<div class="vs-ring" style="left:${P1[0]}px;top:${P1[1]}px"><div style="width:62px;height:62px;border-radius:50%;border:7px solid #fff4d0;box-shadow:0 0 0 3px #8a5e36,0 0 ${12 + beatK * 18}px rgba(255,214,120,${0.4 + beatK * 0.5});background:rgba(255,240,200,.18);transform:scale(${1 + beatK * 0.08})"></div></div>`;
    for (const n of s.notes) {
      const tt = n.t - ct; if (tt > LEAD || n.judged || tt < -0.25) continue;
      const [x, y] = path(Math.min(1, 1 - tt / LEAD));
      h += "\x01" + `<div class="vs-ring" style="left:${x}px;top:${y}px">${gl(n.btn, n.btn === "run")}</div>`;
    }
    const vs = SONG.verses[Math.min(2, s.vi)][0];
    if (!s.wait && ct > -1 && ct < vs && vs - ct < 4.2 * b) h += "\x01" + at(W / 2 + 200, 250, "vs-pop", ct < vs - 4 * b ? "Get ready" : `${Math.min(4, Math.ceil((vs - ct) / b))}…`);
    if (!s.started) h += "\x01" + at(W / 2 + 200, 250, "vs-pop", "Get ready");
    if (!touch) h += "\x01" + `<div class="abs clay vs-help"><span>${gl("run")} flick on the drum</span><span>${gl("hop")} draft (hold the long ones)</span><span>${gl("act")} wind on</span></div><div class="abs clay vs-x">${gl("pause")} stop</div>`;
    return h;
  }
  function songStars(s) { const acc = s.total ? s.hits / s.total : 0; return Math.max(1, 3 - (acc < 0.8 ? 1 : 0) - (acc < 0.55 ? 1 : 0) - (s.time <= 0 ? 1 : 0)); }
  return { play, debug: () => dbg };
})();
