from pathlib import Path
from functools import lru_cache
from math import sin,cos,pi,exp
import json,sys
from PIL import Image,ImageDraw,ImageFont,ImageChops
from die import image as die, save_icons
HERE=Path(__file__).resolve().parent
OUT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else HERE.parent
OUT.mkdir(exist_ok=True,parents=True)
AS=HERE/'assets'; save_icons(AS)
W,H=360,574;BX,BY,T=20,108,40; N=263
BG='#12131f';PANEL='#1c1d32';LINE='#393653';INK='#f7f1e3';SUB='#b9b4cc'
LAV='#c8b7ff';VIO='#9f8ae6';GOLD='#ffe3a2';TEAL='#91e6ce'
FEN='7k/ppp1pp1p/8/8/3P4/8/PPP1PP2/K7 w - - 0 1'
W_TURNS=[(26,'a2a3'),(32,'b2b3'),(38,'c2c3'),(44,'e2e3'),(50,'a3a4'),(91,'b3b4'),(97,'c3c4'),(103,'e3e4'),(109,'f2f3'),(115,'f3f4')]
B_TURNS=[(29,'b7b6'),(35,'a7a6'),(41,'c7c6'),(47,'e7e6'),(89,'b6b5'),(94,'a6a5'),(100,'c6c5'),(106,'e6e5'),(112,'f7f6'),(154,'f6f5')]
R1=(50,74,79,1,3);R2=(115,139,144,3,4)
M1=(175,189,'d4','d7',3); M2=(220,232,'d7','d3',4)
BLACK_REPLY=(194,202,'h7','h6')

PIECES={p.stem:Image.open(p).convert('RGBA') for p in (AS/'pieces').glob('*.png')}
TILES=[Image.open(AS/'board'/f).convert('RGBA') for f in ['light.png','dark.png']]
MAIN=Image.open(AS/'gambler.png').convert('RGBA');MICRO=Image.open(AS/'small-gambler.png').convert('RGBA')
BASE=Image.new('RGBA',(W,H),BG); BASE.alpha_composite(Image.open(AS/'board/frame.png').convert('RGBA'),(0,88))
for r in range(8):
 for c in range(8):BASE.alpha_composite(TILES[(r+c)%2],(BX+c*T,BY+r*T))
@lru_cache(None)
def font(n,b=False):return ImageFont.truetype(str(AS/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),n)
def clamp(a):return max(0,min(1,a))
def smooth(a,b,t):
 q=clamp((t-a)/(b-a));return q*q*(3-2*q)
def rgb(s):return tuple(int(s[n:n+2],16) for n in (1,3,5))
def color(s,a=1):return rgb(s)+(round(clamp(a)*255),)
def loc(s):return BX+(ord(s[0])-97)*T,BY+(8-int(s[1]))*T
def center(s):x,y=loc(s);return x+20,y+20
def bl(x,y):return x-BX,y-BY
def pos(s,d,q):return tuple(round(a+q*(b-a)) for a,b in zip(loc(s),loc(d)))
def fit(im,layer,x,y):
 # crop only against the entirety of the rendered UI; board tiles remain untouched.
 x,y=round(x),round(y);b=(max(0,-x),max(0,-y),min(layer.width,im.width-x),min(layer.height,im.height-y))
 if b[2]>b[0] and b[3]>b[1]:im.alpha_composite(layer.crop(b),(x+b[0],y+b[1]))
d=ImageDraw.Draw(BASE)
for k in range(8):
 d.text((BX+2,BY+1+k*T),str(8-k),font=font(8,True),fill='#242f3c' if k%2==0 else '#eddfd5')
 d.text((BX+32+k*T,BY+306),chr(97+k),font=font(8,True),fill='#eddfd5' if k%2==0 else '#242f3c')

def pawns():
 return {**{x:'wp' for x in ['a2','b2','c2','e2','f2']},**{x:'bp' for x in ['a7','b7','c7','e7','f7','h7']}}
