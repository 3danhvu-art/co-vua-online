import type { CardCode } from 'shared';
import type { CardCategory } from '../ui/game-data';

export type HandSnapshot = {
  hand: readonly CardCode[];
  deckCount: number;
  played: number;
  queueCount: number;
};

export type HandReconcile = {
  uids: number[];
  drawnUids: number[];
  overflowCount: number;
};

export type PixelDot = {
  x: number;
  y: number;
  size: number;
  gold: boolean;
};

/** Kiểm tra tùy chọn giảm chuyển động của hệ điều hành hoặc cài đặt WeirdChess. */
export function isReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return true;
  const { motion, moveEffects } = document.documentElement.dataset;
  if (motion === 'reduce' || moveEffects === 'off') return true;
  return typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Đối chiếu danh sách lá trước/sau để giữ nguyên ID DOM của các lá còn lại
 * và chỉ đánh dấu hoạt ảnh rút/lật cho các lá thực sự mới rút trong ván đang chạy.
 */
export function reconcileHandUids(
  prev: HandSnapshot | null,
  prevUids: readonly number[],
  next: HandSnapshot,
  allocUid: () => number,
  allowAnimate: boolean,
): HandReconcile {
  if (!prev) {
    const uids = next.hand.map(() => allocUid());
    return {
      uids,
      drawnUids: allowAnimate ? [...uids] : [],
      overflowCount: 0,
    };
  }

  // Đổi bài từ hàng chờ: thay đúng ô bị đổi bằng UID mới.
  if (next.queueCount < prev.queueCount && next.hand.length === prev.hand.length) {
    const uids: number[] = [];
    const drawnUids: number[] = [];
    for (let i = 0; i < next.hand.length; i++) {
      if (prev.hand[i] === next.hand[i] && prevUids[i] !== undefined) {
        uids.push(prevUids[i]!);
      } else {
        const uid = allocUid();
        uids.push(uid);
        if (allowAnimate) drawnUids.push(uid);
      }
    }
    return { uids, drawnUids, overflowCount: 0 };
  }

  const newFromDeck = Math.max(0, prev.deckCount - next.deckCount);
  const addedToQueue = Math.max(0, next.queueCount - prev.queueCount);
  const drawnToHand = Math.max(0, newFromDeck - addedToQueue);
  const keepCount = Math.max(0, next.hand.length - drawnToHand);

  const uids: number[] = [];
  const drawnUids: number[] = [];
  let p = 0;

  for (let i = 0; i < keepCount; i++) {
    const targetCode = next.hand[i]!;
    let found = -1;
    for (let j = p; j < prev.hand.length; j++) {
      if (prev.hand[j] === targetCode && prevUids[j] !== undefined) {
        found = j;
        break;
      }
    }
    if (found >= 0) {
      uids.push(prevUids[found]!);
      p = found + 1;
    } else {
      uids.push(allocUid());
    }
  }

  for (let i = keepCount; i < next.hand.length; i++) {
    const uid = allocUid();
    uids.push(uid);
    if (allowAnimate) drawnUids.push(uid);
  }

  return {
    uids,
    drawnUids,
    overflowCount: allowAnimate ? addedToQueue : 0,
  };
}

/** Tính các chấm pixel rời rạc dọc đường cong Bézier từ lá/ô nguồn tới tâm ngắm. */
export function pixelBezierDots(
  ax: number,
  ay: number,
  tx: number,
  ty: number,
  phase: number,
  isLocked: boolean,
): PixelDot[] {
  const mx = (ax + tx) / 2;
  const my = Math.min(ay, ty) - 42;
  const steps = 14;
  const dots: PixelDot[] = [];
  for (let i = 0; i < steps; i++) {
    const t = (i + phase) / steps;
    if (t > 1) continue;
    const omt = 1 - t;
    const x = omt * omt * ax + 2 * omt * t * mx + t * t * tx;
    const y = omt * omt * ay + 2 * omt * t * my + t * t * ty;
    dots.push({
      x: Math.round(x),
      y: Math.round(y),
      size: isLocked ? 6 : 4,
      gold: i % 2 !== 0,
    });
  }
  return dots;
}

