"""Two Hư Không review fixtures; no game state mutation."""
from hashlib import sha256
from pathlib import Path
from functools import lru_cache
from math import dist, sin, cos, pi, atan2
import sys,json
from PIL import Image,ImageDraw,ImageFont,ImageChops
from wormhole import smooth,col,clamp,diamond
from shadow import create_shadow,idle,summon,materialize,strike
from rift import rift,pending,pawn_pull

HERE=Path(__file__).resolve().parent
OUT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else HERE.parent
OUT.mkdir(exist_ok=True,parents=True)
A=HERE/'assets'; cfg=json.loads((HERE/'fixture.json').read_text())
W,H=360,614;BX,BY,T=20,108,40
PERIODIC=65; FATAL=54; LOSS_CLEARED=73; PULSE=74; ROUTE=80; ARRIVE=104; READY=125; EXPIRE=140; STEP=208; LAND=220; END=260
BG='#12121d'; PANEL='#1d1a2d'; LINE='#413852'; INK='#f7eee7'; SUB='#c7bfd5'
LILAC='#c7afff'; CYAN='#bce7ff'; IRIS='#8c73ce'; PALE='#f3efff'
NIGHT='#19142f'; RIFT_ACCENT='#e5c8ff'
def image(p):return Image.open(A/p).convert('RGBA')
TILES=[image('board/light.png'),image('board/dark.png')]
PIECES={p.stem:Image.open(p).convert('RGBA') for p in (A/'pieces').glob('*.png')}
UNIT=image('unit-shadow.png'); assert UNIT.tobytes()==create_shadow().tobytes()
VOID=image('void.png'); HERO=image('shadow.png'); ICON=image('small-shadow.png'); RIFT_ICON=image('small-rift.png')
BASE=Image.new('RGBA',(W,H),BG);BASE.alpha_composite(image('board/frame.png'),(0,88))
for j in range(8):
 for i in range(8): BASE.alpha_composite(TILES[(i+j)%2],(BX+i*T,BY+j*T))
@lru_cache(None)
def font(n,b=False):return ImageFont.truetype(str(A/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),n)
def loc(s):return BX+(ord(s[0])-97)*T,BY+(8-int(s[1]))*T
def center(s):x,y=loc(s);return x+20,y+20
def between(x,y,z):return tuple(round(i+(j-i)*z) for i,j in zip(loc(x),loc(y)))
def fit(im,l,x,y):im.alpha_composite(l,(round(x),round(y)))
D=ImageDraw.Draw(BASE)
for k in range(8):
 D.text((BX+2,BY+1+k*T),str(8-k),font=font(8,True),fill='#242f3c' if k%2==0 else '#eddfd5')
 D.text((BX+32+k*T,BY+306),chr(97+k),font=font(8,True),fill='#eddfd5' if k%2==0 else '#242f3c')
def state(scene,f):
 if scene=='periodic':
  return {'ply':19+int(f>=18),'rift':False,'victim':False,'spawn':f>=18,'wait':4 if f>=18 else None,'shadow':'d4' if f>=18 else None}
 ply=13+sum(f>=end for _,_,_,_,end in cfg['riftScene']['moves'])
 return dict(ply=ply,rift=f<EXPIRE,victim=f<FATAL,spawn=f>=FATAL,wait=max(0,18-ply) if f>=FATAL else None,
             shadow=('e5' if f>=LAND else 'd4') if f>=FATAL else None)
def point(t,off=0):
 a,b=center('f5');x,y=center('d4')
 return a+(x-a)*t, b+(y-b)*t+12*sin(pi*t)+off*sin(pi*t)
