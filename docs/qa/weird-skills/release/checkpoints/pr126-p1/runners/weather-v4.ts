// Bundle from the root of co-vua-online with this file on stdin; see README.
import { at,setup as sourceSetup,withWeather } from './shared/src/weird/test-utils';
import {withHand} from './shared/src/weird/cards/test-utils';
import {parseSquare} from './shared/src/weird/board';
import {playAction,weirdOptions,weirdTargets} from './shared/src/weird/game';
const setup=(...args:Parameters<typeof sourceSetup>)=>({...sourceSetup(...args),ruleset:4 as const});
const legacy=process.env.QA_LEGACY==='1';
const rows:any[]=[];
const eq=(a:any,b:any)=>JSON.stringify(a)===JSON.stringify(b);
const ok=(s:any,a:any)=>{const x=playAction(s,a);if(!x||x==='forbidden')throw Error('fixture action rejected '+JSON.stringify(a));return x;};
const allowed=(s:any,a:any)=>{const x=playAction(s,a);return !!x&&x!=='forbidden';};
const expanded=(side:string,wing:string,val:boolean)=>({wk:side==='w'&&wing==='k'?val:true,wq:side==='w'&&wing==='q'?val:true,bk:side==='b'&&wing==='k'?val:true,bq:side==='b'&&wing==='q'?val:true});
const base=(kind:string,x:any,expected:any,actual:any)=>rows.push({kind,...x,expected,actual,pass:eq(expected,actual)});
if(!legacy)for(const side of ['w','b'] as const){
 const opp=side==='w'?'b':'w';
 const m=(s:string)=>side==='w'?s:s[0]+(9-Number(s[1]));
 const tile=(skill:string,s:string,left:number)=>({skill,squares:[parseSquare(s)],left});
 const act=(a:string,b:string)=>({from:m(a),to:m(b)});
 for(const wing of ['q','k'])for(const src of ['snow','wall','chill','dry'])for(const rapid of [1,2]){
   const q=m(wing==='k'?'h1':'a1'),p=setup('r3k2r/pp4pp/8/8/8/8/PP4PP/R3K2R '+opp+' KQkq - 17 9',{}, {[q]:{snowRapid:rapid,snowRapidAt:9}});
   // Forecast squares belong to a constructed state; complete three-square skills avoid assuming the scheduler.
   const seed=7;
   const state=withWeather(p,{kind:'ice',rng:seed,ply:10,next:99,tiles:src==='snow'?[tile('snow',q,4),tile('snow',m('d3'),4),tile('snow',m('g4'),4)] as any:[],pending:src==='wall'||src==='chill'?{skill:src,at:11,squares:[q,m('d3'),m('g4')].map(s=>parseSquare(s)!)}:null});
   const move=act('b7','b6'),r=ok(state,move),victim=at(r.state,q);
   const dead=src!=='dry'&&rapid===2, otherwing=wing==='k'?'q':'k';
   const castle=(wing:string)=>({from:m('e1'),to:m(wing==='k'?'g1':'c1')});
   const castleAccept=allowed(r.state,castle(wing)),otherAccept=allowed(r.state,castle(otherwing));
   const expected={rights:expanded(side,wing,!dead),died:dead,deadEvents:dead?1:0,affectedCastle:!dead&&src!=='wall',otherCastle:true};
   const actual={rights:r.state.castling,died:!victim,deadEvents:r.events.filter((e:any)=>e.type==='coldDeath').length,affectedCastle:castleAccept,otherCastle:otherAccept};
   base('cold-castling', {side,wing,src,rapid,seed,fen:'r3k2r/pp4pp/8/8/8/8/PP4PP/R3K2R '+opp+' KQkq - 17 9',q,actions:[move],events:r.events.map((e:any)=>e.type)},expected,actual);
 }
 const home=side==='w'?'7k/pp6/8/8/3R4/8/PP6/K7':'k7/pp6/8/3r4/8/8/PP6/7K';
 for(const snowy of [false,true]) for(const wallLeft of [0,2,5,8]) for(const shorten of [false,true]){
    if(!wallLeft&&shorten)continue;
    const q=m('d4'),turn=opp,fen=home+' '+turn+' - - 12 4',seed=7;
    const tiles:any[]=[...(wallLeft?[tile('wall',q,wallLeft)]:[]),...(snowy?[tile('snow',q,2),tile('snow',m('f3'),2),tile('snow',m('h4'),2)]:[])];
    let s:any=withHand(withWeather(setup(fen,{}, {[q]:{snowDeficit:4}}),{kind:'ice',rng:seed,ply:10,next:99,tiles}),side,['shorten']);
    const actions:any[]=[];
    const go=(a:any)=>{actions.push(a);s=ok(s,a).state;};
    go(act('a7','a6')); if(shorten)go({card:'shorten',hand:0,targets:[q]});
    const scan=()=>({frozen:!!at(s,q)?.snowFrozen,wall:!!s.weather.tiles.find((t:any)=>t.skill==='wall'&&t.squares.includes(parseSquare(q))),offered:weirdTargets(s,q).some(t=>t.to===m('e4')),accepted:allowed(s,act('d4','e4'))});
    const before=scan(),plyBefore=s.weather.ply;
    go(act('a2','a3'));go(act('a6','a5'));
    const after=scan(),plyAfter=s.weather.ply;
    const initialWall=wallLeft>1+(shorten?4:0),finalWall=wallLeft>3+(shorten?4:0);
    const expected={before:{frozen:snowy,wall:initialWall,offered:!snowy&&!initialWall,accepted:!snowy&&!initialWall},after:{frozen:false,wall:finalWall,offered:!finalWall,accepted:!finalWall},plyBefore:11,plyAfter:13};
    base('wall-snow-expiry',{side,seed,fen,snowy,wallLeft,shorten,q,actions},expected,{before,after,plyBefore,plyAfter});
 }
}
for(const side of ['w','b'] as const){
 const m=(s:string)=>side==='w'?s:s[0]+(9-Number(s[1]));
 const tile=(skill:string,s:string)=>({skill,squares:[parseSquare(m(s))],left:5});
 for(const adjacent of ['d','f'])for(const source of ['dry','snow-tile','chill-tile','wall-wave','chill-wave'])for(const rapid of [0,1,2]){
  if(legacy&&(rapid!==0||!['dry','wall-wave','chill-wave'].includes(source)))continue;
  const prow=adjacent==='d'?'3p4':'5p2';
  const fen=side==='w'?'7k/p7/8/8/'+prow+'/8/4P3/K7 w - - 12 4':'k7/4p3/8/'+prow.toUpperCase()+'/8/8/P7/7K b - - 12 4';
  const targets=['e4','g5','c3'];
  const st=withWeather(setup(fen,{}, rapid?{[m('e2')]:{snowRapid:rapid,snowRapidAt:9}}:{}),{kind:'ice',rng:7,ply:10,next:99,tiles:source.endsWith('-tile')?targets.map(t=>tile(source==='snow-tile'?'snow':'chill',t)) as any:[],pending:source.endsWith('-wave')?{at:11,skill:source==='wall-wave'?'wall':'chill',squares:targets.map(t=>parseSquare(m(t))!)}:null});
  const step={from:m('e2'),to:m('e4')},ep={from:m(adjacent+'4'),to:m('e3')};
  const result=ok(st,step),died=rapid===2&&source!=='dry',can=!died&&source!=='wall-wave';
  const expected={died,deadEvents:died?1:0,epSquare:died?null:parseSquare(m('e3')),offered:can,accepted:can,captured:can};
  const epResult=playAction(result.state,ep),epOK=!!epResult&&epResult!=='forbidden';
  const actual={died:!at(result.state,m('e4')),deadEvents:result.events.filter((e:any)=>e.type==='coldDeath').length,epSquare:result.state.ep,offered:weirdOptions(result.state,ep.from,ep.to).includes('enpassant'),accepted:epOK,captured:epOK&&!!at(result.state,m('e4'))&&!at(epResult.state,m('e4'))&&at(epResult.state,ep.to)?.id===ep.from};
  base('cold-en-passant',{side,adjacent,source,rapid,seed:7,fen,actions:[step,ep]},expected,actual);
 }
}
const groups=Object.fromEntries(['cold-castling','wall-snow-expiry','cold-en-passant'].map(k=>{const g=rows.filter(r=>r.kind===k);return[k,{cases:g.length,pass:g.filter(r=>r.pass).length,fail:g.filter(r=>!r.pass).length}]}));console.log(JSON.stringify({commit:'4497584ce94ebe0954eb307bae6d5a4451f1ab7d',groups,rows},null,2));

