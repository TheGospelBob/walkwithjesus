// The prologue: the story before the ministry, played as the people who were there
// (Luke 1-2, Matthew 1-2). Bobby picked this on 2026-12-09: Mary for the first chapters,
// a short turn as Joseph, a young shepherd in the fields. The player's own follower
// is made in the character creator when the ministry begins.
//
//   Prologue.chapters      story levels in order (made with Story.make)
//   Prologue.progress()    { done: [index...], pages: {index: [...]} }
//   Prologue.nextIndex()   the first chapter not finished yet, or -1 when all are done
const Prologue = (() => {
  const B = Blocky, V = B.V;
  const LOOK = {
    mary: { skin: "#f0d0b0", hair: "#3a2618", beard: null, robe: "#3f6fae", trim: "#d8c890", headcloth: "#a9c0e0", shawl: "#2f5a96", sashStyle: "belt", sash: "#e8d9b0", brow: "#3a2618" },
    joseph: { skin: "#e4c09a", hair: "#4a3220", beard: "#4a3220", robe: "#8a6a44", trim: "#6a5034", sash: "#5a4026", sashStyle: "belt", headcloth: "#c9b48a", band: "#6a4a2a" },
    gabriel: { skin: "#f6dcc0", hair: "#d8a850", hair2: "#c89640", beard: null, robe: "#fbf8f0", trim: "#e8b84a", sash: "#e8b84a", sashStyle: "stepped", cord: "#c89640", brow: "#c89640" },
    neighbour: { ...B.CAST.villager2, robe: "#9a6a4a", shawl: "#7a4a30" },
    potter: { ...B.CAST.villager3, robe: "#8a7a5a" },
    boy: { ...B.CAST.villager4, beard: null, robe: "#c89a5a", sash: "#7a5a30" },
  };

  // ---------- shared bits
  function style() {
      if (!document.getElementById("pr-style")) {
        const st = document.createElement("style"); st.id = "pr-style";
        st.textContent = `.pr-jar{position:absolute;z-index:6;display:flex;flex-direction:column;align-items:center;gap:3px;pointer-events:none;transform:translate(-50%,-100%);filter:drop-shadow(0 2px 3px rgba(0,0,0,.55))}
        .pr-jar[hidden]{display:none}.pr-jar svg{width:30px;height:34px}.pr-jar .tilt{width:46px;height:6px;border-radius:3px;background:rgba(20,14,16,.7);position:relative;overflow:hidden}
        .pr-jar .tilt::before{content:"";position:absolute;inset:0 30%;background:rgba(240,199,94,.35)}.pr-jar .tilt i{position:absolute;top:0;width:6px;height:6px;border-radius:3px;background:#f3e6c8;left:20px}
        .pr-jar.warn .tilt i{background:#ff8a5a}.pr-jar.spill svg{animation:prShake .18s infinite}
        @keyframes prShake{0%,100%{transform:rotate(0)}50%{transform:rotate(8deg)}}
        .pr-result{position:absolute;left:50%;top:150px;transform:translateX(-50%);z-index:7;text-align:center;color:#f3e6c8;text-shadow:0 2px 6px rgba(0,0,0,.7);pointer-events:none;animation:prRise .6s ease-out}
        .pr-result b{display:block;font:700 30px/1.1 Cinzel,serif;color:#f0c75e;text-shadow:0 3px 0 #5a3d12}.pr-result span{font-size:17px}
        .pr-result .stars{font-size:28px;letter-spacing:6px;color:#f0c75e}
        .pr-baa{position:absolute;z-index:6;transform:translate(-50%,-100%);font:700 14px/1 Nunito,system-ui,sans-serif;color:#2a2018;background:#f6f0e2;border-radius:10px;padding:4px 8px;pointer-events:none;box-shadow:0 2px 6px rgba(0,0,0,.45)}
        .pr-baa[hidden]{display:none}.pr-baa.pop{animation:prBaa .35s ease-out}@keyframes prBaa{from{transform:translate(-50%,-60%) scale(.6)}to{transform:translate(-50%,-100%) scale(1)}}
        @keyframes prRise{from{opacity:0;transform:translate(-50%,16px)}to{opacity:1;transform:translate(-50%,0)}}`;
        document.head.appendChild(st);
      }
  }
  function save(key, gotPages) {
    try {
      const s = JSON.parse(localStorage.getItem("wwj.save") || "{}");
      const p = s.prologue || (s.prologue = { done: [], pages: {} });
      p.done = [...new Set([...(p.done || []), key])].sort((a, b) => a - b);
      p.pages = p.pages || {};
      p.pages[key] = [...new Set([...(p.pages[key] || []), ...gotPages])].sort((a, b) => a - b);
      localStorage.setItem("wwj.save", JSON.stringify(s));
    } catch (e) { /* storage may be blocked */ }
  }
  function progress() {
    try { return JSON.parse(localStorage.getItem("wwj.save") || "{}").prologue || { done: [], pages: {} }; } catch (e) { return { done: [], pages: {} }; }
  }
  // Angel wings: stacked feather columns with a gold edge, fixed to the character's back.
  function wings(c) {
    const out = [];
    for (const s of [1, -1]) {
      const w = new THREE.Group(); w.position.set(s * 3.2 * V, 6 * V, -2.2 * V); w.rotation.y = s * -0.35;
      const cols = [[0, 1.8, 3, 15.5], [1.8, 3.6, 2.4, 16.5], [3.6, 5.4, 3.4, 17], [5.4, 7.2, 5, 16.6], [7.2, 8.8, 7.5, 15.6], [8.8, 10.2, 10.5, 14.4]];
      cols.forEach(([a, b, y0, y1], i) => B.box(w, s > 0 ? a : -b, y0, -0.5 - i * 0.05, s > 0 ? b : -a, y1, 0.5, i % 2 ? "#f6f0e2" : "#ffffff"));
      B.box(w, s > 0 ? 0 : -10.4, 15.2, -0.7, s > 0 ? 10.4 : 0, 16, 0.7, "#e8b84a");
      c.rig.add(w); out.push(w);
    }
    return out;
  }
  let glowTex = null;
  function glowSprite(size, color = "255,236,180") {
    if (!glowTex) {
      const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,.45)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128); glowTex = new THREE.CanvasTexture(c);
    }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(`rgb(${color})`), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    s.scale.set(size, size, 1); return s;
  }
  // Kneel by shortening the robe and lowering the head and arms; stand undoes it.
  function kneel(c, on) {
    if (!!c.kneeling === on) return;
    const d = 0.5;
    c.body.scale.y = on ? 0.6 : 1;
    c.head.position.y += on ? -d : d; c.arms.forEach((a) => (a.position.y += on ? -d : d));
    c.legs.forEach((l) => (l.visible = !on));
    c.kneeling = on;
  }
  function jarMesh() {
    const g = new THREE.Group();
    B.box(g, -2, 0, -2, 2, 3.6, 2, "#b8704a"); B.box(g, -1.2, 3.6, -1.2, 1.2, 4.6, 1.2, "#a8603a");
    B.box(g, -2.1, 1.6, -2.1, 2.1, 2.1, 2.1, "#8a4a2a"); B.box(g, -1.4, 4.4, -1.4, 1.4, 4.8, 1.4, "#c88058");
    const water = B.box(g, -1, 4.62, -1, 1, 4.7, 1, "#8ec4e6", false);
    g.userData.water = water;
    return g;
  }

  // An angel with wings, a soft glow, a halo light and a shaft of light from above.
  // a.update(dt, t) eases it toward a.target (height) and a.glory (0..1).
  function angel(c, scene, color = "255,236,180") {
    const a = { c, y: 9, target: 9, glory: 0, x: c.group.position.x };
    a.wings = wings(c);
    a.glow = glowSprite(7, color); a.glow.position.set(0, 1.3, -0.3); c.group.add(a.glow);
    a.halo = glowSprite(2.6, "255,250,225"); a.halo.position.set(0, 2.3, 0.2); c.group.add(a.halo);
    const cv = document.createElement("canvas"); cv.width = 64; cv.height = 256; const g = cv.getContext("2d");
    const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, "rgba(255,240,200,0)"); gr.addColorStop(0.5, `rgba(${color},1)`); gr.addColorStop(1, "rgba(255,240,200,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
    const fade = g.createLinearGradient(0, 0, 0, 256); fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(0.3, "rgba(0,0,0,1)"); fade.addColorStop(1, "rgba(0,0,0,.4)");
    g.globalCompositeOperation = "destination-in"; g.fillStyle = fade; g.fillRect(0, 0, 64, 256);
    a.shaft = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 16), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(a.shaft);
    a.reset = () => { a.y = a.target = 9; a.glory = 0; a.glow.material.opacity = 0; c.group.visible = false; };
    a.update = (dt, t) => {
      a.y += (a.target - a.y) * Math.min(1, dt * 1.4);
      const p = c.group.position; p.y = a.y + Math.sin(t * 1.6) * 0.08;
      c.group.visible = a.y < 8.7;
      a.glow.material.opacity += ((c.group.visible ? 0.75 : 0) * a.glory - a.glow.material.opacity) * Math.min(1, dt * 2);
      a.halo.material.opacity = a.glow.material.opacity * 0.8;
      a.shaft.position.set(p.x, 7.4, p.z - 1.4); a.shaft.material.opacity = a.glow.material.opacity * 0.55; a.shaft.rotation.z = -0.12 + Math.sin(t * 0.7) * 0.02;
      a.wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.05 + Math.sin(t * 2.2) * 0.08)));
    };
    a.reset();
    return a;
  }
  // Retint the level's lights (for dusk, night and morning within one chapter).
  function relight(scene, L) {
    const hemi = scene.children.find((o) => o.isHemisphereLight);
    if (hemi) { hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi; }
    for (const d of scene.children.filter((o) => o.isDirectionalLight)) {
      if (d.castShadow) { d.color.set(L.sun); d.intensity = L.sunI; } else d.color.set(L.fill);
    }
  }
  // Swap the painted backdrop mid-chapter, hidden behind a fade.
  function fade(color, on, ms = 900) {
    let el = document.getElementById("pr-fade");
    if (!el) {
      el = document.createElement("div"); el.id = "pr-fade";
      el.style.cssText = "position:absolute;inset:0;z-index:8;pointer-events:none;opacity:0;transition:opacity .9s ease";
      document.getElementById("story-screen").appendChild(el);
    }
    el.style.transition = `opacity ${ms}ms ease`; el.style.background = color; el.style.opacity = on ? "1" : "0";
  }
  function backdrop(id) { const bg = document.getElementById("st-bg"); Backdrop.setScene(id, bg.width, bg.height); }

  // Custom "press X" prompts for things that aren't people (stones, doors, straw).
  // list: [{ x, y, z, label, ok(): bool, act() }]. Call update each frame.
  function prompter() {
    let el = null, cur = null;
    function ensure() {
      if (el) return;
      el = document.createElement("div"); el.className = "panel p3-prompt story pr-prompt"; el.hidden = true;
      el.innerHTML = `<span class="t"></span><span class="key"></span>`;
      document.getElementById("story-screen").appendChild(el);
    }
    return {
      update(s, list) {
        ensure();
        const p = s.player();
        let best = null, bd = Infinity;
        if (!s.busy() && !s.isLocked()) for (const it of list) {
          if (it.ok && !it.ok()) continue;
          const d = Math.abs(it.x - p.x);
          if (d < (it.r || 1.5) && d < bd && Math.abs((it.y || 0) - p.y) < 2.2) { bd = d; best = it; }
        }
        if (best !== cur) { cur = best; el.hidden = !best; if (best) { el.querySelector(".t").textContent = best.label; el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); Sound.sfx("move"); } }
        if (!best) return;
        el.querySelector(".key").textContent = Input.glyph("act") || "E";
        const sp = s.toScreen({ x: best.x, y: (best.y || 0) + (best.h || 1.6), z: best.z || 0 });
        el.style.left = Math.max(10, Math.min(950 - el.offsetWidth, sp.x - el.offsetWidth / 2)) + "px"; el.style.top = (sp.y - el.offsetHeight - 6) + "px";
        el.style.setProperty("--tail", Math.max(18, Math.min(el.offsetWidth - 18, sp.x - parseFloat(el.style.left))) + "px");
        if (Input.pressed("act")) { el.hidden = true; cur = null; Sound.sfx("select"); best.act(); }
      },
      hide() { if (el) el.hidden = true; cur = null; },
    };
  }
  function donkeyMesh(pack = true) {
    const g = new THREE.Group(), C = "#8a7c70", D = "#5a5048", bx = (...a) => B.box(g, ...a);
    bx(-5, 5, -2.4, 5, 10, 2.4, C); bx(-4.6, 5.2, -2.5, 4.6, 6, 2.5, "#c8bcb0");
    g.legs = [];
    for (const [x, z] of [[-4, -1.6], [3, -1.6], [-4, 1.6], [3, 1.6]]) { const L = new THREE.Group(); L.position.set(x * V, 5.4 * V, z * V); B.box(L, -0.8, -5.4, -0.8, 0.8, 0, 0.8, D); g.add(L); g.legs.push(L); }
    const head = new THREE.Group(); head.position.set(4.5 * V, 10 * V, 0); g.add(head); g.head = head;
    const hb = (...a) => B.box(head, ...a);
    hb(-0.5, -2, -1.6, 2.5, 3, 1.6, C); hb(1.5, 0.5, -1.8, 6, 4, 1.8, C); hb(5.1, 0.6, -1.5, 6.7, 2.6, 1.5, "#c8bcb0");
    hb(1.9, 3.6, -1.6, 2.9, 7, -0.6, D); hb(1.9, 3.6, 0.6, 2.9, 7, 1.6, D); hb(3.7, 2.6, 1.8, 4.5, 3.4, 1.9, "#141414"); hb(3.7, 2.6, -1.9, 4.5, 3.4, -1.8, "#141414");
    hb(-0.9, 0, -0.6, -0.1, 4, 0.6, D);
    bx(-5.6, 6, -0.4, -4.8, 9, 0.4, D);
    if (pack) { bx(-3, 9.8, -2.8, 2.6, 11, 2.8, "#a83a30"); bx(-2.6, 10.6, -2.9, 2.2, 11.2, 2.9, "#e8b84a"); bx(-4.8, 7, 2.4, -2.4, 9.6, 3.6, "#8a6a3a"); }
    g.scale.setScalar(1.4);
    return g;
  }
  // Rain: slanted streaks around the camera, with splashes on the ground.
  function rainFx(scene, n = 420) {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 0.55, 0.025), new THREE.MeshBasicMaterial({ color: "#c8d8f0", transparent: true, opacity: 0.55, depthWrite: false }), n);
    mesh.frustumCulled = false; scene.add(mesh); mesh.visible = false;
    const P = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.18)), sc = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3();
    for (let i = 0; i < n; i++) P.push({ x: Math.random() * 24 - 12, y: Math.random() * 10, z: Math.random() * 5 - 3, v: 16 + Math.random() * 6 });
    let k = 0;
    return {
      mesh,
      set(on) { k = on; mesh.visible = on > 0.02; mesh.material.opacity = 0.55 * Math.min(1, on); },
      update(dt, cx, s) {
        if (!mesh.visible) return;
        for (let i = 0; i < n; i++) {
          const r = P[i]; r.y -= r.v * dt; r.x -= r.v * 0.18 * dt;
          if (r.y < 0) { if (Math.random() < 0.06 * k) s.puff(cx + r.x, 0.02, 1, "#b8c8e0"); r.y = 9 + Math.random() * 2; r.x = Math.random() * 24 - 10; }
          pos.set(cx + r.x, r.y, r.z); m4.compose(pos, q, sc); mesh.setMatrixAt(i, m4);
        }
        mesh.count = Math.floor(n * Math.min(1, k)); mesh.instanceMatrix.needsUpdate = true;
      },
    };
  }
  function tintLayer() {
    let el = document.getElementById("pr-tint");
    if (!el) {
      el = document.createElement("div"); el.id = "pr-tint";
      el.style.cssText = "position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity 2s ease;background:linear-gradient(rgba(40,52,78,.55),rgba(30,38,58,.35))";
      const fg = document.getElementById("st-fg"); fg.parentNode.insertBefore(el, fg.nextSibling);
    }
    requestAnimationFrame(() => (el.style.transition = "opacity 2s ease"));
    return el;
  }

  // limestone village pieces for Nazareth
  function village(a) {
    return {
      house(x0, x1, top, o = {}) {
        const z0 = o.z0 ?? -1.4, z1 = o.z1 ?? 1.0;
        a.block(x0, 0, z0, x1, top, z1, "lime");
        a.block(x0 - 0.15, top, z0 - 0.12, x1 + 0.15, top + 0.2, z1 + 0.12, "", { color: "#9a8468" });
        a.block((x0 + x1) / 2 - 0.42, 0, z1, (x0 + x1) / 2 + 0.42, Math.min(1.7, top - 0.3), z1 + 0.03, "", { color: "#3a2a20", cast: false });
        if (o.vine) for (let k = 0; k < 6; k++) a.block(x0 + 0.1 + k * 0.25, top - 0.3 - (k % 3) * 0.35, z1, x0 + 0.4 + k * 0.25, top - (k % 3) * 0.35, z1 + 0.06, "", { color: k % 2 ? "#5a7a3a" : "#6e9040", cast: false });
        if (!o.decor) a.solid(x0, x1, top + 0.2);
      },
      wall(x0, x1, top = 0.9) { a.block(x0, 0, -0.6, x1, top, 0.6, "lime"); a.block(x0 - 0.05, top, -0.62, x1 + 0.05, top + 0.12, 0.62, "", { color: "#b8a080" }); a.solid(x0, x1, top + 0.12); },
      well(x) {
        for (let i = 0; i < 6; i++) { const ang = i / 6 * Math.PI * 2; a.block(x + Math.cos(ang) * 0.75 - 0.32, 0, Math.sin(ang) * 0.75 - 1.6, x + Math.cos(ang) * 0.75 + 0.32, 0.85, Math.sin(ang) * 0.75 - 1.0, "rock"); }
        a.block(x - 0.95, 0, -1.4, x - 0.85, 2.2, -1.2, "", { color: "#5e432a" }); a.block(x + 0.85, 0, -1.4, x + 0.95, 2.2, -1.2, "", { color: "#5e432a" });
        a.block(x - 0.95, 2.1, -1.4, x + 0.95, 2.25, -1.2, "", { color: "#5e432a" });
        a.block(x - 0.12, 1.3, -1.36, x + 0.12, 2.1, -1.24, "", { color: "#c8b088" });
      },
      cistern(x) { a.block(x - 0.8, 0, -1.6, x + 0.8, 0.7, -0.6, "rock"); a.block(x - 0.62, 0.62, -1.45, x + 0.62, 0.72, -0.75, "", { color: "#7eb4d8", cast: false }); },
      olive(x, z = -1.8, s = 1) {
        a.block(x - 0.15 * s, 0, z - 0.15, x + 0.15 * s, 1.5 * s, z + 0.15, "", { color: "#5a4a3e" });
        for (const [dx, dy, w] of [[0, 1.9, 1.1], [-0.6, 1.6, 0.8], [0.6, 1.7, 0.8], [0.1, 2.4, 0.7]]) a.block(x + (dx - w / 2) * s, (dy - 0.35) * s, z - 0.55, x + (dx + w / 2) * s, (dy + 0.35) * s, z + 0.55, "", { color: dy > 2 ? "#a8a878" : "#7a845a" });
      },
      awning(x0, x1, top = 2.6) { a.awning(x0, x1, top, "cloth2"); },
      crates(x) { a.crate(x, 0, 1.1); a.crate(x + 1.15, 0, 1.1); a.crate(x + 0.55, 1.1, 1.1); },
    };
  }

  // =====================================================================
  // Chapter 1 · Nazareth: Mary carries water home, and the angel Gabriel comes to her.
  // Mini-game: the water in her jar is simulated as a sloshing surface (a row of
  // spring-linked water columns). Running and stopping rock it; hard landings throw it
  // up the neck and out in real droplets that splash and darken the ground. Walk the
  // steps instead of leaping off ledges, mind the goats and the springy plank over the
  // channel. If the jar runs dry, walk back to the well (or the cistern) to refill.
  // (The errand, the villagers and their lines are invented around Luke 1:26-38.)
  // =====================================================================
  // The water inside a jar, as N columns of water joined by springs (a 1D wave equation).
  // ax/ay are the jar's accelerations; land(u) is a sudden stop of a fall at speed u.
  function makeSlosh(o = {}) {
    const N = o.n || 24, h = new Float32Array(N), v = new Float32Array(N), dx = 1 / N;
    const NECK0 = 0.36, NECK1 = 0.64, SHOULDER = 1.0, MOUTH = 1.2, FULL = 0.8;
    const xs = Array.from({ length: N }, (_, i) => (i + 0.5) / N), neck = xs.map((x) => x > NECK0 && x < NECK1);
    const K = { c: 4.2, damp: 2.8, kx: 0.1, land: 0.2, land0: 10, amp: 0.01, ...o.k };
    const S = { N, h, v, xs, neck, level: FULL, FULL, MOUTH, SHOULDER, NECK0, NECK1, K, onSpill: null };
    const zm = (f) => { let m = 0; for (let i = 0; i < N; i++) m += f[i]; m /= N; for (let i = 0; i < N; i++) f[i] -= m; };
    S.reset = (lv = FULL) => { h.fill(0); v.fill(0); S.level = lv; };
    S.pct = () => Math.max(0, Math.min(100, Math.round(S.level / FULL * 100)));
    S.kick = (shape) => { const t = new Float32Array(N); for (let i = 0; i < N; i++) t[i] = shape(xs[i], i); zm(t); for (let i = 0; i < N; i++) v[i] += t[i]; };
    // a hard landing: the water keeps falling, then rebounds up the middle and out of the neck
    S.land = (u) => {
      const e = Math.max(0, u - K.land0) * K.land; if (e <= 0) return; const r = Math.random() - 0.5;
      S.kick((x) => e * (Math.cos((x - 0.5) * Math.PI * 2) + r * 0.6 * Math.sin((x - 0.5) * Math.PI)));
      for (let i = 0; i < N; i++) v[i] += h[i] * Math.min(3, u * K.amp * 6);
    };
    S.slope = () => (h[N - 2] + h[N - 1] - h[0] - h[1]) / 2;
    S.step = (dt, ax, ay) => {
      if (S.level <= 0) return 0;
      let spilled = 0; const n = Math.max(1, Math.ceil(dt / 0.004)), d = dt / n;
      const ge = Math.max(0.15, (58.8 + ay) / 58.8), c2 = K.c * K.c * ge * Math.min(1, 0.4 + S.level);
      for (let s = 0; s < n; s++) {
        for (let i = 0; i < N; i++) {
          const l = h[i > 0 ? i - 1 : 0], r = h[i < N - 1 ? i + 1 : N - 1];
          v[i] += (c2 * (l + r - 2 * h[i]) / (dx * dx) * 0.0016 - K.damp * v[i] - ax * K.kx * (xs[i] - 0.5)) * d;
        }
        for (let i = 0; i < N; i++) h[i] += v[i] * d;
        // the shoulders of the jar turn water toward the neck; whatever rises past the mouth is gone
        for (let i = 0; i < N; i++) {
          const y = S.level + h[i];
          if (!neck[i] && y > SHOULDER) { const e = y - SHOULDER, j = xs[i] < 0.5 ? Math.ceil(NECK0 * N) : Math.floor(NECK1 * N) - 1; h[i] -= e; h[j] += e; v[j] += Math.max(0, v[i]) * 0.5; v[i] = Math.min(0, v[i]) * -0.3; }
          else if (neck[i] && y > MOUTH) { const e = y - MOUTH; h[i] -= e; S.level -= e * dx; spilled += e * dx; if (S.onSpill) S.onSpill(e * dx, xs[i], v[i]); v[i] *= 0.5; }
        }
      }
      zm(h);
      if (S.level < 0) S.level = 0;
      return spilled;
    };
    return S;
  }

  function chapter1() {
    const HOME = 104, WELL = 4, CISTERN = 58;
    const CH0 = 67, CH1 = 71, TER = 1.2, LEDGE = 1.5;                // the irrigation channel and its terraces; the high street
    const goats = [];
    const slosh = makeSlosh();
    let jar = null, hud = null, hcv = null, hctx = null, carrying = false, filled = false, empty = false, refilling = 0, pouring = 0;
    let jvx = 0, pjvx = 0, pjy = null, pvy = 0, wasGround = true, lastVy = 0, spillCd = 0, splashCd = 0, hudDrops = [], stepT = 0;
    let drops = null, dropData = [], spots = [], plank = null, plankSol = null, pd = 0, pdv = 0;
    let gabriel = null, gGlow = null, gHalo = null, scene = null, hemi = null, glory = 0, gabY = 8, gabTarget = 8, maryKneel = false, deliverPct = 0, best = 0;

    function jarStyle() {
      if (document.getElementById("pr-style-jar")) return;
      const st = document.createElement("style"); st.id = "pr-style-jar";
      st.textContent = `.pr-jar2{position:absolute;z-index:6;pointer-events:none;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:1px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}
        .pr-jar2[hidden]{display:none}.pr-jar2 canvas{width:74px;height:89px}
        .pr-jar2 b{font:700 11px/1 system-ui,sans-serif;color:#f6ecd4;background:rgba(24,16,14,.72);padding:2px 6px;border-radius:8px;letter-spacing:.02em}
        .pr-jar2.low b{color:#ffb08a}.pr-jar2.empty canvas{animation:prJarPulse .7s ease-in-out infinite alternate}
        @keyframes prJarPulse{from{opacity:1}to{opacity:.55}}`;
      document.head.appendChild(st);
    }
    function makeHud() {
      if (hud) return hud;
      jarStyle();
      hud = document.createElement("div"); hud.className = "pr-jar2"; hud.hidden = true;
      hcv = document.createElement("canvas"); hcv.width = 116; hcv.height = 140; hctx = hcv.getContext("2d");
      const lab = document.createElement("b"); lab.textContent = "100%";
      hud.append(hcv, lab);
      document.getElementById("story-screen").appendChild(hud);
      return hud;
    }
    // the jar seen in cut-away: the live water surface, foam where it moves fast, droplets leaving the neck
    const JX0 = 18, JX1 = 98, JY0 = 128, JYS = 52, NX0 = 18 + 80 * 0.36, NX1 = 18 + 80 * 0.64, JYM = 22;
    const jy = (y) => JY0 - y * (JY0 - JYS);              // jar units (0 floor, 1 shoulder, 1.2 mouth) to canvas
    function jarPath(g, grow = 0) {
      g.beginPath();
      g.moveTo(NX0 - grow, JYM - grow); g.lineTo(NX0 - grow, JYS - 6); g.quadraticCurveTo(JX0 - grow, JYS - 2, JX0 - grow, JYS + 22);
      g.lineTo(JX0 + 4 - grow, JY0 - 10); g.quadraticCurveTo(JX0 + 8, JY0 + grow, 58, JY0 + grow); g.quadraticCurveTo(JX1 - 8, JY0 + grow, JX1 - 4 + grow, JY0 - 10);
      g.lineTo(JX1 + grow, JYS + 22); g.quadraticCurveTo(JX1 + grow, JYS - 2, NX1 + grow, JYS - 6); g.lineTo(NX1 + grow, JYM - grow); g.closePath();
    }
    function drawHud(dt) {
      const g = hctx, W = hcv.width, H = hcv.height;
      g.clearRect(0, 0, W, H);
      // clay jar body
      jarPath(g, 5); g.fillStyle = "#9a5a34"; g.fill();
      g.fillStyle = "#c27a4c"; g.fillRect(NX0 - 9, JYM - 9, NX1 - NX0 + 18, 8);            // the lip
      jarPath(g, 0); g.fillStyle = "#2c1a14"; g.fill();
      g.save(); jarPath(g, 0); g.clip();
      if (slosh.level > 0.002 || pouring > 0) {
        const N = slosh.N, pts = [];
        for (let i = 0; i < N; i++) pts.push([JX0 + slosh.xs[i] * (JX1 - JX0), jy(slosh.level + slosh.h[i])]);
        const grd = g.createLinearGradient(0, JYS - 20, 0, JY0); grd.addColorStop(0, "#9fd4f2"); grd.addColorStop(1, "#3c7fb0");
        g.beginPath(); g.moveTo(0, H); g.lineTo(0, pts[0][1]);
        for (const [x, y] of pts) g.lineTo(x, y);
        g.lineTo(W, pts[N - 1][1]); g.lineTo(W, H); g.closePath(); g.fillStyle = grd; g.fill();
        // the bright skin of the surface and foam where it is moving fast
        g.beginPath(); g.moveTo(0, pts[0][1]); for (const [x, y] of pts) g.lineTo(x, y); g.lineTo(W, pts[N - 1][1]);
        g.strokeStyle = "rgba(240,250,255,.9)"; g.lineWidth = 2.5; g.stroke();
        for (let i = 0; i < N; i++) if (Math.abs(slosh.v[i]) > 0.35) { g.fillStyle = `rgba(255,255,255,${Math.min(0.8, Math.abs(slosh.v[i]) * 0.5)})`; g.fillRect(pts[i][0] - 2, pts[i][1] - 2, 4, 3); }
      }
      if (pouring > 0) { g.fillStyle = "rgba(170,215,245,.85)"; g.fillRect(56, 0, 5, jy(slosh.level)); }
      g.restore();
      jarPath(g, 0); g.strokeStyle = "#f0c75e"; g.lineWidth = 2; g.stroke();
      g.strokeStyle = "rgba(255,240,200,.25)"; g.beginPath(); g.moveTo(JX0 + 8, JYS + 18); g.lineTo(JX0 + 10, JY0 - 22); g.stroke();
      // droplets thrown out of the neck
      for (const d of hudDrops) { d.vy += 300 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.t -= dt; g.fillStyle = `rgba(160,210,245,${Math.max(0, Math.min(1, d.t * 2))})`; g.fillRect(d.x - 2, d.y - 2, 4, 4); }
      hudDrops = hudDrops.filter((d) => d.t > 0 && d.y < H + 4);
    }

    // ---- real droplets in the world: little blocky beads that fall, splash and leave a wet mark
    function makeDrops(sc) {
      const geo = new THREE.BoxGeometry(0.075, 0.075, 0.075), mat = new THREE.MeshLambertMaterial({ color: "#9ccde9", emissive: "#2a5a7a", emissiveIntensity: 0.35 });
      drops = new THREE.InstancedMesh(geo, mat, 160); drops.count = 0; drops.frustumCulled = false; drops.castShadow = false; sc.add(drops);
      const sg = new THREE.BoxGeometry(1, 0.01, 1);
      for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ color: "#3a2a1c", transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.receiveShadow = true; sc.add(m); spots.push({ m, t: 0 }); }
    }
    function surfaceAt(s, x) { let top = 0; for (const q of s.solids()) if (x > q.x0 && x < q.x1 && q.top > top && q.top < 6) top = q.top; if (x > CH0 && x < CH1 && top < 0.2) top = -0.1; return top; }
    function spot(x, y) {
      const sp = spots.reduce((a, b) => (a.t < b.t ? a : b));
      sp.t = 7; sp.m.visible = true; const k = 0.25 + Math.random() * 0.3; sp.m.scale.set(k * 1.4, 1, k); sp.m.position.set(x + (Math.random() - 0.5) * 0.2, y + 0.012, 0.15 + (Math.random() - 0.5) * 0.5);
    }
    function emit(x, y, vx, vy, small) { if (dropData.length < 160) dropData.push({ x, y, z: 0.02, vx, vy, vz: (Math.random() - 0.5) * 1.2, small }); }
    const tmpM = new THREE.Matrix4(), tmpS = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpP = new THREE.Vector3();
    function updateDrops(dt, s) {
      if (!drops) return;
      let n = 0;
      for (const d of dropData) {
        d.vy -= 24 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
        const ground = surfaceAt(s, d.x);
        if (d.y <= ground && d.vy < 0) {
          d.dead = true;
          if (!d.small) { if (ground > -0.05) spot(d.x, ground); for (let k = 0; k < 2; k++) emit(d.x, ground + 0.02, d.vx * 0.3 + (Math.random() - 0.5) * 1.5, 1.2 + Math.random() * 1.5, true); if (splashCd <= 0) { Sound.sfx("splash"); splashCd = 0.35; } }
          continue;
        }
        tmpP.set(d.x, d.y, d.z); const k = d.small ? 0.55 : 1; tmpS.set(k, k * (1 + Math.min(1.5, Math.abs(d.vy) * 0.08)), k);
        tmpM.compose(tmpP, tmpQ, tmpS); drops.setMatrixAt(n++, tmpM);
      }
      dropData = dropData.filter((d) => !d.dead);
      drops.count = n; drops.instanceMatrix.needsUpdate = true;
      for (const sp of spots) if (sp.t > 0) { sp.t -= dt; sp.m.material.opacity = Math.min(0.45, sp.t * 0.12); if (sp.t <= 0) sp.m.visible = false; }
      splashCd -= dt;
    }

    // water leaving the jar: droplets in the world and in the cut-away
    slosh.onSpill = (amt, xi, vi) => {
      if (spillCd > 0 && amt < 0.002) return;
      spillCd = 0.03;
      const p = storyRef && storyRef.player(); if (!p || !jar) return;
      const mx = jar.position.x + (xi - 0.5) * 0.12, my = jar.position.y + 0.5;
      const k = Math.min(6, 1 + Math.round(amt * 900));
      for (let i = 0; i < k; i++) emit(mx, my, jvx * 0.85 + (xi - 0.5) * 4 + (Math.random() - 0.5) * 1.6, 2.2 + Math.max(0, vi) * 5 + Math.random() * 1.8);
      for (let i = 0; i < Math.min(4, k); i++) hudDrops.push({ x: JX0 + xi * (JX1 - JX0), y: JYM, vx: (xi - 0.5) * 160 + (Math.random() - 0.5) * 60, vy: -80 - Math.random() * 90 - Math.max(0, vi) * 60, t: 0.9 });
    };
    let storyRef = null;

    function result(title, sub, stars) {
      const el = document.createElement("div"); el.className = "pr-result";
      el.innerHTML = `<b></b>${stars != null ? `<div class="stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</div>` : ""}<span></span>`;
      el.querySelector("b").textContent = title; el.querySelector("span").textContent = sub;
      document.getElementById("story-screen").appendChild(el);
      setTimeout(() => el.remove(), 4200);
    }
    function startCarry(s) {
      carrying = true; filled = true; empty = false; slosh.reset(); jar.visible = true; makeHud().hidden = false;
      jvx = pjvx = s.player().vx; pjy = null;
      setHome();
      s.flash("Carry the water home. Hard landings throw it out of the jar: take the steps, not the leaps.");
      Sound.sfx("chime");
    }
    // the home beat waits for water: an empty jar can't be delivered
    function setHome() {
      const b = def.beats[1];
      b.auto = empty ? 1e9 : HOME - 1.5; b.gate = empty ? HOME - 2.2 : HOME - 0.6;
      b.blocked = empty ? "The jar is empty. Go back to the well and fill it again." : "Mary is home.";
    }
    function runDry(s) {
      empty = true; setHome(); Sound.sfx("denied");
      const back = s.player().x > CISTERN + 1 ? "the cistern" : "the well";
      s.flash(`The jar is empty! Go back to ${back} to fill it again.`);
      s.goal(`The jar is empty: refill it at ${back}`);
    }
    function refill(s, at) {
      refilling = 1.4; pouring = 1.4; s.lock(true); Sound.sfx("splash");
      const from = slosh.level; slosh.h.fill(0); slosh.v.fill(0);
      const wasEmpty = empty;
      const step = () => {
        slosh.level = from + (slosh.FULL - from) * (1 - Math.max(0, pouring) / 1.4);
        if (pouring > 0) return requestAnimationFrame(step);
        slosh.reset(); empty = false; setHome(); s.lock(false);
        s.goal("Carry the water home without spilling");
        s.flash(wasEmpty ? `The jar is full again. Gently now!` : `Mary tops up her jar at ${at}.`);
      };
      requestAnimationFrame(step);
    }
    function updateCarry(dt, s) {
      const p = s.player(), c = s.hero();
      if (!carrying) return;
      dt = Math.min(dt, 1 / 20);
      spillCd -= dt;
      // the jar rides on her head: it follows her body a moment late, as a carried weight does
      jvx += (p.vx - jvx) * Math.min(1, dt / 0.1);
      const ax = (jvx - pjvx) / dt; pjvx = jvx;
      const y = p.y, vy = pjy == null ? 0 : (y - pjy) / dt; pjy = y;
      const ay = p.ground && wasGround ? Math.max(-120, Math.min(120, (vy - pvy) / dt)) : 0; pvy = vy;
      if (p.ground && !wasGround) slosh.land(Math.abs(lastVy));
      if (!p.ground) lastVy = p.vy;
      for (const g of goats) if (g.bumped) { const d = g.bumped; slosh.kick((x) => d * 0.9 * (x - 0.5) + 0.5 * Math.cos((x - 0.5) * Math.PI * 2)); g.bumped = 0; }
      if (plankSol && onPlank(p)) slosh.kick((x) => -ay * dt * 0.012 * Math.cos((x - 0.5) * Math.PI * 2));
      // a little sway from her steps
      if (p.ground && Math.abs(p.vx) > 1) { stepT += dt * Math.abs(p.vx) * 0.62; if (stepT > 1) { stepT = 0; slosh.kick((x) => (Math.random() - 0.5) * 0.06 * Math.sin((x - 0.5) * Math.PI)); } }
      wasGround = p.ground;
      if (!refilling && !empty) slosh.step(dt, ax, ay);
      if (!empty && !refilling && slosh.pct() < 6) { slosh.level = 0; runDry(s); }
      // refill at the well or the cistern: just stand there
      if (!refilling && filled && p.ground && slosh.pct() < 97) {
        if (Math.abs(p.x - WELL) < 1.6) refill(s, "the well");
        else if (Math.abs(p.x - CISTERN) < 1.3) refill(s, "the cistern");
      }
      if (refilling > 0) { refilling -= dt; pouring -= dt; if (refilling <= 0) refilling = 0; }
      // the jar on her head, steadied by her raised hand; the visible water tilts with the slosh
      const tilt = Math.max(-0.25, Math.min(0.25, (p.vx - jvx) * 0.035 + slosh.slope() * 0.4));
      jar.position.set(p.x + Math.sin(tilt) * 0.12, p.y + c.rig.position.y + 1.95 * c.rig.scale.y, 0.02);
      jar.rotation.z = -tilt;
      const wt = jar.userData.water; wt.visible = slosh.level > 0.45; wt.rotation.z = Math.max(-0.5, Math.min(0.5, slosh.slope() * 2.2)) + tilt;
      c.arms[0].rotation.x = -2.75; c.arms[0].rotation.z = 0.35;
      // the cut-away jar above her head
      const sp = s.toScreen({ x: p.x, y: p.y + 3.25, z: 0 });
      hud.style.left = sp.x + "px"; hud.style.top = sp.y + "px";
      const pct = slosh.pct(); hud.querySelector("b").textContent = empty ? "Empty" : pct + "%";
      hud.classList.toggle("low", pct < 35); hud.classList.toggle("empty", empty);
      drawHud(dt);
    }
    // the plank over the channel bends under her and springs back
    function onPlank(p) { return p.ground && p.x > plankSol.x0 - 0.1 && p.x < plankSol.x1 + 0.1 && Math.abs(p.y - plankSol.top) < 0.08; }
    function updatePlank(dt, s) {
      if (!plank) return;
      const p = s.player(), on = onPlank(p), L = plankSol.x1 - plankSol.x0, u = Math.max(0, Math.min(1, (p.x - plankSol.x0) / L));
      const load = on ? 0.16 * Math.sin(Math.PI * u) : 0;
      if (on && !plank.wasOn) pdv += Math.min(2.5, Math.abs(plank.lastVy || 0) * 0.08);
      if (on && Math.abs(p.vx) > 1) { plank.st = (plank.st || 0) + dt; if (plank.st > 0.26) { plank.st = 0; pdv += 0.32; } }
      if (!p.ground) plank.lastVy = p.vy;
      plank.wasOn = on;
      pdv += (-170 * (pd - load) - 2.4 * pdv) * Math.min(dt, 1 / 30); pd += pdv * Math.min(dt, 1 / 30);
      plankSol.top = TER - pd * Math.sin(Math.PI * u);
      if (on) { p.y = plankSol.top; s.hero().group.position.y = p.y; }
      plank.segs.forEach((m, i) => { const uu = (i + 0.5) / plank.segs.length; m.position.y = TER - pd * Math.sin(Math.PI * uu); m.rotation.z = -pd * Math.cos(Math.PI * uu) * Math.PI / L * 0.9; });
    }
    function buildPlank(a) {
      const g = new THREE.Group(), n = 9, x0 = CH0 - 0.25, x1 = CH1 + 0.25, w = (x1 - x0) / n, M = new THREE.MeshLambertMaterial({ color: "#8a6440" }), Md = new THREE.MeshLambertMaterial({ color: "#6a4a2e" });
      const geo = new THREE.BoxGeometry(w + 0.02, 0.16, 0.9), rope = new THREE.BoxGeometry(0.06, 0.06, 0.95), segs = [];
      for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, i % 3 === 1 ? Md : M); m.position.set(x0 + (i + 0.5) * w, TER, 0); m.castShadow = m.receiveShadow = true; const r = new THREE.Mesh(rope, Md); r.position.set(0, -0.08, 0); m.add(r); g.add(m); segs.push(m); }
      // the geometry's top sits at TER: shift the boards down by half their thickness
      g.position.y = -0.08; a.scene().add(g);
      a.solid(x0, x1, TER, "plank");
      plank = { g, segs };
    }

    function updateGoats(dt, s) {
      const p = s.player();
      for (const g of goats) {
        g.t -= dt;
        if (g.t <= 0) { g.dir = Math.random() < 0.3 ? 0 : (Math.random() < 0.5 ? -1 : 1); g.t = 1 + Math.random() * 2.2; }
        if (g.x < g.a) g.dir = 1; if (g.x > g.b) g.dir = -1;
        g.x += g.dir * 1.5 * dt;
        g.m.position.set(g.x, g.dir ? Math.abs(Math.sin(s.time() * 8 + g.a)) * 0.05 : 0, g.z);
        g.m.rotation.y = g.dir ? (g.dir > 0 ? 0 : Math.PI) : g.m.rotation.y;
        g.head.rotation.z = g.dir ? 0 : -0.5 + Math.sin(s.time() * 3) * 0.1;      // grazing
        if (Math.abs(p.x - g.x) < 0.75 && p.y < 0.75 && g.cool <= 0) {
          g.cool = 1.2; const d = Math.sign(p.x - g.x) || 1;
          p.vx = d * 7; p.vy = 4.5; p.ground = false; g.bumped = d; Sound.sfx("denied");
          s.flash("Baa! Mind the goats.");
        }
        g.cool -= dt;
      }
    }
    function goat(a, x0, x1, z = 0.05) {
      const m = new THREE.Group(), C = "#e8e2d4", D = "#5a4a3e";
      B.box(m, -3.6, 3, -1.8, 3.6, 7, 1.8, C);
      for (const [x, zz] of [[-2.6, -1.1], [2.2, -1.1], [-2.6, 1.1], [2.2, 1.1]]) B.box(m, x - 0.55, 0, zz - 0.55, x + 0.55, 3.2, zz + 0.55, D);
      const head = new THREE.Group(); head.position.set(0.34, 0.62, 0); m.add(head);     // (in world units: the boxes are in tenths)
      B.box(head, 0, -1.4, -1.3, 3.2, 1.6, 1.3, C); B.box(head, 0.4, 1.4, -1.1, 1.2, 3.2, -0.5, D); B.box(head, 0.4, 1.4, 0.5, 1.2, 3.2, 1.1, D);
      B.box(head, 2.2, -2.6, -0.4, 3, -1.4, 0.4, "#d8d0c0"); B.box(head, 2.2, 0.2, 1.3, 2.8, 0.8, 1.4, "#141414"); B.box(head, 2.2, 0.2, -1.4, 2.8, 0.8, -1.3, "#141414");
      B.box(m, -4.4, 6, -0.3, -3.6, 7.6, 0.3, C);
      a.scene().add(m);
      goats.push({ m, head, x: (x0 + x1) / 2, a: x0, b: x1, z, dir: 0, t: 0, cool: 0, bumped: 0 });
    }

    const def = {
      n: "p1", label: "Prologue", title: "Highly Favoured", place: "NAZARETH", sub: "A city of Galilee", scene: "nazareth",
      light: { sky: "#fff4e0", ground: "#8a7a6a", hemi: 1.35, fill: "#fff0dc", sun: "#ffe0b0", sunI: 1.6, dir: [8, 12, 8] },
      length: 118, endX: 113, startX: 1.5, guide: false,
      hero: { name: "Mary", look: LOOK.mary },
      chapter: { book: "Luke", ch: 1, pages: [[26, 29], [30, 33], [34, 38]] },
      pagesHint: "Find the 3 pages of Luke 1 hidden around the village.",
      intro: [{ ref: "Luke 1:26" }, { ref: "Luke 1:27" }],
      outro: [{ ref: "Luke 1:39" }],
      endGoal: "Walk on through the village",
      nextLabel: "Continue the story",
      save: (got) => save(1, got),
      build(a) {
        const v = village(a);
        v.well(WELL); v.olive(9, -2.2, 1.1);
        v.wall(13, 15.5);                                    // a low wall to hop: gently
        v.house(19, 23, 1.8); v.house(23.6, 27, 2.9, { vine: true }); a.page(25.3, 4.9);     // a rooftop page: worth a splash?
        v.olive(31, -2.4);
        v.wall(40, 41.4, 0.7); v.wall(45, 46.4, 0.7);
        v.awning(49, 52.5); v.crates(53.5);
        v.cistern(CISTERN);
        // terraced gardens with an irrigation channel; a springy plank bridges it
        a.steps(CH0 - 5.6, 2, TER / 2, 0.9, "lime");
        a.block(CH0 - 3.8, 0, -1.3, CH0, TER, 2.25, "lime"); a.solid(CH0 - 3.8, CH0, TER);
        a.water(CH0, CH1, 0.45, 0);
        a.block(CH1, 0, -1.3, CH1 + 5.8, TER, 2.25, "lime"); a.solid(CH1, CH1 + 5.8, TER);
        a.steps(CH1 + 7.6, 2, TER / 2, -0.9, "lime");
        buildPlank(a); a.page((CH0 + CH1) / 2, TER + 2.3);
        v.olive(CH1 + 3, -2.0, 0.9);
        // the high street: walk down its steps, or leap off the edge and lose water
        a.steps(88, 3, LEDGE / 3, 0.8, "lime");
        a.block(90.4, 0, -1.3, 97.2, LEDGE, 1.0, "lime"); a.solid(90.4, 97.2, LEDGE);
        a.steps(98.8, 2, LEDGE / 3, -0.8, "lime");
        v.house(91, 94.4, LEDGE + 1.6, { z0: -3.6, z1: -1.5, decor: true, vine: true }); a.page(95.2, LEDGE + 2.2);
        v.house(HOME - 2, HOME + 3.5, 3.0, { z0: -3.8, z1: -1.7, decor: true, vine: true });    // Mary's home, set back from the lane
        a.block(HOME - 0.6, 0, -1.6, HOME + 0.4, 0.9, -0.8, "jar");                          // the big water jar by her door
        v.olive(HOME + 7, -2.4, 1.2); v.house(HOME + 10, HOME + 14, 2.0);
        scene = a.scene ? a.scene() : null;
      },
      people(a) {
        a.npc("villager2", WELL + 2.4, "Neighbour", null, { look: LOOK.neighbour });
        a.npc("villager4", 17, "Boy", ["Shalom, Mary! Race you to the cistern! ...Oh, you've got water. Never mind.", "If you jump, it splashes. Everybody knows that."], { look: LOOK.boy });
        a.npc("villager3", 55.5, "Potter", ["Your jar is a good one, Mary. I made it myself!", "Spilled some? The cistern is just here. Stand by it and top up."], { look: LOOK.potter });
        a.npc("villager1", 81, "Shepherd", "Mind my goats, they wander wherever they like.");
        gabriel = a.npc("villager1", HOME + 2.6, "Gabriel", null, { look: LOOK.gabriel, z: 0.2 });
      },
      beats: [
        {
          npc: "Neighbour", prompt: "Fill your water jar", gate: 12,
          goal: "Fill your water jar at the well",
          blocked: "Mary hasn't filled her water jar yet.",
          run: (s) => s.say([
            { who: "Neighbour", text: "Good morning, Mary! Here, I'll help you lift it. Steady... there." },
            { who: "Neighbour", text: "Walk smoothly now. Every jump throws some out. And if it runs dry, come back and fill it again." },
          ], () => { startCarry(s); s.next(); }),
        },
        {
          auto: HOME - 1.5, gate: HOME - 0.6,
          goal: "Carry the water home without spilling",
          blocked: "Mary is home.",
          run: (s) => deliver(s),
        },
      ],
      onStart(s) {
        storyRef = s;
        scene = s.scene();
        hemi = scene.children.find((o) => o.isHemisphereLight);
        if (!jar) { jar = jarMesh(); scene.add(jar); }
        if (!drops) makeDrops(scene);
        dropData = []; hudDrops = []; spots.forEach((q) => { q.t = 0; q.m.visible = false; });
        plankSol = s.solids().find((q) => q.kind === "plank"); pd = pdv = 0;
        jar.visible = false; carrying = false; filled = false; empty = false; refilling = pouring = 0; slosh.reset();
        jvx = pjvx = 0; pjy = null; pvy = 0; wasGround = true; glory = 0; gabY = gabTarget = 8; maryKneel = false;
        makeHud().hidden = true;
        if (!goats.length) { const api = { scene: () => scene }; goat(api, 33, 39); goat(api, 80, 86, -0.3); goat(api, 82.5, 87.5, 0.1); }
        // the angel waits, unseen, above the house
        const c = gabriel.c;
        if (!c.wings) { c.wings = wings(c); gGlow = glowSprite(7); gGlow.position.set(0, 1.3, -0.3); c.group.add(gGlow); gHalo = glowSprite(2.6, "255,250,225"); gHalo.position.set(0, 2.3, 0.2); c.group.add(gHalo); }
        else { c.group.add(gGlow); c.group.add(gHalo); }
        if (!c.shaft) {
          const cv = document.createElement("canvas"); cv.width = 64; cv.height = 256; const g = cv.getContext("2d");
          const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, "rgba(255,240,200,0)"); gr.addColorStop(0.5, "rgba(255,244,214,1)"); gr.addColorStop(1, "rgba(255,240,200,0)");
          g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
          const fade = g.createLinearGradient(0, 0, 0, 256); fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(0.3, "rgba(0,0,0,1)"); fade.addColorStop(1, "rgba(0,0,0,.4)");
          g.globalCompositeOperation = "destination-in"; g.fillStyle = fade; g.fillRect(0, 0, 64, 256);
          c.shaft = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 16), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
          scene.add(c.shaft);
        }
        c.shaft.position.set(HOME + 2.6, 7.4, -1.2); c.shaft.material.opacity = 0;
        c.group.visible = false; c.group.position.y = 8;
        setHome();
      },
      update(dt, s) {
        updateGoats(dt, s);
        updatePlank(dt, s);
        updateCarry(dt, s);
        updateDrops(dt, s);
        // the angel: descend, hover, and the light of his coming
        const c = gabriel.c;
        gabY += (gabTarget - gabY) * Math.min(1, dt * 1.4);
        c.group.position.y = gabY + Math.sin(s.time() * 1.6) * 0.08;
        c.group.visible = gabY < 7.8;
        gGlow.material.opacity += ((c.group.visible ? 0.75 : 0) * glory - gGlow.material.opacity) * Math.min(1, dt * 2);
        gHalo.material.opacity = gGlow.material.opacity * 0.8;
        c.shaft.material.opacity = gGlow.material.opacity * 0.55; c.shaft.rotation.z = -0.12 + Math.sin(s.time() * 0.7) * 0.02;
        c.wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.05 + Math.sin(s.time() * 2.2) * 0.08)));
        if (hemi) hemi.intensity = def.light.hemi + glory * 0.5;
        const m = s.hero(); if (maryKneel) { kneel(m, true); m.turn = 0.6; }
      },
    };
    function deliver(s) {
      s.lock(true);
      const pct = slosh.pct();
      deliverPct = pct; best = Math.max(best, pct);
      carrying = false; hud.hidden = true;
      // she pours what's left into the big jar by the door
      jar.visible = false;
      const stars = pct >= 80 ? 3 : pct >= 50 ? 2 : 1;
      s.sparkle(HOME - 0.1, 0.9, "#bfe4ff", 18, 1.6); Sound.sfx("splash"); setTimeout(() => Sound.sfx("unlock"), 300);
      result(pct >= 99 ? "Not a drop spilled!" : pct >= 80 ? "Water carried home" : pct >= 50 ? "Home, a little lighter" : "Home at last", `${pct}% of the water reached the jar`, stars);
      setTimeout(() => annunciation(s), 2600);
    }
    function annunciation(s) {
      s.flash("Something is different about the light...");
      Sound.sfx("call");
      glory = 1; gabTarget = 0.45;
      s.sparkle(HOME + 2.6, 2.5, "#fff4c8", 40, -1.5);
      setTimeout(() => {
        s.say([
          { who: "Gabriel", ref: "Luke 1:28" },
          { ref: "Luke 1:29", do: () => { maryKneel = true; } },
          { who: "Gabriel", ref: "Luke 1:30" },
          { who: "Gabriel", ref: "Luke 1:31" },
          { who: "Gabriel", ref: "Luke 1:32" },
          { who: "Gabriel", ref: "Luke 1:33" },
          { who: "Mary", ref: "Luke 1:34" },
          { who: "Gabriel", ref: "Luke 1:35", do: () => s.sparkle(HOME, 1, "#fff8d8", 30, 2) },
          { who: "Gabriel", ref: "Luke 1:36" },
          { who: "Gabriel", ref: "Luke 1:37" },
          { who: "Mary", ref: "Luke 1:38", do: () => { maryKneel = false; kneel(s.hero(), false); } },
        ], () => {
          maryKneel = false; kneel(s.hero(), false);
          gabTarget = 9; glory = 0; s.sparkle(HOME + 2.6, 1, "#fff4c8", 30, 3);
          setTimeout(() => { s.lock(false); s.next(); s.flash("Walk on. Mary has much to ponder."); }, 1400);
        });
      }, 2600);
    }
    const L1 = Story.make(def); L1.dbg = () => ({ slosh, empty: () => empty, plank: () => plankSol, drops: () => dropData.length, pd: () => pd }); return L1;
  }


  // =====================================================================
  // Chapter 2 · The hill country: Mary goes "with haste" to Elizabeth (Luke 1:39-56).
  // Mini-game: gusts of wind sweep down the terraces. Leaves warn of each gust; shelter
  // in the lee of a wall or tree, or lean into it. Grapes along the vineyard terraces
  // make a gift for Elizabeth. At the house the Magnificat is sung.
  // =====================================================================
  function chapter2() {
    const HOUSE = 122;
    const grapes = [], leaves = [], shelters = [];
    let scene = null, gust = 0, gustT = 6, warn = 0, gotGrapes = 0, elizabethN = null, joy = 0, hud = null, wasGust = false;
    const LOOK2 = {
      elizabeth: { skin: "#e8c4a4", hair: "#c8c0b0", beard: null, robe: "#9a5a7a", trim: "#d8b890", headcloth: "#efe6d6", shawl: "#7a4060", sashStyle: "belt", sash: "#d8c8a8", brow: "#a8a090" },
      zacharias: { skin: "#e4c4a4", hair: "#d0c8b8", beard: "#e0d8c8", robe: "#ece4d0", trim: "#3a5a9a", sash: "#3a5a9a", sashStyle: "belt", headcloth: "#f4f0e6", band: "#3a5a9a", brow: "#b0a898" },
      vinedresser: { ...B.CAST.villager1, robe: "#7a6a3a", headcloth: "#d8c8a0" },
      traveller: { ...B.CAST.villager4, robe: "#6a5a7a" },
    };
    function terrace(a, x0, x1, top) {
      a.block(x0, 0, -1.3, x1, top - 0.25, 1.1, "rock");
      a.block(x0 - 0.05, top - 0.25, -1.32, x1 + 0.05, top, 1.12, "", { color: "#8a7a4e" });
      for (let x = x0 + 0.4; x < x1 - 0.3; x += 0.9) a.block(x, top, -1.15, x + 0.5, top + 0.12, -0.6, "", { color: "#6e8a3e", cast: false });
      a.solid(x0, x1, top);
      if (top > 1.3) shelters.push([x0 - 1.6, x0 - 0.1]);
    }
    function vineRow(a, x0, x1, y) {
      for (let x = x0; x < x1; x += 1.3) {
        a.block(x, y, -1.9, x + 0.1, y + 1.4, -1.8, "", { color: "#5e432a" });
        a.block(x - 0.45, y + 0.8, -2.1, x + 0.55, y + 1.5, -1.6, "", { color: "#5a7a34" });
      }
    }
    function grape(a, x, y) { grapes.push({ x, y }); }
    const def = {
      n: "p2", label: "Prologue", title: "With Haste", place: "THE HILL COUNTRY", sub: "A city of Juda", scene: "hills",
      light: { sky: "#fff4e0", ground: "#7a7a5a", hemi: 1.3, fill: "#fff0dc", sun: "#ffe0b0", sunI: 1.6, dir: [8, 12, 8] },
      length: 134, endX: 129, startX: 1.5, guide: false,
      hero: { name: "Mary", look: LOOK.mary },
      chapter: { book: "Luke", ch: 1, pages: [[39, 45], [46, 50], [51, 56]] },
      pagesHint: "Find the 3 pages of Luke 1 on the way to Elisabeth's house.",
      intro: [{ ref: "Luke 1:39" }],
      outro: [{ ref: "Luke 1:56" }],
      endGoal: "Walk on",
      nextLabel: "Continue the story",
      save: (got) => save(2, got),
      build(a) {
        scene = a.scene ? a.scene() : scene;
        terrace(a, 10, 16, 0.9); terrace(a, 16, 21, 1.8); terrace(a, 21, 25, 0.9); grape(a, 18.5, 2.6);
        vineRow(a, 27, 36, 0);
        terrace(a, 38, 42, 1.0); terrace(a, 42, 46, 2.0); terrace(a, 46, 50, 3.0); a.page(48, 4.6); terrace(a, 50, 53, 2.0); terrace(a, 53, 56, 1.0);
        grape(a, 30, 1.4); grape(a, 33.5, 1.4); grape(a, 44, 2.8);
        a.rock(60, 62, 1.2); a.rock(63.5, 65, 2.3); a.rock(66.5, 68.5, 3.3); a.page(67.5, 5.1); a.rock(70, 71.5, 2.0);
        vineRow(a, 74, 86, 0); grape(a, 76, 1.4); grape(a, 80, 1.4); grape(a, 84, 1.4);
        terrace(a, 89, 93, 1.2); terrace(a, 93, 97, 2.4); terrace(a, 97, 101, 3.6); a.page(99, 5.2); terrace(a, 101, 104, 2.4); terrace(a, 104, 107, 1.2);
        grape(a, 95, 3.2);
        // the house of Zacharias, set back from the path, with a vine over the door
        a.block(HOUSE - 3, 0, -4.2, HOUSE + 3, 3.4, -1.8, "lime"); a.block(HOUSE - 3.2, 3.4, -4.4, HOUSE + 3.2, 3.62, -1.6, "", { color: "#9a8468" });
        a.block(HOUSE - 1.6, 3.62, -4.0, HOUSE + 1.4, 5.0, -2.4, "lime"); a.block(HOUSE - 1.7, 5.0, -4.1, HOUSE + 1.5, 5.18, -2.3, "", { color: "#9a8468" });
        a.block(HOUSE - 0.5, 0, -1.8, HOUSE + 0.5, 1.9, -1.77, "", { color: "#3a2a20", cast: false });
        for (let k = 0; k < 8; k++) a.block(HOUSE - 1.2 + k * 0.32, 1.9 + (k % 2) * 0.2, -1.78, HOUSE - 0.9 + k * 0.32, 2.3 + (k % 2) * 0.2, -1.7, "", { color: k % 2 ? "#5a7a3a" : "#6e9040", cast: false });
      },
      people(a) {
        a.npc("villager1", 6, "Vinedresser", ["Off to Juda, all by yourself? Mind the wind on the terraces.", "When the leaves start flying, duck behind a wall until the gust passes."], { look: LOOK2.vinedresser });
        a.npc("villager4", 58, "Traveller", "The grapes on these slopes are the sweetest in Judaea. Take some, there's plenty.", { look: LOOK2.traveller });
        elizabethN = a.npc("villager2", HOUSE + 2.0, "Elisabeth", null, { look: LOOK2.elizabeth, z: -0.9 });
        a.npc("villager3", HOUSE + 4.0, "Zacharias", null, { look: LOOK2.zacharias, z: -1.2 });
      },
      beats: [
        {
          npc: "Elisabeth", prompt: "Greet Elisabeth", gate: HOUSE + 0.9,
          goal: "Go to the house of Zacharias",
          blocked: "Elisabeth is waiting.",
          run: (s) => visit(s),
        },
      ],
      onStart(s) {
        scene = s.scene();
        gust = 0; gustT = 7; warn = 0; gotGrapes = 0; joy = 0;
        for (const g of grapes) {
          if (!g.m) {
            g.m = new THREE.Group();
            for (const [dx, dy] of [[0, 0], [-0.13, 0.13], [0.13, 0.13], [0, 0.26], [-0.2, 0.3], [0.2, 0.3], [0, 0.4]]) {
              const m = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.15), B.mat("#6a3a7a")); m.position.set(dx, dy, 0); g.m.add(m);
            }
            const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.05), B.mat("#4a6a2a")); st.position.set(0, 0.52, 0); g.m.add(st);
            scene.add(g.m);
          }
          g.got = false; g.m.visible = true; g.m.position.set(g.x, g.y, 0);
        }
        s.goal("Go to the house of Zacharias · Grapes for Elisabeth: 0 of " + grapes.length);
      },
      update(dt, s) {
        const p = s.player(), t = s.time(), cx = s.camera().position.x;
        // grapes
        for (const g of grapes) {
          if (g.got) continue;
          g.m.rotation.y = Math.sin(t * 1.8 + g.x) * 0.5; g.m.position.y = g.y + Math.sin(t * 2.4 + g.x) * 0.08;
          if (Math.abs(g.x - p.x) < 0.75 && Math.abs(g.y - (p.y + 1.0)) < 1.3) {
            g.got = true; g.m.visible = false; gotGrapes++; Sound.sfx("chime"); s.sparkle(g.x, g.y - 0.3, "#c89ae0", 12);
            s.goal(`Go to the house of Zacharias · Grapes for Elisabeth: ${gotGrapes} of ${grapes.length}`);
          }
        }
        // wind: a warning flurry, then a gust from the east, then calm
        if (s.busy() || p.x > HOUSE - 8) { gust = 0; warn = 0; }
        else {
          gustT -= dt;
          if (gustT <= 0 && !warn && !gust) { warn = 1.4; s.flash("The leaves are stirring... a gust is coming!"); }
          if (warn > 0) { warn -= dt; if (warn <= 0) { warn = 0; gust = 2.6 + Math.random(); Sound.sfx("rumble"); } }
          if (gust > 0) { gust -= dt; if (gust <= 0) { gust = 0; gustT = 5 + Math.random() * 4; } }
        }
        const sheltered = shelters.some(([a, b]) => p.x > a && p.x < b && p.y < 1.4);
        if (gust > 0 && !sheltered) {
          const push = p.ground ? 62 : 38;
          p.vx -= push * dt;
          if (p.ground && Math.abs(p.vx) < 0.5 && Math.random() < dt * 3) s.puff(p.x + 0.4, p.y + 0.05, 1);
        }
        // leaves stream across the screen
        const rate = gust > 0 ? 40 : warn > 0 ? 10 : 0.6;
        if (Math.random() < rate * dt) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.02), B.mat(Math.random() < 0.5 ? "#7a9a44" : "#b8a050"));
          m.position.set(cx + 11, 0.4 + Math.random() * 6, -1 + Math.random() * 3); scene.add(m);
          leaves.push({ m, vx: -(gust > 0 ? 14 : 6) * (0.7 + Math.random() * 0.6), vy: (Math.random() - 0.5) * 2, spin: (Math.random() - 0.5) * 12, life: 3 });
        }
        for (let i = leaves.length - 1; i >= 0; i--) {
          const L = leaves[i]; L.life -= dt;
          L.m.position.x += L.vx * dt; L.m.position.y += (L.vy + Math.sin(t * 6 + i) * 1.2) * dt; L.m.rotation.z += L.spin * dt; L.m.rotation.x += L.spin * 0.6 * dt;
          if (L.life <= 0 || L.m.position.x < cx - 12) { scene.remove(L.m); leaves.splice(i, 1); }
        }
        // Mary leans into the wind and holds her veil
        const h = s.hero();
        if (gust > 0 && !sheltered && !s.busy()) { h.rig.rotation.z = -0.12; h.arms[1].rotation.x = -2.6; }
        else h.rig.rotation.z *= 0.9;
        if (gust > 0 !== wasGust) { wasGust = gust > 0; if (!wasGust && !s.busy()) s.flash(sheltered ? "Well sheltered!" : "The gust has passed."); }
        // Elisabeth's joy: a little hop
        if (joy > 0) { joy -= dt; elizabethN.c.group.position.y = Math.max(0, Math.sin(joy * 9)) * 0.35; }
      },
    };
    function visit(s) {
      const n = grapes.length, stars = gotGrapes >= n ? 3 : gotGrapes >= n / 2 ? 2 : 1;
      s.say([
        { ref: "Luke 1:40" },
        { ref: "Luke 1:41", do: () => { joy = 1.4; s.sparkle(elizabethN.c.group.position.x, 0.8, "#fff2c0", 26, 2); Sound.sfx("heal"); } },
        { who: "Elisabeth", ref: "Luke 1:42" },
        { who: "Elisabeth", ref: "Luke 1:43" },
        { who: "Elisabeth", ref: "Luke 1:44" },
        { who: "Elisabeth", ref: "Luke 1:45" },
        { who: "Mary", ref: "Luke 1:46", do: () => s.sparkle(s.player().x, 1.5, "#ffe8a8", 20, 1.5) },
        { who: "Mary", ref: "Luke 1:47" },
        { who: "Mary", ref: "Luke 1:48" },
        { who: "Mary", ref: "Luke 1:49" },
        { who: "Mary", ref: "Luke 1:50" },
        { who: "Mary", ref: "Luke 1:51" },
        { who: "Mary", ref: "Luke 1:52" },
        { who: "Mary", ref: "Luke 1:53" },
        { who: "Mary", ref: "Luke 1:54" },
        { who: "Mary", ref: "Luke 1:55" },
        { who: "Zacharias", text: "(Zacharias cannot speak, but he smiles and waves them both inside.)" },
      ], () => {
        if (gotGrapes) {
          style(); const el = document.createElement("div"); el.className = "pr-result";
          el.innerHTML = `<b>A gift for Elisabeth</b><div class="stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</div><span></span>`;
          el.querySelector("span").textContent = `${gotGrapes} of ${n} bunches of grapes gathered on the way`;
          document.getElementById("story-screen").appendChild(el); setTimeout(() => el.remove(), 4000);
        }
        s.next();
      });
    }
    return Story.make(def);
  }

  // =====================================================================
  // Chapter 3 · Joseph: a rhythm game at the carpenter's bench (a new door for the
  // potter), then the dream (Matthew 1:18-25). Dusk turns to night for the dream, and
  // he wakes to morning and walks to Mary's house.
  // =====================================================================
  function chapter3() {
    const WORK = 40, MARY = 96;
    const NIGHT = { sky: "#8a9ae0", ground: "#1a2238", hemi: 0.75, fill: "#c8d0ff", sun: "#9ab0ff", sunI: 0.55, dir: [8, 12, 8] };
    const MORN = { sky: "#fff4e0", ground: "#8a7a6a", hemi: 1.35, fill: "#fff0dc", sun: "#ffe0b0", sunI: 1.6, dir: [8, 12, 8] };
    let scene = null, door = null, bench = null, ang = null, angelN = null, game = null, el = null, swing = 0, asleep = false;
    function buildDoor() {
      door = new THREE.Group(); door.position.set(WORK + 0.4, 1.05, -0.95);
      door.planks = []; door.bars = []; door.nails = [];
      for (let i = 0; i < 6; i++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 1.7), new THREE.MeshLambertMaterial({ color: "#7a5636" }));
        m.position.set(-0.78 + i * 0.31, 0.05, 0); m.visible = false; door.add(m); door.planks.push(m);
      }
      for (const z of [-0.55, 0.55]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.22), B.mat("#6a4a2e")); b.position.set(0, 0.12, z); b.visible = false; door.add(b); door.bars.push(b); }
      for (let i = 0; i < 12; i++) { const n = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.06), B.mat("#3a3a40")); n.position.set(-0.78 + (i % 6) * 0.31, 0.17, i < 6 ? -0.55 : 0.55); n.visible = false; door.add(n); door.nails.push(n); }
      scene.add(door);
    }
    function resetDoor() {
      door.planks.forEach((m) => { m.visible = false; m.material.color.set("#7a5636"); });
      door.bars.forEach((m) => (m.visible = false)); door.nails.forEach((m) => (m.visible = false));
      door.position.set(WORK + 0.4, 1.05, -0.95); door.rotation.set(0, 0, 0);
    }
    // ---- "The Carpenter's Song": an original rhythm game at Joseph's bench. Notes for three
    // tools slide along a lane to the hit line in time with a frame-drum and oud tune built
    // in code. Perfect/Good/Miss timing, a combo multiplier and a "Steady hands" meter: let it
    // run out and the plank splits, and that piece starts over.
    const LANES = [{ tool: "Saw", pad: 0, key: ["KeyJ"] }, { tool: "Plane", pad: 2, key: ["KeyK"] }, { tool: "Hammer", pad: 3, key: ["KeyL"] }];
    const DEV = {
      xbox: { g: ["A", "X", "Y"], c: ["#4caf50", "#2f7fe0", "#f2b21c"] },
      ps: { g: ["✕", "□", "△"], c: ["#6f9cff", "#ec7ac2", "#3cc8a0"] },
      switch: { g: ["B", "Y", "X"], c: ["#d8a85a", "#d8a85a", "#d8a85a"] },
      kbd: { g: ["J", "K", "L"], c: ["#c8904a", "#a8783e", "#e0b060"] },
    };
    const device = () => { const j = Input.glyph("jump"); return j === "A" ? "xbox" : j === "✕" ? "ps" : j === "B" ? "switch" : "kbd"; };
    const MOTIF = {
      A: [[0, 62, 1], [1, 63, 0.5], [1.5, 66, 0.5], [2, 67, 1], [3, 66, 0.5], [3.5, 63, 0.5]],
      B: [[0, 69, 1.5], [1.5, 70, 0.5], [2, 69, 0.5], [2.5, 67, 0.5], [3, 66, 1]],
      C: [[0, 67, 0.5], [0.5, 66, 0.5], [1, 63, 0.5], [1.5, 62, 0.5], [2, 63, 1], [3, 62, 1]],
      D: [[0, 66, 0.5], [0.5, 67, 0.5], [1, 69, 1], [2, 63, 1], [3, 62, 1]],
    };
    const ROUNDS = [
      { name: "Saw the planks", bpm: 88, up: 0, chart: ["S0 S1 S2 S3", "S0 S1 S2 S3", "S0 S1 S1.5 S2 S3", "S0 S1 S2", "S0 S0.5 S1 S2 S2.5 S3", "S0 S1 S1.5 S2 S3 S3.5", "S0 S0.5 S1 S1.5 S2 S3", "S0 S1 S2"] },
      { name: "Plane them smooth", bpm: 96, up: 0, chart: ["S0 S1 P2-1.5", "S0 S1 P2-1.5", "S0 S0.5 S1 P2 P3", "P0-2 S3", "S0 P1 S2 P3", "S0 S0.5 P1-1 S3", "P0 P0.5 S1 S1.5 P2 P3", "P0-3"] },
      { name: "Nail the crossbars", bpm: 104, up: 12, chart: ["H0 H0.5 S1 P2 H3", "H0 H0.5 S1 S2 H3 H3.5", "S0 P1 H2 H2.5 S3", "P0-1.5 H2 H2.5 H3", "S0 S0.5 H1 P2 P2.5 H3", "H0 S0.5 H1 P1.5 H2 S3", "S0 P0.5 H1 S1.5 P2 H2.5 H3 H3.5", "H0 H1 H2 H3"] },
    ];
    const INTRO = 2, WIN_P = 0.055, WIN_G = 0.115, WIN_M = 0.16, SPEED = 250, HITX = 74;
    const keysDown = new Set(), keyQ = [];
    let audio = null, cv = null, cx = null, toolAnim = { lane: 0, t: 1 }, autoplay = false;

    // ---------- the music, scheduled on the audio clock so notes and sound stay locked together
    function startAudio(R, at) {
      const ac = Sound.ctx && Sound.ctx();
      if (!ac || ac.state !== "running") return null;
      const out = ac.createGain(); out.gain.value = 0.9 * Math.max(0.2, Sound.musicVol()); out.connect(ac.destination);
      const b = 60 / R.bpm, t0 = ac.currentTime + 0.25, bars = INTRO + 8 + 1;
      const noise = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const env = (g, t, a, peak, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };
      const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
      function pluck(t, m, dur, v = 0.16) {        // an oud-like pluck: bright attack that mellows as it rings
        const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(700, t + 0.35);
        const g = ac.createGain(); env(g, t, 0.004, v, Math.min(1.4, dur * b + 0.35));
        for (const [type, det] of [["triangle", 0], ["sawtooth", 6]]) { const o = ac.createOscillator(); o.type = type; o.frequency.value = hz(m); o.detune.value = det; o.connect(f); o.start(t); o.stop(t + dur * b + 0.8); }
        f.connect(g).connect(out);
      }
      function dum(t, v = 0.55) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.16); env(g, t, 0.003, v, 0.32); o.connect(g).connect(out); o.start(t); o.stop(t + 0.4); }
      function tek(t, v = 0.22, f0 = 3200) { const s = ac.createBufferSource(); s.buffer = noise; const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = f0; f.Q.value = 2.2; const g = ac.createGain(); env(g, t, 0.002, v, 0.07); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + 0.12); }
      // a low drone on D and A
      const dr = ac.createGain(); dr.gain.setValueAtTime(0.0001, t0); dr.gain.exponentialRampToValueAtTime(0.05, t0 + 2); dr.gain.setValueAtTime(0.05, t0 + (bars - 1) * 4 * b); dr.gain.exponentialRampToValueAtTime(0.0001, t0 + bars * 4 * b);
      const df = ac.createBiquadFilter(); df.type = "lowpass"; df.frequency.value = 320; df.connect(dr).connect(out);
      for (const m of [38, 45]) { const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz(m); o.connect(df); o.start(t0); o.stop(t0 + bars * 4 * b + 0.1); }
      for (let bar = 0; bar < bars; bar++) {
        const tb = t0 + bar * 4 * b;
        if (bar === bars - 1) { dum(tb, 0.6); pluck(tb, 62 + R.up, 3, 0.2); pluck(tb, 69 + R.up, 3, 0.1); break; }
        // maqsum: DUM tek - tek DUM - tek -
        dum(tb); tek(tb + 0.5 * b); tek(tb + 1.5 * b); dum(tb + 2 * b, 0.45); tek(tb + 3 * b);
        if (R.bpm > 90) for (let k = 0; k < 8; k++) tek(tb + k * 0.5 * b, 0.05, 6500);       // a light riq shimmer
        if (bar === INTRO - 1) for (let k = 0; k < 4; k++) tek(tb + k * b, 0.35, 1800);      // count-in
        if (bar >= INTRO) { const mo = MOTIF["ABCD"[(bar - INTRO) % 4]], up = bar - INTRO >= 4 ? R.up : 0; for (const [x, m, d] of mo) pluck(tb + x * b, m + up, d); }
      }
      return { ac, out, t0, lat: ac.outputLatency || ac.baseLatency || 0 };
    }
    function stopAudio(fast) {
      if (!audio) return; const { ac, out } = audio;
      out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(0, ac.currentTime, fast ? 0.03 : 0.25);
      setTimeout(() => out.disconnect(), 1500); audio = null;
    }
    function toolSound(lane, good) {
      const ac = Sound.ctx && Sound.ctx(); if (!ac || ac.state !== "running") return;
      const t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination);
      const v = 0.5 * Math.max(0.25, Sound.musicVol()) * (good ? 1 : 0.6);
      if (lane === 2) {        // hammer on a nail
        const o = ac.createOscillator(); o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(380, t + 0.05);
        g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); o.connect(g); o.start(t); o.stop(t + 0.14); return;
      }
      const len = lane === 1 ? 0.22 : 0.12, s = ac.createBufferSource(), buf = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (lane === 0 ? (0.6 + 0.4 * Math.sin(i / d.length * Math.PI * 6)) : 1);
      s.buffer = buf; const f = ac.createBiquadFilter(); f.type = lane === 1 ? "highpass" : "bandpass"; f.frequency.setValueAtTime(lane === 1 ? 2500 : 1600, t); if (!lane) f.frequency.exponentialRampToValueAtTime(800, t + len);
      g.gain.setValueAtTime(v * (lane === 1 ? 0.5 : 0.8), t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f).connect(g); s.start(t);
    }
    function thud() {
      const ac = Sound.ctx && Sound.ctx(); if (!ac || ac.state !== "running") { Sound.sfx("denied"); return; }
      const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.15);
      g.gain.setValueAtTime(0.35 * Math.max(0.25, Sound.musicVol()), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.22);
    }

    // ---------- input: keyboard events carry their own time; pad buttons are read every frame
    const onKey = (e) => {
      if (!game || game.state !== "play") return;
      const lane = LANES.findIndex((l) => l.key.includes(e.code)); if (lane < 0) return;
      e.preventDefault();
      const late = Math.max(0, Math.min(0.1, (performance.now() - e.timeStamp) / 1000)), t = clock() - late;     // a busy frame shouldn't make a good press late
      if (e.type === "keydown") { if (e.repeat || keysDown.has(lane)) return; keysDown.add(lane); keyQ.push({ lane, down: true, t }); }
      else { keysDown.delete(lane); keyQ.push({ lane, down: false, t }); }
    };
    addEventListener("keydown", onKey); addEventListener("keyup", onKey);
    let padPrev = [false, false, false];
    function padState() {
      const pads = navigator.getGamepads ? navigator.getGamepads() : []; const out = [false, false, false];
      for (const gp of pads) if (gp && gp.connected) LANES.forEach((l, i) => { const b = gp.buttons[l.pad]; if (b && (b.pressed || b.value > 0.5)) out[i] = true; });
      return out;
    }
    const clock = () => !game ? 0 : audio ? audio.ac.currentTime - audio.t0 - audio.lat : performance.now() / 1000 - game.p0;
    const isDown = (lane) => keysDown.has(lane) || padPrev[lane];

    function gameUi() {
      style();
      if (!document.getElementById("pr-rh2-style")) {
        const st = document.createElement("style"); st.id = "pr-rh2-style";
        st.textContent = `.pr-rh{position:absolute;left:50%;top:84px;transform:translateX(-50%);z-index:7;width:620px;color:#f3e6c8;text-shadow:0 2px 4px rgba(0,0,0,.7);pointer-events:none;text-align:center}
        .pr-rh[hidden]{display:none}.pr-rh .top{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;padding:0 6px}
        .pr-rh .lbl{font:700 21px Cinzel,serif;color:#f0c75e;text-shadow:0 2px 0 #5a3d12;text-align:left}
        .pr-rh .combo{font:800 18px Nunito,sans-serif;color:#fff2c8;min-width:120px;text-align:right}.pr-rh .combo i{font-style:normal;color:#f0c75e;margin-left:6px}
        .pr-rh .hp{display:flex;align-items:center;gap:8px;margin:5px 6px 4px;font:700 12px Nunito,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#e9d8b4}
        .pr-rh .bar{flex:1;height:9px;border-radius:5px;background:rgba(20,14,16,.75);border:1px solid rgba(201,162,74,.7);overflow:hidden}
        .pr-rh .bar i{display:block;height:100%;width:70%;background:linear-gradient(90deg,#d9a441,#f6e08a);transition:width .12s}.pr-rh.danger .bar i{background:linear-gradient(90deg,#b8442c,#ff8a5a)}
        .pr-rh canvas{width:620px;height:150px;display:block;border-radius:14px;background:linear-gradient(rgba(28,18,14,.62),rgba(20,12,10,.82));border:2px solid rgba(201,162,74,.8)}
        .pr-rh .hint{position:static;display:block;width:100%;text-align:center;white-space:nowrap;font:700 15px Nunito,sans-serif;color:#f3e6c8;margin-top:6px;background:none;padding:0;transform:none}
        .pr-rh .big{position:absolute;left:0;right:0;top:66px;font:800 46px Cinzel,serif;color:#fff2c8;text-shadow:0 3px 0 #5a3d12,0 0 18px rgba(240,199,94,.6)}
        .pr-rh .big.fail{color:#ffb08a;font-size:30px;top:76px}`;
        document.head.appendChild(st);
      }
      if (!el) {
        el = document.createElement("div"); el.className = "pr-rh"; el.hidden = true;
        el.innerHTML = `<div class="top"><div class="lbl"></div><div class="combo"></div></div><div class="hp"><span>Steady hands</span><div class="bar"><i></i></div></div><canvas width="1240" height="300"></canvas><div class="hint"></div><div class="big"></div>`;
        document.getElementById("story-screen").appendChild(el);
        cv = el.querySelector("canvas"); cx = cv.getContext("2d");
      }
      return el;
    }
    function parseChart(R) {
      const map = { S: 0, P: 1, H: 2 }, notes = [], b = 60 / R.bpm;
      R.chart.forEach((bar, i) => bar.split(" ").forEach((tok) => {
        const m = tok.match(/^([SPH])([\d.]+)(?:-([\d.]+))?$/); if (!m) return;
        const t = ((INTRO + i) * 4 + parseFloat(m[2])) * b;
        notes.push({ lane: map[m[1]], t, end: m[3] ? t + parseFloat(m[3]) * b : 0, state: 0 });
      }));
      return notes;
    }
    function startGame(s) {
      s.lock(true); gameUi().hidden = false; Sound.holdMusic(true);
      game = { s, round: 0, total: { p: 0, g: 0, n: 0 }, score: 0, state: "idle" };
      startRound();
    }
    function doorFor(round) {     // the door as it stood when this piece began
      door.planks.forEach((m) => { m.visible = round > 0; m.material.color.set(round > 1 ? "#b88a58" : "#7a5636"); });
      door.bars.forEach((m) => (m.visible = false)); door.nails.forEach((m) => (m.visible = false));
    }
    function startRound() {
      const R = ROUNDS[game.round];
      doorFor(game.round);
      Object.assign(game, { R, notes: parseChart(R), b: 60 / R.bpm, hp: 70, combo: 0, best: 0, hits: 0, p: 0, g: 0, miss: 0, state: "play", pops: [], dust: [], holds: [null, null, null], flashL: [0, 0, 0] });
      game.endT = Math.max(...game.notes.map((n) => n.end || n.t)) + game.b * 3;
      keyQ.length = 0; keysDown.clear(); padPrev = padState();
      audio = startAudio(R, 0); game.p0 = performance.now() / 1000 + 0.25;
      el.querySelector(".lbl").textContent = `${game.round + 1}/3 · ${R.name}`;
      el.querySelector(".big").textContent = ""; el.querySelector(".big").className = "big";
      hint(true);
    }
    function hint(force) {
      const d = device(); if (!force && d === game.dev) return; game.dev = d;
      const used = [...new Set(game.notes.map((n) => n.lane))].sort();
      el.querySelector(".hint").textContent = used.map((l) => `${DEV[d].g[l]} ${LANES[l].tool.toLowerCase()}`).join(" · ") + (used.includes(1) ? " · hold for long strokes" : "");
    }
    function pop(lane, txt, col) { game.pops.push({ lane, txt, col, t: 0.7 }); }
    function judgeHit(n, d, s) {
      const q = Math.abs(d) <= WIN_P ? 2 : 1;
      n.state = 1; game.combo++; game.best = Math.max(game.best, game.combo); game.hits++;
      if (q === 2) { game.p++; game.hp = Math.min(100, game.hp + 3); pop(n.lane, "Perfect", "#ffe08a"); } else { game.g++; game.hp = Math.min(100, game.hp + 1); pop(n.lane, d < 0 ? "Early" : "Late", "#c8e8a0"); }
      game.score += (q === 2 ? 100 : 50) * Math.min(4, 1 + Math.floor(game.combo / 10));
      if (n.end) game.holds[n.lane] = n;
      toolSound(n.lane, q === 2); toolAnim = { lane: n.lane, t: 0 }; swing = 1;
      for (let k = 0; k < (q === 2 ? 8 : 4); k++) game.dust.push({ x: HITX, y: laneY(n.lane), vx: 40 + Math.random() * 160, vy: -60 - Math.random() * 120, t: 0.6, c: n.lane === 2 ? "#c8c8d0" : "#f0d8a8" });
      s.puff(WORK + 0.4 + (Math.random() - 0.5) * 1.4, 1.2, q === 2 ? 4 : 2, n.lane === 2 ? "#9a9a9a" : "#e8cfa0");
      buildDoor3(n.lane);
    }
    function miss(n, txt = "Miss") {
      n.state = 2; game.combo = 0; game.miss++; game.hp -= 11; pop(n.lane, txt, "#ff9a7a"); thud();
      if (game.hp <= 0) fail();
    }
    function buildDoor3(lane) {        // the door takes shape as the work goes on
      const R = game.round, k = game.hits, total = game.notes.length;
      if (R === 0) door.planks.slice(0, Math.min(6, 1 + Math.floor(k * 6 / total))).forEach((m) => (m.visible = true));
      if (R === 1) door.planks.slice(0, Math.min(6, 1 + Math.floor(k * 6 / total))).forEach((m) => m.material.color.set("#b88a58"));
      if (R === 2) { door.bars.forEach((m) => (m.visible = true)); if (lane === 2) { const nl = door.nails.find((m) => !m.visible); if (nl) nl.visible = true; } }
    }
    function fail() {
      game.state = "fail"; stopAudio(true); Sound.sfx("rip");
      const big = el.querySelector(".big"); big.className = "big fail"; big.textContent = "The plank split! Start this piece again.";
      game.s.puff(WORK + 0.4, 1.2, 10, "#c8a878");
      setTimeout(() => { if (game && game.state === "fail") startRound(); }, 2600);
    }
    function roundDone() {
      game.state = "done"; stopAudio(false);
      const n = game.notes.length; game.total.p += game.p; game.total.g += game.g; game.total.n += n;
      const acc = Math.round(((game.p + game.g * 0.6) / n) * 100);
      const big = el.querySelector(".big"); big.className = "big"; big.textContent = game.miss === 0 ? "Flawless!" : acc >= 80 ? "Well done!" : "Done!";
      Sound.sfx("chime");
      setTimeout(() => { if (!game) return; game.round++; if (game.round >= ROUNDS.length) finishGame(); else startRound(); }, 1800);
    }
    const laneY = (l) => 50 + l * 100;
    function draw(t) {
      const g = cx, W = cv.width, Hh = cv.height, d = DEV[game.dev || "kbd"], b = game.b, k = 2;
      g.clearRect(0, 0, W, Hh);
      const used = new Set(game.notes.map((n) => n.lane));
      // beat lines scrolling with the music; bar lines stronger
      for (let i = Math.floor(t / b) - 1; i < t / b + 12; i++) { const x = (HITX + (i * b - t) * SPEED) * k; if (x < 0 || x > W) continue; g.fillStyle = i % 4 === 0 ? "rgba(240,199,94,.28)" : "rgba(240,199,94,.09)"; g.fillRect(x - (i % 4 ? 1 : 2), 6, i % 4 ? 2 : 4, Hh - 12); }
      for (let l = 0; l < 3; l++) {
        const y = laneY(l), on = used.has(l);
        g.fillStyle = on ? "rgba(255,240,210,.06)" : "rgba(0,0,0,.18)"; g.fillRect(0, y - 40, W, 80);
        // the hit ring with the button to press
        const lit = isDown(l) || game.flashL[l] > 0;
        g.beginPath(); g.arc(HITX * k, y, 36, 0, Math.PI * 2); g.fillStyle = lit ? d.c[l] : "rgba(20,14,12,.6)"; g.fill();
        g.lineWidth = 5; g.strokeStyle = on ? d.c[l] : "rgba(160,140,110,.4)"; g.stroke();
        g.fillStyle = on ? "#fff8e8" : "rgba(220,200,170,.4)"; g.font = `800 ${d.g[l].length > 1 ? 22 : 32}px Nunito,sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(d.g[l], HITX * k, y + 2);
        g.fillStyle = on ? "rgba(255,240,210,.7)" : "rgba(200,180,150,.3)"; g.font = "700 20px Nunito,sans-serif"; g.textAlign = "left"; g.fillText(LANES[l].tool, (HITX + 44) * k - 40, y - 26);
      }
      for (const n of game.notes) {
        if (n.state === 1 && !(n.end && game.holds[n.lane] === n)) continue;
        if (n.state === 2 && t - n.t > 0.5) continue;
        const x = (HITX + (n.t - t) * SPEED) * k, y = laneY(n.lane);
        if (x > W + 60) continue;
        if (n.end) { const x2 = (HITX + (n.end - t) * SPEED) * k, xs = Math.max(n.state === 1 ? HITX * k : x, x); if (x2 > xs) { g.fillStyle = n.state === 2 ? "rgba(120,100,90,.4)" : d.c[n.lane] + "99"; g.fillRect(xs, y - 14, x2 - xs, 28); g.beginPath(); g.arc(x2, y, 14, 0, Math.PI * 2); g.fill(); } }
        if (n.state === 1) continue;
        g.beginPath(); g.arc(x, y, 34, 0, Math.PI * 2); g.fillStyle = n.state === 2 ? "#6a5a50" : d.c[n.lane]; g.fill();
        g.lineWidth = 4; g.strokeStyle = "rgba(255,248,230,.9)"; g.stroke();
        g.fillStyle = "#fff"; g.font = `800 ${d.g[n.lane].length > 1 ? 20 : 34}px Nunito,sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(d.g[n.lane], x, y + 2);
      }
      for (const q of game.dust) { g.fillStyle = q.c; g.globalAlpha = Math.max(0, q.t / 0.6); g.fillRect(q.x * k, q.y + (0.6 - q.t) * 0, 8, 8); }
      g.globalAlpha = 1;
      for (const p of game.pops) { g.globalAlpha = Math.min(1, p.t * 2); g.fillStyle = p.col; g.font = "800 30px Nunito,sans-serif"; g.textAlign = "left"; g.fillText(p.txt, (HITX + 46) * k, laneY(p.lane) + 6 - (0.7 - p.t) * 40); }
      g.globalAlpha = 1;
      // the count-in
      const beatN = Math.floor(t / b) - (INTRO - 1) * 4;
      if (t >= 0 && beatN >= 0 && beatN < 4) { g.fillStyle = "rgba(255,242,200,.9)"; g.font = "800 90px Cinzel,serif"; g.textAlign = "center"; g.fillText(String(4 - beatN), W / 2, Hh / 2 + 8); }
      else if (t < (INTRO - 1) * 4 * b) { g.fillStyle = "rgba(255,242,200,.75)"; g.font = "800 50px Cinzel,serif"; g.textAlign = "center"; g.fillText("Ready...", W / 2, Hh / 2); }
    }
    function updateGame(dt, s) {
      if (!game) return;
      if (game.state === "play" && s.busy()) { stopAudio(true); game.state = "paused"; return; }
      if (game.state === "paused") { if (!s.busy()) startRound(); return; }
      if (game.state !== "play") { if (game.state === "fail" || game.state === "done") draw(game.lastT || 0); return; }
      const t = clock(); game.lastT = t; hint(false);
      // gather presses and releases: keyboard events with their times, pad edges this frame
      const ev = keyQ.splice(0); const ps = padState();
      ps.forEach((v, l) => { if (v !== padPrev[l]) ev.push({ lane: l, down: v, t }); }); padPrev = ps;
      if (autoplay) for (const n of game.notes) if (n.state === 0 && t >= n.t) { judgeHit(n, 0, s); if (n.end) { /* held to the end */ } }
      for (const e of ev) {
        if (e.down) {
          game.flashL[e.lane] = 0.12;
          let best = null; for (const n of game.notes) if (n.state === 0 && n.lane === e.lane && Math.abs(n.t - e.t) < WIN_M && (!best || Math.abs(n.t - e.t) < Math.abs(best.t - e.t))) best = n;
          if (best && Math.abs(best.t - e.t) <= WIN_G) judgeHit(best, e.t - best.t, s);
          else if (best) miss(best, e.t < best.t ? "Too early" : "Too late");
          else { game.hp -= 2; if (game.hp <= 0) return fail(); }
        } else {
          const h = game.holds[e.lane];
          if (h && e.t < h.end - 0.12) { game.holds[e.lane] = null; game.combo = 0; game.hp -= 6; pop(e.lane, "Let go!", "#ff9a7a"); thud(); if (game.hp <= 0) return fail(); }
        }
        if (game.state !== "play") return;
      }
      // holds that reached their end; notes that slipped past
      game.holds.forEach((h, l) => { if (h && (t >= h.end || autoplay && t >= h.end)) { game.holds[l] = null; game.score += 50; pop(l, "Smooth!", "#ffe08a"); } else if (h && l === 1 && Math.random() < 0.5) game.dust.push({ x: HITX + 8, y: laneY(1), vx: 60 + Math.random() * 90, vy: -40 - Math.random() * 60, t: 0.5, c: "#f4e0b0" }); });
      for (const n of game.notes) if (n.state === 0 && t - n.t > WIN_M) { miss(n); if (game.state !== "play") return; }
      for (const q of game.dust) { q.t -= dt; q.x += q.vx * dt * 0.5; q.y += q.vy * dt; q.vy += 400 * dt; }
      game.dust = game.dust.filter((q) => q.t > 0);
      for (const p of game.pops) p.t -= dt; game.pops = game.pops.filter((p) => p.t > 0);
      for (let l = 0; l < 3; l++) game.flashL[l] = Math.max(0, game.flashL[l] - dt);
      el.querySelector(".bar i").style.width = Math.max(0, game.hp) + "%"; el.classList.toggle("danger", game.hp < 30);
      const mult = Math.min(4, 1 + Math.floor(game.combo / 10));
      el.querySelector(".combo").innerHTML = game.combo >= 3 ? `${game.combo} combo<i>×${mult}</i>` : "";
      draw(t);
      if (t > game.endT) roundDone();
    }
    function finishGame() {
      const s = game.s, T = game.total, pct = (T.p + T.g * 0.6) / Math.max(1, T.n);
      game = null; el.hidden = true; stopAudio(false); Sound.holdMusic(false);
      // make sure the door is whole, then stand it up
      door.planks.forEach((m) => { m.visible = true; m.material.color.set("#b88a58"); }); door.bars.forEach((m) => (m.visible = true)); door.nails.forEach((m) => (m.visible = true));
      door.rotation.x = -Math.PI / 2 + 0.12; door.position.set(WORK + 1.9, 1.0, -1.3);
      const stars = pct >= 0.85 ? 3 : pct >= 0.6 ? 2 : 1;
      Sound.sfx("unlock"); s.sparkle(WORK + 1.9, 0.6, "#ffe8a8", 20);
      const r = document.createElement("div"); r.className = "pr-result";
      r.innerHTML = `<b>${pct >= 0.6 ? "A fine new door" : "A new door"}</b><div class="stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</div><span></span>`;
      r.querySelector("span").textContent = `${Math.round(pct * 100)}% of the strokes on the beat. ${pct >= 0.85 ? "The potter will be delighted." : pct >= 0.6 ? "Good, honest work." : "It will hold... mostly."}`;
      document.getElementById("story-screen").appendChild(r); setTimeout(() => r.remove(), 4000);
      setTimeout(() => evening(s), 3600);
    }
    function evening(s) {
      // Joseph sits at the bench as night falls, and thinks
      asleep = true; kneel(s.hero(), true); s.teleport(WORK - 0.6);
      s.say([{ ref: "Matthew 1:18" }, { ref: "Matthew 1:19" }], () => {
        fade("#05070f", true, 1400);
        setTimeout(() => {
          backdrop("nazNight"); relight(scene, NIGHT);
          s.hero().head.rotation.x = 0.5;
          setTimeout(() => { fade("#05070f", false, 1600); dream(s); }, 300);
        }, 1500);
      });
    }
    function dream(s) {
      setTimeout(() => {
        ang.target = 1.1; ang.glory = 1; Sound.sfx("call");
        s.sparkle(WORK + 2.6, 2.6, "#d8e4ff", 30, -1.2);
        setTimeout(() => s.say([
          { ref: "Matthew 1:20" },
          { who: "The angel of the Lord", ref: "Matthew 1:21" },
          { ref: "Matthew 1:22" },
          { ref: "Matthew 1:23" },
        ], wake), 2200);
      }, 1600);
      function wake() {
        ang.target = 9; ang.glory = 0;
        fade("#fff6e0", true, 1200);
        setTimeout(() => {
          backdrop("nazareth"); relight(scene, MORN);
          const h = s.hero(); h.head.rotation.x = 0; kneel(h, false); asleep = false;
          setTimeout(() => {
            fade("#fff6e0", false, 1400);
            s.say([{ ref: "Matthew 1:24" }], () => { s.lock(false); s.next(); s.flash("Go to Mary's house."); });
          }, 400);
        }, 1300);
      }
    }
    const def = {
      n: "p3", label: "Prologue", title: "Fear Not, Joseph", place: "NAZARETH", sub: "Joseph's workshop", scene: "nazEve",
      light: { sky: "#ffe0c8", ground: "#5a4a50", hemi: 1.15, fill: "#ffd8c0", sun: "#ffb070", sunI: 1.5, dir: [-9, 10, 8] },
      length: 104, endX: 99.5, startX: 1.5, guide: false,
      hero: { name: "Joseph", look: LOOK.joseph },
      chapter: { book: "Matthew", ch: 1, pages: [[18, 19], [20, 21], [22, 23], [24, 25]] },
      pagesHint: "Find the 4 pages of Matthew 1, before and after the night.",
      intro: [{ who: "Potter", text: "Joseph! Is my new door ready? The old one fell off its hinges again." }, { who: "Joseph", text: "By tonight, friend. I'm on my way to the bench now." }],
      outro: [{ ref: "Matthew 1:25" }],
      endGoal: "Walk on with Mary",
      nextLabel: "Continue the story",
      save: (got) => save(3, got),
      build(a) {
        const v = village(a);
        v.olive(6, -2.2); v.wall(10, 11.6, 0.9); v.house(15, 19, 2.2); v.house(19.6, 23, 3.2, { vine: true }); a.page(21.3, 5.0);
        v.crates(27); v.house(31, 34, 1.8); a.page(32.5, 3.6);
        // the workshop: an open shelter with a bench, sawhorses and stacked timber
        a.block(WORK - 2.6, 0, -2.6, WORK + 4, 3.2, -2.4, "lime");
        a.block(WORK - 2.8, 3.2, -2.8, WORK + 4.2, 3.4, -0.4, "plank");
        for (const x of [WORK - 2.6, WORK + 3.8]) a.block(x, 0, -0.6, x + 0.2, 3.2, -0.4, "", { color: "#5e432a" });
        a.block(WORK - 0.6, 0.8, -1.6, WORK + 1.4, 1.0, -0.3, "plank"); for (const x of [WORK - 0.5, WORK + 1.1]) a.block(x, 0, -1.5, x + 0.2, 0.8, -0.4, "", { color: "#5e432a" });
        for (let k = 0; k < 5; k++) a.block(WORK + 2.4, k * 0.2, -2.3, WORK + 3.7, k * 0.2 + 0.18, -1.7, "", { color: k % 2 ? "#a8783e" : "#8a6034" });
        a.block(WORK + 2.6, 1.6, -2.38, WORK + 2.7, 2.6, -2.36, "", { color: "#6a6a70" }); a.block(WORK + 3.0, 1.5, -2.38, WORK + 3.4, 2.4, -2.36, "", { color: "#8a6034" });
        // the lane on to Mary's house (walked in the morning)
        v.olive(52, -2.4, 1.2); a.steps(56, 3, 0.6, 0.9, "lime"); v.house(58.7, 62, 1.8); a.page(60.3, 3.6);
        v.wall(66, 67.6, 0.9); v.awning(70, 73.5); v.house(77, 81, 2.4); v.house(81.6, 85, 3.4); a.page(83.3, 5.3);
        v.house(MARY - 1.5, MARY + 4, 3.0, { z0: -3.8, z1: -1.7, decor: true, vine: true });
        a.block(MARY - 0.4, 0, -1.6, MARY + 0.6, 0.9, -0.8, "jar");
      },
      people(a) {
        a.npc("villager3", 3.6, "Potter", ["The old door, the new door... a man can't make pots in a draught, Joseph!", "Your father's hands, your father's patience. Good work, as always."], { look: LOOK.potter });
        a.npc("villager4", 25, "Boy", "Can I watch you work, Joseph? I'll be quiet. Mostly.", { look: LOOK.boy });
        angelN = a.npc("villager1", WORK + 2.6, "The angel of the Lord", null, { look: LOOK.gabriel, z: 0.3 });
        a.npc("villager2", MARY + 1.6, "Mary", null, { look: LOOK.mary, z: -0.9 });
      },
      beats: [
        { auto: WORK - 1, gate: WORK - 0.4, goal: "Go to your workshop", blocked: "The bench is here.", run: (s) => { s.flash("Time to make the potter's door!"); setTimeout(() => startGame(s), 900); } },
        { npc: "Mary", prompt: "Go to Mary", gate: MARY + 0.6, goal: "Go to Mary's house", blocked: "Mary is here.", run: (s) => s.say([{ who: "Joseph", text: "Mary. The angel of the Lord came to me in the night. \"Fear not,\" he said. I'm here, and I'm staying." }], () => { s.sparkle(MARY + 1, 1, "#ffe8a8", 22); Sound.sfx("heal"); s.next(); }) },
      ],
      onStart(s) {
        scene = s.scene();
        if (!door) buildDoor(); resetDoor();
        if (ang) scene.remove(ang.shaft);
        ang = angel(angelN.c, scene, "200,215,255");
        if (game) { stopAudio(true); Sound.holdMusic(false); }
        game = null; asleep = false; swing = 0; if (el) el.hidden = true;
        backdrop("nazEve"); relight(scene, def.light);
        def.beats[0].auto = WORK - 1;
        fade("#000", false, 10);
      },
      update(dt, s) {
        updateGame(dt, s);
        if (ang) ang.update(dt, s.time());
        const h = s.hero();
        if (game) {          // the stroke of each tool: saw back and forth, plane pushed with both hands, hammer up and down
          toolAnim.t += dt; const k = Math.max(0, 1 - toolAnim.t * 3.5), holding = game.holds && game.holds[1];
          if (holding || toolAnim.lane === 1) { const push = holding ? 0.5 + Math.sin(toolAnim.t * 7) * 0.5 : k; h.arms.forEach((a) => { a.rotation.x = -1.0 - push * 0.6; a.rotation.z = 0; }); }
          else if (toolAnim.lane === 0) { h.arms[0].rotation.x = -1.1 + Math.sin(toolAnim.t * 22) * 0.55 * k; h.arms[1].rotation.x = -0.7; }
          else { h.arms[0].rotation.x = -0.5 - Math.sin(Math.min(1, toolAnim.t * 5) * Math.PI) * 1.7; h.arms[1].rotation.x = -0.8; }
        } else if (swing > 0) { swing = Math.max(0, swing - dt * 5); h.arms[0].rotation.x = -0.6 - Math.sin(swing * Math.PI) * 1.4; }
        if (game) { h.turn = 0.5; h.group.rotation.y = 0.5; }
        if (asleep) { kneel(h, true); h.head.rotation.x = 0.5; h.arms[0].rotation.x = -0.9; h.arms[1].rotation.x = -0.9; }
      },
    };
    const L3 = Story.make(def); L3.dbg = () => ({ game: () => game, auto: (v) => (autoplay = v), audio: () => !!audio, clock }); return L3;
  }

  // =====================================================================
  // Chapter 4 · The road to Bethlehem, and no room (Luke 2:1-7). Play as Joseph,
  // leading the donkey with Mary riding. Clear stones so the donkey can pass, coax it
  // away from roadside thistles, and press on through a rain shower. Night falls at
  // Bethlehem: knock on doors until someone points to the stable, then make it ready.
  // =====================================================================
  // ---------- pixel textures (same approach as the Capernaum look test): tiny canvases, nearest filtering,
  // UVs in world units so every surface shows pixels of the same size
  const PIX = (() => {
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), rgb = (c) => `rgb(${c.map((v) => Math.max(0, Math.min(255, v | 0))).join(",")})`;
    const shade = (c, k) => c.map((v) => v * k);
    const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
    function tex(size, paint, world) {
      const cv = document.createElement("canvas"); cv.width = cv.height = size; paint(cv.getContext("2d"), size);
      const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter;
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.userData.world = world; return t;
    }
    const bricks = (base, o = {}) => { const r = rnd(o.seed || 7), C = hex(base), bw = o.bw || 8, bh = o.bh || 4; return tex(32, (g, n) => {
      g.fillStyle = rgb(shade(C, 0.45)); g.fillRect(0, 0, n, n);
      for (let y = 0; y < n; y += bh) { const off = (y / bh) % 2 ? bw / 2 : 0;
        for (let x = -off; x < n; x += bw) { const w = bw - 1 - (r() < 0.2 ? 2 : 0), c = shade(C, 0.82 + r() * 0.3);
          g.fillStyle = rgb(c); g.fillRect(x, y, w, bh - 1); g.fillStyle = rgb(shade(c, 1.18)); g.fillRect(x, y, w, 1); g.fillStyle = rgb(shade(c, 0.78)); g.fillRect(x, y + bh - 2, w, 1);
          if (o.moss && r() < 0.08) { g.fillStyle = "rgba(90,110,50,.55)"; g.fillRect(x, y + bh - 2, w * 0.6, 1); } } } }, o.world || 2); };
    const planks = (base, o = {}) => { const r = rnd(o.seed || 3), C = hex(base); return tex(32, (g, n) => {
      for (let y = 0; y < n; y += 4) { const c = shade(C, 0.8 + r() * 0.35); g.fillStyle = rgb(c); g.fillRect(0, y, n, 4); g.fillStyle = rgb(shade(c, 0.6)); g.fillRect(0, y + 3, n, 1);
        g.fillStyle = rgb(shade(c, 1.15)); g.fillRect(0, y, n, 1); for (let k = 0; k < 2; k++) { g.fillStyle = rgb(shade(c, 0.7)); g.fillRect((r() * n) | 0, y + 1, 1, 2); } } }, o.world || 2); };
    const noise = (base, amt, world = 2, seed = 5) => { const r = rnd(seed), C = hex(base); return tex(32, (g, n) => {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = rgb(shade(C, 1 - amt / 2 + r() * amt)); g.fillRect(x, y, 1, 1); } }, world); };
    const straw = (base, world = 1.4, seed = 9) => { const r = rnd(seed), C = hex(base); return tex(32, (g, n) => {
      g.fillStyle = rgb(shade(C, 0.7)); g.fillRect(0, 0, n, n);
      for (let k = 0; k < 140; k++) { const x = (r() * n) | 0, y = (r() * n) | 0, c = shade(C, 0.75 + r() * 0.5); g.fillStyle = rgb(c); g.fillRect(x, y, 1, 2 + ((r() * 4) | 0)); } }, world); };
    let M = null;
    function mats() {
      if (M) return M;
      const T = {
        wall: bricks("#a8845a", { seed: 4, bw: 8, bh: 4 }), stone: bricks("#7c7084", { seed: 1, moss: true, world: 2.4 }), stoneDk: bricks("#5e5468", { seed: 2, moss: true, world: 2.4 }),
        wood: planks("#6e4a2c"), woodLt: planks("#8e6640", { seed: 6 }), thatch: straw("#c8a050"), floor: straw("#a88a48", 1.2, 4), hay: straw("#dcb860", 1, 12),
        clay: noise("#b0683a", 0.25), crate: planks("#8a6238", { seed: 8, world: 1 }), lime: bricks("#e0cfa8", { seed: 5, bw: 10, bh: 5 }),
      };
      M = {}; for (const k in T) M[k] = new THREE.MeshLambertMaterial({ map: T[k] });
      return M;
    }
    function box(parent, x0, y0, z0, x1, y1, z1, mat, o = {}) {
      const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, w = (mat.map && mat.map.userData.world) || 2;
      for (let i = 0; i < P.count; i++) { const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        if (ny > 0.5) U.setXY(i, x / w, z / w); else if (nx > 0.5) U.setXY(i, z / w, y / w); else U.setXY(i, x / w, y / w); }
      const m = new THREE.Mesh(g, mat); m.castShadow = o.cast !== false; m.receiveShadow = true; parent.add(m); return m;
    }
    return { mats, box };
  })();

  // The stable at Bethlehem (Bobby's concept): a timber shelter with a straw roof against a brick wall,
  // built into a terraced hillside, with a hanging lantern, a manger, the ox, sheep, hay and jars.
  // No star (Luke has none at the birth; the star belongs to the wise men, Matthew 2).
  // A blocky date palm: a leaning, ringed trunk and drooping fronds.
  function palm(x, y, z, k = 1) {
    const g = new THREE.Group(), M = PIX.mats();
    let px = 0;
    for (let i = 0; i < 9; i++) { const nx = px + 0.05 * i * 0.3; PIX.box(g, nx - 0.14, i * 0.42, -0.14, nx + 0.14, i * 0.42 + 0.4, 0.14, i % 2 ? M.wood : M.woodLt); px = nx; }
    const top = new THREE.Group(); top.position.set(px, 3.8, 0); g.add(top);
    for (let f = 0; f < 7; f++) {
      const fr = new THREE.Group(); fr.rotation.y = (f / 7) * Math.PI * 2; top.add(fr);
      for (let j = 0; j < 5; j++) B.box(fr, j * 4, -j * j * 0.9, -1.4 + j * 0.15, j * 4 + 4.4, -j * j * 0.9 + 1.2, 1.4 - j * 0.15, j % 2 ? "#4f6a30" : "#5f7c38");
    }
    B.box(top, -1.4, -1.6, -1.4, 1.4, 0.2, 1.4, "#8a5a2a");
    g.position.set(x, y, z); g.scale.setScalar(k); return g;
  }
  function buildStable(a, scene, S) {
    const M = PIX.mats(), bx = (...q) => PIX.box(scene, ...q);
    // the hillside behind: two stone terraces with a path and a few shrubs
    bx(S - 9, 0, -7.2, S + 8, 2.3, -4.2, M.stone); bx(S - 9.1, 2.3, -7.3, S + 8.1, 2.5, -4.1, M.stoneDk);
    bx(S - 6.5, 0, -10.5, S + 5.5, 3.7, -7.2, M.stoneDk); bx(S - 6.6, 3.7, -10.6, S + 5.6, 3.9, -7.1, M.stone);
    for (const [x, y, z, k] of [[S - 7.6, 2.5, -5.6, 1.0], [S + 6.6, 2.5, -5.8, 0.85], [S - 4.2, 3.9, -8.8, 1.15], [S + 3.4, 3.9, -8.6, 0.9]]) scene.add(palm(x, y, z, k));
    // floor of trodden straw, the brick back wall and low side walls
    bx(S - 5.2, 0.01, -3.7, S + 4.4, 0.07, -0.3, M.floor, { cast: false });
    bx(S - 5.4, 0, -4.1, S + 4.6, 3.9, -3.7, M.wall);
    bx(S - 5.4, 0, -3.7, S - 5.0, 2.2, -1.6, M.wall); bx(S + 4.2, 0, -3.7, S + 4.6, 2.2, -1.6, M.wall);
    // timber posts, beams and the sloping straw roof with a ragged fringe
    for (const x of [S - 5.3, S - 0.6, S + 4.3]) { bx(x - 0.13, 0, -0.62, x + 0.13, 3.55, -0.36, M.wood); bx(x - 0.13, 0, -3.66, x + 0.13, 3.9, -3.4, M.wood); }
    bx(S - 5.9, 3.45, -0.7, S + 4.9, 3.75, -0.3, M.wood); bx(S - 5.9, 3.85, -3.9, S + 4.9, 4.1, -3.5, M.wood);
    for (let x = S - 5; x <= S + 4.2; x += 1.55) { const r = bx(x - 0.09, 3.6, -3.7, x + 0.09, 3.78, -0.3, M.woodLt); r.rotation.x = 0; }
    const roof = new THREE.Group(); roof.position.set(0, 3.75, -0.1); roof.rotation.x = 0.22; scene.add(roof);
    PIX.box(roof, S - 6.2, 0, -4.4, S + 5.2, 0.42, 0.55, M.thatch);
    PIX.box(roof, S - 6.4, 0.32, -4.3, S + 5.4, 0.55, 0.45, M.thatch);
    for (let x = S - 6.1; x < S + 5.1; x += 0.32) { const h = 0.18 + ((x * 7.3) % 1) * 0.32; PIX.box(roof, x, -h, 0.38, x + 0.22, 0.05, 0.55, M.thatch, { cast: false }); }
    // hay stacked against the back wall, a hay loft on the left (one-way, for gathering straw), jars and crates
    bx(S - 4.9, 0, -3.6, S - 3.3, 1.0, -2.6, M.hay); bx(S - 4.6, 1.0, -3.6, S - 3.6, 1.6, -2.8, M.hay);
    bx(S - 4.95, 2.05, -3.65, S - 2.9, 2.25, -1.8, M.woodLt); a.solid(S - 4.95, S - 2.9, 2.25, "oneway");
    for (const x of [S - 4.8, S - 3.05]) bx(x - 0.08, 0, -1.95, x + 0.08, 2.05, -1.8, M.wood);
    for (const [x, z, h] of [[S + 3.4, -3.2, 0.8], [S + 3.9, -2.8, 0.6], [S - 6.3, 0.4, 0.75]]) { bx(x - 0.25, 0, z - 0.25, x + 0.25, h, z + 0.25, M.clay); bx(x - 0.16, h, z - 0.16, x + 0.16, h + 0.12, z + 0.16, M.clay); }
    // outside on the left: a boulder and a stack of crates to climb (straw is kept up there)
    a.rock(S - 9.5, S - 8, 1.6);
    bx(S - 8, 0, -0.7, S - 6.9, 1.25, 0.7, M.crate); bx(S - 8, 1.25, -0.6, S - 6.9, 2.5, 0.6, M.crate); a.solid(S - 8, S - 6.9, 2.5);
    // the manger with its hay, and the child
    const manger = new THREE.Group(); const mb = (...q) => B.box(manger, ...q);
    mb(-6, 0, -3, -5, 4, 3, "#6a4a30"); mb(5, 0, -3, 6, 4, 3, "#6a4a30"); mb(-6.5, 3, -3.4, 6.5, 6, 3.4, "#7a5636");
    manger.hay = new THREE.Group(); manger.add(manger.hay);
    B.box(manger.hay, -6, 5.6, -2.8, 6, 6.6, 2.8, "#d8b860"); for (let i = -5; i < 6; i += 2) B.box(manger.hay, i, 6.4, -2.6, i + 1.6, 7.2, 2.6, "#e8c870");
    manger.position.set(S - 0.4, 0, -1.9); scene.add(manger);
    const baby = new THREE.Group(); const bb = (...q) => B.box(baby, ...q);
    bb(-3.2, 0, -1.6, 2.4, 2.6, 1.6, "#f6efe0"); bb(-3.0, 0.6, -1.7, 2.2, 1.2, 1.7, "#e6dcc6");
    bb(2.2, 0.1, -1.7, 5.4, 3.2, 1.7, "#f4d4b2"); bb(2.4, 2.4, -1.8, 5.5, 3.4, 1.8, "#6e4a34"); bb(4.0, 1.6, 1.7, 4.6, 2.1, 1.8, "#141414");
    baby.position.set(S - 0.6, 0.74, -1.9); baby.rotation.y = 0.25; scene.add(baby);
    const babyGlow = glowSprite(4, "255,220,150"); babyGlow.position.set(S - 0.4, 1.0, -1.5); scene.add(babyGlow);
    // the ox, and two sheep lying in the straw
    const ox = new THREE.Group(); const ob = (...q) => B.box(ox, ...q);
    ob(-6, 6, -3, 6, 13, 3, "#6a4a3a"); for (const [x, z] of [[-4.5, -2], [4, -2], [-4.5, 2], [4, 2]]) ob(x - 1, 0, z - 1, x + 1, 6.4, z + 1, "#4a3428");
    ob(5.5, 8, -2.4, 10, 13, 2.4, "#6a4a3a"); ob(9, 8.4, -2, 11, 11, 2, "#c8b0a0"); ob(6, 13, -3.6, 7, 14, -2.2, "#e8e0c8"); ob(6, 13, 2.2, 7, 14, 3.6, "#e8e0c8");
    ox.position.set(S + 2.5, 0, -2.7); ox.rotation.y = Math.PI - 0.5; ox.scale.setScalar(0.95); scene.add(ox);
    for (const [x, z, r] of [[S - 2.4, -3.0, 0.4], [S + 1.2, -3.2, -2.6]]) { const sh = lambMesh(true); sh.position.set(x, -0.12, z); sh.rotation.y = r; sh.legs.forEach((l) => (l.visible = false)); scene.add(sh); }
    // the lantern hangs from the front beam; it warms the whole stable once lit
    const lamp = new THREE.Group(); const lb = (...q) => B.box(lamp, ...q);
    lb(-1.6, 0, -1.6, 1.6, 0.6, 1.6, "#3a2a1e"); lb(-1.6, 3.4, -1.6, 1.6, 4, 1.6, "#3a2a1e"); lb(-0.4, 4, -0.4, 0.4, 7.4, 0.4, "#2a1e16");
    for (const [x, z] of [[-1.5, -1.5], [1.2, -1.5], [-1.5, 1.2], [1.2, 1.2]]) lb(x, 0.6, z, x + 0.3, 3.4, z + 0.3, "#3a2a1e");
    lamp.flame = B.box(lamp, -1.1, 0.6, -1.1, 1.1, 3.3, 1.1, "#ffd27a", false);
    lamp.glow = glowSprite(4.5, "255,180,90"); lamp.glow.position.set(0, 0.2, 0.1); lamp.add(lamp.glow);
    lamp.light = new THREE.PointLight("#ffb060", 0, 9, 1.6); lamp.light.position.set(0, 0.1, 0.3); lamp.add(lamp.light);
    lamp.position.set(S + 1.4, 2.72, -0.5); scene.add(lamp);
    return { manger, baby, babyGlow, lamp, lampX: S + 1.4, straw: [[S - 8.75, 1.6], [S - 7.45, 2.5], [S - 3.9, 2.25]] };
  }

  function chapter4() {
    const RAIN_X = 46, RAIN_END = 74, TOWN = 92, STABLE = 140, ROPE = 4.2;
    const NIGHT = { sky: "#8a9ae0", ground: "#1a2238", hemi: 0.8, fill: "#ffd8a8", sun: "#9ab0ff", sunI: 0.5, dir: [8, 12, 8] };
    const RAINY = { sky: "#b8c0d0", ground: "#4a4a50", hemi: 0.95, fill: "#c8d0e0", sun: "#b0b8c8", sunI: 0.6, dir: [-9, 10, 8] };
    const DUSK = { sky: "#ffe0c8", ground: "#5a4a50", hemi: 1.15, fill: "#ffd8c0", sun: "#ffb070", sunI: 1.5, dir: [-9, 10, 8] };
    const stones = [], thistles = [], doors = [], straws = [];
    let scene = null, donkey = null, rope = null, maryN = null, dk = null, rain = null, rainOn = 0, raining = false, night = false, knocks = 0;
    let stepTo = null, stb = null, lamp = null, lampLit = false, manger = null, baby = null, babyGlow = null, ask = prompter(), ready = false, born = false;
    const LOOK4 = {
      inn: { ...B.CAST.villager3, robe: "#7a5a3a", headcloth: "#d8c8a8", band: "#5a3a22" },
      house1: { ...B.CAST.villager1 }, house2: { ...B.CAST.villager2 }, house3: { ...B.CAST.villager4, beard: "#2a2018" },
      traveller: { ...B.CAST.villager4, robe: "#5a6a7a" }, merchant: { ...B.CAST.villager1, robe: "#7a3a5a", headcloth: "#e8dcc0" },
    };
    const DOOR_LINES = [
      ["Householder", "So late? I'm sorry, friend. My brother's whole family came for the taxing. We're sleeping on the roof as it is."],
      ["Woman", "There's not a corner left in this house, I'm afraid. Try further along. God keep you."],
      ["The inn", "No room. Not a mat, not a blanket, not a bit of floor. Every traveller in Judaea is here tonight."],
      ["Old man", "Full, full. But wait... your wife. Go down the lane to the cave where the animals are kept. It's dry, and it's quiet. Go, go!"],
    ];
    function stoneAt(a, x) {
      const g = new THREE.Group(); scene.add(g);
      for (const [dx, dy, w, h] of [[0, 0, 0.9, 0.55], [0.55, 0, 0.6, 0.4], [0.25, 0.45, 0.55, 0.35]]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.8), new THREE.MeshLambertMaterial({ color: "#8a8070" })); m.position.set(dx, dy + h / 2, 0); m.castShadow = true; g.add(m);
      }
      g.position.set(x, 0, 0);
      stones.push({ x, g, solid: { x0: x - 0.45, x1: x + 0.85, top: 0.82, kind: "block" }, cleared: false });
    }
    function thistleAt(x) {
      const g = new THREE.Group(); scene.add(g);
      for (let i = 0; i < 5; i++) { B.box(g, -1 + i * 2.6, 0, -1.6, i * 2.6, 4 + (i % 2) * 2, -0.6, "#5a6a3a"); B.box(g, -1.4 + i * 2.6, 4 + (i % 2) * 2, -1.8, 0.4 + i * 2.6, 5.4 + (i % 2) * 2, -0.4, "#8a5aa0"); }
      g.position.set(x, 0, 0.6); thistles.push({ x, g, eaten: false });
    }
    function doorAt(a, x, i) {
      const v = village(a), top = 2.6 + (i % 2) * 0.8;
      v.house(x - 2, x + 2, top, { z0: -3.4, z1: -1.4, decor: true, vine: i === 1 });
      if (i === 2) { a.block(x - 1.4, top - 0.9, -1.38, x + 1.4, top - 0.3, -1.33, "", { color: "#a8783e" }); a.block(x - 1.2, top - 0.8, -1.33, x + 1.2, top - 0.4, -1.3, "", { color: "#3a2410" }); }
      const pivot = new THREE.Group(); pivot.position.set(x - 0.45, 0, -1.36); scene.add(pivot);
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.7, 0.08), new THREE.MeshLambertMaterial({ color: "#5a3a22" })); d.position.set(0.45, 0.85, 0); pivot.add(d);
      const knob = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.06), B.mat("#c8a050")); knob.position.set(0.78, 0.85, 0.06); pivot.add(knob);
      const glow = glowSprite(2.6, "255,190,110"); glow.position.set(x, 0.9, -1.2); scene.add(glow);
      doors.push({ x, pivot, glow, open: 0, target: 0, done: false, i });
    }
    function strawAt(x, y) {
      const g = new THREE.Group(); scene.add(g);
      B.box(g, -3, 0, -1.5, 3, 2.2, 1.5, "#d8b860"); B.box(g, -3.1, 0.9, -1.55, 3.1, 1.3, 1.55, "#8a6a3a");
      for (let k = 0; k < 6; k++) B.box(g, -2.6 + k, 2.2, -0.2, -2.3 + k, 2.8, 0.2, "#e8c870");
      g.position.set(x, y, 0); straws.push({ x, y, g, got: false });
    }
    const def = {
      n: "p4", label: "Prologue", title: "No Room", place: "THE ROAD SOUTH", sub: "From Galilee into Judaea", scene: "road",
      light: DUSK,
      length: 150, endX: STABLE + 2.7, startX: 4, guide: false,
      zones: [{ x1: TOWN, scene: "road" }, { x0: TOWN, scene: "bethlehem" }],
      hero: { name: "Joseph", look: LOOK.joseph },
      chapter: { book: "Luke", ch: 2, pages: [[1, 3], [4, 5], [6, 7]] },
      pagesHint: "Find the 3 pages of Luke 2 on the way to Bethlehem.",
      intro: [{ ref: "Luke 2:1" }, { ref: "Luke 2:3" }, { ref: "Luke 2:4" }, { ref: "Luke 2:5" }],
      outro: [{ ref: "Luke 2:8" }],
      endGoal: "Rest. It has been a long road.",
      nextLabel: "Continue the story",
      save: (got) => save(4, got),
      build(a) {
        scene = a.scene ? a.scene() : scene;
        a.rock(9, 10.5, 1.4); a.page(9.8, 3.2);
        a.rock(30, 31.6, 2.2); a.rock(32.2, 33.6, 3.2); a.page(33, 5.0);
        a.rock(58, 60, 2.0);
        a.rock(82, 83.5, 1.6); a.rock(84.2, 85.8, 2.8); a.page(85, 4.6);
        const v = village(a);
        doorAt(a, TOWN + 6, 0); doorAt(a, TOWN + 13, 1); doorAt(a, TOWN + 20, 2); doorAt(a, TOWN + 27, 3);
        v.olive(TOWN + 31, -2.4, 1.1); v.house(TOWN + 34, TOWN + 38, 2.0);
        stb = buildStable(a, scene, STABLE); ({ manger, baby, babyGlow, lamp } = stb);
      },
      people(a) {
        a.npc("villager4", 36.5, "Traveller", ["Going to Bethlehem too? Half of Galilee is on this road for the taxing.", "Clouds over the hills. We'll be wet before evening."], { look: LOOK4.traveller });
        a.npc("villager1", 66, "Merchant", "Wait out the worst of it under the olives, friend. The road will be mud for an hour.", { look: LOOK4.merchant, z: -1.2 });
        maryN = a.npc("villager2", 1.8, "Mary", null, { look: LOOK.mary, z: 0.25 });
        DOOR_LINES.forEach(([name], i) => { const n = a.npc("villager1", TOWN + 6 + i * 7, name, null, { look: [LOOK4.house1, LOOK4.house2, LOOK4.inn, LOOK4.house3][i], z: -1.25 }); n.c.group.visible = false; doors[i] && (doors[i].n = n); });
      },
      beats: [
        { auto: TOWN - 6, gate: TOWN - 5.5, goal: "Lead the donkey to Bethlehem", blocked: "Bethlehem is just ahead.", run: (s) => nightfall(s) },
        { gate: STABLE - 5.5, goal: "Find somewhere to stay (knock on the doors)", blocked: "Someone may still have room. Knock on the doors.", run: () => {} },
        { auto: STABLE + 9, gate: STABLE + 2.9, goal: "Make the stable ready: clean straw (0 of 3) and light the lantern", blocked: "Make the stable ready first.", run: () => {} },
      ],
      onStart(s) {
        scene = s.scene();
        if (!donkey) { donkey = donkeyMesh(); scene.add(donkey); rope = new THREE.Mesh(new THREE.BoxGeometry(1, 0.035, 0.035), B.mat("#8a6a3a")); scene.add(rope); }
        if (!rain) rain = rainFx(scene);
        if (!stones.length) { for (const x of [24, 40, 52, 78]) stoneAt(s.api, x); thistleAt(14); thistleAt(70); for (const [x, y] of stb.straw) strawAt(x, y); }
        const sol = s.solids();
        for (const st of stones) { st.cleared = false; st.g.visible = true; st.g.position.set(st.x, 0, 0); st.g.rotation.set(0, 0, 0); st.fly = 0; if (!sol.includes(st.solid)) sol.push(st.solid); }
        for (const t of thistles) { t.eaten = false; t.g.visible = true; t.g.scale.setScalar(1); }
        for (const d of doors) { d.open = d.target = 0; d.done = false; d.glow.material.opacity = 0; if (d.n) d.n.c.group.visible = false; }
        for (const st of straws) { st.got = false; st.g.visible = true; st.g.position.set(st.x, st.y, 0); }
        dk = { x: 1.8, vx: 0, munch: 0, phase: 0 };
        kneel(maryN.c, true);
        raining = false; rainOn = 0; rain.set(0); night = false; knocks = 0; stepTo = null; lampLit = false; ready = false; born = false;
        lamp.glow.material.opacity = 0; lamp.light.intensity = 0; lamp.flame.visible = false; babyGlow.material.opacity = 0; baby.visible = false;
        tintLayer().style.opacity = "0"; backdrop("road"); relight(scene, DUSK);
        def.beats[0].auto = TOWN - 6; def.beats[2].auto = STABLE + 9;
        def.place = "THE ROAD SOUTH"; def.sub = "From Galilee into Judaea";
        fade("#000", false, 10);
      },
      update(dt, s) {
        const p = s.player(), t = s.time(), cx = s.camera().position.x;
        // the donkey follows on its rope, stopping at stones and at thistles
        const want = p.x - 2.4;
        let limit = Infinity;
        for (const st of stones) if (!st.cleared && st.x > dk.x - 0.2) limit = Math.min(limit, st.x - 1.9);
        for (const th of thistles) if (!th.eaten && dk.x > th.x - 1.6 && dk.x < th.x + 0.4 && !dk.munch && !th.done) { dk.munch = 1; th.done = true; s.flash("The donkey has stopped to eat the thistles. Coax it along!"); }
        let target = Math.min(want, limit);
        if (dk.munch) target = dk.x;
        const dv = Math.max(-7.5, Math.min(7.5, (target - dk.x) * 5));
        dk.vx += (dv - dk.vx) * Math.min(1, dt * 6);
        dk.x += dk.vx * dt;
        dk.phase += Math.abs(dk.vx) * dt * 3;
        donkey.position.set(dk.x, Math.abs(Math.sin(dk.phase)) * 0.04, 1.15);
        donkey.rotation.y = dk.vx < -0.3 ? Math.PI - 0.25 : 0.25;
        donkey.legs.forEach((L, i) => (L.rotation.z = Math.sin(dk.phase + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.6 : 0)) * 0.5 * Math.min(1, Math.abs(dk.vx))));
        donkey.head.rotation.z = dk.munch ? -0.7 + Math.sin(t * 6) * 0.08 : Math.sin(dk.phase * 0.5) * 0.05;
        // Joseph can't pull further than the rope allows
        if (!born && p.x - dk.x > ROPE) { p.x = dk.x + ROPE; if (p.vx > 0) p.vx = 0; const stuck = dk.munch || (limit < Infinity && dk.x >= limit - 0.3);
          if (stuck && !s.busy() && t - (dk.warnAt || 0) > 4) { dk.warnAt = t; s.flash(dk.munch ? "The donkey won't budge. Coax it along!" : "The donkey can't climb over stones. Clear them from the road."); } }
        // Mary rides; the rope runs from Joseph's hand to the halter
        maryN.c.group.position.set(dk.x - 0.08, 1.05 + donkey.position.y, 1.1); maryN.y = 1.05; maryN.x = dk.x;
        const hx = dk.x + (donkey.rotation.y > 1 ? -0.9 : 0.9), hy = 1.55, jx = p.x - 0.25, jy = p.y + 1.15;
        const L = Math.hypot(jx - hx, jy - hy); rope.position.set((hx + jx) / 2, (hy + jy) / 2 - 0.08, 0.6); rope.scale.x = L; rope.rotation.z = Math.atan2(jy - hy, jx - hx);
        rope.visible = !born;
        // stones fly off the road when cleared
        for (const st of stones) if (st.fly > 0) { st.fly -= dt; st.g.position.x += 3 * dt; st.g.position.z -= 6 * dt; st.g.position.y = Math.max(0, st.g.position.y + (st.vy -= 20 * dt) * dt); st.g.rotation.z -= 6 * dt; if (st.fly <= 0) st.g.visible = false; }
        for (const th of thistles) if (th.eaten && th.g.scale.x > 0.3) th.g.scale.setScalar(th.g.scale.x - dt * 0.5);
        // the rain shower
        if (!night && p.x > RAIN_X && p.x < RAIN_END && !raining && rainOn === 0) { raining = true; s.flash("Rain! The road turns to mud."); Sound.sfx("rumble"); relight(scene, RAINY); tintLayer().style.opacity = "1"; }
        if (raining && p.x >= RAIN_END) { raining = false; s.flash("The shower has passed."); relight(scene, DUSK); tintLayer().style.opacity = "0"; }
        rainOn += ((raining ? 1 : 0) - rainOn) * Math.min(1, dt * 0.8); if (!raining && rainOn < 0.01) rainOn = 0;
        rain.set(rainOn); rain.update(dt, cx, s);
        if (raining && p.ground) p.vx *= Math.pow(0.35, dt);          // mud
        if (raining && Math.random() < dt * 0.12) Sound.sfx("rumble");
        // step aside so the householder can be seen at the door
        if (stepTo != null) { p.x += (stepTo - p.x) * Math.min(1, dt * 6); p.face = 1; }
        // doors open and close
        for (const d of doors) { d.open += (d.target - d.open) * Math.min(1, dt * 5); d.pivot.rotation.y = -d.open * 1.6; d.glow.material.opacity = d.open * 0.9; }
        // the lamp and the child
        if (lampLit) { lamp.glow.material.opacity = 0.75 + Math.sin(t * 11) * 0.08 + Math.sin(t * 27) * 0.05; lamp.light.intensity = lamp.glow.material.opacity * 7; lamp.rotation.z = Math.sin(t * 1.3) * 0.04; }
        if (born) babyGlow.material.opacity += (0.85 - babyGlow.material.opacity) * Math.min(1, dt);
        ask.update(s, interactables(s));
      },
    };
    function interactables(s) {
      const list = [];
      for (const st of stones) if (!st.cleared) list.push({ x: st.x + 0.2, label: "Clear the stones", act: () => clearStone(s, st) });
      if (dk.munch) list.push({ x: dk.x + 1.2, y: 0, h: 2.6, r: 4.5, label: "Coax the donkey", act: () => coax(s) });
      if (night && !ready) for (const d of doors) if (!d.done) list.push({ x: d.x, z: -1.3, h: 2.2, label: d.i === 2 ? "Knock at the inn" : "Knock on the door", act: () => knock(s, d) });
      if (night && knocks >= 4) for (const st of straws) if (!st.got) list.push({ x: st.x, y: st.y, h: 1.2, label: "Gather clean straw", act: () => gather(s, st) });
      if (night && knocks >= 4 && !lampLit) list.push({ x: stb.lampX, y: 0, h: 3.4, z: -0.5, label: "Light the lantern", act: () => lightLamp(s) });
      return list;
    }
    function clearStone(s, st) {
      st.cleared = true; st.fly = 0.8; st.vy = 6;
      const sol = s.solids(), i = sol.indexOf(st.solid); if (i >= 0) sol.splice(i, 1);
      s.hero().arms.forEach((a) => (a.rotation.x = -2.2)); s.puff(st.x, 0.3, 6, "#b8a888"); Sound.sfx("haul");
    }
    function coax(s) {
      dk.munch = 0; Sound.sfx("call"); s.sparkle(dk.x + 1, 1.6, "#ffe8a8", 8);
      for (const th of thistles) if (th.done) th.eaten = true;
      s.flash(["Come on, little one. Bethlehem has better food than this.", "Gently now... there we go.", "Up you get. Mary needs a roof tonight."][Math.floor(Math.random() * 3)]);
    }
    function nightfall(s) {
      s.lock(true);
      fade("#05070f", true, 1500);
      setTimeout(() => {
        backdrop("bethlehem"); relight(scene, NIGHT); night = true; raining = false; rainOn = 0; rain.set(0); tintLayer().style.opacity = "0";
        document.getElementById("st-loc-a").textContent = "BETHLEHEM"; document.getElementById("st-loc-b").textContent = "The city of David";
        setTimeout(() => {
          fade("#05070f", false, 1600);
          s.say([{ ref: "Luke 2:6" }, { who: "Joseph", text: "We're here, Mary. Hold on just a little longer. I'll find us a room." }], () => { s.lock(false); s.next(); });
        }, 400);
      }, 1600);
    }
    function knock(s, d) {
      d.done = true; knocks++; s.lock(true); stepTo = d.x - 1.15;
      Sound.sfx("door"); s.hero().arms[0].rotation.x = -1.8;
      setTimeout(() => {
        d.target = 1; Sound.sfx("door");
        const [name, line] = DOOR_LINES[knocks - 1];
        d.n.name = name; d.n.c.group.visible = true;
        setTimeout(() => s.say([{ who: name, text: line }], () => {
          d.target = 0; stepTo = null; s.lock(false); setTimeout(() => { d.n.c.group.visible = false; }, 400);
          if (knocks >= 4) { s.next(); s.flash("A cave stable down the lane. Make it ready for Mary."); }
          else s.flash(["Try the next house.", "Maybe the inn will have room."][knocks - 1] || "Keep trying.");
        }), 500);
      }, 600);
    }
    function gather(s, st) {
      st.got = true; st.g.visible = false; Sound.sfx("chime"); s.sparkle(st.x, st.y + 0.3, "#f0d890", 12);
      const n = straws.filter((x) => x.got).length;
      manger.hay.scale.y = 0.5 + n * 0.2;
      checkReady(s);
    }
    function lightLamp(s) { lampLit = true; lamp.flame.visible = true; Sound.sfx("lamp"); s.sparkle(stb.lampX, 2.8, "#ffc870", 14); checkReady(s); }
    function checkReady(s) {
      const n = straws.filter((x) => x.got).length;
      s.goal(`Make the stable ready: clean straw (${n} of 3) and ${lampLit ? "the lantern is lit" : "light the lantern"}`);
      if (n >= 3 && lampLit && !ready) { ready = true; setTimeout(() => birth(s), 900); }
    }
    function birth(s) {
      s.lock(true); ask.hide();
      s.teleport(STABLE + 2.05);
      fade("#0a0604", true, 1800);
      setTimeout(() => {
        maryN.c.group.position.set(STABLE - 1.7, 0, -1.3); maryN.x = STABLE - 1.7; maryN.y = 0; maryN.c.turn = 0.8; maryN.c.group.rotation.y = 0.8;
        dk.x = STABLE + 4.6; donkey.position.set(dk.x, 0, -1.2); donkey.rotation.y = Math.PI + 0.4; born = true; baby.visible = true;
        def.update.frozen = true;
        setTimeout(() => {
          fade("#0a0604", false, 2400); Sound.sfx("heal");
          s.say([{ ref: "Luke 2:6" }, { ref: "Luke 2:7" }], () => {
            s.sparkle(STABLE - 0.5, 1.2, "#fff2c8", 30, 1.2);
            s.lock(false); s.next();
            s.flash("The child is born. Walk on when you're ready.");
          });
        }, 600);
      }, 2000);
    }
    // once the child is born, keep Mary by the manger and the donkey resting
    const baseUpdate = def.update;
    def.update = (dt, s) => {
      if (born) { const keepX = dk.x; baseUpdate(dt, s); dk.x = keepX; donkey.position.set(keepX, 0, -1.2); maryN.c.group.position.set(STABLE - 1.7, 0, -1.3); return; }
      baseUpdate(dt, s);
    };
    const L4 = Story.make(def); L4.dbg = () => ({ stones, dk, doors, straws, thistles }); return L4;
  }

  // =====================================================================
  // Chapter 5 · "Good Tidings" (Luke 2:8-20). Play a young shepherd in the fields by night:
  // round up the lambs that have wandered off (carry them home on your shoulders), then
  // the angel of the Lord, the heavenly host, and the run to Bethlehem to find the child.
  // =====================================================================
  function lambMesh(big) {
    const g = new THREE.Group(), W = big ? "#e8e2d2" : "#f6f2e8", D = "#2a2420", bx = (...a) => B.box(g, ...a);
    bx(-3, 2.2, -2, 3, 6, 2, W); bx(-2.4, 5.6, -1.6, 2.2, 6.8, 1.6, W); bx(-3.4, 3, -1.4, -2.8, 5, 1.4, W);
    const head = new THREE.Group(); head.position.set(3 * V, 5 * V, 0); g.add(head);
    B.box(head, 0, -1, -1.2, 2.6, 1.8, 1.2, D); B.box(head, 0.2, 1.2, -1.3, 1.6, 2.2, 1.3, W);
    B.box(head, 0.4, 0.4, -2.2, 1.2, 1, -1.2, D); B.box(head, 0.4, 0.4, 1.2, 1.2, 1, 2.2, D);
    B.box(head, 1.6, 0.4, 1.2, 2.1, 0.9, 1.3, "#f8f8f8"); B.box(head, 1.6, 0.4, -1.3, 2.1, 0.9, -1.2, "#f8f8f8");
    g.legs = [];
    for (const [x, z] of [[-2, -1.2], [2, -1.2], [-2, 1.2], [2, 1.2]]) {
      const L = new THREE.Group(); L.position.set(x * V, 2.4 * V, z * V); g.add(L);
      B.box(L, -0.5, -2.4, -0.5, 0.5, 0, 0.5, D); g.legs.push(L);
    }
    g.head = head; g.scale.setScalar(big ? 1.25 : 0.95);
    return g;
  }
  function chapter5() {
    const FOLD0 = 2.2, FOLD1 = 7.4, FIRE = 11, ROAD = 66, TOWN = 100, STABLE = 136;
    const NIGHT = { sky: "#8a9ae0", ground: "#1a2238", hemi: 0.75, fill: "#ffc890", sun: "#9ab0ff", sunI: 0.45, dir: [8, 12, 8] };
    const GLORY = { sky: "#fff4d8", ground: "#6a5a40", hemi: 1.5, fill: "#fff0c8", sun: "#ffe8b0", sunI: 1.4, dir: [0, 14, 6] };
    const LOOK5 = {
      shep: { ...B.CAST.villager4, beard: null, robe: "#a8824e", sash: "#5a4026", headcloth: "#e8dcc0", band: "#7a5a30", skin: "#e0b890" },
      old: { ...B.CAST.villager3, robe: "#6a5a44", sash: "#4a3a2a", headcloth: "#cfc2a4", band: "#5a4632" },
      mid: { ...B.CAST.villager1, robe: "#7a6a50", sash: "#4a3a28", headcloth: "#b8a888", band: "#5a4a32" },
    };
    const LAMBS = [[19, 0, 2.2], [25.2, 1.6, 0.55], [35, 0, 3], [45.2, 2.4, 1.1], [55, 0, 3]];
    let scene = null, lambs = [], ewes = [], carried = null, folded = 0, phase = "lambs", t0 = 0, ask = prompter();
    let fire = null, angelN = null, ang = null, host = [], hostOn = 0, glory = null, gloryK = 0, kneelAll = false, swapped = 0, babyOn = false;
    let st = null, maryN = null, josephN = null, donkey = null, baas = [];
    const ROAD_LIGHT = { sky: "#8a9ae0", ground: "#1a2238", hemi: 0.8, fill: "#ffd8a8", sun: "#9ab0ff", sunI: 0.5, dir: [8, 12, 8] };
    function gloryLayer() {
      let el = document.getElementById("pr-glory");
      if (!el) {
        el = document.createElement("div"); el.id = "pr-glory";
        el.style.cssText = "position:absolute;inset:0;pointer-events:none;opacity:0;mix-blend-mode:screen;background:radial-gradient(ellipse at 50% 18%,rgba(255,240,190,.95),rgba(255,214,140,.45) 38%,rgba(255,200,120,0) 75%)";
        const fg = document.getElementById("st-fg"); fg.parentNode.insertBefore(el, fg.nextSibling);
      }
      return el;
    }
    function baa(i) {
      let el = baas[i];
      if (!el) { el = document.createElement("div"); el.className = "pr-baa"; el.textContent = "Baa!"; document.getElementById("story-screen").appendChild(el); baas[i] = el; }
      return el;
    }
    function result(title, sub, stars) {
      style(); const el = document.createElement("div"); el.className = "pr-result";
      el.innerHTML = `<b></b><div class="stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</div><span></span>`;
      el.querySelector("b").textContent = title; el.querySelector("span").textContent = sub;
      document.getElementById("story-screen").appendChild(el); setTimeout(() => el.remove(), 4200);
    }
    function fold(a) {
      // a ring of piled stones with a gap for a gate, and a few ewes already safe inside
      for (const [x0, x1, z0, z1] of [[FOLD0 - 0.4, FOLD1 + 0.4, -1.6, -1.1], [FOLD0 - 0.4, FOLD0, -1.1, 1.0], [FOLD1, FOLD1 + 0.4, -1.1, 1.0], [FOLD0 - 0.4, FOLD0 + 1.6, 1.0, 1.4], [FOLD1 - 1.6, FOLD1 + 0.4, 1.0, 1.4]]) {
        a.block(x0, 0, z0, x1, 0.75, z1, "rock", { cast: true });
      }
      for (const x of [FOLD0 + 1.7, FOLD1 - 1.7]) a.block(x - 0.08, 0, 1.1, x + 0.08, 1.1, 1.3, "", { color: "#4a3426" });
    }
    function campfire() {
      const g = new THREE.Group(); scene.add(g);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; B.box(g, Math.cos(a) * 4 - 1, 0, Math.sin(a) * 4 - 1, Math.cos(a) * 4 + 1, 1.4, Math.sin(a) * 4 + 1, "#5a5450"); }
      B.box(g, -3, 0, -0.6, 3, 1, 0.6, "#4a3020"); B.box(g, -0.6, 0, -3, 0.6, 1, 3, "#4a3020");
      g.flames = [B.box(g, -1.6, 1, -1, 1.6, 4, 1, "#ff9a3a", false), B.box(g, -0.9, 2, -0.6, 0.9, 6, 0.6, "#ffd06a", false)];
      g.glow = glowSprite(6, "255,170,80"); g.glow.position.set(0, 0.5, 0.2); g.add(g.glow);
      g.position.set(FIRE, 0, -0.6);
      return g;
    }
    const def = {
      n: "p5", label: "Prologue", title: "Good Tidings", place: "THE FIELDS OF BETHLEHEM", sub: "Shepherds keeping watch by night", scene: "night",
      light: NIGHT,
      length: 146, endX: STABLE - 4.6, startX: 9, camMin: 6, guide: false,
      zones: [{ x1: ROAD, scene: "night" }, { x0: ROAD, x1: TOWN, scene: "roadNight" }, { x0: TOWN, scene: "bethlehem" }],
      hero: { name: "Young shepherd", look: LOOK5.shep, fx: { run: 1.05 } },
      chapter: { book: "Luke", ch: 2, pages: [[8, 12], [13, 14], [15, 20]] },
      pagesHint: "Find the 3 pages of Luke 2 between the fields and Bethlehem.",
      intro: [{ ref: "Luke 2:8" }, { who: "Old shepherd", text: "The lambs have wandered off again. Bring them back to the fold before the night gets colder, lad." }],
      outro: [{ ref: "Luke 2:17" }, { ref: "Luke 2:18" }, { ref: "Luke 2:20" }],
      endGoal: "",
      nextLabel: "Continue the story",
      save: (got) => save(5, got),
      build(a) {
        scene = a.scene();
        fold(a);
        a.rock(16, 17.5, 1.3);
        a.rock(24.2, 26.4, 1.6);
        a.rock(29, 30.4, 2.6); a.page(29.7, 4.3);
        a.steps(39.6, 3, 0.8, 0.85, "rock");
        a.block(42.15, 0, -0.9, 47, 2.4, 0.9, "rock"); a.solid(42.15, 47, 2.4);
        a.rock(50, 51.4, 1.2);
        a.rock(60, 61.6, 1.8);
        // the road to Bethlehem
        a.rock(72, 73.4, 1.4);
        const v = village(a);
        v.wall(78, 79.4, 0.9);
        a.rock(83, 84.6, 2.4); a.page(83.8, 4.1);
        a.rock(90, 91.4, 1.6);
        // the town, asleep
        v.house(TOWN + 4, TOWN + 8, 2.4, { z0: -3.4, z1: -1.4, decor: true });
        a.steps(TOWN + 9.2, 3, 0.75, 0.9, "rock");
        v.house(TOWN + 12, TOWN + 16, 2.25); a.page(TOWN + 14, 3.8);
        v.olive(TOWN + 18, -2.4, 1.1);
        v.house(TOWN + 20, TOWN + 24, 2.8, { z0: -3.4, z1: -1.4, decor: true, vine: true });
        v.house(TOWN + 25, TOWN + 28, 2.0, { z0: -3.4, z1: -1.4, decor: true });
        st = buildStable(a, scene, STABLE);
      },
      people(a) {
        a.npc("villager3", FIRE - 1.5, "Old shepherd", ["Mind the little ones near the rocks. They climb like goats.", "Keep the fire in sight and you won't get lost."], { look: LOOK5.old, z: -1.2 });
        a.npc("villager1", FIRE + 1.6, "Shepherd", ["My brother says there are so many travellers in Bethlehem tonight, people are sleeping in the streets.", "Quiet night. Too quiet, if you ask me."], { look: LOOK5.mid, z: -1.0 });
        angelN = a.npc("villager1", FIRE + 0.4, "Angel", null, { look: LOOK.gabriel, z: -1.6 });
        maryN = a.npc("villager2", STABLE - 1.7, "Mary", null, { look: LOOK.mary, z: -1.3 });
        josephN = a.npc("villager1", STABLE + 1.7, "Joseph", null, { look: LOOK.joseph, z: -1.2 });
      },
      beats: [
        { gate: 62, goal: "Bring the lambs back to the fold (0 of 5)", blocked: "The lambs are still out in the fields.", run: () => {} },
        { auto: STABLE - 4.3, gate: STABLE - 4, goal: "Hurry to Bethlehem and find the child", blocked: "The child is here.", run: (s) => manger(s) },
      ],
      onStart(s) {
        scene = s.scene();
        if (!fire) fire = campfire();
        if (!lambs.length) {
          LAMBS.forEach(([x, y, r], i) => { const m = lambMesh(); scene.add(m); lambs.push({ m, home: x, y, r, i }); });
          for (const [x, z] of [[FOLD0 + 1, -0.6], [FOLD0 + 3.1, -0.2], [FOLD1 - 0.9, -0.7]]) { const m = lambMesh(true); m.position.set(x, 0, z); m.rotation.y = Math.random() * 2 - 1; scene.add(m); ewes.push(m); }
          donkey = donkeyMesh(false); donkey.position.set(STABLE + 4.4, 0, -1.4); donkey.rotation.y = Math.PI + 0.4; scene.add(donkey);
        }
        for (const L of lambs) Object.assign(L, { x: L.home, tx: L.home, state: "wild", hop: 0, vy: 0, yy: L.y, wait: Math.random() * 2, skit: 0, baaT: 2 + Math.random() * 4, phase: 0 });
        for (const L of lambs) { L.m.rotation.set(0, 0, 0); L.m.position.set(L.x, L.y, 0.2); }
        carried = null; folded = 0; phase = "lambs"; t0 = 0; swapped = 0; kneelAll = false; hostOn = 0; gloryK = 0; babyOn = false;
        if (ang) scene.remove(ang.shaft);
        ang = angel(angelN.c, scene, "255,236,190");
        if (!host.length) for (let i = 0; i < 18; i++) {
          const c = B.character(LOOK.gabriel); wings(c); const gl = glowSprite(4.5, "255,240,200"); gl.position.set(0, 1.2, -0.2); gl.material.opacity = 0.7; c.group.add(gl);
          c.group.rotation.y = (Math.random() - 0.5) * 0.6; scene.add(c.group);
          host.push({ c, ox: -15 + (i / 17) * 30 + (Math.random() - 0.5) * 1.5, y: 4.2 + (i % 3) * 1.6 + Math.random() * 0.8, z: -3.5 - (i % 4) * 1.4, ph: Math.random() * 6 });
        }
        host.forEach((h) => { h.c.group.visible = false; h.c.group.scale.setScalar(0.001); });
        // the stable is already quiet and lamplit when the shepherds arrive
        st.baby.visible = true; st.lamp.flame.visible = true; st.manger.hay.scale.y = 1.1;
        kneel(maryN.c, true); maryN.c.turn = 0.8;
        for (const n of [maryN, josephN]) n.c.group.visible = true;
        gloryLayer().style.opacity = "0"; relight(scene, NIGHT); backdrop("night");
        def.beats[1].auto = STABLE - 4.3;
        fade("#000", false, 10);
        for (const el of baas) if (el) el.hidden = true;
        style();
      },
      update(dt, s) {
        const p = s.player(), t = s.time(), h = s.hero();
        if (phase === "lambs" && !t0 && !s.busy()) t0 = t;
        // the fire flickers
        fire.flames[0].scale.y = 1 + Math.sin(t * 13) * 0.15; fire.flames[1].scale.y = 1 + Math.sin(t * 17 + 1) * 0.25;
        fire.glow.material.opacity = 0.7 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.05;
        // lambs: wander their patch, skitter away when you rush them, bleat
        lambs.forEach((L, i) => {
          if (L.state === "carried") {
            // held in both arms against the chest
            const f = Math.sin(h.group.rotation.y);
            L.m.position.set(p.x + f * 0.28, p.y + 1.02, 0.34 * Math.cos(h.group.rotation.y)); L.m.rotation.set(0, h.group.rotation.y, 0);
            L.m.legs.forEach((g) => (g.rotation.z = 0.9)); L.m.head.rotation.z = Math.sin(t * 3) * 0.2;
            h.arms.forEach((a) => (a.rotation.x = -1.1));
            baa(i).hidden = true;
            return;
          }
          const inFold = L.state === "fold", lo = inFold ? FOLD0 + 0.4 : L.home - L.r, hi = inFold ? FOLD1 - 0.4 : L.home + L.r;
          L.wait -= dt;
          if (L.wait <= 0) { L.tx = lo + Math.random() * (hi - lo); L.wait = 1.5 + Math.random() * 3; }
          if (!inFold && phase === "lambs") {
            const d = L.x - p.x;
            if (Math.abs(d) < 1.8 && Math.abs(p.vx) > 3.2 && L.skit <= 0) { L.tx = Math.max(lo, Math.min(hi, L.x + Math.sign(d || 1) * 1.6)); L.skit = 2.2; L.vy = 4; Sound.sfx("step"); }
          }
          L.skit -= dt;
          const dx = L.tx - L.x, sp = L.skit > 1.4 ? 3.6 : 1.2;
          const vx = Math.abs(dx) < 0.05 ? 0 : Math.sign(dx) * Math.min(sp, Math.abs(dx) * 3);
          L.x += vx * dt; L.phase += Math.abs(vx) * dt * 7;
          L.vy -= 22 * dt; L.yy = Math.max(L.state === "fold" ? 0 : L.y, L.yy + L.vy * dt); if (L.yy <= (inFold ? 0 : L.y)) L.vy = Math.abs(vx) > 0.5 && Math.random() < dt * 2 ? 3 : 0;
          L.m.position.set(L.x, L.yy, inFold ? -0.3 + (i % 3) * 0.3 : 0.25);
          L.m.rotation.y += ((vx < -0.05 ? Math.PI : vx > 0.05 ? 0 : L.m.rotation.y) - L.m.rotation.y) * Math.min(1, dt * 8);
          L.m.legs.forEach((g, k) => (g.rotation.z = Math.sin(L.phase + (k % 2 ? Math.PI : 0)) * 0.6 * Math.min(1, Math.abs(vx))));
          L.m.head.rotation.z = vx === 0 ? -0.35 + Math.sin(t * 2 + i) * 0.15 : 0;
          // a little "Baa!" now and then, so you can find them
          L.baaT -= dt; const el = baa(i);
          if (L.baaT <= 0 && !s.busy() && !inFold) { L.baaT = 3 + Math.random() * 4; el.hidden = false; el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); el.dataset.t = t; }
          if (!el.hidden) {
            if (t - (+el.dataset.t || 0) > 1.4 || s.busy()) el.hidden = true;
            const q = s.toScreen({ x: L.x + 0.2, y: L.yy + 1.0, z: 0.2 }); el.style.left = q.x + "px"; el.style.top = q.y + "px";
          }
        });
        // carrying: walk into the fold to set the lamb down
        if (carried && p.x > FOLD0 && p.x < FOLD1 && p.ground) {
          const L = carried; carried = null; L.state = "fold"; L.x = p.x; L.yy = 0.4; L.vy = 3; L.tx = p.x; folded++;
          Sound.sfx("chime"); s.sparkle(p.x, 1, "#fff2c8", 12);
          if (folded < lambs.length) { s.goal(`Bring the lambs back to the fold (${folded} of 5)`); s.flash(["One safe. Four still out there.", "Two home. Listen for the bleating.", "Three! The little ones love the high rocks.", "One more. Where's the last one?"][folded - 1]); }
          else lambsDone(s);
        }
        // the angel and the host
        if (ang) ang.update(dt, t);
        hostOn += ((phase === "host" ? 1 : 0) - hostOn) * Math.min(1, dt * (phase === "host" ? 1.2 : 0.7));
        host.forEach((hh, i) => {
          const sc = 0.62 * Math.min(1, Math.max(0, hostOn * 1.6 - (i % 6) * 0.1));
          hh.c.group.visible = sc > 0.01; hh.c.group.scale.setScalar(Math.max(0.001, sc));
          hh.c.group.position.set(FIRE + 2 + hh.ox, hh.y + Math.sin(t * 1.3 + hh.ph) * 0.15 + (phase === "gone" ? (1 - hostOn) * 6 : 0), hh.z);
        });
        gloryK += ((phase === "angel" ? 0.55 : phase === "host" ? 1 : 0) - gloryK) * Math.min(1, dt * 1.5);
        gloryLayer().style.opacity = gloryK.toFixed(3);
        // shepherds sore afraid: on their knees until they decide to go
        if (kneelAll) { kneel(h, true); for (const n of ["Old shepherd", "Shepherd"].map(s.npc)) if (n) kneel(n.c, true); }
        if (phase === "manger") ["Old shepherd", "Shepherd"].forEach((nm, i) => { const n = s.npc(nm); if (n) { n.c.group.position.set(STABLE - 4.5 - i * 1.15, 0, -0.9 + i * 0.5); n.vx = n.vy = 0; n.c.turn = 0.7; } });
        // the run: swap the painted world behind quick fades
        if (phase === "run" && swapped === 0 && p.x > ROAD) { swapped = 1; swap(s, "roadNight", "THE ROAD TO BETHLEHEM", "Running through the night"); }
        if (phase === "run" && swapped === 1 && p.x > TOWN) { swapped = 2; swap(s, "bethlehem", "BETHLEHEM", "The city of David"); }
        if (babyOn) st.babyGlow.material.opacity += (0.85 - st.babyGlow.material.opacity) * Math.min(1, dt);
        st.lamp.glow.material.opacity = 0.75 + Math.sin(t * 11) * 0.08; st.lamp.light.intensity = st.lamp.glow.material.opacity * 7; st.lamp.rotation.z = Math.sin(t * 1.3) * 0.04;
        ask.update(s, phase === "lambs" ? lambs.filter((L) => L.state === "wild" && !carried).map((L) => ({ x: L.x, y: L.yy, h: 1.0, label: "Pick up the lamb", act: () => pickUp(s, L) })) : []);
      },
    };
    function pickUp(s, L) {
      L.state = "carried"; carried = L; Sound.sfx("catch"); s.sparkle(L.x, L.yy + 0.5, "#ffffff", 8);
      s.flash(folded === 0 ? "Got it! Carry it back to the fold by the fire." : "Back to the fold, little one.");
    }
    function swap(s, scene_, a, b) {
      fade("#03050c", true, 350);
      setTimeout(() => { backdrop(scene_); relight(scene, ROAD_LIGHT); document.getElementById("st-loc-a").textContent = a; document.getElementById("st-loc-b").textContent = b; fade("#03050c", false, 700); }, 380);
    }
    function lambsDone(s) {
      phase = "angel"; s.lock(true); ask.hide && ask.hide();
      const secs = Math.round(s.time() - t0), stars = secs <= 75 ? 3 : secs <= 130 ? 2 : 1;
      s.goal("");
      result(stars === 3 ? "Quick as a sheepdog!" : "All safe in the fold", `5 lambs home in ${secs} seconds`, stars);
      setTimeout(() => {
        s.teleport(FIRE - 3.2); s.hero().turn = 0.6;
        s.say([{ who: "Old shepherd", text: "Well done, lad. Every one of them. Come, warm your hands." }], () => {
          // the angel of the Lord: a light first, then the angel himself
          ang.x = FIRE + 0.4; angelN.c.group.position.x = FIRE + 0.4; ang.target = 3.2; ang.glory = 1;
          relight(scene, GLORY); Sound.sfx("rumble");
          setTimeout(() => {
            kneelAll = true;
            s.say([{ ref: "Luke 2:9" }, { who: "Angel", ref: "Luke 2:10" }, { who: "Angel", ref: "Luke 2:11" }, { who: "Angel", ref: "Luke 2:12" }], () => {
              phase = "host"; Sound.sfx("heal");
              setTimeout(() => s.say([{ ref: "Luke 2:13" }, { ref: "Luke 2:14" }], () => {
                phase = "gone"; ang.target = 12; ang.glory = 0;
                setTimeout(() => {
                  relight(scene, NIGHT); kneelAll = false;
                  for (const n of ["Old shepherd", "Shepherd"].map(s.npc)) if (n) kneel(n.c, false);
                  kneel(s.hero(), false);
                  s.say([{ ref: "Luke 2:15" }, { who: "Old shepherd", text: "The flock will keep. Run, lad, run! We're right behind you." }], () => {
                    phase = "run"; s.join("Old shepherd"); s.join("Shepherd"); s.lock(false); s.next();
                    s.flash("Run to Bethlehem!");
                  });
                }, 2200);
              }), 1800);
            });
          }, 1600);
        });
      }, 1600);
    }
    function manger(s) {
      s.lock(true); phase = "manger"; babyOn = true; Sound.sfx("heal");
      s.teleport(STABLE - 3.3); s.hero().turn = 0.7;
      kneelAll = true;
      s.say([{ ref: "Luke 2:16" },
        { who: "Young shepherd", text: "An angel told us! A Saviour, Christ the Lord, wrapped in swaddling clothes, lying in a manger. And here he is." },
        { who: "Joseph", text: "Come close. You are welcome here." },
        { ref: "Luke 2:19" }], () => {
        s.sparkle(STABLE - 0.5, 1.2, "#fff2c8", 26, 1.2); s.lock(false); kneelAll = false; s.next();
      });
    }
    const L5 = Story.make(def); L5.dbg = () => ({ lambs, host, ang, scene, phase: () => phase }); return L5;
  }

  // =====================================================================
  // Chapter 6 · "A Light to Lighten the Gentiles" (Luke 2:22-38). Mary brings the child to the
  // temple with Joseph and an offering of two young pigeons. A song game with the Levites at
  // the gate, then Simeon takes the child in his arms, and Anna gives thanks.
  // (Luke 2:39 is left out here: in Matthew the wise men still come to Bethlehem first.)
  // =====================================================================
  function babyMesh() {
    const g = new THREE.Group(), bb = (...q) => B.box(g, ...q);
    bb(-3.2, 0, -1.6, 2.4, 2.6, 1.6, "#f6efe0"); bb(-3.0, 0.6, -1.7, 2.2, 1.2, 1.7, "#e6dcc6");
    bb(2.2, 0.1, -1.7, 5.4, 3.2, 1.7, "#f4d4b2"); bb(2.4, 2.4, -1.8, 5.5, 3.4, 1.8, "#6e4a34"); bb(4.0, 1.6, 1.7, 4.6, 2.1, 1.8, "#141414");
    return g;
  }
  function cageMesh() {
    const g = new THREE.Group(), bx = (...q) => B.box(g, ...q);
    bx(-2.4, 0, -1.6, 2.4, 0.5, 1.6, "#8a6238"); bx(-2.4, 3.4, -1.6, 2.4, 3.8, 1.6, "#8a6238");
    for (const x of [-2.3, -1.15, 0, 1.15, 2.1]) { bx(x, 0.5, 1.4, x + 0.2, 3.4, 1.6, "#a87a48"); bx(x, 0.5, -1.6, x + 0.2, 3.4, -1.4, "#a87a48"); }
    for (const x of [-1.2, 1.0]) { bx(x - 0.8, 0.5, -0.6, x + 0.8, 1.8, 0.6, "#c8c4bc"); bx(x + 0.5, 1.4, -0.4, x + 1.2, 2.2, 0.4, "#b8b4ae"); bx(x + 1.2, 1.7, -0.15, x + 1.5, 1.9, 0.15, "#d89a50"); }
    bx(-0.4, 3.8, -0.2, 0.4, 4.6, 0.2, "#6a4a2e");
    return g;
  }
  function chapter6() {
    const SELLER = 12, STEPS = 20, GATE = 42, SIMEON_AT = 62, PRIEST = 102;
    const DAY = { sky: "#fff4e0", ground: "#8a7a6a", hemi: 1.25, fill: "#fff0dc", sun: "#ffe0b0", sunI: 1.7, dir: [-9, 12, 8] };
    const LOOK6 = {
      simeon: { ...B.CAST.villager3, hair: "#e8e4dc", beard: "#f0ece4", robe: "#d8ccb0", sash: "#6a7aa0", sashStyle: "belt", brow: "#d8d4cc" },
      anna: { ...B.CAST.villager2, hair: "#c8c4bc", robe: "#5a4a6a", shawl: "#3a3048", headcloth: "#d8d0c4", skin: "#e0c0a0" },
      levite: { ...B.CAST.villager1, robe: "#f4f0e6", trim: "#d8c8a0", sash: "#3a5a9a", sashStyle: "stepped", headcloth: "#f4f0e6", band: "#3a5a9a" },
      priest: { ...B.CAST.villager3, hair: "#3a2a1e", beard: "#3a2a1e", robe: "#f8f6f0", sash: "#8a2a4a", sashStyle: "stepped", headcloth: "#f8f6f0", band: "#d8b84a" },
      seller: { ...B.CAST.villager1, robe: "#8a5a3a", sash: "#c89a40", headcloth: "#b89a70" },
      pilgrimA: { ...B.CAST.villager4, robe: "#6a7a5a", headcloth: "#d8c8a8" }, pilgrimB: { ...B.CAST.villager2, robe: "#9a5a4a", shawl: "#7a3a2a" },
      pilgrimC: { ...B.CAST.villager1, robe: "#4a5a7a", headcloth: "#c8b898" },
    };
    // Psalm 122:1-2 (KJV) and Psalm 121:1-2, sung on the way up (the Psalms of degrees)
    const SONG = [
      "I was glad when they said unto me,", "Let us go into the house of the LORD.",
      "Our feet shall stand within thy gates, O Jerusalem.", "I will lift up mine eyes unto the hills, from whence cometh my help.",
    ];
    let scene = null, baby = null, cage = null, crowd = [], game = null, el = null, held = "mary";
    function ui() {
      if (el) return el;
      style();
      const st = document.createElement("style");
      st.textContent = `.pr-song{position:absolute;left:50%;top:64px;transform:translateX(-50%);z-index:7;width:520px;padding:10px 16px 10px;text-align:center;display:block;color:#f3e6c8;pointer-events:none}
        .pr-song[hidden]{display:none}.pr-song .lbl{font:700 15px/1 Cinzel,serif;color:#f0c75e;letter-spacing:2px}.pr-song .row{display:flex;justify-content:center;gap:10px;margin:12px 0 8px}
        .pr-song .k{width:46px;height:46px;border-radius:10px;background:rgba(20,14,16,.65);border:2px solid rgba(240,199,94,.35);font:700 24px/42px system-ui;color:#e9d8b4;transition:transform .12s,background .12s}
        .pr-song .k.lit{background:#f0c75e;color:#2a1a0a;transform:scale(1.12);border-color:#fff2c0}.pr-song .k.ok{background:#6a9a4a;color:#fff}.pr-song .k.bad{background:#b04a3a;color:#fff}
        .pr-song .line{font:italic 17px/1.35 Georgia,serif;text-align:center}.pr-song .line:empty{display:none}.pr-song .hint{font-size:14px;color:#e9d8b4;margin-top:4px;text-align:center}`;
      document.head.appendChild(st);
      el = document.createElement("div"); el.className = "panel pr-song"; el.hidden = true;
      el.innerHTML = `<div class="lbl">A SONG OF DEGREES</div><div class="row"></div><div class="line"></div><div class="hint"></div>`;
      document.getElementById("story-screen").appendChild(el);
      return el;
    }
    const ARROW = { up: "↑", down: "↓", left: "←", right: "→" }, DIRS = ["up", "down", "left", "right"];
    function startSong(s, done) {
      s.lock(true); const u = ui(); u.hidden = false;
      game = { round: 0, lens: [3, 4, 5, 6], seq: [], i: 0, mode: "show", t: 0, miss: 0, done };
      newRound(); u.querySelector(".line").textContent = "";
    }
    function newRound() {
      const g = game, n = g.lens[g.round];
      while (g.seq.length < n) g.seq.push(DIRS[Math.floor(Math.random() * 4)]);
      g.i = 0; g.mode = "show"; g.t = -0.6;
      const row = el.querySelector(".row"); row.innerHTML = g.seq.map(() => `<div class="k">·</div>`).join("");
      el.querySelector(".hint").textContent = "Listen to the Levites...";
    }
    function updateSong(dt, s) {
      const g = game; if (!g) return;
      const keys = [...el.querySelectorAll(".k")];
      g.t += dt;
      if (g.mode === "show") {
        const step = Math.floor(g.t / 0.62), within = g.t - step * 0.62;
        keys.forEach((k, i) => { k.classList.toggle("lit", i === step && within < 0.45); k.textContent = i <= step && g.t > 0 ? ARROW[g.seq[i]] : "·"; });
        if (g.t > 0 && within < dt && step < g.seq.length) { Sound.sfx("chime"); singers(0.6); }
        if (step >= g.seq.length) { g.mode = "play"; g.i = 0; keys.forEach((k) => { k.textContent = "·"; k.classList.remove("lit"); }); el.querySelector(".hint").textContent = "Now you: sing it back with the d-pad or arrow keys"; }
        return;
      }
      if (g.mode === "wait") { if (g.t > 0.9) { if (g.round >= g.lens.length) finishSong(s); else newRound(); } return; }
      for (const d of DIRS) if (Input.pressed(d)) {
        const k = keys[g.i];
        if (d === g.seq[g.i]) { k.textContent = ARROW[d]; k.classList.add("ok"); Sound.sfx("select"); g.i++; s.hero().arms[1].rotation.x = -2.4; }
        else { k.textContent = ARROW[d]; k.classList.add("bad"); Sound.sfx("denied"); g.miss++; g.mode = "wait"; g.t = 0; el.querySelector(".hint").textContent = "Not quite. Listen again..."; setTimeout(() => keys.forEach((x) => x.classList.remove("ok", "bad")), 600); return; }
        if (g.i >= g.seq.length) {
          el.querySelector(".line").textContent = SONG[g.round]; Sound.sfx("heal"); singers(1);
          g.round++; g.mode = "wait"; g.t = 0; el.querySelector(".hint").textContent = g.round < g.lens.length ? "Beautiful. Next verse..." : "";
        }
        break;
      }
      Input.pressed("jump"); Input.pressed("act");
    }
    function finishSong(s) {
      const g = game; game = null; el.hidden = true;
      const stars = g.miss === 0 ? 3 : g.miss <= 2 ? 2 : 1;
      const r = document.createElement("div"); r.className = "pr-result";
      r.innerHTML = `<b>${g.miss === 0 ? "Sung without a slip!" : "A joyful noise"}</b><div class="stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</div><span></span>`;
      r.querySelector("span").textContent = "Psalms 122 and 121"; document.getElementById("story-screen").appendChild(r); setTimeout(() => r.remove(), 3800);
      setTimeout(() => { s.lock(false); g.done(); }, 1200);
    }
    function singers(k) { for (const n of ["Levite", "Levite singer"]) { const L = def._story && def._story.npc(n); if (L) L.hop = 0.6 * k; } }
    const def = {
      n: "p6", label: "Prologue", title: "A Light to the Gentiles", place: "THE TEMPLE", sub: "Jerusalem, forty days later", scene: "temple",
      light: DAY,
      length: 112, endX: PRIEST + 3.5, startX: 4, guide: false,
      hero: { name: "Mary", look: LOOK.mary },
      startFollowers: ["Joseph"],
      chapter: { book: "Luke", ch: 2, pages: [[22, 24], [25, 32], [33, 38]] },
      pagesHint: "Find the 3 pages of Luke 2 in the temple courts.",
      intro: [{ ref: "Luke 2:22" }, { who: "Joseph", text: "Here we are, Mary. We'll need an offering first. Two young pigeons, as the law says." }],
      outro: [{ who: "Mary", text: "Simeon... and Anna... I will keep every word of this in my heart." }],
      endGoal: "",
      nextLabel: "Continue the story",
      save: (got) => save(6, got),
      build(a) {
        scene = a.scene();
        const v = village(a);
        v.awning(SELLER - 1.6, SELLER + 1.6);
        a.crate(SELLER + 2.2, 0, 1.0);
        a.page(SELLER + 2.7, 2.4);
        // the great southern stairway up to the gates, in white limestone
        for (let i = 0; i < 4; i++) { const x0 = STEPS + i * 2.2, top = (i + 1) * 0.76; a.block(x0, 0, -2.8, x0 + 2.2, top, 0.9, "lime"); a.solid(x0, x0 + 2.2, top); }
        a.block(STEPS + 8.8, 0, -2.8, GATE + 30, 3.04, 0.9, "lime"); a.solid(STEPS + 8.8, GATE + 30, 3.04);
        // the gate: two towers and a lintel the path passes beneath
        a.block(GATE - 1.2, 3.04, -4.6, GATE - 0.4, 8.2, -2.8, "lime"); a.block(GATE + 2.4, 3.04, -4.6, GATE + 3.2, 8.2, -2.8, "lime");
        a.block(GATE - 1.4, 7.2, -4.8, GATE + 3.4, 8.4, -2.6, "lime");
        a.block(GATE - 0.4, 3.04, -4.6, GATE + 2.4, 7.2, -4.5, "", { color: "#2a2018", cast: false }); a.block(GATE - 3, 0, -4.8, GATE + 30, 3.04, -2.8, "lime");
        // the court: a colonnade along the back, a raised walk and a page high on a column base
        for (let x = GATE + 6; x < GATE + 30; x += 2.6) { a.block(x - 0.3, 3.04, -4.4, x + 0.3, 8.4, -3.8, "lime"); a.block(x - 0.45, 3.04, -4.5, x + 0.45, 3.4, -3.7, "lime"); }
        a.block(GATE + 5, 8.4, -4.8, GATE + 30, 8.9, -3.4, "lime");
        a.block(GATE + 12, 3.04, -0.9, GATE + 14.2, 4.3, 0.9, "lime"); a.solid(GATE + 12, GATE + 14.2, 4.3); a.page(GATE + 13.1, 6.1);
        // down into the inner court and the altar rise, where the priest receives offerings
        for (let i = 0; i < 3; i++) { const x0 = GATE + 30 + i * 1.1, top = 3.04 - (i + 1) * 0.38; a.block(x0, 0, -2.8, x0 + 1.1, top, 0.9, "lime"); a.solid(x0, x0 + 1.1, top); }
        a.block(GATE + 33.3, 0, -2.8, 112, 1.52, 0.9, "lime"); a.solid(GATE + 33.3, 112, 1.52);
        a.block(PRIEST + 1.2, 1.52, -3.6, PRIEST + 5.4, 3.2, -1.6, "lime"); a.block(PRIEST + 1.4, 3.2, -3.4, PRIEST + 5.2, 3.6, -1.8, "", { color: "#8a6a4a" });
        a.page(PRIEST - 6, 3.3);
      },
      people(a) {
        a.npc("villager1", 2.2, "Joseph", null, { look: LOOK.joseph });
        a.npc("villager1", SELLER, "Dove seller", null, { look: LOOK6.seller, z: -1.2 });
        a.npc("villager1", GATE - 2.4, "Levite", null, { look: LOOK6.levite, z: -1.1, y: 3.04 });
        a.npc("villager1", GATE + 4.4, "Levite singer", null, { look: LOOK6.levite, z: -1.2, y: 3.04 });
        a.npc("villager3", GATE + 24, "Simeon", null, { look: LOOK6.simeon, z: -0.8, y: 3.04 });
        a.npc("villager2", GATE + 28.5, "Anna", null, { look: LOOK6.anna, z: -1.4, y: 3.04, sitting: true });
        a.npc("villager3", PRIEST + 2.4, "Priest", null, { look: LOOK6.priest, z: -1.0 });
      },
      beats: [
        { npc: "Dove seller", prompt: "Buy two young pigeons", gate: SELLER + 0.8, goal: "Buy an offering from the dove seller", blocked: "First, the offering.",
          run: (s) => s.say([{ who: "Dove seller", text: "Two young pigeons for the offering? These two are calm ones. Mind the cage, they peck." },
            { who: "Joseph", text: "I'll carry them." }], () => { held = "joseph"; Sound.sfx("catch"); s.next(); s.flash("Climb the steps to the temple gate."); }) },
        { auto: GATE - 1.6, gate: GATE - 1.0, goal: "Go up to the temple gate", blocked: "The Levites are singing at the gate.",
          run: (s) => s.say([{ who: "Levite", text: "Pilgrims! Sing the songs of degrees with us as you go up. Listen, then sing it back." }], () => startSong(s, () => { s.next(); s.flash("Enter the court of the temple."); })) },
        { auto: SIMEON_AT, gate: SIMEON_AT + 0.6, goal: "Cross the court", blocked: "", run: (s) => simeon(s) },
        { npc: "Priest", prompt: "Give the offering", gate: PRIEST + 0.6, goal: "Bring the offering to the priest", blocked: "The priest is waiting for the offering.",
          run: (s) => s.say([{ ref: "Luke 2:23" }, { ref: "Luke 2:24" }], () => { held = "none"; s.sparkle(PRIEST + 2.4, 2.6, "#fff2c8", 18); Sound.sfx("heal"); s.next(); }) },
      ],
      onStart(s) {
        scene = s.scene(); def._story = s;
        if (!baby) { baby = babyMesh(); baby.scale.setScalar(0.9); cage = cageMesh(); }
        held = "mary"; game = null; if (el) el.hidden = true;
        relight(scene, DAY); backdrop("temple");
        // pilgrims coming and going in the back lane of the court
        for (const c of crowd) scene.remove(c.c.group);
        crowd = [];
        [["pilgrimA", 8, 1], ["pilgrimB", 30, -1], ["pilgrimC", 55, 1], ["pilgrimA", 74, -1], ["pilgrimB", 90, 1], ["pilgrimC", 18, -1]].forEach(([k, x, d], i) => {
          const c = B.character(LOOK6[k]); scene.add(c.group); crowd.push({ c, x, d, sp: 0.9 + (i % 3) * 0.25, ph: i * 1.3 });
        });
        fade("#000", false, 10);
      },
      update(dt, s) {
        const t = s.time(), h = s.hero();
        // who holds the child (and who carries the cage)
        const sim = s.npc("Simeon"), jo = s.npc("Joseph");
        if (held === "simeon" && sim) { if (baby.parent !== sim.c.group) sim.c.group.add(baby); }
        else if (baby.parent !== h.group) h.group.add(baby);
        baby.position.set(0.04, 1.06, 0.3); baby.rotation.set(0, Math.PI / 2 - 0.2, 0.15);
        if (held !== "simeon") h.arms.forEach((a, i) => { a.rotation.x = -1.15; a.rotation.z = (i ? 0.35 : -0.35); });
        if (jo) { if (held === "joseph" || held === "simeon") { if (cage.parent !== jo.c.group) jo.c.group.add(cage); cage.visible = true; } else cage.visible = held !== "none" && false; }
        cage.position.set(0.32, 0.72, 0.18); cage.scale.setScalar(0.85);
        // the crowd drifts along the colonnade, on the level of the ground they stand on
        for (const p of crowd) {
          p.x += p.d * p.sp * dt; if (p.x > 110) p.d = -1; if (p.x < 2) p.d = 1;
          const y = p.x < STEPS ? 0 : p.x < STEPS + 8.8 ? Math.min(3.04, Math.ceil((p.x - STEPS) / 2.2) * 0.76) : p.x < GATE + 30 ? 3.04 : p.x < GATE + 33.3 ? 3.04 - Math.ceil((p.x - GATE - 30) / 1.1) * 0.38 : 1.52;
          p.c.group.position.set(p.x, y, -2.1); p.c.turn = p.d * 1.2;
          Blocky.animate(p.c, { speed: 0.35, dt, t: t + p.ph });
        }
        updateSong(dt, s);
      },
    };
    function simeon(s) {
      s.lock(true);
      s.say([{ ref: "Luke 2:25" }, { ref: "Luke 2:26" }, { ref: "Luke 2:27" }], () => {
        s.walkTo("Simeon", s.player().x + 1.3, () => {
          held = "simeon"; s.pose("Simeon", "cradle", 1, 0.5); Sound.sfx("heal"); s.sparkle(s.player().x + 1.3, 2.2, "#fff2c8", 18);
          s.say([{ ref: "Luke 2:28" }, { who: "Simeon", ref: "Luke 2:29" }, { who: "Simeon", ref: "Luke 2:30" }, { who: "Simeon", ref: "Luke 2:31" }, { who: "Simeon", ref: "Luke 2:32" },
            { ref: "Luke 2:33" }, { ref: "Luke 2:34" }, { who: "Simeon", ref: "Luke 2:35" }], () => {
            held = "joseph"; s.pose("Simeon", "cradle", 0, 0.5);
            const ax = s.player().x + 2.6;
            s.pose("Anna", "kneel", 0, 0.6);
            s.walkTo("Anna", ax, () => {
              s.say([{ ref: "Luke 2:36" }, { ref: "Luke 2:37" }, { ref: "Luke 2:38" }], () => {
                s.pose("Anna", "joy", 0.6, 0.5); setTimeout(() => s.pose("Anna", "joy", 0, 0.5), 1600);
                s.lock(false); s.next(); s.flash("Bring the offering to the priest.");
              });
            }, 2.2);
          });
        }, 2.0);
      });
    }
    const L6 = Story.make(def); L6.dbg = () => ({ scene, baby, held: () => held, game: () => game }); return L6;
  }

  // =====================================================================
  // Chapter 7 · "Exceeding Great Joy" (Matthew 2:1-12). Play the youngest of the wise men.
  // Ask in Jerusalem where the King is born, stand before Herod and his scribes, then follow
  // the star by night to the house in Bethlehem and present gold, frankincense and myrrh.
  // Accuracy: Matthew gives no number or names, and calls them wise men, not kings (so no
  // crowns). Three are shown for the three gifts. The star appears only in this chapter.
  // =====================================================================
  function camelMesh() {
    const g = new THREE.Group(), C = "#c8a070", D = "#8a6a44", bx = (...a) => B.box(g, ...a);
    bx(-6, 9, -2.6, 6, 15, 2.6, C); bx(-2.6, 15, -2.2, 2.2, 18, 2.2, C);                     // body and hump
    bx(-6.5, 13, -2.8, 6.5, 15.4, 2.8, "#8a2a3a"); bx(-6.5, 12.6, -2.9, 6.5, 13.2, 2.9, "#d8b04a");   // saddle cloth
    const neck = new THREE.Group(); neck.position.set(5.5 * V, 13 * V, 0); g.add(neck);
    B.box(neck, 0, 0, -1.4, 2.6, 9, 1.4, C); B.box(neck, 1, 7.6, -1.6, 6.4, 10.6, 1.6, C); B.box(neck, 5.6, 8.2, -1.2, 6.8, 9.6, 1.2, D);
    B.box(neck, 3.6, 9.4, 1.6, 4.4, 10.2, 1.7, "#141414"); B.box(neck, 3.6, 9.4, -1.7, 4.4, 10.2, -1.6, "#141414");
    g.legs = [];
    for (const [x, z] of [[-4.5, -1.6], [4.2, -1.6], [-4.5, 1.6], [4.2, 1.6]]) { const L = new THREE.Group(); L.position.set(x * V, 9.5 * V, z * V); g.add(L); B.box(L, -0.7, -9.5, -0.7, 0.7, 0, 0.7, D); g.legs.push(L); }
    g.neck = neck; g.scale.setScalar(1.1);
    return g;
  }
  function giftMesh(kind) {
    const g = new THREE.Group(), bx = (...a) => B.box(g, ...a);
    if (kind === "gold") { bx(-2, 0, -1.4, 2, 1.8, 1.4, "#8a5a2a"); bx(-2.1, 1.8, -1.5, 2.1, 2.6, 1.5, "#d8a838"); bx(-0.4, 0.8, 1.4, 0.4, 1.6, 1.5, "#f0d060"); g.lid = bx(-1.6, 2.6, -1.0, 1.6, 3.4, 1.0, "#f0c848"); }
    else if (kind === "frankincense") { bx(-1.3, 0, -1.3, 1.3, 2.4, 1.3, "#e8e0d0"); bx(-1.5, 2.4, -1.5, 1.5, 2.8, 1.5, "#c8a050"); bx(-0.5, 2.8, -0.5, 0.5, 3.8, 0.5, "#c8a050"); g.lid = bx(-0.2, 3.8, -0.2, 0.2, 4.4, 0.2, "#d8c070"); }
    else { bx(-1, 0, -1, 1, 3.6, 1, "#5a3a5a"); bx(-0.6, 3.6, -0.6, 0.6, 4.4, 0.6, "#3a2a3a"); bx(-1.1, 1.2, -1.1, 1.1, 1.6, 1.1, "#d8a838"); g.lid = bx(-0.7, 4.4, -0.7, 0.7, 4.8, 0.7, "#d8a838"); }
    return g;
  }
  function starMesh() {
    const g = new THREE.Group();
    const core = glowSprite(2.2, "255,250,235"); core.material.opacity = 1; g.add(core);
    const halo = glowSprite(7, "255,230,170"); halo.material.opacity = 0.6; g.add(halo);
    for (const [w, h, r] of [[0.12, 3.6, 0], [3.6, 0.12, 0], [0.08, 2.2, Math.PI / 4], [0.08, 2.2, -Math.PI / 4]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: "#fff6dc", transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.rotation.z = r; g.add(m);
    }
    g.core = core; g.halo = halo;
    return g;
  }
  function chapter7() {
    const ASK = 12, GUARD = 30, HEROD = 42, NIGHT_AT = 50, TOWN = 104, HOUSE = 132;
    const DUSK = { sky: "#ffd8c0", ground: "#5a4a50", hemi: 1.1, fill: "#ffd0b0", sun: "#ff9a60", sunI: 1.4, dir: [-9, 10, 8] };
    const NIGHT = { sky: "#8a9ae0", ground: "#1a2238", hemi: 0.85, fill: "#ffd8a8", sun: "#9ab0ff", sunI: 0.5, dir: [8, 12, 8] };
    const LOOK7 = {
      young: { skin: "#c89870", hair: "#2a1a10", beard: null, robe: "#2f4f8e", trim: "#e0b850", sash: "#e0b850", sashStyle: "stepped", headcloth: "#efe2c0", band: "#d8a838", brow: "#2a1a10" },
      middle: { skin: "#a87a58", hair: "#1a120c", beard: "#1a120c", robe: "#7a2a3a", trim: "#e0b850", sash: "#d8a838", sashStyle: "belt", headcloth: "#d8c8a0", band: "#7a2a3a" },
      elder: { skin: "#e0b890", hair: "#e8e4dc", beard: "#f0ece4", robe: "#2a6a4a", trim: "#e0b850", sash: "#d8a838", sashStyle: "stepped", headcloth: "#f4f0e6", band: "#2a6a4a", brow: "#d8d4cc" },
      herod: { ...B.CAST.villager3, hair: "#3a2a1e", beard: "#3a2a1e", robe: "#6a1a4a", trim: "#d8a838", sash: "#d8a838", sashStyle: "stepped", headcloth: null },
      scribe: { ...B.CAST.villager3, robe: "#e8e0cc", sash: "#3a5a9a", headcloth: "#f0e8d8", band: "#3a5a9a" },
      guard: { ...B.CAST.villager4, robe: "#5a4a3a", sash: "#2a2018", headcloth: "#8a7a5a" },
      merchant: { ...B.CAST.villager1, robe: "#9a6a3a", headcloth: "#e0d0b0" }, woman: { ...B.CAST.villager2, robe: "#5a6a8a", shawl: "#3a4a6a" },
      mary: { ...LOOK.mary },
    };
    let myrrhWait = null, scene = null, star = null, beam = null, camel = null, cam = null, phase = "town", near = 0, total = 0, sx = 0, wait = 0, gifts = [], child = null, house = null, asked = 0;
    function beamMesh() {
      const cv = document.createElement("canvas"); cv.width = 64; cv.height = 256; const g = cv.getContext("2d");
      const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, "rgba(255,240,200,0)"); gr.addColorStop(0.5, "rgba(255,244,214,1)"); gr.addColorStop(1, "rgba(255,240,200,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
      const f = g.createLinearGradient(0, 0, 0, 256); f.addColorStop(0, "rgba(0,0,0,.9)"); f.addColorStop(1, "rgba(0,0,0,.15)");
      g.globalCompositeOperation = "destination-in"; g.fillStyle = f; g.fillRect(0, 0, 64, 256);
      return new THREE.Mesh(new THREE.PlaneGeometry(2.6, 9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    }
    function hud() {
      let el = document.getElementById("pr-starhud");
      if (!el) {
        style(); el = document.createElement("div"); el.id = "pr-starhud"; el.className = "pr-jar";
        el.style.cssText = "position:absolute;left:50%;top:96px;transform:translateX(-50%);z-index:6;pointer-events:none;text-align:center;color:#f3e6c8;font:600 14px/1.2 Nunito,system-ui,sans-serif;text-shadow:0 2px 4px rgba(0,0,0,.8)";
        el.innerHTML = `<div>Follow the star</div><div style="width:200px;height:8px;border-radius:4px;background:rgba(20,14,16,.7);margin:6px auto 0;overflow:hidden"><i style="display:block;height:100%;width:0;background:linear-gradient(90deg,#f0c75e,#fff2c0)"></i></div>`;
        document.getElementById("story-screen").appendChild(el);
      }
      return el;
    }
    function buildHouse(a) {
      // a limestone house with its front open to us: Mary sits inside with the young child
      const M = PIX.mats(), bx = (...q) => PIX.box(scene, ...q), H = HOUSE;
      const lime = M.lime;
      bx(H - 4, 0, -4.2, H + 4, 4.4, -3.8, lime); bx(H - 4.3, 0, -3.8, H - 3.9, 4.4, -0.6, lime); bx(H + 3.9, 0, -3.8, H + 4.3, 4.4, -0.6, lime);
      bx(H - 4.5, 4.4, -4.4, H + 4.5, 4.9, -0.3, M.woodLt); bx(H - 4.6, 4.9, -4.5, H + 4.6, 5.1, -0.2, lime);
      bx(H - 3.9, 0.01, -3.8, H + 3.9, 0.07, -0.6, M.floor, { cast: false });
      bx(H + 1.6, 0, -3.7, H + 3.4, 0.5, -2.4, M.crate); bx(H - 3.6, 0, -3.7, H - 2.6, 0.9, -3.0, M.clay);
      const lamp = glowSprite(4, "255,190,110"); lamp.material.opacity = 0.8; lamp.position.set(H - 1.5, 2.6, -3.3); scene.add(lamp);
      a.block(H - 1.7, 2.4, -3.75, H - 1.3, 2.6, -3.6, "", { color: "#a8603a" });
    }
    const def = {
      n: "p7", label: "Prologue", title: "Exceeding Great Joy", place: "JERUSALEM", sub: "Wise men from the east", scene: "jerusalem",
      light: DUSK,
      length: 142, endX: HOUSE + 6, startX: 4, guide: false,
      zones: [{ x1: NIGHT_AT + 1, scene: "jerusalem" }, { x0: NIGHT_AT + 1, x1: TOWN, scene: "roadNight" }, { x0: TOWN, scene: "bethlehem" }],
      hero: { name: "Young magus", look: LOOK7.young },
      startFollowers: ["Elder magus", "Magus"],
      chapter: { book: "Matthew", ch: 2, pages: [[1, 2], [3, 8], [9, 12]] },
      pagesHint: "Find the 3 pages of Matthew 2 on the way to the child.",
      intro: [{ ref: "Matthew 2:1" }, { who: "Elder magus", text: "Jerusalem. Surely the people here will know where the King has been born." }],
      outro: [{ ref: "Matthew 2:12" }],
      endGoal: "Depart into your own country another way",
      nextLabel: "Continue the story",
      save: (got) => save(7, got),
      build(a) {
        scene = a.scene();
        const v = village(a);
        v.awning(ASK - 1.6, ASK + 1.6); v.crates(ASK + 3);
        a.page(ASK + 3.6, 3.4);
        v.house(18, 22, 2.4, { z0: -3.4, z1: -1.4, decor: true, vine: true }); v.house(23, 27, 3.2, { z0: -3.6, z1: -1.4, decor: true });
        // Herod's palace front: a stair, columns and a dais
        a.steps(HEROD - 6, 3, 0.5, 1.0, "lime");
        a.block(HEROD - 3, 0, -2.2, HEROD + 5, 1.5, 0.9, "lime"); a.solid(HEROD - 3, HEROD + 5, 1.5);
        for (const x of [HEROD - 2.4, HEROD + 0.2, HEROD + 2.8, HEROD + 4.6]) a.block(x - 0.3, 1.5, -3.6, x + 0.3, 6.4, -3.0, "lime");
        a.block(HEROD - 3, 6.4, -4, HEROD + 5.2, 7, -2.6, "lime"); a.block(HEROD - 3, 1.5, -4.1, HEROD + 5.2, 6.4, -3.9, "", { color: "#6a1a4a" });
        a.block(HEROD + 5, 0, -0.9, HEROD + 6, 1.0, 0.9, "lime"); a.solid(HEROD + 5, HEROD + 6, 1.0);
        // the night road south to Bethlehem: hills, a dry wadi wall and terraces
        a.rock(58, 59.6, 1.4); a.rock(66, 67.2, 2.2); a.page(66.6, 4.0);
        a.rock(74, 76, 1.6); v.wall(82, 83.4, 1.0); a.rock(88, 89.4, 2.4); a.rock(89.4, 90.6, 1.4);
        a.rock(96, 97.4, 1.2);
        // Bethlehem: a few houses, then the house where the child is
        v.house(TOWN + 4, TOWN + 8, 2.6, { z0: -3.4, z1: -1.4, decor: true });
        v.house(TOWN + 10, TOWN + 13.5, 2.2); a.page(TOWN + 11.8, 3.9);
        v.olive(TOWN + 16, -2.4, 1.1); v.house(TOWN + 19, TOWN + 23, 2.8, { z0: -3.4, z1: -1.4, decor: true });
        buildHouse(a);
      },
      people(a) {
        a.npc("villager1", 1.4, "Elder magus", null, { look: LOOK7.elder });
        a.npc("villager1", 0.2, "Magus", null, { look: LOOK7.middle });
        a.npc("villager1", ASK, "Merchant", null, { look: LOOK7.merchant, z: -1.2 });
        a.npc("villager2", 20, "Woman", ["The King of the Jews? Hush! Herod is king here, and he doesn't like rivals.", "Strangers asking about a new king... the whole city is talking about you."], { look: LOOK7.woman, z: -1.0 });
        a.npc("villager4", GUARD, "Guard", null, { look: LOOK7.guard, z: -1.1 });
        a.npc("villager3", HEROD + 1, "Herod", null, { look: LOOK7.herod, z: -1.6, y: 1.5 });
        a.npc("villager3", HEROD + 3.2, "Scribe", null, { look: LOOK7.scribe, z: -1.4, y: 1.5 });
        a.npc("villager2", HOUSE - 0.6, "Mary", null, { look: LOOK7.mary, z: -2.6, sitting: true });
      },
      beats: [
        { npc: "Merchant", prompt: "Ask about the King", gate: ASK + 0.8, goal: "Ask where the King of the Jews is born", blocked: "Ask someone first.",
          run: (s) => s.say([{ who: "Young magus", ref: "Matthew 2:2" },
            { who: "Merchant", text: "Born King of the Jews?! Keep your voice down, friend. If the palace hears that, there'll be trouble." }, { ref: "Matthew 2:3" }], () => { s.next(); s.flash("Herod's guards are coming."); }) },
        { npc: "Guard", prompt: "Speak to the guard", gate: GUARD + 0.8, goal: "Go to Herod's palace", blocked: "A guard bars the way.",
          run: (s) => s.say([{ who: "Guard", text: "You are the strangers from the east? King Herod will see you. Now." }], () => s.next()) },
        { npc: "Herod", prompt: "Stand before Herod", gate: HEROD + 1.6, goal: "Stand before King Herod", blocked: "Herod is waiting.",
          run: (s) => s.say([{ ref: "Matthew 2:4" }, { who: "Scribe", ref: "Matthew 2:5" }, { who: "Scribe", ref: "Matthew 2:6" }, { ref: "Matthew 2:7" }, { who: "Herod", ref: "Matthew 2:8" }], () => { s.next(); nightfall(s); }) },
        { auto: HOUSE - 4, gate: HOUSE - 3.6, goal: "Follow the star", blocked: "The star has led you here.", run: (s) => worship(s) },
      ],
      onStart(s) {
        scene = s.scene();
        if (!star) { star = starMesh(); scene.add(star); beam = beamMesh(); scene.add(beam); camel = camelMesh(); scene.add(camel); child = babyMesh(); child.scale.setScalar(1.25); scene.add(child);
          gifts = ["gold", "frankincense", "myrrh"].map((k) => { const m = giftMesh(k); m.kind = k; scene.add(m); return m; }); }
        star.visible = false; beam.material.opacity = 0; phase = "town"; myrrhWait = null; near = 0; total = 0; wait = 0; asked = 0;
        cam = { x: 0.2 - 2.6, ph: 0 };
        gifts.forEach((g) => (g.visible = false));
        const mary = s.npc("Mary"); mary.c.rig.add(child); child.position.set(0.04, 1.02, 0.3); child.rotation.set(0, Math.PI / 2 - 0.3, 0.15);
        s.pose("Mary", "cradle", 1, 0.05); mary.c.turn = 0.4;
        relight(scene, DUSK); backdrop("jerusalem"); hud().hidden = true;
        def.beats[3].auto = HOUSE - 4;
        def.place = "JERUSALEM"; def.sub = "Wise men from the east";
        fade("#000", false, 10);
      },
      update(dt, s) {
        const p = s.player(), t = s.time();
        // the pack camel ambles behind the caravan
        const want = p.x - 4.2; const dv = Math.max(-5, Math.min(5, (want - cam.x) * 2.2));
        cam.x += dv * dt; cam.ph += Math.abs(dv) * dt * 2.4;
        camel.position.set(cam.x, Math.abs(Math.sin(cam.ph)) * 0.04, -1.6); camel.rotation.y = dv < -0.3 ? Math.PI - 0.2 : 0.2;
        camel.legs.forEach((L, i) => (L.rotation.z = Math.sin(cam.ph + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.5 : 0)) * 0.45 * Math.min(1, Math.abs(dv))));
        camel.neck.rotation.z = Math.sin(cam.ph * 0.5) * 0.08;
        // the star: goes before them, waits for them, and at last stands over the house
        if (star.visible) {
          const tw = 1 + Math.sin(t * 3.1) * 0.08 + Math.sin(t * 7.3) * 0.04;
          star.core.scale.set(2.2 * tw, 2.2 * tw, 1); star.halo.material.opacity = 0.5 + Math.sin(t * 2) * 0.1;
          star.children.forEach((m, i) => { if (i > 1) m.material.opacity = 0.7 + Math.sin(t * 4 + i) * 0.15; });
        }
        if (phase === "star") {
          const d = sx - p.x;
          if (d < 6 && wait <= 0) sx = Math.min(HOUSE, sx + 2.7 * dt);
          if (d > 9) wait = 0.6;               // it waits for those who fall behind
          wait -= dt;
          const close = Math.abs(d) < 6.5; total += dt; if (close) near += dt;
          const el = hud(); el.querySelector("i").style.width = Math.round((near / Math.max(1, total)) * 100) + "%";
          star.position.set(sx, 7.2 + Math.sin(t * 0.8) * 0.15, -3);
          if (p.x > TOWN && !s._swapped) { s._swapped = true; fade("#03050c", true, 350); setTimeout(() => { backdrop("bethlehem"); document.getElementById("st-loc-a").textContent = "BETHLEHEM"; document.getElementById("st-loc-b").textContent = "The star stands still"; fade("#03050c", false, 700); }, 380); }
          if (sx >= HOUSE) { phase = "over"; Sound.sfx("heal"); s.flash("The star has stopped! It stands over a house."); }
        }
        if (phase === "over" || phase === "worship") {
          star.position.set(HOUSE, 7.2 + Math.sin(t * 0.8) * 0.1, -3);
          beam.position.set(HOUSE, 3.2, -3.4); beam.material.opacity += (0.55 - beam.material.opacity) * Math.min(1, dt);
        }
        // the gifts rest before the child; lids lift as they are opened
        gifts.forEach((g, i) => { if (g.open) g.lid.position.y += (2 - g.lid.position.y) * Math.min(1, dt * 3); });
        if (phase === "worship") for (const n of ["Elder magus", "Magus"].map(s.npc)) if (n) kneel(n.c, true);
        if (phase === "worship") kneel(s.hero(), true);
        if (myrrhWait && Input.pressed("act")) { const f = myrrhWait; myrrhWait = null; f(); }
      },
    };
    function nightfall(s) {
      s.lock(true); fade("#05070f", true, 1500);
      setTimeout(() => {
        backdrop("roadNight"); relight(scene, NIGHT); s.teleport(NIGHT_AT + 13);
        cam.x = NIGHT_AT + 8.8;
        ["Elder magus", "Magus"].forEach((nm, i) => { const n = s.npc(nm); if (n) n.c.group.position.set(NIGHT_AT + 11.6 - i * 1.3, 0, -0.6); });
        document.getElementById("st-loc-a").textContent = "THE ROAD TO BETHLEHEM"; document.getElementById("st-loc-b").textContent = "By night";
        sx = NIGHT_AT + 19; star.position.set(sx, 7.2, -3); star.visible = true; s._swapped = false;
        setTimeout(() => {
          fade("#05070f", false, 1800);
          s.say([{ ref: "Matthew 2:9" }, { ref: "Matthew 2:10" }, { who: "Elder magus", text: "There! The star we saw in the east. Follow it, and don't fall behind!" }], () => {
            phase = "star"; hud().hidden = false; s.lock(false); s.goal("Follow the star");
          });
        }, 500);
      }, 1600);
    }
    function worship(s) {
      s.lock(true); hud().hidden = true; phase = "worship"; sx = HOUSE;
      const pct = Math.round((near / Math.max(1, total)) * 100), stars = pct >= 85 ? 3 : pct >= 60 ? 2 : 1;
      const r = document.createElement("div"); r.className = "pr-result";
      r.innerHTML = `<b>${pct >= 85 ? "Never lost sight of it!" : "Led by the star"}</b><div class="stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</div><span>${pct}% of the way close behind the star</span>`;
      document.getElementById("story-screen").appendChild(r); setTimeout(() => r.remove(), 3800);
      setTimeout(() => {
        s.teleport(HOUSE - 2.2); s.hero().turn = 0.9;
        ["Elder magus", "Magus"].forEach((nm, i) => { const n = s.npc(nm); if (n) { n.c.group.position.set(HOUSE - 3.4 - i * 1.15, 0, -1.0 + i * 0.4); } });
        s.say([{ ref: "Matthew 2:11" }], () => {
          // one by one the treasures are opened before the child
          const order = [["gold", "Elder magus"], ["frankincense", "Magus"], ["myrrh", "Young magus"]];
          let k = 0;
          const nextGift = () => {
            if (k >= order.length) { s.sparkle(HOUSE, 1.2, "#fff2c8", 30, 1.2); Sound.sfx("heal"); s.lock(false); s.next(); return; }
            const [kind, who] = order[k], g = gifts.find((x) => x.kind === kind);
            g.visible = true; g.open = false; g.lid.position.y = 0; g.position.set(HOUSE - 1.5 + k * 0.8, 0, -1.6 + k * 0.1); g.scale.setScalar(1.2);
            const label = { gold: "Gold", frankincense: "Frankincense", myrrh: "Myrrh" }[kind];
            if (who === "Young magus") {
              s.flash(`Press ${Input.glyph("act") || "E"} to open your gift of myrrh`);
              myrrhWait = () => { g.open = true; Sound.sfx("chime"); s.sparkle(g.position.x, 0.8, "#e8c0e8", 14); k++; setTimeout(nextGift, 900); };
            } else { setTimeout(() => { g.open = true; Sound.sfx("chime"); s.sparkle(g.position.x, 0.8, kind === "gold" ? "#ffd860" : "#f4f0e0", 14); s.flash(`${label}`); k++; setTimeout(nextGift, 1400); }, 700); }
          };
          nextGift();
        });
      }, 1400);
    }
    const L7 = Story.make(def); L7.dbg = () => ({ scene, phase: () => phase, star, sx: () => sx }); return L7;
  }

  const chapters = [chapter1(), chapter2(), chapter3(), chapter4(), chapter5(), chapter6(), chapter7()];
  return {
    chapters, progress, LOOK, wings, kneel, donkeyMesh,
    nextIndex() { const d = progress().done || []; for (let i = 0; i < chapters.length; i++) if (!d.includes(i + 1)) return i; return -1; },
  };
})();
