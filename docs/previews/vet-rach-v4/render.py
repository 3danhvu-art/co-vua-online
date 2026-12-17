from pathlib import Path
from functools import lru_cache
from math import sin
import sys,json
from PIL import Image,ImageDraw,ImageFont
from rift import rift,pending,priming,pawn_pull,save_icons,geometry,mouth_mask,extent,PENDING_MARKS
from wormhole import smooth,clamp,col,CYAN,VIO,LILAC
from warning_v3 import frame as void_frame, pressure as void_pressure, herald_plate, END as WARN_END
HERE=Path(__file__).resolve().parent
OUT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else HERE.parent
OUT.mkdir(exist_ok=True,parents=True)
AS=HERE/'assets';save_icons(AS)
W,H=360,600;BX,BY,T=20,108,40; N=333
FEN='7k/8/5p2/8/5P2/8/P7/K7 w - - 0 1'
ANCHOR='f5';OTHER='c5';ROOM=['f4','g4','g5']
W1=(53,65,82);B1=(115,127,144);P3=(178,188)
QUICK=[231,238,245,252,259];DEADLINE=188;EXPIRY=259;CLOSED=280;RESTART=291
BG='#12121d';PANEL='#1d1a2d';LINE='#413852';INK='#f7eee7';SUB='#c1bad1';ICE='#dce9ff'
BORDER=Image.open(AS/'board/frame.png').convert('RGBA')
TILES=[Image.open(AS/'board'/f).convert('RGBA') for f in ['light.png','dark.png']]
PIECES={p.stem:Image.open(p).convert('RGBA') for p in (AS/'pieces').glob('*.png')}
VOID=Image.open(AS/'void.png').convert('RGBA')
MICRO=Image.open(AS/'small-void.png').convert('RGBA')
SKILL=Image.open(AS/'rift.png').convert('RGBA')
BASE=Image.new('RGBA',(W,H),BG);BASE.alpha_composite(BORDER,(0,88))
for r0 in range(8):
 for c in range(8): BASE.alpha_composite(TILES[(r0+c)%2],(BX+c*T,BY+r0*T))
@lru_cache(None)
def font(n,b=False):
 return ImageFont.truetype(str(AS/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),n)
def loc(s):return BX+(ord(s[0])-97)*T,BY+(8-int(s[1]))*T
def center(s):x,y=loc(s);return x+20,y+20
def travel(s,d,p):return tuple(round(a+(b-a)*p) for a,b in zip(loc(s),loc(d)))
def fit(im,l,x,y):im.alpha_composite(l,(round(x),round(y)))
d=ImageDraw.Draw(BASE)
for k in range(8):
 d.text((BX+2,BY+1+k*T),str(8-k),font=font(8,True),fill='#242f3c' if k%2==0 else '#eddfd5')
 d.text((BX+32+k*T,BY+306),chr(97+k),font=font(8,True),fill='#eddfd5' if k%2==0 else '#242f3c')

def state(f):
 if f>=RESTART:return dict(tick=0,active=(OTHER,),pending=(),remaining=None,rift='next',size='1×1')
 tick=int(f>=82)+int(f>=144)+int(f>=DEADLINE)+sum(f>=t for t in QUICK)
 rem=2 if tick==1 else 1 if tick==2 else None
 fut=('f4',) if tick==1 else tuple(ROOM) if tick==2 else ()
 act=(ANCHOR,) if tick<3 else (ANCHOR,*ROOM) if tick<8 else ()
 return dict(tick=tick,active=act,pending=fut,remaining=rem,rift='first',size='1×1' if tick<3 else '2×2' if tick<8 else '0')

def field(im,f,s):
 if f<WARN_END:
  void_pressure(im,f,[center(ANCHOR)]);void_frame(im,f)
 if f<31:fit(im,priming(f),*loc(ANCHOR))
 if f>=RESTART:
  f0=f-RESTART
  a=smooth(4,23,f0); fl=smooth(6,16,f0)*(1-smooth(17,23,f0))
  fit(im,priming(6+f0*1.40),*loc(OTHER))
  fit(im,rift(f0,open_amount=a,flare=fl*.86,reach=extent(6+f0*1.40)),*loc(OTHER))
  return
 if f<CLOSED:
  a=smooth(16,38,f)
  fl=max(smooth(18,27,f)*(1-smooth(31,40,f))*.93,
   *(smooth(lo+1,lo+6,f)*(1-smooth(hi-5,hi+1,f))*.82 for _,lo,hi in (W1,B1)),
   smooth(DEADLINE,198,f)*(1-smooth(207,218,f))*.90,
   smooth(EXPIRY,266,f)*(1-smooth(268,279,f))*.66)
  growth=smooth(DEADLINE,211,f)
  c=1-smooth(EXPIRY,CLOSED,f)
  fit(im,rift(f,2 if f>=DEADLINE else 1,open_amount=a,growth=growth,close=c,flare=fl,reach=extent(f)),*loc(ANCHOR))
 for j,sq in enumerate(s['pending']):
  onset=82 if sq=='f4' else 144
  a=.45+.55*smooth(onset,onset+8,f)
  fit(im,pending(f,a,j),*loc(sq))

