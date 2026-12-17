from pathlib import Path
from functools import lru_cache
from math import sin
import sys,json
from PIL import Image,ImageDraw,ImageFont,ImageChops
from acid import sm,col,frame
from corrosion import infected
from vaccine import icons,pad,cleanse,receive
HERE=Path(__file__).resolve().parent
OUT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else HERE.parent
OUT.mkdir(exist_ok=True,parents=True)
AS=HERE/'assets';icons(AS)
W,H=360,610;BX,BY,T=20,108,40
LENS=(178,162);N=sum(LENS)
FENS=['7k/7p/8/8/3R4/8/P7/K7 w - - 0 1','7k/7p/8/3pP3/8/8/P7/K7 w - d6 0 2']
VAX=(('b2','f3','d5','g7'),('b2','f3','d6','g7'))
RSTEP=(59,72);PDONE=72;EXP=144
RWITH=((92,'h7','h6'),(105,'a2','a3'),(118,'h6','h5'),(131,'a3','a4'),(144,'h5','h4'))
PSTEP=(59,72);PCLEAR=95
BG='#111814';PANEL='#1e2c2e';LINE='#365354';INK='#edf8ed';SUB='#b9cdc5'
MINT='#bff9ee';LIME='#d8ef80';JADE='#8bdbac';AMBER='#e7cf96'
BORDER=Image.open(AS/'board/frame.png').convert('RGBA')
TILES=[Image.open(AS/'board'/f).convert('RGBA') for f in ['light.png','dark.png']]
PIECES={p.stem:Image.open(p).convert('RGBA') for p in (AS/'pieces').glob('*.png')}
WEATHER=Image.open(AS/'plague.png').convert('RGBA');MICRO=Image.open(AS/'small-plague.png').convert('RGBA')
SKILL=Image.open(AS/'vaccine.png').convert('RGBA')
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
 d.text((BX+2,BY+1+k*T),str(8-k),font=font(8,True),fill='#242d33' if k%2==0 else '#eee9db')
 d.text((BX+33+k*T,BY+306),chr(97+k),font=font(8,True),fill='#eee9db' if k%2==0 else '#242d33')
def state(branch,f):
 if branch==0:
  tick=int(f>=PDONE)+sum(f>=e for e,_,_ in RWITH)
  return {'rook':'d5' if f>=PDONE else 'd4','acid':0 if f>=PDONE else 3,
          'toxin':0 if f>=PDONE else 24,'tick':tick,'vaxActive':tick<6}
 # Last black move d7-d5 is already given by this legal FEN. Transit is an animation
 # of a single move/event. The victim is removed, transferred once, and toxin cleared
 # before threshold resolution, all atomically at PDONE, not stacked into future frames.
 return {'pawn':'d6' if f>=PDONE else 'e5','acid':0,'toxin':0 if f>=PDONE else 64,
          'victimPresent':f<PDONE,'victimToxin':40 if f<PDONE else 0,
          'poisonTransferEvent':f==PDONE,'vaxActive':True}
def pill(im,x,y,amount,tone,f,opacity=1):
 if opacity<=0:return
 q=23;l=Image.new('RGBA',(q,12));d=ImageDraw.Draw(l)
 edge=LIME if tone=='acid' else JADE
 d.polygon([(3,0),(q-4,0),(q-1,3),(q-1,8),(q-4,11),(3,11),(0,8),(0,3)],
           fill=col('#24382c',opacity),outline=col(edge,opacity*(.90+.10*sin(f*.15)**2)))
 if tone=='acid':d.polygon([(4,2),(6,5),(6,7),(4,9),(2,7),(2,5)],fill=col(edge,opacity))
 else:
  d.ellipse((2,3,6,8),outline=col(edge,opacity));d.point((4,5),fill=col(MINT,opacity))
 d.text((14,-1),str(amount),font=font(8,True),fill=col(edge,opacity),anchor='ma')
 fit(im,l,x,y)
