"""Offline WeirdChess Cấm Chiếu visual storyboard at native 25 FPS."""
from pathlib import Path
from functools import lru_cache
from math import sin,cos,pi
from hashlib import sha256
from PIL import Image,ImageDraw,ImageFont,ImageColor,ImageChops
import json,sys,random
P=Path(__file__).resolve().parent
A=P/'assets'; O=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else P.parent
O.mkdir(exist_ok=True,parents=True)
C=json.loads((P/'fixture.json').read_text()); F=C['samples']; CAST=C['castAcceptedFrame']; END=C['moves'][-1][0]
W,H=360,688; X,Y,T=20,107,40
GAP=34; FOOT=456; FRAME_RECT=(0,87,360,447); CHIP_RECT=(0,449,360,488)
GOLD='#f3b964'; CREAM='#fff0b7'; LIT='#ffd58a'; BRONZE='#a06032'; RED='#d77e59'; BLACK='#3a2826'; PINK='#f4afbf'
BASE_BG='#1b1820'; PANEL='#28222c'; RULE='#694955'; TEXT='#fff0df'; MUTED='#d8babd'
FILES='abcdefgh'
@lru_cache(None)
def png(p):return Image.open(A/p).convert('RGBA')
@lru_cache(None)
def font(n,b=False):return ImageFont.truetype(str(A/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),n)
def sat(x):return max(0,min(1,x))
def sm(a,b,f):
 t=sat((f-a)/(b-a));return t*t*(3-2*t)
def col(c,a=1):return (*ImageColor.getrgb(c),round(255*sat(a)))
def mix(a,b,t): return tuple(x+(y-x)*t for x,y in zip(a,b))
def fit(im,f,x,y):im.alpha_composite(f,(round(x),round(y)))
def loc(s):return (X+(ord(s[0])-97)*T,Y+(8-int(s[1]))*T)
def center(s):
 x,y=loc(s);return x+20,y+20
def text(d,xy,s,n=11,c=TEXT,b=False,anchor=None):
 d.text(xy,s,font=font(n,b),fill=c,anchor=anchor)
def line(d,p,c,a=1,w=1):
 d.line([(round(x),round(y)) for x,y in p],fill=col(c,a),width=w)
def diamond(d,x,y,r,c,a=1):
 x,y,r=round(x),round(y),round(r)
 d.polygon([(x-r,y),(x,y-r),(x+r,y),(x,y+r)],fill=col(c,a))
def plus(d,x,y,c,a=1,r=3,w=1):
 line(d,((x-r,y),(x+r,y)),c,a,w);line(d,((x,y-r),(x,y+r)),c,a,w)
def poly(d,p,c,a=1):
 d.polygon([(round(x),round(y)) for x,y in p],fill=col(c,a))
def blank():return Image.new('RGBA',(W,H))
def fenread(s):
 out={}
 for r,row in enumerate(s.split()[0].split('/')):
  i=0
  for p in row:
   if p.isdigit():i+=int(p)
   else:
    out[FILES[i]+str(8-r)]=('w' if p.isupper() else 'b')+p.lower();i+=1
  assert i==8
 return out
BASE=Image.new('RGBA',(W,H),BASE_BG)
fit(BASE,png('board/frame.png'),0,87)
for j in range(8):
 for i in range(8):fit(BASE,png('board/'+('dark.png' if (i+j)%2 else 'light.png')),X+40*i,Y+40*j)
D=ImageDraw.Draw(BASE)
for i in range(8):
 text(D,(X+3,Y+2+40*i),str(8-i),8,'#25232b' if i%2==0 else '#f1e9f4',True)
 text(D,(X+32+40*i,Y+306),FILES[i],8,'#f1e9f4' if i%2==0 else '#25232b',True)
