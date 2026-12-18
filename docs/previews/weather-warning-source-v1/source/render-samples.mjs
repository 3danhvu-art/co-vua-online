import {writeFileSync} from 'node:fs';
import {publicWeatherWarningTiles,weatherWarningTile,SKILLS} from './weather-warnings.mjs';
const output=process.argv[2];
if(!output)throw Error('usage: node render-samples.mjs OUTPUT_RGBA');
const phases=[1,2,3], layers=[];
for(const skill of SKILLS) for(const phase of phases) for(let f=0;f<20;f++) {
 const {edge,detail}=weatherWarningTile(skill,{stage:phase,frame:f+20*(phase-1)});
 layers.push(edge,detail);
}
for(const beat of [2,1]) for(let f=0;f<25;f++){
 const [{edge,detail}]=publicWeatherWarningTiles([{skill:'rift',mode:'rift-growth',beatsRemaining:beat,squares:['f4']}],{frame:f});
 layers.push(edge,detail);
}
writeFileSync(output,Buffer.concat(layers.map(x=>Buffer.from(x))));
