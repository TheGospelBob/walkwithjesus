// Painted parallax backdrops (hand-painted look, drawn procedurally on 2D canvases).
// Ported from the backdrop mockups Bobby saw on 2026-12-09.
//   Backdrop.setScene("galilee" | "capernaum" | "night", canvasW, canvasH)
//   Backdrop.drawBack(ctx, camPx, t)   // sky to the walking ground, behind the 3D layer
//   Backdrop.drawFront(ctx, camPx, t)  // blurred foreground, grain and vignette, in front
// camPx is the camera position in stage pixels (world x times pixels per unit).
const Backdrop = (() => {

const V=540,TW=1600,PAD=180;
let dress=false,s=1,vw=960,cur=null,steps=[],sky=null,vig=null,grainPat=null,blurOn=true,camX=0,t=0;

const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let q=Math.imul(a^a>>>15,1|a);q=q+Math.imul(q^q>>>7,61|q)^q;return((q^q>>>14)>>>0)/4294967296};
const hx=h=>typeof h==='string'?[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)):h;
const mix=(a,b,k)=>{a=hx(a);b=hx(b);return a.map((v,i)=>v+(b[i]-v)*k)};
const rgba=(c,a=1)=>{c=hx(c);return`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`};
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const jit=(c,r,n)=>{c=hx(c);const d=(r()-.5)*n;return c.map(v=>cl(v+d+(r()-.5)*n*.35,0,255))};
const mod=(a,n)=>((a%n)+n)%n;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,w|0);c.height=Math.max(1,h|0);return c};
const blob=(c,x,y,rx,ry,rot=0)=>{c.beginPath();c.ellipse(x,y,Math.max(.4,rx),Math.max(.4,ry),rot,0,6.2832);c.fill()};
const W=(x,fn)=>{for(const o of[-TW,0,TW]){const xx=x+o;if(xx>-PAD-300&&xx<TW+PAD+300)fn(xx,o)}};
const ridge=(r,base,parts)=>{const p=parts.map(()=>r()*6.2832);return x=>base+parts.reduce((s,[k,a],i)=>s+a*Math.sin(6.2832*k*x/TW+p[i]),0)};


/* ---------- blur that works everywhere (Safari on iPhone and iPad ignores canvas ctx.filter) ---------- */
const nativeBlur=(()=>{try{const c=mk(9,9),d=c.getContext('2d');d.filter='blur(2px)';d.fillStyle='#fff';d.fillRect(4,4,1,1);return d.getImageData(2,4,1,1).data[3]>0}catch(e){return false}})();
function softBlur(src,r){const w=src.width,h=src.height,out=mk(w,h),o=out.getContext('2d');if(r<=0.3){o.drawImage(src,0,0);return out}
  if(nativeBlur){o.filter=`blur(${r}px)`;o.drawImage(src,0,0);o.filter='none';return out}
  const f=Math.max(1,r/1.6),sw=Math.max(1,Math.round(w/f)),sh=Math.max(1,Math.round(h/f)),a=mk(sw,sh),ac=a.getContext('2d');ac.imageSmoothingEnabled=true;ac.imageSmoothingQuality='high';ac.drawImage(src,0,0,sw,sh);
  const b=mk(sw,sh),bc=b.getContext('2d'),rr=Math.min(1.6,r),T=[[0,0]];for(let i=0;i<8;i++){const q=i/8*6.2832;T.push([Math.cos(q)*rr,Math.sin(q)*rr]);T.push([Math.cos(q+.39)*rr*.5,Math.sin(q+.39)*rr*.5])}
  bc.globalCompositeOperation='lighter';bc.globalAlpha=1/T.length;for(const[dx,dy]of T)bc.drawImage(a,dx,dy);
  o.imageSmoothingEnabled=true;o.imageSmoothingQuality='high';o.drawImage(b,0,0,w,h);return out}

/* ---------- painting helpers ---------- */
function band(c,r,f,bot,top,bc,o={}){
  const p=new Path2D();let mn=1e9;p.moveTo(-PAD-20,bot+4);
  for(let x=-PAD-20;x<=TW+PAD+20;x+=4){const y=f(x);mn=Math.min(mn,y);p.lineTo(x,y)}
  p.lineTo(TW+PAD+20,bot+4);p.closePath();
  const g=c.createLinearGradient(0,mn,0,bot);g.addColorStop(0,rgba(top));g.addColorStop(1,rgba(bc));c.fillStyle=g;c.fill(p);
  c.save();c.clip(p);
  const n=(o.dens??1)*TW,sw=o.sw??10;
  for(let i=0;i<n;i++){const x=r()*TW,b=f(x),y=b+r()**(o.pow??.9)*(bot-b+6)-2;
    const col=jit(mix(top,bc,cl((y-mn)/(bot-mn),0,1)),r,o.j??24),w=sw*(.5+r()),h=w*(.16+r()*.2),a=(r()-.5)*.5;
    c.fillStyle=rgba(col,.16+r()*.22);W(x,xx=>blob(c,xx,y,w,h,a))}
  if(o.rim){const ld=o.ld??1;for(let x=-PAD;x<TW+PAD;x+=2.4){const sl=(f(x+3)-f(x-3))/6;const k=cl(.3+sl*ld*2.4,0,1);if(r()>k)continue;
    c.fillStyle=rgba(jit(o.rim,r,18),(o.rimA??.5)*(.35+r()*.65));blob(c,x,f(x)+1+r()*(o.rimD??4),3+r()*5,.9+r()*1.3,sl)}}
  c.restore();return p}
function haze(c,y1,y2,col,a){const g=c.createLinearGradient(0,y1,0,y2);g.addColorStop(0,rgba(col,0));g.addColorStop(1,rgba(col,a));c.fillStyle=g;c.fillRect(-PAD-20,y1,TW+2*PAD+40,y2-y1)}
function olive(c,r,x,y,z,P){
  c.fillStyle=rgba(P.trunk);c.beginPath();c.moveTo(x-z*.13,y+2);c.quadraticCurveTo(x-z*.22+r()*z*.2,y-z*.4,x-z*.05,y-z*.72);c.lineTo(x+z*.07,y-z*.72);c.quadraticCurveTo(x+z*.12,y-z*.3,x+z*.17,y+2);c.fill();
  c.strokeStyle=rgba(P.trunk);c.lineCap='round';c.lineWidth=z*.045;
  for(let i=0;i<3;i++){c.beginPath();c.moveTo(x,y-z*.66);c.quadraticCurveTo(x+(r()-.5)*z*.6,y-z*.95,x+(r()-.5)*z*1.1,y-z*(.9+r()*.3));c.stroke()}
  const cx=x,cy=y-z*1.02,ld=P.ld??1;
  for(let i=0;i<80;i++){const a=r()*6.2832,d=r()**.6,bx=cx+Math.cos(a)*d*z*.78,by=cy+Math.sin(a)*d*z*.4;
    const lit=cl(.45+(bx-cx)/(z*1.4)*ld-(by-cy)/z*.9+(r()-.5)*.3,0,1);
    c.fillStyle=rgba(jit(mix(P.dk,P.lt,i<40?lit*.55:lit),r,16),.88);blob(c,bx,by,z*(.09+r()*.12),z*(.05+r()*.07),r()-.5)}
  if(P.rim)for(let i=0;i<18;i++){const a=(ld>0?-.75:-2.4)+(r()-.5)*1.7,d=.5+r()*.28,bx=cx+Math.cos(a)*z*d,by=cy+Math.sin(a)*z*d*.5;c.fillStyle=rgba(jit(P.rim,r,14),(P.rimA??.6)*(.4+r()*.6));blob(c,bx,by,z*(.04+r()*.05),z*(.02+r()*.025),a+1.57)}
}
function cypress(c,r,x,y,h,P){const w=h*.14,ld=P.ld??1;
  for(let i=0;i<70;i++){const k=r(),ww=w*Math.pow(1-k,.65)*(k<.06?.6:1),bx=x+(r()*2-1)*ww,by=y-k*h;
    const lit=cl(.4+(bx-x)/w*.5*ld+(r()-.5)*.3,0,1);c.fillStyle=rgba(jit(mix(P.dk,P.lt,lit),r,14),.9);blob(c,bx,by,ww*.55+2,h*.035,(r()-.5)*.4)}
  if(P.rim)for(let i=0;i<14;i++){const k=r()*.9,ww=w*Math.pow(1-k,.65);c.fillStyle=rgba(P.rim,.45);blob(c,x+ww*.85*ld,y-k*h,1.6,h*.03)}}
function palm(c,r,x,y,h,P){
  const lean=(r()-.5)*.35*h;let tx=x,ty=y;const N=Math.max(18,Math.round(h/5));
  for(let i=0;i<=N;i++){const k=i/N;tx=x+lean*k*k;ty=y-k*h;c.fillStyle=rgba(jit(P.trunk,r,14));blob(c,tx,ty,h*.035*(1.15-k*.35),Math.max(h*.022,h/N*.75),0);
    if(P.rim){c.fillStyle=rgba(P.rim,.35);blob(c,tx+h*.025*(P.ld??1),ty,h*.01,h*.016)}}
  for(let i=0;i<10;i++){const a=-1.5708+(i/9-.5)*3.6+(r()-.5)*.3,L=h*(.32+r()*.14);
    const C=[tx+Math.cos(a)*L*.6,ty+Math.sin(a)*L*.5-L*.25],E=[tx+Math.cos(a)*L,ty+Math.sin(a)*L*.45+L*.3];
    c.strokeStyle=rgba(jit(P.leaf,r,14));c.lineWidth=Math.max(1,h*.012);c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo(C[0],C[1],E[0],E[1]);c.stroke();
    for(let k=.12;k<1;k+=.07){const u=1-k,px=u*u*tx+2*u*k*C[0]+k*k*E[0],py=u*u*ty+2*u*k*C[1]+k*k*E[1];const dx=2*u*(C[0]-tx)+2*k*(E[0]-C[0]),dy=2*u*(C[1]-ty)+2*k*(E[1]-C[1]),dl=Math.hypot(dx,dy)||1,ll=h*.07*(1-k*.6);
      c.beginPath();c.moveTo(px,py);c.lineTo(px-dy/dl*ll+dx/dl*ll*.4,py+dx/dl*ll+dy/dl*ll*.4+ll*.3);c.moveTo(px,py);c.lineTo(px+dy/dl*ll+dx/dl*ll*.4,py-dx/dl*ll+dy/dl*ll*.4+ll*.3);c.stroke()}}}
