import type { Color } from '../../rules';
import { live, nameOf, other, type Piece, type WeirdState } from '../board';
import type { SideFactors } from '../factors';
import { legalMoves, placingReinforcement } from '../game';
import { applyMove, attacks, hasExit, inCheck, upkeep, type WeirdMove } from '../moves';
import { PIECE_VALUE } from '../tactics';
import { advanceWeather } from './advance';
import { envOf, warnings } from './env';
import { SKILL_INFO } from './skills';
import type { Planned, SkillCode } from './types';

export type WeatherThreat = {
  square: string;
  color: Color;
  /** Số lần đổi lượt đến tác động, nếu quân vẫn đứng nguyên. */
  after: number;
  outcome: 'fell' | 'burned' | 'shield' | 'heat' | 'stun' | 'freeze' | 'range';
  canMove: boolean;
};

const burnRisk = [0, 2, 5, 12, 22];

/** Nguy cơ sẵn có do cháy, kể cả khi không còn Thảm Lửa. */
export function currentBurn(piece: Piece) {
  const stake = piece.type === 'k' ? 1050 : PIECE_VALUE[piece.type];
  const risk = Math.round(stake * burnRisk[Math.min(4, piece.burn)] / 100);
  return live(piece, 'shield') ? Math.round(risk / 3) : risk;
}

type Exposure = {
  square: number;
  piece: Piece;
  chances: number;
  risk: number;
  undiscounted: number;
  threat?: WeatherThreat;
};

/** Thử đường rời ô hợp lệ. Shield chặn nước ăn và quân chết do chuyển cháy không phải đường thoát. */
function canLeave(view: WeirdState, square: number, plans: Planned[], first: boolean) {
  const piece = view.board[square]!;
  const eligible = (move: WeirdMove) => {
    if (move.kind === 'pass') return false;
    let to = move.to;
    if (move.from !== square) {
      if (move.kind !== 'castle' && move.kind !== 'forceCastle') return false;
      if (square !== move.from + (to > move.from ? 3 : -4)) return false;
      to = (move.from + to) / 2;
    }
    if (piece.type !== 'k' && plans.some((plan) => plan.at > view.weather!.ply && plan.squares.includes(to))) return false;
    if (view.weather!.tiles.some((tile) => tile.squares.includes(to) &&
        (tile.skill === 'collapse' || (tile.left > 1 && (tile.skill === 'carpet' || tile.skill === 'quake'))))) return false;
    if (!view.board[to] && move.kind !== 'enpassant') return true;
    return applyMove(view, move).state.board[to]?.id === piece.id;
  };
  return first ? legalMoves(view).some(eligible) : hasExit(view, square, eligible);
}

/** Ước lượng phần rủi ro nếu đứng nguyên, có chiết khấu theo thời gian và cơ hội rời ô.
 * Chỉ giữ mức nguy hiểm lớn nhất của mỗi quân, tránh trừ cùng quân ở từng nhịp cháy / choáng. */