def coating(sprite,acid,toxin,f):
 if not acid and not toxin:return sprite
 im=infected(sprite,toxin,f).copy()
 if acid:
  l=Image.new('RGBA',sprite.size);d=ImageDraw.Draw(l)
  for j,(x,y) in enumerate([(13,25),(20,18),(24,30),(15,13),(27,24),(17,29)]):
   a=.63+.22*sin(f*.17+j)**2
   d.polygon([(x,y-2),(x+1,y),(x,y+1),(x-1,y)],fill=col('#668041',a))
   d.point((x,y-1),fill=col(LIME,a*.94))
  l.putalpha(ImageChops.multiply(l.getchannel('A'),sprite.getchannel('A')))
  im.alpha_composite(l)
 return im
def draw_stock(im,s,k):fit(im,PIECES[k],*loc(s))
def by_moves(f,start,seq):
 for e,o,t in seq:
  if f<e:return xy(o,t,sm(e-7,e,f))
  start=t
 return loc(start)
def vac_alpha(branch,f):
 if branch==0:return sm(14,34,f)*(1-sm(EXP,164,f))
 return sm(0,13,f)
def board(im,branch,f,s):
 if branch==0:frame(im,f,font,MICRO)
 a=vac_alpha(branch,f)
 target='d5' if branch==0 else 'd6';qx,qy=loc(target)
 wash=(f-PDONE)/28 if branch==0 else (f-PCLEAR)/30
 pulse=sm(0,.20,wash)*(1-sm(.42,1,wash)) if wash>0 else 0
 for j,q in enumerate(VAX[branch]):
  fit(im,pad(f,a,j,pulse if q==target else 0),*loc(q))
 if wash>0:fit(im,cleanse(f,wash,False),qx,qy)
 draw_stock(im,'a1','wk');draw_stock(im,'h8','bk')
 if branch==0:
  fit(im,PIECES['wp'],*by_moves(f,'a2',(RWITH[1],RWITH[3])))
  fit(im,PIECES['bp'],*by_moves(f,'h7',(RWITH[0],RWITH[2],RWITH[4])))
  x,y=xy('d4','d5',sm(*RSTEP,f))
  img=coating(PIECES['wr'],s['acid'],s['toxin'],f)
  # Only old pigment remnants are animated past the committed cleanse; badge values are gone.
  if PDONE<=f<PDONE+11:
   p=coating(PIECES['wr'],3,24,f)
   img=Image.blend(p,PIECES['wr'],sm(PDONE,PDONE+11,f))
  fit(im,img,x,y)
  if wash>0:fit(im,cleanse(f,wash,True),qx,qy)
  if s['acid']:pill(im,x-1,y-1,3,'acid',f)
  if s['toxin']:pill(im,x+21,y-1,24,'toxin',f)
 else:
  draw_stock(im,'a2','wp');draw_stock(im,'h7','bp')
  if s['victimPresent']:
   x,y=loc('d5');fit(im,coating(PIECES['bp'],0,40,f),x,y);pill(im,x+21,y-2,40,'toxin',f)
  x,y=xy('e5','d6',sm(*PSTEP,f));img=coating(PIECES['wp'],0,s['toxin'],f)
  if PDONE<=f<PCLEAR+9:
   # Contact transfer + purge is presentation-only; no frame commits fatal stacks.
   strength=sm(PDONE,PDONE+9,f)*(1-sm(PCLEAR,PCLEAR+9,f))
   img=Image.blend(PIECES['wp'],coating(PIECES['wp'],0,64,f),strength)
  fit(im,img,x,y)
  if wash>0:fit(im,cleanse(f,wash,True),qx,qy)
  if s['toxin']:pill(im,x+21,y-3,64,'toxin',f)
  if PDONE<f<PCLEAR:
   fit(im,receive((f-PDONE)/(PCLEAR-PDONE)),qx,qy)
   p=sm(PDONE+1,PDONE+8,f)*(1-sm(PCLEAR-6,PCLEAR,f))
   l=Image.new('RGBA',(26,14));g=ImageDraw.Draw(l)
   g.text((13,0),'+40',font=font(9,True),fill=col(MINT,p),stroke_width=1,stroke_fill=col('#17382d',p),anchor='ma')
   fit(im,l,qx+22,qy-4)
