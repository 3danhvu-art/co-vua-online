import { useLocale } from '../i18n/LocaleProvider';
import type { Eval } from './judge';
import { scoreLabel, winChance } from './judge';
import './analysis.css';

export function EvalBar({ value, orientation }: { value: Eval | undefined; orientation: 'white' | 'black' }) {
  const { t } = useLocale();
  const white = value ? winChance(value.score) : 50;
  const label = value ? scoreLabel(value.score) : '…';
  return (
    <div className="eval-bar" role="meter" aria-label={t('positionEvaluation')} aria-valuenow={Math.round(white)} aria-valuetext={label}
      style={{ flexDirection: orientation === 'white' ? 'column-reverse' : 'column' }}>
      <div className="eval-white" style={{ height: `${white}%` }} />
      <span>{label}</span>
    </div>
  );
}

export function EngineError({ onRetry }: { onRetry: () => void }) {
  const { t } = useLocale();
  return (
    <p className="notice">
      {t('analysisFailed')} <button onClick={onRetry}>{t('tryAgain')}</button>
    </p>
  );
}

/** Đường lợi thế của trắng qua từng nước; bấm vào để nhảy tới. */
export function Chart({ evals, step, onStep }: { evals: (Eval | undefined)[]; step: number; onStep: (step: number) => void }) {
  const { t } = useLocale();
  const last = Math.max(1, evals.length - 1);
  const x = (i: number) => (i / last) * 100;
  const points = evals.flatMap((value, i) => (value ? [`${x(i)},${40 - winChance(value.score) * 0.4}`] : []));
  return (
    <svg className="eval-chart" viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={t('advantageChart')}
      onClick={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        onStep(Math.round(((event.clientX - box.left) / box.width) * (evals.length - 1)));
      }}>
      <line x1="0" y1="20" x2="100" y2="20" className="middle" />
      <polyline points={points.join(' ')} />
      <line x1={x(step)} y1="0" x2={x(step)} y2="40" className="cursor" />
    </svg>
  );
}
