"""Offline WeirdChess Thẻ Đôi V1 polish mockup, with repo's stock pixel art."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageChops
from functools import lru_cache
from math import sin,cos,pi
from hashlib import sha256
import json,sys
P=Path(__file__).resolve().parent
A=P/'assets'; O=Path(sys.argv[1]) if len(sys.argv)>1 else P.parent
O.mkdir(exist_ok=True,parents=True)
F=json.loads((P/'fixture.json').read_text()); CAST=F['acceptedCast']; QUAL=F['qualifiedPreview']; N=F['frames']
W,H=360,762; X,Y,T=20,146,40
BG='#151820'; PANEL='#232630'; LINE='#48515f'; INK='#fff1de'; QUIET='#c3bac0'
CYAN='#87ceff'; ICE='#e2f6ff'; BLUE='#549adb'; DEEP='#233f66'; GOLD='#e7bb76'; RICH='#19263b'; DARK='#111720'
def cap(t):return max(0,min(1,t))
def sm(a,b,t):
 t=cap((t-a)/(b-a));return t*t*(3-2*t)
def color(hex,a=1):
 h=hex.lstrip('#');return tuple(int(h[i:i+2],16) for i in (0,2,4))+(round(cap(a)*255),)
def fit(im,i,x,y):im.alpha_composite(i,(round(x),round(y)))
@lru_cache(None)
def asset(path):return Image.open(A/path).convert('RGBA')
@lru_cache(None)
def font(px,bold=False):return ImageFont.truetype(str(A/'fonts'/('NotoSans-Bold.ttf' if bold else 'NotoSans-Regular.ttf')),px)
def tx(d,xy,s,px=10,fill=INK,b=False,an=None):d.text(xy,s,font=font(px,b),fill=fill,anchor=an)
def ln(d,p,c,w=1,a=1):d.line([(round(x),round(y)) for x,y in p],fill=color(c,a),width=w)
def dia(d,x,y,r,c,a=1):
 x,y,r=round(x),round(y),round(r)
 d.polygon([(x-r,y),(x,y-r),(x+r,y),(x,y+r)],fill=color(c,a))
def loc(s):return X+(ord(s[0])-97)*40,Y+(8-int(s[1]))*40
def layer():return Image.new('RGBA',(W,H))
def ico(n):
 i=Image.new('RGBA',(n,n));d=ImageDraw.Draw(i)
 r=lambda p: round(p*n/32)
 def shape(points,fill,edge):d.polygon([(r(x),r(y)) for x,y in points],fill=fill,outline=edge)
 shape([(2,9),(8,3),(24,3),(30,9),(30,23),(24,29),(8,29),(2,23)],RICH,'#466891')
 shape([(8,12),(18,8),(23,19),(21,22),(12,26),(8,16)],'#284e76',CYAN)
 shape([(15,7),(23,7),(26,10),(26,21),(23,24),(15,24),(12,21),(12,10)],'#17273a','#bdedff')
 lw=max(1,r(2))
 d.line([(r(16),r(15)),(r(22),r(15))],fill=GOLD,width=lw)
 d.line([(r(19),r(12)),(r(19),r(18))],fill=GOLD,width=lw)
 return i
IC=ico(32);SMALL=ico(16)
@lru_cache(None)
def face(name):
 if name=='back':return asset('cards/back.png').resize((100,140),Image.Resampling.NEAREST)
 title,frame={'double':('THẺ ĐÔI','special'),'cleanse':('THANH TẨY','support'),'weaken':('SUY GIẢM','debuff')}[name]
 im=asset(f'cards/frame-{frame}.png').copy();d=ImageDraw.Draw(im)
 tx(d,(50,12),title,9,CYAN if name=='double' else INK,True,'ma')
 if name=='double':
  fit(im,IC.resize((48,48),Image.Resampling.NEAREST),26,32)
  tx(d,(50,103),'+1 DÙNG THẺ',10,INK,True,'ma');tx(d,(50,119),'Miễn lượt',9,QUIET,False,'ma')
  fit(im,asset('cards/cost-free.png'),80,9)
 else:
  fit(im,asset('icons/'+name+'.png').resize((46,46),Image.Resampling.NEAREST),27,33)
  tx(d,(50,108),'Miễn lượt' if name=='cleanse' else 'Tốn lượt',9,QUIET,False,'ma')
 return im
def card(im,name,cx,cy,w=33,h=None,angle=0,a=1):
 w=max(1,round(w));h=max(1,round(h if h is not None else w*1.4))
 i=face(name).resize((w,h),Image.Resampling.NEAREST)
 if angle:i=i.rotate(angle,Image.Resampling.NEAREST,expand=True)
 if a<1:i.putalpha(i.getchannel('A').point(lambda v:round(v*cap(a))))
 fit(im,i,cx-i.width/2,cy-i.height/2)
def sprite():
 i=Image.new('RGBA',(W,H),BG);fit(i,asset('board/frame.png'),0,126);d=ImageDraw.Draw(i)
 for row in range(8):
  for col in range(8):
   parity=(row+col)%2;sx,sy=X+40*col,Y+40*row
   fit(i,asset('board/'+('dark' if parity else 'light')+'.png'),sx,sy)
   c='#f2e9db' if parity else '#22232e'
   if col==0:tx(d,(sx+3,sy+2),str(8-row),8,c,True)
   if row==7:tx(d,(sx+32,sy+26),chr(97+col),8,c,True)
 for sq,c in F['board'].items():fit(i,asset('pieces/'+c+'.png'),*loc(sq))
 return i
BASE=sprite()
def cut(d,x,y,w,h,c=CYAN,a=1,fc=None):
 p=[(x+3,y),(x+w-5,y),(x+w,y+5),(x+w,y+h-4),(x+w-4,y+h),(x+4,y+h),(x,y+h-4),(x,y+3)]
 if fc:d.polygon(p,fill=color(fc,a*.83))
 ln(d,p+[p[0]],c,1,a)
def bracket(d,x,y,r,b,c=CYAN,a=1,n=6):
 for xx,yy,dx,dy in [(x,y,1,1),(r,y,-1,1),(x,b,1,-1),(r,b,-1,-1)]:
  ln(d,[(xx+dx*n,yy),(xx,yy),(xx,yy+dy*n)],c,1,a)
def static_ui(im,f):
 d=ImageDraw.Draw(im)
 tx(d,(15,9),'WEIRDCHESS  /  THẺ ĐẶC BIỆT',9,CYAN,True)
 tx(d,(15,24),'Thẻ Đôi',27,INK,True)
 tx(d,(15,60),'Mẫu VFX · 360 px · 25 FPS',9,QUIET)
 d.rounded_rectangle((243,25,346,64),4,fill=PANEL,outline=LINE)
 fit(im,SMALL,252,37);tx(d,(278,35),'+1 DÙNG THẺ',8,ICE,True)
 tx(d,(278,48),'Lá miễn lượt',8,QUIET)
 d.rounded_rectangle((14,78,346,118),5,fill=PANEL,outline=LINE)
 tx(d,(24,90),'TAY ĐEN',9,QUIET,True);tx(d,(331,90),'4 LÁ ÚP',9,QUIET,True,'ra')
 for j in range(3,-1,-1):card(im,'back',166+j*7,98+j%2,16,24)
 d.rounded_rectangle((14,518,346,632),5,fill=PANEL,outline=LINE)
 tx(d,(24,527),'TAY TRẮNG',9,INK,True)
 tx(d,(332,527),'3 LÁ' if f<CAST else '2 LÁ',9,QUIET,True,'ra')
 d.line((24,604,336,604),fill=LINE)
 tx(d,(24,611),'LƯỢT TRẮNG',9,INK,True)
 tx(d,(336,611),'NĂNG LƯỢNG  •  2',9,QUIET,True,'ra')
def dock(im,f):
 if f<CAST+30:return
 g=layer();d=ImageDraw.Draw(g);fade=sm(CAST+29,CAST+36,f);gl=sin(pi*sm(CAST+29,CAST+42,f))
 d.rounded_rectangle((44,471,316,494),4,fill=color('#10161f',fade*.90))
 cut(d,43,471,273,23,'#6192b8',fade,RICH)
 d.line((72,477,72,489),fill=color('#456184',fade))
 i=SMALL.copy();i.putalpha(i.getchannel('A').point(lambda v:round(v*fade)));fit(g,i,51,475)
 tx(d,(80,476),'QUYỀN DÙNG THẺ',10,color(ICE,fade),True)
 tx(d,(184,478),'ĐANG CHỜ',8,color('#b8cfdf',fade),True)
 cut(d,271,474,37,16,'#bcd9ef',fade,'#294b74')
 tx(d,(289,475),'+1',10,color(ICE,fade),True,'ma')
 if gl>0:
  for side in [-1,1]:
   x=180+side*121*gl
   ln(d,[(x,472),(x+side*8,472)],ICE,2,gl)
 im.alpha_composite(g)
def hand(im,f):
 d=ImageDraw.Draw(im);quiet=100<=f<140;qual=QUAL<=f<221
 for name,x in [('cleanse',101),('weaken',251)]:
  amp=(sm(100,105,f)*(1-sm(135,140,f))) if name=='cleanse' else (sm(QUAL,QUAL+7,f)*(1-sm(214,221,f)))
  y=548-6*amp
  if amp:
   bracket(d,x-28,522-6*amp,x+28,576-6*amp,CYAN if name=='weaken' else GOLD,amp,8)
  card(im,name,x,y,35,49)
 if f<CAST:
  k=sm(8,20,f); y=548-5*k
  bracket(d,156,519-4*k,204,577-4*k,CYAN,.45+.55*k,7)
  card(im,'double',180,y,36,50)
 if quiet:tx(d,(180,541),'XEM LÁ MIỄN LƯỢT',9,GOLD,True,'ma')
 if qual:
  tx(d,(174,535),'XEM ĐIỀU KIỆN',9,CYAN,True,'ma')
  tx(d,(174,553),'CHƯA ĐÁNH LÁ',8,QUIET,True,'ma')
def burst(im,f):
 age=f-CAST
 if not 0<=age<37:return
 g=layer();d=ImageDraw.Draw(g)
 if age<19:
  u=sm(0,18,age);x=180-33*sin(pi*u);y=543-60*u;
  for j in range(7):
   p=sm(0,18,max(0,age-j*.75));op=(1-j/8)*sin(pi*u)
   dia(d,180-33*sin(pi*p),543-60*p,1+(j==0),CYAN,op)
  im.alpha_composite(g);card(im,'double',x,y,36-11*u,50-18*u,-16*sin(pi*u),1-sm(14,19,age));g=layer();d=ImageDraw.Draw(g)
 if age>=12:
  p=sm(12,25,age);settle=sm(23,34,age);out=1-sm(26,37,age)
  # Two curved, separate ticket ghosts with chamfered corners. They pair into the right badge.
  for i,sg in enumerate((-1,1)):
   dx=180+sg*(47*sin(pi*p/1.35))*(1-settle)+(109*settle)
   dy=482+(i*11-3)*sin(pi*p)*(1-settle)
   cut(d,dx-10,dy-12,20,23,ICE if i else CYAN,out*sm(12,18,age),DEEP)
   ln(d,[(dx-5,dy-5),(dx+5,dy-5)],CYAN,1,out)
   ln(d,[(dx-3,dy+4),(dx+3,dy+4)],GOLD,1,out)
  for j in range(12):
   th=j*pi/6;u=cap((age-15)/20)
   dia(d,180+cos(th)*(18+47*u),483+sin(th)*(3+18*u),1+(j%3==0),CYAN if j%2 else ICE,out*sm(13,21,age))
  if 20<=age<31:tx(d,(183,484),'+1',14,color(ICE,sin(pi*sm(19,32,age))),True,'ma')
 im.alpha_composite(g)
def link(im,f):
 if not QUAL<=f<QUAL+28:return
 g=layer();d=ImageDraw.Draw(g)
 c=f-QUAL;u=sm(0,17,c); a=sm(0,5,c)*(1-sm(14,28,c))
 # Nonbinding eligibility preview, deliberately not depicted as a card played.
 for j in range(11):
  p=min(1,max(0,u-(10-j)*.03))
  if p<=0:continue
  x=289-37*p-6*sin(pi*p);y=495+24*p;
  dia(d,x,y,1 if j<9 else 2,ICE if j>7 else CYAN,a*(.3+j/15))
 im.alpha_composite(g)
def note(f):
 if f<CAST:return ('THẺ ĐÔI · MIỄN LƯỢT','Lá tạo quyền dùng thẻ, không thêm nước đi.','Năng lượng và lượt đi không đổi.','01 / CHỌN THẺ ĐÔI')
 if f<CAST+36:return ('LÁ RỜI TAY · DẤU ĐÔI TÁCH RA','Hai vé sáng tách rồi nhập vào dấu +1.','Quyền mới nằm ở cụm hành động, ngoài bàn.','02 / NHẬN QUYỀN DÙNG THẺ')
 if f<99:return ('CÓ +1 QUYỀN DÙNG THẺ','Dấu đang chờ lá tốn lượt tiếp theo.','Không phải đồng hồ đếm và không cộng năng lượng.','03 / ĐANG CHỜ')
 if f<QUAL:return ('LÁ MIỄN LƯỢT KHÔNG KÍCH HOẠT','Xem Thanh Tẩy: dấu +1 vẫn ở trạng thái chờ.','Không đánh thêm lá trong đoạn minh họa này.','04 / CHƯA ĐỦ ĐIỀU KIỆN')
 return ('XEM TRƯỚC LÁ TỐN LƯỢT','Suy Giảm là ví dụ có thể kích hoạt quyền +1.','Chưa đánh Suy Giảm, chưa chuyển lượt.','05 / CHỈ XEM TRƯỚC')
def render(f):
 im=BASE.copy();static_ui(im,f)
 controls=layer();hand(controls,f);dock(controls,f);burst(controls,f);link(controls,f);controls.paste((0,0,0,0),(0,0,360,462));fit(im,controls,0,24)
 d=ImageDraw.Draw(im);d.rounded_rectangle((14,646,346,749),5,fill=PANEL,outline=LINE)
 t,a,b,s=note(f);tx(d,(24,655),t,11,ICE,True)
 d.line((24,675,336,675),fill=LINE)
 tx(d,(24,682),a,9,INK);tx(d,(24,699),b,9,QUIET)
 tx(d,(24,730),s,8,CYAN,True);tx(d,(336,730),'MẪU VFX',8,QUIET,True,'ra')
 return im.convert('RGB')
def build():
 frames=[render(f) for f in range(N)]
 rect=(0,126,360,486); old=BASE.convert('RGB').crop(rect)
 for f,z in enumerate(frames):assert not ImageChops.difference(old,z.crop(rect)).getbbox(),f
 assert F['ownerHandAfter']==[x for x in F['ownerHandBefore'] if x!='double']
 assert F['activeSide']=='white' and F['energy']==2 and F['opponentHandCount']==4
 chosen=[12,42,55,90,113,164,195,231]
 sheet=Image.new('RGB',(W*4,H*2),BG)
 for j,f in enumerate(chosen):sheet.paste(frames[f],((j%4)*W,(j//4)*H))
 sheet.save(O/'proof.png')
 # Global reproducible palette. Reserve wide colors from compact representative tiles.
 thumb=sheet.resize((720,762),Image.Resampling.NEAREST)
 pal=thumb.quantize(colors=256,method=Image.Quantize.MEDIANCUT)
 q=[f.quantize(palette=pal,dither=Image.Dither.NONE) for f in frames]
 fn=O/'WeirdChess-The-Doi-V1.gif'
 q[0].save(fn,save_all=True,append_images=q[1:],duration=40,loop=0,disposal=1,optimize=False)
 gif=Image.open(fn);count=0
 for j in range(gif.n_frames):
  gif.seek(j);dt=gif.info['duration'];assert dt%40==0
  frame=gif.convert('RGB').tobytes()
  for _ in range(dt//40):
   assert frame==q[count].convert('RGB').tobytes(),('gif',j,count)
   count+=1
 assert count==N
 b0=q[0].convert('RGB').crop(rect)
 assert all(not ImageChops.difference(b0,f.convert('RGB').crop(rect)).getbbox() for f in q)
 # Verify composed glyphs and copy do not extend beyond safe bounds.
 for f in chosen:
  t,a,b,s=note(f)
  assert font(11,True).getlength(t)<312
  assert max(font(9).getlength(a),font(9).getlength(b))<312
 IC.save(O/'the-doi-icon-32.png');SMALL.save(O/'the-doi-icon-nho-16.png');face('double').save(O/'the-doi-card-preview.png')
 s={'name':fn.name,'sha256':sha256(fn.read_bytes()).hexdigest(),'bytes':fn.stat().st_size,'size':[W,H],
    'fps':25,'samples':count,'encodedFrames':gif.n_frames,'durationMs':count*40,
    'exactDecodedTimeline':True,'boardAndDecorativeFramePixelIdentical':count,
    'castFrame':CAST,'nextEligiblePreviewFrame':QUAL,'activeSide':'white throughout','energy':2,
    'ownerHandCounts':[3,2],'opponentHandCounts':[4,4],'scope':'offline VFX only; no subsequent play or turn order asserted'}
 (O/'verify.json').write_text(json.dumps(s,ensure_ascii=False,indent=2)+'\n');print(json.dumps(s,ensure_ascii=False))
if __name__=='__main__':build()