def position(f):
 board=pawns();steps=sorted(W_TURNS+B_TURNS)
 for k,s in steps:
  if f<k:break
  u,v=s[:2],s[2:];assert v not in board
  board[v]=board.pop(u)
 moving=None
 if f>=BLACK_REPLY[0]:
  a,b,s,e=BLACK_REPLY
  k=board.pop(s)
  if f>=b:board[e]=k
  else:moving=(k,pos(s,e,smooth(a,b,f)))
 return board,moving
def state(f):
 tick=sum(f>=k for k,_ in W_TURNS)+int(f>=M1[1])+int(f>=M2[1])
 if f<R1[2]:queue=[]
 elif f<R2[2]:queue=[3]
 elif f<M1[1]:queue=[3,4]
 elif f<M2[1]:queue=[4]
 else:queue=[]
 return tick,queue

def guides(im,f):
 l=Image.new('RGBA',(320,320));d=ImageDraw.Draw(l)
 def corner(s,t,c,a,k=3):
  x,y=bl(*loc(s))
  for u,v,di,dj in [(k,k,1,1),(39-k,k,-1,1),(k,39-k,1,-1),(39-k,39-k,-1,-1)]:
   d.line([(x+u+di*t,y+v),(x+u,y+v),(x+u,y+v+dj*t)],fill=color(c,a),width=2)
 if f<26 or f>=237:
  at='d4' if f<26 else 'd3';x,y=bl(*center(at))
  z=smooth(0,12,f)*(1-smooth(18,25,f)) if f<26 else smooth(235,246,f)
  for u,v in [(-1,-1),(0,-1),(1,-1),(-1,0),(1,0),(-1,1),(0,1),(1,1)]:
   p,q=x+u*40,y+v*40
   # By end, skip ally/opponent occupancy (so the visual doesn't suggest a capture or jump).
   sq=chr(ord(at[0])+u)+str(int(at[1])-v)
   if sq in ('a1','h8') or sq in position(f)[0]:continue
   d.ellipse((p-2,q-2,p+2,q+2),fill=color(LAV,z*.78))
  corner(at,7,LAV,z*.94)
 for a,b,s,e,number in [M1,M2]:
  start=a-23 if number==3 else a-16
  z=smooth(start,start+7,f)*(1-smooth(a,b+4,f))
  if z<=.01:continue
  u,v=bl(*center(s));x,y=bl(*center(e))
  dx,dy=(x-u)/number,(y-v)/number
  corner(s,7,LAV,z,2);corner(e,8,TEAL,z,3)
  for j in range(1,number+1):
   p,q=round(u+j*dx),round(v+j*dy)
   c=TEAL if j==number else LAV
   d.rectangle((p-18,q-18,p+18,q+18),fill=color(c,z*(.20 if j==number else .09)))
   d.line([(p,q-6),(p+6,q),(p,q+6),(p-6,q),(p,q-6)],fill=color(c,z*.86),width=1)
   d.text((p+4,q+7),str(j),font=font(8,True),fill=color(c,z*.92))
  for j in range(6,number*8-4):
   p,q=round(u+j*dx/8),round(v+j*dy/8)
   if j%3:
    d.rectangle((p,q,p+1,q+1),fill=color(TEAL,z*.76))
 im.alpha_composite(l,(BX,BY))

def motion(f):
 for a,b,s,e,n in [M1,M2]:
  if a<=f<b:return pos(s,e,smooth(a,b,f)), (a,b,s,e,n)
 if f<M1[0]:return loc('d4'),None
 if f<M2[0]:return loc('d7'),None
 return loc('d3'),None
def trace(im,f,p,meaning):
 if not meaning:return
 a,b,s,e,n=meaning;u=smooth(a,b,f)
 z=sin(pi*u)
 x,y=p;x+=20;y+=31
 xs,ys=loc(s);xe,ye=loc(e);vx=(xe-xs)/(40*n);vy=(ye-ys)/(40*n)
 l=Image.new('RGBA',(320,320));d=ImageDraw.Draw(l)
 x,y=bl(x,y)
 for i in (-2,0,2):
  reach=6+(19 if i==0 else 12)*z
  qx,qy=x+vy*i-vx*6,y-vx*i-vy*6
  d.line([(qx,qy),(qx-vx*reach,qy-vy*reach)],fill=color(TEAL if i==0 else LAV,z*(.72 if i==0 else .42)),width=2 if i==0 else 1)
 im.alpha_composite(l,(BX,BY))

