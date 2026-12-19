import {join,resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
async function main(){
const [root,folder,howMany='5000',mode='qa']=process.argv.slice(2);if(!root||!folder) throw Error('usage: tsx runner.ts RUNTIME_ROOT OUTPUT_DIR [games] [qa|legacy-control]');
const imp=(p:string)=>import(pathToFileURL(join(resolve(root),'shared/src/weird',p+'.ts')).href);
const {setup,at}=await imp('test-utils'),{withSeen,legalMoves,weirdStatus,playAction}=await imp('game'),{nameOf,parseSquare}=await imp('board');
const nn=Number(howMany), CAP=32, rows:any[]=[], examples:any={}, tallies:any={};const groups:any={};let partialMismatch=0,falseDraw=0,dualRightBad=0,actualLost=0,tailDeviation=0,castleAtt=0,terminal=0,capped=0,noAction=0,actions=0,firstAccepted=0;
const add=(k:string)=>tallies[k]=(tallies[k]||0)+1;
for(let id=0;id<nn;id++){
 const pair=Math.floor(id/2), black=id%2===1, flip=(n:string)=>n[0]+(black?9-Number(n[1]):n[1]);
 const side=black?'b':'w', variant=mode==='legacy-control'?(['bare','oldShield','oldShieldBreak'][pair%3]):(['bare','oldShield','shield','rebound','oldShieldBreak','shieldBreak','reboundBreak'][pair%7]);
 const protectedPiece=variant!=='bare', through=variant.endsWith('Break'), blocked=protectedPiece&&!through;
 const mask=mode==='legacy-control'?0:Math.floor(pair/7)%3;
 const initialClock=[0,23,98,99][Math.floor(pair/(mode==='legacy-control'?3:21))%4];
 const corner=flip((Math.floor(pair/84)%2?'h':'a')+(Math.floor(pair/168)%2?'8':'1'));
 const corSide=corner[1]==='1'?'w':'b', right=corSide+(corner[0]==='a'?'q':'k');
 const a=flip('c3'),v=flip('d5'), seed=194003+pair;
 let rng=seed>>>0;const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
 const wp=pair%2?'1P3PP1':'1P4P1', bp=pair%2?'1pp3p1':'1p4p1';
 const wranks=['r3k2r',bp,'8','3p4','8','2N5',wp,'R3K2R'];
 const board=(black?wranks.slice().reverse().map(x=>x.replace(/[a-zA-Z]/g,c=>c===c.toLowerCase()?c.toUpperCase():c.toLowerCase())):wranks).join('/');
 const fen=board+' '+side+' KQkq - '+initialClock+' 64';const abil:any={},patch:any={};
 if(/oldShield/.test(variant))abil[v]=['shield'];if(through)abil[a]=['break'];if(['rebound','reboundBreak','shield','shieldBreak'].includes(variant))abil[v]=[variant.startsWith('rebound')?'rebound':'shield'];
 if(mask)patch[corner]={labPoison:mask===2?96:95};
 let state={...setup(fen,abil,patch),ruleset:4};
 if(mask)state={...state,labDisease:{ply:64,tiles:[{kind:'corrosion',square:parseSquare(corner),left:1}]}};
 state=withSeen(state);
 const first={from:a,to:v}, play=(s:any,m:any)=>playAction(s,m); const result=play(state,first);
 if(!result||result==='forbidden')throw Error('unexpected first rejection '+JSON.stringify({id,fen,variant,mask}));
 firstAccepted++;actions++;
 const pre=state;state=result.state;const log:any[]=[first];const died=mask===2,expectedHalf=died||!blocked?0:initialClock+1;
 const got=weirdStatus(state),reason=got.over?got.reason:'ongoing';
 const expectedFifty=expectedHalf>=100, actualFifty=reason==='fifty';if(!expectedFifty&&actualFifty)falseDraw++;
 const cornerLive=!!at(state,corner),rightSummary=Object.entries(state.castling).filter(([k,val])=>!val).map(([k])=>k).sort();
 const expectedRights=died?[right]:[];
 const rightsOK=JSON.stringify(expectedRights)===JSON.stringify(rightSummary);
 const captureOK=(at(state,v)?.id===(blocked?v:a)) && ((!!at(state,a))===blocked);
 const lossEvent=result.events.some((e:any)=>e.type==='labDisease'&&e.effect==='lost'&&e.piece===corner);if(lossEvent)actualLost++;
 const stun=variant.startsWith('rebound');
 const stunOK=!!at(state,blocked?a:v)?.labStun===stun;
 const initialFENOK=!weirdStatus(pre).over;
 const errs=[!initialFENOK&&'terminal-start',!captureOK&&'capture',!stunOK&&'retaliation',cornerLive===died&&'survival',lossEvent!==died&&'weather-event',!rightsOK&&'C10',state.halfmove!==expectedHalf&&'C8-clock',expectedFifty!==actualFifty&&'C8-status'].filter(Boolean);
 for(const e of errs)add(e as string);if(!rightsOK)dualRightBad++;if(errs.length)partialMismatch++;
 const gr=groups[variant]??={n:0,mismatch:0,falseFifty:0,poisonDeaths:0};
 gr.n++;gr.mismatch+=Number(!!errs.length);gr.falseFifty+=Number(!expectedFifty&&actualFifty);gr.poisonDeaths+=Number(died);
 const key=variant+':'+mask+':'+side+':'+(actualFifty?'fifty':'other');
 if(!examples[key])examples[key]={id,seed,fen,abilities:abil,patch,labDisease:pre.labDisease,action:first,expected:{cornerLive:!died,disabledCastling:expectedRights,halfmove:expectedHalf,fifty:expectedFifty,blocked,stun},actual:{cornerLive,disabledCastling:rightSummary,halfmove:state.halfmove,reason,events:result.events},errors:errs};
 let steps=1;let stop='';let castle=0;
 while(steps<CAP){const st=weirdStatus(state);if(st.over){stop=st.reason;break;}
 const options=legalMoves(state).slice().sort((l:any,r:any)=>{const desc=(m:any)=>flip(nameOf(m.from))+flip(nameOf(m.to))+m.kind+(m.promotion??'');return desc(l).localeCompare(desc(r),'en')});
 let next=null, action:any=null;const offset=Math.floor(random()*options.length);
 for(let delta=0;delta<options.length;delta++){const m=options[(offset+delta)%options.length];const opt={from:nameOf(m.from),to:nameOf(m.to),via:m.kind,...(m.promotion?{promotion:m.promotion}:{})};
 const out=play(state,opt);if(out&&out!=='forbidden'){action=opt;next=out;if(m.kind==='castle')castle++;break;}}
 if(!next){stop='no-accepted-action';break;}
 if(next.events.some((e:any)=>e.type==='labDisease'&&e.effect==='lost')&&next.state.halfmove!==0)tailDeviation++;
 steps++;actions++;log.push(action);state=next.state;
 }
 const end=weirdStatus(state);if(!stop)stop=end.over?end.reason:'cap';
 if(stop==='cap')capped++;else if(stop==='no-accepted-action')noAction++;else terminal++;
 castleAtt+=castle;
 const sig=createHash('sha256').update(JSON.stringify(log)).digest('hex').slice(0,16);
 rows.push([id,seed,side,variant,mask,corner,initialClock,expectedHalf,result.state.halfmove,reason,errs.join('+')||'-',steps,stop,sig]);
}
const sha=createHash('sha256').update(JSON.stringify(rows)).digest('hex');
const summary={games:nn,cap:CAP,firstAccepted,actions,initialMatches:nn-partialMismatch,initialMismatches:partialMismatch,falseFiftyAtFirstAction:falseDraw,poisonDeathsAtFirstAction:actualLost,incorrectCastlingRights:dualRightBad,tailDeathClockAnomalies:tailDeviation,actualCastlesInTail:castleAtt,terminal,capped,noAcceptedContinuation:noAction,errors:tallies,groups,rowDigest:sha};
writeFileSync(join(folder,mode+'-summary.json'),JSON.stringify(summary,null,2)+'\n');writeFileSync(join(folder,mode+'-examples.json'),JSON.stringify(Object.values(examples),null,2)+'\n');
writeFileSync(join(folder,mode+'-games.csv'),'id,seed,turn,guard,corrosion_0off_1survives_2dies,corner,clock_before,clock_expected,clock_actual,initial_status,initial_errors,board_actions,stop,trajectory_sha256_prefix\n'+rows.map(r=>r.join(',')).join('\n')+'\n');
console.log(JSON.stringify(summary));
}
main().catch(e=>{console.error(e);process.exitCode=1});

