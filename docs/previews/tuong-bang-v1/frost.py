"""Private pixel-art visual, not weather rules."""
from functools import lru_cache
from math import sin,cos,tau
from random import Random
from PIL import Image,ImageDraw,ImageChops,ImageColor
from card_wall import build_mask as old_growth
def clamp(a):return min(1,max(0,a))
def sm(a,b,x):
 u=clamp((x-a)/(b-a));return u*u*(3-2*u)
def col(c,a=1):
 return (*ImageColor.getrgb(c),round(255*clamp(a)))
def scale(im,a):
 if a>=.999:return im
 x=im.copy();x.putalpha(x.getchannel('A').point(lambda i:round(a*i)));return x
def clip(im,mask):
 q=im.copy();q.putalpha(ImageChops.multiply(q.getchannel('A'),mask));return q
def spark(d,x,y,c,a,size=1):
 for t in range(-size,size+1):
  d.point((x+t,y),fill=col(c,a if abs(t)<=1 else a*.65))
  d.point((x,y+t),fill=col(c,a if abs(t)<=1 else a*.65))
 d.point((x,y),fill=col('#fcffff',a))
def chip(d,x,y,r,s,c,a):
 d.polygon([(x,y-r),(x+s,y),(x,y+r),(x-s,y)],fill=col(c,a))
def lino(d,pts,c,a,n=1):
 d.line(pts,fill=col(c,a),width=n)
def ice_badge(wall=False):
 # One silhouette per concept: faceted glacier summit for weather, stacked wall for skill.
 im=Image.new('RGBA',(24,24));d=ImageDraw.Draw(im)
 rim=[(0,12),(5,5),(11,1),(17,3),(23,11),(23,15),(17,21),(7,22),(1,17)]
 d.polygon(rim,fill='#243e62',outline='#527a9e')
 d.line((2,12,7,6,12,3,18,5),fill='#a0d0ee')
 d.line((5,18,9,20,17,19,21,15),fill='#2d5778')
 if wall:
  d.polygon([(5,9),(8,6),(17,6),(19,8),(19,17),(6,17),(5,15)],fill='#3b84b3',outline='#b8f1fd')
  d.polygon([(5,9),(8,6),(17,6),(19,8),(16,10),(5,10)],fill='#82ccef')
  d.line((6,13,18,13),fill='#d0f4ff')
  d.line((10,10,10,12),fill='#92d9f5')
  d.line((14,14,14,16),fill='#92d9f5')
  d.line((16,10,16,16),fill='#366897')
  d.point((8,7),fill='#ffffff')
 else:
  d.polygon([(3,15),(7,9),(10,11),(14,5),(19,10),(21,16),(19,18),(6,18)],fill='#4593bc',outline='#b8effc')
  d.polygon([(8,15),(14,5),(17,10),(16,13),(20,16),(9,17)],fill='#7ec7ec')
  d.polygon([(11,11),(14,5),(17,10),(14,9),(13,11)],fill='#f5ffff')
  d.polygon([(13,15),(16,12),(19,16)],fill='#326290')
 d.point((4,12),fill='#e5ffff')
 return im
def ice_micro(wall=False):
 im=Image.new('RGBA',(12,12));d=ImageDraw.Draw(im)
 if wall:
  d.polygon([(1,4),(3,2),(9,2),(10,3),(10,9),(1,9)],fill='#3a6b9b',outline='#bcefff')
  d.line((2,4,10,4),fill='#e6fcff');d.line((2,6,10,6),fill='#79bddb')
  d.line((5,5,5,6),fill='#bcefff');d.line((7,7,7,8),fill='#bcefff')
 else:
  d.polygon([(0,8),(3,4),(5,6),(7,1),(9,3),(11,8),(10,9),(1,9)],fill='#72b5d7',outline='#15506d')
  d.line((3,8,7,2,10,7),fill='#baf6ff');d.point((7,2),fill='#fff')
 return im
def floor_marks(im,f,j,level,alpha=1):
 if alpha<=0:return im
 q=scale(im,alpha*.86);d=ImageDraw.Draw(q)
 colHi='#ddf9ff';o=alpha*(.76+.24*sin(f*.17+j)**2)
 # Frost blooms under board pieces; not removable/hotseat info.
 for j2,(x,y,dx,dy) in enumerate([(4,4,1,1),(35,4,-1,1),(4,35,1,-1),(35,35,-1,-1)]):
  a=o*(.65+.10*level)
  pts=[(x,y),(x+dx*(5+level),y+dy*(3+level)),(x+dx*(4+level),y+dy*(6+level))]
  lino(d,pts,'#295476',a,2);lino(d,pts,'#9ee1f4',a*.92)
  d.point((pts[1][0],pts[1][1]),fill=col(colHi,a))
  if level>=2:
   xx,yy=pts[-1];lino(d,[(xx,yy),(xx+dx*(2+level),yy+dy)],'#8acbe4',a*.72)
 return q
