import { fileOf, other, rankOf, step, type WeirdState } from './board';
import { ABILITY_KINDS, applyMove, inCheck, type WeirdMove } from './moves';
import { envOf, warnings } from './weather/env';

function imminent({ weather }: WeirdState) {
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
