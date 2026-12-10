import type { MessageKey } from '../i18n/messages/vi';
import { type Translate, vietnamese } from '../i18n/locale';
import { Chess, type Square } from 'chess.js';
import type { MoveKind } from '../analysis/judge';
import { uciToSan } from '../analysis/material';
import { PIECE_KIND } from '../ui/game-data';
import type { Reviewed } from '../analysis/useAnalysis';

export type CoachMode = 'off' | 'mistakes' | 'full';

export const COACH_MODES: Record<CoachMode, { label: MessageKey; desc: MessageKey }> = {
  off: { label: "coachMode.off.label", desc: "coachMode.off.desc" },
  mistakes: { label: "coachMode.mistakes.label", desc: "coachMode.mistakes.desc" },
  full: { label: "coachMode.full.label", desc: "coachMode.full.desc" },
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
  reviewed: Reviewed | undefined,
  isPlayerMove: boolean,
  mode: CoachMode,
  t: Translate = vietnamese,
): CoachAdvice | null {
  if (mode === 'off' || !reviewed) return null;

  // Khi máy vừa đi xong: chỉ nhắc nếu ở chế độ toàn trận và máy vừa đi nước yếu
  if (!isPlayerMove) {
    if (mode !== 'full') return null;
    if (MISTAKE_KINDS.includes(reviewed.kind)) {
      return {
        mood: 'info',
        title: t('coach.aChanceToCounterattack'),
        message: t('coach.opponentMistake'),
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
      title: t('coach.brilliantMove'),
      message: reviewed.main,
      canRetry: false,
    };
  }
  if (reviewed.kind === 'great' || reviewed.kind === 'best') {
    return {
      mood: 'praise',
      title: reviewed.kind === 'great' ? t('coach.greatMove') : t('coach.bestMove'),
      message: reviewed.main,
      canRetry: false,
    };
  }
  if (reviewed.kind === 'book') {
    return {
      mood: 'praise',
      title: t('coach.bookMove'),
      message: reviewed.main,
      canRetry: false,
    };
  }
  if (reviewed.kind === 'excellent' || reviewed.kind === 'good') {
    return {
      mood: 'info',
      title: reviewed.kind === 'excellent' ? t('coach.excellentMove') : t('coach.solidMove'),
      message: reviewed.main,
      suggestion: reviewed.better ?? undefined,
      canRetry: false,
    };
  }
  if (reviewed.kind === 'inaccuracy') {
    return {
      mood: 'warn',
      title: t('coach.aSlightInaccuracy'),
      message: reviewed.main,
      suggestion: reviewed.better ?? undefined,
      canRetry: true,
    };
  }

  // miss, mistake, blunder
  const titleMap: Record<'miss' | 'mistake' | 'blunder', string> = {
    miss: t('coach.aMissedOpportunity'),
    mistake: t('coach.aRiskyChoice'),
    blunder: t('coach.aSeriousMistake'),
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
export function buildHintText(fen: string, bestLan: string | null | undefined, level: 1 | 2, t: Translate = vietnamese): string | null {
  if (!bestLan || bestLan.length < 4) return null;
  const from = bestLan.slice(0, 2) as Square;
  const chess = new Chess(fen);
  const piece = chess.get(from);
  if (!piece) return null;

  if (level === 1) {
    return t('coach.pieceHint', t(PIECE_KIND[piece.type]), from);
  }
  const san = uciToSan(fen, bestLan);
  return san
    ? t('coach.moveHint', san)
    : t('coach.squareHint', t(PIECE_KIND[piece.type]), from, bestLan.slice(2, 4));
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
