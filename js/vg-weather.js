// Living Nazareth (mockup, Bobby 2026-12-27): a real sky, weather that comes and goes, and scenery that moves.
// Only runs with the walk-in views (js/vg-first.js), so the live game is unchanged.
//
//   VGWeather.set("rain")        ease to a kind of weather (see KINDS); set(k, true) = at once
//   VGWeather.auto(true)         let the weather change by itself
//
// Everything is made in code. Each piece marked SLOT can take a picture from Bobby instead (see SLOTS).
// Comfort: nothing here moves the camera. No lightning flashes, no shaking, and trees and grass sway slowly.
// The weather itself is imagined; the signs behind it are from the Gospels (Luke 12:54, Matthew 16:2, John 3:8).
const VGWeather = (() => {
  const enabled = typeof VGFirst !== "undefined" && VGFirst.enabled;
  const SLOTS = {}; // name: "data/sky/<file>" (clouds, ridges, leaf, drop...) once Bobby's pictures arrive
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, rnd = Math.random;

  // cover: how much cloud; dark: how heavy; west: a cloud bank rising in the west; sun/hemi: light; wind; rain; wet: ground;
  // near/far: haze; leaf: blown leaves; mote: drifting pollen; bow: rainbow; tint: [colour, how much] over sky and haze; light: the hour
  const BASE = { cover: 0.42, dark: 0, west: 0, sun: 1, hemi: 1, wind: 0.35, rain: 0, wet: 0, near: 45, far: 190, leaf: 0, mote: 0.8, bow: 0, shade: 0.55, tint: ["#ffffff", 0], light: null };
  const KINDS = {
    clear: { name: "Fair morning" },
    wind: { name: "Windy", cover: 0.5, wind: 1.25, leaf: 1, mote: 0.2, shade: 0.75 },
    gather: { name: "Cloud in the west", cover: 0.4, west: 1, dark: 0.25, wind: 0.8, leaf: 0.35, sun: 0.8, shade: 0.8, mote: 0, tint: ["#a9b0b4", 0.25] },
    rain: { name: "Spring rain", cover: 0.95, dark: 0.75, sun: 0.22, hemi: 0.92, wind: 0.7, rain: 1, wet: 1, near: 18, far: 115, mote: 0, shade: 0.2, tint: ["#8d989e", 0.8] },
    after: { name: "After the rain", cover: 0.52, dark: 0.12, sun: 1.05, wind: 0.35, wet: 0.85, bow: 1, mote: 0.3, shade: 0.6 },
    mist: { name: "Morning mist", cover: 0.35, sun: 0.7, hemi: 1.1, wind: 0.12, wet: 0.25, near: 3, far: 58, mote: 0, shade: 0.1, tint: ["#e6dccb", 0.7] },
    evening: { name: "Red evening", cover: 0.55, wind: 0.25, sun: 1.1, light: "dusk", mote: 0.5, shade: 0.2 },
    night: { name: "Starry night", cover: 0.3, wind: 0.2, light: "night", mote: 0, shade: 0, sun: 1.25, hemi: 1.15 },
  };
  const ORDER = ["clear", "wind", "gather", "rain", "after", "evening", "night", "mist"];
  const HOLD = 32;
  const NUM = ["cover", "dark", "west", "sun", "hemi", "wind", "rain", "wet", "near", "far", "leaf", "mote", "bow", "shade"];
  const full = (k) => Object.assign({}, BASE, KINDS[k]);
  const S = { kind: "clear", now: full("clear"), tint: null, tk: 0, auto: false, t: 0, hold: 0, blow: 0, drift: 0, ready: false };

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

  // ---------------------------------------------------------------- the sky
  const SKYF = `varying vec3 d; uniform vec3 top, hor, sun, glow; uniform vec4 wx; uniform vec4 wy;
    ${NOISE}
    void main(){ vec3 r = normalize(d); float y = max(r.y, 0.0); vec3 S = normalize(sun);
      float dark = wx.y, bow = wx.w, stars = wy.x, red = wy.y, time = wy.z;
      vec3 s = mix(hor, top, pow(smoothstep(0.0, 0.62, y), 0.75));
      float k = max(dot(r, S), 0.0), open = 1.0 - dark;
      // a red evening: bands of rose and gold that gather round the sun
      float az = 0.5 + 0.5 * dot(normalize(r.xz + 1e-4), normalize(S.xz + 1e-4));
      s = mix(s, mix(vec3(1.0,0.62,0.30), vec3(0.86,0.30,0.30), smoothstep(0.02,0.24,y)), red * smoothstep(0.5, 0.0, y) * (0.35 + 0.65 * az));
      s += glow * (0.26 * pow(k, 8.0) + 0.22 * pow(k, 40.0)) * open;
      if (stars < 0.5) s = mix(s, mix(vec3(1.0, 0.95, 0.76), vec3(1.0, 0.80, 0.46), red), smoothstep(0.9985, 0.9988, k) * open);
      // stars, a faint milky band and a moon
      if (stars > 0.01) { vec2 q = r.xz / (1.0 + r.y) * 60.0, c = floor(q), f = fract(q) - 0.5; float h = wxH(c); vec2 o = f - (vec2(wxH(c+3.0), wxH(c+7.0)) - 0.5) * 0.7;
        float tw = 0.75 + 0.25 * sin(time * 1.3 + h * 60.0); s += stars * vec3(1.0,0.95,0.85) * smoothstep(0.10 * h, 0.0, length(o)) * step(0.55, h) * tw * smoothstep(0.05, 0.3, y) * 1.1;
        float band = exp(-pow(dot(r, normalize(vec3(0.6,0.35,-0.5))) * 3.6, 2.0)); s += stars * vec3(0.16,0.17,0.27) * band * (0.4 + 0.6 * wxN(r.xz * 9.0 + r.y * 7.0));
        s += stars * vec3(0.5, 0.55, 0.75) * 0.3 * pow(max(dot(r, normalize(vec3(-0.55, 0.36, -0.75))), 0.0), 40.0); }
      // the rainbow as five rolls of clay side by side
      if (bow > 0.01) { float a = degrees(acos(clamp(dot(r, normalize(vec3(-S.x, -0.10, -S.z))), -1.0, 1.0))), t = (a - 35.0) / 7.5;
        if (t > 0.0 && t < 1.0) { float b = floor(t * 5.0), f = fract(t * 5.0); vec3 rb = b < 1.0 ? vec3(0.50,0.38,0.66) : b < 2.0 ? vec3(0.30,0.52,0.76) : b < 3.0 ? vec3(0.45,0.66,0.36) : b < 4.0 ? vec3(0.95,0.76,0.32) : vec3(0.82,0.36,0.27);
          rb *= 0.80 + 0.32 * sin(clamp(f, 0.0, 1.0) * 3.14159); s = mix(s, rb, bow * 0.62 * smoothstep(0.0, 0.03, t) * smoothstep(1.0, 0.97, t) * smoothstep(-0.02, 0.10, y)); } }
      gl_FragColor = vec4(s, 1.0);
      #include <colorspace_fragment>
    }`;
  const HOURS = { morning: ["#3f8edc", "#f6ddb4", "#fff1c8"], day: ["#4796dc", "#ecdfc6", "#fff2d6"], noon: ["#3f90dc", "#eee2cc", "#fff6e0"], afternoon: ["#5a9ad0", "#f6d2a0", "#ffe0a8"], dusk: ["#46487e", "#f3a070", "#ffb070"], night: ["#0b1132", "#2b3562", "#33406e"] };
  let dome = null;
  const col = { top: null, hor: null };
  function makeSky(sc) {
    const V = (x) => ({ value: new THREE.Color(x || "#fff") });
    dome = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
      uniforms: { top: V(), hor: V(), glow: V(), sun: { value: new THREE.Vector3(0, 1, 0) }, wx: { value: new THREE.Vector4() }, wy: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: SKYF }));
    dome.renderOrder = -10; dome.frustumCulled = false; dome.castShadow = false; sc.add(dome); makeClouds(sc);
    col.top = new THREE.Color("#4f9be0"); col.hor = new THREE.Color("#f3dcb8"); col.glow = new THREE.Color("#fff1c8"); col.a = new THREE.Color(); col.b = new THREE.Color(); S.tint = new THREE.Color("#ffffff");
    S.hour = { stars: 0, red: 0 };
  }

  // ---------------------------------------------------------------- sculpted clouds, hills and moon (SLOTS)
  // Piles of faceted clay balls, after Bobby's clouds in Joseph's Dream: cream on top, blue in the creases. They swell up
  // out of nothing when the sky clouds over and shrink away again. The hills are faceted ranges in the same clay.
  let far = null; const FARU = { lit: { value: new THREE.Color() }, foot: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, sunC: { value: new THREE.Color() }, wx: { value: new THREE.Vector4() }, turn: { value: 0 }, haze: { value: 0 }, ridge: { value: new THREE.Color() } };
  const LITF = "vec3 n = normalize(cross(dFdx(vw), dFdy(vw))); vec3 S = normalize(sun);";
  function ball(p, ao, balls, i, detail) {          // one dented ball of clay, darker where it presses into its neighbours
    const [bx, by, bz, r, sq] = balls[i], g = new THREE.IcosahedronGeometry(1, detail), a = g.attributes.position, v = new THREE.Vector3(), seen = {};
    for (let k = 0; k < a.count; k++) { v.fromBufferAttribute(a, k).normalize(); const key = [v.x, v.y, v.z].map((q) => q.toFixed(3)).join(), d = seen[key] || (seen[key] = [0.93 + rnd() * 0.10, (rnd() - 0.5) * 0.09, (rnd() - 0.5) * 0.09]);
      const x = bx + (v.x + d[1]) * r * d[0], y = by + v.y * r * sq * d[0], z = bz + (v.z + d[2]) * r * d[0]; p.push(x, y, z); let o = 1;
      balls.forEach(([cx, cy, cz, cr, cs], j) => { if (j !== i) o = Math.min(o, clamp((Math.hypot(x - cx, (y - cy) / cs, z - cz) / cr - 0.98) * 2.6, 0, 1)); }); ao.push(o); }
  }
  function cloudShape(kind) {
    const B = []; let n;
    if (kind === 0) { B.push([0, 0.52, 0, 0.62, 0.9], [-0.62, 0.3, 0.1, 0.48, 0.9], [0.62, 0.26, 0.08, 0.5, 0.88], [-0.2, 0.12, 0.42, 0.5, 0.85], [0.34, 0.08, 0.42, 0.44, 0.85], [-1.12, 0.06, 0, 0.34, 0.85], [1.14, 0.04, 0, 0.34, 0.85], [-1.48, -0.04, 0, 0.19, 0.85], [1.48, -0.05, 0, 0.18, 0.85], [-0.7, 0, 0.36, 0.36, 0.8], [0.84, -0.02, 0.32, 0.32, 0.8], [0.05, -0.12, 0.1, 0.62, 0.6]); }          // a tall heap
    else { n = kind === 1 ? 7 : 5; for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, e = 1 - u * u * 0.55; B.push([u * (kind === 1 ? 1.7 : 1.1), 0.02, 0.24, 0.40 * e * (0.9 + rnd() * 0.25), 0.8], [u * (kind === 1 ? 1.45 : 0.9), 0.24 * e, -0.05, 0.36 * e * (0.85 + rnd() * 0.3), 0.8]); if (i % 2) B.push([u * 1.2, -0.16, 0.1, 0.34 * e, 0.62]); } }          // a long roll, a short roll
    const p = [], ao = []; B.forEach((_, i) => ball(p, ao, B, i, B[i][3] > 0.43 ? 2 : 1)); return [p, ao];
  }
  function makeClouds(sc) {
    far = new THREE.Group(); sc.add(far); let sd = 5; const jr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const put = [[], [], []];
    // [bearing, height above the horizon, size, how cloudy it must be, belongs to the bank in the west]
    for (let i = 0; i < 62; i++) { const e = i < 44 ? 0.12 + jr() * 0.26 : 0.42 + jr() * 0.42; put[i % 3].push([i * 2.399 + jr() * 0.5, e, (i < 44 ? 17 : 30) * (0.7 + jr() * 0.75), 0.02 + (i * 0.618 % 1) * 0.80, 0]); }
    for (let i = 0; i < 8; i++) put[i % 3].push([i / 8 * 6.283 + 0.35 + jr() * 0.3, 0.29 + jr() * 0.13, 20 + jr() * 9, 0, 0]);          // a few that are nearly always there, clear of the hills
    for (let i = 0; i < 24; i++) put[i % 3 === 1 ? 1 : 0].push([-Math.PI / 2 + (jr() - 0.5) * 2.0, 0.06 + (i % 4) * 0.08 + jr() * 0.05, 22 + jr() * 12, 0, 1]);
    const vs = `attribute float ao; attribute vec4 at; attribute float bank; uniform float turn; uniform vec4 wx; varying vec3 vw; varying float vao, vy, vb;
      void main(){ float az = at.x + (bank > 0.5 ? 0.0 : turn * (0.7 + 0.6 * fract(at.w * 7.0))); vec3 out_ = vec3(sin(az), 0.0, cos(az)), side = vec3(out_.z, 0.0, -out_.x);
        float k = bank > 0.5 ? smoothstep(0.0, 1.0, wx.z * 1.35 - at.y * 0.8) : smoothstep(at.w, at.w + 0.14, wx.x); float s = at.z * k;
        vec3 c = (out_ * cos(at.y) + vec3(0.0, sin(at.y), 0.0)) * (235.0 + 20.0 * fract(at.w * 5.0)); vec3 l = -side * position.x + vec3(0.0, position.y, 0.0) - out_ * position.z;
        vw = c + l * s; vao = ao; vy = position.y; vb = bank; gl_Position = projectionMatrix * viewMatrix * vec4(vw + cameraPosition, 1.0); if (k < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
    const fs = `uniform float haze; uniform vec3 lit, foot, hor, sun, sunC; uniform vec4 wx; varying vec3 vw; varying float vao, vy, vb; void main(){ ${LITF} if (dot(n, vw) > 0.0) n = -n;
        float dk = clamp(wx.y + vb * 0.55, 0.0, 1.0), l = 0.5 + 0.5 * dot(n, normalize(vec3(S.x, max(S.y, 0.35), S.z))), up = 0.5 + 0.5 * n.y; float t = clamp(l * 0.55 + up * 0.55 - 0.10 + vy * 0.10, 0.0, 1.0) * mix(0.55, 1.0, vao);
        vec3 c = mix(foot, lit, smoothstep(0.12, 0.92, t)); c = mix(c, c * sunC, 0.75 * (1.0 - dk)); c *= mix(vec3(1.0), vec3(0.42, 0.47, 0.57), dk);
        c = mix(hor, c, (0.55 + 0.45 * smoothstep(0.0, 0.26, normalize(vw).y)) * (1.0 - haze * 0.75)); gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`;
    const m = new THREE.ShaderMaterial({ uniforms: FARU, vertexShader: vs, fragmentShader: fs, fog: false });
    put.forEach((l, k) => { const [p, ao] = cloudShape(k), g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("ao", new THREE.Float32BufferAttribute(ao, 1));
      g.setAttribute("at", new THREE.InstancedBufferAttribute(new Float32Array(l.flatMap((q) => q.slice(0, 4))), 4)); g.setAttribute("bank", new THREE.InstancedBufferAttribute(new Float32Array(l.map((q) => q[4])), 1)); g.instanceCount = l.length;
      const c = new THREE.Mesh(g, m); c.frustumCulled = false; c.renderOrder = -8; far.add(c); });
    // three far ranges, paler with distance; to the east the round top of Mount Tabor
    const hp = [], hk = []; const ring = (R, h0, h1, N, kf, tabor) => { const at = (i, row) => { i = (i + N) % N; const a = (i + row * 0.5) / N * 6.283185, r = Math.abs(Math.sin(i * 12.9898 + R) * 43758.5453 % 1), sw = 0.55 + 0.45 * Math.sin(a * 3 + R) * Math.sin(a * 5 + R * 2), T = tabor ? Math.max(0, 1 - Math.pow((a - 1.3) / 0.19, 2)) * 16 : 0;
        const H = Math.max((h0 + (h1 - h0) * sw) * (0.8 + r * 0.4), T), y = [-14, H * 0.45, H][row], d = R + [-16, -6, 4][row] + r * 5; return [Math.sin(a) * d, y, Math.cos(a) * d]; };
      for (let i = 0; i < N; i++) for (let w = 0; w < 2; w++) { const a = at(i, w), b = at(i + 1, w), c = at(i, w + 1), d = at(i + 1, w + 1); hp.push(...a, ...b, ...c, ...b, ...d, ...c); for (let q = 0; q < 6; q++) hk.push(kf); } };
    ring(270, 14, 27, 84, 0.30, false); ring(256, 8, 19, 76, 0.48, true); ring(242, 3, 11, 90, 0.68, false);
    const hg = new THREE.BufferGeometry(); hg.setAttribute("position", new THREE.Float32BufferAttribute(hp, 3)); hg.setAttribute("k", new THREE.Float32BufferAttribute(hk, 1));
    const hills = new THREE.Mesh(hg, new THREE.ShaderMaterial({ uniforms: FARU, side: THREE.DoubleSide, fog: false, vertexShader: "attribute float k; varying vec3 vw; varying float vk; void main(){ vw = position; vk = k; gl_Position = projectionMatrix * viewMatrix * vec4(position + vec3(cameraPosition.x, 0.0, cameraPosition.z), 1.0); }",
      fragmentShader: `uniform float haze; uniform vec3 hor, ridge, sun; uniform vec4 wx; varying vec3 vw; varying float vk; void main(){ ${LITF} if (dot(n, vw) > 0.0) n = -n; float l = 0.62 + 0.55 * dot(n, S); vec3 c = mix(hor, ridge * l * 1.15, vk * (1.0 - wx.y * 0.5) * (1.0 - haze * 0.75)); c = mix(hor, c, smoothstep(-10.0, 6.0, vw.y)); gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` })); hills.frustumCulled = false; hills.renderOrder = -9; far.add(hills);
    // Bobby's clay moon from the dream
    const mt = new THREE.TextureLoader().load("data/joseph/dream-moon.webp?v=1"); mt.colorSpace = THREE.SRGBColorSpace;
    S.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, transparent: true, fog: false, depthWrite: false, toneMapped: false, opacity: 0 })); S.moon.scale.set(26, 28, 1); S.moon.renderOrder = -9.5; far.add(S.moon);
  }

  // ---------------------------------------------------------------- things in the air, in one box round the camera: rain, leaves, pollen
  // one small quad each, moved entirely on the graphics chip
  let air = [];
  function cloudOf(n, kind) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const o = new Float32Array(n * 4); for (let i = 0; i < o.length; i++) o[i] = rnd(); g.setAttribute("o", new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
    const move = { // box size, position in the box, then the quad
      rain: ["vec3 B = vec3(26.0, 13.0, 26.0); vec3 q = o.xyz * B + vec3(blow * 2.0, -t * (13.0 + o.w * 4.0), blow * 0.5);", "vec3 up = normalize(vec3(-0.15 * wind, 1.0, -0.04)); vec3 sd = normalize(cross(up, w - cameraPosition)); w += sd * position.x * (0.020 + o.w * 0.010) + up * position.y * (0.19 + o.w * 0.10);", "vec2 z = uv2 - 0.5; float hw = 0.5 * sqrt(max(0.0, 1.0 - pow(uv2.y * 2.0 - 0.7, 2.0) / (uv2.y < 0.35 ? 0.49 : 1.69))); if (abs(z.x) > hw) discard; a = amt * 0.85; c = mix(vec3(0.42, 0.58, 0.76), vec3(0.80, 0.89, 0.95), smoothstep(0.2, -0.3, z.x + (0.35 - uv2.y) * 0.3)) * lum;"],
      leaf: ["vec3 B = vec3(22.0, 5.0, 22.0); vec3 q = o.xyz * B + vec3(t * (3.0 + o.w * 1.6), -t * 0.35 + sin(t * 1.3 + o.w * 40.0) * 0.35, t * 0.9 + sin(t + o.x * 30.0) * 0.5);", "float an = t * (2.0 + o.w * 3.0) + o.x * 30.0; vec3 e1 = vec3(cos(an), sin(an * 0.7) * 0.6, sin(an)), e2 = normalize(vec3(-sin(an) * 0.5, 1.0, cos(an) * 0.5)); w += (e1 * position.x * 0.5 + e2 * position.y) * 0.15;", "vec2 z = uv2 - 0.5; if (abs(z.x) > 0.5 * (1.0 - 4.0 * z.y * z.y)) discard; a = amt; c = mix(vec3(0.42, 0.47, 0.22), vec3(0.70, 0.56, 0.28), id) * lum;"],
      mote: ["vec3 B = vec3(16.0, 5.0, 16.0); vec3 q = o.xyz * B + vec3(t * 0.25 + sin(t * 0.5 + o.w * 20.0) * 0.3, sin(t * 0.4 + o.w * 30.0) * 0.4, t * 0.1);", "vec3 f = normalize(w - cameraPosition), sd = normalize(cross(vec3(0.0, 1.0, 0.0), f)), up = cross(f, sd); w += (sd * position.x + up * position.y) * (0.03 + o.w * 0.03);", "a = amt * 0.6 * smoothstep(0.5, 0.05, length(uv2 - 0.5)) * (0.5 + 0.5 * sin(time + id * 50.0)); c = vec3(1.0, 0.93, 0.72) * lum;"],
    }[kind];
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: { time: { value: 0 }, blow: { value: 0 }, wind: { value: 0 }, amt: { value: 0 }, lum: { value: 1 } },
      vertexShader: `attribute vec4 o; uniform float time, wind, blow; varying vec2 uv2; varying float id; varying float fd; void main(){ uv2 = position.xy + 0.5; id = o.w; float t = ${kind === "leaf" ? "blow" : "time"};
        ${move[0]} vec3 lo = cameraPosition - B * vec3(0.5, ${kind === "rain" ? "0.4" : "0.55"}, 0.5); vec3 w = lo + mod(q - lo, B); vec3 rel = abs(w - lo - B * 0.5) / B * 2.0; fd = smoothstep(1.0, 0.75, max(rel.x, rel.z)) * smoothstep(1.4, 3.2, distance(w, cameraPosition));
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

  // ---------------------------------------------------------------- swallows overhead, butterflies over the flowers (flapped on the graphics chip)
  function flock(n, o) {
    const g = new THREE.InstancedBufferGeometry(), P = [0, 0, -0.5, 0, 0, 0.35, -1, 0, -0.1, 0, 0, -0.5, 1, 0, -0.1, 0, 0, 0.35, -0.09, 0, -0.35, 0.09, 0, -0.35, 0, 0, 0.6, -0.09, 0, 0.45, 0.09, 0, 0.45, 0, 0, 0.95].map((v) => v);
    g.setAttribute("position", new THREE.Float32BufferAttribute(o.fly ? [0, 0, -0.5, 0, 0, 0.5, -0.8, 0, -0.55, 0, 0, 0.5, -0.65, 0, 0.6, -0.8, 0, -0.55, 0, 0, -0.5, 0.8, 0, -0.55, 0, 0, 0.5, 0, 0, 0.5, 0.8, 0, -0.55, 0.65, 0, 0.6] : P, 3));
    const a = new Float32Array(n * 4), c = new Float32Array(n * 4), C = new THREE.Color();
    for (let i = 0; i < n; i++) { const at = o.at(i); a.set([at[0], at[1], at[2], rnd()], i * 4); C.set(o.col[i % o.col.length]); c.set([C.r, C.g, C.b, at[3]], i * 4); }
    g.setAttribute("a", new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute("c", new THREE.InstancedBufferAttribute(c, 4)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { time: { value: 0 }, lum: { value: 1 } }, vertexShader: `attribute vec4 a, c; uniform float time; varying vec3 k; void main(){ k = c.rgb;
        float sp = ${o.fly ? "0.5 + a.w * 0.5" : "0.30 + a.w * 0.10"}, t = time * sp + a.w * 60.0, R = c.w; vec3 at = a.xyz + vec3(cos(t) * R + sin(t * 2.3) * R * 0.35, ${o.fly ? "sin(time * 2.0 + a.w * 9.0) * 0.16 + sin(t * 3.0) * 0.2" : "sin(t * 1.7) * 1.4"}, sin(t) * R * 0.8 + cos(t * 1.9) * R * 0.3);
        vec2 v = normalize(vec2(-sin(t) * R + cos(t * 2.3) * R * 0.8, cos(t) * R * 0.8 - sin(t * 1.9) * R * 0.57)); vec3 f = vec3(v.x, 0.0, v.y), s = vec3(-v.y, 0.0, v.x);
        float fl = ${o.fly ? "sin(time * 17.0 + a.w * 50.0) * 1.0 + 0.3" : "sin(time * 9.0 + a.w * 50.0) * 0.55 * smoothstep(-0.2, 0.5, sin(time * 0.8 + a.w * 30.0)) + 0.12"}; float L = ${o.size.toFixed(3)};
        vec3 w = at + (s * position.x * cos(fl) + vec3(0.0, abs(position.x) * sin(fl), 0.0) - f * position.z) * L; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      fragmentShader: "uniform float lum; varying vec3 k; void main(){ gl_FragColor = vec4(k * lum, 1.0);\n#include <colorspace_fragment>\n}" });
    const k = new THREE.Mesh(g, m); k.frustumCulled = false; return k;
  }

  // ---------------------------------------------------------------- the meadow, wheat, flowers and washing lines
  const cloths = []; let ground = null;
  const swayMat = (o) => { const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: 1, vertexColors: true, side: THREE.DoubleSide }, o));
    m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + SWAY).replace("#include <beginnormal_vertex>", "vec3 objectNormal = vec3(0.0, 1.0, 0.0);").replace("#include <begin_vertex>", `#include <begin_vertex>
      { vec2 wa = instanceMatrix[3].xz; float far = distance(wa, cameraPosition.xz); transformed *= 1.0 - smoothstep(26.0, 38.0, far); vec2 s = wxSway(wa, position.y * position.y * 0.85); transformed.x += s.x; transformed.z += s.y; }`);
      sh.uniforms.uWxC = U.uWxC; sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;"); };
    m.customProgramCacheKey = () => "wxgrass"; return m; };
  function blades(list, w = 0.05) {          // list of [x, z, height, lean x, lean z, foot colour, tip colour, width]
    const p = [], c = [], F = new THREE.Color(), T = new THREE.Color();
    for (const [x, z, h, lx, lz, a, b, k = 1] of list) { const an = Math.atan2(lz, lx) + 1.57, dx = Math.cos(an) * w * k, dz = Math.sin(an) * w * k; F.set(a); T.set(b); const M = F.clone().lerp(T, 0.55), mx = x + lx * 0.4, mz = z + lz * 0.4, my = h * 0.6;
      const quad = (P, Q) => { for (let i = 0; i < P.length; i++) { p.push(...P[i]); c.push(Q[i].r, Q[i].g, Q[i].b); } };
      quad([[x - dx, 0, z - dz], [x + dx, 0, z + dz], [mx + dx * 0.8, my, mz + dz * 0.8], [x - dx, 0, z - dz], [mx + dx * 0.8, my, mz + dz * 0.8], [mx - dx * 0.8, my, mz - dz * 0.8], [mx - dx * 0.8, my, mz - dz * 0.8], [mx + dx * 0.8, my, mz + dz * 0.8], [x + lx, h, z + lz]], [F, F, M, F, M, M, M, M, T]); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
  }
  function scatter(group, geo, mat, spots, scale) {          // cut into squares, so the ones behind you aren't drawn
    const cells = {}, M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
    for (const s of spots) (cells[(s[0] / 16 | 0) + "," + (s[2] / 16 | 0)] ||= []).push(s);
    for (const l of Object.values(cells)) { const im = new THREE.InstancedMesh(geo, mat, l.length); l.forEach(([x, y, z], i) => { const k = scale[0] + rnd() * (scale[1] - scale[0]); im.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(Y, rnd() * 6.283), new THREE.Vector3(k, k * (0.8 + rnd() * 0.4), k))); }); im.computeBoundingSphere(); im.receiveShadow = true; group.add(im); }
  }
  function meadow(out) {
    const g = new THREE.Group(), L = out.L || {}, G = out.grid, W = 96, D = 72, green = out.greenAt || (() => false), paved = out.pavedAt || (() => true); out.group.add(g);
    out.group.traverse((n) => { if (n.name === "tufts") n.visible = false; });
    const tuft = blades(Array.from({ length: 6 }, () => { const a = rnd() * 6.283, r = rnd() * 0.12, h = 0.13 + rnd() * 0.13; return [Math.cos(a) * r, Math.sin(a) * r, h, Math.cos(a) * h * 0.5, Math.sin(a) * h * 0.5, "#5f7030", rnd() < 0.25 ? "#a89a4a" : "#87994a"]; }), 0.034);
    const spots = [], fl = [];
    for (let i = 0; i < 26000 && spots.length < 5600; i++) { const x = rnd() * W, z = rnd() * D, y = G.at(x, z); if (y > (x > 76 ? 0.3 : 1.4) || !green(x, z) || paved(x, z)) continue; if (Math.abs(G.at(x + 0.25, z) - y) > 0.1 || Math.abs(G.at(x, z + 0.25) - y) > 0.1) continue; spots.push([x, y, z]); if (rnd() < 0.09) fl.push([x + 0.1, y, z + 0.1]); }
    const gm = swayMat({}); scatter(g, tuft, gm, spots, [0.8, 1.5]);
    // small white, yellow and purple flowers (never red: the red anemones are a find)
    ["#fbf6e6", "#f4cf4e", "#a982c8"].forEach((c, k) => { 
      const p = [], cc = [], F = new THREE.Color(c), Y = new THREE.Color("#e8b030"), St = new THREE.Color("#75863a");
      for (const [x, z, h] of [[0, 0, 0.24], [0.13, 0.06, 0.17], [-0.08, 0.12, 0.2]]) { p.push(x - 0.008, 0, z, x + 0.008, 0, z, x, h, z); for (let i = 0; i < 3; i++) cc.push(St.r, St.g, St.b);
        for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, b = a + 1.0; p.push(x, h, z, x + Math.cos(b) * 0.05, h + 0.025, z + Math.sin(b) * 0.05, x + Math.cos(a) * 0.05, h + 0.025, z + Math.sin(a) * 0.05); cc.push(Y.r, Y.g, Y.b, F.r, F.g, F.b, F.r, F.g, F.b); } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(cc, 3)); geo.computeVertexNormals();
      scatter(g, geo, gm, fl.filter((_, i) => i % 3 === k), [0.9, 1.5]); });
    S.flowers = fl;
    // standing wheat, waving in the field
    const f = { x0: 74, z0: 52, x1: 93, z1: 68 }, wh = [], ear = blades(Array.from({ length: 10 }, () => { const x = (rnd() - 0.5) * 0.36, z = (rnd() - 0.5) * 0.36, h = 0.62 + rnd() * 0.22; return [x, z, h, (rnd() - 0.5) * 0.16, (rnd() - 0.5) * 0.16, "#94762f", "#cfa448", 1.0]; }), 0.034);
    for (let x = f.x0 + 0.4; x < f.x1; x += 0.42) for (let z = f.z0 + 0.4; z < f.z1; z += 0.42) { const X = x + (rnd() - 0.5) * 0.3, Z = z + (rnd() - 0.5) * 0.3; if (paved(X, Z) || G.at(X, Z) > 0.3 || rnd() < 0.12) continue; wh.push([X, Math.max(0, G.at(X, Z)), Z]); }
    scatter(g, ear, gm, wh, [0.75, 1.0]);
    lines(g, G);
    // life: butterflies over the flowers, swallows over the roofs
    const some = fl.length ? fl : [[48, 0, 38]];
    S.bfly = flock(26, { fly: true, size: 0.075, col: ["#fbf3dc", "#f2b03c", "#e8d25a", "#8fb4dc"], at: (i) => { const s = some[(i * 37) % some.length]; return [s[0], s[1] + 0.7, s[2], 0.8]; } });
    S.birds = flock(34, { size: 0.3, col: ["#2c2a34", "#3a3440"], at: (i) => { const c = [[46, 9.5, 27], [62, 11, 40], [22, 10, 40]][i % 3]; return [c[0] + rnd() * 6, c[1] + rnd() * 3, c[2] + rnd() * 6, 9 + rnd() * 7]; } });
    g.add(S.bfly, S.birds); return g;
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
  function sound() {
    if (!snd.ac) { if (typeof Sound === "undefined" || !Sound.started || !Sound.started()) return; const ac = Sound.ctx(), bus = Sound.envBus && Sound.envBus(); if (!ac || !bus) return;
      const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
      const mk = (type, f, q) => { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(bus); s.start(); return { g, fl }; };
      snd.ac = ac; snd.rain = mk("highpass", 1800, 0.3); snd.low = mk("lowpass", 420, 0.4); snd.wind = mk("bandpass", 330, 0.9); }
    const t = snd.ac.currentTime, inn = S.inside ? 0.35 : 1, N = S.now, go = VG.isRunning() && !VG.api.locked ? 1 : 1;
    snd.rain.g.gain.setTargetAtTime(N.rain * 0.05 * inn * go, t, 0.6); snd.low.g.gain.setTargetAtTime(N.rain * 0.10 * inn * go, t, 0.6);
    snd.wind.g.gain.setTargetAtTime(Math.max(0, N.wind - 0.4) * (0.10 + 0.05 * Math.sin(S.t * 0.7)) * inn, t, 0.8); snd.wind.fl.frequency.setTargetAtTime(300 + 120 * Math.sin(S.t * 0.45), t, 0.8);
  }

  // ---------------------------------------------------------------- choosing the weather
  let lastHour = null;
  function set(k, now) {
    if (!KINDS[k]) return; const from = S.kind; S.kind = k; S.hold = 0; if (now) { S.snap = true; }
    const A = VG.api, L = KINDS[k].light; void from;
    if (A.cur && !A.cur.interior) {
      const own = A.chapterLight ? A.chapterLight() : "morning";
      if (L) { if (!lastHour) lastHour = own; (now ? A.applyLight : A.fadeLight)(L, 7); } else if (lastHour) { (now ? A.applyLight : A.fadeLight)(lastHour, 7); lastHour = null; }
    }
    marks(); chip(KINDS[k].name);
  }
  const auto = (on) => { S.auto = on; S.hold = 0; marks(); };

  // ---------------------------------------------------------------- once a frame, from the walk-in camera
  const lights = {};
  function lightMul(l, key, k) { const m = lights[key] || (lights[key] = { base: l.intensity, put: l.intensity }); if (Math.abs(l.intensity - m.put) > 1e-4) m.base = l.intensity; m.put = l.intensity = m.base * k; }
  function update(camera, cur, dt) {
    const sc = VG.api.scene(), out = VG.api.maps.out;
    if (!dome) { makeSky(sc); sc.traverse((n) => { if (n.isDirectionalLight) S.sun = n; if (n.isHemisphereLight) S.hemi = n; }); air = [cloudOf(2600, "rain"), cloudOf(70, "leaf"), cloudOf(150, "mote")]; makeSplash(); sc.add(...air, splash); ui(); }
    if (out && !S.meadow) { S.meadow = meadow(out); }
    S.inside = !!cur.interior; S.t += dt; if (S.auto && !VG.api.locked()) { S.hold += dt; if (S.hold > HOLD) set(ORDER[(ORDER.indexOf(S.kind) + 1) % ORDER.length]); }
    const T = full(S.kind), N = S.now, snap = S.snap;
    for (const k of NUM) { const sp = k === "wet" ? (T.wet < N.wet ? 0.12 : 0.35) : k === "rain" ? 0.5 : 0.32; N[k] = snap ? T[k] : N[k] + (T[k] - N[k]) * (1 - Math.exp(-dt * sp * 1.6)); }
    N.tk = snap ? T.tint[1] : (N.tk || 0) + (T.tint[1] - (N.tk || 0)) * (1 - Math.exp(-dt * 0.5)); if (T.tint[1] > 0) S.tint.lerp(col.a.set(T.tint[0]), snap ? 1 : 1 - Math.exp(-dt * 0.8));
    S.blow += dt * (0.4 + N.wind * 0.9); S.drift += dt * (0.001 + N.wind * 0.005); S.wclock = (S.wclock || 0) + dt * (0.55 + N.wind * 0.75);
    const inn = S.inside, A = U.uWxA.value, B = U.uWxB.value, C = U.uWxC.value;
    dome.visible = far.visible = !inn; for (const a of air) a.visible = !inn && N[a.userData.kind] > 0.02; splash.visible = !inn && N.rain > 0.05; sound();
    if (S.sun) { lightMul(S.sun, "sun", inn ? 1 : N.sun); lightMul(S.hemi, "hemi", inn ? 1 : N.hemi); }
    A.x = S.t * (0.5 + N.wind * 1.2); A.y = S.t * 0.25; A.z = inn ? 0 : N.shade * 0.62; A.w = inn ? 0 : N.wet; C.x = N.rain; C.y = N.wind; C.z = S.wclock; B.w = S.t; if (inn) { S.snap = false; return; }

    const hour = VG.lightNow(), H = HOURS[hour] || HOURS.morning, k = snap ? 1 : 1 - Math.exp(-dt * 0.55), D = dome.material.uniforms;
    col.top.lerp(col.a.set(H[0]), k); col.hor.lerp(col.a.set(H[1]), k); col.glow.lerp(col.a.set(H[2]), k);
    S.hour.stars += ((hour === "night" ? 1 : 0) - S.hour.stars) * k; S.hour.red += ((hour === "dusk" ? 1 : 0) - S.hour.red) * k;
    const lum = 1 - S.hour.stars * 0.78 - S.hour.red * 0.15; col.b.copy(S.tint).multiplyScalar(lum);
    D.top.value.copy(col.top).lerp(col.b, N.tk * 0.85); D.hor.value.copy(col.hor).lerp(col.b, N.tk * 0.8); D.glow.value.copy(col.glow);
    const F = FARU; F.lit.value.set("#fff6e4").multiplyScalar(lum); F.foot.value.set("#8ea2c0").multiplyScalar(lum); F.ridge.value.set("#8b9a78").lerp(col.a.set("#8a5a68"), S.hour.red).lerp(col.a.set("#1d2750"), S.hour.stars); F.sunC.value.set("#ffffff").lerp(col.a.set("#ffb48a"), S.hour.red);
    if (S.hour.stars > 0.01) { F.lit.value.lerp(col.a.set("#5f73ad"), S.hour.stars); F.foot.value.lerp(col.a.set("#1c2752"), S.hour.stars); }
    D.sun.value.fromArray(VG.sunDir() || [-14, 22, 10]); if (hour === "dusk") D.sun.value.y *= 0.42; else if (hour !== "night") D.sun.value.y *= 0.8;
    D.wx.value.set(N.cover, N.dark, N.west, N.bow); D.wy.value.set(S.hour.stars, S.hour.red, S.t, 0);
    F.hor.value.copy(D.hor.value); F.sun.value.copy(D.sun.value); F.wx.value.copy(D.wx.value); F.turn.value = S.drift; F.haze.value = clamp((115 - N.far) / 57, 0, 1); dome.position.copy(camera.position);
    S.moon.position.set(-0.55, 0.36, -0.75).normalize().multiplyScalar(285).add(camera.position); S.moon.material.opacity = S.hour.stars * (1 - N.dark);
    if (sc.fog) { sc.fog.near = N.near; sc.fog.far = N.far; sc.fog.color.copy(D.hor.value); }
    col.a.copy(D.top.value).lerp(D.hor.value, 0.45).multiplyScalar(1 - N.dark * 0.15); B.x = col.a.r; B.y = col.a.g; B.z = col.a.b;
    for (const a of air) { const q = a.material.uniforms; q.time.value = S.t; q.blow.value = S.blow; q.wind.value = N.wind; q.amt.value = N[a.userData.kind]; q.lum.value = Math.max(0.25, lum); }
    if (splash.visible) { const G = cur.grid, p = VG.api.player, M = splash.matrixWorld.clone().identity(); for (let i = 0; i < SPL; i++) { const s = spl[i]; s.t += dt * 2.6; if (s.t >= 1) { s.t = rnd() * 0.3; const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 11; s.x = p.x + Math.cos(a) * r; s.z = p.z + Math.sin(a) * r; const y = G.maxAt(s.x, s.z, 0.05); s.y = y > 40 || y < -1 ? -9 : y + 0.03; } const z = i < SPL * N.rain ? 0.04 + s.t * 0.15 : 0.0001; M.makeScale(z, 1, z); M.setPosition(s.x, s.y, s.z); splash.setMatrixAt(i, M); } splash.instanceMatrix.needsUpdate = true; }
    if (S.bfly) { const day = 1 - S.hour.stars; S.bfly.visible = N.rain < 0.2 && day > 0.5 && N.wind < 1; S.birds.visible = day > 0.3 && N.rain < 0.5; for (const f of [S.bfly, S.birds]) { f.material.uniforms.time.value = S.t; f.material.uniforms.lum.value = lum; } }
    S.snap = false;
  }
  function off() { if (dome) { S.inside = true; sound(); dome.visible = far.visible = splash.visible = false; for (const a of air) a.visible = false; } if (S.sun) { lightMul(S.sun, "sun", 1); lightMul(S.hemi, "hemi", 1); } U.uWxA.value.z = 0; U.uWxA.value.w = 0; }

  // ---------------------------------------------------------------- the picker
  let el = null, chipT = 0;
  function ui() {
    if (el) return; const st = document.createElement("style");
    st.textContent = `.wx-open { position: fixed; left: calc(env(safe-area-inset-left,0px) + 14px); top: calc(env(safe-area-inset-top,0px) + 102px); z-index: 71; min-height: 44px; padding: 0 16px; border-radius: 22px; border: 2px solid rgba(240,199,94,.65); background: rgba(38,24,18,.82); color: #ffeccb; font: 800 15px Nunito, system-ui, sans-serif; }
      .wx-list { position: fixed; left: 50%; top: 50%; transform: translate(-50%,-50%); z-index: 90; width: min(520px, 90vw); box-sizing: border-box; padding: 14px; border-radius: 20px; border: 3px solid #b8884e; background: #fbf0d6; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }
      .wx-list[hidden] { display: none; } .wx-list button { min-height: 48px; border-radius: 12px; border: 2px solid #cda56a; background: #fff8e8; color: #4a2f1c; font: 800 14px Nunito, system-ui, sans-serif; } .wx-list .on { background: #d99a35; border-color: #a8691c; }`;
    document.head.append(st); el = { open: Object.assign(document.createElement("button"), { type: "button", className: "wx-open", textContent: "Weather" }), list: Object.assign(document.createElement("div"), { className: "wx-list", hidden: true }) };
    el.list.innerHTML = [...ORDER.map((k) => [k, KINDS[k].name]), ["auto", "Let it change"]].map(([k, n]) => `<button type="button" data-w="${k}">${n}</button>`).join("");
    el.open.onclick = () => { el.list.hidden = !el.list.hidden; marks(); };
    el.list.onclick = (e) => { const b = e.target.closest("[data-w]"); if (!b) return; el.list.hidden = true; if (b.dataset.w === "auto") { auto(true); chip("The weather will change by itself"); } else { auto(false); set(b.dataset.w); } };
    for (const n of ["pointerdown", "touchstart"]) for (const x of [el.open, el.list]) x.addEventListener(n, (e) => e.stopPropagation());
    document.body.append(el.open, el.list); setInterval(() => { el.open.hidden = !VG.isRunning() || VG.api.locked(); el.open.style.display = el.open.hidden ? "none" : ""; if (el.open.hidden) el.list.hidden = true; }, 300);
  }
  const marks = () => { if (el) el.list.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.w === "auto" ? S.auto : !S.auto && b.dataset.w === S.kind)); };
  function chip(t) { const c = document.querySelector(".vf-chip"); if (!c) return; c.textContent = t; c.classList.add("on"); clearTimeout(chipT); chipT = setTimeout(() => c.classList.remove("on"), 1800); }

  if (enabled) patch();
  return { enabled, set, auto, sway, update, off, S, KINDS, ORDER, SLOTS };
})();
