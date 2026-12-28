// Draws the cave dungeon (rules.js) in the game's clay look with three.js: the six rooms, the things in them, light and finish.
// room(id, state) builds a room and lists its moving things in userData.ents; game.js moves them.
const Cave = (() => {
  const { W, H, ROOMS, at, find } = CaveRules, T = THREE, PI = Math.PI;
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), rr = (a, b) => a + rnd() * (b - a);
  const col = (h) => new T.Color(h);
  // ---------------------------------------------------------------- materials
  const M = {}, uTime = { value: 0 };
  const imgTex = (img, fn, rep) => { const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) { const v = fn(p[i], p[i + 1], p[i + 2]); p[i] = v[0]; p[i + 1] = v[1]; p[i + 2] = v[2]; } g.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
  // fetched first, so its pixels may be read even in a boxed-in frame (a shared test copy)
  const loadImg = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error("couldn't load " + u); const url = URL.createObjectURL(await r.blob()); return new Promise((ok, no) => { const i = new Image(); i.onload = () => { URL.revokeObjectURL(url); ok(i); }; i.onerror = () => no(new Error("couldn't read " + u)); i.src = url; }); };
  async function materials() {
    const [chis, wood, clay] = await Promise.all(["data/tex/toy/roof.jpg", "data/tex/toy/wood.jpg", "data/tex/toy/clay.jpg"].map(loadImg));
    const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
    // chisel-marked limestone: the roof clay's facets, drained of its orange and lifted to a pale stone
    const cm = imgTex(chis, (r, g, b) => { const l = Math.max(0, Math.min(1, 0.86 + (lum(r, g, b) - 155) / 150)); return [255 * l, 250 * l, 240 * l]; }); cm.colorSpace = T.SRGBColorSpace;
    const cb = imgTex(chis, (r, g, b) => { const l = lum(r, g, b); return [l, l, l]; });
    const wm = imgTex(wood, (r, g, b) => { const l = lum(r, g, b) * 1.75; return [l * 1.0, l * 1.06, l * 1.02]; }); wm.colorSpace = T.SRGBColorSpace; const wb = imgTex(wood, (r, g, b) => { const l = lum(r, g, b); return [l, l, l]; });
    M.stone = new T.MeshStandardMaterial({ map: cm, bumpMap: cb, bumpScale: 2.2, roughness: 0.86, vertexColors: true });
    M.wood = new T.MeshStandardMaterial({ map: wm, bumpMap: wb, bumpScale: 1.4, roughness: 0.8, vertexColors: true });
    M.plain = new T.MeshStandardMaterial({ roughness: 0.68, vertexColors: true });
    M.bronze = new T.MeshStandardMaterial({ roughness: 0.38, metalness: 0.75, vertexColors: true });
    M.fire = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); M.fire.color.setScalar(1.55);
    M.water = new T.MeshStandardMaterial({ color: "#2b7f86", roughness: 0.16, metalness: 0.05 });
    M.water.onBeforeCompile = (s) => { s.uniforms.uTime = uTime;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aW; varying vec4 vW; varying vec3 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=aW; vP=position;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
        varying vec4 vW; varying vec3 vP; uniform float uTime;
        float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
        float hgt(vec2 p){ vec2 fl=vW.xy; float sp=length(fl); if(sp>.5){ vec2 q=vec2(dot(p,fl)-uTime*2.6, dot(p,vec2(-fl.y,fl.x))); return ns(q*vec2(1.6,7.))*.7+ns(q*vec2(3.4,15.))*.3; } return ns(p*2.6+uTime*.25)*.6+ns(p*5.1-uTime*.2)*.4; }`)
        .replace("#include <color_fragment>", `#include <color_fragment>
        float hh=hgt(vP.xz); float sp=step(.5,length(vW.xy)); float e=vW.z;
        vec3 deep=mix(vec3(.012,.075,.095),vec3(.05,.30,.33),sp); vec3 lite=mix(vec3(.04,.24,.27),vec3(.22,.58,.58),sp);
        diffuseColor.rgb=mix(deep,lite,smoothstep(.3,.8,hh));
        float foam=smoothstep(.60,.72,hh)*sp*.85 + smoothstep(.10,.02,e+(hh-.5)*.12)*.6;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.90,.86),clamp(foam,0.,1.));`)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { float E=.05; vec2 g=vec2(hgt(vP.xz+vec2(E,0.))-hgt(vP.xz-vec2(E,0.)),hgt(vP.xz+vec2(0.,E))-hgt(vP.xz-vec2(0.,E)))/(2.*E)*.16; normal=normalize(normal-(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz); }`); };
    const sc = document.createElement("canvas"); sc.width = sc.height = 128; const g = sc.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,150,60,.5)"); gr.addColorStop(0.25, "rgba(255,160,70,.17)"); gr.addColorStop(1, "rgba(255,140,50,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    M.glow = new T.SpriteMaterial({ map: new T.CanvasTexture(sc), blending: T.AdditiveBlending, depthWrite: false, transparent: true });
  }
  // ---------------------------------------------------------------- Tripo models (data/cave), stood on the floor and 1 unit across
  const PROPS = {}; const loadProps = () => Promise.all(["block", "brazier", "lever", "door", "bronzekey", "sealkey", "spring"].map((n) => new Promise((ok, no) => new GLTFLoader().load("data/cave/" + n + ".glb", (g) => { g.scene.traverse((o) => { if (o.isMesh) { const map = o.material.map; o.material = new T.MeshStandardMaterial({ map, roughness: n === "sealkey" || n === "bronzekey" ? 0.45 : 0.8, metalness: n === "sealkey" || n === "bronzekey" ? 0.25 : 0, color: n === "block" || n === "brazier" ? "#f3ead8" : n === "door" ? "#cfdcc2" : "#ffffff" }); if (map) map.anisotropy = 4; o.castShadow = o.receiveShadow = true; } }); PROPS[n] = g.scene; ok(); }, undefined, no))));
  const prop = (n, sx, sy = sx, sz = sx) => { const o = PROPS[n].clone(true); o.scale.set(sx, sy, sz); return o; };
  // ---------------------------------------------------------------- geometry: rounded clay boxes merged per material
  class Batch { constructor() { this.b = {}; }
    add(mat, geo, m4, color, ao, uvk = 0.42) { const k = this.b[mat] || (this.b[mat] = { p: [], n: [], u: [], c: [], i: [] }), P = geo.attributes.position, N = geo.attributes.normal, v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m4), base = k.p.length / 3, c = col(color), ox = rnd() * 3, oy = rnd() * 3;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m4); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); k.p.push(v.x, v.y, v.z); k.n.push(n.x, n.y, n.z);
        const lx = P.getX(i), ly = P.getY(i), lz = P.getZ(i), ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i)); if (ay >= ax && ay >= az) k.u.push(lx * uvk + ox, lz * uvk + oy); else if (az >= ax) k.u.push(lx * uvk + ox, ly * uvk + oy); else k.u.push(lz * uvk + ox, ly * uvk + oy);
        const a = ao ? ao(v, n) : 1; k.c.push(c.r * a, c.g * a, c.b * a); }
      const I = geo.index; if (I) for (let i = 0; i < I.count; i++) k.i.push(base + I.getX(i)); else for (let i = 0; i < P.count; i++) k.i.push(base + i); }
    build(g, cast = true) { for (const key in this.b) { const k = this.b[key], m = key.split(":")[0], q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute(k.p, 3)); q.setAttribute("normal", new T.Float32BufferAttribute(k.n, 3)); q.setAttribute("uv", new T.Float32BufferAttribute(k.u, 2)); q.setAttribute("color", new T.Float32BufferAttribute(k.c, 3)); q.setIndex(m === "stone" ? k.i.filter((v, i) => { const a = i - i % 3; return k.n[k.i[a] * 3 + 1] > -0.75 || k.n[k.i[a + 1] * 3 + 1] > -0.75 || k.n[k.i[a + 2] * 3 + 1] > -0.75; }) : k.i); const o = new T.Mesh(q, M[m]); o.castShadow = cast && m !== "fire" && !key.includes("floor"); o.receiveShadow = m !== "fire"; g.add(o); } return g; } }
  const cacheRB = {}, SLAB = new T.BoxGeometry(1, 1, 1);
  function RB(w, h, d, r = 0.06, rough = 0) {               // rough > 0 gives each call its own hand-cut lumps
    const key = [w, h, d, r].join(); if (!rough && cacheRB[key]) return cacheRB[key];
    const few = !rough && r <= 0.05, sg = few ? 3 : 6, g = new T.BoxGeometry(1, 1, 1, sg, sg, sg), P = g.attributes.position, N = g.attributes.normal, q = [0, 0.3, 1], s = [w, h, d], v = [0, 0, 0], inn = s.map((x) => x / 2 - r), ph = [rnd() * 9, rnd() * 9, rnd() * 9];
    for (let i = 0; i < P.count; i++) { const u = [P.getX(i), P.getY(i), P.getZ(i)]; for (let a = 0; a < 3; a++) { const t0 = Math.round((u[a] + 0.5) * sg), t = few ? [0, 2, 4, 6][t0] : t0, e = t <= 2 ? -1 : t >= 4 ? 1 : 0, f = t <= 2 ? q[t] : q[6 - t]; v[a] = e ? e * (s[a] / 2 - r * f) : 0; }
      const c = v.map((x, a) => Math.max(-inn[a], Math.min(inn[a], x))), dd = v.map((x, a) => x - c[a]), L = Math.hypot(...dd) || 1; let o = dd.map((x) => x / L);
      const b = rough ? 1 + 0 : 1, l = rough ? rough * (Math.sin(c[0] * 5 + ph[0]) + Math.sin(c[1] * 6 + ph[1]) + Math.sin(c[2] * 5 + ph[2])) : 0; P.setXYZ(i, c[0] + o[0] * r * b + l * o[0] + l * 0.6 * Math.sin(ph[1] + c[2] * 4), c[1] + o[1] * r + l * o[1], c[2] + o[2] * r + l * o[2]); N.setXYZ(i, ...o); }
    if (!rough) cacheRB[key] = g; return g; }
  const mt = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(s, s, s));
  const cyl = (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, n), lathe = (pts, n = 22) => new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), n);
  const STONE = ["#d9c7a3", "#cfba93", "#e0d0ae", "#c8b48f", "#d5c09a"], pick = (a) => a[(rnd() * a.length) | 0];
  const group = (x, y, z, fn) => { const g = new T.Group(), b = new Batch(); fn(b, g); b.build(g); g.position.set(x, y, z); return g; };
  // ---------------------------------------------------------------- things
  const flame = (b, x, y, z, s) => { const drop = (r, h, c, dx, dz, yy = 0) => b.add("fire", lathe([[0, 0], [r * 0.75, h * 0.1], [r, h * 0.26], [r * 0.78, h * 0.48], [r * 0.4, h * 0.74], [0, h]], 12), mt(x + dx, y + yy, z + dz, 0, 0, dx * 0.5), c); drop(0.17 * s, 0.6 * s, "#ff7a0a", 0, 0); drop(0.1 * s, 0.4 * s, "#ff8c12", 0.11 * s, 0.03 * s); drop(0.09 * s, 0.36 * s, "#ff8c12", -0.12 * s, 0.02 * s); drop(0.115 * s, 0.4 * s, "#ffb81a", 0, 0.07 * s); drop(0.065 * s, 0.22 * s, "#fff0a0", 0, 0.125 * s, 0.01); };
  const glow = (g, x, y, z, s) => { const p = new T.Sprite(M.glow); p.position.set(x, y, z); p.scale.setScalar(s); g.add(p); };
  // a clay oil lamp of Jesus's day: round body, small filling hole, a flared nozzle
  function oilLamp(b, m, lit) { const add = (mat, g, k, c) => b.add(mat, g, m.clone().multiply(k), c); add("plain", lathe([[0, 0], [0.1, 0], [0.16, 0.04], [0.17, 0.08], [0.13, 0.12], [0.06, 0.125], [0.05, 0.1], [0, 0.1]]), mt(0, 0, 0), "#c07a4a"); add("plain", RB(0.11, 0.07, 0.12, 0.03), mt(0, 0.075, 0.17), "#c07a4a"); add("plain", RB(0.17, 0.06, 0.05, 0.022), mt(0, 0.08, 0.235), "#b56f41"); add("plain", new T.TorusGeometry(0.045, 0.014, 8, 14), mt(0, 0.1, -0.18, 0, PI / 2), "#b56f41"); if (lit) { const p = new T.Vector3(0, 0.1, 0.225).applyMatrix4(m); flame(b, p.x, p.y, p.z, 0.38); } }
  const fireG = (s, y, z = 0) => { const g = group(0, y, z, (b, q) => { flame(b, 0, 0, 0, s); glow(q, 0, 0.28 * s, -0.3 * s, 1.7 * s); }); return g; };
  function brazier(x, z) { const g = new T.Group(); g.position.set(x, 0, z); g.add(prop("brazier", 0.84)); const f = fireG(1.15, 0.5); f.visible = false; g.add(f); g.userData.fire = f; return g; }
  function block(x, z) { const g = new T.Group(); g.position.set(x, 0, z); g.add(prop("block", 0.95, 0.9, 0.93)); return g; }
  const plate = (x, z) => group(x, 0, z, (b) => { b.add("stone", RB(0.78, 0.12, 0.78, 0.04), mt(0, 0.05, 0), "#b9835f"); b.add("stone", new T.TorusGeometry(0.24, 0.03, 8, 28), mt(0, 0.11, 0, PI / 2), "#8f5f43"); b.add("stone", cyl(0.07, 0.07, 0.04), mt(0, 0.115, 0), "#8f5f43"); });
  const gate = (x, z, alongZ) => group(x, 0, z, (b, g) => { for (let i = 0; i < 5; i++) b.add("wood", cyl(0.06, 0.07, 1.02, 10), mt(-0.4 + i * 0.2, 0.51, 0), i % 2 ? "#a5683f" : "#96592f"); for (const y of [0.28, 0.78]) { b.add("wood", RB(1.0, 0.11, 0.13, 0.03), mt(0, y, 0.03), "#7c4a28"); for (let i = 0; i < 5; i++) b.add("bronze", new T.SphereGeometry(0.03, 8, 6), mt(-0.4 + i * 0.2, y, 0.1), "#e0a858"); } if (alongZ) g.rotation.y = PI / 2; });
  // a door two tiles wide, facing the room (turn: 0 north or south wall, 1 west, -1 east)
  function door(x, z, kind, turn, bowls) { const HH = 1.28, fires = [], g = group(x, 0, z, (b, q) => {
      if (kind === "C") { for (const e of [-1, 1]) { const p = prop("door", 0.62, HH, 1.17), w = new T.Group(); p.rotation.y = -PI / 2; w.add(p); w.position.x = e * 0.485; q.add(w); }
        if (bowls) for (let i = 0; i < 3; i++) { const lx = (i - 1) * 0.42; b.add("stone", lathe([[0, 0], [0.07, 0], [0.13, 0.08], [0.1, 0.09], [0, 0.06]], 16), mt(lx, HH - 0.02, 0.06), "#e0cfa9"); const f = fireG(0.42, HH + 0.04, 0.06); f.position.x = lx; f.visible = false; q.add(f); fires.push(f); } return; }
      const cd = kind === "S" ? ["#a08a76", "#8f7a68"] : ["#b98a5c", "#a97b50"];
      for (let i = 0; i < 6; i++) b.add("wood", RB(0.325, HH, 0.16, 0.035), mt(-0.83 + i * 0.332, HH / 2, 0), cd[i % 2]);
      for (const y of [0.26, 0.98]) { b.add("bronze", RB(1.96, 0.13, 0.08, 0.03), mt(0, y, 0.1), kind === "D" ? "#cf9145" : "#8d8478"); for (let i = 0; i < 8; i++) b.add("bronze", new T.SphereGeometry(0.036, 8, 6), mt(-0.84 + i * 0.24, y, 0.15), "#e8b565"); }
      if (kind === "D") { b.add("bronze", RB(0.34, 0.4, 0.07, 0.04), mt(0, 0.62, 0.11), "#d99b4a"); b.add("plain", RB(0.07, 0.17, 0.04, 0.02), mt(0, 0.61, 0.145), "#1c120a"); }
      else { b.add("bronze", RB(0.5, 0.5, 0.07, 0.05), mt(0, 0.62, 0.11), "#a39a8c"); b.add("plain", lathe([[0, 0], [0.2, 0], [0.21, 0.04], [0.15, 0.07], [0.13, 0.05], [0, 0.05]], 24), mt(0, 0.66, 0.14, PI / 2), "#a83a2a"); b.add("plain", RB(0.05, 0.15, 0.04, 0.015), mt(0, 0.43, 0.145), "#120c08"); } });
    g.rotation.y = turn * PI / 2; g.userData.fires = fires; return g; }
  const CLOTH = ["#f2b21c", "#2f74c0"];                      // ochre = first bridges, blue = second bridges
  function lever(x, z) { const g = new T.Group(); g.position.set(x, 0, z); g.add(prop("lever", 0.92, 0.8, 0.95)); const arm = group(0, 0.44, 0.1, (b) => { b.add("wood", cyl(0.05, 0.065, 0.8, 10), mt(0, 0.4, 0), "#d79a68"); b.add("wood", cyl(0.1, 0.1, 0.12, 14), mt(0, 0, 0, PI / 2), "#b98a5c"); }); arm.userData.knob = CLOTH.map((c) => { const k = group(0, 0.8, 0, (b) => { b.add("plain", RB(0.18, 0.21, 0.18, 0.06), mt(0, 0, 0), c); b.add("plain", RB(0.05, 0.24, 0.1, 0.02), mt(0.07, -0.18, 0.05, 0.2, 0, -0.3), c); }); arm.add(k); return k; }); g.add(arm); g.userData.arm = arm; return g; }
  // a bridge two tiles long (x) and n tiles wide (z); down, or swung up on its hinge
  const bridge = (x0, z0, n, set) => { const o = new T.Group(), g = group(0, 0, 0, (b) => { for (const e of [0.16, n - 0.16]) b.add("wood", cyl(0.075, 0.075, 2.1, 10), mt(1, -0.1, e, 0, 0, PI / 2), "#6d3f22"); for (let i = 0; i < 8; i++) b.add("wood", RB(0.235, 0.09, n - 0.06 + rr(-0.03, 0.02), 0.03), mt(0.13 + i * 0.249, 0.02, n / 2, 0, rr(-0.02, 0.02), 0), pick(["#b98352", "#ab7445", "#c08c5a"])); for (const e of [0.1, n - 0.1]) for (const q of [0.35, 1.65]) b.add("plain", new T.TorusGeometry(0.085, 0.024, 6, 12), mt(q, 0.0, e, 0, PI / 2), "#d8bd86"); });
    o.add(g); o.userData.swing = g; o.position.set(x0, 0, z0);
    o.add(group(0, 0, 0, (b) => { for (const e of [-0.02, n + 0.02]) { b.add("wood", cyl(0.07, 0.08, 0.62, 10), mt(-0.12, 0.3, e), "#7c4a28"); b.add("plain", RB(0.19, 0.17, 0.19, 0.05), mt(-0.12, 0.55, e), CLOTH[set]); } })); return o; };
  // the four things to find, as they stand on their pedestals and over Mary's head
  function itemG(c) { const g = new T.Group(); if (c === "l") { g.add(group(0, 0, 0, (b, q) => { oilLamp(b, mt(0, 0, 0, 0, 0, 0, 1.4), true); glow(q, 0, 0.32, 0.3, 0.7); })); }
    else if (c === "s") { const q = Figures.get("staff").scene.clone(true), bx = new T.Box3().setFromObject(q), k = 1.3 / (bx.max.y - bx.min.y); q.scale.multiplyScalar(k); q.position.y = -bx.min.y * k; g.add(q); }
    else { const p = prop(c === "k" ? "bronzekey" : "sealkey", c === "k" ? 0.62 : 0.74); if (c !== "k") p.rotation.y = PI / 2; g.add(p); } return g; }
  const pedestal = (x, z, h, fn) => group(x, 0, z, (b, g) => { b.add("stone", RB(0.66, 0.12, 0.66, 0.04), mt(0, 0.06, 0), "#c8b48f"); b.add("stone", RB(0.5, h, 0.5, 0.05), mt(0, h / 2, 0), "#dcc9a4"); b.add("stone", RB(0.62, 0.1, 0.62, 0.04), mt(0, h, 0), "#e4d4b2"); if (fn) fn(b, g); });
  // ---------------------------------------------------------------- a room
  const solid = (c) => c === "#", wet = (c) => "~<>^v12".includes(c);
  function room(id) {
    const R = ROOMS[id], g = new T.Group(), ox = R.at[0] * W, oz = R.at[1] * H, b = new Batch(), m = R.map, ch = (x, y) => (m[y] && m[y][x]) || "#"; seed = 11 + R.at[0] * 97 + R.at[1] * 331; g.position.set(ox, 0, oz); const ents = [];
    const half = (x, f = "") => "stone:" + (x < 5 ? "w" : "e") + f;
    const aoF = (v) => { let a = 1; const x = Math.floor(v.x), z = Math.floor(v.z); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = ch(x + i, z + j); if (!solid(q) || (m[z + j] === undefined)) continue; const dx = Math.max(x + i - v.x, 0, v.x - x - i - 1), dz = Math.max(z + j - v.z, 0, v.z - z - j - 1); a *= 1 - 0.42 * Math.exp(-Math.hypot(dx, dz) * 4.2); } return v.y < -0.03 ? a * Math.max(0.25, 1 + v.y * 1.2) : a; };
    const aoW = (v) => 1 - 0.42 * Math.exp(-Math.max(0, v.y) * 3.4);
    const hw = (x, y) => (y === 0 ? 1.75 : y === H - 1 ? 0.55 : x === 0 || x === W - 1 ? 1.3 : 0.78);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = ch(x, y), cx = x + 0.5, cz = y + 0.5;
      if (solid(c)) { b.add(half(x, "floor"), SLAB, new T.Matrix4().makeScale(1.02, 0.95, 1.02).setPosition(cx, -0.525, cz), "#8f7d5c", (v) => (v.y < -0.1 ? Math.max(0.25, 0.8 + v.y) : 0.62)); let h = 0, top = hw(x, y), k = 0; while (h < top - 0.05) { const bh = Math.min(top - h, k ? rr(0.4, 0.56) : 0.52), rest = top - h - bh; const hh = rest < 0.22 ? top - h : bh; const split = rnd() < 0.35 && y !== H - 1, off = 0.035 * k; if (split) { const w = rr(0.4, 0.6); b.add(half(x), RB(w - 0.01, hh - 0.012, 1 - rr(0, 0.05), 0.075, 0.012), mt(x + w / 2, h + hh / 2, cz - off * 0.4), pick(STONE), aoW); b.add(half(x), RB(1 - w - 0.01, hh - 0.012, 1 - rr(0, 0.05), 0.075, 0.012), mt(x + w + (1 - w) / 2, h + hh / 2, cz - off * 0.4), pick(STONE), aoW); } else b.add(half(x), RB(0.99, hh - 0.012, 0.99 - rr(0, 0.05), 0.085, 0.014), mt(cx, h + hh / 2, cz, 0, rr(-0.02, 0.02)), pick(STONE), aoW); h += hh; k++; } continue; }
      if (wet(c)) continue;
      b.add(half(x, "floor"), SLAB, new T.Matrix4().makeScale(1, 0.95, 1).setPosition(cx, -0.58, cz), "#b39f79", aoF); const s = pick(STONE);
      if ("DCS".includes(c) || rnd() < 0.72) b.add(half(x, "floor"), RB(0.965, 0.18, 0.965, 0.045), mt(cx, -0.09 + rr(-0.012, 0.006), cz, 0, rr(-0.012, 0.012)), s, aoF); else { const w = rr(0.38, 0.6), v = rnd() < 0.5; for (const [a, q] of [[0, w], [w, 1 - w]]) b.add(half(x, "floor"), v ? RB(q - 0.035, 0.18, 0.965, 0.045) : RB(0.965, 0.18, q - 0.035, 0.045), v ? mt(x + a + q / 2, -0.09 + rr(-0.014, 0.006), cz) : mt(cx, -0.09 + rr(-0.014, 0.006), y + a + q / 2), pick(STONE), aoF); }
      if (rnd() < 0.3) for (let i = 0; i < 3; i++) b.add(half(x, "floor"), RB(0.09, 0.07, 0.08, 0.028, 0.004), mt(x + rr(0.08, 0.92), 0.02, y + (rnd() < 0.5 ? rr(0.05, 0.2) : rr(0.8, 0.95)), rnd(), rnd() * 3, rnd(), rr(0.6, 1.3)), pick(STONE)); }
    // the rock mass around the whole cistern: only where no room is, each piece made once, by the room next to it. All the rooms
    // stand side by side all the time, so nothing has to appear or vanish when Mary walks from one to the next.
    for (let y = -2; y < H + 2; y++) for (let x = -5; x < W + 5; x++) { const X = x + ox, Y = y + oz; if (at(X, Y) || (y >= H && x >= 0 && x < W && m[7][x] === "@")) continue;
      const near = at(Math.max(0, Math.min(3 * W - 1, X)), Math.max(0, Math.min(2 * H - 1, Y))); if (!near || near.id !== id) continue;
      const h = y < 0 ? 1.8 : y >= H ? 0.5 : 1.42; b.add(half(x), RB(1.12, h + rr(-0.12, 0.2), 1.12, 0.2, 0.05), mt(x + 0.5, h / 2, y + 0.5, 0, rr(-0.3, 0.3)), pick(["#a8936d", "#9d8963", "#b29d76"]), aoW); }
    b.build(g);
    // water
    const wp = [], wn = [], ww = [], wi = [], isW = (x, y) => wet(ch(x, y)); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!isW(x, y)) continue; const D = CaveRules.DIRS[ch(x, y)] || [0, 0], n = 8, base = wp.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const px = x + i / n, pz = y + j / n; let e = 1; for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) if (!isW(x + r, y + q)) e = Math.min(e, Math.hypot(Math.max(x + r - px, 0, px - x - r - 1), Math.max(y + q - pz, 0, pz - y - q - 1))); wp.push(px, -0.26, pz); wn.push(0, 1, 0); ww.push(D[0], D[1], e, 0); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i; wi.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } }
    if (wp.length) { const q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute(wp, 3)); q.setAttribute("normal", new T.Float32BufferAttribute(wn, 3)); q.setAttribute("aW", new T.Float32BufferAttribute(ww, 4)); q.setIndex(wi); const o = new T.Mesh(q, M.water); o.receiveShadow = true; g.add(o); }
    // the things in it: { k: kind, c, x, y (tile on the whole map), o: object }
    const put = (k, x, y, o, more) => { g.add(o); ents.push({ k, x: x + ox, y: y + oz, o, ...more }); }, done = new Set();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = ch(x, y), cx = x + 0.5, cz = y + 0.5;
      if (c === "b") put("brazier", x, y, brazier(cx, cz));
      if (c === "B") put("block", x, y, block(cx, cz));
      if (c === "P") put("plate", x, y, plate(cx, cz));
      if (c === "G") put("gate", x, y, gate(cx, cz, solid(ch(x, y - 1)) || solid(ch(x, y + 1))));
      if (c === "L") put("lever", x, y, lever(cx, cz));
      if ("12".includes(c) && ch(x - 1, y) !== c && ch(x, y - 1) !== c) put("bridge", x, y, bridge(x, y, ch(x, y + 1) === c ? 2 : 1, c === "1" ? 0 : 1), { set: c === "1" ? 0 : 1 });
      if ("DCS".includes(c) && !done.has(c)) { done.add(c); const vert = x === 0 || x === W - 1; put("door", x, y, vert ? door(x === 0 ? cx + 0.3 : cx - 0.3, y + 1, c, x === 0 ? 1 : -1) : door(x + 1, cz, c, 0, y === 0), { c }); }
      if ("lksK".includes(c)) { const h = { l: 0.4, k: 0.36, K: 0.42, s: 0.3 }[c]; g.add(pedestal(cx, cz, h)); const it = itemG(c); if (c !== "l") glow(it, 0, c === "s" ? 0.6 : 0.35, -0.15, 1.5); it.position.set(cx, h + 0.05, cz); if (c === "l") it.rotation.y = -0.5; if (c === "s") it.rotation.z = -0.08; put("item", x, y, it, { c }); }
      if (c === "@") g.add(group(cx, 0, y + 0.1, (B) => { for (let i = 0; i < 5; i++) B.add("stone", RB(0.98, 0.24 + i * 0.2, 0.42, 0.05), mt(0, 0.02 + i * 0.1, 0.35 + i * 0.4), "#e6d6b2"); })); }
    if (id === "upper") { g.add(spring()); g.add(shaft()); rockfall().forEach((o, i) => put("stones", 7, 2, o, { i })); }
    g.userData = { id, ents, ox, oz }; dress(id, g); return g; }
  // the spring: a pool in the rock's hollow that spills over its lip in one falling sheet
  function spring() { const g = new T.Group(); g.position.set(4, 0, 2.5); g.add(prop("spring", 2.0, 1.55, 1.12)); const n = 24, path = [[0.5, 0.18, 0.3], [0.53, 0.3, 0.27], [0.52, 0.4, 0.22], [0.42, 0.5, 0.2], [0.2, 0.56, 0.22], [-0.05, 0.6, 0.25], [-0.27, 0.62, 0.28]], pos = [], uv = [], idx = []; path.forEach(([y, z, w], j) => { for (let i = 0; i <= n; i++) { const e = i / n * 2 - 1; pos.push(e * w * (1 + 0.05 * Math.sin(j * 2 + e * 3)), y - e * e * 0.03, z - e * e * 0.07); uv.push(i / n, j / (path.length - 1)); } }); for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
    const q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); q.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); q.setIndex(idx);
    const mat = new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: { uTime }, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec2 u;uniform float uTime;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float k=n(vec2(u.x*9.,u.y*3.-uTime*2.4))*.6+n(vec2(u.x*21.,u.y*6.-uTime*3.6))*.4;vec3 c=mix(vec3(.05,.26,.28),vec3(.30,.62,.60),smoothstep(.25,.7,k));c=mix(c,vec3(.80,.92,.88),smoothstep(.62,.78,k)*.8+smoothstep(.82,1.,u.y)*.55);float a=smoothstep(0.,.14,u.x)*smoothstep(1.,.86,u.x)*smoothstep(0.,.12,u.y);gl_FragColor=vec4(c,a*.92);}` }); const f = new T.Mesh(q, mat); f.renderOrder = 2; g.add(f);
    const pool = new T.CircleGeometry(0.4, 28); pool.rotateX(-PI / 2); pool.setAttribute("aW", new T.Float32BufferAttribute(new Float32Array(pool.attributes.position.count * 4).map((v, i) => (i % 4 === 2 ? 0.5 : 0)), 4)); const w = new T.Mesh(pool, M.water); w.position.set(0, 0.47, -0.04); w.scale.set(1.15, 1, 0.8); g.add(w); return g; }
  // the stones that shut Gospel Bob in: three piles to clear, as in the cave today
  function rockfall() { const P = [[[-0.72, 0.24, 0.1, 0.6], [-0.36, 0.2, -0.24, 0.5], [-0.5, 0.58, 0.0, 0.44], [-0.88, 0.12, 0.42, 0.24]], [[0, 0.26, 0.16, 0.68], [0.02, 0.66, -0.02, 0.42], [0.16, 0.1, 0.46, 0.22]], [[0.68, 0.24, 0.08, 0.62], [0.36, 0.2, -0.24, 0.5], [0.5, 0.6, 0.02, 0.44], [0.82, 0.12, 0.4, 0.26]]];
    return P.map((L) => group(8, 0, 2.5, (b) => { for (const [x, y, z, s] of L) b.add("stone", RB(s, s * 0.8, s * 0.86, s * 0.26, 0.035), mt(x, y, z, rr(-0.3, 0.3), rnd() * 3, rr(-0.3, 0.3)), pick(["#c2ab82", "#b39c74", "#cdb78f"])); })); }
  function shaft() { return group(8, 0, 1.55, (b, g) => {
      const s = new T.Mesh(new T.CylinderGeometry(0.45, 1.0, 5.2, 40, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.FrontSide, vertexShader: "varying vec3 n,v;varying float h;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);h=uv.y;gl_Position=projectionMatrix*p;}", fragmentShader: "varying vec3 n,v;varying float h;void main(){float a=pow(abs(dot(n,v)),2.2)*.20*smoothstep(0.,.35,h);gl_FragColor=vec4(vec3(1.,.93,.76)*a,a);}" })); s.position.set(0, 2.6, 0); g.add(s); }); }
  // wall lamps in niches, jars, rope and the half-cut stones of a quarry. Only on wall tiles, so none is in the way.
  const LAMPS = { entrance: [[2.5, 0], [7.5, 0]], quarry: [[2.5, 0], [8, 0]], braziers: [[2.0, 0], [4.6, 0]], staff: [[3.7, 0], [7.2, 0]], channel: [[2.0, 0], [7, 0]], upper: [[2.5, 0], [7.5, 0]] };
  function dress(id, g) {
    for (const [x] of LAMPS[id]) g.add(group(x, 0, 1.0, (b, q) => { b.add("stone", RB(0.52, 0.1, 0.34, 0.04), mt(0, 0.92, 0.12), "#e2d2ae"); b.add("plain", RB(0.44, 0.5, 0.03, 0.01), mt(0, 1.2, -0.01), "#5b4a35"); b.add("stone", RB(0.6, 0.1, 0.12, 0.04), mt(0, 1.5, 0.03), "#e2d2ae"); oilLamp(b, mt(0, 0.97, 0.08, 0, 0, 0, 1.05), true); glow(q, 0, 1.22, 0.36, 1.5); }));
    const pot = (n, h, x, y, z, t) => { const p = Figures.propMesh(n, h, t); if (p) { p.position.set(x, y, z); p.rotation.y = rnd() * 6; g.add(p); } };
    const top = (x) => 1.3; if (id === "entrance") { pot("pot", 0.5, 9.45, top(), 1.5); pot("pot", 0.36, 9.5, top(), 2.1, "#e8cfa0"); pot("pot", 0.46, 0.5, top(), 5.5); pot("pot", 0.42, 6.6, 0.55, 7.45); }
    if (id === "staff") { pot("pot", 0.42, 2.5, 0.78, 2.45); pot("pot", 0.32, 3.2, 0.78, 2.5, "#e8cfa0"); pot("pot", 0.5, 9.5, 1.3, 3.5); }
    if (id === "quarry") g.add(group(0, 0, 0, (b) => { for (const [x, y, z, r] of [[1.5, 1.05, 2.5, 0.1], [9.5, 1.55, 1.7, 0.2], [0.5, 1.55, 6.3, -0.1]]) b.add("stone", RB(0.72, 0.5, 0.66, 0.05), mt(x, y - (x < 2 && x > 1 ? 0.02 : 0), z, 0, r), "#eadbb9"); for (let i = 0; i < 4; i++) { b.add("wood", RB(0.07, 0.2, 0.12, 0.02), mt(4.3 + i * 0.0 + 1.9 + i * 0.22, 0.62, 7.4), "#a5683f"); } b.add("wood", cyl(0.03, 0.035, 0.7, 8), mt(2.45, 1.0, 2.55, 0.5, 0, 0.9), "#b27643"); b.add("bronze", RB(0.3, 0.12, 0.12, 0.03), mt(2.18, 1.2, 2.7, 0.5, 0, 0.9), "#8d8478"); for (let i = 0; i < 4; i++) b.add("plain", new T.TorusGeometry(0.19 - i * 0.015, 0.035, 8, 20), mt(7.5, 0.58 + i * 0.06, 7.5, PI / 2), "#d8bd86"); }));
    if (id === "channel") pot("pot", 0.44, 9.5, 1.3, 5.6);
    if (id === "braziers") { pot("pot_cracked", 0.4, 1.5, 0.78, 2.45); g.add(group(0, 0, 0, (b) => { for (let i = 0; i < 5; i++) b.add("wood", cyl(0.06, 0.06, 0.7, 8), mt(2.3 + (i % 3) * 0.13, 0.85 + (i > 2 ? 0.11 : 0), 2.5, PI / 2, 0, 0.1 * i), "#8d5a33"); })); } }
  // ---------------------------------------------------------------- light, camera, finish
  let R3, scene, camera, sun, post; const rooms = {}, lights = [];
  const FOV = 35, TILT = 58 * PI / 180, SUN = new T.Vector3(-3.6, 11, 3.4), SX = new T.Vector3(0, 1, 0).cross(SUN).normalize(), SY = SUN.clone().normalize().cross(SX);
  async function init(canvas) {
    R3 = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" }); R3.setPixelRatio(1); R3.shadowMap.enabled = true; R3.shadowMap.type = T.PCFSoftShadowMap;
    await Promise.all([materials(), loadProps(), ...["mary", "gospelbob", "staff", "pot", "pot_cracked"].map((n) => Figures.load(n))]);
    scene = new T.Scene(); scene.background = col("#050302"); scene.add(new T.HemisphereLight("#a9b8d6", "#6a5038", 0.62));
    sun = new T.DirectionalLight("#fff0d8", 0.95); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4; const c = sun.shadow.camera; c.left = -13; c.right = 13; c.bottom = -10; c.top = 10; c.near = 1; c.far = 30; scene.add(sun, sun.target);
    for (let i = 0; i < 6; i++) { const l = new T.PointLight("#ffbf82", 0, 10, 1.5); scene.add(l); lights.push(l); }      // a fixed set, so nothing recompiles
    camera = new T.PerspectiveCamera(FOV, 1.7, 1, 80); for (const id in ROOMS) { rooms[id] = room(id); scene.add(rooms[id]); } makePost(); }
  function makePost() {
    const F = (fs, u) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: "varying vec2 u;" + fs }), rt = (s) => new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, samples: s || 0 });
    const q = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(); q.frustumCulled = false; qs.add(q); const cam = new T.Camera(), A = rt(matchMedia("(pointer: coarse)").matches ? 2 : 4), B = rt(), C = rt(), D = rt(), E = rt();
    const blur = F("uniform sampler2D t;uniform vec2 d;vec3 ok(vec3 c){float l=c.r+c.g+c.b;return l>=0.?min(c,vec3(12.)):vec3(0.);}void main(){vec3 c=vec3(0.);float s=0.;for(int i=-6;i<=6;i++){float k=exp(-float(i*i)/15.);c+=ok(texture2D(t,u+d*float(i)).rgb)*k;s+=k;}gl_FragColor=vec4(c/s,1.);}", { t: { value: null }, d: { value: new T.Vector2() } }), bright = F("uniform sampler2D t;vec3 ok(vec3 c){float l=c.r+c.g+c.b;return l>=0.?min(c,vec3(12.)):vec3(0.);}void main(){vec3 c=ok(texture2D(t,u).rgb);float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(min(c,vec3(6.))*smoothstep(1.05,2.2,l),1.);}", { t: { value: A.texture } });
    const fin = F(`uniform sampler2D t,b,s;uniform float fade,tilt;uniform mat4 inv;uniform vec3 eye;uniform vec4 lit;vec3 ok(vec3 c){float l=c.r+c.g+c.b;return l>=0.?min(c,vec3(12.)):vec3(0.);}vec3 aces(vec3 x){x*=.92;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){float k=smoothstep(.27,.60,abs(u.y-.47))*tilt;vec3 c=mix(ok(texture2D(t,u).rgb),texture2D(s,u).rgb,k)+texture2D(b,u).rgb*.42;vec4 w=inv*vec4(u*2.-1.,1.,1.);vec3 v=w.xyz/w.w-eye;vec2 g=eye.xz-v.xz*eye.y/v.y;float o=length(max(max(lit.xy-g,g-lit.zw),0.));c*=mix(1.,.10,smoothstep(0.,3.2,o));vec2 q=(u-.5)*vec2(1.,.92);c*=smoothstep(.78,.26,length(q));c=aces(c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.08);gl_FragColor=vec4(pow(c,vec3(1./2.2))*fade,1.);}`, { t: { value: A.texture }, b: { value: C.texture }, s: { value: D.texture }, fade: { value: 1 }, tilt: { value: 1 }, inv: { value: new T.Matrix4() }, eye: { value: new T.Vector3() }, lit: { value: new T.Vector4() } });
    const pass = (m, to) => { q.material = m; R3.setRenderTarget(to); R3.render(qs, cam); }, bl = (src, mid, dst, r) => { blur.uniforms.t.value = src.texture; blur.uniforms.d.value.set(r / mid.width, 0); pass(blur, mid); blur.uniforms.t.value = mid.texture; blur.uniforms.d.value.set(0, r / mid.height); pass(blur, dst); };
    post = { fin, size(w, h) { R3.setSize(w, h, false); A.setSize(w, h); for (const x of [B, C]) x.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2)); for (const x of [D, E]) x.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1)); },
      draw() { R3.setRenderTarget(A); R3.render(scene, camera); pass(bright, C); bl(C, B, C, 1.4); bl(C, B, C, 2.1); bl(A, E, D, 0.75); pass(fin, null); } }; }
  // where the view looks for a room; the still view fits the whole room, whatever the screen's shape
  const centre = (id) => [ROOMS[id].at[0] * W + 5, ROOMS[id].at[1] * H + 4.05];
  function look(x, z) { const d = Math.max(13.4, 5.75 / (Math.tan(FOV * PI / 360) * camera.aspect)); camera.position.set(x, Math.sin(TILT) * d, z + Math.cos(TILT) * d); camera.lookAt(x, 0.1, z); camera.updateMatrixWorld(true);
    const u = post.fin.uniforms; u.inv.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse); u.eye.value.copy(camera.position); u.lit.value.set(x - 5.4, z - 5.2, x + 5.4, z + 4.2);
    // the sun moves in whole steps of its shadow picture, so shadow edges hold still while the view slides
    const px = 26 / 1536, py = 20 / 1536, a = x * SX.x + z * SX.z, b = x * SY.x + z * SY.z, da = Math.round(a / px) * px - a, db = Math.round(b / py) * py - b; sun.target.position.set(x + SX.x * da + SY.x * db, SX.y * da + SY.y * db, z + SX.z * da + SY.z * db); sun.position.copy(sun.target.position).add(SUN); }
  function warm() { const off = []; scene.traverse((o) => { if ((o.isMesh || o.isSprite) && o.frustumCulled) { o.frustumCulled = false; off.push(o); } }); post.draw(); for (const o of off) o.frustumCulled = true; }
  function flicker(t) { for (const id in rooms) if (rooms[id].visible) for (const e of rooms[id].userData.ents) { const F = e.k === "brazier" ? [e.o.userData.fire] : e.k === "door" ? e.o.userData.fires : null; if (F) F.forEach((f, i) => { if (f.visible) { const p = t * 9 + e.x * 2 + i * 3; f.scale.set(1 + Math.sin(p) * 0.05, 1 + Math.sin(p * 1.37) * 0.09, 1); } }); } }
  return { init, warm, room, rooms, lights, look, centre, flicker, group, oilLamp, itemG, mt, RB, glow, LAMPS, M, uTime, get scene() { return scene; }, get camera() { return camera; }, get post() { return post; }, get r3() { return R3; } };
})();
