import { Panel } from '../ui/components';
import { accuracy, type Eval, KIND_ORDER, KINDS } from './judge';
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
  /** step bắt đầu từ 1 (nước đầu tiên). */
  onOpen: (step: number) => void;
};

const SIDES = [
  { name: 'Trắng', king: 'wk' },
  { name: 'Đen', king: 'bk' },
] as const;

export default function ReviewSummary({ evals, reviewed, opening, progress, failed, onOpen }: Props) {
  const bySide = SIDES.map((_, parity) => reviewed.flatMap((move, i) => i % 2 === parity ? [{ move, i }] : []));
  const points = (parity: number) => {
    const mine = bySide[parity];
    if (!mine.length || mine.some(({ move }) => !move)) return '—';
    return `${accuracy(mine.map(({ move }) => move!.drop))}%`;
  };

  return (
    <div className="wcr-summary">
      <div className="wcr-overview">
        <Panel title="Độ chính xác">
          <div className="wcr-accuracy">
            {SIDES.map(({ name, king }, parity) => (
              <div className="wcr-accuracy-side" key={name}>
                <img src={`${import.meta.env.BASE_URL}art/pieces/${king}.png`} alt="" width={48} height={48} />
                <div><span>{name}</span><strong>{points(parity)}</strong></div>
              </div>
            ))}
          </div>
          {!failed && progress.done < progress.total && (
            <div className="wcr-progress"
              role="progressbar" aria-label="Tiến độ phân tích"
              aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done}>
              <span>Đang phân tích {progress.done}/{progress.total}</span>
              <span className="wcr-progress-track" aria-hidden="true">
                <span style={{ width: `${100 * progress.done / progress.total}%` }} />
              </span>
            </div>
          )}
          {opening && (
            <p className="wcr-opening"><strong>Khai cuộc</strong> {opening.name} <small>{opening.eco}</small></p>
          )}
          <button className="wc-btn primary" onClick={() => onOpen(1)}>Xem lại</button>
        </Panel>
        <Panel title="Diễn biến lợi thế">
          <Chart evals={evals} step={null} onStep={onOpen} />
        </Panel>
      </div>

      <Panel title="Phân loại nước đi" className="wcr-breakdown">
        <table className="kind-table">
          <thead>
            <tr>
              <th scope="col">Loại nước</th>
              {SIDES.map(({ name }) => <th key={name} scope="col">{name}</th>)}
            </tr>
          </thead>
          <tbody>
            {KIND_ORDER.map((kind) => (
              <tr key={kind}>
                <th scope="row">
                  <span className="wcr-kind"><MoveIcon kind={kind} />{KINDS[kind].label}</span>
                </th>
                {SIDES.map(({ name }, parity) => {
                  const mine = bySide[parity].filter(({ move }) => move?.kind === kind);
                  return (
                    <td key={name}>
                      <button
                        className="wcr-count"
                        aria-label={`${KINDS[kind].label} của ${name}: ${mine.length}`}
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
