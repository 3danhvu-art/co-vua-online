import { describe, expect, it } from 'vitest';
import { PRESETS, presetFor } from './loadout';
import { playWeird, replayWeird, viewMoves, weirdNeedsPromotion, weirdOptions, weirdStatus, weirdTargets, legalMoves } from './game';
import { nameOf } from './board';
import { setup } from './test-utils';

describe('API cho giao diện', () => {
  it('weirdTargets đánh dấu ô chỉ đến được bằng Jump', () => {
    const state = setup('4k3/8/8/8/8/8/P7/R3K3 w - - 0 1', { a1: ['jump'] });
    const targets = weirdTargets(state, 'a1');
    expect(targets.find((t) => t.to === 'a3')).toEqual({ to: 'a3', ability: true });
    expect(targets.find((t) => t.to === 'b1')).toEqual({ to: 'b1', ability: false });
  });

  it('ability ẩn của Đen không đổi những gì Trắng thấy', () => {
    // Đen: Xe a8 (Shield ẩn), Mã g8 (Boom ẩn), Xe h7 (Quick + Jump ẩn).
    const fen = 'r5nk/7r/8/8/8/8/8/R3K2R w - - 0 1';
    const hidden = setup(fen, { a8: ['shield'], g8: ['boom'], h7: ['quick', 'jump'] });
    const plain = setup(fen);
    for (const from of ['a1', 'e1', 'h1']) {
      expect(weirdTargets(hidden, from)).toEqual(weirdTargets(plain, from));
      for (const { to } of weirdTargets(hidden, from)) {
        expect(weirdOptions(hidden, from, to)).toEqual(weirdOptions(plain, from, to));
      }
    }
    expect(weirdTargets(hidden, 'a1').some((t) => t.to === 'a8')).toBe(true);
  });

  it('Tốt phong cấp: cần chọn quân, chỉ một kiểu nước', () => {
    const state = setup('7k/P7/8/8/8/8/8/4K3 w - - 0 1');
    expect(weirdNeedsPromotion(state, 'a7', 'a8')).toBe(true);
    expect(weirdOptions(state, 'a7', 'a8')).toEqual(['normal']);
  });

  it('weirdOptions: Tốt có Bash ăn chéo cho normal và bash', () => {
    const state = setup('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', { e4: ['bash'] });
    expect(weirdOptions(state, 'e4', 'd5')).toEqual(['normal', 'bash']);
  });

  it('weirdOptions gộp normal và quick cùng đích', () => {
    const state = setup('4k3/8/8/8/8/8/8/R3K3 w - - 0 1', { a1: ['quick'] });
    expect(weirdOptions(state, 'a1', 'a2')).toEqual(['normal']);
  });

  it('ván ngẫu nhiên trên mọi cặp preset không ném lỗi và không treo', () => {
    let seed = 11;
    const random = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (const a of PRESETS) {
      for (const b of PRESETS) {
        const loadouts = { w: presetFor('w', a), b: presetFor('b', b) };
        let state = replayWeird(loadouts, []).state;
        for (let ply = 0; ply < 20; ply++) {
          if (weirdStatus(state).over) break;
          const options = [...viewMoves(state)];
          let played = null;
          while (options.length && !played) {
            const m = options.splice(Math.floor(random() * options.length), 1)[0];
            const r = playWeird(state, { from: nameOf(m.from), to: nameOf(m.to), promotion: m.promotion, via: m.kind });
            if (r && r !== 'forbidden') played = r;
          }
          expect(played).not.toBeNull();
          state = played!.state;
          if (!weirdStatus(state).over) expect(legalMoves(state).length).toBeGreaterThan(0);
        }
      }
    }
  });
});
