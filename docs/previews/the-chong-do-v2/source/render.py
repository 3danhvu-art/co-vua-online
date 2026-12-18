"""Offline VFX only, stages are storyboard events, not a turn simulator."""
from pathlib import Path
from functools import lru_cache
from hashlib import sha256
from math import sin,cos,pi
from PIL import Image,ImageDraw,ImageFont,ImageChops
import sys,json
P=Path(__file__).resolve().parent; A=P/'assets'
O=Path(sys.argv[1]) if len(sys.argv)>1 else P.parent
O.mkdir(exist_ok=True,parents=True)
W,H=360,660; BX,BY,T=20,93,40
BG='#19191c'; WHITE='#fff3e3'; MUTED='#c8beb4'
LIGHT='#ffedcf'; CLAY='#d19b75'; COPPER='#a75c42'; CHAR='#403438'; STONE='#a59185'; ICE='#8ee3ff'; RED='#ffa78e'; MINT='#a3ebc8'
BASE={'h8':'bk','g7':'bp','c6':'bn','f5':'bp','b1':'wk','a2':'wp','c4':'wr','e5':'wn','d3':'wp'}
TARGET='e5'; LAUNCH=10; EQUIP=28; FIRST=54; SECOND=93; TOTAL=(131,96)

def lay(size=(W,H)):return Image.new('RGBA',size)
def put(im,x,xy):im.alpha_composite(x,tuple(round(v) for v in xy))
def cl(x):return min(1,max(0,x))
def ease(a,b,x):u=cl((x-a)/(b-a));return u*u*(3-2*u)
def r(c,a=1):return tuple(int(c[j:j+2],16) for j in (1,3,5))+(round(255*cl(a)),)
def fade(im,a=1):
 if a>=1:return im
 im=im.copy();im.putalpha(im.getchannel('A').point(lambda v:round(v*cl(a))));return im
def line(d,pts,c,a=1,w=1):d.line([(round(x),round(y)) for x,y in pts],fill=r(c,a),width=w)
def gem(d,x,y,z,c,a=1):
 x,y=round(x),round(y);d.polygon([(x-z,y),(x,y-z),(x+z,y),(x,y+z)],fill=r(c,a))
def box(d,x,y,w,h,c='#292529',e='#63514a',n=5):
 d.polygon([(x+n,y),(x+w-n,y),(x+w,y+n),(x+w,y+h-n),(x+w-n,y+h),(x+n,y+h),(x,y+h-n),(x,y+n)], fill=c,outline=e)
@lru_cache(None)
def font(px,b=False):return ImageFont.truetype(str(A/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),px)
def tx(d,xy,s,px=10,c=WHITE,b=False,an=None):d.text(xy,s,fill=c,font=font(px,b),anchor=an)
@lru_cache(None)
def art(f):return Image.open(A/f).convert('RGBA')
def xy(s):return BX+(ord(s[0])-97)*T,BY+(8-int(s[1]))*T
x0,y0=xy(TARGET); CX,CY=x0+20,y0+20

def slab(d,pts,a=1,shift=(0,0),cold=0):
 pts=[(round(x+shift[0]),round(y+shift[1])) for x,y in pts]
 d.polygon([(x+1,y+1) for x,y in pts],fill=r('#252327',a*.90))
 d.polygon(pts,fill=r('#ddc6ad',a),outline=r(CHAR,a))
 # Hard pixel face with a baked copper seam: no bloom, nothing floats in idle.
 line(d,[pts[0],pts[1],pts[2]],LIGHT,a)
 line(d,[pts[3],pts[4],pts[0]],COPPER,a,2)
 if cold:
  line(d,[pts[1],pts[2],pts[3]],'#daf7ff',a*cold)

def icon(n):
 im=lay((32,32));d=ImageDraw.Draw(im)
 box(d,0,0,31,31,'#2b2426','#96705a',5)
 slab(d,[(8,10),(12,7),(22,7),(26,13),(9,16)])
 slab(d,[(12,16),(21,14),(27,16),(25,22),(14,24)])
 slab(d,[(7,20),(12,18),(13,23),(10,27),(6,25)])
 d.point((24,7),fill=CLAY)
 return im.resize((n,n),Image.Resampling.NEAREST)

