import { useLayoutEffect, useRef } from 'react';
import { type Color, replay, statusOf } from 'shared';
import { playSfx } from './soundManager';
import type { SfxName } from './themes';

export type ClassifyMoveSfxOptions = {
  fen?: string;
  perspectiveColor?: Color;
  skipOutcome?: boolean;
  pieceOnly?: boolean;
};

/** Xác định SFX chuẩn cho nước đi cuối cùng (ưu tiên: kết thúc ván > chiếu > phong cấp > nhập thành > ăn quân > đi thường). */
export function classifyChessMoveSfx(
  moves: readonly string[],
  options: ClassifyMoveSfxOptions = {},
): SfxName | null {
  if (moves.length === 0) return null;
  try {
    const chess = replay(moves, options.fen);
    const last = chess.history({ verbose: true }).at(-1);
    if (!last) return null;
    const status = statusOf(chess);

    if (!options.pieceOnly && !options.skipOutcome && status.over) {
      if (status.reason === 'checkmate') {
        if (options.perspectiveColor) {
          return status.winner === options.perspectiveColor ? 'game-win' : 'game-lose';
        }
        return 'game-win';
      }
      return 'game-draw';
    }

    if (chess.inCheck()) return 'check';
    if (last.promotion || last.flags.includes('p')) return 'promote';
    if (last.flags.includes('k') || last.flags.includes('q')) return 'castle';
    if (last.captured || last.flags.includes('c') || last.flags.includes('e')) return 'capture';
    return 'move';
  } catch {
    return null;
  }
}

export type UseMoveSfxOptions = ClassifyMoveSfxOptions & {
  enabled?: boolean;
};

/** Phát SFX mỗi khi danh sách nước đi tăng thêm (bỏ qua lúc khởi tạo từ localStorage hoặc khi lùi/reset). */
export function useMoveSfx(moves: readonly string[], options: UseMoveSfxOptions = {}): void {
  const { fen, perspectiveColor, skipOutcome, pieceOnly, enabled = true } = options;
  const prevRef = useRef({ len: moves.length, fen });

  useLayoutEffect(() => {
    if (fen !== prevRef.current.fen) {
      prevRef.current = { len: moves.length, fen };
      return;
    }
    const steppedOne = moves.length === prevRef.current.len + 1;
    prevRef.current.len = moves.length;
    if (!steppedOne || !enabled) return;

    const sfx = classifyChessMoveSfx(moves, { fen, perspectiveColor, skipOutcome, pieceOnly });
    if (sfx) playSfx(sfx);
  }, [moves.length, fen, perspectiveColor, skipOutcome, pieceOnly, enabled]);
}

export type GameEndLike = {
  winner: Color | null;
};

/** Phát SFX thắng/hoà/thua một lần khi kết quả ván cờ chuyển từ chưa kết thúc -> đã kết thúc. */
export function useOutcomeSfx(
  outcome: GameEndLike | null | undefined,
  perspectiveColor?: Color,
  overrideSfx?: SfxName | null,
): void {
  const prevRef = useRef<GameEndLike | null | undefined>(outcome);

  useLayoutEffect(() => {
    const becameOver = !prevRef.current && Boolean(outcome);
    prevRef.current = outcome;
    if (!becameOver || !outcome) return;

    if (overrideSfx !== undefined) {
      if (overrideSfx) playSfx(overrideSfx);
      return;
    }

    if (outcome.winner === null) {
      playSfx('game-draw');
    } else if (perspectiveColor) {
      playSfx(outcome.winner === perspectiveColor ? 'game-win' : 'game-lose');
    } else {
      playSfx('game-win');
    }
  }, [outcome, perspectiveColor, overrideSfx]);
}

/** Phát 'clock-low' một lần mỗi khi đồng hồ người chơi vượt xuống ngưỡng cảnh báo (<= thresholdMs). */
export function useClockLowSfx(
  remainingMs: number | null | undefined,
  active: boolean,
  thresholdMs = 15_000,
): void {
  const warnedRef = useRef(false);
  const prevMsRef = useRef<number | null>(remainingMs ?? null);

  useLayoutEffect(() => {
    const ms = remainingMs ?? null;
    if (ms === null || ms > thresholdMs) {
      warnedRef.current = false;
      prevMsRef.current = ms;
      return;
    }
    const prev = prevMsRef.current;
    prevMsRef.current = ms;

    if (!active || ms <= 0 || warnedRef.current) return;
    // Chỉ cảnh báo khi thực sự vừa giảm từ > ngưỡng xuống <= ngưỡng (tránh phát ngay khi mới reload trang).
    if (prev === null || prev > thresholdMs) {
      warnedRef.current = true;
      playSfx('clock-low');
    }
  }, [remainingMs, active, thresholdMs]);
}
