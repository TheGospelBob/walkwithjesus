// 3D scenery for the story levels, in the pixel-stone look Bobby approved (Capernaum mockup, 2026-12-09).
//
//   World3D.kindMat(kind)            pixel-textured material for a story.js block kind (rock, basalt, lime, plank...)
//   World3D.worldUV(geo, cx..., wsz) gives a box world-unit UVs so one small texture tiles at the same size everywhere
//   const w = World3D.build(scene, def, opts)   ground, set dressing behind the path, lamps, living townsfolk
//   w.update(dt, t, camX, env)        animates townsfolk, lamps and water
//   World3D.bloom(ctx, sources)       bright-pass glow (drawn on a canvas that blends with "screen")
//
// Themes per backdrop scene id: town, shore, river, desert, hills, night, temple. Scenery is placed only where
// the level itself has built nothing, so story props (synagogues, stables, jetties) never double up.
const World3D = (() => {
  // ---------- pixel textures
  function rnd(seed) { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let q = Math.imul(a ^ (a >>> 15), 1 | a); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; }
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const rgb = (c) => `rgb(${c.map((v) => Math.max(0, Math.min(255, v | 0))).join(",")})`;
  const shade = (c, k) => c.map((v) => v * k);
  function pixTex(size, paint, world = 1.4) {
    const cv = document.createElement("canvas"); cv.width = cv.height = size; const g = cv.getContext("2d"); paint(g, size);
    const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.userData.world = world; return t;
  }
  function bricks(base, o = {}) {
    const r = rnd(o.seed || 7), B = hex(base), bw = o.bw || 8, bh = o.bh || 4;
    return pixTex(32, (g, n) => {
      g.fillStyle = rgb(shade(B, 0.45)); g.fillRect(0, 0, n, n);
      for (let y = 0; y < n; y += bh) {
        const off = (y / bh) % 2 ? bw / 2 : 0;
        for (let x = -off; x < n; x += bw) {
          const w = bw - 1 + (r() < 0.2 ? -2 : 0), c = shade(B, 0.82 + r() * 0.3);
          const tint = r() < 0.12 ? [10, 4, -6] : r() < 0.1 ? [-8, -4, 6] : [0, 0, 0];
          g.fillStyle = rgb(c.map((v, i) => v + tint[i])); g.fillRect(x, y, w, bh - 1);
          g.fillStyle = rgb(shade(c, 1.18)); g.fillRect(x, y, w, 1);
          g.fillStyle = rgb(shade(c, 0.78)); g.fillRect(x, y + bh - 2, w, 1);
          if (r() < 0.25) { g.fillStyle = rgb(shade(c, 0.88)); g.fillRect(x + 1 + ((r() * (w - 3)) | 0), y + 1, 1 + (r() < 0.5), 1); }
          if (o.moss && r() < 0.08) { g.fillStyle = "rgba(90,110,50,.55)"; g.fillRect(x, y + bh - 2, w * 0.6, 1); }
        }
      }
    }, o.world || 1.4);
  }
  function rough(base, o = {}) {      // natural rock: irregular slabs with cracks
    const r = rnd(o.seed || 21), B = hex(base);
    return pixTex(32, (g, n) => {
      g.fillStyle = rgb(shade(B, 0.55)); g.fillRect(0, 0, n, n);
      for (let i = 0; i < 26; i++) { const x = (r() * n) | 0, y = (r() * n) | 0, w = 4 + ((r() * 9) | 0), h = 3 + ((r() * 5) | 0), c = shade(B, 0.78 + r() * 0.38);
        for (const [ox, oy] of [[0, 0], [-n, 0], [0, -n], [-n, -n]]) { g.fillStyle = rgb(c); g.fillRect(x + ox, y + oy, w, h); g.fillStyle = rgb(shade(c, 1.16)); g.fillRect(x + ox, y + oy, w, 1); g.fillStyle = rgb(shade(c, 0.8)); g.fillRect(x + ox + w - 1, y + oy + 1, 1, h - 1); } }
      for (let i = 0; i < 40; i++) { g.fillStyle = rgb(shade(B, 0.6 + r() * 0.6)); g.fillRect((r() * n) | 0, (r() * n) | 0, 1, 1); }
    }, o.world || 2);
  }
  function planks(base, o = {}) {
    const r = rnd(o.seed || 3), B = hex(base);
    return pixTex(32, (g, n) => {
      for (let y = 0; y < n; y += 4) { const c = shade(B, 0.8 + r() * 0.35); g.fillStyle = rgb(c); g.fillRect(0, y, n, 4); g.fillStyle = rgb(shade(c, 0.6)); g.fillRect(0, y + 3, n, 1);
        g.fillStyle = rgb(shade(c, 1.15)); g.fillRect(0, y, n, 1); for (let k = 0; k < 2; k++) { g.fillStyle = rgb(shade(c, 0.7)); g.fillRect((r() * n) | 0, y + 1, 1, 2); } }
    }, o.world || 2);
  }
  function stripes(cols, world = 2) {
    return pixTex(32, (g, n) => { cols.forEach((c, i) => { g.fillStyle = c; g.fillRect((i * n) / cols.length, 0, n / cols.length, n); });
      g.fillStyle = "rgba(0,0,0,.12)"; for (let y = 0; y < n; y += 2) g.fillRect(0, y, n, 1); }, world);
  }
  function noiseTex(base, amt, world = 2, seed = 5, o = {}) {
    const r = rnd(seed), B = hex(base);
    return pixTex(32, (g, n) => {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = rgb(shade(B, 1 - amt / 2 + r() * amt)); g.fillRect(x, y, 1, 1); }
      if (o.pebbles) for (let i = 0; i < o.pebbles; i++) { const x = (r() * n) | 0, y = (r() * n) | 0, c = hex(o.pc || base); g.fillStyle = rgb(shade(c, 0.9 + r() * 0.4)); g.fillRect(x, y, 2, 1); g.fillStyle = rgb(shade(c, 0.6)); g.fillRect(x, y + 1, 2, 1); }
      if (o.blades) for (let i = 0; i < o.blades; i++) { const x = (r() * n) | 0, y = (r() * n) | 0; g.fillStyle = rgb(shade(hex(o.bc), 0.85 + r() * 0.5)); g.fillRect(x, y, 1, 2); }
    }, world);
  }
  function paving(base, seed = 11) {
    const r = rnd(seed), B = hex(base);
    return pixTex(32, (g, n) => { g.fillStyle = rgb(shade(B, 0.5)); g.fillRect(0, 0, n, n);
      for (let y = 0; y < n; y += 8) for (let x = (y / 8) % 2 ? -5 : 0; x < n; x += 10) { const c = shade(B, 0.82 + r() * 0.3); g.fillStyle = rgb(c); g.fillRect(x, y, 9, 7); g.fillStyle = rgb(shade(c, 1.15)); g.fillRect(x, y, 9, 1); g.fillStyle = rgb(shade(c, 0.85)); g.fillRect(x + 2 + ((r() * 5) | 0), y + 3, 2, 1); } }, 2.4);
  }
  function weave(base) {
    const B = hex(base);
    return pixTex(16, (g, n) => { for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) { const k = ((x + y) / 2) % 2 ? 0.8 : 1.1; g.fillStyle = rgb(shade(B, k)); g.fillRect(x, y, 2, 2); } }, 0.8);
  }

  let TEX = null, MAT = null;
  const lam = (map, color) => new THREE.MeshLambertMaterial(color ? { map, color } : { map });
  function lib() {
    if (MAT) return MAT;
    TEX = {
      stone: bricks("#b09880", { seed: 1, moss: true }), stoneDark: bricks("#94806e", { seed: 2, moss: true }),
      basalt: bricks("#7a7076", { seed: 12, moss: true }), basaltLt: bricks("#776c76", { seed: 13 }),
      lime: bricks("#e2cba0", { seed: 3, bw: 10, bh: 5 }), limeSm: bricks("#cdb08a", { seed: 4 }), limeW: bricks("#efe2c6", { seed: 14, bw: 12, bh: 6, world: 1.8 }),
      quay: bricks("#6c6274", { seed: 5, bw: 12, bh: 6, world: 2.2 }), dry: bricks("#a8987c", { seed: 15, bw: 6, bh: 4, world: 1.2 }),
      rock: rough("#9a8e7c"), rockRed: rough("#b08a68", { seed: 22 }), rockDk: rough("#6a6058", { seed: 23 }),
      pave: paving("#b49a86"), paveDk: paving("#7a6c72", 12), paveLime: paving("#d8c8a8", 13),
      sand: noiseTex("#d8b88c", 0.18, 2, 31, { pebbles: 14, pc: "#a88a64" }), sandRed: noiseTex("#c8a07a", 0.2, 2, 32, { pebbles: 18, pc: "#8a6a50" }),
      dirt: noiseTex("#a88a66", 0.22, 2, 33, { pebbles: 10, pc: "#7a644c" }), grass: noiseTex("#7a8a4a", 0.3, 2, 34, { blades: 60, bc: "#9aa85a" }),
      grassDk: noiseTex("#5e6e3e", 0.3, 2, 35, { blades: 50, bc: "#7a8a4a" }), mud: noiseTex("#7a6a52", 0.25, 2, 36),
      wood: planks("#7a5232"), woodLt: planks("#9a7048", { seed: 9 }), hull: planks("#5a3a24", { seed: 10 }), roofPl: noiseTex("#c8b494", 0.18),
      cloth: stripes(["#c84a3a", "#e8d6b0", "#4a6a9a", "#e8d6b0", "#d8a040", "#e8d6b0"]), cloth2: stripes(["#2e6a7a", "#e8dcc0", "#2e6a7a", "#c89a48"]),
      clay: noiseTex("#c0703e", 0.22), leaf: noiseTex("#4a6a2e", 0.5, 1), leafLt: noiseTex("#6a8a3a", 0.5, 1), bark: noiseTex("#6a4e34", 0.35, 1),
      olive: noiseTex("#6a7a4e", 0.45, 1, 41), oliveLt: noiseTex("#98a478", 0.4, 1, 42), tama: noiseTex("#8a9a7c", 0.4, 1, 43), reed: noiseTex("#8a9a5a", 0.4, 1, 44),
      basket: weave("#b08a50"), thatch: noiseTex("#c8a868", 0.3, 1, 45),
    };
    MAT = {}; for (const k in TEX) MAT[k] = lam(TEX[k]);
    MAT.dark = new THREE.MeshLambertMaterial({ color: "#1c1418" });
    MAT.glow = new THREE.MeshBasicMaterial({ color: "#ffc46e" });
    MAT.window = new THREE.MeshLambertMaterial({ color: "#2a1e1c" });       // swapped to glow at dusk and night
    MAT.gold = new THREE.MeshLambertMaterial({ color: "#d8a848" });
    MAT.fleece = new THREE.MeshLambertMaterial({ color: "#ece4d4" });
    MAT.sheepFace = new THREE.MeshLambertMaterial({ color: "#3a302a" });
    MAT.rope = new THREE.MeshLambertMaterial({ color: "#c8b088" });
    return MAT;
  }
  // story.js block kinds
  const KIND = { rock: "rock", sand: "sand", wood: "wood", plank: "woodLt", basket: "basket", basalt: "basalt", lime: "lime", cloth: "cloth", cloth2: "cloth2", jar: "clay", hull: "hull" };
  function kindMat(kind) { const M = lib(); return M[KIND[kind] || kind] || M.rock; }
  // set world-unit UVs on a unit box placed at center (cx,cy,cz) with size (sx,sy,sz)
  function worldUV(g, cx, cy, cz, sx, sy, sz, wsz) {
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      const x = cx + P.getX(i) * sx, y = cy + P.getY(i) * sy, z = cz + P.getZ(i) * sz, nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i));
      if (ny > 0.5) U.setXY(i, x / wsz, z / wsz); else if (nx > 0.5) U.setXY(i, z / wsz, y / wsz); else U.setXY(i, x / wsz, y / wsz);
    }
    U.needsUpdate = true; return g;
  }

  // ---------- a builder that merges every box of one material into a single mesh
  function Builder(scene) {
    const groups = new Map();
    function add(mat, g, cast, cx) {
      const key = mat.uuid + (cast ? "c" : "n") + Math.floor(cx / 20);
      let G = groups.get(key); if (!G) groups.set(key, (G = { mat, cast, pos: [], nrm: [], uv: [], idx: [] }));
      const base = G.pos.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index;
      for (let i = 0; i < P.count; i++) { G.pos.push(P.getX(i), P.getY(i), P.getZ(i)); G.nrm.push(N.getX(i), N.getY(i), N.getZ(i)); G.uv.push(U.getX(i), U.getY(i)); }
      for (let i = 0; i < I.count; i++) G.idx.push(I.getX(i) + base);
    }
    function box(x0, y0, z0, x1, y1, z1, mat, o = {}) {
      if (x1 < x0) [x0, x1] = [x1, x0]; if (y1 < y0) [y0, y1] = [y1, y0]; if (z1 < z0) [z0, z1] = [z1, z0];
      const sx = x1 - x0, sy = y1 - y0, sz = z1 - z0;
      const g = new THREE.BoxGeometry(1, 1, 1);
      worldUV(g, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, sx, sy, sz, (mat.map && mat.map.userData.world) || 2);
      g.scale(sx, sy, sz); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      if (o.matrix) g.applyMatrix4(o.matrix);
      add(mat, g, o.cast !== false, o.matrix ? new THREE.Vector3().setFromMatrixPosition(o.matrix).x : (x0 + x1) / 2); g.dispose();
    }
    function finish(parent = scene) {
      const out = [];
      for (const G of groups.values()) {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(G.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(G.nrm, 3));
        g.setAttribute("uv", new THREE.Float32BufferAttribute(G.uv, 2)); g.setIndex(G.idx); g.computeBoundingSphere();
        const m = new THREE.Mesh(g, G.mat); m.castShadow = G.cast; m.receiveShadow = true; m.userData.dress = true; parent.add(m); out.push(m);
      }
      groups.clear(); return out;
    }
    return { box, finish };
  }

  // ---------- scene themes
  const THEME = {
    capernaum: { kind: "town", stone: "basalt", trim: "lime", ground: "paveDk", terrace: "stoneDark", palms: 0.5, lamps: true, lake: false },
    nazareth: { kind: "town", stone: "limeSm", trim: "lime", ground: "dirt", terrace: "dry", palms: 0.1, olives: 0.5, low: true },
    nazEve: "nazareth", nazNight: "nazareth",
    bethlehem: { kind: "town", stone: "limeSm", trim: "lime", ground: "dirt", terrace: "dry", palms: 0.15, olives: 0.3, low: true },
    temple: { kind: "temple", stone: "limeW", trim: "lime", ground: "paveLime", terrace: "lime" }, jerusalem: "temple",
    galilee: { kind: "shore", ground: "sand", stone: "basalt", palms: 0.3 },
    jordan: { kind: "river", ground: "grass", path: "dirt" },
    wilderness: { kind: "desert", ground: "sandRed", rock: "rockRed" }, wildNight: "wilderness",
    hills: { kind: "hills", ground: "grass", path: "dirt", olives: 1 }, garden: { kind: "hills", ground: "grassDk", path: "dirt", olives: 1.6 },
    road: { kind: "hills", ground: "sand", path: "dirt", olives: 0.4, road: true }, roadNight: "road",
    night: { kind: "hills", ground: "grassDk", path: "dirt", olives: 0.5, pen: true },
  };
  const theme = (id) => { let t = THEME[id] || THEME.hills; while (typeof t === "string") t = THEME[t]; return t; };

  function build(scene, def, opts = {}) {
    const M = lib(), B = Builder(scene), R = rnd((def.length * 131 + (def.title || "").length * 17) | 0);
    const L = def.length || 150;
    let T = theme(def.scene), X0 = -30, X1 = L + 30, ZL = L;     // def.zones may change these per stretch of the level
    const waters = opts.waters || [];
    const lamps = [], halos = [], folk = [], anim = [];
    // what the level already built: scenery never overlaps it
    const occ = [];
    scene.updateMatrixWorld(true);
    for (const o of scene.children) {
      if (o.isLight || o.userData.dress) continue;
      const bb = new THREE.Box3().setFromObject(o); if (bb.isEmpty()) continue;
      if (bb.max.x - bb.min.x > 60) continue;           // the shadow catcher and other level-wide planes
      occ.push(bb);
    }
    const free = (x0, x1, z0, z1, pad = 0.3) => !occ.some((b) => x1 + pad > b.min.x && x0 - pad < b.max.x && z1 + pad > b.min.z && z0 - pad < b.max.z) &&
      !waters.some((w) => x1 > w.x0 - 0.6 && x0 < w.x1 + 0.6 && z1 > -14);
    const claim = (x0, x1, z0, z1) => occ.push(new THREE.Box3(new THREE.Vector3(x0, 0, z0), new THREE.Vector3(x1, 9, z1)));
    const box = B.box;

    function ground() {
      const ws = waters.filter((w) => w.x0 < X1 && w.x1 > X0);
      // ---- ground: a real surface that takes shadows; gaps where the level has water
      const zBack = T.kind === "shore" ? -4.6 : -15, gmat = M[T.ground] || M.dirt, pmat = M[T.path || T.ground] || gmat;
      const spans = []; { let x = X0; for (const w of [...ws].sort((a, b) => a.x0 - b.x0)) { spans.push([x, w.x0 - 0.35]); x = w.x1 + 0.35; } spans.push([x, X1]); }
      for (const [a, b] of spans) {
        if (b <= a) continue;
        if (T.path) { box(a, -1, -1.9, b, 0, 2.2, pmat, { cast: false }); box(a, -1, 2.2, b, 0, 9, gmat, { cast: false }); box(a, -1, zBack, b, 0, -1.9, gmat, { cast: false }); }
        else box(a, -1, zBack, b, 0, 9, gmat, { cast: false });
      }
      for (const w of ws) {          // the river bed, and the river running on into the distance
        box(w.x0 - 0.4, -1.2, zBack, w.x1 + 0.4, -0.5, 9, M.mud, { cast: false });
        const wm = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), w.mat); wm.scale.set(w.x1 - w.x0, w.depth + 0.5, -3.2 - zBack); wm.position.set((w.x0 + w.x1) / 2, (w.depth - 0.5) / 2, (zBack - 3.2) / 2); wm.userData.dress = true; scene.add(wm);
        for (const e of [w.x0, w.x1]) for (let z = -3.4; z > zBack + 0.5; z -= 0.9 + R() * 0.8) reeds(e + (R() - 0.5) * 1.2, z, 4 + ((R() * 4) | 0));
      }
      if (T.kind === "shore") lake();
    }

    // ---- shared props
    function pot(x, y, z, s = 1) { box(x - 0.3 * s, y, z - 0.3 * s, x + 0.3 * s, y + 0.6 * s, z + 0.3 * s, M.clay); box(x - 0.22 * s, y + 0.6 * s, z - 0.22 * s, x + 0.22 * s, y + 0.72 * s, z + 0.22 * s, M.clay); box(x - 0.15 * s, y + 0.72 * s, z - 0.15 * s, x + 0.15 * s, y + 0.82 * s, z + 0.15 * s, M.clay); }
    function barrel(x, y, z) { box(x - 0.35, y, z - 0.35, x + 0.35, y + 0.8, z + 0.35, M.woodLt); for (const yy of [0.12, 0.62]) box(x - 0.37, y + yy, z - 0.37, x + 0.37, y + yy + 0.07, z + 0.37, M.dark); }
    function crate(x, y, z, s = 0.7) { box(x - s / 2, y, z - s / 2, x + s / 2, y + s, z + s / 2, M.wood); }
    function basket(x, y, z, fish) { box(x - 0.3, y, z - 0.3, x + 0.3, y + 0.4, z + 0.3, M.basket); if (fish) for (let k = 0; k < 3; k++) box(x - 0.22 + k * 0.15, y + 0.38, z - 0.1, x - 0.1 + k * 0.15, y + 0.46, z + 0.12, M.fleece, { cast: false }); }
    function bush(x, y, z, s = 1) { const r = rnd((x * 97 + z * 13) | 0); for (let i = 0; i < 6; i++) box(x - 0.3 * s + r() * 0.3 * s, y + r() * 0.4 * s, z - 0.3 * s + r() * 0.3 * s, x + 0.3 * s + r() * 0.3 * s, y + 0.5 * s + r() * 0.5 * s, z + 0.3 * s, r() < 0.5 ? M.leaf : M.leafLt); }
    function rock(x, z, w, h, mat = M[T.rock] || M.rock) { box(x, -0.2, z - w * 0.4, x + w, h * 0.6, z + w * 0.4, mat); box(x + w * 0.12, h * 0.55, z - w * 0.3, x + w * 0.8, h, z + w * 0.25, mat); box(x - w * 0.15, -0.2, z - w * 0.1, x + w * 0.3, h * 0.35, z + w * 0.45, mat); }
    function tufts(x0, x1, z0, z1, n, mat = M.leafLt) { for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), h = 0.1 + R() * 0.2; box(x, 0, z, x + 0.06, h, z + 0.06, mat, { cast: false }); box(x + 0.08, 0, z, x + 0.13, h * 0.7, z + 0.06, M.leaf, { cast: false }); } }
    function reeds(x, z, n) { for (let i = 0; i < n; i++) { const dx = (R() - 0.5) * 0.7, dz = (R() - 0.5) * 0.4, h = 0.9 + R() * 1.1; box(x + dx, -0.4, z + dz, x + dx + 0.06, h, z + dz + 0.06, M.reed, { cast: false }); if (R() < 0.4) box(x + dx - 0.02, h, z + dz - 0.02, x + dx + 0.08, h + 0.22, z + dz + 0.08, M.bark, { cast: false }); } }
    function vine(x, yTop, z, len) { for (let i = 0; i < len; i++) { const w = 0.18 + R() * 0.22, dx = (R() - 0.5) * 0.25; box(x + dx - w / 2, yTop - (i + 1) * 0.22, z, x + dx + w / 2, yTop - i * 0.22, z + 0.12, R() < 0.5 ? M.leaf : M.leafLt, { cast: false }); } }
    function lamp(x, y, z, o = {}) {           // a clay lamp in a niche or on a hook: lit at dusk and night
      if (!o.bare) box(x - 0.1, y - 0.02, z, x + 0.1, y + 0.3, z + 0.25, M.gold, { cast: false });
      box(x - 0.07, y + 0.02, z + 0.05, x + 0.07, y + 0.24, z + 0.27, M.window, { cast: false });
      lamps.push(new THREE.Vector3(x, y + 0.15, z + 0.45));
    }
    function palm(x, y, z, h, lean = 0.4) {
      const N = Math.round(h / 0.32), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      for (let i = 0; i < N; i++) { const k = i / N, px = lean * k * k * h * 0.4; box(x + px - 0.2 + (i % 2) * 0.03, y + i * 0.32, z - 0.2, x + px + 0.2, y + i * 0.32 + 0.34, z + 0.2, M.bark); }
      const tx = x + lean * h * 0.4, ty = y + h;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + R() * 0.3;
        for (let s = 0; s < 6; s++) {
          const L2 = 0.42, cx = 0.2 + s * L2 * 0.92, cy = -s * s * 0.045;
          e.set(0, a, -s * 0.14); q.setFromEuler(e);
          m.compose(new THREE.Vector3(tx, ty, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, 0)), new THREE.Vector3(1, 1, 1));
          const local = new THREE.Matrix4().compose(new THREE.Vector3(cx, cy, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -s * 0.14)), new THREE.Vector3(1, 1, 1));
          box(0, -0.06, -0.08 - s * 0.03, L2, 0.06, 0.08 + s * 0.03, s % 2 ? M.leafLt : M.leaf, { matrix: m.clone().multiply(local) });
        }
      }
      box(tx - 0.3, ty - 0.3, z - 0.3, tx + 0.3, ty + 0.1, z + 0.3, M.bark);
    }
    function olive(x, y, z, s = 1) {           // a gnarled blocky olive: twisting trunk, silvery canopy in clumps
      const r = rnd((x * 31 + z * 7) | 0);
      box(x - 0.22 * s, y, z - 0.22 * s, x + 0.22 * s, y + 0.7 * s, z + 0.22 * s, M.bark);
      box(x - 0.05 * s, y + 0.6 * s, z - 0.18 * s, x + 0.35 * s, y + 1.3 * s, z + 0.18 * s, M.bark);
      box(x - 0.4 * s, y + 0.9 * s, z - 0.15 * s, x - 0.05 * s, y + 1.5 * s, z + 0.15 * s, M.bark);
      for (let i = 0; i < 9; i++) { const cx = x + (r() - 0.5) * 1.8 * s, cy = y + (1.4 + r() * 0.9) * s, cz = z + (r() - 0.5) * 1.2 * s, w = (0.45 + r() * 0.45) * s;
        box(cx - w, cy - w * 0.5, cz - w * 0.8, cx + w, cy + w * 0.5, cz + w * 0.8, r() < 0.55 ? M.olive : M.oliveLt); }
    }
    function tamarisk(x, z, s = 1) {
      box(x - 0.12 * s, 0, z - 0.12 * s, x + 0.12 * s, 1.6 * s, z + 0.12 * s, M.bark); box(x, 1.2 * s, z - 0.1, x + 0.5 * s, 1.4 * s, z + 0.1, M.bark);
      for (let i = 0; i < 12; i++) { const cx = x + (R() - 0.4) * 1.6 * s, cy = (1.7 + R() * 1.3) * s, cz = z + (R() - 0.5) * 1.0 * s, w = (0.25 + R() * 0.35) * s;
        box(cx - w, cy - w * 1.2, cz - w, cx + w, cy + w * 0.6, cz + w, R() < 0.5 ? M.tama : M.oliveLt); }
    }
    function house(x0, x1, y0, z0, z1, h, mat, o = {}) {
      box(x0, y0, z0, x1, y0 + h, z1, mat);
      box(x0 - 0.12, y0 + h, z0 - 0.12, x1 + 0.12, y0 + h + 0.18, z1 + 0.12, M.roofPl);
      box(x0 - 0.12, y0 + h + 0.18, z1 - 0.1, x1 + 0.12, y0 + h + 0.45, z1 + 0.12, mat);
      const nw = Math.max(1, Math.round((x1 - x0) / 1.7));
      for (let i = 0; i < nw; i++) {
        const wx = x0 + ((i + 0.5) * (x1 - x0)) / nw, wy = y0 + h * 0.62;
        if (o.door != null && Math.abs(wx - o.door) < 0.8) continue;
        box(wx - 0.22, wy, z1, wx + 0.22, wy + 0.45, z1 + 0.03, R() < 0.55 ? M.window : M.dark, { cast: false });
        box(wx - 0.3, wy - 0.08, z1, wx + 0.3, wy, z1 + 0.12, M[T.trim] || M.limeSm, { cast: false });
      }
      if (o.door != null) { box(o.door - 0.4, y0, z1, o.door + 0.4, y0 + 1.6, z1 + 0.03, M.dark, { cast: false }); box(o.door - 0.5, y0 + 1.6, z1, o.door + 0.5, y0 + 1.75, z1 + 0.1, M.wood, { cast: false }); if (o.lamp) lamp(o.door + 0.65, y0 + 1.35, z1); }
      if (o.ladder) { for (const sx of [x1 - 0.7, x1 - 0.2]) box(sx, y0, z1 + 0.05, sx + 0.07, y0 + h + 0.6, z1 + 0.12, M.woodLt); for (let y = y0 + 0.3; y < y0 + h + 0.5; y += 0.4) box(x1 - 0.7, y, z1 + 0.06, x1 - 0.13, y + 0.07, z1 + 0.11, M.woodLt, { cast: false }); }
      if (o.stairs) for (let i = 0; i < 6; i++) { const sy = y0 + (i + 1) * (h / 6); box(x0 - 0.8, y0, z1 - 0.9, x0, sy, z1 - 0.9 + 0.3 + i * 0.0, mat); }
      if (o.cloth) { box(x0 + 0.3, y0 + h + 0.45, z1 - 0.3, x0 + 0.33, y0 + h + 1.2, z1 - 0.27, M.wood); box(x1 - 0.33, y0 + h + 0.45, z1 - 0.3, x1 - 0.3, y0 + h + 1.2, z1 - 0.27, M.wood);
        box(x0 + 0.3, y0 + h + 1.15, z1 - 0.3, x1 - 0.3, y0 + h + 1.18, z1 - 0.28, M.rope, { cast: false }); for (let k = 0; k < 3; k++) { const cx = x0 + 0.6 + k * (x1 - x0 - 1.2) / 3; box(cx, y0 + h + 0.6, z1 - 0.3, cx + 0.5, y0 + h + 1.15, z1 - 0.28, k % 2 ? M.cloth2 : M.cloth, { cast: false }); } }
    }
    function stall(x0, x1, z) {
      box(x0, 2.75, z - 1.0, x1, 2.9, z + 0.25, M[R() < 0.5 ? "cloth" : "cloth2"]);
      for (const x of [x0 + 0.05, x1 - 0.2]) box(x, 0, z + 0.05, x + 0.14, 2.75, z + 0.2, M.wood);
      box(x0 + 0.2, 0, z - 0.9, x1 - 0.2, 0.85, z - 0.3, M.wood);
      for (let x = x0 + 0.5; x < x1 - 0.5; x += 0.7) R() < 0.5 ? basket(x, 0.85, z - 0.6, R() < 0.4) : pot(x, 0.85, z - 0.6, 0.55);
      lamp((x0 + x1) / 2, 2.35, z + 0.05, { bare: true });
    }

    // ---- the themes
    // a level that travels between places (def.zones: [{ x0, x1, scene }]) gets each stretch dressed in its own theme
    const zones = def.zones && def.zones.length ? def.zones : [{ scene: def.scene }];
    for (const zn of zones) {
      T = theme(zn.scene); X0 = zn.x0 ?? -30; X1 = zn.x1 ?? L + 30; ZL = zones.length > 1 ? (X1 - X0) * L / (L + 60) : L;
      const nf = folk.length;
      ground();
      if (T.kind === "town") town(); else if (T.kind === "temple") templeCourt(); else if (T.kind === "shore") shore();
      else if (T.kind === "river") river(); else if (T.kind === "desert") desert(); else hills();
      if (zones.length > 1) folk.splice(nf, folk.length - nf, ...folk.slice(nf).filter((f) => f.x >= X0 && f.x < X1));
    }

    function town() {
      const S = M[T.stone], TR = M[T.terrace] || M.stoneDark;
      // row A: houses, stalls, walls and trees on the street, just behind the path
      for (let x = X0; x < X1;) {
        const w = 3 + R() * 4, kind = R();
        if (free(x, x + w, -6, -3.3)) {
          if (kind < 0.55) { const h = (T.low ? 2.2 : 2.6) + R() * 1.2; house(x, x + w, 0, -6, -3.5, h, R() < 0.3 ? M[T.trim] : S, { door: x + w * (0.3 + R() * 0.4), lamp: R() < 0.7, ladder: R() < 0.2, cloth: R() < 0.25 });
            if (R() < 0.6) vine(x + 0.3 + R() * (w - 0.6), h, -3.48, 3 + ((R() * 4) | 0)); if (R() < 0.5) pot(x + w - 0.4, 0, -3.1, 0.8); }
          else if (kind < 0.72 && free(x, x + 3.4, -3.4, -2.3)) { stall(x, x + 3.4, -3.0); box(x, 0, -6, x + w, 1.2, -5.2, S); folk.push({ type: "seller", x: x + 1.7, z: -4.45 }); }
          else { box(x, 0, -5.4, x + w, 1.0 + R() * 0.5, -4.9, T.terrace === "dry" ? M.dry : S); if (R() < T.palms + 0.2) palm(x + w / 2, 0, -4.2, 3.4 + R() * 1.4, (R() - 0.5) * 1.2); else if (T.olives) olive(x + w / 2, 0, -4.4, 0.9); else bush(x + w / 2, 0, -4.3, 1.1);
            pot(x + 0.5, 0, -4.4, 0.8); if (R() < 0.5) barrel(x + w - 0.6, 0, -4.4); }
          claim(x, x + w, -6, -3.3);
        }
        x += w + 0.25 + (R() < 0.25 ? 1.5 + R() * 2 : 0);
      }
      // terrace 1 and its houses
      const t1 = T.low ? 0.9 : 1.4, t2 = T.low ? 2 : 2.8;
      for (let x = X0; x < X1;) {
        const w = 4 + R() * 6;
        if (free(x, x + w, -10.2, -6)) {
          box(x, 0, -10.2, x + w, t1, -6.2, TR); if (R() < 0.7) vine(x + R() * w, t1, -6.18, 2 + ((R() * 3) | 0));
          let hx = x + 0.2;
          while (hx < x + w - 1.6) { const hw = Math.min(x + w - hx - 0.1, 2 + R() * 2.8); if (R() < 0.8) house(hx, hx + hw, t1, -9.8, -7.2, 1.8 + R() * 1.4, R() < 0.4 ? M[T.trim] : M[T.stone], { door: hx + hw / 2, lamp: R() < 0.4, cloth: R() < 0.2 }); else if (R() < T.palms + 0.3) palm(hx + hw / 2, t1, -8, 3 + R() * 1.4, (R() - 0.5)); else if (T.olives) olive(hx + hw / 2, t1, -8.2, 0.8); hx += hw + 0.4 + R() * 0.8; }
          if (R() < 0.35) for (let i = 0; i < 5; i++) box(x + w - 1.6, 0, -6.2 + (5 - i) * 0.36, x + w - 0.2, (i + 1) * t1 / 5, -6.2 + (5 - i) * 0.36 - 0.36, TR);
          claim(x, x + w, -10.2, -6);
        }
        x += w + (R() < 0.15 ? 2 : 0);
      }
      for (let x = X0; x < X1;) {            // terrace 2, taller houses against the sky
        const w = 5 + R() * 7;
        if (free(x, x + w, -15, -10.4)) {
          box(x, 0, -15, x + w, t2, -10.4, TR);
          let hx = x + 0.3;
          while (hx < x + w - 2) { const hw = Math.min(x + w - hx - 0.1, 2.4 + R() * 3); if (R() < 0.85) house(hx, hx + hw, t2, -14.4, -11.2, 2.2 + R() * 2.2, R() < 0.5 ? M[T.trim] : M[T.stone], { lamp: false }); else palm(hx + hw / 2, t2, -12.4, 3.2 + R(), (R() - 0.5)); hx += hw + 0.3 + R(); }
        }
        x += w;
      }
      tufts(X0, X1, -3.3, -2.0, ZL * 0.6);
      // townsfolk: chatting pairs, carriers, sweepers
      for (let x = 4; x < L - 4; x += 9 + R() * 8) {
        const r = R();
        if (!free(x - 1, x + 1, -2.8, -1.8, 0)) continue;
        if (r < 0.4) folk.push({ type: "pair", x, z: -2.3 });
        else if (r < 0.75) folk.push({ type: "carry", x, z: -2.1, span: 3 + R() * 4 });
        else folk.push({ type: "sweep", x, z: -2.4 });
      }
    }
    function templeCourt() {
      const S = M.limeW;
      for (let x = X0; x < X1; x += 2.2) {        // a colonnade (Solomon's porch style) behind the court, only where the level has none
        if (!free(x - 0.4, x + 0.4, -6.5, -4)) continue;
        box(x - 0.35, 0, -5.2, x + 0.35, 0.35, -4.5, M.lime); box(x - 0.25, 0.35, -5.1, x + 0.25, 4.6, -4.6, S); box(x - 0.4, 4.6, -5.25, x + 0.4, 4.85, -4.45, M.lime);
      }
      for (let x = X0; x < X1; x += 6) if (free(x, x + 6, -6.5, -4.3)) { box(x, 4.85, -6.5, x + 6, 5.4, -4.3, M.lime); box(x, 5.4, -6.6, x + 6, 5.55, -4.2, M.gold); box(x, 0, -6.5, x + 6, 4.85, -6.2, M.limeSm); claim(x, x + 6, -6.5, -4.3); }
      for (let x = X0; x < X1; x += 8) if (free(x, x + 8, -16, -13.4)) {         // the great wall of the court with a gold band and lamps
        box(x, 0, -16, x + 8, 5.2, -13.5, S); box(x, 4.4, -13.55, x + 8, 4.65, -13.45, M.gold); for (let k = 1; k < 4; k++) { box(x + k * 2 - 0.45, 0, -13.52, x + k * 2 + 0.45, 2.6, -13.48, M.dark, { cast: false }); } lamp(x + 1, 2.4, -13.5); }
      for (let x = X0; x < X1; x += 5 + R() * 6) if (free(x, x + 1, -9, -7)) { pot(x, 0, -8, 1.1); if (R() < 0.4) palm(x + 1.5, 0, -8.4, 3.6, (R() - 0.5)); }
      for (let x = 6; x < L - 4; x += 10 + R() * 8) if (free(x - 1, x + 1, -2.8, -1.8, 0)) folk.push(R() < 0.5 ? { type: "pair", x, z: -2.6 } : { type: "carry", x, z: -2.3, span: 4 + R() * 3, load: "none" });
    }
    function lake() {
      const tex = pixTex(64, (g, n) => { const r = rnd(99); g.fillStyle = "#5a7090"; g.fillRect(0, 0, n, n); for (let i = 0; i < 200; i++) { const x = (r() * n) | 0, y = (r() * n) | 0, w = 2 + ((r() * 6) | 0); g.fillStyle = r() < 0.5 ? "#7088a8" : r() < 0.8 ? "#a0a8c0" : "#ffe0b0"; g.fillRect(x, y, w, 1); } }, 4);
      tex.repeat.set(50, 25);
      const wm = new THREE.Mesh(new THREE.PlaneGeometry(240, 120), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.4, fog: false, depthWrite: false }));
      wm.rotation.x = -Math.PI / 2; wm.position.set(L / 2, -0.3, -4.6 - 60); wm.userData.dress = true; scene.add(wm);
      anim.push((dt, t) => { tex.offset.x = t * 0.01; });
      box(X0, -1.2, -5.2, X1, -0.3, -4.6, M.sand, { cast: false });    // the wet strand
    }
    function shore() {
      for (let x = X0; x < X1;) {
        const w = 2 + R() * 6, r = R();
        if (free(x, x + w, -4.6, -2.6)) {
          if (r < 0.3 && w > 4.5) {        // a boat drawn up on the strand
            const z = -3.7, bx = x + w / 2; box(bx - 2.2, 0, z - 0.6, bx + 2.2, 0.55, z + 0.6, M.hull); box(bx - 2.5, 0.3, z - 0.55, bx - 2.0, 0.95, z + 0.55, M.hull); box(bx + 2.0, 0.3, z - 0.55, bx + 2.5, 1.0, z + 0.55, M.hull);
            box(bx - 1.9, 0.55, z - 0.45, bx + 1.9, 0.62, z + 0.45, M.woodLt, { cast: false }); if (R() < 0.6) basket(bx + 1, 0.62, z, true);
            if (R() < 0.6) folk.push({ type: "mend", x: bx - 0.6, z: -2.7 });
          } else if (r < 0.5) { for (let k = 0; k < 4; k++) box(x + 0.3 + k * 0.8, -1, -4.3, x + 0.45 + k * 0.8, 1.1 + R() * 0.3, -4.15, M.wood); box(x + 0.3, 0.9, -4.28, x + 2.8, 0.95, -4.2, M.rope, { cast: false }); }
          else if (r < 0.65) { rock(x + 0.5, -3.8, 1 + R() * 1.2, 0.6 + R() * 0.6, M.rockDk); }
          else if (r < 0.8) { basket(x + 0.6, 0, -3.2, true); basket(x + 1.3, 0, -3.4, R() < 0.5); crate(x + 2.1, 0, -3.3, 0.6); }
          else if (r < 0.9 && T.palms) palm(x + w / 2, 0, -3.9, 3.4 + R(), (R() - 0.5) * 1.2);
          claim(x, x + w, -4.6, -2.6);
        }
        x += w + 0.4;
      }
      tufts(X0, X1, -2.6, -1.9, ZL * 0.3, M.reed);
      for (let x = 6; x < L - 4; x += 12 + R() * 8) if (free(x - 1, x + 1, -2.6, -1.8, 0)) folk.push(R() < 0.5 ? { type: "pair", x, z: -2.2 } : { type: "carry", x, z: -2.0, span: 4, load: "fish" });
    }
    function river() {
      for (let x = X0; x < X1; x += 1.5 + R() * 3) {
        const z = -3.6 - R() * 10;
        if (!free(x, x + 1.5, z - 1, z + 1)) continue;
        const r = R();
        if (r < 0.3) tamarisk(x, z, 0.9 + R() * 0.5); else if (r < 0.55) reeds(x, z, 4 + ((R() * 5) | 0)); else if (r < 0.7) rock(x, z, 0.8 + R(), 0.4 + R() * 0.6); else if (r < 0.85) bush(x, 0, z, 0.9 + R() * 0.6);
        claim(x, x + 1.5, z - 0.8, z + 0.8);
      }
      tufts(X0, X1, -14, -2, ZL * 1.4);
      for (let x = 8; x < L - 4; x += 16 + R() * 10) if (free(x - 1, x + 1, -2.8, -1.8, 0)) folk.push({ type: "pair", x, z: -2.4 });
    }
    function desert() {
      for (let x = X0; x < X1;) {
        const w = 1.5 + R() * 5, z = -3.6 - R() * 10;
        if (free(x, x + w, z - w * 0.5, z + w * 0.5)) {
          const h = 0.6 + R() * (z < -8 ? 6 : 2.4), mat = R() < 0.6 ? M[T.rock] : M.rock; let y = -0.2, ww = w;
          for (let k = 0; k < 4 && ww > 0.5; k++) { const hh = h / (1.6 + k * 0.4); box(x + (w - ww) / 2, y, z - ww * 0.45, x + (w + ww) / 2, y + hh, z + ww * 0.45, mat); y += hh; ww *= 0.55 + R() * 0.25; }
          claim(x, x + w, z - w * 0.5, z + w * 0.5);
        }
        x += w * 0.6 + R() * 3;
      }
      for (let i = 0; i < ZL * 0.25; i++) { const x = X0 + R() * (X1 - X0), z = -2.6 - R() * 11; if (!free(x, x + 0.6, z - 0.3, z + 0.3)) continue;
        if (R() < 0.6) { for (let k = 0; k < 4; k++) box(x + (R() - 0.5) * 0.5, 0, z + (R() - 0.5) * 0.3, x + (R() - 0.5) * 0.5 + 0.05, 0.4 + R() * 0.5, z + 0.05, M.bark, { cast: false }); }
        else box(x, -0.1, z - 0.2, x + 0.35 + R() * 0.4, 0.2 + R() * 0.2, z + 0.2, M.rock); }
    }
    function hills() {
      const walls = T.road ? [-9] : [-4.4, -8.6, -12.6];
      for (const wz of walls) for (let x = X0; x < X1;) {          // dry-stone field walls in rows
        const w = 3 + R() * 7;
        if (free(x, x + w, wz - 0.4, wz + 0.4)) { box(x, 0, wz - 0.3, x + w, 0.55 + R() * 0.3, wz + 0.3, M.dry); claim(x, x + w, wz - 0.35, wz + 0.35); }
        x += w + 1 + R() * 3;
      }
      for (let i = 0; i < ZL * 0.12 * (T.olives || 0.4); i++) { const x = X0 + R() * (X1 - X0), z = -3.6 - R() * 10.5; if (free(x - 1, x + 1, z - 0.8, z + 0.8)) { olive(x, 0, z, 0.8 + R() * 0.5); claim(x - 1, x + 1, z - 0.8, z + 0.8); } }
      for (let i = 0; i < ZL * 0.08; i++) { const x = X0 + R() * (X1 - X0), z = -3 - R() * 11; if (free(x, x + 1.4, z - 0.6, z + 0.6)) { rock(x, z, 0.6 + R() * 0.9, 0.3 + R() * 0.5); claim(x, x + 1.4, z - 0.6, z + 0.6); } }
      if (T.road) for (let i = 0; i < ZL * 0.04; i++) { const x = X0 + R() * (X1 - X0), z = -4 - R() * 9; if (free(x - 0.6, x + 0.6, z - 0.6, z + 0.6)) { palm(x, 0, z, 3.2 + R() * 1.5, (R() - 0.5)); claim(x - 1, x + 1, z - 1, z + 1); } }
      for (let x = X0 + R() * 30; x < X1; x += 40 + R() * 30) { const z = -10.5; if (free(x, x + 4, z - 1.6, z + 1.2)) { house(x, x + 3.6, 0, z - 1.4, z + 1.0, 2.2 + R() * 0.6, M.limeSm, { door: x + 1.2, lamp: true }); claim(x, x + 4, z - 1.6, z + 1.2); } }
      tufts(X0, X1, -14, -2, ZL * 1.6); tufts(X0, X1, 2.3, 6, ZL * 0.5);
      if (!T.pen) for (let x = 10; x < L - 6; x += 22 + R() * 14) if (free(x - 2, x + 2, -3.6, -2, 0)) folk.push({ type: "shepherd", x, z: -2.9 });
    }

    const meshes = B.finish();

    // ---- lamp glow halos (sprites) and a small pool of real lights that follow the nearest lamps
    const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 1, 32, 32, 32);
      gr.addColorStop(0, "rgba(255,220,150,1)"); gr.addColorStop(0.25, "rgba(255,180,90,.5)"); gr.addColorStop(1, "rgba(255,150,60,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    const haloMat = new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
    for (const p of lamps) { const s = new THREE.Sprite(haloMat); s.position.copy(p); s.scale.set(2.2, 2.2, 1); s.userData.dress = true; scene.add(s); halos.push(s); }
    const pool = []; if (lamps.length) for (let i = 0; i < 3; i++) { const l = new THREE.PointLight("#ffa858", 0, 6, 1.6); l.visible = false; l.userData.dress = true; scene.add(l); pool.push(l); }

    // ---- living townsfolk: simple daily routines that repeat, so the place feels lived in
    const LOOKS = ["villager1", "villager2", "villager3", "villager4"];
    const look = (i) => { const base = Blocky.CAST[LOOKS[i % 4]]; const robes = ["#b46a5a", "#7a5a8a", "#c9b48a", "#4f7a8e", "#8a7a5a", "#6a8a6a", "#a8786a", "#5a6a8a"]; return { ...base, robe: robes[(i * 3) % robes.length] }; };
    const people = []; let li = (R() * 8) | 0;
    function person(x, z, o = {}) {
      const c = Blocky.character(o.look || look(li++)); c.group.position.set(x, 0, z); c.group.scale.setScalar(o.s || 1); scene.add(c.group);
      const p = { c, x, z, home: x, vx: 0, t: R() * 10, state: "idle", ...o }; people.push(p); return p;
    }
    function prop(p, kind) {         // something carried on the head or in the arms
      const g = new THREE.Group(), add = (m, a) => { const mm = new THREE.Mesh(new THREE.BoxGeometry(...a.slice(3)), m); mm.position.set(a[0], a[1], a[2]); mm.castShadow = true; g.add(mm); };
      if (kind === "jar") { add(M.clay, [0, 0.25, 0, 0.36, 0.5, 0.36]); add(M.clay, [0, 0.55, 0, 0.22, 0.12, 0.22]); g.position.set(0, Blocky.HEAD_TOP + 0.02, 0); p.c.group.add(g); p.head = true; }
      else if (kind === "fish" || kind === "basket") { add(M.basket, [0, 0, 0, 0.6, 0.32, 0.4]); if (kind === "fish") add(M.fleece, [0, 0.18, 0, 0.45, 0.06, 0.28]); g.position.set(0, Blocky.HEAD_TOP + 0.18, 0); p.c.group.add(g); p.head = true; }
      else if (kind === "broom") { add(M.bark, [0, 0.7, 0, 0.05, 1.4, 0.05]); add(M.thatch, [0, 0.02, 0, 0.3, 0.2, 0.12]); g.position.set(0.35, 0, 0.25); p.c.group.add(g); p.broom = g; }
      else if (kind === "staff") { add(M.bark, [0, 1.0, 0, 0.06, 2.0, 0.06]); add(M.bark, [0.08, 2.0, 0, 0.2, 0.06, 0.06]); g.position.set(0.42, 0, 0.1); p.c.group.add(g); }
      return g;
    }
    function sheep(x, z) {
      const g = new THREE.Group(), add = (m, a) => { const mm = new THREE.Mesh(new THREE.BoxGeometry(...a.slice(3)), m); mm.position.set(a[0], a[1], a[2]); mm.castShadow = true; g.add(mm); return mm; };
      add(M.fleece, [0, 0.55, 0, 0.95, 0.55, 0.6]); const head = add(M.sheepFace, [0.55, 0.7, 0, 0.3, 0.3, 0.3]);
      for (const [lx, lz] of [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]]) add(M.sheepFace, [lx, 0.15, lz, 0.1, 0.3, 0.1]);
      g.position.set(x, 0, z); scene.add(g); return { g, head, x, home: x, z, t: R() * 10, goal: x, vx: 0 };
    }
    const flock = [];
    for (const f of folk) {
      if (f.type === "pair") { const a = person(f.x - 0.55, f.z, { role: "talkA" }), b = person(f.x + 0.55, f.z, { role: "talkB" }); a.c.turn = 1.2; b.c.turn = -1.2; a.other = b; b.other = a; }
      else if (f.type === "carry") { const p = person(f.x, f.z, { role: "carry", span: f.span }); if (f.load !== "none") prop(p, f.load || (R() < 0.5 ? "jar" : "basket")); }
      else if (f.type === "sweep") { const p = person(f.x, f.z, { role: "sweep" }); prop(p, "broom"); }
      else if (f.type === "seller") { const p = person(f.x, f.z, { role: "seller" }); p.c.turn = 0; }
      else if (f.type === "mend") { person(f.x, f.z, { role: "mend", look: { ...Blocky.CAST.villager1, robe: R() < 0.5 ? "#8a7a5a" : "#5a6a8a", headcloth: undefined, band: "#4a6a9a" } }); }
      else if (f.type === "shepherd") { const p = person(f.x, f.z, { role: "shepherd", span: 5, look: { ...Blocky.CAST.villager3, robe: "#8a7450" } }); prop(p, "staff"); for (let k = 0; k < 3; k++) flock.push(sheep(f.x + 1 + k * 0.9, f.z - 0.4 - (k % 2) * 0.5)); }
    }

    let lampK = -1, glowOn = false;
    const near = new THREE.Vector3();
    function update(dt, t, camX, env = {}) {
      for (const a of anim) a(dt, t);
      // lamps light up at dusk and at night
      const want = env.night ? 1 : env.dusk ? 0.75 : 0;
      if (want !== lampK) { lampK = want; haloMat.opacity = want; pool.forEach((l) => (l.visible = want > 0)); const on = want > 0; if (on !== glowOn) { glowOn = on; M.window.color.set(on ? "#ffb85a" : "#2a1e1c"); M.window.emissive = M.window.emissive || new THREE.Color(); M.window.emissive.set(on ? "#ff9a3a" : "#000000"); } }
      if (want > 0 && lamps.length) {
        near.set(camX, 1.5, 0);
        const sorted = lamps.filter((p) => Math.abs(p.x - camX) < 16).sort((a, b) => a.distanceToSquared(near) - b.distanceToSquared(near));
        pool.forEach((l, i) => { const p = sorted[i]; if (p) { l.position.copy(p); l.intensity = want * (1.6 + Math.sin(t * 9 + i) * 0.12 + Math.sin(t * 23 + i * 2) * 0.08); } else l.intensity = 0; });
      } else pool.forEach((l) => (l.intensity = 0));
      // townsfolk routines (only those near the camera are animated)
      for (const p of people) {
        const g = p.c.group, on = Math.abs(g.position.x - camX) < 17; if (g.visible !== on) g.visible = on; if (!on) continue;
        p.t += dt; let speed = 0;
        if (p.role === "talkA" || p.role === "talkB") {       // take turns: one speaks with a hand, the other nods; now and then both laugh
          const turnA = Math.floor((p.t + (p.role === "talkB" ? 0 : 0)) / 2.6) % 2 === (p.role === "talkA" ? 0 : 1);
          const laugh = (Math.floor(p.t / 2.6) % 7) === 6;
          p.c.arms[1].rotation.x = turnA ? -0.6 - Math.sin(p.t * 5) * 0.35 : 0; p.c.arms[1].rotation.z = turnA ? -0.3 : -0.18;
          p.c.head.rotation.x = !turnA ? Math.max(0, Math.sin(p.t * 3)) * 0.12 : 0;
          p.c.turn = (p.role === "talkA" ? 1 : -1) * (laugh ? 0.6 : 1.2);
          Blocky.animate(p.c, { speed: 0, dt, t: t + p.x });
          if (laugh) p.c.rig.position.y = Math.abs(Math.sin(p.t * 10)) * 0.06;
          if (turnA) { p.c.arms[1].rotation.x = -0.6 - Math.sin(p.t * 5) * 0.35; }
          continue;
        }
        if (p.role === "carry" || p.role === "shepherd") {      // walk to the end of the route, pause and look about, walk back
          if (p.state === "idle" && p.t > (p.wait || 1.5)) { p.goal = p.home + (p.goal > p.home ? -p.span / 2 : p.span / 2); p.state = "walk"; }
          if (p.state === "walk") { const d = p.goal - g.position.x; if (Math.abs(d) < 0.08) { p.state = "idle"; p.t = 0; p.wait = 1.6 + R() * 2.4; } else { p.vx = Math.sign(d) * (p.role === "shepherd" ? 0.7 : 1.1); g.position.x += p.vx * dt; speed = 0.16; p.c.turn = Math.sign(d) * 1.3; } }
          else p.c.turn = Math.sin(p.t * 0.8) * 0.5;
          Blocky.animate(p.c, { speed, dt, t: t + p.x });
          if (p.head) { p.c.arms[0].rotation.x = -2.9; p.c.arms[0].rotation.z = 0.2; }        // a hand steadying the load
          continue;
        }
        if (p.role === "sweep") { const k = Math.sin(p.t * 2.2); p.c.turn = 0.9; Blocky.animate(p.c, { speed: 0, dt, t }); p.c.arms.forEach((a) => (a.rotation.x = -0.7)); if (p.broom) p.broom.rotation.z = k * 0.35; g.position.x = p.home + Math.sin(p.t * 0.25) * 1.2; continue; }
        if (p.role === "seller") { Blocky.animate(p.c, { speed: 0, dt, t }); const call = Math.floor(p.t / 3) % 3 === 0; p.c.arms[1].rotation.x = call ? -2.2 + Math.sin(p.t * 8) * 0.3 : -0.4; p.c.turn = Math.sin(p.t * 0.5) * 0.6; continue; }
        if (p.role === "mend") { Blocky.animate(p.c, { speed: 0, dt, t }); p.c.turn = -0.6; p.c.rig.rotation.x = 0.35; p.c.rig.position.y = -0.3; p.c.legs.forEach((l) => (l.rotation.x = 1.4)); p.c.arms[0].rotation.x = -1.1 + Math.sin(p.t * 4) * 0.25; p.c.arms[1].rotation.x = -1.0 - Math.sin(p.t * 4) * 0.25; continue; }
      }
      for (const s of flock) {          // sheep graze, then trot a few steps
        const on = Math.abs(s.g.position.x - camX) < 17; if (s.g.visible !== on) s.g.visible = on; if (!on) continue;
        s.t += dt; if (s.t > 3 + (s.home % 2)) { s.t = 0; s.goal = s.home + (R() - 0.5) * 3; }
        const d = s.goal - s.g.position.x; if (Math.abs(d) > 0.05) { s.g.position.x += Math.sign(d) * 0.5 * dt; s.g.rotation.y = d > 0 ? 0 : Math.PI; s.head.position.y = 0.7; } else s.head.position.y = 0.45 + Math.sin(s.t * 3) * 0.04;
      }
    }
    function dispose() { for (const m of meshes) { scene.remove(m); m.geometry.dispose(); } for (const p of people) scene.remove(p.c.group); for (const s of flock) scene.remove(s.g); for (const h of halos) scene.remove(h); for (const l of pool) scene.remove(l); }
    return { update, dispose, lamps, people };
  }

  // ---------- bright-pass glow: only the bright parts (sun, lamps, glints) bloom, so nothing smears together
  const small = document.createElement("canvas"); small.width = 240; small.height = 135; const sg = small.getContext("2d", { willReadFrequently: true });
  const tiny = document.createElement("canvas"); tiny.width = 60; tiny.height = 34; const tg = tiny.getContext("2d");
  function bloom(ctx, sources, strength = 0.75, threshold = 0.72) {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    ctx.clearRect(0, 0, W, H);
    sg.globalCompositeOperation = "source-over"; sg.fillStyle = "#000"; sg.fillRect(0, 0, 240, 135);
    for (const s of sources) sg.drawImage(s, 0, 0, 240, 135);
    const id = sg.getImageData(0, 0, 240, 135), d = id.data, span = 1 - threshold;
    for (let i = 0; i < d.length; i += 4) { const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, k = l > threshold ? (l - threshold) / span : 0; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; d[i + 3] = 255; }
    sg.putImageData(id, 0, 0);
    // blur by scaling down and back up with smoothing: works in every browser (Safari ignores ctx.filter)
    tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = "high"; tg.clearRect(0, 0, 60, 34); tg.drawImage(small, 0, 0, 60, 34);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.globalAlpha = strength * 0.6; ctx.drawImage(small, 0, 0, W, H);
    ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = strength * 0.7; ctx.drawImage(tiny, 0, 0, W, H);
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
  }

  // nudge anyone standing inside a wall, counter or crate out to the nearest clear spot (people never overlap objects)
  function settle(groups, scene) {
    const solidsBB = [];
    scene.updateMatrixWorld(true);
    scene.traverse((o) => { if (!o.isMesh || o.userData.dress && !o.geometry.boundingSphere) return; if (inChar(o)) return;
      if (o.material && (o.material.transparent || o.material.isSpriteMaterial)) return;
      const bb = new THREE.Box3().setFromObject(o); if (bb.max.x - bb.min.x > 40 || bb.max.y < 0.25) return; solidsBB.push(bb); });
    for (const g of groups) {
      const p = g.position, hit = (x, z) => solidsBB.some((b) => x + 0.36 > b.min.x && x - 0.36 < b.max.x && z + 0.3 > b.min.z && z - 0.3 < b.max.z && p.y + 0.2 < b.max.y && p.y + 2.2 > b.min.y);
      if (!hit(p.x, p.z)) continue;
      const tries = [[0, 0.3], [0, 0.6], [0, 0.9], [0.4, 0], [-0.4, 0], [0.8, 0], [-0.8, 0], [0, -0.4], [1.2, 0], [-1.2, 0]];
      for (const [dx, dz] of tries) if (!hit(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; break; }
    }
  }
  const inChar = (o) => { for (let q = o; q; q = q.parent) if (q.userData.blocky) return true; return false; };
  const isIn = (o, g) => { for (let q = o; q; q = q.parent) if (q === g) return true; return false; };

  return { settle, build, kindMat, worldUV, lib, bloom, theme, pixTex };
})();
