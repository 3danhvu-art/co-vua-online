"""Deterministic offline cast sketch, not a card engine."""
from pathlib import Path
from functools import lru_cache
from hashlib import sha256
from math import sin,cos,pi
import json,sys
from PIL import Image,ImageDraw,ImageFont,ImageChops

P=Path(__file__).resolve().parent
A=P/'assets'
O=Path(sys.argv[1]) if len(sys.argv)>1 else P.parent
O.mkdir(parents=True,exist_ok=True)
W,H=360,682; X,Y,T=20,92,40
BG='#181724'; IVORY='#fff1df'; MUTED='#c6bccd'; EDGE='#5b4a68'
MINT='#a2f3db'; LILAC='#d4adfc'; VIOLET='#684786'; GOLD='#f4cb86'; BLUE='#98d7ee'
N=96; LAUNCH=24; HIT=48; CLEAR=68; BRANCHES=('enhance','draw')
NAMES={'ghost':'THẺ MA','cleanse':'THANH TẨY','weaken':'SUY GIẢM','enhance':'TĂNG CƯỜNG','draw':'THÊM THẺ'}
PIECES={'h8':'bk','g7':'bp','c6':'bn','f5':'bp','b1':'wk','a2':'wp','c4':'wr','g3':'wn','e4':'wp'}

def tint(c,p=1):
 if isinstance(c,str): c=tuple(int(c[i:i+2],16) for i in (1,3,5))
 return (*c,round(255*max(0,min(1,p))))
def fade(i,p):
 if p>=1:return i
 i=i.copy(); i.putalpha(i.getchannel('A').point(lambda x:round(x*max(0,p))));return i
def sm(a,b,x):
 u=min(1,max(0,(x-a)/(b-a))); return u*u*(3-2*u)
def fit(i,a,x,y):i.alpha_composite(a,(round(x),round(y)))
def lay(sz=(W,H)):return Image.new('RGBA',sz)
def cut(x,y,w,h,n=6):
 return [(x+n,y),(x+w-n,y),(x+w,y+n),(x+w,y+h-n),(x+w-n,y+h),(x+n,y+h),(x,y+h-n),(x,y+n)]
def box(d,x,y,w,h,c='#262334',e=EDGE,n=6):
 d.polygon(cut(x,y,w,h,n),fill=c,outline=e)
def ld(d,pts,c,a=1,w=1):
 d.line([(round(x),round(y)) for x,y in pts],fill=tint(c,a),width=w)
def gem(d,x,y,r,c,a=1):
 x,y=round(x),round(y); d.polygon([(x-r,y),(x,y-r),(x+r,y),(x,y+r)],fill=tint(c,a))
@lru_cache(None)
def font(px,b=False):
 return ImageFont.truetype(str(A/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),px)
def tx(d,xy,s,px=10,c=IVORY,b=False,an=None):
 d.text(xy,s,font=font(px,b),fill=c,anchor=an)
@lru_cache(None)
def asset(f):
 return Image.open(A/f).convert('RGBA')
def loc(s,opp):
 i,j=ord(s[0])-97,8-int(s[1])
 if opp:i,j=7-i,7-j
 return X+i*T,Y+j*T

def icon(n,kind='ghost'):
 i=lay((32,32));d=ImageDraw.Draw(i)
 if kind=='ghost':
  box(d,0,0,31,31,'#241c39','#9a78be',5)
  for q in [(6,5),(25,21),(23,6)]:
   gem(d,*q,1,LILAC)
  d.polygon([(7,12),(11,8),(23,10),(23,24),(18,28),(9,25)],fill='#453060',outline='#9b6ace')
  d.polygon([(10,9),(13,6),(23,8),(25,11),(22,23),(15,25),(10,21)], fill='#292043',outline='#e1c5ff')
  d.polygon([(13,13),(16,11),(21,12),(21,17),(18,19),(15,18),(13,21)],fill='#c6f7eb')
  d.rectangle((16,14,16,15),fill='#604171');d.rectangle((19,14,19,15),fill='#604171')
  d.line([(13,23),(16,24),(21,22)],fill='#897cb5',width=1)
  gem(d,26,12,2,MINT)
 else:
  d.polygon([(5,11),(8,8),(20,10),(20,27),(8,25),(5,22)],fill='#243846',outline='#73a6c0')
  d.polygon([(10,7),(13,4),(26,6),(28,9),(27,24),(13,25),(10,22)],fill='#223b57',outline='#d4f1ff')
  d.line([(15,14),(23,14)],fill='#d7f7ff',width=3);d.line([(19,10),(19,18)],fill='#d7f7ff',width=3)
  gem(d,6,7,2,BLUE);gem(d,27,26,2,MINT)
 return i.resize((n,n),Image.Resampling.NEAREST)

