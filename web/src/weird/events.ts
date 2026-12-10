import { type Translate, vietnamese } from '../i18n/locale';
import type { Color, WeirdEvent } from 'shared';
import type { LogEvent } from '../ui/weird';

import { PIECE_KIND } from '../ui/game-data';
const BACK = 'rnbqkbnr';

/** Tên quân theo ô xuất phát, ví dụ "Mã b1". */
export function pieceName(id: string, t: Translate = vietnamese): string {
  const rank = id[1];
  const type = rank === '2' || rank === '7' ? 'p' : BACK[id.charCodeAt(0) - 97];
  return t('coloredPiece', t(PIECE_KIND[type as keyof typeof PIECE_KIND]), id);
}

/** Phe của quân theo ô xuất phát. */
export const sideOf = (id: string): Color => (id[1] <= '2' ? 'w' : 'b');

/** Dòng nhật ký, ghi theo phe của quân gây ra hiệu ứng; null nếu là nước đi thường. */
export function describe(event: WeirdEvent, t: Translate = vietnamese): Omit<LogEvent, 'turn'> | null {
  const line = describeText(event, t);
  if (!line) return null;
  const subject = event.type === 'block' ? event.target : event.type === 'drag' ? event.source : event.piece;
  return { side: sideOf(subject), ...line };
}

function describeText(event: WeirdEvent, t: Translate): { text: string; kind: LogEvent['kind'] } | null {
  switch (event.type) {
    case 'move':
      return null;
    case 'capture':
      return { text: t('events.0Captures1', pieceName(event.piece, t), pieceName(event.target, t)), kind: 'capture' };
    case 'block':
      return { text: t('events.0BlocksACaptureBy', pieceName(event.target, t), pieceName(event.piece, t)), kind: 'ability' };
    case 'slow':
      return { text: t('events.0IsSlowedFor1', pieceName(event.piece, t), event.turns), kind: 'ability' };
    case 'drag':
      return { text: t('events.0TakesDown1', pieceName(event.source, t), event.removed.map((id) => pieceName(id, t)).join(', ')), kind: 'ability' };
    case 'promote':
      return { text: t('events.0PromotesTo1', pieceName(event.piece, t), t(PIECE_KIND[event.to])), kind: 'ability' };
  }
}
