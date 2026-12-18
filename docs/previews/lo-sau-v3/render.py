from pathlib import Path
from functools import lru_cache
from math import sin,cos,pi,hypot
import sys,json
from PIL import Image,ImageDraw,ImageFont,ImageChops
from death import tile as caught_rook, GONE, SHATTER, CRACK, fragments
from warning_v3 import frame as void_frame, pressure as void_pressure, cue_tile, strength as activate_alpha, herald_plate, OPEN as OPEN_DONE, FALL as WARN_FALL, END as WARN_END
from wormhole import smooth,clamp,portal,shear,warning,save_icons,arcpts,col,diamond,VIO,LILAC,CYAN,MAG,AMBER
HERE=Path(__file__).resolve().parent
OUT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else HERE.parent
OUT.mkdir(exist_ok=True,parents=True)
AS=HERE/'assets';save_icons(AS)
W,H=360,575;BX,BY,T=20,108,40;NS,NF=158,115
ENT,EXT,START,LAND='c4','f6','c2','g6'
FENS={'clear':'7k/7p/8/8/8/8/2R5/K7 w - - 0 1','blocked':'7k/4ppp1/4p1p1/4ppp1/8/8/2R5/K7 w - - 0 1'}
BLOCKED=['e5','f5','g5','e6','g6','e7','f7','g7']
BG='#12121d';PANEL='#1d1a2d';LINE='#413852';INK='#f7eee7';SUB='#c1bad1'
BORDER=Image.open(AS/'board/frame.png').convert('RGBA')
TILES=[Image.open(AS/'board'/f).convert('RGBA') for f in ['light.png','dark.png']]
PIECES={p.stem:Image.open(p).convert('RGBA') for p in (AS/'pieces').glob('*.png')}
VOID=Image.open(AS/'void.png').convert('RGBA');SKILL=Image.open(AS/'wormhole.png').convert('RGBA')
SMALL=Image.open(AS/'small-void.png').convert('RGBA')
BASE=Image.new('RGBA',(W,H),BG); BASE.alpha_composite(BORDER,(0,88))
for r in range(8):
 for c in range(8):BASE.alpha_composite(TILES[(r+c)%2],(BX+c*T,BY+r*T))
@lru_cache(None)
def font(n,b=False):
 return ImageFont.truetype(str(AS/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),n)
def fit(im,l,x,y):
 x,y=round(x),round(y)
 box=(max(0,-x),max(0,-y),min(l.width,im.width-x),min(l.height,im.height-y))
 if box[2]>box[0] and box[3]>box[1]:
  im.alpha_composite(l.crop(box),(x+box[0],y+box[1]))
def loc(s):return BX+(ord(s[0])-97)*T,BY+(8-int(s[1]))*T
def center(s):x,y=loc(s);return x+20,y+20
def travel(s,d,p):return tuple(a+p*(b-a) for a,b in zip(loc(s),loc(d)))
def marker(im,s,p,c=CYAN,line=7):
 if p<=0:return
 l=Image.new('RGBA',(40,40));d=ImageDraw.Draw(l)
 for x,y,i,j in [(2,2,1,1),(37,2,-1,1),(2,37,1,-1),(37,37,-1,-1)]:
  d.line([(x+line*i,y),(x,y),(x,y+line*j)],fill=col(c,p),width=2)
 fit(im,l,*loc(s))
d=ImageDraw.Draw(BASE)
for k in range(8):
 d.text((BX+2,BY+1+k*T),str(8-k),font=font(8,True),fill='#242f3c' if k%2==0 else '#eddfd5')
 d.text((BX+32+k*T,BY+306),chr(97+k),font=font(8,True),fill='#eddfd5' if k%2==0 else '#242f3c')
def aperture(im,f):
 if f>=WARN_END:return
 void_pressure(im,f,[center(ENT),center(EXT)])
 void_frame(im,f)

def aura_pair_tag(im,s,alpha):
 if alpha<=0:return
 x,y=loc(s);l=Image.new('RGBA',(14,14));d=ImageDraw.Draw(l)
 d.polygon([(4,1),(10,1),(13,4),(13,10),(10,13),(4,13),(1,10),(1,4)],
           fill=col('#180e2b',.86*alpha),outline=col(LILAC,.85*alpha))
 d.text((7,0),'A',font=font(8,True),fill=col(CYAN,alpha),anchor='ma')
 fit(im,l,x+25,y+1)
