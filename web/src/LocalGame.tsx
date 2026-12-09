import { useEffect, useState } from 'react';
import { getStatus, statusText } from 'shared';
import MoveCard from './analysis/MoveCard';
import type { Book } from './analysis/openings';
import { EngineError, EvalBar } from './analysis/parts';
import Review from './analysis/Review';
import { loadShowEval, saveShowEval } from './analysis/settings';
import { useAnalysis } from './analysis/useAnalysis';
import type { Engine } from './bot/engine';
import GameBoard from './GameBoard';
import { loadMoves, saveMoves } from './game/storage';
import MoveList from './MoveList';

type Props = { createEngine?: () => Engine; loadBook?: () => Promise<Book> };

export default function LocalGame({ createEngine, loadBook }: Props) {
  const [moves, setMoves] = useState(() => loadMoves(localStorage));
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [showEval, setShowEval] = useState(() => loadShowEval(localStorage));
  const [reviewing, setReviewing] = useState(false);
  const analysis = useAnalysis(moves, showEval && !reviewing, { createEngine, loadBook });

  useEffect(() => saveMoves(localStorage, moves), [moves]);

  const status = getStatus(moves);

  function newGame() {
    if (moves.length && !status.over && !window.confirm('Bỏ ván đang chơi?')) return;
    setMoves([]);
  }

  if (reviewing) {
    return (
      <>
        <p><button className="link" onClick={() => setReviewing(false)}>← Về ván cờ</button></p>
        <Review moves={moves} orientation={orientation} createEngine={createEngine} loadBook={loadBook} />
      </>
    );
  }

  return (
    <>
      <p className="status" role="status">{statusText(status)}</p>
      <div className="layout">
        <div className={showEval ? 'review with-bar' : 'board'}>
          {showEval && <EvalBar value={analysis.evals[moves.length]} orientation={orientation} />}
          <GameBoard moves={moves} orientation={orientation} enabled={!status.over} onMove={setMoves} />
        </div>
        <aside>
          <div className="actions">
            <button onClick={newGame}>Ván mới</button>
            <button onClick={() => setOrientation(orientation === 'white' ? 'black' : 'white')}>Xoay bàn</button>
          </div>
          <label className="toggle">
            <input
              type="checkbox"
              checked={showEval}
              onChange={(e) => {
                setShowEval(e.target.checked);
                saveShowEval(localStorage, e.target.checked);
              }}
            />{' '}
            Hiện đánh giá
          </label>
          {showEval && analysis.failed && <EngineError onRetry={analysis.retry} />}
          {showEval && moves.length > 0 && (
            <MoveCard san={moves[moves.length - 1]} reviewed={analysis.reviewed[moves.length - 1]} />
          )}
          {status.over && <button onClick={() => setReviewing(true)}>Phân tích ván</button>}
          <MoveList moves={moves} />
        </aside>
      </div>
    </>
  );
}
