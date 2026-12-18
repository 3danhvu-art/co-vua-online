"""Dịch Bệnh Ăn Mòn: local smoke, retained venom and capture-transfer illustrations."""
from math import sin,cos,pi,exp,hypot
from random import Random
from functools import lru_cache
from PIL import Image,ImageDraw,ImageChops,ImageFilter
from acid import sm,clamp,col
MOSS='#8aab66';LIME='#b8df82';TEAL='#6db38d';ICE='#d5f5b1';DARK='#22362b';SPORE='#456d4f'
TAU=2*pi
def icon(folder):
 for n in (24,12):
  im=Image.new('RGBA',(n,n));d=ImageDraw.Draw(im)
  def pt(x,y):return round(x*n/24),round(y*n/24)
  def pts(v):return [pt(x,y) for x,y in v]
  if n==24:
   d.polygon(pts([(7,0),(16,0),(23,7),(23,16),(16,23),(7,23),(0,16),(0,7)]),fill='#172d24',outline='#5d956b')
  # Three curling fume plumes over a torn corrosive well; no rain glyph.
  d.polygon(pts([(4,17),(7,15),(6,12),(9,10),(11,12),(11,8),(14,6),(15,4),(16,7),(16,10),
                (19,10),(19,13),(18,15),(21,17),(17,19),(8,19)]),
            fill='#2d573e',outline=TEAL)
  for q in [[(7,16),(10,15),(9,13)],[(11,17),(14,15),(13,12),(15,9),(15,6)],[(15,17),(17,16),(18,13)]]:
   d.line(pts(q),fill=LIME)
  for x,y in [(6,8),(18,7),(13,3)]:d.point(pt(x,y),fill=ICE)
  im.save(folder/(('small-' if n==12 else '')+'corrosion.png'))

def warning(f,seed=0):
 im=Image.new('RGBA',(40,40));d=ImageDraw.Draw(im)
 a=sm(6,16,f)*(1-sm(18,32,f))
 if a<=0:return im
 x,y=20,26
 # Beads cluster around a moss stain; no corner box or geometric targeting marker.
 d.ellipse((x-12,y-3,x+12,y+4),fill=col(DARK,.43*a))
 for j in range(7):
  q=(f*.067+j*.199+seed*.07)%1
  px=round(x+cos(j*TAU/7)*(3+q*8));py=round(y+sin(j*TAU/7)*(1+q*4))
  gain=sin(pi*q)*a
  d.ellipse((px-1,py-1,px+1,py+1),fill=col(TEAL,gain*.63))
  d.point((px,py-1),fill=col(ICE,gain*.88))
 return im

