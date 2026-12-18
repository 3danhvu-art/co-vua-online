"""Pixel snow squall, separate from old Băng Lạnh crystal art."""
from PIL import Image,ImageDraw
from functools import lru_cache
import random,math

def c(s,a=1):return tuple(bytes.fromhex(s.lstrip('#')))+(max(0,min(255,round(a*255))),)
def sm(a,b,x):
 n=max(0,min(1,(x-a)/(b-a)));return n*n*(3-2*n)
def path(d,xy,co,a,w=1):d.line(xy,fill=c(co,a),width=w)
def poly(d,xy,co,a):d.polygon(xy,fill=c(co,a))
def dot(d,xy,co,a):d.point(xy,fill=c(co,a))

@lru_cache(None)
def forecast(f,level):
 """The gust direction is encoded by double chevrons; matte snowbank profiles grow only in the outline."""
 a=Image.new('RGBA',(40,40));d=ImageDraw.Draw(a)
 rim=(.55,.75,1)[level-1]
 peak=.78+.22*math.sin(f*.31)
 ln=(8,16,39)[level-1]
 # Every corner is anchored to the tile seam, no ice-green trims or jagged crystal limbs.
 for x0,y0,sx,sy in [(0,0,1,1),(39,0,-1,1),(39,39,-1,-1),(0,39,1,-1)]:
  r=(3,4,5)[level-1]
  z=lambda x,y:(x0+sx*x,y0+sy*y)
  poly(d,[z(0,0),z(r+3,0),z(r+1,r-2),z(r-1,r),z(0,r+3)],'74829a',.69*rim)
  path(d,[z(0,ln),z(0,0),z(ln,0)],'e2e6f1',rim*(.66+.23*peak))
  path(d,[z(3,2),z(5,4),z(7,2)],'f8f9ff',.92*rim)
  if level>=2:path(d,[z(8,2),z(10,4),z(12,2)],'bcbfd7',.86*rim)
 if level==3:
  path(d,[(0,1),(12,1),(17,0),(39,0)],'969dbb',.88)
  path(d,[(0,39),(39,39)],'eff3ff',.98)
  for y in [11,22,31]:
   path(d,[(0,y),(1,y+1),(0,y+2)],'f6f6ff',.92)
   path(d,[(39,y),(38,y+1),(39,y+2)],'f6f6ff',.92)
 # A soft waveform cut into the *edge* reads as accumulating drifts, not an active opaque tile.
 shape={1:[(10,39),(11,38),(13,38),(14,37),(17,37),(18,38),(20,38),(21,39)],
 2:[(5,39),(7,37),(10,37),(12,35),(17,35),(20,37),(24,36),(28,36),(30,38),(34,39)],
 3:[(0,39),(4,36),(8,36),(10,34),(14,33),(17,34),(20,34),(23,36),(25,34),(30,34),(32,36),(35,36),(39,39)]}[level]
 poly(d,shape,'8896ae',.61*rim)
 path(d,shape,'eaebf7',rim*.96)
 # Dashes move with the same diagonal wind on upper and lower edges.
 for i in range(level*2):
  x=(f*2+i*11)%37+1
  for y in [2,36]:
   if level>1 or x<9 or x>29:path(d,[(x,y),(min(39,x+2),y+1)],'f1edf9',.75*rim)
 return a

