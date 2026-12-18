"""Offline review GIF for the independent warning renderer; not a gameplay timeline."""
from PIL import Image,ImageDraw,ImageFont,ImageChops,ImageSequence
from pathlib import Path
from tempfile import TemporaryDirectory
from subprocess import run
from hashlib import sha256
import json, sys
from rift import rift
ROOT=Path(__file__).resolve().parent; AS=ROOT/'assets'
OUT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else ROOT.parent;OUT.mkdir(exist_ok=True,parents=True)
SIZE=(360,560); BX=20;BY=108;T=40
BACKGROUND='#151420';INK='#f8eee6';SUB='#c9c1d0'
def im(path):return Image.open(AS/path).convert('RGBA')
def co(s):return BX+(ord(s[0])-97)*40,BY+(8-int(s[1]))*40
def ft(n,b=False):return ImageFont.truetype(str(AS/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),n)
fonts={i:ft(i,i in (26,13,10)) for i in (26,13,11,10,9)}
BASE=Image.new('RGBA',SIZE,BACKGROUND);BASE.alpha_composite(im('board/frame.png'),(0,88));d=ImageDraw.Draw(BASE)
floor=[im('board/light.png'),im('board/dark.png')]
for y in range(8):
 for x in range(8):
  coord=(BX+x*40,BY+y*40)
  BASE.alpha_composite(floor[(x+y)%2],coord)
  if x==0:d.text((coord[0]+3,coord[1]+2),str(8-y),font=fonts[9],fill='#c2bac8' if (x+y)%2 else '#26222c')
  if y==7:d.text((coord[0]+32,coord[1]+28),chr(x+97),font=fonts[9],fill='#c2bac8' if (x+y)%2 else '#26222c')
PIECES={p.stem:im('pieces/'+p.name) for p in (AS/'pieces').glob('*.png')}
names=['Lỗ Sâu','Vết Rách Hư Không','Quân Bóng Tối','Mưa Axit','Ăn Mòn','Vắc-xin'];color=['#dfc7ff','#d4dbff','#e9d1ff','#e6f4ae','#c5efd1','#bbfff1']
cases=[['c4','f6'],['f5'],['d4'],['d4','d5','e4','e5'],['d4','f6'],['b2','d5','f3','g7']]
actors=[{'c2':'wr'},{'f4':'wp','f6':'bp'},{'e5':'bp','e1':'wr'},{'a2':'wp','b2':'wp','d4':'wr','g7':'bp'},{'a2':'wp','c4':'wr','g7':'bp'},{'b3':'wp','d5':'wr','g7':'bp'}]
names+=['Vết Rách · Ô sắp nở'];color+=[color[1]]
pieces0={'a1':'wk','h8':'bk','h7':'bp'}
mode=['DỰ BÁO','ĐANG TỚI GẦN','SẮP KÍCH HOẠT']
with TemporaryDirectory() as tmp:
 p=Path(tmp)/'overlays.rgba';run(['node',str(ROOT/'render-samples.mjs'),str(p)],check=True);data=p.read_bytes()
stride=40*40*4;assert len(data)==410*stride*2
def render(which,f):
 if which<6:
  m=f//20; phase=mode[m];sqs=cases[which];i=which*60+f;pieces=actors[which]
  sub='Chỉ đánh dấu ô đã được công bố.'
 else:
  late=f>=25;phase='NỞ KHE · CÒN '+('1 LƯỢT' if late else '2 LƯỢT');sqs=['f4','g4','g5'] if late else ['f4'];i=360+f
  pieces={'b3':'wp'};sub='Ô mới ở nhịp 1 không đặt lại đồng hồ.'
 layers=[Image.frombytes('RGBA',(40,40),data[(i*2+j)*stride:(i*2+j+1)*stride]) for j in range(2)]
 r=BASE.copy()
 if which==6:
  rx,ry=co('f5');r.alpha_composite(rift(34+f,stage=1,open_amount=1),(rx,ry))
 for s in sqs:
  for layer in layers:r.alpha_composite(layer,co(s))
 reference=r.copy()
 for s,p in {**pieces0,**pieces}.items():r.alpha_composite(PIECES[p],co(s))
 # Scaffold fixed; forecast render leaves every nonpublic cell untouched.
 clean=BASE.copy()
 if which==6:
  rx,ry=co('f5');clean.alpha_composite(rift(34+f,stage=1,open_amount=1),(rx,ry))
 for s,p in {**pieces0,**pieces}.items():clean.alpha_composite(PIECES[p],co(s))
 mask=Image.new('L',SIZE);M=ImageDraw.Draw(mask)
 for s in sqs:
  x,y=co(s);M.rectangle((x,y,x+39,y+39),fill=255)
 for band in ImageChops.difference(r,clean).split():assert not ImageChops.multiply(band,ImageChops.invert(mask)).getbbox()
 d=ImageDraw.Draw(r);col=color[which]
 d.text((14,11),'WEIRDCHESS  ·  PHỤC DỰNG NGUỒN CẢNH BÁO',font=fonts[10],fill=SUB)
 d.text((345,10),'25 FPS',font=fonts[10],fill=col,anchor='ra')
 d.text((13,30),names[which],font=fonts[26],fill=INK)
 d.text((15,72),'Hư Không' if which in [0,1,2,6] else 'Dịch Bệnh',font=fonts[11],fill=SUB)
 d.rounded_rectangle((12,456,347,547),radius=8,fill='#221e2d',outline='#554a66')
 d.text((24,465),phase,font=fonts[13],fill=col)
 d.text((24,494),sub,font=fonts[11],fill=INK)
 d.text((24,519),'Mẫu hiển thị · không thêm lượt vào game',font=fonts[10],fill=SUB)
 return r.convert('RGB')
samples=[render(which,f) for which in range(7) for f in range(60 if which<6 else 50)]
proof=Image.new('RGB',(720,1105),BACKGROUND)
selected=[samples[i*60+51] for i in range(6)]+[samples[380],samples[405]]
for i,frame in enumerate(selected):proof.paste(frame.resize((240,373),Image.Resampling.NEAREST),((i%3)*240,(i//3)*364))
proof.save(OUT/'proof.png')
pn=OUT/'WeirdChess-Khung-Canh-Bao-Nguon-Phuc-Dung.gif'
p=proof.quantize(colors=256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
out=[s.quantize(palette=p,dither=Image.Dither.NONE) for s in samples]
out[0].save(pn,append_images=out[1:],save_all=True,duration=40,loop=0,disposal=1,optimize=False)
checks=Image.open(pn);n=0
for z in ImageSequence.Iterator(checks):
 dt=z.info['duration'];assert dt%40==0
 got=z.convert('RGB').tobytes()
 for _ in range(dt//40):
  assert got==out[n].convert('RGB').tobytes()
  n+=1
assert n==len(samples)
ver=dict(size=SIZE,sampledFrames=n,fps=25,durationMs=n*40,gifSHA256=sha256(pn.read_bytes()).hexdigest(),physicalFrames=checks.n_frames,scopeFrames=n,sourceStatus='independent reconstruction; does not alter approved GIF')
(OUT/'verify.json').write_text(json.dumps(ver,indent=2)+'\n')
print(ver)
