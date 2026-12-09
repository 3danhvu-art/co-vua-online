import { describe, expect, it } from 'vitest';
import { PRESETS, presetFor } from './loadout';
import { playWeird, replayWeird, viewMoves, weirdOptions, weirdStatus, weirdTargets, legalMoves } from './game';
import { nameOf } from './board';
import { setup } from './test-utils';

describe('API cho giao diện', () => {
  it('weirdTargets đánh dấu ô chỉ đến được bằng Jump', () => {
    const state = setup('4k3/8/8/8/8/8/P7/R3K3 w - - 0 1', { a1: ['jump'] });
    const targets = weirdTargets(state, 'a1');
    expect(targets.find((t) => t.to === 'a3')).toEqual({ to: 'a3', ability: true });
    expect(targets.find((t) => t.to === 'b1')).toEqual({ to: 'b1', ability: false });
  });

  it('Jump ẩn của Đen không hiện khi đến lượt Trắng', () => {
    const state = setup('r3k3/p7/8/8/8/8/8/R3K3 w - - 0 1', { a8: ['jump'] });
    expect(weirdTargets(state, 'a8')).toEqual([]);
    expect(weirdTargets(state, 'a1').every((t) => !t.ability)).toBe(true);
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
