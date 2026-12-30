// Bread from grain to loaf (Mary's bread chore), Bobby's pick 2026-12-12 (mockup: mockups/bread/ in project files).
//   VGBread.grind(api)  job 1 at Mary's hand mill: A pushes the upper stone round (bonus on the glowing beat), X adds barley
//   VGBread.bake(api)   jobs 2-4 at a clay oven: mix and knead (hold A to pour, X hides the leaven, A/X push and fold),
//                       fire the oven (A brushwood, X dung cake, keep the heat in the green), shape and bake
//                       (A pats flat, A slaps it on a glowing spot, X peels it off when golden; 3 loaves)
// Gentle by design (Bobby found the wool game too hard): nothing can be failed, a miss costs a star or a retry.
// It draws its own small 3D courtyard with the main renderer (vg-core renders api.stageScene); a still camera per job.
// Historical: basalt rotary hand mills, kneading troughs (Exodus 12:34), leaven kept from old dough (Matthew 13:33),
// tannur clay ovens fed with grass, brushwood and dung cakes (Matthew 6:30, Ezekiel 4:15), barley loaves (John 6:9).
// Game inventions: the scoring, glowing beats and hot spots, the cut-away oven, the courtyard layout.
const VGBread = (() => {
  const W = 1280, H = 720;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const D = () => ({
    beat: 0.8, beatWin: 0.22, flourPer: 0.04, hopperUse: 0.1,
    band: [0.5, 0.85], pour: 0.26, kneads: 12,
    heatBand: [0.5, 0.92], decay: 0.04, fireNeed: 7,
    patch: 0.34, sweep: 0.8, cookTime: 4.6, golden: [0.5, 0.86],
  });
  let inst = null, dbg = null;

  // ---------------------------------------------------------------- prompts that match the device (A = hop, X = act)
  function dev() { const d = Input.device(); return d === "pad" ? (Input.padType() === "ps" ? "ps" : Input.padType() === "switch" ? "switch" : "xbox") : d === "touch" ? "touch" : "kbd"; }
  const GL = {
    xbox: { A: ["A", "#3f9a3a"], X: ["X", "#2f6fd1"], P: ["Menu", "#3b3631", "trig"] },
    ps: { A: ["✕", "#5a7ad8"], X: ["□", "#c070b0"], P: ["Options", "#3b3631", "trig"] },
    switch: { A: ["B", "#3a3a3a"], X: ["Y", "#3a3a3a"], P: ["+", "#3a3a3a"] },
    kbd: { A: ["Space", 0, "key"], X: ["E", 0, "key"], P: ["Esc", 0, "key"] },
  };
  function gl(b, icon, big) {
    const d = dev();
    if (d === "touch") return `<span class="g touch${big ? " big" : ""}">${icon || "●"}</span>`;
    const [t, c, cls] = GL[d][b];
    return `<span class="g${cls ? " " + cls : ""}${big ? " big" : ""}" ${c ? `style="--c:${c}"` : ""}>${t}</span>`;
  }

  function create() {
  // ---------------------------------------------------------------- scene
const scene = new THREE.Scene(); scene.background = new THREE.Color("#cfe0e6"); scene.fog = new THREE.Fog("#e6dcc6", 9, 22);
const camera = new THREE.PerspectiveCamera(34, W / H, 0.05, 60);
function setCam(p, t) { camera.position.set(...p); camera.lookAt(...t); camera.updateMatrixWorld(); }
  scene.add(new THREE.HemisphereLight("#fff4dc", "#8a6a48", 1.15));
const sun = new THREE.DirectionalLight("#ffe6b8", 2.6); sun.position.set(-3, 6, 4); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 4, bottom: -4, near: 0.5, far: 20 }); sun.shadow.bias = -0.0004; sun.shadow.radius = 4;
scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight("#b8c8ff", 0.4); fill.position.set(4, 3, 3); scene.add(fill);
// ------------------------------------------------------------------ clay textures
function canvasTex(w, h, draw, rep = 1) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4; return t; }
function speckle(g, w, h, n, cols, s) { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; const r = 0.6 + rnd() * s; g.beginPath(); g.arc(rnd() * w, rnd() * h, r, 0, 7); g.fill(); } }
const tl = new THREE.TextureLoader();
function packTex(n, r = 1) { const t = tl.load(`data/tex/clay/${n}.jpg`); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(r, r); return t; }
const TX = {
  earth: canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#c7a47a"; g.fillRect(0, 0, w, h); speckle(g, w, h, 2200, ["rgba(110,75,45,.16)", "rgba(250,225,190,.18)", "rgba(150,110,70,.12)"], 3); }, 6),
  stone: canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#cdb894"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 36) for (let x = (y / 36) % 2 * 30; x < w; x += 60) { g.fillStyle = ["#d8c4a0", "#c2ab86", "#e0d0b0", "#bba27c"][(x + y) % 4]; g.beginPath(); g.roundRect(x + 3, y + 3, 54, 30, 8); g.fill(); } speckle(g, w, h, 900, ["rgba(90,60,40,.12)", "rgba(255,255,255,.14)"], 2); }, 3),
  wood: canvasTex(128, 128, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = ["#8a5e38", "#94663e", "#7e5432"][i % 3]; g.fillRect(0, i * 16, w, 16); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, i * 16, w, 1.5); } speckle(g, w, h, 300, ["rgba(60,30,10,.25)", "rgba(255,220,170,.12)"], 2); }),
  basalt: canvasTex(128, 128, (g, w, h) => { g.fillStyle = "#5a5450"; g.fillRect(0, 0, w, h); speckle(g, w, h, 1400, ["rgba(20,18,16,.45)", "rgba(150,140,130,.25)", "rgba(90,80,70,.3)"], 1.6); }),
  clay: canvasTex(128, 128, (g, w, h) => { g.fillStyle = "#b9764a"; g.fillRect(0, 0, w, h); speckle(g, w, h, 900, ["rgba(80,40,20,.18)", "rgba(240,190,140,.18)"], 2.4); for (let y = 0; y < h; y += 16) { g.fillStyle = "rgba(90,45,20,.12)"; g.fillRect(0, y, w, 2); } }, 2),
};
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o });
const M = {
  earth: std({ map: TX.earth }), stone: std({ map: TX.stone }), plaster: std({ color: "#e8d6b4" }), wood: std({ map: TX.wood }), woodL: std({ map: TX.wood, color: "#e0c49c" }),
  basalt: std({ map: TX.basalt, roughness: 0.95 }), clay: std({ map: TX.clay }), clayL: std({ color: "#d4935e" }), clayD: std({ color: "#8a4a2a" }),
  soot: std({ color: "#3a2418", side: THREE.DoubleSide, emissive: new THREE.Color("#ff6a20"), emissiveIntensity: 0 }),
  cloth: std({ map: packTex("textile_unbleachedlinen", 2) }), stripe: std({ map: packTex("shawl_terracottastripes", 1.5) }), rope: std({ map: packTex("rope", 2) }),
  flour: std({ color: "#f4ecdc", roughness: 1 }), grain: std({ color: "#d9b25e", roughness: 0.8 }), dough: std({ color: "#ecd9b0", roughness: 0.85 }),
  leaven: std({ color: "#c9b080", roughness: 0.9 }), water: new THREE.MeshStandardMaterial({ color: "#7fb0c8", roughness: 0.15, transparent: true, opacity: 0.8 }),
  brush: std({ color: "#8a7a4a" }), dung: std({ color: "#6a5236", roughness: 1 }), leaf: std({ color: "#7d9a52" }),
  flame: new THREE.MeshBasicMaterial({ color: "#ff6a18", transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }),
  flame2: new THREE.MeshBasicMaterial({ color: "#ffa030", transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }),
  glow: new THREE.MeshBasicMaterial({ color: "#ffb050", transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  smoke: new THREE.MeshStandardMaterial({ color: "#d8d0c8", transparent: true, opacity: 0.45, depthWrite: false, roughness: 1 }),
  ember: new THREE.MeshBasicMaterial({ color: "#ff7a28" }),
};
function box(w, h, d, m, x, y, z, p = scene) { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; p.add(k); return k; }
function cyl(rt, rb, h, m, x, y, z, seg = 20, p = scene) { const k = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; p.add(k); return k; }
function ball(r, m, x, y, z, p = scene, sx = 1, sy = 1, sz = 1) { const k = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m); k.position.set(x, y, z); k.scale.set(sx, sy, sz); k.castShadow = k.receiveShadow = true; p.add(k); return k; }
function lathe(pts, m, x, y, z, p = scene, seg = 22) { const k = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg), m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; p.add(k); return k; }
const jarPts = (h, r) => { const a = []; for (let i = 0; i <= 12; i++) { const k = i / 12; a.push([0.02 + Math.sin(k * Math.PI * 0.95) * r + (k > 0.85 ? r * 0.2 : 0), k * h]); } return a; };

