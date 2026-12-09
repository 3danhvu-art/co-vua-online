import type { Color, WeirdEvent } from 'shared';
import type { LogEvent } from '../ui/weird';

export const PIECE_NAME: Record<string, string> = { p: 'Tốt', n: 'Mã', b: 'Tượng', r: 'Xe', q: 'Hậu', k: 'Vua' };
const BACK = 'rnbqkbnr';

/** Tên quân theo ô xuất phát, ví dụ "Mã b1". */
export function pieceName(id: string): string {
  const rank = id[1];
  const type = rank === '2' || rank === '7' ? 'p' : BACK[id.charCodeAt(0) - 97];
  return `${PIECE_NAME[type]} ${id}`;
}

/** Phe của quân theo ô xuất phát. */
export const sideOf = (id: string): Color => (id[1] <= '2' ? 'w' : 'b');

/** Dòng nhật ký, ghi theo phe của quân gây ra hiệu ứng; null nếu là nước đi thường. */
export function describe(event: WeirdEvent): Omit<LogEvent, 'turn'> | null {
  const line = describeText(event);
  if (!line) return null;
  const subject = event.type === 'block' ? event.target : event.type === 'drag' ? event.source : event.piece;
  return { side: sideOf(subject), ...line };
}

function describeText(event: WeirdEvent): { text: string; kind: LogEvent['kind'] } | null {
  switch (event.type) {
    case 'move':
      return null;
    case 'capture':
      return { text: `${pieceName(event.piece)} ăn ${pieceName(event.target)}`, kind: 'capture' };
    case 'block':
      return { text: `${pieceName(event.target)} chặn đòn ăn của ${pieceName(event.piece)}`, kind: 'ability' };
    case 'slow':
      return { text: `${pieceName(event.piece)} bị Làm chậm ${event.turns} lần đi`, kind: 'ability' };
    case 'drag':
      return { text: `${pieceName(event.source)} kéo theo ${event.removed.map(pieceName).join(', ')}`, kind: 'ability' };
    case 'promote':
      return { text: `${pieceName(event.piece)} phong cấp thành ${PIECE_NAME[event.to]}`, kind: 'ability' };
  }
}
