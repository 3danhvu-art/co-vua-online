import { useEffect, useRef, useState } from 'react';
import { isCardAction, type Color, type Played, type WeirdAction, type WeirdState } from 'shared';
import { CARD } from '../ui/game-data';
import { cardLaunchTargets, cardStep } from './cardPresentation';
import { CARD_CAST_MS, playConfirmedCardLaunch, type CardCastClock } from './cardMotion';

/** Called only after real playAction accepts. No intent preview supplies board locations. */
export function useConfirmedCast(moves: readonly WeirdAction[]) {
  const clock = useRef<CardCastClock | null>(null);
  const live = useRef<ReturnType<typeof playConfirmedCardLaunch>>(null);
  const timer = useRef<number | null>(null);
  const [holding, setHolding] = useState(false);
  const stop = () => {
    live.current?.stop();
    live.current=null;
    if(timer.current!==null)window.clearTimeout(timer.current);
    timer.current=null;
  };
  // Cancel old visual work if the game component is abandoned or reloaded.
  useEffect(() => () => stop(), []);
  const commit = (previous: WeirdState, action: WeirdAction, result: Played, actor: Color, holdForHandoff: boolean, done: () => void, cacheOutgoing?: () => void) => {
    if (timer.current!==null) return;
    if (!isCardAction(action)) { done(); return; }
    live.current?.stop();
    const plan = cardStep(previous,result,action,actor);
    const targets=cardLaunchTargets(plan,action);
    live.current=playConfirmedCardLaunch(moves.length+1,action.hand,action.card,targets,CARD[action.card].category);
    clock.current=live.current?.clock??null;
    if(!holdForHandoff||!live.current||previous.turn===result.state.turn){done();return;}
    // Only hotseat defers showing the next player's screen while the confirmed hand retires.
    // The outgoing rack and game controls are locked for this short visual transition.
    cacheOutgoing?.();
    setHolding(true);
    timer.current=window.setTimeout(()=>{
      timer.current=null;
      setHolding(false);
    },CARD_CAST_MS);
    done();
  };
  return {clock, holding, commit};
}