function stones(c,r,x,y,w,h,base,rimc,ld,sz=1){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  for(let yy=y;yy<y+h;yy+=(5+r()*3)*sz){for(let xx=x-r()*10;xx<x+w;){const sw=(7+r()*12)*sz,sh=(4+r()*2.5)*sz;c.fillStyle=rgba(jit(base,r,26),.95);c.beginPath();c.roundRect(xx,yy,sw,sh,2*sz);c.fill();
    c.fillStyle=rgba(rimc,.12+r()*.12);c.fillRect(ld>0?xx+sw-1.5*sz:xx,yy,1.5*sz,sh);xx+=sw+1.4*sz}}c.restore()}
function house(c,r,x,y,w,h,P,lights,o,smokes){
  c.fillStyle=rgba(P.wall);c.fillRect(x,y-h,w,h);stones(c,r,x,y-h,w,h,P.stone,P.rim,P.ld,P.sz||1);
  const g=c.createLinearGradient(x,0,x+w,0),ld=P.ld;g.addColorStop(ld>0?0:1,rgba(P.wall,.0));g.addColorStop(ld>0?1:0,rgba(P.rim,.22));c.fillStyle=g;c.fillRect(x,y-h,w,h);
  c.fillStyle=rgba(P.rim,.75);c.fillRect(ld>0?x+w-2:x,y-h,2,h);
  c.fillStyle=rgba(P.roof);c.fillRect(x-3,y-h-5,w+6,6);c.fillStyle=rgba(P.rim,.9);c.fillRect(x-3,y-h-5,w+6,1.6);
  if(r()<.5){c.fillStyle=rgba(P.roof);const px=x+r()*w*.5;c.fillRect(px,y-h-12,w*.3,8);c.fillStyle=rgba(P.rim,.7);c.fillRect(px,y-h-12,w*.3,1.4)}
  if(w>34){const dx=x+w*(.2+r()*.45),dw=Math.min(16,w*.2)*(P.sz||1),dh=Math.min(h*.55,26*(P.sz||1));c.fillStyle=rgba(P.dark);c.beginPath();c.moveTo(dx,y);c.lineTo(dx,y-dh+dw/2);c.arc(dx+dw/2,y-dh+dw/2,dw/2,Math.PI,0);c.lineTo(dx+dw,y);c.fill();
    if(r()<.45&&o===0)lights.push({x:dx+dw/2,y:y-dh*.5,r:28*(P.sz||1),col:[255,170,90]})}
  const nw=Math.max(1,Math.floor(w/45));for(let i=0;i<nw;i++){const wx=x+8+(i+.3+r()*.4)*(w-16)/nw,wy=y-h+h*.28,ws=5*(P.sz||1),lit=r()<.55;c.fillStyle=lit?'#ffc46e':rgba(P.dark);c.fillRect(wx,wy,ws,ws*1.2);if(lit&&o===0)lights.push({x:wx+ws/2,y:wy+ws/2,r:20*(P.sz||1),col:[255,180,95]})}
  if(h>60&&r()<.5){c.strokeStyle=rgba(P.roof);c.lineWidth=1.5;const lx=ld>0?x-10:x+w+4;for(let k=0;k<2;k++){c.beginPath();c.moveTo(lx+k*6,y);c.lineTo(lx+k*6+3,y-h-8);c.stroke()}for(let k=y-6;k>y-h;k-=7){c.beginPath();c.moveTo(lx,k);c.lineTo(lx+7,k);c.stroke()}}
  if(smokes&&o===0&&r()<.45)smokes.push({x:x+w*(.3+r()*.4),y:y-h-6})}
function synagogue(c,r,x,y,w,h,P){c.fillStyle=rgba(P.lime);c.fillRect(x,y-h,w,h);stones(c,r,x,y-h,w,h,P.limeS,P.rim,P.ld,.7);
  c.fillStyle=rgba(P.roof);c.beginPath();c.moveTo(x-4,y-h);c.lineTo(x+w/2,y-h-h*.28);c.lineTo(x+w+4,y-h);c.fill();c.fillStyle=rgba(P.rim,.8);c.fillRect(x-4,y-h-1,w+8,2);
  for(let i=0;i<7;i++){const cx=x+6+i*(w-12)/6;c.fillStyle=rgba(P.limeS);c.fillRect(cx-2.5,y-h*.62,5,h*.62);c.fillStyle=rgba(P.dark,.55);c.fillRect(cx+2.5,y-h*.62,4,h*.62);c.fillStyle=rgba(P.rim,.5);c.fillRect(P.ld>0?cx+1.5:cx-2.5,y-h*.62,1.2,h*.62)}
  c.fillStyle=rgba(P.dark,.5);c.fillRect(x,y-h*.64,w,3)}
function rock(c,r,x,y,w,h,P){c.fillStyle=rgba(P.rock);c.beginPath();c.ellipse(x,y,w,h,0,Math.PI,0);c.fill();for(let i=0;i<12;i++){c.fillStyle=rgba(jit(P.rock,r,30),.4);blob(c,x+(r()-.5)*w*1.4,y-r()*h*.8,w*.25,h*.12)}
  c.fillStyle=rgba(P.rim,.45);c.beginPath();c.ellipse(x,y,w*.92,h*.92,0,P.ld>0?-1.3:-2.9,P.ld>0?-.2:-1.8);c.lineWidth=2;c.strokeStyle=rgba(P.rim,.45);c.stroke()}
function reeds(c,r,x,y,h,col,head){for(let i=0;i<30;i++){const bx=x+(r()-.5)*50,hh=h*(.45+r()*.65),bend=(r()-.5)*h*.5;c.strokeStyle=rgba(jit(col,r,16));c.lineWidth=2+r()*4;c.lineCap='round';c.beginPath();c.moveTo(bx,y);c.quadraticCurveTo(bx+bend*.25,y-hh*.6,bx+bend,y-hh);c.stroke();
  if(head&&r()<.18){c.fillStyle=rgba(head);blob(c,bx+bend,y-hh,3,9,bend/h)}}}
function sheep(c,r,x,y,z,P){c.fillStyle=rgba(P.wool);for(let i=0;i<7;i++)blob(c,x+(r()-.5)*z*1.3,y-z*.5+(r()-.5)*z*.4,z*.35,z*.28);c.fillStyle=rgba(P.rim,.5);blob(c,x+z*.2,y-z*.75,z*.4,z*.1);c.fillStyle=rgba(P.head);blob(c,x+z*.8,y-z*.55,z*.22,z*.17)}
function sitter(c,x,y,z,col,rim,ld){c.fillStyle=rgba(col);c.beginPath();c.moveTo(x-z*.5,y);c.lineTo(x-z*.35,y-z*.9);c.lineTo(x+z*.35,y-z*.9);c.lineTo(x+z*.55,y);c.fill();c.fillRect(x-z*.28,y-z*1.4,z*.56,z*.52);c.fillStyle=rgba(rim,.8);c.fillRect(ld>0?x+z*.22:x-z*.28,y-z*1.4,z*.08,z*.5);c.fillRect(ld>0?x+z*.3:x-z*.42,y-z*.9,z*.08,z*.85)}

/* ---------- live effects ---------- */
const sx=f=>vw*f;
function waterFx(y0,y1,cols,sc,glow,seed){const r=rng(seed),S=[];for(let i=0;i<340;i++)S.push({u:r()*TW,y:y0+2+r()**1.6*(y1-y0),l:6+r()*16,p:r()*6.28});
  return c=>{const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,rgba(cols[0]));g.addColorStop(.45,rgba(cols[1]));g.addColorStop(1,rgba(cols[2]));c.fillStyle=g;c.fillRect(0,y0,vw,y1-y0);
    for(const q of S){const d=(q.y-y0)/(y1-y0),sp=.05+d*.55,x=mod(q.u-camX*sp,TW),a=.08+.2*(.5+.5*Math.sin(t*1.6+q.p));c.fillStyle=rgba(sc,a);for(let xx=x-TW;xx<vw+40;xx+=TW)if(xx>-40)blob(c,xx,q.y,q.l*(.4+d),.6+d*1.3)}
    const X=sx(cur.sun.f);for(let y=y0+1;y<y1;y+=2.6){const k=(y-y0)/(y1-y0),w=(5+k*40)*(.5+.5*Math.sin(t*2.2+y*.37)),xo=Math.sin(t*1.3+y*.16)*(2+k*8);c.fillStyle=rgba(glow,.5*(1-k)**1.4);blob(c,X+xo,y,w,1.1+k)}}}
function boat(c,x,y,z,P,bob){c.save();c.translate(x,y+Math.sin(t*1.4+x*.01)*1.5*z);c.rotate(Math.sin(t*1.1+x)*.025*bob);c.scale(z,z);
  c.fillStyle=rgba(P.hull);c.beginPath();c.moveTo(-46,-8);c.quadraticCurveTo(-40,8,0,8);c.quadraticCurveTo(40,8,50,-12);c.lineTo(-46,-8);c.fill();c.fillStyle=rgba(P.rim,.7);c.fillRect(-44,-9,92,2);
  c.strokeStyle=rgba(P.hull);c.lineWidth=2;c.beginPath();c.moveTo(4,-8);c.lineTo(4,-62);c.stroke();c.beginPath();c.moveTo(-24,-56);c.lineTo(30,-66);c.stroke();
  c.fillStyle=rgba(P.sail,.9);c.beginPath();c.moveTo(-22,-56);c.quadraticCurveTo(4,-48,28,-64);c.lineTo(26,-60);c.quadraticCurveTo(4,-42,-20,-52);c.fill();
  c.fillStyle=rgba(P.man);c.fillRect(-26,-22,7,14);c.fillRect(-26.5,-29,8,7);c.fillRect(22,-20,7,12);c.fillRect(21.5,-27,8,7);
  c.strokeStyle=rgba(P.net,.6);c.lineWidth=1;const sw=Math.sin(t*.8)*4;c.beginPath();c.moveTo(30,-24);c.quadraticCurveTo(52+sw,-14,62+sw,6);c.stroke();
  c.restore();c.fillStyle=rgba(P.sail,.12);blob(c,x,y+11*z,46*z,2.5*z)}
function tiled(u,sp,pad,fn){const x=mod(u-camX*sp,TW);for(let xx=x-TW;xx<vw+pad;xx+=TW)if(xx>-pad)fn(xx)}
function birdsFx(n,col,seed,ymax){const r=rng(seed),B=[];for(let i=0;i<n;i++)B.push({u:r()*2000,y:50+r()*ymax,v:18+r()*30,p:r()*6.28,z:.6+r()*.7});
  return c=>{c.strokeStyle=rgba(col,.85);c.lineCap='round';for(const b of B){const x=mod(b.u+t*b.v-camX*.25*b.z,vw+300)-150,y=b.y+Math.sin(t*.7+b.p)*6,f=Math.sin(t*7*b.z+b.p)*5*b.z,w=9*b.z;c.lineWidth=1.6*b.z;c.beginPath();c.moveTo(x-w,y-f);c.quadraticCurveTo(x-w*.4,y-2,x,y);c.quadraticCurveTo(x+w*.4,y-2,x+w,y-f);c.stroke()}}}
