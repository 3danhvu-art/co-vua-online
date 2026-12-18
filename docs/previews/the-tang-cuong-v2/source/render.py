"""Offline WeirdChess Tăng Cường storyboard at native 25 FPS."""
from pathlib import Path
from functools import lru_cache
from math import sin,cos,pi
from hashlib import sha256
from PIL import Image,ImageDraw,ImageFont,ImageColor,ImageChops
import json,sys,random
P=Path(__file__).resolve().parent
A=P/'assets'; O=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else P.parent
O.mkdir(exist_ok=True,parents=True)
C=json.loads((P/'fixture.json').read_text()); F=C['frames']; CAST=C['castFrame']; END=C['moves'][-1][0]
W,H=360,633; X,Y,T=20,107,40
GOLD='#f3b964'; CREAM='#fff0b7'; LIT='#ffd58a'; BRONZE='#a06032'; RED='#d77e59'; BLACK='#3a2826'; PINK='#f4afbf'
BASE_BG='#18151b'; PANEL='#27202a'; RULE='#6c5559'; TEXT='#fff0dd'; MUTED='#d3bbc0'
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
AX,AY=loc('d6'); BX,BY=AX+119,AY+119; MX,MY=center('e5')
VERTICES=[(AX+8,AY),(BX-8,AY),(BX,AY+8),(BX,BY-8),(BX-8,BY),(AX+8,BY),(AX,BY-8),(AX,AY+8),(AX+8,AY)]
def sidepoint(p,i):
 return mix(VERTICES[i],VERTICES[i+1],p)
RNG=random.Random(5903)
PART=[(RNG.randrange(8),RNG.random(),RNG.randint(2,13),RNG.random()) for _ in range(65)]
DIGITS=(('010','110','010','010','111'),('111','001','111','100','111'),('111','001','111','001','111'),('101','101','111','001','001'))
def badge(im,n):
 b=Image.new('RGBA',(7,8)); d=ImageDraw.Draw(b)
 d.rounded_rectangle((0,0,6,7),radius=1,fill='#312026',outline='#d3a266')
 for j,row in enumerate(DIGITS[n-1]):
  for i,ch in enumerate(row):
   if ch=='1':d.point((i+2,j+1),fill=CREAM)
 fit(im,b,BX-7,BY-8)

def symbol(d,x,y,a=1,k=1):
 def p(coords,c,w=1):line(d,[(x+u*k,y+v*k) for u,v in coords],c,a,w)
 p([(-10,5),(-10,-2),(-7,-5),(-3,-5)],BRONZE)
 p([(10,5),(10,-2),(7,-5),(3,-5)],BRONZE)
 p([(-6,3),(-6,1),(0,-5),(6,1),(6,3)],LIT,max(1,round(2*k)))
 p([(-6,8),(-6,6),(0,0),(6,6),(6,8)],RED,max(1,round(2*k)))
 plus(d,x,y+3*k,CREAM,a,3*k,1)
def icon(n):
 i=Image.new('RGBA',(n,n));d=ImageDraw.Draw(i)
 if n==32:
  d.polygon([(2,11),(8,4),(23,4),(29,10),(29,22),(23,28),(8,28),(2,22)],fill='#2e2123',outline='#d19a60')
  d.polygon([(5,11),(9,7),(22,7),(26,11),(26,21),(22,25),(9,25),(5,21)],outline='#68422e')
  symbol(d,15.5,15)
  diamond(d,6,19,1,GOLD);diamond(d,25,10,1,GOLD)
 else:
  d.polygon([(1,4),(4,1),(11,1),(14,4),(14,11),(11,14),(4,14),(1,11)],fill='#2e2123',outline='#b08259')
  symbol(d,7.5,6,k=.56)
 return i