def pair(im,f,blocked):
 scale=1 if blocked else smooth(20,OPEN_DONE-1,f)*(1-smooth(133,151,f))
 if not blocked and f<OPEN_DONE:
  for j,s in enumerate((ENT,EXT)):fit(im,cue_tile(f,j),*loc(s))
 if scale<.005:return
 for s,j in [(ENT,0),(EXT,1)]:
  if blocked:
   f0=smooth(24,34,f)*(1-smooth(38,51,f)) if j==0 else smooth(39,48,f)*(1-smooth(67,85,f))*(.54+.3*sin(f*.27))+.34*smooth(SHATTER-1,SHATTER+3,f)*(1-smooth(73,84,f))
   kind=('loss' if f>=SHATTER else 'in') if j==1 else 'in'
  else:
   f0=(smooth(66,75,f)*(1-smooth(79,89,f))) if j==0 else (smooth(77,86,f)*(1-smooth(90,104,f)))
   kind='in' if j==0 else 'exit'
   f0=max(f0,smooth(20,28,f)*(1-smooth(31,39,f))*.60,smooth(132,137,f)*(1-smooth(140,151,f))*.74)
  x,y=loc(s)
  art=portal(f+7*j,scale,f0,kind)
  fit(im,art,x-4,y)
  aura_pair_tag(im,s,scale)
def grounded_rook(f,blocked):
 if blocked:return START if f<19 else None
 return START if f<59 else LAND if f>=97 else None
def rook(im,f,blocked):
 stable=grounded_rook(f,blocked)
 sprite=PIECES['wr']
 if stable:
  fit(im,sprite,*loc(stable));return
 if blocked:
  if f>=38:
   fit(im,caught_rook(f,sprite),*loc(EXT));return
  start,end,sink=19,29,38
 else:
  if 80<=f<83:return
  if f>=83:
   vel=smooth(85,97,f);grow=.13+.87*smooth(83,96,f);x,y=travel(EXT,LAND,vel)
   return actor(im,sprite,x,y,grow,1)
  start,end,sink=59,70,80
 if f<end:
  return actor(im,sprite,*travel(START,ENT,smooth(start,end,f)),1,1)
 p=smooth(end,sink,f); x,y=loc(ENT)
 return actor(im,sprite,x,y+4*p,1-.94*p,1-.45*p)
def actor(im,sprite,x,y,scale,opacity):
 if scale<.99:
  size=max(2,round(40*scale))
  sprite=sprite.resize((size,size),Image.Resampling.NEAREST);x+=(40-size)/2;y+=(40-size)*.67
 if opacity<.99:
  sprite=sprite.copy();sprite.putalpha(sprite.getchannel('A').point([round(v*opacity) for v in range(256)]))
 fit(im,sprite,x,y)
def status(f,blocked):
 if blocked:
  if f<19:return 'LỐI RA BỊ VÂY KÍN','Cả 8 ô quanh F6 đều có quân.','Dùng cùng cặp A, không đổi hướng cổng.'
  if f<38:return 'XE VÀO CỔNG C4','Cổng thử đưa Xe sang đầu F6.','Không chọn ô đáp bằng tay.'
  if f<CRACK:return 'XE TREO Ở MIỆNG CỔNG','Không có ô trống quanh đầu F6.','Xe bị siết lại, chưa hề đáp lên bàn.'
  if f<SHATTER:return 'THÂN XE NỨT GÃY','Sức ép Hư Không làm Xe rạn vỡ.','Chỉ quân mắc kẹt chịu tác động.'
  if f<GONE:return 'VỠ VÀ BỊ HÚT NGƯỢC','Mảnh Xe bị hút vào tâm F6.','Hai đầu cổng A vẫn hoạt động.'
  return 'MẤT QUÂN DO MẮC KẸT','Xe không còn trên bàn.','Cả 8 quân chặn vẫn giữ vị trí.'
 if f<8:return 'THỜI TIẾT HƯ KHÔNG','Nhịp xuất hiện chạy trên khung bàn.','Tín hiệu toàn bàn, không che quân.'
 if f<21:return 'DẤU HIỆU MỞ CỔNG','Hai ô C4 và F6 báo mở cổng.','Cảnh báo giữ tới khi cổng mở xong.'
 if f<OPEN_DONE:return 'HAI CỔNG ĐANG MỞ','Cổng xoáy dựng lên ở C4 và F6.','Giữ cảnh báo cho tới khi mở xong.'
 if f<59:return 'CẶP CỔNG A ĐÃ MỞ','C4 và F6 cùng mang ký hiệu A.','Cổng nghỉ, không phủ đường nối.'
 if f<79:return 'XE BƯỚC VÀO C4','Xe di chuyển đến ô có lỗ sâu.','Quân bị hút vào tâm cổng.'
 if f<97:return 'THOÁT RA TỪ F6','Cổng đưa Xe sang đầu bên kia.','Chọn ngẫu nhiên 1 ô trống quanh F6.'
 if f<124:return 'ĐÁP NGẪU NHIÊN: G6','Xe đáp cạnh cổng, không đứng trên F6.','Tốt Đen H7 vẫn giữ vị trí.'
 if f<151:return 'CỔNG HẾT HẠN','Tua đến lượt chung cuối của cặp A.','Cả hai đầu thu lại, quân không di chuyển.'
 return 'CẶP CỔNG ĐÃ TẮT','Xe giữ nguyên ô đáp G6.','Không có thêm lần dịch chuyển.'
