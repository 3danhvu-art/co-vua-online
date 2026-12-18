from pathlib import Path
from functools import lru_cache
from math import sin
import sys,json
from PIL import Image,ImageDraw,ImageFont
from acid import icon,wet_warning,rainfall,etched_sprite,frame,col,sm,canopy,CLOUD_X,CLOUD_Y,CLOUD_W,CLOUD_H
HERE=Path(__file__).resolve().parent
OUT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else HERE.parent
OUT.mkdir(exist_ok=True,parents=True)
AS=HERE/'assets';icon(AS)
W,H=360,606;BX,BY,T=20,108,40; N=324
FEN='7k/6pp/8/8/3R4/8/PP6/K7 w - - 0 1'
ZONE=['d4','e4','d5','e5'];ORIGIN='d5'
MOVES=[
 (43,52,'a2','a3','wp'),(62,72,'h7','h6','bp'),(81,91,'a3','a4','wp'),
 (100,110,'h6','h5','bp'),(119,129,'b2','b3','wp'),(138,148,'g7','g6','bp'),
 (166,180,'d4','c4','wr'),(190,200,'g6','g5','bp'),(210,220,'b3','b4','wp'),
 (229,239,'h5','h4','bp'),(249,259,'b4','b5','wp'),(276,286,'g5','g4','bp'),
]
BG='#111912';PANEL='#20271b';LINE='#414c33';INK='#f7f7e8';SUB='#c4cbb8'
LIME='#d7ec9c';CREAM='#f7ffbf';TEAL='#b3dfad';HULL='#223929'
BORDER=Image.open(AS/'board/frame.png').convert('RGBA')
TILES=[Image.open(AS/'board'/f).convert('RGBA') for f in ['light.png','dark.png']]
PIECES={p.stem:Image.open(p).convert('RGBA') for p in (AS/'pieces').glob('*.png')}
WEATHER=Image.open(AS/'plague.png').convert('RGBA');MICRO=Image.open(AS/'small-plague.png').convert('RGBA')
SKILL=Image.open(AS/'acid-rain.png').convert('RGBA');M_SKILL=Image.open(AS/'small-acid-rain.png').convert('RGBA')
BASE=Image.new('RGBA',(W,H),BG);BASE.alpha_composite(BORDER,(0,88))
for j in range(8):
 for i in range(8):BASE.alpha_composite(TILES[(i+j)%2],(BX+i*T,BY+j*T))
@lru_cache(None)
def font(n,b=False):return ImageFont.truetype(str(AS/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),n)
def loc(s):return BX+(ord(s[0])-97)*T,BY+(8-int(s[1]))*T
def fit(im,l,x,y):im.alpha_composite(l,(round(x),round(y)))
def travel(a,b,q):
 return tuple(round(a+(b-a)*q) for a,b in zip(loc(a),loc(b)))
d=ImageDraw.Draw(BASE)
for k in range(8):
 d.text((BX+2,BY+1+k*T),str(8-k),font=font(8,True),fill='#242f3c' if k%2==0 else '#eddfd5')
 d.text((BX+32+k*T,BY+306),chr(97+k),font=font(8,True),fill='#eddfd5' if k%2==0 else '#242f3c')
def state(f):
 tick=sum(f>=b for _,b,*_ in MOVES)
 st=tick if tick<7 else 6 if tick<=8 else None if tick in (9,10) else 5
 return dict(tick=tick,stack=st,rain=tick<12,rook='d4' if tick<7 else 'c4')
def positions(f):
 board={'a2':'wp','b2':'wp','h7':'bp','g7':'bp','d4':'wr'}
 slide=None
 for a,b,s,d,kind in MOVES:
  if f<a:break
  assert board.pop(s)==kind
  if f<b:
   slide=(kind,travel(s,d,sm(a,b,f)));break
  assert d not in board
  board[d]=kind
 return board,slide

def floor_aim(im,f):
 if not 149<=f<184:return
 x,y=loc('c4');l=Image.new('RGBA',(40,40));d=ImageDraw.Draw(l)
 a=sm(149,155,f)*(1-sm(174,183,f))
 d.polygon([(20,14),(25,20),(20,25),(15,20)],fill=col('#374e31',a*.36),outline=col(CREAM,a*.88))
 for j,x0 in enumerate((27,31,35)):
  d.point((x0,20),fill=col(TEAL,a*(.5+j*.12)))
 d.text((22,25),'1 ô',font=font(8,True),fill=col(CREAM,a*.93),anchor='ma')
 fit(im,l,x,y)
