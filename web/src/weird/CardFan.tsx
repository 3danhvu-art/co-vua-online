import {
  createContext, useContext, type CSSProperties, type PointerEvent, useCallback, useEffect, useId, useLayoutEffect, useRef, useState,
} from 'react';
import { createPortal } from 'react-dom';
import { CARD_INFO, type CardCode, type Color } from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import { CARD, type CardCategory, cardBack, cardCostIcon, cardFrame, cardIcon } from '../ui/game-data';
import '../ui/weird-card-table.css';
import {
  animateDrawCard, applyFlipSlots, type HandSnapshot, isReducedMotion, pixelBezierDots,
  reconcileHandUids, snapshotSlotRects, spawnCastPing, spawnOverflowFlyers, springReturnCard,
} from './cardMotion';
import { type CardMode, NO_TARGET_CARDS } from './CardPanel';

const DRAG_THRESHOLD = 8;
const TOUCH_AIM_OFFSET_Y = 46;

function fanStyle(index: number, count: number): CSSProperties {
  const offset = index - (count - 1) / 2;
  return {
    '--fan-angle': `${offset * Math.min(8, 28 / Math.max(1, count - 1))}deg`,
    '--fan-curve': `${Math.min(8, offset ** 2 * 4)}px`,
  } as CSSProperties;
}

export const LegacyCardTiming = createContext(false);
export const cardDescription = (code: CardCode, legacy?: boolean) =>
  legacy && (code === 'fog' || code === 'reinforce' || code === 'cool' || code === 'revive')
    ? `card.${code}.legacy` as const : CARD[code].text;

export function CardFace({ code, variant = 'hand', active = true }: {
  code: CardCode;
  variant?: 'hand' | 'preview' | 'setup';
  active?: boolean;
}) {
  const { t } = useLocale();
  const legacy = useContext(LegacyCardTiming);
  const { category } = CARD[code];
  const { group, costsMove } = CARD_INFO[code];
  return (
    <span
      className="wcw-card-face"
      data-group={group}
      data-category={category}
      data-cost={costsMove ? 'move' : 'free'}
      data-variant={variant}
      data-art="true"
      aria-hidden="true"
    >
      <img className={active ? 'wcw-card-frame' : 'wcw-card-frame-bg'} src={cardFrame(category)} alt="" draggable={false} />
      <span className="wcw-card-title">{t(CARD[code].name)}</span>
      <span className="wcw-card-cost">
        <img src={cardCostIcon(costsMove)} alt="" draggable={false} />
      </span>
      <span className="wcw-card-art-slot">
        <img className="wcw-card-emblem" src={cardIcon(code)} alt="" draggable={false} />
      </span>
      <span className="wcw-card-effect">{t(cardDescription(code, legacy))}</span>
    </span>
  );
}

export function CardBackFace({ category, active = true }: { category?: CardCategory; active?: boolean }) {
  return (
    <span className="wcw-card-back-face" data-category={category ?? 'neutral'} aria-hidden="true">
      <img className={active ? 'wcw-card-frame' : 'wcw-card-frame-bg'} src={cardBack(category)} alt="" draggable={false} />
    </span>
  );
}

export function CardBackFan({ count, animate = false }: { count: number; animate?: boolean }) {
  const { t } = useLocale();
  const shown = Math.min(count, 5);
  const fanRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef<number | null>(null);
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());

  useLayoutEffect(() => {
    const fan = fanRef.current;
    const prev = prevCountRef.current;
    prevCountRef.current = count;
    if (!fan) return;

    if (animate && prev !== null && prev !== count && !isReducedMotion()) {
      applyFlipSlots(fan, 'data-opp-idx', prevRectsRef.current);
      if (count > prev && shown > 0) {
        const arrivals = Math.min(shown, count - prev);
        const imgs = [...fan.querySelectorAll<HTMLElement>('.wcw-back-slot img')];
        imgs.slice(-arrivals).forEach((img, idx) => {
          if (typeof img.animate !== 'function') return;
          img.animate(
            [
              { transform: 'translateY(-26px) scale(0.76)', opacity: 0 },
              { transform: 'translateY(0) scale(1)', opacity: 1 },
            ],
            { duration: 240, delay: idx * 65, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' },
          );
        });
      } else if (count < prev && typeof document !== 'undefined') {
        const imgs = [...prevRectsRef.current.values()];
        const mid = imgs[Math.floor(imgs.length / 2)];
        if (mid && mid.width && typeof HTMLElement !== 'undefined') {
          const flyer = document.createElement('img');
          flyer.className = 'wcw-opp-play-flyer';
          flyer.src = cardBack();
          flyer.alt = '';
          flyer.style.left = `${mid.left}px`;
          flyer.style.top = `${mid.top}px`;
          flyer.style.width = `${mid.width}px`;
          flyer.style.height = `${mid.height}px`;
          document.body.appendChild(flyer);
          if (typeof flyer.animate === 'function') {
            const anim = flyer.animate(
              [
                { transform: 'translateY(0) scale(1)', opacity: 1 },
                { transform: 'translateY(30px) scale(1.08)', opacity: 0 },
              ],
              { duration: 210, easing: 'ease-out' },
            );
            anim.onfinish = () => flyer.remove();
          }
          window.setTimeout(() => flyer.remove(), 260);
        }
      }
    }

    prevRectsRef.current = snapshotSlotRects(fan, 'data-opp-idx');
  }, [count, shown, animate]);

  return (
    <div ref={fanRef} className="wcw-back-fan" role="img" aria-label={`${t('opponentHolds')} ${count} ${t('cards')}`}>
      {Array.from({ length: shown }, (_, i) => (
        <span key={i} className="wcw-back-slot" data-opp-idx={i} style={fanStyle(i, shown)}>
          <img src={cardBack()} alt="" draggable={false} />
        </span>
      ))}
    </div>
  );
}

