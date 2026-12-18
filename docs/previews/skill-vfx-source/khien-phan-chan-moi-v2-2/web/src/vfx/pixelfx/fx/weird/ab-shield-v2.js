// Guard study V2: light lattice, leading face, directional contact, a fracture tail.
// Coordinates: a 40px tile centred on x=0, y=-20. cells[0] points to the attacker.
import { clamp, fit, rand, rng, smooth, TAU } from '../../core/index.js';

export const ICE = ['#173347','#205768','#3199b1','#5bd5dd','#a9f2ef','#dcfffa','#f8fffd'];
export const CHAMPAGNE = ['#402e3c','#77515a','#ad7a67','#e9a969','#fdd894','#fff1c9','#fffbea'];
export const meta = { name:'Shield block V2',desc:'Directional lattice and short contact fracture',tags:['weirdchess','guard','one-shot'],
 size:[136,136],origin:[68,88],duration:.76,loop:false,fps:25,bg:'ground',options:{ palette:ICE,seed:1,cells:[[0,-1]] } };
const CX=0,CY=-20,R=20,HIT=.105,FRACTURE=.343,END=.71;
const mod=(x,m)=>(x%m+m)%m;

export function basis(o){const [dx,dy]=o.cells?.[0]??[0,-1],len=Math.hypot(dx,dy)||1;return [dx/len,dy/len];}
export function star(p,x,y,a,C,weight=1) {
 const k=clamp(a)*weight,L=2+6*k;
 if(k<=0) return;
 p.glow(x,y,8+4*k,C[4],.4*k);
 for(let i=-Math.floor(L);i<=L;i++){
   const ink=Math.abs(i)<2.5?C[6]:Math.abs(i)<5?C[5]:C[3];
   p.px(Math.round(x+i),Math.round(y),ink);
   p.px(Math.round(x),Math.round(y+i*.74),ink);
   if(Math.abs(i)<3.8){p.px(Math.round(x+i*.56),Math.round(y+i*.57),C[5]);p.px(Math.round(x+i*.56),Math.round(y-i*.57),C[5]);}
 }
}

function glass(p,t,o,C,ux,uy){
 if(t<0||t>END)return;
 const age=t-HIT, rx=R*(.74+.26*smooth(.006,.09,t))*(1-.082*smooth(.10,.146,t)+.082*smooth(.15,.237,t));
 const can=1-smooth(FRACTURE,.546,t), hx=CX+ux*R,hy=CY+uy*R;
 if(t<.55 && can>0.015) for(let y=-43;y<=3;y++)for(let x=-23;x<=23;x++){
   const px=x+.5-CX,py=y+.5-CY; const d=Math.hypot(px,py)/rx;
   if(d>1 || rand(Math.floor((x+60)/4),Math.floor((y+60)/4),o.seed)>can)continue;
   const side=(px*ux+py*uy)/rx;
   const di=Math.hypot(x+.5-hx,y+.5-hy);
   const wave=age>0?Math.exp(-(((di-age*117)/3.1)**2))*clamp(1-age/.34):0;
   if(d>.862){
     const front=side>.02;
     const ink=wave>.38?C[6]:front&&side>.55?C[5]:front?C[4]:C[3];
     if(front||mod(x+y,5)<4)p.blend(x,y,ink, (.86+.14*(front?1:0))*can);
     if(d>.965 && side>.42 && t<.29)p.blend(x,y,C[6],.64*can);
     continue;
   }
   const l=mod(px*.866+py*.5,8)<.72||mod(px*.866-py*.5,8)<.72;
   const back=d<.72;
   p.blend(x,y,wave>.45?C[5]:C[3],(.122+.08*(1-d)+.32*wave)*can);
   if(l) p.blend(x,y,wave>.28?C[6]:C[4],(.23+.45*wave+.20*Math.max(side,0)+(!back?.1:0))*can);
 }
 if(age>=0 && age<.197){
   star(p,hx,hy,1-age/.2,C,1.2);
   // A compact pressure edge catches the impact. No tile-wide flash.
   const k=(1-smooth(.022,.117,age)), j=smooth(.002,.026,age);
   if(k*j>.04){
     const reach=4+5*j, swell=1+7*age;
     for(let i=-Math.floor(reach);i<=reach;i++){
       const arc=(1-(i/reach)**2)*(3-swell*.82);
       const x=hx-uy*i+ux*(arc+swell*.42),y=hy+ux*i+uy*(arc+swell*.42);
       const c=Math.abs(i)<2.8&&age<.066?C[6]:Math.abs(i)<6.2?C[5]:C[4];
       p.blend(Math.round(x),Math.round(y),c,k*j);
       if(Math.abs(i)<5)p.blend(Math.round(x-ux*1.6),Math.round(y-uy*1.6),C[4],k*j*.87);
     }
   }
   const g=rng(o.seed,2), d=Math.atan2(uy,ux);
   for(let i=0;i<9;i++){
      const ar=d+g.range(-.82,.82),v=g.range(44,103),u=age*v;
      const x=hx+Math.cos(ar)*u,y=hy+Math.sin(ar)*u+age*age*55;
      p.px(Math.round(x),Math.round(y),i%2?C[5]:C[6]);
      if(i%3===0)p.line(Math.round(x-Math.cos(ar)*2.2),Math.round(y-Math.sin(ar)*2.2),Math.round(x),Math.round(y),C[4]);
   }
 }
 const fright=t-FRACTURE;
 if(fright<0 || fright>.36)return;
 const g=rng(o.seed,8);
 for(let i=0;i<17;i++){
   const b=g.range(0,TAU),v=g.range(17,44),size=g.range(1.3,3.8), spin=g.range(-5.3,7.7);
   const a=Math.min(1,fright/(.19+(i%5)*.027));
   if(a>=1)continue;
   const xx=CX+Math.cos(b)*(R+v*fright)-ux*fright*7,yy=CY+Math.sin(b)*(R+v*fright*.5)+fright*fright*43;
   const th=b+fright*spin;
   const x0=xx-Math.cos(th)*size,x1=xx+Math.cos(th)*size,y0=yy-Math.sin(th)*size,y1=yy+Math.sin(th)*size;
   const col=a>.7?C[2]:a>.4?C[3]:i%3?C[5]:C[6];
   p.line(Math.round(x0),Math.round(y0),Math.round(x1),Math.round(y1),col);
   if(a<.48&&i%3===0){p.line(Math.round(x0+1),Math.round(y0+1),Math.round(x1+1),Math.round(y1+1),C[3]);p.px(Math.round((x0+xx)*.5+2),Math.round((y0+yy)*.5+2),C[4]);}
 }
}

export function drawBack(p,t,o){
 const k=smooth(.097,.123,t)*(1-smooth(.17,.32,t));
 if(k>.01){const C=fit(o.palette,7);p.glow(0,-4,17,C[2],.54*k);}
}
export function draw(p,t,o) { const [ux,uy]=basis(o); glass(p,t,o,fit(o.palette,7),ux,uy); }
