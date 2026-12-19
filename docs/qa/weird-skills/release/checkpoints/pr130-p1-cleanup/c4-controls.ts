import { weirdFromFen, weirdStatus, legalMoves, labShieldSacrificeMoves, playAction, withSeen, weirdInCheck } from './shared/src/weird/game';
import { nameOf, parseSquare } from './shared/src/weird/board';
import { blessCanAct, hasLegalMove } from './shared/src/weird/moves';
import { chooseBotTurn } from './shared/src/weird/bot/levels';
import { weirdHintSnapshot } from './shared/src/weird/view';
const flipped=(s:string)=>s.replace(/[a-zA-Z]/g,p=>p===p.toLowerCase()?p.toUpperCase():p.toLowerCase()).split('/').reverse().join('/');
const rows:any[]=[];
for(const mirror of [false,true]) for(const control of ['actual','already-cleansed','no-blessing','extra-pawn']){
const rawfen='r5nk/5K2/5NP1/8/8/8/'+(control==='extra-pawn'?'P7':'8')+'/4rr2';
const fen=(mirror?flipped(rawfen):rawfen)+' '+(mirror?'b':'w')+' - - 0 1';
const c=(a:string)=>mirror?a[0]+(9-Number(a[1])):a;
const {seen:_,...s0}=weirdFromFen(fen);
const board=s0.board.map((p,i)=>p?{...p,...(i===parseSquare(c('g6'))?{abilities:['shield'],fear:control==='already-cleansed'?0:2}:i===parseSquare(c('f6'))&&control!=='no-blessing'?{abilities:['bless'],...(control==='already-cleansed'?{spent:['bless']}:{})}:{})}:p);
const s=withSeen({...s0,ruleset:4,board} as any);
const status=(ss:any)=>({status:weirdStatus(ss),inCheck:weirdInCheck(ss),turn:ss.turn,blessCanAct:blessCanAct(ss),hasLegalMove:hasLegalMove(ss),ordinary:legalMoves(ss).map(m=>[nameOf(m.from),nameOf(m.to)]),sb:labShieldSacrificeMoves(ss).map(m=>[nameOf(m.from),nameOf(m.to)]),bot:chooseBotTurn(weirdHintSnapshot(ss),'medium',{random:()=>0,now:()=>0,maxNodes:25})});
const b=playAction(s,{bless:c('f6')});const s1=b&&b!=='forbidden'?b.state:s;
const fin=playAction(s1,{from:c('g6'),to:c('g7'),breakOwnShield:true});
rows.push({control,mirror,fen,cast:{bless:c('f6')},sacrifice:{from:c('g6'),to:c('g7'),breakOwnShield:true},initial:status(s),castAccepted:!!b&&b!=='forbidden',castResult:b&&b!=='forbidden'?status(b.state):null,afterSacrifice:fin&&fin!=='forbidden'?weirdStatus(fin.state):null});}
console.log(JSON.stringify(rows,null,2));