type PointerSession = {
  id: number;
  pointerType: string;
  index: number;
  uid: number;
  code: CardCode;
  slot: HTMLElement;
  table: HTMLElement | null;
  startX: number;
  startY: number;
  rawX: number;
  rawY: number;
  curX: number;
  curY: number;
  prevX: number;
  tilt: number;
  dragging: boolean;
  overBoard: boolean;
  hoveredSquare: string | null;
  rafId: number | null;
};

type DynamicOverlay =
  | {
    kind: 'ghost';
    code: CardCode;
    x: number;
    y: number;
    tilt: number;
    castReady: boolean;
  }
  | {
    kind: 'reticle';
    code: CardCode;
    category: CardCategory;
    rectX: number;
    rectY: number;
    width: number;
    height: number;
    lockedSquare: string | null;
    label: string;
    dots: ReturnType<typeof pixelBezierDots>;
  };

export default function CardFan({
  hand,
  side,
  reasons,
  selected,
  animateMode = 'none',
  deckCount = 20,
  playedCount = 0,
  queueCount = 0,
  cardMode = null,
  onPlay,
  onCastOn,
  onDragPreview,
  onCancel,
  onPreview,
}: {
  hand: readonly CardCode[];
  side: Color;
  reasons: readonly (string | null)[];
  selected: number | null;
  animateMode?: 'initial' | 'live' | 'none';
  deckCount?: number;
  playedCount?: number;
  queueCount?: number;
  cardMode?: CardMode | null;
  onPlay(index: number): void;
  onCastOn?(index: number, square: string): boolean;
  onDragPreview?(index: number | null): void;
  onCancel?(): void;
  onPreview(index: number): void;
}) {
  const { t } = useLocale();
  const help = useId();
  const fanRef = useRef<HTMLDivElement>(null);
  const ghostInnerRef = useRef<HTMLDivElement>(null);

  // Giữ UID ổn định cho từng lá bài trong tay để phân biệt lá mới rút và lá giữ nguyên.
  const uidSeqRef = useRef(1);
  const syncRef = useRef<{
    key: string;
    snapshot: HandSnapshot;
    uids: number[];
    drawnUids: number[];
    overflowCount: number;
  } | null>(null);
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const drawCancelsRef = useRef<Map<number, () => void>>(new Map());

  const snapshot: HandSnapshot = { hand, deckCount, played: playedCount, queueCount };
  const nextKey = `${hand.join(',')}|${deckCount}|${playedCount}|${queueCount}`;
  let currentSync = syncRef.current;
  if (!currentSync || currentSync.key !== nextKey) {
    const result = reconcileHandUids(
      currentSync?.snapshot ?? null,
      currentSync?.uids ?? [],
      snapshot,
      () => uidSeqRef.current++,
      animateMode !== 'none',
    );
    currentSync = { key: nextKey, snapshot, ...result };
    syncRef.current = currentSync;
  }
  const uids = currentSync.uids;

  const [hoveredUid, setHoveredUid] = useState<number | null>(null);
  const [armedUid, setArmedUid] = useState<number | null>(null);
  const [blockedTip, setBlockedTip] = useState<{ uid: number; text: string } | null>(null);
  const [dragState, setDragState] = useState<{ uid: number; docked: boolean } | null>(null);
  const [overlay, setOverlay] = useState<DynamicOverlay | null>(null);
  const pointerRef = useRef<PointerSession | null>(null);

  // Hủy chọn an toàn nếu tay bài đổi hoặc lá đang nhấc bị khóa.
  useEffect(() => {
    if (selected !== null) {
      setArmedUid(null);
      return;
    }
    if (armedUid !== null) {
      const idx = uids.indexOf(armedUid);
      if (idx === -1 || reasons[idx]) setArmedUid(null);
    }
  }, [selected, armedUid, uids, reasons]);

  // Chạy hiệu ứng rút + lật 3D (Kiểu 1) & FLIP trượt ngang khi số lá đổi.
  useLayoutEffect(() => {
    const fan = fanRef.current;
    if (!fan) return;

    const cancels = drawCancelsRef.current;
    cancels.forEach((cancel) => cancel());
    cancels.clear();

    const { drawnUids, overflowCount } = currentSync;
    const tableEl = fan.closest<HTMLElement>('.wcw-card-table');

    if (animateMode !== 'none' && !isReducedMotion()) {
      applyFlipSlots(fan, 'data-uid', prevRectsRef.current);

      if (drawnUids.length) {
        const originEl = tableEl?.querySelector<HTMLElement>('.wc-energy') ?? fan;
        const originR = originEl.getBoundingClientRect();
        const origin = {
          x: originR.left + originR.width / 2,
          y: originR.top + originR.height / 2,
        };
        drawnUids.forEach((uid, idx) => {
          const slotEl = fan.querySelector<HTMLElement>(`.wcw-card-slot[data-uid="${uid}"]`);
          const motionEl = slotEl?.querySelector<HTMLElement>('.wcw-card-motion') ?? null;
          const flipperEl = slotEl?.querySelector<HTMLElement>('.wcw-card-flipper') ?? null;
          const cancel = animateDrawCard(motionEl, flipperEl, slotEl, origin, idx * 80);
          cancels.set(uid, cancel);
        });
      }

      if (overflowCount > 0) {
        spawnOverflowFlyers(tableEl, cardBack(), overflowCount);
      }
    }

    prevRectsRef.current = snapshotSlotRects(fan, 'data-uid');
    return () => {
      cancels.forEach((cancel) => cancel());
      cancels.clear();
    };
  }, [currentSync.key]);

  const clearTableAttrs = useCallback((tableEl: HTMLElement | null) => {
    if (!tableEl) return;
    tableEl.removeAttribute('data-card-drag');
    tableEl.removeAttribute('data-card-over');
    tableEl.removeAttribute('data-card-cast-ready');
    tableEl.removeAttribute('data-card-aiming');
    tableEl.style.removeProperty('--card-active-cat');
    tableEl.querySelectorAll('[data-card-locked]').forEach((el) => el.removeAttribute('data-card-locked'));
  }, []);

  const stopDynamic = useCallback(() => {
    const active = pointerRef.current;
    if (active?.rafId !== null && active?.rafId !== undefined) {
      cancelAnimationFrame(active.rafId);
      active.rafId = null;
    }
    const tableEl = active?.table ?? fanRef.current?.closest<HTMLElement>('.wcw-card-table') ?? null;
    clearTableAttrs(tableEl);
    setOverlay(null);
    setDragState(null);
  }, [clearTableAttrs]);

  // Theo dõi con trỏ trên bàn cờ cho cả kéo thả (Cách A) và lúc đã click chọn lá có mục tiêu.
  const tickDynamic = useCallback((now: number) => {
    const active = pointerRef.current;
    const fan = fanRef.current;
    const tableEl = active?.table ?? fan?.closest<HTMLElement>('.wcw-card-table') ?? null;

    if (active) active.rafId = null;

    const isDragging = !!active?.dragging;
    const selectedCode = selected !== null ? hand[selected] : null;
    const selectedIsTargeted = selectedCode !== null && selectedCode !== undefined && !NO_TARGET_CARDS.has(selectedCode);

    const code = isDragging ? active.code : selectedIsTargeted ? selectedCode : null;
    const uid = isDragging ? active.uid : (selected !== null ? uids[selected] : undefined);

    if (!code || uid === undefined) {
      stopDynamic();
      return;
    }

    const pointerType = active?.pointerType ?? 'mouse';
    const rawX = active?.rawX ?? 0;
    const rawY = active?.rawY ?? 0;
    const aimX = rawX;
    const aimY = pointerType === 'touch' ? rawY - TOUCH_AIM_OFFSET_Y : rawY;

    const hitEl = typeof document.elementFromPoint === 'function' ? document.elementFromPoint(aimX, aimY) : null;
    const boardGrid = hitEl?.closest<HTMLElement>('.wcw-card-surface .wcb') ?? null;
    const inBoard = !!boardGrid && (!tableEl || tableEl.contains(boardGrid));
    const sqEl = inBoard ? hitEl?.closest<HTMLElement>('[data-sq]') ?? null : null;
    const sqName = sqEl?.dataset.sq ?? null;

    const noTarget = NO_TARGET_CARDS.has(code);
    const category = CARD[code].category;
    const reduced = isReducedMotion();

    if (tableEl) {
      tableEl.style.setProperty('--card-active-cat', `var(--card-cat-${category})`);
    }

    if (isDragging && active) {
      const lerp = reduced ? 1 : 0.42;
      active.curX += (aimX - active.curX) * lerp;
      active.curY += (aimY - active.curY) * lerp;
      const vx = active.curX - active.prevX;
      active.prevX = active.curX;

      const targetTilt = (noTarget && inBoard) || reduced
        ? 0
        : Math.max(-14, Math.min(14, vx * 0.72));
      active.tilt += (targetTilt - active.tilt) * (reduced ? 1 : 0.24);

      if (active.overBoard !== inBoard) {
        active.overBoard = inBoard;
        if (!noTarget) setDragState({ uid, docked: inBoard });
      }
      active.hoveredSquare = sqName;

      if (noTarget || !inBoard) {
        if (tableEl) {
          tableEl.dataset.cardDrag = side;
          tableEl.toggleAttribute('data-card-cast-ready', noTarget && inBoard);
          tableEl.toggleAttribute('data-card-over', noTarget && inBoard);
          tableEl.removeAttribute('data-card-aiming');
          tableEl.querySelectorAll('[data-card-locked]').forEach((el) => el.removeAttribute('data-card-locked'));
        }
        setOverlay({
          kind: 'ghost',
          code,
          x: active.curX,
          y: active.curY,
          tilt: active.tilt,
          castReady: noTarget && inBoard,
        });
        active.rafId = requestAnimationFrame(tickDynamic);
        return;
      }
    }

    // Chế độ tâm ngắm pixel động + dây chấm Bézier cho lá cần chọn mục tiêu.
    const canAimReinforce = code !== 'reinforce' || !!cardMode?.previewing || !!boardGrid?.querySelector('.tgt, .cap');
    const showReticle = !noTarget && inBoard && canAimReinforce;

    if (showReticle) {
      const isValidSq = !!sqEl && (sqEl.classList.contains('tgt') || sqEl.classList.contains('cap'));
      if (tableEl) {
        tableEl.dataset.cardDrag = side;
        tableEl.removeAttribute('data-card-cast-ready');
        tableEl.toggleAttribute('data-card-aiming', pointerType !== 'touch');
        tableEl.querySelectorAll('[data-card-locked]').forEach((el) => {
          if (el !== sqEl || !isValidSq) el.removeAttribute('data-card-locked');
        });
        if (isValidSq && sqEl) sqEl.setAttribute('data-card-locked', 'true');
      }

      // Gốc dây Bézier: ô bước 1 nếu đang chọn bước 2, hoặc mép trên của lá bài đang nhấc.
      let ax = typeof window !== 'undefined' ? window.innerWidth / 2 : aimX;
      let ay = typeof window !== 'undefined' ? window.innerHeight - 100 : aimY + 120;
      const pickedSq = cardMode?.picked[0];
      if (pickedSq && tableEl) {
        const pickedEl = tableEl.querySelector<HTMLElement>(`.wcw-card-surface [data-sq="${pickedSq}"]`);
        if (pickedEl) {
          const pr = pickedEl.getBoundingClientRect();
          ax = pr.left + pr.width / 2;
          ay = pr.top + pr.height / 2;
        }
      } else {
        const btnEl = fan?.querySelector<HTMLElement>(`.wcw-card-slot[data-uid="${uid}"] .wcw-gesture-card`);
        if (btnEl) {
          const sr = btnEl.getBoundingClientRect();
          ax = sr.left + sr.width / 2;
          ay = sr.top + 8;
        }
      }

      let tx = aimX;
      let ty = aimY;
      let width = 34;
      let height = 34;
      let rectX = aimX - width / 2;
      let rectY = aimY - height / 2;

      if (isValidSq && sqEl) {
        const sr = sqEl.getBoundingClientRect();
        tx = sr.left + sr.width / 2;
        ty = sr.top + sr.height / 2;
        width = sr.width + 6;
        height = sr.height + 6;
        rectX = sr.left - 3;
        rectY = sr.top - 3;
      }

      const phase = reduced ? 0 : ((now * 0.0022) % 1);
      const cardName = t(CARD[code].name);
      const label = isValidSq && sqName
        ? (pickedSq ? `${cardName}: ${pickedSq} → ${sqName}` : `${cardName} → ${sqName}`)
        : t('cards.pickSquare', cardName);

      setOverlay({
        kind: 'reticle',
        code,
        category,
        rectX,
        rectY,
        width,
        height,
        lockedSquare: isValidSq ? sqName : null,
        label,
        dots: pixelBezierDots(ax, ay, tx, ty, phase, isValidSq),
      });

      if ((isDragging || !reduced) && active) {
        active.rafId = requestAnimationFrame(tickDynamic);
      }
      return;
    }

    if (isDragging && active) {
      if (tableEl) clearTableAttrs(tableEl);
      active.rafId = requestAnimationFrame(tickDynamic);
    } else {
      stopDynamic();
    }
  }, [cardMode, clearTableAttrs, hand, selected, side, stopDynamic, t, uids]);

  const scheduleDynamic = useCallback(() => {
    const active = pointerRef.current;
    if (!active) return;
    if (active.rafId === null) {
      active.rafId = requestAnimationFrame(tickDynamic);
    }
  }, [tickDynamic]);

  const triggerBlockedTip = useCallback((slotEl: HTMLElement, uid: number, text: string) => {
    setBlockedTip({ uid, text });
    if (!isReducedMotion()) {
      slotEl.classList.remove('wcw-card-shake');
      void slotEl.offsetWidth;
      slotEl.classList.add('wcw-card-shake');
    }
  }, []);

  useEffect(() => {
    if (!blockedTip) return;
    const id = window.setTimeout(() => setBlockedTip(null), 1450);
    return () => window.clearTimeout(id);
  }, [blockedTip]);

  const handleSingleTap = useCallback((index: number, uid: number, slotEl: HTMLElement) => {
    const reason = reasons[index];
    if (reason) {
      triggerBlockedTip(slotEl, uid, reason);
      return;
    }
    const code = hand[index];
    if (!code) return;
    // Kết hợp chống ấn nhầm: lá không mục tiêu chỉ nhấc lên & hiện nút xác nhận, không đánh ngay ở chạm đầu.
    if (NO_TARGET_CARDS.has(code)) {
      if (selected !== null) onCancel?.();
      setArmedUid((prev) => (prev === uid ? null : uid));
      return;
    }
    setArmedUid(null);
    onPlay(index);
  }, [hand, onCancel, onPlay, reasons, selected, triggerBlockedTip]);

  const cancelDrag = useCallback(() => {
    const active = pointerRef.current;
    if (!active) return;
    if (active.dragging) onDragPreview?.(null);
    pointerRef.current = null;
    stopDynamic();
  }, [onDragPreview, stopDynamic]);

  useEffect(() => () => stopDynamic(), [stopDynamic]);

  // Đăng ký listener kéo thả trên window để không rớt sự kiện nếu khe bài đổi thuộc tính/trạng thái giữa chừng.
  useEffect(() => {
    function onWindowMove(event: globalThis.PointerEvent) {
      const active = pointerRef.current;
      const pid = event.pointerId ?? 0;
      if (!active || active.id !== pid) return;

      active.rawX = event.clientX;
      active.rawY = event.clientY;
      const dist = Math.hypot(event.clientX - active.startX, event.clientY - active.startY);

      if (!active.dragging) {
        if (dist < DRAG_THRESHOLD) return;
        const reason = reasons[active.index];
        if (reason) {
          triggerBlockedTip(active.slot, active.uid, reason);
          pointerRef.current = null;
          return;
        }
        drawCancelsRef.current.get(active.uid)?.();
        drawCancelsRef.current.delete(active.uid);
        active.dragging = true;
        setArmedUid(null);
        setHoveredUid(null);
        if (selected !== null) onCancel?.();
        if (!NO_TARGET_CARDS.has(active.code)) onDragPreview?.(active.index);
        setDragState({ uid: active.uid, docked: false });
        scheduleDynamic();
      } else if (active.rafId === null) {
        scheduleDynamic();
      }
    }

    function onWindowUp(event: globalThis.PointerEvent) {
      const active = pointerRef.current;
      const pid = event.pointerId ?? 0;
      if (!active || active.id !== pid) return;

      const wasDragging = active.dragging;
      const { index, uid, code, slot, table, pointerType } = active;
      pointerRef.current = null;

      if (!wasDragging) {
        stopDynamic();
        handleSingleTap(index, uid, slot);
        return;
      }

      onDragPreview?.(null);
      const aimX = event.clientX;
      const aimY = pointerType === 'touch' ? event.clientY - TOUCH_AIM_OFFSET_Y : event.clientY;
      const hitEl = typeof document.elementFromPoint === 'function' ? document.elementFromPoint(aimX, aimY) : null;
      const boardGrid = hitEl?.closest<HTMLElement>('.wcw-card-surface .wcb') ?? null;
      const inBoard = !!boardGrid && (!table || table.contains(boardGrid));
      const sqEl = inBoard ? hitEl?.closest<HTMLElement>('[data-sq]') ?? null : null;

      const ghostSource = (ghostInnerRef.current?.firstElementChild as HTMLElement | null)
        ?? slot.querySelector<HTMLElement>('.wcw-card-face');
      stopDynamic();

      if (reasons[index] || !inBoard) {
        if (ghostSource) springReturnCard(ghostSource, aimX, aimY, slot);
        return;
      }

      if (NO_TARGET_CARDS.has(code)) {
        spawnCastPing(aimX, aimY, CARD[code].category);
        onPlay(index);
        return;
      }

      if (code === 'reinforce') {
        onPlay(index);
        return;
      }

      const sq = sqEl?.dataset.sq;
      const isValidSq = !!sq && !!sqEl && (sqEl.classList.contains('tgt') || sqEl.classList.contains('cap'));
      if (isValidSq && sq) {
        const sr = sqEl.getBoundingClientRect();
        spawnCastPing(sr.left + sr.width / 2, sr.top + sr.height / 2, CARD[code].category);
        if (onCastOn) {
          onCastOn(index, sq);
        } else {
          onPlay(index);
        }
        return;
      }

      if (ghostSource) springReturnCard(ghostSource, aimX, aimY, slot);
    }

    function onWindowKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      if (pointerRef.current) cancelDrag();
      else setArmedUid(null);
    }

    function onOutsideDown(event: globalThis.PointerEvent) {
      if (armedUid === null && selected === null) return;
      const target = event.target as Element | null;
      if (!target) return;
      if (target.closest('.wcw-card-slot') || target.closest('.wcw-card-surface') || target.closest('[role="dialog"]')) return;
      setArmedUid(null);
      if (selected !== null) onCancel?.();
    }

    window.addEventListener('pointermove', onWindowMove);
    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('pointercancel', cancelDrag);
    window.addEventListener('blur', cancelDrag);
    window.addEventListener('keydown', onWindowKey);
    document.addEventListener('pointerdown', onOutsideDown);
    return () => {
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('pointercancel', cancelDrag);
      window.removeEventListener('blur', cancelDrag);
      window.removeEventListener('keydown', onWindowKey);
      document.removeEventListener('pointerdown', onOutsideDown);
    };
  }, [
    armedUid, cancelDrag, handleSingleTap, onCancel, onCastOn, onDragPreview, onPlay, reasons, scheduleDynamic, selected, stopDynamic,
    triggerBlockedTip,
  ]);

  // Kích hoạt cùng một Tâm ngắm động khi người chơi bấm chọn lá cần mục tiêu rồi rê chuột trên bàn cờ.
  useEffect(() => {
    const fan = fanRef.current;
    const tableEl = fan?.closest<HTMLElement>('.wcw-card-table') ?? null;
    const boardGrid = tableEl?.querySelector<HTMLElement>('.wcw-card-surface .wcb') ?? null;
    if (!boardGrid) return;

    const selectedCode = selected !== null ? hand[selected] : null;
    const selectedIsTargeted = selectedCode !== null && selectedCode !== undefined && !NO_TARGET_CARDS.has(selectedCode);
    if (!selectedIsTargeted || selected === null || uids[selected] === undefined) return;

    const selectedUid = uids[selected]!;
    const onBoardMove = (event: globalThis.PointerEvent) => {
      const existing = pointerRef.current;
      if (existing?.dragging) return;
      if (existing && existing.id === -1 && existing.uid === selectedUid) {
        existing.pointerType = event.pointerType || 'mouse';
        existing.rawX = event.clientX;
        existing.rawY = event.clientY;
        scheduleDynamic();
        return;
      }
      pointerRef.current = {
        id: -1,
        pointerType: event.pointerType || 'mouse',
        index: selected,
        uid: selectedUid,
        code: selectedCode,
        slot: fan?.querySelector<HTMLElement>(`.wcw-card-slot[data-uid="${selectedUid}"]`) ?? boardGrid,
        table: tableEl,
        startX: event.clientX,
        startY: event.clientY,
        rawX: event.clientX,
        rawY: event.clientY,
        curX: event.clientX,
        curY: event.clientY,
        prevX: event.clientX,
        tilt: 0,
        dragging: false,
        overBoard: true,
        hoveredSquare: null,
        rafId: existing?.rafId ?? null,
      };
      scheduleDynamic();
    };

    const onBoardLeave = () => {
      if (pointerRef.current?.dragging) return;
      pointerRef.current = null;
      stopDynamic();
    };

    boardGrid.addEventListener('pointermove', onBoardMove);
    boardGrid.addEventListener('pointerleave', onBoardLeave);
    return () => {
      boardGrid.removeEventListener('pointermove', onBoardMove);
      boardGrid.removeEventListener('pointerleave', onBoardLeave);
      if (!pointerRef.current?.dragging) {
        pointerRef.current = null;
        stopDynamic();
      }
    };
  }, [hand, scheduleDynamic, selected, stopDynamic, uids]);

  function startPointer(event: PointerEvent<HTMLButtonElement>, index: number, uid: number) {
    if (event.button !== 0 || event.isPrimary === false) return;
    if (event.pointerType !== 'touch') event.preventDefault();
    drawCancelsRef.current.get(uid)?.();
    drawCancelsRef.current.delete(uid);

    const slot = event.currentTarget.closest<HTMLElement>('.wcw-card-slot') ?? event.currentTarget;
    pointerRef.current = {
      id: event.pointerId ?? 0,
      pointerType: event.pointerType || 'mouse',
      index,
      uid,
      code: hand[index]!,
      slot,
      table: slot.closest<HTMLElement>('.wcw-card-table'),
      startX: event.clientX,
      startY: event.clientY,
      rawX: event.clientX,
      rawY: event.clientY,
      curX: event.clientX,
      curY: event.clientY,
      prevX: event.clientX,
      tilt: 0,
      dragging: false,
      overBoard: false,
      hoveredSquare: null,
      rafId: null,
    };
  }

  const targetingActive = selected !== null || armedUid !== null || dragState !== null;
  const hoverIdx = !targetingActive && !isReducedMotion() && typeof window !== 'undefined' && window.innerWidth > 1000
    ? uids.indexOf(hoveredUid ?? -1)
    : -1;

  return (
    <div
      ref={fanRef}
      className="wcw-card-fan"
      aria-label={t('cardsInHand')}
      data-targeting={targetingActive}
      data-has-selection={selected !== null || armedUid !== null}
    >
      <span id={help} className="wc-sr">{t('cards.gestures')}</span>
      {hand.length === 0 && <span className="wc-sr">{t('noCardsYetCapturePieces')}</span>}
      {hand.map((code, i) => {
        const uid = uids[i] ?? i;
        const isSelected = selected === i;
        const isArmed = armedUid === uid && selected === null;
        const isElevated = isSelected || isArmed;
        const isDragSource = dragState?.uid === uid;
        const isDragDocked = isDragSource && dragState.docked;
        const isHovered = hoveredUid === uid && !targetingActive;
        const isNoTarget = NO_TARGET_CARDS.has(code);
        const cardName = t(CARD[code].name);

        let partX = '0px';
        if (hoverIdx !== -1 && i !== hoverIdx) {
          const diff = i - hoverIdx;
          partX = `${Math.sign(diff) * (Math.abs(diff) === 1 ? 14 : 8)}px`;
        }

        const slotStyle = {
          ...fanStyle(i, hand.length),
          '--part-x': partX,
          '--card-cat': `var(--card-cat-${CARD[code].category})`,
        } as CSSProperties;

        return (
          <div
            className={[
              'wcw-card-slot',
              isElevated && 'is-elevated',
              isHovered && 'is-hovered',
              isDragSource && 'is-drag-source',
              isDragDocked && 'is-drag-docked',
            ].filter(Boolean).join(' ')}
            key={uid}
            data-uid={uid}
            style={slotStyle}
            onPointerEnter={() => setHoveredUid(uid)}
            onPointerLeave={() => setHoveredUid((prev) => (prev === uid ? null : prev))}
          >
            <button
              type="button"
              className="wc-card wcw-gesture-card"
              data-card={code}
              data-blocked={!!reasons[i]}
              aria-pressed={isElevated}
              aria-label={cardName}
              aria-describedby={help}
              title={reasons[i] ?? undefined}
              onPointerDown={(event) => startPointer(event, i, uid)}
              onContextMenu={(event) => {
                event.preventDefault();
                onPreview(i);
              }}
              onClick={(event) => {
                if (event.detail === 0) onPreview(i);
              }}
              onKeyDown={(event) => {
                if (event.key !== ' ') return;
                event.preventDefault();
                if (!event.repeat && !reasons[i]) onPlay(i);
              }}
            >
              <span className="wcw-card-motion">
                <span className="wcw-card-flipper">
                  <CardFace code={code} />
                  <CardBackFace category={CARD[code].category} active={false} />
                </span>
              </span>
            </button>

            <button
              type="button"
              className="wcw-quick-info"
              aria-label={t('cards.inspectCard', cardName)}
              title={t('cards.inspectCard', cardName)}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                onPreview(i);
              }}
            >
              i
            </button>

            {isElevated && !isDragSource && (
              <div
                className="wcw-armed-bar"
                onPointerDown={(event) => event.stopPropagation()}
              >
                {isNoTarget && !reasons[i] && (
                  <button
                    type="button"
                    className="wcw-armed-btn wcw-armed-confirm"
                    onClick={(event) => {
                      event.stopPropagation();
                      const r = event.currentTarget.getBoundingClientRect();
                      spawnCastPing(r.left + r.width / 2, r.top, CARD[code].category);
                      setArmedUid(null);
                      onPlay(i);
                    }}
                  >
                    ✓ {t('cards.useCard')}
                  </button>
                )}
                <button
                  type="button"
                  className="wcw-armed-btn wcw-armed-sub"
                  aria-label={t('cards.inspectCard', cardName)}
                  title={t('cards.inspectCard', cardName)}
                  onClick={(event) => {
                    event.stopPropagation();
                    onPreview(i);
                  }}
                >
                  i
                </button>
                <button
                  type="button"
                  className="wcw-armed-btn wcw-armed-sub"
                  aria-label={t('cancel')}
                  title={t('cancel')}
                  onClick={(event) => {
                    event.stopPropagation();
                    setArmedUid(null);
                    if (selected !== null) onCancel?.();
                  }}
                >
                  ✕
                </button>
              </div>
            )}

            {blockedTip?.uid === uid && (
              <span className="wcw-blocked-pill" role="status">
                {blockedTip.text}
              </span>
            )}
          </div>
        );
      })}
      {overlay && typeof document !== 'undefined' && createPortal(
        <div className="wcw-dynamic-layer" aria-hidden="true">
          {overlay.kind === 'ghost' && (
            <div
              className="wcw-card-ghost"
              data-category={CARD[overlay.code].category}
              data-cast-ready={overlay.castReady}
              style={{
                transform: `translate3d(${overlay.x - 48}px, ${overlay.y - 67}px, 0) rotate(${overlay.tilt.toFixed(2)}deg) scale(${overlay.castReady ? 1.07 : 1.03})`,
              }}
            >
              {overlay.castReady && <span className="wcw-drag-cast-tag">{t('cards.dropToUse')}</span>}
              <div ref={ghostInnerRef} className="wcw-card-ghost-inner">
                <CardFace code={overlay.code} />
              </div>
            </div>
          )}
          {overlay.kind === 'reticle' && (
            <>
              <svg className="wcw-card-tether" shapeRendering="crispEdges" data-category={overlay.category}>
                {overlay.dots.map((dot, idx) => (
                  <rect
                    key={idx}
                    x={Math.round(dot.x - dot.size / 2)}
                    y={Math.round(dot.y - dot.size / 2)}
                    width={dot.size}
                    height={dot.size}
                    fill={dot.gold ? 'var(--card-gold-hi)' : 'var(--card-cat)'}
                    stroke="var(--card-bar-bg)"
                    strokeWidth={1}
                  />
                ))}
              </svg>
              <div
                className="wcw-card-reticle"
                data-category={overlay.category}
                data-locked={overlay.lockedSquare !== null}
                style={{
                  width: overlay.width,
                  height: overlay.height,
                  transform: `translate3d(${overlay.rectX}px, ${overlay.rectY}px, 0)`,
                }}
              >
                <span className="wcw-reticle-label">{overlay.label}</span>
                <span className="wcw-reticle-corner wcw-rc-tl" />
                <span className="wcw-reticle-corner wcw-rc-tr" />
                <span className="wcw-reticle-corner wcw-rc-bl" />
                <span className="wcw-reticle-corner wcw-rc-br" />
                <span className="wcw-reticle-badge">
                  <img src={cardIcon(overlay.code)} alt="" draggable={false} />
                </span>
              </div>
            </>
          )}
        </div>,
        document.body,
      )}
    </div>
  );
}
