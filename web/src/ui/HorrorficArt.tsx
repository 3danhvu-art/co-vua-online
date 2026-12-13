import type { Move } from 'chess.js';
import type { FxSide, Outcome } from './board-fx';
import type { PieceCode } from './game-data';
import { HORRORFIC } from './skin';
import './skins/horrorfic-art.css';

const ART = `${import.meta.env.BASE_URL}art/skins/${HORRORFIC}`;

export function horrorficWinner(outcome: Outcome | null | undefined, side: FxSide): FxSide | undefined {
  if (outcome === 'win') return side;
  if (outcome === 'lose') return side === 'w' ? 'b' : 'w';
}

export function HorrorficBoardArt({ side, winner }: { side: FxSide; winner?: FxSide }) {
  return (
    <div className="wc-horror-art" data-facing={side} aria-hidden>
      <div className="wc-horror-engraving" data-winner={winner} />
      <img src={`${ART}/props-layer.png`} alt="" draggable={false} />
    </div>
  );
}

export function HorrorficFrame() {
  return <div className="wc-horror-frame" aria-hidden><span /></div>;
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

export function HorrorficPiece({ code, zombie, className = '' }: { code: PieceCode; zombie: boolean; className?: string }) {
  const sprite = zombie && code[1] === 'p' ? code[0] + 'z' : code;
  if (code[1] === 'n' || code[1] === 'b') {
    return (
      <span className={`${className} wc-horror-piece-with-idle`}>
        <img src={`${ART}/pieces/${sprite}.png`} alt="" draggable={false} />
        <span className="wc-horror-idle-effect" data-sprite={sprite} aria-hidden />
      </span>
    );
  }
  return (
    <>
      <img className={`${className} wc-horror-still`} src={`${ART}/pieces/${sprite}.png`} alt="" draggable={false} />
      <img className={`${className} wc-horror-motion`} src={`${ART}/fx/idle-${sprite}.png`} alt="" draggable={false} />
    </>
  );
}
