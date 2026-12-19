import { describe, expect, it } from 'vitest';
import { type AbilityCode, nameOf, parseSquare, type Piece, type WeirdState } from '../board';
import { legalMoves, newWeirdGame, playAction, playWeird, type Played, weirdFromFen, weirdInCheck, weirdStatus, weirdTargets, withSeen } from '../game';
import { ABILITY_INFO, GAMBLER_EXCLUSIVE, SCOUT_EXCLUSIVE } from '../catalog';
import * as weird from '../index';
import { loadoutErrors } from '../loadout';
import { weirdView } from '../view';
import { withCards, withHand } from '../cards/test-utils';
import { crown } from './struggle';
import type { WeirdEvent } from '../moves';
import { GAMBLE_EVERY, GAMBLE_QUEUE } from './gambler';

const idx = (s: string) => parseSquare(s)!;
const mirrorSquare = (s: string) => s[0] + (9 - Number(s[1]));
function mirrorFen(s: string): string {
  const [board, turn, rights, ep, half, full] = s.split(' ');
  const flip = (v: string) => (v === v.toLowerCase() ? v.toUpperCase() : v.toLowerCase());
  const reversed = board.split('/').reverse().join('/').replace(/[a-z]/gi, flip);
  const swapped = (rights.match(/[kqKQ]/g) ?? []).map(flip);
  return [reversed, turn === 'w' ? 'b' : 'w', [...'KQkq'].filter((r) => swapped.includes(r)).join('') || '-',
    ep === '-' ? '-' : mirrorSquare(ep), half, full].join(' ');
}
const played = (r: Played | 'forbidden' | null): Played => {
  if (!r || r === 'forbidden') throw Error('nước bị bác');
  return r;
};
const gambleEvents = (events: WeirdEvent[]) => events.filter((e) => e.type === 'gamble');

it('hằng số', () => {
  expect(GAMBLE_EVERY).toBe(5);
  expect(GAMBLE_QUEUE).toBe(4);
});

