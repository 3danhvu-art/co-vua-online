import { type CSSProperties, useEffect, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import { needsPromotion, playMove, type Promotion, replay, statusOf, statusText, targetsFrom } from './game/game';
import { loadMoves, saveMoves } from './game/storage';
import MoveList from './MoveList';
import PromotionPicker from './PromotionPicker';

const SELECTED: CSSProperties = { backgroundColor: 'rgba(255, 213, 74, 0.65)' };
const TARGET: CSSProperties = {
  backgroundImage: 'radial-gradient(circle, rgba(0, 0, 0, 0.3) 22%, transparent 24%)',
};

export default function App() {
  const [moves, setMoves] = useState(() => loadMoves(localStorage));
  const [selected, setSelected] = useState<string | null>(null);
  const [pending, setPending] = useState<{ from: string; to: string } | null>(null);
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');

  useEffect(() => saveMoves(localStorage, moves), [moves]);

  const chess = replay(moves);
  const status = statusOf(chess);

  /** Thử đi một nước; trả về true nếu bàn cờ đã đổi. */
  function attempt(from: string, to: string, promotion?: Promotion): boolean {
    setSelected(null);
    if (!promotion && needsPromotion(moves, from, to)) {
      setPending({ from, to });
      return false;
    }
    const next = playMove(moves, from, to, promotion);
    if (next) setMoves(next);
    return next !== null;
  }

  function onSquareClick({ square }: { square: string }) {
    if (selected && targetsFrom(moves, selected).includes(square)) {
      attempt(selected, square);
    } else {
      setSelected(square !== selected && targetsFrom(moves, square).length ? square : null);
    }
  }

  function newGame() {
    if (moves.length && !status.over && !window.confirm('Bỏ ván đang chơi?')) return;
    setMoves([]);
    setSelected(null);
    setPending(null);
  }

  const squareStyles: Record<string, CSSProperties> = {};
  if (selected) {
    squareStyles[selected] = SELECTED;
    for (const square of targetsFrom(moves, selected)) squareStyles[square] = TARGET;
  }

  return (
    <main>
      <h1>Cờ Vua</h1>
      <p className="status" role="status">{statusText(status)}</p>
      <div className="layout">
        <div className="board">
          <Chessboard
            options={{
              position: chess.fen(),
              boardOrientation: orientation,
              squareStyles,
              onSquareClick,
              onPieceDrop: ({ sourceSquare, targetSquare }) =>
                targetSquare !== null && attempt(sourceSquare, targetSquare),
            }}
          />
        </div>
        <aside>
          <div className="actions">
            <button onClick={newGame}>Ván mới</button>
            <button onClick={() => setOrientation(orientation === 'white' ? 'black' : 'white')}>Xoay bàn</button>
          </div>
          <MoveList moves={moves} />
        </aside>
      </div>
      {pending && (
        <PromotionPicker
          onPick={(piece) => {
            attempt(pending.from, pending.to, piece);
            setPending(null);
          }}
          onCancel={() => setPending(null)}
        />
      )}
    </main>
  );
}
