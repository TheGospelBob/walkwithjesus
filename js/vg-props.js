// Finer props for the village (Bobby, 2026-12-27): plank doors, stone windows with lattice, woven baskets, grain sacks,
// firewood, herbs, a cart, a grape vine, clay ovens, hand mills and folded cloth, made in Tripo and cleaned up in Blender (project files
// living-nazareth/rich). All of them share one colour picture and one depth picture, so each kind is one draw. Each has a
// light copy that stands in farther off. The village asks for them through Builder.prop("rich:name", ...).
const VGProps = (() => {
  const DIR = "data/tex/rich/";
  const enabled = !/[?&]rich=0/.test(location.search);
  // near: full detail within this many metres (times REACH: swaps happen near the edge of the picture, not beside Mary);
  // far: not drawn beyond this; cast: throws a shadow. The shadow always comes from the light copy, so it never blinks when a
  // prop changes from one copy to the other.
  // (the lower levels used to swap 6 m from her, in the middle of the picture: Bobby's glitching stones, 2026-12-28)
  const REACH = () => 2.2, SHADE = 34;
  const KIND = {
    window: { near: 9, far: 90 }, vine: { near: 11, far: 90, cast: 1 }, crate: { near: 7, far: 45, cast: 1 }, basket: { near: 5.5, far: 38, cast: 1 }, sacks: { near: 9, far: 45, cast: 1 },
    firewood: { near: 8, far: 45, cast: 1 }, herbs: { near: 9, far: 45, cast: 1 }, cart: { near: 11, far: 70, cast: 1 }, oven: { near: 10, far: 90, cast: 1 }, mill: { near: 7, far: 40, cast: 1 }, cloth: { near: 6, far: 40, cast: 1 }, ball: { near: 26, far: 26 },
    // dry-stone walls (Tripo, 2026-12-28; project files rock-wall): their own picture, drawn all over the village
    wall: { near: 6, far: 200, cast: 1, stone: 1 }, bank: { near: 6, far: 200, stone: 1 }, pier: { near: 6, far: 200, cast: 1, stone: 1 },
  };
  const GEO = {}, P = { have: false, enabled, ready: Promise.resolve(), geo: (n) => GEO[n], KIND };
  let stoneMat = null, mat = null, ballMat = null, wait = [], sets = [], lx = 1e9, lz = 1e9, lm = null;
  function unpack(g) {
    const raw = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer, p = new Int16Array(raw(g.p)), q = new Float32Array(p.length); for (let i = 0; i < p.length; i++) q[i] = p[i] * g.s;
    const o = new THREE.BufferGeometry();
    o.setAttribute("position", new THREE.BufferAttribute(q, 3)); o.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(raw(g.n)), 3, true));
    o.setAttribute("uv", new THREE.BufferAttribute(new Uint16Array(raw(g.u)), 2, true)); o.setIndex(new THREE.BufferAttribute(new Uint16Array(raw(g.i)), 1)); o.userData.dim = g.d; o.computeBoundingBox(); o.computeBoundingSphere(); return o;
  }
  async function load() {
    const v = "?v=4", pic = (f, srgb) => new THREE.TextureLoader().loadAsync(DIR + f + v).then((t) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
    const [g, map, normalMap, g2, map2, normal2] = await Promise.all([fetch(DIR + "props.json" + v).then((r) => r.json()), pic("props.webp", true), pic("props-n.webp"), fetch(DIR + "drywall.json" + v).then((r) => r.json()), pic("drywall.webp", true), pic("drywall-n.webp")]);
    Object.assign(g, g2);
    for (const n in g) GEO[n] = unpack(g[n]);
    GEO.ball = new THREE.IcosahedronGeometry(1, 1);
    mat = P.mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.88, metalness: 0 }); ballMat = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0 });
    stoneMat = P.stone = new THREE.MeshStandardMaterial({ map: map2, normalMap: normal2, roughness: 0.95, metalness: 0 }); VG.seeThrough(stoneMat);
    P.have = true;
  }
  if (enabled) P.ready = load().catch((e) => console.warn("finer props", e));
  // the size of one prop as it comes: [width, height, depth] in metres
  P.dim = (n) => GEO[n].userData.dim;
  // Builder.build hands its list over: [x, y, z, size, turn, { sx, sy, sz, col }]
  P.add = (parent, name, list) => wait.push([parent, name, list]);
  // Stone walls stand still, so they are laid out once, in patches of the village, and never sent again. One copy is shown for
  // the whole picture quality (the full one on a computer's upper levels, the light one on phones and the lower levels), so no stone changes shape as
  // Mary walks. three.js leaves out the patches that are out of view.
  const PATCH = 11, PHONE = matchMedia("(pointer: coarse)").matches; let stones = [], stoneLv = null;
  function lay(root, name, items) {
    const by = new Map(); for (const o of items) { const k = Math.floor(o.x / PATCH) + "," + Math.floor(o.z / PATCH); if (!by.has(k)) by.set(k, []); by.get(k).push(o); }
    for (const list of by.values()) {
      const make = (geo, cast) => { const im = new THREE.InstancedMesh(geo, stoneMat, list.length); im.castShadow = cast; im.receiveShadow = true; list.forEach((o, i) => { im.setMatrixAt(i, o.M); if (o.col) im.setColorAt(i, o.col); }); im.computeBoundingSphere(); root.add(im); return im; };
      const s = { hi: make(GEO[name], false), lo: make(GEO[name + "-lo"], false) }; if (KIND[name].cast) make(GEO[name + "-lo"], true).layers.set(VG.api.SHADOW_LAYER);
      stones.push(s);
    }
    stoneLv = null;
  }
  function stoneLevel() { const full = VG.perf.level <= 2 && !PHONE; if (full === stoneLv) return; stoneLv = full; for (const s of stones) { s.hi.visible = full; s.lo.visible = !full; } }
  function flush() {
    const by = new Map();
    for (const [parent, name, list] of wait) {
      let root = parent; while (root.parent && root.parent.type !== "Scene") root = root.parent;
      root.updateWorldMatrix(true, false); parent.updateWorldMatrix(true, false);
      const rel = new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(parent.matrixWorld);
      if (!by.has(root)) by.set(root, new Map()); const m = by.get(root); if (!m.has(name)) m.set(name, []);
      for (const [x, y, z, s, ry, o = {}] of list) {
        const M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s * (o.sx || 1), s * (o.sy || 1), s * (o.sz || 1))).premultiply(rel);
        m.get(name).push({ M, x: M.elements[12], z: M.elements[14], ball: VGView.ball(GEO[name], M), col: o.col ? new THREE.Color(o.col) : null });
      }
    }
    wait = [];
    for (const [root, m] of by) for (const [name, items] of m) {
      if (KIND[name].stone) { lay(root, name, items); continue; }
      const K = KIND[name], make = (geo, cast) => { const im = new THREE.InstancedMesh(geo, name === "ball" ? ballMat : K.stone ? stoneMat : mat, items.length); im.castShadow = !!cast; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; if (items[0].col) for (let i = 0; i < items.length; i++) im.setColorAt(i, items[i].col); root.add(im); return im; };
      sets.push({ root, items, K, hi: make(GEO[name], false), lo: name === "ball" ? null : make(GEO[name + "-lo"], false), sh: K.cast ? make(GEO[name + "-lo"], true) : null });
      const sh = sets[sets.length - 1].sh; if (sh) sh.layers.set(VG.api.SHADOW_LAYER);
    }
    lx = 1e9;
  }
  // which copy of each one shows, by how far from her it stands; inView() then hands over the ones in view
  function pick(x, z, root) {
    const k = REACH();
    for (const s of sets) {
      if (s.root !== root) continue; let same = true;
      // which copy each one shows: most steps change nothing, and then nothing is sent to the graphics chip
      const was = s.was || (s.was = new Uint8Array(s.items.length).fill(255));
      s.items.forEach((o, i) => { const d = Math.hypot(o.x - x, o.z - z), w = d > s.K.far ? 0 : (d < s.K.near * k || !s.lo ? 1 : 2) + (s.sh && d < SHADE ? 4 : 0); if (was[i] !== w) { was[i] = w; same = false; } });
      if (!same) s.seen = null;
    }
    VGView.again();
  }
  // the full and the light copies the camera can see, and the shadows that reach into the view (js/vg-view.js); nothing is sent when they are the same ones as before
  function inView() {
    for (const s of sets) {
      if (!s.root.visible || !s.was) continue; let same = !!s.seen, h = 0, l = 0, c = 0; const seen = s.seen || (s.seen = new Uint8Array(s.items.length));
      for (let i = 0; i < seen.length; i++) { const b = s.items[i].ball, w = s.items[i].hid ? 0 : s.was[i] & 3, v = (w && VGView.sees(b[0], b[1], b[2], b[3]) ? w : 0) + (s.was[i] & 4 && VGView.shades(b[0], b[1], b[2], b[3]) ? 4 : 0); if (seen[i] !== v) { seen[i] = v; same = false; } }
      if (same) continue;
      for (let i = 0; i < seen.length; i++) { const o = s.items[i], w = seen[i] & 3; if (seen[i] & 4) s.sh.setMatrixAt(c++, o.M); if (!w) continue; const im = w === 1 ? s.hi : s.lo, k = w === 1 ? h++ : l++; im.setMatrixAt(k, o.M); if (o.col) im.setColorAt(k, o.col); }
      for (const [im, n] of [[s.hi, h], [s.lo, l], [s.sh, c]]) if (im) { VGView.sent(im, n); im.visible = n > 0; }
    }
  }
  VGView.add(inView);
  // a house that turns see-through takes its windows, roof baskets and vine along (they used to stay behind, hanging in the air)
  P.fade = (f, root, gone) => {
    for (const s of sets) if (s.root === root) for (const o of s.items) if (o.x > f.x0 - 0.3 && o.x < f.x1 + 0.3 && o.z > f.z0 - 0.3 && o.z < f.z1 + 0.3) o.hid = gone;
    VGView.again();
  };
  // each frame: new props are placed, and which stand near is worked out again when she has gone a couple of metres
  P.tick = (p, root) => {
    if (!P.have || !p) return; if (wait.length) flush(); stoneLevel();
    if (root === lm && Math.hypot(p.x - lx, p.z - lz) < 1.5) return; lx = p.x; lz = p.z; lm = root; pick(lx, lz, root);
  };
  // what lies in a basket: a heap of figs, olives or loaves
  const HEAP = { fruitR: ["#7a3b52", "#8a4660", "#63304a", 0.072], fruitG: ["#7d8a3c", "#93a04a", "#5f6b30", 0.058], bread: ["#c98f4e", "#d6a262", "#b97e40", 0.115] };
  P.heap = (b, x, y, z, kind) => {
    const H = HEAP[kind]; if (!H) return false; const r = H[3], loaf = kind === "bread", n = loaf ? 4 : r > 0.065 ? 7 : 9, h = (k) => { const v = Math.sin(x * 12.9 + z * 78.2 + k * 37.7) * 43758.5; return v - Math.floor(v); };
    const put = (dx, dy, dz, i) => b.prop("rich:ball", x + dx, y + dy, z + dz, r * (0.92 + h(i) * 0.16), h(i + 9) * 6, { sy: loaf ? 0.62 : 0.92, sx: loaf ? 1.15 : 1, col: H[(h(i + 20) * 3) | 0] });
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + h(99), q = loaf ? 0.12 : 0.21 - r * 0.5; put(Math.cos(a) * q, 0.3, Math.sin(a) * q, i); }
    for (let i = 0; i < (loaf ? 1 : 4); i++) { const a = i / 4 * 6.283 + 0.5; put(loaf ? 0 : Math.cos(a) * r * 1.3, 0.3 + r * (loaf ? 0.7 : 1), loaf ? 0 : Math.sin(a) * r * 1.3, 30 + i); }
    if (!loaf) put(0, 0.3 + r * 1.9, 0, 50);
    return true;
  };
  return P;
})();