@lru_cache(None)
def cardface(k):
 im=art('cards/frame-support.png' if k=='defense' else 'cards/frame-debuff.png').copy()
 if im.size!=(100,140):im=im.resize((100,140),Image.Resampling.NEAREST)
 d=ImageDraw.Draw(im)
 tx(d,(50,12),'CHỐNG ĐỠ' if k=='defense' else 'SUY GIẢM',11,WHITE,True,'ma')
 put(im,icon(57) if k=='defense' else art('icons/weaken.png').resize((48,48),Image.Resampling.NEAREST),(21,30))
 if k=='defense':tx(d,(50,110),'1 LẦN BẢO HỘ',7,MUTED,True,'mm')
 return im
def card(im,k,x,y,w,angle=0,a=1):
 q=cardface(k).resize((w,round(w*1.4)),Image.Resampling.NEAREST)
 if angle:q=q.rotate(angle,Image.Resampling.NEAREST,expand=True)
 put(im,fade(q,a),(x-q.width/2,y-q.height/2))

@lru_cache(None)
def board_bg():
 im=Image.new('RGBA',(W,H),BG);d=ImageDraw.Draw(im)
 put(im,art('board/frame.png'),(0,BY-20))
 for i in range(8):
  for j in range(8):
   x,y=BX+i*T,BY+j*T; dark=(i+j)%2
   put(im,art('board/dark.png' if dark else 'board/light.png'),(x,y))
   c='#deddeb' if dark else '#34303e'
   if i==0:tx(d,(x+2,y+2),str(8-j),8,c,True)
   if j==7:tx(d,(x+33,y+26),'abcdefgh'[i],8,c,True)
 return im
def sprite(im,k,x,y,a=1):put(im,fade(art('pieces/'+k+'.png'),a),(x,y))

# Three asymmetrical porcelain facets, two behind the bearer and one on the lower front.
PLATES=(
 ((6,-1),(11,-6),(17,-6),(18,1),(11,5)),
 ((-14,7),(-8,5),(-4,8),(-6,13),(-15,13)),
 ((4,6),(9,2),(17,2),(17,8),(10,13)),
)
def plate(im,j,f,a=1,closure=0):
 g=lay();d=ImageDraw.Draw(g);u=ease(EQUIP+j*2-2,EQUIP+j*2+5,f)
 side=(-1 if j==1 else 1)
 ox=side*8*(1-u)+(1 if j!=1 else -1)*closure
 oy=(5 if j else -6)*(1-u)-(2 if j==0 else 1)*closure
 slab(d,[(CX+x,CY+y) for x,y in PLATES[j]],a*u,(ox,oy),closure)
 put(im,g,(0,0))
def mark(im,a):
 d=ImageDraw.Draw(im)
 box(d,x0+26,y0+2,12,12,r('#392b24',.97*a),r(CLAY,a),2)
 tx(d,(x0+32,y0+8),'1',8,r(LIGHT,a),True,'mm')
def brackets(im,f,a):
 g=lay();d=ImageDraw.Draw(g)
 for sx,sy in ((-1,-1),(1,-1),(-1,1),(1,1)):
  x=CX+sx*17;y=CY+sy*17
  line(d,[(x-sx*5,y),(x,y),(x,y-sy*5)],LIGHT,a)
 put(im,g,(0,0))

def cast(im,f):
 if not LAUNCH<=f<EQUIP+12:return
 def path(j):
  u=ease(LAUNCH,EQUIP,j)
  return (125+(CX-125)*u+29*sin(pi*u),577+(CY+5-577)*u)
 x,y=path(f); a=1-ease(EQUIP-5,EQUIP+2,f); dimg=lay();d=ImageDraw.Draw(dimg)
 if f<EQUIP:
  for j in range(1,7):
   if f-j<LAUNCH:continue
   ax,ay=path(f-j);bx,by=path(f-j+1)
   line(d,[(ax,ay),(bx,by)],COPPER,a*(7-j)/7,7-j)
   if j%2==1:
    ld=(ax+3*j/2,ay+3)
    gem(d,*ld,1,LIGHT,a*(7-j)/7)
  put(im,dimg,(0,0))
  card(im,'defense',x,y,round(35-15*ease(EQUIP-5,EQUIP,f)),12*sin((f-LAUNCH)*.24),a)
 else:
  for j,(dx,dy) in enumerate(((15,-5),(-13,13),(15,13))):
   tr=ease(EQUIP+j*2,EQUIP+j*2+8,f)
   if tr<=0 or tr>=1:continue
   for k in range(3):
    gem(d,CX+dx+(3+k*3)*tr*(1 if dx>0 else -1),CY+dy+(2+k*2)*tr,1,LIGHT,(1-tr)*.9)
  put(im,dimg,(0,0))

