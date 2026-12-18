"""Vắc-xin visual-only tile material and distinct status purge wisps."""
from math import sin,cos,pi
from random import Random
from PIL import Image,ImageDraw
from acid import col,sm
DARK='#235051';OCEAN='#397f7d';TURQ='#83e2d9';MINT='#c3fff0';IVORY='#f2fff4'
LIME='#dbef80';JADE='#72c7a1'
TAU=2*pi
R=Random(7291)
WISPS=[(R.uniform(0,1),R.uniform(.03,.32),R.uniform(.75,1.25)) for _ in range(26)]
def path(d,pts,c,width=1):
 d.line([(round(x),round(y)) for x,y in pts],fill=c,width=width)
def cross(d,x,y,r,c):
 path(d,[(x-r,y),(x+r,y)],c)
 path(d,[(x,y-r),(x,y+r)],c)
def icons(folder):
 for n in (24,12):
  im=Image.new('RGBA',(n,n));d=ImageDraw.Draw(im)
  if n==24:
   d.polygon([(7,0),(16,0),(23,7),(23,16),(16,23),(7,23),(0,16),(0,7)],
     fill='#162e31',outline='#528e86')
   d.polygon([(11,3),(19,9),(19,15),(12,21),(4,15),(4,9)],
     fill='#214e50',outline=TURQ)
   d.polygon([(10,7),(13,7),(13,10),(16,10),(16,13),(13,13),(13,16),(10,16),
              (10,13),(7,13),(7,10),(10,10)],fill=IVORY)
   d.point((17,7),fill=MINT);d.point((6,17),fill=TURQ)
  else:
   d.polygon([(6,0),(11,4),(11,8),(6,11),(0,8),(0,4)],fill='#214e50',outline=TURQ)
   d.rectangle((5,3,6,8),fill=IVORY);d.rectangle((3,5,8,6),fill=IVORY)
  im.save(folder/(('small-' if n==12 else '')+'vaccine.png'))
def pad(f,amount,seed=0,press=0):
 """A beveled plus insignia set INTO the tile. No circular contour or UI frame."""
 im=Image.new('RGBA',(40,40))
 if amount<=.001:return im
 d=ImageDraw.Draw(im);a=amount
 breathe=.85+.15*sin(f*.074+seed*.86)**2
 # Recessed seat: rectangular arms and end channels, not a fill covering the floor.
 cx=cy=20
 def plus(span,bar,dx=0,dy=0):
  x,y=cx+dx,cy+dy;l=span;r=bar
  return [(x-r,y-l),(x+r,y-l),(x+r,y-r),(x+l,y-r),(x+l,y+r),(x+r,y+r),
          (x+r,y+l),(x-r,y+l),(x-r,y+r),(x-l,y+r),(x-l,y-r),(x-r,y-r)]
 d.polygon(plus(10,4,0,1),fill=col('#142a33',.70*a))
 d.polygon(plus(10,4),fill=col('#20404a',.89*a))
 d.polygon(plus(8,2),fill=col('#479c97',.85*a))
 # Contained raised edges at top-left and the deeper underside at bottom-right.
 path(d,[(11,17),(17,17),(17,11),(22,11)],col('#8ccebe',.75*a))
 path(d,[(28,22),(22,22),(22,29),(17,29)],col('#1a3947',.95*a))
 d.rectangle((18,13,21,26),fill=col(TURQ,.87*a*breathe),outline=None)
 d.rectangle((13,18,26,21),fill=col(TURQ,.89*a*breathe),outline=None)
 path(d,[(14,19),(25,19)],col(IVORY,a*(.90+.10*press)))
 path(d,[(19,14),(19,25)],col(IVORY,a*(.88+.12*press)))
 d.rectangle((19,19,20,20),fill=col(IVORY,a))
 # Broken, angular conduits lead outward in four directions; exposed side ends
 # stay readable around a sprite silhouette. No outer enclosure ever connects.
 for j,pts in enumerate([
   [(11,20),(8,20),(6,22),(3,22)],
   [(29,20),(32,20),(34,18),(37,18)],
   [(20,10),(20,7),(18,5),(18,3)],
   [(20,30),(20,32),(22,34),(22,37)],
 ]):
  wire=a*sm(.14,.80,amount)
  if wire<=.001:continue
  path(d,pts,col('#234852',wire*.88),2)
  path(d,pts,col('#77bcb2',wire*(.75+.18*press)))
  for x,y in (pts[-1],):
   d.point((x,y),fill=col(MINT,wire*(.86+.14*press)))
  # Slow tiny, directional charge bead in the groove, exactly clipped to its own branch.
  t=((f*.032+j*.23+seed*.09)%1)*3
  k=min(2,int(t));u=t-k
  x=round(pts[k][0]+(pts[k+1][0]-pts[k][0])*u)
  y=round(pts[k][1]+(pts[k+1][1]-pts[k][1])*u)
  d.point((x,y),fill=col(IVORY,wire*(.58+.32*sin(pi*u)+.1*press)))
 # Discrete short chisel highlights, never a perimeter outline.
 for j,(x,y,u,v) in enumerate([(7,10,10,7),(32,11,34,13),(6,28,9,31),(32,31,34,29)]):
  t=.51+.34*sin(f*.060+j*1.21+seed*.39)**2
  path(d,[(x,y),(u,v)],col('#244c51',a*.57),2)
  path(d,[(x,y),(u,v)],col('#83c8b8',a*t*.71))
 return im
