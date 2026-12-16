import type { Color } from '../rules';
import { crown } from './abilities/struggle';
import { live, other, parseSquare, step, type Piece, type PieceType, type WeirdState } from './board';
import { cardPotential, emptyFactors, total, type SideFactors, type WeirdFactors } from './factors';
import { envOf, warnings } from './weather/env';
import { isGhostActive, legalMoves, placingReinforcement } from './game';
import { abilityCandidates, applyMove, inCheck, type Applied, type WeirdMove } from './moves';

export const PIECE_VALUE: Record<PieceType, number> = { p: 100, z: 65, n: 310, b: 330, r: 500, q: 900, k: 0 };

// Tỷ lệ giá trị của nước ăn tốt nhất được ghi nhận ở biên cây tìm kiếm.
// Hiệu chỉnh bằng các ván tự đấu có thời tiết. Giữ mức gốc cho ván không thời tiết.
const captureWeightFor = (state: WeirdState) => state.weather ? 1 : 0.42;

const LOST_TURN = 34;

type Position = {
  sides: Record<Color, { control: Uint8Array }>;
  reach: number[][];
  zones: { collapse: ReadonlyMap<number, number> };
};
type Holes = ReadonlyMap<number, number>;
type MobilityKind = 'quick' | 'jump' | 'boost' | 'bash';
type Option = { mobility: number; initiative: number; risk: number; targets: Set<number> };

function potential() {
  return {
    // Mỗi kỹ năng chỉ có một lần dùng. Chọn phương án tốt nhất cho từng quân.
    mobility: new Map<number, Partial<Record<MobilityKind, Option>>>(),
    defense: new Map<number, WeirdFactors>(),
    castle: null as WeirdFactors | null,
    confident: 0,
    capture: 0,
  };
}

type Potential = ReturnType<typeof potential>;

function recordOption(own: Potential, square: number, kind: MobilityKind, to: number, mobility: number, initiative = 0, risk = 0) {
  const options = own.mobility.get(square) ?? {};
  const best = options[kind];
  const targets = best?.targets ?? new Set<number>();
  targets.add(to); // Bốn cách phong cấp cũng chỉ mở thêm một ô.
  if (!best || mobility + initiative + risk > best.mobility + best.initiative + best.risk) {
    options[kind] = { mobility, initiative, risk, targets };
  }
  own.mobility.set(square, options);
}

/** Giá trị dự phòng khi đối thủ chưa có nước ăn quân này. */
function reserve(piece: Piece) {
  let value = 0;
  if (live(piece, 'shield')) value += 16 + Math.round(PIECE_VALUE[piece.type] / 24);
  if (live(piece, 'boom')) value += 6;
  if (live(piece, 'fear')) value += 6;
  if (live(piece, 'zombie')) value += 12;
  return value;
}

function usableBoost(piece: Piece) {
  if (piece.wait >= piece.boost || piece.stun >= piece.boost) return 0;
  if (piece.type === 'p' && piece.fear >= piece.boost) return 0;
  return piece.type === 'n' ? 14 : 9;
}

/** Break đã loại hiệu ứng phòng thủ trong applyMove. Không thưởng thêm cho Break
 * vì như vậy lắp Shield sẽ bất lợi hơn để trống khi đối thủ xuyên khiên. */
function captureEffects(applied: Applied, victim: Piece, own: Potential, holes: Holes) {
  const defense = emptyFactors();
  for (const event of applied.events) {
    switch (event.type) {
      case 'shield':
        if (event.against === 'capture') {
          // Bên ăn mất lượt, quân đỡ đòn phải nghỉ một lượt.
          // Không cộng lại giá trị quân được cứu vì nước ăn đã bị loại khỏi điểm rủi ro.
          defense.tempo += LOST_TURN;
          if (!victim.wait && !victim.stun) defense.restriction -= 6 + Math.round(PIECE_VALUE[victim.type] / 60);
        } else if (event.against === 'boom' || event.against === 'fear') {
          defense.initiative += 10;
        }
        break;
      case 'boom': {
        const loss = applied.removed.filter((piece) => piece.color !== victim.color)
          .reduce((sum, piece) => sum + PIECE_VALUE[piece.type], 0);
        // Chỉ tính sức răn đe. Đối thủ có thể chọn không ăn.
        defense.initiative += Math.min(65, Math.round(loss / 10));
        break;
      }
      case 'zombie': {
        const spot = parseSquare(event.square)!;
        if (!holes.has(spot)) {
          defense.reserve += 24;
          defense.restriction -= 6; // Zombie phải chờ.
        }
        break;
      }
      case 'fear':
        for (const piece of applied.state.board) {
          if (!piece || !event.affected.includes(piece.id)) continue;
          defense.restriction += piece.type === 'p' || piece.type === 'n' ? 16 : 7;
        }
        break;
      case 'boost': {
        let gain = 0;
        for (const piece of applied.state.board) {
          if (piece && event.affected.includes(piece.id)) gain += usableBoost(piece);
        }
        own.confident = Math.max(own.confident, Math.min(40, gain));
        break;
      }
    }
  }
  return defense;
}

