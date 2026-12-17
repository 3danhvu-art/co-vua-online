import type { CardCode } from 'shared';
import type { CardShot } from './cardPresentation';

export type ReviewCastPlacement = {
  /** null: retirement only. []: an area cast with a presented, projected outcome. */
  targetSquares: readonly string[] | null;
  cooling?: 'steam'|'frost';
};

/** Never use submitted targets or a true board for a decorative flight. */
export function reviewCastPlacement(
  code: CardCode, plan: { shots: readonly CardShot[]; fogCast: boolean },
): ReviewCastPlacement {
  const filter = (allow: (name:string)=>boolean): ReviewCastPlacement => {
    const matches = plan.shots.filter(s=>allow(s.name));
    const squares = [...new Set(matches.flatMap(s=>s.squares).filter(s=>/^[a-h][1-8]$/.test(s)))];
    return { targetSquares: squares.length ? squares : null };
  };
  switch (code) {
    case 'fog': return {targetSquares:plan.fogCast?[]:null};
    case 'weaken': return {targetSquares:plan.shots.some(s=>s.name==='card.weaken')?[]:null};
    case 'shiftTile': {
      // Order exact source/destination; the receiving motif uses the final cell.
      const source=filter(n=>n.startsWith('card.shiftTile.source.')).targetSquares?.[0];
      const destination=filter(n=>n.startsWith('card.shiftTile.target.')).targetSquares?.[0];
      return {targetSquares:source&&destination?[source,destination]:null};
    }
    case 'breakTile': return filter(n=>n.startsWith('card.breakTile.'));
    case 'shorten': return filter(n=>n==='card.shorten'||n.startsWith('card.shorten.expire.'));
    case 'stun': return filter(n=>n==='card.stun');
    case 'expose': return filter(n=>n==='card.expose');
    case 'revive': return filter(n=>n==='card.revive');
    case 'cleanse': return filter(n=>n==='card.cleanse'||n.startsWith('card.cleanse.'));
    case 'reinforce': return filter(n=>n==='card.reinforce');
    case 'cool': {
      const steam=filter(n=>n==='card.cool.quench');
      if (steam.targetSquares) return {...steam,cooling:'steam'};
      const frost=filter(n=>n==='card.cool.chill');
      return frost.targetSquares ? {...frost,cooling:'frost'} : frost;
    }
  }
}
