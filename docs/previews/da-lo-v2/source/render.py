from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageChops
from stone import *
import hashlib,json,sys,subprocess
H=Path(__file__).resolve().parent;A=H/'assets';O=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else H.parent
O.mkdir(exist_ok=True,parents=True)
F=json.loads((H/'fixtures.json').read_text())
W,HH=360,596;BX=20;BY=108;T=40
START=56;LEN=(144,165);RUN=37
BG='#1e1719';PANEL='#302627';INK='#f7ede0';SUB='#cfbfb3';EDGE='#6c554e';GOLD='#f6cf91';STA='#edeebd';LOSS='#f8ae89'
ALL=[a+str(8-j) for j in range(8) for a in 'abcdefgh']
@lru_cache(None)
def font(px,b=False):return ImageFont.truetype(str(A/'fonts'/('NotoSans-Bold.ttf' if b else 'NotoSans-Regular.ttf')),px)
@lru_cache(None)
def asset(s):return Image.open(A/(s+'.png')).convert('RGBA')
def fit(im,a,x,y):im.alpha_composite(a,(round(x),round(y)))
def loc(q):return (BX+40*(ord(q[0])-97),BY+40*(8-int(q[1])))
def region(q):x,y=loc(q);return (x,y,x+40,y+40)
def base():
 i=Image.new('RGBA',(W,HH),BG);fit(i,asset('board/frame'),0,88);d=ImageDraw.Draw(i)
 for sq in ALL:
  x,y=loc(sq);j=(ord(sq[0])-97+8-int(sq[1]))%2;fit(i,asset('board/'+['light','dark'][j]),x,y)
  tone=('#272630','#eee4d0')[j]
  if sq[0]=='a':d.text((x+2,y+1),sq[1],font=font(8,True),fill=tone)
  if sq[1]=='1':d.text((x+32,y+26),sq[0],font=font(8,True),fill=tone)
 return i
BASE=base()
def lane_has(s,l):return s[1]==l[1] if l[0]=='row' else s[0]==l[1]
def spot(l,q):
 u=(q-l[3])/RUN
 if l[0]=='row':
  return (-18+396*u,loc('a'+l[1])[1]+21)
 return (loc(l[1]+'1')[0]+20,447-357*u)
def distance(l,s):
 x,y=loc(s)
 if l[0]=='row':
  return (x+20+18)*RUN/396
 return (447-(y+20))*RUN/357
def make_events(idx):
 q=F[idx];seen=dict(q['stunnedAtStart']);removed=set();events=[]
 hits=[(round(distance(l,s))+START+l[3],i,s) for i,l in enumerate(q['lanes']) for s in q['board'] if lane_has(s,l)]
 hits.sort()
 for f,j,s in hits:
  if s in removed:continue
  p=q['board'][s]
  assert not p.endswith('k'), 'King-case intentionally not modeled'
  if seen.get(s,0)>0:
   removed.add(s);events.append(dict(frame=f,lane=j,square=s,outcome='crush',piece=p,previousStun=seen[s]))
  else:
   seen[s]=3;events.append(dict(frame=f,lane=j,square=s,outcome='stun',piece=p,laterStun=3))
 return events
E=[make_events(i) for i in range(2)]
def state(i,n):
 q=F[i]; board=q['board'].copy();stun=q['stunnedAtStart'].copy();removed={}
 for e in E[i]:
  if e['frame']>n:break
  s=e['square']
  if e['outcome']=='stun':stun[s]=3
  else:board.pop(s);stun.pop(s,None);removed[s]=e
 return board,stun,removed
def rail(im,idx,n):
 for j,l in enumerate(F[idx]['lanes']):
  if n>=START+l[3]:continue
  k=1 if n<18 else 2 if n<37 else 3
  if l[0]=='row':xy=(BX,loc('a'+l[1])[1])
  else:xy=(loc(l[1]+'1')[0],BY)
  fit(im,track(n+j*7,l[0],k),*xy)
@lru_cache(None)
def stare(i,front):
 q=(i%50*2 + int(front))*6400
 with (H/'native-stun.raw').open('rb') as f:
  f.seek(q)
  return Image.frombytes('RGBA',(40,40),f.read(6400))
