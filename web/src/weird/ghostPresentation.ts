import { type Color, isGhostAction, type MoveInput, parseSquare, type WeirdAction, type WeirdPiece, type WeirdState, type PieceType, weirdView } from 'shared';

import type { PieceCode } from '../ui/game-data';
import type { HorrorficSprite } from '../ui/horrorfic-fx';

export type ApparentGhostMove = {
  from: string;
  to: string;
  /** Viewer-projected art only. No identity, waits, or concealed piece data. */
  side: Color;
  type: PieceType;
  sprite: PieceCode;
  sourceSprite: HorrorficSprite;
};
const LETTER = { p:'', z:'', n:'N', b:'B', r:'R', q:'Q', k:'K' } as const;

/**
 * A confirmed ghost move may look like an ordinary move to the non-owner. Both ends
 * must be supported by the two visible boards for that viewer: no guessed trail
 * from an action payload, no extra cue when the apparent mover changed/disappeared.
 */
export function apparentGhostMove(
  before: WeirdState, after: WeirdState, action: WeirdAction | undefined, viewer: Color | null,
): ApparentGhostMove | null {
  if (!action || !isGhostAction(action) || !action.ghost || viewer === null || !before.cards?.ghost || viewer === before.turn
    || before.cards.ghost.color !== before.turn || before.cards.ghost.paused) return null;
  const { from, to } = action.ghost;
  const i = parseSquare(from), j = parseSquare(to);
  if (i === null || j === null || i === j) return null;
  const left = weirdView(before, viewer).board, right = weirdView(after, viewer).board;
  const source = left[i], landing = right[j];
  if (!source || !landing || source.color !== before.turn || left[j] || right[i] || source.id !== landing.id
    || source.type !== landing.type || source.color !== landing.color) return null;
  return { from, to, side:landing.color, type:landing.type, sprite:visibleSprite(landing), sourceSprite:visibleHorrorfic(source) };
}

export function apparentMoveInput(move: ApparentGhostMove): MoveInput {
  return {from:move.from, to:move.to};
}

export function apparentNotation(move: ApparentGhostMove) {
  return LETTER[move.type] + move.from + '-' + move.to;
}

export const visibleSprite = (p: WeirdPiece): PieceCode => `${p.color}${p.type === 'z' ? 'p' : p.type}`;
export const visibleHorrorfic = (p: WeirdPiece): HorrorficSprite =>
  `${p.color}${p.type === 'p' && /^[e-h][1-8]$/.test(p.id) ? 'z' : p.type}` as HorrorficSprite;

/** Internal masked wait sentinel exists for legality, not for drawing a public badge or aura. */
export function canShowWait(piece: WeirdPiece, viewer: Color | null) {
  return !piece.masked || Boolean(piece.known) || viewer === null || viewer === piece.color;
}
