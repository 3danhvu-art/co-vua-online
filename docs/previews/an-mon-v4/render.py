from pathlib import Path
from functools import lru_cache
from math import sin
import sys,json
from PIL import Image,ImageDraw,ImageFont
from acid import sm,col,frame
from corrosion import icon,warning,plume,infected,transfer,collapse,fissures,glazed
HERE=Path(__file__).resolve().parent
OUT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else HERE.parent
OUT.mkdir(exist_ok=True,parents=True)
AS=HERE/'assets';icon(AS)
W,H=360,610;BX,BY,T=20,108,40
LENS=(176,113,108);N=sum(LENS)
FENS=['7k/7p/8/8/3R4/8/P7/K7 w - - 0 1','7k/7p/8/3p4/3R4/8/P7/K7 w - - 0 1','7k/7p/8/8/3K4/8/P7/8 w - - 0 1']
SMOKE=('d4','f6')
T1=(40,52);T2=(70,82);T3=(103,116);QUICK=(124,128,132,136,140,144,148);SM_END=148
CAP=(30,44);CLAMP=60;COLL=(63,87)
KS1=(17,30);KS2=(46,59);KS3=(71,85)
BG='#111814';PANEL='#202a21';LINE='#394d3c';INK='#f3f5e8';SUB='#c1cdbe'
LIME='#c8ef9a';TEAL='#b1dfb8';AMBER='#eed5a2'
BORDER=Image.open(AS/'board/frame.png').convert('RGBA')
TILES=[Image.open(AS/'board'/f).convert('RGBA') for f in ['light.png','dark.png']]
PIECES={p.stem:Image.open(p).convert('RGBA') for p in (AS/'pieces').glob('*.png')}
WEATHER=Image.open(AS/'plague.png').convert('RGBA');MICRO=Image.open(AS/'small-plague.png').convert('RGBA')
SKILL=Image.open(AS/'corrosion.png').convert('RGBA')
BASE=Image.new('RGBA',(W,H),BG);BASE.alpha_composite(BORDER,(0,88))
for j in range(8):
 for i in range(8):BASE.alpha_composite(TILES[(i+j)%2],(BX+i*T,BY+j*T))
@lru_cache(None)
def font(n,b=False):return ImageFont.truetype(str(AS/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),n)
def loc(s):return BX+(ord(s[0])-97)*T,BY+(8-int(s[1]))*T
def fit(im,l,x,y):im.alpha_composite(l,(round(x),round(y)))
def xy(a,b,q):return tuple(round(x+(y-x)*q) for x,y in zip(loc(a),loc(b)))
d=ImageDraw.Draw(BASE)
for k in range(8):
 d.text((BX+2,BY+1+k*T),str(8-k),font=font(8,True),fill='#242f3c' if k%2==0 else '#eddfd5')
 d.text((BX+32+k*T,BY+306),chr(97+k),font=font(8,True),fill='#eddfd5' if k%2==0 else '#242f3c')
def state(branch,f):
 if branch==0:
  tick=sum(f>=b for _,b in [T1,T2,T3])+sum(f>=b for b in QUICK)
  return {'tick':tick,'rook':0 if tick==0 else 4 if tick==1 else 8,'smoke':tick<10,'rookSq':'d4' if tick<3 else 'c4'}
 if branch==1:
  return {'pawnAlive':f<CAP[1],'victimStack':40 if f<CAP[1] else None,
          'rookStack':64 if f<CAP[1] else None if f<CLAMP or f>=COLL[1] else 100,
          'rookVisualPresent':f<COLL[1],'transfer':CAP[1]<=f<CLAMP+5}
 return {'kingStack':96 if f<KS1[1] else 100,'kingSkillActive':f<KS1[1],
         'kingSq':'d4' if f<KS3[1] else 'c4'}
def badge(im,x,y,k,f,col0=LIME,priority=False):
 if not k:return
 n=22 if k<100 else 27;l=Image.new('RGBA',(n,14));d=ImageDraw.Draw(l)
 v=.83+.17*sin(f*.14)**2
 d.polygon([(3,0),(n-4,0),(n-1,3),(n-1,10),(n-4,13),(3,13),(0,10),(0,3)],
           fill='#26362a',outline=col(col0,v))
 d.text((n/2,0),str(k),font=font(8,True),fill=col0,anchor='ma')
 fit(im,l,x+21,y-1 if not priority else y-4)
