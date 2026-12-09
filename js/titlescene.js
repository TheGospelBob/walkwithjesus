// The title screen backdrop: the painted Galilee shore at dawn, with Jesus walking
// ahead, two disciples behind him, and the player's own follower at the back,
// carrying the scroll where they write their account (Luke 1:1-4).
//
//   TitleScene.start()     begins drawing into #scene (pauses while #scene is hidden)
//   TitleScene.refresh()   rebuilds the follower after the character changes
const TitleScene = (() => {
  const $ = (s) => document.querySelector(s);
  const CAM_Z = 14, FOV = 32, GROUND_PX = 468;
  const VIEW_H = 2 * CAM_Z * Math.tan((FOV / 2) * Math.PI / 180);
  const PPU = 540 / VIEW_H, CAM_Y = (GROUND_PX - 270) / PPU;
  const DRIFT = 26;                       // stage pixels per second: a slow, calm walk
  const px = (x) => (x - 480) / PPU;     // stage x to world x

  let renderer, scene, camera, bgCtx, fgCtx, ok = false, sceneSet = false;
  let walkers = [], me = null, t = 0, last = 0, camPx = 0, wasHidden = true;

  function scroll() {         // a rolled scroll with wooden ends, held in the hand
    const g = new THREE.Group();
    const B = (x0, y0, z0, x1, y1, z1, c) => Blocky.box(g, x0, y0, z0, x1, y1, z1, c, false);
    B(-0.9, -2.2, -2.6, 0.9, -0.4, 2.6, "#f1e4c0");
    B(-1.1, -2.4, -3.2, 1.1, -0.2, -2.6, "#8a5a32");
    B(-1.1, -2.4, 2.6, 1.1, -0.2, 3.2, "#8a5a32");
    B(0.9, -2.0, -2.2, 1.0, -0.6, 2.2, "#c9a24a");
    return g;
  }
  function follower() {
    if (me) { scene.remove(me.c.group); walkers = walkers.filter((w) => w !== me); }
    const p = Player.get();
    const look = p ? Player.blocky(p) : { robe: "#8a6a4a", sash: "#5a3a22", sashStyle: "belt", headcloth: "#d8c8a8", band: "#7a5a3a", hair: "#3e2818", beard: null, skin: "#e8c8a2" };
    const c = Blocky.character(look);
    const s = scroll(); s.position.set(-0.13, -0.58, 0.05); c.arms[0].add(s);
    me = { c, x: px(452), z: 0.9, ph: 0.4, lead: false, hold: true };
    walkers.push(me); scene.add(c.group);
  }
  function build() {
    renderer = new THREE.WebGLRenderer({ canvas: $("#ti-gl"), antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(960, 540, false); renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.1, 100);
    camera.position.set(0, CAM_Y, CAM_Z); camera.lookAt(0, CAM_Y, 0);
    scene.add(new THREE.HemisphereLight("#fff0dc", "#8a6a7a", 1.3));
    const fill = new THREE.DirectionalLight("#ffe8d0", 0.6); fill.position.set(0, 4, 20); scene.add(fill);
    const sun = new THREE.DirectionalLight("#ffd6a0", 1.6); sun.position.set(8, 12, 8); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -4, near: 1, far: 50 });
    scene.add(sun);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(60, 8), new THREE.ShadowMaterial({ opacity: 0.25 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.005; shadow.receiveShadow = true; scene.add(shadow);
    const add = (preset, sx, z, ph, lead) => {
      const c = Blocky.character(preset); scene.add(c.group);
      const w = { c, x: px(sx), z, ph, lead }; walkers.push(w); return w;
    };
    add(Blocky.JESUS, 815, 0, 0, true);
    add(Blocky.CAST.simon, 690, -0.7, 1.7);
    add(Blocky.CAST.andrew, 575, -0.2, 3.1);
    follower();
    ok = true;
  }
  function frame(ts) {
    requestAnimationFrame(frame);
    const host = $("#scene");
    if (!bgCtx || host.hidden) { wasHidden = true; return; }
    const dt = Math.min(0.033, (ts - (last || ts)) / 1000); last = ts;
    if (wasHidden || !sceneSet) {       // the levels share Backdrop, so set our scene again on return
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      for (const c of [bgCtx.canvas, fgCtx.canvas]) { c.width = 960 * dpr; c.height = 540 * dpr; }
      Backdrop.setScene("galilee", bgCtx.canvas.width, bgCtx.canvas.height);
      sceneSet = true; wasHidden = false;
    }
    const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    t += dt; if (!still) camPx += DRIFT * dt;
    for (const w of ok ? walkers : []) {
      const c = w.c;
      // Jesus now and then turns to look back at those following him
      const look = w.lead && Math.sin(t * 0.45) > 0.86;
      c.turn = look ? -0.5 : 0.85;
      c.group.position.set(w.x, 0, w.z);
      Blocky.animate(c, { speed: still ? 0 : 0.17, dt, t: t + w.ph });
      if (w.hold) { c.arms[0].rotation.x = -0.75; c.arms[0].rotation.z = 0.15; }
    }
    Backdrop.drawBack(bgCtx, camPx, t);
    if (ok) renderer.render(scene, camera);
    Backdrop.drawFront(fgCtx, camPx, t);
  }
  function start() {
    bgCtx = $("#ti-bg").getContext("2d"); fgCtx = $("#ti-fg").getContext("2d");
    try { build(); } catch (e) { console.error(e); $("#scene").classList.add("no-gl"); }
    requestAnimationFrame(frame);
  }
  return { start, refresh: () => { if (ok) follower(); } };
})();
