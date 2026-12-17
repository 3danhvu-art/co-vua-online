from pathlib import Path
from functools import lru_cache
from math import sin
import hashlib,json,subprocess,sys
from PIL import Image,ImageDraw,ImageFont,ImageChops
from frost import sm,col,clamp,ice_badge,ice_micro,floor_marks,activation,cold_front,scale,spark,lino,chip
HERE=Path(__file__).resolve().parent
DEST=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else HERE.parent
DEST.mkdir(parents=True,exist_ok=True)
AS=HERE/'assets';W,H=360,610;BX=20;BY=108
F=json.loads((HERE/'fixture.json').read_text())
BORDER=Image.open(AS/'board/frame.png').convert('RGBA')
TILES=[Image.open(AS/'board'/p).convert('RGBA') for p in ['light.png','dark.png']]
PIECES={p.stem:Image.open(p).convert('RGBA') for p in (AS/'pieces').glob('*.png')}
ICONS=[ice_badge(),ice_micro(),ice_badge(True),ice_micro(True)]
BG='#101724';MID='#1b2839';LINE='#36516a';INK='#eff8ff';SUB='#b0c7db';ICE='#b8eaff';PALE='#e1f6fa'
N=184;URG=35;MOVE=(62,76);EVENT=MOVE[1];BUILD=(96,122)
@lru_cache(None)
def font(n,b=False):return ImageFont.truetype(str(AS/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),n)
def loc(s):return BX+(ord(s[0])-97)*40,BY+(8-int(s[1]))*40
def fit(im,l,x,y):im.alpha_composite(l,(round(x),round(y)))
def interp(a,b,k):
 return tuple(round(x+(y-x)*k) for x,y in zip(loc(a),loc(b)))
def atile(s):
 i,j=loc(s);return (i,j,i+40,j+40)
