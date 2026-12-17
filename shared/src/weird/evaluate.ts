import type { Color } from '../rules';
import { fileOf, live, other, rankOf, step, type Piece, type PieceType, type WeirdState } from './board';
import { attacks } from './moves';
import { currentBurn, scoreWeather, type WeatherThreat } from './weather/forecast';
import { distance, envOf } from './weather/env';
import { PIECE_VALUE, scoreTactics } from './tactics';
import { cardPotential, emptyFactors, total, type SideFactors, type WeirdFactors } from './factors';

export { PIECE_VALUE } from './tactics';

const relativeRank = (square: number, color: Color) => color === 'w' ? rankOf(square) : 7 - rankOf(square);
const centrality = (square: number) => 7 - Math.abs(3.5 - rankOf(square)) - Math.abs(3.5 - fileOf(square));

function development(type: PieceType, square: number, color: Color): number {
  if (type === 'p') return 5 * relativeRank(square, color);
  if (type === 'k') return 0;
  return 2 * centrality(square);
}

/** Mốc huấn luyện để so sánh các bộ trọng số mới. */
export function evaluateWeirdBaseline(state: WeirdState, side: Color): number {
  let score = 0;
  for (const [square, piece] of state.board.entries()) {
    if (!piece) continue;
    const value = PIECE_VALUE[piece.type] + development(piece.type, square, piece.color)
      + piece.abilities.filter((code) => live(piece, code)).length * 13
      + piece.boost * 5 - piece.fear * 10 - piece.wait * 12;
    score += piece.color === side ? value : -value;
  }
  return score;
}

// Tối đa 24 đơn vị ở thế xuất phát. Giảm dần khi đổi Hậu, Xe, Tượng và Mã.
const PHASE: Record<PieceType, number> = { p: 0, z: 0, n: 1, b: 1, r: 2, q: 4, k: 0 };
const CENTER = [27, 28, 35, 36]; // d4, e4, d5, e5
const PASSED_BONUS = [0, 4, 8, 16, 32, 62, 115, 0];

function sideInfo() {
  return {
    control: new Uint8Array(64),
    pawnControl: new Uint8Array(64),
    pawns: [] as number[],
    pawnFiles: new Uint8Array(8),
    bishopShades: 0,
    space: 0,
  };
}

type SideInfo = ReturnType<typeof sideInfo>;

function inspectBoard(state: WeirdState) {
  const env = envOf(state);
  const sides = { w: sideInfo(), b: sideInfo() };
  const reach: number[][] = [];
  let phase = 0;
  for (const [square, piece] of state.board.entries()) {
    if (!piece) continue;
    const own = sides[piece.color];
    phase += PHASE[piece.type];
    if (piece.type === 'p') {
      own.pawns.push(square);
      own.pawnFiles[fileOf(square)]++;
    }
    if (piece.type === 'b' && !env.walls.has(square)) {
      const shade = (fileOf(square) + rankOf(square)) % 2;
      own.bishopShades |= 1 << shade;
    }
    // Theo luật Weird, quân đang chờ hoặc choáng vẫn khống chế ô dù chưa thể đi.
    reach[square] = attacks(state.board, square, env);
    for (const target of reach[square]) {
      if (!own.control[target] && relativeRank(target, piece.color) >= 4) own.space++;
      own.control[target]++;
      if (piece.type === 'p') own.pawnControl[target]++;
    }
  }
  const zones = {
    wall: new Map<number, number>(),
    collapse: new Map<number, number>(),
  };
  for (const tile of state.weather?.tiles ?? []) {
    if (tile.skill !== 'wall' && tile.skill !== 'collapse') continue;
    const zone = zones[tile.skill];
    for (const square of tile.squares) zone.set(square, Math.max(zone.get(square) ?? 0, tile.left));
  }

  return { sides, reach, env, zones, opening: Math.min(24, phase) / 24 };
}

type Position = ReturnType<typeof inspectBoard>;

