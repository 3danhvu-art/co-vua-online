import type { Color } from '../../rules';
import { fileOf, type Piece, type WeirdState } from '../board';
import { attacks, inCheck, legalMoves, type WeirdMove } from '../moves';
import { between, envOf } from '../weather/env';

/** Vùng sương của color: Trắng hàng 1–4 (ô 0–31), Đen hàng 5–8 (ô 32–63). */
export const inFogZone = (color: Color, square: number) => (color === 'w' ? square < 32 : square >= 32);

/**
 * Ô quân của chủ sương trong vùng sương mà viewer không thấy.
 * Chiếu luôn hiện: quân đang chiếu Vua viewer (luật thật) thì không ẩn. Quân của viewer trong vùng sương vẫn hiện.
 */
function fogHidden(state: WeirdState, viewer: Color): number[] {
  const fog = state.cards?.fog;
  if (!fog || fog.color === viewer) return [];
  const env = envOf(state);
  const king = state.board.findIndex((p) => p?.color === viewer && p.type === 'k');
  return state.board.flatMap((p, i) =>
    p?.color === fog.color && inFogZone(fog.color, i) && !(king >= 0 && attacks(state.board, i, env).includes(king)) ? [i] : [],
  );
}

/** Quân của chủ Lượt Ma đã đi giả và còn trên bàn: ô thật, ô giả. viewer là chủ thì không có gì. */
export function ghostPieces(state: Pick<WeirdState, 'board' | 'cards'>, viewer: Color): { piece: Piece; real: number; fake: number }[] {
  const ghost = state.cards?.ghost;
  if (!ghost || ghost.color === viewer) return [];
  return state.board.flatMap((piece, real) => {
    const fake = piece?.color === ghost.color ? ghost.at[piece.id] : undefined;
    return piece && fake !== undefined ? [{ piece, real, fake }] : [];
  });
}

/** Ô có quân thật mà viewer không thấy: quân trong sương, vị trí thật của quân Lượt Ma đã đi giả. */
export function hiddenFrom(state: WeirdState, viewer: Color): ReadonlySet<number> {
  return new Set([...fogHidden(state, viewer), ...ghostPieces(state, viewer).map((g) => g.real)]);
}

/** Định danh quân có bóng giả ở square mà bên đang đi thấy (Lượt Ma của bên kia); null nếu không có. */
export function decoyAt(state: WeirdState, square: number): string | null {
  return ghostPieces(state, state.turn).find((g) => g.fake === square)?.piece.id ?? null;
}

/** Bóng giả của quân id tan (bị đụng): quân thật hiện lại ở ô thật cho đối thủ. */
export function dropDecoy<S extends Pick<WeirdState, 'cards'>>(state: S, id: string): S {
  const ghost = state.cards!.ghost!;
  const { [id]: _gone, ...at } = ghost.at;
  return { ...state, cards: { ...state.cards!, ghost: { ...ghost, at } } };
}

export type Resolved =
  | { kind: 'real'; move: WeirdMove }
  | { kind: 'bump'; stopAt: number; revealed: number }
  | { kind: 'forbidden' };

const same = (a: WeirdMove, b: WeirdMove) => a.from === b.from && a.to === b.to && a.kind === b.kind && a.promotion === b.promotion;

/**
 * Luật va chạm (spec 3.4) cho nước viewMove lấy từ góc nhìn của bên đang đi:
 * 1. có trong nước hợp lệ thật → real;
 * 2. luật thật cấm vì Vua (Vua vào ô bị quân ẩn khống chế, ghim bởi quân ẩn) → forbidden;
 * 3. trên đường có quân ẩn → bump, dừng ô ngay trước quân ẩn đầu tiên (đứng yên nếu kề);
 * 4. đích là quân ẩn mà nước không ăn được (Tốt đi thẳng, Bash không đẩy được) → bump, đứng yên.
 * Kết quả bump vẫn để Vua bị chiếu (chặn chiếu bị cản giữa đường) → forbidden; ngoài ra mọi trường hợp khác → forbidden.
 * legal: nước hợp lệ thật của state (truyền bản đã tính sẵn để khỏi sinh lại).
 */
export function resolveMove(state: WeirdState, viewMove: WeirdMove, legal: readonly WeirdMove[] = legalMoves(state)): Resolved {
  const real = legal.find((m) => same(m, viewMove));
  if (real) return { kind: 'real', move: real };
  const { from, to, kind } = viewMove;
  const { board, turn } = state;
  const piece = board[from];
  // Dịch Chuyển (swap) không trượt qua đường và chỉ đổi với quân mình, nên quân ẩn không chặn được: không thật là bị cấm.
  if (!piece || kind === 'castle' || kind === 'forceCastle' || kind === 'enpassant' || kind === 'pass' || kind === 'swap' || state.extra !== null) {
    return { kind: 'forbidden' };
  }
  const env = envOf(state);

  // 2. Đi tới đích (ăn nếu có) mà Vua bị chiếu theo luật thật: bị cấm, không lộ gì.
  const intended = [...board];
  intended[from] = null;
  intended[to] = piece;
  if (inCheck(intended, turn, env)) return { kind: 'forbidden' };

  const hidden = hiddenFrom(state, turn);
  const path = kind === 'jump' ? [] : (between(from, to) ?? []);
  const at = path.findIndex((sq) => hidden.has(sq));
  const captures = !(kind === 'bash' || (piece.type === 'p' && fileOf(from) === fileOf(to)));
  let bump: { stopAt: number; revealed: number };
  if (at >= 0) bump = { stopAt: at === 0 ? from : path[at - 1], revealed: path[at] };
  else if (hidden.has(to) && !captures) bump = { stopAt: from, revealed: to };
  else return { kind: 'forbidden' };

  // Nước bị chặn vẫn phải để Vua an toàn (không đi nước nào để mình bị chiếu).
  const after = [...board];
  after[from] = null;
  after[bump.stopAt] = piece;
  if (inCheck(after, turn, env)) return { kind: 'forbidden' };
  return { kind: 'bump', ...bump };
}
