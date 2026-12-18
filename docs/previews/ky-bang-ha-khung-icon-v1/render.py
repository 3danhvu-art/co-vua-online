from pathlib import Path
import sys,hashlib,json
from PIL import Image,ImageDraw,ImageChops
import snow_scene as snow
import stock as S
from icons import build_main,build_small
from ice_frame import rim,handoff,scale,col,sm
H=Path(__file__).resolve().parent;O=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else H.parent
W,H0=360,582;SIZE=(W,H0)
BG='#101a25'; WHITE='#eaf4fa'; ICE='#c7edf7'; MUTE='#aac0cc'; BORDER='#365970'; STEEL='#1a303e'
ASSET_MAIN=build_main(); ASSET_SMALL=build_small()
OLD_COL='#c5dbeb'
PART=[49,103,147,201,245]
CUE_SNOW=snow.TILES
CUE_CHILL=S.I['phase'][3]['tiles'][0]['squares']
def overlay(im,sky,level,f,t=-1,ends=17):
 q=rim(level,f,t)
 if t>=0:handoff(q,sky,t)
 if level>0 or 0<=t<ends:
  d=ImageDraw.Draw(q);a=1-sm(10,17,t) if t>=0 else 1
  d.polygon([(129,97),(135,91),(225,91),(231,97),(225,104),(135,104)],fill=col('193241',a*.97),outline=col('7eacbf',a*.98))
  d.line((137,103,222,103),fill=col('bae8ef',a*.82))
  d.text((180,91),'KỶ BĂNG HÀ',font=S.font(8,True),fill=col('ecfcff',a),anchor='ma')
  for j in range(3):
   x=139+(j if j%2==0 else 75)
   d.point((x,97),fill=col('e6f7fe',a))
 im.alpha_composite(q)
 return q

def sky_badge(im,which):
 d=ImageDraw.Draw(im)
 d.rounded_rectangle((277,32,345,68),radius=4,fill=STEEL,outline=BORDER)
 im.alpha_composite(S.art('icons/ice'),(280,37))
 if which=='snow':im.alpha_composite(ASSET_MAIN,(312,34))
 else:im.alpha_composite(S.art('icons/chill'),(316,38))
def header(im,which,intro=False):
 d=ImageDraw.Draw(im);d.rectangle((0,0,359,87),fill=BG)
 d.text((15,11),'WEIRDCHESS  /  UI THỜI TIẾT',font=S.font(9,True),fill=MUTE)
 d.text((14,26),'Kỷ Băng Hà' if intro else ('Mưa Tuyết' if which=='snow' else 'Băng Lạnh'),font=S.font(25,True),fill=WHITE)
 d.text((15,65),'ICON KỸ NĂNG & CẢNH BÁO TRÊN KHUNG' if intro else 'CẢNH BÁO VÀO KHUNG  ·  KHÔNG PHỦ BÀN',font=S.font(9.5,True),fill=ICE)
 d.line((15,82,345,82),fill=BORDER)
 sky_badge(im,which)
def cue_panel(im,which,phase,f):
 d=ImageDraw.Draw(im);d.rectangle((0,451,359,581),fill=BG)
 d.polygon([(17,456),(343,456),(350,463),(350,561),(342,568),(17,568),(10,561),(10,463)],fill='#152937',outline=BORDER)
 opt=which=='snow'
 names=['DỰ BÁO KỶ BĂNG HÀ','ĐANG TỚI GẦN','SẮP KÍCH HOẠT','KỸ NĂNG XUẤT HIỆN','HIỆU ỨNG TRÊN Ô']
 desc=['Viền băng nhẹ chạy trong rãnh khung.','Đường băng dài và sáng dần, bàn cờ vẫn rõ.','Ô mục tiêu có dấu riêng, khung không phủ quân.','Khung đưa mắt về các ô đã kích hoạt rồi tắt.','Tín hiệu toàn bàn đã tắt; hiệu ứng ở đúng các ô.']
 d.text((21,469),names[phase],font=S.font(13,True),fill=ICE)
 d.text((21,492),desc[phase],font=S.font(10.5),fill=WHITE)
 d.line((21,514,339,514),fill=BORDER)
 if opt:
  im.alpha_composite(ASSET_SMALL,(22,529))
 else:
  im.alpha_composite(S.art('icons/chill').resize((16,16),Image.Resampling.NEAREST),(22,529))
 d.text((43,531),'MƯA TUYẾT' if opt else 'BĂNG LẠNH',font=S.font(9,True),fill=WHITE)
 d.text((338,531),('B3 · D4 · F6' if opt else ' · '.join(q.upper() for q in CUE_CHILL)),font=S.font(9,True),fill=ICE,anchor='ra')
 d.text((21,550),'CÒN '+['8','4','1'][phase]+' LƯỢT CHUNG' if phase<3 else 'HIỆU ỨNG BÁM Ô',font=S.font(8,True),fill=MUTE)
 d.text((338,550),'MẪU VFX · 25 FPS',font=S.font(8,True),fill=MUTE,anchor='ra')