// ------------------------------------------------------------------ the courtyard: three stations along a back wall
const ST = { grind: -4, mix: 0, fire: 4, bake: 4 };
let yardWall = null;
(function yard() {
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), M.earth); fl.rotation.x = -Math.PI / 2; fl.position.z = 1; fl.receiveShadow = true; scene.add(fl);
  // back: house wall (plaster over fieldstone) with a doorway, then a low yard wall
  box(5.6, 2.6, 0.35, M.plaster, -4.4, 1.3, -1.6); box(1.0, 0.5, 0.35, M.plaster, -1.1, 2.35, -1.6); box(0.9, 2.6, 0.35, M.plaster, -0.15, 1.3, -1.6);
  const door = box(1.0, 2.1, 0.1, std({ color: "#3a2a20" }), -1.1, 1.05, -1.7); door.castShadow = false;
  yardWall = box(5.4, 1.15, 0.4, M.stone, 2.95, 0.575, -1.6); box(0.4, 1.15, 3.2, M.stone, 5.9, 0.575, -0.2);
  box(7.4, 0.16, 0.5, M.wood, -4.0, 2.65, -1.45);       // roof beam ends
  for (let i = 0; i < 9; i++) box(0.12, 0.12, 0.5, M.wood, -6.6 + i * 0.68, 2.55, -1.2);
  // over the low wall: a hillside with olive trees, far off
  const hill = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), std({ color: "#b4ad74", fog: true })); hill.position.set(4, -0.6, -7); hill.scale.set(1.4, 0.45, 0.5); scene.add(hill);
  for (let i = 0; i < 7; i++) { const x = 0.5 + i * 1.3, z = -4.6 - (i % 2) * 0.8; cyl(0.06, 0.09, 0.9, M.wood, x, 0.6 + (i % 2) * 0.2, z, 8); ball(0.55, M.leaf, x, 1.25 + (i % 2) * 0.2, z, scene, 1.2, 0.8, 1.1); }
  // everyday clutter: water jars by the door, a bench, a basket of fuel by the oven
  lathe(jarPts(0.62, 0.2), M.clayL, -2.0, 0, -1.2); lathe(jarPts(0.5, 0.17), M.clay, -2.45, 0, -1.25);
  box(1.2, 0.08, 0.36, M.woodL, 1.6, 0.42, -1.2); box(0.08, 0.4, 0.3, M.wood, 1.1, 0.2, -1.2); box(0.08, 0.4, 0.3, M.wood, 2.1, 0.2, -1.2);
  for (let i = 0; i < 3; i++) lathe(jarPts(0.22, 0.08), M.clayL, 1.25 + i * 0.32, 0.46, -1.2, scene, 14);
})();

// ---- station 1: rotary hand mill (basalt quern) on a cloth, a basket of barley, a bowl for the flour
const QN = { x: ST.grind, z: 0.42 };
const quern = {};
(function () {
  const g = new THREE.Group(); g.position.set(QN.x, 0, QN.z); scene.add(g); quern.g = g;
  box(1.15, 0.01, 0.9, M.cloth, 0, 0.005, 0, g);
  cyl(0.25, 0.27, 0.13, M.basalt, 0, 0.065, 0, 28, g);                         // lower stone
  quern.flour = cyl(0.3, 0.36, 0.05, M.flour, 0, 0.0, 0, 28, g); quern.flour.scale.set(0.85, 0.2, 0.85);
  const up = new THREE.Group(); up.position.y = 0.13; g.add(up); quern.upper = up;
  cyl(0.24, 0.24, 0.11, M.basalt, 0, 0.06, 0, 28, up);                           // upper stone
  cyl(0.06, 0.05, 0.02, std({ color: "#2a2624" }), 0, 0.115, 0, 16, up);         // the eye (feed hole)
  cyl(0.022, 0.026, 0.24, M.woodL, 0.17, 0.22, 0, 10, up);                       // the upright handle
  quern.grain = ball(0.05, M.grain, 0, 0.245, 0, g, 1, 0.45, 1);
  // basket of barley (right of Mary) and a bowl
  const bk = new THREE.Group(); bk.position.set(0.55, 0, -0.05); g.add(bk);
  cyl(0.17, 0.13, 0.17, M.rope, 0, 0.085, 0, 18, bk); for (let i = 0; i < 26; i++) ball(0.02, M.grain, (rnd() - 0.5) * 0.22, 0.17 + rnd() * 0.02, (rnd() - 0.5) * 0.22, bk, 1, 0.5, 1);
  lathe([[0.02, 0], [0.12, 0.02], [0.15, 0.07], [0.155, 0.08]], M.clayL, -0.46, 0, 0.18, g, 18); quern.bowlFlour = ball(0.11, M.flour, -0.46, 0.05, 0.18, g, 1, 0.1, 1);
  quern.hand = new THREE.Vector3();
})();

// ---- station 2: wooden kneading trough on a low stand, a water jug, the leaven bowl
const TR = { x: ST.mix, z: 0.42 };
const trough = {};
(function () {
  const g = new THREE.Group(); g.position.set(TR.x, 0, TR.z); scene.add(g); trough.g = g;
  box(0.9, 0.012, 0.7, M.stripe, 0, 0.006, 0, g);
  box(0.66, 0.05, 0.42, M.wood, 0, 0.12, 0, g);                                     // floor of the trough
  box(0.66, 0.14, 0.04, M.wood, 0, 0.2, 0.19, g); box(0.66, 0.14, 0.04, M.wood, 0, 0.2, -0.19, g);
  box(0.04, 0.14, 0.42, M.wood, 0.31, 0.2, 0, g); box(0.04, 0.14, 0.42, M.wood, -0.31, 0.2, 0, g);
  box(0.08, 0.1, 0.4, M.wood, -0.24, 0.05, 0, g); box(0.08, 0.1, 0.4, M.wood, 0.24, 0.05, 0, g);
  trough.meal = ball(0.18, M.flour, 0, 0.15, 0, g, 1.3, 0.35, 0.95);
  trough.water = box(0.56, 0.01, 0.32, M.water, 0, 0.15, 0, g); trough.water.castShadow = false; trough.water.visible = false;
  trough.dough = ball(0.12, M.dough, 0, 0.19, 0, g, 1.2, 0.6, 1); trough.dough.visible = false;
  trough.cover = box(0.72, 0.02, 0.48, M.cloth, 0, 0.29, 0, g); trough.cover.visible = false;
  // leaven bowl (yesterday's dough) to the right, jug to the left
  lathe([[0.02, 0], [0.08, 0.015], [0.1, 0.05], [0.104, 0.06]], M.clayL, 0.52, 0, -0.02, g, 16);
  trough.leaven = ball(0.045, M.leaven, 0.52, 0.06, -0.02, g, 1.1, 0.7, 1);
  trough.jug = lathe(jarPts(0.3, 0.1), M.clayL, -0.55, 0, 0.0, g, 16);
  trough.stream = cyl(0.008, 0.012, 1, M.water, 0, 0, 0, 8, g); trough.stream.visible = false; trough.stream.castShadow = false;
})();

// ---- station 3/4: the tannur, shown as a cutaway so the fire and the inside wall can be seen
const OV = { x: ST.fire + 0.25, z: 0.2, R: 0.4, Rt: 0.27, Hh: 0.78 };
const oven = { flames: [], loaves: [], smoke: [], patches: [] };
const CAM_FROM = Math.atan2(0.55, 3.7);                 // direction of the camera from the oven
const CUT0 = CAM_FROM - 0.95, CUT1 = CAM_FROM + 0.95;   // front slice taken away
(function () {
  const g = new THREE.Group(); g.position.set(OV.x, 0, OV.z); scene.add(g); oven.g = g;
  const th0 = CUT1, thL = Math.PI * 2 - (CUT1 - CUT0);
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(OV.Rt + 0.06, OV.R + 0.08, OV.Hh, 36, 1, true, th0, thL), M.clay); outer.position.y = OV.Hh / 2; outer.castShadow = outer.receiveShadow = true; g.add(outer);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(OV.Rt, OV.R, OV.Hh, 36, 1, true, th0, thL), M.soot); inner.position.y = OV.Hh / 2; g.add(inner); oven.inner = inner;
  // the cut faces and the rim, so the wall reads as thick clay
  for (const a of [CUT0, CUT1]) { const s = new THREE.Shape(); s.moveTo(OV.R, 0); s.lineTo(OV.R + 0.08, 0); s.lineTo(OV.Rt + 0.06, OV.Hh); s.lineTo(OV.Rt, OV.Hh); s.closePath();
    const f = new THREE.Mesh(new THREE.ShapeGeometry(s), std({ color: "#9a5a34", side: THREE.DoubleSide })); f.rotation.y = a - Math.PI / 2; g.add(f); }
  const rim = new THREE.Mesh(new THREE.RingGeometry(OV.Rt, OV.Rt + 0.06, 36, 1, -th0 + Math.PI / 2 - thL, thL), std({ color: "#a8653c", side: THREE.DoubleSide })); rim.rotation.x = -Math.PI / 2; rim.position.y = OV.Hh; g.add(rim);
  // ash bed, embers, flames
  const ash = new THREE.Mesh(new THREE.CircleGeometry(OV.R - 0.02, 28), std({ color: "#4a3a32" })); ash.rotation.x = -Math.PI / 2; ash.position.y = 0.02; g.add(ash);
  for (let i = 0; i < 16; i++) { const a = rnd() * 7, r = rnd() * 0.3; const e = box(0.05, 0.03, 0.04, M.ember, Math.cos(a) * r, 0.04, Math.sin(a) * r, g); e.castShadow = false; e.rotation.y = rnd() * 3; oven.flames.push({ ember: e }); }
  for (let i = 0; i < 7; i++) { const a = i / 7 * 7, r = i ? 0.15 : 0; const f = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 8), i % 2 ? M.flame : M.flame2); f.position.set(Math.cos(a) * r, 0.15, Math.sin(a) * r); g.add(f); oven.flames.push({ f, a, r, s: 0.7 + rnd() * 0.6 }); }
  oven.light = new THREE.PointLight("#ff8a3a", 0, 2.4, 1.5); oven.light.position.set(0, 0.35, 0); g.add(oven.light);
  for (let i = 0; i < 6; i++) { const s = ball(0.08, M.smoke, 0, OV.Hh, 0, g); s.castShadow = false; oven.smoke.push({ m: s, t: i / 6 }); }
  // hot patches (glow on the inner wall) and the dough ghost the player aims
  for (let i = 0; i < 2; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20), M.glow.clone()); g.add(p); oven.patches.push(p); }
  oven.aim = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 20), M.dough.clone()); oven.aim.material.transparent = true; oven.aim.material.opacity = 0.85; g.add(oven.aim);
  // fuel at hand: a bundle of brushwood and a stack of dried dung cakes
  const fx = -0.95;
  const bw = new THREE.Group(); bw.position.set(fx, 0, 0.45); g.add(bw); oven.brushPile = bw;
  for (let i = 0; i < 9; i++) { const s = cyl(0.012, 0.016, 0.6, M.brush, (rnd() - 0.5) * 0.15, 0.07 + (i % 3) * 0.03, (rnd() - 0.5) * 0.12, 6, bw); s.rotation.z = Math.PI / 2 + (rnd() - 0.5) * 0.3; s.rotation.y = (rnd() - 0.5) * 0.4; }
  const dk = new THREE.Group(); dk.position.set(fx + 0.12, 0, -0.15); g.add(dk);
  for (let i = 0; i < 5; i++) cyl(0.09, 0.1, 0.035, M.dung, (i % 2) * 0.02, 0.02 + i * 0.037, 0, 14, dk);
  // the cloth where finished loaves go
  box(0.6, 0.01, 0.42, M.cloth, 0.78, 0.005, 0.55, g); oven.done = [];
  // a thrown piece of fuel (reused)
  oven.toss = { m: null, t: 1 };
})();
// a point on the inner wall: angle a (radians, three's theta), height y; and its inward normal
function wallPt(a, y) { const k = y / OV.Hh, r = lerp(OV.R, OV.Rt, k) - 0.012; return new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r); }
function onWall(m, a, y) { m.position.copy(wallPt(a, y)); m.lookAt(new THREE.Vector3(0, y, 0)); m.rotateX(Math.PI / 2); }
const BACK = CAM_FROM + Math.PI;          // the wall facing the camera