def ui(im,f,blocked):
 d=ImageDraw.Draw(im);tag,title,note=status(f,blocked)
 d.text((16,10),'WEIRDCHESS   /   THỜI TIẾT',font=font(9,True),fill=SUB)
 d.text((344,10),'02 / 02' if blocked else '01 / 02',font=font(10,True),fill=LILAC,anchor='ra')
 d.text((14,26),'Hư Không',font=font(26,True),fill=INK)
 d.rounded_rectangle((277,30,346,66),7,fill=PANEL,outline=LINE)
 im.alpha_composite(VOID,(284,36));d.text((316,42),'V3',font=font(10,True),fill=LILAC)
 d.text((16,72),'Mẫu VFX · mô phỏng tình huống',font=font(9),fill=SUB)
 d.text((344,72),'LỐI RA KÍN' if blocked else 'LỐI RA CÒN TRỐNG',font=font(9,True),fill=AMBER if blocked else CYAN,anchor='ra')
 if not blocked:herald_plate(im,f,SMALL,font)
 # Skill tile is separate from the weather's planet badge.
 d.rounded_rectangle((12,455,347,565),8,fill=PANEL,outline=LINE)
 d.rounded_rectangle((22,464,57,499),7,fill='#302343',outline='#685089')
 im.alpha_composite(SKILL,(27,469))
 d.text((66,465),'LỖ SÂU',font=font(12,True),fill=INK)
 d.text((66,485),'2 cổng · 10 lượt chung',font=font(9),fill=SUB)
 d.rounded_rectangle((250,469,335,491),5,fill='#2e213e',outline=LINE)
 if blocked: label='LỐI RA KÍN'
 elif f<OPEN_DONE:label='BÁO MỞ CỔNG'
 elif f<124:label='CẶP CỔNG A'
 elif f<151:label='CỔNG THU LẠI'
 else:label='ĐÃ TẮT'
 d.text((292,475),label,font=font(8,True),fill=AMBER if blocked else LILAC,anchor='ma')
 d.line((22,505,336,505),fill=LINE)
 d.text((22,511),tag,font=font(9,True),fill=AMBER if blocked and f>=38 else CYAN)
 d.text((22,527),title,font=font(10,True),fill=INK)
 d.text((22,544),note,font=font(9),fill=SUB)

def make(f,blocked):
 im=BASE.copy()
 if not blocked:aperture(im,f)
 pair(im,f,blocked)
 if blocked:
  amount=smooth(4,15,f)*(1-smooth(GONE-3,GONE+9,f))
  marker(im,EXT,amount*.75,AMBER,6)
 else:
  marker(im,LAND,smooth(93,101,f)*(1-smooth(108,119,f))*.87,CYAN,8)
 x,y=center(ENT);q=(f-(27 if blocked else 69))/(14 if blocked else 15)
 fit(im,shear(f,q,'in'),x-30,y-26)
 if not blocked:
  x,y=center(EXT);q=(f-83)/17
  fit(im,shear(f,q,'out'),x-30,y-27)
 board={'a1':'wk','h8':'bk',**({s:'bp' for s in BLOCKED} if blocked else {'h7':'bp'})}
 for s,n in board.items():fit(im,PIECES[n],*loc(s))
 rook(im,f,blocked)
 ui(im,f,blocked)
 return im.convert('RGB')
def stock(im,s,kind):
 x,y=loc(s);asset=PIECES[kind]
 return all(im.getpixel((x+i,y+j))==asset.getpixel((i,j))[:3]
            for i in range(40) for j in range(40) if asset.getpixel((i,j))[3]==255)
