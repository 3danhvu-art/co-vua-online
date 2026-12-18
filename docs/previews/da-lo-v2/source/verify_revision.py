"""Compare the V2 review clip with original and prove all effect boundaries."""
from render import *
from sys import argv

def read_samples(p):
 i=Image.open(p)
 for k in range(i.n_frames):
  i.seek(k)
  d=i.info['duration']
  assert d%40==0
  rgb=i.convert('RGB')
  for _ in range(d//40):yield rgb

def inside_lanes(j):
 im=Image.new('L',(W,HH));d=ImageDraw.Draw(im)
 for l in F[j]['lanes']:
  x,y=loc('a'+l[1]) if l[0]=='row' else loc(l[1]+'1')
  d.rectangle((BX,y,BX+319,y+39) if l[0]=='row' else (x,BY,x+39,BY+319),fill=255)
 return im

def unchanged(a,b,keep):
 return all(not ImageChops.multiply(keep,c).getbbox() for c in ImageChops.difference(a,b).split())

def audit(out,v1):
 old=list(read_samples(v1)); new=list(read_samples(out/'WeirdChess-Da-Lo-V2.gif'))
 a=json.loads((v1.parent/'verify.json').read_text())
 b=json.loads((out/'verify.json').read_text())
 assert len(old)==len(new)==309 and a['allHits']==b['allHits'] and a['scenes']==b['scenes']
 for name in ['da-lo.png','small-da-lo.png']:
  assert (v1.parent/name).read_bytes()==(out/name).read_bytes()
 frame=Image.new('L',(W,HH),255);ImageDraw.Draw(frame).rectangle((BX,BY,BX+319,BY+319),fill=0)
 k=0
 for j,total in enumerate(LEN):
  outside=ImageChops.invert(inside_lanes(j))
  for n in range(total):
   assert unchanged(old[k],new[k],frame), (j,n,'board rim/HUD altered')
   native,unused=paint(j,n,True)
   pal=Image.new('P',(1,1));pal.putpalette((A/'v1.palette').read_bytes())
   native=native.convert('RGB').quantize(palette=pal,dither=Image.Dither.NONE).convert('RGB')
   assert unchanged(native,new[k],ImageChops.subtract(outside,frame)), (j,n,'outside lanes altered')
   k+=1
  assert paint(j,total-1)[0].tobytes()==paint(j,total-3)[0].tobytes() or any(paint(j,total-1)[1][1]), 'end must settle or retain native stun orbit'
  for sq in paint(j,total-1)[1][2]:
   xy=region(sq)
   assert paint(j,total-1)[0].crop(xy).tobytes()==BASE.crop(xy).tobytes(),(j,sq,'crushed square failed to reset')
 checks=0
 for fx in F:
  for l in fx['lanes']:
   for center in range(-40,1050,5):
    vert=l[0]=='file'
    p=trail_floor(center,(357 if vert else 396)/RUN,vert,0)
    if vert:p=p.transpose(Image.Transpose.ROTATE_270)
    bb=p.getbbox()
    assert bb is None or bb[2]-1<=center-10,(l,center,bb,'dust ahead of wake')
    checks+=1
 for p in ['bn','wr']:
  s=asset('pieces/'+p); h0=crush(s,0).getbbox()[3]-crush(s,0).getbbox()[1]
  h1=crush(s,6).getbbox()[3]-crush(s,6).getbbox()[1]
  assert h1<=h0//2 and crush(s,39).getbbox() is None
 report={'sourceV1Sha256':a['sha256'],'outputV2Sha256':b['sha256'],
 'outsideLanesMatchesNativeAndHUDMatchesV1Samples':k,'retainedContactFramesAndFixtures':True,
 'iconsByteIdentical':True,'groundBehindBoulderChecks':checks,
 'crushFootprintClearsAndRestoresSquare':True,'canonicalStunShared':True}
 (out/'revision-check.json').write_text(json.dumps(report,indent=2)+'\n')
 print(report)

if __name__=='__main__':
 audit(Path(argv[1]),Path(argv[2]))