function cloudsFx(P,seed){const r=rng(seed),C=[];for(let i=0;i<P.n;i++)C.push({u:r()*2400,y:P.ymin+r()*(P.ymax-P.ymin),v:4+r()*7,sp:.02+r()*.03,k:i%4,z:.6+r()*.7});
  return c=>{for(const q of C){const img=cur.clouds[q.k],w=img.width/s*q.z,h=img.height/s*q.z,x=mod(q.u+t*q.v-camX*q.sp,vw+w+200)-w-100;c.globalAlpha=P.a??1;c.drawImage(img,x,q.y-h/2,w,h);c.globalAlpha=1}}}
function shaftsFx(y,col,a){return c=>{const X=sx(cur.sun.f),Y=cur.sun.y;c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<7;i++){const ang=1.5708+(i-3)*.24+Math.sin(t*.15+i*1.7)*.05,w=.05+.03*Math.sin(i*2.3),L=y+200;const g=c.createRadialGradient(X,Y,10,X,Y,L);g.addColorStop(0,rgba(col,a*(.6+.4*Math.sin(t*.4+i))));g.addColorStop(1,rgba(col,0));c.fillStyle=g;
    c.beginPath();c.moveTo(X,Y);c.lineTo(X+Math.cos(ang-w)*L,Y+Math.sin(ang-w)*L);c.lineTo(X+Math.cos(ang+w)*L,Y+Math.sin(ang+w)*L);c.fill()}c.restore()}}
function motesFx(n,col,y0,y1,sp,blink,seed){const r=rng(seed),M=[];for(let i=0;i<n;i++)M.push({u:r()*3000,y:y0+r()*(y1-y0),p:r()*6.28,z:.5+r()});
  return c=>{c.save();c.globalCompositeOperation='lighter';for(const m of M){const x=mod(m.u-camX*sp*m.z+Math.sin(t*.5+m.p)*24,vw+40)-20,y=m.y+Math.sin(t*.8+m.p*2)*12,a=blink?Math.max(0,Math.sin(t*1.3+m.p*3))**3:.5+.4*Math.sin(t*2+m.p);
    const g=c.createRadialGradient(x,y,0,x,y,6*m.z);g.addColorStop(0,rgba(col,.9*a));g.addColorStop(1,rgba(col,0));c.fillStyle=g;c.fillRect(x-7*m.z,y-7*m.z,14*m.z,14*m.z)}c.restore()}}
function smokeFx(st,sp){return c=>{for(const m of st.smokes)tiled(m.x,sp,120,x=>{for(let k=0;k<9;k++){const a=mod(t*.18+k/9,1),px=x+Math.sin(a*5+k)*5+a*30,py=m.y-a*95;c.fillStyle=`rgba(150,128,135,${.16*(1-a)})`;blob(c,px,py,4+a*16,3+a*12)}})}}
function starsFx(seed){const r=rng(seed),S=[];for(let i=0;i<220;i++)S.push({f:r(),y:r()**1.5*330,z:r()**3*1.6+.4,p:r()*6.28});let shoot=-1,sxp=0,syp=0;
  return c=>{for(const q of S){const a=.35+.65*(.5+.5*Math.sin(t*(1+q.z)+q.p));c.fillStyle=`rgba(235,240,255,${a})`;c.fillRect(q.f*vw,q.y,q.z,q.z)}
    if(shoot<0&&Math.random()<.004){shoot=0;sxp=vw*(.15+Math.random()*.5);syp=30+Math.random()*90}
    if(shoot>=0){shoot+=1/60;const k=shoot/.9,x=sxp+k*220,y=syp+k*90;const g=c.createLinearGradient(x-90,y-37,x,y);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,`rgba(255,255,255,${.9*(1-k)})`);c.strokeStyle=g;c.lineWidth=1.6;c.beginPath();c.moveTo(x-90,y-37);c.lineTo(x,y);c.stroke();if(k>=1)shoot=-1}}}

