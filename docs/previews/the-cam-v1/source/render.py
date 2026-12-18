"""Offline, two-view Thẻ Cấm hand-lock VFX; no turn or card engine."""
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
W,H=360,651; X,Y,T=20,84,40
BG='#181724'; IVORY='#fff1df'; MUTED='#ccc1d0'; EDGE='#50465f'
CORAL='#ffae83'; PALE='#ffe2b5'; IRON='#5d424d'; MINT='#aeeccf'; BLUE='#a9d6f3'
N=164; LOCK=31
BASE={'h8':'bk','g7':'bp','c6':'bn','f5':'bp','b1':'wk','a2':'wp','c4':'wr','g3':'wn','e4':'wp'}
MOVES=[(58,69,'c6','b4','b'),(76,87,'c4','c5','w'),(95,106,'f5','f4','b'),(113,124,'c5','c7','w'),(132,143,'b4','d3','b')]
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


def lockglyph(im,x,y,n,open_=0,alpha=1):
 # Beveled bronze shackle, split keyway and a handplate shape.
 i=lay((32,36));d=ImageDraw.Draw(i)
 d.polygon([(7,14),(9,6),(13,2),(21,2),(25,7),(25,16),(20,16),
            (20,9),(18,7),(14,7),(12,10),(12,16),(7,16)],
           fill='#542d3e',outline='#1f1928')
 d.line([(8,12),(10,6),(13,4),(21,4),(24,8),(24,14)],fill=CORAL,width=2)
 d.line([(11,12),(12,8),(14,6),(19,6)],fill=PALE,width=1)
 if open_:
  i=i.rotate(-22*open_,Image.Resampling.NEAREST,center=(9,16))
 d=ImageDraw.Draw(i)
 d.polygon([(6,15),(25,15),(28,18),(28,29),(24,33),(8,33),(4,29),(4,19)],
    fill='#312435',outline='#201726')
 d.polygon([(8,16),(24,16),(26,19),(26,28),(23,31),(9,31),(6,28),(6,19)],
    fill='#b4675b',outline='#e9a57d')
 d.polygon([(9,18),(23,18),(24,20),(23,27),(20,29),(11,29),(8,26),(8,20)],fill='#704253')
 d.line([(7,20),(7,19),(9,17),(23,17)],fill=PALE,width=1)
 d.polygon([(14,20),(18,20),(20,22),(18,25),(18,27),(14,27),(14,25),(12,22)],fill='#211b29')
 d.point((11,25),fill=CORAL);d.point((22,25),fill=CORAL);d.point((10,21),fill='#af6d69')
 i=i.resize((n,round(n*36/32)),Image.Resampling.NEAREST)
 fit(im,fade(i,alpha),x-i.width/2,y-i.height/2)

def ic(n):
 i=lay((32,32));d=ImageDraw.Draw(i)
 box(d,0,0,31,31,'#271e32','#9c6a68',5)
 d.polygon([(4,8),(7,5),(15,7),(15,24),(5,25),(4,21)],fill='#3f3146',outline='#a8756f')
 d.polygon([(10,7),(13,5),(24,7),(27,10),(25,25),(14,27),(10,23)],fill='#4b3445',outline='#e0ad91')
 lockglyph(i,18,16,19)
 if n==16:
  # Enforce readably separate keyhole and loop at runtime size.
  i=i.resize((16,16),Image.Resampling.NEAREST);d=ImageDraw.Draw(i)
  d.point((9,11),fill='#2b1f2a');d.point((10,6),fill='#302333')
  return i
 return i

@lru_cache(None)
def face(k):
 if k=='back':return asset('cards/back.png')
 group='debuff' if k in ('ban','weaken') else 'support'
 im=asset(f'cards/frame-{group}.png').convert('RGBA').copy()
 if im.size!=(100,140): im=im.resize((100,140),Image.Resampling.NEAREST)
 d=ImageDraw.Draw(im)
 label={'ban':'THẺ CẤM','weaken':'SUY GIẢM','cleanse':'THANH TẨY'}[k]
 tx(d,(50,13),label,11,IVORY,True,'ma')
 g=ic(32) if k=='ban' else asset(f'icons/{k}.png')
 g=g.resize((52,52),Image.Resampling.NEAREST)
 fit(im,g,24,33)
 if k=='ban':
  tx(d,(50,107),'KHÓA TAY BÀI',8,PALE,True,'mm')
  tx(d,(50,120),'3 LƯỢT PHE ĐỊCH',7,MUTED,True,'mm')
 return im

def card(im,k,x,y,w,angle=0,a=1,fold=1):
 i=face(k).resize((max(1,round(w*fold)),round(w*1.4)),Image.Resampling.NEAREST)
 if angle:i=i.rotate(angle,Image.Resampling.NEAREST,expand=True)
 fit(im,fade(i,a),x-i.width/2,y-i.height/2)