def ice(im,f,start,blocked):
 if not start-11<=f<start+23:return
 g=lay();d=ImageDraw.Draw(g);u=ease(start-11,start,f)
 if f<start+2:
  q=1-ease(start-1,start+2,f)
  for j in range(8):
   n=5+j%3; sx=45+4*j;sy=-26-3*j
   x=CX+(12 if blocked else 3)+sx*(1-u)+j%3*2;y=CY-6+sy*(1-u)+j%5*3
   line(d,[(x,y),(x+n,y-4)],ICE,.85*q,2)
   if j%2==0:gem(d,x-2,y+1,1,'#d5faff',q)
 if f>=start:
  t=ease(start,start+17,f); q=1-t
  if blocked:
   # Crisp same-side closure, then cracked plates fall into tiny chips; nothing fires back.
   z=cl((f-start)/6)
   if z<1:
    slab(d,[(CX+5,CY-3),(CX+9,CY-8),(CX+16,CY-7),(CX+18,CY),(CX+11,CY+7)],1-z*.65,(z*2,z*2),1-z)
    line(d,[(CX+13,CY-7),(CX+12,CY-3),(CX+15,CY-2),(CX+10,CY+1),(CX+12,CY+4),(CX+10,CY+6)],CHAR,1-z*.4)
    line(d,[(CX+13,CY-6),(CX+13,CY-3),(CX+15,CY-3)],LIGHT,1-z)
    if f<start+4:
     gem(d,CX+16,CY-4,2,'#f0f7f9',1-z)
     line(d,[(CX+17,CY-5),(CX+22,CY-7),(CX+24,CY-7)],'#c1ecff',1-z)
   for j in range(13):
    step=f-start-(j%3)
    if step<1:continue
    u1=min(1,step/(12+j%5))
    if u1>=1:continue
    x=CX+3+j%5*3+(j%4-1.5)*8*u1
    y=CY-2+j%4*2-3*sin(pi*u1)+19*u1*u1
    v=1-ease(.55,1,u1)
    k=2 if j%4==0 else 1
    xx,yy=round(x),round(y)
    d.polygon([(xx-k,yy),(xx,yy-k),(xx+k+1,yy),(xx+1,yy+k)],fill=r(LIGHT if j%3 else CLAY,v))
    if k==2:line(d,[(xx-1,yy+1),(xx+1,yy+2)],COPPER,v)
   # Frost is absorbed at the cut with a small local puff. No reflection trail or debuff.
   for j in range(5):
    x=CX+13+(j-2)*3+t*(j-2)*2;y=CY-4-j%3*3-9*t
    gem(d,x,y,1,ICE,q*.6)
  else:
   for j in range(8):
    a=j*pi/4; x=CX+cos(a)*(6+13*t);y=CY+12+sin(a)*6
    gem(d,x,y,2 if j%2==0 else 1,ICE,q)
 put(im,g,(0,0))

def frost(im,f):
 if f<SECOND:return
 g=lay();d=ImageDraw.Draw(g);a=ease(SECOND,SECOND+7,f)
 for j,(qx,qy,h) in enumerate(((-10,12,10),(-7,14,13),(8,15,10),(12,12,13),(-13,10,7))):
  x,y=CX+qx,CY+qy
  d.polygon([(x-2,y),(x,y-h),(x+3,y-2),(x+2,y+1)],fill=r('#548aa7',.9*a),outline=r(ICE,a))
  line(d,[(x,y-h),(x+1,y-2)],'#c4f6ff',.85*a)
 for j in range(6):
  x=CX+(j-2.5)*5;y=CY+13-((f-SECOND+j*3)%16)*.5
  gem(d,x,y,1,ICE,.65*a)
 put(im,g,(0,0))