describe.each([false, true])('Con Bạc (ruleset 4) • đảo màu %s', (flip) => {
  const c = (s: string) => (flip ? mirrorSquare(s) : s);
  const build = (fen: string, abilities: Record<string, AbilityCode[]>, patch: Record<string, Partial<Piece>> = {}, ruleset: 4 | 'legacy' = 4, gambleRng = 12345): WeirdState => {
    const { seen: _seen, ...raw } = weirdFromFen(flip ? mirrorFen(fen) : fen);
    const board = raw.board.map((p, i) => {
      if (!p) return p;
      const key = Object.keys({ ...abilities, ...patch }).find((k) => c(k) === nameOf(i));
      return key ? { ...p, abilities: abilities[key] ?? p.abilities, ...patch[key] } : p;
    });
    return withSeen({ ...raw, board, ...(ruleset === 4 ? { ruleset, gambleRng } : {}) });
  };
  const targets = (s: WeirdState, from: string) =>
    legalMoves(s).filter((m) => m.from === idx(c(from)) && !m.promotion).map((m) => nameOf(m.to)).sort();
  const sq = (...list: string[]) => list.map(c).sort();
  const at = (s: WeirdState, square: string) => s.board[idx(c(square))]!;
  const move = (s: WeirdState, from: string, to: string, promotion?: 'q') => played(playWeird(s, { from: c(from), to: c(to), promotion }));

  it('không có kết quả chờ: đi/ăn như Vua 1 ô, bất kể loại quân', () => {
    const s = build('7k/8/8/3p4/3N4/8/8/K7 w - - 0 1', { d4: ['gambler'] });
    expect(targets(s, 'd4')).toEqual(sq('c3', 'c4', 'c5', 'd3', 'd5', 'e3', 'e4', 'e5'));
    // Xe đen ở d5 kề trên: ăn được; Vua đen kề chéo bị chiếu.
    expect(weirdInCheck(build('8/8/8/4k3/3N4/8/8/K7 b - - 0 1', { d4: ['gambler'] }))).toBe(true);
    expect(weirdInCheck(build('8/8/4k3/8/3N4/8/8/K7 b - - 0 1', { d4: ['gambler'] }))).toBe(false); // ô Mã thường chiếu, Con Bạc không
  });

  it('kết quả N: đi/ăn/chiếu 8 hướng tối đa N ô, không xuyên quân', () => {
    const s = build('7k/8/3p4/8/3N4/8/8/K7 w - - 0 1', { d4: ['gambler'] }, { d4: { gamble: [3] } });
    const t = targets(s, 'd4');
    expect(t).toContain(c('d6')); // ăn Tốt cách 2 ô
    expect(t).not.toContain(c('d7')); // không xuyên
    expect(t).toContain(c('g7')); // chéo 3 ô
    expect(t).not.toContain(c('h8'));
    expect(t).toContain(c('g4'));
    expect(t).not.toContain(c('h4'));
    expect(t).not.toContain(c('e6')); // bước Mã không còn
    // Chiếu Vua cách 3 ô; cách 4 ô thì không.
    expect(weirdInCheck(build('3k4/8/8/8/3N4/8/8/K7 b - - 0 1', { d4: ['gambler'] }, { d4: { gamble: [3] } }))).toBe(false);
    expect(weirdInCheck(build('8/3k4/8/8/3N4/8/8/K7 b - - 0 1', { d4: ['gambler'] }, { d4: { gamble: [3] } }))).toBe(true);
    expect(weirdInCheck(build('8/3k4/8/8/3N4/8/8/K7 b - - 0 1', { d4: ['gambler'] }, { d4: { gamble: [2] } }))).toBe(false);
  });

  it.each(['shield', 'rebound'] as const)('đòn bị %s chặn: tiêu kết quả chờ nhưng không lộ Con Bạc', (ward) => {
    const s = build('7k/8/5p2/8/3R4/8/8/K7 w - - 0 1', { d4: ['gambler'], f6: [ward] }, { d4: { gamble: [3, 2] } });
    const r = move(s, 'd4', 'f6');
    expect(at(r.state, 'd4')).toMatchObject({ id: c('d4'), gamble: [2], shown: [] });
    expect(at(r.state, 'f6').spent).toContain(ward);
    expect(r.events.filter((e) => e.type === 'ability' && e.ability === 'gambler')).toHaveLength(0);
    const seen = at(weirdView(r.state, r.state.turn), 'd4');
    expect(seen.abilities).not.toContain('gambler');
    expect(seen.gamble).toBeUndefined();
  });

  it('được Tự Tin: Tốt Con Bạc thực sự ăn chéo hai ô thì lộ dù buff cũng có tầm này', () => {
    const s = build('7k/8/5p2/8/2pP4/8/8/K1R5 w - - 0 1', { c1: ['confident'], d4: ['gambler'] }, { d4: { moved: true, gamble: [2, 5] } });
    const primed = move(move(s, 'c1', 'c4').state, 'h8', 'g8').state;
    expect(at(primed, 'd4').boost).toBeGreaterThan(0);
    const r = move(primed, 'd4', 'f6');
    expect(at(r.state, 'f6')).toMatchObject({ id: c('d4'), gamble: [5] });
    expect(r.events).toContainEqual(expect.objectContaining({ type: 'capture', square: c('f6') }));
    expect(r.events.filter((e) => e.type === 'ability' && e.ability === 'gambler')).toHaveLength(1);
    expect(at(weirdView(r.state, r.state.turn), 'f6').abilities).toContain('gambler');
  });

  it('hàng 3 rồi 2: nước kế tối đa 3, nước sau tối đa 2', () => {
    let s = build('7k/8/8/8/3R4/8/8/K7 w - - 0 1', { d4: ['gambler'] }, { d4: { gamble: [3, 2] } });
    expect(targets(s, 'd4')).toContain(c('d7'));
    expect(targets(s, 'd4')).not.toContain(c('d8'));
    s = move(s, 'd4', 'd1').state;
    expect(at(s, 'd1').gamble).toEqual([2]);
    s = move(s, 'h8', 'g8').state;
    expect(targets(s, 'd1')).toContain(c('d3'));
    expect(targets(s, 'd1')).not.toContain(c('d4'));
    s = move(s, 'd1', 'd3').state;
    expect(at(s, 'd3').gamble ?? []).toEqual([]);
    s = move(s, 'g8', 'h8').state;
    expect(targets(s, 'd3')).not.toContain(c('d5'));
    expect(targets(s, 'd3')).toContain(c('d4'));
  });

  it('roll đầu lượt chủ khi bộ đếm đủ 5; hàng đủ 4 thì kết quả mới bị bỏ nhưng vẫn tiêu một lần sinh số', () => {
    // Lượt đối thủ; quân Con Bạc của bên kia đã qua 4 lượt phe.
    const base = build('k7/8/8/8/3N4/8/8/K7 b - - 0 1', { d4: ['gambler'] }, { d4: { gambleTurns: 4, gamble: [6, 5, 4], shown: ['gambler'] } });
    const kept = move(base, 'a8', 'b8');
    const roll = gambleEvents(kept.events);
    expect(roll).toHaveLength(1);
    expect(roll[0]).toMatchObject({ type: 'gamble', piece: c('d4'), kept: true });
    const value = (roll[0] as { roll: number }).roll;
    expect(value).toBeGreaterThanOrEqual(1);
    expect(value).toBeLessThanOrEqual(6);
    expect(at(kept.state, 'd4')).toMatchObject({ gambleTurns: 0, gamble: [6, 5, 4, value] });
    expect(at(kept.state, 'd4').shown).toContain('gambler');
    expect(kept.state.gambleRng).not.toBe(base.gambleRng);

    const full = build('k7/8/8/8/3N4/8/8/K7 b - - 0 1', { d4: ['gambler'] }, { d4: { gambleTurns: 4, gamble: [6, 5, 4, 3], shown: ['gambler'] } });
    const dropped = move(full, 'a8', 'b8');
    expect(gambleEvents(dropped.events)).toEqual([{ type: 'gamble', piece: c('d4'), roll: value, kept: false }]);
    expect(at(dropped.state, 'd4').gamble).toEqual([6, 5, 4, 3]);
    expect(dropped.state.gambleRng).toBe(kept.state.gambleRng);

    // Chưa đủ 5: chỉ đếm, không roll; lượt của chính bên đó kết thúc không đếm.
    const early = move(build('k7/8/8/8/3N4/8/8/K7 b - - 0 1', { d4: ['gambler'] }, { d4: { gambleTurns: 2 } }), 'a8', 'b8');
    expect(gambleEvents(early.events)).toEqual([]);
    expect(at(early.state, 'd4').gambleTurns).toBe(3);
    const own = move(early.state, 'd4', 'd5');
    expect(at(own.state, 'd5').gambleTurns).toBe(3);
  });

  it('nước Con Bạc để Vua mình bị chiếu bị bác (Review Focus 2)', () => {
    // Xe đen a8 chiếu dọc cột a nếu Mã Con Bạc ở a4 rời cột.
    const s = build('r6k/8/8/8/N7/8/8/K7 w - - 0 1', { a4: ['gambler'] }, { a4: { gamble: [3] } });
    const t = targets(s, 'a4');
    expect(t).not.toContain(c('b4'));
    expect(t).not.toContain(c('d7'));
    expect(t).toContain(c('a7'));
    expect(playWeird(s, { from: c('a4'), to: c('d4') })).toBeNull();
  });

  it('chỉ còn lối thoát bằng nước Con Bạc thì chưa chiếu hết (Review Focus 3)', () => {
    const fen = '7k/8/8/8/3N4/8/7r/K6r w - - 0 1';
    expect(weirdStatus(build(fen, {}))).toMatchObject({ over: true, reason: 'checkmate' });
    // Không có kết quả chờ: Mã Con Bạc đi 1 ô, không chắn được.
    expect(weirdStatus(build(fen, { d4: ['gambler'] }))).toMatchObject({ over: true, reason: 'checkmate' });
    const withRoll = build(fen, { d4: ['gambler'] }, { d4: { gamble: [3] } });
    expect(weirdStatus(withRoll)).toMatchObject({ over: false });
    expect(targets(withRoll, 'd4')).toEqual(sq('d1', 'g1')); // chắn hàng 1 thẳng hoặc chéo
    expect(move(withRoll, 'd4', 'd1').state.board[idx(c('d1'))]?.gamble ?? []).toEqual([]);
  });

  it('Tốt Con Bạc: không đi 2 ô, không ăn qua đường; lên hàng cuối thì phong', () => {
    const s = build('7k/8/8/8/8/8/3P4/K7 w - - 0 1', { d2: ['gambler'] }, { d2: { gamble: [3] } });
    const moves = legalMoves(s).filter((m) => m.from === idx(c('d2')));
    expect(moves.some((m) => m.kind === 'double' || m.kind === 'enpassant')).toBe(false);
    expect(targets(s, 'd2')).toContain(c('d1'));
    expect(targets(s, 'd2')).toContain(c('d5'));
    const r = move(s, 'd2', 'd4');
    expect(r.state.ep).toBeNull();
    const promo = build('7k/3P4/8/8/8/8/8/K7 w - - 0 1', { d7: ['gambler'] });
    const promos = legalMoves(promo).filter((m) => m.from === idx(c('d7')) && m.to === idx(c('d8')));
    expect(promos.map((m) => m.promotion).sort()).toEqual(['b', 'n', 'q', 'r']);
    expect(move(promo, 'd7', 'c8', 'q').state.board[idx(c('c8'))]).toMatchObject({ type: 'q' });
  });

  it('bước hồi phục Khiên (labQuiet) không tiêu kết quả chờ', () => {
    const q = build('7k/8/8/8/3N4/8/8/K7 w - - 0 1', { d4: ['gambler'] }, { d4: { gamble: [5, 2], labQuiet: true } });
    const r = move(q, 'd4', 'd3');
    expect(at(r.state, 'd3').gamble).toEqual([5, 2]);
    expect(at(r.state, 'd3').labQuiet).toBeUndefined();
  });

  it('weak giới hạn tầm 1 ô; labQuiet: luật hồi phục thắng', () => {
    const w = build('7k/8/8/8/3N4/8/8/K7 w - - 0 1', { d4: ['gambler'] }, { d4: { gamble: [5], weak: 1 } });
    expect(targets(w, 'd4')).toEqual(sq('c3', 'c4', 'c5', 'd3', 'd5', 'e3', 'e4', 'e5'));
    const q = build('7k/8/8/3p4/3N4/8/8/K7 w - - 0 1', { d4: ['gambler'] }, { d4: { gamble: [5], labQuiet: true } });
    expect(targets(q, 'd4')).toEqual(sq('c4', 'd3', 'e4'));
  });

  it('không dùng jump / quick / bash cùng Con Bạc', () => {
    for (const code of ['jump', 'quick', 'bash'] as const) {
      const s = build('7k/8/3n4/3p4/3R4/8/8/K7 w - - 0 1', { d4: ['gambler', code] });
      const moves = legalMoves(s).filter((m) => m.from === idx(c('d4')));
      expect(moves.some((m) => m.kind !== 'normal')).toBe(false);
      expect(targets(s, 'd4')).not.toContain(c('d6'));
    }
  });

  it('ván luật cũ có FEN mang gambler: quân đi như loại thật, không roll', () => {
    const s = build('7k/8/3p4/8/3R4/8/8/K7 w - - 0 1', { d4: ['gambler'] }, { d4: { gambleTurns: 4 } }, 'legacy');
    expect(targets(s, 'd4')).toContain(c('d6'));
    const r = move(s, 'd4', 'd5');
    expect(r.state.gambleRng).toBeUndefined();
    const r2 = move(r.state, 'h8', 'g8');
    expect(gambleEvents(r2.events)).toEqual([]);
  });

  it('Struggle: quân Con Bạc lên ngôi (v4) bỏ gambler và hàng chờ, đi như Vua 1 ô; ván cũ giữ', () => {
    const s = build('7k/8/8/8/3N4/8/8/K7 w - - 0 1', { d4: ['struggle', 'gambler'] }, { d4: { gamble: [6], gambleTurns: 3 } });
    const crowned = crown(s)!;
    const king = crowned.state.board[idx(c('d4'))]!;
    expect(king.type).toBe('k');
    expect(king.abilities).not.toContain('gambler');
    expect(king.gamble).toBeUndefined();
    expect(king.gambleTurns).toBeUndefined();
    const { seen: _seen, ...raw } = crowned.state;
    const again = withSeen({ ...raw, turn: s.turn });
    expect(targets(again, 'd4')).toEqual(sq('c3', 'c4', 'c5', 'd3', 'd5', 'e3', 'e4', 'e5'));
    const legacy = crown(build('7k/8/8/8/3N4/8/8/K7 w - - 0 1', { d4: ['struggle', 'gambler'] }, {}, 'legacy'))!;
    expect(legacy.state.board[idx(c('d4'))]!.abilities).toContain('gambler');
  });

  it('thiếu quân: Con Bạc không bị coi là quân chết (v4), ván cũ không đổi', () => {
    const lone = (t: string, ruleset: 4 | 'legacy' = 4, gambler = true) =>
      build(`k7/8/8/8/8/8/8/K${t}6 w - - 0 1`, gambler ? { b1: ['gambler'] } : {}, {}, ruleset);
    expect(weirdStatus(lone('B', 4, false))).toMatchObject({ over: true, reason: 'insufficient' });
    expect(weirdStatus(lone('B'))).toMatchObject({ over: false });
    expect(weirdStatus(lone('N'))).toMatchObject({ over: false });
    expect(weirdStatus(lone('B', 'legacy'))).toMatchObject({ over: true });
    expect(weirdStatus(build('k7/8/8/8/8/8/8/K1BB4 w - - 0 1', { c1: ['gambler'] }))).toMatchObject({ over: false });
  });
});

