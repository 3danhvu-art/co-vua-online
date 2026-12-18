"""Original offline art/UI vignette for the proposed WeirdChess Thẻ Mù, 25 FPS."""
from pathlib import Path
from functools import lru_cache
from math import sin,cos,pi,atan2
from hashlib import sha256
import sys,json
from PIL import Image,ImageDraw,ImageFont,ImageColor,ImageChops

P=Path(__file__).resolve().parent
O=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else P.parent
O.mkdir(parents=True,exist_ok=True)
A=P/'assets'; C=json.loads((P/'fixture.json').read_text())
W,H=360,622; X,Y,T=20,112,40
N0,N1=260,76; CAST=39; CH='#c3afff'; PEARL='#ffeed6'; LIT='#ffbe9d'; GOLD='#eebc66'; SAFF='#ffd891'
DARK='#171520'; SHEET='#24212e'; RULE='#50445f'; INK='#fff1dc'; MUTED='#d4c9db'
VIOLET='#8d6acb'; DEEP='#3b2855'; BLACK='#1c1527'
FILES='abcdefgh'
@lru_cache(None)
def png(n): return Image.open(A/n).convert('RGBA')
@lru_cache(None)
def font(n,b=False):return ImageFont.truetype(str(A/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),n)
def clamp(x): return min(1,max(0,x))
def sm(a,b,f):
 u=clamp((f-a)/(b-a));return u*u*(3-2*u)
def col(c,a=1):
 return (*ImageColor.getrgb(c),round(255*clamp(a)))
def fit(i,a,x,y):i.alpha_composite(a,(round(x),round(y)))
def loc(s):return X+40*(ord(s[0])-97),Y+40*(8-int(s[1]))
def center(s):
 x,y=loc(s);return x+20,y+20
def mix(a,b,t):return tuple(m+(n-m)*t for m,n in zip(a,b))
def dline(d,pts,c,a=1,w=1):d.line(tuple((round(x),round(y)) for x,y in pts),fill=col(c,a),width=w)
def diamond(d,x,y,r,c,a=1):
 x,y=round(x),round(y);d.polygon([(x,y-r),(x+r,y),(x,y+r),(x-r,y)],fill=col(c,a))
def rect(d,b,fill,outline=None):d.rectangle(b,fill=fill,outline=outline)
def text(d,p,s,n,c=INK,b=False,anch=None):d.text(p,s,font=font(n,b),fill=c,anchor=anch)
def unpack(fen):
 board={}
 for r,rank in enumerate(fen.split()[0].split('/')):
  f=0
  for x in rank:
   if x.isdigit():f+=int(x)
   else:board[FILES[f]+str(8-r)]=('w' if x.isupper() else 'b')+x.lower();f+=1
  assert f==8
 return board
BASE=Image.new('RGBA',(W,H),DARK)
fit(BASE,png('board/frame.png'),0,92)
for row in range(8):
 for i in range(8):fit(BASE,png('board/'+('dark.png' if (i+row)%2 else 'light.png')),X+i*40,Y+row*40)
d=ImageDraw.Draw(BASE)
for j in range(8):
 text(d,(X+2,Y+40*j+1),str(8-j),8,('#21212b' if j%2==0 else '#e9e0de'),True)
 text(d,(X+32+j*40,Y+306),FILES[j],8,('#e9e0de' if j%2==0 else '#21212b'),True)
def mark_eye(d,x,y,a=1,open_=0,scale=1):
 # Eight-bit dark diamond eye; lashes down, deliberately no stars or fog sheet.
 def l(ps,c,n=1,k=a):dline(d,[(x+u*scale,y+v*scale) for u,v in ps],c,k,n)
 if open_:
  ey=2+3*open_
  l([(-9,0),(-6,-3),(-2,-ey),(3,-ey),(7,-3),(10,0),(7,3),(3,ey),(-2,ey),(-6,3),(-9,0)],DEEP,4)
  l([(-9,0),(-6,-3),(-2,-ey),(3,-ey),(7,-3),(10,0),(7,3),(3,ey),(-2,ey),(-6,3),(-9,0)],CH,1)
  diamond(d,x,y,round(2*scale),PEARL,a)
 else:
  path=[(-9,-2),(-5,1),(-2,3),(2,3),(5,1),(9,-2)]
  l(path,BLACK,5)
  l(path,VIOLET,3)
  l(path,PEARL,1)
  for pos,bend in [(-5,-2),(0,0),(5,2)]:l([(pos,2 if pos else 3),(pos+bend,5 if pos else 7)],PEARL,1,a*.86)
