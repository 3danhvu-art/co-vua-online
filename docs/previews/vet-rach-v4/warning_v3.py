"""A single prolonged Void entrance/pressure cue; render layers only."""
from math import sin,cos,pi,hypot,atan2
from PIL import Image,ImageDraw
from wormhole import smooth,clamp,col,diamond,arcpts,LILAC,CYAN,VIO,MAG
BOARD=(20,108,340,428)
FRAME=(0,88,360,448)
BRIGHT='#e8dcff';STUD='#9474d1';DEEP='#382951';CORE='#110d24'
END=58
FALL=44
OPEN=39
TAU=pi*2
def strength(f):
 return smooth(0,8,f)*(1-smooth(FALL,END,f))
def octo(x,y,r,offset=pi/8):
 return [(round(x+cos(offset+j*TAU/8)*r),round(y+sin(offset+j*TAU/8)*r)) for j in range(8)]
def path(d,pts,c,w=1):d.line(pts,fill=c,width=w)
def transform(pts,x,y,sx,sy):return [(x+i*sx,y+j*sy) for i,j in pts]
def iterseg(points,k):
 # Progressive line into an existing faceted shell.
 total=len(points)-1;v=clamp(k)*total
 stop=min(total,int(v))
 if stop>=total:return points
 x,y=points[stop];u,w=points[stop+1];a=v-stop
 return points[:stop+1]+[(x+(u-x)*a,y+(w-y)*a)]
def grain(f,x,y):return (x*23+y*13+int(f*.31)*7)%19
def frame(im,f):
 a=strength(f)
 if a<=0:return
 l=Image.new('RGBA',im.size);d=ImageDraw.Draw(l)
 # Bevel facets follow the existing gold frame, never a flat outside rectangle.
 edges=[(8,96,1,1),(351,96,-1,1),(8,439,1,-1),(351,439,-1,-1)]
 for k,(x,y,sx,sy) in enumerate(edges):
  jitter=sin(f*.12+k*.6)*.055
  q=smooth(0+k*.40,15+k*1.0,f)
  R=[(0,25),(0,9),(3,4),(8,1),(24,1),(28,3),(51,3),(59,6),(72,6)]
  S=[(0,27),(0,13),(3,6),(9,3),(22,3),(28,5),(48,5),(56,8),(65,8)]
  P=[(0,48),(1,34),(3,29),(3,17),(6,11),(10,8),(19,8),(24,6),(41,6),(50,9)]
  base=transform(R,x,y,sx,sy)
  path(d,iterseg(base,q),col(DEEP,a*.99),4)
  path(d,iterseg(transform(S,x+sx,y+sy,sx,sy),q),col(VIO,a*(.67+jitter)),2)
  path(d,iterseg(base,q),col(BRIGHT,a*(.91+jitter)))
  path(d,iterseg(transform(P,x+sx*5,y+sy*3,sx,sy),q),col(LILAC,a*.63))
  # Forked vein along the vertical arm, with hot nodes where the border fractures.
  vein=[(1,5),(4,14),(2,21),(5,27),(3,33),(6,37),(6,49),(3,54),(3,65)]
  branch=transform(vein,x+sx*8,y+sy*5,sx,sy)
  path(d,iterseg(branch,q),col(DEEP,a*.90),4)
  path(d,iterseg(branch,q),col(MAG if k%2 else CYAN,a*.70))
  crossed=[(5,27),(9,28),(13,33),(18,34)]
  path(d,iterseg(transform(crossed,x+sx*8,y+sy*5,sx,sy),q),col(LILAC,a*.69))
  c0=transform([(12,12),(17,16),(12,22),(6,17),(12,12)],x,y,sx,sy)
  d.polygon(c0,fill=col('#251a3b',a*.91),outline=col(LILAC,a*.93))
  c1=transform([(12,15),(14,17),(12,20),(9,17),(12,15)],x,y,sx,sy)
  d.polygon(c1,fill=col(CYAN,a*.94))
  if q>.6:
   for j,xx in enumerate((32,36,40,58)):
    h=2 if j==3 else 1
    path(d,transform([(xx,4),(xx+h,7)],x,y,sx,sy),col(BRIGHT,a*(.44+.32*sin(f*.2+j+k)**2)))
  # Carved orbit quarter arcs inside each corner, with tiny intervals rather than random speckles.
  for j,r in enumerate((22,27)):
   cx=x+sx*9;cy=y+sy*9
   for t in range(4):
    p0=.14+t*.31
    pts=[(cx+sx*cos(p0+i*.06)*r,cy+sy*sin(p0+i*.06)*r) for i in range(5)]
    path(d,pts,col(CYAN if j==0 else VIO,a*(.25+.20*sin(f*.16+t+j)**2)))
 # Straight inlaid signal inside the old frame helps the eye read the scope at phone scale.
 for y,dy in [(94,1),(442,-1)]:
  for i,(x,u) in enumerate([(35,109),(128,231),(251,324)]):
   if y==94 and i==1:continue
   path(d,[(x-3,y+3*dy),(x,y),(u,y),(u+3,y+3*dy)],col(DEEP,a*.83),3)
   path(d,[(x,y),(u,y)],col(STUD,a*.84))
   head=x+(u-x)*((f*.035+i*.28)%1)
   path(d,[(max(x,head-6),y),(min(u,head+4),y)],col(LILAC,a*.72))
 im.alpha_composite(l)

