import { useEffect, useState } from 'react';
import {
  type AbilityCode, type MoveInput, type MoveKind, type Promotion, weirdNeedsPromotion, weirdOptions, type WeirdState, weirdTargets,
} from 'shared';
import PixelBoard, { type MoveFx } from '../ui/board';
import { PixelDialog } from '../ui/components';
import type { PieceCode } from '../ui/game-data';
import { PromotionDialog, weirdBoardView } from '../ui/weird-play';

export const pieceSrc = (code: PieceCode) => `${import.meta.env.BASE_URL}art/pieces/${code}.png`;

type Props = {
  state: WeirdState;
  orientation: 'white' | 'black';
  enabled: boolean;
  /** Đang giữ "Bộ đồ của tôi": hiện thêm ability chưa dùng của bên đang đi. */
  reveal?: boolean;
  lastMove?: { from: string; to: string } | null;
  fx?: MoveFx | null;
  onMove: (move: MoveInput) => void;
  /** Square of the piece being inspected (selected), or null. */
  onSelect?: (square: string | null) => void;
};

/** Nút cho từng kiểu nước khi một ô đến được bằng nhiều cách. */
const KIND_LABEL: Partial<Record<MoveKind, string>> = {
  castle: 'Nhập thành thường',
  forceCastle: 'Force Castle (Xe đi thêm 1 nước)',
  bash: 'Bash Push (đẩy lùi)',
  boost: 'Đi nâng cao',
  double: 'Đi thường',
  enpassant: 'Ăn qua đường',
  quick: 'Quick Feet',
  jump: 'Jump',
};

/** Nhãn góc ô: buff, giảm tầm, Zombie (đều là thông tin đã lộ). */
function tagsOf(state: WeirdState) {
  const tags: Record<string, { text: string; label: string }> = {};
  state.board.forEach((p, i) => {
    if (!p) return;
    const parts: { text: string; label: string }[] = [];
    if (p.type === 'z') parts.push({ text: 'Z', label: p.wait > 0 ? 'Zombie, chờ 1 lượt' : 'Zombie' });
    if (p.boost > 0) parts.push({ text: '+1', label: `được +1 tầm, còn ${p.boost} lượt` });
    if (p.fear > 0) parts.push({ text: `−${p.fear}`, label: `bị giảm tầm, còn ${p.fear} nước` });
    if (parts.length) {
      tags['abcdefgh'[i % 8] + (Math.floor(i / 8) + 1)] = {
        text: parts.map((t) => t.text).join(' '),
        label: parts.map((t) => t.label).join(', '),
      };
    }
  });
  return tags;
}

/**
 * Bàn cờ Weird: luật lấy từ bộ luật dùng chung, vẽ bằng bàn pixel (ui/board).
 * Chỉ hiện ability đã lộ; ability chưa lộ của bên đang đi chỉ hiện khi `reveal`.
 */
export default function WeirdBoard({ state, orientation, enabled, reveal = false, lastMove = null, fx = null, onMove, onSelect }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [pending, setPending] = useState<{ from: string; to: string; via?: MoveKind } | null>(null);
  const [choice, setChoice] = useState<{ from: string; to: string; kinds: MoveKind[] } | null>(null);

  useEffect(() => {
    setSelected(null);
    setPending(null);
    setChoice(null);
  }, [state, enabled]);
  useEffect(() => onSelect?.(selected), [selected, onSelect]);

  const targets = (square: string) => (enabled ? weirdTargets(state, square) : []);
  const view = weirdBoardView(state.board, (i): readonly AbilityCode[] => {
    const p = state.board[i];
    if (!p) return [];
    if (!reveal || p.color !== state.turn) return p.shown;
    return [...p.shown, ...p.abilities.filter((a) => !p.spent.includes(a) && !p.shown.includes(a))];
  });

  function attempt(from: string, to: string, promotion?: Promotion, via?: MoveKind): boolean {
    setSelected(null);
    if (!enabled || !targets(from).some((t) => t.to === to)) return false;
    if (!via) {
      const kinds = weirdOptions(state, from, to);
      if (kinds.length > 1) {
        setChoice({ from, to, kinds });
        return false;
      }
    }
    if (!promotion && weirdNeedsPromotion(state, from, to)) {
      setPending({ from, to, via });
      return false;
    }
    onMove({ from, to, ...(promotion ? { promotion } : {}), ...(via ? { via } : {}) });
    return true;
  }

  function onSquare(square: string) {
    if (selected && targets(selected).some((t) => t.to === square)) attempt(selected, square);
    else if (square === selected) setSelected(null);
    // Any piece can be selected to inspect it; only the side to move gets targets.
    else setSelected(view.pieces[square] ? square : null);
  }

  const reach = selected ? targets(selected) : [];
  const side = orientation === 'white' ? 'w' : 'b';
  const captureAt = (sq: string) => view.pieces[sq] !== undefined && view.pieces[sq]![0] !== state.turn;

  return (
    <>
      <PixelBoard
        pieces={view.pieces}
        abilities={view.abilities}
        tags={tagsOf(state)}
        pieceSrc={pieceSrc}
        orientation={side}
        selected={selected}
        targets={reach.filter((t) => !t.ability && !view.pieces[t.to]).map((t) => t.to)}
        captures={reach.filter((t) => !t.ability && view.pieces[t.to]).map((t) => t.to)}
        abilityTargets={reach.filter((t) => t.ability).map((t) => t.to)}
        lastMove={lastMove}
        fx={fx}
        canDrag={(sq) => targets(sq).length > 0}
        onSquare={onSquare}
        onMove={(from, to) => attempt(from, to)}
        label="Bàn cờ Weird"
      />
      <PixelDialog
        open={choice !== null}
        title="Chọn cách đi"
        onClose={() => setChoice(null)}
        actions={<button className="wc-btn ghost" onClick={() => setChoice(null)}>Huỷ</button>}
      >
        <div className="wcw-options">
          {choice?.kinds.map((kind, i) => (
            <button
              key={kind}
              className="wc-btn"
              onClick={() => {
                const { from, to } = choice;
                setChoice(null);
                attempt(from, to, undefined, kind);
              }}
              {...(i === 0 ? { 'data-autofocus': true } : {})}
            >
              {kind === 'normal' ? (captureAt(choice.to) ? 'Ăn' : 'Đi thường') : KIND_LABEL[kind] ?? kind}
            </button>
          ))}
        </div>
      </PixelDialog>
      <PromotionDialog
        open={pending !== null}
        side={state.turn}
        pieceSrc={pieceSrc}
        onPick={(piece) => {
          if (pending) attempt(pending.from, pending.to, piece, pending.via);
          setPending(null);
        }}
        onCancel={() => setPending(null)}
      />
    </>
  );
}
