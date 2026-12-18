from pathlib import Path
from functools import lru_cache
import sys, math, hashlib, json, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageChops
import importlib.util
from card_wall import build_mask,scale
H=Path(__file__).resolve().parent;O=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else H.parent
A=H/'assets';D=H/'raw';O.mkdir(exist_ok=True,parents=True)
sl=importlib.util.spec_from_file_location('warning_art',H/'warning_art.py');wa=importlib.util.module_from_spec(sl);sl.loader.exec_module(wa)
warning=wa.warning;sm=wa.sm;col=wa.col;TINT=wa.TINT
W,HH=360,582;BY=108;BX=20;T=40
BASES={}
NAMES=['Tường Băng','Băng Lạnh','Thảm Lửa','Đá Lửa','Động Đất','Sụp Đổ','Thảm Lửa']
LABEL={'ice':'Kỷ Băng Hà','lava':'Dung Nham','disaster':'Thảm Hoạ'}
STATUS=['Quân trong khối băng vẫn ở đúng ô.','Sương giá nằm thấp; không dựng tường.','Nền nứt đỏ và lửa bắt đầu cháy.','Đá rơi một lần, không để lại ô hoạt động.','Mặt đất rung, khe nứt tách ra.','Mã D5 rơi vào hố, chỉ sau khi mở ô.','Ô lửa xuất hiện đúng sau nước Trắng.']
PH=('DỰ BÁO','ĐANG TỚI GẦN','SẮP KÍCH HOẠT')
F=json.loads((H/'fixture.json').read_text()); S={}
REFERENCE=H.parent.parent/'old-weather-warnings-v2-delivery'/'WeirdChess-Khung-Canh-Bao-Thoi-Tiet-Cu-V2.gif'
AS='a1 a2 a3 a4 a5 a6 a7 a8 b1 b2 b3 b4 b5 b6 b7 b8 c1 c2 c3 c4 c5 c6 c7 c8 d1 d2 d3 d4 d5 d6 d7 d8 e1 e2 e3 e4 e5 e6 e7 e8 f1 f2 f3 f4 f5 f6 f7 f8 g1 g2 g3 g4 g5 g6 g7 g8 h1 h2 h3 h4 h5 h6 h7 h8'.split()
def loc(s):return BX+T*(ord(s[0])-97),BY+T*(8-int(s[1]))
def tile(s):x,y=loc(s);return (x,y,x+40,y+40)
def touching(s,foot):
 x=ord(s[0]);y=int(s[1])
 return tuple(i for i,n in enumerate([s[0]+str(y+1),chr(x+1)+s[1],s[0]+str(y-1),chr(x-1)+s[1]]) if n in foot)
def edges(im):
 return [im.crop(bb) for bb in [(0,0,40,1),(39,0,40,40),(0,39,40,40),(0,0,1,40)]]
def edge_count(im):return [sum(q.histogram()[1:]) for q in edges(im)]

@lru_cache(None)
def font(px,b=False):return ImageFont.truetype(str(A/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),px)
@lru_cache(None)
def asset(s):return Image.open(A/(s+'.png')).convert('RGBA')
def bm(family):
 if family in BASES:return BASES[family].copy()
 bg={'ice':'#111b28','lava':'#1e1719','disaster':'#1f1a1f'}[family]
 im=Image.new('RGBA',(W,HH),bg);im.alpha_composite(asset('board/frame'),(0,88));d=ImageDraw.Draw(im)
 for s in AS:
  x,y=loc(s);j=(ord(s[0])-97+8-int(s[1]))%2
  im.alpha_composite(asset('board/'+['light','dark'][j]),(x,y))
  if s[0]=='a':d.text((x+2,y+1),s[1],font=font(8,True),fill=['#27313c','#e4decb'][j])
  if s[1]=='1':d.text((x+33,y+26),s[0],font=font(8,True),fill=['#27313c','#e4decb'][j])
 BASES[family]=im
 return im.copy()
@lru_cache(None)
def data(key):
 q=S[key];b=(D/(key+'.rgba')).read_bytes();w,h=q['width'],q['height'];size=w*h*4
 assert len(b)==size*q['frames']*q['layers'],key
 return tuple(tuple(Image.frombytes('RGBA',(w,h),b[(f*2+r)*size:(f*2+r+1)*size]) for r in range(2)) for f in range(q['frames']))
