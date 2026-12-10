import { Chess, type Square } from 'chess.js';
import type { MoveKind } from '../analysis/judge';
import { PIECE_NAME, uciToSan } from '../analysis/material';
import type { Reviewed } from '../analysis/useAnalysis';

export type CoachMode = 'off' | 'mistakes' | 'full';

export const COACH_MODES: Record<CoachMode, { label: string; desc: string }> = {
  off: { label: 'Tắt', desc: 'Tự đánh không có nhận xét.' },
  mistakes: { label: 'Khi sai lớn', desc: 'Chỉ nhắc khi bạn mắc sai lầm hoặc bỏ lỡ.' },
  full: { label: 'Toàn trận', desc: 'Đồng hành, khen nước hay và cảnh báo từng lượt.' },
};

export type CoachMood = 'praise' | 'info' | 'warn' | 'blunder';

export type CoachAdvice = {
  mood: CoachMood;
  title: string;
  message: string;
  suggestion?: string;
  canRetry: boolean;
};

const MISTAKE_KINDS: readonly MoveKind[] = ['miss', 'mistake', 'blunder'];

/**
 * Tạo lời nhận xét của Huấn luyện viên cho nước đi gần nhất.
 * Trả về null nếu chế độ hiện tại không cần lên tiếng.
 */
export function buildCoachAdvice(
  san: string,
  reviewed: Reviewed | undefined,
  isPlayerMove: boolean,
  mode: CoachMode,
): CoachAdvice | null {
  if (mode === 'off' || !reviewed) return null;

  // Khi máy vừa đi xong: chỉ nhắc nếu ở chế độ toàn trận và máy vừa đi nước yếu
  if (!isPlayerMove) {
    if (mode !== 'full') return null;
    if (MISTAKE_KINDS.includes(reviewed.kind)) {
      return {
        mood: 'info',
        title: 'Cơ hội phản công!',
        message: `Đối thủ vừa đi ${san} chưa chuẩn xác. Hãy quan sát kỹ để tận dụng sơ hở này nhé!`,
        canRetry: false,
      };
    }
    return null;
  }

  // Khi người chơi vừa đi xong
  const isMistake = MISTAKE_KINDS.includes(reviewed.kind);
  if (mode === 'mistakes' && !isMistake) return null;

  if (reviewed.kind === 'brilliant') {
    return {
      mood: 'praise',
      title: `Nước thiên tài! (${san})`,
      message: reviewed.main,
      canRetry: false,
    };
  }
  if (reviewed.kind === 'great' || reviewed.kind === 'best') {
    return {
      mood: 'praise',
      title: reviewed.kind === 'great' ? `Nước đi tuyệt vời! (${san})` : `Nước tốt nhất! (${san})`,
      message: reviewed.main,
      canRetry: false,
    };
  }
  if (reviewed.kind === 'book') {
    return {
      mood: 'praise',
      title: `Chuẩn sách khai cuộc (${san})`,
      message: reviewed.main,
      canRetry: false,
    };
  }
  if (reviewed.kind === 'excellent' || reviewed.kind === 'good') {
    return {
      mood: 'info',
      title: reviewed.kind === 'excellent' ? `Rất tốt (${san})` : `Nước ổn định (${san})`,
      message: reviewed.main,
      suggestion: reviewed.better ?? undefined,
      canRetry: false,
    };
  }
  if (reviewed.kind === 'inaccuracy') {
    return {
      mood: 'warn',
      title: `Hơi thiếu chính xác (${san})`,
      message: reviewed.main,
      suggestion: reviewed.better ?? undefined,
      canRetry: true,
    };
  }

  // miss, mistake, blunder
  const titleMap: Record<'miss' | 'mistake' | 'blunder', string> = {
    miss: `Tiếc quá, bạn bỏ lỡ cơ hội! (${san})`,
    mistake: `Cẩn thận, nước này hơi mạo hiểm (${san})`,
    blunder: `Khoan đã! Sai lầm nghiêm trọng (${san})`,
  };
  return {
    mood: 'blunder',
    title: titleMap[reviewed.kind as 'miss' | 'mistake' | 'blunder'],
    message: reviewed.main,
    suggestion: reviewed.better ?? undefined,
    canRetry: true,
  };
}

/**
 * Sinh gợi ý 2 nấc từ nước tốt nhất (UCI) tại thế cờ `fen`.
 * Nấc 1: Chỉ ra quân cờ và ô xuất phát.
 * Nấc 2: Đọc rõ nước đi chuẩn SAN (kết hợp mũi tên trên GameBoard).
 */
export function buildHintText(fen: string, bestLan: string | null | undefined, level: 1 | 2): string | null {
  if (!bestLan || bestLan.length < 4) return null;
  const from = bestLan.slice(0, 2) as Square;
  const chess = new Chess(fen);
  const piece = chess.get(from);
  if (!piece) return null;

  if (level === 1) {
    return `Gợi ý: Hãy chú ý quân ${PIECE_NAME[piece.type]} đang đứng ở ô ${from}.`;
  }
  const san = uciToSan(fen, bestLan);
  return san
    ? `Nước tối ưu nhất lúc này là ${san} (xem mũi tên xanh trên bàn cờ).`
    : `Hãy di chuyển quân ${PIECE_NAME[piece.type]} từ ${from} đến ${bestLan.slice(2, 4)}.`;
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const KEY = 'co-vua:coach-mode';

export function loadCoachMode(store: Store): CoachMode {
  try {
    const val = store.getItem(KEY);
    return val === 'off' || val === 'mistakes' || val === 'full' ? val : 'off';
  } catch {
    return 'off';
  }
}

export function saveCoachMode(store: Store, mode: CoachMode): void {
  try {
    store.setItem(KEY, mode);
  } catch {
    // Trình duyệt chặn lưu: vẫn dùng được bình thường.
  }
}
