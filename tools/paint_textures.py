import numpy as np
from PIL import Image, ImageFilter
rng=np.random.default_rng(7)
S=512
def hexc(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],float)
def lowfreq(n, seed):
  r=np.random.default_rng(seed).random((n,n))
  t=np.tile(r,(3,3)); im=Image.fromarray((t*255).astype(np.uint8)).resize((S*3,S*3),Image.BICUBIC)
  a=np.asarray(im,float)[S:2*S,S:2*S]/255; return a
def voronoi(pts, sx=1.0, sy=1.0):
  ys,xs=np.mgrid[0:S,0:S]/S
  P=np.concatenate([pts+[dx,dy] for dx in (-1,0,1) for dy in (-1,0,1)])
  d1=np.full((S,S),9.0); d2=np.full((S,S),9.0); idx=np.zeros((S,S),int); cx=np.zeros((S,S)); cy=np.zeros((S,S))
  for i,(px,py) in enumerate(P):
    d=np.sqrt(((xs-px)*sx)**2+((ys-py)*sy)**2)
    m=d<d1; d2=np.where(m,d1,np.minimum(d2,d)); d1=np.where(m,d,d1); idx=np.where(m,i%len(pts),idx); cx=np.where(m,px,cx); cy=np.where(m,py,cy)
  return d1,d2,idx,(ys-cy)
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def stones(pts, sx, sy, light, mid, dark, gap, gapw, bev, out, seed):
  d1,d2,idx,dy=voronoi(pts,sx,sy)
  e=d2-d1
  inside=smooth(gapw*0.6,gapw*1.4,e)
  bevel=smooth(0,bev,e)                      # rounded edge: dark at the rim, full inside
  top=np.clip(-dy*sy*6,-1,1)                 # upper part of each stone catches the light
  var=np.random.default_rng(seed).random(len(pts))[idx]
  base=mid[None,None,:]+(light-mid)[None,None,:]*(var[...,None]*0.6)
  shade=0.70+0.30*bevel+0.16*top*bevel
  n=lowfreq(9,seed)*0.10+lowfreq(40,seed+1)*0.05
  col=base*shade[...,None]*(0.95+n[...,None])
  rim=(1-bevel)*inside
  col=col*(1-rim[...,None]*0.25)+ dark[None,None,:]*rim[...,None]*0.25
  col=col*inside[...,None]+gap[None,None,:]*(1-inside[...,None])*(0.9+n[...,None])
  # a soft painted highlight stroke along the top of each stone
  hl=smooth(bev*0.8,bev*1.6,e)*np.clip(top,0,1)**2*0.18
  col=col+(255-col)*hl[...,None]
  im=Image.fromarray(np.clip(col,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
  im.save(out,quality=88,optimize=True); return im
D='/home/user/walkwithjesus/data/tex/toy/'
# stacked wall blocks: 3 rows of wide stones, offset like masonry
rows=3; pts=[]
for r in range(rows):
  n=2; off=(0.5/n if r%2 else 0)
  for k in range(n): pts.append([(k+0.5)/n+off+rng.uniform(-.04,.04),(r+0.5)/rows+rng.uniform(-.03,.03)])
pts=np.array(pts)%1
stones(pts,0.62,1.0,hexc('#f2dcb0'),hexc('#d8b07a'),hexc('#9a6c44'),hexc('#6a4428'),0.010,0.11,D+'stone.jpg',1)
stones(pts,0.62,1.0,hexc('#e2c49a'),hexc('#c49a68'),hexc('#8a5e3a'),hexc('#5a3820'),0.010,0.11,D+'rock.jpg',2)
# flagstones: irregular rounded slabs
pts=np.array([[(i+0.5+rng.uniform(-.3,.3))/5,(j+0.5+rng.uniform(-.3,.3))/5] for i in range(5) for j in range(5)])%1
# plaza.jpg is now Bobby's own stone floor tile (2026-12-10), so this script no longer writes it
#stones(pts,1,1,hexc('#f2e2c0'),hexc('#dcc49a'),hexc('#a88a62'),hexc('#8a6e4c'),0.008,0.07,D+'plaza.jpg',3)
# ground "grain" for the toy look: big soft painted patches, not photo noise (128 = no change)
g=0.5+ np.clip(lowfreq(5,11)-0.45,0,1)*0.45 + (lowfreq(14,12)-0.5)*0.12
Image.fromarray(np.clip(g*255,0,255).astype(np.uint8)).save(D+'grass.jpg',quality=88)
d=0.5+(lowfreq(6,13)-0.5)*0.30+(lowfreq(60,14)-0.5)*0.12
Image.fromarray(np.clip(d*255,0,255).astype(np.uint8)).save(D+'ground.jpg',quality=88)
sheet=Image.new('RGB',(S*3//2*2,S*3//2),'white')
for i,n in enumerate(['stone','rock']):
  Image.open(D+n+'.jpg').resize((384,384)).save('/home/user/test/toy_%s.png'%n)
