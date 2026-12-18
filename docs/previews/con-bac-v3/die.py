"""White ceramic fixed-face die with deep red pips and pixel-faceted edges."""
from math import sin,cos,pi,sqrt
from PIL import Image,ImageDraw
from functools import lru_cache
# Fixed face combination (opposites sum to 7). Front 1, right 3, bottom 2.
FACES=[
 ((0,0,1),(1,0,0),(0,1,0),1),((0,0,-1),(-1,0,0),(0,1,0),6),
 ((1,0,0),(0,0,-1),(0,1,0),3),((-1,0,0),(0,0,1),(0,1,0),4),
 ((0,1,0),(1,0,0),(0,0,-1),2),((0,-1,0),(1,0,0),(0,0,1),5),
]
PIPS={1:[(0,0)],2:[(-1,-1),(1,1)],3:[(-1,-1),(0,0),(1,1)],
4:[(-1,-1),(1,-1),(-1,1),(1,1)],5:[(-1,-1),(1,-1),(0,0),(-1,1),(1,1)],
6:[(-1,-1),(1,-1),(-1,0),(1,0),(-1,1),(1,1)]}
def rgbmix(a,b,t): return tuple(round(x+(y-x)*t) for x,y in zip(a,b))
def rotate(v,axis,a):
 x,y,z=v; c,s=cos(a),sin(a)
 if axis==0:return x,y*c-z*s,y*s+z*c
 if axis==1:return x*c+z*s,y,-x*s+z*c
 return x*c-y*s,x*s+y*c,z
def target(val):
 if val==3:return 0,-pi*.5
 if val==2:return pi*.5,0
 if val==4:return 0,pi*.5
 return 0,0
def interp(a,b,p):return a+(b-a)*p

@lru_cache(None)
def image(size,old=1,new=1,t=1.0,twist=False):
 canvas=Image.new('RGBA',(size,size));d=ImageDraw.Draw(canvas)
 # Smooth acceleration into the spin, then settle exactly at the target face.
 u=t*t*(3-2*t);arm=sin(pi*u)
 ax0,ay0=target(old);ax1,ay1=target(new)
 x0=interp(ax0,ax1,u)+(u*2*pi if twist else 0)
 y0=interp(ay0,ay1,u)+(u*4*pi if twist else 0)
 z0=arm*.39+(.28*sin(2*pi*u) if twist else 0)
 def spin(v):
  for a,r in [(0,x0),(1,y0),(2,z0),(0,.38),(1,-.43),(2,-.095)]:v=rotate(v,a,r)
  return v
 def proj(v):
  x,y,z=v;k=(size*.357)*4.9/(4.9-z)
  return (round(size*.5+x*k),round(size*.5+y*k))
 fs=[]
 for n,uv,vv,val in FACES:
  nr=spin(n)
  if nr[2]<=0.12:continue
  def point(a,b,n=n,uv=uv,vv=vv):return spin(tuple(i+j*a+k*b for i,j,k in zip(n,uv,vv)))
  fs.append((nr[2],point,val,nr))
 for _,point,val,nr in sorted(fs,key=lambda it:it[0]):
  coords=[proj(point(a,b)) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
  light=min(1,max(0, .55-.34*nr[0]-.48*nr[1]+.22*nr[2]))
  face=rgbmix((143,145,162),(255,253,243),min(1,light*.85+.16))
  shine=rgbmix(face,(255,255,255),.70)
  shade=rgbmix(face,(60,59,77),.52)
  d.polygon(coords,fill=face,outline=(60,49,62))
  if size>=14:
   a,b,_,c=coords
   d.line([b,a,c],fill=shine,width=1)
   d.line([coords[1],coords[2],coords[3]],fill=shade,width=1)
  if size<13 and nr[2]<.31:continue
  for a,b in PIPS[val]:
   u0,w0=a*.53,b*.53
   pr=min(.27,max(.16,2.0/size)); p=[]
   for k in range(8):
    q=k*pi/4
    p.append(proj(point(u0+pr*cos(q),w0+pr*sin(q))))
   if size>=15:
    d.polygon([(x+1,y+1) for x,y in p],fill=(118,39,54))
   d.polygon(p,fill=rgbmix((134,18,44),(216,26,44),.32+.68*light))
 return canvas

def save_icons(folder):
 folder.mkdir(exist_ok=True,parents=True)
 for size,name in [(24,'gambler.png'),(12,'small-gambler.png')]:
  if size==24:
   im=Image.new('RGBA',(size,size));d=ImageDraw.Draw(im)
   d.polygon([(7,0),(16,0),(23,7),(23,16),(16,23),(7,23),(0,16),(0,7)],fill='#171337')
   d.polygon([(7,1),(16,1),(22,7),(22,16),(16,22),(7,22),(1,16),(1,7)],outline='#766bb5',fill='#29224f')
   im.alpha_composite(image(20,3,3),(2,2))
  else:
   im=image(12,3,3)
  im.save(folder/name)
