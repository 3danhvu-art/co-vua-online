import { describe, expect, it } from 'vitest';
import { type AbilityCode, makePiece, nameOf, parseSquare, type PieceType, type WeirdState } from '../board';
import { playAction, playWeird, weirdFromFen, weirdStatus, withSeen } from '../game';
import { REST_TURNS, returnSquares } from './rest';
import { withWeather } from '../test-utils';
import { stateFromHintSnapshot, weirdHintSnapshot, weirdView } from '../view';
import { withCards } from '../cards/test-utils';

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

describe.each([false, true])('Nghỉ Cái Đã (ruleset 4) • đảo màu %s', (flip) => {
  const c = (s: string) => (flip ? mirrorSquare(s) : s);
  const me = flip ? 'b' : 'w';
  const foe = flip ? 'w' : 'b';
  type Extra = { resting?: { id: string; type: PieceType; left: number }[]; ruleset?: 4 | 'legacy' };
  const build = (fen: string, abilities: Record<string, AbilityCode[]> = {}, extra: Extra = {}): WeirdState => {
    const { seen: _seen, ...raw } = weirdFromFen(flip ? mirrorFen(fen) : fen);
    const board = raw.board.map((p, i) => {
      if (!p) return p;
      const key = Object.keys(abilities).find((k) => c(k) === nameOf(i));
      return key ? { ...p, abilities: abilities[key] } : p;
    });
    const resting = extra.resting?.map(({ id, type, left }) => ({
      piece: { ...makePiece(c(id), me, type, ['rest']), spent: ['rest'] as AbilityCode[], shown: ['rest'] as AbilityCode[], moved: true },
      left,
    }));
    return withSeen({ ...raw, board, ...(extra.ruleset !== 'legacy' ? { ruleset: 4 as const } : {}), ...(resting ? { resting } : {}) });
  };
  const at = (s: WeirdState, sq: string) => s.board[idx(c(sq))];
  const ok = <T,>(v: T | null | 'forbidden'): T => {
    if (!v || v === 'forbidden') throw Error('hành động bị bác');
    return v;
  };
  const move = (s: WeirdState, from: string, to: string) => ok(playWeird(s, { from: c(from), to: c(to) })).state;

  // Tốt trắng e2 mang Nghỉ Cái Đã; Mã đen d4 ăn nó.
  const A = '7k/8/8/8/3n4/8/4P3/K7 b - - 0 1';

  it('bị ăn: biến khỏi bàn, vào resting với left 2; người ăn đứng ở ô đó', () => {
    const s = build(A, { e2: ['rest'] });
    const r = ok(playWeird(s, { from: c('d4'), to: c('e2') }));
    expect(at(r.state, 'e2')).toMatchObject({ color: foe, type: 'n' });
    expect(r.state.board.some((p) => p?.id === c('e2'))).toBe(false);
    expect(r.state.resting).toEqual([{ piece: { ...at(s, 'e2')!, spent: ['rest'], shown: ['rest'] }, left: REST_TURNS.p }]);
    expect(REST_TURNS).toEqual({ p: 2, n: 5, b: 5, r: 10, q: 20 });
    expect(r.events).toContainEqual({ type: 'ability', ability: 'rest', piece: c('e2'), square: c('e2') });
    expect(r.events).toContainEqual({ type: 'rest', piece: c('e2'), square: c('e2'), left: 2 });
    // Hai Vua + Mã với một quân đang nghỉ: chưa hoà thiếu quân.
    expect(weirdStatus(r.state).over).toBe(false);
  });

  it('đếm theo lượt phe: sau 2 lượt chủ mới đặt về e2 được; đặt sớm bị bác; đặt về không tốn lượt', () => {
    let s = move(build(A, { e2: ['rest'] }), 'd4', 'e2');
    const id = c('e2');
    expect(playAction(s, { returnId: id, to: c('e2') })).toBeNull(); // ô còn Mã đứng, lại còn sớm
    s = move(s, 'a1', 'b2');
    expect(s.resting).toMatchObject([{ left: 1 }]);
    s = move(s, 'e2', 'g1');
    expect(s.resting).toMatchObject([{ left: 1 }]);
    expect(returnSquares(s, id)).toContain(idx(c('e2')));
    expect(playAction(s, { returnId: id, to: c('e2') })).toBeNull();
    s = move(s, 'b2', 'a1');
    expect(s.resting).toMatchObject([{ left: 0 }]);
    s = move(s, 'h8', 'g8');
    expect(s.turn).toBe(me);
    expect(returnSquares(s, id)).toContain(idx(c('e2')));
    const r = ok(playAction(s, { returnId: id, to: c('e2') }));
    expect(r.state.turn).toBe(me);
    expect(r.state.fullmove).toBe(s.fullmove);
    expect(r.state.seen.length).toBe(s.seen.length);
    expect(r.state.resting).toEqual([]);
    expect(at(r.state, 'e2')).toMatchObject({ id, color: me, type: 'p', spent: ['rest'], moved: false });
    expect(r.events).toEqual([{ type: 'return', piece: id, square: c('e2') }]);
    // Vẫn đi tiếp trong lượt đó, kể cả chính quân vừa về (Tốt ở hàng xuất phát đi 2 ô).
    expect(move(r.state, 'e2', 'e4').turn).toBe(foe);
  });

  it('chưa đặt thì tiếp tục chờ ở left 0', () => {
    let s = build('7k/8/8/8/8/8/8/K7 w - - 0 1', {}, { resting: [{ id: 'd1', type: 'n', left: 0 }] });
    s = move(move(s, 'a1', 'a2'), 'h8', 'g8');
    expect(s.resting).toMatchObject([{ left: 0 }]);
    expect(ok(playAction(s, { returnId: c('d1'), to: c('d1') })).state.board[idx(c('d1'))]).toMatchObject({ type: 'n', color: me });
  });

  it('chỉ 2 hàng sân nhà, ô trống; quân địch / id sai / ván luật cũ bị bác', () => {
    const s = build('7k/8/8/8/8/8/1P6/K7 w - - 0 1', {}, { resting: [{ id: 'g1', type: 'n', left: 0 }] });
    const id = c('g1');
    const squares = returnSquares(s, id).map(nameOf).sort();
    const expected = ['b1', 'c1', 'd1', 'e1', 'f1', 'g1', 'h1', 'a2', 'c2', 'd2', 'e2', 'f2', 'g2', 'h2'].map(c).sort();
    expect(squares).toEqual(expected);
    expect(playAction(s, { returnId: id, to: c('e3') })).toBeNull();
    expect(playAction(s, { returnId: id, to: c('b2') })).toBeNull();
    expect(playAction(s, { returnId: id, to: c('a1') })).toBeNull();
    expect(playAction(s, { returnId: 'zz', to: c('e2') })).toBeNull();
    expect(playAction(s, { returnId: id, to: 'z9' })).toBeNull();
    // Lượt địch: không đặt được quân của bên kia.
    const theirs = build('7k/8/8/8/8/8/1P6/K7 b - - 0 1', {}, { resting: [{ id: 'g1', type: 'n', left: 0 }] });
    expect(playAction(theirs, { returnId: id, to: c('e2') })).toBeNull();
    const legacy = build('7k/8/8/8/8/8/1P6/K7 w - - 0 1', {}, { resting: [{ id: 'g1', type: 'n', left: 0 }], ruleset: 'legacy' });
    expect(playAction(legacy, { returnId: id, to: c('e2') })).toBeNull();
  });

  it('đặt mà Vua mình vẫn bị chiếu → bị bác; đặt chắn chiếu thì được', () => {
    // Xe đen h1 chiếu Vua a1 dọc hàng 1.
    const s = build('7k/8/8/8/8/8/P7/K6r w - - 0 1', {}, { resting: [{ id: 'g1', type: 'n', left: 0 }] });
    const id = c('g1');
    expect(playAction(s, { returnId: id, to: c('e2') })).toBeNull();
    expect(returnSquares(s, id).map(nameOf).sort()).toEqual(['b1', 'c1', 'd1', 'e1', 'f1', 'g1'].map(c).sort());
    const r = ok(playAction(s, { returnId: id, to: c('d1') }));
    expect(weirdStatus(r.state)).toMatchObject({ over: false, check: false });
  });

  it('đặt mà chiếu Vua địch → bị bác (như lá không tốn lượt: không tạo chiếu)', () => {
    const s = build('k7/8/8/8/8/8/8/7K w - - 0 1', {}, { resting: [{ id: 'a1', type: 'r', left: 0 }] });
    const squares = returnSquares(s, c('a1')).map(nameOf);
    expect(squares).not.toContain(c('a1'));
    expect(squares).not.toContain(c('a2'));
    expect(squares).toContain(c('b1'));
    expect(playAction(s, { returnId: c('a1'), to: c('a2') })).toBeNull();
  });

  it('chiếu hết giả: chỉ còn lối thoát bằng đặt quân nghỉ về chắn → chưa hết ván', () => {
    const fen = 'k7/8/8/8/8/8/6PP/r6K w - - 0 1';
    const due = build(fen, {}, { resting: [{ id: 'b1', type: 'n', left: 0 }] });
    expect(weirdStatus(due)).toMatchObject({ over: false, check: true });
    const r = ok(playAction(due, { returnId: c('b1'), to: c('f1') }));
    expect(move(r.state, 'h2', 'h3').turn).toBe(foe);
    // Đối chứng: chưa tới hạn, không có quân nghỉ, ván luật cũ → chiếu hết.
    expect(weirdStatus(build(fen, {}, { resting: [{ id: 'b1', type: 'n', left: 1 }] }))).toMatchObject({ over: true, reason: 'checkmate', winner: foe });
    expect(weirdStatus(build(fen))).toMatchObject({ over: true, reason: 'checkmate', winner: foe });
    expect(weirdStatus(build(fen, {}, { resting: [{ id: 'b1', type: 'n', left: 0 }], ruleset: 'legacy' }))).toMatchObject({ over: true, reason: 'checkmate' });
  });

  it('Struggle: chiếu hết giả mà còn đặt quân nghỉ về chắn được → không tự lên ngôi; không có quân nghỉ → lên ngôi như cũ', () => {
    // Xe đen b2-b1 chiếu Vua h1 (Tốt g2 h2 chặn lối); Mã trắng d5 mang Struggle, không bị tấn công.
    const fen = 'k7/8/8/3N4/8/8/1r4PP/7K b - - 0 1';
    const due = build(fen, { d5: ['struggle'] }, { resting: [{ id: 'b1', type: 'n', left: 0 }] });
    const r = ok(playWeird(due, { from: c('b2'), to: c('b1') }));
    expect(at(r.state, 'd5')).toMatchObject({ type: 'n' });
    expect(at(r.state, 'h1')).toMatchObject({ type: 'k' });
    expect(r.events.some((e) => e.type === 'crown')).toBe(false);
    expect(weirdStatus(r.state)).toMatchObject({ over: false, check: true });
    const back = ok(playAction(r.state, { returnId: c('b1'), to: c('f1') }));
    expect(move(back.state, 'h2', 'h3').turn).toBe(foe);
    // Đối chứng: không có quân nghỉ → Struggle lên ngôi.
    const crowned = ok(playWeird(build(fen, { d5: ['struggle'] }), { from: c('b2'), to: c('b1') }));
    expect(at(crowned.state, 'd5')).toMatchObject({ type: 'k' });
    expect(crowned.events).toContainEqual({ type: 'crown', piece: c('d5'), square: c('d5') });
  });

  it('quân mang dấu Phục Sinh bị ăn mà đi nghỉ: không tạo lượt trả thù phục sinh', () => {
    const base = withCards(build(A, { e2: ['rest'] }));
    const s = withSeen({ ...base, board: base.board.map((p) => (p?.id === c('e2') ? { ...p, revive: 2 } : p)) });
    const r = ok(playWeird(s, { from: c('d4'), to: c('e2') }));
    expect(r.state.resting).toMatchObject([{ piece: { id: c('e2') } }]);
    expect(r.state.cards!.reviveWatches).toEqual([]);
    // Đối chứng: không có Nghỉ Cái Đã thì vẫn ghi lượt trả thù.
    const plain = withSeen({ ...base, board: base.board.map((p) => (p?.id === c('e2') ? { ...p, abilities: [], revive: 2 } : p)) });
    expect(ok(playWeird(plain, { from: c('d4'), to: c('e2') })).state.cards!.reviveWatches).toHaveLength(1);
  });

  it('không đặt về ô tường; ô thời tiết khác vẫn được', () => {
    const s0 = build('7k/8/8/8/8/8/1P6/K7 w - - 0 1', {}, { resting: [{ id: 'g1', type: 'n', left: 0 }] });
    const s = withWeather(s0, { kind: 'disaster', tiles: [{ skill: 'wall', squares: [idx(c('e2'))], left: 5 }, { skill: 'carpet', squares: [idx(c('d2'))], left: 5 }] });
    const squares = returnSquares(s, c('g1'));
    expect(squares).not.toContain(idx(c('e2')));
    expect(squares).toContain(idx(c('d2')));
    expect(playAction(s, { returnId: c('g1'), to: c('e2') })).toBeNull();
    expect(ok(playAction(s, { returnId: c('g1'), to: c('d2') })).state.board[idx(c('d2'))]).toMatchObject({ type: 'n' });
  });

  it('Break ăn → quân chết hẳn, Break bị tiêu', () => {
    const s = build(A, { e2: ['rest'], d4: ['break'] });
    const r = ok(playWeird(s, { from: c('d4'), to: c('e2') }));
    expect(r.state.resting ?? []).toEqual([]);
    expect(at(r.state, 'e2')).toMatchObject({ color: foe, spent: ['break'] });
    expect(r.events).toContainEqual({ type: 'ignore', piece: c('d4'), target: c('e2'), abilities: ['rest'] });
  });

  it('quân mang cả Ban Phước bị ăn: đi nghỉ chứ không chết, Ban Phước không tự kích hoạt', () => {
    const s = build(A, { e2: ['rest', 'bless'] });
    const r = ok(playWeird(s, { from: c('d4'), to: c('e2') }));
    expect(r.state.resting).toMatchObject([{ piece: { id: c('e2'), spent: ['rest'] }, left: 2 }]);
    expect(r.events.some((e) => e.type === 'bless')).toBe(false);
  });

  it('ván luật cũ: quân mang rest bị ăn thì chết hẳn', () => {
    const s = build('7k/8/8/8/3n4/8/4P3/KR6 b - - 0 1', { e2: ['rest'] }, { ruleset: 'legacy' });
    const r = ok(playWeird(s, { from: c('d4'), to: c('e2') }));
    expect(r.state.resting).toBeUndefined();
    expect(r.events.some((e) => e.type === 'rest')).toBe(false);
  });

  it('thế chỉ còn hai Vua và một quân đang nghỉ → không hoà thiếu quân', () => {
    const fen = '7k/8/8/8/8/8/8/K7 w - - 0 1';
    expect(weirdStatus(build(fen))).toMatchObject({ over: true, reason: 'insufficient' });
    expect(weirdStatus(build(fen, {}, { resting: [{ id: 'd1', type: 'q', left: 20 }] })).over).toBe(false);
  });

  it('góc nhìn đối thủ: quân đang nghỉ không lộ kỹ năng chưa lộ, kể cả bộ đếm Con Bạc; chủ thấy đủ', () => {
    // Tốt e2 mang Nghỉ Cái Đã + Dịch Chuyển (chưa lộ) bị Mã d4 ăn.
    const captured = ok(playWeird(build(A, { e2: ['rest', 'swap'] }), { from: c('d4'), to: c('e2') })).state;
    expect(captured.turn).toBe(me);
    expect(captured.resting![0].piece).toMatchObject({ abilities: ['rest', 'swap'], shown: ['rest'] });
    expect(weirdView(captured, foe).resting![0].piece).toMatchObject({ abilities: ['rest'], shown: ['rest'] });
    expect(weirdView(captured, me).resting![0].piece.abilities).toEqual(['rest', 'swap']);
    // Lượt của bên ăn: gợi ý (weirdHintSnapshot) cũng chỉ thấy phần đã lộ, và dựng lại được.
    const theirTurn = ok(playWeird(captured, { from: c('a1'), to: c('a2') })).state;
    expect(theirTurn.turn).toBe(foe);
    expect(stateFromHintSnapshot(weirdHintSnapshot(theirTurn)).resting![0].piece.abilities).toEqual(['rest']);

    // Mã đang nghỉ mang Con Bạc chưa lộ (chỉ có ở thế dựng tay: newWeirdGame ruleset 4 lộ Con Bạc từ đầu ván):
    // hàng chờ và bộ đếm cũng ẩn với đối thủ.
    const raw = build('7k/8/8/8/8/8/8/K7 w - - 0 1', {}, { resting: [{ id: 'g1', type: 'n', left: 3 }] });
    const piece = { ...raw.resting![0].piece, abilities: ['rest', 'gambler'] as AbilityCode[], gamble: [3], gambleTurns: 2 };
    const s = { ...raw, resting: [{ piece, left: 3 }] };
    const seen = weirdView(s, foe).resting![0].piece;
    expect(seen.abilities).toEqual(['rest']);
    expect(seen.gamble).toBeUndefined();
    expect(seen.gambleTurns).toBeUndefined();
    expect(weirdView(s, me).resting![0].piece).toMatchObject({ abilities: ['rest', 'gambler'], gamble: [3], gambleTurns: 2 });
    // Phán quyết cuối giai đoạn 1: Con Bạc đã lộ (như mọi ván newWeirdGame ruleset 4) thì đối thủ thấy cả hàng chờ và bộ đếm.
    const public_ = { ...raw, resting: [{ piece: { ...piece, shown: ['rest', 'gambler'] as AbilityCode[] }, left: 3 }] };
    expect(weirdView(public_, foe).resting![0].piece).toMatchObject({ abilities: ['rest', 'gambler'], gamble: [3], gambleTurns: 2 });
  });

  it('khoá thế cờ phân biệt số lượt còn chờ', () => {
    const fen = '7k/8/8/8/8/8/8/K7 w - - 0 1';
    const a = build(fen, {}, { resting: [{ id: 'd1', type: 'q', left: 3 }] });
    const b = build(fen, {}, { resting: [{ id: 'd1', type: 'q', left: 2 }] });
    expect(a.seen.at(-1)).not.toBe(b.seen.at(-1));
  });
});

