import {setup,at} from './shared/src/weird/test-utils';
import {withCards} from './shared/src/weird/cards/test-utils';
import {parseSquare,nameOf} from './shared/src/weird/board';
import {playAction,withSeen,labShieldSacrificeMoves,weirdInCheck,weirdStatus} from './shared/src/weird/game';
import {hiddenFrom} from './shared/src/weird/cards/hidden';
const rows:any[]=[];
const flip=(fen:string)=>{const [b,t,...remaining]=fen.split(' ');return [b.split('/').reverse().join('/').replace(/[a-zA-Z]/g,c=>c===c.toLowerCase()?c.toUpperCase():c.toLowerCase()),t==='w'?'b':'w',...remaining].join(' ');};
for(const color of ['w','b'] as const){const w=color==='w';const opp=w?'b':'w';const s=(n:string)=>w?n:n[0]+(9-Number(n[1]));
for(const surface of ['blocked-a6','blocked-a7','unblocked','clear-visible','checkray-only'] as const)for(const useBreak of [true,false]){
 const alt=surface==='checkray-only';
 let fen=alt?'6R1/8/n7/8/k7/8/8/4K3 w - - 97 25':surface==='blocked-a6'?'R7/8/n7/8/7k/8/8/4K3 w - - 97 25':surface==='blocked-a7'?'R7/n7/8/8/7k/8/8/4K3 w - - 97 25':'R7/8/1n6/8/7k/8/8/4K3 w - - 97 25'; if(!w)fen=flip(fen);
 const from=s(alt?'g8':'a8'),to=s(alt?'a8':'a4'),block=s(surface==='blocked-a7'?'a7':surface==='unblocked'||surface==='clear-visible'?'b6':'a6');
 const st=withCards(withSeen({...setup(fen,{[from]:['shield']}),ruleset:4}),c=>({...c,fog:surface==='clear-visible'?null:{color:opp,left:3}}));
 const action={from,to,...(useBreak?{breakOwnShield:true as const}:{})};
 const raw=JSON.stringify(st),listed=labShieldSacrificeMoves(st).some(m=>nameOf(m.from)===from&&nameOf(m.to)===to),hidden=hiddenFrom(st,color).has(parseSquare(block)!),r=playAction(st,action),live=r&&r!=='forbidden'?r.state:st;
 const spent=live.board.find(p=>p?.id===from)?.spent.includes('shield')??false; const events=r&&r!=='forbidden'?r.events:[];
 const rejected=r==='forbidden',accepted=!!r&&!rejected;const rejectExpected=useBreak&&surface.startsWith('blocked-');
 const ok=alt?null: raw===JSON.stringify(st)&&(
   rejectExpected? listed&&hidden&&rejected&&!spent&&live.turn===color&&JSON.stringify(live)===raw :
   (accepted&&live.turn===opp&&spent===useBreak&&(!useBreak||weirdInCheck(live))&&(!surface.startsWith('blocked-')||events.some((ev:any)=>ev.type==='bump')))
 );
 rows.push({class:alt?'diagnostic-checkray-not-move-blocker':'asserted',color,surface,fen,seed:7,action,listedSelfBreak:listed,block,hidden,expected:rejectExpected?'forbidden; same entire state':alt?'diagnostic only':'accept, handoff; consume shield only on self-break',actual:r==='forbidden'?'forbidden':r?'accepted':'null',turn:live.turn,spent,halfmove:live.halfmove,check:weirdInCheck(live),sameState:JSON.stringify(live)===raw,inputImmutable:JSON.stringify(st)===raw,events,ok});
}}
console.log(JSON.stringify({head:'f04c9cbf37cf056b7125dc5746e40bcaf343ca71',merge:'dfac33be772c21dc4b0a48c12d3b7dee75406f55',rows},null,2));
