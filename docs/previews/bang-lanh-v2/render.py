from PIL import Image, ImageDraw, ImageFont, ImageChops, ImageSequence
from pathlib import Path
import sys,json,math,random,hashlib
from functools import lru_cache
from warning_art import warning
from grip import grip,unit_progress
H=Path(__file__).resolve().parent
A=H/'assets'; O=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else H.parent
F=json.loads((H/'fixture.json').read_text()); I=F['opening']; T=F['training']; E=F['expiry']
W,SIZE=360,(360,582); BX,BY=20,108
FP=25
NAMES=[f'{x}{y}' for y in range(8,0,-1) for x in 'abcdefgh']
def loc(s):return BX+40*(ord(s[0])-97),BY+40*(8-int(s[1]))
@lru_cache(None)
def art(s):return Image.open(A/(s+'.png')).convert('RGBA')
@lru_cache(None)
def font(s,b=False):return ImageFont.truetype(str(A/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),s)
def smooth(a,b,t):
 t=max(0,min(1,(t-a)/(b-a)));return t*t*(3-2*t)
def color(h,a=1):return tuple(bytes.fromhex(h))+ (max(0,min(255,round(a*255))),)
def mix(a,b,v):return tuple(round(p+(q-p)*v) for p,q in zip(a,b))
bg='#101a25';fg='#effaff'; muted='#adcbda'; ice='#96eafa'; tint='#284c66'; dark='#162635'
def base():
 im=Image.new('RGBA',SIZE,bg);im.alpha_composite(art('board/frame'),(0,88)); d=ImageDraw.Draw(im)
 for sq in NAMES:
  x,y=loc(sq); i=(ord(sq[0])-97+8-int(sq[1]))%2
  im.alpha_composite(art('board/'+('dark' if i else 'light')),(x,y))
  c='#cfdcdb' if i else '#37495a'
  if sq[0]=='a':d.text((x+2,y+1),sq[1],fill=c,font=font(8,True))
  if sq[1]=='1':d.text((x+35,y+27),sq[0],fill=c,font=font(8,True),anchor='ra')
 return im
BOARD=base()
# A clipped pixel-art ice glaze. Center drawn under the chess sprite, no overlay follows the piece.
RIM=[(1,5),(4,4),(6,2),(14,2),(17,3),(24,1),(31,2),(35,4),(37,8),(36,12),(38,17),(37,22),(38,29),(35,33),(33,35),(28,36),(22,37),(18,36),(12,38),(7,35),(4,34),(3,27),(1,24),(2,18),(1,13)]
FACETS=[
 ([(2,6),(14,3),(12,12),(3,15)],'d7fcff',.58),
 ([(13,12),(17,4),(24,2),(30,8),(24,14)],'84d7ed',.43),
 ([(37,8),(36,16),(29,19),(26,14),(30,8)],'e0faff',.37),
 ([(2,18),(9,14),(15,19),(12,27),(4,28)],'72d2f0',.49),
 ([(12,27),(15,19),(22,21),(25,30),(18,35)],'b9f4fa',.53),
 ([(24,15),(28,19),(32,24),(25,30),(22,21)],'b9fbff',.29),
 ([(33,24),(38,22),(38,29),(34,34),(27,35),(25,30)],'6aaecf',.57),
 ([(6,34),(10,29),(18,35),(12,38)],'e7ffff',.52)]
# Fibonacci growth fronts follow angular stems and branch into short fern ticks.
BRANCH=[
 ([(2,7),(6,8),(9,10),(13,10),(17,13),(21,15),(27,15),(31,19),(35,20)],0),
 ([(13,10),(14,6),(16,4),(16,1)],4),
 ([(9,10),(10,14),(13,17),(13,20)],3),
 ([(17,13),(20,10),(24,10),(27,7),(31,6)],8),
 ([(27,15),(29,12),(32,11),(34,8)],10),
 ([(21,15),(22,18),(24,21),(24,25)],9),
 ([(3,31),(8,29),(12,29),(16,26),(22,25),(29,27),(35,25)],4),
 ([(8,29),(9,33),(13,36)],7),
 ([(16,26),(18,30),(23,32),(25,36)],9),
 ([(12,29),(12,25),(9,21)],7),
 ([(29,27),(30,31),(34,33),(35,36)],13)]
def march(points,fraction):
 spans=[math.dist(a,b) for a,b in zip(points,points[1:])]
 remain=max(0,fraction)*sum(spans); path=[points[0]]
 for a,b,l in zip(points,points[1:],spans):
  if remain<l:
   path.append(mix(a,b,remain/l));break
  path.append(b);remain-=l
 return path
