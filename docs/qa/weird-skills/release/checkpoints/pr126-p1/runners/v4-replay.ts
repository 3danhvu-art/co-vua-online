import {readFileSync} from 'node:fs';
import {newWeirdGame,playAction,replayWeird,DECK_PRESETS,parseSquare} from './shared/src/weird/index';
const rows=[];
for(const u of JSON.parse(readFileSync('out/loadout.json','utf8')).rows.filter((r:any)=>r.seed===7&&r.ward==='shield'&&r.att==='plain')){
 const f=u.p==='r'?'a1':'b1',d={c2:['boom'],d2:['zombie'],e2:['bash'],f2:['fear'],[f]:['shield'],f1:['break'],e1:['quick'],h1:['castle']},opp={c2:['boom'],d2:['zombie'],e2:['bash'],f2:['fear'],b1:['break'],a1:['castle'],e1:['quick'],h1:['jump']};
 const m=(l:any)=>Object.fromEntries(Object.entries(l).map(([k,v])=>[k[0]+(9-Number(k[1])),v]));
 const loads:any=u.side==='w'?{w:d,b:m(opp)}:{w:opp,b:m(d)},decks={w:DECK_PRESETS[0].deck,b:DECK_PRESETS[0].deck},actions=[...u.tc.map((t:string)=>({from:t.slice(0,2),to:t.slice(2)})),{from:u.tc.at(-1).slice(2),to:u.expected[0]}];
 let s:any=newWeirdGame(loads,{seed:7,decks,ruleset:4});for(const a of actions){const o=playAction(s,a);if(!o||o==='forbidden')throw Error('invalid v4 '+JSON.stringify(a));s=o.state;}
 let actual;try{const rep=replayWeird(loads,actions,7,decks);actual={ruleset:rep.state.ruleset??null,identical:JSON.stringify(s)===JSON.stringify(rep.state)};}catch(e){actual={error:String(e)};}
 rows.push({side:u.side,p:u.p,seed:7,actions,live:true,actual});
}console.log(JSON.stringify(rows,null,2));
