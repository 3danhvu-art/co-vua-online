import { type Color } from 'shared';
import { accuracy } from '../analysis/judge';
import type { Reviewed } from '../analysis/useAnalysis';

export type PhaseStats = {
  label: string;
  accuracy: number | null;
  movesCount: number;
};

export type CoachRecommendation = {
  title: string;
  reason: string;
  to: '/courses' | '/puzzles';
  ctaLabel: string;
};

export type CoachGameReport = {
  overallAccuracy: number | null;
  phases: {
    opening: PhaseStats;
    middlegame: PhaseStats;
    endgame: PhaseStats;
  };
  blunders: number;
  mistakes: number;
  misses: number;
  recommendation: CoachRecommendation;
};

/**
 * Tổng hợp báo cáo Huấn luyện viên cho `playerColor` sau khi ván kết thúc.
 * Chia giai đoạn theo số nước: Khai cuộc (nước 1–10), Trung cuộc (11–25), Tàn cuộc (26+).
 */
export function buildCoachReport(
  moves: readonly string[],
  reviewed: readonly (Reviewed | undefined)[],
  playerColor: Color,
): CoachGameReport {
  const isMine = (ply: number) => (ply % 2 === 0) === (playerColor === 'w');

  const openingDrops: number[] = [];
  const middleDrops: number[] = [];
  const endgameDrops: number[] = [];
  const allDrops: number[] = [];

  let blunders = 0;
  let mistakes = 0;
  let misses = 0;

  for (let ply = 0; ply < moves.length; ply++) {
    if (!isMine(ply)) continue;
    const rev = reviewed[ply];
    if (!rev) continue;

    allDrops.push(rev.drop);
    if (rev.kind === 'blunder') blunders++;
    else if (rev.kind === 'mistake') mistakes++;
    else if (rev.kind === 'miss') misses++;

    const fullMove = Math.floor(ply / 2) + 1;
    if (fullMove <= 10) openingDrops.push(rev.drop);
    else if (fullMove <= 25) middleDrops.push(rev.drop);
    else endgameDrops.push(rev.drop);
  }

  const openingAcc = accuracy(openingDrops);
  const middleAcc = accuracy(middleDrops);
  const endgameAcc = accuracy(endgameDrops);

  // Chọn khuyến nghị luyện tập phù hợp nhất
  let recommendation: CoachRecommendation;
  if (openingAcc !== null && openingAcc < 70) {
    recommendation = {
      title: 'Củng cố giai đoạn Khai cuộc',
      reason: `Độ chính xác khai cuộc của bạn đạt ${openingAcc}%. Luyện lại các thế khai cuộc và phòng thủ chuẩn sẽ giúp bạn vào trung cuộc vững hơn.`,
      to: '/courses',
      ctaLabel: 'Mở Khóa học Khai cuộc & Phòng thủ',
    };
  } else if (blunders + mistakes + misses >= 2) {
    recommendation = {
      title: 'Rèn phản xạ chiến thuật',
      reason: `Ván này bạn có ${blunders} sai lầm nghiêm trọng, ${mistakes} sai lầm và ${misses} lần bỏ lỡ cơ hội. Giải thêm Puzzle sẽ giúp giảm nhanh lỗi treo quân.`,
      to: '/puzzles',
      ctaLabel: 'Luyện Bài tập Chiến thuật (Puzzle)',
    };
  } else if (endgameAcc !== null && endgameAcc < 75) {
    recommendation = {
      title: 'Nâng cao kỹ thuật Tàn cuộc',
      reason: `Độ chính xác tàn cuộc đạt ${endgameAcc}%. Hãy ôn lại kỹ thuật chiếu hết bằng Xe/Hậu và Đối Vua trong Khóa học.`,
      to: '/courses',
      ctaLabel: 'Ôn Chặng Tàn cuộc',
    };
  } else {
    recommendation = {
      title: 'Phong độ rất ổn định!',
      reason: 'Bạn kiểm soát thế trận khá tốt. Hãy thử thách bản thân với chế độ Chuỗi bất bại (Puzzle Streak) hoặc tăng mức Elo của Bot nhé!',
      to: '/puzzles',
      ctaLabel: 'Thử sức Chuỗi bất bại',
    };
  }

  return {
    overallAccuracy: accuracy(allDrops),
    phases: {
      opening: { label: 'Khai cuộc', accuracy: openingAcc, movesCount: openingDrops.length },
      middlegame: { label: 'Trung cuộc', accuracy: middleAcc, movesCount: middleDrops.length },
      endgame: { label: 'Tàn cuộc', accuracy: endgameAcc, movesCount: endgameDrops.length },
    },
    blunders,
    mistakes,
    misses,
    recommendation,
  };
}