def route(im,f):
 # Tiny prismatic pulse minted from neutral Void energy after accepted victim loss.
 if not PULSE<=f<ARRIVE+12:return
 lay=Image.new('RGBA',(W,H));d=ImageDraw.Draw(lay)
 a=smooth(PULSE,ROUTE,f)*(1-smooth(ROUTE+5,ROUTE+13,f))
 x,y=center('f5')
 if a>0:
  for j in range(4):
   th=j*pi/2+f*.17;r=5+smooth(PULSE,ROUTE+8,f)*12
   u=x+r*cos(th);v=y+r*sin(th)*.79
   d.line((u,v,u+3*cos(th),v+3*sin(th)),fill=col(LILAC,a*.80))
  diamond(d,x,y,round(2+3*a),col(PALE,a*.90))
 if f>=ROUTE:
  t=clamp((f-ROUTE)/(ARRIVE-ROUTE))
  env=smooth(ROUTE,ROUTE+3,f)*(1-smooth(ARRIVE,ARRIVE+7,f))
  for j,off in enumerate((0,6,-5)):
   for k in range(2,23):
    u=t-k*.024
    if not 0<=u<=1:continue
    alpha=env*(1-k/24)**1.25*(1 if j==0 else .46)
    p=[point(u,off),point(min(t,u+.026),off)]
    d.line(p,fill=col('#4d3b87',alpha*.64),width=5 if j==0 else 2)
    d.line(p,fill=col(CYAN if k%5==0 else LILAC,alpha*.94),width=2 if j==0 else 1)
   for k in range(10):
    p=t-(k+.2)*.050
    if not .01<p<.99:continue
    sx,sy=point(p,off+sin(k*2.1+f*.17)*9)
    p2=1-k/10
    if j==0 and k%3==0:diamond(d,round(sx),round(sy),2,col(CYAN,env*p2*.80))
    else:d.point((sx,sy),fill=col(LILAC,env*p2*.9))
  x,y=point(t)
  if env>0:
   back=point(max(0,t-.04))
   d.line((back[0],back[1],x,y),fill=col(PALE,env*.91),width=2)
   diamond(d,round(x),round(y),round(3.5+sin(f*.29)),col(PALE,env*.97))
 if ARRIVE-1<=f<ARRIVE+10:
  x,y=center('d4');q=clamp((f-ARRIVE+1)/11);a=sin(pi*q)
  for k in range(4):
   theta=pi*.25+k*pi*.5;r=4+15*q
   x0,y0=x+cos(theta)*r,y+sin(theta)*r*.72
   d.point((x0,y0),fill=col(PALE,a))
   d.line((x0,y0,x0-cos(theta)*4,y0-sin(theta)*3),fill=col(IRIS,a*.83))
 im.alpha_composite(lay)
def counter(im,x,y,amount,f):
 l=Image.new('RGBA',(15,15));d=ImageDraw.Draw(l)
 d.polygon([(4,0),(10,0),(14,4),(14,10),(10,14),(4,14),(0,10),(0,4)],fill='#201632',outline='#987ad9' if f%31>8 else '#c5b7f7')
 d.text((7,1),str(amount),font=font(9,True),fill='#e8e8ff',anchor='ma')
 fit(im,l,x+24,y+2)
def field(im,scene,f):
 if scene=='periodic':return
 a=1-smooth(EXPIRE,EXPIRE+18,f)
 flare=.92*smooth(PULSE,PULSE+7,f)*(1-smooth(ROUTE+1,ROUTE+10,f))
 # V4 aperture itself is unmodified. Its ordinary expiry is a separate cue.
 if a>0:fit(im,rift(f+32,close=a,flare=flare),*loc('f5'))
 if FATAL<=f<EXPIRE:
  # Approved restrained 2-ply growth cue, rather than instant expansion. The base Rift
  # expires at 15 in this fixture, a full ply before this cue would take effect.
  q=smooth(FATAL,FATAL+6,f)*(1-smooth(EXPIRE-3,EXPIRE,f))
  fit(im,pending(f,q,0),*loc('f4'))
 route(im,f)
