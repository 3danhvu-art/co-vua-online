import { useState } from 'react';
import GameBoard from '../GameBoard';
import type { Engine } from '../bot/engine';
import { accuracy } from './judge';
import type { Book } from './openings';
import { Chart, EngineError, EvalBar, Verdict } from './parts';
import { useAnalysis } from './useAnalysis';

type Props = { moves: string[]; orientation: 'white' | 'black'; createEngine?: () => Engine; loadBook?: () => Promise<Book> };

/** Xem lại một ván đã chơi, kèm đánh giá. Không dùng cho ván online đang đấu. */
export default function Review({ moves, orientation, createEngine, loadBook }: Props) {
  const [step, setStep] = useState(moves.length);
  const { evals, reviewed, failed, retry } = useAnalysis(moves, true, { createEngine, loadBook, order: 'fromStart' });
  const go = (next: number) => setStep(Math.min(moves.length, Math.max(0, next)));
  const last = step > 0 ? `${Math.ceil(step / 2)}${step % 2 ? '.' : '…'} ${moves[step - 1]}` : 'Bắt đầu';

  const summary = (parity: number) => {
    const mine = reviewed.filter((_, i) => i % 2 === parity);
    if (!mine.length || mine.some((j) => !j)) return '…';
    return `${accuracy(mine.map((j) => j!.drop))}%`;
  };
  const best = step < moves.length ? evals[step]?.best : null;

  return (
    <div className="review">
      {failed && <EngineError onRetry={retry} />}
      <div className="with-bar">
        <EvalBar value={evals[step]} orientation={orientation} />
        <GameBoard
          moves={moves.slice(0, step)}
          orientation={orientation}
          enabled={false}
          onMove={() => {}}
          arrows={best ? [{ startSquare: best.slice(0, 2), endSquare: best.slice(2, 4), color: '#4c9f50' }] : []}
        />
      </div>
      <div className="actions replay">
        <button aria-label="Về đầu" disabled={step === 0} onClick={() => go(0)}>⏮</button>
        <button aria-label="Nước trước" disabled={step === 0} onClick={() => go(step - 1)}>◀</button>
        <span role="status">{last}</span>
        <button aria-label="Nước sau" disabled={step === moves.length} onClick={() => go(step + 1)}>▶</button>
        <button aria-label="Đến cuối" disabled={step === moves.length} onClick={() => go(moves.length)}>⏭</button>
      </div>
      <Verdict san={moves[step - 1]} reviewed={reviewed[step - 1]} />
      <Chart evals={evals} step={step} onStep={go} />
      <p>Độ chính xác: Trắng <strong>{summary(0)}</strong> · Đen <strong>{summary(1)}</strong></p>
    </div>
  );
}
