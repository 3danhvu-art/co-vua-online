import { useLocale } from '../i18n/LocaleProvider';
import { accuracy, KIND_ORDER, KINDS } from './judge';
import type { Opening } from './openings';
import type { Reviewed } from './useAnalysis';

type Props = {
  reviewed: (Reviewed | undefined)[];
  opening: Opening | null;
  progress: { done: number; total: number };
  /** step bắt đầu từ 1 (nước đầu tiên). */
  onOpen: (step: number) => void;
};

const SIDES = ['white', 'black'] as const;

export default function ReviewSummary({ reviewed, opening, progress, onOpen }: Props) {
  const { t } = useLocale();
  const side = (parity: number) => reviewed.map((r, i) => ({ r, i })).filter(({ i }) => i % 2 === parity);
  const acc = (parity: number) => {
    const mine = side(parity);
    if (!mine.length || mine.some(({ r }) => !r)) return '…';
    return `${accuracy(mine.map(({ r }) => r!.drop))}%`;
  };
  return (
    <div className="review-summary">
      {opening && <p>{t('opening')} {opening.name} ({opening.eco})</p>}
      {progress.done < progress.total && (
        <div role="progressbar" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done}>
          {t('analysisInProgress')} {progress.done}/{progress.total}
        </div>
      )}
      <p>{t('accuracyWhite')} <strong>{acc(0)}</strong> {t('reviewSummary.black')} <strong>{acc(1)}</strong></p>
      <table className="kind-table">
        <thead>
          <tr>
            <td />
            {SIDES.map((name) => <th key={name} scope="col">{t(name)}</th>)}
          </tr>
        </thead>
        <tbody>
          {KIND_ORDER.map((kind) => (
            <tr key={kind} className={`k-${kind}`}>
              <th scope="row">{t(KINDS[kind].label)}</th>
              {SIDES.map((name, parity) => {
                const mine = side(parity).filter(({ r }) => r?.kind === kind);
                return (
                  <td key={name}>
                    <button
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
      <button onClick={() => onOpen(1)}>{t('review')}</button>
    </div>
  );
}