// ------------------------------------------------------------------ Mary
let mary = null;
function placeMary(x, z, turn, kneel) { if (!mary) return; mary.group.position.set(x, 0, z); mary.turn = turn; mary.group.rotation.y = turn; mary.kneeling = kneel; mary.kneelK = kneel ? 1 : 0; }
const _hp = new THREE.Vector3();
function handOf(side, out = _hp) { const b = mary.bones[side ? "hand.R" : "hand.L"] || mary.bones[side ? "handR" : "handL"]; return b ? b.getWorldPosition(out) : out.set(0, 1, 0); }

  // ---------------------------------------------------------------- input, filled each frame from the game's Input
  const IN = { A: 0, X: 0 }, PREV = {}, PRESS = {};
  let hud = null, job = "grind", jobDone = false, isLast = false;
  const touchHeld = {}, tPress = { A: 0, X: 0 };
  // ---------------------------------------------------------------- HUD helpers
const V = new THREE.Vector3();
function scr(v) { VG.api.fitLens(camera); VG.api.toFrame(V.copy(v).project(camera)); return [(V.x + 1) / 2 * W, (1 - V.y) / 2 * H]; }
const at = (x, y, cls, html, extra = "") => `<div class="abs ${cls}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;${extra}">${html}</div>`;
const pops = [];
function pop(text, v, bad, dy = -60) { const [x, y] = Array.isArray(v) ? v : scr(v); pops.push({ text, x, y: y + dy, t: 0, bad }); }
function drawPops(dt) { let s = ""; for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += dt; if (p.t > 1.2) { pops.splice(i, 1); continue; } const k = p.t / 1.2; s += at(p.x, p.y - k * 40, "pop" + (p.bad ? " bad" : ""), p.text, `opacity:${1 - k * k};transform:translate(-50%,-50%) scale(${1 + (1 - Math.min(1, p.t * 6)) * 0.4})`); } return s; }
const pulse = () => 1 + Math.sin(performance.now() / 110) * 0.05;
function meterH(u, band, col = "#8cc46a", w = 200, label = "") {
  return `<div class="meter" style="width:${w}px"><div class="band" style="left:${band[0] * 100}%;width:${(band[1] - band[0]) * 100}%;background:${col}"></div><div class="fillm" style="width:${clamp(u, 0, 1) * 100}%"></div><div class="needle" style="left:${clamp(u, 0, 1) * 100}%"></div>${label ? `<span>${label}</span>` : ""}</div>`;
}
function stepsH(names, cur) { return `<div class="abs steps">${names.map((n, i) => `<div class="step clay ${i === cur ? "on" : i < cur ? "done" : ""}"><i>${i < cur ? "✓" : i + 1}</i>${n}</div>`).join("")}</div>`; }
function titleH(ic, t, sub) { return `<div class="abs clay title"><span class="ic">${ic}</span><div><h1>${t}</h1><small>${sub}</small></div></div>`; }
function helpH(parts) { return `<div class="abs clay help">${parts.map((p) => `<span>${p}</span>`).join("")}</div>`; }
function starsH(n) { return "★".repeat(n) + "<i>" + "★".repeat(3 - n) + "</i>"; }
function endCard(s, j) {
  const k = Math.min(1, s.endT * 3);
  return `<div class="abs card clay" style="opacity:${k};transform:translate(-50%,-50%) scale(${0.9 + k * 0.1})">
    <div class="stars">${starsH(s.stars)}</div><h2>${j.doneTitle}</h2><p class="what">${j.doneText(s)}</p>
    <div class="verse"><b>${j.verse[0]}</b> “${j.verse[1]}”</div><p class="era">${j.era}</p>
    <div class="next">${gl("A", "▶", 1)} ${isLast ? "Done" : "Next job"}</div></div>`;
}


// ------------------------------------------------------------------ job 1: grind the barley
const J_GRIND = {
  title: "Grind the barley", icon: "🌾", sub: "“Two women shall be grinding at the mill” · Matthew 24:41",
  cam: [[ST.grind + 0.6, 1.95, 3.35], [ST.grind, 0.58, 0.1]],
  doneTitle: "A bowl of barley flour", verse: ["Matthew 24:41", "Two women shall be grinding at the mill; the one shall be taken, and the other left."],
  era: "Grinding was the first job of the day in almost every home. Galilean families used heavy basalt hand mills: grain went in the hole on top, the upper stone was pushed round by its handle, and flour spilled out at the edge.",
  doneText: (s) => `${s.smooth} smooth turns on the beat out of ${s.turns}.`,
  touch() { const s = this.s; return s.end ? [["A", "▶", "Next"]] : [["X", "🌾", "Add grain"], ["A", "🔄", "Turn"]]; },
  reset() { this.s = { t: 0, flour: 0, hopper: 1, turns: 0, smooth: 0, ang: 0, angGoal: 0, beatT: 0, end: false, endT: 0, pourT: 0, empties: 0, bc: 0 }; quern.flour.scale.set(0.85, 0.2, 0.85); quern.bowlFlour.scale.set(1, 0.1, 1); },
  bot(s, dt) { s.bc -= dt; if (s.end) return { A: s.endT > 2.6 ? 1 : 0 }; if (s.bc > 0) return {}; if (s.hopper < 0.12 && s.pourT <= 0) { s.bc = 0.3; return { X: 1 }; } const ph = s.beatT / D().beat; if (ph < 0.06 || ph > 0.97) { s.bc = 0.2; return { A: 1 }; } return {}; },
  update(dt) {
    const s = this.s, d = D(); s.t += dt; s.beatT = (s.beatT + dt) % d.beat;
    if (s.end) { s.endT += dt; if ((PRESS.A || s.endT > 6) && s.endT > 0.6) jobDone = true; return; }
    if (PRESS.X) { s.hopper = 1; s.pourT = 0.6; pop("A handful of barley", quern.grain.getWorldPosition(new THREE.Vector3()), false, -80); }
    if (PRESS.A) {
      s.angGoal += Math.PI / 2;
      if (s.hopper <= 0.02) { pop("Add grain first", quern.grain.getWorldPosition(new THREE.Vector3()), true, -80); }
      else {
        s.turns++; const off = Math.min(s.beatT, d.beat - s.beatT), on = off < d.beatWin;
        if (on) s.smooth++;
        s.flour = Math.min(1, s.flour + d.flourPer * (on ? 1.5 : 1)); s.hopper = Math.max(0, s.hopper - d.hopperUse);
        pop(on ? "Smooth!" : "Grind", handOf(1, new THREE.Vector3()), !on && false, -40);
        if (s.flour >= 1) { s.end = true; s.endT = 0; s.stars = s.smooth / s.turns > 0.45 ? 3 : 2; }
      }
    }
    s.pourT = Math.max(0, s.pourT - dt);
    s.ang = lerp(s.ang, s.angGoal, Math.min(1, dt * 10));
  },
  scene(dt) {
    const s = this.s;
    quern.upper.rotation.y = s.ang;
    quern.grain.visible = s.hopper > 0.02; quern.grain.scale.set(0.4 + s.hopper * 0.6, 0.25 + s.hopper * 0.25, 0.4 + s.hopper * 0.6);
    quern.flour.scale.set(0.85 + s.flour * 0.22, 0.2 + s.flour * 1.2, 0.85 + s.flour * 0.22);
    quern.bowlFlour.scale.set(1, 0.1 + s.flour * 0.6, 1);
    if (!mary) return;
    placeMary(QN.x, QN.z - 0.48, 0, true);
    // right hand (screen left) on the handle, following it round; left hand steadies the stone, or pours grain
    const hx = Math.cos(s.ang), hz = Math.sin(s.ang);
    const A = mary.arms, F = mary.fore;
    A[1].rotation.set(-0.95 - hx * 0.25, 0, -0.1 + hz * 0.22); F[1].rotation.set(-0.35 - hx * 0.25, 0, 0);
    if (s.pourT > 0) { A[0].rotation.set(-1.2, 0, 0.5); F[0].rotation.set(-0.6, 0, 0); } else { A[0].rotation.set(-0.75, 0, -0.05); F[0].rotation.set(-0.35, 0, 0); }
    mary.body.rotation.set(0.28 + hx * 0.06, -hz * 0.05, 0); mary.head.rotation.set(0.25, 0, 0);
    Figures.animate(mary, { speed: 0, dt });
  },
  hud() {
    const s = this.s, d = D(); let h = titleH(this.icon, this.title, this.sub);
    h += "\x01" + stepsH(["Grind", "Mix", "Fire", "Bake"], 0);
    h += "\x01" + `<div class="abs clay pips"><span>🥣 flour</span>${meterH(s.flour, [1, 1], "#fff", 150)}</div>`;
    const [gx, gy] = scr(quern.upper.getWorldPosition(new THREE.Vector3()).setY(0.3));
    // the beat: a ring around the stone that fills and flashes on the beat
    const ph = s.beatT / d.beat, hit = Math.min(s.beatT, d.beat - s.beatT) < d.beatWin;
    h += "\x01" + `<div class="ring" style="left:${gx}px;top:${gy}px"><div class="beat${hit ? " hot" : ""}" style="--k:${(1 - ph).toFixed(3)}"></div></div>`;
    if (s.end) return h + "\x01" + endCard(s, this);
    if (s.hopper <= 0.12) h += "\x01" + at(gx + 170, gy - 70, "chip clay warn", `${gl("X", "🌾", 1)} The mill is empty: add grain`, `transform:translate(0,-50%) scale(${pulse()})`);
    else h += "\x01" + at(gx + 170, gy - 70, "chip clay", `${gl("A", "🔄", 1)} ${hit ? "Push now!" : "Push on the glow"}`, `transform:translate(0,-50%) scale(${hit ? 1.08 : 1})`);
    h += "\x01" + helpH([`${gl("A", "🔄")} push the stone round`, `${gl("X", "🌾")} add a handful of barley`, `<em>pushing on the glow grinds faster</em>`]);
    return h;
  },
};

