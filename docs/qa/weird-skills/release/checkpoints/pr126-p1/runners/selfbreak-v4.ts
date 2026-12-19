import {setup,withWeather} from './shared/src/weird/test-utils';
import {withHand} from './shared/src/weird/cards/test-utils';
import {withSeen,playAction,weirdStatus,labShieldSacrificeMoves} from './shared/src/weird/game';
import {nameOf} from './shared/src/weird/board';
const rows=[];
for (const side of ['w','b'])for (const mode of ['bare','weather','empty-hand','weather-and-empty-hand']){
 const w=side==='w',fen=w?'7k/8/5KQ1/8/8/8/8/8 w - - 0 1':'8/8/8/8/8/5kq1/8/7K b - - 0 1',from=w?'g6':'g3',to=w?'g7':'g2';
 let s:any=withSeen({...setup(fen,{[from]:['shield']}),ruleset:4});
 if(mode.includes('weather'))s=withWeather(s,{kind:'ice',rng:7,ply:1,next:99,tiles:[]});
 if(mode.includes('empty-hand')) {s=withHand(withHand(s,'w',[],{energy:4}),'b',[],{energy:4});}
 const options=labShieldSacrificeMoves(s).map(x=>nameOf(x.from)+nameOf(x.to));
 const a={from,to,breakOwnShield:true as const},r=playAction(s,a),st=r&&r!=='forbidden'?weirdStatus(r.state):null;
 rows.push({side,mode,fen,a,listContains:options.includes(from+to),actualAccepted:!!r&&r!=='forbidden',status:st,expectedWithoutGlobalBan:'accepted and mate on identical board, no hazards or cards can rescue'});
}
console.log(JSON.stringify(rows,null,2));
