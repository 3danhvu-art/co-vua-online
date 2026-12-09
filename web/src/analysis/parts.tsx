import type { CSSProperties } from 'react';
import { type Eval, scoreLabel, winChance } from './judge';
import './analysis.css';

export function EvalBar({ evals, step, orientation, variation = false, failed = false }: {
  evals: readonly (Eval | undefined)[];
  step: number;
  orientation: 'white' | 'black';
  variation?: boolean;
  failed?: boolean;
}) {
  const value = variation ? undefined : evals[step];
  // Keep the previous position's split while Stockfish computes the new score.
  let previous = step;
  while (!variation && previous > 0 && !evals[previous]) previous--;
  const displayed = variation ? undefined : evals[previous];
  const white = displayed ? winChance(displayed.score) : 50;
  const split = orientation === 'white' ? 100 - white : white;
  const label = value ? scoreLabel(value.score) : '…';
  const description = value ? label : variation ? 'Đang xem biến thể' : failed ? 'Chưa có đánh giá' : 'Đang tính điểm';
  return (
    <div
      className="eval-bar"
      data-orientation={orientation}
      role="meter"
      aria-label="Đánh giá thế cờ"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value ? Math.round(white) : undefined}
      aria-valuetext={description}
      title={description}
      style={{ '--white-share': `${white}%`, '--split': `${split}%` } as CSSProperties}
    >
      <span className="eval-white" />
      <span className="eval-midline" />
      <span className="eval-divider" />
      <span className="eval-score" data-pending={!value || undefined}>
        <span key={value ? step : 'pending'} className={value ? 'eval-score-update' : undefined}>{label}</span>
      </span>
    </div>
  );
}

export function EngineError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="wcr-engine-error">
      <p role="alert">Không phân tích được.</p>
      <button className="wc-btn" onClick={onRetry}>Thử lại</button>
    </div>
  );
}

/** Đường lợi thế của trắng qua từng nước; bấm vào để nhảy tới. */
export function Chart({ evals, step, onStep }: { evals: readonly (Eval | undefined)[]; step: number | null; onStep: (step: number) => void }) {
  const last = Math.max(1, evals.length - 1);
  const x = (i: number) => (i / last) * 100;
  const paths: string[] = [];
  let run: string[] = [];
  evals.forEach((entry, i) => {
    if (entry) run.push(`${x(i)},${40 - winChance(entry.score) * 0.4}`);
    else if (run.length) {
      paths.push(run.join(' '));
      run = [];
    }
  });
  if (run.length) paths.push(run.join(' '));

  return (
    <figure className="wcr-chart">
      <figcaption>↑ Trắng <span>↓ Đen</span></figcaption>
      <svg className="eval-chart" viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label="Biểu đồ lợi thế của Trắng"
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          onStep(Math.round(((event.clientX - box.left) / box.width) * (evals.length - 1)));
        }}>
        <line x1="0" y1="20" x2="100" y2="20" className="middle" />
        {paths.map((points, i) => <polyline key={i} points={points} />)}
        {step !== null && <line x1={x(step)} y1="0" x2={x(step)} y2="40" className="cursor" />}
      </svg>
    </figure>
  );
}
