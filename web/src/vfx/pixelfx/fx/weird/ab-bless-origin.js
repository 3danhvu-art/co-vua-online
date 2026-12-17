// Ban Phước: small warm pulse; route particles exclusively to recipients provided in cells.
import { clamp, fit, rng, smooth, TAU } from '../../core/index.js';
export const IVORY=['#372833','#74503b','#a0804c','#d6af67','#f0d79d','#fff0c8','#fffbed'];
export const meta={name:'Blessing source',desc:'Tile-centred etched concentric wave beneath pieces with separately highlighted eligible allies',tags:['weirdchess','spirit','blessing','one-shot'],size:[200,200],origin:[100,120],duration:.65,loop:false,fps:25,bg:'ground',options:{palette:IVORY,seed:1,cells:[[1,0],[-1,-1]],death:false}};
const px=(p,x,y,c)=>p.px(Math.round(x),Math.round(y),c);
const line=(p,x,y,nx,ny,c)=>p.line(Math.round(x),Math.round(y),Math.round(nx),Math.round(ny),c);
function diamond(p,x,y,r,c){
 for(let a=-r;a<=r;a++)for(let b=-(r-Math.abs(a));b<=r-Math.abs(a);b++)px(p,x+a,y+b,c);
}
export function drawBack(p,t,o){
 if(t>.64)return;
 const C=fit(o.palette,7);
 const bell=smooth(.016,.097,t)*(1-smooth(.36,.625,t));
 const radius=12+48*smooth(.018,.287,t),cy=-20;
 const ally=(o.cells??[]).map(([x,y])=>Math.atan2(y,x));
 if(bell>.018){
   // Ring outline only: no filling the footprint. Spare nontargets the directional brighten.
   for(let i=0;i<280;i++){
     const a=i*TAU/280;
     const cos=Math.cos(a),sin=Math.sin(a);
     const approach=ally.some(b=>Math.cos(a-b)>.895);
     const seen=bell*(approach?1:.78);
     const sharpen=i%28<10;
     for(const [rr,c,l] of [[radius+2,C[3],.49],[radius+1,C[4],.86],[radius,C[6],1],[radius-1,C[5],1],[radius-2,C[4],.96],[radius-3,C[2],.70]]){
       p.blend(Math.round(cos*rr),Math.round(cy+sin*rr),c,seen*l);
     }
     if(radius>19&&i%23<16)for(const [rr,c,l] of [[radius-7,C[3],.70],[radius-8,sharpen?C[6]:C[4],.94],[radius-9,C[2],.42]])
       p.blend(Math.round(cos*rr),Math.round(cy+sin*rr),c,seen*l);

     // Fine radial geometry etched in the board layer; concentric rails never cross in front of sprites.
     if(radius>20 && i%70>5 && i%70<65){
       const r1=radius*.63;
       p.blend(Math.round(cos*r1),Math.round(cy+sin*r1),C[4],bell*.75);
       if(i%12<7)p.blend(Math.round(cos*(r1+1.05)),Math.round(cy+sin*(r1+1.05)),C[3],bell*.66);
     }
     if(radius>26 && i%35>5 && i%35<30){
       const r2=radius*.31;
       p.blend(Math.round(cos*r2),Math.round(cy+sin*r2),i%23>16?C[5]:C[3],bell*.65);
     }
   }

   // Eight open diamond/petal ornaments, the diagonals a little longer than the axes.
   if(radius>26){
     const ink=bell*smooth(25,41,radius);
     for(let j=0;j<8;j++){
       const a=j*TAU/8, ca=Math.cos(a),sa=Math.sin(a);
       const mid=radius*.745, length=4.1+(j%2?1.5:0),width=2.5;
       const petal=[[mid-length,0],[mid,-width],[mid+length,0],[mid,width],[mid-length,0]];
       for(let k=1;k<petal.length;k++){
         const [r0,u0]=petal[k-1], [r1,u1]=petal[k];
         for(let n=0;n<=9;n++){
           const q=n/9,r=r0+(r1-r0)*q,u=u0+(u1-u0)*q;
           p.blend(Math.round(ca*r-sa*u),Math.round(cy+sa*r+ca*u),k<3?C[5]:C[4],ink);
         }
       }
       for(let z=0;z<4;z++){
         const r=mid+length+2+z;
         p.blend(Math.round(ca*r),Math.round(cy+sa*r),z<2?C[5]:C[4],ink*.87);
       }
       p.blend(Math.round(ca*mid),Math.round(cy+sa*mid),C[6],ink*.86);
     }
   }

   for(let i=0;i<16;i++){
     const a=(i+.5)*TAU/16, ca=Math.cos(a),sa=Math.sin(a);
     const r=radius+1,tick=2.5+(i%4===0?1.3:0);
     const x=ca*r,y=cy+sa*r,rx=ca*(r+tick),ry=cy+sa*(r+tick);
     if(bell>.5){
       line(p,x,y,rx,ry,i%4===0?C[5]:C[3]);
       if(i%4===0)px(p,x-sa,y+ca,C[5]);
     }
   }
 }
 if(t<.36){
   const bloom=smooth(.0,.075,t)*(1-smooth(.17,.35,t));
   p.glow(0,cy,15,C[3],.46*bloom);
 }
 if(o.death)lanes(p,t,o);
}
export function draw(p,t,o){if(!o.death)lanes(p,t,o);}
function lanes(p,t,o){
 const C=fit(o.palette,7),k=smooth(.005,.088,t)*(1-smooth(.14,.32,t)),y=o.death?-5:-20;
 if(k>.035){
   const h=smooth(0,.11,t);
   const r=4+3*h;
   diamond(p,0,y,Math.ceil(r*.42),C[3]);
   diamond(p,0,y,Math.ceil(r*.30),C[5]);px(p,0,y,C[6]);
   p.glow(0,y,7+3*h,C[4],.44*k);
   for(const s of [-1,1]){
      line(p,s*(r+1),y,s*(r+3),y,C[5]);line(p,s*(r+7),y-2,s*(r+9),y-4,C[3]);
   }
 }
 const g=rng(o.seed,19);
 for(const [i,[dx,dy]] of (o.cells??[]).entries()){
   const len=Math.hypot(dx,dy)||1;
   for(let j=7;j>=0;j--){
     const q=clamp((t-.061-j*.014)/(.186+(i%3)*.016));
     if(q<=0||q>=1)continue;
     const wav=Math.sin(q*Math.PI),vv=wav*(j-2.5)*1.22;
     const x=dx*40*q-dy/len*vv,y=-21+(o.death?16*(1-q):0)+dy*40*q+dx/len*vv+wav*(3-j*.44);
     const c=j===0?C[6]:j===1?C[5]:j<4?C[4]:C[3]; const side=dy/len;
     if(j===0){
       diamond(p,x,y,3,C[4]);diamond(p,x,y,2,C[6]);
       line(p,x-dx/len*4,y-dy/len*4,x,y,C[5]);p.glow(x,y,6,C[4],.28);
     }else if(j<4){
       line(p,x-dx/len*4,y-dy/len*4,x,y,c);
       if(j===1)px(p,x-side,y+dx/len,C[6]);
     }else px(p,x,y,c);
   }
   for(let ar=0;ar<3;ar++){
     const launch=.095+g.range(.0,.075), angle=g.range(0,TAU), span=g.range(3,8);
     if(t<launch||t>.31)continue;
     const a=smooth(launch,.31,t);px(p,Math.cos(angle)*span*a,y+Math.sin(angle)*span*a-7*a,C[3]);
   }
 }
}
