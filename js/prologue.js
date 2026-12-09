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
  // Mini-game: a full water jar on her head. Speeding up, stopping short, jumping and
  // bumping into goats all slosh it; tilt too far and it spills. Rooftop pages are worth
  // the risk. If it runs dry, she refills at the cistern in the middle of the village.
  // =====================================================================
  function chapter1() {
    const HOME = 104, WELL = 4, CISTERN = 58;
    const goats = [];
    let jar = null, hud = null, carrying = false, water = 100, tilt = 0, tv = 0, prevVx = 0, wasGround = true, spillAt = 0, best = 0;
    let gabriel = null, gWings = null, gGlow = null, gHalo = null, scene = null, hemi = null, glory = 0, gabY = 8, gabTarget = 8, maryKneel = false, deliverPct = 0;

    function makeHud() {
      if (hud) return hud;
      hud = document.createElement("div");
      hud.className = "pr-jar"; hud.hidden = true;
      hud.innerHTML = `<svg viewBox="0 0 40 46" aria-hidden="true"><defs><clipPath id="prJarClip"><path d="M14 4h12v5c6 3 10 9 10 18 0 9-7 15-16 15S4 36 4 27c0-9 4-15 10-18z"/></clipPath></defs>
        <g clip-path="url(#prJarClip)"><rect x="0" y="0" width="40" height="46" fill="#3a2418"/><rect class="w" x="0" y="20" width="40" height="30" fill="#8ec4e6"/></g>
        <path d="M14 4h12v5c6 3 10 9 10 18 0 9-7 15-16 15S4 36 4 27c0-9 4-15 10-18z" fill="none" stroke="#f0c75e" stroke-width="2.4"/></svg>
        <div class="tilt"><i></i></div>`;
      document.getElementById("story-screen").appendChild(hud);
      style();
      return hud;
    }
    function result(title, sub, stars) {
      const el = document.createElement("div"); el.className = "pr-result";
      el.innerHTML = `<b></b>${stars != null ? `<div class="stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</div>` : ""}<span></span>`;
      el.querySelector("b").textContent = title; el.querySelector("span").textContent = sub;
      document.getElementById("story-screen").appendChild(el);
      setTimeout(() => el.remove(), 4200);
    }
    function startCarry(s) {
      carrying = true; water = 100; tilt = 0; tv = 0; jar.visible = true; makeHud().hidden = false;
      s.flash("Carry the water home. Run smoothly: sudden stops, big jumps and goats will slosh it.");
      Sound.sfx("chime");
    }
    function spill(s, amount) {
      water = Math.max(0, water - amount);
      const p = s.player();
      if (s.time() - spillAt > 0.05) {
        spillAt = s.time();
        s.puff(p.x + Math.sign(tilt) * 0.35, p.y + 2.3, 2, "#9ccbe8");
      }
      if (water <= 0 && carrying) {
        carrying = false; jar.visible = false; hud.hidden = true; Sound.sfx("denied");
        const back = p.x > CISTERN + 2 ? CISTERN : WELL;
        s.flash(back === CISTERN ? "The jar is empty! Mary goes back to refill it at the cistern." : "The jar is empty! Back to the well to fill it again.");
        s.lock(true);
        setTimeout(() => { s.teleport(back + 1.2); s.lock(false); startCarry(s); }, 1200);
      }
    }
    function updateCarry(dt, s) {
      const p = s.player(), c = s.hero();
      if (!carrying) return;
      const ax = (p.vx - prevVx) / Math.max(dt, 0.001); prevVx = p.vx;
      let kick = 0;
      if (p.ground && !wasGround) kick += Math.min(0.9, Math.abs(p.lastVy || 0) * 0.035) * (Math.random() < 0.5 ? -1 : 1);
      if (!p.ground && wasGround && p.vy > 0) kick += (Math.random() - 0.5) * 0.25;
      wasGround = p.ground; if (!p.ground) p.lastVy = p.vy;
      for (const g of goats) if (g.bumped) { kick += g.bumped; g.bumped = 0; }
      // a damped pendulum pushed by acceleration: smooth running keeps it steady
      tv += (-ax * 0.0042 - 26 * tilt - 4.2 * tv) * dt + kick;
      if (Math.abs(p.vx) > 1 && p.ground) tv += Math.sin(s.time() * 9.4) * 0.6 * dt;
      tilt += tv * dt;
      tilt = Math.max(-0.75, Math.min(0.75, tilt));
      const over = Math.abs(tilt) - 0.24;
      if (over > 0) spill(s, over * 260 * dt);
      // jar sits on Mary's head, steadied by her raised hand
      jar.position.set(p.x + Math.sin(tilt) * 0.2, p.y + c.rig.position.y + 1.95 * c.rig.scale.y, 0.02);
      jar.rotation.z = -tilt;
      jar.userData.water.scale.y = 1; jar.userData.water.visible = water > 5;
      c.arms[0].rotation.x = -2.75; c.arms[0].rotation.z = 0.35;
      // floating HUD above her head
      const sp = s.toScreen({ x: p.x, y: p.y + 3.15, z: 0 });
      hud.style.left = sp.x + "px"; hud.style.top = sp.y + "px";
      hud.querySelector(".w").setAttribute("y", String(42 - water * 0.34));
      hud.querySelector(".tilt i").style.left = (20 + Math.max(-1, Math.min(1, tilt / 0.5)) * 20) + "px";
      hud.classList.toggle("warn", Math.abs(tilt) > 0.17); hud.classList.toggle("spill", over > 0);
    }
    function updateGoats(dt, s) {
      const p = s.player();
      for (const g of goats) {
        g.t -= dt;
        if (g.t <= 0) { g.dir = Math.random() < 0.3 ? 0 : (Math.random() < 0.5 ? -1 : 1); g.t = 1 + Math.random() * 2.2; }
        if (g.x < g.a) g.dir = 1; if (g.x > g.b) g.dir = -1;
        g.x += g.dir * 1.5 * dt;
        g.hop = Math.max(0, g.hop - dt);
        g.m.position.set(g.x, g.dir ? Math.abs(Math.sin(s.time() * 8 + g.a)) * 0.08 : 0, g.z);
        g.m.rotation.y = g.dir ? (g.dir > 0 ? 0 : Math.PI) : g.m.rotation.y;
        g.head.rotation.z = g.dir ? 0 : -0.5 + Math.sin(s.time() * 3) * 0.1;      // grazing
        if (Math.abs(p.x - g.x) < 0.75 && p.y < 0.75 && g.cool <= 0) {
          g.cool = 1.2; const d = Math.sign(p.x - g.x) || 1;
          p.vx = d * 9; p.vy = 6; p.ground = false; g.bumped = d * 0.9; Sound.sfx("denied");
          s.flash("Baa! Mind the goats.");
        }
        g.cool -= dt;
      }
    }
    function goat(a, x0, x1, z = 0.05) {
      const m = new THREE.Group(), C = "#e8e2d4", D = "#5a4a3e";
      B.box(m, -3.6, 3, -1.8, 3.6, 7, 1.8, C);
      for (const [x, zz] of [[-2.6, -1.1], [2.2, -1.1], [-2.6, 1.1], [2.2, 1.1]]) B.box(m, x - 0.55, 0, zz - 0.55, x + 0.55, 3.2, zz + 0.55, D);
      const head = new THREE.Group(); head.position.set(3.4, 6.2, 0); m.add(head);
      B.box(head, 0, -1.4, -1.3, 3.2, 1.6, 1.3, C); B.box(head, 0.4, 1.4, -1.1, 1.2, 3.2, -0.5, D); B.box(head, 0.4, 1.4, 0.5, 1.2, 3.2, 1.1, D);
      B.box(head, 2.2, -2.6, -0.4, 3, -1.4, 0.4, "#d8d0c0"); B.box(head, 2.2, 0.2, 1.3, 2.8, 0.8, 1.4, "#141414"); B.box(head, 2.2, 0.2, -1.4, 2.8, 0.8, -1.3, "#141414");
      B.box(m, -4.4, 6, -0.3, -3.6, 7.6, 0.3, C);
      a.scene().add(m);
      goats.push({ m, head, x: (x0 + x1) / 2, a: x0, b: x1, z, dir: 0, t: 0, hop: 0, cool: 0, bumped: 0 });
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
        v.house(19, 23, 1.8); v.house(23.6, 27, 2.9, { vine: true }); a.page(25.3, 4.9);
        v.olive(31, -2.4);
        v.wall(40, 41.4, 0.7); v.wall(45, 46.4, 0.7);
        v.awning(49, 52.5); v.crates(53.5);
        v.cistern(CISTERN);
        v.house(63, 67, 2.2); v.house(67.6, 71, 3.3); v.house(71.6, 74, 2.2); a.page(69.3, 5.3);
        v.olive(77, -2.2, 1.2);
        a.steps(82, 3, 0.6, 0.9, "lime"); v.house(84.7, 88, 1.8);
        v.wall(93, 94.6, 0.8); a.page(93.8, 2.7);
        v.house(HOME - 2, HOME + 3.5, 3.0, { z0: -3.8, z1: -1.7, decor: true, vine: true });    // Mary's home, set back from the lane
        a.block(HOME - 0.6, 0, -1.6, HOME + 0.4, 0.9, -0.8, "jar");                          // the big water jar by her door
        v.olive(HOME + 7, -2.4, 1.2); v.house(HOME + 10, HOME + 14, 2.0);
        // movable things that belong to this chapter
        scene = a.scene ? a.scene() : null;
      },
      people(a) {
        a.npc("villager2", WELL + 2.4, "Neighbour", null, { look: LOOK.neighbour });
        a.npc("villager4", 17, "Boy", ["Shalom, Mary! Race you to the cistern! ...Oh, you've got water. Never mind.", "If you jump, it splashes. Everybody knows that."], { look: LOOK.boy });
        a.npc("villager3", 55.5, "Potter", "Your jar is a good one, Mary. I made it myself! Steady hands, now.", { look: LOOK.potter });
        a.npc("villager1", 79, "Shepherd", "Mind my goats, they wander wherever they like.");
        gabriel = a.npc("villager1", HOME + 2.6, "Gabriel", null, { look: LOOK.gabriel, z: 0.2 });
      },
      beats: [
        {
          npc: "Neighbour", prompt: "Fill your water jar", gate: 12,
          goal: "Fill your water jar at the well",
          blocked: "Mary hasn't filled her water jar yet.",
          run: (s) => s.say([
            { who: "Neighbour", text: "Good morning, Mary! Here, I'll help you lift it. Steady... there." },
            { who: "Neighbour", text: "Walk smoothly now. Rushing only spills it." },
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
        scene = s.scene();
        hemi = scene.children.find((o) => o.isHemisphereLight);
        if (!jar) { jar = jarMesh(); scene.add(jar); }
        jar.visible = false; carrying = false; water = 100; tilt = tv = 0; prevVx = 0; glory = 0; gabY = gabTarget = 8; maryKneel = false;
        makeHud().hidden = true;
        if (!goats.length) { const api = { scene: () => scene }; goat(api, 33, 39); goat(api, 74, 80, -0.3); goat(api, 86, 92, 0.1); }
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
        // shorter re-sets of the beats (they're plain objects reused on restart)
        def.beats[1].auto = HOME - 1.5;
      },
      update(dt, s) {
        updateGoats(dt, s);
        updateCarry(dt, s);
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
      const pct = Math.round(water);
      deliverPct = pct; best = Math.max(best, pct);
      carrying = false; hud.hidden = true;
      jar.position.set(HOME - 0.1, 0.9, -1.2); jar.rotation.z = 0; jar.visible = false;
      const stars = pct >= 90 ? 3 : pct >= 60 ? 2 : 1;
      s.sparkle(HOME - 0.1, 0.9, "#bfe4ff", 18, 1.6); Sound.sfx("unlock");
      result(pct >= 99 ? "Not a drop spilled!" : pct >= 60 ? "Water carried home" : "Home at last", `${pct}% of the water reached the jar`, stars);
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
    return Story.make(def);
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
    const BPM = 92, BEAT = 60 / BPM;
    const ROUNDS = [
      { name: "Saw the planks", verb: "Saw", beats: [0, 1, 2, 3, 4, 5, 6, 7] },
      { name: "Plane them smooth", verb: "Plane", beats: [0, 1, 2, 2.5, 3, 4, 5, 6, 6.5, 7] },
      { name: "Nail the crossbars", verb: "Hammer", beats: [0, 0.5, 1, 2, 2.5, 3, 4, 4.5, 5, 6, 6.5, 7] },
    ];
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
    function gameUi() {
      style();
      if (!document.getElementById("pr-rh-style")) {
        const st = document.createElement("style"); st.id = "pr-rh-style";
        st.textContent = `.pr-rhythm{position:absolute;left:50%;top:92px;transform:translateX(-50%);z-index:7;width:560px;text-align:center;color:#f3e6c8;text-shadow:0 2px 4px rgba(0,0,0,.7);pointer-events:none}
        .pr-rhythm[hidden]{display:none}.pr-rhythm .lbl{font:700 22px Cinzel,serif;color:#f0c75e;text-shadow:0 2px 0 #5a3d12}
        .pr-rhythm .lane{position:relative;height:54px;margin-top:8px;border-radius:27px;background:linear-gradient(rgba(20,14,16,.55),rgba(20,14,16,.75));border:2px solid rgba(201,162,74,.8);overflow:hidden}
        .pr-rhythm .target{position:absolute;left:44px;top:50%;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;border:3px solid #f0c75e;box-shadow:0 0 12px rgba(240,199,94,.6)}
        .pr-rhythm .target.pulse{animation:prPulse .18s ease-out}@keyframes prPulse{from{transform:scale(1.25)}to{transform:scale(1)}}
        .pr-rhythm .note{position:absolute;top:50%;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:7px;background:linear-gradient(#e8c890,#a8783e);border:2px solid #5a3d1a;box-shadow:0 2px 4px rgba(0,0,0,.4);display:grid;place-items:center;font:700 13px Nunito,sans-serif;color:#3a2410;text-shadow:none}
        .pr-rhythm .note.hit{opacity:0;transform:scale(1.8);transition:all .2s}.pr-rhythm .note.miss{background:#6a5a50;opacity:.5}
        .pr-rhythm .judge{height:26px;font:700 20px Nunito,sans-serif;margin-top:6px}.pr-rhythm .judge.p{color:#ffe08a}.pr-rhythm .judge.g{color:#c8e8a0}.pr-rhythm .judge.m{color:#ff9a7a}
        .pr-rhythm .hint{font-size:14px;color:#e9d8b4}.pr-rhythm>div{text-align:center;width:100%}`;
        document.head.appendChild(st);
      }
      if (!el) {
        el = document.createElement("div"); el.className = "pr-rhythm"; el.hidden = true;
        el.innerHTML = `<div class="lbl"></div><div class="lane"><div class="target"></div></div><div class="judge"></div><div class="hint"></div>`;
        document.getElementById("story-screen").appendChild(el);
      }
      return el;
    }
    function startGame(s) {
      s.lock(true); gameUi().hidden = false;
      game = { round: -1, score: 0, max: 0, s, done: false };
      nextRound();
    }
    function nextRound() {
      game.round++;
      const R = ROUNDS[game.round];
      if (!R) { finishGame(); return; }
      const t0 = game.s.time() + BEAT * 3;
      game.notes = R.beats.map((b) => ({ t: t0 + b * BEAT, state: 0, el: null }));
      game.max += R.beats.length * 2; game.hits = 0;
      el.querySelector(".lbl").textContent = R.name;
      el.querySelector(".hint").textContent = `Press ${Input.glyph("jump") || "A"} as each piece reaches the ring`;
      el.querySelector(".judge").textContent = ""; el.querySelector(".judge").className = "judge";
      el.querySelectorAll(".note").forEach((n) => n.remove());
      const lane = el.querySelector(".lane");
      for (const n of game.notes) { n.el = document.createElement("div"); n.el.className = "note"; n.el.textContent = "✦"; lane.appendChild(n.el); }
      game.lastBeat = Math.floor((game.s.time() - t0) / BEAT);
    }
    function judge(txt, cls) { const j = el.querySelector(".judge"); j.textContent = txt; j.className = "judge " + cls; }
    function hitFx(s, quality) {
      const R = ROUNDS[game.round], i = game.hits++;
      swing = 1;
      s.puff(WORK + 0.4 + (Math.random() - 0.5) * 1.4, 1.2, quality === 2 ? 5 : 3, R.verb === "Hammer" ? "#9a9a9a" : "#e8cfa0");
      Sound.sfx(R.verb === "Hammer" ? "door" : quality === 2 ? "haul" : "step");
      // the door takes shape as the work goes on
      if (R.verb === "Saw") { const k = Math.min(5, Math.floor(i * 6 / R.beats.length)); door.planks.slice(0, k + 1).forEach((m) => (m.visible = true)); }
      if (R.verb === "Plane") { const k = Math.min(5, Math.floor(i * 6 / R.beats.length)); door.planks[k].material.color.set("#b88a58"); }
      if (R.verb === "Hammer") { door.bars.forEach((m) => (m.visible = true)); const n = door.nails[Math.min(11, i)]; if (n) n.visible = true; }
    }
    function updateGame(dt, s) {
      if (!game || game.done) return;
      const now = s.time(), lane = el.querySelector(".lane"), W = lane.clientWidth, SPEED = 210;
      const R = ROUNDS[game.round], t0 = game.notes[0].t - R.beats[0] * BEAT;
      const beat = Math.floor((now - t0) / BEAT);
      if (beat !== game.lastBeat) { game.lastBeat = beat; const tg = el.querySelector(".target"); tg.classList.remove("pulse"); void tg.offsetWidth; tg.classList.add("pulse"); }
      for (const n of game.notes) {
        if (n.state === 0) {
          const x = 44 + (n.t - now) * SPEED;
          n.el.style.left = x + "px"; n.el.style.display = x > W + 30 ? "none" : "";
          if (now - n.t > 0.2) { n.state = 3; n.el.classList.add("miss"); judge("Miss", "m"); }
        }
      }
      if (Input.pressed("jump")) {
        let best = null;
        for (const n of game.notes) if (n.state === 0 && (!best || Math.abs(n.t - now) < Math.abs(best.t - now))) best = n;
        const d = best ? Math.abs(best.t - now) : 9;
        if (d < 0.075) { best.state = 1; game.score += 2; best.el.classList.add("hit"); judge("Perfect!", "p"); hitFx(s, 2); }
        else if (d < 0.16) { best.state = 2; game.score += 1; best.el.classList.add("hit"); judge("Good", "g"); hitFx(s, 1); }
        else { judge("Too early", "m"); Sound.sfx("denied"); }
      }
      if (game.notes.every((n) => n.state)) {
        game.done = true;
        setTimeout(() => { game.done = false; nextRound(); }, 900);
      }
    }
    function finishGame() {
      const s = game.s, pct = game.score / game.max;
      game = null; el.hidden = true;
      // make sure the door is whole, then stand it up
      door.planks.forEach((m) => { m.visible = true; m.material.color.set("#b88a58"); }); door.bars.forEach((m) => (m.visible = true)); door.nails.forEach((m) => (m.visible = true));
      door.rotation.x = -Math.PI / 2 + 0.12; door.position.set(WORK + 1.9, 1.0, -1.3);
      const stars = pct >= 0.85 ? 3 : pct >= 0.55 ? 2 : 1;
      Sound.sfx("unlock"); s.sparkle(WORK + 1.9, 0.6, "#ffe8a8", 20);
      const r = document.createElement("div"); r.className = "pr-result";
      r.innerHTML = `<b>${pct >= 0.55 ? "A fine new door" : "A new door"}</b><div class="stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</div><span></span>`;
      r.querySelector("span").textContent = `${Math.round(pct * 100)}% of the strokes on the beat. ${pct >= 0.85 ? "The potter will be delighted." : pct >= 0.55 ? "Good, honest work." : "It will hold... mostly."}`;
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
        game = null; asleep = false; swing = 0; if (el) el.hidden = true;
        backdrop("nazEve"); relight(scene, def.light);
        def.beats[0].auto = WORK - 1;
        fade("#000", false, 10);
      },
      update(dt, s) {
        updateGame(dt, s);
        if (ang) ang.update(dt, s.time());
        const h = s.hero();
        if (swing > 0) { swing = Math.max(0, swing - dt * 5); h.arms[0].rotation.x = -0.6 - Math.sin(swing * Math.PI) * 1.4; }
        if (game) { h.turn = 0.5; h.group.rotation.y = 0.5; }
        if (asleep) { kneel(h, true); h.head.rotation.x = 0.5; h.arms[0].rotation.x = -0.9; h.arms[1].rotation.x = -0.9; }
      },
    };
    return Story.make(def);
  }

  // =====================================================================
  // Chapter 4 · The road to Bethlehem, and no room (Luke 2:1-7). Play as Joseph,
  // leading the donkey with Mary riding. Clear stones so the donkey can pass, coax it
  // away from roadside thistles, and press on through a rain shower. Night falls at
  // Bethlehem: knock on doors until someone points to the stable, then make it ready.
  // =====================================================================
  function chapter4() {
    const RAIN_X = 46, RAIN_END = 74, TOWN = 92, STABLE = 140, ROPE = 4.2;
    const NIGHT = { sky: "#8a9ae0", ground: "#1a2238", hemi: 0.8, fill: "#ffd8a8", sun: "#9ab0ff", sunI: 0.5, dir: [8, 12, 8] };
    const RAINY = { sky: "#b8c0d0", ground: "#4a4a50", hemi: 0.95, fill: "#c8d0e0", sun: "#b0b8c8", sunI: 0.6, dir: [-9, 10, 8] };
    const DUSK = { sky: "#ffe0c8", ground: "#5a4a50", hemi: 1.15, fill: "#ffd8c0", sun: "#ffb070", sunI: 1.5, dir: [-9, 10, 8] };
    const stones = [], thistles = [], doors = [], straws = [];
    let scene = null, donkey = null, rope = null, maryN = null, dk = null, rain = null, rainOn = 0, raining = false, night = false, knocks = 0;
    let stepTo = null, lamp = null, lampLit = false, manger = null, baby = null, babyGlow = null, ask = prompter(), ready = false, born = false;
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
    function stable(a) {
      // a limestone cave with a timber lean-to, a manger and an ox
      a.block(STABLE - 7, 0, -4.6, STABLE + 6, 5.6, -3.2, "rock");
      a.block(STABLE - 7, 3.4, -3.4, STABLE - 4.2, 5.6, 0.6, "rock"); a.solid(STABLE - 7, STABLE - 4.2, 3.4);
      a.block(STABLE + 3.4, 2.4, -3.4, STABLE + 6, 5.6, 0.6, "rock"); a.solid(STABLE + 3.4, STABLE + 6, 2.4);
      a.block(STABLE - 4.2, 4.4, -3.4, STABLE + 3.4, 5.6, -1.2, "rock");
      a.block(STABLE - 5.6, 5.6, -4.4, STABLE + 4.8, 6.3, -1.8, "rock"); a.block(STABLE - 3.4, 6.3, -4.2, STABLE + 2.6, 6.8, -2.4, "rock");   // the hill rounds over the cave
      a.block(STABLE - 2.2, 6.8, -4, STABLE + 0.6, 7.1, -2.8, "", { color: "#5a6a3a" });
      a.block(STABLE - 4.4, 3.0, -1.2, STABLE + 3.6, 3.2, -0.9, "", { color: "#3a2a1e" });
      for (const x of [STABLE - 4.2, STABLE + 3.2]) a.block(x, 0, -1.1, x + 0.22, 3.0, -0.9, "", { color: "#3a2a1e" });
      a.block(STABLE - 4.2, 0.02, -3.2, STABLE + 3.4, 0.08, -0.4, "", { color: "#8a7040", cast: false });
      a.rock(STABLE - 9.5, STABLE - 8, 1.6); a.rock(STABLE - 8, STABLE - 7, 2.5);
      manger = new THREE.Group(); const mb = (...q) => B.box(manger, ...q);
      mb(-6, 0, -3, -5, 4, 3, "#6a4a30"); mb(5, 0, -3, 6, 4, 3, "#6a4a30"); mb(-6.5, 3, -3.4, 6.5, 6, 3.4, "#7a5636");
      manger.hay = new THREE.Group(); manger.add(manger.hay);
      B.box(manger.hay, -6, 5.6, -2.8, 6, 6.6, 2.8, "#d8b860"); for (let i = -5; i < 6; i += 2) B.box(manger.hay, i, 6.4, -2.6, i + 1.6, 7.2, 2.6, "#e8c870");
      manger.position.set(STABLE - 0.4, 0, -1.9); scene.add(manger);
      baby = new THREE.Group(); const bb = (...q) => B.box(baby, ...q);
      bb(-3.2, 0, -1.6, 2.4, 2.6, 1.6, "#f6efe0"); bb(-3.0, 0.6, -1.7, 2.2, 1.2, 1.7, "#e6dcc6");
      bb(2.2, 0.1, -1.7, 5.4, 3.2, 1.7, "#f4d4b2"); bb(2.4, 2.4, -1.8, 5.5, 3.4, 1.8, "#6e4a34"); bb(4.0, 1.6, 1.7, 4.6, 2.1, 1.8, "#141414");
      baby.position.set(STABLE - 0.6, 0.74, -1.9); baby.rotation.y = 0.25; scene.add(baby);
      babyGlow = glowSprite(4, "255,220,150"); babyGlow.position.set(STABLE - 0.4, 1.0, -1.5); scene.add(babyGlow);
      const ox = new THREE.Group(); const ob = (...q) => B.box(ox, ...q);
      ob(-6, 6, -3, 6, 13, 3, "#6a4a3a"); for (const [x, z] of [[-4.5, -2], [4, -2], [-4.5, 2], [4, 2]]) ob(x - 1, 0, z - 1, x + 1, 6.4, z + 1, "#4a3428");
      ob(5.5, 8, -2.4, 10, 13, 2.4, "#6a4a3a"); ob(9, 8.4, -2, 11, 11, 2, "#c8b0a0"); ob(6, 13, -3.6, 7, 14, -2.2, "#e8e0c8"); ob(6, 13, 2.2, 7, 14, 3.6, "#e8e0c8");
      ox.position.set(STABLE + 2.4, 0, -2.6); ox.rotation.y = Math.PI - 0.5; ox.scale.setScalar(0.95); scene.add(ox);
      lamp = new THREE.Group(); B.box(lamp, -1.4, 0, -0.9, 1.4, 1, 0.9, "#a8603a"); B.box(lamp, 1, 0.6, -0.4, 2, 1.2, 0.4, "#a8603a");
      lamp.flame = B.box(lamp, 1.6, 1.2, -0.2, 2, 2.2, 0.2, "#ffd27a", false);
      lamp.glow = glowSprite(5, "255,180,90"); lamp.glow.position.set(0.18, 0.3, 0.1); lamp.add(lamp.glow);
      lamp.position.set(STABLE + 1.2, 1.0, -2.1); scene.add(lamp);
      a.block(STABLE + 0.9, 0, -2.4, STABLE + 1.6, 1.0, -1.8, "rock");
    }
    const def = {
      n: "p4", label: "Prologue", title: "No Room", place: "THE ROAD SOUTH", sub: "From Galilee into Judaea", scene: "road",
      light: DUSK,
      length: 150, endX: STABLE + 1.9, startX: 4, guide: false,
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
        stable(a);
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
        { auto: STABLE + 9, gate: STABLE + 2.0, goal: "Make the stable ready: clean straw (0 of 3) and light the lamp", blocked: "Make the stable ready first.", run: () => {} },
      ],
      onStart(s) {
        scene = s.scene();
        if (!donkey) { donkey = donkeyMesh(); scene.add(donkey); rope = new THREE.Mesh(new THREE.BoxGeometry(1, 0.035, 0.035), B.mat("#8a6a3a")); scene.add(rope); }
        if (!rain) rain = rainFx(scene);
        if (!stones.length) { for (const x of [24, 40, 52, 78]) stoneAt(s.api, x); thistleAt(14); thistleAt(70); strawAt(STABLE - 7.5, 2.5); strawAt(STABLE - 5.6, 3.4); strawAt(STABLE - 9.0, 1.6); }
        const sol = s.solids();
        for (const st of stones) { st.cleared = false; st.g.visible = true; st.g.position.set(st.x, 0, 0); st.g.rotation.set(0, 0, 0); st.fly = 0; if (!sol.includes(st.solid)) sol.push(st.solid); }
        for (const t of thistles) { t.eaten = false; t.g.visible = true; t.g.scale.setScalar(1); }
        for (const d of doors) { d.open = d.target = 0; d.done = false; d.glow.material.opacity = 0; if (d.n) d.n.c.group.visible = false; }
        for (const st of straws) { st.got = false; st.g.visible = true; st.g.position.set(st.x, st.y, 0); }
        dk = { x: 1.8, vx: 0, munch: 0, phase: 0 };
        kneel(maryN.c, true);
        raining = false; rainOn = 0; rain.set(0); night = false; knocks = 0; stepTo = null; lampLit = false; ready = false; born = false;
        lamp.glow.material.opacity = 0; lamp.flame.visible = false; babyGlow.material.opacity = 0; baby.visible = false;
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
        if (lampLit) { lamp.glow.material.opacity = 0.75 + Math.sin(t * 11) * 0.08 + Math.sin(t * 27) * 0.05; lamp.flame.scale.y = 1 + Math.sin(t * 13) * 0.2; }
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
      if (night && knocks >= 4 && !lampLit) list.push({ x: STABLE + 1.2, y: 0, h: 2.2, z: -2, label: "Light the lamp", act: () => lightLamp(s) });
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
    function lightLamp(s) { lampLit = true; lamp.flame.visible = true; Sound.sfx("lamp"); s.sparkle(STABLE + 1.4, 1.4, "#ffc870", 14); checkReady(s); }
    function checkReady(s) {
      const n = straws.filter((x) => x.got).length;
      s.goal(`Make the stable ready: clean straw (${n} of 3) and ${lampLit ? "the lamp is lit" : "light the lamp"}`);
      if (n >= 3 && lampLit && !ready) { ready = true; setTimeout(() => birth(s), 900); }
    }
    function birth(s) {
      s.lock(true); ask.hide();
      s.teleport(STABLE + 1.2);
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

  const chapters = [chapter1(), chapter2(), chapter3(), chapter4()];
  return {
    chapters, progress, LOOK, wings, kneel,
    nextIndex() { const d = progress().done || []; for (let i = 0; i < chapters.length; i++) if (!d.includes(i + 1)) return i; return -1; },
  };
})();
