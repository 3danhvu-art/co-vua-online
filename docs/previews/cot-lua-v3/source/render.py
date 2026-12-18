from pathlib import Path
from functools import lru_cache
import sys,json,hashlib,subprocess
from math import sin,tau
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageChops
from pillar_art import c,sm,warning,vent,plume,shade,fatal,brand_icon,AMBER,GOLD,FLAME,CREAM,COAL,RUBY,NEAR,smolder
H=Path(__file__).resolve().parent;A=H/'assets';O=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else H.parent;O.mkdir(parents=True,exist_ok=True)
F=json.loads((H/'fixture.json').read_text())
W,HH=360,616;BX=20;BY=114;T=40;TOTAL=326;COMMIT=49;SCENE2=126
FS=[(126,0),(144,1),(164,2),(184,3),(206,6),(228,9),(250,10),(278,11)]
TARGETS=F['plan']
REF=H.parent.parent/'fire-pillar-v2-delivery'/'WeirdChess-Cot-Lua-V2.gif'
DARK='#221815';BAR='#35241f';LINE='#76503f';INK='#f7ebdc';SUB='#e0c4ab';TERRA='#fbb797'
@lru_cache(None)
def asset(s):return Image.open(A/(s+'.png')).convert('RGBA')
@lru_cache(None)
def font(px,b=False):return ImageFont.truetype(str(A/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),px)
def loc(s):return BX+T*(ord(s[0])-97),BY+T*(8-int(s[1]))
def tile(s):
 x,y=loc(s);return x,y,x+40,y+40
def interp(a,b,t):return tuple(round(x+(y-x)*t) for x,y in zip(loc(a),loc(b)))
def fit(im,other,x,y):im.alpha_composite(other,(round(x),round(y)))
def base():
 im=Image.new('RGBA',(W,HH),DARK);fit(im,asset('board/frame'),0,94);d=ImageDraw.Draw(im)
 for j in range(8):
  for i in range(8):
   q=(i+j)%2;x=BX+40*i;y=BY+40*j
   fit(im,asset('board/'+['light','dark'][q]),x,y)
   tone=('#313037','#eee4d8')[q]
   if i==0:d.text((x+2,y+1),str(8-j),font=font(8,True),fill=tone)
   if j==7:d.text((x+33,y+26),chr(97+i),font=font(8,True),fill=tone)
 return im
BASE=base()
@lru_cache(None)
def mat():
 data=(H/'carpet.raw').read_bytes();assert len(data)==6400*100
 return tuple(tuple(Image.frombytes('RGBA',(40,40),data[(i*2+k)*6400:(i*2+k+1)*6400]) for k in range(2)) for i in range(50))
def clock(f):
 k=0
 for st,n in FS:
  if f>=st:k=n
  else:break
 return k
