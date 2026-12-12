# Royal Crimson idle loops (8 frames at 6 fps), drawn from each piece's silhouette: a small gold glint walks the
# piece's upper outline, only on pixels outside the silhouette, at most 6 pixels a frame. The king: its crown gems
# twinkle in turn and a gold mote circles the crown.
from PIL import Image
S='/home/user/co-vua-online/web/public/art/skins/royal-crimson/pieces/'
R='/tmp/claude-0/s/940118750243/scratchpad/rc2'
GL,G,GD=(0xf4,0xd0,0x70,255),(0xd8,0xa8,0x38,255),(0x8a,0x60,0x18,255)
def mask(t):
    a=Image.open(S+'w'+t+'.png').convert('RGBA').getchannel('A').load()
    return lambda x,y: 0<=x<40 and 0<=y<40 and a[x,y]>0
def edge(m):
    return [(x,y) for y in range(40) for x in range(40) if not m(x,y) and any(m(x+i,y+j) for i in(-1,0,1) for j in(-1,0,1))]
def glint(fr,m,x,y,big):
    px=fr.load(); n=0
    for (dx,dy,c) in [(0,0,GL)]+([(1,0,G),(-1,0,G),(0,-1,G),(0,1,G)] if big else []):
        X,Y=x+dx,y+dy
        if 0<=X<40 and 0<=Y<40 and not m(X,Y): px[X,Y]=c; n+=1
    return n
out={}
for t in 'rnbq':
    m=mask(t); E=edge(m)
    top=min(y for x,y in E)
    # three anchors: upper left shoulder, the top, upper right shoulder
    left=min((p for p in E if p[1]<top+12), key=lambda p:p[0]); right=max((p for p in E if p[1]<top+12), key=lambda p:p[0])
    topp=min(E,key=lambda p:(p[1],abs(p[0]-20)))
    seq=[(left,0),(left,1),None,(topp,0),(topp,1),None,(right,1),(right,0)]
    frames=[]
    for s in seq:
        f=Image.new('RGBA',(40,40),(0,0,0,0)); n=0
        if s: (x,y),big=s; n=glint(f,m,x,y,big)
        assert n<=6; frames.append(f)
    out[t]=frames
# king
img=Image.open(S+'wk.png').convert('RGBA'); m=mask('k'); px=img.load()
gems=[(x,y) for y in range(16) for x in range(40) if px[x,y][3] and px[x,y][:3] in [(0xd2,0x3a,0x5a),(0xa8,0x2a,0x4a),(0xa0,0x26,0x46)]]
E=edge(m); top=min(y for x,y in E); crownE=sorted([p for p in E if p[1]<top+10], key=lambda p:p[0])
print('king gems',len(gems),'crown edge',len(crownE))
gx=sorted(set(gems), key=lambda p:p[0])
groups=[gx[i*len(gx)//3:(i+1)*len(gx)//3] for i in range(3)] if gx else [[],[],[]]
frames=[]
import math
for i in range(8):
    f=Image.new('RGBA',(40,40),(0,0,0,0)); q=f.load(); n=0
    g=groups[(i//2)%3] if i%2==0 else []
    for (x,y) in g[:3]: q[x,y]=GL; n+=1
    # a mote circling the crown (front half only outside the silhouette)
    a=i/8*2*math.pi; cx=20+round(math.cos(a)*13); cy=top+5+round(math.sin(a)*3)
    for (x,y,c) in [(cx,cy,GL),(cx-1 if math.sin(a)>0 else cx+1,cy,GD)]:
        if 0<=x<40 and 0<=y<40 and not m(x,y): q[x,y]=c; n+=1
    assert n<=6,n; frames.append(f)
out['k']=frames
for t,fr in out.items():
    s=Image.new('RGBA',(320,40),(0,0,0,0))
    for i,f in enumerate(fr): s.paste(f,(i*40,0))
    s.save(f'{R}/idle-{t}.png')
print('ok')
