"""Compare the V2 deliverable against the exact reviewed V1 sample (both byte pins)."""
import argparse, json, sys, ast
from pathlib import Path
from hashlib import sha256
from PIL import Image, ImageChops, ImageDraw, ImageFont

HERE=Path(__file__).resolve().parent; OUT=HERE.parent
parser=argparse.ArgumentParser()
parser.add_argument('v1_dir',nargs='?',default=OUT.parent/'enhance-card-v1-delivery')
parser.add_argument('--v2-dir',default=OUT)
arg=parser.parse_args()
old,new=Path(arg.v1_dir),Path(arg.v2_dir)
f1,f2=old/'WeirdChess-The-Tang-Cuong-V1.gif',new/'WeirdChess-The-Tang-Cuong-V2.gif'
def digest(p): return sha256(p.read_bytes()).hexdigest()
def samples(path):
 im=Image.open(path)
 assert im.size==(360,633)
 for s in range(im.n_frames):
  im.seek(s)
  dt=im.info['duration']
  assert dt>0 and dt%40==0
  for _ in range(dt//40):yield im.convert('RGB')
def nodes(path):
 return {node.name:ast.dump(node,include_attributes=False) for node in ast.parse(path.read_text()).body if isinstance(node,ast.FunctionDef)}
print('V1',digest(f1),'V2',digest(f2))
assert digest(f1)=='c70756b271670cb8bc947cde9e45d9a2d037d1e7662754275a6869e12d0cb18c'
preserved=('badge','state','receipt','basebuff','loop_buff','hud','impact','launch','render','symbol','icon','card','cardat','cubic')
m1,m2=nodes(old/'source/render.py'),nodes(new/'source/render.py')
assert all(m1[n]==m2[n] for n in preserved)
for a in ['the-tang-cuong-icon-32.png','the-tang-cuong-icon-nho-16.png','the-tang-cuong-card-preview.png','source/fixture.json']:
 assert (old/a).read_bytes()==(new/a).read_bytes(),a
roi=(140,187,260,307)
still_exact=[]; touched=[]
box=Image.new('L',(360,633),255);ImageDraw.Draw(box).rectangle((roi[0],roi[1],roi[2]-1,roi[3]-1),fill=0)
font=ImageFont.truetype(str(HERE/'assets/fonts/NotoSans-Bold.ttf'),13)
picks={17:'Chọn vùng',91:'Đang duy trì',282:'Tắt dần'}
comp=Image.new('RGB',(3*256,2*283),'#18151b');d=ImageDraw.Draw(comp)
for f,(a,b) in enumerate(zip(samples(f1),samples(f2),strict=True)):
 diff=ImageChops.difference(a,b)
 for c in diff.split(): assert ImageChops.multiply(box,c).getbbox() is None,(f,c.getbbox())
 if diff.getbbox() is None:still_exact.append(f)
 else:touched.append(f)
 if f in picks:
  i=list(picks).index(f)
  for row,img in enumerate((a,b)):
   x,y=256*i,283*row
   comp.paste(img.crop((136,183,264,311)).resize((256,256),Image.Resampling.NEAREST),(x,y+26))
   d.text((x+6,y+5),f'V{row+1} · {picks[f]}',font=font,fill='#fff0b7')
assert f+1==305 and min(touched)==0 and max(touched)<289
assert all(u in still_exact for u in range(289,305))
comp.save(new/'zone-comparison.png')
report={'v1':digest(f1),'v2':digest(f2),'decoded':f+1,'region':roi,'changedOnlyInRegion':True,'unchangedFrames':len(still_exact),'changedFrames':len(touched),'kept':preserved,'numCount':[4,3,2,1,0]}
(new/'revision-check.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report))
