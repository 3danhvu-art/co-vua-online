from pathlib import Path
from functools import lru_cache
from math import sin
import sys,json
from PIL import Image,ImageDraw,ImageFont
from shadow import create_shadow,save_icons,idle,summon,materialize,strike,disperse
from wormhole import smooth,col,clamp,diamond
HERE=Path(__file__).resolve().parent
OUT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else HERE.parent
OUT.mkdir(exist_ok=True,parents=True)
AS=HERE/'assets';save_icons(AS)
W,H=360,600;BX,BY,T=20,108,40;N=284
FEN='7k/7p/8/4p3/8/8/P7/K3R3 b - - 0 10'
SPAWN='d4';TARGET='e5'
B20=(8,16);W21=(63,72);B22=(94,103);W23=(125,134);B24=(156,165)
HUNT=(176,188); ROOK=(225,240)
BG='#12121d';PANEL='#1d1a2d';LINE='#413852';INK='#f7eee7';SUB='#c1bad1'
LILAC='#c7afff';CYAN='#bce7ff';IRIS='#8c73ce';VOID_D='#17112c'
TILES=[Image.open(AS/'board'/f).convert('RGBA') for f in ['light.png','dark.png']]
PIECES={p.stem:Image.open(p).convert('RGBA') for p in (AS/'pieces').glob('*.png')}
W_HUD=Image.open(AS/'void.png').convert('RGBA');SKILL=Image.open(AS/'shadow.png').convert('RGBA')
SMALL=Image.open(AS/'small-shadow.png').convert('RGBA');UNIT=create_shadow()
BASE=Image.new('RGBA',(W,H),BG);BASE.alpha_composite(Image.open(AS/'board/frame.png').convert('RGBA'),(0,88))
for j in range(8):
 for i in range(8): BASE.alpha_composite(TILES[(i+j)%2],(BX+i*T,BY+j*T))
@lru_cache(None)
def font(n,b=False):return ImageFont.truetype(str(AS/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),n)
def loc(s):return BX+(ord(s[0])-97)*T,BY+(8-int(s[1]))*T
def xy(s,d,p):return tuple(round(a+(b-a)*p) for a,b in zip(loc(s),loc(d)))
def fit(im,l,x,y):
 x,y=round(x),round(y);box=(max(0,-x),max(0,-y),min(l.width,W-x),min(l.height,H-y))
 if box[2]>box[0] and box[3]>box[1]:im.alpha_composite(l.crop(box),(x+box[0],y+box[1]))
d=ImageDraw.Draw(BASE)
for k in range(8):
 d.text((BX+2,BY+1+k*T),str(8-k),font=font(8,True),fill='#242f3c' if k%2==0 else '#eddfd5')
 d.text((BX+32+k*T,BY+306),chr(97+k),font=font(8,True),fill='#eddfd5' if k%2==0 else '#242f3c')
def state(f):
 turns=19+sum(f>=end for _,end in [B20,W21,B22,W23,B24,ROOK])
 shadow=None if f<B20[1] or f>=ROOK[1] else SPAWN if f<HUNT[1] else TARGET
 wait=min(4,max(0,24-turns)) if 20<=turns<=24 else None
 return dict(shared=turns,shadow=shadow,wait=wait,blackP=f<HUNT[1],wonByCapture=f>=ROOK[1])
def coordinates(f):
 white=xy('a2','a3',smooth(*W21,f)) if f<W23[0] else xy('a3','a4',smooth(*W23,f))
 hp=xy('h7','h6',smooth(*B20,f)) if f<B22[0] else xy('h6','h5',smooth(*B22,f)) if f<B24[0] else xy('h5','h4',smooth(*B24,f))
 rook=xy('e1',TARGET,smooth(*ROOK,f))
 return white,hp,rook
def shadow_xy(f):return loc(SPAWN) if f<HUNT[0] else xy(SPAWN,TARGET,smooth(*HUNT,f))
def actor_fade(art,gain):
 if gain>=.999:return art
 p=art.copy();p.putalpha(p.getchannel('A').point([round(v*clamp(gain)) for v in range(256)]))
 return p
def counter(im,s,amount,f):
 l=Image.new('RGBA',(15,15));d=ImageDraw.Draw(l)
 c=(f-2)%31
 d.polygon([(4,0),(10,0),(14,4),(14,10),(10,14),(4,14),(0,10),(0,4)],
           fill='#201632',outline='#987ad9' if c>8 else '#c5b7f7')
 d.text((7,1),str(amount),font=font(9,True),fill='#e8e8ff',anchor='ma')
 x,y=s;fit(im,l,x+24,y+2)
