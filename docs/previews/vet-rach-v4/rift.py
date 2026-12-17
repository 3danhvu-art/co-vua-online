"""Vết Rách Hư Không render-only fault, pending marks and local engulfing VFX."""
from math import sin,cos,pi,hypot
from random import Random
from functools import lru_cache
from PIL import Image,ImageDraw,ImageChops,ImageFilter
from wormhole import smooth,clamp,col,VIO,LILAC,CYAN,MAG,diamond
CORE='#0a0613';PLUM='#2d1648';DARK='#140d22';RIM='#e0b4ff';TAU=2*pi
# One stable longitudinal spine with separate irregular mouth lips.
# The outer thirds are needle tips; only the central section widens appreciably.
PROFILE=(
 (0.000,0.0,0.0,0.0),(.073,0.1,.045,.026),(.131,-0.5,.075,.080),
 (.192,0.1,.12,.10),(.246,-1.7,.19,.14),(.305,1.5,.33,.39),
 (.350,-1.8,.51,.52),(.397,2.0,.72,.74),(.441,-1.4,.89,.65),
 (.483,0.9,1.0,.91),(.530,-.7,.73,1.02),(.566,2.4,1.02,.82),
 (.617,.3,.80,.73),(.664,-2.0,.61,.60),(.709,1.2,.42,.46),
 (.751,-.9,.35,.26),(.802,1.5,.17,.22),(.854,0,.096,.093),
 (.910,-.7,.059,.077),(.958,-.1,.025,.032),(1.0,0.0,0.0,0.0),
)
TILES=[(0,0),(0,40),(40,0),(40,40)]
def poly(d,p,c,w=1):d.line(p,fill=c,width=w)
def mix(a,b,t):return a+(b-a)*t
def geometry(f,stage=1,growth=0,open_amount=1,close=1,reach=None):
 g=clamp(growth) if stage>1 else 0
 apparent=.22+.78*smooth(0,1,open_amount) if reach is None else clamp(reach)
 length=apparent*(.12+.88*close)
 width=(.24+.76*smooth(0,1,open_amount))*(.10+.90*close)
 # Existing points slide continuously out from their prior positions. No extra spine is spawned.
 xa,ya=mix(16,7.5,g),mix(1,3.2,g)
 xb,yb=mix(23.5,71.8,g),mix(38.5,76.7,g)
 cx,cy=(xa+xb)/2,(ya+yb)/2
 dx,dy=xb-xa,yb-ya;L=dx*length;K=dy*length
 norm=max(1,hypot(dx,dy));u,v=dy/norm,-dx/norm
 w=mix(7.0,19.6,g)*width*(.95+.045*sin(f*.085))
 P=[];A=[];B=[];normal=(u,v)
 for t,j,l,r in PROFILE:
  # Identical longitudinal ordering on both rims avoids graph branches and intersecting lobes.
  d=j*(.71+.83*g)*min(1,length**.81)
  x=cx+(t-.5)*L+u*d; y=cy+(t-.5)*K+v*d
  P.append((x,y))
  A.append((x+u*w*l,y+v*w*l));B.append((x-u*w*r,y-v*w*r))
 return P,A,B,normal
def mouth_mask(size,A,B):
 im=Image.new('L',(size,size));d=ImageDraw.Draw(im);d.polygon(A+B[::-1],fill=255)
 # Draw each continuous needle raster at one pixel, preventing detached subpixel tips.
 d.line(A,fill=255,width=1);d.line(B,fill=255,width=1)
 return im