def figures(im,f):
 # Fixture-specific quiet plies are shown as montage snapshots, never extra Rift ticks.
 wk='b1' if QUICK[1]<=f<QUICK[3] else 'a1'
 bk='g8' if QUICK[0]<=f<QUICK[2] or f>=QUICK[-1] else 'h8'
 fit(im,PIECES['wk'],*loc(wk));fit(im,PIECES['bk'],*loc(bk))
 pawn_xy=travel('a2','a3',smooth(*P3,f))
 fit(im,PIECES['wp'],*pawn_xy)
 for which,spawn,kind in [(W1,'f4','wp'),(B1,'f6','bp')]:
  t0,t1,t2=which
  if f<t1:
   fit(im,PIECES[kind],*travel(spawn,ANCHOR,smooth(t0,t1,f)))
  elif f<t2:
   q=(f-t1)/(t2-t1)
   fit(im,pawn_pull(PIECES[kind],f,q),*loc(ANCHOR))

def description(f):
 if f<16:return 'CẢNH BÁO HƯ KHÔNG','Nứt nhỏ ngay trong ô F5.','Nhịp báo là hình ảnh, không cộng lượt.'
 if f<38:return 'ĐƯỜNG NỨT TÁCH RỘNG','Hai đầu nứt kéo dài, miệng mở dần.','Chỉ ô F5 được mở trong lần này.'
 if f<53:return 'VẾT RÁCH BAN ĐẦU · 1×1','Khe nứt tím chỉ hoạt động tại F5.','Các ô kề chưa phải vùng hút quân.'
 if f<82:return 'F5 HÚT TỐT TRẮNG','Tốt F4 vào F5 rồi vỡ trong khe nứt.','Các quân ngoài ô đang nứt vẫn nguyên.'
 if f<115:return 'BÁO NỞ VẾT RÁCH · CÒN 2','F4 được báo, nhưng chưa hút quân.','Đã chốt hạn mở rộng sau 2 lượt chung.'
 if f<144:return 'F5 HÚT THÊM TỐT ĐEN','Tốt F6 vào ô F5 đang hoạt động.','Còn dùng đúng hạn mở rộng ban đầu.'
 if f<178:return 'THÊM Ô CẢNH BÁO · CÒN 1','F4, G4, G5 sẽ nở cùng lúc.','Thêm diện tích, không đặt lại đếm chờ.'
 if f<188:return 'NƯỚC ĐI TIẾP THEO','Tốt Trắng A2 lên A3 ngoài vùng.','Khe chưa nở trước khi xong lượt này.'
 if f<211:return 'MỞ ĐÚNG HẠN · 2×2','Một khe dài ra, miệng mở rộng.','Hạn tồn tại vẫn tính từ lúc kích hoạt.'
 if f<231:return 'VẾT RÁCH 2×2 ĐÃ LIỀN','Một khe dài phủ vùng F4, F5, G4, G5.','Có thể nở tiếp, trần là 3×3.'
 if f<EXPIRY:return 'TUA NHANH CÁC LƯỢT CHUNG','Các quân ngoài vùng vẫn đi bình thường.','Vết rách không được gia hạn khi nở.'
 if f<CLOSED:return 'HẾT HẠN ĐÚNG LƯỢT 8','Hai đầu co về, miệng khe khép lại.','Không có thêm đợt hút quân.'
 if f<RESTART:return 'VẾT RÁCH ĐÃ TẮT','Bàn trở lại trạng thái bình thường.','Chuyển tới một đợt kích hoạt độc lập.'
 return 'LẦN KÍCH HOẠT KHÁC','Vết rách lại bắt đầu ở 1×1, tại C5.','Kích thước 2×2 cũ không mang sang.'