def badge_at(im,s,level):
 x,y=loc(s);l=Image.new('RGBA',(40,40));d=ImageDraw.Draw(l)
 d.rounded_rectangle((29,2,39,12),2,fill='#4a352b',outline=GOLD)
 d.text((34,2),str(level),font=font(7,True),fill='#fff2cc',anchor='ma')
 fit(im,l,x,y)
def paint(idx,n,plain=False):
 q=F[idx]; im=BASE.copy();b,st,removed=state(idx,n)
 ground=Image.new('RGBA',im.size);wake=Image.new('RGBA',im.size);upper=Image.new('RGBA',im.size)
 if not plain:
  rail(im,idx,n)
  for j,l in enumerate(q['lanes']):
   age=n-START-l[3]
   if age<0:continue
   vertical=l[0]=='file';xx,yy=spot(l,n-START)
   # Advance grain age by how long since that spot was reached, even when
   # the boulder has exited; only the wake is attached to moving rock.
   step=(357 if vertical else 396)/RUN
   advance=BY+320-yy if vertical else xx-BX
   if advance-10<(320+step*TRAVERSE_LIFE):
    x,y=(loc(l[1]+'1')[0],BY) if vertical else (BX,loc('a'+l[1])[1])
    floor=trail_floor(advance,step,vertical,j+idx*11)
    fit(ground,floor,x,y)
   if age>RUN:continue
   if vertical:
    fit(wake,trail_wake(age,True,j+idx*11),xx-20,yy-17)
   else:
    fit(wake,trail_wake(age,False,j+idx*11),xx-72,yy-20)
   sk=Image.new('RGBA',(40,20));d=ImageDraw.Draw(sk)
   d.ellipse((3,8,37,16),fill=c(SHADE,.57))
   d.ellipse((6,9,34,14),fill=c(SHADE,.75))
   fit(wake,sk,xx-20,yy-6)
   fit(upper,boulder((age*2*(1 if l[0]=='row' else -1))%70,j),xx-20,yy-23)
  mask0=Image.new('L',im.size);d=ImageDraw.Draw(mask0);d.rectangle((BX,BY,BX+319,BY+319),fill=255)
  for lay in [wake,upper]:lay.putalpha(ImageChops.multiply(mask0,lay.getchannel('A')))
  im.alpha_composite(ground)
  im.alpha_composite(wake)
  for s,lv in st.items():fit(im,stare(n,False),*loc(s))
 for s,k in b.items():
  x,y=loc(s);fit(im,asset('pieces/'+k),x,y)
 if not plain:
  for s,e in removed.items():
   f=n-e['frame'];x,y=loc(s)
   if f<CRUSH_LEN:fit(im,crush(asset('pieces/'+e['piece']),f),x,y)
  for e in E[idx]:
   if e['outcome']=='stun' and e['square'] in st and 0<=n-e['frame']<=14:
    fit(im,impact(n-e['frame'],.7),*loc(e['square']))
  for s,lv in st.items():
   fit(im,stare(n,True),*loc(s))
   badge_at(im,s,lv)
 im.alpha_composite(upper)
 return im,(b,st,removed)
