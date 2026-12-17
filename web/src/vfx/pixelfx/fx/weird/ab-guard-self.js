// Manual-only guard release. A symmetric pull or toothed split on the same square.
// Separate from ab-shield, ab-break, recoil attack, and all stun rendering.
import { clamp, fit, rng, smooth, TAU } from '../../core/index.js';
export const ICE=['#173347','#205768','#3199b1','#5bd5dd','#a9f2ef','#dcfffa','#f8fffd'];
export const CHAMPAGNE=['#402e3c','#77515a','#ad7a67','#e9a969','#fdd894','#fff1c9','#fffbea'];
export const meta={name:'Voluntary guard shatter',desc:'Teal controlled collapse or amber mechanical split, centered behind the acting piece',tags:['weirdchess','guard','self-shatter','one-shot'],size:[124,124],origin:[62,82],duration:.72,loop:false,fps:25,bg:'ground',options:{kind:'shield',seed:1}};
const PI=Math.PI, Y=-19;
const px=(p,x,y,c)=>p.px(Math.round(x),Math.round(y),c);
const line=(p,x,y,u,v,c)=>p.line(Math.round(x),Math.round(y),Math.round(u),Math.round(v),c);
const blend=(p,x,y,c,a)=>p.blend(Math.round(x),Math.round(y),c,a);
const optics=(o)=>fit(o.palette??(o.kind==='recoil'?CHAMPAGNE:ICE),7);

