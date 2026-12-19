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
    // Prepare one lightweight copy while the pointer is down, before the first
    // moving frame. Sprite-sheet skins keep their idle animation on the board.
    const ghost = document.createElement('div');
    ghost.className = 'wcc-pointer-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    const image = art.cloneNode(false) as HTMLElement;
    const artImage = art.querySelector('img');
    if (artImage) image.append(artImage.cloneNode(false));
    image.style.rotate = getComputedStyle(art).rotate;
    ghost.append(image);

    // The 64 squares are in rendered row order, independent of orientation.
    // Their bounds are read on press and when scrolling/resizing, never once
    // per mouse event. This lookup is only for visual hover, not game moves.
    const squares = Array.from(board.querySelectorAll<HTMLElement>('[data-square]'));
    const measure = () => {
      const first = squares[0]?.getBoundingClientRect();
      const last = squares[63]?.getBoundingClientRect();
      return first && last && { left: first.left, top: first.top, width: last.right - first.left, height: last.bottom - first.top };
    };
    let bounds = measure();
    let dirtyBounds = false;
    const setSize = () => {
      const size = bounds && bounds.width > 0 ? bounds.width / 8 : source.getBoundingClientRect().width;
      ghost.style.width = ghost.style.height = size + 'px';
    };
    setSize();
    let hover: HTMLElement | undefined;
    let lifted = false;
    let frame = 0;
    let pointerX = x, pointerY = y;
    let drawnX = NaN, drawnY = NaN;
    const moved = (e: PointerEvent) => Math.hypot(e.clientX - x, e.clientY - y) >= 3;

    const render = () => {
      frame = 0;
      if (dirtyBounds) {
        bounds = measure();
        setSize();
        dirtyBounds = false;
      }
      if (pointerX !== drawnX || pointerY !== drawnY) {
        ghost.style.transform = `translate3d(${pointerX}px,${pointerY}px,0) translate(-50%,-50%) scale(1.2)`;
        drawnX = pointerX;
        drawnY = pointerY;
      }
      const over = bounds && (() => {
        const col = Math.floor((pointerX - bounds.left) * 8 / bounds.width);
        const row = Math.floor((pointerY - bounds.top) * 8 / bounds.height);
        return col >= 0 && col < 8 && row >= 0 && row < 8 ? squares[row * 8 + col] : undefined;
      })();
      if (hover !== over) {
        hover?.removeAttribute('data-mouse-over');
        hover = over;
        hover?.setAttribute('data-mouse-over', '');
      }
      if (!ghost.isConnected) {
        document.body.append(ghost);
        source.setAttribute('data-mouse-lifted', '');
      }
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(render);
    };
    const geometryChanged = () => {
      dirtyBounds = true;
      if (lifted) schedule();
    };
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(geometryChanged);
    observer?.observe(board);

    const cancel = () => {
      controller.abort();
      observer?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      active.current = null;
      ghost.remove();
      if (lifted) document.body.removeAttribute('data-basic-mouse-drag');
      hover?.removeAttribute('data-mouse-over');
      source.removeAttribute('data-mouse-lifted');
      if (source.hasPointerCapture?.(pointerId)) source.releasePointerCapture(pointerId);
    };

    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      if (!(e.buttons & 1)) return cancel();
      if (!lifted) {
        if (!moved(e)) return;
        lifted = true;
        document.body.setAttribute('data-basic-mouse-drag', '');
      }
      suppressClick.current = true;
      pointerX = e.clientX;
      pointerY = e.clientY;
      schedule();
    };

    const release = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      const dragging = lifted || moved(e);
      // Hit-test the actual release, never the last frame or cached geometry.
      const hit = dragging ? document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-square]') : null;
      const to = hit && board.contains(hit) ? hit.dataset.square : undefined;
      suppressClick.current = dragging;
      cancel();
      if (to && to !== from) drop.current(from, to);
    };

    active.current = cancel;
    // Capture can already be unavailable after a queued press; window
    // listeners still handle the release inside the document.
    try { source.setPointerCapture?.(pointerId); } catch { /* no active pointer */ }
    window.addEventListener('scroll', geometryChanged, { ...options, passive: true });
    window.addEventListener('resize', geometryChanged, { ...options, passive: true });
    window.addEventListener('pointermove', move, { ...options, passive: true });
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
