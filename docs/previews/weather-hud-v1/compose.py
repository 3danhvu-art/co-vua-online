"""Assemble browser captures at 25 FPS; cuts are separate real game checkpoints."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import json, sys
from PIL import Image, ImageDraw, ImageFont

cap=Path(sys.argv[1])
out=cap.parent
fonts=Path(__file__).resolve().parents[2]/'previews/da-lo-v2/source/assets/fonts'
if not fonts.exists():
    fonts=Path(__file__).resolve().parent.parent/'da-lo-v2/source/assets/fonts'
bg='#201b1f';ink='#fff4de';warm='#f6ae7b';muted='#d0bdaf'
def font(n,b=False):return ImageFont.truetype(str(fonts/f'NotoSans-{"Bold" if b else "Regular"}.ttf'),n)
stages=[
 ('forecast4', 33, 'Sắp xảy ra · 4 nước', 'Ô dự báo và thẻ kỹ năng đếm cùng một mốc.'),
 ('forecast1', 25, 'Sắp xảy ra · 1 nước', 'Cảnh báo mạnh hơn khi sắp tới lượt thật.'),
 ('activate', 38, 'Vừa kích hoạt · Thảm Lửa', 'Viền báo ngoài lưới; các ô vẫn chơi bình thường.'),
 ('active', 30, 'Đang tác động', 'Tải lại vẫn thấy số nước, không phát lại thông báo.'),
 ('instant', 38, 'Vừa kích hoạt · Đá Lửa', 'Tác động tức thì, không có đồng hồ duy trì riêng.'),
 ('expiry', 35, 'Hết hiệu lực', 'Ô Thảm Lửa và bộ đếm cùng biến mất.'),
]
def meta(tag):return json.loads((cap/f'{tag}.json').read_text())
def crop(im,m,top=0):
    x,y,w,h=[round(m[k]) for k in ('x','y','width','height')]
    return im.crop((x,y-top,x+w,y+h))
pmax=max(round(meta(t)['panel']['height']) for t,*_ in stages)
bmax=max(round(meta(t)['board']['height']) for t,*_ in stages)
W=360; H=82+(bmax+22)+9+pmax+55
stamps=[];frames=[]
for k,(tag,n,title,desc) in enumerate(stages):
    imgs=sorted(cap.glob(tag+'-*.png'))
    assert imgs
    rasters=[]
    for path in imgs:
        im=Image.open(path).convert('RGB')
        m=meta(tag)
        assert im.width==W and m['viewport']['width']==W
        ground=Image.new('RGB',(W,H),bg)
        d=ImageDraw.Draw(ground)
        d.text((13,10),'WEIRDCHESS  /  UI THỜI TIẾT V1',font=font(10,True),fill=warm)
        d.text((346,10),f'{k+1:02} / {len(stages):02}',font=font(10,True),fill=warm,anchor='ra')
        d.text((12,26),title,font=font(22,True),fill=ink)
        d.text((13,59),'Dung Nham · Bàn thật 360 px · 25 FPS',font=font(10),fill=muted)
        board=crop(im,m['board'],22)
        panel=crop(im,m['panel'])
        assert panel.width<=W and board.width<=W
        ground.paste(board,((W-board.width)//2,82))
        py=82+bmax+22+9
        ground.paste(panel,((W-panel.width)//2,py))
        d.line((13,H-41,347,H-41),fill='#654637')
        assert d.textlength(desc,font=font(10,True))<334
        d.text((13,H-33),desc,font=font(10,True),fill=ink)
        d.text((13,H-16),'Các mốc được cắt để xem; không thay nhịp của ván.',font=font(8),fill=muted)
        rasters.append(ground)
    stamps.append(rasters[-1])
    # Keep native frame-by-frame cue on entry; hold readable milestones.
    frames.extend([rasters[min(i,len(rasters)-1)] for i in range(n)])
contact=Image.new('RGB',(W*3,H*2),bg)
for idx,im in enumerate(stamps):contact.paste(im,((idx%3)*W,(idx//3)*H))
contact.save(out/'proof.png')
pal=contact.quantize(colors=256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
enc=[im.quantize(palette=pal,dither=Image.Dither.NONE) for im in frames]
path=out/'WeirdChess-UI-Thoi-Tiet-V1.gif'
enc[0].save(path,save_all=True,append_images=enc[1:],loop=0,duration=40,optimize=False,disposal=1)
im=Image.open(path); ds=[]; i=0
for j in range(im.n_frames):
    im.seek(j); dur=im.info['duration']; ds.append(dur)
    assert dur%40==0
    for pad in range(dur//40):
        assert im.convert('RGB').tobytes()==enc[i].convert('RGB').tobytes()
        i+=1
assert i==len(frames)
stats=dict(name=path.name,sha256=sha256(path.read_bytes()).hexdigest(),bytes=path.stat().st_size,
           size=im.size,fps=25,samples=i,encodedFrames=im.n_frames,milliseconds=sum(ds),
           durations=Counter(ds),proof='real /weird Chromium, seed and test fixture in web/e2e/weather-hud-fixture.ts')
(out/'verify.json').write_text(json.dumps(stats,indent=2)+'\n')
print(stats)