IC=icon(32);IC16=icon(16)
@lru_cache(None)
def card(back=False):
 if back:return png('cards/back-buff.png').resize((100,140),Image.Resampling.NEAREST)
 i=png('cards/frame-buff.png').copy();d=ImageDraw.Draw(i)
 text(d,(50,9),'TĂNG CƯỜNG',9,CREAM,True,'ma')
 fit(i,IC.resize((48,48),Image.Resampling.NEAREST),26,31)
 text(d,(50,102),'VÙNG 3×3',10,CREAM,True,'ma')
 text(d,(50,117),'Miễn lượt',9,CREAM,False,'ma')
 fit(i,png('cards/cost-free.png'),79,9)
 return i

def cardat(im,cx,cy,w,tilt=0,fold=1,fad=1,back=False):
 i=card(back).resize((max(1,round(w*fold)),round(w*1.4)),Image.Resampling.NEAREST)
 if tilt:i=i.rotate(tilt,Image.Resampling.NEAREST,expand=True)
 if fad<1:
  i=i.copy();i.putalpha(i.getchannel('A').point(lambda n:round(n*fad)))
 a=i.getchannel('A');shadow=Image.new('RGBA',i.size,'#251316');shadow.putalpha(a.point(lambda n:round(n*.6)))
 x,y=cx-i.width/2,cy-i.height/2
 fit(im,shadow,x+3,y+4);fit(im,i,x,y)

def cubic(t):
 a=(51,532);b=(4,364);c=(202,403);d=(MX,MY)
 n=1-t
 return tuple(n**3*u+3*n*n*t*v+3*n*t*t*w+t**3*x for u,v,w,x in zip(a,b,c,d))
def launch(im,f):
 if not 26<=f<CAST+3:return
 t=sat((f-26)/(CAST-26)); a=1-sm(CAST-1,CAST+3,f)
 i=blank();d=ImageDraw.Draw(i)
 for j in range(17,0,-1):
  k=t-j*.016
  if k<0:continue
  a0=a*(1-j/18);q0=cubic(k);q1=cubic(min(1,k+.025))
  line(d,[q0,q1],BRONZE,a0*.72,11);line(d,[q0,q1],RED,a0*.85,6)
  line(d,[q0,q1],CREAM,a0,1)
  if j%3==0:diamond(d,q0[0]+8*sin(j+f),q0[1]+6*cos(j+f),1,GOLD,a0)
 im.alpha_composite(i)
 if f<=CAST:
  x,y=cubic(t)
  cardat(im,x,y,45-21*sm(0,1,t),-15*sin(pi*t)+6*t,.40+.60*abs(cos(pi*2*t)),1-sm(CAST-3,CAST+1,f),.2<t<.41)

