// Dịch Chuyển: two paired gates. The board commits the swap together; these paths never carry piece sprites.
import { clamp, ease, fit, rng, smooth, TAU } from '../../core/index.js';
export const palette=['#221a3c','#443062','#73589a','#a083cc','#cbb3f4','#eadbff','#fff5ef'];
export const meta={name:'Paired swap',desc:'Two pocket gates, separated phase traces and paired arrival',tags:['weirdchess','ability','swap','one-shot'],size:[184,184],origin:[54,126],duration:.88,loop:false,fps:25,bg:'ground',options:{palette,seed:1,cells:[[2,-2]]}};
const pairedGreen=['#233b40','#356166','#69a19f','#a1d7c6','#c6ead8','#e6fff2','#fff6ee'];
const px=(p,x,y,c)=>p.px(Math.round(x),Math.round(y),c);
const line=(p,x,y,nx,ny,c)=>p.line(Math.round(x),Math.round(y),Math.round(nx),Math.round(ny),c);
const markers=(o)=>[[0,0],(o.cells?.[0]??[2,-2]).map(v=>v*40)];
function ground(p,t,x,y,C,A){
 for(let i=0;i<92;i++){
   const q=i*TAU/92;
   if(i%9<2)continue;
   const r=1+.14*Math.cos(4*q);
   const xx=x+15*Math.cos(q)*r,yy=y-3+7*Math.sin(q)*r;
   p.blend(Math.round(xx),Math.round(yy),i%7<2?C[4]:C[2],A);
   if(i%14<2)p.blend(Math.round(xx*.998),Math.round(yy-1),C[5],A*.8);
 }
 const settle=smooth(.48,.53,t)*(1-smooth(.62,.77,t));
 if(settle>0){
   p.glow(x,y-5,15,C[3],.36*settle);
   const d=4+12*smooth(.49,.75,t);
   for(let q=0;q<64;q++){
     const a=q*TAU/64;
     if(q%8>4)continue;
     p.blend(Math.round(x+Math.cos(a)*d),Math.round(y-3+Math.sin(a)*d*.54),C[5],settle*.78);
   }
 }
}
export function drawBack(p,t,o){
 const C=fit(o.palette,7), D=fit(pairedGreen,7);
 const open=smooth(.016,.154,t)*(1-smooth(.691,.836,t));
 markers(o).forEach(([x,y],i)=>ground(p,t,x,y,i?D:C,open));
}
function gates(p,t,x,y,C,i){
 const open=smooth(.016,.171,t)*(1-smooth(.675,.833,t));
 if(open<=.014)return;
 const a=smooth(.19,.27,t),cancel=smooth(.31,.416,t),bloom=smooth(.462,.542,t)*(1-smooth(.55,.773,t));
 const weight=Math.max(a*(1-cancel),bloom);
 const side=15+3*weight;
 const collapse=1.6*smooth(.69,.81,t);
 const y0=y-19;
 const travel=8*(1-open);
 const shade=weight>.38?C[5]:C[4];
 for(const sign of [-1,1]){
   const s=x+sign*(side+travel-collapse);
   const gateA=[[-1,-13],[-4,-9],[-4,-4],[-2,-2],[-2,8],[-5,11],[-2,14]];
   const g=gateA.map(([xx,yy])=>[s+sign*xx,y0+yy*open]);
   for(let j=1;j<g.length;j++){
     line(p,...g[j-1],...g[j],C[1]);
     if(j!==4||Math.cos(t*28+i*2)>.2){
       line(p,g[j-1][0]-sign,g[j-1][1],g[j][0]-sign,g[j][1],shade);
       if(open>.63&&(j===1||j===3||j===6))
         line(p,g[j-1][0]-2*sign,g[j-1][1],g[j][0]-2*sign,g[j][1],j===3&&weight>.35?C[5]:C[3]);
     }
   }
   if(open>.72){
     const jn=x+sign*(side-6.2);
     line(p,jn-2,y0-6,jn+2,y0-6,C[4]);px(p,jn,y0-7,weight>.35?C[6]:C[5]);
   }
   const k=smooth(.1,.24,t)*(1-smooth(.39,.65,t));
   if(k>0.07){
     for(let z=0;z<14;z++)if(z%3!==1)
       p.blend(Math.round(s-sign*(1+z*.4)),Math.round(y0+Math.sin(z*.72+t*40)*13*k),C[3],k*.82);
   }
 }
 // Tabs are matched and angle toward the counterpart, not a full square overlay.
 if(open>.5){
   for(const s of [-1,1]){
     const yy=y0+s*(15+(1-open)*4);
     line(p,x-6,yy,x-4,yy+s,C[4]);line(p,x+4,yy+s,x+6,yy,C[4]);
     px(p,x,yy+s,C[5]);
   }
 }
 const arrival=smooth(.472,.51,t)*(1-smooth(.56,.748,t));
 if(arrival>0){
   const g=rng(i+3,14),age=t-.472;
   for(let j=0;j<12;j++){
     const ar=g.range(0,TAU),v=g.range(21,69),r=4+age*v;
     const xx=x+Math.cos(ar)*r,yy=y0+Math.sin(ar)*r*.66-age*5;
     if(j%4===0 && arrival>.43)line(p,xx,yy,xx+Math.cos(ar)*2.6,yy+Math.sin(ar)*2.6,C[5]);
     else p.blend(Math.round(xx),Math.round(yy),C[4],arrival);
   }
 }
}
function paths(p,t,cells,C,D){
 const q=clamp((t-.287)/.193);
 if(q<=0||q>=1)return;
 const [[x0,y0],[x1,y1]]=cells,dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
 for(const i of [0,1]){
   const F=i?D:C;
   for(let a=8;a>=0;a--){
     const k=clamp(q-a*.043);
     if(k<=.005 || k>=.999)continue;
     const xx=(i?x1-dx*k:x0+dx*k)+(i?-1:1)*nx*13*Math.sin(Math.PI*k);
     const yy=(i?y1-dy*k:y0+dy*k)+(i?-1:1)*ny*13*Math.sin(Math.PI*k)-19;
     const size=1+(a===0?2:a===1?1:0);
     for(let u=-size;u<=size;u++)
       for(let v=-size;v<=size;v++)
         if(i?Math.max(Math.abs(u),Math.abs(v))<=size-1:(Math.abs(u)+Math.abs(v))<=size)
           px(p,xx+u,yy+v,a===0?F[6]:a<3?F[5]:a<6?F[3]:F[2]);
     if(a===0){
       px(p,xx-2,yy-1,F[4]);px(p,xx+2,yy+1,F[4]);
     }
   }
 }
}
export function draw(p,t,o){
 const C=fit(o.palette,7),D=fit(pairedGreen,7),cells=markers(o);
 cells.forEach(([x,y],i)=>gates(p,t,x,y,i?D:C,i));
 paths(p,t,cells,C,D);
}
