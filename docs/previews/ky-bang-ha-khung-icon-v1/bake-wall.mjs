import fs from 'node:fs';import path from 'node:path';
import {createFrame,clearFrame,composite,createFx} from './pixelfx/core/index.js';
import * as wall from './pixelfx/fx/weird/ice-block.js';
const here=path.dirname(new URL(import.meta.url).pathname),dir=path.join(here,'raw');
const {size:[w,h],origin:[ox,oy]}=wall.meta,b=fs.readFileSync(path.join(dir,'wr.sprite'));
const piece={w:40,h:40,pixels:new Uint32Array(1600)};
for(let i=0;i<1600;i++)if(b[i*4+3])piece.pixels[i]=b.readUInt32LE(i*4);
const f=createFrame(w,h),fx=createFx(wall,{x:ox,y:oy,seed:3,drawPiece:false,piece});
const buf=Buffer.alloc(40*40*39*2*4);let q=0;
for(let i=0;i<39;i++){
 if(i)fx.update(.04);
 for(const layer of ['back','front']){
  clearFrame(f);if(!fx.done())fx.draw(f,layer);
  const col=composite(f,new Uint8ClampedArray(w*h*4),null);
  for(let y=oy-40;y<oy;y++){const q0=(y*w+ox-20)*4;buf.set(col.subarray(q0,q0+160),q);q+=160;}
 }
}
fs.writeFileSync(path.join(dir,'wall-d4.rgba'),buf);