@lru_cache(None)
def board(opp):
 im=Image.new('RGBA',(W,H),BG); d=ImageDraw.Draw(im)
 fit(im,asset('board/frame.png'),0,Y-20)
 for f in 'abcdefgh':
  for r in range(1,9):
   s=f+str(r);x,y=loc(s,opp);dark=((x-X)//T+(y-Y)//T)%2
   fit(im,asset('board/'+('dark' if dark else 'light')+'.png'),x,y)
   c='#dddde8' if dark else '#302c3a'
   if f==('h' if opp else 'a'): tx(d,(x+2,y+2),str(r),8,c,True)
   if r==(8 if opp else 1):tx(d,(x+33,y+26),f,8,c,True)
 return im

def pieces(f):
 p=BASE.copy(); slide=None
 for a,b,u,v,_ in MOVES:
  if f<a:break
  if f>=b:p[v]=p.pop(u)
  else:
   slide=(u,v,p.pop(u),sm(a,b,f));break
 return p,slide

def gameboard(im,opp,f):
 p,m=pieces(f)
 for s,k in p.items():
  x,y=loc(s,opp);fit(im,asset('pieces/'+k+'.png'),x,y)
 if m:
  u,v,k,t=m;ax,ay=loc(u,opp);bx,by=loc(v,opp)
  d=ImageDraw.Draw(im)
  for x,y in [(ax,ay),(bx,by)]:
   d.line([(x+2,y+12),(x+2,y+2),(x+12,y+2)],fill='#d4ad68',width=1)
   d.line([(x+T-3,y+T-13),(x+T-3,y+T-3),(x+T-13,y+T-3)],fill='#d4ad68',width=1)
  fit(im,asset('pieces/'+k+'.png'),ax+(bx-ax)*t,ay+(by-ay)*t)

def left(f):
 return 0 if f<LOCK or f>=143 else (3 if f<69 else 2 if f<106 else 1)

def header(im,opp):
 d=ImageDraw.Draw(im)
 tx(d,(15,7),'WEIRDCHESS  /  HOẠT ẢNH ĐÁNH BÀI',9,'#d8b87c',True)
 tx(d,(15,22),'Thẻ Cấm',24,IVORY,True)
 tx(d,(16,53),'GÓC NHÌN ĐEN · BỊ CẤM' if opp else 'GÓC NHÌN TRẮNG · ĐÁNH THẺ',9,BLUE if opp else CORAL,True)
 box(d,274,37,70,20,'#2d2434','#655066',4); tx(d,(309,47),'25 FPS',8,IVORY,True,'mm')

def hand(im,opp,f,private=('weaken','cleanse','weaken')):
 d=ImageDraw.Draw(im); count=left(f)
 box(d,14,446,332,130,'#242130','#5d4a60',7)
 tx(d,(23,455),'TAY BÀI CỦA BẠN' if opp else 'TAY BÀI PHE ĐEN',9,MUTED,True)
 if count:
  tx(d,(335,459),'KHÓA DÙNG THẺ',8,CORAL,True,'ra')
 elif f>=143:tx(d,(335,459),'ĐÃ MỞ KHÓA',8,MINT,True,'ra')
 for j,x in enumerate((72,135,198)):
  k=private[j] if opp else 'back'
  now=(f-40) if j==1 and opp and 40<=f<56 else -1
  a=1 if count==0 else .49
  dy=0; ang=(j-1)*-7
  if now>=0:
   dy=-13*sin(pi*min(now/11,1));ang+=-7*sin(now*pi/2)*(1-now/16)
  card(im,k,x,512+dy,38,ang,a)
 # Latch rail only on hand; right-side badge preserves identity and hover space.
 if count:
  g=lay();b=ImageDraw.Draw(g)
  p=.28+.72*sm(LOCK,LOCK+4,f)
  flash=1-sm(LOCK,LOCK+8,f)
  b.line([(30,535),(39,545),(221,545),(231,537)],fill=tint('#422a3b',p),width=5)
  b.line([(30,535),(39,545),(221,545),(231,537)],fill=tint('#c57a68',.87*p),width=2)
  b.line([(46,548),(215,548)],fill=tint('#ffa479',.4*p),width=1)
  for k in range(9):
   x=52+k*18
   b.line([(x-2,543),(x,547),(x+4,547),(x+6,543)],fill=tint('#df9f7e',p*.62),width=1)
  for x,sgn in [(31,1),(230,-1)]:
   ld(b,[(x+11*sgn,478),(x,478),(x-4*sgn,483),(x-4*sgn,494)],CORAL,p*.75,2)
   ld(b,[(x+9*sgn,478),(x,478)],PALE,flash,2)
  lockglyph(g,135,544,23,0,p)
  fit(im,g,0,0)
  box(d,241,478,93,78,'#301f2d','#87605e',6)
  # Countdown stays stationary and outside the board and card hit areas.
  lockglyph(im,258,501,16)
  tx(d,(282,484),str(count),26,PALE,True,'ma')
  tx(d,(284,521),'LƯỢT PHE ĐEN',9,MUTED,True,'mm')
  for k in range(3):
   gem(d,272+k*13,538,3,CORAL if k<count else '#534857')
 elif f>=143:
  box(d,241,478,93,78,'#263633','#619782',6)
  lockglyph(im,288,503,20,1,.9)
  tx(d,(288,532),'DÙNG THẺ LẠI',8,MINT,True,'mm')
 else:
  box(d,241,478,93,78,'#282536','#55455e',6)
  tx(d,(287,507),'3 LƯỢT',12,MUTED,True,'mm')
  tx(d,(287,528),'SẮP ÁP DỤNG',8,MUTED,True,'mm')
 tx(d,(24,563),'Đối thủ chỉ thấy mặt lưng.' if not opp else 'Dùng thẻ bị khóa. Đi quân vẫn bình thường.',
  8,MUTED)
 if opp and 42<=f<55:
  g=lay();b=ImageDraw.Draw(g)
  a=1-sm(49,55,f)
  box(b,79,466,112,25,tint('#422b3b',a),tint(CORAL,a),4)
  tx(b,(135,478),'KHÔNG THỂ ĐÁNH',9,tint(PALE,a),True,'mm')
  for j in range(7):
   t=(f-42)/14; w=5+16*t
   i=(j-3)*pi/8
   gem(b,135+cos(i)*w*(1 if j%2==0 else -1),503+sin(i)*w,1,CORAL,a)
  fit(im,g,0,0)

def seal(im,opp,f):
 g=lay();d=ImageDraw.Draw(g)
 # Cast flies alongside the board, then lands on the affected hand instead of in a square.
 if f<LOCK:
  t=sm(7,LOCK,f); start=86 if opp else 411
  at=lambda t:(51-22*sin(pi*t)+84*t**3,start+(516-start)*t)
  if f<7:
   x,y=53,start; card(g,'ban',x,y,33,-8)
  else:
   x,y=at(t)
   for j in range(1,7):
    aa=sm(7,LOCK,f-j)
    if aa<=0:continue
    a=0.62*(1-j/7); ax,ay=at(aa); bx,by=at(sm(7,LOCK,f-j+1))
    ld(d,[(ax,ay),(bx,by)],CORAL,a,9-j)
    if j%2:gem(d,ax+8,ay,1,PALE,a)
   card(g,'ban',x,y,40+5*sin(pi*t),-20*sin(2*pi*t),1-sm(27,LOCK,f)*.24)
 elif LOCK<=f<LOCK+10:
  u=sm(LOCK,LOCK+10,f);a=1-u; x,y=135,536
  r=15+83*u
  # One heavier snap on arrival; parked seal is the small rail lock, not a screen overlay.
  lockglyph(g,x,520,round(40-16*u),0,.94*a)
  for y0,lan in [(524,-1),(539,1)]:
   rr=13+90*u
   ld(d,[(x-rr,y0),(x-rr+6,y0-3*lan),(x-rr+26,y0-3*lan)],PALE,.64*a,1)
   ld(d,[(x+rr,y0),(x+rr-6,y0-3*lan),(x+rr-26,y0-3*lan)],PALE,.64*a,1)
  ld(d,[(x-r,y),(x-r-12,y-5)],CORAL,a,2)
  ld(d,[(x+r,y),(x+r+12,y-5)],CORAL,a,2)
  for j in range(13):
   q=j*1.86; s=12+68*u+j%4*6
   gem(d,x+cos(q)*s,y+sin(q)*(13+u*7)-4*u,2 if j%4==0 else 1,PALE if j%3==0 else CORAL,a)
 elif 143<=f<157:
  u=sm(143,157,f)
  for x,sign in [(135,-1),(135,1)]:
   for j in range(6):
    dx=(15+j*10)*u+(j*4+2)
    ld(d,[(x+sign*dx,545-9*u),(x+sign*(dx+4),545-10*u)],MINT,1-u,1)
 fit(im,g,0,0)

def caption(im,opp,f):
 d=ImageDraw.Draw(im)
 if f<LOCK: a,b='THẺ CẤM ĐÁNH VÀO TAY BÀI','Bàn cờ không bị khóa.'
 elif f<40: a,b='KHÓA TAY BÀI PHE ĐEN','Bộ đếm chỉ giảm sau lượt của phe Đen.'
 elif f<57 and opp: a,b='THỬ ĐÁNH LÁ: BỊ CHẶN','Lá bật về tay; không có hiệu ứng lá.'
 elif 58<=f<69: a,b='MÃ ĐEN VẪN ĐI ĐƯỢC','Nước đi hợp lệ c6-b4.'
 elif 76<=f<88: a,b='XE TRẮNG ĐI · GIỮ NGUYÊN 2','Lượt Trắng không trừ thời gian cấm.'
 elif 95<=f<106: a,b='TỐT ĐEN TIẾN Ô','Không ngăn nước đi của quân.'
 elif 113<=f<126: a,b='XE TRẮNG ĐI · GIỮ NGUYÊN 1','Lượt Trắng không trừ thời gian cấm.'
 elif f>=143: a,b='HẾT CẤM · TAY BÀI MỞ LẠI','Hoàn tất lượt thứ ba của phe Đen.'
 else: a,b='CHỈ KHÓA QUYỀN DÙNG THẺ','Đen vẫn được di chuyển quân bình thường.'
 box(d,14,587,332,51,'#242130','#55455d',6)
 tx(d,(24,595),a,10,PALE if f<143 else MINT,True)
 tx(d,(24,615),b,9,MUTED)
 tx(d,(15,643),'MẪU HOẠT ẢNH OFFLINE',6,'#a69ab0',True)

def render(opp,f,private=('weaken','cleanse','weaken')):
 im=board(opp).copy()
 gameboard(im,opp,f);header(im,opp)
 hand(im,opp,f,private);seal(im,opp,f);caption(im,opp,f)
 return im.convert('RGB')

def verify(gif):
 n=0;protect=0
 for f in range(N):
  assert ImageChops.difference(render(False,f),render(False,f,('cleanse','weaken','cleanse'))).getbbox() is None
  n+=1
  for opp in (False,True):
   if f>=LOCK:
    base=board(opp).copy();gameboard(base,opp,f)
    bbox=(X,Y,X+T*8,Y+T*8)
    assert ImageChops.difference(base.convert('RGB').crop(bbox),render(opp,f).crop(bbox)).getbbox() is None
    protect+=1
 assert [left(f) for f in (31,45,58,69,76,87,95,106,113,124,132,143)]==[3,3,3,2,2,2,2,1,1,1,1,0]
 assert [f for f in range(LOCK+1,N) if left(f)!=left(f-1)]==[b for a,b,u,v,c in MOVES if c=='b']
 with Image.open(gif) as im:
  assert im.size==(W,H)
  ds=[]
  for k in range(im.n_frames):
   im.seek(k);ds.append(im.info['duration'])
 assert sum(ds)==2*N*40 and all(d%40==0 and d>=40 for d in ds)
 return {'size':[W,H],'fps':25,'samples':2*N,'encoded_frames':len(ds),'duration_ms':sum(ds),
 'opponent_private_hand_noninterference_samples':n,'board_no_lock_layer_samples':protect,
 'own_turn_count_only':True,'fixture_moves':[[u,v,c] for a,b,u,v,c in MOVES],
 'sha256':sha256(gif.read_bytes()).hexdigest(),'bytes':gif.stat().st_size,'scope':'Offline VFX, no engine change'}

if __name__=='__main__':
 frames=[render(opp,f) for opp in (False,True) for f in range(N)]
 sample=[frames[q+k*N] for k in range(2) for q in (13,25,32,45,64,80,102,134,148)]
 atlas=Image.new('RGB',(W*6,H*3))
 for j,i in enumerate(sample):atlas.paste(i,(W*(j%6),H*(j//6)))
 palette=atlas.quantize(colors=256,method=0,dither=Image.Dither.NONE)
 frames=[i.quantize(palette=palette,dither=Image.Dither.NONE) for i in frames]
 gif=O/'WeirdChess-The-Cam-V1.gif'; frames[0].save(gif,save_all=True,append_images=frames[1:],duration=40,loop=0,disposal=1,optimize=False)
 s=Image.new('RGB',(W*3,H*2))
 for j,(opp,f) in enumerate([(False,32),(False,81),(False,147),(True,44),(True,64),(True,134)]):
  s.paste(render(opp,f),(W*(j%3),H*(j//3)))
 s.save(O/'proof.png'); ic(32).save(O/'the-cam-icon-32.png'); ic(16).save(O/'the-cam-icon-nho-16.png'); face('ban').save(O/'the-cam-card-preview.png')
 v=verify(gif);(O/'verify.json').write_text(json.dumps(v,indent=2,ensure_ascii=False)+'\n');print(json.dumps(v,ensure_ascii=False))
