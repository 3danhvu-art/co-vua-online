import {test} from 'node:test';
import {deepStrictEqual,equal,ok,notDeepStrictEqual} from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {publicWeatherWarningTiles,weatherWarningTile,SKILLS,TILE} from './weather-warnings.mjs';
const pixels=(a)=>[...a].filter((v,i)=>i%4===3&&v).length;
const combined=({edge,detail})=>pixels(edge)+pixels(detail);
const dye = (o)=>createHash('sha256').update(o.edge).update(o.detail).digest('hex');
test('six distinct motifs, three growing phases, no glyph paints a central 20×20 area',()=>{
 const motif=new Set();
 for(const skill of SKILLS) {
  let n=0;
  for(const stage of [1,2,3]){
   const layer=weatherWarningTile(skill,{stage,frame:0});
   ok(combined(layer)>n);n=combined(layer);
   for(const data of [layer.edge,layer.detail]) {
    equal(data.length,TILE*TILE*4);
    for(let y=10;y<30;y++)for(let x=10;x<30;x++)equal(data[(y*TILE+x)*4+3],0);
    ok([...Array(40).keys()].some(k=>data[k*4+3] || data[(k*40)*4+3]) || pixels(data)>0);
   }
  }
  motif.add(dye(weatherWarningTile(skill,{stage:3,frame:0})));
 }
 equal(motif.size,6);
});
test('only accepted public positions, invalid stage or mode produces no overlays',()=>{
 const visible={skill:'wormhole',stage:3,squares:['c4','f6','f6','z9',null],randomLanding:'g6',futureTarget:'a8'};
 const other={skill:'shadow',stage:3,squares:[],detail:{target:'d4'}};
 const left=publicWeatherWarningTiles([visible,other,{...visible,mode:'active'},{...visible,stage:0}]);
 deepStrictEqual(left.map(a=>[a.square,a.row,a.col]),[['c4',4,2],['f6',2,5]]);
 const right=publicWeatherWarningTiles([visible],{orientation:'black'});
 deepStrictEqual(right.map(a=>[a.square,a.row,a.col]),[['c4',3,5],['f6',5,2]]);
 deepStrictEqual(publicWeatherWarningTiles([]),[]);
});
test('queued Rift growth stays at 2→1, leaves already-open square alone, never guesses new cells',()=>{
 const second={skill:'rift',mode:'rift-growth',beatsRemaining:2,squares:['f4'],open:['f5'],possible:['g4','g5']};
 const first={...second,beatsRemaining:1,squares:['f4','g4','g5']};
 const a=publicWeatherWarningTiles([second],{frame:1000}),b=publicWeatherWarningTiles([first],{frame:0});
 deepStrictEqual(a.map(x=>x.square),['f4']);deepStrictEqual(b.map(x=>x.square),['f4','g4','g5']);
 notDeepStrictEqual(a[0].detail,b[0].detail);
 for(const s of [{...second,beatsRemaining:3},{...second,beatsRemaining:0},{...second,skill:'corrosion'}])
   deepStrictEqual(publicWeatherWarningTiles([s]),[]);
});
test('reduced motion static, animation never changes cell set or phase',()=>{
 for(const skill of SKILLS){
  const a=weatherWarningTile(skill,{stage:3,reducedMotion:true,frame:0});
  const b=weatherWarningTile(skill,{stage:3,reducedMotion:true,frame:23});
  const c=weatherWarningTile(skill,{stage:3,frame:11});
  equal(dye(a),dye(b));ok(dye(a)!==dye(c));
 }
});
