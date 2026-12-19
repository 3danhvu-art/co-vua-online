/** Only presented, authorized card outcomes. An accepted card and a visible board impact are separate. */
import { isGhostAction, nameOf, parseSquare, type CardInput, type Color, type Played, type SkillCode, type WeirdAction, type WeirdEvent, type WeirdPiece, type WeirdState, weirdView } from 'shared';
import type { PieceCode } from '../ui/game-data';

export type CardShot = { name: string; squares: string[]; sprite?: PieceCode; pose?: boolean };
export type CardLoop = { name: string; squares: string[]; sprite?: PieceCode; identity: string; epoch?: number };
export type CardVisualPlan = { shots: CardShot[]; fogCast: boolean; loops: CardLoop[]; terrainDelay: string[] };
type StepPlan = { shots: CardShot[]; fogCast: boolean; fogEntrance: boolean; terrainDelay: string[] };
type Status = 'stun'|'chill'|'burn'|'weak'|'fear'|'boost'|'revive';
const effects: readonly Status[] = ['stun','chill','burn','weak','fear','boost','revive'];
const weather = new Set<SkillCode>(['wall','chill','quake','carpet','collapse']);
const participant = (s: WeirdState, viewer: Color | null) => viewer === null ? s : weirdView(s, viewer);
const slot = (s: WeirdState, q: string) => { const i = parseSquare(q); return i === null ? null : s.board[i] ?? null; };
const spriteOf = (p: WeirdPiece): PieceCode => `${p.color}${p.type === 'z' ? 'p' : p.type}`;
const registered = (p?: WeirdPiece | null) => p?.id.startsWith('R') && p.masked && p.wait > 0;
const where = (s: WeirdState, id: string) => {
  const index = s.board.findIndex((p) => p?.id === id);
  return index < 0 ? null : { p: s.board[index]!, sq: nameOf(index) };
};
type CardEvent = Extract<WeirdEvent, { type: 'card' }>;
const cardEvent = (events: readonly WeirdEvent[]) => events.find((e): e is CardEvent => e.type === 'card');
const actualAt = (s: WeirdState, sq: string, id: string) => slot(s,sq)?.id === id;
// A weather tile's location is public; do not use a raw board occupation to guess effects.
const tilesAt = (s: WeirdState, sq: string, except: readonly SkillCode[] = []) => {
  const idx = parseSquare(sq);
  return idx === null ? [] : (s.weather?.tiles ?? []).filter((w) => !except.includes(w.skill) && w.squares.includes(idx));
};
const sameTile = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((s) => b.includes(s));
const affectedWeaken = (p: WeirdPiece, n: WeirdPiece): Status[] => effects.filter((s) => {
  if (p[s] <= 0 || p[s] === n[s]) return false;
  if (s === 'boost' || s === 'revive') return n[s] === p[s] - 1;
  return n[s] === (s === 'burn' ? Math.min(4,p[s]+1) : p[s]+1);
});