function pawnScore(state: WeirdState, square: number, piece: Piece, position: Position) {
  const { sides, env, zones, opening } = position;
  const own = sides[piece.color];
  const enemy = sides[other(piece.color)];
  const file = fileOf(square);
  const rank = relativeRank(square, piece.color);
  const isolated = !own.pawnFiles[file - 1] && !own.pawnFiles[file + 1];
  const behind = own.pawns.some((target) => fileOf(target) === file && relativeRank(target, piece.color) > rank);
  let score = rank * 3 + (own.pawnControl[square] ? 9 : 0);
  if (isolated) score -= 12;
  if (behind) score -= 16;
  if (CENTER.includes(square)) score += Math.round(14 * opening);

  // Chỉ Tốt đầu cột có thể nhận thưởng Tốt thông. Zombie không phong cấp.
  const passed = !behind && !enemy.pawns.some((target) =>
    Math.abs(fileOf(target) - file) <= 1 && relativeRank(target, piece.color) > rank);
  if (passed) {
    const next = step(square, 0, piece.color === 'w' ? 1 : -1);
    const blocked = state.board[next] || env.walls.has(next) || env.walls.has(square) || zones.collapse.has(next)
      || piece.fear > 0 || piece.stun > 0 || piece.wait > 0;
    const unsafe = enemy.control[next] && !own.control[next];
    const advance = blocked ? 0.25 : unsafe ? 0.65 : 1;
    score += Math.round(PASSED_BONUS[rank] * (1.3 - 0.6 * opening) * advance);
  }
  return score;
}

function kingScore(state: WeirdState, square: number, color: Color, position: Position) {
  const { sides, env, opening, zones } = position;
  const enemy = sides[other(color)];
  const forward = color === 'w' ? 1 : -1;
  let shelter = 0;
  let pressure = 0;
  let escapes = 0;
  for (let df = -1; df <= 1; df++) {
    for (let dr = -1; dr <= 1; dr++) {
      const target = step(square, df, dr);
      if (target < 0 || target === square) continue;
      const neighbor = state.board[target];
      if (dr === forward && neighbor?.color === color && neighbor.type === 'p') shelter += 16;
      if (enemy.control[target]) pressure += Math.min(2, enemy.control[target]) * 7;
      else if (!neighbor && !env.walls.has(target) && !zones.collapse.has(target)) escapes++;
    }
  }
  if (state.extra === null) {
    for (const hole of zones.collapse.keys()) {
      if (distance(hole, square) === 1) {
        pressure += 18;
        break;
      }
    }
  }
  const check = enemy.control[square] ? 30 : 0;
  const center = centrality(square);
  const safety = shelter - 4 * center - (escapes === 0 && pressure > 0 ? 12 : 0);
  const activity = center * 6;
  return Math.round(opening * safety + (1 - opening) * activity) - pressure - check;
}

function activityScore(state: WeirdState, square: number, piece: Piece, position: Position, scores: WeirdFactors) {
  const { sides, reach, env, zones, opening } = position;
  if (env.walls.has(square)) return 0;
  const own = sides[piece.color];
  const enemy = sides[other(piece.color)];
  const weight = piece.type === 'n' || piece.type === 'b' ? 4 : piece.type === 'r' ? 2 : piece.type === 'z' ? 3 : 1;
  const count = (targets: number[]) => {
    let mobility = 0;
    for (const target of targets) {
      if (state.board[target]?.color !== piece.color && !enemy.pawnControl[target] && !zones.collapse.has(target)) mobility++;
    }
    return weight * mobility;
  };
  const available = piece.wait || piece.stun ? 0 : count(reach[square]);
  let normal = available;
  if (piece.wait || piece.stun || piece.fear || piece.weak || piece.chill || env.chill.has(square)) {
    // Tách riêng phần thay đổi tầm đi. Không trừ lại số ô bị khóa trong điểm thời tiết.
    const board = [...state.board];
    board[square] = { ...piece, weak: 0, fear: 0, chill: 0 };
    normal = count(attacks(board, square, { ...env, chill: new Set() }));
  }
  // Trong ván thẻ, giảm cả tầm gốc và tầm còn lại theo cùng tỷ lệ.
  // Quân bị khóa hoàn toàn luôn có tổng điểm cơ động bằng 0.
  const potential = cardPotential(state, normal);
  scores.mobility += potential;
  scores.restriction += cardPotential(state, available) - potential;
  const rank = relativeRank(square, piece.color);
  const file = fileOf(square);
  const center = centrality(square);
  switch (piece.type) {
    case 'n':
    case 'b': {
      const developed = rank > 0 ? Math.round(12 * opening) : 0;
      return developed + (piece.type === 'n' ? 5 : 2) * center;
    }
    case 'r': {
      const openFile = own.pawnFiles[file] ? 0 : enemy.pawnFiles[file] ? 10 : 20;
      return openFile + (rank === 6 ? 16 : 0);
    }
    case 'q': return center;
    default: return 0;
  }
}