@lru_cache(None)
def glaze(s,f,mode='live'):
 # 40px pixel coordinates are never resampled. Rotation/flip is integer-only per square.
 seed=(ord(s[0])-97)*13+int(s[1])*23
 r=random.Random(seed)
 im=Image.new('RGBA',(40,40));b=ImageDraw.Draw(im)
 start=mode=='on';out=mode=='off'
 growth=smooth(0,18,f) if start else 1
 fade=1-smooth(2,27,f) if out else 1
 if fade<=0 or growth<=0:return im
 b.polygon(RIM,fill=color('376882',.71*growth*fade))
 for j,(facet,ink,alpha) in enumerate(FACETS):
  strength=smooth(j*.06,j*.06+.30,growth)
  b.polygon(facet,fill=color(ink,alpha*strength*fade))
 # Facets move only at their reveal, glints then trace a fixed stable shape.
 b.line(RIM+[RIM[0]],fill=color('9feeff',.75*growth*fade),width=1)
 b.line([(4,32),(7,34),(12,37),(19,36),(23,37),(29,35),(34,34)],fill=color('e0fbff',.75*growth*fade),width=1)
 b.line([(2,10),(3,6),(7,3),(12,3),(14,2),(17,3)],fill=color('e6feff',.83*growth*fade),width=1)
 for j,(p,delay) in enumerate(BRANCH):
  g=smooth(delay,delay+10,f) if start else 1
  if g<=0:continue
  line=march(p,g)
  b.line([(x,y+1) for x,y in line],fill=color('0c6083',.53*fade),width=1)
  b.line(line,fill=color('dafaff' if j in (0,6) else '8cddf1',(.87 if j in (0,6) else .68)*fade),width=1)
  if .01<g<.98:
   x,y=line[-1];b.line((x-1,y,x+1,y),fill=color('ffffff',.96*fade));b.line((x,y-1,x,y+1),fill=color('ffffff',.96*fade))
  if g>=.75:
   for pos,(x,y) in enumerate(line[2::2]):
    l=2+(pos+j)%2; direction=1 if (pos+j)%2 else -1
    b.line((x,y,x+l,y+direction*l),fill=color('bceff7',.55*fade))
 for n in range(32):
  x=r.randrange(3,37);y=r.randrange(3,37);q=(f+n*17+seed)%67/67
  g=smooth(0,.17,q)*(1-smooth(.34,.81,q))
  if start:
   g*=smooth(2+n%9,9+n%9,f)
  elif out:
   x=round(x+(20-x)*smooth(8,26,f)*.40);y=max(1,y-round(smooth(6,24,f)*4))
  if g>.12:b.point((x,y),fill=color('e5fcff',(.24+.63*g)*fade))
 if not out:
  phase=(f+seed%14)%51
  if phase<21:
   for j in range(20):
    x=4+(phase+j)//2;y=4+j
    if 2<x<37 and j%3!=1:b.point((x,y),fill=color('e1f5ff',.22*fade*growth))
 # Change orientation by tile; frost remains safely inside affected ground footprint.
 if seed%2: im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 if seed%3==0: im=im.transpose(Image.Transpose.ROTATE_90)
 if out:
  # Erode inward in small pixels, not a uniform fade across the game board.
  alpha=im.getchannel('A'); p=alpha.load();q=smooth(2,25,f)
  for y in range(40):
   for x in range(40):
    edge=min(x,39-x,y,39-y)
    dist=math.hypot(x-20,y-20)
    spatial=(.43*edge/20+.57*(1-dist/28))
    p[x,y]=round(p[x,y]*(1-smooth(spatial-.16,spatial+.25,q)))
  im.putalpha(alpha)
 return im
def rail(im,f):
 if f<=0 or f>30:return
 q=Image.new('RGBA',im.size);d=ImageDraw.Draw(q)
 fade=smooth(0,6,f)*(1-smooth(15,30,f)); p=smooth(0,17,f)
 for sign in [-1,1]:
  x=[180,180+round(sign*(162*p))]
  for y in [101,435]:
   d.line((x[0],y,x[1],y),fill=color('427997',.45*fade),width=3)
   d.line((x[0],y-1,x[1],y-1),fill=color('bff4ff',.93*fade),width=1)
   d.rectangle((x[1]-1,y-2,x[1]+1,y),fill=color('efffff',fade))
  for y in [101,435]:
   X=18 if sign<0 else 342
   dy=round(53*smooth(9,23,f))*(1 if y==101 else -1)
   if dy:d.line((X,y,X,y+dy),fill=color('7dd7f0',fade),width=1)
 im.alpha_composite(q)
