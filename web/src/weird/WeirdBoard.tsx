import { useEffect, useState } from 'react';
import {
  type AbilityCode, type MoveInput, type MoveKind, type Promotion, weirdNeedsPromotion, weirdOptions, type WeirdState, weirdTargets,
} from 'shared';
import type { Translate } from '../i18n/locale';
import { useLocale } from '../i18n/LocaleProvider';
import type { MessageKey } from '../i18n/messages/vi';
import PromotionPicker from '../PromotionPicker';
import PixelBoard, { type MoveFx } from '../ui/board';
import type { Outcome } from '../ui/board-fx';
import { PixelDialog } from '../ui/components';
import { useSkin } from '../ui/SkinProvider';
import { weirdBoardView } from '../ui/weird-play';

type Props = {
  state: WeirdState;
  orientation: 'white' | 'black';
  enabled: boolean;
  /** Đang giữ "Bộ đồ của tôi": hiện thêm ability chưa dùng của bên đang đi. */
  reveal?: boolean;
  lastMove?: { from: string; to: string } | null;
  fx?: MoveFx | null;
  /** Game result for the side at the bottom of the board. */
  result?: Outcome;
  onMove: (move: MoveInput) => void;
  /** Square of the piece being inspected (selected), or null. */
  onSelect?: (square: string | null) => void;
};

/** Nút cho từng kiểu nước khi một ô đến được bằng nhiều cách. */
const KIND_LABEL: Partial<Record<MoveKind, MessageKey>> = {
  castle: 'weirdBoard.kindCastle',
  forceCastle: 'weirdBoard.kindForceCastle',
  bash: 'weirdBoard.kindBash',
  boost: 'weirdBoard.kindBoost',
  double: 'weirdBoard.kindNormal',
  enpassant: 'weirdBoard.kindEnPassant',
};
/** Kiểu nước mang tên ability: giữ nguyên tên riêng. */
const KIND_NAME: Partial<Record<MoveKind, string>> = { quick: 'Quick Feet', jump: 'Jump' };

/** Nhãn góc ô: buff, giảm tầm, Zombie (đều là thông tin đã lộ). */
function tagsOf(state: WeirdState, t: Translate) {
  const tags: Record<string, { text: string; label: string }> = {};
  state.board.forEach((p, i) => {
    if (!p) return;
    const parts: { text: string; label: string }[] = [];
    if (p.type === 'z') parts.push({ text: 'Z', label: p.wait > 0 ? t('weirdBoard.zombieWaiting') : 'Zombie' });
    if (p.boost > 0) parts.push({ text: '+1', label: t('weirdBoard.boostTag', p.boost) });
    if (p.fear > 0) parts.push({ text: `−${p.fear}`, label: t('weirdBoard.fearTag', p.fear) });
    if (parts.length) {
      tags['abcdefgh'[i % 8] + (Math.floor(i / 8) + 1)] = {
        text: parts.map((part) => part.text).join(' '),
        label: parts.map((part) => part.label).join(', '),
      };
    }
  });
  return tags;
}

/**
 * Bàn cờ Weird: luật lấy từ bộ luật dùng chung, vẽ bằng bàn pixel (ui/board).
 * Chỉ hiện ability đã lộ; ability chưa lộ của bên đang đi chỉ hiện khi `reveal`.
 */
export default function WeirdBoard({ state, orientation, enabled, reveal = false, lastMove = null, fx = null, result, onMove, onSelect }: Props) {
  const { t } = useLocale();
  const { pieceSrc } = useSkin();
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
    if (!enabled || !targets(from).some((target) => target.to === to)) return false;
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
    if (selected && targets(selected).some((target) => target.to === square)) attempt(selected, square);
    else if (square === selected) setSelected(null);
    // Any piece can be selected to inspect it; only the side to move gets targets.
    else setSelected(view.pieces[square] ? square : null);
  }

  const reach = selected ? targets(selected) : [];
  const side = orientation === 'white' ? 'w' : 'b';
  const captureAt = (sq: string) => view.pieces[sq] !== undefined && view.pieces[sq]![0] !== state.turn;
  const kindLabel = (kind: MoveKind, to: string) => {
    if (kind === 'normal') return t(captureAt(to) ? 'weirdBoard.kindCapture' : 'weirdBoard.kindNormal');
    const key = KIND_LABEL[kind];
    return key ? t(key) : KIND_NAME[kind] ?? kind;
  };

  return (
    <>
      <PixelBoard
        pieces={view.pieces}
        abilities={view.abilities}
        tags={tagsOf(state, t)}
        pieceSrc={pieceSrc}
        orientation={side}
        selected={selected}
        targets={reach.filter((target) => !target.ability && !view.pieces[target.to]).map((target) => target.to)}
        captures={reach.filter((target) => !target.ability && view.pieces[target.to]).map((target) => target.to)}
        abilityTargets={reach.filter((target) => target.ability).map((target) => target.to)}
        lastMove={lastMove}
        fx={fx}
        result={result}
        canDrag={(sq) => targets(sq).length > 0}
        onSquare={onSquare}
        onMove={(from, to) => attempt(from, to)}
        label={t('weirdChessboard')}
      />
      <PixelDialog
        open={choice !== null}
        title={t('weirdBoard.chooseMove')}
        onClose={() => setChoice(null)}
        actions={<button className="wc-btn ghost" onClick={() => setChoice(null)}>{t('cancel')}</button>}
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
              {kindLabel(kind, choice.to)}
            </button>
          ))}
        </div>
      </PixelDialog>
      <PromotionPicker
        side={state.turn}
        to={pending?.to}
        onPick={(piece) => {
          if (pending) attempt(pending.from, pending.to, piece, pending.via);
          setPending(null);
        }}
        onCancel={() => setPending(null)}
      />
    </>
  );
}
