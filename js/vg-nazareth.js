// Nazareth chapters for the village engine.
//   Mary's morning (Luke 1:26-38): fetch water at the well with the real sloshing jar, explore,
//     find pages and notes, carry the water home, then the angel Gabriel comes in unto her.
//   Joseph's evening (Matthew 1:18-25): walk home across the village at dusk, go inside, lie
//     down, the angel of the Lord appears in a dream; in the morning go to Mary's house.
// Every villager line is invented (flagged for Bobby). Scripture lines come from Bible.verse().
//
//   Nazareth.open(exitCb)    the chooser (from the title menu)
const Nazareth = (() => {
  const C = Blocky.CAST, P = Prologue, LOOK = P.LOOK;
  const MORNING = "data/audio/music/overworld.mp3?v=1";          // Bobby's overworld song (2026-12-12); was morning-in-nazareth.mp3
  let A = null;                 // the engine api while a chapter runs
  const rnd = VG.rnd;
  const ROBES = ["#9a6a4a", "#7a5a8a", "#5e7a4e", "#b46a5a", "#4f7a8e", "#8a7a5a", "#a85a4a", "#6a5a7e", "#c9b48a", "#7a8a5a"];
  const vlook = (base, i, extra = {}) => ({ ...C[base], robe: ROBES[i % ROBES.length], ...extra });
  const KID = { beard: null, headcloth: null };

  // ------------------------------------------------------------ meshes
  function glowSprite(size, color = "255,236,180", op = 0.8) {
    const cv = document.createElement("canvas"); cv.width = cv.height = 64; const g = cv.getContext("2d"), gr = g.createRadialGradient(32, 32, 1, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,.4)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color: new THREE.Color(`rgb(${color})`), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op }));
    s.scale.set(size, size, 1); return s;
  }
  // ---- wooden signposts for the Nazareth notes: a painted board with a picture and the place name
  let signsSolid = false;
  const SIGN_S = 1.1;           // sign size (was 1.45; Bobby asked for smaller)
  function signIcon(g, kind, cx, cy, s) {
    const ink = "#3a2412"; g.lineWidth = s * 0.09; g.strokeStyle = ink; g.lineCap = g.lineJoin = "round";
    const fill = (c) => { g.fillStyle = c; g.fill(); g.stroke(); };
    g.save(); g.translate(cx, cy);
    if (kind === "wheat") { for (const a of [-0.35, 0, 0.35]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, s * 0.5); g.lineTo(0, -s * 0.2); g.stroke(); for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(-s * 0.07, -s * 0.2 - i * s * 0.1, s * 0.06, s * 0.1, -0.5, 0, 7); fill("#e8c050"); g.beginPath(); g.ellipse(s * 0.07, -s * 0.2 - i * s * 0.1, s * 0.06, s * 0.1, 0.5, 0, 7); fill("#e8c050"); } g.restore(); } }
    else if (kind === "cliff") { g.beginPath(); g.moveTo(-s * 0.5, s * 0.45); g.lineTo(-s * 0.5, -s * 0.15); g.lineTo(-s * 0.1, -s * 0.3); g.lineTo(s * 0.1, -s * 0.25); g.lineTo(s * 0.15, s * 0.45); g.closePath(); fill("#b89468"); g.beginPath(); g.moveTo(s * 0.15, s * 0.45); g.lineTo(s * 0.5, s * 0.45); g.stroke(); g.beginPath(); g.moveTo(-s * 0.5, -s * 0.15); g.lineTo(-s * 0.1, -s * 0.3); g.lineTo(s * 0.1, -s * 0.25); g.strokeStyle = "#6a9a40"; g.stroke(); }
    else if (kind === "olive") { g.beginPath(); g.moveTo(-s * 0.4, s * 0.35); g.quadraticCurveTo(0, -s * 0.1, s * 0.4, -s * 0.4); g.stroke(); for (const [x, y, a] of [[-s * 0.2, s * 0.05, -0.8], [s * 0.15, -s * 0.15, 0.6], [s * 0.3, -s * 0.38, -0.6]]) { g.beginPath(); g.ellipse(x, y, s * 0.16, s * 0.06, a, 0, 7); fill("#7a9a50"); } for (const [x, y] of [[-s * 0.02, s * 0.15], [s * 0.18, s * 0.02]]) { g.beginPath(); g.ellipse(x, y, s * 0.08, s * 0.1, 0.3, 0, 7); fill("#4a3a5a"); } }
    else if (kind === "saw") { g.beginPath(); g.moveTo(-s * 0.45, -s * 0.1); g.lineTo(s * 0.3, -s * 0.1); g.lineTo(s * 0.3, s * 0.12); for (let x = s * 0.3; x > -s * 0.45; x -= s * 0.1) { g.lineTo(x - s * 0.05, s * 0.2); g.lineTo(x - s * 0.1, s * 0.12); } g.closePath(); fill("#c8ccd0"); g.beginPath(); VG.roundRect(g, s * 0.25, -s * 0.22, s * 0.25, s * 0.42, s * 0.08); fill("#a8743e"); }
    else if (kind === "jar") { g.beginPath(); g.moveTo(-s * 0.12, -s * 0.42); g.lineTo(s * 0.12, -s * 0.42); g.lineTo(s * 0.1, -s * 0.3); g.quadraticCurveTo(s * 0.42, -s * 0.15, s * 0.28, s * 0.25); g.quadraticCurveTo(s * 0.15, s * 0.45, 0, s * 0.45); g.quadraticCurveTo(-s * 0.15, s * 0.45, -s * 0.28, s * 0.25); g.quadraticCurveTo(-s * 0.42, -s * 0.15, -s * 0.1, -s * 0.3); g.closePath(); fill("#d07a48"); g.beginPath(); g.moveTo(-s * 0.25, 0); g.lineTo(s * 0.25, 0); g.strokeStyle = "#f0c8a0"; g.stroke(); }
    else if (kind === "road") { g.beginPath(); g.moveTo(-s * 0.1, -s * 0.45); g.lineTo(s * 0.1, -s * 0.45); g.lineTo(s * 0.4, s * 0.45); g.lineTo(-s * 0.4, s * 0.45); g.closePath(); fill("#d8b884"); g.setLineDash([s * 0.08, s * 0.08]); g.beginPath(); g.moveTo(0, -s * 0.4); g.lineTo(0, s * 0.42); g.strokeStyle = "#fff4d8"; g.stroke(); g.setLineDash([]); }
    else if (kind === "scroll") { g.beginPath(); g.rect(-s * 0.3, -s * 0.3, s * 0.6, s * 0.6); fill("#f2e2b8"); for (const x of [-s * 0.36, s * 0.36]) { g.beginPath(); VG.roundRect(g, x - s * 0.07, -s * 0.42, s * 0.14, s * 0.84, s * 0.06); fill("#a8743e"); } for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-s * 0.2, -s * 0.18 + i * s * 0.12); g.lineTo(s * 0.2, -s * 0.18 + i * s * 0.12); g.lineWidth = s * 0.04; g.stroke(); } }
    else if (kind === "coin") { for (const [x, y] of [[-s * 0.14, s * 0.08], [s * 0.16, -s * 0.06]]) { g.beginPath(); g.arc(x, y, s * 0.26, 0, 7); fill("#c8904a"); g.beginPath(); g.arc(x, y, s * 0.13, 0, 7); g.lineWidth = s * 0.05; g.stroke(); g.lineWidth = s * 0.09; } }
    else if (kind === "sheep") { g.beginPath(); for (const [x, y] of [[-s * 0.18, 0], [0, -s * 0.12], [s * 0.18, 0], [0, s * 0.1]]) { g.moveTo(x + s * 0.2, y); g.arc(x, y, s * 0.2, 0, 7); } fill("#fbf6ea"); g.beginPath(); VG.roundRect(g, s * 0.28, -s * 0.18, s * 0.2, s * 0.22, s * 0.06); fill("#3a2a20"); g.beginPath(); g.moveTo(-s * 0.15, s * 0.25); g.lineTo(-s * 0.15, s * 0.45); g.moveTo(s * 0.15, s * 0.25); g.lineTo(s * 0.15, s * 0.45); g.stroke(); }
    else if (kind === "tower") { g.beginPath(); g.moveTo(-s * 0.2, s * 0.45); g.lineTo(-s * 0.15, -s * 0.3); g.lineTo(s * 0.15, -s * 0.3); g.lineTo(s * 0.2, s * 0.45); g.closePath(); fill("#d8c098"); g.beginPath(); g.rect(-s * 0.22, -s * 0.42, s * 0.44, s * 0.14); fill("#c8a878"); g.beginPath(); g.rect(-s * 0.05, s * 0.2, s * 0.1, s * 0.25); fill("#5a3a22"); for (const x of [-s * 0.42, s * 0.42]) { g.beginPath(); g.arc(x, s * 0.3, s * 0.1, 0, 7); fill("#6a4a7a"); } }
    else if (kind === "pot") { g.beginPath(); g.ellipse(0, s * 0.38, s * 0.45, s * 0.1, 0, 0, 7); fill("#8a6a4a"); g.beginPath(); g.moveTo(-s * 0.15, -s * 0.35); g.quadraticCurveTo(-s * 0.4, 0, -s * 0.2, s * 0.32); g.lineTo(s * 0.2, s * 0.32); g.quadraticCurveTo(s * 0.4, 0, s * 0.15, -s * 0.35); g.closePath(); fill("#c8784a"); }
    else if (kind === "spindle") { g.beginPath(); g.moveTo(0, -s * 0.45); g.lineTo(0, s * 0.45); g.stroke(); g.beginPath(); g.ellipse(0, -s * 0.05, s * 0.2, s * 0.26, 0, 0, 7); fill("#e8dcc4"); for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(-s * 0.18, -s * 0.05 + i * s * 0.08); g.lineTo(s * 0.18, -s * 0.05 + i * s * 0.08 + s * 0.04); g.lineWidth = s * 0.03; g.stroke(); } g.lineWidth = s * 0.09; g.beginPath(); g.ellipse(0, s * 0.32, s * 0.16, s * 0.05, 0, 0, 7); fill("#a8743e"); }
    g.restore();
  }
  function signBoard(n) {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 192; const g = cv.getContext("2d");
    // planks
    const pl = ["#b07a46", "#a87040", "#b88250"]; for (let i = 0; i < 3; i++) { g.fillStyle = pl[i]; g.fillRect(0, i * 64, 512, 64); g.fillStyle = "rgba(60,30,10,.35)"; g.fillRect(0, i * 64 + 61, 512, 3); g.fillStyle = "rgba(255,230,180,.25)"; g.fillRect(0, i * 64 + 2, 512, 3); }
    let sd = n.id.length * 13; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 60; i++) { g.strokeStyle = r() < 0.5 ? "rgba(90,50,20,.18)" : "rgba(255,230,180,.12)"; g.lineWidth = 1.5; const y = r() * 192; g.beginPath(); g.moveTo(r() * 200, y); g.bezierCurveTo(200 + r() * 100, y + (r() - 0.5) * 8, 300, y + (r() - 0.5) * 8, 512, y + (r() - 0.5) * 6); g.stroke(); }
    g.strokeStyle = "#4a2a14"; g.lineWidth = 10; VG.roundRect(g, 5, 5, 502, 182, 18); g.stroke();
    for (const [x, y] of [[22, 22], [490, 22], [22, 170], [490, 170]]) { g.fillStyle = "#3a2412"; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = "#c8a070"; g.beginPath(); g.arc(x - 1.5, y - 1.5, 2, 0, 7); g.fill(); }
    // picture on a parchment disc
    g.fillStyle = "#3a2412"; g.beginPath(); g.arc(96, 96, 66, 0, 7); g.fill(); g.fillStyle = "#f4e6c4"; g.beginPath(); g.arc(96, 96, 60, 0, 7); g.fill();
    signIcon(g, n.icon || "scroll", 96, 96, 96);
    // name, burnt in, wrapped to two lines when long
    const name = n.title.replace(/^The /, "").toUpperCase(), words = name.split(" ");
    let size = 46; g.textAlign = "center"; g.textBaseline = "middle";
    const lines = []; const fit = () => { lines.length = 0; let line = ""; g.font = `700 ${size}px Cinzel, Georgia, serif`; for (const w of words) { const t = line ? line + " " + w : w; if (g.measureText(t).width > 320 && line) { lines.push(line); line = w; } else line = t; } lines.push(line); };
    fit(); while ((lines.length > 2 || lines.some((l) => g.measureText(l).width > 330)) && size > 26) { size -= 2; fit(); }
    const cy = 96 - (lines.length - 1) * size * 0.55;
    lines.forEach((l, i) => { g.fillStyle = "rgba(255,230,190,.35)"; g.fillText(l, 341, cy + i * size * 1.1 + 2); g.fillStyle = "#2e1a0c"; g.fillText(l, 340, cy + i * size * 1.1); });
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function signpost(n) {
    const g = new THREE.Group(), wood = VG.mat("wood"), woodD = VG.mat("woodD");
    const fm = typeof Figures !== "undefined" && Figures.propMesh("signpost", 1.75);
    if (fm) {
      // Bobby's clay signpost, with the painted place-name board laid on its planks (board: 0.64 of its height wide, 0.64-0.91 up, front at 0.06)
      g.add(fm);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.4), new THREE.MeshStandardMaterial({ map: signBoard(n), roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
      face.position.set(0, 1.36, 0.125); face.castShadow = false; face.receiveShadow = true; g.add(face);
      return g;
    }
    const bx = (w, h, d, x, y, z, m) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = true; k.receiveShadow = true; g.add(k); return k; };
    bx(0.16, 1.55, 0.16, -0.65, 0.775, 0, woodD); bx(0.16, 1.55, 0.16, 0.65, 0.775, 0, woodD);
    bx(0.24, 0.12, 0.24, -0.65, 1.6, 0, wood); bx(0.24, 0.12, 0.24, 0.65, 1.6, 0, wood);
    const face = new THREE.MeshStandardMaterial({ map: signBoard(n), roughness: 0.9 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.64, 0.1), [wood, wood, wood, wood, face, wood]); board.position.set(0, 1.18, 0.1); board.rotation.x = -0.12; board.castShadow = true; g.add(board);
    for (const x of [-0.5, 0.2, 0.55]) bx(0.12, 0.08 + (x + 1) * 0.04, 0.12, x, 0.04, 0.12, VG.mat("grassTuft"));
    return g;
  }
  // a small parchment badge with a scroll that bobs over signs you haven't read yet
  let badgeTex = null;
  function signBadge() {
    if (!badgeTex) {
      const cv = document.createElement("canvas"); cv.width = cv.height = 96; const g = cv.getContext("2d");
      g.fillStyle = "rgba(255,220,120,.35)"; g.beginPath(); g.arc(48, 48, 46, 0, 7); g.fill();
      g.fillStyle = "#5a3a10"; g.beginPath(); g.arc(48, 48, 34, 0, 7); g.fill(); g.fillStyle = "#f6cf5a"; g.beginPath(); g.arc(48, 48, 29, 0, 7); g.fill();
      signIcon(g, "scroll", 48, 48, 46);
      badgeTex = new THREE.CanvasTexture(cv); badgeTex.colorSpace = THREE.SRGBColorSpace;
    }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTex, transparent: true, depthWrite: false, depthTest: false })); s.scale.set(0.8, 0.8, 1); s.renderOrder = 5; return s;
  }
  function animal(kind) {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const box = (grp, x0, y0, z0, x1, y1, z1, col) => Blocky.box(grp, x0, y0, z0, x1, y1, z1, col);
    if (kind === "sheep" || kind === "lamb") {
      const W = "#f4efe4";
      box(body, -2.4, 2.6, -3.6, 2.4, 6.4, 3.4, W); box(body, -2.0, 6.4, -3.0, 2.0, 7.0, 2.8, "#fbf8f0");
      for (const [x, z] of [[-1.5, -2.4], [1.5, -2.4], [-1.5, 2.2], [1.5, 2.2]]) box(body, x - 0.5, 0, z - 0.5, x + 0.5, 2.8, z + 0.5, "#2a2624");
      const head = new THREE.Group(); head.position.set(0, 0.55, 0.36); body.add(head);
      box(head, -1.2, -1.0, 0, 1.2, 1.4, 2.2, "#2a2624"); box(head, -1.8, 0.4, 0.4, -1.1, 0.9, 1.2, "#2a2624"); box(head, 1.1, 0.4, 0.4, 1.8, 0.9, 1.2, "#2a2624");
      box(head, -1.3, 0.9, -0.2, 1.3, 1.9, 1.4, W); box(head, -0.8, 0.2, 2.2, -0.4, 0.6, 2.3, "#ffffff"); box(head, 0.4, 0.2, 2.2, 0.8, 0.6, 2.3, "#ffffff");
      g.userData.head = head; if (kind === "lamb") g.scale.setScalar(0.65);
    } else if (kind === "goat") {
      const Cc = "#d8cfc0", Dk = "#5a4a3e";
      box(body, -1.8, 3, -3.6, 1.8, 6.6, 3.4, Cc);
      for (const [x, z] of [[-1.1, -2.6], [1.1, -2.6], [-1.1, 2.2], [1.1, 2.2]]) box(body, x - 0.5, 0, z - 0.5, x + 0.5, 3.2, z + 0.5, Dk);
      const head = new THREE.Group(); head.position.set(0, 0.62, 0.34); body.add(head);
      box(head, -1.2, -1.2, 0, 1.2, 1.5, 3.0, Cc); box(head, -1.0, 1.4, 0.3, -0.4, 3.0, 0.9, Dk); box(head, 0.4, 1.4, 0.3, 1.0, 3.0, 0.9, Dk);
      box(head, -0.4, -2.4, 2.0, 0.4, -1.2, 2.8, "#c8c0b0"); box(head, -1.25, 0.2, 2.0, -1.2, 0.8, 2.6, "#141414"); box(head, 1.2, 0.2, 2.0, 1.25, 0.8, 2.6, "#141414");
      g.userData.head = head;
    } else if (kind === "chicken") {
      box(body, -0.9, 1.2, -1.2, 0.9, 2.6, 1.2, "#f2ead8"); box(body, -0.5, 2.4, 0.5, 0.5, 3.4, 1.4, "#f2ead8"); box(body, -0.15, 3.3, 0.7, 0.15, 3.8, 1.3, "#c83a2a");
      box(body, -0.2, 2.8, 1.4, 0.2, 3.0, 1.8, "#e8a830"); box(body, -0.7, 1.6, -1.8, 0.7, 2.8, -1.1, "#e0d4bc");
      box(body, -0.5, 0, -0.1, -0.3, 1.2, 0.1, "#e8a830"); box(body, 0.3, 0, -0.1, 0.5, 1.2, 0.1, "#e8a830");
    } else if (kind === "donkey") {
      const Gc = "#8a7a6c";
      box(body, -2.2, 5, -5, 2.2, 9, 4.4, Gc); for (const [x, z] of [[-1.4, -3.8], [1.4, -3.8], [-1.4, 3.2], [1.4, 3.2]]) box(body, x - 0.6, 0, z - 0.6, x + 0.6, 5.2, z + 0.6, "#6a5a4e");
      box(body, -1.2, 7.5, 3.6, 1.2, 12, 6.0, Gc); box(body, -1.3, 10.5, 5.6, 1.3, 12.6, 9.4, Gc); box(body, -1.1, 10.4, 8.6, 1.1, 11.6, 9.6, "#d8d0c4");
      box(body, -1.0, 12.4, 5.8, -0.4, 15, 6.6, Gc); box(body, 0.4, 12.4, 5.8, 1.0, 15, 6.6, Gc); box(body, -0.3, 9, -5.6, 0.3, 9.4, -4.8, "#4a3e34");
    }
    g.traverse((n) => { if (n.isMesh) n.castShadow = true; });
    return g;
  }
  // Water that looks like water (Bobby, 2026-12-19): a clear blue with soft moving glints, shiny and a little
  // see-through. One shared material for the jar, the bucket, the pour and the well; update() drifts the glints.
  let WATER = null;
  function waterMat() {
    if (WATER) return WATER;
    const cv = document.createElement("canvas"); cv.width = cv.height = 128; const g = cv.getContext("2d");
    g.fillStyle = "#3c84b8"; g.fillRect(0, 0, 128, 128);
    let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 46; i++) { const x = r() * 128, y = r() * 128, rr = 3 + r() * 11; for (const [ox, oy] of [[0, 0], [128, 0], [-128, 0], [0, 128], [0, -128]]) { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rr); gr.addColorStop(0, "rgba(215,240,255,0.6)"); gr.addColorStop(1, "rgba(215,240,255,0)"); g.fillStyle = gr; g.fillRect(x + ox - rr, y + oy - rr, rr * 2, rr * 2); } }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    WATER = new THREE.MeshStandardMaterial({ map: t, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.9, emissive: "#0c3150", emissiveIntensity: 0.35 });
    return WATER;
  }
  function waterTick(t) { if (WATER) { WATER.map.offset.set(t * 0.04, t * 0.025); } }
  // a clay water jar for the head (Blocky tenths inside a group in world units)
  function headJar(kind = "pot") {
    const g = new THREE.Group(), B = Blocky.box;
    const fm = typeof Figures !== "undefined" && Figures.propMesh(kind, 4.6 * Blocky.V);          // Bobby's terracotta pot, or Mary's cracked one (same size as the old block jar)
    if (fm) {
      g.add(fm); g.userData.model = fm; g.userData.kind = kind;
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.62 * Blocky.V, 0.62 * Blocky.V, 0.06 * Blocky.V, 22), waterMat()); w.position.y = 4.2 * Blocky.V; g.add(w); g.userData.water = w;
      return g;
    }
    B(g, -1.9, 0, -1.9, 1.9, 3.4, 1.9, "#b8704a"); B(g, -1.1, 3.4, -1.1, 1.1, 4.4, 1.1, "#a8603a");
    B(g, -2.0, 1.5, -2.0, 2.0, 2.0, 2.0, "#8a4a2a"); B(g, -1.35, 4.2, -1.35, 1.35, 4.6, 1.35, "#c88058");
    g.userData.water = B(g, -0.95, 4.4, -0.95, 0.95, 4.5, 0.95, "#8ec4e6", false);
    g.traverse((n) => { if (n.isMesh) n.castShadow = true; });
    return g;
  }
  function headBasket(goods = "#8aa84a") {
    const g = new THREE.Group(), B = Blocky.box;
    B(g, -2.8, 0, -2.4, 2.8, 1.6, 2.4, "#c89a58"); B(g, -2.4, 1.6, -2.0, 2.4, 2.2, 2.0, goods);
    g.traverse((n) => { if (n.isMesh) n.castShadow = true; });
    return g;
  }
  function pageMesh() {
    const g = new THREE.Group();
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.34), new THREE.MeshStandardMaterial({ color: "#f6ecd2", emissive: "#6a5a30", emissiveIntensity: 0.35 }));
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.36), new THREE.MeshStandardMaterial({ color: "#b8343a" })); r.position.x = 0.12;
    const lines = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.045, 0.02), new THREE.MeshBasicMaterial({ color: "#8a7a5a" }));
    for (let i = 0; i < 4; i++) { const l = lines.clone(); l.position.set(-0.04, 0, -0.1 + i * 0.065); p.add(l); }
    p.add(r); p.rotation.x = -0.6; g.add(p); p.castShadow = true;
    g.add(glowSprite(1.4, "255,226,150", 0.65));
    g.userData.p = p;
    return g;
  }

  // ------------------------------------------------------------ the water jar's sloshing (copied from the prologue's makeSlosh)
  function makeSlosh() {
    const N = 24, h = new Float32Array(N), v = new Float32Array(N), dx = 1 / N;
    const NECK0 = 0.36, NECK1 = 0.64, SHOULDER = 1.0, MOUTH = 1.2, FULL = 0.8;
    const xs = Array.from({ length: N }, (_, i) => (i + 0.5) / N), neck = xs.map((x) => x > NECK0 && x < NECK1);
    const K = { c: 4.2, damp: 2.8, kx: 0.1, land: 0.2, land0: 10, amp: 0.01 };
    const S = { N, h, v, xs, level: FULL, FULL, K, onSpill: null };
    const zm = (f) => { let m = 0; for (let i = 0; i < N; i++) m += f[i]; m /= N; for (let i = 0; i < N; i++) f[i] -= m; };
    S.reset = (lv = FULL) => { h.fill(0); v.fill(0); S.level = lv; };
    S.pct = () => Math.max(0, Math.min(100, Math.round(S.level / FULL * 100)));
    S.kick = (shape) => { const t = new Float32Array(N); for (let i = 0; i < N; i++) t[i] = shape(xs[i], i); zm(t); for (let i = 0; i < N; i++) v[i] += t[i]; };
    S.land = (u) => {
      const e = Math.max(0, u - K.land0) * K.land; if (e <= 0) return; const r = Math.random() - 0.5;
      S.kick((x) => e * (Math.cos((x - 0.5) * Math.PI * 2) + r * 0.6 * Math.sin((x - 0.5) * Math.PI)));
      for (let i = 0; i < N; i++) v[i] += h[i] * Math.min(3, u * K.amp * 6);
    };
    S.slope = () => (h[N - 2] + h[N - 1] - h[0] - h[1]) / 2;
    S.step = (dt, ax, ay) => {
      if (S.level <= 0) return 0;
      let spilled = 0; const n = Math.max(1, Math.ceil(dt / 0.004)), d = dt / n, sp = { a: 0, x: 0.5, v: 0, t: 0 };
      const ge = Math.max(0.15, (58.8 + ay) / 58.8), c2 = K.c * K.c * ge * Math.min(1, 0.4 + S.level);
      for (let s = 0; s < n; s++) {
        for (let i = 0; i < N; i++) { const l = h[i > 0 ? i - 1 : 0], r = h[i < N - 1 ? i + 1 : N - 1]; v[i] += (c2 * (l + r - 2 * h[i]) / (dx * dx) * 0.0016 - K.damp * v[i] - ax * K.kx * (xs[i] - 0.5)) * d; }
        for (let i = 0; i < N; i++) h[i] += v[i] * d;
        for (let i = 0; i < N; i++) {
          const y = S.level + h[i];
          if (!neck[i] && y > SHOULDER) { const e = y - SHOULDER, j = xs[i] < 0.5 ? Math.ceil(NECK0 * N) : Math.floor(NECK1 * N) - 1; h[i] -= e; h[j] += e; v[j] += Math.max(0, v[i]) * 0.5; v[i] = Math.min(0, v[i]) * -0.3; }
          else if (neck[i] && y > MOUTH) { const e = y - MOUTH; h[i] -= e; S.level -= e * dx; spilled += e * dx; if (e * dx > sp.a) { sp.a = e * dx; sp.x = xs[i]; sp.v = v[i]; } sp.t += e * dx; v[i] *= 0.5; }
        }
      }
      zm(h); if (S.level < 0) S.level = 0;
      // one spill report per frame (not one per sub-step and column), so the drops and sounds stay bounded
      if (sp.t > 0 && S.onSpill) S.onSpill(sp.t, sp.x, sp.v);
      return spilled;
    };
    return S;
  }
  // the cut-away jar above Mary's head
  const JX0 = 18, JX1 = 98, JY0 = 128, JYS = 52, NX0 = 18 + 80 * 0.36, NX1 = 18 + 80 * 0.64, JYM = 22;
  const jy = (y) => JY0 - y * (JY0 - JYS);
  function jarPath(g, grow = 0) {
    g.beginPath(); g.moveTo(NX0 - grow, JYM - grow); g.lineTo(NX0 - grow, JYS - 6); g.quadraticCurveTo(JX0 - grow, JYS - 2, JX0 - grow, JYS + 22);
    g.lineTo(JX0 + 4 - grow, JY0 - 10); g.quadraticCurveTo(JX0 + 8, JY0 + grow, 58, JY0 + grow); g.quadraticCurveTo(JX1 - 8, JY0 + grow, JX1 - 4 + grow, JY0 - 10);
    g.lineTo(JX1 + grow, JYS + 22); g.quadraticCurveTo(JX1 + grow, JYS - 2, NX1 + grow, JYS - 6); g.lineTo(NX1 + grow, JYM - grow); g.closePath();
  }
  function drawJar(cv, slosh, pouring, drops, dt) {
    const g = cv.getContext("2d"), W = cv.width, H = cv.height;
    g.clearRect(0, 0, W, H);
    jarPath(g, 5); g.fillStyle = "#9a5a34"; g.fill(); g.fillStyle = "#c27a4c"; g.fillRect(NX0 - 9, JYM - 9, NX1 - NX0 + 18, 8);
    jarPath(g, 0); g.fillStyle = "#2c1a14"; g.fill();
    g.save(); jarPath(g, 0); g.clip();
    if (slosh.level > 0.002 || pouring > 0) {
      const N = slosh.N, pts = []; for (let i = 0; i < N; i++) pts.push([JX0 + slosh.xs[i] * (JX1 - JX0), jy(slosh.level + slosh.h[i])]);
      const grd = g.createLinearGradient(0, JYS - 20, 0, JY0); grd.addColorStop(0, "#9fd4f2"); grd.addColorStop(1, "#3c7fb0");
      g.beginPath(); g.moveTo(0, H); g.lineTo(0, pts[0][1]); for (const [x, y] of pts) g.lineTo(x, y); g.lineTo(W, pts[N - 1][1]); g.lineTo(W, H); g.closePath(); g.fillStyle = grd; g.fill();
      g.beginPath(); g.moveTo(0, pts[0][1]); for (const [x, y] of pts) g.lineTo(x, y); g.lineTo(W, pts[N - 1][1]); g.strokeStyle = "rgba(240,250,255,.9)"; g.lineWidth = 2.5; g.stroke();
      for (let i = 0; i < N; i++) if (Math.abs(slosh.v[i]) > 0.35) { g.fillStyle = `rgba(255,255,255,${Math.min(0.8, Math.abs(slosh.v[i]) * 0.5)})`; g.fillRect(pts[i][0] - 2, pts[i][1] - 2, 4, 3); }
    }
    if (pouring > 0) { g.fillStyle = "rgba(170,215,245,.85)"; g.fillRect(56, 0, 5, jy(slosh.level)); }
    g.restore();
    jarPath(g, 0); g.strokeStyle = "#f0c75e"; g.lineWidth = 2; g.stroke();
    for (const d of drops) { d.vy += 300 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.t -= dt; g.fillStyle = `rgba(160,210,245,${Math.max(0, Math.min(1, d.t * 2))})`; g.fillRect(d.x - 2, d.y - 2, 4, 4); }
    for (let i = drops.length - 1; i >= 0; i--) if (drops[i].t <= 0 || drops[i].y > H + 4) drops.splice(i, 1);
  }

  // ------------------------------------------------------------ people and animals
  // which clay figure stands in for a villager
  const isBlue = (hex) => { const c = new THREE.Color(hex), h = {}; c.getHSL(h); return h.h > 0.45 && h.h < 0.72 && h.s > 0.15; };
  function figFor(o) {
    const L = o.look; if (!L) return null;
    // children: Mary's clay figure, smaller, in their own colours; boys in a plain head cloth (until child models exist)
    if (o.shep) return { fig: "shepherd" };          // Bobby's clay shepherd boy (striped mantle, shoulder pouch); his staff is a separate prop
    if (o.scale && o.scale < 0.7) {
      // Bobby's clay village boy (child-sized model, his own proportions); o.boy.tint dyes his linen tunic or darkens his hair
      if (o.boy) return { fig: "boy", tint: o.boy.tint };
      if (o.girl) return { fig: "girl", tint: o.girl.tint };          // Bobby's clay village girl (madder-red dress, linen headcloth)
      const boy = /boy/i.test(o.name || "") || L.sashStyle === "belt";
      return { fig: "mary", tint: { blue: L.robe || (boy ? "#b08050" : "#c87a5a"), white: boy ? "#d6c4a0" : "#efe4cc" } };
    }
    if (o.name === "Mary") return { fig: "mary" };
    if (o.name === "Joseph") return { fig: "joseph_village" };          // in his carpenter's work clothes (Bobby 2026-12-27), the same Joseph as in Joseph's Dream
    if (o.name === "Widow" || o.name === "Grandmother") return { fig: "elder_woman" };          // Bobby's clay elder woman (2026-12-27)
    const elder = L.hair && new THREE.Color(L.hair).getHSL({}).l > 0.6;
    if (L.beard) return elder ? { fig: "elder" } : { fig: "joseph", tint: { blue: L.robe, hair: L.hair && new THREE.Color(L.hair).getHSL({}).l < 0.15 ? "dark" : null } };
    // grown women (shawl, no belt): Bobby's clay village woman (2026-12-18), dyed to each villager's robe and headcloth
    if (L.shawl || L.sashStyle === "none") return { fig: "woman", tint: { blue: L.robe, white: L.headcloth || "#e0d2b4", hair: elder ? "grey" : null } };
    return { fig: "mary", tint: { blue: isBlue(L.robe) ? "#8a6a4a" : L.robe, white: L.headcloth || "#e0d2b4", hair: elder ? "grey" : null } };
  }
  function person(o) {
    const f = figFor(o);
    const e = A.makeEnt({ kind: "npc", map: o.map || "out", look: o.look, name: o.name, x: o.x, z: o.z, face: o.face || 0, scale: o.scale || 0.8, seed: rnd() * 10, r: o.r || 0.3, fig: f && f.fig, tint: f && f.tint });
    e.talk = o.talk; e.talkR = o.talkR; e.cycle = o.cycle; e.route = o.route; e.ri = 0; e.wait = o.wait0 != null ? o.wait0 : rnd() * 2; e.act = o.act; e.curAct = o.route ? null : o.act;
    e.walk = o.walk || 1.5; e.greet = o.greet; e.greetCd = 2 + rnd() * 4; e.home = o.face || 0; e.onTalked = o.onTalked; e.talkLabel = o.talkLabel;
    e.update = npcUpdate; e.carryPose = pose; e.role = o.role || 0;
    if (o.carry) carry(e, o.carry);
    if (o.broom) broom(e);
    e.job = o.job || WORK_BY_NAME[o.name] || "hammer";
    if (e.c.glb && (o.act === "work" || (o.route || []).some((r) => r[3] === "work")) && e.job !== "sort") tool(e, e.job);
    if (o.shep && e.c.glb) Figures.hold(e.c, "staff", "hand.R", [0, 0.06, 0.02], [Math.PI, 0, 0]);
    return e;
  }
  // A broom of twigs bound to a stick (Bobby, 2026-12-11: villagers should be busy at real tasks).
  // Bobby 2026-12-12: the broom floated in front of her hands. Now its pivot is the twig end, and every frame the
  // stick is aimed through the real hand bones: sweeping, the twigs sit on the ground ahead and swish side to side
  // (the gripping hand lies exactly on the stick); walking or standing, it's carried upright in the right hand.
  const BR_GRIP = 0.6, _hL = new THREE.Vector3(), _hR = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
  function broom(e) {
    const H = Blocky.HEAD_TOP, piv = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: "#7c5537", roughness: 0.8 }), twig = new THREE.MeshStandardMaterial({ color: "#b8903e", roughness: 0.95 });
    const stick = new THREE.Mesh(new THREE.BoxGeometry(0.04 * H, 0.6 * H, 0.04 * H), wood); stick.position.y = 0.43 * H;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24 * H, 0.15 * H, 0.07 * H), twig); head.position.y = 0.075 * H;
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.09 * H, 0.03 * H, 0.075 * H), wood); tie.position.y = 0.15 * H;
    for (const m of [stick, head, tie]) { m.castShadow = true; piv.add(m); }
    piv.position.set(0, 0.03 * H, 0.5 * H); e.c.rig.add(piv); e.broom = piv;
    const dust = new THREE.Mesh(new THREE.SphereGeometry(0.06 * H, 8, 6), new THREE.MeshBasicMaterial({ color: "#d8c4a0", transparent: true, opacity: 0, depthWrite: false }));
    dust.position.set(0, 0.05 * H, 0.55 * H); e.c.rig.add(dust); e.dust = dust;
  }
  // both hands in the rig's own space (+z ahead); blocky figures (no bones) get fixed spots in front
  function hands(e) {
    const c = e.c, H = Blocky.HEAD_TOP, B = c.bones || {};
    const l = B["hand.L"] || B.handL, r = B["hand.R"] || B.handR;
    if (!c.glb || !l || !r) { _hL.set(0.12 * H, 0.42 * H, 0.26 * H); _hR.set(-0.12 * H, 0.55 * H, 0.22 * H); return false; }
    c.rig.updateMatrixWorld(true);
    c.rig.worldToLocal(l.getWorldPosition(_hL)); c.rig.worldToLocal(r.getWorldPosition(_hR));
    return true;
  }
  // aim one arm (upper_arm bone) from its shoulder at a point, as the x/z turn the figure code applies
  const _sh = new THREE.Vector3(), _hd = new THREE.Vector3(), _tg = new THREE.Vector3(), _ax = new THREE.Vector3(), _st = new THREE.Vector3();
  function reachStick(c, arm, side, G, T, from) {
    const B = c.bones, up = B["upper_arm." + side] || B["upper_arm" + side], hand = B["hand." + side] || B["hand" + side];
    if (!up || !hand) return false;
    c.rig.worldToLocal(up.getWorldPosition(_sh)); c.rig.worldToLocal(hand.getWorldPosition(_hd));
    const len = _sh.distanceTo(_hd) * 0.97;
    // walk along the stick from one end, to the first point that's an arm's length from the shoulder
    let best = from, bd = 1e9;
    for (let i = 0; i <= 24; i++) {
      const u = from + (from > 0.5 ? -i : i) / 24 * 0.6; _st.lerpVectors(G, T, u);
      const d = Math.abs(_st.distanceTo(_sh) - len); if (d < bd) { bd = d; best = u; }
    }
    _tg.lerpVectors(G, T, best); _ax.subVectors(_tg, _sh).normalize();
    // the figure turns the arm by Z * X from hanging straight down: down -> (cos a sin b, -cos a cos b, -sin a)
    const ax = -Math.asin(Math.max(-1, Math.min(1, _ax.z))), bz = Math.atan2(_ax.x, -_ax.y);
    arm.rotation.x = ax; arm.rotation.z = bz; return true;
  }
  function broomPose(e, sweeping, t) {
    const b = e.broom; if (!b) return;
    const c = e.c, H = Blocky.HEAD_TOP, grip = BR_GRIP * H, gy = 0.025 * H;
    const glb = hands(e);
    if (sweeping) {
      const sw = Math.sin(t * 4), ang = sw * 0.5;
      if (glb) {
        // the stick runs from the twigs on the ground ahead up to a spot in front of the right of the chest;
        // the right hand takes it near the top, the left hand lower down
        const B = c.bones, sL = B["upper_arm.L"] || B.upper_armL, sR = B["upper_arm.R"] || B.upper_armR;
        c.rig.worldToLocal(sL.getWorldPosition(_hL)); c.rig.worldToLocal(sR.getWorldPosition(_hR));
        const sy = (_hL.y + _hR.y) / 2, mx = (_hL.x + _hR.x) / 2, mz = (_hL.z + _hR.z) / 2, half = (_hR.x - _hL.x) / 2;
        const T = new THREE.Vector3(mx + half * 0.5 + sw * 0.04 * H, sy - 0.04 * H, mz + 0.14 * H);
        const reach = Math.sqrt(Math.max(0.01, (0.72 * H) ** 2 - (T.y - gy) ** 2));
        b.position.set(T.x + Math.sin(ang) * reach, gy, T.z + Math.cos(ang) * reach);
        reachStick(c, c.arms[1], "R", b.position, T, 1); reachStick(c, c.arms[0], "L", b.position, T, 0.25);
        c.head.rotation.x = 0.35; c.head.rotation.y = sw * 0.15;
        _d.subVectors(T, b.position).normalize();
      } else {
        const top = _hR.y >= _hL.y ? _hR : _hL, dy = Math.max(0.05 * H, top.y - gy), reach = Math.sqrt(Math.max(0.01, grip * grip - dy * dy));
        b.position.set(top.x + Math.sin(ang) * reach, gy, top.z + Math.cos(ang) * reach);
        _d.subVectors(top, b.position).normalize();
      }
      const ph = Math.abs(Math.cos(t * 4)); e.dust.material.opacity = Math.max(0, 0.5 - ph * 0.9) * 0.9;
      const k = 1 + (1 - ph) * 1.5; e.dust.scale.set(k, k * 0.6, k); e.dust.position.set(b.position.x, 0.05 * H, b.position.z);
    } else {
      // carried: twigs down beside the right foot, the stick up through the right hand
      b.position.set(_hR.x - 0.04 * H, Math.max(gy, _hR.y - grip * 0.96), _hR.z + 0.08 * H);
      _d.subVectors(_hR, b.position).normalize(); e.dust.material.opacity = 0;
    }
    b.quaternion.setFromUnitVectors(_up, _d);
    return glb;
  }
  function carry(e, what) {
    const m = what === "jar" ? headJar() : headBasket(what === "figs" ? "#b8343a" : "#8aa84a");
    m.position.set(0, Blocky.HEAD_TOP - 0.02, 0); e.c.rig.add(m); e.carried = m;
  }
  function npcUpdate(e, dt) {
    const p = A.player;
    if (e.talking) { e.speed = 0; return; }
    const near = p.map === e.map && Math.hypot(p.x - e.x, p.z - e.z) < 2.4;
    e.greetCd -= dt;
    if (near && e.greet && e.greetCd <= 0 && !A.locked()) { e.greetCd = 14 + rnd() * 8; A.pop(e, e.greet[(rnd() * e.greet.length) | 0]); }
    if (!e.route) {
      e.speed = 0;
      if (near && e.talk && !e.busy) A.faceTo(e, p.x, p.z); else e.turn = e.home;
      return;
    }
    if (e.wait > 0) {
      e.wait -= dt; e.speed = 0;
      if (near && e.talk && e.wait > 0.5 && !e.curAct) A.faceTo(e, p.x, p.z);
      if (e.wait <= 0) { e.ri = (e.ri + 1) % e.route.length; e.curAct = null; }
      return;
    }
    const pt = e.route[e.ri];
    if (A.steer(e, pt[0], pt[1], dt, e.walk)) {
      e.wait = pt[2] != null ? pt[2] : 0.01; e.curAct = pt[3] || null;
      if (pt[4] != null) e.turn = pt[4];
      if (!e.wait) { e.ri = (e.ri + 1) % e.route.length; }
    }
  }
  // ---- task poses (Bobby 2026-12-12: more lifelike villagers). Clay figures bend the spine and chest (c.body),
  // the upper arms (c.arms, x < 0 raises forward, z outward is + for the left arm and - for the right) and the
  // elbows (c.fore). Each "work" person has a craft of their own; tools are held in the right hand bone.
  const WORK_BY_NAME = { Joseph: "hammer", Farmer: "winnow", "Vine dresser": "prune", "Potter's apprentice": "sort" };
  const sm = (x) => x * x * (3 - 2 * x);
  function tool(e, kind) {
    const c = e.c, B = c.bones || {}, hand = B["hand.R"] || B.handR; if (!c.glb || !hand) return;
    const H = Blocky.HEAD_TOP, g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: "#7c5537", roughness: 0.8 });
    const box = (w, h, d, y, mat, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w * H, h * H, d * H), mat); m.position.set(0, y * H, z * H); m.castShadow = true; g.add(m); return m; };
    if (kind === "hammer") { box(0.035, 0.3, 0.035, 0.05, wood); box(0.07, 0.06, 0.14, 0.19, new THREE.MeshStandardMaterial({ color: "#6e6a64", roughness: 0.5, metalness: 0.3 })); }
    else if (kind === "winnow") { box(0.03, 0.85, 0.03, 0.1, wood); for (let i = -2; i <= 2; i++) { const t = box(0.022, 0.14, 0.022, 0.58, wood); t.position.x = i * 0.04 * H; } box(0.2, 0.025, 0.025, 0.52, wood); }
    else if (kind === "prune") { box(0.03, 0.09, 0.03, 0.02, wood); const bl = box(0.012, 0.1, 0.05, 0.11, new THREE.MeshStandardMaterial({ color: "#8a8a86", roughness: 0.4, metalness: 0.4 })); bl.position.z = 0.02 * H; }
    else return;
    hand.add(g); e.tool = g;
    // the bone's own scale would shrink the tool to the model's units: undo it, against the figure's group
    const bs = new THREE.Vector3(), gs = new THREE.Vector3(); c.rig.updateMatrixWorld(true); hand.getWorldScale(bs); c.rig.getWorldScale(gs);
    g.scale.setScalar(gs.x / bs.x); g.position.set(0, 0.04 / (bs.x / gs.x) * H, 0);
    g.traverse((n) => { if (n.isMesh) c.meshes.push(n); });
  }
  // Every joint glides to its next position instead of jumping there, so changes of task never snap. Quick, exact
  // work (a hammer blow) keeps its edge with a faster rate. e.ps holds the eased angles: 6 joints x 3.
  const beatOf = (n, k) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };          // 0..1, the same every time for one person and beat
  const JOINTS = (c) => c.joints || (c.joints = [c.arms[0], c.arms[1], c.head, c.body, (c.fore || c.arms)[0], (c.fore || c.arms)[1]].map((o) => o.rotation));
  function settle(e, rate) {
    const J = JOINTS(e.c), q = e.ps || (e.ps = new Float32Array(18)), dt = Math.min(0.1, Math.max(0, A.t - (e.pt || 0))), k = 1 - Math.exp(-dt * rate); e.pt = A.t;
    const ease = (j, to) => { const v = q[j] + (to - q[j]) * k; return (q[j] = !to && v < 0.004 && v > -0.004 ? 0 : v); };
    for (let i = 0; i < 6; i++) { const r = J[i], j = i * 3; r.set(ease(j, r.x), ease(j + 1, r.y), ease(j + 2, r.z)); }
  }
  function pose(e) { const rate = poseTo(e); if (rate) settle(e, rate); else if (e.ps) { e.ps.fill(0); e.pt = A.t; } }
  // sets the joints this moment's task calls for; returns how fast they get there (0: already exact, leave them alone)
  function poseTo(e) {
    const c = e.c, t = A.t + e.seed, act = e.speed < 0.2 ? e.curAct : null;
    c.seated = false;
    const kneelNow = act === "grind" || act === "sit";
    if (!!c.kneeling !== kneelNow) P.kneel(c, kneelNow);
    if (e.carried) { c.arms[0].rotation.x = -2.75; c.arms[0].rotation.z = 0.35; }
    if (e.broom) { const sweeping = act === "sweep" && !e.talking; if (broomPose(e, sweeping, t) && sweeping) return 0; if (!act || e.talking) { c.arms[1].rotation.x = -0.35; c.arms[1].rotation.z = -0.12; return 10; } }
    if (e.tool) e.tool.visible = act === "work" || !e.route;
    if (!act) return 10;
    const L = c.arms[0].rotation, R = c.arms[1].rotation, F = c.fore || [c.arms[0], c.arms[1]], fL = F[0].rotation, fR = F[1].rotation, Bd = c.body.rotation, Hd = c.head.rotation;
    if (act === "pot") return potStep(e, t, L, R, fL, fR, Bd, Hd);
    // talking with Mary: the work stops, and they talk with their hands
    if (e.talking && !kneelNow) { if (act === "well") wellStep(e, t, L, R, fL, fR, Bd, Hd); chatBeat(e, t, true, L, R, fL, fR, Bd, Hd); if (e.carried) steadyLoad(c); return 9; }
    if (act === "chat") {
      // friends take turns: one talks while the other listens (o.role), five seconds or so each
      chatBeat(e, t, (Math.floor(A.t / 5.4) + (e.role || 0)) % 2 === 0, L, R, fL, fR, Bd, Hd);
      if (e.carried) steadyLoad(c);
      return 7;
    } else if (act === "sell") {
      // a seller's round: calling out with a wave, holding the goods out, setting them straight, a rest with a look down the lane
      const n = Math.floor(t / 3.4), k = Math.floor(beatOf(n, e.seed) * 4), w = Math.sin(t * 7);
      if (k === 0) { R.x = -1.35; R.z = -0.45; fR.x = -1.0 - w * 0.45; L.x = -0.6; fL.x = -1.0; Hd.y = Math.sin(t * 0.9) * 0.25; }
      else if (k === 1) { L.x = R.x = -0.9 + Math.sin(t * 1.6) * 0.06; L.z = 0.12; R.z = -0.12; fL.x = fR.x = -0.7; Bd.x = 0.12; Hd.x = 0.1; Hd.y = Math.sin(t * 1.1) * 0.15; }
      else if (k === 2) { const s1 = Math.sin(t * 2.6); L.x = -0.75 - s1 * 0.22; R.x = -0.75 + s1 * 0.22; L.z = -0.12 + s1 * 0.12; R.z = 0.12 + s1 * 0.12; fL.x = fR.x = -0.4; Bd.x = 0.2; Bd.y = s1 * 0.1; Hd.x = 0.32; Hd.y = s1 * 0.2; }
      else { L.x = R.x = -0.5; L.z = -0.25; R.z = 0.25; fL.x = fR.x = -0.95; fL.y = -0.7; fR.y = 0.7; Hd.y = Math.sin(t * 0.8) * 0.4; Bd.y = Math.sin(t * 0.5) * 0.08; }
      return 8;
    } else if (act === "well") {
      wellStep(e, t, L, R, fL, fR, Bd, Hd); return 13;
    } else if (act === "grind") {
      // kneeling at the hand mill: the whole body rocks the upper stone forward and back
      const sg = Math.sin(t * 3);
      L.x = R.x = -0.95 + sg * 0.28; L.z = -0.15; R.z = 0.15; fL.x = fR.x = -0.2 - (1 - sg) * 0.3;
      Bd.x = 0.32 + sg * 0.15; Hd.x = 0.2;
      // every so often a handful of grain goes into the mill, and she straightens her back
      const rest = t % 13;
      if (rest > 10) { const q = Math.sin((rest - 10) / 3 * Math.PI); L.x = -0.7; fL.x = -0.4; R.x = -0.95 - q * 0.35; R.z = 0.15 - Math.sin(t * 2.4) * 0.15; fR.x = -0.6; Bd.x = 0.3 - q * 0.22; Hd.y = -q * 0.25; }
    } else if (act === "weave") {
      // passing the shuttle from hand to hand, then beating the weft down
      const sw = Math.sin(t * 1.5), beat = Math.max(0, Math.sin(t * 0.75 * Math.PI)) ** 8;
      L.x = R.x = -1.15 - beat * 0.3; L.z = -0.05 + sw * 0.35; R.z = 0.05 + sw * 0.35; fL.x = fR.x = -0.35 + beat * 0.3;
      Bd.y = sw * 0.1; Bd.x = 0.1 + beat * 0.08; Hd.x = 0.3;
    } else if (act === "sit") {
      // hands on the knees, breathing, looking around now and then
      L.x = R.x = -0.55; fL.x = fR.x = -0.6; Bd.x = 0.06 + Math.sin(t * 1.2) * 0.02; Hd.y = Math.sin(t * 0.4) * 0.45 * Math.max(0, Math.sin(t * 0.13));
    } else if (act === "pack") {
      // evening: lifting the goods off the stall into a basket at her feet
      const ph = (t / 2.2) % 1, up = ph < 0.5 ? sm(ph * 2) : 1 - sm((ph - 0.5) * 2);
      Bd.x = 0.15 + (1 - up) * 0.45; L.x = R.x = -0.9 + up * 0.1 - (1 - up) * 0.2; L.z = -0.15; R.z = 0.15; fL.x = fR.x = -0.3 - up * 0.6; Hd.x = 0.3; Bd.y = Math.sin(t * 0.5) * 0.2;
    } else if (act === "sweep") {
      const sw = Math.sin(t * 4); R.x = -0.75 + sw * 0.08; R.z = 0.3 + sw * 0.2; L.x = -1.0 - sw * 0.1; L.z = -0.35 + sw * 0.2; Hd.x = 0.35; Bd.y = sw * 0.12;
    } else if (act === "work") {
      const job = e.job || "hammer";
      if (job === "hammer") {
        // lift, strike, a little bounce; every few blows a pause to look the joint over
        const cyc = t % 7, look = cyc > 5.6, ph = (t * 1.6) % 1;
        const up = look ? 0.3 : ph < 0.7 ? sm(ph / 0.7) : 1 - sm((ph - 0.7) / 0.3);
        R.x = -0.75 - up * 1.35; R.z = -0.15; fR.x = -0.5 - up * 0.6; L.x = -0.85; L.z = -0.2; fL.x = -0.6;
        Bd.x = look ? 0.1 : 0.22; Hd.x = look ? 0.15 : 0.35; Hd.y = look ? Math.sin(t * 2) * 0.3 : 0;
      } else if (job === "winnow") {
        // scoop low, then toss the grain high into the wind
        const ph = (t / 2.4) % 1, toss = ph < 0.55 ? 0 : sm(Math.min(1, (ph - 0.55) / 0.2)) * (1 - sm(Math.max(0, (ph - 0.8) / 0.2)));
        L.x = -0.75 - toss * 1.4; R.x = -0.55 - toss * 1.6; L.z = -0.2; R.z = 0.05; fL.x = fR.x = -0.5 + toss * 0.3;
        Bd.x = 0.38 - toss * 0.5; Hd.x = 0.3 - toss * 0.6;
      } else if (job === "prune") {
        // reaching up into the vine: one hand holds the shoot, the other snips
        L.x = -2.15; L.z = 0.1; fL.x = -0.3; R.x = -2.35 + Math.sin(t * 1.3) * 0.15; R.z = -0.1; fR.x = -0.4 + Math.max(0, Math.sin(t * 9)) * 0.25;
        Hd.x = -0.35; Bd.x = -0.08;
      } else if (job === "sort") {
        // bending down over the shards, picking up and setting aside
        const ph = Math.sin(t * 1.6); Bd.x = 0.55 + ph * 0.1; L.x = -0.9 + ph * 0.3; R.x = -0.9 - ph * 0.3; fL.x = fR.x = -0.3; Hd.x = 0.4;
      }
      return 28;
    }
    return 12;
  }
  function steadyLoad(c) { c.arms[0].rotation.x = -2.75; c.arms[0].rotation.z = 0.35; if (c.fore) c.fore[0].rotation.x = 0; c.body.rotation.x = 0; c.head.rotation.x *= 0.3; c.head.rotation.z = 0; }
  // One beat of a conversation, about two seconds; each person runs through their own mix, so nobody loops in step.
  function chatBeat(e, t, speaking, L, R, fL, fR, Bd, Hd) {
    const n = Math.floor(t / 2.1), k = Math.floor(beatOf(n, e.seed) * 4), w = Math.sin(t * 3.1), q = Math.sin(t * 5.2);
    L.x = R.x = -0.12; Bd.y = Math.sin(t * 0.6) * 0.07;
    if (speaking) {
      if (k === 0) { R.x = -0.55 + w * 0.12; fR.x = -1.05 + q * 0.2; Hd.x = 0.04 + q * 0.03; }                                  // one hand marks the words
      else if (k === 1) { L.x = R.x = -0.5 + w * 0.08; L.z = 0.22; R.z = -0.22; fL.x = fR.x = -0.8 + q * 0.08; Hd.z = 0.06; }       // both hands open
      else if (k === 2) { L.x = -0.55 - w * 0.12; fL.x = -1.0 - q * 0.18; Hd.y = -0.18; }                                          // the other hand
      else { L.x = R.x = -0.35; L.z = -0.22; R.z = 0.22; fL.x = fR.x = -1.0 + q * 0.06; fL.y = -0.6; fR.y = 0.6; Hd.x = -0.04 + w * 0.05; Bd.x = 0.05; }     // hands together, leaning in
    } else if (k === 0) { L.x = R.x = -0.32; L.z = -0.25; R.z = 0.25; fL.x = fR.x = -0.95; fL.y = -0.7; fR.y = 0.7; Hd.x = 0.05 + Math.max(0, Math.sin(t * 2.6)) * 0.13; }   // hands folded, nodding
    else if (k === 1) { Hd.z = 0.1; Hd.x = 0.03; R.x = -0.2; }                                                                      // head on one side
    else if (k === 2) { Hd.y = Math.sin(t * 0.9) * 0.3; L.x = -0.2; fL.x = -0.25; }                                               // a look around
    else { L.x = R.x = -0.3; L.z = -0.2; R.z = 0.2; fL.x = fR.x = -0.85; fL.y = -0.7; fR.y = 0.7; Bd.x = -0.04 + Math.abs(Math.sin(t * 6)) * 0.035; Hd.x = -0.08 + Math.abs(Math.sin(t * 6)) * 0.05; }   // a quiet laugh
  }
  // ---- the potter at his wheel (Bobby, 2026-12-28: he stood behind it with his arms out). He sits facing the room and
  // each half-minute shapes one jar: centres the lump, opens it, draws the wall up, narrows the neck, then sets it on the
  // board to dry. When Mary talks to him he stays on his stool, the wheel runs down and his hands rest.
  const POT_T = 34, POT_SHAPES = [          // the outline from foot to lip, as radii, and the height
    { h: 0.15, r: [0.15, 0.175, 0.185, 0.185, 0.18, 0.17, 0.155, 0.135, 0.11, 0.08, 0.045, 0.002] },          // a lump
    { h: 0.17, r: [0.15, 0.18, 0.19, 0.195, 0.195, 0.195, 0.195, 0.19, 0.18, 0.16, 0.13, 0.11] },             // opened
    { h: 0.32, r: [0.12, 0.135, 0.14, 0.142, 0.143, 0.143, 0.142, 0.14, 0.138, 0.135, 0.133, 0.13] },         // a tall wall
    { h: 0.36, r: [0.095, 0.13, 0.165, 0.185, 0.19, 0.182, 0.16, 0.125, 0.092, 0.082, 0.095, 0.115] },        // a jar
  ];
  function potShape(W, k) {          // k 0..3 along POT_SHAPES
    if (W.k != null && Math.abs(W.k - k) < 0.004) return; W.k = k;
    const i = Math.min(2, Math.floor(k)), u = sm(k - i), A0 = POT_SHAPES[i], A1 = POT_SHAPES[i + 1], h = A0.h + (A1.h - A0.h) * u, pos = W.clay.geometry.attributes.position, N = W.N, seg = pos.count / N;
    for (let s = 0; s < seg; s++) { const a = s / (seg - 1) * Math.PI * 2, sa = Math.sin(a), ca = Math.cos(a); for (let j = 0; j < N; j++) { const r = A0.r[j] + (A1.r[j] - A0.r[j]) * u; pos.setXYZ(s * N + j, r * sa, h * j / (N - 1), r * ca); } }
    pos.needsUpdate = true; W.clay.geometry.computeVertexNormals(); W.h = h; W.r = A0.r[7] + (A1.r[7] - A0.r[7]) * u;
  }
  function potStep(e, t, L, R, fL, fR, Bd, Hd) {
    const c = e.c, m = A.maps[e.map], W = m && m.wheel; if (!W) return 10;
    const dt = Math.min(0.1, Math.max(0, A.t - (e.pt || 0)));
    c.seated = true; e.busy = true;                       // he keeps to his stool and turns his head to Mary instead
    if (e.wt == null) { e.wt = 9; W.turn = 0; }
    const talk = e.talking; if (talk) e.turn = e.home; else e.wt = (e.wt + dt) % POT_T;
    const w = e.wt, away = w > 28;                         // 28 on: the jar leaves the wheel, a new lump goes on
    W.turn += ((talk || away ? 0 : w < 3 ? 5 : 8.5) - W.turn) * Math.min(1, dt * 1.6); W.spin.rotation.y += W.turn * dt;
    c.kick = W.turn > 1 ? Math.sin(t * 3.2) : 0;
    const p = A.player, near = p.map === e.map && Math.hypot(p.x - e.x, p.z - e.z) < 3.2;
    const look = near ? VG.clamp(Math.atan2(p.x - e.x, p.z - e.z), -1, 1) : 0;
    potShape(W, away ? (w > 31.6 ? 0 : 3) : w < 5 ? 0 : w < 10 ? (w - 5) / 5 : w < 19 ? 1 + (w - 10) / 9 : w < 26 ? 2 + (w - 19) / 7 : 3);
    const jarY = 0.585;
    if (away && w < 31.6) {
      // both hands lift the jar across to the board on his right
      const q = sm(VG.clamp((w - 28.6) / 2, 0, 1)); W.clay.visible = false;
      if (!W.move) { W.move = new THREE.Mesh(W.clay.geometry, W.clay.material); W.move.castShadow = true; m.group.add(W.move); }
      W.move.visible = true; W.move.position.set(W.x + (-1.07) * q, jarY + (0.22 - jarY) * q + Math.sin(q * Math.PI) * 0.22, W.z + (-0.35) * q);
      const hr = c.bones && (c.bones["hand.R"] || c.bones.handR), on = Math.sin(q * Math.PI);          // carried: it rides against his right hand on the way
      if (hr && on > 0) { hr.getWorldPosition(_wA); _wA.x -= 0.14; _wA.z += 0.1; _wA.y -= 0.14; W.move.position.lerp(_wA, Math.min(1, on * 1.3)); }
    } else { if (W.move) W.move.visible = false; W.clay.visible = true; }
    // the last jars stay on the board (three at most), each a copy of the finished shape
    if (e.lastW != null && e.lastW < 31.6 && w >= 31.6) {
      let d = W.done.length < 3 ? null : W.done.shift();
      if (!d) { d = new THREE.Mesh(W.clay.geometry.clone(), W.dry); d.castShadow = d.receiveShadow = true; m.group.add(d); }
      const k0 = W.k; potShape(W, 3); d.geometry.copy(W.clay.geometry); potShape(W, k0); W.done.push(d);
      W.done.forEach((o, i) => o.position.set(W.x - 1.07, 0.22, W.z - 0.35 + (W.done.length - 1 - i) * 0.44));
    }
    e.lastW = w;
    if (talk) {          // hands on his knees, talking with one of them now and then
      L.x = -0.55; fL.x = -0.55; R.x = -0.55 - Math.max(0, Math.sin(t * 1.3)) * 0.3; fR.x = -0.6 - Math.max(0, Math.sin(t * 1.3)) * 0.5; Bd.x = 0.04; Hd.y = look; Hd.x = 0.03 + Math.sin(t * 2.4) * 0.05; return 8;
    }
    // hands on the clay: they start low and rise with the wall, and close in as the neck narrows
    const rise = w < 5 ? 0.25 : w < 10 ? 0.4 : w < 19 ? ((w - 10) % 3) / 3 : w < 26 ? 0.55 + Math.sin((w - 19) * 1.1) * 0.35 : 0.9, wide = VG.clamp(((W.r || 0.15) - 0.1) * 4, 0, 0.5);
    if (!away) {
      const j = Math.sin(t * 7) * 0.012; L.x = R.x = -0.8 - rise * 0.2 + j; fL.x = fR.x = -0.35 - rise * 0.2; fL.y = -1.0 + wide * 0.45; fR.y = 1.0 - wide * 0.45; Bd.x = 0.3 - rise * 0.06; Hd.x = 0.28; Hd.y = Math.sin(t * 0.7) * 0.07;
      if (w < 5) { const s2 = Math.sin(t * 5); L.x += s2 * 0.08; R.x -= s2 * 0.08; }                                             // patting the lump true
      if (w > 26) { R.x = -0.7; fR.x = -0.2; Bd.y = 0.12; Hd.y = -0.15; Hd.z = 0.08; }                                             // head on one side, judging it
    } else if (w < 31.6) { const q = sm(VG.clamp((w - 28.6) / 2, 0, 1)); R.x = -0.95 + q * 0.15; L.x = -0.95 - q * 0.45; fL.x = fR.x = -0.3; fL.y = -0.5; fR.y = 0.5; Bd.y = -0.9 * q; Bd.x = 0.22; Hd.x = 0.2; Hd.y = -0.3 * q; }
    else { const q = Math.sin((w - 31.6) / 2.4 * Math.PI); L.x = R.x = -0.8 - q * 0.3; fL.x = fR.x = -0.4; fL.y = -0.7; fR.y = 0.7; Bd.x = 0.22; Hd.x = 0.25; }
    if (near && w > 26) Hd.y = look * 0.7;
    return 12;
  }
  // ---- the neighbour at the well (Bobby, 2026-12-27: she stood out on the paving and only moved her hands up and
  // down). Now she stands at the rim and works through a half-minute round with the real rope and bucket: lowers it,
  // hauls it up hand over hand, tips it into her own jar, wipes her brow, then rests and looks about. When Mary draws
  // water, or stops to talk, she lets the bucket settle and rests until the well is free.
  const WELL_AT = [49.62, 38.78, Math.atan2(-1.62, -0.78)], ROUND = 30, HAUL0 = 3, HAUL1 = 9.6, REST0 = 14.2;
  let wellMary = false;                 // Mary has the bucket (drawWater)
  const _wA = new THREE.Vector3(), _wB = new THREE.Vector3(), _wC = new THREE.Vector3(), _wD = new THREE.Vector3(), _wq = new THREE.Quaternion();
  function wellKit(e) {
    const out = A.maps.out, W = out.wellParts; if (W.kit) return W.kit;
    const x = NazWorld.L.well.x, z = NazWorld.L.well.z, a = Math.atan2(WELL_AT[1] - z, WELL_AT[0] - x) + 0.66, ux = Math.cos(a), uz = Math.sin(a);
    const k = W.kit = { x, z, ux, uz, own: false, y: 1, seg: [], tilt: new THREE.Vector3(uz, 0, -ux) };
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1, 0.045), VG.solidMat("ropeV")); m.visible = false; out.group.add(m); k.seg.push(m); }          // axle to hand, hand to hand, the loose end
    k.jar = headJar(); k.jar.scale.setScalar(0.8); k.jar.position.set(x + ux * 1.02, 0.86, z + uz * 1.02); k.jar.userData.water.visible = false; out.group.add(k.jar);
    k.mouth = 0.86 + 4.3 * Blocky.V * 0.8;
    k.water = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 1, 8, 1, true), waterMat()); k.water.visible = false; out.group.add(k.water);
    return k;
  }
  const span = (m, a, b) => { _wD.subVectors(a, b); const l = _wD.length() || 0.001; m.position.copy(b).addScaledVector(_wD, 0.5); m.scale.y = l; m.quaternion.setFromUnitVectors(_up, _wD.divideScalar(l)); m.visible = true; };
  // put the bucket (and the rope down to it) somewhere: height y, swung out toward the jar by s (0..1), tipped by tip
  function wellBucket(k, y, s = 0, tip = 0) {
    const W = A.maps.out.wellParts, over = k.mouth + 0.32;
    W.bucket.position.set(k.x + k.ux * 0.84 * s, y + (over - y) * s, k.z + k.uz * 0.84 * s); W.bucket.quaternion.setFromAxisAngle(k.tilt, tip);
    _wA.set(k.x, 1.9, k.z); _wB.copy(W.bucket.position); _wB.y += s ? 0.15 * s - 0.1 * (1 - s) : -0.1; span(W.rope, _wA, _wB);
  }
  function wellStep(e, t, L, R, fL, fR, Bd, Hd) {
    const k = wellKit(e), dt = Math.min(0.1, Math.max(0, A.t - (e.pt || 0))), W = A.maps.out.wellParts;
    const here = e.map === "out" && Math.hypot(e.x - k.x, e.z - k.z) < 2.2;
    if (e.wt == null) e.wt = REST0 + 4;
    const working = e.wt < REST0;
    if (working && (wellMary || e.talking || !here)) { e.wt = REST0 + 2.2; }
    else if (!(e.wt >= ROUND - 0.1 && (wellMary || e.talking || !here))) e.wt = (e.wt + dt) % ROUND;          // a new round waits until the well is free
    const w = e.wt; e.busy = w < REST0;
    for (const m of k.seg) m.visible = false;
    k.water.visible = false;
    if (w >= REST0) {
      // hand back the bucket: it settles to its usual place
      if (k.own && !wellMary) { k.y += (1 - k.y) * Math.min(1, dt * 5); if (Math.abs(1 - k.y) < 0.01) { k.y = 1; k.own = false; } wellBucket(k, k.y); }
      if (e.talking) return;
      if (w < REST0 + 3) { const q = Math.sin(t * 4.5) * 0.12; R.x = -1.55; R.z = 0.1; fR.x = -1.0; fR.y = 0.95 + q; L.x = -0.25; fL.x = -0.3; Bd.x = -0.1; Hd.x = -0.12; Hd.z = 0.06; }          // the back of a hand across her brow
      else if (w < REST0 + 8) { L.x = R.x = -0.5; L.z = 0.1; R.z = -0.1; fL.x = fR.x = -0.35; Bd.x = 0.14 + Math.sin(t * 1.3) * 0.02; Hd.x = 0.26; Hd.y = Math.sin(t * 0.7) * 0.12; }     // leaning on the rim, looking down into the water
      else chatBeat(e, t, false, L, R, fL, fR, Bd, Hd);
      return;
    }
    k.own = true;
    const near = Math.hypot(A.player.x - e.x, A.player.z - e.z) < 18;
    if (w < HAUL1) {
      // hand over hand: a hand reaches up the rope, closes, and pulls down while the other goes up for the next hold
      const down = w < HAUL0, per = down ? 1.5 : 2.2, u = (down ? w / per : (w - HAUL0) / per);
      const lift = (p) => { p -= Math.floor(p); return p < 0.55 ? 1 - sm(p / 0.55) : sm((p - 0.55) / 0.45); };          // 1 high, 0 low
      const hl = down ? 1 - lift(u) : lift(u), hr = down ? 1 - lift(u + 0.5) : lift(u + 0.5);
      L.x = -1.0 - hl * 0.95; R.x = -1.0 - hr * 0.95; L.z = -0.3; R.z = 0.3; fL.x = -0.75 + hl * 0.45; fR.x = -0.75 + hr * 0.45; fL.y = -0.65; fR.y = 0.65;
      Bd.x = down ? 0.16 : 0.1 - Math.cos(u * Math.PI * 4) * 0.07; Bd.y = (hl - hr) * 0.1; Hd.x = down ? 0.3 : 0.12;
      const g = down ? w / HAUL0 : (w - HAUL0) / (HAUL1 - HAUL0);
      k.y = down ? 1 - sm(g) : g + Math.sin(g * Math.PI * 12) * 0.012; if (!down && k.jar.userData.water.visible && g < 0.1) k.jar.userData.water.visible = false;
      wellBucket(k, k.y);
      if (near && e.c.bones) {
        const B = e.c.bones, l = B["hand.L"] || B.handL, r = B["hand.R"] || B.handR;
        if (l && r) {
          l.getWorldPosition(_wB); r.getWorldPosition(_wC); const hi = _wB.y > _wC.y ? _wB : _wC, lo = hi === _wB ? _wC : _wB;
          _wA.set(k.x, 1.95, k.z); span(k.seg[0], _wA, hi); span(k.seg[1], hi, lo); _wA.copy(lo); _wA.y = Math.max(0.3, lo.y - 0.45); span(k.seg[2], lo, _wA);
        }
      }
    } else {
      // swing it over the jar, tip, pour, and let it swing back
      const v = w - HAUL1, s = v < 1 ? sm(v) : v < 3.6 ? 1 : 1 - sm(Math.min(1, v - 3.6)), tip = v < 1 ? 0 : v < 1.5 ? sm((v - 1) / 0.5) : v < 3.1 ? 1 : v < 3.6 ? 1 - sm((v - 3.1) / 0.5) : 0;
      k.y = 1; wellBucket(k, 1, s, tip * 1.15);
      if (v > 1.4 && v < 3.2) {
        _wB.copy(W.bucket.position); _wB.x += k.ux * 0.16; _wB.z += k.uz * 0.16; _wA.set(k.x + k.ux * 1.02, k.mouth - 0.05, k.z + k.uz * 1.02); span(k.water, _wB, _wA);
        const thin = Math.min(1, (v - 1.4) * 5, (3.2 - v) * 4); k.water.scale.x = k.water.scale.z = Math.max(0.2, thin);
        if (v > 2) k.jar.userData.water.visible = true;
      }
      // both hands on the bucket's side, turned toward the jar
      L.x = R.x = -1.15 - tip * 0.15; L.z = -0.2; R.z = 0.2; fL.x = fR.x = -0.45 + tip * 0.15; Bd.x = 0.16 + s * 0.06; Bd.y = 0.45 * s; Hd.x = 0.2; Hd.y = 0.2 * s;
    }
  }
  function beast(kind, x, z, region, o = {}) {
    // Bobby's clay animals (sheep 0.95 tall beside the 1.95 adults; lambs smaller) when they're loaded, else the blocky ones
    const model = kind === "lamb" ? "sheep" : kind, tall = { sheep: 0.95, goat: 1.04, donkey: 1.6, chicken: 0.45 }[model];
    const clay = typeof Figures !== "undefined" && Figures.ready(model);
    const fc = clay ? Figures.creature(model, { height: Blocky.HEAD_TOP * 0.8 * (tall / 1.95) * (kind === "lamb" ? 0.66 : 0.92 + rnd() * 0.16) }) : null;
    const mesh = fc ? fc.group : animal(kind), e = A.makeEnt({ kind: "animal", mesh, map: o.map || "out", x, z, face: rnd() * 6, r: kind === "chicken" ? 0.16 : kind === "donkey" ? 0.5 : 0.36, name: o.name });
    e.region = region; e.walk = kind === "chicken" ? 1.3 : 0.8; e.wait = rnd() * 3; e.akind = kind; e.noTag = o.noTag; e.seed = rnd() * 10; e.talk = o.talk; e.talkLabel = o.talkLabel;
    e.update = beastUpdate; e.anim = beastAnim; e.baa = 6 + rnd() * 12; e.fc = fc;
    unstick(e);
    return e;
  }
  // animals never start inside a wall, manger, tree or fence: step to the nearest open spot
  function unstick(e) {
    const g = A.maps[e.map].grid, open = (x, z) => { const h = g.at(x, z); return h < 50 && g.maxAt(x, z, e.r) <= h + 0.34 && (!e.noTag || g.tagAt(x, z) !== e.noTag); };
    if (open(e.x, e.z)) return;
    for (let r = 0.25; r <= 3; r += 0.25) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, x = e.x + Math.cos(a) * r, z = e.z + Math.sin(a) * r; if (open(x, z)) { A.place(e, e.map, x, z, e.face); return; } }
  }
  function beastUpdate(e, dt) {
    const p = A.player;
    if (e.talking) { e.speed = 0; return; }
    // animals shy away from someone walking right at them
    const dp = Math.hypot(p.x - e.x, p.z - e.z);
    if (p.map === e.map && dp < 1.3 && e.akind !== "donkey") { e.target = [e.x + (e.x - p.x) * 2, e.z + (e.z - p.z) * 2]; e.wait = 0; }
    e.baa -= dt;
    if (e.baa < 0 && p.map === e.map && dp < 9) { e.baa = 10 + rnd() * 16; if (e.akind === "sheep" || e.akind === "lamb") { A.pop(e, e.akind === "lamb" ? "Meh-eh!" : "Baa!", 1.4); VGSound.play("baa", e.x, e.z, 16, 1, e.akind === "lamb"); } else if (e.akind === "goat") { A.pop(e, "Meh!", 1.2); VGSound.play("baa", e.x, e.z, 16, 1, true); } else if (e.akind === "chicken") { A.pop(e, "Bawk!", 1.0); VGSound.play("cluck", e.x, e.z, 13); } }
    if (!e.region) { e.speed = 0; return; }
    if (e.wait > 0) { e.wait -= dt; e.speed = 0; return; }
    if (!e.target) { const r = e.region; e.target = [r[0] + rnd() * (r[2] - r[0]), r[1] + rnd() * (r[3] - r[1])]; }
    const r = e.region; e.target[0] = VG.clamp(e.target[0], r[0], r[2]); e.target[1] = VG.clamp(e.target[1], r[1], r[3]);
    const was = [e.x, e.z];
    if (A.steer(e, e.target[0], e.target[1], dt, e.walk) || (e.stuck || 0) > 1 || (e.nav && e.nav.fail)) { e.target = null; e.wait = 1 + rnd() * 4; e.stuck = 0; }
    if (Math.hypot(e.x - was[0], e.z - was[1]) < 1e-4 && e.speed) e.speed = 0;
  }
  function beastAnim(e, dt) {
    const m = e.mesh;
    if (e.fc) {
      m.position.set(e.x, e.y, e.z);
      let d = e.turn - m.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; m.rotation.y += d * Math.min(1, dt * 6);
      const p = A.player, dp = p && p.map === e.map ? Math.hypot(p.x - e.x, p.z - e.z) : 99;
      Figures.setShadow(e.fc, dp < VG.api.figShadow());
      Figures.animateCreature(e.fc, { speed: e.speed || 0, dt, lod: dp > 16 ? 3 : dp > 10 ? 2 : 1 });
      return;
    } m.position.set(e.x, e.y + (e.speed > 0.1 ? Math.abs(Math.sin(A.t * 9 + e.seed)) * (e.akind === "chicken" ? 0.06 : 0.04) : 0), e.z);
    let d = e.turn - m.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; m.rotation.y += d * Math.min(1, dt * 6);
    const h = m.userData.head; if (h) h.rotation.x = e.speed > 0.1 ? 0 : 0.45 + Math.sin(A.t * 2 + e.seed) * 0.12;
    if (e.akind === "chicken" && e.speed < 0.1) m.children[0].rotation.x = Math.max(0, Math.sin(A.t * 3 + e.seed)) * 0.5;
  }

  // the spot just outside Mary's door (her house is placed in vg-world's layout)
  const maryDoor = () => { const h = NazWorld.L.houses.find((m) => m.id === "mary"); return { x: h.door, z: h.z1 + 0.7 }; };

  // ------------------------------------------------------------ pages and notes
  const NOTES = [
    { id: "brow", icon: "cliff", x: 5, z: 42, title: "The brow of the hill", text: "Luke 4:29 says Nazareth was built on a hill, with a steep brow nearby. Years later, angry townspeople would lead Jesus to this edge, but he passed through the midst of them and went his way (Luke 4:30).", tag: "Scripture: Luke 4:16-30" },
    { id: "threshing", icon: "wheat", x: 6.6, z: 33.4, title: "The threshing floor", text: "After harvest, sheaves were spread on a hard, flat floor and trampled or crushed with a sledge. Then the grain was tossed into the wind: the light chaff blew away and the heavy grain fell back (compare Ruth 3:2 and Matthew 3:12).", tag: "Daily life" },
    { id: "press", icon: "olive", x: 29.3, z: 54.5, title: "The olive press", text: "Olives were crushed under a heavy stone and the pulp pressed for oil, used for lamps, cooking and anointing. Rock-cut presses, cisterns and storage pits have been found on the slopes of ancient Nazareth.", tag: "Daily life and archaeology" },
    { id: "tekton", icon: "saw", x: 29, z: 18.8, title: "The carpenter", text: "Joseph is called a carpenter (Greek: tekton) in Matthew 13:55, and Jesus is called one too in Mark 6:3. A tekton was a builder who worked mostly in wood, and sometimes stone: doors, roof beams, ploughs and yokes.", tag: "Scripture: Matthew 13:55, Mark 6:3" },
    { id: "well", icon: "jar", x: 45.5, z: 40.5, title: "Water for the day", text: "Every household needed water, and women usually carried it home in clay jars, often on the head or shoulder. Nazareth's water came from a spring. Today a fountain called Mary's Well marks the traditional spot.", tag: "Tradition, not Scripture: the Gospels don't name Nazareth's spring. We show it as a well." },
    { id: "road", icon: "road", x: 51.1, z: 66.5, title: "A village no one expected", text: "Nazareth was a small farming village of perhaps a few hundred people. It is never named in the Old Testament, which is why Nathanael later asked, \"Can there any good thing come out of Nazareth?\" (John 1:46).", tag: "Scripture: John 1:45-46" },
    { id: "synagogue", icon: "scroll", x: 57.7, z: 25.5, title: "The synagogue", text: "Luke 4:16 says that in Nazareth, \"as his custom was, he went into the synagogue on the sabbath day, and stood up for to read.\" The village met there to hear the Law and the Prophets read and explained.", tag: "Scripture: Luke 4:16. No synagogue building from this time has been found at Nazareth, so ours is a guess." },
    { id: "market", icon: "coin", x: 52, z: 47.8, title: "Small coins", text: "A village market traded grain, oil, figs, pots and cloth. The smallest bronze coin was the lepton, the \"mite\". Jesus later praised a poor widow who gave two of them, \"all that she had\" (Mark 12:41-44).", tag: "Scripture: Mark 12:41-44" },
    { id: "pasture", icon: "sheep", x: 77, z: 40.3, title: "Sheep and shepherds", text: "Flocks grazed on the hills by day and were brought into a fold at night. Jesus said the sheep know their shepherd's voice: \"he calleth his own sheep by name, and leadeth them out\" (John 10:3).", tag: "Scripture: John 10:1-5" },
    { id: "tower", icon: "tower", x: 70.5, z: 9.4, title: "The watchtower", text: "Hillside vineyards were cleared of stones, walled, and given a tower for a watchman at harvest. Isaiah describes it: \"And he fenced it, and gathered out the stones thereof, and planted it with the choicest vine, and built a tower in the midst of it\" (Isaiah 5:2). Jesus told a parable with the same picture (Mark 12:1).", tag: "Scripture: Isaiah 5:1-2, Mark 12:1" },
    { id: "potter", icon: "pot", x: 36.8, z: 45.3, title: "The potter's wheel", text: "Potters shaped jars, lamps and bowls on a wheel and fired them in a kiln. Jeremiah watched a potter whose vessel was marred, \"so he made it again another vessel\" (Jeremiah 18:3-4).", tag: "Scripture: Jeremiah 18:1-6" },
    { id: "weaver", icon: "spindle", x: 53.8, z: 35.6, title: "Spinning and weaving", text: "Wool and flax were spun with a spindle and woven on a loom at home, mostly by women (Proverbs 31:13, 19). At the cross, Jesus' coat was \"without seam, woven from the top throughout\" (John 19:23).", tag: "Scripture: Proverbs 31:19, John 19:23" },
  ];
  // Picking things up: the first of each kind is an item-get moment with a card; after that a short notice that fades
  // by itself, so collecting doesn't stop you every time (Bobby, 2026-12-19)
  function picked(api, kind, icon, name, firstText, small, text) {
    let first = false; saveV("k", (v) => { v.seenKinds = v.seenKinds || {}; if (!v.seenKinds[kind]) { v.seenKinds[kind] = 1; first = true; } });
    if (first) api.itemGet(icon, name, firstText); else api.toast(icon, small, text);
  }
  function saveV(key, fn) { try { const s = JSON.parse(localStorage.getItem("wwj.save") || "{}"); const v = s.village || (s.village = { pages: {}, notes: [] }); fn(v); localStorage.setItem("wwj.save", JSON.stringify(s)); } catch (e) { /* storage blocked */ } }
  // the player's own map pins (points of interest), kept with the village save: [{ x, z, c: colour index, n: number }]
  function pinsGet() { const p = loadV().pins; return Array.isArray(p) ? p : []; }
  function pinsSet(list) { saveV("pins", (v) => { v.pins = list; }); }
  const NOSAVE = { pages: {}, notes: [] };
  function loadV() { const v = VG.vload(); for (const k in v) return v; return NOSAVE; }          // read only; unpacked once per change (js/vg-core.js)
  let findMeshes = [];
  // ------------------------------------------------------------ things to pick up, throw and break (invented fun, not from Scripture)
  const POT_C = ["#b8704a", "#c88a5a", "#a8603a"];
  function potMesh(sz, col) {
    const fm = typeof Figures !== "undefined" && Figures.propMesh("pot", 0.68 * sz, col);
    if (fm) { const w = new THREE.Group(); fm.rotation.y = rnd() * 6.28; w.add(fm); return w; }
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }), m2 = new THREE.MeshStandardMaterial({ color: "#8a4a2a", roughness: 0.9 });
    const bx = (w, h, d, y, mat) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w * sz, h * sz, d * sz), mat); k.position.y = y * sz; g.add(k); return k; };
    bx(0.42, 0.5, 0.42, 0.25, m); bx(0.44, 0.06, 0.44, 0.22, m2); bx(0.24, 0.14, 0.24, 0.57, m); bx(0.3, 0.05, 0.3, 0.66, m);
    return g;
  }
  function stoneMesh() {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: "#9a9284", roughness: 1 });
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.26), m); k.position.y = 0.1; k.rotation.y = rnd() * 3; g.add(k);
    const k2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.18), m); k2.position.set(0.04, 0.24, 0.02); g.add(k2);
    return g;
  }
  const OWNER_LINES = ["Mary! That was a good pot!", "Oh! Mind the jars, child.", "Another one? The potter will be pleased.", "Careful! Those aren't cheap.", "Ah, well. The potter will make another."];
  const HIT_LINES = ["Ow! Mary!", "Hey! What was that for?", "Oof! Watch where you throw!", "Mary, really!"];
  function setupProps(api) {
    api.clearProps();
    L().pots.forEach((p, i) => { const col = POT_C[i % 3]; api.addProp({ map: "out", x: p.x, z: p.z, r: 0.28 * p.s, mesh: potMesh(p.s, col), color: col, name: "clay pot", kind: "pot" }); });
    L().stones.forEach(([x, z]) => api.addProp({ map: "out", x, z, r: 0.2, mesh: stoneMesh(), color: "#9a9284", name: "stone", kind: "stone", breakable: false, respawn: 0 }));
    // a few in the homes too
    if (api.maps.potter) [[2.0, 2.2], [3.0, 2.0]].forEach(([x, z], i) => api.addProp({ map: "potter", x, z, r: 0.25, mesh: potMesh(0.8, POT_C[i]), color: POT_C[i], name: "clay pot", kind: "pot" }));
    const st = api.state; st.broken = 0;
  }
  function propReact(api, pr, hit) {
    if (hit && hit.look && hit.kind === "npc") { api.pop(hit, HIT_LINES[(rnd() * HIT_LINES.length) | 0], 2.4); return; }
    if (hit) return;
    // whoever is nearest (and grown) says something about the broken jar
    let best = null, bd = 8;
    for (const e of api.ents) if (e.kind === "npc" && e.look && e.map === pr.map && e.mesh && e.mesh.visible && (e.scale || 0.8) > 0.7) { const d = Math.hypot(e.x - pr.x, e.z - pr.z); if (d < bd) { bd = d; best = e; } }
    if (pr.kind === "reject") return;          // the potter's cracked rejects are meant to be smashed
    if (best) { api.faceTo(best, pr.x, pr.z); api.pop(best, OWNER_LINES[(rnd() * OWNER_LINES.length) | 0], 2.6); }
    // making it right: Mary pays the owner back if she has a coin
    if (api.coins() > 0) setTimeout(() => api.addCoins(-1, "You paid to replace the pot"), 900);
  }
  const L = () => NazWorld.L;
  // the top award: every task done and every badge earned in Nazareth
  // Bobby 2026-12-19: at 100% the robe never came. The main story's "done" isn't in the saved day (only side
  // tasks are), so after any Continue the check failed, and it only ran when a task or badge was finished.
  // Now the story counts as done once Mary's chapter is (or it's the next morning), a side task counts by its
  // badge as well, and the check also runs when a saved game loads (checkGrandSoon).
  const GRAND_TASKS = { barley: "helper", kid: "found", lost: "finder", bread: "baker", wool: "spinner" };
  function grandReady(api) {
    const v = loadV(), qs = api.quests(), got = v.badges || [], st = api.state || {};
    const done = (id) => !!qs.find((q) => q.id === id && q.done);
    const story = done("main") || (v.done || []).includes("mary") || ["road", "leaving"].includes(st.stage);
    return story && Object.keys(GRAND_TASKS).every((id) => done(id) || got.includes(GRAND_TASKS[id])) && BADGES.every((b) => b.secret || b.bonus || got.includes(b.id));
  }
  function checkGrand(api) {
    if (api.player.name !== "Mary" || loadV().grand || !grandReady(api)) return;
    if (typeof VGNight !== "undefined" && VGNight.asleep()) return;          // the village is asleep: the party waits for the morning (js/vg-night.js calls again)
    if (typeof VGCheer !== "undefined" && VGCheer.busy()) return;          // the 100% celebration calls again when it's over
    saveV("g", (v) => { v.grand = true; v.owned = [...new Set([...(v.owned || []), "festival"])]; });
    if (typeof Figures !== "undefined") Figures.load("mary_golden").catch(() => {});          // ready by the time the card is closed
    setTimeout(() => {
      api.addCoins(10, "Friend of Nazareth");
      api.end({ title: "Friend of Nazareth", sub: "Every task done, every badge earned. Nazareth will remember your kindness.",
        html: "<p style='text-align:center;font-size:42px;margin:4px 0'>✨🏅✨</p><p style='text-align:center'>Reward: Mary's golden <b>Festival robe</b>, kept for feast days, and 10 prutah.<br><small>You can take it off or put it on again from Items in the pause menu.</small></p>",
        buttons: [{ label: "Put on the festival robe", fn: () => robeMoment(api) }, { label: "Later", fn: () => api.flash("The festival robe is in Items in the pause menu.", 3) }] });
    }, 1800);
  }
  // a saved game that's already at 100% gets the award once the welcome card is gone
  function checkGrandSoon(api) { setTimeout(() => checkGrand(api), 1200); }
  // the robe is put on: the screen fades, Mary comes back in the golden model, and she looks herself over.
  // The camera stays where it is the whole time (Bobby gets motion sick from camera moves).
  async function robeMoment(api) {
    const p = api.player; if (p.name !== "Mary") return;
    api.lock(true);
    try {
    await api.fade(true, 700);
    try { if (typeof Figures !== "undefined") await Promise.race([Figures.load("mary_golden"), api.wait(8000)]); } catch (e) { console.warn("golden robe", e); }
    wearId(api, "festival");
    p.face = p.turn = 0; if (p.mesh) p.mesh.rotation.y = 0; if (p.c) p.c.turn = 0;          // facing the camera
    await api.wait(250);
    await api.fade(false, 800);
    Sound.sfx("chime");
    const c = p.c, shown = c && c.glb && typeof Figures !== "undefined" ? Figures.play(c, "Admire", 0.5) : Promise.resolve(false);
    await Promise.race([shown, api.wait(12000)]);
    api.toast("✨", "Festival robe", "Kept for feast days");          // after her look, so it doesn't cover her
    } finally { api.ui.fade.classList.remove("on"); api.lock(false); }          // a slow line or a lost picture never leaves her standing in the dark
  }
  function gritBreak(api, pr) {
    const st = api.state; st.broken = (st.broken || 0) + 1; if (st.broken >= 5) api.badge("oops");
    if (pr.kind === "reject") { st.grit = (st.grit || 0) + 1; }          // no coins for smashing any more (Bobby, 2026-12-13): coins come from lost and found
    else propReact(api, pr, null);
  }

  // ------------------------------------------------------------ badges, wildflowers, and the side tasks (all invented, true to village life)
  const BADGES = [
    { id: "hello", icon: "👋", title: "Good morning, Nazareth", desc: "Talk to 10 different villagers." },
    { id: "steady", icon: "💧", title: "Steady hands", desc: "Bring the water home with 90% or more still in the jar." },
    { id: "helper", icon: "🌾", title: "A helping hand", desc: "Grind barley for the widow." },
    { id: "found", icon: "🐐", title: "Back to the flock", desc: "Carry the lost kid back to the flock." },
    { id: "flowers", icon: "🌺", title: "Flowers of the field", desc: "Find all 20 red anemones around the village." },
    { id: "notes", icon: "✦", title: "Note keeper", desc: "Find every Nazareth note." },
    { id: "explorer", icon: "🧭", title: "Village explorer", desc: "Visit every part of Nazareth." },
    { id: "oops", icon: "🏺", title: "Butterfingers", desc: "Break 5 clay pots (the potter's cracked rejects count)." },
    { id: "finder", icon: "🔍", title: "Lost and found", desc: "Give back every lost thing in Nazareth (see Lost & Found in the pause menu)." },
    { id: "road", icon: "💧", title: "Ready for the road", desc: "Finish the trading road, from dried figs to a water skin." },
    { id: "kind", icon: "🤲", title: "Water for the widow", desc: "Fill the widow's water jar at the well and carry it to her." },
    { id: "home", icon: "🏠", title: "A cozy home", desc: "Buy every keepsake at the market for Mary's house." },
    { id: "baker", icon: "🫓", title: "Fresh from the oven", desc: "Bake barley bread in a clay oven." },
    { id: "spinner", icon: "🧶", title: "Spindle and distaff", desc: "Spin wool into yarn on the weaver's spindle." },
    // a bonus (hide and seek, js/vg-hide.js): counted on the badge page, not needed for Friend of Nazareth or the close screen
    { id: "seek", icon: "🙈", title: "Ready or not", desc: "Find all four children in a game of hide and seek. Talk to the children by the well with empty hands.", bonus: true },
    // a secret bonus (Bobby's Gospel Bob cave, js/vg-cave.js): not needed for Friend of Nazareth or the close screen's count
    { id: "cave", icon: "🪔", title: "A light in the dark", desc: "A secret. Listen for a voice in the hills behind Mary's house.", secret: true },
    { id: "tower", icon: "🗼", title: "Upon the tower", desc: "A secret. The watchtower on the high terrace is shut. Its stone table holds a verse.", secret: true },
  ];
  const FLOWERS = [[7.5, 31], [25.5, 27], [42, 66], [62, 68], [90, 52], [76, 40], [3.5, 56], [23, 50.5], [50, 50.5], [70, 12],
    // ten more, hidden harder (Bobby, 2026-12-13: the watchtower's lookout shows the ones still missing). Added at the end so saved finds keep their numbers.
    [36.6, 57.3], [7.3, 16.3], [73.3, 19.3], [59, 15.2], [91.3, 66.8], [80.2, 46.8], [14, 40.3], [17.3, 3.3], [70.6, 68.8], [29.2, 40.4]];
  let flowerGeo = null, flowerMats = null;
  function flowerMesh() {
    if (!flowerGeo) { flowerGeo = new THREE.BoxGeometry(1, 1, 1); flowerMats = [new THREE.MeshStandardMaterial({ color: "#d8283a", emissive: "#601018", emissiveIntensity: 0.35 }), new THREE.MeshStandardMaterial({ color: "#3a6a2a" }), new THREE.MeshStandardMaterial({ color: "#1a1418" })]; }
    const g = new THREE.Group();
    [[0, 0, 0], [0.16, 0.05, 0.1], [-0.12, -0.04, 0.12]].forEach(([x, dy, z]) => {
      const st = new THREE.Mesh(flowerGeo, flowerMats[1]); st.scale.set(0.03, 0.32 + dy, 0.03); st.position.set(x, (0.32 + dy) / 2, z); g.add(st);
      const pe = new THREE.Mesh(flowerGeo, flowerMats[0]); pe.scale.set(0.16, 0.06, 0.16); pe.position.set(x, 0.33 + dy, z); pe.rotation.y = 0.6; g.add(pe);
      const c = new THREE.Mesh(flowerGeo, flowerMats[2]); c.scale.set(0.06, 0.03, 0.06); c.position.set(x, 0.37 + dy, z); g.add(c);
    });
    return g;
  }
  // ---- the day's rhythm (Bobby 2026-12-12: make the time of day matter). The hour follows Mary's chores; the
  // village follows the hour: old men and the sweeper take the midday heat in the shade of a tree, go back to it
  // in the afternoon, and at evening the sellers pack up, the ovens smoke for supper and the flock is gathered in.
  // (Invented village life; resting in the heat of the day, Genesis 18:1; sheep into the fold at night, John 10.)
  function dayPhase(st) {
    if (typeof VGClock !== "undefined" && VGClock.running) return VGClock.now().phase;          // the shared clock (js/vg-clock.js); Joseph's evening has none
    if (st.stage === "road") return "morning";          // the next morning (Luke 1:39): stalls open again
    if (["dusk", "angel", "done", "leaving"].includes(st.stage)) return "dusk";
    return ["morning", "morning", "noon", "afternoon", "dusk"][Math.min(4, st.chores || 0)];
  }
  function shadeSpot(api, x, z, taken) {
    const g = api.maps.out.grid, ok = (a, b) => { const h = g.at(a, b); return h < 50 && g.maxAt(a, b, 0.32) <= h + 0.34; };
    let best = null, bd = 14;
    for (const t of NazWorld.L.trees) {
      if (t.bg) continue; const d = Math.hypot(t.x - x, t.z - z); if (d >= bd) continue;
      for (const [ox, oz] of [[0.2, 0.95], [1.0, 0.45], [-0.8, 0.6], [0.2, -1.0]]) {
        const sx = t.x + ox, sz = t.z + oz;
        if (ok(sx, sz) && !taken.some((q) => Math.hypot(q[0] - sx, q[1] - sz) < 1.1)) { best = [sx, sz, Math.atan2(x - sx, z - sz)]; bd = d; break; }
      }
    }
    return best;
  }
  function goTo(e, x, z, act, face) { e.route = [[x, z, 1e6, act || null, face]]; e.ri = 0; e.wait = 0; e.curAct = null; }
  function rhythm(api) {
    const st = api.state, ph = dayPhase(st);
    if (st.phase === ph) return;
    const was = st.phase; st.phase = ph;
    const outs = api.ents.filter((e) => e.kind === "npc" && e.map === "out");
    for (const e of outs) if (!e.base && !e.route) e.base = { x: e.x, z: e.z, act: e.act, face: e.home };
    const resters = outs.filter((e) => e.base && ((e.name === "Old man") || e.name === "Sweeper"));
    if (ph === "noon") {
      const taken = [];
      for (const e of resters) { const sp = shadeSpot(api, e.base.x, e.base.z, taken); if (!sp) continue; taken.push(sp); goTo(e, sp[0], sp[1], "sit", sp[2]); e.resting = true; }
    } else if (was === "noon" || resters.some((e) => e.resting)) {
      for (const e of resters) if (e.resting) { e.resting = false; goTo(e, e.base.x, e.base.z, e.base.act, e.base.face); }
    }
    // evening: stalls close, the shepherd gathers the flock near the gate
    for (const e of outs) if (e.base && e.base.act === "sell") { e.act = e.curAct = ph === "dusk" || ph === "night" ? "pack" : "sell"; }
    const pa = NazWorld.L.pasture;
    if (pa) for (const e of api.ents) {
      if (e.map !== "out" || (e.akind !== "sheep" && e.akind !== "lamb")) continue;
      if (!e.region0) e.region0 = e.region;
      if (!e.region0 || e.region0[0] < pa.x0 - 1) continue;
      const gt = pa.gate || [pa.z0 + 2, pa.z0 + 6];
      e.region = ph === "dusk" || ph === "night" ? [pa.x0 + 1, gt[0] - 2, pa.x0 + 5, gt[1] + 2] : e.region0; e.target = null;
    }
    st.smokeK = ph === "night" ? 0.15 : ph === "dusk" ? 1.8 : ph === "noon" ? 0.7 : 1;
  }
  // ---- everyday life: clay bread ovens with smoke, cloth airing over the parapets, sparrows that scatter
  // (invented placement; daily bread in clay ovens, Luke 11:3; sparrows, Matthew 10:29)
  const OVENS = [[22.0, 45.6], [36.3, 32.4], [63.0, 31.8], [34.0, 58.6]];
  // rugs airing over the parapets, in Bobby's shawl textiles (the two over homes that are now his desert house went with the old roofs)
  const AIRING = [[32.6, 33.7, 22.95, 2.9, "shawl_terracottastripes"], [53.5, 54.6, 32.95, 2.8, "shawl_slatestriped"], [57.4, 58.5, 32.95, 2.8, "textile_stripedmantle"],
    [70.2, 71.4, 32.95, 2.8, "shawl_plumdiamond"]];
  const FLOCKS = [[11.2, 34.4], [44.0, 43.8], [61.5, 45.2], [47.2, 58.0], [24.5, 40.2], [70.5, 38.6]];
  let lifeGroup = null, lifeSolid = false, puffTex = null;
  function clothTex(col) {
    const cv = document.createElement("canvas"); cv.width = 32; cv.height = 64; const g = cv.getContext("2d");
    g.fillStyle = col; g.fillRect(0, 0, 32, 64); g.fillStyle = "rgba(255,255,255,.28)"; g.fillRect(0, 46, 32, 4); g.fillRect(0, 54, 32, 2);
    g.fillStyle = "rgba(0,0,0,.12)"; for (let x = 0; x < 32; x += 8) g.fillRect(x, 0, 2, 64);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function setupLife(api) {
    const out = api.maps.out, st = api.state;
    if (lifeGroup && lifeGroup.parent) lifeGroup.parent.remove(lifeGroup);
    lifeGroup = new THREE.Group(); out.group.add(lifeGroup);
    const clay = VG.mat("clay"), clayL = VG.mat("clayL"), dark = new THREE.MeshStandardMaterial({ color: "#2a1a12", roughness: 1 }), ash = new THREE.MeshStandardMaterial({ color: "#8a8478", roughness: 1 });
    const bx = (grp, w, h, d, x, y, z, m, shadow = true) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = shadow; k.receiveShadow = true; grp.add(k); return k; };
    if (!puffTex) { const cv = document.createElement("canvas"); cv.width = cv.height = 64; const g = cv.getContext("2d"), gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(0.6, "rgba(255,255,255,.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); puffTex = new THREE.CanvasTexture(cv); }
    st.smoke = [];
    for (const [x, z] of OVENS) {
      const gy = out.grid.at(x, z), y = gy > 50 ? 0 : gy, o = new THREE.Group(); o.position.set(x, y, z); lifeGroup.add(o);
      const fine = typeof VGProps !== "undefined" && VGProps.have;          // the modeled oven (js/vg-props.js)
      if (fine) { const k = new THREE.Mesh(VGProps.geo("oven"), VGProps.mat); k.scale.setScalar(0.86); k.castShadow = k.receiveShadow = true; o.add(k); }
      else { bx(o, 0.95, 0.42, 0.95, 0, 0.21, 0, clay); bx(o, 0.78, 0.24, 0.78, 0, 0.54, 0, clayL); bx(o, 0.46, 0.12, 0.46, 0, 0.72, 0, clay);
      bx(o, 0.3, 0.26, 0.04, 0, 0.2, 0.48, dark, false); }
      if (!fine) bx(o, 0.5, 0.05, 0.36, 0.1, 0.025, 0.72, ash, false);
      for (let i = 0; i < 3; i++) bx(o, 0.5, 0.08, 0.08, -0.75, 0.04 + i * 0.08, -0.2 + (i % 2) * 0.1, VG.mat("woodD"));
      if (!lifeSolid) out.grid.solid(x - 0.5, z - 0.5, x + 0.5, z + 0.5);
      for (let i = 0; i < 7; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: 0xe8e2d8, transparent: true, depthWrite: false, opacity: 0 }));
        lifeGroup.add(sp); st.smoke.push({ sp, x, y: y + 0.8, z, t: i / 7 * 6, seed: rnd() * 6 });
      }
    }
    lifeSolid = true;
    // world sounds (all made in code; see js/vg-sound.js)
    VGSound.clear();
    const pick = (k) => { const l = api.ents.filter((e) => e.akind === k && e.map === "out"); return l.length ? l[(rnd() * l.length) | 0] : null; };
    const hen = { e: null }; const henX = () => (hen.e = pick("chicken")) ? hen.e.x : -999, henZ = () => (hen.e ? hen.e.z : -999);
    VGSound.addEmitter("cluck", henX, henZ, 14, [1.8, 4.5], 1.6);
    const joseph = () => api.ents.some((e) => e.name === "Joseph" && e.map === "out" && Math.hypot(e.x - 42.6, e.z - 18.85) < 3);
    VGSound.addEmitter("hammer", 42.6, 18.85, 18, [3, 7], 2.4, joseph);
    VGSound.addEmitter("saw", 42.0, 19.5, 16, [7, 13], 1.8, joseph);
    const up = () => !(typeof VGNight !== "undefined" && VGNight.asleep());          // people at work: quiet at night
    VGSound.addEmitter("rustle", 11.4, 35.6, 12, [5, 9], 1.2, up);                 // winnowing at the threshing floor
    VGSound.addEmitter("grind", 26, 50.5, 13, [3, 6], 1.6, up);                       // the olive press
    VGSound.addEmitter("grind", 32.2, 35.4, 11, [2.5, 4.5], 1.4, up);              // a hand mill in the baking house
    VGSound.addEmitter("drip", 48, 38, 9, [3, 7], 1);
    for (const [x, z] of [[17, 62], [9, 57], [26, 60], [56, 12], [72, 10]]) VGSound.addEmitter("rustle", x, z, 14, [5, 11], 0.9);
    for (const [x, z] of OVENS) { VGSound.addEmitter("crackle", x, z, 8, [1.2, 3.2], 1.4, up); VGSound.addLoop("fire", x, z, 5, 0.45, up); }
    for (const [x, z] of FLOCKS) VGSound.addEmitter("chirp", x, z, 11, [2.5, 6], 1.5, () => (st.birds || []).some((b) => b.state === "ground" && Math.hypot(b.hx - x, b.hz - z) < 2.5));
    VGSound.addLoop("murmur", 63.5, 46, 18, 2, up);                                 // the market
    VGSound.addLoop("murmur", 48, 38.5, 13, 1.4, up);                               // talk at the well
    VGSound.addLoop("breeze", 48, 36, 999, 0.6);
    VGSound.addEmitter("rooster", henX, henZ, 30, [9, 20], 1.2, () => dayPhase(st) === "morning");
    // no evening crickets: their high trills beeped over the village song (Bobby 2026-12-15: "we only want the overworld sound")
    VGSound.start();
    for (const [xa, xb, z, top, col] of AIRING) {
      const m = new THREE.MeshStandardMaterial({ map: VG.clayTex(col), roughness: 0.95 }), w = xb - xa, cx = (xa + xb) / 2;
      bx(lifeGroup, w, 0.04, 0.5, cx, top + 0.38, z - 0.03, m);
      const hang = bx(lifeGroup, w, 0.95, 0.04, cx, top - 0.09, z + 0.22, m);
      hang.userData.sway = rnd() * 6;
      (st.airing || (st.airing = [])).push(hang);
    }
    st.airing = lifeGroup.children.filter((k) => k.userData.sway != null);
    // sparrows
    const brown = new THREE.MeshStandardMaterial({ color: "#8a6440", roughness: 1 }), cream = new THREE.MeshStandardMaterial({ color: "#e8d8b8", roughness: 1 }), beak = new THREE.MeshStandardMaterial({ color: "#3a2a1a" });
    st.birds = [];
    for (const [fx, fz] of FLOCKS) for (let i = 0; i < 4 + ((fx | 0) % 2); i++) {
      const hx = fx + (rnd() - 0.5) * 2.2, hz = fz + (rnd() - 0.5) * 1.6;
      const clay = typeof Figures !== "undefined" ? Figures.bird() : null;          // Bobby's clay sparrow (2026-12-27)
      if (clay) { clay.group.scale.setScalar(1.1 + rnd() * 0.15); lifeGroup.add(clay.group); st.birds.push({ g: clay.group, clay, hx, hz, x: hx, z: hz, y: 0, vy: 0, state: "ground", t: rnd() * 3, face: rnd() * 6, fx: 0, fz: 0, away: 0 }); continue; }
      const b = new THREE.Group(); const body = bx(b, 0.12, 0.1, 0.18, 0, 0.07, 0, brown); bx(b, 0.1, 0.05, 0.14, 0, 0.03, 0.01, cream, false);
      bx(b, 0.09, 0.09, 0.09, 0, 0.14, 0.1, brown, false); bx(b, 0.03, 0.03, 0.05, 0, 0.13, 0.17, beak, false); bx(b, 0.06, 0.03, 0.1, 0, 0.1, -0.13, brown, false);
      const wl = bx(b, 0.02, 0.04, 0.13, -0.07, 0.09, 0, brown, false), wr = bx(b, 0.02, 0.04, 0.13, 0.07, 0.09, 0, brown, false);
      lifeGroup.add(b); void body;
      st.birds.push({ g: b, wl, wr, hx, hz, x: hx, z: hz, y: 0, vy: 0, state: "ground", t: rnd() * 3, face: rnd() * 6, fx: 0, fz: 0, away: 0 });
    }
  }
  function updateLife(dt, api) {
    const st = api.state, t = api.t, p = api.player, out = api.maps.out;
    VGSound.update(dt, api);
    if (!st.smoke) return;
    if (api.cur.id !== "out") return;
    for (const s of st.smoke) {
      s.t += dt; const L = 6, u = (s.t % L) / L;
      const wob = Math.sin(s.t * 1.3 + s.seed) * 0.12;
      s.sp.position.set(s.x + u * 0.9 + wob, s.y + u * 3.2, s.z - u * 0.4);
      const sc = 0.35 + u * 1.3; s.sp.scale.set(sc, sc, 1);
      s.sp.material.opacity = Math.min(1, u * 6) * (1 - u) * 0.42 * (st.smokeK || 1);
    }
    for (const k of st.airing || []) { k.rotation.x = Math.sin(t * 1.7 + k.userData.sway) * 0.07; }
    const near = (b) => p.map === "out" && Math.hypot(p.x - b.x, p.z - b.z) < (p.speed > 3 ? 3.2 : 2.0);
    const roost = typeof VGNight !== "undefined" && VGNight.asleep();          // the sparrows have gone to roost
    for (const b of st.birds) {
      if (roost) { b.g.visible = false; continue; }
      b.t -= dt;
      if (b.state !== "away") b.g.visible = Math.abs(b.x - p.x) < 24 && Math.abs(b.z - p.z) < 24;          // sparrows too far off to see aren't drawn
      if (b.state === "ground") {
        const gy = out.grid.at(b.x, b.z); b.y = gy > 50 ? 0 : gy;
        if (b.t <= 0) { b.t = 0.4 + rnd() * 1.4; if (rnd() < 0.55) { const a = rnd() * 6.283; const nx = b.x + Math.cos(a) * 0.35, nz = b.z + Math.sin(a) * 0.35; if (Math.hypot(nx - b.hx, nz - b.hz) < 1.6) { b.face = Math.atan2(nx - b.x, nz - b.z); b.x = nx; b.z = nz; b.hop = 0.18; } } else b.peck = 0.3; }
        b.hop = Math.max(0, (b.hop || 0) - dt); b.peck = Math.max(0, (b.peck || 0) - dt);
        b.g.position.set(b.x, b.y + Math.sin((b.hop / 0.18) * Math.PI) * 0.1, b.z); b.g.rotation.set(b.peck > 0 ? 0.5 : 0, b.face, 0);
        if (b.clay) b.clay.setFlying(false); else b.wl.rotation.z = b.wr.rotation.z = 0;
        if (near(b)) { b.state = "fly"; const a = Math.atan2(b.x - p.x, b.z - p.z) + (rnd() - 0.5) * 1.2; b.fx = Math.sin(a); b.fz = Math.cos(a); b.face = a; b.vy = 2.6 + rnd(); b.t = 0; if (!st.birdSfx || t - st.birdSfx > 1) { st.birdSfx = t; VGSound.play("chirp", b.x, b.z, 10, 1.3); VGSound.play("rustle", b.x, b.z, 8, 0.6); } }
      } else if (b.state === "fly") {
        b.t += dt; b.x += b.fx * dt * 4.5; b.z += b.fz * dt * 4.5; b.y += b.vy * dt; b.vy = Math.max(0.6, b.vy - dt * 1.2);
        const fl = Math.sin(t * 40 + b.hx); if (b.clay) { b.clay.setFlying(true); b.clay.flap(fl); } else { b.wl.rotation.z = fl * 0.9; b.wr.rotation.z = -fl * 0.9; }
        b.g.position.set(b.x, b.y, b.z); b.g.rotation.set(-0.2, b.face, 0);
        if (b.t > 3) { b.state = "away"; b.g.visible = false; b.t = 8 + rnd() * 8; }
      } else if (b.state === "away") {
        if (b.t <= 0 && Math.hypot(p.x - b.hx, p.z - b.hz) > 6) { b.state = "ground"; b.x = b.hx + (rnd() - 0.5); b.z = b.hz + (rnd() - 0.5); b.g.visible = true; b.t = 0.5; }
      }
    }
  }
  // anemones not yet found (the watchtower's lookout shows them on the map)
  function flowersLeft() { const got = new Set(loadV().flowers || []); return FLOWERS.filter((_, i) => !got.has(i)); }
  function setupExtras(api) {
    const st = api.state, v = loadV();
    // villagers greeted and places visited are kept in the journal (Bobby 2026-12-15: progress reset on Continue)
    const mine = api.player.name === "Mary";
    // older saves keyed by a wandering spot are re-counted
    st.talked = new Set(mine ? (v.talked || []).filter((k) => /@.*,.*@/.test(k)) : []); st.areas = new Set(mine ? v.areas || [] : []); st.flowerObjs = [];
    const got = new Set(v.flowers || []);
    FLOWERS.forEach(([x, z], i) => { if (got.has(i)) return; const m = flowerMesh(); const y = Math.max(0, api.maps.out.grid.maxAt(x, z, 0.1)); m.position.set(x, y > 50 ? 0 : y, z); api.maps.out.group.add(m); st.flowerObjs.push({ i, x, z, m }); });
    setupLife(api);
    if (typeof VGCave !== "undefined" && api.player.name === "Mary") try { VGCave.install(api, { loadV, saveV, owned }); } catch (e) { console.warn("cave", e); }
    if (typeof VGTower !== "undefined" && api.player.name === "Mary") try { VGTower.install(api, { loadV, saveV, flowersLeft }); } catch (e) { console.warn("tower", e); }
    // the 100% celebration and its lasting rewards (js/vg-cheer.js)
    if (typeof VGCheer !== "undefined" && api.player.name === "Mary") try {
      VGCheer.install(api, { loadV, saveV, houseLamps, glowSprite, potMesh, lightName: () => (api.state && api.state.light) || "morning", items: (a) => sharedHooks.items(a), after: () => checkGrandSoon(api) });
    } catch (e) { console.warn("cheer", e); }
  }
  function teardownExtras(api) { for (const o of api.state.flowerObjs || []) o.m.parent && o.m.parent.remove(o.m); if (typeof VGNight !== "undefined") { VGNight.teardown(); VGClock.stop(); } if (typeof VGCave !== "undefined") VGCave.teardown(api); if (typeof VGTower !== "undefined") VGTower.teardown(api); if (typeof VGLost !== "undefined") VGLost.teardown(api); if (typeof VGHide !== "undefined") VGHide.teardown(api); if (typeof VGCheer !== "undefined") VGCheer.teardown(api); if (typeof VGGames !== "undefined") VGGames.teardown(api); }
  const gamesOn = () => typeof VGGames !== "undefined" && VGGames.active();          // a village game is up (js/vg-games.js): events wait
  function updateExtras(dt, api) {
    const st = api.state, p = api.player;
    updateLife(dt, api);
    if (typeof VGCave !== "undefined") VGCave.update(dt, api);
    if (typeof VGTower !== "undefined") VGTower.update(dt, api);
    if (typeof VGCheer !== "undefined" && (!gamesOn() || VGCheer.dancing())) VGCheer.update(dt, api);
    if (!st.flowerObjs) return;
    for (const o of st.flowerObjs) {
      if (o.got) continue;
      o.m.rotation.y = Math.sin(api.t * 1.3 + o.i) * 0.2;
      if (p.map === "out" && Math.hypot(p.x - o.x, p.z - o.z) < 0.8) {
        o.got = true; o.m.parent && o.m.parent.remove(o.m); Sound.sfx("catch");
        let n = 0; saveV("f", (v) => { v.flowers = [...new Set([...(v.flowers || []), o.i])]; n = v.flowers.length; });
        picked(api, "flower", "🌺", "Red anemone", `A red anemone! Wild anemones bloom red across the hills of Galilee in spring. Find them all (${n} of ${FLOWERS.length}).`, "Red anemone", `${n} of ${FLOWERS.length}`);
        if (n >= FLOWERS.length) api.badge("flowers");
      }
    }
  }
  const sharedHooks = {
    badges: BADGES,
    finds(api) { return typeof VGLost !== "undefined" && api.player.name === "Mary" ? VGLost.finds(api) : null; },
    items(api) {
      const st = api.state, v = loadV(), fl = (v.flowers || []).length, mary = api.player.name === "Mary";
      const worn = () => loadV().outfit || (owned("shawl") ? "shawl" : "plain");
      const wearable = (id, label) => ({ use: () => wearId(api, worn() === id ? "plain" : id), useLabel: () => (worn() === id ? "take it off" : label) });
      return [
        { icon: "🏺", name: "Mary's water jar", have: !!st.jarBought || (!!mary && st.stage && !["start", "jar", "buy"].includes(st.stage)), hint: "Mary's old jar is cracked. The potter's wife sells new ones for 3 prutah.", desc: "A clay jar carried on the head, filled each morning at the village well or spring.", era: "Drawing water was daily work, usually done by the women and girls of the house in the cool of the morning or evening.", verse: { ref: "John 4:28", text: "The woman then left her waterpot, and went her way into the city, and saith to the men," } },
        { icon: "◉", name: "Bronze prutah", have: (v.coinsEver || 0) > 0 || (v.coins || 0) > 0, count: v.coins || 0, hint: "Find coins swept from the dust, give back what neighbours have lost (see Lost & Found in the pause menu), and finish tasks and badges.", desc: "The smallest bronze coin in Judea and Galilee, minted by the rulers of the land. A day's wage was many of these.", era: "Villagers bought bread, oil and wool at market with coins like these, or traded goods directly.", verse: { ref: "Mark 12:42", text: "And there came a certain poor widow, and she threw in two mites, which make a farthing.", note: "The \u201cmite\u201d (lepton) was a tiny coin like the prutah" } },
        { icon: "🌺", name: "Red anemone", have: fl > 0, count: fl, hint: "Twenty grow hidden around Nazareth, some in very sneaky places.", desc: "Bright red wildflowers that cover the hills of Galilee every spring.", era: "Many think the \u201clilies of the field\u201d in Jesus' teaching may have included flowers like these. That is a guess, not something the text says.", verse: { ref: "Matthew 6:28", text: "And why take ye thought for raiment? Consider the lilies of the field, how they grow; they toil not, neither do they spin:" } },
        { icon: "🌾", name: "Barley flour", have: hadInv("flour"), count: inv("flour"), hint: "The widow by the south lane needs help.", desc: "Barley ground between two round millstones in a hand mill.", era: "Grinding grain for the day's bread was done at home, often by two women working one mill together.", verse: { ref: "Matthew 24:41", text: "Two women shall be grinding at the mill; the one shall be taken, and the other left." } },
        { icon: "🪔", name: "Clay oil lamp", have: owned("lamp"), hint: "Sold at the potter's stall in the market.", desc: "A small clay lamp with a wick that burns olive oil.", era: "Every home had lamps like this. A single lamp could light a whole one-room house.", verse: { ref: "Psalm 119:105", text: "Thy word is a lamp unto my feet, and a light unto my path." } },
        { icon: "🫓", name: "Barley loaves", have: hadInv("bread"), count: inv("bread"), hint: "Bake the widow's flour at a clay oven, or buy loaves at the bread stall.", desc: "Round, flat loaves baked in a clay oven.", era: "Barley bread was the everyday food of ordinary families. Wheat bread cost more.", verse: { ref: "John 6:9", text: "There is a lad here, which hath five barley loaves, and two small fishes: but what are they among so many?" } },
        { icon: "🟤", name: "Dried figs", have: hadInv("figs"), count: inv("figs"), hint: "Sold at the fig stall. Goats love them.", desc: "Figs dried in the sun and pressed into cakes or threaded on a cord.", era: "Dried figs kept for months and were a common food for journeys and lean seasons.", verse: { ref: "1 Samuel 25:18", text: "Then Abigail made haste, and took two hundred loaves, and two bottles of wine, and five sheep ready dressed, and five measures of parched corn, and an hundred clusters of raisins, and two hundred cakes of figs, and laid them on asses." } },
        { icon: "☁️", name: "Raw wool", have: hadInv("wool"), count: inv("wool"), hint: "The shepherd boy might trade some for something to eat.", desc: "A tuft of fresh-shorn wool, still smelling of sheep.", era: "Sheep were sheared in spring, and shearing time was a festive season (1 Samuel 25:7-8). Wool was spun into yarn at home.", verse: { ref: "Proverbs 31:13", text: "She seeketh wool, and flax, and worketh willingly with her hands." } },
        { icon: "🧶", name: "Skein of yarn", have: hadInv("yarn"), count: inv("yarn"), hint: "Spin raw wool on the weaver's spindle.", desc: "Even, strong yarn spun on a drop spindle, ready for the loom.", era: "Girls learned to spin young. The spindle hung and turned while the fingers drew out fibres from a distaff.", verse: { ref: "Proverbs 31:19", text: "She layeth her hands to the spindle, and her hands hold the distaff." } },
        { icon: "🫒", name: "Olive oil", have: owned("oil"), hint: "Sold at the olive stall.", desc: "Oil pressed from olives grown on the terraces around the village.", era: "Olive oil was used for cooking, for lamps, for medicine and for anointing.", verse: { ref: "Psalm 104:15", text: "And wine that maketh glad the heart of man, and oil to make his face to shine, and bread which strengtheneth man's heart." } },
        { icon: "🧣", name: "Madder-red shawl", have: owned("shawl"), hint: "Sold at the wool stall.", desc: "A woollen shawl dyed red with the root of the madder plant.", era: "Women spun and wove wool at home. Dyes came from plants like madder (red) and from shellfish for the costly purple.", verse: { ref: "Proverbs 31:13", text: "She seeketh wool, and flax, and worketh willingly with her hands." }, ...wearable("shawl", "wear it") },
        { icon: "🏺", name: "Golden water jar", have: owned("goldjar"), hint: "The reward for reaching 100% in Nazareth.", desc: "Mary's own clay jar, glazed gold, for finding everything in Nazareth. It sits on her treasure shelf at home.", era: "Families kept a few precious things on a shelf or in a wall niche of the house.", verse: { ref: "Luke 15:9", text: "And when she hath found it, she calleth her friends and her neighbours together, saying, Rejoice with me; for I have found the piece which I had lost." } },
        { icon: "✨", name: "Festival robe", have: owned("festival"), hint: "The reward for finishing every task and earning every badge in Nazareth.", desc: "A bright robe with golden trim, kept for feast days.", era: "Families kept their best garments for the pilgrim feasts and weddings.", verse: { ref: "Psalm 122:1", text: "I was glad when they said unto me, Let us go into the house of the LORD." }, ...wearable("festival", "wear it") },
      ];
    },
    hole(api) { const k = api.ents.find((e) => e.name === "Lost kid"); return k && api.state.kid === "seek" ? { map: k.map, x: k.x, y: k.y, z: k.z } : null; },
    onQuestDone(q, api) { checkGrand(api); },
    onBadge(b, api) { checkGrand(api); },
    collections(api) {
      const st = api.state, v = loadV(), ch = api.chapter || {};
      return [
        { label: "Pages of the account", n: (st.pages || []).length, of: (st.pageObjs || []).length },
        { label: "Nazareth notes", n: st.notes ? st.notes.size : 0, of: NOTES.length },
        { label: "Red anemones", n: (v.flowers || []).length, of: FLOWERS.length },
        { label: "Villagers greeted", n: (v.badges || []).includes("hello") ? 10 : Math.min(10, st.talked ? st.talked.size : 0), of: 10 },
        { label: "Keepsakes for Mary's home", n: KEEPSAKES.filter(owned).length, of: KEEPSAKES.length },
      ];
    },
    onTalk(e, api) {
      if (e.kind !== "npc" || !e.look) return; const t = api.state.talked, n0 = t.size;
      t.add(e.spawnKey || e.name + "@" + Math.round(e.x) + "," + Math.round(e.z));          // each villager counts once, however far they wander
      if (t.size !== n0 && t.size <= 10 && api.player.name === "Mary") saveV("t", (v) => { v.talked = [...t].slice(0, 10); });
      if (t.size >= 10) api.badge("hello");
    },
    onArea(name, api) {
      const st = api.state; if (!st.areas) return;
      if (!st.areas.has(name)) { st.areas.add(name); if (api.player.name === "Mary") saveV("a", (v) => { v.areas = [...st.areas]; }); }
      const all = new Set(NazWorld.L.areas.map((a) => a.name)); if ([...all].every((n) => st.areas.has(n))) api.badge("explorer"); },
  };

  // the widow's barley: a hand mill (quern) at home; rotate the stick to turn the upper stone
  function widowTask(api, opt) {
    const st = api.state;
    const w = person({ name: "Widow", look: { ...C.villager2, robe: "#4a3e52", hair: "#cfc6ba", veil: "#6a5a70" }, x: 41.6, z: 53.15, face: 0.2, act: "sit", greet: ["Good day, child."] });
    const bang = textSprite("!"); bang.position.set(0, Blocky.HEAD_TOP + 0.55, 0); w.c.rig.add(bang); w.bang = bang;
    st.barley = "offer";
    w.talk = () => st.barley === "offer" ? [
      "Ah, Mary. My hands shake too much to turn the millstone these days.",
      "Would you grind this barley for me on your mill at home? Then I can bake a little bread tonight.",
    ] : st.barley === "grind" ? ["The hand mill is in your house, child. Take your time."] : st.barley === "flour" ? [
      "Oh! Fine flour, and so much of it. Bless you, Mary.",
      "Here, take half home for your family. Bake it while the ovens are hot.",
      "The LORD sees kindness done in a small village, child.",
    ] : ["Bread tonight, thanks to you."];
    w.onTalked = () => {
      if (st.barley === "offer") { st.barley = "grind"; bang.visible = false; api.quest("barley", { title: "Barley for the widow", step: "Grind her barley at the hand mill in your house.", at: { map: "out", ...maryDoor() } }); }
      else if (st.barley === "flour") { st.barley = "done"; api.questDone("barley"); api.badge("helper"); addInv(api, "flour", 1, "The widow's gift: half the flour"); api.quest("bread", { title: "Bread from the oven", step: "Bake the flour at a clay oven. Look for the smoke rising around the village.", at: { map: "out", x: 36.3, z: 33.4 } }); }
    };
    // the mill in Mary's room
    const home = api.maps.mary; home.spots = home.spots.filter((s) => !s.task);
    home.spots.push({ task: true, x: 7.6, z: 5.8, r: 1.5, prio: 0.5, label: () => (st.barley === "grind" ? "Grind the barley" : st.barley === "done" ? "Grind barley for bread" : "The hand mill"), act: () => {
      // after the widow's barley, the family's own barley can be ground any time, so Mary can bake again (Bobby 2026-12-15)
      if (st.barley === "done") { grind(api, () => addInv(api, "flour", 1, "Ground at home. Bake it at a clay oven")); return; }
      if (st.barley !== "grind") { api.flash(st.barley === "offer" || !st.barley ? "The family's hand mill. Two round stones that grind grain into flour." : "The mill is swept clean."); return; }
      grind(api, () => { st.barley = "flour"; api.quest("barley", { step: "Bring the flour to the widow by the south lane.", at: { map: "out", x: 41.6, z: 53.2 } }); });
    } });
    return w;
  }
  // grinding is VGBread's job 1 (js/vg-bread.js, Bobby's pick 2026-12-12); the old rotate-the-stick game is gone
  async function grind(api, done) {
    const res = typeof VGBread !== "undefined" ? await VGBread.grind(api) : {}; if (res && res.stars) lastGrind = res;
    if (!res) return;
    api.flash("Fine barley flour, ready for the widow.", 3); done();
  }
  // the lost kid: it bolts when you come near, until it tires out
  function kidTask(api) {
    const st = api.state, pa = NazWorld.L.pasture;
    const boy = api.ents.find((e) => e.name === "Shepherd boy");
    const bang = textSprite("!"); bang.position.set(0, Blocky.HEAD_TOP + 0.55, 0); boy.c.rig.add(bang); boy.bang = bang;
    st.kid = "offer";
    const oldTalk = boy.talk;
    boy.talk = () => st.kid === "offer" ? [
      "Mary! One of the kids is missing. I counted twice!",
      "I think she slipped out toward the olive grove. Could you bring her back? She's quick, but she tires fast.",
    ] : st.kid === "seek" ? ["Did you find her? The olive grove, past the farmhouse!"] : st.kid === "done" ? ["All here now! Thank you, Mary!"] : oldTalk;
    boy.onTalked = () => { if (st.kid === "offer") { st.kid = "seek"; bang.visible = false; api.quest("kid", { title: "The lost kid", step: "Find the young goat in the olive grove and carry her back to the pasture.", at: { map: "out", x: 16, z: 63 } }); } };
    const kid = beast("goat", 14, 64, [8, 58, 24, 69], { name: "Lost kid" });
    kid.mesh.scale.setScalar(0.62); kid.shy = 0; kid.shyCd = 0;
    const baseUpd = kid.update;
    kid.update = (e, dt) => {
      const p = api.player; e.shyCd -= dt;
      if (!e.tired && p.map === e.map && Math.hypot(p.x - e.x, p.z - e.z) < 1.3 && e.shyCd <= 0) { e.shy++; e.shyCd = 1.2; api.pop(e, e.shy >= 3 ? "Meh-eh... (she's tired)" : "Meh-eh-eh!", 1.4); if (e.shy >= 3) { e.tired = true; e.region = null; e.speed = 0; } }
      if (e.tired) { e.speed = 0; return; }
      baseUpd(e, dt); if (e.speed > 0) e.speed *= 2.2;
    };
    kid.talkLabel = "Pick up the kid";
    kid.talk = () => {
      if (!kid.tired) return ["Meh!"];
      if (api.held) { api.flash("Set down what you're carrying first."); return null; }
      const why = api.canPickUp({ kind: "kid" }); if (why !== true) { api.flash(why); return null; }
      api.removeEnt(kid);
      const pr = api.addProp({ map: "out", x: kid.x, z: kid.z, r: 0.3, mesh: kid.mesh, name: "kid", kind: "kid", breakable: false, respawn: 0, noDrop: true });
      pr.mesh.rotation.set(0, 0, 0); api.pickUp(pr); api.flash("Carry her back to the pasture gate.", 3);
      if (st.kid !== "done") api.quest("kid", { title: "The lost kid", step: "Carry the kid back into the pasture.", at: { map: "out", x: 80, z: 37 } });
      return null;
    };
    st.kidDone = () => { if (st.kid === "done") return; st.kid = "done"; bang.visible = false; api.questDone("kid"); api.badge("found"); setTimeout(() => api.addCoins(2, "The shepherd boy's thanks"), 1200); api.say([{ who: "Shepherd boy", text: "You found her!" }], null, { speakers: { "Shepherd boy": boy } }); Sound.sfx("chime"); };
    st.kidCheck = () => {
      const h = api.held, p = api.player;
      if (!h || h.kind !== "kid" || p.map !== "out") return;
      if (p.x > pa.x0 + 0.6 && p.x < pa.x1 && p.z > pa.z0 && p.z < pa.z1) {
        api.dropHeld(); h.state = "gone"; h.respawn = 0; if (h.mesh.parent) h.mesh.parent.remove(h.mesh);
        const g = beast("goat", p.x + 1, p.z, [pa.x0 + 1, pa.z0 + 1, pa.x1 - 1, pa.z1 - 1], { noTag: 4, name: "Kid" }); g.mesh.scale.setScalar(0.62);
        st.kidDone();
      }
    };
  }

  // ------------------------------------------------------------ the potter's yard: cracked rejects smashed into grit for new clay (invented, true to the craft)
  const REJECTS = [[26, 42.3], [27.2, 42.6], [25.8, 43.7], [27.1, 43.9], [26.2, 45], [27.4, 45.2]];
  let rejectN = 0;
  function crackedPotMesh() {
    // Bobby's cracked grey kiln jars: the potter's apprentice's reject pile
    const fm = typeof Figures !== "undefined" && Figures.propMesh("kiln_jar", 0.74 + (rejectN++ % 3) * 0.04);
    if (fm) { const w = new THREE.Group(); fm.rotation.y = rnd() * 6.28; w.add(fm); return w; }
    const g = potMesh(0.95, "#9a8a78");
    const crack = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.34, 0.02), new THREE.MeshBasicMaterial({ color: "#2a1e18" })); crack.position.set(0.05, 0.28, 0.205); crack.rotation.z = 0.35; g.add(crack);
    const c2 = crack.clone(); c2.position.set(-0.07, 0.36, 0.205); c2.rotation.z = -0.5; c2.scale.y = 0.6; g.add(c2);
    return g;
  }
  let coinGeo = null, coinMat = null;
  function dropCoin(api, x, z, map) {
    if (!coinGeo) { coinGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.03, 12); coinMat = new THREE.MeshStandardMaterial({ map: VG.clayTex("bronze"), metalness: 0.6, roughness: 0.35, emissive: "#3a2008", emissiveIntensity: 0.5 }); }
    const m = new THREE.Mesh(coinGeo, coinMat); m.rotation.x = Math.PI / 2; m.castShadow = true;
    const y = Math.max(0, api.maps[map].grid.maxAt(x, z, 0.1)); m.position.set(x, y + 0.5, z); api.maps[map].group.add(m);
    api.state.coinObjs.push({ m, x, z, map, y, t: 0, vy: 3 });
  }
  function updateCoins(dt, api) {
    const p = api.player;
    for (const c of api.state.coinObjs || []) {
      if (c.got) continue;
      c.t += dt; c.vy -= 16 * dt; c.m.position.y = Math.max(c.y + 0.22, c.m.position.y + c.vy * dt); if (c.m.position.y <= c.y + 0.22) c.vy = 0;
      c.m.rotation.z += dt * 4;
      if (c.t > 0.45 && p.map === c.map && Math.hypot(p.x - c.x, p.z - c.z) < 0.9) { c.got = true; c.m.parent && c.m.parent.remove(c.m); api.addCoins(1, "A bronze prutah!"); }
    }
  }
  function potterTask(api) {
    const st = api.state; st.coinObjs = []; st.grit = 0; st.potterOK = false;
    const ap = person({ name: "Potter's apprentice", look: vlook("villager4", 6), x: 24.9, z: 45.9, face: Math.PI / 2, act: "work", greet: ["Mind the shards!"] });
    ap.talk = () => false ? [
      "Those grey jars cracked in the kiln. No good for oil or water now.",
      "We smash them to grit and mix the grit into new clay, so the next jars don't crack. Hard work for my arms!",
      "Help me? Pick one up and throw it down hard. My master pays a prutah for every jar you break. Just these grey ones, mind, not the neighbours' pots!",
    ] : ["Thanks again for the figs! I can work till sunset now.", "Cracked jars get ground to grit and mixed into new clay, so the next ones don't crack."];
    // a heap of old shards, and the rejects themselves
    const heap = new THREE.Group(), hm = new THREE.MeshStandardMaterial({ color: "#8a7a68", roughness: 1 });
    for (let i = 0; i < 26; i++) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.14 + rnd() * 0.16, 0.05, 0.12 + rnd() * 0.14), hm); k.position.set(24.6 + rnd() * 1.1, 0.03 + rnd() * 0.12, 42.1 + rnd() * 0.9); k.rotation.set(rnd(), rnd() * 3, rnd()); k.castShadow = true; heap.add(k); }
    VG.fuse(heap);
    api.maps.out.group.add(heap); st.heap = heap;
    for (const [x, z] of REJECTS) api.addProp({ map: "out", x, z, r: 0.27, mesh: crackedPotMesh(), color: "#9a8a78", name: "cracked jar", kind: "reject", respawn: 25 });
  }
  // ------------------------------------------------------------ items that matter (all invented, true to spring in a Galilean village)
  // Consumables live in the save as v.inv: { figs, flour, bread, wool, yarn }
  const INV = { figs: { icon: "🟤", name: "dried figs" }, flour: { icon: "🌾", name: "barley flour" }, bread: { icon: "🫓", name: "barley loaf" }, wool: { icon: "☁️", name: "raw wool" }, yarn: { icon: "🧶", name: "skein of yarn" } };
  function inv(id) { return (loadV().inv || {})[id] || 0; }
  // Bobby 2026-12-15: items that get used up (flour, loaves, wool, yarn) went grey again in Items once used.
  // An item stays "found" once Mary has had it; older journals are judged by the badges and steps behind each one.
  function hadInv(id) {
    const v = loadV(), b = v.badges || [], d = v.day || {};
    if ((v.invEver || {})[id] || (v.inv || {})[id] > 0) return true;
    if (id === "flour") return b.includes("helper") || b.includes("baker");
    if (id === "bread") return b.includes("baker") || (v.owned || []).includes("bread");
    if (id === "wool") return !!d.woolGiven || b.includes("spinner");
    if (id === "yarn") return b.includes("spinner");
    if (id === "figs") return (v.owned || []).includes("figs") || ((v.lost || {}).trade || 0) > 0;
    return false;
  }
  function addInv(api, id, n, why) {
    let c = 0; saveV("i", (v) => { v.inv = v.inv || {}; v.inv[id] = Math.max(0, (v.inv[id] || 0) + n); c = v.inv[id]; if (n > 0) { v.invEver = v.invEver || {}; v.invEver[id] = true; } });
    const it = INV[id]; if (why !== null && it) api.toast(it.icon, n > 0 ? `+${n} ${it.name}` : `${n} ${it.name}`, why || (n > 0 ? "Added to your items" : "Given away"));
    return c;
  }
  // a framed mini-game window over the village
  function overlay(api, title) {
    const el = document.createElement("div"); el.className = "vg-mg";
    el.style.cssText = "position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);width:600px;padding:14px 18px 12px;border-radius:18px;background:rgba(22,16,20,.94);border:2px solid rgba(240,199,94,.7);color:#fff3d6;text-align:center;font:700 17px Nunito,sans-serif;z-index:30;box-shadow:0 14px 44px rgba(0,0,0,.55)";
    el.innerHTML = "<div class=t style='font:800 24px Nunito,sans-serif;color:#f6d488;margin-bottom:8px;letter-spacing:.5px'></div><canvas width=1120 height=560 style='width:560px;height:280px;border-radius:12px;display:block;margin:0 auto'></canvas><div class=h style='margin-top:9px;min-height:22px'></div>";
    el.querySelector(".t").textContent = title; api.ui.screen.appendChild(el);
    const cv = el.querySelector("canvas"), g = cv.getContext("2d"); g.scale(2, 2);
    return { el, g, W: 560, H: 280, help: (s) => { const h = el.querySelector(".h"); if (h.textContent !== s) h.textContent = s; }, close: () => el.remove() };
  }
  const KEY = (n) => Input.glyph(n) || (n === "act" ? "X" : "A");
  function speakers(api) { return { speakers: { [api.player.name]: api.player } }; }

  // ---- baking barley bread in a tannur: knead, slap the round onto the hot inner wall, peel it off when golden
  async function bake(api) {
    const p = api.player; api.lock(true); p.pose = 1; api.mgInput = true;
    const ov = overlay(api, "Baking barley bread");
    let phase = "knead", kn = 0, last = null, t = 0, ang = 0, dir = 1, hot = (rnd() - 0.5) * 1.1, cook = 0, msg = "", msgT = 0;
    const loaves = [];
    for (;;) {
      const dt = (await api.frame()) || 1 / 30; if (!VG.isRunning()) { ov.close(); api.mgInput = false; return null; }
      t += dt; msgT -= dt;
      const a = Input.pressed("act"), h = Input.pressed("hop");
      if (phase === "knead") {
        if (a && last !== "a") { kn++; last = "a"; Sound.sfx("step"); } else if (h && last !== "h") { kn++; last = "h"; Sound.sfx("step"); }
        ov.help(`Knead the dough: press ${KEY("act")} and ${KEY("hop")} in turn (${Math.min(kn, 14)} of 14)`);
        if (kn >= 14) { phase = "slap"; Sound.sfx("select"); }
      } else if (phase === "slap") {
        ang += dir * dt * (1.5 + loaves.length * 0.45); if (ang > 1) { ang = 1; dir = -1; } if (ang < -1) { ang = -1; dir = 1; }
        ov.help(`Press ${KEY("act")} to slap the dough onto the glowing part of the wall`);
        if (a) {
          if (Math.abs(ang - hot) < 0.17) { phase = "bake"; cook = 0; lastStuck = ang; Sound.sfx("catch"); }
          else { msg = Math.abs(ang - hot) < 0.4 ? "Too cool there, it slid down. Again!" : "Plop! Into the ashes. Try again."; msgT = 1.5; Sound.sfx("denied"); }
        }
      } else if (phase === "bake") {
        cook += dt / 5.2;
        ov.help(`Peel the loaf off with ${KEY("act")} when it turns golden brown`);
        if (a || cook >= 1.05) {
          const q = cook < 0.5 ? "doughy" : cook <= 0.8 ? "golden" : "charred"; loaves.push(q);
          Sound.sfx(q === "golden" ? "chime" : "back");
          msg = q === "golden" ? "Golden and crisp!" : q === "doughy" ? "A little doughy in the middle." : "A bit charred. Still good to eat."; msgT = 1.8;
          if (loaves.length >= 2) { phase = "end"; t = 0; } else { phase = "slap"; hot = (rnd() - 0.5) * 1.1; ang = -hot > 0 ? -1 : 1; }
        }
      } else if (t > 1.9) break;
      if (phase === "end") ov.help("");
      drawOven(ov, phase, ang, hot, cook, kn, loaves, msgT > 0 ? msg : "", t);
    }
    ov.close(); p.pose = 0; api.mgInput = false; api.lock(false); return loaves;
  }
  function drawOven(ov, phase, ang, hot, cook, kn, loaves, msg, t) {
    const g = ov.g, W = ov.W, H = ov.H, cx = W / 2, cy = 175, R = 112;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#3a2a22"); bg.addColorStop(1, "#1c1410"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const th = (a) => -Math.PI / 2 + a * 1.15;
    // the clay oven, cut away so we can see inside
    g.fillStyle = "#b8794a"; g.beginPath(); g.ellipse(cx, cy + 10, R + 26, R + 18, 0, Math.PI, 0); g.lineTo(cx + R + 26, H); g.lineTo(cx - R - 26, H); g.fill();
    g.fillStyle = "#3a1c10"; g.beginPath(); g.ellipse(cx, cy + 10, R, R - 6, 0, Math.PI, 0); g.lineTo(cx + R, H); g.lineTo(cx - R, H); g.fill();
    // embers glowing at the bottom
    const eg = g.createRadialGradient(cx, H - 10, 10, cx, H - 10, 150); eg.addColorStop(0, `rgba(255,${150 + Math.sin(t * 7) * 30 | 0},60,.95)`); eg.addColorStop(0.5, "rgba(220,80,30,.45)"); eg.addColorStop(1, "rgba(120,30,10,0)"); g.fillStyle = eg; g.fillRect(cx - R, cy - R, R * 2, H);
    for (let i = 0; i < 18; i++) { const x = cx - 90 + ((i * 53) % 180), y = H - 14 - ((i * 17) % 22); g.fillStyle = i % 3 ? "#ff8a30" : "#ffd060"; g.globalAlpha = 0.6 + Math.sin(t * 6 + i) * 0.4; g.fillRect(x, y, 6, 4); }
    g.globalAlpha = 1;
    // the hot band on the wall
    if (phase === "slap") {
      const k = 0.75 + Math.sin(t * 8) * 0.25;
      for (const [lw, col] of [[34, `rgba(255,120,30,${0.35 * k})`], [22, `rgba(255,170,60,${0.7 * k})`], [10, `rgba(255,236,150,${0.95 * k})`]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.ellipse(cx, cy + 10, R - 12, R - 18, 0, th(hot - 0.17), th(hot + 0.17)); g.stroke(); }
    }
    const at = (a) => [cx + Math.cos(th(a)) * (R - 12), cy + 10 + Math.sin(th(a)) * (R - 18)];
    const loafCol = (c) => { const k = Math.min(1, c); const r = k < 0.65 ? 236 - k * 60 : 197 - (k - 0.65) * 300, gg = k < 0.65 ? 220 - k * 120 : 142 - (k - 0.65) * 300, b = k < 0.65 ? 180 - k * 150 : 82 - (k - 0.65) * 180; return `rgb(${Math.max(40, r) | 0},${Math.max(28, gg) | 0},${Math.max(18, b) | 0})`; };
    const disc = (x, y, col, s = 1) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, 24 * s, 17 * s, 0, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.18)"; g.beginPath(); g.ellipse(x - 6 * s, y - 5 * s, 9 * s, 5 * s, 0, 0, 7); g.fill(); for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(60,30,10,.35)"; g.fillRect(x - 12 * s + i * 6 * s, y - 2 + (i % 2) * 4, 3, 3); } };
    if (phase === "knead") {
      const sq = Math.sin(kn * Math.PI / 2) * 0.25;
      g.fillStyle = "#6a4a30"; g.fillRect(cx - 120, 40, 240, 26);
      disc(cx, 34, "#ecdcb4", 1.6 + sq); g.fillStyle = "#c89a70"; g.fillRect(cx - 70 + (kn % 2) * 20, 6 + (kn % 2) * 10, 34, 20); g.fillRect(cx + 36 - ((kn + 1) % 2) * 20, 6 + ((kn + 1) % 2) * 10, 34, 20);
    } else if (phase === "slap") { const [x, y] = at(ang); disc(x, y, "#ecdcb4"); g.strokeStyle = "rgba(255,240,200,.6)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 20); g.lineTo(x, y - 34); g.stroke(); }
    else if (phase === "bake") { const [x, y] = at(lastStuck); disc(x, y, loafCol(cook)); if (cook > 0.85) { g.fillStyle = "rgba(90,90,90,.5)"; g.beginPath(); g.arc(x + Math.sin(t * 3) * 6, y - 26 - (t * 20) % 20, 7, 0, 7); g.fill(); } }
    // done loaves on a cloth
    loaves.forEach((q, i) => { g.fillStyle = "#e8dcc0"; g.fillRect(24 + i * 74, 28, 66, 44); disc(57 + i * 74, 50, loafCol(q === "golden" ? 0.7 : q === "doughy" ? 0.35 : 0.95)); });
    // the doneness bar
    if (phase === "bake") {
      const bx = W - 150, by = 30, bw = 130; g.fillStyle = "#1a120e"; g.fillRect(bx - 2, by - 2, bw + 4, 18);
      const gr = g.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, "#ecdcb4"); gr.addColorStop(0.5, "#e0b060"); gr.addColorStop(0.7, "#b8783a"); gr.addColorStop(0.85, "#6a3a1a"); gr.addColorStop(1, "#201008"); g.fillStyle = gr; g.fillRect(bx, by, bw, 14);
      g.strokeStyle = "#7cf07c"; g.lineWidth = 2; g.strokeRect(bx + bw * 0.5, by - 3, bw * 0.3, 20);
      g.fillStyle = "#fff"; g.fillRect(bx + bw * Math.min(1, cook) - 2, by - 6, 4, 26);
      g.fillStyle = "#f6d488"; g.font = "700 12px Nunito,sans-serif"; g.textAlign = "center"; g.fillText("golden", bx + bw * 0.65, by + 32);
    }
    if (msg) { g.font = "800 20px Nunito,sans-serif"; g.textAlign = "center"; const w = g.measureText(msg).width + 30; g.fillStyle = "rgba(20,12,8,.75)"; g.fillRect(cx - w / 2, 236, w, 32); g.fillStyle = "#fff3d6"; g.fillText(msg, cx, 259); }
  }
  let lastStuck = 0, lastGrind = null;
  // a story playthrough also counts on the Nazareth Games board
  function noteGame(id, r) { if (typeof VGGames !== "undefined" && r) VGGames.note(id, VGGames.fromSpin(r)); }

  // ---- spinning wool: the Fleece to Yarn mini game lives in js/vg-spin.js (Bobby's pick, 2026-12-12)

  // ---- wiring the item loop into Mary's morning
  function economySetup(api, hooks) {
    const st = api.state, out = api.maps.out;
    out.spots = out.spots.filter((s) => !s.econ);
    // ovens: bake the widow's flour
    for (const [x, z] of OVENS) out.spots.push({ econ: true, x, z: z + 1.0, r: 1.5, prio: 0.3, label: () => (inv("flour") > 0 ? "Bake bread" : "Clay oven"), act: async () => {
      if (inv("flour") <= 0) { api.flash(st.barley === "done" ? "A clay oven (tannur). You need barley flour to bake: grind some at the hand mill in your house." : "A clay oven (tannur). Flat loaves are pressed onto its hot inside wall to bake.", 4); return; }
      if (hooks.jarOn && hooks.jarOn()) { api.flash("Set your water jar down at home first. You can't bake with a jar on your head!"); return; }
      api.faceTo(api.player, x, z); api.player.face = api.player.turn;
      const res = typeof VGBread !== "undefined" ? await VGBread.bake(api) : { loaves: await bake(api) }; if (!res) return; const loaves = res.loaves; if (typeof VGGames !== "undefined" && lastGrind && res.stars) { VGGames.note("bread", VGGames.fromBread(lastGrind, res)); lastGrind = null; }
      addInv(api, "flour", -1, null);
      if (!owned("bread")) { saveV("o", (v) => { v.owned = [...new Set([...(v.owned || []), "bread"])]; }); placeKeepsakes(api); addInv(api, "bread", 1, "One loaf for the family table, one to share"); if (KEEPSAKES.every(owned)) api.badge("home"); }
      else addInv(api, "bread", 2, "Two warm loaves");
      api.badge("baker"); api.questDone("bread");
      if (!st.woolGiven) api.quest("wool", { title: "A loaf to share", step: "The shepherd boy has watched the flock since before dawn. Take him a loaf.", at: { map: "out", x: 80.6, z: 36.8 } });
    } });
    // the shepherd boy trades wool for bread (spring is shearing time)
    const boy = api.ents.find((e) => e.name === "Shepherd boy");
    if (boy) {
      const t0 = boy.talk, o0 = boy.onTalked;
      boy.talk = (e) => {
        // he trades again whenever Mary brings bread and has no wool left to spin (Bobby 2026-12-15: replay the spinning)
        if (st.kid !== "offer" && inv("bread") > 0 && st.woolGiven && inv("wool") <= 0 && inv("yarn") <= 0) { st.boyTrade = true; return ["More barley bread? You're the kindest girl in Nazareth!", "Here, another fleece. The ewes have plenty to spare."]; }
        if (st.kid !== "offer" && inv("bread") > 0 && !st.woolGiven) { st.boyTrade = true; return ["Is that barley bread? Still warm? I've been out with the flock since before dawn!", "Trade you! We sheared the ewes yesterday. Take this wool, it's the softest of the lot."]; }
        return typeof t0 === "function" ? t0(e) : t0;
      };
      boy.onTalked = (e) => {
        if (st.boyTrade) { st.boyTrade = false; const again = st.woolGiven; st.woolGiven = true; addInv(api, "bread", -1, null); addInv(api, "wool", 1, "The shepherd boy's trade"); if (again && api.quests().some((q) => q.id === "wool" && q.done)) return; api.quest("wool", { title: "Wool for the weaver", step: "Spin the wool into yarn. The weaver will lend you her spindle.", at: { map: "out", x: 56, z: 33.6 } }); return; }
        if (o0) o0(e);
      };
    }
    // the weaver's spindle and distaff, and her trade
    const wr = api.maps.weaver;
    if (wr) {
      wr.spots = wr.spots.filter((s) => !s.econ);
      if (!st.spindle) {
        const sg = new THREE.Group(), wood = VG.mat("wood"), wool = new THREE.MeshStandardMaterial({ color: "#f2ece0", roughness: 1 });
        const bx = (w, h, d, x, y, z, m) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = true; sg.add(k); };
        bx(0.06, 1.0, 0.06, 0, 0.5, 0, wood); bx(0.3, 0.26, 0.3, 0, 1.08, 0, wool); bx(0.05, 0.42, 0.05, 0.32, 0.21, 0.06, wood); bx(0.18, 0.05, 0.18, 0.32, 0.06, 0.06, VG.mat("clay"));
        sg.position.set(3.9, 0.5, 1.2); wr.group.add(sg); st.spindle = sg;
      }
      const spunBefore = () => (loadV().badges || []).includes("spinner");
      wr.spots.push({ econ: true, x: 3.9, z: 1.7, y: 0.5, r: 1.5, prio: 0.4, label: () => (inv("wool") > 0 ? "Spin the wool" : spunBefore() ? "Practise spinning" : "Spindle and distaff"), act: async () => {
        // once Mary has spun, she can always practise on the weaver's own wool (no yarn for that; Bobby 2026-12-15)
        if (inv("wool") <= 0 && spunBefore()) { const r = await VGSpin.play(api); noteGame("spin", r); if (r && r.stars === 3) api.flash("Not a burr left, not a lump in it. Three stars!", 3); else if (r) api.flash("The weaver keeps the practice yarn. For your own, trade the shepherd boy a loaf for wool.", 4); return; }
        if (inv("wool") <= 0) { api.flash("A drop spindle and a distaff. “She layeth her hands to the spindle, and her hands hold the distaff” (Proverbs 31:19).", 5); return; }
        const res = await VGSpin.play(api); if (!res) return; noteGame("spin", res);
        if (res.stars === 3) api.flash("Not a burr left, not a lump in it. Three stars!", 3);
        addInv(api, "wool", -1, null); addInv(api, "yarn", 1, "Spun on the weaver's spindle"); api.badge("spinner");
        if (!api.quests().some((q) => q.id === "wool" && q.done)) api.quest("wool", { title: "Wool for the weaver", step: "Give the yarn to the weaver.", at: { map: "weaver", x: 2.2, z: 4.55 } });
      } });
      const w = api.ents.find((e) => e.name === "Weaver");
      if (w) {
        const t0 = w.talk, o0 = w.onTalked;
        w.talk = (e) => {
          if (inv("yarn") > 0) { st.weaverTrade = true; return owned("shawl") ? ["You spun this? Even and strong, not a lump in it!", "Here, three prutah for it. My daughter will weave it into a belt."] : ["You spun this? Even and strong, not a lump in it!", "A fair trade, then: this shawl, dyed red with madder root. It will suit you, Mary."]; }
          if (inv("wool") > 0) return ["Fresh wool! Pick the burrs out first, child, then use my spindle by the window. Keep it turning evenly, and pinch out the lumps."];
          return typeof t0 === "function" ? t0(e) : t0;
        };
        w.onTalked = (e) => {
          if (st.weaverTrade) {
            st.weaverTrade = false; addInv(api, "yarn", -1, null);
            if (owned("shawl")) api.addCoins(3, "The weaver bought your yarn");
            else { saveV("o", (v) => { v.owned = [...new Set([...(v.owned || []), "shawl"])]; }); wearId(api, "shawl"); api.toast("🧣", "Traded", "Madder-red shawl"); }
            api.questDone("wool"); return;
          }
          if (o0) o0(e);
        };
      }
    }
    // the lost kid can be lured with dried figs
    const kid = api.ents.find((e) => e.name === "Lost kid");
    if (kid) {
      const t0 = kid.talk, u0 = kid.update; let figT = 0, hasFigs = inv("figs") > 0;
      kid.talkLabel = () => (kid.follow ? "Pat the kid" : !kid.tired && hasFigs ? "Offer a dried fig" : "Pick up the kid");
      kid.talk = (e) => {
        if (kid.follow) { api.pop(kid, "Meh!", 1); return null; }
        if (!kid.tired && hasFigs) {
          addInv(api, "figs", -1, "She gobbled it up"); kid.follow = true; kid.region = null; api.pop(kid, "Mmm-eh!", 1.6); Sound.sfx("chime");
          api.flash("She'll follow you now. Lead her back to the pasture.", 3.5);
          api.quest("kid", { title: "The lost kid", step: "Lead the kid back into the pasture. She'll follow your figs.", at: { map: "out", x: 80, z: 37 } });
          return null;
        }
        return typeof t0 === "function" ? t0(e) : t0;
      };
      kid.update = (e, dt) => {
        figT -= dt; if (figT <= 0) { figT = 1; hasFigs = inv("figs") > 0; }
        const p = api.player;
        if (kid.follow) {
          const d = Math.hypot(p.x - e.x, p.z - e.z);
          if (p.map === e.map && d > 1.4) { api.steer(e, p.x, p.z, dt, d > 4 ? 3.2 : 2.2); e.speed *= 1.6; } else { e.speed = 0; api.faceTo(e, p.x, p.z); }
          const pa = NazWorld.L.pasture;
          if (st.kid !== "done" && e.x > pa.x0 + 0.6 && e.x < pa.x1 && e.z > pa.z0 && e.z < pa.z1) {
            kid.follow = false; e.region = [pa.x0 + 1, pa.z0 + 1, pa.x1 - 1, pa.z1 - 1]; e.noTag = 4; kid.talk = ["Meh-eh!"]; kid.talkLabel = "Pat the kid"; kid.update = u0; kid.tired = false;
            if (st.kidDone) st.kidDone();
          }
          return;
        }
        // she smells the figs: curious instead of skittish
        if (hasFigs && !kid.tired && p.map === e.map && Math.hypot(p.x - e.x, p.z - e.z) < 5) { e.speed = 0; api.faceTo(e, p.x, p.z); e.shyCd = 1; return; }
        u0(e, dt);
      };
    }
  }

  // the market: spend coins on keepsakes for Mary's house and a new shawl (all invented)
  const SHOP = {
    "Potter's wife": { title: "The potter's stall", sub: "Water jars, lamps and little jars from the wheel.", items: [{ id: "waterjar", icon: "🏺", name: "Water jar", desc: "A sturdy jar, fired hard, for carrying water on the head. Just what Mary needs now that her old one has cracked.", price: 3 }, { id: "lamp", icon: "🪔", name: "Clay oil lamp", desc: "A small lamp for the niche by Mary's bed. Every house in Nazareth burned olive oil for light.", price: 3 }] },
    "Bread seller": { title: "The bread stall", sub: "Barley loaves, baked this morning.", items: [{ id: "bread", icon: "🫓", name: "Basket of barley loaves", desc: "Round flat loaves for the family table. Barley bread was the food of ordinary village families.", price: 2 }] },
    "Fig seller": { title: "The fig stall", sub: "Dried figs from last summer's harvest.", items: [{ id: "figsHand", icon: "🟤", name: "Handful of dried figs", desc: "A sweet snack to carry. Goats love figs too... Buy as many as you like.", price: 1, consumable: "figs" }, { id: "figs", icon: "🟤", name: "String of dried figs", desc: "Pressed figs threaded on a cord to hang on the wall. They keep for months.", price: 2 }] },
    "Olive seller": { title: "The olive stall", sub: "Olives and oil from the press.", items: [{ id: "oil", icon: "🫒", name: "Jar of olive oil", desc: "Oil for the lamp, for cooking and for bread. A household treasure.", price: 3 }] },
    "Wool seller": { title: "The wool stall", sub: "Wool spun and dyed in the village.", items: [{ id: "shawl", icon: "🧣", name: "Madder-red shawl", desc: "A shawl dyed red with madder root. Mary wears it right away.", price: 4, outfit: { shawl: "#a8323a", headcloth: "#e8d0b0" } }, { id: "rope", icon: "🪢", name: "Goat-hair rope", desc: "A long coil of strong cord twisted from black goat hair. Long enough to reach the water in a deep cistern.", price: 2 }] },
  };
  const KEEPSAKES = ["lamp", "bread", "figs", "oil"];
  function owned(id) { return (loadV().owned || []).includes(id); }
  function marketSetup(api, wearJar) {
    for (const e of api.ents) {
      const sh = SHOP[e.name]; if (!sh || e.map !== "out") continue;
      const oldTalk = e.talk; e.talkLabel = "Talk / Buy";
      e.talk = () => { api.faceTo(e, api.player.x, api.player.z); api.shop({ ...sh, items: sh.items.map((it) => ({ ...it, owned: () => !it.consumable && (it.id === "waterjar" ? !!api.state.jarBought : owned(it.id)) })), hint: Array.isArray(oldTalk) ? oldTalk[0] : sh.sub, buy: (it) => buyItem(api, it, wearJar) }); return null; };
    }
    placeKeepsakes(api); api.state.wearJar = wearJar;
    const ow = loadV().outfit || (owned("shawl") ? "shawl" : "plain"); if (ow !== "plain" && (owned(ow))) wear(api, OUTFITS[ow], wearJar);
  }
  function buyItem(api, it, wearJar) {
    buyItem0(api, it, wearJar);
    // a bought tool or trade good moves its task on right away: the rope, the figs (Bobby, 2026-12-19)
    if (typeof VGLost !== "undefined" && VGLost.refresh) try { VGLost.refresh(); } catch (e) { /* */ }
  }
  function buyItem0(api, it, wearJar) {
    if (it.consumable) { addInv(api, it.consumable, 1, null); api.flash(`You have ${inv(it.consumable)} ${INV[it.consumable].name}.`, 2.4); return; }
    if (it.id === "waterjar") { api.state.jarBought = true; saveV("o", (v) => { v.owned = [...new Set([...(v.owned || []), it.id])]; }); if (api.state.onJarBought) api.state.onJarBought(); return; }
    saveV("o", (v) => { v.owned = [...new Set([...(v.owned || []), it.id])]; });
    if (it.outfit) wearId(api, it.id);
    else if (it.id === "rope") { api.itemGet("🪢", "Goat-hair rope", "You coil the rope over your shoulder. It's a tool now: see Lost & Found in the pause menu."); }
    else { placeKeepsakes(api); api.flash(`The ${it.name.toLowerCase()} is waiting in Mary's house.`, 3); }
    if (KEEPSAKES.every(owned)) api.badge("home");
  }
  const OUTFITS = { plain: { robe: LOOK.mary.robe, trim: LOOK.mary.trim, shawl: LOOK.mary.shawl, headcloth: LOOK.mary.headcloth }, shawl: { shawl: "#a8323a", headcloth: "#e8d0b0" }, festival: { robe: "#f4ecd8", trim: "#d8a840", shawl: "#c89a3a", headcloth: "#fff6e0" } };
  // the festival robe is its own clay model (Bobby's golden robe Mary); the other outfits keep her usual model
  function wear(api, outfit, wearJar) {
    const p = api.player; if (p.name !== "Mary") return;
    const gold = outfit === OUTFITS.festival, ok = typeof Figures !== "undefined";
    if (gold && ok && !Figures.ready("mary_golden")) { Figures.load("mary_golden").then(() => { if (loadV().outfit === "festival") wear(api, outfit, wearJar); }, () => {}); }
    p.fig = gold && ok && Figures.ready("mary_golden") ? "mary_golden" : "mary";
    api.setLook(p, { ...LOOK.mary, ...outfit }); if (wearJar) wearJar();
  }
  function wearId(api, id) { saveV("w", (v) => { v.outfit = id; }); wear(api, OUTFITS[id], api.state.wearJar); }
  // where the board's four prizes stand in Mary's room: x, z, and a height for the one that hangs on the wall
  const PRIZE_SPOTS = { lamb: [8.15, 0.65, 1.08], jar: [9.05, 0.9], hanging: [3.2, 0.62, 2.0], bowl: [5.0, 0.8] };
  function placeKeepsakes(api) {
    const room = api.maps.mary, st = api.state; if (!room) return;
    if (st.keep) for (const m of st.keep) m.parent && m.parent.remove(m);
    st.keep = [];
    const add = (g) => { const y = room.grid.maxAt(g.position.x, g.position.z, 0.15); if (y < 50 && !g.userData.wall) g.position.y = Math.max(0, y); g.traverse((n) => { if (n.isMesh) n.castShadow = true; }); room.group.add(g); st.keep.push(g); };
    const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o }), bx = (g, w, h, d, x, y, z, m) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); g.add(k); return k; };
    if (owned("lamp")) { const g = new THREE.Group(); bx(g, 0.5, 0.5, 0.4, 0, 0.25, 0, M("#7a5a3a")); bx(g, 0.24, 0.08, 0.14, 0, 0.54, 0, M("#b8704a")); bx(g, 0.05, 0.08, 0.05, 0.12, 0.62, 0, M("#ffd070", { emissive: "#ffb040", emissiveIntensity: 1.5 })); g.scale.setScalar(0.7); g.position.set(4.6, 0.5, 1.9); add(g); }
    if (owned("bread")) { const g = new THREE.Group(); bx(g, 0.6, 0.2, 0.6, 0, 0.1, 0, M("#c8a050")); for (let i = 0; i < 3; i++) bx(g, 0.3, 0.06, 0.3, -0.12 + i * 0.12, 0.23 + i * 0.05, 0, M("#d8a868")); g.position.set(3.4, 0.5, 5.6); add(g); }
    if (owned("figs")) { const g = new THREE.Group(); bx(g, 0.02, 0.9, 0.02, 0, 0.45, 0, M("#6a5030")); for (let i = 0; i < 6; i++) bx(g, 0.12, 0.1, 0.1, 0, 0.1 + i * 0.14, 0, M("#6a4028")); g.position.set(5.5, 0.5, 1.4); add(g); }
    if (owned("oil")) { const g = potMesh(0.8, "#c88a5a"); g.position.set(1.2, 0.5, 4.8); add(g); }
  }
  function setupFinds(api, ch) {
    for (const m of findMeshes) if (m.parent) m.parent.remove(m);
    findMeshes = [];
    const st = api.state; st.pages = []; st.notes = new Set(loadV().notes || []);
    const pagesObjs = [];
    // pages found before stay found (Bobby 2026-12-15: after the ending, the three pages reset in the village)
    const had = new Set(((loadV().pages || {})[ch.id]) || []);
    ch.pages.forEach((pg, i) => {
      const m = pageMesh(); m.position.set(pg.x, (pg.y || 0) + 0.9, pg.z); api.maps[pg.map].group.add(m); findMeshes.push(m);
      const got = had.has(i); if (got) { m.visible = false; st.pages.push(i); }
      pagesObjs.push({ ...pg, i, m, got });
    });
    st.pageObjs = pagesObjs;
    const out = api.maps.out;
    out.spots = out.spots.filter((s) => !s.note);
    st.noteObjs = [];
    for (const n of NOTES) {
      const gy = Math.max(0, out.grid.maxAt(n.x, n.z - 0.2, 0.05)), y = gy > 50 ? 0 : gy;
      const sign = signpost(n); sign.scale.setScalar(SIGN_S); sign.position.set(n.x, y, n.z - 0.2); out.group.add(sign); findMeshes.push(sign);
      // The sign blocks exactly where it stands: three round blockers across its 1.2 m width, so nobody walks between
      // the posts but you can walk right up beside it. (A grid box rounded out to 0.5 m cells made an invisible wall
      // about 0.7 m past each side; Bobby, 2026-12-19.)
      [-0.42, 0, 0.42].forEach((dx, k) => api.addSolid({ id: `sign-${n.id}-${k}`, map: "out", x: n.x + dx * SIGN_S / 1.1, z: n.z - 0.2, r: 0.2 }));
      const spr = signBadge(); spr.position.set(n.x, y + 2.35, n.z - 0.2); out.group.add(spr); findMeshes.push(spr);
      const spot = { note: true, x: n.x, z: n.z + 0.4, r: 1.9, label: "Read sign", prio: 0.2, act: () => {
        api.showNote(n); if (!st.notes.has(n.id)) { st.notes.add(n.id); saveV("n", (v) => (v.notes = [...st.notes])); if (st.notes.size >= NOTES.length) api.badge("notes"); }
        counts(api);
      } };
      out.spots.push(spot); st.noteObjs.push({ n, spr, y });
    }
    signsSolid = true;
    // tree trunks block at their real size (the walk grid only holds the cell under each trunk)
    NazWorld.L.trees.forEach((t, i) => { if (!t.bg) api.addSolid({ id: "trunk" + i, map: "out", x: t.x, z: t.z, r: 0.3 * (t.s || 1), nav: false }); });
    counts(api);
  }
  function peopleList() { return (A ? A.ents : []).filter((e) => e.kind === "npc" && e.map === "out" && e.mesh && e.mesh.visible).map((e) => ({ x: e.x, z: e.z, name: e.name && !/^(Villager|Child|Boy|Girl)/.test(e.name) ? e.name : null, color: e.look && e.look.robe })); }
  function signList() { const got = (A && A.state.notes) || new Set(); return NOTES.map((n) => ({ x: n.x, z: n.z, read: got.has(n.id), icon: n.icon })); }
  function counts(api) {
    const st = api.state;
    api.ui.pages.textContent = `${st.pages.length} / ${st.pageObjs.length}`;
    api.ui.notes.textContent = `${st.notes.size} / ${NOTES.length}`;
  }
  function updateFinds(dt, api, ch) {
    const st = api.state, p = api.player, t = api.t;
    for (const o of st.pageObjs) {
      if (o.got) continue;
      o.m.visible = api.cur.id === o.map;
      o.m.rotation.y = t * 1.5; o.m.position.y = (o.y || 0) + 0.9 + Math.sin(t * 2.4 + o.i) * 0.12;
      if (p.map === o.map && Math.hypot(p.x - o.x, p.z - o.z) < 0.85 && Math.abs(p.y - (o.y || 0)) < 1.2) {
        o.got = true; o.m.visible = false; st.pages.push(o.i);
        Sound.sfx("catch"); Input.rumble("page");
        picked(api, "page", "📜", "A page of the account", `Page found: ${o.ref}`, "Page found", o.ref); counts(api);
        saveV("p", (v) => { v.pages = v.pages || {}; v.pages[ch.id] = [...new Set([...(v.pages[ch.id] || []), o.i])]; });
      }
    }
    for (const o of st.noteObjs) { const read = st.notes.has(o.n.id); o.spr.visible = !read; if (!read) { o.spr.position.y = o.y + 2.35 + Math.sin(t * 2.6 + o.n.x) * 0.12; o.spr.material.opacity = 0.85 + Math.sin(t * 3 + o.n.z) * 0.15; } }
  }
  function pagesHtml(api, ch) {
    const got = new Set([...((loadV().pages || {})[ch.id] || []), ...api.state.pages]);
    return ch.pages.map((pg, i) => {
      if (!got.has(i)) return `<p class="miss"><b>${pg.ref}</b> · Not found yet. ${pg.hint}</p>`;
      let txt = ""; try { txt = Bible.passage(pg.ref).map((v) => v.text).join(" "); } catch (e) { txt = ""; }
      return `<p><b>${pg.ref}</b><br>${txt}</p>`;
    }).join("");
  }

  // ------------------------------------------------------------ dusk lamps on the houses (sprites, no extra lights)
  let lamps = null;
  function houseLamps(api) {
    if (lamps) return lamps;
    lamps = [];
    for (const h of NazWorld.L.houses) { const s = glowSprite(2.2, "255,190,110", 0); s.position.set(h.door + (h.lampDx || 0.9), (h.base || 0) + 2.1, h.z1 + 0.25); api.maps.out.group.add(s); lamps.push(s); }
    api.maps.out.onLight = (name) => lamps.forEach((s, i) => (s.material.opacity = name === "dusk" ? 0.55 : name === "night" ? (i % 3 === 0 ? 0.85 : 0.1) : 0));          // at night most homes are dark
    return lamps;
  }

  // ------------------------------------------------------------ the people of Nazareth
  const GREET = ["Shalom!", "Good morning!", "Peace be with you.", "Shalom, Mary!"];
  function morningFolk(api, o = {}) {
    wellMary = false;
    const hero = o.hero || "Mary";
    // at the well
    person({ name: "Neighbour", look: { ...LOOK.neighbour }, x: WELL_AT[0], z: WELL_AT[1], face: WELL_AT[2], act: "well", greet: ["Good morning!"],
      talk: () => (api.state.stage === "fetch" ? ["Good morning, Mary! The water is cool today.", "Draw it up with the rope, then walk gently. A full jar is heavy, and every hop throws some out."] : ["If your jar runs low, come back. The well won't mind."]) });
    person({ name: "Water carrier", look: vlook("villager2", 3), x: 47.5, z: 34.6, carry: "jar", role: 1, walk: 1.3, greet: GREET, route: [[46.4, 34.4, 0], [50.0, 35.5, 9, "chat", -0.1], [46.4, 34.4, 0], [41, 38, 0], [33, 38.3, 0], [31.5, 47.8, 4], [33, 38.3, 0], [41, 38, 0]],
      talk: ["Three trips before the sun is high. My arms will be strong as a farmer's!"] });
    // the workshop's floor is 0.25 up; the bench beside him hid that from place(), so his feet sank into the paving
    if (!o.noJoseph) person({ name: "Joseph", look: { ...LOOK.joseph }, x: 42.6, z: 18.85, face: 0, act: "work", greet: ["Shalom, Mary."],
      talk: ["Shalom, Mary.", "A new yoke for the farmer's ox. It has to fit well, or it will rub the poor beast raw.", "Mind the shavings, they get everywhere."] }).y = 0.25;
    // the market
    // market stalls (live 2026-12-12ze; wwj.stalls = "old" for the old ones): sellers stand in the booth right behind the counter and can be talked to across it
    const STALL2 = (() => { try { return localStorage.getItem("wwj.stalls") !== "old"; } catch (_) { return true; } })();
    const SZ = (z0, z1) => (STALL2 ? z1 : z0), TR = STALL2 ? 2.4 : undefined;
    person({ name: "Fig seller", look: vlook("villager2", 0), x: 58, z: SZ(41.7, 42), face: 0, act: "sell", talkR: TR, greet: ["Figs! Sweet figs!"], talk: ["Figs from the terraces, sweet as honey!", "The early figs are the best. Come back tomorrow, there'll be more."], cycle: true });
    person({ name: "Bread seller", look: vlook("villager3", 1), x: 63, z: SZ(40.8, 41), face: 0, act: "sell", talkR: TR, talk: ["Barley loaves, baked this morning. Barley is cheap, and it fills a hungry family."] });
    person({ name: "Potter's wife", look: vlook("villager2", 5), x: 68, z: SZ(41.8, 42), face: 0, act: "sell", talkR: TR, talk: ["These jars come from my husband's wheel. His house is west of the well, the reddish one. He never stops working!"] });
    person({ name: "Olive seller", look: vlook("villager1", 2), x: 60, z: SZ(47.2, 47.5), face: 0, act: "sell", talkR: TR, talk: ["Olives and oil. Oil for the lamp, oil for the bread, oil for a sore knee."] });
    person({ name: "Wool seller", look: vlook("villager4", 4), x: 66, z: SZ(47.2, 47.5), face: 0, act: "sell", talkR: TR, talk: ["Wool from the shepherd's flock, spun and dyed. The red comes from madder root."] });
    person({ name: "Shopper", look: vlook("villager2", 7), x: 57, z: 45.6, greet: GREET, route: STALL2 ? [[57, 44.2, 3, "chat", Math.PI], [62, 45.6, 2], [67, 44.2, 3, "chat", Math.PI], [63, 46], [63, 50.6], [66, 49.8, 3, "chat", Math.PI], [59, 51.8, 2]] : [[57, 45.6, 3, "chat", Math.PI], [62, 45.6, 2], [67, 45.6, 3, "chat", Math.PI], [64.5, 51.8, 2], [59, 51.8, 2]], talk: ["Have you tasted the figs? Don't tell the seller, but I had two."] });
    person({ name: "Shopper", look: vlook("villager1", 8), x: 66, z: 45.6, greet: GREET, route: [[66, 45.6, 4, "chat", 0], [61, 45.6, 3, "chat", 0], [56.5, 51.8, 2], [70, 51.8, 2]] });
    // around the village
    person({ name: "Elder", look: { ...C.villager3, robe: "#6a5a7e" }, x: 62, z: 25.5, face: 0, act: "sit", greet: ["Peace be with you, child."], talk: ["On the sabbath we gather here and hear the Law and the Prophets read aloud.", "I have heard the words of Isaiah read in this place since I was a boy."] });
    person({ name: "Shepherd boy", look: { ...C.villager4, ...KID, robe: "#c89a5a" }, shep: true, x: 80.6, z: 36.8, face: -Math.PI / 2, scale: 0.66, act: "chat", greet: ["Hello!"], talk: ["I count them every evening. If even one is missing, I go out and look until I find it.", "Don't let them out the gate! They'll eat the farmer's wheat."] });
    person({ name: "Farmer", look: vlook("villager1", 6), x: 11.4, z: 36.9, face: Math.PI, act: "work", talk: ["We toss the threshed grain into the wind. The chaff blows away and the good grain falls back.", "A good wind is worth more than a strong back, my father used to say."] });
    person({ name: "Vine dresser", look: vlook("villager1", 9), x: 48, z: 29, walk: 1.4, greet: ["Off to the vines!"], route: [[48, 19, 0], [53.2, 18.8, 0], [53.2, 14.8, 0], [52, 13.9, 6, "work", Math.PI], [53.2, 14.8, 0], [53.2, 18.8, 0], [48, 19, 0], [48, 30, 0], [44.5, 34.5, 4, "chat", 2.4]] });
    person({ name: "Vine dresser", look: vlook("villager4", 3), x: 48, z: 26, walk: 1.4, wait0: 5, route: [[48, 19, 0], [53.2, 18.8, 0], [53.2, 14.8, 0], [55, 13.9, 6, "work", Math.PI], [53.2, 14.8, 0], [53.2, 18.8, 0], [48, 19, 0], [48, 30, 0], [45.6, 33.5, 4, "chat", -0.8]] });
    const ring = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ring.push([48 + Math.cos(a) * 4.2, 38 + Math.sin(a) * 4.2, i === 3 ? 1.2 : 0]); }
    person({ name: "Child", look: { ...C.villager4, ...KID, robe: "#d8a050" }, boy: { tint: { white: "#e2c48e" } }, x: 52.2, z: 38, scale: 0.58, walk: 3.0, route: ring, greet: ["Race you!", "Ha ha!", "Can't catch me!"], talk: ["We're playing chase! You're too slow, Mary, you've got a jar!"] });
    person({ name: "Child", look: { ...C.villager2, ...KID, robe: "#8ab0c8" }, girl: {}, x: 48, z: 42.2, scale: 0.54, walk: 2.9, route: ring.slice(2).concat(ring.slice(0, 2)), greet: ["Wait for me!", "Ha ha!"] });
    // two more children by the well, waiting their turn at chase (hide and seek needs four; Bobby, 2026-12-13)
    if (!o.noJoseph) {
      person({ name: "Child", look: { ...C.villager4, ...KID, robe: "#7a9a5a" }, boy: { tint: { white: "#a4b47a" } }, x: 44.6, z: 42.6, face: 0.9, scale: 0.55, act: "chat", greet: ["My turn next!", "Hi, Mary!"], talk: ["They never let me be the fastest."] });
      person({ name: "Child", look: { ...C.villager2, ...KID, robe: "#c88a9a" }, girl: { tint: { white: "#e2bcc4" } }, x: 45.6, z: 43.4, face: -2.3, scale: 0.5, act: "chat", role: 1, greet: ["Hello, Mary!"], talk: ["I'm the best hider in all Nazareth. Everybody says so."] });
    }
    person({ name: "Sweeper", look: vlook("villager2", 2), x: 55.6, z: 34.6, face: 0.3, act: "sweep", broom: true, greet: GREET, talk: ["Dust, dust, always dust. Then it rains and it's mud!"] });
    person({ name: "Old man", look: { ...C.villager3 }, x: 39.2, z: 34.6, face: 1.2, act: "chat", talk: ["My grandfather planted those olive trees. Olive trees outlive us all."] });
    person({ name: "Old man", look: { ...C.villager3, robe: "#7a8a5a", beard: "#e8e0d0" }, x: 40.5, z: 35.3, face: -1.9, act: "chat", role: 1, talk: ["He says that about every tree in Nazareth."] });
    person({ name: "Basket carrier", look: vlook("villager2", 9), x: 52, z: 40.5, carry: "figs", walk: 1.3, greet: GREET, route: [[60, 45.6, 3], [52.5, 40.5, 0], [41, 38.4, 0], [27.5, 38.4, 0], [17.5, 40.6, 0], [17.4, 49.2, 4], [17.5, 40.6, 0], [27.5, 38.4, 0], [41, 38.4, 0], [52.5, 40.5, 0]], talk: ["Figs for the farmer's family. They traded me a sack of barley."] });
    person({ name: "Neighbour", look: vlook("villager2", 1), x: 21.5, z: 21.4, face: 0.4, act: "sweep", broom: true, walk: 0.8,
      route: [[21.5, 21.4, 7, "sweep", 0.4], [22.4, 21.9, 6, "sweep", 1.4], [21.0, 22.3, 6, "sweep", -0.8]], greet: ["Good morning, Mary!"], talk: ["Morning, Mary! This dust gets everywhere.", "Your mother asked me to remind you: the big jar is nearly empty."] });
    // indoors
    person({ map: "potter", name: "Potter", look: vlook("villager1", 4), x: 2.2, z: 3.66, face: 0, act: "pot", talkR: 2.4, talk: ["Clay from the valley, water from the well, and patience. That's a jar.", "Something blew off my shelf and fell behind the new jars. Have a look if you like."] });
    person({ map: "weaver", name: "Weaver", look: vlook("villager2", 5), x: 2.2, z: 4.55, face: Math.PI, act: "weave", talk: ["Two looms, one daughter. She weaves faster than I do now."] });
    person({ map: "weaver", name: "Weaver's daughter", look: { ...vlook("villager2", 6), ...KID }, x: 5.6, z: 4.55, face: Math.PI, scale: 0.7, act: "weave", talk: ["This cloth is for my wedding someday. Not soon! Mother says not soon."] });
    person({ map: "family", name: "Grandmother", look: { ...C.villager2, robe: "#5a4a6a", hair: "#d8d0c4" }, x: 2.0, z: 2.25, face: Math.PI, act: "grind", talk: ["We grind before the sun is high. Bread doesn't bake itself!", "In my day we carried water uphill both ways."] });
    person({ map: "family", name: "Mother", look: vlook("villager2", 4), x: 3.4, z: 2.25, face: Math.PI, act: "grind", talk: ["Mind the goat, she nibbles hems."] });
    person({ map: "family", name: "Little boy", look: { ...C.villager4, ...KID }, boy: {}, x: 6.5, z: 5.5, scale: 0.58, walk: 1.8, route: [[6.5, 5.5, 2], [8, 6.2, 1], [5, 6.4, 2]], talk: ["Our goat's name is Nanny. All goats are called Nanny."] });
    person({ map: "farm", name: "Farmer's wife", look: vlook("villager2", 8), x: 6.8, z: 4.4, face: -0.5, act: "chat", talk: ["The animals sleep in the lower room at night. It keeps the house warm in winter.", "That's a manger, for their feed. Babies have been known to nap in one!"] });
    // animals
    for (let i = 0; i < 8; i++) beast(i % 3 === 2 ? "lamb" : "sheep", 82 + rnd() * 9, 28 + rnd() * 17, [80, 27, 92, 47], { noTag: 4 });
    for (let i = 0; i < 3; i++) beast("goat", 6 + rnd() * 4, 41 + rnd() * 8, [5, 39, 10.5, 52]);
    for (let i = 0; i < 6; i++) beast("chicken", 13 + rnd() * 9, 48.5 + rnd() * 3.5, [12.5, 48.2, 23.5, 52.5]);
    for (let i = 0; i < 3; i++) beast("chicken", 44 + rnd() * 3, 33 + rnd() * 2, [42, 31.5, 47, 34.5]);
    beast("goat", 1.4, 6.1, null, { map: "family", name: "Nanny the goat", talk: ["Meh-eh-eh!"], talkLabel: "Pat" }).turn = Math.PI;        // in front of the manger, not in it
    beast("donkey", 2.0, 5.5, null, { map: "farm", name: "Donkey", talk: ["Hee-haw!"], talkLabel: "Pat" });
    void hero;
  }

  // ------------------------------------------------------------ Mary's morning
  let doorJar = null;
  function crackJar(j) {
    if (!j || j.userData.cracked) return; j.userData.cracked = true;
    if (j.userData.kind === "pot_cracked") return;          // Bobby's cracked pot already shows its cracks
    const m = new THREE.MeshBasicMaterial({ color: "#2a1e18" });
    for (const [x, y, r, h] of [[0.04, 0.22, 0.35, 0.3], [-0.05, 0.32, -0.5, 0.18], [0.1, 0.12, 0.9, 0.12]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.025, h, 0.02), m); c.position.set(x, y, 0.2); c.rotation.z = r; j.add(c); }
  }
  // the bought jar: Bobby's whole terracotta pot in place of the cracked one
  function newJar(j) {
    if (!j || !j.userData.model) return;
    const fm = Figures.propMesh("pot", 4.6 * Blocky.V); if (!fm) return;
    j.remove(j.userData.model); j.add(fm); j.userData.model = fm; j.userData.kind = "pot"; j.userData.cracked = false;
  }
  // "earn coins, then buy a jar": keeps the tracker and goal in step with Mary's purse
  function buyStep(api, first) {
    const c = api.coins(), st = api.state; if (st.stage !== "buy") return;
    if (st.buyC === c && !first) return; st.buyC = c;
    const step = c >= 3 ? "Buy a new water jar from the potter's wife at the market" : `Find 3 prutah for a new water jar (you have ${c}). Coins hide in the dust: borrow the sweeper's broom.`;
    api.quest("main", { step, at: c >= 3 ? { map: "out", x: 68, z: 41.8 } : { map: "out", x: 55.6, z: 34.6 } });
    api.goal(c >= 3 ? "Buy a water jar at the market (3 prutah)" : `Earn prutah for a new jar: ${c} of 3`);
    if (first && c < 3) setTimeout(() => api.flash("Coins roll into dusty corners. The sweeper near the well might lend you a broom.", 4), 600);
  }
  function textSprite(txt) {
    const cv = document.createElement("canvas"); cv.width = cv.height = 64; const g = cv.getContext("2d");
    g.fillStyle = "#f0c040"; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill(); g.strokeStyle = "#7a4a10"; g.lineWidth = 5; g.stroke();
    g.fillStyle = "#3a2210"; g.font = "900 44px Nunito, sans-serif"; g.textAlign = "center"; g.fillText(txt, 32, 48);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, transparent: true })); s.scale.set(0.6, 0.6, 1); s.renderOrder = 5;
    return s;
  }
  function maryChapter() {
    const MH = NazWorld.L.houses.find((h) => h.id === "mary"), HOME = { x: MH.door, z: MH.z1 + 0.7 }, slosh = makeSlosh();
    const JAR = { x: MH.door + 1.55, z: MH.z1 + 0.6 };          // the old jar by the door (cracked every morning)
    const extraOK = () => { const st = A && A.state; return !!(st && st.waterDone && ["home", "road"].includes(st.stage) && !st.extra && !(typeof VGLost !== "undefined" && VGLost.carrying && VGLost.carrying())); };
    let jar = null, hudCv = null, hudDrops = [], drops = null, dropData = [], carrying = false, pouring = 0, refilling = false, runOn = false, lastV = { x: 0, z: 0 }, jv = { x: 0, z: 0 }, stepT = 0, gab = null;
    const ch = {
      id: "mary", title: "Highly Favoured", music: MORNING, figures: ["mary", "woman", "joseph", "elder", "gabriel", "boy", "girl", "shepherd", "staff", "sheep", "goat", "donkey", "chicken", "sparrow", "elder_woman", "joseph_village", "tree", "tree_lo", "backdrop", "pot", "pot_cracked", "kiln_jar", "signpost"],
      hero: { name: "Mary", look: { ...LOOK.mary }, fig: "mary" },          // Bobby: Mary keeps her model's own colours (outfits don't recolour her)
      start: { map: "out", x: HOME.x, z: HOME.z + 1.0, face: 0 },
      light: () => (A && A.state && A.state.light) || "morning",
      pages: [
        { ref: "Luke 1:26-29", map: "out", x: 55.2, z: 30.6, y: 2.8, hint: "Some neighbours dry figs up on their roofs..." },
        { ref: "Luke 1:30-33", map: "potter", x: 7.9, z: 4.7, hint: "The potter dropped something behind his jars." },
        { ref: "Luke 1:34-38", map: "out", x: 6.6, z: 67.6, hint: "Try the darkest corner of the olive grove." },
      ],
      world: (api) => { NazWorld.build(api); },
      setup(api) {
        A = api; runOn = false; const st = api.state; st.stage = "start"; st.night = false; st.slosh = slosh; st.light = "morning"; st.chores = 0;
        houseLamps(api);
        morningFolk(api);
        setupFinds(api, ch); setupProps(api); setupExtras(api); widowTask(api); kidTask(api); potterTask(api); marketSetup(api, () => api.player.c.rig.add(jar)); economySetup(api, { jarOn: () => jar && jar.visible });
        if (typeof VGLost !== "undefined") try { VGLost.install(api, { loadV, saveV, owned, inv, addInv, headJar, jarOn: () => jar && jar.visible, mainBusy: () => ["fetch", "carry"].includes(st.stage) || !!st.empty, kidDone: () => st.kid === "done",
          // Mary sweeps with the borrowed broom the way the sweeper does (Bobby, 2026-12-19): pose(t) each frame, off() puts it away
          broomFor: (e) => { if (!e.broom) broom(e); e.broom.visible = true; e.dust.visible = true; return { pose: (t) => broomPose(e, true, t), off: () => { e.broom.visible = false; e.dust.visible = false; e.dust.material.opacity = 0; } }; } }); } catch (e) { console.warn("lost", e); }
        if (typeof VGHide !== "undefined") try { VGHide.install(api, { loadV, saveV, jarOn: () => jar && jar.visible, busy: () => ["fetch", "carry", "angel", "leaving", "done"].includes(st.stage) || !!st.extra || !!st.empty || !!api.state.cine }); } catch (e) { console.warn("hide", e); }
        // the Nazareth Games board by the well (js/vg-games.js): it never touches the day's own tasks
        if (typeof VGGames !== "undefined") try { VGGames.install(api, { loadV, saveV, waterDone: () => !!st.waterDone || (loadV().badges || []).includes("steady"), handsFull: () => !!api.held || !!(jar && jar.visible) || !!(typeof VGLost !== "undefined" && VGLost.carrying && VGLost.carrying()),
          busy: () => ["fetch", "carry", "dusk", "angel", "leaving", "done"].includes(st.stage) || !!st.extra || !!st.empty || !!api.state.cine,
          goat: (x, z) => beast("goat", x, z, null, { name: "Goat" }), prizeSpots: PRIZE_SPOTS,
          // the Full Jar Run borrows Mary's jar and its water, then puts everything back
          jarRun: { begin() { runOn = true; if (jar.userData.kind === "pot_cracked") newJar(jar); jar.visible = true; jar.userData.water.visible = true; slosh.reset(); refilling = true; carrying = true; api.ui.jar.hidden = false; jv.x = jv.z = lastV.x = lastV.z = 0; },
            settle() { slosh.reset(); refilling = false; jv.x = jv.z = lastV.x = lastV.z = 0; }, pct: () => slosh.pct(),
            bump() { const s = rnd() < 0.5 ? -1 : 1; slosh.kick((x) => s * 5.2 * Math.sin((x - 0.5) * Math.PI)); slosh.level = Math.max(0, slosh.level - slosh.FULL * 0.05); slosh.onSpill(0.02, 0.5, 1); },
            end() { if (!runOn) return; runOn = false; carrying = false; refilling = false; slosh.reset(0); jar.visible = false; jar.userData.water.visible = false; api.ui.jar.hidden = true; } } }); } catch (e) { console.warn("games", e); }
        st.onJarBought = () => {
          newJar(jar); newJar(doorJar);
          if (st.stage === "buy") { doorJar.visible = true; jar.visible = true; st.stage = "fetch"; Sound.sfx("chime"); api.quest("main", { step: "Fetch water at the village well", at: null }); api.goal("Fetch water at the village well"); api.flash("Your new jar! The well is just west of the market.", 3.5); }
          else api.flash("A new water jar. It will be waiting by your door.", 3);
        };
        // the jar on Mary's head (empty to start)
        { const wm = VG.mat("water"); if (wm && wm.map !== waterMat().map) { wm.map = waterMat().map; wm.color.set("#ffffff"); wm.roughness = 0.05; wm.needsUpdate = true; } }
        jar = headJar(st.jarBought ? "pot" : "pot_cracked"); jar.position.set(0, Blocky.HEAD_TOP - 0.02, 0); api.player.c.rig.add(jar); jar.userData.water.visible = false; jar.visible = false;
        api.player.carryPose = (e) => { if (!jar.visible) return; e.c.arms[0].rotation.x = -2.75; e.c.arms[0].rotation.z = 0.35; const tilt = VG.clamp(slosh.slope() * 0.5, -0.25, 0.25); jar.rotation.z = carrying ? -tilt : 0; };
        hudCv = api.ui.jar.querySelector("canvas"); api.ui.jar.hidden = true; slosh.reset(0); carrying = false; hudDrops = [];
        makeDrops(api);
        // the errand: a neighbour asks Mary to fetch water (invented), and her jar waits by the door
        const nb = api.ents.find((e) => e.name === "Neighbour" && Math.abs(e.x - 21.5) < 1);
        const bang = textSprite("!"); bang.position.set(0, Blocky.HEAD_TOP + 0.55, 0); nb.c.rig.add(bang); nb.bang = bang;
        nb.talk = () => (st.stage === "start" ? [
          "Good morning, Mary! You're up early.",
          "Your household jar is nearly empty, isn't it? Take your water jar down to the well before the sun gets hot.",
          "It's right there by your door. Walk gently on the way back, a full jar is heavy!",
        ] : st.stage === "jar" ? ["Your jar is by your door, Mary."] : st.stage === "buy" ? ["Cracked? Oh dear, and it was your mother's favourite.", "The potter's wife sells good strong jars at the market. Short of coins? Sweep your corners, child. Coins love to hide in the dust."] : ["Sweep, sweep, and the wind blows it all back!", "Is that water I see? Well done. Mind the steps."]);
        nb.onTalked = () => { if (st.stage === "start") { st.stage = "jar"; bang.visible = false; api.goal("Pick up your water jar by the door"); } };
        if (doorJar && doorJar.userData.cracked) { doorJar.parent && doorJar.parent.remove(doorJar); doorJar = null; }
        if (!doorJar) { doorJar = headJar(st.jarBought ? "pot" : "pot_cracked"); doorJar.scale.setScalar(1.15); doorJar.position.set(JAR.x, MH.base || 0, JAR.z); api.maps.out.group.add(doorJar); }
        doorJar.visible = true;
        // the jar is solid: Mary walks around it, not through it (Bobby's report, 2026-12-10)
        api.addSolid({ id: "doorJar", map: "out", x: JAR.x, z: JAR.z, r: 0.32, on: () => !!(doorJar && doorJar.visible && doorJar.parent) });
        // a bouncing marker and a glow so it's clear which jar is Mary's
        if (!st.jarMark) { st.jarMark = textSprite("▼"); st.jarMark.scale.set(0.75, 0.75, 1); api.maps.out.group.add(st.jarMark); st.jarGlow = glowSprite(1.6, "255,220,120", 0.7); api.maps.out.group.add(st.jarGlow); }
        api.quest("main", { title: "Mary's day", main: true, silent: true, step: "Say good morning to your neighbour" });
        const outm = api.maps.out;
        outm.spots = outm.spots.filter((s) => !s.chapter);
        outm.spots.push({ chapter: true, x: JAR.x, z: JAR.z, y: MH.base || 0, r: 1.5, prio: 0.6, label: "Pick up your water jar", when: () => st.stage === "jar", act: () => {
          if (api.held) { api.flash("Set down what you're carrying first."); return; }
          // the old jar has a crack: Mary needs a new one from the potter's wife (invented)
          // Bobby: every new day the old jar is cracked, so Mary always buys a new one (only a jar bought today counts)
          if (!st.jarBought) {
            st.stage = "buy"; Sound.sfx("denied"); crackJar(doorJar);
            api.say([{ who: "Mary", text: "Oh no... there's a crack right down the side. It would leak all the way home." }, { who: "Mary", text: "The potter's wife sells water jars at the market. A new one costs three prutah." }], () => { buyStep(api, true); }, speakers(api));
            return;
          }
          doorJar.visible = false; jar.visible = true; st.stage = "fetch"; Sound.sfx("select");
          api.goal("Fetch water at the village well"); api.flash("Down the steps and east along the lane to the well.", 3.5);
        } });
        slosh.onSpill = (amt, xi, vi) => {
          const p = api.player, k = Math.min(4, 1 + Math.round(amt * 400), 110 - dropData.length); if (k <= 0) return;
          for (let i = 0; i < k; i++) dropData.push({ x: p.x + (rnd() - 0.5) * 0.1, y: p.y + 1.55, z: p.z, vx: jv.x * 0.8 + (xi - 0.5) * 3 + (rnd() - 0.5) * 1.4, vy: 2 + Math.max(0, vi) * 4 + rnd() * 1.5, vz: jv.z * 0.8 + (rnd() - 0.5) * 1.4 });
          for (let i = 0; i < Math.min(3, k) && hudDrops.length < 40; i++) hudDrops.push({ x: JX0 + xi * (JX1 - JX0), y: JYM, vx: (xi - 0.5) * 160 + (rnd() - 0.5) * 60, vy: -80 - rnd() * 90, t: 0.9 });
        };
        // the well: draw water, refill
        const out = api.maps.out;
        for (const d of out.doors) { d.onTry = null; d.onEnter = null; }
        out.spots.push({ chapter: true, x: 48, z: 38, r: 3.6, get prio() { return st.stage === "fetch" || (carrying && slosh.pct() < 97) ? 3 : 1.2; }, label: () => (carrying ? (slosh.pct() < 97 ? "Refill your jar" : "Look into the well") : st.stage === "fetch" ? "Draw water" : extraOK() ? "Draw water again" : "Look into the well"), act: () => {
          // after the water chore, Mary can carry another jar home any time (Bobby 2026-12-15: every badge must stay
          // reachable, and "Steady hands" was a one-try chance)
          if (!carrying && extraOK()) { if (api.held) { api.flash("Set down what you're carrying first."); return; } st.extra = true; jar.visible = true; jar.userData.water.visible = false; drawWater(api); return; }
          if (carrying) { drawWater(api); return; }
          if (st.stage !== "fetch" && st.stage !== "carry") { if (st.waterDone) { api.flash("Deep and cool. The household jar at home is already full."); return; } api.flash(st.stage === "buy" ? "Deep and cool. You need a jar that doesn't leak first." : "Deep and cool. You'd need a jar to carry any home."); return; } drawWater(api); } });
        // at dusk, with the day's work done, Mary goes home: Gabriel comes (the hour is our choice; Luke doesn't say)
        const md = out.doors.find((d) => d.house && d.house.id === "mary");
        if (md) md.onEnter = () => { if (st.stage === "dusk") { st.stage = "angel"; setTimeout(() => annunciation(api), 900); } };
        // the road out of the village, used the next morning (Luke 1:39)
        // a marker left from an earlier visit (the world outlives each run) would hang over the road for good
        for (const c of [...api.maps.out.group.children]) if (c.userData && c.userData.roadMark && c !== st.roadMark && c !== st.roadGlow) api.maps.out.group.remove(c);
        if (!st.roadMark) { st.roadMark = textSprite("▼"); st.roadMark.userData.roadMark = true; st.roadMark.scale.set(0.9, 0.9, 1); api.maps.out.group.add(st.roadMark); st.roadGlow = glowSprite(2.2, "255,220,120", 0.7); st.roadGlow.userData.roadMark = true; api.maps.out.group.add(st.roadGlow); }
        st.roadMark.visible = st.roadGlow.visible = false;
        // Mary's big jar at home
        const home = api.maps.mary; home.spots = home.spots.filter((s) => !s.chapter);
        home.spots.push({ chapter: true, x: 2.2, z: 5.7, r: 1.7, label: () => (st.stage === "carry" || (st.extra && carrying) ? "Pour the water" : "The household jar"), act: () => pour(api) });
        // sleeping in her bed passes the time, and the village follows the hour (js/vg-clock.js, js/vg-night.js)
        if (typeof VGClock !== "undefined") {
          const hiding = () => typeof VGHide !== "undefined" && !!VGHide.game;
          VGClock.start({ api, phase: "morning", set: (p) => { st.light = st.clock = p; st.night = p === "night"; },
            runs: () => st.stage === "road" && !!st.left && !api.locked() && !gamesOn() && !hiding() && !(typeof VGCheer !== "undefined" && VGCheer.busy()) });
          VGNight.install(api, { glowSprite, person, look: vlook, gamesOn, hiding, morning: () => checkGrandSoon(api),
            busy: () => (jar && jar.visible ? "Set the water jar down first." : api.held ? "Set down what you're carrying first." : gamesOn() || hiding() ? "Finish the game first." : ""),
            settle: () => rhythm(api),
            canSleep: () => !["dusk", "angel", "done", "leaving"].includes(st.stage) });
        }
        // Gabriel waits, unseen
        // Bobby's clay Gabriel (his own clips: a hovering Idle with wing beats). Wings, halo and staff are tradition, not Luke 1.
        // figH 1.06: the model is 2.07 tall with the halo, so his body matches the villagers' height. Blocky stand-in if it didn't load.
        gab = A.makeEnt({ kind: "npc", map: "mary", look: { ...LOOK.gabriel }, name: "Gabriel", x: 4.6, z: 3.95, face: Math.PI / 2 + 0.5, scale: 0.86, fig: "gabriel", figH: 1.06 });
        gab.fly = true; gab.ghost = true; gab.mesh.visible = false; if (!gab.c.glb) P.wings(gab.c); gab.glow = glowSprite(4.5, "255,236,180", 0); gab.glow.position.set(0, 1.6, -0.3); gab.mesh.add(gab.glow);
        gab.update = (e) => { e.speed = 0; };
        // a journal saved partway through the day picks up with the chores done so far
        const resumed = restoreDay(api, nb);
        // intro
        api.goal("");
        if (typeof VGNight !== "undefined") { rhythm(api); VGNight.settle(); }          // everyone where the hour has them before the picture opens
        if (resumed) {
          // Welcome back: the card names the hour the day stands at (invented wording)
          const st = api.state, n = st.chores || 0, who = ((typeof Journals !== "undefined" && Journals.active && Journals.active()) || {}).name;
          const hi = who ? `Welcome back, ${who}.` : "Welcome back.";
          if (st.stage === "road" && st.left) api.titleCard({ kicker: "CHAPTER ONE · WELCOME BACK", title: "Back in Nazareth", sub: `${hi} Mary's day is complete. Explore, finish side tasks and find what's left.` }).then(() => {
            api.goal("Free roam: finish side tasks, find pages, notes and flowers. The south road leaves when you're ready.");
            checkGrandSoon(api);
          });
          else if (st.stage === "road") api.titleCard({ kicker: "CHAPTER ONE · WELCOME BACK", title: "The next morning", sub: `${hi} Mary sets out in haste (Luke 1:39).` }).then(() => {
            api.quest("road", { title: "With haste", main: true, step: "Take the south road out of Nazareth, toward the hill country of Judaea.", at: { map: "out", x: 48, z: 64.6 } });
            api.goal("Set out on the south road to the hill country");
            checkGrandSoon(api);
          });
          else api.titleCard({ kicker: "CHAPTER ONE · WELCOME BACK", title: typeof VGClock !== "undefined" && VGClock.now().phase !== "morning" ? VGClock.now().name : "Morning in Nazareth", sub: `${hi} ${n} of 4 chores done. Your day picks up where you left it.` }).then(() => { dayCheck(api, true); checkGrandSoon(api); });
        } else
        // the chapter's title card first (Bobby picked the storybook ribbon), then Luke 1:26-27
        api.titleCard({ kicker: "CHAPTER ONE", title: "Morning in Nazareth", sub: "Luke 1:26 · Nazareth, a city of Galilee" }).then(() => api.say([{ ref: "Luke 1:26" }, { ref: "Luke 1:27" }], () => {
          api.goal("Say good morning to your neighbour");
          setTimeout(() => api.flash("Nazareth: a quiet farming village of a few hundred people.", 4), 1800);
        }, { narrate: true }));
      },
      update(dt, api) {
        updateFinds(dt, api, ch);
        if (typeof VGClock !== "undefined") { VGClock.tick(dt); VGNight.update(dt); }
        waterTick(api.t); updateExtras(dt, api); updateCoins(dt, api); if (typeof VGLost !== "undefined") VGLost.update(dt, api); if (typeof VGHide !== "undefined") VGHide.update(dt, api); if (api.state.kidCheck) api.state.kidCheck(); buyStep(api, false); dayTick(dt, api);
        { const st = api.state, on = st.stage === "jar" && api.cur.id === "out"; if (st.jarMark) { st.jarMark.visible = on; st.jarGlow.visible = on; st.jarMark.position.set(JAR.x, 2.35 + Math.sin(api.t * 4) * 0.12, JAR.z); st.jarGlow.position.set(JAR.x, 1.45, JAR.z); st.jarGlow.material.opacity = 0.45 + Math.sin(api.t * 3) * 0.2; } }
        updateCarry(dt, api);
        updateDrops(dt, api);
        if (gab && gab.mesh.visible) { gab.y = gab.hy + Math.sin(api.t * 1.6) * (gab.c.glb ? 0.03 : 0.06); }
      },
      onLand(v, api) { if (carrying && !refilling) slosh.land(v * 3.6); },
      onMap(m) { if (dropData) dropData.length = 0; if (drops && A) { A.scene().add(drops); } },
      ...sharedHooks,
      canPickUp(pr) { if (jar && jar.visible) return "Your hands are busy holding the water jar on your head."; if (pr && pr.kind === "reject" && !A.state.potterOK) return "Those cracked jars belong to the potter. Ask his apprentice first."; return true; },
      onPropBreak(pr, api) { gritBreak(api, pr); },
      onPropHit(pr, hit, api) { propReact(api, pr, hit); },
      questSteps: () => (["dusk", "angel", "done", "road", "leaving"].includes(A.state.stage) ? [] : chores(A).map((c) => ({ ok: c.ok, name: { water: "Fetch the water", bread: "Bake the bread", wool: "Wool for the weaver", kid: "Find the lost kid" }[c.id] }))),
      mapExtra() { const st = A.state, marks = A.questMarks(), flowers = typeof VGTower !== "undefined" && VGTower.viewed(loadV()) ? flowersLeft() : null; if (typeof VGLost !== "undefined" && VGLost.marks) marks.push(...VGLost.marks()); if (st.barley === "offer") marks.push({ x: 41.6, z: 53.2 }); if (st.kid === "offer") marks.push({ x: 80.6, z: 36.8 }); const ex = { marks, flowers, signs: signList(), pins: pinsGet(), people: peopleList(), goalAt: A.state.stage === "start" ? { x: 21.5, z: 21.4 } : A.state.stage === "jar" ? JAR : A.state.stage === "buy" ? (A.coins() >= 3 ? { x: 68, z: 41.8 } : { x: 55.6, z: 34.6 }) : A.state.stage === "fetch" || A.state.empty ? { x: 48, z: 38 } : A.state.stage === "carry" || A.state.stage === "dusk" ? HOME : A.state.stage === "road" && !A.state.left ? { x: 48, z: 64.6 } : A.state.stage === "home" ? choreAt(A) : null, heroColor: "#3f6fae" };
        // everyone she needs is asleep: the guide leads to her bed instead
        if (typeof VGNight !== "undefined" && VGNight.asleep() && (["start", "jar", "buy"].includes(st.stage) || (st.stage === "home" && (chores(A).find((c) => !c.ok) || {}).id !== "kid"))) ex.goalAt = { ...HOME };
        return ex; },
      spotOK: (o) => typeof VGNight === "undefined" || VGNight.spotOK(o),
      pins: pinsGet, setPins: pinsSet,
      drawMap(g, W, H, info) { NazWorld.drawMap(g, W, H, info, this.mapExtra()); },
      drawDiorama(g, W, H, info) { NazWorld.drawDiorama(g, W, H, info, this.mapExtra()); },
      drawMini(g, W, H, info) { NazWorld.drawMini(g, W, H, info, this.mapExtra()); },
      save(api) { daySaved = ""; daySave(api || A, true); },
      teardown() { try { daySave(A, true); } catch (e) { /* */ } if (drops && drops.parent) drops.parent.remove(drops); A.ui.jar.hidden = true; teardownExtras(A); },
    };
    function makeDrops(api) {
      if (!drops) { drops = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), new THREE.MeshStandardMaterial({ color: "#9ccde9", emissive: "#2a5a7a", emissiveIntensity: 0.4 }), 140); drops.frustumCulled = false; }
      drops.count = 0; dropData = []; api.scene().add(drops);
    }
    const M4 = new THREE.Matrix4(), V06 = new THREE.Vector3(0.6, 0.6, 0.6); let lastSplash = -9;
    function updateDrops(dt, api) {
      let n = 0; const g = api.maps[api.cur.id].grid;
      for (const d of dropData) {
        d.vy -= 22 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
        const gr = g.at(d.x, d.z); if (d.y < (gr > 50 ? 0 : gr)) { d.dead = true; if (!d.small) { if (api.t - lastSplash > 0.28) { lastSplash = api.t; Sound.sfx("drip"); } if (dropData.length < 130) for (let k = 0; k < 2; k++) dropData.push({ x: d.x, y: (gr > 50 ? 0 : gr) + 0.02, z: d.z, vx: (rnd() - 0.5) * 1.5, vy: 1 + rnd() * 1.2, vz: (rnd() - 0.5) * 1.5, small: true }); } continue; }
        if (n >= 140) continue; M4.makeTranslation(d.x, d.y, d.z); if (d.small) M4.scale(V06); drops.setMatrixAt(n++, M4);
      }
      for (let i = dropData.length - 1; i >= 0; i--) if (dropData[i].dead) dropData.splice(i, 1);
      drops.count = n; drops.instanceMatrix.needsUpdate = true;
    }
    function updateCarry(dt, api) {
      const p = api.player;
      if (!carrying) return;
      // the jar follows her body a moment late, as a carried weight does
      jv.x += (p.vx - jv.x) * Math.min(1, dt / 0.1); jv.z += (p.vz - jv.z) * Math.min(1, dt / 0.1);
      const ax = (jv.x - lastV.x) / Math.max(dt, 1e-3), az = (jv.z - lastV.z) / Math.max(dt, 1e-3); lastV.x = jv.x; lastV.z = jv.z;
      // sideways motion slops left/right in the cut-away; forward/back motion shows too, a little less
      // gentle walking is fine; sharp starts, stops and turns slosh hard
      const raw = (ax + az * 0.7) * (runOn ? 13 : 22),          // the race forgives a runner a little more
         a = Math.sign(raw) * Math.max(0, Math.abs(raw) - 120);
      if (p.ground && p.speed > 1) { stepT += dt * p.speed * 0.6; if (stepT > 1) { stepT = 0; slosh.kick((x) => (rnd() - 0.5) * 0.06 * Math.sin((x - 0.5) * Math.PI)); } }
      if (!refilling && slosh.level > 0) slosh.step(Math.min(dt, 1 / 20), a, 0);
      if (!refilling && !runOn && (api.state.stage === "carry" || api.state.extra) && slosh.pct() < 6 && !api.state.empty) {
        slosh.level = 0; api.state.empty = true; Sound.sfx("denied");
        api.flash("The jar is empty! Go back to the well and fill it again."); api.goal("The jar is empty: refill it at the well");
      }
      { const w = jar.userData.water, k = Math.max(0, Math.min(1, slosh.level / slosh.FULL)); w.visible = slosh.level > 0.05; w.position.y = (2.9 + 1.3 * k) * Blocky.V; }
      const sp = api.toScreen(p.x, api.headY(p) + 1.05, p.z);
      api.ui.jar.style.left = sp.x + "px"; api.ui.jar.style.top = sp.y + "px";
      const pct = slosh.pct(), says = api.state.empty ? "Empty" : pct + "%", lb = api.ui.jar.querySelector("b"); if (lb.textContent !== says) lb.textContent = says;
      api.ui.jar.classList.toggle("low", pct < 35);
      if (pouring > 0) pouring -= dt;
      drawJar(hudCv, slosh, pouring, hudDrops, dt);
    }
    async function drawWater(api) {
      const st = api.state, p = api.player, parts = api.maps.out.wellParts;
      if (carrying && slosh.pct() >= 97) { api.flash("Deep and cool. Your jar is already full."); return; }
      let fresh = false;
      api.lock(true); refilling = true;
      try {
      api.faceTo(p, 48, 38); p.face = p.turn;
      // the neighbour may have the bucket partway: she lets go, and it comes back to its place first
      wellMary = true;
      const by = parts.bucket.position.y, off = parts.bucket.position.clone().setY(0).sub(new THREE.Vector3(48, 0, 38));
      if (parts.kit && parts.kit.own) { const q0 = parts.bucket.quaternion.clone(); await api.tween(260, (u) => { parts.bucket.position.set(48 + off.x * (1 - u), by + (1 - by) * u, 38 + off.z * (1 - u)); parts.bucket.quaternion.copy(q0).slerp(_wq.identity(), u); parts.rope.scale.y = 1.9 - parts.bucket.position.y + 0.1; parts.rope.position.set(48 + off.x * (1 - u) / 2, 1.9 - parts.rope.scale.y / 2, 38 + off.z * (1 - u) / 2); parts.rope.quaternion.identity(); }); parts.kit.own = false; parts.kit.y = 1; }
      // lower the bucket, haul it up, pour
      Sound.sfx("haul");
      await api.tween(700, (u) => { parts.bucket.position.y = 1.0 - u * 1.0; parts.rope.scale.y = 1 + u * 1.0; parts.rope.position.y = 1.4 - u * 0.5; });
      Sound.sfx("splash");
      await api.wait(250);
      await api.tween(900, (u) => { parts.bucket.position.y = 0.0 + u * 1.0; parts.rope.scale.y = 2 - u * 1.0; parts.rope.position.y = 0.9 + u * 0.5; });
      Sound.sfx("splash");
      if (!carrying) { carrying = true; api.ui.jar.hidden = false; slosh.reset(0); }
      fresh = slosh.level < 0.01; slosh.h.fill(0); slosh.v.fill(0); pouring = 1.2;
      await pourFromBucket(api, parts, slosh.level);
      } finally {          // whatever happens at the well, the jar is full and Mary can walk on
        wellMary = false; if (!carrying) { carrying = true; api.ui.jar.hidden = false; }
        slosh.reset(); refilling = false; st.empty = false; jv.x = jv.z = lastV.x = lastV.z = 0;
        api.lock(false);
      }
      if (st.stage === "fetch") {
        st.stage = "carry"; Sound.sfx("chime");
        api.goal("Carry the water home to the big jar");
        api.flash("Walk smoothly: quick turns, hops and drops throw water out.", 4);
      } else if (st.extra && fresh) { api.goal("Carry the water home to the big jar"); api.flash("Another jar for the house. Carry it home smoothly: 90% or more earns Steady hands.", 4); }
      else { api.goal("Carry the water home to the big jar"); api.flash("The jar is full again. Gently now!"); }
    }
    // Filling the jar you can see (Bobby, 2026-12-19): the bucket comes up full, Mary sets her jar on the well's rim,
    // the bucket swings over and tips, a stream of water runs into the jar with a few splashes, then the jar goes
    // back on her head.
    async function pourFromBucket(api, parts, from) {
      const p = api.player, out = api.maps.out, W = NazWorld.L.well, V = Blocky.V, T = THREE;
      const bucket = parts.bucket, rope = parts.rope, b0 = bucket.position.clone(), r0 = { p: rope.position.clone(), s: rope.scale.y, q: rope.quaternion.clone() };
      let bw = bucket.userData.water;
      if (!bw) { bw = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.03, 16), waterMat()); bw.position.y = 0.13; bucket.add(bw); bucket.userData.water = bw; }
      bw.visible = true; bw.scale.set(1, 1, 1);
      // the jar: from her head to the rim between her and the well
      const head = { parent: jar.parent, pos: jar.position.clone(), rot: jar.rotation.clone(), sc: jar.scale.clone() };
      // a little to her side on the rim, so you can see it past her (the camera looks over her shoulder)
      const dx = p.x - W.x, dz = p.z - W.z, dl = Math.hypot(dx, dz) || 1, a0 = Math.atan2(dz, dx) + 0.62, ux = Math.cos(a0), uz = Math.sin(a0);
      const rim = new T.Vector3(W.x + ux * 1.02, 0.86, W.z + uz * 1.02);
      out.group.attach(jar);
      const j0 = jar.position.clone(), jq0 = jar.quaternion.clone();
      await api.tween(380, (u) => { jar.position.lerpVectors(j0, rim, u); jar.position.y += Math.sin(u * Math.PI) * 0.15; jar.quaternion.slerpQuaternions(jq0, new T.Quaternion(), u); });
      const mouth = jar.localToWorld(new T.Vector3(0, 4.3 * V, 0));
      // the bucket swings over the jar, the rope following from the axle
      const axle = new T.Vector3(W.x, 1.9, W.z), over = new T.Vector3(mouth.x - ux * 0.2, mouth.y + 0.5, mouth.z - uz * 0.2), up = new T.Vector3(0, 1, 0), tmp = new T.Vector3();
      const ropeTo = (top) => { tmp.subVectors(axle, top); const L = tmp.length(); rope.position.copy(top).addScaledVector(tmp, 0.5); rope.scale.y = L; rope.quaternion.setFromUnitVectors(up, tmp.normalize()); };
      const btop = () => bucket.position.clone().add(new T.Vector3(0, 0.15, 0));
      await api.tween(420, (u) => { bucket.position.lerpVectors(b0, over, u); ropeTo(btop()); });
      // tip it toward the jar
      const tilt = new T.Vector3(uz, 0, -ux);           // the axis across the pour
      await api.tween(260, (u) => { bucket.quaternion.setFromAxisAngle(tilt, u * 1.15); ropeTo(btop()); });
      // the stream and splashes
      const stream = new T.Mesh(new T.CylinderGeometry(0.035, 0.05, 1, 10, 1, true), waterMat()); out.group.add(stream);
      const lip = new T.Vector3(over.x + ux * 0.16, over.y + 0.02, over.z + uz * 0.16), drops = [];
      const dropGeo = new T.SphereGeometry(0.03, 6, 4);
      Sound.sfx("splash");
      await api.tween(1200, (u) => {
        slosh.level = from + (slosh.FULL - from) * u;
        const L = lip.y - mouth.y, wob = Math.sin(api.t * 40) * 0.006;
        stream.position.set((lip.x + mouth.x) / 2 + wob, (lip.y + mouth.y) / 2, (lip.z + mouth.z) / 2);
        stream.scale.set(1 - u * 0.4, L, 1 - u * 0.4);
        stream.quaternion.setFromUnitVectors(up, tmp.subVectors(lip, mouth).normalize());
        bw.scale.set(1 - u * 0.7, 1, 1 - u * 0.7); bw.position.y = 0.13 - u * 0.1;
        if (Math.random() < 0.5) { const d = new T.Mesh(dropGeo, waterMat()); d.position.copy(mouth); d.userData.v = new T.Vector3((Math.random() - 0.5) * 1.2, 1 + Math.random() * 0.8, (Math.random() - 0.5) * 1.2); d.userData.t = 0.45; out.group.add(d); drops.push(d); }
        for (const d of drops) { d.userData.v.y -= 9.8 / 60; d.position.addScaledVector(d.userData.v, 1 / 60); d.userData.t -= 1 / 60; d.visible = d.userData.t > 0; }
      });
      out.group.remove(stream); stream.geometry.dispose(); for (const d of drops) out.group.remove(d);
      bw.visible = false;
      // the bucket back over the well, the jar back on her head
      await api.tween(240, (u) => { bucket.quaternion.setFromAxisAngle(tilt, (1 - u) * 1.15); ropeTo(btop()); });
      await api.tween(400, (u) => { bucket.position.lerpVectors(over, b0, u); ropeTo(btop()); });
      bucket.quaternion.identity(); rope.position.copy(r0.p); rope.scale.y = r0.s; rope.quaternion.copy(r0.q);
      head.parent.attach(jar);
      const k0 = jar.position.clone(), kq0 = jar.quaternion.clone(), kq1 = new T.Quaternion().setFromEuler(head.rot);
      await api.tween(380, (u) => { jar.position.lerpVectors(k0, head.pos, u); jar.position.y += Math.sin(u * Math.PI) * 0.15; jar.quaternion.slerpQuaternions(kq0, kq1, u); });
      jar.position.copy(head.pos); jar.rotation.copy(head.rot); jar.scale.copy(head.sc);
    }
    async function pour(api) {
      const st = api.state, p = api.player;
      if (st.stage === "fetch") { api.flash("The big jar is nearly empty. Fetch water from the well first."); return; }
      if (st.stage !== "carry" && !(st.extra && carrying)) { api.flash("The household jar is full, thanks to you."); return; }
      if (st.extra && (st.empty || slosh.pct() < 6)) { carrying = false; st.extra = false; st.empty = false; api.ui.jar.hidden = true; jar.visible = false; api.goal(""); api.flash("You set the empty jar down."); return; }
      if (st.empty || slosh.pct() < 6) { api.flash("Your jar is empty. Go back to the well."); return; }
      api.lock(true); api.faceTo(p, 2.2, 5.7); p.face = p.turn;
      try {
      const pct = slosh.pct(); Sound.sfx("splash"); pouring = 1.4; refilling = true;
      const from = slosh.level;
      await api.tween(1400, (u) => { slosh.level = from * (1 - u); });
      carrying = false; refilling = false; api.ui.jar.hidden = true; jar.userData.water.visible = false; jar.visible = false;   // she sets her jar down at home
      const stars = pct >= 85 ? 3 : pct >= 55 ? 2 : 1;
      if (pct >= 90) api.badge("steady");
      api.result(stars === 3 ? "Not a drop wasted!" : stars === 2 ? "Well carried!" : "Home at last", `${pct}% of the water made it home`, stars);
      Sound.sfx("chime");
      if (st.extra) { st.extra = false; st.empty = false; api.goal(""); return; }
      st.stage = "home"; st.waterDone = true; api.goal(""); api.toast("✅", "Task complete", "Water for the house");
      } finally { refilling = false; api.lock(false); }          // Bobby: Mary froze here (the lock was never let go)
      await api.wait(1200);
      api.flash("The household jar is full. Now for the rest of the day's work.", 4);
      dayCheck(api, true);
    }
    // ---- mid-day saves (Bobby, 2026-12-12): the finished steps of the day are kept in the save journal (village.day),
    // and Continue picks the day up with Mary at her door. Only settled steps are kept: water in her jar or a kid in
    // her arms starts that step again. Coins, items, pages and badges were already saved on their own.
    let daySaved = "";
    // where Mary stands, so Continue puts her back there (Bobby, 2026-12-12: Continue looked like a New Game).
    // The last spot she stood freely and could walk away from, rounded so walking about doesn't rewrite the save.
    function dayPos(api) {
      const p = api.player; if (!p || !api.cur) return null;
      const s = p.safeOpen && p.safeOpen.map === p.map ? p.safeOpen : p.safe && p.safe.map === p.map ? p.safe : null;
      if (!s || !api.maps[s.map]) return null;
      const r = (n) => Math.round(n * 2) / 2;
      return { map: s.map, x: r(s.x), z: r(s.z), face: Math.round((p.face || 0) * 4) / 4 };
    }
    function daySave(api, force) {
      const st = api.state;
      if (["angel", "done", "leaving"].includes(st.stage)) return;
      const road = st.stage === "road";          // after Gabriel: the next morning, free to roam or take the south road
      // Bobby 2026-12-15: side tasks finished in free roam after the ending were lost on the next Continue, because
      // the road save only copied the old day. Now every step is saved the same way, morning or road.
      const d = {
        v: 1, water: road || !!st.waterDone, stage: road || st.waterDone ? "home" : st.stage === "start" ? "start" : "jar", jarBought: !!st.jarBought,
        barley: st.barley || "offer", kid: road || st.kid === "done" ? "done" : st.kid === "seek" ? "seek" : "offer", woolGiven: !!st.woolGiven,
        quests: api.quests().filter((q) => !q.main).map((q) => ({ id: q.id, title: q.title, step: q.step, done: !!q.done, at: q.done ? null : q.at || null })),
        pos: dayPos(api),
      };
      if (road) d.road = true;
      if (st.clock && (st.clock !== "morning" || !road)) d.clock = st.clock;          // the hour: after a sleep or in free roam it no longer follows from the chores
      if (st.left) d.left = true;          // the credits were seen: free roam, the guide no longer points at the south road
      // steps are saved at once; a new spot alone is saved at most every 10 s, quietly (no "Saved" tag)
      const j = JSON.stringify(d); if (j === daySaved) return;
      const steps = JSON.stringify({ ...d, pos: 0 }), now = performance.now(), posOnly = steps === daySteps;
      if (posOnly && !force && now - dayPosT < 10000) return;
      daySaved = j; daySteps = steps; dayPosT = now;
      const write = () => saveV("day", (v) => { v.day = d; });
      if (posOnly && typeof Journals !== "undefined" && Journals.quietly) Journals.quietly(write); else write();
    }
    let daySteps = "", dayPosT = 0;
    function restoreDay(api, nb) {
      const d = loadV().day; daySaved = d ? JSON.stringify(d) : ""; daySteps = d ? JSON.stringify({ ...d, pos: 0 }) : ""; dayPosT = performance.now();
      if (!d || d.v !== 1) return false;
      const st = api.state, find = (n) => api.ents.find((e) => e.name === n), hide = (e) => { if (e && e.bang) e.bang.visible = false; };
      if (d.jarBought) { st.jarBought = true; newJar(jar); newJar(doorJar); }
      if (d.stage !== "start") hide(nb);
      if (d.water) { st.waterDone = true; st.stage = "home"; if (doorJar) doorJar.visible = false; }
      else if (d.stage === "jar") st.stage = "jar";
      if (d.barley && d.barley !== "offer") { st.barley = d.barley; hide(find("Widow")); }
      if (d.woolGiven) st.woolGiven = true;
      if (d.kid !== "offer") { st.kid = d.kid; hide(find("Shepherd boy")); }
      if (d.kid === "done") {          // the kid is already back with the flock
        const k = find("Lost kid"); if (k) api.removeEnt(k);
        const pa = NazWorld.L.pasture, g = beast("goat", (pa.x0 + pa.x1) / 2, (pa.z0 + pa.z1) / 2, [pa.x0 + 1, pa.z0 + 1, pa.x1 - 1, pa.z1 - 1], { noTag: 4, name: "Kid" }); g.mesh.scale.setScalar(0.62);
      }
      const qs = api.quests();
      for (const q of d.quests || []) if (!qs.find((x) => x.id === q.id)) qs.push({ ...q });
      const n = chores(api).filter((c) => c.ok).length; st.chores = n; setHour(d.clock || (d.road ? "morning" : DAY_LIGHT[Math.min(n, 3)]), true);          // the sun stands where the day left off, without the "chores done" pop-up
      if (d.road) {
        st.stage = "road"; roadGreets(api);
        // Bobby 2026-12-19: Mary's day is over by now, so its old "Say good morning" step must not come back as a guide
        const m = qs.find((q) => q.id === "main"); if (m) { m.done = true; m.at = null; }
        if (d.left) st.left = true;
      }
      // back where she stood when the game was saved (the chapter's start spot if that's unknown)
      const ps = d.pos;
      if (ps && d.road && ps.map === "out" && ps.z > 63.4 && Math.abs(ps.x - 48) < 5.5) { ps.z = 62.6; ps.face = Math.PI; }          // not on the exit itself, or it asks at once
      if (ps && api.maps[ps.map] && isFinite(ps.x) && isFinite(ps.z)) api.gotoMap(ps.map, ps.x, ps.z, ps.face || 0);
      if (api.cur && api.cur.id === "out") api.applyLight(st.light);
      return true;          // any saved day (written once the intro is over) picks up with "Welcome back"
    }
    function roadGreets(api) { for (const e of api.ents) if (e.kind === "npc" && e.look && e.map === "out") e.greet = ["Safe travels, Mary!", "Shalom, Mary. Go in peace.", "Off so early?"]; }
    // ---- Mary's day: four chores move the sun across the sky; when all are done, evening comes (all invented)
    const DAY_LIGHT = ["morning", "day", "noon", "afternoon", "dusk"];
    const HOURS = [null, ["The third hour", "The sun climbs over Nazareth"], ["The sixth hour", "Midday. The sun stands high"], ["The ninth hour", "Long shadows slant across the hills"]];
    // the hour, through the shared clock (js/vg-clock.js) when it's there
    function setHour(p, now, secs) {
      if (typeof VGClock !== "undefined" && VGClock.running) { VGClock.go(p, { now, secs }); return; }
      A.state.light = p; if (A.cur && A.cur.id === "out") { if (now) A.applyLight(p); else A.fadeLight(p, secs || 8); }
    }
    function chores(api) {
      const st = api.state, qs = api.quests(), done = (id) => !!qs.find((q) => q.id === id && q.done);
      return [
        { id: "water", name: "water", ok: !!st.waterDone, hint: ({ start: "Say good morning to your neighbour", jar: "Pick up your water jar by the door", buy: "Earn prutah for a new water jar", fetch: "Fetch water at the village well", carry: carrying && slosh.pct() < 6 ? "Refill your jar at the well" : "Carry the water home to the big jar" })[st.stage] || "Fetch water for the house" },
        { id: "bread", name: "bread", ok: done("bread"), hint: st.barley === "offer" ? "Help the widow by the south lane" : st.barley === "grind" ? "Grind the widow's barley at home" : st.barley === "flour" ? "Bring the widow her flour" : "Bake bread at a clay oven" },
        { id: "wool", name: "wool", ok: done("wool"), hint: inv("yarn") > 0 ? "Give the yarn to the weaver" : inv("wool") > 0 ? "Spin the wool at the weaver's house" : st.woolGiven ? "Spin the wool at the weaver's house" : done("bread") ? "Take a loaf to the shepherd boy" : "Wool for the weaver (the shepherd boy trades wool for bread)" },
        { id: "kid", name: "the lost kid", ok: st.kid === "done", hint: st.kid === "offer" ? "Ask the shepherd boy in the pasture what's wrong" : "Bring the lost kid back to the pasture" },
      ];
    }
    // where the next chore is, for the map pin and the guide: once the water was home "Mary's day" pointed nowhere
    // (Bobby, 2026-12-20). A chore with its own task is wherever that task is.
    function choreAt(api) {
      const c = chores(api).find((o) => !o.ok); if (!c) return null;
      const q = api.quests().find((o) => !o.done && (o.id === c.id || (c.id === "bread" && o.id === "barley")));
      let at = (q && q.at) || (c.id === "bread" ? { x: 41.6, z: 53.2 } : { x: 80.6, z: 36.8 });
      if (at.map && at.map !== "out") { const d = api.maps.out.doors.find((o) => o.to && o.to.map === at.map); if (!d) return null; at = d; }
      return { x: at.x, z: at.z };
    }
    let dayT = 0;
    function dayTick(dt, api) {
      const st = api.state; dayT -= dt; if (dayT > 0) return; dayT = 0.5;
      if (!["dusk", "angel", "done", "road", "leaving"].includes(st.stage)) dayCheck(api, false);          // Bobby: chores in any order
      daySave(api); rhythm(api);
      // already indoors when the last chore is done (the water, or a saved day opened at home): "go home" had nowhere to lead,
      // and she had to walk out and in again. Gabriel comes once she has had a moment.
      if (st.stage === "dusk" && api.cur.id === "mary" && !api.locked()) { st.homeT = (st.homeT || 0) + 0.5; if (st.homeT >= 3) { st.stage = "angel"; annunciation(api).catch((e) => { console.error(e); if (window.Report) Report.error(e, { where: "annunciation" }); }); } } else st.homeT = 0;
      if (st.stage === "road") {
        const on = api.cur.id === "out" && !st.left; st.roadMark.visible = st.roadGlow.visible = on;
        st.roadMark.position.set(48, 2.0 + Math.sin(api.t * 4) * 0.12, 64.6); st.roadGlow.position.set(48, 0.8, 64.6);
        const p = api.player; if (p.map === "out" && p.z > 64.2 && Math.abs(p.x - 48) < 4.5 && !api.locked() && !gamesOn()) askLeave(api);
      }
    }
    function dayCheck(api, force) {
      const st = api.state, list = chores(api), n = list.filter((c) => c.ok).length;
      const left = list.filter((c) => !c.ok);
      if (n !== st.chores || force) {
        const was = st.chores; st.chores = n;
        // a finished chore moves the day on. Time never runs backwards: if Mary already slept past that hour, it stays
        if (typeof VGClock === "undefined" || VGClock.later(DAY_LIGHT[n], VGClock.now().phase)) setHour(DAY_LIGHT[n], force);
        // the Gospels count the hours from sunrise: the third hour is mid-morning, the sixth is noon, the ninth mid-afternoon
        if (n > was && !force && typeof CloudUI !== "undefined") CloudUI.offer(api);          // once: keep a copy in the cloud?
        if (n > was && n < 4 && !force) { const c = typeof VGClock !== "undefined" ? VGClock.now() : { name: HOURS[n][0], sub: HOURS[n][1] }; api.hourCard({ kicker: `${n} of 4 chores done`, title: c.name, sub: c.sub }); }
      }
      if (left.length) {
        const step = `Today's chores: ${n} of 4 done. Next: ${left[0].hint}${left.length > 1 ? ` (also: ${left.slice(1).map((c) => c.name).join(", ")})` : ""}.`;
        // while Mary saves up for a jar, buyStep keeps the main task and goal in step with her coins
        if (st.dayStep !== step && st.stage !== "buy") { st.dayStep = step; api.quest("main", { step, at: null }); api.goal(`Chores: ${n} of 4 · ${left[0].hint}`); }
        return;
      }
      // every chore done: evening falls
      st.stage = "dusk"; const late = typeof VGClock !== "undefined" && VGClock.now().night;          // finished after dark: it stays night
      if (!late) setHour("dusk", force, 10);
      api.quest("main", { step: late ? "The day's work is done, and it is late: go home." : "The day's work is done. Evening is falling: go home.", at: { map: "out", x: HOME.x, z: HOME.z + 0.6 } });
      api.goal(late ? "It is late. Go home." : "Evening is falling. Go home.");
      api.hourCard({ kicker: "All four chores done", title: late ? "Night" : "Evening", sub: late ? "The village is asleep. Time to go home." : "The sun is setting over the hills. Time to go home.", ms: 5000 });
    }
    async function annunciation(api) {
      Sound.track(null);          // the village song fades for Gabriel
      const p = api.player, st = api.state, room = api.maps.mary;
      st.stage = "angel";
      api.lock(true);          // she stays in the room until he speaks (she could walk out while he was still coming in)
      try {
      // the room fills with light, and the angel comes in unto her (Luke 1:28)
      // he stands clear of the loom (his wings span about 1.6 m)
      await api.walkTo(p, 3.4, 5.3, 2.2);
      p.speed = 0; api.faceTo(p, gab.x, gab.z); p.face = p.turn;
      room.lamp.color.set("#fff2c8");
      gab.mesh.visible = true; gab.hy = 3.2; gab.y = 3.2; Sound.sfx("heal"); api.camZoom(0.88);
      await api.tween(1800, (u) => { gab.hy = 3.2 - u * 2.7; gab.y = gab.hy; gab.glow.material.opacity = u * 0.85; });
      api.faceTo(gab, p.x, p.z);
      } finally { api.lock(false); }          // the talk holds her from here
      const kneel = (on) => () => { p.pose = on; P.kneel(p.c, on); };
      api.say([
        { who: "Gabriel", ref: "Luke 1:28" },
        { ref: "Luke 1:29", do: kneel(true) },
        { who: "Gabriel", ref: "Luke 1:30" }, { who: "Gabriel", ref: "Luke 1:31" }, { who: "Gabriel", ref: "Luke 1:32" }, { who: "Gabriel", ref: "Luke 1:33" },
        { who: "Mary", ref: "Luke 1:34" },
        { who: "Gabriel", ref: "Luke 1:35" }, { who: "Gabriel", ref: "Luke 1:36" }, { who: "Gabriel", ref: "Luke 1:37" },
        { who: "Mary", ref: "Luke 1:38", do: kneel(false) },
      ], async () => {
        api.lock(true); let next = null;
        try {
        Sound.sfx("unlock");
        await api.tween(1600, (u) => { gab.hy = 0.5 + u * 3; gab.glow.material.opacity = 0.85 * (1 - u); });
        gab.mesh.visible = false; room.lamp.color.set("#ffb860"); api.camZoom(1);
        st.stage = "done"; api.questDone("main");
        saveV("d", (v) => { v.done = [...new Set([...(v.done || []), "mary"])]; v.day = { ...(v.day || {}), v: 1, road: true, water: true, stage: "home", kid: "done", pos: null }; });          // Continue picks up the next morning (New Game starts a fresh one)
        await api.wait(1400);
        next = nextMorning(api);
        } finally { api.lock(false); }
        await next;
      }, { speakers: { Gabriel: gab, Mary: p } });
    }
    // Luke 1:39: "And Mary arose in those days, and went into the hill country with haste"
    async function nextMorning(api) {
      const st = api.state; api.lock(true);
      try {
      await api.fade(true, 1100);
      st.stage = "road"; setHour("morning", true);
      api.gotoMap("out", HOME.x, HOME.z + 1.0, 0); api.applyLight("morning");
      roadGreets(api);
      await api.wait(400); await api.fade(false, 1100);
      } finally { st.stage = "road"; api.ui.fade.classList.remove("on"); api.lock(false); }
      // the next chapter opens by reading Luke 1:39 aloud, so here it's only a hint
      Sound.track(MORNING);
      api.areaBanner("Morning", "Mary sets out in haste (Luke 1:39)");
      api.quest("road", { title: "With haste", main: true, step: "Take the south road out of Nazareth, toward the hill country of Judaea.", at: { map: "out", x: 48, z: 64.6 } });
      api.goal("Set out on the south road to the hill country");
      setTimeout(() => api.flash("The road south leaves the village past the market.", 4), 1500);
    }
    // Bobby 2026-12-19: the south road asks first, so walking that way by accident doesn't end the chapter.
    function askLeave(api) {
      const st = api.state; if (st.asking) return; st.asking = true;
      if (!api.ask) { leaveNazareth(api); return; }
      api.ask("Leave Nazareth?", `Mary sets out for the hill country${st.left ? " again" : ""} (Luke 1:39). This ends the chapter and takes you back to choose another.`, {
        yes: "Set out", no: "Stay",
        onYes: () => { st.asking = false; leaveNazareth(api); },
        onNo: () => stayInNazareth(api),
      });
    }
    // Stay: Mary turns back up the road, out of the exit zone, and the road stays open for later
    async function stayInNazareth(api) {
      const st = api.state, p = api.player;
      api.lock(true);
      const t0 = performance.now();
      const x = p.x;
      try { while (p.z > 62.4 && performance.now() - t0 < 2000) { const dt = await api.frame(); api.autoWalk(p, x, 62.0, 2.0, dt); } }
      finally { p.pose = null; api.lock(false); st.asking = false; }
    }
    async function leaveNazareth(api) {
      const st = api.state, p = api.player; st.stage = "leaving"; api.lock(true);
      api.questDone("road"); markPrologue(1);
      if (st.roadMark) st.roadMark.visible = st.roadGlow.visible = false;
      st.left = true; saveV("left", (v) => { if (v.day) v.day.left = true; });          // Return to Nazareth is free roam from now on
      const t0 = performance.now(), f = api.fade(true, 1400);
      try { while (performance.now() - t0 < 1400) { const dt = await api.frame(); api.autoWalk(p, 48, 72, 2.0, dt); } await f; }
      catch (e) { console.warn("leaving", e); }          // whatever happens on the road, the chapter ends
      // Bobby 2026-12-28: no credits here (they wait for the last chapter, js/credits.js). The chapter is done, so the
      // player goes back to the chapter select. Continue on Mary's title still reads "Return to Nazareth".
      api.stop("done");
    }
    // the clay chapter-close screen and credits (js/vg-ending.js)
    function chapterClose(api) {
      const st = api.state, v = loadV();
      const got = new Set([...((v.pages || {})[ch.id] || []), ...st.pages]);
      const side = api.quests().filter((q) => !q.main);
      const badges = v.badges || [];
      const icons = { "Pages of the account": "❖", "Nazareth notes": "✦", "Red anemones": "🌺", "Villagers greeted": "👋", "Keepsakes for Mary's home": "🏺" };
      const short = { "Pages of the account": "Pages found", "Keepsakes for Mary's home": "Keepsakes for home" };
      const stats = [
        { icon: "★", label: "Side tasks", n: side.filter((q) => q.done).length, of: side.length },
        ...ch.collections(api).map((c) => ({ ...c, icon: icons[c.label] || "•", label: short[c.label] || c.label, n: c.label === "Pages of the account" ? got.size : c.n, of: c.label === "Pages of the account" ? ch.pages.length : c.of })),
        { icon: "🏅", label: "Badges", n: BADGES.filter((b) => !b.secret && !b.bonus && badges.includes(b.id)).length, of: BADGES.filter((b) => !b.secret && !b.bonus).length },
      ];
      let items = []; try { items = ch.items(api).map((it) => ({ icon: it.icon, name: it.name, have: !!it.have })); } catch (e) { items = []; }
      VGEnding.close(api, {
        no: 1, title: "Highly Favoured", place: "Nazareth", passage: "Luke 1:26-38", pages: ch.pages, got, stats, items, coins: api.coins(),
        onBack: () => backToVillage(api),
        onTitle: () => api.stop("quit"),
        onNext: window.WWJ_ONLY_NAZARETH ? null : () => api.stop("next"),
      });
    }
    // Back to village: Mary turns back up the south road; walking out again closes the chapter again
    async function backToVillage(api) {
      const st = api.state, p = api.player;
      api.lock(true); await api.fade(true, 500);
      api.gotoMap("out", 48, 62.6, Math.PI); st.stage = "road"; st.asking = false; p.pose = null;
      await api.wait(200); await api.fade(false, 700); api.lock(false);
      Sound.track(MORNING);
      api.goal("Free roam: finish side tasks, find pages, notes and flowers. Take the south road when you're ready.");
      checkGrandSoon(api);
    }
    function endCard(api) {
      const side = api.quests().filter((q) => !q.main), left = side.filter((q) => !q.done).length;
      api.end({
        title: "Main story complete: Highly Favoured", sub: `Nazareth is still yours to explore. Side tasks open: ${left} · Pages: ${api.state.pages.length} of ${ch.pages.length} · Notes: ${api.state.notes.size} of ${NOTES.length}`,
        html: pagesHtml(api, ch),
        buttons: [
          { label: "Keep exploring Nazareth", fn: () => { api.lock(false); Sound.track(MORNING); api.goal("Free roam: finish side tasks, find pages, notes and flowers"); } },
          { label: "Next chapter: Joseph's evening", fn: () => { api.stop("next-joseph"); } },
          { label: "Back to title", fn: () => api.stop("quit") },
        ],
      });
    }
    return ch;
  }

  // ------------------------------------------------------------ Joseph's evening
  function josephChapter() {
    let angel = null, mary = null, light = "dusk", dusk = [];
    const ch = {
      id: "joseph", title: "Fear Not, Joseph", music: MORNING, figures: ["mary", "woman", "joseph", "elder", "boy", "girl", "shepherd", "staff", "sheep", "goat", "donkey", "chicken", "sparrow", "elder_woman", "joseph_village", "tree", "tree_lo", "backdrop", "pot", "pot_cracked", "kiln_jar", "signpost"], hero: { name: "Joseph", look: { ...LOOK.joseph }, fig: "joseph" },
      start: { map: "out", x: 19.5, z: 50.2, face: -Math.PI / 2 },
      light: () => light,
      pages: [
        { ref: "Matthew 1:18-19", map: "out", x: 36.2, z: 19.4, y: 2.9, hint: "Joseph's outside stairs lead up to his roof." },
        { ref: "Matthew 1:20-21", map: "out", x: 92.0, z: 41.6, hint: "Behind the big rock in the sheep pasture." },
        { ref: "Matthew 1:22-25", map: "out", x: 76.4, z: 3.4, y: 2, hint: "Up on the high terrace, past the watchtower." },
      ],
      world: (api) => { NazWorld.build(api); },
      setup(api) {
        A = api; const st = api.state; st.stage = "home"; st.night = true; light = "dusk";
        houseLamps(api); api.applyLight("dusk");
        duskFolk(api);
        setupFinds(api, ch); setupProps(api); setupExtras(api); api.maps.mary.spots = api.maps.mary.spots.filter((s) => !s.task); api.quest("main", { title: "Joseph's evening", main: true, silent: true });
        api.player.carryPose = null;
        // the bed in Joseph's house
        const room = api.maps.joseph; room.spots = room.spots.filter((s) => !s.chapter); room.lampOff = false;
        room.spots.push({ chapter: true, x: 2.45, z: 1.6, y: 0.5, r: 1.5, label: () => (st.stage === "bed" ? "Lie down to sleep" : "Joseph's bed"), act: () => sleep(api) });
        const out = api.maps.out;
        for (const d of out.doors) { d.onTry = null; d.onEnter = null; }
        // Mary's door in the morning: knock instead of going in
        const md = out.doors.find((d) => d.house && d.house.id === "mary"); md.onTry = () => { if (st.stage === "mary") { knock(api, md); return false; } return true; };
        md.label = undefined;
        const jd = out.doors.find((d) => d.house && d.house.id === "joseph"); jd.onEnter = () => { if (st.stage === "home") { st.stage = "bed"; api.goal("Lie down and rest"); } };
        angel = A.makeEnt({ kind: "npc", map: "joseph", look: { ...LOOK.gabriel }, name: "The angel of the Lord", x: 3.5, z: 2.6, face: -Math.PI / 2, scale: 0.86 });
        angel.fly = true; angel.ghost = true; angel.mesh.visible = false; P.wings(angel.c); angel.glow = glowSprite(4.5, "235,235,255", 0); angel.glow.position.set(0, 1.6, -0.3); angel.mesh.add(angel.glow);
        angel.update = (e) => { e.speed = 0; };
        api.goal("");
        api.say([
          { who: "Farmer", text: "The new door fits like it grew there, Joseph. God keep you. Go home and rest, it's nearly dark." },
          { ref: "Matthew 1:18" }, { ref: "Matthew 1:19" },
        ], () => { api.areaBanner("Nazareth", "Evening"); api.goal("Walk home to your house, north of the well"); }, { speakers: { Farmer: api.ents.find((e) => e.name === "Farmer") } });
      },
      update(dt, api) {
        updateFinds(dt, api, ch); updateExtras(dt, api);
        if (angel && angel.mesh.visible) angel.y = angel.hy + Math.sin(api.t * 1.6) * 0.06;
      },
      ...sharedHooks,
      onPropBreak(pr, api) { gritBreak(api, pr); },
      onPropHit(pr, hit, api) { propReact(api, pr, hit); },
      mapExtra() { const s = A.state.stage; return { signs: signList(), pins: pinsGet(), people: peopleList(), goalAt: s === "home" ? { x: 35, z: 23 } : s === "mary" ? maryDoor() : null, heroColor: "#8a6a44" }; },
      spotOK: (o) => typeof VGNight === "undefined" || VGNight.spotOK(o),
      pins: pinsGet, setPins: pinsSet,
      drawMap(g, W, H, info) { NazWorld.drawMap(g, W, H, info, this.mapExtra()); },
      drawDiorama(g, W, H, info) { NazWorld.drawDiorama(g, W, H, info, this.mapExtra()); },
      drawMini(g, W, H, info) { NazWorld.drawMini(g, W, H, info, this.mapExtra()); },
      teardown() { teardownExtras(A); },
    };
    function duskFolk(api) {
      dusk = [];
      const add = (e) => (dusk.push(e), e);
      add(person({ name: "Farmer", look: vlook("villager1", 6), x: 16.2, z: 49.6, face: Math.PI / 2, act: "chat", talk: ["Go on home, Joseph. My wife says you work too hard.", "Thank you again for the door!"] }));
      add(person({ name: "Neighbour", look: { ...LOOK.neighbour }, x: WELL_AT[0], z: WELL_AT[1], face: WELL_AT[2], act: "well", greet: ["Good evening, Joseph."], talk: ["Water for the evening meal. Last trip of the day, thank goodness."] }));
      add(person({ name: "Shepherd boy", look: { ...C.villager4, ...KID, robe: "#c89a5a" }, shep: true, x: 80.6, z: 36.8, face: -Math.PI / 2, scale: 0.66, act: "chat", greet: ["Good night!"], talk: ["All here! I counted twice. Good night, Joseph!"] }));
      add(person({ name: "Elder", look: { ...C.villager3, robe: "#6a5a7e" }, x: 62, z: 25.5, face: 0, act: "sit", greet: ["Peace be with you, Joseph."], talk: ["You look troubled, son. Sleep on it. Things look different in the morning."] }));
      add(person({ name: "Villager", look: vlook("villager1", 2), x: 48, z: 30, walk: 1.4, greet: ["Good night, Joseph.", "Shalom."], route: [[48, 30, 0], [48, 46, 0], [48, 55, 0], [44, 62, 3], [48, 55, 0], [48, 46, 0]] }));
      add(person({ name: "Villager", look: vlook("villager2", 6), x: 41, z: 38, walk: 1.3, carry: "jar", greet: ["Shalom, Joseph."], route: [[41, 38, 0], [33, 38.3, 0], [31.5, 47.8, 6], [33, 38.3, 0], [41, 38, 0], [46.4, 34.4, 0], [50.0, 35.5, 9, "chat", -0.1], [46.4, 34.4, 0]] }));
      add(person({ name: "Old man", look: { ...C.villager3 }, x: 39.2, z: 34.6, face: 1.2, act: "chat", talk: ["The days grow long and the evenings short, eh, Joseph?"] }));
      add(person({ map: "potter", name: "Potter", look: vlook("villager1", 4), x: 2.2, z: 3.66, face: 0, act: "pot", talkR: 2.4, talk: ["Still at the wheel. One more jar, then supper."] }));
      add(person({ map: "family", name: "Grandmother", look: { ...C.villager2, robe: "#5a4a6a", hair: "#d8d0c4" }, x: 2.0, z: 2.25, face: Math.PI, act: "grind", talk: ["Joseph! Have you eaten? You're thin as a fence post."] }));
      for (let i = 0; i < 8; i++) beast(i % 3 === 2 ? "lamb" : "sheep", 82 + rnd() * 9, 28 + rnd() * 17, [80, 27, 92, 47], { noTag: 4 });
      for (let i = 0; i < 5; i++) beast("chicken", 13 + rnd() * 9, 48.5 + rnd() * 3.5, [12.5, 48.2, 23.5, 52.5]);
      beast("donkey", 2.0, 5.5, null, { map: "farm", name: "Donkey", talk: ["Hee-haw!"], talkLabel: "Pat" });
    }
    async function sleep(api) {
      const st = api.state, p = api.player, room = api.maps.joseph;
      if (st.stage !== "bed") { api.flash(st.stage === "home" ? "Not yet." : "Joseph is rested. Time to go to Mary's house."); return; }
      st.stage = "dream"; api.lock(true); api.goal("");
      await api.walkTo(p, 2.35, 1.7, 2);
      p.speed = 0; p.turn = p.face = -Math.PI / 2; await api.wait(300);
      // he lies down on the bed, head to the north
      p.pose = 2; p.ghost = true;
      const m = p.mesh;
      await api.tween(700, (u) => { m.position.set(2.35 - u * 0.95, 0.5 + u * 0.55, 1.7 + u * 0.4); m.rotation.set(-Math.PI / 2 * u, (1 - u) * -Math.PI / 2, 0); });
      Sound.sfx("lamp");
      await api.tween(1200, (u) => { room.lamp.intensity = 0; room.lampOff = u > 0.5; });
      api.applyLight("interiorNight");
      for (let i = 0; i < 3; i++) { zzz(api, m.position.x, m.position.y + 0.4, m.position.z - 0.9); await api.wait(900); }
      // the dream
      api.ui.dream.classList.add("on"); await api.wait(1200);
      angel.mesh.visible = true; angel.hy = 3.0; angel.y = 3.0; Sound.sfx("heal");
      // the angel's own light fills the dark room
      const lampPos = room.lamp.position.clone(); room.lamp.color.set("#e8ecff"); room.lamp.position.set(angel.x, 2.4, angel.z + 0.6); room.lampOff = false; room.flame.visible = false;
      api.camZoom(0.85);
      await api.tween(1800, (u) => { angel.hy = 3.0 - u * 2.3; angel.glow.material.opacity = u * 0.9; });
      api.faceTo(angel, m.position.x, m.position.z);
      api.say([
        { ref: "Matthew 1:20" },
        { who: "The angel of the Lord", ref: "Matthew 1:21" },
        { ref: "Matthew 1:22" }, { ref: "Matthew 1:23" },
      ], async () => {
        await api.tween(1500, (u) => { angel.hy = 0.7 + u * 3; angel.glow.material.opacity = 0.9 * (1 - u); });
        angel.mesh.visible = false; room.lamp.position.copy(lampPos); room.lamp.color.set("#ffb860"); room.lampOff = true;
        api.ui.dream.classList.remove("on");
        await api.fade(true, 900);
        // morning
        st.night = false; light = "morning"; room.lampOff = false; api.applyLight("interior"); api.camZoom(1);
        for (const e of dusk) api.removeEnt(e);
        dusk = [];
        morningFolk(api, { noJoseph: true, hero: "Joseph" });
        m.rotation.set(0, 0, 0); p.pose = false; p.ghost = false; api.place(p, "joseph", 2.4, 2.0, Math.PI / 2);
        await api.wait(400);
        await api.fade(false, 900);
        api.lock(false);
        st.stage = "mary";
        api.say([{ text: "Joseph wakes. Morning light fills the house.", box: true }], () => {
          api.goal("Go to Mary's house, on the terrace west of the shop");
        });
      }, { narrate: true, speakers: { "The angel of the Lord": angel } });
    }
    function zzz(api, x, y, z) { const el = document.createElement("div"); el.className = "vg-zzz"; el.textContent = "Z"; const sp = api.toScreen(x, y, z); el.style.left = sp.x + "px"; el.style.top = sp.y + "px"; api.ui.screen.insertBefore(el, api.ui.fade); setTimeout(() => el.remove(), 2300); }
    async function knock(api, d) {
      const p = api.player, st = api.state;
      st.stage = "end"; api.lock(true); api.goal("");
      const sx = d.x, sz = d.z + 1.75;
      await api.walkTo(p, sx, sz, 2.4);
      p.speed = 0; p.turn = p.face = Math.PI;
      for (let i = 0; i < 3; i++) { Sound.sfx("step"); p.c.arms[0].rotation.x = -1.8; await api.wait(260); p.c.arms[0].rotation.x = -1.2; await api.wait(140); }
      await api.wait(500);
      Sound.sfx("door"); await api.tween(380, (u) => (d.door.rotation.y = u * 1.9));
      mary = person({ name: "Mary", look: { ...LOOK.mary }, x: d.x, z: d.z + 0.25, face: 0 }); mary.ghost = true; mary.route = null;
      { const t1 = performance.now(); while (performance.now() - t1 < 600) { const dt = await api.frame(); mary.z += 0.85 * dt; mary.speed = 1; } }
      mary.speed = 0; mary.ghost = false;
      p.turn = p.face = Math.PI; api.camZoom(0.8);
      api.say([{ ref: "Matthew 1:24" }, { ref: "Matthew 1:25" }], async () => {
        Sound.sfx("unlock");
        saveV("d", (v) => { v.done = [...new Set([...(v.done || []), "joseph"])]; });
        await api.wait(600); api.camZoom(1);
        api.questDone("main"); markPrologue(3);
        api.end({
          title: "Fear Not, Joseph", sub: `Pages found: ${api.state.pages.length} of ${ch.pages.length} · Nazareth notes: ${api.state.notes.size} of ${NOTES.length}`,
          html: pagesHtml(api, ch),
          buttons: [
            { label: "Continue: No Room", fn: () => api.stop("next") },
            { label: "Back to title", fn: () => api.stop("quit") },
          ],
        });
      }, { narrate: true });
    }
    return ch;
  }

  // the village chapters stand in for prologue chapters 1 (Mary) and 3 (Joseph) in the main game
  function markPrologue(key) {
    try { const s = JSON.parse(localStorage.getItem("wwj.save") || "{}"); const p = s.prologue || (s.prologue = { done: [], pages: {} }); p.done = [...new Set([...(p.done || []), key])].sort((a, b) => a - b); localStorage.setItem("wwj.save", JSON.stringify(s)); } catch (e) { /* storage blocked */ }
  }
  function level(id) {
    const make = id === "joseph" ? josephChapter : maryChapter;
    return { village: true, title: id === "joseph" ? "Fear Not, Joseph" : "Highly Favoured", isRunning: () => VG.isRunning(), start: (cb) => VG.run(make(), (reason) => cb(reason === "next" || reason === "done" ? reason : "quit")) };
  }
  // ------------------------------------------------------------ entry from the title menu
  function open(exitCb) {
    const after = (reason) => {
      if (reason === "next-joseph") return VG.run(josephChapter(), after);
      if (reason === "next-mary") return VG.run(maryChapter(), after);
      exitCb(reason);
    };
    VG.chooser([
      { label: "Mary's morning (Luke 1)", go: () => VG.run(maryChapter(), after) },
      { label: "Joseph's evening (Matthew 1)", go: () => VG.run(josephChapter(), after) },
    ], exitCb);
  }
  return { open, level, maryChapter, josephChapter, NOTES };
})();
