import { useLayoutEffect, useRef } from 'react';
import { type Color, replay, statusOf } from 'shared';
import { useSkin } from '../ui/SkinProvider';
import { promotionSfx, resultSfx, skinMoveSfx } from './skinSfx';
import { playSfx, soundManager } from './soundManager';
import type { SfxName } from './themes';

export type ClassifyMoveSfxOptions = {
  skinId?: string;
  fen?: string;
  perspectiveColor?: Color;
  skipOutcome?: boolean;
  pieceOnly?: boolean;
};

/** Xác định SFX chuẩn cho nước đi cuối cùng (ưu tiên kết quả, sau đó hiệu ứng phong cấp riêng của skin). */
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

    const skin = options.skinId ?? 'default';
    if (!options.pieceOnly && !options.skipOutcome && status.over) {
      return outcomeSfx(status.winner, options.perspectiveColor, skin);
    }

    // Keep the promotion animation audible even when the new piece gives check.
    if (last.promotion && skin !== 'default') {
      const cue = promotionSfx(skin, last.color);
      if (cue !== 'promote') return cue;
    }
    if (chess.inCheck()) {
      if (skin !== 'pet-board') return skinMoveSfx(skin, last.color, 'check');
      // A discovered check belongs to the revealed attacker. On a double check prefer the moved piece.
      const king = chess.findPiece({ type: 'k', color: chess.turn() })[0];
      const attackers = chess.attackers(king, last.color);
      const from = attackers.includes(last.to) ? last.to : attackers[0];
      return skinMoveSfx(skin, last.color, 'check', from && chess.get(from)?.type);
    }
    if (last.promotion || last.flags.includes('p')) return 'promote';
    if (last.flags.includes('k') || last.flags.includes('q')) return 'castle';
    const capture = last.captured || last.flags.includes('c') || last.flags.includes('e');
    return skinMoveSfx(skin, last.color, capture ? 'capture' : 'move', last.piece);
  } catch {
    return null;
  }
}

export function useSfxSkin() {
  const { skin } = useSkin();
  const artId=skin.artId ?? skin.id;
  useLayoutEffect(() => { void soundManager.preloadSkinSfx(artId); }, [artId]);
  return artId;
}

export type UseMoveSfxOptions = Omit<ClassifyMoveSfxOptions, 'skinId'> & {
  enabled?: boolean;
};

/** Phát SFX mỗi khi danh sách nước đi tăng thêm (bỏ qua lúc khởi tạo từ localStorage hoặc khi lùi/reset). */
export function useMoveSfx(moves: readonly string[], options: UseMoveSfxOptions = {}): void {
  const { fen, perspectiveColor, skipOutcome, pieceOnly, enabled = true } = options;
  const skinId = useSfxSkin();
  const prevRef = useRef({ len: moves.length, fen });

  useLayoutEffect(() => {
    if (fen !== prevRef.current.fen) {
      prevRef.current = { len: moves.length, fen };
      return;
    }
    const steppedOne = moves.length === prevRef.current.len + 1;
    prevRef.current.len = moves.length;
    if (!steppedOne || !enabled) return;

    const sfx = classifyChessMoveSfx(moves, { skinId, fen, perspectiveColor, skipOutcome, pieceOnly });
    // A decisive move-derived result can only come from checkmate.
    if (sfx) playResultOrMove(sfx, skinId, sfx === 'skin-crimson-win' || sfx === 'skin-crimson-lose');
  }, [moves.length, skinId, fen, perspectiveColor, skipOutcome, pieceOnly, enabled]);
}

export type GameEndLike = {
  winner: Color | null;
  reason?: string;
};

export function outcomeSfx(winner: Color | null, perspectiveColor?: Color, skin = 'default'): SfxName {
  const result = winner === null ? 'draw' : perspectiveColor && winner !== perspectiveColor ? 'lose' : 'win';
  // With no personal perspective the shared board celebrates the winner.
  return resultSfx(skin, perspectiveColor ?? winner ?? 'w', result);
}

export function playResultOrMove(sound: SfxName, skin: string, checkmate: boolean) {
  if (skin === 'royal-crimson' && checkmate) playSfx('skin-crimson-mate');
  playSfx(sound);
}

/** Phát SFX thắng/hoà/thua một lần khi kết quả ván cờ chuyển từ chưa kết thúc -> đã kết thúc. */
export function useOutcomeSfx(
  outcome: GameEndLike | null | undefined,
  perspectiveColor?: Color,
  overrideSfx?: SfxName | null,
): void {
  const { skin } = useSkin();
  const prevRef = useRef<GameEndLike | null | undefined>(outcome);

  useLayoutEffect(() => {
    const becameOver = !prevRef.current && Boolean(outcome);
    prevRef.current = outcome;
    if (!becameOver || !outcome) return;

    if (overrideSfx === null) return;
    const side = perspectiveColor ?? outcome.winner ?? 'w';
    const cue = overrideSfx === 'game-win' ? resultSfx(skin.artId ?? skin.id, side, 'win')
      : overrideSfx === 'game-lose' ? resultSfx(skin.artId ?? skin.id, side, 'lose')
      : overrideSfx === 'game-draw' ? resultSfx(skin.artId ?? skin.id, side, 'draw')
      : overrideSfx ?? outcomeSfx(outcome.winner, perspectiveColor, skin.artId ?? skin.id);
    playResultOrMove(cue, skin.artId ?? skin.id, outcome.reason === 'checkmate');
  }, [outcome, perspectiveColor, overrideSfx, skin.id]);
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
