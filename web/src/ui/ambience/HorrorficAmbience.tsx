import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import './horrorfic-ambience.css';
import { isBoardPieceDragging } from './boardDrag';

/**
 * Hoạt ảnh nền Horrorfic Chess. Ảnh nền là một cảnh pixel 640x360 phủ kín khung nhìn (cover, neo đáy; máy tính
 * căn giữa, điện thoại lệch trái 8%), nên mọi hiệu ứng đặt theo toạ độ gốc của cảnh (x, y trong 640x360) và CSS
 * quy đổi sang khung nhìn (xem horrorfic-ambience.css). Toạ độ đo trên web/scripts/skin-decor/horrorfic_*.py.
 *
 * - Đêm (nghĩa địa): ba lớp sương trôi, mây lướt qua trăng, quầng trăng thở, đèn lồng và cửa sổ nhà nguyện
 *   chập chờn, ma trơi lơ lửng, lá khô rơi, mắt cú trong hốc cây chớp, mắt thần chết thỉnh thoảng loé. Thỉnh thoảng
 *   có sét (trời loé trắng, tia sét ở chân trời), một hồn ma trồi khỏi mộ hay hiện trong ô cửa nhà thờ đổ, đàn dơi.
 * - Ngày (thánh đường sụp đổ): tia nắng từ mái vỡ sáng lên rồi dịu, khói bốc từ than hồng, tàn lửa và tro bay,
 *   bụi trong nắng, nến lay, mắt bóng đen và quan tài nhấp nháy. Thỉnh thoảng đá vụn rơi, chuột chạy dọc nền dưới
 *   (dừng lại hít ngửi), quạ bay xuống đậu lên bộ xương vài giây rồi bay đi, nhện thả tơ từ mép tường.
 * - Rê chuột (hoặc chạm trên điện thoại) vào vật trong cảnh: thần chết loé mắt và lưỡi hái, bàn tay xương trồi
 *   khỏi huyệt, đèn lồng bùng sáng, dơi bay khỏi trăng, cú trợn mắt; bộ xương rêu sáng hốc mắt và rơi bụi rêu, bóng đen trừng
 *   mắt, quan tài mở mắt, trụ đá lăn rơi sỏi, nến bùng lên. Một quầng sáng nhẹ đi theo con trỏ trên nền.
 */

export type HorrorMode = 'day' | 'night';
type Random = () => number;

export const BATS = { first: 7000, every: [12000, 22000] as const, length: 7000 };
export const LIGHTNING = { first: 4000, every: [13000, 26000] as const, length: 1600 };
export const SPIRIT = { first: 10000, every: [15000, 28000] as const, length: 6000 };
export const DEBRIS = { first: 6000, every: [14000, 26000] as const, length: 4000 };
export const RAT = { first: 3500, every: [11000, 20000] as const, length: 7000 };
export const CROW = { first: 8000, every: [17000, 30000] as const, length: 9000 };
export const SPIDER = { first: 14000, every: [22000, 38000] as const, length: 8000 };
/** Một phản ứng khi rê chuột chạy trọn vẹn trong bấy nhiêu ms, rồi mới chạy lại được. */
export const POKE_MS = 2600;

/** Vật rê chuột được, theo toạ độ gốc của cảnh: tâm và bán kính. */
export const HOTSPOTS: Record<HorrorMode, Record<string, [number, number, number]>> = {
  night: {
    reaper: [121, 289, 17],
    grave: [213, 333, 15],
    lantern: [88, 196, 11],
    moon: [498, 64, 28],
    owl: [29.5, 229, 9],
  },
  day: {
    skeleton: [108, 262, 17],
    ghost: [142, 222, 16],
    coffin: [56, 326, 30],
    drum: [528, 326, 26],
    candles: [194, 166, 15],
  },
};

const vars = (v: Record<string, string | number>) => v as unknown as CSSProperties;
const at = (x: number, y: number, extra: Record<string, string | number> = {}) => vars({ '--x': x, '--y': y, ...extra });

