"""Ground-up fire pillars, not a meteor. Artwork only."""
from math import sin,cos,sqrt,tau
from functools import lru_cache
from random import Random
from PIL import Image,ImageDraw,ImageColor,ImageChops
COAL='#4a1c1a';RUBY='#a83023';RED='#d84a24';FLAME='#fb7432';AMBER='#ffac45';GOLD='#ffde79';NEAR='#fff0b9';CREAM='#ffffe6';ASH='#484044'
def clamp(x):return max(0,min(1,x))
def sm(a,b,n):
 q=clamp((n-a)/(b-a));return q*q*(3-2*q)
def c(x,a=1):return (*ImageColor.getrgb(x),round(clamp(a)*255))
def line(d,p,x,a=1,w=1):d.line(p,fill=c(x,a),width=w)
def pt(d,x,y,k,a=1):d.point((x,y),fill=c(k,a))
def shade(im,opacity):
 if opacity>=.999:return im
 q=im.copy();q.putalpha(q.getchannel('A').point(lambda v:round(v*clamp(opacity))));return q
def diamond(d,x,y,r,q,a=1):d.polygon([(x,y-r),(x+r,y),(x,y+r),(x-r,y)],fill=c(q,a))
PRESS=[[(0,8),(31,39)],[(0,15),(24,39)],[(0,39)]]
def edge(i,u,v):return (u,v) if i==0 else (39-v,u) if i==1 else (39-u,39-v) if i==2 else (v,39-u)
@lru_cache(None)
def warning(f,k):
 im=Image.new('RGBA',(40,40));d=ImageDraw.Draw(im)
 ttl=.5+.5*sin(f*.31)
 a=(.68,.83,.98)[k-1]*(.84+ttl*.16)
 for i in range(4):
  for x,z in PRESS[k-1]:
   line(d,[edge(i,x,0),edge(i,z,0)],RUBY,a,1)
   for t in range(x,z+1):
    q=(t+i*2)%7
    if q<5:pt(d,*edge(i,t,0),AMBER,a*(.54+.25*ttl))
    elif q==5:pt(d,*edge(i,t,1),FLAME,a*.74)
   if k>=2:
    # Pointed vents push in from the upper and lower tile edges rather than aiming a strike from the sky.
    for u in (7,32):
     line(d,[edge(i,u-4,1),edge(i,u,5),edge(i,u+4,1)],RED,a*.87)
     if k==3:line(d,[edge(i,u-3,2),edge(i,u,5),edge(i,u+3,2)],GOLD,a*.91)
 for k0 in range(7 if k==3 else 3 if k==2 else 0):
  x=(9+4*k0+round(ttl*3))%34+3;y=34-(k0%3)*3
  pt(d,x,y,AMBER,a*.65)
 return im
def vent(f,s):
 im=Image.new('RGBA',(40,40));d=ImageDraw.Draw(im)
 if f<-10 or f>38:return im
 amp=sm(-10,-1,f)*(1-sm(8,38,f))
 jets=[[(3,34),(9,33),(12,29),(16,31),(22,29),(27,33),(35,32)],
       [(9,33),(7,30),(5,29)],[(16,31),(14,35),(11,37)],[(26,33),(28,35),(33,35)]]
 for j,z in enumerate(jets):
  line(d,[(x,y+int(s%2)) for x,y in z],COAL,amp,4 if j==0 else 2)
  line(d,z,RED,amp,2 if j==0 else 1)
  if j==0:line(d,z[1:-1],AMBER,amp)
 if 0<=f<=30:
  a=sm(0,3,f)*(1-sm(7,28,f))
  q=5+f*.56
  d.ellipse((20-q,33-q*.31,20+q,33+q*.31),outline=c(GOLD,a*.77))
  d.ellipse((20-q*.67,33-q*.22,20+q*.67,33+q*.22),outline=c(FLAME,a*.88))
 return im
