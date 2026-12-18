// Unit-only visual prototype. Travel is mint and quiet; one-cell hit is gold.
// Neither branch determines move/capture legality. Anchor on the presentation's
// moving sprite (travel) or accepted impact square (hit). No hidden targets.
import {clamp, smooth, rng, TAU, ramp} from '../../core/index.js';
const mint=ramp(['#174846','#38776b','#5ab096','#9af5cc','#dcffe9']);
const gold=ramp(['#633c31','#a66b44','#f1aa56','#ffe2a1','#fff7d6']);
export const meta={name:'Scout: trace or near hit',desc:'Mint slipstream or local amber plus strike',tags:['weirdchess','scout','one-shot'],size:[124,124],origin:[62,82],duration:.72,loop:false,fps:25,bg:'ground',options:{kind:'travel',dx:1,dy:-1,seed:1}};
const B=(p,x,y,c,a)=>p.blend(Math.round(x),Math.round(y),c,clamp(a));
function seg(p,x,y,x2,y2,c,a) {
 const n=Math.max(1,Math.round(Math.hypot(x2-x,y2-y)));
 for(let j=0;j<=n;j++)B(p,x+(x2-x)*j/n,y+(y2-y)*j/n,c,a);
}
function travel(p,t,o){
 const v=Math.hypot(o.dx??1,o.dy??-1)||1,
 ux=(o.dx??1)/v,uy=(o.dy??-1)/v,nx=-uy,ny=ux,
 k=smooth(0,.09,t)*(1-smooth(.38,.69,t));
 if(k<.018)return;
 const grow=smooth(.03,.32,t);
 for(let i=0;i<5;i++){
   const off=(i-2)*3.8, len=(10+26*grow)*(1-Math.abs(i-2)*.11);
   const x=-ux*(3+i%2*4)+nx*off,y=-12-uy*(3+i%2*4)+ny*off;
   for(let j=0;j<len;j++){
     if(i!==2&&j%8>4)continue;
     B(p,x-ux*j,y-uy*j,mint[i===2?3:i%2+1],k*(1-j/len)*(.93+i%2*.06));
   }
 }
 for(let i=0;i<3;i++){
   const f=(t*3+i/3)%1,l=13+23*f;
   const x=-ux*l,y=-12-uy*l, a=k*(1-f)*.88;
   seg(p,x+nx*4-ux*3,y+ny*4-uy*3,x,y,mint[4],a);
   seg(p,x-nx*4-ux*3,y-ny*4-uy*3,x,y,mint[3],a);
 }
}
function hit(p,t,o){
 const cy=-17,u=smooth(0,.27,t),a=1-smooth(.1,.44,t),r=8+10*u;
 const hot=1-smooth(.04,.17,t);
 if(hot>.06) {p.glow(0,cy,17,gold[2],.35*hot);p.glow(0,cy,9,gold[3],.35*hot);}
 if(a>.02)for(let i=0;i<4;i++){
   const q=i*TAU/4, x=Math.cos(q),y=Math.sin(q), px=-y,py=x;
   const power=smooth(.015,.065,t)*(1-smooth(.18,.40,t));
   for(let j=-4;j<=4;j++){
     const side=Math.abs(j), w=side*1.15;
     seg(p,x*(r-3)+px*j,cy+y*(r-3)+py*j,x*(r+6+5*hot-w)+px*j,cy+y*(r+6+5*hot-w)+py*j,gold[side>2?2:side>0?3:4],a*(side>2?.74:.95));
     if(side<2)seg(p,x*(r+7+5*hot)+px*j,cy+y*(r+7+5*hot)+py*j,x*(r+11+7*hot)+px*j,cy+y*(r+11+7*hot)+py*j,gold[3],power*.9);
   }

   seg(p,x*(r+2)+px*6,cy+y*(r+2)+py*6,x*(r+2)-px*6,cy+y*(r+2)-py*6,gold[2],a*.86);
   for(let j of [-1,1]) {
     const s0=5+5*u;
     seg(p,x*(r+2)+px*j*s0,cy+y*(r+2)+py*j*s0,x*(r+5)+px*j*(s0+3),cy+y*(r+5)+py*j*(s0+3),gold[3],a*.72);
   }
 }
 if(t<.27) {
   for(let i=0;i<120;i++){
     if(i%15>9)continue;
     const q=TAU*i/120;
     B(p,Math.cos(q)*(6+13*u),cy+Math.sin(q)*(6+13*u),gold[i%2?2:4],a*.8);
   }
 }
 if(t>.7)return;
 const rand=rng(o.seed??1,23);
 for(let j=0;j<24;j++){
   const q=Math.floor(j/6)*TAU/4+rand.range(-.32,.32),
   lag=rand.range(0,.16),p0=clamp((t-lag)/.53),s=rand.range(7,18)+(1-(1-p0)*(1-p0))*rand.range(8,15);
   if(t<lag||p0>=1)continue;
   const vx=Math.cos(q),vy=Math.sin(q),x=vx*s,y=cy+vy*s+5*p0*p0;
   seg(p,x,y,x+vx*(4-3*p0),y+vy*(4-3*p0),gold[j%4+1],(1-p0)*.95);
 }
}
export function drawBack(p,t,o){ if(o.kind==='hit')hit(p,t,o);else travel(p,t,o); }
export function draw(){}
