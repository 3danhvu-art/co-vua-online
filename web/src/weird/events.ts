import { copyFor } from '../i18n/extended/copy';
import { ABILITY_INFO, ABILITY_KINDS, type Color, type MoveKind, type PieceType, type WeirdEvent } from 'shared';
import { type Translate, vietnamese } from '../i18n/locale';
import { CARD, PIECE_KIND } from '../ui/game-data';
import type { LogEvent } from '../ui/weird';

/** Tên ability theo kiểu nước (chỉ các kiểu tiêu ability). */
const KIND_NAME: Partial<Record<MoveKind, string>> = {
  boost: 'Pushing Confident', quick: 'Quick Feet', jump: 'Jump', bash: 'Bash Push', forceCastle: 'Force Castle', swap: 'Dịch Chuyển',
};
const BACK = 'rnbqkbnr';

/** Quân Trợ Quân có định danh 'R' + phe + số; quân Phục Sinh có 'V' + phe + loại + số. */
const isReinforced = (id: string) => id[0] === 'R';
const isRevived = (id: string) => id[0] === 'V';

/** Tên quân theo ô xuất phát, ví dụ "Mã b1"; Trợ Quân gọi chung "Trợ Quân trắng"; Phục Sinh theo loại + phe. */
export function pieceName(id: string, t: Translate = vietnamese): string {
  if (isReinforced(id)) return t('coloredPiece', t('card.reinforce'), t(id[1] === 'w' ? 'whiteColor' : 'blackColor'));
  if (isRevived(id)) return t('coloredPiece', t(PIECE_KIND[id[2] as keyof typeof PIECE_KIND]), t(id[1] === 'w' ? 'whiteColor' : 'blackColor'));
  const rank = id[1];
  const type = rank === '2' || rank === '7' ? 'p' : BACK[id.charCodeAt(0) - 97];
  return t('coloredPiece', t(PIECE_KIND[type as keyof typeof PIECE_KIND]), id);
}

/** Phe của quân theo ô xuất phát; Trợ Quân ('Rw1') hoặc Phục Sinh ('Vwq1') theo ký tự phe. */
export const sideOf = (id: string): Color => (isReinforced(id) || isRevived(id) ? (id[1] as Color) : id[1] <= '2' ? 'w' : 'b');

/** Bên xem nhật ký (null = hiện thật, ví dụ sau ván) và loại quân Trợ Quân vừa đặt (cho chủ lá). */
export type DescribeOptions = { viewer?: Color | null; placed?: PieceType };

/**
 * Dòng nhật ký, ghi theo phe của quân gây ra hiệu ứng (Shield: phe người giữ Shield); null nếu là nước đi thường.
 * Sự kiện thời tiết không có quân (đợt, kỹ năng) ghi theo `turn`: bên đến lượt sau nước đó.
 * `extra`: thế cờ trước nước đó đang chờ nước thêm của Xe (pass là bỏ nước thêm); ngược lại pass là bị thời tiết khống chế.
 */
export function describe(
  event: WeirdEvent, t: Translate = vietnamese, turn?: Color, extra = false, options: DescribeOptions = {},
): Omit<LogEvent, 'turn'> | null {
  const line = describeText(event, t, extra, options);
  if (!line) return null;
  // Lộ Diện và bóng giả tan là do bên kia gây ra (quân trong sự kiện là quân bị nhắm).
  if (event.type === 'expose' || event.type === 'ghostHit') return { side: sideOf(event.piece) === 'w' ? 'b' : 'w', ...line };
  if ('piece' in event && event.piece !== undefined) return { side: sideOf(event.piece), ...line };
  if ('color' in event) return { side: event.color, ...line };
  return turn ? { side: turn, ...line } : null;
}


/** Nước dùng ability: ghi đúng quân giữ ability (Force Castle là Xe, không phải Vua đi). */
function moveText(event: Extract<WeirdEvent, { type: 'move' }>, t: Translate): { text: string; kind: LogEvent['kind'] } | null {
  if (!ABILITY_KINDS.includes(event.kind)) return null;
  if (event.kind === 'forceCastle') {
    // Vua sang cột g thì Xe ở h, sang cột c thì Xe ở a, cùng hàng.
    const rook = `${event.to[0] === 'g' ? 'h' : 'a'}${event.to[1]}`;
    return { text: t('events.0Uses1', pieceName(rook, t), copyFor(t, 'Force Castle')), kind: 'ability' };
  }
  if (event.kind === 'boost') return { text: t('events.0BoostMove', pieceName(event.piece, t)), kind: 'ability' };
  return { text: t('events.0Uses1', pieceName(event.piece, t), copyFor(t, KIND_NAME[event.kind] ?? event.kind)), kind: 'ability' };
}

