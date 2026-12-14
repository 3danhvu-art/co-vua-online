import { useCopy } from '../i18n/extended/useCopy';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useInRouterContext } from 'react-router';
import { hasSeenTour, markTourSeen, TOUR_RESET_EVENT } from './tourState';
import './tour.css';

export type TourStep = {
  id: string;
  /** CSS selector của khu vực cần highlight; bỏ trống sẽ hiển thị thẻ căn giữa. */
  target?: string;
  kicker?: string;
  title: string;
  body: string;
  tip?: string;
  /** Icon pixel (tùy chọn) hiển thị cạnh tiêu đề bước. */
  icon?: string;
  /** Đường dẫn gợi ý mở nhanh (tùy chọn, ví dụ /guide hoặc /weird-bot). */
  cta?: { label: string; to: string };
};

export type Rect = { top: number; left: number; width: number; height: number };

const PAD = 6;
const GAP = 14;
const MARGIN = 16;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));

/**
 * Tính vị trí thẻ hướng dẫn sao cho luôn nằm gọn 100% trong khung hình (không bị cắt đáy hay bắt người dùng cuộn),
 * ưu tiên đặt ở phía thoáng quanh khung spotlight (dưới → trên → trái → phải → căn giữa).
 */
export function computeCardPosition(
  rect: Rect,
  card: { width: number; height: number },
  viewport: { width: number; height: number },
): { top: number; left: number } {
  const cardW = Math.min(card.width, viewport.width - MARGIN * 2);
  const cardH = Math.min(card.height, viewport.height - MARGIN * 2);

  const spaceBelow = viewport.height - (rect.top + rect.height) - GAP - MARGIN;
  const spaceAbove = rect.top - GAP - MARGIN;
  const spaceLeft = rect.left - GAP - MARGIN;
  const spaceRight = viewport.width - (rect.left + rect.width) - GAP - MARGIN;

  let top: number;
  let left: number;

  if (spaceBelow >= cardH) {
    top = rect.top + rect.height + GAP;
    left = rect.left + (rect.width - cardW) / 2;
  } else if (spaceAbove >= cardH) {
    top = rect.top - cardH - GAP;
    left = rect.left + (rect.width - cardW) / 2;
  } else if (spaceLeft >= cardW && spaceLeft >= spaceRight) {
    top = rect.top + (rect.height - cardH) / 2;
    left = rect.left - cardW - GAP;
  } else if (spaceRight >= cardW) {
    top = rect.top + (rect.height - cardH) / 2;
    left = rect.left + rect.width + GAP;
  } else {
    top = (viewport.height - cardH) / 2;
    left = (viewport.width - cardW) / 2;
  }

  return {
    top: Math.round(clamp(top, MARGIN, viewport.height - cardH - MARGIN)),
    left: Math.round(clamp(left, MARGIN, viewport.width - cardW - MARGIN)),
  };
}

function measureTarget(selector?: string): Rect | null {
  if (!selector || typeof document === 'undefined') return null;
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  const top = Math.max(4, r.top - PAD);
  const left = Math.max(4, r.left - PAD);
  const bottom = Math.min(window.innerHeight - 4, r.bottom + PAD);
  const right = Math.min(window.innerWidth - 4, r.right + PAD);
  if (bottom <= top || right <= left) return null;
  return { top, left, width: right - left, height: bottom - top };
}

