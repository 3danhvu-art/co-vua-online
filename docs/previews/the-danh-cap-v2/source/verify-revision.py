"""Compare both animated reviews, verifying the only changed phase is the secret-back flight."""
from PIL import Image, ImageChops, ImageDraw, ImageFont
from pathlib import Path
from hashlib import sha256
import sys,json
P=Path(__file__).resolve().parent;O=P.parent
base=Path(sys.argv[1]) if len(sys.argv)>1 else O.parent/'steal-card-v1-delivery/WeirdChess-The-Danh-Cap-V1.gif'
v2=O/'WeirdChess-The-Danh-Cap-V2.gif'
f=json.loads((P/'fixture.json').read_text())
N,TAKE,LAND=(f[k] for k in ('framesPerView','acceptedTransfer','arrival'))
def frames(a):
 with Image.open(a) as im:
  for n in range(im.n_frames):
   im.seek(n); dt=im.info['duration']; assert dt%40==0
   px=im.convert('RGB')
   yield from (px,)*(dt//40)
a,b=list(frames(base)),list(frames(v2));assert len(a)==len(b)==2*N
m=[]
for z,(x,y) in enumerate(zip(a,b)):
 bbox=ImageChops.difference(x,y).getbbox()
 if bbox is not None:
  assert TAKE<=z%N<LAND,(z,bbox)
  assert not ImageChops.difference(x.crop((20,186,340,506)),y.crop((20,186,340,506))).getbbox(),z
  m.append(z)
assert len(m)==2*(LAND-TAKE),m
# Full visual context and an enlarged track slice highlighting the curve/soft card silhouette.
sample=(84,88,95,103,108)
sheet=Image.new('RGB',(720,1995),'#151820');d=ImageDraw.Draw(sheet); font=ImageFont.truetype(str(P/'assets/fonts/NotoSans-Bold.ttf'),11)
for col,(v,name) in enumerate(((a,'V1 · góc gấp'),(b,'V2 · đường cong mềm'))):
 for row,index in enumerate(sample):
  yy=22+row*395
  d.text((14+col*360,yy-15),f'{name} · {index/25:.2f} s',fill='#e4fff2',font=font)
  # choose different crops so each stage's important area fits on the contact sheet.
  top=78 if row<2 else 176 if row==2 else 191
  sheet.paste(v[index].crop((0,top,360,top+371)),(col*360,yy))
sheet.save(O/'transfer-comparison.png')
obj={'v1':sha256(base.read_bytes()).hexdigest(),'v2':sha256(v2.read_bytes()).hexdigest(),
     'timelineSamples':2*N,'unchangedSamples':len(a)-len(m),'flightSamplesChanged':len(m),
     'exactTimelineOutsideFlight':True,'boardPixelIdentical':True,'privacyTest':'render.py under identity substitutions'}
(O/'revision-check.json').write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(obj,ensure_ascii=False))
