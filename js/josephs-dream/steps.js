// The end of the dream: Cloud Steps. Joseph runs on by himself. A tap is a small hop, a hold is a long leap, and holding on in
// the air lets his robe catch the wind. Landing in the middle of a cloud plays the next note of an old tune. The rules and the
// way ahead are in cloudway.js; this file draws them and gives them sound.
// In the story the hops carry the rest of Matthew 1:21, each part once, up to the name JESUS. Endless Dream is a bonus
// game after it, with no angel and no Scripture in it. The hopping and the light are imagined; the words are Matthew's.
const JosephSteps = (() => {
  const K = JosephKit, v3 = K.v3, C = CloudWay, STARS = C.STARS, left = C.left, right = C.right, top = C.top;
  const ease = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
  let root, joe, angel, halo, shade, lift, sky, G, g = null, w = null, on = false, pool, far, banks, moon, glow, fall, stars, little, dust, winds, best, uni, land, art, burst;
  let sd = 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  async function load(game) { G = game; [joe, angel] = await Promise.all([K.figure("joseph_sleep"), K.figure("angel")]); const N = ["cloud-long", "cloud-short", "cloud-blue", "dream-hills", "dream-puffs", "dream-moon", "dream-star"], T = await Promise.all(N.map((n) => K.texture("data/joseph/" + n + ".webp"))); art = {}; N.forEach((n, i) => { art[n] = T[i]; }); }

  // ---- Bobby's painted sky and clouds. Every picture is a flat card; one shader hazes the far ones and warms them all when the sky opens
  const warm = { value: 0 }, dusk = { value: 1 }, PLANE = new THREE.PlaneGeometry(1, 1), SKY = 0x6a86b4;
  function paint(map, haze, gold, rep) {
    return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { map: { value: map }, uW: warm, uDusk: dusk, uHaze: { value: new THREE.Color(SKY) }, uK: { value: haze }, uGold: { value: new THREE.Color(gold) }, uRep: { value: rep || new THREE.Vector2(1, 1) }, uOff: { value: new THREE.Vector2() }, uDeep: { value: new THREE.Color(0x5670a8) }, uB: { value: rep ? 1 : 0 }, uTint: { value: new THREE.Vector4(1, 1, 1, 1) }, uMid: { value: new THREE.Vector3() } },
      vertexShader: "varying vec2 u;uniform vec2 uRep,uOff;void main(){u=uv*uRep+uOff;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "uniform sampler2D map;uniform float uW,uK,uB,uDusk;uniform vec4 uTint;uniform vec3 uMid,uHaze,uGold,uDeep;varying vec2 u;void main(){vec4 t=texture2D(map,u);t.rgb*=uTint.rgb;t.a*=uTint.a;vec3 c=mix(mix(t.rgb,uDeep,uB*smoothstep(.42,.05,u.y)),uHaze,uK);float l=sqrt(dot(c,vec3(.3,.6,.1)));c=mix(c,uGold*(.22+l*.86),uW*.86);if(uMid.x>0.){float m=(u.x-.5)/uMid.y,n=(u.y-uMid.z)/.17;c+=vec3(1.,.66,.18)*uMid.x*exp(-m*m*m*m)*exp(-n*n);}gl_FragColor=vec4(c*uDusk,t.a);\n#include <colorspace_fragment>\n}" });
  }
  // how high the view is at a depth, and where a height in the picture (0 top, 1 bottom) lies there
  const EYE = 12.2, tall = (d) => .4802 * (EYE + d), at = (d, f) => 1.59 - .0615 * (EYE + d) + (.5 - f) * tall(d);
  // a band of the picture that repeats sideways and goes on below its lower edge
  function band(name, d, f, k, haze, gold, drift, start) {
    const map = art[name], V = tall(d), w = k * V, h = w * map.image.height / map.image.width, H = h + V, W = V * 3.6; map.wrapS = THREE.RepeatWrapping; map.needsUpdate = true;
    const m = new THREE.Mesh(PLANE, paint(map, haze, gold, new THREE.Vector2(W / w, H / h))); m.scale.set(W, H, 1); m.material.uniforms.uOff.value.y = 1 - H / h; m.data = { d, y: at(d, f) - H / 2, w, drift, start }; m.position.z = -d; m.frustumCulled = false; sky.add(m); return m;
  }
  // his stars where he put them (sideways from the middle, height, size), and more of them to both sides and above
  const HIS = [[-.028,.07,16],[.176,.096,13],[-.011,.098,17],[.506,.099,18],[-.218,.106,11],[.597,.109,13],[.752,.116,17],[-.333,.126,13],[-.759,.127,13],[-.209,.133,11],[.042,.135,15],[-.454,.16,35],[.79,.157,13],[-.265,.158,13],[.349,.176,21],[-.687,.178,16],[-.377,.177,11],[.172,.208,33],[.731,.235,14],[-.302,.241,15],[-.035,.248,13],[-.011,.252,13],[.531,.261,24],[-.774,.267,23],[.028,.278,13],[.245,.279,13],[.621,.289,15],[-.319,.299,15],[-.649,.303,19],[.067,.302,14],[-.25,.305,7],[-.433,.339,18],[-.101,.36,15],[.181,.374,15],[.496,.394,26],[.628,.4,8],[.748,.411,14],[.003,.415,15],[.251,.429,14],[.778,.438,16],[.605,.451,14],[-.424,.459,16],[-.587,.46,16],[.389,.49,12],[.284,.501,8],[.007,.51,13],[-.156,.517,15],[-.106,.54,13],[-.777,.545,21],[-.671,.553,7]];
  function twinkles() {
    const L = HIS.slice(); for (let i = 0; i < 900 && L.length < 130; i++) { const x = (rnd() - .5) * 3.4, f = rnd() * 1.1 - .5; if (Math.abs(x) < .92 && f > .02) continue; if (L.every((s) => Math.hypot(s[0] - x, s[1] - f) > .085)) L.push([x, f, 6 + rnd() * rnd() * 24]); }
    const d = 110, V = tall(d), P = [], S = []; L.forEach(([x, f, s]) => { P.push(x * V, at(d, f), -d); S.push(s * 1.5 / 1449, rnd() * 6.28, .7 + rnd() * 1.3); }); const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); q.setAttribute("s", new THREE.Float32BufferAttribute(S, 3));
    const m = new THREE.Points(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: art["dream-star"] }, uT: uni.uT, uW: warm, uH: { value: 800 } }, vertexShader: "attribute vec3 s;uniform float uT,uH;varying float a;void main(){float k=.5+.5*sin(uT*s.z+s.y);a=.45+.55*k;gl_PointSize=max(5.,s.x*uH*(.86+.2*k));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform sampler2D map;uniform float uW;varying float a;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(t.rgb,t.a*a*(1.-uW*.6));\n#include <colorspace_fragment>\n}" })); m.frustumCulled = false; sky.add(m); return m;
  }
  function shape(R, r2) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? r2 : R; s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } return s; }
  function star() { const m = new THREE.ExtrudeGeometry(shape(.27, .13), { depth: .08, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 3 }); m.center(); return m; }

  // specks of light and cloud: one draw for the trail, the puffs and the sparkles. Each flies by itself once it is born
  function specks(n) {
    const q = new THREE.BufferGeometry(), A = (k, name) => { const a = new THREE.BufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); q.setAttribute(name, a); return a; }, P = A(3, "position"), V = A(4, "vel"), T = A(3, "life"), Q = A(4, "tone"), u = { uT: { value: 0 }, uH: { value: 800 }, map: { value: K.soft("rgba(255,255,255,1)", "rgba(255,255,255,0)", .18) } }; for (let i = 0; i < n; i++) T.setXYZ(i, -99, 1, 0);
    const m = new THREE.Points(q, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: "attribute vec4 vel,tone;attribute vec3 life;uniform float uT,uH;varying vec4 c;void main(){float a=(uT-life.x)/life.y;float t=max(0.,uT-life.x);vec3 p=position+vel.xyz*t*(1.-.35*min(1.,a));p.y-=vel.w*t*t;c=vec4(tone.rgb,tone.a*(1.-a)*smoothstep(0.,.08,a));gl_PointSize=(a<0.||a>1.)?0.:life.z*uH*(1.-.55*a);gl_Position=(a<0.||a>1.)?vec4(2.,2.,2.,1.):projectionMatrix*modelViewMatrix*vec4(p,1.);}", fragmentShader: "uniform sampler2D map;varying vec4 c;void main(){gl_FragColor=vec4(c.rgb,c.a*texture2D(map,gl_PointCoord).a);\n#include <colorspace_fragment>\n}" })); m.frustumCulled = false; m.renderOrder = 3; let i = 0;
    return { m, u, add(x, y, z, vx, vy, fall, life, size, c, a) { P.setXYZ(i, x, y, z); V.setXYZW(i, vx, vy, 0, fall); T.setXYZ(i, u.uT.value, life, size / 6); Q.setXYZW(i, c.r, c.g, c.b, a); i = (i + 1) % n; P.needsUpdate = V.needsUpdate = T.needsUpdate = Q.needsUpdate = true; }, clear() { for (let k = 0; k < n; k++) T.setX(k, -99); T.needsUpdate = true; } };
  }
  // wind you can ride: six pale ribbons that run along the stream
  function stream() {
    const N = 48, P = [], I = []; for (let r = 0; r < 6; r++) for (let i = 0; i <= N; i++) { P.push(i / N, -1, r, i / N, 1, r); if (i < N) { const k = (r * (N + 1) + i) * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); const u = { uA: { value: new THREE.Vector4() }, uH: { value: 1 }, uT: { value: 0 } };
    const m = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: "uniform vec4 uA;uniform float uH,uT;varying vec3 s;void main(){float k=position.x,r=position.z;s=vec3(k,position.y,r);float y=mix(uA.z,uA.w,k)+uH*sin(3.1416*k)+.75+(r-2.5)*.42+.16*sin(k*8.+r*2.1+uT*1.3);gl_Position=projectionMatrix*modelViewMatrix*vec4(mix(uA.x-.6,uA.y+.6,k),y+position.y*(.035+.018*sin(r*2.4)),-.6+.25*mod(r,3.),1.);}", fragmentShader: "uniform float uT;varying vec3 s;void main(){float d=fract(s.x*1.4-uT*.85+s.z*.37);float a=smoothstep(.15,.85,d)*(1.-smoothstep(.93,1.,d))*sin(3.1416*s.x)*(1.-s.y*s.y*.7);gl_FragColor=vec4(.93,.97,1.,a*.85);}" })); m.frustumCulled = false; m.visible = false; m.renderOrder = 2; return m;
  }

  function build() {
    root = new THREE.Group(); root.visible = false; sd = 11; root.add(new THREE.HemisphereLight(0xe4eaff, 0x5262b4, 1.65)); const sun = new THREE.DirectionalLight(0xffe2ac, 2.5); sun.position.set(5, 7, 6); root.add(sun);
    sky = new THREE.Group(); root.add(sky); sky.add(new THREE.Mesh(new THREE.SphereGeometry(200, 24, 16), new THREE.ShaderMaterial({ uniforms: uni = { uG: { value: 0 }, uD: { value: new THREE.Vector2() }, uT: { value: 0 }, uS: { value: [0x556f98, 0x405681, 0x2f4167, 0x253356].map((c) => new THREE.Color(c)) } }, side: THREE.BackSide, depthWrite: false, vertexShader: "varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `uniform float uG,uT;uniform vec2 uD;uniform vec3 uS[4];varying vec3 p;void main(){vec3 c=mix(uS[0],uS[1],smoothstep(-.16,-.05,p.y));c=mix(c,uS[2],smoothstep(-.07,.05,p.y));c=mix(c,uS[3],smoothstep(.02,.18,p.y));
if(uG>.001&&p.z<0.){vec2 q=p.xy/-p.z-uD;float d=length(q),a=atan(q.y,q.x);float r=.5+.5*sin(a*9.+uT*.22)*sin(a*5.-uT*.15+1.);vec3 g=mix(vec3(1.,.86,.52),vec3(.95,.50,.17),smoothstep(0.,.28,d));g=mix(g,vec3(.56,.20,.24),smoothstep(.2,.95,d));g+=vec3(.42,.27,.10)*r*smoothstep(.02,.16,d)*(1.-smoothstep(.3,1.1,d));c=mix(c,g,smoothstep(0.,.55,uG*1.9-d*1.1));}
gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })));
    stars = { sky: twinkles() };
    { const d = 105, V = tall(d); glow = K.sprite("rgba(255,214,130,.5)", V * .5); glow.position.set(-.52 * V, at(d, .25), -d - 1); moon = new THREE.Mesh(PLANE, paint(art["dream-moon"], 0, 0xffe0a0)); moon.scale.set(.2 * V * 296 / 317, .2 * V, 1); moon.position.set(-.52 * V, at(d, .25), -d); sky.add(glow, moon); }
    { const c = document.createElement("canvas"); c.width = 256; c.height = 8; const x = c.getContext("2d"), q = x.createLinearGradient(0, 0, 256, 0); q.addColorStop(0, "rgba(255,236,190,0)"); q.addColorStop(1, "rgba(255,246,220,1)"); x.fillStyle = q; x.fillRect(0, 2, 256, 4); fall = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); fall.scale.set(9, .5, 1); fall.rotation.z = -.42; fall.visible = false; sky.add(fall); }
    banks = [band("dream-hills", 90, .44, 1.42, .12, 0xe8a070, 0, .02), band("dream-puffs", 48, .56, 1.45, .42, 0xf0ac7c, .10, .37), band("dream-puffs", 24, .62, 2.1, .06, 0xf6bc88, .16, 0)];
    // the blue clouds drift by between the hills and the path, the far ones paler
    far = [[26, .30, .62], [40, .16, .46], [34, .43, .5], [28, .08, .5], [44, .36, .4], [30, .24, .56], [42, .05, .42]].map(([d, f, k], i, L) => { const m = new THREE.Mesh(PLANE, paint(art["cloud-blue"], (d - 24) / 50, 0xeda274)), V = tall(d); m.scale.set(k * V * (i % 2 ? -1 : 1), k * V * 457 / 1024, 1); m.data = { x: i / L.length, y: at(d, f), d, span: V * 4.4, s: .1 + .05 * (i % 3), p: i * 1.7 }; m.frustumCulled = false; sky.add(m); return m; });
    land = { long: paint(art["cloud-long"], 0, 0xffe6bb), short: paint(art["cloud-short"], 0, 0xffe6bb) }; pool = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(PLANE, paint(art["cloud-long"], 0, 0xffe6bb)); m.frustumCulled = false; m.visible = false; root.add(m); return m; });
    const gold = new THREE.MeshLambertMaterial({ color: 0xffc94f, emissive: 0x8a5a10 }), sh = star(), back = stars.sky; stars = [0, 1].map(() => { const m = new THREE.Mesh(sh, gold), h = K.sprite("rgba(255,190,90,.5)", 1.5); m.add(h); root.add(m); return m; }); stars.sky = back;
    { const q = new THREE.ShapeGeometry(shape(.19, .09)); little = new THREE.InstancedMesh(q, new THREE.MeshBasicMaterial({ color: 0xffd866, side: THREE.DoubleSide }), 48); little.frustumCulled = false; little.count = 0; little.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(little); }
    dust = specks(260); root.add(dust.m); winds = [0, 1].map(() => { const m = stream(); root.add(m); return m; });
    // a tall soft light where his best run ended
    { const c = document.createElement("canvas"); c.width = 64; c.height = 8; const x = c.getContext("2d"), q = x.createLinearGradient(0, 0, 64, 0); q.addColorStop(0, "rgba(255,214,120,0)"); q.addColorStop(.5, "rgba(255,226,150,.85)"); q.addColorStop(1, "rgba(255,214,120,0)"); x.fillStyle = q; x.fillRect(0, 0, 64, 8); best = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); best.scale.set(.9, 16, 1); best.visible = false; root.add(best); }
    // lights that fly out from the angel when the sky opens
    { const n = 150, q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); burst = new THREE.Points(q, new THREE.PointsMaterial({ color: 0xffe6a0, size: .3, map: K.soft("rgba(255,255,255,1)", "rgba(255,255,255,0)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); burst.frustumCulled = false; burst.visible = false; burst.data = Array.from({ length: n }, () => { const a = rnd() * 6.28, s = 2 + rnd() * 8; return { x: Math.cos(a) * s, y: Math.sin(a) * s * .75, z: (rnd() - .6) * 4 }; }); root.add(burst); }
    halo = K.sprite("rgba(255,222,150,.42)", 4.8); shade = K.blob(.42); shade.renderOrder = 2; joe.root.rotation.order = "YXZ"; lift = new THREE.Mesh(PLANE, land.short); lift.visible = false; angel.root.scale.setScalar(.85); angel.root.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.emissive && !m.emissive.getHex()) { m.emissive.set(0x5a4a34); m.emissiveMap = m.map; m.emissiveIntensity = 1.6; } }); root.add(joe.root, angel.root, halo, shade, lift); return root;
  }

  // ---- what each kind of cloud looks like: red, green, blue, and which picture
  const LOOK = { "": [1, 1, 1], start: [1, 1, 1], goal: [1, 1, 1], rise: [1.02, 1, .94], spring: [1.06, .74, .80], drift: [.74, .92, 1.10], melt: [.88, .80, 1.10] };
  const TOP = { long: .232, short: .245 }, TALL = { long: 249 / 1024, short: 425 / 1024 }, BACK = 1.1;
  // a cloud to land on: its card hangs just behind him, sized and set so that the flat top is seen exactly at (x, y) where he walks
  function card(m, x, y, W0, kind, flip, plump) { const q = (EYE + BACK) / EYE, e = g.cy + 1.59, W = W0 * q, H = W * TALL[kind] * (plump || 1); if (m.isPooled) m.material.uniforms.map.value = art["cloud-" + kind]; else m.material = land[kind]; m.scale.set(flip ? -W : W, H, 1); m.position.set(g.cx + (x - g.cx) * q, e + (y - e) * q + (TOP[kind] - .5) * H, -BACK); }
  const paintCloud = (m, c, t) => { const L = LOOK[c.type] || LOOK[""], U = m.material.uniforms, go = c.gone ? Math.max(0, 1 - c.gone / C.MELT * .55 - Math.max(0, c.gone - C.MELT) * 2.4) : 1; U.uTint.value.set(L[0], L[1], L[2], go * ease(0, .35, c.up)); const mid = c.type === "start" || c.type === "goal" ? 0 : c.used ? c.glow * .9 : .32 + (G.calm ? 0 : .05 * Math.sin(t * 2.4 + c.id)); U.uMid.value.set(mid, C.half(w, c) / (c.w + .6), 1 - TOP[c.w > 5 || c.hi || c.id % 3 === 1 ? "long" : "short"] + .02); };

  // ---- glows that follow him. Each is earned once; `why` says how, and `got` looks in the save
  const TRAILS = [
    { id: "dust", name: "Star dust", why: "Catch 40 small stars", tones: [0xffe08a, 0xffc44a], got: (s) => s.little >= 40 },
    { id: "moon", name: "Moonlight", why: "Gold star on the clouds", tones: [0xcfe2ff, 0x8fb4f4], got: (s) => s.gold.includes("dream") },
    { id: "sun", name: "Sunrise", why: "150 m in Endless Dream", tones: [0xffb27a, 0xff7f8e, 0xffd27a], got: (s) => s.far >= 150 },
    { id: "olive", name: "Olive leaf", why: "10 perfect landings in a row", tones: [0xbfe08a, 0x7fb45a], got: (s) => s.tune >= 10 },
    { id: "bow", name: "Rainbow", why: "400 m in Endless Dream", tones: [0xff7a6a, 0xffb04a, 0xffe066, 0x8fdc7a, 0x6ab8ff, 0xb48cff], got: (s) => s.far >= 400 },
  ];
  const WHITE = new THREE.Color(0xfffaf0), GOLD = new THREE.Color(0xffcf52), tone = {}; for (const T of TRAILS) tone[T.id] = T.tones.map((c) => new THREE.Color(c));
  // new glows since the last look; the first one is put on by itself
  function earned() { const S = G.save, L = TRAILS.filter((T) => T.got(S) && !S.trails.includes(T.id)); for (const T of L) { S.trails.push(T.id); if (!S.trail) S.trail = T.id; } if (L.length) G.keep(); return L; }

  const SIZE = .88;
  function start(done, o) {
    document.getElementById("hud").classList.add("sky");
    const E = !!(o && o.endless); w = C.create({ endless: E, calm: G.calm }); g = { t: 0, cx: w.x + 2.3, cy: .35, rate: 1.4, step: 0, end: 0, done, glow: 0, peak: -1, got: 9, last: null, near: 0, arm: 0, spread: 0, lean: 0, squash: 0, rest: 0, talk: 0, trail: 0, climbed: 0, pitch: 0, pt: -9, tips: 0, best: E ? G.save.far : 0, beat: false, wait: 0, from: G.save.little, noted: 0 };
    warm.value = 0; burst.visible = false; uni.uG.value = 0; behind.show(false); dust.clear(); on = true; root.visible = true; joe.root.rotation.set(0, Math.PI / 2 - .35, 0); joe.root.scale.setScalar(1);
    angel.root.visible = halo.visible = !E; g.hid = E ? [] : ["star", "dove"].map((id) => ({ id, on: false, f: !!JosephFinds.hide(root, id, 0, -50, 0, { near: 1, size: 1.5, spin: true }) }));
    best.visible = false; G.pieces([]); if (E) { G.task(null); G.slips(null); G.run(0, w.lifts, g.best); } else { G.run(null); G.task("Follow the angel", 0, STARS); G.slips(0); G.hint(G.touch ? "Tap for a small hop" : "Press for a small hop", "act"); } update(1e-3, { x: 0, y: 0 });
  }
  const puff = (x, y, n, c, s) => { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) * 2 - 1 : 0; dust.add(x + k * .3, y + .08, .4, k * (s || .9), .35 + .3 * (1 - k * k), .2, .55, .5, c || WHITE, .6); } };
  const shine = (x, y, n) => { for (let i = 0; i < n; i++) { const a = Math.PI * (i + .5) / n, s = 1.7 + (i % 3) * .5; dust.add(x, y + .1, .4, Math.cos(a) * s * 1.3, Math.sin(a) * s, 1.4, .75, i % 2 ? .24 : .34, i % 3 ? GOLD : WHITE, 1); } };
  const TIPS = { leap: () => "Hold to leap farther", glide: () => "Keep holding, and his robe catches the wind", spring: () => "The rosy clouds bounce", roads: () => "A long hop reaches the high road", drift: () => "The blue clouds drift", melt: () => "These melt. Keep hopping", wind: () => "Hop into the wind. Hold to rise", "": () => "" };
  function heard(e) {
    const E = w.endless;
    if (e.type === "hop") { JosephSound.hop(); if (!g.hops) { g.hops = 1; if (!E) G.hint(""); } puff(w.x - .1, w.y, 3, WHITE, .6); }
    else if (e.type === "land") {
      g.squash = Math.min(1, e.hard / 9); if (e.good) { JosephSound.tune(e.run - 1); shine(w.x, w.y, 12); G.buzz(12); if (!E) G.good(true); G.pop(e.run === 1 ? "Perfect!" : "Perfect x" + e.run); } else JosephSound.land(); puff(w.x, w.y, 5); if (e.c.type === "rise") { JosephSound.stair(e.c.step); g.climbed = e.c.step + 1; }
      if (w.tune > G.save.tune) { G.save.tune = w.tune; }
    } else if (e.type === "spring") { JosephSound.spring(); puff(w.x, w.y, 7, tone.sun[1], 1.6); G.buzz(18); }
    else if (e.type === "ride") JosephSound.ride();
    else if (e.type === "melted") { JosephSound.melt(); for (let i = 0; i < 6; i++) dust.add(e.c.x + (i / 5 - .5) * e.c.w * .8, e.c.y, .2, (i - 2.5) * .15, .3, .1, .9, .7, WHITE, .4); }
    else if (e.type === "bead") { g.pitch = g.t - g.pt < 1 ? g.pitch + 1 : 0; g.pt = g.t; JosephSound.bead(g.pitch); G.save.little++; for (let i = 0; i < 3; i++) dust.add(e.x, e.y, .3, (i - 1) * .9, .7, .8, .4, .18, GOLD, 1); if (!E) G.good(true); }
    else if (e.type === "star") caught(e);
    else if (e.type === "lift") { G.miss(); if (E) G.pop("A cloud lifts you!"); else G.slips(w.falls); JosephSound.lifted(); }
    else if (e.type === "saved") { G.pop("Extra lift!"); JosephSound.gold(); }
    else if (e.type === "mark") { G.pop(e.m + " m!"); JosephSound.gold(); }
    else if (e.type === "tip") { g.tip = { s: TIPS[e.id](), t: 0 }; }
    else if (e.type === "over") { JosephSound.lost(); G.buzz(60); }
  }
  function caught(e) {
    g.last = { x: e.x, y: e.y }; g.got = 0; JosephSound.star(e.n - 1); shine(e.x, e.y - .3, 10); G.good(true); G.buzz(15); G.task("Follow the angel", e.n, STARS); if (e.n === 2) { G.hint(""); G.caption("And she shall bring forth a son,", "Matthew 1:21", ["v21a"], true); G.uncaption(4.5); g.verse = 5; }
    if (e.n === STARS) peak();
  }
  // the whole sky opens at the name
  function peak() { g.peak = 0; G.pop(""); G.hint(""); G.buzz(80); JosephSound.name(); G.caption("and thou shalt call his name Jesus:", "Matthew 1:21", ["v21b"], true); document.getElementById("name").classList.add("on"); burst.position.copy(angel.root.position).add(v3(0, 1, -.4)); }
  // each carving hangs on a high road, right on his way. One he runs past waits on the next
  function seek() { for (const h of g.hid) { if (!h.f || h.done) continue; if (G.save.finds.includes(h.id)) { h.done = true; h.on = false; continue; } if (h.on && w.x > h.x + 2) h.on = false; if (!h.on) { if (g.hid.some((q) => q !== h && q.on)) continue; const s = w.carves.find((c) => c.x > w.x + 7); if (!s) continue; w.carves.splice(w.carves.indexOf(s), 1); h.on = true; h.x = s.x; h.y = s.y; JosephFinds.move(h.id, h.x, h.y, 0); continue; } if (w.state === "run" && Math.abs(w.x - h.x) < .65 && Math.abs(w.y + .6 - h.y) < 1.5) { JosephFinds.touch(h.x, h.y, 0); h.done = true; h.on = false; } } }

  // the sky lives by itself, slowly; the view stays still. With Reduce motion only his own steps move it
  function scene(t, calm, cx, cy) {
    const s = calm ? 0 : t, rise = cy * .7; uni.uT.value = s; banks.forEach((m, i) => { const d = m.data; m.position.y = d.y - rise + (calm ? 0 : Math.sin(t * .35 + i * 2) * .004 * tall(d.d) * (i ? 1 : 0)); m.material.uniforms.uOff.value.x = d.start + (cx + s * d.drift) / d.w - m.scale.x / d.w / 2; });
    far.forEach((m) => { const d = m.data, q = d.x - (cx + s * d.s * 2) / d.span; m.position.set((q - Math.floor(q) - .5) * d.span, d.y - rise + (calm ? 0 : .12 * Math.sin(t * .3 + d.p)), -d.d); });
    const p = calm ? .5 : .5 + .5 * Math.sin(t * .8); glow.material.opacity = (.62 + .38 * p) * (1 - warm.value * .5); moon.rotation.z = calm ? 0 : .025 * Math.sin(t * .4);
    const f = (t + 6) % 12 / 1.2; fall.visible = !calm && f < 1 && warm.value < .1; if (fall.visible) { const n = Math.floor((t + 6) / 12), V = tall(100); fall.position.set(((n * .37) % 1 - .35) * V + f * .32 * V, at(100, .06 + (n * .23) % .16) - f * .143 * V, -100); fall.material.opacity = Math.sin(f * Math.PI) * .8; }
  }

  const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), UP = v3(0, 1, 0), P3 = v3(), S3 = v3();
  function update(dt, I) {
    if (!on || !g) return; g.t += dt; const t = g.t, calm = G.calm, E = w.endless; dust.u.uT.value = t;
    // he sets off by himself a moment after the card has closed
    if (w.state === "wait" && !G.busy && g.done && ((g.wait += dt) > .7 || I.x > .3)) C.go(w);
    for (const e of C.step(w, dt, { hit: I.hit && !G.busy, hold: !!I.hold || I.y > .3 })) heard(e); g.got += dt; if (g.verse > 0) g.verse -= dt; if (g.tip && !(g.verse > 0)) { G.hint(g.tip.s, "act"); g.tips = g.tip.s ? 4.5 : 0; g.tip = null; } else if (g.tip && (g.tip.t += dt) > 2.5) g.tip = null; if (g.tips > 0 && (g.tips -= dt) <= 0) G.hint("");
    const stop = w.goal && w.n === STARS && w.on === w.goal, run = w.state === "run" && w.on ? Math.min(1, w.vx / 1.2) : w.on ? 0 : .8, slow = 1 - Math.exp(-dt * 10);
    if (E) { const m = Math.max(0, Math.floor(w.x)); G.run(m, w.lifts, g.best); if (!g.beat && g.best >= 20 && m > g.best) { g.beat = true; G.pop("New best!"); JosephSound.joy(); shine(w.x, w.y + .8, 16); } best.visible = g.best >= 20 && Math.abs(g.best - w.x) < 14; if (best.visible) { best.position.set(g.best, g.cy + 1.5, -1.6); best.material.opacity = calm ? .34 : .3 + .08 * Math.sin(t * 2); } }
    // the light grows a little with every star and every step of the climb, and all at once at the name. In the endless run night turns to dawn and back
    if (g.peak >= 0) g.peak += dt; g.glow += ((g.peak >= 0 ? 1.15 : E ? 0 : w.n * .03 + g.climbed * .035) - g.glow) * Math.min(1, dt * (g.peak >= 0 ? 1.5 : .8)); const gl = g.glow, wm = E ? .42 * (.5 - .5 * Math.cos(Math.max(0, w.x) / 150 * Math.PI)) : ease(.1, .9, gl);
    // Joseph: arms up as he hops, wide open as he glides, a little give in the knees as he lands
    joe.root.position.set(w.x, w.y, 0); if (stop && w.vx < .4) joe.face(.95, dt, 4); else joe.face(w.state === "wait" ? .9 : Math.PI / 2 - .35, dt, 8); g.squash = Math.max(0, g.squash - dt * 5); const q = calm ? 0 : .13 * Math.sin(Math.min(1, g.squash) * Math.PI * .9); joe.root.scale.set(SIZE * (1 + q * .5), SIZE * (1 - q), SIZE * (1 + q * .5));
    const wide = w.glide || w.ride ? 1 : 0; g.spread += (wide - g.spread) * slow; g.arm += ((w.on ? 0 : 1) - g.arm) * Math.min(1, dt * 12); joe.root.rotation.x = calm ? 0 : g.spread * .3; joe.move(dt, run * (1 - g.spread * .8), w.on ? .55 + w.vx * .36 : .25);
    if (g.arm > .02) { const y = mix(w.vy > 0 ? .75 : .45, .28, g.spread); joe.aim("upperarmL", v3(mix(.5, .1, g.spread), y, mix(.55, 1, g.spread)), g.arm * mix(.8, 1, g.spread)); joe.aim("upperarmR", v3(mix(-.35, -.1, g.spread), y - .15 * (1 - g.spread), mix(.6, -1, g.spread)), g.arm * mix(.8, 1, g.spread)); }
    const blow = w.ride ? .5 : w.glide ? .28 : 0; if (blow !== g.blow) JosephSound.wind(g.blow = blow);
    if (run && w.on) { g.step += w.vx * dt; if (g.step > .8) { g.step = 0; JosephSound.soft(); } }
    // his trail: the glow he has earned, or a wisp of cloud while he glides
    const T = tone[G.save.trail]; g.trail += dt * (w.on ? 16 : 30); while (g.trail > 1) { g.trail -= 1; if (w.state !== "run" || w.vx < .5) continue; g.noted++; if (T) dust.add(w.x - .22, w.y + .25 + Math.random() * .75, -.25, -.35, (Math.random() - .5) * .3, .08, .75, .16 + Math.random() * .2, T[g.noted % T.length], .9); else if (g.spread > .5 && g.noted % 2) dust.add(w.x - .25, w.y + .3 + Math.random() * .7, -.25, -.4, 0, 0, .5, .3, WHITE, .35); }
    let under = null; for (const c of w.clouds) if (w.x > left(c) - .1 && w.x < right(c) + .1 && c.gone < C.MELT && top(c) < w.y + .06 && (!under || top(c) > top(under))) under = c; const h = under ? w.y - top(under) : 9; shade.visible = h < 2.4 && w.state !== "lift"; if (shade.visible) { shade.position.set(w.x, top(under) + .05, .1); shade.material.opacity = .5 * (1 - h / 2.4); }
    if (w.state === "lift") g.up = { x: w.x, y: w.y, t: w.lift.t }; else if (g.up) { g.up.t += dt; g.up.y -= dt * .8; if (g.up.t > 1.7) g.up = null; } lift.visible = !!g.up; if (g.up) card(lift, g.up.x, g.up.y, Math.max(.01, 1.6 * ease(0, .2, g.up.t) * (1 - ease(1.15, 1.6, g.up.t))), "short");
    // the view glides level with the cloud he last stood on, never with the hop
    const next = w.clouds.find((c) => c.x > w.x && c.hi === w.last.hi), ty = w.state === "over" ? w.last.base : mix(w.last.base, next ? next.base : w.last.base, .4) + (stop ? 0 : w.last.hi ? .1 : .35), over = Math.max(0, w.y - 1.85 - Math.max(ty, g.cy)), aim = Math.max(ty, w.state === "run" ? w.y - 1.85 : ty); g.rate += ((over > 0 ? 3.4 : 1.4) - g.rate) * Math.min(1, dt * 4); g.cy += (aim - g.cy) * (1 - Math.exp(-dt * g.rate)); g.cx += (w.x + 2.3 + Math.max(0, C.pace(w, w.x) - 2.9) * .55 - g.cx) * (1 - Math.exp(-dt * 5));
    if (!E) { const s = stop ? 1 : 0; g.near += (s - g.near) * Math.min(1, dt * 1.1); angel.root.position.set(g.cx + mix(Math.min(3.7, (g.half || 6) - 1.1), 2.5, g.near), g.cy + mix(1.75, .5, g.near) + (calm ? 0 : .06 * Math.sin(t * 1.3)), mix(-2.1, -.7, g.near)); angel.root.rotation.y = -.75; angel.move(dt, 0); angel.turn("head", v3(0, 1, 0), -.2); halo.position.copy(angel.root.position).add(v3(0, 1.1, -.6)); halo.scale.setScalar(4.8 + 3 * wm); }
    const ap = angel.root.position; uni.uG.value = gl; uni.uD.value.set((ap.x - g.cx) / (12.2 - ap.z), (ap.y - g.cy - .75) / (12.2 - ap.z)); warm.value = wm; scene(t, calm, g.cx, g.cy); sky.position.set(g.cx, g.cy, 0);
    burst.visible = g.peak >= 0 && g.peak < 3.2; if (burst.visible) { const A = burst.geometry.attributes.position, k = (1 - Math.exp(-g.peak * 1.3)) * (calm ? .5 : 1); burst.data.forEach((q, i) => A.setXYZ(i, q.x * k, q.y * k - .12 * g.peak * g.peak, q.z * k)); A.needsUpdate = true; burst.material.opacity = Math.min(1, g.peak * 5) * (1 - ease(1.6, 3.2, g.peak)); } if (g.peak > 4.6) document.getElementById("name").classList.remove("on");
    // stars, small stars, wind, carvings
    const A = stars[0], B = stars[1]; A.visible = !!w.star; if (w.star) { A.position.set(w.star.x, w.star.y + (calm ? 0 : .06 * Math.sin(t * 2)), 0); A.rotation.y = calm ? 0 : .5 * Math.sin(t * 1.6); A.scale.setScalar(1.25); } B.visible = g.got < .4; if (B.visible) { B.position.set(g.last.x + g.got * 2, g.last.y + g.got * 1.6, 0); B.rotation.y = g.got * 13; B.scale.setScalar((1.25 + g.got * 1.6) * (1 - ease(.22, .4, g.got))); }
    let n = 0; for (const b of w.beads) { if (n >= 48 || b.got > .16 || Math.abs(b.x - g.cx) > 10 || (w.star && Math.hypot(b.x - w.star.x, b.y - w.star.y) < .8)) continue; QT.setFromAxisAngle(UP, calm ? 0 : .7 * Math.sin(t * 2.2 + b.x)); M4.compose(P3.set(b.x, b.y + (calm ? 0 : .04 * Math.sin(t * 2 + b.x * 2)), 0), QT, S3.setScalar(1 + b.got * 5)); little.setMatrixAt(n++, M4); } little.count = n; little.instanceMatrix.needsUpdate = true;
    winds.forEach((m, i) => { const s = w.winds[i]; m.visible = !!s && s.x0 < g.cx + 10 && s.x1 > g.cx - 10; if (m.visible) { const U = m.material.uniforms; U.uA.value.set(s.x0, s.x1, s.y0, s.y1); U.uH.value = s.h; U.uT.value = calm ? t * .5 : t; } });
    seek();
    let k = 0; const show = (c, x, wide, kind, flip) => { if (k >= pool.length) return; const m = pool[k++]; m.isPooled = m.visible = true; card(m, x, c.y, wide, kind, flip, c.type === "spring" ? 1.12 + c.dip * .5 : 1); m.renderOrder = c.hi ? 1 : 0; paintCloud(m, c, t); };
    for (const c of w.clouds) { if (left(c) > g.cx + 9.5 || right(c) < g.cx - 9.5 || c.sink > 5 || (c.gone > C.MELT + .5)) continue; if (c.w > 8) { show(c, left(c) + 11, 8.6, "long", true); show(c, left(c) + 4, 8.6, "long"); } else show(c, c.x, c.w + .6, c.w > 5 || c.hi || c.id % 3 === 1 ? "long" : "short", c.id % 2 === 1); }
    for (; k < pool.length; k++) pool[k].visible = false;
    if (g.done && (w.state === "over" ? w.over > .9 : stop && w.vx < .25 && (g.end += dt) > 1 && g.peak > 4.4)) { const f = g.done; g.done = null; G.keep(); JosephSound.wind(0); f(E ? { far: Math.max(0, Math.floor(w.x)), little: w.little, tune: w.tune, best: g.best } : w.falls); }
  }
  // the same sky behind the opening wall: turned so that the room's camera sees it the way the hopping camera does
  const behind = {
    show(on, J, room) {
      warm.value = 0; uni.uG.value = 0; dusk.value = 1; if (!on) { sky.position.set(0, 0, 0); sky.quaternion.identity(); root.add(sky); return; }
      const f = v3(...J.fwd), u = v3(...J.up), r = f.clone().cross(u); sky.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, u, f.negate())).multiply(new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), .0614)); sky.position.set(...J.pos).sub(v3(0, 1.59, EYE).applyQuaternion(sky.quaternion)); room.add(sky);
    },
    set(t, calm, light) { dusk.value = light; scene(t, calm, 4, 0); },
    cloud(kind, x, y, z, w, flip) { const m = new THREE.Mesh(PLANE, land[kind]); m.scale.set(flip ? -w : w, w * TALL[kind], 1); m.position.set(x, y, z); m.data = { y, s: x * 1.3 }; return m; }
  };
  function camera(c, W, H) { const a = W / H; if (stars.sky) stars.sky.material.uniforms.uH.value = dust.u.uH.value = document.getElementById("gl").height * 27 / Math.min(38, 27 * Math.max(1, 1.62 / a)); const y = g.cy + .84; g.half = Math.tan(c.fov * Math.PI / 360) * 12.2 * a; c.matrixAutoUpdate = true; c.fov = Math.min(38, 27 * Math.max(1, 1.62 / a)); c.aspect = a; c.near = .3; c.far = 600; c.position.set(g.cx, y + .75, 12.2); c.lookAt(g.cx, y, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(true); }
  return { load, build, start, behind, update, camera, get on() { return on; }, get playing() { return on && !!g && !!g.done; }, stop() { on = false; const n = document.getElementById("name"); if (n) n.classList.remove("on"); document.getElementById("hud").classList.remove("sky"); if (root) root.visible = false; if (G) { G.run(null); JosephSound.wind(0); } }, get state() { return g; }, get way() { return w; }, TRAILS, earned };
})();
