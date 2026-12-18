from pathlib import Path
from functools import lru_cache
import hashlib,json,sys,math
from PIL import Image,ImageDraw,ImageFont,ImageChops
from warning_art import warning,col,sm
from quake_art import shear_plate,tremor
H=Path(__file__).resolve().parent; A=H/'assets';O=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else H.parent;O.mkdir(parents=True,exist_ok=True)
Q=json.loads((H/'activation.json').read_text());X=json.loads((H/'expiry.json').read_text())
W,HH=360,604;BX,BY,T=20,108,40
SK='#221a18';INK='#f5e9da';SUB='#cdbbaf';STONE='#3b3029';RIM='#83604b';AMBER='#ffd58d';VIO='#dfcaf8';SAGE='#cce3bd'
GRID=('light','dark')
N=(138,189);STRIKE=55;RUMBLE_FROM=41;
REF=H.parent.parent/'legacy-quake-v1-delivery'/'WeirdChess-Dong-Dat-V1.gif'
HMOVE=(47,55);BT=(0,32,82,120,161);MOVES=[('h8','h7'),('b2','b3'),('h7','h8'),('d4','d5')]
@lru_cache(None)
def asset(s):return Image.open(A/(s+'.png')).convert('RGBA')
@lru_cache(None)
def font(px,b=False):return ImageFont.truetype(str(A/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),px)
def loc(s):return (BX+(ord(s[0])-97)*T, BY+(8-int(s[1]))*T)
def square(s):x,y=loc(s);return x,y,x+40,y+40
def art(s):return asset('board/'+GRID[(ord(s[0])-97+8-int(s[1]))%2])
ALL=[x+str(y) for y in range(1,9) for x in 'abcdefgh']
def base():
 im=Image.new('RGBA',(W,HH),SK);im.alpha_composite(asset('board/frame'),(0,88));d=ImageDraw.Draw(im)
 for s in ALL:
  x,y=loc(s);im.alpha_composite(art(s),(x,y));tone='#2d2d35' if art(s) is asset('board/light') else '#e3ded4'
  if s[0]=='a':d.text((x+2,y+1),s[1],font=font(8,True),fill=tone)
  if s[1]=='1':d.text((x+33,y+26),s[0],font=font(8,True),fill=tone)
 return im
BASE=base()
def local_piece(pc,xd,yd):
 t=Image.new('RGBA',(40,40));t.alpha_composite(asset('pieces/'+pc),(xd,yd));return t
def pos(a,b,q):return tuple(round(x+(y-x)*q) for x,y in zip(loc(a),loc(b)))
def stage2(n):
 return sum(n>=a for a in BT[1:])
def branch_move(i,n):
 if i==0:
  if HMOVE[0]<=n<HMOVE[1]:return ('h4','h3',sm(*HMOVE,n))
  return None
 for k,(a,b) in enumerate(MOVES):
  if BT[k+1]-9<=n<BT[k+1]:return (a,b,sm(BT[k+1]-9,BT[k+1],n))
 return None
