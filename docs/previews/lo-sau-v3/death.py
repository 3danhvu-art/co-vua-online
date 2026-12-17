"""Trapped-at-exit visual: one partial siege piece, then fragments, never a stable landing."""
from functools import lru_cache
from math import sin,cos,pi
from random import Random
from PIL import Image,ImageDraw,ImageChops
from wormhole import clamp,smooth,col,LILAC,CYAN,VIO,MAG,AMBER
SUSPENDED=50
CRACK=53
SHATTER=61
GONE=83
CRACKS=[
 [(20,3),(18,9),(21,13),(16,20),(20,24),(17,31)],
 [(8,17),(12,18),(16,20),(25,19),(29,15),(34,15)],
 [(20,24),(25,27),(29,25),(34,26)]
]
SPLITS=[
 [(0,0),(20,0),(20,3),(18,9),(21,13),(16,20),(0,19)],
 [(20,0),(40,0),(40,15),(29,15),(25,19),(16,20),(21,13),(18,9),(20,3)],
 [(0,19),(16,20),(20,24),(17,31),(0,31)],
 [(16,20),(25,19),(29,15),(40,15),(40,31),(17,31),(20,24)],
]
R=Random(74)
BITS=[(R.uniform(0,pi*2),R.uniform(5,17),R.uniform(0,.20),j%5) for j in range(29)]
def tile(f,rook):
 """Return transparent, exactly one tile, at the exit. Nothing is drawn on any other tile."""
 im=Image.new('RGBA',(40,40));d=ImageDraw.Draw(im)
 if f<41 or f>=GONE:return im
 intro=smooth(41,50,f); jol=smooth(47,53,f)*(1-smooth(57,61,f)); pull=smooth(71,GONE,f)
 intensity=smooth(42,48,f)*(1-smooth(74,83,f))
 # Contracting field around the object, vertical pinch with horizontal bands.
 for j in range(3):
  z=(f*.20+j/3)%1
  p=20+((1 if j%2 else -1)*(16-3*z))
  q=28-16*z
  d.line([(p,q+5),(p+(-1 if j%2 else 1)*2,q),(p,q-4)],fill=col(VIO,intensity*(.44+.44*sin(pi*z))),width=2)
 for j in range(6):
  phase=(f*.147+j*.29)%1;side=1 if j%2 else -1
  px=round(20+side*(15-phase*8));py=round(10+j*3+(phase*9))
  if 0<=px<40 and 0<=py<40:
   d.point((px,py),fill=col(CYAN,intensity*sin(pi*phase)*.85))
 if f<SHATTER:
  dy=round(14*(1-intro)-4*intro+sin(f*2.14)*jol*2.2)
  dx=round(sin(f*3.14*.85)*jol*2.1)
  piece=Image.new('RGBA',(40,40));piece.alpha_composite(rook,(dx,dy))
  # Base remains beneath the throat of the portal. A suspended piece never rests on F6.
  pd=ImageDraw.Draw(piece)
  pd.rectangle((0,29,39,39),fill=(0,0,0,0))
  if f>=CRACK:
   c=smooth(CRACK-1,SHATTER-2,f)
   overlay=Image.new('RGBA',(40,40));cd=ImageDraw.Draw(overlay)
   for k,path in enumerate(CRACKS):
    count=max(2,round((len(path)-1)*smooth(CRACK-1+k,SHATTER-2,f))+1)
    pts=[(x+dx,y+dy) for x,y in path[:count]]
    if len(pts)<2:continue
    cd.line([(x+1,y) for x,y in pts],fill=col(LILAC,c*.83),width=2)
    cd.line(pts,fill=col('#352041',.97),width=1)
   overlay.putalpha(ImageChops.multiply(overlay.getchannel('A'),piece.getchannel('A')))
   piece.alpha_composite(overlay)
  im.alpha_composite(piece)
  d=ImageDraw.Draw(im)
  a=.49+.31*(.5+.5*sin(f*.38))
  d.line([(8,28),(12,30),(19,31),(29,30),(33,28)],fill=col(VIO,intensity*a),width=2)
  d.line([(11,30),(20,32),(29,30)],fill=col(CYAN,intensity*a*.83),width=1)
 else:
  q=clamp((f-SHATTER)/(GONE-SHATTER))
  pop=smooth(-.11,.27,q);suck=smooth(.25,1,q)
  lightning=smooth(SHATTER-1,SHATTER+1,f)*(1-smooth(SHATTER+1,SHATTER+8,f))
  if lightning>.01:
   for j in range(8):
    th=j*pi*.25+.23;u,v=cos(th),sin(th)
    r=10+4*pop
    d.line((20+u*r,19+v*r,20+u*(r+7),19+v*(r+7)),fill=col(LILAC,lightning*.95),width=2 if j%2 else 1)
  for k,(shape,dx,dy) in enumerate(fragments(rook.tobytes())):
   twist=(1 if k%2 else -1)*round(10+q*48)
   x=dx+(1 if k%2 else -1)*pop*(5+k%2*2)
   y=dy+(-1 if k<2 else 1)*pop*(4+k%3)
   cx=x+shape.width/2;cy=y+shape.height/2
   cx+=(20-cx)*suck;cy+=(29-cy)*suck
   scale=max(.04,1-.96*suck)
   sh=shape.rotate(twist,Image.Resampling.NEAREST,expand=True)
   sh=sh.resize((max(1,round(sh.width*scale)),max(1,round(sh.height*scale))),Image.Resampling.NEAREST)
   sh.putalpha(sh.getchannel('A').point([round(v*(1-.59*suck)) for v in range(256)]))
   x0=round(cx-sh.width/2);y0=round(cy-sh.height/2)
   im.alpha_composite(sh,(x0,y0))
  for th,base,delay,typ in BITS:
   r0=clamp((q-delay)/(1-delay))
   if r0<=0 or r0>=1:continue
   rr=base*(.45+1.1*smooth(0,.30,r0))*(1-smooth(.24,1,r0))
   x=round(20+rr*cos(th+1.2*r0));y=round(19+10*r0+rr*sin(th+1.2*r0)*.76)
   ink='#fff3c9' if typ==0 else LILAC if typ<3 else VIO
   if 0<=x<39 and 0<=y<39:
    a=(1-r0)*1.06
    d.rectangle((x,y,x+(1 if typ==0 and r0<.63 else 0),y),fill=col(ink,a))
  if .57<q<.94:
   a=sin(pi*clamp((q-.57)/.37))*.81
   d.line((15,30,25,30),fill=col(CYAN,a))
   d.line((20,27,20,33),fill=col(LILAC,a))
 return im

@lru_cache(None)
def fragments(raw):
 src=Image.frombytes('RGBA',(40,40),raw);ret=[]
 for poly in SPLITS:
  cut=Image.new('L',(40,40));p=ImageDraw.Draw(cut)
  p.polygon(poly,fill=255);p.rectangle((0,31,39,39),fill=0)
  img=src.copy();img.putalpha(ImageChops.multiply(img.getchannel('A'),cut))
  # Add purple separation at shard edges and keep light ceramic interiors.
  box=img.getbbox()
  if box is None:continue
  ret.append((img.crop(box),box[0],box[1]-4))
 return ret
