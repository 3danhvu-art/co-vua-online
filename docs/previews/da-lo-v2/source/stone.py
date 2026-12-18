"""Pixel-art surface previews for Đá Lở."""
from PIL import Image,ImageDraw,ImageColor,ImageChops
from math import sin,cos,tau,sqrt
from random import Random
from functools import lru_cache
SHADE='#231a1b';CRUST='#473633';ROCK='#6b5250';IRON='#92766a';CHIP='#bc9d84';LUST='#efcc9f';DUST='#b4957b';LIGHT='#f0d6ac';MARK='#e7ac77';ASH='#68565a';RED='#c77b53'
def sm(a,b,t):
 x=max(0,min(1,(t-a)/(b-a)));return x*x*(3-2*x)
def c(k,a=1):return (*ImageColor.getrgb(k),max(0,min(255,round(a*255))))
def dot(d,x,y,k,a=1):d.point((x,y),fill=c(k,a))
def line(d,pp,k,a=1,w=1):d.line(pp,fill=c(k,a),width=w)
def poly(d,pp,k,a=1):d.polygon(pp,fill=c(k,a))
def diamond(d,x,y,v,a=1):
 poly(d,[(x,y-2),(x+2,y),(x,y+2),(x-2,y)],v,a)
@lru_cache(None)
def boulder(angle,v):
 art=Image.new('RGBA',(40,40));d=ImageDraw.Draw(art)
 # The seams rotate together in a faceted, noncircular silhouette; lighting remains fixed above left.
 A=[(-16,-7),(-13,-12),(-6,-16),(4,-16),(12,-12),(16,-5),(17,3),(12,12),(4,16),(-6,15),(-13,10),(-17,3)]
 def xy(x,y):
  a=angle*.25
  return (round(20+x*cos(a)-y*sin(a)),round(20+x*sin(a)+y*cos(a)))
 border=[xy(*v) for v in A]
 poly(d,border,SHADE)
 ox,oy=xy(1,-1)
 for j,(z1,z2) in enumerate(zip(border,border[1:]+border[:1])):
  a=(z1[0]+z2[0])/2-20;b=(z1[1]+z2[1])/2-20
  L=max(0,min(4,round(2-(a*1.2+b*1.7)/14)))
  poly(d,[(ox,oy),z1,z2],[CRUST,ROCK,IRON,CHIP,'#cfaf91'][L])
 # Large crooked fault lines inside the rock rotate visibly at ordinary speed.
 for j,path in enumerate([[(0,0),(3,-6),(7,-7),(9,-13)],[(0,0),(-5,-1),(-8,-7),(-12,-8)],
                         [(0,0),(1,5),(-2,9),(-3,14)],[(1,5),(6,6),(11,6),(14,9)],
                         [(-6,-4),(-7,-8),(-7,-10)]]):
  line(d,[xy(*w) for w in path],CRUST,1,2)
  line(d,[xy(w[0],w[1]+1) for w in path[1:]],IRON,.64,1)
 for j,(x,y) in enumerate([(3,7),(4,7),(5,-11),(-10,4),(-8,8),(-11,0),(12,2),(-3,-10),(-9,-10),(5,12),(8,-7),(-2,-4)]):
  a,b=xy(x,y);dot(d,a,b,CRUST if j%4 else LUST,.8)
 d.line(border+[border[0]],fill=c(SHADE),width=1)
 for z in border:
  if z[1]<15 and z[0]<25:dot(d,*z,LUST,.86)
 return art
WASH='#9e8377'
RUT='#705954'
DUSTDEEP='#8d7166'
DUSTLIFT='#cfad90'
STAMP='#98796a'
TRAVERSE_LIFE=48

@lru_cache(None)
def lane_grit(seed):
 # Static grain is tied to the tile positions, not the boulder.
 r=Random(7353+seed*71)
 grains=[]
 for u in range(320):
  grains.append((r.randrange(-3,4),r.randrange(-4,4),r.randrange(0,4),
                 tuple((r.randrange(3,37),r.choice((ROCK,IRON,CHIP,LUST)),r.randrange(3,9)) for _ in range(3))))
 return tuple(grains)