export function cardStep(before: WeirdState, transition: Played, action: WeirdAction | undefined, viewer: Color | null): StepPlan {
  const after = transition.state;
  const prev = participant(before,viewer), now = participant(after,viewer);
  const events=transition.events, cast=cardEvent(events), targets=cast?.targets??[];
  const [from,to]=targets, old=from?slot(prev,from):null, next=from?slot(now,from):null;
  const sameTarget=old && next && old.id===next.id ? {old,next}:null;
  const shots: CardShot[] = [];
  const terrainDelay: string[] = [];
  let fogCast = false;
  const add=(name:string,sq:string,sprite?:PieceCode,pose?:boolean) => shots.push({name,squares:[sq],...(sprite&&{sprite}),...(pose&&{pose})});
  // For garrison placements and phantom paths, only the placing player receives a location effect.
  switch (cast?.card) {
    case 'stun': {
      const e=events.find((v) => v.type==='stunned');
      if (from && sameTarget && e?.piece===sameTarget.next.id && sameTarget.next.stun>0) add('card.stun',from,undefined,true);
      break;
    }
    case 'expose':
      for(const e of events) if(e.type==='expose' && actualAt(prev,e.square,e.piece) && actualAt(now,e.square,e.piece))
        add('card.expose',e.square,spriteOf(slot(now,e.square)!));
      break;
    case 'cool':
      if (from && sameTarget) {
        if (sameTarget.old.burn>0 && sameTarget.next.burn<sameTarget.old.burn) add('card.cool.quench',from);
        else if (events.some((e)=>e.type==='chilled' && e.piece===sameTarget.next.id)) add('card.cool.chill',from);
      }
      break;
    case 'cleanse':
      if (from && sameTarget) {
        const removed=effects.filter((s)=>!['boost','revive'].includes(s)&&sameTarget.old[s]>0&&sameTarget.next[s]===0);
        if(removed.length) {
          const burst=removed.includes('burn') ? (removed.includes('stun')?'.both':'.burn') : removed.includes('stun')?'.stun':'';
          add(`card.cleanse${burst}`,from);
        }
      }
      break;
    case 'weaken': {
      const affected=now.board.flatMap((p,i)=>{
        if(!p || p.color===cast.color || prev.board[i]?.id!==p.id) return [];
        const unchanged=prev.board[i]!;
        const changed=affectedWeaken(unchanged,p);
        if(!changed.length)return [];
        if(changed.some((s)=>p[s]>0))return [{sq:nameOf(i),kind:'pin'}];
        return [{sq:nameOf(i),kind:'drain'}];
      });
      if(affected.length) {
        add('card.weaken','d4');
        affected.forEach(({sq,kind})=>add(`card.weaken.${kind}`,sq));
      }
      break;
    }
    case 'shiftTile':
      if(from&&to) {
        const source=tilesAt(prev,from,['collapse','rock'])[0], fromIndex=parseSquare(from), toIndex=parseSquare(to);
        if(source && fromIndex!==null && toIndex!==null && tilesAt(now,to).some((t)=>t.skill===source.skill&&sameTile(t.squares,source.squares.map(i=>i===fromIndex?toIndex:i))) &&
          !tilesAt(now,from).some((t)=>t.skill===source.skill&&sameTile(t.squares,source.squares))) {
          add(`card.shiftTile.source.${source.skill}`,from);add(`card.shiftTile.target.${source.skill}`,to);
          terrainDelay.push(to);
        }
      }
      break;
    case 'breakTile':
      if(from) {
        const previous=tilesAt(prev,from)[0];
        if(previous&&weather.has(previous.skill)&&!tilesAt(now,from).some((t)=>t.skill===previous.skill&&sameTile(t.squares,previous.squares)))
          add(`card.breakTile.${previous.skill}`,from);
      }
      break;
    case 'shorten':
      if(from) {
        const previous=tilesAt(prev,from,['rock'])[0];
        if(previous&&weather.has(previous.skill)) {
          const current=tilesAt(now,from).find((t)=>t.skill===previous.skill&&sameTile(t.squares,previous.squares));
          if(current&&current.left===previous.left-4) for(const i of previous.squares) add('card.shorten',nameOf(i));
          else if(!current&&previous.left<=4) {
            for(const i of previous.squares) add(`card.shorten.expire.${previous.skill}`,nameOf(i));
          }
        }
      }
      break;
    case 'fog':
      fogCast=!!now.cards?.fog && now.cards.fog.color===cast.color;
      break;
    case 'reinforce':
      if (viewer===cast.color && from && !old && next?.color===cast.color && next.id.startsWith('R')) add('card.reinforce',from);
      break;
    case 'revive':
      if(from && viewer===cast.color && sameTarget && sameTarget.next.revive>0) add('card.revive',from);
      break;
  }
  for (const e of events) {
    if(e.type==='ghostHit') {
      const wasOwner=viewer!==null && before.cards?.ghost?.color===viewer;
      const oldGhost=before.cards?.ghost;
      if(actualAt(prev,e.square,e.piece)||(wasOwner&&oldGhost?.at[e.piece]!==undefined&&nameOf(oldGhost.at[e.piece])===e.square))
        add('card.ghostHit',e.square);
    }
    if(e.type==='ghostEnd' && viewer===e.color) for(const p of e.pieces) {
      if(before.cards?.ghost?.at[p.id]!==undefined && nameOf(before.cards.ghost.at[p.id])===p.from) add('card.ghostEnd',p.from);
    }
    if(e.type==='capture' && viewer!==null) {
      const target=where(prev,e.target);
      if(target && target.p.color===viewer && registered(target.p) && !where(now,target.p.id)) add('card.reinforceLost',target.sq);
    }
    if(e.type==='revive') {
      const p=slot(now,e.square);
      if(p?.id===e.piece) add('card.revived',e.square,spriteOf(p),true);
    }
  }
  if(action && isGhostAction(action) && action.ghost && now.cards?.ghost?.color===viewer) {
    const {from:fromSq,to:toSq}=action.ghost;
    const gh=now.cards!.ghost!, prior=prev.cards?.ghost;
    const tracked=Object.entries(gh.at).find(([id,i])=>{
      const src=prior?.at[id];
      return nameOf(i)===toSq && (src===undefined?slot(prev,fromSq)?.id===id:nameOf(src)===fromSq);
    });
    if(tracked) {
      const piece=where(now,tracked[0])?.p;
      if(piece) shots.push({name:'card.ghostMove',squares:[fromSq,toSq],sprite:registered(piece)? `${piece.color}p`:spriteOf(piece),pose:true});
    } else {
      // Returning to the real tile removes the phantom instead of creating a
      // destination ghost in the owner's picture. Dissolve the old phantom there.
      const returned=slot(now,toSq);
      if(returned && prior?.at[returned.id]!==undefined &&
        nameOf(prior.at[returned.id])===fromSq && gh.at[returned.id]===undefined) add('card.ghostEnd',fromSq);
    }
  }
  return {shots,fogCast,fogEntrance:fogCast&&!prev.cards?.fog,terrainDelay};
}

