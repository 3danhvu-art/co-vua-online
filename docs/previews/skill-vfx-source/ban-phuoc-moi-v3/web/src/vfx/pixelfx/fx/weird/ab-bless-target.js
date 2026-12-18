// Ban Phước recipient and one-shot ward. Modes kept separate from Thanh Tẩy karta.
import { fit, rng, smooth, TAU } from '../../core/index.js';
import { IVORY } from './ab-bless-origin.js';
export const meta={name:'Blessing recipient',desc:'Bright body-local ivory and gold wrap, no halo, with a one-shot ward response',tags:['weirdchess','spirit','blessing','cleanse','ward'],size:[116,116],origin:[58,76],duration:.64,loop:false,fps:25,bg:'ground',options:{palette:IVORY,seed:1,kind:'cleanse'}};
const CY=-20;
const px=(p,x,y,c)=>p.px(Math.round(x),Math.round(y),c);
const line=(p,x,y,nx,ny,c)=>p.line(Math.round(x),Math.round(y),Math.round(nx),Math.round(ny),c);
function glyph(p,x,y,r,C,alpha=1){
 for(const [ax,ay,bx,by] of [[0,-r,r,0],[r,0,0,r],[0,r,-r,0],[-r,0,0,-r]]){
  const a=x+ax,b=y+ay, c=x+bx,d=y+by;
  for(let k=0;k<=7;k++){const q=k/7;p.blend(Math.round(a+(c-a)*q),Math.round(b+(d-b)*q),C[5],alpha);}
 }
 p.blend(Math.round(x),Math.round(y),C[6],alpha);
}
export function drawBack(p,t,o){
 const C=fit(o.palette,7),k=smooth(.02,.106,t)*(1-smooth(.25,.505,t));
 if(k<=.01)return;
 p.glow(0,-5,14,C[3],.27*k);
 for(let i=0;i<86;i++){
   const a=i*TAU/86, r=13+4*smooth(.04,.25,t);
   if(i%6>4)continue;
   p.blend(Math.round(Math.cos(a)*r),Math.round(-5+Math.sin(a)*r*.41),i%5===0?C[4]:C[2],k*.78);
 }
}
function bands(p,t,C,kind){
 const a=smooth(.012,.093,t)*(1-smooth(.257,.49,t));
 if(a<.035)return;
 const lift=smooth(.018,.264,t),u=smooth(.063,.23,t),rim=smooth(.046,.096,t)*(1-smooth(.24,.47,t));
 for(const s of [-1,1]){
   const phase=lift*(kind==='ward'?10:15)+(s===1?1.8:0);
   const points=[[-18,-6],[-17,-9],[-14,-12],[-11,-15],[-10,-17],[-9,-20],[-6,-22]];
   for(let j=1;j<points.length;j++){
     const [xx,yy]=points[j-1],[vv,ww]=points[j];
     // A short open U-shaped ribbon hugs the body, not a double spiral.
     const x=-s*xx,sx=-s*vv,y=yy-phase,sy=ww-phase;
     if(j>=5&&u<.17)continue;
     line(p,x,y+1,sx,sy+1,C[2]);line(p,x,y,sx,sy, j>=3&&a>.58?C[6]:C[4]);
     if(j>1 && a>.29){
       line(p,x-s,y+1,sx-s,sy+1,C[4]);
       line(p,x-2*s,y+1,sx-2*s,sy+1,C[5]);
       if(rim>.45&&j<5)line(p,x+s,y-1,sx+s,sy-1,C[3]);
     }
   }
   if(a>.30){px(p,s*(16-u*3),-17-phase,C[4]);px(p,s*(20-u*4),-14-phase,C[3]);}
 }
 const g=rng(6,kind==='ward'?91:31);
 for(let j=0;j<14;j++){
   const theta=g.range(0,TAU),span=g.range(9,17),bar=g.range(4,16);
   const x=Math.cos(theta)*span,y=CY+Math.sin(theta)*bar-lift*9;
   if(j%3===0&&a>.46)line(p,x,y-2,x,y,C[5]);
   if(j%2===1||a>.78)p.blend(Math.round(x),Math.round(y),j%3===2?C[5]:C[3],a);
 }
 if(rim>.035){
   // A short waist-high front continuation ties the two wings; head and crown stay readable.
   for(let x=-14;x<=14;x++){
     if(Math.abs(x)<2 && rim<.56)continue;
     const y=-10-4*lift+(1-(x/14)**2)*3.1;
     p.blend(x,Math.round(y+1),C[3],rim*.91);
     p.blend(x,Math.round(y),Math.abs(x)>7?C[5]:C[4],rim);
   }
 }
 if(kind==='ward') glyph(p,0,-8,4,C,a*(.37+.63*u));
 if(kind==='cleanse' && t<.2){
   const q=smooth(.033,.195,t), op=smooth(0,.047,t)*(1-q);
   for(const [x,c] of [[1,C[5]],[12,C[3]]]){
     for(let i=0;i<5;i++){
        const theta=i*TAU/5, r=2+9*q;
        const xx=x+Math.cos(theta)*r, yy=-17+Math.sin(theta)*r-4*q;
        p.blend(Math.round(xx),Math.round(yy),c,op);
        if(i%2===0 && op>.31)p.blend(Math.round(xx+1),Math.round(yy-1),C[6],op);
     }
   }
 }
}
function spent(p,t,C){
 const a=smooth(0,.06,t)*(1-smooth(.16,.414,t));
 if(a<.015)return;
 if(t<.18)glyph(p,0,-20,3+Math.round(9*smooth(.0,.14,t)),C,a);
 const g=rng(4,9);
 for(let i=0;i<11;i++){
   const ang=g.range(0,TAU),v=g.range(19,48),d=9+v*t;
   const r=Math.cos(ang),s=Math.sin(ang),x=r*d,y=-20+s*d*.83+t*t*25;
   p.blend(Math.round(x),Math.round(y),i%3?C[4]:C[6],a);
   if(i%4===0 && a>.45)line(p,x,y,x+r*2,y+s*2,C[5]);
 }
 p.glow(0,-20,9,C[3],a*.22);
}
export function draw(p,t,o){
 const C=fit(o.palette,7);
 if(o.kind==='spent')spent(p,t,C);else bands(p,t,C,o.kind??'cleanse');
}