def game_note(idx,n):
 if n<START:
  title=('DỰ BÁO','ĐƯỜNG LĂN RÕ DẦN','SẮP LĂN')[0 if n<18 else 1 if n<37 else 2]
  if not idx:return title,'Một tảng đá lăn ngang hàng 5, từ trái sang phải.','Mã F5 đang bị Choáng từ trước.','1 ĐƯỜNG'
  return title,'Đợt sau có hai đường: hàng 5 và cột E.','Thêm 1 đường vì đã có 1 chết do hố và 1 đá đè.','2 ĐƯỜNG'
 if not idx:
  f0,f1=(e['frame'] for e in E[0])
  if n<f0:return 'ĐÁ BẮT ĐẦU LĂN','Đá đi dọc theo đúng hàng được cảnh báo.','Hai Vua ở ngoài vùng trong ví dụ này.','HÀNG 5'
  if n<f1:return 'TƯỢNG C5 BỊ CHOÁNG 3 LƯỢT','Trúng lần đầu, Tượng vẫn ở C5.','Quân đã choáng sẵn không có cùng kết quả.','CHOÁNG 3'
  return 'MÃ F5 BỊ ĐÁ ĐÈ','Mã đã choáng trước khi bị trúng nên mất quân.','Tượng C5 giữ Choáng 3 lượt của phe mình.','MẤT MÃ'
 a=next(v['frame'] for v in E[1] if v['square']=='e5' and v['outcome']=='stun')
 b=next(v['frame'] for v in E[1] if v['square']=='e5' and v['outcome']=='crush')
 if n<a:return 'HAI ĐƯỜNG CÙNG MỘT ĐỢT','Một tảng lăn ngang và một tảng lăn lên dọc cột.','Xe E5 ban đầu chưa có Choáng.','CÙNG ĐỢT'
 if n<b:return 'XE E5 TRÚNG LẦN 1: CHOÁNG 3','Đá ngang chạm Xe trước; Xe vẫn nằm trên bàn.','Đá dọc tới sau trong cùng đợt, không thêm lượt.','CHOÁNG 3'
 return 'XE E5 TRÚNG LẦN 2: ĐÁ ĐÈ','Xe đã choáng khi đá dọc chạm, nên mất quân.','Các quân chỉ trúng một lần vẫn giữ Choáng 3.','MẤT XE'
def ui(im,idx,n):
 d=ImageDraw.Draw(im);label,text,note,card=game_note(idx,n)
 d.text((14,10),'WEIRDCHESS  /  MẪU KỸ NĂNG THỜI TIẾT',font=font(9,True),fill=SUB)
 d.text((345,10),f'0{idx+1} / 02',font=font(10,True),fill=GOLD,anchor='ra')
 d.text((13,25),'Đá Lở',font=font(26,True),fill=INK)
 d.rounded_rectangle((267,26,347,71),6,fill=PANEL,outline=EDGE)
 fit(im,IC,274,32);fit(im,asset('icons/disaster'),313,36)
 d.text((15,71),'Thiên Tai · Mẫu VFX 25 FPS',font=font(9),fill=SUB)
 d.text((345,73),('ĐỢT MỘT ĐƯỜNG','ĐỢT SAU · HAI ĐƯỜNG')[idx],font=font(8,True),fill=GOLD,anchor='ra')
 d.polygon([(20,456),(339,456),(349,466),(349,574),(339,584),(20,584),(12,576),(12,465)],fill=PANEL,outline=EDGE)
 d.text((23,466),label,font=font(11,True),fill=GOLD)
 d.rounded_rectangle((246,466,336,488),4,fill='#46342d',outline=EDGE)
 d.text((291,472),card,font=font(8,True),fill=INK,anchor='ma')
 d.line((23,500,336,500),fill=EDGE)
 d.text((23,510),text,font=font(9.6,True),fill=INK)
 d.text((23,534),note,font=font(9.1),fill=SUB)
 d.line((23,556,336,556),fill=EDGE)
 fit(im,MINI,23,562)
 d.text((43,563),('HÀNG 5 SANG PHẢI','HÀNG 5 SANG PHẢI  /  CỘT E LĂN LÊN')[idx],font=font(9,True),fill=SUB)
 d.text((336,563),'NHỊP BÁO HÌNH ẢNH' if n<START else 'MINH HỌA LUẬT',font=font(8,True),fill=GOLD,anchor='ra')