/* ---------- scenes ---------- */
const SC={
galilee:{place:'Sea of Galilee, dawn',verse:'"Follow me, and I will make you fishers of men."',ref:'Matthew 4:19',
  sky:[[0,'#53649c'],[.32,'#b78fb0'],[.58,'#f0ab8a'],[.8,'#ffd49c'],[1,'#ffe9c6']],sun:{f:.7,y:262,r:20,core:'#fff6e0',glow:'#ffc890',ga:.8},
  cloud:{lit:'#ffe4c8',sh:'#b088a4',n:7,ymin:50,ymax:210},tint:['#ffc8a0',.08],gy:468,
  note:'<b>Layers, back to front:</b> far Golan hills (barely move, heavy blur), a nearer ridge, the lake with live shimmer and the sun’s reflection, distant boats, a fishing boat casting its net, an olive-tree spit (slight blur), the pebbly shore you walk on (sharp), then reeds and rocks rushing past in front (strong blur). Gulls and clouds drift on their own.',
  build(){const P={trunk:'#4d3e36',dk:'#4f5a46',lt:'#b0ad7c',rim:'#ffd8a6',ld:1,rock:'#6e6458'};return[
  {t:'fx',d:cloudsFx(this.cloud,5)},{t:'fx',d:birdsFx(7,'#5b4a5e',6,150)},
  {t:'tile',sp:.035,blur:3.6,y0:190,seed:11,paint(c,r){const f=ridge(r,256,[[2,16],[5,9],[11,4],[27,1.5]]);band(c,r,f,306,'#9c8db6','#d6aab2',{dens:.7,sw:14,rim:'#ffdcb8',rimA:.45,j:14});haze(c,250,306,'#ffe0b8',.6)}},
  {t:'tile',sp:.08,blur:2.6,y0:220,seed:12,paint(c,r){const f=ridge(r,290,[[3,12],[7,7],[19,2.5]]);band(c,r,f,306,'#8a779c','#bb92a0',{dens:.8,sw:12,rim:'#ffd0a8',rimA:.4});haze(c,276,306,'#ffd8b0',.45)}},
  {t:'fx',d:waterFx(300,470,['#ffdcb2','#d9a2ad','#6f6996'],'#fff3da','#ffe2b0',13)},
  {t:'fx',d:c=>{for(const u of[180,760,1240])tiled(u,.1,40,x=>boat(c,x,318,.32,{hull:'#7a5f78',rim:'#ffd6a8',sail:'#f4d8c4',man:'#7a5f78',net:'#7a5f78'},.5))}},
  {t:'fx',d:c=>tiled(700,.3,140,x=>boat(c,x,388,1,{hull:'#3f2f2c',rim:'#ffcf96',sail:'#f3e0cc',man:'#2f2424',net:'#e8d6c0'},1))},
  {t:'tile',sp:.6,blur:1.3,y0:200,seed:21,paint(c,r){const f=ridge(r,436,[[3,7],[8,3],[21,1]]);
    for(let i=0;i<9;i++){const x=r()*TW,sd=r()*1e9|0;W(x,xx=>rock(c,rng(sd),xx,f(xx)-2-r()*0,10+rng(sd)()*18,6+rng(sd)()*8,P))}
    band(c,r,f,560,'#8f8763','#4c463e',{dens:1,sw:9,rim:'#ffcf9c',rimA:.6});
    for(let x=60;x<TW-40;x+=150+r()*260){const sd=r()*1e9|0,z=55+r()*45,cy=r()<.3;W(x,xx=>cy?cypress(c,rng(sd),xx,f(xx)+4,z*1.7,P):olive(c,rng(sd),xx,f(xx)+4,z,P))}}},
  {t:'fx',d:shaftsFx(470,'#ffd9a8',.14)},
  {t:'tile',sp:1,blur:0,y0:430,seed:31,paint(c,r){const f=ridge(r,462,[[4,3],[13,1.5]]);band(c,r,f,580,'#e0b890','#7a5c4a',{dens:1.6,sw:9,rim:'#fff1d8',rimA:.8,rimD:2});
    for(let i=0;i<500;i++){const x=r()*TW,y=f(x)+4+r()*8;c.fillStyle=rgba(jit('#9a7a64',r,20),.25);W(x,xx=>blob(c,xx,y,6+r()*10,1.2))}
    for(let i=0;i<220;i++){const x=r()*TW,y=f(x)+12+r()**.8*68,z=1.5+r()*4,col=jit(r()<.5?'#8b7a6c':'#5e534c',r,30);W(x,xx=>{c.fillStyle=rgba(col);blob(c,xx,y,z*1.3,z*.8);c.fillStyle='rgba(255,236,205,.55)';blob(c,xx+z*.4,y-z*.35,z*.5,z*.25)})}
    for(let k=0;k<2;k++){const x=300+k*800+r()*200;W(x,xx=>{c.fillStyle='#4a3a30';c.fillRect(xx,f(xx)-44,5,48);c.fillRect(xx+90,f(xx+90)-40,5,44);c.strokeStyle='rgba(70,58,50,.75)';c.lineWidth=1;
      for(let j=0;j<9;j++){c.beginPath();c.moveTo(xx+2,f(xx)-42+j*4);c.quadraticCurveTo(xx+47,f(xx)-10+j*3,xx+92,f(xx+90)-38+j*4);c.stroke()}for(let j=0;j<12;j++){c.beginPath();c.moveTo(xx+6+j*7.5,f(xx)-40+Math.sin(j/11*3.14)*20);c.lineTo(xx+6+j*7.5,f(xx)-8+Math.sin(j/11*3.14)*20);c.stroke()}
      c.fillStyle='#8a5e3a';blob(c,xx+130,f(xx)+2,14,8);c.fillStyle='#ad7a4c';blob(c,xx+130,f(xx)-4,12,3)})}}},
  {t:'hero'},
  {t:'tile',sp:1.18,blur:6,y0:250,seed:41,paint(c,r){for(let x=80;x<TW;x+=330+r()*420){const sd=r()*1e9|0,big=r()<.35;W(x,xx=>{const q=rng(sd);if(big)rock(c,q,xx,600,90+q()*50,80,{rock:'#2c2626',rim:'#ffcf9c',ld:1});reeds(c,q,xx+(big?60:0),570,140+q()*120,'#363626','#5b4030')})}}}
  ]}},
capernaum:{place:'Capernaum, sunset',verse:'"And they went into Capernaum; and straightway on the sabbath day he entered into the synagogue, and taught."',ref:'Mark 1:21',
  sky:[[0,'#2a2a5e'],[.3,'#7a3d6e'],[.55,'#d65f4c'],[.76,'#f79a4a'],[.92,'#ffcf7a'],[1,'#ffe0a0']],sun:{f:.28,y:276,r:30,core:'#fff1c4',glow:'#ff9a4a',ga:.95},
  cloud:{lit:'#ffb27a',sh:'#7a3f6a',n:6,ymin:60,ymax:200},tint:['#ff9a6a',.14],gy:472,
  note:'<b>Layers, back to front:</b> purple far hills, a strip of lake catching the sun, a distant hillside of black basalt houses with the white limestone synagogue (blurred), the near town street with lamplit windows and cooking smoke, the basalt paving you walk on, then palms and clay jars sweeping past in front. Warm dust floats in the light.',
  build(){const far={wall:'#3b2f38',stone:'#4c3f48',roof:'#2c2329',rim:'#ff9a5a',dark:'#1b1418',ld:-1,sz:.55,lime:'#e6c49c',limeS:'#d4ae86'},near={wall:'#29262b',stone:'#3d393f',roof:'#1f1c20',rim:'#ffa062',dark:'#120f12',ld:-1,sz:1},pf={trunk:'#3a2e30',leaf:'#2c2a24',rim:'#ffa062',ld:-1},pn={trunk:'#2a2224',leaf:'#1f2119',rim:'#ffa062',ld:-1};const self=this;const nearSt={smokes:[]};return[
  {t:'fx',d:cloudsFx(this.cloud,7)},{t:'fx',d:birdsFx(6,'#2a1a2a',8,170)},
  {t:'tile',sp:.035,blur:3.4,y0:190,seed:51,paint(c,r){const f=ridge(r,268,[[2,18],[4,8],[13,3]]);band(c,r,f,306,'#6a4672','#b2647a',{dens:.7,sw:14,rim:'#ffb47a',rimA:.45,ld:-1});haze(c,256,306,'#ffae78',.55)}},
  {t:'fx',d:waterFx(300,372,['#ffd08a','#e08a6a','#7d4566'],'#fff0c8','#ffd28a',53)},
  {t:'tile',sp:.22,blur:1.8,y0:160,seed:61,paint(c,r,L){const f=ridge(r,356,[[3,3],[9,2]]);band(c,r,f,470,'#4a3346','#2c2030',{dens:.6,sw:8,rim:'#ff9a5a',rimA:.5,ld:-1});
    let x=10;while(x<TW-20){const sd=r()*1e9|0;if(x>700&&x<760){const X=x;W(X,(xx)=>synagogue(c,rng(sd),xx,f(xx)+3,120,58,far));x+=140;continue}const w=22+r()*40,h=16+r()*30,pal=r()<.25;
      W(x,(xx,o)=>{const q=rng(sd);house(c,q,xx,f(xx)+3,w,h,far,L,o);if(pal)palm(c,q,xx+w+8,f(xx)+4,58+q()*20,pf)});x+=w+2+r()*26}
    haze(c,300,470,'#e8806a',.18)}},
  {t:'tile',sp:.55,blur:.6,y0:110,seed:71,st:nearSt,paint(c,r,L){const f=ridge(r,456,[[3,3],[7,2]]);band(c,r,f,580,'#3d3236','#211b1e',{dens:.8,sw:10,rim:'#ff9a5a',rimA:.5,ld:-1});
    let x=20;while(x<TW-60){const sd=r()*1e9|0,w=70+r()*80,h=50+r()*80,two=r()<.4,pl=r()<.45,gap=20+r()*110;
      W(x,(xx,o)=>{const q=rng(sd);house(c,q,xx,f(xx)+4,w,h,near,L,o,nearSt.smokes);if(two)house(c,q,xx+w*.15,f(xx)+4-h,w*.55,h*.5,near,L,o,nearSt.smokes);if(pl)palm(c,q,xx+w+gap*.5,f(xx)+6,120+q()*60,pn)});x+=w+gap}}},
  {t:'fx',near:1,d:c=>smokeFx(nearSt,.55)(c)},
  {t:'fx',d:shaftsFx(470,'#ffb070',.16)},
  {t:'tile',sp:1,blur:0,y0:440,seed:81,paint(c,r){const f=ridge(r,466,[[5,2],[11,1]]);band(c,r,f,580,'#5e4b48','#231d20',{dens:.6,sw:9,rim:'#ffb27a',rimA:.7,ld:-1,rimD:2});
    for(let row=0;row<7;row++){const y0=470+row*11+row*row*.8,hh=8+row*1.6;for(let x=-r()*30;x<TW+40;){const w=22+r()*30+row*4,X=x;const col=jit('#3e3638',r,24);W(X,xx=>{c.fillStyle=rgba(col);c.beginPath();c.roundRect(xx,f(xx)-466+y0,w,hh,3);c.fill();c.fillStyle='rgba(255,170,110,.32)';c.fillRect(xx+2,f(xx)-466+y0,w-4,1.4)});x+=w+2.5}}}},
  {t:'hero'},
  {t:'fx',d:motesFx(55,'#ffd59a',120,470,.9,false,83)},
  {t:'tile',sp:1.18,blur:6,y0:40,seed:91,paint(c,r){for(let x=60;x<TW;x+=560+r()*520){const sd=r()*1e9|0,k=r();W(x,xx=>{const q=rng(sd);if(k<.22)palm(c,q,xx,620,560,{trunk:'#1c1416',leaf:'#181512',rim:'#ff9a5a',ld:-1});
      else{for(let j=0;j<3;j++){const jx=xx+j*46,jh=50+q()*30;c.fillStyle='#2a1a16';c.beginPath();c.ellipse(jx,560-jh*.4,22,jh*.6,0,0,6.28);c.fill();c.fillRect(jx-9,560-jh*1.05,18,12);c.fillStyle='rgba(255,150,90,.35)';c.beginPath();c.ellipse(jx-8,560-jh*.45,5,jh*.45,0,0,6.28);c.fill()}}})}}}
  ]}},
night:{place:'A Galilean hillside, night',verse:'"He went out into a mountain to pray, and continued all night in prayer to God."',ref:'Luke 6:12',
  sky:[[0,'#060a1c'],[.45,'#121d46'],[.8,'#2a376a'],[1,'#3c4778']],sun:{f:.76,y:104,r:19,core:'#f6f2de',glow:'#9fb3ff',ga:.55,moon:1},
  cloud:{lit:'#6470a6',sh:'#1b2246',n:5,ymin:70,ymax:230,a:.55},tint:['#3a4a88',.42],gy:470,
  note:'<b>Layers, back to front:</b> twinkling stars and the moon (fixed, like real sky), far hills with village lamps, a moonlit pasture with a sleeping flock, the near slope where the disciples sit by a crackling fire under olive trees, the grassy path, then tall grass and thistles in front. Fireflies blink, and now and then a shooting star crosses.',
  build(){const P={trunk:'#0b121a',dk:'#0c1520',lt:'#26384f',rim:'#a6bce8',rimA:.35,ld:1,rock:'#1a2430'};return[
  {t:'fx',d:starsFx(101)},{t:'fx',d:cloudsFx(this.cloud,102)},
  {t:'tile',sp:.03,blur:2.6,y0:200,seed:111,paint(c,r,L){const f=ridge(r,316,[[2,20],[5,9],[14,3]]);band(c,r,f,440,'#1f2856','#2a3466',{dens:.7,sw:14,rim:'#8ea2e6',rimA:.3});haze(c,300,440,'#3c4778',.4);
    for(let k=0;k<3;k++){const cx=200+k*520+r()*200;for(let j=0;j<6;j++){const x=cx+(r()-.5)*70,y=f(cx)+14+r()*18;c.fillStyle='#ffcf80';c.fillRect(x,y,2,2);L.push({x,y,r:9,col:[255,190,110]})}}}},
  {t:'tile',sp:.18,blur:1.3,y0:250,seed:121,paint(c,r){const f=ridge(r,382,[[2,22],[6,8],[15,3]]);band(c,r,f,520,'#1b2b40','#0f1828',{dens:.8,sw:11,rim:'#a9bfea',rimA:.22});
    for(let k=0;k<4;k++){const cx=r()*TW;for(let j=0;j<7;j++){const x=cx+(r()-.5)*120,sd=r()*1e9|0;W(x,xx=>sheep(c,rng(sd),xx,f(xx)+16+rng(sd)()*30,9,{wool:'#5d6a8e',rim:'#c8d6f6',head:'#141a26'}))}}
    for(let i=0;i<6;i++){const x=r()*TW,sd=r()*1e9|0;W(x,xx=>cypress(c,rng(sd),xx,f(xx)+6,40+rng(sd)()*30,P))}}},
  {t:'tile',sp:.55,blur:.5,y0:110,seed:131,paint(c,r,L){const f=ridge(r,452,[[2,10],[5,6],[13,2]]);band(c,r,f,580,'#15212f','#0a121c',{dens:.9,sw:10,rim:'#9fb6e6',rimA:.28});
    for(let x=40;x<TW-40;x+=180+r()*240){const sd=r()*1e9|0,z=70+r()*50;W(x,xx=>olive(c,rng(sd),xx,f(xx)+5,z,P))}
    const fx=900;W(fx,(xx,o)=>{const y=f(xx)+6;c.fillStyle='#2a1a12';c.fillRect(xx-12,y-4,24,4);c.save();c.translate(xx,y-3);c.rotate(.4);c.fillRect(-12,-2,24,4);c.restore();
      for(const[d,z]of[[-46,30],[-24,26],[40,30],[64,28]])sitter(c,xx+d,y,z*.8,'#0a0c12','#ff9a50',d<0?1:-1);if(o===0)L.push({x:xx,y:y-8,r:120,col:[255,140,60],fire:1})})}},
  {t:'fx',d:shaftsFx(470,'#a8b8ff',.05)},
  {t:'tile',sp:1,blur:0,y0:440,seed:141,paint(c,r){const f=ridge(r,466,[[4,3],[11,1.5]]);band(c,r,f,580,'#1f3330','#0a1210',{dens:1.2,sw:9,rim:'#b5c8ee',rimA:.55,rimD:2});
    for(let i=0;i<1400;i++){const x=r()*TW,y=f(x)+r()**.7*80,h=4+r()*9,b=(r()-.5)*5,col=jit('#2a4440',r,24);W(x,xx=>{c.strokeStyle=rgba(col,.8);c.lineWidth=1.2;c.beginPath();c.moveTo(xx,y);c.lineTo(xx+b,y-h);c.stroke();if(y<f(xx)+16){c.fillStyle='rgba(190,210,250,.5)';c.fillRect(xx+b-.5,y-h,1.2,1.5)}})}}},
  {t:'hero'},
  {t:'fx',d:motesFx(40,'#e8ff9a',250,500,.8,true,151)},
  {t:'tile',sp:1.18,blur:5.5,y0:280,seed:161,paint(c,r){for(let x=50;x<TW;x+=280+r()*380){const sd=r()*1e9|0;W(x,xx=>{const q=rng(sd);reeds(c,q,xx,575,120+q()*130,'#060b0d',null);if(q()<.5){c.strokeStyle='#05090b';c.lineWidth=3;c.beginPath();c.moveTo(xx+40,575);c.lineTo(xx+46,400);c.stroke();c.fillStyle='#070c10';blob(c,xx+46,396,12,10);c.fillStyle='rgba(160,140,220,.35)';blob(c,xx+46,388,8,4)}})}}}
  ]}}
};

