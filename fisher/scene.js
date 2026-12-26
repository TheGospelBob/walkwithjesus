// Everything you see: the painted backdrop brought to life, the far bank, the water, the rendered level,
// and the moving pieces. All pictures share one camera angle (looking 17 degrees down), so they line up.
const Scene2D = (() => {
  const PITCH = LEVEL.pitch * Math.PI / 180, C = Math.cos(PITCH), S = Math.sin(PITCH), T = THREE, U = { t: { value: 0 }, cx: { value: 0 }, cs: { value: 0 }, e_k: { value: 0 }, e_res: { value: new THREE.Vector2(1, 1) }, e_v: { value: new THREE.Vector2(15, 8) }, e_l: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) }, e_n: { value: 1 }, pl: { value: new THREE.Vector3(-99, 0, 0) } };
  // evening: e_k goes from 0 (afternoon) to 1 (dusk). Each layer takes the light of its place on the screen, and lit lamps hold the dark back
  const DUSK = `uniform float e_k;uniform vec2 e_res,e_v;uniform vec3 e_l[4];uniform int e_n;vec3 e_g(){if(e_k<=0.)return vec3(1.);float a=smoothstep(0.,.5,e_k),b=smoothstep(.36,1.,e_k);if(b<=0.)return mix(vec3(1.),vec3(1.,.87,.70),a);vec2 q=gl_FragCoord.xy/e_res;
    vec3 c=mix(vec3(.44,.43,.64),vec3(.64,.49,.61),smoothstep(0.,.55,q.y));c=mix(c,vec3(1.,.62,.49),smoothstep(.50,.74,q.y)*(.55+.45*q.x));c=mix(c,vec3(.29,.30,.55),smoothstep(.74,1.05,q.y));c=mix(vec3(1.),mix(vec3(1.,.87,.70),c,b),a);
    float o=0.;for(int i=0;i<e_n;i++){vec2 d=((q-.5)*e_v-e_l[i].xy)*vec2(1.,1.15);o=max(o,e_l[i].z*exp(-dot(d,d)*.10));}return mix(c,vec3(1.,.93,.78),o*.95*b);}`;
  // the same light for the live figures and the dust
  const st3 = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function light(x, s, view) { const k = U.e_k.value, m = (p, q, u) => p.map((v, i) => v + (q[i] - v) * u); if (k <= 0) return [1, 1, 1]; const fx = (x - view.x) / view.w + .5, fy = (s - view.s) / view.h + .5, a = st3(0, .5, k), b = st3(.36, 1, k); let c = m([.44, .43, .64], [.64, .49, .61], st3(0, .55, fy)); c = m(c, [1, .62, .49], st3(.5, .74, fy) * (.55 + .45 * fx)); c = m(c, [.29, .30, .55], st3(.74, 1.05, fy)); c = m([1, 1, 1], m([1, .87, .70], c, b), a); let o = 0; for (const l of U.e_l.value) { const dx = x - view.x - l.x, dy = (s - view.s - l.y) * 1.15; o = Math.max(o, l.z * Math.exp(-(dx * dx + dy * dy) * .10)); } return m(c, [1, .93, .78], o * .95 * b); }
  const NOISE = `float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){return n(p)*.5+n(p*2.1+7.)*.27+n(p*4.3+3.)*.15+n(p*8.7)*.08;}`;
  const VERT = "varying vec2 vu;varying vec2 w;void main(){vu=uv;vec4 q=vec4(position,1.);w=q.xy;gl_Position=projectionMatrix*modelViewMatrix*q;}";
  const mat = (frag, uniforms, add) => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: "precision highp float;varying vec2 vu;varying vec2 w;uniform float t,cx,cs;" + NOISE + DUSK + (add || frag.includes("e_g()") ? frag : frag.replace(/}\s*$/, "if(gl_FragColor.a>.004)gl_FragColor.rgb*=e_g();}")), uniforms: Object.assign({}, U, uniforms), transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: add ? T.OneFactor : T.OneMinusSrcAlphaFactor });
  const loader = new T.TextureLoader(), jobs = []; let aniso = 4;
  function tex(file, pre = true, list = jobs) { let ok; list.push(new Promise((y, n) => { ok = loader.load("art/" + file + (window.VER || ""), y, undefined, n); })); ok.premultiplyAlpha = pre; ok.colorSpace = T.NoColorSpace; ok.anisotropy = aniso; ok.wrapS = ok.wrapT = T.ClampToEdgeWrapping; return ok; }
  function quad(m, W, H, x, s, ro, parent) { const q = new T.Mesh(new T.PlaneGeometry(1, 1), m); q.scale.set(W, H, 1); q.position.set(x, s, 0); q.renderOrder = ro; q.frustumCulled = false; parent.add(q); return q; }
  const PIC = "uniform sampler2D map;uniform float op,lit,blur;void main(){vec4 c=texture2D(map,vu,blur);c.rgb*=lit;gl_FragColor=c*op;}";

  // one length of rope repeated without a gap where the picture ends
  const ROPE = "uniform sampler2D map;uniform float op,lit,blur;void main(){vec4 c=textureGrad(map,vec2(vu.x,fract(vu.y)*.93+.035),dFdx(vu),dFdy(vu));c.rgb*=lit;gl_FragColor=c*op;}";

  const BACK = `uniform sampler2D map,mask;uniform float pan;const vec2 R=vec2(3640.,1024.);
  float box(vec2 q,vec4 b,float f){vec2 a=smoothstep(b.xy-f,b.xy+f,q)*(1.-smoothstep(b.zw-f,b.zw+f,q));return a.x*a.y;}
  vec2 uvp(vec2 q){return vec2(q.x/R.x,1.-q.y/R.y);}
  void main(){
    vec2 q=vec2(vu.x,1.-vu.y)*R; float dep=clamp((q.y-365.)/660.,0.,1.); q.x+=pan*46.*dep*dep; vec2 q0=q; vec3 m=texture2D(mask,uvp(q)).rgb;
    q.x+=m.g*(sin(t*1.25+q.x*.011+q.y*.017)*2.6+sin(t*2.7+q.x*.05)*.7); q.y+=m.g*sin(t*1.6+q.x*.03)*.8;                    // leaves
    float bt=box(q,vec4(3035.,300.,3490.,812.),46.); q.y+=bt*sin(t*.85)*2.6; q.x+=bt*sin(t*.62)*(760.-q.y)*.007;             // the moored boat rides the swell
    float b2=box(q,vec4(2490.,600.,2680.,672.),14.); q.y+=b2*sin(t*1.05+2.)*1.8;
    float sea=m.r*step(1590.,q.x), run=m.r*step(q.x,1000.);
    q.x+=sea*(sin(q.y*.42/(.35+dep*1.6)+t*1.7+n(q*.02)*5.)*1.6+sin(q.y*.17-t*1.1+q.x*.01)*1.8)*(.35+1.3*dep); q.y+=sea*sin(q.x*.03+t*1.3+q.y*.08)*1.1*dep;
    vec3 c=texture2D(map,uvp(q),.25).rgb;
    float fall=max(max(box(q0,vec4(668.,372.,728.,436.),5.),box(q0,vec4(684.,520.,744.,576.),5.)),box(q0,vec4(730.,640.,818.,742.),6.));
    if(run>.02){ float sp=mix(.55,1.25,fall),A=mix(17.,30.,fall),a=fract(t*sp),b=fract(a+.5),k=abs(1.-2.*a); vec2 d=normalize(vec2(mix(.32,0.,fall),1.)); vec2 qa=q-d*A*(a-.5),qb=q-d*A*(b-.5); vec3 ca=texture2D(map,uvp(qa)).rgb,cb=texture2D(map,uvp(qb)).rgb; ca=mix(c,ca,texture2D(mask,uvp(qa)).r); cb=mix(c,cb,texture2D(mask,uvp(qb)).r); c=mix(c,mix(ca,cb,k),min(1.,run*1.2));
      float st=n(vec2(q0.x*.28,q0.y*.035-t*4.6))*n(vec2(q0.x*.11+4.,q0.y*.05-t*5.4)); c+=run*fall*smoothstep(.28,.62,st)*vec3(.34,.38,.38);
      float foam=box(q0,vec4(715.,722.,835.,770.),14.)+box(q0,vec4(660.,428.,735.,452.),8.)+box(q0,vec4(680.,570.,750.,590.),7.); c+=run*foam*smoothstep(.5,.75,n(vec2(q0.x*.13,q0.y*.16-t*2.6)+sin(t)*.3))*.28; }
    // light on the sea: long soft glints, and a bright track under the sun
    float gx=exp(-pow((q0.x-3060.)/300.,2.)),far=1.-dep; float g=n(vec2(q0.x*.035/(.3+dep),q0.y*.5/(.3+dep*1.4)-t*.55))*n(vec2(q0.x*.06/(.3+dep)+t*.5,q0.y*.62/(.3+dep*1.4)+9.)); c+=sea*(smoothstep(.36,.6,g)*(.10+.42*gx*far)*vec3(1.,.93,.78));
    float dots=step(.986,h(floor(q0/vec2(7.,3.5))))*pow(.5+.5*sin(t*2.4+h(floor(q0/vec2(7.,3.5))+3.)*40.),6.); c+=sea*dots*gx*far*.55*vec3(1.,.95,.8);
    // slow clouds, only in open sky
    float cl=fbm(vec2(q0.x*.0021-t*.011,q0.y*.0085+2.)); cl=smoothstep(.5,.78,cl)*m.b*smoothstep(0.,60.,q0.y+30.)*(1.-smoothstep(150.,330.,q0.y)); c=mix(c,vec3(1.,.965,.9),cl*.62);
    float sun=exp(-length((q0-vec2(3010.,330.))/vec2(760.,330.))*1.9); c+=vec3(1.,.72,.38)*sun*.17;
    // cooking smoke over the houses
    vec2 sb[3]=vec2[3](vec2(1118.,388.),vec2(1160.,244.),vec2(262.,506.));for(int i=0;i<3;i++){vec2 p=vec2(q0.x-sb[i].x,(sb[i].y-q0.y)/190.);if(p.y>0.&&p.y<1.&&abs(p.x-12.)<75.){float o=float(i)*2.1,mid=p.y*(22.+16.*sin(p.y*5.-t*.45+o)),wd=7.+34.*p.y;float a=smoothstep(wd,0.,abs(p.x-mid))*(1.-p.y)*smoothstep(0.,.07,p.y)*(.35+.8*n(vec2(p.x*.05+o,p.y*6.-t*.42)));c=mix(c,vec3(.97,.94,.89),a*.55);}}
    c*=e_g();
    if(e_k>.2){vec4 wn[9]=vec4[9](vec4(339.,614.,13.,19.),vec4(1065.,289.,6.,12.),vec4(1210.,289.,9.,12.),vec4(1015.,467.,8.,15.),vec4(1176.,463.,10.,13.),vec4(2032.,513.,8.,13.),vec4(3433.,312.,5.,11.),vec4(3482.,312.,5.,10.),vec4(3007.,469.,7.,9.));
      for(int i=0;i<9;i++){vec4 z=wn[i];float on=smoothstep(.40+.045*float(i%5),.52+.045*float(i%5),e_k)*(.94+.06*sin(t*2.3+float(i)*4.));vec2 d=q0-z.xy;if(abs(d.x)<140.&&abs(d.y)<140.)c+=on*vec3(1.,.50,.18)*exp(-length(d)/30.)*.42;c=mix(c,vec3(1.,.78,.40),on*box(q0,vec4(z.xy-z.zw,z.xy+z.zw),1.6)*.94);}
      float down=smoothstep(.25,1.,e_k);vec2 sp=vec2(2860.,mix(236.,372.,down));float sd=length(q0-sp),sky=smoothstep(.2,.8,m.b);c+=sky*smoothstep(.2,.5,e_k)*(vec3(1.,.42,.15)*exp(-sd/150.)*.62+vec3(1.,.80,.45)*smoothstep(27.,23.,sd));
      float tr=exp(-pow((q0.x-2860.)/(70.+190.*dep),2.));c+=sea*smoothstep(.3,.7,e_k)*tr*smoothstep(.34,.6,g*1.25)*vec3(1.,.52,.22)*.75;
      vec2 sq=q0/17.,si=floor(sq);float sr=h(si+4.);c+=sky*smoothstep(.72,1.,e_k)*step(.972,sr)*smoothstep(.13,.02,length(fract(sq)-.5-.5*(vec2(h(si+1.),h(si+2.))-.5)))*(.65+.35*sin(t*(.8+sr*2.)+sr*90.))*(1.-smoothstep(60.,250.,q0.y))*vec3(1.,.96,.86)*.9;}
    gl_FragColor=vec4(c,1.);
  }`;
  const HAZE = "void main(){float k=smoothstep(0.,.45,vu.y)*(1.-smoothstep(.5,1.,vu.y));float a=k*.27+.03;gl_FragColor=vec4(vec3(.99,.88,.70)*a,a);}";
  const BANK = `uniform sampler2D map;uniform vec2 sz;void main(){vec2 u=vu;vec4 c0=texture2D(map,u);float hgt=clamp((vu.y*sz.y-1.1)/6.,0.,1.);u.x+=sin(t*1.1+w.x*9.+cx*.0)*.0016*hgt*smoothstep(.55,.62,hgt);vec4 c=texture2D(map,u,.4);
    c.rgb=mix(c.rgb,vec3(.95,.84,.66)*c.a,  .12);
    float up=0.;for(int i=1;i<4;i++)up=max(up,texture2D(map,vu+vec2(sin(t*.9+vu.x*90.)*.002,float(i)*.045/sz.y*(1.+.5*sin(t*1.2+vu.x*60.)))).a*(1.-float(i)*.24));
    float f=(1.-c.a)*up*step(vu.y*sz.y-.30,1.9)*.8;gl_FragColor=c+vec4(vec3(.93,.97,.94)*f,f)*(1.-c.a);}`;
  const WATER = `uniform vec2 org,sz;void main(){vec2 p=org+(vu-.5)*sz;float yb=p.y/.2924;vec2 q=vec2(p.x+cx*.0,yb);float far=clamp((p.y+2.)/4.5,0.,1.);
    float a=n(vec2(q.x*.55+t*.16,q.y*1.5-t*.30)),b=n(vec2(q.x*.9-t*.22+5.,q.y*2.3+t*.24)),r=a*.6+b*.4;
    vec3 c=mix(vec3(.19,.40,.45),vec3(.42,.64,.67),far*.85);c=mix(c,vec3(.29,.52,.57),smoothstep(.45,.62,r)*.55);c=mix(c,vec3(.15,.35,.40),smoothstep(.46,.30,r)*.5);
    float l=1.-abs(2.*n(vec2(q.x*.8+t*.2,q.y*2.6-t*.36))-1.);l*=smoothstep(.42,.7,n(q*vec2(.35,.7)+t*.12));c+=smoothstep(.86,.99,l)*vec3(.42,.46,.42)*.62;
    float s=smoothstep(.66,.8,n(vec2(q.x*1.7-t*.35,q.y*6.+t*.4))*n(vec2(q.x*.5,q.y*1.4-t*.2))*1.7);c+=s*vec3(1.,.86,.62)*.30*(.4+far);
    gl_FragColor=vec4(c,1.);}`;
  const STRIP = `uniform sampler2D map,data;uniform float x0;uniform vec3 pl;void main(){vec2 u=vu;float s=vu.y*15.4-1.6,x=x0+vu.x*16.;float g=texture2D(data,vu,2.6).g;
    float amp=g*(.012+.030*smoothstep(4.,8.,s));u.x+=amp*(sin(t*1.35+x*.7+s*.9)+.35*sin(t*3.1+x*2.3))/16.;vec2 pd=vec2(x-pl.x,(s-pl.y-.25)*1.5);u.x-=g*pl.z*.16*exp(-dot(pd,pd)*1.1)/16.;vec4 c=texture2D(map,u);
    vec4 d=texture2D(data,vu+vec2(sin(t*.9+s*14.)*.0009,sin(t*1.1+x*3.)*.0012));float wet=1.-c.a,k=d.r*d.a;float wv=n(vec2(x*2.6,s*9.)+t*.35);
    float e=k+.10*sin(t*1.15+x*1.7)+(wv-.5)*.16;float edge=smoothstep(.40,.46,e),line=smoothstep(.235,.265,e)*(1.-smoothstep(.29,.33,e))*smoothstep(.35,.6,n(vec2(x*1.3,t*.2+s*3.)));
    float dark=smoothstep(.05,.6,k)*.42,f=clamp(edge*.82+line*.6,0.,.9)*step(.02,k);vec4 o=vec4(vec3(.05,.17,.20)*dark,dark);o=o*(1.-f)+vec4(vec3(.93,.97,.94)*f,f);gl_FragColor=c+o*wet;}`;
  const GLOW = "uniform float op;uniform vec3 col;void main(){float d=length(vu-.5)*2.;float a=pow(max(0.,1.-d),2.2)*op;gl_FragColor=vec4(col*a,0.);}";
  const BLOB = "uniform float op;void main(){float d=length(vu-.5)*2.;float a=smoothstep(1.,.1,d)*op;gl_FragColor=vec4(vec3(.10,.05,.03)*a,a);}";
  const RINGS = "uniform float op,k;void main(){vec2 p=(vu-.5)*2.;float d=length(p),a=0.;for(int i=0;i<3;i++){float r=k*(1.-float(i)*.28);a+=smoothstep(.07,.0,abs(d-r))*step(0.,r);}a*=(1.-k)*op;gl_FragColor=vec4(vec3(.94,.98,.95)*a,a);}";
  const RAFTFOAM = "void main(){vec2 p=(vu-.5)*2.;float d=length(max(abs(p)-vec2(.74,.42),0.)*vec2(1.,1.))/.5;float w1=n(vec2(p.x*7.+t*.5,p.y*4.-t*.3));float a=smoothstep(.62,.3,d+(w1-.5)*.5)*.38,f=smoothstep(.10,.0,abs(d-.36-(w1-.5)*.35-.05*sin(t*1.4)))*.7*smoothstep(.38,.62,n(vec2(p.x*9.-t*.3,p.y*6.+t*.2)));float z=smoothstep(1.,.86,abs(p.x))*smoothstep(1.,.8,abs(p.y));a*=z;f*=z;gl_FragColor=vec4(vec3(.05,.17,.20)*a,a)*(1.-f)+vec4(vec3(.93,.97,.94)*f,f);}";
  // a small oil flame, and a float whose lower part is hidden by the lake as it sinks
  const FLAME = "uniform float op;void main(){vec2 p=vec2(vu.x-.5,vu.y);p.x+=(n(vec2(cx*0.+t*3.1,p.y*3.-t*4.))-.5)*.34*p.y;float r=.30*sqrt(max(0.,p.y*1.15))*(1.-smoothstep(.15,1.,p.y));float a=smoothstep(r,r*.35,abs(p.x))*smoothstep(.02,.1,p.y)*op;vec3 c=mix(vec3(1.,.95,.72),vec3(1.,.55,.14),smoothstep(.15,.85,p.y));gl_FragColor=vec4(c*a,a);}";
  const SINK = "uniform sampler2D map;uniform float op,lit,blur,line;void main(){vec4 c=texture2D(map,vu,blur);float e=vu.y-line-.03*sin(vu.x*24.+t*2.);float k=smoothstep(-.02,.03,e);c.rgb=mix(vec3(.16,.37,.42)*c.a,c.rgb*lit,k);gl_FragColor=c*op*mix(smoothstep(-.42,0.,e)*.55,1.,k);}";
  const LENS = "uniform float asp,ray;void main(){vec2 p=(vu-.5)*vec2(1.,.9);float v=smoothstep(.42,.86,length(p)*1.12)*.34;vec3 w1=vec3(1.,.80,.50)*.07*smoothstep(1.1,.0,length(vu-vec2(.08,1.02)));float x=vu.x*1.7+(1.-vu.y)*.62+cx*.012;float r=smoothstep(.45,.85,n(vec2(x*4.,3.)))*.7+smoothstep(.5,.85,n(vec2(x*9.,9.)))*.4;w1+=vec3(1.,.84,.55)*r*smoothstep(.05,.95,vu.y)*smoothstep(1.25,.1,vu.x)*.13*(1.-smoothstep(.35,.8,e_k));gl_FragColor=vec4(vec3(.16,.07,.03)*v+ray*w1*(e_k>=0.?1.:e_g().x),v);}";

  // villagers: cut from one sheet, breathing and shifting their weight a little
  // villagers: thirty frames each in two rows (see blender/folk.py), one easing into the next
  const PEEP = "uniform sampler2D map;uniform float f0,f1,k,fog,flip;vec4 fr(float f){vec2 u=vec2((mod(f+.01,15.)-.01+clamp(mix(vu.x,1.-vu.x,flip),.004,.996))/15.,(vu.y*.996+.002+(f>14.5?0.:1.))*.5);return texture2D(map,u);}void main(){vec4 c=mix(fr(f0),fr(f1),k);c.rgb=mix(c.rgb,vec3(.95,.84,.66)*c.a,fog);gl_FragColor=c;}";
  const GULL = `uniform float f,o,sit;float sg(vec2 p,vec2 a,vec2 b,float r){vec2 d=b-a;float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);return smoothstep(r,r*.6,length(p-a-d*h));}void main(){vec2 p=(vu-.5)*vec2(4.,2.6);p.x*=f;float fl=sin(t*6.2+o)*smoothstep(-.35,.25,sin(t*.7+o*1.7)),b=max(sg(p,vec2(-.34,-.05),vec2(.42,.03),.14),sg(p,vec2(.42,.05),vec2(.60,.01),.06));
    vec3 c=mix(vec3(.80,.80,.82),vec3(.98,.97,.95),step(.02,p.y));if(sit>.5){float w=sg(p,vec2(-.66,-.02),vec2(.16,.06),.115),l=max(sg(p,vec2(.0,-.1),vec2(.0,-.40),.035),sg(p,vec2(.12,-.1),vec2(.12,-.40),.035)),hd=sg(p,vec2(.40,.10),vec2(.44,.24),.12);b=max(b,hd);c=mix(vec3(.98,.97,.95),vec3(.62,.64,.68),w);c=mix(c,vec3(.93,.62,.22),l*(1.-b)+step(.54,p.x));b=max(b,max(w,l));b=max(b,sg(p,vec2(.50,.22),vec2(.66,.17),.05));}
    else{float y=.55*fl+.10;vec2 e1=vec2(-.45,.02+y*.85),t1=vec2(-1.35,.02+y*1.05-.18*abs(fl)),e2=vec2(.60,.02+y*.80),t2=vec2(1.30,.02+y-.18*abs(fl));float w=max(max(sg(p,vec2(.02,.03),e1,.12),sg(p,e1,t1,.075)),max(sg(p,vec2(.12,.03),e2,.11),sg(p,e2,t2,.065)));b=max(b,w);c=mix(c,vec3(.45,.43,.47),smoothstep(.98,1.24,abs(p.x)));}gl_FragColor=vec4(c*b,b);}`;
  // who stands where: near the path [name, x, height of the ground, how far back, faces left]; and across the water [name, x along the far bank, height, size]
  const NEAR = [["woman2", -6.6, 2.4, .40], ["boy", -5.7, 2.4, .16], ["elder", 78.62, 2.4, .42], ["woman", 134.95, 1.8, .40], ["man", 154.5, 1.8, .44], ["man", 198.35, 1.4, .46], ["girl", 200.75, 1.4, .30], ["elder", 195.5, 1.4, .42]];
  const FAR = [["man", 3.3, 3.0, .42], ["boy", 4.1, 2.95, .42], ["woman", 13.8, 2.9, .44], ["elder", 20.0, 2.58, .42, 1], ["lad", 28.0, 2.97, .42], ["girl", 38.6, 2.97, .42], ["woman2", 39.4, 2.95, .43, 1], ["man", 48.6, 2.52, .42], ["woman", 74.7, 2.8, .44], ["boy", 75.5, 2.76, .42, 1], ["elder", 87.4, 3.0, .42], ["lad", 94.0, 2.8, .42, 1], ["man", 109.2, 2.42, .42], ["woman2", 120.5, 2.5, .43], ["girl", 143.4, 2.6, .42], ["elder", 156.2, 2.7, .42], ["woman", 179.9, 3.4, .44], ["lad", 184.0, 3.3, .42, 1]];
  const PERCH = [[72.45, 1.9], [76.45, 3.0], [150.6, 8.0], [187.65, 1.6], [104.9, 5.2], [56.0, 6.6]];

  function build(scene, maxAniso) {
    aniso = Math.min(8, maxAniso);
    const root = new T.Group(); root.quaternion.setFromEuler(new T.Euler(-PITCH, 0, 0)); scene.add(root);
    const G = (z = 0) => { const g = new T.Group(); root.add(g); return g; };
    const W = { root, U, C, S, jobs, movers: {} };
    const pic = (name, x, s, ro, parent = root, o = {}) => { const [w, h, cs] = SPRITES[name], k = o.k || 1, m = mat(o.frag || PIC, { line: { value: 0 }, map: { value: W.tx[name] }, op: { value: 1 }, lit: { value: 1 }, blur: { value: o.blur || 0 } }); const g = new T.Group(); parent.add(g); g.position.set(x, s, 0); g.q = quad(m, w * k, h * k, 0, cs * k, ro, g); g.u = m.uniforms; return g; };
    W.pic = pic; W.tx = {}; for (const n in SPRITES) W.tx[n] = tex(`s_${n}.webp`); W.tx.ropev.wrapT = T.RepeatWrapping;
    // backdrop
    W.back = quad(mat(BACK, { map: { value: tex("backdrop.webp", false) }, mask: { value: tex("mask.webp", false) }, pan: { value: 0 } }), 1, 1, 0, 0, 0, root);
    // birds over the lake
    const bg = new T.BufferGeometry(); bg.setAttribute("position", new T.BufferAttribute(new Float32Array(18), 3)); W.birds = [];
    for (let i = 0; i < 6; i++) { const m = new T.Mesh(bg.clone(), new T.MeshBasicMaterial({ color: "#5d4a44", transparent: true, opacity: .75, depthTest: false, depthWrite: false, side: T.DoubleSide, toneMapped: false })); m.renderOrder = 1; m.frustumCulled = false; root.add(m); W.birds.push({ m, o: i }); }
    W.haze = quad(mat(HAZE, {}), 1, 1, 0, 0, 2, root);
    W.water = quad(mat(WATER, { org: { value: new T.Vector2() }, sz: { value: new T.Vector2() } }), 1, 1, 0, 0, 3, root);
    W.bank = G(); for (let i = 0; i < 11; i++) quad(mat(BANK, { map: { value: tex(`bank${i}.webp`) }, sz: { value: new T.Vector2(18, 8.6) } }), 18, 8.6, -10 + 18 * i + 9, 4.0, 5, W.bank);
    W.haze2 = quad(mat("void main(){float a=.13*smoothstep(0.,.5,vu.y)*(1.-smoothstep(.55,1.,vu.y));gl_FragColor=vec4(vec3(1.,.88,.68)*a,a);}", {}), 1, 1, 0, 0, 6, root);
    W.tiles = []; for (let i = 0; i < 14; i++) W.tiles.push(quad(mat(STRIP, { map: { value: tex(`strip${i}.webp`) }, data: { value: tex(`d${i}.webp`, false) }, x0: { value: -12 + 16 * i } }), 16, 15.4, -12 + 16 * i + 8, 6.1, 10, root));
    // villagers going about the end of their day, and gulls
    { const map = {}, one = (n, x, s, k0, ro, par, fog, flip, i) => { const k = k0 * .84, q = quad(mat(PEEP, { map: { value: map[n] || (map[n] = tex(`p_${n}.webp`)) }, f0: { value: 0 }, f1: { value: 0 }, k: { value: 0 }, fog: { value: fog }, flip: { value: flip ? 1 : 0 } }), 1.8 * k, 2.6 * k, x, s + 1.18 * k, ro, par); Object.assign(q, { n, i, u: q.material.uniforms, home: flip ? 1 : 0, face: flip ? 1 : 0, hail: 0, near: par === root }); const sh = quad(mat(BLOB, { op: { value: .40 } }), 1.05 * k, .32 * k, x + .08 * k, s, ro - .1, par); q.sh = sh; return q; };
      W.folk = NEAR.map(([n, x, y, back, flip], i) => one(n, x, y * C + back, .96, 11.3 - back * .4, root, 0, flip, i)); W.far = FAR.map(([n, x, s, k, flip], i) => one(n, x, s, k, 7, W.bank, .20, flip, i + 20));
      const gull = (k, ro) => quad(mat(GULL, { f: { value: 1 }, o: { value: 0 }, sit: { value: 0 } }), 1.5 * k, .975 * k, 0, 0, ro, root);
      W.gulls = [.62, .5, .78, .42].map((k, i) => { const q = gull(k, 7.5 + i * .1), u = q.material.uniforms; q.k = k; q.i = i; u.o.value = i * 2.1; u.f.value = i % 2 ? -1 : 1; return q; });
      W.perch = PERCH.map(([x, y], i) => { const q = gull(.62, 16.5); q.home = [x, y * C + .24]; q.material.uniforms.o.value = i * 1.9; q.material.uniforms.f.value = i % 2 ? -1 : 1; q.go = 0; return q; }); }
    // moving pieces
    const M = W.movers;
    M.loose = LEVEL.loose.map(([x, z]) => pic("loose", x, z * C, 14));
    M.rafts = LEVEL.rafts.map((r, i) => { const f = quad(mat(RAFTFOAM, {}), 3.6, 1.5, r.x0, 0, 13, root), g = pic("raft", r.x0, 0, 14, root, i === 1 ? { frag: SINK } : {}); g.foam = f; return g; });
    const ropes = (x) => [-.8, .8].map((d) => pic("ropev", x + d, 0, 13, root, { frag: ROPE }));
    M.lifts = LEVEL.lifts.map((l) => { const g = pic("pallet", l.x, 0, 14); g.ropes = ropes(l.x); return g; }); M.swings = LEVEL.swings.map((l) => { const g = pic("swing", l.x, 0, 14); g.ropes = ropes(l.x); return g; });
    M.awnings = LEVEL.awnings.map((a) => pic("awning", (a.x0 + a.x1) / 2, a.y * C, 14)); M.floats = LEVEL.floats.map(([x, y]) => { const f = quad(mat(RAFTFOAM, {}), 2.8, 1.35, x, 0, 13, root), g = pic("float", x, y * C, 14, root, { frag: SINK }); g.foam = f; return g; });
    // clay lanterns hung on posts: resting places, unlit until Simon reaches them
    W.lamps = LEVEL.lamps.map(([x, y, ref]) => { const s = y * C + .85 * S, g = pic("lamp", x, s, 11, root), h = quad(mat(GLOW, { op: { value: 0 }, col: { value: new T.Color(1, .66, .26) } }, true), 4.6, 4.6, x + .32, s + 1.02, 15, root), b = quad(mat(GLOW, { op: { value: 0 }, col: { value: new T.Color(1, .62, .22) } }, true), .95, .8, x + .32, s + 1.02, 10.9, root), f = quad(mat(FLAME, { op: { value: 0 } }), .21, .36, x + .32, s + 1.03, 11.5, root); return { x, y, s, ref, g, h, f, b, lit: false, k: 0 }; });
    const [bx, bz] = LEVEL.boat; M.back = pic("boat_back", bx, bz * C, 17); M.near = pic("boat_near", bx, bz * C, 22); M.boatFoam = quad(mat(RAFTFOAM, {}), 8.1, 1.25, bx, -.12, 21, root);
    // gear, each in a warm halo
    W.items = Object.entries(LEVEL.items).map(([id, [x, y]]) => { const h = quad(mat(GLOW, { op: { value: 1 }, col: { value: new T.Color(1, .74, .32) } }, true), 3.6, 3.6, x, y * C + .8, 15, root), k = { oar: .82, net: .95, jar: .9, rope: .85, basket: .85, anchor: .85 }[id], g = pic(id, x, y * C, 16, root, { k }); return { id, x, y, g, h, got: false, fly: 0 }; });
    W.weights = LEVEL.weights.map(([x, y]) => ({ x, y, g: pic("weight", x, y * C, 16), got: false, fly: 0 }));
    // the high paths and the twine hidden along them
    W.tx.pole.wrapT = T.RepeatWrapping; for (const [x, y, b] of LEVEL.perches) { for (const d of [-.66, .66]) { const s0 = b * C - .14, s1 = (y - .2) * C - .14, g = pic("pole", x + d, s0, 13.2, root, { frag: ROPE }), l = s1 - s0, uv = g.q.geometry.attributes.uv; g.q.scale.y = l; g.q.position.y = l / 2; uv.setY(0, l / 4); uv.setY(1, l / 4); uv.needsUpdate = true; if (!b) quad(mat(RINGS, { op: { value: .55 }, k: { value: .3 } }), .9, .3, x + d, 0, 13.1, root); } pic("perch", x, y * C, 13.9); }
    W.twine = LEVEL.twine.map(([x, y]) => ({ x, y, h: quad(mat(GLOW, { op: { value: .3 }, col: { value: new T.Color(1, .80, .45) } }, true), 2.4, 2.4, x, y * C + .5, 15, root), g: pic("twine", x, y * C, 16, root, { k: .72 }), got: false, fly: 0 }));
    W.blob = quad(mat(BLOB, { op: { value: 1 } }), 1.3, .42, 0, 0, 12, root); W.blob2 = quad(W.blob.material, 1.3, .42, 0, 0, 15, root);
    W.blobA = quad(mat(BLOB, { op: { value: .42 } }), 1.3, .42, 0, 0, 12, root); W.blobA.visible = false;
    const line = (ro) => { const g = pic("ropev", 0, 0, ro, root, { frag: ROPE }); g.visible = false; return g; }; M.lines = LEVEL.swings.map(() => [line(19.4), line(20.6)]); M.haul = [line(20.4), line(19.2)]; W.rope = line;
    W.rings = [0, 1, 2, 3].map(() => { const q = quad(mat(RINGS, { op: { value: 1 }, k: { value: 1 } }), 3.4, 1.1, 0, 0, 13, root); q.k = 1; return q; });
    // chips, dust and drops
    const N = 90, pg = new T.BufferGeometry(); W.puff = { n: 0, a: Array.from({ length: N }, () => ({ l: 0 })), pos: new Float32Array(N * 3), col: new Float32Array(N * 4) }; pg.setAttribute("position", new T.BufferAttribute(W.puff.pos, 3)); pg.setAttribute("c", new T.BufferAttribute(W.puff.col, 4)); W.puff.g = pg;
    const pm = new T.ShaderMaterial({ vertexShader: "attribute vec4 c;varying vec4 v;uniform float px;void main(){v=c;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy,0.,1.);gl_PointSize=position.z*px;}", fragmentShader: "varying vec4 v;void main(){float a=smoothstep(.5,.28,length(gl_PointCoord-.5))*v.a;gl_FragColor=vec4(v.rgb*a,a);}", uniforms: { px: { value: 100 } }, transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }); const pts = new T.Points(pg, pm); pts.renderOrder = 21; pts.frustumCulled = false; root.add(pts); W.puff.px = pm.uniforms.px;
    // motes of evening dust drifting in the light
    W.motes = Array.from({ length: 26 }, (_, i) => quad(mat(GLOW, { op: { value: .3 }, col: { value: new T.Color(1, .78, .45) } }, true), .10, .10, 0, 0, 24, root));
    // soft foliage close to the eye, moving a little faster than the path
    W.near = G(); for (const [n, x, s, k, r] of [["tuft", 1.5, -1.9, 2.2], ["tuft", 24.5, -2.1, 2.4], ["tuft", 30.0, -2.1, 2.0], ["tuft", 81, -2.0, 2.3], ["tuft", 136, -2.1, 2.1], ["tuft", 158, -2.0, 2.4]]) { const g = pic(n, x, s, 30, W.near, { k, blur: 3.2 }); g.u.lit.value = .52; g.sw = x; }
    // and one more, darker layer closer still. It keeps to the foot of the picture, over solid ground, so it never hides a landing
    W.close = G(); [-7.5, 19, 49, 81.6, 105.6, 136.5, 157.5, 199.5].forEach((x, i) => [["tuft", 0, 4.4, .74], ["tuft", 2.6, 3.4, .70]].forEach(([n, dx, k, sink], j) => { const g = pic(n, x, 0, 32 + j * .1, W.close, { k, blur: 3.4 }); g.u.lit.value = .46 + .08 * (j % 2); g.sw = x + dx * (i % 2 ? -1 : 1); g.sx = x; g.tall = SPRITES[n][1] * k; g.sink = sink; }));
    W.lens = quad(mat(LENS, { asp: { value: 1 }, ray: { value: 1 } }), 1, 1, 0, 0, 40, root);
    // the level's shape, unseen, so Simon's real shadow lands on it
    W.shade = []; const sm = W.sm = new T.ShadowMaterial({ color: "#2a1208", opacity: .42, depthTest: false, depthWrite: false });
    const slab = (x0, x1, y, yf, yb, ro) => { const g = new T.Mesh(new T.PlaneGeometry(x1 - x0, yb - yf), sm); g.rotation.x = -Math.PI / 2; g.position.set((x0 + x1) / 2, y, -(yf + yb) / 2); g.receiveShadow = true; g.renderOrder = ro; scene.add(g); W.shade.push(g); return g; };
    const cuts = (g) => { let L = [[g.x0, g.x1]]; for (const b of LEVEL.blocks) if (b.y0 >= g.y - .01) L = L.flatMap(([a, c]) => b.x1 <= a || b.x0 >= c ? [[a, c]] : [[a, b.x0], [b.x1, c]].filter(([p, q]) => q > p + .05)); return L; };
    for (const g of LEVEL.ground) for (const [a, b] of cuts(g)) slab(a, b, g.y, -1.4, 1.9, 12); for (const b of LEVEL.blocks) slab(b.x0, b.x1, b.y, /crate|stack/.test(b.kind) ? -.65 : -1.1, /crate|stack/.test(b.kind) ? .65 : 1.5, 12);
    M.loose.forEach((g, i) => (g.sh = slab(LEVEL.loose[i][0] - .75, LEVEL.loose[i][0] + .75, LEVEL.loose[i][1], -1, 1, 15))); M.rafts.forEach((g, i) => (g.sh = slab(-1.25, 1.25, LEVEL.rafts[i].y, -1.1, 1.1, 15))); for (const g of [...M.lifts, ...M.swings]) g.sh = slab(-1.05, 1.05, 0, -1, 1.6, 15); M.floats.forEach((g) => (g.sh = slab(-.95, .95, 0, -.9, .9, 15)));
    return W;
  }
  function puff(W, x, y, n, o) { for (let i = 0; i < n; i++) { const a = W.puff.a[W.puff.n++ % W.puff.a.length]; Object.assign(a, { x: x + (Math.random() - .5) * (o.w || .6), y: y * C + Math.random() * .1, vx: (Math.random() - .5) * (o.vx || 2), vy: (o.vy || 1) * (.4 + Math.random() * .8), g: o.g || 0, l: 1, d: 1 / (o.life || .5) * (.8 + Math.random() * .5), s: (o.s || .2) * (.6 + Math.random() * .7), c: o.c, a: o.a || .6 }); } }
  // place every layer for this moment
  function update(W, t, dt, c, range) {
    const calm = !!W.calm; W.ut = (W.ut ?? t) + dt * (calm ? .35 : 1); U.t.value = W.ut; U.cx.value = c.x; U.cs.value = c.s; const { w, h } = c, f = Math.min(1, Math.max(0, (c.x - range[0]) / (range[1] - range[0]))), Hb = h * 1.2, Wb = Math.max(Hb * 3640 / 1024, w * 1.12), k = calm ? .5 : f * 1.84 - 1, travel = Wb * (1 - 110 / 3640) - w;
    W.back.scale.set(Wb, Hb, 1); W.back.position.set(c.x - k * travel / 2, c.s - (c.s - 4.0) * .16 + h * .035, 0); W.back.material.uniforms.pan.value = k;
    const hz = W.back.position.y + Hb * (.5 - 365 / 1024);
    W.haze.scale.set(w * 1.05, h * .9, 1); W.haze.position.set(c.x, Math.min(hz - h * .02, 3.6), 0); W.haze2.scale.set(w * 1.05, 5, 1); W.haze2.position.set(c.x, 2.4, 0);
    const top = 2.3, bot = Math.min(-2, c.s - h * .55), sz = W.water.material.uniforms; W.water.scale.set(w * 1.06, top - bot, 1); W.water.position.set(c.x, (top + bot) / 2, 0); sz.org.value.set(c.x, (top + bot) / 2); sz.sz.value.set(w * 1.06, top - bot);
    W.near.visible = W.close.visible = !calm; W.bank.position.x = c.x * .15; W.near.position.x = -(c.x) * .22 + 0; W.near.children.forEach((g) => { g.position.x = g.sw * 1.22; g.rotation.z = .018 * Math.sin(t * 1.1 + g.sw); });
    W.close.children.forEach((g) => { const d = g.sx - c.x; g.visible = Math.abs(d) < w * .5 + 6; g.position.set(g.sw + d * .45, c.s - h * .5 - g.tall * (g.sink - .25), 0); g.rotation.z = .014 * Math.sin(t * .8 + g.sw); });
    // evening comes with the distance, never with the clock, so nobody is hurried by it
    const ek = U.e_k.value = W.day ? 0 : Math.min(1, Math.max(0, (c.x - 26) / 158)), eb = st3(.36, 1, ek), El = U.e_l.value; U.e_v.value.set(w, h); { const on = W.lamps.filter((l) => l.k > .01 && Math.abs(l.x - c.x) < w / 2 + 5).sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x)); El.forEach((v) => (v.z = 0)); El[0].set((c.px ?? c.x) - c.x, (c.ps ?? c.s) - c.s, .34); const m = Math.min(3, on.length); for (let i = 0; i < m; i++) El[i + 1].set(on[i].x + .32 - c.x, on[i].s + 1.02 - c.s, on[i].k); U.e_n.value = m + 1; }
    for (const q of [...W.folk, ...W.far]) q.visible = q.sh.visible = Math.abs(q.position.x + (q.parent === W.bank ? W.bank.position.x : 0) - c.x) < w / 2 + 1.5;
    for (const g of W.gulls) { const f = g.material.uniforms.f.value, L_ = w * 2.6, X = ((g.i * L_ * .31 + f * t * (.75 + .18 * g.i) - c.x * .55) % L_ + L_) % L_ - L_ / 2; g.position.set(c.x + X, hz + h * (.10 + .06 * g.i) + .22 * Math.sin(t * .5 + g.i * 2), 0); g.rotation.z = .06 * Math.cos(t * .5 + g.i * 2); g.visible = !calm && Math.abs(X) < w / 2 + 1 && ek < .92; }
    for (const g of W.perch) { const u = g.material.uniforms, px = c.px ?? -99, near = Math.abs(px - g.home[0]) < 3.6; if (!g.go && near) { g.go = .0001; g.dir = px < g.home[0] ? 1 : -1; } if (g.go && Math.abs(px - g.home[0]) > 34) g.go = 0; if (g.go) { g.go += dt; const v = Math.min(g.go, 6); u.sit.value = 0; u.f.value = g.dir; g.position.set(g.home[0] + g.dir * (1.2 * v + .55 * v * v), g.home[1] + .3 * v + .42 * v * v, 0); g.visible = g.go < 5; } else { u.sit.value = 1; g.position.set(g.home[0], g.home[1], 0); g.visible = Math.abs(g.home[0] - c.x) < w / 2 + 1; } }
    for (const b of W.birds) { const u = ((t * .012 + b.o * .013 + (b.o > 3 ? .45 : 0)) % 1), X = c.x + (u - .5) * w * 1.3, Y = hz + h * (.17 + .03 * Math.sin(b.o * 2.4)) + Math.sin(t * .5 + b.o) * .08 - (b.o % 3) * .16, fl = Math.sin(t * 7 + b.o * 1.7) * (Math.sin(t * .6 + b.o) > -.2 ? 1 : .15), s = .16, a = b.m.geometry.attributes.position.array, z = s * .55 * fl; a.set([0, 0, 0, -s * .55, z * .6 + .03, 0, -s * .1, -.028, 0, 0, 0, 0, s * .1, -.028, 0, s * .55, z * .6 + .03, 0]); a[3] = -s; a[15] = s; b.m.geometry.attributes.position.needsUpdate = true; b.m.position.set(X, Y, 0); b.m.visible = !calm; }
    W.motes.forEach((m, i) => { m.visible = !calm; const r = (n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5; return v - Math.floor(v); }; const X = ((r(1) * w * 1.2 + t * (.12 + r(2) * .2) - c.x * 1.08) % (w * 1.2) + w * 1.2) % (w * 1.2) - w * .6; m.position.set(c.x + X, c.s - h * .3 + r(3) * h * .75 + Math.sin(t * .4 + i) * .25, 0); m.material.uniforms.op.value = .26 * (.5 + .5 * Math.sin(t * (.5 + r(4)) + i * 2)); });
    for (const it of W.items) { it.h.material.uniforms.op.value = it.got ? Math.max(0, it.h.material.uniforms.op.value - dt * 3) : .34 + .10 * Math.sin(t * 2 + it.x); if (!it.got) it.g.position.set(it.x, (it.y + .10 + .05 * Math.sin(t * 1.8 + it.x)) * C, 0); }
    for (const l of W.lamps) { l.k += ((l.lit ? 1 : 0) - l.k) * (1 - Math.exp(-4 * dt)); l.f.material.uniforms.op.value = l.k; l.b.material.uniforms.op.value = l.k * 1.5; l.f.scale.set(.21 * (.5 + .5 * l.k), .36 * (.4 + .6 * l.k) * (1 + .06 * Math.sin(t * 9 + l.x)), 1); l.h.scale.setScalar(4.6 + 2.6 * eb); l.h.material.uniforms.op.value = l.k * (.42 + .12 * eb + .035 * Math.sin(t * 7.3 + l.x) + .03 * Math.sin(t * 11.1)); }
    W.tiles.forEach((q) => (q.visible = Math.abs(q.position.x - c.x) < 8.2 + w / 2)); W.bank.children.forEach((q) => (q.visible = Math.abs(q.position.x + W.bank.position.x - c.x) < 9.2 + w / 2));
    for (const q of W.weights) if (!q.got) { q.g.scale.x = 1; q.g.rotation.z = .16 * Math.sin(t * 1.9 + q.x); q.g.position.y = q.y * C + .04 * Math.sin(t * 2.2 + q.x * 2); }
    for (const r of W.rings) { r.visible = r.k < 1; if (r.visible) { r.k = Math.min(1, r.k + dt * .9); r.material.uniforms.k.value = r.k; } }
    const P = W.puff; P.a.forEach((a, i) => { if (a.l > 0) { a.l -= dt * a.d; a.vy -= a.g * dt; a.x += a.vx * dt; a.y += a.vy * dt; if (!a.g) { a.vx *= 1 - 3 * dt; a.vy *= 1 - 2 * dt; } } const v = Math.max(0, a.l || 0); P.pos.set([a.x || 0, a.y || 0, v ? a.s * (a.g ? 1 : 1.7 - v * .8) : 0], i * 3); if (a.c) { const g = a.c[0] >= 1 ? 1 : W.dim || 1; P.col.set([a.c[0] * g, a.c[1] * g, a.c[2] * g, v * a.a], i * 4); } }); P.g.attributes.position.needsUpdate = P.g.attributes.c.needsUpdate = true;
    W.sm.opacity = .42 - .20 * eb; W.lens.scale.set(w * 1.02, h * 1.02, 1); W.lens.position.set(c.x, c.s, 0); W.lens.material.uniforms.ray.value = W.rays === false ? 0 : 1; for (const q of W.twine) { q.h.material.uniforms.op.value = q.got ? 0 : (q.had ? .12 : .30) + .08 * Math.sin(t * 2 + q.x); if (!q.got) { q.g.u.op.value = q.had ? .5 : 1; q.g.position.y = (q.y + .12) * C + .05 * Math.sin(t * 1.8 + q.x); } }
    if (typeof Life !== "undefined") Life.update(W, t, dt, c); if (W.storm) Storm.update(W, t, dt, c);
  }
  const ring = (W, x, k = 0) => { const r = W.rings.reduce((a, b) => (b.k > a.k ? b : a)); r.k = k; r.position.set(x, 0, 0); };
  return { build, update, puff, ring, light, PITCH, C, S, kit: { mat, quad, tex, FLAME, RINGS, RAFTFOAM, GLOW, BLOB, U } };
})();