IC=icon(32);MINI=icon(16)
def main():
 subprocess.run(["node",str(H/"bake-stun.mjs")],check=True,cwd=H)
 I=[];scope=0
 for j,t in enumerate(LEN):
  for n in range(t):
   im,(b,st,removed)=paint(j,n);ui(im,j,n);I.append(im.convert('RGB'))
   # Forecast is lane-scoped. Dust may cross one adjoining edge during the impact (visual only).
   # Outside the board and aside from the explanatory HUD, all native border pixels remain unchanged.
   if n<START:
    nofx,unused=paint(j,n,True);mask=Image.new('L',(W,HH));d=ImageDraw.Draw(mask)
    for l in F[j]['lanes']:
     x,y=loc('a'+l[1]) if l[0]=='row' else loc(l[1]+'1')
     d.rectangle((BX,y,BX+319,y+39) if l[0]=='row' else (x,BY,x+39,BY+319),fill=255)
    for sq in st:
     x,y=loc(sq);d.rectangle((x,y,x+39,y+39),fill=255)
    diff=ImageChops.difference(im.convert('RGB').crop((20,108,340,428)),nofx.convert('RGB').crop((20,108,340,428)))
    c=mask.crop((20,108,340,428))
    for b0 in diff.split():assert ImageChops.multiply(b0,ImageChops.invert(c)).getbbox() is None
    scope+=1
   for sq,p in F[j]['board'].items():
    if not any(lane_has(sq,l) for l in F[j]['lanes']):
     assert b[sq]==p and sq not in removed and sq not in st
 assert [(e['square'],e['outcome']) for e in E[0]]==[('c5','stun'),('f5','crush')]
 mid=[e for e in E[1] if e['square']=='e5'];assert [e['outcome'] for e in mid]==['stun','crush']
 assert mid[1]['frame']-mid[0]['frame']>=11
 assert len(F[1]['lanes'])==1+(F[1]['historicalPit']+F[1]['historicalCrush'])//2
 for a in range(len(F)):
  assert all(not p.endswith('k') or all(not lane_has(s,l) for l in F[a]['lanes']) for s,p in F[a]['board'].items())
 proof=Image.new('RGB',(W*4,HH*2),BG)
 pf=[46,75,91,115,LEN[0]+43,LEN[0]+mid[0]['frame']+6,LEN[0]+mid[1]['frame']+8,LEN[0]+133]
 for i,j in enumerate(pf):proof.paste(I[j],((i%4)*W,(i//4)*HH))
 proof.save(O/'proof.png')
 strip=Image.new('RGB',(664,186),BG);d=ImageDraw.Draw(strip)
 for r,sq in enumerate(('f5','e5')):
  x,y=loc(sq);ph=E[0][1]['frame'] if not r else mid[0]['frame'];cl=E[0][1]['frame'] if not r else mid[1]['frame']
  fs=[42,ph-4,ph+1,cl+3,cl+7,cl+12,cl+22,cl+40]
  for j,f in enumerate(fs):
   u=fs[j]+(LEN[0] if r else 0);q=I[u].crop((x,y,x+40,y+40))
   strip.paste(q.resize((77,77),Image.Resampling.NEAREST),(j*83,r*93))
   d.text((j*83+2,r*93+79),f'{sq.upper()} {f/25:.2f}s',font=font(8,True),fill=SUB)
 strip.save(O/'crush-and-crossing-proof.png')
 pal=Image.new('P',(1,1));pal.putpalette((A/'v1.palette').read_bytes())
 E2=[x.quantize(palette=pal,dither=Image.Dither.NONE) for x in I]
 p=O/'WeirdChess-Da-Lo-V2.gif'
 E2[0].save(p,save_all=True,append_images=E2[1:],duration=40,loop=0,disposal=1,optimize=False)
 f=Image.open(p);q=0
 for j in range(f.n_frames):
  f.seek(j);dt=f.info['duration'];assert dt%40==0
  k=f.convert('RGB').tobytes()
  for a in range(dt//40):
   assert k==E2[q].convert('RGB').tobytes();q+=1
 assert q==sum(LEN)
 IC.save(O/'da-lo.png');MINI.save(O/'small-da-lo.png')
 verify={'name':p.name,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'size':[W,HH],'bytes':p.stat().st_size,'fps':25,'samples':q,'frames':f.n_frames,'durationMs':40*q,'decodedExact':True,
 'forecastLaneClippingSamplesVerified':scope,'noKingInteractionDeduced':True,'draftNotIntegrated':True,'allHits':E,'scenes':F,
 'recordedDeathsForFollowingWave':['1 historical pit','1 historical crush'],'fixedLaneCountInWave':True}
 (O/'verify.json').write_text(json.dumps(verify,indent=2,ensure_ascii=False)+'\n')
 print(p,verify['sha256'],verify['bytes'],q,f.n_frames,scope)
if __name__=='__main__':main()
