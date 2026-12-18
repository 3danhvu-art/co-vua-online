import fs from 'node:fs';import path from 'node:path';
import {createFrame,clearFrame,composite,createFx} from './pixelfx/core/index.js';
import * as carpet from './pixelfx/fx/weird/lava-floor.js';
const d=path.dirname(new URL(import.meta.url).pathname),[w,h]=carpet.meta.size,[x,y]=carpet.meta.origin;
const fx=createFx(carpet,{x,y,seed:4,drawPiece:false,piece:{w:40,h:40,pixels:new Uint32Array(1600)}}),frame=createFrame(w,h),bytes=[];
for(let i=0;i<50;i++){
 if(i)fx.update(.04);
 for(const layer of ['back','front']){
  clearFrame(frame);fx.draw(frame,layer);
  const orig=composite(frame,new Uint8ClampedArray(w*h*4),null), out=Buffer.alloc(6400);
  for(let j=0;j<40;j++){
   const loc=((y-40+j)*w+x-20)*4;
   out.set(orig.subarray(loc,loc+160),160*j);
  }
  bytes.push(out);
 }
}
fs.writeFileSync(path.join(d,'carpet.raw'),Buffer.concat(bytes));
