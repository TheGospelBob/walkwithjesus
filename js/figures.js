// Clay figures: Bobby's Tripo3D characters, rigged and animated in Blender (Walk, Idle), as GLB files.
// Figures.load(name) fetches one; Figures.character(name, opts) clones it with its own AnimationMixer.
// A figure answers to the same pose hooks as a Blocky character (arms, legs, head, body, rig, squash,
// kneeling, turn), so game code that raises an arm to carry a jar or kneels to grind works on both.
//   Figures.load("mary").then(...)      Figures.ready("mary")
//   Figures.character("mary", { height, tint: { blue: "#a8323a", white: "#e8d0b0", hair: "grey" } })
//   Figures.animate(c, { speed: 0..1, air, dt })
const Figures = (() => {
  const FILES = { mary: "data/models/mary.glb", joseph: "data/models/joseph.glb", jesus: "data/models/jesus.glb", elder: "data/models/villager_elder.glb" };
  const cache = {}, pending = {};
  function load(name) {
    if (cache[name]) return Promise.resolve(cache[name]);
    if (pending[name]) return pending[name];
    if (typeof GLTFLoader === "undefined" || !FILES[name]) return Promise.reject(new Error("no loader for " + name));
    pending[name] = new Promise((res, rej) => {
      new GLTFLoader().load(FILES[name] + "?v=" + (window.WWJ_BUILD || ""), (g) => { prep(g); cache[name] = g; res(g); }, undefined, (e) => { delete pending[name]; rej(e); });
    });
    return pending[name];
  }
  function prep(g) {
    g.scene.traverse((n) => {
      if (!n.isMesh) return;
      const old = n.material, m = new THREE.MeshStandardMaterial({ map: old.map || null, roughness: 0.66, metalness: 0, color: 0xffffff });
      if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
      n.material = m; n.castShadow = true; n.receiveShadow = true; n.frustumCulled = false;
    });
    g.scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g.scene); g.height = box.max.y - box.min.y || 1.95;
  }
  const ready = (name) => !!cache[name];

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
  function tintMap(name, map, t) {
    const key = name + JSON.stringify(t);
    if (tints[key]) return tints[key];
    const img = map.image, W = Math.min(1024, img.width), H = Math.min(1024, img.height);
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d"); g.drawImage(img, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H), px = d.data;
    const blue = t.blue && hexHsl(t.blue), white = t.white && hexHsl(t.white);
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i] / 255, gg = px[i + 1] / 255, b = px[i + 2] / 255; const [h, s, l] = rgb2hsl(r, gg, b);
      let out = null;
      if (blue && h > 0.5 && h < 0.7 && s > 0.15) out = hsl2rgb(blue[0], Math.min(1, blue[1] * (0.6 + s)), Math.min(0.92, l * (blue[2] / 0.5) * 0.9));
      else if (white && s < 0.24 && l > 0.62) out = hsl2rgb(white[0], white[1], Math.min(0.95, l * (0.35 + white[2] * 0.75)));
      else if (t.hair === "grey" && h > 0.02 && h < 0.12 && s > 0.18 && l < 0.4) out = hsl2rgb(0.1, 0.05, 0.5 + l * 0.9);
      else if (t.hair === "dark" && h > 0.02 && h < 0.12 && s > 0.18 && l < 0.4) out = hsl2rgb(h, s * 0.8, l * 0.55);
      if (out) { px[i] = out[0] * 255; px[i + 1] = out[1] * 255; px[i + 2] = out[2] * 255; }
    }
    g.putImageData(d, 0, 0);
    // a new texture (Texture.clone would share the image source and repaint the original too)
    const tex = new THREE.CanvasTexture(cv); tex.flipY = map.flipY; tex.wrapS = map.wrapS; tex.wrapT = map.wrapT; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    return (tints[key] = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.66, metalness: 0 }));
  }

  function character(name, o = {}) {
    const g = cache[name];
    const model = SkeletonUtils.clone(g.scene);
    if (o.tint && (o.tint.blue || o.tint.white || o.tint.hair)) model.traverse((n) => { if (n.isMesh && n.material.map) n.material = tintMap(name, n.material.map, o.tint); });
    model.traverse((n) => { if (n.isMesh) { n.castShadow = true; n.frustumCulled = false; } });
    const group = new THREE.Group(), rig = new THREE.Group(); group.add(rig); rig.add(model);
    const k = (o.height || 1.6) / g.height; model.scale.setScalar(k);
    // GLTFLoader strips dots from names ("upper_arm.L" becomes "upper_armL"), so keep both spellings
    const bones = {}; model.traverse((n) => { if (n.isBone) { bones[n.name] = n; bones[n.name.replace(/([LR])$/, ".$1")] = n; } });
    const mixer = new THREE.AnimationMixer(model), clip = (nm) => g.animations.find((a) => a.name === nm);
    const walk = clip("Walk") && mixer.clipAction(clip("Walk")), idle = clip("Idle") && mixer.clipAction(clip("Idle"));
    if (walk) { walk.play(); walk.setEffectiveWeight(0); walk.time = Math.random() * 0.8; }
    if (idle) { idle.play(); idle.setEffectiveWeight(1); idle.time = Math.random() * 2; }
    const P = () => new THREE.Object3D();
    return { glb: true, name, group, rig, model, k, H: g.height * k, bones, mixer, walk, idle, walkW: 0,
      head: P(), body: P(), arms: [P(), P()], legs: [P(), P()], phase: 0, face: 0, turn: 0, squash: 0 };
  }

  // rotate a bone about the figure's own axes (x: left, y: up, z: forward), on top of the animated pose
  const _pq = new THREE.Quaternion(), _gq = new THREE.Quaternion(), _r = new THREE.Quaternion(), _e = new THREE.Euler(), _w = new THREE.Quaternion();
  function turnBone(c, bone, rx, rz, ry = 0) {
    if (!bone || (!rx && !rz && !ry)) return;
    c.group.getWorldQuaternion(_gq); bone.parent.getWorldQuaternion(_pq);
    _e.set(rx, ry, rz, "ZXY"); _r.setFromEuler(_e);
    // world rotation = G * R * G^-1, applied to the bone's world orientation
    _w.copy(_pq).multiply(bone.quaternion);
    const gi = _gq.clone().invert();
    _w.premultiply(gi).premultiply(_r).premultiply(_gq);
    bone.quaternion.copy(_pq.invert().multiply(_w));
    bone.updateMatrixWorld(true);
  }
  function animate(c, s) {
    const { speed = 0, air = 0, dt = 0.016 } = s, v = speed * 5;
    const target = air ? 0.15 : Math.min(1, v / 1.1);
    c.walkW += (target - c.walkW) * Math.min(1, dt * 9);
    if (c.walk) { c.walk.setEffectiveWeight(c.walkW); c.walk.timeScale = Math.max(0.75, Math.min(1.8, v / 2.0)); }
    if (c.idle) c.idle.setEffectiveWeight(1 - c.walkW);
    c.mixer.update(dt);
    c.group.updateMatrixWorld(true);
    // arms thrown up in a hop, unless the game already posed them
    const A = c.arms;
    if (air && !A[0].rotation.x && !A[1].rotation.x) { A[0].rotation.set(air > 0 ? -2.2 : -1.4, 0, air > 0 ? 0.5 : 0.9); A[1].rotation.set(air > 0 ? -2.2 : -1.4, 0, air > 0 ? -0.5 : -0.9); }
    const B = c.bones;
    turnBone(c, B["upper_arm.L"], A[0].rotation.x, A[0].rotation.z);
    turnBone(c, B["upper_arm.R"], A[1].rotation.x, A[1].rotation.z);
    turnBone(c, B.head, c.head.rotation.x * 0.7, c.head.rotation.z, c.head.rotation.y);
    // kneeling (grinding, praying): knees down, shins back, the body lowered
    const kneel = !!c.kneeling; c.kneelK = (c.kneelK || 0) + ((kneel ? 1 : 0) - (c.kneelK || 0)) * Math.min(1, dt * 10);
    if (c.kneelK > 0.01) { turnBone(c, B["thigh.L"], -0.25 * c.kneelK, 0); turnBone(c, B["thigh.R"], -0.25 * c.kneelK, 0); turnBone(c, B["shin.L"], 1.5 * c.kneelK, 0); turnBone(c, B["shin.R"], 1.5 * c.kneelK, 0); }
    // the game sets poses every frame; clear them so a finished pose lets go
    for (const p of [A[0], A[1], c.head, c.legs[0], c.legs[1]]) p.rotation.set(0, 0, 0);
    // squash on landing, stretch on take-off
    c.squash *= Math.pow(0.0005, dt);
    const sq = c.squash; c.rig.scale.set(1 + sq * 0.16, 1 - sq * 0.16, 1 + sq * 0.16);
    c.rig.position.y = -c.kneelK * c.H * 0.19 + (air > 0 ? 0.02 : 0);
    c.group.rotation.y += (c.turn - c.group.rotation.y) * Math.min(1, dt * 12);
  }
  return { load, ready, character, animate, FILES };
})();
