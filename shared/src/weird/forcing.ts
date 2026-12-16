import { fileOf, live, other, rankOf, step, type WeirdState } from './board';
import { MAX_PER_PIECE } from './loadout';
import { ABILITY_KINDS, applyMove, inCheck, type WeirdMove } from './moves';
import { envOf, warnings } from './weather/env';

export function imminent({ weather }: WeirdState) {
  return weather && warnings(weather).find((p) => p.at === weather.ply + 1
    && (p.skill === 'collapse' || p.skill === 'rock'));
}

/** Phải xét cả nước né và phản đòn, kể cả khi không bên nào ăn quân. */
export function weatherEmergency(state: WeirdState) {
  return !!imminent(state)?.squares.some((sq) => state.board[sq]?.color === state.turn && state.board[sq]?.type !== 'k');
}

/** Chỉ phục vụ thứ tự tìm. advanceWeird vẫn quyết định khiên, choáng và quân thực sự rơi hố. */
export function dangerousPush(state: WeirdState, move: WeirdMove) {
  if (move.kind !== 'bash' || !state.weather || !state.board[move.to]) return false;
  const back = step(move.to, fileOf(move.to) - fileOf(move.from), rankOf(move.to) - rankOf(move.from));
  return state.weather.tiles.some((tile) => tile.skill === 'collapse' && tile.squares.includes(back))
    || !!imminent(state)?.squares.includes(back);
}

export function tacticalMove(state: WeirdState, move: WeirdMove) {
  if (move.promotion || move.kind === 'enpassant' || dangerousPush(state, move)) return true;
  if (move.kind !== 'bash' && move.kind !== 'pass' && state.board[move.to]?.color === other(state.turn)) return true;
  // Force Castle mở thêm một nước Xe, có thể tạo đòn chiếu hoặc tránh thời tiết.
  if (move.kind === 'forceCastle') return true;
  return ABILITY_KINDS.includes(move.kind) && inCheck(applyMove(state, move).state.board, other(state.turn), envOf(state));
}

/** Chỉ gọi với góc nhìn đã lọc. Không hỏi bàn thật xem đối thủ có mang Pawn Boom.
 * Nếu vụ nổ giả định để lộ Vua, bỏ nước ấy khỏi gợi ý, giữ nguyên luật và điểm công khai. */
export function safeHintMoves(view: WeirdState, moves: WeirdMove[]): WeirdMove[] {
  if (view.extra !== null || view.board.some(p => p && p.color !== view.turn && p.abilities.includes('boom'))) return moves;
  const env = envOf(view);
  return moves.filter(move => {
    if (move.kind === 'pass' || move.kind === 'bash') return true;
    const square = move.kind === 'enpassant' ? step(move.to, 0, view.turn === 'w' ? -1 : 1) : move.to;
    const target = view.board[square];
    if (!target || target.color === view.turn || target.abilities.length >= MAX_PER_PIECE || live(view.board[move.from]!, 'break')) return true;
    const board = [...view.board];
    board[square] = { ...target, abilities: [...target.abilities, 'boom'] };
    return !inCheck(applyMove({ ...view, board }, move).state.board, view.turn, env);
  });
}

/** Lửa cộng tầng khi đến lượt chủ quân, sau khi giảm thời hạn thảm.
 * Cần xét cả nước rời thảm và nước đáp làm quân còn trên thảm bị cháy. */
export function criticalBurn({ board, turn, weather }: WeirdState) {
  return !!weather?.tiles.some(tile => tile.skill === 'carpet' && tile.left >= 2
    && tile.squares.some(square => {
      const p = board[square];
      return p && p.burn >= 4 && tile.left > (p.color === turn ? 2 : 1);
    }));
}