from subprocess import run
from math import floor
RUBY='#bf4858'; BRIGHT='#ff8a78'; RUST='#743241'; COLD='#534050'; RAIL_INK='#3c2431'; CARAMEL='#d79c72'
DANGER='#b83c24'; PAPER='#ffd7af'
HIT=C['declaredCheckFrame']; EXPIRE=C['moves'][5][0]; RX,RY=loc(C['checkingPiece'])
BOARD_RECT=(X,Y,X+320,Y+320)
MASK=Image.new('L',(W,H))
md=ImageDraw.Draw(MASK);md.rectangle((X,Y,X+319,Y+319),fill=255)
FILE=FILES
DIGITS=(
 ('010','110','010','010','111'), ('111','001','111','100','111'),
 ('111','001','111','001','111'), ('101','101','111','001','001'),
 ('111','100','111','001','111'), ('111','100','111','101','111'))
def badge(im,x,y,n,rules=False,alpha=1):
 if n<=0 or alpha<=0:return
 lay=Image.new('RGBA',(9,10));d=ImageDraw.Draw(lay)
 d.rounded_rectangle((0,0,8,9),radius=1,fill=col('#2a1d29',alpha),outline=col(CARAMEL if rules else GOLD,alpha))
 for j,row in enumerate(DIGITS[n-1]):
  for i,p in enumerate(row):
   if p=='1':d.point((i+3,j+2),fill=col(PAPER,alpha))
 fit(im,lay,x,y)

def icon(n):
 im=Image.new('RGBA',(n,n));d=ImageDraw.Draw(im)
 def p(q):return [(round(x*n/32),round(y*n/32)) for x,y in q]
 def poly32(q,c,o=None):d.polygon(p(q),fill=c,outline=o)
 def line32(q,c,w=1):d.line(p(q),fill=c,width=max(1,round(w*n/32)))
 poly32([(2,8),(8,2),(23,2),(29,8),(29,23),(23,29),(8,29),(2,23)],'#2c2131','#945b60')
 poly32([(5,9),(10,5),(21,5),(26,10),(26,21),(21,26),(10,26),(5,22)],'#372735','#ff8f80')
 poly32([(8,18),(7,10),(11,14),(15,9),(20,14),(24,10),(22,19),(22,21),(9,21),(9,18)],'#dcb474','#ffe2b0')
 line32([(8,24),(24,7)],'#351927',5);line32([(8,24),(24,7)],'#f46769',3)
 if n==32:line32([(7,24),(23,7)],BRIGHT,1)
 return im
IC32=icon(32);IC16=icon(16)

@lru_cache(None)
def card():
 im=png('cards/frame-control.png').copy();d=ImageDraw.Draw(im)
 text(d,(50,11),'CẤM CHIẾU',9,PAPER,True,'ma')
 fit(im,IC32.resize((46,46),Image.Resampling.NEAREST),27,36)
 text(d,(50,102),'TOÀN BÀN',9,PAPER,True,'ma')
 text(d,(50,116),'6 lượt chung',8,TEXT,False,'ma')
 return im
def cardat(im,cx,cy,n,angle=0,alpha=1):
 i=card().resize((round(n),round(n*1.4)),Image.Resampling.NEAREST)
 if angle:i=i.rotate(angle,Image.Resampling.BICUBIC,expand=True)
 a=i.getchannel('A').point(lambda k:round(k*alpha));i.putalpha(a)
 sh=Image.new('RGBA',i.size,'#100c18');sh.putalpha(a.point(lambda k:round(k*.54)))
 fit(im,sh,cx-i.width/2+2,cy-i.height/2+4)
 fit(im,i,cx-i.width/2,cy-i.height/2)
def cv(t,a,b,c,d):
 n=1-t
 return tuple(n**3*x+3*n*n*t*y+3*n*t*t*z+t**3*w for x,y,z,w in zip(a,b,c,d))
def sourcepos(u):return cv(u,(51,608),(76,540),(126,493),(180,469))
def cast(im,f):
 if not 26<=f<CAST+5:return
 g=blank();d=ImageDraw.Draw(g);u=sm(26,CAST,f);a=1-sm(CAST,CAST+5,f)
 for j in range(13,0,-1):
  t=u-.021*j
  if t<0:continue
  q=sourcepos(t);v=sourcepos(min(1,t+.028));w=(1-j/14)*a
  line(d,[q,v],RUST,w*.63,5);line(d,[q,v],BRIGHT,w*.84,2)
  if j%4==1:diamond(d,q[0]-8*cos(j+f*.14),q[1]+3*sin(f*.21+j),1,PAPER,a*.73)
 im.alpha_composite(g)
 if f<CAST:
  xx,yy=sourcepos(u);cardat(im,xx,yy,36-18*u,-15*sin(pi*u)+6*u,1-sm(CAST-4,CAST+1,f))

