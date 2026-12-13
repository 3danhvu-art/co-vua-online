import { describe, expect, it } from 'vitest';
import { parseSquare, type WeirdState } from '../board';
import { searchWeirdBot } from '../bot/search';
import { analyseWeird } from '../engine';
import { evaluateWeirdPosition, positionFactors } from '../evaluate';
import { advanceWeird, legalMoves } from '../game';
import { setup, withWeather } from '../test-utils';
import { SKILL_INFO } from './skills';
import type { SkillCode } from './types';

const sq = (name: string) => parseSquare(name)!;
const fen = '8/7k/8/8/3Q4/8/8/7K b - - 0 1';
const exposed = setup(fen);
const mobile = setup(fen.replace(' b ', ' w '));
const warn = (state: WeirdState, skill: SkillCode, after = 1, targets = ['d4']) =>
  withWeather(state, { kind: SKILL_INFO[skill].weather, next: after, plan: { skill, at: after, squares: targets.map(sq) } });
const active = (state: WeirdState, skill: SkillCode, left: number, target = 'd4') =>
  withWeather(state, { kind: SKILL_INFO[skill].weather, tiles: [{ skill, left, squares: [sq(target)] }] });
const report = (state: WeirdState) => analyseWeird(state, { mode: 'review', maxNodes: 1, explain: true }).breakdown!;
const risk = (state: WeirdState) => 0 - positionFactors(state).w.weather;