R=Random(701)
BITS=[(R.uniform(-12,12),R.uniform(4,18),R.uniform(0,1),j%4) for j in range(15)]
def plume(f,a,seed=0,front=False):
 """A low cloud billowing within the tile; the front bank physically crosses the unit layer."""
 im=Image.new('RGBA',(40,40));d=ImageDraw.Draw(im)
 if a<=.001:return im
 ts=f*.142+seed*1.5
 if front:
  # Full-width loft with soft shoulders; front wraps over torso and base while
  # the pale head and stack information remain readable.
  lobes=[(3,24,6.9,6.3,.81),(10.2,20.4,7.9,8.2,.76),(17.4,26.4,8.4,6.8,.83),
         (23.8,29,8.6,7.2,.81),(30.1,21,8.15,8.15,.81),(37.3,24.1,6.5,6.2,.83),
         (5.2,34.4,6.8,4.9,.75),(15,34,7.45,4.7,.73),(30,34.4,8.4,4.8,.77)]
 else:
  lobes=[(3.1,27,7.1,7.25,.92),(7.7,16.1,7.55,8.3,.83),(14.7,11.5,8.45,9.29,.99),
         (22,19.2,10.25,10.15,.89),(28.1,10.9,8.8,8.4,.94),(34.1,16.5,7.55,8.7,.91),
         (37.4,25.7,6.7,7.65,.92),(6.7,32.8,7.45,5.75,.87),(18.6,33.9,9.3,5.8,.93),
         (31.4,33.9,9.1,5.7,.88)]
 puff=[]
 for j,(x,y,rx,ry,w) in enumerate(lobes):
  m=ts+j*.91
  cx=x+1.24*sin(m)
  cy=y+1.10*sin(m*.78+j*.58)
  rx*=.93+.074*sin(m*.49+.2);ry*=.94+.09*sin(m*.64+j*.41)
  puff.append((cx,cy,1/(rx*rx),1/(ry*ry),w*(.83+.15*sin(m*.77)**2)))
 for y in range(40):
  for x in range(0,40):
   q=0.;best=0.;lifted=0.
   for cx,cy,rx,ry,w in puff:
    dy=y-cy;delta=((x-cx)**2)*rx+dy*dy*ry
    if delta>4.9:continue
    v=exp(-delta)*w
    q+=v
    if v>best:best=v;lifted=dy
   grain=.034*sin(x*2.35+y*3.15+ts*.22)+.035*sin(x*.58+y*.79-ts*.63)
   power=sm(.28,.99,q+grain)
   # Feather by only two pixels, avoiding sound-like square edges while spanning full tile.
   power*=((.36+.64*sm(0,2,x))*(.36+.64*sm(0,2,39-x))
           *(.32+.68*sm(0,2,y))*(.32+.68*sm(0,2,39-y)))
   if power<.014:continue
   light=sm(-.7,4.4,-lifted)*.73+.17*sin(x*.19+y*.29-ts*.67)**2+.1
   # Moss charcoal depth, gray-green curved edges. Front is brighter and more translucent.
   low=(53,86,70) if not front else (72,110,83)
   high=(156,184,143) if not front else (171,201,144)
   rgb=tuple(round(u+(v-u)*min(1.,light)) for u,v in zip(low,high))
   opacity=power*a*(.87 if not front else .65)
   if front:
    # Preserve face and badge. This layer deliberately passes over the lower torso.
    opacity*=(.18+.82*sm(11,27,y))*(1-.63*sm(36,40,y))
   if opacity>.011:im.putpixel((x,y),rgb+(round(opacity*255),))
 for j,(x,y,q,n) in enumerate(BITS):
  p=(f*.043+q+seed*.17)%1
  if front!=(n==0):continue
  xx=round(20+x+2.2*sin(q*7+p*6))
  yy=round((34 if front else 29)-p*(7 if front else 12+y*.32))
  v=sin(pi*p)*a*(.51 if front else .66)
  d.point((xx,yy),fill=col(ICE if n==0 or n==1 else TEAL,v))
  if n==1 and p<.58:d.point((xx+1,yy),fill=col(TEAL,v*.56))
 return im

def infected(sprite,stack,f,at_tile=False,*,collapse_cue=False,compact=True):
 """Glossy irregular veins and patina over the real silhouette, not a global unit tint."""
 if not stack:return sprite
 im=sprite.copy();l=Image.new('RGBA',sprite.size);d=ImageDraw.Draw(l)
 x0,y0,x1,y1=sprite.getbbox(); sx=x1-x0;sy=y1-y0
 def xy(u,v):return round(x0+sx*u),round(y0+sy*v)
 def pts(q):return [xy(u,v) for u,v in q]
 strength=.47+.49*(min(stack,100)/100)**.59
 if at_tile:strength+=.11
 beat=.73+.20*sin(f*.13)**2
 patches=[
  ([(.23,.33),(.39,.40),(.34,.48),(.39,.58),(.31,.69),(.33,.78),(.24,.82),(.18,.68),(.24,.59),(.17,.52),(.19,.44)],
   [(.20,.42),(.28,.46),(.24,.55),(.29,.64),(.25,.72)]),
  ([(.70,.41),(.82,.46),(.75,.58),(.76,.65),(.67,.72),(.69,.81),(.59,.86),(.57,.79),(.61,.71),(.58,.65),(.65,.57)],
   [(.72,.47),(.69,.56),(.65,.59),(.67,.66),(.62,.75)]),
  ([(.40,.68),(.50,.72),(.52,.80),(.48,.88),(.49,.96),(.39,.93),(.40,.87),(.35,.79)],
   [(.41,.77),(.46,.83),(.43,.89)])
 ]
 for j,(shape,path) in enumerate(patches):
  if compact:
   cx=sum(u for u,_ in shape)/len(shape);cy=sum(v for _,v in shape)/len(shape)
   def contract(q):return [(cx+(u-cx)*.80,cy+(v-cy)*.83) for u,v in q]
   shape,path=contract(shape),contract(path)
  glow=min(1,strength*(.83+.18*sin(f*.16+j*.9)**2))
  d.polygon(pts(shape),fill=col('#738e46',strength*.73),outline=col('#3c6747',strength*.91))
  if j<2:d.line(pts(path),fill=col('#a3ca55',glow*.90),width=2)
  else:d.line(pts(path),fill=col(LIME,glow*.94),width=1)
  hb=path[1:4] if j%2 else path[:3]
  d.line(pts(hb),fill=col('#d1f78a',glow*beat*.94))
  px,py=xy(*path[1]);d.point((px,py-1),fill=col('#f0ffbe',glow*beat*.89))
 for j,(u,v) in enumerate([(.49,.50),(.54,.58),(.27,.37),(.36,.85),(.74,.78),(.59,.63),(.67,.45),(.44,.95)]):
  x,y=xy(u,v);k=strength*(.56+.22*sin(f*.15+j)**2)
  if j%3==0 and not compact:d.ellipse((x-1,y-1,x+1,y+1),fill=col('#63844f',k*.78))
  elif j%3==0:d.point((x+1,y),fill=col('#3e7048',k*.85))
  d.point((x,y),fill=col(ICE if j%2 else LIME,k*.94))
 l.putalpha(ImageChops.multiply(l.getchannel('A'),sprite.getchannel('A')))
 im.alpha_composite(l)
 if collapse_cue:im.alpha_composite(fissures(sprite,stack,f))
 return im