def figures(im,scene,f,s):
 for k,p in [('wk','a1'),('bk','h8')]:fit(im,PIECES[k],*loc(p))
 if scene=='periodic':
  fit(im,PIECES['wp'],*loc('a2'));fit(im,PIECES['wr'],*loc('e1'))
  fit(im,PIECES['bp'],*loc('e5'))
  fit(im,PIECES['bp'],*between('h7','h6',smooth(10,18,f)))
  spawn=18; show=27; end=50
  x,y=loc('d4')
 else:
  white=between('a2','a3',smooth(132,140,f)) if f<174 else between('a3','a4',smooth(174,182,f))
  black=between('h7','h6',smooth(153,161,f)) if f<195 else between('h6','h5',smooth(195,203,f))
  fit(im,PIECES['wp'],*white);fit(im,PIECES['bp'],*black)
  if f<FATAL:fit(im,PIECES['bp'],*between('f6','f5',smooth(46,FATAL,f)))
  elif f<LOSS_CLEARED:
   fit(im,pawn_pull(PIECES['bp'],f,(f-FATAL)/(LOSS_CLEARED-FATAL)),*loc('f5'))
  if f<LAND:fit(im,PIECES['bp'],*loc('e5'))
  if STEP<=f<LAND+15:
   x,y=loc('e5');fit(im,strike(f,(f-STEP)/(LAND+15-STEP)),x-4,y-4)
  spawn=ARRIVE;show=ARRIVE+3;end=READY
  x,y=between('d4','e5',smooth(STEP,LAND,f))
 if spawn<=f<end+7:fit(im,summon(f,(f-spawn)/(end+7-spawn)),x-4,y-7)
 if f>=show:
  q=smooth(show,end,f); fit(im,idle(f,.18+.82*q,.22),x-3,y)
  bob=round(sin(f*.17)) if f>=end and not(scene=='rift' and STEP<=f<LAND) else 0
  fit(im,materialize(UNIT,q),x,y+bob)
  if f>=end-3 and s['wait'] and s['wait']>0:counter(im,x,y,s['wait'],f)
def labels(scene,f,s):
 if scene=='periodic':
  if f<18:return 'CHỜ NHỊP ĐỊNH KỲ','Đen đi H7 lên H6; số nước chung sẽ lên 20.','Không có Vết Rách hay quân nào bị mất.','CÒN 1 NƯỚC'
  if f<47:return 'TỰ SINH Ở NƯỚC CHUNG 20','Sương sao tụ tại D4, không có đường dẫn.','Bóng trung lập hiện từ chân lên tại ô trống.','ĐANG HIỆN HÌNH'
  return 'BÓNG TRUNG LẬP · D4','Quân Bóng Tối bắt đầu chờ 4 lượt chung.','Nhịp này là mốc 20, không do Vết Rách.','CHỜ 4 LƯỢT'
 if f<FATAL:
  return 'VẾT RÁCH ĐANG HOẠT ĐỘNG','Vết Rách đang mở tại F5, chưa nuốt quân.','Chỉ mở khe không làm sinh Bóng Tối.','CHƯA CÓ BÓNG'
 if f<PULSE:
  return 'VẾT RÁCH NUỐT QUÂN · F5','Tốt Đen F6 xuống F5 và bị hút vào khe đang mở.','Đây là mất quân do thời tiết, không phải ăn quân.','MẤT 1 QUÂN'
 if f<ROUTE:
  return 'XUNG HƯ KHÔNG TỤ TRONG KHE','Tốt đã biến mất; khe nứt phát xung tím.','Chưa hiện ô sinh trên bàn.','TỪ VẾT RÁCH'
 if f<ARRIVE:
  return 'XUNG HƯ KHÔNG RỜI KHE','Sau khi Tốt mất, xung tím chạy F5 đến D4.','D4 là ô trống được chọn trong hai hàng giữa.','TỪ VẾT RÁCH'
 if f<READY:
  return 'BÓNG HIỆN HÌNH · D4','Tia tụ xuống ô D4; Bóng trung lập hiện hình.','Không phải Tốt đen hồi sinh hay đổi phe.','TỪ VẾT RÁCH'
 if s['wait']:
  n=s['wait']
  return 'BÓNG ĐỨNG CHỜ · D4',f'Còn {n} lượt chung; Bóng chưa di chuyển.', 'Vết Rách đã hết hạn; Bóng không tự biến mất.' if f>=EXPIRE+7 else 'Sinh từ Vết Rách; không cộng thêm lượt.',f'CHỜ {n} LƯỢT'
 if f<LAND:
  return 'ĐỦ 4 LƯỢT CHỜ','Ở nước chung 18, Bóng bước D4 sang E5.', 'Bóng đi tự động; không tăng số nước chung.','BÓNG TỰ ĐI'
 return 'BÓNG Ở E5 · VẪN NƯỚC 18','Bóng đã ăn quân gần nhất trong thế mẫu.','Hai cách sinh dùng cùng một quân trung lập.','ĐÃ TỰ ĐI'
