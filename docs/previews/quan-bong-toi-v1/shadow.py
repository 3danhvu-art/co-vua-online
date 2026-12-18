"""Original neutral Shadow unit and its render-only visual effects."""
from math import sin,cos,pi,exp
from random import Random
from PIL import Image,ImageDraw,ImageChops
from wormhole import col,clamp,smooth
LILAC='#c2a5ff';ICE='#dceaff';IRIS='#8e6fed';INK='#170f2a';PLUM='#311e52'
TAU=2*pi
def dark(x):return col(x)
def create_shadow():
 im=Image.new('RGBA',(40,40));d=ImageDraw.Draw(im)
 # Sculpted hood and asymmetrical torn mantle, not a King's crown or a stock Pawn recolor.
 d.polygon([(18,4),(22,4),(26,7),(28,11),(29,17),(33,22),(34,27),(31,31),(28,31),(26,34),
            (23,35),(21,33),(19,35),(17,34),(15,36),(12,35),(11,33),(8,33),(7,30),(9,27),(8,25),
            (10,22),(11,17),(13,12),(14,9)],fill='#100c20')
 d.polygon([(18,5),(22,5),(25,8),(27,12),(28,17),(31,22),(32,24),(32,28),(30,30),(26,30),(24,33),
            (22,33),(21,30),(19,33),(16,33),(14,35),(12,33),(12,31),(9,31),(10,27),(9,25),(11,22),
            (12,17),(14,13),(15,9)],fill='#30204d',outline='#514075')
 # Lit hood face, deep empty throat and clipped eye.
 d.polygon([(18,5),(22,5),(25,8),(24,10),(20,10),(17,13),(15,17),(12,19),(13,14),(16,9)],
            fill='#594486')
 d.polygon([(19,6),(22,6),(23,8),(20,9),(17,11),(15,15),(14,17),(13,16),(16,10)],
            fill='#8165b6')
 d.polygon([(21,11),(24,11),(27,14),(27,21),(25,25),(22,27),(17,23),(16,18),(18,14)],
            fill='#120e24')
 d.polygon([(24,13),(26,15),(26,20),(24,23),(22,24),(19,20),(19,17),(20,15)],fill='#20143d')
 d.polygon([(20,16),(23,15),(26,16),(25,18),(22,19),(20,18)],fill='#7858cf')
 d.line([(20,17),(22,17),(24,16),(25,16)],fill='#d7d9ff',width=1)
 d.point((23,17),fill='#fffaff')
 # Body faceting catches directional highlights; torn edges get cool-blue reflected light.
 d.polygon([(14,19),(17,23),(20,28),(18,30),(15,29),(11,31),(12,27),(11,24)],fill='#443067')
 d.polygon([(12,24),(15,20),(15,23),(13,26),(12,30)],fill='#675194')
 d.polygon([(26,20),(28,19),(30,23),(31,27),(28,29),(23,29),(22,32),(20,29),(23,26)],fill='#392959')
 d.polygon([(28,21),(30,24),(31,26),(29,28),(27,28),(27,25)],fill='#5b4285')
 d.polygon([(15,29),(17,28),(19,29),(18,32),(16,32),(14,34),(13,33)],fill='#53417e')
 d.polygon([(10,30),(12,30),(13,33),(12,34),(10,33)],fill='#7760a8')
 d.line([(18,7),(16,10),(15,12)],fill='#9f88ca',width=1)
 d.line([(13,21),(11,24),(12,27)],fill='#8f78bd',width=1)
 d.line([(29,22),(30,24),(31,25)],fill='#7c65b1',width=1)
 d.point((22,34),fill='#64549b')
 return im

def star(d,x,y,s,c):
 d.polygon([(x,y-s),(x+1,y-1),(x+s,y),(x+1,y+1),(x,y+s),(x-1,y+1),(x-s,y),(x-1,y-1)],fill=c)
def save_icons(folder):
 spr=create_shadow();spr.save(folder/'unit-shadow.png')
 for s in (24,12):
  im=Image.new('RGBA',(s,s));d=ImageDraw.Draw(im)
  if s==24:
   d.polygon([(7,0),(16,0),(23,7),(23,16),(16,23),(7,23),(0,16),(0,7)],fill='#1b142f',outline='#6b53a4')
   d.polygon([(11,4),(14,4),(18,11),(19,16),(15,18),(13,17),(11,19),(9,17),(6,18),(5,16),(7,11)],
    fill='#462e69',outline='#8f72c7')
   d.polygon([(12,8),(15,9),(16,13),(14,16),(10,14),(9,12)],fill='#171126')
   star(d,12,12,2,col(ICE))
   d.point((6,6),fill='#9f8ad3');d.point((18,7),fill='#9f8ad3')
  else:
   d.polygon([(5,1),(7,1),(9,4),(11,8),(9,10),(7,9),(5,11),(4,9),(2,10),(1,8),(3,4)],
             fill='#362451',outline='#8766bd')
   d.line([(4,6),(8,6)],fill=ICE);d.point((6,5),fill=ICE)
  im.save(folder/(('small-' if s==12 else '')+'shadow.png'))

