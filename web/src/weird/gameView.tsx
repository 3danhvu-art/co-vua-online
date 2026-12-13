/** Phần dùng chung của các trang chơi Weird trên máy (hai người chung máy, đấu với máy). */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  type AbilityCode, type Color, type Loadout, loadoutErrors, type MoveInput, nameOf, type Played,
  newWeirdGame, replayWeird, type Status, type WeirdPiece, type WeirdState, weirdStatus, type WeirdStatus,
} from 'shared';
import { outcomeSfx } from '../audio/chessSfx';
import { playSfx } from '../audio/soundManager';
import { chessStatus } from '../i18n/chessStatus';
import { useLocale } from '../i18n/LocaleProvider';
import type { Translate } from '../i18n/locale';
import { PixelDialog } from '../ui/components';
import { ABILITY, type PieceCode } from '../ui/game-data';
import type { LogEntry, PieceInfo } from '../ui/match';
import { describe, sideOf } from './events';
import { abilityEntries } from './LoadoutEditor';
import { shotsOf } from './vfxPlan';
import type { VfxShots } from './WeirdVfx';

/** Phần bản lưu đủ để dựng lại ván. */
export type GameRecord = { white: Loadout; black: Loadout; seed?: number; moves: readonly MoveInput[] };

export const loadoutsOf = ({ white, black }: Pick<GameRecord, 'white' | 'black'>): Record<Color, Loadout> => ({ w: white, b: black });
export const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
export const squareIndex = (sq: string) => (sq.charCodeAt(1) - 49) * 8 + sq.charCodeAt(0) - 97;

/** Bản lưu có bộ đồ hợp lệ và mọi nước đi lại được. */
export function isPlayable(data: Partial<GameRecord>): data is GameRecord {
  try {
    if (!Array.isArray(data.moves) || !data.white || !data.black) return false;
    if (loadoutErrors('w', data.white).length || loadoutErrors('b', data.black).length) return false;
    replayWeird(loadoutsOf(data as GameRecord), data.moves, data.seed); // ném lỗi nếu hỏng
    return true;
  } catch {
    return false;
  }
}

/** Ván lưu trong localStorage: đọc bằng `load` (null nếu không có / hỏng), ghi lại sau mỗi lần đổi, null thì xoá. */
export function useStoredGame<T>(key: string, load: () => T | null) {
  const [saved, setSaved] = useState<T | null>(load);
  useEffect(() => {
    try {
      if (saved) localStorage.setItem(key, JSON.stringify(saved));
      else localStorage.removeItem(key);
    } catch {
      // Trình duyệt chặn lưu: vẫn chơi được.
    }
  }, [key, saved]);
  return [saved, setSaved] as const;
}

/** Ability đã lộ của mỗi bên, lấy từ sự kiện (quân đã bị ăn không còn trên bàn nhưng ability vẫn đã lộ). */
function revealedOf(played: readonly Played[]): Record<Color, Set<AbilityCode>> {
  const out: Record<Color, Set<AbilityCode>> = { w: new Set(), b: new Set() };
  for (const { events } of played) {
    for (const e of events) {
      if (e.type === 'ability') out[sideOf(e.piece)].add(e.ability);
      if (e.type === 'ignore') e.abilities.forEach((a) => out[sideOf(e.target)].add(a));
    }
  }
  return out;
}

/**
 * Dựng lại ván từ bản lưu và mọi thứ bảng chơi cần: nhật ký, danh sách nước, tên ability, hiệu ứng nước cuối.
 * Kêu âm thanh khi có đúng một nước mới (không kêu khi Đi lại hay tải lại trang).
 */
