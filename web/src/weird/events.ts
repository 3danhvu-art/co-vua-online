import { ABILITY_INFO, ABILITY_KINDS, type Color, type MoveKind, type WeirdEvent } from 'shared';
import { type Translate, vietnamese } from '../i18n/locale';
import { PIECE_KIND } from '../ui/game-data';
import type { LogEvent } from '../ui/weird';

/** Tên ability theo kiểu nước (chỉ các kiểu tiêu ability). */
const KIND_NAME: Partial<Record<MoveKind, string>> = {
  boost: 'Pushing Confident', quick: 'Quick Feet', jump: 'Jump', bash: 'Bash Push', forceCastle: 'Force Castle',
};
const BACK = 'rnbqkbnr';

/** Tên quân theo ô xuất phát, ví dụ "Mã b1". */
export function pieceName(id: string, t: Translate = vietnamese): string {
  const rank = id[1];
  const type = rank === '2' || rank === '7' ? 'p' : BACK[id.charCodeAt(0) - 97];
  return t('coloredPiece', t(PIECE_KIND[type as keyof typeof PIECE_KIND]), id);
}

/** Phe của quân theo ô xuất phát. */
export const sideOf = (id: string): Color => (id[1] <= '2' ? 'w' : 'b');

/**
 * Dòng nhật ký, ghi theo phe của quân gây ra hiệu ứng (Shield: phe người giữ Shield); null nếu là nước đi thường.
 * Sự kiện thời tiết không có quân (đợt, kỹ năng) ghi theo `turn`: bên đến lượt sau nước đó.
 * `extra`: thế cờ trước nước đó đang chờ nước thêm của Xe (pass là bỏ nước thêm); ngược lại pass là bị thời tiết khống chế.
 */
export function describe(event: WeirdEvent, t: Translate = vietnamese, turn?: Color, extra = false): Omit<LogEvent, 'turn'> | null {
  const line = describeText(event, t, extra);
  if (!line) return null;
  if ('piece' in event) return { side: sideOf(event.piece), ...line };
  return turn ? { side: turn, ...line } : null;
}


/** Nước dùng ability: ghi đúng quân giữ ability (Force Castle là Xe, không phải Vua đi). */
function moveText(event: Extract<WeirdEvent, { type: 'move' }>, t: Translate): { text: string; kind: LogEvent['kind'] } | null {
  if (!ABILITY_KINDS.includes(event.kind)) return null;
  if (event.kind === 'forceCastle') {
    // Vua sang cột g thì Xe ở h, sang cột c thì Xe ở a, cùng hàng.
    const rook = `${event.to[0] === 'g' ? 'h' : 'a'}${event.to[1]}`;
    return { text: t('events.0Uses1', pieceName(rook, t), 'Force Castle'), kind: 'ability' };
  }
  if (event.kind === 'boost') return { text: t('events.0BoostMove', pieceName(event.piece, t)), kind: 'ability' };
  return { text: t('events.0Uses1', pieceName(event.piece, t), KIND_NAME[event.kind] ?? event.kind), kind: 'ability' };
}

function describeText(event: WeirdEvent, t: Translate, extra: boolean): { text: string; kind: LogEvent['kind'] } | null {
  const name = (id: string) => pieceName(id, t);
  const list = (ids: readonly string[]) => ids.map(name).join(', ');
  switch (event.type) {
    case 'move':
      return moveText(event, t);
    case 'capture':
      return { text: t('events.0Captures1', name(event.piece), name(event.target)), kind: 'capture' };
    case 'promote':
      return { text: t('events.0PromotesTo1', name(event.piece), t(PIECE_KIND[event.to as keyof typeof PIECE_KIND])), kind: 'ability' };
    case 'ability':
      return null; // kích hoạt đã có dòng riêng (move/boom/...), chỉ dùng để lộ ability
    case 'shield':
      return { text: t('events.shieldOf0Blocks1', name(event.piece), name(event.by)), kind: 'ability' };
    case 'ignore':
      return {
        text: t('events.breakOf0Ignores1Of2', name(event.piece), event.abilities.map((a) => ABILITY_INFO[a].name).join(', '), name(event.target)),
        kind: 'ability',
      };
    case 'boom':
      return {
        text: event.removed.length
          ? t('events.boomOf0Removes1', name(event.piece), list(event.removed))
          : t('events.boomOf0RemovesNothing', name(event.piece)),
        kind: 'ability',
      };
    case 'zombie':
      return { text: t('events.0ReturnsAsZombieAt1', name(event.piece), event.square), kind: 'ability' };
    case 'fear':
      return { text: t('events.fearOf0Slows1', name(event.piece), list(event.affected)), kind: 'ability' };
    case 'boost':
      return { text: t('events.boostOf0Gives1', name(event.piece), list(event.affected)), kind: 'ability' };
    case 'push':
      return { text: t('events.bash0Pushes1To2', name(event.piece), name(event.target), event.to), kind: 'ability' };
    case 'crown':
      return { text: t('events.struggle0Crowned', name(event.piece)), kind: 'ability' };
    case 'pass':
      return extra
        ? { text: t('events.0SkipsExtraMove', name(event.piece)), kind: 'ability' }
        : { text: t('events.0PassStunned', name(event.piece)), kind: 'ability' };
    case 'wave':
      return { text: t(event.phase === 'start' ? 'events.waveStart' : 'events.waveEnd', t(`weather.${event.kind}` as const)), kind: 'ability' };
    case 'skill':
      return { text: t('events.skill', t(`weather.skill.${event.skill}` as const), event.squares.join(', ')), kind: 'ability' };
    case 'burn':
      return { text: t('events.0Burn1', name(event.piece), event.stacks), kind: 'ability' };
    case 'burned':
      return { text: t('events.0BurnedAt1', name(event.piece), event.square), kind: 'capture' };
    case 'fell':
      return { text: t('events.0FellAt1', name(event.piece), event.square), kind: 'capture' };
    case 'stunned':
      return { text: t('events.0Stunned1', name(event.piece), event.turns), kind: 'ability' };
    case 'card':
    case 'draw':
    case 'swap':
    case 'expose':
    case 'reveal':
    case 'bump':
    case 'ghostEnd':
    case 'ghostHit':
      return null; // nhật ký bài (có ẩn thông tin theo bên xem) làm ở task giao diện
  }
}