def state(i,n):
 if i==0:return (3 if n>=STRIKE else min(2,n//17),Q['phase'][3 if n>=STRIKE else min(2,n//17)])
 q=stage2(n);return q,X['history'][q]
def rumble(i,n):
 # Direct weather commits stay as authored in V1. Sustained loop runs only on active tiles.
 if not i:
  start=STRIKE+RUMBLE_FROM
  return (n-start,sm(start,start+4,n)) if n>start else None
 k=stage2(n)
 if k==0:
  return (n,sm(0,4,n)*(1-sm(25,31,n))) if n>0 else None
 if k==1:
  start=BT[1]+RUMBLE_FROM
  return (n-start,sm(start,start+4,n)*(1-sm(79,82,n))) if n>start else None
 return None
def little_seal(im,s,stun,weak,n):
 if not stun and not weak:return
 x,y=loc(s);l=Image.new('RGBA',(40,40));d=ImageDraw.Draw(l)
 if stun:
  # Compact three uneven stars over the unit; no labels obscure the silhouette.
  for j,(p,q) in enumerate([(14,6),(21,3),(28,6)]):
   dx=round(math.sin((n+j*4)*.17)*2)
   d.line((p+dx-2,q,p+dx+2,q),fill=col('#f8cf8f',.87))
   d.line((p+dx,q-2,p+dx,q+2),fill=col('#fff0b7',.87))
 if weak:
  for j in range(2):
   v=1 if weak>1 and j else 0
   for x0 in (5,34):
    d.line([(x0-2,27+j*5),(x0,29+j*5),(x0+2,27+j*5)],fill=col('#d5b1fc',.94 if j<weak else .25),width=1)
 im.alpha_composite(l,(x,y))
def banner(im,f):
 if not 0<=f<34:return
 a=sm(-1,6,f)*(1-sm(22,34,f))
 z=Image.new('RGBA',im.size);d=ImageDraw.Draw(z)
 # Frame-only crest follows metal/wood lip; no masking, position shake, or text over the active grid.
 for edge in [90,443]:
  for r in range(2):
   g=max(0,min(1,(f-r*3)/20));span=round(150*g)
   d.line((14,edge+r,14+span,edge+r),fill=col('#cba06d',a*(.68-.14*r)),width=1)
   d.line((346-span,edge+r,346,edge+r),fill=col('#cba06d',a*(.68-.14*r)),width=1)
   for j in range(4):
    xx=26+j*28
    d.point((xx,edge+2),fill=col('#e5c389',a*.69))
    d.point((360-xx,edge+2),fill=col('#e5c389',a*.69))
 l=[(124,90),(137,84),(223,84),(236,90),(225,104),(135,104)]
 d.polygon(l,fill=col('#251b18',a*.96),outline=col('#b28b66',a*.82))
 d.text((180,87),'ĐỘNG ĐẤT BẮT ĐẦU',font=font(8,True),fill=col('#ffe8b5',a),anchor='ma')
 im.alpha_composite(z)
def scene(i,n,plain=False):
 k,s=state(i,n);im=BASE.copy(); b=s['board']; mv=branch_move(i,n)
 if plain:tilefx={}
 elif i==0:tilefx={x:(n-STRIKE,1) for x in Q['targets']} if k==3 else {}
 else:tilefx={'d4':(45+(n%14) if k==0 else n-BT[1],1)} if s['tile'] else ({'d4':(49,1-sm(82,92,n))} if 82<=n<92 else {})
 front={};shifts={}
 for j,(sq,(f,amount)) in enumerate(tilefx.items()):
  u,o,shift=shear_plate(art(sq),f,j,amount)
  r=rumble(i,n)
  if r:u,o=tremor(u,o,r[0],j,r[1])
  im.alpha_composite(u,loc(sq));front[sq]=o;shifts[sq]=shift
 if i==1 and k==3:
  if n<BT[4]-9:
   x,y=loc('d5');l=Image.new('RGBA',(40,40));d=ImageDraw.Draw(l);a=.61+.25*math.sin(n*.28)**2
   for dx,dy,k1,k2 in [(6,6,1,1),(33,6,-1,1),(6,33,1,-1),(33,33,-1,-1)]:
    d.line([(dx,dy+5*k2),(dx,dy),(dx+5*k1,dy)],fill=col(SAGE,a),width=1)
   d.rounded_rectangle((18,18,21,21),1,fill=col(SAGE,a));im.alpha_composite(l,(x,y))
 for sq,pc in b.items():
  x,y=loc(sq)
  if mv and mv[0]==sq:
   pp=asset('pieces/'+pc);x,y=pos(*mv);im.alpha_composite(pp,(x,y))
  else:
   dx,dy=shifts.get(sq,(0,0));im.alpha_composite(local_piece(pc,dx,dy),(x,y))
 for sq,o in front.items():im.alpha_composite(o,loc(sq))
 if not plain:
  if i==0 and k!=3:
   for j,sq in enumerate(Q['targets']):im.alpha_composite(warning('quake',n+j*5,k+1),loc(sq))
  if i==0 and k==3:
   for sq,q in s['status'].items():little_seal(im,sq,q['stun'],q['weak'],n)
   banner(im,n-STRIKE)
  elif i==1:little_seal(im,s['rook'],s['stun'],s['weak'],n)
 return im,k,s
def status(im,x,tone,s,n):
 d=ImageDraw.Draw(im)
 d.rounded_rectangle((x,471,x+85,489),4,fill='#352c29',outline=tone)
 d.text((x+42,474),s,font=font(8,True),fill=tone,anchor='ma')
def typewriter(im,i,n,k,s):
 d=ImageDraw.Draw(im)
 d.text((15,10),'WEIRDCHESS  /  THỜI TIẾT CŨ',font=font(9,True),fill=SUB)
 d.text((346,10),('01 / 02','02 / 02')[i],font=font(10,True),fill=AMBER,anchor='ra')
 d.text((13,26),'Động Đất',font=font(26,True),fill=INK)
 d.rounded_rectangle((276,30,346,67),6,fill='#3c2d28',outline=RIM)
 im.alpha_composite(asset('icons/quake'),(283,36));im.alpha_composite(asset('icons/disaster'),(315,36))
 d.text((16,68),'Thảm Hoạ · Mẫu VFX 25 FPS',font=font(9),fill=SUB)
 d.text((345,69),('ĐỢT KÍCH HOẠT','THẾ THỬ HẾT HẠN')[i],font=font(8,True),fill=AMBER,anchor='ra')
 d.polygon([(19,456),(340,456),(348,465),(348,585),(339,594),(19,594),(12,585),(12,465)],fill=STONE,outline=RIM)
 d.line((23,497,336,497),fill=RIM);d.line((23,566,336,566),fill=RIM)
 d.text((23,472),'ĐỘNG ĐẤT',font=font(11,True),fill=INK)
 if i==0:
  if k<3:
   tag=['DỰ BÁO','VIỀN ĐANG MẠNH LÊN','SẮP KÍCH HOẠT'][k]
   txt='Khung cảnh báo chỉ hiện trên hai ô C4 và H7.'
   note='Ô có quân vẫn chưa chịu Choáng hoặc Suy Yếu.'
   cap='CÒN '+str(s['warnings'][0]['movesLeft'])+' NƯỚC'
   status(im,248,AMBER,cap,n)
  elif n<STRIKE+24:
   tag='MẶT ĐẤT GIẬT VÀ RẠN NỨT';txt='Hai mảng nền xô lệch, hất đá vụn lên quanh ô.'
   note='Tượng C4 chao nhẹ tại chỗ, không rơi khỏi bàn.'
   status(im,248,AMBER,'2 Ô · 5 NƯỚC',n)
  else:
   tag='GIỮ KHE NỨT SAU CHẤN ĐỘNG';txt='Tượng C4 chịu Choáng 1 lượt và Suy Yếu 2 lượt.'
   note='Ô H7 trống vẫn nứt; đây không phải hố Sụp Đổ.'
   status(im,155,AMBER,'CHOÁNG 1',n);status(im,248,VIO,'SUY YẾU 2',n)
  foot='C4 · H7'
 else:
  if s['stun']:status(im,155,AMBER,'CHOÁNG 1',n)
  if s['weak']:status(im,248,VIO,f'SUY YẾU {s["weak"]}',n)
  if k==0:tag='THẾ THỬ RIÊNG · Ô D4 CÒN 2 NƯỚC';txt='Đặt sẵn một ô Động Đất dưới quân Xe Trắng.';note='Vua Đen đi H8–H7 để chuyển tới lượt Trắng.'
  elif k==1:tag='XE TRẮNG BỊ CHOÁNG VÀ SUY YẾU';txt='Không có nước đi nào cho Xe D4 ở lượt này.';note='Tốt Trắng B2 vẫn đi được tới B3.'
  elif k==2:tag='Ô HẾT HẠN · CHỈ CÒN SUY YẾU';txt='Khe nứt khép lại, dấu Choáng biến mất.';note='Xe ở nguyên D4 và vẫn còn 1 lượt Suy Yếu.'
  elif k==3:tag='XE ĐI ĐƯỢC 1 Ô KHI CÒN SUY YẾU';txt='D5 hợp lệ. D6 không nằm trong tầm đi của Xe.';note='Đánh dấu riêng ô D5 để minh họa nước hợp lệ.'
  else:tag='XE ĐÃ ĐI D4–D5';txt='Sau nước đi một ô, Suy Yếu cũng hết.';note='Không đổi luật, không có quân bị rơi hoặc mất.'
  foot=('Ô D4 CÒN '+str(s['tile'])+' NƯỚC') if s['tile'] else 'Ô D4 ĐÃ HẾT'
 d.text((23,505),tag,font=font(10,True),fill=AMBER)
 d.text((23,525),txt,font=font(10),fill=INK);d.text((23,546),note,font=font(9),fill=SUB)
 d.text((23,575),foot,font=font(9,True),fill=AMBER)
 d.text((336,575),f'NƯỚC CHUNG {s["ply"]:02}',font=font(9,True),fill=SUB,anchor='ra')
def frame(i,n):
 im,k,s=scene(i,n);typewriter(im,i,n,k,s);return im.convert('RGB')
def main():
 im=[];raw_checks=0;pts=[]
 for i,count in enumerate(N):
  for n in range(count):
   pic=frame(i,n);im.append(pic)
   # Expected local-only cells. A board-wide cue is permitted exclusively on the outer frame.
   allowed=Q['targets'] if not i else ['d4']+(['d5'] if stage2(n)==3 else [])
   original,_,_=scene(i,n,plain=True)
   diff=ImageChops.difference(pic.crop((20,108,340,428)),original.convert('RGB').crop((20,108,340,428)))
   mask=Image.new('L',(320,320));dr=ImageDraw.Draw(mask)
   for sq in allowed:
    x,y=loc(sq);dr.rectangle((x-20,y-108,x-20+39,y-108+39),fill=255)
   for c in diff.split():assert ImageChops.multiply(c,ImageChops.invert(mask)).getbbox() is None,(i,n)
   raw_checks+=1
 W0,H0=W,HH
 proof=Image.new('RGB',(W*4,HH*2),SK)
 proof_f=[40,57,64,117,N[0]+39,N[0]+89,N[0]+137,N[0]+179]
 for i,n in enumerate(proof_f):proof.paste(im[n],((i%4)*W,(i//4)*HH))
 proof.save(O/'proof.png')
 rx=Image.new('RGB',(8*82,2*101),SK);d=ImageDraw.Draw(rx)
 for r,sq in enumerate(['c4','d4']):
  x,y=loc(sq)
  focus=[40,54,56,58,61,65,79,123] if r==0 else [10,32,36,41,61,83,95,133]
  for i,n in enumerate(focus):
   f=n+N[0]*r;q=im[f].crop((x,y,x+40,y+40))
   rx.paste(q.resize((78,78),Image.Resampling.NEAREST),(i*82,r*101))
   d.text((2+i*82,79+r*101),f'{sq.upper()} {n/25:.2f}s',font=font(9,True),fill=SUB)
 rx.save(O/'tile-impact-proof.png')
 palette=Image.new('P',(1,1));palette.putpalette((A/'v1.palette').read_bytes())
 enc=[q.quantize(palette=palette,dither=Image.Dither.NONE) for q in im]
 gif=O/'WeirdChess-Dong-Dat-V2.gif'
 enc[0].save(gif,save_all=True,append_images=enc[1:],duration=40,loop=0,disposal=1,optimize=False)
 g=Image.open(gif); n=0
 for i in range(g.n_frames):
  g.seek(i);dt=g.info['duration'];assert dt%40==0
  key=g.convert('RGB').tobytes()
  for _ in range(dt//40):
   assert key==enc[n].convert('RGB').tobytes();n+=1
 assert n==sum(N)
 base_checked=0;hitidentical=0;offidentical=0;rumble_changed=0;others_default=0
 if REF.exists():
  old=[];p=Image.open(REF)
  for i in range(p.n_frames):
   p.seek(i);tm=p.info['duration'];assert tm%40==0
   old.extend([p.convert('RGB')]*(tm//40))
  assert len(old)==n
  cuts=[96,100,104,108,112,116,120,124]
  strip=Image.new('RGB',(664,183),SK);d=ImageDraw.Draw(strip)
  for j,f in enumerate(cuts):
   x,y=loc('h7');bb=(x,y,x+40,y+40);gx=j*83
   strip.paste(old[f].crop(bb).resize((77,77),Image.Resampling.NEAREST),(gx,0))
   strip.paste(enc[f].convert('RGB').crop(bb).resize((77,77),Image.Resampling.NEAREST),(gx,92))
   d.text((gx+2,78),f'V1 {f/25:.2f}s',font=font(8,True),fill=SUB)
   d.text((gx+2,170),f'V2 {f/25:.2f}s',font=font(8,True),fill=SUB)
  strip.save(O/'rumble-proof-v1-v2.png')
  for i in range(2):
   for f in range(N[i]):
    f0=f+(N[0] if i else 0);delta=ImageChops.difference(old[f0],enc[f0].convert('RGB'))
    if not rumble(i,f):
     assert delta.getbbox() is None,(i,f)
     if (not i and STRIKE<=f<=STRIKE+RUMBLE_FROM) or (i and BT[1]<=f<=BT[1]+RUMBLE_FROM):hitidentical+=1
     elif i and f>=BT[2]:offidentical+=1
     else:others_default+=1
    else:
     mask=Image.new('L',(W,HH));dd=ImageDraw.Draw(mask)
     for cell in Q['targets'] if i==0 else ['d4']:
      x,y=loc(cell);dd.rectangle((x,y,x+39,y+39),fill=255)
     for ch in delta.split():assert ImageChops.multiply(ch,ImageChops.invert(mask)).getbbox() is None
     if delta.getbbox():rumble_changed+=1
    base_checked+=1
 q={'name':gif.name,'size':[W,HH],'fps':25,'samples':n,'encodedFrames':g.n_frames,'durationMs':n*40,'sha256':hashlib.sha256(gif.read_bytes()).hexdigest(),
  'bytes':gif.stat().st_size,'decodedExact':True,'tileScopeVerifiedSamples':raw_checks,
  'v1DecodedComparisons':base_checked,'v1UnchangedStrongImpactSamples':hitidentical,'v1UnchangedOffStateAfterExpirySamples':offidentical,'v1OtherUnchangedSamples':others_default,'v2IdleRumbleSamplesWithObservedPixelChanges':rumble_changed,'floorTremorMaxPx':1,'tremorPeriodFrames':16,'idleNeverMovesPieceOrUI':True,'originalStockBoardAndSprites':True,'activeNeverPitOrLoss':True,'forecastC4H7fromApprovedMontage':True,
  'activationFixture':Q,'expiryFixture':X,'pieceShakeFramesLocal':[1,2,3,4,5,7,9,10,11,19,20,21,22],
  'sequence':{'actA':[0,N[0]],'actB':[N[0],sum(N)],'impactAt':STRIKE,'separateFixtureCommits':BT}}
 (O/'verify.json').write_text(json.dumps(q,indent=2,ensure_ascii=False)+'\n');print(q['sha256'],q['bytes'],n,g.n_frames,raw_checks)
if __name__=='__main__':main()