def etched_field(im,a,f,preview=False):
 # All coordinates local to the nine selected tiles. The alpha layer goes under the pieces.
 i=Image.new('RGBA',(120,120)); d=ImageDraw.Draw(i)
 edge='#8e573b'; copper='#ca8e57'; bright='#ebbc7e'; ink='#41313b'; inlay='#ffe4a9'
 def trace(q,amount=1,lit=copper,bevel=True,w=1):
  if bevel:line(d,[(x,y+1) for x,y in q],ink,a*amount*.78,max(1,w+1))
  line(d,q,lit,a*amount,w)
 def cv(q,side):
  if side==0:return q
  if side==1:return [(119-y,x) for x,y in q]
  if side==2:return [(119-x,119-y) for x,y in q]
  return [(y,119-x) for x,y in q]
 def rail(pad,m=.8):
  l,r=pad,119-pad
  k=8 if pad<3 else 9
  return [(l+k,l),(r-k,l),(r,l+k),(r,r-k),(r-k,r),(l+k,r),(l,r-k),(l,l+k),(l+k,l)]
 # Double narrow machined bevel: a broken inner gutter, stepped corners, and inset tabs.
 line(d,rail(1),ink,a*.86,3);line(d,rail(1),edge,a*.92)
 line(d,rail(3),bright,a*.45)
 for s in range(4):
  for q in [
   [(14,6),(30,6),(34,9),(45,9),(49,6)],
   [(70,6),(74,9),(85,9),(89,6),(105,6)],
  ]: trace(cv(q,s),.62,edge)
  fin=[(1,24),(1,11),(10,1),(25,1),(21,5),(13,5),(8,10),(8,15),(4,19),(4,24)]
  poly(d,cv(fin,s),ink,a*.87)
  poly(d,cv([(2,20),(2,12),(11,2),(22,2),(19,4),(12,4),(6,10),(6,15)],s),edge,a*.91)
  trace(cv([(1,18),(1,11),(10,2),(22,2)],s),.96,bright,False)
  trace(cv([(5,19),(5,13),(12,6),(19,6)],s),.79,copper,False)
  trace(cv([(9,15),(9,12),(13,8),(16,8)],s),.72,bright,False)
  diamond(d,*cv([(10,10)],s)[0],2,inlay,a*.83)
  for x in (29,38,81,90):
   trace(cv([(x,2),(x+1,2),(x+2,4)],s),.76,copper,False)
  crest=[(51,3),(54,3),(57,6),(62,6),(65,3),(68,3)]
  trace(cv(crest,s),.81,bright)
  diamond(d,*cv([(59,4)],s)[0],2,bright,a*.83)
 # Diagonal spokes for one coherent compass seal rather than individual tile reticules.
 # Narrow double-light tracks cross tile seams but let the board contrast read through.
 for s in range(4):
  q=[(12,17),(22,17),(30,25),(30,31),(38,39),(43,39),(49,45)]
  trace(cv(q,s),.53,copper)
  trace(cv([(16,20),(21,20),(27,26),(27,32),(35,40)],s),.40,edge)
  trace(cv([(27,28),(32,33)],s),.59,bright,False)
  u,v=cv([(38,39)],s)[0]
  diamond(d,u,v,3,ink,a*.55);diamond(d,u,v,2,bright,a*.43)
  # Center-edge run hooks into the seal from each axis; no bright line behind a status glyph.
  q=[(59,9),(59,14),(55,18),(55,26),(59,30),(59,37)]
  trace(cv(q,s),.36,copper)
  q=[(63,17),(63,26),(60,29)]
  trace(cv(q,s),.31,edge)
  uu,vv=cv([(59,31)],s)[0]
  diamond(d,uu,vv,2,copper,a*.54)
 # Sculpted double octagon in E5, faint directional sigil painted as cut grooves.
 octa=[(50,40),(69,40),(79,50),(79,69),(69,79),(50,79),(40,69),(40,50),(50,40)]
 inner=[(52,44),(67,44),(75,52),(75,67),(67,75),(52,75),(44,67),(44,52),(52,44)]
 trace(octa,.52,copper)
 trace(inner,.40,bright)
 trace([(49,61),(49,56),(58,48),(61,48),(70,56),(70,61)],.67,bright)
 trace([(52,66),(52,62),(59,56),(60,56),(67,62),(67,66)],.64,copper)
 trace([(58,67),(59,66),(60,66),(61,67),(61,69),(59,71),(58,70),(58,67)],.54,bright)
 for s in range(4):
  u,v=cv([(48,47)],s)[0];diamond(d,u,v,1,inlay,a*.53)
 if not preview:
  # Discrete glints trace only the upper/lower rails, never the foreground pieces.
  step=int((f-CAST)/1.5)%104
  for s in (0,2):
   u,v=cv([(8+step,1)],s)[0]
   line(d,[(u-2,v),(u+2,v)],bright,a*.90)
   diamond(d,u,v,1,inlay,a*.85)
 fit(im,i,AX,AY)
def basezone(im,f,num):
 if f>=END+24:return
 if f<CAST:
  a=.55+.095*sin(f*.15)
  etched_field(im,a,f,preview=True)
 elif num or f<END+24:
  live=(1-sm(END,END+22,f))*sm(CAST+8,CAST+17,f)
  if live>0:etched_field(im,live*(.79+.04*sin(f*.11)),f)

