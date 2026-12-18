from pathlib import Path
from functools import lru_cache
from PIL import Image,ImageDraw,ImageChops,ImageSequence
import sys,math,random,json,hashlib
import stock as S
from grip import grip
from snow_v2 import squall,forecast
from native_wall import layer as wall_layers
H=Path(__file__).resolve().parent;O=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else H.parent
SIZE=(360,582); TILES=['b3','d4','f6']; MAIN='d4'
BOARD={'a1':'wk','h8':'bk','d4':'wr','c5':'bb','f3':'wn','g6':'bp','b6':'wp','g2':'wp'}
STEP=[0,54,83,109,135,161,186,220,250,289,333,365]
VIOLET='#c0b9f6';BLUE='#a7ebff'; WHITE='#f1fcff'; DARK='#203849'; MUTE='#a6c3d3'
def c(s,a=1):return S.color(s.lstrip('#'),a)
def sm(a,b,x):return S.smooth(a,b,x)
def rgba():return Image.new('RGBA',SIZE)
def tr(x,y,w):return (max(0,min(39,x)), max(0,min(39,y)))
def pixeldraw(d,x,y,r=2,color='#e5fcff'):
 d.line((x-r,y,x+r,y),fill=color)
 d.line((x,y-r,x,y+r),fill=color)
 if r>=3:
  for i in [-1,1]:
   d.point((x+i*2,y-1),fill=color);d.point((x+i*2,y+1),fill=color)
@lru_cache(None)
def badge():
 i=Image.new('RGBA',(25,25));d=ImageDraw.Draw(i)
 pixeldraw(d,12,11,8,'#92ddf5')
 for x,y in [(5,8),(5,14),(9,4),(9,18),(15,4),(15,18),(19,8),(19,14)]:
  d.line((x,y,x+1,y),fill='#cdeeff')
 for x,y in [(8,7),(16,7),(8,15),(16,15)]:
  d.line((12,11,x,y),fill='#a1c8e6')
 d.rectangle((11,10,13,12),fill='#ffffff')
 return i
@lru_cache(None)
def snow(f,k,amp=1):
 """Two-layer snowfall is clipped to its actual weather cell."""
 back=Image.new('RGBA',(40,40));front=Image.new('RGBA',(40,40))
 b=ImageDraw.Draw(back);d=ImageDraw.Draw(front)
 a=amp
 # Soft suspended eddies with a luminous lower dust band; not a full-board white fog.
 for y in range(40):
  for x in range(40):
   rim=max(0,min(1,min(x+2,y+2,41-x,41-y)/8))
   band=max(0,1-abs(y-(33+1.4*math.sin(x*.2+f*.21)))/8)
   cloud=max(0,1-abs(y-(7+2*math.sin(x*.16+f*.10)))/8)
   alpha=(.27*cloud+.23*band)*rim*a
   if alpha>.015:b.point((x,y),fill=c('#accce1',alpha))
 # Slanted snow stream, differing flake sizes and paths; never a rectangular cutoff.
 for j in range(49):
  re=random.Random(2132+k*73+j*199)
  speed=.48+re.random()*1.19; drift=.22+re.random()*.47; off=re.random()*51; x0=re.random()*49
  y=((f*speed+off)%51)-4
  x=((x0-y*drift+4*math.sin(f*.13+j))%49)-4
  x=round(x);y=round(y)
  if not (1<x<38 and 1<y<39):continue
  edge=max(0,min(1,min(x-1,y-1,39-x,39-y)/6))
  v=(.64+.36*re.random())*edge*a
  target=d if j%5==0 else b
  if j%8==0 and 3<x<37 and 3<y<37:pixeldraw(target,x,y,2,c('#eefaff',v))
  else:
   target.point((x,y),fill=c('#e8faff',v))
   if j%3==0:
    target.line((x,y,x+2,y-3),fill=c('#e1f7ff',v*.72))
    target.point((x,y),fill=c('#f4fcff',v))
 # Ground drift blade: angled chip clusters, contrasting V2 uniform cold floor.
 for j in range(14):
  y=34+(j*11+k)%5;x=2+(j*19+k*9)%35
  b.line((x,y,min(39,x+3+j%4),max(32,y-2)), fill=c('#d5f3fe',a*(.22+(j%4)*.10)))
 return back,front

