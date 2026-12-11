import { describe, expect, it } from 'vitest';
import { getStatus, replay } from 'shared';
import { ENDGAME_DRILLS } from './endgameDrills';

describe('ENDGAME_DRILLS dataset integrity', () => {
  it('mọi bài thực chiến tàn cuộc đều có ID duy nhất, FEN hợp lệ và chưa kết thúc sẵn', () => {
    expect(ENDGAME_DRILLS.length).toBeGreaterThanOrEqual(6);
    const ids = new Set(ENDGAME_DRILLS.map((d) => d.id));
    expect(ids.size).toBe(ENDGAME_DRILLS.length);

    for (const drill of ENDGAME_DRILLS) {
      const chess = replay([], drill.fen);
      expect(chess.moves().length, `${drill.id} phải có nước đi hợp lệ`).toBeGreaterThan(0);
      expect(getStatus([], drill.fen).over, `${drill.id} không được kết thúc sẵn`).toBe(false);
    }
  });

  it('xây cầu sau khi Vua Đen tránh và bắt Xe khi Đen chắn đường chiếu', () => {
    const lucena = ENDGAME_DRILLS.find((drill) => drill.id === 'drill-lucena')!;
    expect(replay(['Rd1+', 'Ke7', 'Rd4'], lucena.fen).get('d4')).toMatchObject({ type: 'r', color: 'w' });
    expect(replay(['Rd1+', 'Rd2', 'Rxd2+'], lucena.fen).get('d2')).toMatchObject({ type: 'r', color: 'w' });
  });

  it('giữ Xe để chiếu sau 2.e6 và tránh nước Ra1 làm mất Xe', () => {
    const philidor = ENDGAME_DRILLS.find((drill) => drill.id === 'drill-philidor')!;
    expect(replay(['Ra6', 'e6', 'Ra5+'], philidor.fen).isCheck()).toBe(true);
    expect(replay(['Ra6', 'e6', 'Ra1', 'Rxa1'], philidor.fen).get('a1')).toMatchObject({
      type: 'r',
      color: 'w',
    });
  });
});