def intro_panel(im):
 d=ImageDraw.Draw(im)
 d.rectangle((0,449,359,581),fill=BG)
 for j,(name,key,note) in enumerate([('Tường Băng','wall','Khối tường'),('Băng Lạnh','chill','Tinh thể'),('Mưa Tuyết','snow','Mây + bông tuyết')]):
  x=13+j*113;w=109
  d.rounded_rectangle((x,455,x+w,565),radius=5,fill='#1b3344' if j==2 else '#172933',outline='#92c6d7' if j==2 else BORDER)
  d.text((x+8,463),name,font=S.font(10,True),fill=WHITE)
  pa=S.art('icons/'+key) if key!='snow' else ASSET_MAIN
  smol=pa.resize((16,16),Image.Resampling.NEAREST) if key!='snow' else ASSET_SMALL
  d.rounded_rectangle((x+8,480,x+43,517),radius=4,fill='#23384b')
  d.rounded_rectangle((x+51,487,x+76,513),radius=4,fill='#3b475a')
  im.alpha_composite(pa,(x+10+(32-pa.width)//2,482+(32-pa.height)//2))
  im.alpha_composite(smol,(x+56,492))
  d.text((x+8,526),note,font=S.font(8.5),fill=MUTE)
  d.text((x+8,545),('32 PX  /  16 PX' if key=='snow' else 'GỐC TRÒ CHƠI'),font=S.font(8,True),fill=ICE)
def draw(f):
 if f<PART[0]:
  im=snow.draw(0,False).convert('RGBA')
  q=overlay(im,CUE_SNOW,1,f)
  intro_panel(im);header(im,'snow',True)
  x,y=S.loc('d4')
  q=Image.new('RGBA',SIZE);d=ImageDraw.Draw(q);d.rounded_rectangle((x+22,y+1,x+39,y+18),radius=2,fill='#263746',outline='#9eb9cb')
  q.alpha_composite(ASSET_SMALL,(x+23,y+2));im.alpha_composite(q)
  return im.convert('RGB'),None
 if f<PART[2]:
  u=f-PART[0]; im=snow.draw(u,False).convert('RGBA');which='snow'; sq=CUE_SNOW
 else:
  u=f-PART[2];im=S.frame(u,return_pre=True).convert('RGBA');which='chill';sq=CUE_CHILL
 base=im.copy();phase=u//18 if u<54 else (3 if u<71 else 4)
 q=overlay(im,sq,u//18+1 if u<54 else (3 if u<71 else 0),f,-1 if u<54 else u-54)
 # prove the family cue never crosses into grid; local weather from the original shot untouched.
 diff=ImageChops.difference(im.crop((20,108,340,428)).convert('RGB'),base.crop((20,108,340,428)).convert('RGB'))
 assert not diff.getbbox(),f
 if u>=71:assert q.getbbox() is None
 header(im,which);cue_panel(im,which,phase,f)
 return im.convert('RGB'),{'phase':phase,'familyAlpha':q.getbbox() is not None,'skill':which}
def main():
 O.mkdir(parents=True,exist_ok=True)
 ASSET_MAIN.save(O/'Mua-Tuyet-Icon-32.png');ASSET_SMALL.save(O/'Mua-Tuyet-Icon-Nho-16.png')
 for i in [ASSET_MAIN,ASSET_SMALL]:
  assert i.mode=='RGBA' and 0 in i.getchannel('A').getextrema() and 255 in i.getchannel('A').getextrema()
 gallery=Image.new('RGB',(360,132),BG);intro_panel_top=Image.new('RGBA',SIZE,BG);intro_panel(intro_panel_top);gallery.paste(intro_panel_top.crop((0,449,360,581)).convert('RGB'));gallery.save(O/'icons-proof.png')
 orig=[draw(f) for f in range(PART[-1])];frames=[x for x,_ in orig]
 assert not orig[120][1]['familyAlpha'];assert not orig[218][1]['familyAlpha']
 path=O/'WeirdChess-Ky-Bang-Ha-Khung-Mua-Tuyet-Icon-V1.gif'
 n,dur=S.gif(frames,path)
 proof=Image.new('RGB',(360*3,582*3))
 for i,f in enumerate([15,56,84,102,111,128,168,207,227]):proof.paste(frames[f],(i%3*360,i//3*582))
 proof.save(O/'proof.png')
 m={'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'bytes':path.stat().st_size,'size':list(SIZE),'fps':25,'sampleMs':40,'samples':len(frames),'encoded':n,'durationMs':dur,'decodedExact':True,'originalTilesUnchangedByFrame':True,'familyCueGoneAfterActiveSample':17,'handOffActualSquares':{'snow':CUE_SNOW,'oldChill':CUE_CHILL},'independentSkillScenes':['Mưa Tuyết','Băng Lạnh'],'iconRgba':{'main':[32,32],'small':[16,16]},'illustrativeOnly':True}
 (O/'verify.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps(m,ensure_ascii=False))
if __name__=='__main__':main()