/** Toạ độ con trỏ trên khung nhìn -> toạ độ gốc của cảnh (cùng công thức cover/neo đáy với CSS). */
export function toScene(clientX: number, clientY: number, w: number, h: number): [number, number] {
  const s = Math.max(w / 640, h / 360);
  const px = w <= 767 ? 0.08 : 0.5;
  const ox = (w - 640 * s) * px;
  return [(clientX - ox) / s, 360 - (h - clientY) / s];
}

export function hotspotAt(mode: HorrorMode, x: number, y: number): string | null {
  for (const [id, [cx, cy, r]] of Object.entries(HOTSPOTS[mode])) {
    if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) return id;
  }
  return null;
}

/** Mở một màn (đàn dơi, đá rơi) sau first ms, kéo dài length ms, rồi nghỉ một khoảng ngẫu nhiên trong every. */
function useBurst(first: number, every: readonly [number, number], length: number, random: Random): number | null {
  const [n, setN] = useState<number | null>(null);
  const [lo, hi] = every;
  useEffect(() => {
    let count = 0;
    let timer = 0;
    const next = () => { timer = window.setTimeout(start, lo + random() * (hi - lo)); };
    const end = () => { setN(null); next(); };
    const start = () => {
      if (document.hidden) { next(); return; }
      count += 1;
      setN(count);
      timer = window.setTimeout(end, length);
    };
    timer = window.setTimeout(start, first);
    return () => window.clearTimeout(timer);
  }, [first, lo, hi, length, random]);
  return n;
}

/**
 * Theo dõi con trỏ trên cả trang: vào vùng một vật thì "chọc" vật đó (chạy trọn POKE_MS), và dời quầng sáng
 * theo con trỏ. Lớp hoạt ảnh nằm sau nội dung nên không tự nhận được hover.
 */
