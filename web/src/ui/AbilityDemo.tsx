import type { CSSProperties } from 'react';
import type { AbilityCode } from 'shared';
import { pieceSrc, type PieceCode } from './game-data';

// Five files, three ranks. Each actor has a starting square and a destination.
// A missing destination means capture, a missing origin means appearance.
type Actor = [PieceCode, number | null, number | null, string?];
const examples: Record<AbilityCode, Actor[]> = {
  shield: [['br', 2, 2, '↩'], ['wp', 12, 12, '◆']],
  break: [['wr', 12, 2], ['bp', 2, null, '◆']],
  jump: [['wr', 5, 9], ['wp', 7, 7]],
  boom: [['wp', 7, null], ['br', 5, 7], ['bp', 1, null], ['bp', 3, null]],
  confident: [['wr', 12, 7], ['bp', 7, null], ['wp', 8, 8, '+1']],
  zombie: [['wp', 7, null], ['br', 5, 7], ['wp', null, 8, 'Z']],
  castle: [['wk', 10, 12], ['wr', 13, 11], ['br', 1, 1]],
  struggle: [['wk', 0, null], ['bq', 6, 6], ['bk', 12, 12], ['wr', 14, null], ['wk', null, 14]],
  quick: [['wn', 12, 8]],
  fear: [['wp', 7, null], ['br', 5, 7, '↓'], ['bb', 3, 3, '↓']],
  bash: [['wp', 12, 7], ['bp', 7, 2]],
};

export default function AbilityDemo({ code }: { code: AbilityCode }) {
  return (
    <div className="wcw-demo" aria-hidden key={code}>
      {Array.from({ length: 15 }, (_, i) => <span key={i} />)}
      {examples[code].map(([piece, from, to, effect], i) => {
        const start = from ?? to!;
        const end = to ?? start;
        const motion = from === null ? 'appear' : to === null ? 'vanish' : effect === '↩' ? 'repel' : 'move';
        return (
          <div key={i} className={motion} style={{
            left: (start % 5) * 20 + '%', top: Math.floor(start / 5) * 100 / 3 + '%',
            '--destination': `translate(${(end % 5 - start % 5) * 100}%, ${(Math.floor(end / 5) - Math.floor(start / 5)) * 100}%)`,
          } as CSSProperties}>
            <img src={pieceSrc(piece)} alt="" />
            {effect && <b>{effect}</b>}
          </div>
        );
      })}
    </div>
  );
}