CRACKS=[[(11,32),(15,28),(14,24),(16,21),(19,22)],[(28,33),(25,28),(27,24),(22,20),(25,16)],[(11,12),(17,16),(19,14),(23,16)]]
def frostcracks(sprite,stack,f,brightness=1):
 q=Image.new('RGBA',(40,40));d=ImageDraw.Draw(q)
 a=(.66+.18*math.sin(f*.13))*brightness
 for j in range(stack+1):
  l=CRACKS[j if stack==2 else min(j,1)]
  if stack==1 and j==1:l=l[:3]
  d.line([(x,y+1) for x,y in l],fill=c('#286c89',a*.89))
  d.line(l,fill=c('#d1f5fd',a))
  d.point(l[-1],fill=c('#f1fcff',a))
 q.putalpha(ImageChops.multiply(q.getchannel('A'),sprite.getchannel('A')))
 return q
PARTS=[
 ([(4,5),(21,5),(23,16),(15,20),(6,19)],[-1.00,-.9]),
 ([(21,5),(34,5),(33,20),(23,16)], [1.05,-1.35]),
 ([(6,19),(15,20),(21,28),(13,38),(3,38)],[-1.7,-.18]),
 ([(15,20),(23,16),(33,20),(32,27),(25,29),(21,28)], [1.60,-.25]),
 ([(21,28),(25,29),(32,27),(35,38),(13,38)], [.9,.48])]
def shards(im,sp,f):
 xy=S.loc(MAIN)
 # A version of the actual sprite, split and coated in frost, not a replacement pawn.
 frozen=sp.copy();ice=Image.new('RGBA',(40,40),'#89d1ec');ice.putalpha(sp.getchannel('A').point(lambda x:round(x*.50)))
 frozen.alpha_composite(ice);frozen.alpha_composite(frostcracks(sp,2,12))
 under=Image.new('RGBA',SIZE); d=ImageDraw.Draw(under); x,y=xy
 wave=sm(0,8,f)*(1-sm(12,24,f));a=sm(0,3,f)
 if wave:
  r=round(6+20*sm(0,14,f));d.ellipse((x+20-r,y+33-r*.32,x+20+r,y+33+r*.32),outline=c('#b4efff',wave*.83))
 for j,(mask,dr) in enumerate(PARTS):
  m=Image.new('L',(40,40));dd=ImageDraw.Draw(m);dd.polygon(mask,fill=255)
  st=frozen.copy();st.putalpha(ImageChops.multiply(st.getchannel('A'),m).point(lambda x:round(x*(1-sm(10,20,f)))))
  if f>=1:
   dl=Image.new('RGBA',(40,40));ld=ImageDraw.Draw(dl);ld.line(mask[1:-1],fill=c('#d5f8ff',.87*(1-sm(8,15,f))));dl.putalpha(ImageChops.multiply(dl.getchannel('A'),st.getchannel('A')));st.alpha_composite(dl)
  st=st.rotate((1 if j%2 else -1)*min(19,f*(1.2+j*.28)),resample=Image.Resampling.NEAREST)
  uf=min(f,15)*.74;dx=round(dr[0]*uf);dy=round(dr[1]*uf+.073*uf*uf)
  under.alpha_composite(st,(x+dx,y+dy))
 for j in range(42):
  r=random.Random(j*213+23);x0=11+r.randint(0,18);y0=10+r.randint(0,24)
  u=max(0,f-(j%8)/2);grav=.09*u*u
  if u>17+j%8:continue
  dx=(r.random()-.5)*3.8*u;dy=(-.55-r.random()*1.23)*u+grav
  power=a*(1-sm(10,24,u))*(.56+.44*r.random())
  xx=round(x+x0+dx);yy=round(y+y0+dy)
  if j%8==0:pixeldraw(d,xx,yy,2,c('#e3f6fc',power))
  else:d.rectangle((xx,yy,xx+int(j%4==0),yy+int(j%3==0)),fill=c('#bdeafa',power))
 im.alpha_composite(under)
