import { KINDS } from './judge';
import type { Reviewed } from './useAnalysis';

export default function MoveCard({ san, reviewed }: { san: string | undefined; reviewed: Reviewed | undefined }) {
  if (!san) return <p className="verdict">Đầu ván</p>;
  if (!reviewed) return <p className="verdict">{san}: đang phân tích…</p>;
  const { label, mark } = KINDS[reviewed.kind];
  return (
    <p className={`verdict k-${reviewed.kind}`}>
      <strong>{san}{mark}</strong> {label}
      <br />{reviewed.main}
      {reviewed.better && <><br />{reviewed.better}</>}
    </p>
  );
}
