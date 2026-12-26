// The storm that closes the gear run. Like the evening, it comes with the distance and never with the clock.
// Nothing here moves the camera, and there are no flashes: the thunder is far off, and all it lights is a slow glow in the cloud.
const Storm = (() => {
  const sat = (x) => Math.min(1, Math.max(0, x)), ease = (u) => u * u * (3 - 2 * u);
  const FROM = 160, FULL = 176, SEA = [[165, 176.5], [181, 193.5], [203.5, 214]];
  const CLOUD = "uniform float k,gl,hz,vh;uniform vec2 org,sz;void main(){vec2 w=org+(vu-.5)*sz,p=vec2(w.x*.10-cx*.075+t*.10,w.y*.42);float f=fbm(p+vec2(fbm(p*1.7-t*.03)*.9,0.)),up=(w.y-hz)/vh;float a=k*smoothstep(-.02,.24,up+(f-.5)*.22);vec3 c=mix(vec3(.10,.11,.17),vec3(.33,.34,.43),smoothstep(.25,.75,f));c=mix(c,vec3(.52,.36,.34),(1.-smoothstep(.02,.26,up))*.55);c+=vec3(.30,.32,.42)*gl*smoothstep(.35,.7,f);gl_FragColor=vec4(c*a*(e_k>=0.?1.:e_g().x),a);}";
  const RAIN = "uniform float k,sl,two,dr;uniform vec2 org,sz;float ly(vec2 p,float s,float v){p.x+=p.y*sl;vec2 q=vec2(p.x*s,p.y*.30*s*.5+t*v);float c=floor(q.x),r=h(vec2(c,3.));q.y+=r*17.;float o=step(.45,h(vec2(c,floor(q.y))));float y=fract(q.y);return o*smoothstep(.0,.06,y)*smoothstep(.34,.10,y)*smoothstep(.10,.03,abs(fract(q.x)-.5));}void main(){vec2 w=org+(vu-.5)*sz;float a=ly(w,5.5,2.6)*.34;if(two>.5)a+=ly(w+9.,9.,2.1)*.20;a*=k*dr;float v=.16*k;gl_FragColor=vec4(vec3(.74,.80,.90)*a+vec3(.10,.13,.22)*v*(e_k>=0.?1.:e_g().x),a+v);}";
  function build(W) {
    const { mat, quad } = Scene2D.kit, s = W.storm = { k: 0, g: 0, push: 0, u: 0, gl: 0, gt: 6, over: false, foam: 0 };
    s.cloud = quad(mat(CLOUD, { k: { value: 0 }, gl: { value: 0 }, hz: { value: 3 }, vh: { value: 8.8 }, org: { value: new THREE.Vector2() }, sz: { value: new THREE.Vector2() } }), 1, 1, 0, 0, 2.6, W.root);
    s.rain = quad(mat(RAIN, { k: { value: 0 }, sl: { value: .12 }, two: { value: 1 }, dr: { value: 1 }, org: { value: new THREE.Vector2() }, sz: { value: new THREE.Vector2() } }), 1, 1, 0, 0, 38, W.root); s.cloud.visible = s.rain.visible = false;
  }
  function update(W, t, dt, c) {
    const s = W.storm, to = s.over ? 0 : ease(sat(((c.px ?? c.x) - FROM) / (FULL - FROM))); s.k += Math.max(-.22 * dt, Math.min(.30 * dt, to - s.k)); const on = s.k > .004; s.cloud.visible = s.rain.visible = on; if (!on) { s.g = s.push = 0; return; }
    // a gust gives notice: the rain leans and the wind rises a full second before it pushes
    s.u = (s.u + dt) % 8.4; const u = s.u, lean = ease(sat((u - 4.6) / 1.0)) * (1 - ease(sat((u - 7.2) / 1.0))); s.g = lean * s.k; s.push = s.k > .5 ? ease(sat((u - 5.6) / .5)) * (1 - ease(sat((u - 7.2) / .6))) : 0;
    s.gt -= dt; if (s.gt < 0 && s.k > .4) { s.gt = 9 + Math.random() * 7; s.gl = 1; s.far = 1.1; } s.gl *= Math.exp(-.9 * dt); s.soft = (s.soft || 0) + (s.gl - (s.soft || 0)) * (1 - Math.exp(-2.2 * dt)); if (s.far > 0 && (s.far -= dt) <= 0 && W.hear) W.hear("thunder", c.x + 5, s.k);
    const q = s.cloud.material.uniforms, r = s.rain.material.uniforms; q.k.value = s.k; q.gl.value = s.soft * .5; q.hz.value = W.haze.position.y - .1; q.vh.value = c.h; r.k.value = ease(sat(s.k * 1.3 - .3)); r.sl.value = .12 + .30 * s.g; r.two.value = W.few || W.calm ? 0 : 1; r.dr.value = W.calm ? .45 : 1; for (const o of [s.cloud, s.rain]) { o.scale.set(c.w * 1.04, c.h * 1.04, 1); o.position.set(c.x, c.s, 0); o.material.uniforms.org.value.set(c.x, c.s); o.material.uniforms.sz.value.set(c.w * 1.04, c.h * 1.04); }
    // white water, blown straw, and the people on the jetty have gone in
    s.foam -= dt; if (s.foam < 0) { s.foam = .09 / (.2 + s.k); const [a, b] = SEA[Math.floor(Math.random() * 3)], x = a + Math.random() * (b - a); if (Math.abs(x - c.x) < c.w / 2 + 1) Scene2D.puff(W, x, .04, 2, { c: [.86, .92, .94], s: .15, w: 1.1, vx: 2.4, vy: 1.6 + 1.6 * s.k, g: 9, life: .7, a: .6 * s.k }); if (!W.calm && s.g > .25 && Math.random() < .5) { const i = W.puff.n % W.puff.a.length; Scene2D.puff(W, c.x - c.w * (.5 - Math.random() * .7), 1 + Math.random() * 7, 1, { c: [.66, .54, .34], s: .10, w: .2, vx: 0, vy: .6, g: .4, life: 1.6, a: .8 }); W.puff.a[i].vx = 7 + Math.random() * 3; } }
    if (s.k > .3) for (const f of W.folk) if (f.position.x > 190) f.visible = f.sh.visible = false;
  }
  const clear = (W) => { Object.assign(W.storm, { k: 0, g: 0, push: 0, over: false, gl: 0, u: 0, gt: 6, far: 0 }); W.storm.cloud.visible = W.storm.rain.visible = false; };
  return { build, update, clear };
})();
