"""Offline pixel VFX for WeirdChess Hư Không / Lỗ Sâu; no gameplay inputs."""
from math import sin,cos,atan2,pi,hypot,exp
from random import Random
from PIL import Image,ImageDraw
TAU=2*pi
VIO='#ac83ff'; LILAC='#d6bbff'; CYAN='#a9ebff'; MAG='#ed9de9'; INK='#17102e'; AMBER='#ffca9b'
def clamp(v):return min(1,max(0,v))
def smooth(a,b,t):
 q=clamp((t-a)/(b-a));return q*q*(3-2*q)
def rgb(h):return tuple(int(h[i:i+2],16) for i in (1,3,5))
def col(h,a=1):return rgb(h)+(round(clamp(a)*255),)
def mix(a,b,t):return tuple(round(u+(v-u)*clamp(t)) for u,v in zip(a,b))
def arcpts(x,y,rx,ry,a,b,count=20):
 return [(round(x+rx*cos(a+(b-a)*i/count)),round(y+ry*sin(a+(b-a)*i/count))) for i in range(count+1)]
def diamond(d,x,y,r,c,width=1):
 d.line([(x,y-r),(x+r,y),(x,y+r),(x-r,y),(x,y-r)],fill=c,width=width)
def cross_ray(d,x,y,len0,c):
 d.line((x-len0,y,x+len0,y),fill=c);d.line((x,y-len0,x,y+len0),fill=c)
def portal(f,density=1,flare=0,kind='idle'):
 im=Image.new('RGBA',(48,49));d=ImageDraw.Draw(im);cx,cy=24,28
 if density<=.005:return im
 size=.13+.87*density
 phase=f*.12
 rx=18.1*size+2.3*flare;ry=9.8*size+2.1*flare
 # Dark refracted disk, narrow violet rind, and oppositely colored inner swirl fragments.
 for y in range(9,47):
  for x in range(1,47):
   X=(x-cx)/rx;Y=(y-cy)/ry;r=hypot(X,Y)
   ang=atan2(Y,X)
   edge=1+.043*sin(5*ang+phase*.8)+.026*sin(9*ang-phase)
   if r>edge+.23:continue
   wave=.5+.5*sin(5*ang+phase*2.15-10.5*r+.70*sin(ang*2-phase))
   if r<.70:
    v=(r/.72)**1.3
    C=mix((11,7,25),(74,39,121),v*(.32+.62*wave))
    if wave>.87 and .30<r<.80:C=mix(C,rgb(VIO),.37*v)
    d.point((x,y), fill=C+(round(255*density*.98),))
   elif r<edge:
    v=(r-.70)/(edge-.70);C=mix((47,26,82),(143,98,221),v*.65+wave*.32)
    if wave>.70 and (.81<r<.94):C=mix(C,rgb(CYAN if sin(ang+phase)>.52 else LILAC),(.40+flare*.26)*wave)
    if r>.97:C=mix(C,(218,192,255),.45+.35*flare)
    d.point((x,y),fill=C+(round(255*density*.98),))
   elif wave>.28:
    C=rgb(MAG if sin(ang+phase)>.6 else VIO)
    d.point((x,y),fill=C+(round(255*density*(1-(r-edge)/.23)*(.31+.23*wave)),))
 # Thick edge on the near side, uneven broken glints on far side, singular point at center.
 d.line(arcpts(cx,cy,rx,ry,.16,3.04,30),fill=col(VIO,density*.89),width=2)
 d.line(arcpts(cx,cy,rx-.7,ry+.7,.24,2.86,24),fill=col(LILAC,density*(.74+.20*flare)),width=1)
 for k in range(5):
  a=(k*.2+phase*.14)%1*TAU; q=.23+.25*((k%3)/3)
  d.line(arcpts(cx,cy,rx*(.76+.04*(k%3)),ry*.84,a,a+q,15),fill=col(CYAN if k%3==0 else MAG if k%3==1 else VIO,density*.88),width=1)
 # Upright cinders rise on the back edge. Motion is a slow draw-in, then a fast outward ejection.
 for k in range(13):
  u=(phase*.14+k*.23)%1
  rr=(1.18-.39*u+flare*.24)*rx; a=k*2.15+phase*.22
  px=round(cx+rr*cos(a));py=round(cy+ry*sin(a)*.9-u*(9+flare*10))
  gain=density*sin(pi*u)*(.55+flare*.36)
  if gain>.06:
   d.point((px,py),fill=col(LILAC if k%4 else CYAN,gain))
   if k%4==0 and gain>.30:d.point((px,py+1),fill=col(VIO,gain*.65))
 if flare>.09:
  for k in range(8):
   a=k*TAU/8+.1; rr=rx+3+4.4*flare
   xx=cx+cos(a)*rr; yy=cy+sin(a)*(ry+4)
   ll=2+flare*2
   d.line((xx,yy,xx+ll*cos(a),yy+ll*sin(a)),fill=col(CYAN if kind=='exit' else LILAC,density*flare*.95),width=1)
  if kind=='exit':cross_ray(d,cx,cy,round(3+4*flare),col(CYAN,density*flare*.95))
  if kind=='loss':
   for q in (-1,1):
    d.line((cx-4,cy-4*q,cx+4,cy+4*q),fill=col(AMBER,density*flare*.90),width=1)
 return im

