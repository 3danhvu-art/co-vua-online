from pathlib import Path
from PIL import Image,ImageDraw
import random
BG=(31,23,25)
DARK='#150f14';RIM='#30242a'; EDGE='#09080a';CLEFT='#180c10';ASH='#7b6967'
colors=['#352a34','#403138','#4a383d','#514044','#5a4648','#3e333b']
flame='#f2561d';hot='#ff8a2a';gold='#ffc23d';sun='#ffe26b'

def col(c):
 if isinstance(c,tuple):return c
 return tuple(int(c[k:k+2],16) for k in (1,3,5))
def mix(a,b,f):
 return tuple(round(x+(y-x)*f) for x,y in zip(col(a),col(b)))
def orient(side,u,v):
 if side==0:return 20+u,35+v
 if side==1:return 387-v,47+u
 if side==2:return 375-u,414-v
 return 8+v,400-u
def polygon(d,side,pts,fill):d.polygon([orient(side,x,y) for x,y in pts],fill=fill)
def line(d,side,pts,fill,w=1):d.line([orient(side,x,y) for x,y in pts],fill=fill,width=w)
def pix(d,side,u,v,c):d.point(orient(side,u,v),fill=c)
def chip(d,side,u,v,k,c):polygon(d,side,[(u-k,v),(u,v-k),(u+k,v),(u,v+k)],c)
stops=(
 (0,44,91,141,181,227,279,322,355),
 (0,48,95,141,196,245,283,325,353),
 (0,47,83,136,182,236,279,329,355),
 (0,40,86,130,169,222,269,316,353),
)
def slate(d,side,j,s,e):
 r=random.Random(738+(j+1)*161+side*443)
 x0=s+r.randrange(1,4); x1=e-r.randrange(1,4)
 bite=5+r.randrange(0,5); lip=2+r.randrange(2,5)
 cap=colors[(j+side*2)%len(colors)]
 top=[(x0,10),(x0+5,4),(x0+bite,2),(x1-8,2+r.randrange(2)),(x1-3,6),(x1,10),(x1-3,20),(x1-6,25),(x1-14,28),(x0+8,28),(x0+4,24),(x0+2,20)]
 polygon(d,side,top,cap)
 # broad outer lit facet, main uneven face, two dark bevels: shapes, not glow lanes.
 polygon(d,side,[(x0+4,8),(x0+bite,3),(x1-9,3),(x1-5,7),(x1-12,10),(x0+10,11)],mix(cap,ASH,.42))
 polygon(d,side,[(x0+2,12),(x0+10,11),(x0+14,22),(x0+9,26),(x0+5,23)],mix(cap,'#110e13',.48))
 polygon(d,side,[(x0+13,22),(x1-10,18),(x1-4,20),(x1-7,24),(x1-15,28),(x0+10,27)],mix(cap,'#100c12',.58))
 polygon(d,side,[(x1-11,9),(x1-3,7),(x1-1,11),(x1-4,19),(x1-10,18)],mix(cap,'#21161b',.48))
 line(d,side,[(x0+6,6),(x0+bite+2,4),(x1-12,4)],mix(cap,'#ad9290',.48))
 line(d,side,[(x0+9,27),(x1-15,27),(x1-8,23)],'#21181e')
 # sparsely chip an edge and stipple actual planes; coarse pixel cluster, not speckle.
 for l in range(13):
  u=r.randrange(x0+8,x1-7);v=r.randrange(8,23)
  if l%4==0:
   line(d,side,[(u,v),(u+2,v-1),(u+3,v-1)],mix(cap,ASH,.4))
  else:pix(d,side,u,v,mix(cap,'#120c11',.32))
 if j%2==1:
  polygon(d,side,[(x1-5,4),(x1-2,6),(x1-6,8),(x1-7,6)],'#1c141a')
def corner(d,side,brightness):
 # Each asymmetric end cap anchors its adjacent edges, as a forged interlock.
 p=[(-10,13),(-9,4),(-3,-4),(5,-5),(13,0),(17,9),(13,21),(5,25),(-4,21)]
 polygon(d,side,p,'#24191e')
 polygon(d,side,[(-7,5),(-2,-2),(5,-3),(12,1),(13,7),(3,8),(-5,11)],'#5d4a4b')
 polygon(d,side,[(-6,11),(4,8),(13,7),(16,10),(11,18),(4,20),(-4,17)],'#44343b')
 polygon(d,side,[(-4,17),(4,20),(11,18),(5,24),(-3,21)],'#211820')
 f=[(-2,7),(2,10),(4,13),(7,15),(12,14)]
 line(d,side,f,CLEFT,3);line(d,side,f,mix('#402020',flame,brightness),1)
 if brightness>.55:line(d,side,f[1:4],mix(flame,hot,brightness),1)
