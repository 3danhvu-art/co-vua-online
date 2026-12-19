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
  removedIndex?: number,
): HandReconcile {
  if (!prev) {
    const uids = next.hand.map(() => allocUid());
    return {
      uids,
      drawnUids: allowAnimate ? [...uids] : [],
      overflowCount: 0,
    };
  }

  // The local committed action identifies the physical slot even when adjacent cards share a code.
  if (removedIndex !== undefined && Number.isInteger(removedIndex) && removedIndex >= 0 &&
      removedIndex < prev.hand.length && prevUids.length === prev.hand.length) {
    const kept = prev.hand.filter((_, index) => index !== removedIndex);
    if (kept.length <= next.hand.length && kept.every((code, index) => code === next.hand[index])) {
      const arrivals = next.hand.slice(kept.length).map(() => allocUid());
      return {
        uids: [...prevUids.filter((_, index) => index !== removedIndex), ...arrivals],
        drawnUids: allowAnimate ? arrivals : [],
        overflowCount: allowAnimate ? Math.max(0, next.queueCount - prev.queueCount) : 0,
      };
    }
  }

  // A real queue replacement/auto-refill removes one slot and appends the new face.
  // Preserve the shifted survivors instead of replaying a flip on every later slot.
  if (next.queueCount < prev.queueCount && next.hand.length === prev.hand.length) {
    const unchanged=prev.hand.every((c,i)=>c===next.hand[i]);
    if (!unchanged && next.hand.length>0) {
      const index=prev.hand.findIndex((_,remove)=>prev.hand.filter((_,i)=>i!==remove)
        .every((c,i)=>c===next.hand[i]));
      if(index>=0&&prevUids.length===prev.hand.length) {
        const drawn=allocUid();
        return {uids:[...prevUids.filter((_,i)=>i!==index),drawn],drawnUids:allowAnimate?[drawn]:[],overflowCount:0};
      }
    }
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

/** Own-hand FLIP keeps native hover transform and starts again at the currently painted position. */
export function createHandReflow() {
  let painted = new Map<string, DOMRect>();
  const active = new Map<string, Animation>();
  let raf = 0;
  const read = (container: HTMLElement) => snapshotSlotRects(container, 'data-uid');
  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    for (const animation of active.values()) animation.cancel();
    active.clear();
  };
  const measure = (container: HTMLElement) => { painted = read(container); };
  return {
    measure,
    stop,
    update(container: HTMLElement, animate: boolean) {
      const before = painted;
      stop();
      if (animate && !isReducedMotion()) {
        for (const node of container.querySelectorAll<HTMLElement>('.wcw-card-slot[data-uid]')) {
          const uid = node.dataset.uid!;
          const old = before.get(uid);
          if (!old || !canAnimate(node)) continue;
          const end = node.getBoundingClientRect();
          const dx = old.left - end.left;
          const dy = old.top - end.top;
          if (Math.hypot(dx, dy) < .5) continue;
          const animation = node.animate([
            { translate: `${dx}px ${dy}px` }, { translate: '0px 0px' },
          ], { duration: 248, easing: 'cubic-bezier(.31,.61,.35,1)', fill: 'backwards' });
          active.set(uid, animation);
          animation.onfinish = () => {
            if (active.get(uid) === animation) {
              active.delete(uid);
              measure(container);
            }
          };
        }
      }
      measure(container);
      const sample = () => {
        raf = 0;
        if (!container.isConnected || isReducedMotion()) { stop(); return; }
        measure(container);
        if (active.size) raf = requestAnimationFrame(sample);
      };
      if (active.size) raf = requestAnimationFrame(sample);
    },
  };
}

export const HAND_DRAW_MS = 340;
export const HAND_DRAW_STAGGER_MS = 80;

const svgNS = 'http://www.w3.org/2000/svg';
function svgNode<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) {
  const node = document.createElementNS(svgNS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
}

/** A receiving cue only exists for a real newly received own slot. */
function receivingSlot(slot: HTMLElement, box: DOMRect, delay: number): () => void {
  const pad = 3;
  const width = Math.round(box.width) + 2 * pad;
  const height = Math.round(box.height) + 2 * pad + 5;
  const left = 1, right = width - 2, top = 1, bottom = height - 7, mid = Math.floor(width / 2);
  const layer = svgNode('svg', { viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true', focusable: 'false',
    'data-receiving-slot': slot.dataset.uid ?? '', 'data-receiving-delay': delay, 'shape-rendering': 'crispEdges' });
  layer.classList.add('wcw-receiving-slot');
  Object.assign(layer.style, { position: 'fixed', left: `${Math.round(box.left) - pad}px`, top: `${Math.round(box.top) - pad}px`,
    width: `${width}px`, height: `${height}px`, zIndex: '40', pointerEvents: 'none', overflow: 'visible', opacity: '0' });
  const d = `M ${left} ${top + 7} V ${top} H ${left + 7} M ${right - 7} ${top} H ${right} V ${top + 7}
    M ${left} ${bottom - 9} V ${bottom} H ${left + 8} M ${right - 8} ${bottom} H ${right} V ${bottom - 9}
    M ${mid - 13} ${height - 5} H ${mid + 13}`;
  layer.append(svgNode('path', { d, fill: 'none', stroke: '#183e4a', 'stroke-width': 3 }),
    svgNode('path', { d, fill: 'none', stroke: '#79c9c9', 'stroke-width': 1 }),
    svgNode('rect', { x: mid - 12, y: height - 5, width: 24, height: 1, fill: '#a9eee4' }));
  const pips = [-1, 1].map((dir) => {
    const pixel = svgNode('rect', { x: mid + dir * 11 - 1, y: height - 6, width: 3, height: 3, fill: '#cff8eb' });
    layer.append(pixel);
    return { dir, pixel };
  });
  if (typeof layer.animate !== 'function') return () => {};
  document.body.append(layer);
  const arrive = HAND_DRAW_MS;
  const duration = arrive + 124;
  const timing: KeyframeAnimationOptions = { duration, delay, fill: 'both', easing: 'linear' };
  const anim = layer.animate([
    { opacity: 0, offset: 0, easing: 'cubic-bezier(.24,.55,.37,1)' },
    { opacity: .94, offset: 86 / duration },
    { opacity: .81, offset: (arrive - 34) / duration },
    { opacity: 1, offset: (arrive + 12) / duration, easing: 'cubic-bezier(.27,.63,.33,1)' },
    { opacity: 0, offset: 1 },
  ], timing);
  const close = pips.map(({ dir, pixel }) => pixel.animate([
    { opacity: 0, transform: 'translateX(0px)', offset: 0 },
    { opacity: 0, transform: 'translateX(0px)', offset: (arrive - 55) / duration },
    { opacity: 1, transform: 'translateX(0px)', offset: (arrive - 26) / duration, easing: 'cubic-bezier(.18,.52,.33,1)' },
    { opacity: 1, transform: `translateX(${dir * -10}px)`, offset: (arrive + 28) / duration },
    { opacity: 0, transform: `translateX(${dir * -10}px)`, offset: 1 },
  ], timing));
  const clear = () => {
    window.removeEventListener('resize', clear);
    window.removeEventListener('scroll', clear, true);
    layer.remove();
    for (const running of [anim, ...close]) if (running.playState !== 'finished' && running.playState !== 'idle') running.cancel();
  };
  anim.onfinish = clear;
  window.addEventListener('resize', clear, { once: true, passive: true });
  window.addEventListener('scroll', clear, { once: true, capture: true, passive: true });
  return clear;
}

/** Physical deck pickup, short lift, neutral back → face, and final seating. */
export function animateDrawCard(
  motionEl: HTMLElement | null,
  flipperEl: HTMLElement | null,
  slotEl: HTMLElement | null,
  origin: { x: number; y: number },
  delayMs: number,
  receive = true,
): () => void {
  if (!canAnimate(motionEl) || !canAnimate(flipperEl) || !slotEl) return () => {};
  const dest = slotEl.getBoundingClientRect();
  if (!dest.width || !dest.height) return () => {};
  const dx = origin.x - (dest.left + dest.width / 2);
  const dy = origin.y - (dest.top + dest.height / 2);
  const at = (x: number, y: number, scale: number, angle: number) => `translate(${x}px, ${y}px) scale(${scale}) rotate(${angle}deg)`;
  const options: KeyframeAnimationOptions = { duration: HAND_DRAW_MS, delay: delayMs, easing: 'linear', fill: 'backwards' };
  slotEl.setAttribute('data-review-drawing', '');
  const flight = motionEl.animate([
    { transform: at(dx, dy, .56, 0), opacity: delayMs ? 0 : 1, offset: 0 },
    // A later card stays in the existing deck stack until its own takeoff.
    { transform: at(dx, dy, .56, 0), opacity: 1, offset: .012 },
    { transform: at(dx - 4, dy - 12, .66, -3), opacity: 1, offset: .22, easing: 'cubic-bezier(.18,.68,.36,1)' },
    { transform: at(dx * .38, dy - 17, .98, 2), opacity: 1, offset: .52, easing: 'cubic-bezier(.19,.68,.28,1)' },
    { transform: at(1, -8, 1.06, -1), opacity: 1, offset: .75, easing: 'cubic-bezier(.24,.73,.30,1)' },
    { transform: at(0, 2, 1.01, 0), opacity: 1, offset: .91 },
    { transform: at(0, 0, 1, 0), opacity: 1, offset: 1 },
  ], options);
  const flip = flipperEl.animate([
    { transform: 'rotateY(180deg)', offset: 0 },
    { transform: 'rotateY(180deg)', offset: .34, easing: 'cubic-bezier(.24,.5,.7,1)' },
    { transform: 'rotateY(94deg)', offset: .53 },
    { transform: 'rotateY(0deg)', offset: .73 },
    { transform: 'rotateY(0deg)', offset: 1 },
  ], options);
  const clearCue = receive ? receivingSlot(slotEl, dest, delayMs) : () => {};
  const landed = () => slotEl.removeAttribute('data-review-drawing');
  flight.onfinish = landed;
  return () => {
    flight.onfinish = null;
    flight.cancel();
    flip.cancel();
    clearCue();
    landed();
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

/** Accepted cast handoff; independent of targeting/drag feedback. Art from PR #80's stepped comet. */
export const CARD_CAST_MS = 190;
export type CardCastClock = { id: number; startAt: number };
const castFallback: Record<CardCategory, string> = {
  control: '#f2b738', debuff: '#b975ff', buff: '#4ac0ff', support: '#45de90', tile: '#f05b76', special: '#cfd6e2',
};
export function playConfirmedCardLaunch(
  id: number, hand: number, code: CardCode, targets: readonly string[] | null, category: CardCategory,
): { clock: CardCastClock; stop: () => void } | null {
  if (isReducedMotion()) return null;
  const slots=[...document.querySelectorAll<HTMLElement>(`.wcw-card-slot[data-hand-index="${hand}"]`)]
    .filter(s => s.querySelector<HTMLElement>('.wcw-gesture-card')?.dataset.card===code && s.getClientRects().length > 0);
  // Use an unambiguous active table only; don't borrow coordinates from another game/preview.
  if(slots.length!==1)return null;
  const slot=slots[0],table=slot.closest<HTMLElement>('.wcw-card-table');
  const grid=table?.querySelector<HTMLElement>('.wcw-card-surface .wcb');
  if(!table||!grid)return null;
  const origin=slot.getBoundingClientRect(),r=grid.getBoundingClientRect();
  if(!origin.width||!r.width)return null;
  const mark=targets?.find(s=>/^[a-h][1-8]$/.test(s));
  const chosen=mark ? grid.querySelector<HTMLElement>(`[data-sq="${mark}"]`)?.getBoundingClientRect() : null;
  if(mark && !chosen?.width)return null;
  const from={x:origin.left+origin.width/2,y:origin.top+origin.height*.32};
  const end=targets===null ? {...from} : {
    x: chosen ? chosen.left+chosen.width/2 : r.left+r.width/2,
    y: chosen ? chosen.top+chosen.height/2 : r.top+r.height/2,
  };
  const mx=(from.x+end.x)/2,my=Math.min(from.y,end.y)-40;
  const left=Math.max(0,Math.floor(Math.min(from.x,end.x)-36));
  const top=Math.max(0,Math.floor(my-36));
  const right=Math.min(window.innerWidth,Math.ceil(Math.max(from.x,end.x)+36));
  const bottom=Math.min(window.innerHeight,Math.ceil(Math.max(from.y,end.y)+36));
  if(right<=left||bottom<=top)return null;
  const canvas=document.createElement('canvas');
  canvas.className='wcw-cast-trail';
  canvas.dataset.cardCastId=String(id);
  canvas.setAttribute('aria-hidden','true');
  canvas.width=right-left;canvas.height=bottom-top;
  canvas.style.left=`${left}px`;canvas.style.top=`${top}px`;
  const ctx=canvas.getContext('2d');
  if(!ctx)return null;
  document.body.appendChild(canvas);
  const styles=getComputedStyle(table);
  const accent=styles.getPropertyValue(`--card-cat-${category}`).trim()||castFallback[category];
  const hi='#fff0b5', ink='#17110d';
  const startAt=performance.now();
  let raf=0;let timer=0;
  const stop=()=>{if(raf)cancelAnimationFrame(raf);if(timer)window.clearTimeout(timer);canvas.remove();};
  const p=(x:number,y:number,w:number,h:number,c:string,a=1)=>{
    ctx.globalAlpha=a;ctx.fillStyle=c;ctx.fillRect(Math.round(x-left),Math.round(y-top),w,h);
  };
  const draw=(now:number)=>{
    if(!canvas.isConnected||isReducedMotion()){stop();return;}
    const u=Math.min(1,(now-startAt)/CARD_CAST_MS);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if(u<.35 || targets===null) {
      // An accepted without a presented outcome spends the card, but never "hits" a square.
      const fade=1-u, w=Math.max(1,Math.round(7*fade));
      p(from.x-w-1,from.y-2,w*2+2,4,ink,fade);p(from.x-w,from.y-1,w*2,2,targets===null?'#ccced1':hi,fade);
    }
    if(targets!==null) {
      for(let t=6;t>=0;t--){
        const q=Math.max(0,u-t*.055),i=1-q,sz=t===0?8:t<=2?6:4;
        const x=Math.round((i*i*from.x+2*i*q*mx+q*q*end.x)/2)*2;
        const y=Math.round((i*i*from.y+2*i*q*my+q*q*end.y)/2)*2;
        const a=Math.max(.2,1-t*.14);
        p(x-sz/2-2,y-sz/2-2,sz+4,sz+4,ink,a);
        p(x-sz/2,y-sz/2,sz,sz,t<=1?hi:accent,a);
        // Intentionally no second target square ping: approved board art starts at the same deadline.
      }
    }
    ctx.globalAlpha=1;
    if(u>=1){stop();return;}
    raf=requestAnimationFrame(draw);
  };
  raf=requestAnimationFrame(draw);
  timer=window.setTimeout(stop,CARD_CAST_MS+100);
  return {clock:{id,startAt},stop};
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
