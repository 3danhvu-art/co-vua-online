"""Dời Ô V3 / Tường Băng: break here, warn there, freeze in place."""
from PIL import Image, ImageDraw, ImageChops
from functools import lru_cache
saturate=lambda x:min(1,max(0,x))
def s(x):
 u=saturate(x);return u*u*(3-2*u)
def scale(im,amount):
 if amount>=.999:return im
 z=im.copy();z.putalpha(z.getchannel('A').point(lambda a:round(a*amount)));return z

# Irregular polygons fit through the original block; they separate only
# within the source tile. A cloth/image cross-fade would not expose seams.
SHAPES=[
 ([(0,0),(22,0),(18,12),(12,18),(0,18)],-3,-2),
 ([(22,0),(39,0),(39,15),(29,17),(18,12)],3,-2),
 ([(0,18),(12,18),(20,26),(13,31),(0,32)],-4,2),
 ([(12,18),(18,12),(29,17),(26,23),(20,26)],-1,1),
 ([(29,17),(39,15),(39,31),(30,30),(26,23)],4,3),
 ([(0,32),(13,31),(17,39),(0,39)],-4,5),
 ([(13,31),(20,26),(26,23),(30,30),(28,39),(17,39)],-1,6),
 ([(30,30),(39,31),(39,39),(28,39)],4,7),
]
LINES=[[(23,3),(20,8),(18,12),(12,18),(7,18),(3,19)],[(18,12),(23,16),(29,17),(34,16),(37,14)],
       [(12,18),(16,22),(20,26),(16,29),(13,31),(8,33)],[(20,26),(25,23),(26,23),(30,30),(29,33),(28,37)]]
@lru_cache(None)
def masks():
 out=[]
 for pts,_,_ in SHAPES:
  im=Image.new('L',(40,40));ImageDraw.Draw(im).polygon(pts,fill=255);out.append(im)
 return out
def build_mask(t,front=False):
 m=Image.new('L',(40,40),0); d=ImageDraw.Draw(m)
 g=s((t-(.555 if front else .425))/(.36 if front else .39))
 # Grow from the foot and climb the two side edges as an actual ice face,
 # with a serrated little frost front instead of a generic straight wipe.
 top=[]
 for x in range(40):
  step=[1,0,-1,-2,-1,0,2,2,0,-1,1][x%11]
  edge=round((abs(x-19.5)/20)*3.8)
  y=round(40-44*g+(step-edge)*min(1,g*3)*min(1,(1-g)*5))
  top.append(y)
  if y<=39:d.line((x,max(0,y),x,39),fill=255)
 return m,top
def draw_wall(under,over,t,a,z,old_back,old_front,new_back,new_front):
 if t<0 or t>=.96:return
 if t<.32:
  old=old_back.copy();old.alpha_composite(old_front)
  gone=s((t-.078)/.23)
  pop=s((t-.071)/.18)
  at=Image.new('RGBA',(40,40)); d=ImageDraw.Draw(at)
  if pop<.001: at=old.copy()
  else:
   for i,(_,dx,dy) in enumerate(SHAPES):
    q=old.copy()
    q.putalpha(ImageChops.multiply(q.getchannel('A'),masks()[i]))
    at.alpha_composite(scale(q,1-gone), (round(dx*pop),round(dy*pop)))
  amp=s(t/.038)*(1-s((t-.135)/.13))
  if amp>0:
   crack=Image.new('RGBA',(40,40)); cd=ImageDraw.Draw(crack)
   for j, line in enumerate(LINES):
    q=s((t-j*.011)/.065)
    points=line[:max(2,1+int((len(line)-1)*q))]
    cd.line(points, fill=(20,64,105,round(200*amp)),width=2)
    cd.line(points, fill=(177,229,253,round(203*amp)),width=1)
   at.alpha_composite(crack)
  under.alpha_composite(at,a)
 # Subdued, open floor-only brackets. Not the board’s normal target dot.
 if .260<t<.49:
  q=s((t-.26)/.055)*(1-s((t-.399)/.09))
  warn=Image.new('RGBA',(40,40)); d=ImageDraw.Draw(warn)
  for x,y,sx,sy in ((4,4,1,1),(35,4,-1,1),(4,35,1,-1),(35,35,-1,-1)):
   corners=[(x,y+sy*6),(x,y),(x+sx*6,y)]
   d.line(corners,fill=(29,75,114,round(130*q)),width=3)
   d.line(corners,fill=(153,213,235,round(198*q)),width=1)
   d.point((x+2*sx,y+2*sy),fill=(191,224,239,round(129*q)))
  under.alpha_composite(warn,z)
 if t>=.425:
  m,top=build_mask(t)
  q=new_back.copy();q.putalpha(ImageChops.multiply(q.getchannel('A'),m));under.alpha_composite(q,z)
  rim=Image.new('RGBA',(40,40)); d=ImageDraw.Draw(rim)
  amp=s((t-.425)/.06)*(1-s((t-.77)/.12))
  for x,y in enumerate(top):
   if 3<=x<=36 and 1<=y<=38 and (x%5!=3):
    d.point((x,y),fill=(156,214,244,round(172*amp)))
    if x%4==0:d.point((x,y+1),fill=(72,149,191,round(150*amp)))
  under.alpha_composite(rim,z)
 if t>=.555:
  m,_=build_mask(t,True)
  q=new_front.copy();q.putalpha(ImageChops.multiply(q.getchannel('A'),m))
  over.alpha_composite(scale(q,.65+.35*s((t-.705)/.19)),z)
