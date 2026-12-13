import { describe, expect, it } from 'vitest';
import { abilityCases, capture } from '../../training/fixtures/ability-v2';
import { parseSquare, type AbilityCode, type WeirdState } from './board';
import { evaluateWeirdBot } from './bot/evaluate';
import { searchWeirdBot } from './bot/search';
import { analyseWeird, MATE } from './engine';
import { at, setup, withWeather } from './test-utils';

/** So hai thế chỉ khác một kỹ năng, từ góc nhìn chủ quân. */
function benefit(state: WeirdState, square: string, code: AbilityCode) {
  const piece = at(state, square)!;
  const index = parseSquare(square)!;
  const board = [...state.board];
  board[index] = { ...piece, abilities: piece.abilities.filter((a) => a !== code) };
  return evaluateWeirdBot(state, piece.color) - evaluateWeirdBot({ ...state, board }, piece.color);
}

describe('Điểm kỹ năng Weird', () => {
  it.each(abilityCases)('$ability có giá trị trong thế kích hoạt và được ẩn trên thanh công khai', ({ fen, ability, loadout }) => {
    const state = setup(fen, loadout);
    const square = Object.keys(loadout).find((key) => loadout[key].includes(ability))!;
    expect(benefit(state, square, ability)).toBeGreaterThan(0);
    const options = { mode: 'public', maxDepth: 1 } as const;
    expect(analyseWeird(state, options)).toEqual(analyseWeird(setup(fen), options));
    expect(evaluateWeirdBot(state, 'w') + evaluateWeirdBot(state, 'b')).toBe(0);
  });

  it('Break chỉ được thưởng khi xuyên hiệu ứng thật, kể cả Shield bị vô hiệu khi giải chiếu', () => {
    expect(benefit(setup(capture, { c3: ['break'] }), 'c3', 'break')).toBe(0);
    const check = setup('4k3/8/8/8/1N6/3n4/8/4K3 w - - 0 1', { b4: ['break'], d3: ['shield'] });
    expect(benefit(check, 'b4', 'break')).toBe(0);
    expect(benefit(check, 'd3', 'shield')).toBe(0);
    const bypass = setup(capture, { c3: ['break'], d5: ['shield', 'fear'] });
    expect(benefit(bypass, 'd5', 'shield')).toBe(0);
    expect(benefit(bypass, 'c3', 'break')).toBeGreaterThan(0);
  });

  it('Bắt qua đường xét Shield ở ô Tốt bị ăn và không cấp quyền này cho bên kia', () => {
    const fen = '7k/8/8/3pP3/8/8/8/7K w - d6 0 2';
    const shield = setup(fen, { d5: ['shield'] });
    const bypass = setup(fen, { d5: ['shield'], e5: ['break'] });
    expect(benefit(shield, 'd5', 'shield')).toBeGreaterThan(benefit({ ...shield, ep: null }, 'd5', 'shield'));
    expect(benefit(bypass, 'd5', 'shield')).toBe(0);
    const waiting = { ...shield, turn: 'b' as const };
    expect(benefit(waiting, 'd5', 'shield')).toBe(benefit({ ...waiting, ep: null }, 'd5', 'shield'));
  });

  it('Không cộng cơ hội bắt bằng Break nếu quân bị ghim vào Vua', () => {
    const pinned = setup('2r4k/8/8/3n4/8/2N5/8/2K5 b - - 0 1', { c3: ['break'], d5: ['shield'] });
    const free = setup('2r4k/8/8/3n4/8/2N5/8/3K4 b - - 0 1', { c3: ['break'], d5: ['shield'] });
    expect(benefit(pinned, 'c3', 'break')).toBe(0);
    expect(benefit(free, 'c3', 'break')).toBeGreaterThan(0);
  });

  it('Pawn Boom tính đúng thiệt hại sau khi Shield đỡ nổ', () => {
    const fen = '7k/8/8/3p4/2R5/8/8/3QK3 w - - 0 1';
    const boom = setup(fen, { d5: ['boom'] });
    const guarded = setup(fen, { d5: ['boom'], c4: ['shield'] });
    const ignored = setup(fen, { d5: ['boom'], d1: ['break'] });
    expect(benefit(boom, 'd5', 'boom')).toBeGreaterThan(benefit(guarded, 'd5', 'boom'));
    expect(benefit(guarded, 'd5', 'boom')).toBeGreaterThan(benefit(ignored, 'd5', 'boom'));
  });

  it('Zombie hết ô hồi sinh và Fear gặp Vua đều không tạo lợi thế', () => {
    const crowded = setup('7k/8/3ppp2/3PpP2/3PPP2/3N4/8/7K w - - 0 1', { e5: ['zombie'] });
    expect(benefit(crowded, 'e5', 'zombie')).toBe(0);
    const king = setup('7k/8/8/3p4/4K3/8/8/8 w - - 0 1', { d5: ['fear'] });
    expect(benefit(king, 'd5', 'fear')).toBe(0);
  });

  it('Fear có giá trị cao hơn khi thêm Mã cạnh tâm hiệu ứng', () => {
    const alone = setup('7k/8/8/3p4/8/1B6/8/7K w - - 0 1', { d5: ['fear'] });
    const nearby = setup('7k/8/8/3p4/3N4/1B6/8/7K w - - 0 1', { d5: ['fear'] });
    expect(benefit(nearby, 'd5', 'fear')).toBeGreaterThan(benefit(alone, 'd5', 'fear'));
  });

  it('Pushing Confident chỉ thưởng khi bắt thành công và có đồng minh đủ điều kiện', () => {
    const lone = setup(capture, { c3: ['confident'] });
    const fen = '4k3/8/8/3n4/2P5/2N5/8/4K3 w - - 0 1';
    const ready = setup(fen, { c3: ['confident'] });
    const blocked = setup(fen, { c3: ['confident'], d5: ['shield'] });
    expect(benefit(lone, 'c3', 'confident')).toBe(0);
    expect(benefit(ready, 'c3', 'confident')).toBeGreaterThan(0);
    expect(benefit(blocked, 'c3', 'confident')).toBe(0);
  });

  it('Jump và Quick Feet chỉ tính nước bổ sung có thể thực hiện', () => {
    const knight = setup(capture, { c3: ['jump'], e1: ['quick'] });
    expect(benefit(knight, 'c3', 'jump')).toBe(0);
    expect(benefit(knight, 'e1', 'quick')).toBe(0);
    const blocked = setup('4k3/8/8/8/3P4/3P4/8/3RK3 w - - 0 1', { d1: ['jump'] });
    expect(benefit(blocked, 'd1', 'jump')).toBe(0);
    const stunned = setup(capture, { c3: ['quick'] }, { c3: { stun: 1 } });
    expect(benefit(stunned, 'c3', 'quick')).toBe(0);
    const spent = setup(capture, { c3: ['quick'] }, { c3: { spent: ['quick'], shown: ['quick'] } });
    expect(benefit(spent, 'c3', 'quick')).toBe(0);
  });

  it('Force Castle cần quyền nhập thành và đích an toàn', () => {
    const ready = setup('4kr2/8/8/8/8/8/8/4K2R w K - 0 1', { h1: ['castle'] });
    const lostRights = { ...ready, castling: { ...ready.castling, wk: false } };
    const pit = withWeather(ready, { kind: 'disaster', tiles: [{ skill: 'collapse', squares: [6], left: 2 }] });
    expect(benefit(ready, 'h1', 'castle')).toBeGreaterThan(0);
    expect(benefit(lostRights, 'h1', 'castle')).toBe(0);
    expect(benefit(pit, 'h1', 'castle')).toBe(0);
  });

  it('Struggle Round xét cả đường chiếu mở khi bỏ Vua cũ', () => {
    const exposed = setup('R5kn/5ppp/8/8/8/8/8/6K1 b - - 0 1', { h8: ['struggle'] });
    expect(benefit(exposed, 'h8', 'struggle')).toBe(0);
    const mate = setup('6k1/5ppp/8/3n4/8/8/8/R5K1 w - - 0 1', { d5: ['struggle'] });
    const opts = { mode: 'review', maxDepth: 1 } as const;
    expect(analyseWeird(mate, opts).score).toBeLessThan(MATE / 2);
    expect(analyseWeird(mate, { mode: 'public', maxDepth: 1 }).score).toBeGreaterThan(MATE / 2);
  });

  it('Bash Push đẩy Hậu vào hố, giảm lợi thế nếu Hậu còn Shield', () => {
    const fen = '7k/8/8/4q3/4P3/8/8/7K w - - 0 1';
    const plain = setup(fen, { e4: ['bash'] });
    const pit = (state: WeirdState) => withWeather(state, {
      kind: 'disaster', tiles: [{ skill: 'collapse', squares: [parseSquare('e6')!], left: 3 }],
    });
    const shielded = pit(setup(fen, { e4: ['bash'], e5: ['shield'] }));
    expect(benefit(pit(plain), 'e4', 'bash')).toBeGreaterThan(benefit(plain, 'e4', 'bash'));
    expect(benefit(pit(plain), 'e4', 'bash')).toBeGreaterThan(benefit(shielded, 'e4', 'bash'));
    const best = { from: 'e4', to: 'e5', via: 'bash' };
    expect(analyseWeird(pit(plain), { mode: 'review', maxDepth: 1 }).best).toEqual(best);
    expect(searchWeirdBot(pit(plain), { maxDepth: 1 }).candidates[0].move).toEqual(best);
  });
});
