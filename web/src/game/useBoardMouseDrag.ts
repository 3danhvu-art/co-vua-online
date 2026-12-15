import { useLayoutEffect, useRef, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';

/**
 * Mouse only. The chessboard's normal keyboard and touch sensors stay in place.
 * Its drag sensor discards the first movement to activate, then drops on the
 * last rendered hover square. A fast flick may have neither a second movement
 * nor an intervening render, so track the pointer and resolve the release here.
 */
export function useBoardMouseDrag(position: string, enabled: boolean, onDrop: (from: string, to: string) => void) {
  const active = useRef<(() => void) | null>(null);
  const suppressClick = useRef(false);
  const drop = useRef(onDrop);
  useLayoutEffect(() => { drop.current = onDrop; });
  useLayoutEffect(() => () => active.current?.(), [position, enabled]);

  function onPointerDownCapture(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    suppressClick.current = false;
    if (!enabled || event.pointerType !== 'mouse') return;
    const board = event.currentTarget;
    const source = (event.target as Element).closest<HTMLElement>('[data-square]');
    const from = source?.dataset.square;
    const art = source?.querySelector<HTMLElement>('.wcc-piece');
    if (!source || !from || !art) return;

    // Bypass the pointer sensor, while still allowing the square's normal
    // left-click handler to clear arrows. Capture before the first movement.
    event.stopPropagation();
    active.current?.();
    const { pointerId, clientX: x, clientY: y } = event;
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    let ghost: HTMLDivElement | undefined;
    let hover: HTMLElement | undefined;
    const moved = (e: PointerEvent) => Math.hypot(e.clientX - x, e.clientY - y) >= 3;
    const squareAt = (e: PointerEvent) => {
      const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-square]');
      return hit && board.contains(hit) ? hit : undefined;
    };

    const cancel = () => {
      controller.abort();
      active.current = null;
      ghost?.remove();
      hover?.removeAttribute('data-mouse-over');
      source.removeAttribute('data-mouse-lifted');
      if (source.hasPointerCapture?.(pointerId)) source.releasePointerCapture(pointerId);
    };

    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      if (!(e.buttons & 1)) return cancel();
      if (!ghost && !moved(e)) return;
      const over = squareAt(e);
      if (!ghost) {
        suppressClick.current = true;
        const size = source.getBoundingClientRect().width;
        const image = art.cloneNode(true) as HTMLElement;
        image.style.rotate = getComputedStyle(art).rotate;
        ghost = document.createElement('div');
        ghost.className = 'wcc-pointer-ghost';
        ghost.setAttribute('aria-hidden', 'true');
        ghost.style.width = ghost.style.height = size + 'px';
        ghost.append(image);
        document.body.append(ghost);
        source.setAttribute('data-mouse-lifted', '');
      }
      if (hover !== over) {
        hover?.removeAttribute('data-mouse-over');
        hover = over;
        hover?.setAttribute('data-mouse-over', '');
      }
      // No state update or queued animation frame for the moving piece.
      ghost.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0) translate(-50%,-50%) scale(1.2)`;
    };

    const release = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      const dragging = !!ghost || moved(e);
      const to = dragging && squareAt(e)?.dataset.square;
      suppressClick.current = dragging;
      cancel();
      if (to && to !== from) drop.current(from, to);
    };

    active.current = cancel;
    // Capture can already be unavailable after a queued press; window
    // listeners still handle the release inside the document.
    try { source.setPointerCapture?.(pointerId); } catch { /* no active pointer */ }
    window.addEventListener('pointermove', move, options);
    window.addEventListener('pointerup', release, options);
    window.addEventListener('pointercancel', e => { if (e.pointerId === pointerId) cancel(); }, options);
    // Chromium can release capture *before* dispatching the first fast move
    // with the button still down. Continue via window until up/cancel then.
    source.addEventListener('lostpointercapture', e => {
      if (e.pointerId === pointerId && !(e.buttons & 1)) cancel();
    }, options);
    document.documentElement.addEventListener('pointerleave', e => {
      if (e.pointerId === pointerId && !source.hasPointerCapture?.(pointerId)) cancel();
    }, { signal: controller.signal });
    window.addEventListener('blur', cancel, { signal: controller.signal });
    window.addEventListener('contextmenu', cancel, options);
    window.addEventListener('keydown', e => { if (e.key === 'Escape') cancel(); }, options);
    document.addEventListener('visibilitychange', cancel, options);
  }

  return {
    onPointerDownCapture,
    onMouseDownCapture(event: ReactMouseEvent) {
      // The library also has a fallback mouse sensor; avoid a second drag.
      if (active.current && event.button === 0) event.preventDefault();
    },
    onClickCapture(event: ReactMouseEvent) {
      if (!suppressClick.current || event.detail === 0) return;
      suppressClick.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };
}