# Clock, status, check cue and occupancy are independent. No new gameplay functions here.
def state(f):
 board=fenread(C['fen']);n=0;stun=0;check=False;moving=None
 for k,(fr,src,dst,side) in enumerate(C['moves']):
  if f<fr:
   if f>=fr-8:
    moving=(src,dst,board[src],sm(fr-8,fr,f))
   break
  board[dst]=board.pop(src)
  n=k+1
  if fr==HIT:stun=2;check=True
  elif fr>HIT:
   check=False
   if side=='w' and stun>0:stun-=1
 return board,(max(0,6-n) if f>=CAST else None),stun,check,moving,n
def chip(im,f,n):
 # Detached matte interface plaque, independent of the skin.
 if not CAST<=f<EXPIRE+12:return
 appear=sm(CAST-1,CAST+5,f);fade=1-sm(EXPIRE+1,EXPIRE+11,f);a=appear*fade
 if not a:return
 g=blank();d=ImageDraw.Draw(g);lx,r=71,288;ty,by=454,481
 d.rounded_rectangle((lx+1,ty+2,r+1,by+2),radius=5,fill=col('#100e15',a*.9))
 d.rounded_rectangle((lx,ty,r,by),radius=4,fill=col('#261f2b',a),outline=col('#907479',a))
 d.line((101,ty+5,101,by-5),fill=col('#6a5058',a))
 d.line((207,ty+5,207,by-5),fill=col('#6a5058',a))
 sig=IC16.copy();sig.putalpha(sig.getchannel('A').point(lambda x:round(x*a)));fit(g,sig,80,460)
 text(d,(109,459),'CẤM CHIẾU',12,col('#fff2df',a),True)
 if n:
  d.rounded_rectangle((214,459,230,475),2,fill=col('#42313c',a),outline=col('#dbaba1',a))
  text(d,(222,461),str(n),10,col('#fff5e4',a),True,'ma')
  text(d,(237,462),'LƯỢT CHUNG',7,col('#f2d9d6',a),True)
 else:
  text(d,(248,462),'HẾT HIỆU LỰC',8,col('#f2d9d6',a),True,'ma')
 # Tiny activation highlights contained by the plaque and the detached gap.
 if CAST<=f<CAST+17:
  u=sm(CAST,CAST+16,f);pulse=sin(pi*u)
  dx=93*u
  for sign in (-1,1):
   xx=180+sign*dx
   line(d,[(xx,455),(xx+sign*6,455)],BRIGHT,pulse*.96,2)
   diamond(d,xx,452,2,PAPER,pulse*.91)
 if HIT<=f<HIT+12:
  w=sin(pi*sm(HIT-1,HIT+11,f))*.98
  line(d,[(104,480),(198,480)],BRIGHT,w,2)
 im.alpha_composite(g)
def check_layer(im,f,moving):
 x,y=loc(C['declaredCheckKing']);g=Image.new('RGBA',(40,40));d=ImageDraw.Draw(g)
 k=(1 if f<EXPIRE-8 else 1-sm(EXPIRE-8,EXPIRE,f))
 if k<=0:return
 # Equivalent to the native .wcb-sq.check inset 4px --danger outline.
 d.rectangle((0,0,39,39),outline=col(DANGER,max(.62,k)),width=4)
 fit(im,g,x,y)
@lru_cache(None)
def stun_art(f,front):
 o=(f%50*2+int(front))*6400
 return Image.frombytes('RGBA',(40,40),STUN_BYTES[o:o+6400])
def make_stun():
 run(['node',str(P/'bake-stun.mjs')],check=True)
 b=(P/'native-stun.raw').read_bytes()
 assert sha256(b).hexdigest()=='9791088b982cbbda3134894b7abe5a07cb2375c46cd902d921264a96beb4cf12'
 return b
