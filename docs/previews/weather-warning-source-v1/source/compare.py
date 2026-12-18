"""Document art differences, not a pixel-exact comparison promise."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageSequence
import sys
base=Path(__file__).resolve().parent
approved=Path(sys.argv[1]); new=Path(sys.argv[2]); output=Path(sys.argv[3])
def sample(path,labels):
  result={};t=0
  for f in ImageSequence.Iterator(Image.open(path)):
   dt=f.info['duration']
   for w in labels:
    if t<=w<t+dt:result[w]=f.convert('RGB')
   t+=dt
  return result
t0=[460,1080,1820,3840,4550,5500,10640,11640,12280,14120,14880,15660,17680,18400,19160,21120,21800,22680]
assert len(t0)==18
t1=[i*2400+dt for i in range(6) for dt in [440,1240,2000]]
a,b=sample(approved,t0),sample(new,t1)
def cr(im,cell):
 x=20+40*(ord(cell[0])-97);y=108+40*(8-int(cell[1]))
 return im.crop((x-2,y-2,x+42,y+42)).resize((88,88),Image.Resampling.NEAREST)
o=Image.new('RGB',(585,671),'#1b1822');d=ImageDraw.Draw(o)
font=ImageFont.truetype(str(base/'assets/fonts/NotoSans-Bold.ttf'),14)
d.text((14,5),'GIF V2 đã duyệt',font=font,fill='#e3ccf8');d.text((310,5),'Nguồn phục dựng',font=font,fill='#e3ccf8')
names=['Lỗ Sâu','Vết Rách','Bóng Tối','Mưa Axit','Ăn Mòn','Vắc-xin']
cells=['f6','f5','d4','e5','f6','f3']
for i in range(6):
 y=i*106+30
 d.text((13,y+90),names[i],font=font,fill='#f2e9e0');d.text((309,y+90),names[i],font=font,fill='#f2e9e0')
 for j in range(3):
  index=i*3+j
  o.paste(cr(a[t0[index]],cells[i]),(13+j*91,y));o.paste(cr(b[t1[index]],cells[i]),(309+j*91,y))
o.save(output)