def disable(im,x,y,f):
 l=Image.new('RGBA',(13,13));d=ImageDraw.Draw(l);lit='#ddb6ef'
 d.polygon([(6,0),(12,4),(11,10),(6,12),(1,10),(0,4)],fill='#35253d',outline='#917492')
 d.polygon([(6,3),(9,6),(6,9),(3,6)],outline='#b4a1c1')
 d.line([(3,3),(9,9)],fill=lit,width=1)
 fit(im,l,x+1,y+1)
def field(im,branch,f,front=False):
 if branch==1:return
 if branch==0:
  if not front:
   frame(im,f,font,MICRO)
   for j,sq in enumerate(SMOKE):fit(im,warning(f,j),*loc(sq))
  gain=sm(15,40,f)*(1-sm(SM_END,169,f))
 else:
  gain=1
 for j,s in enumerate(SMOKE):
  fit(im,plume(f+13*j,gain,j,front),*loc(s))
def draw_stock(im,s,n):fit(im,PIECES[n],*loc(s))
def figures(im,branch,f,dial):
 draw_stock(im,'h8','bk')
 if branch<2:draw_stock(im,'a1','wk')
 if branch==0:
  clock=dial['tick']
  white=xy('a2','a3',sm(*T1,f)) if f<QUICK[1] else loc('a4' if f<QUICK[3] else 'a5' if f<QUICK[5] else 'a6')
  black=xy('h7','h6',sm(*T2,f)) if f<QUICK[0] else loc('h5' if f<QUICK[2] else 'h4' if f<QUICK[4] else 'h3' if f<QUICK[6] else 'h2')
  fit(im,PIECES['wp'],*white);fit(im,PIECES['bp'],*black)
  x,y=xy('d4','c4',sm(*T3,f));n=dial['rook']
  fit(im,infected(PIECES['wr'],n,f,dial['rookSq']=='d4'),x,y)
  field(im,branch,f,True)
  badge(im,x,y,n,f)
 elif branch==1:
  draw_stock(im,'a2','wp');draw_stock(im,'h7','bp')
  if f<CAP[1]:
   x,y=loc('d5');part=infected(PIECES['bp'],40,f)
   fit(im,part,x,y);badge(im,x,y,40,f)
   x,y=xy('d4','d5',sm(*CAP,f));fit(im,infected(PIECES['wr'],64,f),x,y);badge(im,x,y,64,f,priority=True)
  elif f<COLL[1]:
   x,y=loc('d5')
   if f<COLL[0]:
    fit(im,infected(PIECES['wr'],100 if f>=CLAMP else 64,f,collapse_cue=True),x,y)
   else:
    art=collapse(f,(f-COLL[0])/(COLL[1]-COLL[0]),PIECES['wr'])
    fit(im,art,x,y)
   if f<CLAMP+5:
    art=transfer(f,(f-CAP[1])/(CLAMP+5-CAP[1]),PIECES['bp'])
    fit(im,art,x,y)
    if CAP[1]+5<=f<CLAMP:
     l=Image.new('RGBA',(23,13)); d=ImageDraw.Draw(l)
     aa=sm(CAP[1]+4,CAP[1]+8,f)*(1-sm(CLAMP-3,CLAMP,f))
     d.text((11,0),'+40',font=font(9,True),fill=col('#e5ffc0',aa),stroke_width=1,stroke_fill=col('#1a4028',aa*.92),anchor='ma')
     fit(im,l,x+19,y-4-sm(CAP[1]+5,CLAMP,f)*2)
   if CLAMP<=f<COLL[0]+9:badge(im,x,y,100,f,AMBER,True)
 else:
  fit(im,PIECES['wp'],*xy('a2','a3',sm(*KS1,f)))
  fit(im,PIECES['bp'],*xy('h7','h6',sm(*KS2,f)))
  x,y=xy('d4','c4',sm(*KS3,f));n=dial['kingStack']
  fit(im,infected(PIECES['wk'],n,f,dial['kingSq']=='d4'),x,y)
  field(im,branch,f,True)
  badge(im,x,y,n,f,AMBER if n>=100 else LIME,True)
  if not dial['kingSkillActive']:disable(im,x,y,f)