def pressure(im,f,centers):
 a=strength(f)
 if a<=0:return
 l=Image.new('RGBA',(320,320));d=ImageDraw.Draw(l)
 # Low-amplitude refraction breath behind the entire set, strongest below the rail.
 amount=a*(.11+.027*sin(f*.13))
 d.rectangle((0,0,319,319),fill=col('#261535',amount))
 for j in range(8):
  edge=amount*(1-j/9)*.78
  d.rectangle((j,j,319-j,319-j),outline=col('#512a70',edge))
 peak=smooth(6,19,f)*(1-smooth(33,43,f))
 for k,(tx,ty) in enumerate(centers):
  cx,cy=tx-BOARD[0],ty-BOARD[1]
  # Pressure bench: localized soft stepped shadows recede before normal idle.
  if peak>.01:
   for r,a0 in [(29,.056),(25,.085),(19,.115)]:
    pp=octo(cx,cy,r)
    d.polygon(pp,fill=col('#2f184a',peak*a0))
   for j in range(3):
    theta=f*.075+k*.65+j*TAU/3
    rs=28+2*j
    path(d,arcpts(cx,cy,rs,rs,theta,theta+.14,6),col(VIO,peak*.54))
  # Three distinct inbound flakes per endpoint, each travelling inward and curving
  # into its tile. No idle line connects the two endpoints.
  for strand in range(4):
   start=3+strand*3+k
   p=clamp((f-start)/25)
   if p<=0 or p>=1:continue
   theta0=(.85 if k else -2.2)+strand*.71
   R=50+strand*18
   def xy(q):
    radius=(1-q)**1.1*R+6
    theta=theta0+q*.52+.10*sin(q*pi*2+strand)
    return cx+radius*cos(theta),cy+radius*sin(theta)
   s=xy(p);q0=max(.002,p-(.14 if strand%2 else .21))
   f0=sin(pi*p)**.50
   for i in range(11):
    q=q0+(p-q0)*i/10
    x,y=xy(q);op=f0*(i/10)**1.9
    if i%2 or i>=7:d.point((round(x),round(y)),fill=col(VIO if i<8 else LILAC,a*op*.85))
   dx=s[0]-xy(max(0,p-.035))[0];dy=s[1]-xy(max(0,p-.035))[1]
   ll=max(1,hypot(dx,dy));dx/=ll;dy/=ll
   path(d,[(s[0]-dx*4,s[1]-dy*4),s],col(CYAN if strand%2 else LILAC,a*f0*.91))
   if strand%2==0:diamond(d,round(s[0]),round(s[1]),1,col(BRIGHT,a*f0*.88))
 im.alpha_composite(l,(BOARD[0],BOARD[1]))