STUN_BYTES=make_stun()

def check_trace(im,f):
 p=f-HIT
 if not 1<=p<=14:return
 # Two opposite motions: narrow declared-check tracer, then a darker
 # return pulse that originates below the King, never inside its sprite.
 lay=Image.new('RGBA',(W,H));d=ImageDraw.Draw(lay)
 x=RX+20; lower=RY+4; upper=Y+45
 if p<=7:
  u=sm(0,6,p);a=sm(0,2,p)*(1-sm(5,8,p))
  head=mix((x,lower),(x,upper),u)[1]
  tail=min(lower,head+31+18*sin(pi*u))
  line(d,[(x,tail),(x,head)],'#8a4652',a*.7,5)
  line(d,[(x,tail-3),(x,head)],BRIGHT,a*.92,2)
  line(d,[(x,head+9),(x,head)],'#fff0cc',a*.94)
  poly(d,[(x,head-3),(x-3,head+3),(x,head+6),(x+3,head+3)],PAPER,a)
  for sign in (-1,1):
   line(d,[(x+sign*4,head+7),(x+sign*4,head+13)],BRIGHT,a*.64)
 if 4<=p<=11:
  # Brief acknowledgement at the inside of the checked square.
  # Never replace or cover the native 4px red check outline.
  v=sm(4,8,p);a=sm(3,6,p)*(1-sm(8,12,p))
  c=x;top=Y+17;rx=12+v*2
  for sign in (-1,1):
   xx=c+sign*rx
   line(d,[(xx-sign*5,top-5),(xx,top-5),(xx,top+5)],RUST,a*.9,2)
   line(d,[(xx-sign*4,top-5),(xx,top-5),(xx,top+1)],PAPER,a*.91)
   line(d,[(xx,top+14),(xx,top+17),(xx-sign*4,top+17)],BRIGHT,a*.8)
 if p>=7:
  u=sm(7,13.5,p);a=sm(6,8,p)*(1-sm(13,15,p))
  head=mix((x,upper+7),(x,lower+1),u)[1]
  tail=max(upper+7,head-27-13*sin(pi*u))
  for sign in (-1,1):
   dx=3+2*sin(pi*u)
   line(d,[(x+sign*dx,tail),(x+sign*dx,head-5),(x+sign*2,head)],RUST,a*.85,3)
   line(d,[(x+sign*dx,tail+2),(x+sign*dx,head-6),(x+sign*2,head)],BRIGHT,a*.94)
  line(d,[(x,head-11),(x,head+1)],PINK,a*.72)
  diamond(d,x,head,2,PAPER,a)
 im.alpha_composite(lay)
def punishment(im,f):
 p=f-HIT
 if not 11<=p<29:return
 lay=Image.new('RGBA',(40,40));d=ImageDraw.Draw(lay)
 t=sm(11,15,p); decay=1-sm(19,28,p)
 # Return travels through the checker and releases a short grounded wave.
 # No sticker, slash or full-tile flash; the silhouette remains readable.
 ring=sm(12,23,p); rx=5+13*ring;ry=1+4*ring
 a=sm(11,14,p)*decay
 for half in (-1,1):
  path=[(20+rx*cos(i*pi/12),30+half*ry*sin(i*pi/12)) for i in range(1,12)]
  line(d,path,RUST,a*.80,3)
  line(d,path,BRIGHT,a*.87,1)
 for sign in (-1,1):
  bend=5+12*ring
  points=[(20+sign*(bend+1),29+2*ring),(20+sign*(bend-1),32+3*ring),
          (20+sign*(bend-5),34+3*ring)]
  line(d,points,BRIGHT,a*.89,2)
  diamond(d,20+sign*bend,29+2*ring,1,PAPER,a*.91)
 charge=sm(11,14,p)*(1-sm(15,18,p))
 for sign in (-1,1):
  q=[(20+sign*8,8+15*t),(20+sign*11,11+15*t),(20+sign*10,16+15*t)]
  line(d,q,RUST,charge*.92,4)
  line(d,q,BRIGHT,charge,2)
  line(d,q[:2],PAPER,charge*.93)
 core=sm(12,14,p)*(1-sm(15,17,p))
 d.ellipse((13,29,27,34),fill=col(RUST,core*.7))
 line(d,[(17,31),(23,31)],BRIGHT,core)
 diamond(d,20,31,2,PAPER,core)
 for j in range(10):
  u=sm(13+j*.11,28-j*.16,p)
  spark=sm(12+j*.12,15+j*.12,p)*(1-sm(19+j*.33,28,p))
  sign=-1 if j%2 else 1
  x=20+sign*(4+j*.57+u*(9+j*.31))
  y=31-u*(7+j*1.7)+u*u*8
  if x<2 or x>37:continue
  line(d,[(x,y),(x-sign*2,y+2)],RUST,spark*.87,1)
  diamond(d,x,y,1,PAPER if j%3==0 else BRIGHT,spark)
 fit(im,lay,RX,RY)