def impact(im,f):
 p=f-CAST
 if p<0 or p>=38:return
 i=blank();d=ImageDraw.Draw(i)
 for start,width,pal in [(0,9,RED),(5,4,GOLD),(9,2,CREAM)]:
  t=sm(start,start+12,p)
  if t<=0:continue
  a=.78*(1-sm(19+start*.2,36,p))
  points=[mix((MX,MY),(x,y),.06+.94*t) for x,y in VERTICES]
  for j in range(8):
   u,v=points[j],points[j+1]; portions=(.04,.96) if j%2 else (.03,.43,.56,.97)
   for l,r in zip(portions[::2],portions[1::2]):
    line(d,[mix(u,v,l),mix(u,v,r)],pal,a if width<6 else a*.46,width)
    if width==4:line(d,[mix(u,v,l),mix(u,v,r)],LIT,a,1)
 for j,u,dist,v in PART:
  k=sm(7+3*v,23+6*v,p)
  if k<=0 or p>34+4*v:continue
  x,y=sidepoint(u,j);factor=.11+.89*k
  x,y=mix((MX,MY),(x,y),factor);a=(1-sm(23,36,p))*(.62+v*.33)
  if dist%3==0:plus(d,x,y,CREAM,a,2)
  else:diamond(d,x,y,1+(dist%4==0),GOLD if dist%2 else RED,a)
 a=sm(0,4,p)*(1-sm(10,20,p))
 if a>0:
  diamond(d,MX,MY,7,GOLD,a*.65);plus(d,MX,MY,CREAM,a,9,3)
 fit(im,i.crop((AX,AY,BX+1,BY+1)),AX,AY)

def basebuff(d,s,f,a):
 x,y=center(s)
 for j in range(30):
  t=2*pi*j/30;u=x+15*cos(t);v=y+14+3*sin(t)
  if j%5: d.point((round(u),round(v)),fill=col(PINK,a*(.75+.25*sin(.15*f+t))))
  else:diamond(d,u,v,1,PINK,a*.8)
def loop_buff(im,s,f):
 i=blank();basebuff(ImageDraw.Draw(i),s,f,.76);im.alpha_composite(i)
def receipt(im,s,f,p):
 if p<0 or p>32:return
 i=blank();d=ImageDraw.Draw(i);x,y=center(s)
 a=sm(0,4,p)*(1-sm(21,32,p)); lift=sm(0,25,p)
 # Short thick eight-bit ribbons, no paint at or outside the tile edge.
 front=[(x-13,y+6),(x-8,y+5),(x-3,y+6),(x+3,y+5),(x+8,y+1),(x+13,y-4)]
 rear=[(x-13,y+6),(x-12,y+1),(x-7,y-3),(x-1,y-4)]
 def moved(path):return [(u,v-5*lift) for u,v in path]
 line(d,moved(front),BLACK,a,6);line(d,moved(front),RED,a,4);line(d,moved(front),CREAM,a,1)
 line(d,moved(rear),GOLD,a*.8,2)
 for j in range(5):
  u=x+(j-2)*6;v=y-6-(j%2)*4-lift*8
  if j%2:plus(d,u,v,CREAM,a,2)
  else:diamond(d,u,v+11,1,GOLD,a)
 if 5<p<29:
  z=sm(5,9,p)*(1-sm(24,29,p))
  d.rounded_rectangle((x-10,y-19,x+10,y-9),radius=2,fill=col(BLACK,z*.92),outline=col(GOLD,z))
  text(d,(x,y-20),'+1',8,col(CREAM,z),True,'ma')
 im.alpha_composite(i)

def state(f):
 b=fenread(C['fen']); b[C['neutralAt']]='ns';turn='w';n=4;mv=None
 for start,a,z,side in C['moves']:
  if f<start:break
  who=b.pop(a); b[z]=who
  if f<start+10:mv=(who,z,mix(loc(a),loc(z),sm(start,start+10,f)))
  else:mv=None
  turn='b' if side=='w' else 'w'
  if side=='w':n-=1
 return b,turn,n,mv

