const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path'),Module=require('node:module');
const repo=process.argv[2]||process.cwd();
const sha=cp.execFileSync('git',['-C',repo,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(sha!=='7033b55d910241110c26567e7fc1e34aa8a5b473')throw Error('unrecognised target '+sha);
const esbuild=require(require.resolve('esbuild',{paths:[repo]}));
const code=esbuild.buildSync({absWorkingDir:repo,write:false,platform:'node',format:'cjs',bundle:true,stdin:{resolveDir:path.join(repo,'shared/src/weird'),contents:"export * from './index';export {withHand,TEST_DECK} from './cards/test-utils';"}}).outputFiles[0].text;
const mod=new Module('qa-runtime');mod._compile(code,'qa-runtime.cjs');
const E=mod.exports,rows=[];
const add=(id,color,fen,actions,expected,actual,extra={})=>rows.push({id,color,seed:7,fen,actions,expected,actual,...extra});
const ok=r=>!!r&&r!=='forbidden',sides=['w','b'],brief=s=>({turn:s.turn,energy:s.cards[s.turn].energy,played:s.cards[s.turn].played});
const init=E.newWeirdGame({w:{},b:{}},{seed:7,decks:{w:E.TEST_DECK,b:E.TEST_DECK}});
const follow=E.playAction(init,{from:'e2',to:'e4'});if(!ok(follow))throw Error('starter move rejected');
for(const side of sides){
const mir=side==='b',other=mir?'w':'b',m=s=>mir?s[0]+(9-Number(s[1])):s;
const full=(w,b)=>mir?b:w;
const fen=full('7k/p7/8/8/8/8/P7/K7 w - - 0 1','k7/p7/8/8/8/8/P7/7K b - - 0 1');
const base=(hand,extra={},f=fen)=>E.withHand(E.weirdFromFen(f),side,hand,{energy:4,...extra});
const a=(square,i=0)=>({card:'cool',hand:i,targets:[square]});
const s=base(['cool','cool']);const f=a(m('a2')), f2=a(m('a7'));
const r=E.playAction(s,f);if(!ok(r))throw Error('valid cool rejected '+side);
const re=E.playAction(r.state,f2);
add('C1-N-cast',side,fen,[f,f2],{results:[true,true],turn:side,castCosts:[1,1]}, {results:[true,ok(re)],energyBefore:s.cards[side].energy,energyAfterFirst:r.state.cards[side].energy,turnAfterFirst:r.state.turn,reasonSecond:E.cardBlocked(r.state,'cool')},{fixture:{hand:['cool','cool'],energy:4}});
for(const [label,action] of [['emptySquare',a(m('d4'))],['badHand',a(m('a2'),2)]]){const j=JSON.stringify(s),v=E.playAction(s,action);add('C3-'+label,side,fen,[action],{rejected:true,inputUnchanged:true,engineEvents:0},{rejected:!ok(v),inputUnchanged:j===JSON.stringify(s),engineEvents:ok(v)?v.events.length:0},{fixture:{hand:['cool','cool'],energy:4}});}
const p=base(['cool'],{played:10}),v=E.playAction(p,f);
add('C5-11th',side,fen,[f],{accepted:true,playedAfter:11},{accepted:ok(v),blocked:E.cardBlocked(p,'cool')},{fixture:{hand:['cool'],energy:4,played:10}});
const zero=base(['cool'],{energy:0});const z=E.playAction(zero,f);add('N-zero',side,fen,[f],{accepted:false},{accepted:ok(z),energyAfter:ok(z)?z.state.cards[side].energy:null},{fixture:{hand:['cool'],energy:0}});
const fog=base(['fog']),fogAction={card:'fog',hand:0};const q=E.playAction(fog,fogAction);add('C2-paid-control',side,fen,[fogAction],{turnAfter:other,accepted:true},{turnAfter:ok(q)?q.state.turn:null,accepted:ok(q)},{fixture:{hand:['fog'],energy:4}});
for(const secondary of [false,true]){const cf=full(secondary?'7k/8/8/8/8/8/7r/K6r w - - 0 1':'7k/8/8/8/8/8/8/K6r w - - 0 1',secondary?'k6R/7R/8/8/8/8/8/7K b - - 0 1':'k6R/8/8/8/8/8/8/7K b - - 0 1');
const t=base(['cool'],{},cf),c=a(m('h1')),u=E.playAction(t,c);
const tst=E.cardTargets(t,'cool',true).some(x=>x.join()===m('h1')); const after = ok(u)?{inCheck:E.weirdInCheck(u.state),moves:E.weirdLegalMoves(u.state).length}:null;
add(secondary?'C4-free-only-rescue':'C4-free-check-control',side,cf,[c],{over:false,accepted:true,inCheckAfter:false},{over:E.weirdStatus(t).over,reason:E.weirdStatus(t).reason??null,inCheck:E.weirdInCheck(t),boardMoves:E.weirdLegalMoves(t).length,availableTarget:tst,accepted:ok(u),after},{fixture:{hand:['cool'],energy:4}});}
const first=mir?follow.state:init;add('N-first-own-turn',side,'starting position',mir?[{from:'e2',to:'e4'}]:[],{energy:4},{turn:first.turn,energy:first.cards[side].energy},{fixture:{seed:7,decks:'balanced both'}});
}
const metadata={sha,seed:7,cardCodes:E.CARD_CODES,limits:{deck:E.DECK_SIZE,copies:E.MAX_COPIES,hand:E.HAND_LIMIT,cap:E.MAX_PLAYED},notes:'Fixture hands/counters/energy injected; playAction/weirdStatus public. Legacy energy raw units (half-points), before/after equality checks only. Counts are directed probes, not games; UI and cancel interactions not tested.',rows};console.log(JSON.stringify(metadata,null,2));