def transfer(f,q,victim):
 """Peel the defeated Pawn's poison coating directly into the Rook on contact."""
 im=Image.new('RGBA',(40,40));d=ImageDraw.Draw(im)
 if q<=0 or q>=1:return im
 draw_a=sm(0,.10,q)*(1-sm(.72,1,q))
 peel=sm(.05,.62,q)
 connect=sm(.03,.33,q)*(1-sm(.53,.74,q))
 # The lost Pawn's residue is not another physical piece. Only viscous green pigment
 # peels off the former silhouette at the point of contact; it pulls into the new torso.
 src=victim.getchannel('A')
 for y in range(6,34):
  for x in range(8,33):
   if src.getpixel((x,y))<150:continue
   # Local delamination advances from the right rim inward, yielding one moss shell.
   t=(x-14)*.23+(y-9)*.09
   if sin(t+q*9)<.48 or y<11 or (x+y)%3==1:continue
   start=sm(0,.35,q);end=1-sm(.31,.61,q)
   px=round(x+(22-x)*peel);py=round(y+(26-y)*peel)
   k=draw_a*start*end*(.57+.28*sin(t*q*5+.8)**2)
   if 1<=px<=38 and 1<=py<=38:
    d.point((px,py),fill=col(ICE if (x+y)%4==0 else LIME,k*.94))
    if (x+y)%5==0:d.point((px+1,py),fill=col(TEAL,k*.75))
 # Contraction trail bends across the contact shell, with one leading mass.
 if connect>.01:
  z=sm(.05,.66,q)
  pts=[(30-2.1*z,14+2.8*z),(30-2.9*z,18+1.5*z),(27-2.7*z,21+2*z),(24-1.1*z,23+2*z),(21.5,26)]
  d.line(pts,fill=col('#41674b',draw_a*connect*.94),width=5)
  d.line(pts[1:],fill=col(TEAL,draw_a*connect*.97),width=3)
  d.line(pts[2:],fill=col(LIME,draw_a*connect*.97),width=1)
  d.ellipse((20,24,24,28),fill=col(LIME,connect*.82))
  d.point((22,25),fill=col(ICE,connect*.91))
 # A single thickened embrace wraps once around the receiving torso, then sinks in.
 embrace=sm(.30,.62,q)*(1-sm(.71,1,q))
 if embrace>.01:
  phi=q*.89
  for j in range(2):
   points=[]
   for n in range(32):
    k=(n/31)*(.9+j*.32)*pi
    points.append((20+(12-j*2)*cos(k+phi+j*.43),25+(4-j*.65)*sin(k+phi+j*.43)))
   d.line(points,fill=col(TEAL,embrace*.74),width=3 if j==0 else 2)
   d.line(points[4:25],fill=col(ICE if j==0 else LIME,embrace*.91),width=1)
 return im

SPLITS=[
 [(3,0),(19,0),(18,12),(20,17),(15,20),(5,19)],
 [(19,0),(39,0),(39,18),(28,17),(23,20),(15,20),(20,17),(18,12)],
 [(3,19),(15,20),(20,23),(17,29),(5,31)],
 [(15,20),(23,20),(28,17),(39,18),(39,28),(24,30),(17,29),(20,23)],
 [(4,30),(17,29),(24,30),(21,39),(3,39)],
 [(24,30),(39,28),(39,39),(21,39)],
]
CRACKS=[[(18,5),(18,12),(20,17),(15,20),(20,23),(17,29),(24,30),(21,38)],
        [(8,19),(15,20),(23,20),(28,17),(32,18)],[(8,30),(17,29),(24,30),(32,29)]]
