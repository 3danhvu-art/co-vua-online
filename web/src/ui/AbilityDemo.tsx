import type { CSSProperties } from 'react';
import type { AbilityCode } from 'shared';
import { pieceSrc, type PieceCode } from './game-data';
import './ability-demo.css';

type Motion = 'slide' | 'jump' | 'rebound' | 'remove' | 'appear' | 'push' | 'castle';
type Actor = [piece: PieceCode, from: number, to?: number, motion?: Motion];
type Effect = [square: number, kind: 'guard' | 'burst' | 'trail' | 'aura' | 'shock', marker?: string];

// Squares are numbered left to right, top to bottom, on the five-by-three board.
type Demo = { actors: Actor[]; effects: Effect[] };
type NewCode = 'rebound' | 'swap' | 'bless' | 'rest' | 'scout' | 'gambler';
const legacyExamples: Record<Exclude<AbilityCode, NewCode>, Demo> = {
  shield: {
    actors: [['br', 2, 12, 'rebound'], ['wp', 12]],
    effects: [[12, 'guard']],
  },
  break: {
    actors: [['bp', 2, 2, 'remove'], ['wr', 12, 2]],
    effects: [[2, 'burst']],
  },
  jump: {
    actors: [['wp', 7], ['wr', 5, 9, 'jump']],
    effects: [[7, 'trail'], [9, 'trail']],
  },
  boom: {
    actors: [['wp', 7, 7, 'remove'], ['bp', 1, 1, 'remove'], ['bp', 3, 3, 'remove'], ['br', 5, 7]],
    effects: [[7, 'burst'], [1, 'burst'], [3, 'burst']],
  },
  confident: {
    actors: [['bp', 7, 7, 'remove'], ['wr', 12, 7], ['wp', 8]],
    effects: [[7, 'trail'], [8, 'aura', '+1']],
  },
  zombie: {
    actors: [['wp', 7, 7, 'remove'], ['br', 5, 7], ['wp', 8, 8, 'appear']],
    effects: [[8, 'aura', 'Z']],
  },
  castle: {
    actors: [['wk', 10, 12], ['wr', 13, 6, 'castle'], ['br', 2]],
    effects: [[11, 'trail'], [12, 'guard'], [6, 'trail']],
  },
  struggle: {
    actors: [['wk', 0, 0, 'remove'], ['bq', 6], ['bk', 12], ['wr', 14, 14, 'remove'], ['wk', 14, 14, 'appear']],
    effects: [[0, 'shock'], [14, 'aura', '♔']],
  },
  quick: {
    actors: [['wn', 12, 8, 'jump']],
    effects: [[12, 'trail'], [8, 'trail']],
  },
  fear: {
    actors: [['wp', 7, 7, 'remove'], ['br', 5, 7], ['bb', 3]],
    effects: [[7, 'shock', '↓'], [3, 'shock', '↓']],
  },
  bash: {
    actors: [['bp', 7, 2, 'push'], ['wp', 12, 7]],
    effects: [[7, 'burst'], [2, 'trail']],
  },
};

// Luật mới: minh hoạ tạm, dùng lại hoạt ảnh sẵn có cho tới khi giao diện kỹ năng mới (Task 12).
const examples: Record<AbilityCode, Demo> = {
  ...legacyExamples,
  rebound: legacyExamples.shield,
  swap: legacyExamples.quick,
  bless: legacyExamples.confident,
  rest: legacyExamples.zombie,
  scout: legacyExamples.jump,
  gambler: legacyExamples.quick,
};

const position = (square: number) => ({
  left: `${(square % 5) * 20}%`,
  top: `${Math.floor(square / 5) * 100 / 3}%`,
});

export default function AbilityDemo({ code }: { code: AbilityCode }) {
  const { actors, effects } = examples[code];
  return (
    <div className="wcw-demo" aria-hidden key={code}>
      {Array.from({ length: 15 }, (_, i) => <span className="wcw-demo-square" key={i} />)}
      <div className="wcw-demo-scene">
        {actors.map(([piece, from, to = from, motion = 'slide']) => (
          <img className="wcw-demo-actor" data-motion={from === to && motion === 'slide' ? undefined : motion}
            key={`${piece}-${from}-${motion}`} alt="" src={pieceSrc(piece)} draggable={false} style={{
              ...position(from),
              '--dx': `${(to % 5 - from % 5) * 100}%`,
              '--dy': `${(Math.floor(to / 5) - Math.floor(from / 5)) * 100}%`,
            } as CSSProperties} />
        ))}
        {effects.map(([square, kind, marker]) => (
          <div key={square} className="wcw-demo-effect" data-effect={kind} style={position(square)}>
            <span className="wcw-demo-spark" />
            {marker && <b>{marker}</b>}
          </div>
        ))}
      </div>
    </div>
  );
}
