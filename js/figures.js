// Clay figures: Bobby's Tripo3D characters, rigged and animated in Blender (Walk, Idle), as GLB files.
// Figures.load(name) fetches one; Figures.character(name, opts) clones it with its own AnimationMixer.
// A figure answers to the same pose hooks as a Blocky character (arms, legs, head, body, rig, squash,
// kneeling, turn), so game code that raises an arm to carry a jar or kneels to grind works on both.
//   Figures.load("mary").then(...)      Figures.ready("mary")
//   Figures.character("mary", { height, tint: { blue: "#a8323a", white: "#e8d0b0", hair: "grey" } })
//   Figures.animate(c, { speed: 0..1, air, dt })
const Figures = (() => {
  const FILES = { mary: "data/models/mary.glb", mary_golden: "data/models/mary_golden.glb", woman: "data/models/village_woman.glb", joseph: "data/models/joseph.glb", jesus: "data/models/jesus.glb", elder: "data/models/villager_elder.glb", gabriel: "data/models/gabriel.glb", boy: "data/models/village_boy.glb", girl: "data/models/village_girl.glb", shepherd: "data/models/shepherd_boy.glb", staff: "data/models/shepherd_staff.glb", sheep: "data/models/sheep.glb", marys_house: "data/models/marys_house.glb", tree: "data/models/tree.glb", tree_lo: "data/models/tree_lo.glb", backdrop: "data/models/nazareth_backdrop.glb", pot: "data/models/clay_pot.glb", pot_cracked: "data/models/clay_pot_cracked.glb", kiln_jar: "data/models/cracked_kiln_jar.glb", signpost: "data/models/wooden_signpost.glb", desert_house: "data/models/desert_house.glb", gospelbob: "data/models/gospelbob.glb", bramble: "data/models/bramble.glb", joseph_village: "data/models/joseph_village.glb", elder_woman: "data/models/elder_woman.glb", goat: "data/models/goat.glb", donkey: "data/models/donkey.glb", chicken: "data/models/chicken.glb", sparrow: "data/models/sparrow.glb" };
  // buildings bring a walkable height grid (from Blender) along with the model
  const HEIGHTS = { marys_house: "data/models/marys_house_height.json", desert_house: "data/models/desert_house_heights.json" };
  const cache = {}, pending = {};
  function load(name) {
    if (cache[name]) return Promise.resolve(cache[name]);
    if (pending[name]) return pending[name];
    if (typeof GLTFLoader === "undefined" || !FILES[name]) return Promise.reject(new Error("no loader for " + name));
    pending[name] = new Promise((res, rej) => {
      const v = "?v=" + (window.WWJ_BUILD || "");
      const hp = HEIGHTS[name] ? fetch(HEIGHTS[name] + v).then((r) => { if (!r.ok) throw new Error(HEIGHTS[name] + " " + r.status); return r.json(); }) : Promise.resolve(null);
      new GLTFLoader().load(FILES[name] + v, (g) => { hp.then((hj) => { prep(g); g.heights = hj; cache[name] = g; res(g); }, (e) => { delete pending[name]; rej(e); }); }, undefined, (e) => { delete pending[name]; rej(e); });
    });
    return pending[name];
  }
  function prep(g) {
    g.scene.traverse((n) => {
      if (!n.isMesh) return;
      const old = n.material, m = new THREE.MeshStandardMaterial({ map: old.map || null, roughness: 0.66, metalness: 0, color: old.map || !old.color ? 0xffffff : old.color.clone() });          // untextured props (the staff) keep their colour
      if (m.map) { m.map.userData.ao = !!n.geometry.attributes._ao; m.map.colorSpace = THREE.SRGBColorSpace; m.map.anisotropy = 4; }
      // a glowing part (Gabriel's gold halo) keeps its emissive gold and a little metal sheen
      if (old.emissive && (old.emissive.r + old.emissive.g + old.emissive.b) > 0.01) { if (typeof VG !== "undefined" && VG.clayTex) { m.map = VG.clayTex("gold"); m.color.set(0xffffff); } m.emissive.copy(old.emissive); m.emissiveIntensity = old.emissiveIntensity || 1; m.emissiveMap = old.emissiveMap || null; m.metalness = old.metalness || 0; m.roughness = Math.min(m.roughness, old.roughness != null ? old.roughness : 0.66); }
      // a model that brings its own metal/rough and normal maps (Mary's golden festival robe: the gold thread
      // shines, the embroidery has relief) keeps them; every other figure stays matte clay
      if (old.metalnessMap && old.normalMap) { m.metalnessMap = m.roughnessMap = old.metalnessMap; m.metalness = 0.5; m.roughness = old.roughness; m.normalMap = old.normalMap; m.normalScale.copy(old.normalScale); m.userData.envK = 2.6; }          // half metal and more studio light: full metal read dark olive under the village sky
      clayLook(m, !!n.geometry.attributes._ao);
      n.material = m; n.castShadow = true; n.receiveShadow = true;
      // a culling sphere from the bind pose, with room for hops and raised arms, so off-screen figures aren't drawn
      n.geometry.computeBoundingSphere(); const sp = n.geometry.boundingSphere.clone(); sp.radius *= 1.35; n.geometry.userData.cull = sp;
    });
    g.scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g.scene); g.height = box.max.y - box.min.y || 1.95;
  }
  // ---- the render look (Bobby 2026-12-18: "make the models look like the renders").
  // Two things Blender's renders have that a plain game material lacks: a soft studio light that wraps around
  // the clay from every side (an environment map, set by the village for each time of day: setEnv), and dark
  // creases where light can't reach (ambient occlusion baked per vertex by tools/bake_ao.mjs into an _AO
  // attribute). The occlusion dims only the soft fill light (sky, bounce, studio), plus a little of the sun,
  // so creases read without the figure turning muddy.
  const clayMats = new Set(), LOOK = { env: null, envI: 0.35, ao: { value: 1 } };
  function clayLook(m, hasAo) {
    m.envMap = LOOK.env; m.envMapIntensity = LOOK.envI * (m.userData.envK || 1); m.userData.ao = hasAo; clayMats.add(m);
    if (!hasAo) return m;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uClayAo = LOOK.ao;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float _ao;\nvarying float vClayAo;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvClayAo = _ao;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vClayAo;\nuniform float uClayAo;")
        .replace("#include <aomap_fragment>", `#include <aomap_fragment>
          float clayAo = mix(1.0, smoothstep(0.02, 0.8, vClayAo), uClayAo);
          reflectedLight.indirectDiffuse *= clayAo;
          reflectedLight.indirectSpecular *= clayAo * clayAo;
          reflectedLight.directDiffuse *= mix(1.0, clayAo, 0.3 * uClayAo);`);
    };
    m.customProgramCacheKey = () => "clayAo";
    return m;
  }
  // the studio light for every clay material: a PMREM texture from the village (or null), and how strong it is
  function setEnv(tex, intensity) {
    if (intensity != null) LOOK.envI = intensity;
    const swap = (LOOK.env === null) !== (tex === null); LOOK.env = tex;
    for (const m of clayMats) { m.envMap = tex; m.envMapIntensity = LOOK.envI * (m.userData.envK || 1); if (swap) m.needsUpdate = true; }
  }
  // 0..1: how much of the baked creases show (0 = the old look, for side-by-side checks)
  function setAo(k) { LOOK.ao.value = k; }

  // A static prop (pots, jars): its meshes with a matrix that stands it on y = 0, centred, 1 unit tall.
  const parts = {};
  function prop(name) {
    if (parts[name] || !cache[name]) return parts[name] || null;
    const sc = cache[name].scene, box = new THREE.Box3().setFromObject(sc), c = box.getCenter(new THREE.Vector3()), h = box.max.y - box.min.y || 1;
    const norm = new THREE.Matrix4().makeScale(1 / h, 1 / h, 1 / h).multiply(new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z));
    const out = []; sc.traverse((n) => { if (n.isMesh) out.push({ geometry: n.geometry, material: n.material, matrix: norm.clone().multiply(n.matrixWorld) }); });
    out.aspect = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / h;          // width / height
    return (parts[name] = out);
  }
  // one prop as its own Group (for things that move or break); tint is an optional colour wash over the texture
  const tintMats = {};
  function propMesh(name, height, tint) {
    const P = prop(name); if (!P) return null;
    const g = new THREE.Group();
    for (const p of P) {
      let m = p.material;
      if (tint) { const k = name + tint; m = tintMats[k] || (tintMats[k] = (() => { const t = clayLook(p.material.clone(), p.material.userData.ao); t.color = new THREE.Color(0xffffff).lerp(new THREE.Color(tint), 0.35); return t; })()); }
      const k = new THREE.Mesh(p.geometry, m); k.matrixAutoUpdate = false; k.matrix.copy(p.matrix); k.castShadow = true; k.receiveShadow = true; g.add(k);
    }
    g.scale.setScalar(height); return g;
  }
  // a small bird (Bobby's clay sparrow): one model standing with folded wings, one in flight whose wings turn at
  // the shoulder. flap(k): 1 = wings up, -1 = down. white = plain pale clay instead of its colours (the doves).
  let paleClay = null;
  function bird(white) {
    const g = cache.sparrow; if (!g) return null;
    if (white && !paleClay) paleClay = clayLook(new THREE.MeshStandardMaterial({ color: "#f8f3ea", roughness: 0.72, metalness: 0 }), false);
    const group = new THREE.Group(), fly = new THREE.Group(), part = (n, to) => {
      const src = g.scene.getObjectByName(n), k = new THREE.Mesh(src.geometry, white ? paleClay : src.material);
      k.position.copy(src.position); k.castShadow = true; k.receiveShadow = true; to.add(k); return k;
    };
    const stand = part("stand", group); part("fly_body", fly); const l = part("fly_wingL", fly), r = part("fly_wingR", fly); group.add(fly); fly.visible = false;
    return { group, setFlying(on) { fly.visible = on; stand.visible = !on; }, flap(k) { const a = 0.72 - k * 0.72; l.rotation.z = -a; r.rotation.z = a; } };
  }
  const ready = (name) => !!cache[name];
  const get = (name) => cache[name] || null;

  // ---- recoloured textures for stand-in villagers and outfits (robe blue -> another dye, the white cloth, grey hair)
  const tints = {};
  function rgb2hsl(r, g, b) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    return [h, s, l];
  }
  function hue2(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; }
  function hsl2rgb(h, s, l) { if (!s) return [l, l, l]; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return [hue2(p, q, h + 1 / 3), hue2(p, q, h), hue2(p, q, h - 1 / 3)]; }
  const hexHsl = (hex) => { const c = new THREE.Color(hex); return rgb2hsl(c.r, c.g, c.b); };
  // Each pixel is sorted by colour into the model's dyed robe (blue), its undyed cloth (veil, scarf, belt, tunic),
  // or dark hair, and recoloured with its shading kept (brightness relative to that colour's average).
  const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
  const LB = lum(76, 118, 151), LW = lum(221, 212, 191), LH = lum(72, 44, 30);
  function tintMap(name, map, t, size) {
    const key = name + JSON.stringify(t) + size;
    if (tints[key]) return tints[key];
    const img = map.image, W = Math.min(size, img.width), H = Math.min(size, img.height);
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H), px = d.data;
    const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r * 255, c.g * 255, c.b * 255]; };
    const blue = t.blue && rgb(t.blue), white = t.white && rgb(t.white);
    const cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i], gg = px[i + 1], b = px[i + 2], L = lum(r, gg, b);
      let w = 0, o = null;
      if (blue && b > r + 12) { w = cl((b - r - 12) / 22); const k = L / LB; o = [blue[0] * k, blue[1] * k, blue[2] * k]; }
      else if (white && r > 105) { const ch = (r - b) / r; w = cl((0.27 - ch) / 0.07) * cl((r - 105) / 35); const k = L / LW; o = [white[0] * k, white[1] * k, white[2] * k]; }
      else if (t.hair && r < 125 && r > b + 10 && (r - b) / r > 0.3) {
        w = cl((125 - r) / 25);
        if (t.hair === "grey") { const k = Math.min(1.25, 0.55 + 0.45 * L / LH); o = [176 * k, 170 * k, 162 * k]; }
        else o = [r * 0.55, gg * 0.55, b * 0.55];
      }
      if (o && w > 0) { px[i] = r + (Math.min(255, o[0]) - r) * w; px[i + 1] = gg + (Math.min(255, o[1]) - gg) * w; px[i + 2] = b + (Math.min(255, o[2]) - b) * w; }
    }
    g.putImageData(d, 0, 0);
    // a new texture (Texture.clone would share the image source and repaint the original too)
    const tex = new THREE.CanvasTexture(cv); tex.flipY = map.flipY; tex.wrapS = map.wrapS; tex.wrapT = map.wrapT; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    return (tints[key] = clayLook(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.66, metalness: 0 }), map.userData.ao));
  }

  function character(name, o = {}) {
    const g = cache[name];
    const model = SkeletonUtils.clone(g.scene);
    // villagers share small recoloured textures; the player's outfits keep full size
    if (o.tint && (o.tint.blue || o.tint.white || o.tint.hair)) model.traverse((n) => { if (n.isMesh && n.material.map) n.material = tintMap(name, n.material.map, o.tint, o.hero ? 1024 : 512); });
    const meshes = [];
    model.traverse((n) => { if (n.isMesh) { n.castShadow = true; n.frustumCulled = true; if (n.geometry.userData.cull) n.boundingSphere = n.geometry.userData.cull.clone(); meshes.push(n); } });
    const group = new THREE.Group(), rig = new THREE.Group(); group.add(rig); rig.add(model);
    const k = (o.height || 1.6) / g.height; model.scale.setScalar(k);
    // GLTFLoader strips dots from names ("upper_arm.L" becomes "upper_armL"), so keep both spellings
    const bones = {}; model.traverse((n) => { if (n.isBone) { bones[n.name] = n; bones[n.name.replace(/([LR])$/, ".$1")] = n; } });
    const mixer = new THREE.AnimationMixer(model), clip = (nm) => g.animations.find((a) => a.name === nm);
    const walk = clip("Walk") && mixer.clipAction(clip("Walk")), idle = clip("Idle") && mixer.clipAction(clip("Idle"));
    if (walk) { walk.play(); walk.setEffectiveWeight(0); walk.time = Math.random() * 0.8; }
    if (idle) { idle.play(); idle.setEffectiveWeight(1); idle.time = Math.random() * 2; }
    const P = () => new THREE.Object3D();
    return { glb: true, name, group, clips: g.animations, shot: null, shotW: 0, rig, model, meshes, k, H: g.height * k, bones, mixer, walk, idle, walkW: 0, acc: 0, tick: (Math.random() * 6) | 0, shadow: true, touched: [],
      head: P(), body: P(), arms: [P(), P()], fore: [P(), P()], legs: [P(), P()], phase: 0, face: 0, turn: 0, squash: 0 };
  }

  // a held prop (the shepherd's staff) fixed to one of a figure's bones, in the model's own units
  function hold(c, prop, boneName, pos, rot) {
    const bone = c.bones[boneName] || c.bones[boneName.replace(/\.([LR])$/, "$1")], g = cache[prop];
    if (!bone || !g) return null;
    const m = g.scene.clone(true); m.position.set(...pos); m.rotation.set(...rot);
    m.traverse((n) => { if (n.isMesh) { n.castShadow = c.shadow; c.meshes.push(n); } });
    bone.add(m); return m;
  }
  // ---- animals (Bobby's Tripo sheep, goat, donkey and chicken): Walk, Idle and an optional Graze clip that comes and goes on its own
  function creature(name, o = {}) {
    const g = cache[name], model = SkeletonUtils.clone(g.scene), meshes = [];
    model.traverse((n) => { if (n.isMesh) { n.castShadow = true; n.frustumCulled = true; if (n.geometry.userData.cull) n.boundingSphere = n.geometry.userData.cull.clone(); meshes.push(n); } });
    const group = new THREE.Group(); group.add(model); model.scale.setScalar((o.height || 0.5) / g.height);
    const mixer = new THREE.AnimationMixer(model);
    // each animal starts its clips at a random point, so a flock never moves in step
    const act = (nm) => { const c = g.animations.find((a) => a.name === nm); if (!c) return null; const a = mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); a.time = Math.random() * c.duration; return a; };
    const walk = act("Walk"), idle = act("Idle"), graze = act("Graze");
    if (idle) idle.setEffectiveWeight(1);
    return { glb: true, creature: true, name, group, model, meshes, mixer, walk, idle, graze, walkW: 0, grazeW: 0, grazing: false, next: 1 + Math.random() * 6, acc: 0, tick: (Math.random() * 6) | 0, shadow: true };
  }
  function animateCreature(c, s) {
    const { speed = 0, lod = 1 } = s; c.acc += s.dt || 0.016;
    if (lod > 1 && (++c.tick % lod)) return;
    const dt = c.acc; c.acc = 0;
    // standing still: now and then the head goes down to the grass for a whole nibble (or two), then back to looking around
    c.next -= dt;
    if (c.next < 0) {
      if (!c.grazing && c.graze && speed < 0.1 && Math.random() < 0.7) { c.grazing = true; c.graze.time = 0; c.next = c.graze.getClip().duration * (Math.random() < 0.5 ? 1 : 2) - 0.05; }
      else { c.grazing = false; c.next = 3 + Math.random() * 7; }
    }
    if (speed > 0.1 && c.grazing && c.grazeW < 0.05) c.grazing = false;
    const k = Math.min(1, dt * 5);
    c.walkW += ((speed > 0.08 ? 1 : 0) - c.walkW) * Math.min(1, dt * 8);
    c.grazeW += ((c.grazing ? 1 : 0) - c.grazeW) * k;
    if (c.walk) { c.walk.setEffectiveWeight(c.walkW); c.walk.timeScale = Math.max(0.6, Math.min(2, speed / 0.8)); }
    if (c.graze) c.graze.setEffectiveWeight((1 - c.walkW) * c.grazeW);
    if (c.idle) c.idle.setEffectiveWeight((1 - c.walkW) * (1 - (c.graze ? c.grazeW : 0)));
    c.mixer.update(dt);
  }
  // rotate a bone about the figure's own axes (x: left, y: up, z: forward), on top of the animated pose
  const _pq = new THREE.Quaternion(), _gq = new THREE.Quaternion(), _r = new THREE.Quaternion(), _e = new THREE.Euler(), _w = new THREE.Quaternion(), _gi = new THREE.Quaternion();
  // The mixer only writes a bone when its animated value changed since the last frame, so a pose added on
  // top would pile up frame after frame (arms and legs spinning). Each turned bone remembers its clean
  // animated rotation, and gets it back before the next mixer update.
  function turnBone(c, bone, rx, rz, ry = 0) {
    if (!bone || (!rx && !rz && !ry)) return;
    const u = bone.userData;
    if (!u.turned) { (u.q0 || (u.q0 = new THREE.Quaternion())).copy(bone.quaternion); u.turned = true; c.touched.push(bone); }
    c.group.getWorldQuaternion(_gq); bone.parent.getWorldQuaternion(_pq);
    _e.set(rx, ry, rz, "ZXY"); _r.setFromEuler(_e);
    // world rotation = G * R * G^-1, applied to the bone's world orientation
    _w.copy(_pq).multiply(bone.quaternion);
    const gi = _gi.copy(_gq).invert();
    _w.premultiply(gi).premultiply(_r).premultiply(_gq);
    bone.quaternion.copy(_pq.invert().multiply(_w));
    bone.updateMatrixWorld(true);
  }
  // shadow casting on or off (far figures skip the shadow pass)
  function setShadow(c, on) { if (c.shadow === on) return; c.shadow = on; for (const m of c.meshes) m.castShadow = on; }
  function animate(c, s) {
    const { speed = 0, air = 0, lod = 1 } = s, v = speed * 5;
    // far figures: the skeleton is updated every lod-th frame (time adds up, so they keep pace)
    c.acc += s.dt || 0.016;
    const A = c.arms;
    if (lod > 1 && !air && !c.kneeling && (++c.tick % lod) && !A[0].rotation.x && !A[1].rotation.x && !c.body.rotation.x) {
      for (const p of [A[0], A[1], c.head, c.body, c.fore[0], c.fore[1], c.legs[0], c.legs[1]]) p.rotation.set(0, 0, 0);
      c.group.rotation.y += (c.turn - c.group.rotation.y) * Math.min(1, (s.dt || 0.016) * 12);
      return;
    }
    const dt = c.acc; c.acc = 0;
    for (const b of c.touched) { b.quaternion.copy(b.userData.q0); b.userData.turned = false; }
    c.touched.length = 0;
    const target = air ? 0.15 : Math.min(1, v / 1.1);
    c.walkW += (target - c.walkW) * Math.min(1, dt * 9);
    // running (Mary, js/vg-core): the legs reach further each step rather than cycling much faster,
    // so the figure stays crisp (a 2.7x walk cycle looked blurry to Bobby, 2026-12-12)
    const runK = c.runK || 0;
    if (c.walk) { c.walk.setEffectiveWeight(c.walkW); c.walk.timeScale = Math.max(0.75, Math.min(1.8 + 0.3 * runK, v / 2.0)); }
    if (c.idle) c.idle.setEffectiveWeight(1 - c.walkW);
    // a one-off clip (play()) fades in over the idle and walk, and back out at its end
    if (c.shot) {
      const sh = c.shot, a = sh.action, d = a.getClip().duration; sh.t += dt;
      c.shotW = Math.min(1, sh.t / sh.fade, Math.max(0, (d - sh.t) / sh.fade));
      a.setEffectiveWeight(c.shotW);
      if (c.walk) c.walk.setEffectiveWeight(c.walkW * (1 - c.shotW));
      if (c.idle) c.idle.setEffectiveWeight((1 - c.walkW) * (1 - c.shotW));
      if (sh.t >= d) { a.stop(); c.shot = null; c.shotW = 0; sh.done(); }
    }
    const B = c.bones;
    if (!c.bind) { c.bind = {}; for (const n of ["thigh.L", "thigh.R", "shin.L", "shin.R"]) if (B[n]) c.bind[n] = B[n].quaternion.clone(); }
    c.mixer.update(dt);
    if (runK > 0.02 && c.walkW > 0.3) {
      const k = 1 + 0.5 * runK * c.walkW;
      for (const n in c.bind) { const bone = B[n], u = bone.userData; if (!u.turned) { (u.q0 || (u.q0 = new THREE.Quaternion())).copy(bone.quaternion); u.turned = true; c.touched.push(bone); } bone.quaternion.slerpQuaternions(c.bind[n], u.q0, k); bone.updateMatrixWorld(true); }
    }
    // arms thrown up in a hop, unless the game already posed them
    if (air && !A[0].rotation.x && !A[1].rotation.x) { A[0].rotation.set(air > 0 ? -2.2 : -1.4, 0, air > 0 ? 0.5 : 0.9); A[1].rotation.set(air > 0 ? -2.2 : -1.4, 0, air > 0 ? -0.5 : -0.9); }
    turnBone(c, B["upper_arm.L"], A[0].rotation.x, A[0].rotation.z);
    turnBone(c, B["upper_arm.R"], A[1].rotation.x, A[1].rotation.z);
    turnBone(c, B.head, c.head.rotation.x * 0.7, c.head.rotation.z, c.head.rotation.y);
    // task poses: the body bends at the spine and chest (half each), elbows bend on top of the arm turn
    const bo = c.body.rotation;
    if (bo.x || bo.y || bo.z) { turnBone(c, B.spine, bo.x * 0.5, bo.z * 0.5, bo.y * 0.5); turnBone(c, B.chest, bo.x * 0.5, bo.z * 0.5, bo.y * 0.5); }
    turnBone(c, B["forearm.L"], c.fore[0].rotation.x, c.fore[0].rotation.z, c.fore[0].rotation.y);
    turnBone(c, B["forearm.R"], c.fore[1].rotation.x, c.fore[1].rotation.z, c.fore[1].rotation.y);
    // kneeling (grinding, praying): knees down, shins back, the body lowered
    const kneel = !!c.kneeling; c.kneelK = (c.kneelK || 0) + ((kneel ? 1 : 0) - (c.kneelK || 0)) * Math.min(1, dt * 10);
    if (c.kneelK > 0.01) { turnBone(c, B["thigh.L"], -0.25 * c.kneelK, 0); turnBone(c, B["thigh.R"], -0.25 * c.kneelK, 0); turnBone(c, B["shin.L"], 1.5 * c.kneelK, 0); turnBone(c, B["shin.R"], 1.5 * c.kneelK, 0); }
    // seated on a stool (the potter): thighs forward, shins down, the hips lowered to the seat; c.kick swings the right foot
    c.seatK = (c.seatK || 0) + ((c.seated ? 1 : 0) - (c.seatK || 0)) * Math.min(1, dt * 10);
    if (c.seatK > 0.01) { const q = c.seatK, kk = c.kick || 0; turnBone(c, B["thigh.L"], -1.25 * q, 0); turnBone(c, B["thigh.R"], (-1.25 + kk * 0.12) * q, 0); turnBone(c, B["shin.L"], 1.15 * q, 0); turnBone(c, B["shin.R"], (1.15 - kk * 0.35) * q, 0); }
    // legs tucked up in a jump or a vault (c.tuck 0..1, set by the game each frame)
    const tk = c.tuck || 0;
    if (tk > 0.01) { turnBone(c, B["thigh.L"], -1.0 * tk, 0); turnBone(c, B["thigh.R"], -0.7 * tk, 0); turnBone(c, B["shin.L"], 1.3 * tk, 0); turnBone(c, B["shin.R"], 1.0 * tk, 0); }
    c.tuck = 0;
    // the game sets poses every frame; clear them so a finished pose lets go
    for (const p of [A[0], A[1], c.head, c.body, c.fore[0], c.fore[1], c.legs[0], c.legs[1]]) p.rotation.set(0, 0, 0);
    // squash on landing, stretch on take-off
    c.squash *= Math.pow(0.0005, dt);
    const sq = c.squash; c.rig.scale.set(1 + sq * 0.16, 1 - sq * 0.16, 1 + sq * 0.16);
    c.rig.position.y = -(c.kneelK * 0.19 + c.seatK * (c.seatDrop || 0.1)) * c.H + (air > 0 ? 0.02 : 0);
    c.group.rotation.y += (c.turn - c.group.rotation.y) * Math.min(1, (s.dt || 0.016) * 12);
  }
  // play a named clip of the figure's once (Mary's "Admire"), blended in and out over fade seconds; resolves when it ends
  function play(c, name, fade = 0.4) {
    const clip = c.clips && c.clips.find((a) => a.name === name);
    if (!clip) return Promise.resolve(false);
    if (c.shot) { c.shot.action.stop(); c.shot.done(); }
    const a = c.mixer.clipAction(clip); a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.setEffectiveWeight(0); a.play();
    return new Promise((res) => { c.shot = { action: a, t: 0, fade, done: () => res(true) }; });
  }
  return { load, ready, get, prop, propMesh, bird, character, animate, play, setShadow, hold, creature, animateCreature, setEnv, setAo, FILES };
})();
