/** Phần dùng chung của các trang chơi Weird trên máy (hai người chung máy, đấu với máy). */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  type AbilityCode, type Color, type Deck, deckErrors, hiddenFrom, isGhostAction, isMoveAction, type Loadout, loadoutErrors, type MoveInput,
  nameOf, type Played, type PieceType, newWeirdGame, replayWeird, type Status, type WeirdAction, type WeirdEvent, type WeirdPiece, type WeirdState, weirdStatus, type WeirdStatus, weirdView,
} from 'shared';
import { playSfx } from '../audio/soundManager';
import { chessStatus } from '../i18n/chessStatus';
import { useLocale } from '../i18n/LocaleProvider';
import type { Translate } from '../i18n/locale';
import { PixelDialog } from '../ui/components';
import { ABILITY, type PieceCode } from '../ui/game-data';
import type { LogEntry, PieceInfo } from '../ui/match';
import { describe, pieceName, sideOf } from './events';
import { abilityEntries } from './LoadoutEditor';
import { shotsOf } from './vfxPlan';
import type { VfxShots } from './WeirdVfx';

/**
 * Phần bản lưu đủ để dựng lại ván: `moves` là danh sách hành động (nước đi, đánh bài, đổi bài, nước giả);
 * bản lưu cũ chỉ có nước đi và không có `decks` (ván không bài).
 */
export type GameRecord = { white: Loadout; black: Loadout; seed?: number; decks?: Record<Color, Deck>; moves: readonly WeirdAction[] };

export const loadoutsOf = ({ white, black }: Pick<GameRecord, 'white' | 'black'>): Record<Color, Loadout> => ({ w: white, b: black });
export const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
export const squareIndex = (sq: string) => (sq.charCodeAt(1) - 49) * 8 + sq.charCodeAt(0) - 97;