def gas_color(tau):
 if tau>=4:
  return '#9d6438','#eab365','#fff5cb'
 if tau>0:
  return '#211a29','#493c59','#a69ab6'
 return '#30313d','#5e5c6a','#a6a6bc'

def aura(im,f,x,y,tau,front=False):
 # Semi-dithered smoke tongues advect UP through the Pawn's torso. Thin foreground
 # streaks wrap its shoulders; there are no orbits, ellipses or ground rings.
 l=Image.new('RGBA',(40,40));d=ImageDraw.Draw(l)
 dark,med,lit=gas_color(tau)
 ts=f*.103
 pulse=.78+.22*sin(ts)
 for yy in range(3,35):
  up=(34-yy)/31
  if front:
   if yy<13 or yy>29:continue
   def envelope(q):return max(0,sin(q*pi))*1.02
  else:
   def envelope(q):return max(0,sin(q*pi))**.65
  for xx in range(2,38):
   strength=0.
   for side in (-1,1):
    j=ts+(1.4 if side<0 else -.17)
    flow=up*11.4-j*1.35
    if front:
     axis=20+side*(8.4+sin(flow*.51)*2.6)
     spread=2.2+.9*sin(flow*.83+.5)
     lift=(yy-13)/16
     f0=(.52+.48*cos(flow+side*.6))**2
     level=exp(-((xx-axis)/spread)**2)*f0*envelope(lift)*.82
    else:
     # Widen subtly near the base; farther upward the plumes shear and thin.
     axis=20+side*(12.8+sin(up*11.7-j*1.17)*2.9+sin(up*5-j*.7)*1.85)
     radius=3.65-1.2*up+.9*sin(flow)
     f0=.53+.47*sin(flow*1.03+.55*sin(xx*.7+y*.01))
     wisp=exp(-((xx-axis)/max(1.,radius))**2)*(.40+.60*f0)*envelope(up)
     axis2=axis-side*(2.7+1.2*sin(flow*.9))
     edge=exp(-((xx-axis2)/2.35)**2)*(.29+.71*f0**2)*envelope(up)*.56
     level=max(wisp,edge)
    if level>strength:strength=level
   if strength<.09:continue
   # Advected, quantized field for pixelated gaseous wisps without strobing every frame.
   noise=(.5+.5*sin(xx*3.35+yy*1.97+ts*1.1))*.11
   v=strength+noise
   if tau>=4:
    c=lit if v>.67 else med if v>.27 else dark
    opacity=clamp(strength*(.81 if front else 1.2)+noise*.6)
   elif tau>0:
    # Charcoal interior; the ash-violet low-density fringe keeps it readable on dark tiles.
    c=dark if v>.53 else med if v>.29 else lit
    opacity=clamp(strength*(.63 if front else 1.18)+noise*.30)
   else:
    c=med if v>.41 else lit
    opacity=clamp(strength*(.35 if front else .50)+noise*.3)
   d.point((xx,yy),fill=color(c,opacity*(.83+.17*pulse)))
 if not front:
  for k in range(4):
   if tau==0 and k%2:continue
   q=(f*.035+k*.267)%1
   side=1 if k%2 else -1
   xx=round(20+side*(12.5+sin(q*9.4+k)*3))
   yy=round(31-q*27)
   opacity=sin(pi*q)*(.65 if tau>=4 else .43 if tau else .33)
   d.point((xx,yy),fill=color(lit,opacity))
   if tau>=4 and opacity>.50:d.point((xx,yy+1),fill=color(med,opacity*.73))
 fit(im,l,x,y)

