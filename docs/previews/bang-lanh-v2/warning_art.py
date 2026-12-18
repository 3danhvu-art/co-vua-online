"""Tile-clipped pixel art built from six individual material edge motifs."""
from math import sin,tau
from functools import lru_cache
from PIL import Image,ImageDraw,ImageFilter,ImageColor,ImageChops
TINT={
 'wall':('#edfaff','#77c9f6','#305989'),
 'chill':('#d8ffff','#99e4dd','#396a76'),
 'carpet':('#ffd990','#ff8651','#6b342c'),
 'rock':('#fff4b1','#eab546','#794a28'),
 'quake':('#ffe7bb','#cd9860','#594137'),
 'collapse':('#e7ddfc','#a59ac5','#453c55'),
}
def col(c,a=1):return (*ImageColor.getrgb(c),round(255*max(0,min(1,a))))
def pt(i,u,v):return (u,v) if i==0 else (39-v,u) if i==1 else (39-u,39-v) if i==2 else (v,39-u)
def path(d,i,p,c,a=1,w=1):d.line([pt(i,*q) for q in p],fill=col(c,a),width=w)
def dot(d,i,u,v,c,a=1):d.point(pt(i,u,v),fill=col(c,a))
def poly(d,i,p,c,a=1):d.polygon([pt(i,*q) for q in p],fill=col(c,a))
def facet(d,i,u,v,b,a):poly(d,i,[(u-2,v),(u,v-2),(u+2,v),(u,v+2)],b,a)
def sm(a,b,f):
 q=max(0,min(1,(f-a)/(b-a)));return q*q*(3-2*q)
def motif(d,k,i,p,a,l):
 hi,mid,dark=TINT[k]
 if k=='wall':
  for x in [3,12,21,30]:
   poly(d,i,[(x,3),(x+6,3),(x+8,5),(x+7,6),(x,6)],dark,a)
   path(d,i,[(x,3),(x+6,3),(x+7,4)],mid,a,1)
   path(d,i,[(x+1,4),(x+5,4)],hi,a*(.7+.3*p))
   dot(d,i,x+1,5,mid,a*.57)
 elif k=='chill':
  path(d,i,[(4,4),(10,3),(16,4),(23,4),(29,3),(35,4)],dark,a,2)
  path(d,i,[(4,3),(10,2),(16,3),(23,3),(29,2),(35,3)],mid,a)
  for j,x in enumerate([6,12,18,21,27,33]):
   y=6+(j%2)
   path(d,i,[(x-2,2),(x,4),(x,y),(x+1,y-1)],mid,a*(.59+.25*p))
   if j%2==1 or l==3:dot(d,i,x,y-1,hi,a*(.66+.28*p))
 elif k=='carpet':
  xs=[(3,5),(6,4),(10,6),(14,3),(19,5),(22,4),(26,6),(31,3),(36,5)]
  path(d,i,xs,dark,a,4);path(d,i,xs,mid,a)
  for j in range(3):
   x=5+j*10+round(3*p);dot(d,i,x,4,hi,a*(.52+.44*p))
   if l==3:dot(d,i,x+1,7,mid,a*.52)
 elif k=='rock':
  for x in (7,17,23,33):
   path(d,i,[(x-4,3),(x,6),(x+3,3)],dark,a,3)
   path(d,i,[(x-4,2),(x,5),(x+3,2)],mid,a)
   dot(d,i,x,5,hi,a*(.73+.23*p))
  if l==3:
   path(d,i,[(16,2),(19,7),(23,2)],hi,a*.81)
   dot(d,i,19,8,mid,a*.64)
 elif k=='quake':
  pts=[(3,4),(6,4),(9,2),(14,7),(18,4),(22,4),(26,2),(30,7),(33,4),(36,4)]
  path(d,i,pts,dark,a,3);path(d,i,pts,mid,a)
  for x,y in [(9,2),(14,7),(26,2),(30,7)]:dot(d,i,x,y,hi,a*(.7+.25*p))
  if l>=2:dot(d,i,9,6,mid,a*.6);dot(d,i,29,4,hi,a*.66)
 else:
  for j,x in enumerate((4,11,17,23,29,35)):
   depth=6-j%2
   poly(d,i,[(x-2,3),(x+1,2),(x+3,4),(x+1,depth),(x-1,depth-1)],dark,a)
   path(d,i,[(x-2,3),(x+1,2),(x+2,3)],mid,a*.88)
   if l>=2:dot(d,i,x,depth+round(p),hi,a*(.4+p*.46))
  if l==3:dot(d,i,20,7,hi,a*.54)
def spans_for(level):
 return [(0,8),(31,39)] if level==1 else [(0,16),(23,39)] if level==2 else [(0,39)]
