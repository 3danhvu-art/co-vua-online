import { type Translate, vietnamese } from '../i18n/locale';
import { type Color, replay } from 'shared';

/**
 * Kiểm tra các nguyên tắc khai cuộc cơ bản dựa trên danh sách nước đi SAN hiện tại.
 * Chỉ kích hoạt trong 20 nửa nước đầu (10 nước mỗi bên). Trả về lời khuyên ngắn hoặc null.
 */
export function checkOpeningPrinciples(moves: readonly string[], playerColor: Color, t: Translate = vietnamese): string | null {
  if (moves.length === 0 || moves.length > 20) return null;

  const board = replay(moves);
  const history = board.history({ verbose: true });
  const myMoves = history.filter((m) => m.color === playerColor);
  if (myMoves.length < 2) return null;

  const last = myMoves.at(-1)!;

  // 1. Đưa Hậu ra quá sớm (trong 5 nước đầu và không phải nước ăn quân/chiếu)
  if (myMoves.length <= 5 && last.piece === 'q' && !last.captured && !last.san.includes('+')) {
    return t('principles.openingPrincipleDevelopingTheQueen');
  }

  // 2. Đi cùng một quân nhẹ (Mã/Tượng) từ 2 lần trở lên khi mới đi <= 6 nước (không ăn quân)
  if (myMoves.length <= 6 && (last.piece === 'n' || last.piece === 'b') && !last.captured) {
    const movedBefore = myMoves
      .slice(0, -1)
      .some((m) => m.piece === last.piece && m.to === last.from);
    if (movedBefore) {
      return t('principles.openingPrincipleDevelopTheRest');
    }
  }

  // 3. Nhắc nhập thành khi đến nước thứ 8 và vẫn còn Hậu trên bàn.
  const hasCastled = myMoves.some((m) => m.isKingsideCastle() || m.isQueensideCastle());
  if (myMoves.length >= 8 && !hasCastled && board.board().some((rank) => rank.some((piece) => piece?.type === 'q'))) {
    return t('principles.openingPrincipleItSPast');
  }

  return null;
}
