import type { CardCode } from 'shared';
import type { CardCategory } from '../ui/game-data';

export interface ReviewCastArtConfig {
  layer: HTMLCanvasElement;
  face: HTMLElement;
  code: CardCode;
  category: CardCategory;
  source: DOMRectReadOnly;
  board: DOMRectReadOnly;
  /** null = no public handoff; [] = confirmed whole-board/area card. */
  targets: readonly DOMRectReadOnly[] | null;
  neutral: boolean;
  /** Action-scoped duration (relative to startAt); not an absolute timestamp. */
  impactMs: number;
  startAt?: number;
  cooling?: 'steam' | 'frost';
  fogEdge?: 'top' | 'bottom';
  motionAllowed?: () => boolean;
  interrupt?: () => void;
}

type P = readonly [number, number];
type Knot = readonly [number, number, number, number, number, number, number];
type Pose = readonly [number, number, number, number, number, number];
const ENTRY: Knot = [0, 125, 562, .61, .61, 0, 1];

// Normalized knots from the two approved reels. Transform only the disposable face.
// The stock board/piece effect follows its own projected event, not these artwork cues.
const POSES: Record<CardCode, readonly Knot[]> = {
  shiftTile: [ENTRY,[.10,124,566,.65,.61,-9,1],[.30,164,491,.94,.95,-12,1],[.53,180,500,1,1,-2,1],[.68,180,500,1.03,1.02,3,1],[.78,179,496,.90,.96,0,1],[.88,177,502,.42,.67,-4,0]],
  stun: [ENTRY,[.11,121,569,.66,.54,2,1],[.30,172,495,1,1.01,-9,1],[.47,180,497,.96,1.04,4,1],[.57,180,501,1.04,.94,-3,1],[.65,181,495,.97,1,1,1],[.79,180,499,.99,.98,0,.94],[.96,180,516,.80,.51,0,0]],
  revive: [ENTRY,[.16,136,536,.69,.74,-3,1],[.37,166,507,.98,1.02,5,1],[.53,179,492,1.04,1.04,3,1],[.71,179,495,.98,1,-2,1],[.90,178,514,.78,.78,1,.35],[1,179,532,.61,.62,2,0]],
  weaken: [ENTRY,[.12,126,562,.67,.57,0,1],[.33,177,500,1.02,1.05,0,1],[.47,177,500,1.02,1.04,0,1],[.62,177,500,1.09,.77,0,1],[.77,177,498,.99,.95,0,.90],[.91,177,514,1.03,.40,0,.25],[1,177,534,.84,.20,0,0]],
  expose: [ENTRY,[.14,129,558,.66,.61,-7,1],[.32,170,493,.70,1.03,-7,1],[.44,181,498,1.04,.98,1,1],[.70,182,496,1,.96,-2,1],[.85,180,512,.69,.82,4,.58],[.97,179,530,.21,.58,3,0]],
  cleanse: [ENTRY,[.16,130,558,.64,.64,5,1],[.36,175,503,.95,1.02,8,1],[.53,179,500,.98,1,-3,1],[.72,180,493,1.03,1.05,-6,1],[.90,177,508,.81,.81,6,.42],[1,176,534,.61,.55,7,0]],
  shorten: [ENTRY,[.15,130,560,.65,.60,7,1],[.32,172,493,.96,.97,-13,1],[.44,176,499,1,.99,-6,1],[.66,177,496,.97,.99,5,1],[.79,177,499,1.01,.94,-4,.96],[.94,173,527,.65,.40,-12,.18],[1,171,544,.42,.29,-17,0]],
  cool: [ENTRY,[.12,127,568,.62,.56,7,1],[.31,164,495,.90,1,13,1],[.52,178,492,1.05,1,-7,1],[.66,178,496,1.01,.98,2,1],[.80,177,492,.93,1.05,0,.93],[.97,176,514,.68,.55,-4,0]],
  breakTile: [ENTRY,[.14,123,566,.71,.57,-9,1],[.33,176,494,.86,1.03,-19,1],[.53,180,493,1.05,1.02,-12,1],[.64,180,512,1.05,.89,3,1],[.72,179,496,.97,1,-4,1],[.93,177,521,.69,.44,6,.09],[1,178,532,.54,.30,6,0]],
  reinforce: [ENTRY,[.17,129,537,.71,.71,-5,1],[.36,166,502,.89,.99,-3,1],[.52,177,497,1.02,1.03,0,1],[.73,180,494,1.04,1.07,1,1],[.85,179,503,.90,.82,0,.78],[.98,177,528,.62,.47,0,0]],
  fog: [ENTRY,[.17,131,542,.64,.72,9,1],[.36,167,503,1,.96,6,1],[.54,179,499,1.04,1.02,-3,1],[.72,180,492,1,1,-7,1],[.89,179,508,.86,.74,2,.40],[1,175,527,.57,.54,4,0]],
};
const PALETTE: Record<CardCode, readonly [string, string]> = {
  shiftTile: ['#63462e','#ffe4a3'], stun: ['#73392b','#fff0aa'], revive: ['#7e553c','#ffeccc'],
  weaken: ['#553567','#ca8bfb'], expose: ['#4f286a','#e1b4ff'], cleanse: ['#1f597b','#95e6ff'],
  shorten: ['#225945','#b0f5d2'], cool: ['#295a78','#c7f6ff'], breakTile: ['#683d35','#f9ca95'],
  reinforce: ['#28574a','#bcffe0'], fog: ['#677e88','#f2f1e6'],
};
const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v));
const lerp = (a: number, b: number, t: number) => a + (b-a)*t;
const smooth = (v: number) => { const t=clamp(v); return t*t*(3-2*t); };
const phase = (t: number, a: number, b: number) => smooth((t-a)/(b-a));
const fade = (t: number, a: number, b: number) => 1-phase(t,a,b);
const pair = [-1, 1] as const;
const center = (r: DOMRectReadOnly): P => [r.left+r.width/2, r.top+r.height/2];
const inViewport = (x: number, size: number, pad: number) => clamp(x,Math.min(size/2,pad),Math.max(size/2,size-pad));
function getPose(code: CardCode, t: number): Pose {
  const frames=POSES[code];
  for(let i=1;i<frames.length;i++){
    const a=frames[i-1]!, b=frames[i]!;
    if(t<=b[0]){
      const q=phase(t,a[0],b[0]);
      return [lerp(a[1],b[1],q),lerp(a[2],b[2],q),lerp(a[3],b[3],q),
        lerp(a[4],b[4],q),lerp(a[5],b[5],q),lerp(a[6],b[6],q)];
    }
  }
  const [,x,y,sx,sy,angle,alpha]=frames[frames.length-1]!;
  return [x,y,sx,sy,angle,alpha];
}
function path(ctx: CanvasRenderingContext2D, points: readonly P[]) {
  ctx.beginPath();
  let first=true;
  for(const [x,y] of points) {
    if(first) ctx.moveTo(Math.round(x),Math.round(y));
    else ctx.lineTo(Math.round(x),Math.round(y));
    first=false;
  }
}
function stroke(ctx: CanvasRenderingContext2D, points: readonly P[], ink: string, hi: string, a: number, w=2) {
  if(a<=0)return;
  ctx.save();
  path(ctx,points);
  ctx.lineJoin='bevel';
  ctx.globalAlpha=clamp(a*.90);
  ctx.strokeStyle=ink;ctx.lineWidth=w+3;ctx.stroke();
  ctx.globalAlpha=clamp(a);ctx.strokeStyle=hi;ctx.lineWidth=w;ctx.stroke();
  ctx.restore();
}
function fill(ctx: CanvasRenderingContext2D, pts: readonly P[], color: string, a: number) {
  if(a<=0)return;
  ctx.save(); path(ctx,pts);ctx.closePath();ctx.fillStyle=color;ctx.globalAlpha=clamp(a);ctx.fill();ctx.restore();
}
function dot(ctx: CanvasRenderingContext2D,x: number,y: number,size: number,color: string,a: number) {
  if(a<=0)return;
  ctx.save();ctx.globalAlpha=clamp(a);ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),size,size);ctx.restore();
}

