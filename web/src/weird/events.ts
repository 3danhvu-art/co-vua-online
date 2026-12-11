import { ABILITY_INFO, ABILITY_KINDS, type Color, type MoveKind, type WeirdEvent } from 'shared';
import type { LogEvent } from '../ui/weird';

export const PIECE_NAME: Record<string, string> = { p: 'Tốt', n: 'Mã', b: 'Tượng', r: 'Xe', q: 'Hậu', k: 'Vua' };
/** Tên ability theo kiểu nước (chỉ các kiểu tiêu ability). */
const KIND_NAME: Partial<Record<MoveKind, string>> = {
  boost: 'Pushing Confident', quick: 'Quick Feet', jump: 'Jump', bash: 'Bash Push', forceCastle: 'Force Castle',
};
const BACK = 'rnbqkbnr';

/** Tên quân theo ô xuất phát, ví dụ "Mã b1". */
export function pieceName(id: string): string {
  const rank = id[1];
  const type = rank === '2' || rank === '7' ? 'p' : BACK[id.charCodeAt(0) - 97];
  return `${PIECE_NAME[type]} ${id}`;
}

/** Phe của quân theo ô xuất phát. */
export const sideOf = (id: string): Color => (id[1] <= '2' ? 'w' : 'b');

const list = (ids: readonly string[]) => ids.map(pieceName).join(', ');

/** Dòng nhật ký, ghi theo phe của quân gây ra hiệu ứng (Shield: phe người giữ Shield); null nếu là nước đi thường. */
export function describe(event: WeirdEvent): Omit<LogEvent, 'turn'> | null {
  const line = describeText(event);
  if (!line) return null;
  return { side: sideOf(event.piece), ...line };
}

/** Nước dùng ability: ghi đúng quân giữ ability (Force Castle là Xe, không phải Vua đi). */
function moveText(event: Extract<WeirdEvent, { type: 'move' }>): { text: string; kind: LogEvent['kind'] } | null {
  if (!ABILITY_KINDS.includes(event.kind)) return null;
  if (event.kind === 'forceCastle') {
    // Vua sang cột g thì Xe ở h, sang cột c thì Xe ở a, cùng hàng.
    const rook = `${event.to[0] === 'g' ? 'h' : 'a'}${event.to[1]}`;
    return { text: `${pieceName(rook)} dùng Force Castle`, kind: 'ability' };
  }
  if (event.kind === 'boost') return { text: `${pieceName(event.piece)} đi nâng cao (Pushing Confident)`, kind: 'ability' };
  return { text: `${pieceName(event.piece)} dùng ${KIND_NAME[event.kind]}`, kind: 'ability' };
}

function describeText(event: WeirdEvent): { text: string; kind: LogEvent['kind'] } | null {
  switch (event.type) {
    case 'move':
      return moveText(event);
    case 'capture':
      return { text: `${pieceName(event.piece)} ăn ${pieceName(event.target)}`, kind: 'capture' };
    case 'promote':
      return { text: `${pieceName(event.piece)} phong cấp thành ${PIECE_NAME[event.to]}`, kind: 'ability' };
    case 'ability':
      return null; // kích hoạt đã có dòng riêng (move/boom/...), chỉ dùng để lộ ability
    case 'shield':
      return { text: `Shield của ${pieceName(event.piece)} chặn ${pieceName(event.by)}`, kind: 'ability' };
    case 'ignore':
      return {
        text: `Break của ${pieceName(event.piece)} bỏ qua ${event.abilities.map((a) => ABILITY_INFO[a].name).join(', ')} của ${pieceName(event.target)}`,
        kind: 'ability',
      };
    case 'boom':
      return {
        text: event.removed.length
          ? `Pawn Boom của ${pieceName(event.piece)} loại ${list(event.removed)}`
          : `Pawn Boom của ${pieceName(event.piece)} nổ nhưng không loại được quân nào`,
        kind: 'ability',
      };
    case 'zombie':
      return { text: `${pieceName(event.piece)} hiện lại thành Zombie ở ${event.square}`, kind: 'ability' };
    case 'fear':
      return { text: `Fear Sacrifice của ${pieceName(event.piece)} làm ${list(event.affected)} giảm tầm`, kind: 'ability' };
    case 'boost':
      return { text: `Pushing Confident của ${pieceName(event.piece)}: ${list(event.affected)} được +1 tầm`, kind: 'ability' };
    case 'push':
      return { text: `Bash Push: ${pieceName(event.piece)} đẩy ${pieceName(event.target)} về ${event.to}`, kind: 'ability' };
    case 'crown':
      return { text: `Struggle Round: ${pieceName(event.piece)} lên làm Vua`, kind: 'ability' };
    case 'pass':
      return { text: `${pieceName(event.piece)} bỏ nước đi thêm`, kind: 'ability' };
  }
}