def footer(im,f,clock,stun,check,ply):
 layer=Image.new("RGBA",(360,654));d=ImageDraw.Draw(layer)
 text(d,(14,12),'WEIRDCHESS  /  THẺ KHỐNG CHẾ',9,CARAMEL,True)
 text(d,(13,27),'Cấm Chiếu',26,TEXT,True)
 text(d,(15,68),'Mẫu VFX · Bàn 360 px · 25 FPS',9,MUTED)
 d.rounded_rectangle((247,30,347,73),5,fill=PANEL,outline=RULE)
 fit(layer,IC16,257,43)
 text(d,(278,38),'TOÀN BÀN',9,PAPER,True)
 text(d,(278,53),'6 lượt chung',8,MUTED,False)
 d.rounded_rectangle((12,456,348,637),7,fill=PANEL,outline=RULE)
 if f<26:
  head='LÁ CẤM CHIẾU'
  body='Luật mới tác động lên cả bàn khi phát động.'
  sub='Không chọn riêng một ô hay một quân.'
 elif f<CAST:
  head='LÁ RỜI TAY'
  body='Lá bay tới bảng luật riêng dưới bàn.'
  sub='Chỉ minh họa hoạt ảnh khi đánh được chấp nhận.'
 elif f<83:
  head='LUẬT ĐANG BẬT'
  body='Bộ đếm toàn bàn bắt đầu ở 6 lượt chung.'
  sub='Bảng luật tách rời, không đổi khung skin.'
 elif f<HIT:
  head='NƯỚC THƯỜNG · KHÔNG PHẠT'
  body='Các nước không chiếu chỉ làm giảm bộ đếm.'
  sub='Không có dấu phạt trên quân.'
 elif f<EXPIRE:
  head='XE G2 CHIẾU · CHOÁNG 2'
  body='Vua G8 có viền báo chiếu tại thời điểm ra đòn.'
  sub='Dấu phạt và sao Choáng chỉ xuất hiện trên Xe G2.'
 elif f<246:
  head='HẾT CẤM CHIẾU · XE VẪN CHOÁNG'
  body='Vua G8 sang F8. Bảng luật tắt.'
  sub='Xe G2 còn 2 lượt Choáng tính theo phe Trắng.'
 elif stun:
  head='CHOÁNG ĐẾM RIÊNG'
  body='Qua lượt của phe Xe, Choáng giảm từ 2 còn 1.'
  sub='Lượt phe kia không làm giảm số này.'
 else:
  head='XOÁ DẤU KHI HẾT CHOÁNG'
  body='Sau lượt Trắng tiếp theo, sao Choáng biến mất.'
  sub='Không có luật toàn bàn hoặc dấu phạt còn lại.'
 text(d,(23,466),head,11,PAPER,True)
 d.line((23,487,337,487),fill=RULE)
 text(d,(23,500),body,10,TEXT,True)
 text(d,(23,522),sub,9.5,MUTED)
 # Keep readable separate clocks in the HUD, including when tile/rim badges yield to impact.
 for box,label,num,active,ink in [
  ((23,550,174,596),'CẤM CHIẾU',f'{clock} lượt chung' if clock else ('Hết hiệu lực' if clock==0 else 'Chưa bật'),bool(clock),BRIGHT),
  ((185,550,337,596),'CHOÁNG · XE G2',f'{stun} lượt phe Trắng' if stun else ('Đã hết Choáng' if f>=END else 'Không có dấu'),bool(stun),GOLD)]:
  xa,ya,xb,yb=box
  d.rounded_rectangle(box,4,fill='#302333' if active else '#272129',outline=ink if active else RULE)
  text(d,(xa+7,554),label,8,ink if active else MUTED,True)
  text(d,(xa+7,572),num,10,TEXT,True)
 text(d,(23,613),'MINH HỌA · CHƯA TÍCH HỢP',8,MUTED,True)
 text(d,(337,613),f'{ply} / 6 LƯỢT CHUNG' if CAST<=f<EXPIRE else ('HẾT LUẬT' if f>=EXPIRE else 'KHÔNG CHỌN Ô'),8,CARAMEL,True,'ra')
 if f<CAST:
  d.rounded_rectangle((22,545,337,603),4,fill='#28212b',outline=RULE)
  text(d,(85,555),'LÁ CẤM CHIẾU',9,PAPER,True)
  text(d,(85,575),'Phát động toàn bàn · Không cần chọn ô',9,MUTED)
  if f<26:cardat(layer,51,574,36)
 fit(im,layer.crop((0,0,W,87)),0,0)
 fit(im,layer.crop((0,FOOT,W,654)),0,FOOT+GAP)
