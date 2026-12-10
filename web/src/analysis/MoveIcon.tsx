import GameIcon from '../ui/GameIcon';
import type { MoveKind } from './judge';

export default function MoveIcon({ kind }: { kind: MoveKind }) {
  return <GameIcon name={kind} kind={kind} />;
}