def messages(branch,f,s):
 if branch==0:
  if f<28:return 'DỊCH BỆNH · VẮC-XIN','Bốn ô Vắc-xin hiện trên bàn.','Hai ô mỗi nửa, không trùng ô mưa hay ô khói.','4 Ô'
  if f<PDONE:return 'XE ĐANG MANG HAI LOẠI ĐỘC','Xe D4 có 3 tầng ăn mòn và 24 tầng độc.','Xe tới D5, một ô Vắc-xin đang mở.','CHƯA GIẢI'
  if f<108:return 'ĐỨNG TRÊN Ô · GIẢI CẢ HAI','D5 gỡ 3 tầng ăn mòn và 24 tầng độc.','Xe giữ D5, ô Vắc-xin vẫn còn hiệu lực.','ĐÃ GIẢI'
  if f<EXP:return 'Ô KHÔNG MẤT KHI ĐÃ DÙNG','Bốn ô vẫn sáng trong thời hạn.','Xe sạch độc, không được miễn nhiễm.','ĐANG MỞ'
  return 'HẾT HẠN ĐÚNG LƯỢT CHUNG 6','Cả bốn ô mờ đi, Xe vẫn giữ D5.','Nền ô trở lại bình thường.','ĐÃ HẾT'
 if f<PDONE:return 'MẪU RIÊNG · BẮT TỐT QUA ĐƯỜNG','Trắng E5 có 64 độc; Tốt Đen D5 có 40.','Đen vừa D7–D5. Ô đáp D6 là Vắc-xin.','64 VÀ 40'
 if f<PCLEAR:return '1 · TRUYỀN 40 TẦNG ĐỘC MỘT LẦN','Tốt Trắng ăn qua đường, đáp lên D6.','Độc truyền từ D5 trước khi được gỡ ở D6.','TRUYỀN +40'
 return '2 · GIẢI ĐỘC TRƯỚC KHI XÉT CHẾT','Vắc-xin gỡ độc ở D6 trước ngưỡng chết.','Tốt Trắng sống, Tốt Đen đã bị ăn.','TỐT SỐNG'
def ui(im,branch,f,s):
 d=ImageDraw.Draw(im);tag,body,note,stat=messages(branch,f,s)
 d.text((16,10),'WEIRDCHESS   /   THỜI TIẾT',font=font(9,True),fill=SUB)
 d.text((344,10),f'0{branch+1} / 02',font=font(10,True),fill=MINT,anchor='ra')
 d.text((14,26),'Dịch Bệnh',font=font(26,True),fill=INK)
 d.rounded_rectangle((277,30,346,66),7,fill=PANEL,outline=LINE)
 fit(im,WEATHER,284,36);d.text((316,42),'V2',font=font(10,True),fill=MINT)
 d.text((16,72),'Mẫu VFX · riêng Vắc-xin',font=font(9),fill=SUB)
 d.text((344,72),('GIẢI HAI TRẠNG THÁI','THỨ TỰ TRUYỀN VÀ GIẢI')[branch],font=font(9,True),fill=MINT,anchor='ra')
 d.rounded_rectangle((12,455,347,601),8,fill=PANEL,outline=LINE)
 d.rounded_rectangle((22,464,57,499),7,fill='#275151',outline='#5f8b86')
 fit(im,SKILL,27,469)
 d.text((66,465),'VẮC-XIN',font=font(13,True),fill=INK)
 d.text((66,485),'4 ô · 2 mỗi nửa · 6 lượt chung',font=font(9),fill=SUB)
 d.rounded_rectangle((241,469,336,491),5,fill='#304c4b',outline='#668581')
 d.text((288,475),stat,font=font(8,True),fill=MINT,anchor='ma')
 d.line((22,505,336,505),fill=LINE)
 d.text((22,512),tag,font=font(9,True),fill=MINT)
 d.text((22,529),body,font=font(10,True),fill=INK)
 d.text((22,548),note,font=font(9),fill=SUB)
 d.line((22,568,336,568),fill=LINE)
 if branch==0:
  for j in range(6):
   x=22+j*12
   d.rounded_rectangle((x,581,x+7,587),2,fill=MINT if j<s['tick'] else '#344a49')
  d.text((334,578),f'{s["tick"]}/6 LƯỢT CHUNG',font=font(9,True),fill=SUB,anchor='ra')
 else:
  d.text((22,578),'Truyền độc / Giải độc / Xét ngưỡng',font=font(9),fill=SUB)
  d.text((334,578),'MẪU THỨ TỰ',font=font(9,True),fill=MINT,anchor='ra')
def make(branch,f):
 im=BASE.copy();s=state(branch,f)
 board(im,branch,f,s);ui(im,branch,f,s)
 return im.convert('RGB')