def trail_floor(progress,step,vertical,seed):
 """progress = centre along the lane in pixels, including off-board start/end."""
 base=Image.new('RGBA',(320,40)); d=ImageDraw.Draw(base)
 rear=progress-10
 samples=lane_grit(seed)
 for u in range(max(0,int(rear-step*TRAVERSE_LIFE)),min(320,int(rear)+1)):
  age=(rear-u)/step
  if not 0<=age<TRAVERSE_LIFE:continue
  a=sm(0,1.5,age)*(1-sm(12,TRAVERSE_LIFE,age))
  if a<=.006: continue
  rl,rr,k,marks=samples[u]
  v=20+round(1.25*sin(u*.062))
  # An irregular matte band with darker rut edges gives the floor its own depth.
  # Pixel offsets and opacity taper, but leave both lane boundaries open.
  profile=sm(.2,8,age)
  spread=round(2*profile)
  # Fine silhouette irregularity spreads over five-pixel groupings so this
  # reads as ground and not random scanlines.
  low=v-9-spread+samples[(u//5)*5][0]//2
  high=v+8+spread+samples[(u//6)*6][1]//2
  line(d,[(u,low-2),(u,high+2)],DUST,a*.14)
  line(d,[(u,low),(u,high)],WASH,a*.61)
  line(d,[(u,low+2),(u,high-1)],DUST,a*.50)
  line(d,[(u,v-5),(u,v+4)],DUSTDEEP,a*.42)
  if (u+13)%19<14:dot(d,u,low+1,RUT,a*.56)
  if (u+1)%13<9:dot(d,u,high-2,ROCK,a*.59)
  if u%4 in (0,1):dot(d,u,high-1,CHIP,a*.72)
  if k==0:dot(d,u,v,LUST,a*.30)
  for vv,k0,b in marks:
   if low-3<=vv<=high+3:dot(d,u,vv,k0,a*b*.09)
 if vertical: return base.transpose(Image.Transpose.ROTATE_90)
 return base

@lru_cache(None)
def trail_wake(f,vertical,seed):
 # Trailing speed silhouettes are stronger than the residue and last only
 # while the boulder rolls. They NEVER draw ahead of its centreline.
 a=Image.new('RGBA',(90,40));d=ImageDraw.Draw(a);r=Random(1207+seed*89)
 x=72
 # Width tapers inward as stone and wake pull away from one another.
 for j in range(9):
  p=(f*.21+j*.37)%1
  yy=(4,8,12,15,17,22,25,29,33)[j]
  lead=x-14-round(23*p)-(j%3)*3
  run=round((10+(j%4)*5)*(1+.36*p))
  end=max(1,lead-run)
  op=(.68-.42*p)*(1-.05*(j%4))
  poly(d,[(end,yy+2),(lead-6,yy-1),(lead,yy-1),(lead,yy+1),(lead-3,yy+2)],CRUST,op*.85)
  line(d,[(end+2,yy+1),(lead-5,yy),(lead,yy)],IRON,op*.95,2)
  line(d,[(end+4,yy+1),(lead-4,yy+1),(lead-1,yy)],LUST,op*.91)
 for j in range(21):
  p=(f*.126 + j*.619)%1
  u=x-16-r.uniform(35,62)*p;v=19+r.uniform(-10,10)*(1+.50*p)
  u=round(u);v=round(v)
  op=(1-sm(.36,1,p))*.57
  if j%4==0 and u>5 and 4<v<34:
   poly(d,[(u-5,v),(u-3,v-3),(u,v-3),(u+3,v-1),(u+2,v+2),(u-2,v+2)],DUSTDEEP,op)
   line(d,[(u-4,v),(u-2,v-2),(u,v-2)],DUSTLIFT,op*.75)
  elif j%2:line(d,[(u-2,v),(u+1,v)],CHIP,op*.86)
  else:dot(d,u,v,ROCK,op)
 return a.transpose(Image.Transpose.ROTATE_90) if vertical else a

def arrow(d,x,y,axis,k,a):
 if axis=='row':
  v=[(x-4,y-5),(x+3,y),(x-4,y+5)]
 else:v=[(x-5,y+4),(x,y-3),(x+5,y+4)]
 line(d,v,SHADE,a*.94,4);line(d,v,k,a,2);dot(d,*v[1],LUST,a)
def track(f,axis,k):
 # Orient straight strips parallel to the edge. Repeated arrows point in the actual roll direction.
 w,h=(320,40) if axis=='row' else (40,320)
 l=Image.new('RGBA',(w,h));d=ImageDraw.Draw(l);pulse=.5+.5*sin(f*.29)
 a=[0,.65,.83,.99][k]*(.86+.14*pulse)
 def cv(u,v):return [(u,v),(v,319-u)][axis=='file']
 for u in range(320):
  q=(u+5)%40
  if k==1 and not (q<6 or q>=35):continue
  if k==2 and 13<q<26:continue
  for z in (0,39):
   xx,yy=cv(u,z);dot(d,xx,yy,IRON if q%7 else CHIP,a)
   xx,yy=cv(u,1 if z==0 else 38);dot(d,xx,yy,SHADE,a*.78)
   if q%6<3:
    xx,yy=cv(u,2 if z==0 else 37);dot(d,xx,yy,MARK,a*.57)
 if k>=2:
  for j,u in enumerate(range(18,315,40)):
   vv=6 if j%2==0 else 33;x,y=cv(u,vv)
   arrow(d,x,y,axis,MARK if k==2 else LIGHT,a*(.86+.14*pulse))
 if k==3:
  # A chain from the entry direction, not overlap-ordered hits in the board state.
  for j,u in enumerate(range(7+(f*5)%40,320,40)):
   for z in (2,37):
    x,y=cv(u,z);dot(d,x,y,LIGHT,a*.82)
 return l
def impact(f,power=1):
 l=Image.new('RGBA',(40,40));d=ImageDraw.Draw(l)
 if f<0 or f>=30:return l
 r=Random(185)
 a=sm(-1,2,f)*(1-sm(10,27,f));q=f/29
 for j in range(25):
  angle=r.random()*tau;v=r.uniform(15,26);st=r.random()*.18
  u=max(0,q-st);x=round(20+cos(angle)*u*v);y=round(33+sin(angle)*u*v*.46-r.uniform(4,16)*sin(u*2.5))
  if x<2 or x>37:continue
  if j%4==0:
   poly(d,[(x-2,y),(x,y-2),(x+2,y),(x,y+2)],CRUST,a)
   dot(d,x,y-1,CHIP,a)
  else:dot(d,x,y,LUST if j%3==0 else IRON,a*.83)
 if f<14:
  qq=3+17*sm(0,14,f)
  d.arc((20-qq,32-qq*.27,20+qq,32+qq*.27),6,178,fill=c(LIGHT,(1-sm(2,14,f))*.96),width=1)
  d.arc((20-qq*.66,31-qq*.19,20+qq*.66,31+qq*.19),8,171,fill=c(MARK,(1-sm(4,14,f))*.83),width=1)
 return l
CRUSH_LEN=39

def crush(sprite,frame):
 art=Image.new('RGBA',(40,40))
 if frame<0 or frame>=CRUSH_LEN:return art
 # Feet stay attached to the board. Bulk folds into a single coherent
 # silhouette: quick weighted collapse with a brief compressed hold.
 # The very final silhouette becomes a ground-colour stamp, not chunks.
 part=sprite.crop(sprite.getbbox())
 ow,oh=part.size
 k=frame
 y0=sprite.getbbox()[3]
 v=sm(-1,6,k)
 hold=sm(16,34,k)
 h=max(2,round(oh*(1-.785*v)-3*hold))
 w=min(36,round(ow*(1+.37*v)+2*hold))
 part=part.resize((w,h),Image.Resampling.NEAREST)
 q=ImageDraw.Draw(art)
 py=min(39,y0)-h
 t=sm(3,20,k)
 if k>=5:
  opacity=sm(4,10,k)*(1-sm(23,39,k))
  ry=3+2*sm(7,19,k)
  q.ellipse((20-w/2-3,y0-ry-2,20+w/2+3,min(39,y0+2)),fill=c(ROCK,.34*opacity))
  q.ellipse((20-w/2-1,y0-ry,20+w/2+1,min(39,y0+1)),fill=c(DUST,.53*opacity))
  for j in range(9):
   u=5+(j*7)%30;vv=y0-1-(j*3)%4
   dot(q,u,vv,CHIP,opacity*.46)
 fade=1-sm(17,37,k)
 col=ImageColor.getrgb(STAMP)
 for yy in range(h):
  for xx in range(w):
   p=part.getpixel((xx,yy))
   if p[3]==0:continue
   z=.2126*p[0]+.7152*p[1]+.0722*p[2]
   grain=((xx*7+yy*13)%11-5)*.8
   relief=(z-124)*(.22-.17*hold)+grain
   matte=[max(0,min(255,round(b+relief))) for b in col]
   pix=[round(p[j]*(1-t)+matte[j]*t) for j in range(3)]
   q.point((20-w//2+xx,py+yy),fill=(*pix,round(p[3]*fade)))
 return art

def icon(sz):
 q=Image.new('RGBA',(32,32));d=ImageDraw.Draw(q)
 poly(d,[(2,11),(8,4),(20,1),(27,5),(30,11),(30,21),(23,28),(15,30),(5,25),(1,18)],CRUST)
 line(d,[(2,11),(8,4),(20,1),(27,5),(30,11),(30,21),(23,28),(15,30),(5,25),(1,18),(2,11)],CHIP)
 for y in [12,16,20]:
  line(d,[(4,y),(12,y-2)],MARK)
 poly(d,[(9,17),(12,9),(18,7),(24,10),(27,16),(25,21),(20,24),(13,22)],IRON)
 poly(d,[(9,17),(12,9),(18,7),(20,11),(18,17),(12,18)],CHIP)
 line(d,[(18,7),(20,11),(18,17),(24,19),(25,21)],CRUST,1,2)
 line(d,[(18,17),(13,19),(13,22)],CRUST)
 dot(d,19,10,LUST)
 return q if sz==32 else q.resize((sz,sz),Image.Resampling.NEAREST)