def warning(f,p):
 im=Image.new('RGBA',(40,40));d=ImageDraw.Draw(im);cx,cy=20,22
 if p<=0:return im
 alpha=p*(.55+.45*(.5+.5*sin(f*.55)))
 for x,y,i,j in [(7,12,1,1),(33,12,-1,1),(7,31,1,-1),(33,31,-1,-1)]:
  d.line([(x+i*6,y),(x,y),(x,y+j*5)],fill=col(LILAC,alpha),width=1)
 r=8+4*(.5+.5*sin(f*.38))
 for k in range(5):
  a=k*TAU/5+f*.085
  d.line(arcpts(cx,cy,r,r*.57,a,a+.57,12),fill=col(VIO,alpha*.9))
 diamond(d,cx,cy,2,col(CYAN,alpha*.87))
 return im

def shear(f,a,mode):
 im=Image.new('RGBA',(60,60));d=ImageDraw.Draw(im);cx,cy=30,30
 q=clamp(a)
 if q<=0 or q>=1:return im
 if mode=='death':
  # Individual material splinters are pulled inward; they do not touch neighboring units.
  R=Random(83)
  for j in range(26):
   k=R.uniform(.02,.24)
   v=clamp((q-k)/(1-k))
   if v<=0 or v>=1:continue
   th=R.uniform(0,TAU); rr=(1-v)**1.8*R.uniform(8,20)
   x=round(cx+rr*cos(th+v*.5));y=round(cy+rr*sin(th+v*.5)+v*4)
   C=AMBER if j%5==0 else LILAC if j%2 else VIO
   d.line((x,y,x+round((1-v)*2),y+round((1-v)*2)),fill=col(C,sin(pi*v)*.90),width=1)
 else:
  inward=mode=='in'; r=(21-14*q if inward else 5+18*q)
  for j in range(6):
   a0=j*TAU/6+(q if inward else -q)*.8
   u,v=cos(a0),sin(a0)
   alpha=sin(pi*q)*.90
   d.line((cx+u*r,cy+v*r*.76,cx+u*(r+5),cy+v*(r+5)*.76),fill=col(LILAC if inward else CYAN,alpha),width=2 if j%3==0 else 1)
 return im

def save_icons(folder):
 for s in (24,12):
  for kind in ('void','wormhole'):
   im=Image.new('RGBA',(s,s));d=ImageDraw.Draw(im)
   if s==24:
    d.polygon([(7,0),(16,0),(23,7),(23,16),(16,23),(7,23),(0,16),(0,7)],fill='#1b142f',outline='#6b53a4')
   if kind=='void':
    cx=cy=s//2;rr=6 if s==24 else 4
    d.ellipse((cx-rr,cy-rr,cx+rr,cy+rr),fill='#1b1030',outline=VIO)
    d.arc((cx-rr+1,cy-rr+1,cx+rr-1,cy+rr-1),194,326,fill=CYAN,width=1)
    d.line((cx-rr-2,cy+3,cx+rr+2,cy-4),fill=LILAC,width=1)
    if s==24:
     d.line((5,17,9,18,18,12,21,9),fill=MAG)
     for x,y in ((6,7),(18,17),(16,6)):d.point((x,y),fill=CYAN)
   else:
    cy=s//2; k=4 if s==24 else 2
    for x in (round(s*.29),round(s*.70)):
     d.ellipse((x-k,cy-k-1,x+k,cy+k+1),fill='#130c27',outline=VIO)
     d.arc((x-k+1,cy-k-1,x+k,cy+k+1),216,358, fill=LILAC)
    d.line((round(s*.42),cy+2,round(s*.58),cy-2),fill=CYAN)
   im.save(folder/(('small-' if s==12 else '')+kind+'.png'))