def capture(im,f):
 if not FIRST+5<=f<FIRST+20:return
 g=lay();d=ImageDraw.Draw(g);t=ease(FIRST+5,FIRST+20,f);a=1-t
 # Smoke-dust from normal capture; no ward snap or lilac splinters.
 for j in range(10):
  an=j*(2*pi/10);px=CX+cos(an)*(4+15*t);py=CY+sin(an)*(3+13*t)
  gem(d,px,py,2 if j%3==0 else 1,'#d5c3a6',a)
 put(im,g,(0,0))

def render(f,b):
 im=board_bg().copy();d=ImageDraw.Draw(im)
 isice=b==0
 tx(d,(14,9),'WEIRDCHESS  /  HOẠT ẢNH ĐÁNH BÀI',9,'#d8b87c',True)
 tx(d,(14,24),'Chống Đỡ',25,WHITE,True)
 tx(d,(15,57),'01  /  CHẶN BĂNG LẠNH' if isice else '02  /  KHÔNG CHẶN BỊ ĂN',10,CLAY if isice else RED,True)
 box(d,267,42,76,22,'#2e2626','#785746',4)
 tx(d,(305,53),'25 FPS',9,MUTED,True,'mm')
 a=1-ease(FIRST,FIRST+(2 if isice else 6),f) if f>=EQUIP-2 else 0
 closure=(ease(FIRST-5,FIRST,f) if isice and f<FIRST else 0)
 if a>0:
  for j in (0,1):plate(im,j,f,a,closure)
 if f<EQUIP:brackets(im,f,1-ease(EQUIP-3,EQUIP,f))
 for s,k in BASE.items():
  x,y=xy(s)
  if not isice and s=='c6' and f>=FIRST-6:
   u=ease(FIRST-6,FIRST+5,f); x+=(x0-x)*u;y+=(y0-y)*u-4*sin(pi*u)
  if not isice and s==TARGET:
   if f>=FIRST+6:continue
   sprite(im,k,x,y,1-ease(FIRST+2,FIRST+6,f));continue
  sprite(im,k,x,y)
 if a>0:plate(im,2,f,a,closure)
 if EQUIP+5<=f<FIRST:mark(im,1)
 if isice:
  ice(im,f,FIRST,True);ice(im,f,SECOND,False);frost(im,f)
 else:capture(im,f)
 cast(im,f)
 d=ImageDraw.Draw(im)
 if f<EQUIP:
  tag,big,s1,s2,accent='MỤC TIÊU','MÃ TRẮNG · E5','Chọn đúng một quân để nhận bảo hộ.','Không gỡ trạng thái đã có.',LIGHT
 elif f<FIRST:
  tag,big,s1,s2,accent='BẢO HỘ','1 LẦN ĐỠ','Mảnh gốm lắp sát thân Mã Trắng.','Số 1 là số lần đỡ, không phải số lượt.',LIGHT
 elif isice and f<SECOND-7:
  tag,big,s1,s2,accent='ĐÃ CHẶN','CHẶN BĂNG LẠNH','Mảnh gốm khép đón luồng lạnh rồi vỡ.','Mã không nhận Băng Lạnh từ lần này.',MINT
 elif isice:
  tag,big,s1,s2,accent='ĐÃ DÙNG','LẦN HAI KHÔNG CHẶN','Không còn bảo hộ; băng bám chân.','Đây là một lần tác động mới.',ICE
 else:
  tag,big,s1,s2,accent='KHÔNG CHẶN','MÃ ĐEN ĂN MÃ TRẮNG','Dấu bảo hộ biến mất cùng quân bị ăn.','Không phát hiệu ứng đỡ đòn khi bị ăn.',RED
 box(d,14,447,332,75,'#2b2727','#5d4c45')
 fit_icon=icon(29);put(im,fit_icon,(25,466))
 tx(d,(65,457),tag,9,accent,True)
 tx(d,(65,477),big,15,WHITE,True)
 small='1' if EQUIP<=f<FIRST else ('0' if isice and f>=FIRST else '·')
 box(d,285,462,47,43,'#362b28','#89624e',5)
 tx(d,(308,474),small,16,accent,True,'mm')
 tx(d,(308,495),'LẦN ĐỠ',7,MUTED,True,'mm')
 box(d,14,534,332,97,'#252225','#4e4447')
 if f<LAUNCH:card(im,'defense',125,577,35,-4)
 card(im,'debuff',53,580,28,-8)
 tx(d,(163,549),s1,9,WHITE,True)
 tx(d,(163,568),s2,8,MUTED)
 if isice and FIRST<=f<SECOND-7:
  tx(d,(163,594),'Chỉ lần tác động này bị chặn.',8,MINT,True)
 if not isice and f>=FIRST:
  tx(d,(163,594),'Không chặn chiêu gây chết trực tiếp.',8,RED,True)
 tx(d,(15,642),'MẪU VFX OFFLINE  /  KHÔNG ĐỔI LUẬT',8,MUTED,True)
 return im.convert('RGB')