function usePokes(mode: HorrorMode, light: React.RefObject<HTMLElement | null>) {
  const [pokes, setPokes] = useState<Record<string, number>>({});
  useEffect(() => {
    let frame = 0;
    let last: PointerEvent | null = null;
    let inside: string | null = null;
    let count = 0;
    const busy: Record<string, number> = {};
    const timers: number[] = [];
    const run = () => {
      frame = 0;
      if (!last || isBoardPieceDragging()) return;
      const { clientX, clientY } = last;
      if (light.current) {
        light.current.style.transform = `translate(${clientX}px, ${clientY}px)`;
        light.current.dataset.on = '';
      }
      const [x, y] = toScene(clientX, clientY, window.innerWidth, window.innerHeight);
      const id = hotspotAt(mode, x, y);
      if (id === inside) return;
      inside = id;
      if (!id || busy[id]) return;
      count += 1;
      busy[id] = count;
      setPokes((p) => ({ ...p, [id]: count }));
      timers.push(window.setTimeout(() => {
        delete busy[id];
        setPokes((p) => { const { [id]: _, ...rest } = p; return rest; });
      }, POKE_MS));
    };
    const move = (e: PointerEvent) => {
      if (isBoardPieceDragging()) return;
      last = e;
      if (!frame) frame = window.requestAnimationFrame(run);
    };
    const leave = () => {
      inside = null;
      if (!isBoardPieceDragging() && light.current) delete light.current.dataset.on;
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', move);
      document.documentElement.removeEventListener('pointerleave', leave);
      if (frame) window.cancelAnimationFrame(frame);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [mode, light]);
  return pokes;
}

/** Phản ứng của một vật: chỉ có mặt khi đang bị chọc, key đổi mỗi lần để hoạt ảnh chạy lại từ đầu. */
function Poke({ id, pokes, children }: { id: string; pokes: Record<string, number>; children: ReactNode }) {
  const n = pokes[id];
  if (n === undefined) return null;
  return <div className={`wch-poke wch-poke-${id}`} key={n}>{children}</div>;
}

const glow = (x: number, y: number, r: number, cls: string, extra: Record<string, string | number> = {}) => (
  <i key={`${cls}-${x}-${y}`} className={`wch-glow ${cls}`} style={at(x, y, { '--r': r, ...extra })} />
);

const WISPS: [number, number][] = [[132, 296], [214, 286], [430, 292], [530, 296], [300, 330], [600, 330]];
const CHAPEL: [number, number][] = [[461, 228], [469, 226], [481, 206]];
/** Chỗ sét đánh xuống chân trời (x của đỉnh tia), xoay vòng; mỗi lần một trong hai hình tia. */
const BOLTS = [560, 270, 360, 600];
/** Hồn ma: trồi khỏi ba ngôi mộ hai bên, hoặc hiện trong ô cửa vòm nhà thờ đổ (window). */
const SPIRITS: [number, number, 'rise' | 'window'][] = [[82, 300, 'rise'], [528, 328, 'rise'], [598, 268, 'window'],
  [410, 306, 'rise']];
/** Lá khô rơi từ cành cây bên trái. */
const LEAVES: [number, number][] = [[18, 160], [46, 176], [70, 190], [102, 168], [36, 204], [126, 186], [8, 214]];

function Night({ random, pokes }: { random: Random; pokes: Record<string, number> }) {
  const bats = useBurst(BATS.first, BATS.every, BATS.length, random);
  const bolt = useBurst(LIGHTNING.first, LIGHTNING.every, LIGHTNING.length, random);
  const spirit = useBurst(SPIRIT.first, SPIRIT.every, SPIRIT.length, random);
  const flock = (key: string | number, from: [number, number], dir: 1 | -1, n = 7) => (
    <div className="wch-bats" data-dir={dir > 0 ? 'ltr' : 'rtl'} key={key} style={at(from[0], from[1])}>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} style={vars({ '--i': i, '--dy': `${((i * 37) % 23) - 11}`, '--dx': `${(i * 13) % 17}` })}><b /></i>
      ))}
    </div>
  );
  const ghost = spirit === null ? null : SPIRITS[(spirit - 1) % SPIRITS.length];
  return (
    <>
      {glow(498, 64, 54, 'wch-halo')}
      <div className="wch-cloud" style={at(400, 58, { '--w': 120, '--h': 18 })} />
      {CHAPEL.map(([x, y], i) => glow(x + 1, y + 2, 11, 'wch-window', { '--i': i }))}
      {glow(88.5, 196, 34, 'wch-lantern')}
      {glow(27.5, 228.5, 4, 'wch-owl')}
      {glow(32, 228.5, 4, 'wch-owl')}
      {LEAVES.map(([x, y], i) => <i key={i} className="wch-leaf" style={at(x, y, { '--i': i, '--w': 2, '--h': 2 })} />)}
      <div className="wch-fog wch-fog-far" style={at(0, 262, { '--h': 28 })} />
      {WISPS.map(([x, y], i) => (
        <span key={i}>
          {glow(x, y, 9, 'wch-wisp-glow', { '--i': i })}
          <i className="wch-wisp" style={at(x - 5, y - 5, { '--i': i, '--w': 11, '--h': 11 })} />
        </span>
      ))}
      {glow(118.5, 285.5, 7, 'wch-eyes')}
      <div className="wch-fog wch-fog-back" style={at(0, 298, { '--h': 28 })} />
      <div className="wch-fog wch-fog-front" style={at(0, 330, { '--h': 28 })} />
      {ghost && (
        <div className="wch-haunt" data-kind={ghost[2]} key={`g${spirit}`}>
          {glow(ghost[0], ghost[1] - 18, 26, 'wch-ghost-glow')}
          <i className="wch-ghost" style={at(ghost[0] - 12, ghost[1] - 36, { '--w': 24, '--h': 36 })} />
        </div>
      )}
      {bats !== null && flock(`b${bats}`, bats % 2 ? [380, 74] : [640, 52], bats % 2 ? 1 : -1)}
      {bolt !== null && (
        <div className="wch-storm" key={`l${bolt}`}>
          <i className="wch-flash" />
          <i className="wch-bolt" style={at(BOLTS[(bolt - 1) % BOLTS.length] - 22, 4, { '--w': 44, '--h': 150, '--f': bolt % 2 })} />
        </div>
      )}

      <Poke id="reaper" pokes={pokes}>
        {glow(118, 285, 11, 'wch-flare wch-cold')}
        {glow(121, 285, 11, 'wch-flare wch-cold')}
        <i className="wch-glint" style={at(113, 275, { '--w': 7, '--h': 7 })} />
        <i className="wch-mist" style={at(104, 294, { '--w': 36, '--h': 16 })} />
      </Poke>
      <Poke id="grave" pokes={pokes}>
        <div className="wch-pit" style={at(198, 300, { '--w': 30, '--h': 36 })}>
          <i className="wch-hand" />
        </div>
        {glow(212, 334, 18, 'wch-flare wch-cold')}
      </Poke>
      <Poke id="lantern" pokes={pokes}>
        {glow(88.5, 196, 48, 'wch-flare wch-cold')}
        {[0, 1, 2, 3, 4, 5].map((i) => <i key={i} className="wch-spark wch-cold" style={at(88 + (i - 2.5) * 2, 196, { '--i': i })} />)}
      </Poke>
      <Poke id="moon" pokes={pokes}>
        {glow(498, 64, 70, 'wch-flare wch-moon')}
        {flock('p', [470, 62], 1, 9)}
      </Poke>
      <Poke id="owl" pokes={pokes}>
        {glow(27.5, 228.5, 7, 'wch-flare wch-warm')}
        {glow(32, 228.5, 7, 'wch-flare wch-warm')}
        {[0, 1, 2].map((i) => <i key={i} className="wch-leaf wch-shake" style={at(24 + i * 6, 222, { '--i': i, '--w': 2, '--h': 2 })} />)}
      </Poke>
    </>
  );
}