function rookTempo(moves: readonly WeirdMove[], holes: Holes) {
  const choices = moves.filter((move) => move.kind !== 'pass' && !holes.has(move.to)).length;
  return choices ? 8 + Math.min(16, choices * 2) : 0;
}

function castlePotential(state: WeirdState, move: WeirdMove, holes: Holes, control: Uint8Array) {
  if (holes.has(move.to)) return null;
  const after = applyMove(state, move).state;
  const bonus = emptyFactors();
  bonus.extra = rookTempo(legalMoves({ ...after, seen: [] }), holes);
  if (after.extra !== null) {
    if (!bonus.extra && holes.has(after.extra)) return null;
    // Chỉ thưởng việc qua ô bị khống chế khi nhập thành thường không làm được.
    if (control[after.extra]) bonus.king = 12;
  }
  return bonus;
}

function bashPotential(state: WeirdState, move: WeirdMove, holes: Holes, own: Potential) {
  const target = state.board[move.to];
  if (!target) {
    recordOption(own, move.from, 'bash', move.to, 6);
    return;
  }
  const push = applyMove(state, move).events.find((event) => event.type === 'push');
  if (!push) return;
  const destination = parseSquare(push.to)!;
  const falls = holes.has(destination);
  const risk = falls && !live(target, 'shield') ? Math.round(PIECE_VALUE[target.type] / 5) : 0;
  const initiative = falls ? 20 : 10 + Math.round(PIECE_VALUE[target.type] / 40);
  recordOption(own, move.from, 'bash', move.to, 0, initiative, risk);
}

/** Mỗi lượt chỉ có một nước ăn. Giá trị vật chất chỉ cộng cho bên thực sự đến lượt. */
function inspectMoves(
  state: WeirdState, moves: readonly WeirdMove[], own: Potential, enemy: Potential, control: Uint8Array, holes: Holes, losses?: ReadonlyMap<number, number>, captureWeight = captureWeightFor(state),
) {
  // Hố sắp mở ở cuối lượt này cũng ảnh hưởng Bash, ô hồi sinh và ô đáp.
  const collapse = state.weather && warnings(state.weather).find((p) => p.skill === 'collapse' && p.at === state.weather!.ply + 1);
  const landing = collapse ? new Map([...holes, ...collapse.squares.map((sq) => [sq, 1] as const)]) : holes;
  for (const move of moves) {
    const { from, to, kind } = move;
    if (kind === 'pass' || kind === 'castle' || kind === 'double') continue;
    if (kind === 'forceCastle') {
      const castle = castlePotential(state, move, holes, control);
      if (castle && (!own.castle || total(castle) > total(own.castle))) own.castle = castle;
      continue;
    }
    if (kind === 'normal' && !state.board[to]) continue;
    const attacker = state.board[from]!;
    const unsafe = (attacker.type === 'k' ? holes : landing).has(to) && !live(attacker, 'shield');
    if (kind === 'bash') {
      // Bash đi vào ô trống trùng nước khác không mở thêm lựa chọn.
      const duplicate = !state.board[to] && moves.some((m) => m.from === from && m.to === to && m.kind !== 'bash');
      if (!unsafe && !duplicate) {
        bashPotential(state, move, landing, own);
      }
      continue;
    }
    const target = kind === 'enpassant' ? step(to, 0, state.turn === 'w' ? -1 : 1) : to;
    const victim = state.board[target];
    const applied = victim ? applyMove(state, move) : null;
    const canLand = !unsafe && (!applied || applied.state.board[to]?.id === attacker.id);
    if (canLand && (kind === 'quick' || kind === 'jump' || kind === 'boost')) {
      const escape = control[from] && !control[to] ? 14 : 0;
      recordOption(own, from, kind, to, control[to] ? 3 : 10, escape + (move.promotion ? 28 : 0));
    }
    if (!victim || !applied) continue;
    if (victim.abilities.length || live(attacker, 'confident')) {
      const defense = captureEffects(applied, victim, own, landing);
      // Chọn cả nhóm hệ quả của cùng một nước ăn, không trộn các cách ăn khác nhau.
      const previous = enemy.defense.get(target);
      if (!previous || total(defense) < total(previous)) enemy.defense.set(target, defense);
    }
    if (!applied.removed.length || applied.state.weather?.lost) continue;
    let gain = 0;
    for (const lost of applied.removed) {
      gain += lost.color === state.turn ? -PIECE_VALUE[lost.type] : PIECE_VALUE[lost.type];
    }
    if (applied.events.some((event) => event.type === 'zombie' && !landing.has(parseSquare(event.square)!))) gain -= PIECE_VALUE.z;
    if (!applied.state.board[to] || control[to] || unsafe) gain -= PIECE_VALUE[attacker.type];
    // Phần giá trị đã tính là sắp mất vì thời tiết không thể mất lần thứ hai do bị ăn.
    const remaining = Math.max(0, PIECE_VALUE[victim.type] - (losses?.get(target) ?? 0));
    own.capture = Math.max(own.capture, Math.min(remaining, Math.round(gain * captureWeight)));
  }
}

