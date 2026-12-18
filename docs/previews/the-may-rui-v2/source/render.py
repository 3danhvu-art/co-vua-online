"""Offline WeirdChess May Rủi art fixture. Results are fixed and independent."""
from pathlib import Path
from hashlib import sha256
from functools import lru_cache
from math import sin,cos,pi
import json,sys,subprocess
from PIL import Image,ImageDraw,ImageFont,ImageChops
import dice

P=Path(__file__).resolve().parent
A=P/'assets'; OUT=Path(sys.argv[1]) if len(sys.argv)>1 else P.parent
OUT.mkdir(exist_ok=True,parents=True)
FIX=json.loads((P/'fixture.json').read_text())
N=FIX['samplesPerBranch']; FPS=FIX['fps']; BR=FIX['branches']; LENGTHS=[N]*4+[N+20]
PUBLIC=FIX['publicProofBranch']; CUT=FIX['opponentCut']; CLEAR=FIX['clearDice']; CONTACT=FIX['firstContact']
W,H=360,731; X,Y,T=20,108,40
CAST=FIX['castFrame']; FIRST=FIX['firstLanded']; SECOND=FIX['secondLanded']
TALLY=FIX['showTotal']; EFFECT=FIX['showOutcome']; SELECT=FIX['summonTargets']; SUMMON=FIX['summonCommit']
BG='#151420'; PANEL='#242333'; INK='#fff4e8'; SUB='#d5c7c6'; EDGE='#4e4260'
CREAM='#fff2e0'; RED='#ff797d'; GOLD='#f5c27e'; PINK='#e6a8ff'; AQUA='#8deee5'; BLUE='#99caff'
CUES=[RED,PINK,AQUA,BLUE,GOLD]
TITLES=['MẤT LƯỢT KẾ','FEAR · HÀNG 3 VÀ 4','+1 DÙNG THẺ · +2 NĂNG LƯỢNG','+1 LƯỢT ĐI QUÂN','CHỌN QUÂN TRỢ VIỆN']
def clamp(u): return max(0.,min(1.,u))
def sm(a,b,x):
 u=clamp((x-a)/(b-a));return u*u*(3-2*u)
def mix(a,b,u):return (1-u)*a+u*b
def rgba(h,a=1):
 return tuple(int(h[i:i+2],16) for i in (1,3,5))+(round(clamp(a)*255),)
def tx(d,xy,s,px=10,c=INK,b=False,an=None):d.text(xy,s,font=font(px,b),fill=c,anchor=an)
def al(i,a):
 if a>=1:return i
 i=i.copy();i.putalpha(i.getchannel('A').point(lambda v:round(v*clamp(a))));return i
def fit(im,i,x,y):im.alpha_composite(i,(round(x),round(y)))
def line(d,p,c,a=1,w=1):d.line([(round(x),round(y)) for x,y in p],fill=rgba(c,a),width=w)
def diamond(d,x,y,r,c,a=1):
 x,y=round(x),round(y);d.polygon([(x-r,y),(x,y-r),(x+r,y),(x,y+r)],fill=rgba(c,a))
def cut(d,x,y,w,h,n=5):
 return [(x+n,y),(x+w-n,y),(x+w,y+n),(x+w,y+h-n),(x+w-n,y+h),(x+n,y+h),(x,y+h-n),(x,y+n)]
def box(d,x,y,w,h,fill=PANEL,edge=EDGE,n=5):
 p=cut(d,x,y,w,h,n);d.polygon(p,fill=fill,outline=edge)
@lru_cache(None)
def font(px,b=False):return ImageFont.truetype(str(A/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),px)
@lru_cache(None)
def asset(s):return Image.open(A/s).convert('RGBA')
def loc(s,op=False):
 ix,iy=ord(s[0])-97,8-int(s[1])
 if op:ix,iy=7-ix,7-iy
 return (X+ix*T,Y+iy*T)
def mirror(x,y,op=False):
 return (2*X+320-x,2*Y+320-y) if op else (x,y)
