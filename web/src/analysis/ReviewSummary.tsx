import { useLocale } from '../i18n/LocaleProvider';
import type { Color } from 'shared';
import { Panel } from '../ui/components';
import { type Eval, gameAccuracy, KIND_ORDER, KINDS } from './judge';
import MoveIcon from './MoveIcon';
import type { Opening } from './openings';
import { Chart } from './parts';
import type { Reviewed } from './useAnalysis';

type Props = {
  evals: readonly (Eval | undefined)[];
  reviewed: (Reviewed | undefined)[];
  opening: Opening | null;
  progress: { done: number; total: number };
  failed: boolean;
  startColor: Color;
  /** step bắt đầu từ 1 (nước đầu tiên). */
  onOpen: (step: number) => void;
};

const SIDES = [
  { name: 'white', color: 'w', king: 'wk' },
  { name: 'black', color: 'b', king: 'bk' },
] as const;

export default function ReviewSummary({ evals, reviewed, opening, progress, failed, startColor, onOpen }: Props) {
  const { t } = useLocale();
  const bySide = SIDES.map(({ color }) => reviewed.flatMap((move, i) => (i % 2 === 0) === (color === startColor) ? [{ move, i }] : []));
  const points = progress.done === progress.total ? gameAccuracy(evals, startColor, reviewed) : { w: null, b: null };

  return (
    <div className="wcr-summary">
      <div className="wcr-overview">
        <Panel title={t('accuracy')}>
          <div className="wcr-accuracy">
            {SIDES.map(({ name, color, king }) => (
              <div className="wcr-accuracy-side" key={name}>
                <img src={`${import.meta.env.BASE_URL}art/pieces/${king}.png`} alt="" width={48} height={48} />
                <div><span>{t(name)}</span><strong>{points[color] === null ? '—' : `${points[color]}%`}</strong></div>
              </div>
            ))}
          </div>
          {!failed && progress.done < progress.total && (
            <div className="wcr-progress"
              role="progressbar" aria-label={t('analysisProgress')}
              aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done}>
              <span className="wc-load-count">
                <span>{t('analysisInProgress')} {progress.done}/{progress.total}</span>
                <b aria-hidden="true">{Math.floor(100 * progress.done / progress.total)}%</b>
              </span>
              <span className="wcr-progress-track" aria-hidden="true">
                <span style={{ width: `${100 * progress.done / progress.total}%` }} />
              </span>
            </div>
          )}
          {opening && (
            <p className="wcr-opening"><strong>{t('openingName')}</strong> {opening.name} <small>{opening.eco}</small></p>
          )}
          <button className="wc-btn primary" onClick={() => onOpen(1)}>{t('review')}</button>
        </Panel>
        <Panel title={t('advantageChart')}>
          <Chart evals={evals} step={null} onStep={onOpen} />
        </Panel>
      </div>

      <Panel title={t('moveBreakdown')} className="wcr-breakdown">
        <table className="kind-table">
          <thead>
            <tr>
              <th scope="col">{t('moveType')}</th>
              {SIDES.map(({ name }) => <th key={name} scope="col">{t(name)}</th>)}
            </tr>
          </thead>
          <tbody>
            {KIND_ORDER.map((kind) => (
              <tr key={kind}>
                <th scope="row">
                  <span className="wcr-kind"><MoveIcon kind={kind} />{t(KINDS[kind].label)}</span>
                </th>
                {SIDES.map(({ name }, parity) => {
                  const mine = bySide[parity].filter(({ move }) => move?.kind === kind);
                  return (
                    <td key={name}>
                      <button
                        className="wcr-count"
                        aria-label={t('moveKindCount', t(KINDS[kind].label), t(name), mine.length)}
                        disabled={mine.length === 0}
                        onClick={() => onOpen(mine[0].i + 1)}
                      >
                        {mine.length}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
