// Story levels: painted 2.5D side-scrollers.
//
// Layers, back to front: a painted backdrop canvas (sky to the walking ground), a
// transparent WebGL canvas with the blocky characters, platforms and pages, then a
// painted foreground canvas. The camera never tilts, so the painted ground and the
// 3D world scroll together at PPU stage pixels per world unit.
//
//   const L = Story.make(def);  L.start(exitCb);  L.isRunning();
//
// A level def gives its scene, chapter pages, a build(api) that places platforms,
// people and pages, and story beats that run in order as the level is walked.
// The player is their own character (see player.js). Jesus is a guide who walks
// ahead to the next story beat, and disciples who are called follow behind him.
const Story = (() => {
  // Tuned for snappy control (2026-12-09): quick to top speed, quick to stop, short hang time.
  const GRAV = -58, JUMP_V = 15.6, HOLD_GRAV = 0.62, MAX_RUN = 7.2, ACC = 95, DEC = 120, AIR_ACC = 65, FALL = 1.45, CUT = 0.5;
  const COYOTE = 0.1, BUFFER = 0.13, HALF = 0.45;
  const CAM_Z = 22, FOV = 32, GROUND_PX = 468;
  const VIEW_H = 2 * CAM_Z * Math.tan((FOV / 2) * Math.PI / 180);
  const PPU = 540 / VIEW_H;                          // stage pixels per world unit at z = 0
  const CAM_Y = (GROUND_PX - 270) / PPU;             // puts world y = 0 on the painted ground
  const $ = (s) => document.querySelector(s);
  const geo = new THREE.BoxGeometry(1, 1, 1);

  // ---------- painted textures for platforms
  const texCache = {};
  function painted(kind, w, h) {
    const key = `${kind}:${Math.round(w * 2)}:${Math.round(h * 2)}`;
    if (texCache[key]) return texCache[key];
    const P = PAL[kind] || PAL.rock, D = 40;
    const cw = Math.min(512, Math.max(32, Math.round(w * D))), ch = Math.min(512, Math.max(32, Math.round(h * D)));
    const c = document.createElement("canvas"); c.width = cw; c.height = ch;
    const g = c.getContext("2d");
    let seed = (cw * 31 + ch * 17 + kind.length * 7) | 0;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const gr = g.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, P[1]); gr.addColorStop(1, P[0]);
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    if (P.stones) {
      for (let y = 0; y < ch; y += 9 + r() * 5) for (let x = -r() * 12; x < cw;) {
        const sw = 12 + r() * 18, sh = 7 + r() * 4;
        g.fillStyle = shade(P[r() < 0.5 ? 0 : 1], (r() - 0.5) * 30); g.beginPath(); g.roundRect(x, y, sw, sh, 3); g.fill();
        g.fillStyle = "rgba(255,190,130,.16)"; g.fillRect(x, y, sw, 1.5);
        x += sw + 2;
      }
    }
    if (P.planks) for (let y = 0; y < ch; y += 10) { g.fillStyle = "rgba(40,20,10,.35)"; g.fillRect(0, y, cw, 1.5); }
    for (let i = 0; i < (cw * ch) / 30; i++) {
      g.fillStyle = shade(P[r() < 0.5 ? 0 : 1], (r() - 0.5) * 36).replace("rgb", "rgba").replace(")", ",.28)");
      g.beginPath(); g.ellipse(r() * cw, r() * ch, 3 + r() * 8, 1 + r() * 2.5, (r() - 0.5) * 0.6, 0, 6.283); g.fill();
    }
    g.fillStyle = P.rim || "rgba(255,220,170,.5)"; g.fillRect(0, 0, cw, 3);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return (texCache[key] = t);
  }
  function shade(hex, d) {
    const n = parseInt(hex.slice(1), 16), cl = (v) => Math.max(0, Math.min(255, Math.round(v + d)));
    return `rgb(${cl(n >> 16)},${cl((n >> 8) & 255)},${cl(n & 255)})`;
  }
  const PAL = {
    rock: ["#6a6058", "#9a9284"], sand: ["#a88a64", "#d8b88c"], wood: ["#6e4424", "#a8703a"],
    plank: ["#6e4424", "#a8703a"], basket: ["#8a6430", "#c89a58"], basalt: ["#25232a", "#46424a", "stones"], lime: ["#c8a882", "#ecd6b4"],
    cloth: ["#8a3a2e", "#c85a3e"], cloth2: ["#2e5a6a", "#4a8a9a"], jar: ["#8a4a2a", "#b8703e"], hull: ["#4a2e1e", "#7a5232"],
  };
  PAL.basalt.stones = true; PAL.basalt.rim = "rgba(255,160,100,.45)"; PAL.plank.planks = true; PAL.lime.stones = true;

  // One WebGL renderer for every story level (they share the same canvas).
  let shared = null;
  function sharedRenderer() {
    if (shared) return shared;
    shared = new THREE.WebGLRenderer({ canvas: $("#st-gl"), antialias: true, alpha: true });
    window.__wwjGL = shared;
    shared.setSize(960, 540, false); shared.setClearColor(0x000000, 0);
    shared.shadowMap.enabled = true; shared.shadowMap.type = THREE.PCFShadowMap;
    applyQuality();
    return shared;
  }
  // Quality steps. The game starts at the top step for the device and steps down by itself whenever
  // the frame rate stays low, so it keeps running smoothly on phones and older computers.
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  const QUALITY = [
    { pr: Math.min(DPR, 1.5), shadow: 2048 },
    { pr: Math.min(DPR, 1.2), shadow: 1536 },
    { pr: Math.min(DPR, 1.0), shadow: 1024 },
    { pr: 0.8, shadow: 1024 },
  ];
  let qi = 0, fpsT = 0, fpsN = 0, slowRuns = 0;
  function applyQuality(light) {
    if (!shared) return;
    const q = QUALITY[qi];
    shared.setPixelRatio(q.pr); shared.setSize(960, 540, false);
    if (light && light.shadow.mapSize.x !== q.shadow) { light.shadow.mapSize.set(q.shadow, q.shadow); if (light.shadow.map) { light.shadow.map.dispose(); light.shadow.map = null; } }
  }
  function watchFrameRate(dt, light) {
    if (document.hidden || dt <= 0 || dt > 0.25) return;
    fpsT += dt; fpsN++;
    if (fpsT < 2.5) return;
    const fps = fpsN / fpsT; fpsT = 0; fpsN = 0;
    if (fps < 48 && qi < QUALITY.length - 1) { if (++slowRuns >= 2) { qi++; slowRuns = 0; applyQuality(light); } }
    else slowRuns = 0;
  }

  function make(def) {
    let renderer, scene, camera, dirLight, shadowPlane, bgCtx, fgCtx, postCtx, ui, world = null, shadowAt = null;
    let running = false, paused = false, onExit = null, last = 0, t = 0;
    let player, jc, npcs = [], solids = [], pages = [], puffs = [], sparks = [], props = [];
    let dlg = null, camX = 0, beatI = 0, ended = false, reading = false, gotPages = new Set(), trail = [], followers = [];
    const cam = { lead: 0, goal: 0, v: 0 };
    let autoFired = new Set();
    let acts = [], mini = null, waters = [], movers = [], doves = [], wading = false;
    let promptFor = null, gateMsgAt = 0, built = false, guide = null, ab = Player.ability(), locked = false;

    // ---------- world building
    function block(x0, y0, z0, x1, y1, z1, kind, o = {}) {
      const mat = o.color ? Blocky.mat(o.color) : World3D.kindMat(kind);
      const g = o.color ? geo : World3D.worldUV(geo.clone(), (x0 + x1) / 2 + (o.parent ? 0 : 0), (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, (mat.map && mat.map.userData.world) || 2);
      const m = new THREE.Mesh(g, mat);
      m.scale.set(x1 - x0, y1 - y0, z1 - z0);
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      m.castShadow = o.cast !== false; m.receiveShadow = true;
      (o.parent || scene).add(m);
      return m;
    }
    const solid = (x0, x1, top, kind = "block") => solids.push({ x0, x1, top, kind });
    const api = {
      block, scene: () => scene,
      solid,
      rock(x0, x1, top, depth = 1.5) {        // a stepped, blocky boulder
        const w = x1 - x0;
        block(x0, -0.4, -depth / 2, x1, top - 0.35, depth / 2, "rock");
        block(x0 + 0.12, top - 0.4, -depth / 2 + 0.12, x1 - 0.12, top, depth / 2 - 0.12, "rock");
        block(x0 - 0.25, -0.4, -depth / 2 + 0.25, x0 + w * 0.35, Math.min(top * 0.55, top - 0.5), depth / 2 + 0.1, "rock");
        block(x1 - w * 0.3, -0.4, -depth / 2 - 0.15, x1 + 0.2, Math.min(top * 0.4, top - 0.6), depth / 2 - 0.3, "rock");
        block(x0 + 0.2, top - 0.06, -depth / 2 + 0.2, x1 - 0.2, top + 0.02, depth / 2 - 0.2, "", { color: "#b0a690", cast: false });
        solid(x0, x1, top);
      },
      crate(x0, y0, size = 1.3) {
        block(x0, y0, -0.65, x0 + size, y0 + size, 0.65, "plank");
        solid(x0, x0 + size, y0 + size);
      },
      basket(x0) {
        block(x0, 0, -0.5, x0 + 1.1, 0.9, 0.5, "basket");
        for (let k = 0; k < 3; k++) block(x0 + 0.12 + k * 0.32, 0.85, -0.25, x0 + 0.38 + k * 0.32, 1.0, 0.25, "", { color: "#c8d8e0", cast: false });
        solid(x0, x0 + 1.1, 0.95);
      },
      upturnedBoat(x0, x1) {
        block(x0, 0, -1, x1, 0.8, 1, "hull"); block(x0 + 0.4, 0.8, -0.8, x1 - 0.4, 1.3, 0.8, "wood");
        solid(x0, x1, 1.3);
      },
      jetty(x0, x1, top) {        // a low pier: too low to walk under, so it's a solid you climb onto
        block(x0, top - 0.25, -1.2, x1, top, 1.0, "plank");
        block(x0 + 0.05, -0.4, -1.1, x1 - 0.05, top - 0.25, 0.9, "", { color: "#3e2818" });
        for (let x = x0 + 0.3; x < x1; x += 2.6) block(x, -1, 0.9, x + 0.3, top - 0.25, 1.05, "", { color: "#5e3c22" });
        solid(x0, x1, top, top < 2.45 ? "block" : "oneway");
      },
      netRack(x) {
        block(x, 0, -2.3, x + 0.15, 2.8, -2.15, "", { color: "#5e432a" }); block(x + 4, 0, -2.3, x + 4.15, 2.8, -2.15, "", { color: "#5e432a" });
        block(x, 2.7, -2.3, x + 4.15, 2.85, -2.15, "", { color: "#5e432a" });
        const net = new THREE.MeshLambertMaterial({ color: "#efe2c2", transparent: true, opacity: 0.55 });
        for (let k = 0; k < 9; k++) { const m = block(x + 0.3 + k * 0.42, 0.8, -2.25, x + 0.34 + k * 0.42, 2.7, -2.23, ""); m.material = net; }
        for (let k = 0; k < 5; k++) { const m = block(x + 0.15, 0.9 + k * 0.4, -2.25, x + 4, 0.93 + k * 0.4, -2.23, ""); m.material = net; }
      },
      // a fishing boat drawn up at the water's edge, behind the path, with a mast and furled sail
      fishingBoat(x, z = -2.6) {
        const b = new THREE.Group();
        block(-3.2, 0, -1.1, 3.2, 0.9, 1.1, "hull", { parent: b }); block(-3.5, 0.9, -1.2, 3.5, 1.1, 1.2, "wood", { parent: b });
        block(-0.12, 1.1, -0.12, 0.12, 5.2, 0.12, "", { color: "#5a3518", parent: b }); block(0.12, 2.0, -0.06, 2.4, 4.8, 0.06, "", { color: "#ece5d2", parent: b });
        b.position.set(x, -0.2, z); scene.add(b); props.push({ g: b, bob: true, y: -0.2, ph: x });
        return b;
      },
      house(x0, x1, top, o = {}) {      // black basalt house: a solid block with a flat roof you can stand on
        const z0 = o.z0 ?? -1.4, z1 = o.z1 ?? 1.0;
        if (o.decor) o.door = o.door ?? true;
        block(x0, 0, z0, x1, top, z1, "basalt");
        block(x0 - 0.12, top, z0 - 0.1, x1 + 0.12, top + 0.18, z1 + 0.1, "", { color: "#2c2629" });
        if (o.door !== false) block((x0 + x1) / 2 - 0.4, 0, z1, (x0 + x1) / 2 + 0.4, Math.min(1.6, top - 0.3), z1 + 0.03, "", { color: "#120e10", cast: false });
        if (top > 2) {
          const wx = x0 + (x1 - x0) * 0.25;
          const lit = new THREE.MeshBasicMaterial({ color: "#ffc46e" });
          const w = block(wx, top - 1.0, z1, wx + 0.35, top - 0.6, z1 + 0.03, ""); w.material = lit;
        }
        if (!o.decor) solid(x0, x1, top + 0.18);
      },
      steps(x0, n, rise = 0.55, run = 0.8, kind = "basalt") {      // a stair of solid blocks going up to the right (or left if run < 0)
        for (let i = 0; i < n; i++) {
          const a = x0 + i * run, b = a + run, top = (i + 1) * rise;
          block(Math.min(a, b), 0, -0.9, Math.max(a, b), top, 0.9, kind); solid(Math.min(a, b), Math.max(a, b), top);
        }
      },
      awning(x0, x1, top, kind = "cloth") {      // market stall: a cloth roof high enough to walk under, landable from below
        top = Math.max(top, 2.5);                 // heads (about 2.3 tall) clear the cloth
        block(x0, top - 0.12, -1.1, x1, top, 0.9, kind);
        for (const x of [x0 + 0.1, x1 - 0.25]) block(x, 0, 0.75, x + 0.15, top - 0.12, 0.9, "", { color: "#5e432a" });
        block(x0 + 0.2, 0, -1.6, x1 - 0.2, 0.9, -1.0, "plank");     // the counter sits behind the path
        solid(x0, x1, top, "oneway");
      },
      jar(x0) { block(x0, 0, -0.35, x0 + 0.7, 0.9, 0.35, "jar"); solid(x0, x0 + 0.7, 0.9); },
      synagogue(x0, x1) {        // white limestone front with columns and steps
        const w = x1 - x0;
        block(x0, 0, -4.2, x1, 5.2, -3.2, "lime");
        block(x0 - 0.3, 5.2, -4.4, x1 + 0.3, 5.6, -2.0, "lime");
        for (let i = 0; i <= 6; i++) { const cx = x0 + 0.4 + (i * (w - 0.8)) / 6; block(cx - 0.3, 0.6, -2.6, cx + 0.3, 5.2, -2.0, "lime"); }
        block(x0 - 0.6, 0, -3.2, x1 + 0.6, 0.3, 0.9, "lime", { cast: false }); solid(x0 - 0.6, x1 + 0.6, 0.3);
        block(x0 - 0.2, 0.3, -3.2, x1 + 0.2, 0.6, -0.2, "lime", { cast: false }); solid(x0 - 0.2, x1 + 0.2, 0.6);
        block(x0 + w / 2 - 0.8, 0.6, -3.21, x0 + w / 2 + 0.8, 3.2, -3.18, "", { color: "#2a2018", cast: false });
      },
      page(x, y) { pages.push({ x, y, i: pages.length }); },
      // a river or shallows: waist-deep water you wade through, slower, with a current (units/s, + pushes right)
      water(x0, x1, depth = 0.9, current = -2.4, o = {}) {
        const mat = new THREE.MeshLambertMaterial({ color: o.color || "#5f97b0", transparent: true, opacity: 0.48, depthWrite: false });
        const m = block(x0, -0.5, -3.2, x1, depth, 2.2, "", { cast: false }); m.material = mat; m.receiveShadow = false;
        const sheen = new THREE.MeshBasicMaterial({ color: "#f4faff", transparent: true, opacity: 0.28, depthWrite: false });
        const top = block(x0, depth - 0.02, -3.2, x1, depth, 2.2, "", { cast: false }); top.material = sheen;
        const bank = (x) => block(x - 0.35, -0.3, -3.2, x + 0.35, 0.18, 2.2, "", { color: "#8a7458", cast: false });
        bank(x0); bank(x1);
        waters.push({ x0, x1, depth, current, mat, sheen, ripples: [] });
      },
      // a log drifting back and forth on the water: a moving platform that carries you
      log(x0, len, top, range = 4, speed = 0.6) {
        const g = new THREE.Group();
        block(0, -0.32, -0.5, len, 0, 0.5, "", { color: "#6a4a2e", parent: g });
        block(0.1, -0.3, -0.52, len - 0.1, -0.05, -0.48, "", { color: "#8a6a44", parent: g, cast: false });
        for (const e of [0, len - 0.12]) block(e, -0.3, -0.45, e + 0.12, -0.02, 0.45, "", { color: "#c8a878", parent: g, cast: false });
        g.position.set(x0, top, 0); scene.add(g);
        const so = { x0, x1: x0 + len, top, kind: "block", mover: true };
        solids.push(so);
        movers.push({ g, so, base: x0, len, range, speed, ph: Math.random() * 6, top });
      },
      npc(kind, x, name, line, o = {}) {
        const c = Blocky.character(o.look || Blocky.CAST[kind] || Blocky.CAST.villager1);
        // never stand inside a crate, jetty or wall: step up onto whatever is there
        let y = o.y || 0;
        for (let k = 0; k < 4; k++) for (const s of solids) if (x + 0.35 > s.x0 && x - 0.35 < s.x1 && s.top > y + 0.01 && s.top < y + 2.6) y = s.top;
        c.group.position.set(x, y, o.z ?? -0.6); scene.add(c.group);
        const n = { c, x, y, z: o.z ?? -0.6, name, line, kind, sick: !!o.sick, story: !!o.story, seeker: !!o.seeker, errand: !!o.errand, home: x };
        n.pose = { lean: n.sick ? 0.32 : 0, lie: o.lying ? 1 : 0, kneel: o.sitting ? 1 : 0, reach: 0, joy: 0, shake: 0, cradle: 0 };
        if (o.lying) block(x - 1.4, y, (o.z ?? -0.6) - 0.5, x + 0.4, y + 0.08, (o.z ?? -0.6) + 0.5, "", { color: "#c8a878", cast: false });
        npcs.push(n); return n;
      },
    };

    function build() {
      renderer = sharedRenderer();
      scene = new THREE.Scene();
      scene.fog = new THREE.Fog("#e8c8a8", 34, 95);
      camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.1, 200);
      const L = def.light;
      scene.add(new THREE.HemisphereLight(L.sky, L.ground, L.hemi));
      const fill = new THREE.DirectionalLight(L.fill, 0.55); fill.position.set(0, 4, 20); scene.add(fill);
      const rim = new THREE.DirectionalLight(L.sun, L.sunI * 0.45); rim.position.set(-L.dir[0] * 1.5, L.dir[1] * 0.6, -30); scene.add(rim);    // back light: bright edges on people and walls
      dirLight = new THREE.DirectionalLight(L.sun, L.sunI * 1.15);
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.set(QUALITY[qi].shadow, QUALITY[qi].shadow);
      // the shadow box covers the path and the scenery behind it (to z = -15), and moves in whole steps
      // so shadow edges never crawl or shimmer as the camera scrolls
      Object.assign(dirLight.shadow.camera, { left: -26, right: 26, top: 22, bottom: -10, near: 0.5, far: 90 });
      dirLight.shadow.bias = -0.0003; dirLight.shadow.normalBias = 0.025; dirLight.shadow.radius = 2;
      scene.add(dirLight); scene.add(dirLight.target);
      shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(400, 8), new THREE.ShadowMaterial({ opacity: 0.28 }));
      shadowPlane.rotation.x = -Math.PI / 2; shadowPlane.position.set(def.length / 2, 0.005, 0); shadowPlane.receiveShadow = true; scene.add(shadowPlane);
      def.build(api);
      world = World3D.build(scene, def, { waters });
      shadowPlane.visible = false;          // the real ground takes shadows now
      World3D.settle(npcs.map((n) => n.c.group), scene);
      for (const n of npcs) { const gp = n.c.group.position; n.x = gp.x; n.home = gp.x; n.z = gp.z; }
      // pages: glowing parchment leaves
      const glowTex = (() => {
        const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
        gr.addColorStop(0, "rgba(255,240,190,.9)"); gr.addColorStop(1, "rgba(255,220,150,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(c);
      })();
      for (const p of pages) {
        const g = new THREE.Group();
        block(-0.26, -0.34, -0.02, 0.26, 0.34, 0.02, "", { color: "#f4e8c8", parent: g });
        for (let k = 0; k < 4; k++) block(-0.18, 0.18 - k * 0.12, 0.021, 0.16 - (k === 3 ? 0.1 : 0), 0.2 - k * 0.12, 0.03, "", { color: "#8a7458", parent: g, cast: false });
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
        glow.scale.set(1.8, 1.8, 1); g.add(glow);
        g.position.set(p.x, p.y, 0); scene.add(g); p.g = g;
      }
      built = true;
    }

    // ---------- player
    function resetPlayer(x = def.startX || 1) {
      player = { x, y: 0, vx: 0, vy: 0, face: 1, ground: true, coyote: 0, buffer: 0, idle: 0 };
      jc.group.position.set(x, 0, 0);
      trail = [];
    }
    function landOn(prevY, y, x) {
      let best = null;
      for (const s of solids) {
        if (x + HALF < s.x0 || x - HALF > s.x1) continue;
        if (prevY >= s.top - 0.02 && y <= s.top && (!best || s.top > best.top)) best = s;
      }
      return best;
    }
    function gateX() { const b = def.beats[beatI]; return b ? b.gate : (allBeatsDone() ? Infinity : Infinity); }
    const allBeatsDone = () => beatI >= def.beats.length;
    function updatePlayer(dt) {
      const free = !dlg && !ended && !reading && !mini && !locked;
      const left = free && Input.held("left"), right = free && Input.held("right");
      const dir = (right ? 1 : 0) - (left ? 1 : 0);
      if (free && Input.pressed("jump")) player.buffer = BUFFER;
      const acc = (player.ground ? ACC : AIR_ACC) * ab.acc, maxRun = MAX_RUN * ab.run;
      if (dir) { const turning = Math.sign(player.vx) === -dir; player.vx += dir * acc * (turning ? 1.8 : 1) * dt; player.face = dir; }
      else { const d = (player.ground ? DEC : DEC * 0.45) * dt; player.vx = Math.abs(player.vx) <= d ? 0 : player.vx - Math.sign(player.vx) * d; }
      player.vx = Math.max(-maxRun, Math.min(maxRun, player.vx));
      player.coyote = player.ground ? COYOTE : player.coyote - dt;
      player.buffer -= dt;
      if (player.buffer > 0 && player.coyote > 0) {
        player.vy = JUMP_V * ab.jump; player.ground = false; player.coyote = 0; player.buffer = 0; player.cut = false;
        jc.squash = -0.6; Sound.sfx("jump"); puff(player.x, player.y + 0.05, 4);
      }
      const holding = free && Input.held("jump");
      if (!holding && player.vy > 0 && !player.cut) { player.vy *= CUT; player.cut = true; }   // let go early for a short hop
      const g = GRAV * (player.vy > 0 && holding ? HOLD_GRAV * ab.float : player.vy < 0 ? (holding && ab.float < 1 ? 0.8 : FALL) : 1);
      player.vy = Math.max(-28, player.vy + g * dt);
      const prevY = player.y, prevX = player.x;
      let nx = Math.max(-2, Math.min(def.length + 2, player.x + player.vx * dt));
      const gx = gateX();
      if (nx > gx) {
        nx = gx; player.vx = 0;
        if (t - gateMsgAt > 2.5) { gateMsgAt = t; flash(def.beats[beatI].blocked || "Someone here wants to speak with you."); Sound.sfx("denied"); }
      }
      player.x = nx;
      for (const s of solids) {
        if (s.kind !== "block" || player.y >= s.top - 0.05) continue;
        if (player.x + HALF > s.x0 && player.x - HALF < s.x1) { player.x = prevX <= s.x0 + 0.01 ? s.x0 - HALF : s.x1 + HALF; player.vx = 0; }
      }
      player.y += player.vy * dt;
      const wasGround = player.ground;
      player.ground = false;
      if (player.y <= 0 && player.vy <= 0) { player.y = 0; player.vy = 0; player.ground = true; if (!wasGround) { Sound.sfx("step"); jc.squash = 0.5; } }
      else if (player.vy <= 0) {
        const s = landOn(prevY, player.y, player.x);
        if (s) {
          if (!wasGround && player.vy < -6) { jc.squash = Math.min(1, -player.vy / 18); puff(player.x, s.top + 0.05, 6); Sound.sfx("step"); }
          player.y = s.top; player.vy = 0; player.ground = true;
        }
      }
      if (player.ground && Math.abs(player.vx) > 1 && Math.floor(t * 4.2) !== Math.floor((t - dt) * 4.2)) Sound.sfx("step");
      player.idle = dir || !player.ground ? 0 : player.idle + dt;
      jc.group.position.set(player.x, player.y, 0);
      jc.turn = player.idle > 0.6 || (dlg && player.ground) ? 0 : player.face * 1.2;
      Blocky.animate(jc, { speed: Math.abs(player.vx) / MAX_RUN, air: player.ground ? 0 : player.vy, dt, t });
    }

    // ---------- Jesus walks ahead to the next story beat; called disciples follow him
    const GUIDE_SPEED = 4.6, GUIDE_LEAD = 8, GUIDE_Z = -0.45;
    function heightAt(x) {
      let h = 0;
      for (const s of solids) if (s.kind !== "oneway" && x + 0.3 > s.x0 && x - 0.3 < s.x1 && s.top > h) h = s.top;
      return h;
    }
    // Shared walking physics for Jesus and the disciples: the same gravity and solid
    // obstacles as the player, a body half-width, hopping up onto anything in the way,
    // and landing on one-way platforms (jetties, awnings) when coming down onto them.
    const NPC_G = 58, NPC_HALF = 0.45;
    function floorAt(x, prevY) {
      let h = 0;
      for (const s of solids) {
        if (x + NPC_HALF <= s.x0 || x - NPC_HALF >= s.x1 || s.top <= h) continue;
        if (s.kind !== "oneway" || prevY >= s.top - 0.02) h = s.top;
      }
      return h;
    }
    function wallAhead(x, y, dir, reach) {        // tallest solid top just ahead that's above our feet
      let h = 0;
      for (const s of solids) {
        if (s.kind === "oneway" || s.top <= y + 0.12) continue;
        const front = x + dir * (NPC_HALF + reach);
        if (dir > 0 ? (s.x0 < front && s.x1 > x) : (s.x1 > front && s.x0 < x)) h = Math.max(h, s.top);
      }
      return h;
    }
    function walk(b, p, want, dt, accel = 9) {
      b.vx += (want - b.vx) * Math.min(1, dt * accel);
      const dir = Math.sign(want) || Math.sign(b.vx);
      if (b.ground && dir && Math.abs(b.vx) > 0.3) {
        const h = wallAhead(p.x, p.y, dir, 0.55 + Math.abs(b.vx) * 0.08);
        if (h && h - p.y < 4.2) { b.vy = Math.sqrt(2 * NPC_G * (h - p.y + 0.55)); b.ground = false; b.c.squash = -0.5; }
      }
      // move sideways only where the body fits (blocks are walls below their tops)
      const nx = p.x + b.vx * dt;
      let blocked = false;
      for (const s of solids) {
        if (s.kind === "oneway" || p.y >= s.top - 0.05) continue;
        if (nx + NPC_HALF > s.x0 && nx - NPC_HALF < s.x1) { blocked = true; break; }
      }
      if (!blocked) p.x = nx; else b.vx = 0;
      const prevY = p.y;
      b.vy = Math.max(-28, b.vy - NPC_G * (b.vy < 0 ? 1.3 : 1) * dt); p.y += b.vy * dt;
      const floor = floorAt(p.x, prevY);
      if (p.y <= floor) { if (!b.ground && b.vy < -5) b.c.squash = 0.4; p.y = floor; b.vy = 0; b.ground = true; }
      else if (p.y > floor + 0.02) b.ground = false;
    }
    function guideTarget() {
      if (guide.goTo) return guide.goTo.x;
      const b = def.beats[beatI];
      const x = b ? (b.at ?? b.gate - 1.2) : def.endX + 2;
      // stay within sight of the player, but never walk back toward them
      return Math.max(Math.min(x, player.x + GUIDE_LEAD), Math.min(guide.c.group.position.x, x));
    }
    function updateGuide(dt) {
      if (!guide || guide.hidden) return;
      const gp = guide.c.group.position;
      const walking = !dlg || guide.goTo;
      const dx = walking ? guideTarget() - gp.x : 0;
      const dir = Math.abs(dx) > 0.12 ? Math.sign(dx) : 0;
      // he walks, but hurries to catch up if the player has run on ahead of him
      const speed = GUIDE_SPEED + Math.max(0, Math.min(5, (player.x - gp.x - 2) * 1.2));
      const want = dir * Math.min(speed, Math.abs(dx) * 3 + 1);
      walk(guide, gp, want, dt, 8);
      gp.z += (GUIDE_Z - gp.z) * Math.min(1, dt * 4);
      guide.x = gp.x; guide.y = gp.y;
      if (Math.abs(guide.vx) > 0.4) guide.c.turn = Math.sign(guide.vx) * 1.2;
      else if (!dlg && Math.abs(player.x - gp.x) < 4) guide.c.turn = Math.sign(player.x - gp.x) * 0.5;
      else if (!dlg) guide.c.turn = 0;
      Blocky.animate(guide.c, { speed: Math.min(1, Math.abs(guide.vx) / MAX_RUN), air: guide.ground ? 0 : guide.vy, dt, t });
      if (guide.goTo && Math.abs(guideTarget() - gp.x) < 0.2 && guide.ground) { const cb = guide.goTo.cb; guide.goTo = null; if (cb) cb(); }
      // breadcrumbs for the disciples who follow him
      const lastT = trail[0];
      if (!lastT || Math.hypot(gp.x - lastT.x, gp.y - lastT.y) > 0.12) { trail.unshift({ x: gp.x, y: gp.y, f: Math.sign(guide.vx) || 1 }); if (trail.length > 200) trail.pop(); }
    }
    // Where the player's attention is: the person they're about to talk to, or who is speaking
    function focusX(self) {
      if (mini) return null;
      if (promptFor && promptFor.n && promptFor.n !== self) return promptFor.n.c.group.position.x;
      if (dlg) {
        const who = dlg.lines[dlg.i] && dlg.lines[dlg.i].who, n = who && npcBy(who);
        if (n && n !== self && !n.follow) return n.c.group.position.x;
        if (guide && guide !== self) return guide.c.group.position.x;
      }
      return null;
    }
    // Poses for acting out the story, applied after the walk/idle animation each frame
    function applyPose(n) {
      const P = n.pose; if (!P) return;
      const r = n.c.rig;
      r.rotation.x = P.lean + P.kneel * 0.12;
      r.rotation.z = -1.5708 * P.lie + (P.shake ? Math.sin(t * 42) * P.shake : 0);
      if (P.lie) r.position.y += 0.42 * P.lie;
      if (P.kneel) { r.position.y -= 0.42 * P.kneel; n.c.legs.forEach((l) => (l.rotation.x = -1.45 * P.kneel)); }
      if (P.reach) { n.c.arms[1].rotation.x = -1.5 * P.reach; n.c.arms[0].rotation.x = -0.4 * P.reach; }
      if (P.cradle) n.c.arms.forEach((a, i) => { a.rotation.x = -1.15 * P.cradle; a.rotation.z = (i ? 0.35 : -0.35) * P.cradle; });   // holding a child
      if (P.joy) {
        n.c.arms.forEach((a, i) => { a.rotation.x = -2.9 * P.joy; a.rotation.z = (i ? -0.5 : 0.5) * P.joy; });
        r.position.y += Math.abs(Math.sin(t * 9 + (n.x || 0))) * 0.55 * P.joy;
      }
    }
    function tween(n, key, to, dur, done) {
      if (!n.pose) n.pose = { lean: 0, lie: 0, kneel: 0, reach: 0, joy: 0, shake: 0, cradle: 0 };
      if (n.pose[key] === undefined) n.pose[key] = 0;
      const from = n.pose[key];
      acts.push({ t: 0, dur, fn: (k) => (n.pose[key] = from + (to - from) * (k * k * (3 - 2 * k))), done });
    }
    function wait(sec, fn) { acts.push({ t: 0, dur: sec, fn: () => {}, done: fn, lock: true }); }
    function beam(x, y = 0, z = -0.5, color = "#fff1b8") {       // a soft column of light from above
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 14, 20, 1, true),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.position.set(x, y + 7, z); scene.add(m);
      acts.push({ t: 0, dur: 2.2, fn: (k) => { m.material.opacity = Math.sin(k * Math.PI) * 0.35; m.scale.x = m.scale.z = 0.6 + k * 0.5; }, done: () => scene.remove(m) });
    }
    // townsfolk feel alive: neighbours turn to chat and take turns talking with their hands; anyone alone
    // glances up and down the street now and then. Story people (the sick, seekers, errands, posed) keep still.
    function plain(n) { const P = n.pose || {}; return !n.story && !n.seeker && !n.errand && !n.sick && !n.follow && !n.guide && !P.lie && !P.kneel && !P.joy && !P.reach && !P.cradle; }
    function idleTurn(n) {
      if (!plain(n)) { n.chat = null; return 0; }
      const gp = n.c.group.position;
      let mate = null, md = 2.6;
      for (const o of npcs) { if (o === n || !plain(o)) continue; const d = Math.abs(o.c.group.position.x - gp.x); if (d < md && Math.abs(o.c.group.position.y - gp.y) < 0.5) { md = d; mate = o; } }
      if (mate) { const side = Math.sign(mate.c.group.position.x - gp.x) || 1; n.chat = { side, lead: gp.x < mate.c.group.position.x }; return side * 1.1; }
      n.chat = null;
      const ph = (t * 0.22 + gp.x * 0.37) % 4;           // a slow, repeating look-around
      return ph < 1 ? 0 : ph < 2 ? 0.7 : ph < 3 ? 0 : -0.7;
    }
    function idleGesture(n) {
      const speaking = (Math.floor((t + (n.chat.lead ? 0 : 2.6)) / 2.6) % 2) === 0;
      const arm = n.c.arms[n.chat.side > 0 ? 0 : 1];
      if (speaking) { arm.rotation.x = -0.6 - Math.sin(t * 5 + n.x) * 0.35; n.c.head.rotation.x = 0; }
      else n.c.head.rotation.x = Math.max(0, Math.sin(t * 3 + n.x)) * 0.12;
    }

    // water (wading and current), drifting logs, doves
    function updateWorld(dt) {
      for (const m of movers) {
        const nx = m.base + Math.sin(t * m.speed + m.ph) * m.range * 0.5, dx = nx - m.so.x0;
        const riding = player.ground && Math.abs(player.y - m.so.top) < 0.03 && player.x + HALF > m.so.x0 && player.x - HALF < m.so.x1;
        m.so.x0 = nx; m.so.x1 = nx + m.len;
        m.g.position.x = nx; m.g.position.y = m.top + Math.sin(t * 2.1 + m.ph) * 0.04; m.g.rotation.z = Math.sin(t * 1.7 + m.ph) * 0.02;
        if (riding) player.x += dx;
      }
      const w = waters.find((q) => player.x > q.x0 && player.x < q.x1);
      const inWater = !!w && player.y < w.depth - 0.25;
      if (inWater) {
        player.x += w.current * dt;                                  // the current pushes you
        const cap = MAX_RUN * ab.run * 0.5;
        player.vx = Math.max(-cap, Math.min(cap, player.vx));
        if (Math.abs(player.vx) > 1 && Math.floor(t * 3) !== Math.floor((t - dt) * 3)) splash(player.x, w.depth, 3);
      }
      if (inWater !== wading) { wading = inWater; if (w || waters.length) { splash(player.x, (w || waters[0]).depth, 10); Sound.sfx("splash"); } }
      for (const q of waters) { q.sheen.opacity = 0.22 + Math.sin(t * 1.6) * 0.06; }
      doves = doves.filter((d) => d.update(dt));
    }
    // a story animation is playing (a miracle, a baptism, the dove, someone walking to their part): no new talks
    const storyBusy = () => acts.length > 0 || doves.some((d) => !d.landed) || npcs.some((n) => n.walkTo && n.walkTo.cb);
    function splash(x, y, n) {
      for (let i = 0; i < n; i++) {
        const m = block(0, 0, 0, 0.1, 0.1, 0.1, "", { color: i % 2 ? "#ffffff" : "#cfe6f0", cast: false });
        m.position.set(x + (Math.random() - 0.5) * 0.8, y, 0.3 + (Math.random() - 0.5) * 0.6);
        puffs.push({ m, vx: (Math.random() - 0.5) * 2.4, vy: 2 + Math.random() * 2.5, life: 0.6, g: 9 });
      }
    }
    // a white dove that glides down onto a point (Mark 1:10)
    function dove(tx, ty, tz, done) {
      const g = new THREE.Group(), white = "#fbf8f0";
      block(-0.22, -0.12, -0.12, 0.26, 0.12, 0.12, "", { color: white, parent: g, cast: false });
      block(0.2, 0.0, -0.09, 0.42, 0.2, 0.09, "", { color: white, parent: g, cast: false });
      block(0.4, 0.06, -0.03, 0.5, 0.12, 0.03, "", { color: "#e8a050", parent: g, cast: false });
      block(-0.42, -0.06, -0.1, -0.2, 0.04, 0.1, "", { color: "#efe8da", parent: g, cast: false });
      const wings = [-1, 1].map((sd) => { const w = new THREE.Group(); block(-0.18, -0.02, 0, 0.18, 0.03, 0.55 * sd, "", { color: white, parent: w, cast: false }); w.position.set(0, 0.08, 0.1 * sd); g.add(w); return { w, sd }; });
      const glow = new THREE.PointLight("#fff4c8", 2.2, 6); g.add(glow);
      const from = { x: tx - 6, y: ty + 9, z: tz - 1 }; let k = 0;
      g.position.set(from.x, from.y, from.z); scene.add(g);
      doves.push({ update(dt) {
        k = Math.min(1, k + dt / 4.2);
        const e = 1 - Math.pow(1 - k, 2.2);
        g.position.set(from.x + (tx - from.x) * e + Math.sin(k * 7) * (1 - k) * 1.2, from.y + (ty - from.y) * e, from.z + (tz - from.z) * e);
        const flap = k < 0.92 ? Math.sin(t * 16) * 0.9 : Math.sin(t * 5) * 0.25;
        for (const { w, sd } of wings) w.rotation.x = flap * sd;
        g.rotation.z = Math.sin(t * 2) * 0.08 - (1 - k) * 0.25;
        if (k >= 1 && !this.landed) { this.landed = true; sparkle(tx, ty - 0.4, "#fff6d0", 22, 1.6); if (done) done(); }
        if (this.landed) { this.hold = (this.hold || 0) + dt; if (this.hold > 6) { scene.remove(g); return false; } }
        return true;
      } });
    }
    // a soft full-screen glow (the heavens opening)
    function glow(a, dur = 1.2, color = "255,244,210") {
      let el = $("#st-glow");
      if (!el) { el = document.createElement("div"); el.id = "st-glow"; el.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:5;opacity:0;transition:opacity 1s ease"; $("#st-mini").after(el); }
      el.style.background = `radial-gradient(ellipse at 50% 0%, rgba(${color},.95), rgba(${color},.35) 45%, rgba(${color},0) 75%)`;
      el.style.transition = `opacity ${dur}s ease`; requestAnimationFrame(() => (el.style.opacity = a));
    }
    function updateFollowers(dt) {
      followers.forEach((n, i) => {
        const idx = Math.min(trail.length - 1, 11 + i * 10);
        const lead = guide ? guide.c.group.position : player;
        const p = n.c.group.position, target = trail[idx] || { x: lead.x - 1.4 * (i + 1), y: lead.y, f: 1 };
        // walk (and hop) along Jesus's path with real physics, never through things
        if (n.vx === undefined) { n.vx = 0; n.vy = 0; n.ground = true; }
        // when you go to talk with someone, step aside and stand back so nobody blocks them
        const fx = focusX(n);
        let tx = target.x, tz = -0.3 - (i % 2) * 0.4;
        if (fx != null) { const side = Math.sign(fx - player.x) || 1; tx = player.x - side * (1.5 + i * 1.05); tz = -1.6 - (i % 2) * 0.35; }
        const dx = tx - p.x;
        const want = Math.abs(dx) < 0.2 ? 0 : Math.sign(dx) * Math.min(9, Math.abs(dx) * 3 + 1.5);
        walk(n, p, want, dt, 10);
        p.z += (tz - p.z) * Math.min(1, dt * 3);
        const vx = n.vx;
        if (Math.abs(vx) > 0.4) n.c.turn = Math.sign(vx) * 1.2; else if (!dlg) n.c.turn = Math.sign(lead.x - p.x) * 0.5;
        Blocky.animate(n.c, { speed: Math.min(1, Math.abs(vx) / MAX_RUN), air: n.ground ? 0 : n.vy, dt, t: t + i });
        n.x = p.x; n.y = p.y;
      });
    }
    function puff(x, y, n, color = "#e6cfa0") {
      for (let i = 0; i < n; i++) {
        const m = block(0, 0, 0, 0.16, 0.16, 0.16, "", { color, cast: false });
        m.position.set(x + (Math.random() - 0.5) * 0.6, y + 0.1, (Math.random() - 0.5) * 0.6);
        puffs.push({ m, vx: (Math.random() - 0.5) * 2, vy: 1 + Math.random() * 1.5, life: 0.5, g: 4 });
      }
    }
    function sparkle(x, y, color = "#ffe08a", n = 18, up = 2.4) {
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true }));
        m.scale.setScalar(0.12); m.position.set(x + (Math.random() - 0.5) * 1.2, y + Math.random() * 2, (Math.random() - 0.5) * 0.8);
        scene.add(m); puffs.push({ m, vx: (Math.random() - 0.5) * 0.8, vy: up * (0.5 + Math.random()), life: 1.1, g: up < 0 ? 0 : -0.5, fade: true });
      }
    }

    // ---------- dialogue
    // The level's account: pages are passages, possibly from different books.
    // def.account = { title, pages: ["Luke 5:1-3", "Mark 1:16-18", ...] }
    const ACCOUNT = (() => {
      // older defs give chapter: { book, ch, pages: [[from, to], ...] }
      const refs = def.account ? def.account.pages : def.chapter.pages.map(([a, b]) => `${def.chapter.book} ${def.chapter.ch}:${a}-${b}`);
      const pg = refs.map((r) => {
        const m = /^(.+) (\d+):(\d+)(?:-(\d+))?$/.exec(r);
        return { ref: r, book: m[1], ch: +m[2], chapter: `${m[1]} ${m[2]}`, from: +m[3], to: +(m[4] || m[3]) };
      });
      const books = [...new Set(pg.map((p) => p.chapter))];
      return { title: def.account ? def.account.title : `${def.chapter.book} ${def.chapter.ch}`, pages: pg, label: books.join(", ") };
    })();
    // Scripture lines are spoken by the chosen narrator (Options: Speak Scripture in play).
    // Invented lines stay silent. The next line, or closing the box, stops the voice.
    function voice(l) {
      try {
        Narration.stop();
        if (!l || !l.ref || l.text || Settings.get("voiceLines") === "off") return;
        Narration.verse(Bible.current().id, l.ref);
      } catch (e) { /* narration is optional */ }
    }
    function verse(ref) { try { return Bible.verse(ref) || ""; } catch (e) { return ""; } }
    function abbr() { try { return Bible.current().abbr; } catch (e) { return "KJV"; } }
    function say(lines, onEnd) { dlg = { lines, i: 0, onEnd }; showLine(); }
    function showLine() {
      const l = dlg.lines[dlg.i];
      if (l.do) l.do();
      dlg.full = (l.ref && !l.text ? verse(l.ref) : l.text) || "";
      voice(l);
      dlg.shown = 0; dlg.start = t;
      ui.bubbleName.textContent = l.who || ""; ui.bubbleName.hidden = !l.who;
      ui.bubbleRef.textContent = l.ref && Settings.get("verseRefs") !== "off" ? `${l.ref} (${abbr()})` : "";
      dlg.at = l.who && !l.center ? headOf(l.who) : null;
      ui.bubble.classList.toggle("narration", !dlg.at);
      ui.bubble.hidden = false;
      ui.bubble.classList.remove("pop"); void ui.bubble.offsetWidth; ui.bubble.classList.add("pop");
      renderText(0);
    }
    function renderText(n) {
      const shown = document.createElement("span"); shown.textContent = dlg.full.slice(0, n);
      const rest = document.createElement("span"); rest.className = "rest"; rest.textContent = dlg.full.slice(n);
      ui.bubbleText.replaceChildren(shown, rest);
    }
    const cps = () => ({ slow: 28, normal: 55, fast: 120 }[Settings.get("textSpeed")] || 55);
    function updateDialogue() {
      if (!dlg) return;
      if (Input.pressed("jump") || Input.pressed("act")) {
        if (dlg.shown < dlg.full.length) dlg.start = -1e9;
        else { dlg.i++; if (dlg.i >= dlg.lines.length) { const cb = dlg.onEnd; dlg = null; voice(null); ui.bubble.hidden = true; if (cb) cb(); return; } showLine(); }
      }
      const n = Math.min(dlg.full.length, Math.floor((t - dlg.start) * cps()));
      if (n !== dlg.shown) { if (Math.floor(n / 3) !== Math.floor(dlg.shown / 3)) Sound.sfx("talk"); dlg.shown = n; renderText(n); }
      ui.bubbleMore.hidden = n < dlg.full.length;
      if (dlg.at) placeAbove(ui.bubble, dlg.at(), 16, true);
    }
    const tmp = new THREE.Vector3();
    function toScreen(p) { tmp.set(p.x, p.y, p.z || 0).project(camera); return { x: (tmp.x + 1) * 480, y: (1 - tmp.y) * 270 }; }
    function placeAbove(el, p, gap, tail) {
      const s = toScreen(p), w = el.offsetWidth, h = el.offsetHeight;
      let left = s.x - w / 2, top = s.y - h - gap;
      left = Math.max(10, Math.min(950 - w, left)); top = Math.max(60, top);
      el.style.left = left + "px"; el.style.top = top + "px";
      if (tail) el.style.setProperty("--tail", Math.max(18, Math.min(w - 18, s.x - left)) + "px");
    }
    const npcBy = (name) => npcs.find((m) => m.name === name);
    const heroName = () => (def.hero ? def.hero.name : Player.current().name);
    const headOf = (who) => () => {
      if (who === "You" || who === heroName()) return { x: player.x, y: player.y + Blocky.HEAD_TOP + 0.15, z: 0 };
      const n = npcBy(who); if (!n) return { x: player.x, y: Blocky.HEAD_TOP, z: 0 };
      const p = n.c.group.position; return { x: p.x, y: p.y + Blocky.HEAD_TOP + 0.15, z: p.z };
    };

    // ---------- story helpers available to beats
    const story = {
      say,
      flash,
      join(name) {
        const n = npcBy(name); if (!n || followers.includes(n)) return;
        n.follow = true; followers.push(n); sparkle(n.c.group.position.x, n.c.group.position.y, "#ffe8a8", 10);
        Sound.sfx("call");
      },
      // Healing: Jesus reaches out, light falls, the person straightens, stands, and rejoices.
      heal(name, done) {
        const n = npcBy(name); if (!n) { if (done) done(); return; }
        const p = n.c.group.position;
        if (guide) { guide.c.turn = Math.sign(p.x - guide.c.group.position.x) * 0.9; tween(guide, "reach", 1, 0.5); }
        beam(p.x, p.y, p.z); Sound.sfx("heal");
        wait(0.6, () => {
          n.sick = false; n.healed = true;
          sparkle(p.x, p.y, "#fff2b0", 28);
          tween(n, "lean", 0, 0.7); tween(n, "kneel", 0, 0.8); tween(n, "lie", 0, 1.0);
          wait(1.0, () => {
            n.c.squash = -0.8; n.hop = 0.6; tween(n, "joy", 1, 0.3);
            if (guide) tween(guide, "reach", 0, 0.6);
            wait(1.6, () => { tween(n, "joy", 0, 0.4); if (done) done(); });
          });
        });
      },
      // The unclean spirit: the man is shaken and cries out, darkness leaves him, then light.
      wisp(name, done) {
        const n = npcBy(name); if (!n) { if (done) done(); return; }
        const p = n.c.group.position;
        if (guide) tween(guide, "reach", 1, 0.4);
        Sound.sfx("rumble");
        tween(n, "shake", 0.28, 0.25);
        for (let i = 0; i < 30; i++) wait(0.2 + i * 0.045, () => sparkle(p.x + Math.sin(i) * 0.3, p.y + 1.4, i % 2 ? "#241830" : "#4a3060", 2, 2.6 + i * 0.05));
        wait(1.5, () => {
          tween(n, "shake", 0, 0.3);
          tween(n, "kneel", 1, 0.3);
          wait(0.5, () => { if (guide) tween(guide, "reach", 0, 0.6); if (done) done(); });
        });
      },
      // Lift someone lying ill by the hand (Mark 1:31)
      raise(name, done) {
        const n = npcBy(name); if (!n) { if (done) done(); return; }
        const p = n.c.group.position;
        if (guide) { guide.c.turn = Math.sign(p.x - guide.c.group.position.x) * 1.2; tween(guide, "reach", 1, 0.6); }
        wait(0.6, () => {
          beam(p.x, p.y, p.z); Sound.sfx("heal"); sparkle(p.x, p.y, "#fff2b0", 24);
          n.sick = false; n.healed = true;
          tween(n, "lie", 0, 1.4); tween(n, "lean", 0, 1.4);
          wait(1.5, () => { n.c.squash = -0.6; n.hop = 0.6; if (guide) tween(guide, "reach", 0, 0.6); if (done) done(); });
        });
      },
      // walk someone to a spot with the same physics as everyone else
      walkTo(name, x, cb, speed = 3.2) { const n = npcBy(name); if (!n) { if (cb) cb(); return; } n.walkTo = { x, cb, speed }; },
      // baptism: lowered back under the water and raised up again (Mark 1:5, 1:9)
      baptize(name, done, by) {
        const n = name === "Jesus" ? guide : npcBy(name); if (!n) { if (done) done(); return; }
        const p = n.c.group.position, b = by && npcBy(by);
        if (b) tween(b, "reach", 1, 0.4);
        tween(n, "lie", 0.85, 0.7, () => {
          splash(p.x, 0.9, 16); Sound.sfx("splash");
          wait(0.35, () => tween(n, "lie", 0, 0.6, () => {
            splash(p.x, 0.9, 10); sparkle(p.x, p.y + 0.6, "#e8f6ff", 12, 1.8);
            if (b) tween(b, "reach", 0, 0.5);
            if (name !== "Jesus") { tween(n, "joy", 1, 0.25); wait(1.2, () => tween(n, "joy", 0, 0.3)); }
            wait(0.5, () => { if (done) done(); });
          }));
        });
      },
      // the heavens open and the Spirit descends like a dove upon Jesus (Mark 1:10)
      heavens(done) {
        if (!guide) { if (done) done(); return; }
        const p = guide.c.group.position;
        glow(0.85, 1.6); Sound.sfx("unlock"); if (typeof Input !== "undefined" && Input.rumble) Input.rumble("big");
        const m = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.0, 22, 24, 1, true),
          new THREE.MeshBasicMaterial({ color: "#fff3c4", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        m.position.set(p.x, 11, p.z); scene.add(m);
        acts.push({ t: 0, dur: 1.6, fn: (k) => (m.material.opacity = 0.42 * k) });
        dove(p.x, p.y + Blocky.HEAD_TOP + 0.55, p.z, () => {
          wait(2.5, () => { glow(0, 2.5); acts.push({ t: 0, dur: 2.5, fn: (k) => (m.material.opacity = 0.42 * (1 - k)), done: () => scene.remove(m) }); });
          if (done) done();
        });
      },
      glow,
      showGuide(x, y = 0) { if (!guide) return; guide.hidden = false; guide.c.group.visible = true; guide.c.group.position.set(x, y, GUIDE_Z); guide.x = x; trail = []; },
      hideGuide() { if (!guide) return; guide.hidden = true; guide.c.group.visible = false; },
      celebrate(names, sec = 2.4) {
        for (const name of names) { const n = npcBy(name); if (!n) continue; tween(n, "joy", 1, 0.25); wait(sec, () => tween(n, "joy", 0, 0.4)); }
        Sound.sfx("chime");
      },
      kneel(name, on = true) { const n = npcBy(name); if (n) tween(n, "kneel", on ? 1 : 0, 0.5); },
      pose(name, key, v, dur = 0.4) { const n = name === "Jesus" ? guide : npcBy(name); if (n) tween(n, key, v, dur); },
      wait,
      minigame(game, done) {
        const cv = $("#st-mini"); cv.hidden = false; promptFor = null; ui.prompt.hidden = true;
        mini = game; Input.clear();
        game.start(cv, {
          say: (lines, cb) => say(lines, cb), busy: () => !!dlg, flash, me: () => Player.current(), t: () => t,
          end: () => { mini = null; cv.hidden = true; Input.clear(); if (done) done(); },
        });
      },

      goal(text) { ui.goal.hidden = !text; ui.goalText.textContent = text || ""; },
      npc: npcBy,
      sickLeft: () => npcs.filter((n) => n.sick).length,
      next: () => nextBeat(),
      guideBusy: () => !!(guide && guide.goTo),
      guideTo(x, cb) { if (!guide) { if (cb) cb(); return; } guide.goTo = { x, cb }; },
      me: () => Player.current(),
      // hooks for chapters with their own mini-games (see prologue.js)
      lock(v) { locked = !!v; if (v) { player.vx = 0; } },
      api, scene: () => scene, camera: () => camera, player: () => player, hero: () => jc, time: () => t,
      sparkle, puff, toScreen, busy: () => !!dlg || ended || reading || paused, solids: () => solids, isLocked: () => locked,
      teleport(x, y = 0) { player.x = x; player.y = y; player.vx = player.vy = 0; jc.group.position.set(x, y, 0); camX = Math.max(def.camMin ?? 6, x); cam.goal = camX; cam.v = 0; },
    };
    function nextBeat() {
      beatI++;
      const b = def.beats[beatI];
      story.goal(b ? b.goal : def.endGoal);
      if (b && b.onStart) b.onStart(story);
    }

    // ---------- talking: story beats and townsfolk
    function talkTarget() {
      const b = def.beats[beatI];
      let best = null, bd = 2.3;
      for (const n of npcs) {
        if (n.follow) continue;
        const p = n.c.group.position, d = Math.abs(p.x - player.x);
        // Jesus starts a beat only once he has reached the spot where it happens
        if (n.guide && !(b && b.npc === n.name && b.at != null && Math.abs(p.x - b.at) < 0.6 && !n.goTo)) continue;
        const isBeatN = b && (b.npc === n.name || (b.talk && b.talk(n, story)));
        if ((d < bd || (isBeatN && d < 2.3 && !(best && best.beat))) && Math.abs(p.y - player.y) < 1.6) {
          const isBeat = b && (b.npc === n.name || (b.talk && b.talk(n, story)));
          if (!isBeat && !n.line) continue;
          if (best && best.beat && !isBeat) continue;          // the story always comes first
          bd = isBeat ? d : d; best = { n, beat: isBeat ? b : null };
        }
      }
      return best;
    }
    function talk(tg) {
      const n = tg.n, p = n.c.group.position;
      Sound.sfx("select");
      n.c.turn = player.x < p.x ? -0.9 : 0.9;
      player.face = p.x > player.x ? 1 : -1;
      if (tg.beat) { tg.beat.run(story, n); return; }
      const lines = Array.isArray(n.line) ? n.line : [n.line];
      say(lines.map((text) => ({ who: n.name, text })), () => (n.c.turn = 0));
    }
    function promptText(tg) {
      if (tg.beat) return typeof tg.beat.prompt === "function" ? tg.beat.prompt(tg.n) : tg.beat.prompt;
      return `Talk to ${tg.n.name}`;
    }

    // ---------- pages and the chapter reader
    function collect(p) {
      gotPages.add(p.i); p.g.visible = false; Sound.sfx("chime"); sparkle(p.x, p.y - 0.4, "#fff0c0", 14);
      flash(`Page of your account found: ${ACCOUNT.pages[p.i].ref}`);
      updateCount();
    }
    function updateCount() {
      ui.count.textContent = `${gotPages.size} / ${pages.length}`;
      const el = ui.count.parentElement; el.classList.remove("got"); void el.offsetWidth; if (gotPages.size) el.classList.add("got");
    }
    // mode "end": the chapter page at the end of the level. mode "recap": opened from the
    // pause menu to read the pages found so far, then back to the pause menu.
    let recapOpen = false;
    function openReader(mode = "end") {
      const recap = mode === "recap";
      if (recap) { recapOpen = true; ui.pause.hidden = true; } else reading = true;
      Input.clear(); Sound.sfx(recap ? "select" : "unlock");
      ui.readerTitle.textContent = recap ? `Recap: ${ACCOUNT.title}` : ACCOUNT.title;
      ui.readerSub.textContent = recap
        ? `Pages of ${heroName()}'s account so far: ${gotPages.size} of ${pages.length}.`
        : gotPages.size === pages.length
        ? `${heroName()}'s account is complete. Here it is in the words of Scripture (${abbr()}).`
        : `${heroName()}'s account has ${gotPages.size} of ${pages.length} pages. Missing pages are left blank.`;
      const body = ui.readerBody; body.replaceChildren();
      ACCOUNT.pages.forEach((P, i) => {
        const a = P.from, b = P.to;
        const sec = document.createElement("section");
        sec.className = "pg" + (gotPages.has(i) ? "" : " missing");
        if (!gotPages.has(i)) {
          sec.textContent = recap ? `Page ${i + 1} not found yet: ${P.ref}.`
            : `Page ${i + 1} is missing: ${P.ref}. Go back and find it to read this part.`;
        } else {
          const h = document.createElement("div"); h.className = "pg-ref"; h.textContent = P.ref; sec.append(h);
          for (let v = a; v <= b; v++) {
            const txt = verse(`${P.chapter}:${v}`); if (!txt) continue;
            const sp = document.createElement("span"); sp.className = "v"; sp.dataset.v = `${P.chapter}:${v}`;
            const num = document.createElement("sup"); num.textContent = v;
            sp.append(num, document.createTextNode(txt + " "));
            sec.append(sp);
          }
        }
        body.append(sec);
      });
      body.scrollTop = 0;
      const missing = gotPages.size < pages.length;
      ui.readerBack.hidden = recap || !missing;
      ui.readerNext.hidden = recap; ui.readerTitleBtn.hidden = recap; ui.readerClose.hidden = !recap;
      // narration: a Read aloud button, and auto-read if it's switched on in Options
      const trId = (() => { try { return Bible.current().id; } catch (e) { return "kjv"; } })();
      const found = ACCOUNT.pages.filter((_, i) => gotPages.has(i));
      const canRead = (() => { try { return found.some((P) => Narration.has(trId, P.chapter)); } catch (e) { return false; } })();
      ui.readerRead.hidden = !canRead; setReadLabel(false);
      ui.readerCredit.textContent = canRead ? `Narrated by ${[...new Set(found.filter((P) => Narration.has(trId, P.chapter)).map((P) => Narration.credit(trId, Settings.get(`narrator.${trId}`), P.chapter)))].join(" and ")}` : "";
      if (canRead && !recap && Settings.get("autoRead") === "on") setTimeout(() => { if (reading) startReading(); }, 700);
      ui.readerNext.textContent = def.nextLabel || "Next level";
      ui.readerKeys.textContent = Input.device() === "pad"
        ? "D-pad left and right: choose  ·  A: select  ·  Up and down: scroll"
        : "Arrow keys: choose and scroll  ·  Enter: select";
      ui.reader.hidden = false;
      if (!recap) saveProgress();
      setTimeout(() => (canRead ? ui.readerRead : recap ? ui.readerClose : ui.readerNext).focus(), 50);
    }
    // End of the level: Scripture was already narrated in play, so reading the chapter is offered, not forced
    // (Bobby, 2026-12-09). Continue is the default button; the recap stays in the pause menu too.
    let endAsking = false;
    function endChoice() {
      reading = true; saveProgress();
      const missing = pages.length - gotPages.size, no = $("#st-confirm-no"), noLabel = no.textContent;
      const restore = () => { endAsking = false; no.textContent = noLabel; };
      endAsking = true;
      ask(def.endTitle || "Chapter complete", `You found ${gotPages.size} of ${pages.length} pages of ${heroName()}'s account.` + (missing ? " The recap shows which are missing, and you can go back for them." : " Read the whole account now, or go on?"),
        def.nextLabel || "Continue", () => { restore(); reading = false; stop("next"); });
      no.textContent = "Recap the chapter";
      no.onclick = () => { restore(); closeConfirm(true); reading = false; openReader(); };
      setTimeout(() => $("#st-confirm-yes").focus(), 40);
    }
    function closeRecap() {
      Narration.stop(); recapOpen = false; ui.reader.hidden = true;
      ui.pause.hidden = false; Sound.sfx("back"); $("#st-recap").focus();
    }

    // ---------- "are you sure?" before anything that leaves the level
    let confirmReturn = null;
    function ask(title, text, yesLabel, onYes) {
      confirmReturn = document.activeElement;
      $("#st-confirm-h").textContent = title; $("#st-confirm-p").textContent = text;
      $("#st-confirm-yes").textContent = yesLabel;
      $("#st-confirm-yes").onclick = () => { closeConfirm(true); onYes(); };
      $("#st-confirm-no").onclick = () => closeConfirm();
      $("#st-confirm").hidden = false; $("#st-confirm-dim").hidden = false;
      Sound.sfx("denied"); Input.clear();
      setTimeout(() => $("#st-confirm-no").focus(), 30);
    }
    const confirmOpen = () => !$("#st-confirm").hidden;
    function closeConfirm(chosen) {
      $("#st-confirm").hidden = true; $("#st-confirm-dim").hidden = true; Input.clear();
      if (!chosen) { Sound.sfx("back"); if (confirmReturn && confirmReturn.focus) confirmReturn.focus(); }
    }
    function setReadLabel(on) { ui.readerRead.innerHTML = on ? "&#10074;&#10074; Pause" : "&#9654; Read aloud"; }
    function highlight(v) {
      ui.readerBody.querySelectorAll(".v.now").forEach((el) => el.classList.remove("now"));
      const el = v && ui.readerBody.querySelector(`.v[data-v="${CSS.escape(v)}"]`);
      if (el) { el.classList.add("now"); const b = ui.readerBody, top = el.offsetTop - b.offsetTop; if (top < b.scrollTop + 20 || top > b.scrollTop + b.clientHeight - 60) b.scrollTo({ top: top - 40, behavior: "smooth" }); }
    }
    function startReading() {
      const trId = Bible.current().id;
      const segs = ACCOUNT.pages.filter((_, i) => gotPages.has(i)).map((P) => ({ chapter: P.chapter, from: P.from, to: P.to }));
      const ok = Narration.playList(trId, segs, {
        narrator: Settings.get(`narrator.${trId}`), volume: 1,
        onVerse: highlight, onEnd: () => { setReadLabel(false); highlight(0); },
      });
      setReadLabel(ok);
    }
    function toggleReading() {
      if (Narration.active()) setReadLabel(Narration.toggle());
      else startReading();
    }
    function saveProgress() {
      if (def.save) { def.save([...gotPages]); return; }
      try {
        const s = JSON.parse(localStorage.getItem("wwj.save") || "{}");
        s.completed = [...new Set([...(s.completed || []), def.n])].sort();
        s.pages = s.pages || {};
        s.pages[def.n] = [...new Set([...(s.pages[def.n] || []), ...gotPages])].sort();
        localStorage.setItem("wwj.save", JSON.stringify(s));
      } catch (e) { /* storage may be blocked */ }
    }
    // ---------- frame
    function frame(ts) {
      if (!running) return;
      const dt = Math.min(0.033, (ts - (last || ts)) / 1000); last = ts;
      if (Input.pressed("pause")) {          // Esc, Start or B: close the top thing first
        if (confirmOpen()) { if (endAsking) $("#st-confirm-yes").click(); else closeConfirm(); }
        else if (!$("#options-screen").hidden) { /* Options handles its own Back */ }
        else if (recapOpen) closeRecap();
        else if (!reading) togglePause();
      }
      if (!paused) {
        t += dt;
        updateDialogue();
        if (mini) mini.update(dt);
        updatePlayer(dt);
        updateGuide(dt);
        updateFollowers(dt);
        updateWorld(dt);
        if (def.update) def.update(dt, story);
        // talk prompt
        const tg = !dlg && !ended && !reading && !mini && !storyBusy() ? talkTarget() : null;
        if ((tg && tg.n) !== (promptFor && promptFor.n) || (tg && promptFor && tg.beat !== promptFor.beat)) {
          promptFor = tg;
          if (tg) {
            ui.promptName.textContent = promptText(tg);
            ui.prompt.classList.toggle("story", !!tg.beat);
            ui.prompt.hidden = false; ui.prompt.classList.remove("pop"); void ui.prompt.offsetWidth; ui.prompt.classList.add("pop");
            Sound.sfx("move");
          } else ui.prompt.hidden = true;
        }
        if (tg) { ui.promptKey.textContent = Input.glyph("act"); const p = tg.n.c.group.position; placeAbove(ui.prompt, { x: p.x, y: p.y + Blocky.HEAD_TOP + 0.3, z: p.z }, 6, true); }
        if (tg && Input.pressed("act")) { ui.prompt.hidden = true; promptFor = null; talk(tg); }
        if (!dlg && !mini) Input.pressed("act");
        // automatic beats (reaching a spot) and the end of the level
        const b = def.beats[beatI];
        if (!dlg && !mini && b && b.auto != null && !autoFired.has(beatI) && player.x >= b.auto) { autoFired.add(beatI); b.run(story); }
        if (!dlg && !ended && allBeatsDone() && player.x >= def.endX) {
          ended = true; ui.prompt.hidden = true;
          say(def.outro, endChoice);
        }
        // pages
        for (const p of pages) {
          if (gotPages.has(p.i)) continue;
          p.g.rotation.y = Math.sin(t * 2 + p.i) * 0.7; p.g.position.y = p.y + Math.sin(t * 2.6 + p.x) * 0.12;
          if (Math.abs(p.x - player.x) < 0.7 * ab.reach && Math.abs(p.y - (player.y + 1.1)) < 1.3 * (ab.reach > 1 ? 1.35 : 1)) collect(p);
        }
        for (const n of npcs) {
          if (n.follow || n.guide) continue;
          if (!n.walkTo && Math.abs(n.c.group.position.x - camX) > 18) continue;      // off screen: nothing to animate
          const dx = player.x - n.c.group.position.x;
          if (!dlg && !n.sick && Math.abs(dx) < 3.2) n.c.turn = Math.sign(dx) * 0.5;
          else if (!dlg) n.c.turn = idleTurn(n);
          if (n.walkTo) {        // story walking (s.walkTo): same physics as everyone else
            const gp = n.c.group.position, d = n.walkTo.x - gp.x;
            if (n.vx === undefined) Object.assign(n, { vx: 0, vy: 0, ground: true });
            walk(n, gp, Math.abs(d) > 0.15 ? Math.sign(d) * Math.min(n.walkTo.speed, Math.abs(d) * 3 + 0.8) : 0, dt, 8);
            n.c.turn = Math.abs(n.vx) > 0.3 ? Math.sign(n.vx) * 1.2 : n.c.turn; n.x = gp.x; n.y = gp.y;
            Blocky.animate(n.c, { speed: Math.min(1, Math.abs(n.vx) / MAX_RUN), dt, t });
            if (Math.abs(d) <= 0.15 && n.ground) { const cb = n.walkTo.cb; n.walkTo = null; n.home = gp.x; if (cb) cb(); }
            continue;
          }
          if (n.hop > 0) { n.hop -= dt; n.c.group.position.y = n.y + Math.max(0, Math.sin((0.6 - n.hop) / 0.6 * Math.PI)) * 0.7; }
          Blocky.animate(n.c, { speed: 0, dt, t: t + n.x });
          if (!dlg && n.chat) idleGesture(n);
        }
        // run story animations; callbacks may queue new ones, which join on the next frame
        { const run = acts; acts = []; const keep = [];
          for (const a of run) { a.t += dt; const k = Math.min(1, a.t / a.dur); a.fn(k, dt); if (k >= 1) { if (a.done) a.done(); } else keep.push(a); }
          acts = keep.concat(acts); }
        for (const n of npcs) applyPose(n);
        puffs = puffs.filter((p) => {
          p.life -= dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.vy -= p.g * dt;
          if (p.fade) p.m.material.opacity = Math.max(0, p.life); else p.m.scale.setScalar(Math.max(0.01, p.life * 0.36));
          if (p.life <= 0) { scene.remove(p.m); return false; }
          return true;
        });
        props.forEach((o) => { if (o.bob) { o.g.position.y = o.y + Math.sin(t * 1.1 + o.ph) * 0.06; o.g.rotation.z = Math.sin(t * 0.9 + o.ph) * 0.03; } });
      }
      // Camera: holds still inside a dead zone, eases in a small look-ahead from actual
      // speed (not facing, so turning around doesn't swing the view), and follows with a
      // critically damped spring so it never lurches. It never tilts, keeping the painted ground aligned.
      const runK = Math.max(-1, Math.min(1, player.vx / MAX_RUN));
      cam.lead += (runK * 1.6 - cam.lead) * Math.min(1, dt * 1.6);
      const focus = player.x + cam.lead, DZ = 1.1;
      if (focus > cam.goal + DZ) cam.goal = focus - DZ; else if (focus < cam.goal - DZ) cam.goal = focus + DZ;
      const goal = Math.max(def.camMin ?? 6, Math.min(def.length - 6, cam.goal));
      const w = 5.5, x = camX - goal, a = -w * w * x - 2 * w * cam.v;
      cam.v += a * dt; camX += cam.v * dt;
      camera.position.set(camX, CAM_Y, CAM_Z); camera.lookAt(camX, CAM_Y, 0);
      const sx0 = Math.round(camX / 4) * 4;
      if (sx0 !== shadowAt) { shadowAt = sx0; dirLight.position.set(sx0 + def.light.dir[0] * 2, def.light.dir[1] * 2, def.light.dir[2] * 2); dirLight.target.position.set(sx0, 0, -4); dirLight.target.updateMatrixWorld(); }
      const env = Backdrop.env();
      if (world) world.update(dt, t, camX, env);
      if (scene.fog && env.fog !== scene.userData.fogC) { scene.fog.color.set(env.fog); scene.userData.fogC = env.fog; }
      shadowPlane.position.x = camX;
      if (def.journey) Journey.set(def.journey[0] + (def.journey[1] - def.journey[0]) * Math.max(0, Math.min(1, player.x / def.endX)));
      Backdrop.drawBack(bgCtx, camX * PPU, t);
      renderer.render(scene, camera);
      watchFrameRate(dt, dirLight);
      // keep the blurred foreground from hiding you or whoever you're with
      const sx = (x) => 480 + (x - camX) * PPU, holes = [{ x: sx(player.x), y: GROUND_PX - 70, r: 170, a: dlg ? 1 : 0.8 }];
      const fx = focusX(null); if (fx != null) holes.push({ x: sx(fx), y: GROUND_PX - 70, r: 170, a: 1 });
      Backdrop.drawFront(fgCtx, camX * PPU, t, holes);
      requestAnimationFrame(frame);
    }
    let flashTimer;
    function flash(m) { ui.flash.textContent = m; ui.flash.hidden = false; clearTimeout(flashTimer); flashTimer = setTimeout(() => (ui.flash.hidden = true), 3400); }
    function togglePause() { paused = !paused; ui.pause.hidden = !paused; Input.clear(); if (paused) $("#st-resume").focus(); }

    // ---------- public
    function bindUi() {
      ui = {
        screen: $("#story-screen"),
        bubble: $("#st-bubble"), bubbleName: $("#st-name"), bubbleRef: $("#st-ref"), bubbleText: $("#st-text"), bubbleMore: $("#st-more"),
        prompt: $("#st-prompt"), promptName: $("#st-prompt-name"), promptKey: $("#st-prompt-key"),
        count: $("#st-count"), flash: $("#st-flash"), pause: $("#st-pause"), goal: $("#st-goal"), goalText: $("#st-goal-text"),
        reader: $("#st-reader"), readerTitle: $("#st-reader-h"), readerSub: $("#st-reader-sub"), readerBody: $("#st-reader-body"),
        readerClose: $("#st-reader-close"), readerKeys: $("#st-reader-keys"),
        readerRead: $("#st-reader-read"), readerCredit: $("#st-reader-credit"), readerNext: $("#st-reader-next"), readerBack: $("#st-reader-back"), readerTitleBtn: $("#st-reader-title"),
        locA: $("#st-loc-a"), locB: $("#st-loc-b"), banner: $("#st-banner"),
      };
      // buttons are shared by both levels, so rebind them for whoever is running
      $("#st-resume").onclick = togglePause;
      $("#st-quit").onclick = () => ask("Quit to the title screen?", "Your progress in this level so far will be lost.", "Quit", () => { togglePause(); stop(); });
      $("#st-recap").onclick = () => openReader("recap");
      $("#st-options").onclick = () => { ui.pause.hidden = true; WWJ.openOptions(() => { ui.pause.hidden = false; Input.clear(); $("#st-options").focus(); }); };
      ui.readerClose.onclick = closeRecap;
      ui.readerRead.onclick = toggleReading;
      ui.readerNext.onclick = () => ask(`${def.nextLabel || "Go on to the next level"}?`, "This chapter page will close. Your pages are saved.", "Go on", () => stop("next"));
      ui.readerTitleBtn.onclick = () => ask("Return to the title screen?", "This chapter page will close. Your pages are saved.", "Go to title", () => stop());
      ui.readerBack.onclick = () => { Narration.stop(); ui.reader.hidden = true; reading = false; ended = false; Input.clear(); player.x = Math.min(player.x, def.endX - 3); flash("Find the missing pages, then walk on to finish."); };
    }
    function start(exitCb) {
      onExit = exitCb;
      bindUi();
      Journey.mount($("#st-journey"));
      const bg = $("#st-bg"), fg = $("#st-fg"), dpr = Math.min(2, window.devicePixelRatio || 1);
      for (const c of [bg, fg]) { c.width = 960 * dpr; c.height = 540 * dpr; }
      bgCtx = bg.getContext("2d"); fgCtx = fg.getContext("2d");
      const post = $("#st-post"); if (post) { post.width = 4; post.height = 4; }
      Backdrop.setDress(true);
      Backdrop.setScene(def.scene, bg.width, bg.height);
      if (!built) build();
      restart();
      running = true; last = 0;
      requestAnimationFrame(frame);
    }
    function restart() {
      // rebuild people so callings and healings start fresh
      for (const n of npcs) scene.remove(n.c.group);
      npcs = []; followers = [];
      def.people(api);
      // the player's own character, and Jesus walking just ahead
      if (jc) scene.remove(jc.group);
      jc = Blocky.character(def.hero ? def.hero.look : Player.blocky()); scene.add(jc.group);
      ab = def.hero ? { jump: 1, run: 1, acc: 1, float: 1, reach: 1, ...(def.hero.fx || {}) } : Player.ability();
      locked = false;
      resetPlayer();
      const gx = (def.startX || 1) + 3;
      guide = null;
      if (def.guide !== false) {
        guide = api.npc("jesus", def.guideHidden ? -30 : gx, "Jesus", null, { z: GUIDE_Z });
        Object.assign(guide, { guide: true, vx: 0, vy: 0, ground: true, goTo: null, hidden: !!def.guideHidden });
        if (guide.hidden) guide.c.group.visible = false;
      }
      for (const name of def.startFollowers || []) { const n = npcBy(name); if (n) { n.follow = true; followers.push(n); n.c.group.position.set(gx - 1.2 * (followers.length), 0, -0.6); } }
      dlg = null; ended = false; reading = false; recapOpen = false; paused = false; promptFor = null; beatI = 0; gotPages = new Set(); autoFired = new Set(); mini = null; acts = []; doves = [];
      pages.forEach((p) => (p.g.visible = true));
      [ui.bubble, ui.prompt, ui.flash, ui.pause, ui.reader, $("#st-confirm"), $("#st-confirm-dim")].forEach((el) => (el.hidden = true));
      ui.locA.textContent = def.place; ui.locB.textContent = def.sub;
      updateCount();
      story.goal(def.beats[0].goal);
      for (const id of ["pr-tint", "pr-fade", "pr-glory"]) { const o = document.getElementById(id); if (o) { o.style.transition = "none"; o.style.opacity = "0"; } }   // prologue overlays never carry over
      if (def.onStart) def.onStart(story);
      camX = Math.max(def.camMin ?? 6, player.x); cam.goal = camX; cam.v = 0; cam.lead = 0; t = 0; Input.clear();
      ui.banner.querySelector(".a").textContent = def.title; ui.banner.querySelector(".b").textContent = `${def.label || `Level ${def.n}`} · ${ACCOUNT.label}`;
      ui.banner.hidden = false; ui.banner.classList.remove("show"); void ui.banner.offsetWidth; ui.banner.classList.add("show");
      setTimeout(() => { if (running && !dlg) say(def.intro, () => flash(def.pagesHint || `Write your account: find all ${pages.length} pages to read at the end.`)); }, 3300);
    }
    function stop(reason) {
      Backdrop.setDress(false);
      running = false; Input.clear(); Narration.stop();
      [ui.bubble, ui.prompt, ui.flash, ui.pause, ui.reader, ui.banner, $("#st-confirm"), $("#st-confirm-dim")].forEach((el) => (el.hidden = true));
      if (onExit) onExit(reason);
    }
    return { start, isRunning: () => running, screen: "#story-screen", debug: () => ({ player, beatI, gotPages, pages, npcs, solids, guide, endChoice }) };
  }
  return { make, PPU };
})();