/* ---------- prologue scenes (Nazareth, hill country, the road, Bethlehem, Jerusalem, the garden) ---------- */
const N_SKY={sky:[[0,'#050918'],[.45,'#101a40'],[.8,'#24305e'],[1,'#36406e']],sun:{f:.2,y:96,r:16,core:'#f6f2de',glow:'#9fb3ff',ga:.45,moon:1},cloud:{lit:'#5a669a',sh:'#18203e',n:4,ymin:70,ymax:220,a:.5},tint:['#3a4a88',.4],gy:468};
const VPAL={
 morn:{sky:[[0,'#7c9cc8'],[.4,'#c8c6d6'],[.7,'#f6dcb6'],[1,'#fff0d4']],sun:{f:.82,y:250,r:22,core:'#fff8e6',glow:'#ffe2a8',ga:.75},cloud:{lit:'#fff2de',sh:'#b8a8c0',n:6,ymin:50,ymax:200},tint:['#ffe0b0',.06],gy:468,
  far:['#9aa0c0','#d8c4c0'],farRim:'#fff0d8',mid:['#a8a07a','#7c7458'],midRim:'#fff0c8',near:['#8a8460','#5a5440'],grd:['#e4c8a0','#8a6c54'],rim:'#fff2d6',hz:'#fff0d8',
  hf:{wall:'#d8c6a6',stone:'#e2d2b4',roof:'#9a8468',rim:'#fff4dc',dark:'#5a4a40',ld:1,sz:.6},hn:{wall:'#cbb594',stone:'#d8c4a2',roof:'#7a6450',rim:'#fff2d6',dark:'#4a3a30',ld:1,sz:1},
  tree:{trunk:'#5a4a3e',dk:'#5a6448',lt:'#b8b484',rim:'#fff0c8',ld:1,rock:'#8a7e6a'},fg:'#4a4232',shaft:'#fff0c8',mote:'#fff4d0'},
 dusk:{sky:[[0,'#3a3a72'],[.35,'#8a5a8a'],[.62,'#e88a6a'],[.85,'#ffc488'],[1,'#ffe0b0']],sun:{f:.18,y:300,r:24,core:'#fff0c8',glow:'#ff9a5a',ga:.9},cloud:{lit:'#ffb88a',sh:'#6a4a72',n:6,ymin:60,ymax:200},tint:['#ff9a6a',.12],gy:468,
  far:['#5e4a76','#a8708a'],farRim:'#ffb480',mid:['#5a4a52','#3a3038'],midRim:'#ffa070',near:['#463a3e','#2a2226'],grd:['#7a6052','#2e2420'],rim:'#ffb888',hz:'#ffa878',
  hf:{wall:'#6a5050',stone:'#7a6060',roof:'#3a2a2e',rim:'#ffa070',dark:'#24181c',ld:-1,sz:.6},hn:{wall:'#5a4644',stone:'#6c5654',roof:'#2c2224',rim:'#ffa878',dark:'#1a1214',ld:-1,sz:1},
  tree:{trunk:'#2e2426',dk:'#2e3028',lt:'#6a5e4a',rim:'#ffa070',ld:-1,rock:'#4a3e3e'},fg:'#1e1618',shaft:'#ffb070',mote:'#ffd59a'},
 night:{...N_SKY,
  far:['#1c2452','#28305e'],farRim:'#8ea2e6',mid:['#1a2840','#0e1828'],midRim:'#a9bfea',near:['#152030','#0a121c'],grd:['#2a3440','#0c1218'],rim:'#b5c8ee',hz:'#3c4778',
  hf:{wall:'#26304a',stone:'#2e3854',roof:'#141a2a',rim:'#8ea2e6',dark:'#0a0e18',ld:1,sz:.6},hn:{wall:'#222a3c',stone:'#2c3448',roof:'#10141e',rim:'#a6bce8',dark:'#080b12',ld:1,sz:1},
  tree:{trunk:'#0b121a',dk:'#0c1520',lt:'#26384f',rim:'#a6bce8',rimA:.35,ld:1,rock:'#1a2430'},fg:'#05090b',shaft:'#a8b8ff',mote:'#e8ff9a'}};
const isN=P=>!!P.sun.moon;
function skyFx(P,seed){return isN(P)?[{t:'fx',d:starsFx(seed)},{t:'fx',d:cloudsFx(P.cloud,seed+1)}]:[{t:'fx',d:cloudsFx(P.cloud,seed)},{t:'fx',d:birdsFx(5,'#5b4a5e',seed+2,150)}]}
function farHills(P,seed,base=290){return{t:'tile',sp:.035,blur:3.4,y0:190,seed,paint(c,r,L){const f=ridge(r,base,[[2,16],[5,9],[11,4],[27,1.5]]);band(c,r,f,330,P.far[0],P.far[1],{dens:.7,sw:14,rim:P.farRim,rimA:.4,ld:P.hf.ld,j:14});haze(c,base-30,330,P.hz,.5);
  if(isN(P))for(let k=0;k<3;k++){const cx=150+k*540+r()*200;for(let j=0;j<5;j++){const x=cx+(r()-.5)*60,y=f(cx)+16+r()*14;c.fillStyle='#ffcf80';c.fillRect(x,y,2,2);L.push({x,y,r:8,col:[255,190,110]})}}}}}
function ground(P,seed,o={}){return{t:'tile',sp:1,blur:0,y0:440,seed,paint(c,r){const f=ridge(r,464,[[4,3],[13,1.5]]);band(c,r,f,580,P.grd[0],P.grd[1],{dens:1.5,sw:9,rim:P.rim,rimA:.7,rimD:2,ld:P.hf.ld});
  if(o.slabs)for(let row=0;row<7;row++){const y0=470+row*11+row*row*.8,hh=8+row*1.6;for(let x=-r()*30;x<TW+40;){const w=26+r()*30+row*5,X=x,col=jit(o.slabs,r,18);W(X,xx=>{c.fillStyle=rgba(col);c.beginPath();c.roundRect(xx,f(xx)-464+y0,w,hh,2);c.fill();c.fillStyle=rgba(P.rim,.35);c.fillRect(xx+2,f(xx)-464+y0,w-4,1.4)});x+=w+2.5}}
  else for(let i=0;i<260;i++){const x=r()*TW,y=f(x)+10+r()**.8*70,z=1.4+r()*3.6,col=jit(mix(P.grd[0],P.grd[1],.6),r,30);W(x,xx=>{c.fillStyle=rgba(col);blob(c,xx,y,z*1.3,z*.8);c.fillStyle=rgba(P.rim,.4);blob(c,xx+z*.4,y-z*.35,z*.5,z*.25)})}
  if(o.grass)for(let i=0;i<900;i++){const x=r()*TW,y=f(x)+r()**.7*70,h=4+r()*9,b=(r()-.5)*5,col=jit(o.grass,r,24);W(x,xx=>{c.strokeStyle=rgba(col,.8);c.lineWidth=1.2;c.beginPath();c.moveTo(xx,y);c.lineTo(xx+b,y-h);c.stroke()})}
  if(o.flowers)for(let i=0;i<160;i++){const x=r()*TW,y=f(x)+4+r()*60,col=o.flowers[i%o.flowers.length];W(x,xx=>{c.fillStyle=col;blob(c,xx,y,2.2,1.8)})}}}}
function fgTile(P,seed,kind){return{t:'tile',sp:1.18,blur:6,y0:250,seed,paint(c,r){for(let x=80;x<TW;x+=420+r()*480){const sd=r()*1e9|0,big=r()<.4;W(x,xx=>{const q=rng(sd);
  if(kind==='jars'&&big){for(let j=0;j<2;j++){const jx=xx+j*50,jh=60+q()*30;c.fillStyle=P.fg;c.beginPath();c.ellipse(jx,570-jh*.4,24,jh*.6,0,0,6.28);c.fill();c.fillRect(jx-9,570-jh*1.05,18,12)}}
  else if(big)rock(c,q,xx,600,90+q()*50,80,{rock:P.fg,rim:P.rim,ld:P.hf.ld});reeds(c,q,xx+(big?70:0),585,45+q()*45,P.fg,null)})}}}}
const mote=(P,s)=>({t:'fx',d:motesFx(isN(P)?30:45,P.mote,200,480,.8,isN(P),s)});

function village(P){return{...P,build(){const T=P.tree;return[...skyFx(P,201),farHills(P,211),
  {t:'tile',sp:.2,blur:1.6,y0:170,seed:221,paint(c,r,L){const f=ridge(r,372,[[2,14],[5,6],[13,2]]);band(c,r,f,470,P.mid[0],P.mid[1],{dens:.7,sw:9,rim:P.midRim,rimA:.45,ld:P.hf.ld});
    let x=30;while(x<TW-30){const sd=r()*1e9|0,w=24+r()*36,h=16+r()*22,tr=r();W(x,(xx,o)=>{const q=rng(sd);house(c,q,xx,f(xx)+4,w,h,P.hf,L,o);if(tr<.35)cypress(c,q,xx+w+7,f(xx)+5,34+q()*22,T)});x+=w+6+r()*60}
    haze(c,330,470,P.hz,.16)}},
  {t:'tile',sp:.55,blur:.5,y0:110,seed:231,paint(c,r,L){const f=ridge(r,452,[[3,4],[7,2]]);band(c,r,f,580,P.near[0],P.near[1],{dens:.8,sw:10,rim:P.rim,rimA:.5,ld:P.hf.ld});
    let x=10;while(x<TW-60){const sd=r()*1e9|0,w=80+r()*70,h=60+r()*50,ol=r()<.6,gap=60+r()*170;W(x,(xx,o)=>{const q=rng(sd);house(c,q,xx,f(xx)+4,w,h,P.hn,L,o);if(ol)olive(c,q,xx+w+gap*.5,f(xx)+6,70+q()*40,T)});x+=w+gap}}},
  ...(isN(P)?[]:[{t:'fx',d:shaftsFx(470,P.shaft,.12)}]),ground(P,241),{t:'hero'},mote(P,251),fgTile(P,261,'jars')]}}}