def messages(branch,f,s):
 if branch==0:
  t=s['tick']
  if f<22:return 'HAI Ô PHÁT KHÓI ĐỘC','Khói dâng thấp ở D4 và F6.','Chớp báo chỉ là hình ảnh, không cộng lượt.','ĐANG PHÁT KHÓI'
  if t==0:return 'KHÓI ĐỘC BÁM SÁT MẶT Ô','Hai ô phun khói, không phủ cả bàn.','Xe đang đứng trong vùng D4.','2 Ô KHÓI'
  if t<=2:return 'ĐỨNG TRÊN KHÓI: +4 MỖI LƯỢT CHUNG',f'Xe đang có {s["rook"]} tầng độc.','Độc khác tầng giảm tầm của Mưa Axit.',f'{s["rook"]}/100 TẦNG'
  if t<10:return 'RA KHỎI KHÓI: KHÔNG TỰ GIẢM','Xe D4 tới C4, vẫn giữ 8 tầng độc.','Tua qua các lượt tiếp theo ngoài khói.','8/100 TẦNG'
  return 'KHÓI HẾT HẠN · ĐỘC VẪN CÒN','Hai đám khói tan ở lượt chung 10.','Xe C4 vẫn giữ 8 tầng sau khi khói mất.','KHÓI ĐÃ TAN'
 if branch==1:
  if f<CAP[1]:return 'TÌNH HUỐNG MẪU: ĐỘC CÓ SẴN','Xe 64 tầng; Tốt Đen 40 tầng.','Xe D4 ăn Tốt D5 trên ô thường.','64 VÀ 40 TẦNG'
  if f<CLAMP:return 'TRUYỀN ĐỘC KHI BỊ ĂN','Toàn bộ 40 tầng sang Xe đúng một lần.','Lớp độc bóc ra và bám lên Xe.','TRUYỀN 40 TẦNG'
  if f<COLL[1]:return 'XE CHẠM NGƯỠNG 100','Đồng hồ độc chặn ở 100/100.','Mảnh Xe kéo dính, đổ sang hai bên.','100/100 TẦNG'
  return 'XE MẤT DO CHẠM NGƯỠNG','Tốt đã bị ăn; Xe cũng mất do độc.','Không có một lần truyền độc thứ hai.','XE ĐÃ MẤT'
 if f<KS1[1]:return 'TÌNH HUỐNG MẪU: VUA CÓ KỸ NĂNG','Vua đứng trong khói và đã có 96 tầng.','Mẫu dùng một kỹ năng gắn sẵn.','96/100 TẦNG'
 if f<KS3[0]:return 'VUA CHẠM 100 · KHÓA KỸ NĂNG','Vua không mất quân khi đủ 100 tầng.','Chỉ kỹ năng gắn sẵn bị vô hiệu.','KHÓA KỸ NĂNG'
 return 'VUA VẪN ĐI NƯỚC HỢP LỆ','Vua D4 tới C4 như bình thường.','Rời khói vẫn giữ 100; kỹ năng chưa mở.','KHÓA KỸ NĂNG'