const EMBERS: [number, number][] = [[150, 336], [168, 342], [600, 318], [616, 330], [586, 336], [434, 350], [84, 262],
  [566, 262], [40, 300], [520, 300]];
const FLAMES: [number, number][] = [[182, 168], [194, 164], [206, 168], [434, 168], [446, 164], [458, 168], [375, 177],
  [381, 175], [386, 177]];
/** Tia nắng (x trên đỉnh, x dưới đáy) giống sunbeams() trong horrorfic_day.py, để bụi trôi trong vệt sáng. */
const BEAMS: [number, number][] = [[75, 200], [159, 270], [453, 548], [570, 665]];
/** Mép tường gãy, nơi đá vụn rơi xuống. */
const LEDGES: [number, number][] = [[105, 38], [180, 28], [252, 102], [422, 72], [478, 8], [555, 10]];
/** Tro bay lơ lửng ở hai bên (giữa trang đã có bàn cờ che). */
const ASH: [number, number][] = [[20, 120], [60, 60], [96, 190], [140, 90], [40, 240], [118, 140], [520, 110], [560, 50],
  [600, 160], [630, 90], [500, 220], [580, 240]];

/**
 * Chỗ quạ đậu: chân chạm đỉnh sọ bộ xương rêu (horrorfic_bones.skeleton(104, 284, 1.4)). Quạ, chuột, nhện và hồn ma
 * vẽ ở cỡ 1.5 đến 2 lần điểm ảnh của cảnh để nhìn rõ trên màn hình.
 */
const PERCH: [number, number] = [107, 247];

