"""Offline 360px WeirdChess Đánh Cắp V2 review, using the original board/card assets."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageChops
from functools import lru_cache
from math import sin,cos,pi,hypot
from bisect import bisect_left
from hashlib import sha256
import json,sys
P=Path(__file__).resolve().parent
A=P/'assets'; O=Path(sys.argv[1]) if len(sys.argv)>1 else P.parent
O.mkdir(exist_ok=True,parents=True)
F=json.loads((P/'fixture.json').read_text())
N=F['framesPerView']; SEL=F['selectionStart']; PICK=F['anonymousPick']; TAKE=F['acceptedTransfer']; LAND=F['arrival']; FACE=F['privateFaceFirst']
W,H=360,728; X,Y,T=20,186,40
BG='#151820'; PANEL='#222530'; LINE='#48515f'; INK='#fff1de'; QUIET='#c3bac0'
MINT='#83d8c5'; WHITE='#e4fff2'; GREEN='#469b96'; DEEP='#1a4d52'; GOLD='#e6bd80'; DARK='#111720'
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
def path(d,pts,c,w=1,a=1):d.line([(round(x),round(y)) for x,y in pts],fill=color(c,a),width=w)
def dia(d,x,y,r,c,a=1):
 x,y,r=round(x),round(y),round(r)
 d.polygon([(x-r,y),(x,y-r),(x+r,y),(x,y+r)],fill=color(c,a))
def loc(s):return X+(ord(s[0])-97)*40,Y+(8-int(s[1]))*40
def blank():return Image.new('RGBA',(W,H))
def corner(d,box,c=MINT,n=6,w=1):
 x,y,r,b=box
 for xx,yy,dx,dy in [(x,y,1,1),(r,y,-1,1),(x,b,1,-1),(r,b,-1,-1)]:
  path(d,[(xx+dx*n,yy),(xx,yy),(xx,yy+dy*n)],c,w)
def icon(n):
 i=Image.new('RGBA',(n,n));d=ImageDraw.Draw(i)
 r=lambda p:round(p*n/32)
 def pts(xs):return [(r(x),r(y)) for x,y in xs]
 d.polygon(pts([(2,9),(8,3),(24,3),(30,9),(30,23),(24,29),(8,29),(2,23)]),fill='#1e2932',outline='#50988f')
 d.polygon(pts([(12,6),(21,6),(21,18),(12,18)]),fill='#172533',outline='#f4cf91')
 d.polygon(pts([(15,9),(18,9),(18,14),(15,14)]),fill='#4c776d')
 w=max(1,r(2))
 d.line(pts([(26,11),(27,17),(24,22),(19,24),(9,24),(9,20)]),fill=WHITE,width=w)
 d.line(pts([(6,22),(9,19),(12,22)]),fill=MINT,width=w)
 return i
IC=icon(32); SMALL=icon(16)
SECRET={'stun':('CHOÁNG','control'), 'weaken':('SUY GIẢM','debuff'), 'cool':('HẠ NHIỆT','support'), 'expose':('LỘ DIỆN','special'), 'cleanse':('THANH TẨY','support')}
@lru_cache(None)
def face(name):
 if name=='back':return asset('cards/back.png').resize((100,140),Image.Resampling.NEAREST)
 title,frame=('ĐÁNH CẮP','special') if name=='steal' else SECRET[name]
 im=asset(f'cards/frame-{frame}.png').copy();d=ImageDraw.Draw(im)
 tx(d,(50,11),title,9,MINT if name=='steal' else INK,True,'ma')
 if name=='steal':
  fit(im,IC.resize((48,48),Image.Resampling.NEAREST),26,31)
  tx(d,(50,103),'CHỌN LÁ ÚP',10,INK,True,'ma');tx(d,(50,118),'Miễn lượt',9,QUIET,False,'ma')
  fit(im,asset('cards/cost-free.png'),80,9)
 else:
  fit(im,asset('icons/'+name+'.png').resize((48,48),Image.Resampling.NEAREST),26,32)
 return im
def card(im,name,cx,cy,w=33,h=None,angle=0,a=1):
 w=max(1,round(w));h=max(1,round(h if h is not None else w*1.4))
 i=face(name).resize((w,h),Image.Resampling.NEAREST)
 if angle:i=i.rotate(angle,Image.Resampling.NEAREST,expand=True)
 if a<1:i.putalpha(i.getchannel('A').point(lambda v:round(v*cap(a))))
 fit(im,i,cx-i.width/2,cy-i.height/2)
def board():
 i=Image.new('RGBA',(W,H),BG);fit(i,asset('board/frame.png'),0,166);d=ImageDraw.Draw(i)
 for row in range(8):
  for col in range(8):
   parity=(row+col)%2
   sx,sy=X+40*col,Y+40*row
   fit(i,asset('board/'+('dark' if parity else 'light')+'.png'),sx,sy)
   c='#f2e9db' if parity else '#22232e'
   if col==0:tx(d,(sx+3,sy+2),str(8-row),8,c,True)
   if row==7:tx(d,(sx+32,sy+26),chr(97+col),8,c,True)
 for sq,c in {'h8':'bk','g7':'bp','c6':'bn','f5':'bp','b1':'wk','a2':'wp','c4':'wr','g3':'wn','e4':'wp'}.items():
  fit(i,asset('pieces/'+c+'.png'),*loc(sq))
 return i
BOARD=board()
def handline(d,x1,x2,y,bright=False):
 path(d,[(x1,y+7),(x1,y+4),(x1+5,y),(x2-5,y),(x2,y+4),(x2,y+7)],MINT if bright else LINE,a=.85)
def countbox(d,y,n):
 d.rounded_rectangle((306,y,338,y+23),3,fill='#1c232e',outline=LINE)
 tx(d,(322,y+3),str(n),11,WHITE,True,'ma')
def note(f,private,secret):
 if f<18:return 'LÁ ĐÁNH CẮP','Đánh thẻ không tốn lượt đi quân.','Trắng 3 lá · Đen 4 lá', 'CHƯA CHỌN'
 if f<SEL:return 'ĐÁNH LÁ','Chỉ lá Đánh Cắp được công khai.','Tay Trắng giảm 1 lá; lượt vẫn là Trắng.', 'LÁ ĐÁNH CẮP'
 if f<PICK:return ('CHỌN MỘT LÁ ÚP','Bảng chọn ẩn mặt và thứ tự tay thật.','Các lựa chọn chỉ là lá úp giống nhau.', 'CHỌN ẨN') if private else ('ĐỐI THỦ ĐANG CHỌN','Không hiện bảng chọn riêng của bên đánh lá.','Không lộ vị trí hay mặt bài bị chọn.', 'CÔNG KHAI')
 if f<TAKE:return ('ĐÃ CHỌN MỘT LÁ ÚP','Lựa chọn vẫn úp cho đến lúc nhận.','Chưa có thay đổi số lá.', 'CHỜ XÁC NHẬN') if private else ('CHỜ XÁC NHẬN','Không hiện lựa chọn hoặc vị trí thật.','Chưa có thay đổi số lá.', 'CÔNG KHAI')
 if f<LAND:return 'MỘT LÁ ĐANG CHUYỂN','Lá bị lấy đi vẫn úp suốt đường chuyền.','Không phải hiệu ứng tác động ô cờ.', 'ĐEN CÒN 3 LÁ'
 if not private:return 'ĐỐI THỦ ĐÃ NHẬN MỘT LÁ','Chỉ có số lá thay đổi; mặt bài không lộ.','Tay Trắng 3 · Tay Đen 3. Vẫn lượt Trắng.', 'MẶT BÀI ẨN'
 if f<FACE:return 'LÁ ĐÃ VỀ TAY','Chỉ lật sau khi lá đã tới tay bên nhận.','Vẫn lượt Trắng; chưa đánh lá vừa lấy.', 'TRẮNG CÓ 3 LÁ'
 return 'CHỦ MỚI THẤY MẶT BÀI',f'Trong mẫu, lá nhận được là {SECRET[secret][0].title()}.','Không lật lá này ở góc nhìn đối thủ.', 'ĐÃ NHẬN 1 LÁ'
# Single continuous right-hand ribbon with common tangent at each cubic join.
# Arc length is sampled separately so the card has no speed spike at a join.
CURVES=(((306.,120.),(338.,119.),(349.8,146.),(349.8,180.)),
        ((349.8,180.),(349.8,282.),(349.8,417.),(349.8,519.)),
        ((349.8,519.),(349.8,553.),(310.,573.),(267.,570.)))
def cubic(a,b,c,d,t):
 u=1-t
 return tuple(u*u*u*a[i]+3*u*u*t*b[i]+3*u*t*t*c[i]+t*t*t*d[i] for i in range(2))
def trajectory():
 points=[cubic(*p,j/100) for p in CURVES for j in range(100)]+[CURVES[-1][-1]]
 lengths=[0.]
 for a,b in zip(points,points[1:]):
  lengths.append(lengths[-1]+hypot(b[0]-a[0],b[1]-a[1]))
 return points,lengths
POINTS,ARC=trajectory()
L=ARC[-1]
def track(f):
 t=cap((f-TAKE)/(LAND-TAKE))
 # Gradual pull at the source, strong middle motion, ease out as the card nests.
 # This is a monotone blend of linear and sinusoidal, with no midpoint velocity break.
 distance=L*(.24*t+.76*(.5-.5*cos(pi*t)))
 j=min(len(ARC)-1,max(1,bisect_left(ARC,distance)))
 a,b=POINTS[j-1:j+1]; u=(distance-ARC[j-1])/(ARC[j]-ARC[j-1])
 x,y=(a[k]+(b[k]-a[k])*u for k in range(2))
 return x,y,t
def dimensions(x,y,t):
 # Curved yaw lets the generic back settle first, opening it again only after the gutter.
 in_board=sm(121,164,y)*(1-sm(520,544,y))
 lean=(6+9*sin(pi*min(1,4*t)))*(1-in_board)*(1-sm(.72,1,t))
 lean+=2*sin(t*2*pi)*(1-sm(.80,1,t))
 w=(28+13*sm(.79,1,t))*(1-in_board)+15.4*in_board
 h=36+17*sm(.75,1,t)
 wiggle=.7*sin(t*2*pi)*sin(t*pi)
 return w,h,lean,wiggle
def moving_back(x,y,t):
 # Warp the back itself by a subpixel amount, never selecting a face. Render locally at 3×.
 # Only the rail card needs this transform; all static cards remain native pixel art.
 w,h,lean,bend=dimensions(x,y,t);scale=3
 w0,h0=round(w*scale),round(h*scale)
 im=face('back').resize((w0,h0),Image.Resampling.NEAREST)
 body=Image.new('RGBA',(w0+6,h0))
 for j in range(h0):
  yy=j/max(1,h0-1)
  shift=round(3+scale*bend*sin(pi*yy))
  body.paste(im.crop((0,j,w0,j+1)),(shift,j))
 tilt=body.rotate(lean,Image.Resampling.BICUBIC,expand=True)
 return tilt.resize((round(tilt.width/scale),round(tilt.height/scale)),Image.Resampling.LANCZOS)
def flight(im,f):
 if not TAKE<=f<LAND:return
 layer=blank(); d=ImageDraw.Draw(layer)
 x,y,t=track(f)
 # Fading tapered tail drawn as cross-section strips of the continuous path.
 # Softer internal highlight echoes the trail without a solid, mechanical rail.
 prev=None
 trail=6.6
 for n in range(49):
  v=n/48
  q=max(TAKE,f-trail*(1-v)); px,py,_=track(q)
  p0=track(max(TAKE,q-.25));p1=track(min(LAND,q+.25))
  dx=p1[0]-p0[0];dy=p1[1]-p0[1];ln=max(.01,hypot(dx,dy))
  ow=(.25+2.7*v**.86)*(1-.64*sm(.83,1,t))
  itm=(px,py,-dy/ln,dx/ln,ow)
  if prev is not None:
   for mul,col,alpha in [(1.75,DEEP,.24),(1.0,GREEN,.35),(.64,MINT,.69),(.24,WHITE,.84)]:
    def pts(z,m):
     xx,yy,nx,ny,w=z;return (xx+nx*w*m,yy+ny*w*m)
    d.polygon((pts(prev,mul),pts(itm,mul),pts(itm,-mul),pts(prev,-mul)),
              fill=color(col,alpha*v**.72*(1-sm(.87,1,t))))
  prev=itm
 for n in range(11):
  k=(n+1)/12; q=f-trail*(1-k)
  if q<=TAKE:continue
  px,py,_=track(q);p0=track(q-.25);p1=track(q+.25)
  dx=p1[0]-p0[0];dy=p1[1]-p0[1];ln=max(.01,hypot(dx,dy))
  ff=(2.3+3.4*sin(n*5+f*.13))*sin(pi*k)
  dia(d,px-dy/ln*ff,py+dx/ln*ff,1 if n in (6,10) else .6,
      WHITE if n in (6,10) else MINT,(.22+.43*k)*(1-sm(.89,1,t)))
 back=moving_back(x,y,t)
 lx,ly=round(x-back.width/2),round(y-back.height/2)
 # Board playable pixels untouched. Actual card silhouette is also verified before compositing.
 visible=back.getbbox();x0,y0,x1,y1=visible
 assert lx+x0>=0 and lx+x1<=W and ly+y0>=0 and ly+y1<=H, ('flight clipped to screen',f)
 if ly+y0<506 and ly+y1>186:
  crossing=back.crop((0,max(0,186-ly),max(0,min(back.width,340-lx)),min(back.height,506-ly)))
  assert not crossing.getchannel('A').getbbox(), ('flight implies board target',f,lx,ly,back.size)
 path_layer=Image.new('RGBA',(W,H)); fit(path_layer,back,lx,ly)
 layer.paste((0,0,0,0),(20,186,340,506))
 im.alpha_composite(layer);im.alpha_composite(path_layer)
def burst(im,x,y,age,kind='mint'):
 if not 0<=age<14:return
 l=blank();d=ImageDraw.Draw(l)
 p=age/14;g=MINT if kind=='mint' else GOLD
 for j in range(9):
  a=2*pi*j/9;c=x+cos(a)*(13+18*p);s=y+sin(a)*(13+12*p)
  dia(d,c,s,1+(j%3==1),WHITE if j%3 else g,(1-p)*.93)
 im.alpha_composite(l)
def base_text(d,f,private):
 tx(d,(15,9),'WEIRDCHESS  /  THẺ ĐẶC BIỆT',9,MINT,True)
 tx(d,(15,25),'Đánh Cắp',25,INK,True)
 tx(d,(15,59),'Mẫu VFX · 25 FPS · Miễn lượt',9,QUIET)
 d.rounded_rectangle((227,29,346,62),4,fill='#252831',outline=LINE)
 tx(d,(286,36),'01 / BÊN ĐÁNH LÁ' if private else '02 / PHẦN CÔNG KHAI',8,WHITE,True,'ma')
 tx(d,(286,49),'Góc nhìn riêng' if private else 'Phần cả hai bên thấy',8,QUIET,False,'ma')
 d.rounded_rectangle((14,78,346,155),5,fill=PANEL,outline=LINE)
 d.rounded_rectangle((14,535,346,604),5,fill=PANEL,outline=LINE)
 tx(d,(23,84),'TAY ĐEN',9,QUIET,True)
 tx(d,(23,542),'TAY TRẮNG',9,QUIET,True)
 countbox(d,84,4 if f<TAKE else 3)
 own=3 if f<18 or f>=LAND else 2
 countbox(d,542,own)
 if f<TAKE:tx(d,(322,111),'LÁ ÚP',7,QUIET,True,'ma')
 if not private:tx(d,(322,571),'LÁ ÚP',7,QUIET,True,'ma')
def render(f,private,secret):
 im=BOARD.copy();d=ImageDraw.Draw(im);base_text(d,f,private)
 choose=private and SEL<=f<TAKE
 # Opposing hand is collapsed to a schematic bank, not real slots.
 if choose:
  tx(d,(180,84),'CHỌN ẨN · KHÔNG THEO VỊ TRÍ TAY',8,QUIET,True,'ma')
  for j,x in enumerate((109,155,201,247)):
   active=j==2 and f>=52
   lift=6*sm(51,57,f) if active else 0
   cy=124-lift
   if active:corner(d,(x-20,cy-24,x+20,cy+24),MINT,7,2)
   card(im,'back',x,cy,29,40)
 else:
  # Single symmetric stack silhouette. No individual back or source-slot visually identified.
  for j in range((4 if f<TAKE else 3)-1,-1,-1):
   card(im,'back',179+(j-1)*5,122+(j-1)*2,26,36,0)
  if not private and SEL<=f<TAKE:tx(d,(92,128),'CHỌN ẨN',8,QUIET,True,'ma')
 if TAKE<=f<99:
  # A neutral socket at the rail, detached from actual hand location.
  corner(d,(287,97,324,143),MINT,6,1)
  if private:tx(d,(272,120),'RÚT 1',8,MINT,True,'ra')
 if private:
  for name,x in [('cleanse',134),('cool',198)]:
   card(im,name,x,571,36,50,0)
  if f<18:
   if f>5:corner(d,(247,545,287,596),GOLD,7,1)
   card(im,'steal',267,571,35,48)
 else:
  for j in range((3 if f<18 or f>=LAND else 2)-1,-1,-1):
   card(im,'back',180+(j-1)*5,571+(j-1)*2,27,37,0)
 if 18<=f<SEL:
  k=sm(18,25,f);a=1-sm(26,32,f)
  burst(im,267-20*k,572-7*k,f-18,'gold')
  card(im,'steal',267-34*k,571-8*k,35+4*k,49+5*k,-10*k,a)
  tx(d,(81,574),'ĐÃ ĐÁNH',8,GOLD,True,'ma')
 if TAKE<=f<LAND:
  flight(im,f)
  if f<TAKE+9:burst(im,306,120,f-TAKE)
 if f>=LAND and not private:burst(im,267,570,f-LAND)
 if f>=LAND and private:
  burst(im,267,570,f-LAND)
  ready=f>=FACE
  age=f-FACE
  width=41
  if private and FACE-5<=f<=FACE+6:
   width=max(2,41*abs(cos((f-FACE+5)/11*pi)))
  card(im,secret if ready else 'back',267,570,width,53,0)
  if f>=FACE+6:corner(d,(245,543,290,597),MINT,6,1)
 d.rounded_rectangle((14,617,346,715),5,fill=PANEL,outline=LINE)
 title,l1,l2,tag=note(f,private,secret)
 tx(d,(24,626),title,11,WHITE,True)
 path(d,[(24,645),(336,645)],LINE)
 tx(d,(24,652),l1,9,INK)
 tx(d,(24,670),l2,9,QUIET)
 d.rounded_rectangle((24,691,175,706),3,fill='#1c3037',outline='#38605e')
 tx(d,(99,693),tag,8,WHITE,True,'ma')
 tx(d,(337,693),'TRẮNG VẪN ĐI · MẪU VFX',8,QUIET,True,'ra')
 return im.convert('RGB')
def verify():
 # Alter secret identity and category. The per-view fixture discloses it only after landing and reveal.
 for f in range(N):
  a=render(f,False,'stun')
  for ss in F['privacyMutation']:
   assert not ImageChops.difference(a,render(f,False,ss)).getbbox(),('public leak',f,ss)
  if f<FACE:
   a=render(f,True,'stun')
   for ss in F['privacyMutation']:
    assert not ImageChops.difference(a,render(f,True,ss)).getbbox(),('private early leak',f,ss)
 assert ImageChops.difference(render(FACE+8,True,'stun'),render(FACE+8,True,'weaken')).getbbox()
 assert FACE>=LAND>TAKE>PICK>=SEL
 actual=F['sourceHand'];assert (actual['opponentAfter'],actual['ownerAfterCast'],actual['ownerAfterTransfer'])==(4-1,3-1,3-1+1)
 assert not F['castSpendsTurn'] and F['activeSide']=='white'
def build():
 verify()
 frames=[render(f,b,'stun') for b in (True,False) for f in range(N)]
 rect=(20,186,340,506)
 expected=BOARD.convert('RGB').crop(rect)
 for f,z in enumerate(frames):
  assert ImageChops.difference(expected,z.crop(rect)).getbbox() is None,('board changed',f)
 sample=[9,26,58,68,94,114,141,N+58,N+94,N+141]
 sheet=Image.new('RGB',(W*5,H*2),BG)
 for j,f in enumerate(sample):sheet.paste(frames[f],((j%5)*W,(j//5)*H))
 sheet.save(O/'proof.png')
 pal=Image.new('P',(1,1));pal.putpalette((A/'v1-review.pal').read_bytes())
 q=[f.quantize(palette=pal,dither=Image.Dither.NONE) for f in frames]
 fn=O/'WeirdChess-The-Danh-Cap-V2.gif'
 q[0].save(fn,save_all=True,append_images=q[1:],duration=40,loop=0,disposal=1,optimize=False)
 gif=Image.open(fn);count=0
 for j in range(gif.n_frames):
  gif.seek(j);dt=gif.info['duration'];assert dt%40==0
  frame=gif.convert('RGB').tobytes()
  for _ in range(dt//40):
   assert frame==q[count].convert('RGB').tobytes(),('gif',j,count)
   count+=1
 assert count==2*N
 IC.save(O/'the-danh-cap-icon-32.png');SMALL.save(O/'the-danh-cap-icon-nho-16.png');face('steal').save(O/'the-danh-cap-card-preview.png')
 s={'name':fn.name,'sha256':sha256(fn.read_bytes()).hexdigest(),'bytes':fn.stat().st_size,'size':[W,H],'fps':25,'samples':count,'encodedFrames':gif.n_frames,'durationMs':count*40,
    'fixtures':F,'privacy':{'publicRGBComparisons':N*3,'ownerPreRevealRGBComparisons':FACE*3,'ownerSecretFirstSample':FACE,'noPositionMapping':True},'boardSamplesPixelIdentical':count,'trajectories':'continuous common-tangent cubic, arc-length motion, anonymous back only','transferFramesOnly':[TAKE,LAND-1], 'preservedReferencePalette':True}
 (O/'verify.json').write_text(json.dumps(s,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps(s,ensure_ascii=False))
if __name__=='__main__':build()