def fissures(sprite,stack,f):
 """Luminous hairline fracture in the ceramic, distinct from wet toxin spots."""
 im=Image.new('RGBA',sprite.size)
 level=sm(83,97,stack)  # presentation only, never a rule or game-state write
 if level<=0:return im
 d=ImageDraw.Draw(im);x0,y0,x1,y1=sprite.getbbox()
 def pts(path):return [(round(x0+(x1-x0)*u),round(y0+(y1-y0)*v)) for u,v in path]
 forks=[
  [(.53,.12),(.46,.26),(.55,.35),(.45,.46),(.55,.56),(.48,.66),(.54,.80),(.49,.90)],
  [(.46,.26),(.33,.33),(.29,.41),(.21,.44)],
  [(.45,.46),(.59,.47),(.67,.41),(.81,.43)],
  [(.48,.66),(.34,.64),(.27,.71),(.18,.72)],
  [(.54,.80),(.69,.75),(.78,.80)]
 ]
 for i,path in enumerate(forks):
  a=level*(1 if not i else .74)*(.83+.17*sin(f*.18+i*.91)**2)
  p=pts(path)
  d.line(p,fill=col('#17432c',a*.99),width=3)
  d.line(p,fill=col('#85f89a',a*.99),width=1)
  if not i:
   for k in (2,4,6):d.point(p[k],fill=col('#e5ffc2',a))
  elif stack>=96:
   d.point(p[-2],fill=col('#bbffc3',a))
 im.putalpha(ImageChops.multiply(im.getchannel('A'),sprite.getchannel('A')))
 return im

def glazed(sprite,f,gain,*,fracture=True):
 im=infected(sprite,100,f,True,compact=fracture)
 tint=Image.new('RGBA',(40,40),'#79a66b')
 tint.putalpha(sprite.getchannel('A').point([round(v*gain*.55) for v in range(256)]))
 im.alpha_composite(tint)
 if fracture:im.alpha_composite(fissures(sprite,100,f))
 return im

@lru_cache(None)
def pieces(raw):
 im=Image.frombytes('RGBA',(40,40),raw)
 ret=[]
 for poly in SPLITS:
  mask=Image.new('L',(40,40));ImageDraw.Draw(mask).polygon(poly,fill=255)
  sh=im.copy();sh.putalpha(ImageChops.multiply(im.getchannel('A'),mask))
  box=sh.getbbox()
  if box:ret.append((sh.crop(box),box[0],box[1]))
 return ret

def gel(d,x,y,u,v,q,a,t0=0.,t1=1.,heavy=False):
 """Viscoelastic bridge with thick attached end lobes and a narrowing middle."""
 if a<=0 or t1<=t0:return
 bend=(4.0+3.2*sm(.22,.61,q))*(1 if heavy else .57)
 thick=(4.5 if heavy else 2.10)*(1-.22*sm(.41,.65,q))
 core=(1.60 if heavy else .69)*(1-.61*sm(.44,.65,q))
 L=[];R=[];shine=[]
 for i in range(23):
  t=t0+(t1-t0)*i/22;dx=u-x;dy=v-y+bend*pi*cos(pi*t)
  norm=max(1,hypot(dx,dy));nx,ny=-dy/norm,dx/norm
  z=abs(2*t-1)**2.3
  w=core+(thick-core)*z
  if t0>0:w*=sm(t0,t0+.16,t)
  if t1<1:w*=1-sm(t1-.17,t1,t)
  px=x+(u-x)*t;py=y+(v-y)*t+bend*sin(pi*t)
  L.append((px+nx*w,py+ny*w));R.append((px-nx*w,py-ny*w))
  shine.append((px-nx*w*.52,py-ny*w*.52))
 d.polygon(L+R[::-1],fill=col('#366744',a*.98))
 inner=[((p[0]+q[0])*0.5,(p[1]+q[1])*0.5) for p,q in zip(L,R)]
 if heavy:
  band1=[(p[0]*.81+c[0]*.19,p[1]*.81+c[1]*.19) for p,c in zip(L,inner)]
  band2=[(p[0]*.70+c[0]*.30,p[1]*.70+c[1]*.30) for p,c in zip(R,inner)]
  d.polygon(band1+band2[::-1],fill=col('#a1c75c',a*.97))
 else:d.line(inner,fill=col(LIME,a*.86),width=1)
 d.line(shine,fill=col('#d6efa0',a*.89),width=1)
 if heavy and t0<=.09:d.point((round(x+1),round(y-1)),fill=col('#f4ffc1',a))
 if heavy and t1>=.90:d.point((round(u-1),round(v-1)),fill=col('#f4ffc1',a))

