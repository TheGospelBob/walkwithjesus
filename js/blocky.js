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
  function mat(color) {
    if (!mats[color]) mats[color] = new THREE.MeshLambertMaterial({ color });
    return mats[color];
  }
  const geo = new THREE.BoxGeometry(1, 1, 1);
  // Add a box to a group, given its min and max corners in voxels.
  function box(group, x0, y0, z0, x1, y1, z1, color, shadow = true) {
    const m = new THREE.Mesh(geo, mat(color));
    m.scale.set((x1 - x0) * V, (y1 - y0) * V, (z1 - z0) * V);
    m.position.set(((x0 + x1) / 2) * V, ((y0 + y1) / 2) * V, ((z0 + z1) / 2) * V);
    m.castShadow = shadow; m.receiveShadow = true;
    group.add(m);
    return m;
  }
  const mirror = (f) => { f(1); f(-1); };

  const JESUS = {
    skin: "#f4d0ac", hair: "#6e4a34", hair2: "#5e3e2a", beard: "#6e4a34", robe: "#f4f1ea", sash: "#c8242c", sashStyle: "stepped",
    cord: "#6b4433", sandal: "#b8895a", eye: "#141414",
  };

  function character(o) {
    o = { ...JESUS, ...o };
    const group = new THREE.Group();       // turns to face the direction of travel
    const rig = new THREE.Group();         // bobs and squashes
    group.add(rig);

    // ---- legs and sandals (pivot at the hip)
    const legs = [];
    mirror((s) => {
      const leg = new THREE.Group(); leg.position.set(s * 1.6 * V, 1.8 * V, 0); rig.add(leg);
      box(leg, -1.2, -1.8, -1.6, 1.2, -1.2, 2.2, o.sandal);             // sole
      box(leg, -0.9, -1.2, -1.1, 0.9, -0.3, 1.9, o.skin);               // foot
      box(leg, -1.0, -1.0, 0.4, 1.0, -0.6, 1.0, o.sandal);              // strap
      box(leg, -0.9, -0.3, -0.9, 0.9, 0.6, 0.9, o.skin);                // ankle
      legs.push(leg);
    });

    // ---- body (robe)
    const body = new THREE.Group(); rig.add(body);
    box(body, -4.0, 2.6, -2.6, 4.0, 10.4, 2.6, o.robe);
    box(body, -4.3, 1.4, -2.8, 4.3, 3.0, 2.8, o.robe);                    // hem
    if (o.sashStyle === "stepped") {
      for (const zf of [1, -1]) {
        const z0 = zf > 0 ? 2.6 : -2.9, z1 = zf > 0 ? 2.9 : -2.6;
        const steps = [[0.6, 8.4, 4.05, 10.45], [-1.4, 6.6, 2.4, 8.6], [-3.4, 4.6, 0.4, 6.8], [-4.05, 3.2, -1.6, 4.8]];
        for (const [a, b, c, d] of steps) box(body, zf > 0 ? a : -c, b, z0, zf > 0 ? c : -a, d, z1, o.sash, false);
      }
      box(body, 2.6, 3.2, 2.6, 3.4, 6.8, 3.0, o.cord, false);
      box(body, 1.8, 6.4, 2.6, 3.4, 7.0, 3.0, o.cord, false);
    } else if (o.sashStyle === "belt") {
      box(body, -4.05, 5.6, -2.7, 4.05, 6.6, 2.7, o.sash, false);
    }
    if (o.shawl) box(body, -4.2, 8.6, -2.8, 4.2, 10.6, 2.8, o.shawl);

    // ---- arms (pivot at the shoulder)
    const arms = [];
    mirror((s) => {
      const arm = new THREE.Group(); arm.position.set(s * 4.0 * V, 9.8 * V, 0); rig.add(arm);
      const x0 = s > 0 ? 0 : -2.8, x1 = s > 0 ? 2.8 : 0;
      box(arm, x0, -3.6, -1.4, x1, 0.2, 1.4, o.robe);
      const hx0 = s > 0 ? 0.3 : -2.5, hx1 = s > 0 ? 2.5 : -0.3;
      box(arm, hx0, -5.0, -1.0, hx1, -3.6, 1.1, o.skin);
      box(arm, s > 0 ? 0.3 : -1.2, -4.2, 1.1, s > 0 ? 1.2 : -0.3, -3.6, 1.6, o.skin);   // thumb
      arm.rotation.z = s * 0.18;
      arms.push(arm);
    });

    // ---- head (pivot at the neck)
    const head = new THREE.Group(); head.position.set(0, 10.2 * V, 0); head.scale.setScalar(1.3); rig.add(head);
    box(head, -3.6, 0.6, -2.4, 3.6, 8.8, 3.4, o.skin);                      // face
    if (o.headcloth) {
      box(head, -4.7, 3.0, -3.8, 4.7, 10.2, 0.8, o.headcloth);
      box(head, -3.9, 8.6, -2.0, 3.9, 10.2, 3.2, o.headcloth);
      mirror((s) => box(head, s > 0 ? 3.6 : -5.0, -1.0, -3.0, s > 0 ? 5.0 : -3.6, 8.6, 2.0, o.headcloth));
      if (o.band) box(head, -3.95, 8.4, 3.0, 3.95, 9.0, 3.3, o.band, false);
    } else {
      box(head, -4.6, 2.6, -3.8, 4.6, 10.0, 0.6, o.hair);                   // back and top
      box(head, -3.8, 8.6, 0.4, 3.8, 10.0, 3.0, o.hair);                    // fringe
      box(head, -4.0, 10.0, -2.8, -0.4, 11.0, 2.2, o.hair);                 // parted tufts
      box(head, 0.4, 10.0, -2.8, 4.0, 11.0, 2.2, o.hair);
      box(head, -3.0, 11.0, -2.0, -1.0, 11.6, 1.2, o.hair);
      box(head, 1.0, 11.0, -2.0, 3.0, 11.6, 1.2, o.hair);
      // long hair falls behind in a rounded slab, down to the shoulders
      box(head, -4.8, -0.2, -4.2, 4.8, 8.6, -2.4, o.hair);
      box(head, -4.2, 8.6, -4.2, 4.2, 9.6, -2.4, o.hair);
      // layered locks down each side, stepping back like carved strands
      const h2 = o.hair2 || o.hair;
      mirror((s) => {
        const sx = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
        [[1.4, 2.4, 1.2, 7.8, o.hair], [-0.2, 1.4, 0.4, 8.4, h2], [-1.8, -0.2, -0.1, 8.8, o.hair], [-3.4, -1.8, 0.2, 9.0, h2]].forEach(([z0, z1, y0, y1, c], i) => {
          const [a, b] = sx(3.5, 5.0 + (i % 2) * 0.25);
          box(head, a, y0, z0, b, y1, z1, c);
        });
        const [a, b] = sx(3.3, 4.3);
        box(head, a, 7.4, 1.6, b, 9.4, 2.8, o.hair);                              // over the temple
      });
    }
    if (o.beard) {
      box(head, -3.8, -0.6, -1.0, 3.8, 3.4, 3.7, o.beard);
      mirror((s) => box(head, s > 0 ? 3.3 : -4.2, 2.4, 0.0, s > 0 ? 4.2 : -3.3, 5.0, 3.5, o.beard));
      box(head, -1.2, 0.9, 3.7, 1.2, 2.1, 3.85, o.skin, false);             // mouth
      box(head, -0.7, 1.2, 3.85, 0.7, 1.4, 3.9, "#7a5040", false);          // smile
    } else {
      box(head, -1.0, 1.6, 3.4, 1.0, 2.0, 3.55, "#a0605a", false);          // smile
    }
    mirror((s) => {
      box(head, s > 0 ? 1.1 : -2.9, 6.6, 3.4, s > 0 ? 2.9 : -1.1, 7.3, 3.65, o.brow || o.hair, false);  // brow
      box(head, s > 0 ? 1.2 : -2.6, 4.5, 3.4, s > 0 ? 2.6 : -1.2, 6.0, 3.6, o.eye, false);              // eye
      box(head, s > 0 ? 1.6 : -2.1, 5.2, 3.6, s > 0 ? 2.1 : -1.6, 5.7, 3.65, "#ffffff", false);         // highlight
    });

    return { group, rig, head, body, arms, legs, phase: 0, face: 0, turn: 0, squash: 0 };
  }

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
  return { character, animate, box, mat, CAST, JESUS, V };
})();
