import { type CSSProperties, useEffect, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import { type MoveInput, parseSquare, type Promotion, weirdNeedsPromotion, type WeirdState, weirdTargets } from 'shared';
import PromotionPicker from '../PromotionPicker';
import { AbilityBadges } from '../ui/weird';

const SELECTED: CSSProperties = { backgroundColor: 'rgba(255, 213, 74, 0.65)' };
const TARGET: CSSProperties = {
  backgroundImage: 'radial-gradient(circle, rgba(0, 0, 0, 0.3) 22%, transparent 24%)',
};

type Props = {
  state: WeirdState;
  orientation: 'white' | 'black';
  enabled: boolean;
  onMove: (move: MoveInput) => void;
};

/** Bàn cờ Weird: luật lấy từ bộ luật dùng chung, có dấu ability trên từng quân. */
export default function WeirdBoard({ state, orientation, enabled, onMove }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [pending, setPending] = useState<{ from: string; to: string } | null>(null);

  useEffect(() => {
    setSelected(null);
    setPending(null);
  }, [state, enabled]);

  const targets = (square: string) => (enabled ? weirdTargets(state, square) : []);

  function attempt(from: string, to: string, promotion?: Promotion): boolean {
    setSelected(null);
    if (!enabled || !targets(from).includes(to)) return false;
    if (!promotion && weirdNeedsPromotion(state, from, to)) {
      setPending({ from, to });
      return false;
    }
    onMove({ from, to, promotion });
    return true;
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

  const position = Object.fromEntries(
    state.board.flatMap((p, i) => (p ? [[squareName(i), { pieceType: p.color + p.type.toUpperCase() }]] : [])),
  );

  return (
    <div className="board">
      <Chessboard
        options={{
          position,
          boardOrientation: orientation,
          squareStyles,
          onSquareClick,
          onPieceDrop: ({ sourceSquare, targetSquare }) => targetSquare !== null && attempt(sourceSquare, targetSquare),
          // Thay cách vẽ ô mặc định nên phải tự áp squareStyles.
          squareRenderer: ({ square, children }) => {
            const piece = state.board[parseSquare(square)!];
            const abilities = piece?.abilities.filter((a) => a !== 'block' || !piece.blockUsed) ?? [];
            return (
              <div style={{ position: 'relative', width: '100%', height: '100%', ...squareStyles[square] }}>
                {children}
                {piece && <AbilityBadges abilities={abilities} side={piece.color} />}
                {piece && piece.slowed > 0 && (
                  <span className="wd-slowed" title={`Bị Làm chậm thêm ${piece.slowed} lần đi`}>⏳{piece.slowed}</span>
                )}
              </div>
            );
          },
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

const squareName = (i: number) => String.fromCharCode(97 + (i % 8)) + (Math.floor(i / 8) + 1);
