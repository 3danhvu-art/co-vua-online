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
});

describe('buildCoachReport', () => {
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
});
