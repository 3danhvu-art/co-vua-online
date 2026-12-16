/** Tỷ lệ hình học của thanh, không thay đổi điểm cp hoặc cách chấm nước.
 * Chỉ hiệu chỉnh bàn công khai có thẻ. Xem shared/training/selfplay/phase53. */
export function weirdMeterShare(whiteCp: number, publicCards: boolean) {
  const scale = publicCards ? 1200 : 350;
  return Math.round(50 + 47 * Math.tanh(whiteCp / scale));
}