def icon(size):
 im=Image.new('RGBA',(size,size));d=ImageDraw.Draw(im)
 if size==32:
  d.polygon([(6,4),(25,4),(30,9),(30,22),(24,28),(8,28),(2,22),(2,10)],fill='#21182d',outline='#8a6ba5')
  d.polygon([(7,6),(24,6),(28,10),(28,21),(23,26),(9,26),(4,21),(4,11)],outline='#3d2e53')
  mark_eye(d,16,14,1,0,1)
  dline(d,[(5,25),(12,25)],VIOLET,.95);dline(d,[(25,7),(28,7)],GOLD,.95)
  diamond(d,9,9,1,CH);diamond(d,24,22,1,LIT)
 else:
  d.polygon([(4,1),(11,1),(15,4),(15,11),(11,14),(4,14),(0,11),(0,4)],fill='#241a33',outline='#8969c0')
  mark_eye(d,7.5,6.0,1,0,.60)
  diamond(d,12,5,1,CH)
 return im
IC32=icon(32);IC16=icon(16)
@lru_cache(None)
def card(back=False):
 if back:return png('cards/back-control.png').resize((100,140),Image.Resampling.NEAREST)
 im=png('cards/frame-control.png').copy();d=ImageDraw.Draw(im)
 text(d,(51,8),'MÙ',10,SAFF,True,'ma')
 text(d,(51,102),'MÙ · 4 LƯỢT',10,PEARL,True,'ma')
 text(d,(51,118),'Miễn lượt',9,PEARL,False,'ma')
 fit(im,IC32.resize((48,48),Image.Resampling.NEAREST),26,31)
 fit(im,png('cards/cost-free.png'),79,9)
 return im
def card_at(im,cx,cy,w,rotation=0,back=False,fad=1,xscale=1):
 c=card(back).resize((max(1,round(w*xscale)),round(w*1.4)),Image.Resampling.NEAREST)
 if rotation:c=c.rotate(rotation,Image.Resampling.NEAREST,expand=True)
 if fad<1:
  c=c.copy();c.putalpha(c.getchannel('A').point(lambda x:round(x*fad)))
 shadow=c.getchannel('A').point(lambda x:round(.65*x))
 s=Image.new('RGBA',c.size,BLACK);s.putalpha(shadow);fit(im,s,cx-c.width/2+3,cy-c.height/2+4)
 fit(im,c,cx-c.width/2,cy-c.height/2)
def path(t):
 # accepted cast routed from hand to specified target, not cursor preview
 a,b=(49,523);x,y=center('d7');c,d=(26,302);e,g=(184,321)
 n=1-t
 return (n**3*a+3*n*n*t*c+3*n*t*t*e+t**3*x,n**3*b+3*n*n*t*d+3*n*t*t*g+t**3*(y-8))