function hills(P){return{...P,build(){const T=P.tree;return[...skyFx(P,301),farHills(P,311,300),
  {t:'tile',sp:.2,blur:1.5,y0:170,seed:321,paint(c,r){const f=ridge(r,350,[[2,26],[4,10],[11,3]]);band(c,r,f,470,P.mid[0],P.mid[1],{dens:.6,sw:9,rim:P.midRim,rimA:.45,ld:P.hf.ld});
    for(let k=1;k<10;k++){c.strokeStyle=rgba(P.midRim,.22);c.lineWidth=1.4;c.beginPath();for(let x=-PAD;x<TW+PAD;x+=6){const y=f(x)+k*12+Math.sin(x*.01+k)*2;x<=-PAD?c.moveTo(x,y):c.lineTo(x,y)}c.stroke();
      for(let x=0;x<TW;x+=9+r()*7){c.fillStyle=rgba(jit(T.dk,r,20),.7);W(x,xx=>blob(c,xx,f(xx)+k*12-2,2.4,1.8))}}
    for(let i=0;i<12;i++){const x=r()*TW,sd=r()*1e9|0;W(x,xx=>olive(c,rng(sd),xx,f(xx)+6,26+rng(sd)()*14,T))}}},
  {t:'tile',sp:.55,blur:.5,y0:110,seed:331,paint(c,r,L){const f=ridge(r,454,[[3,4],[7,2]]);band(c,r,f,580,P.near[0],P.near[1],{dens:.8,sw:10,rim:P.rim,rimA:.5,ld:P.hf.ld});
    W(980,(xx,o)=>{const q=rng(7);house(c,q,xx,f(xx)+4,170,110,P.hn,L,o);house(c,q,xx+20,f(xx)+4-110,90,50,P.hn,L,o)});
    for(let x=60;x<TW-40;x+=200+r()*240){if(x>900&&x<1200)continue;const sd=r()*1e9|0;W(x,xx=>olive(c,rng(sd),xx,f(xx)+6,80+rng(sd)()*40,T))}}},
  {t:'fx',d:shaftsFx(470,P.shaft,.12)},ground(P,341,{grass:'#7a7848'}),{t:'hero'},mote(P,351),fgTile(P,361)]}}}

function road(P){return{...P,build(){const T=P.tree;return[...skyFx(P,401),farHills(P,411,300),
  {t:'tile',sp:.18,blur:1.4,y0:170,seed:421,paint(c,r,L){const f=ridge(r,384,[[1,24],[3,10],[9,3]]);band(c,r,f,470,P.mid[0],P.mid[1],{dens:.7,sw:9,rim:P.midRim,rimA:.4,ld:P.hf.ld});
    const bx=1020;for(let i=0;i<14;i++){const x=bx+(i%7)*26+(r()-.5)*8,w=18+r()*14,h=12+r()*14,sd=r()*1e9|0;W(x,(xx,o)=>house(c,rng(sd),xx,f(bx+90)-(i<7?0:14)+4,w,h,{...P.hf,sz:.45},L,o))}
    for(let i=0;i<10;i++){const x=r()*TW,sd=r()*1e9|0;W(x,xx=>olive(c,rng(sd),xx,f(xx)+6,18+rng(sd)()*10,T))}}},
  {t:'tile',sp:.55,blur:.5,y0:110,seed:431,paint(c,r){const f=ridge(r,456,[[2,6],[6,3]]);band(c,r,f,580,P.near[0],P.near[1],{dens:.8,sw:10,rim:P.rim,rimA:.5,ld:P.hf.ld});
    for(let i=0;i<10;i++){const x=r()*TW,sd=r()*1e9|0;W(x,xx=>rock(c,rng(sd),xx,f(xx)+2,18+rng(sd)()*30,12+rng(sd)()*14,{rock:T.rock,rim:P.rim,ld:P.hf.ld}))}
    for(let x=80;x<TW;x+=260+r()*300){const sd=r()*1e9|0,p=r()<.4;W(x,xx=>p?palm(c,rng(sd),xx,f(xx)+6,110+rng(sd)()*40,{trunk:T.trunk,leaf:T.dk,rim:P.rim,ld:P.hf.ld}):olive(c,rng(sd),xx,f(xx)+6,60+rng(sd)()*30,T))}}},
  ...(isN(P)?[]:[{t:'fx',d:shaftsFx(470,P.shaft,.12)}]),ground(P,441),{t:'hero'},mote(P,451),fgTile(P,461)]}}}

function bethlehem(P){return{...P,build(){const T=P.tree;return[...skyFx(P,501),farHills(P,511,300),
  {t:'tile',sp:.2,blur:1.6,y0:170,seed:521,paint(c,r,L){const f=ridge(r,368,[[2,18],[5,6]]);band(c,r,f,470,P.mid[0],P.mid[1],{dens:.7,sw:9,rim:P.midRim,rimA:.4,ld:1});
    let x=20;while(x<TW-20){const sd=r()*1e9|0,w=22+r()*30,h=16+r()*26;W(x,(xx,o)=>house(c,rng(sd),xx,f(xx)+4,w,h,P.hf,L,o));x+=w+2+r()*20}}},
  {t:'tile',sp:.55,blur:.5,y0:110,seed:531,paint(c,r,L){const f=ridge(r,454,[[3,3],[7,2]]);band(c,r,f,580,P.near[0],P.near[1],{dens:.8,sw:10,rim:P.rim,rimA:.4,ld:1});
    let x=10;while(x<TW-60){if(x>1050&&x<1450){x=1450;continue}const sd=r()*1e9|0,w=80+r()*70,h=70+r()*60,two=r()<.45;W(x,(xx,o)=>{const q=rng(sd);house(c,q,xx,f(xx)+4,w,h,P.hn,L,o);if(two)house(c,q,xx+w*.2,f(xx)+4-h,w*.55,h*.5,P.hn,L,o)});x+=w+20+r()*60}
    W(1250,(xx,o)=>{const y=f(xx)+4;c.fillStyle=rgba(T.rock);c.beginPath();c.moveTo(xx-200,y);c.quadraticCurveTo(xx-170,y-170,xx-20,y-190);c.quadraticCurveTo(xx+150,y-200,xx+200,y);c.fill();
      for(let i=0;i<40;i++){c.fillStyle=rgba(jit(T.rock,r,24),.5);blob(c,xx+(r()-.5)*340,y-r()*170,20,8)}
      c.fillStyle='#08070a';c.beginPath();c.moveTo(xx-110,y);c.quadraticCurveTo(xx-100,y-120,xx,y-128);c.quadraticCurveTo(xx+100,y-120,xx+110,y);c.fill();
      const g=c.createRadialGradient(xx,y-40,10,xx,y-40,130);g.addColorStop(0,'rgba(255,190,110,.55)');g.addColorStop(1,'rgba(255,170,90,0)');c.fillStyle=g;c.beginPath();c.moveTo(xx-110,y);c.quadraticCurveTo(xx-100,y-120,xx,y-128);c.quadraticCurveTo(xx+100,y-120,xx+110,y);c.fill();
      c.fillStyle='#3a2a1e';c.fillRect(xx-150,y-118,300,8);c.fillRect(xx-146,y-118,7,118);c.fillRect(xx+139,y-118,7,118);c.fillStyle='rgba(255,200,130,.5)';c.fillRect(xx-150,y-118,300,1.5);
      for(let k=0;k<9;k++){c.fillStyle=rgba(jit('#c8a860',r,30),.8);blob(c,xx-140+k*35,y-120,22,5)}
      if(o===0)L.push({x:xx,y:y-60,r:140,col:[255,170,90]})})}},
  ground(P,541),{t:'hero'},mote(P,551),fgTile(P,561,'jars')]}}}

function temple(P){return{...P,build(){const T=P.tree;return[...skyFx(P,601),farHills(P,611,290),
  {t:'tile',sp:.16,blur:1.4,y0:120,seed:621,paint(c,r,L){const f=ridge(r,392,[[2,6],[5,3]]);band(c,r,f,470,P.mid[0],P.mid[1],{dens:.6,sw:9,rim:P.midRim,rimA:.4,ld:P.hf.ld});
    let x=0;while(x<TW){const sd=r()*1e9|0,w=24+r()*30,h=18+r()*26;W(x,(xx,o)=>house(c,rng(sd),xx,f(xx)+4,w,h,P.hf,L,o));x+=w+r()*8}
    W(760,(xx)=>{const y=f(xx)-40;c.fillStyle=rgba(P.hf.wall);c.fillRect(xx-220,y,440,46);stones(c,r,xx-220,y,440,46,P.hf.stone,P.hf.rim,P.hf.ld,.6);
      c.fillStyle=rgba(mix(P.hf.wall,'#ffffff',.25));c.fillRect(xx-60,y-150,120,150);c.fillRect(xx-90,y-90,180,90);stones(c,r,xx-90,y-90,180,90,mix(P.hf.stone,'#ffffff',.2),P.hf.rim,P.hf.ld,.5);
      c.fillStyle='#e8b84a';c.fillRect(xx-62,y-156,124,7);c.fillRect(xx-92,y-96,184,6);for(let k=0;k<12;k++)c.fillRect(xx-58+k*10.4,y-162,3,7);
      c.fillStyle=rgba(P.hf.dark);c.fillRect(xx-22,y-120,44,120);c.fillStyle='rgba(255,215,120,.6)';c.fillRect(xx-22,y-120,44,4);
      const g=c.createRadialGradient(xx,y-150,0,xx,y-150,160);g.addColorStop(0,'rgba(255,220,140,.35)');g.addColorStop(1,'rgba(255,220,140,0)');c.fillStyle=g;c.fillRect(xx-160,y-310,320,320)});
    haze(c,330,470,P.hz,.15)}},
  {t:'tile',sp:.55,blur:.5,y0:110,seed:631,paint(c,r){const f=()=>452;band(c,r,f,580,P.near[0],P.near[1],{dens:.6,sw:10,ld:P.hf.ld});
    const top=300,col=mix(P.hn.wall,'#ffffff',.1);c.fillStyle=rgba(P.hn.roof);c.fillRect(-PAD,top-26,TW+2*PAD,26);c.fillStyle=rgba(P.hn.rim,.8);c.fillRect(-PAD,top-26,TW+2*PAD,2);
    for(let x=-PAD;x<TW+PAD;x+=64){c.fillStyle=rgba(col);c.fillRect(x,top,18,452-top);c.fillStyle=rgba(P.hn.dark,.45);c.fillRect(x+18,top,7,452-top);c.fillStyle=rgba(P.hn.rim,.55);c.fillRect(P.hn.ld>0?x+15:x,top,3,452-top);
      c.fillStyle=rgba(mix(col,'#000000',.15));c.fillRect(x-5,top,28,10);c.fillRect(x-5,442,28,10)}}},
  {t:'fx',d:shaftsFx(470,P.shaft,.14)},ground(P,641,{slabs:mix(P.grd[0],P.grd[1],.3)}),{t:'hero'},mote(P,651),fgTile(P,661,'jars')]}}}

