"""Local Mưa Axit rain/etching and Dịch Bệnh weather identity, render-only."""
from math import sin,cos,pi,exp
from random import Random
from functools import lru_cache
from PIL import Image,ImageDraw,ImageChops
TAU=2*pi
LIME='#c8ef70';CREAM='#f5ffb7';VERD='#92d28b';DEEP='#2d513b';SHADE='#53603a';MILDEW='#6a784c'
def clamp(x):return max(0,min(1,x))
def sm(a,b,t):
 q=clamp((t-a)/(b-a));return q*q*(3-2*q)
def col(h,a=1):
 return tuple(int(h[i:i+2],16) for i in (1,3,5))+(round(255*clamp(a)),)
def drop(cx,cy,s):
 return [(cx,cy-s),(cx-s*.63,cy+s*.06),(cx-s*.49,cy+s*.57),(cx,cy+s*.75),
         (cx+s*.50,cy+s*.57),(cx+s*.63,cy+s*.06)]
def arc(d,x,y,rx,ry,start,length,c):
 d.line([(x+cos(start+i*length/12)*rx,y+sin(start+i*length/12)*ry) for i in range(13)],fill=c,width=1)
def icon(folder):
 for k in ('plague','acid-rain'):
  for n in (24,12):
   im=Image.new('RGBA',(n,n));d=ImageDraw.Draw(im)
   def p(x,y):return round(x*n/24),round(y*n/24)
   def pts(v):return [p(x,y) for x,y in v]
   if n==24:
    d.polygon(pts([(7,0),(16,0),(23,7),(23,16),(16,23),(7,23),(0,16),(0,7)]),fill='#172e24',outline='#669264')
   if k=='plague':
    # Pathogen with cold cloud curl—separate from the skill's concentrated droplets.
    cx=cy=n*.5; r=.25*n
    for j in range(7):
     q=TAU*j/7-.36;dx,dy=cos(q),sin(q)
     tx,ty=cx+dx*(r+2.4*n/24),cy+dy*(r+2.4*n/24)
     d.line((cx+dx*r,cy+dy*r,tx,ty),fill=LIME)
     if n==24:d.rectangle((tx-1,ty-1,tx,ty),fill=VERD)
    d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=DEEP,outline=VERD)
    d.arc((cx-r+1,cy-r+1,cx+r-1,cy+r-1),198,353,fill=CREAM,width=1)
    for x,y in [(10,11),(14,13),(12,8)]:
     q=p(x,y); d.point(q,fill=CREAM)
   else:
    for x,y,z in [(9,10,4.4),(15,13,3.55)]:
     d.polygon(pts(drop(x,y,z)),fill='#45663e',outline=LIME)
     d.point(p(x-1,y-1),fill=CREAM)
    d.line(pts([(6,18),(10,19),(15,19),(18,18)]),fill=VERD)
    d.point(p(12,17),fill=CREAM)
   im.save(folder/(('small-' if n==12 else '')+k+'.png'))

R=Random(91)
DROPS=[(R.uniform(2,76),R.uniform(0,1),R.randint(17,31),R.uniform(4.1,8.9),R.uniform(.47,1)) for _ in range(38)]
POOLS=[(R.uniform(7,73),R.uniform(7,72),R.uniform(0,1),R.uniform(2.7,8.4)) for _ in range(34)]
def wet_warning(f):
 im=Image.new('RGBA',(80,80));d=ImageDraw.Draw(im)
 a=sm(7,16,f)*(1-sm(25,39,f))
 if a<=0:return im
 # Four isolated beading/sizzle seeds mark the exact affected tiles before any rain.
 for j,(x,y) in enumerate(((21,26),(60,26),(23,66),(59,66))):
  p=(.67+.33*sin(f*.28+j*.9))*a
  sz=2.4+2.7*sm(9+j,17+j,f)
  d.ellipse((x-5,y-2,x+5,y+2),fill=col(DEEP,.56*p))
  arc(d,x,y,sz,sz*.40,.22,5.4,col(LIME,p*.92))
  arc(d,x,y-1,sz*.73,sz*.29,3.32,1.8,col(CREAM,p*.94))
  d.point((x,y-2),fill=col(CREAM,p))
  for k in (-1,1):
   lift=(f*.27+j*.3+k*.41)%1
   d.point((x+k*3,y-3-round(lift*6)),fill=col(VERD,p*sin(pi*lift)*.83))
 for j,(x,y,q,r) in enumerate(POOLS):
  if j%3:continue
  # Small droplets bead up *within* the actual future footprint, no UI frame.
  phase=(f*.065+q)%1
  opacity=sin(pi*phase)*a
  d.point((round(x),round(y)),fill=col(CREAM,opacity*.92))
  if j%2==0:
   u=1.5+phase*4.2
   arc(d,x,y+1,u,u*.38,phase,4.2,col(LIME,opacity*.65))
  if j%5==0:
   d.line((x,y-1,x+1,y-5),fill=col(VERD,opacity*.61))
 return im
