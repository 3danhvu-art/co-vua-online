import { useSkin } from './SkinProvider';
import './loading.css';

type Label = { label: string };

/** Decorative only. Keep the translated action on the button or in the live region. */
export function BusyDots() {
  return <span className="wc-load-dots" aria-hidden="true"><i /><i /><i /></span>;
}

/** Show only in place of a board that is not ready to play. */
export function BoardWait() {
  return <span className="wc-load-flip" aria-hidden="true"><i /><i /><i /><i /></span>;
}

export function LoadingStatus({ label, board = false }: Label & { board?: boolean }) {
  const { pieceSrc } = useSkin();
  return (
    <div className="wc-load-status">
      {board ? (
        <div className="wc-load-board" aria-hidden="true"><BoardWait /></div>
      ) : (
        <div className="wc-load-journey" aria-hidden="true">
          <div className="wc-load-brand">Weird<b>Chess</b></div>
          <div className="wc-load-path">
            <span><img src={pieceSrc('wn')} width="40" height="40" alt="" /></span>
            {Array.from({ length: 8 }, (_, i) => <i key={i} />)}
          </div>
        </div>
      )}
      <span role="status">{label}</span>
    </div>
  );
}

export function PawnLoading({ label }: Label) {
  const { pieceSrc } = useSkin();
  return (
    <div role="status" className="wc-load-status wc-load-popup">
      <div className="wc-load-pawns" aria-hidden="true">
        {(['wp', 'bp', 'wp'] as const).map((piece, i) =>
          <img key={i} width="40" height="40" alt="" src={pieceSrc(piece)} />)}
      </div>
      <span>{label}</span>
    </div>
  );
}

export function RowsSkeleton({ label }: Label) {
  return (
    <div role="status" className="wc-load-rows">
      <span className="wc-load-label">{label}</span>
      {[0, 1, 2].map(i => (
        <div className="wc-panel wc-load-row" key={i} aria-hidden="true">
          <i className="wc-skel wc-skel-icon" /><i className="wc-skel" /><i className="wc-skel wc-skel-short" />
        </div>
      ))}
    </div>
  );
}

/** Share the live store's responsive grid, including its single-column layout. */
export function ShopSkeleton({ label }: Label) {
  return (
    <div role="status" className="wcsv-store wc-load-store">
      <span className="wc-load-label">{label}</span>
      <div aria-hidden="true">
        <div className="wcsv-sec-head"><i className="wc-skel wc-skel-heading" /></div>
        <div className="wcsv-bundle">
          <div className="wcsv-bundle-stage"><i className="wc-skel wc-skel-cover" /></div>
          <div className="wcsv-bundle-copy">
            <i className="wc-skel wc-skel-short" /><i className="wc-skel" />
            <div className="wc-load-parts">{[0, 1, 2, 3].map(i => <i key={i} className="wc-skel" />)}</div>
            <i className="wc-skel wc-skel-action" />
          </div>
        </div>
      </div>
      <div aria-hidden="true">
        <div className="wcsv-sec-head"><i className="wc-skel wc-skel-heading" /></div>
        <div className="wcsv-grid">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="wcsv-item">
              <i className="wcsv-item-art wc-skel" />
              <div className="wcsv-item-copy"><i className="wc-skel wc-skel-short" /><i className="wc-skel" /></div>
              <div className="wcsv-item-buy"><i className="wc-skel wc-skel-action" /></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
