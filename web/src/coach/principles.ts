import { type Color, replay } from 'shared';

/**
 * Kiểm tra các nguyên tắc khai cuộc cơ bản dựa trên danh sách nước đi SAN hiện tại.
 * Chỉ kích hoạt trong 20 nửa nước đầu (10 nước mỗi bên). Trả về lời khuyên ngắn hoặc null.
 */
export function checkOpeningPrinciples(moves: readonly string[], playerColor: Color): string | null {
  if (moves.length === 0 || moves.length > 20) return null;

  const history = replay(moves).history({ verbose: true });
  const myMoves = history.filter((m) => m.color === playerColor);
  if (myMoves.length < 2) return null;

  const last = myMoves.at(-1)!;

  // 1. Đưa Hậu ra quá sớm (trong 5 nước đầu và không phải nước ăn quân/chiếu)
  if (myMoves.length <= 5 && last.piece === 'q' && !last.captured && !last.san.includes('+')) {
    return 'Nguyên tắc khai cuộc: Tránh đưa Hậu ra quá sớm vì dễ bị quân nhẹ đối thủ đuổi đánh làm mất nhịp phát triển.';
  }

  // 2. Đi cùng một quân nhẹ (Mã/Tượng) từ 2 lần trở lên khi mới đi <= 6 nước (không ăn quân)
  if (myMoves.length <= 6 && (last.piece === 'n' || last.piece === 'b') && !last.captured) {
    const movedBefore = myMoves
      .slice(0, -1)
      .some((m) => m.piece === last.piece && m.to === last.from);
    if (movedBefore) {
      return 'Nguyên tắc khai cuộc: Hạn chế đi lại cùng một quân nhiều lần; hãy ưu tiên phát triển các quân Mã và Tượng còn lại.';
    }
  }

  // 3. Quên nhập thành sau nước thứ 8
  const hasCastled = myMoves.some((m) => m.san === 'O-O' || m.san === 'O-O-O');
  if (myMoves.length >= 8 && !hasCastled) {
    return 'Nguyên tắc khai cuộc: Bạn đã qua nước thứ 8 mà chưa nhập thành. Hãy sớm đưa Vua vào vị trí an toàn!';
  }

  return null;
}