def launch(im,f):
 if f<22 or f>CAST+2:return
 t=clamp((f-22)/(CAST-22))
 lay=Image.new('RGBA',(W,H));d=ImageDraw.Draw(lay)
 aa=sm(22,26,f)*(1-sm(CAST-2,CAST+3,f))
 for k in range(1,14):
  u=t-k*.016
  if u<0:continue
  alpha=aa*(1-k/14)
  pa,pb=path(u),path(min(1,u+.021))
  dline(d,[pa,pb],DEEP,alpha*.66,12)
  dline(d,[pa,pb],VIOLET,alpha*.7,6)
  dline(d,[pa,pb],CH,alpha*.88,2)
  for h in range(2):
   x,y=pa;x+=sin(f*.31+k*2+h)*9;y+=cos(k*1.8+h)*6;diamond(d,x,y,1, GOLD if (k+h)%4==0 else PALE,alpha*.77)
 im.alpha_composite(lay)
 if f<CAST+1:
  x,y=path(t);w=48-24*sm(0,1,t)
  card_at(im,x,y,w,rotation=-18*sin(pi*t)+6*t,back=.2<t<.41,xscale=.33+.67*abs(cos(t*pi*2)),fad=1-sm(CAST-3,CAST+1,f))
PALE='#e8dfff'
def brackets(im,s,f,color=CH,a=1,style='aim'):
 x,y=loc(s);lay=Image.new('RGBA',(40,40));d=ImageDraw.Draw(lay);n=5 if style=='aim' else 8
 for xx,yy,sx,sy in [(1,1,1,1),(38,1,-1,1),(1,38,1,-1),(38,38,-1,-1)]:
  pp=[(xx+sx*n,yy),(xx,yy),(xx,yy+sy*n)]
  dline(d,pp,BLACK,a*.9,3);dline(d,pp,color,a,1)
  diamond(d,xx+sx*2,yy+sy*2,1,color,a*.7)
 fit(im,lay,x,y)
def status(im,xy,c,f,a=1):
 if c<1 or a<=0:return
 x,y=xy
 # Quiet permanent mask across the upper sprite, not a footprint or a second countdown.
 lay=Image.new('RGBA',(40,40));d=ImageDraw.Draw(lay)
 opacity=.61+.20*(.5+.5*sin(f*.13))
 d.polygon([(6,11),(9,8),(29,8),(33,11),(29,15),(10,15)],fill=col(DEEP,opacity*a))
 dline(d,[(7,11),(11,9),(15,10),(20,13),(25,11),(30,9),(33,11)],CH,.83*a,1)
 dline(d,[(15,11),(19,14),(22,14),(26,11)],PEARL,.82*a)
 if f%33<7:diamond(d,7,10,1,CH,.70*a)
 fit(im,lay,x,y)
# Deliberately separate count UI from the eye ribbon. 3×5 bitmap stays crisp at 1×.
DIGITS = (
 ('010', '110', '010', '010', '111'),  # 1 uses a simple high-contrast stem
 ('111', '001', '111', '100', '111'),
 ('111', '001', '111', '001', '111'),
 ('101', '101', '111', '001', '001'),
)
def draw_count(im,s,n):
 x,y=loc(s)
 layer=Image.new('RGBA',(7,8));p=ImageDraw.Draw(layer)
 p.rounded_rectangle((0,0,6,7),radius=1,fill=BLACK,outline=VIOLET)
 for row,line in enumerate(DIGITS[n-1]):
  for i,draw in enumerate(line):
   if draw=='1':p.point((i+2,row+1),fill=PEARL)
 fit(im,layer,x+33,y+32)
def seal(im,f):
 if not CAST<=f<67:return
 p=f-CAST;x,y=loc('d7');lay=Image.new('RGBA',(40,40));d=ImageDraw.Draw(lay)
 a=sm(0,4,p)*(1-sm(18,27,p));g=1-sm(4,11,p)
 cy=11+4*(1-sm(0,8,p))
 for j in range(10):
  th=2*pi*j/10;rx=6+11*sm(0,15,p);ry=2+8*sm(0,15,p)
  px,py=20+cos(th)*rx,cy+sin(th)*ry
  diamond(d,px,py,1 if j%3 else 2,CH if j%3 else LIT,a*(.5+.5*sm(0,5,p)))
 d.polygon([(3,cy),(10,cy-5),(20,cy-7),(31,cy-5),(36,cy),(30,cy+6),(20,cy+8),(10,cy+5)],fill=col(DEEP,a*.74))
 mark_eye(d,20,cy,a,g,1.46)
 if 5<p<15:
  k=sm(5,10,p)*(1-sm(11,15,p))
  dline(d,[(4,cy-7),(14,cy-7),(26,cy+4),(36,cy+4)],LIT,k*.94,1)
 fit(im,lay,x,y)
