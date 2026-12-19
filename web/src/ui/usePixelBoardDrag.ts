import { useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

type Props = {
  context?: object;
  orientation: string;
  canDrag: (square: string) => boolean;
  canDrop: (from: string, to: string) => boolean;
  onLift: (square: string) => void;
  onDrop: (from: string, to: string) => void;
  onIllegalDrop: () => void;
};
type Session = { source: string; cancel: (suppress: boolean, unmounting?: boolean) => void };

const liftedBoards = new Set<symbol>();
function markLifted(token: symbol, lifted: boolean) {
  if (lifted) liftedBoards.add(token);
  else liftedBoards.delete(token);
  document.body.toggleAttribute('data-weird-piece-drag', liftedBoards.size > 0);
}

/** Move the drag preview imperatively at display rate; React only sees lift and end. */
export function usePixelBoardDrag(props: Props) {
  const latest = useRef(props);
  const active = useRef<Session | null>(null);
  const suppressClick = useRef(false);
  const [dragSquare, setDragSquare] = useState<string | null>(null);
  useLayoutEffect(() => {
    latest.current = props;
    if (active.current && !props.canDrag(active.current.source)) active.current.cancel(true);
  });
  useLayoutEffect(() => { active.current?.cancel(true); }, [props.context, props.orientation]);
  useLayoutEffect(() => () => active.current?.cancel(false, true), []);

  function onPointerDown(event: ReactPointerEvent<HTMLButtonElement>, square: string, imageSrc?: string) {
    if (event.button !== 0 || active.current) return;
    suppressClick.current = false;
    if (!latest.current.canDrag(square)) return;
    const source = event.currentTarget;
    const grid = source.closest('.wcb');
    if (!grid) return;
    const { clientX: x, clientY: y, pointerId, pointerType } = event;
    const threshold = (e: PointerEvent) => (e.clientX - x) ** 2 + (e.clientY - y) ** 2 >= 36;
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    const token = Symbol();
    let frame: number | undefined;
    let ghost: HTMLImageElement | undefined;
    let lifted = false;
    let px = x, py = y;

    const cancel: Session['cancel'] = (suppress, unmounting) => {
      suppressClick.current = suppress;
      active.current = null;
      controller.abort();
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      ghost?.remove();
      if (lifted) {
        markLifted(token, false);
        if (!unmounting) setDragSquare(null);
      }
      if (source.hasPointerCapture?.(pointerId)) source.releasePointerCapture(pointerId);
    };

    const paint = () => {
      frame = undefined;
      if (!ghost) return;
      const lift = pointerType === 'touch' ? '60%' : '50%';
      ghost.style.transform = `translate3d(${px}px,${py}px,0) translate(-50%,-${lift})`;
      if (!ghost.isConnected) document.body.append(ghost);
    };

    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      if (pointerType !== 'touch' && !(e.buttons & 1)) return cancel(true);
      if (!lifted) {
        if (!threshold(e)) return;
        if (!latest.current.canDrag(square)) return cancel(true);
        if (imageSrc) {
          const size = source.getBoundingClientRect().width;
          const art = source.querySelector<HTMLElement>('.wcb-piece:not(.ghost) > .px');
          ghost = document.createElement('img');
          ghost.className = 'wcb-ghost px';
          ghost.src = imageSrc;
          ghost.alt = '';
          ghost.draggable = false;
          ghost.setAttribute('aria-hidden', 'true');
          ghost.style.width = ghost.style.height = `${size}px`;
          const rotate = art && getComputedStyle(art).rotate;
          if (rotate) ghost.style.rotate = rotate;
        }
        lifted = true;
        markLifted(token, true);
        setDragSquare(square);
        latest.current.onLift(square);
      }
      px = e.clientX;
      py = e.clientY;
      if (ghost && frame === undefined) frame = window.requestAnimationFrame(paint);
    };

    const release = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      const dragging = lifted || threshold(e);
      const hit = dragging ? document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-sq]') : null;
      const to = hit && grid.contains(hit) ? hit.dataset.sq : undefined;
      cancel(dragging);
      if (!to || to === square) return;
      const handlers = latest.current;
      if (!handlers.canDrag(square)) return;
      if (handlers.canDrop(square, to)) handlers.onDrop(square, to);
      else handlers.onIllegalDrop();
    };

    active.current = { source: square, cancel };
    // Capture on press, not after movement: the first event can already be outside the grid.
    try { source.setPointerCapture?.(pointerId); } catch { /* window listeners are the fallback */ }
    window.addEventListener('pointermove', move, { ...options, passive: true });
    window.addEventListener('pointerup', release, options);
    window.addEventListener('pointercancel', e => { if (e.pointerId === pointerId) cancel(true); }, options);
    source.addEventListener('lostpointercapture', e => {
      const pointer = e as PointerEvent;
      if (pointer.pointerId === pointerId && !(pointer.buttons & 1)) cancel(true);
    }, options);
    document.documentElement.addEventListener('pointerleave', e => {
      if (e.pointerId === pointerId && !source.hasPointerCapture?.(pointerId)) cancel(true);
    }, { signal: controller.signal });
    window.addEventListener('blur', () => cancel(true), { signal: controller.signal });
    window.addEventListener('keydown', e => { if (e.key === 'Escape') cancel(true); }, options);
    window.addEventListener('contextmenu', () => cancel(true), options);
    document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(true); }, options);
  }

  function consumeClick(detail: number) {
    if (!detail || !suppressClick.current) return false;
    suppressClick.current = false;
    return true;
  }

  return { dragSquare, onPointerDown, consumeClick };
}
