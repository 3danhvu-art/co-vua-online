import { describe, expect, it } from 'vitest';
import { type AbilityCode, nameOf, parseSquare, type Piece, type WeirdState } from '../board';
import { playAction, playWeird, weirdFromFen, weirdStatus, withSeen } from '../game';
import { blessCanAct, returnCanAct, type WeirdEvent } from '../moves';
import { withWeather } from '../test-utils';
import { tickLabDisease } from '../weather/diseaseLab';
import { playWeatherTrial } from '../weather/thirdTrial';
import { withCards, withHand } from '../cards/test-utils';
import { initWeather } from '../weather';
import { applyFirePillar } from '../weather/labFirePillar';
import { fireSkill, kill, type Tick } from '../weather/skills';
import { naturalCold, snowOwner } from '../weather/snow';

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

describe.each([false, true])('Ban Phước (ruleset 4) • đảo màu %s', (flip) => {
  const c = (s: string) => (flip ? mirrorSquare(s) : s);
  const build = (fen: string, abilities: Record<string, AbilityCode[]>, patch: Record<string, Partial<Piece>> = {}, ruleset: 4 | 'legacy' = 4): WeirdState => {
    const { seen: _seen, ...raw } = weirdFromFen(flip ? mirrorFen(fen) : fen);
    const board = raw.board.map((p, i) => {
      if (!p) return p;
      const name = nameOf(i);
      const key = Object.keys({ ...abilities, ...patch }).find((k) => c(k) === name);
      return key ? { ...p, abilities: abilities[key] ?? p.abilities, ...patch[key] } : p;
    });
    return withSeen({ ...raw, board, ...(ruleset === 4 ? { ruleset } : {}) });
  };
  const at = (s: WeirdState, sq: string) => s.board[idx(c(sq))];
  const ok = <T,>(v: T | null | 'forbidden'): T => {
    if (!v || v === 'forbidden') throw Error('hành động bị bác');
    return v;
  };
  const me = flip ? 'b' : 'w';
  const foe = flip ? 'w' : 'b';

  // Mã trắng d4 mang Ban Phước; Tốt c3 đang choáng; Tượng e3 sạch; Mã đen e4 (địch) đang choáng; Tốt h2 ở xa đang choáng.
  const A = '7k/8/8/8/3Nn3/2P1B3/7P/K7 w - - 0 1';
  const fresh = () => build(A, { d4: ['bless'] }, { c3: { stun: 2 }, e4: { stun: 2 }, h2: { stun: 1 } });

  it('dùng chủ động: không đổi lượt, quân kề đang choáng hết choáng, quân kề sạch nhận blessed', () => {
    const s = fresh();
    const r = ok(playAction(s, { bless: c('d4') }));
    expect(r.state.turn).toBe(s.turn);
    expect(r.state.fullmove).toBe(s.fullmove);
    expect(r.state.seen.length).toBe(s.seen.length);
    expect(at(r.state, 'c3')).toMatchObject({ stun: 0 });
    expect(at(r.state, 'c3')?.blessed).toBeUndefined();
    expect(at(r.state, 'e3')?.blessed).toBe(true);
    expect(at(r.state, 'd4')).toMatchObject({ blessed: true, spent: ['bless'], shown: ['bless'] });
    // Quân địch và quân ở xa không đổi.
    expect(at(r.state, 'e4')).toEqual(at(s, 'e4'));
    expect(at(r.state, 'h2')).toEqual(at(s, 'h2'));
    expect(r.events).toEqual([
      { type: 'ability', ability: 'bless', piece: at(s, 'd4')!.id, square: c('d4') },
      { type: 'bless', piece: at(s, 'd4')!.id, square: c('d4'), cleansed: [at(s, 'c3')!.id], reserved: [at(s, 'd4')!.id, at(s, 'e3')!.id].sort((a, b) => idx(a) - idx(b)) },
    ]);
    // Vẫn đi tiếp được trong lượt đó.
    expect(ok(playWeird(r.state, { from: c('a1'), to: c('b1') })).state.turn).toBe(foe);
  });

  it('dùng lần 2 bị bác; quân không mang, quân địch, ván luật cũ đều bị bác', () => {
    const s = fresh();
    const r = ok(playAction(s, { bless: c('d4') }));
    expect(playAction(r.state, { bless: c('d4') })).toBeNull();
    expect(playAction(s, { bless: c('e3') })).toBeNull();
    expect(playAction(s, { bless: c('e4') })).toBeNull();
    expect(playAction(s, { bless: 'z9' })).toBeNull();
    const legacy = build(A, { d4: ['bless'] }, {}, 'legacy');
    expect(playAction(legacy, { bless: c('d4') })).toBeNull();
  });

  it('quân mang bị ăn khi chưa dùng: tự kích hoạt tại ô đó, quân ăn (địch) không nhận', () => {
    // Xe đen d8 ăn Mã d4 mang Ban Phước; Tốt c3 bị Fear, Tượng e3 sạch.
    const s = build('3r3k/8/8/8/3N4/2P1B3/8/K7 b - - 0 1', { d4: ['bless'] }, { c3: { fear: 2, burn: 1 } });
    const r = ok(playWeird(s, { from: c('d8'), to: c('d4') }));
    expect(at(r.state, 'd4')?.type).toBe('r');
    expect(at(r.state, 'd4')?.blessed).toBeUndefined();
    expect(at(r.state, 'c3')).toMatchObject({ fear: 0, burn: 0 });
    expect(at(r.state, 'e3')?.blessed).toBe(true);
    const carrier = at(s, 'd4')!.id;
    expect(r.events).toContainEqual({ type: 'ability', ability: 'bless', piece: carrier, square: c('d4') });
    expect(r.events).toContainEqual({ type: 'bless', piece: carrier, square: c('d4'), cleansed: [at(s, 'c3')!.id], reserved: [at(s, 'e3')!.id] });
  });

  it('quân mang đã dùng rồi bị ăn: không kích hoạt lại', () => {
    const s = build('3r3k/8/8/8/3N4/2P1B3/8/K7 b - - 0 1', { d4: ['bless'] }, { d4: { spent: ['bless'], shown: ['bless'] } });
    const r = ok(playWeird(s, { from: c('d8'), to: c('d4') }));
    expect(r.events.some((e) => e.type === 'bless')).toBe(false);
    expect(at(r.state, 'e3')?.blessed).toBeUndefined();
  });

  it('Break ăn quân mang: bỏ qua Ban Phước (lộ, tiêu Break); ván luật cũ: không tự kích hoạt', () => {
    const fen = '3r3k/8/8/8/3N4/2P1B3/8/K7 b - - 0 1';
    const broke = ok(playWeird(build(fen, { d4: ['bless'], d8: ['break'] }), { from: c('d8'), to: c('d4') }));
    expect(broke.events.some((e) => e.type === 'bless')).toBe(false);
    expect(broke.events).toContainEqual({ type: 'ignore', piece: c('d8'), target: c('d4'), abilities: ['bless'] });
    expect(at(broke.state, 'd4')?.spent).toEqual(['break']);
    const legacy = ok(playWeird(build(fen, { d4: ['bless'] }, {}, 'legacy'), { from: c('d8'), to: c('d4') }));
    expect(legacy.events.some((e) => e.type === 'bless')).toBe(false);
    expect(at(legacy.state, 'e3')?.blessed).toBeUndefined();
  });

  it('C7: quân mang có cả Khiên bị ăn → Khiên đỡ, Ban Phước không tự kích hoạt', () => {
    const s = build('3r3k/8/8/8/3N4/2P1B3/8/K7 b - - 0 1', { d4: ['shield', 'bless'] });
    const r = ok(playWeird(s, { from: c('d8'), to: c('d4') }));
    expect(at(r.state, 'd4')).toMatchObject({ type: 'n', spent: ['shield'] });
    expect(r.events.some((e) => e.type === 'bless')).toBe(false);
    expect(at(r.state, 'e3')?.blessed).toBeUndefined();
  });

  it('quân có blessed nhận Băng Lạnh (lá Hạ Nhiệt) → không bị, mất blessed', () => {
    const s = withHand(build('7k/7p/8/8/3N4/8/P7/K7 b - - 0 1', {}, { d4: { blessed: true } }), foe, ['cool']);
    const r = ok(playAction(s, { card: 'cool', hand: 0, targets: [c('d4')] }));
    expect(at(r.state, 'd4')).toMatchObject({ chill: 0 });
    expect(at(r.state, 'd4')?.blessed).toBeUndefined();
  });

  it('quân có blessed nhận lá Choáng → không bị, mất blessed', () => {
    const s = withHand(build('7k/7p/8/8/3N4/8/P7/K7 b - - 0 1', {}, { d4: { blessed: true } }), foe, ['stun']);
    const r = ok(playAction(s, { card: 'stun', hand: 0, targets: [c('d4')] }));
    expect(at(r.state, 'd4')).toMatchObject({ stun: 0 });
    expect(at(r.state, 'd4')?.blessed).toBeUndefined();
  });

  it('quân có blessed ăn quân mang Fear → không bị Fear, mất blessed', () => {
    const s = build('7k/8/8/3n4/8/8/8/K2R4 w - - 0 1', { d5: ['fear'] }, { d1: { blessed: true } });
    const r = ok(playWeird(s, { from: c('d1'), to: c('d5') }));
    expect(at(r.state, 'd5')).toMatchObject({ type: 'r', fear: 0 });
    expect(at(r.state, 'd5')?.blessed).toBeUndefined();
    expect(r.events).toContainEqual({ type: 'fear', piece: at(s, 'd5')!.id, affected: [] });
  });

  it('blessed còn nguyên sau 30 lượt phe', () => {
    let s = build('7k/7p/8/8/3N4/8/P7/K7 w - - 0 1', {}, { d4: { blessed: true } });
    const shuffle: [string, string][] = [['a1', 'b1'], ['h8', 'g8'], ['b1', 'a1'], ['g8', 'h8']];
    for (let ply = 0; ply < 60; ply++) {
      const [from, to] = shuffle[ply % 4];
      const { seen: _seen, ...rest } = ok(playWeird(s, { from: c(from), to: c(to) })).state;
      s = withSeen(rest); // bỏ lịch sử để không thành lặp 3 lần
    }
    expect(at(s, 'd4')?.blessed).toBe(true);
  });

  it('lá Thanh Tẩy lên quân có blessed → mất blessed', () => {
    const s = withHand(build('7k/7p/8/8/3N4/8/P7/K7 w - - 0 1', {}, { d4: { blessed: true } }), me, ['cleanse']);
    const r = ok(playAction(s, { card: 'cleanse', hand: 0, targets: [c('d4')] }));
    expect(at(r.state, 'd4')?.blessed).toBeUndefined();
    expect(r.state.turn).toBe(s.turn);
  });

  it('C7: quân có cả Khiên và blessed bị Cột Lửa giết → Khiên đỡ trước, blessed còn', () => {
    const s = build('7k/8/8/8/3n4/8/8/K7 b - - 0 1', { d4: ['shield'] }, { d4: { blessed: true, burn: 1 } });
    const tick: Tick = { board: [...s.board], weather: initWeather(1), events: [], died: false, ruleset: 4 };
    const squares = ['d4', 'c4', 'e4', 'f4'].map((q) => idx(c(q)));
    expect(applyFirePillar(tick, squares)).toEqual({ ok: true });
    expect(tick.board[idx(c('d4'))]).toMatchObject({ burn: 0, spent: ['shield'], blessed: true });
    expect(tick.died).toBe(false);
  });

  it('Cột Lửa không giết quân có blessed: chặn cả cú +4, mất blessed', () => {
    const s = build('7k/8/8/8/3n4/8/8/K7 b - - 0 1', {}, { d4: { blessed: true } });
    const tick: Tick = { board: [...s.board], weather: initWeather(1), events: [], died: false, ruleset: 4 };
    const squares = ['d4', 'c4', 'e4', 'f4'].map((q) => idx(c(q)));
    expect(applyFirePillar(tick, squares)).toEqual({ ok: true });
    const p = tick.board[idx(c('d4'))]!;
    expect(p.burn).toBe(0);
    expect(p.labPillarAge).toBeUndefined();
    expect(p.blessed).toBeUndefined();
  });

  it('Đá Lửa và tuyết: quân có blessed không bị choáng/cháy/Thiếu Nhiệt, mất blessed', () => {
    const s = build('7k/8/8/8/3n4/8/8/K7 b - - 0 1', {}, { d4: { blessed: true } });
    const tick: Tick = { board: [...s.board], weather: initWeather(1), events: [], died: false, ruleset: 4 };
    fireSkill(tick, 'rock', [idx(c('d4'))]);
    expect(tick.board[idx(c('d4'))]).toMatchObject({ stun: 0, burn: 0 });
    expect(tick.board[idx(c('d4'))]?.blessed).toBeUndefined();
    const snowy: Tick = { board: [...s.board], weather: initWeather(1), events: [], died: false, ruleset: 4 };
    snowOwner(snowy, idx(c('d4')), true);
    expect(snowy.board[idx(c('d4'))]?.snowDeficit).toBeUndefined();
    expect(snowy.board[idx(c('d4'))]?.blessed).toBeUndefined();
  });

  it('Struggle: chiếu hết giả mà Ban Phước gỡ choáng quân chắn được → không tự lên ngôi; không có Ban Phước → lên ngôi', () => {
    const fen = 'k7/8/8/3N4/8/8/1r3RPP/7K b - - 0 1';
    const s = build(fen, { g2: ['bless'], d5: ['struggle'] }, { f2: { stun: 2 } });
    const r = ok(playWeird(s, { from: c('b2'), to: c('b1') }));
    expect(at(r.state, 'd5')).toMatchObject({ type: 'n' });
    expect(r.events.some((e) => e.type === 'crown')).toBe(false);
    expect(weirdStatus(r.state)).toMatchObject({ over: false, check: true });
    const blessed = ok(playAction(r.state, { bless: c('g2') }));
    expect(ok(playWeird(blessed.state, { from: c('f2'), to: c('f1') })).state.turn).toBe(foe);
    const control = ok(playWeird(build(fen, { d5: ['struggle'] }, { f2: { stun: 2 } }), { from: c('b2'), to: c('b1') }));
    expect(at(control.state, 'd5')).toMatchObject({ type: 'k' });
  });

  it('chiếu hết giả: lối thoát duy nhất cần Ban Phước gỡ choáng quân chắn → chưa hết ván; ban xong chắn được', () => {
    const fen = 'k7/8/8/8/8/8/5RPP/r6K w - - 0 1';
    const s = build(fen, { g2: ['bless'] }, { f2: { stun: 2 } });
    expect(weirdStatus(s)).toMatchObject({ over: false, check: true });
    const r = ok(playAction(s, { bless: c('g2') }));
    expect(at(r.state, 'f2')?.stun).toBe(0);
    expect(ok(playWeird(r.state, { from: c('f2'), to: c('f1') })).state.turn).toBe(foe);
    // Đối chứng: không có Ban Phước → chiếu hết; ván luật cũ cũng vậy.
    expect(weirdStatus(build(fen, {}, { f2: { stun: 2 } }))).toMatchObject({ over: true, reason: 'checkmate', winner: foe });
    expect(weirdStatus(build(fen, { g2: ['bless'] }, { f2: { stun: 2 } }, 'legacy'))).toMatchObject({ over: true, reason: 'checkmate', winner: foe });
    // Ban Phước đã dùng: chiếu hết.
    expect(weirdStatus(build(fen, { g2: ['bless'] }, { f2: { stun: 2 }, g2: { spent: ['bless'] } }))).toMatchObject({ over: true, reason: 'checkmate' });
  });

  it('Đá Lở đè chết quân mang Ban Phước chưa dùng → tự kích hoạt tại ô đó', () => {
    const s0 = build('7k/p7/2b5/3n4/8/8/P7/K7 w - - 0 1', { d5: ['bless'] }, { d5: { stun: 1 } });
    const s = withWeather(s0, { kind: 'disaster', ply: 12, next: 999, rng: 17 });
    const lane = { axis: 'rank' as const, index: Number(c('d5')[1]) - 1 };
    const r = playWeatherTrial(s, { from: c('a2'), to: c('a3') }, { kind: 'slide', lanes: [lane] });
    if (!r.ok) throw Error(r.reason);
    expect(at(r.played.state, 'd5')).toBeNull();
    expect(at(r.played.state, 'c6')?.blessed).toBe(true);
    expect(r.played.events).toContainEqual({ type: 'bless', piece: at(s, 'd5')!.id, square: c('d5'), cleansed: [], reserved: [at(s, 'c6')!.id] });
  });

  describe('tự kích hoạt khi chết không do bị ăn', () => {
    const fen = '7k/8/8/2n5/3n4/8/8/K7 b - - 0 1';
    const carrier = (patch: Partial<Piece>) => build(fen, { d4: ['bless'] }, { d4: patch });
    const expectBlessed = (board: readonly (Piece | null)[], events: readonly WeirdEvent[], s: WeirdState) => {
      expect(board[idx(c('d4'))]).toBeNull();
      expect(board[idx(c('c5'))]?.blessed).toBe(true);
      expect(events).toContainEqual({ type: 'bless', piece: at(s, 'd4')!.id, square: c('d4'), cleansed: [], reserved: [at(s, 'c5')!.id] });
    };
    it('chết cháy', () => {
      const s = carrier({ burn: 5 });
      const tick: Tick = { board: [...s.board], weather: initWeather(1), events: [], died: false, ruleset: 4 };
      expect(kill(tick, idx(c('d4')), 'burned')).toBe(true);
      expectBlessed(tick.board, tick.events, s);
    });
    it('chết lạnh (Cấp Tốc 3)', () => {
      const s = carrier({ snowRapid: 2, snowRapidAt: -1 });
      const tick: Tick = { board: [...s.board], weather: initWeather(1), events: [], died: false, ruleset: 4 };
      naturalCold(tick, idx(c('d4')), 'snow');
      expectBlessed(tick.board, tick.events, s);
    });
    it('chết độc 100', () => {
      const s = carrier({ labPoison: 100 });
      const board = [...s.board];
      const events: WeirdEvent[] = [];
      tickLabDisease(board, { ...s, labDisease: { ply: 0, tiles: [] } }, { ...s.castling }, events);
      expectBlessed(board, events, s);
    });
  });

  it('Fear bị Ban Phước chặn không ghi vào affected, kể cả quân đã sẵn Fear', () => {
    const s = build('7k/8/8/3n4/8/8/8/K2R4 w - - 0 1', { d5: ['fear'] }, { d1: { blessed: true, fear: 2 } });
    const r = ok(playWeird(s, { from: c('d1'), to: c('d5') }));
    expect(r.events).toContainEqual({ type: 'fear', piece: at(s, 'd5')!.id, affected: [] });
    expect(at(r.state, 'd5')?.blessed).toBeUndefined();
  });
});

