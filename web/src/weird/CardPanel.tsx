/** Bài trong ván Weird (spec thẻ bài mục 6): tay bài, năng lượng, hàng chờ đổi, bài đối thủ; chọn lá và mục tiêu. */
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  CARD_INFO, type CardBlock, cardBlocked, type CardCode, type CardInput, cardTargets, type Color, MAX_PLAYED, type SwapInput, type WeirdState,
} from 'shared';
import type { Translate } from '../i18n/locale';
import { useLocale } from '../i18n/LocaleProvider';
import { PixelDialog } from '../ui/components';
import { CARD, cardIcon } from '../ui/game-data';
import { EnergyBar, OpponentCards } from '../ui/weird';
import type { WeirdCardSlots } from '../ui/weird-play';
import CardFan, { CardBackFace, CardBackFan, CardFace, cardDescription, LegacyCardTiming } from './CardFan';

/** Chữ ngắn cho lý do lá không đánh được. */
export const blockText = (block: CardBlock, t: Translate) => t(`cards.block.${block}` as const);

/** Các lá không cần chọn ô mục tiêu. */
export const NO_TARGET_CARDS: ReadonlySet<CardCode> = new Set(['weaken', 'fog']);

/** Đang chọn mục tiêu cho một lá: mọi bộ mục tiêu hợp lệ và các ô đã bấm. */
export type CardMode = {
  card: CardCode;
  targets: readonly (readonly string[])[];
  picked: readonly string[];
  previewing?: boolean;
};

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
 * Hỗ trợ cả kéo thả trực tiếp lên ô hợp lệ (castOn) và chọn lá trước trên bàn. Esc thoát chọn mục tiêu.
 */
