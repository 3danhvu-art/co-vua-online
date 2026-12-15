import type { Move } from 'chess.js';
import type { PieceCode } from './game-data';
import './skins/horrorfic-art.css';

import { HorrorficIdle, HORRORFIC_ART as ART, horrorficSprite } from './horrorfic-fx';
import { HorrorficEnvironment, HorrorficPerimeter, type HorrorficEnvironmentProps } from './HorrorficEnvironment';

export function HorrorficBoardArt({ env }: { env: HorrorficEnvironmentProps }) {
  return (
    <div className="wc-horror-art" data-facing={env.facing} aria-hidden>
      <div className="wc-horror-engraving" />
      <HorrorficEnvironment {...env} />
      <img className="wc-horror-props" src={`${ART}/props-layer.png`} alt="" draggable={false} />
    </div>
  );
}

export function HorrorficFrame({ env }: { env: HorrorficEnvironmentProps }) {
  return <div className="wc-horror-frame" aria-hidden><HorrorficPerimeter {...env} /></div>;
}

/** Art only: e–h pawns start with zombie faces and retain them after moving or capturing. */
export function horrorficPawnFaces(initialFen: string, moves: readonly Move[]): Set<string> {
  const rows = initialFen.split(' ')[0].split('/');
  const faces = new Set<string>();
  rows.forEach((row, index) => {
    let file = 0;
    for (const char of row) {
      if (char.toLowerCase() === 'p' && file >= 4) faces.add(`${'abcdefgh'[file]}${8 - index}`);
      file += /[1-8]/.test(char) ? Number(char) : 1;
    }
  });
  for (const move of moves) {
    const zombie = faces.delete(move.from);
    faces.delete(move.to);
    if (move.isEnPassant()) faces.delete(move.to[0] + move.from[1]);
    if (zombie && !move.promotion) faces.add(move.to);
  }
  return faces;
}

export function HorrorficPiece({ code, zombie, square, motion = true, className = '' }: {
  code: PieceCode; zombie: boolean; square?: string; motion?: boolean; className?: string;
}) {
  const sprite = horrorficSprite(code, zombie);
  return <span className={`${className} wc-horror-piece-art`}>
    <img src={`${ART}/pieces/${sprite}.png`} alt="" draggable={false} />
    {motion && <HorrorficIdle sprite={sprite} square={square} />}
  </span>;
}