// ------------------------------------------------------------------ job 2: mix and knead (water, leaven, knead, rest)
const J_MIX = {
  title: "Mix and knead", icon: "🥣", sub: "“leaven, which a woman took, and hid in three measures of meal” · Matthew 13:33",
  cam: [[ST.mix + 0.6, 1.95, 3.35], [ST.mix, 0.58, 0.1]],
  doneTitle: "The dough is rising", verse: ["Matthew 13:33", "The kingdom of heaven is like unto leaven, which a woman took, and hid in three measures of meal, till the whole was leavened."],
  era: "There was no yeast in packets. A lump of yesterday's dough was saved and worked into the new meal with water, and the dough was kneaded in a wooden or clay trough, then covered and left to rise.",
  doneText: (s) => s.wet ? "A little wet, so Mary added a handful of meal. Kneaded smooth." : "Just the right amount of water. Kneaded smooth.",
  steps: ["Pour water", "Add the leaven", "Knead", "Let it rise"],
  touch() { const s = this.s; if (s.end) return [["A", "▶", "Next"]]; if (s.phase === 0) return [["A", "💧", "Hold: pour"]]; if (s.phase === 1) return [["X", "🫳", "Hide leaven"]]; if (s.phase === 2) return [["X", "🔃", "Fold"], ["A", "👐", "Push"]]; return []; },
  reset() { this.s = { t: 0, phase: 0, level: 0, wet: false, low: false, kn: 0, want: "A", leavenT: 0, squash: 0, restT: 0, end: false, endT: 0, bc: 0, pourOn: false }; trough.meal.visible = true; trough.meal.scale.set(1.3, 0.35, 0.95); trough.water.visible = false; trough.dough.visible = false; trough.cover.visible = false; trough.leaven.visible = true; trough.leaven.position.set(0.52, 0.06, -0.02); },
  bot(s, dt) {
    s.bc -= dt; const d = D();
    if (s.end) return { A: s.endT > 2.6 ? 1 : 0 };
    if (s.phase === 0) return { A: s.level < (d.band[0] + d.band[1]) / 2 ? 1 : 0 };
    if (s.phase === 1) return s.t > 0.8 && s.bc <= 0 ? (s.bc = 1, { X: 1 }) : {};
    if (s.phase === 2) { if (s.bc > 0) return {}; s.bc = 0.32; return { [s.want]: 1 }; }
    return {};
  },
  update(dt) {
    const s = this.s, d = D(); s.t += dt;
    if (s.end) { s.endT += dt; if ((PRESS.A || s.endT > 6) && s.endT > 0.6) jobDone = true; return; }
    if (s.phase === 0) {
      s.pourOn = !!IN.A;
      if (IN.A) { s.level = Math.min(1, s.level + dt * d.pour); trough.water.visible = true; }
      else if (PREV.wasA) {
        if (s.level < d.band[0]) { pop("A little more water", trough.g.position.clone().setY(0.4), true); s.low = true; }
        else { if (s.level > d.band[1]) { s.wet = true; pop("A bit wet: add a handful of meal", trough.g.position.clone().setY(0.4), true); } else pop("Just right!", trough.g.position.clone().setY(0.4)); s.phase = 1; s.t = 0; }
      }
      PREV.wasA = IN.A;
      if (s.level >= 1) { s.wet = true; s.phase = 1; s.t = 0; s.pourOn = false; pop("Too much! Add a handful of meal", trough.g.position.clone().setY(0.4), true); }
    } else if (s.phase === 1) {
      if (PRESS.X && s.leavenT === 0) { s.leavenT = 0.001; }
      if (s.leavenT > 0) { s.leavenT += dt * 1.6; if (s.leavenT >= 1) { s.phase = 2; s.t = 0; pop("Hidden in the meal", trough.g.position.clone().setY(0.4)); } }
    } else if (s.phase === 2) {
      const p = PRESS.A ? "A" : PRESS.X ? "X" : null;
      if (p) {
        if (p === s.want) { s.kn++; s.squash = 1; s.want = s.want === "A" ? "X" : "A"; if (s.kn % 4 === 0) pop(["Push!", "Fold!", "Nice and smooth", "Keep going"][(s.kn / 4) % 4], trough.g.position.clone().setY(0.4)); }
        else pop(s.want === "A" ? "Now push" : "Now fold", trough.g.position.clone().setY(0.4), true, -40);
        if (s.kn >= d.kneads) { s.phase = 3; s.t = 0; }
      }
    } else if (s.phase === 3) {
      s.restT += dt; if (s.restT > 2.2) { s.end = true; s.endT = 0; s.stars = s.wet || s.low ? 2 : 3; }
    }
    s.squash = Math.max(0, s.squash - dt * 4);
  },
  scene(dt) {
    const s = this.s, d = D();
    const lv = s.level;
    trough.water.position.y = 0.15 + lv * 0.08; trough.water.scale.set(0.3 + lv * 0.7, 1, 0.3 + lv * 0.7);
    const knK = s.phase >= 2 ? Math.min(1, s.kn / d.kneads) : 0;
    trough.meal.visible = s.phase < 2 || knK < 0.5; trough.meal.scale.set(1.3 * (1 - knK), 0.35 * (1 - knK * 0.7), 0.95 * (1 - knK));
    trough.water.visible = s.level > 0 && s.phase < 2;
    trough.dough.visible = s.phase >= 2; const sq = s.squash;
    trough.dough.scale.set((0.7 + knK * 0.6) * (1 + sq * 0.35), (0.45 + knK * 0.25) * (1 - sq * 0.35), (0.7 + knK * 0.4) * (1 + sq * 0.2));
    trough.dough.position.y = 0.17 + knK * 0.03;
    trough.cover.visible = s.phase === 3 || s.end;
    if (s.phase === 3 || s.end) { const r = Math.min(1, (s.restT || 0) / 2.2); trough.cover.position.y = 0.29 + r * 0.05; trough.dough.scale.multiplyScalar(1 + r * 0.25); }
    // leaven flies into the meal
    if (s.leavenT > 0 && s.leavenT < 1) { const k = s.leavenT; trough.leaven.position.set(lerp(0.52, 0.0, k), 0.06 + Math.sin(k * Math.PI) * 0.25 + k * 0.08, lerp(-0.02, 0, k)); }
    trough.leaven.visible = s.leavenT < 1;
    if (!mary) return;
    placeMary(TR.x, TR.z - 0.5, 0, true);
    const A = mary.arms, F = mary.fore;
    // the jug: in her right hand while pouring
    if (s.phase === 0 && (s.pourOn || s.level > 0) && !(s.phase > 0)) {
      A[1].rotation.set(-1.25, 0, 0.35); F[1].rotation.set(-0.5, 0, 0); A[0].rotation.set(-0.6, 0, -0.1); F[0].rotation.set(-0.6, 0, 0);
    } else if (s.phase === 1) {
      const k = s.leavenT; A[0].rotation.set(-0.9 - Math.sin(k * Math.PI) * 0.4, 0, -0.35 + k * 0.4); F[0].rotation.set(-0.5, 0, 0); A[1].rotation.set(-0.6, 0, 0.1); F[1].rotation.set(-0.6, 0, 0);
    } else if (s.phase === 2) {
      const push = s.squash * (s.want === "X" ? 1 : 0), fold = s.squash * (s.want === "A" ? 1 : 0);
      A[0].rotation.set(-0.85 - push * 0.35 + fold * 0.2, 0, -0.12); A[1].rotation.set(-0.85 - push * 0.35 - fold * 0.35, 0, 0.12);
      F[0].rotation.set(-0.3 + push * 0.25, 0, 0); F[1].rotation.set(-0.3 - fold * 0.5, 0, 0);
      mary.body.rotation.set(0.32 + push * 0.18, 0, 0); mary.head.rotation.set(0.25, 0, 0);
    } else { A[0].rotation.set(-0.5, 0, -0.1); A[1].rotation.set(-0.5, 0, 0.1); F[0].rotation.set(-0.9, 0, 0); F[1].rotation.set(-0.9, 0, 0); mary.body.rotation.set(0.1, 0, 0); mary.head.rotation.set(0.15, 0, 0); }
    if (s.phase !== 2) { mary.body.rotation.set(0.25, 0, 0); mary.head.rotation.set(0.25, 0, 0); }
    Figures.animate(mary, { speed: 0, dt });
    // jug follows the right hand; tilts while pouring; the stream falls into the trough
    const hr = handOf(1, new THREE.Vector3()); const jl = trough.g.worldToLocal(hr.clone());
    const holding = s.phase === 0 && (s.pourOn || s.level > 0);
    if (holding) { trough.jug.position.set(jl.x - 0.02, jl.y - 0.18, jl.z + 0.03); trough.jug.rotation.set(0, 0, s.pourOn ? -1.15 : -0.35); }
    else { trough.jug.position.set(-0.55, 0, 0); trough.jug.rotation.set(0, 0, 0); }
    trough.stream.visible = s.phase === 0 && s.pourOn;
    if (trough.stream.visible) { const top = trough.jug.position.clone().add(new THREE.Vector3(0.24, 0.13, 0)), bot = new THREE.Vector3(top.x, 0.16 + s.level * 0.08, top.z), len = top.y - bot.y; trough.stream.position.set(top.x, (top.y + bot.y) / 2, top.z); trough.stream.scale.set(1, Math.max(0.01, len), 1); }
  },
  hud() {
    const s = this.s, d = D(); let h = titleH(this.icon, this.title, this.sub);
    h += "\x01" + stepsH(["Grind", "Mix", "Fire", "Bake"], 1);
    h += "\x01" + `<div class="abs substeps">${this.steps.map((n, i) => `<span class="${i === s.phase ? "on" : i < s.phase ? "done" : ""}">${i < s.phase || s.end ? "✓ " : ""}${n}</span>`).join("")}</div>`;
    if (s.end) return h + "\x01" + endCard(s, this);
    const [tx, ty] = scr(trough.g.position.clone().setY(0.25));
    if (s.phase === 0) {
      h += "\x01" + at(tx + 190, ty - 40, "clay gauge", `<div class="glab">water</div><div class="vbar"><div class="vband" style="bottom:${d.band[0] * 100}%;height:${(d.band[1] - d.band[0]) * 100}%"></div><div class="vfill" style="height:${s.level * 100}%"></div></div>`);
      h += "\x01" + at(tx + 250, ty - 120, "chip clay" + (s.level > d.band[1] ? " warn" : ""), `${gl("A", "💧", 1)} ${s.level <= 0 ? "Hold to pour water" : s.level < d.band[0] ? "Keep pouring…" : s.level <= d.band[1] ? "Let go now!" : "Too much! Let go"}`, `transform:translate(0,-50%) scale(${s.level >= d.band[0] && s.level <= d.band[1] ? pulse() : 1})`);
      h += "\x01" + helpH([`${gl("A", "💧")} hold to pour, let go in the green`, `<em>too much water? Mary adds meal, no harm done</em>`]);
    } else if (s.phase === 1) {
      const [lx, ly] = scr(trough.leaven.getWorldPosition(new THREE.Vector3()));
      h += "\x01" + at(lx + 40, ly - 70, "chip clay", `${gl("X", "🫳", 1)} Hide the leaven in the meal`, `transform:translate(0,-50%) scale(${pulse()})`);
      h += "\x01" + helpH([`${gl("X", "🫳")} work in a lump of yesterday's dough`]);
    } else if (s.phase === 2) {
      h += "\x01" + at(tx + 200, ty - 70, "chip clay big", `${gl(s.want, s.want === "A" ? "👐" : "🔃", 1)} ${s.want === "A" ? "Push" : "Fold"}`, `transform:translate(0,-50%) scale(${pulse()})`);
      h += "\x01" + at(tx, ty + 95, "clay dotsrow", `${Array.from({ length: d.kneads }, (_, i) => `<span class="dot${i < s.kn ? " on" : ""}"></span>`).join("")}`, "transform:translate(-50%,0)");
      h += "\x01" + helpH([`${gl("A", "👐")} push the dough away`, `${gl("X", "🔃")} fold it back`, `<em>take turns, no hurry</em>`]);
    } else h += "\x01" + at(tx, ty - 130, "chip clay", "☀️ Covered with a cloth to rise", "transform:translate(-50%,-50%)");
    return h;
  },
};

