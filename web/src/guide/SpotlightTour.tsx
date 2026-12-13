import { useCallback, useEffect, useId, useMemo, useState } from 'react';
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

type Rect = { top: number; left: number; width: number; height: number };

const PAD = 6;

function measureTarget(selector?: string): Rect | null {
  if (!selector || typeof document === 'undefined') return null;
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return {
    top: Math.max(4, r.top - PAD),
    left: Math.max(4, r.left - PAD),
    width: Math.min(window.innerWidth - 8, r.width + PAD * 2),
    height: Math.min(window.innerHeight - 8, r.height + PAD * 2),
  };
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
  const inRouter = useInRouterContext();
  const titleId = useId();
  const [open, setOpen] = useState(() => enabled && !hasSeenTour(tourId));
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);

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

  // Cuộn mục tiêu vào khung nhìn và đo khung spotlight
  useEffect(() => {
    if (!open || !current) return;
    if (current.target) {
      const el = document.querySelector<HTMLElement>(current.target);
      el?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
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

  // Đặt thẻ gần dưới hoặc trên vùng spotlight trên màn hình rộng; mobile luôn neo đáy gọn gàng.
  let cardStyle: React.CSSProperties | undefined;
  if (rect && typeof window !== 'undefined' && window.innerWidth > 680) {
    const spaceBelow = window.innerHeight - (rect.top + rect.height);
    const placeBelow = spaceBelow >= 230 || rect.top < 200;
    const top = placeBelow
      ? Math.min(window.innerHeight - 220, rect.top + rect.height + 12)
      : Math.max(12, rect.top - 220);
    const left = Math.min(Math.max(16, rect.left), Math.max(16, window.innerWidth - 436));
    cardStyle = { top, left };
  }

  return (
    <div className="wct-layer" role="presentation">
      <div className="wct-scrim" onClick={finish} aria-hidden="true" />
      {rect && (
        <div
          className="wct-spotlight"
          aria-hidden="true"
          style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }}
        />
      )}
      <div
        className={`wct-card${cardStyle ? ' anchored' : ' centered'}`}
        style={cardStyle}
        role="dialog"
        aria-modal="true"
        aria-label={label}
      >
        <div className="wct-head">
          <span className="wct-step-count">
            {current.kicker ? `${current.kicker} · ` : ''}
            Bước {index + 1}/{activeSteps.length}
          </span>
          <button type="button" className="wct-skip" onClick={finish}>
            Để sau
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
              Trước
            </button>
          )}
          {!isLast ? (
            <button type="button" className="wc-btn primary" onClick={() => setIndex((i) => Math.min(activeSteps.length - 1, i + 1))}>
              Tiếp theo
            </button>
          ) : (
            <button type="button" className="wc-btn primary" onClick={finish}>
              Đã hiểu
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