def native(k,s,f):
 q=S[k+'-'+s];x,y=loc(s)
 return data(k+'-'+s)[min(38,f)],(x+q['origin'][0],y+q['origin'][1])
def clip(im,m):
 out=im.copy();out.putalpha(ImageChops.multiply(out.getchannel('A'),m));return out
def lerp(a,b,p):return tuple(round(x+(y-x)*p) for x,y in zip(a,b))
@lru_cache(None)
def condensed(f,which,gain):
 q=Image.new('RGBA',(40,40));d=ImageDraw.Draw(q)
 for i in range(2):
  n=(f+13*i+5*which)%40/40
  a=sm(.04,.23,n)*(1-sm(.58,1,n))*gain*.22
  x=round(7+24*i+(i-.5)*n*4);y=36-round(6*n)
  d.ellipse((x-4,y-1,x+5,y+1),fill=col('#d6f1ff',a))
 return q
def ice_growth(b,o,f,j):
 u=sm(0,19,f)
 m,y=build_mask(.425+.396*u)
 mf,_=build_mask(.555+.369*sm(3,22,f),True)
 x=clip(b,m);v=clip(o,mf)
 dg=ImageDraw.Draw(v);a=sm(0,5,f)*(1-sm(16,21,f))
 for i,k in enumerate(y):
  if i%6<4 and 5<=i<=34 and 4<=k<38:dg.point((i,k),fill=col('#eaffff',a*.86))
 if f>=12:v.alpha_composite(condensed(f,j,1))
 return x,v
