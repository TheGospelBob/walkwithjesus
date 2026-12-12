// Blocky 3D characters, modeled on Bobby's 3D-printed Jesus figure:
// a big square head with stepped hair and beard, cream face, black square eyes
// with white highlights, a white robe with a stepped sash, blocky arms and sandals.
//
//   const c = Blocky.character(Blocky.JESUS);   // c.group goes in the scene
//   Blocky.animate(c, { speed, air, t, dt });     // run, jump and idle poses
//
// One voxel (V) is 0.1 world units. A character is about 2.2 units tall, feet at y = 0.
const Blocky = (() => {
  const V = 0.1;
  const mats = {};
  // Painted look (village): soft darker edges and a lit top edge on every merged box, so the figures read as
  // rounded, hand-painted toys. Faces carry their size in the "bev" attribute added by mergeParts.
  const TOY = { uToy: { value: 0 } };
  // Bobby's woven textiles (galilee_blocky_clay_pack/textures/textiles, data/tex/clay): each cloth colour wears the
  // closest-coloured texture of its kind (robes, shawls, other cloth), recoloured to that colour, so every villager keeps
  // their own colours but now in real weave, stripes and plaid. Until the pictures load, a painted weave stands in.
  const CLOTH = {
    robe: ["robe_solidchestnut", "robe_solidolivesage", "robe_solidterracotta", "robe_solidslateindigo", "robe_solidivory", "robe_linen_ivory"],
    shawl: ["shawl_terracottastripes", "shawl_oliveplaid", "shawl_ochresand", "shawl_slatestriped", "shawl_plumdiamond", "shawl_burgundysaffronplaid", "shawl_saffroncrimsonindigo", "shawl_turquoisecoralchevron"],
    cloth: ["textile_unbleachedlinen", "textile_coarsewool", "textile_stripedmantle", "robe_linen_ivory"],
  };
  const clothTex = {}, clothMats = [];
  let clothLoading = false;
  function pickCloth(cm) {
    let best = null, bd = 1e9;
    for (const n of CLOTH[cm.role] || CLOTH.cloth) { const t = clothTex[n]; if (!t) continue; const d = (t.avg.r - cm.c.r) ** 2 + (t.avg.g - cm.c.g) ** 2 + (t.avg.b - cm.c.b) ** 2; if (d < bd) { bd = d; best = t; } }
    if (best) { cm.u.uClothMap.value = best.tex; cm.u.uClothAvg.value.set(best.avg.r, best.avg.g, best.avg.b); cm.u.uClothOn.value = 1; }
  }
  function loadCloth() {
    if (clothLoading) return; clothLoading = true;
    const names = [...new Set([].concat(...Object.values(CLOTH)))];
    for (const n of names) {
      const img = new Image();
      img.onload = () => {
        const cv = document.createElement("canvas"); cv.width = cv.height = 16; const g = cv.getContext("2d"); g.drawImage(img, 0, 0, 16, 16);
        const d = g.getImageData(0, 0, 16, 16).data; let r = 0, gg = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
        const avg = new THREE.Color().setRGB(r / 256 / 255, gg / 256 / 255, b / 256 / 255, THREE.SRGBColorSpace);          // stored linear
        const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 4; tex.needsUpdate = true;
        clothTex[n] = { tex, avg }; for (const cm of clothMats) pickCloth(cm);
      };
      img.src = `data/tex/clay/${n}.jpg?v=${window.WWJ_BUILD || ""}`;
    }
  }
  // cloth = true (or "robe" / "shawl") adds the woven textile (robes, shawls, head cloths, sashes).
  function mat(color, cloth = false) {
    const key = color + (cloth ? "~c" + (cloth === true ? "" : cloth) : "");
    if (!mats[key]) {
      const m = mats[key] = new THREE.MeshLambertMaterial({ color });
      const cu = { uClothMap: { value: null }, uClothAvg: { value: new THREE.Vector3(1, 1, 1) }, uClothOn: { value: 0 } };
      if (cloth) { const cm = { role: cloth === true ? "cloth" : cloth, c: m.color.clone(), u: cu }; clothMats.push(cm); loadCloth(); pickCloth(cm); }
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uToy = TOY.uToy; Object.assign(sh.uniforms, cu);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 bev;\nvarying vec4 vBev;\nvarying float vBevNy;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvBev = bev; vBevNy = normal.y;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uToy;\nvarying vec4 vBev;\nvarying float vBevNy;\nuniform sampler2D uClothMap;\nuniform vec3 uClothAvg;\nuniform float uClothOn;").replace("#include <color_fragment>", `#include <color_fragment>
          if (uToy > 0.5 && vBev.z > 0.0 && vBev.w > 0.0) {
            float bw = min(0.035, 0.3 * min(vBev.z, vBev.w));
            float dEdge = min(min(vBev.x, vBev.z - vBev.x), min(vBev.y, vBev.w - vBev.y));
            float eIn = smoothstep(0.0, bw, dEdge);
            diffuseColor.rgb *= mix(0.80, 1.0, eIn);
            float topLit = (1.0 - abs(vBevNy)) * smoothstep(bw * 2.5, bw * 0.6, vBev.w - vBev.y) * eIn;
            diffuseColor.rgb += (vec3(1.0) - diffuseColor.rgb) * topLit * 0.18;
            ${cloth ? `
            vec2 q = vBev.xy;
            float warp = 0.5 + 0.5 * sin(q.x * 118.0), weft = 0.5 + 0.5 * sin(q.y * 118.0);
            float weave = mix(warp, weft, step(0.5, fract(q.x * 18.8 + step(0.5, fract(q.y * 18.8)) * 0.5)));
            float fold = 0.5 + 0.5 * sin(q.x * 31.0 + sin(q.y * 9.0) * 1.3);
            float slub = fract(sin(dot(floor(q * vec2(40.0, 14.0)), vec2(12.9898, 78.233))) * 43758.5453);
            if (uClothOn > 0.5) { vec3 tx = texture2D(uClothMap, q * 1.6).rgb; diffuseColor.rgb = min(diffuseColor.rgb * tx / max(uClothAvg, vec3(0.03)), vec3(1.0)) * (0.95 + 0.05 * fold); }
            else diffuseColor.rgb *= (0.95 + 0.05 * weave) * (0.93 + 0.07 * fold) * (0.975 + 0.05 * slub);` : ""}
          }`);
      };
      m.customProgramCacheKey = () => cloth ? "blockytoy3c" : "blockytoy2";
    }
    return mats[key];
  }
  const geo = new THREE.BoxGeometry(1, 1, 1);
  // Add a box to a group, given its min and max corners in voxels.
  function box(group, x0, y0, z0, x1, y1, z1, color, shadow = true, cloth = false) {
    const m = new THREE.Mesh(geo, mat(color, cloth));
    m.scale.set((x1 - x0) * V, (y1 - y0) * V, (z1 - z0) * V);
    m.position.set(((x0 + x1) / 2) * V, ((y0 + y1) / 2) * V, ((z0 + z1) / 2) * V);
    m.castShadow = shadow; m.receiveShadow = true;
    group.add(m);
    return m;
  }
  const mirror = (f) => { f(1); f(-1); };
  // Fold every part's little boxes into one mesh per colour. A character drops from about 60 draw calls
  // to about 15, and the parts (head, arms, legs) still move on their own.
  function mergeParts(root) {
    const nodes = []; root.traverse((n) => { if (!n.isMesh) nodes.push(n); });
    for (const node of nodes) {
      const sets = new Map();
      for (const m of node.children) if (m.isMesh && m.geometry === geo && !m.children.length) { const k = m.material.uuid + (m.castShadow ? "c" : ""); if (!sets.has(k)) sets.set(k, []); sets.get(k).push(m); }
      for (const list of sets.values()) {
        if (list.length < 2) continue;
        const pos = [], nrm = [], bev = [], idx = [], P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, I = geo.index, v = new THREE.Vector3(), nm = new THREE.Matrix3();
        for (const m of list) {
          m.updateMatrix(); nm.getNormalMatrix(m.matrix); const base = pos.length / 3, sc = m.scale;
          for (let i = 0; i < P.count; i++) {
            v.fromBufferAttribute(P, i).applyMatrix4(m.matrix); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nrm.push(v.x, v.y, v.z);
            // BoxGeometry faces: +x, -x, +y, -y, +z, -z (4 vertices each); u, v run along these axes of the box
            const f = (i / 4) | 0, w = f < 2 ? sc.z : sc.x, h = f < 2 ? sc.y : f < 4 ? sc.z : sc.y;
            bev.push(U.getX(i) * w, U.getY(i) * h, w, h);
          }
          for (let i = 0; i < I.count; i++) idx.push(I.getX(i) + base);
          node.remove(m);
        }
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute("bev", new THREE.Float32BufferAttribute(bev, 4)); g.setIndex(idx); g.computeBoundingSphere();
        const mm = new THREE.Mesh(g, list[0].material); mm.castShadow = list[0].castShadow; mm.receiveShadow = true; node.add(mm);
      }
    }
  }

  const JESUS = {
    skin: "#f4d0ac", hair: "#6e4a34", hair2: "#5e3e2a", beard: "#6e4a34", robe: "#f4f1ea", sash: "#c8242c", sashStyle: "stepped",
    cord: "#6b4433", sandal: "#b8895a", eye: "#141414", trim: "#e8b84a",
  };

  // Storybook tall style (picked by Bobby, 2026-12-09): a wide, short-faced
  // square head, a tall robe with gold trim on the hem and sash, layered locks.
  const S = {
    headW: 10.5, headD: 9, faceH: 4.4, foreH: 1.8, bodyW: 7.6, bodyH: 11, bodyD: 5, armW: 2.6, armL: 4.4,
    sashSteps: 5, sashW: 3.0, trim: "#e8b84a", locks: 3, lockDrop: -1.6, beardH: 2.4,
    eyeGap: 1.1, eyeW: 1.2, eyeH: 1.2, eyeLift: 0.6, backDrop: 3.5,
  };
  const HIP = 1.5, TOP = HIP + S.bodyH;
  const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = (v) => Math.max(0, Math.min(255, Math.round(v * f))); return "#" + ((c(n >> 16) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255)).toString(16).padStart(6, "0"); };
  const side = (s, a, b) => (s > 0 ? [a, b] : [-b, -a]);

  function character(o) {
    o = { ...JESUS, ...o };
    const W = S.headW / 2, BW = S.bodyW / 2, BD = S.bodyD / 2, HD = S.headD / 2;
    const group = new THREE.Group();       // turns to face the direction of travel
    const rig = new THREE.Group();         // bobs and squashes
    group.add(rig);

    // ---- legs and sandals (pivot at the hip)
    const legs = [];
    mirror((s) => {
      const leg = new THREE.Group(); leg.position.set(s * 1.9 * V, HIP * V, 0); rig.add(leg);
      box(leg, -1.5, -1.5, -1.6, 1.5, -0.8, 2.0, o.sandal);
      box(leg, -1.2, -0.8, -1.1, 1.2, 0.0, 1.6, o.skin);
      box(leg, -1.25, -0.6, 0.5, 1.25, -0.3, 1.0, o.sandal, false);
      legs.push(leg);
    });

    // ---- body: tall robe with a gold hem
    const body = new THREE.Group(); rig.add(body);
    box(body, -BW, HIP, -BD, BW, TOP, BD, o.robe, true, "robe");
    box(body, -BW - 0.05, HIP, -BD - 0.05, BW + 0.05, HIP + 0.9, BD + 0.05, o.trim || S.trim, true, true);
    if (o.sashStyle === "stepped") {
      const n = S.sashSteps, sw = S.sashW, stepH = (S.bodyH - 1.4) / n;
      for (const zf of [1, -1]) {
        const z0 = zf > 0 ? BD : -BD - 0.3, z1 = zf > 0 ? BD + 0.3 : -BD;
        for (let i = 0; i < n; i++) {
          const cx = BW - 1.2 - (i / (n - 1)) * (2 * BW - 2.4), yt = TOP - i * stepH;
          const xa = Math.max(-BW, cx - sw / 2), xb = Math.min(BW, cx + sw / 2);
          const [a, b] = zf > 0 ? [xa, xb] : [-xb, -xa];
          box(body, a, yt - stepH - 0.4, z0, b, yt, z1, o.sash, false, true);
          box(body, a, yt - 0.25, z0 + zf * 0.02, b, yt, z1 + zf * 0.02, S.trim, false);
        }
      }
      box(body, BW - 1.6, HIP + 1.6, BD, BW - 0.8, HIP + S.bodyH * 0.55, BD + 0.4, o.cord, false);
    } else if (o.sashStyle === "belt") {
      const y = HIP + S.bodyH * 0.42;
      box(body, -BW - 0.05, y, -BD - 0.05, BW + 0.05, y + 1, BD + 0.05, o.sash, false, true);
    }
    if (o.shawl) box(body, -BW - 0.1, TOP - 2.4, -BD - 0.1, BW + 0.1, TOP, BD + 0.1, o.shawl, true, "shawl");

    // ---- arms (pivot at the shoulder)
    const arms = [];
    mirror((s) => {
      const arm = new THREE.Group(); arm.position.set(s * BW * V, (TOP - 0.4) * V, 0); rig.add(arm);
      const [a, b] = side(s, 0, S.armW);
      box(arm, a, -S.armL, -1.4, b, 0.2, 1.4, o.robe, true, "robe");
      const [c, d] = side(s, 0.2, S.armW - 0.2);
      box(arm, c, -S.armL - 1.4, -1.0, d, -S.armL, 1.1, o.skin);
      arm.rotation.z = s * 0.12;
      arms.push(arm);
    });

    // ---- head (pivot at the neck)
    const head = new THREE.Group(); head.position.set(0, TOP * V, 0); rig.add(head);
    const fy = 0.6, top = fy + S.faceH + S.foreH;
    box(head, -W + 1, fy, -HD + 1, W - 1, top, HD, o.skin);
    const veil = o.headcloth && !o.beard && !o.band ? (typeof o.veil === "string" ? o.veil : o.headcloth) : null;
    if (veil) {
      // a woman's veil: draped over the crown, framing the face, hanging past the chin and down the back,
      // with a little hair showing at the forehead so it reads as cloth over hair, not a bare head
      const hem = shade(veil, 0.8), hair = o.hair || "#3a2618";
      box(head, -W - 0.2, top - 0.3, -HD - 0.3, W + 0.2, top + 1.7, HD + 0.4, veil, true, true);            // crown
      box(head, -W + 0.1, top - 0.7, HD + 0.1, W - 0.1, top + 0.1, HD + 0.6, hem, false, true);              // folded front edge
      box(head, -W + 1.3, top - 1.5, HD - 0.2, W - 1.3, top - 0.6, HD + 0.15, hair, false);                // hair at the forehead
      mirror((s) => {
        const [a, b] = side(s, W - 1.1, W + 0.3); box(head, a, fy - 2.2, -HD - 0.3, b, top, HD + 0.2, veil, true, true);   // sides past the chin
        const [c, d] = side(s, W - 1.6, W - 1.0); box(head, c, top - 3.2, HD - 0.4, d, top - 0.6, HD + 0.1, hair, false);  // locks by the cheeks
        const [g0, g1] = side(s, W - 1.4, W + 1.1); box(head, g0, fy - 3.4, -HD - 0.2, g1, fy - 1.4, HD - 1.2, veil, true, true);   // falls over the shoulder
        const [e, f] = side(s, W - 0.9, W + 0.35); box(head, e, fy - 2.4, HD - 0.3, f, fy - 1.6, HD + 0.25, hem, false, true); // hem at the front
      });
      box(head, -W - 0.1, fy - 5.0, -HD - 0.5, W + 0.1, top + 1.2, -HD + 1.5, veil, true, true);            // drape down the back
      box(head, -W, fy - 5.6, -HD - 0.45, W, fy - 4.8, -HD + 1.4, hem, false, true);                         // its hem
    } else if (o.headcloth) {
      box(head, -W, fy + 1.5, -HD, W, top + 1.6, HD - 2.2, o.headcloth, true, true);
      box(head, -W + 0.4, top - 0.4, -HD, W - 0.4, top + 1.6, HD + 0.2, o.headcloth, true, true);
      mirror((s) => { const [a, b] = side(s, W - 1.2, W); box(head, a, -1, -HD, b, top, HD - 0.6, o.headcloth, true, true); });
      if (o.band) box(head, -W + 0.35, top - 0.5, HD, W - 0.35, top, HD + 0.3, o.band, false);
    } else {
      const h2 = o.hair2 || o.hair;
      box(head, -W, fy + 0.5, -HD, W, top + 1.2, -HD + 3, o.hair);                    // back
      box(head, -W + 0.6, top - 0.2, -HD + 1, W - 0.6, top + 1.2, HD + 0.2, o.hair);  // top and fringe
      box(head, -W + 1, top + 1.2, -HD + 2, -0.4, top + 2.2, HD - 1, o.hair);         // parted
      box(head, 0.4, top + 1.2, -HD + 2, W - 1, top + 2.2, HD - 1, o.hair);
      if (o.hairStyle !== "short") mirror((s) => {
        for (let i = 0; i < S.locks; i++) {
          const z1 = HD - i * (S.headD / S.locks) - 0.4, z0 = z1 - S.headD / S.locks + 0.3;
          const [a, b] = side(s, W - 1.1, W + (i % 2) * 0.3);
          box(head, a, fy + S.lockDrop - i * 0.4, z0, b, top + 0.6, z1, i % 2 ? h2 : o.hair);
        }
      });
      if (o.hairStyle !== "short") box(head, -W + 0.4, fy - S.backDrop, -HD - 0.2, W - 0.4, fy + 1, -HD + 1.6, o.hair);   // long at the back
      else mirror((s) => { const [a, b] = side(s, W - 1.1, W); box(head, a, fy + S.faceH * 0.55, -HD, b, top + 0.6, HD - 2.2, o.hair); });
    }
    const bh = o.beardLen === "short" ? 1.3 : S.beardH;
    if (o.beard) {
      box(head, -W + 0.8, fy - 0.8, -HD + 2, W - 0.8, fy + bh, HD + 0.3, o.beard);
      mirror((s) => { const [a, b] = side(s, W - 1.6, W - 0.6); box(head, a, fy + bh - 0.2, HD - 3, b, fy + bh + 1.6, HD + 0.25, o.beard); });
      box(head, -1.2, fy + bh * 0.35, HD + 0.3, 1.2, fy + bh * 0.35 + 1.1, HD + 0.45, o.skin, false);
      box(head, -0.7, fy + bh * 0.35 + 0.3, HD + 0.45, 0.7, fy + bh * 0.35 + 0.5, HD + 0.5, "#7a4a3a", false);
    } else {
      box(head, -1, fy + 1.4, HD, 1, fy + 1.75, HD + 0.15, "#a05a50", false);
    }
    const ey = fy + (o.beard ? bh : 1.2) + S.eyeLift;
    mirror((s) => {
      const [a, b] = side(s, S.eyeGap, S.eyeGap + S.eyeW);
      box(head, a, ey, HD, b, ey + S.eyeH, HD + 0.2, o.eye, false);
      const [c, d] = side(s, S.eyeGap + S.eyeW * 0.25, S.eyeGap + S.eyeW * 0.6);
      box(head, c, ey + S.eyeH * 0.5, HD + 0.2, d, ey + S.eyeH * 0.85, HD + 0.25, "#ffffff", false);
      const [e, f] = side(s, S.eyeGap - 0.2, S.eyeGap + S.eyeW + 0.3);
      box(head, e, ey + S.eyeH + 0.5, HD, f, ey + S.eyeH + 1.1, HD + 0.25, o.brow || o.hair, false);
    });

    group.userData.blocky = true;
    mergeParts(group);
    return { group, rig, head, body, arms, legs, phase: 0, face: 0, turn: 0, squash: 0 };
  }
  // Height of the top of a character's head, in world units (for speech bubbles).
  const HEAD_TOP = (TOP + 0.6 + S.faceH + S.foreH + 2.2) * V;

  // Poses. speed: 0..1 of full run. air: 0 on the ground, >0 rising, <0 falling.
  function animate(c, s) {
    const { speed = 0, air = 0, dt = 0.016, t = 0 } = s;
    c.phase += dt * (6 + speed * 10) * (speed > 0.05 ? 1 : 0);
    const swing = Math.sin(c.phase) * Math.min(1, speed * 1.4);
    let legA = swing * 0.9, armA = -swing * 0.8, bob = Math.abs(Math.sin(c.phase)) * 0.08 * Math.min(1, speed * 1.4);
    let armZ = 0.18, headTilt = 0;
    if (air > 0) { legA = 0.5; armA = -2.2; armZ = 0.5; bob = 0; headTilt = -0.12; }
    else if (air < 0) { legA = -0.3; armA = -1.4; armZ = 0.9; bob = 0; headTilt = 0.06; }
    else if (speed < 0.05) { bob = Math.sin(t * 2.2) * 0.012; armA = Math.sin(t * 2.2) * 0.04; }
    const k = Math.min(1, dt * 18);
    c.legs[0].rotation.x += (legA - c.legs[0].rotation.x) * k;
    c.legs[1].rotation.x += ((air ? -legA * 0.4 : -legA) - c.legs[1].rotation.x) * k;
    c.arms[0].rotation.x += (armA - c.arms[0].rotation.x) * k;
    c.arms[1].rotation.x += ((air ? armA : -armA) - c.arms[1].rotation.x) * k;
    c.arms[0].rotation.z += (armZ - c.arms[0].rotation.z) * k;
    c.arms[1].rotation.z += (-armZ - c.arms[1].rotation.z) * k;
    c.head.rotation.x += (headTilt - c.head.rotation.x) * k;
    // squash on landing, stretch on take-off
    c.squash *= Math.pow(0.0005, dt);
    const sq = c.squash;
    c.rig.scale.set(1 + sq * 0.18, 1 - sq * 0.18, 1 + sq * 0.18);
    c.rig.position.y = bob + (air > 0 ? 0.02 : 0);
    // turn toward travel, partly toward the camera
    c.group.rotation.y += (c.turn - c.group.rotation.y) * Math.min(1, dt * 12);
  }

  // A preset for each named character.
  const CAST = {
    jesus: JESUS,
    simon: { hair: "#2a2018", beard: "#2a2018", robe: "#8a5a3a", sash: "#5a3a22", sashStyle: "belt", skin: "#e8cdb0" },
    andrew: { hair: "#4a2e1a", beard: "#4a2e1a", robe: "#5e7a4e", sash: "#3e5232", sashStyle: "belt", skin: "#ecd4b8" },
    james: { hair: "#3a2618", beard: "#3a2618", robe: "#4f6f9e", sash: "#2f4a72", sashStyle: "belt" },
    john: { hair: "#5a3a22", beard: null, robe: "#a85a4a", sash: "#7a3a30", sashStyle: "belt", skin: "#f0dcc4" },
    zebedee: { hair: "#c8c0b0", beard: "#d8d0c0", robe: "#6a5a7e", sash: "#4a3e5a", sashStyle: "belt", brow: "#a8a090" },
    villager1: { hair: "#3a2618", beard: "#3a2618", robe: "#b46a5a", sash: "#7a4030", sashStyle: "belt", headcloth: "#d8c8a8", band: "#7a5a3a" },
    villager2: { hair: "#4a2e1a", beard: null, robe: "#7a5a8a", sashStyle: "none", headcloth: "#e8dcc8", shawl: "#9a7aaa", skin: "#ecd0b4" },
    villager3: { hair: "#c8c0b0", beard: "#d8d0c0", robe: "#c9b48a", sash: "#8a7450", sashStyle: "belt", brow: "#a8a090" },
    villager4: { hair: "#2a2018", beard: null, robe: "#4f7a8e", sash: "#2e5262", sashStyle: "belt", skin: "#d8b494" },
  };
  return { character, animate, box, mat, CAST, JESUS, V, HEAD_TOP, setToy: (on) => { TOY.uToy.value = on ? 1 : 0; } };
})();