function garden(P){return{...P,build(){const T=P.tree;return[...skyFx(P,701),farHills(P,711,300),
  {t:'tile',sp:.18,blur:1.6,y0:170,seed:721,paint(c,r,L){const f=ridge(r,380,[[2,10],[5,4]]);band(c,r,f,470,P.mid[0],P.mid[1],{dens:.7,sw:9,rim:P.midRim,rimA:.45,ld:P.hf.ld});
    let x=200;while(x<900){const sd=r()*1e9|0,w=20+r()*24,h=14+r()*20;W(x,(xx,o)=>house(c,rng(sd),xx,f(xx)-10,w,h,P.hf,L,o));x+=w+r()*6}
    c.fillStyle=rgba(P.hf.wall);c.fillRect(190,f(500)-30,720,14);stones(c,r,190,f(500)-30,720,14,P.hf.stone,P.hf.rim,P.hf.ld,.4);
    for(let i=0;i<16;i++){const x=r()*TW,sd=r()*1e9|0;W(x,xx=>olive(c,rng(sd),xx,f(xx)+6,26+rng(sd)()*14,T))}}},
  {t:'tile',sp:.55,blur:.5,y0:110,seed:731,paint(c,r){const f=ridge(r,454,[[3,3],[7,2]]);band(c,r,f,580,P.near[0],P.near[1],{dens:.8,sw:10,rim:P.rim,rimA:.5,ld:P.hf.ld});
    W(1150,(xx)=>{const y=f(xx)+4;c.fillStyle=rgba(T.rock);c.beginPath();c.moveTo(xx-260,y);c.quadraticCurveTo(xx-220,y-230,xx-10,y-240);c.quadraticCurveTo(xx+200,y-240,xx+260,y);c.fill();
      for(let i=0;i<50;i++){c.fillStyle=rgba(jit(T.rock,r,26),.45);blob(c,xx+(r()-.5)*440,y-r()*220,22,8)}
      c.fillStyle='#14100e';c.beginPath();c.moveTo(xx-50,y);c.lineTo(xx-50,y-80);c.arc(xx,y-80,50,Math.PI,0);c.lineTo(xx+50,y);c.fill();
      const g=c.createRadialGradient(xx,y-60,4,xx,y-60,120);g.addColorStop(0,'rgba(255,248,220,.8)');g.addColorStop(1,'rgba(255,240,200,0)');c.fillStyle=g;c.fillRect(xx-140,y-200,280,200);
      c.fillStyle=rgba(mix(T.rock,'#ffffff',.15));blob(c,xx+130,y-62,60,64);c.fillStyle=rgba(P.rim,.5);c.beginPath();c.arc(xx+130,y-62,58,-1.4,.3);c.lineWidth=3;c.strokeStyle=rgba(P.rim,.6);c.stroke()});
    for(let x=60;x<TW-40;x+=200+r()*220){if(x>850&&x<1450)continue;const sd=r()*1e9|0;W(x,xx=>olive(c,rng(sd),xx,f(xx)+6,80+rng(sd)()*40,T))}}},
  {t:'fx',d:shaftsFx(470,P.shaft,.16)},ground(P,741,{grass:'#6a8048',flowers:['#f4f0e6','#f2c6d6','#f6d870']}),{t:'hero'},mote(P,751),fgTile(P,761)]}}}

const SUNRISE={...VPAL.morn,sky:[[0,'#6a7cb8'],[.35,'#d0a8c0'],[.6,'#ffc8a0'],[.85,'#ffe6b8'],[1,'#fff6dc']],sun:{f:.72,y:300,r:26,core:'#fffbea',glow:'#ffe0a0',ga:.95},grd:['#c8b88a','#5a5a3a']};
Object.assign(SC,{
  nazareth:village(VPAL.morn),nazEve:village(VPAL.dusk),nazNight:village(VPAL.night),
  hills:hills(VPAL.morn),road:road(VPAL.dusk),roadNight:road(VPAL.night),
  bethlehem:bethlehem(VPAL.night),temple:temple(VPAL.morn),jerusalem:temple(VPAL.dusk),garden:garden(SUNRISE)});

/* ---------- baking ---------- */
function bakeSky(){const w=Math.ceil(vw*s),h=Math.ceil(V*s),c0=mk(w,h),c=c0.getContext('2d');c.scale(s,s);const r=rng(9);
  const g=c.createLinearGradient(0,0,0,cur.night?V:310);for(const[k,col]of cur.sky)g.addColorStop(k,col);c.fillStyle=g;c.fillRect(0,0,vw,V);
  for(let i=0;i<260;i++){const y=r()**.8*300,k=cl(y/310,0,1);let col=cur.sky[0][1];for(const[q,cc]of cur.sky)if(k>=q)col=cc;c.fillStyle=rgba(jit(col,r,22),.12);blob(c,r()*vw,y,30+r()*90,2+r()*4,(r()-.5)*.05)}
  const S=cur.sun,X=vw*S.f;let gr=c.createRadialGradient(X,S.y,0,X,S.y,S.moon?200:340);gr.addColorStop(0,rgba(S.glow,S.ga));gr.addColorStop(.25,rgba(S.glow,S.ga*.35));gr.addColorStop(1,rgba(S.glow,0));c.fillStyle=gr;c.fillRect(0,0,vw,V);
  c.fillStyle=S.core;blob(c,X,S.y,S.r,S.r);if(S.moon){c.fillStyle='rgba(150,150,170,.25)';blob(c,X-5,S.y-4,5,4);blob(c,X+6,S.y+5,4,3);blob(c,X+2,S.y-8,3,2.5)}else{c.fillStyle='rgba(255,255,255,.5)';blob(c,X-S.r*.25,S.y-S.r*.25,S.r*.5,S.r*.5)}
  sky=c0;
  const v=mk(w,h),d=v.getContext('2d'),rg=d.createRadialGradient(w/2,h*.55,h*.35,w/2,h*.55,Math.max(w,h)*.75);rg.addColorStop(0,'rgba(0,0,0,0)');rg.addColorStop(1,'rgba(10,5,20,.45)');d.fillStyle=rg;d.fillRect(0,0,w,h);vig=v}
function bakeClouds(){const P=cur.cloud,r=rng(77);cur.clouds=[0,1,2,3].map(k=>{const W0=260+k*40,H0=90,a=mk(W0*s,H0*s),c=a.getContext('2d');c.scale(s,s);
  for(let i=0;i<46;i++){const x=30+r()*(W0-60),hump=Math.sin((x-30)/(W0-60)*Math.PI),y=H0-22-r()*hump*46,rr=10+r()*20*hump+6;const lit=cl(1-(y-(H0-70))/60+(x/W0-.5)*.4*(cur.sun.f>.5?1:-1),0,1);c.fillStyle=rgba(jit(mix(P.sh,P.lit,lit),r,10),.55);blob(c,x,y,rr*1.3,rr*.8)}
  return softBlur(a,1.6*s)})}
function bake(st){const r=rng(st.seed),w=Math.ceil((TW+2*PAD)*s),h=Math.ceil((V+60-st.y0)*s),a=mk(w,h),c=a.getContext('2d');c.setTransform(s,0,0,s,PAD*s,-st.y0*s);st.L=[];if(st.st)st.st.smokes.length=0;st.paint(c,r,st.L);
  const b=mk(Math.ceil(TW*s),h),d=b.getContext('2d'),bl=blurOn?st.blur:0;d.drawImage(bl>0?softBlur(a,bl*s):a,-PAD*s,0);st.img=b}
function grain(){const n=mk(180,180),c=n.getContext('2d'),im=c.createImageData(180,180);for(let i=0;i<im.data.length;i+=4){const v=110+Math.random()*120;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}c.putImageData(im,0,0);grainPat=ctx.createPattern(n,'repeat')}

function grainMake(ctx){const n=mk(180,180),c=n.getContext('2d'),im=c.createImageData(180,180);for(let i=0;i<im.data.length;i+=4){const v=110+Math.random()*120;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}c.putImageData(im,0,0);return ctx.createPattern(n,'repeat')}
/* ---------- Mark 1 scenes: the Jordan at morning, the Judean wilderness ---------- */
// drifting mist banks (river morning) and wind-blown dust (wilderness): live weather layers
function mistFx(y0,y1,col,a,sp,seed,n=14){const r=rng(seed),M=[];for(let i=0;i<n;i++)M.push({u:r()*2400,y:y0+r()*(y1-y0),w:180+r()*320,h:16+r()*30,v:5+r()*9,p:r()*6.28});
  return c=>{for(const m of M){const x=mod(m.u+t*m.v-camX*sp,vw+m.w*2)-m.w,al=a*(.55+.45*Math.sin(t*.25+m.p));const g=c.createRadialGradient(x,m.y,0,x,m.y,m.w);g.addColorStop(0,rgba(col,al));g.addColorStop(1,rgba(col,0));
    c.save();c.translate(x,m.y);c.scale(1,m.h/m.w);c.translate(-x,-m.y);c.fillStyle=g;c.fillRect(x-m.w,m.y-m.w,m.w*2,m.w*2);c.restore()}}}
function dustFx(n,col,y0,y1,sp,gust,seed){const r=rng(seed),D=[];for(let i=0;i<n;i++)D.push({u:r()*3000,y:y0+r()*(y1-y0),l:8+r()*40,z:.4+r()*1.2,p:r()*6.28});
  return c=>{const g=.6+.4*Math.sin(t*.35)+.3*Math.sin(t*1.7),wind=gust*(g>1?g*g:g);c.lineCap='round';
    for(const d of D){const x=mod(d.u-t*wind*60*d.z-camX*sp*d.z,vw+120)-60,y=d.y+Math.sin(t*1.3+d.p+x*.01)*8*d.z,a=.12+.22*d.z*Math.min(1,wind);
      c.strokeStyle=rgba(col,a);c.lineWidth=.8+d.z*1.4;c.beginPath();c.moveTo(x,y);c.lineTo(x+d.l*d.z*(.5+wind*.5),y-1.5);c.stroke()}
    const hz=c.createLinearGradient(0,y0,0,y1);hz.addColorStop(0,rgba(col,0));hz.addColorStop(.6,rgba(col,.05+.07*Math.max(0,g-.8)));hz.addColorStop(1,rgba(col,0));c.fillStyle=hz;c.fillRect(0,y0,vw,y1-y0)}}