export function useWeirdGame(record: GameRecord, perspectiveColor?: Color) {
  const { t } = useLocale();
  const { white, black, seed, moves } = record;
  const { state, played } = useMemo(() => replayWeird({ w: white, b: black }, moves, seed), [white, black, seed, moves]);
  const status = weirdStatus(state);

  // Số nước theo fullmove của thế cờ trước nước đó (nước thêm của Xe không làm lệch).
  const turnOf = (i: number) => (i === 0 ? 1 : played[i - 1].state.fullmove);
  const afterCastle = (i: number) => i > 0 && played[i - 1].state.extra !== null;
  const log: LogEntry[] = played.flatMap((p, i) =>
    p.events.flatMap((event) => {
      const line = describe(event, t, p.state.turn, afterCastle(i));
      return line ? [{ turn: turnOf(i), side: line.side, text: line.text, kind: line.kind ?? 'move' }] : [];
    }),
  );
  // Nước thêm (hoặc bỏ) của Xe sau Force Castle ghi chung với nước nhập thành.
  const notation = played.reduce<string[]>(
    (list, p, i) => (afterCastle(i) && list.length ? [...list.slice(0, -1), `${list.at(-1)} ${p.notation}`] : [...list, p.notation]),
    [],
  );

  const revealed = revealedOf(played);
  const names = (side: Color) =>
    abilityEntries(side === 'w' ? white : black).map(({ code, name }) =>
      revealed[side].has(code) ? t('weirdLocal.revealedName', name) : name,
    );

  const last = moves.at(-1) ?? null;
  const lastPlayed = played.at(-1);
  const [animated, setAnimated] = useState<Played>();
  // Shield chặn: không có sự kiện move nên quân ăn đứng yên, cũng không có capture.
  const moved = lastPlayed?.events.find((e) => e.type === 'move');
  const shielded = lastPlayed?.events.some((e) => e.type === 'shield') ?? false;
  const fx = lastPlayed && animated === lastPlayed && moved && state.board[squareIndex(moved.to)]?.id === moved.piece
    ? {
      id: moves.length,
      from: moved.from,
      to: moved.to,
      capture: lastPlayed.events.some((e) => e.type === 'capture'),
      check: null,
      promote: lastPlayed.events.some((e) => e.type === 'promote'),
    }
    : null;

  // VFX một lần của nước cuối (WeirdVfx chỉ chạy khi id tăng đúng 1).
  const vfx: VfxShots | null = useMemo(() => {
    if (!last || !lastPlayed) return null;
    const before = played.at(-2)?.state ?? newWeirdGame({ w: white, b: black }, { seed });
    return { id: moves.length, shots: shotsOf(before, lastPlayed.state, last, lastPlayed.events) };
  }, [played]);

  const prevLenRef = useRef(moves.length);
  useEffect(() => {
    const steppedOne = moves.length === prevLenRef.current + 1;
    prevLenRef.current = moves.length;
    setAnimated(steppedOne ? lastPlayed : undefined);
    if (!steppedOne) return;
    if (status.over) {
      playSfx(outcomeSfx(status.winner ?? null, perspectiveColor));
      return;
    }
    if (status.check) {
      playSfx('check');
      return;
    }
    if (lastPlayed?.events.some((e) => e.type === 'promote')) {
      playSfx('promote');
      return;
    }
    if (lastPlayed?.events.some((e) => e.type === 'capture')) {
      playSfx('capture');
      return;
    }
    playSfx('move');
  }, [moves.length, lastPlayed, perspectiveColor]);

  return { state, played, status, log, notation, names: { w: names('w'), b: names('b') }, last, fx, vfx, shielded };
}

/** Nước bỏ lượt: nước thêm của Xe gửi ô Xe; bị thời tiết khống chế gửi ô Vua. */
export function passMove(state: WeirdState): MoveInput | null {
  const at = state.extra ?? state.board.findIndex((p) => p?.type === 'k' && p.color === state.turn);
  return at >= 0 ? { from: nameOf(at), to: nameOf(at) } : null;
}

/** Bảng thông tin quân đang xem: phe mình xem toàn bộ, đối thủ chỉ hiện kỹ năng đã lộ. */
export function pieceInfo(piece: WeirdPiece, square: string, t: Translate, viewer: Color): PieceInfo {
  const own = piece.color === viewer;
  return {
    code: `${piece.color}${piece.type === 'z' ? 'p' : piece.type}` as PieceCode,
    square,
    abilities: own ? piece.abilities : piece.shown,
    shown: piece.shown,
    own,
    status: [
      ...(piece.type === 'z' ? [t('weirdLocal.zombieStatus') + (piece.wait > 0 ? ` ${t('weirdLocal.zombieWaiting')}` : '')] : []),
      ...piece.spent.filter((a) => own || piece.shown.includes(a)).map((a) => t('weirdLocal.abilityUsed', ABILITY[a].name)),
      ...(piece.type !== 'z' && piece.wait > 0 ? [t('weirdLocal.restStatus')] : []),
      ...(piece.boost > 0 ? [t('weirdLocal.boostStatus', piece.boost)] : []),
      ...(piece.fear > 0 ? [t('weirdLocal.fearStatus', piece.fear)] : []),
    ],
  };
}

/** Dòng trạng thái; thua vì thời tiết có chữ riêng. */
export function statusText(status: WeirdStatus, t: Translate): string {
  if (status.over && (status.reason === 'burned' || status.reason === 'fell')) {
    const side = (c: Color) => t(c === 'w' ? 'white' : 'black');
    return t(status.reason === 'burned' ? 'weather.kingBurned' : 'weather.kingFell', side(status.winner === 'w' ? 'b' : 'w'), side(status.winner));
  }
  return chessStatus(status as Status, t);
}

/** Cảnh báo nước ăn bị cấm vì hiệu ứng của quân bị ăn sẽ làm lộ Vua. */
export function ForbiddenDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useLocale();
  useEffect(() => {
    if (open) playSfx('illegal');
  }, [open]);
  return (
    <PixelDialog
      open={open}
      tone="danger"
      title={t('weirdLocal.cannotCapture')}
      onClose={onClose}
      actions={<button className="wc-btn primary" data-autofocus onClick={onClose}>{t('weirdLocal.understood')}</button>}
    >
      <p>{t('weirdLocal.forbiddenWarning')}</p>
    </PixelDialog>
  );
}