def render(f,hud=True,base=None):
 b,n,st,ck,move,ply=state(f)
 im=(base or BASE).copy()
 chip(im,f,n)
 if ck:
  check_layer(im,f,move)
  check_trace(im,f)
 star=st>0 and f>=HIT+16
 if star:fit(im,stun_art(f-HIT-16,False),RX,RY)
 for q,k in b.items():
  if move and q==move[0]:continue
  x,y=loc(q); p=f-HIT
  if q==C['checkingPiece'] and 12<=p<=19:y+=round(3*sin(pi*(p-11)/9))
  fit(im,png(f'pieces/{k}.png'),x,y)
 if move:
  src,dst,k,u=move;xx,yy=mix(loc(src),loc(dst),u)
  fit(im,png(f'pieces/{k}.png'),xx,yy)
 punishment(im,f)
 if star:fit(im,stun_art(f-HIT-16,True),RX,RY)
 if st and f>=HIT+29:badge(im,RX+30,RY+29,st)
 if hud:footer(im,f,n,st,ck,ply)
 cast(im,f)
 return im.convert('RGB')
def check_parts(f):
 # Separately verify plaque and cast are detached from the entire skin frame.
 for fn in (lambda i:chip(i,f,state(f)[1]),lambda i:cast(i,f)):
  test=blank();fn(test);assert test.getchannel("A").crop(FRAME_RECT).getbbox() is None
 test=Image.new('RGBA',(W,H));punishment(test,f)
 q=test.getbbox()
 if q: assert RX<=q[0]<q[2]<=RX+40 and RY<=q[1]<q[3]<=RY+40
 test=blank();check_trace(test,f);q=test.getbbox()
 if q: assert RX+4<=q[0]<q[2]<=RX+36 and Y+4<=q[1]<q[3]<=RY+12