def die_pose(f,x,y):
 roll=next((r for r in [R1,R2] if r[0]<=f<r[2]+9),None)
 if roll is None:return None
 a,b,shown,old,new=roll
 q=clamp((f-a)/(b-a));launch=sin(pi*q)**.80
 hold=smooth(a,a+7,f)*(1-smooth(b+3,shown+9,f))
 bump=abs(sin((f-b)*.91))*max(0,1-(f-b)/7)*2.8 if f>=b else 0
 k=smooth(a,a+4,f)*(1-smooth(shown+2,shown+9,f))
 return dict(x=x+20,y=y-6-launch*29-5*hold-bump,size=round(18+26*hold),old=old,new=new,t=q,alpha=k,roll=roll)

@lru_cache(None)
def fade_table(k):return [round(i*k/20) for i in range(256)]
def render_die(im,f,p):
 if p is None:return
 x,y=p['x'],p['y'];k=p['size'];a,b,shown,_,_=p['roll'];q=p['t'];vis=p['alpha']
 if vis<=0:return
 burst=smooth(b-2,b+1,f)*(1-smooth(b+3,shown+9,f))
 l=Image.new('RGBA',(84,84));d=ImageDraw.Draw(l);cx=cy=42
 power=sin(pi*q)*vis
 if power>.05:
  d.arc((17,18,66,63),int(10+q*980),int(90+q*980),fill=color(VIO,power*.69),width=2)
  d.arc((20,20,64,62),int(180+q*860),int(242+q*860),fill=color(LAV,power*.86),width=1)
  for j in range(5):
   v=q*9.2+j*1.47;rad=21+j%2*3
   xx,yy=round(cx+cos(v)*rad),round(cy+sin(v)*rad*.9)
   d.rectangle((xx-1,yy-1,xx,yy),fill=color(GOLD if j%3==0 else LAV,power*.98))
 if burst>.02:
  rad=16+14*smooth(b-1,shown+9,f)
  warm=p['new']>=4
  shade,body,rim=gas_color(p['new'])
  for j in range(9):
   th=(j+.18)*2*pi/9
   h=rad+2.8*(j%2);u,v=cos(th),sin(th)
   d.line([(cx+u*h,cy+v*h),(cx+u*(h+3),cy+v*(h+3))],fill=color(rim,burst*.93*vis),width=1)
  for j in range(8):
   side=1 if j%2 else -1
   q=smooth(b-1,shown+9,f)
   px=round(cx+side*(16+q*10)+sin(j*.8+q*6)*3)
   py=round(cy+9-j*3.2-q*(9+j%3)*1.8)
   pr=3+round((j%3)*.8)
   h=burst*(.59+.32*sin(j*2.1)**2)*vis
   d.ellipse((px-pr,py-pr,px+pr,py+pr),fill=color(shade,h*.67))
   d.ellipse((px-pr+1,py-pr,px+pr-1,py+pr-1),fill=color(body,h*.69))
   if warm or j%2:d.ellipse((px-1,py-2,px+1,py),fill=color(rim,h*.91))
 fit(im,l,x-42,y-42)
 art=die(k,p['old'],p['new'],round(q,5),True)
 if vis<1:
  art=art.copy();art.putalpha(art.getchannel('A').point(fade_table(round(vis*20))))
 fit(im,art,x-k/2,y-k/2)