def rift(f,stage=1,open_amount=1,growth=1,close=1,flare=0,reach=None):
 """Single open aperture, clipped to the original or expanded approved footprint."""
 size=40 if stage==1 else 80
 im=Image.new('RGBA',(size,size));d=ImageDraw.Draw(im)
 vis=clamp(open_amount*close)
 if vis<=.001:return im
 P,A,B,(nx,ny)=geometry(f,stage,growth,open_amount,close,reach)
 allow=Image.new('L',(size,size));md=ImageDraw.Draw(allow)
 for j,(x,y) in enumerate(TILES[:1 if stage==1 else 4]):
  s=vis*(1 if j==0 else smooth(0,.58,growth))
  if s<=.01:continue
  md.rectangle((x,y,x+39,y+39),fill=round(255*s))
 # Indigo pressure halo hugs the outline, never squares off into a tile-filling void.
 for bump,cc in [(5.1,'#352655'),(3.8,'#483286'),(2.3,'#5a429c')]:
  grow=[(x+nx*bump*(l+r),y+ny*bump*(l+r)) for (x,y),(_,_,l,r) in zip(A,PROFILE)]
  fall=[(x-nx*bump*(l+r),y-ny*bump*(l+r)) for (x,y),(_,_,l,r) in zip(B,PROFILE)]
  d.polygon(grow+fall[::-1],fill=col(cc,(.24+.26*flare)*vis))
 R=Random(79)
 for j in range(16 if stage==1 else 23):
  i=3+j%15; side=(-1 if j%2 else 1);q=(f*.061+j*.281)%1
  x,y=(A if side>0 else B)[i]
  radial=(2.2+q*6.4)*vis
  ux=round(x+side*nx*radial);uy=round(y+side*ny*radial)
  a=sin(pi*q)*(.45+.39*flare)*vis
  if j%6==0:
   diamond(d,ux,uy,2,col(VIO,a));d.point((ux,uy),fill=col(CYAN,a*.90))
  else:d.point((ux,uy),fill=col(LILAC if j%3 else CYAN,a))
 # A stippled night sky is visible down one continuous black-blue aperture.
 mouth=mouth_mask(size,A,B)
 inner=Image.new('RGBA',(size,size),'#08081a')
 night=Image.new('RGBA',(size,size));e=ImageDraw.Draw(night)
 for j in range(55 if stage>1 else 22):
  x=R.randrange(1,size-1);y=R.randrange(1,size-1)
  v=.13+.24*(.5+.5*sin(f*.051+j*.93))
  if j%8==0:
   e.point((x,y),fill=col('#5d69b4',v+.29))
  elif j%3==0:
   e.point((x,y),fill=col('#414283',v+.25))
 for j in range(3):
  idx=7+j*3
  x,y=P[idx]
  r=(2.0+2.1*growth)*(1-.25*cos(f*.06+j))
  for k in range(2,0,-1):
   w=r*k
   e.ellipse((x-w,y-w*.46,x+w,y+w*.46),fill=col('#332959',.20+.09*(3-k)))
 inner.alpha_composite(night)
 inner.putalpha(ImageChops.multiply(inner.getchannel('A'),mouth))
 im.alpha_composite(inner)
 # Ice-white shafts on sharp taper tips. Mid-rim teeth have alternating frosted faces.
 d=ImageDraw.Draw(im)
 for side,rim in [(-1,B),(1,A)]:
  m=.89 if side>0 else .71
  outside=[(x+side*nx*(1.0+1.4*(l+r)),y+side*ny*(1.0+1.4*(l+r))) for (x,y),(_,_,l,r) in zip(rim,PROFILE)]
  poly(d,rim,col('#a6bcf9',m),1)
  for j,(point,tip) in enumerate(zip(rim,outside)):
   if j in (0,len(rim)-1):continue
   a0=sin(pi*PROFILE[j][0])**.75
   if j%3==1 and 3<j<18:
    prev=(((point[0]+rim[j-1][0])/2),((point[1]+rim[j-1][1])/2))
    nex=(((point[0]+rim[j+1][0])/2),((point[1]+rim[j+1][1])/2))
    d.polygon((prev,tip,nex,point),fill=col('#7897dc',a0*.67))
   xx,yy=rim[j+1]
   q=.69 if j in (2,4,6,8,11,14,16,18,19) else .38
   if side<0:q*=.77
   if j<3 or j>16:q=max(q,.83)
   q=min(.91,q+flare*.17)
   poly(d,[point,(point[0]+(xx-point[0])*q,point[1]+(yy-point[1])*q)],
        col('#e7f4ff' if j%3 else '#b6e5ff',m*(.89+.10*flare)),1)
  for j in (0,len(rim)-1):d.point((round(rim[j][0]),round(rim[j][1])),fill=col('#f6fcff',.98))
 im.putalpha(ImageChops.multiply(im.getchannel('A'),allow))
 return im