def ui(im,scene,f,s):
 d=ImageDraw.Draw(im);tag,a,b,badge=labels(scene,f,s)
 d.text((14,9),'WEIRDCHESS   /   THỜI TIẾT',font=font(9,True),fill=SUB)
 d.text((345,9),'01 / 02' if scene=='periodic' else '02 / 02',font=font(10,True),fill=LILAC,anchor='ra')
 d.text((13,25),'Quân Bóng Tối',font=font(25,True),fill=INK)
 d.rounded_rectangle((275,30,346,65),6,fill=PANEL,outline=LINE)
 fit(im,VOID,281,35);d.text((312,42),'V1',font=font(10,True),fill=LILAC)
 d.text((15,70),'Hư Không · Mẫu VFX 25 FPS',font=font(9),fill=SUB)
 d.text((345,70),'SINH ĐỊNH KỲ' if scene=='periodic' else 'SINH TỪ VẾT RÁCH',font=font(9,True),fill=CYAN,anchor='ra')
 d.rounded_rectangle((12,456,347,601),8,fill=PANEL,outline=LINE)
 d.rounded_rectangle((22,465,56,499),6,fill='#302343',outline='#685089')
 fit(im,HERO,27,470)
 d.text((66,466),'QUÂN BÓNG TỐI',font=font(12,True),fill=INK)
 d.text((66,486),'Trung lập  ·  Chờ 4 lượt chung',font=font(9),fill=SUB)
 d.rounded_rectangle((239,470,335,491),5,fill='#2c2141',outline=LINE)
 d.text((287,475),badge,font=font(8,True),fill=LILAC,anchor='ma')
 d.line((22,507,336,507),fill=LINE)
 d.text((22,513),tag,font=font(9,True),fill=CYAN)
 d.text((22,531),a,font=font(10,True),fill=INK)
 d.text((22,548),b,font=font(9),fill=SUB)
 d.line((22,568,336,568),fill=LINE)
 fit(im,ICON if scene=='periodic' else RIFT_ICON,22,578)
 d.text((41,579),'ĐỊNH KỲ' if scene=='periodic' else 'VẾT RÁCH  /  F5' if f<ROUTE else 'VẾT RÁCH  /  F5 đến D4',font=font(9,True),fill=SUB)
 d.text((334,578),f'NƯỚC CHUNG: {s["ply"]}',font=font(9,True),fill=INK,anchor='ra')
def make(scene,f):
 im=BASE.copy();s=state(scene,f);field(im,scene,f);figures(im,scene,f,s);ui(im,scene,f,s)
 return im.convert('RGB')
def stock(im,s,kind):
 x,y=loc(s);asset=PIECES[kind]
 return all(im.getpixel((x+i,y+j))==asset.getpixel((i,j))[:3]
            for i in range(40) for j in range(40) if asset.getpixel((i,j))[3]==255)
def region(s):
 x,y=loc(s);return x,y,x+40,y+40