def plume(f,s):
 """Plume tip rises from bottom of its one cell. Only short wisps remain after launch."""
 b=Image.new('RGBA',(40,90));t=Image.new('RGBA',(40,90))
 if f<0 or f>=45:return b,t
 d=ImageDraw.Draw(b);o=ImageDraw.Draw(t)
 g=sm(-1,11,f);fall=1-sm(18,39,f);punch=sm(-1,3,f)*(1-sm(11,20,f))
 h=(9+76*g)*(fall**.56)
 w=(4+13*g)*(.62+.38*fall)
 drift=.7+2.9*sin((f+s*6)*.33)
 rear=sm(-1,4,f)*(1-sm(24,43,f))
 def sl(v):return 20+drift*v+3*sin(v*6+f*.32+s*1.7)*v
 def xy(u,v):
  return (round(sl(v)+u*w),min(88,max(0,round(81-v*h))))
 # Each ribbon breaks at a different height and leans opposite its visible neighbor.
 imp=[]; points=[(-.78,0),(-1.06,.11),(-.64,.19),(-.85,.37),(-.42,.45),(-.56,.65),(-.22,.55),(-.31,.83),(-.06,.71),(.15,1),(.35,.74),(.52,.86),(.51,.66),(.86,.54),(.67,.38),(1.04,.19),(.66,.16),(.91,.03)]
 d.polygon([xy(u,v) for u,v in points],fill=c(RED,.85*rear))
 d.polygon([xy(u,v) for u,v in [(-.76,0),(-.79,.15),(-.43,.21),(-.6,.42),(-.24,.40),(-.33,.53),(-.11,.69),(.17,.88),(.25,.68),(.46,.7),(.4,.53),(.67,.44),(.49,.27),(.74,.13),(.64,0)]],fill=c(FLAME,.89*rear))
 d.polygon([xy(u,v) for u,v in [(-.45,0),(-.44,.3),(-.14,.36),(-.17,.55),(.12,.72),(.16,.58),(.38,.59),(.32,.4),(.48,.24),(.38,.1),(.4,0)]],fill=c(AMBER,.83*rear))
 for vv in (.18,.27,.39,.56,.67,.79):
  if vv*h<4:continue
  x,y=xy((.34+.32*sin(f*.34+vv*16+s))*sgn(vv),vv)
  line(d,[(x,y),(x+int(drift*.45),y-2),(x+1,y-4)],GOLD,.66*rear)
 # Narrow, bright foreground columns fringe the piece; the central silhouette is not erased.
 for j,ux in enumerate([-.63,.59]):
  a=rear*(.78 if j==0 else .69)
  off=.05*sin(f*.58+j+2*s)
  pp=[(ux-.18,0),(ux-.21,.18),(ux-.08,.29),(ux-.17,.39),(ux+.08,.58),(ux+.13,.41),(ux+.23,.24),(ux+.12,.12),(ux+.27,0)]
  o.polygon([xy(u+off,v) for u,v in pp],fill=c(AMBER,a))
  line(o,[xy(ux,0),xy(ux-.03,.17),xy(ux+.07,.3),xy(ux+.003,.43)],GOLD,a*.98)
  if j==0:
   line(o,[xy(ux,0),xy(ux,.10)],CREAM,punch*.88)
 o.ellipse((7,78,34,85),fill=c(AMBER,punch*.76))
 o.ellipse((12,79,28,83),fill=c(NEAR,punch*.83))
 o.ellipse((15,80,24,82),fill=c(CREAM,punch*.93))
 r=Random(4392+s*147)
 for i in range(38):
  x=r.uniform(-13,13);dx=r.uniform(-12,12);ham=r.uniform(32,84);st=r.uniform(-1,14);life=r.uniform(12,31);rad=r.randrange(1,3)
  q=(f-st)/life
  if not 0<q<1:continue
  xx=round(20+x+dx*q*.56+sin(q*6+i)*2.4);yy=round(82-ham*(1-(1-q)**1.5))
  if not 1<=xx<=38 or yy<2:continue
  a=(1-sm(.51,1,q))*.91
  if i%6==0:diamond(o,xx,yy,rad,GOLD,a)
  elif i%3==0:line(o,[(xx,yy),(xx-1,yy+2)],FLAME,a)
  else:pt(o,xx,yy,NEAR if i%5==0 else AMBER,a)
 return b,t
