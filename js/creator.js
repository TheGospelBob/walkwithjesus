// Character creator: the player makes their own young follower from Galilee.
//
//   Creator.open(onBegin, onCancel)   shows the screen; onBegin(player) after "Begin"
//   Creator.isOpen()
const Creator = (() => {
  const $ = (s) => document.querySelector(s);
  let p = null, onBegin = null, onCancel = null, open = false;
  let renderer, scene, camera, ch, last = 0, t = 0, spin = 0.5, drag = null;

  const CYCLES = {
    home: () => Player.HOMES,
    trade: () => Player.TRADES,
    hairStyle: () => Player.HAIR_STYLES,
    beard: () => Player.BEARDS,
  };
  const SWATCHES = { skin: () => Player.SKIN, hair: () => Player.HAIR, robe: () => Player.ROBE, sash: () => Player.SASH };

  // ---------- controls
  function buildControls() {
    document.querySelectorAll("#creator-screen [data-cycle]").forEach((el) => {
      const key = el.dataset.cycle;
      const prev = document.createElement("button"), val = document.createElement("button"), next = document.createElement("button");
      prev.type = next.type = val.type = "button"; prev.className = next.className = "cyc";
      prev.tabIndex = next.tabIndex = -1;          // the value itself takes focus; left and right change it
      val.dataset.adjust = "1";
      val.addEventListener("adjust", (e) => cycle(key, e.detail));
      val.onclick = () => cycle(key, 1);
      prev.textContent = "◀"; next.textContent = "▶";
      prev.setAttribute("aria-label", "Previous"); next.setAttribute("aria-label", "Next");
      val.className = "cyc-val"; val.dataset.val = key;
      prev.onclick = () => cycle(key, -1); next.onclick = () => cycle(key, 1);
      el.replaceChildren(prev, val, next);
    });
    document.querySelectorAll("#creator-screen [data-swatch]").forEach((el) => {
      const key = el.dataset.swatch;
      el.setAttribute("role", "radiogroup");
      el.replaceChildren(...SWATCHES[key]().map((c, i) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "sw"; b.style.background = c; b.dataset.color = c;
        b.setAttribute("role", "radio"); b.setAttribute("aria-label", `${key} color ${i + 1}`);
        const pick = () => { if (p[key] === c) return; p[key] = c; Sound.sfx("move"); refresh(); };
        b.onclick = pick;
        b.onfocus = () => { if (document.body.classList.contains("nav-pad")) pick(); };   // moving onto a color picks it
        return b;
      }));
    });
    const name = $("#cr-name");
    name.oninput = () => { p.name = name.value.replace(/[<>]/g, "").slice(0, 14); refresh(true); };
    name.addEventListener("padconfirm", () => {         // no keyboard on a controller: A picks a new name
      const others = Player.NAMES.filter((n) => n !== p.name);
      p.name = others[Math.floor(Math.random() * others.length)]; name.value = p.name; Sound.sfx("select"); refresh();
    });
    name.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter") $("#cr-next").focus(); if (e.key === "Escape") name.blur(); };
    $("#cr-dice").onclick = () => {
      const r = Player.random(); r.name = Player.NAMES.filter((n) => n !== p.name)[Math.floor(Math.random() * (Player.NAMES.length - 1))];
      p = r; Sound.sfx("select"); refresh(); rebuild();
    };
    $("#cr-back").onclick = () => close(true);
    $("#cr-next").onclick = () => step(2);
    $("#cr-back2").onclick = () => step(1);
    $("#cr-begin").onclick = () => {
      if (!p.name.trim()) p.name = Player.NAMES[0];
      Player.save(p); Sound.sfx("unlock");
      const cb = onBegin; close(false); if (cb) cb(p);
    };
    // drag the preview to turn the character
    const v = $("#cr-view");
    v.onpointerdown = (e) => { drag = { x: e.clientX, s: spin }; v.setPointerCapture(e.pointerId); };
    v.onpointermove = (e) => { if (drag) spin = drag.s + (e.clientX - drag.x) * 0.012; };
    v.onpointerup = () => (drag = null);
  }
  function cycle(key, d) {
    const list = CYCLES[key](), i = Math.max(0, list.findIndex((x) => x.id === p[key]));
    p[key] = list[(i + d + list.length) % list.length].id;
    Sound.sfx("move"); refresh();
  }
  let lastLook = "";
  function refresh(nameOnly) {
    const name = $("#cr-name");
    if (document.activeElement !== name) name.value = p.name;
    const tr = Player.trade(p), hm = Player.home(p);
    $("#cr-who-name").textContent = p.name || "…";
    $("#cr-who-sub").textContent = `A young ${tr.name.toLowerCase()} from ${hm.name}`;
    if (nameOnly) return;
    document.querySelectorAll("#creator-screen [data-val]").forEach((el) => {
      const k = el.dataset.val, it = CYCLES[k]().find((x) => x.id === p[k]);
      el.textContent = it ? it.name : "";
    });
    $("#cr-ability").textContent = tr.ability;
    document.querySelectorAll("#creator-screen [data-swatch]").forEach((el) => {
      for (const b of el.children) b.setAttribute("aria-checked", String(b.dataset.color === p[el.dataset.swatch]));
    });
    const look = JSON.stringify(Player.blocky(p));
    if (look !== lastLook) { lastLook = look; rebuild(); }
  }
  function step(n) {
    Sound.sfx(n === 2 ? "select" : "back");
    $("#cr-step1").hidden = n !== 1; $("#cr-step2").hidden = n !== 2;
    if (n === 2) {
      const v = (r) => { try { return Bible.verse(r) || ""; } catch (e) { return ""; } };
      let abbr = "KJV"; try { abbr = Bible.current().abbr; } catch (e) { /* not loaded */ }
      $("#cr-verse").textContent = `${v("Luke 1:3")} ${v("Luke 1:4")}`.trim();
      $("#cr-verse-ref").textContent = Settings.get("verseRefs") === "off" ? "" : `Luke 1:3-4 (${abbr})`;
      const tr = Player.trade(p), hm = Player.home(p);
      $("#cr-story").textContent = `${p.name || "Friend"}, you are a young ${tr.name.toLowerCase()} from ${hm.name}. ` +
        "People say a teacher from Nazareth has come to the Sea of Galilee. Go and see for yourself, " +
        "and write down what you witness, in order, so that others may know it is true.";
      $("#cr-begin").focus();
    } else $("#cr-next").focus();
  }

  // ---------- 3D preview
  function setup3d() {
    if (renderer) return;
    renderer = new THREE.WebGLRenderer({ canvas: $("#cr-view"), antialias: true, alpha: true });
    renderer.setPixelRatio(1); renderer.setSize(600, 760, false); renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(30, 600 / 760, 0.1, 50);
    camera.position.set(0, 1.5, 6.6); camera.lookAt(0, 1.15, 0);
    scene.add(new THREE.HemisphereLight("#fff0dc", "#6a4a5a", 1.4));
    const sun = new THREE.DirectionalLight("#ffd6a0", 1.7); sun.position.set(3, 6, 5); sun.castShadow = true; scene.add(sun);
    const fill = new THREE.DirectionalLight("#ffe8d0", 0.5); fill.position.set(-4, 2, 6); scene.add(fill);
    const ground = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.25, 8), new THREE.MeshLambertMaterial({ color: "#c8a878" }));
    ground.position.y = -0.125; ground.receiveShadow = true; scene.add(ground);
  }
  function rebuild() {
    if (!scene) return;
    if (ch) scene.remove(ch.group);
    ch = Blocky.character(Player.blocky(p));
    ch.squash = -0.5;
    scene.add(ch.group);
  }
  function frame(ts) {
    if (!open) return;
    const dt = Math.min(0.033, (ts - (last || ts)) / 1000); last = ts; t += dt;
    if (!drag) spin += dt * 0.5;
    if (ch) {
      ch.turn = 0; ch.group.rotation.y = Math.sin(spin) * 0.9;
      Blocky.animate(ch, { speed: 0, dt, t });
      ch.group.rotation.y = Math.sin(spin) * 0.9;
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  // ---------- keyboard: Esc goes back
  document.addEventListener("keydown", (e) => {
    if (!open) return;
    if (e.key === "Escape") { e.preventDefault(); if (!$("#cr-step2").hidden) step(1); else close(true); return; }
  });

  let built = false;
  function show(begin, cancel) {
    onBegin = begin; onCancel = cancel;
    if (!built) { buildControls(); built = true; }
    p = { ...(Player.get() || Player.random()) };
    $("#creator-screen").hidden = false;
    $("#cr-step1").hidden = false; $("#cr-step2").hidden = true;
    try { setup3d(); } catch (e) { console.error(e); }
    lastLook = ""; refresh();
    open = true; last = 0; requestAnimationFrame(frame);
    setTimeout(() => $("#cr-next").focus(), 30);
  }
  function close(cancelled) {
    open = false; $("#creator-screen").hidden = true;
    if (cancelled) { Sound.sfx("back"); if (onCancel) onCancel(); }
  }
  return { open: show, isOpen: () => open };
})();
