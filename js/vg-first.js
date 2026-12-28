// Walk-in views for the village (mockup, Bobby 2026-12-28): stand inside Nazareth instead of looking down on it.
//
//   eyes    through Mary's eyes
//   behind  a camera behind Mary that you turn yourself
//   classic the still view from above, the one the game opens with (Bobby, 2026-12-28: Behind Mary is an option in Settings)
//
// It opens with ?view=eyes (or behind / classic); without that this file does nothing at all, so the live game is unchanged.
//
// Comfort rules (Bobby gets motion sick from bounce, wobble, overshoot and head bob):
//   - no head bob, no lean, no zoom, no shake, no change of lens while running
//   - the view turns exactly as far as the finger, mouse or stick asks: no drift after letting go, no easing past the mark
//   - a hop never lifts the view; steps and terraces ease the eye height, without overshoot
//   - nothing turns the view for you, except a conversation or a doorway, and those cut or turn slowly
//   - a small dot in the middle gives the eyes something still to rest on
//   - options: slower turning, turning in steps, and soft dark edges while turning
const VGFirst = (() => {
  const q = window.WWJ_VIEW || new URLSearchParams(location.search).get("view");
  const enabled = /^(eyes|behind|classic)$/.test(q || "");
  const MODES = ["eyes", "behind", "classic"], NAMES = { eyes: "Mary's eyes", behind: "Behind Mary", classic: "Classic" };
  const store = (k, d) => { try { return localStorage.getItem("wwj.first." + k) || d; } catch (e) { return d; } };
  const S = { mode: q === "classic" ? (store("view") === "behind" ? "behind" : "classic") : enabled ? q : "classic", yaw: Math.PI, pitch: -0.04, eyeY: null, turnTo: null, edge: 0, moved: 0, snapHeld: false, dist: 4 };
  const O = { turn: store("turn", "medium"), step: store("step", "off"), edges: store("edges", "on"), buttons: store("buttons", "corner") };
  const setOpt = (k, v) => { O[k] = v; try { localStorage.setItem("wwj.first." + k, v); } catch (e) { /* */ } panelMarks(); };
  const EYE = 1.52, LENS = { eyes: 56, behind: 46 };
  const TURN = { slow: 60, medium: 95, fast: 140 };          // degrees a second with the stick held over
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  // rooms whose walls we can close (the potter's, the weaver's...); the cave and the tower room keep the classic view
  const roomOK = (cur) => !cur || !cur.interior || cur.w != null;
  // Bobby picked Behind Mary and not her eyes (2026-12-27): indoors, where there is no room behind her for a camera, today's view stays
  const on = (cur) => enabled && S.mode !== "classic" && roomOK(cur) && !(S.mode === "behind" && cur && cur.interior);
  const eyes = (cur) => on(cur) && S.mode === "eyes";

  // ---------------------------------------------------------------- moving: "up" on the stick is the way you look
  function axis(ax, az, cur) {
    if (!on(cur)) return [ax, az];
    const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
    return [-fz * ax - fx * az, fx * ax - fz * az];
  }
  const speed = (cur) => (eyes(cur) ? 0.72 : on(cur) ? 0.85 : 1);          // near the ground the same pace feels much faster
  const snap = (face, cur) => { S.yaw = face; S.pitch = eyes(cur) ? -0.04 : -0.07; S.eyeY = null; S.turnTo = null; S.edge = 0; };

  // ---------------------------------------------------------------- looking
  function look(dx, dy, touch) {          // pixels of drag
    const k = (touch ? 0.0055 : 0.0034) * (O.turn === "slow" ? 0.7 : O.turn === "fast" ? 1.35 : 1);
    S.yaw = wrap(S.yaw - dx * k); S.pitch = clamp(S.pitch - dy * k * 0.8, -0.95, 0.8);
    S.moved += Math.abs(dx * k); S.turnTo = null;
  }
  function stick(dt) {
    const a = Input.axis2 ? Input.axis2() : { x: 0, y: 0 };
    if (O.step === "on") {          // turn in steps of 30 degrees: a cut, not a sweep
      if (Math.abs(a.x) > 0.6 && !S.snapHeld) { S.yaw = wrap(S.yaw - Math.sign(a.x) * Math.PI / 6); S.snapHeld = true; }
      if (Math.abs(a.x) < 0.35) S.snapHeld = false;
    } else if (a.x) { const v = a.x * Math.abs(a.x) * TURN[O.turn] * Math.PI / 180 * dt; S.yaw = wrap(S.yaw - v); S.moved += Math.abs(v); }
    if (a.y) S.pitch = clamp(S.pitch - a.y * Math.abs(a.y) * 55 * Math.PI / 180 * dt, -0.95, 0.8);
    if (a.x || a.y) S.turnTo = null;
  }
  // a conversation: the view comes round to the speaker at a walking pace and stops there
  function faceTo(x, y, z, p) { S.turnTo = { yaw: Math.atan2(x - p.x, z - p.z), pitch: clamp(Math.atan2(y - (S.eyeY || p.y + EYE), Math.hypot(x - p.x, z - p.z)), -0.5, 0.4) }; }

  // ---------------------------------------------------------------- the camera, once a frame
  const v = { t: null };
  function cam(camera, camT, p, cur, dt, talkTo) {
    if (!v.t) v.t = new THREE.Vector3();
    const first = eyes(cur);
    if (!(typeof VGWeather !== "undefined" && VGWeather.enabled)) sky(cur); shell(cur, true); hud(first);
    stick(dt);
    if (talkTo && talkTo !== S.talking && first) faceTo(talkTo.x, talkTo.y + 1.25 * (talkTo.mesh ? talkTo.mesh.scale.y : 1), talkTo.z, p);
    S.talking = talkTo || null;
    if (S.turnTo) {
      const dy = wrap(S.turnTo.yaw - S.yaw), dp = S.turnTo.pitch - S.pitch, k = 1 - Math.exp(-dt * 4), m = 1.5 * dt;
      S.yaw = wrap(S.yaw + clamp(dy * k, -m, m)); S.pitch += clamp(dp * k, -m, m);
      if (Math.abs(dy) < 0.01 && Math.abs(dp) < 0.01) S.turnTo = null;
    }
    const base = (p.camY != null ? p.camY : p.y);          // the ground she stands on, not the hop
    if (S.eyeY == null) S.eyeY = base + EYE; else S.eyeY += (base + EYE - S.eyeY) * (1 - Math.exp(-dt * 5));
    const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), cp = Math.cos(S.pitch), sp = Math.sin(S.pitch);
    const lens = first ? LENS.eyes : LENS.behind;
    if (camera.fov !== lens || camera.near !== 0.08) { camera.fov = lens; camera.near = 0.08; camera.far = 340; camera.updateProjectionMatrix(); }
    if (first) {
      camera.position.set(p.x, S.eyeY, p.z);
      // never inside a wall she leans on: the eye sits at her middle, which the walk grid keeps clear
    } else {
      // behind her: shortened at once when a wall is in the way, let out slowly again
      const pit = clamp(S.pitch, -0.8, 0.15), c = Math.cos(pit), s = Math.sin(pit), g = cur.grid, hy = S.eyeY + 0.2; let d = 4.2;
      for (let i = 0.4; i <= 4.2; i += 0.15) {
        const x = p.x - fx * c * i, z = p.z - fz * c * i, y = hy - s * i, h = g.maxAt(x, z, 0.18);
        if ((h > y - 0.15 && h < 50) || (h > 50 && y < base + 3.4)) { d = Math.max(0.9, i - 0.3); break; }
        if (cur.occluders && cur.occluders.some((o) => Math.hypot(o.x - x, o.z - z) < o.r * 0.8 && y > base + 1.2)) { d = Math.max(1.4, i - 0.3); break; }
      }
      S.dist = d < S.dist ? d : S.dist + (d - S.dist) * (1 - Math.exp(-dt * 1.6));
      camera.position.set(p.x - fx * c * S.dist, hy - s * S.dist, p.z - fz * c * S.dist);
    }
    v.t.set(camera.position.x + fx * cp, camera.position.y + sp, camera.position.z + fz * cp);
    if (!first) v.t.set(p.x + fx * 1.5, S.eyeY + 0.2 + Math.sin(clamp(S.pitch, -0.8, 0.15)) * 1.5, p.z + fz * 1.5);
    camera.lookAt(v.t);
    if (dome) dome.position.copy(camera.position);
    camT.set(p.x + fx * 9, 0, p.z + fz * 9);          // the sharp shadows sit where you look
    if (typeof VGWeather !== "undefined" && VGWeather.enabled) VGWeather.update(camera, cur, dt);
    veil(p, first); brush(p, cur, first, first ? null : camera.position);
    // soft dark edges while turning (less sideways motion at the rim of the eye)
    const want = first && O.edges === "on" ? clamp(S.moved / Math.max(dt, 1e-3) / 1.6, 0, 1) : 0; S.moved = 0;
    S.edge += (want - S.edge) * (1 - Math.exp(-dt * (want > S.edge ? 9 : 4)));
    if (ui.edge) ui.edge.style.opacity = (S.edge * 0.75).toFixed(2);
  }
  // back to the classic view (also for cut scenes): everything as it was
  // dt: the classic view is on in the village, so the weather goes on there; without it everything stops (map, cut scenes)
  function off(camera, p, cur, dt) {
    if (!enabled) return;
    if (camera.near !== 1) { camera.fov = 30; camera.near = 1; camera.far = 160; camera.updateProjectionMatrix(); }
    if (dome) dome.visible = false;
    if (typeof VGWeather !== "undefined" && VGWeather.enabled) { if (dt != null) VGWeather.update(camera, cur, dt, true); else VGWeather.off(); } else fog(false);
    shell(cur, false); veil(p, false); if (near.size) brush(p, cur, false); hud(false);
    if (ui.edge) ui.edge.style.opacity = 0;
  }
  // through her eyes Mary herself isn't drawn, but her shadow still falls on the ground (layer 3 = the sun's pass only)
  const near = new Set();
  // someone brushing right past the lens would fill the whole view: closer than an arm's length they aren't drawn (their shadow is)
  // behind Mary the same goes for someone who steps between her and the camera
  // how far someone stands from the line between the lens and Mary (0.4 m more counts as clear)
  function inWay(e, p, lens) {
    const dx = p.x - lens.x, dz = p.z - lens.z, L = Math.hypot(dx, dz) || 1, u = ((e.x - lens.x) * dx + (e.z - lens.z) * dz) / L;
    return u > L - 0.35 || u < -0.5 ? 99 : Math.abs((e.x - lens.x) * dz - (e.z - lens.z) * dx) / L + 0.4;
  }
  function brush(p, cur, first, lens) {
    for (const e of VG.api.ents) {
      if (e === p || !e.mesh || (e.kind !== "npc" && e.kind !== "animal")) continue;
      const d = e.map === cur.id ? (lens ? inWay(e, p, lens) : Math.hypot(e.x - p.x, e.z - p.z)) : 99, hide = (first || !!lens) && (!e.talking || !!lens) && d < (near.has(e) ? 1.0 : 0.85);
      if (hide === near.has(e)) continue;
      if (hide) near.add(e); else near.delete(e);
      e.mesh.traverse((n) => { if (n.isMesh || n.isSprite) n.layers.set(hide ? 3 : 0); });
    }
  }
  let veiled = false, veilN = 0;
  function veil(p, hide) {
    if (!p || !p.mesh) return;
    if (hide === veiled && (!hide || veilN++ % 30)) return;
    veiled = hide; p.mesh.traverse((n) => { if (n.isMesh || n.isSprite) n.layers.set(hide ? 3 : 0); });
  }

  // ---------------------------------------------------------------- the sky: only needed once you can look up
  let dome = null, fogWas = null;
  function fog(far) {
    const f = VG.api.scene().fog; if (!f) { fogWas = null; return; }
    if (far) { f.near = 38; f.far = 165; } else if (f.near === 38) { f.near = 48; f.far = 95; }
  }
  const SKY = { morning: ["#4f9be0", "#f3dcb8"], day: ["#5aa0dc", "#e8dcc4"], noon: ["#4e9ade", "#ece0ca"], afternoon: ["#6fa4cc", "#f2d0a0"], dusk: ["#5a5a92", "#f0a070"], night: ["#10163a", "#28305c"] };
  function sky(cur) {
    const sc = VG.api.scene();
    if (!dome) {
      const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
        uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, glow: { value: new THREE.Color("#fff0cc") }, cl: { value: 1 } },
        vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        // soft rounded clouds, a little like clay: two layers of blobs with a lit top and a shaded foot
        fragmentShader: `varying vec3 d; uniform vec3 top, hor, sun, glow; uniform float cl;
          float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
          float c(vec2 p){ return n(p)*0.56 + n(p*2.1+3.1)*0.29 + n(p*4.3+7.7)*0.15; }
          void main(){ vec3 r = normalize(d); float y = max(r.y, 0.0);
            vec3 s = mix(hor, top, pow(smoothstep(0.0, 0.62, y), 0.75));
            float k = max(dot(r, normalize(sun)), 0.0); s += glow * (0.22 * pow(k, 10.0) + 0.5 * pow(k, 260.0));
            vec2 p = r.xz / (r.y + 0.22) * 1.25; float a = c(p), b = c(p - normalize(sun.xz + 0.001) * 0.10);
            float m = smoothstep(0.575, 0.625, a) * smoothstep(0.04, 0.2, y) * cl;
            vec3 w = mix(vec3(1.0, 0.985, 0.95), mix(top, vec3(1.0, 0.95, 0.88), 0.62), clamp((b - 0.55) * 4.0, 0.0, 0.75));
            gl_FragColor = vec4(mix(s, w, m * 0.92), 1.0); 
            #include <colorspace_fragment>
          }` });
      dome = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), m); dome.renderOrder = -10; dome.frustumCulled = false; dome.castShadow = false; sc.add(dome);
    }
    dome.visible = !cur.interior; if (cur.interior) return;
    fog(true);
    const L = SKY[VG.lightNow ? VG.lightNow() : "morning"] || SKY.morning, U = dome.material.uniforms;
    U.top.value.set(L[0]); U.hor.value.set(L[1]); if (sc.fog) sc.fog.color.set(L[1]);
    U.sun.value.fromArray((VG.sunDir && VG.sunDir()) || [-14, 22, 10]);
  }

  // ---------------------------------------------------------------- rooms: the cut-away front wall and the ceiling are put back
  function shell(cur, show) {
    if (!cur || !cur.interior || cur.w == null) return;
    if (!cur.shell) {
      if (!show) return;
      const w = cur.w, d = cur.d, h = 2.9, g = new THREE.Group(), b = new VG.Builder(), ex = cur.exits[0], x0 = ex.x0, x1 = ex.x1, dh = 2.15;
      b.box("roof", -0.45, h - 0.02, -0.45, w + 0.45, h + 0.1, d + 0.45, { s: 1.6 });
      for (let x = 0.9; x < w - 0.2; x += 1.25) b.box("wood", x, h - 0.2, 0, x + 0.2, h, d, { s: 1 });
      b.box("plasterW", 0, 0.55, d, x0, h, d + 0.45); b.box("plasterW", x1, 0.55, d, w, h, d + 0.45); b.box("plasterW", x0, dh, d, x1, h, d + 0.45);
      b.box("wood", x0 - 0.1, 0.8, d - 0.03, x0, dh, d + 0.45); b.box("wood", x1, 0.8, d - 0.03, x1 + 0.1, dh, d + 0.45); b.box("wood", x0 - 0.16, dh, d - 0.05, x1 + 0.16, dh + 0.16, d + 0.45);
      b.build(g); g.traverse((n) => { if (n.isMesh) n.castShadow = false; });
      // daylight in the doorway
      const day = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 1.4, dh + 0.6), new THREE.MeshBasicMaterial({ color: "#fff1d0", fog: false })); day.position.set((x0 + x1) / 2, dh / 2, d + 0.62); day.rotation.y = Math.PI; g.add(day);
      const spill = new THREE.PointLight("#ffe6b8", 5, 6, 1.6); spill.position.set((x0 + x1) / 2, 1.5, d - 0.5); g.add(spill);
      cur.shell = g; cur.group.add(g);
    }
    cur.shell.visible = show;
  }

  // ---------------------------------------------------------------- the few things on screen
  const ui = {};
  function build() {
    if (ui.dot || !enabled) return;
    const st = document.createElement("style");
    st.textContent = `
      .vf-dot { position: absolute; left: 50%; top: 50%; width: 7px; height: 7px; margin: -3.5px; border-radius: 50%; background: #fff6e0; box-shadow: 0 0 0 1.5px rgba(40,24,14,.55); opacity: .85; pointer-events: none; z-index: 3; }
      .vf-edge { position: absolute; inset: 0; pointer-events: none; opacity: 0; z-index: 2; background: radial-gradient(ellipse at center, transparent 42%, rgba(18,11,8,.92) 88%); }
      #tc .tc-view { right: calc(env(safe-area-inset-right, 0px) + 298px); bottom: calc(env(safe-area-inset-bottom, 0px) + 30px); }
      #tc .tc-view svg { width: 26px; height: 26px; } #tc[data-mode=map] .tc-view { display: none; }
      .vf-chip { position: fixed; left: 50%; top: calc(env(safe-area-inset-top,0px) + 12px); transform: translateX(-50%); z-index: 70; padding: 7px 16px; border-radius: 99px; background: rgba(38,24,18,.82); color: #ffeccb; font: 800 15px Nunito, system-ui, sans-serif; pointer-events: none; opacity: 0; transition: opacity .25s; } .vf-chip.on { opacity: 1; }
      .vf-open { position: fixed; left: calc(env(safe-area-inset-left,0px) + 14px); top: calc(env(safe-area-inset-top,0px) + 52px); z-index: 71; min-height: 44px; padding: 0 16px; border-radius: 22px; border: 2px solid rgba(240,199,94,.65); background: rgba(38,24,18,.72); color: #ffeccb; font: 800 14px Nunito, system-ui, sans-serif; }
      .vf-panel { position: fixed; inset: 0; z-index: 90; display: grid; place-items: center; background: rgba(18,11,8,.5); } .vf-panel[hidden], .vf-open[hidden] { display: none; }
      .vf-card { width: min(560px, 92vw); max-height: 94vh; overflow: auto; box-sizing: border-box; padding: 14px 20px 16px; border-radius: 20px; border: 3px solid #b8884e; background: #fbf0d6; color: #4a2f1c; font: 700 14px Nunito, system-ui, sans-serif; }
      .vf-card h3 { margin: 0 0 6px; font: 900 19px Nunito, system-ui, sans-serif; } .vf-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 5px 0; border-top: 1px solid #e4cfa2; }
      .vf-row div { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; } .vf-row button { min-height: 44px; padding: 0 13px; border-radius: 12px; border: 2px solid #cda56a; background: #fff8e8; color: #4a2f1c; font: 800 14px Nunito, system-ui, sans-serif; } .vf-row button.on { background: #8a4b26; border-color: #8a4b26; color: #fff4dc; }
      .vf-done { margin-top: 8px; width: 100%; min-height: 46px; border: 0; border-radius: 14px; background: #d99a35; color: #3a2212; font: 900 16px Nunito, system-ui, sans-serif; }`;
    document.head.append(st);
    const scr = document.getElementById("village-screen") || VG.api.ui.screen;
    ui.edge = Object.assign(document.createElement("div"), { className: "vf-edge" }); ui.dot = Object.assign(document.createElement("div"), { className: "vf-dot" });
    VG.api.ui.gl.after(ui.edge, ui.dot);
    ui.chip = Object.assign(document.createElement("div"), { className: "vf-chip" }); document.body.append(ui.chip);
    // the eye button beside map and pause
    const tc = document.getElementById("tc");
    if (tc) {
      const b = document.createElement("div"); b.className = "tc-sm tc-view"; b.setAttribute("aria-label", "Change view");
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff3d6" stroke-width="2.2"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3" fill="#fff3d6"/></svg>';
      b.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); cycle(); }); tc.append(b);
    }
    ui.open = Object.assign(document.createElement("button"), { type: "button", className: "vf-open", textContent: "View & comfort" });
    ui.panel = document.createElement("div"); ui.panel.className = "vf-panel"; ui.panel.hidden = true;
    const row = (t, k, list) => `<div class="vf-row"><span>${t}</span><div data-k="${k}">${list.map(([id, n]) => `<button type="button" data-v="${id}">${n}</button>`).join("")}</div></div>`;
    ui.panel.innerHTML = `<div class="vf-card"><h3>View &amp; comfort</h3>${row("View", "mode", MODES.filter((m) => m !== "eyes" || q === "eyes").map((m) => [m, NAMES[m]]))}${row("Buttons on a phone", "buttons", [["corner", "In the corner"], ["tap", "Just tap"]])}${row("Turning speed", "turn", [["slow", "Slow"], ["medium", "Medium"], ["fast", "Fast"]])}${row("Stick turns in steps", "step", [["off", "Off"], ["on", "On"]])}${row("Soft dark edges while turning", "edges", [["off", "Off"], ["on", "On"]])}<button type="button" class="vf-done">Done</button></div>`;
    ui.open.onclick = () => { ui.panel.hidden = false; panelMarks(); };
    ui.panel.addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) { const k = b.parentElement.dataset.k; if (k === "mode") setMode(b.dataset.v); else setOpt(k, b.dataset.v); } else if (e.target === ui.panel || e.target.closest(".vf-done")) { ui.panel.hidden = true; ui.open.blur(); } });
    for (const n of ["pointerdown", "touchstart"]) for (const el of [ui.panel, ui.open]) el.addEventListener(n, (e) => e.stopPropagation());
    document.body.append(ui.open, ui.panel);
    listen(tc);
  }
  const openPanel = () => { build(); ui.panel.hidden = false; panelMarks(); };
  const panelMarks = () => { if (ui.panel) ui.panel.querySelectorAll("[data-v]").forEach((b) => { const k = b.parentElement.dataset.k; b.classList.toggle("on", b.dataset.v === (k === "mode" ? S.mode : O[k])); }); };
  function hud(first) {
    build(); if (!ui.dot) return;
    ui.dot.hidden = !first || VG.api.locked(); ui.dot.style.display = ui.dot.hidden ? "none" : "";
  }
  let chipT = 0;
  function setMode(m) {
    if (!enabled || !MODES.includes(m)) return;
    S.mode = m; try { localStorage.setItem("wwj.first.view", m); } catch (e) { /* */ } S.eyeY = null; S.dist = 4.2; S.turnTo = null;
    if (m === "behind") { S.pitch = -0.07; if (VG.api.player) S.yaw = VG.api.player.face; } else S.pitch = -0.04;
    if (ui.chip) { ui.chip.textContent = NAMES[m]; ui.chip.classList.add("on"); clearTimeout(chipT); chipT = setTimeout(() => ui.chip.classList.remove("on"), 1400); }
    panelMarks(); if (m === "classic" && VG.recam) VG.recam();
  }
  const cycle = () => setMode(S.mode === "behind" ? "classic" : "behind");

  // ---------------------------------------------------------------- thumbs, mouse, keys, R3
  function listen(tc) {
    const live = () => VG.isRunning() && S.mode !== "classic" && Input.playing();
    const zone = tc && tc.querySelector(".tc-right");
    if (zone) {          // right thumb: drag anywhere to look, a quick tap still does the action
      let id = null, x = 0, y = 0, far = 0, t0 = 0;
      zone.addEventListener("pointerdown", (e) => { if (!live()) return; e.preventDefault(); e.stopImmediatePropagation(); id = e.pointerId; x = e.clientX; y = e.clientY; far = 0; t0 = performance.now(); try { zone.setPointerCapture(id); } catch (_) { /* */ } }, true);
      zone.addEventListener("pointermove", (e) => { if (e.pointerId !== id) return; const dx = e.clientX - x, dy = e.clientY - y; x = e.clientX; y = e.clientY; far += Math.hypot(dx, dy); if (far > 6) look(dx, dy, true); });
      zone.addEventListener("pointerup", (e) => { if (e.pointerId !== id) return; e.stopImmediatePropagation(); id = null; if (far < 10 && performance.now() - t0 < 300) { const b = typeof VGThumbs !== "undefined" ? VGThumbs.tap() : "act"; Input.touchButton(b, true); setTimeout(() => Input.touchButton(b, false), b === "hop" ? 180 : 60); } }, true);
      zone.addEventListener("pointercancel", () => { id = null; });
    }
    let drag = false;
    const gl = VG.api.ui.screen;
    gl.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button === 0 && live() && !e.target.closest("button")) { drag = true; } });
    addEventListener("pointerup", () => { drag = false; });
    addEventListener("pointermove", (e) => { if (drag && e.pointerType === "mouse" && live()) look(e.movementX, e.movementY, false); });
    addEventListener("keydown", (e) => { if (e.code === "KeyV" && !e.repeat && VG.isRunning() && Input.playing()) cycle(); });
    let r3 = false;
    setInterval(() => { const g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find((p) => p && p.connected), b = !!(g && g.buttons[11] && g.buttons[11].pressed); if (b && !r3 && VG.isRunning() && Input.playing()) cycle(); r3 = b; if (ui.open) ui.open.hidden = !(VG.isRunning() && Input.playing()) || VG.api.locked() || !VG.api.ui.map.hidden || !VG.api.ui.bubble.hidden; }, 60);
  }
  return { enabled, on, eyes, axis, speed, snap, cam, off, look, cycle, setMode, openPanel, S, O };
})();