def ui(im,f,s):
 d=ImageDraw.Draw(im);tag,title,note=description(f)
 d.text((16,10),'WEIRDCHESS   /   THỜI TIẾT',font=font(9,True),fill=SUB)
 d.text((344,10),'VẾT RÁCH',font=font(10,True),fill=LILAC,anchor='ra')
 d.text((14,26),'Hư Không',font=font(26,True),fill=INK)
 d.rounded_rectangle((277,30,346,66),7,fill=PANEL,outline=LINE)
 im.alpha_composite(VOID,(284,36));d.text((316,42),'V4',font=font(10,True),fill=LILAC)
 d.text((16,72),'Mẫu VFX · riêng Vết Rách',font=font(9),fill=SUB)
 d.text((344,72),'LẦN KÍCH HOẠT SAU' if f>=RESTART else 'LẦN KÍCH HOẠT ĐẦU',font=font(9,True),fill=CYAN,anchor='ra')
 if f<WARN_END:herald_plate(im,f,MICRO,font)
 d.rounded_rectangle((12,455,347,590),8,fill=PANEL,outline=LINE)
 d.rounded_rectangle((22,464,57,499),7,fill='#302343',outline='#685089')
 im.alpha_composite(SKILL,(27,469))
 d.text((66,465),'VẾT RÁCH HƯ KHÔNG',font=font(12,True),fill=INK)
 d.text((66,485),'8 lượt chung · Tối đa 3×3',font=font(9),fill=SUB)
 rem=s['remaining']
 d.rounded_rectangle((249,469,335,491),5,fill='#2b2847' if rem else '#2e213e',outline='#837bc0' if rem else LINE)
 if rem: v=f'CÒN {rem} LƯỢT'
 elif f>=RESTART:v='MỞ LẠI 1×1'
 elif f<16:v='BÁO MỞ KHE'
 elif s['active']:v=f'VÙNG {s["size"]}'
 else:v='HẾT HẠN'
 d.text((292,475),v,font=font(8,True),fill=ICE if rem else LILAC,anchor='ma')
 d.line((22,505,336,505),fill=LINE)
 d.text((22,511),tag,font=font(9,True),fill=ICE if rem else CYAN)
 d.text((22,527),title,font=font(10,True),fill=INK)
 d.text((22,544),note,font=font(9),fill=SUB)
 d.line((22,562,336,562),fill=LINE)
 for j in range(8):
  x=22+j*14
  d.rounded_rectangle((x,571,x+10,578),2,fill=LILAC if j<s['tick'] else '#373048')
 d.text((333,568),f'{s["tick"]}/8 LƯỢT CHUNG',font=font(9,True),fill=SUB,anchor='ra')

def make(f):
 im=BASE.copy();s=state(f);field(im,f,s);figures(im,f);ui(im,f,s)
 return im.convert('RGB')

def stock(im,s,kind):
 x,y=loc(s);asset=PIECES[kind]
 return all(im.getpixel((x+i,y+j))==asset.getpixel((i,j))[:3]
            for i in range(40) for j in range(40) if asset.getpixel((i,j))[3]==255)
