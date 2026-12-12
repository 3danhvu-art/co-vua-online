import { type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import './pixel-scroll.css';

/** Con trượt không ngắn hơn chừng này (px), để vẫn nắm được khi nội dung rất dài. */
const MIN_THUMB = 28;
/** Mỗi lần bấm mũi tên cuộn chừng này (px). */
const STEP = 48;

type Bar = { overflow: boolean; size: number; top: number };

function measure(view: HTMLElement, rail: HTMLElement | null): Bar {
  const { scrollHeight, clientHeight, scrollTop } = view;
  const overflow = scrollHeight - clientHeight > 1;
  const track = rail?.clientHeight ?? clientHeight;
  if (!overflow || track <= 0) return { overflow, size: 0, top: 0 };
  const size = Math.max(MIN_THUMB, Math.round((clientHeight / scrollHeight) * track));
  const room = Math.max(0, track - size);
  const top = Math.round((scrollTop / (scrollHeight - clientHeight)) * room);
  return { overflow, size, top };
}

export type PixelScrollProps = {
  children: ReactNode;
  className?: string;
  /** Tên vùng cuộn cho trình đọc màn hình (vùng cuộn nhận Tab khi có nội dung tràn). */
  label: string;
};

/**
 * Vùng cuộn dọc có thanh cuộn pixel riêng: thanh cuộn của trình duyệt bị ẩn, ray và con trượt vẽ bằng token
 * --sb-* của theme và skin (núm --sb-knob là hình riêng của skin). Cuộn bằng bánh xe, chạm, bàn phím vẫn là cuộn
 * gốc của trình duyệt; ray chỉ để nhìn và kéo bằng chuột hoặc ngón tay.
 */
export function PixelScroll({ children, className, label }: PixelScrollProps) {
  const view = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<Bar>({ overflow: false, size: 0, top: 0 });
  const drag = useRef<{ y: number; scroll: number } | null>(null);

  const update = useCallback(() => {
    const el = view.current;
    if (!el) return;
    const next = measure(el, rail.current);
    setBar((prev) => (prev.overflow === next.overflow && prev.size === next.size && prev.top === next.top ? prev : next));
  }, []);

  useLayoutEffect(update, [update]);
  useEffect(() => {
    const el = view.current;
    if (!el) return;
    const content = el.firstElementChild;
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    ro?.observe(el);
    if (content) ro?.observe(content);
    window.addEventListener('resize', update);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [update]);
  // Ray xuất hiện làm thay đổi chiều cao đo được: đo lại một lần sau khi ray đã có trên trang.
  useLayoutEffect(update, [bar.overflow, update]);

  function scrollBy(dy: number) {
    view.current?.scrollBy({ top: dy, behavior: 'smooth' });
  }

  function onThumbDown(e: ReactPointerEvent<HTMLDivElement>) {
    const el = view.current;
    if (!el || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { y: e.clientY, scroll: el.scrollTop };
  }
  function onThumbMove(e: ReactPointerEvent<HTMLDivElement>) {
    const el = view.current;
    const start = drag.current;
    if (!el || !start) return;
    const room = (rail.current?.clientHeight ?? el.clientHeight) - bar.size;
    if (room <= 0) return;
    el.scrollTop = start.scroll + ((e.clientY - start.y) / room) * (el.scrollHeight - el.clientHeight);
  }
  function onThumbUp(e: ReactPointerEvent<HTMLDivElement>) {
    drag.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  }
  function onTrackDown(e: ReactPointerEvent<HTMLDivElement>) {
    const el = view.current;
    if (!el || e.button !== 0 || e.target !== e.currentTarget) return;
    const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
    scrollBy((y < bar.top ? -1 : 1) * el.clientHeight * 0.9);
  }

  return (
    <div className={['wc-pscroll', className].filter(Boolean).join(' ')} data-overflow={bar.overflow || undefined}>
      <div
        ref={view}
        className="wc-pscroll-view"
        onScroll={update}
        tabIndex={bar.overflow ? 0 : undefined}
        role={bar.overflow ? 'region' : undefined}
        aria-label={bar.overflow ? label : undefined}
      >
        <div className="wc-pscroll-content">{children}</div>
      </div>
      {bar.overflow && (
        <div className="wc-pscroll-bar" aria-hidden>
          <button type="button" tabIndex={-1} className="wc-pscroll-step up" onClick={() => scrollBy(-STEP)} />
          <div ref={rail} className="wc-pscroll-rail" onPointerDown={onTrackDown}>
            <div
              className="wc-pscroll-thumb"
              style={{ height: bar.size, transform: `translateY(${bar.top}px)` }}
              onPointerDown={onThumbDown}
              onPointerMove={onThumbMove}
              onPointerUp={onThumbUp}
              onPointerCancel={onThumbUp}
            />
          </div>
          <button type="button" tabIndex={-1} className="wc-pscroll-step down" onClick={() => scrollBy(STEP)} />
        </div>
      )}
    </div>
  );
}
