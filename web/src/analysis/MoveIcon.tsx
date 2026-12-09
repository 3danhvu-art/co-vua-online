import type { MoveKind } from './judge';

export default function MoveIcon({ kind }: { kind: MoveKind }) {
  return (
    <span className="wcr-icon" data-kind={kind} aria-hidden="true">
      <img src={`${import.meta.env.BASE_URL}art/analysis/${kind}.png`} alt="" width={16} height={16} />
    </span>
  );
}