def phase(f):
 if f<26:return ('01','NHỊP CỦA CON BẠC','Chưa có xúc xắc đã lưu.','Tầm mặc định: tối đa 1 ô.')
 if f<R1[0]:return ('01','ĐẾM 5 LƯỢT PHE TA','Con Bạc đứng nguyên.','Tua nhanh các nước của quân khác.')
 if f<R1[2]:return ('01','TỰ ĐỘNG TUNG','Phe ta vừa xong lượt thứ 5.','Không cần đi quân Con Bạc.')
 if f<R2[0]:
  return ('02','GIỮ KẾT QUẢ 3','Chưa đi nên lượt tầm 3 vẫn còn.','Tua nhanh thêm các lượt phe ta.')
 if f<R2[2]:return ('02','TỰ ĐỘNG TUNG LẦN 2','Phe ta vừa xong lượt thứ 10.','Kết quả mới xếp sau kết quả 3.')
 if f<M1[1]:return ('03','DÙNG KẾT QUẢ CŨ TRƯỚC','D4 tới D7: dùng tầm 3.','Tầm 4 vẫn chờ ở hàng sau.')
 if f<BLACK_REPLY[1]:return ('03','AURA VÀNG TRẮNG: TẦM 4','Đen đáp H7 xuống H6.','Đã dùng 3; tầm 4 lên đầu hàng.')
 if f<M2[1]:return ('03','DÙNG KẾT QUẢ KẾ TIẾP','D7 tới D3: dùng tầm 4.','Chỉ tiêu kết quả khi đi quân.')
 return ('03','TRỞ VỀ TẦM 1','Đã dùng lần lượt tầm 3 rồi 4.','Quân lại chỉ đi tối đa 1 ô.')
def ui(im,f,tick,queue):
 n,s,title,body=phase(f);d=ImageDraw.Draw(im)
 d.text((16,10),'WEIRDCHESS   /   KỸ NĂNG QUÂN',font=font(9,True),fill=SUB)
 d.text((344,10),n+' / 03',font=font(10,True),fill=LAV,anchor='ra')
 d.text((14,26),'Con Bạc',font=font(25,True),fill=INK)
 d.rounded_rectangle((277,30,346,65),7,fill=PANEL,outline=LINE)
 im.alpha_composite(MAIN,(284,35))
 d.text((316,41),'V3',font=font(10,True),fill=LAV)
 d.text((16,72),'Mẫu VFX · mô phỏng tình huống',font=font(9),fill=SUB)
 d.text((343,72),'TỐT TRẮNG',font=font(9,True),fill=INK,anchor='ra')
 d.rounded_rectangle((12,456,347,564),8,fill=PANEL,outline=LINE)
 d.text((22,464),s,font=font(9,True),fill=LAV)
 d.text((22,481),title,font=font(11,True),fill=INK)
 d.text((22,498),body,font=font(9),fill=SUB)
 d.line((22,519,336,519),fill=LINE)
 progress=tick%5 or (5 if tick else 0)
 for i in range(5):
  x=22+i*12
  d.rounded_rectangle((x,531,x+8,537),2,fill=LAV if i<progress else '#393653')
 d.text((22,544),f'{tick} lượt phe ta đã xong',font=font(9,True),fill=SUB)
 d.text((231,463),'HÀNG ĐỢI',font=font(9,True),fill=SUB)
 for i,label in [(0,'DÙNG TIẾP'),(1,'XẾP SAU')]:
  x=231+54*i; value=queue[i] if i<len(queue) else None
  d.rounded_rectangle((x,481,x+47,513),6,fill=('#393059' if i==0 else '#2d2647') if value else '#222137',
                     outline=(GOLD if i==0 else LAV) if value else LINE,width=1)
  if value:
   d.text((x+23,483),str(value),font=font(19,True),fill=GOLD if value>=4 else LAV,anchor='ma')
  else:
   d.text((x+23,484),'·',font=font(16,True),fill=SUB,anchor='ma')
  d.text((x+23,528),label,font=font(7,True),fill=GOLD if value and i==0 else SUB,anchor='ma')
 d.text((334,544),f'Tầm đi tiếp: {queue[0] if queue else 1} ô',font=font(9,True),fill=INK,anchor='ra')