def checksum(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def stock():
 im=Image.new('RGBA',(W,H),BG)
 im.alpha_composite(BORDER,(0,88));d=ImageDraw.Draw(im)
 for j in range(8):
  for i in range(8):im.alpha_composite(TILES[(i+j)%2],(BX+i*40,BY+j*40))
 for k in range(8):
  d.text((BX+2,BY+1+k*40),str(8-k),font=font(8,True),fill='#242d33' if k%2==0 else '#eee9db')
  d.text((BX+33+k*40,BY+306),chr(97+k),font=font(8,True),fill='#eee9db' if k%2==0 else '#242d33')
 return im
BASE=stock()
@lru_cache(None)
def seq(key,layers):
 data=(HERE/'raw'/f'{key}.rgba').read_bytes();assert len(data)==6400*50*layers
 return tuple(tuple(Image.frombytes('RGBA',(40,40),data[(i*layers+k)*6400:(i*layers+k+1)*6400]) for k in range(layers)) for i in range(50))
def events(f):
 if f<URG: return F['forecast'],8,'forecast'
 if f<EVENT:return F['imminent'],1,'imminent'
 return F['after'],8,'active'
def ice_banner(im,f):
 p=sm(EVENT,EVENT+7,f)*(1-sm(105,119,f))
 if not p:return
 # A hand-cut six-sided plaque, two flanking glaciers and constrained frost runs. Banner is not a turn modal.
 d0=Image.new('RGBA',(340,92));d=ImageDraw.Draw(d0)
 for side in range(2):
  def o(x,y):return (x if side==0 else 339-x,y)
  for i in range(5):
   y=19+i*14
   a=p*(.44+.1*i)
   lino(d,[o(0,y),o(37+4*i,y),o(54+4*i,y+9),o(100,y+9)],'#6aadd5',a,2)
  for i,poly in enumerate([[(0,62),(13,60),(22,48),(37,58),(52,30),(64,41),(73,38),(93,65),(55,75),(5,75)],
          [(23,64),(37,56),(52,30),(64,40),(55,39),(52,42),(49,51),(44,51),(37,64)],
          [(54,58),(73,38),(84,57),(67,63)]]):
   d.polygon([o(x,y) for x,y in poly],fill=col(('#274d74','#8ed4f5','#467fad')[i],p*.94))
  for a,b in [((9,68),(56,69)),((44,44),(49,38)),((64,46),(73,39)),((3,16),(22,16)),((88,74),(104,74))]:
   lino(d,[o(*a),o(*b)],'#c8f0fd',p*.64)
 hull=[(35,46),(56,22),(107,11),(233,11),(283,22),(304,46),(282,70),(234,82),(106,82),(56,70)]
 d.polygon([(x,y+3) for x,y in hull],fill=col('#0b1728',p*.73))
 d.polygon(hull,fill=col('#152f47',p*.98),outline=col('#6fa8cd',p))
 d.line(hull[0:6],fill=col('#c6ebfc',p),width=2)
 d.line([(52,46),(67,28),(108,19),(232,19),(272,28),(289,46)],fill=col('#42698b',p))
 d.line([(51,49),(67,65),(113,74),(226,74),(271,65),(288,49)],fill=col('#42698b',p))
 for x in (76,264):
  chip(d,x,48,3,3,'#9ad9f6',p)
 for x in (104,236):
  for i in range(3):d.point((x+i,72),fill=col('#a8def2',p*(.40+i*.2)))
 name_y=round(31+3*(1-p))
 d.text((170,name_y),'KỶ BĂNG HÀ',font=font(23,True),anchor='ma',fill=col('#f5fdff',p))
 d.text((170,58),'ĐỢT THỜI TIẾT BẮT ĐẦU',font=font(9,True),anchor='ma',fill=col(ICE,p))
 fit(im,d0,10,219)
def layer_board(f):
 snap,delta,c=events(f);im=BASE.copy();over=Image.new('RGBA',(W,H))
 for j,s in enumerate(F['hit']):
  x,y=loc(s)
  fade=1-sm(BUILD[0]+j*2,BUILD[0]+j*2+10,f)
  if fade:
   l=1 if c=='forecast' else 3
   native,=seq('warn-'+s+'-'+str(l),1)[(f+11*j)%50]
   fit(im,floor_marks(native,f,j,l,fade),x,y)
  if f>=BUILD[0]:
   p=clamp((f-BUILD[0]-j*2)/(BUILD[1]-BUILD[0]))
   if p:
    b,o=seq('wall-'+s,2)[(f+11*j)%50]
    under,above=activation(b,o,f,j,p,landed=p>=1)
    fit(im,under,x,y);fit(over,above,x,y)
 for s,k in snap['board'].items():
  xy=interp('h4','h3',sm(*MOVE,f)) if s=='h4' and c=='imminent' else loc(s)
  fit(im,PIECES[k],*xy)
 im.alpha_composite(over)
 if EVENT<f<BUILD[1]+3:
  cold_front(im,f,EVENT-1,BUILD[1]+3)
 ice_banner(im,f)
 return im
def stage(f):
 if f<URG:return ('DỰ BÁO','8 NƯỚC','Viền băng mỏng đánh dấu ba ô từ sớm.','Tượng C4 và Mã D5 vẫn đứng ngoài băng.',0)
 if f<MOVE[0]:return ('SẮP KÍCH HOẠT','1 NƯỚC','Viền sáng hơn khi gần tới lượt kích hoạt.','Vẫn là ba ô cũ; không mở thêm vùng mới.',1)
 if f<EVENT:return ('SẮP KÍCH HOẠT','1 NƯỚC','Tốt Đen H4 đi H3; sát thời điểm kích hoạt.','Hiệu ứng không tác động đến quân ngoài ô.',1)
 if f<BUILD[0]:return ('ĐỢT THỜI TIẾT','BẮT ĐẦU','Làn tuyết lướt qua để báo đợt Kỷ Băng Hà.','Chỉ ba ô đã cảnh báo mới dựng Tường Băng.',2)
 if f<BUILD[1]+4:return ('TƯỜNG BĂNG DỰNG LÊN','8 NƯỚC','Băng dựng từ nền, dày lên thành một khối.','Tượng C4 và Mã D5 đóng băng tại chỗ.',2)
 return ('TƯỜNG BĂNG ĐANG MỞ','8 NƯỚC','Ô F7 trống vẫn có tường; hai quân còn nguyên.','Không có quân nào bật văng hay bị loại.',3)
def ui(im,f):
 d=ImageDraw.Draw(im);tag,length,main,extra,phase=stage(f)
 d.text((16,10),'WEIRDCHESS  /  THỜI TIẾT CŨ',font=font(9,True),fill=SUB)
 d.text((344,10),'VFX 01',font=font(9,True),fill=ICE,anchor='ra')
 d.text((14,27),'Kỷ Băng Hà',font=font(26,True),fill=INK)
 d.rounded_rectangle((278,30,346,66),7,fill=MID,outline=LINE)
 fit(im,ICONS[0],283,36);d.text((314,42),'V1',font=font(10,True),fill=ICE)
 d.text((16,72),'Mẫu VFX · báo đợt và Tường Băng',font=font(9),fill=SUB)
 snap,_,_=events(f)
 d.text((344,72),f'NƯỚC CHUNG {snap["ply"]:02d}',font=font(9,True),fill=ICE,anchor='ra')
 d.rounded_rectangle((12,455,347,601),8,fill=MID,outline=LINE)
 d.rounded_rectangle((22,465,57,500),7,fill='#234366',outline='#628fbd')
 fit(im,ICONS[2],27,470)
 d.text((66,464),'TƯỜNG BĂNG',font=font(13,True),fill=INK)
 d.text((66,486),'C4 · D5 · F7',font=font(9,True),fill=SUB)
 d.rounded_rectangle((240,469,336,490),5,fill='#233d56',outline='#6d9dc2')
 d.text((288,474),length,font=font(8,True),fill=ICE,anchor='ma')
 d.line((22,507,336,507),fill=LINE)
 d.text((22,514),tag,font=font(9,True),fill=ICE)
 d.text((22,532),main,font=font(9.5),fill=INK)
 d.text((22,551),extra,font=font(9),fill=SUB)
 d.line((22,571,336,571),fill=LINE)
 for j,(x,label,icon) in enumerate([(22,'Dự báo',ICONS[3]),(98,'Sắp mở',ICONS[3]),(183,'Dựng',ICONS[1]),(263,'Đang mở',ICONS[3])]):
  fit(im,scale(icon,1 if j==phase else .43),x,580)
  d.text((x+15,578),label,font=font(9,j==phase),fill=ICE if j==phase else SUB)
def render(f):
 im=layer_board(f);ui(im,f)
 return im.convert('RGB')
def run():
 tmp=HERE/'raw';tmp.mkdir(exist_ok=True)
 for k,p in PIECES.items():(tmp/f'{k}.sprite').write_bytes(p.tobytes())
 subprocess.run(['node',str(HERE/'bake.mjs')],check=True,cwd=HERE)
 for icon,name in zip(ICONS,('ky-bang-ha','small-ky-bang-ha','tuong-bang','small-tuong-bang')):icon.save(DEST/(name+'.png'))
 imgs=[render(f) for f in range(N)]
 frames=[18,48,92,114,139,173]
 proof=Image.new('RGB',(W*3,H*2),BG)
 for i,f in enumerate(frames):proof.paste(imgs[f],(i%3*W,i//3*H))
 proof.save(DEST/'proof.png')
 # Contact strip focuses the exact two occupied orientations and empty F7.
 strip=Image.new('RGB',(6*84,3*92),BG);d=ImageDraw.Draw(strip)
 for r,s in enumerate(['c4','d5','f7']):
  for i,f in enumerate([18,49,96,109,121,168]):
   x,y=loc(s);strip.paste(imgs[f].crop((x,y,x+40,y+40)).resize((80,80),Image.Resampling.NEAREST),(i*84,r*92))
   d.text((i*84+3,r*92+79),f'{s.upper()}  {f/25:.2f}s',font=font(9,True),fill=SUB)
 strip.save(DEST/'wall-close-up.png')
 pal=proof.quantize(colors=256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
 enc=[im.quantize(palette=pal,dither=Image.Dither.NONE) for im in imgs]
 name='WeirdChess-Ky-Bang-Ha-Tuong-Bang-V1.gif';p=DEST/name
 enc[0].save(p,save_all=True,append_images=enc[1:],duration=40,loop=0,disposal=1,optimize=False)
 dec=Image.open(p);m=0
 for f in range(dec.n_frames):
  dec.seek(f); delay=dec.info['duration'];assert delay%40==0
  got=dec.convert('RGB').tobytes()
  for _ in range(delay//40):
   assert got==enc[m].convert('RGB').tobytes(),('decode',f,m)
   m+=1
 assert m==N
 # Away from the confirmed footprint, exact stationary pieces and stock board pixels remain after the cinematic.
 unaffected=0
 for y in range(8):
  for x in range(8):
   s=chr(97+x)+str(8-y)
   if s in F['hit'] or s in ('h3','h4'):continue
   box=atile(s)
   assert imgs[62].crop(box).tobytes()==imgs[167].crop(box).tobytes(),s
   unaffected+=1
 assert all(s not in F['after']['board'] or F['after']['board'][s][-1]!='k' for s in F['hit'])
 assert all(F['imminent']['board'].get(s)==F['after']['board'].get(s) for s in F['hit'])
 assert all(imgs[62].crop(atile(s)).tobytes()!=imgs[167].crop(atile(s)).tobytes() for s in F['hit'])
 j={'gif':name,'sha256':checksum(p),'size':p.stat().st_size,'dimensions':[W,H],'samples':m,'gifFrames':dec.n_frames,'fps':25,'durationMs':m*40,
    'decodedPixelExact':True,'untouchedBoardSquaresByteExact':unaffected,'assetFixture':F,
    'proofFrames':frames,'timing':{'forecast':0,'nextObservedSnapshot':URG,'legalMove':MOVE,'waveAndWallSameLogicFrame':EVENT,'boardVisualBuild':BUILD,'noExpiryDepicted':True},
    'freezePieceInputs':{s:F['after']['board'].get(s) for s in F['hit']},
    'scope':'Visual concept only. Timing is presentation of one committed engine event; no rules, countdown logic or integrated runtime changed.'}
 (DEST/'verify.json').write_text(json.dumps(j,indent=2,ensure_ascii=False)+'\n');print(j)
if __name__=='__main__':run()