def chillflare(im,f,instead=False):
 # Local squeeze into foot/body, not an active snow area. Side badge explains origin.
 q=rgba();d=ImageDraw.Draw(q);x,y=S.loc(MAIN)
 t=sm(0,14,f);a=sm(0,4,f)*(1-sm(15,27,f))
 for j in range(20):
  th=j*math.pi*2/20+f*.11
  span=(17-10*t)+(j%4);xx=x+20+round(span*math.cos(th));yy=y+20+round(span*1.16*math.sin(th))
  if j%5==0:pixeldraw(d,xx,yy,2,c('#dff7ff' if instead else '#ded7ff',a))
  else:d.point((xx,yy),fill=c('#afdaee' if instead else '#b7a7f4',a*.8))
 im.alpha_composite(q)
def phase(f):
 if f<54:return 'forecast'
 if f<186:return 'snow'
 if f<220:return 'freeze'
 if f<250:return 'retained'
 if f<289:return 'cool'
 if f<333:return 'reexposure'
 return 'after'
def timer(f):
 if f<83:return 10
 if f<109:return 8
 if f<135:return 6
 if f<186:return 4
 return 2
def ui(im,f,seq,st,shared):
 d=ImageDraw.Draw(im)
 d.text((14,13),'WEIRDCHESS  /  KỶ BĂNG HÀ',font=S.font(9,True),fill=MUTE)
 d.text((13,25),'Mưa Tuyết',font=S.font(29,True),fill=WHITE)
 d.text((16,67),'MẪU KỸ NĂNG MỚI  ·  MINH HỌA LUẬT',font=S.font(9,True),fill=BLUE)
 d.line((15,81,345,81),fill='#355568')
 d.polygon([(283,32),(340,32),(346,38),(346,61),(340,67),(283,67),(277,61),(277,38)],fill='#203849',outline='#47738c')
 im.alpha_composite(S.art('icons/ice'),(280,37));im.alpha_composite(badge(),(316,37))
 d.polygon([(17,455),(343,455),(350,462),(350,562),(342,568),(17,568),(10,561),(10,462)],fill='#152937',outline='#355568')
 titles={
  'forecast':('DỰ BÁO MƯA TUYẾT','Ba ô tuyết tách biệt, mỗi vùng đúng một ô.'),
  'snow':('TUYẾT RƠI · BĂNG LẠNH','Đứng trong tuyết: cộng 1 Thiếu Nhiệt mỗi lượt phe.'),
  'freeze':('TƯỜNG BĂNG · KHÓA DI CHUYỂN','Đủ 5 Thiếu Nhiệt: Tường Băng mọc ngay trên ô D4.'),
  'retained':('ĐÃ TAN BĂNG · CẤP TỐC CÒN','Tuyết hết. Cấp Tốc giữ nguyên sau khi tan băng.'),
  'cool':('THẺ HẠ NHIỆT · CẤP TỐC +1','Lần nhiễm lạnh hợp lệ: 1 lên 2. Thẻ không lên 3.'),
  'reexposure':('LẦN NHIỄM LẠNH KHÁC · CẤP TỐC 3','Một nguồn lạnh mới sau đó, không phải thẻ Hạ Nhiệt.'),
  'after':('CÁI CHẾT LẠNH GIÁ','Quân vỡ và rơi khỏi bàn. Vua miễn đóng băng và chết.')
 }
 title,desc=titles[seq]
 d.text((21,468),title,font=S.font(12,True),fill=BLUE)
 d.text((21,491),desc,font=S.font(10),fill=WHITE)
 d.line((21,513,339,513),fill='#426178')
 if seq=='forecast':
  level=1+f//18;left=[8,4,1][level-1]
  detail=f'CẢNH BÁO MỨC {level}  ·  CÒN {left} LƯỢT'; extra='B3 · D4 · F6'
 elif seq=='snow':
  detail=f'THIẾU NHIỆT   {st}/5'; extra=f'CÒN {shared} LƯỢT CHUNG'
 elif seq=='freeze':
  detail='CẤP TỐC   1/3'; extra='TƯỜNG BĂNG 1 LƯỢT PHE'
 else:
  detail=f'CẤP TỐC   {st}/3';extra={'retained':'TỰ GIẢM: KHÔNG','cool':'THẺ CÓ TRẦN 2','reexposure':'LẦN ÁP DỤNG MỚI','after':'QUÂN ĐÃ MẤT'}[seq]
 bar_max=5 if seq=='snow' else 3
 if seq!='forecast':
  d.text((22,522),detail,font=S.font(10,True),fill='#e4f4fd' if seq=='snow' else VIOLET)
  for j in range(bar_max):
   px=22+j*24;py=543
   active=j<(st if seq!='freeze' else 1)
   col=('#c2edfc' if seq=='snow' else ('#e0d3fd' if st<3 else '#ffd5e5')) if active else '#253e50'
   d.polygon([(px,py),(px+16,py),(px+21,py+5),(px+16,py+10),(px,py+10),(px+4,py+5)],fill=col,outline='#648293')
 else:
  d.text((22,522),detail,font=S.font(10,True),fill=BLUE)
 d.text((338,522),extra,font=S.font(9,True),fill=MUTE,anchor='ra')
 d.text((338,548),'BẢN XEM THỬ · 25 FPS',font=S.font(8,True),fill=MUTE,anchor='ra')
