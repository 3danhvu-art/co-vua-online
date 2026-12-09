import { type CSSProperties, useEffect, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import { needsPromotion, playMove, type Promotion, replay, targetsFrom } from 'shared';
import PromotionPicker from './PromotionPicker';

const SELECTED: CSSProperties = { backgroundColor: 'rgba(255, 213, 74, 0.65)' };
const TARGET: CSSProperties = {
  backgroundImage: 'radial-gradient(circle, rgba(0, 0, 0, 0.3) 22%, transparent 24%)',
};

type Props = {
  moves: readonly string[];
  orientation: 'white' | 'black';
  /** false khi chưa đến lượt hoặc ván đã xong. */
  enabled: boolean;
  /** Chỉ được gọi với nước hợp lệ; next là danh sách nước đi sau đó. */
  onMove: (next: string[], from: string, to: string, promotion?: Promotion) => void;
  /** Mũi tên gợi ý, dùng khi phân tích. */
  arrows?: { startSquare: string; endSquare: string; color: string }[];
};

export default function GameBoard({ moves, orientation, enabled, onMove, arrows }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [pending, setPending] = useState<{ from: string; to: string } | null>(null);

  // Bàn cờ đổi (đối thủ đi, ván mới, hết ván) thì bỏ lựa chọn dở dang.
  useEffect(() => {
    setSelected(null);
    setPending(null);
  }, [moves.length, enabled]);

  const targets = (square: string) => (enabled ? targetsFrom(moves, square) : []);

  /** Thử đi một nước; trả về true nếu nước đi được chấp nhận. */
  function attempt(from: string, to: string, promotion?: Promotion): boolean {
    setSelected(null);
    if (!enabled) return false;
    if (!promotion && needsPromotion(moves, from, to)) {
      setPending({ from, to });
      return false;
    }
    const next = playMove(moves, from, to, promotion);
    if (next) onMove(next, from, to, promotion);
    return next !== null;
  }

  function onSquareClick({ square }: { square: string }) {
    if (selected && targets(selected).includes(square)) attempt(selected, square);
    else setSelected(square !== selected && targets(square).length ? square : null);
  }

  const squareStyles: Record<string, CSSProperties> = {};
  if (selected) {
    squareStyles[selected] = SELECTED;
    for (const square of targets(selected)) squareStyles[square] = TARGET;
  }

  return (
    <div className="board">
      <Chessboard
        options={{
          position: replay(moves).fen(),
          boardOrientation: orientation,
          squareStyles,
          arrows: arrows ?? [],
          onSquareClick,
          onPieceDrop: ({ sourceSquare, targetSquare }) =>
            targetSquare !== null && attempt(sourceSquare, targetSquare),
        }}
      />
      {pending && (
        <PromotionPicker
          onPick={(piece) => {
            attempt(pending.from, pending.to, piece);
            setPending(null);
          }}
          onCancel={() => setPending(null)}
        />
      )}
    </div>
  );
}