def run():
 rows=[('periodic',[10,52]),('rift',[32,62,95,131,167,246])]
 scenes={n:[make(n,f) for f in range(PERIODIC if n=='periodic' else END)] for n,_ in rows}
 proof=Image.new('RGB',(4*W,2*H),BG)
 picked=[(n,i) for n,fs in rows for i in fs]
 for idx,(n,i) in enumerate(picked):proof.paste(scenes[n][i],(idx%4*W,idx//4*H))
 proof.save(OUT/'proof.png')
 strip=Image.new('RGB',(580,170),BG);d=ImageDraw.Draw(strip)
 for j,(f,tag) in enumerate([(62,'Tốt bị hút'),(78,'Xung tại khe'),(92,'Xung đang đi'),(104,'Tới D4'),(117,'Hiện hình'),(133,'Chờ 4')]):
  sr=(loc('d4')[0]-10,loc('f5')[1]-8,loc('f5')[0]+45,loc('d4')[1]+43)
  back=scenes['rift'][f].crop(sr).resize((96,110),Image.Resampling.NEAREST)
  strip.paste(back,(j*96,8))
  d.text((j*96+4,126),tag,font=font(9,True),fill=INK)
  d.text((j*96+4,146),f'Mẫu {f} · Nước {state("rift",f)["ply"]}',font=font(8),fill=SUB)
 strip.save(OUT/'spawn-sequence.png')
 # Constant palette for pixel board, both approved art stages and transfer light.
 palette=Image.new("P",(1,1));palette.putpalette((A/"approved-preview.palette").read_bytes())
 frames=scenes['periodic']+scenes['rift']
 enc=[im.quantize(palette=palette,dither=Image.Dither.NONE) for im in frames]
 p=OUT/'WeirdChess-Hu-Khong-Bong-Toi-Tu-Vet-Rach-V1.gif'
 enc[0].save(p,save_all=True,append_images=enc[1:],duration=40,loop=0,disposal=1,optimize=False)
 dec=Image.open(p);clock=0
 for j in range(dec.n_frames):
  dec.seek(j);delay=dec.info['duration'];assert delay%40==0
  rgb=dec.convert('RGB').tobytes()
  for _ in range(delay//40):
   assert rgb==enc[clock].convert('RGB').tobytes()
   clock+=1
 assert clock==PERIODIC+END
 R=scenes['rift']
 for im in frames:assert stock(im,'a1','wk') and stock(im,'h8','bk')
 assert all(ImageChops.difference(R[f].crop(region('d4')),BASE.convert('RGB').crop(region('d4'))).getbbox() is None for f in range(FATAL))
 assert FATAL<LOSS_CLEARED<PULSE<ROUTE<ARRIVE<READY
 assert all(state('rift',f)['wait']==n for f,n in zip((READY,140,161,182,203),(4,3,2,1,0)))
 for f in range(PULSE):
  blank=Image.new('RGBA',(W,H));route(blank,f);assert blank.getbbox() is None
 assert state('rift',LAND-1)['ply']==state('rift',LAND)['ply']==18 and state('rift',LAND)['shadow']=='e5'
 assert state('rift',EXPIRE-1)['rift'] and not state('rift',EXPIRE)['rift'] and state('rift',EXPIRE)['shadow']=='d4'
 assert cfg['riftScene']['spawn'][1] in '45'
 verify={'sha256':sha256(p.read_bytes()).hexdigest(),'framesStored':dec.n_frames,'clockSamples':clock,'durationMs':clock*40,'fps':25,
         'width':W,'height':H,'periodicSamples':PERIODIC,'riftSamples':END,'board':'stock icons, tiles, board and original Shadow sprite',
         'fatalSwallowSample':FATAL,'annihilationVisualEnd':LOSS_CLEARED,'firstTransferPulse':PULSE,'routeStart':ROUTE,'routeArrival':ARRIVE,
         'firstWait':[14,4],'waitTicks':[[14,4],[15,3],[16,2],[17,1],[18,0]],'confirmedFixture':cfg,
         'riftExpirySeparateFromSpawn':True,'bothKingsPixelStableEverySample':True,'distinctPeriodicRouteAbsent':True,
         'noRouteBeforeAcceptedLoss':True,'previewOnly':True}
 (OUT/'verify.json').write_text(json.dumps(verify,ensure_ascii=False,indent=2)+'\n');print(p,verify['sha256'],clock,dec.n_frames,p.stat().st_size)
if __name__=='__main__':run()
