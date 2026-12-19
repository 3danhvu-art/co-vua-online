import { parseSquare, nameOf } from './shared/src/weird/board';
import { playWeird, newWeirdGame, weirdFromFen, withSeen, weirdStatus, weirdTargets, legalMoves } from './shared/src/weird/game';
import { weirdView, weirdHintSnapshot } from './shared/src/weird/view';
import { withCards } from './shared/src/weird/cards/test-utils';
import { writeFileSync } from 'node:fs';
const rows:any[]=[]; const idx=(s:string)=>parseSquare(s)!; const ok=(o:any)=>o&&o!=='forbidden';
const mirror=(s:string)=>s[0]+(9-Number(s[1]));const ch=(s:string)=>s===s.toUpperCase()?s.toLowerCase():s.toUpperCase();
for(const flip of [false,true]){
const color=flip?'b':'w', opp=flip?'w':'b',c=(q:string)=>flip?mirror(q):q;
function build(fen:string,patch:Record<string,any>={},seed=549){let [b,t,cr,ep,half,full]=fen.split(' ');if(flip){b=b.split('/').reverse().join('/').replace(/[a-z]/gi,ch);t=t==='w'?'b':'w';cr=cr.replace(/[a-z]/gi,ch);ep=ep==='-'?'-':mirror(ep)}const r=weirdFromFen([b,t,cr,ep,half,full].join(' '));return withSeen({...r,ruleset:4,gambleRng:seed,board:r.board.map((p,i)=>p&&patch[c(nameOf(i))]?{...p,...patch[c(nameOf(i))]}:p)});}
const move=(s:any,a:string,b:string,opt:any={})=>playWeird(s,{from:c(a),to:c(b),...opt});const at=(s:any,q:string)=>s.board[idx(c(q))];
const ga=(vals:number[]=[])=>({abilities:['gambler'],gamble:vals});
function add(test:string,expected:any,actual:any){rows.push({color,test,expected,actual,pass:JSON.stringify(expected)===JSON.stringify(actual)})}
const cases:any[]=[
['rook ordinary capture','7k/8/8/8/3R1p2/8/8/K7 w - - 0 1','d4','f4',[3,2],false,{}],
['rook extraordinary capture','7k/8/5p2/8/3R4/8/8/K7 w - - 0 1','d4','f6',[3,2],true,{}],
['bishop ordinary quiet','7k/8/8/8/3B4/8/8/K7 w - - 0 1','d4','f6',[3,2],false,{}],
['knight extraordinary quiet','7k/8/8/8/3N4/8/8/K7 w - - 0 1','d4','d6',[3,2],true,{}],
['pawn ordinary capture promoting','4r2k/3P4/8/8/8/8/8/K7 w - - 0 1','d7','e8',[2,3],false,{promotion:'n'}],
['pawn extraordinary quiet promoting','7k/3P4/8/8/8/8/8/K7 w - - 0 1','d7','e8',[2,3],true,{promotion:'n'}],
['pawn extraordinary straight capture','7k/8/8/3p4/3P4/8/8/K7 w - - 0 1','d4','d5',[3,2],true,{}],
['pawn ordinary start double','7k/8/8/8/8/8/3P4/K7 w - - 0 1','d2','d4',[2,4],false,{}],
];for(const [label,fen,from,to,queue,show,opt] of cases){const s=build(fen,{[from]:ga(queue)}),r:any=move(s,from,to,opt);const x=ok(r)?at(r.state,to):null;add(label,[true,show,show,show?queue.slice(1):null,queue.slice(1),false],x?[!!x,x.shown.includes('gambler'),r.events.some((e:any)=>e.type==='ability'&&e.ability==='gambler'),at(weirdView(r.state,opp),to).gamble??null,at(weirdView(r.state,color),to).gamble??[],x.spent.includes('gambler')]:[r])}
for (const shown of [false,true])for(const seed of [7,42]) {const s=build('7k/8/8/8/3N4/8/8/K7 b - - 0 1',{d4:{...ga([4]),gambleTurns:4,shown:shown?['gambler']:[]}},seed);const r:any=move(s,'h8','g8');if(!ok(r))throw Error('roll');const ov=at(weirdView(r.state,opp),'d4'),me=at(weirdView(r.state,color),'d4');add('roll '+seed+' shown='+shown,[true,shown,shown,shown,shown,false],[me.gamble.length===2,!!ov.gamble,ov.gambleTurns!==undefined,ov.abilities.includes('gambler'),r.events.some((e:any)=>e.type==='gamble'),me.spent.includes('gambler')]);}
{const s=build('7k/8/5k2/8/3R4/8/8/K7 b - - 0 1'.replace('7k/','8/'),{d4:ga([2])});const r=weirdStatus(s),projected=weirdStatus(weirdView(s,opp)),dst=weirdTargets(s,c('f6')).map(t=>t.to);add('hidden abnormal check truthful warning, no attacker ability, legal escape',[true,false,false,true,true],[!r.over&&r.check,!projected.over&&projected.check,at(weirdView(s,opp),'d4').abilities.includes('gambler'),dst.includes(c('g6')),!!ok(move(s,'f6','g6'))]);}
for(const hasCards of [false,true]){let s=build('k7/2K5/8/R7/8/8/8/8 b - - 0 1',{a5:ga()});if(hasCards)s=withCards(s);const ds=legalMoves(s).map(m=>nameOf(m.from)+nameOf(m.to)).sort(),ts=weirdTargets(s,c('a8')).map(t=>t.to),r=move(s,'a8','a7');add('only true king continuation '+(hasCards?'cards, activation gate':'no cards'),[false,[c('a8')+c('a7')],true,true],[weirdStatus(s).over,ds,ts.includes(c('a7')),!!ok(r)]);}
{const s=build('4k3/p7/8/8/8/8/8/1N1BK2R w - - 0 1',{b1:{abilities:['swap']}});const r:any=move(s,'b1','d1',{via:'swap'}),r2:any=ok(r)&&move(r.state,'a7','a6'),retry=ok(r2)&&move(r2.state,'d1','b1',{via:'swap'});add('swap 1 accepted; second genuinely after reply rejected',[true,true,true,false],[!!ok(r),!!ok(r2),ok(r)&&at(r.state,'d1').spent.includes('swap'),!!ok(retry)]);}
{const s=build('7k/8/8/8/3N4/8/8/K7 w - - 0 1',{d4:{abilities:['scout'],shown:['scout']}});const r:any=move(s,'d4','d6'),r2:any=ok(r)&&move(r.state,'h8','g8'),again:any=ok(r2)&&move(r2.state,'d6','e7');add('scout as passive moves twice after reply',[true,true,false],[!!ok(r),!!ok(again),ok(again)&&at(again.state,'e7').spent.includes('scout')]);}
{const s=build('4k3/8/8/8/8/8/8/4K2R w K - 0 1',{h1:ga([3,2])});const r:any=move(s,'e1','g1',{via:'castle'});add('normal castle carries hidden rook without exposing / consuming its queue',[true,false,[3,2]],[!!ok(r),ok(r)&&at(r.state,'f1').shown.includes('gambler'),ok(r)&&at(r.state,'f1').gamble]);}
{const s=build('7k/8/5p2/8/3R4/8/8/K7 w - - 0 1',{d4:ga([3,2]),f6:{abilities:['shield']}});const r:any=move(s,'d4','f6');const x=ok(r)?at(r.state,'d4'):null;rows.push({color,test:'observation: nonstandard capture attempt absorbed by Shield',position:c('d4')+'x'+c('f6'),reached:false,accepted:!!ok(r),revealed:x?.shown.includes('gambler'),shieldRemains:ok(r)&&!at(r.state,'f6')?.spent.includes('shield'),events:r?.events?.map((e:any)=>e.type),classification:'edge needing interpretation, not counted'});}
}
const result={count:rows.filter(x=>x.pass!==undefined).length,passed:rows.filter(x=>x.pass).length,rows};console.log(JSON.stringify(result,null,2));writeFileSync('lane-gambler.json',JSON.stringify(result,null,2)+'\n');