/** The launch may target only a genuine presented result. No-op never aims at a hidden cell. */
export function cardLaunchTargets(plan: StepPlan, action: CardInput): string[] | null {
  if(plan.fogCast || (action.card==='weaken' && plan.shots.some(s=>s.name==='card.weaken'))) return [];
  if(!plan.shots.length)return null;
  const exact=plan.shots.find(s=>s.name==='card.ghostHit') ?? plan.shots.find(s=>s.name.startsWith('card.shiftTile.target.')) ?? plan.shots[0];
  return exact.squares.slice(0,1);
}

/** Reconstruct confirmed visible persistent effects, keeping keys when the subject moves. */
export function cardLoopsOf(start: WeirdState, played: readonly Played[], viewer: Color | null): CardLoop[] {
  if(!played.length || !start.cards)return [];
  const local = new Map<string, Map<Status,number>>();
  const halos = new Map<string,number>();
  const stunned = new Map<string,number>();
  const chilled = new Map<string,number>();
  let previous=start;
  played.forEach((step,i)=>{
    const from=participant(previous,viewer), to=participant(step.state,viewer);
    const cast=cardEvent(step.events);
    for (const [id, marked] of local) {
      const p=where(to,id)?.p, was=where(from,id)?.p;
      if(!p || !was){local.delete(id);continue;}
      for(const k of marked.keys()) if(p[k]===0|| (p[k]>was[k] && cast?.card!=='weaken')) marked.delete(k);
      if(!marked.size)local.delete(id);
    }
    if(cast?.card==='weaken')to.board.forEach((p,index)=>{
      const old=from.board[index];
      if(!p || p.color===cast.color || p.id!==old?.id)return;
      for(const k of affectedWeaken(old,p))if(p[k]>0) {
        const m=local.get(p.id)??new Map<Status,number>();
        if(!m.has(k))m.set(k,i+1);
        local.set(p.id,m);
      }
    });
    for(const e of step.events) {
      if(e.type==='revive')halos.set(e.piece,i+1);
      if(cast?.card==='stun'&&e.type==='stunned'&&where(from,e.piece)&&where(to,e.piece))stunned.set(e.piece,i+1);
      if(cast?.card==='cool'&&e.type==='chilled'&&where(from,e.piece)&&where(to,e.piece))chilled.set(e.piece,i+1);
    }
    for(const id of stunned.keys())if(!where(to,id)?.p.stun)stunned.delete(id);
    for(const id of chilled.keys())if(!where(to,id)?.p.chill)chilled.delete(id);
    // Remove on real capture, not simply when an already public revived piece is obscured.
    for(const id of halos.keys())if(!where(step.state,id))halos.delete(id);
    previous=step.state;
  });
  const now=participant(previous,viewer), ghost=now.cards?.ghost;
  const loops:CardLoop[]=[];
  const add=(name:string,id:string,sq:string,sprite?:PieceCode, epoch?:number) =>
    loops.push({name,identity:id,squares:[sq],...(sprite&&{sprite}),...(epoch!==undefined&&{epoch})});
  for(const [i,p] of now.board.entries()) if(p) {
    const square=nameOf(i), code=spriteOf(p);
    const weak=local.get(p.id);
    if(weak?.size) add('status.card.weaken',p.id,square,undefined,Math.min(...weak.values()));
    if(stunned.has(p.id))add('status.card.stun',p.id,square,undefined,stunned.get(p.id));
    if(chilled.has(p.id))add('status.card.chill',p.id,square,undefined,chilled.get(p.id));
    if(halos.has(p.id))add('card.halo',p.id,square,code,halos.get(p.id));
    if(viewer===p.color&&registered(p))add('card.wait',p.id,square);
    if(viewer!==null&&ghost?.color===viewer&&ghost.at[p.id]!==undefined)
      add('card.ghost',p.id,nameOf(ghost.at[p.id]),registered(p)?`${p.color}p`:code);
    for(const watch of (now.cards?.reviveWatches??[]))if(watch.color===viewer&&watch.killerId===p.id&&watch.turns>0) {
      add('card.revenge',p.id,square,code);break;
    }
  }
  return loops;
}
