import {readFileSync} from 'node:fs';
import {newWeirdGame,playAction,replayWeird,DECK_PRESETS,parseSquare} from './shared/src/weird/index';
const rows=[];
for(const u of JSON.parse(readFileSync(process.argv[2],'utf8')).rows.filter((r:any)=>r.seed===7&&r.ward==='shield'&&r.att==='plain')){
 const f=u.p==='r'?'a1':'b1',d={c2:['boom'],d2:['zombie'],e2:['bash'],f2:['fear'],[f]:['shield'],f1:['break'],e1:['quick'],h1:['castle']},opp={c2:['boom'],d2:['zombie'],e2:['bash'],f2:['fear'],b1:['break'],a1:['castle'],e1:['quick'],h1:['jump']};
 const m=(l:any)=>Object.fromEntries(Object.entries(l).map(([k,v])=>[k[0]+(9-Number(k[1])),v]));
 const loads:any=u.side==='w'?{w:d,b:m(opp)}:{w:opp,b:m(d)},decks={w:DECK_PRESETS[0].deck,b:DECK_PRESETS[0].deck},actions=[...u.tc.map((t:string)=>({from:t.slice(0,2),to:t.slice(2)})),{from:u.tc.at(-1).slice(2),to:u.expected[0]}];
 let s:any=newWeirdGame(loads,{seed:7,decks,ruleset:4});for(const a of actions){const o=playAction(s,a);if(!o||o==='forbidden')throw Error('invalid v4 '+JSON.stringify(a));s=o.state;}
 const v4=replayWeird(loads,actions,7,decks,undefined,4);
 let omitted=false;try{replayWeird(loads,actions,7,decks)}catch{omitted=true}
 const prefix=actions.slice(0,-1), before=replayWeird(loads,prefix,7,decks,undefined,4).state;
 const next=playAction(before,actions.at(-1)!);
 const roundTrip=JSON.stringify(v4.state)===JSON.stringify(s), resume=next && next!=='forbidden' && JSON.stringify(next.state)===JSON.stringify(s);
 rows.push({side:u.side,p:u.p,seed:7,actions,whole:roundTrip,omittedRejected:omitted,loadPrefixAndContinue:!!resume,ruleset:v4.state.ruleset});
}
console.log(JSON.stringify(rows,null,2));
if(rows.length!==4||rows.some(r=>!r.whole||!r.omittedRejected||!r.loadPrefixAndContinue))process.exitCode=1;
