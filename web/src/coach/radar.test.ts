import { describe, expect, it } from 'vitest';
import type { Reviewed } from '../analysis/useAnalysis';
import { checkOpeningPrinciples } from './principles';
import { detectThreats } from './radar';
import { buildCoachReport } from './report';

const rev = (kind: Reviewed['kind'], drop: number): Reviewed => ({
  kind,
  drop,
  main: '',
  dialogue: '',
  better: null,
  betterLan: null,
  betterLine: [],
});

describe('detectThreats', () => {
  it('cảnh báo ngay khi Vua đang bị chiếu', () => {
    const fen = '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1';
    const alert = detectThreats(fen, 'w');
    expect(alert?.severity).toBe('high');
    expect(alert?.title).toContain('chiếu');
  });

  it('phát hiện quân giá trị bị treo không có bảo vệ', () => {
    // Hậu Trắng ở d4 bị Xe Đen ở d8 tấn công và không có ai bảo vệ
    const fen = '3r2k1/8/8/8/3Q4/8/8/6K1 w - - 0 1';
    const alert = detectThreats(fen, 'w');
    expect(alert?.severity).toBe('high');
    expect(alert?.squares).toContain('d4');
  });

  it('trả về null khi thế cờ an toàn', () => {
    const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    expect(detectThreats(startFen, 'w')).toBeNull();
  });

  it('không cộng đòn bắt của Mã bị ghim vào chuỗi đổi quân', () => {
    const fen = '4k3/4nq2/8/5R2/6P1/8/8/K3R3 w - - 0 1';
    expect(detectThreats(fen, 'w')?.squares ?? []).not.toContain('f5');
  });
});

describe('checkOpeningPrinciples', () => {
  it('nhắc khi đưa Hậu ra quá sớm không ăn quân', () => {
    const tip = checkOpeningPrinciples(['e4', 'e5', 'Qh5'], 'w');
    expect(tip).toContain('Hậu');
  });

  it('nhắc khi đi lại cùng một quân nhẹ nhiều lần trong khai cuộc', () => {
    const tip = checkOpeningPrinciples(['e4', 'e5', 'Nf3', 'Nc6', 'Ng5'], 'w');
    expect(tip).toContain('đi lại cùng một quân');
  });

  it('trả về null khi phát triển quân chuẩn mực', () => {
    expect(checkOpeningPrinciples(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'], 'w')).toBeNull();
  });

  it('không nhắc nhập thành khi Hậu hai bên đã đổi', () => {
    const moves = ['d4', 'd5', 'c4', 'dxc4', 'e3', 'e5', 'dxe5', 'Qxd1+', 'Kxd1', 'Nc6', 'Nf3', 'Bg4', 'h3', 'Bxf3+', 'gxf3'];
    expect(checkOpeningPrinciples(moves, 'w')).toBeNull();
  });
});

describe('buildCoachReport', () => {
  it('đếm nước theo sách nhưng không bịa độ chính xác khi chưa chấm', () => {
    const moves = ['e4', 'e5'];
    const reviewed = moves.map(() => rev('book', 0));
    const evals = [undefined, undefined, { score: { cp: 20 }, best: null, lines: [] }];
    for (const options of [{}, { evals }]) {
      const report = buildCoachReport(moves, reviewed, 'w', undefined, options);
      expect(report.overallAccuracy).toBeNull();
      expect(report.phases.opening).toMatchObject({ movesCount: 1, accuracy: null });
    }
  });

  it('chỉ tính điểm của bên đầu tiên rời sách', () => {
    const evals = [undefined, 0, 300].map((cp) => cp === undefined ? undefined : { score: { cp }, best: null, lines: [] });
    const moves = ['e4', 'a6'];
    const reviewed = [rev('book', 0), rev('blunder', 25)];
    expect(buildCoachReport(moves, reviewed, 'w', undefined, { evals }).overallAccuracy).toBeNull();
    const report = buildCoachReport(moves, reviewed, 'b', undefined, { evals });
    expect(report.overallAccuracy).toBeLessThan(100);
    expect(report.phases.opening.accuracy).toBe(report.overallAccuracy);
  });

  it('chia 3 giai đoạn và gợi ý đúng hướng luyện tập khi khai cuộc yếu', () => {
    const moves = ['e4', 'e5', 'Qh5', 'Nc6'];
    const reviewed = [rev('best', 0), rev('best', 0), rev('blunder', 35), rev('best', 0)];
    const report = buildCoachReport(moves, reviewed, 'w');
    expect(report.phases.opening.movesCount).toBe(2);
    expect(report.blunders).toBe(1);
    expect(report.recommendation.to).toBe('/courses');
  });

  it('gợi ý Puzzle khi mắc nhiều sai lầm trong ván', () => {
    const moves = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'd3', 'Nf6', 'O-O', 'O-O', 'Nc3', 'd6', 'Bg5', 'h6', 'Bh4', 'g5', 'Bg3', 'Bg4', 'h3', 'Bh5', 'Nd5', 'Nd4', 'Qd2', 'Nxf3'];
    const reviewed = moves.map((_, i) => (i === 20 || i === 22 ? rev('blunder', 30) : rev('best', 0)));
    const report = buildCoachReport(moves, reviewed, 'w');
    expect(report.blunders).toBe(2);
    expect(report.recommendation.to).toBe('/puzzles');
  });

  it('tính cả báo cáo và giai đoạn theo nước đã chấm kể cả khi điểm thế cờ thay đổi', () => {
    const fen = '4k2r/8/8/8/8/8/8/R3K3 b - - 0 1';
    const evals = [0, 130].map((cp) => ({ score: { cp }, best: null, lines: [] }));
    const report = buildCoachReport(['Rh7'], [rev('best', 0)], 'b', undefined, { fen, evals });
    expect(report.overallAccuracy).toBe(100);
    expect(report.phases.endgame.accuracy).toBe(100);
  });

  it('tính phía đi trước và giai đoạn từ FEN', () => {
    const fen = '4k2r/8/8/8/8/8/8/R3K3 b - - 0 1';
    const report = buildCoachReport(['Rh7'], [rev('blunder', 40)], 'b', undefined, { fen });
    expect(report.blunders).toBe(1);
    expect(report.phases.opening.movesCount).toBe(0);
    expect(report.phases.endgame.movesCount).toBe(1);
  });
});
