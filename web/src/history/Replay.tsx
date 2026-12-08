import { useState } from 'react';
import GameBoard from '../GameBoard';
import { resultText } from '../online/state';
import { type PastGame, signed } from './games';

export default function Replay({ game, onBack }: { game: PastGame; onBack: () => void }) {
  const [step, setStep] = useState(game.moves.length);
  const go = (next: number) => setStep(Math.min(game.moves.length, Math.max(0, next)));
  const last = step > 0 ? `${Math.ceil(step / 2)}${step % 2 ? '.' : '…'} ${game.moves[step - 1]}` : 'Bắt đầu';

  return (
    <>
      <button className="link" onClick={onBack}>← Danh sách ván</button>
      <p className="status">
        Với {game.opponent}. {resultText(game.result, game.you)} ({signed(game.delta)})
      </p>
      <div className="board-column">
        <GameBoard
          moves={game.moves.slice(0, step)}
          orientation={game.you === 'w' ? 'white' : 'black'}
          enabled={false}
          onMove={() => {}}
        />
        <div className="actions replay">
          <button aria-label="Về đầu" disabled={step === 0} onClick={() => go(0)}>⏮</button>
          <button aria-label="Nước trước" disabled={step === 0} onClick={() => go(step - 1)}>◀</button>
          <span role="status">{last}</span>
          <button aria-label="Nước sau" disabled={step === game.moves.length} onClick={() => go(step + 1)}>▶</button>
          <button aria-label="Đến cuối" disabled={step === game.moves.length} onClick={() => go(game.moves.length)}>⏭</button>
        </div>
      </div>
    </>
  );
}
