"""Custom quake: raised misaligned slabs, continuous narrow shear, dense local impulse."""
from PIL import Image,ImageChops,ImageDraw,ImageColor,ImageFilter
from random import Random
from functools import lru_cache
from math import sin,tau
from warning_art import sm,col
DARK='#281e1a';DEEP='#170e0e';DUST='#b69b7b';SAND='#dfc5a0';RAW='#855d46';STONE='#5d5550';ASH='#442d24'
W=40
BRANCHES=[
 [(7,28),(6,25),(9,23),(7,20),(5,19),(2,13)],
 [(12,26),(14,23),(13,21),(15,17),(13,13),(14,10)],
 [(22,21),(24,24),(22,26),(26,30),(26,33),(28,37)],
 [(32,15),(31,13),(32,11),(29,8),(32,5),(32,1)],
 [(30,16),(31,20),(34,21),(33,25),(37,27),(39,29)],
 [(8,28),(9,31),(13,33),(14,35),(15,39)]
]
def sgn(k):return -1 if k<0 else 1
def norm(pts,mirror=False):return [(39-x if mirror else x,y) for x,y in pts]
def line(dr,pts,c,a=1,w=1):dr.line(pts,fill=col(c,a),width=w)
def pt(dr,x,y,c,a=1):dr.point((x,y),fill=col(c,a))
def slab_color(art,c,a):
 q=Image.new('RGBA',(40,40),col(c));q.putalpha(Image.new('L',(40,40),round(255*a)));out=art.copy();out.alpha_composite(q);return out
@lru_cache(None)
def tilemask(mirror,part,oy):
 r=Image.new('L',(40,40));d=ImageDraw.Draw(r);s=norm(SPINE,mirror)
 if mirror:s=s[::-1]
 d.polygon(([(0,0),(39,0)]+list(reversed([(x,y+oy) for x,y in s]))) if part==0 else
           ([(x,y+oy) for x,y in s]+[(39,39),(0,39)]),fill=255)
 return r
SPINE=[(0,29),(4,28),(6,29),(10,25),(13,27),(17,22),(21,23),(25,18),(29,19),(33,14),(37,15),(39,13)]
def shear_plate(tile,f,idx,amount=1):
 under=Image.new('RGBA',(40,40));over=Image.new('RGBA',(40,40))
 if amount<=.001:return under,over,(0,0)
 g=max(f,0);move=impact(g);edge=sm(-3,2,g)
 ext=max(1,round(1+3.1*move));shake=kick(g)
 m=idx%2;main=norm(SPINE,m)
 dark=slab_color(tile,DARK,.23)
 upper=slab_color(tile,'#674c3e',.24);lower=slab_color(tile,'#ad8c75',.16)
 for part,base,ox,oy in [(0,upper,(-1 if idx%2 else 1)*min(2,int(move*3)),-ext),(1,lower,0,ext)]:
  old=base.copy();old.putalpha(tilemask(m,part,0))
  dark.alpha_composite(old,(ox,oy))
 under.alpha_composite(dark)
 dr=ImageDraw.Draw(under)
 # Main seam goes edge-to-edge and never forms a basin; separate lit overhang and buried strata.
 cr=[(x,y+shake[1]) for x,y in main]
 line(dr,[(x,y+2) for x,y in cr],DEEP,.88,1+2*ext)
 line(dr,[(x,y-1) for x,y in cr],STONE,.76,1+ext)
 line(dr,cr,DEEP,1,max(2,ext))
 line(dr,[(x,y-ext) for x,y in cr],SAND,.92,1)
 line(dr,[(x,y+max(1,ext)) for x,y in cr],RAW,.90,1)
 for j,br in enumerate(BRANCHES):
  sh=norm(br,m)
  line(dr,[(x,y+1) for x,y in sh],DEEP,.92,2 if move>.52 and j%2 else 1)
  line(dr,sh,RAW,.92)
  if j%2==0:line(dr,sh[:3],SAND,.68)
 for x,y in norm([(1,7),(9,2),(4,5),(36,34),(30,36),(28,34),(8,33),(18,5),(2,16),(29,25),(24,33),(34,29),(37,8)],m):
  line(dr,[(x,y),(x+1,y),(x+2,y-1)],RAW,.50)
  pt(dr,x+1,y-1,SAND,.70*edge)
 # Two thin asymmetrical shock fronts: drawn under the unit and tile-clipped. No flash / global camera motion.
 for delay,a0 in ((0,.55),(19,.29)):
  r=(g-delay)/11
  if not 0<r<1:continue
  d=ImageDraw.Draw(over)
  for k in range(2):
   v=r-k*.12
   if not 0<v<1:continue
   radius=6+v*22
   y=16 if idx%2 else 22
   bbox=(20-radius,y-radius*.75,20+radius,y+radius*.75)
   d.arc(bbox,187 if m else 8,357 if m else 174,fill=col(SAND,(1-v)*a0*(1-.30*k)),width=1)
 dust,grit=debris(g,idx)
 under.alpha_composite(dust)
 over.alpha_composite(grit)
 if amount<.999:
  for dest in (under,over):dest.putalpha(dest.getchannel('A').point(lambda a:round(a*amount)))
 return under,over,shake