function polyEdge(p,pts,C,opacity){
 for(let j=1;j<pts.length;j++){
   const u=pts[j-1],v=pts[j];
   const n=Math.max(1,Math.ceil(Math.hypot(v[0]-u[0],v[1]-u[1])));
   for(let k=0;k<=n;k++){
      const f=k/n,x=u[0]+(v[0]-u[0])*f,y=u[1]+(v[1]-u[1])*f;
      blend(p,x,y,C,opacity);
   }
 }
}
function shell(p,t,C){
 const appear=smooth(.005,.095,t), pin=smooth(.174,.361,t), k=appear*(1-smooth(.339,.479,t));
 const R=(5+14*appear)*(1-.66*pin);
 if(k>.02){
   for(let i=0;i<150;i++){
     const a=i*TAU/150, ca=Math.cos(a),sa=Math.sin(a);
     if(t>.17&&i%19>14&&pin>.12)continue;
     blend(p,ca*R,Y+sa*R,C[5],.97*k);
     blend(p,ca*(R-1),Y+sa*(R-1),C[4],.83*k);
     blend(p,ca*(R+1),Y+sa*(R+1),i%14<9?C[3]:C[2],.90*k);
     if(i%30<9)blend(p,ca*(R-3),Y+sa*(R-3),C[3],k*.72);
   }
   // Quiet diamond lattice only *inside* the dome; shell closes around its own royal grain.
   if(R>6)for(let yy=-Math.floor(R);yy<=R;yy++)for(let xx=-Math.floor(R);xx<=R;xx++){
     const z=Math.hypot(xx,yy)/R;
     if(z>.82)continue;
     if(((xx+yy+80)%8===0)||((xx-yy+80)%8===0))
       blend(p,xx,Y+yy,C[4],k*(.29+pin*.43*(1-z)));
   }
   for(const q of [0,1,2,3]){
     const a=(q+.5)*TAU/4,dx=Math.cos(a),dy=Math.sin(a),S=R+4.6-3*pin;
     const h=[dx*S,Y+dy*S],v=[-dy*3,dx*3];
     polyEdge(p,[[h[0]-v[0]+dx*2,h[1]-v[1]+dy*2],h,[h[0]+v[0]+dx*2,h[1]+v[1]+dy*2]],C[5],k);
   }
 }
 // Residual teal glass rises at the foot then folds inward; no source-facing particles or stun icon.
 if(t<.215||t>.698)return;
 const age=t-.215,g=rng(17,8);
 for(let i=0;i<18;i++){
   const a=(i/18)*TAU+g.range(-.08,.08),start=g.range(14,20),speed=g.range(.39,.51);
   const delay=g.range(0,.09),q=clamp((age-delay)/speed);
   if(q<=0||q>=1)continue;
   const r=start*(1-.82*smooth(0,.56,q)), x=Math.cos(a)*r,y=Y+Math.sin(a)*r*.87+q*q*12;
   const c=q>.65?C[3]:i%3?C[5]:C[6];
   px(p,x,y,c);
   if(q<.64){px(p,x+Math.sin(a),y-Math.cos(a),C[3]);if(i%4===0){px(p,x+1,y+1,C[4]);px(p,x,y+1,C[5]);}}
 }
}
function split(p,t,C){
 const set=smooth(.014,.099,t), shear=smooth(.166,.244,t), k=set*(1-smooth(.257,.453,t));
 if(k>.02){
   for(let i=0;i<6;i++){
     const a=TAU*i/6-PI*.5, ca=Math.cos(a),si=Math.sin(a),sa=-si,sc=ca;
     const rr=12+6*set+(i%2?2:-2)*shear;
     const xx=ca*rr,yy=Y+si*rr;
     const form=[[-4,-1],[-3,-3],[3,-3],[5,-1],[5,1],[1,2],[0,6],[-1,2],[-5,1],[-4,-1]];
     const pts=form.map(([u,v])=>[xx+sa*u+ca*v,yy+sc*u+si*v]);
     polyEdge(p,pts,C[2],k*.95);
     polyEdge(p,pts.slice(1,6),shear>.58?C[6]:C[5],k);
     if(k>.45)polyEdge(p,pts.slice(1,6).map(([x,y])=>[x-ca,y-si]),C[4],k*.99);
     if(k>.52){
       line(p,xx-ca*1.5,yy-si*1.5,xx+ca*4.3,yy+si*4.3,i%2?C[4]:C[5]);
       px(p,xx+sa,yy+sc,C[4]);
     }
   }
   // Six small non-projectile joints, not the direction-bound Reflect trail.
   for(let i=0;i<6;i++){
     const a=TAU*(i+.5)/6-PI*.5, r=16+3*set;
     if(i%2===Math.floor(t/.04)%2 || shear>.45)
       blend(p,Math.cos(a)*r,Y+Math.sin(a)*r,C[5],k*.83);
   }
 }
 if(t<.202||t>.706)return;
 const age=t-.202,g=rng(11,72);
 for(let i=0;i<18;i++){
   const a=TAU*Math.floor(i/3)/6-PI*.5+g.range(-.31,.31),
      v=g.range(21,47),delay=g.range(0,.075),q=clamp((age-delay)/(.36+(i%4)*.015)),r=13+v*q*.35;
   if(q<=0||q>=1)continue;
   const x=Math.cos(a)*r,y=Y+Math.sin(a)*r+9*q*q;
   const joint=g.range(2,4)*(1-.48*q);
   const tilt=a+q*(i%2?4:-4),c=q>.74?C[2]:q>.48?C[4]:i%3===0?C[6]:C[5];
   line(p,x,y,x+Math.cos(tilt)*joint,y+Math.sin(tilt)*joint,c);
   if(i%3!==2&&q<.60){
      line(p,x+1,y+1,x+1+Math.cos(tilt)*joint,y+1+Math.sin(tilt)*joint,C[3]);
      px(p,x+1,y,C[5]);
      if(i%3===0)px(p,x-1,y+1,C[2]);
   }
 }
}
export function drawBack(p,t,o){
 const C=optics(o),amber=o.kind==='recoil';
 const a=smooth(.022,.11,t)*(1-smooth(.28,.52,t)),peak=smooth(.12,.218,t)*(1-smooth(.25,.41,t));
 if(a>.04){
   p.glow(0,-8,13,C[2],.26*a);
   const r=amber?10+8*smooth(.035,.268,t):18-9*smooth(.154,.385,t);
   for(let i=0;i<81;i++){
     const q=i*TAU/81;if(i%9>6)continue;
     blend(p,Math.cos(q)*r,-5+Math.sin(q)*r*.42,C[i%4?3:5],a*(.42+.24*peak));
   }
 }
 if(amber)split(p,t,C);else shell(p,t,C);
}
// In both cases the stock protecting unit stays visibly on top of the whole shatter.
export function draw(){}