def run():
 ims=[make(f) for f in range(N)]
 proof=Image.new('RGB',(4*W,2*H),BG)
 pick=[16,38,102,161,187,188,211,323]
 for i,n in enumerate(pick):proof.paste(ims[n],(i%4*W,i//4*H))
 proof.save(OUT/'proof.png')
 early=Image.new('RGB',(6*80,80),BG)
 x,y=loc(ANCHOR)
 for i,n in enumerate([9,12,16,21,27,38]):early.paste(ims[n].crop((x,y,x+40,y+40)).resize((80,80),Image.Resampling.NEAREST),(80*i,0))
 early.save(OUT/'opening-proof.png')
 pl=Image.new('RGB',(4*144,144),BG)
 x,y=loc('f5')
 for i,n in enumerate([102,161,188,211]):
  pl.paste(ims[n].crop((x,y,x+80,y+80)).resize((144,144),Image.Resampling.NEAREST),(144*i,0))
 pl.save(OUT/'warning-proof.png')
 palette=proof.quantize(colors=253,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
 enc=[x.quantize(palette=palette,dither=Image.Dither.NONE) for x in ims]
 p=OUT/'WeirdChess-Hu-Khong-Vet-Rach-V4.gif'
 enc[0].save(p,save_all=True,append_images=enc[1:],duration=40,loop=0,disposal=1,optimize=False)
 dec=Image.open(p);m=0
 for f in range(dec.n_frames):
  dec.seek(f);duration=dec.info['duration'];assert duration%40==0
  b=dec.convert('RGB').tobytes()
  for _ in range(duration//40):
   assert b==enc[m].convert('RGB').tobytes();m+=1
 assert m==N
 assert len(state(0)['active'])==1 and state(82)['remaining']==2 and state(144)['remaining']==1
 assert state(187)['active']==('f5',) and state(187)['pending']==tuple(ROOM)
 assert set(state(188)['active'])=={'f4','g4','f5','g5'} and not state(188)['pending']
 assert not state(259)['active'] and state(259)['tick']==8
 assert state(RESTART)['active']==(OTHER,) and state(RESTART)['tick']==0
 for f,im in enumerate(ims):
  wk='b1' if QUICK[1]<=f<QUICK[3] else 'a1'
  bk='g8' if QUICK[0]<=f<QUICK[2] or f>=QUICK[-1] else 'h8'
  assert stock(im,wk,'wk') and stock(im,bk,'bk'),f
 assert stock(ims[0],'f4','wp') and stock(ims[0],'f6','bp')
 assert all(not stock(ims[j],'f5','wp') for j in range(82,115))
 assert all(not stock(ims[j],'f5','bp') for j in range(144,N))
 assert stock(ims[188],'a3','wp') and stock(ims[290],'a3','wp')
 # Test each rasterized mouth, including intermediate growth, for one component (8-neighbor)
 # and show that the same tips move farther apart while the midpoint mouth grows wider.
 def count_one(mask):
  pts={(x,y) for y in range(mask.height) for x in range(mask.width) if mask.getpixel((x,y))>0}
  stack=[pts.pop()]
  while stack:
   x,y=stack.pop()
   for i,j in [(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(1,1),(1,-1),(-1,1)]:
    point=(x+i,y+j)
    if point in pts:pts.remove(point);stack.append(point)
  return not pts
 def radius(u,v):return ((u[0]-v[0])**2+(u[1]-v[1])**2)**.5
 old=(0,0)
 for i in range(21):
  q=i/20
  P,A,B,_=geometry(211,1 if i==0 else 2,q)
  ratio=(radius(P[0],P[-1]),radius(A[9],B[9]))
  assert ratio[0]>old[0] and ratio[1]>old[1] and count_one(mouth_mask(80,A,B)),q
  old=ratio
 # Opening grows without a surrogate geometry; pending surface scratches never touch cell corners.
 prev=0
 for f in range(7,39):
  p0,_,_,_=geometry(f,open_amount=0,reach=extent(f));ln=radius(p0[0],p0[-1])
  assert ln>prev,(f,ln,prev)
  prev=ln
 for f in range(82,188):
  for n in range(3):
   q0=pending(f,1,n)
   x,y=PENDING_MARKS[n]
   assert q0.getpixel((x-1,y-2))[:3]==(238,245,255) and q0.getpixel((x-1,y+4))[:3]==(238,245,255)
   assert not any(q0.getpixel((x,y))[3] for x in range(7) for y in range(7))
   assert not any(q0.getpixel((x,y))[3] for x in range(33,40) for y in range(33,40))
 v={'size':dec.size,'fps':25,'durationMs':N*40,'clockSamples':N,'storedFrames':dec.n_frames,
    'presentationOnly':True,'fixtureFEN':FEN,'isolatedWeatherSkill':'rift, no other weather events demonstrated',
    'tickFixtures':[{'tick':0,'active':['f5']},{'tick':1,'lost':'white pawn f4f5','future':['f4'],'countdown':2},
       {'tick':2,'lost':'black pawn f6f5','future':ROOM,'countdown':1},{'tick':3,'active':['f5',*ROOM],'nonRiftMove':'a2a3'},
       {'tick':8,'active':[]},{'nextActivation':True,'active':[OTHER]}],
    'oneConnectedMouthThrough21GrowthSamples':True,'localizedCornerBoxesRemoved':True,'growthGlyphOnPendingOnly':{'tick1':['f4'],'tick2':ROOM,'tick3':[]},'sameSpineOpeningAt32IncreasingExtentSamples':True,'unchangedEffectTimingAndScopes':True,'noDeadlineReset':True,'exactWarningScopeBeforeGrowth':True,'pieceLossesBothOnOriginalF5':True,
    'unaffectedKingsPixelStable':True,'icons':{'weather':'unchanged approved V3','rift':[24,12]}}
 (OUT/'verify.json').write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n');print(json.dumps(v,ensure_ascii=False))
if __name__=='__main__':run()
