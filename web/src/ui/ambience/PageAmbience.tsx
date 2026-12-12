import { type CSSProperties, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSkin } from '../SkinProvider';
import { reducedMotion } from '../theme';
import './ambience.css';

/**
 * Hoạt ảnh nền theo skin, vẽ sau nội dung (z-index -1, không bắt chuột):
 * - Anh đào: thỉnh thoảng có cơn gió, cánh hoa và bông hoa đung đưa rơi xuống thảm cỏ, ngọn cỏ ngả theo gió.
 * - Royal Crimson: tia lấp lánh trên vương miện, rương, góc vàng, cờ và dải ốp; thỉnh thoảng quân vua
 *   hoặc hậu (có khi cả hai) nhảy lon ton ngang qua dải ốp dưới đáy.
 * Tắt hẳn khi bật giảm chuyển động (cài đặt trong game hoặc của máy) và không mở màn mới khi tab bị ẩn.
 */

export const GUST = { first: 4000, every: [14000, 26000] as const, length: 10000 };
export const WALK = { first: 9000, every: [28000, 50000] as const, length: 17000 };

type Random = () => number;

/** Số ngẫu nhiên có hạt giống, để mỗi cơn gió rải cánh hoa khác nhau nhưng ổn định trong một lần vẽ. */
function seeded(seed: number): Random {
  let a = Math.floor(seed * 2 ** 31) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Burst = { n: number; seed: number };

/** Mở một "màn" (cơn gió, lượt đi dạo) sau first ms, kéo dài length ms, rồi nghỉ một khoảng ngẫu nhiên trong every. */
function useBursts(first: number, every: readonly [number, number], length: number, random: Random): Burst | null {
  const [burst, setBurst] = useState<Burst | null>(null);
  const [lo, hi] = every;
  useEffect(() => {
    let n = 0;
    let timer = 0;
    const next = () => { timer = window.setTimeout(start, lo + random() * (hi - lo)); };
    const end = () => { setBurst(null); next(); };
    const start = () => {
      if (document.hidden) { next(); return; }
      n += 1;
      setBurst({ n, seed: random() });
      timer = window.setTimeout(end, length);
    };
    timer = window.setTimeout(start, first);
    return () => window.clearTimeout(timer);
  }, [first, lo, hi, length, random]);
  return burst;
}

const vars = (v: Record<string, string>) => v as CSSProperties;

const SAKURA = '/art/skins/sakura-blossom/';
const FALLERS = ['fx-petal-1.png', 'fx-petal-2.png', 'fx-petal-3.png', 'fx-petal-1.png', 'fx-blossom.png'];

function SakuraWind({ random }: { random: Random }) {
  const gust = useBursts(GUST.first, GUST.every, GUST.length, random);
  let fall = null;
  if (gust) {
    const r = seeded(gust.seed);
    // Phần lớn rơi từ cành lớn góc trên trái, số còn lại từ khắp mép trên.
    const items = Array.from({ length: 20 }, (_, i) => {
      const fromBranch = r() < 0.65;
      return {
        src: SAKURA + FALLERS[Math.floor(r() * FALLERS.length)],
        x: fromBranch ? r() * 32 : r() * 95,
        y: fromBranch ? 4 + r() * 22 : -4,
        dx: 10 + r() * 26,
        d: 4.2 + r() * 2.4,
        w: r() * 2.6 + i * 0.03,
        s: 0.9 + r() * 0.9,
        r: (r() < 0.5 ? -1 : 1) * (200 + r() * 300),
      };
    });
    fall = (
      <div className="wca-fall" key={gust.n}>
        {items.map((p, i) => (
          <i key={i} style={vars({ '--x': `${p.x.toFixed(1)}vw`, '--y': `${p.y.toFixed(1)}vh`, '--dx': `${p.dx.toFixed(1)}vw`,
            '--d': `${p.d.toFixed(2)}s`, '--w': `${p.w.toFixed(2)}s`, '--s': `${p.s.toFixed(2)}s`, '--r': `${p.r.toFixed(0)}deg` })}>
            <img src={p.src} alt="" />
          </i>
        ))}
      </div>
    );
  }
  return (
    <div className="wca wca-sakura" data-gust={gust ? '' : undefined} aria-hidden="true">
      <div className="wca-grass" />
      {fall}
    </div>
  );
}

/** Vị trí tia lấp lánh trên từng món vàng, tính theo % khung ảnh (đo trên ảnh trong web/public/art/skins/royal-crimson). */
const GLINTS: Record<string, [number, number][]> = {
  crown: [[52, 4], [26, 13], [76, 14], [36, 46], [90, 58]],
  chest: [[39, 43], [72, 27], [48, 66], [17, 52], [91, 93]],
  'corner-tl': [[17, 14], [52, 7], [72, 18], [22, 64]],
  'corner-tr': [[83, 14], [48, 7], [28, 18], [78, 64]],
  'banner-l': [[48, 18], [95, 4], [29, 54], [48, 71]],
  'banner-r': [[48, 18], [5, 4], [71, 54], [48, 71]],
  frieze: [[6, 12], [21, 12], [37, 12], [55, 12], [70, 12], [86, 12], [97, 12]],
};
// Chu kỳ và độ trễ riêng cho từng tia để lúc nào cũng có vài tia sáng lên, không tia nào cùng nhịp.
const glintTiming = (i: number) => ({ '--d': `${(5 + ((i * 7) % 9) * 0.5).toFixed(1)}s`, '--w': `-${((i * 2.3) % 8).toFixed(1)}s` });

const CRIMSON = '/art/skins/royal-crimson/';

function CrimsonSparkle({ random }: { random: Random }) {
  const walk = useBursts(WALK.first, WALK.every, WALK.length, random);
  let walkers = null;
  if (walk) {
    const r = seeded(walk.seed);
    const side = r() < 0.5 ? 'w' : 'b';
    const roll = r();
    const pieces = roll < 0.4 ? ['k'] : roll < 0.8 ? ['q'] : ['k', 'q'];
    const dir = r() < 0.5 ? 'ltr' : 'rtl';
    walkers = (
      <div className="wca-walk" data-dir={dir} key={walk.n}>
        {pieces.map((p, i) => (
          <i key={p} style={vars({ '--gap': `${i * 92}px` })}>
            <img src={`${CRIMSON}pieces/${side}${p}.png`} alt="" />
          </i>
        ))}
      </div>
    );
  }
  let n = 0;
  return (
    <div className="wca wca-crimson" aria-hidden="true">
      {Object.entries(GLINTS).map(([at, spots]) => (
        <div key={at} className={`wca-at wca-at-${at}`}>
          {spots.map(([x, y]) => {
            n += 1;
            return <i key={`${x}-${y}`} style={vars({ left: `${x}%`, top: `${y}%`, ...glintTiming(n) } as Record<string, string>)} />;
          })}
        </div>
      ))}
      {walkers}
    </div>
  );
}

function useStill() {
  const [still, setStill] = useState(() => reducedMotion());
  useEffect(() => {
    const update = () => setStill(reducedMotion());
    const watch = new MutationObserver(update);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    query?.addEventListener?.('change', update);
    return () => { watch.disconnect(); query?.removeEventListener?.('change', update); };
  }, []);
  return still;
}

export default function PageAmbience({ random = Math.random }: { random?: Random }) {
  const { skin } = useSkin();
  const still = useStill();
  if (still) return null;
  if (skin.id === 'sakura-blossom') return createPortal(<SakuraWind random={random} />, document.body);
  if (skin.id === 'royal-crimson') return createPortal(<CrimsonSparkle random={random} />, document.body);
  return null;
}