def badge(im,x,y,value,f):
 if not value:return
 ll=Image.new('RGBA',(19,14));d=ImageDraw.Draw(ll)
 p=.87+.13*sin(f*.17)**2
 d.polygon([(3,0),(15,0),(18,3),(18,10),(15,13),(3,13),(0,10),(0,3)],
           fill='#26331d',outline=col(LIME,p))
 d.text((9,0),f'×{value}',font=font(8,True),fill=CREAM,anchor='ma')
 fit(im,ll,x+20,y-2)
def figures(im,f,s):
 fit(im,PIECES['wk'],*loc('a1'));fit(im,PIECES['bk'],*loc('h8'))
 board,slide=positions(f)
 pairs=[(kind,loc(sq)) for sq,kind in board.items()]+([slide] if slide else [])
 for kind,(x,y) in pairs:
  if kind=='wr':
   sprite=etched_sprite(PIECES['wr'],f,s['stack'] or 0,s['stack'] is None,s['rook'] in ZONE and s['rain'])
   fit(im,sprite,x,y)
  else:fit(im,PIECES[kind],x,y)
 for kind,(x,y) in pairs:
  if kind=='wr':badge(im,x,y,s['stack'],f)
def text_content(f,s):
 t=s['tick']
 if f<16:return 'CẢNH BÁO DỊCH BỆNH','Giọt axit đọng ở đúng vùng 2×2.','Nhịp báo chỉ là hình ảnh, không thêm lượt.'
 if t==0:return 'MƯA RƠI TRÊN BỐN Ô','Mưa axit ở D4, E4, D5, E5.','Tia mưa và vệt xèo nằm trong vùng.'
 if t<6:return 'XE TÍCH ĂN MÒN','Mỗi lượt chung trong mưa cộng 1 tầng.','Vệt axit bám trên thân Xe.'
 if t==6:
  return 'CHẠM TRẦN 6 TẦNG','Tầm Xe còn 1 ô, không giảm xuống 0.','Xe chọn C4 ngay ngoài vùng mưa.'
 if t<=8:return 'XE ĐÃ RA KHỎI MƯA','Vệt ăn mòn và 6 tầng vẫn còn.','Ra khỏi vùng không tự gỡ tầng ngay.'
 if t<11:return 'TUA QUA HAI LƯỢT TRẮNG','Xe đứng ngoài, các quân khác đi.','Hồi sau lượt phe ta, không theo mỗi lượt chung.'
 if t==11:return 'ĐỦ HAI LƯỢT TRẮNG Ở NGOÀI','Ăn mòn giảm 1 tầng: 6 còn 5.','Vùng mưa vẫn hoạt động đến lượt 12.'
 return 'MƯA HẾT HẠN · VẾT ĂN MÒN CÒN','Mưa tạnh và vệt mưa rút khỏi vùng.','Xe vẫn giữ 5 tầng ăn mòn.'
def ui(im,f,s):
 d=ImageDraw.Draw(im);tag,body,note=text_content(f,s)
 d.text((16,10),'WEIRDCHESS   /   THỜI TIẾT',font=font(9,True),fill=SUB)
 d.text((344,10),'MƯA AXIT',font=font(10,True),fill=LIME,anchor='ra')
 d.text((14,26),'Dịch Bệnh',font=font(26,True),fill=INK)
 d.rounded_rectangle((277,30,346,66),7,fill=PANEL,outline=LINE)
 im.alpha_composite(WEATHER,(284,36));d.text((316,42),'V2',font=font(10,True),fill=LIME)
 d.text((16,72),'Mẫu VFX · riêng Mưa Axit',font=font(9),fill=SUB)
 d.text((344,72),'ĂN MÒN DO MƯA',font=font(9,True),fill=TEAL,anchor='ra')
 d.rounded_rectangle((12,455,347,596),8,fill=PANEL,outline=LINE)
 d.rounded_rectangle((22,464,57,499),7,fill='#2c402c',outline='#5c7958')
 im.alpha_composite(SKILL,(27,469))
 d.text((66,465),'MƯA AXIT',font=font(13,True),fill=INK)
 d.text((66,485),'Vùng 2×2 · 12 lượt chung',font=font(9),fill=SUB)
 d.rounded_rectangle((248,469,336,491),5,fill='#334029',outline='#677a4b')
 if not s['rain']: stat='MƯA ĐÃ TẠNH'
 elif f<16:stat='BÁO MƯA'
 elif s['stack'] is None:stat='TUA LƯỢT'
 elif s['stack']>0:stat=f'{s["stack"]}/6 TẦNG'
 else:stat='MƯA ĐANG RƠI'
 d.text((292,475),stat,font=font(8,True),fill=LIME,anchor='ma')
 d.line((22,505,336,505),fill=LINE)
 d.text((22,511),tag,font=font(9,True),fill=CREAM)
 d.text((22,527),body,font=font(10,True),fill=INK)
 d.text((22,544),note,font=font(9),fill=SUB)
 d.line((22,562,336,562),fill=LINE)
 for j in range(12):
  x=22+j*10
  d.rounded_rectangle((x,572,x+6,578),2,fill=LIME if j<s['tick'] else '#394134')
 d.text((334,569),f'{s["tick"]}/12 LƯỢT CHUNG',font=font(9,True),fill=SUB,anchor='ra')