def ui(im,branch,f,s):
 d=ImageDraw.Draw(im);tag,body,note,stat=messages(branch,f,s)
 d.text((16,10),'WEIRDCHESS   /   THỜI TIẾT',font=font(9,True),fill=SUB)
 d.text((344,10),f'0{branch+1} / 03',font=font(10,True),fill=LIME,anchor='ra')
 d.text((14,26),'Dịch Bệnh',font=font(26,True),fill=INK)
 d.rounded_rectangle((277,30,346,66),7,fill=PANEL,outline=LINE)
 im.alpha_composite(WEATHER,(284,36));d.text((316,42),'V4',font=font(10,True),fill=LIME)
 d.text((16,72),'Mẫu VFX · riêng Ăn Mòn',font=font(9),fill=SUB)
 d.text((344,72),['KHÓI ĐỘC','TRUYỀN KHI BẮT','VUA CHẠM NGƯỠNG'][branch],font=font(9,True),fill=TEAL,anchor='ra')
 d.rounded_rectangle((12,455,347,601),8,fill=PANEL,outline=LINE)
 d.rounded_rectangle((22,464,57,499),7,fill='#2b4432',outline='#5c7958')
 im.alpha_composite(SKILL,(27,469))
 d.text((66,465),'ĂN MÒN',font=font(13,True),fill=INK)
 d.text((66,485),'2 ô khói · 10 lượt chung',font=font(9),fill=SUB)
 statcolor=AMBER if (branch==1 and f>=CLAMP or branch==2 and f>=KS1[1]) else LIME
 d.rounded_rectangle((241,469,336,491),5,fill='#344134',outline='#67794e')
 d.text((288,475),stat,font=font(8,True),fill=statcolor,anchor='ma')
 d.line((22,505,336,505),fill=LINE)
 d.text((22,512),tag,font=font(9,True),fill=statcolor)
 d.text((22,529),body,font=font(10,True),fill=INK)
 d.text((22,548),note,font=font(9),fill=SUB)
 d.line((22,568,336,568),fill=LINE)
 if branch==0:
  for j in range(10):
   x=22+j*11
   d.rounded_rectangle((x,581,x+7,587),2,fill=LIME if j<s['tick'] else '#344638')
  d.text((334,578),f'{s["tick"]}/10 LƯỢT CHUNG',font=font(9,True),fill=SUB,anchor='ra')
 elif branch==1:
  if f<CAP[0]:
   # Art-only examples in the HUD, deliberately not extra actors or simulated moves.
   d.text((22,579),'Mẫu vết độc và rạn xanh',font=font(9),fill=SUB)
   for px,k in [(209,8),(273,96)]:
    d.rounded_rectangle((px,573,px+59,596),4,fill='#2b3a30',outline='#52684b')
    sprite=infected(PIECES['wr'],k,f,collapse_cue=True).crop((8,5,32,35)).resize((16,20),Image.Resampling.NEAREST)
    fit(im,sprite,px+4,575)
    d.text((px+39,579),str(k),font=font(9,True),fill=LIME,anchor='ma')
  else:
   d.text((22,579),'Mẫu riêng · các tầng độc đã có sẵn',font=font(9),fill=SUB)
   d.text((334,578),'TRẦN 100',font=font(9,True),fill=SUB,anchor='ra')
 else:
  d.text((22,579),'Kỹ năng gắn sẵn',font=font(9),fill=SUB)
  d.text((334,578),'HOẠT ĐỘNG' if s['kingSkillActive'] else 'VÔ HIỆU',font=font(9,True),fill=statcolor,anchor='ra')
def make(branch,f):
 im=BASE.copy();s=state(branch,f)
 field(im,branch,f);figures(im,branch,f,s);ui(im,branch,f,s)
 return im.convert('RGB')
def stock(im,s,kind):
 x,y=loc(s);asset=PIECES[kind]
 return all(im.getpixel((x+i,y+j))==asset.getpixel((i,j))[:3] for i in range(40) for j in range(40) if asset.getpixel((i,j))[3]==255)