export function scoreWeather(state: WeirdState, scores: SideFactors, report?: WeatherThreat[]) {
  const w = state.weather;
  if (!w) return;
  const plans = warnings(w);
  if (!plans.length && !w.tiles.length) return;
  const exposed = new Map<number, Exposure>();
  let horizon = 0;
  const watch = (skill: SkillCode, squares: readonly number[], at: number, left: number) => {
    if (!at && (skill === 'wall' || skill === 'chill')) return; // Đã có trong tầm đi và thời gian bị khóa.
    for (const square of squares) {
      const piece = state.board[square];
      if (!piece || (at && piece.type === 'k')) continue;
      if (!exposed.has(square)) exposed.set(square, { square, piece, chances: 0, risk: 0, undiscounted: 0 });
      // Ô hết hạn trước khi tăng cháy hoặc gây choáng, nhưng sau bước rơi hố.
      const last = skill === 'carpet' ? at + left - 1 : skill === 'quake' ? at + Math.min(2, left - 1) : Math.max(1, at);
      horizon = Math.max(horizon, last);
    }
  };
  for (const tile of w.tiles) watch(tile.skill, tile.squares, 0, tile.left);
  for (const plan of plans) {
    watch(plan.skill, plan.squares, plan.at - w.ply, SKILL_INFO[plan.skill].duration);
    // Tường Băng có thể cắt đường dài ngay cả khi các ô cảnh báo đều trống.
    if (plan.skill === 'wall') {
      const env = envOf(state);
      const walls = new Set(env.walls);
      for (const sq of plan.squares) if (state.board[sq]?.type !== 'k') walls.add(sq);
      state.board.forEach((piece, square) => {
        if (!piece || walls.has(square) || !['r', 'b', 'q'].includes(piece.type)) return;
        const lost = attacks(state.board, square, env).length - attacks(state.board, square, { ...env, walls }).length;
        scores[piece.color].weather -= Math.round(lost * 2 / (1 + 0.12 * (plan.at - w.ply - 1)));
      });
    }
  }
  if (!horizon) return;

  // Giữ nguyên vị trí, chạy đúng thứ tự xử lý của game. Không bốc thêm ô hay phát sinh đợt mới.
  let position: Omit<WeirdState, 'seen'> = {
    ...state, weather: { ...w, rng: 0, plan: w.plan && plans.includes(w.plan) ? w.plan : null },
  };

  // Trong mô phỏng đứng yên, chỉ tính một đường thoát nếu bên đó còn
  // quyền đi quân. Không suy ra thời hạn thật từ bộ đếm ẩn của đối thủ.
  const phase = state.cards?.ghost;
  let ghostTurns = phase && Number.isFinite(phase.turns) ? phase.turns + Number(placingReinforcement(state)) : 0;
  const skip = state.cards && { ...state.cards.skipTurns };
  // Cảnh báo xa nhất 10 nước, Thảm Lửa kéo dài 8 nước.
  for (let ply = 1; ply <= Math.min(horizon, 10 + SKILL_INFO.carpet.duration); ply++) {
    const mover = position.turn;
    const prior = position;
    const waiting = phase?.color === mover && ghostTurns > 0;
    const blocked = (waiting && !(phase.paused && ply === 1)) || skip?.[mover];
    const canAct = !(ply === 1 && state.cards?.pendingRevive)
      && (!blocked || inCheck(prior.board, mover, envOf(prior)));
    if (waiting) ghostTurns--;
    if (skip) skip[mover] = false;
    const board = [...prior.board];
    if (prior.extra === null) upkeep(board, mover, null, []);
    const tick = advanceWeather({ ...prior, board, turn: other(mover), extra: null }, true);
    position = tick.state;
    if (ghostTurns && phase?.pieceId && !position.board.some(p => p?.id === phase.pieceId)) ghostTurns = 0;
    let view: WeirdState | undefined;
    for (const item of exposed.values()) {
      const { square, piece } = item;
      const before = prior.board[square];
      if (!before) continue;
      const now = position.board[square];
      if (canAct && piece.color === mover && (ply > 1 || state.extra === null || state.extra === square)) {
        if (!before.wait && !before.stun && !(before.type === 'p' && before.fear)
          && !prior.weather!.tiles.some((tile) => tile.skill === 'wall' && tile.squares.includes(square))) {
          // Chỉ giảm rủi ro khi đã tìm thấy đường thoát hợp lệ.
          view ??= ply === 1 ? state : { ...prior, ep: null, seen: [] };
          if (canLeave(view, square, plans, ply === 1)) item.chances++;
        }
      }

      const material = piece.type === 'k' ? 1050 : PIECE_VALUE[piece.type];
      const lock = 9 + material * 0.045;
      const at = plans.find((p) => p.at === w.ply + ply && p.squares.includes(square));
      let outcome: WeatherThreat['outcome'];
      let loss: number;
      if (!now) {
        outcome = tick.events.some((event) => event.type === 'fell' && event.piece === piece.id) ? 'fell' : 'burned';
        loss = material;
      } else if (live(before, 'shield') && !live(now, 'shield')) {
        outcome = 'shield';
        loss = lock + 16 + material / 24 + now.stun * lock;
      } else if (at?.skill === 'wall') {
        outcome = 'freeze';
        loss = Math.max(0, SKILL_INFO.wall.duration / 2 - now.wait) * lock;
      } else if (at?.skill === 'chill') {
        outcome = 'range';
        const reach = (board: typeof prior) => attacks(board.board, square, envOf(board)).length;
        loss = Math.max(0, reach(prior) - reach(position)) * 3;
      } else if (now.stun > before.stun || now.weak > before.weak) {
        outcome = 'stun';
        const quake = position.weather!.tiles.find((tile) => tile.skill === 'quake' && tile.squares.includes(square));
        const repeats = quake ? Math.floor((quake.left - 1) / 2) : 0;
        loss = (now.stun - before.stun + repeats) * lock + Math.max(0, currentBurn(now) - currentBurn(piece));
      } else if (now.burn > before.burn) {
        outcome = 'heat';
        loss = Math.max(0, currentBurn(now) - currentBurn(piece));
      } else continue;
      const urgency = 1 / (1 + 0.12 * (ply - 1));
      const risk = Math.round(loss * urgency / (1 + item.chances * 1.5));
      if (risk > item.risk) {
        item.risk = risk;
        item.undiscounted = Math.round(loss * urgency);
        item.threat = { color: piece.color, square: nameOf(square), after: ply, outcome, canMove: item.chances > 0 };
      }
    }
    if (position.weather!.lost) break;
  }
  // Nếu nhiều quân cùng gặp nạn ở nhịp tới, chỉ một quân được dùng nước đi để thoát.
  // Chọn nước tiết kiệm nhiều điểm nhất. Không thay đổi thông tin đường thoát riêng từng quân.
  const urgent = [...exposed.values()].filter((item) => item.threat?.after === 1 && item.threat.canMove);
  urgent.sort((a, b) => (b.undiscounted - b.risk) - (a.undiscounted - a.risk));
  for (const item of urgent.slice(1)) item.risk = item.undiscounted;

  const losses = new Map<number, number>();
  for (const { square, piece, risk, threat } of exposed.values()) {
    if (!threat) continue;
    const lethal = threat.outcome === 'fell' || threat.outcome === 'burned';
    if (lethal) losses.set(square, risk);
    scores[piece.color].weather -= Math.max(0, risk - (lethal ? currentBurn(piece) : 0));
    report?.push(threat);
  }
  return losses;
}
