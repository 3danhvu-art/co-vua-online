import {setup,withWeather,at} from './shared/src/weird/test-utils';
import {makePiece,parseSquare} from './shared/src/weird/board';
import {playAction,withSeen} from './shared/src/weird/game';
const rows=[];
for (const side of ['w','b'] as const)for(const mode of ['return','move'] as const)for(const hole of [true,false]){
const w=side==='w',sq=(t:string)=>w?t:t[0]+(9-Number(t[1])),fen=w?(mode==='return'?'7k/p7/8/8/8/8/1P6/K7 w - - 12 24':'7k/p7/8/8/8/4R3/1P6/K7 w - - 12 24'):(mode==='return'?'k7/1p6/8/8/8/8/P7/7K b - - 12 24':'k7/1p6/4r3/8/8/8/P7/7K b - - 12 24');
const home=sq('h1'),to=sq('e2'),from=sq('e3'),other=sq('f2');
const raw=setup(fen);
const piece={...makePiece(home,side,'r',['rest']),spent:['rest'],shown:['rest'],moved:true};
const st:any=withWeather(withSeen({...raw,ruleset:4,resting:mode==='return'?[{piece,left:0}]:[]}),{kind:'disaster',rng:7,ply:10,next:99,tiles:hole?[{skill:'collapse',squares:[parseSquare(to)!],left:3}]:[]});
const a=mode==='return'?{returnId:piece.id,to}:{from,to},r=playAction(st,a);
if(!r||r==='forbidden')throw Error('first move failed');
const next=(mode==='return')?playAction(r.state,{from:to,to:other}):null;
rows.push({side,mode,hole,fen,seed:7,actions:[a,...(mode==='return'?[{from:to,to:other}]:[])],afterFirst:{turn:r.state.turn,occupant:at(r.state,to)?.type??null,events:r.events},sameTurnEscapeAccepted:!!next&&next!=='forbidden',pieceEscaped:next&&next!=='forbidden'?at(next.state,other)?.type:null});
}console.log(JSON.stringify(rows,null,2));
