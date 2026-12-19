"""Regenerate Minimalist ceramic and inlaid frame (python -m pip install Pillow numpy).
Run: python web/scripts/skin-decor/minimalist_finish.py
"""
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
from base64 import b64encode
import math

DEST = Path(__file__).resolve().parents[2] / 'public/art/skins/minimalist'
S = 2
X = Y = 27
B = 432
R = D = 459
W = H = 486   # 27 / 486 * 360 == the existing 20 px border-image slice.

def p(a):return tuple(round(v*S) for v in a)
def polygon(d,pts,c):d.polygon([p(q) for q in pts],fill=c)
def path(d,pts,c,w=1):d.line([p(q) for q in pts],fill=c,width=max(1,round(w*S)),joint='curve')
def octagon(a,b,c,d,cuts):
    i,j,k,l=cuts
    return [(a+i,b),(c-j,b),(c,b+j),(c,d-k),(c-k,d),(a+l,d),(a,d-l),(a,b+i)]
def ring(d,inset,c,cuts):
    polygon(d,octagon(X-inset,Y-inset,R+inset,D+inset,cuts),c)
def rotate(cx,cy,angle,xy):
    x,y=xy; a=math.radians(angle);return (cx+x*math.cos(a)-y*math.sin(a),cy+y*math.cos(a)+x*math.sin(a))
def points(cx,cy,angle,pts):return [rotate(cx,cy,angle,k) for k in pts]
def cap(dx,dy,d,theta,c,linecol,length=29):
    local=[(0,0),(length,0),(length-3,3.2),(1.6,3.2),(-2,7),(-5,7)]
    polygon(d,points(dx,dy,theta,local),c)
    path(d,points(dx,dy,theta,[(0,.3),(length-.7,.3)]),linecol,.65)