@lru_cache(None)
def face(k):
 if k=='enhance':return asset('cards/enhance.png')
 if k=='back':return asset('cards/back.png')
 group={'ghost':'special','draw':'support','cleanse':'support','weaken':'debuff'}[k]
 i=asset(f'cards/frame-{group}.png').copy()
 if i.size!=(100,140): i=i.resize((100,140),Image.Resampling.NEAREST)
 d=ImageDraw.Draw(i)
 tx(d,(50,13),NAMES[k],11,IVORY,True,'ma')
 if k in ('ghost','draw'): im=icon(60,k)
 else: im=asset(f'icons/{k}.png').resize((54,54),Image.Resampling.NEAREST)
 fit(i,im,(100-im.width)/2,31)
 if k in ('ghost','draw'):
  tx(d,(50,109),'ĐÁNH LẠC HƯỚNG' if k=='ghost' else 'TIẾP TẾ',7,MUTED,True,'mm')
 return i
def card(im,k,x,y,w,angle=0,alpha=1,fold=1):
 card=face(k).resize((max(1,round(w*fold)),round(w*1.4)),Image.Resampling.NEAREST)
 if angle:card=card.rotate(angle,Image.Resampling.NEAREST,expand=True)
 card=fade(card,alpha)
 fit(im,card,x-card.width/2,y-card.height/2)