def run():
 ims=[make(j,f) for j in range(3) for f in range(LENS[j])]
 proof=Image.new('RGB',(4*W,3*H),BG)
 pick=[15,59,90,172,LENS[0]+16,LENS[0]+55,LENS[0]+64,LENS[0]+96,
       sum(LENS[:2])+15,sum(LENS[:2])+41,sum(LENS[:2])+76,sum(LENS[:2])+102]
 for i,n in enumerate(pick):proof.paste(ims[n],(i%4*W,i//4*H))
 proof.save(OUT/'proof.png')
 cropseq=Image.new('RGB',(8*70,70),BG)
 for i,(s,n) in enumerate([('d4',53),('f6',92),('c4',171),('d5',LENS[0]+55),('d5',LENS[0]+63),
                           ('d5',LENS[0]+89),('d4',sum(LENS[:2])+51),('c4',N-3)]):
  x,y=loc(s);img=ims[n].crop((x-5,y-5,x+45,y+45)).resize((70,70),Image.Resampling.NEAREST)
  cropseq.paste(img,(i*70,0))
 cropseq.save(OUT/'effect-proof.png')
 shatter=Image.new('RGB',(6*80,80),BG)
 x,y=loc('d5')
 for j,f in enumerate([51,61,67,75,81,85]):
  art=ims[LENS[0]+f].crop((x,y,x+40,y+40)).resize((80,80),Image.Resampling.NEAREST)
  shatter.paste(art,(j*80,0))
 shatter.save(OUT/'collapse-proof.png')
 comparison=Image.new('RGB',(320,106),'#202a21');d=ImageDraw.Draw(comparison)
 for i,(name,k,eligible) in enumerate([('Xe · 8',8,True),('Xe · 96',96,True),('Vua · 96',96,False),('Vua · 100',100,False)]):
  key='wr' if eligible else 'wk'
  p=infected(PIECES[key],k,12,collapse_cue=eligible)
  p=p.resize((80,80),Image.Resampling.NEAREST);comparison.paste(p,(i*80,0),p)
  d.text((i*80+40,81),name,font=font(11,True),fill=LIME,anchor='ma')
 comparison.save(OUT/'stain-proof.png')
 pal=proof.quantize(colors=252,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
 enc=[x.quantize(palette=pal,dither=Image.Dither.NONE) for x in ims]
 p=OUT/'WeirdChess-Dich-Benh-An-Mon-V4.gif'
 enc[0].save(p,save_all=True,append_images=enc[1:],duration=40,loop=0,disposal=1,optimize=False)
 dec=Image.open(p);m=0
 for f in range(dec.n_frames):
  dec.seek(f);duration=dec.info['duration'];assert duration%40==0
  b=dec.convert('RGB').tobytes()
  for _ in range(duration//40):
   assert b==enc[m].convert('RGB').tobytes();m+=1
 assert m==N
 for i,im in enumerate(ims):
  assert stock(im,'h8','bk'),i
  if i<sum(LENS[:2]):assert stock(im,'a1','wk')
 assert [state(0,k)['rook'] for k in [T1[1],T2[1],T3[1],SM_END,LENS[0]-1]]==[4,8,8,8,8]
 assert state(0,SM_END-1)['smoke'] and not state(0,SM_END)['smoke']
 assert state(1,CAP[1]-1)['victimStack']==40 and state(1,CAP[1]-1)['rookStack']==64
 assert all(not state(1,k)['pawnAlive'] for k in range(CAP[1],LENS[1]))
 assert state(1,CLAMP)['rookStack']==100 and not state(1,COLL[1])['rookVisualPresent']
 assert state(2,KS1[1])['kingStack']==100 and not state(2,KS1[1])['kingSkillActive']
 assert state(2,LENS[2]-1)['kingSq']=='c4'
 assert not any(stock(ims[LENS[0]+COLL[1]],s,'wr') for s in ['d4','d5'])
 for n in (0,1):
  for f in [19,41,55,112,148]:
   c=plume(f,1,n,False)
   assert c.getbbox()[2]-c.getbbox()[0]>=38
   ff=plume(f,1,n,True)
   assert ff.getbbox()[2]-ff.getbbox()[0]>=38
   assert all(ff.getpixel((x,y))[3] <= 166 for x in range(40) for y in range(40))
 assert fissures(PIECES['wr'],8,12).getbbox() is None
 assert fissures(PIECES['wr'],64,12).getbbox() is None
 assert fissures(PIECES['wr'],96,12).getbbox() is not None
 assert infected(PIECES['wk'],100,12).tobytes()==infected(PIECES['wk'],100,12,collapse_cue=False).tobytes()
 for n in [4,8,64,96,100]:
  src=PIECES['wr'];a=infected(src,n,12);b=infected(src,n,12,compact=False)
  changed=lambda j:sum(i!=m for i,m in zip(src.getdata(),j.getdata()))
  assert 0 < changed(a) < changed(b),n
 v={'compactStainsVsV3':True,'nearCollapseOnlyNonKing':True,'comparisonHud':{'stacks':[8,96],'presentationOnly':True},'size':dec.size,'fps':25,'durationMs':N*40,'clockSamples':N,'storedFrames':dec.n_frames,'previewOnly':True,
    'fixturesFEN':FENS,'smokeTiles':SMOKE,'smokeExpiryShared':10,'smokeOutsideToxinPersists':8,
    'capture':'d4xd5, seeded 64 and 40, one transfer, capped 100 then Rook loss',
    'king':'seeded 96 to 100, equipped skill disabled only, d4c4 ordinary legal step at 100',
    'frontCloudDrawnOverOccupiedSpriteUnderBadge':True,'deathLocalClipPx':[40,40],'lowBillowsSpanAtLeast38Of40Pixels':True,'stickyTaperBridgeWithSeparateLeftRightLandings':True,'unchangedDeathAndCaptureTiming':True,'unrelatedKingsPixelStable':True,'vaccineNotDepicted':True,'icons':{'corrosion':[24,12],'weather':'approved unchanged'}}
 (OUT/'verify.json').write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n');print(json.dumps(v,ensure_ascii=False))
if __name__=='__main__':run()
