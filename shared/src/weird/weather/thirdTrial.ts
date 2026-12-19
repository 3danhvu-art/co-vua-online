import {parseSquare, type WeirdState} from '../board';
import {playAction, type Played, type WeirdAction} from '../game';
import {WeatherDecision,type ThirdPlan} from './thirdTypes';
export type {ThirdPlan} from './thirdTypes';
/** Tests use an explicit cast, never new production odds. Paid/free actions keep their original timing. */
export function playWeatherTrial(before:WeirdState,action:WeirdAction,plan?:ThirdPlan):{ok:true;played:Played}|{ok:false;state:WeirdState;reason:string}{
  const hold=(reason:string)=>({ok:false as const,state:before,reason});
  const w=before.weather;
  if(plan && (!w || (plan.kind==='pillar'?'lava':'disaster')!==w.kind))return hold('lab:wrong-weather');
  if(plan && w?.thirdTrial)return hold('lab:cast-already-queued');
  if(plan && (before.labPortal || before.labDisease))return hold('lab:cross-weather-order');
  if('card' in action && action.card==='cleanse' && action.targets?.some(name=>{
    const i=parseSquare(name);return i!==null && before.board[i]?.labPillarAge!==undefined;
  }))return hold('pillar:cleanse-priority');
  const queued=plan && w ? {...before,weather:{...w,thirdTrial:plan}} : before;
  try { const r=playAction(queued,action);
    return !r||r==='forbidden'?hold('lab:illegal-action'):{ok:true,played:r};
  } catch(e) {if(e instanceof WeatherDecision)return hold(e.message);throw e;}
}