def activation(back,front,f,j,p,landed=False):
 """In-place bottom-up glass growth from Dời Ô's accepted frost mask."""
 b=Image.new('RGBA',(40,40));o=Image.new('RGBA',(40,40)); d=ImageDraw.Draw(b)
 if p<0:return b,o
 seal=sm(0,.19,p);finish=sm(.12,.96,p)
 # Footing is a crystalline lip and scattered specular points, bound to the selected square.
 q=seal*(1-.20*finish)
 d.polygon([(2,35),(7,30),(33,30),(37,34),(35,39),(5,39)],fill=col('#326995',q*.55))
 lino(d,[(3,36),(8,33),(13,35),(21,33),(27,34),(32,32),(36,35)],'#b2e9fc',q*.8)
 m,ys=old_growth(.425+.39*sm(.04,.85,p),False)
 mf,_=old_growth(.555+.36*sm(.20,.96,p),True)
 b.alpha_composite(clip(back,m))
 o.alpha_composite(clip(front,mf))
 # Faceted front from the existing glass plus controlled accent planes.
 glass=Image.new('RGBA',(40,40));g=ImageDraw.Draw(glass)
 g.polygon([(4,8),(9,3),(27,3),(22,7),(19,8)],fill=col('#d1f4ff',.30))
 g.polygon([(29,6),(34,6),(37,9),(37,34),(34,35),(34,11)],fill=col('#357caf',.33))
 g.polygon([(7,9),(12,8),(10,28),(6,33),(6,16)],fill=col('#a0e0ff',.2))
 lino(g,[(5,12),(7,8),(12,7),(18,7),(21,6),(26,6)],'#e5fbff',.7)
 lino(g,[(33,8),(35,9),(35,15),(36,16),(36,30)],'#a7d4ef',.47)
 if landed:
  f0=(f+7*j)%50
  a=sm(9,16,f0)*(1-sm(22,29,f0))
  if a:
   x=18+round((f0-9)/20*10)
   lino(g,[(x-2,7),(x+2,7)],'#f8ffff',a*.64)
 o.alpha_composite(clip(glass,mf))
 # During the growth only, travelling serrated top and rising chips advertise height.
 frost=Image.new('RGBA',(40,40));g=ImageDraw.Draw(frost)
 a=sm(.12,.24,p)*(1-sm(.72,.96,p))
 for x,y in enumerate(ys):
  if 4<=x<35 and 3<=y<=37 and x%6!=4:
   g.point((x,y),fill=col('#e5faff',a*.88))
   if x%5 in [1,2]:g.point((x,y+1),fill=col('#5ec0ef',a*.85))
 for k in range(8):
  i=(k*37+j*13)%67
  t=clamp((p-.14-(i%5)*.035)/.65)
  x=round(6+i%29+(i%5-2)*t);y=round(33-(8+i%21)*sin(t*2))
  aa=sm(0,.23,t)*(1-sm(.49,1,t))
  if 3<=x<37 and 3<=y<39:
   chip(g,x,y,1+(k%2),1,'#aceaff',aa*.78)
 o.alpha_composite(frost)
 # Foot condensation decays after impact, then only subtle corner breaths in idle.
 mist=Image.new('RGBA',(40,40));g=ImageDraw.Draw(mist)
 for k in range(4):
  u=clamp((p-.48-k*.064)/.53)
  x=round(15+k*3+(k-1.5)*u*6);y=round(35-5*sin(u*3.1416))
  a=sm(0,.22,u)*(1-sm(.5,1,u))*.22
  if not a:continue
  g.ellipse((x-6,y-2,x+6,y+2),fill=col('#c2e2f8',a))
  g.ellipse((x-3,y-3,x+2,y+1),fill=col('#d9f0ff',a))
 if landed:
  for k in range(2):
   u=(f+19*k+11*j)%50/50
   x=7+25*k+round((u-.5)*3);y=36-round(u*3)
   a=sm(.08,.29,u)*(1-sm(.53,.93,u))*.18
   if a:g.ellipse((x-4,y-1,x+4,y+1),fill=col('#c4edfc',a))
 o.alpha_composite(mist)
 return b,o

def cold_front(dst,f,begin,end):
 """A single subdued diagonal white-out, masked to the board and settling outward."""
 p=clamp((f-begin)/(end-begin))
 if not 0<p<1:return
 amp=sm(0,.30,p)*(1-sm(.46,1,p))
 im=Image.new('RGBA',(320,320));d=ImageDraw.Draw(im)
 # Broad translucent wind ribbons with pixel-stepped fringes (no new hazard mask).
 for k in range(7):
  offset=-115+425*p+k*26
  line=[(x,round(offset+(320-x)*.27+11*sin(x*.026+k*.9+p*10))) for x in range(0,321,8)]
  for opacity,width in [(.05,26),(.045,15),(.066,7),(.14,1)]:
   lino(d,line,'#bceafa',amp*opacity,width)
 r=Random(91)
 for k in range(160):
  ox=r.random()*400;oy=r.random()*365;v=.5+r.random()
  x=round((ox+p*145*v)%400)-30;y=round((oy+p*80*v)%365)-25
  if not(2<x<318 and 2<y<318):continue
  a=amp*min(1,min(x,320-x,y,320-y)/9)*(.22+.48*r.random())
  if k%11==0:spark(d,x,y,'#d3f5fe',a,2)
  elif k%4==0:lino(d,[(x-2,y-1),(x+2,y)],'#caedfe',a*.67)
  else:d.point((x,y),fill=col('#d3f8ff',a))
 dst.alpha_composite(im,(20,108))