export function SpotlightTour({
  tourId,
  scope,
  label,
  steps,
  enabled = true,
  onComplete,
}: {
  /** Khóa lưu localStorage để chỉ tự bật lần đầu. */
  tourId: string;
  /** Nhóm reset ('weird' | 'account') để bắt sự kiện "Xem lại hướng dẫn". */
  scope: 'weird' | 'account';
  /** Nhãn aria-label cho dialog. */
  label: string;
  steps: readonly TourStep[];
  /** Tắt tạm nếu trang đang hiện dialog khác hoặc chưa sẵn sàng. */
  enabled?: boolean;
  onComplete?: () => void;
}) {
  const tr = useCopy();
  const inRouter = useInRouterContext();
  const titleId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(() => enabled && !hasSeenTour(tourId));
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [cardSize, setCardSize] = useState({ width: 420, height: 320 });

  // Khi tourId hoặc enabled thay đổi (chuyển chặng Setup → Deck → Match, hoặc đăng nhập user mới)
  useEffect(() => {
    if (!enabled) {
      setOpen(false);
      return;
    }
    const shouldOpen = !hasSeenTour(tourId);
    setOpen(shouldOpen);
    if (shouldOpen) setIndex(0);
  }, [tourId, enabled]);

  // Lắng nghe nút "Xem lại hướng dẫn"
  useEffect(() => {
    if (!enabled) return;
    const onReset = (e: Event) => {
      const detail = (e as CustomEvent<{ scope?: string }>).detail;
      if (detail?.scope === scope) {
        setIndex(0);
        setOpen(true);
      }
    };
    window.addEventListener(TOUR_RESET_EVENT, onReset);
    return () => window.removeEventListener(TOUR_RESET_EVENT, onReset);
  }, [scope, enabled]);

  // Lọc các bước có target đang hiện hoặc không yêu cầu target; luôn giữ ít nhất bước đầu để không bao giờ rỗng.
  const activeSteps = useMemo(() => {
    if (!open || typeof document === 'undefined') return steps;
    const matched = steps.filter((s) => !s.target || document.querySelector(s.target) !== null);
    return matched.length > 0 ? matched : steps;
  }, [open, steps]);

  const current = activeSteps[Math.min(index, activeSteps.length - 1)];

  const finish = useCallback(() => {
    markTourSeen(tourId);
    setOpen(false);
    onComplete?.();
  }, [tourId, onComplete]);

  // Chỉ cuộn khi mục tiêu thật sự nằm ngoài khung hình; sau đó đo khung spotlight
  useEffect(() => {
    if (!open || !current) return;
    if (current.target) {
      const el = document.querySelector<HTMLElement>(current.target);
      if (el) {
        const r = el.getBoundingClientRect();
        const outOfView = r.bottom <= 0 || r.top >= window.innerHeight || r.right <= 0 || r.left >= window.innerWidth;
        if (outOfView) el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
      }
    }
    const update = () => setRect(measureTarget(current.target));
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, current]);

  // Đo kích thước thật của thẻ sau khi nội dung bước hiện tại render xong để căn vị trí chính xác
  useLayoutEffect(() => {
    if (!open || !cardRef.current) return;
    const r = cardRef.current.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      setCardSize((prev) =>
        Math.abs(prev.width - r.width) < 1 && Math.abs(prev.height - r.height) < 1
          ? prev
          : { width: r.width, height: r.height },
      );
    }
  }, [open, index, current]);

  // Phím Esc để bỏ qua tour
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, finish]);

  if (!open || !current) return null;

  const isFirst = index === 0;
  const isLast = index >= activeSteps.length - 1;

  let cardStyle: React.CSSProperties | undefined;
  if (rect && typeof window !== 'undefined' && window.innerWidth > 680) {
    cardStyle = computeCardPosition(rect, cardSize, { width: window.innerWidth, height: window.innerHeight });
  }

  return (
    <div className="wct-layer" role="presentation">
      <div className={`wct-scrim${rect ? '' : ' dim'}`} onClick={finish} aria-hidden="true" />
      {rect && (
        <div
          className="wct-spotlight"
          aria-hidden="true"
          style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }}
        />
      )}
      <div
        ref={cardRef}
        className={`wct-card${cardStyle ? ' anchored' : ' centered'}`}
        style={cardStyle}
        role="dialog"
        aria-modal="true"
        aria-label={label}
      >
        <div className="wct-head">
          <span className="wct-step-count">
            {current.kicker ? `${current.kicker} · ` : ''}
            {tr("Bước")} {index + 1}/{activeSteps.length}
          </span>
          <button type="button" className="wct-skip" onClick={finish}>
            {tr("Để sau")}
          </button>
        </div>

        <div className="wct-title-row">
          {current.icon && <img className="px wct-icon" src={current.icon} alt="" width={36} height={36} />}
          <h2 id={titleId} className="wct-title">{current.title}</h2>
        </div>

        <p className="wct-body">{current.body}</p>
        {current.tip && <p className="wct-tip">{current.tip}</p>}

        {current.cta && (
          <div className="wct-cta-row">
            {inRouter ? (
              <Link className="wc-btn" to={current.cta.to} onClick={finish}>
                {current.cta.label}
              </Link>
            ) : (
              <a className="wc-btn" href={current.cta.to} onClick={finish}>
                {current.cta.label}
              </a>
            )}
          </div>
        )}

        <div className="wct-dots" aria-hidden="true">
          {activeSteps.map((s, i) => (
            <span key={s.id} className={`wct-dot${i === index ? ' on' : ''}`} />
          ))}
        </div>

        <div className="wct-actions">
          {!isFirst && (
            <button type="button" className="wc-btn" onClick={() => setIndex((i) => Math.max(0, i - 1))}>
              {tr("Trước")}
            </button>
          )}
          {!isLast ? (
            <button type="button" className="wc-btn primary" onClick={() => setIndex((i) => Math.min(activeSteps.length - 1, i + 1))}>
              {tr("Tiếp theo")}
            </button>
          ) : (
            <button type="button" className="wc-btn primary" onClick={finish}>
              {tr("Đã hiểu")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