export function useCardPlay(state: WeirdState, act: (action: CardInput) => void) {
  const [selected, setSelected] = useState<number | null>(null);
  const [draggingHand, setDraggingHand] = useState<number | null>(null);
  const [picked, setPicked] = useState<readonly string[]>([]);
  useEffect(() => {
    setSelected(null);
    setDraggingHand(null);
    setPicked([]);
  }, [state]);

  const activeHand = draggingHand ?? selected;
  const card = activeHand !== null ? (state.cards?.[state.turn].hand[activeHand] ?? null) : null;
  const targets = useMemo(() => (card ? cardTargets(state, card) : []), [state, card]);
  const mode: CardMode | null = card
    ? { card, targets, picked: draggingHand !== null ? [] : picked, ...(draggingHand !== null ? { previewing: true } : {}) }
    : null;

  function cancel() {
    setDraggingHand(null);
    setSelected(null);
    setPicked([]);
  }

  useEffect(() => {
    if (selected === null && draggingHand === null) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && cancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, draggingHand]);

  function previewDrag(hand: number | null) {
    if (hand === null) {
      setDraggingHand(null);
      return;
    }
    const code = state.cards?.[state.turn].hand[hand];
    if (!code || cardBlocked(state, code)) return;
    setDraggingHand(hand);
  }

  function select(hand: number | null) {
    setDraggingHand(null);
    if (hand === null || hand === selected) return cancel();
    const code = state.cards?.[state.turn].hand[hand];
    if (!code || cardBlocked(state, code)) return;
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

  function castOn(hand: number, square: string, piece?: CardInput['piece']): boolean {
    const code = state.cards?.[state.turn].hand[hand];
    if (!code || cardBlocked(state, code)) return false;
    const sets = cardTargets(state, code);
    const matching = sets.filter((set) => set[0] === square);
    if (!matching.length) return false;
    if (matching.some((set) => set.length === 1)) {
      cancel();
      act({ card: code, hand, targets: [square], ...(piece ? { piece } : {}) });
      return true;
    }
    setDraggingHand(null);
    setSelected(hand);
    setPicked([square]);
    return true;
  }

  return { selected, select, mode, pick, cancel, castOn, previewDrag };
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
  cardMode?: CardMode | null;
  onCastOn?(hand: number, square: string): boolean;
  onDragPreview?(hand: number | null): void;
  onCancel?(): void;
  liveStep?: number | null;
  children(slots?: WeirdCardSlots): ReactNode;
};

/** Tay bài (tối đa 5) + năng lượng x/3, bộ còn N, đã đánh x/10, hàng chờ đổi, bài đối thủ (số lá, danh sách 20 lá). */
export default function CardPanel({
  state, side, selected, onSelect, onSwap, disabled, cardMode = null, onCastOn, onDragPreview, onCancel, liveStep = null, children,
}: Props) {
  const { t } = useLocale();
  const [swapping, setSwapping] = useState(false);
  const [preview, setPreview] = useState<{ state: WeirdState; side: Color; index: number } | null>(null);
  const [showBack, setShowBack] = useState(false);
  const prevStepRef = useRef<number | null | undefined>(undefined);
  useEffect(() => {
    prevStepRef.current = liveStep;
  }, [liveStep]);

  const cards = state.cards;
  if (!cards) return children();
  const mine = cards[side];
  const enemy: Color = side === 'w' ? 'b' : 'w';
  const myTurn = state.turn === side && !disabled;
  const reasons = mine.hand.map((code) => {
    const block = myTurn ? cardBlocked(state, code) : 'notYourTurn';
    return block ? blockText(block, t) : null;
  });
  const canSwap = myTurn && mine.queue.length > 0 && cards.pendingRevive === null;
  const previewIndex = preview?.state === state && preview.side === side ? preview.index : null;
  const previewed = previewIndex === null ? null : mine.hand[previewIndex];

  const animateMode: 'initial' | 'live' | 'none' =
    liveStep === 0 && prevStepRef.current === undefined
      ? 'initial'
      : liveStep !== null && typeof prevStepRef.current === 'number' && liveStep > prevStepRef.current
        ? 'live'
        : 'none';

  function swap(input: SwapInput) {
    setSwapping(false);
    onSwap(input);
  }

  function closePreview() {
    setShowBack(false);
    setPreview(null);
  }

  return (
    <LegacyCardTiming.Provider value={!!cards.legacyTiming}>
      {children({
        energy: <EnergyBar points={mine.energy / 2} />,
        backs: <CardBackFan count={cards[enemy].hand.length} animate={animateMode === 'live'} />,
        hand: <CardFan key={side} hand={mine.hand} reasons={reasons} side={side} selected={selected}
          animateMode={animateMode}
          deckCount={mine.deck.length}
          playedCount={mine.played}
          queueCount={mine.queue.length}
          cardMode={cardMode}
          onPlay={(i) => { if (!reasons[i]) onSelect(i); }}
          onCastOn={onCastOn}
          onDragPreview={onDragPreview}
          onCancel={onCancel ?? (() => onSelect(null))}
          onPreview={(index) => {
            setShowBack(false);
            setPreview({ state, side, index });
          }} />,
        info: (
          <section className="wcw-cards" aria-label={t('spellCards')}>
            <p className="wcw-card-counts">
              <span>{t('cards.deckLeft', mine.deck.length)}</span>
              <span>{t('cards.played', mine.played, MAX_PLAYED)}</span>
            </p>
            {cards.fog && (
              <p className="wcw-card-counts">
                {cards.legacyTiming
                  ? t('weather.active', t('card.fog'), cards.fog.left)
                  : t('cards.fogTurns', t(cards.fog.color === 'w' ? 'white' : 'black'), cards.fog.left)}
              </p>
            )}
            {mine.queue.length > 0 && (
              <button className="wc-btn" data-queue-btn="true" disabled={!canSwap} onClick={() => setSwapping(true)}>
                {t('cards.queue', mine.queue.length)}
              </button>
            )}
            <OpponentCards count={cards[enemy].hand.length} deck={cards.lists[enemy]} />
            <p className="wcw-card-counts">{t('cards.opponentDeckLeft', cards[enemy].deck.length)}</p>
          </section>
        ),
      })}
      <PixelDialog
        open={!!previewed}
        title={previewed ? t(CARD[previewed].name) : ''}
        kicker={previewed ? t(CARD_INFO[previewed].costsMove ? 'cards.countsMove' : 'cards.freeMove') : undefined}
        className="wcw-card-preview"
        illustration={previewed && (
          <div className="wcw-preview-face">
            <div className="wcw-preview-flipper" data-flipped={showBack}>
              <CardFace code={previewed} variant="preview" active={!showBack} />
              <CardBackFace category={CARD[previewed].category} active={showBack} />
            </div>
          </div>
        )}
        onClose={closePreview}
        actions={previewed && (
          <>
            <button type="button" className="wc-btn ghost" onClick={() => setShowBack((v) => !v)}>
              {t(showBack ? 'cards.showFront' : 'cards.showBack')}
            </button>
            <button type="button" className="wc-btn" data-autofocus onClick={closePreview}>{t('cards.closePreview')}</button>
          </>
        )}
      >
        {previewed && (
          <>
            <p>{t(cardDescription(previewed, cards.legacyTiming))}</p>
            {previewIndex !== null && reasons[previewIndex] && <p>{reasons[previewIndex]}</p>}
          </>
        )}
      </PixelDialog>
      <PixelDialog
        open={swapping && canSwap}
        title={t('cards.swapTitle')}
        onClose={() => setSwapping(false)}
        actions={<button className="wc-btn ghost" onClick={() => setSwapping(false)}>{t('cancel')}</button>}
      >
        {mine.queue.length > 0 && <p>{t('cards.swapIntro', t(CARD[mine.queue[0]].name))}</p>}
        <div className="wcw-options">
          {mine.hand.map((code, i) => (
            <button key={i} className="wc-btn wcw-card-option" onClick={() => swap({ swap: i })}>
              <img className="px wcw-card-mini-icon" src={cardIcon(code)} alt="" width={20} height={20} />
              {t('cards.discard', t(CARD[code].name))}
            </button>
          ))}
          <button className="wc-btn" onClick={() => swap({ swap: 'drop' })}>{t('cards.dropNew')}</button>
        </div>
      </PixelDialog>
    </LegacyCardTiming.Provider>
  );
}

