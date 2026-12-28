// Living Nazareth (Bobby, 2026-12-27): weather that comes and goes, and scenery that moves.
// The village is seen from above, so there is no sky here: its sky, clouds and far hills went with the view behind Mary (build 28n).
//
//   VGWeather.set("rain")        stay on one kind of weather (see KINDS); set(k, true) = at once
//   VGWeather.auto(true)         back to real weather (the default): each day draws its own, see "a day's weather" below
//   VGWeather.plan()             what this day holds, hour by hour
//
// Comfort: nothing here moves the camera. No lightning flashes, no shaking, and trees and grass sway slowly.
// The weather itself is imagined; the signs behind it are from the Gospels (Luke 12:54, Matthew 16:2, John 3:8).
const VGWeather = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, rnd = Math.random;

  // sun/hemi: light; wind; rain; wet: ground; leaf: blown leaves; mote: drifting pollen; shade: cloud shadows;
  // dark: how grey; tint: [colour, how much] over the haze and the puddles; light: the hour
  const BASE = { dark: 0, sun: 1, hemi: 1, wind: 0.35, rain: 0, wet: 0, leaf: 0, mote: 0.8, shade: 0.55, tint: ["#ffffff", 0], light: null };
  const KINDS = {
    clear: { name: "Fair morning" },
    wind: { name: "Windy", wind: 1.25, leaf: 1, mote: 0.2, shade: 0.75 },
    cloud: { name: "Passing clouds", dark: 0.08, sun: 0.88, wind: 0.55, shade: 0.95, mote: 0.3 },
    gather: { name: "Cloud in the west", dark: 0.25, wind: 0.8, leaf: 0.35, sun: 0.8, shade: 0.8, mote: 0, tint: ["#a9b0b4", 0.25] },
    rain: { name: "Spring rain", dark: 0.75, sun: 0.22, hemi: 0.92, wind: 0.7, rain: 1, wet: 1, mote: 0, shade: 0.2, tint: ["#8d989e", 0.8] },
    after: { name: "After the rain", dark: 0.12, sun: 1.05, wind: 0.35, wet: 0.85, mote: 0.3, shade: 0.6 },
    mist: { name: "Morning mist", sun: 0.7, hemi: 1.1, wind: 0.12, wet: 0.25, mote: 0, shade: 0.1, tint: ["#e6dccb", 0.7] },
    evening: { name: "Red evening", wind: 0.25, sun: 1.1, light: "dusk", mote: 0.5, shade: 0.2 },
    night: { name: "Starry night", wind: 0.2, light: "night", mote: 0, shade: 0, sun: 1.25, hemi: 1.15 },
  };
  // with the village clock there (js/vg-clock.js) the hour is its business: evening and night are no longer kinds of weather
  const clock = () => (typeof VGClock !== "undefined" ? VGClock : null);
  // ---------------------------------------------------------------- a day's weather (Bobby, 2026-12-28: random from day to day like the
  // real thing, mostly sunny or windy, hardly ever rain). Each day is drawn once, when its morning comes, and holds one kind of
  // weather for each part of the day. Most days nothing changes, or the wind gets up toward afternoon as it does in Galilee.
  // Rain is about one day in fifteen, never on the first day and never again within three days, and always builds up and clears.
  const HRS = ["morning", "day", "noon", "afternoon", "dusk", "night"], ODDS = { rain: 0.08, cloud: 0.08, wind: 0.32 };
  function draw(first, dry) {
    const p = HRS.map(() => "clear"), r = rnd(), at = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    if (!first && dry >= 3 && r < ODDS.rain) { const s = at(1, 3); p[s - 1] = "gather"; p[s] = "rain"; if (s < 4) p[s + 1] = "after"; }
    else if (r < ODDS.rain + ODDS.cloud) { const s = at(0, 3), n = at(1, 2); for (let i = s; i < s + n; i++) p[i] = "cloud"; }
    else if (r < ODDS.rain + ODDS.cloud + ODDS.wind) { const s = at(0, 2), e = at(3, 4); for (let i = s; i <= e; i++) p[i] = "wind"; }
    else if (rnd() < 0.12) p[0] = "mist";
    return p;
  }
  const DAYS = { p: null, ph: null, dry: 0, wait: 0, due: null };
  const keep = () => { try { localStorage.setItem("wwj.first.sky", JSON.stringify({ p: DAYS.p, ph: DAYS.ph, dry: DAYS.dry })); } catch (e) { /* */ } };
  const hourNow = () => { const h = clock() ? clock().now().phase : VG.lightNow(); return HRS.includes(h) ? h : DAYS.ph || "morning"; };
  function newDay() { const first = !DAYS.p; DAYS.p = draw(first, DAYS.dry); DAYS.dry = DAYS.p.includes("rain") ? 0 : DAYS.dry + 1; }
  // once a frame: has the hour moved on? The weather follows a little later, so sky and clock never turn over together
  function days(dt) {
    if (clock() && !clock().running) { if (S.auto && S.kind !== "clear") change("clear", true); return; }          // Joseph's evening is one still evening
    const h = hourNow(), i = HRS.indexOf(h);
    if (h !== DAYS.ph) {
      if (!DAYS.ph) { try { const k = JSON.parse(localStorage.getItem("wwj.first.sky")); if (k && k.p && k.p.length === 6 && k.p.every((x) => KINDS[x]) && i >= HRS.indexOf(k.ph)) { DAYS.p = k.p; DAYS.dry = k.dry || 0; } } catch (e) { /* */ } if (!DAYS.p) newDay(); DAYS.jump = true; }
      else if (i < HRS.indexOf(DAYS.ph)) newDay();
      DAYS.ph = h; DAYS.due = DAYS.p[i]; DAYS.wait = 6 + rnd() * 34; keep();
    }
    if (!S.auto || !DAYS.due) return;
    if (DAYS.jump) { change(DAYS.due, true); DAYS.due = null; DAYS.jump = false; return; }          // she slept, or just came in
    DAYS.wait -= dt; if (DAYS.wait <= 0) { if (DAYS.due !== S.kind) change(DAYS.due); DAYS.due = null; }
  }
  const NUM = ["dark", "sun", "hemi", "wind", "rain", "wet", "leaf", "mote", "shade"];
  const full = (k) => Object.assign({}, BASE, KINDS[k]);
  const S = { kind: "clear", now: full("clear"), tint: null, tk: 0, auto: true, t: 0, blow: 0 };

  // ---------------------------------------------------------------- shared by every clay material: cloud shadows, wet ground, puddles
  // plain objects, so three.js hands the same ones to every material
  const U = {
    uWxA: { value: { x: 0, y: 0, z: 0, w: 0 } },          // cloud drift x, z, shadow strength, wetness
    uWxB: { value: { x: 0, y: 0, z: 0, w: 0 } },          // sky colour in the puddles, clock
    uWxC: { value: { x: 0, y: 0, z: 0, w: 0 } },          // rain, wind strength, wind clock, -
  };
  const NOISE = `float wxH(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
    float wxN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(wxH(i), wxH(i+vec2(1,0)), f.x), mix(wxH(i+vec2(0,1)), wxH(i+vec2(1,1)), f.x), f.y); }`;
  function patch() {
    const C = THREE.ShaderChunk;
    Object.assign(THREE.ShaderLib.physical.uniforms, U);
    C.lights_pars_begin = "#ifdef STANDARD\nuniform vec4 uWxA, uWxB, uWxC;\n" + NOISE + "\nvec3 wxP; float wxShade = 1.0; vec3 wxPool = vec3(0.0); float wxPud = 0.0;\n#endif\n" + C.lights_pars_begin;
    C.lights_physical_fragment = `#ifdef STANDARD
      wxP = cameraPosition - vViewPosition * mat3(viewMatrix);
      if (uWxA.z > 0.001) { vec2 q = (wxP.xz + vec2(wxP.y) - uWxA.xy) / 15.0; wxShade = 1.0 - uWxA.z * smoothstep(0.50, 0.60, wxN(q) * 0.7 + wxN(q * 2.3 + 4.0) * 0.3); }
      if (uWxA.w > 0.001) { float up = (normal * mat3(viewMatrix)).y;
        float w = uWxA.w * smoothstep(0.0, 0.7, up); diffuseColor.rgb *= 1.0 - 0.38 * w; roughnessFactor = mix(roughnessFactor, 0.42, w * 0.75);
        float flat_ = smoothstep(0.96, 0.995, up) * step(wxP.y, 0.12) * step(-0.3, wxP.y);
        if (flat_ > 0.0) { float n = wxN(wxP.xz * 0.42 + 7.0) * 0.72 + wxN(wxP.xz * 1.3) * 0.28;
          wxPud = flat_ * smoothstep(0.62, 0.68, n + (uWxA.w - 1.0) * 0.12) * uWxA.w;
          if (wxPud > 0.0) { vec2 rn = vec2(0.0);
            if (uWxC.x > 0.01) for (int i = 0; i < 2; i++) { vec2 g = wxP.xz * (2.2 + float(i)) + float(i) * 5.3, c = floor(g), f = fract(g) - 0.5; float h = wxH(c), t = fract(uWxB.w * 0.9 + h); vec2 o = f - (vec2(h, wxH(c + 9.0)) - 0.5) * 0.4; float d = length(o); rn += o / max(d, 0.01) * sin((d - t * 0.5) * 42.0) * smoothstep(0.09, 0.0, abs(d - t * 0.5)) * (1.0 - t) * uWxC.x; }
            vec3 V = normalize(vViewPosition * mat3(viewMatrix)); float fr = 0.16 + 0.84 * pow(1.0 - clamp(V.y + (rn.x + rn.y) * 0.25, 0.0, 1.0), 3.0);
            diffuseColor.rgb *= mix(1.0, 0.45, wxPud); roughnessFactor = mix(roughnessFactor, 0.12, wxPud);
            wxPool = uWxB.xyz * fr * wxPud * 0.85 * (1.0 + (rn.x - rn.y) * 0.5); } } }
      #endif\n` + C.lights_physical_fragment;
    C.lights_fragment_begin = C.lights_fragment_begin.replace("getDirectionalLightInfo( directionalLight, directLight );", "getDirectionalLightInfo( directionalLight, directLight );\n#ifdef STANDARD\ndirectLight.color *= wxShade;\n#endif");
    C.lights_fragment_end += "\n#ifdef STANDARD\nreflectedLight.indirectSpecular += wxPool;\n#endif\n";
  }
  // sway for anything rooted: js/vg-world.js calls this on the trees
  const SWAY = "uniform vec4 uWxC;\nvec2 wxSway(vec2 at, float k){ float t = uWxC.z; float g = sin(t * 1.1 + at.x * 0.35 + at.y * 0.22) * 0.6 + sin(t * 2.3 + at.x * 0.9) * 0.25 + 0.35; return vec2(1.0, 0.35) * g * uWxC.y * k; }\n";
  function sway(sh, H) {          // in the tree's own space: the crown leans, the foot stays
    sh.uniforms.uWxC = U.uWxC;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + SWAY).replace("#include <begin_vertex>", `#include <begin_vertex>
      { float wk = pow(clamp(position.y / ${H.toFixed(4)}, 0.0, 1.0), 1.6) * ${(H * 0.035).toFixed(5)};
      #ifdef USE_INSTANCING
        vec2 wa = instanceMatrix[3].xz; vec3 wd = vec3(wxSway(wa, wk), 0.0).xzy; float leaf = sin(uWxC.z * 5.0 + position.x * 30.0 / ${H.toFixed(4)} + position.y * 25.0 / ${H.toFixed(4)} + wa.x) * uWxC.y * ${(H * 0.006).toFixed(6)} * smoothstep(0.35, 0.6, position.y / ${H.toFixed(4)});
        transformed += wd * mat3(instanceMatrix) / dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz) * length(instanceMatrix[1].xyz) + vec3(leaf, 0.0, leaf * 0.6);
      #endif
      }`);
  }

  // the sky's two colours for each hour: puddles mirror them, and the haze takes on the lower one
  const HOURS = { morning: ["#3f8edc", "#f6ddb4"], day: ["#4796dc", "#ecdfc6"], noon: ["#3f90dc", "#eee2cc"], afternoon: ["#5a9ad0", "#f6d2a0"], dusk: ["#46487e", "#f3a070"], night: ["#0b1132", "#2b3562"] };
  const col = {};
  function begin(sc) {
    for (const [k, c] of [["top", "#4f9be0"], ["hor", "#f3dcb8"], ["a"], ["b"], ["c"], ["d"]]) col[k] = new THREE.Color(c || "#ffffff");
    S.tint = new THREE.Color("#ffffff"); S.hour = { stars: 0, red: 0 };
    sc.traverse((n) => { if (n.isDirectionalLight) S.sun = n; if (n.isHemisphereLight) S.hemi = n; });
    air = [cloudOf(2600, "rain"), cloudOf(70, "leaf"), cloudOf(150, "mote")]; makeSplash(); sc.add(...air, splash);
  }

  // ---------------------------------------------------------------- things in the air, in one box round Mary: rain, leaves, pollen
  // one small quad each, moved entirely on the graphics chip
  let air = []; const AIR = { uHeart: { value: null } };          // the middle of that box
  function cloudOf(n, kind) {
    AIR.uHeart.value ||= new THREE.Vector3();
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const o = new Float32Array(n * 4); for (let i = 0; i < o.length; i++) o[i] = rnd(); g.setAttribute("o", new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
    const move = { // box size, position in the box, then the quad
      rain: ["vec3 B = vec3(26.0, 13.0, 26.0); vec3 q = o.xyz * B + vec3(blow * 2.0, -t * (13.0 + o.w * 4.0), blow * 0.5);", "vec3 up = normalize(vec3(-0.15 * wind, 1.0, -0.04)); vec3 sd = normalize(cross(up, w - cameraPosition)); w += sd * position.x * (0.020 + o.w * 0.010) + up * position.y * (0.19 + o.w * 0.10);", "vec2 z = uv2 - 0.5; float hw = 0.5 * sqrt(max(0.0, 1.0 - pow(uv2.y * 2.0 - 0.7, 2.0) / (uv2.y < 0.35 ? 0.49 : 1.69))); if (abs(z.x) > hw) discard; a = amt * 0.85; c = mix(vec3(0.42, 0.58, 0.76), vec3(0.80, 0.89, 0.95), smoothstep(0.2, -0.3, z.x + (0.35 - uv2.y) * 0.3)) * lum;"],
      leaf: ["vec3 B = vec3(22.0, 5.0, 22.0); vec3 q = o.xyz * B + vec3(t * (3.0 + o.w * 1.6), -t * 0.35 + sin(t * 1.3 + o.w * 40.0) * 0.35, t * 0.9 + sin(t + o.x * 30.0) * 0.5);", "float an = t * (2.0 + o.w * 3.0) + o.x * 30.0; vec3 e1 = vec3(cos(an), sin(an * 0.7) * 0.6, sin(an)), e2 = normalize(vec3(-sin(an) * 0.5, 1.0, cos(an) * 0.5)); w += (e1 * position.x * 0.5 + e2 * position.y) * 0.15;", "vec2 z = uv2 - 0.5; if (abs(z.x) > 0.5 * (1.0 - 4.0 * z.y * z.y)) discard; a = amt; c = mix(vec3(0.42, 0.47, 0.22), vec3(0.70, 0.56, 0.28), id) * lum;"],
      mote: ["vec3 B = vec3(16.0, 5.0, 16.0); vec3 q = o.xyz * B + vec3(t * 0.25 + sin(t * 0.5 + o.w * 20.0) * 0.3, sin(t * 0.4 + o.w * 30.0) * 0.4, t * 0.1);", "vec3 f = normalize(w - cameraPosition), sd = normalize(cross(vec3(0.0, 1.0, 0.0), f)), up = cross(f, sd); w += (sd * position.x + up * position.y) * (0.03 + o.w * 0.03);", "a = amt * 0.6 * smoothstep(0.5, 0.05, length(uv2 - 0.5)) * (0.5 + 0.5 * sin(time + id * 50.0)); c = vec3(1.0, 0.93, 0.72) * lum;"],
    }[kind];
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: { time: { value: 0 }, blow: { value: 0 }, wind: { value: 0 }, amt: { value: 0 }, lum: { value: 1 }, ...AIR },
      vertexShader: `attribute vec4 o; uniform float time, wind, blow; uniform vec3 uHeart; varying vec2 uv2; varying float id; varying float fd; void main(){ uv2 = position.xy + 0.5; id = o.w; float t = ${kind === "leaf" ? "blow" : "time"};
        ${move[0]} vec3 lo = uHeart - B * vec3(0.5, 0.12, 0.5); vec3 w = lo + mod(q - lo, B); vec3 rel = abs(w - lo - B * 0.5) / B * 2.0; fd = smoothstep(1.0, 0.75, max(rel.x, rel.z)) * smoothstep(1.4, 3.2, distance(w, cameraPosition));
        ${move[1]} gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      fragmentShader: `uniform float amt, lum, time; varying vec2 uv2; varying float id; varying float fd; void main(){ float a; vec3 c; ${move[2]} gl_FragColor = vec4(c, a * fd);
        #include <colorspace_fragment>
      }` });
    const k = new THREE.Mesh(g, m); k.frustumCulled = false; k.renderOrder = 5; k.userData.kind = kind; return k;
  }
  // splashes where rain meets the ground
  let splash = null; const SPL = 90, spl = [];
  function makeSplash() {
    const cv = document.createElement("canvas"); cv.width = cv.height = 64; const g = cv.getContext("2d"); g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 5; g.beginPath(); g.arc(32, 32, 25, 0, 7); g.stroke();
    splash = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, opacity: 0.5, color: "#dfe8ee" }), SPL);
    splash.frustumCulled = false; for (let i = 0; i < SPL; i++) spl.push({ t: rnd(), x: 0, y: -9, z: 0 });
  }

  // ---------------------------------------------------------------- butterflies over the flowers (flapped on the graphics chip)
  function flock(n, o, d) {          // d: the clay model, wings 2 wide, head toward -z
    const g = new THREE.InstancedBufferGeometry(), src = clayGeo(d); g.setAttribute("position", src.attributes.position); g.setAttribute("color", src.attributes.color); g.setAttribute("normal", src.attributes.normal);
    const a = new Float32Array(n * 4), c = new Float32Array(n * 4), C = new THREE.Color();
    for (let i = 0; i < n; i++) { const at = o.at(i); a.set([at[0], at[1], at[2], rnd()], i * 4); C.set(o.col[i % o.col.length]); c.set([C.r, C.g, C.b, at[3]], i * 4); }
    g.setAttribute("a", new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute("c", new THREE.InstancedBufferAttribute(c, 4)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { time: { value: 0 }, lum: { value: 1 } }, vertexShader: `attribute vec4 a, c; attribute vec3 color; uniform float time; varying vec3 k; void main(){ k = color * c.rgb * (0.78 + 0.22 * abs(normal.y));
        float sp = 0.5 + a.w * 0.5, t = time * sp + a.w * 60.0, R = c.w; vec3 at = a.xyz + vec3(cos(t) * R + sin(t * 2.3) * R * 0.35, sin(time * 2.0 + a.w * 9.0) * 0.16 + sin(t * 3.0) * 0.2, sin(t) * R * 0.8 + cos(t * 1.9) * R * 0.3);
        vec2 v = normalize(vec2(-sin(t) * R + cos(t * 2.3) * R * 0.8, cos(t) * R * 0.8 - sin(t * 1.9) * R * 0.57)); vec3 f = vec3(v.x, 0.0, v.y), s = vec3(-v.y, 0.0, v.x);
        float fl = sin(time * 17.0 + a.w * 50.0) * 1.0 + 0.3; float L = ${o.size.toFixed(3)};
        vec3 w = at + (s * position.x * cos(fl) + vec3(0.0, abs(position.x) * sin(fl) + position.y, 0.0) - f * position.z) * L; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      fragmentShader: "uniform float lum; varying vec3 k; void main(){ gl_FragColor = vec4(k * lum, 1.0);\n#include <colorspace_fragment>\n}" });
    const k = new THREE.Mesh(g, m); k.frustumCulled = false; return k;
  }

  // ---------------------------------------------------------------- the meadow, wheat, flowers and washing lines
  const cloths = []; let ground = null;
  const swayMat = (o) => { const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: 1, vertexColors: true, side: THREE.DoubleSide }, o));
    m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + SWAY).replace("#include <beginnormal_vertex>", "vec3 objectNormal = normalize(mix(normal, vec3(0.0, 1.0, 0.0), 0.5));").replace("#include <begin_vertex>", `#include <begin_vertex>
      { vec2 wa = instanceMatrix[3].xz; float far = distance(wa, cameraPosition.xz); transformed *= 1.0 - smoothstep(38.0, 48.0, far); vec2 s = wxSway(wa, position.y * position.y * 0.85); transformed.x += s.x; transformed.z += s.y; }`);
      sh.uniforms.uWxC = U.uWxC; sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;"); };
    m.customProgramCacheKey = () => "wxgrass"; return m; };
  // the clay plants, bushes and small creatures: made in Tripo, cut down in Blender, one colour a face (project files living-nazareth/plants/)
  let plants = null; const models = () => (plants ||= fetch("data/sky/plants.json?v=1").then((r) => r.json()));
  function clayGeo(d, tint = [1, 1, 1]) {
    const g = new THREE.BufferGeometry(), c = [], C = new THREE.Color();
    for (let i = 0; i < d.c.length; i += 3) { C.setRGB(d.c[i] / 255, d.c[i + 1] / 255, d.c[i + 2] / 255, THREE.SRGBColorSpace); for (let k = 0; k < 3; k++) c.push(C.r * tint[0], C.g * tint[1], C.b * tint[2]); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(d.p.map((v) => v / 1000), 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
  }
  const patches = [];          // each square is skipped once all its plants have shrunk away (48 m)
  function scatter(group, geo, mat, spots, scale) {          // cut into squares, so the ones behind you aren't drawn
    const cells = {}, M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
    for (const s of spots) (cells[(s[0] / 16 | 0) + "," + (s[2] / 16 | 0)] ||= []).push(s);
    for (const l of Object.values(cells)) { const im = new THREE.InstancedMesh(geo, mat, l.length); l.forEach(([x, y, z], i) => { const k = scale[0] + rnd() * (scale[1] - scale[0]); im.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(Y, rnd() * 6.283), new THREE.Vector3(k, k * (0.8 + rnd() * 0.4), k))); }); im.computeBoundingSphere(); im.receiveShadow = true; group.add(im); patches.push(im); }
  }
  function meadow(out) {
    const g = new THREE.Group(), L = out.L || {}, G = out.grid, W = 96, D = 72, green = out.greenAt || (() => false), paved = out.pavedAt || (() => true); out.group.add(g);
    out.group.traverse((n) => { if (n.name === "tufts") n.visible = false; });
    const spots = [], fl = [];
    for (let i = 0; i < 26000 && spots.length < 4200; i++) { const x = rnd() * W, z = rnd() * D, y = G.at(x, z); if (y > (x > 76 ? 0.3 : 1.4) || !green(x, z) || paved(x, z)) continue; if (Math.abs(G.at(x + 0.25, z) - y) > 0.1 || Math.abs(G.at(x, z + 0.25) - y) > 0.1) continue; spots.push([x, y, z]); if (rnd() < 0.12) fl.push([x + 0.1, y, z + 0.1]); }
    // small white, yellow and purple flowers (never red: the red anemones are a find), and standing wheat waving in the field
    S.flowers = fl; const gm = swayMat({}), f = { x0: 74, z0: 52, x1: 93, z1: 68 }, wh = [];
    for (let x = f.x0 + 0.4; x < f.x1; x += 0.56) for (let z = f.z0 + 0.4; z < f.z1; z += 0.56) { const X = x + (rnd() - 0.5) * 0.4, Z = z + (rnd() - 0.5) * 0.4; if (paved(X, Z) || G.at(X, Z) > 0.3 || rnd() < 0.08) continue; wh.push([X, Math.max(0, G.at(X, Z)), Z]); }
    models().then((D) => {
      scatter(g, clayGeo(D["grass-short"], [0.95, 0.72, 0.9]), gm, spots.filter((_, i) => i % 7), [0.8, 1.35]); scatter(g, clayGeo(D["grass-tall"]), gm, spots.filter((_, i) => i % 7 === 0), [0.75, 1.15]);
      ["white", "yellow", "purple"].forEach((n, k) => scatter(g, clayGeo(D["flower-" + n]), gm, fl.filter((_, i) => i % 3 === k), [0.85, 1.3]));
      scatter(g, clayGeo(D.wheat, [0.80, 0.84, 1.1]), gm, wh, [0.95, 1.25]);
      // the low scrub out on the slopes becomes real little bushes
      out.group.traverse((n) => { if (n.name !== "scrub") return; n.visible = false; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), bm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
        ["bush-round", "bush-thorn"].forEach((name, k) => { const l = n.userData.at.filter((s) => (s[4] < 0.3) === !!k), im = new THREE.InstancedMesh(clayGeo(D[name]), bm, l.length);
          l.forEach(([x, y, z, r, a], i) => { const s = r * (k ? 3.0 : 2.5); im.setMatrixAt(i, M.compose(new THREE.Vector3(x, y - 0.04, z), q.setFromAxisAngle(Y, a * 40), new THREE.Vector3(s, s * (0.75 + a * 0.3), s))); }); im.receiveShadow = true; im.computeBoundingSphere(); n.parent.add(im); VGView.watch(im); }); });
      // life: butterflies over the flowers
      const some = fl.length ? fl : [[48, 0, 38]];
      S.bfly = flock(26, { size: 0.085, col: ["#ffffff", "#ffe08a", "#ffd0a0", "#c4dcff"], at: (i) => { const s = some[(i * 37) % some.length]; return [s[0], s[1] + 0.7, s[2], 0.8]; } }, D.butterfly);
      g.add(S.bfly);
    }).catch(() => {});
    lines(g, G);
    return g;
  }
  // washing lines between posts: pinned at the rope, the hem lifts with the wind
  const LINES = [[[39.6, 29.4], [43.6, 28.6]], [[52.6, 47.2], [52.6, 51.0]], [[24.6, 35.0], [28.6, 35.0]], [[50.4, 27.0], [50.4, 23.2]], [[33.0, 41.4], [36.8, 42.4]], [[62.0, 34.4], [65.8, 34.4]]];
  const WASH = ["textile_unbleachedlinen", "robe_solidslateindigo", "shawl_terracottastripes", "robe_linen_ivory", "shawl_ochresand", "robe_solidolivesage", "shawl_slatestriped"];
  function lines(g, G) {
    const b = new VG.Builder(); let n = 0;
    LINES.forEach(([A, B], li) => {
      const free = (x, z) => G.maxAt(x, z, 0.3) < 0.4; if (!free(...A) || !free(...B)) { console.log("washing line skipped", li); return; }
      const y0 = Math.max(0, G.at(...A)), dx = B[0] - A[0], dz = B[1] - A[1], len = Math.hypot(dx, dz), an = Math.atan2(dz, dx), top = y0 + 2.12;
      for (const P of [A, B]) { b.cbox("woodD", P[0], y0, P[1], 0.12, 2.3, 0.12); b.cbox("wood", P[0], top - 0.1, P[1], 0.18, 0.08, 0.18); G.solid(P[0] - 0.12, P[1] - 0.12, P[0] + 0.12, P[1] + 0.12); }
      const sag = (u) => top - Math.sin(u * Math.PI) * 0.16, R = [];
      for (let i = 0; i <= 14; i++) R.push(new THREE.Vector3(A[0] + dx * i / 14, sag(i / 14), A[1] + dz * i / 14));
      const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(R), 20, 0.018, 5), new THREE.MeshStandardMaterial({ color: "#b89a68", roughness: 1 })); rope.castShadow = true; g.add(rope);
      let u = 0.09; while (u < 0.8) { const w = 0.7 + rnd() * 0.45, h = 0.75 + rnd() * 0.45, k = w / len; if (u + k > 0.95) break;
        const geo = new THREE.PlaneGeometry(w, h, 12, 10); geo.translate(0, -h / 2, 0); const t = VG.clayTex(WASH[n++ % WASH.length], 0.8), m = new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.95 });
        m.onBeforeCompile = (sh) => { sh.uniforms.uWxC = U.uWxC; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + SWAY + `float hang(vec2 p){ float d = clamp(-p.y, 0.0, 1.4), t = uWxC.z, s = modelMatrix[3].x * 1.7 + modelMatrix[3].z; return d * d * (0.10 + 0.34 * uWxC.y) * (0.65 + 0.35 * sin(t * 1.4 + s)) + d * (0.02 + 0.075 * uWxC.y) * sin(p.x * 5.0 + p.y * 4.0 + t * 3.4 + s); }`)
          .replace("#include <beginnormal_vertex>", "vec3 objectNormal; { float h0 = hang(position.xy); objectNormal = normalize(vec3(h0 - hang(position.xy + vec2(0.03, 0.0)), h0 - hang(position.xy + vec2(0.0, 0.03)), 0.03)); }").replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.z += hang(position.xy); transformed.y += 0.3 * hang(position.xy) * uWxC.y;"); };
        m.customProgramCacheKey = () => "wxcloth"; m.shadowSide = THREE.DoubleSide;
        const k2 = new THREE.Mesh(geo, m), c = u + k / 2; k2.position.set(A[0] + dx * c, sag(c), A[1] + dz * c); k2.rotation.y = -an + (Math.cos(an) < 0.2 ? Math.PI : 0) * (Math.sin(an) > 0 ? 1 : 0); k2.castShadow = k2.receiveShadow = true; g.add(k2); cloths.push(k2); u += k + 0.05; }
    });
    b.build(g);
  }

  // ---------------------------------------------------------------- rain and wind to listen to
  const snd = {};
  function sound(force) {
    if (!snd.ac) { if (typeof Sound === "undefined" || !Sound.started || !Sound.started()) return; const ac = Sound.ctx(), bus = Sound.envBus && Sound.envBus(); if (!ac || !bus) return;
      const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
      const mk = (type, f, q) => { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(bus); s.start(); return { g, fl }; };
      snd.ac = ac; snd.rain = mk("highpass", 1800, 0.3); snd.low = mk("lowpass", 420, 0.4); snd.wind = mk("bandpass", 330, 0.9); }
    if (snd.ac.state !== "running" || (!force && S.t - (snd.at || -1) < 0.1 && S.t >= (snd.at || 0))) return; snd.at = S.t;          // ten times a second: every change glides
    const t = snd.ac.currentTime, inn = S.inside ? 0.35 : 1, N = S.now, go = VG.isRunning() && !VG.api.locked ? 1 : 1;
    snd.rain.g.gain.setTargetAtTime(N.rain * 0.05 * inn * go, t, 0.6); snd.low.g.gain.setTargetAtTime(N.rain * 0.10 * inn * go, t, 0.6);
    snd.wind.g.gain.setTargetAtTime(Math.max(0, N.wind - 0.4) * (0.10 + 0.05 * Math.sin(S.t * 0.7)) * inn, t, 0.8); snd.wind.fl.frequency.setTargetAtTime(300 + 120 * Math.sin(S.t * 0.45), t, 0.8);
  }

  // ---------------------------------------------------------------- choosing the weather
  let lastHour = null;
  function set(k, now) {
    if (!KINDS[k]) return; if (KINDS[k].light && clock()) { if (clock().go) clock().go(KINDS[k].light); return; }
    S.auto = false; S.slow = 1; change(k, now);
  }
  function change(k, now) {
    S.kind = k; if (S.auto) S.slow = 0.14; if (now) S.snap = true;          // by itself the weather turns over about a minute
    const A = VG.api, L = KINDS[k].light;
    if (A.cur && !A.cur.interior && !clock()) {
      const own = A.chapterLight ? A.chapterLight() : "morning";
      if (L) { if (!lastHour) lastHour = own; (now ? A.applyLight : A.fadeLight)(L, 7); } else if (lastHour) { (now ? A.applyLight : A.fadeLight)(lastHour, 7); lastHour = null; }
    }
  }
  const auto = (on) => { S.auto = on; if (on && DAYS.p && DAYS.ph) { DAYS.due = DAYS.p[HRS.indexOf(DAYS.ph)]; DAYS.wait = 0; } };
  if (clock()) clock().on((p, was, o) => { if (o && o.now) DAYS.jump = S.snap = true; });

  // ---------------------------------------------------------------- once a frame, from the village camera
  const lights = {};
  function lightMul(l, key, k) { const m = lights[key] || (lights[key] = { base: l.intensity, put: l.intensity }); if (Math.abs(l.intensity - m.put) > 1e-4) m.base = l.intensity; m.put = l.intensity = m.base * k; }
  // the haze takes on the weather's colour; the village's own is kept and put back for the map and cut scenes
  const mist = {};
  function haze(c) {
    const f = VG.api.scene().fog; if (!f) return;
    if (f !== mist.f) { mist.f = f; mist.c0 = f.color.clone(); mist.put = f.color.clone(); } else if (!f.color.equals(mist.put)) mist.c0.copy(f.color);
    f.color.copy(c || mist.c0); mist.put.copy(f.color);
  }
  function update(camera, cur, dt) {
    const sc = VG.api.scene(), out = VG.api.maps.out;
    if (!splash) begin(sc);
    if (out && !S.meadow) { S.meadow = meadow(out); }
    S.inside = !!cur.interior; S.t += dt; days(dt);
    const T = full(S.kind), N = S.now, snap = S.snap, sl = S.slow || 1;
    for (const k of NUM) { const sp = k === "wet" ? (T.wet < N.wet ? 0.12 : 0.35) : k === "rain" ? 0.5 : 0.32; N[k] = snap ? T[k] : N[k] + (T[k] - N[k]) * (1 - Math.exp(-dt * sp * 1.6 * (k === "wet" && T.wet < N.wet ? 0.4 : sl))); }
    N.tk = snap ? T.tint[1] : (N.tk || 0) + (T.tint[1] - (N.tk || 0)) * (1 - Math.exp(-dt * 0.5 * sl)); if (T.tint[1] > 0) S.tint.lerp(col.a.set(T.tint[0]), snap ? 1 : 1 - Math.exp(-dt * 0.8));
    S.blow += dt * (0.4 + N.wind * 0.9); S.wclock = (S.wclock || 0) + dt * (0.55 + N.wind * 0.75);
    const inn = S.inside, A = U.uWxA.value, B = U.uWxB.value, C = U.uWxC.value;
    for (const a of air) a.visible = !inn && N[a.userData.kind] > 0.02; splash.visible = !inn && N.rain > 0.05; sound();
    if (S.sun) { lightMul(S.sun, "sun", inn ? 1 : N.sun); lightMul(S.hemi, "hemi", inn ? 1 : N.hemi); }
    A.x = S.t * (0.5 + N.wind * 1.2); A.y = S.t * 0.25; A.z = inn ? 0 : N.shade * 0.62; A.w = inn ? 0 : N.wet; C.x = N.rain; C.y = N.wind; C.z = S.wclock; B.w = S.t; if (inn) { haze(); S.snap = false; return; }
    { const p = VG.api.player; AIR.uHeart.value.set(p.x, p.y + 1.5, p.z - 2); }
    const hour = VG.lightNow(), H = HOURS[hour] || HOURS.morning, k = snap ? 1 : 1 - Math.exp(-dt * 0.55);
    col.top.lerp(col.a.set(H[0]), k); col.hor.lerp(col.a.set(H[1]), k);
    S.hour.stars += ((hour === "night" ? 1 : 0) - S.hour.stars) * k; S.hour.red += ((hour === "dusk" ? 1 : 0) - S.hour.red) * k;
    const lum = 1 - S.hour.stars * 0.78 - S.hour.red * 0.15; col.b.copy(S.tint).multiplyScalar(lum);
    const top = col.c.copy(col.top).lerp(col.b, N.tk * 0.85), hor = col.d.copy(col.hor).lerp(col.b, N.tk * 0.8);
    top.lerp(hor, 0.45).multiplyScalar(1 - N.dark * 0.15); B.x = top.r; B.y = top.g; B.z = top.b;
    haze(mist.c0 && col.a.copy(mist.c0).lerp(hor, N.tk * 0.5));
    for (const a of air) { const q = a.material.uniforms; q.time.value = S.t; q.blow.value = S.blow; q.wind.value = N.wind; q.amt.value = N[a.userData.kind]; q.lum.value = Math.max(0.25, lum); }
    if (splash.visible) { const G = cur.grid, p = VG.api.player, M = S.m4 || (S.m4 = new THREE.Matrix4()); M.identity(); for (let i = 0; i < SPL; i++) { const s = spl[i]; s.t += dt * 2.6; if (s.t >= 1) { s.t = rnd() * 0.3; const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 11; s.x = p.x + Math.cos(a) * r; s.z = p.z + Math.sin(a) * r; const y = G.maxAt(s.x, s.z, 0.05); s.y = y > 40 || y < -1 ? -9 : y + 0.03; } const z = i < SPL * N.rain ? 0.04 + s.t * 0.15 : 0.0001; M.makeScale(z, 1, z); M.setPosition(s.x, s.y, s.z); splash.setMatrixAt(i, M); } splash.instanceMatrix.needsUpdate = true; }
    for (const im of patches) im.visible = im.boundingSphere.center.distanceTo(camera.position) < 48 + im.boundingSphere.radius;
    if (S.bfly) { const day = 1 - S.hour.stars; S.bfly.visible = N.rain < 0.2 && day > 0.5 && N.wind < 1; S.bfly.material.uniforms.time.value = S.t; S.bfly.material.uniforms.lum.value = lum; }
    S.snap = false;
  }
  function off() { haze(); if (splash) { S.inside = true; sound(true); splash.visible = false; for (const a of air) a.visible = false; } if (S.sun) { lightMul(S.sun, "sun", 1); lightMul(S.hemi, "hemi", 1); } U.uWxA.value.z = 0; U.uWxA.value.w = 0; }

  patch();
  return { set, auto, sway, update, off, S, KINDS, draw, plan: () => ({ ...DAYS }) };
})();
