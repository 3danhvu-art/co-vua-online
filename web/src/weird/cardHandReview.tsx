import { useLayoutEffect, useRef, type CSSProperties, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from '../i18n/LocaleProvider';

export type HandCueMode = 'press' | 'select' | 'arm';
type Rect = { left: number; top: number; width: number; height: number };

export function HandCue({ mode, uid, fan }: { mode?: HandCueMode; uid: number | null; fan: RefObject<HTMLDivElement | null> }) {
  const { locale } = useLocale();
  const label = locale === 'vi'
    ? { press: 'GIỮ', select: 'ĐÃ CHỌN', arm: 'CHỜ DÙNG' }
    : { press: 'HOLD', select: 'SELECTED', arm: 'READY' };
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (uid === null) return;
    const anchor = fan.current?.querySelector<HTMLElement>(`.wcw-card-slot[data-uid="${uid}"] .wcw-gesture-card`);
    if (!anchor) return;
    const sync = () => {
      if (!anchor.isConnected || !ref.current) return;
      const box = anchor.getBoundingClientRect();
      ref.current.style.left = `${Math.round(Math.min(innerWidth - 62, Math.max(3, box.left + (box.width - 59) / 2)))}px`;
      ref.current.style.top = `${Math.round(box.bottom + 5)}px`;
    };
    sync();
    window.addEventListener('resize', sync, { passive: true });
    window.addEventListener('scroll', sync, { capture: true, passive: true });
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('scroll', sync, true);
    };
  }, [fan, uid, mode]);
  return typeof document === 'undefined' ? null : createPortal(
    <span ref={ref} className="wcw-review-hand-cue" data-review-cue={mode ?? ''} aria-hidden="true">
      {(Object.keys(label) as HandCueMode[]).map((key) => <span key={key} data-label={key}>{label[key]}</span>)}
    </span>, document.body,
  );
}

function geometry(rect: Rect, pad: number) {
  const w = Math.round(rect.width) + pad * 2;
  const h = Math.round(rect.height) + pad * 2;
  const style: CSSProperties = { left: Math.round(rect.left) - pad, top: Math.round(rect.top) - pad, width: w, height: h };
  return { w, h, style };
}

export function DragLockCue({ rect, square }: { rect: Rect; square: string }) {
  const { w, h, style } = geometry(rect, 6);
  const y = Math.round(h / 2);
  const d = `M 10 ${y - 4} H 6 V ${y + 4} H 10 M ${w - 10} ${y - 4} H ${w - 6} V ${y + 4} H ${w - 10}`;
  const checkX = w - 17;
  const checkY = h - 14;
  return <svg className="wcw-review-drag-cue wcw-review-lock" data-qa-drag-lock={square} style={style}
    viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" aria-hidden="true" focusable="false">
    <path d={d} fill="none" stroke="#13373c" strokeWidth="4" />
    <path d={d} fill="none" stroke="#9eeccf" strokeWidth="2" />
    <path d={`M ${checkX} ${checkY} h 12 v 9 h -12 z`} fill="#16363a" stroke="#a6ebd4" />
    <path d={`M ${checkX + 3} ${checkY + 4} l 2 2 4 -4`} fill="none" stroke="#d3ffec" strokeWidth="2" />
  </svg>;
}

export function DragReturnCue({ rect, uid }: { rect: Rect; uid: number }) {
  const { w, h, style } = geometry(rect, 3);
  const mx = Math.round(w / 2), y = h - 2;
  const corners = `M 3 ${h - 14} V ${y} H ${mx - 11} M ${w - 3} ${h - 14} V ${y} H ${mx + 11}`;
  const arrow = `M ${mx + 6} ${y + 4} H ${mx - 5} l 4 -3 M ${mx - 5} ${y + 4} l 4 3`;
  return typeof document === 'undefined' ? null : createPortal(
    <svg className="wcw-review-drag-cue wcw-review-return" data-qa-drag-return={uid} style={style}
      viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      <path d={corners} fill="none" stroke="#4a282c" strokeWidth="4" />
      <path d={corners} fill="none" stroke="#cf8d85" strokeWidth="2" />
      <path d={arrow} fill="none" stroke="#49292f" strokeWidth="4" />
      <path d={arrow} fill="none" stroke="#f4b5a9" strokeWidth="2" />
    </svg>, document.body,
  );
}
