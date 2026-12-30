// Joseph's Dream: loading, the still sets, the night street and the clay figures.
// A still set (workshop, dream, home) is one Blender render put back onto its own simple shapes, so it looks like the
// render, costs almost nothing to draw, and people can still walk behind and in front of things. The night street has
// its moonlight baked in, and its lamps are real lights the player turns on.
const JosephKit = (() => {
  const V = "?v=" + (window.WWJ_BUILD || ""), DIR = "data/joseph/", MODELS = "data/models/";
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z), cache = {};
  const once = (k, f) => cache[k] || (cache[k] = f().catch((e) => { delete cache[k]; throw e; }));
  const get = (url, how) => fetch(url + V).then((r) => { if (!r.ok) throw new Error(url + " " + r.status); return r[how](); });
  const model = (url) => once(url, () => new Promise((ok, no) => new GLTFLoader().load(url + V, ok, undefined, () => no(new Error("model " + url)))));
  const texture = (url) => once(url, () => new Promise((ok, no) => new THREE.TextureLoader().load(url + V, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ok(t); }, undefined, () => no(new Error("texture " + url)))));

  // ---- the camera a set was rendered with; `wide` screens see more of the sides, never past the painting
  function frame(cam, J, W, H, move, zoom, lift) {
    const a = W / H, tan = J.tan * Math.min(1, J.aspect / a) * (zoom || 1), near = .3, far = 600, m = move || [0, 0, 0];
    const f = v3(...J.fwd), u = v3(...J.up), r = f.clone().cross(u);
    cam.position.set(...J.pos).addScaledVector(r, m[0]).addScaledVector(u, m[1]).addScaledVector(f, m[2]);
    cam.matrixAutoUpdate = true; cam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, u, f.clone().negate()));
    const s = (J.shift + (lift || 0)) * 2 * J.tan * near, h = tan * near, w = h * a;
    cam.projectionMatrix.makePerspective(-w, w, h + s, -h + s, near, far); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(true);
  }
  function projector(J) { const c = new THREE.PerspectiveCamera(); frame(c, J, J.aspect, 1); return new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); }

  async function still(name) {
    const [J, g, map] = await Promise.all([once(name + ".json", () => get(DIR + name + ".json", "json")), model(DIR + name + ".glb"), texture(DIR + name + ".webp")]);
    const lit = J.lit ? await texture(DIR + J.lit) : null;   // the same room in another light, faded in with `light`
    const uni = { map: { value: map }, lit: { value: lit || map }, uLit: { value: 0 }, uP: { value: projector(J) }, uTint: { value: v3(1, 1, 1) } };
    const mat = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.DoubleSide,
      vertexShader: "uniform mat4 uP;varying vec4 q;void main(){q=uP*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "uniform sampler2D map,lit;uniform float uLit;uniform vec3 uTint;varying vec4 q;void main(){vec2 uv=clamp(q.xy/q.w*.5+.5,.001,.999);vec3 c=texture2D(map,uv).rgb;if(uLit>0.)c=mix(c,texture2D(lit,uv).rgb,uLit);gl_FragColor=vec4(c*uTint,1.);\n#include <colorspace_fragment>\n}" });
    const root = new THREE.Group(), parts = [];
    g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => { if (!o.isMesh) return; const k = new THREE.Mesh(o.geometry, mat); k.name = o.name; k.frustumCulled = false; root.add(k); if (o.name !== "static") { o.geometry.computeBoundingSphere(); parts.push(k); } });
    return { root, J, parts, proj: uni.uP.value, tint: uni.uTint.value, light(k) { uni.uLit.value = k; }, spot: (n) => v3(...J.spots[n]) };
  }

  // ---- loose bricks: each wears its own piece of a second painting of the same room, taken with the wall still whole
  async function bricks(name, proj) {
    const [g, map] = await Promise.all([model(DIR + name + ".glb"), texture(DIR + name + ".webp")]), uni = { map: { value: map }, uP: { value: proj }, uLit: { value: 0 }, uDim: { value: 1 } };
    const mat = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.DoubleSide,
      vertexShader: "uniform mat4 uP;varying vec4 q;varying vec3 wp;void main(){q=uP*vec4(position,1.);vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
      fragmentShader: "uniform sampler2D map;uniform float uLit,uDim;varying vec4 q;varying vec3 wp;void main(){vec3 k=texture2D(map,clamp(q.xy/q.w*.5+.5,.001,.999)).rgb;vec3 c=k*mix(vec3(1.),vec3(2.,2.,2.3)+vec3(5.6,4.,1.9)*smoothstep(7.,1.,distance(wp,vec3(-.6,2.6,-1.))),uLit)+vec3(.012,.018,.045)*uLit;gl_FragColor=vec4(c*uDim,1.);\n#include <colorspace_fragment>\n}" });
    const root = new THREE.Group(), list = [];
    g.scene.traverse((o) => { if (!o.isMesh) return; o.geometry.computeBoundingBox(); const at = o.geometry.boundingBox.getCenter(v3()), p = new THREE.Group(), m = new THREE.Mesh(o.geometry, mat); m.frustumCulled = false; m.position.copy(at).negate(); p.add(m); p.position.copy(at); root.add(p); const i = list.length, r = (n) => { const s = Math.sin(i * n + n) * 43758.5; return s - Math.floor(s); }; list.push({ p, at, a: r(12.9), b: r(78.2), c: r(37.7), stays: r(5.3) < .26, far: Math.hypot(at.x + .1, (at.y - 2.1) * 1.1) }); });
    const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    // t: seconds since the wall began to open. It starts in the middle; most bricks drift off, a few stay afloat
    return { root, set(t, clock, lit, dim, calm) { uni.uLit.value = lit; uni.uDim.value = dim; for (const b of list) {
      const k = ease((t - b.far * .62 - b.a * .35) / 3.6), u = k * k * (1.6 - .6 * k), dx = b.at.x + .1, dy = b.at.y - 2.1, l = Math.hypot(dx, dy) + .35; b.p.visible = b.stays || k < .985; if (!b.p.visible) continue;
      b.p.position.set(b.at.x + dx / l * u * (1.5 + b.b * 1.8), b.at.y + dy / l * u * 1.1 + u * (.5 + b.c) + (calm ? 0 : .06 * Math.sin(clock * .7 + b.c * 6) * k), b.at.z - u * (.6 + b.b * 3.4)); b.p.rotation.set(u * (b.a - .5) * 1.7, u * (b.b - .5) * 1.9, u * (b.c - .5) * 1.5); b.p.scale.setScalar(b.stays ? 1 - .25 * k : 1 - ease((k - .45) / .53));
    } } };
  }

  // ---- the night street
  const DOOR = [13.17, 14.22, .14, 1.98];   // Joseph's door: left, right, bottom, top
  async function night(dawn) {   // the street home; `dawn` is the same street at sunrise
    const [J, buf] = await Promise.all([once("night.json", () => get(DIR + "night.json", "json")), once("night.bin", () => get(DIR + "night.bin", "arrayBuffer"))]);
    const n = J.verts, A = (T, at) => new THREE.BufferAttribute(new T(buf, at, n * 4), 4, T !== Int16Array);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", A(Int16Array, 0)); g.setAttribute("normal", A(Int8Array, n * 8)); g.setAttribute("alb", A(Uint8Array, n * 12)); g.setAttribute("moon", A(Uint8Array, n * 16));
    const N = J.lamps.length + 1, uni = { uL: { value: Array.from({ length: N }, () => v3(0, -99, 0)) }, uE: { value: new Array(N).fill(0) }, uMoon: { value: dawn ? 5.2 : 2.0 }, uTone: { value: dawn ? v3(1.22, .93, .66) : v3(.74, .9, 1.32) }, uAir: { value: dawn ? v3(.50, .40, .40) : v3(0, 0, 0) } };
    const mat = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.DoubleSide, defines: { N },
      vertexShader: "attribute vec3 alb;attribute vec3 moon;varying vec3 a,m,p,n;void main(){vec3 q=position*.001;p=q;n=normal;a=alb*alb*(alb*.3+.7);m=moon*moon*(moon*.3+.7);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}",
      fragmentShader: "uniform vec3 uL[N];uniform float uE[N];uniform float uMoon;uniform vec3 uTone,uAir;varying vec3 a,m,p,n;void main(){vec3 k=normalize(n);vec3 e=m*uMoon*uTone+uAir*(.7+.3*k.y);for(int i=0;i<N;i++){vec3 d=uL[i]-p;float r=dot(d,d);float w=max(0.,dot(k,d)/sqrt(r)*.72+.28);e+=vec3(1.,.52,.17)*uE[i]*w/(r+.35)*smoothstep(64.,6.,r);}vec3 c=a*e;c=c/(1.+max(c.r,max(c.g,c.b))*.42);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}" });
    if (!dawn) { const P = new Int16Array(buf.slice(0, n * 8)), D = DOOR; for (let i = 0; i < n; i += 3) { let inside = true; for (let k = 0; k < 3; k++) { const o = (i + k) * 4, x = P[o] / 1000, y = P[o + 1] / 1000, z = P[o + 2] / 1000; if (x < D[0] - .1 || x > D[1] + .1 || y < D[2] - .12 || y > D[3] + .08 || z < -3.75 || z > -3.05) inside = false; } if (inside) for (let k = 1; k < 3; k++) for (let q = 0; q < 3; q++) P[(i + k) * 4 + q] = P[i * 4 + q]; } g.setAttribute("position", new THREE.BufferAttribute(P, 4, false)); }   // at night Joseph's own door can open (night.js), so the one in the baked street comes out
    const root = new THREE.Group(), street = new THREE.Mesh(g, mat); street.frustumCulled = false; root.add(street);
    const w = new THREE.BufferGeometry(); w.setAttribute("position", new THREE.Float32BufferAttribute(J.glow, 3)); const glow = new THREE.MeshBasicMaterial({ color: dawn ? 0x8a5a34 : 0xffb45a, side: THREE.DoubleSide }); root.add(new THREE.Mesh(w, glow));
    // sky, stars, moon, far hills
    const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: "varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: dawn ? "varying vec3 p;void main(){float h=p.y;vec3 c=mix(vec3(1.,.70,.42),vec3(.98,.60,.42),smoothstep(-.02,.10,h));c=mix(c,vec3(.62,.56,.66),smoothstep(.08,.34,h));c=mix(c,vec3(.36,.46,.68),smoothstep(.3,.8,h));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}" : "varying vec3 p;void main(){float h=p.y;vec3 c=mix(vec3(.085,.115,.26),vec3(.028,.05,.155),smoothstep(-.02,.22,h));c=mix(c,vec3(.010,.018,.075),smoothstep(.2,.75,h));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}" })); sky.renderOrder = -3; root.add(sky);
    const P = []; let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 420; i++) { const z = rnd() * 2.4 - 1.2, e = .06 + rnd() * .8; P.push(260 * Math.sin(z) * Math.cos(e), 260 * Math.sin(e), -260 * Math.cos(z) * Math.cos(e)); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xfff2d2, size: 2.6, sizeAttenuation: false, map: soft("rgba(255,255,255,1)", "rgba(255,255,255,0)"), transparent: true, depthWrite: false })); stars.visible = !dawn; root.add(stars);
    const hill = []; for (let i = 0; i < 60; i++) { const x = -150 + i * 5, y = (q) => 6 + 4 * Math.sin(q * .031) + 2.6 * Math.sin(q * .083 + 1), a = [x, -60, -70], b = [x + 5, -60, -70], c = [x + 5, y(x + 5), -70], d = [x, y(x), -70]; hill.push(...a, ...b, ...c, ...a, ...c, ...d); }
    const hg = new THREE.BufferGeometry(); hg.setAttribute("position", new THREE.Float32BufferAttribute(hill, 3)); root.add(new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: dawn ? 0x8d7f86 : 0x121c3c, side: THREE.DoubleSide })));
    const back = new THREE.Group(); back.add(sky, stars);
    const moon = sprite("rgba(255,250,228,1)", 17, "rgba(255,250,228,1)", .93); moon.position.set(-70, 74, -230); const halo = sprite("rgba(176,200,255,.55)", 90); halo.position.copy(moon.position); if (dawn) { const sun = sprite("rgba(255,226,160,.9)", 150); sun.position.set(-90, 26, -230); back.add(sun); } else back.add(halo, moon); root.add(back);
    return { root, back, glow, lamps: J.lamps.map((l) => v3(...l)), light: uni.uL.value, power: uni.uE.value, uni };
  }

  // ---- soft round pictures
  function soft(inner, outer, hard) { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 1, 64, 64, 63); g.addColorStop(0, inner); if (hard) g.addColorStop(hard, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  function sprite(color, size, edge, hard) { const m = new THREE.SpriteMaterial({ map: soft(color, color.replace(/[\d.]+\)$/, "0)"), hard), transparent: true, depthWrite: false, blending: hard ? THREE.NormalBlending : THREE.AdditiveBlending }); const s = new THREE.Sprite(m); s.scale.setScalar(size); return s; }
  function blob(r) { const b = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: soft("rgba(20,10,6,.62)", "rgba(20,10,6,0)"), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); b.rotation.x = -Math.PI / 2; b.renderOrder = 1; return b; }
  function flame(size) {   // a clay lamp's flame with its glow
    const g = new THREE.Group(), pts = [[0, -.07], [.035, -.03], [.028, .04], [.012, .10], [0, .14]].map((p) => new THREE.Vector2(p[0], p[1]));
    const f = new THREE.Mesh(new THREE.LatheGeometry(pts, 10), new THREE.MeshBasicMaterial({ color: 0xffd486 })), h = sprite("rgba(255,170,70,.75)", 1.5); g.add(f, h); g.scale.setScalar(size || 1); let t = Math.random() * 9;
    return { root: g, set(dt, k, lean) { t += dt; f.rotation.z = lean || 0; const w = 1 + .07 * Math.sin(t * 11) + .05 * Math.sin(t * 17.3); g.visible = k > .02; f.scale.set(.7 + .3 * k, k * w, .7 + .3 * k); h.material.opacity = Math.min(1, k) * (.8 + .06 * Math.sin(t * 7)); h.scale.setScalar(1.5 * (.6 + .4 * k)); } };
  }

  // ---- wind you can see: pale ribbons of air that sweep from right to left, some with a curl in them
  function gusts(n) {
    const N = 72, P = [], I = []; for (let i = 0; i <= N; i++) { P.push(i / N, -1, 0, i / N, 1, 0); if (i < N) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I);
    const root = new THREE.Group(), list = Array.from({ length: n }, () => {
      const u = { uHead: { value: 0 }, uTail: { value: .5 }, uLong: { value: 9 }, uCurl: { value: 0 }, uAt: { value: .5 }, uSway: { value: .2 }, uSeed: { value: 0 }, uWide: { value: .04 }, uA: { value: 0 } };
      const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: `uniform float uHead,uTail,uLong,uCurl,uAt,uSway,uSeed,uWide;varying float s,e;
vec2 way(float u){float a=6.2832*smoothstep(uAt-.13,uAt+.13,u);return vec2(-uLong*u-uCurl*sin(a),uSway*sin(u*6.+uSeed)+uCurl*(1.-cos(a)));}
void main(){s=position.x;e=position.y;float u=uHead-uTail*(1.-s);vec2 p=way(u),t=normalize(way(u+.004)-way(u-.004));p+=vec2(-t.y,t.x)*e*uWide*pow(sin(3.1416*min(1.,s*.94+.03)),.8);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}`,
        fragmentShader: `uniform float uA;varying float s,e;void main(){float a=uA*smoothstep(0.,.55,s)*(1.-smoothstep(.93,1.,s))*(1.-e*e*.75);gl_FragColor=vec4(vec3(.88,.93,1.),a);}` }));
      m.frustumCulled = false; m.visible = false; m.renderOrder = 4; root.add(m); return { m, u, t: 0, d: 0 };
    });
    // k: how hard it blows, x: the middle of the view, few: a calmer version
    return { root, set(dt, k, x, few) { list.forEach((r, i) => { const { m, u } = r;
      if (m.visible) { r.t += dt / r.d; if (r.t >= 1) m.visible = false; else { u.uHead.value = r.t * (1 + u.uTail.value); u.uA.value = r.a * Math.min(1, r.t * 5, (1 - r.t) * 4); } }
      else if (k > .12 && !(few && i % 3) && Math.random() < dt * (1 + k * 4)) { const curl = i % 3 === 1; m.visible = true; r.t = 0; r.d = (1.15 + Math.random() * .6) * (few ? 1.7 : 1) / (.55 + k * .45); r.a = (.62 + Math.random() * .33) * Math.min(1, .4 + k); u.uLong.value = curl ? 7.5 + Math.random() * 1.5 : 8 + Math.random() * 4; u.uTail.value = .34 + Math.random() * .2; u.uCurl.value = curl ? .44 + Math.random() * .16 : 0; u.uAt.value = .4 + Math.random() * .25; u.uSway.value = .08 + Math.random() * .2; u.uSeed.value = Math.random() * 6; u.uWide.value = .034 + Math.random() * .034; u.uA.value = 0; m.position.set(x + 3.2 + Math.random() * 4.5, .5 + Math.random() * 2.3, -1.6 + Math.random() * 3.6); }
    }); } };
  }

  // ---- clay figures: their own walk and idle, with arms that can be told where to go
  const Y = v3(0, 1, 0), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), a0 = v3(), a1 = v3(), a2 = v3(), a3 = v3();
  async function figure(name) {
    const g = await model(MODELS + name + ".glb"), root = new THREE.Group(), body = SkeletonUtils.clone(g.scene), bones = {}; root.add(body);
    body.traverse((o) => { if (o.isBone) bones[o.name.replace(/[._]/g, "")] = o; if (o.isMesh || o.isSkinnedMesh) { if (/Icosphere/.test(o.name)) { o.visible = false; return; } const make = (m) => new THREE.MeshLambertMaterial({ map: m.map, color: /Halo/.test(m.name) ? 0x201400 : m.map ? 0xffffff : m.color, emissive: /Halo/.test(m.name) ? 0xffd27a : 0, side: m.side }); o.material = Array.isArray(o.material) ? o.material.map(make) : make(o.material); o.castShadow = true; o.frustumCulled = false; } });
    const mix = new THREE.AnimationMixer(body), clip = (n) => { const c = g.animations.find((k) => k.name === n); return c && mix.clipAction(c); }, idle = clip("Idle"), walk = clip("Walk");
    if (idle) idle.play(); if (walk) { walk.play(); walk.setEffectiveWeight(0); } if (idle) idle.time = Math.random();
    // the clip only writes a bone when its pose changes, so a turn made here is taken back before the next frame;
    // otherwise it adds up and a head slowly spins round
    const posed = new Map(), keep = (b) => { let q = posed.get(b); if (!q) posed.set(b, q = { at: new THREE.Quaternion(), on: false }); if (!q.on) { q.at.copy(b.quaternion); q.on = true; } };
    let w = 0; const F = {
      root, bones, idle, walk, get gait() { return w; },
      // go: 0 stands, 1 walks; pace: how fast the feet go
      move(dt, go, pace) { posed.forEach((q, b) => { if (q.on) { b.quaternion.copy(q.at); q.on = false; } }); w += (go - w) * Math.min(1, dt * 9); if (walk) { walk.setEffectiveWeight(w); walk.timeScale = pace || 1; } if (idle) idle.setEffectiveWeight(1 - w); mix.update(dt); root.updateMatrixWorld(true); },
      face(to, dt, rate) { let d = (to - root.rotation.y) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; root.rotation.y += dt === undefined ? d : d * Math.min(1, dt * (rate || 9)); },
      // points a bone along a direction given in the room
      aim(n, dir, k) { const b = bones[n]; if (!b) return; keep(b); b.updateWorldMatrix(true, false); b.getWorldQuaternion(q0); a0.copy(Y).applyQuaternion(q0); a1.copy(dir).normalize(); q1.setFromUnitVectors(a0, a1); if (k !== undefined && k < 1) q1.slerp(q2.identity(), 1 - k); q1.multiply(q0); b.parent.getWorldQuaternion(q2).invert(); b.quaternion.copy(q2.multiply(q1)); b.updateWorldMatrix(false, true); },
      turn(n, axis, ang) { const b = bones[n]; if (!b) return; keep(b); b.updateWorldMatrix(true, false); b.getWorldQuaternion(q0); q1.setFromAxisAngle(axis, ang).multiply(q0); b.parent.getWorldQuaternion(q2).invert(); b.quaternion.copy(q2.multiply(q1)); b.updateWorldMatrix(false, true); },
      // hand to a place in the room, elbow bending towards `pole`; says how far short the arm falls
      reach(side, at, pole, k) {
        const U = bones["upperarm" + side], L = bones["forearm" + side], H = bones["hand" + side]; if (!U || !L || !H) return; U.updateWorldMatrix(true, true);
        const s = U.getWorldPosition(v3()), e = L.getWorldPosition(v3()), h = H.getWorldPosition(v3()), l1 = s.distanceTo(e), l2 = e.distanceTo(h) * 1.25, d = a2.copy(at).sub(s), len = Math.min(d.length(), (l1 + l2) * .995); d.normalize();
        const c = Math.max(-1, Math.min(1, (l1 * l1 + len * len - l2 * l2) / (2 * l1 * len))), side2 = a3.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(), elbow = s.clone().addScaledVector(d, l1 * c).addScaledVector(side2, l1 * Math.sqrt(1 - c * c));
        F.aim("upperarm" + side, elbow.clone().sub(s), k); L.getWorldPosition(e); const t = s.clone().addScaledVector(d, len).sub(e); F.aim("forearm" + side, t, k); F.aim("hand" + side, t, k); return a2.copy(at).sub(s).length() - (l1 + l2) * .97;   // how far out of reach it was
      },
      hand(side) { const H = bones["hand" + side]; H.updateWorldMatrix(true, false); return v3(0, .07, 0).applyMatrix4(H.matrixWorld); },
      tint(c) { body.traverse((o) => { if (o.material && !Array.isArray(o.material)) o.material.color.set(c); }); },
    }; return F;
  }

  // ---- little wooden things made here
  function wood(base, dark, w, h) { const c = document.createElement("canvas"); c.width = w || 256; c.height = h || 64; const x = c.getContext("2d"); x.fillStyle = base; x.fillRect(0, 0, c.width, c.height); for (let i = 0; i < 46; i++) { x.strokeStyle = dark; x.globalAlpha = .05 + Math.random() * .13; x.lineWidth = .6 + Math.random() * 2; const y = Math.random() * c.height; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(c.width * .3, y + Math.random() * 6 - 3, c.width * .7, y + Math.random() * 6 - 3, c.width, y); x.stroke(); } x.globalAlpha = 1; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  function box(w, h, d, m, r) { r = r || Math.min(w, h, d) * .16; const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d - r * 2, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, -d / 2 + r); const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / w + .5, (p.getY(i) + p.getZ(i)) / (h + d) + .5); return new THREE.Mesh(g, m); }
  return { DOOR, still, bricks, night, frame, figure, model, texture, soft, sprite, blob, flame, gusts, wood, box, v3 };
})();
