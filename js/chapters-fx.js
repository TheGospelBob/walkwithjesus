// Living chapter select (Bobby, 2026-12-19: "Build it and push it" after the mockup video in project files
// chapter-select-alive/). Bobby's Walk with Jesus painting is drawn by one WebGL shader with the life added in:
// olive trees sway, clouds slide, warm rays and a golden haze on the right, blinks, a scarf in the breeze, the boy
// tilts his staff, the sign presses in like clay when the screen opens and a light sweeps its letters, and the light
// follows the player's clock (morning, golden afternoon, evening with two small oil lamps). A 2D canvas on top adds
// drifting olive leaves, dust motes and birds crossing the far hills (behind the trees and the sign).
// Both canvases live inside .ch-bg, so they ride the screen's slow drift exactly like the painting did.
// NO camera moves (Bobby gets motion sick): nothing here pans, zooms or shakes. Only runs while the screen is up.
// Masks come from tools in project files chapter-select-alive/src (render.py, tools/assets.py).
// Test the light: ?tod=morning | afternoon | evening.
(() => {
  const PW = 1920, PH = 1080, TAU = Math.PI * 2;
  const V = "?v=" + (window.WWJ_BUILD || "");
  const LEAF_PTS = [[911,440],[2,268],[205,301],[157,316],[37,302],[953,437],[228,464],[57,391],[156,246],[99,271],[51,340],[60,362],[11,398],[953,371],[172,323],[17,296],[22,411],[45,420],[165,242],[91,279],[205,366],[20,353],[17,379],[145,359],[1009,391],[951,299],[932,420],[915,433],[104,328],[79,337],[85,403],[1020,411],[230,464],[158,330],[72,264],[969,331],[39,289],[938,335],[156,248],[905,405],[869,391],[151,318],[187,370],[162,304],[183,430],[1000,370],[107,241],[978,320],[16,414],[172,349],[29,270],[908,395],[227,405],[894,379],[990,308],[870,395],[896,399],[88,319],[949,331],[916,421],[140,330],[167,417],[32,404],[977,311],[146,352],[913,446],[937,404],[171,313],[61,361],[100,426],[222,338],[175,274],[35,393],[894,455],[336,404],[1007,371],[961,351],[172,291],[113,310],[81,330],[31,465],[108,292],[43,326],[963,354],[56,285],[44,306],[931,436],[960,301],[31,249],[49,423],[37,302],[960,339],[192,371],[192,308],[1005,319],[222,456],[168,392],[10,376],[31,395],[47,434],[900,341],[923,434],[202,253],[919,382],[139,348],[4,253],[152,267],[138,324],[112,305],[9,416],[224,310],[28,399],[1019,374],[94,284],[132,259],[162,331],[867,357],[920,333],[889,388],[206,414],[135,239],[208,310],[219,384],[943,413],[199,252],[45,331],[1009,408],[198,400],[31,348],[190,295],[129,268],[1039,406],[943,437],[1005,406],[69,258],[113,380],[153,333],[90,386],[215,409],[185,306],[172,244],[1012,374],[938,397],[205,283],[79,372],[925,382],[899,418],[113,375],[124,234],[65,381],[146,308],[118,243],[873,421],[1045,409],[220,352],[908,350],[987,333],[127,266],[192,353],[111,237]];
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const eio = (u) => { u = Math.min(Math.max(u, 0), 1); return u * u * (3 - 2 * u); };
  const eoc = (u) => { u = Math.min(Math.max(u, 0), 1); return 1 - Math.pow(1 - u, 3); };
  const env = (t, a, b, fi, fo) => eio((t - a) / fi) * eio((b - t) / fo);
  const rnd = (a, b) => a + Math.random() * (b - a);

  const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const FS = `precision highp float;
uniform sampler2D uImg,uMask,uLet,uCloud;
uniform vec2 uA,uB;uniform float uBH,uT,uPress,uSweep,uStaff,uFlick,uHaze,uLamp,uRayK,uStar;uniform vec4 uBlink;uniform vec3 uG,uGa,uL,uHazeC,uTopC,uRayC;
const vec2 SZ=vec2(1920.,1080.);
vec3 img(vec2 p){return texture2D(uImg,clamp(p,vec2(.5),SZ-.5)/SZ).rgb;}
float gs(float x){return exp(-x*x);}
void blink(inout vec3 c,vec2 p,vec4 r,float a){
  if(a<=0.||p.x<r.x||p.x>=r.z+1.||p.y<r.y||p.y>=r.w+1.)return;
  float h=r.w-r.y,i=floor(p.y)-r.y;
  if(i<floor(h*a+.5))c=img(vec2(p.x,r.w+3.5))*.97*(1.-.1*i/h);
  float ly=r.y+floor(h*.78)+.5;
  if(a>.8&&abs(p.y-ly)<1.&&p.x>r.x+1.&&p.x<r.z)c=mix(c,vec3(.157,.125,.149),.95);
}
vec3 crv(vec3 c,vec3 g,vec3 ga,vec3 l){return clamp(pow(c,ga)*g+l,0.,1.);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uBH-gl_FragCoord.y)*uA+uB;
  vec3 m=texture2D(uMask,clamp(p,vec2(.5),SZ-.5)/SZ).rgb;
  float t=uT;vec2 d=vec2(0.);
  if(m.r>.002){float ph=p.x*.008+p.y*.004;
    d.x=m.r*(2.6*sin(6.2832*t/4.6+ph)+.9*sin(6.2832*t/1.9+p.y*.05+p.x*.02));
    d.y=m.r*.8*sin(6.2832*t/3.1+ph*1.7);}
  if(p.x>600.&&p.x<740.&&p.y>590.&&p.y<800.)d.x+=gs((p.x-668.)/22.)*gs((p.y-700.)/70.)*smoothstep(615.,700.,p.y)*2.2*sin(6.2832*t/2.6-p.y*.035);
  if(uStaff>0.&&p.x>770.&&p.x<860.&&p.y>555.&&p.y<795.)d.x+=gs((p.x-(818.-(p.y-640.)*.08))/13.)*smoothstep(560.,590.,p.y)*(1.-smoothstep(760.,790.,p.y))*(p.y-640.)/130.*3.4*uStaff;
  vec3 c=img(p-d);
  if(p.x>390.&&p.x<900.&&p.y>480.&&p.y<590.){
    blink(c,p,vec4(401.,494.,416.,518.),uBlink.x);blink(c,p,vec4(455.,494.,470.,518.),uBlink.x);
    blink(c,p,vec4(592.,549.,604.,567.),uBlink.y);blink(c,p,vec4(630.,549.,642.,567.),uBlink.y);
    blink(c,p,vec4(723.,563.,733.,577.),uBlink.z);blink(c,p,vec4(751.,563.,761.,577.),uBlink.z);
    blink(c,p,vec4(852.,558.,862.,571.),uBlink.w);blink(c,p,vec4(878.,558.,888.,571.),uBlink.w);}
  if(p.y<520.&&p.x<1150.&&m.g>.002){
    float r=texture2D(uCloud,vec2(fract((p.x-t*8.5)/1650.),p.y/520.)).r,g=texture2D(uCloud,vec2(fract((p.x-t*6.5)/1650.),p.y/520.)).g;
    float A=max(r,g)*m.g*(1.-smoothstep(860.,1130.,p.x))*.62;c=mix(c,vec3(.992,.98,.973),A);}
  if(p.x>180.&&p.x<870.&&p.y>15.&&p.y<425.){
    if(uSweep>-999.){float L=texture2D(uLet,p/SZ).r;
      if(L>0.){float b=gs((((p.x-240.)+(p.y-60.)*.45)-uSweep)/42.);c+=L*b*.55*(vec3(1.,.973,.922)-c*.35);}}
    if(uPress>.002){float k=uPress,s=1.+.045*k;vec2 ce=vec2(520.,215.);
      vec2 q=(p-ce-vec2(0.,-4.*k))/s+ce;float aw=texture2D(uMask,q/SZ).b;
      vec2 so=vec2(0.,8.+14.*k);float sh=(texture2D(uMask,(q-so)/SZ).b+texture2D(uMask,(q-so+vec2(10.,8.))/SZ).b+texture2D(uMask,(q-so-vec2(10.,-8.))/SZ).b)/3.*.35*k;
      c*=1.-sh*.8;c=mix(c,min(img(q)*(1.+.07*k),1.),aw);}}
  c=crv(c,uG,uGa,uL);c=mix(c,uHazeC,uHaze);c+=clamp(1.-p.y/650.,0.,1.)*uTopC;
  if(uStar>0.&&m.g>.05&&p.y<480.){
    vec2 cell=floor(p/5.);float h=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
    if(h>.985){vec2 f=fract(p/5.)-.5;float tw=.6+.4*sin(t*(1.+h*3.)+h*40.);c+=uStar*m.g*tw*smoothstep(.35,0.,length(f))*vec3(.9,.93,1.);}
    vec2 mv=p-vec2(880.,78.);float md=length(mv);
    c=mix(c,vec3(1.,.98,.9),uStar*m.g*smoothstep(25.,23.,md));c+=uStar*m.g*exp(-md*md/9000.)*vec3(.25,.28,.35);}
  if(uLamp>0.){vec2 l1=p-vec2(946.,594.),l2=p-vec2(150.,674.);
    c+=(exp(-dot(l1,l1)/4608.)+exp(-dot(l2,l2)/4608.))*uLamp*uFlick*vec3(1.,.588,.235)*.6;}
  if(p.x>680.&&uRayK>0.){
    vec2 o=p-vec2(2250.,-300.);float a=atan(o.y,o.x),rr=length(o);
    float I=pow(.5+.5*sin(a*23.+t*.21),6.)*.9+pow(.5+.5*sin(a*37.-t*.15+1.3),8.)*.7+pow(.5+.5*sin(a*11.+t*.09+2.1),4.)*.5;
    I*=smoothstep(680.,1160.,p.x)*(.55+.45*(1.-smoothstep(600.,1500.,rr)))*(.85+.15*sin(t*.7));
    c+=I*uRayK*(uRayC-c*.55);}
  gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;

  let host = null, glc = null, gl = null, prog = null, U = {}, ov = null, ctx = null, occ = null, ready = false;
  let raf = 0, running = false, t0 = 0, tOpen = 0, cw = 0, ch = 0, sc = 1, ox = 0, oy = 0, rG = 1, rO = 1;
  const sched = { blink: [0, 0, 0, 0], staff: 0, flock: null, nextFlock: 0, leaves: [], nextLeaf: 0, tod: { m: 0, d: 0 }, todT: { m: 0, d: 0 } };

  function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.decoding = "async"; i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
  function tex(i, unit) {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  async function init(el) {
    host = el;
    glc = document.createElement("canvas"); glc.className = "ch-fx";
    ov = document.createElement("canvas"); ov.className = "ch-fx ch-fx-top";
    gl = glc.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false, powerPreference: "low-power" });
    if (!gl) return;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    for (const n of ["uImg", "uMask", "uLet", "uCloud", "uA", "uB", "uBH", "uT", "uPress", "uSweep", "uStaff", "uFlick", "uBlink", "uHaze", "uLamp", "uRayK", "uStar", "uG", "uGa", "uL", "uHazeC", "uTopC", "uRayC"]) U[n] = gl.getUniformLocation(prog, n);
    const [im, mk, lt, cl, oc] = await Promise.all(["data/chapters/walk-with-jesus.webp?v=1", "data/chapters/fx-masks.png" + V, "data/chapters/fx-letters.png" + V,
      "data/chapters/fx-clouds.png" + V, "data/chapters/fx-occluder.png" + V].map(loadImg));
    [im, mk, lt, cl].forEach((i, k) => tex(i, k));
    gl.uniform1i(U.uImg, 0); gl.uniform1i(U.uMask, 1); gl.uniform1i(U.uLet, 2); gl.uniform1i(U.uCloud, 3);
    occ = oc; ctx = ov.getContext("2d");
    glc.addEventListener("webglcontextlost", (e) => { e.preventDefault(); ready = false; glc.remove(); ov.remove(); });
    host.appendChild(glc); host.appendChild(ov);
    ready = true; resize(); readClock(true);
    if (running) loop();
  }
  function resize() {
    if (!ready) return;
    cw = host.clientWidth; ch = host.clientHeight; if (!cw || !ch) return;
    sc = Math.max(cw / PW, ch / PH); ox = (cw - PW * sc) / 2; oy = 0;          // cover, centre top (as the CSS background)
    const dpr = window.devicePixelRatio || 1;
    rG = Math.min(dpr, 1.5, 2200 / cw); rO = Math.min(dpr, 1.5);
    glc.width = Math.round(cw * rG); glc.height = Math.round(ch * rG); ov.width = Math.round(cw * rO); ov.height = Math.round(ch * rO);
    gl.viewport(0, 0, glc.width, glc.height);
    const k = glc.width / cw;   // backing px per css px
    gl.uniform2f(U.uA, 1 / (k * sc), 1 / (k * sc)); gl.uniform2f(U.uB, -ox / sc, -oy / sc); gl.uniform1f(U.uBH, glc.height);
  }
  // time of day (morning / afternoon / evening with lamps) is built but switched off: always afternoon
  // looks: g/ga/l = per-channel gain, gamma, lift; haze; top = warm/cool tint at the top; lamp; rays; star (stars + moon); dark = leaves; motes
  const LOOKS = {
    morning:   { g: [.93, 1.03, 1.10], ga: [.97, .92, .90], l: [0, .024, .039], hc: [.925, .965, 1], h: .12, top: [0, 0, 0], lamp: 0, rc: [1, .95, .86], rk: .22, star: 0, dark: 0, motes: .8 },
    afternoon: { g: [1, 1, 1], ga: [1, 1, 1], l: [0, 0, 0], hc: [1, 1, 1], h: 0, top: [0, 0, 0], lamp: 0, rc: [1, .843, .588], rk: .3, star: 0, dark: 0, motes: 1 },
    golden:    { g: [1.07, .97, .80], ga: [.95, 1.0, 1.12], l: [.02, .005, 0], hc: [1, .82, .55], h: .07, top: [.06, .025, 0], lamp: 0, rc: [1, .74, .40], rk: .48, star: 0, dark: .05, motes: 1.2 },
    evening:   { g: [.98, .90, .82], ga: [1.04, 1.07, 1.10], l: [0, 0, .012], hc: [1, 1, 1], h: 0, top: [.03, .014, .027], lamp: 1, rc: [1, .667, .47], rk: .12, star: 0, dark: .2, motes: .5 },
    night:     { g: [.40, .50, .74], ga: [1.25, 1.18, 1.04], l: [0, .01, .045], hc: [1, 1, 1], h: 0, top: [0, .01, .05], lamp: 1.4, rc: [.7, .8, 1], rk: 0, star: 1, dark: .6, motes: 0 },
  };
  let look = { ...LOOKS.afternoon }, lookT = LOOKS.afternoon;
  function readClock(snap) {
    const q = (location.search.match(/[?&]tod=(\w+)/) || [])[1];
    // time of day is built but switched OFF on the live site (Bobby, 2026-12-19): always afternoon unless ?tod= previews a look
    lookT = LOOKS[q] || LOOKS.afternoon;
    if (snap) look = JSON.parse(JSON.stringify(lookT));
  }
  setInterval(() => { if (running) readClock(false); }, 60000);

  function blinkAmt(u) { return u < 0 || u >= .24 ? 0 : u < .07 ? u / .07 : u < .13 ? 1 : Math.max(0, 1 - (u - .13) / .11); }
  const FLOCKS = [
    { p0: [1050, 458], p1: [470, 424], offs: [[0, 0], [26, -9], [50, 5], [15, 13]], sc: .85, d: 6.6 },
    { p0: [1060, 440], p1: [520, 400], offs: [[0, 0], [22, 8]], sc: .85, d: 6.5 },
    { p0: [-30, 175], p1: [300, 118], offs: [[0, 0], [24, -8]], sc: 1, d: 7 },
  ];
  const motes = Array.from({ length: 95 }, () => ({ x: rnd(620, 1920), y: rnd(0, 1080), vx: rnd(3, 9), vy: rnd(-9, -3), a: rnd(4, 10), p: rnd(4, 9), ph: rnd(0, 6.3), s: [1, 1.6, 1.6, 2.4, 2.4][Math.floor(Math.random() * 5)], tw: rnd(.6, 1.6) }));
  const moteSpr = (() => { const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d");
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, "rgba(255,215,150,1)"); g.addColorStop(.35, "rgba(255,215,150,.45)"); g.addColorStop(1, "rgba(255,215,150,0)");
    x.fillStyle = g; x.fillRect(0, 0, 32, 32); return c; })();
  function rayI(x, y, t) {
    const a = Math.atan2(y + 300, x - 2250), r = Math.hypot(y + 300, x - 2250);
    const s = (v) => .5 + .5 * Math.sin(v);
    let I = Math.pow(s(a * 23 + t * .21), 6) * .9 + Math.pow(s(a * 37 - t * .15 + 1.3), 8) * .7 + Math.pow(s(a * 11 + t * .09 + 2.1), 4) * .5;
    const sm = (e0, e1, v) => { const u = Math.min(Math.max((v - e0) / (e1 - e0), 0), 1); return u * u * (3 - 2 * u); };
    return I * sm(680, 1160, x) * (.55 + .45 * (1 - sm(600, 1500, r)));
  }

  function frame(now) {
    const t = (now - t0) / 1000, to = (now - tOpen) / 1000;
    // events
    for (let i = 0; i < 4; i++) if (t > sched.blink[i] + .3) sched.blink[i] = t + rnd(3, 7.5);
    if (t > sched.staff + 3.2) sched.staff = t + rnd(12, 20);
    const staff = env(t, sched.staff, sched.staff + 3.2, .8, .9);
    if (!sched.flock && t > sched.nextFlock) { sched.flock = { f: FLOCKS[Math.random() < .7 ? Math.floor(Math.random() * 2) : 2], s: t }; }
    if (sched.flock && t > sched.flock.s + sched.flock.f.d) { sched.flock = null; sched.nextFlock = t + rnd(16, 28); }
    const k = to < 1.5 ? 1 - eoc((to - .15) / 1.35) : 0;
    let sweep = -1e4; const su = to - 2; if (su > 0) { const u = (su % 7) / 1.5; if (u <= 1) sweep = -120 + eio(u) * 820; }
    const kk = 1 / 30;
    for (const n in look) { if (Array.isArray(look[n])) look[n] = look[n].map((v, i) => v + (lookT[n][i] - v) * kk); else look[n] += (lookT[n] - look[n]) * kk; }
    const du = look.lamp, flick = 1 + .08 * Math.sin(t * 9.1) + .05 * Math.sin(t * 15.7);
    // painting
    gl.uniform1f(U.uT, t % 3600); gl.uniform1f(U.uPress, k); gl.uniform1f(U.uSweep, sweep); gl.uniform1f(U.uStaff, staff);
    gl.uniform1f(U.uFlick, flick);
    gl.uniform3fv(U.uG, look.g); gl.uniform3fv(U.uGa, look.ga); gl.uniform3fv(U.uL, look.l); gl.uniform3fv(U.uHazeC, look.hc); gl.uniform3fv(U.uTopC, look.top); gl.uniform3fv(U.uRayC, look.rc);
    gl.uniform1f(U.uHaze, look.h); gl.uniform1f(U.uLamp, look.lamp); gl.uniform1f(U.uRayK, look.rk); gl.uniform1f(U.uStar, look.star);
    const b = sched.blink.map((s) => blinkAmt(t - s)); gl.uniform4f(U.uBlink, b[0], b[1], b[2], b[3]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // overlay, in painting pixels
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ov.width, ov.height);
    ctx.setTransform(sc * rO, 0, 0, sc * rO, ox * rO, oy * rO);
    if (sched.flock) {
      const { f, s } = sched.flock, u = (t - s) / f.d, bx = f.p0[0] + (f.p1[0] - f.p0[0]) * u, by = f.p0[1] + (f.p1[1] - f.p0[1]) * u;
      ctx.strokeStyle = "rgba(60,56,62,.85)"; ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.lineCap = "round";
      f.offs.forEach(([dx, dy], i) => {
        const ph = i * 1.7, x = bx + dx * f.sc, y = by + dy * f.sc + 3 * Math.sin(t * 1.3 + ph);
        const flap = Math.sin(TAU * 3 * t + ph), glide = Math.sin(t * .9 + ph) > .3, ang = (18 + (glide ? 6 : 26) * flap) * Math.PI / 180;
        const L = 10 * f.sc, wy = -L * Math.sin(ang);
        ctx.beginPath(); ctx.moveTo(x - L * Math.cos(ang), y + wy); ctx.lineTo(x - L * .45, y + wy * .35 - 1.5); ctx.lineTo(x, y + 1);
        ctx.lineTo(x + L * .45, y + wy * .35 - 1.5); ctx.lineTo(x + L * Math.cos(ang), y + wy); ctx.stroke();
      });
      ctx.globalCompositeOperation = "destination-out"; ctx.drawImage(occ, 0, 0, PW, PH); ctx.globalCompositeOperation = "source-over";
    }
    // drifting olive leaves
    if (t > sched.nextLeaf) {
      const [x, y] = LEAF_PTS[Math.floor(Math.random() * LEAF_PTS.length)];
      sched.leaves.push({ t0: t, x, y, vx: rnd(10, 24), vy: rnd(24, 36), amp: rnd(8, 16), per: rnd(2, 3.2), th: rnd(0, 180), om: rnd(-50, 50), fl: rnd(1.6, 3), life: rnd(6, 9), ph: rnd(0, 6.28) });
      sched.nextLeaf = t + rnd(.4, .8);
    }
    sched.leaves = sched.leaves.filter((L) => t - L.t0 <= L.life);
    const dk = 1 - .6 * look.dark;
    for (const L of sched.leaves) {
      const u = t - L.t0;
      const x = L.x + L.vx * u + L.amp * Math.sin(TAU * u / L.per + L.ph), y = L.y + L.vy * u + 4 * Math.sin(TAU * u / L.per * 2 + L.ph);
      const fl = Math.cos(u * L.fl + L.ph), ang = (L.th + L.om * u + 20 * Math.sin(TAU * u / L.per)) * Math.PI / 180;
      ctx.globalAlpha = Math.min(u / .5, 1) * Math.min((L.life - u) / 1.2, 1);
      const c = fl < 0 ? [150, 168, 140] : [106, 128, 92];
      ctx.fillStyle = `rgb(${c[0] * dk | 0},${c[1] * dk | 0},${c[2] * dk | 0})`; ctx.strokeStyle = `rgb(${72 * dk | 0},${86 * dk | 0},${58 * dk | 0})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(x, y, 11, 1.2 + 3.2 * Math.abs(fl), ang, 0, TAU); ctx.fill(); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // evening: two small clay oil lamps on the walls
    if (du > .01) {
      ctx.globalAlpha = Math.min(1, du);
      for (const [x, y] of [[946, 606], [150, 686]]) {
        const fh = 9 * flick;
        ctx.fillStyle = "rgb(150,88,48)"; ctx.beginPath(); ctx.ellipse(x, y + 4, 15, 7, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x - 13, y, 5, 3, -20 * Math.PI / 180, 0, TAU); ctx.fill();
        ctx.fillStyle = "rgb(185,120,70)"; ctx.beginPath(); ctx.ellipse(x, y + 1, 12, 4, 0, Math.PI, TAU); ctx.fill();
        ctx.fillStyle = "rgb(255,170,60)"; ctx.beginPath(); ctx.ellipse(x - 15, y - 4 - fh * .5, 3.2, fh * .6, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = "rgb(255,245,200)"; ctx.beginPath(); ctx.ellipse(x - 15, y - 4 - fh * .35, 1.6, fh * .35, 0, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // dust in the golden haze
    ctx.globalCompositeOperation = "lighter";
    for (const m of motes) {
      const x = ((m.x + m.vx * t + m.a * Math.sin(TAU * t / m.p + m.ph) - 620) % 1300 + 1300) % 1300 + 620;
      const y = ((m.y + m.vy * t + .5 * m.a * Math.cos(TAU * t / m.p + m.ph)) % 1080 + 1080) % 1080;
      const br = (.45 + .55 * (.5 + .5 * Math.sin(t * m.tw * 2 + m.ph))) * (.45 + .9 * rayI(x, y, t)) * look.motes;
      ctx.globalAlpha = Math.min(1, br * .9); const r = m.s * 3.2; ctx.drawImage(moteSpr, x - r, y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  }
  function loop() {
    cancelAnimationFrame(raf);
    const step = (now) => { if (!running || !ready) return; frame(now); if (!reduce) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }
  window.ChapterFX = {
    // the screen is showing (fresh = the sign presses in again)
    open(el, fresh) {
      if (!host && el) init(el).catch((e) => { try { console.warn("chapter fx off:", e); } catch (_) { /* */ } if (glc) glc.remove(); if (ov) ov.remove(); ready = false; });
      const now = performance.now(); if (!t0) { t0 = now; sched.nextFlock = 9; sched.staff = 6; }
      if (fresh !== false) tOpen = now;
      running = true; readClock(false); if (ready) { resize(); loop(); }
    },
    replay() { tOpen = performance.now(); },
    close() { running = false; cancelAnimationFrame(raf); },
  };
  window.addEventListener("resize", () => { if (running) resize(); });
})();
