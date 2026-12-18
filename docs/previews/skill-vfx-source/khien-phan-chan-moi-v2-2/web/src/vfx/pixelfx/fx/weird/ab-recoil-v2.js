// Recoil V2: actual reflected chips after contact; a struck attacker never draws a full-length beam.
import { clamp, fit, rng, smooth, TAU } from '../../core/index.js';
import { basis, CHAMPAGNE, draw as guard, drawBack as guardBack, star } from './ab-shield-v2.js';
export const meta = { name:'Recoil V2',desc:'Post-contact glass recoil and arrival-only stun',tags:['weirdchess','guard','one-shot'],
 size:[136,136],origin:[68,88],duration:.84,loop:false,fps:25,bg:'ground',
 options:{palette:CHAMPAGNE,seed:1,cells:[[-3,-3]],pierced:false} };
const DEPART=.167, ARRIVE=.407, PIERCE=.345;

function scene(o){
 const cell=o.cells?.[0]??[-3,-3], [ux,uy]=basis(o);
 const ex=cell[0]*40,ey=cell[1]*40-20;
 return {ux,uy,ex,ey};
}

export function drawBack(p,t,o) {
 if(!o.pierced)guardBack(p,t,o);
 const {ex,ey}=scene(o),a=t-(o.pierced?PIERCE:ARRIVE);
 if(a<0||a>.24)return;
 const C=fit(o.palette,7);
 p.glow(o.pierced?0:ex,(o.pierced?-20:ey)+13,14,C[2],.42*(1-a/.24));
}

export function draw(p,t,o){
 const C=fit(o.palette,7);
 const {ux,uy,ex,ey}=scene(o);
 if(!o.pierced)guard(p,t,o);
 const depart=t-DEPART;
 if(!o.pierced && depart>=0 && t<ARRIVE+.044){
   const hx=ux*20,hy=-20+uy*20,front=clamp(depart/.24);
   // Tight, physical shard front with a much smaller wake, never a line between units.
   const q=.18*front+.82*smooth(0,1,front);
   const x=hx+(ex-hx)*q,y=hy+(ey-hy)*q-7*Math.sin(Math.PI*front);
   const g=rng(o.seed,25);
   if(front>0&&front<1){
     for(const [cross,tail,wide] of [[-4.2,1.6,3.6],[2.0,0,5.2],[5.4,3.7,2.9],[-1.5,9.5,3.7]]){
       const xx=x-uy*cross-ux*tail, yy=y+ux*cross-uy*tail;
       const col=tail>6?C[4]:C[6];
       p.line(Math.round(xx-ux*wide),Math.round(yy-uy*wide),Math.round(xx),Math.round(yy),col);
       p.line(Math.round(xx-ux*wide-uy),Math.round(yy-uy*wide+ux),Math.round(xx-ux*.9-uy),Math.round(yy-uy*.9+ux),C[5]);
       p.px(Math.round(xx-ux*wide+uy),Math.round(yy-uy*wide-ux),C[3]);
     }
   }
   for(let n=0;n<10;n++){
     const lag=g.range(.065,.19), sk=g.range(-2.2,2.2), h=g.range(0,10), tail=g.range(2.4,7);
     const t2=clamp(front-lag);
     if(t2<=0||t2>=1)continue;
     const p2=.18*t2+.82*smooth(0,1,t2),turn=Math.sin(Math.PI*p2);
     const xx=hx+(ex-hx)*p2-uy*sk*turn*3-ux*tail,yy=hy+(ey-hy)*p2+ux*sk*turn*3-h*turn-uy*tail;
     p.px(Math.round(xx),Math.round(yy),n%4?C[3]:C[5]);
     if(n%4===0)p.px(Math.round(xx-ux),Math.round(yy-uy),C[3]);
   }
 }
 const a=t-(o.pierced?PIERCE:ARRIVE);
 if(a<0||a>.30)return;
 const x=o.pierced?0:ex,y=o.pierced?-20:ey;
 if(a<.133)star(p,x,y+(o.pierced?-5:0),1-a/.133,C,o.pierced?1.11:1.28);
 if(o.pierced && a<.285){
   const front=Math.atan2(-uy,-ux),g=rng(o.seed,56);
   // A small physical spray carries along the blow and out past the broken rim.
   for(let i=0;i<16;i++){
     const angle=front+g.range(-1.05,1.05), v=g.range(55,113), depth=g.range(12,17), lean=g.range(-7,7);
     const len=g.range(1.9,4.8);
     const dx=Math.cos(angle),dy=Math.sin(angle), dist=depth+v*a;
     const xx=x+dx*dist,yy=y+dy*dist+48*a*a;
     const b=angle+a*lean,c=a>.165?C[2]:i%3?C[5]:C[6];
     if(a>.21&&i%3===2)continue;
     p.line(Math.round(xx-Math.cos(b)*len),Math.round(yy-Math.sin(b)*len),Math.round(xx),Math.round(yy),c);
     if(a<.14&&i%2===0){
       p.line(Math.round(xx-1-Math.cos(b)*len),Math.round(yy+1-Math.sin(b)*len),Math.round(xx-1),Math.round(yy+1),C[3]);
       p.px(Math.round(xx-1),Math.round(yy+1),C[4]);
     }
   }
 }
 const g=rng(o.seed,11);
 for(let i=0;i<12;i++){
    const b=g.range(0,TAU), rr=g.range(17,63),turn=g.range(1,5);
    const q=clamp(a/.29);if(q>.72&&i%3===1)continue;
    const xx=x+Math.cos(b)*rr*a,yy=y+Math.sin(b)*rr*a+a*a*43;
    p.px(Math.round(xx),Math.round(yy),q>.55?C[3]:C[5]);
    if(q<.5&&i%3===0)p.px(Math.round(xx+Math.cos(b+turn)),Math.round(yy+Math.sin(b+turn)),C[6]);
 }
}
