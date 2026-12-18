"""Compare approved-format V2 and V3 frames; the new effect is isolated to Cấm Chiếu's direct-check file."""
from pathlib import Path
from hashlib import sha256
from PIL import Image,ImageChops
import json,sys

root=Path(__file__).resolve().parent.parent
v2=Path(sys.argv[1]) if len(sys.argv)>1 else root.parent/'check-ban-card-v2-delivery'/'WeirdChess-The-Cam-Chieu-V2.gif'
v3=root/'WeirdChess-The-Cam-Chieu-V3.gif'

def load(p):
    img=Image.open(p)
    assert img.size==(360,688)
    frames=[]
    for i in range(img.n_frames):
        img.seek(i)
        assert img.info['duration']%40==0
        frames.extend([img.convert('RGB')]*(img.info['duration']//40))
    return frames

before,after=map(load,(v2,v3))
assert len(before)==len(after)==322
changed=[]
for i,(a,b) in enumerate(zip(before,after)):
    box=ImageChops.difference(a,b).getbbox()
    if box:
        # Native check outline at g8 plus art situated inside its margins.
        assert 178<=i<=206 and 260<=box[0]<box[2]<=300 and 111<=box[1]<box[3]<=387,(i,box)
        changed.append(i)
    # Preserve native 4px check outline, frame, boards outside the file and HUD.
    for rect in [(260,107,300,111),(260,143,300,147),(260,111,264,143),(296,111,300,143)]:
        assert a.crop(rect).tobytes()==b.crop(rect).tobytes(),(i,rect)
assert changed
info={'v2':sha256(v2.read_bytes()).hexdigest(),'v3':sha256(v3.read_bytes()).hexdigest(),
      'samples':322,'changedSamples':changed,'sameSamples':322-len(changed),
      'unchangedOutsideG2G8CorridorAndReaction':True,'originalKingCheckOutlineEveryFrame':True}
(root/'revision-check.json').write_text(json.dumps(info,indent=2)+'\n')
print(info)