/**
 * Dòng đánh bài (bảng nhật ký tự ghi tên bên phía trước): công khai cho cả hai bên; riêng Trợ Quân chỉ chủ lá (hoặc khi hiện thật) thấy loại quân đặt.
 */
function cardText(event: Extract<WeirdEvent, { type: 'card' }>, t: Translate, { viewer = null, placed }: DescribeOptions): string {
  const name = t(CARD[event.card].name);
  const [square] = event.targets;
  if (event.card === 'reinforce' && square) {
    const owner = viewer === null || viewer === event.color;
    return owner && placed
      ? t('events.cardReinforce', t(PIECE_KIND[placed as keyof typeof PIECE_KIND]), square)
      : t('events.cardReinforceHidden', square);
  }
  return event.targets.length ? t('events.cardOn', name, event.targets.join(', ')) : t('events.card', name);
}

function describeText(event: WeirdEvent, t: Translate, extra: boolean, options: DescribeOptions): { text: string; kind: LogEvent['kind'] } | null {
  const name = (id: string) => pieceName(id, t);
  const list = (ids: readonly string[]) => ids.map(name).join(', ');
  switch (event.type) {
    case 'move':
      return moveText(event, t);
    case 'capture':
      // Quân Trợ Quân bị ăn khi đang giả dạng: lộ loại thật (spec 3.1).
      return {
        text: event.revealed
          ? t('events.0Captures1Revealed', name(event.piece), name(event.target), t(PIECE_KIND[event.revealed as keyof typeof PIECE_KIND]))
          : t('events.0Captures1', name(event.piece), name(event.target)),
        kind: 'capture',
      };
    case 'promote':
      return { text: t('events.0PromotesTo1', name(event.piece), t(PIECE_KIND[event.to as keyof typeof PIECE_KIND])), kind: 'ability' };
    case 'ability':
      return null; // kích hoạt đã có dòng riêng (move/boom/...), chỉ dùng để lộ ability
    case 'shield':
      return { text: t('events.shieldOf0Blocks1', name(event.piece), name(event.by)), kind: 'ability' };
    case 'ignore':
      return {
        text: t('events.breakOf0Ignores1Of2', name(event.piece), event.abilities.map((a) => copyFor(t, ABILITY_INFO[a].name)).join(', '), name(event.target)),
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
    // Bài: không bao giờ ghi lá rút được hay lá đổi (chỉ số lá); Trợ Quân giấu loại với đối thủ.
    case 'card':
      return { text: cardText(event, t, options), kind: 'card' };
    case 'draw':
      return { text: t('events.draw', event.count), kind: 'card' };
    case 'swap':
      return { text: t('events.swap'), kind: 'card' };
    case 'expose':
      return {
        text: event.abilities.length
          ? t('events.expose', name(event.piece), event.abilities.map((a) => copyFor(t, ABILITY_INFO[a].name)).join(', '))
          : t('events.exposeNothing', name(event.piece)),
        kind: 'card',
      };
    case 'reveal':
      return { text: t('events.reveal', name(event.piece), t(PIECE_KIND[event.as as keyof typeof PIECE_KIND]), event.square), kind: 'card' };
    case 'bump':
      return { text: t('events.bump', name(event.piece), event.by, event.at), kind: 'card' };
    case 'ghostHit':
      return { text: t('events.ghostHit', name(event.piece), event.square), kind: 'card' };
    case 'ghostEnd':
      return { text: t('events.ghostEnd'), kind: 'card' };
    case 'chilled':
      return { text: t('events.0Chilled', name(event.piece), event.turns), kind: 'ability' };
    case 'revive':
      return { text: t('events.0Revived', t(PIECE_KIND[event.kind as keyof typeof PIECE_KIND]), event.square), kind: 'ability' };
    case 'skipTurn':
      return { text: t('events.skipTurn', t(event.color === 'w' ? 'white' : 'black')), kind: 'ability' };
    // Luật mới (ruleset 4).
    case 'bless':
      return { text: t('events.bless', name(event.piece)), kind: 'ability' };
    case 'rest':
      return { text: t('events.rest', name(event.piece), event.left), kind: 'ability' };
    case 'return':
      return { text: t('events.return', name(event.piece), event.square), kind: 'ability' };
    case 'gamble':
      return { text: t(event.kept ? 'events.gamble' : 'events.gambleDropped', name(event.piece), event.roll), kind: 'ability' };
    // Sự kiện thử của QA (cổng, bệnh, trượt, lạnh...) chưa có dòng nhật ký trên web.
    default:
      return null;
  }
}
