import { KINDS } from './judge';
import MoveIcon from './MoveIcon';
import type { Reviewed } from './useAnalysis';

export default function MoveCard({ san, reviewed, failed = false }: {
  san: string | undefined;
  reviewed: Reviewed | undefined;
  failed?: boolean;
}) {
  if (!san) return <p className="wcr-verdict wcr-muted">Đầu ván</p>;
  if (!reviewed) {
    return <p className="wcr-verdict wcr-muted">{san}: {failed ? 'chưa có đánh giá' : 'đang phân tích…'}</p>;
  }

  return (
    <div className="wcr-verdict">
      <div className="wcr-verdict-head">
        <MoveIcon kind={reviewed.kind} />
        <strong className="wcr-san">{san}</strong>
        <span>{KINDS[reviewed.kind].label}</span>
      </div>
      <p>{reviewed.main}</p>
      {reviewed.better && <p className="wcr-better">{reviewed.better}</p>}
    </div>
  );
}
