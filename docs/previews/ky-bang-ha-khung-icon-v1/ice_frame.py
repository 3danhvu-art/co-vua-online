"""Kỷ Băng Hà: thin hoarfrost inlays on the outside frame, never inside the grid."""
from PIL import Image,ImageDraw,ImageChops
import math
W,H=360,582
def col(h,a=1):return tuple(bytes.fromhex(h))+(max(0,min(255,round(a*255))),)
def sm(a,b,f):
 t=max(0,min(1,(f-a)/(b-a)));return t*t*(3-2*t)
def scale(img,u):
 q=img.copy();q.putalpha(q.getchannel('A').point(lambda a:round(a*u)));return q
def line(d,xy,ink,a,w=1):d.line(xy,fill=col(ink,a),width=w)
def poly(d,xy,ink,a):d.polygon(xy,fill=col(ink,a))
def mark(d,x,y,c='d5f5ff',a=1):
 line(d,[(x-2,y),(x+2,y)],c,a);line(d,[(x,y-2),(x,y+2)],c,a)
def qpath(p,u):
 if u<=0:return [p[0],p[0]]
 if u>=1:return p
 dists=[math.dist(a,b) for a,b in zip(p,p[1:])]
 t=sum(dists)*u;q=[p[0]]
 for a,b,l in zip(p,p[1:],dists):
  if t<l:
   q.append(tuple(round(x+(y-x)*t/l) for x,y in zip(a,b)));break
  q.append(b);t-=l
 return q
def pos(p,u):return qpath(p,max(0,min(1,u)))[-1]

# Inlays parallel the physical lines at x 8–17, 342–351, y 94–104, 432–441.
def paths():
 return [[(24,99),(77,99),(82,103),(111,103),(116,99),(152,99)],
         [(336,99),(283,99),(278,103),(249,103),(244,99),(208,99)],
         [(24,436),(77,436),(82,432),(111,432),(116,436),(152,436)],
         [(336,436),(283,436),(278,432),(249,432),(244,436),(208,436)],
         [(12,112),(12,169),(16,174),(16,206),(12,211),(12,258)],
         [(348,112),(348,169),(344,174),(344,206),(348,211),(348,258)],
         [(12,423),(12,361),(16,356),(16,324),(12,319),(12,274)],
         [(348,423),(348,361),(344,356),(344,324),(348,319),(348,274)]]
def rim(level,f,explode=-1):
 """Output with compact mask; final onset pulls to picked axes on frame, not other cells."""
 im=Image.new('RGBA',(W,H));d=ImageDraw.Draw(im)
 if level==0 and not 0<=explode<17:return im
 opacity=1-sm(9,17,explode) if explode>=0 else 1
 tint=(.33,.63,.9,.98)[level]
 for j,p in enumerate(paths()):
  z=j%4
  amt=(.30,.63,.95,1)[level] if explode<0 else min(1,.7+.3*sm(0,7,explode))
  amount=amt*(.89+.11*math.sin(f*.13+z))
  d.line(p,fill=col('102a3b',opacity*(.48+tint*.37)),width=3)
  q=qpath(p,amount)
  line(d,q,'4a869f',opacity*(.46+tint*.42),2)
  line(d,q,'acd8e9',opacity*(.25+tint*.67))
  # Three short pale burnished highlights sliding inside etched lines rather than a box wash.
  for k in range(level+1):
   u=(f*.037+j*.133+k*.267)%1
   if .035<u<.94 and u<amount:
    a=pos(p,u); b=pos(p,min(amount,u+.10+.016*k))
    if math.dist(a,b)<21:
     line(d,[a,b],'e8fcff',opacity*tint*.78)
  if amount>.36 and level>=1:
   for k in range(level):
    u=.14+.22*k
    if u>amount:continue
    a,b=pos(p,u)
    vertical=j>=4;sgn=1 if j%2==0 else -1
    if vertical:path=[(a,b-4),(a+2*sgn,b-2),(a,b),(a+2*sgn,b+2)]
    else:
     sg=1 if j<2 else -1
     path=[(a-4,b),(a-2,b+2*sg),(a,b),(a+2,b+2*sg)]
    line(d,path,'8abed4',opacity*tint*.75)
 # Four short angular corner sprigs + low glints. No generic circle or over-grid beams.
 for j,(x,y,sx,sy) in enumerate([(21,105,1,-1),(338,105,-1,-1),(21,430,1,1),(338,430,-1,1)]):
  tf=lambda pp:[(x+sx*i,y+sy*k) for i,k in pp]
  a=opacity*tint
  limb=[(0,0),(1,2),(4,3),(6,6),(9,7),(14,7),(16,9)]
  line(d,tf(limb[:3+level]),'93c9df',a,1)
  if level>=2:
   for path in [[(4,3),(5,1),(8,1)],[(6,6),(5,8),(3,9)],[(9,7),(10,10),(13,11)]]:
    line(d,tf(path),'dbf7ff',a*.84)
  if level>=3:
   path=[(0,0),(1,2),(4,3),(5,4),(4,1)]
   poly(d,tf(path),'c2eaf7',a*.78)
   if (f+3*j)%19<9:
    zz=tuple(tf([(14,7)])[0]);mark(d,*zz,'ffffff',a)
 return im

def handoff(im,squares,f):
 """Project impacts to two nearby *rim* endpoints without over-grid effects."""
 if not 0<=f<17:return
 d=ImageDraw.Draw(im)
 for j,s in enumerate(squares):
  x=40+40*(ord(s[0])-97)
  y=128+40*(8-int(s[1]))
  a=sm(j,5+j,f)*(1-sm(9,17,f))
  for X,Y,k in [(x,102,1),(x,433,-1),((15 if x<180 else 344),y,0)]:
   if k:
    poly(d,[(X-7,Y-2*k),(X+7,Y-2*k),(X+3,Y+1*k),(X,Y+3*k),(X-3,Y+k)],'c1edff',a*.9)
    line(d,[(X-10,Y-4*k),(X+10,Y-4*k)],'efffff',a*.95)
    d.point((X,Y-2*k),fill=col('ffffff',a))
   else:
    sg=1 if x<180 else -1
    poly(d,[(X-2*sg,Y-6),(X-2*sg,Y+6),(X+2*sg,Y+2),(X+2*sg,Y-2)],'b6e7f7',a*.83)
    line(d,[(X-4*sg,Y-12),(X-4*sg,Y+12)],'e3faff',a*.85)