# Dark green-gray canopy appears in the air above the exact rain area, not as ground fog.
# Cloud image local origin (-5, -22) relative to the top-left tile of the weather's 2×2.
CLOUD_X=-5; CLOUD_Y=-22; CLOUD_W=90; CLOUD_H=37
PUFFS=(
 (5,-.5,6.2,4.35,.63),(11,-4.8,9.8,5.2,.83),(21,-8.5,9.1,6.8,1.00),
 (29,-4.1,9.3,5.8,.83),(37,-7.7,9.1,5.9,.90),(47,-4.7,10.2,5.6,.83),
 (54,-12.4,9.1,6.7,1.00),(66,-8.9,11.3,5.9,.89),(75,-4.8,7.1,4.81,.87),
 (14,1.8,9.2,4.32,.61),(43,1.4,10.1,4.9,.69),(64,.4,9.5,4.85,.62),
)
def rain_head(x,f):
 return 5.0+2.25*sin(x*.124+f*.078)+1.7*sin(x*.286-f*.061)
def cloud_strength(f):return sm(9,32,f)*(1-sm(287,310,f))
def canopy(f):
 im=Image.new('RGBA',(CLOUD_W,CLOUD_H))
 power=cloud_strength(f)
 if power<=0:return im
 disperse=sm(286,307,f)
 wave=f*.068
 puffs=[]
 for j,(x,y,sx,sy,d) in enumerate(PUFFS):
  side=1 if x>=40 else -1
  nx=x+1.2*sin(wave+j*1.33)+side*1.9*disperse
  ny=y+.87*sin(wave*.8+j*.77)-disperse*(1+j%3)*1.3
  strength=d*(.88+.1*sin(wave*.66+j*.59))
  if f<32:
   strength*=.72+.28*sm(8+j%4*1.9,24+j%5*1.11,f)
  puffs.append((nx,ny,1/(sx*sx),1/(sy*sy),strength))
 for yy in range(CLOUD_H):
  y=yy+CLOUD_Y
  for xx in range(CLOUD_W):
   x=xx+CLOUD_X;density=0.;best=0.;gy=0.
   for cx,cy,rx,ry,m in puffs:
    g=((x-cx)*(x-cx))*rx+((y-cy)*(y-cy))*ry
    if g>=5.1:continue
    value=m*exp(-g)
    density+=value
    if value>best:best=value;gy=y-cy
   grain=.031*sin(xx*2.3+yy*3.1)+.037*sin(xx*.56+yy*.91-wave*.64)
   head=rain_head(x,f)
   a=power*sm(.25,1.06,density+grain)*(.97-.30*disperse)
   # The fractured underside thins into the visible falling droplets.
   a*=1-sm(head+1.4,head+8.5,y)
   if a<=.013:continue
   light=clamp(.47-gy*.057+.085*sin(x*.226+y*.29-wave*.28)+grain*.71)
   if y>0:light*=.75
   # Ash-gray upper vapor, moss-charcoal body, almost blue-gray low pressure in the lower shade.
   dr=35;dg=49;db=45
   rgb=(round(dr+light*68),round(dg+light*67),round(db+light*58))
   if density<.50:rgb=tuple(round(v*.91+10) for v in rgb)
   im.putpixel((xx,yy),rgb+(round(a*255),))
 return im

