import fs from 'node:fs';import path from 'node:path';
import {createFrame,clearFrame,composite,createFx} from './pixelfx/core/index.js';
import * as wall from './pixelfx/fx/weird/ice-block.js';
import * as chill from './pixelfx/fx/weird/chill-floor.js';
import * as carpet from './pixelfx/fx/weird/lava-floor.js';
import * as rock from './pixelfx/fx/weird/fire-rock.js';
import * as quake from './pixelfx/fx/weird/quake-floor.js';
import * as collapse from './pixelfx/fx/weird/pit.js';
import * as fall from './pixelfx/fx/weird/pit-fall.js';
const here=path.dirname(new URL(import.meta.url).pathname), dir=path.join(here,'raw'), fixture=JSON.parse(fs.readFileSync(path.join(here,'fixture.json'),'utf8'));
fs.mkdirSync(dir,{recursive:true});
const fxKeys={wall,chill,carpet,rock,quake,collapse,fall}, seedKeys={wall:[3,8],chill:[2,5],carpet:[4,7,11],rock:[6],quake:[3,8],collapse:[5],fall:[5]};
function sprite(kind){
 const p={w:40,h:40,pixels:new Uint32Array(1600)};
 if(kind){const b=fs.readFileSync(path.join(dir,kind+'.sprite'));for(let i=0;i<1600;i++)if(b[i*4+3])p.pixels[i]=b.readUInt32LE(i*4);}
 return p;
}
const manifest={};
function bake(k,s,j,kind){
 const m=fxKeys[k],[w,h]=m.meta.size,[ox,oy]=m.meta.origin;
 const seeds=seedKeys[k],seed=seeds[(s.charCodeAt(0)-97+8-Number(s[1]))%seeds.length];
 const f=createFrame(w,h),fx=createFx(m,{x:ox,y:oy,seed,drawPiece:false,piece:sprite(kind)});
 const area=k==='rock'?[0,0,w,h]:[ox-20,oy-40,40,40],[a,b,c,d]=area,frames=39,layers=2;
 const buf=Buffer.alloc(c*d*frames*layers*4);
 let q=0;
 for(let i=0;i<frames;i++){
  if(i)fx.update(.04);
  for(const layer of ['back','front']){
   clearFrame(f);
   if(!fx.done())fx.draw(f,layer);
   const orig=composite(f,new Uint8ClampedArray(w*h*4),null);
   for(let y=b;y<b+d;y++){const p=(y*w+a)*4;buf.set(orig.subarray(p,p+4*c),q);q+=4*c}
  }
 }
 fs.writeFileSync(path.join(dir,k+'-'+s+'.rgba'),buf);manifest[k+'-'+s]={width:c,height:d,origin:[a-ox+20,b-oy+40],frames,layers};
}
for(const f of fixture){
 const state=f.phase[3];
 for(const [j,s] of f.targets.entries()){
  bake(f.skill,s,j,state.board[s]);
  if(f.skill==='collapse'&&f.phase[2].board[s]&&!state.board[s])bake('fall',s,j,f.phase[2].board[s]);
 }
}
fs.writeFileSync(path.join(dir,'bakes.json'),JSON.stringify(manifest));
