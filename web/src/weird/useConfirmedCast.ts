import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isCardAction, type CardInput, type Color, type Played, type WeirdAction, type WeirdState } from 'shared';
import { cardStep } from './cardPresentation';
import { launchReviewCard, REVIEW_CAST_MS, REVIEW_HANDOFF_TAIL_MS, type ReviewCastClock } from './reviewCastLaunch';
import { reviewCastPlacement } from './reviewCastPlan';

type Phase = { id:number; before:WeirdState; actor:Color; action:CardInput; handoff:boolean; beforeImpact:boolean };

/** The replay is persisted immediately. The action clock only stages its presentation. */
export function useConfirmedCast(moves: readonly WeirdAction[]) {
  const clock=useRef<ReviewCastClock|null>(null);
  const live=useRef<ReturnType<typeof launchReviewCard>>(null);
  const timers=useRef<number[]>([]);
  const handoffSeen=useRef<number|undefined>(undefined);
  const [phase,setPhase]=useState<Phase|null>(null);
  const clear=()=>{
    live.current?.stop();
    live.current=null;
    for(const timer of timers.current.splice(0))window.clearTimeout(timer);
  };
  useEffect(()=>()=>clear(),[]);
  const current=phase&&phase.id===moves.length&&moves[phase.id-1]===phase.action?phase:null;
  useLayoutEffect(()=>{
    // Undo, replace, AI batch or reload may never replay stale local art.
    const latest=clock.current;
    if(latest && (latest.id!==moves.length || latest.action!==moves[latest.id-1])){
      clear();
      clock.current=null;
      if(phase)setPhase(null);
    }
    if(handoffSeen.current!==undefined&&handoffSeen.current!==moves.length)handoffSeen.current=undefined;
  },[moves,phase]);

  function commit(previous: WeirdState, action: WeirdAction, result: Played, actor: Color, hotseat: boolean, done: () => void) {
    if(current)return;
    if(!isCardAction(action)){done();return;}
    clear();clock.current=null;
    const plan=cardStep(previous,result,action,actor);
    const id=moves.length+1;
    live.current=launchReviewCard(id,action.hand,action.card,actor,reviewCastPlacement(action.card,plan),()=>{
      if(clock.current?.id!==id)return;
      clear();
      clock.current=null;
      setPhase(p=>p?.id===id?null:p);
    });
    if(!live.current){done();return;}
    clock.current={...live.current.clock,action};
    const handoff=hotseat&&previous.turn!==result.state.turn;
    const staged={id,before:previous,actor,action,handoff,beforeImpact:true};
    setPhase(staged);
    const at=live.current.clock.impactAt;
    const impact=()=>{
      if(handoff){
        handoffSeen.current=id;
        setPhase(p=>p?.id===id?{...p,beforeImpact:false}:p);
      }else setPhase(p=>p?.id===id?null:p);
    };
    timers.current.push(window.setTimeout(impact,Math.min(REVIEW_CAST_MS,Math.max(0,at-performance.now()))));
    if(handoff) timers.current.push(window.setTimeout(()=>{clear();setPhase(p=>p?.id===id?null:p);},
      Math.min(REVIEW_CAST_MS+REVIEW_HANDOFF_TAIL_MS,Math.max(0,at+REVIEW_HANDOFF_TAIL_MS-performance.now()))));
    done();
  }
  return {clock,holding:!!current,privateViewer:current?.handoff?current.actor:undefined,
    stagedBoard:current?.beforeImpact?current.before:undefined,handoffSeen,commit};
}