def sgn(v):return 1 if .28<v<.57 else -1
@lru_cache(None)
def fatal(sprite_path,f):
 src=Image.open(sprite_path).convert('RGBA'); mask=src.getchannel('A');dest=Image.new('RGBA',(40,40));d=ImageDraw.Draw(dest)
 if f<0 or f>=42:return dest
 r=Random(3240)
 for y in range(2,39):
  for x in range(3,38):
   if not mask.getpixel((x,y)):continue
   q=r.random()
   go=sm(10+15*q,23+12*q,f)
   if go>.98:continue
   want=sm(1,9,f)*(1-sm(15,28,f))
   n=mask.getpixel((x,y))/255*(1-go)
   step=round(sm(11,19,f)*(q-.5)*8)
   dx=x+step;dy=y-round(sm(11,33,f)*((1-q)*6))
   if f<7 and q<.65:pt(d,dx,dy,NEAR,n*(.66+.34*want))
   elif want>.24 and (x+y)%5<2:pt(d,dx,dy,GOLD,n*.95)
   else:pt(d,dx,dy,ASH if q<.69 else COAL,n)
 for j in range(23):
  x=r.randrange(8,33);y=r.randrange(13,38);life=r.uniform(17,32);dx=r.uniform(-8,8);st=r.uniform(3,15)
  q=(f-st)/life
  if not 0<q<1:continue
  xx=round(x+dx*q);yy=round(y-20*q)
  if 0<=xx<40 and 0<=yy<40:pt(d,xx,yy,GOLD if j%5==0 else AMBER,.89*(1-q))
 return dest
def brand_icon(sz):
 im=Image.new('RGBA',(24,24));d=ImageDraw.Draw(im)
 p=[(1,9),(7,3),(16,1),(22,6),(23,16),(16,21),(6,22),(1,17)]
 d.polygon(p,fill=c('#3c211e'),outline=c('#bf5f36'))
 d.polygon([(5,16),(9,14),(10,10),(9,7),(12,5),(15,2),(15,8),(18,11),(17,15),(20,17),(15,19),(8,19)],fill=c(RED))
 d.polygon([(7,17),(10,15),(11,11),(10,9),(13,6),(14,4),(14,10),(16,12),(15,16),(18,17),(13,18),(9,18)],fill=c(AMBER))
 d.polygon([(10,17),(12,14),(12,11),(14,8),(14,12),(15,14),(14,17)],fill=c(NEAR))
 return im if sz==24 else im.resize((sz,sz),Image.Resampling.NEAREST)

def smolder(sprite_path,f,amp):
 """Slow, heavy soot and low ember seams tied to the existing sprite's flanks."""
 halo=Image.new('RGBA',(40,40));cast=Image.new('RGBA',(40,40))
 if amp<=.001:return halo,cast
 body=Image.open(sprite_path).convert('RGBA');m=body.getchannel('A')
 d=ImageDraw.Draw(halo);o=ImageDraw.Draw(cast)
 GREY='#61516a';INK='#392631';SEAM='#4c2c35';CRUST='#702c32';EMBER='#e58447'; c0='#edab68'
 rng=Random(4001)
 for j in range(9):
  p=(f+12*j)%58/58
  x0=(9 if j%2==0 else 31)+rng.uniform(-2,2)
  x=round(x0+sin(5.3*p+j*.64)*2+(1 if j%2 else -1)*5*p)
  y=round(35-rng.uniform(8,15)*p)
  a=sm(0,.22,p)*(1-sm(.49,1,p))*amp
  if a<=0:continue
  rx=2+int(3*p);ry=1+int(3*p)
  d.polygon([(x-rx,y),(x-rx+2,y-ry),(x+1,y-ry),(x+rx,y+1),(x+rx-1,y+ry),(x-rx+2,y+ry)],fill=c(INK,a*.75))
  d.polygon([(x-rx+1,y+1),(x-1,y-ry),(x+rx-1,y-ry+2),(x+rx,y+ry),(x-2,y+ry)],fill=c(GREY,a*.61))
  if j%3==0:pt(d,x+1,y+1,EMBER,a*.70)
 # Seams cling to the sprite surface and breathe gently, never became a second attack or aiming mark.
 for j,path in enumerate([[(12,24),(15,24),(15,27),(19,29),(18,31)],[(25,23),(23,26),(25,28),(23,31),(27,34)],[(11,31),(14,30),(17,32),(16,35)]]):
  breathe=.56+.44*sin(f*tau/49+j*.87)**2
  line(o,path,SEAM,amp*(.31+breathe*.18),2)
  line(o,path[1:],CRUST,amp*(.27+breathe*.44))
  for j0,(x,y) in enumerate(path[1:-1]):
   if j0%2==0:pt(o,x,y,EMBER,amp*(.56+breathe*.32))
  jx,jy=path[2]
  if breathe>.72:pt(o,jx,jy,c0,amp*.68)
 cast.putalpha(ImageChops.multiply(cast.getchannel('A'),m))
 return halo,cast