describe('Dự báo thời tiết trên bàn WeirdChess', () => {
  it.each([
    ['wall', 'freeze'], ['chill', 'range'], ['carpet', 'heat'], ['rock', 'stun'],
    ['quake', 'stun'], ['collapse', 'fell'],
  ] as const)('%s tính vào điểm và giải thích theo lượt, không đổi trạng thái gốc', (skill, outcome) => {
    const state = warn(exposed, skill);
    const copy = JSON.stringify(state);
    const summary = report(state);
    expect(summary.threats).toContainEqual(expect.objectContaining({ square: 'd4', color: 'w', outcome }));
    expect(summary.weather[0]).toMatchObject({ skill, timing: { after: 1 }, squares: ['d4'] });
    expect(summary.weather[0].score).toBe(summary.current - evaluateWeirdPosition(exposed, 'w'));
    expect(summary.weather[0].score).toBeLessThan(0);
    expect(summary.current).toBe(-evaluateWeirdPosition(state, 'b'));
    expect(JSON.stringify(state)).toBe(copy);
  });

  it('Tường Băng trên ô trống có thể cắt đường Xe, Băng Lạnh không giảm tầm Mã thường', () => {
    const board = setup('8/7k/8/8/3R4/8/8/7K b - - 0 1');
    expect(risk(warn(board, 'wall', 2, ['d5']))).toBeGreaterThan(risk(warn(board, 'wall', 2, ['d8'])));
    const knight = setup('8/7k/8/8/3N4/8/8/7K b - - 0 1');
    expect(risk(warn(knight, 'chill'))).toBe(0);
    expect(report(active(board, 'wall', 4, 'd5')).weather[0].score).toBeLessThan(0);
  });

  it('cảnh báo ảnh hưởng lựa chọn trước khi kỹ năng phát động ngoài độ sâu tìm kiếm', () => {
    const position = warn(setup('2k5/8/8/8/3Q4/8/8/6NK w - - 0 1'), 'collapse', 2);
    const result = analyseWeird(position, { mode: 'public', maxDepth: 1, explain: true });
    expect(result.best?.from).toBe('d4');
    expect(result.breakdown!.weather[0].score).toBeLessThan(0);
    expect(result.breakdown!.threats[0]).toMatchObject({ square: 'd4', after: 2, canMove: true });
    expect(searchWeirdBot(position, { maxDepth: 1 }).candidates[0].move.from).toBe('d4');
  });

  it('cứu quân sắp rơi thay vì phát triển quân khác trong 15 thế đối chứng', () => {
    for (const target of ['Q', 'R', 'B', 'N']) {
      for (const other of ['Q', 'R', 'B', 'N']) {
        if (target === 'B' && other === 'B') continue; // Hai Tượng cùng màu ô, ván đã hòa.
        const fen = `2k5/8/8/8/3${target}4/8/8/6${other}K w - - 0 1`;
        const position = warn(setup(fen), 'collapse', 2);
        const result = analyseWeird(position, { mode: 'public', maxDepth: 1, maxNodes: 2048 });
        expect(result.best?.from, fen).toBe('d4');
      }
    }
  });

  it('Bash Push đẩy đối thủ vào đúng ô sắp sụp, Shield giảm thiệt hại', () => {
    const push = (shield: boolean) => warn(setup('7k/8/8/4q3/4P3/8/8/7K w - - 0 1',
      { e4: ['bash'], e5: shield ? ['shield'] : [] }), 'collapse', 1, ['e6']);
    const best = { from: 'e4', to: 'e5', via: 'bash' };
    expect(analyseWeird(push(false), { mode: 'hint', maxDepth: 1 }).best).toEqual(best);
    expect(positionFactors(push(false)).w.risk).toBeGreaterThan(positionFactors(push(true)).w.risk);
  });

  it('cảnh báo xa nhẹ hơn, bị choáng hoặc không có lượt thì không kịp thoát', () => {
    const now = warn(mobile, 'collapse');
    expect(risk(warn(mobile, 'collapse', 7))).toBeLessThan(risk(now));
    expect(risk(now)).toBeLessThan(risk(warn(exposed, 'collapse')));
    const held = warn(setup(fen.replace(' b ', ' w '), {}, { d4: { stun: 1 } }), 'collapse');
    expect(risk(held)).toBe(risk(warn(exposed, 'collapse')));
    expect(report(held).threats[0].canMove).toBe(false);
  });

  it('không xem đường đi của Tượng bị ghim là lối thoát, Quick Feet có thể cứu quân', () => {
    const pin = '3r4/7k/8/8/2PB4/8/8/3K4 w - - 0 1';
    const blocked = warn(setup(pin), 'collapse');
    const extra = warn(setup(pin, { d4: ['quick'] }), 'collapse');
    expect(report(blocked).threats[0].canMove).toBe(false);
    expect(report(extra).threats[0].canMove).toBe(true);
    expect(risk(extra)).toBeLessThan(risk(blocked));
    expect(analyseWeird(extra, { mode: 'hint', maxDepth: 1 }).best?.via).toBe('quick');
    expect(searchWeirdBot(extra, { maxDepth: 1 }).candidates[0].move.via).toBe('quick');
  });

  it('không thể di chuyển cả Hậu và Xe nếu sắp sụp cùng lúc', () => {
    const both = setup('8/7k/8/8/3QR3/8/8/7K w - - 0 1');
    const single = risk(warn(both, 'collapse'));
    expect(risk(warn(both, 'collapse', 1, ['d4', 'e4']))).toBe(single + 500);
    expect(analyseWeird(warn(both, 'collapse', 1, ['d4', 'e4']), { mode: 'public', maxDepth: 1 }).best?.from).toBe('d4');
  });

  it('Shield chỉ đỡ tử vong, không chặn đóng băng. Zombie và Pawn Boom không cứu quân rơi hố', () => {
    const shield = setup(fen, { d4: ['shield'] });
    const saved = warn(shield, 'collapse');
    expect(report(saved).threats[0].outcome).toBe('shield');
    expect(risk(saved)).toBeLessThan(risk(warn(exposed, 'collapse')));
    expect(risk(warn(shield, 'wall'))).toBe(risk(warn(exposed, 'wall')));
    expect(risk(warn(setup(fen, { d4: ['boom', 'zombie'] }), 'collapse'))).toBe(900);
  });

  it('không trừ hai lần khi Hậu sắp rơi cũng bị Xe địch đe dọa', () => {
    const attacked = setup('3r4/7k/8/8/3Q4/8/8/7K b - - 0 1');
    expect(positionFactors(attacked).w.risk).toBeLessThan(0);
    expect(positionFactors(warn(attacked, 'collapse')).w).toMatchObject({ weather: -900, risk: 0 });
  });

  it('Đá Lửa chồng Thảm Lửa có thể thiêu quân ngay đầu lượt', () => {
    const board = setup(fen, {}, { d4: { burn: 2 } });
    const combo = withWeather(board, {
      kind: 'lava', tiles: [{ skill: 'carpet', squares: [sq('d4')], left: 4 }],
      pending: { skill: 'rock', at: 1, squares: [sq('d4')] },
    });
    expect(report(combo).threats[0]).toMatchObject({ outcome: 'burned', after: 1, canMove: false });
    expect(risk(combo)).toBe(900);
    expect(risk(warn(board, 'rock'))).toBeLessThan(900);
    const next = advanceWeird(combo, legalMoves(combo)[0], true);
    expect(next.events).toContainEqual({ type: 'burned', piece: 'd4', square: 'd4' });
  });

  it('hố tác động trước khi hết hạn, thảm và động đất tác động sau khi hết hạn', () => {
    expect(risk(active(exposed, 'collapse', 1))).toBe(900);
    for (const skill of ['carpet', 'quake'] as const) {
      expect(risk(active(exposed, skill, 1))).toBe(0);
      expect(risk(active(exposed, skill, 2))).toBeGreaterThan(0);
      expect(risk(active(mobile, skill, 2))).toBe(0);
    }
  });

  it('ô đang có Vua được bốc lại nhưng Vua đã đứng trên Thảm Lửa vẫn có thể chết', () => {
    expect(report(warn(exposed, 'collapse', 1, ['h1'])).threats).toEqual([]);
    const burnt = setup(fen, {}, { h1: { burn: 4 } });
    expect(report(active(burnt, 'carpet', 2, 'h1')).threats[0]).toMatchObject({ square: 'h1', outcome: 'burned', after: 1 });
  });

  it('Force Castle chưa đổi lượt. Xe có thể thoát còn quân khác không được đi thêm', () => {
    const state = warn(setup('4kr2/8/8/8/3B4/8/8/4K2R w K - 0 1', { h1: ['castle'] }), 'collapse', 1, ['d4', 'f1']);
    const next = advanceWeird(state, legalMoves(state).find((move) => move.kind === 'forceCastle')!, true).state;
    expect(next.weather!.ply).toBe(0);
    const threats = report(next).threats;
    expect(threats).toContainEqual(expect.objectContaining({ square: 'f1', canMove: true }));
    expect(threats).toContainEqual(expect.objectContaining({ square: 'd4', canMove: false }));
  });

  it('công khai và gợi ý không đọc lịch ngoài cảnh báo, hạt giống hoặc kỹ năng ẩn của đối thủ', () => {
    const hidden = warn(setup(fen, { d4: ['shield'] }), 'collapse', 9);
    const plain = withWeather(exposed, { kind: 'disaster', rng: 471, next: 12 });
    for (const mode of ['public', 'hint'] as const) {
      const options = { mode, maxDepth: 1, explain: true };
      expect(analyseWeird(hidden, options)).toEqual(analyseWeird(plain, options));
    }
    expect(risk(hidden)).toBe(0);
    expect(report(hidden).weather).toEqual([]);
  });
});