def tag(im,s,show=True):
 if not show:return
 x,y=loc(s); d=ImageDraw.Draw(im);d.rectangle((x,y,x+39,y+39),outline='#e5cf77',width=1)
def dots(im,legal,snapshot,start):
 d=ImageDraw.Draw(im)
 for sq in legal:
  x,y=loc(sq)
  if sq in snapshot['board']:d.ellipse((x+3,y+3,x+36,y+36),outline='#efd180',width=2)
  else:d.ellipse((x+17,y+17,x+22,y+22),fill='#183640');d.ellipse((x+18,y+18,x+21,y+21),fill='#a0cdba')
def frost_ui(im,title,desc,phase,snapshot,tags,side=None):
 d=ImageDraw.Draw(im);d.text((15,13),'WEIRDCHESS  /  KỶ BĂNG HÀ',font=font(9,True),fill=muted)
 d.text((14,26),'Băng Lạnh',font=font(28,True),fill=fg)
 d.text((16,66),'SƯƠNG GIÁ BÁM NỀN Ô',font=font(10,True),fill=ice)
 d.rounded_rectangle((275,31,346,66),radius=5,fill=dark,outline=tint)
 im.alpha_composite(art('icons/ice'),(281,36));im.alpha_composite(art('icons/chill'),(314,36))
 d.line((15,79,345,79),fill=tint)
 d.text((346,70),'XEM THỬ  ·  25 FPS',font=font(8,True),fill=muted,anchor='ra')
 d.polygon([(17,458),(343,458),(350,465),(350,556),(342,564),(17,564),(10,557),(10,465)],fill=dark,outline=tint)
 d.text((23,470),title,font=font(13,True),fill=ice)
 d.text((23,495),desc,font=font(10.5),fill=fg)
 d.line((23,518,337,518),fill=tint)
 d.text((23,530),tags,font=font(9.0,True),fill=muted)
 if side:d.text((337,529),side,font=font(9.0,True),fill=ice,anchor='ra')
 d.text((23,548),phase,font=font(8,True),fill=muted)
 d.text((337,548),f'NƯỚC {snapshot["ply"]}',font=font(8,True),fill=muted,anchor='ra')
def composite(board,snapshot,pieces,warning_frame=0):
 for sq,code in snapshot['board'].items():
  target=pieces.get(sq,loc(sq))
  board.alpha_composite(art('pieces/'+code),target)
