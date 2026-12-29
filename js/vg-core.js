// Village engine: a three-quarter, top-down explorable world (our own take on the classic
// toy-like adventure feel Bobby asked for on 2026-12-09). Free analog movement, a steep
// perspective camera that follows, tilt-shift blur, enterable homes that float in a dark
// room view, people with routines, talk bubbles above heads, and strict grounded collision:
// everything walks on one height grid, so nobody passes through walls, trees or each other.
//
//   const W = VG.world();                 // the shared scene, maps and helpers
//   VG.run(chapter, exitCb)               // play a chapter (see js/vg-nazareth.js)
//
// Coordinates: x east, z south (toward the camera), y up. One unit is about half a person.
const VG = (() => {
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (() => { let s = 1234567; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

  // ---------------------------------------------------------------- textures
  function canvasTex(w, h, paint, repeat = true) {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const g = cv.getContext("2d"); paint(g, w, h);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }
  function speckle(g, w, h, n, cols, size = 2) {
    for (let i = 0; i < n; i++) { g.fillStyle = cols[(rnd() * cols.length) | 0]; const s = size * (0.5 + rnd()); g.fillRect(rnd() * w, rnd() * h, s, s); }
  }
  function blocks(g, w, h, rows, base, light, dark, mortar, jitter = 0.25) {
    g.fillStyle = mortar; g.fillRect(0, 0, w, h);
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = r % 2 ? -rh * 0.9 : 0;
      while (x < w) {
        const bw = rh * (1.2 + rnd() * 1.1);
        const c = rnd(); g.fillStyle = c < 0.33 ? light : c < 0.66 ? base : dark;
        const pad = 2.2;
        roundRect(g, x + pad, r * rh + pad, bw - pad * 2, rh - pad * 2, rh * 0.28); g.fill();
        // soft top highlight and bottom shade, so each stone looks pressed from clay
        g.fillStyle = "rgba(255,255,255,.10)"; g.fillRect(x + pad + 2, r * rh + pad + 1, bw - pad * 2 - 4, 3);
        g.fillStyle = "rgba(0,0,0,.10)"; g.fillRect(x + pad + 2, r * rh + rh - pad - 4, bw - pad * 2 - 4, 3);
        x += bw;
      }
    }
    if (jitter) speckle(g, w, h, w * h * 0.004, ["rgba(0,0,0,.08)", "rgba(255,255,255,.08)"], 2);
  }
  function roundRect(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  let TEX = null;
  function textures() {
    if (TEX) return TEX;
    TEX = {
      plaster: canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = "#e8d8bc"; g.fillRect(0, 0, w, h);
        // faint stone courses under the lime wash
        g.globalAlpha = 0.35; blocks(g, w, h, 6, "#e2d0b0", "#eee0c6", "#d6c2a0", "#cdb592", 0); g.globalAlpha = 1;
        speckle(g, w, h, 900, ["rgba(120,90,60,.10)", "rgba(255,255,255,.18)", "rgba(160,120,80,.08)"], 3);
      }),
      stone: canvasTex(256, 256, (g, w, h) => blocks(g, w, h, 5, "#b8a486", "#cbb898", "#9f8b6e", "#7f6d55")),
      rock: canvasTex(256, 256, (g, w, h) => blocks(g, w, h, 3, "#a89478", "#bca88a", "#8a7860", "#6a5a48")),
      cobble: canvasTex(256, 256, (g, w, h) => blocks(g, w, h, 6, "#c9b596", "#d9c7a8", "#b29e80", "#9a8466")),
      wood: canvasTex(128, 128, (g, w, h) => {
        for (let i = 0; i < 8; i++) { g.fillStyle = ["#8a5e38", "#94663e", "#7e5432"][i % 3]; g.fillRect(0, i * 16, w, 16); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, i * 16, w, 1.5); }
        speckle(g, w, h, 300, ["rgba(60,30,10,.25)", "rgba(255,220,170,.12)"], 2);
      }),
      roof: canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = "#cfa77c"; g.fillRect(0, 0, w, h);
        speckle(g, w, h, 1400, ["rgba(120,80,50,.16)", "rgba(255,230,200,.16)"], 3);
        g.strokeStyle = "rgba(110,70,40,.35)"; g.lineWidth = 1.5;
        for (let i = 0; i < 9; i++) { g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (rnd() - 0.5) * 50; y += (rnd() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
      }),
      floor: canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = "#b08a62"; g.fillRect(0, 0, w, h);
        speckle(g, w, h, 1800, ["rgba(80,50,30,.18)", "rgba(240,210,170,.14)"], 3);
      }),
      flags: canvasTex(256, 256, (g, w, h) => blocks(g, w, h, 4, "#bfa682", "#cdb692", "#a89070", "#8a7356")),
      thatch: canvasTex(128, 128, (g, w, h) => {
        g.fillStyle = "#b48a50"; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 260; i++) { g.strokeStyle = rnd() < 0.5 ? "rgba(90,60,20,.35)" : "rgba(240,210,140,.35)"; g.beginPath(); const x = rnd() * w, y = rnd() * h; g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 6, y + 14); g.stroke(); }
      }),
    };
    return TEX;
  }

  // ---------------------------------------------------------------- materials
  const MATS = {};
  // See-through circle: anything between the camera and Mary (a tree crown, a roof, a wall top) opens a soft hole around her.
  // A second hole can follow someone else (the lost kid). Only fragments above the person's waist and nearer the camera are cut.
  const HOLE = { uVgSoft: { value: 0 }, uVgHole: { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] }, uVgY: { value: new THREE.Vector4(-99, -99, -99, -99) } };
  // Painted look: every box face darkens softly toward its edges and catches light along its top edge, so blocks read
  // as rounded, hand-made toys. Faces carry their own size in the "bev" attribute (Builder, Blocky.mergeParts).
  const TOY_VERT_DECL = "attribute vec4 bev;\nvarying vec4 vBev;\nvarying float vBevNy;";
  const TOY_VERT = "vBev = bev; vBevNy = normal.y;";
  const TOY_FRAG_DECL = "uniform float uToy;\nvarying vec4 vBev;\nvarying float vBevNy;";
  const TOY_FRAG = `if (uToy > 0.5 && vBev.z > 0.0 && vBev.w > 0.0) {
    float bw = min(0.09, 0.3 * min(vBev.z, vBev.w));
    float dEdge = min(min(vBev.x, vBev.z - vBev.x), min(vBev.y, vBev.w - vBev.y));
    float eIn = smoothstep(0.0, bw, dEdge);
    diffuseColor.rgb *= mix(0.78, 1.0, eIn);
    float topLit = (1.0 - abs(vBevNy)) * smoothstep(bw * 2.4, bw * 0.7, vBev.w - vBev.y) * eIn;
    diffuseColor.rgb += (vec3(1.0) - diffuseColor.rgb) * topLit * 0.22;
  }`;
  // big flat faces: slow light and dark patches so a tile never reads as a tile, soft shade near the foot and under the top
  // edge, and a paler worn line along the edges
  const RICH_FRAG = `if (vBev.z > 0.0 && vBev.w > 0.0) {
    float side = 1.0 - smoothstep(0.3, 0.7, abs(vBevNy)), big = smoothstep(0.5, 1.4, min(vBev.z, vBev.w)) * side;
    if (big > 0.0) {
      vec2 wq = vec2(vVgW.x + vVgW.z, vVgW.y); float n1 = texture2D(uRichN, wq / 7.3).r, n2 = texture2D(uRichN, wq / 2.9 + 0.37).r;
      diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.86, 0.80, 0.74), vec3(1.07, 1.06, 1.04), smoothstep(0.3, 0.7, n1)), big * 0.8);
      float foot = 1.0 - smoothstep(0.0, 0.55 + n2 * 0.5, vBev.y), eave = 1.0 - smoothstep(0.0, 0.4, vBev.w - vBev.y);
      diffuseColor.rgb *= 1.0 - big * (0.34 * foot * foot + 0.10 * eave);
    }
  }`;
  function seeThrough(m) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uVgSoft = HOLE.uVgSoft; sh.uniforms.uVgHole = HOLE.uVgHole; sh.uniforms.uVgY = HOLE.uVgY; sh.uniforms.uToy = TOYU.uToy;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vVgW;\n" + TOY_VERT_DECL).replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\nvVgW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\nvVgW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif\n" + TOY_VERT);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + TOY_FRAG_DECL).replace("#include <color_fragment>", "#include <color_fragment>\n" + TOY_FRAG);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vVgW;\nuniform vec4 uVgHole[2];\nuniform vec4 uVgY;\nuniform float uVgSoft;").replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      float vgCover = 1.0;
      for (int i = 0; i < 2; i++) {
        vec4 h = uVgHole[i]; vec2 yz = i == 0 ? uVgY.xy : uVgY.zw;
        if (h.z > 0.0 && vVgW.y > yz.x && vVgW.z > yz.y && gl_FragCoord.z < h.w) {
          float r = length(gl_FragCoord.xy - h.xy) / h.z;
          #ifdef OPAQUE
          float edge = uVgSoft > 0.5 ? 0.7 : 0.85;
          #else
          float edge = 0.85;
          #endif
          if (r < edge) discard;
          if (uVgSoft > 0.5) vgCover = min(vgCover, smoothstep(0.66, 1.0, r));
        }
      }`).replace("#include <opaque_fragment>", "#include <opaque_fragment>\n#ifdef OPAQUE\ngl_FragColor.a = vgCover;\n#endif");
    };
    // the circle's edge fades by how much of each pixel is covered (the same smoothing that softens every outline). It was a
    // pattern of dots, and those dots crawled over the walls whenever Mary walked (Bobby's flicker, 2026-12-28).
    m.alphaToCoverage = !m.transparent;
    if (RICH) { const base = m.onBeforeCompile; m.onBeforeCompile = (sh) => { base(sh); sh.uniforms.uRichN = DETAIL.uDetail2; sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uRichN;").replace("#include <color_fragment>", "#include <color_fragment>\n" + RICH_FRAG); }; }
    m.customProgramCacheKey = () => (RICH ? "vgsee4r" : "vgsee4");
  }
  const _hv = new THREE.Vector3(), _bs = new THREE.Vector2();
  function setHole(i, x, y, z) {
    const h = HOLE.uVgHole.value[i];
    if (x == null) { h.z = 0; return; }
    HOLE.uVgSoft.value = postOn() || !perfLite() ? 1 : 0;
    renderer.getDrawingBufferSize(_bs);
    _hv.set(x, y + 0.9, z).project(camera);
    h.set((_hv.x * 0.5 + 0.5) * _bs.x, (_hv.y * 0.5 + 0.5) * _bs.y, 82 * _bs.x / 1280, _hv.z * 0.5 + 0.5 - 0.0005);
    // only things above her waist and south of her (between her and the camera) are cut, so trees behind her stay whole
    if (i === 0) { HOLE.uVgY.value.x = y + 0.75; HOLE.uVgY.value.y = z - 0.2; } else { HOLE.uVgY.value.z = y + 0.6; HOLE.uVgY.value.w = z - 0.2; }
  }
  // The painted look (default since 2026-12-09): hand-painted, toy-like textures in data/tex/toy
  // (most made by tools/paint_textures.py; plaster, roof, wood, floor and stone are Bobby's clay pack textures), soft rounded edges on every box and a warmer grade.
  // "Classic" (the pause toggle) goes back to the first canvas textures.
  // Richer surfaces (Bobby 2026-12-27: "more defined, more detail, better textures, better PBR materials"): sharper
  // pictures of his clay textures with depth maps (data/tex/rich), rounded box edges, shade where walls meet the ground.
  // ?rich=0 shows the plainer surfaces from before.
  const RICH = !/[?&]rich=0/.test(location.search);
  const RICH_N = { plaster: 0.9, stone: 0.6, wood: 0.8, roof: 0.8, floor: 0.9 };          // how deep each one looks
  const LOOKS = { classic: true };   // Painted was dropped (Bobby 2026-12-19); Classic now carries his textures   // Classic is the default (Bobby, 2026-12-12)
  const PH_KEYS = { plaster: "plaster", plasterW: "plaster", plasterR: "plaster", stone: "stone", rock: "rock", hill: "hill", cobble: "plaza", flags: "plaza", wood: "wood", woodD: "wood", roof: "roof", floor: "floor" };
  // plain-coloured materials get a grey painted multiplier (leaf clusters, bark strokes, cloth folds, clay rings)
  const MULT_KEYS = { leaf: "leaf", leafO: "leaf", leafD: "leaf", leafF: "leaf", grassTuft: "leaf", bark: "bark", clay: "clay", clayL: "clay", bread: "clay", straw: "bark" };
  const LINEAR = { ground: 1, grass: 1, leaf: 1, bark: 1, cloth: 1, clay: 1 };
  const DETAIL = { uDetail: { value: null }, uDetail2: { value: null }, uPave: { value: null }, uPlaza: { value: new THREE.Vector3(0, 0, -1) }, uDetailOn: { value: 1 }, uLite: { value: 0 }, uLanes: { value: null }, uLaneSize: { value: new THREE.Vector2(0, 0) }, uTurf: { value: null }, uDirt: { value: null }, uCobble: { value: null }, uGna: { value: null }, uGnb: { value: null } };
  const TOYU = { uToy: { value: LOOKS.classic ? 0 : 1 } };          // soft rounded box edges (shader, see seeThrough)
  // Bobby's village textures (2026-12-12, galilee_blocky_clay_pack/textures: limewash mudbrick, packed clay and straw roof,
  // rough timber, packed earth floor, fieldstone drystack): photo-scale tiles, so they repeat less often than the old painted ones
  // (plaster tiles every 3.3 m, stone walls (s 1.2) every 3.4 m, roof and floor every 2.9 m, wood every 2 m)
  const PH_REP = { plaster: 0.6, stone: 0.35, roof: 0.7, floor: 0.7 };
  let PHT = null;
  function phTex() {
    if (PHT) return PHT;
    const ld = new THREE.TextureLoader(); PHT = {};          // grain and multipliers are plain numbers, so they stay linear
    if (RICH) {
      const rt = (f, srgb, rep) => { const t = ld.load(`data/tex/rich/${f}.webp?v=${window.WWJ_BUILD || ""}`); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (rep) t.repeat.setScalar(rep); return t; };
      for (const n in RICH_N) { PHT[n] = rt(n, true, PH_REP[n]); PHT[n + "-n"] = rt(n + "-n", false, PH_REP[n]); }
      DETAIL.uGna.value = PHT["ground-a"] = rt("ground-a"); DETAIL.uGnb.value = PHT["ground-b"] = rt("ground-b");
    }
    for (const n of ["plaster", "stone", "rock", "wood", "roof", "floor", "ground", "grass", "plaza", "leaf", "bark", "cloth", "clay", "turf", "dirt", "cobble", "hill"]) {
      if (PHT[n]) continue;
      const t = ld.load(`data/tex/toy/${n}.jpg?v=${window.WWJ_BUILD || ""}`); t.colorSpace = LINEAR[n] ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = perfLite() ? 1 : RICH ? 8 : 4; if (PH_REP[n]) t.repeat.setScalar(PH_REP[n]); PHT[n] = t;
    }
    DETAIL.uDetail.value = PHT.ground; DETAIL.uDetail2.value = PHT.grass; DETAIL.uPave.value = PHT.plaza; DETAIL.uTurf.value = PHT.turf; DETAIL.uDirt.value = PHT.dirt; DETAIL.uCobble.value = PHT.cobble;
    return PHT;
  }
  function paintMat(m) {
    const k = m.userData.key, P = phTex();          // one look (Bobby 2026-12-19): Classic shading with his clay pack textures
    if (PH_KEYS[k] && m.userData.base) { m.map = P ? P[PH_KEYS[k]] : m.userData.base; const d = RICH && RICH_N[PH_KEYS[k]]; if (d) { m.normalMap = P[PH_KEYS[k] + "-n"]; m.normalScale.set(d, d); } }
    if (MULT_KEYS[k]) { m.map = P ? P[MULT_KEYS[k]] : null; m.color.copy(m.userData.baseColor); if (P) m.color.multiplyScalar(1.12); }
    m.needsUpdate = true;
  }
  function applyLook() { for (const k in MATS) paintMat(MATS[k]); TOYU.uToy.value = LOOKS.classic ? 0 : 1; if (typeof Blocky !== "undefined" && Blocky.setToy) Blocky.setToy(!LOOKS.classic); if (ui && ui.gl) ui.gl.classList.toggle("painted", !LOOKS.classic); }
  // camera angle: high (steep, see the most ground), medium (classic three-quarter) or low (close, see faces)
  const VIEWS = {
    high: { label: "High", out: { y: 21, z: 15.5 }, in: { y: 13.5, z: 9.8 } },
    medium: { label: "Medium", lift: 0.25, out: { y: 14.5, z: 16.5 }, in: { y: 10.5, z: 10.8 } },
    low: { label: "Low", lift: 0.5, out: { y: 8.6, z: 14.2 }, in: { y: 7.2, z: 10.4 } },
  };
  const VIEW = { k: (() => { try { return localStorage.getItem("wwj.view2") || "low"; } catch (e) { return "low"; } })() };
  function setView(k) { if (!VIEWS[k]) return; VIEW.k = k; try { localStorage.setItem("wwj.view2", k); } catch (e) {} }
  function setLookMode(painted) { LOOKS.classic = !painted; try { localStorage.setItem("wwj.look2", painted ? "painted" : "classic"); } catch (e) {} applyLook(); }
  // the big painted ground gets fine photo grain (dirt and pebbles) multiplied over it in the detailed look
  // o.plaza = { x, z, r }: a disc of clay-styled flagstones (Poly Haven Grassy Cobblestone) laid over the painted ground
  // the land beyond the village: Bobby's rocky hillside, two copies (one turned) blended by a slow noise so its big rocks don't line up
  function hillDetail(m) {
    phTex();
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uHill = { value: PHT.hill }; sh.uniforms.uNoise = DETAIL.uDetail2;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vHlW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvHlW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vHlW;\nuniform sampler2D uHill;\nuniform sampler2D uNoise;")
        .replace("#include <map_fragment>", "#include <map_fragment>\nvec2 hw = vec2(vHlW.x, -vHlW.z); float hb = smoothstep(0.4, 0.6, texture2D(uNoise, vHlW.xz / 37.0).r); diffuseColor.rgb *= mix(texture2D(uHill, hw / 7.0).rgb, texture2D(uHill, mat2(0.8, -0.6, 0.6, 0.8) * hw / 6.1 + vec2(0.3, 0.6)).rgb, hb);");
    };
    m.customProgramCacheKey = () => "hill";
    return m;
  }
  function groundDetail(m, o = {}) {
    phTex(); if (o.plaza) DETAIL.uPlaza.value.set(o.plaza.x, o.plaza.z, o.plaza.r);
    // o.lanes = { canvas, w, d }: white where a cobbled lane runs (world 0..w, 0..d); Bobby's stone floor is laid there too
    if (o.lanes) { const t = new THREE.CanvasTexture(o.lanes.canvas); t.colorSpace = THREE.NoColorSpace; t.flipY = false; DETAIL.uLanes.value = t; DETAIL.uLaneSize.value.set(o.lanes.w, o.lanes.d); }
    // grass or dirt is decided from a blurrier sample of the painted ground, so patches don't flicker
    // between turf and dirt as the camera moves (Bobby's report, 2026-12-11)
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uDetail = DETAIL.uDetail; sh.uniforms.uDetail2 = DETAIL.uDetail2; sh.uniforms.uPave = DETAIL.uPave; sh.uniforms.uPlaza = DETAIL.uPlaza; sh.uniforms.uDetailOn = DETAIL.uDetailOn; sh.uniforms.uLite = DETAIL.uLite; sh.uniforms.uLanes = DETAIL.uLanes; sh.uniforms.uLaneSize = DETAIL.uLaneSize; sh.uniforms.uTurf = DETAIL.uTurf; sh.uniforms.uDirt = DETAIL.uDirt; sh.uniforms.uCobble = DETAIL.uCobble;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vGdW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvGdW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vGdW;\nuniform sampler2D uDetail;\nuniform sampler2D uDetail2;\nuniform sampler2D uPave;\nuniform vec3 uPlaza;\nuniform float uDetailOn;\nuniform float uLite;\nuniform sampler2D uLanes;\nuniform vec2 uLaneSize;\nuniform sampler2D uTurf;\nuniform sampler2D uDirt;\nuniform sampler2D uCobble;")
        .replace("#include <map_fragment>", "#include <map_fragment>\nif (uDetailOn > 0.5) { vec3 dc = max(diffuseColor.rgb, vec3(0.001));\n#ifdef USE_MAP\nvec3 dm = max(diffuse * texture2D(map, vMapUv, 2.5).rgb, vec3(0.001));\n#else\nvec3 dm = dc;\n#endif\nfloat green = smoothstep(0.52, 0.4, dm.b / dm.g) * smoothstep(0.7, 0.84, dm.g / dm.r); float dd = texture2D(uDetail, vGdW.xz / 3.0).r * 2.0; float gg = texture2D(uDetail2, vGdW.xz / 5.0).r * 2.0 * (0.85 + 0.3 * texture2D(uDetail2, vGdW.xz / 23.0).r); if (green < 1.0) { vec2 dw = vec2(vGdW.x, -vGdW.z); vec2 dq = dw / 2.6; vec2 dr = mat2(0.8, -0.6, 0.6, 0.8) * dw / 2.3 + vec2(0.53, 0.19); vec3 dcol; if (uLite > 0.5) dcol = texture2D(uDirt, dq).rgb; else { float db = smoothstep(0.38, 0.62, texture2D(uDetail2, vGdW.xz / 27.0 + 0.5).r); dcol = mix(texture2D(uDirt, dq).rgb, texture2D(uDirt, dr).rgb, db); } float dl = dot(dc, vec3(0.3, 0.59, 0.11)) / 0.55; diffuseColor.rgb = mix(diffuseColor.rgb, dcol * mix(1.0, dl, 0.45), 1.0 - green); } if (green > 0.0) { vec2 tq = vec2(vGdW.x, -vGdW.z) / 5.5; vec2 tr = vec2(vGdW.x, -vGdW.z) / 4.6 + vec2(0.37, 0.71); vec3 tc; if (uLite > 0.5) tc = texture2D(uTurf, tq).rgb; else { float tb = smoothstep(0.38, 0.62, texture2D(uDetail2, vGdW.xz / 31.0).r); tc = mix(texture2D(uTurf, tq).rgb, texture2D(uTurf, tr).rgb, tb); } float pl = dot(dc, vec3(0.3, 0.59, 0.11)) / 0.42; diffuseColor.rgb = mix(diffuseColor.rgb, tc * mix(1.0, pl, 0.3), green); } vec2 cw = vec2(vGdW.x, -vGdW.z); vec3 cob; if (uLite > 0.5) cob = texture2D(uCobble, cw / 2.8).rgb * 0.94; else cob = mix(texture2D(uCobble, cw / 2.8).rgb, texture2D(uCobble, cw / 3.1 + vec2(0.41, 0.23)).rgb, smoothstep(0.4, 0.6, texture2D(uDetail2, vGdW.xz / 29.0 + 0.3).r)) * 0.94; if (uPlaza.z > 0.0) { float pd = length(vGdW.xz - uPlaza.xy) + (dd - 1.0) * 2.0; float pm = 1.0 - smoothstep(uPlaza.z - 1.4, uPlaza.z, pd); if (pm > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, cob, pm); } if (uLaneSize.x > 0.0) { float lm = smoothstep(0.32, 0.62, texture2D(uLanes, vGdW.xz / uLaneSize).r + (dd - 1.0) * 0.35); if (lm > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, cob, lm); } }");
    };
    if (RICH) {
      const base = m.onBeforeCompile;
      m.onBeforeCompile = (sh) => {
        base(sh); sh.uniforms.uGna = DETAIL.uGna; sh.uniforms.uGnb = DETAIL.uGnb; Object.assign(sh.uniforms, VGColor.ground);
        // the same tiles and the same mixing as the colour above, so every stone's light and shade sits on its own stone
        const f = sh.fragmentShader; if (!/float green = /.test(f)) console.error("rich ground: the colour code changed");
        sh.fragmentShader = f.replace("#include <common>", "#include <common>\nuniform vec2 uCgA; uniform vec3 uCgD, uCgS, uCgG;\nuniform sampler2D uGna;\nuniform sampler2D uGnb;\nfloat rGreen = 0.0, rStone = 0.0; vec2 rn2(vec2 t){ return t * 2.0 - 1.0; }")
          .replace("float green = ", "float green = 0.0; green = ")
          .replace("vec2 cw = vec2(vGdW.x", "rGreen = green; vec2 cw = vec2(vGdW.x")
          .replace("if (pm > 0.0) diffuseColor", "rStone = max(rStone, pm); if (pm > 0.0) diffuseColor").replace("if (lm > 0.0) diffuseColor", "rStone = max(rStone, lm); if (lm > 0.0) diffuseColor")
          .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
          if (uLite < 0.5) {
              float gl = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(gl), diffuseColor.rgb, uCgA.x) * mix(uCgD, uCgS, rStone), 1.0 - rGreen); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(gl), diffuseColor.rgb, uCgA.y) * uCgG, rGreen);          // sun-bleached earth and limestone, less orange
            if (rStone < 1.0 && rGreen < 1.0) {          // small pebbles between the big soft shapes, so bare earth stays crisp up close
              vec2 pq = mat2(0.28, 0.96, -0.96, 0.28) * vec2(vGdW.x, -vGdW.z) / 0.92; vec3 LU = vec3(0.3, 0.59, 0.11);
              float pb = dot(texture2D(uDirt, pq).rgb, LU) / max(0.05, dot(texture2D(uDirt, pq, 7.0).rgb, LU)); diffuseColor.rgb *= mix(1.0, clamp(pb, 0.55, 1.5), 0.6 * (1.0 - rGreen) * (1.0 - smoothstep(9.0, 26.0, length(vViewPosition))));
            }
            float far = 1.0 - smoothstep(14.0, 34.0, length(vViewPosition)); vec2 w = vec2(vGdW.x, -vGdW.z), gn = vec2(0.0);
            if (far > 0.0) {
              if (rStone < 1.0) {
                vec4 a = texture2D(uGna, w / 2.6); vec2 d1 = rn2(a.xy); mat2 R = mat2(0.8, -0.6, 0.6, 0.8); vec2 d2 = rn2(texture2D(uGna, R * w / 2.3 + vec2(0.53, 0.19)).xy) * R;
                vec2 dn = mix(d1, d2, smoothstep(0.38, 0.62, texture2D(uDetail2, vGdW.xz / 27.0 + 0.5).r));
                vec2 q1 = w / 5.5, q2 = w / 4.6 + vec2(0.37, 0.71); vec2 tn = rGreen > 0.0 ? mix(vec2(texture2D(uGna, q1).z, texture2D(uGnb, q1).z), vec2(texture2D(uGna, q2).z, texture2D(uGnb, q2).z), smoothstep(0.38, 0.62, texture2D(uDetail2, vGdW.xz / 31.0).r)) * 2.0 - 1.0 : vec2(0.0);
                gn = mix(dn, tn, rGreen) * 0.8;
              }
              if (rStone > 0.0) { vec2 cn = rn2(mix(texture2D(uGnb, w / 2.8).xy, texture2D(uGnb, w / 3.1 + vec2(0.41, 0.23)).xy, smoothstep(0.4, 0.6, texture2D(uDetail2, vGdW.xz / 29.0 + 0.3).r))); gn = mix(gn, cn * 1.15, rStone); }
              normal = normalize(normal + mat3(viewMatrix) * vec3(gn.x, 0.0, -gn.y) * far);
            }
          }`);
      };
    }
    m.customProgramCacheKey = () => (RICH ? "vgground4r" : "vgground4");
    return m;
  }
  // Bobby's clay asset pack (galilee_blocky_clay_pack/textures): woven textiles, metals and rope, as 512 px tiles in data/tex/clay.
  // rx, ry: tiles per texture-coordinate unit (box faces map 2 world units to one unit, so 2 = a tile every metre).
  const CLAY = {};
  function clayTex(name, rx = 1, ry = rx) {
    const k = name + "@" + rx + "," + ry;
    if (!CLAY[k]) {
      const t = new THREE.TextureLoader().load(`data/tex/clay/${name}.jpg?v=${window.WWJ_BUILD || ""}`);
      t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; CLAY[k] = t;
    }
    return CLAY[k];
  }
  function mat(key) {
    if (MATS[key]) return MATS[key];
    const T = textures();
    const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, ...o });
    const defs = {
      plaster: () => std({ map: T.plaster, color: "#fff8ec" }), plasterW: () => std({ map: T.plaster, color: "#fff0dc" }),
      plasterR: () => std({ map: T.plaster, color: "#f4c9a4" }),
      stone: () => std({ map: T.stone }), rock: () => std({ map: T.rock }), hill: () => std({ map: T.rock }), cobble: () => std({ map: T.cobble }),
      wood: () => std({ map: T.wood, ...(RICH && { color: new THREE.Color(1.3, 1.24, 1.16) }) }), woodD: () => std({ map: T.wood, color: RICH ? new THREE.Color(0.86, 0.72, 0.62) : "#a08070" }),
      roof: () => std({ map: T.roof }), floor: () => std({ map: T.floor }), flags: () => std({ map: T.flags }),
      thatch: () => std({ map: T.thatch }),
      // cloth: awnings, market cloth, rugs, bedding and looms in Bobby's textiles (yellow, red, blue and white kept as their colours)
      dark: () => std({ color: "#2a1c16" }), cloth: () => std({ map: clayTex("shawl_ochresand", 1.6) }), clothR: () => std({ map: clayTex("shawl_terracottastripes", 1.6) }),
      clothB: () => std({ map: clayTex("shawl_slatestriped", 1.6) }), clothW: () => std({ map: clayTex("textile_unbleachedlinen", 1.6) }),
      iron: () => std({ map: clayTex("iron"), metalness: 0.55, roughness: 0.5 }), bronze: () => std({ map: clayTex("bronze"), metalness: 0.6, roughness: 0.4 }),
      rope: () => std({ map: clayTex("rope", 2) }), ropeV: () => std({ map: clayTex("rope", 1, 14) }), clay: () => std({ color: RICH ? "#b2764e" : "#b8693e" }), clayL: () => std({ color: RICH ? "#c8936a" : "#cf8a58" }),
      leaf: () => std({ color: "#7d9a52" }), leafO: () => std({ color: "#8fa070" }), leafD: () => std({ color: "#5f7e3e" }), leafF: () => std({ color: "#6c9446" }),
      bark: () => std({ color: "#6a5040" }), wool: () => std({ map: clayTex("textile_coarsewool", 1.6) }), black: () => std({ color: "#1c1a1a" }),
      straw: () => std({ color: "#d8b86a" }), soil: () => std({ color: "#7a5a3c" }), fruitR: () => std({ color: "#b8343a" }), fruitG: () => std({ color: "#8aa84a" }), fruitY: () => std({ color: "#e0b040" }),
      bread: () => std({ color: "#c88a4a" }), water: () => std({ color: "#5a9ac8", roughness: 0.2, emissive: "#16384e", emissiveIntensity: 0.4 }),
      glow: () => new THREE.MeshBasicMaterial({ color: "#ffd890" }), windowLit: () => new THREE.MeshBasicMaterial({ color: "#2a1c16" }),
      grassTuft: () => std({ color: "#8aa858" }), flowerW: () => std({ color: "#f4f0e0" }), flowerY: () => std({ color: "#f0c840" }),
    };
    MATS[key] = (defs[key] || (() => std({ color: key })))();
    MATS[key].userData.key = key;
    if (RICH && /^cloth/.test(key)) { const m = MATS[key]; m.emissive = new THREE.Color("#ffffff"); m.emissiveMap = m.map; m.emissiveIntensity = 0.07; }          // daylight comes through woven cloth, so the underside of an awning is never black
    if (MATS[key].map) MATS[key].userData.base = MATS[key].map;
    if (MATS[key].color) MATS[key].userData.baseColor = MATS[key].color.clone();
    if (PH_KEYS[key] || MULT_KEYS[key]) paintMat(MATS[key]);
    if (MATS[key].isMeshStandardMaterial) seeThrough(MATS[key]);
    return MATS[key];
  }
  // The same material without the see-through circle, for small open things the hero is never hidden behind
  // (the well's frame): the circle's dotted edge crawled over its thin posts and beam as Mary walked by (Bobby's video, 2026-12-19).
  function solidMat(key) {
    const sk = key + "~solid";
    if (!MATS[sk]) { const src = mat(key), c = src.clone(); c.userData = Object.assign({}, src.userData); MATS[sk] = c; }
    return MATS[sk];
  }

  // ---------------------------------------------------------------- merged box builder (world-unit UVs)
  // Each box adds 6 faces. Horizontal faces map texture by x,z; walls by their run and y. 1 texture tile = S units.
  function Builder() {
    const sets = new Map();          // material key -> {pos, nrm, uv, idx}
    function set(k) { if (!sets.has(k)) sets.set(k, { pos: [], nrm: [], uv: [], bev: [], idx: [], ground: null }); return sets.get(k); }
    const S = 2.0;
    // bev: each vertex's place on its face in world units (u, v) and the face size (w, h), for the painted look's soft rounded edges
    const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    function quad(st, p, n, uv, flat) {
      const b = st.pos.length / 3, W = flat ? 0 : dist3(p[0], p[1]), H = flat ? 0 : dist3(p[1], p[2]);
      const C = [[0, 0], [W, 0], [W, H], [0, H]];
      for (let i = 0; i < 4; i++) { st.pos.push(...p[i]); st.nrm.push(...n); st.uv.push(...uv[i]); st.bev.push(C[i][0], C[i][1], W, H); }
      st.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    // The same box with its edges cut back and shaded round, so it reads as pressed clay and not as a sharp cube. Edges are left
    // square along the bottom (it stands on something) and beside a face that isn't drawn (something is pushed up against it).
    const FACE = [["w", 0, -1], ["e", 0, 1], ["b", 1, -1], ["t", 1, 1], ["n", 2, -1], ["s", 2, 1]];
    const UVF = { t: (p) => [p[0], -p[2]], b: (p) => [p[0], p[2]], s: (p) => [p[0], p[1]], n: (p) => [-p[0], p[1]], e: (p) => [-p[2], p[1]], w: (p) => [p[2], p[1]] };
    const VERT = { t: [[0, 1], [1, 1], [1, 0], [0, 0]], b: [[0, 0], [1, 0], [1, 1], [0, 1]], s: [[0, 0], [1, 0], [1, 1], [0, 1]], n: [[1, 0], [0, 0], [0, 1], [1, 1]], e: [[1, 0], [0, 0], [0, 1], [1, 1]], w: [[0, 0], [1, 0], [1, 1], [0, 1]] };          // the two free axes, low or high, in the order the plain box uses
    function soften(st, lo, hi, s, P, N, skip) {
      const d = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], m = Math.min(...d), big = Math.max(...d); if (m < 0.07 || big < 0.3) return false;
      const r = Math.min(0.075, m * 0.2), has = (f) => !skip.includes(f[0]), cut = (f, g) => f[1] !== g[1] && has(f) && has(g) && f[0] !== "b" && g[0] !== "b";
      const face = (a, sg) => FACE.find((f) => f[1] === a && f[2] === sg), nrm = (f) => { const v = [0, 0, 0]; v[f[1]] = f[2]; return N(...v); };
      // where face f's corner ends up, for the corner on the signs c of all three axes
      const at = (f, c) => { const p = [0, 0, 0]; for (let a = 0; a < 3; a++) p[a] = (c[a] > 0 ? hi[a] : lo[a]) - (a !== f[1] && cut(f, face(a, c[a])) ? r * c[a] : 0); return p; };
      const put = (p, n, uv) => { st.pos.push(...P(...p)); st.nrm.push(...n); st.uv.push(uv[0] / s, uv[1] / s); st.bev.push(0, 0, 0, 0); return st.pos.length / 3 - 1; };
      const tri = (a, b, c, out) => { const g = (i) => new THREE.Vector3(st.pos[i * 3], st.pos[i * 3 + 1], st.pos[i * 3 + 2]), A = g(a), x = g(b).sub(A).cross(g(c).sub(A)); if (x.x * out[0] + x.y * out[1] + x.z * out[2] > 0) st.idx.push(a, b, c); else st.idx.push(a, c, b); };
      for (const f of FACE) {
        if (!has(f)) continue;
        const fr = [0, 1, 2].filter((a) => a !== f[1]), ax = f[0] === "e" || f[0] === "w" ? [2, 1] : f[1] === 1 ? [0, 2] : [0, 1], q = VERT[f[0]].map((v) => { const c = [0, 0, 0]; c[f[1]] = f[2]; c[ax[0]] = v[0] ? 1 : -1; c[ax[1]] = v[1] ? 1 : -1; return at(f, c); });
        quad(st, q.map((p) => P(...p)), nrm(f), q.map((p) => UVF[f[0]](p).map((u) => u / s)));
        for (const g of FACE) {          // the rounded strips, each made once, with this face's own picture carried over the edge
          if (g[1] <= f[1] || !cut(f, g)) continue;
          const e = 3 - f[1] - g[1], nf = nrm(f), ng = nrm(g), o = [nf[0] + ng[0], nf[1] + ng[1], nf[2] + ng[2]], id = [];
          const own = f[1] === 1 && g[1] === 2 ? g : f;          // walls lend their picture to the top edge
          for (const sg of [-1, 1]) { const c = [0, 0, 0]; c[f[1]] = f[2]; c[g[1]] = g[2]; c[e] = sg; const a = at(f, c), b = at(g, c); id.push(put(a, nf, UVF[own[0]](a)), put(b, ng, UVF[own[0]](b))); }
          tri(id[0], id[1], id[3], o); tri(id[0], id[3], id[2], o);
        }
      }
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        const c = [x, 1, z], F3 = [face(0, x), face(1, 1), face(2, z)]; if (!cut(F3[0], F3[1]) || !cut(F3[1], F3[2]) || !cut(F3[0], F3[2])) continue;
        const id = F3.map((f) => { const p = at(f, c); return put(p, nrm(f), UVF[F3[2][0]](p)); }), n = F3.map(nrm); tri(...id, [0, 1, 2].map((i) => n[0][i] + n[1][i] + n[2][i]));
      }
      return true;
    }
    // box from min to max corner; ry rotates around its own centre (radians, optional); skip: faces to leave out
    // Two boxes whose faces lie in exactly the same plane flicker (the two pictures fight for each pixel as the camera moves).
    // Every face drawn is remembered, and a later box whose face would land on one is made a hair smaller on that side.
    const planes = new Map(), HAIR = 0.006;
    const OUT = [["w", 0, 0], ["e", 0, 1], ["t", 1, 1], ["n", 2, 0], ["s", 2, 1]];
    function apart(B, skip) {
      for (const [f, a, hi] of OUT) {
        if (skip.includes(f)) continue;
        const u = (a + 1) % 3, v = (a + 2) % 3, d = hi ? -HAIR : HAIR;
        const hit = (at) => { const q = Math.round(at * 500); for (let i = q - 1; i <= q + 1; i++) for (const r of planes.get(f + i) || []) if (Math.abs(r[4] - at) < 0.0025 && Math.min(r[1], B[1][u]) - Math.max(r[0], B[0][u]) > 0.01 && Math.min(r[3], B[1][v]) - Math.max(r[2], B[0][v]) > 0.01) return true; return false; };
        if (B[1][a] - B[0][a] > 0.05) for (let n = 0; n < 5 && hit(B[hi][a]); n++) B[hi][a] += d;
      }
      for (const [f, a, hi] of OUT) {
        if (skip.includes(f)) continue;
        const u = (a + 1) % 3, v = (a + 2) % 3, key = f + Math.round(B[hi][a] * 500); if (!planes.has(key)) planes.set(key, []);
        planes.get(key).push([B[0][u], B[1][u], B[0][v], B[1][v], B[hi][a]]);
      }
    }
    function box(k, x0, y0, z0, x1, y1, z1, o = {}) {
      if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0];          // corners given the other way round would turn the box inside out
      if (!o.ry && !o.rx && !o.ground) { const B = [[x0, y0, z0], [x1, y1, z1]]; apart(B, o.skip || ""); [[x0, y0, z0], [x1, y1, z1]] = B; }
      const st = set(k), s = o.s || S, gt = o.ground;   // ground: [X0, Z0, W, H] maps the top face onto the big ground texture
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, ry = o.ry || 0, c = Math.cos(ry), sn = Math.sin(ry);
      // rx tilts the box about its own x axis first (a canopy lifted at the front), then ry turns it
      const rx = o.rx || 0, cx2 = Math.cos(rx), sx2 = Math.sin(rx);
      const TX = (x, y, z, py, pz) => (rx ? [x, py + (y - py) * cx2 - (z - pz) * sx2, pz + (y - py) * sx2 + (z - pz) * cx2] : [x, y, z]);
      const P = (x, y, z) => { [x, y, z] = TX(x, y, z, cy, cz); if (!ry) return [x, y, z]; const dx = x - cx, dz = z - cz; return [cx + dx * c + dz * sn, y, cz - dx * sn + dz * c]; };
      const N = (x, y, z) => { [x, y, z] = TX(x, y, z, 0, 0); return ry ? [x * c + z * sn, y, -x * sn + z * c] : [x, y, z]; };
      const skip = o.skip || "";
      if (RICH && !gt && !o.flat && k !== "dark" && k !== "glow" && k !== "windowLit" && soften(st, [x0, y0, z0], [x1, y1, z1], s, P, N, skip)) return;
      const tu = (x, z) => (gt ? [(x - gt[0]) / gt[2], 1 - (z - gt[1]) / gt[3]] : [x / s, -z / s]);
      if (!skip.includes("t")) quad(st, [P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)], N(0, 1, 0), [tu(x0, z1), tu(x1, z1), tu(x1, z0), tu(x0, z0)], !!gt || o.flat);
      if (!skip.includes("b")) quad(st, [P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)], N(0, -1, 0), [[x0 / s, z0 / s], [x1 / s, z0 / s], [x1 / s, z1 / s], [x0 / s, z1 / s]]);
      if (!skip.includes("s")) quad(st, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], N(0, 0, 1), [[x0 / s, y0 / s], [x1 / s, y0 / s], [x1 / s, y1 / s], [x0 / s, y1 / s]]);
      if (!skip.includes("n")) quad(st, [P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0)], N(0, 0, -1), [[-x1 / s, y0 / s], [-x0 / s, y0 / s], [-x0 / s, y1 / s], [-x1 / s, y1 / s]]);
      if (!skip.includes("e")) quad(st, [P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1)], N(1, 0, 0), [[-z1 / s, y0 / s], [-z0 / s, y0 / s], [-z0 / s, y1 / s], [-z1 / s, y1 / s]]);
      if (!skip.includes("w")) quad(st, [P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0)], N(-1, 0, 0), [[z0 / s, y0 / s], [z1 / s, y0 / s], [z1 / s, y1 / s], [z0 / s, y1 / s]]);
    }
    // a centred box: position x,z at its base, size w,h,d
    function cbox(k, x, y, z, w, h, d, o) { box(k, x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, o); }
    // model props (Figures.prop: pots, jars), drawn as one instanced mesh per part at build time
    const props = new Map();
    function prop(name, x, y, z, h, ry = 0, o) { if (!props.has(name)) props.set(name, []); props.get(name).push([x, y, z, h, ry, o]); }
    function buildProps(parent, out) {
      const M = new THREE.Matrix4(), T = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), Sc = new THREE.Vector3();
      for (const [name, list] of props) {
        if (name.startsWith("rich:")) { VGProps.add(parent, name.slice(5), list); continue; }
        const P = typeof Figures !== "undefined" && Figures.prop(name); if (!P) continue;
        for (const p of P) {
          const im = new THREE.InstancedMesh(p.geometry, p.material, list.length);
          list.forEach(([x, y, z, h, ry], i) => { T.compose(V.set(x, y, z), Q.setFromAxisAngle(Y, ry), Sc.set(h, h, h)); M.multiplyMatrices(T, p.matrix); im.setMatrixAt(i, M); });
          im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); parent.add(im); out.push(im);
        }
      }
      props.clear();
    }
    function build(parent, o = {}) {
      const out = [];
      buildProps(parent, out);
      for (const [k, st] of sets) {
        if (!st.idx.length) continue;
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(st.pos, 3));
        g.setAttribute("normal", new THREE.Float32BufferAttribute(st.nrm, 3));
        g.setAttribute("uv", new THREE.Float32BufferAttribute(st.uv, 2));
        g.setAttribute("bev", new THREE.Float32BufferAttribute(st.bev, 4));
        g.setIndex(st.idx); g.computeBoundingSphere();
        const m = new THREE.Mesh(g, typeof k === "string" ? (o.solid ? solidMat(k) : o.own ? mat(k).clone() : mat(k)) : k);
        m.castShadow = o.cast !== false; m.receiveShadow = true;
        parent.add(m); out.push(m);
      }
      sets.clear(); planes.clear();
      return out;
    }
    return { box, cbox, prop, build };
  }
  // many small still pieces of one group and one material become one mesh (a heap of shards was 26 draws, twice over with
  // its shadow). Only for pieces nothing moves or hides on its own.
  function fuse(group, cast = true) {
    const by = new Map(), out = [];
    for (const k of [...group.children]) { if (!k.isMesh || k.isInstancedMesh || k.isSkinnedMesh || k.children.length || !k.geometry.index || Array.isArray(k.material)) continue; if (!by.has(k.material)) by.set(k.material, []); by.get(k.material).push(k); }
    for (const [m, list] of by) {
      if (list.length < 2) continue;
      const pos = [], nrm = [], uv = [], idx = [], v = new THREE.Vector3(), N = new THREE.Matrix3();
      for (const k of list) {
        k.updateMatrix(); N.getNormalMatrix(k.matrix); const a = k.geometry.attributes, b = pos.length / 3;
        for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(k.matrix); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(N).normalize(); nrm.push(v.x, v.y, v.z); uv.push(a.uv.getX(i), a.uv.getY(i)); }
        for (const i of k.geometry.index.array) idx.push(b + i);
        group.remove(k); k.geometry.dispose();
      }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      const k = new THREE.Mesh(g, m); k.castShadow = cast; k.receiveShadow = list[0].receiveShadow; group.add(k); out.push(k);
    }
    return out;
  }

  // ---------------------------------------------------------------- height grid (shared by everyone who walks)
  // top[i] is the standing height of the cell. SOLID marks trunks, posts and walls nobody can stand on.
  const SOLID = 99;
  // Two grids are filled by the same calls: the 0.5 m one that villagers plan their paths on, and .fine, 1/8 m cells,
  // that Mary and loose things touch. A shape fills every cell it reaches into, so on 0.5 m cells a wall or a fence was
  // up to half a metre fatter than it looks: an invisible barrier beside it, and thin air to stand on
  // (Bobby's reports, 2026-12-19 and 20).
  function Grid(x0, z0, w, d, cell = 0.5) {
    const g = GridLayer(x0, z0, w, d, cell), f = GridLayer(x0, z0, w, d, 0.125), both = (k) => (...a) => { g[k](...a); f[k](...a); };
    return { ...g, rect: both("rect"), solid: both("solid"), ramp: both("ramp"), circle: both("circle"), fine: f };
  }
  const gridFor = (e) => { const g = maps[e.map].grid; return e.kind === "player" ? g.fine : g; };
  function GridLayer(x0, z0, w, d, cell) {
    const W = Math.ceil(w / cell), D = Math.ceil(d / cell);
    const top = new Float32Array(W * D), nav = { ver: 0, open: new Map() };          // nav: what the path planner has worked out about this grid (navOpenH), dropped when a cell changes
    const tag = new Uint8Array(W * D);          // 1 water, 2 indoor floor ...
    const idx = (x, z) => { const i = Math.floor((x - x0) / cell), j = Math.floor((z - z0) / cell); return i < 0 || j < 0 || i >= W || j >= D ? -1 : j * W + i; };
    function rect(ax, az, bx, bz, h, t) {
      nav.ver++;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - x0) / cell + 1e-6)), i1 = Math.min(W - 1, Math.ceil((Math.max(ax, bx) - x0) / cell - 1e-6) - 1);
      const j0 = Math.max(0, Math.floor((Math.min(az, bz) - z0) / cell + 1e-6)), j1 = Math.min(D - 1, Math.ceil((Math.max(az, bz) - z0) / cell - 1e-6) - 1);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const k = j * W + i;
        top[k] = typeof h === "function" ? h(x0 + (i + 0.5) * cell, z0 + (j + 0.5) * cell, top[k]) : h;
        if (t != null) tag[k] = t;
      }
    }
    const solid = (ax, az, bx, bz) => rect(ax, az, bx, bz, SOLID);
    // a ramp (stairs) rising from h0 to h1 along "x" or "z"
    // Cells store a stepped height, but at() reads the exact slope on ramp cells, so feet glide up stairs
    const ramps = [];
    function rampH(r, x, z) { return r.axis === "x" ? lerp(r.h0, r.h1, clamp((x - r.ax) / (r.bx - r.ax), 0, 1)) : lerp(r.h0, r.h1, clamp((z - r.az) / (r.bz - r.az), 0, 1)); }
    function ramp(ax, az, bx, bz, h0, h1, axis) {
      const r = { ax, az, bx, bz, h0, h1, axis, x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) }; ramps.push(r);
      rect(ax, az, bx, bz, (x, z) => rampH(r, x, z), 3);
    }
    function circle(cx, cz, r, h) { rect(cx - r, cz - r, cx + r, cz + r, (x, z, old) => (Math.hypot(x - cx, z - cz) <= r ? h : old)); }
    const at = (x, z) => {
      const k = idx(x, z); if (k < 0) return SOLID;
      if (tag[k] === 3) for (const r of ramps) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) { const v = rampH(r, x, z); if (Math.abs(v - top[k]) < 0.6) return v; }
      return top[k];
    };
    const tagAt = (x, z) => { const k = idx(x, z); return k < 0 ? 0 : tag[k]; };
    const OFF = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
    function maxAt(x, z, r) { let m = -1e9; for (let i = 0; i < 9; i++) { const o = OFF[i], v = at(x + o[0] * r, z + o[1] * r); if (v > m) m = v; } return m; }
    return { rect, solid, ramp, circle, at, tagAt, maxAt, x0, z0, w, d, cell, W, D, top, nav };
  }

  // ---------------------------------------------------------------- UI (built once)
  let ui = null;
  function buildUI() {
    if (ui) return ui;
    const st = document.createElement("style");
    st.textContent = `
#village-screen{background:#06050a;overflow:hidden}
#village-screen canvas.vg-gl{background:#000;position:absolute;inset:0;width:100%;height:100%;display:block}
#village-screen canvas.vg-gl.painted{filter:saturate(1.22) contrast(1.03) brightness(1.03)}
.vg-tilt{position:absolute;left:0;right:0;pointer-events:none;-webkit-backdrop-filter:blur(1.8px);backdrop-filter:blur(1.8px)}
.vg-tilt.t{top:0;height:24%;-webkit-mask-image:linear-gradient(#000,transparent);mask-image:linear-gradient(#000,transparent)}
.vg-tilt.b{bottom:0;height:18%;-webkit-mask-image:linear-gradient(transparent,#000);mask-image:linear-gradient(transparent,#000)}
.vg-vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 50%,transparent 55%,rgba(30,16,8,.38) 100%)}
.vg-vig.in{background:radial-gradient(ellipse at 50% 55%,transparent 38%,rgba(4,3,8,.82) 92%)}
.vg-fade{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .45s ease}
.vg-fade.on{opacity:1}
.vg-area{position:absolute;left:184px;top:18px;pointer-events:none;color:#fff8e6;font:700 26px/1.1 Cinzel,serif;letter-spacing:1px;
  text-shadow:0 2px 0 rgba(60,30,10,.7),0 0 18px rgba(0,0,0,.45);opacity:0;transition:opacity .6s}
#village-screen:has(.vg-fps:not([hidden])) .vg-area{top:46px}.vg-area.show{opacity:1}.vg-area small{display:block;font:700 13px Nunito,sans-serif;letter-spacing:2px;text-transform:uppercase;color:#f3dca8;margin-top:3px}
.vg-goal{position:absolute;left:28px;bottom:20px;pointer-events:none;color:#fff3d6;font:700 15px Nunito,sans-serif;text-shadow:0 1px 3px #000,0 0 10px rgba(0,0,0,.6);max-width:480px}
.vg-goal::before{content:"◆ ";color:#f0c75e}
.vg-mini{position:absolute;left:16px;top:14px;width:150px;height:110px;pointer-events:none;filter:drop-shadow(0 3px 6px rgba(0,0,0,.45));transition:opacity .25s}
.vg-mini[hidden]{display:none}
#village-screen:has(.vg-narr:not([hidden])) .vg-mini,#village-screen:has(.vg-map:not([hidden])) .vg-mini,#village-screen:has(.vg-end:not([hidden])) .vg-mini{opacity:0}
.vg-count{position:absolute;right:24px;top:20px;display:flex;gap:16px;pointer-events:none;font:700 17px Nunito,sans-serif;color:#fff3d6;text-shadow:0 1px 3px #000}
.vg-count span{display:flex;align-items:center;gap:6px}.vg-count i{font-style:normal;color:#f0c75e;font-size:19px}
.vg-count span.bump{animation:vgbump .5s}@keyframes vgbump{40%{transform:scale(1.35)}}
.vg-prompt{position:absolute;transform:translate(-50%,-100%);pointer-events:none;display:flex;align-items:center;gap:6px;padding:3px 10px 3px 3px;border-radius:15px;
  background:rgba(24,18,22,.72);color:#fff3d6;font:700 13px Nunito,sans-serif;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.35);animation:vgpin .18s ease-out}
@keyframes vgpin{from{opacity:0;transform:translate(-50%,-80%) scale(.9)}}
.vg-prompt b{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#4a4650,#1c1a20 70%);box-shadow:inset 0 -1px 0 rgba(255,255,255,.12),0 1px 2px rgba(0,0,0,.5);color:#fff;font:900 12px Nunito,sans-serif}
.vg-prompt b[data-k=A]{color:#6fd36a}.vg-prompt b[data-k=B]{color:#ff6a5e}.vg-prompt b[data-k=X]{color:#5aa8ff}.vg-prompt b[data-k=Y]{color:#ffd24a}
body[data-dev=kbd] .vg-prompt b{width:auto;min-width:22px;padding:0 5px;border-radius:5px;background:#f3e6c8;color:#2a2018;box-shadow:0 2px 0 #9a8a6a}
body[data-dev=ps] .vg-prompt b[data-k="□"]{color:#e88ad8}body[data-dev=ps] .vg-prompt b[data-k="✕"]{color:#8ab4f8}body[data-dev=ps] .vg-prompt b[data-k="○"]{color:#ff6a6a}
.vg-prompt[hidden],.vg-bubble[hidden],.vg-narr[hidden],.vg-note[hidden],.vg-end[hidden],.vg-map[hidden],.vg-jar[hidden],.vg-pause[hidden],.vg-confirm[hidden],.vg-chooser[hidden]{display:none}
.vg-bubble{position:absolute;transform:translate(-50%,-100%);max-width:380px;min-width:150px;padding:9px 14px 10px;border-radius:16px;background:#fbf4e4;color:#2a2018;
  font:600 15.5px/1.35 Nunito,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35);pointer-events:none;box-sizing:border-box;max-width:min(380px,92%);overflow-wrap:break-word}
.vg-bubble::after{content:"";position:absolute;left:calc(50% + var(--tail, 0px));bottom:-9px;margin-left:-9px;border:9px solid transparent;border-bottom:0;border-top-color:#fbf4e4}
.vg-bubble .n{display:flex;justify-content:space-between;gap:10px;font:800 12px Nunito,sans-serif;letter-spacing:.5px;color:#9a5a2a;text-transform:uppercase;margin-bottom:2px}
.vg-bubble .n em{font-style:normal;color:#5a6a9a;text-transform:none}
.vg-bubble.scripture{background:#fff8e2;border:2px solid #e8c060}.vg-bubble.small{min-width:0;padding:5px 10px;font-size:13px}
.vg-bubble .more{position:absolute;right:10px;bottom:4px;font-size:10px;color:#b07a3a;animation:vgBob .8s infinite alternate}
@keyframes vgBob{from{transform:translateY(0)}to{transform:translateY(3px)}}
.vg-narr{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);width:600px;max-width:calc(100% - 300px);box-sizing:border-box;padding:12px 20px 14px;border-radius:16px;background:#fff8e2;
  border:2px solid #e8c060;color:#2a2018;font:600 16.5px/1.42 Nunito,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35);overflow-wrap:break-word}
.vg-narr .r{font:800 12px Nunito,sans-serif;color:#9a5a2a;letter-spacing:.5px;text-transform:uppercase;margin-bottom:3px;display:flex;justify-content:space-between;gap:10px}
.vg-narr .r em{font:800 12px Nunito,sans-serif;color:#5a6a9a;font-style:normal;text-transform:none}
.vg-narr .more{position:absolute;right:12px;bottom:5px;font-size:10px;color:#b07a3a;animation:vgBob .8s infinite alternate}
#village-screen:has(#vg-bubble:not([hidden])) :is(.vh-btn,.vh-drawer,.vh-now,.vg-count,.vg-area,.vg-toast,.vg-flash),#village-screen:has(.vg-narr:not([hidden])) :is(.vh-btn,.vh-drawer,.vh-now,.vg-count,.vg-area,.vg-toast,.vg-flash){opacity:0!important;pointer-events:none;transition:opacity .2s}
#village-screen:has(.vg-hour) .vg-flash{opacity:0}
.vg-hour{position:absolute;left:50%;top:22px;transform:translateX(-50%);z-index:40;pointer-events:none;text-align:center;font-family:Nunito,system-ui,sans-serif;opacity:0}
.vg-hour .hb{position:relative;display:inline-block;padding:7px 34px 8px;color:#fff8e6;background:linear-gradient(#7a5232,#5a3a22);border-radius:6px;box-shadow:0 3px 0 #3e2614,0 8px 18px rgba(40,20,5,.35)}
.vg-hour .hb::before,.vg-hour .hb::after{content:"";position:absolute;top:6px;bottom:-6px;width:20px;background:#4a2e1a;z-index:-1}
.vg-hour .hb::before{left:-12px;clip-path:polygon(0 0,100% 0,100% 100%,0 100%,40% 50%)}
.vg-hour .hb::after{right:-12px;clip-path:polygon(0 0,100% 0,60% 50%,100% 100%,0 100%)}
.vg-hour .hk{font-weight:800;font-size:10.5px;letter-spacing:1.4px;text-transform:uppercase;color:#f3d79a;line-height:1.1}
.vg-hour .ht{font-family:"Cinzel",Georgia,serif;font-weight:700;font-size:21px;line-height:1.15;letter-spacing:.5px}
.vg-hour{pointer-events:auto;cursor:pointer}.vg-hour .hn{display:inline-block;margin-top:6px;padding:2px 10px;border-radius:10px;background:rgba(24,18,22,.85);font-weight:800;font-size:12px;color:#f3d79a;animation:vgBob .8s infinite alternate}
.vg-hour .hs{margin-top:5px;font-weight:800;font-size:12.5px;color:#fff3d6;text-shadow:0 1px 2px rgba(0,0,0,.75),0 0 8px rgba(0,0,0,.35)}
.vg-note{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:520px;padding:22px 28px;border-radius:12px;background:#f4e8cc;color:#3a2a1a;
  box-shadow:0 10px 40px rgba(0,0,0,.6);font:600 16px/1.5 Nunito,sans-serif;border:3px solid #8a6a3a}
.vg-note h3{margin:0 0 8px;font:700 22px Cinzel,serif;color:#7a4a1a}.vg-note .k{font:800 12px Nunito,sans-serif;letter-spacing:2px;color:#a07a4a;text-transform:uppercase}
.vg-note .tag{margin-top:10px;font-size:13px;color:#8a6a4a}.vg-note .cl{margin-top:12px;text-align:right;font:800 13px Nunito,sans-serif;color:#7a5a3a}
.vg-flash{position:absolute;left:50%;top:84px;width:max-content;max-width:min(470px,84%);box-sizing:border-box;text-align:center;transform:translateX(-50%);padding:8px 18px;border-radius:20px;background:rgba(24,18,22,.92);color:#fff3d6;
  font:700 15px/1.35 Nunito,sans-serif;pointer-events:none;opacity:0;transition:opacity .3s;white-space:normal;overflow-wrap:break-word;z-index:14}
.vg-flash.low{top:auto;bottom:22px;max-width:min(520px,70%);display:flex;align-items:center;gap:14px;text-align:left;padding:10px 18px;border-radius:16px}.vg-flash.low .fk{display:inline-block;margin:0;flex:none}
.vg-mglow{position:absolute;width:300px;height:300px;margin:-150px 0 0 -150px;border-radius:50%;pointer-events:none;z-index:5;opacity:0;transition:opacity .25s;background:radial-gradient(circle,rgba(255,236,170,.7) 0%,rgba(255,220,130,.32) 35%,rgba(255,210,120,0) 70%);mix-blend-mode:screen}
.vg-micon{position:absolute;transform:translate(-50%,-100%);pointer-events:none;z-index:6;opacity:0;transition:opacity .25s;font-size:52px;line-height:1;filter:drop-shadow(0 3px 6px rgba(0,0,0,.35))}
.vg-mplate{position:absolute;transform:translateX(-50%);pointer-events:none;z-index:6;opacity:0;transition:opacity .25s;padding:4px 16px;border-radius:14px;white-space:nowrap;background:linear-gradient(#f7ecd4,#e9d6ae);border:2px solid #b0814e;box-shadow:0 3px 0 #8a5e36,0 6px 14px rgba(0,0,0,.35);color:#4a2e1a;font:900 18px Nunito,sans-serif}
body.vg-moment #village-screen :is(.vh,.vh-btn,.vh-drawer,.vh-now,.vh-pop,.vg-count,.vg-area,.vg-toast,.vg-fps),body.vg-moment #jr-saved{opacity:0!important;pointer-events:none;transition:opacity .25s}
body.vg-moment #tc :is(.tc-btn,.tc-sm){opacity:.3;transition:opacity .25s}
.vg-flash.on{pointer-events:auto;cursor:pointer}.vg-flash .fk{display:block;margin-top:5px;font:800 12px Nunito,sans-serif;color:#f3d79a;text-align:right;animation:vgBob .8s infinite alternate}
#village-screen:has(.vg-flash.on) .vg-cave-voice{opacity:0!important}
.vg-flash.on{opacity:1}
.vg-jar{position:absolute;transform:translate(-50%,-100%);pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:1px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}
.vg-jar canvas{width:58px;height:70px}.vg-jar b{font:700 11px system-ui,sans-serif;color:#f6ecd4;background:rgba(24,16,14,.72);padding:2px 6px;border-radius:8px}
.vg-jar.low b{color:#ffb08a}
.vg-end{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:600px;max-height:470px;padding:20px 26px;border-radius:14px;background:rgba(24,18,22,.96);
  border:1px solid rgba(240,199,94,.5);color:#fbf1dc;display:flex;flex-direction:column;gap:8px}
.vg-end h2{margin:0;font:700 28px Cinzel,serif;color:#f0c75e;text-align:center}.vg-end .sub{text-align:center;color:#d8c8a8;margin:0}
.vg-end .pages{overflow:auto;max-height:230px;padding-right:6px;font:600 15px/1.45 Nunito,sans-serif}
.vg-end .pages p{margin:0 0 8px}.vg-end .pages b{color:#f0c75e;font:700 13px Cinzel,serif}.vg-end .pages .miss{color:#8a7a6a;font-style:italic}
.vg-end .row-btns{display:flex;gap:10px;justify-content:center;margin-top:6px;flex-wrap:wrap}
.vg-toast{position:absolute;left:50%;top:124px;transform:translate(-50%,-12px);display:flex;align-items:center;gap:12px;padding:9px 18px 9px 12px;border-radius:14px;background:linear-gradient(#5a3820,#3e2614);border:2px solid #f0c75e;color:#fff3d6;font:700 15px Nunito,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.45);opacity:0;transition:opacity .3s,transform .3s;pointer-events:none;max-width:430px}
.vg-toast.on{opacity:1;transform:translate(-50%,0)}.vg-toast .ic{font-size:28px;line-height:1}.vg-toast small{display:block;font:600 12px Nunito,sans-serif;color:#f0c75e;text-transform:uppercase;letter-spacing:1px}
/* Hints over Mary's head (Bobby's pick, idea 2, 2026-12-19): the coin-card look, a thought trail down to her, she keeps walking */
.vg-think{position:absolute;transform:translate(-50%,-100%);display:flex;align-items:center;gap:9px;width:max-content;max-width:min(340px,80%);padding:7px 14px 8px 9px;border-radius:14px;background:linear-gradient(#5a3820,#3e2614);border:2px solid #f0c75e;color:#fff3d6;font:700 15px/1.3 Nunito,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.45);pointer-events:none;opacity:0;transition:opacity .35s ease;box-sizing:border-box;overflow-wrap:break-word}
.vg-think.on{opacity:1}.vg-think .ic{font-size:20px;line-height:1;flex:none}
.vg-think i{position:absolute;border-radius:50%;background:#4a2e19;border:2px solid #f0c75e;box-sizing:border-box}
.vg-think i.d1{width:12px;height:12px;bottom:-17px;left:calc(50% + var(--tail, 0px) - 8px)}.vg-think i.d2{width:8px;height:8px;bottom:-28px;left:calc(50% + var(--tail, 0px) - 3px)}
.vg-glint{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:radial-gradient(circle,#fff6c8 0%,#f0c75e 42%,rgba(240,199,94,0) 72%);pointer-events:none;opacity:0;transition:opacity .4s}
.vg-glint.on{opacity:1;animation:vgGlint 1.6s ease-in-out infinite alternate}.vg-glint::after{content:"!";position:absolute;inset:0;display:grid;place-items:center;font:900 14px Nunito,sans-serif;color:#5a3820}
@keyframes vgGlint{from{filter:brightness(.9)}to{filter:brightness(1.15)}}
#village-screen:has(#vg-pause:not([hidden])) :is(.vg-think,.vg-glint),#village-screen:has(.vg-map:not([hidden])) :is(.vg-think,.vg-glint),body.vg-moment #village-screen :is(.vg-think,.vg-glint),#village-screen.vg-cine :is(.vg-think,.vg-glint){opacity:0!important}
/* everyday talk in the same brown and gold card; Scripture keeps its cream page */
.vg-bubble.coin{background:linear-gradient(#5a3820,#3e2614);border:2px solid #f0c75e;color:#fff3d6}
.vg-bubble.coin::after{bottom:-11px;border-width:10px 9px 0;border-top-color:#f0c75e}
.vg-bubble.coin::before{content:"";position:absolute;left:calc(50% + var(--tail, 0px));bottom:-7px;margin-left:-7px;border:8px solid transparent;border-width:8px 7px 0;border-top-color:#3e2614;z-index:1}
.vg-bubble.vg-ask{pointer-events:auto;min-width:260px}.vg-ask .q{margin-bottom:6px}
.vg-ask .who{font:800 11px Nunito,sans-serif;letter-spacing:.8px;text-transform:uppercase;color:#f0c75e;opacity:.85;margin:2px 0 3px;border-top:1px dashed rgba(240,199,94,.45);padding-top:6px}
.vg-ask .op{display:flex;align-items:center;gap:8px;width:100%;margin:3px 0 0;padding:5px 8px;border:1.5px solid rgba(240,199,94,.45);border-radius:10px;background:rgba(255,243,214,.06);color:#fff3d6;font:700 14.5px/1.25 Nunito,sans-serif;text-align:left;cursor:pointer}
.vg-ask .op:hover{background:rgba(240,199,94,.18)}.vg-ask .op b{flex:none;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:10px;background:#f0c75e;color:#3e2614;display:inline-grid;place-items:center;font:900 11px Nunito,sans-serif}
.vg-ask .op em{margin-left:auto;font:700 11px Nunito,sans-serif;font-style:normal;color:#f0c75e;opacity:.8;white-space:nowrap}
body.vg-asking #tc .tc-right{display:none}
.vg-bubble.coin .n{color:#f0c75e}.vg-bubble.coin .more{position:static;display:block;margin-top:3px;text-align:right;font:800 12px Nunito,sans-serif;color:#f0c75e;animation:none}
.vg-meter{position:absolute;left:50%;bottom:118px;transform:translateX(-50%);width:340px;padding:10px 16px 12px;border-radius:14px;background:rgba(22,16,20,.9);border:2px solid rgba(240,199,94,.6);color:#fff3d6;text-align:center;font:700 15px Nunito,sans-serif;pointer-events:none}
.vg-meter[hidden],.vg-qlog[hidden]{display:none}.vg-meter .bar{margin-top:7px;height:14px;border-radius:7px;background:#2a1e18;border:2px solid #8d7a52;overflow:hidden}.vg-meter .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#d8b060,#f6e0a0)}
.vg-qlog{position:absolute;left:calc(100% + 14px);top:50%;transform:translateY(-50%);width:360px;max-height:510px;overflow:hidden;padding:10px 14px;font:600 12.5px/1.3 Nunito,sans-serif;color:#fff3d6;text-align:left}
.vg-qlog h3{margin:0 0 2px;font:700 18px Cinzel,serif;color:#f0c75e;text-align:left}.vg-qlog h4{margin:7px 0 3px;font:700 11.5px Nunito,sans-serif;letter-spacing:1px;text-transform:uppercase;color:#f0c75e}
.vg-qlog .q{padding:2px 0 3px;border-bottom:1px solid rgba(240,199,94,.16)}.vg-qlog .q b{display:block;color:#fff8e6}.vg-qlog .q span{color:#e8d8b8}.vg-qlog .q.done{opacity:.55}.vg-qlog .q.done b::after{content:"  ✓";color:#7ad07a}
.vg-qlog .q.main b::before{content:"★ ";color:#f0c75e}
.vg-qlog .col{display:grid;grid-template-columns:1fr 46px 90px;gap:4px 8px;align-items:center;font:700 12px Nunito,sans-serif}.vg-qlog .col i{display:block;height:7px;border-radius:4px;background:#2a1e18;overflow:hidden}.vg-qlog .col i em{display:block;height:100%;background:linear-gradient(90deg,#c8a050,#f6e0a0)}
.vg-qlog .col .n{text-align:right;color:#f0c75e}
.vg-qlog .bd{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}
.vg-qlog .bd button{all:unset;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:2px;padding:5px 0;border-radius:8px;background:rgba(0,0,0,.25);font:700 10px/1.15 Nunito,sans-serif;text-align:center;cursor:default;border:2px solid transparent}
.vg-qlog .bd button i{font-style:normal;font-size:20px}.vg-qlog .bd button em{display:none}.vg-qlog .bd button.no{opacity:.5}.vg-qlog .bd button.no i{filter:grayscale(1)}
.vg-qlog .bd button:focus,.vg-qlog .bd button:hover{border-color:#f0c75e;opacity:1;outline:none}
.vg-qlog .it{display:grid;grid-template-columns:repeat(6,1fr);gap:5px}.vg-qlog .it button{all:unset;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;height:46px;border-radius:9px;background:rgba(0,0,0,.25);border:2px solid transparent;font-size:22px;cursor:default}
.vg-qlog .it button.no{opacity:.35;filter:grayscale(1)}.vg-qlog .it button:focus,.vg-qlog .it button:hover{border-color:#f0c75e;opacity:1;outline:none}.vg-qlog .it button small{font:800 10px Nunito,sans-serif;color:#f0c75e}
.vg-qlog .idesc{margin-top:8px;min-height:200px;font:600 12.5px/1.4 Nunito,sans-serif;color:#fff3d6}.vg-qlog .idesc h5{margin:0 0 4px;font:700 15px Cinzel,serif;color:#f0c75e}.vg-qlog .idesc p{margin:0 0 6px}.vg-qlog .idesc .era{color:#e8d8b8}
.vg-qlog .idesc blockquote{margin:6px 0 0;padding:6px 9px;border-left:3px solid #f0c75e;background:rgba(0,0,0,.22);border-radius:0 8px 8px 0;font:italic 600 12.5px/1.4 Georgia,serif;color:#fbf1dc}.vg-qlog .idesc blockquote cite{display:block;margin-top:3px;font:700 11px Nunito,sans-serif;font-style:normal;color:#f0c75e}
.vg-qlog .sel{margin-top:6px;min-height:34px;font:600 12.5px/1.35 Nunito,sans-serif;color:#fff3d6;background:rgba(0,0,0,.22);border-radius:8px;padding:6px 8px}.vg-qlog .sel b{color:#f0c75e}
.vg-shop{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:440px;padding:16px 18px;color:#fff3d6;font:600 14px Nunito,sans-serif}.vg-shop[hidden]{display:none}
.vg-shop h2{margin:0;font:700 24px Cinzel,serif;color:#f0c75e;text-align:center}.vg-shop .sub{margin:2px 0 10px;text-align:center;color:#e8d8b8}
.vg-shop #vg-shop-list{display:flex;flex-direction:column;gap:5px}.vg-shop #vg-shop-list button{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:10px;background:rgba(0,0,0,.25);border:2px solid transparent;cursor:pointer}
.vg-shop #vg-shop-list button:focus,.vg-shop #vg-shop-list button:hover{border-color:#f0c75e}.vg-shop #vg-shop-list button i{font-style:normal;font-size:22px;width:28px;text-align:center}.vg-shop #vg-shop-list button b{flex:1}.vg-shop #vg-shop-list button em{font-style:normal;color:#f0c75e}
.vg-shop #vg-shop-list button.own{opacity:.55}.vg-shop #vg-shop-list button.own em{color:#7ad07a}.vg-shop .info{min-height:38px;margin:9px 0 6px;font:600 12.5px/1.35 Nunito,sans-serif;color:#e8d8b8}.vg-shop .row-btns{display:flex;justify-content:center}
.vg-pause{position:absolute;inset:0;z-index:20;display:flex;gap:26px;padding:22px max(32px,calc(var(--sr) + 14px)) 26px max(32px,calc(var(--sl) + 14px));color:#3b2a1c;font-family:Nunito,sans-serif;line-height:1.15}
.vp-dim{position:absolute;inset:0;background:rgba(30,18,8,.34);-webkit-backdrop-filter:blur(4px) brightness(.8);backdrop-filter:blur(4px) brightness(.8)}
.vp-rail,.vp-main{position:relative}.vp-main[hidden]{display:none!important}
.vp-clay{position:relative;border:0;cursor:pointer;color:#3b2a1c;font:900 20px/1 Nunito,sans-serif;border-radius:12px;background:linear-gradient(180deg,#fbf2de,#ead6b0);box-shadow:inset 0 -6px 0 rgba(120,80,40,.3),inset 0 3px 0 rgba(255,255,255,.85),0 5px 11px rgba(40,20,5,.4);transition:transform .08s;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.vp-clay:active{transform:translateY(3px) scale(.97)}
.vp-clay.vp-gold,.vp-clay.on,.vp-tab[aria-selected=true]{background:linear-gradient(180deg,#ffdd7a,#f0a828)}
.vp-clay:not(.on):not(.vp-gold):not([aria-selected=true]):hover{background:linear-gradient(180deg,#fff6e4,#f0dcb6)}
.vp-clay:focus{outline:none}body.nav-pad .vp-clay:focus,.vp-clay:focus-visible{outline:4px solid #fff3cc;outline-offset:3px}
.vp-rail{width:232px;flex:none;display:flex;flex-direction:column;gap:9px;min-height:0;max-height:100%}
.vp-sign{height:61px;flex:none;margin:0;border-radius:11px;display:flex;align-items:center;justify-content:center;font:400 32px/1 "Lilita One",Nunito,sans-serif;color:#fff2d0;letter-spacing:.5px;text-shadow:0 3px 0 #5a3418;background:repeating-linear-gradient(90deg,transparent 0 16%,rgba(0,0,0,.07) 16% 16.5%),linear-gradient(180deg,#b77a45,#8d5730);box-shadow:inset 0 3px 0 rgba(255,220,170,.35),inset 0 -5px 0 rgba(0,0,0,.3),0 4px 9px rgba(0,0,0,.35);border:4px solid #7b7166}
.vp-rail .vp-clay{height:auto;flex:1 1 0;min-height:36px;max-height:61px;text-align:left;padding:0 10px 3px 50px;font-size:19px;white-space:nowrap}
.vp-ico{position:absolute;left:14px;top:50%;width:22px;height:22px;margin-top:-13px}.vp-ico svg{display:block;width:100%;height:100%}
.vp-quit{color:#8a3a22!important}
.vg-pause .vg-build{margin-top:auto;font:700 11px Nunito,sans-serif;color:rgba(255,247,228,.7);text-shadow:0 1px 2px rgba(0,0,0,.6)}
.vp-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:16px}
.vp-tabs{display:flex;gap:9px;flex:none}.vp-tab{flex:1;height:61px;padding:0 6px 3px;font-size:18px;white-space:nowrap}.vp-tab#vg-p-lost{flex:1.5}
.vp-lf{display:flex;flex-direction:column;gap:2px;min-width:0}.vp-lf h4{margin:4px 4px 2px;font:900 14px Nunito,sans-serif;color:#7a5530;letter-spacing:.3px}.vp-lf .vp-grid{grid-template-columns:repeat(6,52px);grid-auto-rows:52px;gap:8px;padding:2px 4px 6px}.vp-lf .vp-grid .vp-clay{font-size:24px;border-radius:12px}
.vp-grid .vp-clay.half{filter:none;opacity:1;box-shadow:inset 0 -6px 0 rgba(120,80,40,.3),inset 0 3px 0 rgba(255,255,255,.85),0 0 0 3px #6ab04a}.vp-info .need{font-weight:800;color:#5b3a1c}
.vp-card{flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;border-radius:15px;padding:18px 22px;background:linear-gradient(180deg,rgba(251,242,222,.97),rgba(236,220,188,.97));box-shadow:inset 0 -6px 0 rgba(120,80,40,.22),0 6px 13px rgba(0,0,0,.4)}
.vp-pane{display:none}.vp-pane.on{display:block}
.vp-card h4{margin:0 0 9px;font:900 15px/1 Nunito,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#b0701c}
.vp-jr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:22px}
.vp-jr .q{display:flex;gap:11px;align-items:flex-start;padding:11px 12px;margin-bottom:9px;border-radius:11px;background:rgba(255,255,255,.45);box-shadow:inset 0 -3px 0 rgba(120,80,40,.12)}
.vp-jr .q::before{content:"";flex:none;width:12px;height:12px;margin-top:4px;border-radius:50%;background:#d8c4a0}
.vp-jr .q.main::before{content:"★";width:30px;height:30px;margin-top:0;display:grid;place-items:center;background:linear-gradient(180deg,#ffdd7a,#f0a828);color:#6a3a08;font-size:17px}
.vp-jr .q b{display:block;font:900 19px/1.15 Nunito,sans-serif}.vp-jr .q span{display:block;margin-top:3px;font:700 16px/1.25 Nunito,sans-serif;color:#5a4028}.vp-jr .q span:empty{display:none}
.vp-jr .q.done{opacity:.6}.vp-jr .q.done b::after{content:"  ✓";color:#4a8a2a}
.vp-jr .q.empty{background:none;box-shadow:none;padding:2px 0}.vp-jr .q.empty::before{display:none}.vp-jr .q.empty span{margin:0}
.vp-jr #vg-q-list h4:not(:first-child){margin-top:18px}
.vp-jr .col{display:grid;grid-template-columns:minmax(0,1fr) 50px 48px;align-items:center;column-gap:11px}
.vp-jr .col>*{height:45px;display:flex;align-items:center;border-top:2px solid rgba(120,80,40,.12)}.vp-jr .col>:nth-child(-n+3){border-top:0}
.vp-jr .col .lb{font:800 16px Nunito,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;line-height:45px}
.vp-jr .col .n{justify-content:flex-end;font:900 16px Nunito,sans-serif;color:#8a5a18}
.vp-jr .col i{display:block;height:12px;border-radius:12px;background:#d8c4a0;box-shadow:inset 0 2px 3px rgba(80,50,20,.3);overflow:hidden;margin:auto 0;width:100%;align-self:center;border-top:0}
.vp-jr .col i em{display:block;height:100%;border-radius:12px;background:linear-gradient(180deg,#ffd770,#e8981e)}
.vp-gw{display:grid;grid-template-columns:auto minmax(0,1fr);gap:22px}
.vp-grid{display:grid;grid-template-columns:repeat(4,66px);grid-auto-rows:66px;gap:13px;align-content:start;padding:4px}
.vp-grid .vp-clay{padding:0;font-size:30px;display:grid;place-items:center;border-radius:14px}
.vp-grid .vp-clay.no{filter:grayscale(1);opacity:.5}.vp-grid .vp-clay.got::after{content:"✓";position:absolute;left:4px;top:4px;width:18px;height:18px;border-radius:50%;background:#3f8a3a;color:#fff;font:900 12px/18px Nunito,sans-serif;text-align:center;box-shadow:0 1px 0 rgba(0,0,0,.3)}.vp-grid .vp-clay.sel{box-shadow:inset 0 -6px 0 rgba(120,80,40,.3),inset 0 3px 0 rgba(255,255,255,.85),0 0 0 4px #f0a828,0 5px 11px rgba(40,20,5,.4)}
.vp-grid .vp-clay small{position:absolute;right:5px;bottom:6px;font:900 12px Nunito,sans-serif;background:#3b2a1c;color:#ffe2a0;border-radius:7px;padding:1px 5px}
.vp-info{padding:15px;border-radius:12px;background:rgba(255,255,255,.45);box-shadow:inset 0 -3px 0 rgba(120,80,40,.12);align-self:start;font:700 15px/1.35 Nunito,sans-serif;color:#5a4028}
.vp-info .big{font-size:36px;line-height:1}.vp-info h5{margin:8px 0 0;font:900 20px/1.15 Nunito,sans-serif;color:#3b2a1c}.vp-info p{margin:6px 0 0}
.vp-info .tag{display:inline-block;margin-top:9px;font:900 12px Nunito,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#fff;background:#8a6a48;border-radius:6px;padding:3px 8px}.vp-info .tag.got{background:#5a9a3a}
.vp-info .count{margin-top:10px;font:800 14px Nunito,sans-serif;color:#8a6a48}.vp-info .era{color:#8a6a48;font-size:13.5px}
.vp-info blockquote{margin:9px 0 0;padding:8px 11px;border-left:4px solid #f0a828;background:rgba(255,255,255,.5);border-radius:0 9px 9px 0;font:italic 600 14px/1.4 Georgia,serif;color:#3b2a1c}.vp-info blockquote cite{display:block;margin-top:4px;font:800 12px Nunito,sans-serif;font-style:normal;color:#9a5a18}
.vp-row{display:flex;align-items:center;justify-content:space-between;gap:22px;height:86px}.vp-row+.vp-row{border-top:2px solid rgba(120,80,40,.14)}
.vp-row b{font:900 21px Nunito,sans-serif}.vp-row i{display:block;margin-top:4px;font:700 15px Nunito,sans-serif;font-style:normal;color:#8a6a48}
.vp-seg{display:flex;gap:11px}.vp-seg .vp-clay{height:56px;padding:0 15px 3px;font-size:19px}.vp-seg .vp-clay::after{content:"";position:absolute;inset:-3px -2px}
/* calm pause, layout A (2026-12-13): Your Nazareth home, 4-button rail, Settings page */
#vg-pause .vp-rail{gap:16px}#vg-pause .vp-rail .vp-clay{flex:none;height:61px;max-height:none}
#vg-qlog.vp-top .vp-tabs{display:none}
#vg-qlog .vp-home{flex:.7;font-size:22px}#vg-qlog .vp-home span{font-size:26px;margin-right:2px}
.vp-nz{display:grid;grid-template-columns:176px minmax(0,1fr);grid-template-rows:1fr auto;column-gap:24px;row-gap:18px;min-height:448px}
.vp-nzl{display:flex;flex-direction:column;align-items:center;gap:12px}
.vp-ring{width:162px;height:162px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#f0a828 calc(var(--p)*1%),#dcc8a2 0);box-shadow:inset 0 -6px 0 rgba(120,80,40,.25),0 5px 11px rgba(40,20,5,.3)}
.vp-ring>div{width:118px;height:118px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(180deg,#fdf6e6,#efdfbf);box-shadow:inset 0 4px 6px rgba(120,80,40,.25)}
.vp-ring b{font:400 42px/1 "Lilita One",Nunito,sans-serif;color:#e0901a;-webkit-text-stroke:1.2px #6a3a12;paint-order:stroke fill;text-shadow:0 3px 0 #8a4c0c}
.vp-ring span{margin-top:4px;font:900 11px Nunito,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#8a6a48}
.vp-left{text-align:center;font:800 14.5px/1.25 Nunito,sans-serif;color:#5a4028}.vp-left b{color:#b0701c;font-weight:900}
.vp-coins{display:flex;align-items:center;gap:7px;padding:6px 14px 8px;border-radius:12px;background:rgba(255,255,255,.55);box-shadow:inset 0 -3px 0 rgba(120,80,40,.14);font:900 16px Nunito,sans-serif}
.vp-coins .coin{width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#ffe28a,#d99214);box-shadow:inset 0 0 0 2px #b07010}
.vp-nzr{min-width:0}.vp-nzr .vp-h2{margin-top:18px}
.vp-goal{display:flex;gap:11px;align-items:flex-start;padding:11px 13px 13px;border-radius:12px;background:rgba(255,255,255,.5);box-shadow:inset 0 -3px 0 rgba(120,80,40,.12)}
.vp-goal .s{flex:none;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(180deg,#ffdd7a,#f0a828);font-size:17px;color:#6a3a08}
.vp-goal b{display:block;font:900 19px/1.15 Nunito,sans-serif}.vp-goal span{display:block;margin-top:3px;font:700 16px/1.25 Nunito,sans-serif;color:#5a4028}.vp-goal span:empty{display:none}
.vp-st{display:grid;grid-template-columns:24px minmax(0,1fr) 52px 86px;align-items:center;column-gap:9px;height:38px;border-top:2px solid rgba(120,80,40,.12)}.vp-st:first-child{border-top:0}
.vp-st .ic{font-size:16px;text-align:center}.vp-st .lb{font:800 16px Nunito,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vp-st .n{text-align:right;font:900 16px Nunito,sans-serif;color:#8a5a18}
.vp-st i{display:block;height:12px;border-radius:12px;background:#d8c4a0;box-shadow:inset 0 2px 3px rgba(80,50,20,.3);overflow:hidden}.vp-st i em{display:block;height:100%;border-radius:12px;background:linear-gradient(180deg,#ffd770,#e8981e)}
.vp-tiles{grid-column:1/3;display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:12px}
.vp-tile{height:96px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;font-size:16.5px;border-radius:14px;white-space:nowrap}
.vp-tile .e{font-size:32px;line-height:1}
.vp-tile small{position:absolute;top:-8px;right:-5px;padding:2px 7px 3px;border-radius:8px;background:#3b2a1c;color:#ffe2a0;font:900 12px Nunito,sans-serif}
.vp-acts{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:8px}
#vg-pause .vp-rail #vg-p-quit{margin-top:auto}#vg-pause .vp-rail{gap:12px}#vg-pause .vp-rail .vg-build{margin-top:6px}.vp-acts .vp-clay{height:54px;text-align:left;padding:0 10px 3px 50px;font-size:18px;white-space:nowrap}
.vp-sp .vp-row{height:62px}.vp-sp .vp-seg .vp-clay{height:48px}.vp-sp h4{margin-bottom:4px}.vp-stp{display:flex;align-items:center;gap:8px}.vp-stp .vp-clay{width:48px;height:48px;padding:0 0 3px;font:900 26px/1 Nunito,sans-serif}.vp-stp span{min-width:178px;text-align:center;font:900 19px/1.1 Nunito,sans-serif}.vp-stp span small{display:block;margin-top:2px;font:700 13px Nunito,sans-serif;color:#8a6a48}.vp-stp em{display:block;height:8px;margin:5px 12px 0;border-radius:8px;background:#d8c4a0;overflow:hidden}.vp-stp em i{display:block;height:100%;margin:0;background:linear-gradient(180deg,#ffd770,#e8981e)}#vg-s-gx>.vp-row:last-child,#vg-s-gx+.vp-row{border-bottom:0}#vg-s-gx+.vp-row{border-top:2px solid rgba(120,80,40,.14)}.vp-note{margin:10px 2px 0;font:700 15px/1.35 Nunito,sans-serif;color:#8a6a48}
/* drawer layout (2026-12-13): fixed rail, fixed tile row, drawers open above the tiles, ‹ Back top-left, hints bottom-right */
#vg-pause{padding-bottom:50px}
#vg-pause .vp-card{position:relative;display:flex;flex-direction:column;overflow:hidden;padding:16px 20px 16px}
.vp-up{flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;padding:2px 4px 6px}
.vp-card.vp-open .vp-up,.vp-card.vp-set .vp-up{padding-left:62px}
.vp-back{position:absolute!important;left:14px;top:14px;z-index:2;width:50px;height:50px;border-radius:50%!important;padding:0 0 4px!important;font:900 32px/1 Nunito,sans-serif!important;display:grid;place-items:center}
.vp-back[hidden]{display:none}
.vp-back small{position:absolute;right:-6px;bottom:-5px;min-width:22px;height:22px;padding:0 4px;border-radius:11px;display:grid;place-items:center;background:#d8503a;color:#fff;font:900 11px/1 Nunito,sans-serif}
.vp-back small:empty{display:none}
.vp-tilerow{flex:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:12px;margin-top:12px;padding-top:8px}

.vp-tilerow .vp-tile{height:82px}
.vp-tile.open{background:linear-gradient(180deg,#ffdd7a,#f0a828)!important;transform:translateY(-5px)}
.vp-tile.open::before{content:"";position:absolute;left:32%;right:32%;top:-11px;height:6px;border-radius:6px;background:#f0a828}
.vp-nz{min-height:0;grid-template-rows:auto}
.vp-jr2{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:16px;align-items:start}
.vp-qlist{display:flex;flex-direction:column;gap:8px}
.vp-q{all:unset;box-sizing:border-box;position:relative;display:flex;align-items:center;gap:10px;width:100%;padding:8px 12px 10px;border-radius:11px;cursor:pointer;background:rgba(255,255,255,.5);box-shadow:inset 0 -3px 0 rgba(120,80,40,.12);-webkit-tap-highlight-color:transparent}
.vp-q .s{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#e2cfaa;color:#6a3a08;font:900 15px Nunito,sans-serif}.vp-q.main .s{background:linear-gradient(180deg,#ffdd7a,#f0a828)}
.vp-q .t{flex:1;min-width:0}.vp-q b{display:block;font:900 16.5px/1.15 Nunito,sans-serif;color:#3b2a1c}.vp-q i{display:block;margin-top:2px;font:700 13.5px/1.2 Nunito,sans-serif;font-style:normal;color:#6a5038}
.vp-q em{flex:none;font:900 11px Nunito,sans-serif;font-style:normal;color:#fff;background:#5a9a3a;border-radius:7px;padding:3px 7px}
.vp-q.done{background:rgba(110,160,70,.2)}.vp-q.done .s{background:#5a9a3a;color:#fff}.vp-q.done b{color:#6a5a48;text-decoration:line-through;text-decoration-color:rgba(90,154,58,.8)}
.vp-qh{margin:4px 2px 0;font:900 12px Nunito,sans-serif;letter-spacing:1.3px;text-transform:uppercase;color:#a0661e}.vp-qh.ok{margin-top:8px;color:#4a8a2a}
.vp-steps{list-style:none;margin:6px 0 4px;padding:0}.vp-steps li{padding:1px 0;font:800 14.5px/1.25 Nunito,sans-serif;color:#3b2a1c}.vp-steps li::before{content:"○";display:inline-block;width:22px;color:#a0661e}.vp-steps li.ok{color:#4a8a2a}.vp-steps li.ok::before{content:"✓";font-weight:900}
.vp-q.sel{background:#fff6dc;box-shadow:0 0 0 3px #f0a828}
.vp-q:focus{outline:none}body.nav-pad .vp-q:focus,.vp-q:focus-visible{box-shadow:0 0 0 3px #f0a828,0 0 0 7px rgba(255,243,204,.9)}
.vp-acts2{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}
.vp-act{height:48px;padding:0 16px 3px;font-size:17px;display:inline-flex;align-items:center;gap:7px;white-space:nowrap}
.vp-info .vp-act{margin-top:10px}
.vp-pane .vp-gw{gap:16px}
.vp-pane .vp-grid{grid-template-columns:repeat(4,58px);grid-auto-rows:58px;gap:10px}.vp-pane .vp-grid .vp-clay{font-size:26px}
.vp-lf .vp-grid{grid-template-columns:repeat(5,46px);grid-auto-rows:46px;gap:8px}.vp-lf .vp-grid .vp-clay{font-size:21px}
.vp-hints{position:absolute;right:34px;bottom:11px;display:flex;gap:16px;align-items:center;font:800 14px Nunito,sans-serif;color:#fff1d6;text-shadow:0 1px 3px rgba(0,0,0,.7)}
.vp-hints[hidden]{display:none}
.vp-hints i{font-style:normal;display:inline-grid;place-items:center;min-width:24px;height:24px;padding:0 6px;margin-right:6px;border-radius:12px;background:rgba(255,248,230,.93);color:#3b2a1c;font:900 12px Nunito,sans-serif;box-shadow:0 2px 0 rgba(0,0,0,.35)}
.vp-hints i.a{background:#5aa83a;color:#fff}.vp-hints i.b{background:#d8503a;color:#fff}
.vg-confirm{position:absolute;left:50%;top:50%;z-index:40;transform:translate(-50%,-50%);width:420px;padding:22px 26px 24px;text-align:center;border:0;border-radius:18px;color:#3b2a1c;
 background:linear-gradient(180deg,#fbf2de,#ecdcbc);box-shadow:inset 0 -6px 0 rgba(120,80,40,.25),0 10px 28px rgba(0,0,0,.5),0 0 0 100vmax rgba(20,12,6,.35)}
.vg-confirm h2{margin:0 0 8px;font:400 28px/1.1 "Lilita One",Nunito,sans-serif;color:#e0901a;-webkit-text-stroke:1.2px #6a3a12;paint-order:stroke fill;text-shadow:0 3px 0 #8a4c0c}
.vg-confirm p{margin:0 0 18px;font:700 17px/1.35 Nunito,sans-serif;color:#5a4028}
.vg-confirm .row-btns{display:flex;justify-content:center;gap:16px}
.vg-confirm .row-btns button{height:61px;min-width:150px;padding:0 22px 3px;border:0;border-radius:12px;cursor:pointer;color:#3b2a1c;font:900 20px Nunito,sans-serif;
 background:linear-gradient(180deg,#fbf2de,#ead6b0);box-shadow:inset 0 -6px 0 rgba(120,80,40,.3),inset 0 3px 0 rgba(255,255,255,.85),0 5px 11px rgba(40,20,5,.4);-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.vg-confirm .row-btns #vg-c-yes{background:linear-gradient(180deg,#ffdd7a,#f0a828)}
.vg-confirm.many{width:470px}.vg-confirm.many .row-btns{flex-wrap:wrap;gap:12px}.vg-confirm.many .row-btns button{min-width:196px}.vg-confirm .row-btns button[hidden]{display:none}
.vg-confirm.many .row-btns .pill{background:linear-gradient(180deg,#ffdd7a,#f0a828)}
.vg-confirm .row-btns button:active{transform:translateY(3px) scale(.97)}
.vg-confirm .row-btns button:focus{outline:none}body.nav-pad .vg-confirm .row-btns button:focus,.vg-confirm .row-btns button:focus-visible{outline:4px solid #fff3cc;outline-offset:3px}
.vg-chooser{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:420px;padding:18px;display:flex;flex-direction:column;gap:6px}
.vg-chooser h2{margin:0 0 4px;font:700 24px Cinzel,serif;color:#f0c75e;text-align:center}.vg-chooser p{margin:0 0 8px;text-align:center;color:#d8c8a8;font-size:14px}
.vg-map{position:absolute;inset:0;background:rgba(6,4,8,.7);cursor:grab;touch-action:none}.vg-map.dio{background:none}.vg-map.drag{cursor:grabbing}.vg-map canvas{position:absolute;inset:0;width:100%;height:100%}
.vg-zzz{position:absolute;transform:translate(-50%,-100%);font:800 22px Nunito,sans-serif;color:#e8e4ff;text-shadow:0 0 10px #8a8aff;pointer-events:none;animation:vgZ 2.2s ease-out forwards}
@keyframes vgZ{from{opacity:0;transform:translate(-50%,-60%) scale(.6)}20%{opacity:1}to{opacity:0;transform:translate(-10%,-260%) scale(1.3)}}
.vg-dream{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity 1.6s;background:radial-gradient(ellipse at 50% 40%,rgba(255,244,210,.0) 20%,rgba(60,50,140,.55) 70%,rgba(10,8,40,.92) 100%)}
.vg-dream.on{opacity:1}
.vg-tc{position:absolute;inset:0;z-index:40;pointer-events:auto;overflow:hidden}
.vg-tc .tc-veil{position:absolute;inset:0;background:radial-gradient(circle at 50% 50%,rgba(58,36,20,.94) 0%,rgba(20,12,6,.95) 75%)}
.vg-tc .tc-iris{position:absolute;left:50%;top:50%;width:0;height:0;border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 0 1200px rgba(26,16,8,.95),inset 0 0 36px 26px rgba(26,16,8,.95);opacity:0}
.vg-tc .tc-rib{position:absolute;left:50%;top:50%;width:690px;height:192px;margin:-96px 0 0 -345px;transform:scaleX(0)}
.vg-tc .tc-rib svg.tc-band{position:absolute;inset:0;width:100%;height:100%}
.vg-tc .tc-in{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
.vg-tc .tc-kick{font:800 14px Nunito,sans-serif;letter-spacing:.4em;color:#8a5a2a;opacity:0;padding-left:.4em}
.vg-tc h2{margin:0;font:700 42px/1.05 Cinzel,serif;color:#3a2210;text-shadow:0 2px 0 rgba(255,255,255,.6);white-space:nowrap}
.vg-tc h2 span{display:inline-block;opacity:0}
.vg-tc .tc-sub{font:600 13px Nunito,sans-serif;color:#6a4a2a;opacity:0}
.vg-result{position:absolute;left:50%;top:130px;transform:translateX(-50%);text-align:center;color:#f3e6c8;text-shadow:0 2px 6px rgba(0,0,0,.7);pointer-events:none;animation:vgRise .6s ease-out}
.vg-result{pointer-events:auto;cursor:pointer}.vg-result .rk{display:inline-block;margin-top:8px;padding:2px 10px;border-radius:10px;background:rgba(24,18,22,.85);font:800 12px Nunito,sans-serif;font-style:normal;color:#f3d79a;text-shadow:none;animation:vgBob .8s infinite alternate}
.vg-result b{display:block;font:700 30px/1.1 Cinzel,serif;color:#f0c75e;text-shadow:0 3px 0 #5a3d12}.vg-result .stars{font-size:28px;letter-spacing:6px;color:#f0c75e}
@keyframes vgRise{from{opacity:0;transform:translate(-50%,16px)}to{opacity:1;transform:translate(-50%,0)}}
#village-screen:has(.vg-narr:not([hidden])) .vg-help,#village-screen:has(.vg-narr:not([hidden])) .vg-goal,#village-screen:has(.vg-map:not([hidden])) .vg-help,#village-screen:has(#vg-bubble:not([hidden])) .vg-jar{opacity:0}
.vg-help,.vg-goal,.vg-jar{transition:opacity .2s}
#village-screen:has(#vg-pause:not([hidden])) .vg-toast,#village-screen:has(#vg-pause:not([hidden])) .vg-flash,#village-screen:has(#vg-pause:not([hidden])) .vg-bubble.small,#village-screen:has(#vg-pause:not([hidden])) .vg-mini{opacity:0}
.vg-mini,.vg-count{z-index:2}
.vg-track{position:absolute;right:20px;top:50px;width:250px;display:flex;flex-direction:column;gap:5px;pointer-events:none;transition:opacity .25s}
.vg-track div{padding:5px 10px 6px;border-radius:9px;background:rgba(22,16,20,.62);border-left:3px solid #f0c75e;color:#fff3d6;font:700 12.5px/1.25 Nunito,sans-serif;text-shadow:0 1px 2px #000;transition:opacity .5s,transform .5s}
.vg-track div.main{border-left-color:#f6e0a0}.vg-track div b{display:block;font-size:13px}.vg-track div span{font-weight:600;color:#e8d8b8;font-size:11.5px}
.vg-track div.done{border-left-color:#7ad07a}.vg-track div.done b::before{content:"✓ ";color:#7ad07a}.vg-track div.done b{text-decoration:line-through;text-decoration-color:rgba(122,208,122,.8)}.vg-track div.gone{opacity:0;transform:translateX(20px)}
#village-screen:has(.vg-map:not([hidden])) .vg-count,#village-screen:has(.vg-map:not([hidden])) .vg-goal,#village-screen:has(.vg-map:not([hidden])) .vg-area,#village-screen:has(.vg-map:not([hidden])) .vg-prompt,#village-screen:has(.vg-map:not([hidden])) .vg-toast,#village-screen:has(.vg-map:not([hidden])) .vg-flash,#village-screen:has(.vg-map:not([hidden])) .vg-meter,#village-screen:has(.vg-map:not([hidden])) .vg-bubble,#village-screen:has(.vg-map:not([hidden])) .vg-jar{opacity:0!important}
#village-screen:has(.vg-narr:not([hidden])) .vg-track,#village-screen:has(#vg-pause:not([hidden])) .vg-track,#village-screen:has(.vg-map:not([hidden])) .vg-track{opacity:0}
#village-screen:has(#vg-shop:not([hidden])) .vg-toast{top:14px}
.vg-help{display:none;position:absolute;right:22px;bottom:18px;color:rgba(255,243,214,.8);font:700 12px Nunito,sans-serif;text-shadow:0 1px 3px #000;pointer-events:none;text-align:right}
.vg-keys{position:absolute;left:12px;bottom:12px;z-index:11;padding:7px 11px 7px;border-radius:14px;background:linear-gradient(180deg,rgba(251,242,222,.96),rgba(236,220,188,.96));color:#3b2a1c;box-shadow:inset 0 -4px 0 rgba(120,80,40,.22),0 6px 16px rgba(0,0,0,.4);pointer-events:none;transition:opacity .35s,transform .35s;font:800 11px/1.15 Nunito,sans-serif}
.vg-keys.off{opacity:0;transform:translateY(12px)}
.vg-keys h4{margin:0 0 4px;font:400 14px/1 "Lilita One",Nunito,sans-serif;color:#c87a14;letter-spacing:.3px}
.vg-keys table{border-collapse:collapse}.vg-keys td{padding:1px 0;vertical-align:middle}.vg-keys td:first-child{padding-right:10px;white-space:nowrap;text-align:right}
.vg-keys kbd{display:inline-block;min-width:17px;height:17px;margin:0 1px;padding:0 4px;box-sizing:border-box;border-radius:6px;background:linear-gradient(180deg,#fffaf0,#e8d6b4);box-shadow:inset 0 -3px 0 rgba(120,80,40,.3),0 1px 2px rgba(0,0,0,.3);font:900 10px/17px Nunito,sans-serif;text-align:center;color:#3b2a1c}
.vg-keys .or{color:#9a7a58;font-weight:700;margin:0 3px}.vg-keys .ft{margin-top:4px;font:700 10px Nunito,sans-serif;color:#8a6a48}
#village-screen:has(.vg-narr:not([hidden])) .vg-keys,#village-screen:has(.vg-map:not([hidden])) .vg-keys,#village-screen:has(#vg-bubble:not([hidden])) .vg-keys{opacity:0}
`;
    document.head.appendChild(st);
    const s = document.createElement("section");
    s.id = "village-screen"; s.className = "screen"; s.hidden = true; s.setAttribute("aria-label", "Village");
    s.innerHTML = `
<canvas class="vg-gl" id="vg-gl" width="1280" height="720"></canvas>
<div class="vg-vig" id="vg-vig"></div>
<div class="vg-dream" id="vg-dream"></div>
<div class="vg-area" id="vg-area"></div>
<div class="vg-goal" id="vg-goal"></div>
<canvas class="vg-mini" id="vg-mini" width="300" height="220"></canvas>
<div class="vg-count"><span title="Pages of the account"><i><img class="cl-i" src="data/clay/book.webp?v=1" alt=""></i><b id="vg-pages">0 / 3</b></span><span title="Nazareth notes found"><i><img class="cl-i" src="data/clay/task.webp?v=1" alt=""></i><b id="vg-notes">0 / 5</b></span><span title="Bronze coins (prutah)" id="vg-coinbox"><i><img class="cl-i" src="data/clay/coin.webp?v=1" alt=""></i><b id="vg-coins">0</b></span></div>
<div class="vg-help" id="vg-help"></div>
<div class="vg-keys off" id="vg-keys" aria-live="polite"></div>
<div class="vg-prompt" id="vg-prompt" hidden><b id="vg-prompt-k">X</b><span id="vg-prompt-t"></span></div>
<div class="vg-bubble" id="vg-bubble" hidden><div class="n"><span id="vg-b-name"></span><em id="vg-b-ref"></em></div><div id="vg-b-text"></div><div class="more">▼</div></div>
<div class="vg-jar" id="vg-jar" hidden><canvas width="116" height="140"></canvas><b>100%</b></div>
<div class="vg-flash" id="vg-flash"></div>
<div class="vg-narr" id="vg-narr" hidden><div class="r"><span id="vg-n-ref"></span><em id="vg-n-who"></em></div><div id="vg-n-text"></div><div class="more">▼</div></div>
<div class="vg-note" id="vg-note" hidden><div class="k">Nazareth note</div><h3 id="vg-note-h"></h3><div id="vg-note-p"></div><div class="tag" id="vg-note-tag"></div><div class="cl" id="vg-note-cl"></div></div>
<div class="vg-map" id="vg-map" hidden><canvas width="1920" height="1080"></canvas></div>
<div class="vg-fade" id="vg-fade"></div>
<div class="panel vg-end" id="vg-end" hidden><h2 id="vg-end-h"></h2><p class="sub" id="vg-end-sub"></p><div class="pages" id="vg-end-pages" data-scroll tabindex="-1"></div><div class="row-btns" id="vg-end-btns"></div></div>
<div class="vg-toast" id="vg-toast"><span class="ic"></span><span><small></small><b></b></span></div>
<div class="panel vg-shop" id="vg-shop" hidden><h2 id="vg-shop-h"></h2><p class="sub" id="vg-shop-sub"></p><div id="vg-shop-list"></div><div class="info" id="vg-shop-info"></div><div class="row-btns"><button type="button" class="btn-back" id="vg-shop-close">Done</button></div></div>
<div class="vg-track" id="vg-track"></div>
<div class="vg-meter" id="vg-meter" hidden><div class="l"></div><div class="bar"><i></i></div></div>
<div class="vg-pause" id="vg-pause" data-tabs hidden><div class="vp-dim"></div>
  <div class="vp-rail"><h2 class="vp-sign">Paused</h2>
  <button type="button" class="vp-clay vp-gold" id="vg-p-resume"><span class="vp-ico"><img class="cl-i" src="data/clay/playl.webp?v=1" alt=""></span>Resume</button>
  <button type="button" class="vp-clay" id="vg-p-map"><span class="vp-ico"><img class="cl-i" src="data/clay/map.webp?v=1" alt=""></span>Village map</button>
  <button type="button" class="vp-clay" id="vg-p-save"><span class="vp-ico"><img class="cl-i" src="data/clay/book.webp?v=1" alt=""></span>Save game</button>
  <button type="button" class="vp-clay" id="vg-p-set"><span class="vp-ico"><img class="cl-i" src="data/clay/gear.webp?v=1" alt=""></span>Settings</button>
  <button type="button" class="vp-clay vp-quit" id="vg-p-quit"><span class="vp-ico"><img class="cl-i" src="data/clay/house.webp?v=1" alt=""></span>Quit game</button>
  <small class="vg-build"></small></div>
  <div class="vp-hints" id="vg-p-hints"></div>
  <div class="vp-main" id="vg-qlog">
    <div class="vp-card" role="tabpanel">
      <button type="button" class="vp-clay vp-back" id="vg-p-back" aria-label="Back"><span class="bk"><img class="cl-i" src="data/clay/back.webp?v=1" alt=""></span><small></small></button>
      <div class="vp-up" id="vg-p-up">
      <div class="vp-pane" data-pane="nz"><div class="vp-nz" id="vg-q-nz"></div></div>
      <div class="vp-pane" data-pane="jr"><div class="vp-jr2"><div class="vp-qlist" id="vg-q-list"></div><div class="vp-info" id="vg-q-qd"></div></div></div>
      <div class="vp-pane" data-pane="bd"><div class="vp-gw"><div class="vp-grid" id="vg-q-bd"></div><div class="vp-info" id="vg-q-sel"></div></div></div>
      <div class="vp-pane" data-pane="it"><div class="vp-gw"><div class="vp-grid" id="vg-q-it"></div><div class="vp-info" id="vg-q-idesc"></div></div></div>
      <div class="vp-pane" data-pane="lf"><div class="vp-gw"><div class="vp-lf" id="vg-q-lf"></div><div class="vp-info" id="vg-q-lfd"></div></div></div>
      <div class="vp-pane vp-sp" data-pane="so"><h4><img class="cl-i" src="data/clay/sound.webp?v=1" alt=""> Sound</h4><div id="vg-s-so"></div></div>
      <div class="vp-pane vp-sp" data-pane="bi"><h4><img class="cl-i" src="data/clay/book.webp?v=1" alt=""> Bible</h4><div id="vg-s-bi"></div></div>
      <div class="vp-pane vp-sp" data-pane="pl"><h4><img class="cl-i" src="data/clay/pad.webp?v=1" alt=""> Play</h4><div id="vg-s-pl"></div></div>
      <div class="vp-pane vp-sp" data-pane="gx"><h4><img class="cl-i" src="data/clay/picture.webp?v=1" alt=""> Graphics</h4><div id="vg-s-gx"></div>
        <div class="vp-row"><div><b>Camera</b><i>How high the camera sits</i></div><div class="vp-seg" id="vg-p-view"><button type="button" class="vp-clay" data-v="low">Low</button><button type="button" class="vp-clay" data-v="medium">Medium</button><button type="button" class="vp-clay" data-v="high">High</button></div></div>
        <div class="vp-row"><div><b>FPS counter</b><i>Frame rate in the corner</i></div><div class="vp-seg" id="vg-p-fps"><button type="button" class="vp-clay" data-v="on">On</button><button type="button" class="vp-clay" data-v="off">Off</button></div></div>
      </div>
      <div class="vp-pane vp-sp" data-pane="hp"><h4><img class="cl-i" src="data/clay/help.webp?v=1" alt=""> Help</h4><div class="vp-acts">
        <button type="button" class="vp-clay" id="vg-p-keys"><span class="vp-ico"><img class="cl-i" src="data/clay/pad.webp?v=1" alt=""></span>Controls</button>
        <button type="button" class="vp-clay" id="vg-p-stuck"><span class="vp-ico"><img class="cl-i" src="data/clay/help.webp?v=1" alt=""></span>I'm stuck</button>
        <button type="button" class="vp-clay" id="vg-p-report"><span class="vp-ico"><img class="cl-i" src="data/clay/flag.webp?v=1" alt=""></span>Report a problem</button>
        <button type="button" class="vp-clay" id="vg-p-reset"><span class="vp-ico"><img class="cl-i" src="data/clay/reset.webp?v=1" alt=""></span>Reset settings</button>
        </div><p class="vp-note">Your game saves itself as you play. Reset only puts the settings back the way they started.</p></div>
      </div>
      <div class="vp-tilerow" id="vg-q-tiles"></div>
    </div></div></div>
<div class="panel vg-confirm" id="vg-confirm" data-linear hidden><h2 id="vg-c-h"></h2><p id="vg-c-p"></p><div class="row-btns">
  <button type="button" class="btn-back" id="vg-c-no">Stay</button><button type="button" class="pill" id="vg-c-yes">Leave</button></div></div>
<div class="panel vg-chooser" id="vg-chooser" hidden><h2>Nazareth</h2><p>A test of the new explorable village. Pick a chapter.</p><div id="vg-ch-list" style="display:flex;flex-direction:column;gap:4px"></div></div>`;
    $("#stage").appendChild(s);
    const q = (id) => s.querySelector("#" + id);
    ui = {
      screen: s, gl: q("vg-gl"), vig: q("vg-vig"), dream: q("vg-dream"), area: q("vg-area"), goal: q("vg-goal"), pages: q("vg-pages"), notes: q("vg-notes"), help: q("vg-help"), keys: q("vg-keys"), mini: q("vg-mini"), toast: q("vg-toast"), coins: q("vg-coins"), track: q("vg-track"), shop: q("vg-shop"), meterEl: q("vg-meter"), qlog: q("vg-qlog"),
      prompt: q("vg-prompt"), promptK: q("vg-prompt-k"), promptT: q("vg-prompt-t"),
      bubble: q("vg-bubble"), bName: q("vg-b-name"), bRef: q("vg-b-ref"), bText: q("vg-b-text"),
      jar: q("vg-jar"), flash: q("vg-flash"), narr: q("vg-narr"), nRef: q("vg-n-ref"), nWho: q("vg-n-who"), nText: q("vg-n-text"),
      note: q("vg-note"), noteH: q("vg-note-h"), noteP: q("vg-note-p"), noteTag: q("vg-note-tag"), noteCl: q("vg-note-cl"),
      map: q("vg-map"), fade: q("vg-fade"), end: q("vg-end"), endH: q("vg-end-h"), endSub: q("vg-end-sub"), endPages: q("vg-end-pages"), endBtns: q("vg-end-btns"),
      pause: q("vg-pause"), confirm: q("vg-confirm"), chooser: q("vg-chooser"), chList: q("vg-ch-list"),
    };
    // a mouse click on a speech bubble, the reading box, a hint or a note works like the talk button
    // (touch already acts on any tap, so only the mouse is listened to here)
    for (const el of [ui.bubble, ui.narr, ui.flash, ui.note]) el.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button === 0) { e.preventDefault(); clickAct = true; } });
    return ui;
  }

  // ---------------------------------------------------------------- the engine state
  let renderer = null, scene = null, camera = null, sun = null, hemi = null, amb = null;
  const maps = {};               // id -> map
  let cur = null;                // current map
  let chapter = null, exitCb = null, running = false, paused = false;
  let player = null;             // entity
  const ents = [];               // all walkers (npcs, animals), per map
  let t = 0, last = 0, raf = 0;
  let onHold = false;            // the whole village stands still behind a page laid over it (api.hold)
  let lock = 0;                  // >0: the player can't move (cutscene)
  let camT = new THREE.Vector3(), camPos = new THREE.Vector3(), camZoom = 1, camZoomTarget = 1;
  const state = {};              // chapter flags

  function initGL() {
    if (renderer) return;
    buildUI();
    // Performance mode skips the edge smoothing (multisampling), which weak graphics chips pay for on every pixel.
    // It is chosen when the renderer is made, so switching it on takes full effect the next time the game starts.
    renderer = new THREE.WebGLRenderer({ canvas: ui.gl, antialias: !perfLite(), powerPreference: "high-performance" });
    ui.gl.classList.toggle("painted", !LOOKS.classic); if (typeof Blocky !== "undefined" && Blocky.setToy) Blocky.setToy(!LOOKS.classic);
    renderer.setPixelRatio(1); renderer.setSize(1280, 720, false);
    // which graphics chip draws the game (shown in the F3 readout); a software renderer means the browser isn't using the graphics card
    try { const gl = renderer.getContext(), ex = gl.getExtension("WEBGL_debug_renderer_info"); perf.gpu = String(ex ? gl.getParameter(ex.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch (_) { perf.gpu = "unknown"; }
    perf.software = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(perf.gpu);
    if (perf.software && localStorage.getItem("wwj.quality3") == null) perf.level = QUALITY.length - 1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(30, 16 / 9, 1, 160);
    hemi = new THREE.HemisphereLight("#fff4e0", "#8a7458", 1.15); scene.add(hemi);
    amb = new THREE.AmbientLight("#ffffff", 0.0); scene.add(amb);
    sun = new THREE.DirectionalLight("#ffe2b8", 2.4);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    // a shadow box big enough for the whole view, so shadows never pop in at the top of the screen
    const sc = sun.shadow.camera; sc.left = -36; sc.right = 36; sc.top = 32; sc.bottom = -32; sc.near = 1; sc.far = 170;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.camera.layers.enable(2);          // layer 2: shadow-only stand-ins (the low-poly trees)
    scene.add(sun); scene.add(sun.target); VGView.sunlight(sun);
    pmrem = new THREE.PMREMGenerator(renderer);
    // three r160 picks what casts by the viewing camera's layers, so layer 3 (the houses' shadow copies) is switched on for the shadow pass only
    const sm = renderer.shadowMap, draw = sm.render;
    sm.render = function (lights, sc, cam) { const k = cam.layers.mask; cam.layers.enable(SHADOW_LAYER); try { draw.call(this, lights, sc, cam); } finally { cam.layers.mask = k; } };
  }

  // ---------------------------------------------------------------- studio light for the clay figures
  // Bobby 2026-12-18 wanted the figures to look like their Blender renders. The renders are lit by a soft studio
  // all around; here a tiny sky (warm dome, bounce from the ground, a soft glow on the sun's side and a faint
  // rim behind) is blurred into an environment map once per time of day (Figures.setEnv). It costs nothing per frame.
  let pmrem = null, envRT = null, envScene = null; const _envGrey = new THREE.Color();
  function makeEnv(L) {
    if (!pmrem || typeof Figures === "undefined" || !Figures.setEnv) return;
    if (!envScene) {
      envScene = new THREE.Scene();
      const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
        uniforms: { sky: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, gnd: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, dir: { value: new THREE.Vector3() } },
        vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `uniform vec3 sky, hor, gnd, sun, dir; varying vec3 vD;
          void main(){ vec3 d = normalize(vD); float y = d.y;
            vec3 c = y > 0.0 ? mix(hor, sky, pow(y, 0.6)) : mix(hor, gnd, pow(-y, 0.4));
            float k = max(dot(d, dir), 0.0), r = max(dot(d, normalize(vec3(-dir.x, 0.6, -dir.z))), 0.0);
            c += sun * (1.6 * pow(k, 6.0) + 0.35 * pow(k, 1.5)) + sky * 0.35 * pow(r, 8.0);
            gl_FragColor = vec4(c, 1.0); }` });
      envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), m));
      envScene.userData.m = m;
    }
    const U = envScene.userData.m.uniforms, d = L.dir || [-14, 22, 10];
    // half way to a neutral studio grey, as in the renders, so the clay keeps its own colours (skin not orange)
    const grey = _envGrey.setRGB(0.8, 0.8, 0.82);
    U.sky.value.set(L.sky).lerp(grey, 0.5); U.gnd.value.set(L.ground).multiplyScalar(0.55); U.hor.value.set(L.fog || L.sky).lerp(U.sky.value, 0.4).lerp(grey, 0.4);
    U.sun.value.set(L.sun).multiplyScalar((L.sunI || 2.5) / 3); U.dir.value.set(d[0], d[1], d[2]).normalize();
    const old = envRT; envRT = pmrem.fromScene(envScene, 0.04);
    Figures.setEnv(envRT.texture, L.env != null ? L.env : 0.35); Figures.__env = envRT.texture;
    if (old) old.dispose();
  }

  // ---------------------------------------------------------------- lighting presets
  const LIGHT = {
    morning: { sky: "#fff0d8", ground: "#7a6448", hemi: 0.85, sun: "#ffd49c", sunI: 3.0, dir: [-14, 22, 10], bg: "#c8b498", fog: "#e8d4b4", exp: 1.0 },
    day: { sky: "#fff6e8", ground: "#8a7a5a", hemi: 0.9, sun: "#fff0d8", sunI: 3.0, dir: [-8, 26, 12], bg: "#c8b498", fog: "#e8dcc4", exp: 1.05 },
    afternoon: { sky: "#ffe8c4", ground: "#7a6448", hemi: 0.9, sun: "#ffd29a", sunI: 2.8, dir: [16, 19, 10], bg: "#c4a684", fog: "#ead0aa", exp: 1.04 },
    dusk: { sky: "#ffd2b0", ground: "#6a5070", hemi: 1.0, sun: "#ffa86a", sunI: 2.3, dir: [22, 13, 6], bg: "#5a3a4a", fog: "#9a6a6a", exp: 1.12 },
    noon: { sky: "#fffaf0", ground: "#8a7a5a", hemi: 0.95, sun: "#fff6e6", sunI: 3.1, dir: [-2, 28, 9], bg: "#cbb89c", fog: "#ece0ca", exp: 1.06 },
    night: { env: 0.35, sky: "#6f80c0", ground: "#38304a", hemi: 1.0, sun: "#a8baff", sunI: 1.25, dir: [-12, 20, 9], bg: "#0c0c1c", fog: "#1a2040", exp: 1.25 },
    interior: { env: 0.35, sky: "#ffe8c8", ground: "#5a4030", hemi: 0.55, sun: "#ffd8a0", sunI: 1.2, dir: [-6, 14, 9], bg: "#06050a", fog: null, exp: 1.1 },
    interiorNight: { env: 0.24, sky: "#7a80c0", ground: "#241c2c", hemi: 0.5, sun: "#8a9ae0", sunI: 0.25, dir: [-6, 14, 9], bg: "#040308", fog: null, exp: 1.2 },
  };
  // shade that still has colour in it: more light from the sky (a little bluer) and from the warm ground
  if (RICH) for (const k in LIGHT) { const L = LIGHT[k], inn = /^interior/.test(k), n = /ight$/.test(k); L.hemi *= inn ? 1.15 : n ? 1.2 : 1.75; if (k === "night") L.ground = "#574f80"; if (!inn && !n) { L.sky = "#" + new THREE.Color(L.sky).lerp(new THREE.Color(k === "dusk" ? "#c0a0e0" : "#b8d4ff"), 0.45).getHexString(); L.ground = "#" + new THREE.Color(L.ground).lerp(new THREE.Color("#c89a68"), 0.5).getHexString(); L.sunI *= 1.08; } }
  if (RICH) VGColor.light(LIGHT);          // warm clay (js/vg-color.js)
  let lightNow = "morning";
  // Bobby 2026-12-12: the day turns slowly instead of snapping. fadeLight eases every light value (colours,
  // strengths, the sun's direction, sky, fog, exposure) over a few seconds; lamps switch at the halfway point.
  let blend = null;
  function snapLight() {
    return { sky: hemi.color.clone(), ground: hemi.groundColor.clone(), hemi: hemi.intensity, sun: sun.color.clone(), sunI: sun.intensity,
      dir: (sun.userData.dir || [-14, 22, 10]).slice(), bg: scene.background && scene.background.isColor ? scene.background.clone() : new THREE.Color("#c8b498"),
      fog: scene.fog ? scene.fog.color.clone() : null, exp: renderer.toneMappingExposure };
  }
  function fadeLight(name, secs = 8) {
    const L = LIGHT[name]; if (!L) return;
    if (name === lightNow && !blend) return;
    blend = { from: snapLight(), to: L, name, t: 0, dur: secs, half: false }; lightNow = name;
    if (L.fog && !scene.fog) scene.fog = new THREE.Fog(blend.from.bg.clone(), 48, 95);
  }
  const _lc = new THREE.Color();
  function lightUpdate(dt) {
    const b = blend; if (!b) return;
    b.t += dt; const x = Math.min(1, b.t / b.dur), k = x * x * (3 - 2 * x), F = b.from, T = b.to;
    hemi.color.lerpColors(F.sky, _lc.set(T.sky), k); hemi.groundColor.lerpColors(F.ground, _lc.set(T.ground), k); hemi.intensity = F.hemi + (T.hemi - F.hemi) * k;
    sun.color.lerpColors(F.sun, _lc.set(T.sun), k); sun.intensity = F.sunI + (T.sunI - F.sunI) * k;
    sun.userData.dir = F.dir.map((v, i) => v + (T.dir[i] - v) * k);
    if (scene.background && scene.background.isColor) scene.background.lerpColors(F.bg, _lc.set(T.bg), k);
    if (scene.fog && T.fog) scene.fog.color.lerpColors(F.fog || F.bg, _lc.set(T.fog), k);
    renderer.toneMappingExposure = F.exp + (T.exp - F.exp) * k;
    if (!b.half && x >= 0.5) { b.half = true; makeEnv(T); for (const m of Object.values(maps)) if (m.onLight) m.onLight(b.name); }
    if (x >= 1) { blend = null; if (!T.fog) scene.fog = null; }
  }
  // a small ribbon that names the hour (kicker / title / sub), waiting until nobody is talking
  // It stays until the player presses a button (Bobby, 2026-12-19), holding Mary still while it shows.
  const hourQ = []; let hourOpen = null;
  function hourCard(o) { hourQ.push(o); }
  function hourUpdate() {
    if (hourOpen) {
      if (hourOpen.ready && (Input.pressed("act") || Input.pressed("hop"))) closeHour();
      return;
    }
    if (!hourQ.length || talkQ || lock || noteOpen || mapOpen || flashOpen || ui.screen.querySelector(".vg-hour") || (typeof VGHud !== "undefined" && VGHud.popping)) return;
    const o = hourQ.shift(), el = document.createElement("div"); el.className = "vg-hour";
    el.innerHTML = `<div class="hb"><div class="hk"></div><div class="ht"></div></div><div class="hs"></div><div class="hn"></div>`;
    el.querySelector(".hk").textContent = o.kicker || ""; el.querySelector(".ht").textContent = o.title || ""; el.querySelector(".hs").textContent = o.sub || "";
    el.querySelector(".hn").textContent = `${Input.glyph("act")} Continue`;
    el.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); if (hourOpen && hourOpen.el === el) closeHour(); });
    ui.screen.insertBefore(el, ui.fade);
    hourOpen = { el, ready: false }; lock++; Input.clear();
    try { Sound.sfx("chime"); } catch (e) {}
    const ready = () => { if (hourOpen && hourOpen.el === el) hourOpen.ready = true; };
    if (!el.animate) { el.style.opacity = 1; ready(); return; }
    el.animate([{ opacity: 0, transform: "translateX(-50%) translateY(-14px) scaleX(.6)" }, { opacity: 1, transform: "translateX(-50%)" }], { duration: 500, easing: "cubic-bezier(.2,.9,.25,1)", fill: "forwards" });
    setTimeout(ready, 350);              // a press that was already on its way doesn't skip it unseen
  }
  function closeHour() {
    const h = hourOpen; if (!h) return; hourOpen = null; lock = Math.max(0, lock - 1); Input.clear(); drainSay();
    try { Sound.sfx("select"); } catch (e) { /* */ }
    const done = () => h.el.remove();
    if (!h.el.animate) { done(); return; }
    h.el.getAnimations().forEach((a) => a.cancel());
    const a = h.el.animate([{ opacity: 1, transform: "translateX(-50%)" }, { opacity: 0, transform: "translateX(-50%) translateY(-8px)" }], { duration: 300, easing: "ease-in", fill: "forwards" });
    a.finished.then(done, done); setTimeout(done, 700);
  }
  function applyLight(name) {
    const L = LIGHT[name] || LIGHT.morning; lightNow = name; blend = null; VGColor.jump();
    hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
    sun.color.set(L.sun); sun.intensity = L.sunI; sun.userData.dir = L.dir;
    scene.background = new THREE.Color(L.bg);
    scene.fog = L.fog ? new THREE.Fog(L.fog, 48, 95) : null;
    renderer.toneMappingExposure = L.exp;
    makeEnv(L);
    for (const m of Object.values(maps)) if (m.onLight) m.onLight(name);
  }

  // ---------------------------------------------------------------- maps
  // A map: { id, group, grid, bounds, interior, cam, doors, spots, areas, light }
  function addMap(m) {
    m.group = m.group || new THREE.Group(); m.group.visible = false; scene.add(m.group);
    m.group.matrixWorldAutoUpdate = false;          // gotoMap switches it on: rooms she isn't in don't have their parts re-placed every frame
    m.doors = m.doors || []; m.spots = m.spots || []; m.areas = m.areas || []; m.fades = m.fades || [];
    maps[m.id] = m; return m;
  }

  // a still of the world seen from above (the storybook map is drawn from it, so the map always matches the village).
  // o: { x0, z0, w, d, px: pixels a metre, tilt: radians from straight down (the camera leans back to the south so house
  // fronts show), show: the group to draw (every other map group is hidden), hide: meshes to hide }. Returns a canvas
  // w*px by d*px, ground x/z mapped linearly onto it.
  function snapTop(o) {
    initGL();
    const px = o.px || 20, tilt = o.tilt == null ? 0.4 : o.tilt, Wp = Math.round(o.w * px), Hp = Math.round(o.d * px);
    const cx = o.x0 + o.w / 2, cz = o.z0 + o.d / 2, ct = Math.cos(tilt), dist = 160;
    const cam = new THREE.OrthographicCamera(-o.w / 2, o.w / 2, o.d * ct / 2, -o.d * ct / 2, 1, 400);
    cam.position.set(cx, dist * ct, cz + dist * Math.sin(tilt)); cam.lookAt(cx, 0, cz); cam.updateMatrixWorld();
    // hide every other map and whatever the caller asks (people), push the fog away, light the whole village for shadows
    const vis = Object.values(maps).map((m) => [m.group, m.group.visible]); for (const m of Object.values(maps)) m.group.visible = m.group === o.show; const auto = o.show.matrixWorldAutoUpdate; o.show.matrixWorldAutoUpdate = true;
    const hid = (o.hide || []).filter((n) => n && n.visible); for (const n of hid) n.visible = false;
    const f = scene.fog, fog = f && { near: f.near, far: f.far, density: f.density }; if (f) { if (f.isFogExp2) f.density = 0; else { f.near = 1e4; f.far = 2e4; } }
    const sc = sun.shadow.camera, box = [sc.left, sc.right, sc.top, sc.bottom, sc.far], sp = sun.position.clone(), st = sun.target.position.clone();
    const dir = sun.userData.dir || [-14, 22, 10], k = 3;
    sc.left = -o.w * 0.62; sc.right = o.w * 0.62; sc.top = o.d * 0.75; sc.bottom = -o.d * 0.75; sc.far = 260; sc.updateProjectionMatrix();
    sun.target.position.set(cx, 0, cz); sun.position.set(cx + dir[0] * k, dir[1] * k, cz + dir[2] * k); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
    setHole(0); setHole(1);
    const old = renderer.getSize(new THREE.Vector2()), sm = renderer.shadowMap.autoUpdate;
    renderer.setSize(Wp, Hp, false); renderer.shadowMap.needsUpdate = true; renderer.shadowMap.autoUpdate = true;
    VGView.look(cam, sun); renderer.render(scene, cam);
    const cv = document.createElement("canvas"); cv.width = Wp; cv.height = Hp; cv.getContext("2d").drawImage(renderer.domElement, 0, 0, Wp, Hp);
    // put everything back
    renderer.setSize(old.x, old.y, false); renderer.shadowMap.autoUpdate = sm; renderer.shadowMap.needsUpdate = true;
    [sc.left, sc.right, sc.top, sc.bottom, sc.far] = box; sc.updateProjectionMatrix(); sun.position.copy(sp); sun.target.position.copy(st);
    if (f) { if (f.isFogExp2) f.density = fog.density; else { f.near = fog.near; f.far = fog.far; } }
    for (const n of hid) n.visible = true; for (const [g, v] of vis) g.visible = v; o.show.matrixWorldAutoUpdate = auto;
    return cv;
  }

  // ---------------------------------------------------------------- walkers
  // An entity walks on its map's grid. kind: "player" | "npc" | "animal"
  function makeEnt(o) {
    const e = { x: 0, z: 0, y: 0, vy: 0, vx: 0, vz: 0, r: 0.32, face: 0, ground: true, speed: 0, map: null, kind: "npc", mesh: null, c: null, ...o };
    if (e.look) { e.c = makeFigure(e, e.look); e.mesh = e.c.group; e.mesh.scale.setScalar(e.scale || 0.8); e.c.rig.userData.baseKids = [...e.c.rig.children]; }
    if (e.kind === "npc") e.br = Math.max(0.24, 0.54 * (e.scale || 0.8));          // the room their head, arms and robe take, wider than their feet (e.r)
    e.turn = e.face; e.spawnKey = (e.name || e.kind) + "@" + Math.round(e.x) + "," + Math.round(e.z) + (e.map ? "@" + e.map : "");          // who this is, wherever they wander
    if (e.mesh) { e.mesh.traverse((n) => { if (n.isMesh) n.castShadow = true; }); }
    if (e.map) place(e, e.map, e.x, e.z, e.face);
    ents.push(e);
    return e;
  }
  // a clay figure (GLB) when one is named and loaded, else a blocky character
  function makeFigure(e, look) {
    if (e.fig && typeof Figures !== "undefined" && Figures.ready(e.fig)) return Figures.character(e.fig, { height: Blocky.HEAD_TOP * (e.figH || 1.0), tint: e.tintFor ? e.tintFor(look) : e.tint, hero: e.kind === "player" });
    return Blocky.character(look);
  }
  function place(e, mapId, x, z, face) {
    const m = maps[mapId]; e.map = mapId; e.x = x; e.z = z; if (face != null) { e.face = face; e.turn = face; }
    e.y = gridFor(e).maxAt(x, z, e.r * 0.6); if (e.y > 50) e.y = 0; e.vy = 0;
    if (e.mesh) { m.group.add(e.mesh); e.mesh.position.set(x, e.y, z); e.mesh.rotation.y = e.turn; }
  }
  // swap a character's look (an outfit), keeping position; extra things on the old rig move across
  function setLook(e, look) {
    const old = e.mesh, oldRig = e.c && e.c.rig, base = oldRig && oldRig.userData.baseKids;
    e.look = look; e.c = makeFigure(e, look); e.mesh = e.c.group; e.mesh.scale.copy(old.scale);
    e.mesh.traverse((n) => { if (n.isMesh) n.castShadow = true; });
    if (oldRig && base) for (const k of [...oldRig.children]) if (!base.includes(k)) e.c.rig.add(k);
    e.c.rig.userData.baseKids = [...e.c.rig.children];
    if (old.parent) old.parent.add(e.mesh); if (old.parent) old.parent.remove(old);
    e.mesh.position.copy(old.position); e.mesh.rotation.y = old.rotation.y; e.c.turn = e.mesh.rotation.y;
  }
  function removeEnt(e) { const i = ents.indexOf(e); if (i >= 0) ents.splice(i, 1); if (e.blob && e.blob.parent) e.blob.parent.remove(e.blob); if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh); }
  const STEP = 0.34;
  // Move by (dx, dz) with sliding. Returns true if it moved at all.
  function moveEnt(e, dx, dz) {
    const g = gridFor(e);
    const can = (x, z) => {
      const top = g.maxAt(x, z, e.r);
      if (top > e.y + STEP) return false;
      if (e.kind !== "player" && top < e.y - STEP) return false;      // people and animals don't step off ledges
      if (e.noTag && g.tagAt(x, z) === e.noTag) return false;
      return !blockedByOthers(e, x, z);
    };
    let moved = false;
    if (dx && can(e.x + dx, e.z)) { e.x += dx; moved = true; }
    if (dz && can(e.x, e.z + dz)) { e.z += dz; moved = true; }
    return moved;
  }
  // fixed round things that block people but aren't props (Mary's door jar, a basket...): { map, x, z, r, on() }
  const solids = [];
  function addSolid(o) { const i = o.id ? solids.findIndex((x) => x.id === o.id) : -1; if (i >= 0) solids[i] = o; else solids.push(o); return o; }
  // really there: on this map and not hidden by a scene. People too far away to be drawn (_culled) still count, or they
  // walk through each other out of sight and come into view overlapping (Bobby's screenshot, 2026-12-28)
  const present = (e, o) => o !== e && o.map === e.map && !o.ghost && o.mesh && (o.mesh.visible || o._culled);
  // how close two of them may stand: villagers keep the width of their bodies, everyone else the width of their feet
  const apart = (e, o) => (e.kind === "npc" ? e.br : e.r) + (e.kind === "npc" && o.kind === "npc" ? o.br : o.r);
  // the ground a fixed thing stands on: the lowest open spot right around it
  function footOf(o) { const g = maps[o.map].grid; let m = 1e9; for (let a = 0; a < 8; a++) m = Math.min(m, g.at(o.x + Math.cos(a * 0.785) * (o.r + 0.3), o.z + Math.sin(a * 0.785) * (o.r + 0.3))); return m > 50 ? 1e9 : m; }
  // Asked for every step of every walker, so things out of reach are passed over first, before anything is worked out.
  function blockedByOthers(e, x, z) {
    if (e.ghost) return false;
    const hits = (o, min) => { const d = Math.hypot(o.x - x, o.z - z); return d < min && d < Math.hypot(o.x - e.x, o.z - e.z); };    // only block moves that get closer
    for (const o of solids) {
      const min = e.r + o.r, dx = o.x - x, dz = o.z - z;
      if (dx >= min || dx <= -min || dz >= min || dz <= -min || o.map !== e.map || (o.on && !o.on())) continue;
      if (e.kind === "player" && e.y > 2.3) { if (o.gy === undefined) o.gy = footOf(o); if (e.y > o.gy + 2.3) continue; }          // she is up on a roof or terrace, it stands down below
      if (hits(o, min)) return true;
    }
    for (const o of props) {
      const min = e.r + o.r, dx = o.x - x, dz = o.z - z;
      if (dx >= min || dx <= -min || dz >= min || dz <= -min || o.map !== e.map || o.state !== "rest" || e.y > o.y + 1.9) continue;
      if (hits(o, min)) return true;
    }
    for (const o of ents) {
      const min = apart(e, o), dx = o.x - x, dz = o.z - z;
      if (dx >= min || dx <= -min || dz >= min || dz <= -min || !present(e, o) || Math.abs(e.y - o.y) > 1.9) continue;
      if (hits(o, min)) return true;
    }
    return false;
  }
  function gravity(e, dt) {
    const g = gridFor(e), under = g.maxAt(e.x, e.z, e.r * 0.55);
    const ground = under > 50 ? e.y : under;
    // walking down stairs or a slope: a small drop under someone on the ground is a step down, not a fall
    // (a fall for one frame flashed the arms-up jump pose on every stair, Bobby's report 2026-12-11)
    if (e.ground && e.vy <= 0 && e.y > ground + 0.01 && e.y - ground <= STEP + 0.05) { e.y = Math.max(ground, lerp(e.y, ground, Math.min(1, dt * 22)) - 3 * dt); e.airT = 0; return; }
    if (e.y > ground + 0.01 || e.vy > 0) {
      e.vy -= 22 * (e.vy < 0 && e.fallMul ? e.fallMul : 1) * dt; e.y += e.vy * dt;
      e.airT = (e.airT || 0) + dt;
      if (e.y <= ground) { e.airT = 0; const v = e.vy; e.y = ground; e.vy = 0; if (!e.ground) { e.ground = true; if (e.onLand) e.onLand(-v); if (e.c) e.c.squash = Math.min(1, -v * 0.08); } }
      else e.ground = false;
    } else { e.y = lerp(e.y, ground, Math.min(1, dt * 18)); e.ground = true; e.airT = 0; }
  }
  // ---------------------------------------------------------------- navigation: villagers and animals plan a path on the height grid
  // A cell is open if a person of radius r fits there (nothing within r rises more than a step above its floor).
  // Moving between cells must stay within a step up AND down (people don't jump off ledges). Paths are smoothed by line of sight.
  const NAV = { budget: 1, used: 0 };
  // The standing height of a cell for someone of e's size, or 1e9 where they can't stand. This part never changes while
  // the village stands still, so each cell is worked out once and kept: planning one path used to work out thousands of
  // cells from scratch, a pause of up to 50 ms each time a goat or a villager set off (Bobby's stutter, 2026-12-27).
  function navHeights(g, e) {
    const c = g.nav, key = e.r + "|" + (e.noTag || 0); if (c.done !== c.ver) { c.open.clear(); c.done = c.ver; }
    let a = c.open.get(key); if (!a) c.open.set(key, (a = new Float32Array(g.W * g.D).fill(NaN)));
    return a;
  }
  function navHeight(g, e, hs, i, j) {
    const k = j * g.W + i; let h = hs[k]; if (h === h) return h;
    const cx = g.x0 + (i + 0.5) * g.cell, cz = g.z0 + (j + 0.5) * g.cell; h = g.at(cx, cz);
    if (h > 50 || (e.noTag && g.tagAt(cx, cz) === e.noTag) || g.maxAt(cx, cz, e.r + 0.04) > h + STEP) h = 1e9;
    return (hs[k] = h);
  }
  // the round blockers standing in the way right now (signs, jars, things set down), once per plan instead of once per cell
  function navBlockers(e) {
    const l = [];
    for (const o of solids) if (o.map === e.map && o.nav !== false && (!o.on || o.on())) l.push(o);
    for (const o of props) if (o.map === e.map && o.state === "rest") l.push(o);
    return l;
  }
  // round blockers (signs, the cistern, a jar by a door) aren't on the height grid, so paths check them too:
  // a villager heading for the well used to plan straight through the well sign and stand stuck against it
  // (Bobby, 2026-12-19)
  function solidNear(e, x, z, pad) {
    for (const o of solids) { if (o.map !== e.map || o.nav === false || (o.on && !o.on())) continue; if (Math.hypot(o.x - x, o.z - z) < o.r + e.r + pad) return true; }
    for (const o of props) { if (o.map !== e.map || o.state !== "rest") continue; if (Math.hypot(o.x - x, o.z - z) < o.r + e.r + pad) return true; }
    return false;
  }
  // can e walk in a straight line from (ax,az) to (bx,bz)? samples every 0.2
  function navClear(e, ax, az, bx, bz, list) {
    const g = maps[e.map].grid, d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 0.2));
    let y = g.maxAt(ax, az, e.r * 0.55); if (y > 50) return false;
    // only blockers that the line passes close to matter
    const dd = d * d || 1, near = (list || navBlockers(e)).filter((o) => { const u = clamp(((o.x - ax) * (bx - ax) + (o.z - az) * (bz - az)) / dd, 0, 1); return Math.hypot(ax + (bx - ax) * u - o.x, az + (bz - az) * u - o.z) < o.r + e.r; });
    for (let k = 1; k <= n; k++) {
      const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, top = g.maxAt(x, z, e.r);
      if (top > y + STEP || top < y - STEP) return false;
      if (e.noTag && g.tagAt(x, z) === e.noTag) return false;
      for (const o of near) if (Math.hypot(o.x - x, o.z - z) < o.r + e.r) return false;
      y = g.maxAt(x, z, e.r * 0.55);
    }
    return true;
  }
  function findPath(e, tx, tz) {
    const g = maps[e.map].grid, W = g.W, D = g.D, cs = g.cell;
    const ci = (x) => Math.floor((x - g.x0) / cs), cj = (z) => Math.floor((z - g.z0) / cs);
    let si = ci(e.x), sj = cj(e.z), gi = ci(tx), gj = cj(tz);
    if (si < 0 || sj < 0 || si >= W || sj >= D || gi < 0 || gj < 0 || gi >= W || gj >= D) return null;
    const N = W * D, hs = navHeights(g, e), list = navBlockers(e);
    // working arrays are kept and reused; a cell belongs to this plan only when its stamp matches
    const w = g.nav.work || (g.nav.work = { n: 0, gs: new Float32Array(N), from: new Int32Array(N), seen: new Uint32Array(N), closed: new Uint32Array(N), block: new Uint32Array(N) });
    const run = ++w.n, gs = w.gs, from = w.from, seen = w.seen, closed = w.closed, block = w.block;
    for (const o of list) {
      const R = o.r + e.r + 0.04, i0 = Math.max(0, ci(o.x - R)), i1 = Math.min(W - 1, ci(o.x + R)), j0 = Math.max(0, cj(o.z - R)), j1 = Math.min(D - 1, cj(o.z + R));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (Math.hypot(o.x - (g.x0 + (i + 0.5) * cs), o.z - (g.z0 + (j + 0.5) * cs)) < R) block[j * W + i] = run;
    }
    const s = sj * W + si; let sh = null;
    const hAt = (i, j) => { const k = j * W + i; return k === s && sh != null ? sh : block[k] === run ? 1e9 : navHeight(g, e, hs, i, j); };
    // goal blocked (a target inside a wall): use the nearest open cell within 1.5 m
    if (hAt(gi, gj) > 1e8) {
      let best = null, bd = 1e9;
      for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) { const i = gi + di, j = gj + dj; if (i < 0 || j < 0 || i >= W || j >= D) continue; if (hAt(i, j) < 1e8 && di * di + dj * dj < bd) { bd = di * di + dj * dj; best = [i, j]; } }
      if (!best) return null; [gi, gj] = best;
    }
    const heap = [], push = (k, f) => { heap.push([f, k]); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = c * 2 + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top; };
    const hEst = (i, j) => { const dx = Math.abs(i - gi), dz = Math.abs(j - gj); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    const goal = gj * W + gi;
    // start may sit in a tight spot (leaning on a wall): treat it as open at the current height
    sh = Math.min(hAt(si, sj), e.y);
    gs[s] = 0; from[s] = -1; seen[s] = run; push(s, hEst(si, sj));
    const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    let n = 0, found = false;
    while (heap.length && n < 9000) {
      const [, k] = pop(); if (closed[k] === run) continue; closed[k] = run; n++;
      if (k === goal) { found = true; break; }
      const i = k % W, j = (k / W) | 0, h0 = hAt(i, j);
      for (const [di, dj, c] of DIRS) {
        const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= W || b >= D) continue;
        const kk = b * W + a; if (closed[kk] === run) continue;
        const h1 = hAt(a, b); if (h1 > 1e8 || Math.abs(h1 - h0) > STEP) continue;
        if (di && dj && (hAt(i + di, j) > 1e8 || hAt(i, j + dj) > 1e8)) continue;     // no cutting corners
        const ng = gs[k] + c + Math.abs(h1 - h0) * 2;
        if (seen[kk] !== run || ng < gs[kk]) { seen[kk] = run; gs[kk] = ng; from[kk] = k; push(kk, ng + hEst(a, b)); }
      }
    }
    if (!found) return null;
    let pts = [], k = goal;
    while (k !== -1 && k !== s) { pts.push([g.x0 + (k % W + 0.5) * cs, g.z0 + (((k / W) | 0) + 0.5) * cs]); k = from[k]; }
    pts.reverse();
    if (pts.length) pts[pts.length - 1] = navClear(e, pts[pts.length - 1][0], pts[pts.length - 1][1], tx, tz, list) ? [tx, tz] : pts[pts.length - 1];
    // string-pull: skip waypoints we can see past
    const out = []; let ax = e.x, az = e.z, idx = 0;
    while (idx < pts.length) {
      let far = idx;
      for (let q = Math.min(pts.length - 1, idx + 24); q > idx; q--) if (navClear(e, ax, az, pts[q][0], pts[q][1], list)) { far = q; break; }
      out.push(pts[far]); ax = pts[far][0]; az = pts[far][1]; idx = far + 1;
    }
    return out.length ? out : [[tx, tz]];          // start and goal in the same cell: just head for the target
  }
  // Walk an NPC toward a point, around walls, signs, wells and people. Returns true when there.
  function steer(e, tx, tz, dt, speed = 1.6) {
    const d0 = Math.hypot(tx - e.x, tz - e.z);
    if (d0 < 0.18) { e.speed = 0; e.nav = null; return true; }
    let nav = e.nav;
    if (!nav || Math.hypot(nav.tx - tx, nav.tz - tz) > 0.3 || nav.map !== e.map) nav = e.nav = { tx, tz, map: e.map, pts: null, i: 0, tried: false, retry: 0 };
    // plan only when the straight line is blocked; a few plans per frame at most
    if (!nav.pts && !nav.tried) {
      if (navClear(e, e.x, e.z, tx, tz)) { nav.pts = [[tx, tz]]; nav.tried = true; }
      else if (NAV.used < NAV.budget) { NAV.used++; nav.tried = true; nav.pts = findPath(e, tx, tz); if (!nav.pts) { nav.fail = true; nav.pts = [[tx, tz]]; } }
    }
    let wx = tx, wz = tz;
    if (nav.pts && !nav.pts.length) nav.pts = [[tx, tz]];
    if (nav.pts) {
      if (nav.i >= nav.pts.length) nav.i = nav.pts.length - 1;
      while (nav.i < nav.pts.length - 1 && Math.hypot(nav.pts[nav.i][0] - e.x, nav.pts[nav.i][1] - e.z) < 0.3) nav.i++;
      [wx, wz] = nav.pts[nav.i];
      // the plan ended short of a target nobody can stand on (inside a wall): close enough
      if (nav.i === nav.pts.length - 1 && (wx !== tx || wz !== tz) && Math.hypot(wx - e.x, wz - e.z) < 0.25) { e.speed = 0; e.nav = null; return true; }
    }
    const dx = wx - e.x, dz = wz - e.z, d = Math.max(1e-4, Math.hypot(dx, dz));
    let ux = dx / d, uz = dz / d;
    // Looking ahead (Bobby, 2026-12-28: villagers walked into each other). For everyone near, work out how close the two
    // will pass in the next couple of seconds if both carry on. Too close: step aside early. People meeting head on both
    // keep right; someone catching up slows down and walks behind; where paths cross, one of the two lets the other by.
    let ax = 0, az = 0, pace = 1;
    const mx = ux * speed, mz = uz * speed, me = e.kind === "npc";
    for (const o of ents) {
      const ox = o.x - e.x, oz = o.z - e.z;
      if (ox > 3.4 || ox < -3.4 || oz > 3.4 || oz < -3.4 || !present(e, o)) continue;
      const od = Math.hypot(ox, oz), need = apart(e, o) + 0.16; if (od < 1e-4) continue;
      const ahead = (ox * ux + oz * uz) / od;
      // someone standing right where this one is headed: near enough, so nobody jostles for a spot
      if (!(o.speed > 0) && d0 < need + 0.25 && Math.hypot(o.x - tx, o.z - tz) < need) { e.speed = 0; e.nav = null; return true; }
      if (ahead < -0.1) continue;
      const moving = o.speed > 0, vx = !moving ? 0 : o === player ? o.vx || 0 : o.hx != null ? o.hx * o.speed : 0, vz = !moving ? 0 : o === player ? o.vz || 0 : o.hz != null ? o.hz * o.speed : 0;
      const along = moving ? (vx * ux + vz * uz) / (Math.hypot(vx, vz) || 1) : 0;
      // walking the same way: hang back while they are close in front
      if (me && along > 0.6 && ahead > 0.45 && od < need + 0.9 && Math.hypot(vx, vz) > speed * 0.6) { pace = Math.min(pace, od < need + 0.3 ? 0.45 : 0.75); if (od > need) continue; }
      const rx = vx - mx, rz = vz - mz, rr = rx * rx + rz * rz, t = rr > 0.01 ? clamp(-(ox * rx + oz * rz) / rr, 0, 2) : 0;
      const px = ox + rx * t, pz = oz + rz * t, miss = Math.hypot(px, pz); if (miss > need && od > need) continue;
      const w = Math.max((1 - t / 2.2) * (1 - miss / (need * 1.15)), od < need ? 1 - od / need + 0.3 : 0) * 1.5;
      // which side: right when meeting head on, otherwise away from where the other will be
      const cross = px * uz - pz * ux, side = along < -0.5 && Math.abs(cross) < need ? 1 : Math.abs(cross) < 0.08 ? (e.side || 1) : cross > 0 ? 1 : -1;
      ax -= uz * side * w; az += ux * side * w;
      if (od < need) { ax -= ox / od * 0.5; az -= oz / od * 0.5; }
      if (me && moving && o.kind === "npc" && Math.abs(along) <= 0.6 && t > 0.05 && e.seed > o.seed) pace = Math.min(pace, 0.4);
    }
    if (ax || az) { ux += ax; uz += az; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; }
    // a smoothed heading, so nudges from passers-by and waypoint changes turn people gradually instead of flipping them
    if (e.hx == null || !(e.speed > 0)) { e.hx = ux; e.hz = uz; }
    else { const k = Math.min(1, dt * 6); e.hx += (ux - e.hx) * k; e.hz += (uz - e.hz) * k; const hl = Math.hypot(e.hx, e.hz); if (hl > 0.2) { ux = e.hx / hl; uz = e.hz / hl; } else { e.hx = ux; e.hz = uz; } }
    // the pace changes gently too
    e.pace = (e.pace == null ? 1 : e.pace) + (pace - (e.pace == null ? 1 : e.pace)) * Math.min(1, dt * 5); speed *= e.pace;
    const s = Math.min(d0, speed * dt);
    let ok = moveEnt(e, ux * s, uz * s);
    // nudged a few centimetres into a corner by passers-by: every step would count as blocked, so ease back out first
    if (!ok && e.stuck > 0.4 && freeCorner(e, dt)) { e.nav = null; return false; }
    if (!ok) {
      e.stuck = (e.stuck || 0) + dt;
      const side = e.side || (e.side = 1);
      ok = moveEnt(e, -uz * side * s, ux * side * s);
      if (e.stuck > 1.2) { e.side = -side; e.stuck = 0.6; nav.retry++; if (nav.retry < 3 && !nav.fail) { nav.pts = null; nav.tried = false; nav.i = 0; } }
    } else e.stuck = Math.max(0, (e.stuck || 0) - dt * 2);
    if (ok) e.turn = Math.atan2(ux, uz);
    e.speed = ok ? speed : 0;
    return false;
  }
  function freeCorner(e, dt) {
    const g = gridFor(e); if (g.maxAt(e.x, e.z, e.r) <= e.y + STEP) return false;
    for (let R = 0.05; R <= 0.35; R += 0.05) for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, x = e.x + Math.cos(a) * R, z = e.z + Math.sin(a) * R, top = g.maxAt(x, z, e.r);
      if (top > e.y + STEP || top < e.y - STEP) continue;
      const s = Math.min(R, dt * 0.8); e.x += Math.cos(a) * s; e.z += Math.sin(a) * s; return true;
    }
    return false;
  }
  function faceTo(e, x, z) { e.turn = Math.atan2(x - e.x, z - e.z); }
  function angDiff(a, b) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }

  // ---------------------------------------------------------------- dialogue: bubbles above heads, narration box at the bottom
  let talkQ = null;             // { lines, i, done, who }
  let clickAct = false;         // a mouse click on the open dialogue this frame
  let typeT = 0, typeFull = "", typeShown = 0;
  function verseText(ref) { try { return Bible.verse(ref); } catch (e) { return ""; } }
  function voice(l) {
    try {
      if (typeof Narration === "undefined") return;
      Narration.stop();
      if (!l || !l.ref || l.text || Settings.get("voiceLines") === "off") return;
      Narration.verse(Bible.current().id, l.ref);
    } catch (e) { /* narration is optional */ }
  }
  // lines: [{ who, text } | { who, ref } | { ref } (narration) | { do: fn }]; speaker: entity for the bubble
  function drainSay() { if (!talkQ && !flashOpen && !resultOpen && !hourOpen && sayQ.length) say(...sayQ.shift()); }
  const sayQ = [];               // a conversation asked for while another is open waits its turn
  function say(lines, done, opt = {}) {
    if (typeof lines === "string") lines = [{ text: lines }];
    if (talkQ || flashOpen || resultOpen || hourOpen) { sayQ.push([lines, done, opt]); return; }
    // everyday talk with a villager (Bobby, 2026-12-19): Mary can keep walking, the talk button shows the next
    // line and walking away ends it. Scripture, narration, scenes and anything asked while Mary is held still lock.
    const free = opt.free !== false && !lock && !cine && !opt.narrate && lines.every((l) => !l.ref && !l.box && (!l.text || l.who));
    const npc = free ? Object.values(opt.speakers || {}).find((e) => e && e !== player && e.x != null) : null;
    talkQ = { lines, i: -1, done, speakers: opt.speakers || {}, narrate: opt.narrate, free, npc, npcWas: npc && npc.talking };
    if (npc) npc.talking = true;                  // whoever Mary talks with stays put for the talk
    try { if (typeof Narration !== "undefined" && Narration.prefetch) { const id = Bible.current().id; for (const l of lines) if (l && l.ref && !l.text) Narration.prefetch(id, l.ref); } } catch (e) { /* optional */ }
    if (!talkQ.free) lock++;
    nextLine();
  }
  function endFreeTalk(q) {       // walked away: the rest of the talk is skipped, but what it does still happens
    for (let i = q.i + 1; i < q.lines.length; i++) if (q.lines[i].do) q.lines[i].do();
    q.i = q.lines.length - 1; nextLine();
  }
  function nextLine() {
    const q = talkQ; if (!q) return;
    q.i++;
    while (q.i < q.lines.length && q.lines[q.i].do && !q.lines[q.i].text && !q.lines[q.i].ref) { q.lines[q.i].do(); q.i++; }
    if (q.i >= q.lines.length) {
      ui.bubble.hidden = true; ui.narr.hidden = true; talkQ = null; if (!q.free) lock = Math.max(0, lock - 1);
      if (q.npc) q.npc.talking = q.npcWas;
      try { if (typeof Narration !== "undefined") Narration.stop(); } catch (e) { /* */ }
      Input.clear();
      if (q.done) q.done();
      drainSay();
      return;
    }
    const l = q.lines[q.i];
    if (l.do) l.do();
    const text = l.text || (l.ref ? verseText(l.ref) : "");
    const sp = l.who && (q.speakers[l.who] || findByName(l.who));
    q.cur = { l, sp };
    typeFull = text; typeShown = 0; typeT = 0;
    if (sp && !q.narrate && !l.box) {
      ui.narr.hidden = true; ui.bubble.hidden = false;
      ui.bubble.classList.toggle("scripture", !!l.ref); ui.bubble.classList.toggle("coin", !l.ref);
      ui.bubble.querySelector(".more").textContent = l.ref ? "▼" : `${Input.glyph("act")} ${q.i < q.lines.length - 1 ? "next" : "OK"}`;
      ui.bName.textContent = l.who; ui.bRef.textContent = l.ref || "";
      ui.bText.textContent = "";
    } else {
      ui.bubble.hidden = true; ui.narr.hidden = false;
      ui.nRef.textContent = l.ref || ""; ui.nWho.textContent = l.who || "";
      ui.nText.textContent = "";
    }
    voice(l);
    // a villager (or Mary) speaking: one soft hum for the line instead of typing blips; Scripture stays silent
    const who = !l.ref && sp && sp.x != null ? sp : null;
    hummed = !!(who && typeof VGSound !== "undefined" && VGSound.on);
    if (hummed) VGSound.say(who, { pitch: VGSound.pitchFor(who), n: Math.min(4, 1 + Math.floor(typeFull.split(" ").length / 6)), ask: /\?\W*$/.test(typeFull) }, true);
    else Sound.sfx("talk");
  }
  let hummed = false;
  function talkUpdate(dt) {
    const q = talkQ; if (!q) return;
    const speed = { slow: 30, normal: 55, fast: 110 }[(typeof Settings !== "undefined" && Settings.get("textSpeed")) || "normal"] || 55;
    if (typeShown < typeFull.length) {
      typeT += dt * speed; const n = Math.min(typeFull.length, Math.floor(typeT));
      if (n !== typeShown) { typeShown = n; (ui.bubble.hidden ? ui.nText : ui.bText).textContent = typeFull.slice(0, n); if (n % 4 === 0 && !hummed) Sound.sfx("talk"); }
    }
    if (q.cur && q.cur.sp && !ui.bubble.hidden) bubbleAt(ui.bubble, q.cur.sp, 0.35);
    if (q.free && q.npc && (q.npc.map !== player.map || Math.hypot(q.npc.x - player.x, q.npc.z - player.z) > 3.5)) { endFreeTalk(q); return; }
    if (Input.pressed("act") || (!q.free && Input.pressed("hop")) || clickAct) {
      if (typeShown < typeFull.length) { typeShown = typeFull.length; typeT = 1e9; (ui.bubble.hidden ? ui.nText : ui.bText).textContent = typeFull; }
      else nextLine();
      if (Input.rumble) Input.rumble("tick");
    }
  }
  function findByName(n) { return n === "player" || (player && n === player.name) ? player : ents.find((e) => e.name === n && e.map === (player && player.map)); }
  const v3 = new THREE.Vector3();
  // the stage's size, kept up to date by an observer: asking the page for it every frame, just after moving a label,
  // made the browser lay the page out again in the middle of the frame
  const stage = { W: 0, H: 0, ro: null };
  function stageSize() {
    if (!ui) return { W: 960, H: 540 };
    if (!stage.ro && window.ResizeObserver) { stage.ro = new ResizeObserver(() => { if (ui.screen.offsetWidth) { stage.W = ui.screen.offsetWidth; stage.H = ui.screen.offsetHeight; } }); stage.ro.observe(ui.screen); }
    if (!stage.W || !stage.H || !stage.ro) { stage.W = ui.screen.offsetWidth || 960; stage.H = ui.screen.offsetHeight || 540; }
    return stage;
  }
  // The stage takes the screen's own shape (title.js), from 4:3 to 2.4:1. Every view was framed for 16:9: on a wider screen
  // it keeps its height and shows more at the sides, on a squarer one it keeps its width and shows more above and below.
  const WIDE = 16 / 9, aspect = () => { const { W, H } = stageSize(); return W / H; };
  // how much more of the ground lies beside the 16:9 view (1 = none)
  const spread = () => Math.max(1, aspect() / WIDE);
  function fitLens(cam) {
    const a = aspect(), u = cam.userData; if (u.aspect === a) return;
    if (!u.fov) u.fov = cam.fov;
    u.aspect = cam.aspect = a; cam.fov = Math.atan(Math.tan(u.fov * Math.PI / 360) * Math.max(1, WIDE / a)) * 360 / Math.PI; cam.updateProjectionMatrix();
  }
  // a mini game lays its HUD out in a 16:9 frame in the middle of the stage: a fitted lens's picture (-1..1) to that frame's (-1..1)
  function toFrame(v) { const { W, H } = stageSize(); v.x *= W / 960; v.y *= H / 540; return v; }
  function toScreen(x, y, z) {
    v3.set(x, y, z).project(camera);
    const { W, H } = stageSize();
    return { x: (v3.x * 0.5 + 0.5) * W, y: (-v3.y * 0.5 + 0.5) * H, behind: v3.z > 1 };
  }
  function headY(e) { return e.y + (e.mesh ? Blocky.HEAD_TOP * e.mesh.scale.y : 1.4); }
  function bubbleAt(el, e, extra = 0.25) {
    // the whole bubble stays on screen (960 x 540 stage), whatever its size; the tail still points at the speaker
    // (asking the page for a bubble's size every frame made it lay everything out again, so the size is kept until the words change)
    const { W: SW, H: SH } = stageSize(), p = toScreen(e.x, headY(e) + extra, e.z), k = SW + "|" + SH + "|" + el.className + "|" + el.textContent;
    let b = el._box; if (!b || b.k !== k || !b.w) b = el._box = { k, w: el.offsetWidth, h: el.offsetHeight, x: null };
    const w = b.w || 200, h = b.h || 60, m = 10;
    const x = clamp(p.x, m + w / 2, SW - m - w / 2), y = clamp(p.y, m + h, SH - m);
    if (b.x != null && Math.abs(b.x - x) < 0.05 && Math.abs(b.y - y) < 0.05 && Math.abs(b.p - p.x) < 0.05) return;
    b.x = x; b.y = y; b.p = p.x;
    el.style.left = x + "px"; el.style.top = y + "px";
    el.style.setProperty("--tail", clamp(p.x - x, -w / 2 + 22, w / 2 - 22) + "px");
  }
  // little ambient bubbles ("Shalom!") that pop over people without stopping anyone
  const pops = [];
  function pop(e, text, secs = 2.2) {
    if (talkQ || pops.some((p) => p.e === e)) return;
    const el = document.createElement("div"); el.className = "vg-bubble small"; el.textContent = text;
    ui.screen.insertBefore(el, ui.fade); pops.push({ e, el, t: secs });
    if (typeof VGSound !== "undefined" && e !== player && e.kind === "npc") VGSound.say(e, { pitch: VGSound.pitchFor(e), n: 1 + (text.length > 10 ? 1 : 0) });
  }
  function popsUpdate(dt) {
    for (const p of pops) { p.t -= dt; if (talkQ && p.t > 0.25) p.t = 0.25;          // a greeting gets out of the way once a conversation starts
      if (p.e.map !== cur.id || p.t <= 0) p.dead = true; else bubbleAt(p.el, p.e, 0.2); p.el.style.opacity = Math.min(1, p.t * 3); }
    for (const p of pops.filter((q) => q.dead)) { p.el.remove(); pops.splice(pops.indexOf(p), 1); }
  }

  let flashT = 0;
  // Chapter title card (Bobby's pick, "A: Storybook ribbon"): the scene waits behind a warm dark veil, a parchment
  // ribbon unrolls, the title's letters drop in one by one, an olive sprig draws itself, then the ribbon rolls up and
  // the veil opens like an iris onto the village. Any key, click or tap hurries it along. Resolves when the scene shows.
  function titleCard(o = {}) {
    const el = document.createElement("div"); el.className = "vg-tc";
    el.innerHTML = `<div class="tc-veil"></div><div class="tc-iris"></div><div class="tc-rib"><svg class="tc-band" viewBox="0 0 900 250" aria-hidden="true"><path d="M60 40 L840 40 L870 125 L840 210 L60 210 L30 125 Z" fill="#5a3a22"/><path d="M70 50 L830 50 L856 125 L830 200 L70 200 L44 125 Z" fill="#f4e4c0"/><path d="M70 50 L830 50 L856 125 L830 200 L70 200 L44 125 Z" fill="none" stroke="#c89a58" stroke-width="3" stroke-dasharray="2 8"/></svg>
      <div class="tc-in"><div class="tc-kick"></div><h2></h2><svg class="tc-sprig" width="280" height="26" viewBox="0 0 360 34" aria-hidden="true"><path d="M10 17 C90 4 150 30 180 17 C210 4 270 30 350 17" fill="none" stroke="#6a8a3a" stroke-width="3" stroke-linecap="round" stroke-dasharray="420" stroke-dashoffset="420"/></svg><div class="tc-sub"></div></div></div>`;
    el.querySelector(".tc-kick").textContent = o.kicker || "";
    el.querySelector(".tc-sub").textContent = o.sub || "";
    const h = el.querySelector("h2"), letters = [];
    for (const ch of o.title || "") { const sp = document.createElement("span"); if (ch === " ") sp.style.width = "0.32em"; else { sp.textContent = ch; letters.push(sp); } h.append(sp); }
    ui.screen.insertBefore(el, ui.fade);
    const anims = [], A = (node, kf, opt) => { if (node.animate) anims.push(node.animate(kf, { fill: "both", ...opt })); };
    el._anims = anims;
    const rib = el.querySelector(".tc-rib"), veil = el.querySelector(".tc-veil"), sprig = el.querySelector(".tc-sprig path");
    // keyframe easings (an easing on the whole animation would bend the hold times too)
    const IN = "cubic-bezier(.2,.9,.25,1)", OUT = "ease-in";
    const fadeIO = [{ opacity: 0, offset: 0, easing: "ease-out" }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.85, easing: OUT }, { opacity: 0, offset: 1 }];
    A(rib, [{ transform: "scaleX(0)", easing: IN }, { transform: "scaleX(1)", offset: 0.2 }, { transform: "scaleX(1)", offset: 0.84, easing: OUT }, { transform: "scaleX(0)" }], { duration: 3800, delay: 200 });
    letters.forEach((sp, i) => A(sp, [{ opacity: 0, transform: "translateY(-36px) rotate(-8deg)", easing: "cubic-bezier(.3,1.5,.5,1)" }, { opacity: 1, transform: "none", offset: 0.17 }, { opacity: 1, transform: "none", offset: 0.88, easing: OUT }, { opacity: 0, transform: "translateY(8px)" }], { duration: 2900 - i * 55, delay: 700 + i * 55 }));
    A(el.querySelector(".tc-kick"), fadeIO, { duration: 2300, delay: 1200 });
    A(el.querySelector(".tc-sub"), fadeIO, { duration: 2100, delay: 1400 });
    A(sprig, [{ strokeDashoffset: 420, easing: "ease-in-out" }, { strokeDashoffset: 0, offset: 0.45 }, { strokeDashoffset: 0, offset: 0.85, easing: OUT }, { strokeDashoffset: 420 }], { duration: 1900, delay: 1600 });
    // the veil gives way to an iris that opens from the middle onto the village
    A(veil, [{ opacity: 1 }, { opacity: 0 }], { duration: 120, delay: 3900 });
    const iris = el.querySelector(".tc-iris");
    A(iris, [{ width: "0px", height: "0px", opacity: 1, easing: "cubic-bezier(.5,0,.75,.4)" }, { width: "1400px", height: "1400px", opacity: 1 }], { duration: 1200, delay: 3900 });
    setTimeout(() => { try { Sound.sfx("chime"); } catch (e) {} }, 350);
    lock++;
    return new Promise((res) => {
      let over = false;
      const end = () => { if (over) return; over = true; lock = Math.max(0, lock - 1); el.remove(); document.removeEventListener("keydown", hurry, true); res(); };
      // a press plays the rest quickly (the veil still opens, so the change is never a jump cut)
      const hurry = () => { for (const a of anims) a.playbackRate = 4; };
      document.addEventListener("keydown", hurry, true); el.addEventListener("pointerdown", hurry);
      const last = anims[anims.length - 1];
      if (last && last.finished) last.finished.then(end, end); else setTimeout(end, 5000);
      setTimeout(end, o.maxMs || 9000);          // never left on screen
    });
  }
  // Hints and finds stay on screen until the player closes them (Bobby, 2026-12-19: time to read everything).
  // They wait their turn behind conversations, notes and the hour ribbon, and hold Mary still while showing.
  const flashQ = [], flashLow = new Set(); let flashOpen = false, flashAt = 0;
  // Bobby's pick (idea 2, 2026-12-19): everyday hints no longer stop Mary. They float over her head as a thought
  // (see thinkUpdate) and go into the 📜 Notes tab. Only an item moment (low === true) or a line that quotes
  // Scripture still waits for a press here.
  const SCRIPTURE_REF = /\b[1-3]?\s?[A-Z][a-z]+ \d+:\d+/;
  function flash(msg, low) {
    if (msg && low !== true && !SCRIPTURE_REF.test(msg)) { thinkPush(msg); return; }
    if (!msg || (flashOpen && ui.flash.dataset.msg === msg) || flashQ.includes(msg)) return;
    flashQ.push(msg); if (low) flashLow.add(msg);
  }
  function flashUpdate() {
    if (resultOpen) { resultUpdate(); return; }
    if (flashOpen) { if ((Input.pressed("act") || Input.pressed("hop") || clickAct) && performance.now() - flashAt > 400) { closeFlash(); if (Input.rumble) Input.rumble("tick"); } return; }
    if (!flashQ.length || talkQ || noteOpen || lock || hourOpen) return;
    const msg = flashQ.shift(); flashOpen = true; lock++; noteLog(msg);
    ui.flash.dataset.msg = msg; ui.flash.textContent = msg; ui.flash.classList.toggle("low", flashLow.delete(msg));
    const k = document.createElement("span"); k.className = "fk"; k.textContent = `${Input.glyph("act")} OK`; ui.flash.append(k);
    ui.flash.classList.add("on"); flashAt = performance.now(); Input.clear();
  }
  const thinkQ = [], notesLog = []; let think = null;
  function noteLog(msg) { if (notesLog[0] && notesLog[0].msg === msg) return; notesLog.unshift({ msg, area: areaName, at: Date.now() }); if (notesLog.length > 20) notesLog.pop(); }
  function thinkPush(msg) { if ((think && think.msg === msg && !think.out) || thinkQ.includes(msg)) return; thinkQ.push(msg); }
  // who a hint is about: a villager on this map whose name it mentions ("the sweeper near the well"), nearest first
  function hintAbout(msg) {
    const low = msg.toLowerCase(); let best = null, bd = 1e9;
    for (const e of ents) {
      if (e === player || e.kind !== "npc" || !e.name || e.map !== player.map) continue;
      const n = e.name.toLowerCase(); if (n.length < 4 || !low.includes(n)) continue;
      const d = Math.hypot(e.x - player.x, e.z - player.z); if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  function thinkUpdate(dt) {
    if (!player || !ui) return;
    if (!ui.think || !ui.think.isConnected) {
      ui.think = document.createElement("div"); ui.think.className = "vg-think";
      ui.think.innerHTML = '<span class="ic">💭</span><span class="tx"></span><i class="d1"></i><i class="d2"></i>';
      ui.glint = document.createElement("div"); ui.glint.className = "vg-glint";
      ui.screen.insertBefore(ui.think, ui.fade); ui.screen.insertBefore(ui.glint, ui.fade);
    }
    const hold = !!(talkQ || askOpen || flashOpen || resultOpen || hourOpen || noteOpen || moment || cine);
    if (!think && thinkQ.length && !hold) {
      const msg = thinkQ.shift(), words = msg.split(/\s+/).length;
      ui.think.querySelector(".tx").textContent = msg;
      // time to read (about 3 words a second, never under 6 s); it stays while she lingers at the spot
      think = { msg, t: 0, read: Math.max(6, 2.5 + words * 0.36), x: player.x, z: player.z, map: player.map, who: hintAbout(msg), out: 0 };
      noteLog(msg);
    }
    if (!think) return;
    if (!hold) think.t += dt;
    const moved = player.map !== think.map || Math.hypot(player.x - think.x, player.z - think.z) > 3;
    if (!think.out && think.t > think.read && (moved || thinkQ.length || think.t > think.read * 2.2)) think.out = 0.45;
    if (think.out) { think.out -= dt; if (think.out <= 0) { think = null; ui.think.classList.remove("on"); ui.glint.classList.remove("on"); return; } }
    const on = !hold && !think.out;
    ui.think.classList.toggle("on", on);
    if (on) bubbleAt(ui.think, player, 0.5);
    const w = think.who; let g = false;
    if (on && w && w.map === player.map && !w._culled && (!w.mesh || w.mesh.visible)) {
      const p = toScreen(w.x, headY(w) + 0.5, w.z);
      if (!p.behind) { g = true; ui.glint.style.left = p.x + "px"; ui.glint.style.top = p.y + "px"; }
    }
    ui.glint.classList.toggle("on", g);
  }
  // A question with answers (Bobby, 2026-12-19: "make everything uniform"): the same brown and gold card over the
  // speaker, and Mary keeps moving. The talk button picks the first answer, B (Q or Backspace on a keyboard) the
  // last, a click or tap any; walking away also gives the last answer ("another time").
  let askOpen = null;
  function askTalk(sp, q, opts) {
    return new Promise(async (resolve) => {
      while (talkQ || flashOpen || resultOpen || hourOpen || askOpen) await frame();
      const el = document.createElement("div"); el.className = "vg-bubble coin vg-ask";
      el.innerHTML = '<div class="n"><span></span></div><div class="q"></div><div class="who">Mary</div>';
      el.querySelector(".n span").textContent = (q && q.who) || ""; el.querySelector(".q").textContent = (q && q.text) || "";
      if (!q || !q.text) el.querySelector(".q").remove();
      const last = opts.length - 1, dev = Input.device ? Input.device() : "kbd";
      const chip = (i) => i === 0 ? Input.glyph("act") : i === last ? (dev === "pad" ? Input.glyph("back") : dev === "touch" ? "" : "Q") : i === 1 ? (dev === "pad" ? ({ ps: "△", switch: "X" }[Input.padType()] || "Y") : dev === "touch" ? "" : "G") : "";          // a middle answer has its own button
      opts.forEach((label, i) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "op";
        const k = chip(i); b.innerHTML = (k ? "<b></b>" : "") + "<span></span>" + (i === last ? "<em>or walk away</em>" : "");
        if (k) b.querySelector("b").textContent = k; b.querySelector("span").textContent = label;
        const pick = (e) => { e.preventDefault(); e.stopPropagation(); finish(i); };
        b.addEventListener("pointerdown", pick); b.addEventListener("touchstart", pick, { passive: false });
        el.appendChild(b);
      });
      ui.screen.insertBefore(el, ui.fade); document.body.classList.add("vg-asking");
      const finish = (i) => {
        if (!askOpen) return; askOpen = null; el.remove(); document.body.classList.remove("vg-asking"); if (sp) sp.talking = was;
        try { Sound.sfx(i === 0 ? "select" : "back"); } catch (e) { /* */ }
        Input.clear(); clickAct = false; resolve(i);
      };
      const was = sp && sp.talking; if (sp) sp.talking = true;          // the one asking waits for the answer
      askOpen = { el, sp, at: performance.now(), finish, last };
      Input.clear(); bubbleAt(el, sp, 0.35);
    });
  }
  function askUpdate() {
    const a = askOpen; if (!a) return;
    if (!a.sp || a.sp.map !== player.map || Math.hypot(a.sp.x - player.x, a.sp.z - player.z) > 3.5) { a.finish(a.last); return; }
    bubbleAt(a.el, a.sp, 0.35);
    if (performance.now() - a.at < 250) { Input.pressed("act"); Input.pressed("back"); Input.pressed("pady"); return; }
    if (Input.pressed("act")) a.finish(0); else if (Input.pressed("pady") && a.last > 1) a.finish(1); else if (Input.pressed("back")) a.finish(a.last);
  }
  function closeFlash() {
    if (!flashOpen) return;
    flashOpen = false; ui.flash.classList.remove("on"); ui.flash.dataset.msg = ""; lock = Math.max(0, lock - 1); drainSay();
    try { Sound.sfx("select"); } catch (e) { /* */ } Input.clear();
  }
  // A new item: a rising chime, Mary turns to you and holds it up over her head, then a card says what it is
  // (Bobby, 2026-12-19: "I didn't know I was given a broom"). The card waits for a press like every message.
  // Bobby's pick "A, the moment comes first" (2026-12-19): while she holds it up everything else steps aside (the
  // counters, the 📜 button, task pop-ups, the Saved chip), a warm glow sits behind her with a name plate at her
  // feet, and one line at the bottom waits for OK. Only then do the task pop-ups that were held back come in.
  let itemBusy = Promise.resolve(), moment = false;
  function itemGet(icon, name, text) {
    itemBusy = itemBusy.then(() => itemShow(icon, name, text)).catch(() => {});
    return itemBusy;
  }
  async function itemShow(icon, name, text) {
    while (talkQ || noteOpen || flashOpen) await frame();
    const p = player; lock++;
    moment = true; document.body.classList.add("vg-moment");
    const mk = (cls, txt) => { const d = document.createElement("div"); d.className = cls; if (txt) d.textContent = txt; ui.screen.insertBefore(d, ui.fade); return d; };
    const glow = mk("vg-mglow"), ic = mk("vg-micon", icon), plate = mk("vg-mplate", name);
    const place = (k) => {
      const head = toScreen(p.x, headY(p) + 0.55 + k * 0.35, p.z), mid = toScreen(p.x, p.y + 0.75, p.z), feet = toScreen(p.x, p.y, p.z);
      ic.style.left = head.x + "px"; ic.style.top = head.y + "px";
      glow.style.left = mid.x + "px"; glow.style.top = mid.y + "px";
      plate.style.left = feet.x + "px"; plate.style.top = feet.y + 10 + "px";
    };
    try {
      p.vx = p.vz = 0; p.speed = 0; p.turn = p.face = 0; p.fidget = null; p.waveT = 0; p.holdT = 2.4;
      try { Sound.sfx("unlock"); } catch (e) { /* */ }
      const t0 = performance.now();
      while (performance.now() - t0 < 1900) {
        await frame(); const k = Math.min(1, (performance.now() - t0) / 350);
        place(k); for (const d of [glow, ic, plate]) d.style.opacity = String(k);
        if (p.holdT < 1) p.holdT = 1;                                // keep the item up until the line is closed
      }
    } finally { lock = Math.max(0, lock - 1); }
    try {
      if (text) {
        flash(text, true);
        // the hold-up stays while the line is on screen (it queues behind nothing, so it opens on the next frame)
        const t1 = performance.now();
        while ((flashQ.includes(text) && performance.now() - t1 < 4000) || (flashOpen && ui.flash.dataset.msg === text)) { await frame(); place(1); if (p.holdT < 1) p.holdT = 1; }
      }
    } finally {
      for (const d of [glow, ic, plate]) { d.style.opacity = "0"; setTimeout(() => d.remove(), 300); }
      moment = false; document.body.classList.remove("vg-moment");
    }
  }
  function goal(msg) { ui.goal.textContent = msg; ui.goal.hidden = !msg; const m = quests.find((q) => q.main && !q.done); if (m && msg) m.step = msg; }
  let areaT = 0, areaName = "";
  function areaBanner(name, sub) {
    if (name === areaName && areaT > -6) return;
    areaName = name; areaT = 3.4; if (chapter && chapter.onArea) chapter.onArea(name, api);
    ui.area.innerHTML = ""; ui.area.append(document.createTextNode(name));
    if (sub) { const s = document.createElement("small"); s.textContent = sub; ui.area.append(s); }
    ui.area.classList.add("show");
  }
  function result(title, sub, stars) {
    const el = document.createElement("div"); el.className = "vg-result";
    el.innerHTML = `<b></b>${stars != null ? `<div class="stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</div>` : ""}<span></span>`;
    el.querySelector("b").textContent = title; el.querySelector("span").textContent = sub;
    // it stays until the player closes it (Bobby, 2026-12-19), like the hints
    const k = document.createElement("i"); k.className = "rk"; k.textContent = `${Input.glyph("act")} OK`; el.append(k);
    ui.screen.insertBefore(el, ui.fade);
    if (resultOpen) resultOpen.remove();
    else lock++;
    resultOpen = el; resultAt = performance.now();
    el.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") { e.preventDefault(); clickAct = true; } });
  }
  let resultOpen = null, resultAt = 0;
  function resultUpdate() {
    if (!resultOpen || performance.now() - resultAt < 400) return;
    if (Input.pressed("act") || Input.pressed("hop") || clickAct) {
      resultOpen.remove(); resultOpen = null; lock = Math.max(0, lock - 1); Input.clear(); drainSay();
      try { Sound.sfx("select"); } catch (e) { /* */ }
    }
  }
  function fade(on, ms = 450) { ui.fade.style.transitionDuration = ms + "ms"; ui.fade.classList.toggle("on", on); return new Promise((r) => setTimeout(r, ms + 30)); }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------------------------------------------------------------- props: things you can pick up, carry, throw and break
  // addProp({ map, x, z, mesh, r, kind, breakable, respawn, name, owner }) -> prop
  const props = []; let held = null; const shardList = [];
  let shardGeo = null; const shardMats = {};
  function addProp(o) {
    const pr = { r: 0.3, y: 0, vx: 0, vy: 0, vz: 0, state: "rest", kind: "pot", breakable: true, respawn: 45, ...o };
    pr.home = { map: pr.map, x: pr.x, z: pr.z };
    const m = maps[pr.map]; pr.y = Math.max(0, m.grid.fine.maxAt(pr.x, pr.z, 0.05)); if (pr.y > 50) pr.y = 0;
    pr.mesh.traverse((n) => { if (n.isMesh) n.castShadow = true; });
    m.group.add(pr.mesh); pr.mesh.position.set(pr.x, pr.y, pr.z);
    props.push(pr); return pr;
  }
  function clearProps() { for (const pr of props) if (pr.mesh.parent) pr.mesh.parent.remove(pr.mesh); props.length = 0; held = null; for (const sh of shardList) sh.mesh.parent && sh.mesh.parent.remove(sh.mesh); shardList.length = 0; }
  function pickUp(pr) {
    const why = chapter.canPickUp ? chapter.canPickUp(pr) : true;
    if (why !== true) { flash(why || "Your hands are full."); Sound.sfx("denied"); return; }
    held = pr; pr.state = "held"; Sound.sfx("haul"); if (player.c) player.c.squash = 0.3;
    if (chapter.onPickUp) chapter.onPickUp(pr, api);
  }
  function throwHeld(soft) {
    const pr = held; if (!pr) return;
    const fx = Math.sin(player.face), fz = Math.cos(player.face), sp = 7.5;
    if (soft) {          // set it down just in front, if there's floor there
      const g = maps[pr.map].grid.fine, x = player.x + fx * (player.r + pr.r + 0.15), z = player.z + fz * (player.r + pr.r + 0.15), top = g.maxAt(x, z, pr.r);
      if (top > 50 || Math.abs(top - player.y) > 0.4 || ents.some((e) => e !== player && e.map === pr.map && Math.hypot(e.x - x, e.z - z) < e.r + pr.r)) { flash("No room to set it down here."); return; }
      held = null; pr.x = x; pr.z = z; pr.y = top; pr.state = "rest"; pr.mesh.position.set(x, top, z); Sound.sfx("thud"); return;
    }
    held = null;
    pr.state = "fly"; pr.vx = fx * sp + player.vx * 0.5; pr.vz = fz * sp + player.vz * 0.5; pr.vy = 4.2; pr.spin = 7;
    pr.thrower = player; Sound.sfx("jump");
    if (player.c) player.c.squash = -0.25;
  }
  function breakProp(pr) {
    pr.state = "gone"; pr.mesh.visible = false; Sound.sfx("smash");
    if (!shardGeo) shardGeo = new THREE.BoxGeometry(1, 1, 1);
    const col = pr.color || "#b8704a";
    const mat = shardMats[col] || (shardMats[col] = new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 }));
    const g = maps[pr.map].group;
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(shardGeo, mat), s = 0.06 + rnd() * 0.09; m.scale.set(s, s * 0.5, s * (0.8 + rnd()));
      m.position.set(pr.x, pr.y + 0.3, pr.z); m.castShadow = true; g.add(m);
      const a = rnd() * 6.28, v = 1.5 + rnd() * 2.5;
      shardList.push({ mesh: m, map: pr.map, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 2 + rnd() * 3, t: 2.5 + rnd(), spin: (rnd() - 0.5) * 14 });
    }
    if (chapter.onPropBreak) chapter.onPropBreak(pr, api);
    if (pr.respawn) pr.back = pr.respawn;
  }
  function propsUpdate(dt) {
    // the carried one rides over the player's head
    if (held) {
      if (held.map !== cur.id) { held.map = cur.id; cur.group.add(held.mesh); }
      held.x = player.x; held.z = player.z; held.y = headY(player) + 0.05;
      held.mesh.position.set(held.x, held.y, held.z); held.mesh.rotation.y = player.mesh.rotation.y;

      if (player.c && !player.pose) { player.c.arms[0].rotation.x = player.c.arms[1].rotation.x = -2.9; player.c.arms[0].rotation.z = 0.25; player.c.arms[1].rotation.z = -0.25; }
    }
    for (const pr of props) {
      if (pr.state === "gone") {
        if (pr.back != null && (pr.back -= dt) <= 0) {          // a fresh one turns up where it stood
          const h = pr.home, hm = maps[h.map]; pr.back = null; pr.map = h.map; pr.x = h.x; pr.z = h.z; pr.y = Math.max(0, hm.grid.fine.maxAt(h.x, h.z, 0.05)); if (pr.y > 50) pr.y = 0;
          hm.group.add(pr.mesh); pr.mesh.position.set(pr.x, pr.y, pr.z); pr.mesh.rotation.set(0, 0, 0); pr.mesh.visible = true; pr.state = "rest";
        }
        continue;
      }
      if (pr.state !== "fly" || pr.map !== cur.id) continue;
      const g = maps[pr.map].grid;
      pr.vy -= 22 * dt; const nx = pr.x + pr.vx * dt, nz = pr.z + pr.vz * dt, ny = pr.y + pr.vy * dt;
      let hit = null;
      const top = g.maxAt(nx, nz, 0.12);
      if (top > ny + 0.05) hit = top > 50 || top > pr.y + 0.2 ? "wall" : "ground";
      // people and animals
      if (!hit) for (const e of ents) {
        if (e === pr.thrower || e.map !== pr.map || !e.mesh || !e.mesh.visible || e.ghost) continue;
        if (Math.hypot(e.x - nx, e.z - nz) < e.r + pr.r && ny < headY(e) + 0.3 && ny > e.y - 0.1) { hit = e; break; }
      }
      if (!hit) { pr.x = nx; pr.z = nz; pr.y = ny; pr.mesh.position.set(nx, ny, nz); pr.mesh.rotation.x += (pr.spin || 0) * dt; continue; }
      if (hit !== "ground" && hit !== "wall") { hit.vy = Math.max(hit.vy || 0, 2.5); hit.ground = false; if (chapter.onPropHit) chapter.onPropHit(pr, hit, api); }
      const hard = Math.hypot(pr.vx, pr.vy, pr.vz);
      if (pr.breakable && hard > 5.2) { breakProp(pr); continue; }
      // a stone (or a gentle drop) bounces once and settles
      if (hit === "ground" && Math.abs(pr.vy) > 3) { pr.vy = -pr.vy * 0.3; pr.vx *= 0.5; pr.vz *= 0.5; Sound.sfx("thud"); continue; }
      if (hit === "wall") { pr.vx = -pr.vx * 0.3; pr.vz = -pr.vz * 0.3; Sound.sfx("thud"); continue; }
      const gy = g.maxAt(pr.x, pr.z, 0.12); pr.y = gy > 50 ? pr.y : gy; pr.state = "rest"; pr.vx = pr.vz = pr.vy = 0; pr.mesh.rotation.set(0, pr.mesh.rotation.y, 0); pr.mesh.position.set(pr.x, pr.y, pr.z);
      // never come to rest inside a person
      for (const e of ents) if (e.map === pr.map && Math.hypot(e.x - pr.x, e.z - pr.z) < e.r + pr.r) { const a = Math.atan2(pr.x - e.x, pr.z - e.z) || 0; pr.x = e.x + Math.sin(a) * (e.r + pr.r + 0.05); pr.z = e.z + Math.cos(a) * (e.r + pr.r + 0.05); pr.mesh.position.set(pr.x, pr.y, pr.z); }
    }
    for (let i = shardList.length - 1; i >= 0; i--) {
      const sh = shardList[i]; sh.t -= dt;
      if (sh.t <= 0) { sh.mesh.parent && sh.mesh.parent.remove(sh.mesh); shardList.splice(i, 1); continue; }
      const m = sh.mesh, g = maps[sh.map].grid;
      if (sh.vy !== 0 || m.position.y > 0) {
        sh.vy -= 22 * dt; m.position.x += sh.vx * dt; m.position.z += sh.vz * dt; m.position.y += sh.vy * dt; m.rotation.x += sh.spin * dt; m.rotation.z += sh.spin * 0.7 * dt;
        const gy = g.maxAt(m.position.x, m.position.z, 0.02), floor = gy > 50 ? 0 : gy;
        if (m.position.y < floor + 0.02) { m.position.y = floor + 0.02; if (Math.abs(sh.vy) > 1.5) { sh.vy = -sh.vy * 0.25; sh.vx *= 0.4; sh.vz *= 0.4; } else { sh.vy = 0; sh.vx = sh.vz = 0; sh.spin = 0; } }
      }
      if (sh.t < 0.6) m.scale.multiplyScalar(Math.max(0.0, 1 - dt * 3));
    }
  }

  // ---------------------------------------------------------------- interaction: doors, spots, people
  let focus = null;              // what X would do right now
  function findFocus() {
    if (!player || lock || api.noFocus) return null;          // noFocus: a village game is on (js/vg-games.js), no doors or talk
    const fx = Math.sin(player.face), fz = Math.cos(player.face);
    let best = null, bestD = 1e9;
    const consider = (o, x, z, r, label, fn, prio = 0) => {
      const dx = x - player.x, dz = z - player.z, d = Math.hypot(dx, dz);
      if (d > r) return;
      const facing = d < 0.5 ? 1 : (dx * fx + dz * fz) / d;
      if (facing < 0.2) return;
      const score = d - facing * 0.6 - prio;
      if (score < bestD) { bestD = score; best = { o, x, z, label, fn }; }
    };
    for (const e of ents) {
      if (e.map !== cur.id || !e.talk || e === player || (e.mesh && !e.mesh.visible)) continue;
      if (Math.abs(e.y - player.y) > 1) continue;
      consider(e, e.x, e.z, e.talkR || 1.9, (typeof e.talkLabel === "function" ? e.talkLabel() : e.talkLabel) || "Talk", () => talkTo(e));
    }
    for (const d of cur.doors) if (!d.hidden && (!d.when || d.when()) && Math.abs(player.y - (d.y || 0)) < 1.5) consider(d, d.x, d.z, d.r || 1.5, (typeof d.label === "function" ? d.label() : d.label) || "Enter", () => enterDoor(d), 0.4);
    if (!held) { for (const pr of props) if (pr.map === cur.id && pr.state === "rest" && Math.abs(pr.y - player.y) < 1) consider(pr, pr.x, pr.z, pr.r + 0.95, "Pick up" + (pr.name ? " " + pr.name : ""), () => pickUp(pr), -0.2); }
    else {
      // while carrying: X throws (talking still works if someone is right there)
      // standing still sets it down gently; on the move it's thrown
      if (!best && held.noDrop) best = null;
      else if (!best) { const still = player.speed < 0.6; best = { o: { y: player.y, py: 2.6 }, x: player.x, z: player.z, label: still ? "Set down" : "Throw", fn: () => throwHeld(still) }; }
    }
    for (const s of cur.spots) if (!s.gone && (!s.when || s.when()) && (!chapter.spotOK || chapter.spotOK(s)) && Math.abs((s.y || 0) - player.y) < 1.2) consider(s, s.x, s.z, s.r || 1.4, typeof s.label === "function" ? s.label() : s.label, () => s.act(s), s.prio || 0);
    return best;
  }
  function talkTo(e) {
    const lines = typeof e.talk === "function" ? e.talk(e) : e.talk;
    if (!lines) return;
    e.talking = true; faceTo(e, player.x, player.z); faceTo(player, e.x, e.z); player.face = player.turn;
    const arr = (Array.isArray(lines) ? lines : [lines]).map((l) => (typeof l === "string" ? { who: e.name, text: l } : { who: e.name, ...l }));
    let pick = arr;
    if (e.cycle) { const i = (e.ti = (e.ti || 0)) % arr.length; e.ti++; pick = [arr[i]]; }
    say(pick, () => { e.talking = false; if (e.onTalked) e.onTalked(e); if (chapter.onTalk) chapter.onTalk(e, api); }, { speakers: { [e.name]: e, [player.name]: player }, free: true });
  }

  // Doors: walk up, the door swings open, the hero steps through, fade, the room floats in the dark.
  async function enterDoor(d) {
    if (d.locked) { const msg = typeof d.locked === "function" ? d.locked() : d.locked; if (msg) { flash(msg); Sound.sfx("denied"); return; } }
    if (d.onTry && d.onTry(d) === false) return;
    lock++;
    try { await throughDoor(d); }
    finally { player.ghost = false; player.speed = 0; ui.fade.classList.remove("on"); lock = Math.max(0, lock - 1); Input.clear(); }
  }
  async function throughDoor(d) {
    const p = player, nx = Math.sin(d.face), nz = Math.cos(d.face);            // the way through the door
    // One smooth walk in: a curve from where the hero stands that bends onto the door's centre line well before the
    // doorway, so the last steps go straight through it. No sidestep to a fixed doorstep, no stop and turn. The door
    // swings open as they come, and the fade starts while they are still walking.
    const ex = d.x + nx * 0.35, ez = d.z + nz * 0.35;                          // just inside the doorway
    const lat = (p.x - d.x) * nz - (p.z - d.z) * nx;                            // sideways from the centre line
    const ahead = Math.max(0, -((p.x - d.x) * nx + (p.z - d.z) * nz));          // distance in front of the door
    const lead = clamp(Math.max(ahead * 0.6, Math.abs(lat) * 0.7), 0.5, 1.2);   // where the curve joins the line
    const ax = d.x - nx * lead, az = d.z - nz * lead;
    const P0 = [p.x, p.z], P3 = [ex, ez], P2 = [ax, az];
    const P1 = [p.x + (ax - p.x) * 0.5, p.z + (az - p.z) * 0.5];
    const bez = (u) => { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, e = u * u * u;
      return [a * P0[0] + b * P1[0] + c * P2[0] + e * P3[0], a * P0[1] + b * P1[1] + c * P2[1] + e * P3[1]]; };
    const pts = [P0]; let len = 0; const acc = [0];                             // sample by arc length: an even pace
    for (let i = 1; i <= 40; i++) { const q = bez(i / 40); len += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]); pts.push(q); acc.push(len); }
    const at = (s) => { let i = 1; while (i < 40 && acc[i] < s) i++; const k = acc[i] - acc[i - 1] || 1, u = clamp((s - acc[i - 1]) / k, 0, 1);
      return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; };
    const SPEED = 2.4;
    let opened = !d.door, s = 0, fading = null;
    p.ghost = true;                                                             // the door frame is solid on the grid

    while (s < len + 0.3) {
      const dt = Math.min(await frame(), 0.05);
      s += SPEED * dt;
      if (!opened && len - s < 1.6) { opened = true; Sound.sfx("door"); tween(340, (u) => (d.door.rotation.y = d.openSign * u * 1.9)); }
      let q, hd;
      if (s <= len) { q = at(s); const r = at(Math.min(len, s + 0.25)); hd = Math.hypot(r[0] - q[0], r[1] - q[1]) > 1e-3 ? Math.atan2(r[0] - q[0], r[1] - q[1]) : d.face; }
      else { q = [ex + nx * (s - len), ez + nz * (s - len)]; hd = d.face; }    // a few more steps through, into the dark
      p.x = q[0]; p.z = q[1]; p.speed = SPEED; p.turn = p.face = hd;
      if (!fading && s > len - 0.2) fading = fade(true, 380);
    }
    if (!fading) fading = fade(true, 380);
    p.speed = 0;
    await fading;
    p.ghost = false; p.speed = 0;
    if (d.door) d.door.rotation.y = 0;
    if (d.to) {
      gotoMap(d.to.map, d.to.x, d.to.z, d.to.face);
      camZoom = 1.35;                                  // start wide and push in
      if (d.onEnter) d.onEnter(d);
    }
    await fade(false, 420);
    // a step into the room
    if (d.to) { const fx = Math.sin(d.to.face), fz = Math.cos(d.to.face), t1 = performance.now(); while (performance.now() - t1 < 300) { const dt = await frame(); moveEnt(p, fx * 2 * dt, fz * 2 * dt); p.speed = 2; } }
  }
  // Leaving a room: stepping onto its exit sends you back out the door you came in.
  async function exitRoom(ex) {
    lock++;
    const door = ex.door;
    try {
      await fade(true, 380);
      gotoMap(ex.map, ex.x, ex.z, ex.face);
      camZoom = 0.9;
      if (door) door.rotation.y = door.userData.openSign * 1.9;
      await fade(false, 380);
      const fx = Math.sin(ex.face), fz = Math.cos(ex.face);
      const t1 = performance.now(); while (performance.now() - t1 < 340) { const dt = await frame(); moveEnt(player, fx * 2.2 * dt, fz * 2.2 * dt); player.speed = 2.2; player.turn = ex.face; }
    } finally { player.speed = 0; ui.fade.classList.remove("on"); lock = Math.max(0, lock - 1); }
    if (door) { Sound.sfx("door"); tween(320, (u) => (door.rotation.y = door.userData.openSign * (1 - u) * 1.9)); }
    if (ex.onExit) ex.onExit();
    Input.clear();
  }
  function autoWalk(e, x, z, speed, dt = 1 / 60) {
    const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz); if (d < 0.01) return;
    const s = Math.min(d, speed * dt); e.ghost = true; e.x += dx / d * s; e.z += dz / d * s; e.ghost = false;
    e.turn = e.face = Math.atan2(dx, dz); e.speed = speed;
  }
  // walk someone to a point in real time (cutscenes), giving up after a few seconds
  async function walkTo(e, x, z, speed = 2.2, maxMs = 4000) {
    const t0 = performance.now();
    while (Math.hypot(e.x - x, e.z - z) > 0.1 && performance.now() - t0 < maxMs) { const dt = await frame(); autoWalk(e, x, z, speed, dt); }
    e.speed = 0;
  }
  let frameWaiters = [];
  const frame = () => new Promise((r) => frameWaiters.push(r));
  // a mini game's screen text, drawn anew every frame: the pieces (split by \x01) that read the same as last time are left alone,
  // so only what moves costs the phone any work
  function paint(el, html) {
    const parts = html.split("\x01"), had = el._parts || (el._parts = []);
    parts.forEach((h, i) => { let p = had[i]; if (!p) { p = had[i] = { el: document.createElement("div"), h: "" }; p.el.style.display = "contents"; el.appendChild(p.el); } if (p.h !== h) { p.h = h; p.el.innerHTML = h; } });
    for (let i = parts.length; i < had.length; i++) if (had[i].h) { had[i].h = ""; had[i].el.textContent = ""; }
  }
  function tween(ms, fn) { return new Promise((r) => { const t0 = performance.now(); const step = () => { const u = Math.min(1, (performance.now() - t0) / ms); try { fn(u * u * (3 - 2 * u)); } catch (err) { r(); throw err; } if (u < 1) frameWaiters.push(step); else r(); }; step(); }); }

  function gotoMap(id, x, z, face) {
    if (mapOpen) closeMap();                          // the village map puts its own view back first
    for (const m of Object.values(maps)) m.group.visible = m.group.matrixWorldAutoUpdate = false;
    for (const p of pops) p.t = 0;
    cur = maps[id]; cur.group.visible = cur.group.matrixWorldAutoUpdate = true; VGView.again();
    place(player, id, x, z, face);
    for (const e of ents) if (e.mesh && e.map !== id && e.mesh.parent === cur.group) e.mesh.parent.remove(e.mesh);
    ui.vig.classList.toggle("in", !!cur.interior); if (RICH) ui.vig.style.opacity = cur.interior ? 0.55 : 0.2;
    applyLight(cur.interior ? (cur.lightName ? cur.lightName() : (isNight() ? "interiorNight" : "interior")) : (chapter.light ? chapter.light() : "morning"));
    snapCam();
    if (cur.title) areaBanner(cur.title, cur.sub);
    if (chapter.onMap) chapter.onMap(cur);
    if (running && !cur.warm) warmUp();          // a room's first visit: its shaders are built while the screen is still black
  }
  function isNight() { const l = chapter && chapter.light ? chapter.light() : "morning"; return l === "night" || l === "dusk"; }

  // ---------------------------------------------------------------- camera
  function camGoal() {
    const c = cur.cam || {};
    const V = VIEWS[VIEW.k] || VIEWS.high, off = cur.interior ? V.in : V.out;
    // A calm camera (Bobby's report, 2026-12-10: the view swinging with every step made him queasy).
    // No look-ahead: the camera rests while she moves inside a small box around the screen centre,
    // and only follows once she walks out of it, so turning or stepping about leaves the view still.
    let tx = player.x, tz = player.z;
    if (!snapNext) {
      const dx = cur.interior ? 0.6 : 1.5, dz = cur.interior ? 0.4 : 0.9;
      tx = clamp(camFocus.x, player.x - dx, player.x + dx); tz = clamp(camFocus.z, player.z - dz, player.z + dz);
    }
    camFocus.x = tx; camFocus.z = tz;
    const b = cur.camBounds || cur.bounds;
    // the closer views see less ground, so they may go nearer the edges or Mary walks off screen (Bobby, 2026-12-12)
    const m = cur.interior ? 0 : VIEW.k === "low" ? 4.5 : VIEW.k === "medium" ? 2 : 0;
    // a wide screen sees farther to the sides, so out of doors the view stops that much sooner: the village's edge looks the same
    const wide = cur.interior ? 0 : (aspect() - WIDE) * Math.tan(Math.PI / 12) * Math.hypot(off.y, off.z);
    if (b) { const in_ = Math.max(0, wide) - m; tx = clamp(tx, b.x0 + in_, b.x1 - in_); tz = clamp(tz, b.z0, b.z1 + m * 0.6); }
    if (c.fixed) { tx = c.fixed[0]; tz = c.fixed[1]; }
    return { tx, ty: (cur.interior ? 0.4 : (player.camY != null ? player.camY : player.y) * 0.6) + (V.lift || 0), tz, oy: off.y * camZoom, oz: off.z * camZoom };
  }
  const SV = { f: new THREE.Vector3(), r: new THREE.Vector3(), u: new THREE.Vector3(), p: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) };
  const camFocus = { x: 0, z: 0 }; let snapNext = false;
  function snapCam() { snapNext = true; const g = camGoal(); snapNext = false; camT.set(g.tx, g.ty, g.tz); camPos.set(g.tx, g.ty + g.oy, g.tz + g.oz); camera.position.copy(camPos); camera.lookAt(camT); }
  // a scripted camera (chapter close, credits: js/vg-ending.js): { x, y, z } is what it looks at, ox/oy/oz the offset to the lens
  let cine = null;
  function camUpdate(dt) {
    if (typeof VGWeather !== "undefined") { if (cine || api.stageScene) VGWeather.off(); else VGWeather.update(camera, cur, dt); }
    camZoom = lerp(camZoom, camZoomTarget, Math.min(1, dt * 2.2));
    fitLens(camera);
    if (cine) { camT.set(cine.x, cine.y, cine.z); camera.position.set(cine.x + (cine.ox || 0), cine.y + cine.oy, cine.z + cine.oz); camera.lookAt(camT); }
    else {
    // frame-rate independent easing; height eases slower so stairs and hops don't bob the view
    const g = camGoal(), k = 1 - Math.exp(-dt * 5), ky = 1 - Math.exp(-dt * 2.5);
    camT.x = lerp(camT.x, g.tx, k); camT.y = lerp(camT.y, g.ty, ky); camT.z = lerp(camT.z, g.tz, k);
    camera.position.set(camT.x, camT.y + g.oy, camT.z + g.oz); camera.lookAt(camT);
    }
    // the sun follows the view so shadows stay sharp where you are
    // snapped to whole shadow-map texels in light space, so shadow edges don't shimmer as you walk
    if (!renderer.shadowMap.needsUpdate) return;      // a stale shadow map under a moved sun makes shadows slide, then jump
    { const sc = sun.shadow.camera, B = cur.interior ? [36, 32] : VIEW.k === "low" ? [24, 22] : VIEW.k === "medium" ? [30, 27] : [36, 32]; B[0] *= spread();
      if ((sc.right !== B[0] || sc.top !== B[1])) { sc.left = -B[0]; sc.right = B[0]; sc.top = B[1]; sc.bottom = -B[1]; sc.updateProjectionMatrix(); } }
    const d = sun.userData.dir || [-14, 22, 10];
    const fwd = SV.f.set(-d[0], -d[1], -d[2]).normalize(), right = SV.r.crossVectors(fwd, SV.up).normalize(), up = SV.u.crossVectors(right, fwd);
    const tex = (sun.shadow.camera.right - sun.shadow.camera.left) / sun.shadow.mapSize.x;
    // Only slide sideways in light space (snapped to texels). The depth along the sun's rays stays fixed: following
    // the view in depth too changed how every surface's depth rounded in the shadow map each step, so walls, the
    // well and the ground speckled with flickering self-shadow while walking and calmed when standing still
    // (Bobby's reports, 2026-12-19). The sun sits 60 m back so the whole village fits in its depth range.
    const a = Math.round((camT.x * right.x + camT.z * right.z) / tex) * tex, bb = Math.round((camT.x * up.x + camT.z * up.z) / tex) * tex;
    SV.p.set(0, 0, 0).addScaledVector(right, a).addScaledVector(up, bb);
    sun.target.position.copy(SV.p); sun.position.copy(SV.p).addScaledVector(fwd, -60);
  }
  // houses between the camera and the hero turn see-through
  function fadeUpdate(dt) {
    if (typeof VGProps !== "undefined") VGProps.tick(player, cur.group);
    for (const f of cur.fades) {
      const hide = player.z < f.z0 - 0.1 && player.z > f.z0 - 6.5 && player.x > f.x0 - 0.3 && player.x < f.x1 + 0.3 && player.y < f.h - 0.2;
      f.k = lerp(f.k == null ? 1 : f.k, hide ? 0.28 : 1, Math.min(1, dt * 8));
      if (Math.abs(f.k - (f.shown == null ? 1 : f.shown)) > 0.01) showFade(f);
    }
  }
  // A see-through house draws a depth-only copy first, so only its front surface shows. Without it a big model
  // like Mary's house turned into a jumble of unsorted see-through triangles (Bobby's report, 2026-12-11).
  function showFade(f) {
    f.shown = f.k;
    const fading = f.k < 0.99; if (!!f.gone !== fading) { f.gone = fading; if (typeof VGProps !== "undefined" && VGProps.fade) VGProps.fade(f, cur.group, fading); }
    for (const m of f.meshes) {
      const mt = m.material;
      if (fading && !m.userData.prepass) {
        const pm = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, transparent: true }));
        pm.renderOrder = 1; pm.castShadow = false; pm.receiveShadow = false; pm.matrixAutoUpdate = false; m.add(pm); m.userData.prepass = pm;
      }
      if (m.userData.prepass) m.userData.prepass.visible = fading;
      m.renderOrder = fading ? 2 : 0;
      if (mt.transparent !== fading) { mt.transparent = fading; mt.alphaToCoverage = !fading; mt.needsUpdate = true; }          // three r160 bakes "opaque" into the shader
      mt.opacity = f.k; mt.depthWrite = !fading; mt.depthFunc = THREE.LessEqualDepth;
    }
  }
  // ---- fewer shadow draws: a house is 7 to 9 meshes (one per material), and the shadow pass drew each of them every
  // frame. Shadows don't need the materials, so each house gets one plain copy of its shape that only the shadow pass
  // sees (layer 3), and its own meshes stop casting. The shadow is the same shape.
  const SHADOW_LAYER = 3;
  function shadowCopies(map) {
    for (const f of map.fades) {
      if (f.shadowCopy !== undefined) continue; f.shadowCopy = null;
      const list = f.meshes.filter((m) => m.isMesh && !m.isInstancedMesh && m.castShadow && m.parent === f.meshes[0].parent && m.geometry.index && m.material.side === THREE.FrontSide && !m.material.alphaTest);
      if (list.length < 2) continue;
      const pos = [], idx = [], v = new THREE.Vector3();
      for (const m of list) {
        m.updateMatrix(); const p = m.geometry.attributes.position, b = pos.length / 3;
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrix); pos.push(v.x, v.y, v.z); }
        for (const i of m.geometry.index.array) idx.push(b + i);
        m.castShadow = false;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeBoundingSphere();
      const c = f.shadowCopy = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); c.name = "shadowCopy"; c.castShadow = true; c.layers.set(SHADOW_LAYER); list[0].parent.add(c);
    }
  }
  // ---- everything ready before the loading screen lifts
  // A shader is built and a texture sent to the graphics chip the first time something is drawn. In the village that was
  // the moment a villager, a stall or a see-through house first came into view, and each was a stall of the picture
  // (Bobby's stutter, 2026-12-27). So the whole village is drawn once, people and far corners included, into a small
  // corner of the picture under the loading screen. (renderer.compile alone didn't help: it counted every room's lamps
  // and built for a different output than the game draws to, so its shaders were never the ones used.)
  function warmUp() {
    if (!renderer || !cur || !player) return;
    const t0 = performance.now(), shown = [], cull = [], fades = cur.fades.filter((f) => !(f.k < 0.99));
    const lit = (o) => { let l = false; o.traverse((n) => { if (n.isLight) l = true; }); return l; };
    try {
      snapCam(); VGView.look(camera, sun);
      cur.group.traverse((o) => {
        if (!o.visible && !lit(o)) { shown.push(o); o.visible = true; }          // a hidden lamp stays hidden: the number of lights is part of every shader
        if (!o.matrixWorldAutoUpdate) { cull.push([o, "matrixWorldAutoUpdate", false]); o.matrixWorldAutoUpdate = true; }
        if ((o.isMesh || o.isSprite) && o.frustumCulled) { cull.push([o, "frustumCulled", true]); o.frustumCulled = false; }
      });
      const target = postOn() ? (postSize(), POST.rt) : null, w = target ? POST.w : ui.gl.width, h = target ? POST.h : ui.gl.height;
      const small = (on) => { if (target) { target.scissorTest = on; target.scissor.set(0, 0, on ? 64 : w, on ? 36 : h); } else { renderer.setScissorTest(on); renderer.setScissor(0, 0, on ? 64 : w, on ? 36 : h); } };
      const draw = () => { renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(target); renderer.render(scene, camera); };
      small(true);
      try {
        for (const f of fades) { f.k = 0.5; showFade(f); }
        draw();
        for (const f of fades) { f.k = 1; showFade(f); }
        draw();
      } finally { small(false); renderer.setRenderTarget(null); }
    } catch (e) { console.warn("warm-up", e); }
    finally { for (const o of shown) o.visible = false; for (const [o, k, v] of cull) o[k] = v; for (const f of fades) if (f.k !== 1) { f.k = 1; showFade(f); } }
    // the planner's map of where each size of walker can stand, worked out now instead of on someone's first trip
    try { const g = cur.grid, done = new Set(); for (const e of ents) { const k = e.r + "|" + (e.noTag || 0); if (e === player || e.map !== cur.id || done.has(k)) continue; done.add(k); const hs = navHeights(g, e); for (let j = 0; j < g.D; j++) for (let i = 0; i < g.W; i++) navHeight(g, e, hs, i, j); } } catch (e) { /* worked out on the way instead */ }
    cur.warm = true; lateTextures(); perf.warm = Math.round(performance.now() - t0);
  }
  // Pictures that arrive after that, and the ones only rooms use, are sent one a frame instead of in a bunch
  const late = { list: [], t: 0 };
  function lateTextures() {
    const set = new Set();
    scene.traverse((o) => { for (const m of o.material ? [].concat(o.material) : []) for (const k of ["map", "normalMap", "metalnessMap", "roughnessMap", "emissiveMap"]) if (m[k] && m[k].isTexture) set.add(m[k]); });
    late.list = [...set]; late.t = 0;
  }
  function lateUpdate(dt) {
    if (!late.list.length || (late.t += dt) > 60) { late.list.length = 0; return; }
    for (let n = late.list.length; n > 0; n--) {
      const x = late.list.shift(), img = x.image, has = renderer.properties.get(x);
      if (has.__webglInit && has.__version === x.version) continue;                            // already there
      if (!img || img.complete === false || !(img.width > 0) || !x.version) { late.list.push(x); continue; }   // still loading
      renderer.initTexture(x); return;
    }
  }

  // ---------------------------------------------------------------- player control
  // ---- never trapped: squeezed between walls, or dropped into a pocket with no way out
  // How much open ground can she reach from here by walking, stepping and hopping (dropping down is always fine)?
  function reachCount(e, cap) {
    const g = maps[e.map].grid.fine, R = e.r, HOP = 1.15, c = 0.25, W = Math.ceil(g.w / c), D = Math.ceil(g.d / c);
    const si = Math.floor((e.x - g.x0) / c), sj = Math.floor((e.z - g.z0) / c);
    if (si < 0 || sj < 0 || si >= W || sj >= D) return cap;
    const seen = new Set([sj * W + si]), q = [[si, sj, e.y]];
    while (q.length && seen.size < cap) {
      const [i, j, h] = q.pop();
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + a, nj = j + b, k = nj * W + ni;
        if (ni < 0 || nj < 0 || ni >= W || nj >= D || seen.has(k)) continue;
        const x = g.x0 + (ni + 0.5) * c, z = g.z0 + (nj + 0.5) * c, pass = g.maxAt(x, z, R * 0.8);
        if (pass > 50 || pass > h + HOP) continue;
        seen.add(k); q.push([ni, nj, pass]);
      }
    }
    return seen.size;
  }
  // Walls overlapping her body (a hop that ended in a narrow slot): slide to the nearest spot she fits.
  function unwedge(p) {
    if (p.ghost) return false;                       // walking through a doorway on a cutscene path: leave her be
    const g = maps[p.map].grid.fine;
    if (g.maxAt(p.x, p.z, p.r) <= p.y + STEP) return false;
    for (let rad = 0.1; rad <= 1.6; rad += 0.1) for (let a = 0; a < 16; a++) {
      const x = p.x + Math.cos(a / 16 * Math.PI * 2) * rad, z = p.z + Math.sin(a / 16 * Math.PI * 2) * rad, top = g.maxAt(x, z, p.r);
      if (top <= p.y + STEP && top > p.y - 3) { p.x = x; p.z = z; return true; }
    }
    return false;
  }
  let rescuing = false;
  // Lift her back to a safe spot. However it goes, input comes back within 1.5 s (Bobby's iPhone froze here).
  async function rescue(p, to) {
    if (rescuing) return; rescuing = true; lock++;
    let released = false;
    const release = () => { if (released) return; released = true; lock = Math.max(0, lock - 1); rescuing = false; ui.fade.classList.remove("on"); };
    const guard = setTimeout(release, 1500);
    try {
      await fade(true, 300);
      // step back from the edge she fell from, so she doesn't tip straight over it again
      const g = maps[p.map].grid.fine, dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz) || 1;
      let x = to.x, z = to.z;
      for (const k of [0.9, 0.6, 0.3]) { const cx = to.x + dx / d * k, cz = to.z + dz / d * k; if (Math.abs(g.maxAt(cx, cz, p.r) - to.y) < 0.06) { x = cx; z = cz; break; } }
      if (p.map === to.map) { p.x = x; p.z = z; p.y = to.y; p.vx = p.vz = p.vy = 0; p.ground = true; }
      p.stuckLong = 0; p.stuckT = 0;
      await fade(false, 300);
      flash("Mary climbs back out.", 2.2);
    } catch (err) { console.error("rescue", err); if (window.Report) Report.error(err, { where: "rescue" }); perf.err = String(err && err.message || err); }
    finally { clearTimeout(guard); release(); }
  }
  // "I'm stuck" in the pause menu. It used to go back to the last open spot, which could be the trap itself (Bobby,
  // 2026-12-22, behind the oven). Now it finds the nearest ground that joins the rest of the village by plain walking.
  // A second press within a minute goes to a sure place: the chapter's start, or outside when in a room.
  let stuckAt = -1e9;
  function openGround(m, x, z) {
    // every 0.25 m cell that can be walked both ways from (x, z), no hops
    const g = m.grid.fine, c = 0.25, W = Math.ceil(g.w / c), D = Math.ceil(g.d / c), R = player.r + 0.05;
    const h = (i, j) => { const px = g.x0 + (i + 0.5) * c, pz = g.z0 + (j + 0.5) * c, top = g.maxAt(px, pz, R); return top > 50 || g.at(px, pz) < top - STEP || solidNear({ map: m.id, r: player.r }, px, pz, 0.05) ? null : top; };
    let si = Math.floor((x - g.x0) / c), sj = Math.floor((z - g.z0) / c), h0 = null;
    for (let r = 0; r < 8 && h0 == null; r++) for (let j = -r; j <= r && h0 == null; j++) for (let i = -r; i <= r; i++) { const v = h(si + i, sj + j); if (v != null) { si += i; sj += j; h0 = v; break; } }
    const seen = new Map(); if (h0 == null) return [];
    seen.set(sj * W + si, h0); const q = [[si, sj, h0]];
    for (let n = 0; n < q.length; n++) {
      const [i, j, y] = q[n];
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + a, nj = j + b, k = nj * W + ni; if (ni < 0 || nj < 0 || ni >= W || nj >= D || seen.has(k)) continue;
        const v = h(ni, nj); if (v == null || Math.abs(v - y) > STEP) continue;
        seen.set(k, v); q.push([ni, nj, v]);
      }
    }
    return q.map(([i, j, y]) => ({ x: g.x0 + (i + 0.5) * c, z: g.z0 + (j + 0.5) * c, y }));
  }
  async function unstick() {
    if (rescuing) return; rescuing = true;
    if (mapOpen) closeMap();
    const p = player, again = performance.now() - stuckAt < 60000; stuckAt = performance.now();
    const st = chapter.start, door = cur.interior ? (maps.out.doors || []).find((d) => d.to && d.to.map === cur.id) : null;
    let to = null;
    try {
      if (cur.interior && again) to = door ? { map: "out", x: door.x - Math.sin(door.face) * 1.0, z: door.z - Math.cos(door.face) * 1.0, face: door.face + Math.PI } : st;
      else if (cur.interior && door) to = door.to;
      else if (!cur.interior && !again) {
        let bd = 1e9;
        const base = cur.home || st;
        for (const o of openGround(cur, base.x, base.z)) { const d = Math.hypot(o.x - p.x, o.z - p.z), k = d + Math.abs(o.y - p.y) * 0.5; if (d > 2.5 && k < bd && !blockedByOthers({ ...p, x: 1e6, z: 1e6 }, o.x, o.z)) { bd = k; to = { map: cur.id, x: o.x, z: o.z, y: o.y, face: p.face }; } }
      }
    } catch (err) { console.error("unstick", err); if (window.Report) Report.error(err, { where: "unstick" }); }
    if (!to) to = st;
    lock++;
    try {
      await fade(true, 300);
      p.move = null; p.ghost = false; p.vx = p.vz = p.vy = 0; p.speed = 0; cine = null;
      gotoMap(to.map, to.x, to.z, to.face || 0);
      p.ground = true; p.airT = 0; p.camY = p.y; p.safe = p.safeOpen = null; p.stuckLong = p.stuckT = 0;
      await fade(false, 300);
      flash("Mary finds her way back.", 2.2);
    } finally { ui.fade.classList.remove("on"); lock = Math.max(0, lock - 1); rescuing = false; }
  }
  // ---- acrobatic movement (2026-12-12 test build, Bobby: "like Rayman Legends")
  // One button jumps (hold for the full height, tap for a small hop), one runs, one acts.
  // A short grace after stepping off an edge still jumps (coyote time), and a jump pressed just
  // before landing still counts (buffer). In the air she climbs onto ledges in reach; running at a
  // low wall she vaults it. Both moves follow a fixed arc checked against the height grid, so she
  // never passes through anything. The full jump stays at the old height (0.93 m), so the 1.3 m
  // yard and market walls still can't be jumped.
  const MOVE = { run: 1.45, coyote: 0.1, buffer: 0.14, jumpV: 6.4, cut: 0.45, fall: 1.3, steer: 7, reach: 2.0, climbTop: 2.95 };
  const _dir = (p) => [Math.sin(p.face), Math.cos(p.face)];
  function landingOK(p, g, x, z, top) {
    // a spot she can stand on at height top: flat under her (within a step) and nothing in the way
    const h = g.maxAt(x, z, p.r); if (h > 50 || Math.abs(h - top) > 0.08) return false;
    if (g.at(x, z) < top - 0.12) return false;
    if (p.noTag && g.tagAt(x, z) === p.noTag) return false;
    return !blockedByOthers(p, x, z);
  }
  // in the air against a ledge whose top is within her hands' reach: pull up onto it
  function tryClimb(p, g, mag) {
    if (cur.interior || mag < 0.5 || (p.airT || 0) < 0.12 || p.move) return false;
    const [fx, fz] = _dir(p);
    const wx = p.x + fx * (p.r + 0.2), wz = p.z + fz * (p.r + 0.2), top = g.maxAt(wx, wz, 0.1);
    if (top > 50 || top - p.y < 0.15 || top - p.y > MOVE.reach || top - (p.jumpFrom != null ? p.jumpFrom : p.y) > MOVE.climbTop) return false;
    // a real ledge, not a thin wall: flat ground a body's width deep beyond the edge
    let lx = null, lz = null;
    for (const d of [0.55, 0.75, 0.95]) { const x = p.x + fx * (p.r + d), z = p.z + fz * (p.r + d); if (landingOK(p, g, x, z, top) && Math.abs(g.maxAt(p.x + fx * (p.r + d + 0.5), p.z + fz * (p.r + d + 0.5), 0.15) - top) < 0.1) { lx = x; lz = z; break; } }
    if (lx == null) return false;
    p.move = { kind: "climb", t: 0, dur: 0.24 + 0.17 * (top - p.y), x0: p.x, z0: p.z, y0: p.y, x1: lx, z1: lz, y1: top };
    p.vx = p.vz = p.vy = 0; Sound.sfx("climb"); return true;
  }
  // running at a low wall or fence: vault over it to flat ground on the other side
  function tryVault(p, g, mag) {
    if (!p.running || mag < 0.7 || p.speed < 4.2 || p.move) return false;
    const [fx, fz] = _dir(p);
    const ox = p.x + fx * (p.r + 0.25), oz = p.z + fz * (p.r + 0.25), top = g.maxAt(ox, oz, 0.12);
    if (top > 50 || top - p.y <= STEP || top - p.y > 1.0) return false;
    // look for the far side, within 1.6 m: back down near her own height
    let peak = top, lx = null, lz = null, ly = 0;
    for (let d = 0.35; d <= 1.6; d += 0.1) {
      const x = p.x + fx * (p.r + d), z = p.z + fz * (p.r + d), h = g.maxAt(x, z, 0.12);
      if (h > 50) return false;
      if (h > p.y + STEP) { peak = Math.max(peak, h); if (peak - p.y > 1.0) return false; continue; }
      if (h < p.y - 1.2) return false;
      const bx = p.x + fx * (p.r + d + p.r + 0.05), bz = p.z + fz * (p.r + d + p.r + 0.05), bh = g.maxAt(bx, bz, p.r);
      if (bh > 50 || Math.abs(bh - h) > STEP || !landingOK(p, g, bx, bz, bh)) return false;
      lx = bx; lz = bz; ly = bh; break;
    }
    if (lx == null) return false;
    p.move = { kind: "vault", t: 0, dur: clamp(Math.hypot(lx - p.x, lz - p.z) / Math.max(4, p.speed) * 1.2, 0.3, 0.5), x0: p.x, z0: p.z, y0: p.y, x1: lx, z1: lz, y1: ly, peak: peak + 0.22, sp: p.speed };
    p.vy = 0; Sound.sfx("vault"); return true;
  }
  const sm01 = (k) => k * k * (3 - 2 * k);
  function stepMove(p, dt) {
    const m = p.move; m.t += dt; const k = Math.min(1, m.t / m.dur);
    if (m.kind === "climb") {
      // hands on the edge and up (first 60%), then a knee over and onto the top
      const up = sm01(Math.min(1, k / 0.6)), over = sm01(Math.max(0, (k - 0.45) / 0.55));
      p.y = m.y0 + (m.y1 - m.y0) * up; p.x = m.x0 + (m.x1 - m.x0) * over; p.z = m.z0 + (m.z1 - m.z0) * over;
    } else {
      const u = sm01(k) * 0.4 + k * 0.6;
      p.x = m.x0 + (m.x1 - m.x0) * u; p.z = m.z0 + (m.z1 - m.z0) * u;
      const base = m.y0 + (m.y1 - m.y0) * k, h = m.peak - Math.max(m.y0, m.y1);
      p.y = base + Math.sin(Math.PI * k) * (Math.max(m.y0, m.y1) - base + h);
    }
    p.speed = m.kind === "vault" ? m.sp : 0.3;
    if (k >= 1) {
      p.x = m.x1; p.z = m.z1; p.y = m.y1; p.vy = 0; p.ground = true; p.airT = 0; p.camY = p.y;
      if (m.kind === "vault") { const [fx, fz] = _dir(p); p.vx = fx * m.sp; p.vz = fz * m.sp; dust(p.x, p.y, p.z, 4, 0.8); if (p.c) p.c.squash = 0.25; }
      else { p.vx = p.vz = 0; if (p.c) p.c.squash = 0.35; dust(p.x, p.y, p.z, 3, 0.5); }
      p.move = null;
    }
  }
  // little clay-coloured dust puffs (run, skid, landing)
  const puffs = [];
  let puffTex = null;
  function dust(x, y, z, n = 1, spread = 0.4) {
    if (!puffTex) {
      const cv = document.createElement("canvas"); cv.width = cv.height = 64; const x2 = cv.getContext("2d"), gr = x2.createRadialGradient(32, 32, 2, 32, 32, 30);
      gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.55, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64); puffTex = new THREE.CanvasTexture(cv);
    }
    for (let i = 0; i < n; i++) {
      let s = puffs.find((q) => q.life <= 0);
      if (!s) { if (puffs.length >= 40) return; s = { sp: new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: "#cdb48e", transparent: true, depthWrite: false, opacity: 0 })), life: 0 }; s.sp.renderOrder = 3; puffs.push(s); }
      if (s.sp.parent !== scene) scene.add(s.sp);
      const a = Math.random() * Math.PI * 2, r = Math.random() * spread * 0.5;
      s.sp.position.set(x + Math.cos(a) * r, y + 0.08, z + Math.sin(a) * r); s.vx = Math.cos(a) * spread * 0.9; s.vz = Math.sin(a) * spread * 0.9;
      s.life = s.max = 0.45 + Math.random() * 0.25; s.sp.visible = true;
    }
  }
  function puffsUpdate(dt) {
    for (const s of puffs) {
      if (s.life <= 0) continue;
      s.life -= dt; const k = 1 - s.life / s.max;
      s.sp.position.x += s.vx * dt; s.sp.position.z += s.vz * dt; s.sp.position.y += 0.35 * dt;
      const sc = 0.25 + k * 0.45; s.sp.scale.set(sc, sc * 0.8, sc); s.sp.material.opacity = 0.55 * (1 - k) * Math.min(1, k * 6);
      if (s.life <= 0) s.sp.visible = false;
    }
  }
  // Mary's body language: run lean, jump tuck, climb and vault arms, idle fidgets and a wave on the action button
  function playerPose(p, dt, mag) {
    const c = p.c; if (!c || !c.glb || p.pose) return;
    const L = c.arms[0].rotation, R = c.arms[1].rotation, F = c.fore, Bd = c.body.rotation, Hd = c.head.rotation;
    const armsFree = !L.x && !R.x && !L.z && !R.z;     // a carry pose (the water jar) keeps its arms
    const runT = p.running && p.ground && !p.move && p.speed > 4 ? 1 : 0;
    p.runK = lerp(p.runK || 0, runT, Math.min(1, dt * 8)); c.runK = p.runK;
    if (p.runK > 0.01) { Bd.x += 0.2 * p.runK; Hd.x -= 0.12 * p.runK; if (armsFree) { F[0].rotation.x = F[1].rotation.x = -1.1 * p.runK; L.z = 0.12 * p.runK; R.z = -0.12 * p.runK; } }
    if (p.skidT > 0) { Bd.x -= 0.28; Hd.x += 0.1; if (armsFree) { L.x = R.x = -1.1; L.z = 0.6; R.z = -0.6; } }
    const m = p.move;
    if (m) {
      const k = Math.min(1, m.t / m.dur);
      if (m.kind === "climb") {
        const pull = k < 0.6 ? k / 0.6 : 1 - (k - 0.6) / 0.4;
        if (armsFree) { L.x = R.x = -2.7 + pull * 1.4; L.z = 0.15; R.z = -0.15; F[0].rotation.x = F[1].rotation.x = -0.4 - pull * 0.6; }
        Bd.x += 0.15 + pull * 0.2; c.tuck = k > 0.35 ? Math.sin(Math.PI * Math.min(1, (k - 0.35) / 0.65)) : 0.2;
      } else {
        // one hand down on the wall top, the other out for balance, knees tucked
        if (armsFree) { R.x = -0.9 + Math.sin(Math.PI * k) * 0.3; R.z = -0.35; L.x = -1.6; L.z = 0.9; F[0].rotation.x = -0.3; }
        Bd.x += 0.3 * Math.sin(Math.PI * k); Bd.z = -0.2 * Math.sin(Math.PI * k); c.tuck = Math.sin(Math.PI * k);
      }
      return;
    }
    if (!p.ground) {
      // rising: knees up; falling: legs reach down for the ground
      c.tuck = p.vy > 0 ? 0.7 : Math.max(0, 0.5 + p.vy * 0.08);
      Bd.x += p.vy > 0 ? -0.06 : 0.08;
    }
    // holding a new item up over her head (itemGet)
    if (p.holdT > 0) {
      p.holdT -= dt; const e = Math.min(1, (2.4 - p.holdT) * 6, p.holdT * 5);
      if (armsFree) { L.x = R.x = -2.9 * e; L.z = 0.32 * e; R.z = -0.32 * e; F[0].rotation.x = F[1].rotation.x = -0.25 * e; }
      Hd.x -= 0.22 * e; Bd.x -= 0.06 * e; return;
    }
    // the wave (action button with nothing to do here)
    if (p.waveT > 0) {
      p.waveT -= dt; const w = p.waveT;
      if (armsFree) { R.x = -2.5; R.z = -0.35 + Math.sin(w * 18) * 0.25; F[1].rotation.x = -0.35; }
      Hd.y += 0.15; return;
    }
    // idle: after a few still seconds she looks about, smooths her veil, or rises on her toes and stretches
    if (p.ground && p.speed < 0.1 && mag < 0.05 && !lock) p.idleT = (p.idleT || 0) + dt; else { p.idleT = 0; p.fidget = null; }
    if (p.idleT > 4.5 && !p.fidget) { p.fidget = { kind: ["look", "veil", "stretch", "look", "sway"][(p.fidgetN = ((p.fidgetN || 0) + 1)) % 5], t: 0 }; }
    if (p.fidget) {
      const f = p.fidget; f.t += dt; const D = f.kind === "look" ? 3.2 : 2.4, k = f.t / D, e = Math.sin(Math.PI * Math.min(1, k));
      if (f.kind === "look") { Hd.y += Math.sin(k * Math.PI * 2) * 0.55 * e; Hd.x -= 0.08 * e; }
      else if (f.kind === "veil" && armsFree) { R.x = -2.3 * e; R.z = -0.3 * e; F[1].rotation.x = -1.6 * e; Hd.z = 0.08 * e; Hd.x = 0.08 * e; }
      else if (f.kind === "stretch" && armsFree) { L.x = R.x = -2.8 * e; L.z = 0.25 * e; R.z = -0.25 * e; Bd.x -= 0.1 * e; Hd.x -= 0.15 * e; }
      else if (f.kind === "sway") { Bd.z = Math.sin(k * Math.PI * 2) * 0.07 * e; Hd.y = Math.sin(k * Math.PI * 2) * 0.12 * e; }
      if (k >= 1) { p.fidget = null; p.idleT = 0.5 + Math.random() * 2; }
    }
  }
  function controlPlayer(dt) {
    const p = player, g = maps[p.map].grid.fine;
    let ax = 0, az = 0;
    const free = !lock && !paused && !p.move;
    if (!lock && !paused) { const a = Input.axis(); ax = a.x; az = a.y; }
    const mag = Math.min(1, Math.hypot(ax, az));
    // run: hold the run button (B / RT / Shift); on a touch screen, the stick pushed (nearly) all the way.
    // The touch run latches: it starts at 0.85 and keeps going until the stick comes back under 0.5. With one
    // threshold (0.93) a thumb that relaxed a few pixels stopped the run, and since the stick's base follows the
    // thumb outward, the only way back to a run was to re-centre the stick (Bobby's report, 2026-12-19)
    const touchRun = Input.device() === "touch" && mag > (p.touchRun ? 0.5 : 0.85);
    p.touchRun = touchRun;
    p.running = !lock && mag > 0.3 && (Input.held("run") || touchRun);
    const runMul = p.ground ? (p.running ? MOVE.run : 1) : (p.airRun ? MOVE.run : 1);
    const max = (p.baseSpeed || 4.4) * (p.speedMul || 1) * runMul;
    const sm = p.running && touchRun ? 1 : mag;          // a latched touch run keeps full speed while the thumb relaxes a little
    const tvx = mag > 0.05 ? ax / Math.max(mag, 1e-6) * sm * max : 0, tvz = mag > 0.05 ? az / Math.max(mag, 1e-6) * sm * max : 0;
    // a sharp turn at a run: she digs her heels in and skids round
    if (p.ground && p.speed > 5 && mag > 0.5 && (tvx * p.vx + tvz * p.vz) < -0.3 * p.speed * max && !(p.skidT > 0)) { p.skidT = 0.22; Sound.sfx("skid"); dust(p.x, p.y, p.z, 3, 0.6); }
    if (p.skidT > 0) p.skidT -= dt;
    const acc = p.skidT > 0 ? 14 : mag > 0.05 ? (p.running ? 20 : 16) : (p.speed > 5 ? 10 : 22);     // a short slide when stopping from a run
    if (mag > 0.15 && !(p.skidT > 0.1) && !p.move) { p.face = Math.atan2(ax, az); p.turn = p.face; }

    // in the air against a ledge in reach: grab it and pull up (checked before moving, so she never pops up through the edge)
    if (!lock && !paused && !p.move && !p.ground && tryClimb(p, g, mag)) { Input.pressed("hop"); Input.pressed("jump"); p.jumpBuf = 0; playerPose(p, dt, mag); return; }
    if (!p.move) {
      p.vx += clamp(tvx - p.vx, -acc * dt, acc * dt); p.vz += clamp(tvz - p.vz, -acc * dt, acc * dt);
      if (!p.ground) { p.vx = lerp(p.vx, tvx, Math.min(1, dt * MOVE.steer)); p.vz = lerp(p.vz, tvz, Math.min(1, dt * MOVE.steer)); }
      const bx = p.x, bz = p.z;
      moveEnt(p, p.vx * dt, p.vz * dt);
      const rvx = (p.x - bx) / Math.max(dt, 1e-4), rvz = (p.z - bz) / Math.max(dt, 1e-4);
      if (Math.abs(rvx) < Math.abs(p.vx) * 0.3) p.vx *= 0.6;
      if (Math.abs(rvz) < Math.abs(p.vz) * 0.3) p.vz *= 0.6;
      p.speed = Math.hypot(rvx, rvz);
    }
    // jump: buffered, with coyote time; letting go early cuts it short
    if (!lock && !paused) { if (Input.pressed("hop")) p.jumpBuf = MOVE.buffer; }
    else if (lock && !api.mgInput) Input.pressed("hop");          // a mini-game may read the hop button itself
    Input.pressed("jump");
    if (p.ground) p.coyote = MOVE.coyote; else p.coyote = (p.coyote || 0) - dt;
    if (p.jumpBuf > 0) {
      p.jumpBuf -= dt;
      if (free && (p.ground || p.coyote > 0) && p.vy <= 0.01) {
        p.vy = MOVE.jumpV; p.ground = false; p.coyote = 0; p.jumpBuf = 0; p.cutDone = false; p.jumpFrom = p.y; p.airRun = p.running;
        Sound.sfx("jump"); if (p.c) p.c.squash = -0.4; if (p.running) dust(p.x, p.y, p.z, 2, 0.4);
      }
    }
    if (!p.ground && p.vy > 0 && !p.cutDone && !Input.held("hop") && p.jumpFrom != null) { p.vy *= MOVE.cut; p.cutDone = true; }
    if (p.move) { stepMove(p, dt); playerPose(p, dt, mag); return; }
    if (free && p.ground && tryVault(p, g, mag)) { playerPose(p, dt, mag); return; }
    const wasAir = !p.ground;
    { if (p.ground && !rescuing && g.maxAt(p.x, p.z, p.r) <= p.y + STEP && g.at(p.x, p.z) >= p.y - 0.05 && g.maxAt(p.x, p.z, p.r * 0.9) <= p.y + 0.05 && Math.min(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => g.at(p.x + a * p.r, p.z + b * p.r))) >= p.y - 0.05) p.safe = { map: p.map, x: p.x, z: p.z, y: p.y }; }   // last spot where she stood freely
    const vyBefore = p.vy;
    p.fallMul = MOVE.fall;
    if (!p.ghost) gravity(p, dt);                     // passing through a doorway on a set path: keep her feet at the doorstep (the house top under the door frame lifted her onto the roof, Bobby 2026-12-19)
    if (p.ground) { p.jumpFrom = null; p.camY = p.y; }
    if (p.ground && wasAir) { if (vyBefore < -4.5) { dust(p.x, p.y, p.z, Math.min(6, 2 + Math.round(-vyBefore / 3)), 0.7); Sound.sfx("land"); } }
    if (p.camY == null) p.camY = p.y;
    if (!p.ground && p.y < p.camY - 0.05) p.camY = p.y;      // falling below where she started: the view follows down
    if (p.ground) unwedge(p);
    p.openT = (p.openT || 0) + dt;
    if (p.ground && !rescuing && p.openT > 1 && p.safe && p.safe.x === p.x) { p.openT = 0; if (reachCount(p, 640) >= 640) p.safeOpen = { ...p.safe }; }
    // landed after a real drop: if the spot has no way out (a gap between houses), lift her back to where she jumped from
    // (no rescue on landing any more: a normal hop down a terrace must never trigger it)
    // pushing for a while without getting anywhere, on the ground, in a spot with no way out: lift her back
    if (!lock && p.ground && mag > 0.6 && p.speed < 0.15) { p.stuckLong = (p.stuckLong || 0) + dt; if (p.stuckLong > 3 && p.safeOpen && p.safeOpen.map === p.map) { p.stuckLong = 0; if (reachCount(p, 640) < 640) rescue(p, p.safeOpen); } } else if (p.speed > 0.5) p.stuckLong = 0;
    // safety net: pushing hard against something without moving for a while gives a free hop out of any snag
    if (!lock && mag > 0.6 && p.ground && p.speed < 0.15) { p.stuckT = (p.stuckT || 0) + dt; if (p.stuckT > 1.4) { p.stuckT = 0; p.vy = 6.4; p.ground = false; p.vx = tvx * 0.6; p.vz = tvz * 0.6; } } else p.stuckT = 0;
    // footsteps (quicker and dustier at a run)
    if (p.ground && p.speed > 1) { p.stepT = (p.stepT || 0) + dt * p.speed; if (p.stepT > (p.speed > 5 ? 1.9 : 1.5)) { p.stepT = 0; Sound.sfx("step"); if (p.speed > 5) dust(p.x - Math.sin(p.face) * 0.2, p.y, p.z - Math.cos(p.face) * 0.2, 1, 0.3); } }
    playerPose(p, dt, mag);
  }

  // ---------------------------------------------------------------- per frame
  // Performance mode turns the sun's shadows off; a soft round shadow under each person and animal keeps them
  // standing on the ground instead of floating. One shared texture and material, so they cost almost nothing.
  let blobGeo = null, blobMat = null;
  // farther off than their sun shadow reaches, people keep the soft one, so no shadow blinks on or off as Mary comes near
  const farShade = (e) => !!(e.c && e.c.glb && e !== player && e.c.shadow === false && e.map === "out");
  function blobUpdate(e) {
    const want = (QUALITY[perf.level].noShadow || farShade(e)) && (e.kind === "player" || e.kind === "npc" || e.kind === "animal") && e.mesh.visible && e.pose !== 2 && maps[e.map];
    if (!want) { if (e.blob) e.blob.visible = false; return; }
    if (!e.blob) {
      if (!blobMat) {
        // drawn in the shader (darkest in the middle, fading to nothing at the rim), so no texture is needed
        blobMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
          vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
          fragmentShader: "varying vec2 vUv; void main(){ float d = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(0.06, 0.04, 0.02, 0.62 * (1.0 - smoothstep(0.4, 1.0, d))); }" });
        blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
      }
      e.blob = new THREE.Mesh(blobGeo, blobMat); e.blob.castShadow = false; e.blob.receiveShadow = false; e.blob.renderOrder = 1;
    }
    const b = e.blob, par = maps[e.map].group; if (b.parent !== par) par.add(b);
    const gy = e.ground ? e.y : gridFor(e).maxAt(e.x, e.z, 0.05), up = Math.max(0, e.y - gy);
    const r = (e.r || 0.32) * 4.4 * Math.max(0.5, 1 - up * 0.35);
    b.visible = true; b.position.set(e.x, (gy > 50 ? e.y : gy) + 0.08, e.z); b.scale.set(r, 1, r);
  }
  function animateEnt(e, dt) {
    if (e.mesh && (e.blob || QUALITY[perf.level].noShadow || farShade(e))) blobUpdate(e);
    if (!e.mesh || e.pose === 2) return;          // pose 2: a cutscene moves the mesh by hand
    e.mesh.position.set(e.x, e.y, e.z);
    if (e.c && (!e.pose || e.c.glb)) {
      if (!e.pose) e.c.turn = e.mesh.rotation.y + angDiff(e.mesh.rotation.y, e.turn);
      let lod = 1;
      if (e.c.glb && e !== player && player) {
        // clay figures far from Mary: a cheaper skeleton update and no shadow (both scale with quality)
        const d = Math.hypot(e.x - player.x, e.z - player.z), Q = QUALITY[perf.level];
        lod = d > Q.animFar ? 3 : d > Q.animFar * 0.6 ? 2 : 1;
        Figures.setShadow(e.c, d < Q.figShadow);
      }
      (e.c.glb ? Figures : Blocky).animate(e.c, { speed: e.pose ? 0 : clamp(e.speed / 5, 0, 1.5), air: e.move ? 0 : e.ground || (e.vy <= 0 && (e.airT || 0) < 0.12) ? 0 : e.vy, dt, t: t + (e.seed || 0), lod });
      if (e.carryPose && !e.pose) e.carryPose(e);
    } else if (e.anim) e.anim(e, dt);
  }
  // ---------------------------------------------------------------- frame rate: an optional readout, and quality that adapts to the machine
  // Each step down costs little to the eye: shadows refresh less often, far figures skip the shadow pass and
  // animate at a lower rate, then the picture is drawn at a lower resolution (the browser scales it up).
  // After a long smooth stretch it tries one step up again, and goes back if that step was too slow.
  const QUALITY = [
    // Ultra (Bobby 2026-12-18, for strong computers; only when picked, Auto tops out at High): shadows twice as
    // sharp, everyone in view animated and shadowed, the sharpest texture filtering, and with Resolution on Auto
    // the picture is drawn at the screen's own size
    { scale: 1.0, shadowMap: 4096, shadowEvery: 1, figShadow: 40, animFar: 60, post: true, aniso: 16, native: true },
    { scale: 1.0, shadowMap: 2048, shadowEvery: 1, figShadow: 30, animFar: 20, post: true },
    // Every level redraws the shadows every frame: refreshing them less often made moving people's shadows lag
    // behind and jump after them (Bobby's iPhone 16 Pro on Low, 2026-12-18). Lower levels use a smaller shadow
    // map instead, which is what saves the time.
    { scale: 1.0, shadowMap: 2048, shadowEvery: 1, figShadow: 28, animFar: 14, post: true },
    { scale: 0.85, shadowMap: 1536, shadowEvery: 1, figShadow: 16, animFar: 12 },
    { scale: 0.72, shadowMap: 1536, shadowEvery: 1, figShadow: 12, animFar: 10 },
    { scale: 0.6, shadowMap: 1024, shadowEvery: 1, figShadow: 9, animFar: 8 },
    { scale: 0.5, shadowMap: 1024, shadowEvery: 1, figShadow: 7, animFar: 6 },
    // Performance (Bobby 2026-12-18: "Low still runs like garbage" on an Intel UHD 630 PC). Everything a weak
    // graphics chip struggles with goes: no sun shadows at all (soft round shadows under people instead, so nobody
    // floats), one texture copy per ground pixel instead of three, no edge smoothing, a smaller picture drawn from
    // Standard size whatever the Resolution setting, and far figures animate less often. If it still can't keep
    // up, it holds a steady 30 fps rather than jumping between speeds, which looks smoother.
    { scale: 0.55, shadowMap: 512, shadowEvery: 8, figShadow: 0, animFar: 5, noShadow: true, lite: true, base720: true, cap: true },
  ];
  // Options > Graphics: "Detail" pins a level (or Auto adapts), "Resolution" sets the size the levels scale from
  const FIXED = { ultra: 0, high: 1, medium: 3, low: 5, performance: 7 };
  const AUTO_TOP = 1;          // Auto never climbs above High
  const gset = (k) => (typeof Settings !== "undefined" && Settings.get(k)) || "auto";
  const touchy = () => matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600;
  let BASE_W = 1280, BASE_H = 720, viewShape = 0;          // viewShape: the stage's width over its height when the picture was last sized
  function perfLite() { return gset("graphics") === "performance"; }
  function baseSize() {
    // sized for 16:9, then given the stage's own shape: a wide phone gets more columns, a squarer screen more rows
    size169(); viewShape = aspect();
    if (viewShape > WIDE) BASE_W = Math.round(BASE_H * viewShape); else BASE_H = Math.round(BASE_W / viewShape);
  }
  function size169() {
    if (QUALITY[perf.level].base720) { BASE_W = 1280; BASE_H = 720; return; }
    let r = gset("resolution");
    if (r === "auto") r = QUALITY[perf.level].native ? "screen" : touchy() ? "720" : "1080";
    if (r === "screen") {
      const c = ui.gl, dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.min(3200, Math.max(1280, Math.round((c.clientWidth || 1280) / spread() * dpr)));
      BASE_W = w; BASE_H = Math.round(w * 9 / 16);
    } else if (r === "1080") { BASE_W = 1920; BASE_H = 1080; }
    else { BASE_W = 1280; BASE_H = 720; }
  }
  const perf = { cap: false, capLow: 0, capAt: 0, acc: 0, n: 0, fps: 60, level: 0, low: 0, high: 0, show: false, el: null, frame: 0, ms: 0, banned: {}, tried: 0, lock: null, gpu: "", fell: null, rest: 0, restFor: 60000,
    full: 60, asked: -1e9, probe: null, capUntil: 0, capFor: 20000, banFor: 300000, slowLog: [] };          // full: pictures a second this screen really gives (askScreen)
  perf.level = AUTO_TOP;
  try { const q = localStorage.getItem("wwj.quality3"); if (q != null && QUALITY[+q]) perf.level = Math.max(AUTO_TOP, +q); } catch (_) {}
  perf.counter = (() => { try { return localStorage.getItem("wwj.fps2") === "1"; } catch (_) { return false; } })();   // off by default (Bobby, 2026-12-12); Pause > FPS counter turns it on
  document.addEventListener("keydown", (e) => { if (running && (e.key === "F3" || e.key === "`")) { perf.show = !perf.show; e.preventDefault(); if (perf.el) perf.el.hidden = !(perf.show || perf.counter); } });
  // How often does the screen itself ask for a picture? In Low Power Mode an iPhone asks 30 times a second, and no lower
  // quality makes that faster. Seven beats with nothing drawn tell (about a tenth of a second), at most once in three minutes.
  function askScreen(now) {
    const p = perf.probe; if (p.at) p.t.push(now - p.at); p.at = now;
    if (p.t.length < 7) return; const m = p.t.slice(2).sort((a, b) => a - b)[1]; perf.full = m > 26 ? 30 : 60; perf.probe = null; perf.acc = 0; perf.n = 0; perf.low = 0; perf.capLow = 0;
  }
  function askFirst() { if (performance.now() - perf.asked < 180000) return false; perf.asked = performance.now(); perf.probe = { at: 0, t: [] }; return true; }
  const banned = (lv) => perf.banned[lv] > performance.now();
  function perfUpdate(dt) {
    perf.frame++;
    const Q = QUALITY[perf.level];
    renderer.shadowMap.needsUpdate = perf.frame % Q.shadowEvery === 0;
    perf.acc += perf.rawDt || dt; perf.n++;
    if (perf.show && perf.el && perf.frame % 6 === 0) {
      const a = Input.axis(), i = renderer.info.render;
      perf.el.textContent = `${Math.round(perf.fps)} fps · quality ${QUALITY.length - perf.level}/${QUALITY.length} · ${Math.round(BASE_W * Q.scale)}x${Math.round(BASE_H * Q.scale)}${Q.lite ? " · performance" : ""}${perf.cap ? " · 30 cap" : ""}\n${i.calls} draws · ${Math.round(i.triangles / 1000)}k tris · cpu ${perf.ms.toFixed(1)} ms\n${perf.gpu.replace(/^ANGLE \((.*)\)$/, "$1").slice(0, 60)}${perf.software ? " (SOFTWARE: no graphics card)" : ""}\nmove ${a.x.toFixed(2)},${a.y.toFixed(2)}\n` + (Input.debug ? Input.debug() : "");
    }
    if (perf.acc < 0.5) return;
    perf.fps = perf.n / perf.acc; perf.acc = 0; perf.n = 0; if (perf.fps > perf.full * 1.15) perf.full = 60;          // Low Power Mode was turned off
    if (window.Report && !lock && perf.lock == null) Report.fps(perf.fps, perf.level, QUALITY.length);
    if (!perf.el) { perf.el = document.createElement("div"); perf.el.className = "vg-fps"; perf.el.style.cssText = "position:absolute;left:calc(env(safe-area-inset-left, 0px) + 8px);top:calc(env(safe-area-inset-top, 0px) + 8px);font:700 12px/1.35 monospace;white-space:pre;color:#9f9;background:rgba(0,0,0,.55);padding:4px 6px;border-radius:6px;text-shadow:0 1px 2px #000;z-index:9;pointer-events:none"; ui.screen.appendChild(perf.el); perf.el.hidden = !(perf.show || perf.counter); }
    if (!perf.show) perf.el.textContent = `${Math.round(perf.fps)} fps · quality ${QUALITY.length - perf.level}/${QUALITY.length}` + (perf.err ? `\n⚠ ${perf.err}` : "");
    // A phone in Low Power Mode (or a browser saving energy) draws 30 pictures a second whatever the game asks of it. That
    // looked just like a slow graphics chip, so Auto went down to its blurriest level for nothing, and stayed there. If
    // the lowest level turns out no faster than the one it started from, the picture goes back up and Auto rests a while.
    if (perf.fell && perf.level === QUALITY.length - 1 && perf.lock == null && !lock && gset("graphics") === "auto") {
      if (perf.fps > 50) perf.fell = null;
      else if (++perf.fell.n >= 3) {
        const f = perf.fell; perf.fell = null;
        if (f.fps > perf.fps * 0.87) { perf.rest = performance.now() + perf.restFor; perf.restFor = Math.min(600000, perf.restFor * 3); setQuality(f.level); return; }
      }
      if (perf.fell) return;
    }
    // Performance mode: when the screen's full rate can't be held, settle on an even 30 (every other refresh)
    // (and look again after a while: one slow spell used to hold the game at 30 for the rest of the visit)
    if (perf.cap && performance.now() > perf.capUntil) { perf.cap = false; perf.capLow = 0; perf.low = perf.high = 0; return; }
    if (Q.cap && !perf.cap && perf.lock == null && perf.fps < perf.full * 0.83) { if (++perf.capLow >= 4 && !askFirst()) { perf.cap = true; perf.capLow = 0; perf.capUntil = performance.now() + perf.capFor; perf.capFor = Math.min(600000, perf.capFor * 3); } } else if (!perf.cap) perf.capLow = 0;
    if (perf.cap) return;
    if (lock || perf.lock != null || gset("graphics") !== "auto") return;          // cutscenes, the first second after a change, and a pinned detail level don't count
    if (perf.fps < perf.full * 0.8) {
      perf.high = 0; if (performance.now() < perf.rest) return;
      if (++perf.low >= 3 && perf.level < QUALITY.length - 1 && !askFirst()) {
        // a step up that turned out too slow is not tried again this session
        if (perf.tried && perf.tried === perf.level) { perf.banned[perf.level] = performance.now() + perf.banFor; perf.banFor *= 3; }
        if (!perf.fell) perf.fell = { level: perf.level, fps: perf.fps, n: 0 };
        setQuality(Math.min(QUALITY.length - 1, perf.level + (perf.fps < perf.full * 0.5 ? 2 : 1)));          // far too slow: get there in fewer steps
      }
    } else {
      perf.low = 0; perf.fell = null;
      if (perf.fps > perf.full * 0.95 && perf.level > AUTO_TOP && !banned(perf.level - 1)) {
        if (++perf.high >= 24) { perf.high = 0; setQuality(perf.level - 1); }
      } else perf.high = 0;
    }
  }
  if (window.Report) Report.provide(() => running ? { village: true, map: cur && cur.id, fps: Math.round(perf.fps), quality: `${QUALITY.length - perf.level}/${QUALITY.length}`, gpu: perf.gpu, softwareGPU: !!perf.software, paused, cutscene: lock > 0,
    at: player ? [player.x, player.y, player.z].map((v) => Math.round(v * 10) / 10).join(", ") : "", detail: gset("graphics"), screenHz: Math.round(perf.full), held30: perf.cap, stutters: perf.slowLog.join("; ") } : {});
  // Options > Report a problem opened from inside the village gets a picture of the game too
  if (window.Report && Report.snapper) Report.snapper(() => { if (!running || !renderer) return null; renderFrame(); return ui.gl.toDataURL("image/jpeg", 0.8); });
  window.addEventListener("wwj:setting", (e) => {
    const k = e.detail && e.detail.k;
    if (k !== "graphics" && k !== "resolution" && k !== "*") return;
    perf.banned = {}; perf.tried = 0; perf.fell = null; perf.rest = 0; still = null;
    if (k !== "resolution" && gset("graphics") === "auto") perf.level = AUTO_TOP;          // Auto starts from the top again and steps down if needed
    applyQuality(); clearTimeout(perf.lock); perf.lock = setTimeout(() => { perf.lock = null; perf.acc = 0; perf.n = 0; }, 1500);
  });
  window.addEventListener("resize", () => { if (gset("resolution") === "screen") applyQuality(); });
  // Some steps change how every surface is drawn (the glow pass at the top levels, no sun shadows at the bottom one), so
  // every shader has to be built again, which froze the picture just when the game was trying to run smoother. Auto now
  // has them built in the background first and switches when they're ready.
  function setQuality(lv) {
    if (perf.switching) return;
    const from = perf.level, A = QUALITY[from], B = QUALITY[lv], post = postOn();
    perf.level = lv; const post2 = postOn(); perf.level = from;
    if ((post === post2 && !A.noShadow === !B.noShadow) || !cur || perf.software) { stepQuality(lv); return; }
    perf.switching = true; perf.low = perf.high = 0; let fresh = [];
    try {
      const had = new Set(renderer.info.programs); let lamps = false; cur.group.traverse((o) => { if (o.isLight) lamps = true; });
      const cast = sun.castShadow, rt = renderer.getRenderTarget();
      sun.castShadow = !B.noShadow; renderer.setRenderTarget(post2 ? POST.rt || (perf.level = lv, postSize(), perf.level = from, POST.rt) : null);
      try { if (lamps) renderer.compile(scene, camera); else renderer.compile(cur.group, camera, scene); } finally { sun.castShadow = cast; renderer.setRenderTarget(rt); }
      fresh = renderer.info.programs.filter((p) => !had.has(p));
    } catch (e) { /* the step itself still works, it only stalls once */ }
    const t0 = performance.now(), go = () => {
      if (performance.now() - t0 < 4000 && !fresh.every((p) => p.isReady())) { setTimeout(go, 50); return; }
      perf.switching = false; if (running && perf.level === from && gset("graphics") === "auto") stepQuality(lv);
    };
    setTimeout(go, 50);
  }
  function stepQuality(lv) {
    const up = lv < perf.level;
    perf.level = lv; perf.low = 0; perf.high = 0; perf.tried = up ? lv : 0;          // a step up is on trial (perfUpdate)
    try { localStorage.setItem("wwj.quality3", String(lv)); } catch (_) {}
    applyQuality();
    perf.lock = setTimeout(() => { perf.lock = null; perf.acc = 0; perf.n = 0; }, up ? 2500 : 1000);          // a step up gets time to settle before it is judged
  }
  // how sharp a picture stays at a slant: told to the graphics chip directly. Sending every picture again just for this
  // stopped the game for a moment at each change of quality.
  function sharpen(t, a) {
    t.anisotropy = a; const tex = renderer.properties.get(t).__webglTexture, x = renderer.extensions.get("EXT_texture_filter_anisotropic"); if (!tex || !x) return;
    const gl = renderer.getContext(); renderer.state.activeTexture(); renderer.state.bindTexture(gl.TEXTURE_2D, tex); gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, a);
  }
  function applyQuality() {
    if (!renderer) return;
    const g = gset("graphics"); if (g in FIXED) perf.level = FIXED[g];
    baseSize();
    const Q = QUALITY[perf.level];
    renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
    if (!Q.cap) perf.cap = false;
    sun.castShadow = !Q.noShadow; DETAIL.uLite.value = Q.lite ? 1 : 0;
    if (PHT) for (const k in PHT) { const a = Q.lite ? 1 : Q.aniso ? Math.min(Q.aniso, renderer.capabilities.getMaxAnisotropy()) : RICH ? 8 : 4; if (PHT[k].anisotropy !== a) sharpen(PHT[k], a); }
    if (sun.shadow.mapSize.x !== Q.shadowMap) { sun.shadow.mapSize.set(Q.shadowMap, Q.shadowMap); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    const w = Math.round(BASE_W * Q.scale), h = Math.round(BASE_H * Q.scale);
    if (ui.gl.width !== w || ui.gl.height !== h) renderer.setSize(w, h, false);
    postSize();
  }

  // ---------------------------------------------------------------- the finish: a soft glow and a gentle grade
  // Bobby 2026-12-18 ("look like the renders"): Blender's renders glow a little where the sun is brightest and
  // darken softly at the corners. At the top two quality levels the frame is drawn into an off-screen picture
  // first, then a glow from its brightest parts (worked out at a quarter size, so it's cheap), a touch of warmth
  // and colour, and a soft vignette go on top. Lower levels draw straight to the screen as before. Nothing moves:
  // the glow and vignette are fixed, so they can't make anyone motion sick. ?post=0 / ?post=1 forces it off or on.
  const POST = { rt: null, a: null, b: null, quad: null, cam: null, bright: null, blur: null, out: null, w: 0, h: 0, ok: null,
    force: (() => { const m = /[?&]post=([01])/.exec(location.search); return m ? m[1] === "1" : null; })() };
  function postOn() {
    if (!renderer) return false;
    if (POST.ok === null) {
      const gl = renderer.getContext();
      POST.ok = renderer.capabilities.isWebGL2 && !!(renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float"));
      POST.ok = POST.ok && !!gl;
    }
    if (!POST.ok) return false;
    return POST.force != null ? POST.force : !!QUALITY[perf.level].post && !perf.software;
  }
  function postSize() {
    if (!postOn()) return;
    const w = ui.gl.width, h = ui.gl.height; if (POST.rt && POST.w === w && POST.h === h) return;
    POST.w = w; POST.h = h;
    const opt = { type: THREE.HalfFloatType, depthBuffer: false };
    if (!POST.rt) {
      POST.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
      POST.a = new THREE.WebGLRenderTarget(1, 1, opt); POST.b = new THREE.WebGLRenderTarget(1, 1, opt);
      const vs = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
      POST.bright = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, px: { value: new THREE.Vector2() } }, vertexShader: vs, depthTest: false, depthWrite: false,
        // four taps of the full picture per glow pixel, keeping only what is brighter than sunlit plaster
        fragmentShader: `uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
          vec3 b(vec2 o){ vec3 c = min(max(texture2D(t, vUv + o * px).rgb, 0.), 60.); float l = dot(c, vec3(.3,.59,.11)); return c * smoothstep(1.05, 2.2, l); }
          void main(){ gl_FragColor = vec4((b(vec2(-1.,-1.)) + b(vec2(1.,-1.)) + b(vec2(-1.,1.)) + b(vec2(1.,1.))) * .25, 1.); }` });
      POST.blur = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: vs, depthTest: false, depthWrite: false,
        fragmentShader: `uniform sampler2D t; uniform vec2 dir; varying vec2 vUv;
          void main(){ vec3 c = texture2D(t, vUv).rgb * .2270;
            c += (texture2D(t, vUv + dir * 1.3846).rgb + texture2D(t, vUv - dir * 1.3846).rgb) * .3162;
            c += (texture2D(t, vUv + dir * 3.2308).rgb + texture2D(t, vUv - dir * 3.2308).rgb) * .0703;
            gl_FragColor = vec4(c, 1.); }` });
      POST.out = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, glow: { value: null }, aspect: { value: 1 }, gS: { value: new THREE.Vector3(1, 1, 1) }, gL: { value: new THREE.Vector3(1, 1, 1) }, gA: { value: new THREE.Vector3(1.04, 1, 0.45) }, gV: { value: RICH ? 0.08 : 0.16 }, gT: { value: RICH ? 1.1 : 0 }, ...VGColor.post }, vertexShader: vs, depthTest: false, depthWrite: false,
        fragmentShader: `uniform sampler2D t, glow; uniform float aspect; uniform vec3 gS, gL, gA; uniform float gV, gT; uniform vec4 cA, cB; varying vec2 vUv;
          void main(){
            vec3 c = min(max(texture2D(t, vUv).rgb, 0.), 60.) + texture2D(glow, vUv).rgb * gA.z;
            gl_FragColor = vec4(c, 1.);
            #include <tonemapping_fragment>
            vec3 g = gl_FragColor.rgb;
            float l = dot(g, vec3(.2126,.7152,.0722));
            g *= 1. + gT * exp(-l * 16.);                                // deep shade opens up, so dark wood keeps its grain
            g = mix(vec3(l), g, gA.x);                                   // a little more colour
            g *= mix(gS, gL, smoothstep(.08, .7, l)); g = mix(vec3(.42), g, gA.y);    // the hour's own colours (js/vg-glow.js); 1 = as before
            { g = clamp(g, 0., 1.); float hi = max(g.r, max(g.g, g.b)), lo = min(g.r, min(g.g, g.b)), st = (hi - lo) / max(hi, .001);
              float gr = smoothstep(0., .25, (g.g - max(g.r * .92, g.b)) / max(hi, .001)), bl = smoothstep(0., .25, (g.b - g.r) / max(hi, .001));
              g = max(mix(vec3(dot(g, vec3(.2126,.7152,.0722))), g, 1. + cA.x * (1. - st) + cA.y * gr + cA.z * bl - cB.z * smoothstep(.55, .95, st) * step(g.b, g.g) * step(g.g, g.r)), 0.);
              g = mix(g, g * vec3(.86, 1.06, .8), gr * cB.x);
              vec3 q = sqrt(g); g = mix(q, q * q * (3. - 2. * q), cA.w); g *= g; g *= cB.y; }
            vec2 v = (vUv - .5) * vec2(aspect, 1.); g *= 1. - gV * smoothstep(.5, 1.1, length(v));    // soft corners
            gl_FragColor.rgb = clamp(g, 0., 1.);
            #include <colorspace_fragment>
          }` });
      POST.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), POST.bright); POST.quad.frustumCulled = false;
      POST.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    }
    POST.rt.setSize(w, h);
    const qw = Math.max(1, w >> 2), qh = Math.max(1, h >> 2);
    POST.a.setSize(qw, qh); POST.b.setSize(qw, qh);
    POST.bright.uniforms.px.value.set(1 / w, 1 / h); POST.out.uniforms.aspect.value = w / h;
  }
  function postPass(mat, target) { POST.quad.material = mat; renderer.setRenderTarget(target); renderer.render(POST.quad, POST.cam); }
  function postFinish() {
    const qw = POST.a.width, qh = POST.a.height, sa = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    POST.bright.uniforms.t.value = POST.rt.texture; postPass(POST.bright, POST.a);
    POST.blur.uniforms.t.value = POST.a.texture; POST.blur.uniforms.dir.value.set(1 / qw, 0); postPass(POST.blur, POST.b);
    POST.blur.uniforms.t.value = POST.b.texture; POST.blur.uniforms.dir.value.set(0, 1 / qh); postPass(POST.blur, POST.a);
    POST.blur.uniforms.t.value = POST.a.texture; POST.blur.uniforms.dir.value.set(2 / qw, 0); postPass(POST.blur, POST.b);
    POST.blur.uniforms.t.value = POST.b.texture; POST.blur.uniforms.dir.value.set(0, 2 / qh); postPass(POST.blur, POST.a);
    POST.out.uniforms.t.value = POST.rt.texture; POST.out.uniforms.glow.value = POST.a.texture; if (typeof VGGlow !== "undefined") VGGlow.grade(POST.out.uniforms); if (RICH) POST.out.uniforms.gT.value = VGColor.lift(); postPass(POST.out, null);
    renderer.shadowMap.autoUpdate = sa;
  }
  // Draw the frame, then the player again as a soft silhouette wherever a tree or roof hides her
  let ghostMat = null;
  function renderFrame() {
    // a mini-game with its own little 3D room (js/vg-spin.js) is drawn instead of the village while it runs
    if (viewShape !== aspect()) applyQuality();
    if (api.stageScene) { fitLens(api.stageScene.camera); renderer.render(api.stageScene.scene, api.stageScene.camera); return; }
    const pp = postOn() && (postSize(), POST.rt);
    if (RICH) VGColor.tick(lightNow, !!pp);
    if (pp) renderer.setRenderTarget(POST.rt);
    try { drawScene(); } finally { if (pp) postFinish(); }
    // the soft edge of the see-through circle leaves the canvas itself a little see-through there: make it whole again, or the page behind shines in
    if (!pp && HOLE.uVgSoft.value && renderer.capabilities.isWebGL2) { const gl = renderer.getContext(); gl.colorMask(false, false, false, true); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 1]); gl.colorMask(true, true, true, true); }
  }
  function drawScene() {
    if (player && !dio) setHole(0, player.x, player.y, player.z); else setHole(0);
    const o = chapter && chapter.hole && !dio ? chapter.hole(api) : null;
    if (o && o.map === cur.id) setHole(1, o.x, o.y, o.z); else setHole(1);
    VGView.look(camera, sun);
    renderer.render(scene, camera);
    if (!chapter || !chapter.ghost) return;          // the see-through circle replaced the silhouette pass
    if (!player || !player.mesh || !player.mesh.visible || !cur.occluders) return;
    // only when a tree crown stands between her and the camera (the camera looks from the south, above)
    if (!cur.occluders.some((o) => Math.abs(o.x - player.x) < o.r && player.z - o.z > -0.4 && player.z - o.z < o.r + 1.6)) return;
    if (!ghostMat) ghostMat = new THREE.MeshBasicMaterial({ color: "#fff2c8", transparent: true, opacity: 0.38, depthWrite: false, depthFunc: THREE.GreaterDepth, fog: false });
    const tagged = player.mesh.userData.ghost1;
    if (!tagged) { player.mesh.traverse((n) => n.layers.enable(1)); player.mesh.userData.ghost1 = true; }
    if (held && !held.mesh.userData.ghost1) { held.mesh.traverse((n) => n.layers.enable(1)); held.mesh.userData.ghost1 = true; }
    const bg = scene.background, ac = renderer.autoClear, sa = renderer.shadowMap.autoUpdate, nu = renderer.shadowMap.needsUpdate;
    scene.background = null; scene.overrideMaterial = ghostMat; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; camera.layers.set(1);
    renderer.render(scene, camera);
    camera.layers.set(0); scene.overrideMaterial = null; scene.background = bg; renderer.autoClear = ac; renderer.shadowMap.autoUpdate = sa; renderer.shadowMap.needsUpdate = nu && false;
  }
  function loop(now) {
    NAV.used = 0;
    if (!running) return;
    raf = requestAnimationFrame(loop);
    if (onHold) { last = now; return; }          // the cave dungeon is up (js/vg-cave.js): nothing here moves or draws
    // the 30 fps hold: skip every other screen refresh (time still adds up, so walking speed doesn't change)
    if (perf.cap) { if (now - perf.capAt < 1000 / 30 - 4) return; perf.capAt = now; }
    if (perf.probe) { askScreen(now); last = now; return; }
    const c0 = performance.now(), gap = now - last;
    try { loopBody(now); }
    catch (err) {
      // one bad frame must never freeze the game: note it (shown in the fps counter), still draw, and let input go
      if (!perf.err) console.error(err);
      if (window.Report) Report.error(err, { where: "frame" });
      perf.err = String((err && err.message) || err).slice(0, 80);
      try { if (perf.el) { perf.el.hidden = false; perf.el.textContent = "⚠ " + perf.err; } renderFrame(); } catch (_) { /* */ }
    }
    const took = performance.now() - c0; perf.ms += (took - perf.ms) * 0.1;
    // the last few stutters go along with a problem report: when, how long, and how much of it was the game's own thinking
    if (gap > 70 && gap < 5000 && !paused && perf.lock == null) { perf.slowLog.push(`${Math.round(now / 1000)}s ${Math.round(gap)}ms (own ${Math.round(perf.took || 0)}) level ${perf.level}`); if (perf.slowLog.length > 12) perf.slowLog.shift(); }
    perf.took = took;
  }
  // The right stick scrolls whatever long panel is showing in the pause menu (an item's text, the task log)
  function padScroll(dt) {
    const a = Input.axis2 ? Input.axis2() : { y: 0 }; if (!a.y) return;
    const els = [...ui.screen.querySelectorAll(".vg-pause *, .vg-qlog *, #vg-pause *, #vg-close [data-scroll]")].filter((el) => el.offsetParent !== null && el.scrollHeight > el.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(el).overflowY));
    for (const el of els) el.scrollTop += a.y * 700 * dt;
  }
  // How far to move the world this frame. The screen shows frames at a steady beat, but the browser's timer wobbles
  // around it (14 ms, then 19 ms), and moving by the timer made walking judder even at a full 60 fps. So the time is
  // rounded to whole beats of the screen, measured from the last frames, and what the rounding leaves over is paid back
  // a little at a time, so nothing runs fast or slow.
  const shownPrompt = { t: null, k: null, x: NaN, y: NaN };          // what the button prompt says now: the page is only touched when it changes
  const PACE = { last: [], beat: 1 / 60, n: 0, owed: 0 };
  function pace(raw) {
    const P = PACE;
    if (raw > 0.002 && raw < 0.1) { P.last[P.n++ % 40] = raw; if (P.n % 20 === 0) { const m = [...P.last].sort((a, b) => a - b)[P.last.length >> 1], l = P.last.filter((v) => Math.abs(v - m) < 0.45 * m); P.beat = l.reduce((a, v) => a + v, 0) / l.length; for (const hz of [120, 90, 60, 40, 30]) if (Math.abs(P.beat - 1 / hz) < 0.06 / hz) P.beat = 1 / hz; } }
    const k = Math.round(raw / P.beat); let dt = raw;
    if (raw > 0.05) P.owed = 0;          // a real pause: start again from here
    else if (k >= 1 && Math.abs(raw - k * P.beat) < 0.35 * P.beat) { dt = k * P.beat; P.owed += raw - dt; const most = (Math.abs(P.owed) > P.beat ? 0.1 : 0.02) * dt, pay = clamp(P.owed * 0.1, -most, most); P.owed -= pay; dt += pay; }
    return Math.min(1 / 20, dt);
  }
  // One part of the village going wrong must not stop the parts after it (the camera, the talk button, the drawing)
  function part(name, fn, a, b) {
    try { fn(a, b); }
    catch (err) { if (!perf.err) console.error(name, err); if (window.Report) Report.error(err, { where: name }); perf.err = `${name}: ${String((err && err.message) || err).slice(0, 70)}`; }
  }
  const chapterStep = (dt) => chapter.update(dt, api), mapStep = (dt) => cur.update(dt, api);
  // The pause menu lies over a still picture, so one drawing is enough: the phone rests while the game is paused.
  // It is drawn again when a setting or the screen's shape changes, and once a second in case the browser let go of it.
  let still = null, stillN = 0;
  function pausedFrame() {
    const k = ui.gl.width + "|" + ui.gl.height + "|" + aspect() + "|" + perf.level;
    if (k !== still || ++stillN >= 60) { stillN = 0; renderFrame(); still = ui.gl.width + "|" + ui.gl.height + "|" + aspect() + "|" + perf.level; }
  }
  function loopBody(now) {
    const raw = (now - (last || now)) / 1000; last = now; perf.rawDt = raw;
    // frame times snap to the screen's refresh when they're close, so timer noise doesn't become a speed wobble.
    // Camera and walk are unchanged (Bobby, 2026-12-12: no camera bounce, no faster steps)
    const dt = pace(raw);
    const ws = frameWaiters; frameWaiters = []; for (const f of ws) part("scene", f, dt);          // a scene that trips doesn't leave the others waiting for good
    if (paused) { clickAct = false; padScroll(dt); pausedFrame(); return; }
    still = null;
    t += dt;
    if (mapOpen) { mapUpdate(dt); return; }
    if (noteOpen) { if (Input.pressed("act") || Input.pressed("hop") || Input.pressed("pause") || Input.pressed("map") || clickAct) closeNote(); }
    else if (talkQ) talkUpdate(dt);
    else if (!lock) {
      if (Input.pressed("pause")) { if (api.onPause) api.onPause(); else openPause(); return; }          // onPause: a village game shows its own pause card
      if (Input.pressed("map") && !api.noFocus) { mapFrom = null; openMap(); return; }
    } else { if (!api.mgInput) Input.pressed("pause"); Input.pressed("map"); }          // a mini game reads pause itself (its "stop" button)
    controlPlayer(dt);
    // people and animals
    for (const e of ents) {
      if (e === player || e.map !== cur.id) continue;
      // one person's routine going wrong must not stop the rest of the village
      try { if (e.update) e.update(e, dt); if (!e.fly) gravity(e, dt); }
      catch (err) { if (!perf.err) console.error(e.name, err); if (window.Report) Report.error(err, { where: "walker", who: e.name || "?" }); perf.err = `${e.name || "someone"}: ${String((err && err.message) || err).slice(0, 70)}`; e.nav = null; }
    }
    // people far off-screen aren't drawn (or shadowed); they keep walking their routines
    for (const e of ents) {
      if (e === player || e.map !== cur.id || !e.mesh || (e.kind !== "npc" && e.kind !== "animal")) continue;
      const ref = cine || player;          // under a scripted camera, people near the shot are drawn
      const far = Math.abs(e.x - ref.x) > 30 * spread() || e.z - ref.z > 22 || ref.z - e.z > 30;
      if (far && e.mesh.visible) { e.mesh.visible = e.mesh.matrixWorldAutoUpdate = false; e._culled = true; if (e.blob) e.blob.visible = false; }
      else if (!far && e._culled) { e.mesh.visible = e.mesh.matrixWorldAutoUpdate = true; e._culled = false; }
    }
    for (const e of ents) if (e.map === cur.id && !e._culled) animateEnt(e, dt);
    perfUpdate(dt);
    if (chapter.update) part("chapter", chapterStep, dt);
    if (cur.update) part("map", mapStep, dt);
    part("props", propsUpdate, dt);
    toastUpdate(dt);
    lightUpdate(dt); hourUpdate(); lateUpdate(dt);
    keysUpdate(dt);
    drawMiniMap(dt);
    // exits from rooms
    if (cur.exits && !lock) for (const ex of cur.exits) if (player.x > ex.x0 && player.x < ex.x1 && player.z > ex.z0 && player.z < ex.z1 && (!ex.when || ex.when())) { exitRoom(ex.to); break; }
    // areas
    if (!cur.interior && !lock) for (const a of cur.areas) if (player.x > a.x0 && player.x < a.x1 && player.z > a.z0 && player.z < a.z1) { if (areaName !== a.name) areaBanner(a.name, a.sub); break; }
    if (areaT > -10) { areaT -= dt; if (areaT <= 0) ui.area.classList.remove("show"); }
    flashUpdate();
    part("hint", thinkUpdate, dt); askUpdate();
    // what X does here
    focus = talkQ || noteOpen || askOpen ? null : findFocus();
    if (focus && !lock) {
      const gl = Input.glyph("act"), pr = shownPrompt;
      if (ui.prompt.hidden) ui.prompt.hidden = false;
      if (pr.t !== focus.label) ui.promptT.textContent = pr.t = focus.label;
      if (pr.k !== gl) ui.promptK.textContent = ui.promptK.dataset.k = pr.k = gl;
      const y = focus.o && focus.o.c ? headY(focus.o) + 0.25 : (focus.o.y || 0) + (focus.o.py || (focus.o.mesh ? 1.0 : 1.8));
      const sp = toScreen(focus.x, y, focus.z);
      if (!(Math.abs(sp.x - pr.x) < 0.05 && Math.abs(sp.y - pr.y) < 0.05)) { pr.x = sp.x; pr.y = sp.y; ui.prompt.style.left = sp.x + "px"; ui.prompt.style.top = sp.y + "px"; }
      if (Input.pressed("act")) { ui.prompt.hidden = true; Sound.sfx("select"); Input.rumble && Input.rumble("interact"); focus.fn(); }
    } else { ui.prompt.hidden = true; if (!talkQ && !askOpen && !noteOpen && !lock && Input.pressed("act") && !player.move && !(player.waveT > 0)) { player.waveT = 0.7; player.idleT = 0; player.fidget = null; } }
    popsUpdate(dt);
    puffsUpdate(dt);
    camUpdate(dt);
    fadeUpdate(dt);
    renderFrame();
    clickAct = false;
  }

  // ---------------------------------------------------------------- notes (Nazareth facts you can find)
  let noteOpen = null;
  function showNote(n, onClose) {
    noteOpen = { n, onClose }; lock++;
    ui.noteH.textContent = n.title; ui.noteP.textContent = n.text; ui.noteTag.textContent = n.tag || "";
    ui.noteCl.textContent = `${Input.glyph("act")}  Close`;
    ui.note.hidden = false; Sound.sfx("chime"); Input.clear();
  }
  function closeNote() { const o = noteOpen; noteOpen = null; ui.note.hidden = true; lock = Math.max(0, lock - 1); Input.clear(); if (o && o.onClose) o.onClose(); }

  // ---------------------------------------------------------------- pause and map
  function openPause(focusId) {
    paused = true; ui.pause.hidden = false; ui.qlog.hidden = false; Sound.sfx("select");
    renderLog(); renderItems(); renderLost(); renderView(); renderHome(); pauseTab("nz");   // Bobby 2026-12-13: pause opens on Your Nazareth
    setTimeout(() => $("#" + (focusId || "vg-p-resume")).focus(), 30);
  }
  function closePause() { paused = false; ui.pause.hidden = true; ui.qlog.hidden = true; Input.clear(); }
  // ---------------------------------------------------------------- tasks (quests), badges, the meter, toasts
  const quests = [];
  function quest(id, o = {}) {
    let q = quests.find((x) => x.id === id);
    // the task you just started, or just moved on, becomes the one the guide points to (Bobby, 2026-12-12:
    // picking up the lost kid still pointed him at the neighbour)
    const lead = () => { if (typeof VGHud !== "undefined" && VGHud.follow && !q.done && !o.silent) VGHud.follow(q.id); };
    if (!q) { q = { id, title: id, step: "", done: false, at: null, ...o }; quests.push(q); if (!o.silent) toast("📜", "New task", q.title); Sound.sfx("chime"); lead(); }
    else { const moved = (o.step != null && o.step !== q.step) || (o.at && JSON.stringify(o.at) !== JSON.stringify(q.at)); Object.assign(q, o); if (moved && !q.main) lead(); }
    return q;
  }
  const doneShow = {};          // finished tasks stay ticked on the tracker for a few seconds
  function renderTrack() {
    if (!ui || !ui.track || hudOn()) return;          // hidden under the village HUD
    const now = performance.now(), list = quests.filter((q) => (!q.done && !q.hideTrack) || (q.done && doneShow[q.id] && now - doneShow[q.id] < 5000));
    list.sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0));
    ui.track.innerHTML = "";
    for (const q of list.slice(0, 4)) {
      const d = document.createElement("div"), age = q.done ? now - doneShow[q.id] : 0;
      d.className = (q.main ? "main " : "") + (q.done ? "done" : "") + (age > 4300 ? " gone" : "");
      d.innerHTML = "<b></b><span></span>"; d.querySelector("b").textContent = q.title; d.querySelector("span").textContent = q.done ? "Complete!" : q.step || ""; ui.track.appendChild(d);
    }
  }
  setInterval(() => { if (running) renderTrack(); }, 400);
  function questDone(id) { const q = quests.find((x) => x.id === id); if (!q || q.done) return; q.done = true; q.at = null; doneShow[id] = performance.now(); if (chapter.onQuestDone) setTimeout(() => chapter.onQuestDone(q, api), 50); toast(q.main ? "★" : "✅", q.main ? "Main story complete" : "Task complete", q.title); Sound.sfx("unlock"); }
  // Map pins for every active task with a place (Bobby, 2026-12-12: show where a task needs you on the map).
  // A task inside a house is pinned on that house's door. The task the guide follows is marked "on".
  function questMarks() {
    const fid = typeof VGHud !== "undefined" && VGHud.followedId ? VGHud.followedId() : null, out = maps.out;
    const ex = chapter && chapter.mapExtra && !questMarks.busy ? (questMarks.busy = true, (() => { try { return chapter.mapExtra(); } finally { questMarks.busy = false; } })()) : null;
    const res = [];
    for (const q of quests) {
      if (q.done) continue;
      let at = q.at; if (q.main && ex && ex.goalAt) at = { map: "out", ...ex.goalAt };
      if (!at) continue;
      if (at.map && at.map !== "out") { const d = out && (out.doors || []).find((o) => o.to && o.to.map === at.map); if (!d) continue; at = { x: d.x, z: d.z }; }
      res.push({ x: at.x, z: at.z, color: q.main ? "#f0c040" : "#e88a3a", label: q.title, on: q.id === fid, main: !!q.main });
    }
    return res;
  }
  const toastQ = []; let toastT = 0;
  function toast(icon, small, text) { if (typeof VGHud !== "undefined" && VGHud.toast(icon, small, text)) return; toastQ.push([icon, small, text]); }   // task pop-ups belong to js/vg-hud.js
  function toastUpdate(dt) {
    if (moment) return;                              // an item hold-up has the screen to itself
    if (toastT > 0) { toastT -= dt; if (toastT <= 0.35) ui.toast.classList.remove("on"); return; }
    const n = toastQ.shift(); if (!n) return;
    ui.toast.querySelector(".ic").textContent = n[0]; ui.toast.querySelector("small").textContent = n[1]; ui.toast.querySelector("b").textContent = n[2];
    ui.toast.classList.add("on"); toastT = 3.2;
  }
  function meter(label, v) {
    if (label == null) { ui.meterEl.hidden = true; return; }
    ui.meterEl.hidden = false; ui.meterEl.querySelector(".l").textContent = label; ui.meterEl.querySelector("i").style.width = Math.round(clamp(v, 0, 1) * 100) + "%";
  }
  // The save is read many times a frame (the map pins, the guide, Lost & Found), and unpacking it each time took a slice
  // of every frame that grew with the save. It is unpacked again only when it has changed. Read only: change it with vsave.
  let saveRaw = null, saveObj = {};
  function vload() {
    try { const raw = localStorage.getItem("wwj.save") || "{}"; if (raw !== saveRaw) { saveObj = JSON.parse(raw).village || {}; saveRaw = raw; } return saveObj; }
    catch (e) { return {}; }
  }
  function vsave(fn) { try { const s = JSON.parse(localStorage.getItem("wwj.save") || "{}"); const v = s.village || (s.village = { pages: {}, notes: [] }); fn(v); localStorage.setItem("wwj.save", JSON.stringify(s)); } catch (e) { /* storage blocked */ } }
  function hasBadge(id) { return (vload().badges || []).includes(id); }
  function badge(id) {
    if (hasBadge(id)) return false;
    const b = (chapter.badges || []).find((x) => x.id === id) || { id, title: id, icon: "🏅" };
    vsave((v) => { v.badges = v.badges || []; if (!v.badges.includes(id)) v.badges.push(id); });
    toast(b.icon || "🏅", "Badge earned", b.title); Input.rumble && Input.rumble("page");
    if (b.coins !== 0) setTimeout(() => addCoins(b.coins || 2, "Badge reward"), 600);
    if (chapter.onBadge) setTimeout(() => chapter.onBadge(b, api), 80);
    return true;
  }
  function coins() { return vload().coins || 0; }
  function addCoins(n, why) {
    let c = 0; vsave((v) => { v.coins = Math.max(0, (v.coins || 0) + n); c = v.coins; if (n > 0) v.coinsEver = (v.coinsEver || 0) + n; });
    ui.coins.textContent = c;
    const box = ui.coins.parentElement; box.classList.remove("bump"); void box.offsetWidth; box.classList.add("bump");
    if (why) toast("◉", n > 0 ? `+${n} prutah` : `${n} prutah`, why);
    Sound.sfx(n > 0 ? "catch" : "back");
    return c;
  }
  // a small shop: { title, sub, items: [{ id, icon, name, desc, price, owned }], buy(item) -> true if bought }
  function shop(o) {
    lock++; const list = ui.shop.querySelector("#vg-shop-list"), info = ui.shop.querySelector("#vg-shop-info");
    ui.shop.querySelector("#vg-shop-h").textContent = o.title;
    const draw = () => {
      ui.shop.querySelector("#vg-shop-sub").textContent = `${o.sub || ""}  You have ${coins()} prutah.`;
      list.innerHTML = "";
      for (const it of o.items) {
        const b = document.createElement("button"), own = it.owned && it.owned(); b.type = "button"; b.className = own ? "own" : "";
        b.innerHTML = "<i></i><b></b><em></em>"; b.querySelector("i").textContent = it.icon; b.querySelector("b").textContent = it.name; b.querySelector("em").textContent = own ? "Owned" : `${it.price} ◉`;
        b.onfocus = b.onmouseenter = () => { info.textContent = it.desc; };
        b.onclick = () => {
          if (it.owned && it.owned()) { info.textContent = "You already have this."; return; }
          if (coins() < it.price) { info.textContent = `You need ${it.price - coins()} more prutah. Help your neighbours find what they have lost (Lost & Found in the pause menu).`; Sound.sfx("denied"); return; }
          addCoins(-it.price, null); if (o.buy(it) !== false) { toast(it.icon, "Bought", it.name); Sound.sfx("chime"); } draw(); setTimeout(() => (list.children[o.items.indexOf(it)] || list.firstChild).focus(), 10);
        };
        list.appendChild(b);
      }
    };
    draw(); info.textContent = o.hint || "Pick something to see what it is.";
    ui.shop.hidden = false; setTimeout(() => list.firstChild && list.firstChild.focus(), 40);
    const close = () => { ui.shop.hidden = true; lock = Math.max(0, lock - 1); Input.clear(); document.removeEventListener("keydown", esc); if (o.done) o.done(); };
    const esc = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
    document.addEventListener("keydown", esc);
    ui.shop.querySelector("#vg-shop-close").onclick = close;
  }
  // the pause menu's tabs: Journal, Badges, Items, View (tap them, or LB / RB, PgUp / PgDn)
  // Bobby picked the calm layout "A" (2026-12-13): pause opens on Your Nazareth (ring, coins, the goal now, 4 tiles).
  // A tile opens Journal / Badges / Items / Lost & Found with the tabs on top; Settings holds everything else.
  // B / Esc steps back to Your Nazareth first, then resumes.
  const clayIco = (n) => `<img class="cl-i" src="data/clay/${n}.webp?v=1" alt="">`;      // clay menu pictures (tools/make_clay.py)
  let pauseTabId = "nz";
  const PAGE_IDS = ["nz", "jr", "bd", "it", "lf"];
  // Bobby 2026-12-13 (drawer): the rail never moves, the 4 tiles never move. A tile opens its drawer in the space above
  // the tiles (the tile stays gold underneath). Back (the ‹ button, B or Esc) closes it onto the same tile. Settings,
  // from the rail, uses the whole card. Start always resumes.
  const DRAWERS = ["jr", "bd", "it", "lf"];
  // Settings (Bobby 2026-12-19): no separate Options screen. Settings swaps the 4 game tiles for 5 section tiles that open
  // drawers the same way: Sound, Bible, Play, Graphics, Help. Back closes Settings onto the rail's Settings button.
  const SETS = ["so", "bi", "pl", "gx", "hp"];
  function setTiles(on) {
    const row = ui.qlog.querySelector("#vg-q-tiles"); if (!row || (row.dataset.mode === "set") === on) return;
    if (!on) { row.dataset.mode = ""; renderHome(); return; }
    row.dataset.mode = "set";
    const T = [["so", "sound", "Sound"], ["bi", "book", "Bible"], ["pl", "pad", "Play"], ["gx", "picture", "Graphics"], ["hp", "help", "Help"]];
    row.innerHTML = T.map(([g, e, l]) => `<button type="button" class="vp-clay vp-tile" data-go="${g}"><span class="e">${clayIco(e)}</span>${l}</button>`).join("");
    row.querySelectorAll(".vp-tile").forEach((b) => (b.onclick = () => {
      if (pauseTabId === b.dataset.go) { pauseTab(b.dataset.go, "first"); return; }
      Sound.sfx("select"); pauseTab(b.dataset.go, Input.device() === "touch" ? false : "first");
      if (Input.device() === "touch") b.focus();
    }));
    renderSettings();
  }
  function pauseTab(id, focus) {
    if (id === "st") id = "so";
    setTiles(SETS.includes(id));
    pauseTabId = id;
    const card = ui.pause.querySelector(".vp-card");
    card.classList.toggle("vp-open", DRAWERS.includes(id) || SETS.includes(id)); card.classList.remove("vp-set");
    { const sb = $("#vg-p-set"); if (sb) sb.classList.toggle("on", SETS.includes(id)); }
    ui.pause.querySelectorAll(".vp-tile").forEach((t) => { t.classList.toggle("open", t.dataset.go === id); t.dataset.navDown = "none";
      // up from a tile goes into the open drawer (its picked entry first); on the home page it stays on the tiles
      t.dataset.navUp = DRAWERS.includes(id) || SETS.includes(id) ? ".vp-pane.on .vp-q.sel || .vp-pane.on .vp-clay.sel || .vp-pane.on button" : "none"; });
    ui.pause.querySelectorAll(".vp-pane").forEach((p) => p.classList.toggle("on", p.dataset.pane === id));
    $("#vg-p-back").hidden = id === "nz";
    $("#vg-p-up").scrollTop = 0;
    if (focus) {
      const pane = ui.pause.querySelector(`.vp-pane[data-pane="${id}"]`);
      const el = (focus === "first" && pane && ((SETS.includes(id) && pane.querySelector("button:not([disabled])")) || pane.querySelector("button.sel, button.on:not(.vp-act)") || pane.querySelector("button"))) || (id === "nz" ? ui.pause.querySelector(".vp-tile") : null);
      if (el) el.focus();
    }
    renderHints();
  }
  // one step back inside the pause menu; false when already on the home page
  function pauseBack() {
    if (pauseTabId === "nz") return false;
    const from = pauseTabId; pauseTab("nz"); Sound.sfx("back");
    const el = SETS.includes(from) ? $("#vg-p-set") : ui.pause.querySelector(`.vp-tile[data-go="${from}"]`);
    if (el) el.focus();
    return true;
  }
  // button hints, always in the bottom-right corner (hidden on touch, where the ‹ button is the way back)
  function renderHints() {
    const h = $("#vg-p-hints"); if (!h || !ui.pause || ui.pause.hidden && !paused) return;
    const dev = Input.device(); h.hidden = dev === "touch";
    const pad = dev === "pad", g = (n) => (pad ? Input.padGlyph(n) : { select: "Enter", back: "Esc", pause: "" }[n]) || "";
    const cls = (t) => (/^(A|✕|Ⓐ)$/.test(t) ? "a" : /^(B|○|Ⓑ)$/.test(t) ? "b" : "");
    const k = (t) => `<i class="${cls(t)}">${t}</i>`;
    const open = pauseTabId !== "nz";
    const bits = [`<span>${k(pad ? "✥" : "↑↓←→")}Move</span>`, `<span>${k(g("select"))}${open ? "Choose" : "Open"}</span>`, `<span>${k(g("back"))}${open ? "Back" : "Resume"}</span>`];
    // LB / RB switch between the tiles (Bobby 2026-12-19: show it when a controller is in use)
    bits.splice(1, 0, `<span>${k(pad ? Input.padGlyph("lb") : "PgUp")}${k(pad ? Input.padGlyph("rb") : "PgDn")}${SETS.includes(pauseTabId) ? "Section" : "Tiles"}</span>`);
    h.innerHTML = bits.join("");
    const bb = $("#vg-p-back small"); if (bb) bb.textContent = pad ? Input.padGlyph("back") : dev === "touch" ? "" : "Esc";
  }
  // what the pause ring counts (side tasks, the chapter's collections, badges); also read by the 100% celebration (js/vg-cheer.js)
  function homeStats() {
    const side = quests.filter((q) => !q.main);
    const got = vload().badges || [], bAll = (chapter.badges || []).filter((b) => !b.secret);
    const icons = { "Pages of the account": "❖", "Nazareth notes": "✦", "Red anemones": "🌺", "Villagers greeted": "👋", "Keepsakes for Mary's home": "🏺" };
    let cols = []; try { cols = chapter.collections ? chapter.collections(api) : []; } catch (e) { cols = []; }
    return [
      { icon: "★", label: "Side tasks", n: side.filter((q) => q.done).length, of: side.length },
      ...cols.map((c) => ({ icon: c.icon || icons[c.label] || "•", label: c.label, n: c.n, of: c.of })),
      { icon: "🏅", label: "Badges", n: bAll.filter((b) => got.includes(b.id)).length, of: bAll.length },
    ];
  }
  function pctOf(stats) { const l = stats.filter((x) => x.of > 0); return l.length ? Math.round(100 * l.reduce((a, x) => a + Math.min(1, x.n / x.of), 0) / l.length) : 100; }
  function renderHome() {
    const box = ui.qlog.querySelector("#vg-q-nz"); if (!box) return;
    const esc = (t) => String(t == null ? "" : t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const side = quests.filter((q) => !q.main), main = quests.filter((q) => q.main);
    const stats = homeStats(), bAll = (chapter.badges || []).filter((b) => !b.secret);
    const pct = pctOf(stats), place = chapter.place || "Nazareth";
    const cur = main.find((q) => !q.done) || side.find((q) => !q.done) || null;
    // "Almost there": the two collections nearest to done (started, not finished)
    const near = stats.filter((x) => x.of > 0 && x.n > 0 && x.n < x.of).sort((a, b) => b.n / b.of - a.n / a.of).slice(0, 2);
    const rows = (near.length ? near : stats.filter((x) => x.of > 0 && x.n < x.of).slice(0, 2)).map((x) => `<div class="vp-st"><span class="ic">${esc(x.icon)}</span><span class="lb">${esc(x.label)}</span><span class="n">${x.n} / ${x.of}</span><i><em style="width:${Math.round(100 * Math.min(1, x.n / x.of))}%"></em></i></div>`).join("");
    let items = []; try { items = chapter.items ? chapter.items(api) : []; } catch (e) { items = []; }
    let lost = null; try { lost = chapter.finds ? chapter.finds(api) : null; } catch (e) { lost = null; }
    const lostOpen = lost ? lost.sections.reduce((a, s) => a + s.list.filter((it) => it.found || it.now).length, 0) : 0;
    const tile = (go, icon, label, tag) => `<button type="button" class="vp-clay vp-tile" data-go="${go}"><span class="e">${clayIco(icon)}</span>${label}${tag != null && tag !== "" ? `<small>${esc(tag)}</small>` : ""}</button>`;
    box.innerHTML = `
      <div class="vp-nzl">
        <div class="vp-ring" style="--p:${pct}"><div><b>${pct}%</b><span>${esc(place)}</span></div></div>
        <div class="vp-left">${pct >= 100 ? `You found everything in ${esc(place)}!` : `<b>${100 - pct}%</b> of ${esc(place)}<br>left to find`}</div>
        <div class="vp-coins"><span class="coin"></span>${coins()} coins</div>
      </div>
      <div class="vp-nzr">
        <h4>Now</h4>
        <div class="vp-goal"><span class="s">★</span><div><b>${esc(cur ? cur.title : "Free to explore")}</b><span>${esc(cur ? cur.step || "" : "Finish side tasks and find what's left.")}</span></div></div>
        ${rows ? `<h4 class="vp-h2">Almost there</h4><div class="vp-sts">${rows}</div>` : ""}
      </div>
`;
    const row = ui.qlog.querySelector("#vg-q-tiles");
    row.innerHTML = tile("jr", "task", "Journal", side.length ? `${side.filter((q) => q.done).length}/${side.length}` : "") +
      tile("bd", "badge", "Badges", bAll.length ? `${stats[stats.length - 1].n}/${bAll.length}` : "") +
      tile("it", "basket", "Items", items.filter((it) => it.have).length) +
      (lost ? tile("lf", "find", "Lost &amp; Found", lostOpen || "") : "");
    row.querySelectorAll(".vp-tile").forEach((b) => (b.onclick = () => {
      if (pauseTabId === b.dataset.go) { pauseTab(b.dataset.go, "first"); return; }      // already open: step into it
      Sound.sfx("select"); pauseTab(b.dataset.go, Input.device() === "touch" ? false : "first");
      if (Input.device() === "touch") b.focus();
    }));
  }
  // a grid of clay tiles with a details card beside it (badges and items)
  function tileGrid(grid, info, list, has, render, first) {
    grid.innerHTML = "";
    const pick = (b, it) => { grid.querySelectorAll(".vp-clay").forEach((x) => x.classList.toggle("sel", x === b)); render(it, info); };
    list.forEach((it, i) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "vp-clay" + (has(it) ? " got" : " no"); b.textContent = it.icon;          // earned or found: a green tick (Bobby 2026-12-15)
      if (it.count && has(it)) { const sm = document.createElement("small"); sm.textContent = it.count; b.appendChild(sm); }
      b.setAttribute("aria-label", it.name || it.title);
      b.onfocus = b.onmouseenter = () => pick(b, it);
      b.onclick = () => { Sound.sfx("move"); pick(b, it); };
      grid.appendChild(b); if (i === first) pick(b, it);
    });
  }
  function renderItems() {
    const items = chapter.items ? chapter.items(api) : [];
    const grid = ui.qlog.querySelector("#vg-q-it"), desc = ui.qlog.querySelector("#vg-q-idesc");
    if (!items.length) { grid.innerHTML = ""; desc.textContent = "Nothing here yet."; return; }
    tileGrid(grid, desc, items, (it) => it.have, (it, el) => {
      el.innerHTML = '<div class="big"></div><h5></h5><p class="what"></p><p class="era"></p><span class="tag"></span>';
      el.querySelector(".big").textContent = it.icon;
      el.querySelector("h5").textContent = it.name + (it.have && it.count != null ? ` (${it.count})` : "");
      el.querySelector(".what").textContent = it.have ? it.desc : "Where to find it: " + it.hint;
      el.querySelector(".era").textContent = it.era || "";
      const tg = el.querySelector(".tag"); tg.textContent = it.have ? "Found" : "Not found yet"; tg.classList.toggle("got", !!it.have);
      if (it.verse) { const q = document.createElement("blockquote"); q.textContent = "“" + it.verse.text + "”"; const c = document.createElement("cite"); c.textContent = it.verse.ref + " (KJV)" + (it.verse.note ? " · " + it.verse.note : ""); q.appendChild(c); el.insertBefore(q, tg); }
      if (it.have && it.use) {
        const ub = document.createElement("button"); ub.type = "button"; ub.className = "vp-clay vp-gold vp-act"; ub.textContent = it.useLabel ? it.useLabel() : "Use";
        ub.onclick = () => { it.use(); Sound.sfx("select"); ub.textContent = it.useLabel ? it.useLabel() : "Use"; renderHome(); };
        el.insertBefore(ub, el.querySelector(".era"));
      }
    }, Math.max(0, items.findIndex((it) => it.have)));
  }
  // Lost & Found (js/vg-lost.js): lost things, tools and the trading road, each a row of tiles sharing one details card
  function renderLost() {
    const f = chapter.finds ? chapter.finds(api) : null;
    if (!f) return;
    const box = ui.qlog.querySelector("#vg-q-lf"), info = ui.qlog.querySelector("#vg-q-lfd"); box.innerHTML = "";
    let first = null;
    const render = (it, el) => {
      el.innerHTML = '<div class="big"></div><h5></h5><p class="what"></p><p class="need"></p><span class="tag"></span>';
      el.querySelector(".big").textContent = it.icon; el.querySelector("h5").textContent = it.name;
      el.querySelector(".what").textContent = it.desc || ""; el.querySelector(".need").textContent = it.need ? "You need: " + it.need : "";
      const tg = el.querySelector(".tag"); tg.textContent = it.status || ""; tg.classList.toggle("got", !!(it.have || it.found || it.now));
      if (it.verse) { const q = document.createElement("blockquote"); q.textContent = "“" + it.verse.text + "”"; const c = document.createElement("cite"); c.textContent = it.verse.ref + " (KJV)"; q.appendChild(c); el.insertBefore(q, tg); }
    };
    for (const sec of f.sections) {
      const h = document.createElement("h4"); h.textContent = sec.title; box.appendChild(h);
      const g = document.createElement("div"); g.className = "vp-grid"; box.appendChild(g);
      sec.list.forEach((it) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "vp-clay" + (it.have ? "" : it.found || it.now ? " half" : " no"); b.textContent = it.icon;
        b.setAttribute("aria-label", it.name);
        const pick = () => { box.querySelectorAll(".vp-clay").forEach((x) => x.classList.toggle("sel", x === b)); render(it, info); };
        b.onfocus = b.onmouseenter = b.onclick = pick;
        g.appendChild(b); if (!first && (it.found || it.now || !it.have)) first = pick;
      });
    }
    (first || (() => { info.textContent = "Nothing lost. Nazareth thanks you!"; }))();
  }
  // ---- the settings rows (they read and write the same Settings as the title screen's Options)
  function setVolumes() { const m = Settings.get("muted") === "on" ? 0 : 1; Sound.setMusic(Settings.get("music") * m); Sound.setSfx(Settings.get("sfx") * m); if (Sound.setEnv) Sound.setEnv(Settings.get("env") * m); }
  let nPrevT = 0;
  function renderSettings() {
    const esc = (t) => String(t == null ? "" : t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const trs = (() => { try { return Bible.list(); } catch (e) { return [{ id: "kjv", name: "King James Version", abbr: "KJV" }]; } })();
    const trId = (() => { try { return Bible.current().id; } catch (e) { return "kjv"; } })();
    const nars = (() => { try { return Narration.narrators(trId); } catch (e) { return []; } })();
    const narId = Settings.get(`narrator.${trId}`) || (() => { try { return Narration.defaultId(trId); } catch (e) { return null; } })() || (nars[0] && nars[0].id);
    const vol = (k, label) => ({ k, label, type: "step", opts: [...Array(11).keys()].map((v) => ({ v, t: String(v) })), get: () => Settings.get(k), set: (v) => { Settings.set(k, v); Settings.set("muted", "off"); setVolumes(); }, bar: true });
    const pills = (k, label, sub, opts) => ({ k, label, sub, type: "pills", opts: opts.map(([v, t]) => ({ v, t })), get: () => Settings.get(k), set: (v) => Settings.set(k, v) });
    const S = {
      so: [vol("music", "Music"), vol("sfx", "Sound effects"), vol("env", "Ambience"),
        nars.length ? { k: "nar", label: "Narrator", sub: "Reads the verses aloud", type: "step", opts: nars.map((n) => ({ v: n.id, t: n.name, s: n.human ? "LibriVox reader" : "AI voice" })), get: () => narId, set: (v) => { Settings.set(`narrator.${trId}`, v); hear(v); }, extra: '<button type="button" class="vp-clay" data-hear aria-label="Hear this narrator">▶</button>' } : null],
      bi: [trs.length > 1 ? { k: "tr", label: "Translation", type: "step", opts: trs.map((t) => ({ v: t.id, t: t.name, s: t.abbr })), get: () => trId, set: (v) => { try { Bible.setTranslation(v).then(() => { renderSettings(); const f = ui.pause.querySelector('[data-row="tr"] [data-d="1"]'); if (f) f.focus(); }); } catch (e) { /* */ } } } : { k: "tr", label: "Translation", sub: "More translations coming", type: "pills", opts: trs.map((t) => ({ v: t.id, t: t.abbr })), get: () => trId, set: () => {} },
        pills("verseRefs", "Verse references", "", [["on", "On"], ["off", "Off"]]),
        pills("autoRead", "Read chapters aloud", "", [["on", "Auto"], ["off", "On request"]])],
      pl: [pills("textSpeed", "Text speed", "", [["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"]]),
        pills("voiceLines", "Speak Scripture in play", "", [["on", "On"], ["off", "Off"]]),
        pills("rumble", "Vibration", "Controller rumble", [["on", "On"], ["off", "Off"]]),
        pills("reports", "Send crash reports", "The error, your device and recent button presses", [["on", "On"], ["off", "Off"]])],
      gx: [{ k: "graphics", label: "Detail", type: "step", opts: [["auto", "Auto", "adjusts as you play"], ["ultra", "Ultra", "strong computers"], ["high", "High"], ["medium", "Medium"], ["low", "Low"], ["performance", "Performance", "slower devices"]].map(([v, t, s]) => ({ v, t, s })), get: () => Settings.get("graphics"), set: (v) => Settings.set("graphics", v) },
        { k: "resolution", label: "Resolution", type: "step", opts: [["auto", "Auto", "HD on computers"], ["720", "Standard"], ["1080", "HD"], ["screen", "Sharpest", "costs the most"]].map(([v, t, s]) => ({ v, t, s })), get: () => Settings.get("resolution"), set: (v) => Settings.set("resolution", v) }],
    };
    for (const sec in S) {
      const box = ui.qlog.querySelector("#vg-s-" + sec); if (!box) continue;
      const rows = S[sec].filter(Boolean);
      box.innerHTML = rows.map((r) => {
        const head = `<div><b>${esc(r.label)}</b>${r.sub ? `<i>${esc(r.sub)}</i>` : ""}</div>`;
        if (r.type === "pills") return `<div class="vp-row" data-row="${r.k}">${head}<div class="vp-seg">${r.opts.map((o) => `<button type="button" class="vp-clay${String(o.v) === String(r.get()) ? " on" : ""}" data-v="${esc(o.v)}">${esc(o.t)}</button>`).join("")}</div></div>`;
        const i = Math.max(0, r.opts.findIndex((o) => String(o.v) === String(r.get()))), o = r.opts[i];
        return `<div class="vp-row" data-row="${r.k}">${head}<div class="vp-stp"><button type="button" class="vp-clay" data-d="-1" aria-label="Less"${i === 0 ? " disabled" : ""}>‹</button><span>${esc(o.t)}${o.s ? `<small>${esc(o.s)}</small>` : ""}${r.bar ? `<em><i style="width:${o.v * 10}%"></i></em>` : ""}</span><button type="button" class="vp-clay" data-d="1" aria-label="More"${i === r.opts.length - 1 ? " disabled" : ""}>›</button>${r.extra || ""}</div></div>`;
      }).join("");
      rows.forEach((r) => {
        const row = box.querySelector(`[data-row="${r.k}"]`);
        row.querySelectorAll(".vp-seg .vp-clay").forEach((b) => (b.onclick = () => { Sound.sfx("move"); r.set(b.dataset.v); renderSettings(); const f = ui.pause.querySelector(`[data-row="${r.k}"] [data-v="${b.dataset.v}"]`); if (f) f.focus(); }));
        row.querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => {
          const i = r.opts.findIndex((o) => String(o.v) === String(r.get())), j = Math.min(r.opts.length - 1, Math.max(0, i + Number(b.dataset.d)));
          if (j === i) return; Sound.sfx("move"); r.set(r.opts[j].v); if (r.k === "tr") return;
          renderSettings(); const nr = ui.pause.querySelector(`[data-row="${r.k}"]`); if (!nr) return;
          const f = nr.querySelector(`[data-d="${b.dataset.d}"]:not([disabled])`) || nr.querySelector("[data-d]:not([disabled])"); if (f) f.focus();
        }));
        const h = row.querySelector("[data-hear]"); if (h) h.onclick = () => hear(r.get(), true);
      });
    }
    function hear(n, toggle) {
      try { if (toggle && Narration.active()) { Narration.stop(); return; } clearTimeout(nPrevT); const ok = Narration.play(trId, Narration.sample(trId, n) || "Matthew 4", { narrator: n }); if (ok) nPrevT = setTimeout(() => Narration.stop(), 9000); } catch (e) { /* */ }
    }
  }
  function renderView() {
    const set = (id, v) => ui.pause.querySelectorAll(`#${id} .vp-clay`).forEach((b) => b.classList.toggle("on", b.dataset.v === v));
    set("vg-p-view", VIEW.k); set("vg-p-fps", perf.counter ? "on" : "off");
  }
  function renderLog() {
    renderJournal();
    // badges: their own tab
    const got = vload().badges || [], all = chapter.badges || [];
    const n = all.filter((b) => got.includes(b.id)).length;
    const bd = ui.qlog.querySelector("#vg-q-bd"), sel = ui.qlog.querySelector("#vg-q-sel");
    if (!all.length) { bd.innerHTML = ""; sel.textContent = "No badges in this chapter."; return; }
    tileGrid(bd, sel, all, (b) => got.includes(b.id), (b, el) => {
      const has = got.includes(b.id);
      el.innerHTML = '<div class="big"></div><h5></h5><p></p><span class="tag"></span><div class="count"></div>';
      el.querySelector(".big").textContent = b.icon; el.querySelector("h5").textContent = b.title;
      el.querySelector("p").textContent = (has ? "" : "How to earn it: ") + b.desc;
      const tg = el.querySelector(".tag"); tg.textContent = has ? "Earned" : "Not earned yet"; tg.classList.toggle("got", has);
      el.querySelector(".count").textContent = `${n} of ${all.length} badges earned` + (n === all.length ? ". You found them all!" : "");
    }, Math.max(0, all.findIndex((b) => !got.includes(b.id))));
  }

  // the parts of a task, ticked as they're finished (Mary's day: its four chores)
  function questSteps(q) { try { return (q.main && !q.done && chapter.questSteps && chapter.questSteps(q)) || []; } catch (e) { return []; } }
  function questAt(q) {
    let at = q.at;
    if (q.main && chapter.mapExtra) { try { const ex = chapter.mapExtra(); if (ex && ex.goalAt) at = { map: "out", ...ex.goalAt }; } catch (e) { /* */ } }
    if (at && at.map && at.map !== "out") { const d = maps.out && (maps.out.doors || []).find((o) => o.to && o.to.map === at.map); at = d ? { x: d.x, z: d.z } : null; }
    return at;
  }
  function renderJournal(selId) {
    const ql = ui.qlog.querySelector("#vg-q-list"), info = ui.qlog.querySelector("#vg-q-qd"); ql.innerHTML = "";
    const fid = typeof VGHud !== "undefined" && VGHud.followedId ? VGHud.followedId() : null;
    const list = [...quests].sort((a, b) => a.done - b.done || (b.main ? 1 : 0) - (a.main ? 1 : 0));
    if (!list.length) { info.textContent = "No tasks yet. Look for villagers with a ! over their head."; return; }
    const show = (q, btn) => {
      ql.querySelectorAll(".vp-q").forEach((x) => x.classList.toggle("sel", x === btn));
      const at = q.done ? null : questAt(q), following = q.id === fid;
      info.innerHTML = '<h5></h5><p></p><ul class="vp-steps"></ul><div class="vp-acts2"></div>';
      const steps = questSteps(q), ul = info.querySelector(".vp-steps"); ul.hidden = !steps.length;
      for (const o of steps) { const li = document.createElement("li"); if (o.ok) li.className = "ok"; li.textContent = o.name; ul.appendChild(li); }
      info.querySelector("h5").textContent = q.title; info.querySelector("p").textContent = q.done ? "✓ Completed. Well done!" : q.step || "";
      const acts = info.querySelector(".vp-acts2");
      const act = (label, ico, fn, gold) => { const b = document.createElement("button"); b.type = "button"; b.className = "vp-clay vp-act" + (gold ? " vp-gold" : ""); b.innerHTML = `<span>${ico}</span>`; b.append(label); b.onclick = fn; acts.appendChild(b); return b; };
      if (!q.done) act(following ? "Following" : "Follow", "🧭", () => { if (typeof VGHud !== "undefined" && VGHud.follow) VGHud.follow(q.id); Sound.sfx("select"); renderJournal(q.id); const f = ql.querySelector(".vp-q.sel"); const fb = info.querySelector(".vp-act"); (fb || f).focus(); }, !following);
      if (at) act("Map", "🗺️", () => { mapFrom = "pause"; closePause(); openMap(); mapView.zt = 2.2; mapFocus(at.x, at.z); });
    };
    let first = null, part = null;
    for (const q of list) {
      if (part !== q.done) { part = q.done; const h = document.createElement("div"); h.className = "vp-qh" + (q.done ? " ok" : ""); h.textContent = q.done ? "Completed" : "To do"; ql.appendChild(h); }
      const b = document.createElement("button"); b.type = "button"; b.className = "vp-q" + (q.done ? " done" : "") + (q.main ? " main" : "");
      b.innerHTML = '<span class="s"></span><span class="t"><b></b><i></i></span>' + (q.id === fid && !q.done ? '<em>Following</em>' : "");
      b.querySelector(".s").textContent = q.done ? "✓" : q.main ? "★" : "•"; b.querySelector("b").textContent = q.title; b.querySelector("i").textContent = q.done ? "Completed" : q.step || "";
      b.onfocus = b.onmouseenter = () => show(q, b);
      b.onclick = () => { Sound.sfx("move"); show(q, b); const a = info.querySelector(".vp-act"); if (a && Input.device() !== "touch") a.focus(); };
      ql.appendChild(b);
      if ((selId && q.id === selId) || (!selId && !first && q.id === fid)) first = [q, b];
    }
    first = first || [list[0], ql.querySelector(".vp-q")];
    show(first[0], first[1]);
  }
  let confirmBack = "vg-p-quit";
  function confirm(h, p, yes, back) {
    confirmBack = back || "vg-p-quit";
    ui.confirm.querySelector("#vg-c-h").textContent = h; ui.confirm.querySelector("#vg-c-p").textContent = p;
    ui.confirm.hidden = false; ui.qlog.hidden = true; $("#vg-c-no").focus();
    $("#vg-c-no").onclick = () => { ui.confirm.hidden = true; if (paused) ui.qlog.hidden = false; $("#" + confirmBack).focus(); };
    $("#vg-c-yes").onclick = () => { ui.confirm.hidden = true; yes(); };
  }
  // A yes/no question in the game itself, not from the pause menu (Bobby 2026-12-19: ask before leaving by the south road).
  // It holds until a button is pressed: Ⓐ / Enter / tap picks the focused one, B / Start / Esc picks "no".
  function ask(h, p, o = {}) {
    const yesB = $("#vg-c-yes"), noB = $("#vg-c-no");
    ui.confirm.querySelector("#vg-c-h").textContent = h; ui.confirm.querySelector("#vg-c-p").textContent = p;
    yesB.textContent = o.yes || "Leave"; noB.textContent = o.no || "Stay";
    // choices: [{ label, fn }] in place of the one "yes" button (Mary's bed asks how long to sleep)
    const row = yesB.parentNode, extra = (o.choices || []).map((c) => { const b = document.createElement("button"); b.type = "button"; b.className = "pill"; b.textContent = c.label; b.onclick = () => done(c.fn); row.insertBefore(b, noB); return b; });
    yesB.hidden = extra.length > 0; ui.confirm.classList.toggle("many", extra.length > 0);
    lock++; Input.clear(); ui.confirm.hidden = false; setTimeout(() => (extra[0] || noB).focus(), 30);
    let open = true;
    const done = (fn) => {
      if (!open) return; open = false; Sound.sfx("select");
      ui.confirm.hidden = true; yesB.textContent = "Leave"; noB.textContent = "Stay";
      for (const b of extra) b.remove(); yesB.hidden = false; ui.confirm.classList.remove("many");
      document.removeEventListener("keydown", onKey, true); lock = Math.max(0, lock - 1); Input.clear();
      if (fn) fn();
    };
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); done(o.onNo); } };
    document.addEventListener("keydown", onKey, true);
    yesB.onclick = () => done(o.onYes); noB.onclick = () => done(o.onNo);
  }
  let mapOpen = false, mapFrom = null;      // mapFrom "pause": B / Esc goes back to the pause menu, not to the game
  // ---------------------------------------------------------------- the village map: a living diorama
  // (Bobby's pick, 2026-12-19) The map is the real village seen from above through its own camera, drawn live:
  // people keep walking their routines, the light is the hour's light. Zoom flies the camera down toward the
  // lanes; the labels, pins and buttons are drawn on the 2D canvas over it. Calm: eased, never overshoots.
  // 1x shows the whole village; pan with the left stick, arrows or a mouse drag; zoom with the right stick,
  // RB/LB, A, + / - or the mouse wheel (toward the pointer).
  const ZMAX = 10, ZSTOPS = [1, 2, 4, 7, 10], mapView = { zoom: 1, zt: 1, cx: 48, cz: 36, tx: 48, tz: 36 };
  const VW = 96, VD = 72;               // the village, metres
  let mapCam = null, dio = null;        // dio: what the map changed, put back when it closes
  const mapAt = () => (cur.interior && cur.outside ? cur.outside : player);
  function dioAspect() { const s = renderer.getSize(new THREE.Vector2()); return s.x / Math.max(1, s.y); }
  // the camera for a zoom: 1x stands far off to the south and high (about 49 degrees down), 10x close over the lanes (42)
  function mapCamFor(cx, cz, zoom) {
    const asp = dioAspect(), t = Math.log(zoom) / Math.log(ZMAX);
    const far = 122 * Math.max(1, (16 / 9) / asp), dist = far / zoom, pitch = (49 - 7 * t) * Math.PI / 180;
    mapCam.aspect = asp; mapCam.updateProjectionMatrix();
    mapCam.position.set(cx, Math.sin(pitch) * dist, cz + 2 + Math.cos(pitch) * dist); mapCam.lookAt(cx, 0, cz + 2); mapCam.updateMatrixWorld();
    return dist;
  }
  // the ground (y = 0) under a point of the map canvas (canvas pixels)
  const _ray = { v: null, o: null };
  function groundAt(px, py) {
    const cv = ui.map.querySelector("canvas"), v = _ray.v || (_ray.v = new THREE.Vector3());
    v.set(px / cv.width * 2 - 1, 1 - py / cv.height * 2, 0.5).unproject(mapCam).sub(mapCam.position).normalize();
    if (v.y > -0.02) v.y = -0.02;
    const k = -mapCam.position.y / v.y; return { x: mapCam.position.x + v.x * k, z: mapCam.position.z + v.z * k };
  }
  // world point -> map canvas pixels (vis false when behind the camera)
  const _pv = { v: null };
  function mapProj(x, z, y = 0) {
    const cv = ui.map.querySelector("canvas"), v = _pv.v || (_pv.v = new THREE.Vector3());
    v.set(x, y, z).project(mapCam); return { x: (v.x + 1) / 2 * cv.width, y: (1 - v.y) / 2 * cv.height, vis: v.z < 1 };
  }
  function dioBegin() {
    initGL();
    if (!mapCam) mapCam = new THREE.PerspectiveCamera(30, 16 / 9, 1, 700);
    const out = maps.out || cur, sc = sun.shadow.camera;
    dio = { out, inside: cur !== out ? cur : null, box: [sc.left, sc.right, sc.top, sc.bottom, sc.far] };
    if (dio.inside) {         // looking at the village from indoors: show it in the day's own light
      dio.inside.group.visible = false; out.group.visible = out.group.matrixWorldAutoUpdate = true;
      applyLight(chapter.light ? chapter.light() : "morning");
    }
    const f = scene.fog; dio.fog = f && { near: f.near, far: f.far, density: f.density };
    if (out.allTrees) out.allTrees();          // every tree, not just the ones near her
    for (const e of ents) if (e.map === out.id && e._culled && e.mesh) { e.mesh.visible = e.mesh.matrixWorldAutoUpdate = true; e._culled = false; if (e.blob) e.blob.visible = true; }
    // the overlay canvas takes the screen's own shape, so labels sit where they belong on any screen
    const cv = ui.map.querySelector("canvas"), asp = dioAspect(); cv.width = Math.round(1080 * asp); cv.height = 1080;
    ui.map.classList.add("dio");
  }
  function dioEnd() {
    if (!dio) return;
    const f = scene.fog, sc = sun.shadow.camera;
    if (f && dio.fog) { if (f.isFogExp2) f.density = dio.fog.density; else { f.near = dio.fog.near; f.far = dio.fog.far; } }
    [sc.left, sc.right, sc.top, sc.bottom, sc.far] = dio.box; sc.updateProjectionMatrix(); renderer.shadowMap.needsUpdate = true;
    if (dio.inside && cur === dio.inside) { dio.out.group.visible = dio.out.group.matrixWorldAutoUpdate = false; dio.inside.group.visible = true; applyLight(dio.inside.lightName ? dio.inside.lightName() : (isNight() ? "interiorNight" : "interior")); }
    const cv = ui.map.querySelector("canvas"); cv.width = 1920; cv.height = 1080;
    ui.map.classList.remove("dio"); dio = null; VGView.again();
  }
  // draw the village through the map camera: fog pushed back to suit the height, the sun's shadow box over the view
  function dioRender() {
    const v = mapView, dist = mapCamFor(v.cx, v.cz, v.zoom), f = scene.fog;
    if (f && dio.fog) { if (f.isFogExp2) f.density = dio.fog.density * Math.min(1, 30 / dist); else { f.near = Math.max(dio.fog.near, dist * 1.1); f.far = Math.max(dio.fog.far, dist * 3); } }
    const sc = sun.shadow.camera, B = clamp(dist * 0.62, 18, 70);
    if (sc.right !== B) { sc.left = -B; sc.right = B; sc.top = B; sc.bottom = -B; sc.far = 300; sc.updateProjectionMatrix(); }
    const d = sun.userData.dir || [-14, 22, 10], kk = 3, tz = v.cz + 2;
    sun.target.position.set(v.cx, 0, tz); sun.position.set(v.cx + d[0] * kk, d[1] * kk, tz + d[2] * kk); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
    renderer.shadowMap.needsUpdate = true;
    const keep = camera; camera = mapCam;
    try { renderFrame(); } finally { camera = keep; }
  }
  function openMap() {
    if (!chapter.drawMap || mapOpen || paused || lock || noteOpen) return;      // never under the pause menu or over a scene
    mapOpen = true; ui.map.hidden = false; Sound.sfx("select"); Input.clear();
    if (typeof VGWeather !== "undefined") VGWeather.off();
    if (!ui.map.dataset.wheel) { ui.map.dataset.wheel = 1; mapMouse(); }
    if (chapter.drawDiorama) dioBegin();
    mapView.zoom = mapView.zt = 1; mapView.cx = mapView.tx = VW / 2; mapView.cz = mapView.tz = VD / 2;
    mapT = 0; mapClampT(); drawMapNow();
  }
  function closeMap() { mapOpen = false; ui.map.hidden = true; dioEnd(); }
  function mapFocus(x, z) { mapView.tx = x; mapView.tz = z; }
  function mapZoom(dir) {
    const z = mapView.zt;
    if (dir > 0) { const nx = ZSTOPS.find((s) => s > z + 0.05); if (!nx) { mapView.zt = 1; Sound.sfx("back"); return; } if (z < 1.05) { const at = mapAt(); mapFocus(at.x, at.z); } mapView.zt = nx; }
    else { const pv = [...ZSTOPS].reverse().find((s) => s < z - 0.05); if (!pv) return; mapView.zt = pv; }
    Sound.sfx("select");
  }
  // the 2D map's window as drawMap last laid it out (canvas pixels): { k0: px a metre at 1x, vx, vy, vw, vh }
  let mapLay = null;
  // screen point (client px) -> canvas px of the map canvas
  function mapCanvasPt(e) { const cv = ui.map.querySelector("canvas"), r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; }
  // keep the view inside the village
  function mapClampT() { const v = mapView, hw = VW / 2 / v.zt, hd = VD / 2 / v.zt; v.tx = clamp(v.tx, hw, VW - hw); v.tz = clamp(v.tz, hd, VD - hd); }
  // zoom to zt, keeping the ground under canvas point (px, py) where it is (mouse wheel, pinch)
  function mapZoomAt(zt, px, py) {
    const v = mapView; zt = clamp(zt, 1, ZMAX);
    if (px != null && dio && mapCam) {
      mapCamFor(v.tx, v.tz, v.zt); const g = groundAt(px, py), s = 1 - v.zt / zt;      // the camera flies toward that spot
      v.tx += (g.x - v.tx) * s; v.tz += (g.z - 2 - v.tz) * s;
    } else if (px != null && mapLay) {
      const L = mapLay, k1 = L.k0 * v.zt, k2 = L.k0 * zt, mx = L.vx + L.vw / 2, my = L.vy + L.vh / 2;
      const wx = v.tx + (px - mx) / k1, wz = v.tz + (py - my) / k1;
      v.tx = wx - (px - mx) / k2; v.tz = wz - (py - my) / k2;
    }
    v.zt = zt; mapClampT();
  }
  // pan so the ground under canvas point a moves to canvas point b (a mouse drag or a finger)
  function mapDrag(ax, ay, bx, by) {
    const v = mapView;
    if (dio && mapCam) { mapCamFor(v.cx, v.cz, v.zoom); const g0 = groundAt(ax, ay), g1 = groundAt(bx, by); v.tx -= g1.x - g0.x; v.tz -= g1.z - g0.z; }
    else if (mapLay) { const k = mapLay.k0 * v.zoom; v.tx -= (bx - ax) / k; v.tz -= (by - ay) / k; }
    mapClampT(); v.cx = v.tx; v.cz = v.tz;          // follows the pointer exactly, no glide
  }
  // ---- your own pins: points of interest you mark on the map, saved with the game (chapter.pins / chapter.setPins)
  // Dropping a pin on (or near) one already there takes it away instead. Up to 12; a 13th replaces the oldest.
  const PIN_MAX = 12; let pinFx = null;          // pinFx: { x, z, t, gone } the little pop the last change shows
  function mapGroundAt(px, py) {
    if (dio && mapCam) { mapCamFor(mapView.cx, mapView.cz, mapView.zoom); return groundAt(px, py); }
    if (mapLay) { const L = mapLay, k = L.k0 * mapView.zoom, mx = L.vx + L.vw / 2, my = L.vy + L.vh / 2; return { x: mapView.cx + (px - mx) / k, z: mapView.cz + (py - my) / k }; }
    return null;
  }
  function mapPin(px, py) {
    if (!chapter.pins || !chapter.setPins) return;
    const gp = mapGroundAt(px, py); if (!gp || gp.x < 0 || gp.x > VW || gp.z < 0 || gp.z > VD) { Sound.sfx("back"); return; }
    const list = chapter.pins().slice(), reach = 2.6 / Math.sqrt(mapView.zoom);           // metres: easier to hit when zoomed out
    let best = -1, bd = reach; list.forEach((p, i) => { const d = Math.hypot(p.x - gp.x, p.z - gp.z); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) { const [p] = list.splice(best, 1); pinFx = { x: p.x, z: p.z, t: mapT, gone: true }; Sound.sfx("back"); }
    else {
      if (list.length >= PIN_MAX) list.shift();
      const used = new Set(list.map((p) => p.n)); let n = 1; while (used.has(n)) n++;
      list.push({ x: +gp.x.toFixed(2), z: +gp.z.toFixed(2), n, c: (n - 1) % 6 }); pinFx = { x: gp.x, z: gp.z, t: mapT }; Sound.sfx("select");
    }
    chapter.setPins(list);
  }
  function mapPinCentre() { const cv = ui.map.querySelector("canvas"); if (dio) mapPin(cv.width / 2, cv.height / 2); else if (mapLay) mapPin(mapLay.vx + mapLay.vw / 2, mapLay.vy + mapLay.vh / 2); }
  // mouse: drag pans the map (the ground follows the pointer), the wheel zooms toward the pointer, double-click zooms in
  function mapMouse() {
    const el = ui.map; let drag = null;
    el.addEventListener("wheel", (e) => {
      if (!mapOpen) return; e.preventDefault();
      const p = mapCanvasPt(e), step = Math.pow(1.0018, -e.deltaY * (e.deltaMode === 1 ? 30 : 1));
      mapZoomAt(mapView.zt * clamp(step, 0.72, 1.35), p.x, p.y);
    }, { passive: false });
    el.addEventListener("pointerdown", (e) => {
      if (!mapOpen || e.pointerType === "touch" || e.button !== 0) return;          // right-click pins (contextmenu)
      drag = { id: e.pointerId, ...mapCanvasPt(e) }; el.setPointerCapture(e.pointerId); el.classList.add("drag"); e.preventDefault();
    });
    el.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const p = mapCanvasPt(e); mapDrag(drag.x, drag.y, p.x, p.y); drag.x = p.x; drag.y = p.y;
    });
    const up = (e) => { if (drag && e.pointerId === drag.id) { drag = null; el.classList.remove("drag"); } };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    el.addEventListener("contextmenu", (e) => { if (!mapOpen) return; e.preventDefault(); const p = mapCanvasPt(e); mapPin(p.x, p.y); });
    el.addEventListener("dblclick", (e) => { if (!mapOpen) return; const p = mapCanvasPt(e), nx = ZSTOPS.find((s) => s > mapView.zt + 0.05) || ZMAX; mapZoomAt(nx, p.x, p.y); Sound.sfx("select"); });
  }
  let mapT = 0, miniT = 0;
  // the corner minimap, redrawn ~12 times a second (cheap 2D canvas)
  const hudOn = () => document.body.classList.contains("vh-on");
  function drawMiniMap(dt) {
    if (!chapter.drawMini) { ui.mini.hidden = true; return; }
    if (hudOn()) return;          // the village HUD (js/vg-hud.js) hides the minimap, so it isn't drawn
    ui.mini.hidden = false;
    const at = cur.interior && cur.outside ? cur.outside : { x: player.x, z: player.z, face: player.face };
    chapter.drawMini(ui.mini.getContext("2d"), ui.mini.width, ui.mini.height, { x: at.x, z: at.z, face: at.face, t, inside: cur.interior ? cur.title : null });
  }
  function drawMapNow() {
    const cv = ui.map.querySelector("canvas"), g = cv.getContext("2d");
    const at = cur.interior && cur.outside ? cur.outside : { x: player.x, z: player.z, face: player.face };
    const info = { x: at.x, z: at.z, face: at.face, t: mapT, goal: (() => { const fid = typeof VGHud !== "undefined" && VGHud.followedId ? VGHud.followedId() : null, q = quests.find((x) => x.id === fid && !x.main && !x.done); return q ? `${q.title}: ${q.step || ""}` : ui.goal.textContent; })(), glyph: Input.glyph, fromPause: mapFrom === "pause", inside: cur.interior ? cur.title : null, zoom: mapView.zoom, cx: mapView.cx, cz: mapView.cz, pinFx, cross: Input.device() !== "touch" };
    if (dio) {
      mapCamFor(mapView.cx, mapView.cz, mapView.zoom);
      const cvw = cv.width, cvh = cv.height, corners = [[0, 0], [cvw, 0], [cvw, cvh], [0, cvh]].map(([x, y]) => groundAt(x, y));
      const st = document.getElementById("stage").style, safe = ["--sl", "--sr"].map((k) => Math.max(0, (parseFloat(st.getPropertyValue(k)) || 0) * cvh / stageSize().H - 24));          // clear of a phone's camera
      chapter.drawDiorama(g, cvw, cvh, { ...info, safe, proj: mapProj, view: corners, maxZoom: ZMAX });     // first, as it may take the overview still
      dioRender();
      return;
    }
    const lay = chapter.drawMap(g, cv.width, cv.height, info);
    if (lay && lay.k0) mapLay = lay;
  }
  function mapUpdate(dt) {
    mapT += dt;
    const v = mapView, at = mapAt();
    if (Input.pressed("hop")) mapPinCentre();
    if (Input.pressed("zin")) mapZoom(1);
    if (Input.pressed("zout")) mapZoom(-1);
    if (Input.pressed("padx")) { if (v.zt < 3) v.zt = 4; mapFocus(at.x, at.z); Sound.sfx("select"); }
    if (Input.pressed("pady")) { const ex = chapter.mapExtra ? chapter.mapExtra() : {}; const on = questMarks().find((m) => m.on && !m.main); if (on) ex.goalAt = on; if (ex.goalAt) { if (v.zt < 3) v.zt = 4; mapFocus(ex.goalAt.x, ex.goalAt.z); Sound.sfx("select"); } }
    const r = Input.axis2();
    if (r.y) { if (v.zt < 1.05 && r.y < 0) mapFocus(at.x, at.z); v.zt = clamp(v.zt * Math.pow(2.6, -r.y * dt), 1, ZMAX); }
    if (v.zt > 1.02) {
      const a = Input.axis(), sp = 30 / v.zoom;
      v.tx += a.x * sp * dt; v.tz += a.y * sp * dt;
    }
    mapClampT();
    // eased glide, no overshoot (calm camera)
    const k = 1 - Math.exp(-dt * 6);
    v.zoom += (v.zt - v.zoom) * k; if (Math.abs(v.zt - v.zoom) < 0.002) v.zoom = v.zt;
    v.cx += (v.tx - v.cx) * k; v.cz += (v.tz - v.cz) * k;
    // the village lives on under the map: people walk their routines (not her; nothing new starts)
    if (dio) {
      for (const e of ents) {
        if (e === player || e.map !== dio.out.id || (e.kind !== "npc" && e.kind !== "animal")) continue;
        try { if (e.update) e.update(e, dt); if (!e.fly) gravity(e, dt); animateEnt(e, dt); } catch (err) { e.nav = null; }
      }
      propsUpdate(dt); lightUpdate(dt);
    }
    part("village map", drawMapNow);          // even if it can't be drawn, it can be closed
    const pm = Input.pressed("map"), pp = Input.pressed("pause"), pb = Input.pressed("back"), pa = Input.pressed("act") && Input.device() !== "pad";
    if (pm || pp || pb || pa) {
      closeMap(); Sound.sfx("back"); Input.clear();
      const toMenu = mapFrom === "pause" && !(pp && Input.device() === "pad");   // pad Start goes straight back to the game
      mapFrom = null;
      if (toMenu) openPause("vg-p-map");
    }
  }


  // ---------------------------------------------------------------- run / stop
  const api = {
    get t() { return t; }, get player() { return player; }, get cur() { return cur; }, get ui() { return ui; }, maps, ents, state,
    say, flash, goal, areaBanner, titleCard, result, fade, wait, frame, tween, pop, showNote, makeEnt, place, removeEnt, moveEnt, steer, findPath, faceTo, gotoMap,
    autoWalk, walkTo, applyLight, fadeLight, hourCard, toScreen, headY, bubbleAt, fitLens, toFrame, spread, SHADOW_LAYER, figShadow: () => QUALITY[perf.level].figShadow, enterDoor, rnd, clamp, lerp,
    lock: (on) => { lock = Math.max(0, lock + (on ? 1 : -1)); },
    locked: () => lock > 0,
    hold: (on) => { onHold = !!on; Input.clear(); },
    coins, addCoins, shop, setLook,
    quest, questDone, questSteps, quests: () => quests, questMarks, badge, hasBadge, toast, meter,
    canPickUp: (pr) => (chapter.canPickUp ? chapter.canPickUp(pr) : true), pickUp, dropHeld: () => { const h = held; held = null; return h; },
    itemGet, get moment() { return moment; }, notes: () => notesLog.slice(), askTalk, addProp, addSolid, clearProps, props: () => props, get held() { return held; }, throwHeld, breakProp,
    camZoom: (z) => (camZoomTarget = z),
    openMap: () => openMap(),
    cine: (o) => { cine = o || null; if (!o) snapCam(); },
    end: (o) => showEnd(o),
    completion: () => { const stats = homeStats(); return { pct: pctOf(stats), stats }; },
    ask: (h, p, o) => ask(h, p, o),
    stop: (reason) => stop(reason),
    scene: () => scene, camera: () => camera, renderer: () => renderer,
  };
  function showEnd(o) {
    lock++;
    ui.endH.textContent = o.title; ui.endSub.textContent = o.sub || "";
    ui.endPages.innerHTML = o.html || "";
    ui.endBtns.innerHTML = "";
    o.buttons.forEach((b, i) => {
      const el = document.createElement("button"); el.type = "button"; el.className = i === 0 ? "btn-back" : "pill"; el.textContent = b.label;
      el.onclick = () => { ui.end.hidden = true; lock = Math.max(0, lock - 1); b.fn(); };
      ui.endBtns.appendChild(el);
    });
    ui.end.hidden = false; setTimeout(() => ui.endBtns.firstChild && ui.endBtns.firstChild.focus(), 40);
  }

  // the village's own pictures, asked for while the figures load; resolves when they're in (or after 5 s on a slow line)
  function villagePics() {
    return new Promise((res) => {
      const list = [...Object.values(phTex()), ...["shawl_ochresand", "shawl_terracottastripes", "shawl_slatestriped", "textile_unbleachedlinen", "textile_coarsewool"].map((n) => clayTex(n, 1.6)), ...["shawl_terracottastripes", "shawl_slatestriped", "textile_stripedmantle", "shawl_plumdiamond", "bronze", "iron"].map((n) => clayTex(n)), clayTex("rope", 2), clayTex("rope", 1, 14)];
      const t0 = performance.now(), look = () => { if (performance.now() - t0 > 5000 || list.every((x) => x.image && x.image.complete !== false)) res(); else setTimeout(look, 40); };
      look();
    });
  }
  function run(ch, cb) {
    // clay figures load first (a second or two); if they can't, everyone stays blocky
    if (ch.figures && !ch._figs && typeof Figures !== "undefined") {
      ch._figs = true; initGL(); ui.screen.hidden = false; ui.chooser.hidden = true;
      // the logo loading screen (js/logo-loader.js), with real progress as each figure arrives
      const ld = window.LogoLoader ? LogoLoader.open({ text: "Loading the village", label: "Loading the village" }) : null;
      let got = 0; const total = ch.figures.length;
      const tick = () => { got++; if (ld) ld.progress(got / total); };
      const pics = Promise.all([villagePics(), typeof VGProps !== "undefined" && VGProps.ready]);          // the ground, wall and cloth pictures load alongside
      Promise.allSettled(ch.figures.map((n) => Promise.resolve(Figures.load(n)).finally(tick))).then((r) => { r.forEach((x) => { if (x.status === "rejected") console.warn("figure failed to load", x.reason); }); return pics; }).then(() => {
        // the game starts under the white screen, which then fades away
        run(ch, cb); if (ld) ld.close(); });
      return;
    }
    initGL();
    chapter = ch; exitCb = cb; api.noFocus = false; api.onPause = null;
    applyQuality(); clearTimeout(perf.lock); perf.lock = setTimeout(() => { perf.lock = null; perf.acc = 0; perf.n = 0; }, 3000);   // shaders compile in the first seconds
    ui.screen.hidden = false;
    ui.end.hidden = ui.pause.hidden = ui.confirm.hidden = ui.map.hidden = ui.note.hidden = ui.narr.hidden = ui.bubble.hidden = ui.chooser.hidden = true;
    ui.dream.classList.remove("on");
    // Bobby 2026-12-15: after the south road's fade to black and the credits film, Continue showed a black screen.
    // Every run starts with the fade lifted and no leftover cinema bars.
    ui.fade.style.transitionDuration = "0ms"; ui.fade.classList.remove("on"); ui.screen.classList.remove("vg-cine");
    keysShown = false; keysT = 0; if (ui && ui.keys) ui.keys.classList.add("off");
    paused = false; if (mapOpen) closeMap(); mapOpen = false; mapFrom = null; noteOpen = null; talkQ = null; sayQ.length = 0; flashQ.length = 0; flashOpen = false; thinkQ.length = 0; think = null; if (askOpen) askOpen.finish(askOpen.last); if (ui.think) { ui.think.classList.remove("on"); ui.glint.classList.remove("on"); } if (resultOpen) { resultOpen.remove(); resultOpen = null; } ui.flash.classList.remove("on"); hourQ.length = 0; if (hourOpen) { hourOpen.el.remove(); hourOpen = null; } ui.screen.querySelectorAll(".vg-hour").forEach((el) => el.remove()); lock = 0; cine = null; camZoom = camZoomTarget = 1;
    for (const k of Object.keys(state)) delete state[k];
    for (const e of [...ents]) removeEnt(e);
    clearProps(); solids.length = 0; ui.coins.textContent = coins(); quests.length = 0; toastQ.length = 0; toastT = 0; ui.toast.classList.remove("on"); ui.meterEl.hidden = true; ui.qlog.hidden = true;
    if (ch.world) ch.world(api);                                        // builds the maps once
    player = makeEnt({ kind: "player", look: ch.hero.look, name: ch.hero.name, r: 0.3, fig: ch.hero.fig, tintFor: ch.hero.tintFor });
    player.onLand = (v) => { if (ch.onLand) ch.onLand(v, api); };
    gotoMap(ch.start.map, ch.start.x, ch.start.z, ch.start.face || 0);
    ch.setup(api);
    if (cur.fades.length) shadowCopies(cur); if (maps.out && maps.out !== cur) shadowCopies(maps.out);
    warmUp();
    $("#vg-p-resume").onclick = closePause;
    ui.pause.querySelectorAll(".vp-tab").forEach((t) => (t.onclick = () => { if (t.dataset.tab !== pauseTabId) Sound.sfx("move"); pauseTab(t.dataset.tab); }));
    if (!ui.pause.dataset.tabpage) { ui.pause.dataset.tabpage = "1"; ui.pause.addEventListener("tabpage", (e) => { const ids = (SETS.includes(pauseTabId) ? SETS : DRAWERS).filter((id) => ui.pause.querySelector(`.vp-tile[data-go="${id}"]`)); if (!ids.length) return; const i = ids.indexOf(pauseTabId); Sound.sfx("move"); const nx = i < 0 ? ids[e.detail > 0 ? 0 : ids.length - 1] : ids[(i + e.detail + ids.length) % ids.length]; pauseTab(nx, "first"); }); }
    $("#vg-p-back").onclick = () => pauseBack();
    $("#vg-p-set").onclick = () => { Sound.sfx("select"); if (SETS.includes(pauseTabId)) pauseBack(); else pauseTab("so", "first"); };
    { const bl = $("#vg-pause .vg-build"); if (bl) bl.textContent = "Build " + (window.WWJ_BUILD || "dev"); }
    $("#vg-p-map").onclick = () => { mapFrom = "pause"; closePause(); openMap(); };
    $("#vg-p-keys").onclick = () => { closePause(); showKeys(20); };
    const seg = (id, fn) => ui.pause.querySelectorAll(`#${id} .vp-clay`).forEach((b) => (b.onclick = () => { Sound.sfx("move"); fn(b.dataset.v); renderView(); }));
    seg("vg-p-view", (v) => { if (v !== VIEW.k) setView(v); });
    seg("vg-p-fps", (v) => { perf.counter = v === "on"; try { localStorage.setItem("wwj.fps2", perf.counter ? "1" : "0"); } catch (_) {} if (perf.el) perf.el.hidden = !(perf.show || perf.counter); });
    $("#vg-p-stuck").onclick = () => { closePause(); unstick(); };
    $("#vg-p-report").onclick = () => { if (!window.Report) return; ui.pause.hidden = true; ui.qlog.hidden = true;
      Report.open({ snap: () => { renderFrame(); return ui.gl.toDataURL("image/jpeg", 0.8); }, onClose: () => { ui.pause.hidden = false; ui.qlog.hidden = false; $("#vg-p-report").focus(); } }); };
    $("#vg-p-reset").onclick = () => confirm("Reset settings?", "Sound, Bible, play and graphics go back to how they started. Your game is not touched.", () => { ui.qlog.hidden = false; Settings.reset(); setVolumes(); renderSettings(); renderView(); $("#vg-p-reset").focus(); }, "vg-p-reset");
    // Save game (Bobby, 2026-12-12): the game also saves itself as you play; this saves right now and says so
    $("#vg-p-save").onclick = () => { try { if (chapter && chapter.save) chapter.save(api); } catch (e) { /* */ } if (typeof Journals !== "undefined" && Journals.showSaved) Journals.showSaved(true); };
    $("#vg-p-quit").onclick = () => confirm("Quit to the title screen?", "Your game is saved. Continue picks up where you left off.", () => { closePause(); stop("quit"); });
    ui.pause.onkeydown = (e) => { if (e.key === "Escape") { e.stopPropagation(); if (!ui.confirm.hidden) { ui.confirm.hidden = true; ui.qlog.hidden = false; $("#" + confirmBack).focus(); } else if (!pauseBack()) closePause(); } };
    ui.confirm.onkeydown = ui.pause.onkeydown;
    ui.help.textContent = helpText();
    document.addEventListener("inputdevice", onDev);
    document.addEventListener("keydown", pauseKey);
    Input.setMapButton(true);
    // music: the chapter's recorded song replaces the title's music; no sea sounds inland
    if (typeof Sound !== "undefined" && Sound.track) { Sound.holdMusic(true); Sound.ambience(false); if (Sound.trackLevel) Sound.trackLevel(0.5); Sound.track(ch.music || null); }
    running = true; last = 0; t = 0; Input.clear(); cancelAnimationFrame(raf);          // never two loops at once
    raf = requestAnimationFrame(loop);
  }
  // ---------------------------------------------------------------- controls card (Bobby's report, 2026-12-10: no built-in guide)
  // Pops up bottom-left the first few times the village starts, again from Pause > Controls, and with H or F1 any time.
  // It follows the last thing used: keyboard and mouse, or the controller's own button names. Touch has its own buttons.
  let keysT = 0, keysShown = false;
  function keysHtml() {
    const K = (...a) => a.map((k) => `<kbd>${k}</kbd>`).join(""), or = '<span class="or">or</span>';
    const dev = Input.device();
    if (dev === "pad") {
      const g = (n) => K(Input.padGlyph(n));
      return `<h4>Controls</h4><table>
<tr><td>Left stick ${or} D-pad</td><td>Walk</td></tr><tr><td>${g("jump")}</td><td>Jump (hold for higher)</td></tr>
<tr><td>Hold ${g("back")}${or}${g("run")}</td><td>Run</td></tr><tr><td>${g("act")}</td><td>Talk, pick up, open doors</td></tr><tr><td>${g("lb")}</td><td>Tasks</td></tr>
<tr><td>${K("View")}</td><td>Village map</td></tr><tr><td>${g("pause")}</td><td>Pause menu</td></tr><tr><td>Right stick</td><td>Scroll long text</td></tr></table>`;
    }
    return `<h4>Controls</h4><table>
<tr><td>${K("W", "A", "S", "D")}${or}${K("←", "↑", "↓", "→")}</td><td>Walk</td></tr><tr><td>${K("Space")}</td><td>Jump (hold for higher)</td></tr><tr><td>Hold ${K("Shift")}</td><td>Run</td></tr>
<tr><td>${K("E")}${or}${K("Enter")}</td><td>Talk, pick up, open doors</td></tr><tr><td>${K("T")}</td><td>Tasks</td></tr>
<tr><td>${K("M")}</td><td>Village map</td></tr><tr><td>${K("Esc")}</td><td>Pause menu</td></tr>
<tr><td>Mouse</td><td>Click the map and the menu in the top corners</td></tr></table><div class="ft">${K("H")} shows or hides this card</div>`;
  }
  function showKeys(secs) {
    if (!ui || !ui.keys || Input.device() === "touch") return;
    ui.keys.innerHTML = keysHtml(); ui.keys.classList.remove("off"); keysT = secs;
  }
  function hideKeys() { if (ui && ui.keys) ui.keys.classList.add("off"); keysT = 0; }
  function keysUpdate(dt) {
    if (!keysShown && !lock && player) {
      keysShown = true;
      let n = 0; try { n = +(localStorage.getItem("wwj.keysSeen") || 0); localStorage.setItem("wwj.keysSeen", String(n + 1)); } catch (_) {}
      if (n < 3) showKeys(16);
    }
    if (keysT > 0) { keysT -= dt; if (keysT <= 0) hideKeys(); }
  }
  document.addEventListener("keydown", (e) => {
    if (!running || paused || mapOpen || e.repeat || !(e.key === "h" || e.key === "H" || e.key === "F1")) return;
    if (Input.menuOpen && Input.menuOpen()) return;
    e.preventDefault(); if (keysT > 0) hideKeys(); else showKeys(30);
  });
  function helpText() {
    const pad = Input.device() === "pad";
    return pad ? `${Input.padGlyph("act")} talk / enter · ${Input.padGlyph("jump")} hop · View: map · Start: pause` : "E talk / enter · Space hop · M map · Esc pause";
  }
  // Start or B on a controller (and Esc) close the pause menu again; the controller sends Escape to the document
  function pauseKey(e) {
    if (!running || !paused || e.key !== "Escape") return;
    if (document.querySelector("#options-screen:not([hidden])")) return;
    if (e.code === "PadStart") { ui.confirm.hidden = true; closePause(); return; }     // Start always resumes (Bobby 2026-12-13)
    if (!ui.confirm.hidden) { ui.confirm.hidden = true; ui.qlog.hidden = false; $("#vg-p-quit").focus(); return; }
    if (!pauseBack()) closePause();
  }
  function onDev() { if (ui && paused) renderHints(); if (ui) { ui.help.textContent = helpText(); if (keysT > 0) { if (Input.device() === "touch") hideKeys(); else ui.keys.innerHTML = keysHtml(); } } }
  // leaving the page (app switched away, tab closed, phone locked): save the spot right then
  const saveNow = () => { if (running && chapter && chapter.save) { try { chapter.save(api); } catch (e) { /* */ } } };
  document.addEventListener("visibilitychange", () => { if (document.hidden) saveNow(); });
  window.addEventListener("pagehide", saveNow);
  function stop(reason) {
    running = false; cancelAnimationFrame(raf);
    if (typeof Sound !== "undefined" && Sound.track) { Sound.track(null); Sound.holdMusic(false); Sound.ambience(true); if (Sound.trackLevel) Sound.trackLevel(1); }
    if (typeof VGSound !== "undefined") VGSound.stop();
    for (const p of pops) p.el.remove(); pops.length = 0;
    try { if (typeof Narration !== "undefined") Narration.stop(); } catch (e) { /* */ }
    document.removeEventListener("inputdevice", onDev);
    document.removeEventListener("keydown", pauseKey);
    Input.setMapButton(false);
    ui.screen.hidden = true; ui.pause.hidden = true; ui.end.hidden = true;
    if (chapter && chapter.teardown) chapter.teardown(api);
    const cb = exitCb; exitCb = null;
    if (cb) cb(reason);
  }
  // a small chooser that opens the prototype chapters
  function chooser(list, cb) {
    initGL(); ui.screen.hidden = false; ui.chooser.hidden = false; ui.chList.innerHTML = "";
    const close = (r) => { ui.chooser.hidden = true; ui.screen.hidden = true; cb(r); };
    list.forEach((c, i) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "menu-item"; b.textContent = c.label;
      b.onclick = () => { ui.chooser.hidden = true; c.go(); };
      ui.chList.appendChild(b);
    });
    const back = document.createElement("button"); back.type = "button"; back.className = "menu-item"; back.textContent = "Back to title";
    back.onclick = () => close("quit"); ui.chList.appendChild(back);
    ui.chooser.onkeydown = (e) => { if (e.key === "Escape") { e.stopPropagation(); close("quit"); } };
    setTimeout(() => ui.chList.firstChild.focus(), 40);
  }

  return {
    run, stop, chooser, paint, isRunning: () => running || (ui && !ui.screen.hidden), api,
    Builder, fuse, Grid, SOLID, mat, solidMat, clayTex, snapTop, textures, groundDetail, hillDetail, seeThrough, setLookMode, setView, canvasTex, roundRect, speckle, addMap, maps, LIGHT, rnd, clamp, lerp,
    lightNow: () => lightNow, sunDir: () => sun.userData.dir, recam: () => { if (running && cur) snapCam(); },
    get scene() { initGL(); return scene; },
    get renderer() { return renderer; }, perf, vload, get chapter() { return chapter; }, reachCount,
    // touch: drag pans the open map (dx, dy in screen pixels over a map rect w wide), pinch zooms it
    mapTouch: {
      open: () => mapOpen,
      pan(dx, dy) { const cv = ui.map.querySelector("canvas"), r = cv.getBoundingClientRect(), sx = cv.width / r.width, sy = cv.height / r.height, mx = cv.width / 2, my = cv.height / 2; mapDrag(mx, my, mx + dx * sx, my + dy * sy); },
      pin(cx, cy) { const cv = ui.map.querySelector("canvas"), r = cv.getBoundingClientRect(); mapPin((cx - r.left) * cv.width / r.width, (cy - r.top) * cv.height / r.height); },
      zoom(mul, cx, cy) { const v = mapView; if (cx != null) { const cv = ui.map.querySelector("canvas"), r = cv.getBoundingClientRect(); mapZoomAt(v.zt * mul, (cx - r.left) * cv.width / r.width, (cy - r.top) * cv.height / r.height); return; } if (v.zt < 1.05 && mul > 1) { const at = mapAt(); mapFocus(at.x, at.z); } v.zt = clamp(v.zt * mul, 1, ZMAX); },
    },
  };
})();