const canAnimate = (el: Element | null | undefined): el is HTMLElement =>
  !!el && typeof (el as HTMLElement).animate === 'function' && !isReducedMotion();

/** Ghi nhận tọa độ hiện tại của các khe bài để chạy FLIP khi số lá đổi. */
export function snapshotSlotRects(container: HTMLElement | null, attr: string): Map<string, DOMRect> {
  const map = new Map<string, DOMRect>();
  if (!container) return map;
  for (const node of container.querySelectorAll<HTMLElement>(`[${attr}]`)) {
    const key = node.getAttribute(attr);
    if (key) map.set(key, node.getBoundingClientRect());
  }
  return map;
}

/** Trượt ngang mượt (FLIP) các lá đang có sẵn trên tay khi thêm/bớt lá. */
export function applyFlipSlots(
  container: HTMLElement | null,
  attr: string,
  before: ReadonlyMap<string, DOMRect>,
): void {
  if (!container || isReducedMotion()) return;
  for (const node of container.querySelectorAll<HTMLElement>(`[${attr}]`)) {
    if (typeof node.animate !== 'function') continue;
    const key = node.getAttribute(attr);
    if (!key) continue;
    const oldR = before.get(key);
    if (!oldR) continue;
    const newR = node.getBoundingClientRect();
    const dx = oldR.left - newR.left;
    const dy = oldR.top - newR.top;
    if (Math.hypot(dx, dy) < 0.5) continue;
    node.animate(
      [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
      { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
  }
}

/** Hoạt ảnh Kiểu 1: lá mới bay từ góc bộ bài kèm lật 3D trục Y từ mặt sau sang mặt trước. */
export function animateDrawCard(
  motionEl: HTMLElement | null,
  flipperEl: HTMLElement | null,
  slotEl: HTMLElement | null,
  origin: { x: number; y: number },
  delayMs: number,
): () => void {
  if (!canAnimate(motionEl) || !canAnimate(flipperEl) || !slotEl) return () => {};
  const dest = slotEl.getBoundingClientRect();
  if (!dest.width || !dest.height) return () => {};
  const dx = origin.x - (dest.left + dest.width / 2);
  const dy = origin.y - (dest.top + dest.height / 2);

  const flyAnim = motionEl.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) scale(0.42)`, opacity: 0 },
      { transform: `translate(${dx * 0.52}px, ${dy * 0.45 - 40}px) scale(0.84)`, opacity: 1, offset: 0.45 },
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
    ],
    { duration: 340, delay: delayMs, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' },
  );

  const flipAnim = flipperEl.animate(
    [
      { transform: 'rotateY(180deg)' },
      { transform: 'rotateY(180deg)', offset: 0.34 },
      { transform: 'rotateY(0deg)', offset: 0.85 },
      { transform: 'rotateY(0deg)' },
    ],
    { duration: 340, delay: delayMs, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' },
  );

  let timer: number | undefined;
  flyAnim.onfinish = () => {
    slotEl.classList.add('wcw-card-landed');
    timer = window.setTimeout(() => slotEl.classList.remove('wcw-card-landed'), 280);
  };

  return () => {
    flyAnim.cancel();
    flipAnim.cancel();
    if (timer !== undefined) window.clearTimeout(timer);
    slotEl.classList.remove('wcw-card-landed');
  };
}

/** Khi tay đủ 5 lá, phóng lá úp trung tính bay về nút Hàng chờ đổi và chớp viền vàng. */
export function spawnOverflowFlyers(
  tableEl: HTMLElement | null,
  backSrc: string,
  count: number,
): void {
  if (!tableEl || count <= 0 || isReducedMotion() || typeof document === 'undefined') return;
  const originEl = tableEl.querySelector<HTMLElement>('.wc-energy') ?? tableEl.querySelector<HTMLElement>('.wcw-card-bottom');
  const queueBtn = document.querySelector<HTMLElement>('[data-queue-btn="true"]');
  if (!originEl || !queueBtn) return;

  const startR = originEl.getBoundingClientRect();
  const endR = queueBtn.getBoundingClientRect();
  if (!startR.width || !endR.width) return;

  const total = Math.min(count, 3);
  for (let i = 0; i < total; i++) {
    const flyer = document.createElement('img');
    flyer.className = 'wcw-overflow-flyer';
    flyer.src = backSrc;
    flyer.alt = '';
    flyer.style.left = `${startR.left + startR.width / 2 - 17}px`;
    flyer.style.top = `${startR.top + startR.height / 2 - 24}px`;
    document.body.appendChild(flyer);

    if (typeof flyer.animate !== 'function') {
      flyer.remove();
      continue;
    }

    const dx = endR.left + endR.width / 2 - (startR.left + startR.width / 2);
    const dy = endR.top + endR.height / 2 - (startR.top + startR.height / 2);
    const anim = flyer.animate(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 32}px) scale(0.92)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.55)`, opacity: 0.25 },
      ],
      { duration: 340, delay: i * 85, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
    const cleanup = () => {
      flyer.remove();
      queueBtn.classList.remove('wcw-queue-pulse');
      void queueBtn.offsetWidth;
      queueBtn.classList.add('wcw-queue-pulse');
    };
    anim.onfinish = cleanup;
    window.setTimeout(() => flyer.remove(), 520 + i * 85);
  }
}