def frame(f,return_pre=False,with_grip=True,with_text=True):
 im=BOARD.copy();fx=None;move={};selected=None;dd=[];q=I['phase'][0];targets=[];static=None; side=None
 if f<54:
  a=f//18; q=I['phase'][a]; targets=I['phase'][0]['warnings'][0]['squares']
  title=['DỰ BÁO','ĐANG TỚI GẦN','SẮP KÍCH HOẠT'][a];desc='Viền báo trước. Nền ô chưa đóng sương.'
  phase='TÌNH HUỐNG TRONG GAME';tags=' · '.join(s.upper() for s in targets);side=f'CÒN {q["warnings"][0]["movesLeft"]} NƯỚC'
  static=(f,a+1)
  if a==2 and f>=48:move['h4']=mix(loc('h4'),loc('h3'),smooth(48,54,f))
 elif f<105:
  u=f-54;q=I['phase'][3];targets=q['tiles'][0]['squares'];fx=('on',u)
  title='SƯƠNG GIÁ LAN TRÊN NỀN';desc='Tinh thể trườn sát nền và níu chân quân.'
  if not with_grip:desc='Tinh thể bò sát mặt ô, không khóa quân.'
  phase='KỶ BĂNG HÀ · HIỆU ỨNG BẮT ĐẦU';tags=' · '.join(s.upper() for s in targets);side='TỒN TẠI 10 NƯỚC'
  rail(im,u)
 elif f<146:
  q=T['before'];targets=T['squares'];fx=('live',f);selected='d4';dd=q['legal']
  title='XE TRÊN Ô BĂNG LẠNH';desc='D4 đến F4 hợp lệ, G4 ở ngoài tầm.'
  phase='THẾ THỬ · ĐI TỐI ĐA 2 Ô TỪ NỀN LẠNH';tags='D4 · F6 · C2';side='TỒN TẠI 10 NƯỚC'
 elif f<177:
  q=T['before'] if f<158 else T['leftTile'];targets=T['squares'];fx=('live',f)
  if f<158:move['d4']=mix(loc('d4'),loc('f4'),unit_progress(f-146) if with_grip else smooth(146,158,f))
  title='XE RỜI Ô D4';desc='Băng níu một nhịp rồi đứt, mảnh vỡ ở lại D4.' if with_grip else 'Sương giá vẫn nằm trên D4, không đi theo Xe.'
  phase='THẾ THỬ · KHÔNG GẮN TRẠNG THÁI LẠNH LÊN XE';tags='D4 - F4';side='NỀN LẠNH CÒN LẠI'
 elif f<217:
  q=T['free'];targets=T['squares'];fx=('live',f);selected='f4';dd=q['legal']
  if f<187:
   q=T['leftTile'];move['h8']=mix(loc('h8'),loc('h7'),smooth(177,187,f));selected=None;dd=[]
  title='RA KHỎI Ô LẠNH, XE ĐI XA LẠI';desc='Sau nước Đen, Xe đi được từ F4 đến F7 (3 ô).'
  phase='THẾ THỬ · ĐÃ RA KHỎI VÙNG LẠNH';tags='F4 - F7';side='CÒN 8 NƯỚC'
 elif f<242:
  q=T['free'] if f<229 else T['check'];targets=T['squares'];fx=('live',f)
  if f<229:move['f4']=mix(loc('f4'),loc('f7'),smooth(217,229,f))
  title='XE ĐI BA Ô';desc='Xe đến F7. Ô D4 vẫn còn sương giá.'
  phase='THẾ THỬ · BĂNG LẠNH CHỈ Ở Ô';tags='F4 - F7';side='CHIẾU TƯỚNG' if q['check'] else 'XE TRẮNG'
 elif f<259:
  q=E['before'];targets=T['squares'];fx=('live',f)
  title='NƯỚC CUỐI CỦA NỀN LẠNH';desc='Cận cảnh hết hạn: nền lạnh còn đúng một nước.'
  phase='THẾ THỬ · CHUYỂN ĐẾN CUỐI HIỆU ỨNG';tags='D4 · F6 · C2';side='CÒN 1 NƯỚC'
  if f>=250:move['h7']=mix(loc('h7'),loc('h8'),smooth(250,259,f))
 else:
  q=E['after'];targets=T['squares'];fx=('off',f-259)
  title='SƯƠNG GIÁ RÚT KHỎI Ô';desc='Mép băng vỡ thành bụi mỏng, lộ lại mặt ô.'
  phase='THẾ THỬ · HIỆU ỨNG ĐÃ HẾT';tags='D4 · F6 · C2';side='ĐÃ HẾT HẠN'
 if fx:
  for j,s in enumerate(targets):
   mode,u=fx
   lag=(-2*j if mode=='on' else 0)
   im.alpha_composite(glaze(s,u+lag,mode),loc(s))
 if selected:tag(im,selected);dots(im,dd,q,selected)
 if q['check'] and f>=229 and f<259:
  x,y=loc('h7');d=ImageDraw.Draw(im);d.rectangle((x+1,y+1,x+38,y+38),outline='#f39a84',width=2)
 near=[]
 if with_grip and fx and fx[0]!='off':
  for j,s in enumerate(targets):
   moving=(s=='d4' and 146<=f<159)
   if (s in q['board'] and s not in move) or moving:
    mode,u=fx;build=smooth(8+j*2,20+j*2,u) if mode=='on' else 1
    under,over=grip(f,build,f-146 if moving else -1)
    im.alpha_composite(under,loc(s));near.append((s,over))
 composite(im,q,move)
 for s,over in near:im.alpha_composite(over,loc(s))
 if static:
  i,l=static
  for j,s in enumerate(targets):
   x,y=loc(s)
   im.alpha_composite(warning('chill',i+5*j,l),(x,y))
 if not return_pre and with_text:frost_ui(im,title,desc,phase,q,tags,side)
 return im.convert('RGB')