describe('Nghỉ Cái Đã về ô Hố Sụt (ruleset 4)', () => {
  const holeAt = (abilities: AbilityCode[] = ['rest']) => {
    const { seen: _seen, ...raw } = weirdFromFen('7k/8/8/8/8/8/8/K7 w - - 7 1');
    const piece = { ...makePiece('e2', 'w', 'p', abilities), spent: ['rest'] as AbilityCode[], shown: ['rest'] as AbilityCode[], moved: true };
    const base = withSeen({ ...raw, ruleset: 4 as const, resting: [{ piece, left: 0 }] });
    return withWeather(base, { kind: 'disaster', tiles: [{ skill: 'collapse', squares: [idx('e2'), idx('h5')], left: 6 }] });
  };
  const back = (s: WeirdState) => {
    const r = playAction(s, { returnId: 'e2', to: 'e2' });
    if (!r || r === 'forbidden') throw Error('hành động bị bác');
    return r;
  };

  it('quân rơi ngay khi đặt về, lượt chưa kết thúc, bộ đếm 50 nước về 0', () => {
    const s = holeAt();
    expect(returnSquares(s, 'e2')).toContain(idx('e2'));
    const r = back(s);
    expect(r.state.board[idx('e2')]).toBeNull();
    expect(r.state.resting).toEqual([]);
    expect(r.state.turn).toBe('w');
    expect(r.state.halfmove).toBe(0);
    expect(r.state.weather?.fallen).toBe(1);
    expect(r.events).toContainEqual({ type: 'fell', piece: 'e2', square: 'e2' });
  });

  it('Khiên đỡ được: quân đứng lại, hố ở ô đó được lấp, Khiên mất, vẫn còn lượt', () => {
    const r = back(holeAt(['rest', 'shield']));
    expect(r.state.board[idx('e2')]?.spent).toContain('shield');
    expect(r.state.turn).toBe('w');
    expect(r.state.halfmove).toBe(7);
    expect(r.state.weather?.tiles.find((t) => t.skill === 'collapse')?.squares).toEqual([idx('h5')]);
  });
});