def make(f,show_rain=True,show_clouds=True):
 im=BASE.copy();s=state(f)
 if show_rain:
  frame(im,f,font,MICRO)
  x,y=loc(ORIGIN);fit(im,wet_warning(f),x,y)
  fit(im,rainfall(f,sm(16,38,f),1-sm(286,304,f)),x,y)
  if show_clouds:fit(im,canopy(f),x+CLOUD_X,y+CLOUD_Y)
 floor_aim(im,f);figures(im,f,s);ui(im,f,s)
 return im.convert('RGB')
def stock(im,s,kind):
 x,y=loc(s);asset=PIECES[kind]
 return all(im.getpixel((x+i,y+j))==asset.getpixel((i,j))[:3]
            for i in range(40) for j in range(40) if asset.getpixel((i,j))[3]==255)
def run():
 ims=[make(f) for f in range(N)]
 proof=Image.new('RGB',(4*W,2*H),BG)
 pick=[15,34,84,151,186,267,296,315]
 for i,n in enumerate(pick):proof.paste(ims[n],(i%4*W,i//4*H))
 proof.save(OUT/'proof.png')
 zone=Image.new('RGB',(6*112,110),BG)
 for i,n in enumerate([15,36,91,151,296,315]):
  x,y=loc('d5')
  zone.paste(ims[n].crop((x-6,y-22,x+86,y+69)).resize((112,110),Image.Resampling.NEAREST),(i*112,0))
 zone.save(OUT/'weather-proof.png')
 pal=proof.quantize(colors=253,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
 enc=[im.quantize(palette=pal,dither=Image.Dither.NONE) for im in ims]
 p=OUT/'WeirdChess-Dich-Benh-Mua-Axit-V2.gif'
 enc[0].save(p,save_all=True,append_images=enc[1:],duration=40,loop=0,disposal=1,optimize=False)
 dec=Image.open(p); m=0
 for f in range(dec.n_frames):
  dec.seek(f);duration=dec.info['duration'];assert duration%40==0
  buf=dec.convert('RGB').tobytes()
  for _ in range(duration//40):
   assert buf==enc[m].convert('RGB').tobytes();m+=1
 assert m==N
 assert [state(k)['stack'] for k in [52,72,91,110,129,148,180,200,220,239,259,286]]==[1,2,3,4,5,6,6,6,None,None,5,5]
 assert state(179)['rook']=='d4' and state(180)['rook']=='c4'
 assert state(285)['rain'] and not state(286)['rain'] and state(323)['stack']==5
 assert all(stock(im,'a1','wk') and stock(im,'h8','bk') for im in ims)
 from PIL import ImageChops
 x,y=loc(ORIGIN)
 for f in range(57,N):
  board=make(f,True,False)
  diff=ImageChops.difference(board,make(f,False));b=diff.getbbox()
  assert b is None or x<=b[0]<=b[2]<=x+80 and y<=b[1]<=b[3]<=y+80,(f,b)
  c=ImageChops.difference(ims[f],board).getbbox()
  assert c is None or x+CLOUD_X<=c[0]<=c[2]<=x+CLOUD_X+CLOUD_W and y+CLOUD_Y<=c[1]<=c[3]<=y+CLOUD_Y+CLOUD_H,(f,c)
 assert b is None and c is None
 assert canopy(15).getbbox() and canopy(85).getbbox() and not canopy(310).getbbox()
 v={'size':dec.size,'fps':25,'durationMs':N*40,'clockSamples':N,'storedFrames':dec.n_frames,'previewOnly':True,
    'fixtureFEN':FEN,'zone':ZONE,'weather':'Mưa Axit riêng','rainFullyClippedToZoneAfterWholeBoardWarning':True,'cloudOnlyAtRainHead':{'widthPx':CLOUD_W,'heightPx':CLOUD_H,'originRelativeToZone':[CLOUD_X,CLOUD_Y]},'cloudGoneBySample':310,
    'stackSequence':[1,2,3,4,5,6,6,6,'montage','montage',5,5],
    'sliderFloor':1,'rookExit':'d4c4 @ shared7','recoveryShown':'5 after two subsequent White completions; no intermediate exact accounting asserted',
    'zoneExpiryShared':12,'stacksAtExpiry':5,'bothKingsPixelStable':True,'icons':{'weather':[24,12],'acidRain':[24,12]}}
 (OUT/'verify.json').write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n');print(json.dumps(v,ensure_ascii=False))
if __name__=='__main__':run()