// ------------------------------------------------------------------ job 3: fire the oven
const J_FIRE = {
  title: "Fire the oven", icon: "🔥", sub: "“the grass of the field… to morrow is cast into the oven” · Matthew 6:30",
  cam: [[ST.fire + 0.8, 2.15, 3.9], [ST.fire + 0.05, 0.62, 0.2]],
  doneTitle: "The oven is hot", verse: ["Matthew 6:30", "Wherefore, if God so clothe the grass of the field, which to day is, and to morrow is cast into the oven, shall he not much more clothe you, O ye of little faith?"],
  era: "A tannur was a clay oven shaped like a tall pot, open at the top. Families burned whatever would burn: dry grass, thorny brushwood and cakes of dried dung (Ezekiel 4:15). When the soot burned off and the inside wall turned pale, it was ready.",
  doneText: (s) => `You kept it hot for ${Math.round(s.need)} seconds${s.over ? ", with a few roaring moments" : ""}.`,
  touch() { const s = this.s; return s.end ? [["A", "▶", "Next"]] : [["X", "🟤", "Dung cake"], ["A", "🌿", "Brushwood"]]; },
  reset() { this.s = { t: 0, heat: 0.15, slow: 0, ready: 0, over: 0, need: D().fireNeed, end: false, endT: 0, bc: 0, toss: null, tossT: 1 }; },
  bot(s, dt) { s.bc -= dt; const d = D(); if (s.end) return { A: s.endT > 2.6 ? 1 : 0 }; if (s.bc > 0) return {}; if (s.heat < d.heatBand[0] + 0.06) { s.bc = 0.7; return { A: 1 }; } if (s.heat < (d.heatBand[0] + d.heatBand[1]) / 2 && s.slow <= 0.02) { s.bc = 0.7; return { X: 1 }; } return {}; },
  update(dt) {
    const s = this.s, d = D(); s.t += dt;
    if (s.end) { s.endT += dt; if ((PRESS.A || s.endT > 6) && s.endT > 0.6) jobDone = true; return; }
    if (PRESS.A) { s.heat += 0.2; s.toss = "brush"; s.tossT = 0; pop("Crackle!", oven.g.position.clone().setY(OV.Hh + 0.1)); }
    if (PRESS.X) { s.heat += 0.05; s.slow += 0.14; s.toss = "dung"; s.tossT = 0; pop("Slow and steady", oven.g.position.clone().setY(OV.Hh + 0.1)); }
    const sl = Math.min(s.slow, dt * 0.035); s.slow -= sl; s.heat += sl;
    s.heat = clamp(s.heat - dt * d.decay * (0.6 + s.heat), 0, 1.15);
    if (s.heat >= d.heatBand[0] && s.heat <= d.heatBand[1]) s.ready += dt; else if (s.heat > d.heatBand[1]) s.over += dt;
    if (s.ready >= d.fireNeed) { s.end = true; s.endT = 0; s.stars = s.over > 2.5 ? 2 : 3; }
    s.tossT = Math.min(1, s.tossT + dt * 2.2);
  },
  scene(dt) { fireScene(this.s, dt, this.s.heat, this.s.ready / D().fireNeed); maryAtOven(this.s, dt, this.s.tossT < 1 ? this.s.tossT : -1); tossScene(this.s); },
  hud() {
    const s = this.s, d = D(); let h = titleH(this.icon, this.title, this.sub);
    h += "\x01" + stepsH(["Grind", "Mix", "Fire", "Bake"], 2);
    h += "\x01" + `<div class="abs clay pips"><span>🔥 ready</span>${meterH(s.ready / d.fireNeed, [1, 1], "#fff", 150)}</div>`;
    if (s.end) return h + "\x01" + endCard(s, this);
    const [ox, oy] = scr(oven.g.position.clone().setY(OV.Hh * 0.55));
    const inBand = s.heat >= d.heatBand[0] && s.heat <= d.heatBand[1];
    h += "\x01" + at(ox + 230, oy - 20, "clay gauge", `<div class="glab">heat</div><div class="vbar heat"><div class="vband" style="bottom:${d.heatBand[0] / 1.15 * 100}%;height:${(d.heatBand[1] - d.heatBand[0]) / 1.15 * 100}%"></div><div class="vfill" style="height:${s.heat / 1.15 * 100}%"></div></div>`);
    const msg = s.heat < d.heatBand[0] ? [gl("A", "🌿", 1) + " Feed the fire", " warn"] : s.heat > d.heatBand[1] ? ["🔥 Roaring! Let it settle", " warn"] : [gl("X", "🟤", 1) + " Nice and hot. Keep it there", ""];
    h += "\x01" + at(ox + 300, oy - 120, "chip clay" + msg[1], msg[0], `transform:translate(0,-50%) scale(${inBand ? 1 : pulse()})`);
    h += "\x01" + helpH([`${gl("A", "🌿")} brushwood: quick, big heat`, `${gl("X", "🟤")} dung cake: slow, steady heat`, `<em>keep the flame in the green</em>`]);
    return h;
  },
};
function fireScene(s, dt, heat, ready) {
  const t = performance.now() / 1000;
  for (const f of oven.flames) {
    if (f.ember) { f.ember.material.color.setHSL(0.06, 1, 0.35 + heat * 0.2 + Math.sin(t * 6 + f.ember.position.x * 40) * 0.05); continue; }
    const k = clamp(heat, 0.05, 1.15) * f.s * (0.85 + Math.sin(t * 9 + f.a * 3) * 0.15);
    f.f.scale.set(0.6 + k * 0.6, 0.3 + k * 1.3, 0.6 + k * 0.6); f.f.position.y = 0.05 + f.f.scale.y * 0.15; f.f.visible = heat > 0.04;
  }
  oven.light.intensity = 0.3 + heat * 2.2 + Math.sin(t * 11) * 0.2;
  oven.inner.material.color.set("#3a2418").lerp(new THREE.Color("#b88a64"), clamp(ready, 0, 1));
  oven.inner.material.emissiveIntensity = heat * 0.08;
  for (const sm of oven.smoke) { sm.t = (sm.t + dt * 0.35) % 1; const k = sm.t; sm.m.position.set(Math.sin(k * 6 + sm.t * 3) * 0.08, OV.Hh + k * 1.3, Math.cos(k * 5) * 0.05); sm.m.scale.setScalar(0.6 + k * 1.6); sm.m.material.opacity = (1 - k) * 0.4 * (1 - clamp(ready, 0, 1) * 0.8); }
}
function maryAtOven(s, dt, toss, reach) {
  if (!mary) return;
  placeMary(OV.x - 0.74, OV.z - 0.02, 1.62, false);
  const A = mary.arms, F = mary.fore;
  if (toss >= 0) { const k = Math.sin(toss * Math.PI); A[0].rotation.set(-0.6 - k * 1.3, 0, -0.2); F[0].rotation.set(-0.4 + k * 0.3, 0, 0); A[1].rotation.set(-0.3, 0, 0.1); F[1].rotation.set(-0.6, 0, 0); }
  else if (reach != null) { const k = reach; A[0].rotation.set(-0.7 - k * 0.8, 0, -0.1 - k * 0.2); F[0].rotation.set(-0.8 + k * 0.6, 0, 0); A[1].rotation.set(-0.7 - k * 0.6, 0, 0.15); F[1].rotation.set(-0.8 + k * 0.4, 0, 0); }
  else { A[0].rotation.set(-0.3, 0, -0.1); F[0].rotation.set(-0.6, 0, 0); A[1].rotation.set(-0.3, 0, 0.1); F[1].rotation.set(-0.6, 0, 0); }
  mary.body.rotation.set(0.12 + (reach || 0) * 0.25, 0, 0); mary.head.rotation.set(0.3, 0, 0);
  Figures.animate(mary, { speed: 0, dt });
}
function tossScene(s) {
  const T = oven.toss;
  if (!T.brush) { T.brush = new THREE.Group(); for (let i = 0; i < 4; i++) cyl(0.012, 0.016, 0.36, M.brush, (i - 1.5) * 0.02, 0, 0, 6, T.brush).rotation.z = Math.PI / 2; oven.g.add(T.brush); T.dung = cyl(0.09, 0.1, 0.035, M.dung, 0, 0, 0, 14, oven.g); }
  T.brush.visible = s.toss === "brush" && s.tossT < 1; T.dung.visible = s.toss === "dung" && s.tossT < 1;
  const m = s.toss === "brush" ? T.brush : T.dung, k = s.tossT;
  if (m && k < 1) { m.position.set(lerp(-0.72, 0, k), lerp(0.75, 0.25, k) + Math.sin(k * Math.PI) * 0.55, lerp(0.05, 0, k)); m.rotation.set(k * 4, 0, k * 3); }
}