export const REVIVE_RESERVE = 15;

function scoreEffects(state: WeirdState, square: number, piece: Piece, position: Position, scores: WeirdFactors) {
  const { zones } = position;
  const { color, type } = piece;
  const material = PIECE_VALUE[type];
  // Tường Băng tạm dừng bộ đếm choáng. Bộ đếm chờ vẫn giảm khi hết lượt.
  const wallLeft = zones.wall.get(square) ?? 0;
  const frozenTurns = color === state.turn ? Math.ceil(wallLeft / 2) : Math.floor(wallLeft / 2);
  // Các trạng thái có thể chồng lấp. Chỉ tính số lượt thực sự bị khóa.
  const held = Math.max(piece.wait, piece.stun + frozenTurns);
  const unavailable = Math.min(4, type === 'p' ? Math.max(held, piece.fear) : held);
  scores.restriction -= Math.round(unavailable * (9 + material * 0.045));
  // Phần tầm giảm ở lượt đầu đã nằm trong activityScore. Tính thêm thời gian kéo dài.
  if (!held && type !== 'p' && piece.fear > 1) scores.restriction -= type === 'n' ? 6 : 2;

  // Dấu chỉ là cơ hội. Cộng vào dự phòng trước khi áp trọng số của ván thẻ.
  if (piece.revive > 0) scores.reserve += REVIVE_RESERVE;
  scores.weather -= currentBurn(piece);
}

function sideScore(state: WeirdState, color: Color, position: Position) {
  const { opening, sides } = position;
  const own = sides[color];
  const scores = emptyFactors();
  scores.position = own.bishopShades === 3 ? 30 : 0;
  scores.control += Math.round(own.space * 2 * opening);
  for (const center of CENTER) scores.control += Math.round(Math.min(2, own.control[center]) * 6 * opening);
  for (const [square, piece] of state.board.entries()) {
    if (piece?.color !== color) continue;
    scores.material += PIECE_VALUE[piece.type];
    scoreEffects(state, square, piece, position, scores);
    if (piece.type === 'k') scores.king += kingScore(state, square, color, position);
    else if (piece.type === 'p') scores.position += pawnScore(state, square, piece, position);
    else scores.position += activityScore(state, square, piece, position, scores);
  }
  return scores;
}

function rawFactors(state: WeirdState, report?: WeatherThreat[], captureWeight?: number): SideFactors {
  const position = inspectBoard(state);
  const scores = { w: sideScore(state, 'w', position), b: sideScore(state, 'b', position) };
  const losses = scoreWeather(state, scores, report);
  scoreTactics(state, position, scores, losses, captureWeight);
  return scores;
}

export function positionFactors(state: WeirdState, report?: WeatherThreat[], captureWeight?: number): SideFactors {
  const scores = rawFactors(state, report, captureWeight);
  scores.w.reserve = cardPotential(state, scores.w.reserve);
  scores.b.reserve = cardPotential(state, scores.b.reserve);
  return scores;
}

/** Điểm theo phe được hỏi. Cây tìm kiếm xử lý kết quả ván trước khi gọi hàm này. */
export function evaluateWeirdPosition(state: WeirdState, side: Color): number {
  const scores = positionFactors(state);
  return total(scores[side]) - total(scores[other(side)]);
}

// A revive mark affects stand-pat only through the owner's reserve.
// Keep its unrounded subtotal: round(0.75 * (skills + marks)) once.
export function reviewReserve(state: WeirdState, side: Color) {
  const scores = rawFactors(state);
  const enemy = scores[other(side)];
  enemy.reserve = cardPotential(state, enemy.reserve);
  const reserve = scores[side].reserve;
  scores[side].reserve = 0;
  return { base: total(scores[side]) - total(enemy), reserve };
}
