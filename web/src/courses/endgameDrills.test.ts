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
});