describe('hành động không tốn lượt: blessCanAct / returnCanAct bác đúng như playBless / playReturn (freeActionAllowed)', () => {
  // Trắng: Vua a1, Mã d4 mang Ban Phước; Mã g1 đang nghỉ tới hạn. Đen: Vua h8.
  const base = (): WeirdState => {
    const { seen: _seen, ...raw } = weirdFromFen('7k/8/8/8/3N4/8/8/K7 w - - 0 1');
    const board = raw.board.map((p, i) => (i === idx('d4') ? { ...p!, abilities: ['bless'] as AbilityCode[] } : p));
    const { board: rest } = weirdFromFen('7k/8/8/8/8/8/8/K5N1 w - - 0 1');
    const knight = { ...rest[idx('g1')]!, abilities: ['rest'] as AbilityCode[], spent: ['rest'] as AbilityCode[], shown: ['rest'] as AbilityCode[] };
    return withSeen({ ...raw, board, ruleset: 4, resting: [{ piece: knight, left: 0 }] });
  };
  const agree = (s: WeirdState) => {
    const bless = playAction(s, { bless: 'd4' });
    const ret = playAction(s, { returnId: 'g1', to: 'g1' });
    expect(blessCanAct(s)).toBe(!!bless && bless !== 'forbidden');
    expect(returnCanAct(s)).toBe(!!ret && ret !== 'forbidden');
  };

  it('bình thường: cả hai làm được', () => {
    expect(blessCanAct(base())).toBe(true);
    expect(returnCanAct(base())).toBe(true);
    agree(base());
  });

  it('đang chờ chọn ô phục sinh: cả hai bị bác', () => {
    const s = withCards(base(), (c) => ({ ...c, pendingRevive: { color: 'w', type: 'n', victimId: 'b1', origin: idx('d4'), squares: [] } }));
    expect(blessCanAct(s)).toBe(false);
    expect(returnCanAct(s)).toBe(false);
    agree(s);
  });

  it('đang Lượt Ma (đi giả): cả hai bị bác', () => {
    const s = withCards(base(), (c) => ({ ...c, ghost: { color: 'w', turns: 2, at: {}, pieceId: 'd4' } }));
    expect(blessCanAct(s)).toBe(false);
    expect(returnCanAct(s)).toBe(false);
    agree(s);
  });

  it('ván đã thua vì thời tiết: cả hai bị bác', () => {
    const s = withWeather(base(), { kind: 'disaster', next: 999, lost: { color: 'w', reason: 'burned' } });
    expect(blessCanAct(s)).toBe(false);
    expect(returnCanAct(s)).toBe(false);
    agree(s);
  });

  it('dở nước phụ / cổng đang giữ: cả hai bị bác', () => {
    for (const s of [{ ...base(), extra: idx('d4') }, { ...base(), labPortal: { hold: 'x' } as unknown as WeirdState['labPortal'] }]) {
      expect(blessCanAct(s)).toBe(false);
      expect(returnCanAct(s)).toBe(false);
      agree(s);
    }
  });
});
