import type { CardCode, CardInput, Color } from 'shared';
import { CARD } from '../ui/game-data';
import { isReducedMotion } from './cardMotion';
import { launchReviewArt } from './reviewCastArt';
import type { ReviewCastPlacement } from './reviewCastPlan';
import './reviewCast.css';

/** Time until the board, fog, and all approved state-dependent shots become visible. */
export const REVIEW_CAST_MS = 700;
/** The rotating screen remains on the outgoing, private view through the initial impact. */
export const REVIEW_HANDOFF_TAIL_MS = 360;
export type ReviewCastClock = { id:number; startAt:number; impactAt:number; action?:CardInput };

function boardAt(grid: HTMLElement, square: string): DOMRect | null {
  if(!/^[a-h][1-8]$/.test(square))return null;
  return grid.querySelector<HTMLElement>('[data-sq="'+square+'"]')?.getBoundingClientRect()??null;
}

export function launchReviewCard(id:number,index:number,code:CardCode,actor:Color,placement:ReviewCastPlacement,onInterrupt:()=>void) {
  if(isReducedMotion())return null;
  const matches=[...document.querySelectorAll<HTMLElement>('.wcw-card-table .wcw-card-fan .wcw-card-slot[data-hand-index="'+index+'"]')].filter(slot=>{
    const card=slot.querySelector<HTMLElement>('.wcw-gesture-card');
    const b=slot.getBoundingClientRect();
    return card?.dataset.card===code&&b.width>0&&b.height>0&&b.bottom>=0&&b.top<window.innerHeight;
  });
  if(matches.length!==1)return null;
  const slot=matches[0];
  const ownedFace=slot.querySelector<HTMLElement>('.wcw-gesture-card .wcw-card-face');
  const table=slot.closest('.wcw-card-table');
  const grid=table?.querySelector<HTMLElement>('.wcw-card-surface .wcb');
  if(!ownedFace||!table||!grid)return null;
  const board=grid.getBoundingClientRect();
  const ownRect=ownedFace.getBoundingClientRect(), slotRect=slot.getBoundingClientRect();
  if(!board.width||!ownRect.width||!ownRect.height)return null;
  // On desktop the source card can still be docked after a touch release. Start
  // from its actual local image, using the slot only if browser styling is mid-hide.
  const source=ownRect.width>=slotRect.width*.5?ownRect:slotRect;
  const targetSquares=placement.targetSquares;
  const mapped=targetSquares?.map(s=>boardAt(grid,s)).filter((r):r is DOMRect=>!!r?.width&&!!r.height)??null;
  const targets=mapped?.length===targetSquares?.length?mapped:null;
  const rankOne=code==='fog'?boardAt(grid,'a1'):null;
  const fogEdge=rankOne&&mapped?.length===0?((rankOne.top>board.top+board.height/2)===(actor==='w')?'bottom':'top'):undefined;

  const startAt=performance.now(), impactAt=startAt+REVIEW_CAST_MS;
  const root=document.createElement('div');
  root.className='wcw-review-cast';
  root.setAttribute('aria-hidden','true');
  root.inert=true;
  root.dataset.cardCastId=String(id);
  const layer=document.createElement('canvas');
  layer.className='wcw-cast-trail wcw-review-cast-art';
  layer.dataset.cardCastId=String(id);
  layer.dataset.cardImpactMs=String(REVIEW_CAST_MS);
  layer.dataset.cardLaunchKind=targets===null?'neutral':targets.length?'placed':'area';
  const face=document.createElement('div');
  face.className='wcw-review-cast-face';
  face.dataset.reviewCard=code; // existing owner face, never a bot/opponent hand
  face.style.left=source.left+'px';
  face.style.top=source.top+'px';
  face.style.width=source.width+'px';
  face.style.height=source.height+'px';
  // Clone read-only, trusted CardFace markup. It has no events or input role.
  face.append(ownedFace.cloneNode(true));
  root.append(layer,face);
  // The table may itself animate on entry (creating a fixed containing block).
  // The overlay instead belongs to viewport coordinates with matching theme variables.
  const appearance=getComputedStyle(ownedFace);
  for(const k of ['--card-ink-light','--font-pixel','--font-body','--card-gold','--card-gold-hi','--review-cast-card-bg']) {
    const val=appearance.getPropertyValue(k);
    if(val)root.style.setProperty(k,val);
  }
  document.body.append(root);
  let art:ReturnType<typeof launchReviewArt>|null=null;
  let ttl=0;
  let stopped=false;
  const stop=()=> {
    if(stopped)return;
    stopped=true;
    if(ttl)window.clearTimeout(ttl);
    window.removeEventListener('resize',interrupt);
    window.removeEventListener('scroll',interrupt,true);
    art?.stop();
    root.remove();
  };
  const interrupt=()=>{stop();onInterrupt();};
  art=launchReviewArt({layer,face,code,category:CARD[code].category,source,board,targets,
    neutral:targets===null,impactMs:REVIEW_CAST_MS,startAt,...(fogEdge&&{fogEdge}),...(placement.cooling&&{cooling:placement.cooling}),
    motionAllowed:()=>!isReducedMotion(),interrupt});
  // If the scene moves or becomes inaccessible, end only the presentation.
  window.addEventListener('resize',interrupt,{once:true,passive:true});
  window.addEventListener('scroll',interrupt,{once:true,capture:true,passive:true});
  ttl=window.setTimeout(stop,REVIEW_CAST_MS+560);
  return {clock:{id,startAt,impactAt},stop};
}