def make(f,checks):
 im=BASE.copy();guides(im,f)
 p,m=motion(f);trace(im,f,p,m)
 board,reply=position(f)
 for s,n in {**board,'a1':'wk','h8':'bk'}.items():im.alpha_composite(PIECES[n],loc(s))
 if reply:im.alpha_composite(PIECES[reply[0]],reply[1])
 dice=die_pose(f,*p)
 t=state(f)[1];tau=t[0] if t else 0
 x,y=p; bounds=(x,y,x+40,y+40)
 if dice is None:
  clean=im.crop(bounds);clean.alpha_composite(PIECES['wp'])
  aura(im,f,x,y,tau)
 im.alpha_composite(PIECES['wp'],p)
 if dice is None:
  aura(im,f,x,y,tau,True)
  assert ImageChops.difference(clean.convert('RGB'),im.crop(bounds).convert('RGB')).getbbox() is not None
  checks['auraSamples']+=1
  checks['goldSamples' if tau>=4 else 'charcoalSamples' if tau else 'neutralSamples']+=1
  roi=im.crop((x-4,y-63,x+44,y+8))
  assert not any(r>g*1.9 and r>b*1.6 and r>=115 for n,(r,g,b,_) in roi.getcolors(roi.width*roi.height))
 else:
  render_die(im,f,dice)
  if dice['alpha']>.55:
   roi=im.crop((x-4,y-71,x+44,y+9))
   assert sum(n for n,(r,g,b,_) in roi.getcolors(roi.width*roi.height) if r>g*1.9 and r>b*1.6 and r>=115)>2
   checks['strongRedPipSamples']+=1
  checks['rollSamples']+=1
 ui(im,f,*state(f))
 return im.convert('RGB')

def run():
 checks=dict(auraSamples=0,rollSamples=0,strongRedPipSamples=0,goldSamples=0,charcoalSamples=0,neutralSamples=0)
 frames=[make(f,checks) for f in range(N)]
 assert checks["auraSamples"]==187 and checks["rollSamples"]==76
 test=(17,64,99,144,170,195,214,254)
 proof=Image.new('RGB',(4*W,2*H),BG)
 for n,f in enumerate(test):proof.paste(frames[f],(n%4*W,n//4*H))
 proof.save(OUT/'proof.png')
 cap=proof.quantize(colors=251,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
 enc=[im.quantize(palette=cap,dither=Image.Dither.NONE) for im in frames]
 p=OUT/'WeirdChess-Con-Bac-V3.gif'
 enc[0].save(p,save_all=True,append_images=enc[1:],duration=40,loop=0,disposal=1,optimize=False)
 dec=Image.open(p); t=0
 for n in range(dec.n_frames):
  dec.seek(n); d=dec.info['duration'];assert d%40==0
  b=dec.convert('RGB').tobytes()
  for _ in range(d//40):
   assert b==enc[t].convert('RGB').tobytes();t+=1
 assert t==N
 expected=[(0,[]),(78,[]),(79,[3]),(143,[3]),(144,[3,4]),(188,[3,4]),(189,[4]),(231,[4]),(232,[])]
 assert [state(f)[1] for f,_ in expected]==[q for _,q in expected]
 assert state(R1[0])[0]==5 and state(R2[0])[0]==10
 assert all(die_pose(f,0,0) is None for f,_ in B_TURNS)
 assert R1[2]+9<=B_TURNS[4][0] and R2[2]+9<=B_TURNS[9][0]
 assert motion(M1[1])[0]==loc(M1[3]) and motion(M2[1])[0]==loc(M2[3])
 assert motion(N-1)[0]==loc("d3")
 assert set(['d3','d4','d5','d6','d7']).isdisjoint(position(158)[0])
 assert all(len(state(f)[1])<3 for f in range(N))
 assert all(0<state(f)[1][0]<=4 for f in range(N) if state(f)[1])
 v={'size':dec.size,'fps':25,'samples':t,'durationMs':40*t,'storedFrames':dec.n_frames,'FEN':FEN,
    'turnClock':'completed White turns','rolls':[[5,3],[10,4]],'FIFO':expected,
    'moveExamples':['d4d7','h7h6','d7d3'],'previewOnly':True,'stockSprites':True,
    'icons':[MAIN.size,MICRO.size],'renderer':'fixed-face 3D projected white ceramic die, red pips','rollFrameWindows':[[50,88],[115,153]],'checks':checks,'persistentAuraByHead':{'neutral':'no pending result','charcoal':'1–3','gold cream':'4–6'}}
 (OUT/'verify.json').write_text(json.dumps(v,indent=2)+'\n');print(json.dumps(v))
if __name__=='__main__':run()