/** Đánh giá khả năng triển khai từ cùng bàn cờ, không chạy RNG hay đọc trang bị ngoài góc nhìn. */
export function scoreTactics(state: WeirdState, { sides, reach, zones }: Position, scores: SideFactors, losses?: ReadonlyMap<number, number>, captureWeight?: number) {
  const holes = zones.collapse;
  const potentials = { w: potential(), b: potential() };
  const enemy = other(state.turn);
  // Lượt giả hiện tại tính đủ. Tối đa ba lượt tiếp theo chỉ tính 4 điểm mỗi lượt
  // vì Trợ Quân có thể bị ăn và pha đi giả có thể tạm ngừng khi giải chiếu.
  const ghost = isGhostActive(state);
  if (ghost) scores[state.turn].tempo -= LOST_TURN;
  const phase = state.cards?.ghost;
  if (phase && !phase.paused && Number.isFinite(phase.turns)) {
    const remaining = phase.turns - Number(ghost && !placingReinforcement(state));
    scores[phase.color].tempo -= 4 * Math.min(3, Math.max(0, remaining));
  }
  // Bỏ lượt sau Phục Sinh đồng thời tiêu một lượt chờ. Không phạt trùng.
  if (state.cards) {
    for (const color of ['w', 'b'] as const) {
      if (!state.cards.skipTurns[color] || (phase?.color === color && phase.turns > 0 && !phase.paused)) continue;
      if (!inCheck(state.board, color, envOf(state))) scores[color].tempo -= LOST_TURN;
    }
  }
  // Không thưởng nước bắt quân trên bàn khi người chơi chỉ được chọn ô hồi sinh hoặc đi giả.
  const moves = ghost || state.cards?.pendingRevive ? [] : legalMoves(state);
  if (state.extra !== null) scores[state.turn].extra += rookTempo(moves, holes);
  else if (moves.length === 1 && moves[0].kind === 'pass') scores[state.turn].tempo -= LOST_TURN;
  inspectMoves(state, moves, potentials[state.turn], potentials[enemy], sides[enemy].control, holes, losses, captureWeight);
  scores[enemy].risk -= potentials[state.turn].capture;
  let hasSkills = false;
  let inspectOpponent = false;
  for (const [square, piece] of state.board.entries()) {
    if (!piece || (!piece.boost && !piece.abilities.some((code) => live(piece, code)))) continue;
    hasSkills = true;
    // Nếu đối phương không có kỹ năng, chỉ cần xét khả năng ăn vào quân có hiệu ứng.
    if (piece.color === enemy || sides[enemy].control[square]) {
      inspectOpponent = true;
      break;
    }
  }
  if (!hasSkills) return;

  // Ước lượng tiềm năng bên kia, bỏ quyền bắt qua đường và tôn trọng nước thêm của Xe.
  if (inspectOpponent && state.extra === null) {
    const reply = { ...state, turn: enemy, ep: null };
    inspectMoves(reply, abilityCandidates(reply, reach), potentials[enemy], potentials[state.turn], sides[state.turn].control, holes);
  }
  for (const color of ['w', 'b'] as const) {
    const opportunities = potentials[color];
    const bonus = scores[color];
    bonus.extra += opportunities.castle?.extra ?? 0;
    bonus.king += opportunities.castle?.king ?? 0;
    let skillMobility = opportunities.confident;
    for (const options of opportunities.mobility.values()) {
      for (const option of Object.values(options)) {
        skillMobility += option.mobility + Math.min(8, (option.targets.size - 1) * 2);
        bonus.initiative += option.initiative;
        bonus.risk += option.risk;
      }
    }
    bonus.mobility += cardPotential(state, skillMobility);
    for (const [square, piece] of state.board.entries()) {
      if (piece?.color !== color) continue;
      const defense = opportunities.defense.get(square);
      if (defense) {
        bonus.tempo += defense.tempo;
        bonus.initiative += defense.initiative;
        bonus.restriction += defense.restriction;
        bonus.reserve += defense.reserve;
      } else bonus.reserve += reserve(piece);
      if (live(piece, 'struggle') && !holes.has(square) && crown({ ...state, turn: color })) {
        // Tính cả đường chiếu mở khi bỏ Vua cũ và giá trị quân phải chuyển thành Vua.
        const king = state.board.findIndex((p) => p?.color === color && p.type === 'k');
        const urgent = sides[other(color)].control[king] > 0;
        bonus.king += urgent ? 100 : 60;
        bonus.cost -= Math.round(PIECE_VALUE[piece.type] / 20);
        bonus.tempo -= 10; // Lên ngôi tiêu một lượt, đối phương được đi tiếp.
      }
    }
  }
}
