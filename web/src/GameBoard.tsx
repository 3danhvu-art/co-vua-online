import { useLocale } from './i18n/LocaleProvider';
import { coloredPiece, type PieceCode } from './ui/game-data';
import { type CSSProperties, useEffect, useState } from 'react';
import { Chessboard, type ChessboardOptions } from 'react-chessboard';
import { needsPromotion, playMove, type Promotion, replay, targetsFrom } from 'shared';
import type { MoveKind } from './analysis/judge';
import PromotionPicker from './PromotionPicker';

const SELECTED: CSSProperties = { backgroundColor: 'rgba(255, 213, 74, 0.65)' };
const TARGET: CSSProperties = {
  backgroundImage: 'radial-gradient(circle, rgba(0, 0, 0, 0.3) 22%, transparent 24%)',
};

const PIECES: ChessboardOptions['pieces'] = Object.fromEntries(
  ['w', 'b'].flatMap((side) => ['p', 'n', 'b', 'r', 'q', 'k'].map((type) => [
    side + type.toUpperCase(),
    () => <img className="wcc-piece" src={`${import.meta.env.BASE_URL}art/pieces/${side}${type}.png`} alt="" draggable={false} />,
  ])),
);

type Props = {
  moves: readonly string[];
  orientation: 'white' | 'black';
  /** false khi chưa đến lượt hoặc ván đã xong. */
  enabled: boolean;
  /** Chỉ được gọi với nước hợp lệ; next là danh sách nước đi sau đó. */
  onMove: (next: string[], from: string, to: string, promotion?: Promotion) => void;
  /** Mũi tên gợi ý, dùng khi phân tích. */
  arrows?: { startSquare: string; endSquare: string; color: string }[];
  /** Dấu đánh giá nước đi trên từng ô. */
  marks?: Record<string, { text: string; kind: MoveKind }>;
};

export default function GameBoard({ moves, orientation, enabled, onMove, arrows, marks }: Props) {
  const { t } = useLocale();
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

  const chess = replay(moves);
  const lastMove = chess.history({ verbose: true }).at(-1);

  return (
    <div className="board" role="group" aria-label={t('chessboard')}>
      <Chessboard
        options={{
          position: chess.fen(),
          pieces: PIECES,
          boardOrientation: orientation,
          squareStyles,
          arrows: arrows ?? [],
          onSquareClick,
          // Thay cách vẽ ô mặc định nên phải tự áp squareStyles.
          squareRenderer: ({ square, children }) => {
            const piece = chess.get(square as Parameters<typeof chess.get>[0]);
            const label = piece ? coloredPiece((piece.color + piece.type) as PieceCode, t) : undefined;
            const isLast = square === lastMove?.from || square === lastMove?.to;
            const isLight = (square.charCodeAt(0) + square.charCodeAt(1)) % 2 !== 0;
            return (
              <div
                aria-label={[t('classicSquare', square), label, square === selected ? t('selected') : undefined].filter(Boolean).join(', ')}
                className={isLast ? `wcc-last ${isLight ? 'light' : 'dark'}` : undefined}
                style={{ position: 'relative', width: '100%', height: '100%', ...squareStyles[square] }}
              >
                {children}
                {marks?.[square] && <span className={`move-mark k-${marks[square].kind}`}>{marks[square].text}</span>}
              </div>
            );
          },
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