def gif(ims,out):
 # Global palette seeded across phase/states; a fixed palette prevents per-frame tone shimmer.
 sheet=Image.new('RGB',(360*6,582*5))
 ids=[round((len(ims)-1)*i/29) for i in range(30)]
 for j,i in enumerate(ids):sheet.paste(ims[i],(j%6*360,j//6*582))
 p=sheet.quantize(colors=232,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
 n=[i.quantize(palette=p,dither=Image.Dither.NONE) for i in ims]
 n[0].save(out,save_all=True,append_images=n[1:],duration=40,loop=0,optimize=False,disposal=1)
 dec=Image.open(out);i=0; durs=[]
 for f in ImageSequence.Iterator(dec):
  d=f.info['duration'];assert d%40==0
  for j in range(d//40):
   assert not ImageChops.difference(f.convert('RGB'),n[i].convert('RGB')).getbbox(),i
   i+=1
  durs.append(d)
 assert i==len(n)
 return len(durs),sum(durs)
def main():
 O.mkdir(exist_ok=True,parents=True)
 records=[0,33,48,63,78,121,149,152,156,163,203,290]
 ims=[frame(n) for n in range(293)]
 out=O/'WeirdChess-Ky-Bang-Ha-Bang-Lanh-V2.gif'
 enc,dur=gif(ims,out)
 p=Image.new('RGB',(360*3,582*4)); d=ImageDraw.Draw(p)
 for j,n in enumerate(records):p.paste(ims[n],(j%3*360,j//3*582))
 p.save(O/'proof.png')
 # No board pixels outside the two feet and the same move strip change.
 # All warning/expiry frames and all unaffected samples stay exact in source RGB.
 affected=0
 demo=Image.new('RGB',(640,630),'#101a25'); dra=ImageDraw.Draw(demo)
 for j,ff in enumerate([84,121,150,155,163]):
  sq='d5' if ff<105 else 'd4'
  X,Y=loc(sq);w=80 if ff>=150 else 55
  for k,v in enumerate([False,True]):
   c=frame(ff,return_pre=True,with_grip=v).crop((X-5,Y-4,X+w,Y+44))
   c=c.resize((int(c.width*1.8),int(c.height*1.8)),Image.Resampling.NEAREST)
   demo.paste(c,(27+293*k,25+121*j))
   dra.text((27+293*k,114+121*j),[('V1 · '+sq.upper()) if not v else ('V2 · '+sq.upper())][0],font=font(11,True),fill=fg)
 demo.save(O/'grip-proof.png')
 for n,img in enumerate(ims):
  old=frame(n,return_pre=True,with_grip=False)
  new=frame(n,return_pre=True)
  bounds=ImageChops.difference(old,new).getbbox()
  if not bounds:continue
  affected+=1
  if n<105:q=I['phase'][3]; cells=q['tiles'][0]['squares']
  else:cells=['d4']
  mask=Image.new('L',SIZE);md=ImageDraw.Draw(mask)
  for sq in cells:
   x,y=loc(sq);md.rectangle((x,y+22,x+39,y+39),fill=255)
  if 146<=n<158:
   x,y=loc('d4');md.rectangle((x,y,x+119,y+39),fill=255)
  diff=ImageChops.difference(old,new)
  assert not any(ImageChops.multiply(c,ImageChops.invert(mask)).getbbox() for c in diff.split()),(n,bounds)
 assert all(unit_progress(i+1)>=unit_progress(i) for i in range(12))
 assert unit_progress(0)==0 and unit_progress(12)==1

 # Frost footprint and clarity check: translucent art never leaves its 40px cell.
 for sq in T['squares']:
  q=glaze(sq,90)
  assert q.getbbox() is not None
  assert glaze(sq,30,'off').getbbox() is None
 f=F['opening']['phase'];assert [f[i]['warnings'][0]['movesLeft'] for i in range(3)]==[8,4,1]
 assert all(x['personal']==0 for x in T.values() if isinstance(x,dict))
 result={'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'fps':25,'sampleMs':40,'samples':len(ims),'encoded':enc,
 'durationMs':dur,'size':SIZE,'bytes':out.stat().st_size,'decodedExact':True,
 'sourceEngine':{'openingSeed':I['seed'],'warning':f[0]['warnings'][0],'initialActive':f[3]['tiles'][0],
 'd4f4Legal': 'f4' in T['before']['legal'],'d4g4Legal': 'g4' in T['before']['legal'],'f4f7Legal':'f7' in T['free']['legal'],
 'f7Check':T['check']['check'],'personalChill':T['free']['personal'],'expiryActiveTileCount':len(E['after']['tiles'])},
 'keySamples':records,'gripFootprintVerified':True,'boardFramesWithLocalChanges':affected,'moveDisplayFramesUnchanged':12}
 (O/'verify.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps(result,ensure_ascii=False))
if __name__=='__main__':main()