if __name__=='__main__':
 fs=[render(f,b) for b,n in enumerate(TOTAL) for f in range(n)]
 samples=[(0,12),(0,32),(0,47),(0,54),(0,58),(0,73),(0,103),(1,46),(1,57),(1,71)]
 pal=Image.new('RGB',(W*5,H*2)); proof=Image.new('RGB',(W*3,H*2))
 for j,(b,f) in enumerate(samples):pal.paste(render(f,b),(W*(j%5),H*(j//5)))
 for j,(b,f) in enumerate([(0,47),(0,57),(0,110),(1,47),(1,56),(1,80)]):proof.paste(render(f,b),(W*(j%3),H*(j//3)))
 pal=pal.quantize(colors=256,method=0,dither=Image.Dither.NONE)
 fs=[f.quantize(palette=pal,dither=Image.Dither.NONE) for f in fs]
 fn=O/'WeirdChess-The-Chong-Do-V2.gif'
 fs[0].save(fn,save_all=True,append_images=fs[1:],duration=40,loop=0,disposal=1,optimize=False)
 proof.save(O/'proof.png')
 contrast=Image.new('RGB',(384,228),'#1d1b20');dd=ImageDraw.Draw(contrast)
 tx(dd,(16,12),'CHỐNG ĐỠ V2  /  BỌC GỐM',14,WHITE,True)
 tx(dd,(16,34),'Cùng một lớp mảnh gốm trên quân và nền khác nhau',9,MUTED)
 for j,(k,tile,label) in enumerate((('wn','dark','Mã trắng / ô tối'),('wn','light','Mã trắng / ô sáng'),('bn','dark','Mã đen / ô tối'),('bn','light','Mã đen / ô sáng'))):
  p1=lay()
  put(p1,art('board/'+tile+'.png'),(x0,y0))
  for z in (0,1):plate(p1,z,45)
  sprite(p1,k,x0,y0);plate(p1,2,45);mark(p1,1)
  crop=p1.crop((x0,y0,x0+T,y0+T)).convert('RGB')
  xx=16+j*91
  contrast.paste(crop.resize((80,80),Image.Resampling.NEAREST),(xx,59))
  contrast.paste(crop,(xx+20,151))
  tx(dd,(xx+40,209),label,8,MUTED,True,'mm')
 contrast.save(O/'proof-contrast.png')
 icon(32).save(O/'the-chong-do-icon-32.png');icon(16).save(O/'the-chong-do-icon-nho-16.png')
 cardface('defense').save(O/'the-chong-do-card-preview.png')
 with Image.open(fn) as im:
  ds=[]
  assert im.size==(W,H)
  for j in range(im.n_frames):im.seek(j);ds.append(im.info['duration'])
 assert sum(ds)==40*sum(TOTAL) and all(v%40==0 and v>=40 for v in ds)
 # No accidental cold grip on the bearer after a successful block; second hit differs in target square.
 crop=(x0,y0,x0+T,y0+T)
 def target(f,b=0):return render(f,b).crop(crop)
 assert ImageChops.difference(target(78),target(81)).getbbox() is None
 assert ImageChops.difference(target(81),target(118)).getbbox() is not None
 assert ImageChops.difference(target(78),target(78,1)).getbbox() is not None
 v=dict(size=[W,H],fps=25,samples=sum(TOTAL),encoded_frames=len(ds),duration_ms=sum(ds),branches=['first cold blocked, second cold applies','ordinary capture bypass'],target='white knight e5',capture='c6xe5',sha256=sha256(fn.read_bytes()).hexdigest(),bytes=fn.stat().st_size,scope='Offline VFX only')
 (O/'verify.json').write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps(v,ensure_ascii=False))
