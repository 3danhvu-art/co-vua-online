import type { Color } from '../rules';
import { live, nameOf, other, type AbilityCode, type Piece, type WeirdState } from './board';
import { positionFactors } from './evaluate';
import { balance, difference, total, type WeirdFactors } from './factors';
import { legalMoves } from './game';
import { warnings } from './weather/env';
import type { WeatherThreat } from './weather/forecast';
import type { SkillCode } from './weather/types';

type StatusEffect = 'burn' | 'wait' | 'stun' | 'weak' | 'fear' | 'boost' | 'chill' | 'revive';
export type WeirdImpact = {
  color: Color;
  square: string;
  source: { ability: AbilityCode } | { effect: StatusEffect; remaining: number };
  /** Điểm từ góc nhìn chủ quân so với cùng bàn cờ khi bỏ riêng hiệu ứng này. */
  factors: WeirdFactors;
  score: number;
  destinations: number;
};

export type WeatherImpact = {
  skill: SkillCode;
  squares: string[];
  timing: { after: number } | { left: number };
  /** Chênh lệch Trắng trừ Đen nếu bỏ riêng vùng hoặc cảnh báo này. */
  factors: WeirdFactors;
  score: number;
};

export type WeirdBreakdown = {
  /** Chênh lệch Trắng trừ Đen trên bàn hiện tại. */
  factors: WeirdFactors;
  current: number;
  /** Phần thay đổi sau khi tìm kiếm. null nếu tìm được kết quả quyết định. */
  forecast: number | null;
  impacts: WeirdImpact[];
  weather: WeatherImpact[];
  threats: WeatherThreat[];
};

function destinations(state: WeirdState, square: number) {
  const squares = new Set<number>();
  for (const move of legalMoves(state)) {
    if (move.from === square && move.kind !== 'pass') squares.add(move.to);
  }
  return squares.size;
}

/** Chỉ chạy một lần ở gốc đã lọc theo góc nhìn. Không dùng các so sánh này để cộng điểm lần hai. */
export function explainPosition(state: WeirdState, whiteScore: number | null): WeirdBreakdown {
  const threats: WeatherThreat[] = [];
  const scores = positionFactors(state, threats);
  const factors = balance(scores, 'w');
  const current = total(factors);
  const impacts: WeirdImpact[] = [];
  const reply = { ...state, turn: other(state.turn), ep: null };
  for (const [square, piece] of state.board.entries()) {
    if (!piece) continue;
    const compare = (source: WeirdImpact['source'], without: Piece) => {
      const board = [...state.board];
      board[square] = without;
      const color = without.color;
      const alternate = { ...state, board };
      const delta = difference(balance(scores, color), balance(positionFactors(alternate), color));
      const view = color === state.turn ? state : reply;
      // Đếm ô đích riêng biệt, bỏ qua nước chờ và các biến thể phong cấp trùng ô.
      const count = state.extra !== null && color !== state.turn ? 0
        : destinations(view, square) - destinations(view === state ? alternate : { ...view, board }, square);
      impacts.push({ color, square: nameOf(square), source, factors: delta, score: total(delta), destinations: count });
    };
    for (const ability of piece.abilities) {
      if (!live(piece, ability)) continue;
      compare({ ability }, { ...piece, abilities: piece.abilities.filter((code) => code !== ability) });
    }
    for (const effect of ['burn', 'wait', 'stun', 'weak', 'fear', 'boost', 'chill', 'revive'] as const) {
      if (piece[effect]) compare({ effect, remaining: piece[effect] }, { ...piece, [effect]: 0 });
    }
  }
  impacts.sort((a, b) => Math.abs(b.score) - Math.abs(a.score));
  const weather: WeatherImpact[] = [];
  const w = state.weather;
  if (w) {
    // Chỉ bỏ vùng hoặc cảnh báo, giữ nguyên choáng, cháy và các hậu quả đã xảy ra.
    for (const zone of [...w.tiles, ...warnings(w)]) {
      const alternate = { ...w, tiles: w.tiles.filter((tile) => tile !== zone),
        plan: w.plan === zone ? null : w.plan, pending: w.pending === zone ? null : w.pending };
      const delta = difference(factors, balance(positionFactors({ ...state, weather: alternate }), 'w'));
      weather.push({
        skill: zone.skill, squares: zone.squares.map(nameOf), score: total(delta), factors: delta,
        timing: 'at' in zone ? { after: zone.at - w.ply } : { left: zone.left },
      });
    }
  }
  return { factors, current, forecast: whiteScore === null ? null : whiteScore - current, impacts, weather, threats };
}