def cue_tile(f,idx):
 """Visible only where this pair actually opens. Same fine glyphs as global frame."""
 im=Image.new('RGBA',(40,40));d=ImageDraw.Draw(im);cx,cy=20,22
 z=smooth(6+idx,14+idx,f)*(1-smooth(27,37,f))
 fire=smooth(17,23,f)*(1-smooth(26,35,f))
 if z<=.01 and fire<=.01:return im
 dial=smooth(9,17,f);phase=f*.093+idx*pi
 r=15.5-3*dial
 d.polygon(octo(cx,cy,19.4),fill=col('#2c1a43',z*.28))
 d.polygon(octo(cx,cy,13.1),fill=col('#1f1235',z*(.47+.13*fire)))
 # Faceted registration brackets will meet the rotating rune dial.
 for j,(x,y,i,k) in enumerate([(4,7,1,1),(36,7,-1,1),(4,36,1,-1),(36,36,-1,-1)]):
  x+=i*(1.0-dial);y+=k*(1.0-dial)
  path(d,[(x+i*9,y),(x+i*4,y),(x,y+k*4),(x,y+k*8)],col('#372150',z*.95),3)
  path(d,[(x+i*9,y),(x+i*4,y),(x,y+k*4),(x,y+k*8)],col(LILAC,z*.86))
  d.point((round(x+i),round(y+k*7)),fill=col(CYAN,z*.91))
  diamond(d,round(x+i*7),round(y+k*5),1,col(MAG if j%2 else CYAN,z*.81))
 for j in range(6):
  q=phase+j*TAU/6
  path(d,arcpts(cx,cy,r,r*.74,q,q+.60,10),col(VIO,z*.86))
  path(d,arcpts(cx,cy,r-2,r*.61,q+.04,q+.26,9),col(BRIGHT,z*(.54+.28*sin(phase+j)**2)))
  px=cx+cos(q)*r;py=cy+sin(q)*r*.74
  d.point((round(px),round(py)),fill=col(CYAN,z*.91))
 # The central pressure glyph folds into the aperture instead of disappearing in a flash.
 squeeze=1-.77*smooth(17,27,f)
 core=[(round(cx+cos(phase*.45+j*TAU/4)*(4.8-1.1*fire)),round(cy+sin(phase*.45+j*TAU/4)*4.8*squeeze)) for j in range(4)]
 d.polygon(core,fill=col('#452397',.83*z),outline=col(BRIGHT,z*.96))
 if fire>.03:
  for j in range(8):
   th=j*TAU/8+.12;rr=9+6*smooth(18,30,f)
   x=cx+cos(th)*rr;y=cy+sin(th)*rr*.53
   dx=cos(th)*(2+3*fire);dy=sin(th)*(2+2*fire)
   path(d,[(x,y),(x+dx,y+dy)],col(CYAN if j%3==0 else MAG if j%3==1 else LILAC,fire*.9),2 if j%3==0 else 1)
 return im

def herald_plate(im,f,small,font):
 a=smooth(2,8,f)*(1-smooth(FALL,END,f))
 if a<=0:return
 l=Image.new('RGBA',im.size);d=ImageDraw.Draw(l)
 o=[(66,99),(75,94),(82,94),(88,88),(271,88),(278,94),(285,94),(294,99),(285,105),(278,105),(273,111),(87,111),(81,105),(75,105)]
 inner=[(77,99),(85,96),(91,91),(269,91),(275,96),(283,99),(275,103),(270,108),(90,108),(85,103)]
 d.polygon([(x,y+2) for x,y in o],fill=col('#100a1b',a*.81))
 d.polygon(o,fill=col('#3f2b61',a*.98),outline=col(LILAC,a*.97))
 d.polygon(inner,fill=col('#201331',a*.99),outline=col(STUD,a*.84))
 for x,sx in [(82,1),(277,-1)]:
  g=sin(f*.16+x)*.07+.84
  diamond(d,x,99,3,col(CYAN,a*g))
  path(d,[(x+sx*8,99),(x+sx*15,99),(x+sx*20,95),(x+sx*25,95)],col(VIO,a*.71))
  path(d,[(x+sx*12,103),(x+sx*19,103),(x+sx*23,105)],col(LILAC,a*.62))
 for x,u in [(111,145),(215,249)]:
  path(d,[(x,107),(u,107)],col(STUD,a*.54))
 icon=small.copy()
 icon.putalpha(icon.getchannel('A').point([round(v*a) for v in range(256)]))
 l.alpha_composite(icon,(110,93))
 d.text((186,93),'HƯ KHÔNG XUẤT HIỆN',font=font(10,True),fill=col(BRIGHT,a),anchor='ma')
 im.alpha_composite(l)
