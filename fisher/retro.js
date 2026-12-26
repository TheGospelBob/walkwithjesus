// The 8-bit look: the game's own picture, drawn small, in 32 warm colours, with an outline round the figures. All on the graphics card.
const Retro = { make({ renderer: R, W, tunics, plain }) {
  const T = THREE, K = 4, $h = (l) => l.split(" ").map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)));
  const SET = $h("1c1210 3a2218 5c3420 7e4a2a a2683c c48a50 deb072 f2d49a fff0cc 6a3a34 9a4a3a c8623e e88a52 f8bc7a 2e3a1e 4a5a28 6e7e34 98a24a c4c474 1c3a40 2c5a60 447e80 6aa4a0 9cc8bc d2e8d8 4a4a50 74706c a29a8c ccc2ac 3a4a78 6a86b0 f8f8f0 12182e 1e2a4a 2c3c62"), TUN = $h("34281a 544628 786a3e 9a8c58 6e5a3c a48c5e d4c08c f0e6c0");
  // nearest colour, by eye rather than by number, worked out once
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, lab = (r, g, b) => { r = lin(r); g = lin(g); b = lin(b); const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; };
  const LAB = SET.map((c) => lab(...c)), bytes = new Uint8Array(32768 * 4);
  for (let i = 0; i < 32768; i++) { const a = lab((i & 31) * 8.226, (i >> 10) * 8.226, (i >> 5 & 31) * 8.226); let b = 0, d = 9; LAB.forEach((q, j) => { const e = (a[0] - q[0]) ** 2 + 2 * (a[1] - q[1]) ** 2 + 2 * (a[2] - q[2]) ** 2; if (e < d) { d = e; b = j; } }); bytes.set([...SET[b], 255], i * 4); }
  const lut = new T.DataTexture(bytes, 1024, 32); lut.needsUpdate = true;
  const rt = () => new T.WebGLRenderTarget(4, 4, { depthBuffer: false }), ID = new T.WebGLRenderTarget(4, 4), FG = rt(), WET = rt(); let pic = null, bare = null, w = 0, h = 0;
  const u = { pic: { value: null }, bare: { value: null }, id: { value: ID.texture }, fg: { value: FG.texture }, wet: { value: WET.texture }, lut: { value: lut }, tun: { value: TUN.map((c) => new T.Vector3(...c).divideScalar(255)) }, n: { value: new T.Vector2() }, shore: { value: 1 } };
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: `
    uniform sampler2D pic,bare,id,fg,wet,lut; uniform vec3 tun[8]; uniform vec2 n; uniform float shore;
    float man(vec2 c){vec2 p=(c+.5)/n;vec3 e=abs(texture2D(pic,p).rgb-texture2D(bare,p).rgb);return step(.45,texture2D(id,p).a)*step(.012,max(e.r,max(e.g,e.b)));} float land(vec2 c){return step(.45,texture2D(fg,(c+.5)/n).a);}
    float bay(vec2 c){vec2 q=mod(c,4.),a=mod(q,2.),b=floor(q/2.);float x=mod(a.x+a.y,2.)*2.+a.y,y=mod(b.x+b.y,2.)*2.+b.y;return (x*4.+y+.5)/16.-.5;}
    void main(){vec2 c=floor(gl_FragCoord.xy/4.),s=n*4.; vec3 d=.25*(texture2D(pic,(c*4.+vec2(1.))/s).rgb+texture2D(pic,(c*4.+vec2(3.,1.))/s).rgb+texture2D(pic,(c*4.+vec2(1.,3.))/s).rgb+texture2D(pic,(c*4.+vec2(3.))/s).rgb);
      float on=man(c),f=max(on,shore>.5?land(c):1.),m=(d.r+d.g+d.b)/3.; vec3 q=((m+(d-m)*1.15)-.5)*1.1+.5;
      if(on<.5){q+=bay(c)*11./255.*(f>.5?.5:1.); if(max(max(man(c+vec2(1,0)),man(c-vec2(1,0))),max(man(c+vec2(0,1)),man(c-vec2(0,1))))>.5){gl_FragColor=vec4(.11,.07,.063,1.);return;}
        if(shore>.5){ if(f<.5){ if(texture2D(wet,(c+.5)/n).a<.45) q=mix(q,vec3(.925,.87,.745),.38); }
          else if(land(c+vec2(0,1))<.5) q+=vec3(.10,.094,.063); else if(min(min(land(c+vec2(1,0)),land(c-vec2(1,0))),land(c-vec2(0,1)))<.5) q*=vec3(.55,.5,.5); } }
      else { vec4 i=texture2D(id,(c+.5)/n); if(i.r>.5*i.a&&i.b<.5*i.a){float l=dot(d,vec3(.35,.5,.15))*255.;int k=(i.g>.5*i.a?4:0)+(l<62.?0:l<98.?1:l<146.?2:3);vec3 o=tun[0];for(int j=0;j<8;j++)if(j==k)o=tun[j];gl_FragColor=vec4(o,1.);return;} q=q*1.03+.012; }
      vec3 e=floor(clamp(q,0.,1.)*31.+.5); gl_FragColor=vec4(texture2D(lut,vec2((e.b*32.+e.r+.5)/1024.,(e.g+.5)/32.)).rgb,1.);}` })); quad.frustumCulled = false; const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // which part of a figure is cloth: told from the bones, since the tunics and the skin are nearly the same colour
  const cloth = new T.MeshBasicMaterial({ vertexColors: true }), other = new T.MeshBasicMaterial({ color: "#0000ff" }), done = new WeakMap();
  function marks(g, who) { let l = done.get(g); if (l) return l; l = []; g.traverse((m) => { if (!m.isMesh) return; if (m.isSkinnedMesh && who < 2) { const G = m.geometry, n = G.attributes.position.count, c = new Float32Array(n * 3), bi = G.attributes.skinIndex, bw = G.attributes.skinWeight, nm = m.skeleton.bones.map((b) => (/hips|spine|chest|thigh|shoulder|root/i.test(b.name) ? 1 : 0)); for (let i = 0; i < n; i++) { let q = 0; for (let k = 0; k < 4; k++) q += nm[bi.getComponent(i, k)] * bw.getComponent(i, k); c[i * 3] = q > 0.5 ? 1 : 0; c[i * 3 + 1] = who; } G.setAttribute("color", new T.BufferAttribute(c, 3)); l.push([m, cloth]); } else l.push([m, other]); }); done.set(g, l); return l; }
  const shown = (g) => { for (let q = g; q; q = q.parent) if (!q.visible) return false; return true; };
  // how many screen points one 8-bit dot covers
  return { size(sw, sh) { const px = Math.max(4, Math.round(sh / 150)); w = Math.ceil(sw / px); h = Math.ceil(sh / px); u.n.value.set(w, h); ID.setSize(w * 2, h * 2); FG.setSize(w * 2, h * 2); WET.setSize(w, h); for (const q of [pic, bare]) if (q) q.dispose(); [pic, bare] = [0, 1].map(() => { const q = new T.FramebufferTexture(w * K, h * K); q.minFilter = q.magFilter = T.LinearFilter; return q; }); u.pic.value = pic; u.bare.value = bare; return [w * K, h * K]; },
    draw(scene, cam, shore) {
      const men = [...tunics(), ...plain()], seen = men.map((g) => !!g && shown(g)), auto = R.shadowMap.autoUpdate;
      // once without the figures and once with them: where the two agree, something stands in front of the figure
      R.setRenderTarget(null); R.shadowMap.autoUpdate = false; men.forEach((g, i) => { if (seen[i]) g.visible = false; }); R.render(scene, cam); R.copyFramebufferToTexture(new T.Vector2(), bare); men.forEach((g, i) => { if (seen[i]) g.visible = true; }); R.shadowMap.autoUpdate = auto;
      R.render(scene, cam); R.copyFramebufferToTexture(new T.Vector2(), pic);
      const clr = R.getClearColor(new T.Color()), al = R.getClearAlpha(); R.shadowMap.autoUpdate = false; R.setClearColor(0, 0); u.shore.value = shore ? 1 : 0;
      R.setRenderTarget(ID); R.clear(); R.autoClear = false; men.forEach((g, i) => { if (!seen[i]) return; const l = marks(g, i), was = l.map(([m, k]) => { const o = m.material; m.material = k; return o; }); R.render(g, cam); l.forEach(([m], j) => { m.material = was[j]; }); });
      if (shore) { const hid = []; for (const q of [W.bank, ...W.root.children.filter((q) => q !== W.bank && ((q.renderOrder < 9 && q.isMesh) || q.renderOrder >= 21 || q.isPoints))]) if (q.visible) { hid.push(q); q.visible = false; } const bg = scene.background; scene.background = null; R.setRenderTarget(FG); R.clear(); R.render(scene, cam); scene.background = bg; for (const q of hid) q.visible = true; R.setRenderTarget(WET); R.clear(); R.render(W.water, cam); }
      R.setRenderTarget(null); R.autoClear = true; R.setClearColor(clr, al); R.shadowMap.autoUpdate = auto; R.render(quad, flat);
    } };
} };
