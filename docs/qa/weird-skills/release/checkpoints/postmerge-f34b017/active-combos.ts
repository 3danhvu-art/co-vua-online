import {parseSquare,nameOf} from './shared/src/weird/board';
import {weirdFromFen,withSeen,weirdStatus,weirdTargets,legalMoves,playWeird} from './shared/src/weird/game';
import {weirdView} from './shared/src/weird/view';
import {withCards} from './shared/src/weird/cards/test-utils';

const q=(s:string)=>parseSquare(s)!; const rows=[];
for(const mirror of [false,true]){
 const c=(s:string)=>mirror?s[0]+(9-Number(s[1])):s, opponent=mirror?'b':'w', mover=mirror?'w':'b';
 const fen=mirror?'8/7p/8/8/r7/8/2k5/K7 w - - 0 1':'k7/2K5/8/R7/8/8/7P/8 b - - 0 1';
 for(const form of ['plain','fog','decoy','both']){
 const b=weirdFromFen(fen);const g=withSeen({...b,ruleset:4,gambleRng:7,board:b.board.map((p,i)=>p&&i===q(c('a5'))?{...p,abilities:['gambler'],gamble:[]}:p)});
 const fake=form==='decoy'||form==='both',fog=form==='fog'||form==='both';
 const s=withCards(g,cards=>({...cards,fog:fog?{color:opponent,left:4}:null,ghost:fake?{color:opponent,turns:2,at:{[c('h2')]:q(c('h3'))},pieceId:c('h2')}:null}));
 const view=weirdView(s,mover),trueList=legalMoves(s).map(x=>nameOf(x.from)+nameOf(x.to)).sort(),from=c('a8'),to=c('a7');
 const listed=weirdTargets(s,from).some(t=>t.to===to), r=playWeird(s,{from,to});
 const must=[false,[from+to],true,true,false,!fog&&!fake,fake], actual=[weirdStatus(s).over,trueList,listed,r!==null&&r!=='forbidden'&&r.state.board[q(to)]?.type==='k'&&r.state.turn===opponent,view.board[q(c('a5'))]?.abilities.includes('gambler'),!!view.board[q(c('h2'))],!!view.board[q(c('h3'))]];
 rows.push({fen,mirror,form,turn:mover,from,to,must,actual,pass:JSON.stringify(actual)===JSON.stringify(must)});
 }}
console.log(JSON.stringify({description:'8 native diagnostic extension rows of historical sole-escape; plain, active Fog, opponent decoy, both. Decoy/fog state injected, no claim about natural frequency or physical touch.',count:rows.length,passed:rows.filter(r=>r.pass).length,rows},null,2));