def idle(f,phase=1,boost=0):
 """Localized, quiet star-smoke; no tile tint or weapon geometry."""
 im=Image.new('RGBA',(46,44));d=ImageDraw.Draw(im);x0=23;y0=33
 # A tapered floor haze and two upwelling wisps outside the body silhouette.
 for y in range(12,41):
  for x in range(3,43):
   DX=(x-x0)/16.3;DY=(y-y0)/5.1;density=exp(-(DX*DX+DY*DY)*1.40)
   for s in (-1,1):
    fa=(34-y)/25
    w=x0+s*(9.9+sin(fa*6.8-f*.11+s)*3.2)
    a=exp(-((x-w)/2.65)**2)*max(0,sin(pi*clamp(fa)))*(.49+.32*sin(fa*12.5-f*.17+s))
    density=max(density,a*.71)
   if density<.055:continue
   c='#9e81ea' if density>.58 else '#4b3379'
   d.point((x,y),fill=col(c,phase*min(.83,density*(.6+boost*.33))))
 for j in range(8):
  a=(f*.042+j*.271)%1;s=1 if j%2 else -1
  x=round(x0+s*(9+3*sin(j+a*5))+sin(a*9)*1.7);y=round(35-a*(10+j%4*4))
  d.point((x,y),fill=col(ICE if j%4==0 else IRIS,phase*sin(pi*a)*(.39+.44*boost)))
 return im

def summon(f,q):
 """Localized summon marks: floor glint to slow column, no round portal."""
 im=Image.new('RGBA',(48,53));d=ImageDraw.Draw(im)
 if q<=0 or q>=1:return im
 a=smooth(0,.17,q)*(1-smooth(.71,1,q));breath=sin(pi*q)
 for j in range(3):
  z=(q*2.2+j*.21)%1;h=sin(pi*z)*a
  r=4+z*15
  d.line([(24-r,37),(24,37+r*.27),(24+r,37),(24,37-r*.27),(24-r,37)],fill=col(IRIS,h*.76))
 if q<.66:star(d,24,37,round(2+5*breath),col(ICE,a*.93))
 for j in range(17):
  k=(f*.071+j*.291)%1;s=1 if j%2 else -1
  t=24+s*(4+k*11)+2*sin(f*.16+j);y=37-k*(11+16*breath)
  aa=a*sin(pi*k)
  if j%5==0 and aa>.14:star(d,round(t),round(y),2,col(LILAC,aa*.78))
  else:d.point((round(t),round(y)),fill=col(ICE if j%3 else IRIS,aa*.81))
 return im

def materialize(sprite,progress):
 if progress>=1:return sprite
 if progress<=0:return Image.new('RGBA',sprite.size)
 im=sprite.copy();a=Image.new('L',sprite.size)
 for y in range(40):
  line=(38-y)/34
  for x in range(40):
   jitter=sin(x*.9)*.055+sin(x*1.8+y*.99)*.035
   p=smooth(line-.12+jitter,line+.10+jitter,progress)
   a.putpixel((x,y),round(p*255))
 im.putalpha(ImageChops.multiply(a,sprite.getchannel('A')))
 return im

def strike(f,q):
 """A one-square impact with a faceted neutral violet wake, no enduring target status."""
 im=Image.new('RGBA',(48,48));d=ImageDraw.Draw(im)
 if q<=0 or q>=1:return im
 k=sin(pi*smooth(0,1,q));r=11+10*q
 # An inward-facing two-part cut near the impact, rather than a beam to other squares.
 for j,side in enumerate((-1,1)):
  d.line([(24+side*r,32-9*q),(24+side*(r*.83),37-8*q),(24+side*(r*.48),39-8*q)],
         fill=col(LILAC,k*.97),width=2)
  d.line([(24+side*(r+.9),31-9*q),(24+side*(r*.89),35-8*q)],fill=col(ICE,k*.82))
 Y=29
 for j in range(13):
  th=j*TAU/13+q*.23
  x=24+cos(th)*(7+q*14);y=Y+sin(th)*(6+q*9)
  d.line((x,y,x+cos(th)*3,y+sin(th)*2),fill=col(ICE if j%4==0 else IRIS,k*.76))
 return im

R=Random(63)
BITS=[(R.uniform(-15,15),R.uniform(-.5,1),R.uniform(5,18),R.uniform(0,.23),j%5) for j in range(34)]
def disperse(f,q):
 """Return-to-void dust after ordinary capture; no gate or fade before actual capture."""
 im=Image.new('RGBA',(48,50));d=ImageDraw.Draw(im)
 if q<=0 or q>=1:return im
 for u,v,s,lag,kind in BITS:
  k=clamp((q-lag)/(1-lag))
  if k<=0 or k>=1:continue
  p=1-k;rr=(u*(.51+.45*sin(pi*k)))*(1-.63*k)
  x=round(24+rr+v*k*6);y=round(36-k*(15+s)-5*sin(pi*k))
  a=p**.75
  c=ICE if kind==0 else LILAC if kind%2 else IRIS
  if kind==0 and k<.55:star(d,x,y,2,col(c,a*.95))
  else:d.line((x,y,x+round(v*(1-k)*2),y-1),fill=col(c,a*.87))
 for j in (-1,1):
  x=24+j*(10-7*q)
  d.line([(x+j*4,35-q*6),(x,32-q*13),(x-j*2,27-q*15)],fill=col(IRIS,sin(pi*q)*.65),width=1)
 return im