def rainfall(f,strong,fade=1):
 """One contiguous 80×80 patch, clipped. Fast bright falling rain, wet sizzling floor."""
 im=Image.new('RGBA',(80,80));d=ImageDraw.Draw(im)
 a=clamp(strong)*clamp(fade)
 if a<=0:return im
 # A few wide but very transparent puddle highlights anchor the patch without mist.
 for j,(x,y) in enumerate(((20,29),(57,28),(24,68),(59,66))):
  q=(f*.050+j*.277)%1;h=.55+.38*sin(pi*q)
  d.ellipse((x-11,y-3,x+10,y+2),fill=col(DEEP,h*a*.55))
  arc(d,x,y,9,2.35,0,4.3,col(VERD,h*a*.75))
  arc(d,x+1,y-1,6.2,1.66,.12,2.60,col(LIME,h*a*.69))
  for k in range(5):
   p=(q+k*.143)%1;xx=x+(1 if k%2 else -1)*(2+k)
   yy=y-p*(4+k*1.1)
   d.point((round(xx),round(yy)),fill=col(CREAM,a*sin(pi*p)*(.87 if k in (1,3) else .51)))
 for k,(x,y,q,r) in enumerate(POOLS):
  p=(f*.045+q)%1
  gain=(.54+.38*sin(pi*p))*a
  # Broken moist patina: transparent leaf-toned reflections, not a fog layer.
  if k%4==0:
   d.ellipse((x-r,y-1.9,x+r,y+1.9),fill=col(DEEP,gain*.34))
   arc(d,x,y,r,1.65,.07,2.2,col(VERD,gain*.54))
   d.point((x+r*.42,y),fill=col(CREAM,gain*.77))
  if p>.07 and p<.67:
   q0=sm(.07,.66,p)
   rad=(1.2+r*.56*q0)
   sparkle=sin(pi*q0)*gain
   arc(d,x,y,rad,rad*.34,0,4.5,col(LIME,sparkle*.72))
   if k%3==0:
    u=(p-.07)*2.1
    sx=round(x+sin(f*.27+q*8)*2);sy=round(y-u*4)
    d.point((sx,sy),fill=col(CREAM,sparkle*.81))
    d.point((sx-2,sy+1),fill=col(VERD,sparkle*.60))
 # Droplets travel DOWN and terminate as splash reflections.
 for j,(x,jit,speed,long,opa) in enumerate(DROPS):
  t=(f/speed+jit)%1; bottom=31+(j*17%45)
  yy=-9+t*(bottom+10)
  xx=x+1.9*t
  gain=a*opa*(1-sm(.94,1,t))
  if t<fade*.40+.59:
   roof=rain_head(xx,f)
   if yy-long>=13:
    # The approved rain strands are unchanged below the canopy transition.
    d.line((xx-.95,yy-long,xx,yy),fill=col(LIME if j%3 else VERD,gain*.96),width=1)
    if yy>0:
     d.line((xx,yy-2,xx,yy),fill=col(CREAM,gain*.93),width=1)
     if j%5 in (0,2):d.point((round(xx+1),round(yy-1)),fill=col(LIME,gain*.90))
   else:
    for y0 in range(max(0,round(yy-long)),round(yy)+1):
     m=sm(roof-2,roof+4.4,y0)
     if m<=.01:continue
     u=clamp((y0-(yy-long))/long)
     t0=gain*m
     d.point((round(xx-.95*(1-u)),y0),fill=col(CREAM if yy-y0<=2 else LIME if j%3 else VERD,t0*.94))
     if j%5 in (0,2) and 0<yy-y0<2:
      d.point((round(xx+1),y0),fill=col(LIME,t0*.90))
  if t>.88:
   u=sm(.88,1,t);c=sin(pi*u)*a*.83
   for side in (-1,1):
    x0=xx+side*u*4;y0=bottom-1-u*2
    d.line((x0,y0,x0+side*1.9,y0-1),fill=col(CREAM,c))
 return im