/** Bản lưu có bộ đồ hợp lệ và mọi nước đi lại được. */
export function isPlayable(data: Partial<GameRecord>): data is GameRecord {
  try {
    if (!Array.isArray(data.moves) || !data.white || !data.black) return false;
    if (loadoutErrors('w', data.white).length || loadoutErrors('b', data.black).length) return false;
    if (data.decks && (deckErrors(data.decks.w ?? []).length || deckErrors(data.decks.b ?? []).length)) return false;
    replayWeird(loadoutsOf(data as GameRecord), data.moves, data.seed, data.decks); // ném lỗi nếu hỏng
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

/**
 * Sự kiện về quân của bên kia mà viewer không thấy (spec thẻ bài 3.3, 4): quân đó (trước hoặc sau hành động)
 * hay ô của sự kiện nằm trong `unseen` (ô ẩn với viewer trước và sau hành động). Bóng giả tan luôn công khai.
 */
export function eventHidden(
  before: WeirdState, after: WeirdState, event: WeirdEvent, viewer: Color | null, unseen: ReadonlySet<number> = unseenOf(before, after, viewer),
): boolean {
  if (viewer === null || !('piece' in event) || event.type === 'ghostHit' || sideOf(event.piece) === viewer) return false;
  const at = [before.board.findIndex((p) => p?.id === event.piece), after.board.findIndex((p) => p?.id === event.piece)];
  if ('square' in event) at.push(squareIndex(event.square));
  return at.some((i) => unseen.has(i));
}

/** Ô viewer không thấy trước hoặc sau một hành động (rỗng nếu hiện thật hoặc ván không bài). */
function unseenOf(before: WeirdState, after: WeirdState, viewer: Color | null): ReadonlySet<number> {
  if (viewer === null || !before.cards) return new Set();
  return new Set([...hiddenFrom(before, viewer), ...hiddenFrom(after, viewer)]);
}

/**
 * Ability đã lộ của mỗi bên, lấy từ sự kiện (quân đã bị ăn không còn trên bàn nhưng ability vẫn đã lộ).
 * Với viewer: ability dùng trong lúc quân bị ẩn (trong sương) chưa tính là lộ.
 */
export function revealedOf(played: readonly Played[], start: WeirdState, viewer: Color | null = null): Record<Color, Set<AbilityCode>> {
  const out: Record<Color, Set<AbilityCode>> = { w: new Set(), b: new Set() };
  for (const [i, { state, events }] of played.entries()) {
    const before = i === 0 ? start : played[i - 1].state;
    const unseen = unseenOf(before, state, viewer);
    for (const e of events) {
      if (eventHidden(before, state, e, viewer, unseen)) continue;
      if (e.type === 'ability') out[sideOf(e.piece)].add(e.ability);
      if (e.type === 'ignore') e.abilities.forEach((a) => out[sideOf(e.target)].add(a));
      if (e.type === 'expose') e.abilities.forEach((a) => out[sideOf(e.piece)].add(a));
    }
  }
  return out;
}

/** Sự kiện công khai vẫn ghi khi nước đi bị ẩn với bên xem (thời tiết, bài, quân Trợ Quân hiện hình, Lượt Ma). */
const PUBLIC_EVENTS: ReadonlySet<WeirdEvent['type']> = new Set(['wave', 'skill', 'reveal', 'ghostEnd', 'ghostHit', 'card', 'draw', 'swap']);

/**
 * Hành động bị ẩn với viewer (spec thẻ bài mục 4): nước đi của bên kia mà quân đi từ ô viewer không thấy,
 * hoặc tới ô viewer không thấy sau nước đó (nước trong sương). null = không ẩn gì (ván không bài, hoặc đã hết ván).
 */
function hiddenMove(before: WeirdState, after: WeirdState, action: WeirdAction, viewer: Color | null): boolean {
  if (viewer === null || !before.cards || !isMoveAction(action) || before.turn === viewer) return false;
  return hiddenFrom(before, viewer).has(squareIndex(action.from)) || hiddenFrom(after, viewer).has(squareIndex(action.to));
}

/**
 * Dựng lại ván từ bản lưu và mọi thứ bảng chơi cần: nhật ký, danh sách nước, tên ability, hiệu ứng nước cuối.
 * viewer: bên đang nhìn màn hình ('turn' = bên đến lượt, hai người một máy) — nhật ký, danh sách nước, ô nước cuối
 * không lộ điều bên đó không thấy (nước trong sương, nước giả, loại quân Trợ Quân); null hoặc hết ván = hiện thật (spec mục 4).
 * Kêu âm thanh khi có đúng một nước mới (không kêu khi Đi lại hay tải lại trang).
 */
export function useWeirdGame(record: GameRecord, seenBy: Color | 'turn' | null = null) {
  const { t } = useLocale();
  const { white, black, seed, decks, moves } = record;
  const { state, played } = useMemo(() => replayWeird({ w: white, b: black }, moves, seed, decks), [white, black, seed, decks, moves]);
  const start = useMemo(() => newWeirdGame({ w: white, b: black }, { seed, decks }), [white, black, seed, decks]);
  const status = weirdStatus(state);
  const viewer = status.over ? null : seenBy === 'turn' ? state.turn : seenBy;
  const before = (i: number) => (i === 0 ? start : played[i - 1].state);
  const hidden = played.map((p, i) => hiddenMove(before(i), p.state, moves[i], viewer));
  const unseen = played.map((p, i) => unseenOf(before(i), p.state, viewer));

  // Số nước theo fullmove của thế cờ trước nước đó (nước thêm của Xe không làm lệch).
  const turnOf = (i: number) => (i === 0 ? 1 : played[i - 1].state.fullmove);
  const afterCastle = (i: number) => i > 0 && played[i - 1].state.extra !== null;
  const log: LogEntry[] = played.flatMap((p, i) =>
    p.events.flatMap((event): LogEntry[] => {
      const entry = (line: { side: Color; text: string; kind?: LogEntry['kind'] }) => [
        { turn: turnOf(i), side: line.side, text: line.text, kind: line.kind ?? 'move' },
      ];
      if ((hidden[i] && !PUBLIC_EVENTS.has(event.type)) || eventHidden(before(i), p.state, event, viewer, unseen[i])) {
        // Nước trong sương: chỉ biết quân mình bị ăn, không biết quân nào ăn.
        return event.type === 'capture' && sideOf(event.target) === viewer
          ? entry({ side: before(i).turn, text: t('events.capturedHidden', pieceName(event.target, t)), kind: 'capture' })
          : [];
      }
      let placed: PieceType | undefined;
      if (event.type === 'card' && event.card === 'reinforce') {
        const target = p.state.board[squareIndex(event.targets[0])];
        if (target && target.id[0] === 'R' && target.color === event.color) placed = target.type;
      }
      const line = describe(event, t, p.state.turn, afterCastle(i), { viewer, placed });
      return line ? entry(line) : [];
    }),
  );
  // Nước thêm (hoặc bỏ) của Xe sau Force Castle ghi chung với nước nhập thành.
  // Với viewer: nước trong sương của bên kia ghi chung "(nước ẩn)", nước giả của bên kia không ghi ô.
  const shownNotation = (p: Played, i: number) => {
    if (hidden[i]) return t('cards.hiddenMove');
    const action = moves[i];
    if (viewer !== null && isGhostAction(action) && before(i).turn !== viewer) return '[ghost]';
    return p.notation;
  };
  const notation = played.reduce<string[]>((list, p, i) => {
    const text = shownNotation(p, i);
    return afterCastle(i) && list.length ? [...list.slice(0, -1), `${list.at(-1)} ${text}`] : [...list, text];
  }, []);

  const revealed = revealedOf(played, start, viewer);
  const names = (side: Color) =>
    abilityEntries(side === 'w' ? white : black).map(({ code, name }) =>
      revealed[side].has(code) ? t('weirdLocal.revealedName', name) : name,
    );

  // Nước đi cuối để tô ô và chạy hiệu ứng; hành động cuối là bài (đánh, đổi, nước giả) thì không có.
  // Nước cuối bị ẩn với viewer (trong sương): không tô ô, không hiệu ứng.
  const lastAction = moves.at(-1);
  const last: MoveInput | null = lastAction && isMoveAction(lastAction) && !hidden.at(-1) ? lastAction : null;
  const lastPlayed = played.at(-1);
  // Shield chặn: không có sự kiện move nên quân ăn đứng yên, cũng không có capture.
  const moved = lastPlayed?.events.some((e) => e.type === 'move') ?? false;
  const shielded = lastPlayed?.events.some((e) => e.type === 'shield') ?? false;
  const fx = last && lastPlayed
    ? {
      id: moves.length,
      from: moved ? last.from : last.to,
      to: last.to,
      capture: lastPlayed.events.some((e) => e.type === 'capture'),
      check: null,
      promote: lastPlayed.events.some((e) => e.type === 'promote'),
    }
    : null;

  // VFX một lần của nước cuối (WeirdVfx chỉ chạy khi id tăng đúng 1).
  // Hành động bài vẫn tăng id (không có hiệu ứng) để nước đi sau đó vẫn chạy VFX.
  const vfx: VfxShots | null = useMemo(() => {
    if (!lastPlayed) return null;
    if (!last) return { id: moves.length, shots: [] };
    return { id: moves.length, shots: shotsOf(before(played.length - 1), lastPlayed.state, last, lastPlayed.events) };
  }, [played, last]);

  const prevLenRef = useRef(moves.length);
  useEffect(() => {
    const steppedOne = moves.length === prevLenRef.current + 1;
    prevLenRef.current = moves.length;
    if (!steppedOne) return;
    if (status.over) {
      playSfx(status.winner ? 'game-win' : 'game-draw');
      return;
    }
    // Đánh bài, đổi bài, nước giả: không phải nước đi nên không kêu tiếng đi quân (chưa có âm thanh riêng cho bài).
    if (!lastAction || !isMoveAction(lastAction)) return;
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
  }, [moves.length]);

  return { state, played, status, log, notation, names: { w: names('w'), b: names('b') }, last, fx, vfx, shielded };
}

/** Nước bỏ lượt: nước thêm của Xe gửi ô Xe; bị thời tiết khống chế gửi ô Vua. */
export function passMove(state: WeirdState): MoveInput | null {
  const at = state.extra ?? state.board.findIndex((p) => p?.type === 'k' && p.color === state.turn);
  return at >= 0 ? { from: nameOf(at), to: nameOf(at) } : null;
}

/**
 * Bàn cờ theo góc nhìn của viewer (ván có bài: ẩn quân trong sương, bóng giả, quân Trợ Quân giả dạng).
 * reveal: ván đã hết (xem lại) thì hiện mọi thứ thật.
 */
export const seenBoard = (state: WeirdState, viewer: Color, reveal = false) =>
  (state.cards && !reveal ? weirdView(state, viewer) : state).board;

/** Bảng thông tin quân đang xem: chỉ ability đã lộ và trạng thái công khai. */
export function pieceInfo(piece: WeirdPiece, square: string, t: Translate): PieceInfo {
  return {
    code: `${piece.color}${piece.type === 'z' ? 'p' : piece.type}` as PieceCode,
    square,
    abilities: piece.shown,
    status: [
      ...(piece.type === 'z' ? [t('weirdLocal.zombieStatus') + (piece.wait > 0 ? ` ${t('weirdLocal.zombieWaiting')}` : '')] : []),
      ...piece.spent.filter((a) => piece.shown.includes(a)).map((a) => t('weirdLocal.abilityUsed', ABILITY[a].name)),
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