def edge_geometry(src,i,level):
 """Shift the motif's glaze from inside the square to its first pixel, never into adjacent tiles."""
 dst=Image.new('RGBA',(40,40));old=src.load();new=dst.load()
 for begin,end in spans_for(level):
  for u in range(begin,end+1):
   u0=round(3+33*u/39)
   # Bevel textural details remain under the thin tile-aligned rim.
   for v in range(0,6):
    new[pt(i,u,v)]=old[pt(i,u0,v+3)]
 return dst
EARTH=('#140d0b','#2b1e17','#4a3628','#6f5640','#9b8062','#c7ad88')
# The palette matches _pit.js. A narrow strip shows a chipped cross section;
# the center stays ordinary ground until the original actual onset.
@lru_cache(None)
def pit_warning(f,level,neighbors):
 im=Image.new('RGBA',(40,40)); d=ImageDraw.Draw(im)
 soot,void,lo,raw,ochre,sand=EARTH
 p=.5+.5*sin(tau*f/37)
 for side in range(4):
  for start,stop in spans_for(level):
   a=(.68,.88,.99)[level-1]*(.85+.15*sm(0,6,f) if level==1 else 1)
   if side in neighbors:a*=.89
   # The edge line indicates the missing lip only. Rock strata build inward by several pixels.
   path(d,side,[(start,0),(stop,0)],void,a)
   for u in range(start,stop+1):
    # A repeat of broad stone facets, not repeated lightning points.
    group=((u+side*4)//6)%7; k=(u+side*4)%6
    maxdepth=([2,1,2,1,2,1] if level==1 else [3,2,3,4,3,2] if level==2 else [4,3,5,6,5,3])[k]
    maxdepth+=int(group in (1,5) and level>=2)
    if abs(u-19.5)>=17:maxdepth=max(1,maxdepth-2)
    # Flat ledge color pops against both stock grays; darker undercut follows it.
    v0=0 if k<2 else 1
    dot(d,side,u,0,raw if k<=3 else void,a)
    if maxdepth>1:
     for v in range(1,maxdepth+1):
      base=raw if v<=v0+1 else lo if v<maxdepth else void
      if group==3 and v in (2,3) and level>=2:base=lo
      dot(d,side,u,v,base,a*(.90 if v==maxdepth else .98))
    if k in (0,1,2) and (level>1 or group%2==0):
     dot(d,side,u,v0,ochre if side>=2 else sand,a*(.81 if side>=2 else .68))
    if level==3 and k==0 and group in (0,2,5):
     dot(d,side,u,3,ochre,a*.71)
    # Ochre grains on the inside only, pulling inward from the fractured edge.
    if level>=2 and k==1 and group in (1,3,5) and 3<u<36:
     wobble=(f+group*9+side*3)%21
     v=maxdepth+1+int(wobble>10)
     gain=sm(0,5,wobble)*(1-sm(11,20,wobble))*a
     if gain>.03:dot(d,side,u-1,v,sand,gain*.86)
   # Keep the physical corner covered even where two changing grain bands cross.
   for v in (start,stop):
    dot(d,side,v,0,raw,a)
 return im
@lru_cache(None)
def warning(k,f,level,neighbors=()):
 if k=='collapse':return pit_warning(f,level,neighbors)
 im=Image.new('RGBA',(40,40));p=.5+.5*sin(tau*f/37);scale=[0,.71,.9,.99][level]
 if level==1:scale*=.82+.18*sm(0,5,f)
 hi,mid,deep=TINT[k]
 for i in range(4):
  local=Image.new('RGBA',(40,40));d=ImageDraw.Draw(local)
  motif(d,k,i,p,scale,level)
  local=edge_geometry(local,i,level)
  rim=Image.new('RGBA',(40,40));ad=ImageDraw.Draw(rim)
  shared=i in neighbors
  if level==3:
   aura=Image.new('RGBA',(40,40));aura.paste(col(deep),box=(0,0,40,40))
   aura.putalpha(local.getchannel('A').filter(ImageFilter.MaxFilter(3)).point(lambda a:round(a*(.47+.23*p))))
   im.alpha_composite(aura)
  im.alpha_composite(local)
  for a,b in spans_for(level):
   # One crisp seam pixel. Two neighboring target tiles share a dimmer channel along their touching rims.
   path(ad,i,[(a,0),(b,0)],mid,scale*(.67 if shared else .88))
   if b-a>2:
    for j in [a,b]:
     dot(ad,i,j,0,hi,scale*(.64 if shared else .86))
   if level>=2:
    for j in [a+4,b-4]:
     if a<=j<=b:dot(ad,i,j,0,hi,scale*(.62 if shared else .89))
  if level==3:
   for x in (10+int(7*p),25+int(7*p)):
    if not shared:dot(ad,i,x,0,hi,.62+.31*p)
  im.alpha_composite(rim)
 return im