def etched_sprite(sprite,f,count,neutral_transition=False,falling=False):
 """Localized chrome-like corrosion along sprite's opaque body pixels."""
 if count<=0 and not neutral_transition:return sprite
 strength=(.76 if neutral_transition else .40+.10*count)
 im=sprite.copy();l=Image.new('RGBA',sprite.size);d=ImageDraw.Draw(l)
 # Reflective pits, striated rust drips and lime chalking on the caster's actual body.
 shapes=[[(12,12),(14,15),(13,19),(15,23),(14,27)],
         [(26,13),(25,17),(27,20),(24,23),(24,29)],
         [(18,23),(20,24),(17,27),(20,31),(19,34)]]
 for j,shape in enumerate(shapes):
  hot=.69+.25*sin(f*.18+j*1.23)**2
  d.line(shape,fill=col('#5b6636',strength*.72),width=2)
  d.line([(x+1,y-1) for x,y in shape[1:]],fill=col(LIME,strength*hot*.78),width=1)
  for k,(x,y) in enumerate(shape[1::2]):
   d.point((x+1,y-1),fill=col(CREAM,strength*hot*.90 if k==0 else strength*hot*.68))
 for j in range(9):
  x=12+(j*5%17);y=14+(j*9%18);gain=strength*(.27+.30*sin(f*.17+j*.94)**2)
  d.point((x,y),fill=col(VERD,gain))
  if j%3==1 and falling:d.point((x+1,y-1),fill=col(CREAM,gain))
 l.putalpha(ImageChops.multiply(l.getchannel('A'),sprite.getchannel('A')))
 im.alpha_composite(l)
 return im

def frame(im,f,font,micro):
 a=sm(0,9,f)*(1-sm(41,57,f))
 if a<=0:return
 l=Image.new('RGBA',im.size);d=ImageDraw.Draw(l)
 W=im.width; breathing=.83+.13*sin(f*.16)
 # Integrated verdigris climate trim. Existing wood remains visible to avoid a total scene repaint.
 for x,y,ix,iy in [(8,96,1,1),(351,96,-1,1),(8,439,1,-1),(351,439,-1,-1)]:
  def tx(P):return [(x+ix*u,y+iy*v) for u,v in P]
  d.line(tx([(0,53),(0,14),(4,7),(10,2),(44,2),(51,5),(72,5)]),fill=col(DEEP,a*.85),width=4)
  d.line(tx([(1,49),(1,16),(6,8),(11,4),(43,4),(51,7),(71,7)]),fill=col(LIME,a*.89*breathing),width=1)
  d.line(tx([(5,45),(5,19),(8,13),(13,8),(36,8)]),fill=col(VERD,a*.68),width=2)
  d.polygon(tx([(10,6),(15,10),(11,16),(7,12)]),fill=col('#486041',a),outline=col(CREAM,a*.81))
  for j in range(12):
   t=(f*.039+j*.132)%1
   u=10+t*42
   d.point(tx([(u,3+(j%3)*2)])[0],fill=col(CREAM,a*sin(pi*t)*.78))
 for yy in (95,442):
  d.line((48,yy,W-49,yy),fill=col(LIME,a*.49),width=1)
 # A brass-green weather plate with drops and the pathogen glyph.
 o=[(71,99),(81,94),(89,94),(95,89),(265,89),(271,94),(279,94),(289,99),(279,106),(271,106),(266,111),(94,111),(89,106),(81,106)]
 d.polygon([(x,y+2) for x,y in o],fill=col('#141b16',a*.90))
 d.polygon(o,fill=col('#304432',a),outline=col(LIME,a*.92))
 d.polygon([(86,99),(97,92),(263,92),(275,99),(263,108),(97,108)],fill=col('#1b291f',a),outline=col(VERD,a*.81))
 ii=micro.copy();ii.putalpha(ii.getchannel('A').point([round(v*a) for v in range(256)]))
 l.alpha_composite(ii,(111,93))
 d.text((186,93),'DỊCH BỆNH XUẤT HIỆN',font=font(10,True),anchor='ma',fill=col(CREAM,a))
 for x in (87,273):
  d.polygon(drop(x,100,2.4),fill=col(VERD,a*.86))
 im.alpha_composite(l)