def collapse(f,q,sprite):
 """Two sets of actual solid fragments fall outward, pulling a sticky green bridge."""
 im=Image.new('RGBA',(40,40));d=ImageDraw.Draw(im)
 if q<=0:return glazed(sprite,f,.62)
 if q>=1:return im
 if q<.21:
  gain=sm(0,.21,q);core=glazed(sprite,f,.55+.45*gain)
  c=Image.new('RGBA',(40,40));p=ImageDraw.Draw(c)
  for j,path in enumerate(CRACKS):
   if gain<j*.15:continue
   k=sm(j*.13,1,gain)
   p.line(path,fill=col('#356d45',k*.94),width=2)
   p.line([(x+1,y-1) for x,y in path],fill=col(ICE,k*.92))
  c.putalpha(ImageChops.multiply(c.getchannel('A'),sprite.getchannel('A')))
  core.alpha_composite(c);im.alpha_composite(core)
  return im
 fan=sm(.21,.54,q)
 gravity=sm(.43,.80,q)
 fade=1-sm(.85,1,q)
 chunks=[]
 # Interleaved left/right fragments separated into two grounded piles, leaving the center open.
 xs=[7.8,31.9,7.7,32.35,10.3,29.8]
 floor=[30.5,30.1,33.5,34.,36.4,36.5]
 for j,(part,x0,y0) in enumerate(pieces(glazed(sprite,0,.96,fracture=False).tobytes())):
  oldx=x0+part.width/2;oldy=y0+part.height/2
  side=-1 if j%2==0 else 1
  x=oldx+(xs[j]-oldx)*fan
  # Crown leans and falls with more lift and longer drop, base cracks late, stays low.
  rot=(23+(2-j//2)*12)
  air=oldy-fan*(.6+(2-j//2)*1.18)*(1-gravity)
  y=air+(floor[j]-air)*gravity
  if .76<q<.88:y-=sin((q-.76)/.12*pi)*(.90 if j<2 else .56)
  sh=part.rotate(round(side*(rot*fan+gravity*(9+j%3))),Image.Resampling.NEAREST,expand=True)
  sh.putalpha(sh.getchannel('A').point([round(v*fade) for v in range(256)]))
  chunks.append((x,y,sh))
 if len(chunks)==6:
  # One thick pulled ribbon between halves. Small amounts remain on crown & base fragments.
  for k,(i,j,limit,heavy) in enumerate([(2,3,.66,True),(0,1,.56,False),(4,5,.59,False),(0,2,.51,False),(3,5,.53,False)]):
   x,y,_=chunks[i];u,v,_=chunks[j]
   shift=1 if u>x else -1
   x+=shift*1.8;u-=shift*1.8
   a=sm(.21,.29,q)*fade
   if q<limit:
    gel(d,x,y,u,v,q,a*(1-.17*sm(limit-.09,limit,q)),heavy=heavy)
   elif q<.85:
    zip0=sm(limit,.84,q)
    reach=.36*(1-zip0)
    if reach>.020:
     gel(d,x,y,u,v,q,a*(1-zip0),t0=0.,t1=reach,heavy=heavy)
     gel(d,x,y,u,v,q,a*(1-zip0),t0=1-reach,t1=1.,heavy=heavy)
    dd=sin(pi*zip0)*a
    px=round((x+u)/2+sin(k)*2*zip0);py=round(min(37,(y+v)/2+5+6*zip0*zip0))
    d.line((px,py-2,px,py+1),fill=col(LIME,dd*.97))
    d.point((px+1,py),fill=col(ICE,dd*.70))
 if q>=.72:
  t=sm(.72,.93,q);v=sin(pi*t)*.63+.29*(1-t)
  for k,x in enumerate((8,31)):
   rr=4+4*t
   d.ellipse((max(0,x-rr),36,min(39,x+rr),39),fill=col('#71a65b',v*.77*fade))
   d.line((max(0,x-rr+1),37,min(39,x+rr-2),37),fill=col(LIME,v*.87*fade))
 for x,y,sh in chunks:
  im.alpha_composite(sh,(round(x-sh.width/2),round(y-sh.height/2)))
 return im