// ------------------------------------------------------------------ job 4: shape and bake
const J_BAKE = {
  title: "Shape and bake", icon: "🫓", sub: "“Give us this day our daily bread” · Matthew 6:11",
  cam: [[ST.bake + 0.8, 2.15, 3.9], [ST.bake + 0.05, 0.62, 0.2]],
  doneTitle: "Barley loaves, warm from the oven", verse: ["John 6:9", "There is a lad here, which hath five barley loaves, and two small fishes: but what are they among so many?"],
  era: "Flat rounds were patted out by hand and pressed onto the hot inside wall of the tannur, where they baked in a minute or two and were peeled off. Barley bread was the everyday food of ordinary families.",
  doneText: (s) => `${s.loaves.filter((q) => q === "golden").length} of 3 loaves came out golden${s.loaves.some((q) => q !== "golden") ? " (the rest are still good to eat)" : ""}.`,
  touch() { const s = this.s; if (s.end) return [["A", "▶", "Again"]]; if (s.phase === "pat") return [["A", "👏", "Pat"]]; if (s.phase === "stick") return [["A", "🫓", "Slap on"]]; return [["X", "🤲", "Peel off"]]; },
  reset() {
    this.s = { t: 0, phase: "pat", pats: 0, aim: 0, dir: 1, cook: 0, loaves: [], stuck: [], hot: [], end: false, endT: 0, bc: 0, reach: 0, slip: 0 };
    oven.loaves.forEach((l) => oven.g.remove(l)); oven.loaves.length = 0; oven.done.forEach((l) => oven.g.remove(l)); oven.done.length = 0;
    this.newHot();
  },
  newHot() { const s = this.s, d = D(); s.hot = []; const used = s.stuck.map((x) => x.a); let tries = 0; while (s.hot.length < 2 && tries++ < 60) { const a = BACK + (rnd() - 0.5) * 1.9, y = 0.32 + rnd() * 0.22; if (used.every((u) => Math.abs(u - a) > 0.4) && s.hot.every((h) => Math.abs(h.a - a) > 0.55)) s.hot.push({ a, y }); } },
  bot(s, dt) {
    s.bc -= dt; const d = D(); if (s.end) return { A: s.endT > 3 ? 1 : 0 }; if (s.bc > 0) return {};
    if (s.phase === "pat") { s.bc = 0.32; return { A: 1 }; }
    if (s.phase === "stick") { if (s.hot.some((h) => Math.abs(h.a - (BACK + s.aim)) < d.patch * 0.45)) { s.bc = 0.5; return { A: 1 }; } return {}; }
    if (s.phase === "bake" && s.cook > 0.68) { s.bc = 0.5; return { X: 1 }; }
    return {};
  },
  update(dt) {
    const s = this.s, d = D(); s.t += dt;
    if (s.end) { s.endT += dt; if ((PRESS.A || s.endT > 6) && s.endT > 0.6) jobDone = true; return; }
    s.slip = Math.max(0, s.slip - dt);
    if (s.phase === "pat") {
      if (PRESS.A) { s.pats++; s.reach = 1; if (s.pats >= 3) { s.phase = "stick"; s.t = 0; s.aim = -0.9; s.dir = 1; } }
    } else if (s.phase === "stick") {
      s.aim += s.dir * dt * d.sweep; if (s.aim > 1.0) { s.aim = 1.0; s.dir = -1; } if (s.aim < -1.0) { s.aim = -1.0; s.dir = 1; }
      if (PRESS.A) {
        const a = BACK + s.aim, h = s.hot.find((x) => Math.abs(x.a - a) < d.patch);
        if (h) { s.stuck.push({ a, y: h.y }); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 20), M.dough.clone()); onWall(l, a, h.y); oven.g.add(l); oven.loaves.push(l); s.phase = "bake"; s.cook = 0; s.t = 0; pop("Slap! It stuck", oven.g.localToWorld(wallPt(a, h.y + 0.1))); }
        else { s.slip = 0.6; pop("Too cool there. Try a glowing spot", oven.g.localToWorld(wallPt(a, 0.55)), true); }
      }
    } else if (s.phase === "bake") {
      s.cook += dt / d.cookTime;
      if (PRESS.X || s.cook >= 1.08) {
        const q = s.cook < d.golden[0] ? "pale" : s.cook <= d.golden[1] ? "golden" : "dark"; s.loaves.push(q);
        pop(q === "golden" ? "Golden!" : q === "pale" ? "A little pale" : "A bit dark", oven.loaves[oven.loaves.length - 1].getWorldPosition(new THREE.Vector3()), q !== "golden");
        const l = oven.loaves[oven.loaves.length - 1]; oven.g.remove(l);
        const n = oven.done.length; l.position.set(0.66 + (n % 2) * 0.24 - (n === 2 ? 0.12 : 0), 0.03 + (n === 2 ? 0.03 : 0), 0.5 + (n === 2 ? 0.08 : 0)); l.rotation.set(0, rnd() * 3, 0); oven.g.add(l); oven.done.push(l);
        if (s.loaves.length >= 3) { s.end = true; s.endT = 0; const g = s.loaves.filter((x) => x === "golden").length; s.stars = g >= 2 ? 3 : 2; }
        else { s.phase = "pat"; s.pats = 0; s.stuck.pop(); this.newHot(); }
      }
    }
    s.reach = Math.max(0, s.reach - dt * 4);
  },
  scene(dt) {
    const s = this.s, d = D(), t = performance.now() / 1000;
    fireScene(s, dt, 0.7, 1);
    // hot patches glow while aiming; the aimed dough rides on the wall
    oven.patches.forEach((p, i) => { const h = s.hot[i]; p.visible = s.phase === "stick" && !!h; if (!h) return; onWall(p, h.a, h.y); p.rotateX(-Math.PI / 2); p.scale.setScalar(d.patch / 0.21 * (1 + Math.sin(t * 6 + i) * 0.06)); p.material.opacity = 0.55 + Math.sin(t * 6 + i) * 0.2; });
    oven.aim.visible = s.phase === "stick"; if (oven.aim.visible) { onWall(oven.aim, BACK + s.aim, 0.55 - (s.slip > 0 ? (0.6 - s.slip) * 0.4 : 0)); }
    if (s.phase === "bake" && oven.loaves.length) { const l = oven.loaves[oven.loaves.length - 1], k = clamp(s.cook, 0, 1.1); l.material.color.set("#f6ead0").lerp(new THREE.Color("#d08a3a"), clamp(k / 0.75, 0, 1)); if (k > 0.75) l.material.color.lerp(new THREE.Color("#4a2a14"), clamp((k - 0.75) / 0.35, 0, 1)); }
    oven.done.forEach((l, i) => { const q = s.loaves[i]; l.material.color.set(q === "golden" ? "#cf9450" : q === "pale" ? "#e2c896" : "#7a4a24"); });
    maryAtOven(s, dt, -1, s.phase === "stick" ? 0.7 : s.phase === "bake" ? 0.25 : 0.4 + s.reach * 0.3);
    // the round she is patting, between her hands
    if (!oven.pat) { oven.pat = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 10), M.dough); oven.pat.castShadow = true; scene.add(oven.pat); }
    oven.pat.visible = s.phase === "pat" && !!mary;
    if (oven.pat.visible) { const a = handOf(0, new THREE.Vector3()), b = handOf(1, new THREE.Vector3()); oven.pat.position.copy(a).add(b).multiplyScalar(0.5); oven.pat.position.y -= 0.02; const f = s.pats / 3; oven.pat.scale.set(1 + f * 0.35, 0.8 - f * 0.55 - s.reach * 0.1, 1 + f * 0.35); }
  },
  hud() {
    const s = this.s, d = D(); let h = titleH(this.icon, this.title, this.sub);
    h += "\x01" + stepsH(["Grind", "Mix", "Fire", "Bake"], 3);
    h += "\x01" + `<div class="abs clay pips"><span>🫓 loaves</span>${[0, 1, 2].map((i) => `<span class="loaf ${s.loaves[i] || ""}"></span>`).join("")}</div>`;
    if (s.end) return h + "\x01" + endCard(s, this);
    const [ox, oy] = scr(oven.g.position.clone().setY(OV.Hh));
    if (s.phase === "pat") {
      const [px, py] = oven.pat && oven.pat.visible ? scr(oven.pat.position) : [ox - 200, oy];
      h += "\x01" + at(px - 40, py - 90, "chip clay", `${gl("A", "👏", 1)} Pat it flat (${s.pats} of 3)`, `transform:translate(-100%,-50%) scale(${pulse()})`);
      h += "\x01" + helpH([`${gl("A", "👏")} pat the dough into a flat round`]);
    } else if (s.phase === "stick") {
      const on = s.hot.some((x) => Math.abs(x.a - (BACK + s.aim)) < d.patch);
      h += "\x01" + at(ox + 260, oy - 60, "chip clay", `${gl("A", "🫓", 1)} ${on ? "Slap it on now!" : "Slap it on a glowing spot"}`, `transform:translate(0,-50%) scale(${on ? pulse() * 1.04 : 1})`);
      h += "\x01" + helpH([`${gl("A", "🫓")} press the round onto the hot wall`, `<em>missed? It just comes back to your hand</em>`]);
    } else {
      const g0 = d.golden[0] / 1.1, g1 = d.golden[1] / 1.1;
      h += "\x01" + at(ox + 260, oy - 60, "chip clay" + (s.cook > d.golden[1] ? " warn" : ""), `${gl("X", "🤲", 1)} ${s.cook < d.golden[0] ? "Baking… wait for golden" : s.cook <= d.golden[1] ? "Golden! Peel it off" : "Quick, peel it off!"}`, `transform:translate(0,-50%) scale(${s.cook >= d.golden[0] ? pulse() : 1})`);
      h += "\x01" + at(ox + 260, oy + 0, "clay pips static", `<div class="meter brown" style="width:220px"><div class="band" style="left:${g0 * 100}%;width:${(g1 - g0) * 100}%"></div><div class="needle" style="left:${clamp(s.cook / 1.1, 0, 1) * 100}%"></div><span>golden</span></div>`);
      h += "\x01" + helpH([`${gl("X", "🤲")} peel the loaf off when it's golden`]);
    }
    return h;
  },
};


  const kit = { yardWall, M, OV, BACK, oven, onWall, wallPt, scr, at, pop, pulse, titleH, helpH, maryAtOven, handOf, lathe, box, cyl, ball, jarPts, std };          // the oven courtyard, for js/vg-rush.js
  const JOBS = { grind: J_GRIND, mix: J_MIX, fire: J_FIRE, bake: J_BAKE };
  return { kit, JOBS, scene, camera, setCam, IN, PREV, PRESS, touchHeld, tPress, pops, drawPops, fireScene, setMary: (m) => { mary = m; }, setHud: (h) => { hud = h; }, setJob: (j, last) => { job = j; jobDone = false; isLast = last; }, done: () => jobDone, cards: { J_GRIND, J_MIX, J_FIRE, J_BAKE } };
  }

  // ---------------------------------------------------------------- the stage HUD's look (scoped to .vb-root)
  let css = false;
  function addCss() {
    if (css) return; css = true;
    const st = document.createElement("style");
    st.textContent = `
body.vg-baking #village-screen > :not(canvas.vg-gl):not(.vb-root){visibility:hidden!important}
body.vg-baking #tc{display:none!important}
body.vg-baking #village-screen canvas.vg-gl.painted{filter:none}
.vb-root{position:absolute;left:calc(50% - 480px);top:calc(50% - 270px);width:1280px;height:720px;transform:scale(.75);transform-origin:0 0;pointer-events:none;z-index:40;color:#4a2e1a;font:700 15px Nunito,sans-serif;--gold:#b07a1e;--edge:#b0814e;--edgeD:#8a5e36}
.vb-root .clay{background:linear-gradient(#f7ecd4,#e9d6ae);border:2px solid #b0814e;box-shadow:0 3px 0 #8a5e36,0 6px 14px rgba(0,0,0,.3);color:#4a2e1a}
.vb-root .abs{position:absolute}
.vb-root .title{left:22px;top:18px;padding:8px 18px 8px 14px;border-radius:18px;display:flex;gap:12px;align-items:center}
.vb-root .title .ic{font-size:30px;line-height:1}.vb-root .title h1{margin:0;font:400 25px 'Lilita One',Nunito,sans-serif;letter-spacing:.4px;color:#5a3418}
.vb-root .title small{display:block;font:800 12.5px Nunito,sans-serif;color:#8a5e36}
.vb-root .steps{left:22px;top:92px;display:flex;gap:6px}
.vb-root .step{padding:5px 12px 5px 6px;border-radius:999px;font:900 14px Nunito,sans-serif;display:flex;gap:6px;align-items:center;opacity:.55}
.vb-root .step i{font-style:normal;display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#c9a777;color:#fff;font-size:13px}
.vb-root .step.on{opacity:1;transform:scale(1.06);background:linear-gradient(#fff4d8,#f1d996)}.vb-root .step.on i{background:#b07a1e}.vb-root .step.done{opacity:.9}.vb-root .step.done i{background:#5e9a46}
.vb-root .pips{right:22px;top:18px;padding:7px 14px;border-radius:999px;display:flex;gap:10px;align-items:center;font:900 15px Nunito,sans-serif}
.vb-root .chip{padding:6px 14px 6px 6px;border-radius:999px;display:flex;gap:8px;align-items:center;font:900 17px Nunito,sans-serif;white-space:nowrap;transform:translate(-50%,-50%)}
.vb-root .chip.warn{background:linear-gradient(#ffe4c8,#f3b98a);border-color:#b0562e;box-shadow:0 3px 0 #7a3a1e,0 6px 14px rgba(0,0,0,.3)}
.vb-root .chip.big{font-size:26px;padding:8px 20px 8px 8px}
.vb-root .pop{font:400 34px 'Lilita One',Nunito,sans-serif;color:#fff4d0;text-shadow:0 3px 0 #8a5e36,0 0 14px rgba(0,0,0,.4);transform:translate(-50%,-50%);white-space:nowrap}
.vb-root .pop.bad{color:#ffd0b8;text-shadow:0 3px 0 #8a2e1e,0 0 14px rgba(0,0,0,.4)}
.vb-root .help{left:22px;bottom:18px;padding:8px 18px;border-radius:999px;font:800 17px Nunito,sans-serif;display:flex;gap:14px;align-items:center;white-space:nowrap}
.vb-root .help span{display:flex;gap:6px;align-items:center}.vb-root .help em{font-style:normal;opacity:.72}
.vb-root .g{display:inline-grid;place-items:center;min-width:34px;height:34px;padding:0 8px;border-radius:17px;font:900 18px Nunito,sans-serif;color:#fff;background:radial-gradient(circle at 38% 30%,rgba(255,255,255,.55),rgba(255,255,255,0) 45%),var(--c,#666);box-shadow:inset 0 -3px 0 rgba(0,0,0,.28),0 2px 0 rgba(0,0,0,.25);text-shadow:0 1px 0 rgba(0,0,0,.35);flex:none}
.vb-root .g.big{min-width:46px;height:46px;border-radius:23px;font-size:24px}.vb-root .g.trig{border-radius:10px 10px 14px 14px;min-width:44px;font-size:15px}
.vb-root .g.key{border-radius:8px;color:#4a2e1a;text-shadow:none;--c:#f4ead8;border:2px solid #b8a080;font-size:15px;min-width:38px}
.vb-root .g.touch{--c:#c58a4c;border:3px solid #fff3d6}
.vb-root .ring{position:absolute;transform:translate(-50%,-50%)}
.vb-root .substeps{left:22px;top:140px;display:flex;gap:6px;font:800 13px Nunito,sans-serif}
.vb-root .substeps span{padding:3px 10px;border-radius:999px;background:rgba(247,236,212,.7);color:#8a6a48;border:1.5px solid #c9a777}
.vb-root .substeps span.on{background:#fff4d8;color:#4a2e1a;border-color:#b07a1e}.vb-root .substeps span.done{color:#4a7a34}
.vb-root .meter{position:relative;height:16px;border-radius:8px;background:#d9c29a;box-shadow:inset 0 2px 0 rgba(0,0,0,.15)}
.vb-root .meter .band{position:absolute;top:0;bottom:0;border-radius:8px;opacity:.9}
.vb-root .meter .fillm{position:absolute;left:0;top:0;bottom:0;border-radius:8px;background:#f6e2a8}
.vb-root .meter .needle{position:absolute;top:-5px;width:6px;height:26px;margin-left:-3px;border-radius:3px;background:#4a2e1a;box-shadow:0 0 0 2px #fff6dc}
.vb-root .meter span{position:absolute;top:20px;left:0;right:0;text-align:center;font:800 12px Nunito;color:#8a5e36}
.vb-root .meter.brown{background:linear-gradient(90deg,#f1e2c2,#e8c890 40%,#c98a44 65%,#7a4a24 85%,#3a2010)}
.vb-root .meter.brown .band{background:transparent;border:3px solid #5eb04a;box-sizing:border-box;top:-4px;bottom:-4px;border-radius:10px}
.vb-root .pips.static{padding:8px 14px 22px;right:auto}
.vb-root .gauge{padding:8px 10px 10px;border-radius:16px;transform:translate(0,-50%);text-align:center}
.vb-root .gauge .glab{font:900 13px Nunito;color:#8a5e36;margin-bottom:4px}
.vb-root .vbar{position:relative;width:30px;height:150px;border-radius:15px;background:#d9c29a;box-shadow:inset 0 2px 0 rgba(0,0,0,.15);overflow:hidden;margin:0 auto}
.vb-root .vbar .vband{position:absolute;left:0;right:0;background:#8cc46a}
.vb-root .vbar .vfill{position:absolute;left:4px;right:4px;bottom:0;border-radius:11px;background:linear-gradient(#a8d8f0,#5f9fc0);opacity:.9}
.vb-root .vbar.heat .vfill{background:linear-gradient(#ffe070,#f07a30 60%,#c0401a)}
.vb-root .beat{position:absolute;left:-75px;top:-75px;width:150px;height:150px;border-radius:50%;transform:scale(calc(.55 + var(--k) * .6));border:6px solid rgba(255,244,208,.75);box-shadow:0 0 0 3px rgba(138,94,54,.6);opacity:calc(.25 + (1 - var(--k)) * .7)}
.vb-root .beat.hot{border-color:#ffe070;box-shadow:0 0 0 3px #8a5e36,0 0 26px rgba(255,214,120,.9);opacity:1}
.vb-root .dotsrow{padding:6px 12px;border-radius:999px;display:flex;gap:6px}
.vb-root .dot{display:inline-block;width:16px;height:16px;border-radius:50%;background:#d9c29a;box-shadow:inset 0 -2px 0 rgba(0,0,0,.15)}
.vb-root .dot.on{background:radial-gradient(circle at 40% 35%,#fff4d8,#e8c890);box-shadow:0 0 0 2px #b07a1e}
.vb-root .loaf{width:28px;height:18px;border-radius:50%;background:#e3d6bc;opacity:.35;box-shadow:inset 0 -2px 0 rgba(0,0,0,.2)}
.vb-root .loaf.golden{background:#cf9450;opacity:1}.vb-root .loaf.pale{background:#e2c896;opacity:1}.vb-root .loaf.dark{background:#7a4a24;opacity:1}
.vb-root .card{left:50%;top:50%;width:560px;padding:18px 26px;border-radius:24px;text-align:center}
.vb-root .card .stars{font-size:44px;color:#e0a020;letter-spacing:6px;text-shadow:0 3px 0 #8a5e36;line-height:1}
.vb-root .card .stars i{font-style:normal;color:#d9c29a;text-shadow:none}
.vb-root .card h2{margin:8px 0 4px;font:400 32px 'Lilita One',Nunito,sans-serif;color:#5a3418}
.vb-root .card .what{margin:0 0 10px;font:800 16px Nunito;color:#6a4a2a}
.vb-root .card .verse{background:rgba(255,250,235,.8);border-radius:14px;padding:10px 14px;font:700 16px/1.35 Nunito;color:#4a2e1a}
.vb-root .card .verse b{color:#b07a1e}
.vb-root .card .era{margin:10px 0 8px;font:700 14px/1.4 Nunito;color:#6a4a2a;text-align:left}
.vb-root .card .next{display:flex;gap:10px;justify-content:center;align-items:center;font:900 18px Nunito;color:#5a3418}
.vb-root .tb{position:absolute;width:118px;height:118px;border-radius:50%;pointer-events:auto;display:grid;place-items:center;text-align:center;background:radial-gradient(circle at 38% 30%,#fbf1dc,#e2c592);border:3px solid #b0814e;box-shadow:0 4px 0 #8a5e36,0 8px 16px rgba(0,0,0,.35);font:900 15px Nunito,sans-serif;color:#4a2e1a;touch-action:none;-webkit-user-select:none;user-select:none}
.vb-root .tb.on{transform:translateY(3px)}.vb-root .tb b{display:block;font-size:40px;line-height:1.05}
.vb-root .xq{right:22px;bottom:18px;padding:6px 14px 6px 6px;border-radius:999px;display:flex;gap:8px;align-items:center;font:800 14px Nunito,sans-serif;opacity:.85}
.vb-root .xq.tap{pointer-events:auto;cursor:pointer}
`;
    document.head.appendChild(st);
  }
  function figureFor(e, h) {
    if (!e || !e.fig || typeof Figures === "undefined" || !Figures.ready(e.fig)) return null;
    try { return Figures.character(e.fig, { height: h, tint: e.tintFor ? e.tintFor(e.look) : e.tint, hero: e.kind === "player" }); } catch (err) { return null; }
  }

  // ---------------------------------------------------------------- run a list of jobs; returns { stars: [..], loaves } or null if stopped
  async function play(api, list) {
    addCss(); if (!inst) inst = create();
    const I = inst, p = api.player;
    const mary = figureFor(p, 1.6) || (Figures.ready("mary") ? Figures.character("mary", { height: 1.6, hero: true }) : null);
    if (!mary) return null;
    I.scene.add(mary.group); I.setMary(mary);
    const root = document.createElement("div"); root.className = "vb-root"; api.ui.screen.appendChild(root);
    const hud = document.createElement("div"); root.appendChild(hud); I.setHud(hud);
    const tb = document.createElement("div"); root.appendChild(tb);
    document.body.classList.add("vg-baking");
    api.lock(true); api.mgInput = true; Input.clear();
    api.stageScene = { scene: I.scene, camera: I.camera };
    for (const k in I.JOBS) I.JOBS[k].reset();
    const out = { stars: [], loaves: null };
    let quit = false, tbKey = null, quitTap = 0;
    I.PREV.A = I.PREV.X = I.PREV.wasA = I.IN.A = I.IN.X = I.touchHeld.A = I.touchHeld.X = 0;          // nothing held over from last time
    dbg = { auto: window.__vbAuto || (dbg ? dbg.auto : 0), job: null, s: null };          // __vbAuto: test autoplay
    try {
      for (let ji = 0; ji < list.length && !quit; ji++) {
        const name = list[ji], J = I.JOBS[name];
        J.reset(); I.setJob(name, ji === list.length - 1); I.pops.length = 0; I.setCam(...J.cam);
        dbg.job = name;
        for (;;) {
          const dt = (await api.frame()) || 1 / 30;
          if (!VG.isRunning()) { quit = true; break; }
          dbg.s = J.s;
          // touch buttons follow the job's current actions
          const acts = dev() === "touch" ? (J.touch() || []) : [], key = dev() + JSON.stringify(acts);
          if (key !== tbKey) {
            tbKey = key; tb.innerHTML = ""; I.touchHeld.A = I.touchHeld.X = 0;          // a button taken away under the finger is let go
            acts.forEach(([b, icon, label], i) => {
              const el = document.createElement("div"); el.className = "tb"; el.style.right = (36 + (acts.length - 1 - i) * 140) + "px"; el.style.bottom = (i % 2 ? 96 : 34) + "px";
              el.innerHTML = `<div><b>${icon}</b>${label}</div>`;
              el.addEventListener("pointerdown", (e) => { e.preventDefault(); I.touchHeld[b] = 1; I.tPress[b] = 1; el.classList.add("on"); });
              const up = () => { I.touchHeld[b] = 0; el.classList.remove("on"); }; el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.addEventListener("pointerleave", up);
              tb.appendChild(el);
            });
            const x = document.createElement("div"); x.className = "abs clay xq" + (dev() === "touch" ? " tap" : ""); x.innerHTML = `${gl("P", "✕")} stop`; x.addEventListener("pointerdown", () => { quitTap = 1; }); tb.appendChild(x);
          }
          const aP = Input.pressed("hop") | Input.pressed("jump") | I.tPress.A, xP = Input.pressed("act") | I.tPress.X;
          const aH = Input.held("hop") || Input.held("jump") || I.touchHeld.A, xH = Input.held("act") || I.touchHeld.X;
          I.tPress.A = I.tPress.X = 0;
          if (Input.pressed("pause") || quitTap) { quit = true; break; }
          let cur = { A: aH || aP ? 1 : 0, X: xH || xP ? 1 : 0 };
          if (dbg.auto) { const b = J.bot(J.s, dt) || {}; cur = { A: b.A || 0, X: b.X || 0 }; }
          // a press shorter than one frame still counts
          I.PRESS.A = !!(aP || (cur.A && !I.PREV.A)); I.PRESS.X = !!(xP || (cur.X && !I.PREV.X));
          if (dbg.auto) { I.PRESS.A = cur.A && !I.PREV.A; I.PRESS.X = cur.X && !I.PREV.X; }
          I.PREV.A = cur.A; I.PREV.X = cur.X; I.IN.A = cur.A; I.IN.X = cur.X;
          const wasEnd = J.s.end;
          J.update(dt); J.scene(dt);
          if (name !== "fire" && name !== "bake") I.fireScene({}, dt, 0.25, 0);
          if (!wasEnd && J.s.end) { Sound.sfx("chime"); }
          if (I.PRESS.A || I.PRESS.X) Sound.sfx("step");
          VG.paint(hud, J.hud(dt) + "\x01" + I.drawPops(dt));
          if (I.done()) { out.stars.push(J.s.stars || 2); if (name === "bake") out.loaves = J.s.loaves.slice(); break; }
        }
      }
    } finally {
      api.stageScene = null; hud.innerHTML = ""; root.remove();
      document.body.classList.remove("vg-baking");
      I.scene.remove(mary.group); I.setMary(null);
      api.mgInput = false; Input.clear(); api.lock(false);
    }
    return quit ? null : out;
  }
  // the same courtyard for the Baker's Rush (js/vg-rush.js)
  function courtyard() { addCss(); if (!inst) inst = create(); for (const k in inst.JOBS) inst.JOBS[k].reset(); return inst; }
  return { courtyard, figureFor, gl, dev, grind: (api) => play(api, ["grind"]), bake: (api) => play(api, ["mix", "fire", "bake"]), debug: () => dbg };

})();
