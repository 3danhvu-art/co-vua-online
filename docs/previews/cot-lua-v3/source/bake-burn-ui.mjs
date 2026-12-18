import fs from 'node:fs';import path from 'node:path';
import {createFrame,clearFrame,composite,createFx} from './pixelfx/core/index.js';
import {burnBar,BAR,meta} from './pixelfx/fx/weird/status.js';
import * as burnout from './pixelfx/fx/weird/burn-out.js';
const d=path.dirname(new URL(import.meta.url).pathname);
const drawn={meta:{...meta,size:[40,40],origin:[20,40]},draw(p,t,o){burnBar(p,t,o.level)}};
const out=[];
for(let level=1;level<=5;level++){
 const mod=level<5?drawn:burnout;
 const [w,h]=mod.meta.size,[x,y]=mod.meta.origin;
 const f=createFrame(w,h),fx=createFx(mod,{x,y,level});
 for(let i=0;i<50;i++){
  if(i)fx.update(.04);
  clearFrame(f);
  if(!fx.done())fx.draw(f,'front');
  const orig=composite(f,new Uint8ClampedArray(w*h*4),null),b=Buffer.alloc(6400);
  for(let j=0;j<40;j++){const s=((y-40+j)*w+x-20)*4;b.set(orig.subarray(s,s+160),j*160)}
  out.push(b);
 }
}
fs.writeFileSync(path.join(d,'native-burn-ui.raw'),Buffer.concat(out));
fs.writeFileSync(path.join(d,'burn-ui-sources.json'),JSON.stringify({origin:'web/src/vfx/pixelfx/fx/weird/status.js',fifthStack:'web/src/vfx/pixelfx/fx/weird/burn-out.js',coordinates:BAR,preview:{tile:40,outlineWidthPx:4,troughWidthPx:2,barTop:10,barBottom:39},oneToFour:'continuous native render; seven filled rows per stack, original hot pulsing at 4',fifth:'stock burn-out one shot; not a 5th permanent tick',upperRight:'analog clock for Bỏng Suy Giảm, no burn numeral'},null,2)+'\n');
