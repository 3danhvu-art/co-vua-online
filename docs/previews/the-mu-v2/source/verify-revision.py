"""Verify approved V1 and revised V2 decoded GIFs differ only in counter presentation."""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw
import hashlib, json, sys
args = sys.argv[1:]
sys.argv = sys.argv[:1]
import render as g

def expand(path):
    out=[]
    with Image.open(path) as im:
        for k in range(im.n_frames):
            im.seek(k)
            assert im.info['duration'] % 40 == 0
            out.extend([im.convert('RGB')]*(im.info['duration']//40))
    return out

old=Path(args[0]); new=Path(args[1]); prior=expand(old); next_=expand(new)
assert len(prior)==len(next_)==g.N0+g.N1
board_changes=only_hud=still=0
for n,(p,q) in enumerate(zip(prior,next_)):
    scene,f=('main',n) if n<g.N0 else ('blocked',n-g.N0)
    _,sq,_,turn,m=g.frameset(scene,f)
    d=ImageChops.difference(p,q)
    if d.getbbox() is None:
        still+=1
    else:
        mask=Image.new('L',p.size,0); draw=ImageDraw.Draw(mask)
        if turn:
            x,y=g.point_motion(m[1],f) if m and m[0]=='br' else g.loc(sq)
            x,y=round(x),round(y)
            draw.rectangle((x+21,y,x+39,y+12),fill=255)
            draw.rectangle((x+33,y+32,x+39,y+39),fill=255)
        if scene=='main' and g.CAST<=f<78:
            draw.rectangle((84,494,340,506),fill=255)
        for channel in d.split():
            assert ImageChops.multiply(channel,ImageChops.invert(mask)).getbbox() is None, (scene,f,d.getbbox())
        if d.crop((0,92,360,452)).getbbox():
            board_changes+=1
        else:
            only_hud+=1
srcnew=new.parent
names=['the-mu-icon-32.png','the-mu-icon-nho-16.png','the-mu-card-preview.png']
assert all((old.parent/n).read_bytes()==(new.parent/n).read_bytes() for n in names)
result={'sourceV1Sha256':hashlib.sha256(old.read_bytes()).hexdigest(),
        'outputV2Sha256':hashlib.sha256(new.read_bytes()).hexdigest(),
        'sameTimeline40msSamples':len(prior),'allRgbRegionsChecked':len(prior),
        'identicalSamples':still,'boardCounterOnlySamples':board_changes,
        'captionOnlySamples':only_hud,'iconsAndCardByteIdentical':True}
(srcnew/'revision-check.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result))
# Contact sheet compares the identical board regions at native-to-2× nearest scale.
proof=Image.new('RGB',(620,205),'#171520'); p=ImageDraw.Draw(proof)
g.text(p,(12,8),'Thẻ Mù · Bộ đếm trước / sau',13,g.INK,True)
g.text(p,(12,55),'V1',11,g.INK,True);g.text(p,(12,137),'V2',11,g.INK,True)
views=[(69,'d7','4 lượt'), (100,'d6','3 lượt'), (186,'c3','2 lượt'), (220,'c3','1 lượt'),
       (169,'c3','HỤT · số ở bảng'),(320,'d4','DỪNG · số ở bảng')]
for j,(n,s,label) in enumerate(views):
    x,y=g.loc(s)
    for i,seq in enumerate((prior,next_)):
        crop=seq[n].crop((x,y,x+40,y+40)).resize((64,64),Image.Resampling.NEAREST)
        proof.paste(crop,(58+92*j,27+82*i))
    g.text(p,(58+92*j,181),label,9,g.INK,True)
proof.save(srcnew/'counter-comparison.png')