@lru_cache(None)
def board(opp):
 im=Image.new('RGBA',(W,H),BG)
 d=ImageDraw.Draw(im)
 fit(im,asset('board/frame.png'),0,Y-20)
 for s in (f'{f}{r}' for f in 'abcdefgh' for r in range(1,9)):
  x,y=loc(s,opp); dark=((x-X)//T+(y-Y)//T)%2
  fit(im,asset('board/'+('dark' if dark else 'light')+'.png'),x,y)
  c='#deddeb' if dark else '#34303e'
  if s[0]==('h' if opp else 'a'):tx(d,(x+2,y+2),s[1],8,c,True)
  if s[1]==('8' if opp else '1'):tx(d,(x+33,y+26),s[0],8,c,True)
 for s,k in PIECES.items():
  x,y=loc(s,opp);fit(im,asset('pieces/'+k+'.png'),x,y)
 return im

def header(im,k,f,opp):
 d=ImageDraw.Draw(im)
 tx(d,(15,8),'WEIRDCHESS  /  HOẠT ẢNH ĐÁNH BÀI',9,'#d8b87c',True)
 tx(d,(14,24),'Phe Trắng đánh bài' if opp else 'Thẻ Ma',23,IVORY,True)
 tx(d,(15,55),'GÓC NHÌN ĐEN' if opp else 'GÓC NHÌN TRẮNG',10,BLUE if opp else LILAC,True)
 box(d,259,43,85,22,'#292438','#59446f',4)
 tx(d,(301,54),'25 FPS',9,MUTED,True,'mm')

def eligible(im,k,f):
 d=ImageDraw.Draw(im)
 box(d,14,446,332,89,'#272235','#5f4d75')
 tx(d,(25,454),'CHỌN LÁ GIẢ',9,LILAC,True)
 for ii,dest in enumerate(BRANCHES):
  xx=23+158*ii; hit=dest==k and f>=10
  c=(GOLD if ii==0 else BLUE)
  box(d,xx,474,151,49,'#31283d' if hit else '#201d31',c if hit else '#4e435d',5)
  fit(im,icon(20,'draw') if ii else asset('icons/enhance.png').resize((20,20),Image.Resampling.NEAREST),xx+9,489)
  tx(d,(xx+35,482),NAMES[dest],10,c if hit else IVORY,True)
  tx(d,(xx+35,499),'Tăng lợi ích' if ii==0 else 'Nhóm thêm bài',8,MUTED)
  if hit: gem(d,xx+137,489,2,c)

def lower(im,k,f,opp,energy_start=0,hidden_name='ghost'):
 d=ImageDraw.Draw(im); c=GOLD if k=='enhance' else BLUE
 if not opp and f<LAUNCH:eligible(im,k,f)
 else:
  box(d,14,446,332,89,'#272335','#5b4c70')
  label='LÁ PHE TRẮNG ĐÁNH' if opp else 'LÁ NGỤY TRANG'
  tx(d,(25,454),label,9,MUTED,True)
  if not opp and f>=33:
   box(d,282,452,52,21,'#3b2854','#b898da',4)
   tx(d,(308,463),'GIẢ',10,'#efdcff',True,'mm')
  if (opp and f>=LAUNCH) or (not opp and f>=34):
   card(im,k,42,501,25)
   tx(d,(65,488),NAMES[k],13,c,True)
   if not opp:tx(d,(66,508),'Không áp hiệu ứng của lá giả',9,MUTED)
   else:tx(d,(66,509),'Phe Trắng',9,MUTED)
  else:
   tx(d,(180,494),'Đang chờ Phe Trắng…' if opp else 'Đang tung lá…',11,MUTED,True,'mm')
 box(d,14,545,332,92,'#201e2c','#51435d')
 tx(d,(24,552),'TAY BÀI ĐỐI PHƯƠNG' if opp else 'THÔNG TIN PHE MÌNH',8,MUTED,True)
 if opp:
  tx(d,(180,596),'Không hiện tay bài của đối phương',11,MUTED,False,'mm')
  return
 card(im,'cleanse',64,602,35,-7)
 if f<LAUNCH:card(im,hidden_name,138,599,38,0)
 card(im,'weaken',208,602,35,7)
 box(d,254,572,78,53,'#262638','#5d6c76')
 tx(d,(293,582),'NĂNG LƯỢNG',8,MUTED,True,'mm')
 q=energy_start+(int(f>=58)+int(f>=63))
 for a in range(3):
  gem(d,279+a*14,596,4,MINT if a<q else '#46465b')
 tx(d,(293,611),f'{q}/3',10,MINT if q else MUTED,True,'mm')
 if 54<=f<82:
  g=lay();e=ImageDraw.Draw(g)
  q=sm(54,60,f)*(1-sm(75,82,f))
  xx,yy=310,572-5*sm(61,77,f)
  box(e,xx-14,yy-11,28,16,tint('#293e3b',q),tint(MINT,q),4)
  tx(e,(xx,yy-3),'+2',9,tint(MINT,q),True,'mm')
  fit(im,g,0,0)

def path(f,opp):
 if opp:
  # Same public center; opponent's flight originates from the caster's far edge.
  pts=((182,96),(204,115),(223,171),(180,253))
 else: pts=((138,599),(95,516),(243,391),(180,253))
 u=max(0,min(1,(f-LAUNCH)/(HIT-LAUNCH)))
 t=u*u*(3-2*u)
 def at(i):
  a,b,c,d=(v[i] for v in pts)
  return a*(1-t)**3+b*3*(1-t)**2*t+c*3*(1-t)*t*t+d*t*t*t
 return at(0),at(1),u
def burst(im,k,f,opp,hidden_name='ghost'):
 c=GOLD if k=='enhance' else BLUE
 if f<LAUNCH or f>=CLEAR:return
 g=lay();d=ImageDraw.Draw(g)
 x,y,u=path(f,opp)
 # Generic type-colored cast trail, stable before arrival and short-lived afterward.
 if f<HIT:
  for j in range(1,8):
   old=f-j
   if old<LAUNCH:continue
   ax,ay,_=path(old,opp);bx,by,_=path(old+1,opp)
   ld(d,[(ax,ay),(bx,by)],c,(1-j/8)*.66,9-j)
   if j in (3,5,7):gem(d,ax+(-1)**j*(7+j*1.2),ay+2,1,c,(1-j/8)*.9)
 if f>=HIT:
  u2=sm(HIT,HIT+15,f); a=1-u2; xx,yy=180,258
  r=19+45*u2
  # Open opposed arcs avoid implying that a square or an area is targeted.
  d.arc((xx-r,yy-r*.48,xx+r,yy+r*.48),35,142,fill=tint(c,.96*a),width=2)
  d.arc((xx-r,yy-r*.48,xx+r,yy+r*.48),215,322,fill=tint(c,.8*a),width=2)
  for i in range(15):
   p=2*pi*i/15+.2;r1=16+40*u2+(i%4)*3
   gx=xx+cos(p)*r1;gy=yy+sin(p)*r1*.60-5*u2
   gem(d,gx,gy,2 if i%4==0 else 1,c,a)
 fit(im,g,0,0)
 sz=39+28*sm(LAUNCH,HIT-6,f)-8*sm(HIT+1,CLEAR,f)
 aa=1-sm(HIT+7,CLEAR,f)
 a=13*sin(pi*u)-18*sin(2*pi*u); fold=1
 kind=k
 if not opp and f<34:
  kind=hidden_name if f<30 else k
  fold=max(.15,abs(f-30)/4)
  fold=min(1,fold)
  # Face substitution is a private violet card-local ripple, never in the projected view.
  if f>26:
   private=lay();h=ImageDraw.Draw(private);v=1-abs(f-30)/5
   h.arc((x-36,y-46,x+36,y+46),-45,157,fill=tint(LILAC,max(0,v)),width=2)
   h.arc((x-31,y-40,x+31,y+40),138,307,fill=tint(MINT,max(0,v)*.70),width=1)
   for j in range(8):
    a=j*pi/4; r=29+(1-max(0,v))*11
    xb=x+cos(a)*r; yb=y+sin(a)*(r+6)
    gem(h,xb,yb,2 if j%2==0 else 1,LILAC,max(0,v))
    if j%2==0: ld(h,[(xb-4*cos(a),yb-4*sin(a)),(xb-7*cos(a),yb-7*sin(a))],MINT,max(0,v)*.8)
   fit(im,private,0,0)
 card(im,kind,x,y,sz,a,aa,fold)

def charge(im,f,opp):
 if opp or not 49<=f<66:return
 g=lay();d=ImageDraw.Draw(g)
 for k,start in enumerate((49,54)):
  if f<start:continue
  for j in range(5):
   t=sm(start,start+9,f-j)
   if t==0 or t==1:continue
   x=183+(98+14*k-183)*t+43*sin(pi*t)
   y=278+(597-278)*t-24*sin(pi*t)
   gem(d,x,y,2 if j==0 else 1,MINT,(1-j/5)*.92)
 fit(im,g,0,0)

def render(k,f,opp,energy_start=0,hidden_name='ghost'):
 im=board(opp).copy()
 header(im,k,f,opp); lower(im,k,f,opp,energy_start,hidden_name)
 d=ImageDraw.Draw(im)
 tx(d,(15,652),'PHÍA ĐEN · GÓC NHÌN ĐỐI THỦ' if opp else 'PHÍA TRẮNG · GÓC NHÌN NGƯỜI DÙNG',8,BLUE if opp else LILAC,True)
 tx(d,(15,666),'Bản mẫu hoạt ảnh, chưa tích hợp vào game.',8,MUTED)
 charge(im,f,opp);burst(im,k,f,opp,hidden_name)
 return im.convert('RGB')

def verify(path):
 # Mutate both owner-only inputs; opponent projection must not change before/during/after cast.
 public=0; board_checks=0
 for k in BRANCHES:
  for f in range(N):
   p=render(k,f,True)
   assert ImageChops.difference(p,render(k,f,True,1,'weaken')).getbbox() is None
   public+=1
   for opp in (False,True):
    ref=board(opp).convert('RGB').crop((X,Y,X+320,Y+320))
    if f<LAUNCH or f>=CLEAR:
     assert ImageChops.difference(ref,render(k,f,opp).crop((X,Y,X+320,Y+320))).getbbox() is None
     board_checks+=1
 ds=[]
 with Image.open(path) as im:
  assert im.size==(W,H)
  for j in range(im.n_frames):
   im.seek(j); ds.append(im.info['duration'])
 assert sum(ds)==4*N*40 and all(d>=40 and d%40==0 for d in ds)
 return dict(size=[W,H],fps=25,samples=4*N,encoded_frames=len(ds),duration_ms=sum(ds),
    opponent_noninterference=public,board_unchanged_outside_cast=board_checks,
    energy_fixture=[0,1,2],selected_illustrations=['Tăng Cường','Thêm Thẻ (minh họa nhóm)'],
    sha256=sha256(path.read_bytes()).hexdigest(),bytes=path.stat().st_size,scope='Offline VFX only')

if __name__=='__main__':
 frames=[render(k,f,opp) for k in BRANCHES for opp in (False,True) for f in range(N)]
 # 1 common adaptive palette across the entire clip to avoid palette-flicker in static chess sprites.
 thumb=Image.new('RGB',(W*6,H*2))
 for j,f in enumerate((0,15,36,57,70,103,116,145,184,229,275,348)):
  thumb.paste(frames[f],(W*(j%6),H*(j//6)))
 pal=thumb.quantize(colors=256,method=0,dither=Image.Dither.NONE)
 frames=[i.quantize(palette=pal,dither=Image.Dither.NONE) for i in frames]
 fn=O/'WeirdChess-The-Ma-V1.gif'
 frames[0].save(fn,save_all=True,append_images=frames[1:],duration=40,loop=0,disposal=1,optimize=False)
 p=Image.new('RGB',(W*2,H*2))
 for j,(k,opp) in enumerate((('enhance',False),('enhance',True),('draw',False),('draw',True))):
  p.paste(render(k,64,opp),(W*(j%2),H*(j//2)))
 p.save(O/'proof.png')
 icon(32).save(O/'the-ma-icon-32.png');icon(16).save(O/'the-ma-icon-nho-16.png')
 face('ghost').save(O/'the-ma-card-preview.png')
 v=verify(fn)
 (O/'verify.json').write_text(json.dumps(v,indent=2,ensure_ascii=False)+'\n')
 print(json.dumps(v,ensure_ascii=False))
