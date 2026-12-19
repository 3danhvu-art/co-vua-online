import {weirdFromFen,withSeen,playWeird} from './shared/src/weird/game';
import {parseSquare} from './shared/src/weird/board';
import {weirdView} from './shared/src/weird/view';
const rows:any[]=[];
for (const flip of [false,true]) for(const protection of ['shield','rebound','none'])for(const open of [false,true])for(const breaking of [false,true])for(const kind of ['abnormal','ordinary']) {
const c=(s:string)=>flip?s[0]+(9-Number(s[1])):s;const to=kind==='abnormal'?'f6':'f4';
let fen=kind==='abnormal'?'7k/8/5p2/8/3R4/8/8/K7':'7k/8/8/8/3R1p2/8/8/K7';
if(flip)fen=fen.split('/').reverse().join('/').replace(/[a-z]/gi,ch=> ch===ch.toLowerCase()?ch.toUpperCase():ch.toLowerCase()); fen+=' '+(flip?'b':'w')+' - - 97 25';
const k=(q:string)=>parseSquare(c(q))!;const b=weirdFromFen(fen);const s:any=withSeen({...b,ruleset:4,gambleRng:7,board:b.board.map((p,i)=>p&&(i===k('d4')?{...p,abilities:breaking?['gambler','break']:['gambler'],shown:open?['gambler']:[],gamble:[3,2]}:i===k(to)&&protection!=='none'?{...p,abilities:[protection]}:p))} as any);
const r:any=playWeird(s,{from:c('d4'),to:c(to)});
if(!r||r==='forbidden')throw Error(JSON.stringify({fen,protection,open,breaking,kind}));
const reaches=protection==='none'||breaking;const sight=weirdView(r.state,flip?'w':'b');const dest=reaches?k(to):k('d4');const ownerPiece=r.state.board[dest];const opposing=sight.board[dest];const logged=r.events.filter((e:any)=>e.type==='ability'&&e.ability==='gambler').length;
const expected=[reaches,open||reaches&&kind==='abnormal',open?0:reaches&&kind==='abnormal'?1:0,1,false];const actual=[r.state.board[k(to)].id===s.board[k('d4')].id,opposing.abilities.includes('gambler'),logged,ownerPiece.gamble.length,ownerPiece.spent.includes('gambler')];rows.push({color:s.turn,fen,protection,open,breaking,kind,actual,expected,pass:JSON.stringify(expected)===JSON.stringify(actual)});
}
console.log(JSON.stringify({tests:rows.length,pass:rows.filter(r=>r.pass).length,rows},null,2))