function tamarisk(c,r,x,y,h,P){c.strokeStyle=rgba(P.trunk);c.lineCap='round';c.lineWidth=h*.05;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+(r()-.5)*h*.2,y-h*.4,x+(r()-.5)*h*.3,y-h*.6);c.stroke();
  for(let i=0;i<60;i++){const a=r()*6.2832,d=r()**.7,bx=x+Math.cos(a)*d*h*.45,by=y-h*.7+Math.sin(a)*d*h*.3,lit=cl(.5+(bx-x)/h*(P.ld??1)-(by-y+h*.7)/h,0,1);c.fillStyle=rgba(jit(mix(P.dk,P.lt,lit),r,16),.85);blob(c,bx,by,h*.06,h*.12,(r()-.5)*.6)}}
const JPAL={...VPAL.morn,sky:[[0,'#86a6d0'],[.42,'#c9cfdc'],[.7,'#f4dfbe'],[1,'#fff2da']],sun:{f:.78,y:236,r:22,core:'#fffaea',glow:'#ffe6b4',ga:.8},
  far:['#a89ab8','#dcc4c0'],mid:['#7d8a5a','#5a6a40'],midRim:'#fff0c4',near:['#7c7a52','#4e4c34'],grd:['#cdb68e','#6e5c46'],
  tree:{trunk:'#5a4a3e',dk:'#4c5c3a',lt:'#a8ac72',rim:'#fff0c4',ld:1,rock:'#8a7e6a'},fg:'#3c3e2a',mist:'#f6f0e4'};
const WPAL={...VPAL.dusk,sky:[[0,'#5a6aa0'],[.4,'#c89a9a'],[.66,'#f2b884'],[.88,'#ffd8a0'],[1,'#ffeccc']],sun:{f:.3,y:250,r:26,core:'#fff4d8',glow:'#ffb878',ga:.9},cloud:{lit:'#ffd0a8',sh:'#a07888',n:3,ymin:60,ymax:170,a:.7},tint:['#ffb070',.1],
  far:['#9a7a8a','#d8a890'],farRim:'#ffd0a0',mid:['#b48a68','#7a5a48'],midRim:'#ffd8a8',near:['#9a7458','#5a4234'],grd:['#d8b088','#7a5640'],rim:'#ffe0b4',hz:'#ffcf9c',
  hf:{...VPAL.dusk.hf,ld:-1},tree:{trunk:'#4a3a30',dk:'#5a5038',lt:'#9a8a5a',rim:'#ffd0a0',ld:-1,rock:'#a07e62'},fg:'#3a2a22',shaft:'#ffd0a0',mote:'#ffe0b0',dust:'#f0d0a8'};
function jordan(P){return{...P,build(){const T=P.tree;return[...skyFx(P,801),farHills(P,811,298),
  {t:'fx',d:mistFx(282,320,P.mist,.35,.04,812,8)},
  {t:'tile',sp:.16,blur:1.6,y0:200,seed:821,paint(c,r){const f=ridge(r,362,[[2,10],[5,4],[11,1.5]]);band(c,r,f,470,P.mid[0],P.mid[1],{dens:.8,sw:9,rim:P.midRim,rimA:.4,ld:1});
    for(let x=0;x<TW;x+=14+r()*26){const sd=r()*1e9|0;W(x,xx=>tamarisk(c,rng(sd),xx,f(xx)+6,26+rng(sd)()*20,T))}haze(c,320,470,P.hz,.2)}},
  {t:'fx',d:waterFx(384,420,['#f6e2c0','#9ab4b0','#5a7a84'],'#fffaf0','#fff0c8',823)},
  {t:'fx',d:mistFx(370,420,P.mist,.4,.2,824,12)},
  {t:'tile',sp:.55,blur:.6,y0:150,seed:831,paint(c,r){const f=ridge(r,452,[[3,4],[8,2]]);band(c,r,f,580,P.near[0],P.near[1],{dens:.8,sw:10,rim:P.rim,rimA:.5,ld:1});
    for(let x=30;x<TW;x+=60+r()*120){const sd=r()*1e9|0;W(x,xx=>{const q=rng(sd);q()<.45?tamarisk(c,q,xx,f(xx)+8,70+q()*50,T):reeds(c,q,xx,f(xx)+6,60+q()*50,jit(T.dk,q,20),'#a08a5a')})}
    for(let i=0;i<8;i++){const x=r()*TW,sd=r()*1e9|0;W(x,xx=>rock(c,rng(sd),xx,f(xx)+2,14+rng(sd)()*20,8+rng(sd)()*10,{rock:T.rock,rim:P.rim,ld:1}))}}},
  {t:'fx',d:shaftsFx(470,P.shaft,.13)},ground(P,841,{grass:'#8a8a54'}),{t:'hero'},
  {t:'fx',d:mistFx(380,520,P.mist,.16,1.05,851,9)},mote(P,852),fgTile(P,861)]}}}
function wilderness(P){return{...P,build(){const T=P.tree;return[...skyFx(P,901),farHills(P,911,300),
  {t:'fx',d:dustFx(40,P.dust,250,330,.05,.6,912)},
  {t:'tile',sp:.18,blur:1.6,y0:160,seed:921,paint(c,r){const f=ridge(r,360,[[1,30],[3,14],[7,6],[17,2]]);band(c,r,f,470,P.mid[0],P.mid[1],{dens:.7,sw:10,rim:P.midRim,rimA:.5,ld:-1});
    for(let k=1;k<12;k++){c.strokeStyle=rgba(P.midRim,.16);c.lineWidth=1.2;c.beginPath();for(let x=-PAD;x<TW+PAD;x+=8){const y=f(x)+k*9+Math.sin(x*.013+k*1.7)*3;x<=-PAD?c.moveTo(x,y):c.lineTo(x,y)}c.stroke()}
    haze(c,300,470,P.hz,.25)}},
  {t:'tile',sp:.55,blur:.6,y0:120,seed:931,paint(c,r){const f=ridge(r,450,[[2,10],[5,5],[11,2]]);band(c,r,f,580,P.near[0],P.near[1],{dens:.8,sw:10,rim:P.rim,rimA:.55,ld:-1});
    for(let i=0;i<16;i++){const x=r()*TW,sd=r()*1e9|0;W(x,xx=>rock(c,rng(sd),xx,f(xx)+8,20+rng(sd)()*40,24+rng(sd)()*30,{rock:T.rock,rim:P.rim,ld:-1}))}
    for(let i=0;i<9;i++){const x=r()*TW,sd=r()*1e9|0;W(x,xx=>{const q=rng(sd);c.strokeStyle=rgba(T.trunk);c.lineWidth=2;for(let k=0;k<6;k++){c.beginPath();c.moveTo(xx,f(xx)+4);c.lineTo(xx+(q()-.5)*30,f(xx)-10-q()*24);c.stroke()}})}}},
  {t:'fx',d:shaftsFx(470,P.shaft,.12)},ground(P,941),{t:'hero'},
  {t:'fx',d:dustFx(70,P.dust,300,540,1.1,1,951)},mote(P,952),fgTile(P,961)]}}}
Object.assign(SC,{jordan:jordan(JPAL),wilderness:wilderness(WPAL),wildNight:wilderness({...VPAL.night,dust:'#8a9ac8',mist:'#8a9ac8'})});

function setScene(id,w,h){const sc=SC[id]||SC.galilee;if(!sc.steps)sc.steps=sc.build();cur=sc;s=h/V;vw=w/s;cur.night=!!cur.sun.moon;steps=cur.steps;bakeSky();bakeClouds();for(const st of steps)if(st.t==='tile'&&!skipSt(st))bake(st)}
const skipSt=st=>dress&&(st.near||st.t==='tile'&&st.sp>=.4&&st.sp<=1.05);
function drawSteps(ctx,from,to){for(let i=from;i<to;i++){const st=steps[i];if(skipSt(st))continue;if(st.t==='tile'){const off=mod(camX*st.sp,TW),y=st.y0*s;for(let x=-off;x<vw;x+=TW)ctx.drawImage(st.img,x*s,y);
  if(st.L.length){ctx.setTransform(s,0,0,s,0,0);ctx.globalCompositeOperation='lighter';for(const l of st.L)for(let x=l.x-off-TW;x<vw+l.r;x+=TW){if(x<-l.r)continue;const a=l.fire?.55+.25*Math.sin(t*11)+.15*Math.sin(t*27):.5+.15*Math.sin(t*7+l.x)+.08*Math.sin(t*19+l.y);
    const g=ctx.createRadialGradient(x,l.y,0,x,l.y,l.r);g.addColorStop(0,rgba(l.col,.55*a));g.addColorStop(1,rgba(l.col,0));ctx.fillStyle=g;ctx.fillRect(x-l.r,l.y-l.r,l.r*2,l.r*2);
    if(l.fire){ctx.globalCompositeOperation='source-over';for(let k=0;k<5;k++){const fh=14+8*Math.sin(t*13+k*2)+k%2*6;ctx.fillStyle=k<2?'rgba(255,120,40,.9)':'rgba(255,210,110,.9)';ctx.beginPath();ctx.ellipse(x-6+k*3,l.y+4-fh/2,3.5-k*.3,fh/2,Math.sin(t*9+k)*.15,0,6.28);ctx.fill()}ctx.globalCompositeOperation='lighter'}}
    ctx.globalCompositeOperation='source-over';ctx.setTransform(1,0,0,1,0,0)}}
  else if(st.t!=='hero'){ctx.setTransform(s,0,0,s,0,0);st.d(ctx);ctx.setTransform(1,0,0,1,0,0)}}}
const split=()=>steps.findIndex(st=>st.t==='hero');
function drawBack(ctx,cam,time){camX=cam;t=time;ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(sky,0,0);drawSteps(ctx,0,split())}
function drawFront(ctx,cam,time,holes){camX=cam;t=time;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);drawSteps(ctx,split()+1,steps.length);
  if(holes){const k=ctx.canvas.width/960;ctx.save();ctx.globalCompositeOperation='destination-out';for(const h of holes){ctx.setTransform(k,0,0,k*1.35,0,0);const y=h.y/1.35,g=ctx.createRadialGradient(h.x,y,h.r*.3,h.x,y,h.r);g.addColorStop(0,`rgba(0,0,0,${h.a})`);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(h.x-h.r,y-h.r,h.r*2,h.r*2)}ctx.restore();ctx.setTransform(1,0,0,1,0,0)}
  if(!grainPat)grainPat=grainMake(ctx);ctx.globalCompositeOperation='overlay';ctx.globalAlpha=.08;ctx.fillStyle=grainPat;ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(vig,0,0,ctx.canvas.width,ctx.canvas.height)}
const env=()=>({night:!!cur.night,dusk:!cur.night&&cur.sun.y>=268,fog:cur.sky[cur.sky.length-1][1],sky:cur.sky});
return{setScene,drawBack,drawFront,V,sunFrac:()=>cur.sun.f,setDress:(on)=>{dress=!!on},env,softBlur};
})();