def mini_chip(im,s,st,cap):
 x,y=S.loc(s); d=ImageDraw.Draw(im)
 d.rounded_rectangle((x+27,y+1,x+39,y+12),radius=2,fill='#233c52',outline='#a7cee1' if cap==5 else '#b5a4d2')
 d.text((x+33,y+1),str(st),font=S.font(8,True),fill='#e8faff' if cap==5 else '#eee5ff',anchor='ma')
def draw(f,show=True):
 im=S.BOARD.copy();seq=phase(f);sp=S.art('pieces/wr')
 fg=[]; st=0;shared=0
 if seq=='forecast':
  for j,sq in enumerate(TILES):fg.append((forecast(f+j*4,1+f//18),S.loc(sq)))
 if seq in ('snow','freeze'):
  u=f-54;shared=timer(f)
  amount=sm(0,15,u)*(1-sm(206,219,f))
  S.rail(im,u)
  for j,s in enumerate(TILES):
   if amount<=0:continue
   xy=S.loc(s)
   a,b,canopy=squall(f,j,round(amount,3),s in BOARD)
   im.alpha_composite(a,xy);fg.append((b,xy))
   # Top of the canopy is raised by 3 px; only its soft edge exceeds the square.
   fg.append((canopy,(xy[0],xy[1]-3)))
  st=1+sum(f>=i for i in (83,109,135)) if seq=='snow' else 1
 elif seq=='retained':st=1
 elif seq=='cool':st=1 if f<257 else 2
 elif seq=='reexposure':st=2 if f<297 else 3
 elif seq=='after':st=3
 wall=None
 if seq=='freeze':
  wall=wall_layers(f-186);im.alpha_composite(wall[0],S.loc(MAIN))
 for sq,p in BOARD.items():
  if sq==MAIN and f>=305:continue
  im.alpha_composite(S.art('pieces/'+p),S.loc(sq))
 if seq in ('retained','cool','reexposure') and f<305:
  im.alpha_composite(frostcracks(sp,min(st,2),f,1.28 if seq=='reexposure' else 1),S.loc(MAIN))
 if seq=='cool':chillflare(im,f-250)
 if seq=='reexposure':chillflare(im,f-289,True)
 if 305<=f<334:shards(im,sp,f-305)
 for q,p in fg:im.alpha_composite(q,p)
 if wall:im.alpha_composite(wall[1],S.loc(MAIN))
 if seq=='snow':mini_chip(im,MAIN,st,5)
 elif seq in ('freeze','retained','cool','reexposure') and f<305:mini_chip(im,MAIN,st,3)
 if show:
  ui(im,f,seq,st,shared)
  if seq=='freeze':im.alpha_composite(S.art('icons/wall'),(316,37))
 return im.convert('RGB')
def write_gif(frames,out):
 p=Image.new('P',(1,1));p.putpalette((H/'assets/palette-v2.rgb').read_bytes())
 q=[i.quantize(palette=p,dither=Image.Dither.NONE) for i in frames]
 q[0].save(out,save_all=True,append_images=q[1:],duration=40,loop=0,optimize=False,disposal=1)
 durs=[];flat=0;actual=[]
 for f in ImageSequence.Iterator(Image.open(out)):
  d=f.info['duration'];assert d%40==0;durs.append(d)
  for i in range(d//40):
   got=f.convert('RGB');assert not ImageChops.difference(got,q[flat].convert('RGB')).getbbox(),flat
   actual.append(got);flat+=1
 assert flat==len(frames)
 old_path=H.parent.parent/'snow-weather-v2-delivery/WeirdChess-Ky-Bang-Ha-Mua-Tuyet-V2.gif'
 exact=None
 if old_path.exists():
  flat=0;exact=0
  for f in ImageSequence.Iterator(Image.open(old_path)):
   for _ in range(f.info['duration']//40):
    if not 186<=flat<220:
     assert not ImageChops.difference(f.convert('RGB'),actual[flat]).getbbox(),flat
     exact+=1
    flat+=1
  assert exact==331
 return len(durs),sum(durs),exact
def main():
 O.mkdir(parents=True,exist_ok=True)
 frames=[draw(f) for f in range(STEP[-1])]
 assert phase(185)=='snow' and phase(186)=='freeze' and phase(220)=='retained'
 assert sum(1 for f in range(STEP[-1]) if phase(f)=='freeze')==34
 assert len(TILES)==len(set(TILES))==3
 assert all(squall(88,i,.90,True)[0].size==(40,40) for i in range(len(TILES)))
 gif=O/'WeirdChess-Ky-Bang-Ha-Mua-Tuyet-V3.gif'
 n,dur,exact=write_gif(frames,gif)
 picks=[8,28,49,73,117,174,203,236,268,299,311,350]
 proof=Image.new('RGB',(360*3,582*4))
 for j,f in enumerate(picks):proof.paste(frames[f],(j%3*360,j//3*582))
 proof.save(O/'proof.png')
 loc=S.loc(MAIN)
 compare=Image.new('RGB',(720,150),'#101a25');dd=ImageDraw.Draw(compare)
 for j,f in enumerate([49,73,174,203,236,268,311,350]):
  q=frames[f].crop((loc[0]-1,loc[1]-1,loc[0]+41,loc[1]+41)).resize((84,84),Image.Resampling.NEAREST)
  compare.paste(q,(j*89+4,4));dd.text((j*89+6,96),['Dự báo','Tuyết mới','Thiếu 4','Tường Băng','Cấp Tốc 1','Cấp Tốc 2','Vỡ lạnh','Đã mất'][j],font=S.font(10,True),fill=WHITE)
 compare.save(O/'local-proof.png')
 out={'sha256':hashlib.sha256(gif.read_bytes()).hexdigest(),'bytes':gif.stat().st_size,'size':list(SIZE),'fps':25,'samples':len(frames),'encoded':n,'sampleMs':40,'durationMs':dur,'decodedExact':True,'snowTiles':TILES,'sampleSharedCountdowns':[10,8,6,4,2],'localFreezeTeamTurns':1,'d4NativeTerrainWall':True,'otherDecodedSamplesExactV2':exact,'scope':'illustrative_only','noGameplayChanges':True,'deathAfterNewNoncardExposure':True,'redesignedForecast':True,'matteFootDrifts':True,'canopyBleedPx':3,'stageCuts':STEP,'proofSamples':picks}
 (O/'verify.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps(out,ensure_ascii=False))
if __name__=='__main__':main()
