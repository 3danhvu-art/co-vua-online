import { useEffect, useState } from 'react';
import { getStatus, statusText } from 'shared';
import GameBoard from './GameBoard';
import { loadMoves, saveMoves } from './game/storage';
import MoveList from './MoveList';

export default function LocalGame() {
  const [moves, setMoves] = useState(() => loadMoves(localStorage));
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');

  useEffect(() => saveMoves(localStorage, moves), [moves]);

  const status = getStatus(moves);

  function newGame() {
    if (moves.length && !status.over && !window.confirm('Bỏ ván đang chơi?')) return;
    setMoves([]);
  }

  return (
    <>
      <p className="status" role="status">{statusText(status)}</p>
      <div className="layout">
        <GameBoard moves={moves} orientation={orientation} enabled={!status.over} onMove={setMoves} />
        <aside>
          <div className="actions">
            <button onClick={newGame}>Ván mới</button>
            <button onClick={() => setOrientation(orientation === 'white' ? 'black' : 'white')}>Xoay bàn</button>
          </div>
          <MoveList moves={moves} />
        </aside>
      </div>
    </>
  );
}