def cleanse(f,q,front=False):
 """Short ground recoil with two colored remnants visibly leaving the body."""
 im=Image.new('RGBA',(40,40))
 if q<=0 or q>=1:return im
 d=ImageDraw.Draw(im)
 gain=sm(0,.12,q)*(1-sm(.68,1,q)); wave=sm(.02,.48,q)
 # Elliptical slip along the *floor*, not a tall beam or shield dome.
 if q<.69:
  a=sm(.02,.11,q)*(1-sm(.34,.69,q))
  for j in range(2):
   r=4+wave*(12+j*2)
   start=0 if front else pi
   pts=[]
   for k in range(31):
    p=start+pi*k/30
    pts.append((20+r*cos(p),28+(r*.36)*sin(p)))
   path(d,pts,col(TURQ,a*.58),2 if j==0 else 1)
   if j==0:path(d,pts[2:26],col(IVORY,a*.86))
 if front:
  # Lime = acid residue, teal = the distinct toxic stacks. Both peel away and disperse.
  for j,side in enumerate((-1,1)):
   hue=LIME if j==0 else JADE
   for k in range(3):
    p=sm(.06+k*.055,.75+k*.035,q)
    a=gain*(.58+.28*sin(f*.12+k)**2)*(1-sm(.76,.98,p))
    if a<.03:continue
    pts=[(20+side*(3+k*1.5),24.5+k*.1),
         (20+side*(5+k+5*p),20-7*p+k*1.4),
         (20+side*(5.5+k+8*p),16-8*p+k*1.5)]
    path(d,pts,col(hue,a*.87),2 if k==0 else 1)
    path(d,pts[1:],col(MINT if j else IVORY,a*.52))
 for i,(r,lag,amp) in enumerate(WISPS):
  if bool(i%2)!=front:continue
  t=(q-lag)/.72
  if not 0<t<1:continue
  side=-1 if i%4<2 else 1
  x=20+side*(4+r*(7+7*t))
  y=26-t*(7+15*r)*amp
  a=sin(pi*t)*gain*(.56+.24*r)
  d.point((round(x),round(y)),fill=col(LIME if side<0 else MINT,a*.92))
  if i%6==0:cross(d,round(x),round(y),1,col(IVORY,a*.85))
 return im
def receive(q):
 """One illustrated e.p. transfer, origin D5 into receiving D6."""
 im=Image.new('RGBA',(40,80))
 if q<=0 or q>=1:return im
 d=ImageDraw.Draw(im)
 a=sm(0,.13,q)*(1-sm(.73,1,q))
 k=sm(.10,.89,q)
 x=20+5*sin(pi*k)
 start=60-17*k;end=56-34*k
 pts=[(19,start),(22, start-4),(x+2,(start+end)*.5),(x,end),(20,end-3)]
 path(d,pts,col(DARK,a*.96),6)
 path(d,pts,col(JADE,a*.97),4)
 path(d,pts[1:],col(TURQ,a*.94),2)
 path(d,pts[2:],col(MINT,a*.98),1)
 d.ellipse((round(x)-2,round(end)-2,round(x)+2,round(end)+2),fill=col(TURQ,a))
 d.point((round(x),round(end)-1),fill=col(IVORY,a))
 for i,(z,lag,j) in enumerate(WISPS[:11]):
  p=sm(.08+lag,.80+lag*.5,q)
  rx=20+(z-.5)*(13-7*p)+3*sin(p*pi)
  ry=60-(7+33*p)*j
  d.point((round(rx),round(ry)),fill=col(JADE,a*(.6+.3*z)))
 return im
