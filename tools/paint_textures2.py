import numpy as np, math
from PIL import Image, ImageFilter, ImageDraw
S=512; D='/home/user/walkwithjesus/data/tex/toy/'
def hexc(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],float)
def lowfreq(n, seed, size=S):
  r=np.random.default_rng(seed).random((n,n)); t=np.tile(r,(3,3))
  im=Image.fromarray((t*255).astype(np.uint8)).resize((size*3,size*3),Image.BICUBIC)
  return np.asarray(im,float)[size:2*size,size:2*size]/255
def wrapdraw(fn):
  """draw on a 3x canvas so strokes wrap, then fold back to a tileable S x S"""
  big=Image.new('L',(S*3,S*3),0); d=ImageDraw.Draw(big)
  fn(d); a=np.asarray(big,float)
  out=np.zeros((S,S))
  for i in range(3):
    for j in range(3): out=np.maximum(out,a[i*S:(i+1)*S,j*S:(j+1)*S])
  return out/255
def save_rgb(a,name): Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(D+name,quality=88,optimize=True)
def save_l(a,name): Image.fromarray(np.clip(a*255,0,255).astype(np.uint8)).save(D+name,quality=88,optimize=True)
rng=np.random.default_rng(3)
# ---- plaster: soft lime wash, big gentle patches, faint brush sweeps
n=lowfreq(4,21)*0.6+lowfreq(12,22)*0.3+lowfreq(48,23)*0.1
def sweeps(d):
  for _ in range(60):
    x,y=rng.uniform(S,2*S),rng.uniform(S,2*S); L=rng.uniform(40,120); w=rng.uniform(6,14)
    d.line([(x,y),(x+L,y+rng.uniform(-8,8))],fill=int(rng.uniform(60,140)),width=int(w))
sw=np.asarray(Image.fromarray((wrapdraw(sweeps)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5)),float)/255
base=hexc('#f3e6cc'); col=base[None,None,:]*(0.92+0.10*n[...,None]+0.04*sw[...,None])
save_rgb(col,'plaster.jpg')
# ---- roof: packed mud with soft cracks and straw flecks
n=lowfreq(5,31)*0.6+lowfreq(20,32)*0.4
def cracks(d):
  for _ in range(5):
    x,y=rng.uniform(S,2*S),rng.uniform(S,2*S); pts=[(x,y)]
    for k in range(4): x+=rng.uniform(15,40); y+=rng.uniform(-12,12); pts.append((x,y))
    d.line(pts,fill=255,width=3)
cr=np.asarray(Image.fromarray((wrapdraw(cracks)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.0)),float)/255*0.6
def straw(d):
  for _ in range(260):
    x,y=rng.uniform(S,2*S),rng.uniform(S,2*S); a=rng.uniform(0,math.pi); L=rng.uniform(6,14)
    d.line([(x,y),(x+L*math.cos(a),y+L*math.sin(a))],fill=255,width=2)
st=wrapdraw(straw)
col=hexc('#dcb88c')[None,None,:]*(0.90+0.14*n[...,None])
col=col*(1-0.28*cr[...,None]); col=col+(hexc('#f4dca0')-col)*st[...,None]*0.45
save_rgb(col,'roof.jpg')
# ---- wood: chunky horizontal planks with a light top edge and a dark gap
y=np.arange(S)[:,None]/S*4; f=y%1; plank=np.floor(y).astype(int)%4
tone=np.array([1.0,0.92,1.04,0.95])[plank]
grain=lowfreq(64,41)[:, :]*0.5
gx=np.linspace(0,1,S)[None,:]
streak=0.5+0.5*np.sin((gx*6+lowfreq(3,42)*3)*math.pi*2*1.0+y*9)
shade=np.where(f<0.06,0.55,1.0)*np.where(f<0.16,1.12,1.0)*np.where(f>0.88,0.85,1.0)
col=hexc('#b07a46')[None,None,:]*(tone*shade*(0.90+0.08*streak+0.06*grain))[...,None]
save_rgb(col,'wood.jpg')
# ---- floor (indoors): warm beaten earth
n=lowfreq(5,51)*0.6+lowfreq(30,52)*0.4
col=hexc('#c49c6c')[None,None,:]*(0.88+0.16*n[...,None]); save_rgb(col,'floor.jpg')
# ---- multipliers (grey, 1.0 = unchanged; stored 0..1 so values stay <= 1)
# leaves: overlapping rounded leaf clusters, each lit from the top-left
def leaves():
  out=np.full((S,S),0.80)
  ys,xs=np.mgrid[0:S,0:S]
  r2=np.random.default_rng(61)
  for _ in range(170):
    cx,cy,r=r2.uniform(0,S),r2.uniform(0,S),r2.uniform(22,40)
    for ox in (-S,0,S):
      for oy in (-S,0,S):
        dx=(xs-cx-ox); dy=(ys-cy-oy); d=np.sqrt(dx*dx+dy*dy*1.3)/r
        m=d<1
        if not m.any(): continue
        lit=np.clip(1-d,0,1)**0.5*0.15+np.clip((-dx-dy)/(r*2),-.5,.5)*0.16
        out=np.where(m,0.86+lit*0.8,out)
        out=np.where((d>0.88)&m,0.76,out)
  return out
save_l(np.asarray(Image.fromarray((leaves()*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0)),float)/255,'leaf.jpg')
# bark: vertical wavy strokes
x=np.arange(S)[None,:]/S; yy=np.arange(S)[:,None]/S
b=0.5+0.5*np.sin((x*10+0.35*np.sin(yy*6.283*2)+lowfreq(6,71)*0.6)*6.283)
save_l(0.78+0.18*b*(0.7+0.3*lowfreq(20,72)),'bark.jpg')
# cloth: soft vertical folds and a faint weave
fold=0.5+0.5*np.sin((x*5+lowfreq(4,81)*0.8)*6.283)
weave=((np.arange(S)[:,None]//3+np.arange(S)[None,:]//3)%2)*1.0
save_l(0.86+0.10*fold+0.025*weave,'cloth.jpg')
# clay (pots, lumps): soft blotches and wheel rings
ring=0.5+0.5*np.sin(yy*6.283*14)
save_l(0.84+0.08*lowfreq(6,91)+0.06*ring,'clay.jpg')
print('ok')
# After painting: stone and rock get ImageEnhance.Color 0.68 and Brightness 1.04 (done by hand).