# Surface fractures are not terrain outlines or mini portals. Pending chips match
# the ice-blue live rim at lower gain; the tiny ! carries the warning semantics.
PENDING_MARKS=((17,14),(13,24),(23,25))
def extent(f):
 return .028+.972*smooth(7,38,f)

def pending(f,amp=1,n=0):
 im=Image.new('RGBA',(40,40));d=ImageDraw.Draw(im)
 a=amp*(.78+.22*sin(f*.17+n*.70))
 # The three planned cells show pressure from the same growing mouth, not live cuts.
 cx,cy=[(27,15),(23,25),(13,26)][n%3]
 dx,dy=[(4,7),(5,7),(5,6)][n%3]
 pts=[(cx-dx,cy-dy),(cx-2,cy-4),(cx-2,cy-2),
      (cx+2,cy),(cx,cy+3),(cx+dx,cy+dy)]
 poly(d,pts,col('#433463',a*.58),3)
 poly(d,pts,col('#a4b7ee',a*.78),1)
 for j in (1,3,4):
  x,y=pts[j];u,v=pts[j+1]
  poly(d,[(x,y),(x+(u-x)*.72,y+(v-y)*.72)],col('#e5efff',a*.93),1)
 # Small chips alongside the joint, no danger-box at any tile edge.
 for j,(x,y) in enumerate(pts[1:-1]):
  q=(f*.105+n*.27+j*.37)%1
  sx=1 if j%2 else -1
  ox=round(x+sx*(2+3*q));oy=round(y-2*q)
  d.point((ox,oy),fill=col('#c5d8ff',a*sin(pi*q)*.61))
  if j in (0,2) and q>.59:d.point((ox+sx,oy+1),fill=col('#856eb3',a*.60))
 # 5×9 glyph with separate dot; dark pixels outline the symbol itself, not the tile.
 gx,gy=PENDING_MARKS[n%3]
 k=.70+.30*amp
 d.rounded_rectangle((gx-2,gy-4,gx+2,gy+2),radius=1,fill=col('#241937',k*.95))
 d.rectangle((gx-2,gy+3,gx+2,gy+5),fill=col('#241937',k*.95))
 d.rectangle((gx-1,gy-3,gx,gy),fill=col('#eef5ff',k))
 d.point((gx-1,gy+1),fill=col('#a8c4ff',k*.90))
 d.rectangle((gx-1,gy+4,gx,gy+4),fill=col('#eef5ff',k))
 return im

def priming(f):
 im=Image.new('RGBA',(40,40));d=ImageDraw.Draw(im)
 a=smooth(6,11,f)*(1-smooth(19,32,f))
 if a<=.005:return im
 P,_,_,(nx,ny)=geometry(f,open_amount=0,reach=extent(f))
 # The dry split traces the SAME projected spine used by the finished aperture.
 # Its ends grow apart; the rim light moves away from the center before being swallowed by the lips.
 if f>=10:poly(d,P,col('#332248',a*.59),2)
 poly(d,P,col('#a4a8cc',a*.87),1)
 for j in range(len(P)-1):
  if j in (0,2,7,8,9,10,11,16,18,19):
   x,y=P[j];u,v=P[j+1]
   hot=.62+.33*sin(f*.22+j*.16)**2
   poly(d,[(x,y),(x+(u-x)*.66,y+(v-y)*.66)],col('#ebf2ff',a*hot),1)
 for j in (4,8,11,15):
  q=(f*.085+j*.41)%1
  if f<12 or q<.22:continue
  x,y=P[j];k=(-1 if j%2 else 1)*(1.8+2.9*q)
  d.point((round(x+nx*k),round(y+ny*k)),fill=col(LILAC,a*sin(pi*q)*.62))
 return im