def run():
 ims=[make(f,False) for f in range(NS)]+[make(f,True) for f in range(NF)]
 proof=Image.new('RGB',(4*W,2*H),BG)
 pick=[13,23,39,54,103,NS+49,NS+57,NS+66]
 for i,n in enumerate(pick):proof.paste(ims[n],(i%4*W,i//4*H))
 proof.save(OUT/'proof.png')
 trap=Image.new('RGB',(4*144,288),BG)
 x,y=center(EXT)
 for j,t0 in enumerate([43,49,57,64,68,73,78,94]):
  cut=ims[NS+t0].crop((x-36,y-36,x+36,y+36)).resize((144,144),Image.Resampling.NEAREST)
  trap.paste(cut,(j%4*144,j//4*144))
 trap.save(OUT/'trap-proof.png')
 palette=proof.quantize(colors=253,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
 enc=[x.quantize(palette=palette,dither=Image.Dither.NONE) for x in ims]
 p=OUT/'WeirdChess-Hu-Khong-Lo-Sau-V3.gif'
 enc[0].save(p,save_all=True,append_images=enc[1:],duration=40,loop=0,disposal=1,optimize=False)
 dec=Image.open(p);m=0
 for f in range(dec.n_frames):
  dec.seek(f);duration=dec.info['duration'];assert duration%40==0
  b=dec.convert('RGB').tobytes()
  for _ in range(duration//40):
   assert b==enc[m].convert('RGB').tobytes();m+=1
 assert m==NS+NF
 for i,im in enumerate(ims):
  assert stock(im,'a1','wk') and stock(im,'h8','bk')
  for sq in (BLOCKED if i>=NS else ['h7']):
   assert stock(im,sq,'bp')
 assert stock(ims[0],START,'wr') and stock(ims[104],LAND,'wr') and stock(ims[NS-1],LAND,'wr')
 for f in range(NS+GONE,NS+NF):
  assert not any(stock(ims[f],q,'wr') for q in [START,ENT,EXT,LAND])
 assert all(grounded_rook(f,False)!=EXT for f in range(NS))
 assert all(grounded_rook(f,True) is None for f in range(19,NF))
 assert all(not stock(ims[NS+f],EXT,'wr') for f in range(NF))
 assert all(activate_alpha(f)==1 for f in range(8,OPEN_DONE+1)) and activate_alpha(WARN_END)==0
 assert all(activate_alpha(f)>=activate_alpha(f+1) for f in range(WARN_FALL,WARN_END))
 art=PIECES['wr'];assert len(fragments(art.tobytes()))==4
 assert all(caught_rook(f,art).getbbox() is not None for f in range(44,GONE-1))
 assert all(caught_rook(f,art).getbbox() is None for f in range(GONE,NF))
 assert set(BLOCKED)=={chr(ord(EXT[0])+x)+str(int(EXT[1])+y) for x in (-1,0,1) for y in (-1,0,1) if (x,y)!=(0,0)}
 verify={'size':dec.size,'fps':25,'durationMs':m*40,'clockSamples':m,'storedFrames':dec.n_frames,
   'presentationOnly':True,'fixtureFEN':FENS,'pairedPortals':[ENT,EXT],'illustratedRandomLanding':LAND,'blockedExitOccupiedNeighbors':BLOCKED,
   'successStableArrivalSample':97,'successExpiryInvisibleSample':151,'failureMissingFromSampleWithinBranch':GONE,'failureCrackSampleWithinBranch':CRACK,'failureShatterSampleWithinBranch':SHATTER,'failureRecognizableSeparateCeramicShards':4,'portalOpeningCompleteSample':OPEN_DONE,'warningFadeRange':[WARN_FALL,WARN_END],'warningLayers':['framed cosmic herald plaque','engraved fissures and orbit facets','inbound star ribbons behind units','local pressure runes and ignition at the paired portals only'],
   'bothKingsAndAllUnaffectedPiecesPixelStable':True,'expiryDoesNotMoveLandedPiece':True,
   'timingGameplayExposure':'10 shared turns (montage), no implied extra gameplay warning turn',
   'icons':{'weather':[24,12],'skill':[24,12]}}
 (OUT/'verify.json').write_text(json.dumps(verify,ensure_ascii=False,indent=2)+'\n');print(json.dumps(verify,ensure_ascii=False))
if __name__=='__main__':run()