def opponent(i,f):
 return i==0 or (i==PUBLIC and f>=CUT)
def public_total(i,f):
 if f<TALLY:return None
 a,b=BR[i]['dice']
 return f'{a} + {b} = {a+b}'
def icon(n):
 im=Image.new('RGBA',(n,n));d=ImageDraw.Draw(im)
 box(d,0,0,n-1,n-1,'#2d1f3a','#997391',max(2,n//7))
 sz=round(n*.51)
 fit(im,dice.image(sz,2,2,1,False,1),n*.40,n*.24)
 fit(im,dice.image(sz,5,5,1),n*.09,n*.11)
 return im
ICON=icon(32);SMALL=icon(16)
@lru_cache(None)
def cardface(s):
 if s=='back':return asset('cards/back.png')
 names={'fortune':('MAY RỦI','special'),'cleanse':('THANH TẨY','support'),'weaken':('SUY GIẢM','debuff')}
 name,group=names[s];im=asset('cards/frame-'+group+'.png').copy();d=ImageDraw.Draw(im)
 tx(d,(50,13),name,10,INK,True,'ma')
 i=ICON if s=='fortune' else asset('icons/'+s+'.png')
 fit(im,i.resize((46,46),Image.Resampling.NEAREST),27,34)
 tx(d,(50,108),'HAI XÚC XẮC' if s=='fortune' else '',9,SUB,True,'ma')
 return im
def card(im,s,x,y,w=35,angle=0,a=1):
 i=cardface(s).resize((round(w),round(w*1.4)),Image.Resampling.NEAREST)
 if angle:i=i.rotate(angle,Image.Resampling.NEAREST,expand=True)
 i=al(i,a);fit(im,i,x-i.width/2,y-i.height/2)
def blank(op=False):
 im=Image.new('RGBA',(W,H),BG);d=ImageDraw.Draw(im);fit(im,asset('board/frame.png'),0,88)
 for s in ['abcdefgh'[i]+str(8-j) for j in range(8) for i in range(8)]:
  x,y=loc(s,op);par=((x-X)//40+(y-Y)//40)%2
  fit(im,asset('board/'+('dark' if par else 'light')+'.png'),x,y)
  c='#e5e4d8' if par else '#26232e'
  if s[0]==('h' if op else 'a'):tx(d,(x+2,y+2),s[1],8,c,True)
  if s[1]==('8' if op else '1'):tx(d,(x+33,y+26),s[0],8,c,True)
 return im
BASES=(blank(False),blank(True))
def layer(sz=(W,H)):return Image.new('RGBA',sz)
def bracket(d,x,y,r,b,c,a=1,w=1,n=8):
 for xx,yy,dx,dy in [(x,y,1,1),(r,y,-1,1),(x,b,1,-1),(r,b,-1,-1)]:
  line(d,[(xx+n*dx,yy),(xx,yy),(xx,yy+n*dy)],c,a,w)

def fields(im,ii,f):
 if ii==1 and f>=EFFECT:
  g=layer((320,320));d=ImageDraw.Draw(g);p=sm(EFFECT,EFFECT+8,f)
  # Sparse low-alpha fractured garnet seams, concentrated on rank boundaries instead of tinting rows.
  for r in [3,4]:
   yy=(8-r)*40
   for j in range(8):
    xx=j*40;d.polygon([(xx+3,yy+10),(xx+14,yy+6),(xx+24,yy+9),(xx+35,yy+18),(xx+31,yy+28),(xx+17,yy+32),(xx+5,yy+25)],fill=rgba('#584177',p*.19))
   for x in range(4,319,12):
    z=3+round(sin(x*.12)*2)
    line(d,[(x,yy+z),(x+4,yy+z),(x+6,yy+z+1)],PINK,p*.33)
  fit(im,g,X,Y)
 if ii==4 and f>=SELECT and f<SUMMON:
  g=layer((320,320));d=ImageDraw.Draw(g)
  p=sm(SELECT,SELECT+3,f)
  y=200
  for j in range(3):
   yy=y+40*j
   for i in range(8):
    s=chr(97+i)+str(3-j)
    if s in FIX['board']:continue
    x=i*40
    d.rectangle((x+3,yy+3,x+36,yy+36),fill=rgba(GOLD,.10*p))
    line(d,[(x+4,yy+17),(x+4,yy+9),(x+8,yy+5),(x+13,yy+5)],GOLD,p*.68)
  x0,y0=loc('d2')
  bracket(d,x0-X+1,y0-Y+1,x0-X+38,y0-Y+38,CREAM,sm(SELECT+2,SELECT+6,f),2,7)
  fit(im,g,X,Y)

@lru_cache(None)
def fear(i,k):
 off=((i%50)*2+k)*6400
 return Image.frombytes('RGBA',(40,40),FEAR[off:off+6400])
def pieces(im,ii,f,op=False):
 for sq,sp in FIX['board'].items():
  x,y=loc(sq,op);shown=ii==1 and f>=EFFECT and sq in BR[1]['affected']
  if shown:
   u=sm(EFFECT,EFFECT+5,f);a=al(fear(f-EFFECT,0),u);fit(im,a,x,y)
  fit(im,asset('pieces/'+sp+'.png'),x,y)
  if shown:
   fit(im,al(fear(f-EFFECT,1),u),x,y)
   ic=asset('icons/fear.png').resize((10,10),Image.Resampling.NEAREST)
   fit(im,al(ic,u),x+27,y+1)
 if ii==4 and f>=SUMMON:
  x,y=loc('d2');u=sm(SUMMON,SUMMON+9,f)
  g=layer((40,40));d=ImageDraw.Draw(g)
  p=sm(SUMMON,SUMMON+7,f);q=1-sm(SUMMON+6,SUMMON+14,f)
  d.ellipse((20-16*p,32-4*p,20+16*p,32+4*p),outline=rgba(GOLD,q*.92),width=1)
  for j in range(7):
   a=j*pi*2/7
   diamond(d,20+cos(a)*(3+11*p),30+sin(a)*(3+8*p)-9*p,1,GOLD,q)
  fit(im,g,x,y);sprite=layer((40,40));fit(sprite,al(asset('pieces/wn.png'),u),0,round(5*(1-u)));fit(im,sprite,x,y)
def static(im,ii,f,op):
 d=ImageDraw.Draw(im)
 tx(d,(14,9),'WEIRDCHESS  /  THẺ ĐẶC BIỆT',9,GOLD,True)
 tx(d,(14,24),'May Rủi',27,INK,True)
 tx(d,(15,62),'GÓC NHÌN: ĐEN' if op else 'GÓC NHÌN: TRẮNG',9,BLUE if op else GOLD,True)
 tx(d,(15,75),'Mẫu VFX · 360 px · 25 FPS',8,SUB)
 box(d,226,27,120,47,'#292238',EDGE,5)
 fit(im,SMALL,235,42)
 tx(d,(259,38),f'MẪU RIÊNG {ii+1}/05',9,CREAM,True)
 tx(d,(259,52),'Kết quả minh họa',8,SUB)
 box(d,14,457,332,111,'#222031',EDGE,7)
 d.line((24,480,335,480),fill='#584963')
 tx(d,(25,464),'KẾT QUẢ CÔNG KHAI',9,CREAM,True)
 tx(d,(335,464),'CẢ HAI PHE CÙNG THẤY',8,SUB,True,'ra')
 box(d,14,579,332,64,'#222131',EDGE,6)
 tx(d,(23,583),'PHE TRẮNG ĐÁNH LÁ' if op else ('CHỌN QUÂN · PHE TRẮNG' if ii==4 and f>=EFFECT else 'TAY TRẮNG'),8,SUB,True)
 if op:
  tx(d,(180,625),'Không hiện tay bài đối phương',9,SUB,False,'mm')
 else:
  card(im,'cleanse',113,618,26)
  card(im,'weaken',249,618,26)
  if f<CAST:card(im,'fortune',180,618,31)
 box(d,14,655,332,65,'#242133',EDGE,6)
 d.line((24,680,336,680),fill='#59485f')
def shot(im,f,op):
 if op or not CAST<=f<CAST+13:return
 un=sm(CAST,CAST+12,f);x=180+27*sin(pi*un);y=618-147*un
 g=layer();d=ImageDraw.Draw(g)
 for j in range(1,8):
  u=clamp(un-j*.049)
  diamond(d,180+27*sin(pi*u),618-147*u,2 if j<3 else 1,GOLD,(1-j/8)*sin(pi*un))
 im.alpha_composite(g)
 card(im,'fortune',x,y,31-7*un,16*sin(pi*un),1-sm(.72,1,un))
# Positions are always white-oriented world-space coordinates. Changing camera
# never regenerates the toss, keyframes, ordered result, or pip asset.
def world_pose(k,f):
 start=(17,19)[k];hit=CONTACT[k];end=(FIRST,SECOND)[k]
 if f<start or f>=CLEAR:return None
 ox,oy=(158,413) if not k else (200,416)
 hx,hy=(141,269) if not k else (226,270)
 ex,ey=(156,246) if not k else (199,240)
 if f<hit:
  u=clamp((f-start)/(hit-start)); l=1-(1-u)**1.55
  x=mix(ox,hx,l)+((-1)**(1-k))*sin(pi*u)*11
  y=mix(oy,hy,l)
  z=(sin(pi*u)**1.06)*(28 if not k else 33)
 else:
  u=clamp((f-hit)/(end-hit)); l=1-(1-u)**1.6
  x=mix(hx,ex,l);y=mix(hy,ey,l)
  # Short bounce, shallow second contact, then the final corner-rock.
  z=(abs(sin(pi*u*2.65))*((1-u)**1.85))*(11 if not k else 9)
 spin=round(clamp((f-start)/(end-start)),4)
 if f<end:sz=round(39+z*.10)
 else:sz=39
 return x,y,z,spin,sz,1-sm(59,CLEAR,f)
def dice_layer(i,f,op):
 g=layer();ql=ImageDraw.Draw(g); observed=[]
 for k,v in enumerate(BR[i]['dice']):
  p=world_pose(k,f)
  if not p:continue
  wx,wy,z,s,sz,a=p;x,y=mirror(wx,wy,op)
  cy=y-z
  ql.ellipse((x-13-z*.16,y+8-z*.02,x+13+z*.16,y+13+z*.04),fill=rgba('#1c1021',a*(.56-z*.010)))
  observed.append((k,v,p,x,y,cy))
 for k,v,p,x,y,cy in observed:
  wx,wy,z,s,sz,a=p; hit=CONTACT[k]; settle=(FIRST,SECOND)[k]
  for impact,strength in ((hit,1),(settle,.45)):
   if impact<=f<impact+8:
    u=sm(impact,impact+8,f); f0=1-u
    rr=6+13*u
    ql.arc((x-rr,y+9-rr/3,x+rr,y+9+rr/3),0,360,fill=rgba(CREAM,.76*f0*strength),width=1)
    for a0 in (1.03,2.3,3.7,5.3):
     xx=x+cos(a0)*(8+15*u);yy=y+10+sin(a0)*(3+7*u)-3*sin(pi*u)
     diamond(ql,xx,yy,1,CREAM,.79*f0*strength)
  tile=dice.image(sz,1 if k else 3,v,s,True,k)
  fit(g,al(tile,a),x-sz/2,cy-sz/2)
 # Full-board overlay, safe at the exact active-board edge.
 return g.crop((X,Y,X+320,Y+320))
def public(im,i,f):
 d=ImageDraw.Draw(im);t=public_total(i,f);accent=CUES[i]
 if t:
  box(d,76,493,208,62,'#171524',accent,6)
  tx(d,(180,506),'TỔNG ĐIỂM · PHE TRẮNG',8,SUB,True,'mm')
  tx(d,(180,529),t,25,accent,True,'mm')
  q=1-sm(TALLY+2,TALLY+9,f)
  if q>0:
   g=layer();e=ImageDraw.Draw(g)
   for x in (88,272):diamond(e,x,545,2,accent,q)
   im.alpha_composite(g)
 elif f>=17:
  tx(d,(180,525),'ĐANG LĂN TRÊN BÀN',10,SUB,True,'mm')
 else:
  tx(d,(180,525),'Phe Trắng tung hai xúc xắc',10,SUB,True,'mm')
def result(im,ii,f):
 if f<EFFECT:return
 c=CUES[ii];d=ImageDraw.Draw(im);a=sm(EFFECT,EFFECT+4,f)
 if ii==0:
  box(d,24,597,67,41,'#342233','#946173',5)
  d.ellipse((34,605,54,625),outline='#eda0ad',width=1)
  d.line((37,623,51,608),fill='#ff7b7e',width=2)
  tx(d,(71,616),'KẾ',9,CREAM,True,'mm')
 elif ii==1:
  aa='#4f355e';box(d,24,600,58,35,aa,'#aa78bf',5)
  fit(im,asset('icons/fear.png').resize((15,15),Image.Resampling.NEAREST),30,610)
  tx(d,(62,617),'3–4',10,PINK,True,'mm')
 elif ii==2:
  for x,head,num,ac in [(23,'DÙNG THẺ','+1',AQUA),(274,'NĂNG LƯỢNG','+2',GOLD)]:
   box(d,x,600,64,36,'#252b39',ac,5)
   tx(d,(x+32,606),head,7,SUB,True,'ma');tx(d,(x+32,616),num,13,ac,True,'ma')
 elif ii==3:
  box(d,24,599,68,39,'#27344a','#749be0',5)
  i=asset('pieces/wn.png').resize((18,18),Image.Resampling.NEAREST)
  fit(im,i,29,606);tx(d,(68,614),'+1',14,BLUE,True,'mm')
 elif ii==4:
  # Option is only highlighted by an explicit choose preview, followed by a separate confirmed square.
  for k,(typ,name) in enumerate([('p','TỐT'),('n','MÃ'),('b','TƯỢNG')]):
   xx=23+106*k;sel=k==1 and f>=SELECT
   box(d,xx,596,101,41,'#342e41' if sel else '#232132',GOLD if sel else EDGE,4)
   fit(im,asset('pieces/w'+typ+'.png').resize((23,23),Image.Resampling.NEAREST),xx+8,604)
   tx(d,(xx+39,610),name,9,GOLD if sel else SUB,True)
   if sel and f>=SUMMON:tx(d,(xx+84,611),'D2',8,CREAM,True,'ma')
 if f<EFFECT+10:
  g=layer();e=ImageDraw.Draw(g);age=sm(EFFECT,EFFECT+9,f)
  for j in range(8):
   theta=j*pi/4
   diamond(e,180+cos(theta)*(40+37*age),523+sin(theta)*(15+13*age),1 if j%2 else 2,c,a*(1-age))
  im.alpha_composite(g)
def explain(ii,f):
 if f<TALLY:return ('LÁ MAY RỦI','Xúc xắc được đổ ra giữa bàn từ phía phe đánh lá.','Chưa hiện tổng khi xúc xắc còn lăn.')
 if f<EFFECT:return ('CHỐT KẾT QUẢ',f'Hai mặt đã dừng: tổng {BR[ii]["total"]}.','Phản hồi xuất hiện sau khi hiện tổng.')
 if ii==0:return (TITLES[ii],'Dấu gạch dành cho lượt kế tiếp của phe đánh lá.','Không mô phỏng đổi lượt ngay khi xúc xắc dừng.')
 if ii==1:return (TITLES[ii],'Mẫu đánh dấu Fear trên quân ở hàng 3 và 4.','Góc nhìn và thời lượng vẫn chờ chốt luật.')
 if ii==2:return (TITLES[ii],'Quyền dùng thẻ và năng lượng hiện ở hai dấu riêng.','Không phải thêm lượt đi quân hay tự rút bài ở mẫu này.')
 if ii==3:return (TITLES[ii],'Thêm quyền đi quân ngay, không thêm quyền đánh thẻ.','Không tự di chuyển quân trong mẫu.')
 if f<SELECT:return ('CHỌN TỐT, MÃ HOẶC TƯỢNG','Ba lựa chọn xuất hiện trước khi chọn ô.','Chưa có quân nào tự xuất hiện.')
 if f<SUMMON:return ('CHỌN MỘT Ô TRỐNG SÂN NHÀ','Mẫu chọn Mã rồi chọn D2 trong ba hàng sân nhà.','Các ô có quân không được chọn.')
 return ('MÃ XUẤT HIỆN Ở D2','Mã chỉ xuất hiện sau khi xác nhận một ô.','Đây là thế minh họa, không phải luật đã bật.')
def board(i,f,op):
 im=BASES[op].copy();fields(im,i,f);pieces(im,i,f,op)
 return im
def paint(i,f,force=None):
 op=opponent(i,f) if force is None else force
 im=board(i,f,op)
 static(im,i,f,op);shot(im,f,op)
 fit(im,dice_layer(i,f,op),X,Y);public(im,i,f);result(im,i,f)
 d=ImageDraw.Draw(im);head,a,b=explain(i,f);ink=CUES[i] if f>=EFFECT else CREAM
 tx(d,(24,660),head,10,ink,True)
 tx(d,(24,686),a,9,INK);tx(d,(24,701),b,8,SUB)
 return im.convert('RGB')
def build():
 global FEAR
 subprocess.run(['node',str(P/'bake-fear.mjs')],check=True)
 FEAR=(P/'native-fear.raw').read_bytes();assert len(FEAR)==50*2*6400
 frames=[paint(i,f) for i,n in enumerate(LENGTHS) for f in range(n)]
 # Pre-roll, totals, and outcome evidence kept at native resolution.
 marks=[(0,25),(0,50),(1,69),(2,61),(3,62),(4,63),(4,74),(4,91)]
 sheet=Image.new('RGB',(W*4,H*2),BG)
 for k,(i,f) in enumerate(marks):sheet.paste(frames[i*N+f],((k%4)*W,(k//4)*H))
 sheet.save(OUT/'proof.png')
 pair=Image.new('RGB',(W*2,H*2),BG)
 for row,f in enumerate((25,53)):
  for col in range(2):
   pair.paste(paint(PUBLIC,f,bool(col)),(W*col,H*row))
 pair.save(OUT/'proof-two-views.png')
 pal=sheet.resize((720,731),Image.Resampling.NEAREST).quantize(colors=256,method=Image.Quantize.MEDIANCUT)
 q=[f.quantize(palette=pal,dither=Image.Dither.NONE) for f in frames]
 fn=OUT/'WeirdChess-The-May-Rui-V2.gif'
 q[0].save(fn,save_all=True,append_images=q[1:],duration=40,loop=0,disposal=1,optimize=False)
 with Image.open(fn) as gif:
  checked=0
  for k in range(gif.n_frames):
   gif.seek(k); dt=gif.info['duration']; assert dt%40==0
   pix=gif.convert('RGB').tobytes()
   for _ in range(dt//40):
    assert q[checked].convert('RGB').tobytes()==pix,(k,checked)
    checked+=1
  enc=gif.n_frames
 assert checked==sum(LENGTHS)
 assert [sum(x['dice']) for x in BR]==[2,5,8,10,12]
 assert all(TALLY>z for z in (FIRST,SECOND)) and EFFECT>TALLY
 # Check world motion + presentation parity for both synchronized cameras.
 boxboard=(X,Y,X+320,Y+320); wipes=0; no_overlay=0; pristine=0
 pristineboards=[board(0,0,side).convert('RGB').crop((0,88,360,448)) for side in (False,True)]
 for i,n in enumerate(LENGTHS):
  for f in range(n):
   op=opponent(i,f); ids=[k for k in range(2) if world_pose(k,f)]
   overlays=[dice_layer(i,f,o) for o in (False,True)]
   unchanged=board(i,f,op).convert('RGB')
   base_diff=ImageChops.difference(unchanged.crop((0,88,360,448)),pristineboards[op]).getbbox()
   if not base_diff: pristine+=1
   elif i==1 and f>=EFFECT:
    assert base_diff[0]>=X and base_diff[2]<=X+320 and base_diff[1]>=180 and base_diff[3]<=260,(i,f,base_diff)
   elif i==4 and SELECT<=f<SUMMON:
    assert base_diff[1]>=220 and base_diff[3]<=340 and base_diff[0]>=X and base_diff[2]<=X+320,(i,f,base_diff)
   elif i==4 and f>=SUMMON:
    x,y=loc('d2');assert x<=base_diff[0]<base_diff[2]<=x+40 and y-88<=base_diff[1]<base_diff[3]<=y-48,(i,f,base_diff)
   else: raise AssertionError((i,f,base_diff))
   composed=unchanged.convert('RGBA');fit(composed,overlays[op],X,Y)
   composed=composed.convert('RGB'); full=frames[i*N+f]
   assert composed.crop((0,88,360,448)).tobytes()==full.crop((0,88,360,448)).tobytes(),(i,f)
   if not ids:
    assert all(g.getbbox() is None for g in overlays)
    no_overlay+=1
   else:
    assert all(g.getbbox() for g in overlays)
    wipes+=1
   if f<TALLY: assert public_total(i,f) is None
   else: assert public_total(i,f).endswith(f'= {BR[i]["total"]}')
   if f in (TALLY,53):
    assert all(world_pose(k,f)[3]==1 for k in ids) and len(ids)==2
    fa=paint(i,f,False).crop((75,491,286,556));fb=paint(i,f,True).crop((75,491,286,556))
    assert fa.tobytes()==fb.tobytes(),(i,f)
    for k in ids:
     x,y,z,spin,sz,a=world_pose(k,f)
     assert z==0 and a==1 and spin==1
     p1=mirror(x,y);p2=mirror(x,y,True)
     assert 140<=x<=220 and 215<=y<=275
     def face_at(img,xy):
      ix,iy=xy
      return img.crop((ix-15-X,iy-15-Y,ix+15-X,iy+8-Y)).tobytes()
     assert face_at(overlays[0],p1)==face_at(overlays[1],p2),(i,f,k)
   if f==CLEAR:assert not ids
 for k in range(2):
  assert world_pose(k,(17,19)[k])[1]>395 and world_pose(k,25)[2]>16
  assert world_pose(k,CONTACT[k])[2]==0 and world_pose(k,CONTACT[k]+2)[2]>0
  assert world_pose(k,(FIRST,SECOND)[k])[2]==0
 assert TALLY<CUT<CLEAR and CUT>max(FIRST,SECOND)
 for i,n in enumerate(LENGTHS):
  for f in range(n):
   h,a,b=explain(i,f)
   assert font(10,True).getlength(h)<310 and font(9).getlength(a)<312 and font(8).getlength(b)<312,(i,f)
 ICON.save(OUT/'the-may-rui-icon-32.png');SMALL.save(OUT/'the-may-rui-icon-nho-16.png');cardface('fortune').save(OUT/'the-may-rui-card-preview.png')
 meta={'file':fn.name,'sha256':sha256(fn.read_bytes()).hexdigest(),'bytes':fn.stat().st_size,'size':[W,H],'fps':FPS,'samples':checked,'physicalFrames':enc,'durationMs':checked*40,
       'independentIllustrations':[x['dice']+[x['total']] for x in BR],'publicArithmeticAndVisiblePipParityChecks':10,'safeBoardCompositionSamples':checked,'unchangedUnderlyingBoardSamples':pristine,'physicalDiceOverlaySamples':wipes,'noDiceOverlaySamples':no_overlay,'sharedCameraEvidence':'same preset, ordered faces, timestamps, and total; board rotated for Black',
       'canonicalFearRawSHA256':sha256(FEAR).hexdigest(),'scope':FIX['scope']}
 (OUT/'verify.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n');print(meta)
if __name__=='__main__':build()