def rail(d,cx,cy,rot,section='long'):
    w=63 if section=='long' else 33
    # Separate dark recess, bevel, and two thin, staggered optical tracks.
    polygon(d,points(cx,cy,rot,[(-2,-3),(w+3,-3),(w+7,1),(w+4,4),(-5,4),(-6,1)]),'#4a5b65')
    polygon(d,points(cx,cy,rot,[(0,-2),(w+1,-2),(w+4,.5),(w+2,2.5),(-3,2.5),(-3,.5)]),'#111923')
    for i in range(w//9):
        xx=i*9+1
        path(d,points(cx,cy,rot,[(xx,-.9),(xx+5,-.9)]),'#607d87',.8)
    path(d,points(cx,cy,rot,[(4,1.2),(w-4,1.2)]),'#2e454b',.60)
RAILS=[(R-93,Y-18.6,0,'long'),(X+93,D+18.6,180,'long'),(R+18.6,Y+40,90,'short'),(X-18.6,D-40,270,'short')]
def frame_canvas():
    im=Image.new('RGBA',p((W,H)))
    d=ImageDraw.Draw(im)
    ring(d,23,'#111921',(16,7,16,7))
    ring(d,21.4,'#6d7980',(15,6.5,15,6.5))
    ring(d,20.4,'#26343f',(14.5,5.8,14.5,5.8))
    # Beveled flanks in broad tonal planes, not a uniform stripe.
    polygon(d,[(X-20,Y-5),(X-6,Y-20),(R+9,Y-20),(R+4,Y-14),(X-4,Y-14),(X-14,Y-4),(X-14,D-42),(X-20,D-33)],'#415260')
    polygon(d,[(R+20,Y+12),(R+20,D+5),(R+5,D+20),(X-8,D+20),(X-3,D+14),(R+3,D+14),(R+14,D+3),(R+14,Y+20)],'#17232d')
    ring(d,14.2,'#09151e',(10.5,4.5,10.5,4.5))
    ring(d,12.8,'#293a45',(9.3,4.2,9.3,4.2))
    ring(d,4.1,'#111923',(1,1,1,1))
    ring(d,2.8,'#a08f72',(1,1,1,1))
    ring(d,1.35,'#303b3f',(0,0,0,0))
    # Opposed decorated lugs deliberately avoid a gaming-RGB loop.
    cap(X-19,Y+48,d,270,'#a58a62','#e7d6ad',30)
    cap(R+19,D-48,d,90,'#a58a62','#e7d6ad',30)
    cap(R-13,Y-19,d,180,'#74878e','#bccbd0',18)
    cap(X+13,D+19,d,0,'#74878e','#bccbd0',18)
    for cx,cy,rot,sz in RAILS:rail(d,cx,cy,rot,sz)
    # Chiseled side separators and small screws anchor the panel.
    for x,y,angle in [(X+112,Y-17,0),(R-112,D+17,180),(X-17,D-108,270),(R+17,Y+108,90)]:
        path(d,points(x,y,angle,[(0,-3),(4,3)]),'#78878a',1.1)
        path(d,points(x,y,angle,[(4,-3),(8,3)]),'#12212b',1)
    return im

def clamp(u):return max(0,min(1,u))
def mix(a,b,t):return a+(b-a)*t
def perimeter(z=13.8):
    a=octagon(X-z,Y-z,R+z,D+z,(11,6,11,6))
    out=[(0,a[0])]
    for u,v in zip(a,a[1:]+a[:1]):out.append((out[-1][0]+math.dist(u,v),v))
    return out
ROUTE=perimeter(); TOTAL=ROUTE[-1][0]
TRACE=[a for _,a in ROUTE]
def nearest(p0):
    best=(float('inf'),0)
    for (a,u),(b,v) in zip(ROUTE,ROUTE[1:]):
        dx,dy=v[0]-u[0],v[1]-u[1]
        t=clamp(((p0[0]-u[0])*dx+(p0[1]-u[1])*dy)/(dx*dx+dy*dy))
        q=(u[0]+dx*t,u[1]+dy*t)
        best=min(best,(math.dist(q,p0),mix(a,b,t)))
    return best[1]
SLOTS=[]
for cx,cy,rot,kind in RAILS:
    w=63 if kind=='long' else 33
    # Connect both ends of each existing panel to the continuous recessed electric rail.
    branch=[points(cx,cy,rot,[(-11,4.8),(-7,4.8),(-3,1.2),(0,1.2)]),
            points(cx,cy,rot,[(w-2,1.2),(w+1,1.2),(w+6,4.8),(w+10,4.8)])]
    SLOTS.append((cx,cy,rot,w,branch,nearest(branch[0][0])))
def make_frame():
    canvas=frame_canvas()
    etched=ImageDraw.Draw(canvas)
    path(etched,TRACE,'#51616a',4.2)
    path(etched,TRACE,'#0e1720',3.15)
    path(etched,TRACE,'#243843',1.15)
    for cx,cy,rot,w,branches,_ in SLOTS:
        for branch in branches:
            path(etched,branch,'#50626a',2.5)
            path(etched,branch,'#111e27',1.78)
    # The playing area is never part of the frame, even in the preview.
    etched.rectangle(p((X,Y,R-1/S,D-1/S)), fill=(0,0,0,0))
    canvas.resize((360,360),Image.Resampling.LANCZOS).save(DEST/'frame.png', optimize=True)

def svg_path(points):
    return 'M '+' L '.join(f'{x:.2f},{y:.2f}' for x,y in points)

def make_motion():
    texture=b64encode((DEST/'frame.png').read_bytes()).decode('ascii')
    trace=svg_path(TRACE[:-1])+' Z'
    parts=[
        '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360" viewBox="0 0 486 486">',
        '<!-- Generated by minimalist_finish.py. Decorative; no script or external resources. -->',
        f'<image href="data:image/png;base64,{texture}" width="486" height="486"/>',
    ]
    # Continuous strokes are no wider than their recessed channels.
    for tone, length, phase, width, opacity in [
        ('#62b8c8',110,0,2.1,.62),('#e0fcff',64,-21,1.15,.98),
        ('#ab7c48',68,415,1.8,.69),('#fff0bd',36,399,.95,.95),
    ]:
        parts.append(f'<path d="{trace}" pathLength="1000" fill="none" stroke="{tone}"'
                     f' stroke-width="{width}" opacity="{opacity}" stroke-dasharray="{length} {1000-length}">'
                     f'<animate attributeName="stroke-dashoffset" from="{phase}" to="{phase-1000}"'
                     ' dur="7.2s" repeatCount="indefinite"/></path>')
    # The moment the cyan lead reaches each branch, the associated panel lights.
    for cx,cy,rot,w,branches,offset in SLOTS:
        delay=offset/TOTAL*7.2
        lines=branches + [points(cx,cy,rot,[(x+1,-.85),(x+6,-.85)]) for x in range(0,w-7,9)]
        for i,line in enumerate(lines):
            phase=max(0,delay+.045*max(0,i-2))
            parts.append(f'<path d="{svg_path(line)}" fill="none" stroke="#ccf9ff" stroke-width="1.35" opacity="0">'
                         '<animate attributeName="opacity" values="0;.85;.62;0;0" keyTimes="0;.022;.063;.19;1"'
                         f' dur="7.2s" begin="{phase:.3f}s" repeatCount="indefinite"/></path>')
    parts.append('</svg>')
    (DEST/'fx/frame-inlaid.svg').write_text(chr(10).join(parts)+chr(10), encoding='utf-8')

def make_tiles():
    size=128
    rng=np.random.default_rng(2512)
    yy,xx=np.mgrid[:size,:size]+.5
    def field(n):
        image=Image.fromarray(rng.normal(0,1,(n,n)).astype(np.float32))
        a=np.asarray(image.resize((size,size),Image.Resampling.BICUBIC))
        return (a-a.mean())/a.std()
    for key,rgb in [('light',(212,202,185)),('dark',(102,128,150))]:
        y,x=(yy/size-.5),(xx/size-.5)
        light=1.8*field(5)+1.45*field(13)+1.45*field(24)+1.85*field(48)+2.5*field(92)-6*x-8*y
        left=np.minimum(yy,xx)*54/size
        right=np.minimum(size-yy,size-xx)*54/size
        light+=19*np.exp(-(left/.95)**2)-23*np.exp(-(right/1.15)**2)-4*np.exp(-(right/4.5)**2)
        for _ in range(22):
            u,v=rng.uniform(2,size-2,2)
            radius=rng.uniform(.57,1.30)
            fleck=np.exp(-.5*((xx-u)**2+(yy-v)**2)/radius**2)
            light-=fleck*rng.uniform(9,24)
            light+=np.roll(fleck,(2,1),(0,1))*4
        px=np.array(rgb)+light[...,None]*np.array([1,1,.9])
        Image.fromarray(px.round().clip(0,255).astype(np.uint8)).save(DEST/f'{key}.png',optimize=True)

def make_preview():
    board=Image.new('RGBA',(360,360))
    for row in range(8):
        for column in range(8):
            parity='light' if (row+column)%2==0 else 'dark'
            xy=(20+column*40,20+row*40)
            tile=Image.open(DEST/f'{parity}.png').resize((40,40),Image.Resampling.LANCZOS).convert('RGBA')
            board.alpha_composite(tile,xy)
            side='b' if row<4 else 'w'
            kind='rnbqkbnr'[column] if row in (0,7) else 'p' if row in (1,6) and column not in (3,4) else ''
            if kind:
                piece=Image.open(DEST/f'pieces/{side}{kind}.png').resize((40,40),Image.Resampling.LANCZOS).convert('RGBA')
                board.alpha_composite(piece,xy)
    board.alpha_composite(Image.open(DEST/'frame.png').convert('RGBA'))
    board.resize((180,180),Image.Resampling.LANCZOS).save(DEST/'preview.png',optimize=True)

if __name__=='__main__':
    make_tiles()
    make_frame()
    make_motion()
    make_preview()