def main():
 frames=[render(f) for f in range(F)]
 stamps=[14,39,77,181,187,193,238,301]
 proof=Image.new('RGB',(W*4,H*2),BASE_BG)
 for k,f in enumerate(stamps):proof.paste(frames[f],((k%4)*W,(k//4)*H))
 proof.save(O/'proof.png')
 proofc=Image.new('RGB',(514,300),BASE_BG); dd=ImageDraw.Draw(proofc)
 detail=[(184,'Viền chiếu giữ nguyên','g8'),(192,'Phản lực chạm Xe','g2'),(198,'Sao Choáng chung','g2'),(238,'Hết luật · Xe còn Choáng','g2'),(254,'Xe còn Choáng 1','g2'),(301,'Choáng hết','g2')]
 for j,(ff,caption,sq) in enumerate(detail):
  x=(j%3)*170;y=(j//3)*150;xx,yy=loc(sq)
  p=frames[ff].crop((xx,yy,xx+40,yy+40)).resize((118,118),Image.Resampling.NEAREST)
  proofc.paste(p,(x+6,y+5));text(dd,(x+6,y+128),caption,10,TEXT,True)
 proofc.save(O/'hit-detail.png')
 # A sequence strip shows the ordered cue separately from the legal fixture.
 beats=[(181,'01 · Đường chiếu'),(184,'02 · Báo chiếu'),(188,'03 · Xung dội'),(193,'04 · Phản lực'),(203,'05 · Sao Choáng')]
 seq=Image.new('RGB',(720,334),BASE_BG); sd=ImageDraw.Draw(seq)
 for j,(ff,name) in enumerate(beats):
  x=144*j
  panel=frames[ff].crop((RX-7,Y-2,RX+47,RY+42)).resize((54,284),Image.Resampling.NEAREST)
  seq.paste(panel,(x+45,33))
  text(sd,(x+72,11),name,10,TEXT,True,'ma')
 seq.save(O/'reaction-timeline.png')
 # Same module, unaltered native Horrorfic frame. Proof only; not a runtime skin switch.
 alt=BASE.copy()
 fit(alt,png('board/horrorfic-frame.png'),0,87)
 fit(alt,BASE.crop(BOARD_RECT),X,Y)
 alts=Image.new('RGB',(W*2,H+23),BASE_BG)
 da=ImageDraw.Draw(alts)
 text(da,(13,4),'Khung mặc định + bảng luật',11,TEXT,True)
 text(da,(W+13,4),'Khung Horrorfic gốc + cùng bảng luật',11,TEXT,True)
 alts.paste(frames[190],(0,23));alts.paste(render(190,base=alt),(W,23))
 assert render(190,base=alt).crop(CHIP_RECT).tobytes()==frames[190].crop(CHIP_RECT).tobytes()
 alts.save(O/'skin-clearance-proof.png')
 for f in range(F):check_parts(f)
 fs=[47]+[a[0] for a in C['moves']]
 assert [(state(f)[1],state(f)[2],state(f)[3]) for f in fs]==[(6,0,False),(5,0,False),(4,0,False),(3,0,False),(2,0,False),(1,2,True),(0,2,False),(0,1,False),(0,1,False),(0,0,False)]
 for p in ['h2','g2','g8','f8']:assert p in b_squares
 palette=Image.new('P',(1,1));palette.putpalette((A/'v1.palette').read_bytes())
 encoded=[a.quantize(palette=palette,dither=Image.Dither.NONE) for a in frames]
 path=O/'WeirdChess-The-Cam-Chieu-V3.gif'
 encoded[0].save(path,save_all=True,append_images=encoded[1:],duration=40,loop=0,disposal=1,optimize=False)
 got=Image.open(path);j=0
 for k in range(got.n_frames):
  got.seek(k);d=got.info['duration'];assert d%40==0
  b=got.convert('RGB').tobytes()
  for i in range(d//40):
   assert b==encoded[j].convert('RGB').tobytes()
   j+=1
 assert j==F
 IC32.save(O/'the-cam-chieu-icon-32.png');IC16.save(O/'the-cam-chieu-icon-nho-16.png');card().save(O/'the-cam-chieu-card-preview.png')
 verify=dict(sha256=sha256(path.read_bytes()).hexdigest(),bytes=path.stat().st_size,size=[W,H],fps=25,samples=j,encodedFrames=got.n_frames,durationMs=j*40,exactDecodedTimeline=True,clocksByAcceptedMove=[list(state(f)[1:4]) for f in fs],canonicalStunRaw=sha256(STUN_BYTES).hexdigest(),chipAndCastSkinClearanceSamples=F,punishmentBoundedTo=C['checkingPiece'],checkTraceBoundedToGFile=True,scope='offline VFX only; no rule ordering inferred')
 (O/'verify.json').write_text(json.dumps(verify,ensure_ascii=False,indent=2)+'\n')
 print(path,verify['sha256'],j,got.n_frames,verify['durationMs'])
b_squares={f+str(r) for f in FILES for r in range(1,9)}
if __name__=='__main__':main()
