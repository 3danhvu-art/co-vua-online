// node /path/to/core.cjs /path/to/checkout (esbuild installed in checkout or via ESBUILD_MODULE)
const fs=require('node:fs'),path=require('node:path');const root=path.resolve(process.argv[2]);const esbuild=require(process.env.ESBUILD_MODULE||path.join(root,'node_modules','esbuild'));
const imports=`import {weirdFromFen,withSeen,weirdStatus,legalMoves,labShieldSacrificeMoves,playAction} from './shared/src/weird/game';import {parseSquare,nameOf} from './shared/src/weird/board';`;
function run(){
  const results=[];const flip=s=>s.split('/').reverse().join('/').replace(/[a-z]/ig,a=>a===a.toUpperCase()?a.toLowerCase():a.toUpperCase());const ok=r=>r&&r!=='forbidden';
  for (const white of [true,false]) for(const kind of ['rescue','no-blessing','used-blessing','already-cleansed','extra-pawn','genuine-mate']){
    const q=s=>white?s:s[0]+(9-Number(s[1]));const foe=white?'b':'w', owner=white?'w':'b';
    const mate=kind==='genuine-mate', fenBoard=mate?'8/8/8/8/8/2k5/1q6/K7':('r5nk/5K2/5NP1/8/8/8/'+(kind==='extra-pawn'?'P7':'8')+'/4rr2');
    const fen=(white?fenBoard:flip(fenBoard))+' '+owner+' - - 0 1';const {seen:_,...init}=weirdFromFen(fen);
    const caster=mate?q('a1'):q('f6'), pawn=q('g6'),dest=q('g7');const act1={bless:caster},act2={from:pawn,to:dest,breakOwnShield:true};
    const s=withSeen({...init,ruleset:4,board:init.board.map((p,i)=>p&&(i===parseSquare(caster)?{...p,abilities:kind==='no-blessing'?[]:['bless'],spent:kind==='used-blessing'||kind==='already-cleansed'?['bless']:[]}:i===parseSquare(pawn)?{...p,abilities:['shield'],fear:kind==='already-cleansed'?0:2}:p))});
    const serialize=JSON.stringify(s),status=weirdStatus(s);const preMoves=legalMoves(s).length,preSB=labShieldSacrificeMoves(s).length;const a=playAction(s,act1);const after=ok(a)?a.state:s;const aft=weirdStatus(after);const postMoves=legalMoves(after).length,postSB=labShieldSacrificeMoves(after).map(m=>nameOf(m.from)+nameOf(m.to));const b=playAction(after,act2);const end=ok(b)?weirdStatus(b.state):null;
    const hold=kind==='no-blessing'||kind==='used-blessing'||mate;const expectedReason=mate?'checkmate':'stalemate';const untouched=serialize===JSON.stringify(s);
    const expected=hold?status.over&&status.reason===expectedReason&&!ok(a)&&!ok(b)&&untouched:!status.over&&(kind==='already-cleansed'?!ok(a):ok(a)&&after.turn===owner&&after.halfmove===s.halfmove&&after.fullmove===s.fullmove)&&(!['already-cleansed','rescue'].includes(kind)||postMoves===0&&postSB.length===1)&&ok(b)&&end?.over&&end.winner===owner&&end.reason==='checkmate'&&untouched;
    results.push({kind,color:owner,seed:null,fen,setup:{caster,pawn,dest},status,preMoves,preSB,castAccepted:!!ok(a),afterTurn:after.turn,afterStatus:aft,postMoves,postSB,acceptedFinal:!!ok(b),end,unchangedInput:untouched,pass:!!expected});
  }
  console.log(JSON.stringify({pass:results.filter(r=>r.pass).length,total:results.length,rows:results},null,2));
}
const code=esbuild.buildSync({stdin:{contents:imports+'\n('+run.toString()+')()',sourcefile:'native-gate.ts',resolveDir:root,loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'}).outputFiles[0].text;new Function('require','module',code)(require,module);