/** Chớp khung pixel gọn tại điểm thả khi đánh lá thành công. */
export function spawnCastPing(x: number, y: number, category: CardCategory): void {
  if (isReducedMotion() || typeof document === 'undefined') return;
  const ping = document.createElement('div');
  ping.className = 'wcw-cast-ping';
  ping.dataset.category = category;
  ping.style.left = `${x}px`;
  ping.style.top = `${y}px`;
  document.body.appendChild(ping);
  window.setTimeout(() => ping.remove(), 300);
}

const CAT_FALLBACK: Record<CardCategory, string> = {
  control: '#f2b738',
  debuff: '#b975ff',
  buff: '#4ac0ff',
  support: '#45de90',
  tile: '#f05b76',
  special: '#cfd6e2',
};

function cssToken(name: string, fallback: string): string {
  if (typeof document === 'undefined' || typeof getComputedStyle !== 'function') return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

/**
 * Phóng vệt sao chổi pixel theo đường cong Bézier (~190ms) từ khe bài tới các ô mục tiêu trên bàn cờ,
 * khớp nhịp `visualDelay: 180ms` của WeirdVfx trước khi hiệu ứng trên ô nổ ra.
 */
export function spawnCastTrail(
  from: { x: number; y: number },
  targets: readonly { x: number; y: number }[],
  category: CardCategory,
): void {
  if (isReducedMotion() || typeof document === 'undefined' || !targets.length) return;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (!(vw > 0 && vh > 0)) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'wcw-cast-trail';
  canvas.width = vw;
  canvas.height = vh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  document.body.appendChild(canvas);
  const catCol = cssToken(`--card-cat-${category}`, CAT_FALLBACK[category]);
  const hiCol = cssToken('--card-gold-hi', '#fff0b5');
  const inkCol = cssToken('--card-bar-bg', '#17110d');
  const dur = 190;
  const start = performance.now();
  let rafId = 0;

  const done = () => {
    if (rafId) cancelAnimationFrame(rafId);
    canvas.remove();
  };
  const cleanupTimer = window.setTimeout(done, 340);

  const draw = (now: number) => {
    if (!canvas.isConnected) return;
    const u = Math.min(1, (now - start) / dur);
    ctx.clearRect(0, 0, vw, vh);
    ctx.imageSmoothingEnabled = false;

    for (const to of targets) {
      const mx = (from.x + to.x) / 2;
      const my = Math.min(from.y, to.y) - 56;
      const bez = (t: number) => {
        const k = 1 - t;
        return {
          x: Math.round((k * k * from.x + 2 * k * t * mx + t * t * to.x) / 2) * 2,
          y: Math.round((k * k * from.y + 2 * k * t * my + t * t * to.y) / 2) * 2,
        };
      };

      // Launch sparkle at hand origin in first frames
      if (u < 0.35) {
        const s = Math.round((1 - u / 0.35) * 8);
        ctx.fillStyle = inkCol;
        ctx.fillRect(Math.round(from.x) - s - 1, Math.round(from.y) - 2, (s + 1) * 2, 4);
        ctx.fillStyle = hiCol;
        ctx.fillRect(Math.round(from.x) - s, Math.round(from.y) - 1, s * 2, 2);
      }

      // Stepped pixel comet trail
      const head = bez(u);
      for (let t = 6; t >= 0; t--) {
        const tu = Math.max(0, u - t * 0.055);
        const pt = bez(tu);
        const sz = t === 0 ? 8 : t <= 2 ? 6 : 4;
        const half = sz >> 1;
        ctx.globalAlpha = t === 0 ? 1 : Math.max(0.2, 1 - t * 0.14);
        ctx.fillStyle = inkCol;
        ctx.fillRect(pt.x - half - 2, pt.y - half - 2, sz + 4, sz + 4);
        ctx.fillStyle = t <= 1 ? hiCol : catCol;
        ctx.fillRect(pt.x - half, pt.y - half, sz, sz);
      }
      ctx.globalAlpha = 1;

      if (u >= 0.85) {
        const r = 10 + Math.round(((u - 0.85) / 0.15) * 14);
        ctx.strokeStyle = catCol;
        ctx.lineWidth = 2;
        ctx.strokeRect(head.x - r, head.y - r, r * 2, r * 2);
      }
    }

    if (u < 1) {
      rafId = requestAnimationFrame(draw);
    } else {
      window.clearTimeout(cleanupTimer);
      done();
    }
  };

  rafId = requestAnimationFrame(draw);
}

/** Phóng vệt sao chổi từ lá bài đang chọn (hoặc quạt bài) tới các ô `data-sq` (hoặc giữa bàn cờ). */
export function castTrailFromCard(
  handIndex: number | null,
  targetSquares: readonly string[],
  category: CardCategory,
): void {
  if (isReducedMotion() || typeof document === 'undefined') return;
  const slotEl = handIndex !== null
    ? document.querySelector<HTMLElement>(`.wcw-card-slot[data-hand-index="${handIndex}"]`)
    : null;
  const fallbackFan = document.querySelector<HTMLElement>('.wcw-card-fan');
  const originRect = (slotEl ?? fallbackFan)?.getBoundingClientRect();
  const boardRect = document.querySelector<HTMLElement>('.wcw-card-surface .wcb')?.getBoundingClientRect();
  if (!originRect || !originRect.width) return;

  const from = { x: originRect.left + originRect.width / 2, y: originRect.top + originRect.height * 0.32 };
  const pts: { x: number; y: number }[] = [];
  for (const sq of targetSquares) {
    const r = document.querySelector<HTMLElement>(`.wcw-card-surface [data-sq="${sq}"]`)?.getBoundingClientRect();
    if (r && r.width) pts.push({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  }
  if (!pts.length && boardRect && boardRect.width) {
    pts.push({ x: boardRect.left + boardRect.width / 2, y: boardRect.top + boardRect.height / 2 });
  }
  if (pts.length) spawnCastTrail(from, pts, category);
}

/** Đàn hồi lá kéo về lại đúng khe tay bài nếu hủy hoặc thả sai ô. */
export function springReturnCard(
  sourceEl: HTMLElement | null,
  fromX: number,
  fromY: number,
  targetSlot: HTMLElement | null,
): void {
  if (!sourceEl || !targetSlot || isReducedMotion() || typeof document === 'undefined') return;
  const destR = targetSlot.getBoundingClientRect();
  if (!destR.width || !destR.height || typeof HTMLElement === 'undefined') return;

  const clone = sourceEl.cloneNode(true) as HTMLElement;
  const flyer = document.createElement('div');
  flyer.className = 'wcw-return-flyer';
  flyer.style.left = `${destR.left}px`;
  flyer.style.top = `${destR.top}px`;
  flyer.style.width = `${destR.width}px`;
  flyer.style.height = `${destR.height}px`;
  flyer.appendChild(clone);
  document.body.appendChild(flyer);

  if (typeof flyer.animate !== 'function') {
    flyer.remove();
    return;
  }

  const dx = fromX - (destR.left + destR.width / 2);
  const dy = fromY - (destR.top + destR.height / 2);
  const anim = flyer.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) scale(1.03)` },
      { transform: 'translate(0, 0) scale(1)' },
    ],
    { duration: 190, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  );
  anim.onfinish = () => flyer.remove();
  window.setTimeout(() => flyer.remove(), 240);
}