describe('Con Bạc: đếm lượt phe từ đầu ván và hạt giống', () => {
  const loadout = (rank: 1 | 8) => {
    const pawn = rank === 1 ? 2 : 7;
    return {
      [`b${rank}`]: ['gambler'], [`a${pawn}`]: ['shield'], [`b${pawn}`]: ['quick'], [`c${pawn}`]: ['jump'],
      [`d${pawn}`]: ['boom'], [`e${pawn}`]: ['bash'], [`f${pawn}`]: ['fear'], [`g${pawn}`]: ['break'],
    } as Record<string, AbilityCode[]>;
  };
  // Hai Mã g đi tới đi lui: lượt thứ n của Trắng bắt đầu sau nước n−1 của Đen, của Đen sau nước n của Trắng.
  const SHUFFLE = [['g1', 'f3'], ['g8', 'f6'], ['f3', 'g1'], ['f6', 'g8']] as const;
  const run = (seed: number, plies: number) => {
    // Bỏ thời tiết để chỉ còn đếm lượt; gambleRng vẫn lấy từ seed.
    const { seen: _seen, ...game } = newWeirdGame({ w: loadout(1), b: loadout(8) }, { seed, ruleset: 4 });
    // Lộ sẵn để nhật ký phát sự kiện roll (chưa lộ thì không phát).
    let s = withSeen({ ...game, weather: null, board: game.board.map((p) => (p?.abilities.includes('gambler') ? { ...p, shown: ['gambler' as const] } : p)) });
    const rolls: { ply: number; piece: string; roll: number; kept: boolean }[] = [];
    for (let ply = 1; ply <= plies; ply++) {
      const [from, to] = SHUFFLE[(ply - 1) % 4];
      const r = played(playWeird(s, { from, to }));
      for (const e of gambleEvents(r.events)) rolls.push({ ply, ...(e as { piece: string; roll: number; kept: boolean }) });
      s = r.state;
    }
    return { rolls, state: s };
  };

  it('roll ở lượt phe thứ 5 và 10 của mỗi bên', () => {
    const { rolls, state } = run(7, 20);
    // Trắng: lượt 5 bắt đầu sau nước 8 (của Đen), lượt 10 sau nước 18. Đen: lượt 5 sau nước 9, lượt 10 sau nước 19.
    expect(rolls.map((r) => [r.ply, r.piece, r.kept])).toEqual([
      [8, 'b1', true], [9, 'b8', true], [18, 'b1', true], [19, 'b8', true],
    ]);
    expect(state.board[idx('b1')]!.gamble).toHaveLength(2);
    expect(state.board[idx('b8')]!.gamble).toHaveLength(2);
  });

  it('cùng seed ra cùng dãy roll; ván luật cũ không có gambleRng', () => {
    expect(run(99, 40).rolls).toEqual(run(99, 40).rolls);
    expect(run(99, 40).rolls).toHaveLength(8);
    expect(newWeirdGame({ w: loadout(1), b: loadout(8) }, { seed: 99, ruleset: 4 }).gambleRng).toEqual(expect.any(Number));
    expect(newWeirdGame({ w: loadout(1), b: loadout(8) }, { seed: 99 }).gambleRng).toBeUndefined();
  });

  it('góc nhìn (gợi ý, máy) không biết trước xúc xắc', () => {
    const s = newWeirdGame({ w: loadout(1), b: loadout(8) }, { seed: 99, ruleset: 4 });
    expect(weirdView(s, 'w').gambleRng).toBe(0);
    expect(weirdView(s, 'w').board[idx('b1')]!.gambleTurns).toBe(1);
  });

  it('newWeirdGame ruleset 4: Con Bạc ẩn từ đầu; roll không lên nhật ký, đối thủ không thấy bộ đếm / hàng chờ', () => {
    const start = newWeirdGame({ w: loadout(1), b: loadout(8) }, { seed: 7, ruleset: 4 });
    expect(start.board[idx('b1')]!.shown).toEqual([]);
    expect(weirdView(start, 'b').board[idx('b1')]!.abilities).toEqual([]);
    const { seen: _seen, ...game } = start;
    let state = withSeen({ ...game, weather: null });
    for (let ply = 1; ply <= 8; ply++) {
      const [from, to] = SHUFFLE[(ply - 1) % 4];
      const r = played(playWeird(state, { from, to }));
      expect(gambleEvents(r.events)).toEqual([]);
      state = r.state;
    }
    expect(state.board[idx('b1')]!.gamble).toHaveLength(1);
    expect(weirdView(state, 'b').board[idx('b1')]!.gamble).toBeUndefined();
    expect(weirdView(state, 'w').board[idx('b1')]!.gamble).toHaveLength(1);
  });

  it('Con Bạc chưa lộ (thế dựng tay): đối thủ vẫn không thấy bộ đếm / hàng chờ', () => {
    const { seen: _seen, ...raw } = weirdFromFen('4k3/8/8/8/4R3/8/8/K7 b - - 0 1');
    const board = raw.board.map((p, i) => (i === idx('e4') ? { ...p!, abilities: ['gambler'] as AbilityCode[], gamble: [2], gambleTurns: 3 } : p));
    const seen = weirdView(withSeen({ ...raw, board, ruleset: 4 }), 'b').board[idx('e4')]!;
    expect(seen.abilities).toEqual([]);
    expect(seen.gamble).toBeUndefined();
    expect(seen.gambleTurns).toBeUndefined();
  });

  const bare = (fen: string, square: string, patch: Partial<Piece> = {}): WeirdState => {
    const { seen: _seen, ...raw } = weirdFromFen(fen);
    const board = raw.board.map((p, i) => (i === idx(square) ? { ...p!, abilities: ['gambler'] as AbilityCode[], ...patch } : p));
    return withSeen({ ...raw, board, ruleset: 4 });
  };

  it.each<[string, string, string, number[], boolean]>([
    ['Xe đi chéo 1 ô', '4k3/8/8/8/3R4/8/8/K7 w - - 0 1', 'e5', [], true],
    ['Xe đi ngang 1 ô', '4k3/8/8/8/3R4/8/8/K7 w - - 0 1', 'e4', [], false],
    ['Xe đi thẳng 3 ô bằng kết quả 3', '4k3/8/8/8/3R4/8/8/K7 w - - 0 1', 'd1', [3], false],
    ['Hậu đi 1 ô', '4k3/8/8/8/3Q4/8/8/K7 w - - 0 1', 'e5', [], false],
    ['Mã đi 1 ô', '4k3/8/8/8/3N4/8/8/K7 w - - 0 1', 'd5', [], true],
  ])('lộ khi đi vượt tầm loại quân: %s', (_name, fen, to, gamble, shown) => {
    const r = played(playWeird(bare(fen, 'd4', { gamble }), { from: 'd4', to }));
    const piece = r.state.board[idx(to)]!;
    expect(piece.shown.includes('gambler')).toBe(shown);
    expect(r.events.some((e) => e.type === 'ability' && e.ability === 'gambler')).toBe(shown);
    expect(weirdView(r.state, 'b').board[idx(to)]!.abilities).toEqual(shown ? ['gambler'] : []);
  });

  it.each([false, true])('nước Vua thoát chiếu duy nhất vẫn được tô khi còn Con Bạc ẩn (có bài: %s)', (cards) => {
    // Đen chỉ thấy Xe a5 khống chế cột a; thật ra Xe Con Bạc chưa có kết quả chỉ đi 1 ô nên a7 hợp lệ.
    const base = bare('k7/2K5/8/R7/8/8/8/8 b - - 0 1', 'a5');
    const s = cards ? withCards(base) : base;
    expect(legalMoves(s).map((m) => nameOf(m.from) + nameOf(m.to))).toEqual(['a8a7']);
    expect(weirdTargets(s, 'a8').map((t) => t.to)).toContain('a7');
    expect(played(playWeird(s, { from: 'a8', to: 'a7' })).state.board[idx('a7')]?.type).toBe('k');
  });

  it('còn ẩn: đối thủ vẫn chọn và đi được nước thật an toàn dù góc nhìn tưởng bị chiếu', () => {
    const s = bare('4k3/8/8/8/4R3/8/8/K7 b - - 0 1', 'e4');
    expect(weirdTargets(s, 'e8').map((t) => t.to)).toContain('e7');
    expect(played(playWeird(s, { from: 'e8', to: 'e7' })).state.board[idx('e7')]?.type).toBe('k');
  });

  it('lá "tính nước" kết thúc lượt cũng là đầu lượt phe kia: Con Bạc đếm', () => {
    const { seen: _seen, ...game } = newWeirdGame({ w: loadout(1), b: loadout(8) }, { seed: 7, ruleset: 4 });
    const s = withHand(withSeen({ ...game, weather: null }), 'w', ['stun']);
    const r = played(playAction(s, { card: 'stun', hand: 0, targets: ['g8'] }));
    expect(r.state.turn).toBe('b');
    expect(r.state.board[idx('b8')]!.gambleTurns).toBe(1);
    expect(r.state.board[idx('b1')]!.gambleTurns).toBe(1);
  });
});

describe('Con Bạc: cặp loại trừ (ruleset 4)', () => {
  it.each(['jump', 'quick', 'bash'] as const)('không lắp chung với %s', (code) => {
    expect(loadoutErrors('w', { a1: ['gambler', code] }, 4).some((e) => e.includes(`${ABILITY_INFO.gambler.name} không lắp chung với ${ABILITY_INFO[code].name}`))).toBe(true);
    expect(loadoutErrors('w', { a1: [code, 'gambler'] }, 4).some((e) => e.includes('không lắp chung'))).toBe(true);
    expect(loadoutErrors('w', { a1: ['gambler'], b1: [code] }, 4).some((e) => e.includes('không lắp chung'))).toBe(false);
    expect(loadoutErrors('w', { a1: ['gambler', code] }).some((e) => e.includes('không lắp chung'))).toBe(false);
  });
  it('xuất SCOUT_EXCLUSIVE và GAMBLER_EXCLUSIVE từ weird/index', () => {
    expect(weird.SCOUT_EXCLUSIVE).toBe(SCOUT_EXCLUSIVE);
    expect(weird.GAMBLER_EXCLUSIVE).toBe(GAMBLER_EXCLUSIVE);
  });
});
