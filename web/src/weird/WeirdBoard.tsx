import { useLocale } from '../i18n/LocaleProvider';
import { useEffect, useState } from 'react';
import { type MoveInput, type Promotion, weirdNeedsPromotion, type WeirdState, weirdTargets } from 'shared';
import PixelBoard, { type MoveFx } from '../ui/board';
import type { PieceCode } from '../ui/game-data';
import { PromotionDialog, weirdBoardView } from '../ui/weird-play';

export const pieceSrc = (code: PieceCode) => `${import.meta.env.BASE_URL}art/pieces/${code}.png`;

type Props = {
  state: WeirdState;
  orientation: 'white' | 'black';
  enabled: boolean;
  lastMove?: { from: string; to: string } | null;
  fx?: MoveFx | null;
  onMove: (move: MoveInput) => void;
  /** Square of the piece being inspected (selected), or null. */
  onSelect?: (square: string | null) => void;
};

/** Bàn cờ Weird: luật lấy từ bộ luật dùng chung, vẽ bằng bàn pixel (ui/board) có dấu ability trên từng quân. */
export default function WeirdBoard({ state, orientation, enabled, lastMove = null, fx = null, onMove, onSelect }: Props) {
  const { t } = useLocale();
  const [selected, setSelected] = useState<string | null>(null);
  const [pending, setPending] = useState<{ from: string; to: string } | null>(null);

  useEffect(() => {
    setSelected(null);
    setPending(null);
  }, [state, enabled]);
  useEffect(() => onSelect?.(selected), [selected, onSelect]);

  const targets = (square: string) => (enabled ? weirdTargets(state, square) : []);
  const view = weirdBoardView(state.board, t);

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

  function onSquare(square: string) {
    if (selected && targets(selected).includes(square)) attempt(selected, square);
    else if (square === selected) setSelected(null);
    // Any piece can be selected to read its abilities; only the side to move gets targets.
    else setSelected(view.pieces[square] ? square : null);
  }

  const reach = selected ? targets(selected) : [];
  const side = orientation === 'white' ? 'w' : 'b';

  return (
    <>
      <PixelBoard
        pieces={view.pieces}
        abilities={view.abilities}
        tags={view.tags}
        pieceSrc={pieceSrc}
        orientation={side}
        selected={selected}
        targets={reach.filter((sq) => !view.pieces[sq])}
        captures={reach.filter((sq) => view.pieces[sq])}
        lastMove={lastMove}
        fx={fx}
        canDrag={(sq) => targets(sq).length > 0}
        onSquare={onSquare}
        onMove={(from, to) => attempt(from, to)}
        label={t('weirdChessboard')}
      />
      <PromotionDialog
        open={pending !== null}
        side={state.turn}
        pieceSrc={pieceSrc}
        onPick={(piece) => {
          if (pending) attempt(pending.from, pending.to, piece);
          setPending(null);
        }}
        onCancel={() => setPending(null)}
      />
    </>
  );
}