def impact(f):
 return max(.80*max(0,1-abs(f-3)/5),.52*max(0,1-abs(f-10)/5),.43*max(0,1-abs(f-21)/6),.11*(sin(f*.22)**2) if f>27 else 0)
def kick(f):
 f=int(f)
 # Tangible impact only: very fast compression/rebound. Stable between later local foot jolts.
 k={0:(0,0),1:(-2,1),2:(3,-1),3:(-3,0),4:(2,1),5:(-1,0),7:(1,0),9:(-1,0),10:(1,0),11:(-1,0),
    19:(-1,0),20:(2,-1),21:(-2,1),22:(1,0)}
 return k.get(f,(0,0))
@lru_cache(None)
def debris(f,seed):
 dust=Image.new('RGBA',(40,40));grit=Image.new('RGBA',(40,40));d=ImageDraw.Draw(dust);o=ImageDraw.Draw(grit)
 rng=Random(8439+seed*897)
 for delay,count in [(0,30),(18,14)]:
  for i in range(count):
   x0=rng.uniform(2,38);y0=28-x0*.37
   if seed%2:x0=39-x0
   dist=max(-30,min(30,(x0-20)*1.34+rng.uniform(-13,13)))
   h=rng.uniform(6,21);life=rng.uniform(9,24);k=rng.randrange(3);late=rng.uniform(-1,3)
   q=(f-delay-late)/life
   if not 0<q<1:continue
   x=round(x0+dist*q*.89);y=round(y0-h*(4*q*(1-q))+4*q)
   a=(1-sm(.47,1,q))*(.79 if delay else .96)
   if i%3==0:
    u=2+round(q*3);j=round(q*5)
    d.ellipse((x-u,y-2-j,x+u,y+1-j),fill=col(DUST,a*.27))
    d.ellipse((x-u+1,y-2-j,x+u-2,y-j),fill=col(SAND,a*.27))
   elif i%2==0:
    o.polygon([(x,y-1),(x+1+(k==0),y),(x,y+1),(x-1,y)],fill=col(ASH,a));pt(o,x,y-1,SAND,a)
   else:
    line(o,[(x,y),(x+1,y+1)],RAW,a);pt(o,x,y,SAND,a*.69)
 return dust,grit

@lru_cache(None)
def rumble_guard():
 # Whole physical outline stays anchored to the matrix even while the floor faces quiver.
 a=Image.new('L',(40,40));d=ImageDraw.Draw(a)
 d.rectangle((1,1,38,38),fill=162);d.rectangle((2,2,37,37),fill=218);d.rectangle((3,3,36,36),fill=255)
 return a
def tremor(under,over,f,idx,amount=1):
 """One-pixel local, alternating sub-floor shift; returns no unit transform."""
 if amount<=.001:return under,over
 phase=f+3*idx
 dx=round(sin(tau*phase/16))
 dy0=round(.78*sin(tau*(phase+3)/16))
 dy1=round(.78*sin(tau*(phase+10)/16))
 result=under.copy()
 for j,(xx,yy) in enumerate([(dx,dy0),(-dx,dy1)]):
  layer=under.copy();alpha=ImageChops.multiply(layer.getchannel('A'),tilemask(idx%2,j,0))
  layer.putalpha(ImageChops.multiply(alpha,rumble_guard()).point(lambda v:round(amount*.87*v)))
  result.alpha_composite(layer,(xx,yy))
 # Settled grit vibrates close to the fracture; no second dust burst, hop or impact ring.
 l=Image.new('RGBA',(40,40));d=ImageDraw.Draw(l)
 for j,(x,y) in enumerate(norm([(5,24),(8,29),(13,23),(25,21),(29,15),(34,18),(35,10),(23,27)],idx%2)):
  p=(phase+j*5)%24
  m=.5+.5*sin(tau*p/24)
  y+=int(m>.69)
  xx=x+round(.73*sin(tau*(phase+j*3)/16))
  pt(d,xx,y,SAND,amount*(.33+.34*m))
  if j%3==0:pt(d,xx+1,y+1,RAW,amount*.73)
 dest=over.copy();dest.alpha_composite(l)
 return result,dest