/** Soft little wisps on card chrome or the board edge, not a second concealing overlay. */
function puff(ctx: CanvasRenderingContext2D,x: number,y: number,r: number,a: number, white='#f2f4ef') {
  if(a<=0 || r<.5)return;
  ctx.save();ctx.translate(x,y);ctx.scale(1,.58);
  const g=ctx.createRadialGradient(0,0,r*.12,0,0,r);
  g.addColorStop(0,white);g.addColorStop(.55,white);g.addColorStop(1,'transparent');
  ctx.fillStyle=g;ctx.globalAlpha=clamp(a);ctx.fillRect(-r,-r,2*r,2*r);
  ctx.restore();
}
function portrait(
  ctx: CanvasRenderingContext2D, code: CardCode,t: number,x: number,y: number,hx: number,hy: number,angle: number,a: number,
) {
  const birth=phase(t,.16,.37), decay=fade(t,.76,.96), opacity=birth*decay*a;
  if(opacity<=.015)return;
  const [ink,hi]=PALETTE[code];
  ctx.save();
  ctx.translate(x,y);
  if(code!=='weaken' && code!=='fog')ctx.rotate(angle*Math.PI/180);
  switch(code){
    case 'shiftTile': {
      const p=phase(t,.28,.72);
      for(const s of pair) {
        const u=s*(hx+1);
        const yy=s>0? hy-lerp(6,2*hy-5,p) : -hy+lerp(6,2*hy-5,p);
        stroke(ctx,[[u,clamp(yy-16,-hy+1,hy-1)],[u,clamp(yy+14,-hy+1,hy-1)]],ink,hi,opacity,2);
        if(t>.45&&t<.74) {
          const xx=u+s*9,yy=-17+phase(t,.45,.74)*21;
          stroke(ctx,[[xx-4,yy],[xx+4,yy]],ink,hi,.75*opacity,1);
          stroke(ctx,[[xx,yy-4],[xx,yy+4]],ink,'#fff3c9',.9*opacity,1);
        }
      }
      break;
    }
    case 'stun': {
      const r=hx+lerp(32,9,phase(t,.28,.56));
      for(const s of pair){
        const x=s*r;
        stroke(ctx,[[x+12*s,-21],[x-2*s,-21],[x-9*s,-14],[x-9*s,11],[x-2*s,19],[x+12*s,19]],ink,hi,opacity,4);
        if(t>.48 && t<.68)stroke(ctx,[[x+8*s,0],[x+20*s,-4]],ink,'#ffcd78',opacity,2);
      }
      break;
    }
    case 'revive': {
      const w=19*phase(t,.20,.53)*fade(t,.65,.92);
      for(const s of pair){
        const x=s*(hx+1), y=-11;
        const pts:P[]=[[x,y],[x+s*w,y-15],[x+s*(w+10),y-24],[x+s*(w+4),y-7],
          [x+s*(w+7),y-8],[x+s*(w-5),y+5],[x+s*7,y+15]];
        fill(ctx,pts,'#b68054',opacity*.82);
        stroke(ctx,pts.slice(0,4),ink,hi,opacity,2);
        for(let j=1;j<=3;j++)stroke(ctx,[[x+s*(w-j*3),y+j*5-12],[x+s*(6+j),y+j*6-8]],ink,hi,.49*opacity,1);
      }
      break;
    }
    case 'weaken': {
      const r=hy+lerp(16,8,phase(t,.47,.72));
      for(const s of pair){
        const yy=s*r;
        stroke(ctx,[[-hx-13,yy],[-hx-5,yy-s*4],[hx+5,yy-s*4],[hx+13,yy]],ink,hi,opacity,3);
        for(const x of [-15,0,15])stroke(ctx,[[x-3,yy+4*s],[x,yy+1*s],[x+3,yy+4*s]],ink,'#f1c9ff',opacity*.84,2);
      }
      break;
    }
    case 'expose': {
      const gap=hx+lerp(-7,9,phase(t,.30,.56)*(.65+.35*fade(t,.75,.91)));
      for(const s of pair){
        const x=s*gap;
        stroke(ctx,[[x+s*7,-29],[x,-23],[x,25],[x+s*7,31]],ink,hi,opacity,2);
        dot(ctx,x+s*3,3,2,'#fdf1ff',opacity);
      }
      break;
    }
    case 'cleanse': {
      const xx=lerp(-hx-6,hx+5,phase(t,.29,.76));
      for(let j=0;j<5;j++){
        const z=xx+j*3, y=-hy+4+j*5;
        stroke(ctx,[[z,y],[z-8,y+6]],ink,hi,opacity*(.53+.07*j),2);
      }
      stroke(ctx,[[xx,hy-10],[xx+10,hy-18]],ink,'#e2fbff',opacity*.71,2);
      break;
    }
    case 'shorten': {
      const step=Math.min(3,Math.floor(phase(t,.22,.73)*4));
      for(let j=0;j<4;j++){
        const x=-hx-4-2*j,y=-25+17*j;
        stroke(ctx,[[x-6,y-3],[x,y-3],[x,y+4]],ink,hi,opacity*(j<=step?.95:.32),j===step?3:1);
      }
      stroke(ctx,[[-15-step*3,hy+7],[15+step*3,hy+7]],ink,hi,opacity*.85,2);
      break;
    }
    case 'cool': {
      const q=phase(t,.18,.48), theta=q*Math.PI*.82;
      for(const s of pair){
        const x=s*(hx+8), r=15+5*q;
        stroke(ctx,[[x,5],[x+s*Math.cos(theta)*r,5-Math.sin(theta)*r]],ink,hi,opacity,3);
        for(let j=0;j<3;j++){
          const h=2+Math.sin(theta+j*.52)*7, end=x+s*(12+j*7), yy=-5+j*8;
          stroke(ctx,[[x+s*2,yy],[end,yy+h],[end+s*4,yy+h-2]],ink,hi,opacity*(.85-.17*j),2);
        }
      }
      break;
    }
    case 'breakTile': {
      const yy=hy+7;
      stroke(ctx,[[-32,yy-24],[-20,yy-14],[-8,yy-14],[7,yy-5],[22,yy-5],[29,yy+2]],ink,hi,opacity,4);
      const q=phase(t,.45,.74);
      for(const [x,y] of [[-25,-15],[-10,-13],[7,-10],[20,0],[32,6]] as const)
        dot(ctx,x*q,yy+y*q,2,hi,opacity*.8*q);
      break;
    }
    case 'reinforce': {
      const q=phase(t,.25,.50), h=hy-7;
      for(const s of pair){
        const x=s*(hx+4), v=s*(9+7*q);
        stroke(ctx,[[x,-h],[x+s*6,-h+5],[x+v,-h+18],[x+v,h-12],[x+s*7,h-3],[x,h]],
          ink,hi,opacity,3);
        dot(ctx,x+v-s*2,1,4,'#deffee',opacity*.95);
      }
      stroke(ctx,[[-24,hy+3],[-14,hy+9],[14,hy+9],[24,hy+3]],ink,hi,opacity*.84,2);
      break;
    }
    case 'fog': {
      const q=phase(t,.18,.67);
      for(const s of pair){
        const u=s*(hx+8+8*q),y=23-38*q;
        puff(ctx,u,y,14+12*q,opacity*.48);
        puff(ctx,u+s*9,y+16,9+7*q,opacity*.41,'#c4d2d6');
        puff(ctx,s*(hx+4),y-11,6+5*q,opacity*.35);
      }
      break;
    }
  }
  ctx.restore();
}

