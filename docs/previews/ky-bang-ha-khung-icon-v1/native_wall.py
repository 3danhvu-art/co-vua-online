"""Native WeirdChess ice-block back/front, positioned on tile D4."""
from pathlib import Path
from functools import lru_cache
from PIL import Image, ImageChops,ImageDraw
from card_wall import build_mask,scale
H=Path(__file__).resolve().parent
@lru_cache(None)
def raw():
 b=(H/'raw/wall-d4.rgba').read_bytes();n=40*40*4
 assert len(b)==39*2*n
 return [[Image.frombytes('RGBA',(40,40),b[(2*i+j)*n:(2*i+j+1)*n]) for j in range(2)] for i in range(39)]
def alpha_clip(img,mask):
 q=img.copy();q.putalpha(ImageChops.multiply(q.getchannel('A'),mask));return q
def s(a,b,t):
 x=max(0,min(1,(t-a)/(b-a)));return x*x*(3-2*x)
def layer(t):
 # Rise through the established Dời Ô / Tường Băng growth mask.
 b,o=raw()[min(38,max(0,t))]
 cut=.425+.396*s(0,10,t)
 cut_front=.555+.369*s(2,12,t)
 if t>=25:
  p=1-s(24,34,t)
  cut=.425+.396*p;cut_front=.555+.369*p
 m,ys=build_mask(cut);mf,_=build_mask(cut_front,True)
 under=alpha_clip(b,m);over=alpha_clip(o,mf)
 if 1<=t<10 or 25<=t<34:
  k=(s(0,3,t)*(1-s(7,11,t))) if t<10 else (s(24,27,t)*(1-s(31,34,t)))
  d=ImageDraw.Draw(over)
  for x,y in enumerate(ys):
   if 2<=x<=37 and x%5!=4 and 0<=y<=39:
    d.point((x,y),fill=(189,229,249,round(215*k)))
 return under,over
