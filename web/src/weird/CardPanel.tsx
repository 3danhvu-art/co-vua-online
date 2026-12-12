/** Bài trong ván Weird (spec thẻ bài mục 6): tay bài, năng lượng, hàng chờ đổi, bài đối thủ; chọn lá và mục tiêu. */
import { useEffect, useMemo, useState } from 'react';
import {
  type CardBlock, cardBlocked, type CardCode, type CardInput, cardTargets, type Color, MAX_PLAYED, type SwapInput, type WeirdState,
} from 'shared';
import type { Translate } from '../i18n/locale';
import { useLocale } from '../i18n/LocaleProvider';
import { PixelDialog } from '../ui/components';
import { CARD, cardArt } from '../ui/game-data';
import { type CardArt, CardHand, EnergyBar, OpponentCards } from '../ui/weird';

/** Hình lá có sẵn (chỉ lá hợp hình cũ); lá khác dùng khung chữ. */
const ART: CardArt = Object.fromEntries(
  ([...Object.keys(CARD), 'back'] as (CardCode | 'back')[]).flatMap((code) => {
    const src = cardArt(code);
    return src ? [[code, src]] : [];
  }),
);

/** Chữ ngắn cho lý do lá không đánh được. */
export const blockText = (block: CardBlock, t: Translate) => t(`cards.block.${block}` as const);

/** Đang chọn mục tiêu cho một lá: mọi bộ mục tiêu hợp lệ và các ô đã bấm. */
export type CardMode = { card: CardCode; targets: readonly (readonly string[])[]; picked: readonly string[] };

/** Ô bấm được ở bước kế tiếp: phần tử thứ picked.length của các bộ mục tiêu khớp phần đã bấm. */
export function nextSquares({ targets, picked }: Pick<CardMode, 'targets' | 'picked'>): string[] {
  const out = new Set<string>();
  for (const set of targets) {
    if (set.length > picked.length && picked.every((sq, i) => set[i] === sq)) out.add(set[picked.length]);
  }
  return [...out];
}

/**
 * Chọn lá và mục tiêu cho bên đang đi; act nhận hành động hoàn chỉnh.
 * Lá không mục tiêu (Tiếp Tế, Sương Mù, Lượt Ma) đánh ngay khi bấm; bấm lại lá hoặc Esc để huỷ.
 */
export function useCardPlay(state: WeirdState, act: (action: CardInput) => void) {
  const [selected, setSelected] = useState<number | null>(null);
  const [picked, setPicked] = useState<readonly string[]>([]);
  useEffect(() => {
    setSelected(null);
    setPicked([]);
  }, [state]);

  const card = selected !== null ? (state.cards?.[state.turn].hand[selected] ?? null) : null;
  const targets = useMemo(() => (card ? cardTargets(state, card) : []), [state, card]);
  const mode: CardMode | null = card ? { card, targets, picked } : null;

  function cancel() {
    setSelected(null);
    setPicked([]);
  }

  useEffect(() => {
    if (selected === null) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && cancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  function select(hand: number | null) {
    if (hand === null || hand === selected) return cancel();
    const code = state.cards?.[state.turn].hand[hand];
    if (!code) return;
    const sets = cardTargets(state, code);
    if (sets.length === 1 && sets[0].length === 0) {
      cancel();
      act({ card: code, hand });
      return;
    }
    setSelected(hand);
    setPicked([]);
  }

  function pick(square: string, piece?: CardInput['piece']) {
    if (!card || selected === null) return;
    const next = [...picked, square];
    const matching = targets.filter((set) => next.every((sq, i) => set[i] === sq));
    if (!matching.length) return;
    if (matching.some((set) => set.length === next.length)) {
      cancel();
      act({ card, hand: selected, targets: next, ...(piece ? { piece } : {}) });
    } else setPicked(next);
  }

  return { selected, select, mode, pick, cancel };
}

type Props = {
  /** Trạng thái thật của ván. */
  state: WeirdState;
  /** Góc nhìn: tay bài của bên này. */
  side: Color;
  selected: number | null;
  onSelect(hand: number | null): void;
  onSwap(input: SwapInput): void;
  disabled: boolean;
};

/** Tay bài (tối đa 5) + năng lượng x/3, bộ còn N, đã đánh x/10, hàng chờ đổi, bài đối thủ (số lá, danh sách 20 lá). */
export default function CardPanel({ state, side, selected, onSelect, onSwap, disabled }: Props) {
  const { t } = useLocale();
  const [swapping, setSwapping] = useState(false);
  const cards = state.cards;
  if (!cards) return null;
  const mine = cards[side];
  const enemy: Color = side === 'w' ? 'b' : 'w';
  const myTurn = state.turn === side;
  const reasons = mine.hand.map((code) => {
    const block = myTurn ? cardBlocked(state, code) : 'notYourTurn';
    return block ? blockText(block, t) : null;
  });
  const canSwap = myTurn && !disabled && mine.queue.length > 0;

  function swap(input: SwapInput) {
    setSwapping(false);
    onSwap(input);
  }

  return (
    <section className="wcw-cards" aria-label={t('spellCards')}>
      <EnergyBar points={mine.energy / 2} />
      <p className="wcw-card-counts">
        <span>{t('cards.deckLeft', mine.deck.length)}</span>
        <span>{t('cards.played', mine.played, MAX_PLAYED)}</span>
      </p>
      <CardHand cards={mine.hand} art={ART} selected={selected} disabled={disabled} reasons={reasons} onPick={(i) => onSelect(selected === i ? null : i)} />
      {mine.queue.length > 0 && (
        <button className="wc-btn" disabled={!canSwap} onClick={() => setSwapping(true)}>
          {t('cards.queue', mine.queue.length)}
        </button>
      )}
      <OpponentCards count={cards[enemy].hand.length} deck={cards.lists[enemy]} art={ART} />
      <p className="wcw-card-counts">{t('cards.opponentDeckLeft', cards[enemy].deck.length)}</p>
      <PixelDialog
        open={swapping && canSwap}
        title={t('cards.swapTitle')}
        onClose={() => setSwapping(false)}
        actions={<button className="wc-btn ghost" onClick={() => setSwapping(false)}>{t('cancel')}</button>}
      >
        {mine.queue.length > 0 && <p>{t('cards.swapIntro', t(CARD[mine.queue[0]].name))}</p>}
        <div className="wcw-options">
          {mine.hand.map((code, i) => (
            <button key={i} className="wc-btn" onClick={() => swap({ swap: i })}>{t('cards.discard', t(CARD[code].name))}</button>
          ))}
          <button className="wc-btn" onClick={() => swap({ swap: 'drop' })}>{t('cards.dropNew')}</button>
        </div>
      </PixelDialog>
    </section>
  );
}