function clip(ctx: CanvasRenderingContext2D,r: DOMRectReadOnly) {
  ctx.beginPath();ctx.rect(r.left,r.top,r.width,r.height);ctx.clip();
}
function accent(
  ctx: CanvasRenderingContext2D, code: CardCode, t: number,r: DOMRectReadOnly,
  index: number, cooling: ReviewCastArtConfig['cooling'],
) {
  const [ink,hi]=PALETTE[code];
  const q=phase(t,0,220);
  const a=(.71+.29*q)*fade(t,260,450);
  if(a<=0 || !r.width || !r.height)return;
  ctx.save();
  if(code==='shiftTile'||code==='breakTile'||code==='shorten')clip(ctx,r);
  ctx.translate(r.left,r.top);
  ctx.scale(r.width/40,r.height/40);
  switch(code) {
    case 'shiftTile': {
      const p=phase(t,0,115), l=5+8*p, k=5-3*p;
      for(const [x,y,s,v] of [[k,k,1,1],[40-k,k,-1,1],[k,40-k,1,-1],[40-k,40-k,-1,-1]] as const)
        stroke(ctx,[[x+s*l,y],[x,y],[x,y+v*l]],'#203d59',t<124?hi:'#a6e9ff',a,2);
      for(const s of pair) {
        const x=20+s*(17-10*p);
        stroke(ctx,[[x,34],[x-s*4,34],[x-s*7,31]],'#273f57','#d2f4ff',a*.94,2);
        dot(ctx,x,30,2,t<119?'#fff2c2':'#e7f9ff',a);
      }
      break;
    }
    case 'stun': {
      const drop=phase(t,0,155), wave=phase(t,115,290);
      for(const s of pair){
        const x=20+s*(25-11*drop), y=-22+31*drop;
        stroke(ctx,[[x+s*8,y-11],[x+s*4,y-6],[x+s*4,y-2],[x,y+1],[x,y+8],[x-s*5,y+13]],ink,hi,a,3);
        const aa=a*phase(t,85,144),u=20+s*(8+20*wave);
        stroke(ctx,[[20+s*10,36],[u-s*8,36],[u-s*3,32],[u,32]],ink,'#ffcc6b',aa,3);
        for(let j=0;j<3;j++)dot(ctx,u+s*(3+(2+j)*wave),32-j*3,2,'#fff3c7',aa*(.85-j*.12));
      }
      break;
    }
    case 'revive': {
      const q=phase(t,0,310);
      for(const s of pair){
        const x=20+s*(26-8*q),y=-17+40*q;
        const w:P[]=[[x,y],[x+s*6,y-5],[x+s*16,y-6],[x+s*13,y+1],[x+s*18,y-1],
          [x+s*13,y+5],[x+s*15,y+5],[x+s*8,y+10],[x,y+12],[x-s*4,y+10]];
        fill(ctx,w,'#ad794c',a*.82);
        stroke(ctx,w.slice(0,4),ink,hi,a,2);
        stroke(ctx,w.slice(4),ink,'#dfb782',a*.92,2);
        const x2=20+s*(21-8*phase(t,205,375));
        stroke(ctx,[[x2+s*7,28],[x2+s*3,31],[x2+s*3,35],[x2,35]],
          ink,'#fff0c7',a*phase(t,170,228),2);
      }
      break;
    }
    case 'expose': {
      const q=phase(t,0,170), gap=4+13*q;
      for(const s of pair){
        const x=20+s*gap, y=2+(index%2)*4;
        const end=y+10+14*q;
        stroke(ctx,[[x+s*5,y],[x,y],[x,y+4],[x,end],[x+s*5,end]],ink,hi,a,2);
        stroke(ctx,[[x+s*4,30+2*q],[x,34+2*q],[x-s*5,34+2*q]],ink,'#fae1ff',a,2);
      }
      const n=index%2===0?1:-1, x=20+n*(1-q)*19;
      stroke(ctx,[[x-8,-4],[x-3,-5],[x+3,-5],[x+8,-4]],ink,'#ead0ff',a,2);
      dot(ctx,x-1,-8,3,'#fff4ff',a*phase(t,20,80)*fade(t,200,270));
      break;
    }
    case 'cleanse': {
      const q=phase(t,0,255);
      for(const s of pair) {
        const x=20+s*(20-7*q),y=3+19*q;
        const pts:P[]=[[x+s*10,y-17],[x+s*7,y-12],[x+s*4,y-9],[x,y-2],[x-s*3,y+4],[x-s*3,y+9],[x-s*6,y+13]];
        stroke(ctx,pts,ink,hi,a,3);
        stroke(ctx,pts.slice(2,6),'#2c83a3','#defbff',a*.88,2);
        for(let i=0;i<3;i++)dot(ctx,x+s*(10+i*4),y-10+i*6,2,'#b5eeff',a*(.75-.14*i));
      }
      break;
    }
    case 'shorten': {
      // Only projected members of the affected weather group are provided.
      // A gap between those cells is never filled with a ray.
      const local=t-Math.min(index,3)*42;
      if(local<0)break;
      const h=5+29*phase(local,0,245);
      for(const s of pair){
        const x=s<0?4:36,b=-s;
        stroke(ctx,[[x+b*9,4],[x,4],[x,4+h]],ink,hi,a,3);
        stroke(ctx,[[x-b*3,h-6],[x,h-3],[x+b*5,h-3],[x+b*8,h-8]],ink,'#e3ffed',a*.90,2);
        if(h>23)stroke(ctx,[[x,18],[x+b*5,18],[x+b*8,15]],ink,'#8ee4c2',a*.77,2);
      }
      break;
    }
    case 'cool': {
      if(!cooling)break; // branch is provided only for a verified projected outcome
      if(cooling==='steam'){
        const p=phase(t,0,330);
        for(const s of pair){
          const x=20+s*(14+7*p),y=35-38*p;
          puff(ctx,x,y,5+5*p,a*.72);
          puff(ctx,x+s*4,y+4,3+4*p,a*.46,'#cadee4');
          for(let j=0;j<3;j++)dot(ctx,x+s*(3+j*2),y-4-j*3,1,'#f8f4ec',a*(.76-j*.12));
        }
      } else {
        const p=phase(t,12,228);
        for(const s of pair){
          const x=20+s*(13+6*p),y=36;
          stroke(ctx,[[x+s*6,y],[x,y],[x,y-3],[x-s*5,y-7],[x-s*5,y-18*p]],ink,hi,a,3);
          for(let j=0;j<3;j++)dot(ctx,x+s*(5+j*3),y-8-j*(3+6*p),2,'#b0eefe',a*(.78-.16*j));
        }
      }
      break;
    }
    case 'breakTile': {
      const paths:readonly (readonly P[])[]=[[[7,7],[10,14],[15,15],[20,23]],[[34,8],[27,14],[28,18],[20,23]],[[9,32],[13,27],[20,23]]];
      for(const [i,line] of paths.entries()){
        const h=phase(t,i*58,i*58+87);
        if(h>0)stroke(ctx,line.slice(0,Math.max(2,Math.round(line.length*h))),ink,hi,a*h,2);
      }
      if(t>148){
        const h=phase(t,148,315);
        for(const [x,y] of [[13,11],[25,14],[31,19],[17,30],[10,24]] as const)
          dot(ctx,20+(x-20)*(1-.51*h),21+(y-21)*(1-.56*h),2,'#e6b185',a);
      }
      break;
    }
    case 'reinforce': {
      const p=phase(t,0,256);
      for(const s of pair){
        const x=20+s*(20-5*p), y=15+17*p;
        stroke(ctx,[[x+s*4,y-16],[x,y-11],[x,y-3],[x-s*4,y+2],[x-s*9,y+2]],ink,hi,a,3);
        dot(ctx,x+s*3,y-20,2,hi,a*.73*phase(t,55,110));
      }
      dot(ctx,20,38,2,'#e1fff2',a);
      break;
    }
  }
  ctx.restore();
}
function area(
  ctx: CanvasRenderingContext2D, code: CardCode, t: number, board: DOMRectReadOnly,
  edge: ReviewCastArtConfig['fogEdge'],
) {
  const [ink,hi]=PALETTE[code];
  const p=phase(t,0,285), a=(.70+.30*p)*fade(t,265,485);
  if(a<=0)return;
  if(code==='weaken'){
    // Board seams only, no implied piece or square target.
    ctx.save();clip(ctx,board);ctx.translate(board.left,board.top);ctx.scale(board.width/320,board.height/320);
    const span=14+145*p;
    for(const side of pair)for(const y of [120,200]){
      const x=160+side*span,z=y===120?1:-1;
      stroke(ctx,[[160+side*4,y],[x-side*17,y],[x-side*10,y+z*3],[x-side*5,y+z*3],[x,y]],ink,hi,a,3);
      if(span>35)for(const f of [.39,.65,.85])dot(ctx,160+side*span*f,y+z*4,2,'#e6bbff',a*.7);
    }
    ctx.restore();
  }else if(code==='fog'&&edge){
    ctx.save();clip(ctx,board);
    const flip=edge==='bottom'?-1:1, y=edge==='bottom'?board.bottom:board.top, unit=board.width/320;
    const rinsed=(t:number)=>phase(t,0,400);
    for(let j=0;j<7;j++){
      const x=board.left+(j+.4)*board.width/7;
      const q=rinsed(t-j*8);
      const l=y+flip*(lerp(5,58,q)+((j*7)%17)*unit);
      puff(ctx,x+Math.sin(j*3.1)*7*unit,l,(19+17*q)*unit,a*(.22+(j%3)*.035),hi);
      puff(ctx,x+11*unit,l+flip*13*unit,(12+12*q)*unit,a*.22,'#f9f6ef');
    }
    ctx.restore();
  }
}
function strike(ctx: CanvasRenderingContext2D, x: number,y: number, r: DOMRectReadOnly, p: number) {
  const [cx,cy]=center(r);
  const bendX=lerp(x,cx,.60)+Math.min(35,r.width*.8);
  const bendY=lerp(y,cy,.51);
  function point(q:number):P {const w=1-q;return [w*w*x+2*w*q*bendX+q*q*cx,w*w*y+2*w*q*bendY+q*q*cy];}
  const a=point(p), b=point(Math.max(0,p-.18));
  const hyp=Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]));
  const u=-(a[1]-b[1])*4/hyp,v=(a[0]-b[0])*4/hyp;
  fill(ctx,[b,[a[0]+u,a[1]+v],a,[a[0]-u,a[1]-v]],'#c48a4d',.86);
  stroke(ctx,[b,a],'#80513f','#fff0bb',1,2);
}
export const REVIEW_CAST_TAIL_MS = 510;
export function launchReviewArt(config: ReviewCastArtConfig): { stop(): void } {
  const {layer,face,source,board,code,targets,neutral,cooling,fogEdge}=config;
  const ctx=layer.getContext('2d');
  if(!ctx)return {stop(){ face.style.opacity='0'; }};
  const viewportW=Math.max(1,window.innerWidth),viewportH=Math.max(1,window.innerHeight);
  // Pixel resolution is native CSS coordinates: no antialiased DPR-dependent bitmap scales.
  Object.assign(layer.style,{left:'0px',top:'0px',width:viewportW+'px',height:viewportH+'px',pointerEvents:'none'});
  layer.width=viewportW;layer.height=viewportH;
  const startAt=config.startAt??performance.now(), impact=Math.max(1,config.impactMs);
  const tail=neutral||targets===null?0:REVIEW_CAST_TAIL_MS;
  const [fromX,fromY]=center(source),[boardX]=center(board);
  const bodyScale=clamp(board.width/320,.65,1.21);
  const displayW=Math.min(92*bodyScale,viewportW*.36), displayH=Math.min(130*bodyScale,viewportH*.29);
  const goalX=inViewport(boardX,viewportW,displayW*.6);
  const goalY=inViewport(Math.min(fromY-22*bodyScale,board.bottom+66*bodyScale),viewportH,displayH*.58);
  let raf=0,stopped=false;
  const stop=()=>{
    if(stopped)return;
    stopped=true;
    cancelAnimationFrame(raf);
    ctx.clearRect(0,0,layer.width,layer.height);
    face.style.opacity='0';face.style.transform='';
  };
  function tick(now:number) {
    if(stopped)return;
    if(config.motionAllowed&&!config.motionAllowed()){stop();config.interrupt?.();return;}
    if(!layer.isConnected||!face.isConnected){stop();return;}
    if(window.innerWidth!==viewportW||window.innerHeight!==viewportH){stop();return;}
    const elapsed=Math.max(0,now-startAt);
    if(elapsed>=impact+tail){stop();return;}
    ctx!.clearRect(0,0,layer.width,layer.height);
    const t=clamp(elapsed/impact);
    if(t<1){
      if(neutral || targets===null) {
        const q=phase(t,0,.38), a=fade(t,.51,.87);
        face.style.transform=`translateY(${Math.round(-13*bodyScale*q)}px) scale(${1+.11*q})`;
        face.style.opacity=String(a);
      }else{
        const [x,y,sx,sy,angle,alpha]=getPose(code,t);
        const xx=lerp(fromX,goalX,(x-125)/55), yy=lerp(fromY,goalY,(562-y)/65);
        const w=source.width+(sx-.61)*displayW, h=source.height+(sy-.61)*displayH;
        const a=alpha*fade(t,.96,1);
        face.style.transform=`translate3d(${xx-fromX}px,${yy-fromY}px,0px) rotate(${angle}deg) scale(${Math.max(.10,w/Math.max(1,source.width))},${Math.max(.10,h/Math.max(1,source.height))})`;
        face.style.opacity=String(a);
        portrait(ctx!,code,t,xx,yy,w/2,h/2,angle,a);
        const dest=targets.at(-1);
        if(code==='shiftTile'&&dest&&t>=.77)strike(ctx!,goalX,goalY-displayH*.29,dest,phase(t,.77,1));
      }
    } else {
      face.style.opacity='0';
      if(!neutral && targets){
        const dt=elapsed-impact;
        ctx!.save();clip(ctx!,board);
        if(!targets.length)area(ctx!,code,dt,board,fogEdge);
        else {
          const seats=code==='shiftTile'?targets.slice(-1):targets;
          for(const [i,r] of seats.entries())accent(ctx!,code,dt,r,i,cooling);
        }
        ctx!.restore();
      }
    }
    raf=requestAnimationFrame(tick);
  }
  // Exact zero-pose on the captured slot before the first paint.
  face.style.transform='translate3d(0px,0px,0px) scale(1)';
  face.style.opacity='1';
  tick(startAt);
  return {stop};
}
