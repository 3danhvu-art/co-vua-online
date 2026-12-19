import {setup,withWeather,at} from './shared/src/weird/test-utils';
import {withHand} from './shared/src/weird/cards/test-utils';
import {makePiece,parseSquare,nameOf} from './shared/src/weird/board';
import {playAction,withSeen,weirdStatus,weirdInCheck,legalMoves,labShieldSacrificeMoves} from './shared/src/weird/game';
import {returnSquares} from './shared/src/weird/abilities/rest';
import {botFreeAction,botShieldSacrifice} from './shared/src/weird/bot/levels';
const rows:any[]=[];
const flipFen=(fen:string)=>{const [b,t,k,e,n,m]=fen.split(' ');return b.split('/').reverse().join('/').replace(/[a-zA-Z]/g,c=>c===c.toLowerCase()?c.toUpperCase():c.toLowerCase())+' '+(t==='w'?'b':'w')+' '+k+' '+e+' '+n+' '+m;};
for (const color of ['w','b'] as const){
 const wn=color==='w',f=(x:string)=>wn?x:flipFen(x),s=(x:string)=>wn?x:x[0]+(9-Number(x[1]));
 for(const checked of [false,true]) for(const surface of ['plain','hole','hole+shield']){
  const fen=f(checked?'k3r3/8/8/8/8/8/P7/4K3 w - - 99 24':'k7/8/8/8/8/8/P7/4K3 w - - 99 24'),to=s('e2'),id=s('c1'),hole=surface!=='plain',ward=surface==='hole+shield';
  const piece={...makePiece(id,color,'b',ward?['rest','shield']:['rest']),spent:['rest'],shown:['rest'],moved:true};
  const v:any=withWeather(withSeen({...setup(fen),ruleset:4,resting:[{piece,left:0}]} as any),{kind:'disaster',rng:7,ply:10,next:99,tiles:hole?[{skill:'collapse',squares:[parseSquare(to)!],left:3}]:[]});
  const orig=JSON.stringify(v),a={returnId:id,to},idx=parseSquare(to)!,list=returnSquares(v,id).includes(idx),before=weirdStatus(v),bot=botFreeAction(v),r=playAction(v,a);
  const accepted=!!r&&r!=='forbidden',legal=!checked||!hole||ward,shouldDie=accepted&&hole&&!ward;const st=accepted?(r as any).state:v;
  const after={alive:!!at(st,to),half:st.halfmove,ply:st.weather.ply,fallen:st.weather.fallen,ownTurn:st.turn===color,check:weirdInCheck(st),readyCount:st.resting.length,spent:at(st,to)?.spent??[],events:accepted?(r as any).events:[]};
  const ok=JSON.stringify(v)===orig&&before.check===checked&&list===legal&&accepted===legal&&after.ownTurn&&after.ply===10&&after.half===(shouldDie?0:99)&&after.alive===(accepted&&!shouldDie)&&after.fallen===(shouldDie?1:0)&&after.readyCount===(accepted?0:1)&&(!checked||(after.check===!legal))&&(!checked||((bot as any)?.to===to)===legal)&&(!ward||after.spent.includes('shield'));
  rows.push({group:'rest',color,surface,checked,fen,seed:7,input:a,expectedLegal:legal,list,accepted,before,after,bot,inputUnchanged:orig===JSON.stringify(v),ok});
 }
 for(const mode of ['bare','weather','cards','weather-cards','hole-destination']){
  const from=s('g6'),to=s('g7'),fen=f('r5nk/5K2/5NP1/8/8/8/8/4rr2 w - - 0 1');let v:any=withSeen({...setup(fen,{[from]:['shield']}),ruleset:4});
  if(mode.includes('weather')||mode==='hole-destination')v=withWeather(v,{kind:mode==='hole-destination'?'disaster':'ice',rng:7,ply:1,next:99,tiles:mode==='hole-destination'?[{skill:'collapse',squares:[parseSquare(to)!],left:6}]:[]});
  if(mode.includes('cards'))v=withHand(withHand(v,'w',[],{energy:4}),'b',[],{energy:4});
  const a={from,to,breakOwnShield:true as const},orig=JSON.stringify(v),options=labShieldSacrificeMoves(v).map(x=>nameOf(x.from)+nameOf(x.to)),before=weirdStatus(v),bot=botShieldSacrifice(v),r=playAction(v,a),acc=!!r&&r!=='forbidden',expect=mode!=='hole-destination';const after=acc?weirdStatus((r as any).state):null;
  // A live hole prevents the self-break candidate, but an intact shield may absorb the hole on a plain move.
  const ok=options.includes(from+to)===expect &&acc===expect &&(!expect||(!before.over&&after?.over&&after.reason==='checkmate'&&after.winner===color&&(bot as any)?.breakOwnShield===true&&at((r as any).state,to)?.spent.includes('shield'))) &&JSON.stringify(v)===orig;
  rows.push({group:'shield',color,mode,fen,input:a,seed:mode.includes('weather')||mode==='hole-destination'?7:null,options,boardMoves:legalMoves(v).length,accepted:acc,before,after,bot,inputUnchanged:JSON.stringify(v)===orig,ok});
 }
}
console.log(JSON.stringify({runtime:'f04c9cbf37cf056b7125dc5746e40bcaf343ca71',merge:'dfac33be772c21dc4b0a48c12d3b7dee75406f55',cases:rows.length,pass:rows.filter(x=>x.ok).length,rows},null,2));