def state(f):
 cast=f>=COMMIT;n=clock(f); late=f>=SCENE2
 burn=max(0,4-n//3) if n<=10 else 0
 source=(0 if not cast else 5)
 return {'cast':cast,'act':int(late),'owner':n,'burn':burn if cast else 0,
 'slow':10-n if cast and n<10 else 0,
 'carpet':(6 if not cast else max(0,5-2*n)),
 'victim':not cast,'lethalStacks':source}
def rim(im,f):
 a=sm(-1,6,f)*(1-sm(32,51,f))
 if not a:return
 layer=Image.new('RGBA',(W,HH));d=ImageDraw.Draw(layer)
 for j in range(4):
  phase=sm(0,30,f)
  p=int(7+phase*151-j*9)
  if p<12:continue
  d.line([(p,96+j*2),(max(10,p-32-j*4),96+j*2)],fill=c(FLAME,a*.52),width=1)
  d.line([(360-p,451-j*2),(min(350,392-p+j*4),451-j*2)],fill=c(AMBER,a*.46),width=1)
 frame=[(112,99),(124,89),(236,89),(248,99),(240,109),(120,109)]
 d.polygon(frame,fill=c('#331b18',a*.94),outline=c('#c37047',a))
 d.text((180,92),'DUNG NHAM  /  CỘT LỬA',font=font(8,True),anchor='ma',fill=c(NEAR,a))
 fit(im,layer,0,0)
def ticks(im,s,num,e,isBurn=True):
 if num<=0:return
 x,y=loc(s);t=Image.new('RGBA',(40,40));d=ImageDraw.Draw(t)
 if isBurn:
  # Stacks at left of the sprite; present same value after the hit, not animated countdown ticks.
  for j in range(5):
   k=37-j*4
   d.rectangle((0,k-2,5,k),fill=c('#341f1b',.89))
   if j<num:
    d.line((1,k-1,4,k-1),fill=c(FLAME if j<3 else GOLD,.89))
  for j in range(2):
   dy=round(4*sin(e*.18+j))
   d.point((5+j,16+dy+j*3),fill=c(AMBER,.73))
 else:
  # A separate red-orange timer bead, not the arrow icon used for movement-range Suy Yếu.
  d.ellipse((28,2,38,12),fill=c('#3b211d',.93),outline=c(TERRA,.92))
  d.line((33,4,33,7,36,8),fill=c(GOLD,.92),width=1)
 fit(im,t,x,y)
def base_carpet(im,f,s,over=False):
 if not s['carpet']:return
 b,t=mat()[f%50];fit(im,t if over else b,*loc('f4'))
def sprites(im,f,s):
 b=(F['survivorPlies'][s['owner']] if s['act'] else F['committed'] if s['cast'] else F['pre'])
 for sq,k in b.items():
  if k=='wr' and not s['victim']:continue
  x,y=loc(sq)
  if sq=='h7' and 41<=f<COMMIT:x,y=interp('h7','h6',sm(41,COMMIT,f))
  fit(im,asset('pieces/'+k),x,y)
@lru_cache(None)
def bars():
 raw=(H/'native-burn-ui.raw').read_bytes()
 assert len(raw)==6400*50*5
 return tuple(tuple(Image.frombytes('RGBA',(40,40),raw[(k*50+n)*6400:(k*50+n+1)*6400]) for n in range(50)) for k in range(5))
def burn_ui(im,s,stacks,n):
 if not stacks:return
 f=n%50 if stacks<5 else max(0,min(49,n))
 tag=bars()[stacks-1][f];fit(im,tag,*loc(s))
def slow_amount(f,s):
 return sm(COMMIT+43,COMMIT+54,f)*(1-sm(246,250,f)) if s['slow'] else 0
def paint(f,plain=False,v1=False):
 im=BASE.copy();s=state(f);n=f-COMMIT
 base_carpet(im,f,s);front=[]
 if not plain and f<SCENE2:
  for j,sq in enumerate(TARGETS):
   x,y=loc(sq);of=(0,1,2,1)[j];q=n-of
   if not s['cast']:
    k=1 if f<17 else 2 if f<33 else 3
    fit(im,warning(f+j*2,k),x,y)
   if not s['cast'] or n<45:fit(im,vent(q,j),x,y)
   if n>=0:
    b,o=plume(q,j)
    fit(im,b,x,y-50);front.append((o,x,y-50))
 a=0 if plain or v1 else slow_amount(f,s)
 ember=smolder(str(A/'pieces/wb.png'),f,a) if a else None
 if ember:fit(im,ember[0],*loc('c4'))
 sprites(im,f,s)
 if ember:fit(im,ember[1],*loc('c4'))
 base_carpet(im,f,s,True)
 if not plain:
  if 0<=n<42:
   if n<6:fit(im,asset('pieces/wr'),*loc('f4'))
   else:fit(im,fatal(str(A/'pieces/wr.png'),n-5),*loc('f4'))
  for layer,x,y in front:fit(im,layer,x,y)
  if s['cast'] and n>=5:
   if v1:
    ticks(im,'c4',s['burn'],f)
    ticks(im,'c4',s['slow'],f,False)
   else:
    burn_ui(im,'c4',s['burn'],f)
    ticks(im,'c4',s['slow'],f,False)
  if 10<=n<34:
   if v1:ticks(im,'f4',5,f)
   else:burn_ui(im,'f4',5,n-10)
  rim(im,n)
 return im,s
def badge(d,x,y,a,label):
 d.rounded_rectangle((x,y,x+99,y+20),4,fill='#492b23',outline=a);d.text((x+49,y+4),label,font=font(8,True),fill=a,anchor='ma')
def hud(im,f,s):
 d=ImageDraw.Draw(im);i=int(s['act'])
 d.text((14,9),'WEIRDCHESS  /  MẪU KỸ NĂNG THỜI TIẾT',font=font(9,True),fill=SUB)
 d.text((345,9),('01 / 02','02 / 02')[i],font=font(10,True),fill=GOLD,anchor='ra')
 d.text((13,25),'Cột Lửa',font=font(27,True),fill=INK)
 d.rounded_rectangle((274,29,346,67),6,fill=BAR,outline=LINE)
 fit(im,brand_icon(24),280,36);fit(im,asset('icons/lava'),315,36)
 d.text((15,69),'Dung Nham · VFX 25 FPS',font=font(9),fill=SUB)
 d.text((344,70),('CÙNG MỘT NHỊP KÍCH HOẠT','TUA CÁC LƯỢT PHE TRẮNG')[i],font=font(8,True),fill=GOLD,anchor='ra')
 d.polygon([(19,464),(340,464),(348,473),(348,596),(338,605),(20,605),(12,596),(12,473)],fill=BAR,outline=LINE)
 if f<COMMIT:
  tag=['BÁO 4 Ô ĐÃ CHỌN','ÁP LỰC TÍCH DƯỚI NỀN','NỀN RẠN; LỬA SẮP TRÀO'][0 if f<17 else 1 if f<33 else 2]
  text='C4 và F4 có quân; D6 và G6 đang trống.'
  note='F4 đã có Thảm Lửa từ trước khi Cột Lửa xuất hiện.'
  badge(d,236,475,GOLD,'4 Ô · TỪ NỀN BẬT LÊN')
 elif f<SCENE2:
  tag='CỘT LỬA BÙNG LÊN' if f<COMMIT+16 else 'CÙNG TRÚNG LỬA, HAI KẾT QUẢ'
  text='Tượng C4 nhận 4 Cháy và Bỏng Suy Giảm.'
  note='Xe F4: 4 từ Cột Lửa + 1 từ Thảm Lửa = mất quân.'
  badge(d,130,475,GOLD,'C4 · CHÁY 4');badge(d,236,475,TERRA,'F4 · 4 + 1 = 5')
 else:
  n=s['owner']
  if n<=2:
   tag='CHÁY KHÔNG GIẢM MỖI LƯỢT';text='Dù không đứng trên Thảm Lửa, Cháy chưa hạ ngay.';note='Mỗi 3 lượt phe mình, giảm 1 Cháy tự nhiên.'
  elif n in (3,6,9):
   tag='ĐỦ 3 LƯỢT MỚI HẠ 1 CHÁY';text=f'Sau lượt {n} của Trắng: Cháy {s["burn"]+1} xuống {s["burn"]}.'
   note='Không tự gây thêm sát thương, không làm chậm nước đi.'
  elif n==10:
   tag='BỎNG SUY GIẢM HẾT HẠN';text='Dấu đồng hồ tắt; Tượng còn 1 Cháy.';note='Từ lượt sau lại giảm Cháy theo nhịp bình thường.'
  else:
   tag='TRỞ VỀ NHỊP HẠ NHIỆT CŨ';text='Lượt tiếp theo giảm 1 Cháy, về 0.';note='Tượng còn nguyên ở C4; không còn hiệu ứng trên người.'
  badge(d,130,475,GOLD,f'C4 · CHÁY {s["burn"]}');badge(d,236,475,TERRA,f'BỎNG CÒN {s["slow"]}' if s['slow'] else 'ĐÃ HẾT BỎNG')
 d.text((23,476),'CỘT LỬA',font=font(12,True),fill=INK);d.line((23,504,336,504),fill=LINE)
 d.text((23,512),tag,font=font(11,True),fill=GOLD)
 d.text((23,532),text,font=font(9.5,True),fill=INK)
 d.text((23,553),note,font=font(9.2),fill=SUB)
 d.line((23,573,336,573),fill=LINE)
 if not i:
  d.text((23,584),'C4 · F4 · D6 · G6',font=font(8.5,True),fill=GOLD)
  d.text((336,584),'CỘT LỬA KHÔNG ĐỂ LẠI Ô' if s['cast'] else 'KHUNG BÁO · CHƯA TÁC ĐỘNG',font=font(8,True),fill=SUB,anchor='ra')
 else:
  for j in range(10):
   x=23+j*10
   d.rounded_rectangle((x,586,x+6,590),1,fill=AMBER if j<s['owner'] else '#5d3c31')
  d.text((336,582),f'LƯỢT TRẮNG ĐÃ QUA: {s["owner"]}',font=font(8,True),fill=SUB,anchor='ra')
def repalette(new,oldraw,oldmap):
 # GIF frame palettes preserve exact unchanged V1 colors. Only new pixels use added colors.
 origpalette=(A/'v1.palette').read_bytes()
 src=np.array(new); before=np.array(oldraw); idx=np.array(oldmap)
 changed=np.any(src!=before,axis=2)
 if not np.any(changed):return oldmap
 occupied=set(np.unique(idx[~changed]).tolist());free=sorted(set(range(256))-occupied)
 assert len(free)>5
 care=[(233,228,239),(232,86,26),(176,48,15),(255,230,128),(255,138,42),(255,196,61)]
 colors=src[changed]; histogram=np.unique(colors,axis=0)
 if len(histogram)+len(care)<=len(free):support=[tuple(z.tolist()) for z in histogram]
 else:
  src1=Image.fromarray(colors.reshape((1,len(colors),3)))
  q=src1.quantize(colors=len(free)-len(care),method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
  vp=q.getpalette();support=[tuple(vp[k:k+3]) for k in range(0,len(vp),3)]
 chosen=[]
 for v in care+support:
  if v not in chosen:chosen.append(v)
 pal=bytearray(origpalette)
 for i,v in zip(free,chosen):pal[i*3:i*3+3]=bytes(v)
 table=Image.new('P',(1,1));table.putpalette(bytes(pal))
 only=Image.fromarray(colors.reshape((1,len(colors),3))).quantize(palette=table,dither=Image.Dither.NONE)
 idx[changed]=np.array(only).reshape(-1)
 for i,v in zip(free,care):idx[changed & np.all(src==v,axis=2)]=i
 result=Image.fromarray(idx);result.putpalette(bytes(pal))
 assert (np.array(result.convert('RGB'))[~changed]==np.array(oldmap.convert('RGB'))[~changed]).all()
 return result
def main():
 subprocess.run(['node',str(H/'bake.mjs')],check=True,cwd=H)
 subprocess.run(['node',str(H/'bake-burn-ui.mjs')],check=True,cwd=H)
 N=[];OLD=[];states=[]
 original_palette=Image.new('P',(1,1));original_palette.putpalette((A/'v1.palette').read_bytes())
 for f in range(TOTAL):
  im,s=paint(f);states.append(s);hud(im,f,s);N.append(im.convert('RGB'))
  legacy,_=paint(f,v1=True);hud(legacy,f,s);OLD.append(legacy.convert('RGB'))
 # Existing Carpet still occupies F4 after jet ends; no new persistent tile on C4/D6/G6.
 assert all(states[f]['carpet']==5 for f in range(COMMIT,144))
 assert all(states[f]['burn']==4 for f in range(COMMIT,184))
 assert [(states[a]['owner'],states[a]['burn'],states[a]['slow']) for a,_ in FS]==[(0,4,10),(1,4,9),(2,4,8),(3,3,7),(6,2,4),(9,1,1),(10,1,0),(11,0,0)]
 assert F['legacyCarpetCheck']['checked'] and F['legacyCarpetCheck']['event']['square']=='f4'
 proof=Image.new('RGB',(W*4,HH*2),DARK)
 fs=[41,54,62,107,164,192,253,305]
 for i,f in enumerate(fs):proof.paste(N[f],((i%4)*W,(i//4)*HH))
 proof.save(O/'proof.png')
 strip=Image.new('RGB',(544,238),DARK);d=ImageDraw.Draw(strip)
 for j,sq in enumerate(('c4','f4')):
  for i,f in enumerate([39,53,59,66,85,109]):
   x,y=loc(sq);z=N[f].crop((x,y-40,x+40,y+40));strip.paste(z.resize((45,92),Image.Resampling.NEAREST),(i*90+4,j*117))
   d.text((i*90+4,j*117+96),f'{sq.upper()} {f/25:.2f}s',font=font(9,True),fill=SUB)
 strip.save(O/'pillar-contact.png')
 enc=[repalette(x,o,o.quantize(palette=original_palette,dither=Image.Dither.NONE)) for x,o in zip(N,OLD)]
 path=O/'WeirdChess-Cot-Lua-V3.gif';enc[0].save(path,save_all=True,append_images=enc[1:],duration=40,loop=0,disposal=1,optimize=False,include_color_table=True)
 d=Image.open(path);j=0
 for m in range(d.n_frames):
  d.seek(m);dt=d.info['duration'];assert dt%40==0;got=d.convert('RGB').tobytes()
  for a in range(dt//40):
   assert got==enc[j].convert('RGB').tobytes(),('gif',m,j);j+=1
 assert j==TOTAL
 decoded_samples=j
 for size,label in ((24,'cot-lua.png'),(16,'small-cot-lua.png')):brand_icon(size).save(O/label)
 comparisons=outside=chipchecks=0;old_exact=0
 if REF.exists():
  f=Image.open(REF);comparison=[]
  for m in range(f.n_frames):
   f.seek(m);dt=f.info['duration'];assert dt%40==0
   comparison.extend([f.convert('RGB')]*(dt//40))
  for j in range(len(enc)):
   rg=enc[j].convert('RGB');before=comparison[j]
   if j<COMMIT:assert rg.tobytes()==before.tobytes()
   change=ImageChops.difference(rg,before)
   m=Image.new('L',(W,HH));q=ImageDraw.Draw(m);cells=[]
   if states[j]['cast'] and j>=COMMIT+5 and (states[j]['burn'] or states[j]['slow']):
    cells.append('c4')
   if COMMIT+10<=j<COMMIT+34:cells.append('f4')
   for sq in cells:
    xx,yy=loc(sq);q.rectangle((xx,yy,xx+39,yy+39),fill=255)
   for b in change.split():assert ImageChops.multiply(b,ImageChops.invert(m)).getbbox() is None,j
   if not change.getbbox():old_exact+=1
   comparisons+=1
 s0=['c4','c4','c4','c4','c4','c4','f4','f4'];ps=[82,112,168,194,254,304,65,108]
 panel=Image.new('RGB',(694,271),DARK);d2=ImageDraw.Draw(panel)
 for i,(sq,f) in enumerate(zip(s0,ps)):
  x,y=loc(sq);coord=(x-2,y-2,x+42,y+42);u=i*86+3
  old=comparison[f] if REF.exists() else OLD[f].quantize(palette=original_palette,dither=Image.Dither.NONE).convert('RGB')
  fresh=enc[f].convert('RGB')
  for r,im in enumerate((old,fresh)):
   panel.paste(im.crop(coord).resize((80,80),Image.Resampling.NEAREST),(u,24+r*108))
   d2.text((u,107+r*108),f'{sq.upper()} · {f/25:.2f}s',font=font(8,True),fill=SUB)
 d2.text((4,7),'V2 · NHÃN CHÁY GÓC TRÊN',font=font(9,True),fill=SUB)
 d2.text((4,115),'V3 · THANH CHÁY DỌC GỐC + ĐỒNG HỒ BỎNG SUY GIẢM',font=font(9,True),fill=GOLD)
 panel.save(O/'burn-meter-and-clock-v2-v3.png')
 # Verify native geometry and exact light frame on the residual one-stack beat without a clock.
 b=bars()[0][4];bp=b.getchannel('A')
 assert [bp.getpixel((0,y)) for y in range(10,40)]==[255]*30
 assert b.getpixel((0,10))[:3]==(233,228,239)
 assert all(b.getpixel((1,y))[3]==255 for y in range(32,39))
 assert b.getpixel((1,31))[3]<255
 rawclock=Image.new('RGBA',(W,HH))
 ticks(rawclock,'c4',5,200,False)
 bx,by=loc('c4');clock_region=(bx+28,by+2,bx+39,by+13)
 assert rawclock.crop(clock_region).getbbox() is not None
 for f in (194,254):
  assert enc[f].convert('RGB').getpixel((bx,by+10))==(233,228,239)
  a,_=paint(f,True)
  same=enc[f].convert('RGB').crop(clock_region).tobytes()==a.convert('RGB').quantize(palette=original_palette,dither=Image.Dither.NONE).convert('RGB').crop(clock_region).tobytes()
  assert same==(f>=250)
 assert slow_amount(250,states[250])==0 and states[250]['burn']==1
 assert slow_amount(194,states[194])>0
 # Verify distinct warning tiles and that the one-shot does not alter any ground pixels after it clears.
 refmask=Image.new('L',(W,HH));m=ImageDraw.Draw(refmask)
 for sq in TARGETS:
  x,y=loc(sq);m.rectangle((x,y,x+39,y+39),fill=255)
 for f in range(COMMIT):
  x,_=paint(f);p,_=paint(f,True);delta=ImageChops.difference(x.convert('RGB'),p.convert('RGB'))
  for ch in delta.split():assert ImageChops.multiply(ch,ImageChops.invert(refmask)).getbbox() is None
 for sq in ['d6','g6']:
  assert N[116].crop(tile(sq)).tobytes()==BASE.convert('RGB').crop(tile(sq)).tobytes()
 elapsed={'file':path.name,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'size':[W,HH],'fps':25,'sampleCount':decoded_samples,'storedFrames':d.n_frames,'durationMs':decoded_samples*40,'bytes':path.stat().st_size,
   'fixture':F,'nativeBurnUI':json.loads((H/'burn-ui-sources.json').read_text()),'preservedV2OutsideChangedStatusCellsFrames':comparisons,'unchangedEntireFramesVsV2':old_exact,'nativeBarSevenFilledRowsAtOneStack':True,'clockOnlyForSlowCooling':True,'noBurnDigitChip':True,'smolderGoneWhileOneBurnRemains':True,'draftNotMechanic':True,'presentationOnly':True,'preciseDecode':True,
   'fourDistinctPlannedCells':TARGETS,'legacySurvivingCarpetKeepsOverlay':True,'ordinary4AtCommit':True,'sameIncomingSideCarpetTotal5Death':True,
   'doesNotDepictStunOrMovementPenalty':True,'ownerSamples':[(a,states[a]) for a,_ in FS],'impactSample':COMMIT,'neutralGroundRestoredExactOnEmptyOneshotCells':True}
 (O/'verify.json').write_text(json.dumps(elapsed,indent=2,ensure_ascii=False)+'\n');print(path,elapsed['sha256'],elapsed['bytes'],decoded_samples,d.n_frames)
if __name__=='__main__':main()