def hud(im,f,n,turn):
 d=ImageDraw.Draw(im)
 text(d,(16,10),'WEIRDCHESS  /  THẺ BUFF',9,'#edd09b',True)
 text(d,(16,24),'Tăng Cường',29,TEXT,True)
 text(d,(17,69),'Mẫu VFX · 25 FPS · Bàn cờ 360 px',10,MUTED)
 d.rounded_rectangle((238,32,346,76),radius=8,fill=PANEL,outline=RULE)
 fit(im,IC16,249,43);text(d,(273,42),'VÙNG 3×3',10,CREAM,True)
 text(d,(273,57),'Miễn lượt',9,MUTED)
 d.rounded_rectangle((11,452,349,616),radius=11,fill=PANEL,outline=RULE)
 d.line((23,485,336,485),fill=RULE)
 if f<26:headline,detail,sub,cta='CHỌN VÙNG','Tâm E5; viền xem trước đúng 9 ô.','Lá miễn lượt, không đổi lượt khi đánh.','CHỌN TÂM E5'
 elif f<CAST:headline,detail,sub,cta='LÁ BÀI RỜI TAY','Đường thi triển đáp đúng tâm E5.','Vùng tác động mở sau khi lá đến đích.','ĐÍCH · E5'
 elif f<98:headline,detail,sub,cta='VÙNG TĂNG CƯỜNG','Có hiệu lực 4 lượt phe đánh lá.','Không tự tạo buff cho quân đang đứng trong vùng.','VÙNG · 4 LƯỢT'
 elif f<145:headline,detail,sub,cta='XE TRẮNG D5 NHẬN +1','Buff mới: từ 2 lên 3 lượt cho Xe trong vùng.','Mã G4 ngoài vùng nhận buff gốc 2 lượt.','TRONG +1  /  NGOÀI +0'
 elif f<225:headline,detail,sub,cta='VÙNG CÒN HIỆU LỰC','Chỉ giảm số đếm sau lượt phe đánh lá.','Phe địch và quái cũng hưởng nếu nhận buff hợp lệ.','BỘ ĐẾM Ở MÉP VÙNG'
 elif f<END:headline,detail,sub,cta='TƯỢNG ĐEN F6 NHẬN +1','Buff mới: từ 2 lên 3 lượt cho Tượng trong vùng.','Cùng kiểu +1 dù khác phe; không thêm xung cho ô trống.','BUFF · 2 THÀNH 3'
 else:headline,detail,sub,cta='VÙNG HẾT HIỆU LỰC','Viền và số lượt biến mất.','Buff trên Tượng giữ bộ đếm riêng, không bị xoá.','ĐÃ HẾT VÙNG'
 text(d,(24,463),headline,13,CREAM,True)
 if f<26:cardat(im,52,535,43)
 else:
  d.rounded_rectangle((25,503,78,573),radius=5,fill='#211a25',outline=RULE)
  fit(im,IC,35,508)
  text(d,(52,545),('VÙNG · '+str(n)) if n else ('ĐANG ĐÁNH' if f<CAST else 'HẾT VÙNG'),8,CREAM,True,'ma')
 text(d,(93,497),detail,9.5,TEXT,True)
 text(d,(93,517),sub,8.8,MUTED)
 d.rounded_rectangle((93,543,254,570),radius=4,fill='#493329',outline='#ab805d')
 text(d,(173,550),cta,8.7,CREAM,True,'ma')
 text(d,(334,551),'Lượt Trắng' if turn=='w' else 'Lượt Đen',9,MUTED,True,'ra')
 d.line((23,586,336,586),fill=RULE)
 text(d,(24,593),'01  /  TRẮNG VÀ ĐEN CÙNG HƯỞNG',8.5,CREAM,True)
 text(d,(336,593),'MINH HỌA · CHƯA TÍCH HỢP',8,MUTED,True,'ra')