def color_tick(im,f):
 # Subtle four directional motes converging around the actual intended victim;
 # not a selection cursor, not a persistent status.
 if not 169<=f<HUNT[1]:return
 q=smooth(169,176,f)*(1-smooth(182,188,f))
 x,y=loc(TARGET);l=Image.new('RGBA',(40,40));d=ImageDraw.Draw(l)
 for i,j in [(4,20),(20,5),(35,20),(20,35)]:
  r=2+(f//3)%2
  diamond(d,i,j,r,col(LILAC,q*.73))
 fit(im,l,x,y)
def figures(im,f,s):
 if B20[1]<=f<52:
  x,y=loc(SPAWN);fit(im,summon(f,(f-B20[1])/(52-B20[1])),x-4,y-7)
 if B20[1]<=f<ROOK[1]:
  x,y=shadow_xy(f); q=smooth(25,48,f)
  fit(im,idle(f,.18+.82*q,.70 if f<HUNT[0] and f>169 else .22),x-3,y)
 color_tick(im,f)
 if 177<f<205:
  x,y=loc(TARGET);fit(im,strike(f,(f-177)/28),x-4,y-4)
 wp,bp,r0=coordinates(f)
 for kind,coords in [('wk',loc('a1')),('bk',loc('h8')),('wp',wp),('bp',bp)]:
  fit(im,PIECES[kind],*coords)
 if f<HUNT[1]:
  p=smooth(181,HUNT[1],f);x,y=loc(TARGET)
  fit(im,actor_fade(PIECES['bp'],1-p*.81),x,y+round(p*3))
  if p>0:
   l=Image.new('RGBA',(40,40));d=ImageDraw.Draw(l)
   for j in range(12):
    q=(f*.10+j*.29)%1
    ax=round(20+(1 if j%2 else -1)*(6+7*q));ay=round(31-q*(10+j%4*2))
    d.point((ax,ay),fill=col(LILAC,p*sin(q*3.14159)*.87))
   fit(im,l,x,y)
 if 25<=f<ROOK[1]:
  sx,sy=shadow_xy(f);p=smooth(25,48,f)
  breath=round(sin(f*.17)*1.13) if f>=48 and not HUNT[0]<=f<HUNT[1] else 0
  fit(im,materialize(UNIT,p),sx,sy+breath)
  if 43<=f<B24[1] and s['wait']>0:counter(im,(sx,sy),s['wait'],f)
 # A regular Rook occupies e5 only after this side's own capture; smoke follows the vanishing neutral.
 fit(im,PIECES['wr'],*r0)
 if ROOK[1]<=f<265:
  x,y=loc(TARGET);fit(im,disperse(f,(f-ROOK[1])/25),x-4,y-7)
def note(f,s):
 if f<B20[1]:return 'HƯ KHÔNG ĐANG HOẠT ĐỘNG','Chờ tới nước chung thứ 20.','Bóng sinh ở ô trống thuộc hai hàng giữa.'
 if f<43:return 'BÓNG HIỆN HÌNH Ở D4','Sương sao tụ lên từ ô trống.','Quân trung lập, không thuộc phe Trắng/Đen.'
 if s['wait'] and s['shared']<=23:
  n=s['wait'];return f'CHỜ {n} LƯỢT CHUNG','Các bên tiếp tục đi như bình thường.','Bóng giữ nguyên vị trí, chưa ra đòn.'
 if f<HUNT[1]:return 'BÓNG TỰ ĐI SAU NƯỚC 24','D4 tới E5: ăn Tốt Đen gần nhất.','Chỉ bước 1 ô; không cộng thêm lượt chung.'
 if f<ROOK[0]:return 'BÓNG VẪN Ở TRÊN BÀN','Bóng đứng ở E5 sau khi bắt quân.','Không biến mất theo đồng hồ.'
 if f<ROOK[1]:return 'XE TRẮNG PHẢN CÔNG','Xe E1 tới E5 để bắt Bóng.','Một nước ăn quân bình thường.'
 if f<265:return 'BÓNG TRỞ VỀ HƯ KHÔNG','Bị Xe ăn, Bóng tan thành bụi sao.','Xe Trắng giữ nguyên ô E5.'
 return 'ĐÃ BỊ ĂN Ở NƯỚC 25','Bóng đã mất, Xe vẫn ở E5.','Không phải hiệu ứng hết hạn tự động.'
def ui(im,f,s):
 d=ImageDraw.Draw(im);tag,title,sub=note(f,s)
 d.text((16,10),'WEIRDCHESS   /   THỜI TIẾT',font=font(9,True),fill=SUB)
 d.text((344,10),'QUÂN BÓNG TỐI',font=font(10,True),fill=LILAC,anchor='ra')
 d.text((14,26),'Hư Không',font=font(26,True),fill=INK)
 d.rounded_rectangle((277,30,346,66),7,fill=PANEL,outline=LINE)
 im.alpha_composite(W_HUD,(284,36));d.text((316,42),'V1',font=font(10,True),fill=LILAC)
 d.text((16,72),'Mẫu VFX · nhánh tự sinh',font=font(9),fill=SUB)
 d.text((344,72),'QUÂN TRUNG LẬP',font=font(9,True),fill=CYAN,anchor='ra')
 d.rounded_rectangle((12,455,347,590),8,fill=PANEL,outline=LINE)
 d.rounded_rectangle((22,464,57,499),7,fill='#302343',outline='#685089')
 im.alpha_composite(SKILL,(27,469))
 d.text((66,465),'QUÂN BÓNG TỐI',font=font(13,True),fill=INK)
 d.text((66,485),'Mỗi 20 nước chung · Tối đa 4',font=font(9),fill=SUB)
 d.rounded_rectangle((249,469,335,491),5,fill='#2c2141',outline=LINE)
 n=s['wait']
 if f<B20[1]: status='CHỜ NƯỚC 20'
 elif f<43:status='ĐANG XUẤT HIỆN'
 elif n and f<165:status=f'CHỜ {n} LƯỢT'
 elif f<HUNT[1]:status='ĐANG TỰ ĐI'
 elif f<ROOK[1]:status='ĐANG Ở E5'
 else:status='ĐÃ BỊ ĂN'
 d.text((292,475),status,font=font(8,True),fill=LILAC,anchor='ma')
 d.line((22,505,336,505),fill=LINE)
 d.text((22,511),tag,font=font(9,True),fill=CYAN)
 d.text((22,527),title,font=font(10,True),fill=INK)
 d.text((22,544),sub,font=font(9),fill=SUB)
 d.line((22,562,336,562),fill=LINE)
 im.alpha_composite(SMALL,(22,569))
 d.text((40,570),'Bóng đi và ăn 1 ô như Vua',font=font(9),fill=SUB)
 d.text((334,569),f'NƯỚC CHUNG: {s["shared"]}',font=font(9,True),fill=INK,anchor='ra')
def make(f):
 im=BASE.copy();s=state(f);figures(im,f,s);ui(im,f,s)
 return im.convert('RGB')
def stock(im,s,kind):
 x,y=loc(s);asset=PIECES[kind]
 return all(im.getpixel((x+i,y+j))==asset.getpixel((i,j))[:3]
            for i in range(40) for j in range(40) if asset.getpixel((i,j))[3]==255)
def run():
 ims=[make(f) for f in range(N)]
 proof=Image.new('RGB',(4*W,2*H),BG)
 for i,n in enumerate([23,33,54,77,142,185,209,256]):proof.paste(ims[n],(i%4*W,i//4*H))
 proof.save(OUT/'proof.png')
 cropseq=Image.new('RGB',(6*96,96),BG)
 for i,(sq,n) in enumerate([('d4',23),('d4',35),('d4',54),('e5',192),('e5',242),('e5',253)]):
  x,y=loc(sq);cropseq.paste(ims[n].crop((x-4,y-4,x+44,y+44)).resize((96,96),Image.Resampling.NEAREST),(i*96,0))
 cropseq.save(OUT/'unit-proof.png')
 palette=proof.quantize(colors=252,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
 enc=[x.quantize(palette=palette,dither=Image.Dither.NONE) for x in ims]
 p=OUT/'WeirdChess-Hu-Khong-Quan-Bong-Toi-V1.gif'
 enc[0].save(p,save_all=True,append_images=enc[1:],duration=40,loop=0,disposal=1,optimize=False)
 dec=Image.open(p);m=0
 for f in range(dec.n_frames):
  dec.seek(f);duration=dec.info['duration'];assert duration%40==0
  b=dec.convert('RGB').tobytes()
  for _ in range(duration//40):
   assert b==enc[m].convert('RGB').tobytes();m+=1
 assert m==N
 for f,im in enumerate(ims):assert stock(im,'a1','wk') and stock(im,'h8','bk'),f
 assert all(state(f)['wait']==n for f,n in [(54,4),(77,3),(106,2),(144,1),(167,0)])
 assert state(HUNT[1]-1)['shared']==state(HUNT[1])['shared']==24
 assert state(HUNT[1]-1)['blackP'] and not state(HUNT[1])['blackP']
 assert all(state(f)['shadow']=='e5' for f in range(HUNT[1],ROOK[1]))
 assert state(ROOK[1]-1)['shadow']=='e5' and state(ROOK[1])['shared']==25 and state(ROOK[1])['shadow'] is None
 assert all(stock(ims[f],TARGET,'wr') for f in range(ROOK[1]+25,N))
 verify={'size':dec.size,'fps':25,'durationMs':N*40,'clockSamples':N,'storedFrames':dec.n_frames,'previewOnly':True,
  'fixtureFEN':FEN,'source':'one periodic spawn; other triggers not modeled',
  'updates':[[20,'h7h6','spawn d4 (rank 4) wait 4'],[21,'a2a3','wait 3'],[22,'h6h5','wait 2'],[23,'a3a4','wait 1'],
  [24,'h5h4','neutral d4xe5 on same shared count, unique nearest target'],[25,'e1xe5','Shadow lost to White Rook capture']],
  'bothKingsPixelStableAllSamples':True,'noTimedDespawn':True,'noExtraSharedTurnFromShadow':True,
  'icons':[24,12],'weatherIconHash':sha(AS/'void.png')}
 (OUT/'verify.json').write_text(json.dumps(verify,ensure_ascii=False,indent=2)+'\n');print(json.dumps(verify,ensure_ascii=False))
def sha(p):
 from hashlib import sha256
 return sha256(p.read_bytes()).hexdigest()
if __name__=='__main__':run()
