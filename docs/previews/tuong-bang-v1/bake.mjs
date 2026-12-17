import fs from 'node:fs';
import path from 'node:path';
import {createFrame,clearFrame,composite,createFx} from '../../../web/src/vfx/pixelfx/core/index.js';
import * as wall from '../../../web/src/vfx/pixelfx/fx/weird/ice-block.js';
import * as warn from '../../../web/src/vfx/pixelfx/fx/weird/warn-tile.js';
const base=path.dirname(new URL(import.meta.url).pathname);
const dir=path.join(base,'raw');
const fixture=JSON.parse(fs.readFileSync(path.join(base,'fixture.json'),'utf8'));
fs.mkdirSync(dir,{recursive:true});
function pieceOf(kind='empty'){
 const p={w:40,h:40,pixels:new Uint32Array(1600)};
 if(kind==='empty')return p;
 const b=fs.readFileSync(path.join(dir,kind+'.sprite'));
 for(let i=0;i<1600;i++)if(b[i*4+3])p.pixels[i]=b.readUInt32LE(i*4);
 return p;
}
const packed=[];
function bake(mod,key,opt){
 const [w,h]=mod.meta.size,[x,y]=mod.meta.origin,frame=createFrame(w,h);
 const fx=createFx(mod,{x,y,...opt});const layers=mod===warn?['back']:['back','front'];
 const output=[];
 for(let i=0;i<50;i++){
  if(i)fx.update(.04);
  for(const layer of layers){
   clearFrame(frame);fx.draw(frame,layer);
   const orig=composite(frame,new Uint8ClampedArray(w*h*4),null), clipped=Buffer.alloc(40*40*4);
   for(let row=0;row<40;row++){
    const off=((y-40+row)*w+x-20)*4;
    clipped.set(orig.slice(off,off+160),row*160);
   }
   output.push(clipped);
  }
 }
 fs.writeFileSync(path.join(dir,key+'.rgba'),Buffer.concat(output));
}
for(const [j,s] of fixture.hit.entries()){
 const kind=fixture.after.board[s]??'empty',sel=((s.charCodeAt(0)-97)+(8-Number(s[1])))%2;
 bake(wall,'wall-'+s,{seed:[3,8][sel],drawPiece:false,piece:pieceOf(kind)});
 for(const level of [1,2,3])bake(warn,'warn-'+s+'-'+level,{skill:'wall',seed:[1,2][sel],level});
}
