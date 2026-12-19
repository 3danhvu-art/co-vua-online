// QA: exploratory C4 x C11/C12. Run: node cross.cjs <checkout> <verified-SHA>. Requires esbuild in checkout or NODE_PATH.
const cp=require('node:child_process'),path=require('node:path'),Mod=require('node:module'),assert=require('node:assert/strict');
const repo=path.resolve(process.argv[2]||'.'),sha=cp.execFileSync('git',['-C',repo,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
const ref=process.argv[3]||'7033b55d910241110c26567e7fc1e34aa8a5b473';assert.equal(sha,ref);
const esbuild=require(require.resolve('esbuild',{paths:[repo,...Mod.globalPaths]}));
const bundle=esbuild.buildSync({absWorkingDir:repo,write:false,platform:'node',format:'cjs',bundle:true,stdin:{resolveDir:path.join(repo,'shared/src/weird'),contents:"export * from './index';export {withSeen} from './game';export {withHand} from './cards/test-utils';"}}).outputFiles[0].text;
const mod=new Mod('qa-runtime');mod._compile(bundle,'qa-runtime.cjs');const E=mod.exports;
const flip=p=>p===p.toLowerCase()?p.toUpperCase():p.toLowerCase(),ok=r=>Boolean(r&&r!=='forbidden'),types=['solo','empty','inert','paid-alternative','board-alternative'],rows=[];
const boardText=(entries,mirror)=>{const b=Array.from({length:8},()=>Array(8).fill('1'));for(const [sq,p] of entries){const r=Number(sq[1]);b[mirror?r-1:8-r][sq.charCodeAt(0)-97]=mirror?flip(p):p;}return b.map(r=>r.join('').replace(/1+/g,m=>String(m.length))).join('/');};
for(const mirrored of [false,true]) for(const mech of ['ordinary','castle-K','castle-Q','force-pass-K','force-pass-Q'])for(const ward of [false,true])for(const mode of types){
 const castle=mech!=='ordinary',force=mech.startsWith('force'),short=mech.endsWith('K'),side=mirrored?(castle?'b':'w'):(castle?'w':'b'),def=side==='w'?'b':'w';
 const sq=s=>mirrored?s[0]+(9-Number(s[1])):s;
 const pieces=!castle?[['a1','K'],['f3','P'],['g8','k'],['e2','r'],['h2','r']]:short?[['e1','K'],['h1','R'],['h2','R'],['a1','k'],['f4','p']]:[['e1','K'],['a1','R'],['a2','R'],['h1','k'],['c4','p']];
 const boardDef=!castle?'b3':short?'b3':'g3';if(mode==='board-alternative')pieces.push([boardDef,castle?'n':'R']);
 const from=sq(!castle?'e2':short?'h1':'a1'),checker=sq(!castle?'e1':short?'f1':'d1'),checkerAction=!castle?{from,to:checker}:{from:sq('e1'),to:sq(short?'g1':'c1'),via:force?'forceCastle':'castle'};
 const quiet=!castle?{from:sq('f3'),to:sq('f4')}:{from:sq(short?'f4':'c4'),to:sq(short?'f3':'c3')},right=castle?(short?'K':'Q'):'-',fen=boardText(pieces,mirrored)+' '+side+' '+(mirrored?right.toLowerCase():right)+' - 0 1';
 const hand={solo:['cool'],empty:[],inert:['expose'],'paid-alternative':['cool','reinforce'],'board-alternative':['cool']}[mode];
 let s=({...E.weirdFromFen(fen),ruleset:4});const board=[...s.board],i=E.parseSquare(from);board[i]={...board[i],abilities:[...(ward?['shield']:[]),...(force?['castle']:[])]};s=E.withHand(E.withHand({...s,board},side,[],{energy:4}),def,hand,{energy:4});
 const listed=(s,a)=>E.weirdLegalMoves(s).some(m=>E.nameOf(m.from)===a.from&&E.nameOf(m.to)===a.to&&(!a.via||a.via===m.kind));
 const state=r=>ok(r)?{turn:r.state.turn,status:E.weirdStatus(r.state),inCheck:E.weirdInCheck(r.state),notation:r.notation,ward:r.state.board[E.parseSquare(checker)]?.labWard??null}:null;
 const attackListed=listed(s,checkerAction),r=E.playAction(s,checkerAction),pass={from:checker,to:checker},passListed=force&&ok(r)?listed(r.state,pass):null;
 const after=force&&ok(r)?E.playAction(r.state,pass):r,complete=ok(after),shot=state(after),c={card:'cool',hand:0,targets:[checker]},cool=complete&&hand.includes('cool')?E.playAction(after.state,c):null,follow=ok(cool)?E.playAction(cool.state,quiet):null;
 const expectedHasRescue=!['empty','inert'].includes(mode),expectedComplete=!ward||expectedHasRescue;
 const verdict=expectedComplete?complete&&(expectedHasRescue?shot.inCheck&&!shot.status.over&&ok(cool)&&cool.state.turn===def&&!E.weirdInCheck(cool.state)&&ok(follow)&&follow.state.turn===side:shot.status.over&&shot.status.reason==='checkmate'):( !complete );
 rows.push({mech,side,def,mode,ward,seed:7,fen,hand,checker,checkerAction,...(force?{pass}:{}),quiet,coolAction:c,expected:{complete:expectedComplete,afterCompletion:expectedComplete?(expectedHasRescue?'check, cool accepted + retain turn, quiet hands turn over':'checkmate'):'protected mating sequence must not complete'},actual:{attackListed,attackAccepted:ok(r),attack:state(r),passListed,complete,after:shot,coolAccepted:ok(cool),afterCool:state(cool),quietAccepted:ok(follow),turnAfterQuiet:state(follow)?.turn??null},verdict:verdict?'PASS':'FAIL'});
}
const controls=[];for(const cfg of rows.filter(x=>!x.ward&&x.mode==='solo')){
 const {mech,side,def,checker,fen,checkerAction:a,pass,quiet}=cfg,rank1=Number(quiet.from[1]),step=def==='w'?1:-1,earlyPawn=quiet.from[0]+(rank1-step);
 const s0=({...E.weirdFromFen(fen),ruleset:4}),board=[...s0.board],idx=E.parseSquare(quiet.from),ear=E.parseSquare(earlyPawn);assert.equal(board[ear],null);board[ear]=board[idx];board[idx]=null;
 const from=mech==='ordinary'?a.from:(mech.endsWith('K')?'h':'a')+a.from[1];
 if(pass){const i=E.parseSquare(from);board[i]={...board[i],abilities:['castle']};}
 const start=E.withHand(E.withHand({...s0,board,turn:def},side,[],{energy:4}),def,['cool'],{energy:4});
 const seq=[{card:'cool',hand:0,targets:[from]},{from:earlyPawn,to:quiet.from},a,...(pass?[pass]:[]),quiet];
 const seen=[];let s=start,finalBoard=null;
 for(const [j,action] of seq.entries()){const r=E.playAction(s,action);if(!ok(r)){seen.push({action,accepted:false});break;}s=r.state;seen.push({action,accepted:true,inCheck:E.weirdInCheck(s),over:E.weirdStatus(s).over,turn:s.turn,notation:r.notation});if(j===seq.length-2)finalBoard=s.board.map(p=>p?p.color+p.type:null);}
 const rb=({...E.weirdFromFen(fen),ruleset:4}),referenceBoard=[...rb.board];if(pass){const ix=E.parseSquare(from);referenceBoard[ix]={...referenceBoard[ix],abilities:['castle']};}
 let normal=E.withHand(E.withHand({...rb,board:referenceBoard},side,[],{energy:4}),def,['cool'],{energy:4});for(const ac of [a,...(pass?[pass]:[])]){const r=E.playAction(normal,ac);assert.ok(ok(r));normal=r.state;}
 const same=JSON.stringify(finalBoard)===JSON.stringify(normal.board.map(p=>p?p.color+p.type:null)),pre=seen[seq.length-2],last=seen[seq.length-1];
 controls.push({scope:'pre-chill on real turn, same final piece-type/color/square occupancy as late-chill reference (not same state or timing)',seed:7,mech,side,def,fenAtLateChill:fen,movedPawnBackTo:earlyPawn,sequence:seen,sameBoard:same,afterWarm:E.weirdStatus(normal),warmInCheck:E.weirdInCheck(normal),verdict:same&&pre?.inCheck===false&&pre?.over===false&&last?.accepted&&last?.turn===side&&E.weirdInCheck(normal)?'PASS':'FAIL'});}
console.log(JSON.stringify({sha,seed:7,controls,scope:'Synthetic FEN with native actions, both colors, ruleset 4 equipped shield (synthetic FEN), forceCastle pass is tested as composite; no claim about production, balance, actual loadout or self-play.',rows}));