def pawn_pull(sprite,f,p):
 """One actor inside active F5, no effects on adjacent tiles. p=0 before collapse, 1 once gone."""
 im=Image.new('RGBA',(40,40));d=ImageDraw.Draw(im)
 if p>=1:return im
 if p<.34:
  q=smooth(0,.34,p)
  shift=round(q*6);a=round(255*(1-q*.08));slit=36-round(9*q)
  src=Image.new('RGBA',(40,40));src.alpha_composite(sprite,(round(sin(f*2.1)*2*q),shift))
  dr=ImageDraw.Draw(src)
  dr.rectangle((0,slit,39,39),fill=(0,0,0,0))
  alpha=src.getchannel('A')
  border=Image.new('RGBA',(40,40),RIM);border.putalpha(alpha.filter(ImageFilter.MaxFilter(3)).point([round(v*.57*q) for v in range(256)]))
  im.alpha_composite(border);im.alpha_composite(src)
  if q>.38:
   line=[(19,9+shift),(22,12+shift),(18,16+shift),(22,20+shift),(19,25+shift)]
   fiss=Image.new('RGBA',(40,40));df=ImageDraw.Draw(fiss);poly(df,line,col(LILAC,q*.94),2);poly(df,line,col('#412450',q*.94),1)
   fiss.putalpha(ImageChops.multiply(fiss.getchannel('A'),alpha));im.alpha_composite(fiss)
 else:
  q=smooth(.34,1,p);s0=1-smooth(.46,1,p)
  for j,(chip,x,y) in enumerate(chips(sprite.tobytes())):
   cx=x+chip.width/2;cy=y+chip.height/2+4
   dx=(-1 if j%2==0 else 1)*(3.5*sin(pi*q))
   cy+=(24-cy)*q;cx+=(20-cx)*q
   sh=chip.rotate(round(q*(26 if j%2 else -43)),Image.Resampling.NEAREST,expand=True)
   sx=max(1,round(sh.width*s0*(1-q*.32)));sy=max(1,round(sh.height*s0))
   sh=sh.resize((sx,sy),Image.Resampling.NEAREST)
   im.alpha_composite(sh,(round(cx-sx*.5+dx),round(cy-sy*.5)))
  Y=22
  for j in range(19):
   a=j*2.13-f*.02;rr=(17-j%4)*(1-q)
   x=round(20+rr*cos(a));y=round(Y+rr*.8*sin(a)+q*3)
   gain=(1-q)*(.52+.43*sin(j*2.9+f*.23)**2)
   d.line((x,y,x+round(cos(a)*2),y+round(sin(a)*2)),fill=col(RIM if j%3 else CYAN,gain),width=1)
 if .27<p<.68:
  burst=smooth(.27,.39,p)*(1-smooth(.46,.68,p))
  for j in range(6):
   a=j*TAU/6+.25;w=8+5*burst
   x=20+cos(a)*w;y=22+sin(a)*w
   d.line((x,y,x+cos(a)*5,y+sin(a)*5),fill=col(MAG if j%2 else RIM,burst*.93),width=1)
 return im

@lru_cache(None)
def chips(raw):
 sprite=Image.frombytes('RGBA',(40,40),raw)
 shape0=[[(0,0),(19,0),(20,14),(18,20),(0,19)],[(19,0),(40,0),(40,17),(29,18),(18,20),(20,14)],
         [(0,19),(18,20),(21,25),(19,33),(0,33)],[(18,20),(29,18),(40,17),(40,33),(19,33),(21,25)]]
 out=[]
 for q in shape0:
  mask=Image.new('L',(40,40));ImageDraw.Draw(mask).polygon(q,fill=255)
  sh=sprite.copy();sh.putalpha(ImageChops.multiply(sh.getchannel('A'),mask))
  box=sh.getbbox()
  if box:out.append((sh.crop(box),box[0],box[1]))
 return out

def save_icons(folder):
 for n in (24,12):
  im=Image.new('RGBA',(n,n));d=ImageDraw.Draw(im)
  def p(x,y):return (round(x*n/24),round(y*n/24))
  def form(pts):return [p(x,y) for x,y in pts]
  if n==24:
   d.polygon(form([(7,0),(16,0),(23,7),(23,16),(16,23),(7,23),(0,16),(0,7)]),fill='#1b142f',outline='#6b53a4')
  d.polygon(form([(13,2),(10,7),(14,10),(9,14),(11,20),(10,23),(16,18),(15,14),(18,10),(14,7),(16,4)]),fill='#160b26',outline=VIO)
  poly(d,form([(13,2),(10,7),(14,10),(9,14),(11,20),(10,23)]),col(RIM),1)
  poly(d,form([(12,11),(7,10),(5,13)]),col(CYAN),1)
  poly(d,form([(15,15),(19,14),(21,10)]),col(MAG),1)
  im.save(folder/(('small-' if n==12 else '')+'rift.png'))