def fissures(d,side,brightness,sample):
 points=stops[side]
 # Four dominant fractures/edge, organic angles; black trough plus tucked hot centre.
 for i,j in enumerate((1,3,5,7)):
  u=points[j]
  shift=(-1 if (side+i)%2 else 1)
  route=[(u-shift*3,3+i%2),(u+shift*1,7),(u-shift*3,11),(u+shift*3,15),(u-shift*1,20),(u+shift*2,24),(u+shift*5,27)]
  energy=brightness*(1-.055*((i+side)%3))
  line(d,side,route,'#110b0d',5)
  # Deep molten wall; torching takes place inside the split.
  line(d,side,route,mix('#482724',flame,.70*energy),3)
  line(d,side,route,mix('#664033',hot,energy),1)
  branch=[route[3],(u+shift*9,15),(u+shift*14,17+(i%2)),(u+shift*17,16+(i%2))]
  line(d,side,branch,'#171113',2)
  line(d,side,branch[:3],mix('#3f2929',flame,.84*energy),1)
  for offset in [2,4]:
   xx,yy=route[offset]
   if energy>.32:pix(d,side,xx,yy,mix(hot,gold,min(1,(energy-.32)*1.28)))
  if energy>.80:
   xx,yy=route[3];pix(d,side,xx,yy,sun)
  if i==2 and sample in [4,5,6,7,8,9]:
   t=sample-4;u2=u-3+t*2;v2=5-2*t
   chip(d,side,u2,v2,1 if t<4 else 0,mix('#985337',gold,1-t/7))
 if sample in [5,6,7] and side in [0,2]:
  u=points[2]+sample;v=6-(sample-5)*3
  pix(d,side,u,v,mix(hot,gold,.8))
def plate(canvas,gain):
 d=ImageDraw.Draw(canvas)
 # The nameplate is a broader basalt cleat physically keyed into the top slabs.
 d.polygon([(104,29),(113,18),(125,13),(269,13),(281,19),(292,29),(291,42),(280,48),(266,52),(130,52),(118,47),(107,42)],fill='#160f14')
 d.polygon([(108,30),(115,21),(127,15),(269,15),(278,20),(288,30),(287,40),(278,45),(266,49),(130,49),(119,45),(110,40)],fill='#352831')
 d.polygon([(113,26),(118,21),(129,17),(267,17),(276,21),(281,25),(275,26),(266,23),(131,23),(123,26)],fill='#6b5556')
 d.polygon([(112,31),(122,27),(130,23),(270,23),(281,27),(286,31),(282,39),(274,45),(125,45),(117,39)],fill='#251d25')
 d.polygon([(110,39),(121,39),(128,44),(273,44),(283,38),(287,40),(279,45),(266,49),(130,49),(118,45)],fill='#493438')
 for pts in [[(114,34),(118,36),(119,40),(127,44),(132,46)],[(282,34),(278,36),(275,42),(269,45),(264,46)]]:
  d.line(pts,fill=CLEFT,width=3);d.line(pts,fill=mix('#573333',flame,gain),width=1)
  if gain>.55:d.point(pts[2],fill=mix(flame,hot,gain))
 # Original official 24 px icon and exact HUD font export, centred with normal contrast.



# Export ONLY the transparent board-frame layer. Never include board, pieces,
# credentials or game state in this atlas. Runtime localizes the plaque.
def smooth(t):
 t=max(0,min(1,t));return t*t*(3-2*t)

def heat_for(f):
 if f<11:return .17+.74*smooth((f+.35)/11)
 if f<23:
  q=(f-11)/11
  return .91+.09*smooth(q/.42)-.07*smooth((q-.65)/.35)
 return .93*(1-smooth((f-22)/12))

W,H,columns=396,462,7
atlas=Image.new('RGBA',(W*columns,H*5))
for f in range(35):
 canvas=Image.new('RGBA',(W,H))
 d=ImageDraw.Draw(canvas)
 d.polygon([(9,47),(21,34),(373,34),(387,47),(387,400),(373,415),(21,415),(8,400)],fill=DARK,outline=EDGE,width=1)
 d.polygon([(26,57),(34,51),(361,51),(370,60),(370,389),(361,398),(34,398),(26,389)],fill=RIM)
 heat=heat_for(f)
 for side,joins in enumerate(stops):
  for j,e in enumerate(joins[1:]):slate(d,side,j,joins[j],e)
  corner(d,side,heat);fissures(d,side,heat,f-11)
 plate(canvas,heat)
 canvas.paste((0,0,0,0),(38,65,358,385))
 assert canvas.crop((38,65,358,385)).getbbox() is None
 atlas.paste(canvas,((f%columns)*W,(f//columns)*H))
out=Path(__file__).resolve().parents[3]/'web/public/art/vfx/dung-nham-frame-v5.png'
atlas.save(out,optimize=True)
print(out.name,out.stat().st_size)
