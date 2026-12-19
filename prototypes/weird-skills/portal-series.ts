// Deterministic exercise, not Elo: same legal capture-first + seeded tie-break bot on both sides.
// Build this script with esbuild --bundle --platform=node, run with node. Outputs replayable JSON.
import { boardFromFen,nameOf } from '../../shared/src/weird/board';
import { legalMoves,playWeird,weirdStatus,withSeen } from '../../shared/src/weird/game';
import { nextInt,pickSquares } from '../../shared/src/weird/weather/rng';
import { gateCount,flipRank, type GatePair } from '../../shared/src/weird/weather/portalLab';
import { mirrorFen } from './lab';
const cases=[
 {phase:'khai',ply:0,fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'},
 {phase:'trung',ply:45,fen:'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 10'},
 {phase:'tan',ply:80,fen:'8/6k1/2p2p1p/1p1r4/3R4/1P3P1P/5KP1/8 w - - 0 31'},
];
const values={p:1,n:3,b:3,r:5,q:9,k:0,z:1};
const rounds=[];
for(const conf of cases)for(const seed of [7,19,86,417])for(const on of [false,true])for(const flip of [false,true]){
 const t=(n:number)=>flip?flipRank(n):n, init=boardFromFen(flip?mirrorFen(conf.fen):conf.fen);
 const exclude=new Set(init.board.flatMap((p,i)=>p?[t(i)]:[])); // already-open snapshot, no synthetic simultaneous births
 const [ends,rng]=pickSquares(seed,gateCount(conf.ply),exclude);
 const pairs:GatePair[]=ends.flatMap((x,i)=>i%2?[]:[[t(x),t(ends[i+1])] as GatePair]);
 let s=withSeen({...init,...(on&&{labPortal:{seed,rng,ply:conf.ply,left:10,pairs,mirrored:flip||undefined}})});
 let botRng=(seed^0x12f81)>>>0,arrivals=0,lost=0;
 const actions:string[]=[];
 for(let i=0;i<120&&!weirdStatus(s).over;i++){
  const moves=legalMoves(s);if(!moves.length)throw new Error('No moves without adjudication');
  const scored=moves.map(m=>{const v=m.kind==='enpassant'?1:values[s.board[m.to]?.type??'k'];
   return {m,value:v*10+(m.promotion?values[m.promotion]:0),key:[nameOf(t(m.from)),nameOf(t(m.to)),m.promotion??'-',m.kind].join(':')};});
  const best=Math.max(...scored.map(x=>x.value));const options=scored.filter(x=>x.value===best).sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
  const [k,next]=nextInt(botRng,0,options.length-1);botRng=next;const m=options[k].m;
  const input={from:nameOf(m.from),to:nameOf(m.to),via:m.kind,promotion:m.promotion};
  const r=playWeird(s,input);if(!r||r==='forbidden')throw new Error('Rejected generated action '+JSON.stringify(input));
  if(on&&r.state.labPortal?.ply!==conf.ply+i+1)throw new Error('shared ply mismatch');
  if(r.state.board.filter(p=>p?.type==='k').length!==2)throw new Error('King loss');
  if(r.state.labPortal?.hold)throw new Error(r.state.labPortal.hold);
  for(const e of r.events)if(e.type==='labPortal'){if(e.effect==='arrived')arrivals++;if(e.effect==='lost')lost++;}
  actions.push(input.from+input.to+(m.promotion??''));s=r.state;
 }
 const status=weirdStatus(s);
 rounds.push({phase:conf.phase,fen:flip?mirrorFen(conf.fen):conf.fen,seed,portal:on,colorMirror:flip,
  pairs:on?pairs.map(p=>p.map(nameOf)):[],actions,plies:actions.length,arrivals,lost,result:status.over?status.reason:'limit120',winner:status.over?status.winner:null});
}
console.log(JSON.stringify({method:'3 FEN × 4 seeds × 2 colors × with/without single 10-ply portal wave. No cards. Capture-first seeded opponent, 120-ply cap. Not a balance rating.',rounds},null,2));
