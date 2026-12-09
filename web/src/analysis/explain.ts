import type { Score } from '../bot/engine';
import type { Facts } from './facts';
import { type MoveKind, scoreLabel } from './judge';
import { PIECE_NAME } from './material';

const POOR: MoveKind[] = ['inaccuracy', 'miss', 'mistake', 'blunder'];
const GOOD_FIND: MoveKind[] = ['best', 'great', 'brilliant', 'excellent'];
const NO_BETTER: MoveKind[] = ['book', 'best', 'great', 'brilliant'];

/** Câu giải thích theo mẫu. `before`/`after` là điểm theo phía trắng. */
export function explain(
  f: Facts, kind: MoveKind, opening: string | null, before: Score, after: Score,
): { main: string; better: string | null } {
  const poor = POOR.includes(kind);
  return { main: mainSentence(f, kind, poor, opening, before, after), better: betterSentence(f, kind) };
}

function mainSentence(
  f: Facts, kind: MoveKind, poor: boolean, opening: string | null, before: Score, after: Score,
): string {
  if (f.mate) return 'Chiếu hết!';
  if (f.mateFound !== null && GOOD_FIND.includes(kind)) return `Tìm ra đòn chiếu hết trong ${f.mateFound} nước.`;
  if (poor && f.mateMissed !== null) return `Bỏ lỡ đòn chiếu hết trong ${f.mateMissed} nước.`;
  if (poor && f.mateAllowed !== null) return `Cho đối thủ cơ hội chiếu hết trong ${f.mateAllowed} nước.`;
  if (kind === 'book') return opening ? `Nước theo sách khai cuộc: ${opening}.` : 'Nước theo sách khai cuộc.';
  if (kind === 'brilliant' && f.sacrifice) return `Hy sinh ${PIECE_NAME[f.sacrifice]} để giành thế mạnh.`;
  if (kind === 'great') {
    const state = f.afterWin >= 60 ? 'ưu thế' : f.afterWin >= 40 ? 'cân bằng' : 'cờ';
    return `Nước duy nhất giữ được thế ${state}.`;
  }
  if (poor && f.lost) {
    const name = PIECE_NAME[f.lost.piece];
    return f.lost.undefended ? `${name} ở ${f.lost.square} không được bảo vệ.` : `Để mất ${name}.`;
  }
  if (f.gained) return `Ăn được ${PIECE_NAME[f.gained]}, không mất gì.`;
  if (f.missedGain) return `Bỏ lỡ cơ hội ăn ${PIECE_NAME[f.missedGain]}.`;
  if (f.evenTrade) return 'Đổi quân ngang giá.';
  return poor ? `Thế cờ xấu đi: ${scoreLabel(before)} → ${scoreLabel(after)}.` : 'Giữ thế cờ tốt.';
}

function betterSentence(f: Facts, kind: MoveKind): string | null {
  if (!f.better || NO_BETTER.includes(kind)) return null;
  const head = `Tốt hơn: ${f.better.san} (${scoreLabel(f.better.score)})`;
  const r = f.better.reason;
  if (!r) return `${head}.`;
  return 'mate' in r ? `${head}, chiếu hết trong ${r.mate} nước.` : `${head}, ăn được ${PIECE_NAME[r.gain]}.`;
}