@lru_cache(None)
def squall(f,k,full,occupied):
 """40×40 floor/flake images plus a 40×17 canopy which extends just 3px above the source tile."""
 back=Image.new('RGBA',(40,40));front=Image.new('RGBA',(40,40));cloud=Image.new('RGBA',(40,17))
 u=max(0,min(1,full)); b=ImageDraw.Draw(back);d=ImageDraw.Draw(front);q=ImageDraw.Draw(cloud)
 # Matte undulating settled snow floor. No ice facets, and no glossy blue tile glaze.
 floor=[(0,36),(2,29),(5,26),(9,25),(12,22),(18,21),(23,23),(27,25),(31,24),(34,27),(37,31),(39,37),(38,39),(1,39)]
 poly(b,floor,'8e9cb0',.60*u)
 line=[(2,35),(5,29),(9,28),(12,25),(18,24),(22,26),(28,28),(32,27),(35,30),(38,37),(38,39),(2,39)]
 poly(b,line,'c0cad4',.84*u)
 cap=[(4,33),(9,29),(12,29),(16,26),(20,26),(23,28),(28,30),(32,29),(35,32),(36,35),(32,34),(29,36),(25,35),(22,33),(18,34),(15,33),(12,35),(8,34)]
 poly(b,cap,'f4f5fa',.97*u)
 for i in range(24):
  x=(i*17+k*13)%35+2; y=27+(i*13)%11
  dot(b,(x,y),'f6f5fb' if i%3 else 'b0bdd3',u*.59)
 # Cloud geometry, arranged to visually mask the particle starting edge:
 # charcoal bottom, scalloped slate interior, snow-white crest on top. Pulse breadth, not position.
 sway=round(math.sin(f*.082+k)*.8)
 shapes=[
  ([(0,13),(1,10),(4,9),(5,6),(9,4),(12,4),(14,2),(18,1),(22,2),(24,4),(28,3),(33,4),(35,6),(38,8),(39,11),(38,13),(35,15),(29,15),(26,16),(19,15),(14,16),(9,15),(5,15),(2,14)],'333a51',.96),
  ([(1,11),(4,9),(6,6),(10,4),(13,4),(15,2),(20,2),(24,4),(28,3),(32,4),(35,6),(38,9),(38,11),(34,13),(31,12),(28,14),(22,12),(18,14),(14,13),(10,14),(6,13),(4,12)],'535e77',.99),
  ([(3,9),(6,8),(8,5),(11,5),(14,4),(17,3),(20,3),(23,5),(27,4),(31,5),(35,7),(36,9),(33,10),(31,9),(27,9),(23,10),(20,8),(17,9),(13,8),(11,10),(7,9),(4,11)],'8c97ad',.97),
  ([(5,8),(7,6),(10,4),(13,5),(16,2),(20,2),(23,4),(25,5),(27,4),(31,4),(34,6),(35,8),(32,7),(29,6),(25,7),(22,6),(20,4),(17,4),(15,6),(11,6),(10,7),(7,8)],'d7dae5',.98)]
 for p,co,alpha in shapes:
  poly(q,[(max(0,min(39,x+sway)),y) for x,y in p],co,u*alpha)
 path(q,[(8+sway,5),(10+sway,4),(13+sway,4),(16+sway,2),(20+sway,2),(23+sway,4)],'f0f2fa',.93*u)
 # Heavy flakes with depth: 53 particles, most behind the sprite, broad white core with slate shadows.
 for i in range(53):
  r=random.Random(466+i*491+k*97)
  y=round((r.random()*44+f*(.42+1.09*r.random()))%44)-3
  x=round((r.random()*45 -y*.31+ 2.1*math.sin(f*.115+i))%45)-2
  if not (1<=x<=37 and 7<=y<=38):continue
  damp=sm(7,12,y)*(1-sm(35,39,y))
  a=u*damp*(.63+.37*r.random())
  if a<.08:continue
  layer=d if i%6==0 else b
  if layer is d and occupied and 9<x<33 and 11<y<28:a*=.42
  if i%9==0 and x>2:
   path(layer,[(x+2,y-3),(x+1,y-1),(x,y)],'d4d9ed',a*.74)
   layer.rectangle((x,y,x+1,y+1),fill=c('f8f8fc',a))
  elif i%4==0:
   path(layer,[(x,y),(x+1,y-1)],'ffffff',a)
  else:dot(layer,(x,y),'f0f4ff',a)
 # Small rolled snowbanks sit against the base in foreground, shaded *matte*, no crystal teeth.
 if occupied:
  mound=[(0,39),(3,33),(6,33),(9,31),(12,30),(15,32),(18,34),(22,33),(25,32),(28,33),(31,31),(34,31),(37,34),(39,38),(39,39)]
  poly(d,mound,'8f9db2',.94*u)
  poly(d,[(2,38),(4,35),(7,34),(10,32),(13,32),(17,35),(20,35),(24,34),(28,35),(32,33),(35,33),(37,36),(38,39),(5,39)],'c9d2e0',.98*u)
  poly(d,[(3,37),(6,34),(8,34),(11,32),(13,32),(16,35),(18,35),(21,36),(22,37),(16,38),(12,36),(8,37)],'fbfbfe',u)
  poly(d,[(23,37),(25,35),(29,35),(31,33),(35,33),(38,37),(34,38),(31,36),(28,37)],'f5f6fc',.99*u)
  path(d,[(6,34),(9,34),(11,32),(13,32)],'ffffff',.98*u)
  path(d,[(30,35),(32,33),(35,33),(36,34)],'ffffff',.97*u)
 return back,front,cloud