function Day({ random, pokes }: { random: Random; pokes: Record<string, number> }) {
  const debris = useBurst(DEBRIS.first, DEBRIS.every, DEBRIS.length, random);
  const rat = useBurst(RAT.first, RAT.every, RAT.length, random);
  const crow = useBurst(CROW.first, CROW.every, CROW.length, random);
  const spider = useBurst(SPIDER.first, SPIDER.every, SPIDER.length, random);
  const fall = (key: string | number, x: number, y: number, n: number) => (
    <div className="wch-fall" key={key} style={at(x, y)}>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} style={vars({ '--i': i, '--dx': ((i * 7) % 9) - 4, '--h': 4, '--w': 4 })} />
      ))}
    </div>
  );
  const ledge = debris === null ? null : LEDGES[debris % LEDGES.length];
  return (
    <>
      <i className="wch-beams" style={at(0, 0, { '--w': 640, '--h': 360 })} />
      {FLAMES.map(([x, y], i) => glow(x, y - 2, 13, 'wch-candle', { '--i': i }))}
      {glow(140.3, 182, 6, 'wch-eyes wch-hot')}
      {glow(144.8, 182, 6, 'wch-eyes wch-hot')}
      {glow(32.5, 320.5, 7, 'wch-blink wch-hot')}
      {BEAMS.flatMap(([top, bottom], b) => [0, 1, 2, 3, 4, 5].map((k) => {
        const t = 0.18 + k * 0.13 + b * 0.03;
        return <i key={`${b}-${k}`} className="wch-dust" style={at(top + (bottom - top) * t + 6 + (k % 2) * 8, 360 * t, { '--i': b * 6 + k })} />;
      }))}
      {ASH.map(([x, y], i) => <i key={i} className="wch-ash" style={at(x, y, { '--i': i, '--w': 2, '--h': 1 })} />)}
      {EMBERS.slice(0, 7).map(([x, y], i) => (
        <i key={i} className="wch-smoke" style={at(x - 12, y - 24, { '--i': i, '--w': 24, '--h': 24 })} />
      ))}
      {EMBERS.flatMap(([x, y], i) => [0, 1, 2].map((k) => (
        <i key={`${i}-${k}`} className="wch-ember" style={at(x + (k - 1) * 3, y - 2, { '--i': i * 3 + k, '--w': 2, '--h': 2 })} />
      )))}
      <div className="wch-fog wch-haze" style={at(0, 298, { '--h': 30 })} />
      {ledge && fall(`d${debris}`, ledge[0], ledge[1], 6)}
      {spider !== null && (
        <div className="wch-spider" key={`s${spider}`} style={at(spider % 2 ? 30 : 608, 0, { '--w': 14 })}>
          <i className="wch-thread" />
          <i className="wch-spider-body" />
        </div>
      )}
      {crow !== null && (
        <div className="wch-crow" key={`c${crow}`} style={at(PERCH[0] - 13, PERCH[1] - 24, { '--w': 32, '--h': 24 })}>
          <i className="wch-crow-fly"><b /></i>
          <i className="wch-crow-sit" />
          {[0, 1, 2].map((i) => <i key={i} className="wch-feather" style={vars({ '--i': i })} />)}
        </div>
      )}
      {rat !== null && (
        <div className="wch-rat" data-dir={rat % 2 ? 'ltr' : 'rtl'} key={`r${rat}`} style={at(0, 340, { '--w': 36, '--h': 16 })}>
          <i className="wch-rat-run" />
          <i className="wch-rat-sniff" />
        </div>
      )}

      <Poke id="skeleton" pokes={pokes}>
        {glow(107, 256, 7, 'wch-flare wch-hot')}
        {glow(112.5, 254.5, 7, 'wch-flare wch-hot')}
        {[0, 1, 2, 3, 4].map((i) => <i key={i} className="wch-moss" style={at(100 + i * 4, 246 + (i % 2) * 3, { '--i': i })} />)}
        <i className="wch-mist wch-warm" style={at(92, 268, { '--w': 34, '--h': 14 })} />
      </Poke>
      <Poke id="ghost" pokes={pokes}>
        {glow(140.3, 182, 12, 'wch-flare wch-hot')}
        {glow(144.8, 182, 12, 'wch-flare wch-hot')}
        <i className="wch-smoke wch-once" style={at(130, 196, { '--w': 24, '--h': 24 })} />
      </Poke>
      <Poke id="coffin" pokes={pokes}>
        {glow(29, 320.5, 10, 'wch-flare wch-hot')}
        {glow(36, 320.5, 10, 'wch-flare wch-hot')}
      </Poke>
      <Poke id="drum" pokes={pokes}>
        {fall('drum', 520, 300, 6)}
        <i className="wch-mist wch-warm" style={at(506, 326, { '--w': 44, '--h': 16 })} />
      </Poke>
      <Poke id="candles" pokes={pokes}>
        {FLAMES.slice(0, 3).map(([x, y], i) => glow(x, y - 2, 22, 'wch-flare wch-fire', { '--i': i }))}
      </Poke>
    </>
  );
}

export default function HorrorficAmbience({ mode, random }: { mode: HorrorMode; random: Random }) {
  const light = useRef<HTMLElement | null>(null);
  const pokes = usePokes(mode, light);
  const hot = Object.keys(pokes);
  return (
    <div className="wca wca-horror" data-mode={mode} data-hot={hot.length ? hot.join(' ') : undefined} aria-hidden="true">
      <div className="wch-scene">
        {mode === 'night' ? <Night random={random} pokes={pokes} /> : <Day random={random} pokes={pokes} />}
      </div>
      <i className="wch-cursor" ref={light} />
    </div>
  );
}