def clear_end(im,s,p):
 if not 0<=p<=14:return
 x,y=loc(s);l=Image.new('RGBA',(40,40));d=ImageDraw.Draw(l)
 a=1-sm(0,14,p)
 for side in [-1,1]:
  gap=3+p*.48;dline(d,[(20+side*gap,9),(20+side*(gap+6),10-p*.4)],CH,a,1)
  diamond(d,20+side*(10+min(8,p)),8-p*.25,1,PEARL,a)
 fit(im,l,x,y)
def dashed(im,begin,end,f,a=.78):
 l=Image.new('RGBA',(W,H));d=ImageDraw.Draw(l)
 x,y=center(begin);u,v=center(end)
 for k in range(18):
  if k%3==(f//5)%3:continue
  t=k/18;b=t+.032
  a1=mix((x,y),(u,v),t);b1=mix((x,y),(u,v),b)
  dline(d,[a1,b1],BLACK,a*.8,3);dline(d,[a1,b1],SAFF,a,1)
 im.alpha_composite(l)
def frameset(scene,f):
 obj=C[scene]; raw=unpack(obj['fen']); events=obj['moves'] if scene=='main' else [obj['move']]; who=obj['fen'].split()[1]
 blind=(4 if f>=CAST else 0) if scene=='main' else obj['blind']
 moving=None; rloc=obj['cast']['target'] if scene=='main' else obj['move']['from']
 for m in events:
  if f<m['start']:break
  current=raw[m['from']]
  if f<m['land']:moving=(current,m);break
  assert m['to'] not in raw
  raw[m['to']]=raw.pop(m['from'])
  if who=='b' and blind>0:blind-=1
  if current=='br':rloc=m['to']
  who='w' if who=='b' else 'b'
 return raw,rloc,who,blind,moving
def point_motion(m,f):
 q=sm(m['start'],m['land'],f)
 a=loc(m['from']);b=loc(m['to'])
 if not m.get('attempt'):return mix(a,b,q)
 if m['to']=='d4':return mix(a,b,q)
 # lunge visually follows the input, then sweeps away from the target into the accepted spare square
 if q<.59:return mix(a,(loc('d4')[0],loc('d4')[1]-2),q/.59)
 t=(q-.59)/.41
 e=mix((loc('d4')[0],loc('d4')[1]-2),b,t)
 return e[0]+5*sin(pi*t),e[1]-6*sin(pi*t)
def stepsmear(im,m,f):
 if not m.get('attempt'):return
 lay=Image.new('RGBA',(W,H));d=ImageDraw.Draw(lay)
 a=sm(m['start'],m['start']+4,f)*(1-sm(m['land']-2,m['land']+6,f))
 blast=min(f,m['land'])
 for k in range(8):
  k1=1+2*k;j=max(m['start'],blast-k1)
  x,y=point_motion(m,j);x+=18+sin(k*2.7)*7;y+=21+cos(k*2)*3
  nx,ny=point_motion(m,min(m['land'],j+2));nx+=18+sin(k*2.7)*7;ny+=21+cos(k*2)*3
  dline(d,[(x,y),(nx,ny)],DEEP,a*(1-k/9)*.94,6)
  dline(d,[(x,y),(nx,ny)],CH,a*(1-k/9)*.9,2)
  if k%3==0:diamond(d,x,y,2,PEARL,a*(1-k/9)*.8)
 im.alpha_composite(lay)
def miss_result(im,s,f,blocked=False):
 if not -1<=f<24:return
 x,y=loc(s);l=Image.new('RGBA',(40,40));d=ImageDraw.Draw(l)
 a=sm(-1,2,f)*(1-sm(18,24,f));p=sm(0,13,f)
 for side in [-1,1]:
  q=12+p*4;dline(d,[(20+side*q,34),(20+side*(q+3),32)],CH,a,1)
  diamond(d,20+side*(12+p*5),32-p*5,1,LIT,a)
 d.rounded_rectangle((1,19,24 if not blocked else 35,30),radius=1,fill=col(BLACK,.92*a),outline=col(VIOLET,a))
 text(d,(4,19),'HỤT' if not blocked else 'DỪNG',8,col(PEARL,a),True)
 fit(im,l,x,y)
def phase(scene,f):
 if scene=='blocked':
  if f<35:return ('HƯỚNG LỆCH BỊ CHẶN','Xe D6 vẫn có nút thử ăn Tốt D3.','Cả C3 lẫn E3 đều đã có quân.','THỬ ĂN', '02')
  if f<50:return ('PHANH TRƯỚC MỤC TIÊU','Hai ô lệch bên đều bị chặn.','Xe dừng D4; Tốt D3 không bị ăn.','D6 ĐẾN D4','02')
  return ('DỪNG Ở D4','Tốt D3 và hai quân chặn vẫn nguyên vị trí.','Mù còn 1 lượt phe Đen; không nhận điểm ăn.','ĂN HỤT','02')
 if f<22:return ('CHỌN QUÂN ĐỊCH','Lá Mù nhắm đúng Xe Đen tại D7.','Lá miễn lượt, phe Trắng vẫn được đi.','DÙNG LÁ','01')
 if f<CAST:return ('LÁ MÙ RỜI TAY','Đường thi triển kết thúc ở quân đã chọn.','Dấu Mù chỉ hiện trên quân trúng.','Ô ĐÍCH · D7','01')
 if f<78:return ('XE D7 MÙ · 4 LƯỢT','Dải mắt nhắm trên quân, số lượt ở mép ô.','Không thể ăn thành công hoặc chiếu khi đang Mù.','4 LƯỢT ĐEN','01')
 if f<115:return ('VẪN ĐI QUÂN BÌNH THƯỜNG','Xe đi D7 đến D6; dấu Mù bám theo Xe.','Số chỉ giảm sau lượt của phe Đen.','ĐI THƯỜNG','01')
 if f<140:return ('VẪN HIỆN NÚT THỬ ĂN','Xe D6 nhắm Tốt Trắng D3.','Đường chấm là ý định, chưa phải đòn trúng.','THỬ ĂN','01')
 if f<158:return ('CÚ ĂN CHỆCH HƯỚNG','Xe trượt khỏi đường ngắm sang ô C3 trống.','Không phát va chạm trên quân bị nhắm.','D6 SANG C3','01')
 if f<191:return ('XE C3 · TỐT D3 VẪN CÒN','Ô đáp được minh họa riêng cho thế cờ này.','Không ăn, không chiếu, không cộng năng lượng.','ĂN HỤT','01')
 if f<236:return ('ĐẾM LƯỢT CÒN LẠI','Hai lượt sau minh họa bằng nước của Tốt Đen.','Dấu Mù trên Xe không đổi theo lượt Trắng.','MÙ ĐANG CÒN','01')
 return ('MÙ HẾT HIỆU LỰC','Hết lượt thứ tư của phe Đen, dấu trên Xe tắt.','Bàn cờ không thay đổi ngoài các nước đã đi.','ĐÃ HẾT MÙ','01')
def hud(im,scene,f,who,blind):
 d=ImageDraw.Draw(im);tl,t1,t2,cta,num=phase(scene,f)
 text(d,(13,9),'WEIRDCHESS  /  THẺ KHỐNG CHẾ',9,MUTED,True)
 text(d,(347,9),num+' / 02',10,SAFF,True,'ra')
 text(d,(12,24),'Mù',31,INK,True);text(d,(13,68),'Mẫu VFX · 25 FPS · Bàn cờ 360 px',9,MUTED)
 d.rounded_rectangle((245,30,347,75),radius=5,fill=SHEET,outline=RULE)
 fit(im,IC32,251,35);text(d,(289,40),'THẺ MÙ',10,PEARL,True);text(d,(289,57),'Miễn lượt',9,MUTED)
 # Two-part console keeps real card face visible during aim; no large banners on the board.
 d.polygon([(18,453),(340,453),(348,461),(348,599),(340,607),(18,607),(12,601),(12,461)],fill=SHEET,outline=RULE)
 text(d,(23,461),tl,12,SAFF,True)
 d.line((22,483,337,483),fill=RULE,width=1)
 if scene=='main' and f<CAST:
  if f<22:
   card_at(im,49,530,46)
   text(d,(49,569),'ĐANG CẦM',7,SAFF,True,'ma')
  else:
   d.rounded_rectangle((25,494,72,562),radius=2,outline='#68576f',fill='#1d1927')
   fit(im,IC16,41,511)
   text(d,(49,569),'ĐÃ DÙNG',7,MUTED,True,'ma')
 else:
  d.rounded_rectangle((24,498,73,562),radius=3,fill='#1d1927',outline=RULE)
  fit(im,IC32,32,502)
  text(d,(49,542),f'MÙ · {blind}' if blind else 'HẾT MÙ',9,PEARL,True,'ma')
 text(d,(84,494),t1,9,INK,True);text(d,(84,514),t2,9,MUTED)
 d.rounded_rectangle((84,543,197,566),radius=3,fill='#3d2a43',outline='#a984a9')
 text(d,(141,550),cta,9,PEARL,True,'ma')
 text(d,(336,551),'Lượt '+('Trắng' if who=='w' else 'Đen'),9,MUTED,True,'ra')
 d.line((23,579,336,579),fill=RULE)
 text(d,(23,587),'01  ·  LỆCH Ô' if scene=='main' else '02  ·  DỪNG TRƯỚC',8,SAFF,True)
 text(d,(335,587),'MINH HỌA · CHƯA TÍCH HỢP',8,MUTED,True,'ra')
def render(scene,f,raw=False):
 i=BASE.copy();bs,rs,who,n,m=frameset(scene,f)
 moves=C[scene]['moves'] if scene=='main' else [C[scene]['move']]
 target=next(q for q in moves if q.get('attempt'));strike=target['start'];land=target['land']
 aim0=115 if scene=='main' else 6
 if scene=='main' and f<CAST:brackets(i,'d7',f,CH,.88)
 if aim0<=f<strike+3:
  aa=sm(aim0,aim0+3,f)*(1-sm(strike,strike+3,f))
  dashed(i,target['from'],target['attempt'],f,.76*aa)
  brackets(i,target['attempt'],f,SAFF,aa)
  if scene=='blocked':
   for s in C[scene]['blockedFlanks']:brackets(i,s,f,LIT,aa*.78)
 if m and m[1].get('attempt'):stepsmear(i,m[1],f)
 for q,p in bs.items():
  if m and q==m[1]['from']:continue
  fit(i,png('pieces/'+p+'.png'),*loc(q))
 if m:fit(i,png('pieces/'+m[0]+'.png'),*point_motion(m[1],f))
 if n>0:
  xy=point_motion(m[1],f) if m and m[0]=='br' else loc(rs)
  status(i,xy,n,f,sm(CAST+10,CAST+18,f) if scene=='main' else 1)
 if scene=='main':
  if 236<=f:clear_end(i,'c3',f-236)
  seal(i,f)
 if land-1<=f<land+24:miss_result(i,target['to'],f-land,scene=='blocked')
 # During the cast seal, motion and HỤT/DỪNG reveal, the unchanged console still displays the count.
 if n and not (m and m[0]=='br') and not (scene=='main' and f<67) and not (land-1<=f<land+24) and rs[1]!='1':
  draw_count(i,rs,n)
 if not raw:hud(i,scene,f,who,n)
 if scene=='main':launch(i,f)
 return i.convert('RGB')
def main():
 frames=[render(scene,f) for scene,n in [('main',N0),('blocked',N1)] for f in range(n)]
 ns=[16,31,48,97,125,151,169,239,N0+23,N0+43,N0+57,N0+72]
 proof=Image.new('RGB',(360*4,622*3),DARK)
 for k,u in enumerate(ns):proof.paste(frames[u],((k%4)*360,(k//4)*622))
 proof.save(O/'proof.png')
 tight=Image.new('RGB',(376,211),DARK);d=ImageDraw.Draw(tight)
 for k,u in enumerate([19,41,48,68,95,124,149,169,237,N0+25,N0+45,N0+57]):
  if k<4:s='d7'
  elif k in (4,5):s='d6'
  elif k in (6,7,8):s='c3'
  else:s='d4'
  xx,yy=loc(s); col0=(k%4)*94;row=(k//4)*70
  crop=frames[u].crop((xx-3,yy-3,xx+44,yy+45)).resize((58,58),Image.Resampling.NEAREST)
  tight.paste(crop,(col0+4,row));text(d,(col0+4,row+59),f'{u/25:.2f}s · {s.upper()}',8,MUTED)
 tight.save(O/'sequence-proof.png')
 palette=Image.new('P',(1,1));palette.putpalette((P/'v1-palette.rgb').read_bytes())
 seq=[i.quantize(palette=palette,dither=Image.Dither.NONE) for i in frames]
 fn=O/'WeirdChess-The-Mu-V2.gif'
 seq[0].save(fn,save_all=True,append_images=seq[1:],duration=40,loop=0,disposal=1,optimize=False)
 decoded=Image.open(fn);count=0
 for v in range(decoded.n_frames):
  decoded.seek(v);dt=decoded.info['duration'];assert not dt%40
  dd=decoded.convert('RGB').tobytes()
  for f in range(dt//40):assert dd==seq[count].convert('RGB').tobytes();count+=1
 # Turn counter, target preservation and code-local snapshot assert exact outcome without claiming gameplay.
 assert frameset('main',CAST)[2:] == ('w',4,None)
 assert [frameset('main',f)[3] for f in [39,76,94,113,158,191,203,222,236]]==[4,4,3,3,2,2,1,1,0]
 for f in range(N0):assert frameset('main',f)[0].get('d3')=='wp'
 for f in range(N1):
  b=frameset('blocked',f)[0];assert b['c3']=='wp' and b['d3']=='wp' and b['e3']=='bp'
 assert frameset('main',158)[1]=='c3' and frameset('blocked',50)[1:] == ('d4','w',1,None)
 x,y=loc('d3')
 # No contact or changed sprite on this cell after the displayed aim disappears.
 b=frames[160].crop((x,y,x+40,y+40));assert all(b.tobytes()==frames[f].crop((x,y,x+40,y+40)).tobytes() for f in range(160,N0))
 assert count==N0+N1
 IC32.save(O/'the-mu-icon-32.png');IC16.save(O/'the-mu-icon-nho-16.png');card().save(O/'the-mu-card-preview.png')
 cert={'name':fn.name,'sha256':sha256(fn.read_bytes()).hexdigest(),'size':[W,H],'fps':25,
       'samples':count,'encodedFrames':decoded.n_frames,'durationMs':40*count,'bytes':fn.stat().st_size,
       'asset':'offline proposal; no game integration or player state',
       'turns':{'cast':'White still to move', 'count':[4,3,2,1,0],'ordinaryMove':'d7-d6','miss':'d6-c3 (d3 preserved)','blocked':'d6-d4 (c3,d3,e3 preserved)'},
       'targetPixelsAfterAimUnchanged':True,'fixtureCheck':'source/check-fixture.cjs',
       'v2':'Count at bottom-right 7×8 px beside the sprite; HUD alone during VFX/motion; original palette and timing preserved'}
 (O/'verify.json').write_text(json.dumps(cert,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps(cert,ensure_ascii=False))
if __name__=='__main__':main()
