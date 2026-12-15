import { useLocale } from '../i18n/LocaleProvider';
import type { CSSProperties } from 'react';
import GameIcon from '../ui/GameIcon';
import { type Eval, evalBarPercent, scoreLabel, winChance } from './judge';
import './analysis.css';

export function EvalBar({ evals, step, orientation, variation = false, failed = false, book = false }: {
  evals: readonly (Eval | undefined)[];
  step: number;
  orientation: 'white' | 'black';
  variation?: boolean;
  failed?: boolean;
  book?: boolean;
}) {
  const { t } = useLocale();
  const value = variation ? undefined : evals[step];
  // Keep the previous position's split while Stockfish computes the new score.
  let previous = step;
  while (!variation && previous > 0 && !evals[previous]) previous--;
  const displayed = variation ? undefined : evals[previous];
  const white = displayed ? evalBarPercent(displayed.score) : 50;
  const split = orientation === 'white' ? 100 - white : white;
  const label = value ? scoreLabel(value.score) : book ? '—' : '…';
  const description = value ? label : variation ? t('viewingVariation') : book ? t('bookMoveLabel') : failed ? t('noEvaluation') : t('calculatingScore');
  return (
    <div
      className="eval-bar"
      data-orientation={orientation}
      role="meter"
      aria-label={t('positionEvaluation')}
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
      <span className="eval-score" data-pending={(!value && !book) || undefined}>
        <span key={value ? step : 'pending'} className={value ? 'eval-score-update' : undefined}>{label}</span>
      </span>
    </div>
  );
}

export function EngineError({ onRetry }: { onRetry: () => void }) {
  const { t } = useLocale();
  return (
    <div className="wcr-engine-error">
      <p role="alert">{t('analysisFailed')}</p>
      <button className="wc-btn" onClick={onRetry}><GameIcon name="retry" />{t('tryAgain')}</button>
    </div>
  );
}

/** Đường lợi thế của trắng qua từng nước; bấm vào để nhảy tới. */
export function Chart({ evals, step, onStep }: { evals: readonly (Eval | undefined)[]; step: number | null; onStep: (step: number) => void }) {
  const { t } = useLocale();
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
      <figcaption>↑ {t('white')} <span>↓ {t('black')}</span></figcaption>
      <svg className="eval-chart" viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={t('advantageChart')}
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
