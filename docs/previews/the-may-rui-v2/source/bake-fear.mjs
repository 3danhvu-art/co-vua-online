import fs from 'node:fs';
import {createFrame,clearFrame,composite,createFx} from './pixelfx/core/index.js';
import * as status from './pixelfx/fx/weird/status.js';
const [w,h]=status.meta.size,[x,y]=status.meta.origin;
const f=createFrame(w,h), fx=createFx(status,{x,y,kind:'fear',level:1});
const output=[];
for(let i=0;i<50;i++) {
  if(i) fx.update(.04);
  for(const layer of ['back','front']) {
    clearFrame(f); fx.draw(f,layer);
    const a=composite(f,new Uint8ClampedArray(w*h*4),null), b=Buffer.alloc(6400);
    for(let j=0;j<40;j++){
      const start=((y-40+j)*w+x-20)*4;
      b.set(a.subarray(start,start+160),j*160);
    }
    output.push(b);
  }
}
fs.writeFileSync(new URL('./native-fear.raw',import.meta.url),Buffer.concat(output));