def render(f):
 b,turn,n,m=state(f); im=BASE.copy(); num=n if f>=CAST else 0
 basezone(im,f,num)
 # Weapon/status markers always scoped to native pieces or accepted fixture sources.
 for xy,p in b.items():
  if m and xy==m[1]:continue
  fit(im,png('pieces/'+p+'.png'),*loc(xy))
 if m:fit(im,png('pieces/'+m[0]+'.png'),*m[2])
 for ev in C['buffs']:
  if ev['frame']<=f<(ev['expiresFrame'] or F):loop_buff(im,ev['square'],f)
 impact(im,f)
 beta=[ev for ev in C['buffs'] if ev['result']>ev['base']]
 for ev in beta:receipt(im,ev['square'],f,f-ev['frame'])
 # Same single count, presented below during the high-action cue.
 if num>0 and f>=CAST+38 and not any(0<=f-ev['frame']<32 for ev in beta):badge(im,num)
 hud(im,f,num,turn)
 launch(im,f)
 return im.convert('RGB')

def main():
 frames=[render(f) for f in range(F)]
 # Reuse the approved V1 color table to avoid changes elsewhere in the same frame.
 pal=Image.new('P',(1,1));pal.putpalette((A/'v1-quant.pal').read_bytes())
 seq=[v.quantize(palette=pal,dither=Image.Dither.NONE) for v in frames]
 dest=O/'WeirdChess-The-Tang-Cuong-V2.gif'
 seq[0].save(dest,save_all=True,append_images=seq[1:],duration=40,loop=0,disposal=1,optimize=False)
 read=Image.open(dest);s=0
 for k in range(read.n_frames):
  read.seek(k);dt=read.info['duration'];im=read.convert('RGB').tobytes()
  assert dt>0 and dt%40==0
  for _ in range(dt//40):assert im==seq[s].convert('RGB').tobytes();s+=1
 assert s==F
 bh=(CAST,144,155,175,185,200,215,266,267)
 assert [state(x)[2] for x in bh]==[4,4,3,3,2,2,1,1,0]
 assert len(C['zone'])==9 and C['center']=='e5'
 assert [x['square'] for x in C['buffs'] if x['result']==x['base']+1]==['d5','f6']
 assert [x['square'] for x in C['buffs'] if x['square'] not in C['zone']]==['g4']
 assert all(state(f)[0][C['neutralAt']]=='ns' for f in range(F))
 # Check every output state outside the 3×3 zone is untouched by the region drawing path.
 extent=(AX,AY,BX+1,BY+1)
 for f in range(F):
  q=BASE.copy();basezone(q,f,state(f)[2]);impact(q,f);raw=ImageChops.difference(q.convert('RGB'),BASE.convert('RGB'))
  if raw.getbbox():
   x0,y0,x1,y1=raw.getbbox();assert x0>=extent[0] and y0>=extent[1] and x1<=extent[2] and y1<=extent[3]
 pf=[17,37,57,91,111,164,239,299]
 proof=Image.new('RGB',(W*4,H*2),BASE_BG)
 for i,f in enumerate(pf):proof.paste(seq[f].convert('RGB'),((i%4)*W,(i//4)*H))
 proof.save(O/'proof.png')
 IC.save(O/'the-tang-cuong-icon-32.png');IC16.save(O/'the-tang-cuong-icon-nho-16.png')
 card().save(O/'the-tang-cuong-card-preview.png')
 stats={'name':dest.name,'sha256':sha256(dest.read_bytes()).hexdigest(),'bytes':dest.stat().st_size,'size':[W,H],'fps':25,'durationMs':40*F,'samples':F,'encodedFrames':read.n_frames,'scope':'offline visual only','count':[4,3,2,1,0],'allZoneLayerSampleBoundariesVerified':F,'buffs':C['buffs']}
 (O/'verify.json').write_text(json.dumps(stats,indent=2,ensure_ascii=False)+'\n')
 print(json.dumps(stats,ensure_ascii=False))
if __name__=='__main__':main()
