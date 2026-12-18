"""Ground-anchored Băng Lạnh contact. All drawing stays in a 40×40 tile."""
from PIL import Image,ImageDraw
from functools import lru_cache
from math import sin,pi

def sm(a,b,z):
    n=max(0,min(1,(z-a)/(b-a)))
    return n*n*(3-2*n)

def c(h,a=1):
    return tuple(bytes.fromhex(h))+(max(0,min(255,round(255*a))),)

def unit_progress(t):
    # Graphical easing of the already accepted move, exactly the same 12-frame window.
    return (.06*sm(0,4,t)+.94*sm(3.4,12,t))

LEFT=[(3,34),(4,32),(4,28),(6,25),(7,27),(9,28),(10,31),(13,34),(11,37),(6,37)]
RIGHT=[(26,35),(29,33),(30,31),(31,27),(33,24),(34,27),(36,28),(36,30),(38,32),(37,36),(34,38),(29,38)]
NOSE=[(6,38),(9,35),(12,35),(14,31),(16,32),(18,34),(20,34),(22,32),(24,32),(26,35),(30,36),(33,38),(29,39),(12,39)]

def poly(d,p,fill,a):d.polygon(p,fill=c(fill,a))
def line(d,p,fill,a,w=1):d.line(p,fill=c(fill,a),width=w)
def point(d,p,fill,a):d.point(p,fill=c(fill,a))

@lru_cache(None)
def grip(f,build,release=-1):
    back=Image.new('RGBA',(40,40)); front=Image.new('RGBA',(40,40))
    b=ImageDraw.Draw(back); d=ImageDraw.Draw(front)
    power=sm(0,1,build)
    if power<=0:return back,front
    release_fade=1-sm(4,11,release) if release>=0 else 1
    alpha=power*release_fade
    if alpha>0:
        # Two uneven wedges embedded in the side of the floor, not walls.
        poly(b,LEFT,'276b89',.93*alpha);poly(b,RIGHT,'215d85',.94*alpha)
        poly(b,[(4,34),(6,25),(10,31),(10,35),(7,36)],'82d8ee',.94*alpha)
        poly(b,[(30,35),(33,24),(36,28),(36,34),(34,37)],'8bdfef',.91*alpha)
        poly(b,[(6,25),(7,27),(10,31),(7,30)],'e7fcff',.96*alpha)
        poly(b,[(33,24),(34,27),(36,28),(33,28)],'e6faff',.96*alpha)
        line(b,[(5,32),(7,30),(7,27)],'d5f7ff',.93*alpha);line(b,[(34,27),(34,32),(32,34)],'d9f7ff',.94*alpha)
        # Foreground never rises above the plinth base.
        poly(d,NOSE,'245774',.91*alpha)
        poly(d,[(9,38),(14,31),(17,34),(15,37),(12,38)],'90d9ee',.95*alpha)
        poly(d,[(14,31),(17,34),(17,36),(15,34)],'e9fcff',.98*alpha)
        poly(d,[(18,38),(22,32),(24,32),(26,36),(23,38)],'80d8ee',.94*alpha)
        poly(d,[(22,32),(24,32),(26,36),(23,35)],'d8f8ff',.96*alpha)
        line(d,[(5,36),(8,36),(10,34),(12,34)],'c2f2ff',.94*alpha)
        line(d,[(26,36),(30,36),(32,34),(35,34)],'d4f4ff',.96*alpha)
        line(d,[(3,37),(6,37),(9,38),(14,38),(16,39)],'70cfe5',.82*alpha)
        line(d,[(26,38),(30,38),(34,37),(37,36)],'7cdef1',.88*alpha)
        contrast=(.73+.27*sin(f*2*pi/37))*alpha
        for x,y in [(7,29),(13,35),(22,33),(34,30)]:
            point(d,(x,y),'f4fbff',contrast)
        # Low humid strands feather away into the tile. Anchored at the ground, not the body.
        for j in range(5):
            n=(f+j*9)%43/43
            a=sm(.03,.18,n)*(1-sm(.57,.97,n))*alpha
            if a<=.015:continue
            x=round((3 if j%2 else 33)+(1 if j%2 else -1)*(2+3*n))
            y=max(23,round(37-8*n-(j%3)))
            line(b,[(x-2,y+1),(x,y),(x+3,y)],'b6e9ff',.38*a)
            point(b,(x+3,y-1),'effaff',.52*a)
    if 0<=release<7:
        # Tension pulls the lugs toward the moving base but never leaves D4.
        end=min(36,16+round(80*unit_progress(release)))
        a=sm(0,2,release)*(1-sm(4,6,release))
        if a>0:
            line(d,[(7,35),(14,35),(17,33),(end,33)],'9edff1',a,2)
            line(d,[(16,38),(20,36),(end+1,36)],'e2fbff',.90*a)
    if 3<=release<13:
        # The snap throws small crystals back toward the origin, never along the rook.
        v=release-3
        for j,(x0,y0,dx,dy) in enumerate([(8,29,.5,-1.1),(16,31,.95,-1.8),(25,32,-.4,-1.4),(32,30,-.25,-.9),(21,35,-.55,-.7),(12,34,-.9,-.55)]):
            x=max(1,min(37,round(x0+dx*v)));y=max(23,min(38,round(y0+dy*v+.17*v*v)))
            a=(1-sm(3,10,v))*(.93-.07*j)
            if a>.05:
                poly(d,[(x,y-1),(x+2,y),(x+1,y+1),(x,y+1)],'a6e8fc',a)
                point(d,(x+1,y),'f3fbff',a)
    return back,front