def stock(im,s,kind):
 x,y=loc(s);sp=PIECES[kind]
 return all(im.getpixel((x+i,y+j))==sp.getpixel((i,j))[:3]
            for i in range(40) for j in range(40) if sp.getpixel((i,j))[3]==255)
def run():
 ims=[make(j,f) for j in range(2) for f in range(LENS[j])]
 proof=Image.new('RGB',(4*W,2*H),BG)
 pick=[31,53,80,170,LENS[0]+39,LENS[0]+83,LENS[0]+105,LENS[0]+151]
 for i,n in enumerate(pick):proof.paste(ims[n],(i%4*W,i//4*H))
 proof.save(OUT/'proof.png')
 strip=Image.new('RGB',(8*70,70),BG)
 for i,(sq,j,p) in enumerate([('d4',0,56),('d5',0,70),('d5',0,83),('d5',0,136),
                              ('d5',1,50),('d6',1,83),('d6',1,105),('d6',1,152)]):
  x,y=loc(sq);crop=ims[sum(LENS[:j])+p].crop((x-5,y-5,x+45,y+45)).resize((70,70),Image.Resampling.NEAREST)
  strip.paste(crop,(i*70,0))
 strip.save(OUT/'cleanse-proof.png')
 pal=proof.quantize(colors=252,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
 enc=[x.quantize(palette=pal,dither=Image.Dither.NONE) for x in ims]
 p=OUT/'WeirdChess-Dich-Benh-Vac-xin-V2.gif'
 enc[0].save(p,save_all=True,append_images=enc[1:],duration=40,loop=0,disposal=1,optimize=False)
 dec=Image.open(p);m=0
 for f in range(dec.n_frames):
  dec.seek(f);duration=dec.info['duration'];assert duration%40==0
  b=dec.convert('RGB').tobytes()
  for _ in range(duration//40):
   assert b==enc[m].convert('RGB').tobytes(),(f,m);m+=1
 assert m==N
 for age in (0,16,34,74,121):
  mk=pad(age,1)
  x0,y0,x1,y1=mk.getbbox()
  assert 2<=x0 and 2<=y0 and x1<=38 and y1<=38
  assert mk.getpixel((20,20))[3]==255
 assert not pad(164,0).getbbox()
 assert all(stock(im,'a1','wk') and stock(im,'h8','bk') for im in ims)
 assert all(len(set(pads))==4 and sum(int(s[1])<=4 for s in pads)==2 for pads in VAX)
 assert (state(0,71)['acid'],state(0,71)['toxin'])==(3,24)
 assert (state(0,PDONE)['acid'],state(0,PDONE)['toxin'])==(0,0)
 assert state(0,EXP-1)['vaxActive'] and not state(0,EXP)['vaxActive']
 assert state(0,EXP)['tick']==6 and stock(ims[LENS[0]-1],'d5','wr')
 assert state(1,PDONE-1)['victimToxin']==40 and state(1,PDONE-1)['toxin']==64
 assert sum(state(1,f)['poisonTransferEvent'] for f in range(LENS[1]))==1
 assert all(state(1,f)['toxin']==0 and not state(1,f)['victimPresent'] for f in range(PDONE,LENS[1]))
 assert stock(ims[-1],'d6','wp') and not stock(ims[-1],'d5','bp')
 v={'size':dec.size,'fps':25,'durationMs':N*40,'clockSamples':N,'storedFrames':dec.n_frames,'previewOnly':True,
    'fixturesFEN':FENS,'fixedVaccineTilesPerScene':VAX,'twoPerHalf':True,'noRainOrSmokeOverlay':True,'expiryShared':6,
    'normal':'white rook d4-d5, seeded acid=3 and toxin=24, both cleared, rook stands, tile remains until 6',
    'capture':'white pawn e5xd6 en passant; victim d5 40, capturer 64; transfer once, clear before fatal check, pawn lives d6',
    'solidInlaidCrossNoCircularPad':True,'atomicStateNoLethalInterimBadge':True,'bothKingsPixelStable':True,'cleanseIcons':{'vaccine':[24,12],'weather':'approved unchanged'}}
 (OUT/'verify.json').write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n');print(json.dumps(v,ensure_ascii=False))
if __name__=='__main__':run()