NB=19;ACTIVE=40
def categories(idx,f):
 late=idx==6
 return ((2,3) if late else (min(f//NB,2),min(f//NB,2)+1)) if f<(24 if late else NB*3) else (3,0)
def endedstop(idx):return 24 if idx==6 else NB*3
def overlay_fx(im,idx,k,ts,ff):
 under=Image.new('RGBA',im.size);over=Image.new('RGBA',im.size)
 # Large legacy meteor is the only cross-cell onset art; it never encodes another target cell or lives as a loop.
 if not ff and k!='rock':return under,over
 for j,s in enumerate(ts):
  (b,o),pos=native(k,s,min(38,ff))
  if k=='wall':b,o=ice_growth(b,o,ff,j)
  elif k in ('chill','carpet','quake'):
   amount=sm(0,9 if k!='quake' else 7,ff);b=scale(b,amount);o=scale(o,amount)
  elif k=='collapse':
   amount=sm(0,4,ff);b=scale(b,amount)
  under.alpha_composite(b,pos);over.alpha_composite(o,pos)
  if k=='collapse' and 'fall-'+s in S:
   (u,v),p=native('fall',s,min(38,ff));under.alpha_composite(u,p);over.alpha_composite(v,p)
 return under,over
def mboard(idx,f,borders=True):
 q=F[idx];k=q['skill'];im=bm(q['kind']); t,level=categories(idx,f); after=t==3
 ss=q['phase'][t]; board=ss['board'];ff=f-endedstop(idx)
 if after:
  b,o=overlay_fx(im,idx,k,q['targets'],ff);im.alpha_composite(b)
 for s,pc in board.items():
  a=loc(s)
  stop=endedstop(idx)
  if t==2 and f>=stop-6:
   who,to=('a5','a6') if idx==6 else ('h4','h3')
   if s==who:a=lerp(loc(who),loc(to),sm(stop-6,stop,f))
  im.alpha_composite(asset('pieces/'+pc),a)
 if after:im.alpha_composite(o)
 elif borders:
  for j,s in enumerate(q['targets']):im.alpha_composite(warning(k,f+j*5,level,touching(s,q['targets'])),loc(s))
 return im,t,ss
def ui(im,idx,t,ss):
 q=F[idx];k=q['skill'];kind=q['kind'];hi,mid,lo=TINT[k]
 d=ImageDraw.Draw(im);late=idx==6
 fg='#f1eee8';sub='#ccc4bc';bg={'ice':'#203346','lava':'#382426','disaster':'#322837'}[kind]
 d.text((14,9),'WEIRDCHESS   /   CẢNH BÁO THỜI TIẾT CŨ',font=font(9,True),fill=sub)
 d.text((346,9),f'{idx+1:02} / 06' if not late else 'CA PHỤ',font=font(10,True),fill=hi,anchor='ra')
 d.text((14,25),NAMES[idx],font=font(24,True),fill=fg)
 d.rounded_rectangle((276,30,346,65),6,fill=bg,outline=lo)
 im.alpha_composite(asset('icons/'+k),(282,36));im.alpha_composite(asset('icons/'+kind),(314,36))
 d.text((16,66),LABEL[kind],font=font(10,True),fill=hi)
 d.text((346,69),'MẪU VFX · 25 FPS',font=font(8,True),fill=sub,anchor='ra')
 d.polygon([(19,457),(340,457),(348,466),(348,552),(339,561),(19,561),(12,553),(12,465)],fill=bg,outline=lo)
 level=[1,2,3,0][t]
 tag=(PH[t] if t<3 else 'HIỆU ỨNG BẮT ĐẦU')
 if late and level:tag='BÁO MUỘN · VÀO THẲNG CẤP 3'
 d.text((23,466),tag,font=font(11,True),fill=hi)
 if level:
  for i in range(3):
   x=264+i*24; y=470
   cc=hi if i+1==level else mid if 0<i+1<level and not late else lo
   d.polygon([(x,y),(x+14,y),(x+19,y+5),(x+14,y+10),(x,y+10),(x+4,y+5)],fill=cc)
  count=ss['warnings'][0]['movesLeft']
  if late:desc='Kỹ năng thứ hai chỉ còn 1 nước; không thêm cấp chờ.'
  else:desc=['Chỉ các ô đã nằm trong dự báo mới có dấu.','Mở rộng nét viền, chưa có tác động lên quân.','Tăng sáng ở mép ô, tắt ngay khi hiệu ứng bắt đầu.'][t]
  foot=f'CÒN {count} NƯỚC CHUNG'
 else:
  desc=STATUS[idx]
  tileq=[a for a in ss['tiles'] if a['skill']==k]
  foot=(f'TỒN TẠI {tileq[0]["left"]} NƯỚC' if tileq else 'TÁC ĐỘNG TỨC THỜI')
 d.text((23,489),desc,font=font(9.5),fill=fg)
 d.line((23,512,336,512),fill=lo)
 d.text((23,525),' · '.join(s.upper() for s in q['targets']),font=font(9,True),fill=hi)
 d.text((336,525),foot,font=font(9,True),fill=sub,anchor='ra')
 d.text((23,543),'DỰ BÁO ≠ TÁC ĐỘNG',font=font(8,True),fill=sub)
 d.text((336,543),f'NƯỚC {ss["ply"]}',font=font(8,True),fill=hi,anchor='ra')
def render(idx,f):
 im,t,ss=mboard(idx,f);ui(im,idx,t,ss)
 return im.convert('RGB')
def main():
 global S
 D.mkdir(exist_ok=True)
 for p in (A/'pieces').glob('*.png'):(D/(p.stem+'.sprite')).write_bytes(asset('pieces/'+p.stem).tobytes())
 subprocess.run(['node',str(H/'bake.mjs')],cwd=H,check=True)
 S=json.loads((D/'bakes.json').read_text())
 ims=[];positions=[];phase_statistics={};checks=0;geometry={};edge_tests=0
 for idx,q in enumerate(F):
  n=endedstop(idx)+ACTIVE;ce=[]
  positions.append(len(ims)); k=q['skill']
  for f in range(n):
   image=render(idx,f); ims.append(image)
   if f>=endedstop(idx):continue
   raw,t,ss=mboard(idx,f,borders=False)
   if t==3:raise AssertionError()
   assert ss['warnings'][0]['movesLeft']==[8,4,1][t]
   box=(0,88,360,448);chg=ImageChops.difference(image.crop(box),raw.crop(box).convert('RGB'));m=Image.new('L',(360,360));d=ImageDraw.Draw(m)
   for s in q['targets']:
    x,y=loc(s);d.rectangle((x,y-88,x+39,y-88+39),fill=255)
    assert chg.crop((x+10,y-88+10,x+30,y-88+30)).getbbox() is None
    sc=chg.crop((x,y-88,x+40,y-88+40)); lum=ImageChops.lighter(ImageChops.lighter(sc.getchannel('R'),sc.getchannel('G')),sc.getchannel('B'))
    actual=edge_count(lum); want=[(1,16),(2,34),(3,40)][t][1]
    # At least the intended exact edge pixels are visibly different on all actual rendered tiles,
    # not just inferred from an alpha box. Joined corners can exceed the low/middle minimum.
    assert all(c>=want for c in actual),(k,s,f,actual)
    assert all(lum.getpixel(pt)>0 for pt in ((0,0),(39,0),(39,39),(0,39)))
    edge_tests+=1
    geometry.setdefault(k,{}).setdefault(str(t+1),[]).append(min(actual))
   for c in chg.split():assert ImageChops.multiply(c,ImageChops.invert(m)).getbbox() is None
   checks+=1
   if f in [NB//2,NB+NB//2,2*NB+NB//2] and idx<6:
    alpha=warning(k,f,t+1).getchannel('A')
    ce.append([sum(alpha.histogram()[1:]),sum(n*v for n,v in enumerate(alpha.histogram()))])
  if idx<6:
   assert len(ce)==3,k
   assert all(ce[0][j]<ce[1][j]<ce[2][j] for j in range(2)),(k,ce)
   phase_statistics[k]=ce
 proof=Image.new('RGB',(360*3,582*2),'#1d1b23')
 for i,start in enumerate(positions[:6]):proof.paste(ims[start+NB*2+9],((i%3)*W,(i//3)*HH))
 proof.save(O/'proof.png')
 strip=Image.new('RGB',(460,6*96+25),'#1d1b23');d=ImageDraw.Draw(strip)
 for j,h in enumerate(['DỰ BÁO','TỚI GẦN','SẮP XẢY RA','XẢY RA']):
  d.text((j*112+5,5),h,font=font(10,True),fill='#e5ded4')
 for i,p in enumerate(positions[:6]):
  t=('c4','d5','c4','d5','c4','d5')[i]
  samples=(9,28,47,endedstop(i)+[26,23,23,13,22,26][i])
  for j,r in enumerate(samples):
   cut=ims[p+r].crop(tile(t)).resize((74,74),Image.Resampling.NEAREST)
   x=j*112+5;y=i*96+24;strip.paste(cut,(x,y));d.text((x,y+77),NAMES[i],font=font(9,True),fill=TINT[F[i]['skill']][0])
 strip.save(O/'levels-proof.png')
 onset=Image.new('RGB',(W*4,HH*2),'#1d1b23')
 for i,p in enumerate(positions):
  ss=[25,22,21,15,26,32,25][i];onset.paste(ims[p+endedstop(i)+ss],((i%4)*W,(i//4)*HH))
 onset.save(O/'onset-proof.png')
 colors=Image.new('P',(1,1));colors.putpalette((A/'v1.palette').read_bytes())
 enc=[x.quantize(palette=colors,dither=Image.Dither.NONE) for x in ims]
 file=O/'WeirdChess-Khung-Canh-Bao-Thoi-Tiet-Cu-V3.gif'
 enc[0].save(file,save_all=True,append_images=enc[1:],duration=40,loop=0,disposal=1,optimize=False)
 d=Image.open(file);clock=0
 for i in range(d.n_frames):
  d.seek(i);ms=d.info['duration'];assert ms%40==0;q=d.convert('RGB').tobytes()
  for j in range(ms//40):
   assert q==enc[clock].convert('RGB').tobytes();clock+=1
 assert clock==len(ims)
 # Shareable single-skill cut and independently archiveable complete montage use identical frames.
 ci=5;cs=positions[ci];cn=endedstop(ci)+ACTIVE
 short=O/'WeirdChess-Khung-Canh-Bao-Sup-Do-V3.gif'
 enc[cs].save(short,save_all=True,append_images=enc[cs+1:cs+cn],duration=40,loop=0,disposal=1,optimize=False)
 shortgif=Image.open(short);n=0
 for j in range(shortgif.n_frames):
  shortgif.seek(j);a=shortgif.info['duration'];assert a%40==0
  q=shortgif.convert('RGB').tobytes()
  for _ in range(a//40):
   assert q==enc[cs+n].convert('RGB').tobytes()
   n+=1
 assert n==cn
 unchanged=0;compare_n=0;identical_active=0;changed=0;comp_source=None
 if REFERENCE.exists():
  prior=Image.open(REFERENCE);before=[]
  for i in range(prior.n_frames):
   prior.seek(i);a=prior.info['duration'];assert a%40==0
   before.extend([prior.convert('RGB')]*(a//40))
  assert len(before)==clock
  for idx,start in enumerate(positions):
   for f in range(endedstop(idx)+ACTIVE):
    r=start+f;old=before[r];new=enc[r].convert('RGB');delta=ImageChops.difference(old,new)
    if idx!=ci or f>=endedstop(ci):
     assert delta.getbbox() is None,(idx,f)
     unchanged+=1
     if f>=endedstop(idx):identical_active+=1
    else:
     mask=Image.new('L',(W,HH));a=ImageDraw.Draw(mask)
     for u in F[ci]['targets']:
      x,y=loc(u);a.rectangle((x,y,x+39,y+39),fill=255)
     for c in delta.split():assert ImageChops.multiply(c,ImageChops.invert(mask)).getbbox() is None
     if delta.getbbox():changed+=1
    compare_n+=1
  contact=Image.new('RGB',(484,359),'#1d1b23');t=ImageDraw.Draw(contact)
  for j,level in enumerate(['DỰ BÁO','TỚI GẦN','SẮP XẢY RA','HỐ ĐÃ MỞ']):
   x=67+j*103;t.text((x,4),level,font=font(9,True),fill='#e7d8c5')
  for row,desc in enumerate(['V2 · D5','V3 · D5','V3 · E1']):
   y=22+row*111;t.text((5,y+40),desc,font=font(9,True),fill='#d8c4a6')
   sq='e1' if row==2 else 'd5';x0,y0=loc(sq);bb=(x0-4,y0-4,x0+44,y0+44)
   for col,f in enumerate([9,28,47,endedstop(ci)+26]):
    i=cs+f;r=(before[i] if row==0 else enc[i].convert('RGB')).crop(bb)
    contact.paste(r.resize((88,88),Image.Resampling.NEAREST),(67+103*col,y))
  contact.save(O/'sup-do-comparison-v2-v3.png')
  comp_source=hashlib.sha256(REFERENCE.read_bytes()).hexdigest()
 verify={'name':file.name,'sha256':hashlib.sha256(file.read_bytes()).hexdigest(),'bytes':file.stat().st_size,
  'size':[W,HH],'fps':25,'samples':clock,'storedFrames':d.n_frames,'durationMs':clock*40,'decodedExact':True,
  'nativeOnsetFrom':sorted(S),'allWarningLayerTilesVerified':checks,'unmodifiedCenter20x20DuringWarning':True,
  'directForecastCellEdgeComparisons':edge_tests,'minimumActualLitEdgePixelsPerStage':{k:{j:min(v) for j,v in k0.items()} for k,k0 in geometry.items()},'exactV2DecodedComparisons':compare_n,'pixelIdenticalEntireFramesVsV2':unchanged,'pixelIdenticalPostOnsetFramesVsV2':identical_active,'changedFramesConfinedToCollapseWarning':changed,'v2SourceSHA256':comp_source,'focusGif':{'file':short.name,'sha256':hashlib.sha256(short.read_bytes()).hexdigest(),'bytes':short.stat().st_size,'samples':n,'durationMs':n*40},'sameV1Palette':True,'noChessRuleChanges':True,'phaseThresholdsSharedMoves':['6–10','3–5','1–2'],'sampleCounts':[8,4,1],
  'levelsIncreasingContrastPxAndOpacity':phase_statistics,'sceneStartSamples':positions,'fixtures':F}
 (O/'verify.json').write_text(json.dumps(verify,indent=2,ensure_ascii=False)+'\n')
 print(file,verify['sha256'],verify['bytes'],clock,d.n_frames,checks)
if __name__=='__main__':main()
