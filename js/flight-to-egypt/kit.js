// The Flight to Egypt: loads the clay models (made in Blender, see the pack's models/flight_to_egypt) and hands
// out shared geometry. Every prop uses one material and one texture sheet, so a frame needs few draw calls.
const FlightKit = (() => {
  const V = "?v=" + (window.WWJ_BUILD || ""), DIR = "data/flight/";
  const mats = {}, roots = {};
  let atlas = null;
  const texture = (url) => new Promise((ok, no) => new THREE.TextureLoader().load(DIR + url + V, (t) => { t.colorSpace = THREE.SRGBColorSpace; ok(t); }, undefined, () => no(new Error("texture " + url))));
  const model = (url) => new Promise((ok, no) => new GLTFLoader().load(DIR + url + V, ok, undefined, () => no(new Error("model " + url))));

  async function load(onStep) {
    let n = 0; const step = (p) => p.then((r) => { onStep(++n / 7); return r; });
    const [a, sand, dirt, kit, donkey, joseph, mary] = await Promise.all([texture("clay_atlas.webp"), texture("dry_earth_sand.webp"), texture("dirt_path.webp"), model("kit.glb"), model("donkey.glb"), model("joseph_seated_runner.glb"), model("mary_seated_runner.glb")].map(step));
    atlas = a; a.flipY = false; a.anisotropy = 4;                               // glTF texture coordinates start at the top
    for (const t of [sand, dirt]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
    mats.clay = new THREE.MeshLambertMaterial({ map: a, vertexColors: true, side: THREE.DoubleSide });
    mats.glow = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    mats.arch = mats.clay;
    mats.sand = sand; mats.dirt = dirt;
    for (const g of [kit, donkey]) { g.scene.updateMatrixWorld(true); g.scene.children.forEach((r) => { roots[r.name.replace(/_?\d+$/, "")] = r; }); }
    if (!roots.wooden_cart_runner) kit.scene.children[0].children.forEach((r) => { roots[r.name.replace(/_?\d+$/, "")] = r; });
    const skin = (g) => { let m = null; g.scene.traverse((o) => { if (o.isMesh) m = o; }); g.scene.updateMatrixWorld(true); return m; };
    roots.joseph = skin(joseph); roots.mary = skin(mary);
  }
  // geometry of one named part, in its model's own space (or the part's, when it turns about a pivot)
  function part(root, name, local) {
    const R = roots[root]; if (!R) throw new Error("no model " + root);
    const inv = new THREE.Matrix4(), out = { clay: null, glow: null, pivot: new THREE.Vector3() };
    const node = name ? R.children.find((c) => c.name.replace(/_?\d+$/, "") === name || c.name === name) : R; if (!node) throw new Error("no part " + root + "/" + name);
    node.getWorldPosition(out.pivot); R.updateWorldMatrix(true, true);
    inv.copy((local ? node : R).matrixWorld).invert(); const got = { clay: [], glow: [], own: [] };
    node.traverse((o) => { if (o.isMesh) { const k = o.material.name === "glow" ? "glow" : o.material.name === "clay" ? "clay" : "own"; got[k].push({ g: o.geometry, m: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld) }); if (k === "own") out.ownMat = o.material; } });
    for (const k of ["clay", "glow", "own"]) if (got[k].length) out[k] = merge(got[k]);
    return out;
  }
  // joins pieces into one flat-shaded geometry; items: {g, m, tint}
  function merge(items) {
    let n = 0; for (const i of items) n += i.g.index ? i.g.index.count : i.g.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Uint8Array(n * 3), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let k = 0;
    for (const { g, m, tint } of items) {
      const p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color, idx = g.index, cnt = idx ? idx.count : p.count; nm.getNormalMatrix(m); const flip = m.determinant() < 0;
      for (let i = 0; i < cnt; i++) {
        let j = flip ? i - (i % 3) + [0, 2, 1][i % 3] : i; if (idx) j = idx.getX(j);
        v.fromBufferAttribute(p, j).applyMatrix4(m); v.toArray(P, k * 3); v.fromBufferAttribute(q, j).applyMatrix3(nm).normalize(); v.toArray(N, k * 3);
        if (u) { U[k * 2] = u.getX(j); U[k * 2 + 1] = u.getY(j); }
        for (let a = 0; a < 3; a++) C[k * 3 + a] = Math.min(255, Math.round((c ? [c.getX(j), c.getY(j), c.getZ(j)][a] : 1) * (tint ? tint[a] : 1) * 255));
        k++;
      }
    }
    const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.BufferAttribute(P, 3)); o.setAttribute("normal", new THREE.BufferAttribute(N, 3)); o.setAttribute("uv", new THREE.BufferAttribute(U, 2)); o.setAttribute("color", new THREE.BufferAttribute(C, 3, true)); o.computeBoundingSphere(); return o;
  }
  function person(name) {
    const src = roots[name], m = new THREE.MeshLambertMaterial({ map: src.material.map, flatShading: true });
    const g = src.geometry.clone(); g.applyMatrix4(src.matrixWorld);
    const o = new THREE.Mesh(g, m); o.updateMorphTargets(); o.castShadow = true; return o;
  }
  // soft round picture for glows and contact shadows
  function soft(inner, outer) {
    const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  return { load, part, merge, person, soft, mats };
})();
