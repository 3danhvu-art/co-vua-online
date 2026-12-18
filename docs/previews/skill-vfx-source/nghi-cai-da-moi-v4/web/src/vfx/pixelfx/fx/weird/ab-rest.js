// Rest V1. A low, terracotta aperture folds a reserve marker, never a revival column.
import { fit, rng, smooth, TAU } from '../../core/index.js';
export const palette=['#35233a','#61344a','#99604e','#cf8b62','#eab480','#f5d6aa','#fff0d1'];
export const meta={name:'Reserve rest',desc:'Body-local ceramic dust when knocked out, then simple footstep dust on return',tags:['weirdchess','ability','reserve','one-shot'],size:[116,116],origin:[58,76],duration:.72,loop:false,fps:25,bg:'ground',options:{palette,seed:1,kind:'leave'}};
const line=(p,x,y,nx,ny,c)=>p.line(Math.round(x),Math.round(y),Math.round(nx),Math.round(ny),c);
const px=(p,x,y,c)=>p.px(Math.round(x),Math.round(y),c);
function shape(p,C,t,returning){
 const q=returning?smooth(.00,.124,t)*(1-smooth(.33,.649,t)):smooth(.012,.095,t)*(1-smooth(.24,.53,t));
 if(q<.01)return;
 const g=returning?9+11*smooth(.045,.216,t):18-9*smooth(.11,.32,t);
 const y=-9;
 // A low rectangular socket; no halo, shaft or resurrection silhouette.
 for(const s of [-1,1]){
   for(let n=0;n<9;n++){
      const a=n/8, x=s*g*(.61+.39*a), yy=y+(a-.53)*8;
      p.blend(Math.round(x),Math.round(yy),C[6],q);
      p.blend(Math.round(x+s),Math.round(yy+1),C[3],q*.97);
      p.blend(Math.round(x+s*2),Math.round(yy+1),C[2],q*.94);
      if(n%3===0&&q>.38){
        const cx=x+s*3,cy=yy+(n%2?2:1);
        line(p,cx,cy,cx+s*2,cy,C[4]);
        px(p,cx+s*2,cy-1,C[5]);px(p,cx+s*2,cy+1,C[2]);
      }
   }
   for(let n=0;n<15;n++){
     const a=n/14, x=s*g*.65*a;
     p.blend(Math.round(x),Math.round(y+4),C[4],q*(.56+.33*a));
     if(a>.2)p.blend(Math.round(x),Math.round(y+2),C[2],q*.79);
   }
 }
 if(q>.22){
   // Staggered ceramic pixels keep the material squared around the aperture.
   for(let row=0;row<3;row++)for(let i=0;i<8;i++){
     if((i+row)%3===1)continue;
     const xx=(i-3.5)*3.2+row%2*1.6, yy=y+2+row*2;
     const c=(i+row)%2?C[3]:C[2];
     p.blend(Math.round(xx),Math.round(yy),c,q*.82);
     p.blend(Math.round(xx+1),Math.round(yy),C[4],q*.58);
   }
 }
 if(returning)for(let i=0;i<13;i++){
   const y2=y+5+Math.sin(i/12*Math.PI)*2;
   p.blend(Math.round((i-6)/6*g),Math.round(y2),C[4],.48*q);
 }
}
export function drawBack(p,t,o){
 const C=fit(o.palette,7),ret=o.kind==='return';
 if(ret)shape(p,C,t,ret);
 const k=smooth(0,.097,t)*(1-smooth(.182,.369,t));
 if(k>.02)p.glow(0,-7,14,C[2],.60*k);
 if(!ret)chips(p,t,o);
}
export function draw(p,t,o){if(o.kind==='return')chips(p,t,o);}
function chips(p,t,o){
 const C=fit(o.palette,7),ret=o.kind==='return',g=rng(o.seed,3);
 // Brief ochre grains. Inward/down when leaving, outward/top around the selected arrival.
 for(let i=0;i<(ret?15:11);i++){
    const a=g.range(0,TAU),r=g.range(7,21),sp=g.range(10,33),bob=g.range(3,13),delay=g.range(.0,.13);
    const q=smooth(delay,.45,t),alpha=smooth(delay,delay+.07,t)*(1-smooth(.23,.53,t));
    if(q<=0||alpha<.03)continue;
    const rr=ret?6+r*q:r*(1-.65*q),x=Math.cos(a)*rr, y=-10+Math.sin(a)*rr*.45+(ret?-bob*Math.sin(pi(q)):sp*q*.36);
    p.blend(Math.round(x),Math.round(y),i%3===0?C[6]:C[4],alpha);
    if(alpha>.50&&i%3===0){
      px(p,x+1,y,C[5]);px(p,x,y+1,C[2]);px(p,x+1,y+1,C[3]);
      if(alpha>.73)px(p,x-1,y,C[6]);
    }
 }
 const u=ret?smooth(.025,.093,t)*(1-smooth(.207,.345,t)):0;
 if(u>.03){
   const y=ret?-17+4*smooth(.10,.25,t):-23+14*smooth(.035,.246,t);
   for(const s of [-1,1]){
      const x=s*(7+(ret?6:1)*smooth(.03,.18,t));
      line(p,x-s*4,y+3,x,y+1,C[2]);line(p,x-s*3,y+2,x,y,C[6]);line(p,x,y,x+s*3,y+2,C[4]);
   }
   px(p,0,y,C[5]);
 }
}
// Largest dot remains crisp across palettes.
const pi=(q)=>q*Math.PI;
